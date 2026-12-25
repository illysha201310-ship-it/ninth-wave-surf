// Переход между направлениями (LaneNavigationSystem). Вода сплошная, поэтому доска едет по ней сама:
// стена → подошва → плоская вода → спина соседней волны → её гребень → её стена. И обратно через свой гребень.
// Координата v на волне: 0 передний край, VF подошва, VL гребень, 1 задний край. Перешёл край: попал на край соседа.
import * as THREE from '../vendor/three.module.js';
import { VF, VL, frame, backAt, inBand, bend, amb } from './wave.js';
import { vOf, fOf } from './ride.js';
import { hAt, runway, CZ } from './arena.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), PI = Math.PI, TAU = PI * 2, NRM = new THREE.Vector3(), OLD = new THREE.Vector3();
export const E0 = 0.004, onBack = (v) => v > VL + 0.003, onFlat = (v) => v < VF - 0.09;

// спина волны и всё, что за гребнем: тянет вниз, вверх заезжаешь на разгоне
export function backCore(r, w, F, steer, dt, o) {
  const tr = 2.6 * o.B.tu * o.m.t; let tg = 0; if (Math.abs(steer) > 0.05) r.thv = damp(r.thv, steer * tr, 11, dt); else { tg = o.full && Math.abs(r.th) > 1.7 ? Math.sign(r.th) * 2.7 : r.th > 0.05 ? 0.42 : r.th < -0.05 ? -0.5 : 0; r.thv = damp(r.thv, clamp((tg - r.th) * 2.6, -tr, tr), 7, dt); }
  if (o.full) { r.th += r.thv * dt; if (r.th > PI) r.th -= TAU; else if (r.th < -PI) r.th += TAU; } else r.th = clamp(r.th + r.thv * dt, -1.25, 1.2); r.edge = damp(r.edge, clamp(r.thv / 2.6, -1, 1) * 0.8, 9, dt); const sn = Math.sin(r.th), cs = Math.cos(r.th), Vt = o.base * 0.9 * o.m.v * (o.up ? 1.12 : 1) * (o.down ? (o.full ? 0.3 : 0.7) : 1);
  r.V += (Vt - r.V) * 0.5 * dt; const gs = -10 * F.V.y * sn * dt; r.V += gs * (gs < 0 ? 0.5 : 0.95); r.V = clamp(r.V, o.base * (o.full ? 0.25 : 0.55), o.base * 2.1); r.x += r.V * cs * dt * F.X.x; r.v += r.V * sn * dt / F.metric;
}

export class Nav {
  constructor(race) { this.race = race; this.g = race.g; this.n = 0; this.q = 0; this.qd = false; }
  reset() { this.n = 0; this.q = 0; this.qd = false; this.cd = 0; this.aim = null; }
  side(w, d) { return this.race.waves.find((q) => q.lane === w.lane + d) || null; }
  // ---------- игрок ----------
  free(steer) { const r = this.g.r, f = fOf(r.v); void steer; return !!this.side(this.g.w, -1) || f > -0.1; }
  back(dt, inp) { // едем по спине
    const g = this.g, r = g.r, w = g.w, F = frame(w, r.x, r.v, g.F), steer = clamp(inp.steer, -1, 1), R = this.race; r.age += dt; r.mode = 'face'; r.slide = damp(r.slide, 0, 8, dt); r.qte = null; g.inTube = false; g.endLive();
    backCore(r, w, F, steer, dt, { full: true, B: g.board, base: g.base, up: inp.up, down: inp.down, m: R.mod(g.kit.mod()) }); r.pos.copy(F.P); g.addOff(); r.nrm = NRM.copy(F.N); w.curl = Math.min(w.curl, r.x - 30);
    if (!inp.jump) r.jh = false; if (Math.random() < dt * 30) g.scn.spray(r.pos.x - 0.8, r.pos.y + 0.05, r.pos.z, r.V * 0.4, 1.5 + Math.random() * 2, CZ, 0.12 + Math.random() * 0.18, 0.6, g.tint()); g.railSpray(Math.abs(r.edge) * 0.7, dt);
    r.tr = (r.tr || 0) + r.V * dt; if (r.tr > 0.6 && r.offT >= r.offD) { r.tr = 0; g.scn.pushTrail(w, r.x - 0.6, r.v, 0.2, g.tint(true), true); }
    if (r.v <= VL + 0.006 && r.th < 0) return this.drop(F, inp); if (r.v >= 1 - E0) this.edge(1);
  }
  // край волны: дальше чужая вода
  edge(d) {
    const g = this.g, r = g.r, w2 = this.side(g.w, d); if (!w2) { if (d > 0) { r.v = Math.min(r.v, 1 - E0); r.th = Math.min(r.th, -0.2); } else { r.v = Math.max(r.v, E0); r.th = Math.max(r.th, 0.25); } r.thv = 0; if (this.race.t - (this.wall || -9) > 4) { this.wall = this.race.t; g.ui.toast('Дальше открытое море'); } return; }
    OLD.copy(r.pos); g.w = w2; g.base = w2.speed; r.v = d > 0 ? E0 * 1.5 : 1 - E0 * 1.5; w2.curl = Math.min(w2.curl, r.x - 40); frame(w2, r.x, r.v, g.F); r.pos.copy(g.F.P); g.glide(OLD, 0.55, 0); r.pos.copy(OLD); this.moved('поплыл');
  }
  moved(how) { const R = this.race; this.n++; R.cross = (R.cross || 0) + (how === 'поплыл' ? 1 : 0); this.g.audio.whoosh(); if (how === 'поплыл') this.g.trick('Перешёл по воде', 180, { quiet: true }); }
  // со спины через гребень на стену
  drop(F, inp) { const g = this.g, r = g.r, sn = Math.sin(r.th), hol = F.c.h > 0.4, vz = clamp(-sn * r.V * 0.62, 3.2, 11); r.v = VL - 0.012; r.vel.set(Math.max(r.V * Math.cos(r.th), g.base * 0.75), (inp && inp.up ? 4.2 : 2.6) + (hol ? 2.5 : 0), vz + (hol ? 3 : 0)); g.goAir(15, 0.9, true); r.air.drop = true; g.fan(F, 60, 1, 1.3); g.audio.jump(0.6); g.kick = Math.max(g.kick || 0, 0.5); g.trick('Через гребень', 160, { quiet: true }); }
  // на гребне держишь вверх: перелетаешь на спину
  wantOver(inp) { return this.race.kind !== 'trick' && inp && inp.steer > 0.35 && !!this.side(this.g.w, 1); }
  over(F) { const g = this.g, r = g.r; r.air.back = true; r.air.aim = null; r.vel.z = -clamp(r.V * Math.sin(Math.max(r.th, 0.3)) * 0.42, 4, 9.5); r.vel.x *= 0.96; void F; }
  slip() { const g = this.g, r = g.r; r.mode = 'face'; r.v = VL + 0.014; r.th = Math.max(r.th, 0.55); r.thv = 0; r.V = Math.max(r.V, g.base * 0.8); g.endLive(); g.fan(g.F, 50, 1, 1); }
  airBack(dt) {
    const g = this.g, r = g.r, a = r.air, w = g.w, zl = r.pos.z - w.Z - bend(w, r.x); if (zl < -w.Eb + 0.5) { const w2 = this.side(w, 1); a.back = false; if (w2) { g.w = w2; g.base = w2.speed; w2.curl = Math.min(w2.curl, r.x - 40); this.moved('поплыл'); } else r.pos.z = w.Z + bend(w, r.x) - w.Eb + 1; return; }
    const h = backAt(w, r.x, r.pos.z), y = h.ok ? h.y : amb(r.x, r.pos.z); r.v = clamp(h.v, VL + 0.01, 1 - E0); a.gap = r.pos.y - y; if (zl > 0.5) { a.gap = 9; return; } if (!(a.t > 0.12 && a.gap <= 0.02 && (r.vel.y < 0 || a.gap < -0.4))) return;
    const st = g.board.st, ns = Math.round(a.spin / PI), nf = Math.round(a.flip / TAU), es = Math.abs(a.spin - ns * PI), ef = Math.abs(a.flip - nf * TAU), imp = clamp(-r.vel.y / 16, 0.15, 1); g.burst(r.pos, 40 + imp * 60 | 0, 0.3, 4 + imp * 6); g.audio.splash(0.4 + imp * 0.4); g.rig.hit(3 + imp * 3);
    if ((es > 1.05 * st || ef > 1.15 * st) && r.inv <= 0) { g.goUnder('Недокрутил', w); return; } this.race.landed(true); g.endChain(); r.landT = 0; r.landV = 0; r.state = 'water'; r.mode = 'face'; r.offT = r.offD; r.th = 0.55; r.thv = 0; r.V = clamp(Math.hypot(r.vel.x, r.vel.z), g.base * 0.85, g.base * 1.6); r.yaw = a.spin - ns * PI + (ns % 2 ? PI : 0);
    const { parts, pts } = g.landName(true); if (parts.length) { const nm = parts.join(' + '); g.trick(nm[0].toUpperCase() + nm.slice(1), pts, { quiet: pts < 100 }); }
  }
  // ---------- броски: Q коротко, Q подержать ----------
  step(dt, inp) {
    const g = this.g, r = g.r, R = this.race; this.cd = Math.max(0, (this.cd || 0) - dt); const can = r.state === 'water' && R.go && !R.over && !r.qte && !r.loop, q = !!inp.hop; if (!can) { this.q = 0; this.qd = q; this.aim = null; return; }
    if (q && !this.qd) this.q = 0.0001; if (q && this.q > 0) { this.q += dt; if (this.q > 0.26) this.aim = this.farAim(inp); }
    if (!q && this.qd && this.q > 0) { const far = this.q > 0.26 && this.aim; this.q = 0; const A = this.aim; this.aim = null; if (far) this.far(A); else if (this.cd <= 0) { if (R.hop(inp.steer > 0.3 ? 1 : inp.steer < -0.3 ? -1 : 0)) this.cd = 1.6; } else g.audio.tone(150, 0.1, 0.1, 'square'); } this.qd = q;
  }
  // куда унесёт дальний бросок: через направление, если оно есть, иначе вперёд через седловину
  farAim(inp) {
    const g = this.g, w = g.w, R = this.race, d = inp.aimLane ?? (inp.steer > 0.3 ? 1 : inp.steer < -0.3 ? -1 : 0), t = d ? w.lane + 2 * d : w.lane, w2 = R.waves.find((q) => q.lane === clamp(t, -1, 1)) || w, k = clamp((this.q - 0.26) / 0.7, 0, 1), T = w2 === w ? 1.5 + 0.8 * k : 1.7 + 0.12 * Math.abs(w2.lane - w.lane) + 0.5 * k; return { w: w2, T, k, x: g.r.pos.x + Math.max(g.r.V, g.base) * 1.12 * T, f: 0.6, cost: 30, ok: R.me.pow ? R.me.pow.can(30) : true };
  }
  far(A) {
    const g = this.g, r = g.r, R = this.race; if (!A.ok || (R.me.pow && !R.me.pow.spend(30))) { g.ui.toast('Мало силы для дальнего броска'); return false; } const w = g.w, v = Math.max(r.V, g.base) * 1.12, a = R.arc(r.pos, v, clamp(fOf(r.v), 0, 1), w, A.w, A.f, A.T); if (!a) return false;
    g.endLive(); r.mode = 'face'; r.slide = r.fling = 0; r.offT = r.offD; r.vel.set(v, a.vy, (a.z1 - a.z0) / a.T); g.sheet(2); g.dent(1.1); g.fan(g.F, 160, 1, 2); g.crown(1); g.audio.jump(1); g.audio.noise(200, 2400, 1, 0.6, 'bandpass', 1.4); g.kick = 1.2; g.shake = Math.max(g.shake, 0.5); g.goAir(a.g, a.T, true); r.air.hop = { w0: w, dir: Math.sign(A.w.lane - w.lane), lip: 1, far: true, y: 0 }; g.w = A.w; g.base = A.w.speed; r.V = v; R.hops++; this.moved('бросок'); if (R.arts && R.arts.includes('aeol')) R.me.fx.glide = Math.max(R.me.fx.glide, a.T + 0.8); return true;
  }
  // подсказка: где вода живее впереди
  best(w, x) { let b = null, s0 = this.score(w, x); for (const q of this.race.waves) if (Math.abs(q.lane - w.lane) === 1) { const s = this.score(q, x); if (s > s0 + 0.22 && (!b || s > b.s)) b = { w: q, s }; } return b; }
  score(w, x) { let s = 0; for (let d = 60; d < 300; d += 40) s += Math.min(1, hAt(w, x + d)); return s / 6; }
}
export { runway, hAt, inBand };
