// Встречи стихий (ElementalInteractionSystem). Общее поле воды (field.js) сообщает, что с чем столкнулось, здесь решается, что из этого выйдет.
// Новая встреча: строка в MEETS и, если нужно, ветка в step(). Встреча двух РАЗНЫХ гонщиков стоит дороже.
import { frame, newFrame, VF, VL } from './wave.js';
import { vOf, fOf } from './ride.js';
import { CZ } from './arena.js';
const R0 = Math.random, R1 = () => R0() * 2 - 1, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const J9 = new THREE.Vector3();
export const MEETS = {
  steam: { a: 'fire', b: 'water', name: 'Пар', pts: 260, txt: 'Огонь и лёд. В пару тебя не видят прицелы, а прыжок уносит выше' },
  cloud: { a: 'bolt', b: 'water', name: 'Заряженное облако', pts: 420, txt: 'Молния попала в пар. Облако само бьёт тех, кто рядом' },
  hotriver: { a: 'fire', b: 'water', name: 'Горячая река', pts: 300, txt: 'Течение подхватило огонь и несёт его вперёд' },
  wire: { a: 'bolt', b: 'water', name: 'Живой провод', pts: 300, txt: 'Течение тащит заряд дальше, чем он дошёл бы сам' },
  crack: { a: 'bolt', b: 'water', name: 'Лёд лопнул', pts: 320, txt: 'Лёд не проводит ток: он взрывается осколками под теми, кто на нём' },
  burst: { a: 'earth', b: 'fire', c: 'water', name: 'Паровой взрыв', pts: 520, txt: 'Раскалённый камень залила вода. Скала взлетает на воздух' },
  rod: { a: 'earth', b: 'bolt', name: 'Громоотвод', pts: 340, txt: 'Молния выбирает высокую скалу и заряжает её' },
  meteor: { a: 'earth', b: 'fire', name: 'Метеор', pts: 480, txt: 'Брошен раскалённый камень: он падает взрывом' },
  slick: { a: 'earth', b: 'water', name: 'Ледяная горка', pts: 380, txt: 'Скала во льду не бьёт, а подбрасывает' },
  drown: { a: 'earth', b: 'water', name: 'Камни под водой', pts: 260, txt: 'Поднятая вода накрыла скалы: дорога свободна' },
  rapids: { a: 'earth', b: 'water', name: 'Быстрина', pts: 280, txt: 'Стена сжала течение, и по краю оно вдвое быстрее' },
  icetube: { a: 'water', b: 'water', name: 'Ледяная труба', pts: 300, txt: 'Внутри быстрее всех, но любой трюк срывает доску' },
  firecrest: { a: 'fire', b: 'wind', name: 'Огненный гребень', pts: 320, txt: 'Ветер на кромке раздул жар: вылет вдвое длиннее' },
  zapcol: { a: 'bolt', b: 'water', name: 'Молния в столбе', pts: 450, txt: 'Столб поднялся из заряженной воды и бьёт током' },
  flash: { a: 'bolt', b: 'fire', name: 'Вспышка', pts: 420, txt: 'Разряд ударил в кипящую воду: пар взрывается кругом' },
  whirl: { a: 'fire', b: 'wind', name: 'Огненный смерч', pts: 500, txt: 'Смерч прошёл по горящей воде и загорелся' },
};
export class Reactions {
  constructor(race) { this.race = race; this.g = race.g; this.F = newFrame(); this.last = {}; this.found = {}; }
  reset() { this.last = {}; this.found = {}; }
  who(ix) { return ix ? this.race.all.find((q) => q.ix === ix) || null : null; }
  // записать встречу. by, wi: номера тех, чьи силы встретились
  meet(id, by, wi, P) {
    const R = this.race, g = this.g, M = MEETS[id], t = R.t; if (t - (this.last[id] ?? -9) < 2.5) return false; this.last[id] = t; R.emit('meet', { id, who: this.who(by), by: this.who(wi), P: P && P.clone ? P.clone() : null }); const mine = by === 1 || wi === 1; if (P && !mine && Math.abs(P.x - g.r.pos.x) > 120) return true; const two = by && wi && by !== wi;
    if (mine) { this.found[id] = (this.found[id] || 0) + 1; g.trick(two ? `${M.name}. Вдвоём` : M.name, M.pts * (two ? 1.4 : 1), { note: 'сочетание' }); g.addFlow(two ? 0.12 : 0.07); if (g.ui.meet) g.ui.meet(id); } return true;
  }
  hit(q, k, T, by, o) { const ok = this.race.slow(q, k, T, { ...o, by }); if (ok && by === 1 && !q.me) this.race.landedHit(q); if (ok) { const b = q.me ? this.race.g.body : q.body; if (b && b.jolt) b.jolt(J9.set(-0.7, 0.5, Math.random() < 0.5 ? -0.8 : 0.8), 2 + 3 * k); } return ok; }
  step(dt) {
    const R = this.race, g = this.g, fd = R.field;
    for (const e of fd.ev) { const w = R.waves.find((q) => q.lane === e.l); if (!w) continue; const P = frame(w, e.x, clamp(e.v, 0, 1), this.F).P.clone();
      if (e.t === 'steam') { if (this.meet('steam', e.a, e.b, P)) g.audio.at(P, () => g.audio.noise(3000, 700, 1.4, 0.6, 'highpass')); R.wx.push('steam', 0.05 * e.p); for (let i = 0; i < Math.min(24, 6 * e.p); i++) g.scn.spray(P.x + R1() * 9, P.y + 0.5, P.z + R1() * 5, 0, 2 + R0() * 3, CZ, 1.6 + R0() * 2, 1.9, VAPOR, 0.2, -0.7, 1.6); }
      else if (e.t === 'crack') { fd.calm(w, e.x, e.v, 16, 0.3, 'T', 0); this.meet('crack', e.a, e.b, P); g.audio.at(P, () => { g.audio.noise(7000, 1800, 0.6, 0.7, 'highpass'); g.audio.tone(1900, 0.25, 0.2, 'triangle', 0, 500); }); for (let i = 0; i < 70; i++) g.scn.spray(P.x + R1() * 12, P.y + 0.4, P.z + R1() * 5, R1() * 9, 5 + R0() * 9, CZ + R1() * 9, 0.1 + R0() * 0.3, 1.1, ICE, 1, 14, 0); for (const q of R.all) if (q.w === w && !q.air && q.ix !== e.a && Math.abs(q.x - e.x) < 14) this.hit(q, 0.24, 1, e.a, { spin: true }); }
      else if (e.t === 'cloud') { if (R.t - (this.cl || -9) < 0.55) continue; this.cl = R.t; const T0 = P.clone(); T0.y += 9; const v = R.all.filter((q) => !q.air && !q.out && q.ix !== e.a && q.fx.inv <= 0 && q.pos.distanceTo(P) < 20)[0], B = v ? v.pos : P; R.el.bolt(() => T0, () => B, 0.25, 1.1); g.audio.at(P, () => g.audio.noise(5000, 300, 0.3, 0.7, 'highpass')); this.meet('cloud', e.a, 0, P); if (v) this.hit(v, 0.2, 0.9, e.a, { spin: true }); fd.calm(w, e.x, e.v, 8, 0.2, 'Q', 0.4); } }
    fd.ev.length = 0;
    // камни: горячее встретило воду, лёд или поднятый вал
    for (const w of R.waves) for (const o of [...w.obs]) { if (o.ice || Math.abs(o.x - g.r.pos.x) > 260) continue; if (o.hot > 0.55 && (o.cold || o.sub > 0.35)) { const P = frame(w, o.x, vOf(o.f), this.F).P.clone(); this.burst(w, o, P, o.by || 0, o.sub > 0.35 ? o.subBy || 0 : fd.at(w, o.x, vOf(o.f)).own); } else if (o.sub > 0.6 && !o.dr) { o.dr = true; if (o.subBy === 1) this.meet('drown', 1, o.own || 0); } }
    this.k9 = (this.k9 || 0) + dt; for (const q of R.all) this.touch(q, dt);
  }
  burst(w, o, P, by, wi) { const R = this.race, g = this.g; R.stones.remove(w, o, 'hot'); this.meet('burst', by, wi, P); R.field.paint(w, o.x, vOf(o.f), 16, 0.34, 'S', 1); g.shake = Math.max(g.shake, 0.8 * clamp(1 - g.r.pos.distanceTo(P) / 60, 0, 1)); g.audio.at(P, () => { g.audio.noise(400, 40, 1.4, 1.1, 'lowpass'); g.audio.noise(4000, 700, 1, 0.7, 'highpass'); }); for (let i = 0; i < 90; i++) { const a = R0() * 6.28, k = R0(); g.scn.spray(P.x, P.y + 1, P.z, Math.cos(a) * 12 * k, 6 + 14 * R0(), CZ + Math.sin(a) * 12 * k, 0.6 + R0() * 1.4, 1.5, null, 0.4, 5, 1); } for (const q of R.all) if (!q.air && !q.out && q.pos.distanceTo(P) < 9) R.el.lift(q, 13, by || wi, true); }
  // вода и доска: то же правило для игрока и соперников
  touch(q, dt) {
    const e = q.fx; e.steam = Math.max(0, (e.steam || 0) - dt); if (!q.w || q.air || q.out || q.done || q.r.v === undefined) return; const R = this.race, g = this.g, c = R.field.at(q.w, q.x, q.r.v), el = q.pow ? q.pow.el : q.el, mine = c.own === q.ix, base = q.w.speed;
    if (c.T < -0.34) { const tube = (q.me ? g.F : q.F).c.h > 0.5; if (tube) { e.iced = 0.3; q.V += base * 0.22 * dt; if (q.me) this.meet('icetube', c.own || 1, 1); } if (mine || el === 'water' || el === 'ice') { e.up = Math.max(e.up, 0.2); q.V += 2.4 * dt; } else if (this.hit(q, 0.08, 1.3, c.own, { slip: true }) && q.me) g.ui.toast('Лёд! Держит только прыжок'); }
    else if (c.T > 0.42) { if (mine || el === 'fire') { if (q.pow) q.pow.e += 0.03 * dt; } else if (this.hit(q, 0.14, 1, c.own) && q.me) g.ui.toast('Кипяток: объезжай или прыгай'); if (Math.abs(c.U) > 0.25) this.meet('hotriver', c.own, 0, q.pos); if (q.w.list && q.me && fOf(q.r.v) > 0.78 && this.windy(q)) e.crest = 0.4; }
    if (c.Q > 0.3 && c.T > -0.3) { if (mine || el === 'bolt') { if (q.pow) q.pow.e += 0.05 * dt; q.V += 1.6 * dt; } else if (this.hit(q, 0.15, 0.8, c.own, { spin: true }) && q.me) g.ui.toast('Вода под током'); if (Math.abs(c.U) > 0.25) this.meet('wire', c.own, 0, q.pos); }
    if (c.S > 0.28) { if (e.steam <= 0 && q.me && !this.sT) { this.sT = true; g.ui.toast('Пар прячет тебя. Прыгни: он понесёт'); } e.steam = 0.35; }
    if (Math.abs(c.U) > 0.08) { const a = c.U > 0 ? c.U * 0.5 : c.U * 0.7; q.V = c.U > 0 ? Math.max(q.V, Math.min(q.V + base * a * dt, base * 1.6)) : q.V + base * a * dt; if (q.me && c.U > 0.72 && this.stoneBy(q)) this.meet('rapids', this.stoneBy(q), 0); }
    if (q.me) { const on = c.U > 0.3; g.flowIn = on ? 1 : 0; if (on) { this.sU = (this.sU || 0) + dt; if (R0() < dt * 60) g.scn.spray(q.pos.x + R0() * 3 - 1, q.pos.y + 0.1, q.pos.z, q.V * 0.7, 0.8 + R0(), CZ, 0.05, 0.6, g.scn.U.uGlowC.value, 0.9, 2, 0); if (this.sU > 0.25 && !this.sS) { this.sS = true; g.audio.whoosh(); g.trick('Течение', 90, { quiet: true }); } } else { this.sU = 0; this.sS = false; } this.c = { ...c }; }
  }
  windy(q) { const W = q.w.list.find((k) => q.x < k.b); return (W && W.K.wind) || this.race.wx.wind > 1.2; }
  stoneBy(q) { for (const o of q.w.obs) if (o.own && !o.ice && Math.abs(o.x - q.x) < 14 && (o.own.ix || 0)) return o.own.ix; return 0; }
}
import * as THREE from '../vendor/three.module.js';
const ICE = new THREE.Vector3(0.75, 0.95, 1.1), VAPOR = new THREE.Vector3(1.08, 1.1, 1.12); void VF; void VL;
