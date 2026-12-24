/* 全屏特效层：烟花、星屑、彩纸。没有粒子时自动停帧 */
window.FX = (function () {
  const cv = document.getElementById('fx'), x = cv.getContext('2d');
  let W = 0, H = 0, D = 1, parts = [], rockets = [], running = false, last = 0;
  const HUES = [44, 340, 200, 160, 275, 20, 52];
  const R = (a, b) => a + Math.random() * (b - a);

  function resize() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); }
  addEventListener('resize', resize); resize();
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function cap() { if (parts.length > 2600) parts.splice(0, parts.length - 2600); }

  // 轻点时的小星屑
  function spark(px, py, n, hue) {
    for (let i = 0; i < (n || 6); i++) {
      const a = R(0, 6.283), v = R(.6, 3.2);
      parts.push({ t: 'star', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .6, life: 1, decay: R(.018, .036), size: R(2, 5.5),
        h: hue != null ? hue + R(-14, 14) : HUES[(Math.random() * 3) | 0], rot: R(0, 6.28), g: .03, drag: .95 });
    }
    cap(); kick();
  }

  // 烟花爆开
  function burst(px, py, o) {
    o = o || {};
    const shape = o.shape || (Math.random() < .16 ? 'heart' : Math.random() < .2 ? 'ring' : 'sphere');
    const n = o.n || (W < 600 ? 70 : 110), pw = o.power || R(4.2, 6.4);
    const h1 = o.hue != null ? o.hue : HUES[(Math.random() * HUES.length) | 0], h2 = Math.random() < .45 ? HUES[(Math.random() * HUES.length) | 0] : h1;
    parts.push({ t: 'flash', x: px, y: py, life: 1, decay: .09, size: pw * 26, h: h1 });
    for (let i = 0; i < n; i++) {
      let vx, vy;
      if (shape === 'heart') {
        const t = (i / n) * 6.283, k = pw / 15;
        vx = 16 * Math.pow(Math.sin(t), 3) * k; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
      } else {
        const a = shape === 'ring' ? (i / n) * 6.283 : R(0, 6.283), v = shape === 'ring' ? pw : pw * (Math.random() < .7 ? R(.86, 1) : R(.25, .8));
        vx = Math.cos(a) * v; vy = Math.sin(a) * v;
      }
      parts.push({ t: 'fire', x: px, y: py, px, py, vx, vy, life: 1, decay: R(.011, .019), size: R(1.4, 2.6), h: (i % 2 ? h1 : h2) + R(-8, 8), g: .05, drag: .965 });
    }
    cap(); kick();
  }

  // 升空
  function rocket(tx, ty, o) {
    rockets.push({ x: tx + R(-40, 40), y: H + 10, tx, ty, t: 0, dur: R(38, 56), sx: 0, sy: 0, o });
    const r = rockets[rockets.length - 1]; r.sx = r.x; r.sy = r.y; kick();
  }

  // 彩纸
  function confetti(n, ox, oy) {
    for (let i = 0; i < n; i++) {
      const fromTop = ox == null;
      parts.push({ t: 'conf', x: fromTop ? R(0, W) : ox, y: fromTop ? R(-H * .4, -10) : oy, vx: fromTop ? R(-1, 1) : R(-7, 7), vy: fromTop ? R(1.5, 4) : R(-12, -4),
        life: 1, decay: R(.0035, .006), size: R(5, 10), h: HUES[(Math.random() * HUES.length) | 0], rot: R(0, 6.28), vr: R(-.2, .2), g: .09, drag: .985, ph: R(0, 6.28) });
    }
    cap(); kick();
  }

  // 一场烟花秀
  function show(ms) {
    const end = performance.now() + (ms || 6000);
    (function next() {
      if (performance.now() > end) return;
      rocket(R(W * .12, W * .88), R(H * .14, H * .5));
      if (Math.random() < .4) rocket(R(W * .12, W * .88), R(H * .14, H * .5));
      setTimeout(next, R(320, 720));
    })();
  }

  function star(px, py, r, rot) {
    x.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .32 : r, a = rot + i * .7854; x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); }
    x.closePath(); x.fill();
  }

  function frame(now) {
    const dt = Math.min(40, now - last) / 16.67; last = now;
    x.clearRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.t += dt; const k = Math.min(1, r.t / r.dur), e = 1 - Math.pow(1 - k, 2.2);
      const nx = r.sx + (r.tx - r.sx) * e + Math.sin(k * 9) * 3, ny = r.sy + (r.ty - r.sy) * e;
      x.strokeStyle = 'rgba(255,236,190,.9)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(r.x, r.y); x.lineTo(nx, ny); x.stroke();
      if (Math.random() < .7) parts.push({ t: 'fire', x: nx, y: ny, px: nx, py: ny, vx: R(-.4, .4), vy: R(.2, 1.2), life: .7, decay: .05, size: 1.4, h: 44, g: .02, drag: .98 });
      r.x = nx; r.y = ny;
      if (k >= 1) { rockets.splice(i, 1); burst(r.tx, r.ty, r.o); if (window.Music) Music.boom(); }
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= p.decay * dt;
      if (p.life <= 0 || p.y > H + 40) { parts.splice(i, 1); continue; }
      if (p.t === 'flash') {
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        g.addColorStop(0, `hsla(${p.h},100%,92%,${p.life * .55})`); g.addColorStop(1, `hsla(${p.h},100%,70%,0)`);
        x.fillStyle = g; x.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); continue;
      }
      p.px = p.x; p.py = p.y;
      p.vx *= Math.pow(p.drag, dt); p.vy = p.vy * Math.pow(p.drag, dt) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t === 'fire') {
        const a = p.life < .35 ? (Math.random() < .5 ? p.life * 2.6 : .1) : Math.min(1, p.life * 1.4);
        x.strokeStyle = `hsla(${p.h},100%,${58 + p.life * 30}%,${a})`; x.lineWidth = p.size;
        x.beginPath(); x.moveTo(p.px - p.vx * 1.6, p.py - p.vy * 1.6); x.lineTo(p.x, p.y); x.stroke();
      } else if (p.t === 'star') {
        p.rot += .08 * dt; x.fillStyle = `hsla(${p.h},100%,82%,${p.life})`; star(p.x, p.y, p.size * (.4 + p.life * .6), p.rot);
      } else {
        x.globalCompositeOperation = 'source-over';
        p.rot += p.vr * dt; p.x += Math.sin(now / 300 + p.ph) * .8 * dt;
        x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.scale(1, Math.cos(now / 160 + p.ph));
        x.fillStyle = `hsla(${p.h},92%,${p.h === 44 || p.h === 52 ? 70 : 66}%,${Math.min(1, p.life * 4)})`; x.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); x.restore();
        x.globalCompositeOperation = 'lighter';
      }
    }
    x.globalCompositeOperation = 'source-over';
    if (parts.length || rockets.length) requestAnimationFrame(frame); else { running = false; x.clearRect(0, 0, W, H); }
  }

  return { spark, burst, rocket, confetti, show, get W() { return W; }, get H() { return H; } };
})();
