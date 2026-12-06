// TEMPORAIRE : teste la lecture TikTok (lib/media.js) depuis Vercel.
import { parseLink, enrich, fetchImage } from '../lib/media.js';
export default async function handler(req, res) {
  const url = String(req.query.url || 'https://www.tiktok.com/video/6718335390845095173');
  const link = parseLink(url);
  const t0 = Date.now();
  const info = await enrich(link);
  const img = await fetchImage(info.thumbnail);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ link, ms: Date.now() - t0, author: info.author, caption: info.caption, canonical: info.canonical, thumbnail: info.thumbnail && info.thumbnail.slice(0, 90), image: img ? `${img.type} ${img.buf.length} octets` : 'AUCUNE' }, null, 2));
}
