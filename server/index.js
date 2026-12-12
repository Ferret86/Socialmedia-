import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { PORT, HOST, BASE_URL, redirectUri, env } from './config.js';
import { db, persist, publicAccount, uid } from './db.js';
import * as youtube from './platforms/youtube.js';
import * as instagram from './platforms/instagram.js';
import * as tiktok from './platforms/tiktok.js';
import * as discord from './platforms/discord.js';
import * as demo from './platforms/demo.js';

const platforms = { tiktok, instagram, youtube, discord };
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.resolve('public')));
app.use('/media', express.static(UPLOAD_DIR));

const impl = (account) => (account.demo ? demo : platforms[account.platform]);
const findAccount = (id) => db.accounts.find((a) => a.id === id);

async function ensureFresh(account) {
  if (account.demo || !impl(account).refresh) return;
  if (await impl(account).refresh(account)) persist();
}

function upsertAccount(platform, data, demoFlag = false) {
  let acc = db.accounts.find((a) => a.platform === platform && a.externalId === data.externalId && !!a.demo === demoFlag);
  if (acc) Object.assign(acc, data, { updatedAt: new Date().toISOString() });
  else {
    acc = { id: uid('acc_'), platform, demo: demoFlag, createdAt: new Date().toISOString(), ...data };
    db.accounts.push(acc);
  }
  db.active[platform] = acc.id; // neu verbundener Account wird direkt aktiv
  persist();
  return acc;
}

// ---------- Plattformen & Status ----------
app.get('/api/platforms', (_req, res) => {
  res.json(
    Object.values(platforms).map((p) => ({
      ...p.meta,
      comments: p.meta.comments,
      configured: p.isConfigured(),
      envStatus: p.meta.envKeys.map((k) => ({ key: k, set: !!env(k.split(' ')[0]) })),
      redirectUri: p.meta.connect === 'oauth' ? redirectUri(p.meta.id) : null,
    })),
  );
});

app.get('/api/state', (_req, res) => {
  res.json({
    accounts: db.accounts.map(publicAccount),
    active: db.active,
    posts: db.posts.slice(0, 50),
    baseUrl: BASE_URL,
  });
});

// ---------- Accounts ----------
app.post('/api/accounts/:id/activate', (req, res) => {
  const acc = findAccount(req.params.id);
  if (!acc) return res.status(404).json({ error: 'Account nicht gefunden' });
  db.active[acc.platform] = acc.id;
  persist();
  res.json({ ok: true, active: db.active });
});

app.delete('/api/accounts/:id', (req, res) => {
  const acc = findAccount(req.params.id);
  if (!acc) return res.status(404).json({ error: 'Account nicht gefunden' });
  db.accounts = db.accounts.filter((a) => a.id !== acc.id);
  if (db.active[acc.platform] === acc.id) {
    const next = db.accounts.find((a) => a.platform === acc.platform);
    if (next) db.active[acc.platform] = next.id;
    else delete db.active[acc.platform];
  }
  persist();
  res.json({ ok: true });
});

app.post('/api/accounts/discord', async (req, res) => {
  try {
    const data = await discord.connectWebhook(String(req.body.url || '').trim(), String(req.body.label || '').trim());
    res.json(publicAccount(upsertAccount('discord', data)));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

const DEMO_NAMES = {
  tiktok: ['Lena Creates', 'lena.backstage', 'Lena Daily'],
  instagram: ['Lena Creates', 'lena.travels', 'Lena Studio'],
  youtube: ['Lena Creates', 'Lena Shorts'],
  discord: ['Creator Community', 'Fan-Server'],
};
app.post('/api/accounts/demo', (req, res) => {
  const platform = req.body.platform;
  if (!platforms[platform]) return res.status(400).json({ error: 'Unbekannte Plattform' });
  const count = db.accounts.filter((a) => a.platform === platform && a.demo).length;
  const name = req.body.name || DEMO_NAMES[platform][count % DEMO_NAMES[platform].length];
  const slug = name.toLowerCase().replace(/[^a-z0-9.]+/g, '');
  const handle = platform === 'discord' ? `#${['ankündigungen', 'clips', 'neuigkeiten'][count % 3]}` : platform === 'youtube' ? `@${slug}` : `@${slug}`;
  const acc = upsertAccount(
    platform,
    { externalId: uid('demo_'), name, handle, avatar: null, followers: Math.floor(800 + Math.random() * 48000) },
    true,
  );
  res.json(publicAccount(acc));
});

// ---------- OAuth ----------
const oauthStates = new Map();
app.get('/auth/:platform/start', (req, res) => {
  const p = platforms[req.params.platform];
  if (!p || p.meta.connect !== 'oauth') return res.status(404).send('Unbekannte Plattform');
  if (!p.isConfigured()) return res.redirect(`/#/setup?error=${encodeURIComponent(`${p.meta.name} ist noch nicht eingerichtet.`)}`);
  const state = crypto.randomBytes(16).toString('hex');
  oauthStates.set(state, { platform: p.meta.id, at: Date.now() });
  res.redirect(p.authUrl(state));
});

app.get('/auth/:platform/callback', async (req, res) => {
  const { code, state, error, error_description } = req.query;
  const s = oauthStates.get(state);
  oauthStates.delete(state);
  const back = (q) => res.redirect(`/#/accounts?${new URLSearchParams(q)}`);
  if (error) return back({ error: String(error_description || error) });
  if (!s || s.platform !== req.params.platform || Date.now() - s.at > 15 * 60 * 1000)
    return back({ error: 'Anmeldung abgelaufen oder ungültig – bitte erneut versuchen.' });
  try {
    const data = await platforms[s.platform].handleCallback(String(code));
    const acc = upsertAccount(s.platform, data);
    back({ connected: acc.id });
  } catch (e) {
    console.error(`[${s.platform}] OAuth-Fehler:`, e.data || e.message);
    back({ error: `${platforms[s.platform].meta.name}: ${e.message}` });
  }
});

// ---------- Upload ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, uid('vid_') + (path.extname(file.originalname).toLowerCase() || '.mp4')),
  }),
  limits: { fileSize: 4 * 1024 ** 3 },
  fileFilter: (_req, file, cb) =>
    cb(file.mimetype.startsWith('video/') ? null : new Error('Bitte eine Videodatei hochladen.'), file.mimetype.startsWith('video/')),
});

app.post('/api/upload', upload.single('video'), (req, res) => {
  const f = req.file;
  res.json({
    id: path.parse(f.filename).name,
    filename: f.filename,
    originalName: f.originalname,
    size: f.size,
    mime: f.mimetype,
    url: `/media/${f.filename}`,
  });
});

// ---------- Veröffentlichen ----------
app.post('/api/publish', (req, res) => {
  const { media, caption = '', captions = {}, targets = [], youtube: yt, tiktok: tt, instagram: ig, meta } = req.body;
  if (!media?.filename || !/^[\w.-]+$/.test(media.filename)) return res.status(400).json({ error: 'Kein Video ausgewählt.' });
  const file = path.join(UPLOAD_DIR, media.filename);
  if (!fs.existsSync(file)) return res.status(400).json({ error: 'Videodatei nicht gefunden – bitte erneut hochladen.' });
  const accounts = targets.map(findAccount).filter(Boolean);
  if (!accounts.length) return res.status(400).json({ error: 'Bitte mindestens einen Account auswählen.' });

  const post = {
    id: uid('post_'),
    createdAt: new Date().toISOString(),
    caption,
    media: { ...media, size: fs.statSync(file).size },
    targets: accounts.map((a) => ({
      accountId: a.id,
      platform: a.platform,
      accountName: a.name,
      demo: !!a.demo,
      status: 'pending',
      progress: 0,
      message: 'Wartet …',
      url: null,
    })),
  };
  db.posts.unshift(post);
  db.posts = db.posts.slice(0, 200);
  persist();
  res.json(post);

  const mediaInfo = { ...post.media, path: file };
  const opts = {
    youtube: yt,
    tiktok: tt,
    instagram: ig,
    meta,
    captionFor: (p) => (typeof captions[p] === 'string' && captions[p].trim() ? captions[p] : caption),
  };
  Promise.all(
    post.targets.map(async (t) => {
      const acc = findAccount(t.accountId);
      try {
        await ensureFresh(acc);
        const r = await impl(acc).publish(acc, mediaInfo, opts, (patch) => Object.assign(t, patch));
        Object.assign(t, { status: 'done', progress: 100, url: r.url, message: r.message, remoteId: r.remoteId });
      } catch (e) {
        console.error(`[${acc.platform}] Veröffentlichung fehlgeschlagen:`, e.data || e.message);
        Object.assign(t, { status: 'error', message: e.message });
      }
    }),
  ).then(() => {
    post.finishedAt = new Date().toISOString();
    persist();
  });
});

app.get('/api/posts/:id', (req, res) => {
  const p = db.posts.find((x) => x.id === req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Nicht gefunden' });
});

app.delete('/api/posts/:id', (req, res) => {
  db.posts = db.posts.filter((x) => x.id !== req.params.id);
  persist();
  res.json({ ok: true });
});

// ---------- Kommentare ----------
let commentCache = { at: 0, data: null };
app.get('/api/comments', async (req, res) => {
  if (!req.query.refresh && commentCache.data && Date.now() - commentCache.at < 60_000)
    return res.json(withState(commentCache.data));
  const results = await Promise.all(
    db.accounts.map(async (acc) => {
      const i = impl(acc);
      const source = { accountId: acc.id, platform: acc.platform };
      if (!i.fetchComments)
        return { source: { ...source, status: 'unsupported', message: platforms[acc.platform].meta.commentsReason }, comments: [] };
      try {
        await ensureFresh(acc);
        const list = await i.fetchComments(acc);
        return {
          source: { ...source, status: 'ok', count: list.length },
          comments: list.map((c) => ({
            ...c,
            id: `${acc.id}:${c.commentId}`,
            accountId: acc.id,
            platform: acc.platform,
            canReply: !!i.reply,
          })),
        };
      } catch (e) {
        return { source: { ...source, status: e.unsupported ? 'unsupported' : 'error', message: e.message }, comments: [] };
      }
    }),
  );
  commentCache = {
    at: Date.now(),
    data: {
      sources: results.map((r) => r.source),
      comments: results.flatMap((r) => r.comments).sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)),
    },
  };
  persist();
  res.json(withState(commentCache.data));
});

function withState(d) {
  return { ...d, comments: d.comments.map((c) => ({ ...c, done: !!db.commentState[c.id]?.done })) };
}

app.post('/api/comments/reply', async (req, res) => {
  const { accountId, commentId, text } = req.body;
  const acc = findAccount(accountId);
  if (!acc || !text?.trim()) return res.status(400).json({ error: 'Ungültige Anfrage' });
  try {
    await ensureFresh(acc);
    await impl(acc).reply(acc, commentId, text.trim());
    const reply = { author: acc.name, text: text.trim(), publishedAt: new Date().toISOString(), own: true };
    const cached = commentCache.data?.comments.find((c) => c.id === `${acc.id}:${commentId}`);
    if (cached && !acc.demo) cached.replies = [...(cached.replies || []), reply];
    db.commentState[`${acc.id}:${commentId}`] = { done: true };
    persist();
    res.json({ ok: true, reply });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/comments/state', (req, res) => {
  const { id, done } = req.body;
  if (done) db.commentState[id] = { done: true };
  else delete db.commentState[id];
  persist();
  res.json({ ok: true });
});

// ---------- Fehler ----------
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Datei ist zu groß.' : err.message });
});

app.listen(PORT, HOST, () => {
  console.log(`\n  ✦ Postflow läuft auf ${BASE_URL}\n`);
  for (const p of Object.values(platforms))
    console.log(`    ${p.isConfigured() ? '✓' : '○'} ${p.meta.name}${p.isConfigured() ? '' : '  (nicht eingerichtet – Demo-Accounts möglich)'}`);
  console.log('');
});
