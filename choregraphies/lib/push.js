// Notifications push (Web Push) — même mécanique que le site du mariage.
// Clés VAPID : VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (générées une fois : « npx web-push generate-vapid-keys »).
// Abonnements : hash choreo:push (champ = empreinte de l'endpoint → { user, sub, ua, at }).
import * as webpush from 'web-push';
import { createHash } from 'node:crypto';
import * as db from './db.js';

const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
export const pushConfigured = !!(pub && priv);
export const publicKey = pub || '';
if (pushConfigured) {
  try { webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:danses@example.com', pub, priv); }
  catch (e) { console.error('[push] clés VAPID invalides :', e.message); }
}

const KEY = 'push';
export const subId = (endpoint) => createHash('sha256').update(String(endpoint)).digest('hex').slice(0, 40);

export async function saveSub(user, sub, ua) {
  if (!sub?.endpoint) return null;
  const id = subId(sub.endpoint);
  await db.hset(KEY, id, { user, sub, ua: String(ua || '').slice(0, 160), at: Date.now() });
  return id;
}
export async function removeSub(endpoint) { await db.hdel(KEY, subId(endpoint)); }
export async function subsOf(user) { return Object.values((await db.hgetall(KEY)) || {}).filter((s) => s?.user === user); }

/* Envoie une notification à tout le monde sauf `except` (l'auteur de l'ajout).
   Ne lève jamais d'erreur : une notification ne doit pas faire échouer un ajout. */
export async function notifyAll(msg, { except = null, only = null, timeoutMs = 5000 } = {}) {
  if (!pushConfigured) return { sent: 0, skipped: 'not_configured' };
  const work = (async () => {
    const all = Object.entries((await db.hgetall(KEY)) || {}).map(([id, v]) => ({ id, ...(v || {}) }));
    const targets = all.filter((s) => s.sub?.endpoint && s.user !== except && (!only || [].concat(only).includes(s.user)));
    let sent = 0, removed = 0;
    await Promise.all(targets.map(async (s) => {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ ...msg, url: msg.url || '/' }), { TTL: 60 * 60 * 24, urgency: 'normal', topic: msg.tag ? msg.tag.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) : undefined });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { await db.hdel(KEY, s.id); removed++; } // téléphone désabonné
        else console.warn('[push] échec', e.statusCode || e.message);
      }
    }));
    return { sent, removed, targets: targets.length };
  })();
  try { return await Promise.race([work, new Promise((r) => setTimeout(() => r({ sent: 0, timeout: true }), timeoutMs))]); }
  catch (e) { console.warn('[push]', e.message); return { sent: 0, error: e.message }; }
}
