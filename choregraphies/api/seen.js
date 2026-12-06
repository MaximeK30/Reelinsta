// POST /api/seen { ids: [...] } : marque des idées comme vues.  { clearAll: true } : vide la cloche.
import * as db from '../lib/db.js';
import { route, body } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';

export default route(['POST'], async (req, res) => {
  const user = await requireUser(req);
  const b = body(req);
  let ids = (b.ids || []).filter((x) => typeof x === 'string' && x.length < 80).slice(0, 200);
  if (b.hide) { // cloche : supprimer une seule ligne
    const u = await db.get(`user:${user.pseudo}`);
    if (u) { u.bellHidden = [...new Set([...(u.bellHidden || []), String(b.hide).slice(0, 80)])].slice(-500); await db.set(`user:${user.pseudo}`, u); }
    await db.sadd(`seen:${user.pseudo}`, String(b.hide).slice(0, 80));
    return res.json({ ok: true });
  }
  if (b.clearAll) { // cloche : « Tout effacer »
    ids = await db.smembers('reels');
    const u = await db.get(`user:${user.pseudo}`);
    if (u) { u.bellClearedAt = Date.now(); await db.set(`user:${user.pseudo}`, u); }
  }
  for (const id of ids) await db.sadd(`seen:${user.pseudo}`, id);
  res.json({ ok: true, count: ids.length });
});
