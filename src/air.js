// Воздушные потоки (AirCurrents). Воздух держит того, кто оторвался от воды: над гребнем с ветром, над паром, над горячей водой, в смерче.
// Это тот же воздух для всех. Держишь Q в потоке: паришь и сам выбираешь, на какой вал сесть.
import * as THREE from '../vendor/three.module.js';
import { bend, VF, VL, col, inBand } from './wave.js';
import { waveOf, CZ } from './arena.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, PI = Math.PI, TAU = PI * 2, MIST = new THREE.Vector3(1.1, 1.1, 1.08);
export class Air {
  constructor(race) { this.race = race; this.g = race.g; this.o = { up: 0, ax: 0, by: '' }; this.reset(); }
  reset() { this.lift = 0; this.gt = 0; this.on = false; this.told = 0; this.snd = 0; }
  // что делает воздух в точке: up и ax в м/с²
  at(x, y, z, o = this.o) {
    const R = this.race; o.up = o.ax = 0; o.by = ''; let best = 0; const put = (u, by) => { o.up += u; if (u > best) { best = u; o.by = by; } };
    for (const w of R.waves) {
      const c = col(w, x, this.c9 ||= {}), d = z - (w.Z + c.b); if (d < -40 || d > 40) continue; const hi = 1 - clamp((y - c.H - 7) / 14, 0, 1); if (hi <= 0) continue;
      const L = waveOf(w, x); if (L && L.K.wind) { const k = clamp((x - L.a) / 25, 0, 1) * clamp((L.b - x) / 25, 0, 1); put(8 * k * hi * Math.exp(-((d / 13) ** 2)), 'wind'); o.ax += 3 * k * hi; }
      const v = d <= 0 ? clamp(VL - d / Math.max(20, c.Eb) * (1 - VL), VL, 1) : clamp(VL - d / Math.max(8, c.W || 20) * (VL - VF), 0, VL), f = R.field.at(w, x, v, this.f9 ||= {}); if (f.S > 0.12) put(16 * Math.min(0.8, f.S) * hi, 'steam'); if (f.T > 0.4) put(6 * (f.T - 0.3) * hi, 'heat');
    }
    for (const q of R.el.ents) if (q.vortex) { const d = Math.hypot(q.x - x, (z - q.w.Z - bend(q.w, x)) * 0.6); if (d < 9) put(18 * (1 - d / 9) * clamp(1 - (y - (q.y9 ?? (q.y9 = y))) / 14, 0, 1), 'whirl') /* воронка тянет, только пока вода под ней: выше 14 м сил нет */; }
    { const u = R.life.lift(x, y, z); if (u) put(u, 'spout'); }
    o.ax += (R.wx.wind - 0.5) * 2 * (R.wx.dir || 1); return o;
  }
  step(dt, inp) {
    const g = this.g, r = g.r, a = r.air, R = this.race; this.draw(dt); if (r.state !== 'air' || !a || a.onRail) { this.lift = damp(this.lift, 0, 6, dt); this.on = false; this.gt = 0; return; }
    if (a.glide) this.under(r, a); const c = this.at(r.pos.x, r.pos.y, r.pos.z); this.lift = damp(this.lift, c.up, 9, dt); const free = R.me.fx.glide > 0, can = this.lift > 2.2 || free;
    r.vel.y = Math.min(r.vel.y + this.lift * dt, Math.max(r.vel.y, 10)); r.vel.x += c.ax * dt;
    if (can && !this.told && a.t > 0.2) { this.told = 1; g.ui.toast({ wind: 'Ветер на кромке', steam: 'Пар держит', heat: 'Жар держит', whirl: 'Смерч поднимает', spout: 'Фонтан кита держит' }[c.by || 'wind'] + '. Держи Q: паришь, A и D выбирают вал'); }
    const hold = inp.hop && can && a.t > 0.15 && this.gt < (free ? 3 : 1.9); if (hold && !this.on) { this.on = true; if (this.lift > 2.2) R.emit('glide', { who: R.me, by: c.by }); g.audio.whoosh(); g.endLive && g.endLive(); } if (!hold) { if (this.on) { this.on = false; g.trick('Парение', 120 + 160 * this.gt, { quiet: this.gt < 0.6 }); } return; }
    this.gt += dt; const s = clamp(inp.steer, -1, 1); a.glide = 1; this.under(r, a); a.hop = null; a.aim = null; r.vel.y = Math.max(r.vel.y, -2.4); r.vel.z = damp(r.vel.z, -s * 17, 4, dt); r.vel.x = Math.max(r.vel.x, g.base * 0.95);
    const ts = Math.round(a.spin / PI) * PI, tf = Math.round(a.flip / TAU) * TAU; a.sv = (ts - a.spin) * 7; a.fv = (tf - a.flip) * 7; g.addFlow(dt * 0.03); if (R0() < dt * 50) g.scn.spray(r.pos.x - 1, r.pos.y - 0.3, r.pos.z + (R0() - 0.5) * 3, r.vel.x * 0.4, 2, CZ, 0.05, 0.6, null, 0.6, 0, 0);
  }
  // над каким валом летим: на него и сядем
  under(r, a) { const g = this.g; for (const w of this.race.waves) { const zl = inBand(w, r.pos.x, r.pos.z); if (zl === null) continue; if (g.w !== w) { g.w = w; g.base = w.speed; w.curl = Math.min(w.curl, r.x - 40); this.race.nav.moved('перелетел'); } a.back = zl < 0; return; } }
  // ветер видно: он срывает воду с кромки и несёт её вверх столбами, под которыми и стоит прыгать
  draw(dt) {
    const g = this.g, R = this.race, x0 = g.r.pos.x; for (const w of R.waves) for (const L of w.list || []) { if (!L.K.wind || L.b < x0 - 10 || L.a > x0 + 170) continue; const n = 9, sp = (L.b - L.a) / n; for (let i = 0; i < n; i++) { const X = L.a + (i + 0.5 + 0.3 * Math.sin(i * 7.3 + w.lane * 3)) * sp; if (X < x0 - 12 || X > x0 + 170) continue; const c = col(w, X, this.c8 ||= {}), Z = w.Z + c.b;
      for (let q = R0() < (dt * 34) % 1 ? 1 : 0; q > 0; q--) { const a = R0() * TAU, r = 1.2 + 2.2 * R0(), h = R0(); g.scn.spray(X + Math.cos(a) * r, c.H * 0.9 + h * 7, Z + 1 + Math.sin(a) * r - h * 3, 9 - Math.sin(a) * 7, 8 + 5 * R0(), CZ + Math.cos(a) * 7 - 3, 0.05 + 0.09 * R0(), 0.8, null, 0.75, -3, 0); } if (R0() < dt * 16) g.scn.spray(X + R0() * 4, c.H * 0.95 + R0() * 7, Z + 1, 9, 9, CZ - 3, 1.1 + 1.3 * R0(), 1.2, MIST, 0.24, -1, 1.1); } }
  }
}
