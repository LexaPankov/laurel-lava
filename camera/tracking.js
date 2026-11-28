/* Face tracking + person segmentation with MediaPipe Tasks Vision.
 * Self-contained: exposes window.FaceTracker. Loads lazily from local files
 * (vendor/mediapipe, models/) the first time a tracked filter opens.
 *
 * FaceTracker.ensure({ segmentation }) -> Promise<boolean>  (false if unsupported)
 * FaceTracker.process(frameCanvas, wantMask) -> { face, faces, mask }
 *   Runs on an already cropped/mirrored frame, so every coordinate is in the
 *   frame canvas pixel space.
 *   faces: up to 4, biggest first; face = faces[0]
 *   face: { lm:[{x,y}], cx, cy, w, h, angle, top, chin, mouth, mouthOpen, left, right } | null
 *   mask: HTMLCanvasElement (alpha = person) | null */
(function () {
  const base = new URL('.', document.currentScript ? document.currentScript.src : location.href).href; // the camera/ folder
  let mp = null, fileset = null, face = null, seg = null, loading = null, segLoading = null;
  let lastTs = 0, prev = [];
  const maskCanvas = document.createElement('canvas');

  async function create(Task, opts) {
    try { return await Task.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'GPU' } }); }
    catch (e) { return await Task.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } }); }
  }
  async function loadCore() {
    mp = await import(base + 'vendor/mediapipe/vision_bundle.mjs');
    fileset = await mp.FilesetResolver.forVisionTasks(base + 'vendor/mediapipe/wasm');
    face = await create(mp.FaceLandmarker, {
      baseOptions: { modelAssetPath: base + 'models/face_landmarker.task' },
      runningMode: 'VIDEO', numFaces: 4, minFaceDetectionConfidence: 0.5, minTrackingConfidence: 0.5
    });
  }
  async function loadSeg() {
    seg = await create(mp.ImageSegmenter, {
      baseOptions: { modelAssetPath: base + 'models/selfie_segmenter.tflite' },
      runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true
    });
  }

  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lerp = (a, b, k) => a + (b - a) * k;
  function lerpAngle(a, b, k) { let x = b - a; while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return a + x * k; }

  function geometry(raw, W, H) {
    const lm = raw.map((p) => ({ x: p.x * W, y: p.y * H }));
    let left = lm[234], right = lm[454];
    if (right.x < left.x) [left, right] = [right, left];
    const top = lm[10], chin = lm[152];
    const g = {
      lm, left, right, top, chin,
      mouth: { x: (lm[13].x + lm[14].x) / 2, y: (lm[13].y + lm[14].y) / 2 },
      mouthOpen: d(lm[13], lm[14]) / Math.max(1, d(top, chin)), // ~0 closed, >0.08 open
      w: d(left, right), h: d(top, chin),
      angle: Math.atan2(right.y - left.y, right.x - left.x),
      cx: top.x, cy: top.y
    };
    // light smoothing against the same face in the previous frame (nearest centre)
    let best = null, bd = Infinity;
    for (const p of prev) { const dd = Math.hypot(p.cx - g.cx, p.cy - g.cy); if (dd < bd) { bd = dd; best = p; } }
    if (best && bd < g.w * 0.6) {
      const k = 0.55;
      g.cx = lerp(best.cx, g.cx, k); g.cy = lerp(best.cy, g.cy, k);
      g.w = lerp(best.w, g.w, k); g.h = lerp(best.h, g.h, k); g.angle = lerpAngle(best.angle, g.angle, k);
    }
    return g;
  }

  function maskFrom(result, W, H) {
    const m = result && result.confidenceMasks && result.confidenceMasks[0];
    if (!m) return null;
    const mw = m.width, mh = m.height, data = m.getAsFloat32Array();
    maskCanvas.width = mw; maskCanvas.height = mh;
    const mctx = maskCanvas.getContext('2d');
    const img = mctx.createImageData(mw, mh);
    for (let i = 0; i < data.length; i++) { const a = Math.max(0, Math.min(1, (data[i] - 0.25) / 0.5)); img.data[i * 4 + 3] = a * 255; }
    mctx.putImageData(img, 0, 0);
    return maskCanvas;
  }

  window.FaceTracker = {
    ready: false, segReady: false, error: null,
    async ensure({ segmentation } = {}) {
      try {
        if (!loading) loading = loadCore();
        await loading; this.ready = true;
        if (segmentation) { if (!segLoading) segLoading = loadSeg(); await segLoading; this.segReady = true; }
        return true;
      } catch (e) { this.error = e; console.warn('Face tracking unavailable:', e); return false; }
    },
    process(frame, wantMask) {
      const out = { face: null, faces: [], mask: null };
      if (!this.ready) return out;
      let ts = performance.now(); if (ts <= lastTs) ts = lastTs + 1; lastTs = ts;
      try {
        const r = face.detectForVideo(frame, ts);
        out.faces = (r.faceLandmarks || []).map((f) => geometry(f, frame.width, frame.height));
        out.faces.sort((a, b) => b.w - a.w); // biggest (closest) face first
        prev = out.faces.map((f) => ({ cx: f.cx, cy: f.cy, w: f.w, h: f.h, angle: f.angle }));
        out.face = out.faces[0] || null;
        if (wantMask && this.segReady) seg.segmentForVideo(frame, ts, (res) => { out.mask = maskFrom(res, frame.width, frame.height); });
      } catch (e) { /* skip this frame */ }
      return out;
    },
    reset() { prev = []; }
  };
})();
