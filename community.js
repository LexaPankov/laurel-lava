'use strict';
/* Madeira Trail Tales · Social Corner, points ledger and "Give back to the community".
   Rules, partners, rewards and texts: data/community.js. Loaded after app.js and uses its helpers
   (album, points, t, esc, $, STOPS, stopName, toast, fmtDate, REST, trailById, photoOf, rerenderCurrent).
   Saved on this device only (localStorage, key mtt2-community), like the album. */

const CM_KEY = 'mtt2-community';
const CMD = window.COMMUNITY;
let CM = { ledger: [], posts: [], likes: {}, comments: {}, tables: {} };
try { CM = Object.assign(CM, JSON.parse(localStorage.getItem(CM_KEY) || '{}')); } catch { /* no storage */ }
function cmSave() {
  try { localStorage.setItem(CM_KEY, JSON.stringify(CM)); return true; }
  catch { toast(t('persist.fail')); return false; }
}
const L = o => (o ? (o[LANG] ?? o.en ?? '') : '');
const rule = id => CMD.earn.find(r => r.id === id);
const partnerById = id => CMD.partners.find(p => p.id === id);
// The team's four trails (packs): partners, rewards, goals and the feed filter are grouped by them
const packById = id => CMD.packs.find(k => k.id === id);
const packOfTrail = id => CMD.packs.find(k => k.trails.includes(id));
const packOfPartner = id => packById(partnerById(id)?.pack);
const packOfPost = p => packOfTrail(p.trail || STOPS.get(p.stop)?.trail.id);
const packStops = k => [...STOPS].filter(([, x]) => k.trails.includes(x.trail.id)).map(([id]) => id);
// Points given to a trail's goal, and the partners' match for what was spent at that trail
const givenTo = k => CM.ledger.filter(e => e.kind === 'give' && e.pack === k.id).reduce((a, e) => a + e.pts, 0);
const matchOf = k => Math.floor(CM.ledger.filter(e => e.kind === 'spend' && partnerById(e.partner)?.pack === k.id).reduce((a, e) => a + e.pts, 0) * CMD.partnerMatch);
const dayOf = ts => new Date(ts).toLocaleDateString('en-CA');
const today = () => dayOf(Date.now());

/* ---------- Points ---------- */
// Quiet-time visit: weekday, or outside the busy hours (REST in app.js)
function quietTime(ts) {
  const d = new Date(ts), wd = d.getDay(), h = d.getHours();
  return (wd >= 1 && wd <= 5) || h < REST.from || h >= REST.to;
}
function quietCount() { return Object.entries(album.stops).filter(([id, e]) => STOPS.has(id) && e.t && quietTime(e.t)).length; }
const sum = kind => CM.ledger.filter(e => e.kind === kind).reduce((a, e) => a + e.pts, 0);
// Extra balance on top of stickers and albums (added to points() in app.js)
function communityBalance() { return quietCount() * rule('quiet-time').pts + sum('earn') - sum('spend') - sum('give'); }

// Can this rule award points now? Returns the points, or 0.
function canEarn(id, ref) {
  const r = rule(id), d = today();
  const same = CM.ledger.filter(e => e.kind === 'earn' && e.rule === id);
  if ((r.limit === 'perStop' || r.limit === 'perPlace') && same.some(e => e.ref === ref)) return 0;
  if (r.limit === 'perDay' && same.some(e => dayOf(e.t) === d)) return 0;
  if (r.limit === 'perPartnerDay' && same.some(e => e.ref === ref && dayOf(e.t) === d)) return 0;
  if (r.limit === 'threePerDay' && same.filter(e => dayOf(e.t) === d).length >= 3) return 0;
  const todaySocial = CM.ledger.filter(e => e.kind === 'earn' && dayOf(e.t) === d).reduce((a, e) => a + e.pts, 0);
  return todaySocial + r.pts <= CMD.dailyCap ? r.pts : 0;
}
function earn(id, ref) {
  const n = canEarn(id, ref);
  if (n) CM.ledger.push({ t: Date.now(), kind: 'earn', rule: id, ref, pts: n });
  return n;
}

/* ---------- Places: stops, partners and the cafés near a trail (trail.biz from the app's data) ---------- */
// Keys: s:<stop id> · p:<partner id> · b:<trail id>:<index in trail.biz>
function placeName(key) {
  const [k, a, b] = String(key || '').split(':');
  if (k === 'p') { const p = partnerById(a); return p ? `${L(p.name)} · ${p.area}` : ''; }
  if (k === 'b') return trailById(a)?.biz?.[Number(b)]?.name || '';
  if (k === 's') { const x = STOPS.get(key.slice(2)); return x ? stopName(x.s) : ''; }
  return '';
}
function placePack(key) {
  const [k, a] = String(key || '').split(':');
  return k === 'p' ? packOfPartner(a) : k === 'b' ? packOfTrail(a) : packOfTrail(STOPS.get(String(key).slice(2))?.trail.id);
}
function placesFor(stopId) {
  const x = STOPS.get(stopId); if (!x) return [];
  const pk = packOfTrail(x.trail.id);
  return [...(pk ? CMD.partners.filter(p => p.pack === pk.id).map(p => 'p:' + p.id) : []), ...(x.trail.biz || []).map((_, i) => `b:${x.trail.id}:${i}`), 's:' + stopId];
}
const ago = ts => { const m = Math.max(1, Math.round((Date.now() - ts) / 6e4)); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : fmtDate(ts); };

/* ---------- Comments ---------- */
const scOpen = new Set();
function commentsOf(p) {
  const ex = (p.comments || []).map(c => ({ name: c.name, t: Date.now() - c.hours * 36e5, text: L(c.text), example: true }));
  return ex.concat((CM.comments[p.id] || []).map(c => ({ ...c, name: t('sc.you') }))).sort((a, b) => a.t - b.t);
}
function commentsBlock(p) {
  const list = commentsOf(p);
  return `<div class="cmt">
    ${list.length ? `<ul>${list.map(c => `<li><b>${esc(c.name)}</b> <small class="muted">${ago(c.t)}</small>${c.example ? ` <button class="cmt-report" type="button" data-cm="report">${t('cmt.report')}</button>` : ''}<br>${esc(c.text)}</li>`).join('')}</ul>` : `<p class="muted">${t('cmt.none')}</p>`}
    <div class="cmt-form"><input type="text" maxlength="280" data-cmt="${p.id}" placeholder="${esc(t('cmt.place'))}" aria-label="${esc(t('cmt.place'))}">
      <button class="btn btn-sm" type="button" data-cm="comment-send" data-id="${p.id}">${t('cmt.send')}</button></div></div>`;
}
function sendComment(id) {
  const inp = document.querySelector(`[data-cmt="${id}"]`), text = inp?.value.trim(); if (!text) return;
  const ledgerLength = CM.ledger.length;
  (CM.comments[id] = CM.comments[id] || []).push({ t: Date.now(), text });
  const n = text.length >= CMD.commentMin ? earn('comment', id + ':' + Date.now()) : 0;
  if (!cmSave()) { CM.comments[id].pop(); CM.ledger.length = ledgerLength; return; }
  refreshPoints(); toast(n ? t('cmt.sent', { n }) : t('cmt.sentNone')); renderSocial();
  document.querySelector(`[data-cmt="${id}"]`)?.focus();
}

/* ---------- Tables: talk with the walkers who are at the same place ---------- */
function openTables() {
  const since = Date.now() - CMD.tableHours * 36e5, keys = new Set();
  for (const [id, e] of Object.entries(album.stops)) if (STOPS.has(id) && e.t >= since) keys.add('s:' + id);
  for (const e of CM.ledger) if (e.t >= since && ((e.kind === 'earn' && e.rule === 'local') || e.kind === 'spend')) keys.add('p:' + (e.partner || e.ref));
  return [...keys].filter(placeName);
}
function tablesBlock() {
  const open = openTables();
  return `<section class="info-card tb-block" aria-labelledby="tb-title">
    <span class="eyebrow">${t('tb.eyebrow')}</span><h2 id="tb-title" style="margin:6px 0 6px">${t('tb.title')}</h2>
    <p style="margin:0">${t('tb.lead', { h: CMD.tableHours })}</p>
    <div class="so-row">${open.map(k => `<button class="btn btn-sm" type="button" data-cm="table" data-id="${esc(k)}">${t('tb.join')} · ${esc(placeName(k))}</button>`).join('') || `<span class="muted">${t('tb.none')}</span>`}
      ${open.includes(CMD.tableDemo) ? '' : `<button class="btn btn-ghost btn-sm" type="button" data-cm="table" data-id="${esc(CMD.tableDemo)}">${t('tb.demo', { p: esc(placeName(CMD.tableDemo)) })}</button>`}</div>
  </section>`;
}
let tableKey = null;
function drawTable() {
  const pk = placePack(tableKey);
  const msgs = CMD.tables.map(m => ({ name: m.name, t: Date.now() - m.mins * 6e4, text: L(m.text) }))
    .concat((CM.tables[tableKey] || []).filter(m => m.t >= Date.now() - CMD.tableHours * 36e5).map(m => ({ ...m, me: true, name: t('sc.you') }))).sort((a, b) => a.t - b.t);
  $('#dlg-community-body').innerHTML = `<span class="eyebrow">${pk ? esc(L(pk.title)) : t('tb.eyebrow')}</span>
    <h2 id="dlg-community-title" style="margin-top:4px">${t('tb.at', { p: esc(placeName(tableKey)) })}</h2>
    <p class="muted" style="margin:0 0 10px">${t('tb.here', { n: new Set(CMD.tables.map(m => m.name)).size + 1 })}</p>
    <ul class="tb-msgs" id="tb-msgs">${msgs.map(m => `<li class="${m.me ? 'is-me' : ''}"><small><b>${esc(m.name)}</b> · ${ago(m.t)}</small>${esc(m.text)}</li>`).join('')}</ul>
    <div class="cmt-form"><input type="text" maxlength="280" id="tb-input" placeholder="${esc(t('tb.place'))}" aria-label="${esc(t('tb.place'))}">
      <button class="btn btn-sm" type="button" data-cm="table-send">${t('cmt.send')}</button></div>
    <p class="muted" style="margin:12px 0 0"><small>${t('tb.note')}</small></p>
    <div class="dialog-actions"><button class="btn btn-ghost" type="button" data-close>${t('v.done')}</button></div>`;
  const ul = $('#tb-msgs'); ul.scrollTop = ul.scrollHeight;
}
function openTable(key) { tableKey = key; drawTable(); $('#dlg-community').showModal(); $('#tb-input').focus(); }
function sendTable() {
  const text = $('#tb-input')?.value.trim(); if (!text || !tableKey) return;
  (CM.tables[tableKey] = CM.tables[tableKey] || []).push({ t: Date.now(), text });
  if (!cmSave()) { CM.tables[tableKey].pop(); return; }
  drawTable(); $('#tb-input').focus();
}

/* ---------- Social Corner ---------- */
function postCard(p) {
  const s = p.stop && STOPS.get(p.stop), trail = p.trail ? trailById(p.trail) : s?.trail;
  const pk = trail && packOfTrail(trail.id);
  const place = (pk ? esc(L(pk.title)) + ' · ' : '') + (s ? `${esc(trail.ref)} · ${esc(stopName(s.s))}` : trail ? `${esc(trail.ref)} · ${esc(trail.name)}` : '');
  const ph = p.example ? photoOf(trail) : null;
  const img = p.photo || ph?.file;
  const liked = CM.likes[p.id];
  const n = commentsOf(p).length, tag = p.kind === 'care' ? t('sc.care') : p.kind === 'tip' ? t('tip.tag') : '';
  return `<article class="post ${p.kind === 'care' ? 'is-care' : ''} ${p.kind === 'tip' ? 'is-tip' : ''}">
    ${img ? `<div class="post-photo"><img src="${img}" alt="${esc(place)}" loading="lazy">${tag ? `<span class="post-tag">${tag}</span>` : ''}</div>` : tag ? `<span class="post-tag is-inline">${tag}</span>` : ''}
    <div class="post-body">
      <div class="post-head"><b>${esc(p.example ? p.name : t('sc.you'))}</b>${p.example ? `<span class="pill-ex">${t('sc.example')}</span>` : ''}<small>${place} · ${fmtDate(p.t)}</small></div>
      ${p.kind === 'tip' && placeName(p.place) ? `<p class="tip-place">${t('tip.at')}: <b>${esc(placeName(p.place))}</b></p>` : ''}
      <p>${esc(p.text)}</p>
      ${ph ? `<small class="credit">${esc(ph.author)} · ${esc(ph.license)}</small>` : ''}
      <div class="post-actions">
        <button class="btn btn-ghost btn-sm ${liked ? 'is-on' : ''}" type="button" data-cm="like" data-id="${p.id}" aria-pressed="${!!liked}">♥ ${t('sc.like')}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-cm="share" data-id="${p.id}">${t('sc.share')}</button>
        <button class="btn btn-ghost btn-sm ${scOpen.has(p.id) ? 'is-on' : ''}" type="button" data-cm="comments" data-id="${p.id}" aria-expanded="${scOpen.has(p.id)}">${t('cmt.btn')} · ${n}</button>
      </div>
      ${scOpen.has(p.id) ? commentsBlock(p) : ''}
    </div></article>`;
}
function examplePosts() {
  return CMD.examples.filter(e => trailById(e.trail)).map((e, i) => ({ id: 'ex' + i, example: true, kind: 'post', trail: e.trail, name: e.name, t: Date.now() - e.days * 864e5, text: L(e.text), comments: e.comments }))
    .concat(CMD.tips.filter(e => trailById(e.trail)).map((e, i) => ({ id: 'tip' + i, example: true, kind: 'tip', place: e.place, trail: e.trail, name: e.name, t: Date.now() - e.days * 864e5, text: L(e.text) })))
    .sort((a, b) => b.t - a.t);
}
let scPack = 'all', scKind = 'all';
function renderSocial() {
  const show = p => (scKind === 'all' || (p.kind || 'post') === scKind) && (scPack === 'all' || (scPack === 'other' ? !packOfPost(p) : packOfPost(p)?.id === scPack));
  const all = [...CM.posts].sort((a, b) => b.t - a.t).concat(examplePosts());
  const chip = (id, label) => `<button type="button" data-cm="sc-filter" data-id="${id}" aria-pressed="${scPack === id}">${esc(label)} <small>${all.filter(p => id === 'all' || (id === 'other' ? !packOfPost(p) : packOfPost(p)?.id === id)).length}</small></button>`;
  const owned = Object.keys(album.stops).filter(id => STOPS.has(id)).length;
  $('#view-social').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('sc.eyebrow')}</span><h1>${t('sc.title')}</h1><p class="lead">${t('sc.lead')}</p>
      <p style="margin:16px 0 0"><button class="btn" type="button" data-cm="new" ${owned ? '' : 'disabled'}>${t('sc.new')}</button>
      <a class="btn btn-ghost" href="#/points">${t('nav.points')}: ${points()}</a></p>
      ${owned ? '' : `<p class="muted" style="margin-top:10px">${t('sc.empty')}</p>`}</div>
    ${tablesBlock()}
    ${socialBlock()}
    <div class="filters sc-chips sc-kinds" role="group" aria-label="${esc(t('sc.form.kind'))}">${['all', 'post', 'tip', 'care'].map(k => `<button type="button" data-cm="sc-kind" data-id="${k}" aria-pressed="${scKind === k}">${t('kind.' + k)} <small>${all.filter(p => k === 'all' || (p.kind || 'post') === k).length}</small></button>`).join('')}</div>
    <div class="filters sc-chips" role="group" aria-label="${esc(t('pk.eyebrow'))}">${chip('all', t('sc.all'))}${CMD.packs.map(k => chip(k.id, L(k.title))).join('')}${all.some(p => !packOfPost(p)) ? chip('other', t('sc.other')) : ''}</div>
    <div class="feed">${all.filter(show).map(postCard).join('')}</div>
    <p class="muted" style="margin:18px 0 40px">${t('sc.local')}</p></div>`;
}

let draft = null;
function ownedStops() {
  // Stops on the team's four trails first, then the rest, newest first
  const own = id => (packOfTrail(STOPS.get(id).trail.id) ? 0 : 1);
  return Object.entries(album.stops).filter(([id]) => STOPS.has(id)).sort((a, b) => own(a[0]) - own(b[0]) || b[1].t - a[1].t).map(([id, e]) => ({ id, e, ...STOPS.get(id) }));
}
function openComposer() {
  const list = ownedStops();
  if (!list.length) { toast(t('sc.empty')); return; }
  draft = { kind: 'post', stop: list[0].id, photo: list[0].e.photo || null, text: '' };
  drawComposer();
  $('#dlg-community').showModal();
}
const countHint = () => draft.kind === 'post' ? t('sc.form.hint', { n: draft.text.trim().length, min: CMD.storyMin }) : draft.kind === 'tip' ? t('sc.form.tipHint', { n: draft.text.trim().length, min: CMD.tipMin }) : '';
function draftEarns() {
  if (draft.kind === 'care') return draft.photo ? canEarn('care') : 0;
  if (draft.kind === 'tip') return draft.text.trim().length >= CMD.tipMin ? canEarn('tip', draft.place) : 0;
  let n = draft.photo ? canEarn('photo', draft.stop) : 0;
  if (draft.text.trim().length >= CMD.storyMin) n += canEarn('story', draft.stop);
  return n;
}
function drawComposer() {
  const list = ownedStops(), s = STOPS.get(draft.stop);
  $('#dlg-community-body').innerHTML = `<h2 id="dlg-community-title">${t('sc.form.title')}</h2>
    <form class="cm-form" onsubmit="return false">
      <fieldset><legend>${t('sc.form.kind')}</legend>
        <label><input type="radio" name="kind" value="post" ${draft.kind === 'post' ? 'checked' : ''}> ${t('sc.form.post')}</label>
        <label><input type="radio" name="kind" value="tip" ${draft.kind === 'tip' ? 'checked' : ''}> ${t('sc.form.tipOpt')}</label>
        <label><input type="radio" name="kind" value="care" ${draft.kind === 'care' ? 'checked' : ''}> ${t('sc.form.careOpt')}</label></fieldset>
      <label>${t('sc.form.stop')}<select name="stop">${list.map(x => `<option value="${x.id}" ${x.id === draft.stop ? 'selected' : ''}>${esc(x.trail.ref)} · ${esc(stopName(x.s))}</option>`).join('')}</select></label>
      ${draft.kind === 'tip' ? `<label>${t('sc.form.place')}<select name="place">${placesFor(draft.stop).map(k => `<option value="${esc(k)}" ${k === draft.place ? 'selected' : ''}>${esc(placeName(k))}</option>`).join('')}</select></label>` : ''}
      <div class="cm-photo">${draft.photo ? `<img src="${draft.photo}" alt="">` : `<span>${t('sc.form.photo')}</span>`}
        <div>${album.stops[draft.stop]?.photo ? `<button class="btn btn-ghost btn-sm" type="button" data-cm="use-sticker">${t('sc.form.usePhoto')}</button>` : ''}
        <label class="btn btn-ghost btn-sm">${t('sc.form.pick')}<input type="file" accept="image/*" name="file" hidden></label></div></div>
      <label>${t('sc.form.text')}<textarea name="text" rows="5" placeholder="${esc(draft.kind === 'care' ? t('sc.form.careHint') : '')}">${esc(draft.text)}</textarea></label>
      <small class="muted" id="cm-count">${countHint()}</small>
      <p class="cm-earn">${t('sc.form.earn')}: <b id="cm-earn">+${draftEarns()}</b></p>
      <div class="dialog-actions"><button class="btn btn-ghost" type="button" data-close>${t('sc.form.cancel')}</button>
        <button class="btn" type="button" data-cm="publish">${t('sc.form.publish')}</button></div>
    </form>`;
  if (s) $('#dlg-community-body select').title = stopName(s.s);
}
function shrink(file) {
  return new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const k = Math.min(1, 720 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.78)); };
      im.onerror = fail; im.src = r.result; };
    r.onerror = fail; r.readAsDataURL(file);
  });
}
function publish() {
  if (draft.kind === 'care' && !draft.photo) { toast(t('sc.form.needPhoto')); return; }
  if (draft.kind === 'tip' && !draft.text.trim()) { toast(t('sc.form.needTip')); return; }
  const post = { id: 'p' + Date.now().toString(36), t: Date.now(), kind: draft.kind, stop: draft.stop, photo: draft.photo, text: draft.text.trim() };
  if (draft.kind === 'tip') post.place = draft.place;
  let n = 0;
  const ledgerLength = CM.ledger.length;
  if (draft.kind === 'care') n += earn('care', post.id);
  else if (draft.kind === 'tip') { if (post.text.length >= CMD.tipMin) n += earn('tip', post.place); }
  else {
    if (post.photo) n += earn('photo', post.stop);
    if (post.text.length >= CMD.storyMin) n += earn('story', post.stop);
  }
  CM.posts.push(post);
  if (!cmSave()) { CM.posts.pop(); CM.ledger.length = ledgerLength; return; }
  $('#dlg-community').close(); refreshPoints();
  toast(n ? t('sc.posted', { n }) : t('sc.postedNone'));
  rerenderCurrent();
}
/* ---------- Social media: image card, caption with hashtags, share targets ---------- */
const SO = CMD.social;
const tagsFor = pk => ['#' + SO.hashtag, ...(pk?.tag ? ['#' + pk.tag] : []), ...SO.extraTags.map(x => '#' + x)];
const findPost = id => CM.posts.find(x => x.id === id) || examplePosts().find(x => x.id === id);
function postInfo(p) {
  const s = p.stop && STOPS.get(p.stop), trail = s ? s.trail : trailById(p.trail), pk = trail && packOfTrail(trail.id);
  const url = location.origin + location.pathname + (trail ? '#/trail/' + trail.id : '#/social');
  return { s, trail, pk, url, place: s ? stopName(s.s) : trail?.name || 'Madeira',
    photo: p.photo || (trail && photoOf(trail)?.file) || null, tags: tagsFor(pk) };
}
function captionOf(p, i) {
  const head = i.pk ? `${L(i.pk.title)} · ${i.trail.ref} · ${i.place}` : `${i.trail?.ref || ''} · ${i.place}`;
  return `${head}\n\n${p.text}\n\n${i.tags.join(' ')}`;
}
const loadImg = src => new Promise(ok => { if (!src) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
function wrapLines(ctx, text, w, max) {
  const words = String(text).split(/\s+/), out = []; let line = '';
  for (const wd of words) {
    const tryL = line ? line + ' ' + wd : wd;
    if (ctx.measureText(tryL).width > w && line) { out.push(line); line = wd; if (out.length === max) break; } else line = tryL;
  }
  if (out.length < max && line) out.push(line);
  if (out.length === max && words.join(' ').length > out.join(' ').length) out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…';
  return out;
}
// 1080 × 1350 card (Instagram portrait). The photo is the sticker photo, so it already carries the
// camera filter used when it was taken. Sticker art: window.STICKER_ART[stop id] (an image URL), when ready.
async function makeCard(p, i) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), INK = '#0d3c35', CREAM = '#e7e0d2', G = '#9abea5';
  try { await Promise.all(['64px "Young Serif"', '800 30px Raleway', '500 34px Raleway'].map(f => document.fonts.load(f))); } catch { /* system fonts */ }
  x.fillStyle = CREAM; x.fillRect(0, 0, W, H);
  const ph = await loadImg(i.photo), PH = 800;
  if (ph) { const k = Math.max(W / ph.width, PH / ph.height), w = ph.width * k, h = ph.height * k; x.drawImage(ph, (W - w) / 2, (PH - h) / 2, w, h); }
  else { x.fillStyle = G; x.fillRect(0, 0, W, PH); }
  // sticker badge over the photo
  const art = await loadImg(p.stop && (window.STICKER_ART || {})[p.stop]);
  const bx = W - 170, by = PH - 20, r = 118;
  x.save(); x.beginPath(); x.arc(bx, by, r + 10, 0, 7); x.fillStyle = CREAM; x.fill();
  x.beginPath(); x.arc(bx, by, r, 0, 7); x.fillStyle = INK; x.fill(); x.clip();
  if (art) x.drawImage(art, bx - r, by - r, r * 2, r * 2);
  else { x.fillStyle = CREAM; x.textAlign = 'center'; x.font = '800 24px Raleway'; x.fillText('★', bx, by - 34);
    x.font = '64px "Young Serif"'; x.fillText(i.s ? String(i.s.s.n || '').split('-').pop() || '✓' : '✓', bx, by + 26);
    x.font = '800 20px Raleway'; x.fillText((i.trail?.ref || '').toUpperCase(), bx, by + 62); }
  x.restore();
  // text
  x.textAlign = 'left'; x.fillStyle = INK;
  x.font = '800 28px Raleway'; x.fillText((i.pk ? L(i.pk.title) : 'Madeira Trail Tales').toUpperCase().split('').join(String.fromCharCode(8202)), 64, PH + 80);
  x.font = '64px "Young Serif"'; wrapLines(x, i.place, W - 330, 1).forEach((l, n) => x.fillText(l, 64, PH + 158 + n * 70));
  x.font = '500 34px Raleway'; wrapLines(x, p.text, W - 128, 4).forEach((l, n) => x.fillText(l, 64, PH + 226 + n * 46));
  x.fillStyle = INK; x.fillRect(0, H - 96, W, 96); x.fillStyle = CREAM;
  x.font = '30px "Young Serif"'; x.fillText('Madeira Trail Tales', 64, H - 36);
  x.textAlign = 'right'; x.font = '800 26px Raleway'; x.fillText(i.tags.slice(0, 2).join('  '), W - 64, H - 38);
  return c;
}
let shareCtx = null; // { post, info, blob, caption }
async function openShare(id) {
  const p = findPost(id); if (!p) return;
  const i = postInfo(p), cap = captionOf(p, i);
  shareCtx = { post: p, info: i, caption: cap, blob: null };
  const tgt = SO.targets.map(g => {
    const href = g.url.replace('{u}', encodeURIComponent(i.url)).replace('{t}', encodeURIComponent(`${p.text.slice(0, 180)} ${i.tags.slice(0, 2).join(' ')}`));
    return `<a class="btn btn-ghost btn-sm" href="${esc(href)}" target="_blank" rel="noopener" data-cm="share-link" data-net="${g.net}">${esc(g.label)}</a>`;
  }).join('');
  $('#dlg-community-body').innerHTML = `<h2 id="dlg-community-title">${t('so.share')}</h2>
    <div class="so-share">
      <figure class="so-card"><div id="so-card-img" class="so-card-wait">…</div><figcaption class="muted">${t('so.card')}</figcaption></figure>
      <div>
        <p style="margin-top:0"><button class="btn" type="button" data-cm="share-img">${t('so.shareImg')}</button>
          <button class="btn btn-ghost" type="button" data-cm="share-dl">${t('so.download')}</button></p>
        <label>${t('so.caption')}<textarea id="so-caption" rows="6" readonly>${esc(cap)}</textarea></label>
        <p><button class="btn btn-ghost btn-sm" type="button" data-cm="share-copy">${t('so.copy')}</button></p>
        <p class="muted"><small>${t('so.igTip')}</small></p>
        <p style="margin-bottom:4px"><b>${t('so.links')}</b></p><p class="so-targets">${tgt}</p>
        ${p.example ? '' : `<p class="muted"><small>${t('so.points', { n: rule('share').pts })}</small></p>`}
      </div>
    </div>
    <div class="dialog-actions"><button class="btn btn-ghost" type="button" data-close>${t('v.done')}</button></div>`;
  $('#dlg-community').showModal();
  const c = await makeCard(p, i);
  if (shareCtx?.post !== p) return;
  const url = c.toDataURL('image/jpeg', 0.9);
  $('#so-card-img').outerHTML = `<img id="so-card-img" src="${url}" alt="${esc(i.place)}">`;
  shareCtx.blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
}
function shareDone() {
  const p = shareCtx?.post; if (!p || p.example) return;
  const n = earn('share', p.id);
  if (n) { if (!cmSave()) { CM.ledger.pop(); return; } refreshPoints(); toast(t('sc.shared', { n })); }
}
async function shareImage() {
  const ctx = shareCtx; if (!ctx?.blob) return;
  const file = new File([ctx.blob], `madeira-trail-tales-${ctx.info.trail?.id || 'story'}.jpg`, { type: 'image/jpeg' });
  try { await navigator.clipboard.writeText(ctx.caption); } catch { /* clipboard blocked */ }
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: ctx.caption, title: 'Madeira Trail Tales' }); shareDone(); } catch { /* cancelled */ }
  } else { downloadCard(); }
}
function downloadCard() {
  const ctx = shareCtx; if (!ctx?.blob) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(ctx.blob);
  a.download = `madeira-trail-tales-${ctx.info.trail?.id || 'story'}.jpg`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  navigator.clipboard?.writeText(ctx.caption).then(() => toast(t('so.copied')), () => {});
  shareDone();
}
function socialBlock() {
  const H = '#' + SO.hashtag;
  return `<section class="info-card so-block" aria-labelledby="so-title">
    <span class="eyebrow">${t('so.eyebrow')}</span><h2 id="so-title" style="margin:6px 0 6px">${t('so.title')}</h2>
    <p style="margin:0">${t('so.lead', { h: `<b>${H}</b>` })}</p>
    <div class="so-row"><b>${t('so.follow')}</b>${SO.accounts.map(a => a.url
      ? `<a class="btn btn-ghost btn-sm" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.label)} · ${esc(a.handle)}</a>`
      : `<span class="so-acc">${esc(a.label)} · ${esc(a.handle)} <small>(${t('so.soon')})</small></span>`).join('')}</div>
    <div class="so-row"><b>${t('so.tags')}</b>${[H, ...CMD.packs.map(k => '#' + k.tag)].map(h => `<button class="so-tag" type="button" data-cm="tag" data-id="${esc(h)}">${esc(h)}</button>`).join('')}</div>
    <p class="muted" style="margin:10px 0 0"><small>${t('so.wall', { h: H })} · ${t('so.sticker')}</small></p>
  </section>`;
}

/* ---------- Points page ---------- */
function renderPoints() {
  const stickerPts = points() - communityBalance();
  const given = sum('give');
  const earned = stickerPts + quietCount() * rule('quiet-time').pts + sum('earn');
  const bal = points();
  const lim = r => t('lim.' + r.limit);
  const hist = [...CM.ledger].sort((a, b) => b.t - a.t).slice(0, 30).map(e => {
    const label = e.kind === 'earn' ? L(rule(e.rule)?.title) : e.kind === 'give' ? `${t('pt.give')} · ${L(packById(e.pack)?.title)}` : `${L(CMD.rewards.find(r => r.id === e.ref)?.title)} · ${esc(L(partnerById(e.partner)?.name))}`;
    return `<li><span>${esc(label)}<small class="muted"> · ${fmtDate(e.t)}</small></span><b class="${e.kind === 'earn' ? 'plus' : 'minus'}">${e.kind === 'earn' ? '+' : '−'}${e.pts}</b></li>`;
  }).join('');
  $('#view-points').innerHTML = `<div class="wrap">
    <div class="page-head"><span class="eyebrow">${t('pt.eyebrow')}</span><h1>${t('pt.title')}</h1><p class="lead">${t('pt.lead')}</p></div>
    <div class="me-stats">
      <div class="is-main"><b>${bal}</b><span>${t('pt.balance')}</span></div>
      <div><b>${earned}</b><span>${t('pt.earnedT')}</span></div>
      <div><b>${sum('spend')}</b><span>${t('pt.spentT')}</span></div>
      <div><b>${given}</b><span>${t('pt.givenT')}</span></div>
    </div>
    <div class="cm-grid">
      <div class="info-card"><h3>${t('pt.earn')}</h3><table class="rule-table"><thead><tr><th>${t('pt.thAction')}</th><th>${t('pt.thPts')}</th><th>${t('pt.thLimit')}</th></tr></thead><tbody>
        <tr><td><b>${t('pt.sticker')}</b></td><td>${t('pt.stickerPts')}</td><td>${t('pt.stickerLimit')}</td></tr>
        <tr><td><b>${t('pt.album')}</b></td><td>+${BONUS}</td><td>${t('pt.albumLimit')}</td></tr>
        ${CMD.earn.map(r => `<tr><td><b>${esc(L(r.title))}</b><br><small class="muted">${esc(L(r.how))}</small></td><td>+${r.pts}</td><td>${lim(r)}</td></tr>`).join('')}
      </tbody></table><p class="muted" style="margin:10px 0 0">${t('pt.cap', { n: CMD.dailyCap })}</p></div>
      <div>
        <div class="info-card"><h3>${t('pt.spend')}</h3><p class="muted" style="margin-top:0">${t('pt.spendLead')}</p>
          <ul class="rewards">${CMD.rewards.map(r => `<li><span><b>${esc(L(r.title))}</b><small class="muted">${r.partner === 'any' ? t('pt.anyPartner') : esc(L(partnerById(r.partner).name)) + ' · ' + esc(L(packOfPartner(r.partner).title))}</small></span>
            <span class="cost">${r.cost}</span><button class="btn btn-sm" type="button" data-cm="redeem" data-id="${r.id}" ${bal >= r.cost ? '' : `disabled title="${esc(t('pt.short'))}"`}>${t('pt.redeem')}</button></li>`).join('')}</ul>
          <div class="cm-buy"><div><b>${t('pt.scanBuy')}</b><small class="muted">${t('pt.scanBuyText')}</small></div><button class="btn btn-ghost btn-sm" type="button" data-cm="buy">QR · NFC</button></div></div>
        <p class="muted" style="margin:14px 0 0">${t('pt.match')}</p>
      </div>
    </div>
    <section class="packs" aria-labelledby="pk-title">
      <span class="eyebrow">${t('pt.give')} · ${t('pk.eyebrow')}</span><h2 id="pk-title">${t('pk.title')}</h2><p class="muted" style="margin-top:0">${t('pk.lead')}</p>
      <div class="pack-grid">${CMD.packs.map(packCard).join('')}</div>
      <p class="muted">${t('pk.total', { a: `<b>${CMD.packs.reduce((a, k) => a + givenTo(k) + matchOf(k), 0)}</b>`, g: CMD.packs.reduce((a, k) => a + k.goal.target, 0) })}</p>
    </section>
    <div class="info-card" style="margin:18px 0"><h3>${t('pt.history')}</h3><ul class="history">
      ${stickerPts ? `<li><span>${t('h.sticker')}</span><b class="plus">+${stickerPts}</b></li>` : ''}
      ${quietCount() ? `<li><span>${t('h.quiet')}</span><b class="plus">+${quietCount() * rule('quiet-time').pts}</b></li>` : ''}
      ${hist || (stickerPts ? '' : `<li><span class="muted">${t('pt.noHistory')}</span></li>`)}</ul></div>
    <p class="muted">${t('pt.demo')}</p>
    <p style="margin:10px 0 40px"><button class="btn btn-ghost btn-sm" type="button" data-cm="reset">${t('pt.reset')}</button></p>
  </div>`;
}

function packCard(k) {
  const bal = points(), done = givenTo(k) + matchOf(k), ids = packStops(k);
  const have = ids.filter(id => album.stops[id]).length;
  const rw = CMD.rewards.filter(r => r.partner !== 'any' && partnerById(r.partner)?.pack === k.id);
  return `<article class="info-card pack goal">
    <span class="eyebrow">${esc(k.area)}</span><h3 style="margin:6px 0 2px">${esc(L(k.title))}</h3>
    <p class="muted" style="margin:0">${k.trails.map(id => trailById(id)).filter(Boolean).map(x => `<a href="#/trail/${x.id}">${esc(x.ref)} · ${esc(x.name)}</a>`).join('<br>')}</p>
    <p class="pack-meta"><small>${t('pk.yours', { n: have, m: ids.length })}</small></p>
    <p style="margin:10px 0 0"><b>${t('pk.partners')}:</b> ${CMD.partners.filter(p => p.pack === k.id).map(p => esc(L(p.name)) + ' · ' + esc(p.area)).join('; ')}</p>
    <p style="margin:6px 0 0"><a href="#/social" data-cm="go-tips" data-id="${k.id}">${t('pk.tips', { n: CM.posts.concat(examplePosts()).filter(p => p.kind === 'tip' && packOfPost(p)?.id === k.id).length })}</a></p>
    ${rw.length ? `<p style="margin:6px 0 0"><b>${t('pk.rewards')}:</b> ${rw.map(r => `${esc(L(r.title))} (${r.cost})`).join('; ')}</p>` : ''}
    <h4 style="margin:14px 0 4px">${esc(L(k.goal.title))}</h4><p style="margin:0">${esc(L(k.goal.text))}</p>
    <div class="bar"><span style="width:${Math.min(100, (done / k.goal.target) * 100)}%"></span></div>
    <small>${t('pk.goalSmall', { a: `<b>${givenTo(k)}</b>`, b: `<b>${matchOf(k)}</b>`, g: k.goal.target })}</small>
    <p style="margin:12px 0 0;display:flex;gap:8px;flex-wrap:wrap">${[10, 25, 50].map(n => `<button class="btn btn-sm ${n === 10 ? '' : 'btn-ghost'}" type="button" data-cm="give" data-n="${n}" data-id="${k.id}" ${bal >= n ? '' : 'disabled'}>${t('pt.giveBtn', { n })}</button>`).join('')}</p>
  </article>`;
}

/* ---------- Partner scan (QR with the camera, or NFC) ---------- */
let scan = null; // { mode: 'buy' | 'redeem', reward, stream, timer, nfc }
function stopScan() {
  if (!scan) return;
  clearInterval(scan.timer); scan.stream?.getTracks().forEach(tr => tr.stop()); scan.nfc?.abort();
  scan = null;
}
async function openScan(mode, rewardId) {
  stopScan();
  scan = { mode, reward: rewardId ? CMD.rewards.find(r => r.id === rewardId) : null };
  const session = scan;
  const qr = 'BarcodeDetector' in window, nfc = 'NDEFReader' in window;
  $('#dlg-community-body').innerHTML = `<h2 id="dlg-community-title">${t('scan.title')}</h2>
    ${scan.reward ? `<p><b>${esc(L(scan.reward.title))}</b> · ${scan.reward.cost}</p>` : ''}
    <p class="muted">${qr || nfc ? t('scan.text') : t('scan.noCamera')}</p>
    ${qr ? '<div class="cm-cam"><video id="cm-cam" playsinline muted autoplay></video><span class="cm-frame"></span></div>' : ''}
    <p class="muted" id="cm-scan-status">${nfc ? t('scan.nfc') : ''}</p>
    <div class="cm-demo"><small>${t('scan.demo')}</small>${CMD.packs.map(k => {
      const ps = CMD.partners.filter(p => p.pack === k.id && (!scan.reward || scan.reward.partner === 'any' || scan.reward.partner === p.id));
      return ps.length ? `<p><b>${esc(L(k.title))}</b> ${ps.map(p => `<button class="btn btn-ghost btn-sm" type="button" data-cm="scan-demo" data-id="${p.id}">${esc(L(p.name))}</button>`).join('')}</p>` : '';
    }).join('')}</div>
    <div class="dialog-actions"><button class="btn btn-ghost" type="button" data-close>${t('sc.form.cancel')}</button></div>`;
  $('#dlg-community').showModal();
  if (qr) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (scan !== session) { stream.getTracks().forEach(tr => tr.stop()); return; }
      session.stream = stream;
      const v = $('#cm-cam'); v.srcObject = stream;
      const det = new BarcodeDetector({ formats: ['qr_code'] });
      scan.timer = setInterval(async () => {
        if (scan !== session || !v.videoWidth) return;
        const codes = await det.detect(v).catch(() => []);
        if (scan === session && codes[0]) onCode(codes[0].rawValue);
      }, 400);
    } catch { if (scan === session) $('#cm-scan-status').textContent = t('scan.noCamera'); }
  }
  if (scan !== session) return;
  if (nfc) {
    try {
      scan.nfc = new AbortController();
      const reader = new NDEFReader();
      await reader.scan({ signal: scan.nfc.signal });
      reader.onreading = ev => { if (scan === session) for (const rec of ev.message.records) if (rec.recordType === 'text') onCode(new TextDecoder(rec.encoding || 'utf-8').decode(rec.data)); };
    } catch { /* NFC refused or not available: QR or demo still work */ }
  }
}
function onCode(raw) {
  if (!scan) return;
  const m = /^MTT1:P:([\w-]+)$/.exec(String(raw).trim()), p = m && partnerById(m[1]);
  if (!p) { $('#cm-scan-status').textContent = t('scan.unknown'); return; }
  const { mode, reward } = scan;
  if (mode === 'buy') {
    stopScan();
    const n = earn('local', p.id);
    if (n && !cmSave()) { CM.ledger.pop(); return; }
    refreshPoints();
    toast(n ? t('buy.ok', { p: L(p.name), n }) : t('buy.none', { p: L(p.name) }));
    rerenderCurrent(); openTable('p:' + p.id); return;
  }
  if (reward.partner !== 'any' && reward.partner !== p.id) { $('#cm-scan-status').textContent = t('scan.wrong'); return; }
  if (points() < reward.cost) { $('#cm-scan-status').textContent = t('pt.short'); return; }
  stopScan();
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = n => Array.from({ length: n }, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  const code = `MTT-${rnd(4)}-${rnd(4)}`;
  CM.ledger.push({ t: Date.now(), kind: 'spend', ref: reward.id, partner: p.id, pts: reward.cost, code });
  if (!cmSave()) { CM.ledger.pop(); return; }
  refreshPoints();
  const until = new Date(Date.now() + CMD.voucherMinutes * 6e4).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  $('#dlg-community-body').innerHTML = `<div class="voucher"><span class="eyebrow">${t('v.title')}</span>
    <h2>${esc(L(reward.title))}</h2><p>${esc(L(p.name))} · ${esc(p.area)}<br><small>${esc(L(packById(p.pack)?.title))}</small></p>
    <div class="v-code">${code}</div><p class="muted">${t('v.valid', { m: CMD.voucherMinutes, time: until })}</p>
    <p class="minus"><b>${t('v.spent', { n: reward.cost })}</b></p>
    <div class="dialog-actions" style="justify-content:center"><button class="btn" type="button" data-close>${t('v.done')}</button></div></div>`;
  rerenderCurrent();
}
function give(n, packId) {
  const k = packById(packId);
  if (!k || points() < n) return;
  CM.ledger.push({ t: Date.now(), kind: 'give', pack: k.id, pts: n });
  if (!cmSave()) { CM.ledger.pop(); return; }
  refreshPoints(); toast(t('give.ok', { n, g: L(k.goal.title) })); rerenderCurrent();
}

/* ---------- Events ---------- */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-cm]'); if (!el || el.disabled) return;
  const { cm, id } = el.dataset;
  if (cm === 'new') openComposer();
  else if (cm === 'publish') publish();
  else if (cm === 'use-sticker') { draft.photo = album.stops[draft.stop]?.photo || null; drawComposer(); }
  else if (cm === 'like') { CM.likes[id] = !CM.likes[id]; cmSave(); el.classList.toggle('is-on'); el.setAttribute('aria-pressed', String(!!CM.likes[id])); }
  else if (cm === 'share') openShare(id);
  else if (cm === 'share-img') shareImage();
  else if (cm === 'share-dl') downloadCard();
  else if (cm === 'share-copy') { try { await navigator.clipboard.writeText(shareCtx.caption); toast(t('so.copied')); } catch { $('#so-caption').select(); } }
  else if (cm === 'share-link') shareDone();
  else if (cm === 'tag') { try { await navigator.clipboard.writeText(id); } catch { /* blocked */ } toast(t('so.tagCopied', { h: id })); }
  else if (cm === 'redeem') openScan('redeem', id);
  else if (cm === 'buy') openScan('buy');
  else if (cm === 'scan-demo') onCode('MTT1:P:' + id);
  else if (cm === 'give') give(Number(el.dataset.n), id);
  else if (cm === 'sc-filter') { scPack = id; renderSocial(); }
  else if (cm === 'go-tips') { scPack = id; scKind = 'tip'; }
  else if (cm === 'sc-kind') { scKind = id; renderSocial(); }
  else if (cm === 'comments') { scOpen.has(id) ? scOpen.delete(id) : scOpen.add(id); renderSocial(); if (scOpen.has(id)) document.querySelector(`[data-cmt="${id}"]`)?.focus({ preventScroll: true }); }
  else if (cm === 'comment-send') sendComment(id);
  else if (cm === 'report') toast(t('cmt.reported'));
  else if (cm === 'table') openTable(id);
  else if (cm === 'table-send') sendTable();
  else if (cm === 'reset') { if (confirm(t('pt.resetConfirm'))) { CM = { ledger: [], posts: [], likes: {}, comments: {}, tables: {} }; cmSave(); refreshPoints(); rerenderCurrent(); } }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.matches?.('[data-cmt]')) { e.preventDefault(); sendComment(e.target.dataset.cmt); }
  else if (e.target.id === 'tb-input') { e.preventDefault(); sendTable(); }
});
const cmDlg = document.getElementById('dlg-community');
cmDlg.addEventListener('close', stopScan);
cmDlg.addEventListener('input', e => {
  if (!draft || !e.target.name) return;
  if (e.target.name === 'text') {
    draft.text = e.target.value;
    $('#cm-count').textContent = countHint();
    $('#cm-earn').textContent = '+' + draftEarns();
  }
});
cmDlg.addEventListener('change', async e => {
  if (!draft) return;
  const n = e.target.name;
  if (n === 'kind') { draft.kind = e.target.value; draft.place = placesFor(draft.stop)[0]; drawComposer(); }
  else if (n === 'stop') { draft.stop = e.target.value; draft.photo = album.stops[draft.stop]?.photo || null; draft.place = placesFor(draft.stop)[0]; drawComposer(); }
  else if (n === 'place') { draft.place = e.target.value; $('#cm-earn').textContent = '+' + draftEarns(); }
  else if (n === 'file' && e.target.files[0]) { try { draft.photo = await shrink(e.target.files[0]); } catch { /* unreadable image */ } drawComposer(); }
});
refreshPoints();
// The first route() ran before this file loaded: draw these views now if the page opened on them
if (['social', 'points'].includes(hashParts()[0])) rerenderCurrent();
