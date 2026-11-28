/* Camera controller: getUserMedia -> canvas render loop -> filter -> capture.
 * Falls back to a picked photo when the camera is unavailable (no HTTPS,
 * permission denied, or a sandboxed preview). */
(function (MTT) {
  const W = 720, H = 960; // 3:4 portrait output
  let el, canvas, ctx, video, stream = null, img = null, raf = 0, facing = 'user';
  let current = null, available = [], s = null, onCapture = null, drag = null;
  const frame = document.createElement('canvas'); frame.width = W; frame.height = H;
  const fctx = frame.getContext('2d', { willReadFrequently: false });
  let trackMs = 0, tick = 0, last = { face: null, mask: null }, trackState = 'off';

  const $ = (q) => el.querySelector(q);

  function build() {
    el = document.createElement('div');
    el.className = 'cam hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Story camera');
    el.innerHTML = `
      <div class="bar-top">
        <button class="round" data-a="close" aria-label="Close camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <div class="sp"><b>Story camera</b><div class="tiny" data-r="status" style="color:#cfd8cf"></div><div class="tiny" data-r="track" style="color:#f0c27a"></div></div>
        <label class="round" aria-label="Use a photo instead" title="Use a photo"><input type="file" accept="image/*" data-a="file" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg></label>
      </div>
      <div class="stage"><canvas width="${W}" height="${H}"></canvas></div>
      <div class="hint" data-r="hint"></div>
      <div class="opts" data-r="opts"></div>
      <div class="filters" data-r="filters" role="group" aria-label="Filters"></div>
      <div class="controls">
        <button class="round" data-a="smaller" aria-label="Smaller crown">−</button>
        <button class="shutter" data-a="shoot" aria-label="Take photo"></button>
        <button class="round" data-a="bigger" aria-label="Bigger crown">+</button>
        <button class="round" data-a="flip" aria-label="Switch camera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h11l-3-3M20 17H9l3 3"/></svg></button>
      </div>`;
    document.body.appendChild(el);
    canvas = el.querySelector('canvas'); ctx = canvas.getContext('2d');
    video = document.createElement('video'); video.playsInline = true; video.muted = true; video.setAttribute('playsinline', '');
    el.addEventListener('click', onClick);
    $('[data-a=file]').addEventListener('change', onFile);
    canvas.addEventListener('pointerdown', (e) => {
      if (!current || !current.draggable) return;
      const p = toCanvas(e);
      const dl = s.lamp ? Math.hypot(p.x - s.lamp.x, p.y - s.lamp.y) : Infinity, dc = Math.hypot(p.x - s.anchor.x, p.y - s.anchor.y);
      drag = current.lamp && (s.face || dl < dc) ? 'lamp' : s.face ? null : 'anchor';
      if (drag) { canvas.setPointerCapture(e.pointerId); move(e); }
    });
    canvas.addEventListener('pointermove', (e) => drag && move(e));
    canvas.addEventListener('pointerup', () => (drag = false));
  }
  // canvas is letterboxed with object-fit: contain
  function toCanvas(e) {
    const r = canvas.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H);
    const ox = (r.width - W * k) / 2, oy = (r.height - H * k) / 2;
    return { x: (e.clientX - r.left - ox) / (W * k), y: (e.clientY - r.top - oy) / (H * k) };
  }
  function move(e) { const p = toCanvas(e); if (drag === 'lamp') s.lamp = p; else if (drag === 'anchor') s.anchor = p; }

  function onClick(e) {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const act = a.dataset.a;
    if (act === 'close') close();
    else if (act === 'shoot') capture();
    else if (act === 'flip') { facing = facing === 'user' ? 'environment' : 'user'; startCamera(); }
    else if (act === 'bigger') s.scale = Math.min(2.2, s.scale * 1.12);
    else if (act === 'smaller') s.scale = Math.max(0.5, s.scale / 1.12);
    else if (act === 'filter') select(a.dataset.id);
    else if (act === 'opt') { s.option = a.dataset.v; renderOpts(); }
  }

  function onFile(e) {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const i = new Image();
    i.onload = () => { img = i; stopStream(); status('Using your photo'); };
    i.src = URL.createObjectURL(f);
    e.target.value = '';
  }

  function status(t) { $('[data-r=status]').textContent = t; }

  async function startCamera() {
    stopStream(); img = null;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status('Camera not available here. Use the photo button (needs HTTPS or localhost).'); return;
    }
    status('Starting camera…');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      video.srcObject = stream; await video.play();
      status(facing === 'user' ? 'Front camera' : 'Back camera');
    } catch (err) {
      status(err && err.name === 'NotAllowedError' ? 'Camera permission denied. Use the photo button instead.' : 'Camera unavailable. Use the photo button instead.');
    }
  }
  function stopStream() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }

  /* Draw the camera/photo into the offscreen frame (cropped to 3:4, mirrored
   * for the front camera). Tracking runs on this frame, so landmarks are
   * already in output pixel space. Returns false while waiting for a source. */
  function drawSource() {
    const src = img || (stream && video.readyState >= 2 ? video : null);
    if (!src) {
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16351f'); g.addColorStop(1, '#3f6e48');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.font = '600 26px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Waiting for camera or photo', W / 2, H * 0.45);
      return false;
    }
    const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
    const k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k;
    fctx.save();
    if (src === video && facing === 'user') { fctx.translate(W, 0); fctx.scale(-1, 1); }
    fctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    fctx.restore();
    ctx.drawImage(frame, 0, 0);
    return true;
  }

  function track() {
    const T = window.FaceTracker;
    if (!T || !T.ready) return;
    // adaptive: skip every other frame on slow devices
    tick++;
    if (trackMs > 45 && tick % 2) { s.face = last.face; s.faces = last.faces || []; s.mask = last.mask; return; }
    const t0 = performance.now();
    last = T.process(frame, !!(current && current.needsMask));
    trackMs = trackMs * 0.8 + (performance.now() - t0) * 0.2;
    s.face = last.face; s.faces = last.faces || []; s.mask = last.mask;
    const st = s.faces.length > 1 ? `Face tracking on · ${s.faces.length} faces` : s.face ? 'Face tracking on' : 'Looking for a face…';
    if (st !== trackState) { trackState = st; setTrack(st); }
  }
  function setTrack(t) { const e = $('[data-r=track]'); if (e) e.textContent = t; }
  async function startTracking() {
    if (!window.FaceTracker) return;
    setTrack('Loading face tracking…');
    const ok = await window.FaceTracker.ensure({ segmentation: !!(current && current.needsMask) });
    trackState = '';
    if (!ok) setTrack('Face tracking unavailable on this device: drag to place');
  }

  function loop(t) {
    if (drawSource()) track();
    if (current) { ctx.save(); current.draw(ctx, W, H, t, s); ctx.restore(); }
    raf = requestAnimationFrame(loop);
  }

  function select(id) {
    current = MTT.filters[id]; s.particles = null;
    s.option = current.options ? current.options[0] : null;
    el.querySelectorAll('[data-a=filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
    $('[data-r=hint]').textContent = current.hint || '';
    if (current.needsMask && window.FaceTracker && !window.FaceTracker.segReady) startTracking();
    ['smaller', 'bigger'].forEach((a) => $(`[data-a=${a}]`).classList.toggle('hidden', !current.draggable));
    renderOpts();
  }
  function renderOpts() {
    const o = current.options || [];
    $('[data-r=opts]').innerHTML = o.map((v) => `<button data-a="opt" data-v="${v}" aria-pressed="${v === s.option}">${v}</button>`).join('');
  }

  function capture() {
    canvas.toBlob((blob) => { if (blob && onCapture) onCapture(blob, current); }, 'image/jpeg', 0.92);
  }

  /* filters: [{id, unlocked}] ; startId: filter to select */
  function open(filters, startId, captureCb) {
    if (!el) build();
    available = filters; onCapture = captureCb;
    s = { anchor: { x: 0.5, y: 0.3 }, lamp: { x: 0.16, y: 0.8 }, scale: 1, option: null, particles: null, face: null, faces: [], mask: null };
    if (window.FaceTracker) window.FaceTracker.reset();
    $('[data-r=filters]').innerHTML = filters.map((f) => {
      const F = MTT.filters[f.id];
      return `<button data-a="filter" data-id="${f.id}" ${f.unlocked ? '' : 'disabled'} aria-pressed="false">${F.name}${f.unlocked ? '' : ' · locked'}</button>`;
    }).join('');
    const first = filters.find((f) => f.id === startId && f.unlocked) || filters.find((f) => f.unlocked);
    select(first.id);
    el.classList.remove('hidden'); document.body.style.overflow = 'hidden';
    startCamera(); startTracking(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close() {
    stopStream(); cancelAnimationFrame(raf); img = null;
    if (el) el.classList.add('hidden'); document.body.style.overflow = '';
  }

  MTT.camera = { open, close };
})(window.MTT);
