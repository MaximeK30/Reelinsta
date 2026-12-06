// GET /api/debug : derniers partages refusés (admin) — pour diagnostiquer un Raccourci.
import * as db from '../lib/db.js';
import { route } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';

export default route(['GET'], async (req, res) => {
  await requireAdmin(req);
  res.json({ fails: (await db.get('debug:fails')) || [] });
});
