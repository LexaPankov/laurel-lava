/* Madeira Trail Tales — app shell, game logic and views. */
{
const M = window.MTT;
const st = M.store.load();
const $ = (q, r = document) => r.querySelector(q);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const app = $('#app');
let view = 'home', tab = 'route', map = null, mapLayers = null, watchId = null, lastFix = null, simFix = null;

/* ---------------- state helpers ---------------- */
const rulesOf = (exp) => Object.assign({}, M.defaultRules, exp.rules || {});
function es(id) {
  if (!st.exp[id]) st.exp[id] = { chapters: {}, missions: {}, rewards: {}, completedAt: null };
  return st.exp[id];
}
function save() { M.store.save(); renderTop(); }
function isWeekday(exp) {
  if (st.demoMode && st.simDay !== 'auto') return st.simDay === 'weekday';
  return rulesOf(exp).weekdayBonusDays.includes(new Date().getDay());
}
function totals() {
  let earned = 0, spent = 0, community = 0;
  for (const id in st.exp) {
    const e = st.exp[id];
    for (const c of Object.values(e.chapters)) earned += (c.points || 0) + (c.bonus || 0);
    for (const m of Object.values(e.missions)) { earned += m.points; community += m.points; }
    for (const r of Object.values(e.rewards)) spent += r.cost;
  }
  return { earned, spent, balance: earned - spent, community };
}
function chState(exp, ch) {
  const c = es(exp.id).chapters[ch.id];
  return !c ? 'locked' : c.completedAt ? 'completed' : 'unlocked';
}
function log(text) { st.log.unshift({ at: Date.now(), text }); st.log = st.log.slice(0, 40); }
function toast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3400);
}

/* ---------------- game logic ---------------- */
function checkIn(exp, ch, how, distM) {
  const e = es(exp.id);
  if (e.chapters[ch.id]) { toast(`Chapter ${ch.n} is already unlocked. No extra points for repeat visits.`); return false; }
  const r = rulesOf(exp), wk = isWeekday(exp);
  const bonus = wk ? Math.round(r.chapterPoints * (r.weekdayBonusMultiplier - 1)) : 0;
  e.chapters[ch.id] = { unlockedAt: Date.now(), points: r.chapterPoints, bonus, how, distM: Math.round(distM) };
  log(`Unlocked chapter ${ch.n} “${ch.title}” (${how === 'demo' ? 'demo arrival' : 'GPS'}): +${r.chapterPoints}${bonus ? ` +${bonus} weekday bonus` : ''}`);
  for (const m of exp.missions.filter((m) => m.chapter === ch.id && m.verify === 'weekday')) {
    if (wk && !e.missions[m.id]) { e.missions[m.id] = { at: Date.now(), points: m.points }; log(`Mission “${m.title}”: +${m.points}`); }
  }
  save();
  toast(`Chapter ${ch.n} unlocked: +${r.chapterPoints + bonus} points${bonus ? ' (weekday bonus included)' : ''}. Story filter ready.`);
  render(); openChapter(exp, ch);
  return true;
}
function completeChapter(exp, ch) {
  const c = es(exp.id).chapters[ch.id];
  if (!c || c.completedAt) return;
  c.completedAt = Date.now(); log(`Completed chapter ${ch.n} with a story photo`);
  checkFinished(exp); save();
}
function checkFinished(exp) {
  const e = es(exp.id);
  if (!e.completedAt && exp.chapters.every((ch) => e.chapters[ch.id] && e.chapters[ch.id].completedAt)) {
    e.completedAt = Date.now(); log(`Badge earned: ${exp.badge.name}`);
    setTimeout(() => toast(`Story complete! Badge earned: ${exp.badge.name}`), 600);
  }
}
function doMission(exp, m, detail) {
  const e = es(exp.id);
  if (e.missions[m.id]) { toast('Already completed. Each mission counts once.'); return; }
  e.missions[m.id] = { at: Date.now(), points: m.points, detail: detail || null };
  log(`Mission “${m.title}”${detail ? ` (${detail})` : ''}: +${m.points}`);
  save(); toast(`Mission complete: +${m.points} points, added to the community goal`); render();
}
function verifyCode(exp, m, code) {
  // Prototype check only: production must verify codes server-side, one per visitor.
  if (String(code).trim().toUpperCase() === m.demoCode) doMission(exp, m, 'code verified');
  else toast('That code is not valid for this mission.');
}
function redeem(exp, r) {
  const e = es(exp.id);
  if (e.rewards[r.id]) return;
  if (totals().balance < r.cost) { toast('Not enough points yet.'); return; }
  const code = 'SIM-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  e.rewards[r.id] = { at: Date.now(), cost: r.cost, code };
  log(`Redeemed “${r.title}” for ${r.cost} points (simulated voucher ${code})`);
  save(); render();
}

/* ---------------- location ---------------- */
function handleFix(exp, lat, lon, acc, how) {
  const fix = { lat, lon, acc, how };
  if (how === 'demo') simFix = fix; else lastFix = fix;
  updateMe(fix);
  const r = rulesOf(exp);
  let near = null;
  for (const ch of exp.chapters) {
    const n = M.nearestPoint(ch, lat, lon);
    if (!near || n.d < near.d) near = { ch, ...n };
  }
  const msg = $('#gpsmsg');
  if (how === 'gps' && acc > r.gpsMaxAccuracyM) { if (msg) msg.textContent = `GPS accuracy is ${Math.round(acc)} m. Waiting for a better fix (under ${r.gpsMaxAccuracyM} m).`; return; }
  const radius = near.ch.radiusM || r.defaultUnlockRadiusM;
  if (msg) msg.textContent = `${how === 'demo' ? 'Simulated position. ' : `GPS ±${Math.round(acc)} m. `}Nearest: chapter ${near.ch.n} “${near.ch.title}”, ${fmtDist(near.d)} away (unlocks within ${radius} m).`;
  if (near.d <= radius && !es(exp.id).chapters[near.ch.id]) checkIn(exp, near.ch, how, near.d);
}
const fmtDist = (d) => (d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`);
function startGps(exp) {
  const msg = $('#gpsmsg');
  if (!('geolocation' in navigator)) { msg.textContent = 'This browser has no geolocation. Turn on Demo mode to simulate visits.'; return; }
  if (!window.isSecureContext) { msg.textContent = 'GPS needs HTTPS or localhost. Turn on Demo mode to simulate visits.'; return; }
  msg.textContent = 'Asking for your location…';
  stopGps();
  watchId = navigator.geolocation.watchPosition(
    (p) => handleFix(exp, p.coords.latitude, p.coords.longitude, p.coords.accuracy, 'gps'),
    (err) => {
      msg.textContent = err.code === 1 ? 'Location permission denied. You can still play with Demo mode.' : 'Location unavailable right now. Try outdoors, or use Demo mode.';
      stopGps(); renderGpsBtn();
    },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
  );
  renderGpsBtn();
}
function stopGps() { if (watchId !== null) navigator.geolocation.clearWatch(watchId); watchId = null; }
function renderGpsBtn() { const b = $('#gpsbtn'); if (b) b.textContent = watchId !== null ? 'Stop GPS' : 'Check in with GPS'; }
function simulateArrival(exp, ch, pt) {
  // ~20 m north of the point, then the same proximity logic as real GPS
  handleFix(exp, pt.lat + 0.00018, pt.lon, 10, 'demo');
}

/* ---------------- top bar ---------------- */
function renderTop() {
  const t = totals();
  $('#ptsval').textContent = t.balance;
  $('#demo').checked = !!st.demoMode;
  document.body.classList.toggle('demo-on', !!st.demoMode);
  $('#simday').value = st.simDay;
}
$('#demo').addEventListener('change', (e) => { st.demoMode = e.target.checked; if (!st.demoMode) st.simDay = 'auto'; save(); render(); toast(st.demoMode ? 'Demo mode on: arrivals and codes can be simulated.' : 'Demo mode off: real GPS only.'); });
$('#simday').addEventListener('change', (e) => { st.simDay = e.target.value; save(); render(); });
$('#home').addEventListener('click', () => go('home'));

/* ---------------- navigation ---------------- */
function go(v, t) {
  if (v === 'home') { st.selected = null; stopGps(); }
  else st.selected = v;
  view = v; tab = t || 'route'; save(); render(); window.scrollTo(0, 0);
}
document.querySelector('.tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const exp = M.getExperience(st.selected);
  if (b.dataset.tab === 'home') return go('home');
  if (!exp) return;
  if (b.dataset.tab === 'camera') return openCamera(exp);
  tab = b.dataset.tab; render(); window.scrollTo(0, 0);
});

/* ---------------- views ---------------- */
const scene = $('#scene-tpl').innerHTML;
async function render() {
  const exp = st.selected ? M.getExperience(st.selected) : null;
  document.querySelector('.tabs').classList.toggle('hidden', !exp);
  if (!exp) return renderHome();
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.tab === tab)));
  if (tab === 'rewards') return renderRewards(exp);
  if (tab === 'storybook') return renderStorybook(exp);
  if (tab === 'community') return renderCommunity(exp);
  return renderExperience(exp);
}

async function renderHome() {
  if (map) { map.remove(); map = null; }
  const exps = M.getExperiences();
  const now = new Date();
  const crowd = await Promise.all(exps.map((e) => M.crowd.getLevel(e, now)));
  const rows = exps.map((e, i) => ({ e, c: crowd[i] }));
  const order = { low: 0, moderate: 1, high: 2, full: 3 };
  rows.sort((a, b) => (a.e.status === 'playable' ? 0 : 1) - (b.e.status === 'playable' ? 0 : 1) || order[a.c.level] - order[b.c.level]);
  const rec = rows.find((r) => r.e.status === 'playable' && (r.c.level === 'low' || r.c.level === 'moderate'));
  app.innerHTML = `
  <section class="hero"><div style="position:absolute;inset:0">${scene}</div>
    <div class="txt"><span class="chip">i-DEMO Hackathon 2026 · Play Madeira</span>
      <h1>Choose your character, walk the other trails</h1>
      <p>Story chapters unlock on lesser-known trails. Earn points for community actions and spend them at local businesses.</p></div></section>
  <section class="band"><div class="wrap">
    <h2>Story experiences</h2>
    <p class="muted small">Sorted by how quiet each trail is right now. Crowd levels: ${esc(M.crowd.name)}.</p>
    <div class="grid">${rows.map(({ e, c }) => expCard(e, c, rec && rec.e === e)).join('')}</div>
  </div></section>`;
  app.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => go(b.dataset.open)));
}
function expCard(e, c, isRec) {
  const prog = e.chapters.length ? `${Object.keys(es(e.id).chapters).length}/${e.chapters.length} chapters` : '';
  return `<article class="card exp-card">
    <div class="art">${scene}</div>
    <div class="body">
      <div class="row" style="margin:0;gap:6px">${isRec ? '<span class="tag rec">Recommended now</span>' : ''}
        <span class="tag ${c.level}">${levelText(c.level)}</span><span class="tag demo">Demo data</span>
        ${e.status === 'draft' ? '<span class="tag">In development</span>' : ''}</div>
      <span class="muted small">${esc(e.character)}</span>
      <h3>${esc(e.title)}</h3>
      <span class="small"><b>${esc(e.trail)}</b></span>
      <p class="small muted" style="margin:0">${esc(e.summary)}</p>
      <div class="actions">${e.status === 'playable'
        ? `<button class="btn gold" data-open="${e.id}">${prog && !prog.startsWith('0/') ? 'Continue' : 'Start'} the story</button><span class="muted small" style="align-self:center">${prog}</span>`
        : '<button class="btn ghost" disabled>Route data coming from the team</button>'}</div>
    </div></article>`;
}
const levelText = (l) => ({ low: 'Quiet now', moderate: 'Moderate now', high: 'Busy now', full: 'At capacity' }[l]);

async function flowPanel(exp) {
  const now = new Date();
  const today = await M.crowd.getLevel(exp, now);
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now); d.setDate(now.getDate() + i); d.setHours(12, 0, 0, 0);
    week.push({ d, c: await M.crowd.getLevel(exp, d) });
  }
  const r = rulesOf(exp), wk = isWeekday(exp);
  const col = { low: '#2f8f4e', moderate: '#f0a43a', high: '#d4471f', full: '#8a1f0a' };
  const busy = today.level === 'high' || today.level === 'full';
  return `<div class="card flow">
    <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
      <h3>When to go</h3><span class="tag demo">${esc(today.source)}</span></div>
    <div><span class="tag ${today.level}">${levelText(today.level)}</span>
      <span class="small muted">about ${today.visitorsPerHour} of ${today.capacityPerHour} visitors per hour (demo capacity)</span></div>
    <div class="week">${week.map(({ d, c }, i) => `<div class="${i === 0 ? 'today' : ''}" title="${levelText(c.level)}">${DAYS[d.getDay()]}<i style="background:${col[c.level]}"></i></div>`).join('')}</div>
    ${busy ? `<div class="notice">Busy now. Please pick a weekday slot instead: the park is quiet Monday to Friday and weekday check-ins earn +${Math.round((r.weekdayBonusMultiplier - 1) * 100)}% points.</div>` : ''}
    <div class="notice gold">${wk ? `<b>Weekday bonus active:</b> chapter check-ins today earn +${Math.round((r.weekdayBonusMultiplier - 1) * 100)}% points.` : `<b>Weekend:</b> local families use the picnic park. Come back on a weekday for +${Math.round((r.weekdayBonusMultiplier - 1) * 100)}% points.`}${st.demoMode && st.simDay !== 'auto' ? ' (simulated day)' : ''}</div>
  </div>`;
}

async function renderExperience(exp) {
  const e = es(exp.id);
  const done = exp.chapters.filter((c) => chState(exp, c) !== 'locked').length;
  const flow = await flowPanel(exp);
  app.innerHTML = `
  <section class="hero"><div style="position:absolute;inset:0">${scene}</div>
    <div class="txt"><button class="chip" id="allStories" style="cursor:pointer">← All stories</button> <span class="chip">${esc(exp.character)}</span>
      <h1>${esc(exp.title)}</h1><p>${esc(exp.summary)}</p>
      <div class="row"><a class="btn gold" href="#route">See the route</a><button class="btn ghost" style="color:#fff;border-color:rgba(255,255,255,.6)" id="camBtn">Open story camera</button></div>
      <div class="stats">${exp.facts.map((f) => `<span><b>${esc(f.value)}</b>${esc(f.label)}</span>`).join('')}</div></div></section>
  <section class="band"><div class="wrap layout">
    <div>
      <h2 id="route">The route</h2>
      <p class="muted small" style="margin-top:0">${esc(exp.durationText)}.</p>
      <div id="map" class="map" role="region" aria-label="Route map"></div>
      <div class="legend"><span><i style="background:#5d6b63"></i>Locked</span><span><i style="background:var(--gold)"></i>Unlocked</span><span><i style="background:var(--ok)"></i>Completed</span><span><i style="border:2px dashed var(--soft)"></i>Estimated position</span></div>
      <p class="map-note" id="mapnote">${esc(exp.routeNote)} Only the São Vicente caves position is confirmed.${st.demoMode ? ' <b>Demo mode:</b> tap the map to move your simulated position.' : ''}</p>
      <div class="gps"><button class="btn" id="gpsbtn">Check in with GPS</button>
        ${st.demoMode ? '<span class="tag demo">Demo mode: use “Simulate arrival” in a chapter, or tap the map</span>' : ''}
        <div class="msg" id="gpsmsg" aria-live="polite">Chapters unlock when you are within their radius.</div></div>
      <h2 style="margin-top:28px">Chapters <span class="muted" style="font-size:18px">${done}/${exp.chapters.length} unlocked</span></h2>
      <div class="chapters">${exp.chapters.map((ch) => {
        const s = chState(exp, ch);
        return `<button class="ch ${s}" data-ch="${ch.id}"><span class="num">${ch.n}</span><span><b>${esc(ch.title)}</b><span class="small muted">${esc(ch.place)}</span></span>
          <span class="st">${s === 'locked' ? 'Locked' : s === 'unlocked' ? 'Take the photo' : 'Completed'}</span></button>`;
      }).join('')}</div>
    </div>
    <aside class="side" style="display:grid;gap:16px;align-content:start">
      ${flow}
      ${progressCard(exp)}
      <div class="card"><h3>Why this trail</h3><p class="small" style="margin-bottom:0">${esc(exp.whyAlternative)}</p></div>
      <div class="card"><h3>Before you go</h3><ul class="small" style="padding-left:18px;margin-bottom:0">${exp.safety.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
    </aside>
  </div></section>`;
  app.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => openChapter(exp, exp.chapters.find((c) => c.id === b.dataset.ch))));
  $('#gpsbtn').addEventListener('click', () => (watchId !== null ? (stopGps(), renderGpsBtn()) : startGps(exp)));
  $('#camBtn').addEventListener('click', () => openCamera(exp));
  $('#allStories').addEventListener('click', () => go('home'));
  renderGpsBtn();
  initMap(exp);
}
function progressCard(exp) {
  const t = totals(), e = es(exp.id);
  const comp = exp.chapters.filter((c) => chState(exp, c) === 'completed').length;
  return `<div class="card"><h3>Your progress</h3>
    <div class="row" style="align-items:baseline;gap:6px"><span class="big">${t.balance}</span><span class="muted">points to spend</span></div>
    <p class="small muted" style="margin:6px 0 10px">${comp}/${exp.chapters.length} chapters completed with a story photo.</p>
    <div class="bar"><i style="width:${(comp / exp.chapters.length) * 100}%"></i></div>
    ${e.completedAt ? `<p class="small" style="margin-bottom:0"><b>Badge earned: ${esc(exp.badge.name)}</b></p>` : ''}
    <div class="row"><button class="btn small ghost" onclick="document.querySelector('[data-tab=storybook]').click()">Open Storybook</button><button class="btn small ghost" onclick="document.querySelector('[data-tab=rewards]').click()">Missions and rewards</button></div></div>`;
}

/* ---------------- map ---------------- */
function pinIcon(exp, ch, pt) {
  return L.divIcon({ className: '', html: `<div class="pin ${chState(exp, ch)} ${pt.status === 'estimate' ? 'est' : ''}">${ch.n}</div>`, iconSize: [34, 34], iconAnchor: [17, 17] });
}
function initMap(exp) {
  if (map) { map.remove(); map = null; }
  if (!window.L) { $('#map').innerHTML = '<p style="padding:16px">Map library failed to load.</p>'; return; }
  map = L.map('map', { scrollWheelZoom: false }).setView(exp.mapCenter, exp.mapZoom);
  const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
  let warned = false;
  tiles.on('tileerror', () => { if (warned) return; warned = true; const n = $('#mapnote'); if (n) n.insertAdjacentHTML('beforeend', ' Map tiles could not load here (offline or sandboxed preview); markers and unlocking still work.'); });
  mapLayers = L.layerGroup().addTo(map);
  const seq = [];
  for (const ch of exp.chapters) for (const pt of ch.points) {
    seq.push([pt.lat, pt.lon]);
    L.circle([pt.lat, pt.lon], { radius: ch.radiusM || rulesOf(exp).defaultUnlockRadiusM, color: '#f0a43a', weight: 1.5, fillOpacity: 0.08, dashArray: pt.status === 'estimate' ? '5 6' : null }).addTo(mapLayers);
    const m = L.marker([pt.lat, pt.lon], { icon: pinIcon(exp, ch, pt), title: `${ch.n}. ${ch.title}` }).addTo(mapLayers);
    m.bindPopup(`<b>${ch.n}. ${esc(ch.title)}</b><br>${esc(pt.label)}<br><i>${pt.status === 'confirmed' ? 'Confirmed position' : 'Estimated position, not for navigation'}</i><br><a href="#" data-pop="${ch.id}">Open chapter</a>`);
    m.on('popupopen', (ev) => { const a = ev.popup.getElement().querySelector('[data-pop]'); a && a.addEventListener('click', (x) => { x.preventDefault(); openChapter(exp, ch); }); });
  }
  L.polyline(seq, { color: '#173d22', weight: 3, dashArray: '2 8', opacity: 0.8 }).addTo(mapLayers);
  map.fitBounds(L.latLngBounds(seq).pad(0.15));
  map.on('click', (ev) => { if (st.demoMode) handleFix(exp, ev.latlng.lat, ev.latlng.lng, 10, 'demo'); });
  const f = simFix || lastFix; if (f) updateMe(f);
}
let meMarker = null;
function updateMe(f) {
  if (!map) return;
  const icon = L.divIcon({ className: '', html: `<div class="me ${f.how === 'demo' ? 'sim' : ''}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
  if (meMarker && map.hasLayer(meMarker)) meMarker.setLatLng([f.lat, f.lon]).setIcon(icon);
  else meMarker = L.marker([f.lat, f.lon], { icon, title: f.how === 'demo' ? 'Simulated position' : 'You are here', zIndexOffset: 1000 }).addTo(map);
}

/* ---------------- chapter sheet ---------------- */
function sheet(html) {
  closeSheet();
  const s = document.createElement('div'); s.className = 'sheet'; s.id = 'sheet';
  s.innerHTML = `<div class="panel" role="dialog" aria-modal="true"><button class="x" aria-label="Close">×</button>${html}</div>`;
  s.addEventListener('click', (e) => { if (e.target === s || e.target.closest('.x')) closeSheet(); });
  document.body.appendChild(s); return s;
}
function closeSheet() { const s = $('#sheet'); if (s) s.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSheet(); M.camera.close(); } });

function openChapter(exp, ch) {
  const s = chState(exp, ch), c = es(exp.id).chapters[ch.id];
  const F = M.filters[ch.filter];
  const pos = lastFix || simFix;
  const missions = exp.missions.filter((m) => m.chapter === ch.id);
  const el = sheet(`
    <span class="tag ${s === 'locked' ? '' : s === 'unlocked' ? 'moderate' : 'low'}">Chapter ${ch.n} · ${s === 'locked' ? 'Locked' : s === 'unlocked' ? 'Unlocked' : 'Completed'}</span>
    <h2>${esc(ch.title)}</h2><p class="muted small" style="margin:0">${esc(ch.place)}</p>
    ${ch.notice ? `<div class="notice">${esc(ch.notice)}</div>` : ''}
    ${s === 'locked'
      ? `<p>Walk to this stop to unlock its story and the <b>${esc(F.name)}</b> filter.</p>`
      : `<p>${esc(ch.story)}</p><p class="tiny muted">Source: ${esc(ch.source)}</p>`}
    <dl class="kv">${ch.points.map((p) => `<dt>${esc(p.label)}</dt><dd>${p.status === 'confirmed' ? 'Confirmed position' : 'Estimated position'}${pos ? ` · ${fmtDist(M.distanceM(pos.lat, pos.lon, p.lat, p.lon))} from ${pos.how === 'demo' ? 'simulated position' : 'you'}` : ''} · <a href="https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}" target="_blank" rel="noopener">Google Maps</a></dd>`).join('')}
      <dt>Unlock radius</dt><dd>${ch.radiusM || rulesOf(exp).defaultUnlockRadiusM} m</dd>
      ${c ? `<dt>Points</dt><dd>${c.points}${c.bonus ? ` + ${c.bonus} weekday bonus` : ''} (${c.how === 'demo' ? 'demo arrival' : 'GPS check-in'})</dd>` : ''}</dl>
    <div class="row">
      ${s === 'locked' && st.demoMode ? ch.points.map((p, i) => `<button class="btn gold" data-sim="${i}">Simulate arrival${ch.points.length > 1 ? `: ${esc(p.label.split(' (')[0])}` : ''}</button>`).join('') : ''}
      ${s === 'locked' && !st.demoMode ? '<button class="btn" data-gps>Check in with GPS</button>' : ''}
      ${s !== 'locked' ? `<button class="btn gold" data-cam>Open ${esc(F.name)} filter</button>` : ''}
    </div>
    ${s === 'locked' && !st.demoMode ? '<p class="tiny muted">Judging remotely? Turn on Demo mode at the top to simulate arrival.</p>' : ''}
    ${missions.length ? `<h3 style="margin-top:20px">Community actions here</h3><div class="list" style="margin-top:8px">${missions.map((m) => missionRow(exp, m, s !== 'locked')).join('')}</div>` : ''}`);
  el.querySelectorAll('[data-sim]').forEach((b) => b.addEventListener('click', () => { closeSheet(); simulateArrival(exp, ch, ch.points[+b.dataset.sim]); }));
  const g = el.querySelector('[data-gps]'); g && g.addEventListener('click', () => { closeSheet(); tab = 'route'; render().then(() => startGps(exp)); });
  const cb = el.querySelector('[data-cam]'); cb && cb.addEventListener('click', () => { closeSheet(); openCamera(exp, ch.filter); });
  bindMissions(el, exp, () => openChapter(exp, ch));
}

function missionRow(exp, m, available) {
  const done = es(exp.id).missions[m.id];
  let action = '';
  if (done) action = `<span class="tag low">Done · +${m.points}</span>`;
  else if (!available) action = '<span class="tag">Unlock the chapter first</span>';
  else if (m.verify === 'weekday') action = '<span class="tag">Automatic on a weekday check-in</span>';
  else if (m.verify === 'self') action = m.options
    ? m.options.map((o) => `<button class="btn small" data-m="${m.id}" data-detail="${esc(o)}">${esc(o.split(' (')[0])}</button>`).join(' ')
    : `<button class="btn small" data-m="${m.id}">I found it</button>`;
  else action = `<button class="btn small" data-code="${m.id}">Enter code</button>`;
  return `<div class="item ${done ? 'done' : ''}"><span><b>${esc(m.title)}</b> · ${m.points} pts</span><span style="display:flex;gap:6px;flex-wrap:wrap">${action}</span>
    <span class="meta">${esc(m.text)}${m.verify === 'self' ? ' Honour system.' : ''}</span>
    <div class="row hidden" data-codebox="${m.id}" style="grid-column:1/-1;margin-top:4px"><input type="text" placeholder="Code from the organiser or business" aria-label="Verification code" autocapitalize="characters">
      <button class="btn small" data-verify="${m.id}">Verify</button>
      ${'BarcodeDetector' in window ? `<button class="btn small ghost" data-scan="${m.id}">Scan QR</button>` : ''}
      ${st.demoMode ? `<button class="btn small gold" data-democode="${m.id}">Use demo code</button>` : ''}</div></div>`;
}
function bindMissions(root, exp, refresh) {
  const find = (id) => exp.missions.find((m) => m.id === id);
  root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { doMission(exp, find(b.dataset.m), b.dataset.detail); refresh(); }));
  root.querySelectorAll('[data-code]').forEach((b) => b.addEventListener('click', () => { root.querySelector(`[data-codebox="${b.dataset.code}"]`).classList.remove('hidden'); b.remove(); }));
  root.querySelectorAll('[data-verify]').forEach((b) => b.addEventListener('click', () => { verifyCode(exp, find(b.dataset.verify), b.parentElement.querySelector('input').value); refresh(); }));
  root.querySelectorAll('[data-democode]').forEach((b) => b.addEventListener('click', () => { const m = find(b.dataset.democode); b.parentElement.querySelector('input').value = m.demoCode; verifyCode(exp, m, m.demoCode); refresh(); }));
  root.querySelectorAll('[data-scan]').forEach((b) => b.addEventListener('click', () => scanQr(exp, find(b.dataset.scan), refresh)));
}
/* QR scanning with the native BarcodeDetector (Chrome on Android). */
async function scanQr(exp, m, refresh) {
  let stream;
  const s = sheet(`<h2>Scan the QR code</h2><p class="small muted">Point the camera at the code shown by the organiser or business.</p><video playsinline muted style="width:100%;border-radius:12px;background:#000"></video>`);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = s.querySelector('video'); v.srcObject = stream; await v.play();
    const det = new BarcodeDetector({ formats: ['qr_code'] });
    const tick = async () => {
      if (!document.body.contains(v)) return stream.getTracks().forEach((t) => t.stop());
      const codes = await det.detect(v).catch(() => []);
      if (codes.length) { stream.getTracks().forEach((t) => t.stop()); closeSheet(); verifyCode(exp, m, codes[0].rawValue); refresh(); return; }
      setTimeout(tick, 250);
    };
    tick();
  } catch (e) { s.querySelector('p').textContent = 'Camera unavailable. Type the code instead.'; }
}

/* ---------------- rewards view ---------------- */
function renderRewards(exp) {
  if (map) { map.remove(); map = null; }
  const t = totals(), e = es(exp.id), g = exp.communityGoal;
  const pctBase = Math.min(100, (g.demoBaseline / g.target) * 100), pctYou = Math.min(100 - pctBase, (t.community / g.target) * 100);
  app.innerHTML = `<section class="band"><div class="wrap layout">
    <div style="display:grid;gap:18px;align-content:start">
      <div class="card"><h2>Your points</h2>
        <div class="row" style="align-items:baseline;gap:8px"><span class="big">${t.balance}</span><span class="muted">to spend</span></div>
        <p class="small muted" style="margin:6px 0 0">${t.earned} earned · ${t.spent} spent · chapters, weekday bonus and community actions each count once.</p></div>
      <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Community goal</h3><span class="tag demo">Demo data</span></div>
        <p style="margin:6px 0"><b>${esc(g.title)}</b></p>
        <div class="bar you" style="display:flex"><i style="width:${pctBase}%"></i><i style="width:${pctYou}%"></i></div>
        <p class="small muted" style="margin:8px 0 0">${(g.demoBaseline + t.community).toLocaleString('en')} of ${g.target.toLocaleString('en')} points. Your community actions add <b style="color:var(--lava)">${t.community}</b>; the rest is a simulated baseline of other visitors. ${esc(g.note)}</p></div>
      <div class="card"><h3>Community actions</h3><p class="small muted" style="margin-top:4px">Gift to the community: each action counts once and goes to the shared goal.</p>
        <div class="list" id="missions">${exp.missions.map((m) => {
          const ch = exp.chapters.find((c) => c.id === m.chapter);
          return missionRow(exp, m, chState(exp, ch) !== 'locked').replace('<span class="meta">', `<span class="meta">Chapter ${ch.n} · `);
        }).join('')}</div></div>
    </div>
    <aside class="side" style="display:grid;gap:18px;align-content:start">
      <div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>Rewards in São Vicente</h3><span class="tag demo">Simulated</span></div>
        <p class="small muted" style="margin-top:4px">No business partnership is confirmed yet. Vouchers below are examples for the demo.</p>
        <div class="list">${exp.rewards.map((r) => {
          const red = e.rewards[r.id];
          return `<div class="item ${red ? 'done' : ''}"><span><b>${esc(r.title)}</b></span>
            ${red ? `<span class="tag low">Voucher ${esc(red.code)}</span>` : `<button class="btn small gold" data-redeem="${r.id}" ${t.balance < r.cost ? 'disabled' : ''}>${r.cost} pts</button>`}
            <span class="meta">${esc(r.where)}${red ? ' · show this simulated voucher at the counter' : ''}</span></div>`;
        }).join('')}</div></div>
      <div class="card badge-card">${medal(!!e.completedAt)}<div><h3>${esc(exp.badge.name)}</h3><p class="small muted" style="margin:4px 0 0">${e.completedAt ? esc(exp.badge.text) : 'Complete all five chapters with a story photo to earn this badge.'}</p></div></div>
      <div class="card"><h3>Activity</h3>${st.log.length ? `<ul class="small" style="padding-left:18px">${st.log.slice(0, 12).map((l) => `<li>${esc(l.text)}</li>`).join('')}</ul>` : '<p class="small muted">Nothing yet. Unlock your first chapter.</p>'}
        <button class="btn small ghost" id="reset">Reset all progress</button></div>
    </aside></div></section>`;
  bindMissions(app, exp, render);
  app.querySelectorAll('[data-redeem]').forEach((b) => b.addEventListener('click', () => redeem(exp, exp.rewards.find((r) => r.id === b.dataset.redeem))));
  $('#reset').addEventListener('click', () => {
    const s = sheet('<h2>Reset progress?</h2><p>This clears chapters, missions, points and vouchers on this device.</p><div class="row"><button class="btn lava" id="yes">Reset</button><button class="btn ghost" id="no">Cancel</button></div>');
    s.querySelector('#no').onclick = closeSheet;
    s.querySelector('#yes').onclick = () => { const d = st.demoMode; M.store.reset(); M.photos.clear(); st.demoMode = d; st.selected = exp.id; simFix = null; save(); closeSheet(); render(); toast('Progress reset.'); };
  });
}
function medal(on) {
  return `<svg class="medal" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="33" fill="${on ? '#f0a43a' : '#8a958d'}"/><circle cx="36" cy="36" r="26" fill="${on ? '#173d22' : '#5d6b63'}"/>
    <g fill="${on ? '#6cc07a' : '#a9b3ab'}">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${24 + i * 2}" cy="${46 - i * 5}" rx="7" ry="3" transform="rotate(${-50 + i * 8} ${24 + i * 2} ${46 - i * 5})"/><ellipse cx="${48 - i * 2}" cy="${46 - i * 5}" rx="7" ry="3" transform="rotate(${50 - i * 8} ${48 - i * 2} ${46 - i * 5})"/>`).join('')}</g>
    <path d="M30 50 q6 -8 12 0" stroke="${on ? '#d4471f' : '#8a958d'}" stroke-width="4" fill="none"/></svg>`;
}

/* ---------------- camera ---------------- */
function openCamera(exp, filterId) {
  const list = exp.chapters.map((ch) => ({ id: ch.filter, unlocked: chState(exp, ch) !== 'locked' }));
  if (!list.some((f) => f.unlocked)) { toast(st.demoMode ? 'Unlock a chapter first: open chapter 1 and simulate arrival.' : 'Unlock a chapter first: filters open at each stop.'); return; }
  M.camera.open(list, filterId, async (blob, F) => {
    M.camera.close();
    const ch = exp.chapters.find((c) => c.filter === F.id);
    await M.photos.put(exp.id, ch.id, blob, F.id);
    completeChapter(exp, ch);
    const url = URL.createObjectURL(blob);
    const name = `laurel-and-lava-chapter-${ch.n}.jpg`;
    const s = sheet(`<h2>Chapter ${ch.n} photo</h2><p class="small muted" style="margin:4px 0 0">Saved to your Storybook.</p><img class="shot" src="${url}" alt="Your photo with the ${esc(F.name)} filter">
      <div class="row"><button class="btn gold" id="share">Share</button><a class="btn" href="${url}" download="${name}">Download</a>
        <button class="btn ghost" id="book">Open Storybook</button><button class="btn ghost" id="again">Take another</button></div>
      <p class="tiny muted">${shareHint()}</p>`);
    s.querySelector('#share').addEventListener('click', () => shareBlob(blob, name, `Chapter ${ch.n}: ${ch.title} · ${exp.title} · Madeira Trail Tales`));
    s.querySelector('#again').addEventListener('click', () => { closeSheet(); openCamera(exp, F.id); });
    s.querySelector('#book').addEventListener('click', () => { closeSheet(); tab = 'storybook'; render(); window.scrollTo(0, 0); });
    render();
    toast(`Chapter ${ch.n} completed. Photo added to your Storybook.`);
  });
}

/* ---------------- sharing ---------------- */
const canShareFiles = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/jpeg' })], 'x.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; } };
const shareHint = () => canShareFiles()
  ? 'Share opens your phone’s share sheet: pick Instagram (Stories or Feed), WhatsApp or any app. Nothing is uploaded by this app.'
  : 'This browser cannot share files directly: download the image, then post it on Instagram or any app. If the download does not start, press and hold the image.';
async function shareBlob(blob, name, text) {
  const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
  if (canShareFiles()) {
    try { await navigator.share({ files: [file], title: 'Madeira Trail Tales', text }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  toast('Image downloaded. Post it from your gallery on Instagram or any app.');
}

/* Artwork for locked pages, artifacts and sample posts: the chapter filter
 * rendered on a forest background (no external images). */
const artCache = {};
function filterArt(filterId, w = 300, h = 400) {
  const k = `${filterId}-${w}x${h}`; if (artCache[k]) return artCache[k];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#16351f'); g.addColorStop(0.6, '#3f6e48'); g.addColorStop(1, '#c9b77a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const F = M.filters[filterId];
  try { F.draw(x, w, h, 1200, { anchor: { x: 0.5, y: 0.38 }, scale: 1, option: F.options ? F.options[1] || F.options[0] : null, particles: null }); } catch (e) { /* art is decorative */ }
  return (artCache[k] = c.toDataURL('image/jpeg', 0.85));
}
async function photoMap(expId) {
  const m = {};
  for (const r of await M.photos.all(expId)) m[r.chId] = r;
  return m;
}

/* ---------------- storybook ---------------- */
async function renderStorybook(exp) {
  if (map) { map.remove(); map = null; }
  const photos = await photoMap(exp.id);
  const nPhotos = exp.chapters.filter((c) => photos[c.id]).length;
  const nArts = exp.chapters.filter((c) => chState(exp, c) !== 'locked').length;
  const total = exp.chapters.length;
  app.innerHTML = `<section class="band"><div class="wrap" style="display:grid;gap:18px">
    <div class="card" style="display:grid;gap:10px">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><span class="muted small">${esc(exp.character)}</span><h2>${esc(exp.title)} Storybook</h2></div>
        <div class="row" style="margin:0"><button class="btn gold" id="shareBook" ${nPhotos ? '' : 'disabled'}>Share my collection</button></div></div>
      <div class="counts"><span><span class="big">${nPhotos}/${total}</span> <span class="muted">photographs</span></span><span><span class="big">${nArts}/${total}</span> <span class="muted">story artifacts</span></span></div>
      <div class="bar"><i style="width:${(nPhotos / total) * 100}%"></i></div>
      <p class="small muted" style="margin:0">${nPhotos === total ? `Collection complete. Badge earned: ${esc(exp.badge.name)}.` : 'Each stop unlocks a story artifact and a filter. Take the photo there to fill the page. Photos stay on this device.'}</p>
    </div>
    <div class="book">${exp.chapters.map((ch) => {
      const s = chState(exp, ch), p = photos[ch.id];
      const img = p ? URL.createObjectURL(p.blob) : filterArt(ch.filter);
      return `<article class="page ${s === 'locked' ? 'locked' : ''}">
        <div class="ph"><img src="${img}" alt="${p ? `Your photo at chapter ${ch.n}` : ''}">
          ${p ? '' : `<div class="lock"><b>${ch.n}</b>${s === 'locked' ? `Locked · visit ${esc(ch.place.split(' —')[0].split(',')[0])}` : 'Unlocked · take your photo here'}</div>`}</div>
        <div class="cap"><b style="font-family:Fraunces,serif;font-size:18px">${ch.n}. ${esc(ch.title)}</b>
          <div class="artifact">${s === 'locked' ? '<span>Story artifact: locked</span>' : `<span><b>${esc(ch.artifact ? ch.artifact.name : ch.title)}</b><br>${esc(ch.artifact ? ch.artifact.text : '')}</span>`}</div>
          <div class="row">${p ? `<button class="btn small gold" data-share="${ch.id}">Share</button><button class="btn small ghost" data-post="${ch.id}">Post to feed</button>`
            : s !== 'locked' ? `<button class="btn small" data-shoot="${ch.filter}">Take photo</button>` : `<button class="btn small ghost" data-where="${ch.id}">Where is it?</button>`}</div></div>
      </article>`;
    }).join('')}</div></div></section>`;
  app.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => { const ch = exp.chapters.find((c) => c.id === b.dataset.share); shareBlob(photos[ch.id].blob, `laurel-and-lava-chapter-${ch.n}.jpg`, `Chapter ${ch.n}: ${ch.title} · ${exp.title} · Madeira Trail Tales`); }));
  app.querySelectorAll('[data-shoot]').forEach((b) => b.addEventListener('click', () => openCamera(exp, b.dataset.shoot)));
  app.querySelectorAll('[data-where]').forEach((b) => b.addEventListener('click', () => openChapter(exp, exp.chapters.find((c) => c.id === b.dataset.where))));
  app.querySelectorAll('[data-post]').forEach((b) => b.addEventListener('click', () => composePost(exp, b.dataset.post)));
  $('#shareBook').addEventListener('click', async () => { const blob = await collage(exp, photos); shareBlob(blob, 'laurel-and-lava-storybook.jpg', `My ${exp.title} Storybook: ${nPhotos}/${total} · Madeira Trail Tales`); });
}

/* One shareable image of the whole collection (1080×1350, Instagram portrait). */
async function collage(exp, photos) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#173d22'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#f0a43a'; x.font = '600 30px Inter, sans-serif'; x.fillText(`${exp.character} · Madeira Trail Tales`, 60, 80);
  x.fillStyle = '#fff6e0'; x.font = '800 72px Fraunces, Georgia, serif'; x.fillText(`${exp.title} Storybook`, 60, 160);
  const n = exp.chapters.filter((ch) => photos[ch.id]).length;
  x.fillStyle = '#dce6dc'; x.font = '600 34px Inter, sans-serif'; x.fillText(`${n}/${exp.chapters.length} photographs collected`, 60, 215);
  const cols = 3, gap = 24, cw = (W - 120 - gap * (cols - 1)) / cols, chh = cw * 4 / 3;
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  for (const [i, ch] of exp.chapters.entries()) {
    const cx = 60 + (i % cols) * (cw + gap), cy = 260 + Math.floor(i / cols) * (chh + 70);
    const p = photos[ch.id];
    const im = await load(p ? URL.createObjectURL(p.blob) : filterArt(ch.filter));
    x.save(); x.beginPath(); x.roundRect(cx, cy, cw, chh, 18); x.clip();
    if (im) { if (!p) x.filter = 'grayscale(1) brightness(.45)'; x.drawImage(im, cx, cy, cw, chh); x.filter = 'none'; }
    if (!p) { x.fillStyle = '#fff6e0'; x.textAlign = 'center'; x.font = '800 64px Fraunces, serif'; x.fillText(String(ch.n), cx + cw / 2, cy + chh / 2); x.font = '600 24px Inter, sans-serif'; x.fillText('Still to discover', cx + cw / 2, cy + chh / 2 + 44); x.textAlign = 'left'; }
    x.restore();
    x.fillStyle = '#fff6e0'; x.font = '600 24px Inter, sans-serif'; x.fillText(`${ch.n}. ${ch.title}`, cx, cy + chh + 36, cw);
  }
  x.fillStyle = '#f0a43a'; x.font = '600 28px Inter, sans-serif'; x.fillText('Walk the other trails · i-DEMO Hackathon 2026', 60, H - 50);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
}

/* ---------------- community feed ---------------- */
function composePost(exp, chId) {
  const ch = exp.chapters.find((c) => c.id === chId);
  const s = sheet(`<h2>Post to the community feed</h2><p class="small muted">Chapter ${ch.n}: ${esc(ch.title)}. In this prototype your post is saved on this device only.</p>
    <label class="small" for="ptype">Type</label><select class="inp" id="ptype"><option>Tip</option><option>Recommendation</option><option>Group trip idea</option><option>Community action</option></select>
    <p></p><textarea id="ptext" maxlength="280" placeholder="Share a tip, recommend the trail, or suggest a weekday meet-up"></textarea>
    <div class="row"><button class="btn gold" id="psend">Post</button><button class="btn ghost" id="pcancel">Cancel</button></div>`);
  s.querySelector('#pcancel').onclick = closeSheet;
  s.querySelector('#psend').onclick = () => {
    const text = s.querySelector('#ptext').value.trim();
    if (!text) { toast('Write something first.'); return; }
    st.posts = st.posts || [];
    st.posts.unshift({ id: 'u' + Date.now(), exp: exp.id, chapter: chId, kind: s.querySelector('#ptype').value, text, at: Date.now() });
    log(`Posted to the community feed (chapter ${ch.n})`); save(); closeSheet();
    tab = 'community'; render(); window.scrollTo(0, 0); toast('Posted to the feed on this device.');
  };
}
async function renderCommunity(exp) {
  if (map) { map.remove(); map = null; }
  const photos = await photoMap(exp.id);
  st.likes = st.likes || {};
  const mine = (st.posts || []).filter((p) => p.exp === exp.id);
  const demo = (M.demoFeed || []).filter((p) => p.exp === exp.id);
  const chOf = (id) => exp.chapters.find((c) => c.id === id);
  const post = (p, own) => {
    const ch = chOf(p.chapter);
    const img = own && photos[p.chapter] ? URL.createObjectURL(photos[p.chapter].blob) : filterArt(ch.filter, 400, 300);
    const liked = !!st.likes[p.id];
    return `<article class="post"><div class="hd"><span class="av" style="${own ? 'background:var(--gold);color:#1d1606' : ''}">${own ? 'You' : esc(p.author.slice(-1))}</span>
      <div><b>${own ? 'You' : esc(p.author)}</b><div class="tiny muted">${own ? 'Only on this device' : esc(p.when)} · Chapter ${ch.n}: ${esc(ch.title)}</div></div></div>
      <img src="${img}" alt="${own ? 'Your photo' : 'Chapter artwork'}">
      <div class="bd"><div class="row" style="margin:0;gap:6px"><span class="tag">${esc(p.kind)}</span>${own ? '' : '<span class="tag demo">Sample post</span>'}</div><p style="margin:0">${esc(p.text)}</p></div>
      <div class="ft"><button class="btn small ${liked ? 'gold' : 'ghost'}" data-like="${p.id}">Helpful · ${(p.likes || 0) + (liked ? 1 : 0)}</button>
        ${p.join ? `<button class="btn small ghost" data-join="${p.id}">Interested</button>` : ''}</div></article>`;
  };
  app.innerHTML = `<section class="band"><div class="wrap layout">
    <div style="display:grid;gap:14px;align-content:start">
      <div><h2>Community</h2><p class="small muted" style="margin:4px 0 0">Tips, trail recommendations and weekday meet-ups from people walking ${esc(exp.title)}.</p></div>
      <div class="notice gold">Posts marked <b>Sample post</b> are demonstration content written for the pitch, not real travellers or reviews. Real-time chat, profiles and group bookings are future features.</div>
      ${mine.map((p) => post(p, true)).join('')}${demo.map((p) => post(p, false)).join('')}
    </div>
    <aside class="side" style="display:grid;gap:16px;align-content:start">
      <div class="card"><h3>Share your trail</h3><p class="small muted">Post one of your Storybook photos with a tip or a weekday meet-up idea.</p>
        ${exp.chapters.some((c) => photos[c.id]) ? `<div class="row">${exp.chapters.filter((c) => photos[c.id]).map((c) => `<button class="btn small" data-post="${c.id}">Post chapter ${c.n}</button>`).join('')}</div>` : '<p class="small">Take your first story photo to post it here.</p>'}</div>
      <div class="card"><h3>Meet at the Laurel Table</h3><p class="small" style="margin-bottom:0">Future idea from the mentor: travellers find each other, plan a weekday group walk and finish at a São Vicente business. Not built yet; shown here so the flow is visible.</p></div>
    </aside></div></section>`;
  app.querySelectorAll('[data-like]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.like; st.likes[id] = !st.likes[id]; save(); renderCommunity(exp); }));
  app.querySelectorAll('[data-join]').forEach((b) => b.addEventListener('click', () => toast('Group trips are a future feature. Shown here for the demo.')));
  app.querySelectorAll('[data-post]').forEach((b) => b.addEventListener('click', () => composePost(exp, b.dataset.post)));
}

/* ---------------- boot ---------------- */
if (st.selected && !M.getExperience(st.selected)) st.selected = null;
view = st.selected || 'home';
renderTop(); render();
}
