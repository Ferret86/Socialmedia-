import fs from 'node:fs/promises';
import { env, redirectUri } from '../config.js';
import { request, sleep } from '../http.js';

const API = 'https://open.tiktokapis.com/v2';
const auth = (a) => ({ Authorization: `Bearer ${a.tokens.accessToken}` });

export const meta = {
  id: 'tiktok',
  name: 'TikTok',
  connect: 'oauth',
  envKeys: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
  consoleUrl: 'https://developers.tiktok.com/apps',
  comments: false,
  commentsReason:
    'TikTok stellt Kommentare über die offizielle API nur für Forschungszwecke bereit – für eigene Accounts gibt es (noch) keinen Zugriff.',
  steps: [
    'Auf developers.tiktok.com eine App anlegen und die Produkte „Login Kit“ und „Content Posting API“ hinzufügen.',
    'Scopes user.info.basic, video.upload und video.publish aktivieren; bei der Content Posting API „Direct Post“ einschalten.',
    'Die Redirect-URI unten bei Login Kit eintragen (HTTPS nötig – siehe README zum Tunnel).',
    'Im Sandbox-Modus deine TikTok-Accounts als Zielnutzer hinzufügen.',
    'Client Key und Client Secret in die .env eintragen und den Server neu starten.',
  ],
  note: 'Solange deine App nicht von TikTok geprüft wurde, sind Direkt-Posts nur als „Nur ich“ (privat) möglich. Alternativ: Modus „Als Entwurf“ – das Video landet in deiner TikTok-Inbox und du veröffentlichst es in der App.',
};

export const isConfigured = () => !!(env('TIKTOK_CLIENT_KEY') && env('TIKTOK_CLIENT_SECRET'));

export function authUrl(state) {
  const p = new URLSearchParams({
    client_key: env('TIKTOK_CLIENT_KEY'),
    scope: 'user.info.basic,video.upload,video.publish',
    response_type: 'code',
    redirect_uri: redirectUri('tiktok'),
    // zeigt immer die Autorisierungsseite → Accountwechsel möglich
    disable_auto_auth: '1',
    state,
  });
  return `https://www.tiktok.com/v2/auth/authorize/?${p}`;
}

async function tokenRequest(form) {
  const t = await request(`${API}/oauth/token/`, {
    method: 'POST',
    form: { client_key: env('TIKTOK_CLIENT_KEY'), client_secret: env('TIKTOK_CLIENT_SECRET'), ...form },
  });
  if (!t.access_token) throw new Error(t.error_description || 'TikTok-Anmeldung fehlgeschlagen.');
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: Date.now() + t.expires_in * 1000,
    openId: t.open_id,
  };
}

export async function handleCallback(code) {
  const tokens = await tokenRequest({ code, grant_type: 'authorization_code', redirect_uri: redirectUri('tiktok') });
  const info = await request(`${API}/user/info/?fields=open_id,avatar_url,display_name`, {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const u = info.data.user;
  return {
    externalId: u.open_id,
    name: u.display_name,
    handle: u.display_name,
    avatar: u.avatar_url,
    tokens,
  };
}

export async function refresh(account) {
  if (account.tokens.expiresAt - Date.now() > 10 * 60 * 1000) return;
  account.tokens = await tokenRequest({ grant_type: 'refresh_token', refresh_token: account.tokens.refreshToken });
  return true;
}

const MB = 1024 * 1024;
function chunking(size) {
  if (size <= 64 * MB) return { chunk_size: size, total_chunk_count: 1 };
  const chunk = 10 * MB;
  return { chunk_size: chunk, total_chunk_count: Math.floor(size / chunk) };
}

export async function publish(account, media, opts, progress) {
  const tt = opts.tiktok || {};
  const draft = tt.mode === 'draft';
  const { chunk_size, total_chunk_count } = chunking(media.size);
  const source_info = { source: 'FILE_UPLOAD', video_size: media.size, chunk_size, total_chunk_count };

  progress({ status: 'uploading', progress: 2, message: 'TikTok-Upload wird vorbereitet …' });
  let init;
  if (draft) {
    init = await request(`${API}/post/publish/inbox/video/init/`, {
      method: 'POST',
      headers: auth(account),
      json: { source_info },
    });
  } else {
    const creator = (await request(`${API}/post/publish/creator_info/query/`, { method: 'POST', headers: auth(account), json: {} })).data;
    const options = creator.privacy_level_options || [];
    const privacy = options.includes(tt.privacy) ? tt.privacy : options.includes('SELF_ONLY') ? 'SELF_ONLY' : options[0];
    if (opts.meta?.duration && creator.max_video_post_duration_sec && opts.meta.duration > creator.max_video_post_duration_sec)
      throw new Error(`Video ist zu lang für diesen Account (max. ${creator.max_video_post_duration_sec} s).`);
    init = await request(`${API}/post/publish/video/init/`, {
      method: 'POST',
      headers: auth(account),
      json: {
        post_info: {
          title: opts.captionFor('tiktok').slice(0, 2200),
          privacy_level: privacy,
          disable_comment: tt.allowComments === false || !!creator.comment_disabled,
          disable_duet: tt.allowDuet === false || !!creator.duet_disabled,
          disable_stitch: tt.allowStitch === false || !!creator.stitch_disabled,
        },
        source_info,
      },
    });
  }
  const { publish_id, upload_url } = init.data;

  const fh = await fs.open(media.path, 'r');
  try {
    for (let i = 0; i < total_chunk_count; i++) {
      const start = i * chunk_size;
      const end = i === total_chunk_count - 1 ? media.size - 1 : start + chunk_size - 1;
      const buf = Buffer.alloc(end - start + 1);
      await fh.read(buf, 0, buf.length, start);
      await request(upload_url, {
        method: 'PUT',
        headers: {
          'Content-Type': media.mime,
          'Content-Length': String(buf.length),
          'Content-Range': `bytes ${start}-${end}/${media.size}`,
        },
        body: buf,
      });
      progress({ status: 'uploading', progress: Math.round(5 + ((i + 1) / total_chunk_count) * 70), message: 'Video wird hochgeladen …' });
    }
  } finally {
    await fh.close();
  }

  for (let i = 0; i < 90; i++) {
    const s = (await request(`${API}/post/publish/status/fetch/`, { method: 'POST', headers: auth(account), json: { publish_id } })).data;
    if (s.status === 'FAILED') throw new Error(`TikTok: ${s.fail_reason || 'Veröffentlichung fehlgeschlagen'}`);
    if (s.status === 'SEND_TO_USER_INBOX')
      return { remoteId: publish_id, url: null, message: 'Als Entwurf in deiner TikTok-Inbox – in der App veröffentlichen' };
    if (s.status === 'PUBLISH_COMPLETE') {
      const id = s.publicaly_available_post_id?.[0];
      return {
        remoteId: id || publish_id,
        url: id ? `https://www.tiktok.com/@/video/${id}` : null,
        message: id ? 'Auf TikTok veröffentlicht' : 'Auf TikTok veröffentlicht (privat / in Prüfung)',
      };
    }
    progress({ status: 'processing', progress: Math.min(95, 76 + i), message: 'TikTok verarbeitet das Video …' });
    await sleep(4000);
  }
  return { remoteId: publish_id, url: null, message: 'Upload abgeschlossen – TikTok verarbeitet noch' };
}
