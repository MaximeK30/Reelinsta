// GET  /api/push                       → { configured, publicKey, devices }
// POST /api/push { action: 'subscribe', sub } | { action: 'unsubscribe', endpoint } | { action: 'test' }
import * as db from '../lib/db.js';
import { route, body, HttpError } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { pushConfigured, publicKey, saveSub, removeSub, subsOf, notifyAll } from '../lib/push.js';

export default route(['GET', 'POST'], async (req, res) => {
  const user = await requireUser(req);
  if (req.method === 'GET') return res.json({ configured: pushConfigured, publicKey, devices: (await subsOf(user.pseudo)).length });
  const b = body(req);
  if (b.action === 'subscribe') {
    if (!pushConfigured) throw new HttpError(503, 'Notifications pas encore configurées (clés VAPID manquantes)');
    if (!b.sub?.endpoint) throw new HttpError(400, 'Abonnement invalide');
    // Toute première activation des notifications : la cloche démarre vide
    const u = await db.get(`user:${user.pseudo}`);
    let bellClearedAt;
    if (u && !u.pushSince) {
      const first = (await subsOf(user.pseudo)).length === 0;
      u.pushSince = Date.now();
      if (first) { u.bellClearedAt = bellClearedAt = Date.now(); }
      await db.set(`user:${user.pseudo}`, u);
    }
    await saveSub(user.pseudo, b.sub, req.headers['user-agent']);
    return res.json({ ok: true, bellClearedAt });
  }
  if (b.action === 'unsubscribe') { if (b.endpoint) await removeSub(b.endpoint); return res.json({ ok: true }); }
  if (b.action === 'test') {
    const r = await notifyAll({ title: '🔔 Notifications activées', body: 'Tu seras prévenu·e à chaque nouvelle idée de danse.', tag: 'test', url: '/' }, { only: user.pseudo });
    return res.json(r);
  }
  throw new HttpError(400, 'Action inconnue');
});
