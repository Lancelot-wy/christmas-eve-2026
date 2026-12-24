/* 舞台核心：星座 → 粒子圣诞树 → 桂圆灯（照片）→ 树顶星。手写 3D 投影，可拖动旋转。 */
window.Tree = (function () {
  const cv = document.getElementById('tree-canvas'), c = cv.getContext('2d');
  let W = 0, H = 0, D = 1, Ht = 0, R = 0, cx = 0, topY = 0, F = 0;
  let pts = [], gar = [], dust = [], orns = [], stars = [], ring = [], RR = 0;
  let phase = 'idle', rot = .5, vel = 0, last = 0, drag = null;
  // 各种缓动量：cur → target
  const v = { grow: 0, lv: 0, gar: 0, dust: 0, top: 0, cons: 0, line: 0 }, tg = { grow: 0, lv: 0, gar: 0, dust: 0, top: 0, cons: 0, line: 0 };
  const sp = { grow: .006, lv: .012, gar: .012, dust: .01, top: .014, cons: .02, line: .011 };
  let topArmed = false;
  const cb = {};
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  function sprite(rgb, hard) {
    const s = document.createElement('canvas'); s.width = s.height = 32; const g = s.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(hard || .3, `rgba(${rgb},.75)`); r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); return s;
  }
  const LEAF = ['24,120,82', '38,160,104', '70,200,140', '14,96,70', '120,225,170'].map(x => sprite(x));
  const LIGHT = ['255,214,130', '255,150,180', '170,215,255', '255,255,255', '255,96,120'].map(x => sprite(x));
  const GOLD = sprite('255,224,150'), WARM = sprite('255,196,110', .12);

  // 桂圆灯：琥珀色的小玻璃球
  const BALL = (function () {
    const s = document.createElement('canvas'); s.width = s.height = 96; const g = s.getContext('2d');
    let r = g.createRadialGradient(36, 32, 2, 48, 48, 46);
    r.addColorStop(0, '#fffbe6'); r.addColorStop(.28, '#ffe19a'); r.addColorStop(.7, '#eaa646'); r.addColorStop(1, '#a8621f');
    g.fillStyle = r; g.beginPath(); g.arc(48, 48, 44, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,246,210,.9)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(33, 28, 11, 6, -.6, 0, 6.283); g.fill();
    return s;
  })();
  function bauble(img) {   // 打开过的灯：里面是照片
    const S = 160, s = document.createElement('canvas'); s.width = s.height = S; const g = s.getContext('2d');
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 7, 0, 6.283); g.clip();
    const m = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) * .25, m, m, 0, 0, S, S);
    const sh = g.createRadialGradient(S * .36, S * .3, S * .1, S / 2, S / 2, S / 2); sh.addColorStop(0, 'rgba(255,255,255,.22)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(30,10,40,.45)');
    g.fillStyle = sh; g.fillRect(0, 0, S, S); g.restore();
    const ring = g.createLinearGradient(0, 0, S, S); ring.addColorStop(0, '#fff6d8'); ring.addColorStop(.5, '#d6a650'); ring.addColorStop(1, '#fff0c0');
    g.strokeStyle = ring; g.lineWidth = 7; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 5, 0, 6.283); g.stroke();
    return s;
  }

  // 绕树的拍立得
  function polaroid(img) {
    const S = 150, s = document.createElement('canvas'); s.width = S; s.height = S * 1.2; const g = s.getContext('2d');
    g.fillStyle = '#fffdf7'; g.fillRect(0, 0, S, S * 1.2);
    const m = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) * .25, m, m, 8, 8, S - 16, S - 16);
    g.strokeStyle = 'rgba(201,151,63,.9)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, S - 3, S * 1.2 - 3);
    g.fillStyle = '#e9b85c'; g.beginPath(); g.arc(S / 2, S * 1.1, 4.5, 0, 6.283); g.fill();
    return s;
  }
  function drawRing(q, T, front) {
    const w = q.size * q.ss * (.2 + .8 * q.e), h = w * 1.2, y = q.sy + Math.sin(T * 1.1 + q.ph) * 3;
    c.save(); c.translate(q.sx, y); c.rotate(q.tilt + Math.sin(T * .8 + q.ph) * .05); c.globalAlpha = (front ? 1 : .5) * Math.min(1, q.e * 2);
    if (q.e < 1) { c.globalCompositeOperation = 'lighter'; const d = w * 3.2; c.globalAlpha = (1 - q.e) * .9; c.drawImage(GOLD, -d / 2, -d / 2, d, d); c.globalCompositeOperation = 'source-over'; c.globalAlpha = (front ? 1 : .5) * Math.min(1, q.e * 2); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
    if (q.tex) c.drawImage(q.tex, -w / 2, -h / 2, w, h); else { c.fillStyle = '#efe6d6'; c.fillRect(-w / 2, -h / 2, w, h); }
    c.restore(); q.hy = y; q.hr = w * .55;
  }

  function build() {
    const n = W < 600 ? 1700 : 2700; pts = [];
    for (let i = 0; i < n; i++) {
      const t = Math.sqrt(Math.random()), tier = (t * 8) % 1, rad = R * t * (.7 + .3 * tier);
      const k = Math.random() < .72 ? rnd(.8, 1) : Math.random(), r = rad * k, a = rnd(0, 6.283), light = Math.random() < .17;
      pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: t * Ht + k * 8, t, light, rank: Math.random(), s: light ? rnd(3, 5.4) : rnd(1.6, 3.4),
        sp: light ? LIGHT[(Math.random() * LIGHT.length) | 0] : LEAF[(Math.random() * LEAF.length) | 0], ph: rnd(0, 6.28), tw: rnd(1, 3.4) });
    }
    gar = [];
    for (let st = 0; st < 2; st++) for (let i = 0; i < 170; i++) {
      const u = .05 + .95 * (i / 170), a = u * 6.283 * 4.6 + st * 3.1416, r = R * u * 1.05;
      gar.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: u * Ht + Math.sin(i * .5) * 2, t: u, u: i / 170, st });
    }
    dust = Array.from({ length: W < 600 ? 36 : 64 }, () => ({ a: rnd(0, 6.283), r: rnd(.3, 1.4) * R, y: rnd(0, Ht), v: rnd(.15, .5), ph: rnd(0, 6.28), s: rnd(2, 4.5) }));
    // 星座：从树顶一路「之」字向下，正好是树的轮廓
    const keep = stars.map(s => s.on);
    stars = Array.from({ length: 8 }, (_, i) => { const u = i / 7; return { x: cx + (i === 0 ? 0 : (i % 2 ? -1 : 1) * R * u * .96), y: topY + u * Ht, on: !!keep[i], a: keep[i] ? 1 : 0, ph: rnd(0, 6.28) }; });
    orns.forEach(place); RR = Math.min(R * 1.36, W * .425); ring.forEach(q => { q.size = clamp(R * .25, 40, 62); });
  }
  function place(o) { const r = R * o.u * 1.0 + 6; o.x = Math.cos(o.a) * r; o.z = Math.sin(o.a) * r; o.y = o.u * Ht; o.size = clamp(R * .13, 15, 24); }

  function resize() {
    const b = cv.getBoundingClientRect(); if (!b.width) return;
    const w = Math.round(b.width), h = Math.round(b.height); if (w === W && Math.abs(h - H) < 90) return;
    D = Math.min(devicePixelRatio || 1, 2); W = w; H = h; cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
    Ht = Math.min(H * .54, W * 1.36); R = Math.min(Ht * .42, W * .41); cx = W / 2; topY = H * .3; F = R * 5.2;
    build();
  }

  let cs = 1, sn = 0; const o = {};
  function proj(px, py, pz, out) {
    const X = px * cs + pz * sn, Z = -px * sn + pz * cs, s = F / (F + Z);
    out.x = cx + X * s; out.y = topY + Ht / 2 + (py - Ht / 2) * s - Z * .13; out.s = s; out.z = Z; return out;
  }
  function sparkle(x, y, r, a, rotv) {
    c.globalAlpha = a; c.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .22 : r, an = (rotv || 0) + i * .7854; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    c.closePath(); c.fill();
  }

  function drawOrn(q, T, front) {
    if (q.pop <= 0) { q.hy = q.sy; q.hr = q.size; return; }
    const e = q.pop < 1 ? (1 - Math.pow(1 - q.pop, 3)) * (1 + .35 * Math.sin(q.pop * 3.1416)) : 1;
    const y = q.sy + Math.sin(T * 1.2 + q.ph) * 2.5, r = q.size * q.ss * e * (1 + q.pulse * .5), dimk = front ? 1 : .45;
    c.globalCompositeOperation = 'lighter';
    const hl = q.opened ? .3 : .5 + .25 * Math.sin(T * 2.6 + q.ph), hd = r * (q.opened ? 4.2 : 5.6 + .8 * Math.sin(T * 2.6 + q.ph));
    c.globalAlpha = hl * dimk * e; c.drawImage(WARM, q.sx - hd / 2, y - hd / 2, hd, hd);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = dimk * Math.min(1, e);
    c.strokeStyle = 'rgba(246,213,138,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(q.sx, y - r); c.lineTo(q.sx, y - r - 9 * q.ss); c.stroke();
    c.fillStyle = '#e9c477'; c.fillRect(q.sx - r * .22, y - r - 2.5, r * .44, 4);
    c.drawImage(q.opened && q.tex ? q.tex : BALL, q.sx - r, y - r, r * 2, r * 2);
    if (!q.opened) {  // 未打开的灯上有一圈呼吸的光环，邀请点击
      const k = (T * .7 + q.ph) % 1; c.globalAlpha = (1 - k) * .7 * dimk; c.strokeStyle = '#ffe9b8'; c.lineWidth = 1.2; c.beginPath(); c.arc(q.sx, y, r * (1.15 + k * 1.1), 0, 6.283); c.stroke();
    }
    c.globalAlpha = 1; q.hy = y; q.hr = r;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || phase === 'idle') { last = now; return; }
    const dt = Math.min(50, now - last) / 16.67; last = now; const T = now / 1000;
    for (const k in v) { const d = tg[k] - v[k]; v[k] += Math.abs(d) < sp[k] * dt ? d : Math.sign(d) * sp[k] * dt; }
    if (!drag) { rot += (.0036 + vel) * dt; vel *= Math.pow(.94, dt); }
    cs = Math.cos(rot); sn = Math.sin(rot);
    c.clearRect(0, 0, W, H);

    // 地面光晕
    if (v.grow > 0) {
      const gy = topY + Ht + 10, gr = R * 1.6; c.save(); c.translate(cx, gy); c.scale(1, .2);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, gr), k = v.grow;
      g.addColorStop(0, `rgba(255,236,190,${(.14 + .4 * v.lv) * k})`); g.addColorStop(.5, `rgba(255,190,150,${(.05 + .14 * v.lv) * k})`); g.addColorStop(1, 'rgba(255,220,160,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, gr, 0, 6.283); c.fill(); c.restore();
    }

    // 星座
    if (v.cons > 0) {
      c.globalCompositeOperation = 'lighter';
      if (v.line > 0) {
        const seg = v.line * 7; c.strokeStyle = '#ffe9b8'; c.lineWidth = 1.3; c.globalAlpha = .75 * v.cons; c.shadowColor = '#ffd98a'; c.shadowBlur = 10; c.beginPath(); c.moveTo(stars[0].x, stars[0].y);
        for (let i = 1; i < 8; i++) { const k = clamp(seg - (i - 1), 0, 1); if (k <= 0) break; c.lineTo(stars[i - 1].x + (stars[i].x - stars[i - 1].x) * k, stars[i - 1].y + (stars[i].y - stars[i - 1].y) * k); }
        c.stroke(); c.shadowBlur = 0;
      }
      stars.forEach((s, i) => {
        if (i === 0 && v.grow > .05) return;
        s.a += ((s.on ? 1 : 0) - s.a) * .12 * dt;
        const tw = .5 + .5 * Math.sin(T * 2.2 + s.ph), r = (i === 0 ? 13 : 9) * (1 + s.a * .5);
        if (s.a > .02) { const d = r * 7 * s.a; c.globalAlpha = .8 * s.a * v.cons; c.drawImage(GOLD, s.x - d / 2, s.y - d / 2, d, d); }
        c.fillStyle = s.a > .5 ? '#fff6d8' : '#aab6ff'; sparkle(s.x, s.y, r, (s.a > .5 ? 1 : .35 + .35 * tw) * v.cons, T * .3 + s.ph);
        if (!s.on) { const k = (T * .6 + s.ph) % 1; c.globalAlpha = (1 - k) * .45 * v.cons; c.strokeStyle = '#cfd6ff'; c.lineWidth = 1; c.beginPath(); c.arc(s.x, s.y, 10 + k * 16, 0, 6.283); c.stroke(); }
      });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }

    if (v.grow > 0) {
      const back = [], front = [];
      for (const q of orns) { q.pop = Math.min(1, q.pop + .022 * dt); q.pulse *= Math.pow(.9, dt); proj(q.x, q.y, q.z, o); q.sx = o.x; q.sy = o.y; q.ss = o.s; q.sz = o.z; (o.z > 0 ? back : front).push(q); }
      back.sort((a, b) => b.sz - a.sz); front.sort((a, b) => b.sz - a.sz);
      const rb = [], rf = [];
      for (const q of ring) {
        q.fly = Math.min(1, q.fly + .013 * dt); if (q.fly <= 0) continue;
        const e = q.e = 1 - Math.pow(1 - q.fly, 3), tx = Math.cos(q.a) * RR, tz = Math.sin(q.a) * RR, ty = Ht * .56 + Math.sin(q.a) * R * .3;
        proj(tx * e, -R * .1 + (ty + R * .1) * e - Math.sin(e * 3.1416) * 46, tz * e, o); q.sx = o.x; q.sy = o.y; q.ss = o.s; q.sz = o.z; (o.z > 0 ? rb : rf).push(q);
      }
      rb.sort((a, b) => b.sz - a.sz); rf.sort((a, b) => b.sz - a.sz);
      for (const q of rb) drawRing(q, T, false);
      for (const q of back) drawOrn(q, T, false);

      c.globalCompositeOperation = 'lighter';
      const wave = v.grow * 1.3;
      for (const p of pts) {
        const vis = clamp((wave - p.t) * 5, 0, 1); if (vis <= 0) continue;
        proj(p.x, p.y, p.z, o); const far = o.z > 0 ? .62 : 1; let a, d;
        if (p.light) { const lit = clamp((v.lv - p.rank) * 6, 0, 1); a = vis * (lit * (.5 + .5 * Math.sin(T * p.tw + p.ph)) * far + .05); d = p.s * o.s * (2.2 + lit * 1.7); }
        else { a = vis * (.3 + .46 * v.lv) * far; d = p.s * o.s * 2.4; }
        c.globalAlpha = a; c.drawImage(p.sp, o.x - d / 2, o.y - d / 2, d, d);
      }
      if (v.gar > 0) for (const p of gar) {
        proj(p.x, p.y, p.z, o);
        const a = v.gar * (.35 + .65 * Math.pow(.5 + .5 * Math.sin(p.u * 46 - T * 3.4 + p.st * 2), 2)) * (o.z > 0 ? .5 : 1), d = 6.5 * o.s;
        c.globalAlpha = a; c.drawImage(GOLD, o.x - d / 2, o.y - d / 2, d, d);
      }
      if (v.dust > 0) for (const m of dust) {
        m.y -= m.v * dt; m.a += .004 * dt; if (m.y < -30) m.y = Ht + 10;
        proj(Math.cos(m.a) * m.r, m.y, Math.sin(m.a) * m.r, o);
        const a = v.dust * (.35 + .5 * Math.sin(T * 2 + m.ph)); if (a <= 0) continue;
        const d = m.s * o.s * 2.4; c.globalAlpha = a; c.drawImage(GOLD, o.x - d / 2, o.y - d / 2, d, d);
      }

      // 树顶星
      proj(0, -R * .1, 0, o); top.x = o.x; top.y = o.y;
      const sl = v.top, sr = R * .17 * (1 + .08 * Math.sin(T * 3)) * (.85 + .3 * sl) * clamp(v.grow * 3, 0, 1);
      if (sl > 0) { const d = sr * 8 * sl; c.globalAlpha = .8 * sl; c.drawImage(GOLD, o.x - d / 2, o.y - d / 2, d, d);
        c.globalAlpha = .5 * sl; c.fillStyle = '#fff3cf';
        for (let i = 0; i < 4; i++) { c.save(); c.translate(o.x, o.y); c.rotate(T * .4 + i * .7854); c.fillRect(-sr * 2.8, -.6, sr * 5.6, 1.2); c.restore(); } }
      if (topArmed && sl < .5) { const k = (T * .8) % 1; c.globalAlpha = (1 - k) * .9; c.strokeStyle = '#ffe9b8'; c.lineWidth = 1.4; c.beginPath(); c.arc(o.x, o.y, sr * (1.2 + k * 2.2), 0, 6.283); c.stroke();
        const d = sr * (5 + Math.sin(T * 4)); c.globalAlpha = .5; c.drawImage(GOLD, o.x - d / 2, o.y - d / 2, d, d); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? sr * .42 : sr, a = -1.5708 + i * .6283; c.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr); }
      c.closePath();
      if (sl > 0) { c.fillStyle = `rgba(255,${232 + 20 * sl | 0},${150 + 60 * sl | 0},${.35 + .65 * sl})`; c.shadowColor = '#ffd98a'; c.shadowBlur = 28 * sl; c.fill(); c.shadowBlur = 0; }
      c.strokeStyle = `rgba(246,213,138,${.6 + .4 * sl})`; c.lineWidth = 1.4; c.stroke();

      for (const q of front) drawOrn(q, T, true);
      for (const q of rf) drawRing(q, T, true);
    }
  }
  const top = { x: 0, y: 0 };

  // ---------- 交互 ----------
  const page = (x, y) => { const b = cv.getBoundingClientRect(); return { x: b.left + x, y: b.top + y }; };
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false, id: e.pointerId }; vel = 0; });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.lx; drag.lx = e.clientX;
    if (Math.abs(e.clientX - drag.x) > 8) drag.moved = true;
    if (drag.moved && phase === 'tree') { rot -= dx * .0075; vel = -dx * .0075 * .6; }
    if (phase === 'stars') {   // 手指划过就能点亮
      const b = cv.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
      stars.forEach((s, i) => { if (!s.on && Math.hypot(mx - s.x, my - s.y) < 38) { s.on = true; const p = page(s.x, s.y); cb.star && cb.star(i, p.x, p.y, stars.every(q => q.on)); } });
    }
  }, { passive: true });
  function end(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if (cancel || d.moved) return;
    const b = cv.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
    if (phase === 'stars') {
      let best = null, bd = 1e9; stars.forEach((s, i) => { const k = Math.hypot(mx - s.x, my - s.y); if (!s.on && k < bd) { bd = k; best = i; } });
      if (best != null) { stars[best].on = true; const p = page(stars[best].x, stars[best].y); cb.star && cb.star(best, p.x, p.y, stars.every(s => s.on)); }
      return;
    }
    if (phase !== 'tree') return;
    if (topArmed && Math.hypot(mx - top.x, my - top.y) < Math.max(46, R * .3)) { topArmed = false; const p = page(top.x, top.y); cb.top && cb.top(p.x, p.y); return; }
    let hit = null, hd = 1e9;
    for (const q of orns) { if (q.pop < .7) continue; const k = Math.hypot(mx - q.sx, my - q.hy), lim = Math.max(30, q.hr * 1.7); if (k < lim && k + (q.sz > 0 ? 18 : 0) < hd) { hd = k + (q.sz > 0 ? 18 : 0); hit = q; } }
    for (const q of ring) { if (q.fly < .9) continue; const k = Math.hypot(mx - q.sx, my - q.hy), lim = Math.max(30, q.hr * 1.5); if (k < lim && k + (q.sz > 0 ? 18 : -6) < hd) { hd = k + (q.sz > 0 ? 18 : -6); hit = q; } }
    if (hit) { hit.pulse = 1; const p = page(hit.sx, hit.hy); cb.orn && cb.orn(hit.id, p.x, p.y, hit.hr); }
    else cb.any && cb.any(e.clientX, e.clientY);
  }
  addEventListener('pointerup', e => end(e, false));
  addEventListener('pointercancel', e => end(e, true));

  resize(); addEventListener('resize', resize); requestAnimationFrame(frame);

  return {
    on(name, fn) { cb[name] = fn; },
    showStars() { resize(); phase = 'stars'; tg.cons = 1; },
    starPos(i) { return page(stars[i].x, stars[i].y); },
    trace() { tg.line = 1; },                         // 星星连线
    grow() { phase = 'tree'; tg.grow = 1; tg.lv = .2; setTimeout(() => { tg.cons = 0; }, 2600); },
    level(n) { tg.lv = [.2, .4, .58, .76, 1][n]; tg.gar = [0, .4, .6, .8, 1][n]; tg.dust = [0, 0, .35, .6, 1][n]; },
    addOrns(list, round) {
      list.forEach((p, i) => {
        const q = { id: p.id, u: [.86, .58, .31][round] + [0, -.08, .05, -.03][i], a: rot - 1.57 + (i - 1.5) * .88 + round * .25, pop: -i * .35, pulse: 0, opened: false, ph: rnd(0, 6.28), tex: null };
        place(q); orns.push(q);
        const im = new Image(); im.onload = () => { q.tex = bauble(im); }; im.src = `assets/photos/t${String(p.id).padStart(2, '0')}.jpg`;
      });
    },
    opened(id) { const q = orns.find(x => x.id === id); if (q) { q.opened = true; q.pulse = 1; } },
    addRing(list) {
      list.forEach((p, i) => {
        const q = { id: p.id, a: rot - 1.57 + i * 6.283 / list.length, fly: -i * .5, e: 0, size: clamp(R * .25, 40, 62), tilt: rnd(-.14, .14), ph: rnd(0, 6.28), tex: null, pulse: 0 };
        ring.push(q); const im = new Image(); im.onload = () => { q.tex = polaroid(im); }; im.src = `assets/photos/t${String(p.id).padStart(2, '0')}.jpg`;
      });
    },
    ornPos(id) { const q = orns.find(x => x.id === id) || ring.find(x => x.id === id); return q ? Object.assign(page(q.sx, q.hy), { r: q.hr, back: q.sz > 0 }) : null; },
    armTop() { topArmed = true; },
    lightTop() { tg.top = 1; },
    topPos() { return page(top.x, top.y); },
  };
})();
