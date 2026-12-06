// TEMPORAIRE (branche de test) : diagnostique ce que TikTok renvoie depuis les serveurs Vercel.
const UA = { bot: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', phone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
async function t(url, opts = {}) {
  const c = new AbortController(); const tm = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch(url, { ...opts, signal: c.signal });
    const type = r.headers.get('content-type') || '';
    const body = type.includes('image') ? `[image ${(await r.arrayBuffer()).byteLength} o]` : (await r.text());
    return { status: r.status, final: r.url, location: r.headers.get('location'), type, len: body.length, body: body.slice(0, 600) };
  } catch (e) { return { error: e.message }; } finally { clearTimeout(tm); }
}
const meta = (h, p) => (h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]+content=["']([^"']*)["']`, 'i')) || [])[1] || null;
export default async function handler(req, res) {
  const id = String(req.query.id || '6718335390845095173'), user = String(req.query.user || 'scout2015');
  const out = {};
  for (const u of [`https://www.tiktok.com/@${user}/video/${id}`, `https://www.tiktok.com/@_/video/${id}`, `https://www.tiktok.com/video/${id}`, `https://m.tiktok.com/v/${id}.html`]) {
    const r = await t(`https://www.tiktok.com/oembed?url=${encodeURIComponent(u)}`);
    let j = null; try { j = JSON.parse(r.body || ''); } catch {}
    out['oembed ' + u] = { status: r.status, author: j?.author_name, unique: j?.author_unique_id, title: j?.title?.slice(0, 80), thumb: j?.thumbnail_url ? j.thumbnail_url.slice(0, 90) + '…' : null, err: j ? undefined : r.body?.slice(0, 160) || r.error };
    if (j?.thumbnail_url && !out.image) out.image = await t(j.thumbnail_url, { headers: { 'User-Agent': UA.phone } }).then((x) => ({ status: x.status, type: x.type, body: x.body?.slice(0, 40) }));
  }
  for (const [n, ua] of Object.entries(UA)) for (const u of [`https://www.tiktok.com/@_/video/${id}`, `https://m.tiktok.com/v/${id}.html`]) {
    const r = await t(u, { headers: { 'User-Agent': ua, 'Accept-Language': 'fr-FR' }, redirect: 'follow' });
    out[`page(${n}) ${u}`] = { status: r.status, final: r.final, len: r.len, ogImage: meta(r.body ? r.body : '', 'og:image') ? 'oui' : 'non', err: r.error };
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(out, null, 2));
}
