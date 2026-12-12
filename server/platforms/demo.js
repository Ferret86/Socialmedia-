import { db, persist } from '../db.js';
import { sleep } from '../http.js';

// Simuliert Veröffentlichung und Kommentare, damit das Tool ohne API-Schlüssel ausprobiert werden kann.

export async function publish(account, media, opts, progress) {
  const steps = 14 + Math.floor(Math.random() * 10);
  for (let i = 1; i <= steps; i++) {
    progress({ status: 'uploading', progress: Math.round((i / steps) * 75), message: 'Video wird hochgeladen … (Demo)' });
    await sleep(120 + Math.random() * 120);
  }
  for (let i = 0; i < 6; i++) {
    progress({ status: 'processing', progress: 78 + i * 3, message: 'Wird verarbeitet … (Demo)' });
    await sleep(250);
  }
  return { remoteId: `demo-${Date.now()}`, url: null, message: 'Demo: erfolgreich simuliert' };
}

const AUTHORS = [
  'lena.creates', 'Maxi_on_Tour', 'sophiewanders', 'jonas.dev', 'Mia K.', 'pixelpaul', 'nora_bakes',
  'TheRealTim', 'emma.moves', 'Leon B.', 'hannahhh', 'kai.films', 'Ari', 'luisa_style',
];
const TEXTS = [
  'Wie hast du den Übergang bei 0:07 gemacht?? 🔥',
  'Bester Content heute, ehrlich 😂',
  'Welche Kamera benutzt du?',
  'Song? Brauche den sofort 🎶',
  'Teil 2 bitte!!',
  'Das hat mich echt motiviert, danke ❤️',
  'Haha die Katze am Ende 😹',
  'Wo ist das gedreht?',
  'Hab dich über die Shorts gefunden, direkt abonniert!',
  'Kannst du mal ein Tutorial dazu machen?',
  'This is so good 👏',
  'Wann kommt das nächste Video?',
  'Die Farben sind mega, welcher Filter?',
  'Ich lach mich weg 😭',
];
const POSTS = ['Morgenroutine in 30 Sekunden', 'Setup-Tour 2026', 'Behind the Scenes', 'Mein erstes Reel', 'Quick Tipp #3'];

function seeded(seed) {
  let s = 0;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export async function fetchComments(account) {
  await sleep(200 + Math.random() * 400);
  if (account.platform === 'tiktok') {
    const e = new Error('Demo-Hinweis: Bei echten TikTok-Accounts stellt die offizielle API keine Kommentare bereit.');
    e.unsupported = true;
    throw e;
  }
  const rand = seeded(account.id);
  const ownPosts = db.posts.filter((p) => p.targets.some((t) => t.accountId === account.id && t.status === 'done'));
  const base = new Date(account.createdAt).getTime();
  const n = 4 + Math.floor(rand() * 4);
  return Array.from({ length: n }, (_, i) => {
    const id = `demo-${account.id}-${i}`;
    const post = ownPosts[i % Math.max(1, ownPosts.length)];
    return {
      commentId: id,
      author: AUTHORS[Math.floor(rand() * AUTHORS.length)],
      text: TEXTS[Math.floor(rand() * TEXTS.length)],
      publishedAt: new Date(base - Math.floor(rand() * 3 * 24 * 3600 * 1000)).toISOString(),
      likeCount: Math.floor(rand() * 120),
      postTitle: post ? (post.caption || post.media.originalName).split('\n')[0].slice(0, 80) : POSTS[Math.floor(rand() * POSTS.length)],
      postThumb: null,
      postUrl: null,
      replies: db.demoReplies[id] || [],
    };
  });
}

export async function reply(account, commentId, text) {
  await sleep(300);
  (db.demoReplies[commentId] ||= []).push({
    author: account.name,
    text,
    publishedAt: new Date().toISOString(),
    own: true,
  });
  persist();
}
