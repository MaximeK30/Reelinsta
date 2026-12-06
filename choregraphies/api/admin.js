// POST /api/admin { action: 'status'|'delete'|'merge', id, status?, into? }
import crypto from 'node:crypto';
import * as db from '../lib/db.js';
import { route, body, HttpError } from '../lib/http.js';
import { normPseudo } from '../lib/auth.js';
import { requireAdmin } from '../lib/auth.js';
import { getReel, saveReel, deleteReel, mergeReels, bump } from '../lib/reels.js';

export default route(['POST'], async (req, res) => {
  await requireAdmin(req);
  const { action, id, status, into, pseudo } = body(req);
  if (action === 'resetlink') { // lien valable 48 h, utilisable une fois
    const p = normPseudo(pseudo);
    if (!(await db.get(`user:${p}`))) throw new HttpError(404, 'Membre introuvable');
    const code = crypto.randomBytes(12).toString('base64url');
    await db.set(`reset:${code}`, { pseudo: p, exp: Date.now() + 48 * 3600 * 1000 });
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || 'https';
    await bump(); return res.json({ url: `${proto}://${host}/?reset=${code}`, pseudo: p });
  }
  const reel = await getReel(id);
  if (!reel) throw new HttpError(404, 'Reel introuvable');

  if (action === 'status') {
    if (!['pending', 'validated', 'rejected'].includes(status)) throw new HttpError(400, 'Statut invalide');
    reel.status = status; reel.statusAt = Date.now();
    await saveReel(reel);
    await bump(); return res.json({ reel });
  }
  if (action === 'delete') { await deleteReel(reel.id); await bump(); return res.json({ ok: true }); }
  if (action === 'merge') {
    const target = await getReel(into);
    if (!target) throw new HttpError(404, 'Reel cible introuvable');
    const merged = await mergeReels(reel.id, target.id);
    if (!merged) throw new HttpError(400, 'Fusion impossible');
    await bump(); return res.json({ reel: merged });
  }
  throw new HttpError(400, 'Action inconnue');
});
