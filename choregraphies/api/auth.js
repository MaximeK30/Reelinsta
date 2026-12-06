// POST /api/auth?action=register|login|logout   GET /api/auth (moi)
import * as db from '../lib/db.js';
import { route, body, HttpError } from '../lib/http.js';
import { normPseudo, validPseudo, hashPassword, checkPassword, newToken, setSessionCookie, clearSessionCookie, currentUser, publicUser, isAdmin } from '../lib/auth.js';
import { notifyAll } from '../lib/push.js';

export default route(['GET', 'POST'], async (req, res) => {
  if (req.method === 'GET') {
    const u = await currentUser(req);
    if (u?.via === 'cookie') setSessionCookie(res, u.pseudo); // prolonge la connexion : plus jamais besoin de se reconnecter
    const members = u ? await db.smembers('users') : [];
    return res.json({ user: u ? publicUser(u) : null, members, demo: db.isDemo });
  }
  const action = req.query.action;
  const b = body(req);

  if (action === 'logout') { clearSessionCookie(res); return res.json({ ok: true }); }

  // Mot de passe oublié : prévient l'admin (notification), qui génère un lien depuis son profil
  if (action === 'forgot') {
    const p = normPseudo(b.pseudo);
    const user = validPseudo(p) && (await db.get(`user:${p}`));
    if (user) {
      const last = await db.get(`forgot:${p}`);
      if (!last || Date.now() - last > 10 * 60000) {
        await db.set(`forgot:${p}`, Date.now());
        const admins = [];
        for (const m of await db.smembers('users')) { const x = await db.get(`user:${m}`); if (isAdmin(x) && m !== p) admins.push(m); }
        if (admins.length) await notifyAll({ title: '🔑 Mot de passe oublié', body: `${p} n’arrive plus à se connecter. Touche pour lui créer un lien.`, url: '/?admin=reset&pseudo=' + encodeURIComponent(p), tag: `forgot-${p}` }, { only: admins });
      }
    }
    return res.json({ ok: true }); // même réponse que le compte existe ou non
  }
  // Lien de réinitialisation (créé par l'admin) : nouveau mot de passe + connexion directe
  if (action === 'reset') {
    const code = String(b.code || '').trim();
    const r = code && (await db.get(`reset:${code}`));
    if (!r || r.exp < Date.now()) throw new HttpError(400, 'Lien expiré ou déjà utilisé. Redemande-en un à Maxime.');
    const pw = String(b.password || '');
    if (pw.length < 4) throw new HttpError(400, 'Mot de passe trop court (4 caractères min.)');
    const user = await db.get(`user:${r.pseudo}`);
    if (!user) throw new HttpError(404, 'Compte introuvable');
    user.pass = hashPassword(pw);
    await db.set(`user:${r.pseudo}`, user);
    await db.del(`reset:${code}`);
    setSessionCookie(res, r.pseudo);
    return res.json({ user: publicUser(user) });
  }

  const pseudo = normPseudo(b.pseudo);
  const password = String(b.password || '');
  if (!validPseudo(pseudo)) throw new HttpError(400, 'Pseudo Instagram invalide');
  if (password.length < 4) throw new HttpError(400, 'Mot de passe trop court (4 caractères min.)');

  if (action === 'register') {
    if (process.env.INVITE_CODE && String(b.invite || '').trim() !== process.env.INVITE_CODE) throw new HttpError(403, 'Code d’invitation incorrect');
    if (await db.get(`user:${pseudo}`)) throw new HttpError(409, 'Ce pseudo a déjà un compte, connecte-toi');
    const first = (await db.smembers('users')).length === 0;
    const user = { pseudo, pass: hashPassword(password), token: newToken(), role: first && !process.env.ADMIN_PSEUDOS ? 'admin' : 'member', createdAt: Date.now(), bellClearedAt: Date.now() };
    await db.set(`user:${pseudo}`, user);
    await db.set(`token:${user.token}`, pseudo);
    await db.sadd('users', pseudo);
    setSessionCookie(res, pseudo);
    return res.json({ user: publicUser(user) });
  }

  if (action === 'login') {
    const user = await db.get(`user:${pseudo}`);
    if (!user || !checkPassword(password, user.pass)) throw new HttpError(401, 'Pseudo ou mot de passe incorrect');
    setSessionCookie(res, pseudo);
    return res.json({ user: publicUser(user) });
  }
  throw new HttpError(400, 'Action inconnue');
});
