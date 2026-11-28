'use strict';
/* Madeira Trail Tales · sticker album of the hiking trails of Madeira and Porto Santo.
   Trail data: data/trails.js (generated with tools/build_trails.py from OpenStreetMap).
   Interface texts: i18n.js (English for now), through t(key, vars).
   The album is only saved in this browser (localStorage). */

const TRAILS = window.TRAILS || [];
const C = { g1: '#9abea5', g2: '#799b84', g3: '#6b927d', cream: '#e7e0d2', ink: '#0d3c35', paper: '#f2eee5', sea: '#9fc3d1', river: '#7ea8ba' };

// Rarity = how quiet the place is. Provisional classification for the demo (labels: tier.* in i18n.js)
const TIERS = {
  busy: { dots: 1, pts: 1 },
  quiet: { dots: 2, pts: 3 },
  hidden: { dots: 3, pts: 5 },
  secret: { dots: 4, pts: 8 },
};
const BONUS = 10;           // points for completing an album (embroidered sticker)
const RADIUS = 150;         // metres around each stop
const REST = { from: 10, to: 16 }; // hours when the icons' stickers rest (provisional)
const BOUNDS = {
  all: [[-17.29, 32.61], [-16.26, 33.12]],
  madeira: [[-17.28, 32.62], [-16.64, 32.88]],
  ps: [[-16.42, 33.02], [-16.27, 33.11]],
};
const OLD_ROUTES = { mapa: 'map', senderos: 'trails', sendero: 'trail', como: 'how' }; // hashes of the first (Spanish) version

/* ---------- Utilities ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtNum = n => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
const fmtKm = n => fmtNum(n) + ' km';
const fmtM = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : fmtKm(m / 1000);
// "28 Nov 2026": built by hand because some locales give 28/11/2026, too wide for the sticker stamp
const fmtDate = ts => { const d = new Date(ts); return `${d.getDate()} ${d.toLocaleDateString(locale(), { month: 'short' })} ${d.getFullYear()}`; };
const tierLabel = k => t('tier.' + k);
const kindLabel = k => t('kind.' + k);
function dist(a, b) {
  const r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function madeiraHour(d = new Date()) {
  try { return parseInt(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Atlantic/Madeira' }).format(d), 10); }
  catch { return d.getHours(); }
}
let toastTimer;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3800);
}
const mapsLink = s => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;

/* ---------- Story chapters (data/stories.js: window.STORIES, keyed by trail id) ---------- */
const STORIES = window.STORIES || {};
const EN = o => (o && typeof o === 'object' ? (o[LANG] || o.en) : o) || '';   // {en, pt} text in the current language
(function addStories() {
  for (const [trailId, story] of Object.entries(STORIES)) {
    const trail = TRAILS.find(x => x.id === trailId);
    if (!trail || !story.chapters) continue;
    trail.storyInfo = story;
    trail.story = story.chapters.map(ch => {
      const u = ch.unlock || {};
      const qr = u.type === 'qr';
      const pts = qr ? [u.where] : (u.points || []);
      return { id: ch.id, n: trail.ref.replace(/\s/g, '') + '-H' + ch.n, kind: 'chapter', role: 'chapter',
        unlock: qr ? 'qr' : 'gps', pts, radius: u.radiusM || RADIUS, lat: pts[0].lat, lon: pts[0].lon,
        km: ch.km, tier: ch.tier || 'hidden', img: ch.image?.src, get name() { return EN(ch.title); }, info: ch };
    });
  }
})();

// Display name of a stop. Stops without a real name (auto = [key, arg]) follow the language.
const stopName = s => (s.name || t('auto.' + s.auto?.[0], { arg: s.auto?.[1] }));
const storyLayout = trail => ['pr-15', 'pr-22', 'larano'].includes(trail.id);
// Off-trail chapters (a village, a cave far from the path) live in the Places tab, not in the trail's own album.
const isPlace = s => !!s.info?.offTrail;
const everyStop = trail => storyLayout(trail) ? (trail.story || []) : trail.stops.concat(trail.story || []);
const allStops = trail => storyLayout(trail) ? (trail.story || []).filter(s => !isPlace(s)) : everyStop(trail);
const placesOf = trail => (trail.story || []).filter(isPlace);
const bestTier = trail => allStops(trail).reduce((a, s) => (TIERS[s.tier].dots > TIERS[a].dots ? s.tier : a), allStops(trail)[0].tier);
const STOPS = new Map();
TRAILS.forEach(trail => everyStop(trail).forEach(s => STOPS.set(s.id, { s, trail })));
// Keep previously collected PR 22 stop stickers and their points accessible in the album.
TRAILS.filter(trail => ['pr-22', 'larano'].includes(trail.id)).forEach(trail => trail.stops.forEach(s => STOPS.set(s.id, { s, trail })));
const TOTAL = TRAILS.reduce((sum, trail) => sum + allStops(trail).length, 0);
const trailById = id => TRAILS.find(x => x.id === id);

/* ---------- Album (saved on this device) ---------- */
const KEY = 'mtt2-album';
let album = { stops: {}, bonus: {} };
try { album = Object.assign(album, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* no storage */ }
// v2: some trails were reversed in the data; turning them round changed the numbering of their stops.
// Each saved sticker stays at the place where the photo was taken (same coordinates, new number).
const MOVED = {
  'pr-1-3-01': 'pr-1-3-05', 'pr-1-3-02': 'pr-1-3-04', 'pr-1-3-04': 'pr-1-3-02', 'pr-1-3-05': 'pr-1-3-01',
  'pr-2-01': 'pr-2-02', 'pr-2-02': 'pr-2-01', 'pr-6-4-01': 'pr-6-4-02', 'pr-6-4-02': 'pr-6-4-01',
  'pr-6-5-01': 'pr-6-5-03', 'pr-6-5-03': 'pr-6-5-01', 'pr-7-01': 'pr-7-03', 'pr-7-03': 'pr-7-01',
  'pr-13-1-01': 'pr-13-1-02', 'pr-13-1-02': 'pr-13-1-01', 'pr-16-01': 'pr-16-03', 'pr-16-03': 'pr-16-01',
  'pr-17-01': 'pr-17-05', 'pr-17-02': 'pr-17-04', 'pr-17-04': 'pr-17-02', 'pr-17-05': 'pr-17-01',
  'pr-23-01': 'pr-23-02', 'pr-23-02': 'pr-23-01',
};
if ((album.v || 1) < 2) {
  album.stops = Object.fromEntries(Object.entries(album.stops).map(([id, e]) => [MOVED[id] || id, e]));
  album.v = 2;
  try { localStorage.setItem(KEY, JSON.stringify(album)); } catch { /* no storage */ }
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(album)); return true; }
  catch { toast(t('persist.fail')); return false; }
}
const got = id => !!album.stops[id];
const gotCount = trail => allStops(trail).filter(s => got(s.id)).length;
const complete = trail => gotCount(trail) === allStops(trail).length;
function points() {
  let p = 0;
  for (const id of Object.keys(album.stops)) { const e = STOPS.get(id); if (e) p += TIERS[e.s.tier].pts; }
  // + Social Corner and community points (community.js): quiet-time visits, posts, care reports, minus spent and given
  return p + Object.keys(album.bonus).length * BONUS + (album.carry || 0) + (typeof communityBalance === 'function' ? communityBalance() : 0);
}
function refreshPoints() { $('#points').textContent = points(); }

/* ---------- Illustrations ---------- */
const EMBLEMS = {
  peak: '<path d="M6 50 24 20l8 11 8-15 18 34Z" fill="#e7e0d2"/><path d="m35 26 5-10 5 10-3-2-2 3-2-3Z" fill="#0d3c35"/><path d="M4 56h56"/>',
  viewpoint: '<circle cx="44" cy="20" r="7" fill="#e7e0d2"/><path d="M6 32c8-6 14-6 20 0s14 6 20 0 9-4 12-2"/><path d="M8 42h48M13 42v12M23 42v12M33 42v12M43 42v12M51 42v12"/>',
  waterfall: '<path d="M6 14h22v6M58 14H36v6"/><path d="M28 18v26M32 18v28M36 18v26" stroke-dasharray="5 3"/><ellipse cx="32" cy="50" rx="20" ry="6" fill="#e7e0d2"/><path d="M22 50c4-2 8 2 12 0s6-1 8 0"/>',
  lake: '<path d="M6 40c8-14 44-14 52 0-8 12-44 12-52 0Z" fill="#e7e0d2"/><path d="M18 40c4-2 8 2 12 0s8-2 12 0"/><path d="M50 22v14M54 26v10M46 26v10"/>',
  spring: '<path d="M32 8c9 13 15 21 15 30a15 15 0 0 1-30 0c0-9 6-17 15-30Z" fill="#e7e0d2"/><path d="M25 40a7 7 0 0 0 7 7"/>',
  cave: '<path d="M6 54c0-24 11-38 26-38s26 14 26 38Z" fill="#e7e0d2"/><path d="M20 54c0-13 5-21 12-21s12 8 12 21Z" fill="#0d3c35"/>',
  tunnel: '<path d="M10 50V30a22 20 0 0 1 44 0v20Z" fill="#e7e0d2"/><path d="M22 50V35a10 10 0 0 1 20 0v15Z" fill="#0d3c35"/><path d="M4 58l18-8M60 58l-18-8M8 50h48"/>',
  start: '<path d="M30 8v48M18 56h24"/><path d="M30 14h20l6 6-6 6H30Z" fill="#e7e0d2"/><path d="M30 31H12l-6 6 6 6h18Z" fill="#e7e0d2"/>',
  end: '<path d="M18 56V8M8 56h22"/><path d="M18 10h32l-7 9 7 9H18Z" fill="#e7e0d2"/><path d="M34 56l8-12 6 6 8-10"/>',
  picnic: '<circle cx="20" cy="20" r="12" fill="#e7e0d2"/><path d="M20 32v22M34 40h24M38 40l-4 14M54 40l4 14M36 48h20"/>',
  shelter: '<path d="M16 28v26h32V28" fill="#e7e0d2"/><path d="M8 32 32 12l24 20M28 54V42h8v12"/>',
  heritage: '<path d="M20 54V30l12-12 12 12v24Z" fill="#e7e0d2"/><path d="M32 4v12M27 9h10M28 54V45a4 4 0 0 1 8 0v9"/>',
  watermill: '<circle cx="32" cy="32" r="18" fill="#e7e0d2"/><circle cx="32" cy="32" r="4"/><path d="M32 14v36M14 32h36M19 19l26 26M45 19 19 45"/>',
  cape: '<path d="M26 54l3-30h6l3 30Z" fill="#e7e0d2"/><path d="M27 24h10l-2-8h-6ZM39 17l13-5M39 22l13 4M6 58c10-4 42-4 52 0"/>',
  chapter: '<path d="M10 14c8-3 15-3 22 2 7-5 14-5 22-2v38c-8-3-15-3-22 2-7-5-14-5-22-2Z" fill="#e7e0d2"/><path d="M32 16v38"/>',
};
const emblem = k => `<svg class="emblem" viewBox="0 0 64 64" fill="none" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMBLEMS[k] || EMBLEMS.viewpoint}</svg>`;
const tierDots = tier => `<span class="tier" title="${esc(t('tierDesc.' + tier))}"><i>${[1, 2, 3, 4].map(i => `<b class="${i <= TIERS[tier].dots ? 'on' : ''}"></b>`).join('')}</i>${tierLabel(tier)}</span>`;
const badge = trail => `<span class="badge ${trail.island === 'Porto Santo' ? 'ps' : ''}"><small>${trail.unclassified ? 'VL' : trail.island === 'Porto Santo' ? 'PS · PR' : 'PR'}</small><b>${trail.unclassified ? '' : esc(trail.ref.replace('PR', '').trim())}</b></span>`;

function bordadoSVG() {
  // Pattern inspired by Madeira embroidery: eyelets and blanket stitch
  const petals = [0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<ellipse cx="100" cy="88" rx="9" ry="22" transform="rotate(${a} 100 125)" fill="none" stroke="${C.ink}" stroke-width="2"/><circle cx="100" cy="76" r="3.2" transform="rotate(${a} 100 125)" fill="${C.ink}"/>`).join('');
  const leaves = [[52, 200, -30], [148, 200, 30], [52, 50, 30], [148, 50, -30]].map(([x, y, r]) =>
    `<path d="M${x} ${y}c-10-12 0-26 0-26s10 14 0 26Z" transform="rotate(${r} ${x} ${y})" fill="${C.g1}" stroke="${C.ink}" stroke-width="1.6"/>`).join('');
  return `<svg viewBox="0 0 200 250" aria-hidden="true"><rect x="8" y="8" width="184" height="234" rx="10" fill="${C.paper}"/><rect x="16" y="16" width="168" height="218" rx="8" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>${leaves}${petals}<circle cx="100" cy="125" r="12" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><circle cx="100" cy="125" r="4" fill="${C.ink}"/><text x="100" y="222" text-anchor="middle" font-family="Young Serif, Georgia, serif" font-size="15" fill="${C.ink}">${esc(t('embroidered'))}</text></svg>`;
}

/* Sketch of the route in SVG, with decorative contour lines */
function sketchSVG(trail, { w = 400, h = 300, pad = 34, numbers = true, bg = C.g1 } = {}) {
  const pts = trail.lines.flat();
  const lat0 = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const kx = Math.cos(lat0 * Math.PI / 180);
  const P = p => [p[0] * kx, -p[1]];
  const xs = pts.map(p => P(p)[0]), ys = pts.map(p => P(p)[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const sc = Math.min((w - 2 * pad) / (maxx - minx || 1e-6), (h - 2 * pad) / (maxy - miny || 1e-6));
  const ox = (w - (maxx - minx) * sc) / 2, oy = (h - (maxy - miny) * sc) / 2;
  const X = p => { const q = P(p); return [(q[0] - minx) * sc + ox, (q[1] - miny) * sc + oy]; };
  const d = trail.lines.map(l => 'M' + l.map(p => X(p).map(v => v.toFixed(1)).join(' ')).join('L')).join('');
  const cx = w / 2, cy = h / 2;
  let contours = '';
  for (let i = 1; i <= 7; i++) {
    const r = i * Math.max(w, h) / 11;
    contours += `<path d="M${cx - r} ${cy}C${cx - r} ${cy - r * .8} ${cx + r * .7} ${cy - r * .9} ${cx + r} ${cy - r * .1}S${cx + r * .2} ${cy + r * .9} ${cx - r * .3} ${cy + r * .7}S${cx - r} ${cy + r * .3} ${cx - r} ${cy}Z" fill="none" stroke="${C.ink}" stroke-opacity=".09" stroke-width="1.2"/>`;
  }
  const stops = allStops(trail).filter(s => !s.info?.offTrail && !s.info?.outsideMappedSection && (s.unlock !== 'qr' || storyLayout(trail)));
  const marks = stops.map(s => {
    const [x, y] = X([s.lon, s.lat]);
    const on = got(s.id);
    const label = s.role === 'chapter' ? 'H' + (trail.story.indexOf(s) + 1) : trail.stops.indexOf(s) + 1;
    return numbers
      ? `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${on ? C.ink : C.cream}" stroke="${C.ink}" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-family="Raleway, sans-serif" font-weight="800" font-size="${String(label).length > 1 ? 9 : 11}" fill="${on ? C.cream : C.ink}">${label}</text></g>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${on ? C.ink : C.cream}" stroke="${C.ink}" stroke-width="1.6"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${w}" height="${h}" fill="${bg}"/>${contours}<path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${numbers ? 9 : 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${numbers ? 3.5 : 3}" stroke-linecap="round" stroke-linejoin="round" ${trail.icon ? 'stroke-dasharray="6 6"' : ''}/>${marks}</svg>`;
}

/* ---------- Sticker ---------- */
function cromoHTML(s, trail, { tag = 'button' } = {}) {
  const entry = album.stops[s.id];
  const isStory = s.role === 'chapter';
  const name = stopName(s);
  const art = entry?.photo
    ? `<img src="${entry.photo}" alt="${esc(t('photoAlt', { name }))}"><span class="stamp">${esc(t('stamp'))}<br>${esc(fmtDate(entry.t))}</span>`
    : isStory && s.img ? `<img src="${s.img}" alt="">` : emblem(s.kind);
  const attrs = tag === 'button' ? `type="button" data-cromo="${s.id}" aria-label="${esc(name)}, ${esc(t(entry ? 'owned' : 'notOwned'))}"` : '';
  return `<${tag} class="cromo ${entry ? 'is-owned' : 'is-empty'} ${isStory ? 'is-story' : ''}" data-tier="${s.tier}" ${attrs}>
    <span class="cromo-top"><span>${esc(trail.island === 'Porto Santo' ? 'PS · ' + trail.ref : trail.ref)}</span><span>${esc(t('no', { n: s.n }))}</span></span>
    <span class="cromo-art">${art}${!entry && s.km != null ? `<span class="km">${t('km', { n: fmtNum(s.km) })}</span>` : ''}</span>
    <span class="cromo-body">
      <span class="cromo-kind">${esc(kindLabel(s.kind))}</span>
      <span class="cromo-name">${esc(name)}</span>
      <span class="cromo-foot">${tierDots(s.tier)}<span>${entry ? t('yoursTick') : t('pts', { n: TIERS[s.tier].pts })}</span></span>
    </span>
  </${tag}>`;
}

/* ---------- Map ---------- */
let map, mapReady = false, selected = null, userMarker = null;

function restyle(style) {
  style.layers = style.layers.filter(l => !/^boundary|^highway-shield|^road_shield/.test(l.id));
  for (const l of style.layers) {
    const p = l.paint = l.paint || {};
    const sl = l['source-layer'];
    if (l.type === 'background') p['background-color'] = C.cream;
    else if (sl === 'water' && l.type === 'fill') p['fill-color'] = C.sea;
    else if (sl === 'waterway' && l.type === 'line') p['line-color'] = C.river;
    else if ((l.id === 'park' || l.id === 'landcover_wood') && l.type === 'fill') { p['fill-color'] = C.g1; p['fill-opacity'] = 0.55; }
    else if (sl === 'landuse' && l.type === 'fill') { p['fill-color'] = '#ddd5c4'; }
    else if (sl === 'building' && l.type === 'fill') { p['fill-color'] = '#d9d0be'; p['fill-outline-color'] = '#cfc5b1'; }
    else if ((sl === 'transportation' || sl === 'aeroway') && l.type === 'line') p['line-color'] = /casing/.test(l.id) ? '#cfc5b1' : l.id === 'highway_path' ? '#cbbfa8' : C.paper;
    else if (l.type === 'symbol') {
      p['text-color'] = C.ink; p['text-halo-color'] = C.cream; p['text-halo-width'] = 1.3;
    }
  }
}

function geoTrails() {
  return { type: 'FeatureCollection', features: TRAILS.map(trail => ({
    type: 'Feature', properties: { id: trail.id, ref: trail.island === 'Porto Santo' ? 'PS ' + trail.ref : trail.ref, icon: trail.icon },
    geometry: { type: 'MultiLineString', coordinates: trail.lines } })) };
}
function geoStops() {
  const f = [];
  TRAILS.forEach(trail => everyStop(trail).forEach(s => {
    if (s.unlock === 'qr' && !storyLayout(trail)) return;
    f.push({ type: 'Feature', properties: { id: s.id, name: stopName(s) + (s.unlock === 'qr' ? ' (' + t('sv.estimate') + ')' : ''), got: got(s.id), trail: trail.id, place: isPlace(s) }, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } });
  }));
  return { type: 'FeatureCollection', features: f };
}

const PIN = { trail: '#a8e6a1', place: '#1e78ff' };
// Draws a teardrop pin (point down) on a canvas: 28x38 CSS px, drawn at 2x
function pinImage(fill, dot) {
  const W = 56, H = 76, r = 24, cx = W / 2, cy = r + 4;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const a = Math.acos(r / (H - 3 - cy));   // angle of the tangent points on the head circle, measured from straight down
  g.beginPath();
  g.moveTo(cx, H - 3);
  g.arc(cx, cy, r, Math.PI / 2 + a, Math.PI / 2 - a + 2 * Math.PI, false);
  g.closePath();
  g.fillStyle = fill; g.fill();
  g.lineWidth = 4; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.stroke();
  g.beginPath(); g.arc(cx, cy, 8, 0, 2 * Math.PI); g.fillStyle = dot; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = C.ink; g.stroke();
  return g.getImageData(0, 0, W, H);
}

async function initMap() {
  if (map) return;
  const fail = () => { $('#map-fallback').hidden = false; };
  if (!window.maplibregl) return fail();
  let style;
  try { style = await (await fetch('https://tiles.openfreemap.org/styles/positron')).json(); }
  catch { return fail(); }
  restyle(style);
  const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles (AWS)</a>' };
  style.sources.dem = dem;
  style.sources['dem-3d'] = { ...dem };
  delete style.sources['dem-3d'].attribution;
  const water = style.layers.findIndex(l => l['source-layer'] === 'water');
  style.layers.splice(water > 0 ? water : 1, 0, {
    id: 'relief', type: 'hillshade', source: 'dem',
    paint: { 'hillshade-shadow-color': C.ink, 'hillshade-highlight-color': C.paper, 'hillshade-accent-color': C.g3, 'hillshade-exaggeration': 0.38 },
  });
  try {
    map = new maplibregl.Map({
      container: 'map', style, bounds: BOUNDS.all, fitBoundsOptions: { padding: mapPadding() },
      attributionControl: { compact: true }, maxPitch: 70, dragRotate: true,
    });
  } catch { return fail(); }
  map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), 'bottom-right');
  map.on('error', e => { if (!mapReady && /webgl/i.test(String(e?.error?.message))) fail(); });
  map.on('load', () => {
    mapReady = true;
    localizeMapControls();
    map.addSource('trails', { type: 'geojson', data: geoTrails() });
    map.addSource('stops', { type: 'geojson', data: geoStops() });
    const w = (a, b, c) => ['interpolate', ['linear'], ['zoom'], 9, a, 13, b, 16, c];
    map.addLayer({ id: 'trail-halo', type: 'line', source: 'trails', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.cream, 'line-width': w(4, 8, 12) } });
    map.addLayer({ id: 'trail-sel', type: 'line', source: 'trails', filter: ['==', ['get', 'id'], ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-opacity': 0.25, 'line-width': w(12, 18, 26) } });
    map.addLayer({ id: 'trail-line', type: 'line', source: 'trails', filter: ['!', ['get', 'icon']], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': C.ink, 'line-width': w(1.8, 3.4, 5) } });
    map.addLayer({ id: 'trail-icon', type: 'line', source: 'trails', filter: ['get', 'icon'], paint: { 'line-color': C.ink, 'line-opacity': 0.7, 'line-width': w(1.6, 3, 4.5), 'line-dasharray': [1.6, 1.6] } });
    map.addLayer({ id: 'trail-hit', type: 'line', source: 'trails', paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 18 } });
    map.addLayer({ id: 'stop-zone', type: 'circle', source: 'stops', minzoom: 13, paint: {
      'circle-color': C.ink, 'circle-opacity': 0.08, 'circle-stroke-color': C.ink, 'circle-stroke-opacity': 0.25, 'circle-stroke-width': 1,
      // radius of RADIUS metres at Madeira's latitude
      'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 10, RADIUS * 1024 / 65826, 20, RADIUS * 1048576 / 65826] } });
    // Inverted teardrop pins: fluorescent green = trail stickers, blue = village/place stickers.
    // The centre dot is cream until the sticker is collected, then dark.
    for (const [kind, fill] of [['trail', PIN.trail], ['place', PIN.place]]) {
      for (const done of [false, true]) map.addImage(`pin-${kind}-${done ? 'got' : 'new'}`, pinImage(fill, done ? C.ink : C.cream), { pixelRatio: 2 });
    }
    map.addLayer({ id: 'stops', type: 'symbol', source: 'stops', minzoom: 9.5, layout: {
      'icon-image': ['concat', 'pin-', ['case', ['get', 'place'], 'place', 'trail'], '-', ['case', ['get', 'got'], 'got', 'new']],
      'icon-anchor': 'bottom',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 9.5, 0.5, 12, 0.75, 15, 1],
      'icon-allow-overlap': true, 'icon-ignore-placement': true } });
    map.addLayer({ id: 'trail-labels', type: 'symbol', source: 'trails', minzoom: 11, layout: {
      'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'symbol-spacing': 320 },
      paint: { 'text-color': C.ink, 'text-halo-color': C.cream, 'text-halo-width': 2.2 } });
    map.addLayer({ id: 'stop-labels', type: 'symbol', source: 'stops', minzoom: 12.5, layout: {
      'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 },
      paint: { 'text-color': C.ink, 'text-halo-color': C.cream, 'text-halo-width': 1.8 } });

    map.on('click', e => {
      const box = [[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]];
      const st = map.queryRenderedFeatures(box, { layers: ['stops'] });
      if (st.length) { openCromo(st[0].properties.id); return; }
      const tr = map.queryRenderedFeatures(box, { layers: ['trail-hit'] });
      if (tr.length) selectTrail(tr[0].properties.id, { fit: true });
    });
    for (const l of ['stops', 'trail-hit']) {
      map.on('mouseenter', l, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', l, () => { map.getCanvas().style.cursor = ''; });
    }
    if (pendingTrail) { selectTrail(pendingTrail, { fit: true }); pendingTrail = null; }
  });
}
let pendingTrail = null;
function mapPadding() {
  const wide = innerWidth > 900;
  return wide ? { top: 40, bottom: 80, left: 400, right: 40 } : { top: 150, bottom: 70, left: 20, right: 20 };
}
// MapLibre writes its own button labels in English: these follow the app language
function localizeMapControls() {
  const set = (sel, key) => $$(sel).forEach(b => { b.title = t(key); b.setAttribute('aria-label', t(key)); });
  set('.maplibregl-ctrl-zoom-in', 'ctrl.zoomIn');
  set('.maplibregl-ctrl-zoom-out', 'ctrl.zoomOut');
  set('.maplibregl-ctrl-compass', 'ctrl.compass');
  set('.maplibregl-ctrl-attrib-button', 'ctrl.attrib');
}
function refreshMapData() {
  if (!mapReady) return;
  map.getSource('stops').setData(geoStops());
}
function trailBounds(trail) {
  const pts = trail.lines.flat();
  return [[Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))], [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]];
}
function selectTrail(id, { fit = false } = {}) {
  const trail = trailById(id);
  if (!trail) return;
  if (!mapReady) { pendingTrail = id; return; }
  selected = id;
  map.setFilter('trail-sel', ['==', ['get', 'id'], id]);
  renderPanel(trail);
  if (fit) {
    const wide = innerWidth > 900;
    map.fitBounds(trailBounds(trail), { padding: wide ? { top: 60, bottom: 60, left: 420, right: 440 } : { top: 140, bottom: innerHeight * 0.5, left: 30, right: 30 }, maxZoom: 15, duration: 900 });
  }
}
function closePanel() {
  $('#trail-panel').hidden = true; selected = null;
  if (mapReady) map.setFilter('trail-sel', ['==', ['get', 'id'], '']);
}
function renderPanel(trail) {
  const p = $('#trail-panel');
  const stops = allStops(trail);
  p.innerHTML = `
    <button class="panel-close" type="button" data-close-panel aria-label="${esc(t('close'))}">×</button>
    <div style="display:flex;gap:12px;align-items:center">${badge(trail)}${tierDots(bestTier(trail))}</div>
    <h2>${esc(trail.name)}</h2>
    <p class="meta">${esc(trail.island)} · ${fmtKm(trail.km)} · ${t('stickers', { n: stops.length })} · ${t('yours', { n: gotCount(trail) })}</p>
    ${trail.icon ? restNotice() : ''}
    <ul class="panel-stops">${[...stops].sort((a, b) => a.km - b.km).map(s => `<li><span class="dot ${got(s.id) ? 'on' : ''}"></span>${esc(stopName(s))}<small>${t('km', { n: fmtNum(s.km) })}</small></li>`).join('')}</ul>
    <div class="panel-actions"><a class="btn btn-sm" href="#/trail/${trail.id}">${t('panel.open')}</a><a class="btn btn-ghost btn-sm" href="${mapsLink(trail.stops[0])}" target="_blank" rel="noopener">${t('directionsStart')}</a></div>`;
  p.hidden = false;
}
function restNotice() {
  return `<div class="notice"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(t('rest.notice', REST))}</span></div>`;
}

/* ---------- Views ---------- */
const views = ['map', 'trails', 'trail', 'places', 'album', 'how', 'social', 'points'];
let filter = 'recommended', query = '';
const hashParts = () => location.hash.replace(/^#\/?/, '').split('/');

function route() {
  const [name = 'map', arg] = hashParts();
  if (OLD_ROUTES[name]) { location.replace('#/' + OLD_ROUTES[name] + (arg ? '/' + arg : '')); return; }
  const view = views.includes(name) ? name : 'map';
  views.forEach(v => { $('#view-' + v).hidden = v !== view; });
  $('#site-footer').hidden = view === 'map';
  const cur = view === 'trail' ? 'trails' : view;
  $$('[data-nav]').forEach(a => (a.dataset.nav === cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('dialog[open]').forEach(d => d.close());
  if (view === 'map') {
    if (arg) pendingTrail = arg;
    initMap().then(() => {
      if (!map) return;
      map.resize();
      if (mapReady && pendingTrail) { selectTrail(pendingTrail, { fit: true }); pendingTrail = null; }
    });
  } else {
    window.scrollTo(0, 0);
    if (view === 'trails') renderTrails();
    if (view === 'trail') renderTrail(arg);
    if (view === 'places') renderPlaces();
    if (view === 'album') renderAlbum();
    if (view === 'how') renderHow();
    if (view === 'social' && typeof renderSocial === 'function') renderSocial();   // community.js
    if (view === 'points' && typeof renderPoints === 'function') renderPoints();
  }
}

function renderMapStats() {
  const ps = TRAILS.filter(x => x.island === 'Porto Santo').length;
  $('#map-stats').innerHTML = `<div><b>${TRAILS.length}</b><span>${t('stats.trails')}</span></div><div><b>${TOTAL}</b><span>${t('stats.stickers')}</span></div><div><b>${ps}</b><span>${t('stats.ps')}</span></div>`;
}

function renderTrails() {
  const order = x => (x.icon ? 2 : x.island === 'Porto Santo' ? 1 : 0);
  const recommended = new Set(['larano', 'pr-22', 'ps-pr-1', 'ps-pr-2', 'ps-pr-3', 'pr-15']);
  const q = query.trim().toLowerCase();
  const list = TRAILS.filter(x => {
    if (filter === 'recommended' && !recommended.has(x.id)) return false;
    if (filter === 'ps' && x.island !== 'Porto Santo') return false;
    if (filter === 'mine' && !gotCount(x)) return false;
    if (q && !(x.ref + ' ' + x.name + ' ' + (x.id === 'larano' ? 'Porto da Cruz Machico ' : '') + allStops(x).map(stopName).join(' ')).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => order(a) - order(b));
  const cards = list.map(trailCard).join('');
  const f = id => `<button type="button" data-filter="${id}" aria-pressed="${filter === id}">${t('filter.' + id)}</button>`;
  $('#view-trails').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('trails.eyebrow')}</span><h1>${t('trails.title')}</h1>
      <p class="lead">${t('trails.lead')}</p></div>
    <div class="filters" role="group" aria-label="${esc(t('filter.group'))}">
      ${f('all')}${f('recommended')}${f('ps')}${f('mine')}
      <label class="search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m11 11 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr-only">${t('search')}</span><input id="q" type="search" placeholder="${esc(t('search.placeholder'))}" value="${esc(query)}"></label>
    </div>
    <div class="trail-grid">${cards || `<p class="empty-state">${t('trails.empty')}</p>`}</div></div>`;
  const input = $('#q');
  input.addEventListener('input', () => { query = input.value; const pos = input.selectionStart; renderTrails(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); });
}
const photoOf = (trail) => (window.PHOTOS || {})[trail.id] || null;
function photoImg(trail, photo) {
  return `<img class="trail-photo" src="${esc(photo.file)}" alt="${esc(t('photo.alt', { name: trail.name }))}" loading="lazy" decoding="async" onerror="this.remove()">`;
}
function photoCredit(photo) {
  const label = esc(t(photo.area ? 'photo.creditArea' : 'photo.credit', { author: photo.author, license: photo.license }));
  return `<a class="photo-credit" href="${esc(photo.source)}" target="_blank" rel="noopener">${label}</a>`;
}
function trailCard(trail) {
  const stops = allStops(trail), n = gotCount(trail);
  return `<a class="trail-card" href="#/trail/${trail.id}">
    <span class="trail-card-art">${sketchSVG(trail, { w: 320, h: 128, pad: 20, numbers: false, bg: trail.island === 'Porto Santo' ? C.g3 : trail.icon ? C.paper : C.g2 })}${photoOf(trail) ? photoImg(trail, photoOf(trail)) : ''}${badge(trail)}</span>
    <span class="trail-card-body">
      <h3>${esc(trail.name)}</h3>
      <span class="meta">${esc(trail.island)} · ${fmtKm(trail.km)}${trail.unclassified ? t('trail.approx') : ''} · ${t('stickers', { n: stops.length })}</span>
      ${trail.unclassified ? `<span class="meta">${t('trails.unclassified')} · ${t('larano.section')}</span><span class="meta">${t('larano.warningShort')}</span>` : ''}
      ${tierDots(bestTier(trail))}
      <span class="trail-card-foot"><span class="bar"><span style="width:${(n / stops.length) * 100}%"></span></span>${n}/${stops.length}${complete(trail) ? ' · ' + t('embroideredShort') : ''}</span>
    </span></a>`;
}

function alternatives(trail, n = 3) {
  const a = [trail.stops[0].lon, trail.stops[0].lat];
  return TRAILS.filter(x => x.id !== trail.id && !x.icon && x.island === trail.island)
    .map(x => ({ x, d: dist(a, [x.stops[0].lon, x.stops[0].lat]) }))
    .sort((p, q) => p.d - q.d).slice(0, n);
}

/* ---------- Story section of the trail detail ---------- */
function storyHTML(trail) {
  const st = trail.storyInfo, ch = trail.story;
  const p = (o, extra = '') => o ? `<p ${extra}>${esc(EN(o))}</p>` : '';
  const list = (arr, fn) => arr?.length ? `<ul>${arr.map(fn).join('')}</ul>` : '';
  const card = (title, body) => `<div class="info-card story-card"><h3>${title}</h3>${body}</div>`;
  const chapter = s => {
    const c = s.info, u = c.unlock || {}, owned = got(s.id);
    const how = u.type === 'qr'
      ? t('sv.unlockQr')
      : t('sv.unlockGps', { r: s.radius }) + (s.pts.length > 1 ? ' ' + t('sv.nearest') : '');
    const pts = s.pts.map(x => `<li><span>${esc(EN(x.label))}</span><small>${t(x.status === 'confirmed' ? 'sv.confirmed' : 'sv.estimate')}</small></li>`).join('');
    return `<div class="info-card story-card">
      <span class="eyebrow">${t('sv.chapter', { n: c.n })}${c.offTrail ? ' · ' + t('sv.offTrail') : ''}</span>
      <h3>${esc(EN(c.title))}</h3>
      ${p(c.place, 'class="muted" style="margin-top:0"')}
      ${p(c.story)}
      ${c.quote ? `<blockquote class="story-quote">${esc(EN(c.quote))}</blockquote>` : ''}
      ${c.notice ? `<div class="notice">${esc(EN(c.notice))}</div>` : ''}
      ${c.source ? `<p class="muted" style="font-size:13px">${t('sv.source')}: ${esc(EN(c.source))}</p>` : ''}
      <p><b>${t('sv.unlock')}</b> ${esc(how)}</p>
      <ul>${pts}</ul>
      ${c.filter ? `<p class="muted" style="font-size:13px">${t('sv.filter')}: ${esc(EN(c.filter))}</p>` : ''}
      <p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:0"><b>${owned ? t('yoursTick') : t('sv.goThere')}</b>
        <button class="btn btn-ghost btn-sm" type="button" data-cromo="${s.id}">${t('sv.open')}</button></p>
    </div>`;
  };
  return `<section class="section story-section">
    <div class="info-card story-card"><span class="eyebrow">${t('story.eyebrow')} · ${esc(EN(st.character))}</span>
      <h2>${esc(EN(st.title))}</h2>${p(st.summary)}${p(st.intro)}${p(st.connection)}${p(st.evidence, 'class="muted" style="font-size:13px"')}</div>
    <div class="story-grid">
      ${st.facts?.length ? card(t('sv.facts'), list(trail.id === 'pr-15' ? [...st.facts, { value: { en: 'Accessibility', pt: 'Acessibilidade' }, label: { en: 'Not wheelchair accessible; the trail descends about 400 m.', pt: 'N\u00e3o acess\u00edvel a cadeiras de rodas; o percurso desce cerca de 400 m.' } }] : st.facts, f => `<li><b>${esc(EN(f.value))}</b><span>${esc(EN(f.label))}</span></li>`) + (trail.id === 'pr-22' ? `<p class="muted" style="font-size:13px"><a href="https://yowjourney.com/places/chao-dos-louros-trail-pr22" target="_blank" rel="noopener">${esc(EN({ en: 'Accessibility source', pt: 'Fonte sobre acessibilidade' }))}</a></p>` : '')) : ''}
      ${!storyLayout(trail) && st.whyAlternative ? card(t('sv.why'), p(st.whyAlternative)) : ''}
      ${st.safety?.length ? card(t('sv.safety'), list(st.safety, x => `<li><span>${esc(EN(x))}</span></li>`)) : ''}
      ${!storyLayout(trail) && st.sources?.length ? card(t('sv.sources'), list(st.sources, x => `<li><span>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(EN(x.label))}</a>` : esc(EN(x.label))}</span></li>`)) : ''}
    </div>
    ${!storyLayout(trail) ? p(st.pointsNote, 'class="muted" style="font-size:13px"') : ''}
    ${!storyLayout(trail) ? `<h2 style="margin:26px 0 14px">${t('sv.chapters')}</h2><div class="story-cromos story-stickers">${ch.map(s => cromoHTML(s, trail)).join('')}</div><div class="story-grid">${ch.map(chapter).join('')}</div>` : ''}
  </section>`;
}

let trailDetailMap;
function initTrailDetailMap(trail) {
  if (!window.maplibregl) return;
  try {
    const detailMap = new maplibregl.Map({ container: 'trail-detail-map', attributionControl: true, style: { version: 8, sources: { streets: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' } }, layers: [{ id: 'streets', type: 'raster', source: 'streets' }] } });
    trailDetailMap = detailMap;
    detailMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    const start = trail.stops[0];
    const startMarker = new maplibregl.Marker({ color: '#f2c230' }).setLngLat([start.lon, start.lat]).setPopup(new maplibregl.Popup({ offset: 25 }).setText(stopName(start))).addTo(detailMap);
    startMarker.getElement().setAttribute('aria-label', stopName(start));
    detailMap.on('load', () => {
      detailMap.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'MultiLineString', coordinates: trail.lines } } });
      detailMap.addLayer({ id: 'route-outline', type: 'line', source: 'route', paint: { 'line-color': '#fff', 'line-width': 7 } });
      detailMap.addLayer({ id: 'route-line', type: 'line', source: 'route', paint: { 'line-color': '#164e3e', 'line-width': 4 } });
      detailMap.addSource('sticker-points', { type: 'geojson', data: { type: 'FeatureCollection', features: allStops(trail).filter(s => !s.info?.offTrail && !s.info?.outsideMappedSection).map(s => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } })) } });
      detailMap.addLayer({ id: 'sticker-points', type: 'circle', source: 'sticker-points', paint: { 'circle-radius': 7, 'circle-color': '#fff', 'circle-stroke-color': '#164e3e', 'circle-stroke-width': 3 } });
      detailMap.fitBounds(trailBounds(trail), { padding: 45, maxZoom: 15, duration: 0 });
    });
  } catch { /* Keep the route sketch as a fallback. */ }
}

function renderTrail(id) {
  if (trailDetailMap) { trailDetailMap.remove(); trailDetailMap = null; }
  const trail = trailById(id);
  const el = $('#view-trail');
  if (!trail) { el.innerHTML = `<div class="wrap page-head"><h1>${t('trail.notFound')}</h1><p><a href="#/trails">${t('trail.back')}</a></p></div>`; return; }
  const stops = allStops(trail), n = gotCount(trail), done = complete(trail);
  const head = trail.stops[0], last = trail.stops[trail.stops.length - 1];
  const fromTo = trail.stops.length > 1 ? t('trail.fromTo', { a: esc(stopName(head)), b: esc(stopName(last)) }) : t('trail.loop', { a: esc(stopName(head)) });
  const regular = storyLayout(trail) ? [] : trail.stops, story = storyLayout(trail) ? allStops(trail) : (trail.story || []), places = placesOf(trail);
  el.innerHTML = `
  <div class="album-hero"><div class="wrap">
    <div class="crumbs"><a href="#/trails">${t('trail.crumbs')}</a> / ${esc(trail.island)} / ${esc(trail.ref)}</div>
    <div class="album-hero-grid">
      <div class="album-cover">
        <div class="album-cover-head">${badge(trail)}<div><span class="eyebrow">${t(trail.island === 'Porto Santo' ? 'trail.eyebrowPS' : 'trail.eyebrow')}</span><h1>${esc(trail.name)}</h1></div></div>
        ${storyLayout(trail) ? `<div class="trail-quick-facts"><div><span>${t('quick.distance')}</span><strong>${fmtKm(trail.km)}</strong></div><div><span>${trail.id === 'larano' ? esc(EN({ en: 'Duration (full walk)', pt: 'Duração (percurso completo)' })) : t('quick.duration')}</span><strong>${trail.id === 'larano' ? '4 h' : trail.id === 'pr-22' ? '45 min' : '1 h 30 min'}</strong></div><div><span>${t('quick.difficulty')}</span><strong>${t(trail.id === 'pr-22' ? 'quick.easy' : 'quick.moderate')}</strong></div></div><a class="quick-source" href="${esc(trail.web)}" target="_blank" rel="noopener">${t('quick.source')}</a>` : ''}
        <p class="meta">${fromTo} · ${fmtKm(trail.km)}${trail.kmSource === 'computed' ? t('trail.approx') : ''} · ${t('stickers', { n: stops.length })}</p>
        ${trail.unclassified ? `<p class="meta">${t('trails.unclassified')} · ${t('larano.section')}</p><div class="notice"><span>${t('larano.warningShort')} <a href="https://cm-machico.pt/municipal/machico-informa/noticias/detalhe/11889-vereda-do-larano-atualmente-condicionada-devido-a-ocorrencia-de-varias-derrocadas-ao-longo-do-percurso" target="_blank" rel="noopener">${t('larano.warningLink')}</a></span></div>` : ''}
        <div class="progress-row"><span class="bar"><span style="width:${(n / stops.length) * 100}%"></span></span>${t('trail.progress', { n, m: stops.length })}</div>
        ${trail.icon ? restNotice() : `<div class="notice">${tierDots(bestTier(trail))}<span>${esc(t('tierDesc.' + bestTier(trail)))}</span></div>`}
        ${trail.accessNo ? `<div class="notice">${t('trail.closed')}</div>` : ''}
        <div class="album-actions">
          ${storyLayout(trail) ? `<a class="btn" href="${mapsLink(head)}" target="_blank" rel="noopener">${t('directionsStart')}</a>` : ''}
          <button class="btn ${storyLayout(trail) ? 'btn-ghost' : ''}" type="button" data-action="collect">${t('collect')}</button>
          <a class="btn btn-ghost" href="#/map/${trail.id}">${t('onMap')}</a>
        </div>
      </div>
      ${storyLayout(trail) ? `<div class="sketch route-sketch">${sketchSVG(trail, { w: 520, h: 360 })}<div id="trail-detail-map" class="trail-detail-map" aria-label="${esc(t('map.section'))}"></div><a class="sketch-caption" href="#/map/${trail.id}">${t('onMap')}</a></div>` : photoOf(trail)
        ? `<div class="sketch has-photo">${sketchSVG(trail, { w: 520, h: 360 })}${photoImg(trail, photoOf(trail))}<span class="sketch-mini" aria-hidden="true">${sketchSVG(trail, { w: 150, h: 104, pad: 12, numbers: false })}</span>${photoCredit(photoOf(trail))}</div>`
        : `<div class="sketch">${sketchSVG(trail, { w: 520, h: 360 })}<span class="sketch-caption">${t('trail.sketch')}</span></div>`}
    </div>
  </div></div>

  <div class="wrap">
    ${storyLayout(trail) ? `<section class="section pr15-sticker-section"><div class="section-title"><h2>${t('sv.chapters')}</h2></div><div class="story-cromos pr15-stickers">${story.map(s => cromoHTML(s, trail)).join('')}</div>${places.length ? `<div class="notice"><span>${t('places.onTrail', { n: places.length })} <a href="#/places">${t('places.open')}</a></span></div>` : ''}</section>` : ''}
    ${regular.length ? `<section class="section">
      <div class="section-title"><div><span class="eyebrow">${t('trail.stickersEyebrow')}</span><h2>${t('trail.stickersTitle', { n: regular.length })}</h2></div>
        <p class="muted" style="margin:0;max-width:44ch">${t('trail.rule', { r: RADIUS })}</p></div>
      <div class="cromo-grid">${regular.map(s => cromoHTML(s, trail)).join('')}</div>
    </section>` : ''}

    ${story.length && trail.storyInfo ? storyHTML(trail) : story.length ? `<section class="section"><div class="story">
      <div class="story-copy"><span class="eyebrow">${t('story.eyebrow')}</span><h2>${t('story.title')}</h2>
        <p>${t('story.text')}</p>
        <p class="muted" style="font-size:13px">${t('story.note')}</p></div>
      <div class="story-cromos">${story.map(s => cromoHTML(s, trail)).join('')}</div></div></section>` : ''}

    ${!storyLayout(trail) ? `<section class="section"><div class="reward">
      <div class="reward-card ${done ? 'unlocked' : 'locked'}">${bordadoSVG()}</div>
      <div><span class="eyebrow">${t('reward.eyebrow')}</span><h3>${t(done ? 'reward.done' : 'reward.todo')}</h3>
        <p>${done ? t('reward.doneText', { date: esc(fmtDate(album.bonus[trail.id] || Date.now())), b: BONUS }) : t('reward.todoText', { n: stops.length, b: BONUS })}</p></div>
    </div></section>` : ''}

    <section class="section"><div class="info-grid">
      <div class="info-card"><h3>${t('info.before')}</h3><ul>
        ${trail.unclassified ? `<li><span>${t('larano.warning')} <a href="https://cm-machico.pt/municipal/machico-informa/noticias/detalhe/11889-vereda-do-larano-atualmente-condicionada-devido-a-ocorrencia-de-varias-derrocadas-ao-longo-do-percurso" target="_blank" rel="noopener">${t('larano.warningLink')}</a></span></li><li><span>${t('larano.routeInfo')}</span></li>` : ''}
        ${trail.fee ? `<li><span>${t('info.fee')}</span>${trail.tickets ? `<a href="${esc(trail.tickets)}" target="_blank" rel="noopener">${t('info.pay')}</a>` : ''}</li>` : ''}
        <li><span>${t(trail.unclassified ? 'larano.check' : 'info.check')}</span></li>
        ${trail.web ? `<li><a href="${esc(trail.web)}" target="_blank" rel="noopener">${t('info.sheet')}</a></li>` : ''}
        <li><a href="${mapsLink(head)}" target="_blank" rel="noopener">${t('directionsStart')}</a><small>${esc(stopName(head))}</small></li>
        ${trail.wheelchair ? `<li><span>${t('info.wheelchair')}</span></li>` : ''}
      </ul></div>
      <div class="info-card"><h3>${t('info.spend')}</h3>
        ${trail.biz.length ? `<ul>${trail.biz.map(b => `<li>${esc(b.name)}<small>${esc(t('biz.' + b.kind))} · ${fmtM(b.m)}</small></li>`).join('')}</ul>
        <p class="muted" style="font-size:12px;margin:10px 0 0">${t('info.bizNote')}</p>`
        : `<p>${t('info.noBiz')}</p>`}
      </div>
      <div class="info-card"><h3>${t(trail.icon ? 'info.full' : 'info.near')}</h3><ul>
        ${alternatives(trail).map(({ x, d }) => `<li><a href="#/trail/${x.id}">${esc(x.ref)} · ${esc(x.name)}</a><small>${t('away', { d: fmtM(d) })}</small></li>`).join('') || `<li>${t('info.noNear')}</li>`}
      </ul></div>
    </div></section>
  </div>`;
  if (storyLayout(trail)) initTrailDetailMap(trail);
}

/* ---------- Places: off-trail sites worth a visit, each with its own sticker ---------- */
function renderPlaces() {
  const items = TRAILS.flatMap(trail => placesOf(trail).map(s => ({ s, trail })));
  const card = ({ s, trail }) => {
    const c = s.info, owned = got(s.id);
    const start = trail.stops[0];
    const near = start ? fmtM(dist([s.lon, s.lat], [start.lon, start.lat])) : '';
    const spots = s.pts.map(x => `<li><span>${esc(EN(x.label))}</span><a href="${mapsLink(x)}" target="_blank" rel="noopener">${t('places.directions')}</a></li>`).join('');
    return `<article class="place">
      <div class="place-sticker">${cromoHTML(s, trail)}</div>
      <div class="info-card place-card">
        <span class="eyebrow">${t('places.near', { ref: esc(trail.ref), name: esc(EN(trail.storyInfo.title)) })}${near ? ' · ' + t('places.away', { d: near }) : ''}</span>
        <h3>${esc(EN(c.title))}</h3>
        ${c.place ? `<p class="muted" style="margin-top:0">${esc(EN(c.place))}</p>` : ''}
        <p>${esc(EN(c.story))}</p>
        ${c.notice ? `<div class="notice">${esc(EN(c.notice))}</div>` : ''}
        ${c.source ? `<p class="muted" style="font-size:13px">${t('sv.source')}: ${esc(EN(c.source))}</p>` : ''}
        <ul>${spots}</ul>
        <p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:0"><b>${owned ? t('yoursTick') : t('sv.unlockGps', { r: s.radius })}</b>
          <a class="btn btn-ghost btn-sm" href="#/trail/${trail.id}">${t('places.seeTrail')}</a></p>
      </div>
    </article>`;
  };
  $('#view-places').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('places.eyebrow')}</span><h1>${t('places.title')}</h1>
      <p class="lead">${t('places.lead')}</p></div>
    <section class="section" style="padding-top:0">${items.length ? items.map(card).join('') : `<p>${t('places.empty')}</p>`}</section>
  </div>`;
}

function renderAlbum() {
  const ids = Object.keys(album.stops).filter(id => STOPS.has(id));
  const secret = ids.filter(id => STOPS.get(id).s.tier === 'secret').length;
  const groups = TRAILS.filter(x => everyStop(x).some(s => got(s.id)) || (x.id === 'pr-22' && x.stops.some(s => got(s.id))));
  const recs = TRAILS.filter(x => !x.icon && x.island === 'Madeira').slice(0, 3);
  const goal = 500, pts = points();
  $('#view-album').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('album.eyebrow')}</span><h1>${t('album.title')}</h1>
      <p class="lead">${t('album.lead')}</p></div>
    <div class="me-stats">
      <div><b>${ids.length}<small style="font-size:16px"> / ${TOTAL}</small></b><span>${t('album.stickers')}</span></div>
      <div><b>${pts}</b><span>${t('album.points')}</span></div>
      <div><b>${Object.keys(album.bonus).length}</b><span>${t('album.completed')}</span></div>
      <div><b>${secret}</b><span>${t('album.secret')}</span></div>
    </div>
    <div class="info-card goal" style="margin-bottom:30px"><span class="eyebrow">${t('goal.eyebrow')}</span>
      <h3 style="margin-top:6px">${t('goal.title')}</h3>
      <p style="margin:0">${t('goal.text')}</p>
      <div class="bar"><span style="width:${Math.min(100, (pts / goal) * 100)}%"></span></div>
      <small>${t('goal.small', { score: `<b>${pts} / ${goal}</b>` })}</small></div>
    ${groups.length ? groups.map(trail => `<div class="me-group"><h3>${badge(trail)} ${esc(trail.name)} <a href="#/trail/${trail.id}">${t('album.see', { n: gotCount(trail), m: allStops(trail).length })}</a></h3>
      <div class="cromo-grid">${[...everyStop(trail), ...(trail.id === 'pr-22' ? trail.stops : [])].filter(s => got(s.id)).map(s => cromoHTML(s, trail)).join('')}</div></div>`).join('')
      : `<div class="empty-state"><h2 style="font-size:26px;margin-bottom:8px">${t('album.empty')}</h2>
        <p>${t('album.start', { links: recs.map(x => `<a href="#/trail/${x.id}">${esc(x.ref)} ${esc(x.name)}</a>`).join(' · ') })}</p>
        <p class="muted">${t('album.try')}</p></div>`}
    ${ids.length ? `<p style="margin:10px 0 40px"><button class="btn btn-ghost btn-sm" type="button" data-action="reset">${t('album.reset')}</button></p>` : '<div style="height:40px"></div>'}
  </div>`;
}

function renderHow() {
  const rows = Object.entries(TIERS).map(([k, v]) => `<tr><td>${tierDots(k)}</td><td>${t('pts', { n: v.pts })}</td><td>${esc(t('tierDesc.' + k))}</td></tr>`).join('');
  $('#view-how').innerHTML = `
  <div class="wrap page-head"><span class="eyebrow">${t('how.eyebrow')}</span><h1>${t('how.title')}</h1>
    <p class="lead">${t('how.lead')}</p></div>
  <div class="how-band"><div class="wrap steps">
    <div class="step"><span class="num">01</span><h3>${t('how.s1.title')}</h3><p>${t('how.s1.text', { r: RADIUS })}</p></div>
    <div class="step"><span class="num">02</span><h3>${t('how.s2.title')}</h3><p>${t('how.s2.text')}</p></div>
    <div class="step"><span class="num">03</span><h3>${t('how.s3.title')}</h3><p>${t('how.s3.text')}</p></div>
  </div></div>
  <div class="wrap section"><div class="rules">
    <div class="info-card"><h3>${t('how.rarity')}</h3><table class="rule-table"><thead><tr><th>${t('how.thRarity')}</th><th>${t('how.thWorth')}</th><th>${t('how.thWhere')}</th></tr></thead><tbody>${rows}
      <tr><td><b>${t('embroideredShort')}</b></td><td>+${t('pts', { n: BONUS })}</td><td>${t('how.embroideredRow')}</td></tr></tbody></table></div>
    <div class="info-card"><h3>${t('how.rules')}</h3><ul>
      <li>${t('how.rule1', REST)}</li>
      <li>${t('how.rule2')}</li>
      <li>${t('how.rule3')}</li>
      <li>${t('how.rule4')}</li>
    </ul></div>
    <div class="info-card"><h3>${t('how.data')}</h3><ul>
      <li>${t('how.data1')}</li>
      <li>${t('how.data2')}</li>
      <li>${t('how.data3')}</li>
    </ul></div>
    <div class="info-card"><h3>${t('how.demo')}</h3><ul class="demo-list" style="list-style:disc">
      <li>${t('how.demo1', { n: TRAILS.length })}</li>
      <li>${t('how.demo2')}</li>
      <li>${t('how.demo3')}</li>
      <li>${t('how.demo4')}</li>
    </ul></div>
  </div></div>`;
}

/* ---------- Sticker sheet ---------- */
function openCromo(id) {
  const e = STOPS.get(id);
  if (!e) return;
  const { s, trail } = e;
  const entry = album.stops[id];
  const resting = resting_(s);
  $('#dlg-cromo-body').innerHTML = `
    <div class="dialog-head"><div><span class="eyebrow">${esc(trail.ref)} · ${esc(trail.name)}</span><h2 id="dlg-cromo-title">${esc(stopName(s))}</h2></div>
      <button class="dialog-close" type="button" data-close aria-label="${esc(t('close'))}">×</button></div>
    <div class="cromo-detail">${cromoHTML(s, trail, { tag: 'div' })}
      <div>
        ${s.info?.place ? `<p class="muted" style="margin-top:0">${esc(EN(s.info.place))}</p>` : ''}
        ${s.info ? `<p>${esc(EN(s.info.story))}</p>` : ''}
        ${s.info?.quote ? `<blockquote class="story-quote">${esc(EN(s.info.quote))}</blockquote>` : ''}
        ${s.info ? `<p><b>${t('sv.unlock')}</b> ${esc(s.unlock === 'qr' ? t('sv.unlockQr') : t('sv.unlockGps', { r: s.radius }) + (s.pts.length > 1 ? ' ' + t('sv.nearest') : ''))}</p><ul>${s.pts.map(x => `<li>${esc(EN(x.label))} <small>${t(x.status === 'confirmed' ? 'sv.confirmed' : 'sv.estimate')}</small></li>`).join('')}</ul>` : ''}
        ${s.info?.filter ? `<p>${esc(EN(s.info.filter))}</p>` : ''}
        <ul class="facts">
          <li>${t('f.type')} <b>${esc(kindLabel(s.kind))}</b></li>
          ${s.km != null ? `<li>${t('f.point')} <b>${t('km', { n: fmtNum(s.km) })}</b></li>` : ''}
          <li>${t('f.rarity')} <b>${tierLabel(s.tier)} · ${t('pts', { n: TIERS[s.tier].pts })}</b></li>
          <li>${t('f.status')} <b>${entry ? esc(t('f.collected', { date: fmtDate(entry.t) })) + (entry.demo ? t('f.demo') : '') : t('f.todo')}</b></li>
          ${s.ele ? `<li>${t('f.altitude')} <b>${esc(s.ele)} m</b></li>` : ''}
        </ul>
        ${s.info?.notice ? `<p class="muted" style="font-size:13px">${esc(EN(s.info.notice))}</p>` : ''}
        ${!entry && resting ? restNotice() : ''}
      </div>
    </div>
    <div class="dialog-actions">
      ${entry ? `<button class="btn" type="button" data-download="${id}">${t('a.download')}</button>
                 <button class="btn btn-ghost" type="button" data-retake="${id}">${t('a.retake')}</button>`
        : s.unlock === 'qr'
          ? `<button class="btn" type="button" data-demo="${id}">${t('a.qr')}</button>`
          : `<button class="btn" type="button" data-here="${id}">${t('a.here')}</button>
             <button class="btn btn-ghost" type="button" data-demo="${id}">${t('a.demo')}</button>`}
      <a class="btn btn-ghost" href="${mapsLink(s)}" target="_blank" rel="noopener">${t('directions')}</a>
      <a class="btn btn-ghost" href="#/trail/${trail.id}" data-close>${t('seeAlbum')}</a>
    </div>`;
  const d = $('#dlg-cromo');
  if (!d.open) d.showModal();
}

/* ---------- Collecting a sticker ---------- */
let stream = null, facing = 'environment', photo = null, pending = null;
const collectBody = () => $('#dlg-collect-body');
function isRestTime(h = madeiraHour()) { return h >= REST.from && h < REST.to; }
const resting_ = s => s.tier === 'busy' && isRestTime();
function openCollect(html) {
  collectBody().innerHTML = html;
  const d = $('#dlg-collect');
  if ($('#dlg-cromo').open) $('#dlg-cromo').close();
  if (!d.open) d.showModal();
}
const head = title => `<div class="dialog-head"><div><span class="eyebrow">${t('collect')}</span><h2 id="dlg-collect-title">${title}</h2></div><button class="dialog-close" type="button" data-close aria-label="${esc(t('close'))}">×</button></div>`;

function locate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error(t('geo.none')));
    navigator.geolocation.getCurrentPosition(
      p => res({ lon: p.coords.longitude, lat: p.coords.latitude, acc: p.coords.accuracy }),
      e => rej(new Error(e.code === e.PERMISSION_DENIED ? t('geo.denied') : t('geo.fail'))),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  });
}
function demoBox() {
  const opts = TRAILS.map(trail => `<optgroup label="${esc(trail.ref)} · ${esc(trail.name)}">${everyStop(trail).filter(s => !got(s.id)).map(s => `<option value="${s.id}">${esc(stopName(s))} (${tierLabel(s.tier)})</option>`).join('')}</optgroup>`).join('');
  return `<div class="demo-box"><b>${t('demo.title')}</b><p>${t('demo.text')}</p>
    <label class="sr-only" for="demo-stop">${t('demo.label')}</label><select id="demo-stop">${opts}</select>
    <button class="btn btn-sm" type="button" data-demo-select>${t('demo.btn')}</button></div>`;
}

async function startCollect(onlyId) {
  pending = null;
  openCollect(head(t('find.title')) + `<p class="status">${t('find.text')}</p>` + demoBox());
  let pos;
  try { pos = await locate(); }
  catch (err) { openCollect(head(t('find.unknown')) + `<p class="status">${esc(err.message)}</p>` + demoBox()); return; }
  const here = [pos.lon, pos.lat];
  const slack = Math.min(pos.acc, 50);
  const ranked = [...STOPS.values()].filter(({ s }) => s.unlock !== 'qr' && (!onlyId || s.id === onlyId))
    .map(e => ({ ...e, d: Math.min(...(e.s.pts || [e.s]).map(p => dist(here, [p.lon, p.lat]))) })).sort((a, b) => a.d - b.d);
  const near = ranked.filter(e => e.d <= (e.s.radius || RADIUS) + slack);
  if (!near.length) {
    const n = ranked[0];
    openCollect(head(t(onlyId ? 'find.notThere' : 'find.none')) +
      `<p>${n ? t(onlyId ? 'find.this' : 'find.nearest', { name: esc(stopName(n.s)), ref: esc(n.trail.ref), d: fmtM(n.d) }) : ''} ${t('find.radius', { r: RADIUS })}</p>
      <p class="muted" style="font-size:13px">${t('find.accuracy', { acc: Math.round(pos.acc) })}</p>
      <div class="dialog-actions">${n ? `<a class="btn btn-sm" href="#/map/${n.trail.id}" data-close>${t('onMap')}</a><a class="btn btn-ghost btn-sm" href="${mapsLink(n.s)}" target="_blank" rel="noopener">${t('directions')}</a>` : ''}</div>` + demoBox());
    return;
  }
  if (pos.acc > 120) toast(t('find.lowAcc', { acc: Math.round(pos.acc) }));
  openCollect(head(t('find.atStop')) + `<ul class="near-list">${near.map(({ s, trail, d }) => {
    const owned = got(s.id), rest = resting_(s);
    return `<li><div><b>${esc(stopName(s))}</b><small>${esc(trail.ref)} · ${esc(trail.name)} · ${t('away', { d: fmtM(d) })}</small><br>${tierDots(s.tier)}</div>
      ${owned ? `<small>${t('find.have')}</small>` : rest ? `<button class="btn btn-ghost btn-sm" type="button" data-rest="${s.id}">${t('find.resting')}</button>` : `<button class="btn btn-sm" type="button" data-photo="${s.id}">${t('find.photo')}</button>`}</li>`;
  }).join('')}</ul>`);
}

function showRest(id) {
  const { s, trail } = STOPS.get(id);
  const alts = alternatives(trail);
  openCollect(head(t('rest.title')) + restNotice() +
    `<p>${t('rest.text', { name: esc(stopName(s)), ...REST })}</p>
    <ul class="near-list">${alts.map(({ x, d }) => `<li><div><b>${esc(x.ref)} · ${esc(x.name)}</b><small>${t('rest.alt', { d: fmtM(d), stickers: t('stickers', { n: allStops(x).length }) })}</small></div><a class="btn btn-sm" href="#/trail/${x.id}" data-close>${t('rest.see')}</a></li>`).join('')}</ul>
    <div class="demo-box"><b>${t('demo.title')}</b><p>${t('rest.demo')}</p><button class="btn btn-sm" type="button" data-photo="${id}" data-demo-flag>${t('rest.demoBtn')}</button></div>`);
}

async function openCamera(id, demo) {
  pending = { id, demo };
  photo = null;
  const { s, trail } = STOPS.get(id);
  openCollect(head(esc(stopName(s))) + `
    <p style="margin-top:0">${t('cam.intro')} ${demo ? `<b>${t('cam.simulated')}</b>` : ''}</p>
    <div class="camera-box"><video id="cam" playsinline muted autoplay></video><canvas id="shot" hidden></canvas>
      <div class="camera-frame"><span>${esc(trail.ref)} · ${esc(stopName(s))}</span></div></div>
    <p class="status" id="cam-status" role="status">${t('cam.opening')}</p>
    <div class="fx-tools" id="fx-tools" hidden></div>
    <div class="camera-actions" id="cam-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-flip>${t('cam.flip')}</button>
      <button class="shutter" type="button" data-shoot aria-label="${esc(t('cam.shoot'))}"></button>
      ${demo ? `<label class="btn btn-ghost btn-sm">${t('cam.choose')}<input type="file" accept="image/*" id="pick" hidden></label>` : '<span style="width:110px"></span>'}
    </div>
    <div class="dialog-actions" id="save-actions" hidden>
      <button class="btn" type="button" data-save>${t('cam.save')}</button>
      <button class="btn btn-ghost" type="button" data-again>${t('cam.again')}</button>
    </div>
    <p class="muted" style="font-size:12px">${t('cam.safety')}</p>`);
  const pick = $('#pick');
  if (pick) pick.addEventListener('change', () => { const f = pick.files[0]; if (f) loadFile(f); });
  fxWanted = chapterFilter(s);
  await startCamera();
}
async function startCamera() {
  stopCamera();
  const v = $('#cam'), st = $('#cam-status');
  if (!v) return;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false });
    v.srcObject = stream;
    v.style.transform = facing === 'user' ? 'scaleX(-1)' : '';
    st.textContent = t('cam.ready');
    if (fxWanted && !fx) startFilterCamera(fxWanted);
  } catch {
    st.textContent = pending?.demo ? t('cam.noCamDemo') : t('cam.noCam');
  }
}
function stopCamera() {
  stopFilterCamera();
  if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; }
}

/* ---------- Camera filters (camera/: Lexa's prototype) ----------
   A story chapter whose filter.id exists in camera/filters.js shows the live camera through a canvas
   with the filter drawn on every frame, and the filter is baked into the captured photo. Any other
   sticker (ordinary stops, chapters with a filter not built yet) keeps the plain camera. */
const FX_W = 720, FX_H = 900;          // 4:5, same shape as the camera box
let fx = null, fxWanted = null;
const chapterFilter = s => { const id = s.info?.filter?.id; return (id && window.MTT?.filters?.[id]) || null; };
const loadScript = src => new Promise((ok, no) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
function fxStatus(key) {
  if (!fx || fx.msg === key) return;
  fx.msg = key;
  const st = $('#cam-status'); if (st) st.textContent = t(key);
}
function startFilterCamera(F) {
  const v = $('#cam'), shot = $('#shot');
  if (!v || !shot) return;
  shot.width = FX_W; shot.height = FX_H; shot.hidden = false;
  const frame = document.createElement('canvas'); frame.width = FX_W; frame.height = FX_H;
  fx = { F, v, shot, ctx: shot.getContext('2d'), frame, fctx: frame.getContext('2d'), raf: 0, msg: '', trackMs: 0, tick: 0, last: { face: null, faces: [], mask: null },
    st: { anchor: { x: 0.5, y: 0.3 }, lamp: { x: 0.16, y: 0.8 }, scale: 1, option: F.options ? F.options[0] : null, particles: null, face: null, faces: [], mask: null }, drag: false, tracker: F.tracked ? 'loading' : 'off' };
  shot.style.touchAction = F.draggable ? 'none' : '';
  shot.addEventListener('pointerdown', fxPointer); shot.addEventListener('pointermove', fxPointer);
  shot.addEventListener('pointerup', fxPointerEnd); shot.addEventListener('pointercancel', fxPointerEnd);
  fxTools();
  fx.raf = requestAnimationFrame(fxLoop);
  if (F.tracked) loadTracker(fx);
}
// MediaPipe (about 13 MB) is only fetched here, the first time a tracked filter opens.
async function loadTracker(f) {
  fxStatus('fx.loading');
  let ok = false;
  try {
    if (!window.FaceTracker) await loadScript('camera/tracking.js');
    ok = await window.FaceTracker.ensure({ segmentation: !!f.F.needsMask });
  } catch { ok = false; }
  if (fx !== f) return;                 // camera closed meanwhile
  window.FaceTracker?.reset();
  f.tracker = ok ? 'on' : 'failed';
  if (!ok) fxStatus(f.F.draggable ? 'fx.noTracking' : 'cam.ready');
}
function fxTools() {
  const box = $('#fx-tools'), F = fx.F;
  const opts = (F.options || []).map(o => `<button class="btn btn-ghost btn-sm" type="button" data-fx-opt="${esc(o)}" aria-pressed="${o === fx.st.option}">${esc(o)}</button>`).join('');
  const size = F.draggable ? `<button class="btn btn-ghost btn-sm" type="button" data-fx-size="-1">− ${t('fx.smaller')}</button><button class="btn btn-ghost btn-sm" type="button" data-fx-size="1">+ ${t('fx.bigger')}</button>` : '';
  box.innerHTML = opts + size; box.hidden = !(opts || size);
}
/* Draw the camera into the offscreen frame (cropped to 4:5, mirrored for the front camera): the tracker
   reads this frame, so its coordinates are already in canvas pixels. */
function fxLoop(now) {
  if (!fx) return;
  const { v, ctx, frame, fctx, st, F } = fx;
  if (v.readyState >= 2 && v.videoWidth) {
    const k = Math.max(FX_W / v.videoWidth, FX_H / v.videoHeight), dw = v.videoWidth * k, dh = v.videoHeight * k;
    fctx.save();
    if (facing === 'user') { fctx.translate(FX_W, 0); fctx.scale(-1, 1); }
    fctx.drawImage(v, (FX_W - dw) / 2, (FX_H - dh) / 2, dw, dh);
    fctx.restore();
    ctx.drawImage(frame, 0, 0);
    fxTrack();
    try { ctx.save(); F.draw(ctx, FX_W, FX_H, now, st); ctx.restore(); } catch { ctx.restore(); /* a drawing error must not stop the camera */ }
  }
  fx.raf = requestAnimationFrame(fxLoop);
}
function fxTrack() {
  const T = window.FaceTracker;
  if (fx.tracker !== 'on' || !T?.ready) return;
  const { st } = fx;
  fx.tick++;
  if (fx.trackMs > 45 && fx.tick % 2) { st.face = fx.last.face; st.faces = fx.last.faces || []; st.mask = fx.last.mask; return; }   // slow phone: track every other frame
  const t0 = performance.now();
  fx.last = T.process(fx.frame, !!fx.F.needsMask);
  fx.trackMs = fx.trackMs * 0.8 + (performance.now() - t0) * 0.2;
  st.face = fx.last.face; st.faces = fx.last.faces || []; st.mask = fx.last.mask;
  fxStatus(st.face ? 'cam.ready' : 'fx.showFace');
}
function fxPointer(e) {
  if (!fx || !fx.F.draggable) return;
  const r = fx.shot.getBoundingClientRect(), p = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }, st = fx.st;
  if (e.type === 'pointerdown') {
    // the oil lamp can always be dragged; the crown only when no face is tracked
    const dl = st.lamp ? Math.hypot(p.x - st.lamp.x, p.y - st.lamp.y) : Infinity, dc = Math.hypot(p.x - st.anchor.x, p.y - st.anchor.y);
    fx.drag = fx.F.lamp && (st.face || dl < dc) ? 'lamp' : st.face ? null : 'anchor';
    if (fx.drag) fx.shot.setPointerCapture(e.pointerId);
  }
  if (fx.drag === 'lamp') st.lamp = p; else if (fx.drag === 'anchor') st.anchor = p;
}
function fxPointerEnd() { if (fx) fx.drag = false; }
function stopFilterCamera() {
  if (!fx) return;
  cancelAnimationFrame(fx.raf);
  fx.shot.removeEventListener('pointerdown', fxPointer); fx.shot.removeEventListener('pointermove', fxPointer);
  fx.shot.removeEventListener('pointerup', fxPointerEnd); fx.shot.removeEventListener('pointercancel', fxPointerEnd);
  fx.shot.hidden = true;
  const tools = $('#fx-tools'); if (tools) tools.hidden = true;
  fx = null;
}
/* The visible canvas (camera frame + filter, already mirrored) as a 480×600 sticker photo. */
function fxPhoto() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 600;
  c.getContext('2d').drawImage(fx.shot, 0, 0, 480, 600);
  return c.toDataURL('image/jpeg', 0.72);
}
function toCromoPhoto(source, sw, sh, mirror) {
  // Centred 4:5 crop, 480×600, JPEG: enough for the album and light for the browser
  const W = 480, H = 600, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const r = Math.max(W / sw, H / sh), dw = sw * r, dh = sh * r;
  if (mirror) { x.translate(W, 0); x.scale(-1, 1); }
  x.drawImage(source, (W - dw) / 2, (H - dh) / 2, dw, dh);
  return c.toDataURL('image/jpeg', 0.72);
}
function showShot(dataUrl) {
  photo = dataUrl;
  stopCamera();
  const v = $('#cam'), box = $('.camera-box');
  if (v) v.hidden = true;
  let img = box.querySelector('img');
  if (!img) { img = document.createElement('img'); img.alt = t('cam.preview'); box.insertBefore(img, box.querySelector('.camera-frame')); }
  img.src = dataUrl;
  $('#cam-actions').hidden = true;
  $('#save-actions').hidden = false;
  $('#cam-status').textContent = t('cam.like');
}
function loadFile(f) {
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => { showShot(toCromoPhoto(img, img.naturalWidth, img.naturalHeight, false)); URL.revokeObjectURL(url); };
  img.onerror = () => { $('#cam-status').textContent = t('cam.badFile'); URL.revokeObjectURL(url); };
  img.src = url;
}

function saveCromo() {
  if (!pending || !photo) return;
  const { id, demo } = pending;
  const { s, trail } = STOPS.get(id);
  const wasComplete = complete(trail);
  album.stops[id] = { t: Date.now(), photo, demo: !!demo };
  let bonus = false;
  if (!wasComplete && complete(trail) && !album.bonus[trail.id]) { album.bonus[trail.id] = Date.now(); bonus = true; }
  if (!persist()) { delete album.stops[id]; if (bonus) delete album.bonus[trail.id]; return; }
  refreshPoints(); refreshMapData();
  openCollect(`<div class="reveal">${head(t('saved.title'))}
    ${cromoHTML(s, trail, { tag: 'div' })}
    <p class="plus">${t('plusPoints', { n: TIERS[s.tier].pts })}</p>
    ${bonus ? `<div class="reward" style="text-align:left;margin:12px 0"><div class="reward-card unlocked">${bordadoSVG()}</div><div><h3>${t('saved.complete')}</h3><p>${t('saved.completeText', { ref: esc(trail.ref), b: BONUS })}</p></div></div>` : ''}
    <div class="dialog-actions" style="justify-content:center">
      <button class="btn" type="button" data-download="${id}">${t('saved.download')}</button>
      <a class="btn btn-ghost" href="#/trail/${trail.id}" data-close>${t('seeAlbum')}</a>
    </div></div>`);
  pending = null; photo = null;
  rerenderCurrent();
}
function rerenderCurrent() {
  const [name, arg] = hashParts();
  if (name === 'trail') renderTrail(arg);
  if (name === 'places') renderPlaces();
  if (name === 'album') renderAlbum();
  if (name === 'trails') renderTrails();
  if (name === 'how') renderHow();
  if (name === 'social' && typeof renderSocial === 'function') renderSocial();
  if (name === 'points' && typeof renderPoints === 'function') renderPoints();
  if (selected && !$('#trail-panel').hidden) renderPanel(trailById(selected));
}

/* Sticker image to download or share (1080×1350, the vertical social media format) */
async function downloadCromo(id) {
  const { s, trail } = STOPS.get(id);
  const entry = album.stops[id];
  if (!entry) return;
  try { await Promise.all([document.fonts.load('60px "Young Serif"'), document.fonts.load('800 30px Raleway'), document.fonts.load('600 30px Raleway')]); } catch { /* uses the fallback font */ }
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = C.cream; x.fillRect(0, 0, W, H);
  x.fillStyle = { busy: C.paper, quiet: C.g1, hidden: C.g2, secret: C.g3 }[s.tier];
  x.fillRect(0, 0, W, 130);
  x.fillStyle = C.ink; x.font = '800 34px Raleway, sans-serif'; x.textBaseline = 'middle';
  x.fillText((trail.island === 'Porto Santo' ? 'PORTO SANTO · ' : 'MADEIRA · ') + trail.ref, 60, 66);
  x.textAlign = 'right'; x.fillText(t('no', { n: s.n }), W - 60, 66); x.textAlign = 'left';
  const img = new Image();
  await new Promise(r => { img.onload = r; img.onerror = r; img.src = entry.photo; });
  const px = 60, py = 160, pw = W - 120, ph = 860;
  x.save(); x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, 24) : x.rect(px, py, pw, ph); x.clip();
  const r = Math.max(pw / img.width, ph / img.height);
  x.drawImage(img, px + (pw - img.width * r) / 2, py + (ph - img.height * r) / 2, img.width * r, img.height * r);
  x.restore();
  x.fillStyle = C.ink; x.font = '800 28px Raleway, sans-serif';
  x.fillText(kindLabel(s.kind).toLocaleUpperCase(locale()) + ' · ' + t('km', { n: fmtNum(s.km) }).toLocaleUpperCase(locale()), 60, 1070);
  x.font = '64px "Young Serif", Georgia, serif';
  const full = stopName(s);
  let name = full; while (x.measureText(name).width > W - 120 && name.length > 4) name = name.slice(0, -2);
  x.fillText(name === full ? name : name + '…', 60, 1145);
  x.font = '600 30px Raleway, sans-serif';
  x.fillText(`${trail.name} · ${tierLabel(s.tier)} · ${fmtDate(entry.t)}`.slice(0, 60), 60, 1210);
  x.font = '800 24px Raleway, sans-serif'; x.globalAlpha = .8;
  x.fillText('MADEIRA TRAIL TALES' + (entry.demo ? ' · DEMO' : ''), 60, 1290); x.globalAlpha = 1;
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  const file = new File([blob], `${t('file')}-${s.n}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file], title: full }); return; } catch { /* cancelled: download instead */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- Language ---------- */
// Re-renders everything that carries text after setLang() (no reload); unused until a second language exists
function relocalize() {
  applyStatic();
  syncIntroToggle();
  localizeMapControls();
  renderMapStats();
  refreshMapData();
  rerenderCurrent();
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('button, a, [data-cromo]');
  if (!el) return;
  const d = el.dataset;
  if (d.close !== undefined) { const dlg = el.closest('dialog'); if (dlg) dlg.close(); if (el.tagName === 'BUTTON') return; }
  if (d.action === 'collect') startCollect();
  else if (d.action === 'reset') {
    if (confirm(t('reset.confirm'))) {
      const previous = album;
      const carry = points() - (typeof communityBalance === 'function' ? communityBalance() : 0)
        + (typeof quietCount === 'function' ? quietCount() * rule('quiet-time').pts : 0);
      album = { v: 2, stops: {}, bonus: {}, carry };
      if (!persist()) { album = previous; return; }
      refreshPoints(); refreshMapData(); renderAlbum();
    }
  }
  else if (d.lang) { if (setLang(d.lang)) relocalize(); }
  else if (d.cromo) openCromo(d.cromo);
  else if (d.closePanel !== undefined) closePanel();
  else if (d.filter) { filter = d.filter; renderTrails(); }
  else if (d.here) startCollect(d.here);
  else if (d.demo) { if (resting_(STOPS.get(d.demo).s)) showRest(d.demo); else openCamera(d.demo, true); }
  else if (d.demoSelect !== undefined) { const id = $('#demo-stop').value; if (resting_(STOPS.get(id).s)) showRest(id); else openCamera(id, true); }
  else if (d.rest) showRest(d.rest);
  else if (d.photo) openCamera(d.photo, d.demoFlag !== undefined);
  else if (d.retake) openCamera(d.retake, album.stops[d.retake]?.demo);
  else if (d.flip !== undefined) { facing = facing === 'user' ? 'environment' : 'user'; startCamera(); }
  else if (d.shoot !== undefined) {
    const v = $('#cam');
    if (!v || !v.videoWidth) { $('#cam-status').textContent = t('cam.notReady'); return; }
    if (fx) { showShot(fxPhoto()); return; }
    showShot(toCromoPhoto(v, v.videoWidth, v.videoHeight, facing === 'user'));
  }
  else if (d.fxSize !== undefined && fx) fx.st.scale = Math.max(0.5, Math.min(2.2, fx.st.scale * (d.fxSize > 0 ? 1.12 : 1 / 1.12)));
  else if (d.fxOpt !== undefined && fx) { fx.st.option = d.fxOpt; fxTools(); }
  else if (d.again !== undefined) { const p = pending; openCamera(p.id, p.demo); }
  else if (d.save !== undefined) saveCromo();
  else if (d.download) downloadCromo(d.download);
  else if (d.fly) { if (mapReady) { closePanel(); map.fitBounds(BOUNDS[d.fly], { padding: mapPadding(), duration: 1200 }); } }
});
$('#dlg-collect').addEventListener('close', () => { stopCamera(); });
$$('dialog').forEach(dlg => dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }));

$('#btn-3d').addEventListener('click', e => {
  if (!mapReady) return;
  const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
  e.currentTarget.setAttribute('aria-pressed', on);
  if (on) { map.setTerrain({ source: 'dem-3d', exaggeration: 1.4 }); map.easeTo({ pitch: 62, bearing: -18, duration: 1200 }); }
  else { map.setTerrain(null); map.easeTo({ pitch: 0, bearing: 0, duration: 900 }); }
});
$('#btn-locate').addEventListener('click', async () => {
  if (!mapReady) return;
  try {
    const p = await locate();
    if (!userMarker) { const el = document.createElement('div'); el.className = 'user-dot'; userMarker = new maplibregl.Marker({ element: el }); }
    userMarker.setLngLat([p.lon, p.lat]).addTo(map);
    map.flyTo({ center: [p.lon, p.lat], zoom: 14 });
  } catch (err) { toast(err.message); }
});
function syncIntroToggle() {
  const collapsed = $('#map-intro').classList.contains('collapsed'), b = $('#intro-toggle');
  b.textContent = t(collapsed ? 'intro.more' : 'intro.hide');
  b.setAttribute('aria-expanded', String(!collapsed));
}
$('#intro-toggle').addEventListener('click', () => { $('#map-intro').classList.toggle('collapsed'); syncIntroToggle(); });
if (innerWidth <= 720) $('#map-intro').classList.add('collapsed');

window.addEventListener('hashchange', route);
applyStatic();
syncIntroToggle();
renderMapStats();
refreshPoints();
route();
