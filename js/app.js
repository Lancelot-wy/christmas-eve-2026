(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const G = window.GY, pad = n => String(n).padStart(2, '0');
  const big = id => `assets/photos/p${pad(id)}.jpg`, thumb = id => `assets/photos/t${pad(id)}.jpg`;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const once = (el, ev) => new Promise(r => el.addEventListener(ev, r, { once: true }));
  const chars = (t, extra) => Array.from(t).map((ch, i) => `<span class="c" style="--i:${i}${extra || ''}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('');
  const vib = n => { try { navigator.vibrate && navigator.vibrate(n || 12); } catch (e) {} };
  const SKIP = +(new URLSearchParams(location.search).get('skip') || 0);   // 调试用：?skip=3 直接跳到后面的段落
  const body = document.body, N = Music.N;

  /* ---------- 旁白 / 提示 / 闪光 ---------- */
  const narrEl = $('#narr'), hintEl = $('#hint');
  async function narr(lines, big) {
    if (narrEl.innerHTML) { narrEl.classList.add('out'); await sleep(700); }
    narrEl.classList.remove('out'); narrEl.innerHTML = '';
    if (!lines) return;
    let n = 0;
    narrEl.innerHTML = lines.map(l => { const h = `<p class="${big ? 'big' : ''}">` + Array.from(l).map(ch => `<span class="c" style="--i:${n++}">${ch}</span>`).join('') + '</p>'; n += 4; return h; }).join('');
    await sleep(Math.min(4200, n * 70 + 700));
  }
  function hint(t) { if (!t) { hintEl.classList.remove('on'); return; } hintEl.textContent = t; hintEl.classList.add('on'); }
  const flashEl = $('#flash');
  function flash(x, y) { flashEl.style.setProperty('--fx', x + 'px'); flashEl.style.setProperty('--fy', y + 'px'); flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }

  /* ---------- 预加载 ---------- */
  const all = G.rounds.flat();
  const preload = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
  const fontsReady = document.fonts ? Promise.all([document.fonts.load('40px "GY Brush"', '小桂圆平安'), document.fonts.load('20px "GY Kai"', '今晚是平安夜'), document.fonts.load('30px "GY Script"', 'Merry')]).catch(() => {}) : Promise.resolve();
  const assetsReady = Promise.race([Promise.all([fontsReady].concat(all.map(p => preload(thumb(p.id))))), sleep(7000)]);
  assetsReady.then(() => all.forEach(p => preload(big(p.id))));

  /* ---------- 按住（通用） ---------- */
  function holdAnywhere(ms) {
    return new Promise(resolve => {
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('class', 'holdring'); ring.setAttribute('viewBox', '0 0 104 104');
      ring.innerHTML = '<circle cx="52" cy="52" r="46"/>'; body.appendChild(ring); const circ = ring.firstChild;
      let st = null, raf = 0, pt = null;
      const tickF = now => {
        const p = st == null ? 0 : Math.min(1, (now - st) / ms); circ.style.strokeDashoffset = 289 * (1 - p); Music.shimmer(st == null ? null : p);
        if (st != null && Math.random() < .5) FX.spark(pt.x + (Math.random() - .5) * 70, pt.y + (Math.random() - .5) * 70, 1, 44);
        if (p >= 1) { cleanup(); resolve(pt); return; }
        if (st != null) raf = requestAnimationFrame(tickF);
      };
      const down = e => { if (e.target.closest('#music-btn')) return; Music.unlock(); pt = { x: e.clientX, y: e.clientY }; ring.style.transform = `translate(${pt.x}px,${pt.y}px)`; ring.classList.add('on'); st = performance.now(); raf = requestAnimationFrame(tickF); };
      const up = () => { if (st == null) return; st = null; cancelAnimationFrame(raf); ring.classList.remove('on'); circ.style.strokeDashoffset = 289; Music.shimmer(null); };
      function cleanup() { Music.shimmer(null); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); ring.remove(); }
      addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }

  /* ================= 第一幕：接住一片雪 ================= */
  async function intro() {
    const el = $('#intro'), flake = $('#flake'), tip = $('#in-tip'), ringC = $('#ring');
    // 六角雪晶
    let s = '';
    for (let k = 0; k < 6; k++) s += `<g transform="rotate(${k * 60})"><path d="M0 0V-40M0 -15l-9 -9M0 -15l9 -9M0 -27l-7 -7M0 -27l7 -7M0 -40l-4 4M0 -40l4 4"/></g>`;
    $('#crystal').innerHTML = s + '<circle r="3" fill="#fff" stroke="none"/>';
    let t = 3.3;
    $('#in-lines').innerHTML = G.intro.map(l => { const h = `<p class="in-line">${chars(l, `;--t:${t}s`)}</p>`; t += Array.from(l).length * .08 + .75; return h; }).join('');
    await Promise.all([sleep(SKIP ? 300 : t * 1000 + 300), assetsReady]);
    flake.classList.add('on'); tip.textContent = '按住屏幕，接住这片雪'; tip.classList.add('on');

    await new Promise(resolve => {
      let st = null, p = 0, raf = 0, pt = null, home = null, done = false;
      const HOLD = 1500;
      function loop(now) {
        if (done) return;
        if (st != null) p = Math.min(1, (now - st) / HOLD); else p = Math.max(0, p - .05);
        const e = 1 - Math.pow(1 - p, 2);
        if (pt && home) flake.style.transform = `translate(${(pt.x - home.x) * e}px, ${(pt.y - home.y) * e}px) scale(${1 - .2 * e})`;
        ringC.style.strokeDashoffset = 326.7 * (1 - p); Music.shimmer(st != null ? p : null);
        if (st != null && Math.random() < .45 && pt) FX.spark(home.x + (pt.x - home.x) * e + (Math.random() - .5) * 90, home.y + (pt.y - home.y) * e + (Math.random() - .5) * 90, 1, 205);
        if (p >= 1) { finish(); return; }
        if (st != null || p > 0) raf = requestAnimationFrame(loop);
      }
      const down = e => { Music.unlock(); if (!home) { const b = flake.getBoundingClientRect(); home = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
        pt = { x: e.clientX, y: e.clientY }; st = performance.now() - p * HOLD; flake.classList.add('holding'); tip.textContent = '别松手…'; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
      const up = () => { Music.unlock(); if (st == null || done) return; st = null; flake.classList.remove('holding'); tip.textContent = '按住屏幕，接住这片雪'; };
      function finish() {
        done = true; el.removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        Music.shimmer(null); vib(30); tip.classList.remove('on'); flake.classList.add('done');
        flash(pt.x, pt.y); FX.spark(pt.x, pt.y, 40, 205); FX.spark(pt.x, pt.y, 24, 44);
        Music.arp(['C5', 'G5', 'C6', 'E6', 'G6'], .1, .16);
        setTimeout(() => { el.classList.add('gone'); body.classList.add('started'); resolve(); }, 650);
      }
      el.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
    await sleep(1500);
  }

  /* ================= 第二幕：点亮星星，连成一棵树 ================= */
  const SCALE = ['C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'].map(n => N[n] * 2 / 2);
  async function starsAct() {
    Tree.showStars();
    await narr(G.say.stars); hint('点一点那些暗着的星星');
    await new Promise(res => Tree.on('star', (i, x, y, allOn) => { Music.note(SCALE[i], .2, 2); FX.spark(x, y, 16, 44); vib(); if (allOn) res(); }));
    Tree.on('star', null); hint(null); await sleep(700);
    narr(G.say.starsDone); await sleep(1100);
    Tree.trace();   // 连线的同时，从树顶到树底弹一句《Joy to the World》
    [0, .34, .52, .62, .98, 1.16, 1.38, 1.6].forEach((d, i) => setTimeout(() => { Music.note(SCALE[i], .2, 2.2); const p = Tree.starPos(i); FX.spark(p.x, p.y, 10, 44); }, d * 1000));
    await sleep(2600);
    Tree.grow(); Music.gliss(18); Music.whoosh(true);
    await narr(G.say.grow, true);
    await sleep(2200);
    Music.start(.4);
    await sleep(1600);
  }

  /* ================= 第三幕：九颗桂圆灯 ================= */
  const mem = $('#memory'), frame = $('#mem-frame'), photo = $('#mem-photo'), mimg = $('#mem-img'), mcap = $('#mem-cap'), midx = $('#mem-idx'), dotsEl = $('#dots');
  dotsEl.innerHTML = all.map(() => '<i></i>').join('');
  let busy = false;
  async function openMemory(item, x, y, r) {
    busy = true; hint(null); vib();
    const idx = all.indexOf(item), ratio = G.ratio[item.id] || .75, maxW = Math.min(innerWidth * .8, 470), maxH = innerHeight * .55, h = Math.min(maxH, maxW / ratio), w = h * ratio;
    frame.style.width = w + 'px'; frame.style.height = h + 'px';
    mcap.innerHTML = chars(item.cap); midx.textContent = `${pad(idx + 1)} / ${pad(all.length)}`;
    photo.style.backgroundImage = `url(${thumb(item.id)})`; mimg.classList.remove('ok'); mimg.onload = () => mimg.classList.add('ok'); mimg.src = big(item.id);
    const fx = frame.offsetLeft + w / 2, fy = frame.offsetTop + h / 2;
    const aim = (px, py, pr) => { frame.style.setProperty('--ox', (px - fx) + 'px'); frame.style.setProperty('--oy', (py - fy) + 'px'); frame.style.setProperty('--sc', Math.max(.05, pr * 2 / w)); };
    frame.style.transition = 'none'; aim(x, y, r); void frame.offsetWidth; frame.style.transition = '';
    mem.classList.add('on'); body.classList.add('veil'); mem.setAttribute('aria-hidden', 'false');
    Music.whoosh(true); Music.arp(['E5', 'G5', 'C6'], .12, .13); FX.spark(x, y, 22, 40);
    requestAnimationFrame(() => mem.classList.add('open'));
    await sleep(1400 + Array.from(item.cap).length * 85);
    mem.classList.add('ready');
    await once(mem, 'click');
    const p = Tree.ornPos(item.id) || { x, y, r }; aim(p.x, p.y, p.r);
    mem.classList.add('closing'); mem.classList.remove('open', 'ready'); Music.whoosh(false);
    await sleep(1050);
    mem.classList.remove('on', 'closing'); body.classList.remove('veil'); mem.setAttribute('aria-hidden', 'true');
    Tree.opened(item.id); FX.spark(p.x, p.y, 20, 40); Music.note(N.G5 * 2, .14, 2); Music.note(N.C5 * 2, .1, 2.4, .12);
    dotsEl.children[idx].classList.add('lit'); busy = false;
  }
  async function ornRounds() {
    dotsEl.classList.add('on');
    for (let r = 0; r < G.rounds.length; r++) {
      const list = G.rounds[r], seen = new Set();
      await narr(G.say.rounds[r]);
      Tree.addOrns(list, r); list.forEach((_, i) => setTimeout(() => Music.pop(), 150 + i * 280));
      await sleep(900); hint(r === 0 ? '点一颗桂圆灯 · 左右拖动可以转动圣诞树' : '继续点亮桂圆灯');
      await new Promise(res => Tree.on('orn', async (id, x, y, rad) => {
        if (busy) return; const item = all.find(p => p.id === id); if (!item) return;
        await openMemory(item, x, y, rad);          // 看过的灯也可以再点开
        if (list.includes(item)) seen.add(id);
        if (seen.size === list.length) res(); else hint('继续点亮桂圆灯');
      }));
      // 这一层点完：树更亮一层，极光更浓一层
      Tree.level(r + 1); body.dataset.lv = r + 1; Music.gliss(8 + r * 3); const t = Tree.topPos(); FX.spark(t.x, t.y + 60 + (2 - r) * 90, 26, 44);
      await sleep(1500);
    }
    Tree.on('orn', (id, x, y, rad) => { const item = all.find(p => p.id === id); if (!busy && item) openMemory(item, x, y, rad); });
  }

  /* ================= 第四幕：树顶的星 ================= */
  async function topAct() {
    dotsEl.classList.remove('on');
    await narr(G.say.top); Tree.armTop(); hint('点一下树顶的星星');
    const p = await new Promise(res => Tree.on('top', (x, y) => res({ x, y })));
    hint(null); vib(40); Tree.lightTop(); Tree.level(4); body.dataset.lv = 3;
    flash(p.x, p.y); FX.burst(p.x, p.y, { hue: 44, n: 120, power: 6.5, shape: 'sphere' }); FX.spark(p.x, p.y, 40, 44);
    Music.arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], .11, .18); Music.boom();
    setTimeout(() => { FX.show(6500); FX.confetti(110); }, 500);
    await narr(G.say.merry, true);
    await sleep(5200);
  }

  /* ================= 第五幕：树下的信 ================= */
  async function letterAct() {
    const seed = $('#seed'), wrap = $('#letter-wrap'), paper = $('#paper'), bodyEl = $('#letter');
    bodyEl.innerHTML = G.letter.map(p => '<p>' + Array.from(p).map(ch => `<span class="ch">${ch}</span>`).join('') + '</p>').join('');
    $('#l-sign').textContent = G.sign; $('#l-date').textContent = G.dateText;
    await narr(G.say.seed); seed.classList.add('on'); Music.pop(); hint('点开那封信');
    await once(seed, 'click');
    seed.classList.remove('on'); hint(null); narr(null); vib();
    wrap.classList.add('on'); wrap.setAttribute('aria-hidden', 'false'); body.classList.add('veil'); Music.rustle(); Music.arp(['G5', 'C6'], .14, .1);
    await sleep(1500);
    let skip = false; const sk = () => { skip = true; }; paper.addEventListener('click', sk);
    const cs = $$('.ch', bodyEl); let k = 0;
    for (const ch of cs) {
      ch.classList.add('on'); if (skip) continue;
      if (++k % 3 === 0) Music.tap();
      if (ch.offsetTop > paper.scrollTop + paper.clientHeight - 150) paper.scrollTo({ top: ch.offsetTop - paper.clientHeight + 190, behavior: 'smooth' });
      await sleep(/[。？！]/.test(ch.textContent) ? 520 : /[，；：、—]/.test(ch.textContent) ? 260 : 62);
    }
    paper.removeEventListener('click', sk); paper.classList.add('done');
    await sleep(500); paper.scrollTo({ top: paper.scrollHeight, behavior: 'smooth' });
    await once($('#letter-close'), 'click');
    Music.tap(); Music.rustle(); wrap.classList.remove('on'); wrap.setAttribute('aria-hidden', 'true'); body.classList.remove('veil');
    await sleep(1300);
  }

  /* ================= 第六幕：平安果与愿望 ================= */
  async function appleAct() {
    const apple = $('#apple');
    body.classList.add('recede');
    await narr(G.say.apple); apple.classList.add('on'); Music.pop(); Music.arp(['E5', 'A5'], .16, .1);
    await sleep(900); hint('轻轻点一下，收下它');
    await once(apple, 'click');
    const b = apple.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    hint(null); vib(30); apple.classList.add('taken'); flash(x, y);
    FX.burst(x, y, { shape: 'heart', hue: 350, power: 6, n: 110 }); FX.spark(x, y, 36, 350); Music.arp(['C5', 'E5', 'A5', 'C6', 'E6'], .1, .16); Music.boom();
    await sleep(2200);
    await narr(G.say.wish); hint('按住屏幕，许一个愿');
    const pt = await holdAnywhere(1600);
    hint(null); vib(30);
    const w = document.createElement('div'); w.className = 'wish'; body.appendChild(w);
    const tx = innerWidth * (.3 + Math.random() * .4), ty = innerHeight * .075;
    Music.gliss(16); FX.spark(pt.x, pt.y, 26, 44);
    const an = w.animate([{ transform: `translate(${pt.x}px,${pt.y}px) scale(1.2)` }, { transform: `translate(${(pt.x + tx) / 2 + 40}px,${(pt.y + ty) / 2}px) scale(.9)`, offset: .5 }, { transform: `translate(${tx}px,${ty}px) scale(.42)` }],
      { duration: 2600, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
    const trail = setInterval(() => { const r = w.getBoundingClientRect(); FX.spark(r.left + r.width / 2, r.top + r.height / 2, 2, 44); }, 60);
    await an.finished; clearInterval(trail); w.classList.add('star'); FX.spark(tx, ty, 30, 44); Music.note(N.C6 * 2, .14, 3); Music.note(N.G5 * 2, .1, 3, .15);
    await narr(G.say.wished, true);
    await sleep(2400);
  }

  /* ================= 尾声：粒子文字 + 烟花 ================= */
  function finale() {
    body.classList.add('finale');
    narr(G.say.last).then(() => sleep(6000)).then(() => narr(null));
    const cv = $('#words'), c = cv.getContext('2d'), CY = .43;
    let W = 0, H = 0, D = 1, P = [], phrase = -1, nextAt = 0, mx = -999, my = -999;
    const mk = rgb => { const s = document.createElement('canvas'); s.width = s.height = 16; const g = s.getContext('2d'), r = g.createRadialGradient(8, 8, 0, 8, 8, 8);
      r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.35, `rgba(${rgb},.7)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 16, 16); return s; };
    const SP = [mk('255,226,150'), mk('255,246,214'), mk('255,160,186'), mk('255,255,255')];
    function resize() { const b = cv.getBoundingClientRect(); if (!b.width || (b.width === W && Math.abs(b.height - H) < 90)) return;
      D = Math.min(devicePixelRatio || 1, 2); W = Math.round(b.width); H = Math.round(b.height); cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0); if (phrase >= 0) setText(G.finale[phrase]); }
    function sample(text) {
      const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
      const latin = /^[\x00-\x7f]+$/.test(text), fam = latin ? '"GY Script", cursive' : '"GY Brush", "STKaiti", serif';
      let size = latin ? 120 : Math.min(H * .24, W * .84 / Array.from(text).length);
      g.font = `${size}px ${fam}`; const mw = g.measureText(text).width; if (mw > W * .88) { size *= W * .88 / mw; g.font = `${size}px ${fam}`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, W / 2, H * CY);
      const d = g.getImageData(0, 0, W, H).data, pts = [], step = W < 600 ? 3 : 4;
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 130) pts.push([x, y]);
      const max = W < 600 ? 1400 : 2300; while (pts.length > max) pts.splice((Math.random() * pts.length) | 0, 1);
      return pts;
    }
    function setText(text) {
      const pts = sample(text), n = Math.max(P.length, pts.length);
      for (let i = pts.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
      for (let i = 0; i < n; i++) {
        let p = P[i]; if (!p) p = P[i] = { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, a: 0, sp: SP[(Math.random() * SP.length) | 0], ph: Math.random() * 6.28, s: 2.6 + Math.random() * 2.6 };
        if (i < pts.length) { p.tx = pts[i][0]; p.ty = pts[i][1]; p.on = 1; } else { p.on = 0; p.tx = Math.random() * W; p.ty = H * CY + (Math.random() - .5) * H * .5; }
        const a = Math.random() * 6.283, v = 3 + Math.random() * 9; p.vx += Math.cos(a) * v; p.vy += Math.sin(a) * v;
      }
    }
    function frameF(now) {
      requestAnimationFrame(frameF); if (document.hidden) return;
      if (now > nextAt) { phrase = (phrase + 1) % G.finale.length; setText(G.finale[phrase]); nextAt = now + 5200; Music.chime(phrase); }
      c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; const T = now / 1000;
      for (const p of P) {
        p.vx += (p.tx - p.x) * .028; p.vy += (p.ty - p.y) * .028;
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy; if (d2 < 6400) { const f = (1 - d2 / 6400) * 2.4, d = Math.sqrt(d2) || 1; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx *= .86; p.vy *= .86; p.x += p.vx; p.y += p.vy; p.a += ((p.on ? 1 : 0) - p.a) * .06; if (p.a < .02) continue;
        c.globalAlpha = p.a * (.6 + .4 * Math.sin(T * 2.4 + p.ph)); c.drawImage(p.sp, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    resize(); addEventListener('resize', resize);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { nextAt = performance.now() + 1800; requestAnimationFrame(frameF); });
    setInterval(() => { if (!document.hidden && !$('#poster-modal').classList.contains('on')) FX.rocket(FX.W * (.12 + Math.random() * .76), FX.H * (.12 + Math.random() * .4)); }, 1900);
    const stage = $('#stage');
    stage.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    stage.addEventListener('pointerup', () => { setTimeout(() => { mx = my = -999; }, 400); });
    stage.addEventListener('click', e => { if (e.target.closest('.btn')) return; FX.rocket(e.clientX, e.clientY); });
  }

  /* ---------- 圣诞卡 ---------- */
  (function () {
    const modal = $('#poster-modal'), out = $('#poster-img'), btn = $('#poster-btn');
    const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    async function make() {
      const W = 1080, H = 1620, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05071a'); g.addColorStop(.45, '#101443'); g.addColorStop(.85, '#2a1850'); g.addColorStop(1, '#4a2156');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      [[200, 240, 620, 'rgba(70,200,170,.20)'], [900, 380, 640, 'rgba(150,100,255,.22)'], [540, 1560, 760, 'rgba(255,120,160,.20)']].forEach(([x, y, r, col]) => {
        const rg = c.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H); });
      for (let i = 0; i < 280; i++) { const r = Math.random(); c.globalAlpha = .25 + Math.random() * .7; c.fillStyle = r < .2 ? '#ffe9b8' : '#fff';
        c.beginPath(); c.arc(Math.random() * W, Math.random() * H, r < .1 ? 3.4 : .8 + Math.random() * 1.8, 0, 6.283); c.fill(); }
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(246,213,138,.75)'; c.lineWidth = 2; c.strokeRect(36, 36, W - 72, H - 72); c.strokeStyle = 'rgba(246,213,138,.3)'; c.strokeRect(48, 48, W - 96, H - 96);
      const img = await load(big(G.poster)), pw = 520, ph = 690, px = (W - pw) / 2, py = 200;
      const arch = (x, y, w, h, o) => { c.beginPath(); c.moveTo(x - o, y + h + o - 24); c.lineTo(x - o, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 + o, Math.PI, 0); c.lineTo(x + w + o, y + h + o - 24);
        c.quadraticCurveTo(x + w + o, y + h + o, x + w + o - 24, y + h + o); c.lineTo(x - o + 24, y + h + o); c.quadraticCurveTo(x - o, y + h + o, x - o, y + h + o - 24); c.closePath(); };
      const hg = c.createRadialGradient(W / 2, py + ph / 2, 100, W / 2, py + ph / 2, 620); hg.addColorStop(0, 'rgba(246,213,138,.36)'); hg.addColorStop(1, 'rgba(246,213,138,0)'); c.fillStyle = hg; c.fillRect(0, 0, W, 1200);
      arch(px, py, pw, ph, 12); g = c.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, '#fff6d8'); g.addColorStop(.5, '#c9973f'); g.addColorStop(1, '#fff0c0'); c.fillStyle = g; c.fill();
      c.save(); arch(px, py, pw, ph, 0); c.clip();
      const sc = Math.max(pw / img.naturalWidth, ph / img.naturalHeight), iw = img.naturalWidth * sc, ih = img.naturalHeight * sc; c.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) * .3, iw, ih); c.restore();
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.font = '34px "GY Serif", Georgia, serif'; c.fillStyle = '#f6d58a'; c.fillText('C H R I S T M A S   E V E   ·   2 0 2 6', W / 2, 138);
      c.font = '116px "GY Script", cursive'; c.fillStyle = '#ff9fb8'; c.shadowColor = 'rgba(255,159,184,.7)'; c.shadowBlur = 30; c.fillText('Merry Christmas', W / 2, 1040);
      c.font = '210px "GY Brush", "STKaiti", serif'; g = c.createLinearGradient(0, 1080, 0, 1280); g.addColorStop(0, '#fffbe8'); g.addColorStop(.6, '#f6d58a'); g.addColorStop(1, '#c9973f');
      c.fillStyle = g; c.shadowColor = 'rgba(246,213,138,.55)'; c.shadowBlur = 40; c.fillText('平安喜乐', W / 2, 1268);
      c.shadowBlur = 0; c.font = '46px "GY Kai", "STKaiti", serif'; c.fillStyle = '#fff'; c.fillText(G.nick + '，' + G.posterLine, W / 2, 1380);
      c.font = '34px "GY Kai", "STKaiti", serif'; c.fillStyle = 'rgba(238,240,255,.75)'; c.fillText('这棵树的灯，会一直为你亮着', W / 2, 1452);
      c.font = 'italic 30px "GY Serif", Georgia, serif'; c.fillStyle = 'rgba(246,213,138,.8)'; c.fillText('Christmas Eve, 2026', W / 2, 1536);
      return cv.toDataURL('image/jpeg', .9);
    }
    btn.addEventListener('click', async () => { Music.tap(); btn.disabled = true; try { if (!out.src) out.src = await make(); modal.classList.add('on'); modal.setAttribute('aria-hidden', 'false'); } catch (e) { console.error(e); } btn.disabled = false; });
    const close = () => { modal.classList.remove('on'); modal.setAttribute('aria-hidden', 'true'); };
    $('#poster-close').addEventListener('click', close); modal.addEventListener('click', e => { if (e.target === modal) close(); });
    $('#again-btn').addEventListener('click', () => location.reload());
  })();

  /* ---------- 杂项 ---------- */
  const mb = $('#music-btn'); mb.addEventListener('click', () => mb.classList.toggle('off', !Music.toggle()));
  let lastSpark = 0;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const n = performance.now(); if (n - lastSpark < 46) return; lastSpark = n; FX.spark(e.clientX, e.clientY, 1); }, { passive: true });
  addEventListener('pointerdown', e => { if (body.classList.contains('started')) FX.spark(e.clientX, e.clientY, 5); }, { passive: true });
  addEventListener('pointerup', () => Music.unlock(), { passive: true });
  document.addEventListener('contextmenu', e => { if (!e.target.closest('#poster-modal')) e.preventDefault(); });

  /* ---------- 剧本 ---------- */
  (async function () {
    await intro();
    if (SKIP < 2) await starsAct(); else { Tree.showStars(); Tree.grow(); Music.start(.4); await sleep(800); }
    if (SKIP < 3) await ornRounds(); else { G.rounds.forEach((l, r) => { Tree.addOrns(l, r); l.forEach(p => setTimeout(() => Tree.opened(p.id), 900)); }); Tree.level(4); body.dataset.lv = 3; await sleep(1200); }
    if (SKIP < 4) await topAct(); else { Tree.lightTop(); }
    if (SKIP < 5) await letterAct();
    await appleAct();
    finale();
  })();
})();
