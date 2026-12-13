// ================= Postflow – Frontend =================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- Icons ----------
const ico = (d, fill = false) =>
  `<svg viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  home: ico('<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>'),
  send: ico('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
  upload: ico('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>'),
  inbox: ico('<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>'),
  users: ico('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  wrench: ico('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
  plus: ico('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  check: ico('<path d="M20 6 9 17l-5-5"/>'),
  x: ico('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  chevDown: ico('<path d="m6 9 6 6 6-6"/>'),
  chevRight: ico('<path d="m9 18 6-6-6-6"/>'),
  sun: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: ico('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  heart: ico('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
  heartFill: ico('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>', true),
  msg: ico('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>'),
  msgFill: ico('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>', true),
  bookmarkFill: ico('<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>', true),
  shareFill: ico('<path d="M14 5v4C7 10 4 15 3 20c2.5-3.5 6-5.1 11-5.1V19l7-7z"/>', true),
  thumbFill: ico('<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>', true),
  search: ico('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  refresh: ico('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
  external: ico('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  trash: ico('<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>'),
  swap: ico('<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>'),
  info: ico('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  alert: ico('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  checkCircle: ico('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  xCircle: ico('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'),
  film: ico('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18M3 7.5h4M3 12h18M3 16.5h4M17 3v18M17 7.5h4M17 16.5h4"/>'),
  sparkles: ico('<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>'),
  clock: ico('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  arrowRight: ico('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  reply: ico('<path d="M9 17 4 12l5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>'),
  loader: ico('<path d="M21 12a9 9 0 1 1-6.219-8.56"/>'),
  copy: ico('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
  trend: ico('<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>'),
  link: ico('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  undo: ico('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'),
  logout: ico('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'),
  lock: ico('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  mail: ico('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
  key: ico('<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>'),
};

// ---------- Plattformen ----------
const PL = {
  tiktok: {
    name: 'TikTok', color: '#ff2d55', limit: 2200,
    logo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
  },
  instagram: {
    name: 'Instagram', color: '#e1306c', limit: 2200,
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/></svg>',
  },
  youtube: {
    name: 'YouTube', color: '#ff0033', limit: 5000, titleLimit: 100,
    logo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l9.6-6.2c.6-.4.6-1.3 0-1.7l-9.6-6.2c-.7-.5-1.6 0-1.6.8z"/></svg>',
  },
  discord: {
    name: 'Discord', color: '#5865f2', limit: 2000,
    logo: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
  },
};
const ORDER = ['tiktok', 'instagram', 'youtube', 'discord'];
const plogo = (p, size = '') => `<span class="plogo ${p} ${size}" title="${PL[p].name}">${PL[p].logo}</span>`;

// ---------- Helpers ----------
const nf = new Intl.NumberFormat('de-DE', { notation: 'compact', maximumFractionDigits: 1 });
const rtf = new Intl.RelativeTimeFormat('de', { numeric: 'auto' });
function ago(iso) {
  const s = (new Date(iso) - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [u, sec] of units) if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), u);
  return 'gerade eben';
}
const fmtSize = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(2)} GB` : `${(b / 1e6).toFixed(1)} MB`);
const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function hue(str) {
  let h = 0;
  for (const c of String(str)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
function initials(name) {
  return String(name || '?').replace(/^[@#]/, '').split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}
function avatar(name, img, platform, size = '') {
  const h = hue(name);
  const bg = `linear-gradient(135deg, hsl(${h} 75% 62%), hsl(${(h + 50) % 360} 80% 55%))`;
  return `<span class="avatar ${size}" style="--av:${bg}">${img ? `<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${img ? '' : esc(initials(name))}${platform ? plogo(platform) : ''}</span>`;
}
const accAvatar = (a, size = '', logo = true) => avatar(a.name, a.avatar, logo ? a.platform : null, size);

/** Ruft api.php auf. action z. B. 'state' oder 'post&id=…' */
async function api(action, opts = {}) {
  const raw = opts.raw !== undefined;
  const res = await fetch(`api.php?action=${action}`, {
    method: opts.method || (opts.body || raw ? 'POST' : 'GET'),
    credentials: 'same-origin',
    headers: { 'X-Postflow': '1', ...(raw ? { 'Content-Type': 'application/octet-stream' } : opts.body ? { 'Content-Type': 'application/json' } : {}) },
    body: raw ? opts.raw : opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: `Serverfehler ${res.status} – PHP-Fehlerlog prüfen` }));
  if (res.status === 401 && !opts.noAuthRedirect) {
    showLogin();
    throw new Error('Bitte melde dich an.');
  }
  if (!res.ok) throw new Error(data.error || `Fehler ${res.status}`);
  return data;
}

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${type === 'err' ? I.xCircle : type === 'info' ? I.info : I.checkCircle}<span>${esc(msg)}</span>`;
  $('#toasts').append(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 260);
  }, type === 'err' ? 6000 : 3200);
}

// ---------- State ----------
const S = {
  platforms: {},
  accounts: [],
  active: {},
  posts: [],
  baseUrl: '',
  comments: null,
  commentsLoading: false,
  inbox: { platform: 'all', account: 'all', status: 'open', q: '' },
  replyOpen: new Set(),
  compose: null,
};
const accountsOf = (p) => S.accounts.filter((a) => a.platform === p);
const activeAcc = (p) => S.accounts.find((a) => a.id === S.active[p]) || accountsOf(p)[0];
const accById = (id) => S.accounts.find((a) => a.id === id);

async function loadState() {
  const [st, pls] = await Promise.all([api('state'), api('platforms')]);
  Object.assign(S, { accounts: st.accounts, active: st.active, posts: st.posts, baseUrl: st.baseUrl, chunkSize: st.chunkSize });
  S.platforms = Object.fromEntries(pls.map((p) => [p.id, p]));
}

async function loadComments(force = false) {
  if (S.commentsLoading) return;
  S.commentsLoading = true;
  try {
    S.comments = await api(`comments${force ? '&refresh=1' : ''}`);
  } catch (e) {
    toast(e.message, 'err');
  } finally {
    S.commentsLoading = false;
  }
  renderNav();
  if (route().name === 'inbox') renderInbox();
  if (route().name === '') renderDashboard();
}
const openComments = () => (S.comments?.comments || []).filter((c) => !c.done);

// ---------- Router ----------
const ROUTES = {
  '': { title: 'Übersicht', sub: 'Alle Kanäle auf einen Blick', icon: I.home, label: 'Übersicht', render: () => renderDashboard() },
  compose: { title: 'Veröffentlichen', sub: 'Ein Video – alle Kanäle', icon: I.send, label: 'Veröffentlichen', render: () => renderCompose() },
  inbox: { title: 'Kommentare', sub: 'Alle Plattformen in einem Posteingang', icon: I.inbox, label: 'Kommentare', render: () => renderInbox() },
  accounts: { title: 'Accounts', sub: 'Kanäle verbinden und zwischen Accounts wechseln', icon: I.users, label: 'Accounts', render: () => renderAccounts() },
  setup: { title: 'Einrichtung', sub: 'API-Zugänge für echte Veröffentlichungen', icon: I.wrench, label: 'Einrichtung', render: () => renderSetup() },
};
function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  return { name: ROUTES[path] ? path : '', params: new URLSearchParams(query || '') };
}
function navigate() {
  const r = route();
  const def = ROUTES[r.name];
  $('#page-title').textContent = def.title;
  $('#page-sub').textContent = def.sub;
  document.title = `${def.title} · Postflow`;
  closePopover();
  // abgeschlossene Veröffentlichung nicht erneut zeigen, wenn man später zum Composer zurückkehrt
  if (r.name === 'compose' && S.compose?.job?.finishedAt) S.compose = null;
  renderNav();
  renderSwitcher();
  const view = $('#view');
  view.style.animation = 'none';
  view.offsetHeight;
  view.style.animation = '';
  def.render();
  window.scrollTo({ top: 0 });
}

function renderNav() {
  const r = route().name;
  const open = openComments().length;
  $('#nav').innerHTML = Object.entries(ROUTES)
    .map(
      ([k, d]) =>
        `<a href="#/${k}" class="${r === k ? 'active' : ''}">${d.icon}<span>${d.label}</span>${k === 'inbox' && open ? `<span class="badge accent">${open}</span>` : ''}</a>`,
    )
    .join('');
  const configured = ORDER.filter((p) => S.platforms[p]?.configured && p !== 'discord').length;
  $('#sidebar-foot').innerHTML = `
    <div class="sidebar-card">
      <strong>${S.accounts.length} ${S.accounts.length === 1 ? 'Account' : 'Accounts'} verbunden</strong>
      ${S.accounts.length ? 'Bereit zum Posten.' : 'Verbinde deine Kanäle unter „Accounts“.'}
      ${configured < 3 ? ` <a href="#/setup" style="color:var(--text);text-decoration:underline">APIs einrichten</a>` : ''}
      <div class="platform-dots">${ORDER.map((p) => `<span style="opacity:${accountsOf(p).length ? 1 : 0.3}">${plogo(p, 'xs')}</span>`).join('')}</div>
    </div>
    <button class="btn btn-ghost btn-sm" data-logout style="justify-content:flex-start;color:var(--muted)">${I.logout} Abmelden</button>`;
}

// ---------- Account-Switcher (Topbar) ----------
function renderSwitcher() {
  const el = $('#switcher');
  const ps = ORDER.filter((p) => accountsOf(p).length);
  if (!ps.length) {
    el.innerHTML = `<a class="switch-empty" href="#/accounts">Noch keine Accounts – jetzt verbinden</a>`;
    return;
  }
  el.innerHTML = ps
    .map((p) => {
      const a = activeAcc(p);
      const multi = accountsOf(p).length > 1;
      return `<button class="switch-btn" data-switch="${p}" title="${PL[p].name}: ${esc(a.name)}${multi ? ' – klicken zum Wechseln' : ''}">
        ${accAvatar(a, 'sm')}<span class="ellipsis">${esc(a.handle || a.name)}</span>${I.chevDown.replace('<svg', '<svg class="chev"')}
      </button>`;
    })
    .join('');
}

function openPopover(anchor, html) {
  const pop = $('#popover');
  pop.innerHTML = html;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth;
  pop.style.top = `${r.bottom + 8}px`;
  pop.style.left = `${Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w))}px`;
}
function closePopover() {
  $('#popover').hidden = true;
}

function switchPopover(p, anchor) {
  const list = accountsOf(p);
  openPopover(
    anchor,
    `<h4>${plogo(p, 'xs')} ${PL[p].name}-Account wählen</h4>
     ${list
       .map(
         (a) => `<button class="pop-item" data-activate="${a.id}">
          ${accAvatar(a, 'sm', false)}
          <span class="grow"><div style="font-weight:650" class="ellipsis">${esc(a.name)} </div>
          <div class="muted small ellipsis">${esc(a.handle || '')}</div></span>
          ${S.active[p] === a.id ? I.check.replace('<svg', '<svg class="check"') : ''}
        </button>`,
       )
       .join('')}
     <div class="pop-sep"></div>
     <a class="pop-item" href="#/accounts">${I.plus.replace('<svg', '<svg style="width:18px;height:18px;margin:0 6px"')}<span>Weiteren Account verbinden</span></a>`,
  );
}

async function activate(id) {
  const a = accById(id);
  const res = await api('activate', { body: { id } });
  S.active = res.active;
  closePopover();
  renderSwitcher();
  if (S.compose && !S.compose.job) {
    // Im Composer: gewechselter Account ersetzt den bisherigen derselben Plattform
    for (const t of [...S.compose.targets]) if (accById(t)?.platform === a.platform) S.compose.targets.delete(t);
    S.compose.targets.add(id);
  }
  route().name === 'compose' || route().name === 'accounts' ? ROUTES[route().name].render() : null;
  toast(`${PL[a.platform].name}: gewechselt zu ${a.name}`);
}

// ================= Dashboard =================
function renderDashboard() {
  const posts = S.posts;
  const done = posts.flatMap((p) => p.targets).filter((t) => t.status === 'done').length;
  const reach = S.accounts.reduce((s, a) => s + (a.followers || 0), 0);
  const open = openComments();
  const weekAgo = Date.now() - 7 * 864e5;

  $('#view').innerHTML = `
  <div class="stack">
    <div class="hero">
      <div>
        <h2>${greeting()} 👋</h2>
        <p>Zieh ein Video hier rein – Postflow veröffentlicht es auf TikTok, Instagram, YouTube Shorts und Discord gleichzeitig. Accounts wechselst du oben rechts mit einem Klick.</p>
        <div class="row" style="margin-top:18px;position:relative">
          <a class="btn btn-primary" href="#/compose">${I.send} Neuer Post</a>
          <a class="btn" href="#/inbox">${I.inbox} Kommentare ${open.length ? `<span class="badge accent">${open.length}</span>` : ''}</a>
        </div>
      </div>
      <label class="hero-drop">
        <input type="file" accept="video/*" hidden data-pick-video>
        <div class="ico">${I.upload}</div>
        <strong>Video hier ablegen</strong>
        <span>oder klicken zum Auswählen · MP4, MOV, WebM</span>
      </label>
    </div>

    <div class="grid grid-4">
      ${stat('Verbundene Accounts', S.accounts.length, I.users, '#7c5cff', `<span class="platform-dots" style="margin:0">${ORDER.filter((p) => accountsOf(p).length).map((p) => plogo(p, 'xs')).join('')}</span>`)}
      ${stat('Veröffentlichungen', done, I.send, '#ff4fa3', ((n) => `${n} ${n === 1 ? 'Post' : 'Posts'} in den letzten 7 Tagen`)(posts.filter((p) => new Date(p.createdAt) > weekAgo).length))}
      ${stat('Offene Kommentare', S.comments ? open.length : '–', I.inbox, '#ffb547', S.comments ? `${S.comments.comments.length} insgesamt` : 'wird geladen …')}
      ${stat('Gesamtreichweite', reach ? nf.format(reach) : '–', I.trend, '#2fd896', 'Follower & Abonnenten')}
    </div>

    <div class="grid grid-dash">
      <div class="card">
        <div class="card-head"><h3>Letzte Veröffentlichungen</h3><a class="link" href="#/compose">Neuer Post ${I.chevRight}</a></div>
        ${
          posts.length
            ? `<div class="list">${posts.slice(0, 7).map(postRow).join('')}</div>`
            : empty(I.film, 'Noch nichts veröffentlicht', 'Dein erstes Video ist nur einen Drag & Drop entfernt.', '<a class="btn btn-primary btn-sm" href="#/compose">Video hochladen</a>')
        }
      </div>
      <div class="stack">
        <div class="card">
          <div class="card-head"><h3>Neue Kommentare</h3><a class="link" href="#/inbox">Alle ${I.chevRight}</a></div>
          ${
            !S.comments
              ? '<div class="skeleton" style="height:60px"></div><div class="skeleton" style="height:60px"></div>'
              : open.length
                ? open.slice(0, 4).map(miniComment).join('')
                : empty(I.checkCircle, 'Alles beantwortet', 'Keine offenen Kommentare. Stark! ✨')
          }
        </div>
        <div class="card">
          <div class="card-head"><h3>Kanäle</h3><a class="link" href="#/accounts">Verwalten ${I.chevRight}</a></div>
          ${ORDER.map(platformRow).join('')}
        </div>
      </div>
    </div>
  </div>`;
  if (!S.comments && S.accounts.length) loadComments();
}
function greeting() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
}
const stat = (label, value, icon, color, foot) =>
  `<div class="card stat" style="--stat-color:${color}"><div class="stat-label">${icon}${label}</div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`;
const empty = (icon, h, p, action = '') => `<div class="empty"><div class="ico">${icon}</div><h4>${h}</h4><p>${p}</p>${action}</div>`;

function tpill(t) {
  const st = t.status === 'done' ? I.check : t.status === 'error' ? I.x : I.loader;
  const inner = `${plogo(t.platform)}<span class="ellipsis" style="max-width:120px">${esc(t.accountName)}</span>${st.replace('<svg', '<svg class="st"')}`;
  return t.url
    ? `<a class="tpill ${t.status}" href="${esc(t.url)}" target="_blank" rel="noopener" title="${esc(t.message)}">${inner}</a>`
    : `<span class="tpill ${t.status}" title="${esc(t.message)}">${inner}</span>`;
}
function postRow(p) {
  const okCount = p.targets.filter((t) => t.status === 'done').length;
  return `<div class="list-item">
    ${p.thumb ? `<img class="post-thumb" src="${p.thumb}" alt="">` : `<span class="post-thumb" style="display:grid;place-items:center;color:var(--faint)">${I.film}</span>`}
    <div class="grow">
      <div class="row" style="gap:8px"><strong class="ellipsis">${esc((p.caption || p.media.originalName).split('\n')[0] || p.media.originalName)}</strong></div>
      <div class="muted small">${ago(p.createdAt)} · ${okCount}/${p.targets.length} erfolgreich</div>
      <div class="target-pills">${p.targets.map(tpill).join('')}</div>
    </div>
  </div>`;
}
function miniComment(c) {
  const acc = accById(c.accountId);
  return `<a class="mini-comment" href="#/inbox">
    ${avatar(c.author, c.authorAvatar, c.platform, 'sm')}
    <div class="grow"><div class="row small" style="gap:6px"><strong>${esc(c.author)}</strong><span class="muted">· ${ago(c.publishedAt)}${acc ? ` · ${esc(acc.name)}` : ''}</span></div>
    <p class="ellipsis">${esc(c.text)}</p></div></a>`;
}
function platformRow(p) {
  const list = accountsOf(p);
  const info = S.platforms[p];
  const status = list.length
    ? `<span class="badge ok"><span class="dot ok"></span>${list.length} verbunden</span>`
    : info?.configured
      ? `<a class="badge" href="#/accounts">Verbinden</a>`
      : `<a class="badge warn" href="#/setup">Einrichten</a>`;
  return `<div class="platform-row">${plogo(p)}<div class="grow"><strong>${PL[p].name}</strong></div>
    <div class="avatar-stack">${list.slice(0, 4).map((a) => accAvatar(a, '', false)).join('')}</div>${status}</div>`;
}

// ================= Composer =================
function freshCompose() {
  const targets = new Set();
  for (const p of ORDER) {
    const a = activeAcc(p);
    if (a) targets.add(a.id);
  }
  return {
    file: null, localUrl: null, media: null, meta: null, uploading: false, uploadPct: 0, uploadXhr: null,
    caption: '', captions: {}, custom: {},
    youtube: { title: '', privacy: 'public' },
    tiktok: { mode: 'direct', privacy: 'PUBLIC_TO_EVERYONE', allowComments: true, allowDuet: true, allowStitch: true },
    instagram: { shareToFeed: true },
    targets, preview: null, job: null,
  };
}
const C = () => (S.compose ||= freshCompose());
const selPlatforms = () => ORDER.filter((p) => [...C().targets].some((id) => accById(id)?.platform === p));
const captionFor = (p) => (C().custom[p] && C().captions[p]?.trim() ? C().captions[p] : C().caption);

function renderCompose() {
  const c = C();
  // nicht mehr existierende Accounts aus der Auswahl entfernen
  for (const id of [...c.targets]) if (!accById(id)) c.targets.delete(id);
  if (c.job) return renderJob();
  const sel = selPlatforms();
  if (!c.preview || !sel.includes(c.preview)) c.preview = sel[0] || 'tiktok';

  $('#view').innerHTML = `
  <div class="composer">
    <div class="composer-left">
      ${c.localUrl ? `<div class="preview-tabs">${(sel.length ? sel : ORDER).map((p) => `<button data-preview="${p}" class="${c.preview === p ? 'on' : ''}" title="Vorschau ${PL[p].name}">${plogo(p, 'sm')}</button>`).join('')}</div>` : ''}
      ${
        c.localUrl
          ? `<div class="phone" id="phone">
              <video src="${c.localUrl}" autoplay muted loop playsinline></video>
              <div class="phone-ui" id="phone-ui"></div>
              <button class="phone-remove" data-remove-video title="Video entfernen">${I.x}</button>
              ${c.uploading ? `<div class="upload-bar"><i style="width:${c.uploadPct}%"></i></div>` : ''}
            </div>
            <div class="file-meta">
              <span class="badge" title="${esc(c.file?.name)}">${I.film} <span class="ellipsis" style="max-width:150px">${esc(c.file?.name)}</span></span>
              ${c.meta ? `<span class="badge">${fmtDur(c.meta.duration)}</span><span class="badge">${c.meta.width}×${c.meta.height}</span>` : ''}
              <span class="badge">${fmtSize(c.file?.size || 0)}</span>
              <span class="badge ${c.uploading ? 'warn' : c.media ? 'ok' : 'err'}" id="upload-badge">${c.uploading ? `Lädt … ${c.uploadPct}%` : c.media ? 'Bereit' : 'Upload fehlgeschlagen'}</span>
            </div>`
          : `<label class="dropzone" id="dropzone">
              <input type="file" accept="video/*" hidden data-pick-video>
              <div class="dropzone-inner">
                <div class="ico">${I.upload}</div>
                <h3>Video hierher ziehen</h3>
                <p>oder klicken, um eine Datei auszuwählen</p>
                <div class="formats"><span class="badge">MP4</span><span class="badge">MOV</span><span class="badge">WebM</span><span class="badge">9:16 empfohlen</span></div>
              </div>
            </label>`
      }
    </div>

    <div class="stack">
      <div class="card">
        <div class="section-title"><span class="num">1</span>Wohin soll das Video?</div>
        ${ORDER.map(targetGroup).join('')}
      </div>

      <div class="card">
        <div class="section-title"><span class="num">2</span>Beschreibung</div>
        <div class="field">
          <textarea class="textarea" id="caption" placeholder="Worum geht's? Hashtags nicht vergessen … #fyp">${esc(c.caption)}</textarea>
          <div class="row" style="justify-content:space-between;flex-wrap:wrap">
            <div class="counters" id="counters"></div>
            <div class="hash-suggest" id="hash-suggest">${hashtagSuggestions().map((h) => `<button data-hashtag="${esc(h)}">${esc(h)}</button>`).join('')}</div>
          </div>
        </div>
        ${
          sel.length > 1
            ? `<div style="margin-top:16px" class="stack">
                <div class="row small muted">${I.sparkles.replace('<svg', '<svg style="width:15px;height:15px"')} Pro Plattform anpassen:</div>
                <div class="row" style="flex-wrap:wrap;gap:8px">${sel.map((p) => `<button class="chip ${c.custom[p] ? 'on' : ''}" data-custom="${p}">${plogo(p, 'xs')} ${PL[p].name}</button>`).join('')}</div>
                ${sel
                  .map(
                    (p) => `<div class="field custom-caption ${c.custom[p] ? 'show' : ''}" data-custom-field="${p}">
                      <div class="lbl"><span class="row" style="gap:8px">${plogo(p, 'xs')} Text für ${PL[p].name}</span><span class="muted small" data-count="${p}"></span></div>
                      <textarea class="textarea" style="min-height:90px" data-caption="${p}" placeholder="Leer lassen = Haupttext verwenden">${esc(c.captions[p] || '')}</textarea>
                    </div>`,
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>

      ${
        sel.some((p) => p !== 'discord')
          ? `<div class="card"><div class="section-title"><span class="num">3</span>Plattform-Einstellungen</div><div class="platform-opts">${sel.map(platformOptions).join('')}</div></div>`
          : ''
      }

      <div class="card">
        <div class="section-title"><span class="num">${sel.some((p) => p !== 'discord') ? 4 : 3}</span>Check vor dem Posten</div>
        <div class="checks" id="checks"></div>
      </div>

      <div class="publish-bar" id="publish-bar"></div>
    </div>
  </div>`;
  updateComposeLive();
}

function targetGroup(p) {
  const list = accountsOf(p);
  const c = C();
  return `<div class="target-group">
    <div class="target-group-head">${plogo(p, 'sm')} ${PL[p].name}
      ${list.length > 1 ? `<span class="muted small" style="font-weight:500">· ${list.filter((a) => c.targets.has(a.id)).length} von ${list.length} gewählt</span>` : ''}
    </div>
    <div class="target-accounts">
      ${list
        .map(
          (a) => `<div class="target-acc ${c.targets.has(a.id) ? 'on' : ''}" data-target="${a.id}" style="--pc:${PL[p].color}" role="checkbox" aria-checked="${c.targets.has(a.id)}" tabindex="0">
          ${accAvatar(a, 'sm', false)}
          <div><div class="nm">${esc(a.name)} </div><div class="hd">${esc(a.handle || '')}</div></div>
          <span class="tick">${I.check}</span>
        </div>`,
        )
        .join('')}
      <a class="target-add" href="#/accounts">${I.plus}${list.length ? 'Account' : `${PL[p].name} verbinden`}</a>
    </div>
  </div>`;
}

function platformOptions(p) {
  const c = C();
  if (p === 'youtube')
    return `<div class="popt"><div class="popt-head">${plogo(p, 'sm')} YouTube Shorts</div>
      <div class="field"><label>Titel <span class="muted small" id="yt-count"></span></label>
        <input class="input" id="yt-title" maxlength="100" placeholder="Leer = erste Zeile der Beschreibung" value="${esc(c.youtube.title)}"></div>
      <div class="field"><span class="lbl">Sichtbarkeit</span>
        <div class="seg" data-seg="youtube.privacy">${[['public', 'Öffentlich'], ['unlisted', 'Nicht gelistet'], ['private', 'Privat']].map(([v, l]) => `<button data-v="${v}" class="${c.youtube.privacy === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="hint">#Shorts wird automatisch an den Titel angehängt.</div></div>`;
  if (p === 'tiktok')
    return `<div class="popt"><div class="popt-head">${plogo(p, 'sm')} TikTok</div>
      <div class="field"><span class="lbl">Veröffentlichung</span>
        <div class="seg" data-seg="tiktok.mode"><button data-v="direct" class="${c.tiktok.mode === 'direct' ? 'on' : ''}">Direkt posten</button><button data-v="draft" class="${c.tiktok.mode === 'draft' ? 'on' : ''}">Als Entwurf</button></div></div>
      ${
        c.tiktok.mode === 'direct'
          ? `<div class="field"><span class="lbl">Wer darf das Video sehen?</span>
              <select class="select" data-field="tiktok.privacy">
                ${[['PUBLIC_TO_EVERYONE', 'Alle'], ['FOLLOWER_OF_CREATOR', 'Follower'], ['MUTUAL_FOLLOW_FRIENDS', 'Freunde'], ['SELF_ONLY', 'Nur ich']].map(([v, l]) => `<option value="${v}" ${c.tiktok.privacy === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select></div>
            ${toggle('tiktok.allowComments', 'Kommentare erlauben', c.tiktok.allowComments)}
            ${toggle('tiktok.allowDuet', 'Duett erlauben', c.tiktok.allowDuet)}
            ${toggle('tiktok.allowStitch', 'Stitch erlauben', c.tiktok.allowStitch)}`
          : `<div class="hint">Das Video landet in deiner TikTok-Inbox. Dort kannst du Sounds, Effekte und Text hinzufügen und es dann veröffentlichen.</div>`
      }</div>`;
  if (p === 'instagram')
    return `<div class="popt"><div class="popt-head">${plogo(p, 'sm')} Instagram Reels</div>
      ${toggle('instagram.shareToFeed', 'Auch im Profil-Feed zeigen', c.instagram.shareToFeed)}
      <div class="hint">Reels: 3 Sek. bis 15 Min., max. 30 Hashtags.</div></div>`;
  return '';
}
const toggle = (key, label, on) =>
  `<label class="toggle-row"><span>${label}</span><span class="toggle"><input type="checkbox" data-field="${key}" ${on ? 'checked' : ''}><span></span></span></label>`;

function hashtagSuggestions() {
  const used = new Set((C().caption.match(/#[\p{L}\p{N}_]+/gu) || []).map((h) => h.toLowerCase()));
  const fromPosts = S.posts.flatMap((p) => p.caption?.match(/#[\p{L}\p{N}_]+/gu) || []);
  const base = ['#fyp', '#foryou', '#reels', '#shorts', '#viral', '#creator', '#trending'];
  return [...new Set([...fromPosts, ...base])].filter((h) => !used.has(h.toLowerCase())).slice(0, 6);
}

function computeChecks() {
  const c = C();
  const sel = selPlatforms();
  const out = [];
  const add = (level, text) => out.push({ level, text });
  if (!c.file) add('err', 'Noch kein Video ausgewählt.');
  else if (c.uploading) add('warn', `Video wird hochgeladen (${c.uploadPct} %) …`);
  else if (!c.media) add('err', 'Upload fehlgeschlagen – bitte Video erneut auswählen.');
  if (!c.targets.size) add('err', 'Wähle mindestens einen Account aus.');
  if (c.meta) {
    const r = c.meta.width / c.meta.height;
    if (Math.abs(r - 9 / 16) < 0.03) add('ok', `Hochformat 9:16 (${c.meta.width}×${c.meta.height}) – perfekt für Shorts, Reels & TikTok.`);
    else add('warn', `Format ${c.meta.width}×${c.meta.height} ist kein 9:16-Hochformat – wird evtl. mit Rändern oder beschnitten angezeigt.`);
    const d = c.meta.duration;
    if (sel.includes('youtube') && d > 180) add('warn', `YouTube: ${fmtDur(d)} ist länger als 3 Min. – wird als normales Video statt als Short veröffentlicht.`);
    if (sel.includes('instagram') && (d < 3 || d > 900)) add('err', 'Instagram: Reels müssen zwischen 3 Sekunden und 15 Minuten lang sein.');
    if (sel.includes('tiktok') && d > 600) add('warn', 'TikTok: Über 10 Min. – je nach Account ist das evtl. nicht erlaubt.');
  }
  if (sel.includes('discord') && c.file && c.file.size > 10 * 1024 * 1024)
    add('warn', `Discord: ${fmtSize(c.file.size)} – Webhooks erlauben ohne Server-Boost nur 10 MB.`);
  for (const p of sel) {
    const len = [...captionFor(p)].length;
    if (len > PL[p].limit) add('err', `${PL[p].name}: Text ist ${len - PL[p].limit} Zeichen zu lang.`);
  }
  if (sel.includes('instagram') && (captionFor('instagram').match(/#[\p{L}\p{N}_]+/gu) || []).length > 30)
    add('err', 'Instagram: Maximal 30 Hashtags erlaubt.');
  if (sel.includes('youtube') && !c.youtube.title.trim() && !c.caption.trim() && c.file)
    add('warn', 'YouTube: Kein Titel – es wird der Dateiname verwendet.');
  if (sel.includes('tiktok') && c.tiktok.mode === 'direct' && [...c.targets].some((id) => accById(id)?.platform === 'tiktok'))
    add('info', 'TikTok: Solange deine App nicht von TikTok geprüft ist, erscheinen Direkt-Posts nur privat („Nur ich“).');
  if (!out.some((x) => x.level === 'err' || x.level === 'warn') && c.media) add('ok', 'Alles bereit zum Veröffentlichen!');
  return out;
}

function updateComposeLive() {
  const c = C();
  const sel = selPlatforms();
  // Zähler
  const counters = $('#counters');
  if (counters)
    counters.innerHTML = (sel.length ? sel : []).map((p) => {
      const len = [...captionFor(p)].length;
      return `<span class="counter ${len > PL[p].limit ? 'over' : ''}">${plogo(p)} ${len}/${PL[p].limit}</span>`;
    }).join('');
  $$('[data-count]').forEach((el) => {
    const p = el.dataset.count;
    el.textContent = `${[...(c.captions[p] || '')].length}/${PL[p].limit}`;
  });
  const ytc = $('#yt-count');
  if (ytc) ytc.textContent = `${c.youtube.title.length}/100`;
  // Vorschau
  const ui = $('#phone-ui');
  if (ui) ui.innerHTML = phoneUi(c.preview);
  // Checks
  const checks = computeChecks();
  const ce = $('#checks');
  if (ce)
    ce.innerHTML = checks
      .map((x) => `<div class="check-item ${x.level}">${x.level === 'ok' ? I.checkCircle : x.level === 'err' ? I.xCircle : x.level === 'info' ? I.info : I.alert}<span>${esc(x.text)}</span></div>`)
      .join('');
  // Publish-Bar
  const bar = $('#publish-bar');
  if (bar) {
    const accs = [...c.targets].map(accById).filter(Boolean);
    const blocked = checks.some((x) => x.level === 'err') || c.uploading;
    bar.innerHTML = `<div class="summary">
        <div class="avatar-stack">${accs.slice(0, 6).map((a) => accAvatar(a, 'sm', true)).join('')}</div>
        <div class="grow"><strong>${accs.length} ${accs.length === 1 ? 'Account' : 'Accounts'}</strong>
        <div class="muted small ellipsis">${sel.map((p) => PL[p].name).join(' · ') || 'Keine Plattform gewählt'}</div></div>
      </div>
      <button class="btn btn-primary btn-lg" id="publish-btn" ${blocked ? 'disabled' : ''}>${c.uploading ? '<span class="spinner"></span> Lädt hoch …' : `${I.send} Jetzt veröffentlichen`}</button>`;
  }
}

function phoneUi(p) {
  const c = C();
  const acc = [...c.targets].map(accById).find((a) => a?.platform === p) || activeAcc(p) || { name: 'dein.account', handle: '@dein.account', platform: p };
  const cap = esc(captionFor(p) || 'Deine Beschreibung erscheint hier …');
  const handle = esc(acc.handle || acc.name);
  if (p === 'tiktok')
    return `<div class="shade"></div><div class="top"><span>Folge ich</span><span class="on">Für dich</span></div>
      <div class="rail"><div>${avatar(acc.name, acc.avatar)}</div><div>${I.heartFill}12,4K</div><div>${I.msgFill}318</div><div>${I.bookmarkFill}1.204</div><div>${I.shareFill}Teilen</div></div>
      <div class="meta"><div class="who">${handle}</div><div class="cap">${cap}</div></div>`;
  if (p === 'instagram')
    return `<div class="shade"></div><div class="top" style="text-align:left;left:14px;font-size:17px">Reels</div>
      <div class="rail"><div>${I.heart}8.921</div><div>${I.msg}204</div><div>${I.send}</div></div>
      <div class="meta"><div class="who">${avatar(acc.name, acc.avatar)} ${handle} <span style="border:1px solid rgba(255,255,255,.7);border-radius:7px;padding:1px 8px;font-size:11px">Folgen</span></div><div class="cap">${cap}</div></div>`;
  if (p === 'youtube') {
    let title = (c.youtube.title || captionFor('youtube').split('\n')[0] || c.file?.name || 'Titel').trim();
    if (!/#shorts/i.test(title)) title += ' #Shorts';
    return `<div class="shade"></div><div class="yt-badge">${plogo('youtube')} Shorts</div>
      <div class="rail"><div>${I.thumbFill}24K</div><div>${I.msgFill}512</div><div>${I.shareFill}Teilen</div></div>
      <div class="meta"><div class="who">${avatar(acc.name, acc.avatar)} ${handle} <span style="background:white;color:black;border-radius:99px;padding:2px 10px;font-size:11px;text-shadow:none">Abonnieren</span></div><div class="cap">${esc(title)}</div></div>`;
  }
  return `<div class="discord-card"><div class="row" style="gap:8px;margin-bottom:4px">${avatar(acc.name, acc.avatar, null, 'sm')}<strong>${esc(acc.name)}</strong><span class="badge" style="height:16px;font-size:9.5px;background:#5865f2;color:white;border:0">APP</span></div><div style="white-space:pre-line">${cap}</div></div>`;
}

// ---------- Datei / Upload ----------
function handleFile(file) {
  if (!file) return;
  if (!file.type.startsWith('video/')) return toast('Bitte eine Videodatei auswählen.', 'err');
  const c = C();
  if (c.job) S.compose = freshCompose();
  const cc = C();
  cc.uploadXhr?.abort();
  if (cc.localUrl) URL.revokeObjectURL(cc.localUrl);
  Object.assign(cc, { file, localUrl: URL.createObjectURL(file), media: null, meta: null, uploading: true, uploadPct: 0 });

  const v = document.createElement('video');
  v.preload = 'metadata';
  v.onloadedmetadata = () => {
    cc.meta = { duration: v.duration, width: v.videoWidth, height: v.videoHeight };
    v.currentTime = Math.min(1, v.duration / 3);
    if (route().name === 'compose') renderCompose();
  };
  // Vorschaubild für die Übersicht erzeugen
  v.onseeked = () => {
    try {
      const w = 180, h = Math.round((w * v.videoHeight) / v.videoWidth) || 320;
      const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
      cv.getContext('2d').drawImage(v, 0, 0, w, h);
      cc.thumb = cv.toDataURL('image/jpeg', 0.7);
    } catch {}
  };
  v.muted = true;
  v.src = cc.localUrl;

  uploadChunked(cc, file);
  if (route().name !== 'compose') location.hash = '#/compose';
  else renderCompose();
}

async function uploadChunked(cc, file) {
  const ctrl = { aborted: false };
  cc.uploadXhr = { abort: () => (ctrl.aborted = true) };
  const setPct = (pct) => {
    cc.uploadPct = pct;
    const bar = $('.upload-bar i');
    if (bar) bar.style.width = `${pct}%`;
    const b = $('#upload-badge');
    if (b) b.textContent = `Lädt … ${pct}%`;
  };
  try {
    const init = await api('upload_init', { body: { name: file.name, size: file.size, mime: file.type } });
    const chunk = init.chunkSize;
    for (let offset = 0; offset < file.size; ) {
      if (ctrl.aborted) return;
      const part = file.slice(offset, offset + chunk);
      let tries = 0;
      for (;;) {
        try {
          const r = await api(`upload_chunk&id=${init.id}&offset=${offset}`, { raw: part });
          offset = r.received;
          break;
        } catch (e) {
          if (++tries >= 4 || /anmelden/.test(e.message)) throw e;
          await new Promise((r) => setTimeout(r, 1500 * tries));
        }
      }
      setPct(Math.round((offset / file.size) * 100));
    }
    cc.media = await api('upload_finish', { body: { id: init.id } });
  } catch (e) {
    if (!ctrl.aborted) toast(`Upload fehlgeschlagen: ${e.message}`, 'err');
  }
  cc.uploading = false;
  if (!ctrl.aborted && route().name === 'compose' && S.compose === cc) renderCompose();
}

function runTarget(postId, index) {
  // Diese Anfrage läuft, bis das Video hochgeladen ist; der Fortschritt kommt über pollJob.
  api('run_target', { body: { postId, index } }).catch(() => {});
}

async function publish() {
  const c = C();
  const btn = $('#publish-btn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Startet …';
  const custom = Object.fromEntries(ORDER.filter((p) => c.custom[p] && c.captions[p]?.trim()).map((p) => [p, c.captions[p]]));
  try {
    const post = await api('publish', {
      body: {
        thumb: c.thumb,
        media: c.media,
        caption: c.caption,
        captions: custom,
        targets: [...c.targets],
        youtube: c.youtube,
        tiktok: c.tiktok,
        instagram: c.instagram,
        meta: c.meta,
      },
    });
    c.job = post;
    S.posts.unshift(post);
    renderJob();
    post.targets.forEach((_, i) => runTarget(post.id, i));
    pollJob(post.id);
  } catch (e) {
    toast(e.message, 'err');
    updateComposeLive();
  }
}

async function pollJob(id) {
  const c = C();
  if (c.polling === id) return;
  c.polling = id;
  while (c.job && c.job.id === id) {
    await new Promise((r) => setTimeout(r, 1200));
    try {
      const post = await api(`post&id=${id}`);
      c.job = post;
      const i = S.posts.findIndex((p) => p.id === id);
      if (i >= 0) S.posts[i] = post;
      if (route().name === 'compose' && S.compose === c) renderJob();
      if (post.finishedAt) {
        const ok = post.targets.filter((t) => t.status === 'done').length;
        toast(ok === post.targets.length ? 'Überall veröffentlicht! 🎉' : `${ok} von ${post.targets.length} erfolgreich`, ok === post.targets.length ? 'ok' : 'err');
        break;
      }
    } catch {
      break;
    }
  }
  c.polling = null;
}

function renderJob() {
  const c = C();
  const job = c.job;
  const finished = !!job.finishedAt;
  const ok = job.targets.filter((t) => t.status === 'done').length;
  const total = job.targets.length;
  const allOk = finished && ok === total;
  const items = job.targets
    .map(
      (t, idx) => `<div class="progress-item ${t.status}">
      ${plogo(t.platform, 'lg')}
      <div class="grow">
        <div class="row" style="justify-content:space-between"><strong class="ellipsis">${esc(t.accountName)} </strong>
          <span class="muted small">${t.status === 'done' ? 'Fertig' : t.status === 'error' ? 'Fehler' : `${t.progress || 0} %`}</span></div>
        <div class="bar"><i style="width:${t.status === 'error' ? 100 : t.progress || 0}%"></i></div>
        <div class="msg">${esc(t.message || '')}</div>
      </div>
      ${t.url ? `<a class="btn btn-sm" href="${esc(t.url)}" target="_blank" rel="noopener">${I.external} Ansehen</a>` : ''}
      ${t.status === 'error' && finished ? `<button class="btn btn-sm" data-retry="${idx}">${I.refresh} Erneut</button>` : ''}
    </div>`,
    )
    .join('');
  const existing = $('#job-view');
  const hero = `<div class="result-hero">
      <div class="ico" style="${finished && !allOk ? 'background:var(--warn)' : ''}">${finished ? (allOk ? I.check : I.alert) : '<span class="spinner" style="width:28px;height:28px;border-width:3px"></span>'}</div>
      <h2>${finished ? (allOk ? 'Überall veröffentlicht!' : `${ok} von ${total} erfolgreich`) : 'Wird veröffentlicht …'}</h2>
      <p class="muted">${finished ? (allOk ? 'Dein Video ist jetzt auf allen gewählten Kanälen.' : 'Bei einigen Kanälen gab es Probleme – Details siehe unten.') : 'Du kannst diese Seite offen lassen oder schon weiterarbeiten.'}</p>
    </div>`;
  if (existing) {
    $('#job-hero').innerHTML = hero;
    $('#job-items').innerHTML = items;
    $('#job-actions').hidden = !finished;
    return;
  }
  $('#view').innerHTML = `<div style="max-width:720px;margin:20px auto" id="job-view" class="card">
    <div id="job-hero">${hero}</div>
    <div class="progress-list" id="job-items">${items}</div>
    <div class="row" id="job-actions" style="justify-content:center;margin-top:22px" ${finished ? '' : 'hidden'}>
      <button class="btn btn-primary" data-new-post>${I.plus} Neuer Post</button>
      <a class="btn" href="#/">${I.home} Zur Übersicht</a>
    </div>
  </div>`;
}

// ================= Posteingang =================
function renderInbox() {
  if (!S.accounts.length) {
    $('#view').innerHTML = `<div class="card">${empty(I.inbox, 'Noch keine Accounts verbunden', 'Verbinde deine Kanäle, dann landen hier alle Kommentare von YouTube, Instagram und Discord an einer Stelle.', '<a class="btn btn-primary" href="#/accounts">Accounts verbinden</a>')}</div>`;
    return;
  }
  if (!S.comments && !S.commentsLoading) loadComments();
  const f = S.inbox;
  const all = S.comments?.comments || [];
  const countBy = (fn) => all.filter((c) => !c.done && fn(c)).length;
  const sources = S.comments?.sources || [];
  // gleiche Hinweise (z. B. TikTok ohne Kommentar-API) nur einmal pro Plattform zeigen
  const seen = new Set();
  const notes = sources.filter((s) => s.status !== 'ok' && !seen.has(s.platform + s.message) && seen.add(s.platform + s.message));

  $('#view').innerHTML = `
  <div class="inbox">
    <div class="inbox-side">
      <div class="card" style="padding:12px">
        <div class="filter-list">
          <button class="filter-btn ${f.platform === 'all' ? 'on' : ''}" data-filter-platform="all"><span class="ico-all">${I.inbox}</span>Alle Kanäle<span class="cnt">${countBy(() => true)}</span></button>
          ${ORDER.filter((p) => accountsOf(p).length)
            .map((p) => `<button class="filter-btn ${f.platform === p ? 'on' : ''}" data-filter-platform="${p}">${plogo(p, 'sm')}${PL[p].name}<span class="cnt">${countBy((c) => c.platform === p)}</span></button>`)
            .join('')}
        </div>
      </div>
      <div class="card" style="padding:14px">
        <div class="seg" style="margin-bottom:12px">${[['open', 'Offen'], ['done', 'Erledigt'], ['all', 'Alle']].map(([v, l]) => `<button data-filter-status="${v}" class="${f.status === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <select class="select" data-filter-account>
          <option value="all">Alle Accounts</option>
          ${S.accounts.filter((a) => f.platform === 'all' || a.platform === f.platform).map((a) => `<option value="${a.id}" ${f.account === a.id ? 'selected' : ''}>${PL[a.platform].name} · ${esc(a.name)}</option>`).join('')}
        </select>
      </div>
      ${
        notes.length
          ? `<div class="source-notes">${notes
              .map((s) => {
                const a = accById(s.accountId);
                const label = s.status === 'error' ? a?.name || '' : PL[s.platform].name;
                return `<div class="source-note ${s.status === 'error' ? 'err' : ''}">${plogo(s.platform, 'xs')}<div><strong style="color:var(--text)">${esc(label)}</strong><br>${esc(s.message)}</div></div>`;
              })
              .join('')}</div>`
          : ''
      }
    </div>
    <div>
      <div class="inbox-toolbar">
        <div class="search">${I.search}<input class="input" id="inbox-search" placeholder="Kommentare, Namen oder Beiträge durchsuchen …" value="${esc(f.q)}"></div>
        <button class="btn" data-refresh-comments ${S.commentsLoading ? 'disabled' : ''}>${S.commentsLoading ? '<span class="spinner" style="border-color:var(--border-strong);border-top-color:var(--text)"></span>' : I.refresh} Aktualisieren</button>
      </div>
      <div id="comment-list"></div>
    </div>
  </div>`;
  renderInboxList();
}

function filteredComments() {
  const f = S.inbox;
  const q = f.q.trim().toLowerCase();
  return (S.comments?.comments || []).filter(
    (c) =>
      (f.platform === 'all' || c.platform === f.platform) &&
      (f.account === 'all' || c.accountId === f.account) &&
      (f.status === 'all' || (f.status === 'done' ? c.done : !c.done)) &&
      (!q || [c.text, c.author, c.postTitle].some((x) => String(x || '').toLowerCase().includes(q))),
  );
}

function renderInboxList() {
  const el = $('#comment-list');
  if (!el) return;
  if (!S.comments) {
    el.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    return;
  }
  const list = filteredComments();
  if (!list.length) {
    el.innerHTML = `<div class="card">${
      S.inbox.status === 'open' && !S.inbox.q
        ? empty(I.checkCircle, 'Inbox Zero! 🎉', 'Alle Kommentare sind beantwortet oder erledigt.')
        : empty(I.search, 'Nichts gefunden', 'Für diese Filter gibt es keine Kommentare.')
    }</div>`;
    return;
  }
  el.innerHTML = list.map(commentCard).join('');
}

function commentCard(c) {
  const acc = accById(c.accountId);
  const open = S.replyOpen.has(c.id);
  return `<article class="comment ${c.done ? 'done' : ''}" data-comment="${esc(c.id)}">
    ${avatar(c.author, c.authorAvatar, c.platform)}
    <div class="grow">
      <div class="comment-head">
        <strong>${esc(c.author)}</strong>
        <span class="sep">·</span><span class="muted">${ago(c.publishedAt)}</span>
        ${acc ? `<span class="badge" title="Eingegangen bei">${esc(acc.name)}</span>` : ''}
        ${c.likeCount ? `<span class="likes">${I.heart}${nf.format(c.likeCount)}</span>` : ''}
      </div>
      <div class="comment-text">${esc(c.text)}</div>
      ${
        c.postTitle
          ? `<${c.postUrl ? `a href="${esc(c.postUrl)}" target="_blank" rel="noopener"` : 'span'} class="comment-post">${c.postThumb ? `<img src="${esc(c.postThumb)}" alt="">` : `<span class="ph">${I.film}</span>`}<span class="ellipsis">${esc(c.postTitle)}</span></${c.postUrl ? 'a' : 'span'}>`
          : ''
      }
      ${
        c.replies?.length
          ? `<div class="replies">${c.replies.map((r) => `<div class="reply ${r.own ? 'own' : ''}"><strong>${esc(r.author)}</strong> <span class="muted small">· ${ago(r.publishedAt)}</span><div>${esc(r.text)}</div></div>`).join('')}</div>`
          : ''
      }
      ${
        open
          ? `<div class="reply-box"><textarea class="textarea" data-reply-input placeholder="Antwort an ${esc(c.author)} …" rows="1"></textarea>
             <button class="btn btn-primary" data-send-reply>${I.send}</button></div>`
          : ''
      }
      <div class="comment-actions">
        ${c.canReply ? `<button class="btn btn-sm ${open ? '' : 'btn-ghost'}" data-toggle-reply>${I.reply} Antworten</button>` : ''}
        <button class="btn btn-sm btn-ghost" data-toggle-done>${c.done ? `${I.undo} Wieder öffnen` : `${I.check} Erledigt`}</button>
        ${c.postUrl ? `<a class="btn btn-sm btn-ghost" href="${esc(c.postUrl)}" target="_blank" rel="noopener">${I.external} Auf ${PL[c.platform].name} öffnen</a>` : ''}
      </div>
    </div>
  </article>`;
}

async function sendReply(card) {
  const id = card.dataset.comment;
  const c = S.comments.comments.find((x) => x.id === id);
  const input = $('[data-reply-input]', card);
  const text = input.value.trim();
  if (!text) return input.focus();
  const btn = $('[data-send-reply]', card);
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  try {
    const res = await api('reply', { body: { accountId: c.accountId, commentId: c.commentId, text } });
    c.replies = [...(c.replies || []), res.reply];
    c.done = true;
    S.replyOpen.delete(id);
    toast('Antwort gesendet');
    renderNav();
    renderInbox();
  } catch (e) {
    toast(e.message, 'err');
    btn.disabled = false;
    btn.innerHTML = I.send;
  }
}

// ================= Accounts =================
function renderAccounts() {
  const params = route().params;
  if (params.get('connected')) {
    const a = accById(params.get('connected'));
    toast(a ? `${PL[a.platform].name}: ${a.name} verbunden` : 'Account verbunden');
    history.replaceState(null, '', '#/accounts');
  }
  if (params.get('error')) {
    toast(params.get('error'), 'err');
    history.replaceState(null, '', '#/accounts');
  }
  $('#view').innerHTML = `<div class="grid grid-2">${ORDER.map(platformCard).join('')}</div>`;
}

function platformCard(p) {
  const info = S.platforms[p] || {};
  const list = accountsOf(p);
  const status =
    p === 'discord'
      ? `<span class="badge ok">Webhooks</span>`
      : info.configured
        ? `<span class="badge ok"><span class="dot ok"></span>API verbunden</span>`
        : `<span class="badge warn">Noch nicht eingerichtet</span>`;
  const connect =
    p === 'discord'
      ? `<form class="webhook-form" data-webhook-form>
          <input class="input" name="url" placeholder="https://discord.com/api/webhooks/…" required>
          <input class="input" name="label" placeholder="Name (optional)" style="flex:0 1 160px;min-width:120px">
          <button class="btn btn-primary">${I.link} Verbinden</button>
        </form>`
      : `<div class="connect-row">
          ${info.configured ? `<a class="btn btn-primary" href="auth/${p}.php">${I.plus} ${list.length ? 'Weiteren Account verbinden' : 'Account verbinden'}</a>` : `<a class="btn btn-primary" href="#/setup">${I.key} API einrichten</a>`}
        </div>`;
  const tip = {
    tiktok: 'Mehrere TikTok-Accounts: einfach nacheinander verbinden. TikTok fragt bei jeder Verbindung neu, welcher Account freigegeben wird. Bist du im Browser schon eingeloggt, wechsle dort vorher den Account.',
    instagram: 'Mehrere Instagram-Accounts: nacheinander verbinden – die Anmeldung wird jedes Mal neu abgefragt. Nur Creator- oder Business-Accounts können per API posten.',
    youtube: 'Bei jeder Verbindung erscheint die Google-Kontoauswahl. Für Brand-Accounts wähle dort den gewünschten Kanal.',
    discord: info.comments ? 'Bot-Token aktiv: Nachrichten in verbundenen Kanälen erscheinen im Kommentar-Posteingang.' : 'Pro Kanal einen Webhook anlegen (Kanal → Integrationen → Webhooks). Für Kommentare optional einen Bot einrichten.',
  }[p];
  return `<div class="card platform-card" id="pc-${p}">
    <div class="platform-card-head">${plogo(p, 'lg')}<div class="grow"><h3>${PL[p].name}</h3><div class="muted small">${list.length ? `${list.length} ${list.length === 1 ? 'Account' : 'Accounts'}` : 'Noch nicht verbunden'}</div></div>${status}</div>
    ${
      list.length
        ? `<div class="acc-list">${list
            .map((a) => {
              const isActive = S.active[p] === a.id;
              return `<div class="acc-row ${isActive ? 'active' : ''}" style="--pc:${PL[p].color}">
                ${accAvatar(a, '', false)}
                <div class="grow"><div class="nm ellipsis">${esc(a.name)}  ${isActive ? '<span class="badge ok">Aktiv</span>' : ''}</div>
                <div class="muted small ellipsis">${esc(a.handle || '')}${a.followers ? ` · ${nf.format(a.followers)} ${p === 'youtube' ? 'Abonnenten' : 'Follower'}` : ''}</div></div>
                <div class="acc-actions">
                  ${isActive ? '' : `<button class="btn btn-sm" data-activate="${a.id}">${I.swap} Wechseln</button>`}
                  <button class="icon-btn btn-danger" style="width:32px;height:32px;border-radius:10px" data-remove-account="${a.id}" title="Trennen">${I.trash}</button>
                </div>
              </div>`;
            })
            .join('')}</div>`
        : ''
    }
    ${connect}
    <div class="info-box">${I.info}<span>${tip}</span></div>
  </div>`;
}

// ================= Einrichtung =================
function renderSetup() {
  const err = route().params.get('error');
  if (err) {
    toast(err, 'err');
    history.replaceState(null, '', '#/setup');
  }
  $('#view').innerHTML = `<div class="stack">
    <div class="grid grid-2">
      <div class="card">
        <div class="card-head"><h3>So verbindest du deine Kanäle</h3></div>
        <ol class="setup-steps">
          <li><span>Lege bei jeder Plattform eine Entwickler-App an (Anleitung unten).</span></li>
          <li><span>Trage die Schlüssel per FTP in die Datei <code>config.php</code> ein.</span></li>
          <li><span>Hinterlege die angezeigte Redirect-URI in der jeweiligen Developer-Konsole.</span></li>
          <li><span>Unter <a href="#/accounts" style="text-decoration:underline">Accounts</a> auf „Account verbinden“ klicken – fertig.</span></li>
        </ol>
        <div class="info-box" style="margin-top:16px">${I.info}<span>Adresse dieser Installation: <code>${esc(S.baseUrl)}</code>. Stimmt sie nicht (z. B. hinter einem Proxy), trage sie in der <code>config.php</code> unter <code>base_url</code> ein.</span></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Server-Check</h3><button class="btn btn-sm btn-ghost" data-recheck>${I.refresh}</button></div>
        <div class="checks" id="system-checks"><div class="skeleton" style="height:120px"></div></div>
      </div>
    </div>
    <div class="grid grid-2">${ORDER.map(setupCard).join('')}</div>
  </div>`;
  loadSystemChecks();
}

async function loadSystemChecks() {
  try {
    const list = await api('system');
    const el = $('#system-checks');
    if (el)
      el.innerHTML = list
        .map((c) => `<div class="check-item ${c.ok ? 'ok' : 'warn'}">${c.ok ? I.checkCircle : I.alert}<span><strong>${esc(c.label)}</strong>${c.ok ? '' : `<br><span class="muted">${esc(c.hint)}</span>`}</span></div>`)
        .join('');
  } catch (e) {
    toast(e.message, 'err');
  }
}

function setupCard(p) {
  const info = S.platforms[p];
  if (!info) return '';
  return `<div class="card platform-card" id="setup-${p}">
    <div class="platform-card-head">${plogo(p, 'lg')}<div class="grow"><h3>${esc(info.name)}</h3>
      <div class="env-list" style="margin-top:4px">${info.configStatus.map((e) => `<span class="badge ${e.set ? 'ok' : ''}"><code>${esc(e.key)}</code>${e.set ? I.check : info.optionalKeys ? ' (optional)' : ''}</span>`).join('')}</div></div>
      ${p === 'discord' ? '<span class="badge ok">Sofort nutzbar</span>' : info.configured ? '<span class="badge ok"><span class="dot ok"></span>Eingerichtet</span>' : '<span class="badge warn">Offen</span>'}
    </div>
    <ol class="setup-steps">${info.steps.map((s) => `<li><span>${esc(s)}</span></li>`).join('')}</ol>
    ${info.redirectUri ? `<div class="field"><span class="lbl">Redirect-URI</span><div class="copy-field"><code>${esc(info.redirectUri)}</code><button class="btn btn-sm" data-copy="${esc(info.redirectUri)}">${I.copy} Kopieren</button></div></div>` : ''}
    ${info.comments === false && info.commentsReason ? `<div class="info-box">${I.info}<span>${esc(info.commentsReason)}</span></div>` : ''}
    <div class="info-box">${I.info}<span>${esc(info.note)}</span></div>
    <div><a class="btn" href="${esc(info.consoleUrl)}" target="_blank" rel="noopener">${I.external} Developer-Konsole öffnen</a></div>
  </div>`;
}

// ================= Events =================
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-switch],[data-activate],[data-target],[data-preview],[data-remove-video],[data-hashtag],[data-custom],[data-seg] button,#publish-btn,[data-new-post],[data-filter-platform],[data-filter-status],[data-refresh-comments],[data-toggle-reply],[data-toggle-done],[data-send-reply],[data-remove-account],[data-retry],[data-logout],[data-recheck],[data-copy],#theme-toggle');
  if (!t) {
    if (!e.target.closest('#popover')) closePopover();
    return;
  }
  const d = t.dataset;
  const c = S.compose;

  if (d.switch) {
    e.stopPropagation();
    if (!$('#popover').hidden && $('#popover').dataset.for === d.switch) return closePopover();
    switchPopover(d.switch, t);
    $('#popover').dataset.for = d.switch;
    return;
  }
  if (d.activate) return activate(d.activate).catch((err) => toast(err.message, 'err'));
  if (t.id === 'theme-toggle') return setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

  // Composer
  if (d.target) {
    c.targets.has(d.target) ? c.targets.delete(d.target) : c.targets.add(d.target);
    return renderCompose();
  }
  if (d.preview) {
    c.preview = d.preview;
    $$('[data-preview]').forEach((b) => b.classList.toggle('on', b.dataset.preview === d.preview));
    return updateComposeLive();
  }
  if ('removeVideo' in d) {
    c.uploadXhr?.abort();
    if (c.localUrl) URL.revokeObjectURL(c.localUrl);
    Object.assign(c, { file: null, localUrl: null, media: null, meta: null, uploading: false });
    return renderCompose();
  }
  if (d.hashtag) {
    const ta = $('#caption');
    c.caption = `${c.caption.replace(/\s*$/, '')}${c.caption.trim() ? ' ' : ''}${d.hashtag} `;
    ta.value = c.caption;
    ta.focus();
    $('#hash-suggest').innerHTML = hashtagSuggestions().map((h) => `<button data-hashtag="${esc(h)}">${esc(h)}</button>`).join('');
    return updateComposeLive();
  }
  if (d.custom) {
    c.custom[d.custom] = !c.custom[d.custom];
    if (c.custom[d.custom] && !c.captions[d.custom]) c.captions[d.custom] = c.caption;
    t.classList.toggle('on', c.custom[d.custom]);
    const field = $(`[data-custom-field="${d.custom}"]`);
    field.classList.toggle('show', c.custom[d.custom]);
    $('textarea', field).value = c.captions[d.custom] || '';
    if (c.custom[d.custom]) $('textarea', field).focus();
    return updateComposeLive();
  }
  if (t.matches('[data-seg] button')) {
    const [obj, key] = t.parentElement.dataset.seg.split('.');
    c[obj][key] = d.v;
    return obj === 'tiktok' ? renderCompose() : ($$('button', t.parentElement).forEach((b) => b.classList.toggle('on', b === t)), updateComposeLive());
  }
  if (t.id === 'publish-btn') return publish();
  if ('newPost' in d) {
    S.compose = freshCompose();
    return renderCompose();
  }

  // Posteingang
  if (d.filterPlatform) {
    S.inbox.platform = d.filterPlatform;
    S.inbox.account = 'all';
    return renderInbox();
  }
  if (d.filterStatus) {
    S.inbox.status = d.filterStatus;
    return renderInbox();
  }
  if ('refreshComments' in d) {
    loadComments(true);
    return renderInbox();
  }
  const card = t.closest('[data-comment]');
  if ('toggleReply' in d) {
    const id = card.dataset.comment;
    S.replyOpen.has(id) ? S.replyOpen.delete(id) : S.replyOpen.add(id);
    renderInboxList();
    $(`[data-comment="${CSS.escape(id)}"] [data-reply-input]`)?.focus();
    return;
  }
  if ('sendReply' in d) return sendReply(card);
  if ('toggleDone' in d) {
    const cm = S.comments.comments.find((x) => x.id === card.dataset.comment);
    cm.done = !cm.done;
    api('comment_state', { body: { id: cm.id, done: cm.done } }).catch((err) => toast(err.message, 'err'));
    renderNav();
    return renderInbox();
  }

  // Accounts
  if (d.removeAccount) {
    const a = accById(d.removeAccount);
    if (!confirm(`${PL[a.platform].name}-Account „${a.name}“ wirklich trennen?`)) return;
    await api('remove_account', { body: { id: a.id } });
    await loadState();
    S.comments = null;
    toast(`${a.name} getrennt`);
    renderSwitcher();
    renderNav();
    return renderAccounts();
  }
  if ('recheck' in d) return loadSystemChecks();
  if ('logout' in d) {
    await api('logout', { body: {} }).catch(() => {});
    location.hash = '#/';
    return showLogin();
  }
  if (d.retry !== undefined) {
    const post = S.compose?.job;
    if (!post) return;
    const i = Number(d.retry);
    post.targets[i] = { ...post.targets[i], status: 'pending', progress: 0, message: 'Neuer Versuch …' };
    post.finishedAt = null;
    renderJob();
    runTarget(post.id, i);
    return pollJob(post.id);
  }
  if (d.copy) {
    navigator.clipboard?.writeText(d.copy).then(() => toast('In die Zwischenablage kopiert'), () => toast('Kopieren nicht möglich', 'err'));
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePopover();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-target]')) {
    e.preventDefault();
    e.target.click();
  }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && e.target.matches('[data-reply-input]')) sendReply(e.target.closest('[data-comment]'));
});

document.addEventListener('input', (e) => {
  const t = e.target;
  const c = S.compose;
  if (t.id === 'caption') {
    c.caption = t.value;
    return updateComposeLive();
  }
  if (t.dataset.caption) {
    c.captions[t.dataset.caption] = t.value;
    return updateComposeLive();
  }
  if (t.id === 'yt-title') {
    c.youtube.title = t.value;
    return updateComposeLive();
  }
  if (t.id === 'inbox-search') {
    S.inbox.q = t.value;
    return renderInboxList();
  }
  if (t.matches('[data-reply-input]')) {
    t.style.height = 'auto';
    t.style.height = `${Math.min(160, t.scrollHeight + 2)}px`;
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('[data-pick-video]')) return handleFile(t.files[0]);
  if (t.dataset.field) {
    const [obj, key] = t.dataset.field.split('.');
    S.compose[obj][key] = t.type === 'checkbox' ? t.checked : t.value;
    return updateComposeLive();
  }
  if (t.matches('[data-filter-account]')) {
    S.inbox.account = t.value;
    return renderInboxList();
  }
});

document.addEventListener('submit', async (e) => {
  if (!e.target.matches('[data-webhook-form]')) return;
  e.preventDefault();
  const f = e.target;
  const btn = $('button', f);
  btn.disabled = true;
  try {
    const a = await api('discord', { body: { url: f.url.value, label: f.label.value } });
    await loadState();
    S.comments = null;
    toast(`Discord: ${a.name} verbunden`);
    renderSwitcher();
    renderNav();
    renderAccounts();
  } catch (err) {
    toast(err.message, 'err');
    btn.disabled = false;
  }
});

// Globales Drag & Drop
let dragDepth = 0;
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e) || document.body.classList.contains('locked')) return;
  e.preventDefault();
  dragDepth++;
  const dz = $('#dropzone');
  if (dz) dz.classList.add('over');
  else $('#drop-overlay').classList.add('show');
});
window.addEventListener('dragleave', (e) => {
  if (!hasFiles(e)) return;
  if (--dragDepth <= 0) {
    dragDepth = 0;
    $('#drop-overlay').classList.remove('show');
    $('#dropzone')?.classList.remove('over');
  }
});
window.addEventListener('dragover', (e) => hasFiles(e) && e.preventDefault());
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  if (document.body.classList.contains('locked')) return;
  dragDepth = 0;
  $('#drop-overlay').classList.remove('show');
  $('#dropzone')?.classList.remove('over');
  handleFile(e.dataTransfer.files[0]);
});

window.addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
window.addEventListener('resize', closePopover);

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  localStorage.setItem('postflow-theme', t);
  $('#theme-toggle').innerHTML = t === 'dark' ? I.sun : I.moon;
}

// ================= Anmeldung =================
let booted = false;

function showLogin(me = {}) {
  document.body.classList.add('locked');
  const step = me.step || 'password';
  $('#login').innerHTML = `
    <form class="login-card" id="login-form" autocomplete="on">
      <div class="brand" style="justify-content:center;padding:0 0 18px">
        <span class="brand-mark"><svg viewBox="0 0 32 32"><path d="M11 22V10h6a4 4 0 010 8h-6" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span class="brand-name">Postflow</span>
      </div>
      ${
        me.setupError
          ? `<div class="login-ico warn">${I.wrench}</div><h2>Fast geschafft</h2><p class="muted">${esc(me.setupError)}</p>
             <button type="button" class="btn btn-lg" style="width:100%;margin-top:8px" onclick="location.reload()">${I.refresh} Erneut prüfen</button>`
          : step === 'code'
            ? `<div class="login-ico">${I.mail}</div>
               <h2>Code eingeben</h2>
               <p class="muted">Wir haben dir einen 6-stelligen Code an <strong style="color:var(--text)">${esc(me.emailHint || 'deine E-Mail-Adresse')}</strong> geschickt.</p>
               <input class="input code-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="••••••" required autofocus>
               <button class="btn btn-primary btn-lg" style="width:100%">${I.checkCircle} Anmelden</button>
               <div class="row" style="justify-content:space-between;margin-top:12px">
                 <button type="button" class="btn btn-ghost btn-sm" data-login-back>${I.undo} Zurück</button>
                 <button type="button" class="btn btn-ghost btn-sm" data-resend>${I.refresh} Neuen Code senden</button>
               </div>`
            : `<div class="login-ico">${I.lock}</div>
               <h2>Willkommen zurück</h2>
               <p class="muted">Melde dich an, um deine Kanäle zu verwalten.</p>
               <input type="text" name="username" value="postflow" autocomplete="username" hidden>
               <input class="input" type="password" name="password" autocomplete="current-password" placeholder="Passwort" required autofocus>
               <button class="btn btn-primary btn-lg" style="width:100%">${me.twofa ? `${I.mail} Weiter` : `${I.arrowRight} Anmelden`}</button>
               ${me.twofa ? `<p class="muted small" style="margin:12px 0 0">Danach bekommst du einen Code per E-Mail.</p>` : ''}`
      }
      <div class="login-error" id="login-error"></div>
    </form>`;
  $('#login').hidden = false;
  $('#login [autofocus]')?.focus();
}

$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const btn = $('.btn-primary', f);
  const errEl = $('#login-error');
  errEl.textContent = '';
  btn.disabled = true;
  const label = btn.innerHTML;
  btn.innerHTML = '<span class="spinner"></span>';
  try {
    const me = f.code
      ? await api('verify', { body: { code: f.code.value }, noAuthRedirect: true })
      : await api('login', { body: { password: f.password.value }, noAuthRedirect: true });
    if (me.loggedIn) return enterApp();
    showLogin(me);
    if (me.step === 'code') toast('Code wurde verschickt – schau in dein Postfach.');
  } catch (err) {
    errEl.textContent = err.message;
    btn.disabled = false;
    btn.innerHTML = label;
    f.classList.remove('shake');
    f.offsetWidth;
    f.classList.add('shake');
    if (/erneut an|abgelaufen/.test(err.message)) setTimeout(async () => showLogin(await api('me')), 1600);
  }
});

$('#login').addEventListener('click', async (e) => {
  if (e.target.closest('[data-resend]')) {
    try {
      await api('resend', { body: {}, noAuthRedirect: true });
      toast('Neuer Code wurde verschickt.');
    } catch (err) {
      toast(err.message, 'err');
    }
  }
  if (e.target.closest('[data-login-back]')) {
    await api('logout', { body: {} }).catch(() => {});
    showLogin(await api('me'));
  }
});
$('#login').addEventListener('input', (e) => {
  if (e.target.name === 'code') {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    if (e.target.value.length === 6) e.target.form.requestSubmit();
  }
});

async function enterApp() {
  $('#login').hidden = true;
  $('#login').innerHTML = '';
  document.body.classList.remove('locked');
  try {
    await loadState();
  } catch (e) {
    if (document.body.classList.contains('locked')) return;
    $('#view').innerHTML = `<div class="card">${empty(I.alert, 'Server-Fehler', esc(e.message))}</div>`;
    return;
  }
  if (!booted) {
    booted = true;
    window.addEventListener('hashchange', navigate);
  }
  S.comments = null;
  navigate();
  if (S.accounts.length) loadComments();
}

// ---------- Start ----------
(async function init() {
  setTheme(localStorage.getItem('postflow-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  $('#new-post-btn').innerHTML = `${I.plus}<span>Neuer Post</span>`;
  $('#drop-icon').innerHTML = I.upload;
  let me;
  try {
    me = await api('me', { noAuthRedirect: true });
  } catch {
    document.body.classList.add('locked');
    $('#login').hidden = false;
    $('#login').innerHTML = `<div class="login-card"><div class="login-ico warn">${I.alert}</div><h2>Server nicht erreichbar</h2><p class="muted">api.php antwortet nicht. Läuft PHP 8.1 oder neuer auf deinem Webspace?</p></div>`;
    return;
  }
  if (me.loggedIn) enterApp();
  else showLogin(me);
})();
