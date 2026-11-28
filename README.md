# Madeira Trail Tales

A sticker album of Madeira's official PR hiking trails. i-DEMO Hackathon 2026, Team 3, *Play Madeira*.

The challenge is to spread visitors away from the few crowded levadas and viewpoints. In the app, the quieter a place is, the more its sticker is worth.

- Map of the 41 official PR trails (38 on Madeira, 3 on Porto Santo) with 123 stop stickers and story chapters.
- Check-in at a stop: GPS check (150 m radius plus a margin for accuracy), then a live camera photo that becomes the sticker. The photo can be downloaded (1080×1350) or shared.
- Points by quietness: busy 1, quiet 3, hidden 5, secret 8 (Porto Santo); +10 for the embroidered sticker when a trail album is complete.
- Busy icon trails "rest" from 10:00 to 16:00 (Madeira time) and the app suggests nearby alternatives.
- Demo buttons ("Simulate visit", "Simulate QR") let you try everything without being on the trail.

Vanilla HTML/CSS/JS, no build step, no backend. Photos and progress are saved in the browser (`localStorage`).

## Run it

Camera and GPS need HTTPS or `localhost`.

```bash
node server.cjs          # http://localhost:4173 (set PORT to use another port)
```

To try it on a phone, publish the repo with GitHub Pages (Settings → Pages → Deploy from branch → `main` / root).

## Files

| Path | What it is |
|---|---|
| `index.html` | Page structure, header, map, dialogs, mobile bottom bar |
| `app.js` | All the logic: map, views, stickers, check-in, camera, download |
| `styles.css` | Palette and typography |
| `data/trails.js` | Trails and stops. **Generated, do not edit by hand** |
| `tools/build_trails.py` | Builds `data/trails.js` from the OpenStreetMap data in `tools/osm/` (`python tools/build_trails.py`) |
| `camera/` | Camera filters: `filters.js` (drawing), `tracking.js` (MediaPipe face and person), `models/`, `vendor/mediapipe/` |
| `img/` | Concept illustrations for the PR 15 chapters (generated images, not photos) |

The original **Laurel & Lava** prototype (PR 22, Chão dos Louros) is kept unchanged in the branch [`laurel-lava-prototype`](../../tree/laurel-lava-prototype). Its stories are being merged into this app.

## Camera filters

The check-in camera can apply a live filter, baked into the sticker photo, when the chapter's `filter.id` (in `data/stories.js`) exists in `camera/filters.js`. The filters, the face tracking (MediaPipe) and the person segmentation come from Lexa Pankov's prototype (branch `laurel-lava-prototype`), adapted to this app's camera and look.

- Built (PR 22): `laurel-lamp` (a laurel crown on every head, up to 4 faces, with an oil lamp you can drag anywhere; drag the crown into place if no face is found; resize), `wood-grain` (a hopping Madeira firecrest on each head, wood frame with a choice of tree), `valley` (laurel-forest mist behind the person, uses person segmentation), `lava-glow` (lava behind the person, uses person segmentation), `ember-skewer` (open your mouth to bite the espetada).
- Not built yet: `witches` and `bacchus` (PR 15). Those chapters, and every ordinary stop, use the plain camera. Choosing a photo instead of using the camera also gives a plain photo.
- MediaPipe loads only when a tracked filter is opened. If it fails to load, or no face is seen, the filter is still drawn (the crown can be dragged) and a short message says what is happening.
- Size: `camera/` is about 23 MB (wasm about 19 MB, models about 4 MB, plus MediaPipe Apache 2.0 notes in `camera/vendor/mediapipe/README.md`). A visitor downloads about 13 MB the first time, then it is cached. Serve `.wasm`, `.mjs`, `.task` and `.tflite` with the right types (`server.cjs` already does).
- Face tracking has only been tested with a fake camera video so far, not on real faces or phones.

## Work in progress

- Done: English interface (all texts in `i18n.js`); trail stories with chapters in `data/stories.js`: *Laurel & Lava* (PR 22) and *Between Witches and Toasts* (PR 15). To add your own trail, copy the template at the top of that file.
- Done: European Portuguese (pt-PT) interface, with an EN | PT switch in the header (choice saved in the browser; the first visit follows the browser language). Stories use the `pt` text of `data/stories.js`.
- To add another language: add one more dictionary to `I18N` in `i18n.js` with the same keys as `en`, its locale in `LOCALES`, and a `data-lang` button in the header of `index.html`. Texts of the stories go in a new key next to `en` and `pt` in `data/stories.js`.
- Camera filters: the app keeps a plain photo for now. Face-tracked filters from the Laurel & Lava prototype are in the `laurel-lava-prototype` branch and are not merged here yet.

## To validate (mentor / IFCN)

The list of icon trails, the 10:00–16:00 rest hours, the 150 m radius, the points, some trail lengths, the PR 22 fee and the chapter locations marked as estimates are all provisional. No partner business is confirmed.

## Working together

Create a branch for your change and open a pull request to `main`.

## Photo credits

Trail photos come from [Wikimedia Commons](https://commons.wikimedia.org/) and use free licences only (CC0, public domain, CC BY, CC BY-SA). The author, licence and source page of every photo are listed in `data/photos.js`; photos marked `area: true` show the area, not the exact trail. `python -I tools/fetch_photos.py` downloads them again and lists trails without a photo.

## Credits

Trails and points of interest © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), downloaded from the Overpass API on 28/11/2026. Base map: OpenFreeMap. Terrain: AWS Terrain Tiles.
