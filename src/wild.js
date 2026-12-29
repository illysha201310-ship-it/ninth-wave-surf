// Вольное море: линии ракушек (bag.pearls: их счёт, имя старое ради сохранений; bag.gems: настоящие жемчужины), морские друзья, просьбы на трюки и редкий Девятый вал. Живёт внутри Race, поэтому езда и водная магия те же, что в гонке.
// Бить здесь некого. Всё, что встречается, просит одного: ехать красивее. Линия жемчуга нарисована той дугой, которую приятно проехать:
//   дуга: плавные виражи по стене    гребень: через верх на спину волны    полёт: жемчуг висит в воздухе за трамплином
// Друзья: гиппокамп тянет за собой течение, мячик подбрасывает, осьминог просит показать трюк, золотой конёк играет в догонялки.
import * as THREE from '../vendor/three.module.js';
import { model, pbr } from './assets.js';
import { geo } from './deep.js';
import { frame, newFrame, VL } from './wave.js';
import { vOf, fOf } from './ride.js';
import { CZ } from './arena.js';
import { TRACKS } from './track.js';
import { Path } from './path.js';
import { SIZE } from './loot.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, R1 = () => R0() * 2 - 1, UP = V3(0, 1, 0), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), T1 = V3(), T2 = V3(), T3 = V3(), any = (L) => L[R0() * L.length | 0];

export const KIN = {
  puffer: { name: 'Мячик', file: 'puffer', size: 2.4, drift: 0.45, xp: 8, pay: 4, col: '#ffc83d', say: 'Мячик! Заедь на него', move: 'float sw=sin(uT*7.+p.z*4.)*.06;p.x+=sw*smoothstep(.1,-.6,p.z);' },
  hippo: { name: 'Гиппокамп', file: 'hippo', size: 1.9, ahead: 15, life: 26, xp: 24, pay: 12, col: '#8ff4ff', say: 'Гиппокамп! Держись в его следе: там течение', move: 'float hb=smoothstep(.1,-2.1,p.z);p.y+=sin(uT*6.+p.z*2.4)*hb*hb*.34;float hl=smoothstep(-.10,-.65,p.y)*step(.35,p.z);p.z+=sin(uT*9.+step(0.,p.x)*3.14)*hl*.3;' },
  octo: { name: 'Осьминог', file: 'octo', size: 2, ahead: 24, life: 34, xp: 26, pay: 12, col: '#d59bff', move: 'float ar=smoothstep(.45,1.6,length(p.xz)),ph=atan(p.z,p.x)*3.;p.y+=sin(uT*2.6+ph+length(p.xz)*2.6)*ar*.24;' },
  conch: { name: 'Золотой конёк', file: 'seahorse', size: 3.2, ahead: 20, life: 24, xp: 45, pay: 30, col: '#ffe27a', gold: 1, say: 'Золотой конёк играет в догонялки. Разгонись дугами!', move: 'p.x+=sin(uT*8.+p.y*4.)*.05;' },
  shell: { name: 'Раковина', file: 'clam', size: 2.6, still: 1, xp: 6, pay: 11, col: '#ffd0e6', move: '' },
};
// чего просит осьминог: дело, сколько раз, словами
export const ASKS = [['arc', 3, 'три гладкие дуги'], ['air', 1, 'прыжок и чистую посадку'], ['cross', 1, 'переезд через гребень'], ['spin', 1, 'оборот на 360'], ['form', 1, 'любой приём воды'], ['big', 1, 'полёт на две секунды']];
const LINES = ['arc', 'arc', 'crest', 'air'], MAX = 26, STEP = 5.5;

// морской друг: держится рядом, но в гонке не участвует и вреда не делает
class Pal {
  constructor(wild) { this.wild = wild; this.g = wild.g; this.out = true; this.F = newFrame(); this.pos = V3(); this.q = new THREE.Quaternion(); this.G = new THREE.Group(); this.G.visible = false; this.g.scene.add(this.G); this.mesh = {}; }
  wear(kind) { for (const k in this.mesh) this.mesh[k].visible = false; const K = KIN[kind], g9 = this.wild.geos[K.file]; if (!g9) return false; let m = this.mesh[kind]; if (!m) { const mt = pbr(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: K.gold ? 0.25 : 0.42, metalness: K.gold ? 0.6 : 0, color: K.gold ? 0xffd45a : 0xffffff, side: THREE.DoubleSide, emissive: K.col, emissiveIntensity: 0.06 }), { move: K.move, env: 1 }); m = this.mesh[kind] = new THREE.Mesh(g9, mt); m.frustumCulled = false; m.castShadow = true; this.G.add(m); } m.visible = true; this.m = m; return true; }
  born(kind, o = {}) { const me = this.wild.race.me; if (!this.wear(kind)) return false; this.kind = kind; this.K = KIN[kind]; this.out = false; this.bye = 0; this.t = 0; this.near = 0; this.rise = 0; this.w = me.w; this.x = me.x + (o.dx ?? 130); this.f = o.f ?? 0.5; this.V = me.V * 0.8; this.ph = R0() * 6; this.lw = 0; this.sw = null; this.ask = null; this.gap = this.K.ahead; this.G.visible = true; frame(this.w, this.x, vOf(this.f), this.F); this.pos.copy(this.F.P); return true; }
  // радостно ныряет и уходит
  leave() { if (!this.bye) { this.bye = 0.001; this.g.burst(this.pos, 40, 0.35, 8); } }
  step(dt) {
    if (this.out) { this.G.visible = false; return; } const W = this.wild, R = W.race, g = this.g, me = R.me, K = this.K; this.t += dt;
    if (this.bye) { this.bye += dt; this.x += this.V * dt; const k = this.bye / 1.2; if (k >= 1) { this.out = true; return; } frame(this.w, this.x, vOf(this.f), this.F); this.pos.copy(this.F.P); this.pos.y += Math.sin(Math.PI * k) * 7 - 2 * k; this.G.position.copy(this.pos); this.G.scale.setScalar(this.size9 * (1 - k * k * 0.7)); return; }
    let wf = this.f; if (K.still) this.V = 0; else if (K.drift) this.V = this.w.speed * K.drift; else { const s = this.t; wf = 0.5 + (K.gold ? 0.32 : 0.24) * Math.sin(s * (K.gold ? 1.5 : 0.9) + this.ph); if (K.gold) this.gap = clamp(this.gap - dt * (g.r.V > g.base * 1.02 ? 1.6 : 0.25), 0, 40); const gap = me.x + this.gap - this.x; this.V = damp(this.V, clamp((me.vx ?? me.V) + clamp(gap * 1.1, -15, 17), 4, 75), 5, dt);
      if (R.go && me.w && me.w !== this.w && !me.air && !this.sw && (this.lw += dt) > 0.7) { this.lw = 0; this.sw = { t: 0, w: this.w }; this.w = me.w; } else if (me.w === this.w) this.lw = 0; }
    this.x += this.V * dt; this.f = damp(this.f, wf, 1.6, dt); if (this.x < me.x - 30) { this.out = true; return; } if (K.life && this.t > K.life) { if (this.ask) g.ui.toast('Осьминог машет щупальцем: в другой раз'); else if (K.gold) g.ui.toast('Золотой конёк умчался'); this.leave(); }
    const F = frame(this.w, this.x, vOf(this.f), this.F); this.pos.copy(F.P); let up = K.still ? 0.1 : 0.3 * K.size; if (this.sw) { const s = this.sw; s.t += dt / 1.1; const k = Math.min(1, s.t); T1.copy(frame(s.w, this.x, vOf(0.5), this.F2 ||= newFrame()).P); this.pos.lerpVectors(T1, F.P, k * k * (3 - 2 * k)); up += Math.sin(Math.PI * k) * 7; if (k >= 1) this.sw = null; } this.rise = damp(this.rise, up, 6, dt); this.pos.addScaledVector(F.N, this.rise);
    T2.copy(F.N); T1.set(1, 0, 0); if (this.kind === 'octo' || K.still) T1.copy(me.pos).sub(this.pos).setY(0); T1.addScaledVector(T2, -T1.dot(T2)).normalize(); T3.crossVectors(T2, T1); M4.makeBasis(T3, T2, T1); Q.setFromRotationMatrix(M4); this.q.slerp(Q, 1 - Math.exp(-9 * dt)); this.size9 = K.size * (1 + (K.drift ? 0.06 * Math.sin(this.t * 5) : 0)); this.G.position.copy(this.pos); this.G.quaternion.copy(this.q); this.G.scale.setScalar(this.size9);
    if (!K.still && R0() < dt * 24) g.scn.spray(this.pos.x - K.size * 0.5, this.pos.y - this.rise * 0.8, this.pos.z + R1() * K.size * 0.5, this.V * 0.4, 1 + R0() * 3, CZ + R1() * 2, 0.1 + R0() * 0.2, 0.6);
    if (!R.go || g.r.state === 'under') return; const d = this.pos.distanceTo(g.r.pos);
    if (K.still || K.gold) { if (d < (K.gold ? 6 : 5)) W.friend(this); }
    else if (K.drift) { if (d < 4.6 && g.r.state === 'water' && g.F) { W.friend(this, true); g.launch(g.F, true, 0.4, 11); g.r.inv = Math.max(g.r.inv, 0.6); g.audio.tone(150, 0.35, 0.35, 'triangle', 0, 560); } }
    else if (this.kind === 'hippo') { // за ним остаётся течение: едешь в нём и быстрее, и ровнее
      R.field.paint(this.w, this.x - 4, vOf(this.f), 6, 0.13, 'U', 0.85, me.ix); const on = me.w === this.w && this.x - me.x < 24 && Math.abs(fOf(clamp(g.r.v, 0, 1)) - this.f) < 0.24; if (on) this.near += dt; if (this.near > 6) { W.friend(this); g.ui.toast('Гиппокамп признал тебя'); } }
  }
}

export class Wild {
  constructor(race, save, keep) { this.race = race; this.g = race.g; this.path = new Path(save, keep); this.save = save; this.on = false; this.pals = []; this.geos = {}; this.bag = null; this.arcs = 0; const b = race.bus; b.on('form', () => this.act('form')); b.on('carve', (e) => { if (e.q > 0.45) this.act('arc'); }); b.on('trick', (e) => { if (e.val > 0 && /360|Закрут|оборот/i.test(e.name)) this.act('spin'); }); }
  get depth() { return this.on ? clamp((this.dist + this.race.me.x) / 1100, 0, 6) : 0; }
  // выученное работает везде, кроме заезда вдвоём: там все равны
  has(id) { return this.path.has(id) && !(this.race.ev && this.race.ev.id === 'duo'); }
  // все друзья разом под затемнением: дальше в море ни один не дёргает кадр
  warm() { const p = this.pals && this.pals[0]; if (!p || !p.out || this.hot) return []; for (const k in KIN) p.wear(k); this.hot = 1; return [p.G]; }
  warmed() { if (this.hot === 1) { this.hot = 2; const p = this.pals[0]; for (const k in p.mesh) p.mesh[k].visible = false; p.G.visible = false; } }
  load() { return (this.ld ||= (async () => { for (const f of new Set(Object.values(KIN).map((k) => k.file))) { const L = await model(f), m = Object.entries(L).filter(([n, o]) => o && o.isMesh && !/_far$/.test(n))[0][1], q = geo(m); q.computeBoundingBox(); const b = q.boundingBox, s = 2 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); q.scale(s, s, s); this.geos[f] = q; } })()); }
  // ---------- начало и конец ----------
  begin(ev) {
    const R = this.race, P = this.path; this.on = true; this.ev = ev; this.big = ev.wild === 'giant'; if (!this.bag || !ev.keep) { this.bag = { pearls: 0, gems: 0, xp: 0, kills: 0, lines: 0, tech: [], jobs: [], hurt: 0 }; this.dist = 0; this.time = 0; this.nextBig = 140; P.w.trips++; }
    this.build(); for (const p of this.pals) p.out = true; R.foes = []; this.wait = 9; this.lineT = this.big ? 3 : 2; this.dash = null; this.dashN = 0; this.cd = 0; this.call = null; this.over = false; this.fh = false; this.shellT = 26; this.order = 0; this.row = 0; this.L = []; this.goal = 2300; this.tries = 3; this.won9 = false; this.said9 = false; this.load(); if (P.trust('tik') >= 1 || ev.keep) R.g.flow = 1; R.g.ui.wild?.open(this);
  }
  end() { if (!this.on) return; this.on = false; for (const p of this.pals) { p.out = true; p.G.visible = false; } this.g.ui.wild?.close(); }
  build() {
    if (this.pals.length) return; this.pals = [0, 1, 2].map(() => new Pal(this));
  }
  // ---------- рост ----------
  // дело на воде: дуга, полёт, гребень, труба, оборот, приём
  act(k, v = 1) {
    const R = this.race, g = this.g; if (!R.on || !R.go || R.over || R.kind === 'lesson') return; this.note(k, v);
    if (k === 'arc') { if (this.on) g.world.arc(); this.arcs++; if (this.has('ar1')) g.r.V += g.base * 0.03; if (this.has('ar2') && this.arcs % 3 === 0) { g.addFlow(0.12); if (R.me.pow) R.me.pow.e += 0.12; } }
    if (k === 'cross') { if (this.has('cr1')) R.boost(R.me, 0.1, 1.2); if (this.has('cr2')) g.addFlow(0.08); }
    if (k === 'tube' && this.has('tu1') && R.me.pow) R.me.pow.e += 0.1; if (k === 'out' && this.has('tu2')) R.boost(R.me, 0.2, 1.6);
    const q = this.on && this.pals.find((p) => !p.out && p.ask && p.ask.k === k); if (q && (q.ask.c += v) >= q.ask.n) { q.ask = null; g.trick('Осьминог в восторге', 500, { note: 'просьба' }); g.audio.cheer(); this.note('ask'); this.friend(q); }
  }
  note(k, v = 1, set) { this.g.soul?.note(k, v); for (const n of this.path.note(k, v, set)) { const g = this.g; g.audio.flow(); g.kick = 1; if (n.type === 'tech') { this.bag?.tech.push(n.t); if (this.on) g.ui.wild?.news('ВОДА НАУЧИЛА', n.t.name, n.t.txt); else g.ui.toast(`Вода научила: ${n.t.name}. ${n.t.txt}`); } else { if (this.on) { this.bag.jobs.push(n); this.bag.pearls += n.j.pay; } else this.save.stars += n.j.pay; const s = `+${n.j.pay} ракушек` + (n.gift ? `. Дар: ${n.gift}` : ''); if (this.on) g.ui.wild?.news('ПРОСЬБА ВЫПОЛНЕНА', n.j.txt, s); else g.ui.toast(`${n.j.txt}: сделано. ${s}`); } } }
  xp(n) { this.bag.xp += n; const l = this.path.gain(n); if (l) { this.g.ui.wild?.news('УРОВЕНЬ ' + l, 'Море узнаёт тебя', 'линии дальше от берега длиннее и богаче'); this.g.audio.cheer(); } }
  pay(n, P) { this.bag.pearls += n; this.g.ui.wild?.gain(P, n); }
  // жемчужина: только за красоту (чистая линия, открытая раковина). Падение её не отнимает
  gem(P) { const g = this.g; this.bag.gems++; g.loot.pick('pearl', P); g.addFlow(0.2); g.ui.wild?.gain(P, 1, 'pearl'); g.audio.star(12); }
  friend(q, stay) { const g = this.g, K = q.K, n = Math.round(K.pay * (K.still && this.path.trust('ray') >= 1 ? 1.6 : 1) * (1 + 0.15 * this.depth)); this.pay(n, q.pos); this.xp(K.xp); g.audio.star(5); g.addFlow(0.12); g.kick = Math.max(g.kick || 0, 0.4); this.bag.kills++; this.note(q.kind === 'conch' ? 'conch' : K.still ? 'shell' : 'pal'); if (K.still) this.gem(q.pos); q.leave(); void stay; }
  // ---------- рывок: Shift ----------
  pre(dt, inp) {
    const g = this.g, r = g.r; this.cd = Math.max(0, this.cd - dt); if (this.cd <= 0) { const m = this.has('d2') ? 2 : 1; if (this.dashN < m) { this.dashN++; this.cd = this.dashN < m ? this.dashCd : 0; } } if (this.dash && (this.dash.t += dt) > 0.6) this.dash = null;
    if (inp.flow && !this.fh && this.dashN > 0 && !this.over && this.race.go && (r.state === 'water' || r.state === 'air')) { this.dashN--; if (this.cd <= 0) this.cd = this.dashCd; const s = Math.abs(inp.steer) > 0.2 ? Math.sign(inp.steer) : 0; this.dash = { t: 0 }; if (r.state === 'water') { const f = clamp(fOf(r.v), 0, 1); r.pullT = 0.32; r.pullV = clamp(f + 0.27 * s, 0.08, 0.88); r.V += g.base * 0.26; } else r.vel.x += 7; this.race.boost(this.race.me, this.has('d1') ? 0.2 : 0.14, this.has('d1') ? 1.5 : 0.8); g.audio.whoosh(); g.kick = Math.max(g.kick || 0, 0.45); g.burst(r.pos, 50, 0.28, 7); this.act('dash'); }
    this.fh = !!inp.flow;
  }
  get dashCd() { return this.path.trust('tik') >= 2 ? 1.5 : 2.1; }
  // V: на берег или на зов Девятого вала
  press() { if (!this.on || this.over) return false; if (this.call) { this.go('giant'); return true; } this.ashore(true); return true; }
  go(kind) { if (this.over) return; this.over = true; this.left = { kind, t: 0.9 }; this.g.ui.wild?.fade(1); this.g.audio.horn(); }
  ashore(ok) { if (this.over) return; const B = this.bag, g = this.g; if (g.scn.env.night > 0.4 && this.time > 12 && g.ws) g.ws.moon = 1; /* ночной выход помнит история острова */ B.dist = Math.round(this.dist + this.race.me.x); this.note('dist', B.dist, true); B.ok = ok; if (ok) this.note('bag', B.pearls, true); else { g.ui.announce('МОРЕ ВЫНЕСЛО НА БЕРЕГ'); this.race.emit('sea', { k: 'wash' }); } this.over = true; this.left = { kind: 'home', t: ok ? 0.9 : 2.2 }; g.ui.wild?.fade(ok ? 1 : 2.2); }
  // ---------- режиссёр ----------
  spawn(kind, o) { const q = this.pals.find((m) => m.out); return q && q.born(kind, o) ? q : null; }
  meet() { // по одному другу за раз: сначала по порядку знакомим со всеми, потом кто приплывёт
    const k = this.order < 4 && this.path.w.trips < 3 ? ['puffer', 'hippo', 'octo', 'conch'][this.order] : any(['puffer', 'puffer', 'hippo', 'octo', 'octo', 'conch']), q = this.spawn(k, { dx: k === 'puffer' ? 120 : 70, f: 0.35 + 0.3 * R0() }), g = this.g; if (!q) { this.wait = 3; return; } this.order++; this.wait = 17 + 8 * R0();
    if (k === 'octo') { const a = any(ASKS); q.ask = { k: a[0], n: a[1], c: 0, txt: a[2] }; } else g.ui.toast(q.K.say); if (k === 'conch') this.race.emit('sea', { k: 'golden' }); g.audio.star(3);
  }
  // линия жемчуга впереди. Рисуется в координатах волны, поэтому лежит на воде, как бы волна ни менялась
  lay() {
    const me = this.race.me, w = me.w; if (!w) return; const ty = this.big ? any(['arc', 'arc', 'crest']) : LINES[this.row++ % LINES.length], n = Math.min(MAX, (ty === 'arc' ? 16 : 13) + (this.depth | 0)), x0 = me.x + 85, P = [], ph = R0() < 0.5 ? 0 : Math.PI;
    for (let i = 0; i < n; i++) { const k = i / (n - 1); let v, h = 1; if (ty === 'arc') v = vOf(0.48 + 0.3 * Math.sin(ph + k * Math.PI * 3)); else if (ty === 'crest') v = k < 0.55 ? vOf(0.35 + 0.62 * k / 0.55) : VL + (1 - VL) * 0.62 * (k - 0.55) / 0.45; else { v = vOf(0.4 + 0.5 * Math.min(1, k * 2.2)); h = 1 + 5.5 * Math.sin(Math.PI * clamp((k - 0.4) / 0.6, 0, 1)); } P.push({ x: x0 + i * STEP, v, h, on: true }); }
    if (this.lineN = (this.lineN || 0) + 1, this.lineN % 3 === 2) P[ty === 'arc' ? n * 0.5 | 0 : n - 3].k = 'conch'; // редкая большая раковина в самом красивом месте линии
    this.L.push({ w, ty, P, n, got: 0 }); if (this.L.length > 2) this.L.shift(); this.lineT = 12 + 5 * R0();
  }
  pearls(dt) {
    const g = this.g, r = g.r, qy = (this.q9 ||= new THREE.Quaternion()), eu = (this.e9 ||= new THREE.Euler()); for (const L of this.L) for (const p of L.P) { if (!p.on) continue; if (p.x < r.pos.x - 14) { p.on = false; continue; } const F = frame(L.w, p.x, p.v, this.F9 ||= newFrame()); T1.copy(F.P).addScaledVector(F.N, 0.9); T1.y += p.h - 1 + 0.12 * Math.sin(g.t * 3 + p.x); if (g.r.state !== 'under' && T1.distanceTo(r.pos) < 3.1) { p.on = false; L.got++; if (p.k) { this.pay(12, T1); g.audio.star(9); g.loot.pick('conch', T1); } else { this.bag.pearls++; g.loot.pick('shell', T1, L.got); } g.audio.tone(520 * 2 ** (Math.min(L.got, 20) / 12), 0.16, 0.1, 'sine'); g.addFlow(0.008); for (let i = 0; i < 3; i++) g.scn.spray(T1.x, T1.y, T1.z, r.V * 0.8 + R1() * 3, 2 + R0() * 3, CZ + R1() * 3, 0.06, 0.5, null, 1, 5, 0); continue; } qy.setFromEuler(eu.set(0.25 * Math.sin(g.t * 2 + p.x), g.t * (p.k ? 1.3 : 2.2) + p.x * 0.4, 0.15)); g.loot.put(p.k || 'shell', T1, qy, SIZE[p.k || 'shell'] * (p.k ? 1.15 : 1), p.k ? undefined : g.loot.tint(p.x)); }
    for (const L of [...this.L]) if (!L.P.some((p) => p.on)) { this.L.splice(this.L.indexOf(L), 1); if (L.got >= L.n * 0.8) { this.bag.lines++; this.note('line'); this.pay(6 + (this.depth | 0) * 2, r.pos); this.gem(r.pos); this.xp(10); g.trick('Чистая линия', 380, { note: `${L.got} из ${L.n}` }); g.audio.cheer(); } } void dt;
  }
  // что герой сделал на воде: считаем в любом заезде
  watch(dt) {
    const g = this.g, R = this.race, r = g.r, n = R.nav.n; if (r.state === 'air') { this.airT = (this.airT || 0) + dt; } else { if (r.state === 'water' && this.airT > 0.8) { this.act('air'); if (this.airT > 2) this.act('big'); if (this.airT > 1.2) { if (this.on) this.pay(2, r.pos); else g.stars += 2; g.loot.leap(); } } this.airT = 0; }
    const hi = r.state === 'water' && r.v > VL + 0.02; if (hi && !this.hi9) this.act('cross'); this.hi9 = hi || (this.hi9 && r.v > VL - 0.06); void n;
    if (g.inTube) { this.tb = (this.tb || 0) + dt; this.tbs = (this.tbs || 0) + dt; if (this.tb >= 1) { this.tb -= 1; this.act('tube'); } } else { if (this.tbs > 1) this.act('out'); this.tbs = 0; }
  }
  step(dt) {
    const g = this.g, R = this.race; if (R.go && !R.over) this.watch(dt); if (!this.on) return; const me = R.me; if (this.left) { if ((this.left.t -= dt) <= 0) { const l = this.left; this.left = null; this.dist += me.x; setTimeout(() => g.ui.wildGo(l.kind)); /* после шага: смена экрана внутри шага роняла кадр */ } return; } if (!R.go || this.over) return; this.time += dt; for (const p of this.pals) p.step(dt); this.pearls(dt);
    if (r9(g) === 'under') { if (!this.fell) { this.fell = true; this.bag.hurt++; const keep = this.path.trust('oma') >= 1 && this.bag.hurt === 1, k = this.path.trust('ray') >= 2 ? 0.08 : 0.15, n = keep ? 0 : Math.floor(this.bag.pearls * k); this.bag.pearls -= n; if (n) g.ui.toast(`Море забрало ${n} ракушек`); else if (keep) g.ui.toast('Море простило первое падение'); if (this.big && --this.tries <= 0) return this.ashore(false); } } else this.fell = false;
    if (g.bend.teach && g.bend.teach.on) return; if ((this.lineT -= dt) < 0) this.lay();
    if (this.big) this.giant(); else {
      if (!this.call && (this.wait -= dt) < 0) this.meet(); if ((this.shellT -= dt) < 0) { this.shellT = 26 + 16 * R0(); this.spawn('shell', { dx: 240, f: 0.25 + 0.5 * R0() }); }
      // зов Девятого вала: сначала гул и отсчёт, потом решает игрок
      if (!this.call && this.time > this.nextBig) { this.call = { t: 28 }; g.audio.horn(); g.audio.thunder(); g.ui.announce('ИДЁТ ДЕВЯТЫЙ ВАЛ'); } if (this.call) { g.shake = Math.max(g.shake, 0.06); if ((this.call.t -= dt) < 0) { this.call = null; this.nextBig = this.time + 170; g.ui.toast('Девятый вал прошёл стороной. Он вернётся'); } }
    }
    const B = me.x + this.dist; if (B - (this.nd || 0) > 250 || B < (this.nd || 0)) { this.nd = B; this.note('dist', Math.round(B), true); }
  }
  // Девятый вал: не победить, а проехать. Доехал до ворот на своей доске, значит он тебя принял
  giant() {
    const g = this.g, x = this.race.me.x; if (!this.said9) { this.said9 = true; g.ui.announce('ПРОЕДЬ ДЕВЯТЫЙ ВАЛ'); this.race.emit('sea', { k: 'bossIn' }); g.audio.horn(); }
    if (!this.won9 && x >= this.goal) { this.won9 = true; this.path.w.giants++; this.bag.giant = true; this.pay(90, g.r.pos); this.xp(220); this.note('giant'); g.ui.announce('ДЕВЯТЫЙ ВАЛ ПРОЙДЕН', 'flow'); this.race.emit('sea', { k: 'bossOut' }); g.audio.cheer(); g.kick = 1; }
  }
}
const r9 = (g) => g.r.state;

// трассы свободного моря: волны спокойные и разные, гигант живёт только в событии
const mix = (L, n, s) => Array.from({ length: n }, (_, i) => L[(i * 5 + s) % L.length]);
TRACKS.sea = { name: 'Свободное море', theme: 'world', H: 7.5, tall: 3, even: 1, v: 22, len: 8600, floor: 0.34, sad: 60, lanes: { l: mix(['wall', 'giant', 'roll', 'comb', 'twin', 'ripple'], 22, 1), m: ['start', ...mix(['roll', 'wall', 'ripple', 'twin', 'giant', 'comb'], 21, 2), 'end'], r: mix(['ripple', 'roll', 'wall', 'twin'], 22, 3), r2: mix(['ripple', 'roll', 'ripple', 'wall'], 22, 1) }, turns: [[-60, 700, 1300], [80, 2600, 3300], [-70, 5200, 6000]], sky: { h: 9.5, span: 11, from: 'clear', to: 'clouds' } };
TRACKS.giant = { top: 'm', name: 'Девятый вал', theme: 'ninth', H: 12.5, v: 22, len: 5200, lanes: { l: mix(['giant', 'wall', 'comb'], 12, 0), m: ['start', ...mix(['giant', 'wall', 'comb', 'giant'], 11, 1), 'end'], r: mix(['roll', 'wall', 'ripple'], 12, 1), r2: mix(['ripple', 'roll'], 12, 0) }, turns: [[-46, 500, 1000], [60, 2300, 2900]], sky: { h: 16.8, span: 3, from: 'clouds', to: 'storm' } };
export const seaEv = (o = {}) => ({ id: 'sea', kind: 'free', wild: 'sea', name: 'Свободное море', track: 'sea', foes: [], el: 'water', count: 1.2, seed: 1 + (Math.random() * 9999 | 0), ...o });
export const giantEv = (o = {}) => ({ ...seaEv(), wild: 'giant', name: 'Девятый вал', track: 'giant', keep: true, ...o });
