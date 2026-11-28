'use strict';
/* Madeira Trail Tales · álbum de cromos de los senderos de Madeira y Porto Santo.
   Datos de senderos: data/trails.js (generado con tools/build_trails.py desde OpenStreetMap).
   El álbum se guarda solo en este navegador (localStorage). */

const TRAILS = window.TRAILS || [];
const C = { g1: '#9abea5', g2: '#799b84', g3: '#6b927d', cream: '#e7e0d2', ink: '#0d3c35', paper: '#f2eee5' };

// Rareza = lo tranquilo que es el sitio. Clasificación provisional para la demo.
const TIERS = {
  busy: { label: 'Concurrido', dots: 1, pts: 1, desc: 'Icono muy visitado: vale poco y descansa en hora punta.' },
  quiet: { label: 'Tranquilo', dots: 2, pts: 3, desc: 'Inicio o final de un sendero con menos presión.' },
  hidden: { label: 'Escondido', dots: 3, pts: 5, desc: 'Un rincón del camino que poca gente conoce.' },
  secret: { label: 'Secreto', dots: 4, pts: 8, desc: 'Porto Santo: fuera del mapa mental del visitante.' },
};
const BONUS = 10;           // puntos por completar un álbum (cromo bordado)
const RADIUS = 150;         // metros alrededor de cada parada
const REST = { from: 10, to: 16 }; // horas en que descansan los cromos de los iconos (provisional)
const KIND = {
  start: 'Inicio', end: 'Final', peak: 'Pico', viewpoint: 'Mirador', waterfall: 'Cascada', lake: 'Lago',
  spring: 'Fuente', cave: 'Cueva', tunnel: 'Túnel de levada', picnic: 'Zona de picnic', shelter: 'Refugio',
  heritage: 'Patrimonio', watermill: 'Molino', cape: 'Cabo', chapter: 'Capítulo de la historia',
};
const BIZ = { restaurant: 'Restaurante', cafe: 'Café', bar: 'Bar', shop: 'Tienda', bakery: 'Panadería', wine: 'Vinos', farm: 'Productos locales', craft: 'Artesanía' };
// Paradas sin nombre real: trails.js trae auto = [clave, argumento]
const AUTO = { access: a => 'Acceso por la ' + a, end: () => 'Final del sendero', junction: a => 'Cruce con el ' + a };
const stopName = s => s.name || (AUTO[s.auto?.[0]] || (() => ''))(s.auto?.[1]);
const BOUNDS = {
  all: [[-17.29, 32.61], [-16.26, 33.12]],
  madeira: [[-17.28, 32.62], [-16.64, 32.88]],
  ps: [[-16.42, 33.02], [-16.27, 33.11]],
};

/* ---------- Utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtKm = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' km';
const fmtM = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : fmtKm(m / 1000);
const fmtDate = t => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
function dist(a, b) {
  const r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLon = (b[0] - a[0]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
function madeiraHour(d = new Date()) {
  try { return parseInt(new Intl.DateTimeFormat('es-ES', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Atlantic/Madeira' }).format(d), 10); }
  catch { return d.getHours(); }
}
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3800);
}
const mapsLink = s => `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;

/* ---------- Capítulos de la historia del PR 15 (Entre brujas y brindis) ---------- */
(function addStory() {
  const t = TRAILS.find(x => x.id === 'pr-15');
  if (!t) return;
  const line = t.lines.reduce((a, b) => (b.length > a.length ? b : a));
  const mid = line[Math.floor(line.length * 0.45)];
  const end = t.stops[t.stops.length - 1];
  t.story = [
    { id: 'pr-15-h1', n: 'PR15-H1', name: 'El cruce de las brujas', kind: 'chapter', role: 'chapter', unlock: 'gps',
      lat: mid[1], lon: mid[0], km: Math.round(t.km * 4.5) / 10, tier: 'hidden', img: 'img/brujas.jpg',
      text: 'Niebla violeta, una bruja a tu espalda y la sombra de un lobisomem. Inspirado en las historias que se contaban en los cruces de caminos de Ribeira da Janela.',
      note: 'Ubicación provisional: falta elegir un punto seguro del sendero. La experiencia se hace de día.' },
    { id: 'pr-15-h2', n: 'PR15-H2', name: 'El brindis de Baco', kind: 'chapter', role: 'chapter', unlock: 'qr',
      lat: end.lat, lon: end.lon, km: end.km, tier: 'hidden', img: 'img/baco.jpg',
      text: 'Corona de uvas y hojas de parra para celebrar el final del camino en una tasca del pueblo. Baco es un recurso creativo, no una leyenda local.',
      note: 'Se desbloquea con el QR de una tasca participante (por confirmar). Habrá una opción sin alcohol con la misma experiencia.' },
  ];
})();

const allStops = t => t.stops.concat(t.story || []);
const bestTier = t => allStops(t).reduce((a, s) => (TIERS[s.tier].dots > TIERS[a].dots ? s.tier : a), allStops(t)[0].tier);
const STOPS = new Map();
TRAILS.forEach(t => allStops(t).forEach(s => STOPS.set(s.id, { s, t })));
const TOTAL = STOPS.size;
const trailById = id => TRAILS.find(t => t.id === id);

/* ---------- Álbum (guardado en este dispositivo) ---------- */
const KEY = 'mtt2-album';
let album = { stops: {}, bonus: {} };
try { album = Object.assign(album, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* sin almacenamiento */ }
// v2: algunos senderos estaban al revés en los datos; al darles la vuelta cambia la numeración de sus paradas.
// Cada cromo guardado se queda en el lugar donde se hizo la foto (mismas coordenadas, número nuevo).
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
  try { localStorage.setItem(KEY, JSON.stringify(album)); } catch { /* sin almacenamiento */ }
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(album)); return true; }
  catch { toast('No se ha podido guardar en este dispositivo (¿espacio lleno o modo privado?).'); return false; }
}
const got = id => !!album.stops[id];
const gotCount = t => allStops(t).filter(s => got(s.id)).length;
const complete = t => gotCount(t) === allStops(t).length;
function points() {
  let p = 0;
  for (const id of Object.keys(album.stops)) { const e = STOPS.get(id); if (e) p += TIERS[e.s.tier].pts; }
  return p + Object.keys(album.bonus).length * BONUS;
}
function refreshPoints() { $('#points').textContent = points(); }

/* ---------- Ilustraciones ---------- */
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
const tierDots = tier => `<span class="tier" title="${esc(TIERS[tier].desc)}"><i>${[1, 2, 3, 4].map(i => `<b class="${i <= TIERS[tier].dots ? 'on' : ''}"></b>`).join('')}</i>${TIERS[tier].label}</span>`;
const badge = t => `<span class="badge ${t.island === 'Porto Santo' ? 'ps' : ''}"><small>${t.island === 'Porto Santo' ? 'PS · PR' : 'PR'}</small><b>${esc(t.ref.replace('PR', '').trim())}</b></span>`;

function bordadoSVG() {
  // Motivo inspirado en el bordado de Madeira: ojales y puntada de festón
  const petals = [0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<ellipse cx="100" cy="88" rx="9" ry="22" transform="rotate(${a} 100 125)" fill="none" stroke="${C.ink}" stroke-width="2"/><circle cx="100" cy="76" r="3.2" transform="rotate(${a} 100 125)" fill="${C.ink}"/>`).join('');
  const leaves = [[52, 200, -30], [148, 200, 30], [52, 50, 30], [148, 50, -30]].map(([x, y, r]) =>
    `<path d="M${x} ${y}c-10-12 0-26 0-26s10 14 0 26Z" transform="rotate(${r} ${x} ${y})" fill="${C.g1}" stroke="${C.ink}" stroke-width="1.6"/>`).join('');
  return `<svg viewBox="0 0 200 250" aria-hidden="true"><rect x="8" y="8" width="184" height="234" rx="10" fill="${C.paper}"/><rect x="16" y="16" width="168" height="218" rx="8" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>${leaves}${petals}<circle cx="100" cy="125" r="12" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><circle cx="100" cy="125" r="4" fill="${C.ink}"/><text x="100" y="222" text-anchor="middle" font-family="Young Serif, Georgia, serif" font-size="15" fill="${C.ink}">Cromo bordado</text></svg>`;
}

/* Boceto del trazado en SVG, con curvas de nivel decorativas */
function sketchSVG(t, { w = 400, h = 300, pad = 34, numbers = true, bg = C.g1 } = {}) {
  const pts = t.lines.flat();
  const lat0 = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const kx = Math.cos(lat0 * Math.PI / 180);
  const P = p => [p[0] * kx, -p[1]];
  const xs = pts.map(p => P(p)[0]), ys = pts.map(p => P(p)[1]);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const sc = Math.min((w - 2 * pad) / (maxx - minx || 1e-6), (h - 2 * pad) / (maxy - miny || 1e-6));
  const ox = (w - (maxx - minx) * sc) / 2, oy = (h - (maxy - miny) * sc) / 2;
  const X = p => { const q = P(p); return [(q[0] - minx) * sc + ox, (q[1] - miny) * sc + oy]; };
  const d = t.lines.map(l => 'M' + l.map(p => X(p).map(v => v.toFixed(1)).join(' ')).join('L')).join('');
  const cx = w / 2, cy = h / 2;
  let contours = '';
  for (let i = 1; i <= 7; i++) {
    const r = i * Math.max(w, h) / 11;
    contours += `<path d="M${cx - r} ${cy}C${cx - r} ${cy - r * .8} ${cx + r * .7} ${cy - r * .9} ${cx + r} ${cy - r * .1}S${cx + r * .2} ${cy + r * .9} ${cx - r * .3} ${cy + r * .7}S${cx - r} ${cy + r * .3} ${cx - r} ${cy}Z" fill="none" stroke="${C.ink}" stroke-opacity=".09" stroke-width="1.2"/>`;
  }
  const stops = allStops(t).filter(s => s.unlock !== 'qr');
  const marks = stops.map(s => {
    const [x, y] = X([s.lon, s.lat]);
    const on = got(s.id);
    const label = s.role === 'chapter' ? 'H' + (t.story.indexOf(s) + 1) : t.stops.indexOf(s) + 1;
    return numbers
      ? `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${on ? C.ink : C.cream}" stroke="${C.ink}" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-family="Raleway, sans-serif" font-weight="800" font-size="${String(label).length > 1 ? 9 : 11}" fill="${on ? C.cream : C.ink}">${label}</text></g>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${on ? C.ink : C.cream}" stroke="${C.ink}" stroke-width="1.6"/>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${w}" height="${h}" fill="${bg}"/>${contours}<path d="${d}" fill="none" stroke="${C.cream}" stroke-width="${numbers ? 9 : 7}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${numbers ? 3.5 : 3}" stroke-linecap="round" stroke-linejoin="round" ${t.icon ? 'stroke-dasharray="6 6"' : ''}/>${marks}</svg>`;
}

/* ---------- Cromo ---------- */
function cromoHTML(s, t, { tag = 'button' } = {}) {
  const entry = album.stops[s.id];
  const isStory = s.role === 'chapter';
  const art = entry?.photo
    ? `<img src="${entry.photo}" alt="Tu foto en ${esc(stopName(s))}"><span class="stamp">CONSEGUIDO<br>${esc(fmtDate(entry.t))}</span>`
    : isStory ? `<img src="${s.img}" alt="">` : emblem(s.kind);
  const attrs = tag === 'button' ? `type="button" data-cromo="${s.id}" aria-label="${esc(stopName(s))}, ${entry ? 'conseguido' : 'por conseguir'}"` : '';
  return `<${tag} class="cromo ${entry ? 'is-owned' : 'is-empty'} ${isStory ? 'is-story' : ''}" data-tier="${s.tier}" ${attrs}>
    <span class="cromo-top"><span>${esc(t.island === 'Porto Santo' ? 'PS · ' + t.ref : t.ref)}</span><span>Nº ${esc(s.n)}</span></span>
    <span class="cromo-art">${art}${!entry ? `<span class="km">km ${s.km.toLocaleString('es-ES')}</span>` : ''}</span>
    <span class="cromo-body">
      <span class="cromo-kind">${esc(KIND[s.kind] || s.kind)}</span>
      <span class="cromo-name">${esc(stopName(s))}</span>
      <span class="cromo-foot">${tierDots(s.tier)}<span>${entry ? '✓ Tuyo' : TIERS[s.tier].pts + ' pts'}</span></span>
    </span>
  </${tag}>`;
}

/* ---------- Mapa ---------- */
let map, mapReady = false, selected = null, userMarker = null;

function restyle(style) {
  style.layers = style.layers.filter(l => !/^boundary|^highway-shield|^road_shield/.test(l.id));
  for (const l of style.layers) {
    const p = l.paint = l.paint || {};
    const sl = l['source-layer'];
    if (l.type === 'background') p['background-color'] = C.cream;
    else if (sl === 'water' && l.type === 'fill') p['fill-color'] = C.g2;
    else if (sl === 'waterway' && l.type === 'line') p['line-color'] = C.g2;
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
  return { type: 'FeatureCollection', features: TRAILS.map(t => ({
    type: 'Feature', properties: { id: t.id, ref: t.island === 'Porto Santo' ? 'PS ' + t.ref : t.ref, icon: t.icon },
    geometry: { type: 'MultiLineString', coordinates: t.lines } })) };
}
function geoStops() {
  const f = [];
  TRAILS.forEach(t => allStops(t).forEach(s => {
    if (s.unlock === 'qr') return;
    f.push({ type: 'Feature', properties: { id: s.id, name: stopName(s), got: got(s.id), trail: t.id }, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } });
  }));
  return { type: 'FeatureCollection', features: f };
}

async function initMap() {
  if (map) return;
  const fail = () => { $('#map-fallback').hidden = false; };
  if (!window.maplibregl) return fail();
  let style;
  try { style = await (await fetch('https://tiles.openfreemap.org/styles/positron')).json(); }
  catch { return fail(); }
  restyle(style);
  const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Relieve: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles (AWS)</a>' };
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
      // radio de RADIUS metros a la latitud de Madeira
      'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 10, RADIUS * 1024 / 65826, 20, RADIUS * 1048576 / 65826] } });
    map.addLayer({ id: 'stops', type: 'circle', source: 'stops', minzoom: 9.5, paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 9.5, 2.5, 12, 5, 15, 8],
      'circle-color': ['case', ['get', 'got'], C.ink, C.cream],
      'circle-stroke-color': ['case', ['get', 'got'], C.cream, C.ink],
      'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 9.5, 1.2, 13, 2.2] } });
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
function refreshMapData() {
  if (!mapReady) return;
  map.getSource('stops').setData(geoStops());
}
function trailBounds(t) {
  const pts = t.lines.flat();
  return [[Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1]))], [Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))]];
}
function selectTrail(id, { fit = false } = {}) {
  const t = trailById(id);
  if (!t) return;
  if (!mapReady) { pendingTrail = id; return; }
  selected = id;
  map.setFilter('trail-sel', ['==', ['get', 'id'], id]);
  renderPanel(t);
  if (fit) {
    const wide = innerWidth > 900;
    map.fitBounds(trailBounds(t), { padding: wide ? { top: 60, bottom: 60, left: 420, right: 440 } : { top: 140, bottom: innerHeight * 0.5, left: 30, right: 30 }, maxZoom: 15, duration: 900 });
  }
}
function closePanel() {
  $('#trail-panel').hidden = true; selected = null;
  if (mapReady) map.setFilter('trail-sel', ['==', ['get', 'id'], '']);
}
function renderPanel(t) {
  const p = $('#trail-panel');
  const stops = allStops(t);
  p.innerHTML = `
    <button class="panel-close" type="button" data-close-panel aria-label="Cerrar">×</button>
    <div style="display:flex;gap:12px;align-items:center">${badge(t)}${tierDots(bestTier(t))}</div>
    <h2>${esc(t.name)}</h2>
    <p class="meta">${esc(t.island)} · ${fmtKm(t.km)} · ${stops.length} cromos · ${gotCount(t)} tuyos</p>
    ${t.icon ? restNotice() : ''}
    <ul class="panel-stops">${[...stops].sort((a, b) => a.km - b.km).map(s => `<li><span class="dot ${got(s.id) ? 'on' : ''}"></span>${esc(stopName(s))}<small>km ${s.km.toLocaleString('es-ES')}</small></li>`).join('')}</ul>
    <div class="panel-actions"><a class="btn btn-sm" href="#/sendero/${t.id}">Abrir álbum</a><a class="btn btn-ghost btn-sm" href="${mapsLink(t.stops[0])}" target="_blank" rel="noopener">Cómo llegar al inicio</a></div>`;
  p.hidden = false;
}
function restNotice() {
  return `<div class="notice"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Lugar muy visitado. Sus cromos valen 1 punto y descansan de ${REST.from}:00 a ${REST.to}:00. Ven temprano, por la tarde o prueba un sendero cercano.</span></div>`;
}

/* ---------- Vistas ---------- */
const views = ['mapa', 'senderos', 'sendero', 'album', 'como'];
let filter = 'todos', query = '';

function route() {
  const [name = 'mapa', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const view = views.includes(name) ? name : 'mapa';
  views.forEach(v => { $('#view-' + v).hidden = v !== view; });
  $('#site-footer').hidden = view === 'mapa';
  const cur = view === 'sendero' ? 'senderos' : view;
  $$('[data-nav]').forEach(a => (a.dataset.nav === cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('dialog[open]').forEach(d => d.close());
  if (view === 'mapa') {
    if (arg) pendingTrail = arg;
    initMap().then(() => {
      if (!map) return;
      map.resize();
      if (mapReady && pendingTrail) { selectTrail(pendingTrail, { fit: true }); pendingTrail = null; }
    });
  } else {
    window.scrollTo(0, 0);
    if (view === 'senderos') renderTrails();
    if (view === 'sendero') renderTrail(arg);
    if (view === 'album') renderAlbum();
    if (view === 'como') renderHow();
  }
}

function renderMapStats() {
  const ps = TRAILS.filter(t => t.island === 'Porto Santo').length;
  $('#map-stats').innerHTML = `<div><b>${TRAILS.length}</b><span>senderos</span></div><div><b>${TOTAL}</b><span>cromos</span></div><div><b>${ps}</b><span>en Porto Santo</span></div>`;
}

function renderTrails() {
  const order = t => (t.icon ? 2 : t.island === 'Porto Santo' ? 1 : 0);
  const q = query.trim().toLowerCase();
  const list = TRAILS.filter(t => {
    if (filter === 'recomendados' && (t.icon || t.island !== 'Madeira')) return false;
    if (filter === 'ps' && t.island !== 'Porto Santo') return false;
    if (filter === 'iconos' && !t.icon) return false;
    if (filter === 'mios' && !gotCount(t)) return false;
    if (q && !(t.ref + ' ' + t.name + ' ' + allStops(t).map(s => stopName(s)).join(' ')).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => order(a) - order(b));
  const f = (id, label) => `<button type="button" data-filter="${id}" aria-pressed="${filter === id}">${label}</button>`;
  $('#view-senderos').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">Álbumes · Madeira y Porto Santo</span><h1>Elige tu sendero</h1>
      <p class="lead">Cada sendero oficial (PR) es un álbum. Los más tranquilos aparecen primero: sus cromos valen más.</p></div>
    <div class="filters" role="group" aria-label="Filtrar senderos">
      ${f('todos', 'Todos')}${f('recomendados', 'Recomendados')}${f('ps', 'Porto Santo')}${f('iconos', 'Iconos muy visitados')}${f('mios', 'Con cromos míos')}
      <label class="search"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m11 11 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr-only">Buscar</span><input id="q" type="search" placeholder="Buscar sendero o lugar" value="${esc(query)}"></label>
    </div>
    <div class="trail-grid">${list.map(trailCard).join('') || '<p class="empty-state">No hay senderos con ese filtro.</p>'}</div></div>`;
  const input = $('#q');
  input.addEventListener('input', () => { query = input.value; const pos = input.selectionStart; renderTrails(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); });
}
function trailCard(t) {
  const stops = allStops(t), n = gotCount(t);
  return `<a class="trail-card" href="#/sendero/${t.id}">
    <span class="trail-card-art">${sketchSVG(t, { w: 320, h: 128, pad: 20, numbers: false, bg: t.island === 'Porto Santo' ? C.g3 : t.icon ? C.paper : C.g2 })}${badge(t)}</span>
    <span class="trail-card-body">
      <h3>${esc(t.name)}</h3>
      <span class="meta">${esc(t.island)} · ${fmtKm(t.km)} · ${stops.length} cromos</span>
      ${tierDots(bestTier(t))}
      <span class="trail-card-foot"><span class="bar"><span style="width:${(n / stops.length) * 100}%"></span></span>${n}/${stops.length}${complete(t) ? ' · Bordado' : ''}</span>
    </span></a>`;
}

function alternatives(t, n = 3) {
  const a = [t.stops[0].lon, t.stops[0].lat];
  return TRAILS.filter(x => x.id !== t.id && !x.icon && x.island === t.island)
    .map(x => ({ x, d: dist(a, [x.stops[0].lon, x.stops[0].lat]) }))
    .sort((p, q) => p.d - q.d).slice(0, n);
}

function renderTrail(id) {
  const t = trailById(id);
  const el = $('#view-sendero');
  if (!t) { el.innerHTML = `<div class="wrap page-head"><h1>Sendero no encontrado</h1><p><a href="#/senderos">Volver a los senderos</a></p></div>`; return; }
  const stops = allStops(t), n = gotCount(t), done = complete(t);
  const head = t.stops[0], last = t.stops[t.stops.length - 1];
  const fromTo = t.stops.length > 1 ? `De ${esc(stopName(head))} a ${esc(stopName(last))}` : `Circular desde ${esc(stopName(head))}`;
  const regular = t.stops, story = t.story || [];
  el.innerHTML = `
  <div class="album-hero"><div class="wrap">
    <div class="crumbs"><a href="#/senderos">Senderos</a> / ${esc(t.island)} / ${esc(t.ref)}</div>
    <div class="album-hero-grid">
      <div class="album-cover">
        <div class="album-cover-head">${badge(t)}<div><span class="eyebrow">Álbum ${t.island === 'Porto Santo' ? 'de Porto Santo' : 'de sendero'}</span><h1>${esc(t.name)}</h1></div></div>
        <p class="meta">${fromTo} · ${fmtKm(t.km)}${t.kmSource === 'computed' ? ' (aprox.)' : ''} · ${stops.length} cromos</p>
        <div class="progress-row"><span class="bar"><span style="width:${(n / stops.length) * 100}%"></span></span>${n} de ${stops.length}</div>
        ${t.icon ? restNotice() : `<div class="notice">${tierDots(bestTier(t))}<span>${esc(TIERS[bestTier(t)].desc)}</span></div>`}
        ${t.accessNo ? '<div class="notice">En OpenStreetMap este sendero figura como cerrado al paso. Confirma su estado oficial antes de ir.</div>' : ''}
        <div class="album-actions">
          <button class="btn" type="button" data-action="collect">Conseguir cromo</button>
          <a class="btn btn-ghost" href="#/mapa/${t.id}">Ver en el mapa</a>
        </div>
      </div>
      <div class="sketch">${sketchSVG(t, { w: 520, h: 360 })}<span class="sketch-caption">Trazado · paradas numeradas</span></div>
    </div>
  </div></div>

  <div class="wrap">
    <section class="section">
      <div class="section-title"><div><span class="eyebrow">Cromos del sendero</span><h2>${regular.length} paradas, ${regular.length} cromos</h2></div>
        <p class="muted" style="margin:0;max-width:44ch">Solo se consiguen a menos de ${RADIUS} m de cada parada y con una foto en directo.</p></div>
      <div class="cromo-grid">${regular.map(s => cromoHTML(s, t)).join('')}</div>
    </section>

    ${story.length ? `<section class="section"><div class="story">
      <div class="story-copy"><span class="eyebrow">Historia del sendero</span><h2>Entre brujas y brindis</h2>
        <p>Dos capítulos con filtro de cámara. El primero aparece en un punto seguro del camino; el segundo, en una tasca del pueblo al terminar la ruta.</p>
        <p class="muted" style="font-size:13px">Las imágenes son ilustraciones conceptuales, no los filtros finales. El lugar del primer capítulo y la tasca están por confirmar.</p></div>
      <div class="story-cromos">${story.map(s => cromoHTML(s, t)).join('')}</div></div></section>` : ''}

    <section class="section"><div class="reward">
      <div class="reward-card ${done ? 'unlocked' : 'locked'}">${bordadoSVG()}</div>
      <div><span class="eyebrow">Recompensa</span><h3>${done ? '¡Álbum completo!' : 'Completa el álbum y llévate el cromo bordado'}</h3>
        <p>${done ? `Lo conseguiste el ${esc(fmtDate(album.bonus[t.id] || Date.now()))}. +${BONUS} puntos.` : `Un cromo especial inspirado en el bordado de Madeira, solo para quien consigue los ${stops.length} cromos de este sendero. +${BONUS} puntos.`}</p></div>
    </div></section>

    <section class="section"><div class="info-grid">
      <div class="info-card"><h3>Antes de ir</h3><ul>
        ${t.fee ? `<li><span>Tasa de acceso para no residentes</span>${t.tickets ? `<a href="${esc(t.tickets)}" target="_blank" rel="noopener">Pagar en Simplifica</a>` : ''}</li>` : ''}
        <li><span>Consulta el estado oficial del sendero y la meteorología el mismo día.</span></li>
        ${t.web ? `<li><a href="${esc(t.web)}" target="_blank" rel="noopener">Ficha oficial del sendero</a></li>` : ''}
        <li><a href="${mapsLink(head)}" target="_blank" rel="noopener">Cómo llegar al inicio</a><small>${esc(stopName(head))}</small></li>
        ${t.wheelchair ? '<li><span>Tramo adaptado para sillas de ruedas</span></li>' : ''}
      </ul></div>
      <div class="info-card"><h3>Gasta tus puntos cerca</h3>
        ${t.biz.length ? `<ul>${t.biz.map(b => `<li>${esc(b.name)}<small>${esc(BIZ[b.kind] || b.kind)} · ${fmtM(b.m)}</small></li>`).join('')}</ul>
        <p class="muted" style="font-size:12px;margin:10px 0 0">Negocios cerca del inicio o del final según OpenStreetMap. Idea de canje: aún no son socios.</p>`
        : '<p>No hay negocios registrados en OpenStreetMap junto al inicio o el final. Una oportunidad para sumar productores y tascas de la zona.</p>'}
      </div>
      <div class="info-card"><h3>${t.icon ? 'Si está lleno, prueba' : 'Senderos cerca'}</h3><ul>
        ${alternatives(t).map(({ x, d }) => `<li><a href="#/sendero/${x.id}">${esc(x.ref)} · ${esc(x.name)}</a><small>a ${fmtM(d)}</small></li>`).join('') || '<li>No hay otros senderos cerca.</li>'}
      </ul></div>
    </div></section>
  </div>`;
}

function renderAlbum() {
  const ids = Object.keys(album.stops).filter(id => STOPS.has(id));
  const secret = ids.filter(id => STOPS.get(id).s.tier === 'secret').length;
  const groups = TRAILS.filter(t => gotCount(t));
  const recs = TRAILS.filter(t => !t.icon && t.island === 'Madeira').slice(0, 3);
  const goal = 500, pts = points();
  $('#view-album').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">Tu colección</span><h1>Mi álbum</h1>
      <p class="lead">Se guarda en este navegador. Tus fotos no salen de tu dispositivo.</p></div>
    <div class="me-stats">
      <div><b>${ids.length}<small style="font-size:16px"> / ${TOTAL}</small></b><span>cromos</span></div>
      <div><b>${pts}</b><span>puntos</span></div>
      <div><b>${Object.keys(album.bonus).length}</b><span>álbumes completos</span></div>
      <div><b>${secret}</b><span>cromos secretos</span></div>
    </div>
    <div class="info-card goal" style="margin-bottom:30px"><span class="eyebrow">Meta común · ejemplo</span>
      <h3 style="margin-top:6px">Señales nuevas para un sendero poco conocido</h3>
      <p style="margin:0">Parte de los puntos que gastas en negocios locales se suma a una meta visible para todos.</p>
      <div class="bar"><span style="width:${Math.min(100, (pts / goal) * 100)}%"></span></div>
      <small><b>${pts} / ${goal}</b> puntos (solo los tuyos en esta demo; la meta real se acordaría con municipios e IFCN)</small></div>
    ${groups.length ? groups.map(t => `<div class="me-group"><h3>${badge(t)} ${esc(t.name)} <a href="#/sendero/${t.id}">Ver álbum (${gotCount(t)}/${allStops(t).length})</a></h3>
      <div class="cromo-grid">${allStops(t).filter(s => got(s.id)).map(s => cromoHTML(s, t)).join('')}</div></div>`).join('')
      : `<div class="empty-state"><h2 style="font-size:26px;margin-bottom:8px">Tu álbum está vacío</h2>
        <p>Empieza por un sendero tranquilo: ${recs.map(t => `<a href="#/sendero/${t.id}">${esc(t.ref)} ${esc(t.name)}</a>`).join(' · ')}.</p>
        <p class="muted">Para probar sin ir: abre cualquier cromo y pulsa «Simular visita».</p></div>`}
    ${ids.length ? '<p style="margin:10px 0 40px"><button class="btn btn-ghost btn-sm" type="button" data-action="reset">Vaciar mi álbum en este dispositivo</button></p>' : '<div style="height:40px"></div>'}
  </div>`;
}

function renderHow() {
  const rows = Object.entries(TIERS).map(([k, v]) => `<tr><td>${tierDots(k)}</td><td>${v.pts} pts</td><td>${esc(v.desc)}</td></tr>`).join('');
  $('#view-como').innerHTML = `
  <div class="wrap page-head"><span class="eyebrow">Cómo se juega</span><h1>Un álbum que reparte a la gente</h1>
    <p class="lead">Como un álbum de cromos de toda la vida, pero cada cromo es un lugar de un sendero de Madeira. Y los más valiosos están donde menos gente va.</p></div>
  <div class="how-band"><div class="wrap steps">
    <div class="step"><span class="num">01</span><h3>Ve al sendero</h3><p>Elige un sendero oficial en el mapa. Al llegar a una parada, pulsa «Conseguir cromo». El móvil comprueba que estás a menos de ${RADIUS} m.</p></div>
    <div class="step"><span class="num">02</span><h3>Hazte la foto</h3><p>Una foto en directo, contigo y el lugar. Se queda en el cromo y solo la ves tú. Puedes descargarla con su marco para compartirla.</p></div>
    <div class="step"><span class="num">03</span><h3>Llena el álbum</h3><p>Suma puntos y completa el sendero para ganar el cromo bordado. Los puntos se gastan en negocios de la zona.</p></div>
  </div></div>
  <div class="wrap section"><div class="rules">
    <div class="info-card"><h3>Rareza = tranquilidad</h3><table class="rule-table"><thead><tr><th>Rareza</th><th>Vale</th><th>Dónde</th></tr></thead><tbody>${rows}
      <tr><td><b>Bordado</b></td><td>+${BONUS} pts</td><td>Al completar todos los cromos de un sendero.</td></tr></tbody></table></div>
    <div class="info-card"><h3>Reglas para no saturar la isla</h3><ul>
      <li>Los iconos muy visitados (PR 1, 1.2, 6, 6.1, 8, 9 y 11) y las paradas de otros senderos a menos de 300 m de ellos dan cromos de 1 punto, que descansan de ${REST.from}:00 a ${REST.to}:00.</li>
      <li>Cuando un icono está lleno, la app propone senderos cercanos con menos gente.</li>
      <li>Porto Santo tiene los cromos más valiosos: lleva visitantes a la segunda isla.</li>
      <li>Siguiente paso: usar la capacidad en tiempo real del prototipo regional de gestión de senderos en lugar de un horario fijo.</li>
    </ul></div>
    <div class="info-card"><h3>Tus datos</h3><ul>
      <li>La ubicación solo se usa cuando pulsas «Conseguir cromo».</li>
      <li>Las fotos se guardan en tu navegador, no en un servidor.</li>
      <li>No hay cuentas ni publicidad en esta versión.</li>
    </ul></div>
    <div class="info-card"><h3>Qué es demo y qué no</h3><ul class="demo-list" style="list-style:disc">
      <li>Real: trazados y paradas de los ${TRAILS.length} senderos PR (OpenStreetMap), comprobación de ubicación y cámara.</li>
      <li>Provisional: la lista de iconos, el horario de descanso, la rareza y la meta común.</li>
      <li>Simulado: «Simular visita» y el QR de la tasca sirven para enseñar la app sin ir al sendero.</li>
      <li>Pendiente: cuentas, ranking, canje real de puntos y comprobaciones antitrampas en servidor.</li>
    </ul></div>
  </div></div>`;
}

/* ---------- Ficha del cromo ---------- */
function openCromo(id) {
  const e = STOPS.get(id);
  if (!e) return;
  const { s, t } = e;
  const entry = album.stops[id];
  const resting = resting_(s);
  $('#dlg-cromo-body').innerHTML = `
    <div class="dialog-head"><div><span class="eyebrow">${esc(t.ref)} · ${esc(t.name)}</span><h2 id="dlg-cromo-title">${esc(stopName(s))}</h2></div>
      <button class="dialog-close" type="button" data-close aria-label="Cerrar">×</button></div>
    <div class="cromo-detail">${cromoHTML(s, t, { tag: 'div' })}
      <div>
        ${s.text ? `<p style="margin-top:0">${esc(s.text)}</p>` : ''}
        <ul class="facts">
          <li>Tipo <b>${esc(KIND[s.kind] || s.kind)}</b></li>
          <li>Punto del sendero <b>km ${s.km.toLocaleString('es-ES')}</b></li>
          <li>Rareza <b>${TIERS[s.tier].label} · ${TIERS[s.tier].pts} pts</b></li>
          <li>Estado <b>${entry ? 'Conseguido el ' + esc(fmtDate(entry.t)) + (entry.demo ? ' (demo)' : '') : 'Por conseguir'}</b></li>
          ${s.ele ? `<li>Altitud <b>${esc(s.ele)} m</b></li>` : ''}
        </ul>
        ${s.note ? `<p class="muted" style="font-size:13px">${esc(s.note)}</p>` : ''}
        ${!entry && resting ? restNotice() : ''}
      </div>
    </div>
    <div class="dialog-actions">
      ${entry ? `<button class="btn" type="button" data-download="${id}">Descargar cromo</button>
                 <button class="btn btn-ghost" type="button" data-retake="${id}">Repetir foto</button>`
        : s.unlock === 'qr'
          ? `<button class="btn" type="button" data-demo="${id}">Simular QR de la tasca (demo)</button>`
          : `<button class="btn" type="button" data-here="${id}">Estoy aquí: conseguirlo</button>
             <button class="btn btn-ghost" type="button" data-demo="${id}">Simular visita (demo)</button>`}
      <a class="btn btn-ghost" href="${mapsLink(s)}" target="_blank" rel="noopener">Cómo llegar</a>
      <a class="btn btn-ghost" href="#/sendero/${t.id}" data-close>Ver álbum</a>
    </div>`;
  const d = $('#dlg-cromo');
  if (!d.open) d.showModal();
}

/* ---------- Conseguir cromo ---------- */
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
const head = title => `<div class="dialog-head"><div><span class="eyebrow">Conseguir cromo</span><h2 id="dlg-collect-title">${title}</h2></div><button class="dialog-close" type="button" data-close aria-label="Cerrar">×</button></div>`;

function locate() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Este navegador no puede compartir la ubicación.'));
    navigator.geolocation.getCurrentPosition(
      p => res({ lon: p.coords.longitude, lat: p.coords.latitude, acc: p.coords.accuracy }),
      e => rej(new Error(e.code === e.PERMISSION_DENIED ? 'Necesitamos permiso de ubicación. Actívalo en el navegador y vuelve a intentarlo.' : 'No se pudo obtener tu ubicación. Prueba al aire libre o con el GPS activado.')),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  });
}
function demoBox() {
  const opts = TRAILS.map(t => `<optgroup label="${esc(t.ref)} · ${esc(t.name)}">${allStops(t).filter(s => !got(s.id)).map(s => `<option value="${s.id}">${esc(stopName(s))} (${TIERS[s.tier].label})</option>`).join('')}</optgroup>`).join('');
  return `<div class="demo-box"><b>Modo demostración</b><p>Para enseñar la app sin estar en el sendero, elige una parada y simula que estás allí. Queda marcado como demo.</p>
    <label class="sr-only" for="demo-stop">Parada</label><select id="demo-stop">${opts}</select>
    <button class="btn btn-sm" type="button" data-demo-select>Simular visita</button></div>`;
}

async function startCollect(onlyId) {
  pending = null;
  openCollect(head('Buscando dónde estás…') + '<p class="status">Comprobando tu ubicación. Puede tardar unos segundos.</p>' + demoBox());
  let pos;
  try { pos = await locate(); }
  catch (err) { openCollect(head('No sabemos dónde estás') + `<p class="status">${esc(err.message)}</p>` + demoBox()); return; }
  const here = [pos.lon, pos.lat];
  const slack = Math.min(pos.acc, 50);
  const ranked = [...STOPS.values()].filter(({ s }) => s.unlock !== 'qr' && (!onlyId || s.id === onlyId))
    .map(e => ({ ...e, d: dist(here, [e.s.lon, e.s.lat]) })).sort((a, b) => a.d - b.d);
  const near = ranked.filter(e => e.d <= RADIUS + slack);
  if (!near.length) {
    const n = ranked[0];
    openCollect(head(onlyId ? 'Aún no estás allí' : 'No hay cromos aquí') +
      `<p>${n ? `El cromo ${onlyId ? '' : 'más cercano '}es <b>${esc(stopName(n.s))}</b> (${esc(n.t.ref)}), a <b>${fmtM(n.d)}</b>.` : ''} Hay que estar a menos de ${RADIUS} m.</p>
      <p class="muted" style="font-size:13px">Precisión de tu GPS: ±${Math.round(pos.acc)} m.</p>
      <div class="dialog-actions">${n ? `<a class="btn btn-sm" href="#/mapa/${n.t.id}" data-close>Ver en el mapa</a><a class="btn btn-ghost btn-sm" href="${mapsLink(n.s)}" target="_blank" rel="noopener">Cómo llegar</a>` : ''}</div>` + demoBox());
    return;
  }
  if (pos.acc > 120) toast(`GPS poco preciso (±${Math.round(pos.acc)} m). Si puedes, sal a cielo abierto.`);
  openCollect(head('¡Estás en una parada!') + `<ul class="near-list">${near.map(({ s, t, d }) => {
    const owned = got(s.id), rest = resting_(s);
    return `<li><div><b>${esc(stopName(s))}</b><small>${esc(t.ref)} · ${esc(t.name)} · a ${fmtM(d)}</small><br>${tierDots(s.tier)}</div>
      ${owned ? '<small>Ya lo tienes</small>' : rest ? `<button class="btn btn-ghost btn-sm" type="button" data-rest="${s.id}">Descansa</button>` : `<button class="btn btn-sm" type="button" data-photo="${s.id}">Hacer la foto</button>`}</li>`;
  }).join('')}</ul>`);
}

function showRest(id) {
  const { s, t } = STOPS.get(id);
  const alts = alternatives(t);
  openCollect(head('Este cromo está descansando') + restNotice() +
    `<p><b>${esc(stopName(s))}</b> es uno de los lugares más visitados de Madeira. Puedes volver antes de las ${REST.from}:00 o después de las ${REST.to}:00, o llevarte cromos que valen más cerca de aquí:</p>
    <ul class="near-list">${alts.map(({ x, d }) => `<li><div><b>${esc(x.ref)} · ${esc(x.name)}</b><small>Inicio a ${fmtM(d)} · ${allStops(x).length} cromos</small></div><a class="btn btn-sm" href="#/sendero/${x.id}" data-close>Ver</a></li>`).join('')}</ul>
    <div class="demo-box"><b>Modo demostración</b><p>Simula que es temprano para enseñar cómo se consigue igualmente.</p><button class="btn btn-sm" type="button" data-photo="${id}" data-demo-flag>Simular las 8:30</button></div>`);
}

async function openCamera(id, demo) {
  pending = { id, demo };
  photo = null;
  const { s, t } = STOPS.get(id);
  openCollect(head(esc(stopName(s))) + `
    <p style="margin-top:0">Hazte una foto contigo y el lugar. ${demo ? '<b>(Visita simulada)</b>' : ''}</p>
    <div class="camera-box"><video id="cam" playsinline muted autoplay></video><canvas id="shot" hidden></canvas>
      <div class="camera-frame"><span>${esc(t.ref)} · ${esc(stopName(s))}</span></div></div>
    <p class="status" id="cam-status" role="status">Abriendo la cámara…</p>
    <div class="camera-actions" id="cam-actions">
      <button class="btn btn-ghost btn-sm" type="button" data-flip>Girar cámara</button>
      <button class="shutter" type="button" data-shoot aria-label="Hacer la foto"></button>
      ${demo ? '<label class="btn btn-ghost btn-sm">Elegir foto<input type="file" accept="image/*" id="pick" hidden></label>' : '<span style="width:110px"></span>'}
    </div>
    <div class="dialog-actions" id="save-actions" hidden>
      <button class="btn" type="button" data-save>Guardar cromo</button>
      <button class="btn btn-ghost" type="button" data-again>Repetir</button>
    </div>
    <p class="muted" style="font-size:12px">Detente en un sitio seguro antes de usar la cámara. La foto solo se guarda en este dispositivo.</p>`);
  const pick = $('#pick');
  if (pick) pick.addEventListener('change', () => { const f = pick.files[0]; if (f) loadFile(f); });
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
    st.textContent = 'Cuando estés listo, pulsa el botón redondo.';
  } catch {
    st.textContent = pending?.demo ? 'No hay cámara disponible. En la demo puedes elegir una foto.' : 'Necesitamos la cámara para la foto. Revisa los permisos del navegador.';
  }
}
function stopCamera() { if (stream) { stream.getTracks().forEach(tr => tr.stop()); stream = null; } }
function toCromoPhoto(source, sw, sh, mirror) {
  // Recorte 4:5 centrado, 480×600, JPEG: suficiente para el álbum y ligero para el navegador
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
  if (!img) { img = document.createElement('img'); img.alt = 'Vista previa de tu foto'; box.insertBefore(img, box.querySelector('.camera-frame')); }
  img.src = dataUrl;
  $('#cam-actions').hidden = true;
  $('#save-actions').hidden = false;
  $('#cam-status').textContent = '¿Te gusta? Guárdala en tu cromo.';
}
function loadFile(f) {
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => { showShot(toCromoPhoto(img, img.naturalWidth, img.naturalHeight, false)); URL.revokeObjectURL(url); };
  img.onerror = () => { $('#cam-status').textContent = 'No se pudo abrir esa imagen.'; URL.revokeObjectURL(url); };
  img.src = url;
}

function saveCromo() {
  if (!pending || !photo) return;
  const { id, demo } = pending;
  const { s, t } = STOPS.get(id);
  const wasComplete = complete(t);
  album.stops[id] = { t: Date.now(), photo, demo: !!demo };
  let bonus = false;
  if (!wasComplete && complete(t) && !album.bonus[t.id]) { album.bonus[t.id] = Date.now(); bonus = true; }
  if (!persist()) { delete album.stops[id]; if (bonus) delete album.bonus[t.id]; return; }
  refreshPoints(); refreshMapData();
  openCollect(`<div class="reveal">${head('¡Nuevo cromo!')}
    ${cromoHTML(s, t, { tag: 'div' })}
    <p class="plus">+${TIERS[s.tier].pts} puntos</p>
    ${bonus ? `<div class="reward" style="text-align:left;margin:12px 0"><div class="reward-card unlocked">${bordadoSVG()}</div><div><h3>¡Álbum completo!</h3><p>Has conseguido todos los cromos de ${esc(t.ref)}. +${BONUS} puntos.</p></div></div>` : ''}
    <div class="dialog-actions" style="justify-content:center">
      <button class="btn" type="button" data-download="${id}">Descargar para compartir</button>
      <a class="btn btn-ghost" href="#/sendero/${t.id}" data-close>Ver álbum</a>
    </div></div>`);
  pending = null; photo = null;
  rerenderCurrent();
}
function rerenderCurrent() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  if (name === 'sendero') renderTrail(arg);
  if (name === 'album') renderAlbum();
  if (name === 'senderos') renderTrails();
  if (selected && !$('#trail-panel').hidden) renderPanel(trailById(selected));
}

/* Imagen del cromo para descargar o compartir (1080×1350, formato vertical de redes) */
async function downloadCromo(id) {
  const { s, t } = STOPS.get(id);
  const entry = album.stops[id];
  if (!entry) return;
  try { await Promise.all([document.fonts.load('60px "Young Serif"'), document.fonts.load('800 30px Raleway'), document.fonts.load('600 30px Raleway')]); } catch { /* usa la alternativa */ }
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = C.cream; x.fillRect(0, 0, W, H);
  x.fillStyle = { busy: C.paper, quiet: C.g1, hidden: C.g2, secret: C.g3 }[s.tier];
  x.fillRect(0, 0, W, 130);
  x.fillStyle = C.ink; x.font = '800 34px Raleway, sans-serif'; x.textBaseline = 'middle';
  x.fillText((t.island === 'Porto Santo' ? 'PORTO SANTO · ' : 'MADEIRA · ') + t.ref, 60, 66);
  x.textAlign = 'right'; x.fillText('Nº ' + s.n, W - 60, 66); x.textAlign = 'left';
  const img = new Image();
  await new Promise(r => { img.onload = r; img.onerror = r; img.src = entry.photo; });
  const px = 60, py = 160, pw = W - 120, ph = 860;
  x.save(); x.beginPath(); x.roundRect ? x.roundRect(px, py, pw, ph, 24) : x.rect(px, py, pw, ph); x.clip();
  const r = Math.max(pw / img.width, ph / img.height);
  x.drawImage(img, px + (pw - img.width * r) / 2, py + (ph - img.height * r) / 2, img.width * r, img.height * r);
  x.restore();
  x.fillStyle = C.ink; x.font = '800 28px Raleway, sans-serif';
  x.fillText((KIND[s.kind] || s.kind).toUpperCase() + ' · KM ' + s.km.toLocaleString('es-ES'), 60, 1070);
  x.font = '64px "Young Serif", Georgia, serif';
  let name = stopName(s); while (x.measureText(name).width > W - 120 && name.length > 4) name = name.slice(0, -2);
  x.fillText(name === stopName(s) ? name : name + '…', 60, 1145);
  x.font = '600 30px Raleway, sans-serif';
  x.fillText(`${t.name} · ${TIERS[s.tier].label} · ${fmtDate(entry.t)}`.slice(0, 60), 60, 1210);
  x.font = '800 24px Raleway, sans-serif'; x.globalAlpha = .8;
  x.fillText('MADEIRA TRAIL TALES' + (entry.demo ? ' · DEMO' : ''), 60, 1290); x.globalAlpha = 1;
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
  const file = new File([blob], `cromo-${s.n}.jpg`, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file], title: stopName(s) }); return; } catch { /* cancelado: se descarga */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('button, a, [data-cromo]');
  if (!el) return;
  const d = el.dataset;
  if (d.close !== undefined) { const dlg = el.closest('dialog'); if (dlg) dlg.close(); if (el.tagName === 'BUTTON') return; }
  if (d.action === 'collect') startCollect();
  else if (d.action === 'reset') {
    if (confirm('¿Vaciar tu álbum en este dispositivo? Se borrarán tus cromos y fotos.')) { album = { v: 2, stops: {}, bonus: {} }; persist(); refreshPoints(); refreshMapData(); renderAlbum(); }
  }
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
    if (!v || !v.videoWidth) { $('#cam-status').textContent = 'La cámara aún no está lista.'; return; }
    showShot(toCromoPhoto(v, v.videoWidth, v.videoHeight, facing === 'user'));
  }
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
$('#intro-toggle').addEventListener('click', e => {
  const box = $('#map-intro'), c = box.classList.toggle('collapsed');
  e.currentTarget.textContent = c ? 'Más' : 'Ocultar';
  e.currentTarget.setAttribute('aria-expanded', !c);
});
if (innerWidth <= 720) { $('#map-intro').classList.add('collapsed'); $('#intro-toggle').textContent = 'Más'; $('#intro-toggle').setAttribute('aria-expanded', 'false'); }

window.addEventListener('hashchange', route);
renderMapStats();
refreshPoints();
route();
