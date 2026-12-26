// Переход между направлениями (LaneNavigationSystem). Вода сплошная, поэтому доска едет по ней сама:
// стена → подошва → плоская вода → спина соседней волны → её гребень → её стена. И обратно через свой гребень.
// Координата v на волне: 0 передний край, VF подошва, VL гребень, 1 задний край. Край одной волны и край соседней это одна и та же точка воды,
// поэтому переход ничего не двигает: ни рывка, ни подтягивания. Купол круглый, через гребень доска просто переезжает.
import * as THREE from '../vendor/three.module.js';
import { VF, VL, frame, newFrame, faceAt, backAt, inBand, bend, amb, point } from './wave.js';
import { vOf, fOf, adv, notch, big, fwd, dive } from './ride.js';
import { hAt, runway, CZ } from './arena.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), PI = Math.PI, TAU = PI * 2, NRM = new THREE.Vector3(), OLD = new THREE.Vector3();
const F9 = newFrame();
// v на соседней волне для точки, которая вышла за край своей. d: 1 через спину назад, -1 через подошву вперёд
export function across(F, w2, x, v, d) { const m = frame(w2, x, d > 0 ? 0.004 : 0.996, F9).metric, o = Math.max(0, d > 0 ? v - 1 : -v) * F.metric / m; return d > 0 ? o : 1 - o; }
// вода под доской поменяла форму: доска остаётся на своём месте в море, а не едет вместе с сеткой волны
const H9 = new THREE.Vector3();
// метка живёт один шаг: подбросило, унесло, сел в другом месте, и старая метка уже не тянет назад
export const mark = (w, r, n) => { point(w, r.x, r.v, H9); r.zw = w; r.zl = H9.z - w.Z; r.zn = n; };
export function hold(w, r, n) { if (r.zw !== w || n - r.zn !== 1) return; point(w, r.x, r.v, H9); const d = r.zl - (H9.z - w.Z); if (Math.abs(d) < 0.01 || Math.abs(d) > 30) return; const z = w.Z + r.zl, q = r.v > VL ? backAt(w, r.x, z) : faceAt(w, r.x, z); if (q.ok && q.c.h < 0.3) r.v = r.v > VL ? Math.max(q.v, VL + 0.004) : Math.min(q.v, VL - 0.001); }
export const E0 = 0.004, onBack = (v) => v > VL + 0.003, onFlat = (v) => v < VF - 0.09;

// спина волны и всё, что за гребнем: тянет вниз, вверх заезжаешь на разгоне
export function backCore(r, w, F, steer, dt, o) {
  const tr = 2.6 * o.B.tu * o.m.t; let tg = 0; if (Math.abs(steer) > 0.05) r.thv = damp(r.thv, steer * tr * (o.full ? notch(r.th, steer) : 1), o.full ? 8 : 11, dt); else if (o.full) r.thv = damp(r.thv, 0, 8, dt); /* отпустил руль: доска держит курс */ else { tg = r.th > 0.05 ? 0.42 : r.th < -0.05 ? -0.5 : 0; r.thv = damp(r.thv, clamp((tg - r.th) * 2.6, -tr, tr), 7, dt); }
  if (o.full) { r.th += r.thv * dt; if (r.th > PI) r.th -= TAU; else if (r.th < -PI) r.th += TAU; } else r.th = clamp(r.th + r.thv * dt, -1.25, 1.2); r.edge = damp(r.edge, clamp(r.thv / 2.6, -1, 1) * 0.8, 9, dt); const sn = Math.sin(r.th), cs = Math.cos(r.th), Vt = o.base * 0.9 * o.m.v * (o.up ? 1.12 : 1) * (o.down ? (o.full ? 0.3 : 0.7) : 1);
  r.V += (Vt - r.V) * 0.5 * dt; const gs = -10 * F.V.y * sn * dt; r.V += gs * (gs < 0 ? 0.5 : 0.95); r.V = clamp(r.V, o.base * (o.full ? 0.25 : 0.55), o.base * 2.1); r.kz = damp(r.kz || 1, big(w, F.c), 3, dt); dive(r, w, F, sn, dt); r.x += r.V * cs * dt * F.X.x * fwd(r.kz) * (1 + 0.2 * (r.dv || 0)); adv(r, r.V * sn * dt * r.kz, F, w);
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
    if (this.leap(F, inp, dt)) return; if (Math.random() < dt * 30) g.scn.spray(r.pos.x - 0.8, r.pos.y + 0.05, r.pos.z, r.V * 0.4, 1.5 + Math.random() * 2, CZ, 0.12 + Math.random() * 0.18, 0.6, g.tint()); g.railSpray(Math.abs(r.edge) * 0.7, dt);
    r.tr = (r.tr || 0) + r.V * dt; if (r.tr > 0.6 && r.offT >= r.offD) { r.tr = 0; g.scn.pushTrail(w, r.x - 0.6, r.v, 0.2, g.tint(true), true); }
    if (r.v <= VL + 0.004 && r.th < 0) { if (F.c.h > 0.3) return this.drop(F, inp); r.v = VL - 0.004; this.g.trick('Через гребень', 120, { quiet: true }); } if (r.v >= 1) this.edge(1);
  }
  // прыжок со спины: Space зажал и отпустил
  leap(F, inp, dt) { const g = this.g, r = g.r; if (inp.jump && !r.jh) r.charge = Math.min(1, r.charge + dt * 1.9); if (inp.jump) return false; r.jh = false; if (!(r.charge > 0)) return false; const p = r.charge; r.charge = 0; const vz = -Math.sin(r.th) * r.V * 0.8 * Math.max(0.3, -F.V.z); g.launch(F, false, p); if (r.state !== 'air') return false; r.air.back = true; r.air.aim = null; r.vel.z = vz; return true; }
  // край волны: дальше чужая вода
  edge(d) {
    const g = this.g, r = g.r, w2 = this.side(g.w, d); if (!w2) { if (d > 0) { r.v = Math.min(r.v, 1); r.th = damp(r.th, Math.min(r.th, -0.15), 6, 1 / 60); } else { r.v = Math.max(r.v, 0); r.th = damp(r.th, Math.max(r.th, 0.15), 6, 1 / 60); } r.thv *= 0.8; if (this.race.t - (this.wall || -9) > 4) { this.wall = this.race.t; g.ui.toast('Дальше открытое море'); } return; }
    r.v = across(g.F, w2, r.x, r.v, d); g.w = w2; g.base = w2.speed; w2.curl = Math.min(w2.curl, r.x - 46); frame(w2, r.x, r.v, g.F); this.moved('поплыл');
  }
  moved(how) { const R = this.race; this.n++; R.cross = (R.cross || 0) + (how === 'поплыл' ? 1 : 0); this.g.audio.whoosh(); if (how === 'поплыл') this.g.trick('Перешёл по воде', 180, { quiet: true }); }
  // со спины через гребень на стену
  drop(F, inp) { const g = this.g, r = g.r, sn = Math.sin(r.th), hol = F.c.h > 0.4, vz = clamp(-sn * r.V * 0.62, 3.2, 11); r.v = VL - 0.012; r.vel.set(Math.max(r.V * Math.cos(r.th), g.base * 0.75), (inp && inp.up ? 4.2 : 2.6) + (hol ? 2.5 : 0), vz + (hol ? 3 : 0)); g.goAir(15, 0.9, true); r.air.drop = true; g.fan(F, 60, 1, 1.3); g.audio.jump(0.6); g.kick = Math.max(g.kick || 0, 0.5); g.trick('Через гребень', 160, { quiet: true }); }
  // на гребне держишь вверх: перелетаешь на спину
  wantOver(inp) { return !!inp && inp.steer > 0.35; } // гребень пускает на любой волне: и на одиночной, и на трюковой
  // козырёк трубы: подержал вверх, доска прошивает его и уходит на спину
  pierce() { const g = this.g, r = g.r, old = r.pos.clone(); g.endLive(); g.inTube = false; r.pushT = 0; r.v = VL - 0.004; r.th = 0.9; r.thv = 0; r.V = Math.max(r.V, g.base * 0.95); const F = frame(g.w, r.x, r.v, g.F); r.pos.copy(F.P); g.glide(old, 0.3, 0.6); g.launch(F, true, 0.35); if (r.state === 'air') this.over(F); g.trick('Сквозь козырёк', 260, { quiet: true }); }
  over(F) { const g = this.g, r = g.r; r.air.back = true; r.air.aim = null; r.vel.z = -clamp(r.V * Math.sin(Math.max(r.th, 0.3)) * 0.42, 4, 9.5); r.vel.x *= 0.96; void F; }
  slip() { const g = this.g, r = g.r; r.mode = 'face'; r.v = VL + 0.014; r.th = Math.max(r.th, 0.55); r.thv = 0; r.V = Math.max(r.V, g.base * 0.8); g.endLive(); g.fan(g.F, 50, 1, 1); }
  airSide(w, r) { const zl = r.pos.z - w.Z - bend(w, r.x), n = this.side(w, zl < 0 ? 1 : -1); if (!n || inBand(n, r.x, r.pos.z) === null) return false; this.g.w = n; this.g.base = n.speed; n.curl = Math.min(n.curl, r.x - 46); r.air.back = zl > 0; r.air.aim = null; this.moved('перелетел'); return true; }
  airBack(dt) {
    const g = this.g, r = g.r, a = r.air, w = g.w, zl = r.pos.z - w.Z - bend(w, r.x); if (zl < 0 && inBand(w, r.x, r.pos.z) === null) { const w2 = this.side(w, 1); a.back = false; if (w2) { g.w = w2; g.base = w2.speed; w2.curl = Math.min(w2.curl, r.x - 46); this.moved('поплыл'); } else { a.back = true; r.pos.z += 1; r.vel.z = Math.max(0, r.vel.z); } return; }
    const h = backAt(w, r.x, r.pos.z), y = h.ok ? h.y : amb(r.x, r.pos.z); r.v = clamp(h.v, VL + 0.01, 1 - E0); a.gap = r.pos.y - y; if (zl > 0.5) { a.back = false; return; } if (!(a.t > 0.12 && a.gap <= 0.02 && (r.vel.y < 0 || a.gap < -0.4))) return;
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
    const g = this.g, w = g.w, R = this.race, d = inp.aimLane ?? (inp.steer > 0.3 ? 1 : inp.steer < -0.3 ? -1 : 0), top = Math.max(...R.waves.map((q) => q.lane)), t = d ? w.lane + 2 * d : w.lane, w2 = R.waves.find((q) => q.lane === clamp(t, -top, top)) || w, k = clamp((this.q - 0.26) / 0.7, 0, 1), T = w2 === w ? 1.5 + 0.8 * k : (1.7 + 0.12 * Math.abs(w2.lane - w.lane) + 0.5 * k) * R.farTo(w, w2); return { w: w2, T, k, x: g.r.pos.x + Math.max(g.r.V, g.base) * 1.12 * T, f: 0.6, cost: 30, ok: R.me.pow ? R.me.pow.can(30) : true };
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
