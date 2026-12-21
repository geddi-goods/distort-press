/* "Remove from wall" link in each guest book email: GET /api/guestbook-remove?id=…&sig=…
   Deletes that drawing's picture and details from the Blob store. The signature proves the link came from the email. */

const { validSig, esc } = require('./_shared');

const page = (title, text) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><body style="margin:0;padding:9px;font:14px/1.2 system-ui,sans-serif;letter-spacing:-.02em;color:#000;background:#fff">
<p style="margin:0">${esc(title)}</p><p style="margin:1.2em 0 0;color:#777">${esc(text)}</p></body>`;

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || ''), sig = String((req.query && req.query.sig) || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!/^[0-9]{14}-[a-z0-9]{1,12}$/.test(id) || !validSig(id, sig)) return res.status(403).send(page('This link is not valid.', 'Use the link in the guest book email.'));
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).send(page('No Blob store is connected.', 'Connect one in the Vercel project’s Storage tab.'));
  try {
    const { list, del } = require('@vercel/blob');
    const { blobs } = await list({ prefix: `guestbook/${id}`, limit: 10 });
    if (!blobs.length) return res.status(200).send(page('Already removed.', 'This drawing is not on the guest wall.'));
    await del(blobs.map(b => b.url));
    return res.status(200).send(page('Removed from the guest wall.', 'It can take up to a minute to disappear from the page. You still have it in the email.'));
  } catch (e) {
    console.error('Remove failed', e);
    return res.status(500).send(page('Could not remove it.', 'Try the link again in a moment.'));
  }
};
