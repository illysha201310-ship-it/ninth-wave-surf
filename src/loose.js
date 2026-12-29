// Доска без всадника: твёрдое тело на воде. Плавает на четырёх точках, режет воду плашмя и ребром по-разному, лиш не отпускает далеко.
import * as THREE from '../vendor/three.module.js';
import { seaY, wx, wz } from './wave.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (x) => (x = clamp(x, 0, 1)) * x * (3 - 2 * x), G = 15, LEASH = 2.3;
const P = V(), F = V(), T = V(), L = V(), U = V(), N = V(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), PT = [V(), V(), V(), V()], TOP = [0, 0, 0, 0];
export class Loose {
  constructor(g) { this.g = g; this.p = V(); this.v = V(); this.w = V(); this.q = new THREE.Quaternion(); this.on = false; this.reef = 0; }
  // p, q: где была доска; v: скорость; hard: 0..1, сила рывка
  start(p, q, v, hard = 0.5, side = 1) { this.p.copy(p); this.q.copy(q); this.v.copy(v).multiplyScalar(0.35).clampLength(0, 9); this.v.y += 3 + 4 * hard; this.v.z += side * 1.5; this.w.set((2 + 5 * hard) * side, 1.5 * (Math.random() - 0.5) * 4, (3 + 4 * hard) * (Math.random() < 0.5 ? 1 : -1)); this.t = 0; this.reef = 0; this.on = true; }
  // удар о препятствие: n нормаль от него, e упругость
  bounce(n, e = 0.4) { const vn = this.v.dot(n); if (vn >= 0) return 0; this.v.addScaledVector(n, -(1 + e) * vn); T.crossVectors(U.set(1, 0, 0).applyQuaternion(this.q), n).multiplyScalar(-vn * 0.6); this.w.add(T); return -vn; }
  step(dt, body, flow, len, half) {
    if (!this.on || dt <= 0) return; this.t += dt; if (this.p.distanceTo(body) > 12) { this.p.copy(body).y += 1; this.v.set(0, 0, 0); }
    PT[0].set(len * 0.42, 0, 0); PT[1].set(-len * 0.42, 0, 0); PT[2].set(0, 0, half * 0.8); PT[3].set(0, 0, -half * 0.8);
    for (let i = 0; i < 4; i++) { P.copy(PT[i]).applyQuaternion(this.q).add(this.p); TOP[i] = seaY(P.x, P.z); if (TOP[i] < -1e3) TOP[i] = 0; }
    const isle = this.g.spot && this.g.spot.isle && !this.g.race.on ? this.g.world.T : null, n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
    for (let s = 0; s < n; s++) {
      F.set(0, -G, 0); T.set(0, 0, 0); let wet = 0;
      for (let i = 0; i < 4; i++) { P.copy(PT[i]).applyQuaternion(this.q); const d = clamp((TOP[i] - this.p.y - P.y) / 0.16, 0, 1); wet += d / 4; const up = d * G * 0.62; F.y += up; L.set(0, up, 0); T.add(U.crossVectors(P, L)); }
      L.copy(flow).multiplyScalar(wet).sub(this.v).applyQuaternion(Q1.copy(this.q).invert()); const k = 0.15 + wet; L.set(L.x * 0.7 * k, L.y * 5.5 * k, L.z * 2.2 * k); F.add(L.applyQuaternion(this.q));
      // лиш привязан к хвосту
      P.copy(PT[1]).applyQuaternion(this.q); U.copy(this.p).add(P).sub(body); const D = U.length(); if (D > LEASH) { U.multiplyScalar(-95 * (D - LEASH) / D); F.add(U); L.copy(U).multiplyScalar(0.1).clampLength(0, 14); T.add(U.crossVectors(P, L)); this.v.multiplyScalar(1 - 2.5 * h); if (D > LEASH + 1.6) { U.copy(this.p).add(PT[1].clone().applyQuaternion(this.q)).sub(body); this.p.addScaledVector(U, (LEASH + 1.6 - D) / D); } }
      this.v.addScaledVector(F, h); this.p.addScaledVector(this.v, h); this.w.addScaledVector(T, h * 5).multiplyScalar(Math.exp(-(0.5 + 3.4 * wet) * h)).clampLength(0, 9);
      const a = this.w.length() * h; if (a > 1e-5) this.q.premultiply(Q2.setFromAxisAngle(U.copy(this.w).normalize(), a)).normalize();
      if (isle) { const b = isle.at(wx(this.p.x, this.p.z), wz(this.p.x, this.p.z)) + 0.05; if (this.p.y < b) { this.p.y = b; const hit = this.bounce(N.set(0, 1, 0), 0.25); this.v.x *= 0.9; this.v.z *= 0.9; if (hit > 2.5 && this.reef < 1) { this.reef = 1; this.g.hull && this.g.hull.hit('reef', clamp(hit / 5, 0.6, 1.6)); } } }
    }
    const w = this.g.race.on ? this.g.r.uw : null; if (w && w.obs) for (const o of w.obs) if (!o.deco && !o.ice && this.g.race.stones.touch(w, o, this.p, this.p.x)) { N.set(this.p.x - o.x, 0.35, 0.3).normalize(); if (this.bounce(N, 0.5) > 3 && !this.reef) { this.reef = 1; this.g.audio.thud(); this.g.hull && this.g.hull.hit('rock', 0.6); } }
  }
  // герой забирается обратно: к концу доска под ним
  pose(G9, home, hq, k) { const e = ss((k - 0.66) / 0.34); G9.position.copy(this.p).lerp(home, e); G9.quaternion.copy(this.q).slerp(hq, e); }
}
