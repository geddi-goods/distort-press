/* Distort Press guest book: emails each signed drawing to Geddi Goods through Resend.

   Vercel runs this file as a serverless function at /api/guestbook. It needs two environment
   variables in the Vercel project (Settings → Environment Variables):
     RESEND_API_KEY   the API key from resend.com (API Keys → Create API Key, "Sending access")
     GUESTBOOK_TO     the address that receives the drawings (the email you signed up to Resend with)
   Optional:
     GUESTBOOK_FROM   sender, e.g. "Guest book <guestbook@geddigoods.com>". Leave it out until you
                      verify a domain in Resend; then "onboarding@resend.dev" is used, which can only
                      send to your own Resend address. */

const MAX_BYTES = 3 * 1024 * 1024; // largest PNG accepted (a 1200 px drawing is usually under 2 MB)
const LIMIT = 5, WINDOW_MS = 10 * 60 * 1000; // at most 5 drawings per visitor per 10 minutes
const recent = new Map(); // ip -> [timestamps]; kept while this function instance stays warm

function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (list.length >= LIMIT) { recent.set(ip, list); return true; }
  list.push(now); recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
  return false;
}

const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST only' }); }

  // Only the guest book page on this same site may send (blocks other websites from using the function).
  const origin = req.headers.origin || '';
  if (origin && origin !== `https://${req.headers.host}`) return res.status(403).json({ error: 'Not allowed' });

  const key = process.env.RESEND_API_KEY, to = process.env.GUESTBOOK_TO;
  if (!key || !to) return res.status(500).json({ error: 'Guest book email is not set up yet' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'Bad request' });

  // Hidden field that people never see. Bots fill it in; pretend it worked.
  if (body.website) return res.status(200).json({ ok: true });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return res.status(429).json({ error: 'Too many drawings. Try again later.' });

  const prefix = 'data:image/png;base64,';
  if (typeof body.image !== 'string' || !body.image.startsWith(prefix)) return res.status(400).json({ error: 'No picture' });
  const b64 = body.image.slice(prefix.length);
  const png = Buffer.from(b64, 'base64');
  const isPng = png.length > 8 && png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isPng || png.length > MAX_BYTES) return res.status(400).json({ error: 'Picture is not a PNG or is too large' });

  const look = String(body.look || '').slice(0, 60);
  const when = new Date();
  const stamp = when.toISOString().replace(/[:T]/g, '-').slice(0, 19);
  const nice = when.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' });

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.GUESTBOOK_FROM || 'Distort Press guest book <onboarding@resend.dev>',
      to: to.split(',').map(s => s.trim()).filter(Boolean),
      subject: `New guest book drawing${look ? ' · ' + look : ''}`,
      html: `<p>Someone signed the guest book on ${esc(nice)}${look ? ` with the print <b>${esc(look)}</b>` : ''}.</p><p>The drawing is attached.</p>`,
      text: `Someone signed the guest book on ${nice}${look ? ` with the print ${look}` : ''}. The drawing is attached.`,
      attachments: [{ filename: `guestbook-${stamp}.png`, content: b64 }],
    }),
  });

  if (!r.ok) {
    console.error('Resend error', r.status, await r.text().catch(() => ''));
    return res.status(502).json({ error: 'Could not send the email' });
  }
  return res.status(200).json({ ok: true });
};
