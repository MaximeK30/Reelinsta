// POST /api/superlike { id } : met ou retire un super like (3 max par personne, toutes idées confondues)
import * as db from '../lib/db.js';
import { route, body, HttpError } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { getReel, bump, SUPER_MAX } from '../lib/reels.js';

export default route(['POST'], async (req, res) => {
  const user = await requireUser(req);
  const reel = await getReel(body(req).id);
  if (!reel) throw new HttpError(404, 'Idée introuvable');
  const key = `sl:${reel.id}`;
  const mine = await db.smembers(key);
  if (mine.includes(user.pseudo)) {
    await db.srem(key, user.pseudo);
  } else {
    const ids = await db.smembers('reels');
    const all = await Promise.all(ids.map((i) => db.smembers(`sl:${i}`)));
    const used = all.filter((s) => s.includes(user.pseudo)).length;
    if (used >= SUPER_MAX) throw new HttpError(409, `Tu as déjà utilisé tes ${SUPER_MAX} super likes. Retire-en un pour le mettre ici.`);
    await db.sadd(key, user.pseudo);
  }
  await bump();
  res.json({ id: reel.id, superLikes: await db.smembers(key) });
});
