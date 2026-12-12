import fs from 'node:fs';
import { env } from '../config.js';
import { request } from '../http.js';

const API = 'https://discord.com/api/v10';
const bot = () => ({ Authorization: `Bot ${env('DISCORD_BOT_TOKEN')}` });

export const meta = {
  id: 'discord',
  name: 'Discord',
  connect: 'webhook',
  envKeys: ['DISCORD_BOT_TOKEN (optional)'],
  consoleUrl: 'https://discord.com/developers/applications',
  get comments() {
    return !!env('DISCORD_BOT_TOKEN');
  },
  commentsReason:
    'Für Kommentare (Nachrichten im Kanal) wird ein Discord-Bot benötigt. Ohne Bot-Token wird nur gepostet.',
  steps: [
    'Discord-Server öffnen → Kanal bearbeiten → Integrationen → Webhooks → „Neuer Webhook“ → URL kopieren.',
    'Hier unter „Accounts“ bei Discord die Webhook-URL einfügen. Pro Kanal ein Webhook – beliebig viele möglich.',
    'Optional für den Kommentar-Posteingang: im Developer Portal einen Bot anlegen, „Message Content Intent“ aktivieren, Bot auf den Server einladen und DISCORD_BOT_TOKEN in die .env eintragen.',
  ],
  note: 'Webhook-Uploads sind ohne Server-Boost auf 10 MB pro Datei begrenzt.',
};

export const isConfigured = () => true;

export async function connectWebhook(url, label) {
  if (!/^https:\/\/(?:\w+\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/.test(url))
    throw new Error('Das sieht nicht nach einer Discord-Webhook-URL aus.');
  const w = await request(url);
  let channelName = null;
  let guildName = null;
  if (env('DISCORD_BOT_TOKEN')) {
    try {
      channelName = (await request(`${API}/channels/${w.channel_id}`, { headers: bot() })).name;
      guildName = (await request(`${API}/guilds/${w.guild_id}`, { headers: bot() })).name;
    } catch {}
  }
  return {
    externalId: w.id,
    name: label || guildName || w.name,
    handle: channelName ? `#${channelName}` : `Webhook „${w.name}“`,
    avatar: w.avatar ? `https://cdn.discordapp.com/avatars/${w.id}/${w.avatar}.png` : null,
    webhookUrl: url,
    extra: { channelId: w.channel_id, guildId: w.guild_id, webhookId: w.id },
  };
}

export async function publish(account, media, opts, progress) {
  progress({ status: 'uploading', progress: 10, message: 'Wird an Discord gesendet …' });
  const fd = new FormData();
  fd.append('payload_json', JSON.stringify({ content: opts.captionFor('discord').slice(0, 2000) }));
  const blob = await fs.openAsBlob(media.path, { type: media.mime });
  fd.append('files[0]', blob, media.originalName);
  const msg = await request(`${account.webhookUrl}?wait=true`, { method: 'POST', body: fd });
  const { guildId, channelId } = account.extra || {};
  return {
    remoteId: msg.id,
    url: guildId ? `https://discord.com/channels/${guildId}/${channelId}/${msg.id}` : null,
    message: 'In Discord gepostet',
  };
}

export async function fetchComments(account) {
  if (!env('DISCORD_BOT_TOKEN')) {
    const e = new Error(meta.commentsReason);
    e.unsupported = true;
    throw e;
  }
  const { channelId, guildId, webhookId } = account.extra;
  const msgs = await request(`${API}/channels/${channelId}/messages?limit=50`, { headers: bot() });
  const byId = new Map(msgs.map((m) => [m.id, m]));
  return msgs
    .filter((m) => m.webhook_id !== webhookId && !m.author?.bot && m.content)
    .map((m) => {
      const ref = m.message_reference?.message_id && byId.get(m.message_reference.message_id);
      return {
        commentId: m.id,
        author: m.member?.nick || m.author.global_name || m.author.username,
        authorAvatar: m.author.avatar ? `https://cdn.discordapp.com/avatars/${m.author.id}/${m.author.avatar}.png` : null,
        text: m.content,
        publishedAt: m.timestamp,
        likeCount: (m.reactions || []).reduce((s, r) => s + r.count, 0),
        postTitle: ref ? `Antwort auf: ${(ref.content || 'Beitrag').slice(0, 70)}` : account.handle,
        postUrl: `https://discord.com/channels/${guildId}/${channelId}/${m.id}`,
        replies: [],
      };
    });
}

export async function reply(account, commentId, text) {
  if (!env('DISCORD_BOT_TOKEN')) throw new Error('Kein Bot-Token konfiguriert.');
  await request(`${API}/channels/${account.extra.channelId}/messages`, {
    method: 'POST',
    headers: bot(),
    json: { content: text, message_reference: { message_id: commentId } },
  });
}
