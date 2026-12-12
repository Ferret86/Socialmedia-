import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve(process.env.DATA_DIR || 'data');
const FILE = path.join(DIR, 'db.json');
fs.mkdirSync(DIR, { recursive: true });

const empty = () => ({ accounts: [], posts: [], active: {}, commentState: {}, demoReplies: {} });

function load() {
  try {
    return { ...empty(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) };
  } catch {
    return empty();
  }
}

/** Gesamter App-Zustand. Wird als JSON in data/db.json gespeichert (enthält Zugangstokens!). */
export const db = load();

let timer;
export function persist() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const tmp = `${FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, FILE);
  }, 50);
}

/** Account ohne geheime Felder für das Frontend. */
export function publicAccount(a) {
  const { tokens, webhookUrl, ...rest } = a;
  return rest;
}

export const uid = (prefix = '') =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
