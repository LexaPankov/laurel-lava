/* Experience registry.
 * Each experience file calls MTT.registerExperience({...}) with the shape
 * documented in README.md. The core app never hard-codes a route. */
window.MTT = window.MTT || {};
(function (MTT) {
  const experiences = [];
  MTT.registerExperience = function (exp) {
    if (!exp || !exp.id) throw new Error('Experience needs an id');
    experiences.push(exp);
  };
  MTT.getExperiences = () => experiences.slice();
  MTT.getExperience = (id) => experiences.find((e) => e.id === id) || null;

  /* Global, configurable game rules. Experiences may override any of them
   * through their own `rules` object. */
  /* Filter ids that have a PNG in assets/<id>.png (e.g. rendered in Blender).
   * Currently supported placements: 'laurel-lamp' (headpiece). */
  MTT.filterAssets = ['laurel-lamp', 'lamp', 'firecrest', 'beef', 'valley.jpg']; // images in assets/, rendered in Blender (Blender MCP)

  MTT.defaultRules = {
    chapterPoints: 100,
    weekdayBonusMultiplier: 1.5, // applied to chapter check-ins Mon–Fri
    weekdayBonusDays: [1, 2, 3, 4, 5], // 0 = Sunday
    defaultUnlockRadiusM: 100,
    gpsMaxAccuracyM: 150 // ignore fixes worse than this
  };
})(window.MTT);
