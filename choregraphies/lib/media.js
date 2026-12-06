// Reconnaissance des liens + enrichissement (auteur, légende, musique).

// Renvoie { id, platform, code, url } ou null. L'id sert de clé anti-doublon :
// deux partages du même reel (même avec ?igsh=… différents) donnent le même id.
export function parseLink(input) {
  const s = safeDecode(String(input || ''));
  // /reel/CODE, /reels/CODE, /p/CODE, /tv/CODE, /pseudo/reel/CODE — mais pas les liens /share/… (jeton, pas le code)
  let m = s.match(/instagram\.com\/(?!share\/)(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,})/i);
  if (m) return { id: `ig_${m[1]}`, platform: 'instagram', code: m[1], url: `https://www.instagram.com/reel/${m[1]}/` };
  // redirection vers la page de connexion : …/accounts/login/?next=/reel/CODE/
  m = s.match(/instagram\.com\/[^\s]*[?&]next=\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([A-Za-z0-9_-]{5,})/i);
  if (m) return { id: `ig_${m[1]}`, platform: 'instagram', code: m[1], url: `https://www.instagram.com/reel/${m[1]}/` };
  // TikTok : on garde le @compte dans l'URL (nécessaire pour l'aperçu)
  m = s.match(/tiktok\.com\/(@[\w.-]+)\/(?:video|photo)\/(\d{8,})/i);
  if (m) return { id: `tt_${m[2]}`, platform: 'tiktok', code: m[2], url: `https://www.tiktok.com/${m[1]}/video/${m[2]}` };
  m = s.match(/tiktok\.com\/(?:v|embed(?:\/v2)?|video)\/(\d{8,})/i);
  if (m) return { id: `tt_${m[1]}`, platform: 'tiktok', code: m[1], url: `https://www.tiktok.com/@/video/${m[1]}` };
  m = s.match(/(?:youtube\.com\/(?:shorts\/|live\/|watch\?(?:.*&)?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  if (m) return { id: `yt_${m[1]}`, platform: 'youtube', code: m[1], url: `https://www.youtube.com/shorts/${m[1]}` };
  // Dernier recours : lien de partage Instagram qu'on n'a pas pu résoudre → on garde l'idée quand même
  m = s.match(/https?:\/\/(?:www\.)?instagram\.com\/share\/(?:(?:reel|p)\/)?([A-Za-z0-9_-]{5,})/i);
  if (m) return { id: `igs_${m[1]}`, platform: 'instagram', code: null, url: m[0] };
  // Lien court TikTok qu'on n'a pas pu résoudre → on garde l'idée quand même
  m = s.match(/https?:\/\/(?:(?:vm|vt)\.tiktok\.com|(?:www\.)?tiktok\.com\/t)\/([A-Za-z0-9_-]{5,})\/?/i);
  if (m) return { id: `tts_${m[1]}`, platform: 'tiktok', code: null, url: m[0] };
  return null;
}
const safeDecode = (s) => { try { return s + ' ' + decodeURIComponent(s); } catch { return s; } };

// Liens courts / de partage (instagram.com/share/…, instagr.am, ig.me, vm.tiktok.com…) :
// on suit les redirections pour retrouver le vrai lien du reel.
const SHORT = /https?:\/\/(?:(?:www\.)?instagram\.com\/share\/[^\s"'<>]+|(?:www\.)?instagr\.am\/[^\s"'<>]+|ig\.me\/[^\s"'<>]+|(?:vm|vt)\.tiktok\.com\/[^\s"'<>]+|(?:www\.)?tiktok\.com\/t\/[^\s"'<>]+)/gi;
const UA_PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const UA_BOT = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
// Cherche un lien de reel dans une page HTML (og:url, canonical, shortcode…)
function linkFromHtml(html) {
  const m = html.match(/<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)
    || html.match(/https?:\\?\/\\?\/(?:www\.)?instagram\.com\\?\/(?:[\w.]+\\?\/)?(?:reels?|p|tv)\\?\/[A-Za-z0-9_-]{5,}/i);
  if (m) return (m[1] || m[0]).replace(/\\\//g, '/');
  const sc = html.match(/"shortcode"\s*:\s*"([A-Za-z0-9_-]{5,})"/) || html.match(/"code"\s*:\s*"([A-Za-z0-9_-]{9,})"/);
  return sc ? `https://www.instagram.com/reel/${sc[1]}/` : null;
}
export async function resolveShortLink(input) {
  const s = String(input || '');
  const found = s.match(SHORT);
  if (!found) return s;
  const extra = [];
  const ok = () => extra.some((u) => parseLink(u)?.code);
  for (const start of found.slice(0, 2)) {
    // 1) suivre les redirections une par une
    for (const ua of [UA_PHONE, UA_BOT]) {
      let url = start;
      for (let hop = 0; hop < 5 && !ok(); hop++) {
        try {
          const r = await fetchT(url, { redirect: 'manual', headers: { 'User-Agent': ua, 'Accept-Language': 'fr-FR,fr;q=0.9' } }, 4000);
          const loc = r.headers.get('location');
          if (!loc) break;
          url = new URL(loc, url).toString(); extra.push(url);
        } catch { break; }
      }
      if (ok()) break;
    }
    // 2) lire la page (adresse finale + og:url / canonical)
    if (!ok()) {
      for (const ua of [UA_BOT, UA_PHONE]) {
        try {
          const r = await fetchT(start, { redirect: 'follow', headers: { 'User-Agent': ua, 'Accept-Language': 'fr-FR,fr;q=0.9' } }, 5000);
          if (r.url) extra.push(r.url);
          const found2 = linkFromHtml(await r.text());
          if (found2) extra.push(found2);
        } catch {}
        if (ok()) break;
      }
    }
  }
  return [s, ...extra].join(' ');
}

// Transforme ce qu'envoie le Raccourci (texte, liste, dictionnaire…) en une chaîne.
export function flattenInput(...vals) {
  const out = [];
  const walk = (v, d = 0) => {
    if (v == null || d > 4) return;
    if (typeof v === 'string' || typeof v === 'number') out.push(String(v));
    else if (Array.isArray(v)) v.forEach((x) => walk(x, d + 1));
    else if (typeof v === 'object') Object.values(v).forEach((x) => walk(x, d + 1));
  };
  vals.forEach((v) => walk(v));
  return out.join(' ');
}

export function normMusic(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)|\[.*?\]|official|audio|original|son original|remix|sped up|slowed/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

async function fetchT(url, opts = {}, ms = 5000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

// Cherche récursivement la musique dans une réponse JSON « façon API privée Instagram »
// (format renvoyé par la plupart des scrapers RapidAPI).
function findMusic(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return null;
  const mi = obj.music_asset_info || obj.music_info?.music_asset_info;
  if (mi?.title) return [mi.title, mi.display_artist].filter(Boolean).join(' — ');
  const os = obj.original_sound_info;
  if (os?.original_audio_title) return [os.original_audio_title, os.ig_artist?.username && `@${os.ig_artist.username}`].filter(Boolean).join(' — ');
  if (obj.music?.title) return [obj.music.title, obj.music.author || obj.music.artist].filter(Boolean).join(' — ');
  for (const v of Object.values(obj)) { const r = findMusic(v, depth + 1); if (r) return r; }
  return null;
}
function findKey(obj, key, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8) return null;
  if (obj[key] != null && typeof obj[key] !== 'object') return obj[key];
  for (const v of Object.values(obj)) { const r = findKey(v, key, depth + 1); if (r != null) return r; }
  return null;
}
export const decodeEntities = (s) => String(s ?? '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, prop) => {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']*)["']`, 'i'));
  return m ? decodeEntities(m[1]) : null;
};

// Télécharge une image (aperçu) ; null si indisponible.
export async function fetchImage(url) {
  if (!url) return null;
  try {
    const r = await fetchT(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 6000);
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length ? { type, buf } : null;
  } catch { return null; }
}

// TikTok : extrait image, auteur et description de la page publique de la vidéo.
const unesc = (x) => { try { return JSON.parse(`"${x}"`); } catch { return x; } };
async function tiktokPage(link) {
  const res = {};
  const page = link.url.includes('/@/') ? `https://www.tiktok.com/@_/video/${link.code}` : link.url;
  // 1) version « robot » (légère) : og:image + titre « … TikTok · Nom »
  try {
    const r = await fetchT(page, { headers: { 'User-Agent': UA_BOT, 'Accept-Language': 'fr-FR,fr;q=0.9' } }, 6000);
    if (r.ok) {
      const html = await r.text();
      res.thumbnail = meta(html, 'og:image') || null;
      const title = meta(html, 'og:title') || (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '';
      const name = decodeEntities(title).split('TikTok ·')[1]?.trim() || decodeEntities(title).match(/^(.+?) on TikTok/i)?.[1];
      if (name) res.author = name;
      const d = meta(html, 'og:description') || meta(html, 'description');
      if (d && !/^TikTok/.test(d)) res.caption = decodeEntities(d).slice(0, 200);
    }
  } catch {}
  // 2) version « téléphone » (complète) : description, @compte et image si manquants
  if (!res.caption || !res.thumbnail || !res.author) {
    try {
      const r = await fetchT(page, { headers: { 'User-Agent': UA_PHONE, 'Accept-Language': 'fr-FR,fr;q=0.9' } }, 7000);
      if (r.ok) {
        const html = await r.text();
        const pick = (re) => { const m = html.match(re); return m ? unesc(m[1]) : null; };
        res.caption ||= pick(/"desc":"((?:[^"\\]|\\.){1,400})"/)?.slice(0, 200) || null;
        res.thumbnail ||= pick(/"(?:originCover|cover)":"(https?:(?:[^"\\]|\\.)+)"/);
        res.author ||= pick(/"nickname":"((?:[^"\\]|\\.){1,80})"/);
        res._unique = pick(/"uniqueId":"([\w.]{2,40})"/);
      }
    } catch {}
  }
  return res;
}

// Chaque source est optionnelle et échoue en silence : on garde ce qu'on obtient.
export async function enrich(link) {
  const out = { author: null, caption: null, music: null, thumbnail: null };

  // 1) API tierce configurable (meilleure source pour la musique)
  if (process.env.INSTAGRAM_API_URL && link.platform === 'instagram') {
    try {
      const u = process.env.INSTAGRAM_API_URL.replace('{code}', link.code).replace('{url}', encodeURIComponent(link.url));
      const headers = JSON.parse(process.env.INSTAGRAM_API_HEADERS || '{}');
      const r = await fetchT(u, { headers }, 8000);
      if (r.ok) {
        const j = await r.json();
        out.music = findMusic(j);
        out.author = out.author || findKey(j, 'username');
        const cap = findKey(j, 'text');
        if (cap) out.caption = String(cap).slice(0, 200);
      }
    } catch (e) { console.warn('INSTAGRAM_API_URL a échoué :', e.message); }
  }

  // 2) oEmbed officiel Meta (auteur, miniature)
  if (process.env.META_OEMBED_TOKEN && link.platform === 'instagram') {
    try {
      const r = await fetchT(`https://graph.facebook.com/v21.0/instagram_oembed?url=${encodeURIComponent(link.url)}&access_token=${process.env.META_OEMBED_TOKEN}`);
      if (r.ok) { const j = await r.json(); out.author ||= j.author_name; out.thumbnail ||= j.thumbnail_url; out.caption ||= j.title; }
    } catch {}
  }

  // 3) oEmbed publics TikTok / YouTube (sans clé)
  if (link.platform === 'youtube') {
    try {
      const r = await fetchT(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${link.code}`)}`);
      if (r.ok) { const j = await r.json(); out.author ||= j.author_name; out.caption ||= j.title; out.thumbnail ||= j.thumbnail_url; }
    } catch {}
    out.thumbnail ||= `https://i.ytimg.com/vi/${link.code}/hqdefault.jpg`;
  }
  if (link.platform === 'tiktok' && link.code) {
    // L'oEmbed TikTok ne renvoie plus que le lecteur (plus d'image ni d'auteur) :
    // on lit la page TikTok elle-même (og:image, titre, description, @compte).
    Object.assign(out, await tiktokPage(link));
    if (out._unique) out.canonical = { id: `tt_${link.code}`, platform: 'tiktok', code: link.code, url: `https://www.tiktok.com/@${out._unique}/video/${link.code}` };
    delete out._unique;
  }

  // 4) Balises OpenGraph de la page publique (souvent bloqué par Instagram, d'où le "best effort")
  if ((!out.author || !link.code) && (link.platform === 'instagram' || (link.platform === 'tiktok' && !link.code))) {
    try {
      const r = await fetchT(link.url, { headers: { 'User-Agent': 'facebookexternalhit/1.1', 'Accept-Language': 'fr-FR,fr;q=0.9' } }, 4000);
      if (r.ok) {
        const html = await r.text();
        const title = meta(html, 'og:title');
        const desc = meta(html, 'og:description');
        out.thumbnail ||= meta(html, 'og:image');
        const canon = parseLink(meta(html, 'og:url') || linkFromHtml(html) || '');
        if (canon?.code) out.canonical = canon;
        const a = (title || desc || '').match(/^(.+?) (?:on|sur) Instagram/i) || (desc || '').match(/- ([\w.]+) (?:on|le) /);
        if (a) out.author = a[1].replace(/^@/, '');
        const cap = (title || '').match(/Instagram\s*:\s*["“](.*)["”]/s);
        if (cap) out.caption = cap[1].slice(0, 200);
      }
    } catch {}
  }
  return out;
}
