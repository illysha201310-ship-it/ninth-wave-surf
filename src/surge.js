// Обвал гребня: впереди на моём валу рушится кусок. Уйди вниз, перепрыгни или разбей приёмом.
import { frame, newFrame } from './wave.js';
import { fOf, vOf } from './ride.js';

const R0 = Math.random, LEN = 34, HIGH = 0.45, WARN = 2.2, LIVE = 2.6;
if (typeof window !== 'undefined') window.__vOf = vOf; // для проверки tools/play/surge.js
export class Surge {
  constructor(race) { this.R = race; this.g = race.g; this.F = newFrame(); this.reset(); }
  reset() { this.z = null; this.wait = 7; this.stat = { made: 0, under: 0, caught: 0, broken: 0 }; }
  point(x, v) { return frame(this.z.w, x, v, this.F).P; }
  step(dt) {
    const g = this.g, R = this.R, me = R.me, r = g.r;
    if (!R.go || R.over || R.les) return;
    const z = this.z;
    if (!z) {
      if ((this.wait -= dt) > 0 || !g.w || r.state !== 'water' || me.x > R.goal - 250) return;
      this.z = { w: g.w, x0: me.x + 30 + r.V * WARN, t: 0, passed: false }; this.stat.made++; g.ui.toast('Обвал впереди: уходи вниз или разбей!'); g.audio.noise(300, 900, WARN, 0.25, 'lowpass'); return;
    }
    z.t += dt; const live = z.t > WARN, n = live ? 620 : 140;
    for (let i = 0; i < n * dt; i++) { // предупреждение: пыль с гребня; обвал: белая вода по верхней половине стены
      const P = this.point(z.x0 + R0() * LEN, vOf(live ? HIGH + R0() * (1 - HIGH) : 0.9 + R0() * 0.1));
      g.scn.spray(P.x, P.y + 0.4, P.z, z.w.speed * 0.7 + R0() * 6 - 3, live ? R0() * 7 : 3 + R0() * 4, z.w.c + R0() * 6 - 3, live ? 0.8 + R0() * 1.4 : 0.35, live ? 0.95 : 0.7, undefined, 0.95, 9, 0.2);
    }
    if (live && !z.boom) { z.boom = true; g.shake = Math.max(g.shake, 0.6); g.audio.splash(1.2); g.audio.thud(); }
    const inside = r.x > z.x0 && r.x < z.x0 + LEN;
    if (inside && g.w === z.w && r.state === 'water') {
      if (!z.in) { z.in = true; z.high = false; }
      if (live && fOf(r.v) > HIGH && r.inv <= 0 && !z.high) { z.high = true; this.stat.caught++; r.inv = 1.5; me.fx.inv = 1.5; r.V *= 0.55; r.wob = 1; g.mult = Math.max(1, g.mult - 2); g.shake = 1; g.burst(r.pos, 60, 0.3, 8); g.ui.toast('Накрыло обвалом'); }
    }
    if (r.x > z.x0 + LEN && !z.passed) { z.passed = true; if (z.in && !z.high && live) { this.stat.under++; r.V += 4.5; g.score += 300 * g.mult; g.mult = Math.min(9, g.mult + 1); me.pow && (me.pow.e = Math.min(1, me.pow.e + 0.2)); g.ui.toast('Проскочил понизу: ход и сила'); g.audio.ring(); } }
    if (z.t > WARN + LIVE + 5 || r.x > z.x0 + LEN + 40) { this.z = null; this.wait = 7 + R0() * 6; }
  }
  // приём попал в обвал
  hit(p, rad) {
    const z = this.z; if (!z || !p) return false;
    for (let i = 0; i <= 4; i++) for (const f of [0.55, 0.8, 1]) if (this.point(z.x0 + LEN * i / 4, vOf(f)).distanceTo(p) < rad + 6) {
      const g = this.g, me = this.R.me; this.stat.broken++; for (let k = 0; k <= 6; k++) g.burst(this.point(z.x0 + LEN * k / 6, vOf(0.75)).clone(), 26, 0.3, 9);
      g.score += 400 * g.mult; me.pow && (me.pow.e = Math.min(1, me.pow.e + 0.15)); g.ui.toast('Обвал разбит!'); g.audio.splash(1.3); this.z = null; this.wait = 8 + R0() * 6; return true; }
    return false;
  }
}
