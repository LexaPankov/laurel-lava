# Filter art (optional)

Drop a transparent PNG here to replace a procedural headpiece with your own art,
for example a laurel crown rendered in Blender.

1. Render the object from the front with a transparent background
   (Blender: Render Properties → Film → Transparent, export PNG RGBA), about 1024 px wide.
   Centre it horizontally; the centre of the ring should sit about 62% down the image (tune `anchorY` in js/filters.js).
2. Save it as `assets/laurel-lamp.png`.
3. Add the id to `MTT.filterAssets` in `js/registry.js`: `MTT.filterAssets = ['laurel-lamp'];`

The PNG then follows the tracked face (position, size and tilt). Check the licence of any
downloaded model (many free3d.com models are personal use only) and credit the author here.

## Current assets

- `laurel-lamp.png`: a laurel wreath with golden berries, modelled procedurally and rendered in
  Blender 5.3 (EEVEE, orthographic camera, transparent film) through the official Blender MCP
  connector. Original work for this prototype; no third-party models or textures.
