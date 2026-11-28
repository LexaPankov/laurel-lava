/* Laurel & Lava — The Forest Guardian
 * Source: mentor's "Chão dos Louros — Trail Briefing" and the Laurel & Lava page.
 * Coordinates: only the São Vicente caves are confirmed (Wikipedia). Every other
 * point is a planning ESTIMATE from the briefing, not for navigation. Replace with
 * the official IFCN PR 22 track before any pilot. */
MTT.registerExperience({
  id: 'laurel-lava',
  status: 'playable',
  title: 'Laurel & Lava',
  character: 'The Forest Guardian',
  trail: 'PR 22 — Vereda do Chão dos Louros + São Vicente',
  area: 'São Vicente, north coast',
  summary:
    'Walk the laurel forest of Chão dos Louros, follow the valley down to São Vicente’s lava and its chapel on a basalt rock, and finish with espetada grilled on a laurel stick.',
  whyAlternative:
    'An easy, family-friendly alternative to crowded Laurissilva icons such as Fanal or Queimadas. The park is quiet on weekdays and busy with local families at weekends, so timing is the main tool.',
  facts: [
    { value: '1.9 km', label: 'PR 22 forest loop' },
    { value: '45 min', label: 'walking time' },
    { value: '830–890 m', label: 'altitude' },
    { value: 'Easy', label: 'difficulty' }
  ],
  durationText: 'Half day: 45 min loop on foot, then a short drive down the ER 228 to São Vicente',
  theme: { primary: '#173d22', accent: '#f0a43a', lava: '#d4471f' },
  mapCenter: [32.782, -17.031],
  mapZoom: 13,
  routeNote: 'Point sequence, not a track. Replace with the official IFCN GPX.',
  rules: { chapterPoints: 100 },
  safety: [
    'Protected forest (Natura 2000, UNESCO Laurissilva): never pick or cut laurel, never disturb wildlife.',
    'Fog and wet ground make roots and mud slippery on the loop.',
    'São Vicente caves have been closed since March 2020: check the status before you go. Chapter 4 also unlocks at the chapel.',
    'PR trails have a per-person fee and booking: check the current rules with IFCN.',
    'Every tasting has an alcohol-free option. Poncha is for passengers only, never the driver.'
  ],
  badge: { id: 'forest-guardian', name: 'Forest Guardian', text: 'You followed the laurel from the canopy to the table.' },
  chapters: [
    {
      id: 'ch1', n: 1,
      artifact: { name: 'Laurel-oil lamp', text: 'Laurel berries were boiled and pressed in cloth bags; the oil lit rural homes.' },
      title: 'The Plateau of Laurels',
      place: 'Chão dos Louros forest park — start of PR 22',
      zone: 'forest',
      story:
        'Laurel berries were once boiled and pressed in cloth bags; the oil was skimmed off and burned to light rural homes. A decree of 14 September 1651 gave the Count of Vimioso, lord of Machico, the sole right to sell and export laurel berries.',
      source: 'Elucidário Madeirense — Loureiro',
      filter: 'laurel-lamp',
      points: [{ lat: 32.7610, lon: -17.0190, label: 'Park entrance (PR 22 start)', status: 'estimate' }],
      radiusM: 150
    },
    {
      id: 'ch2', n: 2,
      artifact: { name: 'Vinhático plank', text: 'Exported to England in the 18th century as “Madeira mahogany”.' },
      title: 'Madeira Mahogany',
      place: 'The laurel loop, inner forest',
      zone: 'forest',
      story:
        'Til, vinhático and laurel grow side by side. Vinhático, a laurel-family tree, was exported to England in the 18th century as “Madeira mahogany”. Til heartwood turns black after about 40 years, and old grain chests were made of til.',
      source: 'Elucidário Madeirense — Lauraceae',
      filter: 'wood-grain',
      points: [{ lat: 32.7625, lon: -17.0205, label: 'Laurel loop', status: 'estimate' }],
      radiusM: 150
    },
    {
      id: 'ch3', n: 3,
      artifact: { name: 'Pilgrims’ path', text: 'Pilgrims back from Senhor Bom Jesus gather here on the first Sunday of September.' },
      title: 'Where the Pilgrims Rest',
      place: 'Natural viewpoint over the São Vicente valley',
      zone: 'forest',
      story:
        'By tradition, pilgrims coming back from the Senhor Bom Jesus festival in Ponta Delgada gather here on the first Sunday of September.',
      source: 'Visit Madeira — PR 22',
      filter: 'valley',
      points: [{ lat: 32.7650, lon: -17.0215, label: 'Valley viewpoint', status: 'estimate' }],
      radiusM: 150
    },
    {
      id: 'ch4', n: 4,
      artifact: { name: 'Basalt block, 1692', text: 'The chapel to São Vicente was built on a single basalt block at the river mouth.' },
      title: '890,000 Years of Lava',
      place: 'São Vicente: caves and the chapel on the rock',
      zone: 'town',
      story:
        'The caves are lava tubes from an eruption in Paul da Serra; locals revealed them in 1885 and they opened to the public in 1996. Nearby, in 1692, the people built a chapel to São Vicente on a solitary basalt block at the river mouth.',
      source: 'Visit Madeira, Wikipedia, Elucidário — Capela',
      notice: 'Caves closed since March 2020. This chapter also unlocks at the chapel.',
      filter: 'lava-glow',
      points: [
        { lat: 32.797722, lon: -17.042556, label: 'Grutas de São Vicente (lava tubes)', status: 'confirmed' },
        { lat: 32.8037, lon: -17.0436, label: 'Capela de São Vicente (chapel on the rock)', status: 'estimate' }
      ],
      radiusM: 120
    },
    {
      id: 'ch5', n: 5,
      artifact: { name: 'Laurel skewer', text: 'Espetada em pau de louro: beef, garlic, coarse salt and bay, grilled over embers.' },
      title: 'The Laurel Table',
      place: 'São Vicente village',
      zone: 'town',
      story:
        'Beef cubes with garlic, coarse salt and bay leaves, skewered on laurel sticks and grilled over embers. Beef was expensive, so espetada was mostly a feast-day dish, served with fried maize and bolo do caco with garlic butter. Many places now use metal skewers.',
      source: 'idealista, Sábado, Visit Madeira',
      filter: 'ember-skewer',
      points: [{ lat: 32.8030, lon: -17.0430, label: 'São Vicente village', status: 'estimate' }],
      radiusM: 150
    }
  ],
  /* Community actions (i-DEMO B23). verify: 'self' = honour-system log,
   * 'weekday' = automatic on a weekday check-in, 'code' = code/QR from an
   * organiser or business. All codes below are DEMO codes. */
  missions: [
    { id: 'm-weekday', chapter: 'ch1', title: 'Visit on a weekday', text: 'Check in at the park Monday to Friday, when it is quiet, instead of the weekend picnic peak.', points: 50, verify: 'weekday' },
    { id: 'm-bird', chapter: 'ch2', title: 'Log a bird sighting', text: 'Spot the endemic firecrest (bis-bis) or Madeira pigeon (pombo-trocaz). Watch from the path; do not follow or disturb them.', points: 50, verify: 'self', options: ['Firecrest (bis-bis)', 'Madeira pigeon (pombo-trocaz)'] },
    { id: 'm-madre', chapter: 'ch2', title: 'Find madre de louro', text: 'A fungal growth on old laurel trunks, up to about 20 cm. Look, don’t touch.', points: 30, verify: 'self' },
    { id: 'm-planting', chapter: 'ch3', title: 'Join a planting or clean-up', text: 'Native-tree planting or park clean-up. Proposal to discuss with IFCN: no event is scheduled yet.', points: 150, verify: 'code', demoCode: 'LL-PLANT-DEMO', community: true },
    { id: 'm-shop', chapter: 'ch4', title: 'Buy local in São Vicente', text: 'Visit a local shop, or the Volcanism Centre if it is open.', points: 75, verify: 'code', demoCode: 'LL-SHOP-DEMO', community: true },
    { id: 'm-table', chapter: 'ch5', title: 'Eat at the Laurel Table', text: 'Order espetada, bolo do caco or milho frito at a São Vicente restaurant.', points: 100, verify: 'code', demoCode: 'LL-TABLE-DEMO', community: true }
  ],
  /* Rewards are SIMULATED: no business partnership is confirmed. */
  rewards: [
    { id: 'r-bolo', title: 'Bolo do caco with garlic butter', where: 'Partner restaurant in São Vicente', cost: 300 },
    { id: 'r-drink', title: 'Alcohol-free drink with your espetada', where: 'Partner restaurant in São Vicente', cost: 200 },
    { id: 'r-shop', title: '10% off local products', where: 'Partner shop in São Vicente', cost: 250 }
  ],
  communityGoal: {
    title: 'Native-tree planting day at Chão dos Louros',
    target: 25000,
    demoBaseline: 14320,
    note: 'Example goal for the pitch. Not agreed with IFCN.'
  },
  /* Demo crowd profile used by the mock provider only. */
  crowdProfile: { capacityPerHour: 120, weekday: 0.18, weekend: 0.82, peakHours: [11, 16] }
});
