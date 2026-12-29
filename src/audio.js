import { VOX } from './folk.js';
// Весь звук рождается в коде: океан, всплески и своя музыка: море, гонка, вызов, Девятый вал
import { clip } from './broadcast.js';
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// roots: по такту на число. arp: рисунок восьмыми поверх аккорда. Жар (heat 0..1) добавляет слои: чем ближе соперник и финиш, тем плотнее
const MOOD = {
  race: { bpm: 176, roots: [45, 45, 45, 45, 41, 41, 43, 43, 45, 45, 48, 48, 41, 43, 40, 40], arp: [0, 2, 1, 2, 3, 2, 1, 2], sc: [0, 7, 12, 15, 19], low: 12 },
  boss: { bpm: 148, roots: [38, 38, 38, 39, 38, 38, 34, 36, 38, 38, 41, 39, 34, 36, 37, 37], arp: [0, 1, 0, 2, 0, 1, 3, 1], sc: [0, 1, 7, 8, 12], low: 0, half: true },
  last: { bpm: 132, roots: [33, 33, 36, 31, 29, 29, 31, 28, 33, 33, 40, 36, 29, 31, 28, 28], arp: [0, 1, 2, 3, 4, 3, 2, 1], sc: [0, 7, 12, 15, 19], low: 0, half: true },
};
export class Audio {
  constructor() { this.ctx = null; this.on = true; this.music = true; this.mood = 'sea'; this.heat = 0; }
  tune(m) { if (this.mood === m) return; this.mood = m; this.step = 0; this.heat = 0; if (this.ctx) this.next = this.ctx.currentTime + 0.12; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC()); this.out = c.createGain(); this.out.gain.value = this.on ? 0.8 : 0; const cp = c.createDynamicsCompressor(); this.out.connect(cp).connect(c.destination);
    const n = c.sampleRate * 3, buf = (this.nb = c.createBuffer(1, n, c.sampleRate)), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.35 + b * 3; }
    this.vol ||= { amb: 1, fx: 1, voice: 1 }; for (const k of ['amb', 'fx', 'voice']) { const G = (this['b_' + k] = c.createGain()); G.gain.value = this.vol[k]; G.connect(this.out); }
    const loop = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = c.createGain(); G.gain.value = g; s.connect(F).connect(G).connect(this.b_amb); s.start(0, Math.random() * 2); return { F, G }; };
    this.roar = loop('lowpass', 260, 0.6, 0.3); this.hiss = loop('bandpass', 2400, 0.7, 0.05); this.wind = loop('bandpass', 700, 1.4, 0); this.sub = loop('lowpass', 70, 1.1, 0); this.lap = loop('bandpass', 900, 0.9, 0);
    this.mus = c.createGain(); this.mus.gain.value = 0; this.musF = c.createBiquadFilter(); this.musF.type = 'lowpass'; this.musF.frequency.value = 9000; this.mus.connect(this.musF).connect(this.out);
    const dl = c.createDelay(0.5), fb = c.createGain(), wet = c.createGain(); dl.delayTime.value = 0.115; fb.gain.value = 0.42; wet.gain.value = 0.35; this.send = c.createGain(); this.send.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(this.mus);
    this.shape = new Float32Array(257).map((_, i) => Math.tanh((i / 128 - 1) * 2.4)); this.step = 0; this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.seq(), 60);
  }
  mute(on) { this.on = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0.8 : 0, this.ctx.currentTime, 0.05); }
  pause(p) { if (this.ctx) p ? this.ctx.suspend() : this.ctx.resume(); }
  update(dt, s) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.12);
    const u = s.under;
    set(this.roar.G.gain, u ? 0.5 : (0.05 + s.near * 0.42 + (s.ride ? s.big * 0.22 : 0) + (s.brk || 0) * 0.20) * (s.air ? 0.45 : 1)); set(this.roar.F.frequency, u ? 130 : s.tube ? 420 : 200 + s.near * 260 + s.speed * 60);
    set(this.sub.G.gain, u ? 0.9 : s.near * s.near * 1.1); set(this.hiss.G.gain, u || s.air ? 0.006 : 0.012 + s.near * 0.02 + (s.ride ? s.speed * 0.045 : 0) + (s.brk || 0) * 0.05); set(this.hiss.F.frequency, s.tube ? 1100 : 2600);
    set(this.lap.G.gain, !u && !s.ride ? 0.05 + 0.04 * Math.sin(t * 1.1) * Math.sin(t * 0.37) : 0); set(this.wind.G.gain, s.air ? 0.2 : u ? 0 : 0.012 + s.chop * 0.02);
    set(this.musF.frequency, u ? 260 : s.tube ? 850 : s.air ? 3200 : s.ride ? 9000 : 700); set(this.mus.gain, this.music ? (s.flow ? 0.34 : MOOD[this.mood] ? 0.27 + 0.05 * this.heat : s.ride ? 0.25 : 0.10) : 0);
  }
  // громкость: океан, эффекты, голоса
  level(k, v) { (this.vol ||= { amb: 1, fx: 1, voice: 1 })[k] = v; if (this.ctx) this['b_' + k].gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  // птичья речь: слог за слогом, высота идёт за знаками. mode: chirp, mute
  speak(who, text, k = 1) {
    const chick = who === 'tsypa', c = this.ctx, mode = this.voice || 'chirp'; if (!c || !this.on || mode === 'mute' || !(this.vol.voice > 0.01)) return 0;
    const V = /[аеёиоуыэюя]/i, L = text.split(''), n0 = L.filter((q) => V.test(q)).length, st = chick ? 0.088 : 0.108, o = this.dst; let t = 0.02, i = 0; this.dst = this.b_voice; try { for (const q of L) { if (/[ ]/.test(q)) t += st * 0.35; else if (/[.,:]/.test(q)) t += st * 1.6; else if (/[!?]/.test(q)) t += st * 1.1; if (!V.test(q) || i > 22) continue; const loud = q === q.toUpperCase() && q !== q.toLowerCase() ? 1.25 : 1, u = i / Math.max(1, n0 - 1), h = 'аоуэыяёюеи'.indexOf(q.toLowerCase()) * (chick ? 34 : 15), up = text.endsWith('?') ? 1 + 0.35 * u : 1 - 0.14 * u; i++; if (chick) { const f = (1180 + h + Math.random() * 130) * up * loud; this.tone(f, 0.082, 0.085 * k * loud, 'triangle', t, f * 1.32); this.tone(f * 2.01, 0.05, 0.022 * k, 'sine', t, f * 2.5); } else { const f = (560 + h + Math.random() * 40) * up; this.tone(f * 1.06, 0.10, 0.075 * k, 'sine', t, f * 0.93); this.tone(f * 3.02, 0.035, 0.018 * k, 'triangle', t, f * 2.8); } t += st * (0.92 + 0.2 * Math.random()); } } finally { this.dst = o; } return t;
  }
  // речь людей без слов: гласные из текста, у каждого свой тембр, темп и хрипотца (VOX в folk.js). Это голос-жест, а не озвучка
  babble(id, text, k = 1) {
    const c = this.ctx, v = VOX[id] || VOX.gus; if (!c || !this.on || this.voice === 'mute' || !(this.vol.voice > 0.01)) return 0; const [f0, st, br, rasp, wob] = v, out = this.dst && this.dst !== this.b_fx ? this.dst : this.b_voice, FM = { а: [760, 1250], я: [700, 1500], о: [480, 860], ё: [450, 1250], у: [330, 720], ю: [330, 1200], э: [560, 1750], е: [480, 1900], и: [300, 2250], ы: [340, 1500] }, L = [...text], tot = L.filter((q) => FM[q.toLowerCase()]).length || 1; let t = c.currentTime + 0.03, i = 0; const t0 = t, ask = /\?\s*$/.test(text), cry = /!/.test(text);
    for (let j = 0; j < L.length && i < 26; j++) { const q = L[j], l = q.toLowerCase(), F = FM[l]; if (/\s/.test(q)) { t += st * 0.3; continue; } if (/[.,:;…]/.test(q)) { t += st * 1.8; continue; } if (/[!?]/.test(q)) { t += st * 1.4; continue; }
      if (!F) { if (/[сшщцчзжхф]/.test(l) && Math.random() < 0.7) { const s = c.createBufferSource(), b = c.createBiquadFilter(), G = c.createGain(); s.buffer = this.nb; b.type = 'bandpass'; b.frequency.value = (/[сцз]/.test(l) ? 5200 : 2900) * Math.sqrt(br); b.Q.value = 1.4; G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(0.05 * k, t + 0.012); G.gain.exponentialRampToValueAtTime(0.0001, t + 0.055); s.connect(b).connect(G).connect(out); s.start(t, Math.random(), 0.07); } t += st * 0.16; continue; }
      const u = i / tot, loud = q !== l ? 1.4 : 1, len = st * (0.95 + 0.35 * Math.random()) * (loud > 1 ? 1.25 : 1), f = f0 * (1 + 0.16 * Math.sin(u * 7 + f0) * (cry ? 1.5 : 1) + (ask ? 0.42 * u * u : -0.2 * u) + 0.05 * (Math.random() - 0.5)) * (loud > 1 ? 1.18 : 1); i++; const o = c.createOscillator(), G = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f * 1.03, t + len * 0.4); o.frequency.linearRampToValueAtTime(f * (ask && u > 0.8 ? 1.2 : 0.93), t + len);
      if (wob || rasp) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = rasp > 0.2 ? 38 + 20 * rasp : wob; mg.gain.value = f * (rasp > 0.2 ? 0.09 * rasp : 0.025); m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + len + 0.03); }
      G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(0.5 * k * Math.min(1.25, loud), t + 0.018); G.gain.setValueAtTime(0.42 * k, t + len * 0.6); G.gain.exponentialRampToValueAtTime(0.0001, t + len); for (const [n, fr] of F.entries()) { const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.frequency.value = fr * Math.pow(br, 0.55); b.Q.value = n ? 9 : 6; g.gain.value = n ? 0.42 : 0.8; o.connect(b).connect(g).connect(G); } G.connect(out); o.start(t); o.stop(t + len + 0.02); t += len * 0.92; }
    return t - t0;
  }
  // звук из точки: громкость по расстоянию, сторона по камере
  at(pos, fn) { const c = this.ctx; if (!c || !this.cam) return; const m = this.cam.matrixWorld.elements, dx = pos.x - m[12], dy = pos.y - m[13], dz = pos.z - m[14], d = Math.hypot(dx, dy, dz) + 0.01, g = c.createGain(), p = c.createStereoPanner(), f = c.createBiquadFilter(); g.gain.value = 1.15 / (1 + (d / 26) ** 1.5); if (g.gain.value < 0.02) return; p.pan.value = Math.max(-0.9, Math.min(0.9, (dx * m[0] + dy * m[1] + dz * m[2]) / d)); f.type = 'lowpass'; f.frequency.value = Math.max(600, 16000 / (1 + d / 40)); f.connect(p).connect(g).connect(this.b_fx); const o = this.dst; this.dst = f; try { fn(); } finally { this.dst = o; } }
  noise(f0, f1, len, g, type = 'bandpass', q = 0.8) { const c = this.ctx; if (!c) return; const s = c.createBufferSource(); s.buffer = this.nb; const F = c.createBiquadFilter(), G = c.createGain(), t = c.currentTime; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + len); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + 0.02); G.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(F).connect(G).connect(this.dst || this.b_fx); s.start(t, Math.random() * 1.5, len + 0.05); }
  tone(f, len, g, type = 'triangle', at = 0, f2) { const c = this.ctx; if (!c) return; const o = c.createOscillator(), G = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(G).connect(this.dst || this.b_fx); o.start(t); o.stop(t + len); }
  // соревнование: сирена, горн финиша и трибуны (шум толпы волной плюс свистки)
  siren(long = false) { for (const [f, at, len] of long ? [[392, 0, 0.3], [523, 0.32, 0.3], [659, 0.64, 0.9]] : [[311, 0, 1.1]]) for (const k of [1, 1.005, 2]) this.tone(f * k, len, k === 2 ? 0.05 : 0.13, 'sawtooth', at); }
  crowdCheer(k = 1) {
    const c = this.ctx; if (!c || !this.nb) return; const t = c.currentTime; if (t < (this.cheerT || 0)) return; this.cheerT = t + 1.6; this.cheers = (this.cheers || 0) + 1;
    for (const [f, q, g] of [[750, 0.7, 0.34], [1500, 1.1, 0.2], [2900, 2, 0.08]]) { const s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = this.nb; s.loop = true; F.type = 'bandpass'; F.Q.value = q; F.frequency.setValueAtTime(f * 0.8, t); F.frequency.linearRampToValueAtTime(f * 1.15, t + 0.6); G.gain.setValueAtTime(0.001, t); G.gain.linearRampToValueAtTime(g * k, t + 0.35); G.gain.exponentialRampToValueAtTime(0.001, t + 2.2 + k * 0.6); s.connect(F).connect(G).connect(this.b_amb || this.out); s.start(t); s.stop(t + 3.2); }
    for (let i = 0; i < 2 + k * 2; i++) this.tone(1800 + Math.random() * 900, 0.18, 0.035, 'sine', 0.1 + Math.random() * 1.2, 2600 + Math.random() * 600);
  }
  star(n) { const k = [0, 2, 4, 7, 9][n % 5]; this.tone(880 * 2 ** (k / 12), 0.16, 0.13); this.tone(1760 * 2 ** (k / 12), 0.1, 0.05, 'sine', 0.04); }
  ring() { [0, 4, 7, 12].forEach((k, i) => this.tone(660 * 2 ** (k / 12), 0.35, 0.12, 'triangle', i * 0.06)); }
  jump(k) { this.noise(500, 2600, 0.35 + k * 0.2, 0.35 * k + 0.15); }
  whoosh() { this.noise(900, 2400, 0.3, 0.25); }
  splash(k) { this.noise(1900, 260, 0.5 + k * 0.4, 0.75 * k, 'lowpass', 0.5); this.tone(110, 0.2, 0.3 * k, 'sine', 0, 45); }
  thud() { this.tone(140, 0.25, 0.6, 'square', 0, 40); this.noise(1200, 200, 0.4, 0.6, 'lowpass'); }
  wipe() { this.noise(2600, 120, 1.7, 1, 'lowpass', 0.4); this.tone(330, 0.8, 0.18, 'sawtooth', 0, 60); }
  horn() { for (const at of [0, 0.55]) { this.tone(233, 0.42, 0.10, 'sawtooth', at); this.tone(311, 0.42, 0.07, 'sawtooth', at); } }
  gasp() { this.noise(700, 1900, 0.45, 0.4, 'bandpass', 1.5); this.splash(0.4); }
  thunder() { this.noise(400, 50, 2.6, 0.9, 'lowpass', 0.3); }
  flow() { [0, 3, 7, 10, 12, 15].forEach((k, i) => this.tone(330 * 2 ** (k / 12), 0.4, 0.13, 'sawtooth', i * 0.045)); this.noise(300, 5000, 0.7, 0.3); }
  cheer() { [0, 4, 7].forEach((k) => this.tone(523 * 2 ** (k / 12), 0.5, 0.08, 'triangle', 0.05)); }
  // 164 удара в минуту, ля минор: гитара шестнадцатыми, бас, барабаны
  // гонка: прямая бочка, бас восьмыми, гитара. Вызов: тяжёлые барабаны, хор, малая секунда. Девятый вал: то же, но медленнее и шире
  hunt(M) {
    const c = this.ctx, S = 60 / M.bpm / 4, H = this.heat; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.16) {
      const i = this.step % 16, bar = (this.step / 16 | 0) % 16, t = this.next, root = M.roots[bar], major = root === 43 || root === 41 || root === 48 || root === 36 || root === 34 || root === 31 || root === 29, sc = major && !M.half ? [0, 7, 12, 16, 19] : M.sc, fill = bar % 4 === 3 && i >= 12;
      if (M.half) {
        if ([0, 3, 6, 10].includes(i) || fill) this.drum(t, i ? 105 : 130, i ? 52 : 36, i ? 0.2 : 0.34, i ? 0.62 : 0.95); if (i === 8) { this.snare(t, 0.5); this.nz(t, 900, 0.4, 0.16, 'bandpass'); } if (H > 0.45 && i % 2 === 0) this.hat(t, i % 4 ? 0.05 : 0.08);
        if (i === 0) { for (const [k, d] of [[0, 1], [7, 1.004], [12, 0.996], [bar % 4 === 3 ? 13 : 15, 1.002]]) this.pad(t, hz(root + 12 + k) * d, S * 16, 0.05 + 0.03 * H); if (bar % 8 === 0) this.nz(t, 5200, 1.6, 0.16, 'highpass'); }
        if (i % 2 === 0) this.pluck(t, hz(root - (i % 8 === 6 ? 0 : 0) + (i === 14 ? 1 : 0)), 0.16, 0.34, 300 + 500 * H, false); if (H > 0.3 || bar % 8 > 3) this.pluck(t, hz(root + 24 + sc[M.arp[(i >> 1) % 8]] + (i % 2 ? 12 : 0)), 0.08, 0.05 + 0.07 * H, 2300 + 1500 * H, true);
      } else {
        if (i % 4 === 0) this.drum(t, 160, 46, 0.12, 0.8); if (i === 4 || i === 12 || fill && i % 2) this.snare(t, 0.34); if (H > 0.5 || i % 2 === 0) this.hat(t, i % 4 === 2 ? 0.12 : 0.045); if (bar % 8 === 0 && i === 0) this.nz(t, 5600, 1.3, 0.17, 'highpass');
        if (i % 2 === 0) this.pluck(t, hz(root - 12 + (i % 8 === 6 ? 12 : i === 10 ? 7 : 0)), 0.12, 0.36, 380 + 420 * H, false); const n = M.arp[(i >> 1) % 8]; if (bar % 8 !== 7 || i < 10) this.pluck(t, hz(root + 12 + sc[n]), i % 2 ? 0.06 : 0.1, (i % 2 ? 0.07 : 0.13) * (0.7 + 0.5 * H), 2300 + 1600 * H, true);
        if (H > 0.6 && i % 4 === 2) [0, 7, 12].forEach((k) => this.pluck(t, hz(root + 24 + k), 0.08, 0.05, 4200, true)); if (H > 0.8 && i === 0) [0, 7].forEach((k) => this.pad(t, hz(root + 24 + k), S * 15, 0.045));
      } this.next += S; this.step++;
    }
  }
  pad(t, f, len, g) { const c = this.ctx, F = c.createBiquadFilter(), G = c.createGain(); F.type = 'lowpass'; F.frequency.setValueAtTime(420, t); F.frequency.linearRampToValueAtTime(1100, t + len * 0.5); F.frequency.linearRampToValueAtTime(500, t + len); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + 0.12); G.gain.setValueAtTime(g, t + len * 0.8); G.gain.linearRampToValueAtTime(0.0001, t + len + 0.15); F.connect(G).connect(this.mus); G.connect(this.send); for (const d of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(F); o.start(t); o.stop(t + len + 0.2); } }
  // гавайский стиль: укулеле «островным» боем, поющая гавайская гитара, мягкий бас и шейкер. В схватке быстрее и с барабаном
  seq() {
    const c = this.ctx; if (c.state !== 'running') return; if (MOOD[this.mood]) { this.anthem(); return; } const hot = !!MOOD[this.mood], menu = this.mood === 'menu', S = 60 / (hot ? 122 : 98) / 4; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    const CH = { C: [67, 60, 64, 72], A7: [67, 61, 64, 69], D7: [69, 62, 66, 72], G7: [67, 62, 65, 71], F: [69, 60, 65, 69] }, ROOT = { C: 48, A7: 45, D7: 50, G7: 43, F: 41 }, FORM = ['C', 'C', 'A7', 'A7', 'D7', 'D7', 'G7', 'G7', 'C', 'A7', 'D7', 'G7', 'F', 'F', 'C', 'G7'];
    // мелодия: [доля из 16, нота, длина в долях]; две фразы по четыре такта отвечают друг другу
    const TUNE = [[[0, 76, 6], [6, 79, 2], [8, 81, 8]], [[0, 79, 4], [4, 76, 4], [8, 72, 6]], [[0, 73, 6], [6, 76, 2], [8, 79, 8]], [[0, 81, 4], [4, 79, 4], [8, 76, 8]], [[0, 78, 6], [6, 81, 2], [8, 84, 8]], [[0, 83, 4], [4, 81, 4], [8, 78, 6]], [[0, 77, 4], [4, 79, 4], [8, 83, 4], [12, 81, 4]], [[0, 79, 12]]];
    while (this.next < c.currentTime + 0.16) {
      const i = this.step % 16, bar = (this.step / 16 | 0) % 16, t = this.next + (i % 2 ? S * 0.22 : 0), ch = FORM[bar], sect = (this.step / 256 | 0) % 2;
      const st = { 0: [1, 0.13], 4: [1, 0.11], 6: [-1, 0.075], 10: [-1, 0.075], 12: [1, 0.1], 14: [-1, 0.07] }[i]; if (st) CH[ch].forEach((n, k) => this.uke(t + (st[0] > 0 ? k : 3 - k) * 0.014, hz(n), st[1]));
      if (i === 0 || i === 8) this.drum(t, hz(ROOT[ch] + (i ? 7 : 0) - 12) * 1.02, hz(ROOT[ch] + (i ? 7 : 0) - 12), 0.42, hot ? 0.5 : 0.34);
      if (i % 2 === 0) this.nz(t, 6200, 0.05, i % 4 ? 0.035 : 0.018, 'highpass'); if (i === 4 || i === 12) this.nz(t, 2400, 0.06, hot ? 0.12 : 0.05, 'bandpass'); if (hot && (i % 4 === 0 || i === 7 || i === 15)) this.drum(t, i % 8 ? 190 : 140, 70, 0.14, 0.4);
      if (!menu || sect) for (const [b, n, l] of TUNE[bar % 8]) if (b === i) this.steel(t, hz(n - (sect && bar > 7 ? 12 : 0)), l * S, hot ? 0.085 : 0.1);
      this.next += S; this.step++;
    }
  }
  // гонка: сёрф-рок. Бочка на каждую долю, бас восьмыми, гитара тремоло ведёт тему, каждые восемь тактов взлёт
  anthem() {
    const c = this.ctx, M = MOOD[this.mood], S = 60 / (this.mood === 'last' ? 140 : 156) / 4; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    const ROOT = [40, 40, 36, 36, 43, 43, 38, 38], TRI = [[0, 3, 7], [0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
    const TUNE = [[[0, 64, 4], [4, 67, 2], [6, 71, 6], [12, 69, 4]], [[0, 71, 8], [8, 67, 4], [12, 64, 4]], [[0, 72, 4], [4, 76, 6], [10, 74, 2], [12, 72, 4]], [[0, 74, 6], [6, 72, 2], [8, 71, 8]], [[0, 74, 4], [4, 79, 6], [10, 78, 2], [12, 76, 4]], [[0, 74, 8], [8, 71, 8]], [[0, 78, 4], [4, 81, 4], [8, 78, 4], [12, 74, 4]], [[0, 76, 6], [6, 78, 2], [8, 79, 4], [12, 83, 4]]];
    while (this.next < c.currentTime + 0.16) {
      const i = this.step % 16, bar = (this.step / 16 | 0) % 8, part = (this.step / 128 | 0) % 2, t = this.next, r = ROOT[bar];
      if (i % 4 === 0) this.drum(t, 160, 44, 0.16, 0.85); if (i === 4 || i === 12) { this.snare(t, 0.34); this.nz(t, 1100, 0.09, 0.3, 'bandpass'); } this.hat(t, i % 2 ? 0.035 : i % 4 ? 0.1 : 0.06);
      if (bar === 7 && i > 7) this.drum(t, 220 - i * 6, 80, 0.1, 0.55); if (bar === 0 && i === 0) this.nz(t, 5200, 0.9, 0.16, 'highpass');
      if (i % 2 === 0) this.pluck(t, hz(r + (i === 14 ? 7 : 0)), 0.17, 0.4, 620, false);
      if (i === 0 || i === 6 || i === 10) TRI[bar].forEach((k) => this.pluck(t, hz(r + 24 + k), 0.16, 0.085, 2600, false));
      for (const [b, n, l] of TUNE[bar]) if (i >= b && i < b + l) { const f = hz(n + (part ? 12 : 0)); this.pluck(t, f, 0.11, 0.13, 3400, true); this.pluck(t + S / 2, f, 0.09, 0.09, 3400, true); if (i === b) this.pluck(t, hz(n - 12), l * S, 0.1, 1800, true); }
      this.next += S; this.step++;
    }
  }
  uke(t, f, g) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), F = c.createBiquadFilter(), G = c.createGain(), H = c.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.005; H.gain.value = 0.35; F.type = 'lowpass'; F.frequency.setValueAtTime(3600, t); F.frequency.exponentialRampToValueAtTime(900, t + 0.3); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g, t + 0.006); G.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(F); o2.connect(H).connect(F); F.connect(G).connect(this.mus); o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.6); }
  // гавайская гитара: нота подъезжает снизу и покачивается
  steel(t, f, len, g) { const c = this.ctx, o = c.createOscillator(), v = c.createOscillator(), d = c.createGain(), G = c.createGain(), F = c.createBiquadFilter(); o.type = 'sawtooth'; F.type = 'lowpass'; F.frequency.value = f * 2.4; F.Q.value = 0.6; o.frequency.setValueAtTime(f * 0.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.14); v.frequency.value = 5.4; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * 0.012, t + 0.4); v.connect(d).connect(o.frequency); G.gain.setValueAtTime(0.0001, t); G.gain.exponentialRampToValueAtTime(g * 0.6, t + 0.09); G.gain.setTargetAtTime(0.0001, t + len * 0.75, 0.22); o.connect(F).connect(G).connect(this.mus); o.start(t); v.start(t); o.stop(t + len + 0.9); v.stop(t + len + 0.9); }
  pluck(t, f, len, g, cut, wet) { const c = this.ctx, o = c.createOscillator(), F = c.createBiquadFilter(), G = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; F.type = 'lowpass'; F.Q.value = 2; F.frequency.setValueAtTime(cut * 1.6, t); F.frequency.exponentialRampToValueAtTime(cut * 0.35, t + len + 0.06); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.001, t + len + 0.08); o.connect(F).connect(G).connect(this.mus); if (wet) G.connect(this.send); o.start(t); o.stop(t + len + 0.1); }
  drum(t, a, b, len, g) { const c = this.ctx, o = c.createOscillator(), G = c.createGain(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.001, t + len + 0.05); o.connect(G).connect(this.mus); o.start(t); o.stop(t + len + 0.06); }
  nz(t, f, len, g, type) { const c = this.ctx, s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = this.nb; F.type = type; F.frequency.value = f; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(F).connect(G).connect(this.mus); s.start(t, Math.random() * 2, len + 0.02); }
  snare(t, g) { this.nz(t, 1500, 0.14, g * 1.6, 'highpass'); this.drum(t, 230, 150, 0.06, g); }
  hat(t, g) { this.nz(t, 7500, 0.04, g * 2, 'highpass'); }
}
