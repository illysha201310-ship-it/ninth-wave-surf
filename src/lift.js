// Доска в песке и подъём руками. После приёма доска стоит там, где её воткнули: герой подходит, берётся за кант и поднимает.
// out: null доска в руках; go стоит и ждёт героя; grab рука ложится на кант; raise доска ложится под руку, широкая уходит на голову
import * as THREE from '../vendor/three.module.js';
import { wx, wz } from './wave.js';
const PI = Math.PI, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ang = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qB = new THREE.Quaternion(), qA = new THREE.Quaternion(), pA = V3(), pB = V3(), t0 = V3();
const NEAR = 6, FAR = 16; // дальше NEAR герой сам не возвращается, дальше FAR доска уже у него
export class Lift {
  constructor(g) { this.g = g; this.out = null; this.t = 0; this.k = 1; this.p = V3(); this.q = new THREE.Quaternion(); this.p0 = V3(); this.q0 = new THREE.Quaternion(); this.a = 0; this.age = 0; this.sp = V3(); this.sq = new THREE.Quaternion(); this.x = this.z = 0; }
  get busy() { return this.out === 'grab' || this.out === 'raise'; }
  get can() { const b = this.g.rig.body; return !!(b && b.seat && b.B['00F']); }
  side() { const B = this.g.board; return Math.max(0.32, this.g.rig.body.side + 0.034 * (B.th || 1) + 0.14); }
  // воткнуть: доска встаёт сбоку от героя кантом вперёд, палубой к нему
  plant() {
    if (this.out || !this.can) return; const g = this.g, r = g.r, B = g.board, s = 0.95, c = Math.cos(r.a), n = Math.sin(r.a); this.a = r.a; this.p0.copy(g.boardG.position); this.q0.copy(g.boardG.quaternion); this.age = this.go = 0; this.out = 'go';
    this.p.set(r.x - n * s - c * 0.35, 0, r.z + c * s - n * 0.35); this.p.y = g.world.floor(wx(this.p.x, this.p.z), wz(this.p.x, this.p.z), r.y + 0.6) + B.len / 2 - 0.16;
    this.q.setFromAxisAngle(Y, -r.a).multiply(q0.setFromAxisAngle(Z, PI / 2 - 0.08)).multiply(q1.setFromAxisAngle(X, -PI / 2)); const d = this.side(); this.x = this.p.x + n * d; this.z = this.p.z - c * d;
  }
  drop() { this.out = null; this.k = 0; }
  // управление: пока игрок не ведёт героя, тот сам идёт к доске
  drive(dt, inp) {
    if (!this.out) return inp; if (this.out === 'go' && this.g.world.hydro.on) { this.go = 0; this.wait = 0.3; return inp; } /* колдует: доска ждёт в песке */ const g = this.g, r = g.r, K = g.moves.cur; if (K) { this.wait = 0.4; return inp; } /* пауза после приёма: успеть продолжить связку */ if (this.out === 'raise') return { ...inp, jump: false, flow: false }; const dx = this.x - r.x, dz = this.z - r.z, d = Math.hypot(dx, dz), hand = inp.up || inp.down || Math.abs(inp.steer) > 0.2 || inp.jump, still = { ...inp, up: false, down: false, steer: 0, jump: false, flow: false, a2: false };
    if (this.busy && hand && this.t < 0.12) { this.out = 'go'; this.wait = 0.35; return inp; }
    if (this.busy) { const k = 1 - Math.exp(-9 * dt); r.x += dx * k; r.z += dz * k; r.a += clamp(ang(this.a - r.a), -9 * dt, 9 * dt); return { ...still, dir: [0, 0] }; }
    if (g.modal || g.world.dlg || !r.ground) return inp; const bx = this.p.x - r.x, bz = this.p.z - r.z, bd = Math.hypot(bx, bz) || 1;
    if (hand) { this.wait = 0.35; if (bd < 1.15 && r.sp > 0.5 && (r.fx * bx + r.fz * bz) / (r.sp * bd) > 0.6) this.take(); return inp; }
    if ((this.wait = (this.wait || 0) - dt) > 0 || d > NEAR) return inp;
    if ((this.go = (this.go || 0) + dt) > 4.5) { this.drop(); return inp; } if (d < 0.3 || this.go > 2.5 && d < 1.6) { this.take(); return { ...still, dir: [0, 0] }; }
    const m = clamp(d * 0.75, 0.3, 1) / d; return { ...still, dir: [dx * m, dz * m] };
  }
  take() { this.out = 'grab'; this.t = 0; this.go = 0; }
  // шаг: ход подъёма и случаи, когда доска нужна сразу
  step(dt) {
    this.k = Math.min(1, this.k + dt * 3.5); if (!this.out) return; const g = this.g, r = g.r; this.age += dt; if (r.state !== 'foot' || r.skim > 0 || g.mode === 'menu' || !this.can) { this.out = null; this.k = 1; return; }
    if (this.out === 'go') { const d = Math.hypot(this.p.x - r.x, this.p.z - r.z); if (d > NEAR + 1 && !g.moves.cur) { t0.copy(this.p).project(g.cam); if (d > FAR || Math.abs(t0.x) > 1.25 || Math.abs(t0.y) > 1.4 || t0.z > 1) this.drop(); } return; }
    if (this.out === 'grab') { if (this.t > 0 || Math.abs(ang(this.a - r.a)) < 0.45) this.t += dt; if (this.t > 0.3) { this.out = 'raise'; this.t = 0; g.rig.hit(1.2); g.audio.noise(900, 260, 0.16, 0.10, 'bandpass'); for (let i = 0; i < 12; i++) g.scn.spray(this.p.x + Math.random() * 0.3 - 0.15, r.y + 0.04, this.p.z + Math.random() * 0.3 - 0.15, Math.random() * 1.4 - 0.7, 0.8 + Math.random(), Math.random() * 1.4 - 0.7, 0.03, 0.5, SAND, 0.8, 4, 0.2); } return; }
    this.t += dt; if (this.t >= this.T) { this.out = null; this.k = 1; }
  }
  get T() { return this.g.hld.on.B ? 1.05 : 0.6; }
  // хват во время подъёма. H уже посчитан как обычная переноска: это конец пути
  pose(H) {
    const g = this.g, r = g.r, W = g.board.w; H.k = this.k; H.kb = undefined; if (!this.out) return true; if (this.out === 'go') return false; const top = !!H.on.B;
    if (this.out === 'grab') { q0.copy(r.q).invert(); pA.copy(this.p).sub(r.pos).applyQuaternion(q0); qA.copy(q0).multiply(this.q); } /* с начала подъёма путь считается от героя: он уже может идти */
    if (this.out === 'grab') { H.p.copy(pA); H.q.copy(qA); H.k = ss(0, 0.3, this.t); H.kb = 0; return true; }
    const u = ss(0, 0.52, this.t), v = top ? ss(0.42, 1.0, this.t) : 0; H.k = 1; H.kb = top ? ss(0.30, 0.52, this.t) : 0;
    if (!top) { pB.copy(H.p); qB.copy(H.q); H.p.lerpVectors(pA, pB, u); H.q.copy(qA).slerp(qB, u); return true; }
    qB.setFromAxisAngle(Z, 0.05).multiply(q1.setFromAxisAngle(X, -PI / 2)); pB.set(0.06, Math.max(W + 0.42, 0.86), this.side()); t0.copy(H.p); q1.copy(H.q); H.p.lerpVectors(pA, pB, u); H.q.copy(qA).slerp(qB, u);
    if (v > 0) { H.p.x += (t0.x - H.p.x) * v; H.p.y += (t0.y - H.p.y) * ss(0, 0.75, v); H.p.z += (t0.z - H.p.z) * ss(0.3, 1, v); H.q.slerp(q1, v); } return true;
  }
  // пока доска стоит, её держит песок
  apply(B) { if (this.out !== 'go' && this.out !== 'grab') return; const k = ss(0, 0.2, this.age); B.position.lerpVectors(this.p0, this.p, k); B.quaternion.copy(this.q0).slerp(this.q, k); }
}
const SAND = new THREE.Color(0.86, 0.74, 0.55);
