// POST /api/submit  { url | text, music?, note?, token? }
// Appelé par : la page /share (Android), le Raccourci iPhone (avec token), le formulaire du site.
import { route, body, HttpError } from '../lib/http.js';
import { requireUser } from '../lib/auth.js';
import { parseLink, resolveShortLink, enrich, flattenInput } from '../lib/media.js';
import * as db from '../lib/db.js';
import { notifyAll } from '../lib/push.js';
import { getReel, saveReel, bump } from '../lib/reels.js';
import { normCategory } from '../lib/categories.js';

export default route(['POST'], async (req, res) => {
  const user = await requireUser(req);
  const b = body(req);
  const received = flattenInput(b.url, b.text, b.title, b.input, b.link).trim();
  const raw = await resolveShortLink(received);
  let link = parseLink(raw);
  if (!link) {
    // Trace pour comprendre ce que le téléphone a envoyé (visible par l'admin dans son profil)
    const trace = { at: Date.now(), pseudo: user.pseudo, received: received.slice(0, 500), resolved: raw === received ? null : raw.slice(0, 500), type: req.headers['content-type'] || null, keys: Object.keys(b) };
    console.warn('Lien non reconnu', trace);
    try { const list = (await db.get('debug:fails')) || []; list.unshift(trace); await db.set('debug:fails', list.slice(0, 20)); } catch {}
    const snippet = received ? `« ${received.slice(0, 70)}${received.length > 70 ? '…' : ''} »` : 'rien (le Raccourci n’a envoyé aucun texte)';
    throw new HttpError(400, `Lien non reconnu. Reçu : ${snippet}`);
  }

  const music = String(b.music || '').trim().slice(0, 150) || null;
  const note = String(b.note || '').trim().slice(0, 300) || null;
  const category = normCategory(b.category);
  const existing = await getReel(link.id);

  if (existing) {
    const mine = existing.proposers.find((p) => p.pseudo === user.pseudo);
    const already = !!mine;
    if (!already) existing.proposers.push({ pseudo: user.pseudo, at: Date.now(), note });
    else if (note) mine.note = note;
    if (music && !existing.music) existing.music = music;
    if (category && !existing.category) existing.category = category;
    await saveReel(existing);
    const others = existing.proposers.filter((p) => p.pseudo !== user.pseudo).map((p) => '@' + p.pseudo);
    await bump(); return res.json({
      status: already ? 'already' : 'duplicate',
      message: already ? 'Tu avais déjà proposé ce reel 😉' : `Doublon : déjà proposé par ${others.join(', ')}. Tu es ajouté·e comme co-proposeur.`,
      reel: existing,
    });
  }

  const info = await enrich(link);
  if (info.canonical?.code && info.canonical.id === link.id) { link = info.canonical; }
  else if (!link.code && info.canonical?.code) {
    // le lien de partage cachait un reel déjà proposé ? → c'est un doublon
    const known = await getReel(info.canonical.id);
    if (known) {
      if (!known.proposers.some((p) => p.pseudo === user.pseudo)) known.proposers.push({ pseudo: user.pseudo, at: Date.now(), note });
      if (music && !known.music) known.music = music;
      if (category && !known.category) known.category = category;
      await saveReel(known);
      const others = known.proposers.filter((p) => p.pseudo !== user.pseudo).map((p) => '@' + p.pseudo);
      await bump(); return res.json({ status: 'duplicate', message: others.length ? `Doublon : déjà proposé par ${others.join(', ')}. Tu es ajouté·e comme co-proposeur.` : 'Tu avais déjà proposé ce reel 😉', reel: known });
    }
    link = info.canonical;
  }
  delete info.canonical;
  const reel = {
    ...link, ...info, music: music || info.music, category,
    status: 'pending', proposers: [{ pseudo: user.pseudo, at: Date.now(), note }], aliases: [], createdAt: Date.now(),
  };
  await saveReel(reel);
  await bump();
  // 🔔 Prévient tout le groupe (sauf l'auteur) qu'une nouvelle vidéo est arrivée
  const CAT = { couple: '💞 Couple', filles: '💃 Filles', garcons: '🕺 Garçons', groupe: '👯 Groupe' };
  const what = reel.music || (reel.author ? `une vidéo de ${reel.author}` : `une vidéo ${({ instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' })[reel.platform] || ''}`.trim());
  await notifyAll({
    title: '💃 Nouvelle idée de danse',
    body: `${user.pseudo} a proposé ${what}${reel.category ? ` · ${CAT[reel.category]}` : ''}`,
    url: `/?idea=${encodeURIComponent(reel.id)}`, tag: `idea-${reel.id}`,
  }, { except: user.pseudo });
  res.status(201).json({ status: 'created', message: reel.music ? `Ajouté ✓ 🎵 ${reel.music}` : 'Ajouté ✓ (pense à indiquer la musique)', reel });
});
