/* 固定背景：星空、流星、三层飘雪 */
(function () {
  const cv = document.getElementById('sky'), x = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, D = 1, stars = [], flakes = [], shoots = [], t0 = performance.now(), nextShoot = 3000, wind = 0, px = 0;

  // 柔光雪花贴图
  const soft = document.createElement('canvas'); soft.width = soft.height = 32;
  (function () { const g = soft.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); })();

  // 雨（当前版本未启用）
  let rain = [];
  function drop() { return { x: Math.random() * (W + 200) - 100, y: Math.random() * H, l: 12 + Math.random() * 22, v: 9 + Math.random() * 8, a: .25 + Math.random() * .45 }; }

  function flake(init) {
    const z = Math.random();               // 0 远 → 1 近
    return { x: Math.random() * W, y: init ? Math.random() * H : -10, z, r: .7 + z * z * 3.4, vy: .25 + z * 1.15 + Math.random() * .3,
      ph: Math.random() * 6.28, sw: .4 + Math.random() * .9, a: .35 + z * .55 };
  }
  function init() {
    const area = W * H;
    stars = Array.from({ length: Math.min(220, Math.round(area / 5200)) }, () => ({
      x: Math.random() * W, y: Math.pow(Math.random(), 1.5) * H * .92, r: Math.random() < .08 ? 1.5 + Math.random() : .4 + Math.random() * .9,
      ph: Math.random() * 6.28, sp: .4 + Math.random() * 1.6, hue: Math.random() < .25 ? 44 : Math.random() < .3 ? 330 : 225 }));
    rain = Array.from({ length: calm ? 0 : Math.min(110, Math.round(area / 9000)) }, drop);
    flakes = Array.from({ length: calm ? 30 : Math.min(150, Math.round(area / 7500)) }, () => flake(true));
  }
  function resize() {
    const w = innerWidth, h = innerHeight, changed = w !== W || Math.abs(h - H) > 140;
    D = Math.min(devicePixelRatio || 1, 2);
    if (!changed && cv.width) return;
    W = w; H = h; cv.width = W * D; cv.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); init();
  }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { px = (e.clientX / W - .5) * 2; }, { passive: true });

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(50, now - t0) / 16.67; t0 = now; const T = now / 1000;
    x.clearRect(0, 0, W, H);
    const sc = (window.scrollY || 0);

    // 星星
    for (const s of stars) {
      const a = .35 + .65 * (.5 + .5 * Math.sin(T * s.sp + s.ph));
      const y = ((s.y - sc * .04) % H + H) % H;
      x.globalAlpha = a; x.fillStyle = `hsl(${s.hue},90%,88%)`;
      x.beginPath(); x.arc(s.x, y, s.r, 0, 6.283); x.fill();
      if (s.r > 1.5) { x.globalAlpha = a * .5; x.fillRect(s.x - s.r * 4, y - .4, s.r * 8, .8); x.fillRect(s.x - .4, y - s.r * 4, .8, s.r * 8); }
    }
    // 流星
    nextShoot -= dt * 16.67;
    if (nextShoot < 0 && !calm) { nextShoot = 5000 + Math.random() * 7000;
      shoots.push({ x: Math.random() * W * .8 + W * .2, y: Math.random() * H * .3, vx: -(6 + Math.random() * 4), vy: 3 + Math.random() * 2, life: 1 }); }
    for (let i = shoots.length - 1; i >= 0; i--) {
      const s = shoots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= .014 * dt;
      if (s.life <= 0) { shoots.splice(i, 1); continue; }
      const g = x.createLinearGradient(s.x, s.y, s.x - s.vx * 14, s.y - s.vy * 14);
      g.addColorStop(0, `rgba(255,250,225,${s.life})`); g.addColorStop(1, 'rgba(255,250,225,0)');
      x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.6; x.lineCap = 'round';
      x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.vx * 14, s.y - s.vy * 14); x.stroke();
    }
    // 雨
    const rn = window.SKY_RAIN || 0;
    if (rn > .01) {
      x.strokeStyle = '#bcd4ff'; x.lineWidth = 1.1; x.lineCap = 'round'; x.beginPath();
      const k = Math.ceil(rain.length * rn);
      for (let i = 0; i < k; i++) { const d = rain[i]; d.y += d.v * dt; d.x -= d.v * .16 * dt; if (d.y > H + 20) { d.y = -30; d.x = Math.random() * (W + 200) - 100; }
        x.moveTo(d.x, d.y); x.lineTo(d.x + d.l * .16, d.y - d.l); }
      x.globalAlpha = .5 * rn; x.stroke();
    }
    // 雪
    wind += ((px * .9 + Math.sin(T * .23) * .5) - wind) * .02;
    for (const f of flakes) {
      f.y += f.vy * dt; f.x += (Math.sin(T * f.sw + f.ph) * .45 + wind * (.4 + f.z)) * dt;
      if (f.y > H + 10) Object.assign(f, flake(false));
      if (f.x > W + 10) f.x = -10; else if (f.x < -10) f.x = W + 10;
      x.globalAlpha = f.a * (1 - rn * .8);
      if (f.r > 2.2) x.drawImage(soft, f.x - f.r * 1.6, f.y - f.r * 1.6, f.r * 3.2, f.r * 3.2);
      else { x.fillStyle = '#fff'; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill(); }
    }
    x.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
})();
