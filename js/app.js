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
  async function narr(o, big) {
    if (narrEl.innerHTML) { narrEl.classList.add('out'); await sleep(700); }
    narrEl.classList.remove('out'); narrEl.innerHTML = '';
    if (!o) return;
    let n = 0;
    narrEl.innerHTML = o.zh.map(l => { const h = `<p class="${big ? 'big' : ''}">` + Array.from(l).map(ch => `<span class="c" style="--i:${n++}">${ch}</span>`).join('') + '</p>'; n += 4; return h; }).join('')
      + (o.en ? `<p class="en" style="--i:${n}">${o.en}</p>` : '');
    await sleep(Math.min(4200, n * 70 + 900));
  }
  let curHint = null;
  function hint(t) { curHint = t || null; if (!t) { hintEl.classList.remove('on'); return; } hintEl.textContent = t; hintEl.classList.add('on'); }
  const flashEl = $('#flash');
  function flash(x, y) { flashEl.style.setProperty('--fx', x + 'px'); flashEl.style.setProperty('--fy', y + 'px'); flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }

  /* ---------- 预加载 ---------- */
  const all = G.rounds.flat(), every = all.concat(G.ring);
  const preload = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src; });
  const fontsReady = document.fonts ? Promise.all([document.fonts.load('40px "GY Brush"', '小桂圆平安'), document.fonts.load('20px "GY Kai"', '今晚是平安夜'), document.fonts.load('30px "GY Script"', 'Merry')]).catch(() => {}) : Promise.resolve();
  const assetsReady = Promise.race([Promise.all([fontsReady].concat(every.map(p => preload(thumb(p.id))))), sleep(7000)]);
  assetsReady.then(() => every.forEach(p => preload(big(p.id))));

  /* ---------- 按住（通用） ---------- */
  function holdAnywhere(ms) {
    return new Promise(resolve => {
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ring.setAttribute('class', 'holdring'); ring.setAttribute('viewBox', '0 0 104 104');
      ring.innerHTML = '<circle cx="52" cy="52" r="46"/>'; body.appendChild(ring); const circ = ring.firstChild;
      let st = null, raf = 0, pt = null, acc = 0, fin = false;
      setTimeout(() => { if (!fin) { cleanup(); resolve(pt || { x: innerWidth / 2, y: innerHeight * .62 }); } }, 30000);
      const tickF = now => {
        const p = st == null ? 0 : Math.min(1, acc + (now - st) / ms); circ.style.strokeDashoffset = 289 * (1 - p); Music.shimmer(st == null ? null : p);
        if (st != null && Math.random() < .5) FX.spark(pt.x + (Math.random() - .5) * 70, pt.y + (Math.random() - .5) * 70, 1, 44);
        if (p >= 1) { cleanup(); resolve(pt); return; }
        if (st != null) raf = requestAnimationFrame(tickF);
      };
      const down = e => { if (e.target.closest('#music-btn')) return; Music.unlock(); pt = { x: e.clientX, y: e.clientY }; ring.style.transform = `translate(${pt.x}px,${pt.y}px)`; ring.classList.add('on'); st = performance.now(); raf = requestAnimationFrame(tickF); };
      const up = () => { if (st == null) return; acc = Math.min(.9, acc + (performance.now() - st) / ms); st = null; cancelAnimationFrame(raf); ring.classList.remove('on'); circ.style.strokeDashoffset = 289; Music.shimmer(null); };
      function cleanup() { fin = true; cancelAnimationFrame(raf); Music.shimmer(null); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); ring.remove(); }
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
      const HOLD = 1300;
      function loop(now) {
        if (done) return;
        if (st != null) p = Math.min(1, (now - st) / HOLD); else p = Math.max(0, p - .004);
        const e = 1 - Math.pow(1 - p, 2);
        if (pt && home) flake.style.transform = `translate(${(pt.x - home.x) * e}px, ${(pt.y - home.y) * e}px) scale(${1 - .2 * e})`;
        ringC.style.strokeDashoffset = 326.7 * (1 - p); Music.shimmer(st != null ? p : null);
        if (st != null && Math.random() < .45 && pt) FX.spark(home.x + (pt.x - home.x) * e + (Math.random() - .5) * 90, home.y + (pt.y - home.y) * e + (Math.random() - .5) * 90, 1, 205);
        if (p >= 1) { finish(); return; }
        if (st != null || p > 0) raf = requestAnimationFrame(loop);
      }
      const down = e => { Music.unlock(); if (!home) { const b = flake.getBoundingClientRect(); home = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
        pt = { x: e.clientX, y: e.clientY }; st = performance.now() - p * HOLD; flake.classList.add('holding'); tip.textContent = '别松手…'; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
      const up = () => { Music.unlock(); if (st == null || done) return; if (performance.now() - st - p * HOLD < 0) {} p += .2; st = null; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); flake.classList.remove('holding'); tip.textContent = '按住屏幕，接住这片雪'; };
      function finish() {
        done = true; el.removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        Music.shimmer(null); vib(30); tip.classList.remove('on'); flake.classList.add('done');
        flash(pt.x, pt.y); FX.spark(pt.x, pt.y, 40, 205); FX.spark(pt.x, pt.y, 24, 44);
        Music.arp(['C5', 'G5', 'C6', 'E6', 'G6'], .1, .16);
        setTimeout(() => { el.classList.add('gone'); body.classList.add('started'); resolve(); }, 650);
      }
      el.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }

  /* ================= 第二幕：擦亮结霜的窗 ================= */
  async function frostAct() {
    const wrap = $('#frost'), cv = $('#frost-cv'), c = cv.getContext('2d'), txt = $('#frost-text');
    const D = Math.min(devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight; cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(214,226,252,.97)'); g.addColorStop(.55, 'rgba(196,210,245,.95)'); g.addColorStop(1, 'rgba(178,190,236,.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.max(W, H) * .7); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 2400; i++) { c.fillStyle = `rgba(255,255,255,${.12 + Math.random() * .4})`; const r = Math.random() * 1.6; c.fillRect(Math.random() * W, Math.random() * H, r, r); }
    // 四边爬上来的冰花
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round';
    const fern = (x, y, a, len, d) => { if (d > 4 || len < 5) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; c.lineWidth = Math.max(.5, 2.2 - d * .45); c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
      for (let k = 1; k <= 3; k++) { const t = k / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t; fern(bx, by, a + .9, len * .42 * (1 - t * .4), d + 1); fern(bx, by, a - .9, len * .42 * (1 - t * .4), d + 1); } };
    for (let i = 0; i < 16; i++) { const side = i % 4, t = Math.random(); const x = side === 0 ? 0 : side === 1 ? W : t * W, y = side < 2 ? t * H : side === 2 ? 0 : H, a = Math.atan2(H / 2 - y, W / 2 - x) + (Math.random() - .5) * 1.2; fern(x, y, a, 50 + Math.random() * 90, 0); }
    const o = G.say.frost; txt.innerHTML = o.zh.map(l => `<p>${l}</p>`).join('') + `<p class="en">${o.en}</p>`;
    wrap.classList.add('on');
    const cols = 10, rows = 16, seen = new Set(); let last = null, lastSnd = 0, done = false;
    await new Promise(res => {
      const stamp = (x, y) => { const R = Math.max(46, W * .13), rg = c.createRadialGradient(x, y, 0, x, y, R); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(.6, 'rgba(0,0,0,.85)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(x, y, R, 0, 6.283); c.fill(); seen.add(((y / H * rows) | 0) * cols + ((x / W * cols) | 0)); };
      const move = e => {
        if (!last || done) return; c.globalCompositeOperation = 'destination-out';
        const dx = e.clientX - last.x, dy = e.clientY - last.y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 14));
        for (let i = 1; i <= n; i++) stamp(last.x + dx * i / n, last.y + dy * i / n); last = { x: e.clientX, y: e.clientY };
        const now = performance.now(); if (now - lastSnd > 120) { lastSnd = now; Music.wipe(); }
        const p = seen.size / (cols * rows); if (p > .08) txt.classList.add('off');
        if (p > .26) finish();
      };
      const finish = () => { if (done) return; done = true; vib(20); wrap.classList.add('gone'); Music.arp(['G5', 'C6', 'E6'], .12, .12); setTimeout(res, 1300); setTimeout(() => wrap.remove(), 3500);
      };
      setTimeout(finish, 26000);
      cv.addEventListener('pointerdown', e => { Music.unlock(); last = { x: e.clientX, y: e.clientY }; c.globalCompositeOperation = 'destination-out'; stamp(e.clientX, e.clientY); });
      cv.addEventListener('pointermove', move); addEventListener('pointerup', () => { last = null; });
    });
  }

  /* ================= 第三幕：点亮星星，连成一棵树 ================= */
  const SCALE = ['C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'].map(n => N[n]);
  async function starsAct() {
    Tree.showStars();
    await narr(G.say.stars); hint('用手指划过这些星星');
    await new Promise(res => Tree.on('star', (i, x, y, allOn) => { Music.note(SCALE[i], .2, 2); FX.spark(x, y, 16, 44); vib(); if (allOn) res(); }));
    Tree.on('star', null); hint(null); await sleep(700);
    narr(G.say.starsDone); await sleep(1100);
    Tree.trace();   // 连线的同时，从树顶到树底弹一句《Joy to the World》
    [0, .34, .52, .62, .98, 1.16, 1.38, 1.6].forEach((d, i) => setTimeout(() => { Music.note(SCALE[i], .2, 2.2); const p = Tree.starPos(i); FX.spark(p.x, p.y, 10, 44); }, d * 1000));
    await sleep(2600);
    Tree.grow(); Music.gliss(18); Music.whoosh(true);
    await narr(G.say.grow, true);
    await sleep(2600);
  }

  /* ================= 八音盒：亲手上发条，音乐才会响 ================= */
  async function windAct() {
    const knob = $('#knob'), dial = $('#knob-dial');
    const mel = ['G4', 'A4', 'G4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D5', 'D5', 'B4', 'C5', 'C5', 'G4'];
    await narr(G.say.wind); knob.classList.add('on'); Music.pop(); hint('按住旋钮，慢慢转几圈');
    await new Promise(res => {
      let last = null, ang = 0, acc = 0, k = 0, c0 = null;
      const A = e => Math.atan2(e.clientY - c0.y, e.clientX - c0.x);
      const d = e => { if (e.target.closest('#music-btn')) return; Music.unlock(); const b = dial.getBoundingClientRect(); c0 = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; last = A(e); knob.classList.add('turning'); };
      const m = e => {
        if (last == null) return; const a = A(e); let dl = a - last; if (dl > Math.PI) dl -= 6.283; if (dl < -Math.PI) dl += 6.283; last = a;
        ang += dl; acc += Math.abs(dl); dial.style.transform = `rotate(${ang}rad)`;
        while (acc > .62 && k < mel.length) { acc -= .62; Music.note(N[mel[k]] * 2, .2, 2.4); FX.spark(c0.x + (Math.random() - .5) * 90, c0.y - 40 - Math.random() * 60, 3, 44); vib(8); k++; }
        if (k >= mel.length) { clearInterval(auto); removeEventListener('pointerdown', d); removeEventListener('pointermove', m); removeEventListener('pointerup', u); res(); }
      };
      const u = () => { last = null; knob.classList.remove('turning'); };
      const auto = setInterval(() => { if (Date.now() - t0 < 14000 || last != null) return; acc += .7; ang += .7; dial.style.transition = 'transform .5s'; dial.style.transform = `rotate(${ang}rad)`; c0 = c0 || (b => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 }))(dial.getBoundingClientRect()); m({ clientX: c0.x + Math.cos(last = 0) * 50, clientY: c0.y }); last = null; }, 600), t0 = Date.now();
      addEventListener('pointerdown', d); addEventListener('pointermove', m); addEventListener('pointerup', u);
    });
    hint(null); knob.classList.add('wound'); knob.classList.remove('on'); FX.spark(innerWidth / 2, innerHeight * .8, 26, 44);
    await sleep(900); Music.start(.5); await narr(G.say.wound); await sleep(2600);
  }

  /* ================= 第四幕：十二盏灯（每层点一下，四张自己放完） ================= */
  const mem = $('#memory'), frame = $('#mem-frame'), photo = $('#mem-photo'), mimg = $('#mem-img'), mcap = $('#mem-cap'), midx = $('#mem-idx'), mtip = $('#mem-tip'), dotsEl = $('#dots');
  dotsEl.innerHTML = all.map(() => '<i></i>').join('');
  let busy = false, idleHint = null, lastSeen = 0, tapRes = null, slideAt = 0;
  mem.addEventListener('click', () => { if (tapRes && performance.now() - slideAt > 900) { const f = tapRes; tapRes = null; f(); } });
  const sizeOf = item => { const ratio = G.ratio[item.id] || .75, maxW = Math.min(innerWidth * .8, 470), maxH = innerHeight * .55, h = Math.min(maxH, maxW / ratio); return { w: h * ratio, h }; };
  function setSlide(item, k, n) {
    const z = sizeOf(item); frame.style.width = z.w + 'px'; frame.style.height = z.h + 'px';
    mcap.innerHTML = chars(item.cap); midx.textContent = n > 1 ? `${pad(k + 1)} / ${pad(n)}` : '';
    photo.style.backgroundImage = `url(${thumb(item.id)})`; mimg.classList.remove('ok'); mimg.style.animation = 'none'; void mimg.offsetWidth; mimg.style.animation = '';
    mimg.onload = () => mimg.classList.add('ok'); mimg.src = big(item.id); slideAt = performance.now();
  }
  async function playMemory(items, x, y, r, originId) {
    const prevHint = curHint; busy = true; hint(null); vib();
    const n = items.length; mtip.textContent = n > 1 ? '轻点可以翻到下一张' : '轻点一下，把它挂回树上';
    setSlide(items[0], 0, n);
    const z = sizeOf(items[0]), fx = innerWidth / 2, fy = frame.offsetTop + z.h / 2;
    const aim = (px, py, pr) => { frame.style.setProperty('--ox', (px - fx) + 'px'); frame.style.setProperty('--oy', (py - (frame.offsetTop + frame.offsetHeight / 2)) + 'px'); frame.style.setProperty('--sc', Math.max(.05, pr * 2 / frame.offsetWidth)); };
    frame.style.transition = 'none'; aim(x, y, r); void frame.offsetWidth; frame.style.transition = '';
    mem.classList.add('on'); body.classList.add('veil'); mem.setAttribute('aria-hidden', 'false');
    Music.whoosh(true); Music.arp(['E5', 'G5', 'C6'], .12, .13); FX.spark(x, y, 22, 40);
    requestAnimationFrame(() => mem.classList.add('open'));
    for (let k = 0; k < n; k++) {
      if (k > 0) { mem.classList.add('swap'); Music.tap(); await sleep(520); setSlide(items[k], k, n); mem.classList.remove('swap'); Music.note([N.E5, N.G5, N.A5, N.C6][k % 4] * 2, .1, 2); }
      const dwell = (k === 0 ? 1500 : 700) + Array.from(items[k].cap).length * 45 + 2900;
      setTimeout(() => mem.classList.add('ready'), 2200);
      await Promise.race([sleep(n > 1 || k < n - 1 ? dwell : 8000), new Promise(res => { tapRes = res; })]); tapRes = null;
    }
    const p = Tree.ornPos(originId) || { x, y, r }; aim(p.x, p.y, p.r);
    mem.classList.add('closing'); mem.classList.remove('open', 'ready'); Music.whoosh(false);
    await sleep(1050);
    mem.classList.remove('on', 'closing'); body.classList.remove('veil'); mem.setAttribute('aria-hidden', 'true');
    items.forEach((it, i) => setTimeout(() => {
      Tree.opened(it.id); const q = Tree.ornPos(it.id); if (q) FX.spark(q.x, q.y, 14, 40); Music.note([N.C5, N.E5, N.G5, N.C6][i % 4] * 2, .12, 2.2);
      const di = all.indexOf(it); if (di >= 0) dotsEl.children[di].classList.add('lit');
    }, i * 170));
    lastSeen = Date.now(); busy = false; if (idleHint || prevHint) hint(idleHint || prevHint);
  }
  const replay = (id, x, y, rad) => { const item = every.find(p => p.id === id); if (!busy && item) playMemory([item], x, y, rad, id); };
  async function ornRounds() {
    dotsEl.classList.add('on');
    for (let r = 0; r < G.rounds.length; r++) {
      const list = G.rounds[r];
      await narr(G.say.rounds[r]);
      Tree.addOrns(list, r); list.forEach((_, i) => setTimeout(() => Music.pop(), 150 + i * 280));
      await sleep(900); idleHint = r === 0 ? '点一下树上发光的小灯' : '再点亮一盏'; hint(idleHint);
      const t = await new Promise(res => {
        const pick = () => { if (busy) { setTimeout(pick, 1500); return; } const item = list[0], q = Tree.ornPos(item.id) || { x: innerWidth / 2, y: innerHeight / 2, r: 18 }; res({ item, x: q.x, y: q.y, rad: q.r }); };
        const timer = setTimeout(pick, 11000);       // 一直没点，就自己亮起来
        Tree.on('orn', (id, x, y, rad) => { if (busy) return; clearTimeout(timer); const item = list.find(p => p.id === id); if (item) res({ item, x, y, rad }); else pick(); });
        Tree.on('any', () => { clearTimeout(timer); pick(); });   // 点在树的任何地方都算
      });
      Tree.on('orn', null); Tree.on('any', null); idleHint = null;
      const i0 = list.indexOf(t.item), ordered = list.slice(i0).concat(list.slice(0, i0));
      await playMemory(ordered, t.x, t.y, t.rad, t.item.id);
      // 这一层看完：树更亮一层，极光更浓一层
      Tree.level(r + 1); body.dataset.lv = r + 1; Music.gliss(8 + r * 3); const tp = Tree.topPos(); FX.spark(tp.x, tp.y + 60 + (2 - r) * 90, 26, 44);
      await sleep(900);
    }
    Tree.on('orn', replay);
  }

  /* ================= 第五幕：树顶的星 ================= */
  async function topAct() {
    dotsEl.classList.remove('on');
    const st = $('#hangstar'); let hx = innerWidth / 2, hy = innerHeight - Math.max(120, innerHeight * .17);
    const put = (x, y, sc) => { st.style.transform = `translate(${x}px,${y}px) scale(${sc || 1})`; };
    put(hx, hy); await narr(G.say.top); Tree.armTop(); st.classList.add('on'); Music.pop(); hint('把这颗星星，拖到树顶');
    const p = await new Promise(res => {
      let on = false, moved = false, done = false;
      const fly = () => { if (done) return; done = true; clearTimeout(timer); const t = Tree.topPos(); st.classList.remove('drag'); st.classList.add('fly'); put(t.x, t.y, .6); Music.whoosh(true); setTimeout(() => res(t), 900); };
      const timer = setTimeout(fly, 14000);
      Tree.on('top', fly); Tree.on('any', fly);
      st.addEventListener('pointerdown', e => { on = true; moved = false; st.classList.add('drag'); try { st.setPointerCapture(e.pointerId); } catch (err) {} Music.tap(); });
      st.addEventListener('pointermove', e => { if (!on || done) return; moved = true; put(e.clientX, e.clientY, 1.15); if (Math.random() < .5) FX.spark(e.clientX, e.clientY, 1, 44); });
      const up = e => { if (!on || done) return; on = false; const t = Tree.topPos();
        if (moved && Math.hypot(e.clientX - t.x, e.clientY - t.y) < Math.max(70, innerWidth * .16)) { done = true; clearTimeout(timer); st.classList.remove('drag'); st.classList.add('snap'); put(t.x, t.y, .6); setTimeout(() => res(t), 420); }
        else fly(); };                               // 没拖到位、或者只是点了一下：星星自己飞上去
      st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    });
    Tree.on('any', null);
    Tree.on('top', null); st.classList.remove('on'); setTimeout(() => st.remove(), 800);
    hint(null); vib(40); Tree.lightTop(); Tree.level(4); body.dataset.lv = 3;
    flash(p.x, p.y); FX.burst(p.x, p.y, { hue: 44, n: 120, power: 6.5, shape: 'sphere' }); FX.spark(p.x, p.y, 40, 44);
    Music.arp(['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], .11, .18); Music.boom();
    setTimeout(() => { FX.show(6500); FX.confetti(110); }, 500);
    await narr(G.say.merry, true);
    await sleep(5200);
  }

  /* ================= 星环：从星星里飞出来的照片（不用点，想看可以点开） ================= */
  async function ringAct() {
    await narr(G.say.ring);
    Tree.addRing(G.ring); const t = Tree.topPos();
    G.ring.forEach((_, i) => setTimeout(() => { Music.pop(); Music.chime(i); FX.spark(t.x, t.y, 8, 44); }, 250 + i * 640));
    await sleep(G.ring.length * 640 + 1500);
    idleHint = '想看哪一张，就点开它'; hint(idleHint); lastSeen = Date.now();
    await new Promise(res => { const iv = setInterval(() => { if (!busy && Date.now() - lastSeen > 6500) { clearInterval(iv); res(); } }, 300); });
    idleHint = null; hint(null);
  }

  /* ================= 第六幕：树下的信 ================= */
  async function letterAct() {
    const seed = $('#gift'), wrap = $('#letter-wrap'), paper = $('#paper'), bodyEl = $('#letter');
    bodyEl.innerHTML = G.letter.map(p => '<p>' + Array.from(p).map(ch => `<span class="ch">${ch}</span>`).join('') + '</p>').join('');
    $('#l-sign').textContent = G.sign; $('#l-date').textContent = G.dateText;
    await narr(G.say.seed); seed.classList.add('on'); Music.pop(); hint('向下拉开丝带');
    await new Promise(res => {
      let y0 = null, done = false;
      const fin = () => { if (done) return; done = true; seed.style.setProperty('--pull', 1); seed.classList.add('open'); Music.rustle(); Music.arp(['C5', 'E5', 'G5', 'C6'], .09, .14); const b = seed.getBoundingClientRect(); FX.spark(b.left + b.width / 2, b.top + b.height / 2, 30, 44); vib(30); setTimeout(res, 1100); };
      seed.addEventListener('pointerdown', e => { y0 = e.clientY; seed.setPointerCapture(e.pointerId); });
      seed.addEventListener('pointermove', e => { if (y0 == null || done) return; const p = Math.max(0, Math.min(1, (e.clientY - y0) / 80)); seed.style.setProperty('--pull', p); if (p >= 1) fin(); });
      seed.addEventListener('pointerup', () => { if (y0 != null) fin(); y0 = null; });
      Tree.on('any', fin); setTimeout(fin, 16000);
    });
    Tree.on('any', null); seed.classList.remove('on'); hint(null); narr(null); vib();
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

  /* ================= 第七幕：平安果与愿望 ================= */
  async function appleAct() {
    const apple = $('#apple');
    body.classList.add('recede');
    await narr(G.say.apple); apple.classList.add('on'); Music.pop(); Music.arp(['E5', 'A5'], .16, .1);
    await sleep(900); hint('轻轻点一下，收下它');
    await Promise.race([once(apple, 'click'), once($('#stage'), 'click'), sleep(16000)]);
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

  /* ================= 第八幕：向上一划，放一场烟花 ================= */
  async function fireAct() {
    await narr(G.say.fire); hint('向上划一下');
    const pt = await new Promise(res => { let s = null; setTimeout(() => res({ x: innerWidth / 2, y: innerHeight * .6 }), 16000);
      const d = e => { if (!e.target.closest('#music-btn')) s = { x: e.clientX, y: e.clientY }; };
      const u = e => { if (!s) return; removeEventListener('pointerdown', d); removeEventListener('pointerup', u); res({ x: e.clientX, y: Math.min(e.clientY, s.y) }); };
      addEventListener('pointerdown', d); addEventListener('pointerup', u); });
    hint(null); vib(30); Music.whoosh(true);
    FX.rocket(pt.x, innerHeight * .24, { hue: 44, n: 130, power: 6.6 });
    setTimeout(() => { FX.rocket(innerWidth * .25, innerHeight * .3, { shape: 'heart', hue: 340 }); FX.rocket(innerWidth * .75, innerHeight * .28); }, 700);
    setTimeout(() => FX.show(4200), 1300);
    await sleep(4200);
  }

  /* ================= 尾声：粒子文字 + 烟花 ================= */
  function finale() {
    body.classList.add('finale');
    const cnt = $('#xmas-count'), tickC = () => { const n = new Date(), m = n.getMonth() + 1, d = n.getDate();
      if (m === 12 && d === 24) { const l = Math.max(0, Math.floor((new Date(n.getFullYear(), 11, 25) - n) / 1000)); cnt.textContent = `Christmas arrives in ${pad(l / 3600 | 0)}:${pad(l / 60 % 60 | 0)}:${pad(l % 60)}`; }
      else cnt.textContent = m === 12 && d === 25 ? "It's Christmas." : ''; };
    tickC(); setInterval(tickC, 1000);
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
    if (SKIP < 2) { await frostAct(); await starsAct(); await windAct(); } else { $('#frost').remove(); Tree.showStars(); Tree.grow(); Music.start(.4); await sleep(1600); }
    if (SKIP < 3) await ornRounds(); else { Tree.on('orn', replay); G.rounds.forEach((l, r) => { Tree.addOrns(l, r); l.forEach(p => setTimeout(() => Tree.opened(p.id), 900)); }); Tree.level(3); body.dataset.lv = 3; await sleep(1200); }
    if (SKIP < 4) await topAct(); else Tree.lightTop();
    if (SKIP < 5) { await ringAct(); await letterAct(); } else Tree.addRing(G.ring);
    await appleAct();
    await fireAct();
    finale();
  })();
})();
