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
| `img/` | Concept illustrations for the PR 15 chapters (generated images, not photos) |

The original **Laurel & Lava** prototype (PR 22, Chão dos Louros) is kept unchanged in the branch [`laurel-lava-prototype`](../../tree/laurel-lava-prototype). Its stories are being merged into this app.

## Work in progress

- English interface with a Portuguese (pt-PT) option. The interface is still in Spanish in this version.
- Trail stories with chapters: *Laurel & Lava* (PR 22) and *Between Witches and Toasts* (PR 15).
- Camera filters: the team will build them with a 2D/3D tool. The app keeps a plain photo for now.

## To validate (mentor / IFCN)

The list of icon trails, the 10:00–16:00 rest hours, the 150 m radius, the points, some trail lengths, the PR 22 fee and the chapter locations marked as estimates are all provisional. No partner business is confirmed.

## Working together

Create a branch for your change and open a pull request to `main`.

## Photo credits

Trail photos come from [Wikimedia Commons](https://commons.wikimedia.org/) and use free licences only (CC0, public domain, CC BY, CC BY-SA). The author, licence and source page of every photo are listed in `data/photos.js`; photos marked `area: true` show the area, not the exact trail. `python -I tools/fetch_photos.py` downloads them again and lists trails without a photo.

## Credits

Trails and points of interest © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), downloaded from the Overpass API on 28/11/2026. Base map: OpenFreeMap. Terrain: AWS Terrain Tiles.
