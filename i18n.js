'use strict';
/* Interface texts. Only English for now: another language is one more key of I18N with the same keys
   (e.g. pt for European Portuguese) plus its locale in LOCALES. Place names come from OpenStreetMap and are
   never translated.
   t(key, vars): text in the current language (falls back to English, then to the key itself).
   "{name}" placeholders are replaced with vars.name; a function value receives vars (used for plurals).
   Static texts in index.html use data-i18n (text), data-i18n-html (markup from this file),
   data-i18n-aria (aria-label), data-i18n-title (title) and data-i18n-content (meta content). */

const I18N = {
  en: {
    'meta.title': 'Madeira Trail Tales · Trail sticker album',
    'meta.desc': 'Collect stickers of the hiking trails of Madeira and Porto Santo by actually walking them. The quieter the place, the more the sticker is worth.',

    // Header and navigation
    'logo.home': 'Madeira Trail Tales, home',
    'nav.main': 'Main',
    'nav.mobile': 'Main (mobile)',
    'nav.map': 'Map',
    'nav.trails': 'Trails',
    'nav.album': 'My album',
    'nav.how': 'How to play',
    'tab.album': 'Album',
    'tab.how': 'How to play',
    'points.title': 'Your points',
    'points.sr': ' points',
    'collect': 'Collect sticker',

    // Map view
    'map.section': 'Trail map',
    'map.region': 'Map of Madeira and Porto Santo with the trails',
    'map.failTitle': 'The map could not be loaded',
    'map.failText': 'There may be no connection, or the browser may not support 3D maps (WebGL). You can keep using the album.',
    'map.failLink': 'See the trails',
    'intro.hide': 'Hide',
    'intro.more': 'More',
    'intro.eyebrow': 'Trail album · Madeira',
    'intro.title': 'Walk the island.<br>Fill your album.',
    'intro.text': 'Every stop on an official trail is a sticker. You only get it by being there and taking a photo. The quieter the place, the more it is worth.',
    'legend.recommended': 'Recommended trail',
    'legend.icon': 'Very busy icon',
    'legend.todo': 'Sticker to collect',
    'legend.done': 'Sticker collected',
    'intro.allTrails': 'See all trails',
    'map.locate': 'Show my location',
    'map.locateTitle': 'My location',
    'map.relief': '3D relief view',
    'map.reliefTitle': '3D relief',
    'map.islands': 'Go to an island',
    'map.archipelago': 'Archipelago',
    'ctrl.zoomIn': 'Zoom in',
    'ctrl.zoomOut': 'Zoom out',
    'ctrl.compass': 'Reset bearing to north',
    'ctrl.attrib': 'Show map credits',
    'stats.trails': 'trails',
    'stats.stickers': 'stickers',
    'stats.ps': 'in Porto Santo',

    'footer.proto': 'Prototype for the i-DEMO hackathon · Madeira 2026',
    'footer.photos': 'Photo credits: trail photos come from Wikimedia Commons (free licences). The author and licence of each photo are shown on its trail page.',
    'footer.note': 'Routes and points: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors (ODbL). Always check the official status of each trail before you go.',

    // Rarity, stop types, businesses, unnamed stops
    'tier.busy': 'Busy',
    'tier.quiet': 'Quiet',
    'tier.hidden': 'Hidden',
    'tier.secret': 'Secret',
    'tierDesc.busy': 'Very busy icon: worth little and rests at peak hours.',
    'tierDesc.quiet': 'Start or end of a trail with less pressure.',
    'tierDesc.hidden': 'A corner of the trail few people know.',
    'tierDesc.secret': 'Porto Santo: off the usual visitor’s map.',
    'kind.start': 'Start',
    'kind.end': 'End',
    'kind.peak': 'Peak',
    'kind.viewpoint': 'Viewpoint',
    'kind.waterfall': 'Waterfall',
    'kind.lake': 'Lake',
    'kind.spring': 'Spring',
    'kind.cave': 'Cave',
    'kind.tunnel': 'Levada tunnel',
    'kind.picnic': 'Picnic area',
    'kind.shelter': 'Shelter',
    'kind.heritage': 'Heritage',
    'kind.watermill': 'Watermill',
    'kind.cape': 'Cape',
    'kind.chapter': 'Story chapter',
    'biz.restaurant': 'Restaurant',
    'biz.cafe': 'Café',
    'biz.bar': 'Bar',
    'biz.shop': 'Grocery',
    'biz.bakery': 'Bakery',
    'biz.wine': 'Wine shop',
    'biz.farm': 'Local produce',
    'biz.craft': 'Crafts',
    'auto.access': 'Access from {arg}',
    'auto.end': 'End of the trail',
    'auto.junction': 'Junction with {arg}',

    // Story of PR 15
    'story.eyebrow': 'Trail story',
    'sv.facts': 'Facts', 'sv.why': 'Why this trail', 'sv.safety': 'Safety notes', 'sv.sources': 'Sources',
    'sv.chapters': 'Chapters', 'sv.chapter': 'Chapter {n}', 'sv.offTrail': 'Off the trail',
    'sv.source': 'Source', 'sv.unlock': 'How it unlocks:',
    'sv.unlockGps': 'GPS, within {r} m of the spot.', 'sv.nearest': 'The nearest point counts.',
    'sv.unlockQr': 'QR code (no GPS check).',
    'sv.confirmed': 'Confirmed position', 'sv.estimate': 'Provisional estimate, not for navigation',
    'sv.filter': 'Filter (to be built)', 'sv.goThere': 'Go to this spot to open the camera', 'sv.open': 'Open sticker',

    // Common pieces
    'close': 'Close',
    'pts': ({ n }) => (n === 1 ? '1 pt' : `${n} pts`),
    'points': ({ n }) => (n === 1 ? '1 point' : `${n} points`),
    'plusPoints': ({ n }) => (n === 1 ? '+1 point' : `+${n} points`),
    'stickers': ({ n }) => (n === 1 ? '1 sticker' : `${n} stickers`),
    'yours': '{n} yours',
    'km': 'km {n}',
    'no': 'No. {n}',
    'yoursTick': '✓ Yours',
    'owned': 'collected',
    'notOwned': 'not collected yet',
    'photoAlt': 'Your photo at {name}',
    'stamp': 'COLLECTED',
    'embroidered': 'Embroidered sticker',
    'embroideredShort': 'Embroidered',
    'away': '{d} away',
    'directions': 'Directions',
    'directionsStart': 'Directions to the start',
    'onMap': 'See on the map',
    'seeAlbum': 'See album',
    'rest.notice': 'Very busy place. Its stickers are worth 1 point and rest from {from}:00 to {to}:00. Come early or in the late afternoon, or try a nearby trail.',
    'panel.open': 'Open album',
    'persist.fail': 'Could not save on this device (storage full or private browsing?).',

    // Trails list
    'trails.eyebrow': 'Albums · Madeira and Porto Santo',
    'trails.title': 'Choose your trail',
    'trails.lead': 'Each official trail (PR, “recommended route”) is an album. The quietest come first: their stickers are worth more.',
    'filter.group': 'Filter trails',
    'filter.all': 'All',
    'filter.recommended': 'Recommended',
    'filter.ps': 'Porto Santo',
    'filter.icons': 'Very busy icons',
    'filter.mine': 'With my stickers',
    'search': 'Search',
    'search.placeholder': 'Search trail or place',
    'trails.empty': 'No trails match that filter.',

    // Trail album
    'trail.notFound': 'Trail not found',
    'trail.back': 'Back to the trails',
    'trail.fromTo': 'From {a} to {b}',
    'trail.loop': 'Loop from {a}',
    'trail.crumbs': 'Trails',
    'trail.eyebrow': 'Trail album',
    'trail.eyebrowPS': 'Porto Santo album',
    'trail.approx': ' (approx.)',
    'trail.progress': '{n} of {m}',
    'trail.closed': 'OpenStreetMap marks this trail as closed. Check its official status before you go.',
    'trail.sketch': 'Route · numbered stops',
    'photo.alt': 'Photo of {name}',
    'photo.credit': 'Photo: {author}, {license}',
    'photo.creditArea': 'Photo of the area: {author}, {license}',
    'trail.stickersEyebrow': 'Trail stickers',
    'trail.stickersTitle': ({ n }) => (n === 1 ? '1 stop, 1 sticker' : `${n} stops, ${n} stickers`),
    'trail.rule': 'Only collectable within {r} m of each stop, with a live photo.',
    'reward.eyebrow': 'Reward',
    'reward.done': 'Album complete!',
    'reward.todo': 'Complete the album and get the embroidered sticker',
    'reward.doneText': 'You completed it on {date}. +{b} points.',
    'reward.todoText': 'A special sticker inspired by Madeira embroidery, only for those who collect all {n} stickers of this trail. +{b} points.',
    'info.before': 'Before you go',
    'info.fee': 'Access fee for non-residents',
    'info.pay': 'Pay on Simplifica',
    'info.check': 'Check the official trail status and the weather on the day.',
    'info.sheet': 'Official trail sheet',
    'info.wheelchair': 'Wheelchair-accessible section',
    'info.spend': 'Spend your points nearby',
    'info.bizNote': 'Businesses near the start or the end, from OpenStreetMap. Redemption idea: they are not partners yet.',
    'info.noBiz': 'OpenStreetMap has no businesses near the start or the end. A chance to bring in local producers and taverns.',
    'info.full': 'If it’s full, try',
    'info.near': 'Trails nearby',
    'info.noNear': 'No other trails nearby.',

    // My album
    'album.eyebrow': 'Your collection',
    'album.title': 'My album',
    'album.lead': 'Saved in this browser. Your photos never leave your device.',
    'album.stickers': 'stickers',
    'album.points': 'points',
    'album.completed': 'albums completed',
    'album.secret': 'secret stickers',
    'goal.eyebrow': 'Shared goal · example',
    'goal.title': 'New signposts for a little-known trail',
    'goal.text': 'Part of the points you spend at local businesses goes towards a goal everyone can see.',
    'goal.small': '{score} points (only yours in this demo; the real goal would be agreed with the municipalities and IFCN)',
    'album.see': 'See album ({n}/{m})',
    'album.empty': 'Your album is empty',
    'album.start': 'Start with a quiet trail: {links}.',
    'album.try': 'To try it without going: open any sticker and press “Simulate visit”.',
    'album.reset': 'Empty my album on this device',
    'reset.confirm': 'Empty your album on this device? Your stickers and photos will be deleted.',

    // How to play
    'how.eyebrow': 'How to play',
    'how.title': 'An album that spreads people out',
    'how.lead': 'Like a classic sticker album, but each sticker is a place on a Madeira trail. And the most valuable ones are where fewer people go.',
    'how.s1.title': 'Go to the trail',
    'how.s1.text': 'Pick an official trail on the map. When you reach a stop, press “Collect sticker”. Your phone checks that you are within {r} m.',
    'how.s2.title': 'Take your photo',
    'how.s2.text': 'A live photo of you and the place. It stays on the sticker and only you can see it. You can download it with its frame to share it.',
    'how.s3.title': 'Fill the album',
    'how.s3.text': 'Earn points and complete the trail to win the embroidered sticker. Points are spent at local businesses.',
    'how.rarity': 'Rarity = quietness',
    'how.thRarity': 'Rarity',
    'how.thWorth': 'Worth',
    'how.thWhere': 'Where',
    'how.embroideredRow': 'When you collect all the stickers of a trail.',
    'how.rules': 'Rules to keep the island from overcrowding',
    'how.rule1': 'The very busy icons (PR 1, 1.2, 6, 6.1, 8, 9 and 11), and stops on other trails within 300 m of them or with the same name, give 1-point stickers that rest from {from}:00 to {to}:00.',
    'how.rule2': 'When an icon is full, the app suggests nearby trails with fewer people.',
    'how.rule3': 'Porto Santo has the most valuable stickers: they bring visitors to the second island.',
    'how.rule4': 'Next step: use real-time capacity from the regional trail management prototype instead of fixed hours.',
    'how.data': 'Your data',
    'how.data1': 'Your location is only used when you press “Collect sticker”.',
    'how.data2': 'Photos are stored in your browser, not on a server.',
    'how.data3': 'No accounts and no ads in this version.',
    'how.demo': 'What is demo and what is real',
    'how.demo1': 'Real: routes and stops of the {n} PR trails (OpenStreetMap), location check and camera.',
    'how.demo2': 'Provisional: the list of icons, the rest hours, the rarity and the shared goal.',
    'how.demo3': 'Simulated: “Simulate visit” and the tavern QR code are there to show the app without going to the trail.',
    'how.demo4': 'Pending: accounts, ranking, real point redemption and anti-cheating checks on a server.',

    // Sticker sheet
    'f.type': 'Type',
    'f.point': 'Point on the trail',
    'f.rarity': 'Rarity',
    'f.status': 'Status',
    'f.collected': 'Collected on {date}',
    'f.demo': ' (demo)',
    'f.todo': 'Not collected yet',
    'f.altitude': 'Altitude',
    'a.download': 'Download sticker',
    'a.retake': 'Retake photo',
    'a.qr': 'Simulate tavern QR (demo)',
    'a.here': 'I’m here: collect it',
    'a.demo': 'Simulate visit (demo)',

    // Collecting a sticker
    'geo.none': 'This browser cannot share your location.',
    'geo.denied': 'We need permission to use your location. Turn it on in the browser and try again.',
    'geo.fail': 'Could not get your location. Try outdoors or with GPS on.',
    'demo.title': 'Demo mode',
    'demo.text': 'To show the app without being on the trail, choose a stop and pretend you are there. It is marked as a demo.',
    'demo.label': 'Stop',
    'demo.btn': 'Simulate visit',
    'find.title': 'Finding where you are…',
    'find.text': 'Checking your location. This may take a few seconds.',
    'find.unknown': 'We don’t know where you are',
    'find.notThere': 'You’re not there yet',
    'find.none': 'No stickers here',
    'find.nearest': 'The nearest sticker is <b>{name}</b> ({ref}), <b>{d}</b> away.',
    'find.this': '<b>{name}</b> ({ref}) is <b>{d}</b> away.',
    'find.radius': 'You need to be within {r} m.',
    'find.accuracy': 'Your GPS accuracy: ±{acc} m.',
    'find.lowAcc': 'Low GPS accuracy (±{acc} m). Move to open sky if you can.',
    'find.atStop': 'You’re at a stop!',
    'find.have': 'You already have it',
    'find.resting': 'Resting',
    'find.photo': 'Take the photo',
    'rest.title': 'This sticker is resting',
    'rest.text': '<b>{name}</b> is one of the busiest places in Madeira. You can come back before {from}:00 or after {to}:00, or collect more valuable stickers near here:',
    'rest.alt': 'Start {d} away · {stickers}',
    'rest.see': 'See',
    'rest.demo': 'Pretend it is early, to show that you can still collect it.',
    'rest.demoBtn': 'Simulate 8:30 am',
    'cam.intro': 'Take a photo of yourself and the place.',
    'cam.simulated': '(Simulated visit)',
    'cam.opening': 'Opening the camera…',
    'cam.flip': 'Flip camera',
    'cam.shoot': 'Take the photo',
    'cam.choose': 'Choose photo',
    'cam.save': 'Save sticker',
    'cam.again': 'Retake',
    'cam.safety': 'Stop somewhere safe before using the camera. The photo is only saved on this device.',
    'cam.ready': 'When you’re ready, press the round button.',
    'cam.noCamDemo': 'No camera available. In the demo you can choose a photo.',
    'cam.noCam': 'We need the camera for the photo. Check the browser permissions.',
    'cam.preview': 'Preview of your photo',
    'cam.like': 'Like it? Save it to your sticker.',
    'cam.badFile': 'Could not open that image.',
    'cam.notReady': 'The camera is not ready yet.',
    'fx.loading': 'Loading filter…',
    'fx.showFace': 'Show your face to the camera',
    'fx.noTracking': 'Face tracking is not available here. Drag the crown into place.',
    'fx.smaller': 'Smaller',
    'fx.bigger': 'Bigger',
    'saved.title': 'New sticker!',
    'saved.complete': 'Album complete!',
    'saved.completeText': 'You have collected all the stickers of {ref}. +{b} points.',
    'saved.download': 'Download to share',
    'file': 'sticker',
  },

};

const LANGS = Object.keys(I18N);
const LOCALES = { en: 'en-GB' };   // number and date formats of each language
const LANG_KEY = 'mtt-lang';

// Saved choice first, then the browser language if there is a dictionary for it, otherwise English
function pickLang() {
  try { const saved = localStorage.getItem(LANG_KEY); if (LANGS.includes(saved)) return saved; } catch { /* no storage */ }
  const browser = (navigator.language || '').slice(0, 2).toLowerCase();
  return LANGS.includes(browser) ? browser : 'en';
}
let LANG = pickLang();
const locale = () => LOCALES[LANG] || 'en-GB';

function t(key, vars = {}) {
  const v = I18N[LANG][key] ?? I18N.en[key];
  if (v === undefined) return key;
  if (typeof v === 'function') return v(vars);
  return v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

// Writes the static texts of index.html (and <html lang>, <title>, any language buttons) in the current language
function applyStatic(root = document) {
  document.documentElement.lang = LANG;
  document.title = t('meta.title');
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  const attrs = { i18nAria: 'aria-label', i18nTitle: 'title', i18nContent: 'content' };
  for (const [data, attr] of Object.entries(attrs)) {
    const sel = '[data-' + data.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ']';
    root.querySelectorAll(sel).forEach(el => el.setAttribute(attr, t(el.dataset[data])));
  }
  root.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG)));
}

function setLang(lang) {
  if (!LANGS.includes(lang) || lang === LANG) return false;
  LANG = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* no storage: the choice lasts until the page is reloaded */ }
  applyStatic();
  return true;
}
