// Приёмы: направление + E. Тело играет поверх бега, волны, прыжка и глубины; следующий приём в такт складывает связку.
import * as THREE from '../vendor/three.module.js';
import { POSES } from './poses.js';
const TAU = Math.PI * 2, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), a = V3(), b = V3();
Object.assign(POSES, { // всё лицом вперёд: roll -1.571
  mCoil: { pel: [-0.14, 0.44, 0], ch: [0.08, 0.76, 0], hF: [-0.34, 0.50, 0.30], hB: [-0.34, 0.50, -0.30], fF: [0.03, 0.04, 0.10], fB: [-0.03, 0.04, -0.10], look: 1.16, roll: -1.571 },
  mTuck: { pel: [-0.10, 0.80, 0], ch: [0.10, 1.10, 0], hF: [0.34, 0.74, 0.15], hB: [0.34, 0.74, -0.15], fF: [0.10, 0.48, 0.09], fB: [0.08, 0.46, -0.09], look: 1.16, roll: -1.571 },
  mOpen: { pel: [0, 0.76, 0], ch: [0.04, 1.14, 0], hF: [0.18, 1.72, 0.34], hB: [0.18, 1.72, -0.34], fF: [0.10, 0.04, 0.12], fB: [-0.14, 0.04, -0.12], look: 1.16, roll: -1.571 },
  mHand: { pel: [0, 0.80, 0], ch: [0.0, 1.175, 0], hF: [0.03, 1.86, 0.17], hB: [0.03, 1.86, -0.17], fF: [0.30, 0.12, 0.09], fB: [-0.26, 0.02, -0.09], look: 1.16, roll: -1.571 },
  mStar: { pel: [0, 0.80, 0], ch: [0, 1.17, 0], hF: [0.0, 1.66, 0.52], hB: [0.0, 1.66, -0.52], fF: [0.0, 0.10, 0.46], fB: [0.0, 0.10, -0.46], look: 1.16, roll: -1.571 },
  mSwan: { pel: [0, 0.80, 0], ch: [0.08, 1.16, 0], hF: [0.10, 1.40, 0.62], hB: [0.10, 1.40, -0.62], fF: [-0.10, 0.02, 0.05], fB: [-0.12, 0.02, -0.05], look: 1.16, roll: -1.571 },
  mWarrior: { pel: [0.02, 0.58, 0], ch: [0.06, 0.96, 0], hF: [0.66, 1.16, 0.10], hB: [-0.58, 1.12, -0.10], fF: [0.42, 0.05, 0.06], fB: [-0.46, 0.05, -0.06], look: 1.16, roll: -1.571 },
});
// ax: ось тела, n: оборотов, T: время, hop: высота, c: высота центра вращения
const M = {
  back: { nm: 'Сальто назад', ax: Z, n: 1, T: 0.78, hop: 1.25, c: 0.86, p: 'mTuck', pts: 320 }, front: { nm: 'Сальто вперёд', ax: Z, n: -1, T: 0.74, hop: 1.15, c: 0.86, p: 'mTuck', pts: 300, go: 1 },
  cartL: { nm: 'Колесо', ax: X, n: -1, T: 0.82, hop: 0, c: 0.94, p: 'mStar', pts: 200, side: -1, flat: 1 }, cartR: { nm: 'Колесо', ax: X, n: 1, T: 0.82, hop: 0, c: 0.94, p: 'mStar', pts: 200, side: 1, flat: 1 },
  hand: { nm: 'Стойка на руках', hold: 1, c: 0.93, p: 'mHand', pts: 160 },
  spinL: { nm: 'Вертушка', ax: Y, n: 1, T: 0.62, hop: 0.75, c: 0, p: 'mTuck', pts: 240 }, spinR: { nm: 'Вертушка', ax: Y, n: -1, T: 0.62, hop: 0.75, c: 0, p: 'mTuck', pts: 240 },
  rollL: { nm: 'Бочка с доской', ax: X, n: -1, T: 0.95, hop: 0.35, c: 0.12, p: 'prone', pts: 220, board: 1 }, rollR: { nm: 'Бочка с доской', ax: X, n: 1, T: 0.95, hop: 0.35, c: 0.12, p: 'prone', pts: 220, board: 1 },
  swan: { nm: 'Ласточка', ax: Z, n: -0.42, T: 0.80, hop: 1.5, c: 0.86, p: 'mSwan', pts: 260, dive: 1, go: 1 },
  loopB: { nm: 'Петля Нереиды', ax: Z, n: 1, T: 1.05, hop: 0, c: 0.25, p: 'tuckP', pts: 160, wet: 1 }, loopF: { nm: 'Кувырок дельфина', ax: Z, n: -1, T: 0.95, hop: 0, c: 0.25, p: 'tuckP', pts: 160, wet: 1, dash: 6 },
  screwL: { nm: 'Винт', ax: X, n: -2, T: 0.95, hop: 0, c: 0.2, p: 'mDart', pts: 180, wet: 1, dash: 8 }, screwR: { nm: 'Винт', ax: X, n: 2, T: 0.95, hop: 0, c: 0.2, p: 'mDart', pts: 180, wet: 1, dash: 8 },
  ring: { nm: 'Кольцо из пузырей', ax: Y, n: 0, T: 0.7, hop: 0, c: 0, p: 'float', pts: 120, wet: 1, ring: 1 },
  kickL: { nm: 'Кикфлип', n: 0, T: 0.55, pts: 380, kick: 1, p: 'mTuck' }, kickR: { nm: 'Хилфлип', n: 0, T: 0.55, pts: 380, kick: -1, p: 'mTuck' }, cross: { nm: 'Икар', n: 0, T: 0.7, pts: 420, p: 'mSwan', icar: 1 },
};
POSES.mDart = { pel: [-0.3, 0.2, 0], ch: [0.14, 0.24, 0], hF: [0.80, 0.24, 0.05], hB: [0.80, 0.24, -0.05], fF: [-0.95, 0.2, 0.05], fB: [-0.95, 0.18, -0.05], look: 1.16, roll: -1.571 };
const SET = { foot: ['back', 'front', 'cartL', 'cartR', 'hand'], water: ['back', 'front', 'spinL', 'spinR', 'hand'], sea: ['back', 'swan', 'rollL', 'rollR', 'hand'], dive: ['loopB', 'loopF', 'screwL', 'screwR', 'ring'], air: ['fb', 'ff', 'kickL', 'kickR', 'cross'] };
export const moveNames = (st) => { const L = SET[st]; return L && [['W', st === 'air' ? 'Быстрое сальто вперёд' : M[L[1]].nm], ['S', st === 'air' ? 'Быстрое сальто назад' : M[L[0]].nm], ['A D', st === 'air' ? 'Кикфлип и хилфлип' : M[L[2]].nm], ['', M[L[4]].nm]]; };
// связки с именами: последние приёмы подряд
const kind = { cartL: 'cart', cartR: 'cart', spinL: 'spin', spinR: 'spin', kickL: 'kick', kickR: 'kick', screwL: 'screw', screwR: 'screw', rollL: 'roll', rollR: 'roll', loopB: 'loop', loopF: 'loop' };
export const COMBOS = [['Сизиф', ['hand', 'back', 'hand'], 900], ['Песня сирены', ['cart', 'cart', 'back'], 800], ['Прыжок Ахилла', ['front', 'front', 'back'], 1000], ['Вихрь Харибды', ['spin', 'spin', 'back'], 1400], ['Крылья Икара', ['kick', 'cross', 'fb'], 1800], ['Танец нереид', ['loop', 'screw', 'ring'], 700], ['Гнев Посейдона', ['back', 'back', 'back'], 1200]];
export class Moves {
  constructor(g) { this.g = g; this.cur = null; this.chain = 0; this.hist = []; this.did = {}; this.gap = 9; this.k = 0; this.eh = true; this.buf = 0; this.col = new THREE.Color(1.4, 1.1, 0.6); this.rings = []; this.stand = 9; this.bp = V3(); this.bq = new THREE.Quaternion(); this.turn = 0; }
  hook(rig) { if (rig.mv) return; const u = rig.update.bind(rig); rig.mv = 1; rig.update = (dt, p, o = {}) => (this.pose ? u(dt, this.pose, { ...o, run: null, stroke: null, turn: 0, lean: 0, tiltX: 0, tiltZ: 0, reach: null, reachB: null }) : u(dt, p, o)); }
  get busy() { return !!this.cur; }
  step(dt, inp) { // возвращает true, если E занята приёмом
    const g = this.g, r = g.r, C = this.cur; this.gap += dt; this.stand += dt; this.pose = null; if (g.mode === 'menu') return false; const L = SET[r.state === 'foot' && r.skim > 0 ? '' : r.state], e = !!(inp.e ?? inp.exit), press = e && !this.eh; this.eh = e; this.buf -= dt; if (press) this.buf = 0.28;
    if (this.gap > 1.3 && !C && this.chain) { if (this.chain > 2) { g.ui.toast(`Связка из ${this.chain} приёмов`); g.addFlow(0.05 * this.chain); } this.chain = 0; this.hist.length = 0; }
    if (C && (C.st !== r.state && !(C.m.dive && r.state === 'dive') && !(C.st === 'sea' && r.state === 'water'))) this.end(false);
    if (!L || g.world?.dlg || r.offT < r.offD * 0.6 || r.rise > 0 || r.loop) return false;
    const s = inp.steer, id = inp.down ? L[0] : Math.abs(s) > 0.4 && !(inp.up && Math.abs(s) < 0.8) ? (s > 0 ? L[2] : L[3]) : inp.up ? L[1] : L[4], dir = inp.down || inp.up || Math.abs(s) > 0.4, talk = g.open && g.world.hint && !dir;
    if (this.buf > 0 && !talk && !(id === 'hand' && !e) && (!C || (C.m.hold ? dir && C.up : C.t > C.T * 0.72))) { this.buf = 0; this.start(id, r.state, C ? C.t > C.T * 0.72 : this.gap < 0.42, inp); return true; }
    if (this.cur) { this.run(dt, inp, e); return true; } return false;
  }
  start(id, st, onBeat, inp) {
    const g = this.g, r = g.r; this.hook(g.rig); if (this.cur) this.end(true, true); if (st === 'air') { if (id === 'fb' || id === 'ff') { r.air.boost = { s: id === 'fb' ? 1 : -1, left: TAU }; this.score(id, id === 'fb' ? 'Быстрое сальто назад' : 'Быстрое сальто вперёд', 240, onBeat); g.audio.whoosh(); return; } if ((r.air.gap ?? 9) < 2.2 && r.vel.y < 0) return; }
    const m = M[id], tw = inp.flow && m.ax === Z && !m.wet ? 1 : 0; this.beat = onBeat; this.cur = { id, m, st, t: 0, T: (m.T || 1) * (1 + 0.18 * tw) * (onBeat ? 0.92 : 1), tw, s0: r.sp, up: 0 }; if (st === 'foot' && this.stand > 1.2) { const c = Math.cos(r.a + PI / 2), s = Math.sin(r.a + PI / 2); this.bp.set(r.x + c * 0.9 - Math.cos(r.a) * 0.5, 0, r.z + s * 0.9 - Math.sin(r.a) * 0.5); this.bp.y = g.world.floor(g.world.toX(this.bp), g.world.toZ(this.bp), r.y + 0.6) + 0.72; this.bq.setFromAxisAngle(Y, -r.a).multiply(q0.setFromAxisAngle(Z, PI / 2 - 0.10)); } this.stand = 0;
    if (m.wet) { const cp = Math.cos(-g.cp * 0.9 + 0.12); if (m.dash) r.vel.add(a.set(Math.cos(g.cy) * cp, Math.sin(-g.cp * 0.9 + 0.12), Math.sin(g.cy) * cp).multiplyScalar(m.dash)); g.audio.noise(300, 1100, 0.3, 0.2, 'lowpass'); if (m.ring) this.bubble(); } else { g.audio.whoosh(); if (st === 'foot') this.dust(10); else g.burst(r.pos, 22, 0.2, 3.5); } if (onBeat) { g.kick = 0.45; g.audio.tone(520 + 90 * Math.min(6, this.chain), 0.14, 0.12, 'triangle', 0, 780 + 90 * Math.min(6, this.chain)); }
  }
  run(dt, inp, e) {
    const g = this.g, r = g.r, C = this.cur, m = C.m; C.t += dt;
    if (m.hold) { C.up = C.up || C.t > 0.42; if (C.up && !e && !C.out) { C.out = C.t; C.len = C.t - 0.42; } this.k = C.out ? 1 + ss(0, 0.40, C.t - C.out) : ss(0.05, 0.42, C.t); this.pose = C.out && C.t - C.out > 0.24 ? 'mOpen' : C.t < 0.10 ? 'mCoil' : 'mHand'; if (C.st === 'water' && C.up && !C.out) { g.addFlow(dt * 0.05); g.ui.live('Стойка на руках', C.t - 0.42, (C.t - 0.42) * 260); if (Math.random() < dt * 0.6) r.wob = 0.3; } if (C.st === 'foot') this.stand = 0; if (C.out && C.t - C.out > 0.42) { g.ui.live(null); this.score('hand', m.nm + (C.len > 1 ? ` ${C.len.toFixed(1).replace('.', ',')} с` : ''), m.pts + C.len * (C.st === 'water' ? 260 : 60), this.beat); this.land(C); } return; }
    const u = C.t / C.T; this.k = ss(0.10, 0.90, u); this.pose = m.wet || m.board || m.kick || m.icar ? m.p : u < 0.12 ? 'mCoil' : u < 0.74 || m.dive ? m.p : m.flat ? 'mStar' : 'mOpen'; if (C.st === 'foot') { this.stand = 0; const s = m.side ? m.side * 2.9 : m.go ? 0 : 0, f = m.go ? 3.4 : m.side ? 0 : -1.4 * (u < 0.8 ? 1 : 0); if (r.ground) { r.fx = Math.cos(r.a) * f - Math.sin(r.a) * s; r.fz = Math.sin(r.a) * f + Math.cos(r.a) * s; } }
    if (!m.wet && Math.random() < dt * 90) { const G = g.riderG, h = m.flat ? 1.7 : 0.15; a.set(0, h, (Math.random() - 0.5) * 0.5).applyQuaternion(G.quaternion).add(G.position); g.scn.spray(a.x, a.y, a.z, (Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4, 0.035 + Math.random() * 0.03, 0.7, this.tint(), 1, 0.4, 0.2); } else if (m.wet && Math.random() < dt * 70) g.scn.spray(r.pos.x + Math.random() * 0.6 - 0.3, r.pos.y + Math.random() * 0.6, r.pos.z + Math.random() * 0.6 - 0.3, 0, 0.8, 0, 0.02 + Math.random() * 0.03, 1.4, g.world.BUB, 0.55, -1.5);
    if (C.t >= C.T) { this.score(C.id, (C.tw ? m.nm + ' с винтом' : m.nm), m.pts * (1 + 0.6 * C.tw) * (C.st === 'water' ? 1.5 : 1), this.beat); this.land(C); }
  }
  tint() { const c = this.g.riderDef?.suit; if (c && c !== this.cs) { this.cs = c; this.col.set(c).multiplyScalar(2.2); this.col.r += 0.25; this.col.g += 0.2; this.col.b += 0.12; } return this.col; }
  land(C) { const g = this.g, r = g.r, m = C.m; this.end(true); if (C.st === 'foot') { g.rig.hit(3.5); this.dust(16); g.audio.noise(420, 120, 0.16, 0.25, 'lowpass'); } else if (C.st === 'water') { g.rig.hit(3); r.V += this.beat ? 2.5 : 1; if (!this.beat && C.id !== 'hand') r.wob = 0.35; g.fan(g.F, 60, 1, 1.3); g.audio.splash(0.3); } else if (C.st === 'sea' && !m.dive) { g.rig.hit(3); g.burst(r.pos, 50, 0.3, 5); g.audio.splash(0.45); r.idle = 0; } if (m.dive && r.state === 'sea') { g.burst(r.pos, 70, 0.3, 6); g.audio.splash(0.6); g.world.goDive?.(); r.vel.set(Math.cos(r.a) * 6, -6, Math.sin(r.a) * 6); } }
  dust(n) { const g = this.g, r = g.r; for (let i = 0; i < n; i++) { const q = Math.random() * TAU, s = 0.6 + Math.random() * 1.8; g.scn.spray(r.x + Math.cos(q) * 0.2, r.y + 0.05, r.z + Math.sin(q) * 0.2, Math.cos(q) * s, 0.5 + Math.random() * 1.3, Math.sin(q) * s, 0.05 + Math.random() * 0.08, 0.55, SAND, 0.5, 6, 0.8); } }
  score(id, name, pts, onBeat) {
    { const S = this.g.r.state; this.did[S] = (this.did[S] || 0) + 1; }
    const g = this.g; this.chain = onBeat || this.gap < 1.3 ? this.chain + 1 : 1; this.gap = 0; this.hist.push(kind[id] || id); if (this.hist.length > 3) this.hist.shift(); const land = g.r.state === 'foot' || g.r.state === 'sea' || g.r.state === 'dive', c = COMBOS.find((q) => q[1].length === this.hist.length && q[1].every((x, i) => x === this.hist[i])), k = (1 + 0.35 * (this.chain - 1)) * (onBeat ? 1.4 : 1) * (land ? 0.4 : 1);
    if (c) { this.hist.length = 0; g.trick(c[0], (pts + c[2]) * k, { quiet: land, note: `связка ×${this.chain}` }); g.ui.announce(c[0].toUpperCase(), 'flow'); g.audio.cheer(); g.kick = 0.8; g.addFlow(0.15); if (land) g.reward(3); g.onCombo?.(c[0]); } else g.trick(name, pts * k, { quiet: land, note: this.chain > 1 ? `${onBeat ? 'в такт, ' : ''}связка ×${this.chain}` : '' });
  }
  bubble() { const g = this.g, r = g.r, m = this.ringM ||= new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, emissive: '#5fd0ff', emissiveIntensity: 0.15 }), o = new THREE.Mesh(this.ringG ||= new THREE.TorusGeometry(0.42, 0.045, 10, 48), m); o.rotation.x = PI / 2; o.layers.set(1); o.position.set(r.pos.x + Math.cos(g.cy) * 0.6, r.pos.y + 0.9, r.pos.z + Math.sin(g.cy) * 0.6); g.scene.add(o); this.rings.push({ o, t: 0 }); g.scn.nature.call_ = { x: r.pos.x, y: r.pos.y, z: r.pos.z, t: 7 }; }
  end(ok) { if (!ok) this.g.ui.live(null); this.cur = null; this.k = 0; this.pose = null; }
  apply(dt) { // вызывается после расстановки: крутит тело вокруг своего центра
    for (let i = this.rings.length; i--;) { const q = this.rings[i]; q.t += dt; q.o.position.y += dt * (1.1 + q.t * 0.25); q.o.scale.setScalar(1 + q.t * 0.9); q.o.rotation.z += dt; if (q.t > 3.2 || q.o.position.y > -0.1) { this.g.scene.remove(q.o); this.rings.splice(i, 1); this.g.scn.ripple?.splat && 0; } }
    const g = this.g, C = this.cur, G = g.riderG, B = g.boardG, r = g.r; if (r.state === 'foot' && this.stand < 1.1 && !(r.skim > 0) && (r.sp < 7 || C)) { const k = ss(0.7, 1.1, this.stand); B.position.lerp(this.bp, 1 - k); B.quaternion.slerp(this.bq, 1 - k); } if (!C) return; const m = C.m;
    if (m.kick || m.icar) { const u = ss(0.05, 0.95, C.t / C.T); B.quaternion.multiply(q0.setFromAxisAngle(m.kick ? X : Y, u * TAU * (m.kick || 1))); const h = Math.sin(Math.min(1, C.t / C.T) * PI) * (m.icar ? 0.9 : 0.5); G.position.addScaledVector(Y, h); B.position.addScaledVector(Y, m.icar ? -0.25 * h : 0); return; }
    const u = clamp((C.t / C.T - 0.10) / 0.80, 0, 1), an = m.hold ? -PI * this.k : m.n * TAU * this.k, ax = m.hold ? Z : m.ax, hop = m.hold ? 0 : m.hop * 4 * u * (1 - u), dip = m.hold ? -0.30 * Math.sin(this.k * PI) * (this.k < 1 ? 1 : -1) : m.flat ? -0.10 * Math.sin(this.k * PI) : 0; q0.setFromAxisAngle(ax, an + (m.hold && C.up && !C.out ? 0.06 * Math.sin(C.t * 3.1) + 0.03 * Math.sin(C.t * 7.7) : 0)); if (C.tw) q0.multiply(q1.setFromAxisAngle(Y, TAU * this.k)); const old = q1.copy(G.quaternion); a.set(0, m.c, 0).applyQuaternion(old); if (m.board) { B.quaternion.multiply(q0); B.position.y += hop; G.position.y += hop; G.quaternion.multiply(q0); return; } G.quaternion.multiply(q0); b.set(0, m.c, 0).applyQuaternion(G.quaternion); G.position.add(a).sub(b); const up = r.state === 'water' ? r.nrm : Y; G.position.addScaledVector(up, hop + Math.min(dip, 0));
  }
}
const SAND = new THREE.Color(0.86, 0.74, 0.55);
