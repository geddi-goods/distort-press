# Distort Press: project notes for Claude

Read this first. It tells you where everything is and how Ivan likes to work.

## What it is
Distort Press is a single-file web tool for print and glitch-style monochrome image effects. It is a collage tool: every layer holds its own picture (or blank paper), with its own placement, effects and brush paint. It also has a global effect stack, saved presets, 3D model and SVG loading, a brush, SVG export and a canvas section. All HTML, CSS, JavaScript, fonts (ES Allianz) and the DP logo are embedded in one file of about 530 KB.

## Where things are (on Ivan's Mac)
- **This folder is the source of truth:** `~/Library/CloudStorage/Dropbox/_GEDDI GOODS/web apps/Code/distort-press`
  - `index.html` is the app (currently **v12**).
  - `api/` holds the guest book's Vercel functions (`package.json` adds `@vercel/blob`, the only dependency):
    - `guestbook.js`: receives a drawing, saves it to the Vercel Blob store (`guestbook/<id>.png`, a 640 px `-wall.jpg` copy and a `.json` with time, city, country, time zone, device, browser and print; never the IP) and emails it through Resend with a signed “Remove it from the wall” link.
    - `guestbook-list.js`: the guest wall feed, newest first (`?limit=`), open to any site, cached 30 s.
    - `guestbook-remove.js`: the remove link; deletes that drawing's files.
    - `_shared.js`: helpers (signing, place from Vercel's geolocation headers, device from the user agent).
  - Vercel environment variables: `RESEND_API_KEY` (secret), `GUESTBOOK_TO`, `BLOB_STORE_ID` (added when a Blob store is connected; reached with Vercel's OIDC sign-in, older stores use `BLOB_READ_WRITE_TOKEN`), optional `GUESTBOOK_FROM`. Edit this file directly.
  - `presets/` holds exported preset JSON backups (`distort-press-presets*.json`).
- **Git:** linked to `https://github.com/geddi-goods/distort-press`, branch `main`. Last commit on 2026-12-10 was "svg export" (v10), already pushed.
- **Deploy:** Vercel deploys automatically from GitHub `main`. Ivan commits and pushes with **GitHub Desktop**. Leave `.DS_Store` unticked when committing.
- **Export folder used by the app:** `~/Library/CloudStorage/Dropbox/_GEDDI GOODS/_PORTFOLIO'26-27/DISTORT PRESS/output`. Exports go into dated subfolders such as `output/2026-12-10/`.
- **Older versions** (v5–v7) are in the old Claude project "Distort press". The old live site https://image-distorision-2.vercel.app runs v5.

## How to work here
- Edit `index.html` in place. In this folder it must always be named `index.html`, because that's the file Vercel serves.
- If Ivan wants a standalone copy of a version, name it `index-image-dis[version].html` (e.g. `index-image-dis12.html`). The next version is **v13**.
- Keep the app a single self-contained file: no build step, no extra JS/CSS files (the only other files are the guest book functions in `api/` and `package.json`). three.js r170 is the only outside dependency, and it loads from jsDelivr when 3D is first used.
- Keep the look: light interface (#EEEEEE background, #1D1D1B text/ink), straight corners, ES Allianz for all interface text.
- Don't change the localStorage format for presets and stacks without a migration, so saved presets keep working. Presets use the v10 layer format (no pictures); the session save (`distort-press-v2`) adds `img`, `pos` and `clip` per layer, and saves without them are migrated on load.
- Syntax-check the script after an edit, and render the page to test it if you can, before handing it over.
- After a change, say what changed and remind Ivan to commit and push in GitHub Desktop. Don't commit or push yourself unless he asks.
- Update the version history below when a version is finished.

## Version history
- **v1–v2:** stackable effects (halftone, typewriter, threshold, posterize, dither, pixelate, scanline shift, ink drips, pixel sort, wave warp, slit stretch, grain, photocopy). Then layers with blend modes and tone masks, a global stack, and saved presets with JSON export and import.
- **v3:** Gaussian and motion blur, edges, liquify, block glitch, mirror, engrave, scanlines, glow. Added the DP logo.
- **v4:** 900 px export (pixel-identical to the preview), plus crisp 2× and 4× enlargements of it.
- **v5:** speed fixes: batched cross halftone, per-layer caching, draft preview while dragging, debounced saving.
- **v6:** 3D: .glb/.gltf (with .bin and textures), .obj (+ .mtl), .stl, with rotation, camera, materials and lights.
- **v7:** SVG extrude, 3D relief, and SVG as a flat image. Make 3D relief from any image.
- **v8:** light interface, ES Allianz, and the DP logo as the sample image, all embedded.
- **v9:** kaleidoscope effect (4-block mirrored, pinwheel, radial 4–32) and a brush (tips, symmetry, pressure, undo/redo). Paint is stored as vectors under the effects.
- **v10:** Output folder button (saves into `<folder>/<YYYY-MM-DD>/`, Chrome/Edge only), Export SVG (traced vector, 1–6 tones), Canvas section (shape, size 64–6000 px, fit/fill/stretch, scale, move, empty area), and view zoom (− / Fit / +, ⌘-scroll, pinch, + − 0 keys).
- **v11:** collage. Every layer holds its own picture (transparency kept) or blank paper, with Fit, Scale, Move, Rotate and Clip to picture under the selected layer. Added images each become a new layer (the first one replaces the sample). Click a picture to select it, drag to move, Alt-scroll to scale, Shift-drag for one underneath. Layers that share a picture move together. Paint goes on the selected layer. Presets apply to the selected picture's layers only. Clear picture (per layer) and Clear canvas (all pictures) buttons; Brush "Blank page" removed. Pictures are saved in IndexedDB and come back after a reload. Make 3D relief moved to the top of the panel next to Back to image.

- **v12 (current):** guest book mode. `index.html?guest` hides the workbench: one white sheet fills the window (canvas shaped to the window, 1200 px long side, paper forced to #FFFFFF). Top left, set like the GEDDI GOODS site header (ES Allianz 14 px / 1.2, −0.02em, 9 px in): “GEDDI GOODS / Design Studio”, a blank line, “Sign the guest book or Skip to portfolio” (becomes “Send or Skip to portfolio” after the first stroke; Send sends), a blank line, then the prints as a list (`GUEST_LOOKS`: Signal loss, Cross-stitch, Photocopy, Kaleidoscope; the first must leave a blank sheet white) and **3D relief**, which turns the drawing into a soft clay relief (drag to tilt) and parks the strokes until another print is picked. Below the list, after a blank line, **Clear** empties the sheet (from relief it returns to the first print; ⌘Z brings the drawing back), then a grey note that the drawing is shown on the guest wall with city, device and time. Undo is ⌘Z only. Send renders 1200 px (plus a 640 px JPEG for the wall) and posts it to `/api/guestbook`, which emails it via Resend. Guest mode never reads or writes the saved session. It tells the page around it what happened with `postMessage({source:'distort-press-guestbook', type:'ready'|'signed'|'skip'})`; the Framer component *GuestbookGate* in Portfolio '26 listens for that. The Framer component *GuestWall* on `/guest-book` shows the saved drawings.

## Known limits
- Text in loaded SVGs must be converted to outlines. Gradients, filters and embedded images in SVGs are ignored.
- Loaded 3D models and brush paint are lost on reload (brush settings and pictures are kept). Pictures are kept per browser, not in presets or exported preset files.
- Brush paint is stored relative to the canvas, so changing the canvas shape stretches existing paint.
- Canvas settings don't apply in 3D, which uses its own Frame setting. In 3D every layer uses the 3D view, not its own picture.
- With Clip to picture on, effects that move pixels (wave, liquify, kaleidoscope) are cut off at the picture's edge. Turn Clip off to let them spread over the canvas.
- Heavy effect stacks make spinning and painting choppy; each picture layer adds its own processing.
- ES Allianz has only one weight.
