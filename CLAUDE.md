# Distort Press: project notes for Claude

Read this first. It tells you where everything is and how Ivan likes to work.

## What it is
Distort Press is a single-file web tool for print and glitch-style monochrome image effects. It has layers, a global effect stack, saved presets, 3D model and SVG loading, a brush, SVG export and a canvas section. All HTML, CSS, JavaScript, fonts (ES Allianz) and the DP logo are embedded in one file of about 520 KB.

## Where things are (on Ivan's Mac)
- **This folder is the source of truth:** `~/Library/CloudStorage/Dropbox/_GEDDI GOODS/web apps/Code/distort-press`
  - `index.html` is the app (currently **v10**). Edit this file directly.
  - `presets/` holds exported preset JSON backups (`distort-press-presets*.json`).
- **Git:** linked to `https://github.com/geddi-goods/distort-press`, branch `main`. Last commit on 2026-12-10 was "svg export" (v10), already pushed.
- **Deploy:** Vercel deploys automatically from GitHub `main`. Ivan commits and pushes with **GitHub Desktop**. Leave `.DS_Store` unticked when committing.
- **Export folder used by the app:** `~/Library/CloudStorage/Dropbox/_GEDDI GOODS/_PORTFOLIO'26-27/DISTORT PRESS/output`. Exports go into dated subfolders such as `output/2026-12-10/`.
- **Older versions** (v5–v7) are in the old Claude project "Distort press". The old live site https://image-distorision-2.vercel.app runs v5.

## How to work here
- Edit `index.html` in place. In this folder it must always be named `index.html`, because that's the file Vercel serves.
- If Ivan wants a standalone copy of a version, name it `index-image-dis[version].html` (e.g. `index-image-dis11.html`). The next version is **v11**.
- Keep it a single self-contained file: no build step, no extra JS/CSS files. three.js r170 is the only outside dependency, and it loads from jsDelivr when 3D is first used.
- Keep the look: light interface (#EEEEEE background, #1D1D1B text/ink), straight corners, ES Allianz for all interface text.
- Don't change the localStorage format for presets and stacks without a migration, so saved presets keep working.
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
- **v10 (current):** Output folder button (saves into `<folder>/<YYYY-MM-DD>/`, Chrome/Edge only), Export SVG (traced vector, 1–6 tones), Canvas section (shape, size 64–6000 px, fit/fill/stretch, scale, move, empty area), and view zoom (− / Fit / +, ⌘-scroll, pinch, + − 0 keys).

## Known limits
- Text in loaded SVGs must be converted to outlines. Gradients, filters and embedded images in SVGs are ignored.
- Loaded 3D models and brush paint are lost on reload (brush settings are kept).
- Brush paint is stored relative to the canvas, so changing the canvas shape stretches existing paint.
- Canvas settings don't apply in 3D, which uses its own Frame setting.
- Heavy effect stacks make spinning and painting choppy.
- ES Allianz has only one weight.
