/* The guest wall's feed: GET /api/guestbook-list?limit=100 returns the newest drawings first, as
   { items: [{ id, image, time, city, country, countryCode, timeZone, device, browser, look }] }.
   Read by the GuestWall component on geddigoods.com, so any site may read it (it holds only what the wall shows). */

const { hasBlob } = require('./_shared');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  if (!hasBlob()) return res.status(200).json({ items: [], note: 'No Blob store is connected yet' });

  const limit = Math.max(1, Math.min(500, parseInt(req.query && req.query.limit, 10) || 100));
  const { list } = require('@vercel/blob');
  try {
    const records = [];
    let cursor;
    do {
      const page = await list({ prefix: 'guestbook/', limit: 1000, cursor });
      for (const b of page.blobs) if (b.pathname.endsWith('.json')) records.push(b);
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    records.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    const items = (await Promise.all(records.slice(0, limit).map(async b => {
      try { const r = await fetch(b.url); return r.ok ? await r.json() : null; } catch (e) { return null; }
    }))).filter(x => x && x.image);
    // Cached at Vercel's edge for 30 s, so a busy wall does not list the store on every visit.
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    return res.status(200).json({ items });
  } catch (e) {
    console.error('Guest wall list failed', e);
    return res.status(500).json({ error: 'Could not load the guest wall' });
  }
};
