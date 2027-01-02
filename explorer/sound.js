// Every natural sound here is synthesised in the browser: no recordings, nothing to license.
export class Ambience {
  constructor() { this.ctx = null; this.live = []; this.on = true; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = C.createGain(); this.out.gain.value = this.on ? 1 : 0; this.out.connect(C.destination);
    const n = C.sampleRate * 4, b = this.noise = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    if (this.want) this.scene(this.want);
  }
  mute(m) { this.on = !m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .2); }
  pause() { this.ctx?.suspend(); }
  resume() { this.ctx?.resume(); }
  scene(list) {
    this.want = list; if (!this.ctx) return;
    const C = this.ctx, t = C.currentTime;
    for (const o of this.live) { o.g.gain.setTargetAtTime(0, t, .7); clearInterval(o.iv); setTimeout(() => { o.n.forEach(x => { try { x.stop(); } catch (e) { } }); o.g.disconnect(); }, 4000); }
    this.live = [];
    for (const [kind, vol] of Object.entries(list)) {
      const g = C.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, t + .2, 1.2); g.connect(this.out);
      const o = { g, n: [], iv: 0 }; this.live.push(o); this[kind]?.(o);
    }
  }
  wash(o, type, freq, q, depth, rate, gain = 1) {
    const C = this.ctx, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain();
    s.buffer = this.noise; s.loop = true; s.playbackRate.value = .8 + Math.random() * .5; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain * (1 - depth / 2);
    l.frequency.value = rate; lg.gain.value = gain * depth / 2; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(o.g); s.start(0, Math.random() * 3); l.start(); o.n.push(s, l);
  }
  river(o) { this.wash(o, "bandpass", 620, .5, .3, .13, 1.3); this.wash(o, "highpass", 1900, .3, .5, .31, .7); }
  ocean(o) { this.wash(o, "lowpass", 520, .3, .95, .09, 1.6); this.wash(o, "bandpass", 1500, .4, .98, .09, .8); }
  wind(o) { this.wash(o, "bandpass", 360, 1.4, .8, .07, 1.7); this.wash(o, "bandpass", 760, 2.4, .9, .05, .8); }
  crowd(o) { this.wash(o, "bandpass", 430, 1.6, .4, .8, 1.4); this.wash(o, "bandpass", 900, 2.5, .6, 1.7, .6); }
  tone(o, f0, f1, dur, vol, type = "sine", at = 0, pan = 0) {
    const C = this.ctx, t = C.currentTime + at, s = C.createOscillator(), g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); if (p.pan) p.pan.value = pan;
    s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(g).connect(p).connect(o.g); s.start(t); s.stop(t + dur + .05);
  }
  every(o, ms, fn) { o.iv = setInterval(() => { if (this.ctx.state === "running" && !document.hidden) fn(); }, ms); }
  birds(o) { this.every(o, 1300, () => { if (Math.random() < .55) { const b = 2100 + Math.random() * 2300, p = Math.random() * 2 - 1, k = 2 + Math.random() * 4 | 0; for (let i = 0; i < k; i++)this.tone(o, b * (1 + Math.random() * .2), b * (.8 + Math.random() * .5), .09 + Math.random() * .08, .16, "sine", i * .14, p); } }); }
  crickets(o) { this.every(o, 900, () => { const f = 4300 + Math.random() * 300, p = Math.random() * 1.6 - .8; for (let i = 0; i < 4; i++)this.tone(o, f, f, .045, .07, "sine", i * .06, p); }); }
  fire(o) { this.wash(o, "lowpass", 240, .4, .5, .6, .9); this.every(o, 110, () => { if (Math.random() < .5) this.tone(o, 900 + Math.random() * 2600, 200, .018 + Math.random() * .03, .2 * Math.random(), "square", Math.random() * .1, Math.random() - .5); }); }
  // one roll of thunder, for when the sky flashes
  thunder() {
    if (!this.ctx || this.ctx.state !== "running") return; const C = this.ctx, t = C.currentTime + .5 + Math.random() * .8, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = this.noise; s.playbackRate.value = .5; f.type = "lowpass"; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + .08); g.gain.exponentialRampToValueAtTime(.35, t + .7); g.gain.linearRampToValueAtTime(.6, t + 1); g.gain.exponentialRampToValueAtTime(.001, t + 4); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + 4.1);
  }
  drums(o) { let k = 0; this.every(o, 420, () => { const s = [1, 0, .5, .6, 1, 0, .4, 0][k++ % 8]; if (s) this.tone(o, 120, 46, .42, .8 * s, "sine"); }); }
  bells(o) { this.every(o, 3100, () => { const p = Math.random() * 1.4 - .7; [1, 2.01, 2.99, 4.2].forEach((m, i) => this.tone(o, 620 * m, 618 * m, 2.4 / (i + 1), .09 / (i + 1), "sine", 0, p)); }); }
  // four plucked strings of a tanpura: Pa Sa' Sa' Sa
  tanpura(o) {
    const sa = 138.6, notes = [sa * .75, sa, sa, sa / 2]; let k = 0;
    const pluck = () => { const f = notes[k++ % 4]; for (let i = 1; i < 9; i++)this.tone(o, f * i, f * i * 1.0008, 4.2 / Math.sqrt(i), .11 / i * (i > 2 && i < 7 ? 1.5 : 1), "sine", i * .02); };
    this.every(o, 1150, pluck);
  }
}
