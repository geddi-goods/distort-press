/* Distort Press guest book: saves each signed drawing for the guest wall and emails it to Geddi Goods through Resend.

   Vercel runs this file as a serverless function at /api/guestbook. Environment variables in the Vercel project:
     RESEND_API_KEY         the API key from resend.com (secret)
     GUESTBOOK_TO           the address that receives the drawings (the email the Resend account was made with)
     BLOB_STORE_ID          added by Vercel when a Blob store is connected to the project (Storage tab); the store is then
                            reached with Vercel's built-in sign-in (OIDC). Older stores add BLOB_READ_WRITE_TOKEN instead.
                            Without either, drawings are emailed but not saved, so the wall stays empty.
   Optional:
     GUESTBOOK_FROM         sender, e.g. "Guest book <guestbook@updates.geddigoods.com>", once that domain is verified in Resend.

   Saved per drawing, as two public files in the Blob store under guestbook/: the PNG, and a small JSON with the time,
   rough place (city and country from Vercel's geolocation, never the IP address), device, browser and print. */

const { sign, placeFrom, deviceFrom, esc, hasBlob } = require('./_shared');

const MAX_BYTES = 3 * 1024 * 1024; // largest PNG accepted (a 1200 px drawing is usually under 2 MB)
const LIMIT = 5, WINDOW_MS = 10 * 60 * 1000; // at most 5 drawings per visitor per 10 minutes
const recent = new Map(); // ip -> [timestamps]; kept while this function instance stays warm, never stored

function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (list.length >= LIMIT) { recent.set(ip, list); return true; }
  list.push(now); recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
  return false;
}

async function save(id, png, thumb, meta) {
  if (!hasBlob()) return null;
  const { put } = require('@vercel/blob');
  const image = await put(`guestbook/${id}.png`, png, { access: 'public', contentType: 'image/png', addRandomSuffix: true });
  // the wall shows a small JPEG copy; the full PNG stays available for anyone who opens a drawing
  const small = thumb ? await put(`guestbook/${id}-wall.jpg`, thumb, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true }) : null;
  const record = { id, image: image.url, thumb: small ? small.url : image.url, ...meta };
  await put(`guestbook/${id}.json`, JSON.stringify(record), { access: 'public', contentType: 'application/json', addRandomSuffix: true });
  return record;
}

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

  // optional small copy for the wall: a JPEG of up to 400 KB
  let thumb = null;
  const jp = 'data:image/jpeg;base64,';
  if (typeof body.thumb === 'string' && body.thumb.startsWith(jp)) {
    const t = Buffer.from(body.thumb.slice(jp.length), 'base64');
    if (t.length > 3 && t[0] === 0xff && t[1] === 0xd8 && t[2] === 0xff && t.length <= 400 * 1024) thumb = t;
  }

  const look = String(body.look || '').slice(0, 60);
  const when = new Date();
  const id = when.toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 8);
  const place = placeFrom(req.headers);
  const { device, browser } = deviceFrom(req.headers['user-agent']);
  const meta = { time: when.toISOString(), ...place, device, browser, look };

  let saved = null;
  try { saved = await save(id, png, thumb, meta); } catch (e) { console.error('Blob save failed', e); }

  const nice = when.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' });
  const where = [place.city, place.country].filter(Boolean).join(', ') || 'unknown place';
  const what = [device, browser].filter(Boolean).join(' · ');
  const removeUrl = `https://${req.headers.host}/api/guestbook-remove?id=${encodeURIComponent(id)}&sig=${sign(id)}`;
  const wallLine = saved
    ? `<p>It is on the guest wall now. <a href="${esc(removeUrl)}">Remove it from the wall</a></p>`
    : `<p>It was not saved to the guest wall${hasBlob() ? ' (saving failed, see the Vercel logs)' : ' (no Blob store is connected yet)'}.</p>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.GUESTBOOK_FROM || 'Distort Press guest book <onboarding@resend.dev>',
      to: to.split(',').map(s => s.trim()).filter(Boolean),
      subject: `New guest book drawing${place.city ? ' from ' + place.city : ''}${look ? ' · ' + look : ''}`,
      html: `<p>Someone signed the guest book.</p>
<p>Time: ${esc(nice)}<br>Place: ${esc(where)}<br>Device: ${esc(what)}${look ? `<br>Print: ${esc(look)}` : ''}</p>
${wallLine}<p>The drawing is attached.</p>`,
      text: `Someone signed the guest book.\nTime: ${nice}\nPlace: ${where}\nDevice: ${what}${look ? `\nPrint: ${look}` : ''}\n${saved ? `Remove it from the wall: ${removeUrl}` : 'Not saved to the guest wall.'}\nThe drawing is attached.`,
      attachments: [{ filename: `guestbook-${id}.png`, content: b64 }],
    }),
  });

  if (!r.ok) {
    console.error('Resend error', r.status, await r.text().catch(() => ''));
    // The drawing may already be on the wall; the guest still gets a thank-you if it was saved.
    if (!saved) return res.status(502).json({ error: 'Could not send the email' });
  }
  return res.status(200).json({ ok: true });
};
