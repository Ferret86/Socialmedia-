import { env, redirectUri } from '../config.js';
import { request, sleep } from '../http.js';
import { trackedStream } from './youtube.js';

// „Instagram API with Instagram Login“ – funktioniert mit Business- und Creator-Accounts,
// ohne dass eine Facebook-Seite verknüpft sein muss.
const V = () => env('INSTAGRAM_API_VERSION') || 'v23.0';
const GRAPH = () => `https://graph.instagram.com/${V()}`;

export const meta = {
  id: 'instagram',
  name: 'Instagram Reels',
  connect: 'oauth',
  envKeys: ['INSTAGRAM_APP_ID', 'INSTAGRAM_APP_SECRET'],
  consoleUrl: 'https://developers.facebook.com/apps',
  comments: true,
  steps: [
    'Deinen Instagram-Account in der App auf „Professionell“ (Creator oder Business) umstellen.',
    'Auf developers.facebook.com eine App vom Typ „Business“ anlegen und das Produkt „Instagram“ → „API-Einrichtung mit Instagram-Login“ hinzufügen.',
    'Unter „Business-Login einrichten“ die Redirect-URI unten eintragen (Meta verlangt HTTPS – siehe README zum Tunnel).',
    'Deine Instagram-Accounts als Tester hinzufügen (App-Rollen) und die Einladung in Instagram bestätigen.',
    'Instagram-App-ID und Instagram-App-Secret in die .env eintragen und den Server neu starten.',
  ],
  note: 'Instagram erlaubt Reels zwischen 3 Sekunden und 15 Minuten. Für einen weiteren Account einfach erneut verbinden – die Anmeldung wird jedes Mal neu abgefragt.',
};

export const isConfigured = () => !!(env('INSTAGRAM_APP_ID') && env('INSTAGRAM_APP_SECRET'));

export function authUrl(state) {
  const p = new URLSearchParams({
    client_id: env('INSTAGRAM_APP_ID'),
    redirect_uri: redirectUri('instagram'),
    response_type: 'code',
    scope: [
      'instagram_business_basic',
      'instagram_business_content_publish',
      'instagram_business_manage_comments',
    ].join(','),
    // erzwingt die erneute Anmeldung → anderer Account wählbar
    force_reauth: 'true',
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${p}`;
}

export async function handleCallback(code) {
  const short = await request('https://api.instagram.com/oauth/access_token', {
    method: 'POST',
    form: {
      client_id: env('INSTAGRAM_APP_ID'),
      client_secret: env('INSTAGRAM_APP_SECRET'),
      grant_type: 'authorization_code',
      redirect_uri: redirectUri('instagram'),
      code,
    },
  });
  const shortToken = short.access_token || short.data?.[0]?.access_token;
  const long = await request(
    `https://graph.instagram.com/access_token?${new URLSearchParams({
      grant_type: 'ig_exchange_token',
      client_secret: env('INSTAGRAM_APP_SECRET'),
      access_token: shortToken,
    })}`,
  );
  const tokens = { accessToken: long.access_token, expiresAt: Date.now() + long.expires_in * 1000 };
  const me = await request(
    `${GRAPH()}/me?fields=user_id,username,name,profile_picture_url,followers_count&access_token=${tokens.accessToken}`,
  );
  return {
    externalId: String(me.user_id || me.id),
    name: me.name || me.username,
    handle: `@${me.username}`,
    avatar: me.profile_picture_url,
    followers: me.followers_count,
    tokens,
  };
}

export async function refresh(account) {
  // Long-lived Tokens gelten 60 Tage; ab 7 Tagen Restlaufzeit verlängern.
  if (account.tokens.expiresAt - Date.now() > 7 * 24 * 3600 * 1000) return;
  const t = await request(
    `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${account.tokens.accessToken}`,
  );
  account.tokens.accessToken = t.access_token;
  account.tokens.expiresAt = Date.now() + t.expires_in * 1000;
  return true;
}

export async function publish(account, media, opts, progress) {
  const token = account.tokens.accessToken;
  const caption = opts.captionFor('instagram').slice(0, 2200);

  progress({ status: 'uploading', progress: 2, message: 'Reel-Container wird angelegt …' });
  const container = await request(`${GRAPH()}/${account.externalId}/media`, {
    method: 'POST',
    form: {
      media_type: 'REELS',
      upload_type: 'resumable',
      caption,
      share_to_feed: String(opts.instagram?.shareToFeed !== false),
      access_token: token,
    },
  });

  const stream = trackedStream(media.path, media.size, (p) =>
    progress({ status: 'uploading', progress: Math.round(5 + p * 70), message: 'Video wird hochgeladen …' }),
  );
  await request(`https://rupload.facebook.com/ig-api-upload/${V()}/${container.id}`, {
    method: 'POST',
    headers: {
      Authorization: `OAuth ${token}`,
      offset: '0',
      file_size: String(media.size),
      'Content-Length': String(media.size),
    },
    body: stream,
    duplex: 'half',
  });

  // Instagram verarbeitet das Video asynchron.
  for (let i = 0; i < 120; i++) {
    const s = await request(`${GRAPH()}/${container.id}?fields=status_code,status&access_token=${token}`);
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED')
      throw new Error(`Instagram konnte das Video nicht verarbeiten: ${s.status || s.status_code}`);
    progress({ status: 'processing', progress: Math.min(95, 76 + i), message: 'Instagram verarbeitet das Reel …' });
    await sleep(5000);
  }

  const published = await request(`${GRAPH()}/${account.externalId}/media_publish`, {
    method: 'POST',
    form: { creation_id: container.id, access_token: token },
  });
  let url = null;
  try {
    url = (await request(`${GRAPH()}/${published.id}?fields=permalink&access_token=${token}`)).permalink;
  } catch {}
  return { remoteId: published.id, url, message: 'Auf Instagram veröffentlicht' };
}

export async function fetchComments(account) {
  const token = account.tokens.accessToken;
  const media = await request(
    `${GRAPH()}/${account.externalId}/media?fields=id,caption,permalink,thumbnail_url,media_url,media_type&limit=12&access_token=${token}`,
  );
  const all = await Promise.all(
    (media.data || []).map(async (m) => {
      const c = await request(
        `${GRAPH()}/${m.id}/comments?fields=id,text,username,timestamp,like_count,replies{id,text,username,timestamp}&limit=50&access_token=${token}`,
      );
      return (c.data || []).map((x) => ({
        commentId: x.id,
        author: x.username ? `@${x.username}` : 'Instagram-Nutzer',
        text: x.text,
        publishedAt: x.timestamp,
        likeCount: x.like_count,
        postTitle: (m.caption || 'Beitrag').split('\n')[0].slice(0, 80),
        postThumb: m.thumbnail_url || (m.media_type === 'IMAGE' ? m.media_url : undefined),
        postUrl: m.permalink,
        replies: (x.replies?.data || []).map((r) => ({
          author: `@${r.username}`,
          text: r.text,
          publishedAt: r.timestamp,
        })),
      }));
    }),
  );
  return all.flat();
}

export async function reply(account, commentId, text) {
  await request(`${GRAPH()}/${commentId}/replies`, {
    method: 'POST',
    form: { message: text, access_token: account.tokens.accessToken },
  });
}
