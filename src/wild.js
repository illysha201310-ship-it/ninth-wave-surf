// Свободное море: волны, звери, добыча и редкий Девятый вал. Живёт внутри Race, поэтому езда, перелёты и водная магия те же, что в гонке.
// Бой держится на одном правиле: у каждой атаки есть замах со своим знаком, и на каждую есть честный ответ. Рывок спасает от любой, но открывает врага только точный ответ.
//   side: удар с одной стороны   → стенка с той же стороны (или щит)
//   low:  кольцо по воде         → прыжок
//   grab: тянется щупальце       → ударь врага, пока тянется
// Ритм: спокойный кусок → стая → добыча. Нападает всегда только один враг за раз.
import * as THREE from '../vendor/three.module.js';
import { model, pbr } from './assets.js';
import { geo } from './deep.js';
import { frame, newFrame } from './wave.js';
import { vOf, fOf } from './ride.js';
import { CZ } from './arena.js';
import { TRACKS } from './track.js';
import { Path } from './path.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, R1 = () => R0() * 2 - 1, UP = V3(0, 1, 0), AZ = V3(0, 0, 1), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), T1 = V3(), T2 = V3(), T3 = V3();

// вид зверя: модель, рост, сердца, чем бьёт, где держится, сколько стоит
export const KIN = {
  puffer: { name: 'Колючка', file: 'puffer', size: 2.3, hp: 2, acts: ['low'], ahead: 17, xp: 12, pay: 4, col: '#ffc83d', move: 'float sw=sin(uT*7.+p.z*4.)*.06;p.x+=sw*smoothstep(.1,-.6,p.z);' },
  hippo: { name: 'Гиппокамп', file: 'hippo', size: 1.9, hp: 4, acts: ['side'], ahead: 9, side: 1, xp: 20, pay: 7, col: '#8ff4ff', move: 'float hb=smoothstep(.1,-2.1,p.z);p.y+=sin(uT*6.+p.z*2.4)*hb*hb*.34;float hl=smoothstep(-.10,-.65,p.y)*step(.35,p.z);p.z+=sin(uT*9.+step(0.,p.x)*3.14)*hl*.3;' },
  octo: { name: 'Осьминог', file: 'octo', size: 2, hp: 5, acts: ['grab', 'side'], ahead: 23, xp: 26, pay: 9, col: '#d59bff', move: 'float ar=smoothstep(.45,1.6,length(p.xz)),ph=atan(p.z,p.x)*3.;p.y+=sin(uT*2.6+ph+length(p.xz)*2.6)*ar*.24;' },
  conch: { name: 'Золотой конёк', file: 'seahorse', size: 3.2, hp: 3, acts: [], ahead: 24, flee: 17, xp: 45, pay: 30, col: '#ffe27a', gold: 1, move: 'p.x+=sin(uT*8.+p.y*4.)*.05;' },
  shell: { name: 'Раковина', file: 'clam', size: 2.6, hp: 1, acts: [], still: 1, xp: 6, pay: 11, col: '#ffd0e6', move: '' },
  boss: { name: 'Хозяин вала', file: 'octo', size: 11, hp: 30, acts: ['side', 'low', 'grab'], ahead: 36, big: 1, xp: 220, pay: 90, col: '#ff7a5e', move: 'float ar=smoothstep(.45,1.6,length(p.xz)),ph=atan(p.z,p.x)*3.;p.y+=sin(uT*1.7+ph+length(p.xz)*2.6)*ar*.3;' },
};
export const SIGN = { side: ['', '#fff1d6'], low: ['ПРЫГАЙ', '#ffc83d'], grab: ['БЕЙ ПО НЕМУ', '#d59bff'] };
const WIND = { side: 1.6, low: 1.35, grab: 2 }, HOLDS = new Set(['vortex', 'wall', 'mass', 'part', 'dome']);
const DOSE = { whip: 0.4, jab: 0.5, jet: 1, side: 1.4, vortex: 1, wall: 1.1, mass: 1.7, rise: 1, lift: 1, tsunami: 3, dragon: 3, part: 2.6, dome: 1.6 };
const NEAR = 30;

class Mob {
  constructor(wild, i) {
    const g = wild.g; this.wild = wild; this.race = wild.race; this.g = g; this.mob = true; this.ix = i + 2; this.out = true; this.done = 0; this.F = newFrame(); this.pos = V3(); this.r = { x: 0, v: 0.5, th: 0, V: 0, edge: 0 }; this.fx = { inv: 0, sT: 0, sK: 0, bT: 0, bK: 0, spin: 0, slip: 0 }; this.air = null; this.place = 9; this.d = { id: 'mob' + i, name: '', wits: 0, pace: 1, risk: 0 }; this.G = new THREE.Group(); this.G.visible = false; g.scene.add(this.G); this.q = new THREE.Quaternion(); this.mesh = {}; this.st = 'roam'; this.cd = [9, 9]; this.cd3 = [0, 0, 0]; this.ch = this.sh = null;
  }
  get x() { return this.r.x; } get f() { return fOf(this.r.v); } get V() { return this.r.V; } set V(v) { this.r.V = v; }
  free() { this.g.scene.remove(this.G); } splash(n) { this.g.burst(this.pos, Math.min(60, n), 0.3, 6); } hop() {} lift() { this.stun = Math.max(this.stun, this.K.big ? 0.3 : 0.9); }
  wear(kind) { for (const k in this.mesh) this.mesh[k].visible = false; const K = KIN[kind], g9 = this.wild.geos[K.file]; if (!g9) return false; let m = this.mesh[kind]; if (!m) { const mt = pbr(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: K.gold ? 0.25 : 0.42, metalness: K.gold ? 0.6 : 0, color: K.gold ? 0xffd45a : 0xffffff, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }), { move: K.move, env: 1 }); m = this.mesh[kind] = new THREE.Mesh(g9, mt); m.frustumCulled = false; m.castShadow = true; this.G.add(m); } m.visible = true; this.m = m; return true; }
  born(kind, o = {}) {
    const me = this.race.me, K = (this.K = KIN[kind]); if (!this.wear(kind)) return false; this.kind = kind; this.elite = !!o.elite; this.d.col = K.col; this.name = this.d.name = (o.elite ? 'Вожак: ' : '') + K.name; this.size = K.size * (o.elite ? 1.55 : 1); this.max = this.hp = Math.round(K.hp * (o.elite ? 2.2 : 1) * (K.big || K.still ? 1 : 1 + 0.12 * this.wild.depth)); this.out = false; this.w = o.w || me.w; this.st = 'roam'; this.t = 0; this.open = 0; this.stun = 0; this.flash = 0; this.hurtT = 0; this.life = 0; this.dead = 0; this.sw = null; if (K.big) o.f = 0.78; this.r.x = me.x + (o.dx ?? 130); this.r.v = vOf(o.f ?? 0.3 + 0.4 * R0()); this.r.V = me.V * 0.8; this.home = o.f ?? 0.5; this.sd = o.sd || (R0() < 0.5 ? -1 : 1); this.phase = 0; this.an = 0; this.G.visible = true; frame(this.w, this.r.x, this.r.v, this.F); this.pos.copy(this.F.P); return true;
  }
  step(dt) {
    if (this.out) { this.G.visible = false; return; } const R = this.race, g = this.g, me = R.me, r = this.r, K = this.K; this.life += dt; this.t += dt; this.open = Math.max(0, this.open - dt); this.stun = Math.max(0, this.stun - dt); this.hurtT -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    if (this.dead) { this.dead += dt; this.pos.x += r.V * 0.4 * dt; this.pos.y += (3.5 - this.dead * 9) * dt; this.G.rotation.z += dt * 5; this.G.position.copy(this.pos); this.G.scale.setScalar(this.size * Math.max(0.01, 1 - this.dead * 0.8)); if (this.dead > 1.1) { this.out = true; this.G.rotation.set(0, 0, 0); } return; }
    const mf = clamp(fOf(clamp(g.r.v, vOf(0), vOf(1))), 0.06, 0.94); let wx = me.x + K.ahead, wf = this.home, sp = me.vx ?? me.V;
    if (K.still) { sp = 0; r.V = 0; }
    else if (K.flee) { wx = me.x + K.flee + 7 * Math.sin(this.life * 0.9) + Math.max(0, this.life - 13) * 9; wf = 0.5 + 0.34 * Math.sin(this.life * 1.9 + this.sd); if (this.life > 19) { this.out = true; g.ui.toast('Золотой конёк ушёл'); return; } }
    else if (this.st === 'wind' || this.st === 'strike') { if (K.side) { wx = me.x + 3.5; wf = clamp(mf + 0.3 * this.sd, 0.05, 0.95); if (Math.abs(wf - mf) < 0.16) this.sd *= -1; } else wx = me.x + (this.act === 'low' && !K.big ? 9 : K.ahead * 0.8); }
    else if (this.open > 0) { wx = me.x + K.ahead * 0.7; } else { wf = clamp(this.home + 0.2 * Math.sin(this.life * 0.8 + this.ix * 2), 0.08, 0.92); wx += 3 * Math.sin(this.life * 0.6 + this.ix) + (K.big ? 0 : 4 * (this.ix % 3)); }
    if (K.big) { wf = clamp(mf + 0.05, 0.12, 0.85); wx = me.x + K.ahead * (this.open > 0 ? 0.75 : 1); }
    if (this.stun > 0) { wf = this.f; wx = Math.max(me.x + 7, r.x - 2 * dt); }
    if (!K.still) { const gap = wx - r.x; r.V = damp(r.V, clamp(sp + clamp(gap * 1.1, -15, 17), 4, 75), 5, dt); r.x += r.V * dt; r.v = damp(r.v, vOf(clamp(wf, 0.05, 0.95)), this.st === 'wind' ? 3.2 : 1.5, dt); if (R.go && me.w && me.w !== this.w && !me.air && !this.sw && (this.lw = (this.lw || 0) + dt) > (K.big ? 1.4 : 0.7)) { this.lw = 0; this.sw = { t: 0, w: this.w }; this.w = me.w; } else if (me.w === this.w) this.lw = 0; }
    if (r.x < me.x - 45 || (K.still && r.x < me.x - 25)) { this.out = true; return; }
    const F = frame(this.w, r.x, r.v, this.F); this.pos.copy(F.P); let up = K.still ? 0.1 : K.big ? 3.4 : 0.3 * this.size; if (this.sw) { const s = this.sw; s.t += dt / 1.1; const k = Math.min(1, s.t), P = frame(s.w, r.x, vOf(0.5), this.F2 ||= newFrame()).P; T1.copy(P); this.pos.lerpVectors(T1, F.P, k * k * (3 - 2 * k)); up += Math.sin(Math.PI * k) * 7; if (k >= 1) { this.sw = null; this.splash(30); } }
    if (this.stun > 0 && !K.big) up += 1.4 + 0.4 * Math.sin(this.life * 9); this.rise = damp(this.rise || 0, up, 6, dt); this.pos.addScaledVector(F.N, this.rise);
    // тело: смотрит вперёд, в замахе разворачивается к герою, оглушённый крутится
    T2.copy(F.N); if (K.big) T2.lerp(UP, 0.88).normalize(); T1.set(1, 0, 0); if (this.st === 'wind' || K.big || kindFaces(this.kind)) T1.copy(me.pos).sub(this.pos).setY(0); T1.addScaledVector(T2, -T1.dot(T2)).normalize(); T3.crossVectors(T2, T1); M4.makeBasis(T3, T2, T1); Q.setFromRotationMatrix(M4); if (this.stun > 0 && !K.big) { this.an += dt * 8; Q.multiply(Q2.setFromAxisAngle(UP, this.an)); } this.q.slerp(Q, 1 - Math.exp(-9 * dt)); const wk = this.st === 'wind' ? clamp(this.t / this.T, 0, 1) : 0, puff = 1 + (this.act === 'low' ? 0.55 : 0.14) * wk + 0.12 * this.flash;
    this.G.position.copy(this.pos); this.G.quaternion.copy(this.q); this.G.scale.setScalar(this.size * puff); const e = this.m.material; const col = this.flash > 0 ? '#ffffff' : this.open > 0 ? '#7dff8a' : wk ? SIGN[this.act][1] : K.col; e.emissive.set(col); e.emissiveIntensity = this.flash > 0 ? 0.9 * this.flash : this.open > 0 ? 0.22 + 0.12 * Math.sin(this.life * 12) : wk * (K.big ? 0.2 : 0.42);
    if (!K.still && R0() < dt * (K.big ? 90 : 26)) g.scn.spray(this.pos.x - this.size * 0.5, this.pos.y - this.rise * 0.8, this.pos.z + R1() * this.size * 0.5, r.V * 0.4, 1 + R0() * 3, CZ + R1() * 2, 0.1 + R0() * 0.2, 0.6);
  }
}
const kindFaces = (k) => k === 'shell';

export class Wild {
  constructor(race, save, keep) { this.race = race; this.g = race.g; this.path = new Path(save, keep); this.save = save; this.on = false; this.mobs = []; this.geos = {}; this.bag = null; race.bus.on('form', (e) => this.form(e)); }
  get depth() { return this.on ? clamp((this.dist + this.race.me.x) / 1100, 0, 6) : 0; }
  load() { return (this.ld ||= (async () => { for (const f of new Set(Object.values(KIN).map((k) => k.file))) { const L = await model(f), m = Object.entries(L).filter(([n, o]) => o && o.isMesh && !/_far$/.test(n))[0][1], q = geo(m); q.computeBoundingBox(); const b = q.boundingBox, s = 2 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); q.scale(s, s, s); this.geos[f] = q; } })()); }
  // ---------- начало и конец ----------
  begin(ev) {
    const R = this.race; this.on = true; this.ev = ev; this.big = ev.wild === 'giant'; const P = this.path; if (!this.bag || !ev.keep) { this.bag = { pearls: 0, xp: 0, kills: 0, tech: [], jobs: [], hurt: 0 }; this.hp = P.hearts; this.dist = 0; this.time = 0; this.nextBig = 150; P.w.trips++; }
    this.max = P.hearts; this.hp = Math.min(this.max, this.hp + (this.big ? 1 : 0)); this.mobs = Array.from({ length: 5 }, (_, i) => new Mob(this, i)); R.foes = this.mobs; this.wait = this.big ? 5 : 7; this.turn = 2.5; this.pack = 0; this.packHurt = false; this.dash = null; this.dashN = 0; this.combo = []; this.call = null; this.cd = 0; this.healT = 0; this.over = false; this.boss = null; this.shellT = 18; this.fh = false; this.skyT = 0; this.last = null; this.load(); this.build();
    if (P.trust('tik') >= 1 || ev.keep) R.g.flow = 1; R.g.ui.wild?.open(this);
  }
  end() { if (!this.on) return; this.on = false; this.mobs = []; if (this.ring) this.ring.visible = this.ring2.visible = false; this.g.ui.wild?.close(); if (this.arm) { this.arm.busy = false; this.arm.m.visible = false; this.arm = null; } }
  build() { if (this.ring) return; const mk = (r, t) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); m.layers.set(1); m.visible = false; m.frustumCulled = false; this.g.scene.add(m); return m; }; this.ring = mk(1, 0.035); this.ring2 = mk(1, 0.02); }
  // ---------- рост ----------
  note(k, v, set) { this.g.soul?.note(k, v); for (const n of this.path.note(k, v, set)) { const g = this.g; g.audio.flow(); g.kick = 1; if (n.type === 'tech') { this.bag.tech.push(n.t); g.ui.wild?.news('НОВЫЙ ПРИЁМ', n.t.name, n.t.txt); } else { this.bag.jobs.push(n); this.bag.pearls += n.j.pay; g.ui.wild?.news('ПОРУЧЕНИЕ ВЫПОЛНЕНО', n.j.txt, `+${n.j.pay} жемчужин` + (n.gift ? `. Дар: ${n.gift}` : '')); } } }
  xp(n) { this.bag.xp += n; const l = this.path.gain(n); if (l) { this.g.ui.wild?.news('УРОВЕНЬ ' + l, 'Море узнаёт тебя', l === 4 || l === 9 ? 'ещё одно сердце' : 'звери дальше от берега сильнее и богаче'); this.g.audio.cheer(); } }
  form(e) { if (!this.on) return; if (e.list.includes('rise') || e.list.includes('lift')) { this.skyT = 3; if (this.path.has('l2') && this.healT <= 0 && this.hp < this.max) { this.hp++; this.healT = 40; this.g.ui.toast('Живая вода затянула рану'); } } if (e.pair) this.skyT = Math.max(this.skyT, 0.1); }
  // ---------- попадание по зверю ----------
  hit(q, k, o, f = 'whip', far = false) {
    const g = this.g, P = this.path; if (q.out || q.dead || q.hurtT > 0) return false; const me = this.race.me; q.hurtT = f === 'whip' ? 0.6 : 0.3; let n = (DOSE[f] || 1) * (0.7 + k * 2.2); const air = g.r.state === 'air' || g.t - (this.landAt ?? -9) < 0.4; if (!far) this.note('hit');
    if (!far && f !== 'whip' && f !== 'jab') { if (air) this.note('air'); if (HOLDS.has(f)) { this.note('hold'); q.stun = Math.max(q.stun, (this.path.has('c1') ? 2.6 : 1.1) * (q.K.big ? 0.4 : 1)); }
      // связка: три разных приёма за 9 секунд
      const L = (this.combo = this.combo.filter((c) => g.t - c.t < 9)); if (!L.length || L[L.length - 1].f !== f) { if (L.some((c) => c.f === f)) this.combo = [{ f, t: g.t }]; else L.push({ f, t: g.t }); if (this.combo.length >= 3) { this.combo = []; this.note('combo'); g.trick('Связка трёх вод', 700); if (P.has('h2')) { n *= 3; g.ui.toast('Третья волна!'); } } } }
    if (q.open > 0) n *= 2; if (q.st === 'wind' && (q.act === 'grab' || n >= 2.4) && f !== 'whip') { q.st = 'roam'; q.open = P.has('c2') ? 3.4 : 2.2; this.note('break'); this.turn = 1.6; this.clearArm(); g.trick('Перехват', 420); g.ui.toast('Замах сбит! Он открыт, бей'); g.audio.ring(); if (P.has('c2')) g.addFlow(0.2); }
    q.hp -= n; q.flash = 1; q.r.V *= q.K.big ? 1 : 0.75; g.burst(q.pos, 60, 0.35, 8); g.audio.thud(); g.audio.splash(0.8); g.shake = Math.max(g.shake, 0.35); g.score += Math.round(120 * n) * g.mult; g.ui.wild?.pop(q, n, q.open > 0); this.g.ui.hitMark?.(q); g.addFlow(0.03);
    if (P.has('h1') && !far && f !== 'whip') { const b = this.mobs.filter((m) => m !== q && !m.out && !m.dead && !m.K.still && m.pos.distanceTo(q.pos) < 26)[0]; if (b) { const A = q.pos.clone(), B = b.pos.clone(); for (let i = 0; i < 26; i++) { const u = i / 26; g.scn.spray(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u + Math.sin(u * 3.14) * 3, A.z + (B.z - A.z) * u, me.V, 2, CZ, 0.25, 0.6); } this.hit(b, k * 0.5, o, f, true); } }
    if (q.hp <= 0) this.kill(q); else if (q.K.big) this.phase(q); return true;
  }
  kill(q) {
    const g = this.g, K = q.K, P = this.path, rich = K.still && P.trust('ray') >= 1 ? 1.6 : 1, pay = Math.round(K.pay * (q.elite ? 3 : 1) * rich * (1 + 0.15 * this.depth)); q.dead = 0.001; if (q.st === 'wind') this.clearArm(); q.st = 'roam'; this.bag.pearls += pay; g.burst(q.pos, 60, 0.4, 11); g.audio.star(6); g.kick = Math.max(g.kick || 0, 0.5); g.addFlow(K.still ? 0.1 : 0.15); g.ui.wild?.gain(q, pay); this.xp(K.xp * (q.elite ? 2.5 : 1));
    if (K.still) this.note('shell'); else { this.bag.kills++; this.path.w.kills[q.kind] = (this.path.w.kills[q.kind] || 0) + 1; this.note(q.kind === 'conch' ? 'conch' : 'kill'); if (q.kind === 'octo') this.note('octo'); if (q.kind === 'hippo') this.note('side'); if (q.elite) { this.note('elite'); this.hp = Math.min(this.max, this.hp + 1); g.ui.announce('ВОЖАК ПОВЕРЖЕН', 'flow'); } g.trick(K.name + ' усмирён', 300, { quiet: true }); }
    if (q === this.boss) this.won(); else if (!K.still && !this.mobs.some((m) => !m.out && !m.dead && !m.K.still)) { if (this.pack > 1 && !this.packHurt) { this.note('untouched'); g.ui.toast('Стая побеждена без единой раны'); } if (this.hp === 1) this.g.soul?.last1(); this.wait = 8 + 5 * R0(); }
  }
  // ---------- атаки ----------
  attack(q) { const K = q.K, L = K.acts; q.act = q.elite && R0() < 0.35 ? ['side', 'low', 'grab'][R0() * 3 | 0] : L[(q.an9 = (q.an9 ?? (R0() * 3 | 0)) + 1) % L.length]; q.st = 'wind'; q.t = 0; q.T = WIND[q.act] * (K.big ? 1.12 : 1) * Math.max(0.78, 1 - 0.035 * this.depth - (q.phase || 0) * 0.07) * (this.race.zone ? this.race.zone.sight : 1); this.cur = q; const g = this.g; g.audio.at(q.pos, () => { if (q.act === 'side') g.audio.noise(400, 2200, q.T, 0.5, 'bandpass'); else if (q.act === 'low') g.audio.tone(150, q.T, 0.35, 'triangle', 0, 420); else g.audio.tone(420, q.T, 0.3, 'sawtooth', 0, 95); }); if (q.act !== 'low') { const b = g.bend; b.init(); if (!b.el) b.dress('water'); const s = b.take(); if (s) { s.busy = true; s.reset(q.pos.clone().sub(this.race.me.pos)); s.u.uA.value = 1; this.arm = s; } } q.dir = 0; }
  clearArm() { if (this.arm) { this.arm.busy = false; this.arm.m.visible = false; this.arm = null; } this.cur = null; }
  wind(q, dt) {
    const g = this.g, me = this.race.me, k = q.t / q.T; if (q.act === 'side' && k < 0.55) q.dir = g.bend.sideOf(q.pos) || q.dir || 1; if (this.arm) { const A = this.arm, D = T1.copy(q.pos).sub(me.pos), reach = q.act === 'grab' ? k * 0.94 : k < 0.6 ? 0.25 * k : 0.15 + (k - 0.6) * 2.1, n = A.P.length; for (let i = 0; i < n; i++) { const u = (1 - i / (n - 1)) * reach, w = Math.sin(u * 7 - g.t * 8 + i * 0.1) * (1 - u) * 1.1; A.P[i].set(D.x * (1 - u) + w * 0.4, D.y * (1 - u) + 1 + Math.sin(u * 3.14) * (q.act === 'side' ? 5 : 2.4) + w, D.z * (1 - u) + w); } g.bend.show(A, me.pos, (q.K.big ? 1.5 : 0.75) * (0.6 + 0.5 * k), g.t); }
    if (k < 1) return; this.land(q);
  }
  land(q) {
    const g = this.g, r = g.r, me = this.race.me, G = g.bend.guard, act = q.act, P = this.path, D = this.dash, dashed = D && D.t < 0.5; q.st = 'roam'; q.t = 0; this.clearArm(); const wall = G && G.till > g.t && G.dir === q.dir, shield = g.bend.fx.some((e) => e.t > 0 && (e.f === 'shield' || e.f === 'dome')), far = act === 'low' && q.pos.distanceTo(me.pos) > (q.K.big ? 60 : 17); this.turn = Math.max(1.1, 2.6 - 0.2 * this.depth) + R0() * 0.8; if (act === 'low') { g.burst(q.pos, 60, 0.4, 13); g.audio.splash(1); }
    if (far) return; if (act === 'low' && r.state === 'air') return this.good(q, 'jump', 'Перепрыгнул'); if (dashed) return this.good(q, 'clean', 'Чистый уход'); if (act !== 'grab' && (wall && act === 'side' || shield)) return this.good(q, 'block', 'Отбил'); if (r.inv > 0 || me.fx.inv > 0 || r.state === 'under') return; this.wound(q);
  }
  good(q, how, say) {
    const g = this.g, P = this.path; q.open = how === 'clean' ? 1.6 : 2.4; g.trick(say, how === 'clean' ? 260 : 380); g.audio.ring(); g.kick = Math.max(g.kick || 0, 0.35); g.addFlow(0.08); this.said = { how, t: g.t };
    if (how === 'jump') this.note('jump'); if (how === 'block') { this.note('block'); if (g.bend.guard && g.t - (g.bend.guard.at ?? -9) < 0.7) { this.note('exact'); if (P.has('g2')) g.addFlow(0.25); } if (P.has('g1')) { q.hurtT = 0; this.hit(q, 0.3, {}, 'jet', true); g.ui.toast('Отражение!'); } }
    else if (how === 'clean') { this.note('clean'); if (P.has('d1')) for (const m of this.mobs) if (!m.out && !m.dead && !m.K.still && m.pos.distanceTo(this.race.me.pos) < 20) { m.hurtT = 0; this.hit(m, 0.2, {}, 'jet', true); } }
  }
  wound(q) {
    const g = this.g, r = g.r, me = this.race.me; this.hp--; this.bag.hurt++; this.packHurt = true; r.inv = 1.4; me.fx.inv = 1.4; r.V *= 0.72; r.wob = 1; g.mult = Math.max(1, g.mult - 1); g.shake = 0.9; g.rumble(0.8); g.audio.thud(); g.audio.splash(1); g.burst(r.pos, 60, 0.35, 8); this.race.emit('struck', { who: me, by: q || null }); g.ui.wild?.hurt(); if (this.hp <= 0) this.ashore(false); else if (this.hp === 1) this.race.emit('sea', { k: 'lastOne' });
  }
  // ---------- рывок: Shift ----------
  pre(dt, inp) {
    const g = this.g, r = g.r, P = this.path; this.cd = Math.max(0, this.cd - dt); if (this.cd <= 0) { const m = P.has('d2') ? 2 : 1; if (this.dashN < m) { this.dashN++; this.cd = this.dashN < m ? this.dashCd : 0; } } if (this.dash && (this.dash.t += dt) > 0.6) this.dash = null;
    if (inp.flow && !this.fh && this.dashN > 0 && !this.over && this.race.go && (r.state === 'water' || r.state === 'air')) { this.dashN--; if (this.cd <= 0) this.cd = this.dashCd; const s = Math.abs(inp.steer) > 0.2 ? Math.sign(inp.steer) : 0; this.dash = { t: 0 }; if (r.state === 'water') { const f = clamp(fOf(r.v), 0, 1); r.pullT = 0.32; r.pullV = clamp(f + 0.27 * s, 0.08, 0.88); r.V += g.base * 0.26; } else r.vel.x += 7; this.race.boost(this.race.me, 0.14, 0.8); g.audio.whoosh(); g.kick = Math.max(g.kick || 0, 0.45); g.burst(r.pos, 50, 0.28, 7); }
    this.fh = !!inp.flow;
  }
  get dashCd() { return this.path.trust('tik') >= 2 ? 1.5 : 2.1; }
  // V: на берег или на зов Девятого вала
  press() { if (!this.on || this.over) return false; if (this.call) { this.go('giant'); return true; } if (this.boss && !this.boss.out) { this.g.ui.toast('Пока Хозяин рядом, к берегу не выйти'); return false; } if (this.near()) { this.g.ui.toast('Сначала оторвись от зверей'); return false; } this.ashore(true); return true; }
  near() { return this.mobs.some((m) => !m.out && !m.dead && !m.K.still && !m.K.flee && Math.abs(m.x - this.race.me.x) < 70); }
  go(kind) { if (this.over) return; this.over = true; this.left = { kind, t: 0.9 }; this.g.ui.wild?.fade(1); this.g.audio.horn(); }
  ashore(ok) { if (this.over) return; const B = this.bag, g = this.g, P = this.path; B.dist = Math.round(this.dist + this.race.me.x); this.note('dist', B.dist, true); B.ok = ok; if (!ok) { const k = P.trust('ray') >= 2 ? 0.75 : 0.5; B.lost = B.pearls - Math.floor(B.pearls * k); B.pearls -= B.lost; g.ui.announce('МОРЕ ВЫНЕСЛО НА БЕРЕГ'); this.race.emit('sea', { k: 'wash' }); } else this.note('bag', B.pearls, true); this.over = true; this.left = { kind: 'home', t: ok ? 0.9 : 2.2 }; g.ui.wild?.fade(ok ? 1 : 2.2); }
  // ---------- режиссёр ----------
  spawn(kind, o) { const q = this.mobs.find((m) => m.out && m !== this.boss); return q && q.born(kind, o) ? q : null; }
  packUp() {
    const d = this.depth, x = R0(); this.packHurt = false; let L; if (this.first === undefined && !this.path.w.n.kill) { this.first = 1; L = ['puffer']; } else if (this.first === 1) { this.first = 2; L = ['hippo']; } else if (this.first === 2) { this.first = 3; L = ['octo']; } else if (d > 1.2 && x < 0.2) { this.spawn(['hippo', 'octo'][R0() * 2 | 0], { elite: true, dx: 120 }); this.pack = 1; this.g.ui.announce('ВОЖАК СТАИ'); this.g.audio.horn(); return; } else if (x < 0.32) { this.spawn('conch', { dx: 70 }); this.pack = 0; this.g.ui.toast('Золотой конёк! Догони и сбей, пока не ушёл'); this.race.emit('sea', { k: 'golden' }); this.g.audio.star(5); this.wait = 21; return; } else L = [['puffer', 'puffer'], ['hippo'], ['octo'], ['hippo', 'puffer'], ['octo', 'puffer'], ['hippo', 'hippo'], ['octo', 'hippo', 'puffer']][Math.min(6, (R0() * (2.5 + d * 1.1)) | 0)];
    this.pack = L.length; L.forEach((k, i) => this.spawn(k, { dx: 95 + i * 12, f: 0.25 + 0.5 * ((i * 0.6 + R0() * 0.4) % 1) })); this.turn = 3; this.wait = 1e9;
  }
  step(dt) {
    if (!this.on) return; const g = this.g, R = this.race, me = R.me; if (this.left) { if ((this.left.t -= dt) <= 0) { const l = this.left; this.left = null; this.dist += me.x; setTimeout(() => g.ui.wildGo(l.kind)); /* после шага: смена экрана внутри шага роняла кадр */ } return; } if (!R.go || this.over) return; this.time += dt; this.healT -= dt; this.skyT -= dt; if (g.bend.teach && g.bend.teach.on) { this.wait = Math.max(this.wait, 3); return this.draw(dt); }
    if (g.r.state === 'air') this.wasAir = true; else if (this.wasAir) { this.wasAir = false; this.landAt = g.t; if (this.skyT > 0 && this.path.has('l1') && g.r.state === 'water') { g.burst(g.r.pos, 60, 0.4, 12); for (const m of this.mobs) if (!m.out && !m.dead && !m.K.still && m.pos.distanceTo(me.pos) < NEAR) { m.hurtT = 0; this.hit(m, 0.3, {}, 'mass', true); } } }
    // падение с доски тоже рана
    if (g.r.state === 'under') { if (!this.fell) { this.fell = true; this.hp--; this.bag.hurt++; this.packHurt = true; g.ui.wild?.hurt(); if (this.hp <= 0) return this.ashore(false); } } else this.fell = false;
    const foes = this.mobs.filter((m) => !m.out && !m.dead && m.K.acts.length);
    if (this.cur && (this.cur.out || this.cur.dead || g.r.state === 'under')) { this.cur.st = 'roam'; this.clearArm(); this.turn = 2; } if (this.cur && this.cur.st === 'wind') this.wind(this.cur, dt); else if (foes.length && g.r.state !== 'under' && (this.turn -= dt) < 0) { const L = foes.filter((m) => m.open <= 0 && m.stun <= 0 && !m.sw && m.w === me.w && Math.abs(m.x - me.x) < (m.K.big ? 62 : 34)); if (L.length) this.attack(L[R0() * L.length | 0]); else this.turn = 0.3; }
    if (this.big) this.giant(dt); else {
      if (!foes.length && this.wait > 100) this.wait = 7 + 5 * R0(); if (!this.call && (this.wait -= dt) < 0) this.packUp(); if ((this.shellT -= dt) < 0) { this.shellT = 24 + 16 * R0(); this.spawn('shell', { dx: 240, f: 0.25 + 0.5 * R0() }); }
      // зов Девятого вала: сначала гул и отсчёт, потом решает игрок
      if (!this.call && this.time > this.nextBig && !foes.length) { this.call = { t: 28 }; g.audio.horn(); g.audio.thunder(); g.ui.announce('ИДЁТ ДЕВЯТЫЙ ВАЛ'); } if (this.call) { g.shake = Math.max(g.shake, 0.06); if ((this.call.t -= dt) < 0) { this.call = null; this.nextBig = this.time + 170; this.wait = 5; g.ui.toast('Девятый вал прошёл стороной. Он вернётся'); } }
    }
    const B = me.x + this.dist; if (B - (this.nd || 0) > 250 || B < (this.nd || 0)) { this.nd = B; this.note('dist', Math.round(B), true); } this.draw(dt);
  }
  giant(dt) {
    const g = this.g; if (!this.boss) { if ((this.wait -= dt) < 0) { const q = this.spawn('boss', { dx: 110, f: 0.6 }); if (q) { this.boss = q; g.ui.announce('ХОЗЯИН ДЕВЯТОГО ВАЛА'); this.race.emit('sea', { k: 'bossIn' }); g.audio.horn(); g.audio.thunder(); this.turn = 5; } else this.wait = 1; } return; }
    if (this.boss.out && !this.won9) this.boss.born('boss', { dx: 90, f: 0.6 });
  }
  phase(q) { const p = q.hp < q.max * 0.34 ? 2 : q.hp < q.max * 0.67 ? 1 : 0; if (p > q.phase) { q.phase = p; q.open = 0; this.turn = 3; this.g.ui.announce(p === 1 ? 'ОН ЗОВЁТ СТАЮ' : 'ОН В ЯРОСТИ'); this.g.audio.thunder(); this.spawn('puffer', { dx: 45, f: 0.3 }); if (p === 2) this.spawn('hippo', { dx: 50, f: 0.6 }); this.hp = Math.min(this.max, this.hp + 1); } }
  won() { this.won9 = true; const g = this.g; this.path.w.giants++; this.note('giant'); g.ui.announce('ДЕВЯТЫЙ ВАЛ УСМИРЁН', 'flow'); this.race.emit('sea', { k: 'bossOut' }); g.audio.cheer(); g.kick = 1; for (const m of this.mobs) if (m !== this.boss && !m.out && !m.dead) { m.dead = 0.001; } this.clearArm(); this.wait = 1e9; this.turn = 1e9; }
  // кольцо вокруг героя сжимается к мигу удара: по нему видно, когда отвечать
  draw() {
    const q = this.cur, m = this.ring, n = this.ring2; if (!q || q.st !== 'wind') { m.visible = n.visible = false; return; } const k = clamp(q.t / q.T, 0, 1), P = this.race.me.pos, N = this.g.r.nrm || UP; for (const o of [m, n]) { o.visible = true; o.position.copy(P).addScaledVector(N, 0.5); o.quaternion.setFromUnitVectors(AZ, T1.copy(N).normalize()); o.material.color.set(SIGN[q.act][1]); } m.scale.setScalar(1.5 + 5 * (1 - k)); n.scale.setScalar(1.5);
  }
}

// трассы свободного моря: волны спокойные и разные, гигант живёт только в событии
const mix = (L, n, s) => Array.from({ length: n }, (_, i) => L[(i * 5 + s) % L.length]);
TRACKS.sea = { name: 'Свободное море', theme: 'world', H: 7.5, tall: 2, even: 1, v: 20, len: 8600, floor: 0.34, sad: 60, lanes: { l: mix(['wall', 'giant', 'roll', 'comb', 'twin', 'ripple'], 22, 1), m: ['start', ...mix(['roll', 'wall', 'ripple', 'twin', 'giant', 'comb'], 21, 2), 'end'], r: mix(['ripple', 'roll', 'wall', 'twin'], 22, 3), r2: mix(['ripple', 'roll', 'ripple', 'wall'], 22, 1) }, turns: [[-60, 700, 1300], [80, 2600, 3300], [-70, 5200, 6000]], sky: { h: 9.5, span: 11, from: 'clear', to: 'clouds' } };
TRACKS.giant = { top: 'm', name: 'Девятый вал', theme: 'ninth', H: 12.5, v: 22, len: 5200, lanes: { l: mix(['giant', 'wall', 'comb'], 12, 0), m: ['start', ...mix(['giant', 'wall', 'comb', 'giant'], 11, 1), 'end'], r: mix(['roll', 'wall', 'ripple'], 12, 1), r2: mix(['ripple', 'roll'], 12, 0) }, turns: [[-46, 500, 1000], [60, 2300, 2900]], sky: { h: 16.8, span: 3, from: 'clouds', to: 'storm' } };
export const seaEv = (o = {}) => ({ id: 'sea', kind: 'free', wild: 'sea', name: 'Свободное море', track: 'sea', foes: [], el: 'water', count: 1.2, seed: 1 + (Math.random() * 9999 | 0), ...o });
export const giantEv = (o = {}) => ({ ...seaEv(), wild: 'giant', name: 'Девятый вал', track: 'giant', keep: true, ...o });
