# Filter art (optional)

Drop a transparent PNG here to replace a procedural headpiece with your own art,
for example a laurel crown rendered in Blender.

1. Render the object from the front with a transparent background
   (Blender: Render Properties → Film → Transparent, export PNG RGBA), about 1024 px wide.
   Centre it horizontally; the centre of the ring should sit about 62% down the image (tune `anchorY` in camera/filters.js).
2. Save it as `camera/assets/laurel-lamp.png`.
3. Add the file name to `MTT.filterAssets` at the top of `camera/filters.js`.

The PNG then follows the tracked face (position, size and tilt). Check the licence of any
downloaded model (many free3d.com models are personal use only) and credit the author here.

## Current assets

All rendered in Blender 5.3 (EEVEE, transparent film) through the official Blender MCP
connector, modelled procedurally from Python for this prototype. Original work; no third-party
models or textures.

- `laurel-lamp.png`: laurel wreath (about 180 leaves with midrib and vein shading, dark berries) for the Laurel lamp filter.
- `lamp.png`: terracotta oil lamp; the flame is still drawn live in code at the wick (0.974, 0.136 of the image).
- `firecrest.png`: stylised Madeira firecrest (bis-bis) for the Bis-bis filter, facing right, feet on the bottom edge.
- `beef.png`: grilled beef cube for the espetada in the Laurel skewer filter.
- `valley.jpg`: stylised misty laurel-forest valley running down to the Atlantic, used as the backdrop
  behind the person in the Laurel mist filter (chapter 3 viewpoint). Not a model of the real São Vicente valley.
- `witches-forest.jpg`: foggy crossroads under a full moon with bare trees, a signpost, a witch standing between the trees and a werewolf's red eyes in the dark; backdrop for the Witches' crossroads filter (PR 15, chapter 1). The glowing eyes are animated in code at their positions in this image.
- `vine-crown.png`: crown of grape-vine leaves with bunches of grapes for the Toast of Bacchus filter (PR 15, chapter 2); the centre of the ring sits at 62 % of the image height.
- `wine-glass.png`: glass of red wine (glass and wine rendered in two passes and composited); the bottom of the bowl sits at 51 % of the image height.
- `gold-cloth.jpg`: gold satin texture used as a pattern for the Bacchus drape.
