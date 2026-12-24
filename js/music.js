/* 声音：全部用 WebAudio 现场合成 —— 八音盒《平安夜》《We Wish You a Merry Christmas》、风声、以及每个交互的音效 */
window.Music = (function () {
  let ctx, master, wet, sfx, windG, on = true, playing = false, timer = null, nextT = 0, idx = 0, song = 0, cur = null, shim = null;

  const N = { C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, B3: 246.94,
    C4: 261.63, 'C#4': 277.18, D4: 293.66, 'D#4': 311.13, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392, A4: 440, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.5, G6: 1568 };
  const CH = { C: ['C3', 'G3', 'E4'], G: ['G3', 'D4', 'B4'], F: ['F3', 'C4', 'A4'], D: ['D3', 'A3', 'F#4'], A: ['A3', 'E4', 'C#4'],
    B: ['B3', 'F#4', 'D#4'], Em: ['E3', 'B3', 'G4'] };

  // [音名, 拍数]；3/4 拍，和弦按小节给出
  const SONGS = [
    { bpm: 84, pickup: 0,   // 平安夜
      mel: [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
        ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
        ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3],
        ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3], ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 3], ['-', 4]],
      chords: ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C'] },
    { bpm: 126, pickup: 1,
      mel: [['D4', 1], ['G4', 1], ['G4', .5], ['A4', .5], ['G4', .5], ['F#4', .5], ['E4', 1], ['E4', 1], ['E4', 1], ['A4', 1], ['A4', .5], ['B4', .5], ['A4', .5], ['G4', .5],
        ['F#4', 1], ['D4', 1], ['D4', 1], ['B4', 1], ['B4', .5], ['C5', .5], ['B4', .5], ['A4', .5], ['G4', 1], ['E4', 1], ['D4', .5], ['D4', .5], ['E4', 1], ['A4', 1], ['F#4', 1], ['G4', 3], ['-', 4]],
      chords: ['G', 'C', 'A', 'D', 'B', 'Em', 'D', 'G'] },
  ];

  function pluck(freq, t, vol, len, dest) {
    [[1, 1], [2, .32], [4.02, .1]].forEach(([m, g]) => {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq * m;
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vol * g, t + .006);
      a.gain.exponentialRampToValueAtTime(.0001, t + len / (m > 1 ? 1.8 : 1));
      o.connect(a); a.connect(dest || master); a.connect(wet);
      o.start(t); o.stop(t + len + .05);
    });
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const out = ctx.createGain(); out.gain.value = 1;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    master = ctx.createGain(); master.gain.value = 0; master.connect(out);       // 背景音乐
    sfx = ctx.createGain(); sfx.gain.value = 1; sfx.connect(out);               // 交互音效
    wet = ctx.createGain(); wet.gain.value = .34;
    [[.19, .42], [.31, .36]].forEach(([d, fb]) => {
      const dl = ctx.createDelay(1), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      dl.delayTime.value = d; g.gain.value = fb; lp.type = 'lowpass'; lp.frequency.value = 3200;
      wet.connect(dl); dl.connect(lp); lp.connect(g); g.connect(dl); lp.connect(out);
    });
    // 风雪声：循环噪声 + 低通 + 缓慢起伏
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = last * .985 + (Math.random() * 2 - 1) * .015; d[i] = last * 9; }
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    src.buffer = buf; src.loop = true; lp.type = 'bandpass'; lp.frequency.value = 380; lp.Q.value = .6;
    windG = ctx.createGain(); windG.gain.value = .0;
    lfo.frequency.value = .11; lg.gain.value = 160; lfo.connect(lg); lg.connect(lp.frequency);
    src.connect(lp); lp.connect(windG); windG.connect(out); src.start(); lfo.start();
    windG.gain.setTargetAtTime(.14, ctx.currentTime + .2, 2.5);
    return true;
  }
  function unlock() { if (!ctx && !build()) return; if (ctx.state === 'suspended') ctx.resume(); }

  function events(s) {
    const ev = []; let b = 0;
    s.mel.forEach(([n, d]) => { if (n !== '-') ev.push({ b, f: N[n] * 2, v: .2, l: Math.min(2.8, .9 + d * .75) }); b += d; });
    s.chords.forEach((c, i) => { const base = s.pickup + i * 3; if (base >= b) return; CH[c].forEach((n, k) => ev.push({ b: base + k, f: N[n], v: .07, l: 1.8 })); });
    ev.sort((x, y) => x.b - y.b);
    return { ev, total: b, spb: 60 / s.bpm };
  }
  function tick() {
    if (!playing || !on) return;
    while (cur && idx < cur.ev.length && nextT + cur.ev[idx].b * cur.spb < ctx.currentTime + .25) {
      const e = cur.ev[idx++]; pluck(e.f, Math.max(ctx.currentTime, nextT + e.b * cur.spb), e.v, e.l);
    }
    if (cur && idx >= cur.ev.length && ctx.currentTime > nextT + cur.total * cur.spb - .2) {
      nextT += cur.total * cur.spb + .4; song = (song + 1) % SONGS.length; cur = events(SONGS[song]); idx = 0;
    }
  }
  function start(delay) {
    unlock(); if (!ctx) return; playing = true;
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(on ? .85 : 0, ctx.currentTime, .6);
    cur = events(SONGS[song]); idx = 0; nextT = ctx.currentTime + (delay || .6);
    clearInterval(timer); timer = setInterval(tick, 60);
  }
  function setOn(v) {
    on = v; if (!ctx) return;
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(on && playing ? .85 : 0, t, .2); sfx.gain.setTargetAtTime(on ? 1 : 0, t, .05); windG.gain.setTargetAtTime(on ? .14 : 0, t, .3);
    if (on && playing) { idx = 0; nextT = t + .5; }
  }

  // ---------- 音效 ----------
  const ok = () => ctx && on;
  function note(freq, vol, len, delay) { if (ok()) pluck(freq, ctx.currentTime + (delay || 0), vol == null ? .16 : vol, len || 1.6, sfx); }
  const PENTA = [1046.5, 1174.66, 1318.5, 1568, 1760, 2093];
  function chime(i) { note(PENTA[i == null ? (Math.random() * PENTA.length) | 0 : i % PENTA.length], .12, 1.3); }
  function arp(names, gap, vol) { names.forEach((n, i) => note(typeof n === 'number' ? n : N[n] * 2, vol || .14, 2.2, i * (gap || .09))); }
  function noise(dur, freq, vol, type, q, sweep) {
    if (!ok()) return;
    const len = (ctx.sampleRate * dur) | 0, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q; g.gain.value = vol;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, ctx.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(sfx); g.connect(wet); s.start();
  }
  const boom = () => noise(1.1, 380 + Math.random() * 260, .55);
  const whoosh = up => noise(.7, up ? 500 : 2400, .22, 'bandpass', 1.2, up ? 2600 : 500);
  const rustle = () => { noise(.35, 3200, .12, 'highpass'); setTimeout(() => noise(.3, 2600, .09, 'highpass'), 180); };
  const wipe = () => noise(.22, 900 + Math.random() * 500, .05, 'bandpass', 2.5);
  const tap = () => noise(.05, 2600, .07, 'bandpass', 3);
  const pop = () => { if (!ok()) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(980, t + .09); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + .16);
    o.connect(g); g.connect(sfx); g.connect(wet); o.start(t); o.stop(t + .2); };
  // 按住时渐渐升起的光之声：p 为 0~1 的进度
  function shimmer(p) {
    if (!ok()) return;
    if (p == null) { if (shim) { const s = shim; shim = null; s.g.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => s.os.forEach(o => o.stop()), 500); } return; }
    if (!shim) { const g = ctx.createGain(); g.gain.value = 0; g.connect(sfx); g.connect(wet);
      const os = [1, 1.5, 2.005].map(m => { const o = ctx.createOscillator(); o.type = 'sine'; o._m = m; const a = ctx.createGain(); a.gain.value = m === 1 ? 1 : .4; o.connect(a); a.connect(g); o.start(); return o; }); shim = { g, os }; }
    const f = 330 * Math.pow(2, p * 1.0);
    shim.os.forEach(o => o.frequency.setTargetAtTime(f * o._m, ctx.currentTime, .05)); shim.g.gain.setTargetAtTime(.03 + p * .07, ctx.currentTime, .06);
  }
  // 竖琴般的上行琶音
  function gliss(n, up) { const sc = [0, 2, 4, 7, 9]; for (let i = 0; i < (n || 14); i++) { const k = up === false ? (n || 14) - 1 - i : i; note(261.63 * Math.pow(2, (sc[k % 5] + 12 * ((k / 5) | 0)) / 12), .07, 1.4, i * .07); } }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else { ctx.resume(); if (playing && cur) { idx = 0; nextT = ctx.currentTime + .5; } }
  });

  return { unlock, start, toggle() { setOn(!on); return on; }, get on() { return on; }, N, note, chime, arp, boom, whoosh, rustle, tap, wipe, pop, shimmer, gliss };
})();
