// Тело на доске (SurfBody). Поза говорит «что делает», этот слой говорит «что с телом делает океан»: перегрузка в низу виража приседает, на гребне разгружает,
// ускорение отводит руки, лёд уводит ноги, пена трясёт колени, магия собирает тело. Одно и то же для игрока, соперников и зверей.
// Сигналы S (что есть, то и передай): q, pos, V, base, edge, steer, state, age, pop, rough, slip, wob, tube, ch, guard, glide, eye, vy, gap, jump, up, k
import * as THREE from '../vendor/three.module.js';
const V = () => new THREE.Vector3(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const N = (t, a, b, c) => Math.sin(t * a) * 0.5 + Math.sin(t * b + 1.3) * 0.3 + Math.sin(t * c + 2.1) * 0.2, KS = ['pel', 'ch', 'hF', 'hB'], q0 = new THREE.Quaternion(), T1 = V(), T2 = V();
// манера: w ширина стойки, low посадка, arm высота рук, loose свобода тела, sway раскачка, lead ведёт плечом, beat ритм
const MANNER = {
  mo: { w: 0.86, low: 0.05, arm: 0.14, loose: 1.6, sway: 1.8, lead: 1.4, beat: 3.6 }, piksi: { w: 0.84, low: 0.02, arm: 0.16, loose: 1.4, sway: 1.5, lead: 1.5, beat: 4.2 }, gvozd: { w: 1.3, low: 0.07, arm: -0.06, loose: 0.45, sway: 0.35, lead: 0.6, beat: 1.2 }, baron: { w: 1.18, low: -0.02, arm: 0.10, loose: 0.9, sway: 1.1, lead: 0.8, beat: 2.6 },
  lio: { w: 1.08, low: 0.00, arm: 0.06, loose: 1.35, sway: 1.3, lead: 1.15, beat: 2.9 }, nita: { w: 0.94, low: -0.02, arm: 0.10, loose: 1.1, sway: 1.0, lead: 1.3, beat: 2.2 }, shen: { w: 1.12, low: 0.05, arm: -0.04, loose: 0.6, sway: 0.4, lead: 0.8, beat: 1.6 },
  oma: { w: 0.90, low: -0.03, arm: -0.06, loose: 0.7, sway: 0.7, lead: 0.7, beat: 1.8 }, tik: { w: 1.0, low: 0.03, arm: 0.12, loose: 1.5, sway: 1.7, lead: 1.1, beat: 3.8 }, ray: { w: 1.0, low: -0.04, arm: -0.08, loose: 1.0, sway: 0.8, lead: 1.4, beat: 1.5 }, fisher: { w: 1.15, low: 0.06, arm: -0.02, loose: 0.8, sway: 0.7, lead: 0.7, beat: 1.4 },
}, PLAIN = { w: 1, low: 0, arm: 0, loose: 1, sway: 1, lead: 1, beat: 2.3 };
// пружины добавок: частота, гашение, доля инерции
const SP = { pel: [3.0, 0.62, 0.55], ch: [2.5, 0.50, 0.75], hF: [2.1, 0.40, 1.0], hB: [1.9, 0.38, 1.1] };
const CAST = { fire: 'cFire', water: 'cWater', bolt: 'cBolt', earth: 'cEarth' };
export class Body {
  constructor(rig, id) {
    this.rig = rig; this.m = MANNER[id] || PLAIN; this.off = {}; this.vel = {}; this.add = {}; for (const k of KS) { this.off[k] = V(); this.vel[k] = V(); } for (const k of [...KS, 'fF', 'fB']) this.add[k] = V();
    this.last = V(); this.lv = V(); this.a = V(); this.up = V().set(0, 1, 0); this.load = 1; this.low = 0; this.lowV = 0; this.t = Math.random() * 9; this.tired = 0; this.e0 = 0; this.eR = 0; this.tw = 0; this.lk = 0; this.nd = 0; this.wm = 0; this.fr = true; this.gd = 0; this.sl = 0; this.heel = [0, 0]; this.stat = { load: 1, low: 0, pose: '' };
  }
  reset() { this.fr = true; for (const k of KS) { this.off[k].set(0, 0, 0); this.vel[k].set(0, 0, 0); } this.a.set(0, 0, 0); this.low = this.lowV = 0; }
  // толчок извне: удар, взрыв, приземление. d: направление в мире
  jolt(d, k) { T1.copy(d).applyQuaternion(q0.copy(this.q9 || q0.identity()).invert()).multiplyScalar(k); this.vel.ch.addScaledVector(T1, 1); this.vel.pel.addScaledVector(T1, 0.45); this.vel.hF.addScaledVector(T1, -0.7); this.vel.hB.addScaledVector(T1, -0.9); this.wm = Math.max(this.wm, Math.min(1, k * 0.35)); }
  land(k) { this.vel.hF.y += 2.2 * k; this.vel.hB.y += 2.6 * k; this.vel.ch.x += 0.9 * k; this.wm = Math.max(this.wm, 0.25 * k); }
  step(dt, pose, o, S) {
    const m = this.m, A = this.add; for (const k in A) A[k].set(0, 0, 0); this.q9 = (this.q9 || new THREE.Quaternion()).copy(S.q); if (!(dt > 0)) { this.rig.update(0.0001, pose, o); return; }
    this.t += dt; const t = this.t, ride = S.state === 'water', air = S.state === 'air', mix = []; let nod = 0, look = null;
    // ускорение тела в мире, сглаженное: из него и вес, и наклон
    T1.subVectors(S.pos, this.last); const jump = T1.length() > 6 + 70 * dt; T1.divideScalar(dt); if (this.fr || jump) { this.lv.copy(T1); if (this.fr || jump) T2.set(0, 0, 0); } else T2.subVectors(T1, this.lv).divideScalar(dt).clampLength(0, 70); this.lv.copy(T1); this.last.copy(S.pos); if (this.fr) this.a.set(0, 0, 0); this.fr = false; this.a.lerp(T2, 1 - Math.exp(-dt * 14));
    q0.copy(S.q).invert(); const aL = T1.copy(this.a).applyQuaternion(q0), g = T2.set(this.a.x * 0.5, this.a.y * 0.5 + 9.8, this.a.z * 0.5).applyQuaternion(q0); const load = air ? 0.15 : clamp(g.y / 9.8, 0, 3); this.load = damp(this.load, load, 9, dt); g.normalize(); this.up.lerp(g, 1 - Math.exp(-dt * 7));
    if (ride) { o.tiltX = clamp(this.up.x, -0.7, 0.7); o.tiltZ = clamp(this.up.z, -0.9, 0.9); }
    // пружинный присед от перегрузки
    const want = ride ? clamp((this.load - 1) * 0.55, -0.35, 0.8) : 0; this.lowV += ((want - this.low) * 190 - this.lowV * 19) * Math.min(dt, 0.03); this.low = clamp(this.low + this.lowV * Math.min(dt, 0.03), -0.5, 1);
    for (const k of KS) { const [f, z, gn] = SP[k], w = 6.283 * f / Math.sqrt(m.loose), p = this.off[k], v = this.vel[k], n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n, G = ride || air ? gn * 0.5 * m.loose : 0; for (let i = 0; i < n; i++) { v.x += (-w * w * p.x - 2 * z * w * v.x - aL.x * G) * h; v.y += (-w * w * p.y - 2 * z * w * v.y - aL.y * G * 0.6) * h; v.z += (-w * w * p.z - 2 * z * w * v.z - aL.z * G) * h; p.addScaledVector(v, h); } p.clampLength(0, k[0] === 'h' ? 0.26 : k === 'ch' ? 0.13 : 0.09); A[k].copy(p); }
    this.tired = clamp(this.tired + dt * (Math.max(0, this.load - 1.2) * 0.12 + (S.ch ? 0.12 : 0) + (S.wob > 0 ? 0.2 : 0) - 0.035), 0, 1);
    const br = Math.sin(t * (1.9 + 2.6 * this.tired)) * (0.005 + 0.013 * this.tired); A.ch.y += br; A.ch.x -= br * 0.5; A.hF.y += br * 0.7; A.hB.y += br * 0.7;
    const E = S.edge || 0, er = clamp((E - this.e0) / dt, -9, 9); this.e0 = E; this.eR = damp(this.eR, er, 10, dt); this.wm = Math.max(0, Math.max(this.wm - dt * 0.9, S.wob > 0 ? Math.min(1, S.wob) : 0));
    if (ride) {
      const v = S.V / Math.max(1, S.base || 20), fast = ss(0.95, 1.6, v), low = this.low + m.low * 3, free = pose === 'ride' || pose === 'crouch' || pose === 'tuck';
      if (S.pop && S.age < 0.95) { // подъём на доску: руки толкают, колено проходит, ступни встают
        const u = S.age; pose = u < 0.16 ? 'popA' : u < 0.40 ? 'popB' : u < 0.66 ? 'popC' : 'crouch'; look = u < 0.4 ? null : 0.95; if (u >= 0.66) mix.push(['ride', ss(0.66, 0.95, u)]);
      } else if (free) {
        pose = 'ride'; mix.push(['tuck', clamp(fast * 0.55 + (S.up ? 0.18 : 0), 0, 0.75)], ['crouch', clamp(low * 0.95 + Math.abs(E) * 0.25, 0, 0.9)]);
        const lean = ss(0.35, 0.95, Math.abs(E)) * (0.45 + 0.55 * ss(0.7, 1.1, v)); if (lean > 0.02) mix.push([E > 0 ? 'handB' : 'handF', lean * 0.85]); // рука ложится на стену в глубоком вираже
        if (low < 0) { A.pel.y -= low * 0.16; A.ch.y -= low * 0.22; A.hF.y -= low * 0.30; A.hB.y -= low * 0.34; } // разгрузка: тело тянется вверх
      }
      if (S.jump) { A.hF.x -= 0.35; A.hF.y -= 0.15; A.hB.x -= 0.12; A.hB.y -= 0.2; A.pel.y -= 0.05; } // замах перед прыжком
      // перенос веса: таз уходит к канту, плечи начинают поворот раньше доски
      const st = clamp(S.steer || 0, -1, 1); this.tw = damp(this.tw, (st * 0.34 + clamp(this.eR * 0.06, -0.3, 0.3)) * m.lead, 9, dt); A.pel.z -= E * 0.07; A.pel.x += (fast - 0.4) * 0.05 - (S.tube ? 0.03 : 0); A.ch.x += fast * 0.05; A.pel.y += 0.035; A.ch.y += 0.03;
      // живая стойка: раскачка в ритме героя, мелкая работа голеней по воде
      const rough = clamp((S.rough || 0) + (S.tube ? 0.12 : 0), 0, 1), sw = 0.012 * m.sway, a = 0.010 + 0.045 * rough; A.pel.x += Math.sin(t * m.beat * 0.5) * sw; A.pel.y += Math.sin(t * m.beat) * sw * 0.7 + N(t, 13, 19, 29) * a * 0.6; A.pel.z += N(t, 9.1, 15.7, 23.1) * a; A.ch.z -= N(t, 9.1, 15.7, 23.1) * a * 0.7; A.hF.y += m.arm + Math.sin(t * m.beat * 0.5 + 1) * sw * 2.4 + N(t, 7.7, 12.1, 21) * a * 1.6; A.hB.y += m.arm * 0.8 + Math.sin(t * m.beat * 0.5 + 2.4) * sw * 2.8 - N(t, 7.7, 12.1, 21) * a * 1.6;
      A.fF.x += (m.w - 1) * 0.40 + fast * 0.03; A.fB.x -= (m.w - 1) * 0.42 + fast * 0.05 - Math.max(0, low) * 0.02;
      // лёд: опора уходит, задняя нога скользит, руки ищут равновесие
      this.sl = damp(this.sl, clamp(S.slip || 0, 0, 1), 5, dt); if (this.sl > 0.01) { const q = this.sl; A.fB.z += (0.10 + 0.10 * Math.sin(t * 4.3)) * q; A.fF.z -= 0.05 * Math.sin(t * 4.3 + 0.6) * q; A.pel.y -= 0.07 * q; A.pel.z -= 0.05 * Math.sin(t * 4.3) * q; this.wm = Math.max(this.wm, 0.45 * q); }
      this.heel[0] = damp(this.heel[0], 0.25 * Math.max(0, -E) * ss(0.4, 1, Math.abs(E)), 9, dt); this.heel[1] = damp(this.heel[1], clamp(0.55 * Math.max(0, low - 0.15) + 0.5 * Math.max(0, E) * ss(0.4, 1, Math.abs(E)), 0, 0.8), 9, dt); o.heel = this.heel;
      { const D = this.dv = damp(this.dv || 0, S.dv || 0, 7, dt); if (D > 0.02 && free) { mix.push(['tuck', 0.8 * D]); A.ch.x += 0.12 * D; A.ch.y -= 0.10 * D; A.pel.y -= 0.09 * D; A.hF.x -= 0.34 * D; A.hB.x -= 0.26 * D; A.hF.y -= 0.12 * D + N(t, 11, 17, 23) * 0.03 * D; A.hB.y += 0.10 * D + N(t, 12, 19, 27) * 0.04 * D; } } // нырок: грудь вперёд, руки назад, как у лыжника
      nod = (S.tube ? 0.16 : 0) + st * 0.12 - fast * 0.05; if (look === null) look = (pose === 'ride' ? 0.86 : 0.95) - st * 0.16;
    } else if (air) {
      this.tw = damp(this.tw, 0, 6, dt); if (S.glide) { pose = 'glide'; const st = clamp(S.steer || 0, -1, 1); A.hF.y += N(t, 5, 8, 13) * 0.05 + st * 0.12; A.hB.y += N(t, 4.4, 9, 12) * 0.05 + st * 0.12; A.ch.z -= st * 0.12; A.pel.z -= st * 0.05; look = 1; nod = -0.12; }
      else { const fall = ss(-1, -9, S.vy || 0), near = ss(5, 0.8, S.gap ?? 9) * ss(0.5, -2, S.vy || 0); if (pose === 'air' || pose === 'reach' || pose === 'float') { if (S.at < 0.2) pose = 'spring'; else { pose = 'air'; if (near > 0.02) mix.push(['reach', near]); } A.hF.y += 0.16 * fall; A.hB.y += 0.2 * fall; A.hF.x += N(t, 6, 9, 14) * 0.05; A.hB.x += N(t, 5, 10, 13) * 0.06; A.pel.y += near * 0.05; } nod = -0.18 * near - 0.1 * fall; look = 0.9; }
    } else { this.tw = damp(this.tw, 0, 6, dt); this.sl = 0; }
    // щит закрывает грудь, заряд собирает тело: стихии держат по-своему
    this.gd = damp(this.gd, S.guard ? 1 : 0, 16, dt); if (this.gd > 0.02) mix.push(['guard', this.gd * 0.9]);
    if (S.ch && S.ch.bend) { // лепит воду: обе ладони идут за жестом, по кругу собирают её перед грудью
      const c = S.ch, a = t * (3 + 3 * c.k), r = 0.07 + 0.05 * c.k; mix.push(['cBend', ss(0, 0.08, c.k + 0.03)]); const hx = c.hx || 0, hy = c.hy || 0;
      for (const [n, s, d] of [['hF', 1, 0], ['hB', -1, PI]]) { A[n].x += Math.cos(a + d) * r + s * 0.14 * Math.max(0, -hy) + hx * 0.12; A[n].y += Math.sin(a + d) * r + hy * 0.5 + s * hx * 0.12; A[n].z += hx * 0.4; }
      if (c.fp) { A.hF.y -= 0.08; A.hB.y -= 0.06; A.hF.x -= 0.16; A.hB.x += 0.16; A.hF.z -= 0.14; A.hB.z -= 0.16; } if (c.el === 'fire') { const p = Math.max(0, Math.sin(t * 9)) ** 3 * (0.5 + c.k); A.hF.z -= p * 0.14; A.hB.z += p * 0.05; A.ch.y -= p * 0.03; } else if (c.el === 'bolt') { const j = 0.02 + 0.03 * c.k; A.hF.x += N(t, 41, 57, 73) * j; A.hF.y += 0.12 + N(t, 47, 61, 79) * j; A.hB.y -= 0.1; } else if (c.el === 'earth') { A.pel.y -= 0.12; A.ch.y -= 0.1; A.hF.y -= 0.14 - 0.3 * c.k; A.hB.y -= 0.14 - 0.3 * c.k; }
      A.ch.z += hx * 0.1; A.ch.y += hy * 0.06; A.pel.y -= 0.06 * c.k + 0.07 * Math.max(0, -hy); A.ch.x -= hy * 0.05; nod += hy * 0.25;
    } else if (S.ch) { const c = S.ch, u = c.done ? 1 : ss(0, 0.16, c.k + 0.04), p = CAST[c.el]; if (p) { mix.push([p, u]); const k = c.k, up9 = c.ult ? ss(0.22, 0.42, k) : 0; if (up9 > 0) { mix.push(['cUlt', up9]); nod += 0.45 * up9; } const h = 0.004 + 0.022 * k; for (const n of KS) { A[n].x += N(t, 41, 57, 73) * h; A[n].y += N(t, 47, 61, 79) * h; } A.pel.y -= 0.07 * k; A.ch.y -= 0.05 * k; if (c.el === 'water' && !up9) { const a = t * (2 + 3 * k); A.hF.x += 0.16 * Math.cos(a); A.hF.y += 0.18 * Math.sin(a) + 0.35 * k; A.hB.x -= 0.16 * Math.cos(a); A.hB.y += 0.18 * Math.sin(a + 1) + 0.35 * k; } if (c.el === 'bolt') { A.hF.y += 0.08 * k; nod += 0.3 * k; } if (c.el === 'earth' && !up9) { A.hF.y += 0.5 * k; A.hB.y += 0.5 * k; } } }
    // потеря равновесия: руки мельницей, таз ловит опору
    if (this.wm > 0.02) { const k = this.wm, a = t * 11; A.hF.x += Math.cos(a) * 0.2 * k; A.hF.y += (Math.sin(a) * 0.3 + 0.28) * k; A.hB.x += Math.cos(a + 2.4) * 0.22 * k; A.hB.y += (Math.sin(a + 2.4) * 0.32 + 0.3) * k; A.pel.z += Math.sin(t * 7.3) * 0.10 * k; A.pel.x += Math.sin(t * 5.1) * 0.07 * k; A.ch.z -= Math.sin(t * 7.3 - 0.5) * 0.15 * k; A.ch.x -= Math.sin(t * 5.1) * 0.10 * k; }
    // падение: сначала раскидало, потом сжался, потом гребёт вверх
    if (S.state === 'under') { const k = S.k || 0, r = 1 - ss(0.35, 0.7, k), u = ss(0.5, 0.72, k); for (const [n, z] of [['hF', 1], ['hB', 2], ['fF', 3], ['fB', 4]]) { A[n].x += N(t + z * 3, 5.1, 8.3, 11) * 0.34 * r; A[n].y += N(t + z * 5, 4.3, 7.7, 12) * 0.30 * r; A[n].z += N(t + z * 7, 5.9, 7.1, 10) * 0.30 * r; } if (r < 0.75) mix.push(['tuckU', (1 - r) * (1 - u)]); if (u > 0.01) { mix.push(['rise', u]); const a = t * 7; A.hF.y += 0.42 * Math.sin(a) * u; A.hB.y += 0.42 * Math.sin(a + PI) * u; A.fF.x += 0.16 * Math.sin(t * 13) * u; A.fB.x -= 0.16 * Math.sin(t * 13) * u; nod += 0.5 * u; } }
    // смотрит на то, что важно: цель, соперника, волну впереди
    if (S.eye) { T1.subVectors(S.eye, S.pos).applyQuaternion(q0.copy(S.q).invert()); look = clamp(Math.atan2(T1.x, -T1.z) / 1.35, -0.25, 1.75); nod = clamp(Math.atan2(T1.y - 1.2, Math.hypot(T1.x, T1.z)), -0.4, 0.6) * 0.8; }
    if (look !== null) { this.lk = damp(this.lk, look, 7, dt); o.look = this.lk; } this.nd = damp(this.nd, nod, 7, dt); o.nod = this.nd; o.add = A; o.mix = mix; o.twist = this.tw; this.stat.load = this.load; this.stat.low = this.low; this.stat.pose = pose + mix.filter((q) => q[1] > 0.05).map((q) => `+${q[0]} ${q[1].toFixed(2)}`).join('');
    this.rig.update(dt, pose, o);
  }
}
const PI = Math.PI;
