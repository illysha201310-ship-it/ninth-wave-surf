// Камни на волне: стоят, вырастают, летят, раскаляются, мёрзнут, уходят под воду, ловят молнию.
// Запись o = { x, f, r размер, T срок, own, hot 0..1, chg секунд заряда, slick во льду, sub 0..1 под водой, k 0..1 вырос }
import * as THREE from '../vendor/three.module.js';
import { VF, VL, frame, newFrame, bend } from './wave.js';
import { vOf } from './ride.js';
import { hAt, CZ } from './arena.js';
import { makeFang } from './trackside.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), R0 = Math.random, R1 = () => R0() * 2 - 1, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), HOT = V3(1.7, 0.6, 0.12), DUST = V3(0.55, 0.47, 0.38), ICEC = V3(0.75, 0.95, 1.1), ZAP = V3(0.6, 1, 2);
const FAT = 1.35; // полуширина клыка у воды при масштабе 1
export class Stones {
  constructor(race) { this.race = race; this.g = race.g; this.F = newFrame(); this.fly = []; }
  pool() { if (this.P) return this.P; let k = 0; this.P = Array.from({ length: 18 }, () => { const m = makeFang(k++, true); m.visible = false; this.g.scene.add(m); return m; }); this.B = Array.from({ length: 3 }, () => { const m = makeFang(k++, true); m.visible = false; this.g.scene.add(m); return { m, on: false }; }); return this.P; }
  all() { this.pool(); return [...this.P, ...this.B.map((b) => b.m)]; }
  reset() { this.fly = []; for (const b of this.B || []) { b.on = false; b.m.visible = false; } }
  raise(w, x, f, r, o = {}) { const q = { x, f: clamp(f, 0.04, 0.92), r, k: 0, t: 0, T: 8, hot: 0, chg: 0, sub: 0, ...o }; w.obs.push(q); const P = frame(w, x, vOf(q.f), this.F).P.clone(), g = this.g; g.audio.at(P, () => { g.audio.noise(140, 40, 0.9, 0.9, 'lowpass'); g.audio.thud(); }); for (let i = 0; i < 26; i++) g.scn.spray(P.x + R1() * 2, P.y, P.z + R1() * 2, R1() * 5, 4 + R0() * 8, CZ + R1() * 5, 0.2 + R0() * 0.4, 1, i % 4 ? null : DUST, 0.8, 12, 0.3); return q; }
  remove(w, o, how) { if (o.gone) return; o.gone = true; w.obs = w.obs.filter((q) => q !== o); if (how) this.shards(w, o, how); }
  shards(w, o, how) { const g = this.g, P = frame(w, o.x, vOf(o.f), this.F).P, c = how === 'hot' ? HOT : how === 'ice' ? ICEC : DUST; for (let i = 0; i < 70; i++) g.scn.spray(P.x + R1() * 1.5, P.y + 1 + R0() * 2, P.z + R1() * 1.5, 8 + R1() * 12, 3 + R0() * 11, CZ + R1() * 11, 0.12 + R0() * 0.34, 1.1, i % 3 ? c : null, 1, 14, 0); g.audio.at(P, () => { g.audio.thud(); g.audio.noise(900, 120, 0.7, 0.9, 'lowpass'); }); }
  // касание в метрах по тому камню, который нарисован: доска должна дойти до самого камня
  touch(w, o, P, x) {
    if (Math.abs(o.x - x) > 9 || (!o.ice && this.g.t - (o.seen ?? -9) > 0.2)) return false; const C = frame(w, o.x, vOf(o.f), this.F2 ||= newFrame()).P, s = this.size(o), rad = (o.ice ? 1.5 * o.r : s * FAT) + 0.45;
    return Math.hypot(P.x - C.x, P.z - C.z) < rad && Math.abs(P.y - C.y) < rad + 1.6;
  }
  size(o) { return (1.1 + 0.35 * Math.abs(Math.sin(o.x))) * o.r * (o.big ? 2.2 : 1); }
  near(w, x, R, ok) { let b = null; for (const o of w.obs) if (!o.ice && !o.gone && Math.abs(o.x - x) < R && (!ok || ok(o)) && (!b || Math.abs(o.x - x) < Math.abs(b.x - x))) b = o; return b; }
  // скала летит дугой в точку волны
  toss(from, w, x, v, T, o, land) { this.pool(); const b = this.B.find((q) => !q.on); if (!b) { land(null); return; } b.on = true; b.m.visible = true; const zc = this.race.zc, F = frame(w, x, v, this.F), y1 = F.P.y, g = 20; this.fly.push({ b, t: 0, T, x0: from.x, y0: from.y, z0: from.z - zc, x1: x, z1: F.P.z - zc, b0: bend(w, x), g, vy: (y1 - from.y + g * T * T / 2) / T, w, v, o, land, s: 0.75 * o.r }); }
  step(dt) {
    const R = this.race, g = this.g, fd = R.field; for (const f of this.fly) { f.t += dt; const k = Math.min(1, f.t / f.T), m = f.b.m; m.position.set(f.x0 + (f.x1 - f.x0) * k, f.y0 + f.vy * f.t - f.g * f.t * f.t / 2, R.zc + f.z0 + (f.z1 - f.z0) * k); m.quaternion.setFromAxisAngle(V3(0.3, 0.4, 0.86).normalize(), -f.t * 9); m.scale.setScalar(f.s); this.glow(m, f.o.hot || 0, 0); if (R0() < dt * 70) g.scn.spray(m.position.x, m.position.y, m.position.z, R1() * 3, R1() * 3, CZ + R1() * 3, 0.1 + R0() * 0.3, 0.7, f.o.hot > 0.4 ? HOT : null, 0.9, 8, 0); if (k >= 1) { f.b.on = false; m.visible = false; f.done = true; f.land(f); } } if (this.fly.length) this.fly = this.fly.filter((f) => !f.done);
    for (const w of R.waves) for (let i = w.obs.length - 1; i >= 0; i--) { const o = w.obs[i]; if (o.ice) continue; if (o.k === undefined) { o.k = 1; o.t = 0; o.hot = 0; o.chg = 0; o.sub = 0; } if (Math.abs(o.x - g.r.pos.x) > 420) continue; o.t += dt; o.k = o.T && o.t > o.T - 0.5 ? Math.max(0, o.k - dt * 2.4) : Math.min(1, o.k + dt * 2.6); if (o.T && o.t > o.T) { this.remove(w, o); continue; }
      const c = fd.at(w, o.x, vOf(o.f)); o.cold = c.T < -0.3; o.slick = c.T < -0.42 && !(o.hot > 0.3); if (c.T > 0.45) o.hot = Math.min(1, o.hot + dt * 0.9); else o.hot = Math.max(0, o.hot - dt * (o.cold ? 0.5 : 0.07)); o.chg = Math.max(0, o.chg - dt); const i9 = w.pr ? clamp((o.x - w.pr.x0) / 8, 0, w.pr.n - 1) | 0 : 0; o.sub = w.pr ? clamp((hAt(w, o.x) / Math.max(0.2, w.pr.h1[i9]) / Math.max(1, R.shape.amp || 1) - 1.12) * 5, 0, 1) : 0; /* шторм камни не топит: топит только поднятый вал */
      if (o.hot > 0.35 && R0() < dt * 9 * o.hot) { const P = frame(w, o.x, vOf(o.f), this.F).P; g.scn.spray(P.x + R1(), P.y + 1.5 + R0() * 2, P.z + R1(), 0, 2, CZ, 0.7 + R0(), 1.4, null, 0.25, -0.6, 1.4); } if (o.chg > 0) { if (R0() < dt * 7) { const P = frame(w, o.x, vOf(o.f), this.F).P.clone(), a = R0() * 6.28; P.y += 3; const E = P.clone().add(V3(Math.cos(a) * 6, -2, Math.sin(a) * 4)); R.el.bolt(() => P, () => E, 0.14, 0.7); } fd.paint(w, o.x, vOf(o.f), 9, 0.2, 'Q', 0.5, o.zap || 0, 1); } }
  }
  glow(m, hot, chg) { const M = m.userData.mt; if (!M) return; M.emissive.setRGB(1.5 * hot * hot + 0.15 * chg, 0.34 * hot * hot + 0.3 * chg, 0.03 * hot + 0.9 * chg); M.emissiveIntensity = 1; }
  draw(x, dt) {
    const g = this.g, R = this.race, P = this.pool(), F = this.F, L = this.L ||= []; let n = 0; L.length = 0; for (const w of R.waves) for (const o of w.obs) if (!o.ice && o.x > x - 60 && o.x < x + 480) L.push([o, w]); L.sort((a, b) => a[0].x - b[0].x);
    for (const [o, w] of L) { if (n >= P.length) break; const m = P[n++]; frame(w, o.x, vOf(o.f), F); m.visible = F.c.E > 0.16 && (o.k ?? 1) > 0.02; if (!m.visible) continue; o.seen = g.t; const s = this.size(o), k = o.k ?? 1, e = k * (2 - k); m.position.copy(F.P).addScaledVector(F.N, 0.1 - (1 - e) * 4 * s - (o.sub || 0) * 3.4 * s); Q.setFromUnitVectors(UP, V9.copy(F.N).lerp(UP, 0.35).normalize()); m.quaternion.copy(Q).multiply(Q2.setFromAxisAngle(UP, o.x % 6.28)); m.scale.set(s, s * 1.15, s); this.glow(m, o.hot || 0, o.chg > 0 ? 0.5 + 0.5 * R0() : 0);
      if (R0() < dt * 26 && !(o.sub > 0.6)) g.scn.spray(m.position.x - 1.5, m.position.y + 0.5, m.position.z + R1(), 2, 2 + R0() * 4, CZ + R0() * 3, 0.25 + R0() * 0.4, 0.8); } for (; n < P.length; n++) P[n].visible = false;
  }
}
const V9 = V3(); void VF; void VL;
