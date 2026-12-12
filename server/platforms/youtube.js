import fs from 'node:fs';
import { env, redirectUri } from '../config.js';
import { request, requestRaw } from '../http.js';

const API = 'https://www.googleapis.com/youtube/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const auth = (a) => ({ Authorization: `Bearer ${a.tokens.accessToken}` });

export const meta = {
  id: 'youtube',
  name: 'YouTube Shorts',
  connect: 'oauth',
  envKeys: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  consoleUrl: 'https://console.cloud.google.com/apis/credentials',
  comments: true,
  steps: [
    'Google Cloud Projekt anlegen und die „YouTube Data API v3“ aktivieren.',
    'OAuth-Zustimmungsbildschirm konfigurieren (Typ „Extern“) und dich selbst als Testnutzer eintragen.',
    'Anmeldedaten → OAuth-Client-ID → „Webanwendung“ erstellen und die Redirect-URI unten eintragen.',
    'Client-ID und Client-Secret in die .env eintragen und den Server neu starten.',
  ],
  note: 'Hochgeladene Videos im Hochformat bis 3 Minuten werden von YouTube automatisch als Short behandelt. Unverifizierte Google-Projekte laden Videos zunächst als „privat“ hoch, bis das Projekt geprüft wurde.',
};

export const isConfigured = () => !!(env('GOOGLE_CLIENT_ID') && env('GOOGLE_CLIENT_SECRET'));

export function authUrl(state) {
  const p = new URLSearchParams({
    client_id: env('GOOGLE_CLIENT_ID'),
    redirect_uri: redirectUri('youtube'),
    response_type: 'code',
    scope: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.force-ssl',
    ].join(' '),
    access_type: 'offline',
    // select_account: immer die Kontoauswahl zeigen, damit mehrere Kanäle verbunden werden können
    prompt: 'consent select_account',
    include_granted_scopes: 'true',
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function handleCallback(code) {
  const t = await request(TOKEN_URL, {
    method: 'POST',
    form: {
      code,
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      redirect_uri: redirectUri('youtube'),
      grant_type: 'authorization_code',
    },
  });
  const tokens = {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: Date.now() + t.expires_in * 1000,
  };
  const ch = await request(`${API}/channels?part=snippet,statistics,contentDetails&mine=true`, {
    headers: { Authorization: `Bearer ${tokens.accessToken}` },
  });
  const c = ch.items?.[0];
  if (!c) throw new Error('Mit diesem Google-Konto ist kein YouTube-Kanal verknüpft.');
  return {
    externalId: c.id,
    name: c.snippet.title,
    handle: c.snippet.customUrl || c.id,
    avatar: c.snippet.thumbnails?.default?.url,
    followers: Number(c.statistics?.subscriberCount ?? 0),
    extra: { uploadsPlaylist: c.contentDetails?.relatedPlaylists?.uploads },
    tokens,
  };
}

export async function refresh(account) {
  if (!account.tokens.refreshToken) return;
  if (account.tokens.expiresAt - Date.now() > 5 * 60 * 1000) return;
  const t = await request(TOKEN_URL, {
    method: 'POST',
    form: {
      client_id: env('GOOGLE_CLIENT_ID'),
      client_secret: env('GOOGLE_CLIENT_SECRET'),
      refresh_token: account.tokens.refreshToken,
      grant_type: 'refresh_token',
    },
  });
  account.tokens.accessToken = t.access_token;
  account.tokens.expiresAt = Date.now() + t.expires_in * 1000;
  return true;
}

export async function publish(account, media, opts, progress) {
  const yt = opts.youtube || {};
  const caption = opts.captionFor('youtube');
  let title = (yt.title || caption.split('\n')[0] || media.originalName).trim();
  if (yt.shorts !== false && !/#shorts/i.test(title) && title.length <= 92) title += ' #Shorts';
  title = title.slice(0, 100);

  const tags = (caption.match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1)).slice(0, 30);

  progress({ status: 'uploading', progress: 2, message: 'Upload wird vorbereitet …' });
  const { res: init } = await requestRaw(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        ...auth(account),
        'X-Upload-Content-Length': String(media.size),
        'X-Upload-Content-Type': media.mime,
      },
      json: {
        snippet: { title, description: caption.slice(0, 5000), tags, categoryId: '22' },
        status: { privacyStatus: yt.privacy || 'public', selfDeclaredMadeForKids: false },
      },
    },
  );
  const location = init.headers.get('location');
  if (!location) throw new Error('YouTube hat keine Upload-URL geliefert.');

  const stream = trackedStream(media.path, media.size, (p) =>
    progress({ status: 'uploading', progress: Math.round(5 + p * 90), message: 'Video wird hochgeladen …' }),
  );
  const video = await request(location, {
    method: 'PUT',
    headers: { ...auth(account), 'Content-Type': media.mime, 'Content-Length': String(media.size) },
    body: stream,
    duplex: 'half',
  });
  return { remoteId: video.id, url: `https://youtube.com/shorts/${video.id}`, message: 'Auf YouTube veröffentlicht' };
}

export async function fetchComments(account) {
  let playlist = account.extra?.uploadsPlaylist;
  if (!playlist) {
    const ch = await request(`${API}/channels?part=contentDetails&mine=true`, { headers: auth(account) });
    playlist = ch.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    account.extra = { ...account.extra, uploadsPlaylist: playlist };
  }
  if (!playlist) return [];
  const items = await request(`${API}/playlistItems?part=snippet&maxResults=10&playlistId=${playlist}`, {
    headers: auth(account),
  });
  const videos = (items.items || []).map((i) => ({
    id: i.snippet.resourceId.videoId,
    title: i.snippet.title,
    thumb: i.snippet.thumbnails?.medium?.url || i.snippet.thumbnails?.default?.url,
  }));
  const perVideo = await Promise.all(
    videos.map(async (v) => {
      try {
        const r = await request(
          `${API}/commentThreads?part=snippet,replies&maxResults=30&order=time&videoId=${v.id}`,
          { headers: auth(account) },
        );
        return (r.items || []).map((t) => {
          const s = t.snippet.topLevelComment.snippet;
          return {
            commentId: t.snippet.topLevelComment.id,
            author: s.authorDisplayName,
            authorAvatar: s.authorProfileImageUrl,
            text: s.textOriginal,
            publishedAt: s.publishedAt,
            likeCount: s.likeCount,
            postTitle: v.title,
            postThumb: v.thumb,
            postUrl: `https://youtube.com/watch?v=${v.id}&lc=${t.snippet.topLevelComment.id}`,
            replies: (t.replies?.comments || []).map((c) => ({
              author: c.snippet.authorDisplayName,
              text: c.snippet.textOriginal,
              publishedAt: c.snippet.publishedAt,
            })),
          };
        });
      } catch (e) {
        if (/disabled comments/i.test(e.message)) return [];
        throw e;
      }
    }),
  );
  return perVideo.flat();
}

export async function reply(account, commentId, text) {
  await request(`${API}/comments?part=snippet`, {
    method: 'POST',
    headers: auth(account),
    json: { snippet: { parentId: commentId, textOriginal: text } },
  });
}

/** Lese-Stream, der den Upload-Fortschritt meldet. */
export async function* trackedStream(file, size, onProgress) {
  let sent = 0;
  let last = 0;
  for await (const chunk of fs.createReadStream(file, { highWaterMark: 1024 * 1024 })) {
    sent += chunk.length;
    const now = Date.now();
    if (now - last > 250 || sent === size) {
      last = now;
      onProgress(sent / size);
    }
    yield chunk;
  }
}
