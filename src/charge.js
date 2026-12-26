// Зарядка, срыв, щит, печать и обманка (ChargeSystem). Одни правила для игрока и соперников.
// Стадии: подготовка (первые 0.25 с) → концентрация → накопление → применение → последствия. Пока копишь, тебя видно и можно сорвать.
import * as THREE from '../vendor/three.module.js';
import { frame, newFrame, VF, VL } from './wave.js';
import { vOf, fOf } from './ride.js';
import { CZ } from './arena.js';
import { EL } from './abilities.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), R0 = Math.random, R1 = () => R0() * 2 - 1, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F9 = newFrame(), P8 = V3(), P9 = V3();
export const ULT_T = 1.6; // полная зарядка главной силы, с
export const SPARE = [ // три приёма, общие для всех стихий
  { id: 'shield', name: 'Щит', key: 'E', cost: 12, cd: 6, txt: 'Держит один удар. Поднял в последний миг: удар вернётся хозяину' },
  { id: 'seal', name: 'Печать', key: 'R', cost: 16, cd: 9, txt: 'Ловушка на воде за тобой. Сработает под первым, кто наедет' },
  { id: 'bait', name: 'Обманка', key: 'F', cost: 12, cd: 11, txt: 'Ложный заряд там, куда целишься. Соперники тратят на него силы' },
];
const RC = { fire: 2, water: 1, bolt: 3, earth: 5, ice: 1, wind: 4, tide: 4 }, COL = (el) => new THREE.Color(EL[el] ? EL[el].col : '#7ff0e0');
const PERFECT = 0.3, SHT = 1.0;
// светящийся шар: заряд в ладонях, обманка или щит (uK: 0 заряд, 1 щит)
const ball = (scene, shield) => { const u = { uC: { value: new THREE.Color() }, uT: { value: 0 }, uK: { value: 0 }, uH: { value: 0 } }, m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: shield ? THREE.DoubleSide : THREE.FrontSide, uniforms: u, vertexShader: 'varying vec3 n,p,q;void main(){q=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: shield
  ? 'varying vec3 n,p,q;uniform vec3 uC;uniform float uT,uK,uH;void main(){float f=1.-abs(dot(normalize(n),normalize(p))),w=sin(q.y*9.-uT*7.+sin(q.x*5.+uT*2.)*1.4)*.5+.5;float a=pow(f,2.2)*1.1+w*w*w*.16+uH*.8;gl_FragColor=vec4(mix(uC*1.5,vec3(1.),pow(f,5.)*.7+uH*.6),a*uK);}'
  : 'varying vec3 n,p,q;uniform vec3 uC;uniform float uT,uK,uH;void main(){float f=max(0.,dot(normalize(n),normalize(-p))),w=sin(q.x*6.+uT*9.)*sin(q.y*7.-uT*8.)*sin(q.z*6.+uT*7.);float c=pow(f,3.);gl_FragColor=vec4(mix(uC*1.8,vec3(1.6),smoothstep(.55,1.,c+w*.12)),(pow(f,1.4)*.8+w*.1)*uK);}' })); m.layers.set(1); m.renderOrder = 8; m.visible = false; m.frustumCulled = false; scene.add(m); return { m, u, on: false }; };
export class Charge {
  constructor(race) { this.race = race; race.bus.on('cast', (e) => this.dodge(e)); this.g = race.g; this.seals = []; this.baits = []; this.stat = { broke: 0, lost: 0, block: 0, counter: 0, seal: 0, bait: 0 }; }
  init() { if (this.orbs) return; this.orbs = []; this.shs = Array.from({ length: 4 }, () => ball(this.g.scene, true)); }
  meshes() { this.init(); return [...this.orbs, ...this.shs].map((q) => q.m); }
  reset() { this.seals = []; this.baits = []; for (const k in this.stat) this.stat[k] = 0; for (const q of this.race.all) { q.ch = null; q.sh = null; q.cd3 = [0, 0, 0]; } if (this.orbs) for (const m of this.meshes()) m.visible = false; }
  el(q) { return (q.pow && q.pow.el) || q.el || 'water'; }
  say(q, f) { const g = this.g; if (q.me) f(g.audio); else g.audio.at(q.pos, () => f(g.audio)); }
  // ---------- заряд ----------
  start(q, i, T, done) {
    const R = this.race, el = this.el(q), w = q.w, ult = i === 3; q.ch = { i, el, k: 0, t: 0, T, done, ult, step: 0 }; if (w && ult && el === 'water') { const s = R.shape.add(w, q.x + 6, 26, 0.16, 9, T); s.at = () => q.x + 6; q.ch.sw = s; }
    this.say(q, (a) => { a.tone(90, T * 0.9, ult ? 0.4 : 0.22, el === 'bolt' ? 'sawtooth' : 'triangle', 0, ult ? 520 : 380); a.noise(300, 2400, T, 0.25, 'bandpass', 1.6); });
    if (!q.me && ult) this.g.ui.foeCast(q, 'Копит силу. Сорви!', EL[el] ? EL[el].col : '#fff');
  }
  end(q) { const c = q.ch; if (!c) return; this.race.epic.let(q, false); if (c.sw) c.sw.T = Math.min(c.sw.T, c.sw.t + 1.4); q.ch = null; }
  // срыв: сила теряется, вода отдаёт её хозяину в лицо
  break(q, by) {
    const c = q.ch, R = this.race, g = this.g; if (!c || c.t < 0.12 || (q.me && c.bend)) return; const k = c.k; this.end(q); if (q.me) g.aim.stop(true); if (q.pow) { q.pow.spend(Math.min(q.pow.e * 100, q.pow.cost(c.i) * (c.ult ? 45 : 60))); q.pow.cd[c.i] = q.pow.cd0[c.i] = Math.max(q.pow.cd[c.i], 3); } else q.ult = 0.4;
    this.burst(q.pos, c.el, 0.5 + k); q.fx.spin = Math.max(q.fx.spin, 0.5 + 0.5 * k); q.fx.sT = Math.max(q.fx.sT, 0.8 + k); q.fx.sK = Math.max(q.fx.sK, 0.2); this.say(q, (a) => { a.tone(520, 0.5, 0.35, 'sawtooth', 0, 60); a.noise(3000, 200, 0.6, 0.7, 'lowpass'); }); R.emit('break', { who: q, by });
    if (by && by.me && !q.me) { this.stat.broke++; g.trick('Сорвал заряд', 520, { note: c.ult ? 'главная сила' : 'стихия' }); if (by.pow) by.pow.e += 0.16; g.audio.cheer(); } else if (q.me) { this.stat.lost++; g.ui.toast(by && by.name ? `${by.name}: заряд сорван` : 'Заряд сорван'); } if (by && !by.me && by.pow) by.pow.e += 0.1;
  }
  // ---------- щит ----------
  can(q, i) { return q.pow && !q.out && !q.done && q.cd3[i] <= 0 && q.pow.can(SPARE[i].cost); }
  use(q, i, p) { const g = this.g; if (!this.can(q, i)) { if (q.me) { g.audio.tone(170, 0.09, 0.1, 'square'); if (g.ui.deny3) g.ui.deny3(i, q.cd3[i] > 0 ? 'cd' : 'e'); } return false; } const ok = i === 0 ? this.shield(q) : i === 1 ? this.seal(q) : this.bait(q, p); if (!ok) return false; q.pow.spend(SPARE[i].cost); q.cd3[i] = SPARE[i].cd * (i && q.me && this.race.arts && this.race.arts.includes('thread') ? 0.67 : 1); (this.race.log ||= []).push([+this.race.t.toFixed(2), q.ix, SPARE[i].id]); this.race.emit('spare', { who: q, id: SPARE[i].id }); return true; }
  shield(q) { q.sh = { t: 0, h: 0 }; this.say(q, (a) => { a.tone(520, 0.35, 0.2, 'sine', 0, 880); a.noise(1800, 600, 0.3, 0.3, 'bandpass', 3); }); return true; }
  // удар пришёл. true: щит принял
  guard(q, by) {
    const s = q.sh, R = this.race, g = this.g; if (!s || s.used) return false; s.used = true; s.h = 1; const el = this.el(q), exact = s.t < PERFECT * (q.me && R.arts && R.arts.includes('eye') ? 2 : 1); this.say(q, (a) => { a.tone(exact ? 1320 : 660, 0.4, 0.3, 'triangle', 0, exact ? 1980 : 400); a.noise(4000, 900, 0.3, 0.6, 'highpass'); }); q.fx.inv = Math.max(q.fx.inv, 0.7); if (q.me) g.r.inv = Math.max(g.r.inv, 0.5);
    if (q.pow) q.pow.e += exact ? 0.2 : 0.06; if (q.me) { g.trick(exact ? 'Отбил в последний миг' : 'Щит выдержал', exact ? 620 : 160, { note: exact ? 'удар вернулся' : '' }); this.stat[exact ? 'counter' : 'block']++; if (exact) { g.stop = 0.06; g.kick = 0.8; } }
    if (exact && by && by !== q && !by.out && by.w) { this.back(q, by, el); } R.emit(exact ? 'counter' : 'block', { who: q, by }); return true;
  }
  back(q, by, el) { const R = this.race, E = R.el; R.log && R.log.push([+R.t.toFixed(2), q.ix, 'ответ', by.ix]); if (el === 'water') E.lift(by, 9, q.ix, true); else if (el === 'earth') { R.stones.raise(by.w, by.x + 13, clamp(fOf(by.r.v), 0.08, 0.92), 0.9, { T: 4, own: q }); R.rx.hit(by, 0.14, 0.8, q.ix, { force: true }); } else { if (el === 'fire' && !by.air) R.field.paint(by.w, by.x + 4, by.r.v, 7, 0.16, 'T', 0.9, q.ix); if (el === 'bolt') E.bolt(() => q.pos, () => by.pos, 0.35, 1.4); R.rx.hit(by, 0.22, 1, q.ix, { spin: true, sky: true, force: true }); } }
  // ---------- печать ----------
  seal(q) { if (!q.w || q.air || (q.me && this.g.r.state !== 'water')) return false; const mine = this.seals.filter((s) => s.own === q); if (mine.length > 1) this.drop(mine[0]); const el = this.el(q), s = { w: q.w, x: q.x - 4, v: q.r.v, own: q, el, t: 0, p: this.race.el.ring(q.w, q.x - 4, q.r.v, 3, 1e9, RC[el] || 4) }; s.p.k = q.me ? 0.55 : 0.4; this.seals.push(s); this.say(q, (a) => a.tone(240, 0.3, 0.2, 'sine', 0, 160)); return true; }
  drop(s) { s.w.pat = s.w.pat.filter((p) => p !== s.p); this.seals = this.seals.filter((k) => k !== s); }
  spring(s, q) {
    const R = this.race, E = R.el, o = s.own, x = s.x, v = s.v, w = s.w; this.drop(s); R.emit('seal', { who: q, by: o }); if (o.me) { this.stat.seal++; this.g.trick('Печать сработала', 420, { note: q.name }); }
    if (q.ch) this.break(q, o); if (this.guard(q, o)) return; if (s.el === 'fire') E.geyser(o, w, x + 5, v, 6, 12, 0.02); else if (s.el === 'water') { R.field.paint(w, x + 8, v, 14, 0.22, 'T', -0.95, o.ix); E.lift(q, 8, o.ix, true); } else if (s.el === 'bolt') E.strike(o, w, x + 4, clamp(fOf(v), 0, 1), 0.05, 0.3, { R: 6, q: 1 }); else { for (const d of [-0.2, 0.2]) R.stones.raise(w, x + 14, clamp(fOf(v) + d, 0.05, 0.95), 0.85, { T: 5, own: o }); R.rx.hit(q, 0.26, 1.1, o.ix, { spin: true }); } this.burst(q.pos, s.el, 0.7);
  }
  // ---------- обманка ----------
  bait(q, p) { const R = this.race, w = (p && p.w) || q.w; if (!w) return false; const el = this.el(q), x = clamp(p ? p.x : q.x + 30, q.x - 25, q.x + 70), v = clamp(p ? p.v : 0.5, 0.1, 0.9), b = { w, x: x, v, own: q, el, t: 0, T: 4.5, k: 0, fake: true, V: q.V || 20, pos: V3(), ring: R.el.ring(w, x, v, 9, 4.5, RC[el] || 4) }; this.baits.push(b); this.say(q, (a) => { a.tone(90, 2.6, 0.3, 'triangle', 0, 480); a.noise(300, 2200, 2.4, 0.2, 'bandpass', 1.6); }); return true; }
  pop(b, by) { if (b.dead) return; b.dead = true; const R = this.race; b.w.pat = b.w.pat.filter((p) => p !== b.ring); this.burst(b.pos, b.el, 0.8); if (by && by !== b.own) { R.emit('bait', { who: by, by: b.own }); if (b.own.me) { this.stat.bait++; this.g.trick('Купился на обманку', 380, { note: by.name || '' }); if (b.own.pow) b.own.pow.e += 0.08; } } }
  burst(P, el, k) { this.race.epic.impact(P8.copy(P), el, 0.7 * k); const g = this.g, c = COL(el), C = V3(c.r * 1.5, c.g * 1.5, c.b * 1.5); g.shake = Math.max(g.shake, 0.6 * k * clamp(1 - g.r.pos.distanceTo(P) / 50, 0, 1)); for (let i = 0; i < 70 * k; i++) { const a = R0() * 6.28, s = 3 + 9 * R0(); g.scn.spray(P.x, P.y + 1, P.z, 10 + Math.cos(a) * s, 3 + 8 * R0(), CZ + Math.sin(a) * s, 0.08 + 0.2 * R0(), 0.9, C, 1, 8, 0); } }
  // всё опасное, что сейчас копится: настоящее и ложное неразличимы для соперника
  threats(F) { const L = []; for (const q of this.race.all) if (q !== F && q.ch && !q.out && Math.abs(q.x - F.x) < 90) L.push({ q, x: q.x, w: q.w, v: q.r.v, k: q.ch.k, left: q.ch.T * (1 - q.ch.k) }); for (const b of this.baits) if (b.own !== F && !b.dead && Math.abs(b.x - F.x) < 90) L.push({ b, x: b.x, w: b.w, v: b.v, k: b.k, left: b.T - b.t }); return L; }
  // в соперника летит чужая сила: успеет ли поднять щит, решает его умение
  dodge(e) { const R = this.race; for (const F of R.foes) if (F !== e.who && !F.out && !F.sh && (e.tg === F || (e.w === F.w && Math.abs(e.x - F.x) < 9)) && R0() < 0.08 + 0.34 * F.d.wits) F.sAt = R.t + 0.18 + 0.55 * R0(); }
  // соперник видит чужой заряд: сорвать, закрыться или уйти. Умнее: быстрее замечает
  mind(F, dt) {
    const R = this.race, d = F.d, P = F.pow; if (!P) return; const rd = 0.75 - 0.5 * d.wits; F.eye = (F.eye || 0) - dt; if (F.eye > 0) return; F.eye = 0.22; const L = this.threats(F).filter((q) => (q.seen = true)); let near = null; for (const t of L) if (!near || Math.abs(t.x - F.x) < Math.abs(near.x - F.x)) near = t;
    if (near && near.k > rd * 0.6 && F.mem !== (near.q ? near.q.ch : near.b)) { F.mem = near.q ? near.q.ch : near.b; const D = near.x - F.x, a = R0(); if (a < 0.2 + 0.5 * d.wits && !F.ch && !P.why(1) && D > -14 && D < 70 && !F.air) { const tg = near.q || null, c = { w: near.w, x: near.x + (near.q ? (near.q.vx ?? near.q.V) * 0.7 : near.b.V * 0.4) + R1() * 9 * (1 - d.wits), v: clamp(near.v + R1() * 0.12 * (1 - d.wits), 0.05, 0.95), tg }; if (P.ab(1).kind !== 'foe' || tg) { R.el.use({ who: F, slot: 1, k: 1, ...c }); F.tk = 2.5; if (near.b) R.el.ents.push({ t: 0, step: (e) => { if (e.t < 0.7) return; this.pop(near.b, F); return true; } }); return; } } if (a < 0.75 && near.left < 0.9 && this.use(F, 0)) { if (near.b) near.b.hit = F; return; } if (near.w === F.w && F.hopCd <= 0 && !F.air) { F.hopCd = 0; F.flee = near.w; if (near.b) near.b.hit = F; } }
    const me = R.me, back = R.all.find((q) => q !== F && q.w === F.w && !q.air && F.x - q.x > 5 && F.x - q.x < 32 && Math.abs(q.r.v - F.r.v) < 0.2); if (back && d.wits > 0.4 && P.e > 0.35 && R0() < 0.05 + 0.06 * d.wits) this.use(F, 1); else if (d.wits > 0.62 && P.e > 0.5 && Math.abs(me.x - F.x) < 60 && me.w && R0() < 0.012) this.use(F, 2, { w: me.w, x: me.x + 45, v: me.r ? me.r.v : 0.45 });
  }
  step(dt) {
    const R = this.race, g = this.g; this.init(); let m = 0;
    for (const q of R.all) {
      for (let i = 0; i < 3; i++) q.cd3[i] = Math.max(0, q.cd3[i] - dt); if (q.sh) { q.sh.t += dt; q.sh.h = Math.max(0, q.sh.h - dt * 3); if (q.sh.t > SHT || (q.sh.used && q.sh.h <= 0)) q.sh = null; } if (!q.me && !q.out && !q.done && R.go && !R.over) { if (q.sAt && R.t > q.sAt) { q.sAt = 0; this.use(q, 0); } this.mind(q, dt); }
      const c = q.ch; if (c) { if (q.out || q.done || (q.me && g.r.state === 'under')) { this.break(q, null); continue; } c.t += dt; if (!q.me) { c.k = Math.min(1, c.t / c.T); if (c.k >= 1) { const f = c.done; this.end(q); f && f(); continue; } } if (c.bend) continue; this.react(q, c, dt); P9.copy(q.pos).setY(q.pos.y + (c.ult ? 2.5 + 1.3 * c.k : 1.9 + 0.4 * c.k)); this.race.epic.orb(P9, c.el, c.k, c.ult); this.race.epic.charge(q, c, dt, P8.copy(P9)); }
      if (q.sh && m < 4) { const s = this.shs[m++], e = Math.min(1, q.sh.t * 9) * clamp((SHT - q.sh.t) * 5, 0, 1); s.m.visible = true; s.m.position.copy(q.pos); s.m.position.y += 0.85; s.m.scale.setScalar(1.75 * (0.7 + 0.3 * e) + 0.7 * q.sh.h); s.u.uC.value.copy(COL(this.el(q))); s.u.uT.value = g.t; s.u.uK.value = Math.max(e, q.sh.h); s.u.uH.value = q.sh.h; }
    }
    for (const b of this.baits) { b.t += dt; b.k = Math.min(1, b.t / 2.6); b.x += b.V * 0.55 * dt; b.ring.x = b.x; b.ring.t = b.t; const F = frame(b.w, b.x, b.v, F9); b.pos.copy(F.P); b.pos.y += 1.9 + Math.sin(g.t * 3) * 0.2; if (b.hit) this.pop(b, b.hit); if (b.t > b.T) { b.w.pat = b.w.pat.filter((p) => p !== b.ring); b.dead = true; } if (!b.dead) { this.motes(b.pos, b.el, b.k, dt, b.V * 0.55); this.race.epic.orb(b.pos, b.el, b.k, true); } } if (this.baits.some((b) => b.dead)) this.baits = this.baits.filter((b) => !b.dead);
    for (const s of [...this.seals]) { s.t += dt; s.p.t = (0.5 + 0.12 * Math.sin(s.t * 3)) * 1e9; if (s.t > 26 || s.x < g.r.pos.x - 200) { this.drop(s); continue; } if (s.t < 0.35) continue; for (const q of R.all) if (q !== s.own && q.w === s.w && !q.air && !q.out && !(q.me && g.r.state !== 'water') && Math.abs(q.x - s.x) < 3 && Math.abs(q.r.v - s.v) < 0.18 && q.fx.inv <= 0) { this.spring(s, q); break; } }
    for (; m < 4; m++) this.shs[m].m.visible = false;
  }
  // искры стягиваются к шару
  motes(P, el, k, dt, V) { const g = this.g, c = COL(el), C = (this.C9 ||= V3()).set(c.r * 1.6, c.g * 1.6, c.b * 1.6); for (let i = 0; i < dt * (50 + 170 * k); i++) { const a = R0() * 6.28, b = R0() * 2.6 - 1.6, r = 2.4 + 1.8 * R0(); g.scn.spray(P.x + Math.cos(a) * r, P.y + b, P.z + Math.sin(a) * r, V - Math.cos(a) * r * 3, -b * 3, CZ - Math.sin(a) * r * 3, 0.05 + 0.05 * k, 0.32, C.clone(), 1, 0, 0); } }
  // океан чувствует заряд: у каждой стихии по-своему
  react(q, c, dt) {
    const R = this.race, g = this.g, w = q.w, k = c.k, ix = q.ix; this.motes(P9.copy(q.pos).setY(q.pos.y + 1.6), c.el, k, dt, q.V || 20); if (!w || q.air) return; const x = q.x, v = q.r.v, near = Math.abs(x - g.r.pos.x) < 150;
    if (c.el === 'fire') R.field.paint(w, x - 2, v, 4 + 6 * k, 0.06 + 0.1 * k, 'T', 1.1 * k * dt * (c.ult ? 2 : 1), ix); else if (c.el === 'bolt') { R.field.paint(w, x - 1, v, 5 + 8 * k, 0.06 + 0.12 * k, 'Q', 1.4 * k * dt * (c.ult ? 2 : 1), ix); if (near && R0() < dt * 9 * k) { const a = R0() * 6.28, E = q.pos.clone().add(V3(Math.cos(a) * 7, -0.6, Math.sin(a) * 5)); R.el.bolt(() => q.pos, () => E, 0.14, 0.5 + 0.6 * k); } } else if (c.el === 'water' && c.ult) R.field.paint(w, x + 6, v, 14, 0.2, 'U', 0.8 * k * dt, ix); else if (c.el === 'earth' && near) { for (let i = 0; i < dt * 90 * k; i++) g.scn.spray(x + R1() * 7, q.pos.y - 0.2, q.pos.z + R1() * 4, (q.V || 20) * 0.8, 3 + 5 * R0(), CZ, 0.12 + 0.2 * R0(), 0.7, (this.D9 ||= V3(0.5, 0.42, 0.32)), 1, 5, 0); if (q.me) g.shake = Math.max(g.shake, 0.16 * k); }
    if (!near) return; c.step += dt * (1 + 2 * k); if (c.step > 0.5) { c.step = 0; R.el.ring(w, x + (q.V || 20) * 0.25, v, 2.5 + (c.ult ? 7 : 3) * k, 0.45, RC[c.el] || 4).k = q.me ? 0.34 : 0.9; this.say(q, (a) => a.tone((c.ult ? 110 : 200) * (1 + 2.2 * k), 0.16, 0.09 + 0.1 * k, c.el === 'bolt' ? 'sawtooth' : 'triangle')); } if (q.me) { g.shake = Math.max(g.shake, 0.1 * k); if (k >= 1 && !c.full) { c.full = true; g.audio.tone(1320, 0.25, 0.16, 'sine'); g.kick = Math.max(g.kick || 0, 0.35); } }
  }
}
void VF; void VL; void vOf;
