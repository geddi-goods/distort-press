/* Shared helpers for the guest book functions. Files in api/ that start with "_" are not served as functions. */
const crypto = require('crypto');

/* Signs a drawing id so the "Remove from wall" link in the email can't be guessed. Uses the Resend key as the secret. */
function sign(id) {
  return crypto.createHmac('sha256', String(process.env.GUESTBOOK_SECRET || process.env.RESEND_API_KEY || ''))
    .update(String(id)).digest('hex').slice(0, 32);
}
function validSig(id, sig) {
  const a = Buffer.from(sign(id)), b = Buffer.from(String(sig || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* Rough place from Vercel's geolocation headers: city and country only, never the IP address. */
function placeFrom(headers) {
  const dec = v => { try { return decodeURIComponent(String(v || '')); } catch (e) { return String(v || ''); } };
  const code = String(headers['x-vercel-ip-country'] || '').toUpperCase();
  let country = '';
  if (code) { try { country = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch (e) { country = code; } }
  return { city: dec(headers['x-vercel-ip-city']), country, countryCode: code, timeZone: String(headers['x-vercel-ip-timezone'] || '') };
}

/* Device and browser in plain words, from the browser's user agent. */
function deviceFrom(ua) {
  ua = String(ua || '');
  let device = 'Computer';
  if (/iPhone/.test(ua)) device = 'iPhone';
  else if (/iPad/.test(ua)) device = 'iPad';
  else if (/Android/.test(ua)) device = /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
  else if (/CrOS/.test(ua)) device = 'Chromebook';
  else if (/Macintosh|Mac OS X/.test(ua)) device = 'Mac';
  else if (/Windows/.test(ua)) device = 'Windows PC';
  else if (/Linux/.test(ua)) device = 'Linux computer';
  let browser = '';
  if (/Edg\//.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser/.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS/.test(ua)) browser = 'Firefox';
  else if (/Chrome\/|CriOS/.test(ua)) browser = 'Chrome';
  else if (/Safari\//.test(ua)) browser = 'Safari';
  return { device, browser };
}

const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* A Blob store is connected: new stores add BLOB_STORE_ID (reached with Vercel's OIDC sign-in), older ones BLOB_READ_WRITE_TOKEN. */
const hasBlob = () => !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

module.exports = { sign, validSig, placeFrom, deviceFrom, esc, hasBlob };
