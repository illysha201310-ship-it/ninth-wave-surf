// Гонка по нескольким валам: старт, соперники, перелёты, место, финиш. Стихии и их следы на воде живут в elements.js.
// Все валы трассы идут с одной скоростью CZ, поэтому перелёт считается как бросок в системе «дороги».
import { Surge } from './surge.js';
import { Minds } from './minds.js';
import { poseOf } from './social.js';
import * as THREE from '../vendor/three.module.js';
import { VL, sea, stepWave, frame, newFrame, col, bend, inBand, faceAt, amb, ss } from './wave.js';
import { rideCore, vOf, fOf, hold9, face9 } from './ride.js';
import { BOARDS, makeBoard } from './boards.js';
import { makeRider } from './rider.js';
import { TRACKS, buildTrack, CZ } from './track.js';
import { Shaper, hAt, runway, waveOf } from './arena.js';
import { Creatures } from './creature.js';
import { Broadcast } from './broadcast.js';
import { Nav, backCore, onBack, onFlat, across, hold, mark } from './nav.js';
import { Elements } from './elements.js';
import { BELL } from './things.js';
import { createTrackside } from './trackside.js';
import { Field } from './field.js';
import { Stones } from './stones.js';
import { Reactions } from './reactions.js';
import { Air } from './air.js';
import { Charge } from './charge.js';
import { Bus } from './bus.js';
import { Weather } from './weather.js';
import { Body } from './body.js';
import { Epic } from './epic.js';
import { Beasts } from './beast.js';
import { Power, KIT, ELS } from './abilities.js';
import { Lesson } from './lesson.js';
import { Rivalry } from './rivalry.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const newFx = () => ({ bT: 0, bK: 0, sT: 0, sK: 0, slip: 0, inv: 0, spin: 0, up: 0, glide: 0, iced: 0, crest: 0, steam: 0, grip: 0 });
const stepFx = (e, dt) => { for (const k of ['bT', 'sT', 'slip', 'inv', 'spin', 'up', 'glide', 'iced', 'crest', 'grip']) e[k] = Math.max(0, e[k] - dt); };

// Соперник: та же физика езды, что у игрока, плюс голова
class Foe {
  constructor(race, d) {
    const g = race.g; this.race = race; this.g = g; this.d = d; this.name = d.name; this.el = d.el || null; this.fx = newFx(); this.cd = [3 + Math.random() * 3, 6 + Math.random() * 4]; this.ult = 0; this.F = newFrame(); this.q = new THREE.Quaternion();
    this.rig = d.rig ||= makeRider(d.look); const bd = d.boardDef ? d.boardDef : BOARDS.find((b) => b.id === d.board) || BOARDS[0]; this.bM = d.boardM ||= makeBoard(bd).clone(); this.B = { ...bd, sp: 1, tu: 1.05, id: 'foe' };
    this.G = new THREE.Group(); this.G.add(this.rig.group, this.bM); this.rig.group.position.set(0, 0, 0); this.rig.group.quaternion.identity(); this.bM.position.set(0, 0, 0); this.G.visible = false; g.scene.add(this.G); this.r = { x: 0, v: vOf(0.4), th: 0, thv: 0, V: 0, edge: 0 }; this.air = null; this.pos = V3(); this.dir = 1; this.want = null; this.think = 0; this.place = 0; this.done = 0; this.hopCd = 0; this.falls = 0; this.nerve = Math.random(); this.st = 0; this.sk9 = 0; this.out = false;
  }
  get x() { return this.r.x; } get f() { return fOf(this.r.v); } get V() { return this.r.V; } set V(v) { this.r.V = v; }
  free() { this.g.scene.remove(this.G); this.G.remove(this.rig.group, this.bM); }
  step(dt) {
    const R = this.race, g = this.g, r = this.r, e = this.fx; let w = this.w; if (this.out) { this.G.visible = false; return; } stepFx(e, dt); this.hopCd -= dt; this.cd[0] -= dt; this.cd[1] -= dt; const near = Math.abs(r.x - g.r.pos.x) < 260; let pose = 'ride', o = { deck: 0.035, wind: 0.7, lean: 0 };
    if (this.d.net) { this.air = null; pose = g.net.drive(this, dt, Q, basis, UP); w = this.w; }
    else if (this.air) {
      const a = this.air; a.t += dt; const k = Math.min(1, a.t / a.T); r.x += a.vx * dt; const z = R.zc + a.z0 + (a.z1 - a.z0) * k + (bend(a.w, r.x) - a.b0) * k; this.pos.set(r.x, a.y0 + a.vy * a.t - a.g * a.t * a.t / 2, z); if (k > 0.35) { const P = frame(a.w, r.x, vOf(a.f1), this.F).P, q = ss(0.35, 1, k); this.pos.z += (P.z - z) * q; this.pos.y += (P.y + 0.09 - (a.y0 + a.vy * a.T - a.g * a.T * a.T / 2)) * q; } a.sp += dt * a.sv; const cs = Math.cos(a.sp), sn = Math.sin(a.sp); void cs; void sn;
      Q.setFromAxisAngle(UP, -Math.atan2((a.z1 - a.z0) / a.T, a.vx) * (1 - k) + a.sp); Q.multiply(Q2.setFromAxisAngle(AZ, 0.35 * (0.5 - k))); this.q.slerp(Q, 1 - Math.exp(-12 * dt)); pose = k < 0.2 ? 'float' : k > 0.8 ? 'reach' : a.grab; if (k >= 1) { this.air = null; this.w = a.w; r.v = vOf(a.f1); r.V = a.vx * 0.98; r.th = -0.35; r.thv = 0; if (near) { this.splash(30); g.audio.at(this.pos, () => g.audio.splash(0.4)); } }
    } else {
      if (R.shape.live) hold(w, r, R.shape.n); const F = frame(w, r.x, r.v, this.F), f = fOf(r.v), st = this.steer(dt, w, f, F), m = this.mod(); this.st9 = st; if (e.spin > 0) this.spun = (this.spun || 0) + dt * 13; else if (this.spun) { const a = Math.round(this.spun / (2 * Math.PI)) * 2 * Math.PI; this.spun += (a - this.spun) * (1 - Math.exp(-9 * dt)); if (Math.abs(a - this.spun) < 0.03) this.spun = 0; }
      { let q = e.spin > 0 ? 0 : st, x = null; if (this.xing && e.spin <= 0) { x = this.crossing(dt, w, f); if (this.w !== w) { w = this.w; frame(w, r.x, r.v, F); } q = clamp((x - r.th) * 3, -1, 1); } const O = { B: this.B, base: w.speed, up: e.sT <= 0, tube: F.c.h > 0.5, m, free: !!this.xing || onFlat(r.v) }; if (onBack(r.v)) { if (!this.xing) this.xing = -1, this.xt = 0; backCore(r, w, F, q, dt, O); r.v = Math.max(r.v, VL - 0.004); } else { const x9 = r.x, z9 = frame(w, r.x, r.v, this.F9 ||= newFrame()).P.z; rideCore(r, w, F, q, dt, O); if (!this.xing) { hold9(r, w, x9, z9, dt); frame(w, r.x, r.v, F); } } }
      if (R.shape.live) mark(this.w, r, R.shape.n); else r.zw = null;
      if (!(this.xing > 0) && f > 0.93 && r.v < VL && r.th > 0) { r.th *= 0.8; r.v = Math.min(r.v, vOf(0.93)); }
      if (r.x - w.curl < -w.tl * 0.5 && !this.late) { this.late = true; r.V *= 0.8; this.falls++; } if (this.late) { r.x += (w.c + 26) * dt; if (r.x > w.curl + 8) this.late = false; } /* пена догнала: выносит вперёд плавно, а не скачком */ this.pos.copy(F.P); basis(F, face9(r), Q); if (this.spun) Q.multiply(Q2.setFromAxisAngle(UP, this.spun)); Q.multiply(Q2.setFromAxisAngle(AX, -r.edge * 0.5)); this.q.slerp(Q, 1 - Math.exp(-(this.spun ? 30 : 14) * dt)); { const h = R.life.rise(w, F.P); this.rs = damp(this.rs || 0, h, 12, dt); } this.pos.addScaledVector(F.N, 0.09 + this.rs);
      T1.copy(UP).applyQuaternion(Q.copy(this.q).invert()); o.lean = -r.edge; o.tiltZ = T1.z; o.tiltX = T1.x; pose = e.spin > 0 ? 'float' : e.bT > 0 ? 'tuck' : F.c.h > 0.55 ? 'tube' : Math.abs(r.edge) > 0.5 ? (r.edge > 0 ? 'handB' : 'handF') : this.emo && !this.ch ? poseOf(this.emo.id, R.t) : 'ride';
      if (near) { const n = dt * (50 + 60 * Math.abs(r.edge)); if (Math.random() < n) { const p = this.pos; g.scn.spray(p.x - 0.8, p.y, p.z, w.speed * 0.3, 2 + Math.random() * 3, CZ + Math.random() * 3 - 1, 0.12 + Math.random() * 0.25, 0.7); } this.tr = (this.tr || 0) + dt; }
      if (R.go) this.brain(dt, w);
    }
    this.G.position.copy(this.pos); this.G.quaternion.copy(this.q); this.G.visible = Math.abs(r.x - g.r.pos.x) < 700 && this.pos.distanceToSquared(g.cam.position) > 10; if (this.G.visible) { if (this.rig.lod) this.rig.lod(this.pos.distanceTo(g.cam.position)); const S = (this.sg ||= {}), a = this.air; S.state = a ? 'air' : 'water'; S.q = this.q; S.pos = this.pos; S.V = r.V; S.base = w.speed; S.edge = r.edge; S.steer = this.st9 || 0; S.age = 9; S.wob = e.spin > 0 ? 1 : e.sT > 0 ? 0.35 : 0; S.slip = Math.max(e.slip > 0 ? 1 : 0, e.iced > 0 ? 0.6 : 0); S.rough = clamp(1 - (r.x - w.curl - 6) / 26, 0, 1) * 0.8; S.tube = pose === 'tube'; S.up = 1; S.dv = a ? 0 : r.dv || 0; S.ch = this.ch; S.guard = !!this.sh; S.vy = a ? a.vy - a.g * a.t : 0; S.gap = a ? Math.max(0, (a.T - a.t) * Math.abs(S.vy)) : 0; S.at = a ? a.t : 0; S.eye = null; (this.body ||= new Body(this.rig, this.rig.who)).step(dt, pose, o, S); }
  }
  splash(n) { const p = this.pos, s = this.g.scn; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = Math.random() * 6; s.spray(p.x, p.y, p.z, this.r.V * 0.5 + Math.cos(a) * k, 2 + Math.random() * 6, CZ + Math.sin(a) * k, 0.2 + Math.random() * 0.3, 0.9); } }
  // столб, гейзер, ледяная горка: вверх и вниз на ту же волну
  lift(T, h, spin) { if (this.air) return; const R = this.race, r = this.r; this.xing = 0; const a = R.arc(this.pos, r.V * 0.72, clamp(fOf(r.v), 0, 1), this.w, this.w, 0.42, T); if (!a) return; a.g = 8 * h / (T * T); a.vy = (a.vy * T - this.lg(a) * T * T / 2 + a.g * T * T / 2) / T; this.air = { ...a, t: 0, w: this.w, sp: 0, sv: spin ? (Math.random() < 0.5 ? -1 : 1) * 9 : 0, grab: 'float' }; }
  lg(a) { return a.g0 ?? 9; }
  mod() {
    const R = this.race, e = this.fx, gap = R.me.x - this.r.x; let v = this.d.pace * R.pace * (R.kind === 'boss' ? 1.115 : 1.15); if (R.go && R.goal - this.r.x > 260 && !R.me.done && R.kind !== 'lesson') v += gap > 18 ? Math.min(0.13, (gap - 18) / 520) : gap < -14 ? -Math.min(0.2, (-gap - 14) / 330) : 0; v *= 1 + (this.mk || 0) + R.riv.k(this); if (!R.go) v *= 0.8;
    v *= (1 + (e.bT > 0 ? e.bK : 0)) * (1 - (e.sT > 0 ? e.sK : 0)); return { v, t: e.slip > 0 ? 0.35 : 1, up: e.up > 0 ? 0.1 : 0.85 };
  }
  // куда рулить: качаемся по стене ради хода, но объезжаем скалы и держимся течения
  steer(dt, w, f) {
    const R = this.race, r = this.r; let want = null; for (const q of w.strm) if (q.a < r.x + 26 && q.b > r.x) want = fOf(q.c); { const c = R.field.at(w, r.x + 20, r.v), el = this.el; if (this.d.wits > 0.5 && c.own !== this.ix && ((c.T > 0.45 && el !== 'fire') || (c.Q > 0.32 && el !== 'bolt') || (c.T < -0.4 && el !== 'water' && el !== 'ice'))) want = f > 0.5 ? 0.14 : 0.86; } for (const q of w.TT) if (q.x0 < r.x + 20 && q.x1 > r.x) want = 0.34;
    for (const q of w.obs) { const dx = q.x - r.x; if (dx > 0 && dx < 46 && !q.deco && !(q.sub > 0.55) && Math.abs(q.f - f) < 0.27) { want = q.f > 0.48 ? q.f - 0.32 : q.f + 0.32; break; } } 
    if (this.d.style === 'block' && R.me.w === w && !R.me.air) { const b = r.x - R.me.x; if (b > 1 && b < 26) want = R.me.f; } if (want == null) { if (f > this.hi) this.dir = -1; else if (f < this.lo) this.dir = 1; this.hi ??= 0.62 + this.nerve * 0.16; this.lo ??= 0.2 + 0.08 * this.nerve; return clamp((this.dir * (this.dir > 0 ? 0.8 : 0.9) - r.th) * 3, -1, 1); }
    return clamp((clamp((want - f) * 3.2, -0.95, 0.9) - r.th) * 3, -1, 1); void R;
  }
  brain(dt, w) {
    if (this.flee) { const L = this.race.lanes(w); if (this.flee === w && L.length && !this.ch) this.hop(L[Math.random() * L.length | 0]); this.flee = null; return; } if (this.ch) { this.r.V -= w.speed * 0.1 * dt; return; }
    const R = this.race, r = this.r, N = R.nav; this.think -= dt; if (this.hopCd <= 0 && !this.xing && this.think < 0) { // раз в пару секунд смотрим, где вода живее впереди
      this.think = 1.4 + Math.random() * 2.2; let b = null; const val = (q) => N.score(q, r.x) + 0.1 * (q.lane - w.lane) * (this.d.risk * 2 - 0.6) + 0.12 * Math.random() - (q === w ? 0 : 0.1); for (const q of [w, ...R.lanes(w)]) { const s = val(q); if (!b || s > b.s) b = { q, s }; }
      if (b.q !== w && r.x < R.goal - 60) { const dir = b.q.lane - w.lane; if (Math.random() < 0.55 || this.r.v > VL) this.hop(b.q); else { this.xing = dir; this.xt = 0; } } }
    if (this.d.style === 'block' && this.hopCd <= 0 && !this.xing && R.me.w && R.me.w !== w && !R.me.air && r.x > R.me.x && r.x < R.me.x + 40 && Math.random() < dt * 0.45 && R.lanes(w).includes(R.me.w)) { this.hop(R.me.w); return; }
  }
  // переход по воде: через подошву вперёд или через гребень назад
  crossing(dt, w, f) {
    const R = this.race, r = this.r, d = this.xing; this.xt += dt; if (this.xt > 9) this.xing = 0; const go = (w2, v) => { this.w = w2; r.v = v; };
    if (d < 0) { if (r.v < 0) { const n = R.nav.side(w, -1); if (n) go(n, across(this.F, n, r.x, r.v, -1)); else { r.v = 0; this.xing = 0; } } else if (this.w0 !== w && r.v < VL - 0.01) { this.xing = 0; this.hopCd = 2; } }
    else { if (r.v > 1) { const n = R.nav.side(w, 1); if (n) go(n, across(this.F, n, r.x, r.v, 1)); else { r.v = 1; this.xing = -1; } } else if (this.w0 !== w && f > 0.3 && r.v < VL) { this.xing = 0; this.hopCd = 2; } } if (!this.xing) this.w0 = null; else this.w0 ??= w;
    return d < 0 ? -0.85 : 0.95;
  }
  hop(w2) { const R = this.race, r = this.r; this.xing = 0; this.w0 = null; const a = R.arc(this.pos, r.V * Math.max(0.75, Math.cos(r.th)), fOf(r.v), this.w, w2, 0.45 + Math.random() * 0.2, 1.7 * R.farTo(this.w, w2)); if (!a) return; this.hopCd = 3; this.air = { ...a, t: 0, w: w2, sp: 0, sv: Math.random() < 0.55 ? (Math.random() < 0.5 ? -1 : 1) * 6.283 / a.T : 0, grab: ['g1', 'g2', 'air'][Math.random() * 3 | 0] }; }
}

export class Race {
  constructor(g) { this.g = g; this.on = false; this.foes = []; this.el = new Elements(g, this); this.nav = new Nav(this); this.field = new Field(); this.stones = new Stones(this); this.rx = new Reactions(this); this.air = new Air(this); this.bus = new Bus(); this.chg = new Charge(this); this.wx = new Weather(this); this.epic = new Epic(g, this); this.beast = new Beasts(g, this); this.life = new Creatures(this); this.cast = new Broadcast(g, this); this.minds = new Minds(this); this.riv = new Rivalry(this); this.arts = null; const T = this; this.me = { me: true, name: 'Ты', fx: newFx(), cd: [0, 0], ult: 0, get x() { return g.r.pos.x; }, get w() { return g.w; }, get f() { return fOf(g.r.v); }, get pos() { return g.r.pos; }, get air() { return g.r.state === 'air' ? g.r.air : null; }, get V() { return g.r.V; }, set V(v) { g.r.V = v; }, get r() { return g.r; }, done: 0, get el() { return T.ev ? T.ev.el : null; } }; }
  // наклон дороги впереди: камера смотрит в поворот
  slope(x) { const w = this.waves[0]; return (bend(w, x + 20) - bend(w, x - 20)) / 40; }
  get all() { return [this.me, ...this.foes]; }
  get zc() { return CZ * (sea.t + 40); } // начало координат дороги
  // ev: { track, type: speed|trick|boss|survive|lesson, foes, el, count }
  begin(ev) {
    const g = this.g, r = g.r, T = this.T = buildTrack(typeof ev.track === 'string' ? TRACKS[ev.track] : ev.track, seeded(ev.seed || 7)); this.ev = ev; this.kind = ev.kind || 'speed'; this.lives = 3; this.les = ev.les ? new Lesson(ev.les, ev.el) : null; this.outN = 0; this.on = true; this.go = false; this.over = false; this.sent = false; this.t = 0; this.cnt = ev.count ?? 3.6; this.goal = ev.goal || T.goal; this.pace = ev.pace || 1; this.waves = T.waves; this.endT = 0; this.msg = 0; this.hopHint = null; this.me.done = 0; this.me.fx = newFx(); this.me.cd = [0, 0]; this.me.ult = 0; this.passed = 0; this.last = 0; this.hits = 0; this.hops = 0; this.cross = 0; this.wh = false; this.nav.reset(); this.air.reset(); this.log = []; this.field.reset(40); this.stones.reset(); this.rx.reset(); this.me.ix = 1; this.me.fx.steam = 0; this.me.pow = ev.el && KIT[ev.el] ? new Power(this.me, ev.el, this, { ...(ev.pow || {}), own: ev.own, lock: [0, 0, ev.noB ? 1 : 0, ev.noU ? 1 : 0] }) : null; for (const w of T.waves) { for (const q of w.strm) this.field.source(w, (q.a + q.b) / 2, q.c, (q.b - q.a) / 2, q.d, 'U', 0.85); for (const q of w.fld) this.field.source(w, q.x, vOf(q.f), q.L / 2, 0.19, q.k, q.d); } this.shape = new Shaper(T.waves);
    for (const w of T.waves) { stepWave(w, 0); sea.waves.push(w); } const w0 = T.waves.find((w) => w.lane === 0); r.pos.set(40, w0.H0, w0.Z + 20); r.x = 40; w0.curl = -40; g.stand({ w: w0, f: 0.3, v: vOf(0.3), trial: true }); r.offT = r.offD; r.x = 34; r.jh = false; g.board = { ...g.board, sp: 1 + (g.board.sp - 1) * 0.5 }; g.flow = this.me.pow ? 0.35 + (this.me.pow.own.start || 0) : 0; g.ay = NaN;
    this.foes = (ev.foes || []).slice(0, ev.type === 'survive' ? 4 : 3).map((d, i) => { const F = new Foe(this, d); F.ix = i + 2; if (F.el && !ELS.includes(F.el)) F.el = 'water'; F.pow = F.el && KIT[F.el] ? new Power(F, F.el, this) : null; F.w = w0; F.r.x = 41 + i * 4.5; F.r.v = vOf([0.62, 0.22, 0.75, 0.42, 0.55][i % 5]); F.r.V = w0.speed * 0.8; F.dir = i % 2 ? 1 : -1; F.pos.set(F.r.x, 5, w0.Z); F.step(0.001); F.sk9 = [1, 0.86, 0.74, 0.62, 0.5][i % 5] * (0.95 + 0.1 * Math.random()); return F; }); if (this.kind === 'survive') { const L = [...this.foes].sort((a, b) => a.d.wits - b.d.wits); L.forEach((F, i) => { F.dieAt = this.goal * (0.5 + 0.42 * (i + 1) / L.length) - 40 * Math.random(); }); } this.el.reset(); (this.surge ||= new Surge(this)).reset(); this.bus.clear(); this.chg.reset(); for (const q of this.all) { q.x9 = undefined; q.vx = undefined; } this.wx.begin(ev, T.def.sky, seeded((ev.seed || 7) * 31 + (ev.try || 0))); g.scn.U.uLace.value = this.les ? 0 : 0.85; this.life.begin(this.les ? '' : typeof ev.track === 'string' ? ev.track : ev.track.id); this.arts = ev.arts || null; this.minds.begin(ev.rel); this.riv.begin(ev); if (ev.wild) this.wild.begin(ev); this.emit('begin', { ev }); this.arch(this.goal); this.window(); (this.side ||= createTrackside(g)).build(this);
  }
  end() { if (!this.on) return; this.on = false; this.g.bend?.quiet(); this.riv.reset(); this.wild?.end(); this.zone?.reset(); if (this.g.filmOn) { this.g.filmOn = false; if (this.g.ui.film) this.g.ui.film(false); } this.life.free(); this.cast.reset(); this.wx.end(); this.g.scn.U.uLace.value = 0; this.epic.reset(); this.beast.reset(); for (const F of this.foes) F.free(); this.foes = []; this.el.reset(); if (this.side) this.side.clear(); if (this.gate) this.gate.visible = false; this.air.reset(); for (const m of this.stones.P || []) m.visible = false; this.stones.reset(); if (this.g.aim) this.g.aim.stop(); if (this.g.bend) this.g.bend.reset(); }
  get far() { return Math.sqrt(Math.max(1, this.T.gap / 60)); } // ряды дальше друг от друга: бросок дольше, а не резче
  farTo(a, b) { return a === b || a.off == null ? this.far : Math.sqrt(Math.max(1, Math.abs(a.off - b.off) / 60)); }
  lanes(w) { return this.waves.filter((q) => Math.abs(q.lane - w.lane) === 1); }
  runway(w, x) { return runway(w, x); }
  // бросок с вала на вал: высота такая, чтобы пройти над гребнем
  arc(P, vx, f, w, w2, f1, Tm) {
    const T = Tm, x1 = P.x + vx * T, F = this.AF ||= newFrame(); frame(w2, x1, vOf(f1), F); const zc = this.zc, z0 = P.z - zc, z1 = F.P.z - zc, y0 = P.y, y1 = F.P.y, D = z1 - z0, dy = y1 - y0; let g = 9; // перелетаем каждый гребень, который лежит между стартом и посадкой
    for (const K of this.waves) { if (Math.abs(D) < 6) break; for (const q of [0, 1]) { const xk = q ? x1 : P.x, ck = col(K, xk, {}), zk = K.Z + ck.b - zc, k = (zk - z0) / D; if (k <= 0.03 || k >= 0.97 || (q ? k < 0.5 : k >= 0.5)) continue; const tc = k * T; g = Math.max(g, 2 * (ck.H + 2 - y0 - dy * k) / (tc * (T - tc))); } } g = clamp(g, 9, 34);
    return { g, g0: g, T, vx, vy: (dy + g * T * T / 2) / T, y0, z0, z1, b0: bend(w2, P.x), x1, f1 };
  }
  // перелёт игрока. dir: +1 налево (вал позади), -1 направо, 0 сам выберет
  pick(dir) { const g = this.g, w = g.w, L = this.lanes(w, g.r.pos.x); if (!L.length) return null; if (dir) { const q = L.find((n) => Math.sign(n.lane - w.lane) === dir); if (q) return q; } const x = g.r.pos.x; return L.sort((a, b) => this.nav.score(b, x) - this.nav.score(a, x))[0]; }
  hop(dir) {
    const g = this.g, r = g.r, w = g.w; if (r.state !== 'water' || r.offT < r.offD * 0.6 || r.loop || r.qte) return false; const w2 = this.pick(dir); if (!w2) { if (this.t - this.msg > 1.5) { this.msg = this.t; g.audio.tone(160, 0.12, 0.12, 'square'); g.ui.toast('Рядом нет вала'); } return false; }
    const f = clamp(fOf(r.v), 0, 1), lip = clamp((f - 0.15) / 0.6, 0, 1), old = r.V, v = Math.max(old, g.base * 0.8) * (0.84 + 0.24 * lip), a = this.arc(r.pos, v, f, w, w2, 0.62, (1.35 + 0.45 * lip) * this.farTo(w, w2)); if (!a) return false;
    g.endLive(); r.mode = 'face'; r.slide = 0; r.fling = 0; r.offT = r.offD; r.vel.set(v, a.vy, (a.z1 - a.z0) / a.T); g.sheet(1.6); g.dent(0.8); g.fan(g.F, 110, 1, 1.7); g.crown(0.6); g.audio.jump(1); g.audio.whoosh(); g.kick = 0.9; g.shake = Math.max(g.shake, 0.35); g.goAir(a.g, a.T, true); r.air.hop = { w0: w, dir: Math.sign(w2.lane - w.lane), lip, y: 0 }; g.w = w2; g.base = w2.speed; this.hops++; r.V = v; return true;
  }
  landed(clean) { const g = this.g, h = g.r.air && g.r.air.hop; if (!h) return; g.trick(h.lip > 0.75 ? 'Перелёт с гребня' : 'Перелёт', 260 + 300 * h.lip, { quiet: true }); if (h.lip > 0.75 && clean) g.r.V += g.base * 0.08; g.crown(0.8); }
  mod(m) { const e = this.me.fx; const Z = this.zone; let v = m.v * (Z ? Z.pace : 1) * (1 + this.riv.k(this.me)) * (1 + (e.bT > 0 ? e.bK : 0)) * (1 - (e.sT > 0 ? e.sK : 0)); if (!this.go) v *= 0.8; if (this.me.ch) v *= 1 - 0.12 * this.me.ch.k; return { ...m, v, t: m.t * (Z ? Z.turn : 1) * (this.me.ch ? 0.85 : 1) * (e.slip > 0 ? 0.4 : 1) * (e.spin > 0 ? 0.2 : 1) * (e.grip > 0 ? 1.25 : 1), up: e.up > 0 ? 0.1 : m.up }; }
  // вызывается до шага езды
  pre(dt, inp) {
    const g = this.g, r = g.r, e = this.me.fx; this.inp = inp; this.t += dt; if (this.les) this.les.step(this, dt); stepFx(e, dt); { let n = 1e9; for (const F of this.foes) if (!F.out) n = Math.min(n, Math.abs(F.r.x - r.pos.x)); const h = !this.go ? 0.1 : this.over ? 0.2 : Math.max(0.25, 0.85 - n / 90, r.pos.x > this.goal * 0.78 ? 1 : 0); g.audio.heat = damp(g.audio.heat, h, 0.8, dt); } this.me.cd[0] -= dt; this.me.cd[1] -= dt;
    if (!this.go) { const c = Math.ceil(this.cnt); this.cnt -= dt; const n = Math.ceil(this.cnt); if (n !== c && n > 0 && n <= 3) { g.ui.count(n); g.audio.tone(440, 0.16, 0.22, 'triangle'); } if (inp.up && this.wh === false) this.wh = this.cnt; if (!inp.up) this.wh = false; r.x = Math.min(r.x, 34 + (3.6 - this.cnt) * g.base * 0.8 * 1.02); if (this.cnt <= 0) this.start(); }
    if (this.wild?.on) this.wild.pre(dt, inp); if (this.go && !this.over) { for (const q of this.all) if (q.pow && !q.out) q.pow.step(dt); } this.wx.step(dt); this.minds.step(dt); this.life.step(dt); this.shape.step(dt); this.field.follow(r.pos.x); this.field.step(dt, this.wx, this.waves); this.nav.step(dt, inp); this.air.step(dt, inp);
    if (this.go && !this.over) this.el.input(this.me, inp, dt); this.window(); for (const w of this.waves) { for (const s of w.RR) if (s.vx && s.x0 - r.pos.x < 330) { s.x0 += s.vx * dt; s.x1 += s.vx * dt; } }
    if (this.over) { this.endT += dt; if (this.endT > 3.2 && !this.sent) { this.sent = true; g.ui.raceEnd(this.result()); } }
  }
  start() {
    const g = this.g; this.go = true; this.t0 = this.t; this.emit('go'); g.ui.count(0); g.audio.horn(); const q = this.wh; if (q !== false && q < 0.55 && q > 0.02) { g.r.V += g.base * 0.4; this.boost(this.me, 0.16, 1.4); g.trick('Рывок со старта', 300); g.kick = 1; g.audio.whoosh(); } this.sent = false; for (const F of this.foes) if (Math.random() < F.d.wits) F.r.V += F.w.speed * 0.22 * Math.random();
  }
  orb() { const g = this.g; g.audio.star(6); g.audio.tone(990, 0.3, 0.1, 'sine', 0, 1480); g.kick = Math.max(g.kick || 0, 0.4); if (this.me.pow) this.me.pow.orb(); else g.addFlow(0.08); }
  // вылет: пар подхватывает, горячий гребень бросает дальше, во льду трубы трюк срывается. 0 = прыжка не будет
  lifted(vy, forced) { const g = this.g, e = this.me.fx; if (forced) return vy; if (e.iced > 0 && g.inTube) { e.iced = 0; g.r.wob = 1.2; g.r.th = -0.9; g.r.V *= 0.72; g.shake = 0.8; g.audio.noise(6000, 1200, 0.5, 0.6, 'highpass'); g.ui.toast('Лёд в трубе: доску сорвало'); this.hits++; return 0; } if (e.steam > 0.02) { vy = vy * 1.16 + 1.2; e.glide = Math.max(e.glide, 1.4); g.trick('Пар подхватил', 160, { quiet: true }); } if (e.crest > 0) { vy = vy * 1.2 + 2; e.glide = Math.max(e.glide, 1.2); this.rx.meet('firecrest', this.rx.c && this.rx.c.own || 1, 0, g.r.pos); } return vy; }
  landedHit(q) { const g = this.g, m = this.me; if (m.pow) m.pow.e += 0.05; this.hitN = (this.hitN || 0) + 1; g.audio.tone(1180, 0.09, 0.12, 'square', 0, 760); if (g.ui.hitMark) g.ui.hitMark(q); }
  boost(who, k, t) { const e = who.fx; e.bK = e.bT > 0 ? Math.max(e.bK, k) : k; e.bT = Math.max(e.bT, t); }
  // замедление: одно за раз, после него четыре секунды защиты
  // яма или горб от удара. Не больше шести сразу, чтобы вал оставался валом
  dent(w, x, dh, R, T) { if (!w || !w.pr || this.shape.L.length > 9 || this.shape.L.some((q) => q.w === w && q.dent && Math.abs(q.x - x) < R * 0.8)) return; this.shape.add(w, x, R, dh, T, 0.35).dent = true; }
  // расстояние для ближнего боя: поперёк валов считаем вполовину, вода между ними проводит силу
  near9(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * 0.7, (a.z - b.z) * (this.kind === 'boss' && this.waves.length < 2 ? 1 : 0.5)); }
  emit(type, d) { this.bus.t = this.t; return this.bus.emit(type, d); }
  slow(who, k, t, o = {}) { const e = who.fx, r = who.r; if ((e.inv > 0 && !o.force) || (who.air && !o.sky) || who.out) return false; if (who.me && this.g.r.inv > 0) return false; const by = null; if (o.by && o.by !== who.ix) return false; /* сёрфинг, а не бой: чужая вода никого не тормозит */ if (who.ch) this.chg.break(who, by); this.emit('hit', { who, by, k }); e.sK = k; e.sT = t; e.inv = t + 4; r.V *= 1 - k * 0.75; if (o.slip) e.slip = t; if (o.spin) e.spin = Math.min(0.9, t); if (who.me) { const g = this.g; g.mult = Math.max(1, g.mult - 2); g.shake = 0.9; g.rumble(0.8); this.hits++; g.r.wob = 0.8; } else who.splash && who.splash(26); return true; }
  // у меня мало места в шейдере: держу рядом только ближние участки
  window() {
    const g = this.g, x = g.r.pos.x; this.winT = (this.winT || 0) - g.dt; for (const w of this.waves) { w.tubes = pick3(w.TT, x); w.ramps = pick3(w.RR, x); if (w.pat.length > 7) w.pat.sort((a, b) => key(a, x) - key(b, x)); }
    if (this.over) return; for (const w of this.waves) while (w.its.length && w.its[0].x < x + 330) { const q = w.its.shift(); if (q.x < x - 5) continue; const mesh = g.pool[q.t].find((m) => !m.visible); if (!mesh) continue; mesh.visible = true; const it = { type: q.t, x: q.x, v: vOf(q.f || 0), w, mesh }; if (q.t === 'jelly') { it.h = w.H0 * 1.15 + 1.4 + q.h * 1.2; it.dz = 2.2; } g.items.push(it); }
    this.stones.draw(x, g.dt);
  }
  // обвал на валах, где меня нет: держится рядом со мной и не накрывает отставших
  curls(dt) { const g = this.g, x = g.r.pos.x; for (const w of this.waves) { if (w === g.w && g.ride && this.kind === 'survive' && this.go && !this.over) { const p = clamp(x / this.goal, 0, 1); w.cv = w.speed * (0.94 + 0.2 * p); if (w.curl < x - 70 + 25 * p) w.curl = x - 70 + 25 * p; continue; } if (w === g.w && g.ride) { let back = x; for (const F of this.foes) if (F.w === w && !F.mob && !F.air && F.r.x < back && F.r.x > x - 90) back = F.r.x; if (back < x - 4) w.cv = Math.min(w.cv, (back - 12 - w.curl) * 1.5 + w.speed * 0.9); continue; } let t = x - 34 - w.H0; for (const F of this.foes) if (F.w === w && !F.mob && !F.air) t = Math.min(t, F.r.x - 16 - w.H0 * 0.4); t = Math.max(t, x - 260); w.cv = clamp((t - w.curl) * 1.4 + w.speed, -40, 90); } void dt; }
  // после шага езды
  post(dt) {
    const g = this.g, r = g.r, w = g.w, me = this.me; for (const F of this.foes) F.step(dt); this.el.step(dt); this.beast.step(dt); this.riv.step(dt); this.wild?.step(dt); this.stones.step(dt); this.rx.step(dt); this.chg.step(dt); /* обвалы гребня убраны по просьбе: src/surge.js остаётся в коде */ (this.surge ||= new Surge(this)).reset(); if (dt > 0) for (const q of this.all) { const v = (q.x - (q.x9 ?? q.x)) / dt; q.x9 = q.x; if (v > -5 && v < 90) q.vx = damp(q.vx ?? v, v, 8, dt); } if (!this.go) return;
    if (r.state === 'water' && w) {
      for (const o of w.obs) if (!o.deco && this.stones.touch(w, o, r.pos, r.x) && r.inv <= 0 && (o.k ?? 1) > 0.6 && !(o.sub > 0.55) && !(o.own === me && o.t < 1.5)) this.crash(o); }
    for (const F of this.foes) { if (F.air || F.mob) continue; for (const o of F.w.obs) if (!o.deco && o.own !== F && this.stones.touch(F.w, o, F.pos, F.r.x) && (o.k ?? 1) > 0.6 && !(o.sub > 0.55) && F.fx.inv <= 0) { if (o.slick) { F.lift(1.5, 4.5, true); F.fx.inv = 1.5; continue; } if (this.slow(F, o.ice ? 0.35 : 0.25, 1, { spin: true }) && o.own === me) { this.landedHit(F); g.trick('Соперник в стену', 320, { note: 'стихия' }); } if (o.ice) this.el.shatter(o); }
      // толчок доской: кто выше, тот сильнее
      if (!me.air && r.state === 'water' && F.w === w && Math.abs(F.r.x - r.x) < 2 && Math.abs(F.r.v - r.v) * F.F.metric < 1.5 && !(F.bump > this.t)) { F.bump = this.t + 0.8; const up = r.v > F.r.v, s = up ? 1 : -1; r.th += 0.35 * s; F.r.th -= 0.5 * s; if (up) { r.V += 1.2; F.r.V -= 1.6; } else { r.V -= 1; F.r.V += 0.8; } g.audio.thud(); g.knock(0.45, -s); if (g.hull) g.hull.hit('bump', 1, -s); g.shake = Math.max(g.shake, 0.4); g.burst(F.pos, 20, 0.25, 4); if (up) g.trick('Оттеснил', 220, { quiet: true }); } }
    // место
    if (this.kind === 'free') { me.place = 1; if (r.pos.x > this.goal - 260) this.wild.ashore(true); if (r.state === 'under') { if (!this.uW) { this.uW = true; this.emit('fall', { who: me }); } } else this.uW = false; return; }
    const T = this.all.sort((a, b) => this.key9(b) - this.key9(a)), p = T.indexOf(me) + 1; T.forEach((q, i) => (q.place = i + 1)); if (this.last && p < this.last && !this.over) { this.passed++; const who = T[p]; this.emit('pass', { who: me, by: who, place: p }); if (who && this.t - (who.pt || -9) > 5) { who.pt = this.t; g.ui.pass(who, p); g.audio.ring(); g.addFlow(0.05); } } if (this.last && p > this.last && !this.over && p > 1 && T[p - 2] && !T[p - 2].me) this.emit('lost', { who: T[p - 2], place: p }); this.last = p;
    for (const q of this.all) if (!q.done && !q.out && q.x > this.goal) { q.done = this.t - this.t0; if (q === me) this.finish(); }
    if (this.over) return; if (r.state === 'under') { if (!this.uW) { this.uW = true; this.hits++; this.emit('fall', { who: me }); if (this.kind === 'survive' && --this.lives <= 0) { me.out = true; me.outAt = ++this.outN; this.finish(); return; } } } else this.uW = false;
    if (this.kind === 'survive') { for (const F of this.foes) if (!F.out && (F.r.x > F.dieAt || F.r.x < r.pos.x - 240)) { F.out = true; F.outAt = ++this.outN; F.splash(60); g.audio.at(F.pos, () => g.audio.splash(1)); const n = this.foes.filter((q) => !q.out).length; g.ui.toast(n ? `${F.name} упал. Осталось: ${n}` : `${F.name} упал. Ты последний на воде`); if (!n) { me.done = this.t - this.t0; me.place = 1; this.finish(); return; } } }
    // спутная струя: сел за соперником, и вода тянет
    let dr = 0; if (r.state === 'water') for (const F of this.foes) { const d = F.r.x - r.pos.x; if (F.w === w && !F.air && d > 3 && d < 15 && Math.abs(F.r.v - r.v) < 0.14) dr = 1; } this.dr = damp(this.dr || 0, dr, 4, dt); if (this.dr > 0.3) { r.V = Math.min(r.V + g.base * 0.16 * this.dr * dt, g.base * 1.5); if (Math.random() < dt * 50) g.scn.spray(r.pos.x + 5 + Math.random() * 3, r.pos.y + 0.4 + Math.random(), r.pos.z + Math.random() * 2 - 1, r.V * 0.2, 0, CZ, 0.05, 0.4, null, 0.6, 0, 0); if (!this.drS) { this.drS = true; g.trick('Спутная струя', 80, { quiet: true }); } } else this.drS = false;
  }
  pts(q) { return q.me ? this.g.score : (this.ev.goal9 || 9000) * q.sk9 * Math.min(1, this.over ? 1 : q.x / this.goal) ** 1.15; }
  key9(q) { if (this.kind === 'trick') return this.pts(q); if (this.kind === 'survive') return q.out ? q.outAt - 1e6 : q.x; return q.done ? 1e6 - q.done : q.x; }
  crash(o) { const g = this.g, r = g.r; if (!o.slick && this.chg.guard(this.me, null)) { r.inv = 1.2; if (o.ice) this.el.shatter(o); else this.stones.remove(this.g.w, o, 'hit'); return; } if (!o.slick) { this.emit('crash', { who: this.me, o }); if (this.me.ch) this.chg.break(this.me, null); } if (o.slick) { this.rx.meet('slick', o.own ? o.own.ix || 1 : 1, 1, r.pos); r.inv = 0.6; g.launch(g.F, true, 0, 13); r.V += 3; return; } r.inv = 1.5; this.me.fx.inv = 1.5; r.V *= 0.6; r.wob = 0.9; g.mult = Math.max(1, g.mult - 2); g.shake = 1; g.knock(1.2); this.hits++; g.audio.splash(1); g.audio.thud(); g.burst(r.pos, 50, 0.35, 7); g.rumble(1); if (o.ice) this.el.shatter(o); else g.ui.toast('Удар о скалу'); }
  finish() { const g = this.g; this.emit('finish', { place: this.me.place }); this.over = true; this.endT = 0; this.sent = false; g.stop = this.me.place === 1 ? 0.35 : 0; g.endLive(); g.ui.finish(this.me.place); if (this.me.place === 1 || this.kind === 'lesson') g.audio.cheer(); g.audio.ring(); g.kick = 1; g.auto2 = true; if (this.me.out) this.endT = 0.8; }
  result() { const g = this.g, T = this.all; if (this.kind === 'trick' || this.kind === 'survive') { const list = [...T].sort((a, b) => this.key9(b) - this.key9(a)).map((q) => ({ name: q.name, id: q.d && q.d.id, me: !!q.me, p: Math.round(this.pts(q)), out: q.out })), place = list.findIndex((q) => q.me) + 1; return { kind: this.kind, list, place, time: this.me.done, score: Math.round(g.score), hits: this.hits, hops: this.hops, passed: this.passed, best: g.best, ev: this.ev }; } T.forEach((q) => { if (!q.done) q.eta = this.t - this.t0 + (this.goal - q.x) / Math.max(12, q.w ? q.w.speed : 20); }); const list = T.map((q) => ({ name: q.name, id: q.d && q.d.id, me: !!q.me, t: q.done || q.eta })).sort((a, b) => a.t - b.t); return { kind: this.kind, list, place: list.findIndex((q) => q.me) + 1, time: this.me.done, score: Math.round(g.score), hits: this.hits, hops: this.hops, passed: this.passed, best: g.best, ev: this.ev }; }
  // ---------- вещи на трассе ----------
  // финишные ворота: два столба воды с полотном света
  arch(x) {
    const g = this.g; if (!this.gate) { const G = (this.gate = new THREE.Group()), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: g.scn.U.uT, uC: { value: V3(1, 0.86, 0.45) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;uniform vec3 uC;void main(){float s=.5+.5*sin(u.x*90.+uT*3.)*sin(u.y*16.-uT*5.);float e=pow(1.-abs(u.x*2.-1.),.35);float a=(.16+.30*s*s)*(1.-u.y*.75)*e;gl_FragColor=vec4(uC*1.6,a);}' }); this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); this.sheet.rotation.y = PI / 2; this.sheet.layers.set(1); G.add(this.sheet); const pm = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.5, emissive: 0xffb02e, emissiveIntensity: 0.35 }), pg = new THREE.CylinderGeometry(0.7, 1.3, 1, 40, 1); this.posts = [0, 1].map(() => { const p = new THREE.Mesh(pg, pm); G.add(p); return p; }); const rg = new THREE.TorusGeometry(2.2, 0.32, 24, 64); this.tops = [0, 1].map(() => { const p = new THREE.Mesh(rg, pm); p.rotation.y = PI / 2; G.add(p); return p; }); g.scene.add(G); }
    this.gate.visible = true; const H = this.T.def.H, wd = this.T.front - this.T.back + 20, mid = (this.T.front + this.T.back) / 2; this.gw = [H, wd]; this.sheet.scale.set(wd, H * 3, 1); this.sheet.position.set(0, H * 1.5, mid); [1, -1].forEach((s, i) => { this.posts[i].scale.set(1, H * 3.2, 1); this.posts[i].position.set(0, H * 1.5, mid + s * wd / 2); this.tops[i].position.set(0, H * 3.2 + 2, mid + s * wd / 2); }); this.gate.userData.x = x;
  }
  draw() { if (!this.on || !this.gate) return; this.side.step(); const x = this.goal, w = this.waves.find((q) => q.lane === 0) || this.waves[0]; this.gate.position.set(x, 0, this.zc + bend(w, x)); this.gate.visible = Math.abs(x - this.g.r.pos.x) < 1300; }
}
const pick3 = (L, x) => (L.length <= 3 ? L : L.filter((q) => q.x1 > x - 170).sort((a, b) => a.x0 - b.x0).slice(0, 3)), key = (q, x) => (q.a !== undefined && q.ty < 6 ? (q.b < x - 60 ? 1e6 : Math.max(0, q.a - x)) : 0);
const seeded = (s) => { let a = s * 48271 % 2147483647 || 1; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };
const UP = V3(0, 1, 0), AX = V3(1, 0, 0), AZ = V3(0, 0, 1), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), bx = V3(), by = V3(), bz = V3(), T1 = V3();
export function basis(F, th, out) { bx.copy(F.X).multiplyScalar(Math.cos(th)).addScaledVector(F.V, Math.sin(th)).normalize(); by.copy(F.N); bz.crossVectors(bx, by).normalize(); by.crossVectors(bz, bx).normalize(); M.makeBasis(bx, by, bz); return out.setFromRotationMatrix(M); }
void inBand; void faceAt; void amb; void ss; void BELL;
