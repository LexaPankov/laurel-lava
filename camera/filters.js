/* Canvas camera filters. Each filter: { id, name, options?, draw(ctx, W, H, t, s) }
 * s = per-session state { anchor:{x,y} (0..1), scale, option, particles }.
 * Filters are drawn on top of the camera frame every animation frame and
 * baked into the captured photo. No external images: everything is procedural. */
(function (MTT) {
  const TAU = Math.PI * 2;

  /* Laurel leaf: lanceolate shape, two-tone gradient, midrib and soft shadow. */
  function leaf(ctx, x, y, len, ang, col, shade = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    const w = len * 0.24;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.25, -w * 1.25, len * 0.7, -w * 0.95, len, 0);
    ctx.bezierCurveTo(len * 0.7, w * 0.95, len * 0.25, w * 1.25, 0, 0);
    const g = ctx.createLinearGradient(0, -w, 0, w);
    g.addColorStop(0, shade ? '#1d3f22' : '#5fa45a'); g.addColorStop(0.5, col); g.addColorStop(1, shade ? '#10261a' : '#24502d');
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = len * 0.12; ctx.shadowOffsetY = len * 0.04;
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(230,240,200,.45)'; ctx.lineWidth = Math.max(1, len * 0.025);
    ctx.beginPath(); ctx.moveTo(len * 0.05, 0); ctx.quadraticCurveTo(len * 0.5, -w * 0.15, len * 0.93, 0); ctx.stroke();
    ctx.restore();
  }

  /* Drop-in art: a PNG in assets/<filter-id>.png (e.g. rendered in Blender with a
   * transparent background) replaces the procedural headpiece and is placed on
   * the tracked face. Files live in camera/assets/ (Blender renders). */
  const assets = {};
  MTT.filterAssets = MTT.filterAssets || ['laurel-lamp', 'lamp', 'firecrest', 'beef', 'valley.jpg'];
  MTT.loadFilterAssets = function () {
    for (const file of MTT.filterAssets || []) {
      const id = file.replace(/\.(png|jpe?g|webp)$/, ''), im = new Image();
      im.onload = () => { assets[id] = im; };
      im.src = `camera/assets/${file.includes('.') ? file : file + '.png'}`;
    }
  };
  function drawAsset(ctx, id, face, spec) {
    const im = assets[id]; if (!im || !face) return false;
    const w = face.w * spec.width, h = w * (im.naturalHeight / im.naturalWidth);
    ctx.save(); ctx.translate(face.cx, face.cy); ctx.rotate(face.angle);
    ctx.drawImage(im, -w / 2, -h * spec.anchorY + face.h * spec.dy, w, h);
    ctx.restore(); return true;
  }

  /* Laurel wreath worn on the head: an ellipse band centred above the forehead.
   * Back half is drawn first and darker, front half on top, leaves sweep back. */
  function wreath(ctx, cx, cy, rx, angle, t) {
    const ry = rx * 0.26, n = 8, len = rx * 0.62;
    const greens = ['#3f8a4a', '#2e6b34', '#4f9a52', '#357a3c'];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
    const sway = (i) => Math.sin(t / 650 + i * 1.7) * 0.05;
    // back of the wreath: darker leaves peeking above the head
    for (let i = 0; i < 10; i++) {
      const u = -0.95 + (i / 9) * 1.9;
      const x = rx * u, y = -ry * Math.sqrt(1 - u * u);
      leaf(ctx, x, y, len * (0.45 + 0.12 * Math.sin(i * 2.3)), -Math.PI / 2 + u * 1.5 + sway(i), greens[i % 4], 1);
    }
    // twig band across the forehead
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = Math.max(2, rx * 0.04);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    // front: two branches growing from the sides towards the centre, leaves up and out
    for (let i = 0; i < n; i++) {
      for (const side of [-1, 1]) {
        const u = side * (1 - i / n);
        const x = rx * u, y = ry * Math.sqrt(1 - u * u);
        const toward = side < 0 ? 0 : Math.PI; // tip points towards the front centre
        const k = len * (1 - i * 0.03);
        leaf(ctx, x, y, k, toward + side * 0.95 + sway(i), greens[(i + 1) % 4]);
        leaf(ctx, x, y, k * 0.85, toward + side * 0.35 + sway(i + 3), greens[(i + 3) % 4]);
      }
    }
    // dark laurel berries near the front
    for (let i = 0; i < 6; i++) {
      const u = (i - 2.5) * 0.17;
      const bx = rx * u, by = ry * Math.sqrt(1 - u * u) - len * 0.25;
      const g = ctx.createRadialGradient(bx - rx * 0.01, by - rx * 0.01, 0, bx, by, rx * 0.045);
      g.addColorStop(0, '#7a6a9a'); g.addColorStop(1, '#1d1428');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rx * 0.045, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  /* Where the headpiece goes: tracked face if any, otherwise the dragged anchor. */
  function headAnchor(s, W, H, face) {
    face = face || s.face;
    if (face) {
      const f = face, up = f.h * 0.0;
      return { x: f.cx + Math.sin(f.angle) * up, y: f.cy - Math.cos(f.angle) * up, rx: f.w * 0.62 * s.scale, angle: f.angle };
    }
    return { x: s.anchor.x * W, y: s.anchor.y * H, rx: W * 0.24 * s.scale, angle: 0 };
  }

  function vignette(ctx, W, H, col, inner = 0.45) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * inner * 0.6, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function caption(ctx, W, H, title, sub) {
    const h = H * 0.085;
    const g = ctx.createLinearGradient(0, H - h * 1.8, 0, H);
    g.addColorStop(0, 'rgba(10,20,12,0)'); g.addColorStop(1, 'rgba(10,20,12,.85)');
    ctx.fillStyle = g; ctx.fillRect(0, H - h * 1.8, W, h * 1.8);
    ctx.fillStyle = '#fff6e0'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `800 ${Math.round(h * 0.42)}px 'Young Serif', Georgia, serif`;
    ctx.fillText(title, W * 0.05, H - h * 0.62);
    ctx.fillStyle = '#f0a43a'; ctx.font = `600 ${Math.round(h * 0.24)}px Raleway, system-ui, sans-serif`;
    ctx.fillText(sub, W * 0.05, H - h * 0.24);
  }

  /* Rising particles (embers / glow motes). */
  function particles(ctx, W, H, s, opt) {
    const P = s.particles || (s.particles = []);
    while (P.length < opt.count) P.push(spawn(W, H, opt, true));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      p.y -= p.v * H * 0.004; p.x += Math.sin(p.y / (H * 0.05) + p.ph) * W * 0.0015; p.life -= 0.006;
      if (p.y < H * opt.top || p.life <= 0) { P[i] = spawn(W, H, opt, false); continue; }
      const r = p.r * Math.min(W, H);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      g.addColorStop(0, `rgba(255,${opt.green + p.c},60,${0.9 * p.life})`);
      g.addColorStop(0.3, `rgba(255,${opt.green - 40 + p.c},20,${0.35 * p.life})`);
      g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function spawn(W, H, opt, anywhere) {
    return {
      x: Math.random() * W, y: anywhere ? H * (opt.top + Math.random() * (1 - opt.top)) : H * (0.95 + Math.random() * 0.1),
      v: 0.4 + Math.random() * 1.2, r: 0.002 + Math.random() * 0.004, ph: Math.random() * TAU, life: 0.6 + Math.random() * 0.4, c: Math.round(Math.random() * 60)
    };
  }

  function lamp(ctx, x, y, size, t) {
    const flick = 1 + Math.sin(t / 90) * 0.06 + Math.sin(t / 37) * 0.04;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - size * 0.55, 0, x, y - size * 0.55, size * 3.2 * flick);
    g.addColorStop(0, 'rgba(255,200,90,.75)'); g.addColorStop(0.35, 'rgba(255,140,40,.25)'); g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - size * 4, y - size * 4, size * 8, size * 8);
    ctx.restore();
    const fx = x + size * 1.08, fy = y - size * 0.2, fh = size * 0.75 * flick;
    const art = assets.lamp;
    if (art) { // Blender render; the wick sits at (0.974, 0.136) of the image
      const w = size * 2.7, h = w * art.naturalHeight / art.naturalWidth;
      ctx.drawImage(art, fx - w * 0.974, fy - h * 0.136, w, h);
    } else {
    // clay bowl lamp with spout
    ctx.fillStyle = '#8a4b26';
    ctx.beginPath(); ctx.ellipse(x, y, size * 0.85, size * 0.38, 0, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + size * 0.6, y); ctx.lineTo(x + size * 1.15, y - size * 0.18); ctx.lineTo(x + size * 0.75, y + size * 0.16); ctx.fill();
    ctx.fillStyle = '#b5683a'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.85, size * 0.14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.ellipse(x, y, size * 0.6, size * 0.08, 0, 0, TAU); ctx.fill();
    }
    // flame
    const fg = ctx.createLinearGradient(fx, fy, fx, fy - fh);
    fg.addColorStop(0, '#ff7a1a'); fg.addColorStop(0.5, '#ffc24a'); fg.addColorStop(1, '#fff6d0');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(fx - size * 0.16, fy);
    ctx.quadraticCurveTo(fx - size * 0.2, fy - fh * 0.5, fx + Math.sin(t / 120) * size * 0.05, fy - fh);
    ctx.quadraticCurveTo(fx + size * 0.2, fy - fh * 0.5, fx + size * 0.16, fy); ctx.closePath(); ctx.fill();
  }

  const F = {};

  F['laurel-lamp'] = {
    id: 'laurel-lamp', tracked: true, name: 'Laurel lamp', chapter: 'ch1', draggable: true, lamp: true,
    hint: 'A laurel crown for everyone in the frame. Drag the oil lamp anywhere; − and + resize the crowns.',
    draw(ctx, W, H, t, s) {
      // warm lamplight grade
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,170,70,.45)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      vignette(ctx, W, H, 'rgba(30,14,0,.7)');
      const lp = s.lamp || { x: 0.16, y: 0.8 }, lx = lp.x * W, ly = lp.y * H;
      const faces = s.faces && s.faces.length ? s.faces : [null];
      for (const f of faces) {
        if (f) { // light from the lamp falls on each face
          ctx.save(); ctx.globalCompositeOperation = 'soft-light';
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, Math.hypot(W, H) * 0.6);
          g.addColorStop(0, 'rgba(255,190,90,.7)'); g.addColorStop(1, 'rgba(255,150,50,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.cx, f.cy + f.h * 0.5, f.h * 0.8, 0, TAU); ctx.fill(); ctx.restore();
        }
        if (!drawAsset(ctx, 'laurel-lamp', f, { width: 1.45 * s.scale, anchorY: 0.62, dy: -0.01 })) {
          const h = headAnchor(s, W, H, f);
          wreath(ctx, h.x, h.y, h.rx, h.angle, t);
        }
      }
      lamp(ctx, lx, ly, W * 0.09, t);
      caption(ctx, W, H, 'The Plateau of Laurels', 'Laurel & Lava · Chapter 1 · Chão dos Louros');
    }
  };

  /* Madeira firecrest (bis-bis, endemic): olive-green back, white brow,
   * black eye stripe, orange-yellow crown. Hops on the head and flutters. */
  function firecrest(ctx, x, y, size, t, facing) {
    const hop = Math.max(0, Math.sin(t / 260)) ** 3 * size * 0.5;
    const flap = Math.sin(t / 40) * (Math.sin(t / 1300) > 0.6 ? 1 : 0.08);
    ctx.save(); ctx.translate(x, y - hop); ctx.scale(facing, 1);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(0, hop + size * 0.5, size * 0.35, size * 0.07, 0, 0, TAU); ctx.fill();
    const art = assets.firecrest;
    if (art) { // Blender render, facing right, feet at the bottom edge
      const w = size * 3.0, h = w * art.naturalHeight / art.naturalWidth;
      const sq = 1 + (hop > 0 ? 0.04 : -0.03) * Math.sin(t / 130); // squash and stretch while hopping
      ctx.scale(1 / sq, sq);
      ctx.drawImage(art, -w * 0.5, size * 0.55 - h, w, h);
      ctx.restore(); return;
    }
    // legs
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = size * 0.06;
    ctx.beginPath(); ctx.moveTo(-size * 0.1, size * 0.35); ctx.lineTo(-size * 0.12, size * 0.55); ctx.moveTo(size * 0.1, size * 0.35); ctx.lineTo(size * 0.12, size * 0.55); ctx.stroke();
    // tail
    ctx.fillStyle = '#4f5f2e'; ctx.beginPath(); ctx.moveTo(-size * 0.45, size * 0.05); ctx.lineTo(-size * 1.0, -size * 0.05); ctx.lineTo(-size * 0.95, size * 0.2); ctx.closePath(); ctx.fill();
    // body
    const g = ctx.createRadialGradient(size * 0.1, -size * 0.1, size * 0.1, 0, 0, size * 0.7);
    g.addColorStop(0, '#c9cf8a'); g.addColorStop(0.5, '#8a9a45'); g.addColorStop(1, '#5d6e2c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, size * 0.55, size * 0.42, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#efe8d0'; ctx.beginPath(); ctx.ellipse(size * 0.12, size * 0.18, size * 0.32, size * 0.2, -0.2, 0, TAU); ctx.fill();
    // wing
    ctx.save(); ctx.translate(-size * 0.05, -size * 0.05); ctx.rotate(-0.3 - flap * 0.9);
    ctx.fillStyle = '#56682a'; ctx.beginPath(); ctx.ellipse(-size * 0.15, 0, size * 0.38, size * 0.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f2f0e0'; ctx.lineWidth = size * 0.04; ctx.beginPath(); ctx.moveTo(-size * 0.4, size * 0.02); ctx.lineTo(size * 0.1, size * 0.02); ctx.stroke();
    ctx.restore();
    // head
    const hx = size * 0.42, hy = -size * 0.32, hr = size * 0.3;
    ctx.fillStyle = '#7d8f3c'; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9a1a'; ctx.beginPath(); ctx.ellipse(hx - hr * 0.1, hy - hr * 0.78, hr * 0.75, hr * 0.28, 0.1, 0, TAU); ctx.fill(); // crown
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.ellipse(hx - hr * 0.1, hy - hr * 0.72, hr * 0.5, hr * 0.15, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = hr * 0.18; ctx.beginPath(); ctx.moveTo(hx - hr * 0.7, hy - hr * 0.42); ctx.lineTo(hx + hr * 0.6, hy - hr * 0.42); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = hr * 0.16; ctx.beginPath(); ctx.moveTo(hx - hr * 0.6, hy - hr * 0.15); ctx.lineTo(hx + hr * 0.75, hy - hr * 0.12); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + hr * 0.3, hy - hr * 0.1, hr * 0.16, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + hr * 0.35, hy - hr * 0.15, hr * 0.05, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.moveTo(hx + hr * 0.9, hy - hr * 0.05); ctx.lineTo(hx + hr * 1.35, hy + hr * 0.05); ctx.lineTo(hx + hr * 0.9, hy + hr * 0.18); ctx.fill();
    ctx.restore();
  }
  F['wood-grain'] = {
    id: 'wood-grain', tracked: true, name: 'Bis-bis', chapter: 'ch2',
    options: ['Til', 'Vinhático', 'Laurel'],
    hint: 'A Madeira firecrest lands on your head. Pick the tree in view for the wood frame.',
    draw(ctx, W, H, t, s) {
      const b = Math.round(Math.min(W, H) * 0.05);
      const tones = { 'Til': ['#2a1a10', '#3d2616'], 'Vinhático': ['#7a3a1c', '#9a5030'], 'Laurel': ['#8a6a3c', '#a8854e'] };
      const [d, l] = tones[s.option] || tones['Laurel'];
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.roundRect(b, b, W - 2 * b, H - 2 * b, b); ctx.clip('evenodd');
      ctx.fillStyle = l; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = d; ctx.lineWidth = Math.max(1.5, b * 0.08);
      for (let i = -4; i < 40; i++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const y = i * (H / 34) + Math.sin(x / (W * 0.08) + i * 0.7) * b * 0.4 + Math.sin(x / (W * 0.021) + i) * b * 0.08;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
      // the bird: on the head of each face (or wandering along the top when no face)
      const faces = s.faces && s.faces.length ? s.faces : [null];
      faces.forEach((f, i) => {
        const size = f ? f.w * 0.4 : W * 0.1;
        const walk = Math.sin(t / 2200 + i * 2) * (f ? f.w * 0.18 : W * 0.3);
        const facing = Math.cos(t / 2200 + i * 2) >= 0 ? 1 : -1;
        let x = W / 2 + walk, y = H * 0.2;
        if (f) { const up = f.h * 0.28; x = f.cx + Math.sin(f.angle) * up + Math.cos(f.angle) * walk; y = f.cy - Math.cos(f.angle) * up + Math.sin(f.angle) * walk; }
        firecrest(ctx, x, y, size, t + i * 500, facing);
        if (Math.sin(t / 1700 + i) > 0.75) { // "bis-bis" call
          ctx.font = `700 ${Math.round(size * 0.45)}px Raleway, sans-serif`; ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(20,12,6,.75)'; const tw = ctx.measureText('bis-bis!').width + size * 0.4;
          ctx.beginPath(); ctx.roundRect(x + size * 0.6, y - size * 1.5, tw, size * 0.7, size * 0.3); ctx.fill();
          ctx.fillStyle = '#fff6e0'; ctx.fillText('bis-bis!', x + size * 0.6 + tw / 2, y - size * 1.0);
        }
      });
      // plaque
      const facts = { 'Til': 'til heartwood turns black after ~40 years', 'Vinhático': 'vinhático was exported as “Madeira mahogany”', 'Laurel': 'laurel berries once lit rural homes' };
      const pw = W * 0.8, ph = H * 0.085, px = (W - pw) / 2, py = H - b - ph - H * 0.015;
      ctx.fillStyle = 'rgba(20,12,6,.82)'; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, ph * 0.2); ctx.fill();
      ctx.strokeStyle = '#f0a43a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e0';
      ctx.font = `800 ${Math.round(ph * 0.34)}px 'Young Serif', Georgia, serif`; ctx.fillText('Madeira firecrest · bis-bis', W / 2, py + ph * 0.45);
      ctx.fillStyle = '#f0c27a'; ctx.font = `600 ${Math.round(ph * 0.2)}px Raleway, sans-serif`; ctx.fillText(`Endemic. In a ${s.option || 'laurel'} frame: ${facts[s.option] || facts.Laurel}`, W / 2, py + ph * 0.78, pw * 0.94);
      ctx.fillStyle = '#fff6e0'; ctx.font = `600 ${Math.round(b * 0.5)}px Raleway, sans-serif`;
      ctx.fillText('Madeira Mahogany · Laurel & Lava · Chapter 2', W / 2, b * 0.75);
    }
  };

  const mistLayer = document.createElement('canvas');
  function mist(L, W, H, t) {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 0.23 + t / 40000 * (1 + i % 3)) % 1.4 - 0.2) * W;
      const y = H * (0.25 + (i % 4) * 0.17) + Math.sin(t / 3000 + i) * H * 0.03;
      const r = W * (0.35 + (i % 3) * 0.12);
      const g = L.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(235,240,232,.55)'); g.addColorStop(1, 'rgba(235,240,232,0)');
      L.fillStyle = g; L.fillRect(0, 0, W, H);
    }
  }
  function laurelTree(L, x, base, h, flip) {
    L.save(); L.translate(x, base); L.scale(flip, 1);
    L.fillStyle = 'rgba(18,40,24,.35)';
    L.fillRect(-h * 0.03, -h * 0.55, h * 0.06, h * 0.55);
    for (const [cx, cy, r] of [[0, -0.7, 0.28], [-0.2, -0.55, 0.22], [0.22, -0.58, 0.24], [0.05, -0.92, 0.2]]) { L.beginPath(); L.arc(cx * h, cy * h, r * h, 0, TAU); L.fill(); }
    L.restore();
  }
  F['valley'] = {
    id: 'valley', tracked: true, name: 'Laurel mist', chapter: 'ch3', needsMask: true,
    hint: 'You are at the viewpoint: the misty laurel valley down to the Atlantic appears behind you.',
    draw(ctx, W, H, t, s) {
      mistLayer.width = W; mistLayer.height = H;
      const L = mistLayer.getContext('2d');
      const bg = assets.valley;
      if (bg) { // Blender render of a misty laurel valley, slowly drifting (Ken Burns)
        const k = Math.max(W / bg.naturalWidth, H / bg.naturalHeight) * 1.08;
        const w = bg.naturalWidth * k, h = bg.naturalHeight * k;
        const dx = (W - w) / 2 + Math.sin(t / 7000) * (w - W) * 0.45, dy = (H - h) / 2 + Math.cos(t / 9000) * (h - H) * 0.3;
        L.drawImage(bg, dx, dy, w, h);
        L.globalAlpha = 0.45; mist(L, W, H, t); L.globalAlpha = 1;
      } else {
        L.fillStyle = 'rgba(200,214,200,.35)'; L.fillRect(0, 0, W, H);       // general haze
        laurelTree(L, W * 0.08, H * 0.95, H * 0.75, 1);
        laurelTree(L, W * 0.95, H * 0.98, H * 0.85, -1);
        mist(L, W, H, t);
      }
      if (s.mask) { L.globalCompositeOperation = 'destination-out'; L.drawImage(s.mask, 0, 0, W, H); }
      else { // no segmentation yet: keep the centre clear
        L.globalCompositeOperation = 'destination-out';
        const g = L.createRadialGradient(W / 2, H * 0.45, W * 0.15, W / 2, H * 0.45, W * 0.55);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(0, 0, W, H);
      }
      ctx.drawImage(mistLayer, 0, 0);
      // soft cool grade
      if (!bg) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(150,190,170,.35)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      // a thin line of the valley down to the sea, low in the frame (only without the valley backdrop)
      if (!bg) {
      ctx.save(); ctx.setLineDash([W * 0.02, W * 0.015]); ctx.lineDashOffset = -t / 40;
      ctx.strokeStyle = 'rgba(240,164,58,.9)'; ctx.lineWidth = Math.max(3, W * 0.006);
      ctx.beginPath(); ctx.moveTo(W * 0.05, H * 0.8); ctx.bezierCurveTo(W * 0.35, H * 0.78, W * 0.6, H * 0.86, W * 0.95, H * 0.84); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#fff6e0'; ctx.font = `600 ${Math.round(W * 0.026)}px Raleway, sans-serif`;
      ctx.textAlign = 'left'; ctx.fillText('Chão dos Louros', W * 0.05, H * 0.785);
      ctx.textAlign = 'right'; ctx.fillText('São Vicente · Atlantic', W * 0.95, H * 0.825);
      }
      caption(ctx, W, H, 'Where the Pilgrims Rest', 'Laurel & Lava · Chapter 3 · São Vicente valley');
    }
  };

  const layer = document.createElement('canvas'), aura = document.createElement('canvas');
  function lavaScene(ctx, W, H, t, s, big) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const x = W * (0.1 + i * 0.2) + Math.sin(t / 900 + i * 2) * W * 0.06;
      const y = H * ((big ? 0.9 : 0.98) - 0.08 * Math.abs(Math.sin(t / 1300 + i)));
      const r = W * ((big ? 0.55 : 0.35) + 0.08 * Math.sin(t / 700 + i));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,120,30,.9)'); g.addColorStop(0.5, 'rgba(212,71,31,.4)'); g.addColorStop(1, 'rgba(120,10,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
    // flowing lava cracks
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x0 = W * (i / 6), ph = t / 1500 + i;
      ctx.strokeStyle = `rgba(255,${110 + 40 * Math.sin(ph * 3)},30,.55)`; ctx.lineWidth = W * 0.008;
      ctx.beginPath(); ctx.moveTo(x0, H);
      for (let k = 1; k <= 6; k++) ctx.lineTo(x0 + Math.sin(ph + k) * W * 0.05, H - k * H * 0.07);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(25,18,16,.85)';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 18) ctx.lineTo(x, H * 0.93 + Math.sin(x * 0.05) * H * 0.012 + (x / W * 7 % 1) * H * 0.02);
    ctx.lineTo(W, H); ctx.fill();
    particles(ctx, W, H, s, { count: 80, top: 0.1, green: 150 });
  }
  F['lava-glow'] = {
    id: 'lava-glow', tracked: true, name: 'Lava glow', chapter: 'ch4', needsMask: true,
    hint: 'Lava light rises behind you.',
    draw(ctx, W, H, t, s) {
      if (s.mask) {
        // background only: darken, add lava, then cut the person out
        layer.width = W; layer.height = H;
        const L = layer.getContext('2d');
        L.fillStyle = 'rgba(22,4,0,.8)'; L.fillRect(0, 0, W, H);
        lavaScene(L, W, H, t, s, true);
        // molten aura around the silhouette
        aura.width = W; aura.height = H;
        const A = aura.getContext('2d');
        A.filter = `blur(${Math.round(W * 0.03)}px)`; A.drawImage(s.mask, 0, 0, W, H); A.filter = 'none';
        A.globalCompositeOperation = 'source-in';
        A.fillStyle = `rgba(255,${120 + 30 * Math.sin(t / 300)},30,1)`; A.fillRect(0, 0, W, H);
        L.globalCompositeOperation = 'lighter'; L.globalAlpha = 0.9; L.drawImage(aura, 0, 0); L.globalAlpha = 1;
        L.globalCompositeOperation = 'destination-out';
        L.drawImage(s.mask, 0, 0, W, H);
        ctx.drawImage(layer, 0, 0);
        // rim light from the lava below
        ctx.save(); ctx.globalCompositeOperation = 'soft-light';
        const g = ctx.createLinearGradient(0, H, 0, H * 0.3);
        g.addColorStop(0, 'rgba(255,90,20,.8)'); g.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
      } else {
        ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,90,20,.55)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        lavaScene(ctx, W, H, t, s);
      }
      vignette(ctx, W, H, 'rgba(40,5,0,.55)', 0.55);
      caption(ctx, W, H, '890,000 Years of Lava', 'Laurel & Lava · Chapter 4 · São Vicente');
    }
  };

  function skewer(ctx, x0, y0, x1, y1, u, cubes, t) {
    const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang);
    ctx.fillStyle = '#9b7b4a'; ctx.fillRect(0, -u * 0.09, len, u * 0.18);
    ctx.fillStyle = '#6e5330'; ctx.fillRect(0, u * 0.02, len, u * 0.05);
    for (let i = 0; i < cubes; i++) {
      const cx = len * (0.9 - i * 0.15); // first cube sits at the tip (x1)
      const mg = ctx.createLinearGradient(0, -u * 0.42, 0, u * 0.42);
      mg.addColorStop(0, '#a35a34'); mg.addColorStop(0.5, i % 2 ? '#6b2e1c' : '#7d3a22'); mg.addColorStop(1, '#3d170c');
      if (assets.beef) {
        ctx.save(); ctx.translate(cx, 0); ctx.rotate((i % 3 - 1) * 0.25);
        ctx.drawImage(assets.beef, -u * 0.72, -u * 0.72, u * 1.45, u * 1.45); ctx.restore();
        leaf(ctx, cx - u * 0.6, 0, u * 0.9, -Math.PI / 2 + (i % 2 ? 0.4 : -0.4), '#3f7a3a');
        continue;
      }
      ctx.fillStyle = mg; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = u * 0.3;
      ctx.beginPath(); ctx.roundRect(cx - u * 0.45, -u * 0.42, u * 0.9, u * 0.84, u * 0.22); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(25,8,2,.7)'; ctx.lineWidth = u * 0.07;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx - u * 0.38 + k * u * 0.25, -u * 0.35); ctx.lineTo(cx - u * 0.1 + k * u * 0.25, u * 0.35); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,240,220,.9)'; ctx.beginPath(); ctx.arc(cx + u * 0.18, -u * 0.12, u * 0.06, 0, TAU); ctx.fill();
      leaf(ctx, cx - u * 0.55, 0, u * 0.9, -Math.PI / 2 + (i % 2 ? 0.4 : -0.4), '#3f7a3a');
    }
    // steam
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = u * 0.06; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const sx = len * (0.6 + k * 0.12), ph = t / 400 + k;
      ctx.beginPath(); ctx.moveTo(sx, -u * 0.5);
      ctx.quadraticCurveTo(sx + Math.sin(ph) * u * 0.4, -u * 1.0, sx + Math.sin(ph + 1) * u * 0.2, -u * 1.5); ctx.stroke();
    }
    ctx.restore();
  }
  F['ember-skewer'] = {
    id: 'ember-skewer', tracked: true, name: 'Laurel skewer', chapter: 'ch5',
    hint: 'Open your mouth to take a bite of the espetada!',
    draw(ctx, W, H, t, s) {
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,150,60,.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      particles(ctx, W, H, s, { count: 55, top: 0.25, green: 170 });
      const g = s.game || (s.game = { cubes: 5, bites: 0, open: false, crumbs: [], doneAt: 0 });
      const f = s.face;
      if (f) {
        // tip of the skewer just beside the mouth, stick reaching out to the side
        const side = f.mouth.x < W / 2 ? 1 : -1, a = f.angle + (side > 0 ? -0.15 : Math.PI + 0.15);
        const u = f.w * 0.2, L = f.w * 1.6;
        const tx = f.mouth.x + Math.cos(a) * f.w * 0.18, ty = f.mouth.y + Math.sin(a) * f.w * 0.18;
        // bite: mouth goes from closed to open
        const open = f.mouthOpen > 0.09;
        if (open && !g.open && g.cubes > 0) {
          g.cubes--; g.bites++;
          for (let i = 0; i < 14; i++) g.crumbs.push({ x: f.mouth.x, y: f.mouth.y, vx: (Math.random() - 0.5) * 8, vy: -Math.random() * 6, life: 1 });
          if (!g.cubes) g.doneAt = t;
        }
        g.open = open;
        skewer(ctx, tx + Math.cos(a) * L, ty + Math.sin(a) * L, tx, ty, u, g.cubes, t);
      } else {
        skewer(ctx, W * -0.02, H * 0.82, W * 1.02, H * 0.64, W * 0.06, g.cubes, t);
      }
      // crumbs
      ctx.fillStyle = '#7d3a22';
      g.crumbs = g.crumbs.filter((c) => (c.life -= 0.03) > 0);
      for (const c of g.crumbs) { c.x += c.vx; c.y += c.vy; c.vy += 0.6; ctx.globalAlpha = c.life; ctx.fillRect(c.x, c.y, 6, 6); }
      ctx.globalAlpha = 1;
      // score
      ctx.fillStyle = 'rgba(20,12,6,.78)'; ctx.beginPath(); ctx.roundRect(W * 0.04, H * 0.04, W * 0.34, H * 0.06, H * 0.02); ctx.fill();
      ctx.fillStyle = '#fff6e0'; ctx.font = `700 ${Math.round(H * 0.028)}px Raleway, sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(`Bites: ${g.bites}`, W * 0.07, H * 0.081);
      if (!g.cubes) {
        ctx.textAlign = 'center'; ctx.font = `800 ${Math.round(W * 0.09)}px 'Young Serif', Georgia, serif`;
        ctx.fillStyle = '#f0a43a'; ctx.fillText('Bom apetite!', W / 2, H * 0.2);
        if (t - g.doneAt > 2500) g.cubes = 5; // a fresh skewer
      }
      vignette(ctx, W, H, 'rgba(30,10,0,.5)', 0.55);
      caption(ctx, W, H, 'The Laurel Table', 'Laurel & Lava · Chapter 5 · São Vicente');
    }
  };

  MTT.filters = F;
  MTT.loadFilterAssets();
})(window.MTT = window.MTT || {});
