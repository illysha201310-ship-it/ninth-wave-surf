// Живая погода гонки (Weather). Небо идёт своим ходом, но силы гонщиков его толкают: пар собирается в дождь, комета греет воду, гроза приходит на зов.
// Наоборот погода меняет силы: aff(стихия) от 0.75 до 1.35. Это же объект среды для поля воды (rain, heat, wind) и воздуха (wind, dir).
import { frame, newFrame } from './wave.js';
import { vOf, fOf } from './ride.js';
import { WEATHER } from './env.js';
import { CZ } from './arena.js';
import { Sky } from './sky.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, F9 = newFrame();
const NEXT = { clear: 'clouds', clouds: 'storm', storm: 'swell', swell: 'storm', fog: 'clear' };
export const SAY = { clear: 'Прояснилось', clouds: 'Набежали облака', swell: 'Пошла большая вода', storm: 'Гроза', fog: 'Туман', night: 'Стемнело', day: 'Рассвело' };
export class Weather {
  constructor(race) { this.race = race; this.g = race.g; this.rain = 0; this.heat = 0; this.wind = 0.5; this.dir = 1; this.sun = 1; this.night = 0; this.swell = 0; this.steam = 0; this.k = { fire: 1, water: 1, bolt: 1, earth: 1 }; this.nat = { ix: 0, name: 'Гроза', el: 'bolt', me: false, d: { wits: 0.5 }, get pos() { return race.g.r.pos; } }; }
  get env() { return this.g.scn.env; }
  begin(ev, sky, rnd) {
    const e = this.env, s = { h: 10, span: 2, from: 'clear', to: 'clear', ...sky, ...(ev.sky || {}) }; if (ev.kind !== 'lesson' && !ev.sky) { s.from = 'swell'; s.to = rnd() < 0.35 ? 'storm' : 'swell'; } this.plan = s; this.heat = this.swell = this.steam = 0; this.hT = 0; this.back = 0; this.gust = 0; this.gT = 9 + 6 * rnd(); this.zT = 4; this.dir = rnd() < 0.7 ? 1 : -1; this.told = {}; this.big = {};
    if (ev.kind !== 'lesson' && !ev.sky && s.to !== 'storm' && rnd() < 0.4) s.to = NEXT[s.to]; this.at = 0.22 + 0.25 * rnd(); this.turned = s.from === s.to; const S0 = this.g.spot || {}; this.isle = !!S0.isle; e.live = null; if (this.isle) { s.from = s.to = e.kind; this.turned = true; } else { e.setTime(s.h); e.set(s.from, true); e.next = 1e9; e.speed = s.span / 80; } e.frozen = false; e.step(0); e.live = { C: Object.fromEntries(Object.entries(e.C).map(([k, v]) => [k, v.clone()])), light: e.light, amb: e.amb, night: e.night, y: e.sunW.y, fog: e.cur.fog, tod: e.tod, chop: e.cur.chop }; e.fresh(); this.read(0); this.last = { ...this.k };
    // в обычной гонке погодой правит живое небо; урок и события со своим небом не трогаем
    this.show = ev.kind !== 'lesson' && !ev.sky; if (this.show) { (this.air ||= new Sky(this.g)).begin(ev); this.turned = true; }
  }
  end() { this.air?.end(); const e = this.env; if (e.live) { e.live = null; e.speed = 24 / 780; e.next = 140; } }
  // сила стихии сейчас
  aff(el) { return this.k[el] || 1; }
  // силы толкают погоду
  push(kind, a) { if (kind === 'steam') this.steam += a; else if (kind === 'heat') this.hT = clamp(this.hT + a, -1, 1); else if (kind === 'cold') this.hT = clamp(this.hT - a, -1, 1); else if (kind === 'swell') this.swell = clamp(this.swell + a, 0, 1); else if (kind === 'storm') { this.back = Math.max(this.back, a); this.go('storm', 3); } }
  go(kind, fast) { const e = this.env; if (e.kind === kind) return; e.set(kind); this.fast = fast || 1; this.g.ui.toast(SAY[kind] || ''); if (kind === 'storm') this.g.audio.thunder(); this.race.emit('weather', { kind }); }
  read(dt) {
    const e = this.env, c = e.cur; this.rain = clamp(c.rain, 0, 1); this.night = e.night; this.sun = clamp(e.sunW.y * 1.5, 0, 1) * (1 - e.night) * (1 - 0.85 * c.gray); this.gust = Math.max(0, this.gust - dt); this.wind = damp(this.wind, clamp(c.wind + (this.gust > 0 ? 0.9 : 0), 0, this.isle ? 0.6 : 2), 2, Math.max(dt, 0)); const h = this.heat;
    const k = { fire: 1 + 0.24 * this.sun + 0.16 * h - 0.3 * this.rain - 0.05 * this.night, water: 1 + 0.18 * this.rain + 0.14 * this.swell + 0.1 * this.night - 0.12 * this.sun - 0.12 * Math.max(0, h) + 0.1 * Math.max(0, -h), bolt: 1 + 0.36 * this.rain - 0.12 * this.sun + 0.08 * c.gray + 0.06 * Math.min(1, this.wind), earth: 1.04 + 0.1 * this.sun - 0.12 * this.swell - 0.1 * this.rain + 0.08 * Math.max(0, -h) }; for (const n in k) this.k[n] = clamp(k[n], 0.75, 1.35);
  }
  step(dt) {
    const R = this.race, g = this.g, e = this.env; if (!e.live) return; if (this.fast > 1) { const W = WEATHER[e.kind], q = 1 - Math.exp(-dt / 2.4); for (const n of ['cov', 'fog', 'chop', 'gray', 'rain', 'wind']) e.cur[n] += (W[n] - e.cur[n]) * q; }
    this.heat = damp(this.heat, this.hT + 0.25 * (this.sun - 0.5) - 0.2 * this.night, 0.6, dt); this.hT *= 1 - 0.035 * dt; this.swell = Math.max(0, this.swell - dt * 0.035); this.steam = Math.max(0, this.steam - dt * 0.012); R.shape.amp = 1 + 0.13 * this.swell;
    if (this.show) { this.air.step(dt, this, e); R.shape.amp *= this.air.amp; }
    const p = clamp(g.r.pos.x / R.goal, 0, 1); if (!this.turned && p > this.at && R.go) { this.turned = true; this.go(this.plan.to); }
    if (this.back > 0 && (this.back -= dt) <= 0) this.go(this.turned ? (this.plan.to === 'storm' ? 'storm' : this.plan.to) : this.plan.from);
    if (this.steam > 1) { this.steam = 0.2; this.back = Math.max(this.back, 14); g.trick('Пар собрался в дождь', 300, { note: 'погода' }); this.go('storm', 2); }
    this.read(dt); if (!R.go || R.over) return; const me = R.me;
    for (const q of R.all) if (q.r && !q.out && !q.done && !(q.me ? g.r.state !== 'water' : q.air)) q.V += (this.gust > 0 ? 1.6 : 0.25) * this.wind * this.dir * dt; // ветер в спину или в лицо
    if ((this.gT -= dt) < 0) { this.gT = 13 + 9 * R0(); if (this.wind > 0.7) { this.gust = 2.6; if (R0() < 0.35) this.dir *= -1; g.audio.noise(300, 2600, 2.4, 0.4, 'bandpass', 1.2); R.emit('gust', { dir: this.dir }); if (!this.told.gust) { this.told.gust = 1; g.ui.toast(this.dir > 0 ? 'Порыв в спину: лети' : 'Порыв в лицо: прижмись к воде'); } } }
    if (this.gust > 0) for (let i = 0; i < dt * 70; i++) g.scn.spray(g.r.pos.x + (this.dir > 0 ? -6 : 34) + R0() * 14, g.r.pos.y + R0() * 7 - 1, g.r.pos.z + (R0() - 0.5) * 34, (g.r.V || 20) + 26 * this.dir, 0.4, CZ, 0.05, 0.6, null, 0.55, 0, 0);
    // настоящая гроза бьёт сама: в самое высокое место рядом с кем-нибудь
    if (this.rain > 0.55 && !this.isle) { this.zT -= dt; if (this.zT < 0) { this.zT = 5.5 + 5 * R0(); const L = R.all.filter((q) => !q.out && !q.done && q.w && Math.abs(q.x - g.r.pos.x) < 150), q = L[R0() * L.length | 0]; if (q) { const x = q.x + (q.vx ?? 20) * 1.1 + 10 + R0() * 22; R.el.strike(this.nat, q.w, x, clamp(fOf(q.r.v) + (R0() - 0.5) * 0.4, 0.1, 0.95), 1.05, 0.3, { R: 6, q: 1 }); } } }
    const el = me.pow && me.pow.el; if (el && Math.abs(this.k[el] - this.last[el]) > 0.13) { const up = this.k[el] > this.last[el]; this.last[el] = this.k[el]; R.emit('power', { up, k: this.k[el] }); g.ui.toast(up ? 'Погода на твоей стороне: силы больше' : 'Погода против твоей стихии'); }
    const n = this.night > 0.5 ? 'night' : 'day'; if (this.big.n && this.big.n !== n) { g.ui.toast(SAY[n]); R.emit('sky', { n }); } this.big.n = n;
  }
}
void frame; void vOf; void F9;
