// Действия. Одно правило на всю игру: ЛКМ отдаёт силу воде (толчок, лучше всего в такт), ПКМ держит и копит (отпустил = получил обратно).
// Что именно сделает кнопка, решают место, поза и герой. Глагол считается заранее и виден на табло (v1, v2), пустых нажатий нет.
import * as THREE from '../vendor/three.module.js';
import { VL, sea, frame, newFrame, bend, amb, seaY, wx, wz } from './wave.js';
import { vOf, fOf } from './ride.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RV = VL + 0.75 * 0.28 * (1 - VL), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sg = Math.sign, R1 = () => Math.random() * 2 - 1;
export const KITS = {
  elastic: { name: 'Дар Упругости', swim: false, tag: 'упругость', col: '#ff6b3d', u: 'Мир-батут', ut: 9, rest: 1.1, win: 1.6, ch: 0,
    card: [['bounce', 'Тело', 'отскакивает от воды выше всех, такт шире'], ['punch', 'ЛКМ', 'бьёт воду кулаком и прыгает с любого места стены'], ['spring', 'ПКМ', 'рука держит гребень. Уйди вниз, отпусти, и тебя выстрелит в небо'], ['u_elastic', 'Shift', '9 секунд вода пружинит сама']],
    txt: ['Тело: отскакивает от воды выше всех, такт отскока шире', 'ЛКМ: бьёт воду кулаком и прыгает с любого места стены, как камешек по озеру', 'ПКМ: рука держится за гребень. Уйди вниз, она растянется. Отпусти, и тебя выстрелит в небо', 'Shift: 9 секунд вода пружинит сама'] },
  thread: { name: 'Дар Нити', swim: false, tag: 'нить', col: '#ff5f9e', u: 'Мир из нитей', ut: 10, rest: 0.95, win: 1, ch: 2,
    card: [['tether', 'Тело', 'после падения нить один раз возвращает на доску'], ['sew', 'ЛКМ', 'шьёт рельс над гребнем. Две катушки'], ['tether', 'ПКМ', 'держится за гребень или медузу и летит маятником. Отпусти на подъёме'], ['u_thread', 'Shift', 'вода расходится на нити, катушки не кончаются']],
    txt: ['Тело: упавшего нить один раз возвращает на доску, потом ей нужно 18 секунд', 'ЛКМ: шьёт рельс над гребнем. Две катушки, пустая сама наматывается', 'ПКМ: нить держит за гребень или медузу, ты летишь по дуге, как маятник. Отпусти на подъёме', 'Shift: вода расходится на нити, катушки не кончаются'] },
  mantis: { name: 'Школа Богомола и Змеи', swim: true, tag: 'удар', col: '#8fd04e', u: 'Тишина', ut: 7, rest: 0.92, win: 1.15, ch: 0,
    card: [['bubble', 'Тело', 'воздуха под водой вдвое больше, легче держать баланс'], ['strike', 'ЛКМ', 'рывок по прямой. Три подряд в ритм: рывок, срез сквозь гребень, удар вниз'], ['snake', 'ПКМ', 'поворот вдвое резче. Нажми, когда накрывает пена, и она вынесет'], ['u_mantis', 'Shift', 'мир замедляется, ты нет']],
    txt: ['Тело: воздуха под водой вдвое больше, на гребне легче держать баланс', 'ЛКМ: удар богомола, рывок по прямой туда, куда жмёшь. Три подряд в ритм: рывок, срез сквозь гребень, удар вниз', 'ПКМ: стойка змеи. Поворот вдвое резче, подъём не тормозит. Нажми в миг, когда накрывает пена, и она вынесет тебя', 'Shift: мир замедляется, ты нет'] },
  ice: { name: 'Дыхание льда', swim: true, tag: 'лёд', col: '#8fe3ff', u: 'Замри', ut: 8, rest: 0.9, win: 1, ch: 2,
    card: [['u_ice', 'Тело', 'на льду скорость не падает даже в гору'], ['freeze', 'ЛКМ', 'стена под доской замерзает на 3 секунды. Прыжок со льда выше'], ['belly', 'ПКМ', 'пузом вперёд: вниз вдвое быстрее. Отпусти у гребня, и вылетишь'], ['freeze', 'Shift', 'гребень застывает, труба не закрывается']],
    txt: ['Тело: на льду скорость не падает даже в гору', 'ЛКМ: стена под доской замерзает на 3 секунды. Прыжок со льда выше', 'ПКМ: пузом вперёд. Вниз разгоняет вдвое, поворачивает плохо. Отпусти у гребня, и вылетишь', 'Shift: гребень застывает, труба не закрывается'] },
};
const PLAIN = { rest: 0.9, win: 1 }, OTTER = { rest: 0.98, win: 1.15 };
// с чем складываются метки: свои, чужие и те, что даёт сама погода
export const SYN = [
  ['нить', 'гроза', 'Громоотвод', 900, 'flow'], ['нить', 'планктон', 'Млечная нить', 500, 'glow'], ['нить', 'лёд', 'Хрустальный рельс', 700, 'speed'], ['нить', 'удар', 'Рассечённая нить', 600, 'speed'],
  ['упругость', 'труба', 'Рикошет в трубе', 700, 'speed'], ['упругость', 'планктон', 'Светлячок', 400, 'glow'], ['упругость', 'гроза', 'Резина не проводит', 600, 'flow'], ['упругость', 'удар', 'Двойной хлопок', 600, 'speed'],
  ['удар', 'планктон', 'Звёздный удар', 600, 'glow'], ['удар', 'гроза', 'Раскат', 800, 'flow'], ['удар', 'труба', 'Дыхание в тоннеле', 600, 'speed'], ['удар', 'лёд', 'Ледокол', 700, 'speed'],
  ['лёд', 'гроза', 'Молния во льду', 900, 'flow'], ['лёд', 'труба', 'Хрустальная труба', 700, 'speed'], ['лёд', 'планктон', 'Северное сияние', 500, 'glow'],
];
// имена глаголов: короткие, повелительные. Ключ = имя значка в icons.js
export const VERBS = {
  pump: 'Толчок', smack: 'Удар по гребню', burst: 'Пробой', kick: 'Сорваться', slam: 'Вбить доску', bounce: 'Отскок', stroke: 'Гребок', take: 'Встать', skim: 'Скимборд', leap: 'Рывок', dash: 'Толкнуться', board: 'К доске',
  punch: 'Кулак о воду', fist: 'Второй прыжок', sew: 'Шить рельс', strike: 'Удар богомола', freeze: 'Заморозить', hopoff: 'Спрыгнуть',
  drift: 'Рука в воде', wall: 'Рука в стене', crouch: 'Присесть', grab: 'Взять доску', duck: 'Нырнуть', listen: 'Слушать воду', stone: 'Пустить блинчик', breach: 'Свечка', ridefish: 'Ухватиться', glide: 'Парить',
  spring: 'Рука-пружина', tether: 'Маятник', snake: 'Стойка змеи', belly: 'Пузом вперёд',
};

export class Kit {
  constructor(g) {
    this.g = g; this.id = null; this.K = null; this.pas = 0; this.ut = 0; this.hold = 0; this.arm = null; this.used = {}; this.d1 = this.d2 = false; this.F = newFrame(); this.ch = 0; this.rec = 0; this.tired = 0; this.v1 = { id: 'pump', q: 0 }; this.v2 = { id: 'drift', q: 0 }; this.beat = 9; this.n1 = 0;
    const lm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }); this.rope = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 24, true), lm); this.rope.frustumCulled = false; this.rope.visible = false; g.scene.add(this.rope);
    // рельс из нити
    const N = 80; this.N = N; this.rg = new THREE.BufferGeometry(); this.rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); { const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } this.rg.setIndex(ix); } this.rail = new THREE.Mesh(this.rg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.9, 1.5), side: THREE.DoubleSide, fog: false })); this.rail.frustumCulled = false; this.rail.visible = false; g.scene.add(this.rail);
    // камешек для «блинчиков»
    const sg2 = new THREE.SphereGeometry(0.085, 28, 18); sg2.scale(1, 0.42, 0.86); this.stone = new THREE.Mesh(sg2, new THREE.MeshStandardMaterial({ color: 0x8d8f96, roughness: 0.55 })); this.stone.castShadow = true; this.stone.visible = false; g.scene.add(this.stone); this.st = null;
  }
  set(id) { this.id = id; this.K = KITS[id] || null; this.off(); }
  off() { this.ut = 0; this.arm = null; this.thr = null; this.hold = 0; this.ch = this.K ? this.K.ch : 0; this.rope.visible = this.rail.visible = false; this.iceT = 0; this.dash = 0; this.snake = this.belly = this.drift = false; this.cb = 0; this.tie = null; this.pose = null; this.poseT = 0; this.rec = 0; this.charge = 0; this.tier = 0; if (this.st) { this.st = null; this.stone.visible = false; } }
  get swim() { return this.K ? this.K.swim : true; }
  get B() { return this.K || (this.g.riderDef && this.g.riderDef.id === 'otter' ? OTTER : PLAIN); }
  get heavy() { return this.g.riderDef && this.g.riderDef.id === 'capy'; }
  tags() { const g = this.g, U = g.scn.U, t = []; if (U.uStorm.value > 0.4) t.push('гроза'); if (g.scn.pl > 0.5) t.push('планктон'); if (g.inTube) t.push('труба'); for (const R of g.racers || []) if (R.act > 0 && Math.abs(R.r.x - g.r.x) < 40) t.push(R.tag); return t; }
  react() { const g = this.g; if (!this.K) return; const T = this.tags(), me = this.K.tag; for (const [a, b, n, p, fx] of SYN) if ((a === me && T.includes(b)) || (b === me && T.includes(a))) { if (g.t - (this.used[n] ?? -99) < 9) continue; this.used[n] = g.t; g.trick(n, p, { note: 'синергия' }); if (fx === 'flow') g.addFlow(0.5); else if (fx === 'speed') g.r.V += g.base * 0.25; else for (let i = 0; i < 90; i++) { const q = Math.random() * 6.28, s = 3 + Math.random() * 8; g.scn.spray(g.r.pos.x, g.r.pos.y + 0.6, g.r.pos.z, g.r.V * 0.8 + Math.cos(q) * s, 2 + Math.random() * 7, g.w ? g.w.c + Math.sin(q) * s : Math.sin(q) * s, 0.08, 1.4, GLOW, 1, 3, 0); } break; } }
  act(p, t) { this.pose = p; this.poseT = t; }

  // время мира и своё: «Тишина» замедляет всё вокруг
  slow() { return this.ut > 0 && this.id === 'mantis' ? 0.5 : this.ut > 0 && this.id === 'thread' ? 0.85 : 1; }
  // нагрузка: растёт, когда доска проходит низ волны и начинает разворот вверх. Толчок на пике нагрузки = «в такт»
  load() { const r = this.g.r, f = fOf(r.v); return clamp((0.46 - f) / 0.3, 0, 1) * clamp(0.3 + r.thv * 0.42 - Math.sin(Math.min(0, r.th)) * 0.45, 0, 1); }

  step(dt, inp) {
    const g = this.g, r = g.r, K = this.K, U = g.scn.U, id = this.id, max = K ? K.ch : 0; this.pas -= dt; this.rec -= dt; this.poseT -= dt; this.tired = Math.max(0, this.tired - dt * 0.8); this.beat += dt; if (this.poseT <= 0) this.pose = null; const was = this.ut; this.ut = Math.max(0, this.ut - dt); if (was > 0 && this.ut <= 0) g.ui.toast('Пробуждение закончилось');
    if (this.ch < max) this.ch = Math.min(max, this.ch + dt * (this.ut > 0 ? 2.5 : 0.28));
    U.uWeave.value = damp(U.uWeave.value, this.ut > 0 && id === 'thread' ? 1 : 0, 2.5, dt); this.iceT = Math.max(0, (this.iceT || 0) - dt); U.uIce.value = damp(U.uIce.value, this.ut > 0 && id === 'ice' ? 1 : this.iceT > 0 ? 0.32 : 0, 4, dt); U.uHush.value = damp(U.uHush.value, this.ut > 0 && id === 'mantis' ? 1 : 0, 3, dt);
    this.dash = Math.max(0, (this.dash || 0) - dt); const p1 = inp.a1 && !this.d1, p2 = inp.a2 && !this.d2, up2 = !inp.a2 && this.d2; this.d1 = !!inp.a1; this.d2 = !!inp.a2; this.snake = this.belly = this.drift = false; this.p1 = p1; this.p2 = p2; this.up2 = up2;
    const w = g.w, ride = r.state === 'water' && !!w, air = r.state === 'air' && !!w; this.ld = damp(this.ld || 0, ride && r.mode !== 'rail' ? this.load() : 0, 16, dt);
    this.name(ride, air); if (p1 || p2) this.n1++;
    if ((ride || air) && !r.loop) { if (p1) this.push(ride, air, inp); this.shape(ride, air, inp, up2, dt); }
    else { if (this.tie) this.untie(false); this.hold = 0; this.charge = 0; this.tier = 0; }
    if (this.thr) this.ridden(dt, inp); this.ropes(dt); this.stones(dt); if (this.ut > 0 && ride && id === 'ice') w.cv = 0;
  }
  // что сделают кнопки прямо сейчас
  name(ride, air) {
    const g = this.g, r = g.r, id = this.id, A = this.v1, B = this.v2, st = r.state; A.q = B.q = 0; A.hot = false;
    if (ride && r.loop) { A.id = 'burst'; B.id = 'wall'; }
    else if (ride && r.mode === 'rail') { A.id = 'kick'; A.q = 1 - Math.min(1, Math.abs(r.bal) * 2); B.id = 'crouch'; B.q = this.charge; }
    else if (ride) {
      const f = fOf(r.v), lip = f > 0.66 && r.th > 0.05; A.id = r.qte ? (id === 'mantis' ? 'strike' : 'burst') : id === 'mantis' ? 'strike' : id === 'elastic' ? 'punch' : id === 'thread' && this.ch >= 1 ? 'sew' : id === 'ice' && this.ch >= 1 && this.iceT < 0.4 ? 'freeze' : g.inTube ? 'burst' : lip ? 'smack' : 'pump'; if (lip && !g.inTube && id !== 'thread' && id !== 'elastic' && A.id !== 'freeze' && !r.qte) A.id = 'smack';
      A.q = A.id === 'smack' ? clamp((f - 0.62) / 0.26, 0, 1) * clamp(Math.sin(r.th) * 1.5, 0, 1) : this.ld; A.hot = A.q > 0.62;
      B.id = id === 'elastic' ? 'spring' : id === 'thread' ? 'tether' : id === 'mantis' ? 'snake' : id === 'ice' ? 'belly' : g.inTube ? 'wall' : 'drift'; B.q = this.tie ? this.tie.q : Math.min(1, this.charge / 1.6);
    } else if (air) {
      if (r.air.onRail) { A.id = 'hopoff'; B.id = 'crouch'; return; } const tc = this.tc(); A.hot = tc < 0.17 * this.B.win; A.q = tc < 1 ? 1 - tc : 0; A.id = tc < 0.34 ? 'bounce' : id === 'elastic' && !r.air.two ? 'fist' : id === 'thread' && this.ch >= 1 ? 'sew' : 'slam';
      B.id = id === 'elastic' ? 'spring' : id === 'thread' ? 'tether' : 'grab'; B.q = this.tie ? this.tie.q : 0;
    } else if (st === 'sea') { A.id = g.can ? 'take' : 'stroke'; A.q = clamp(1 - Math.abs(this.beat - 0.62) / 0.4, 0, 1); A.hot = !!g.can || Math.abs(this.beat - 0.62) < 0.16; const nw = g.nv; B.id = g.open && !sea.waves.length ? 'listen' : 'duck'; if (nw && nw.eta > -1 && nw.eta < 3) B.id = 'duck'; }
    else if (st === 'foot') { A.id = r.skim > 0 ? 'hopoff' : g.world.wet > 0 ? 'skim' : 'leap'; B.id = id === 'thread' && !r.ground ? 'glide' : 'stone'; B.q = this.sc || 0; }
    else if (st === 'dive') { A.id = this.swim ? 'dash' : 'board'; B.id = g.world.grabbable ? 'ridefish' : 'breach'; B.q = r.br || 0; }
  }
  // секунд до касания воды
  tc() { const r = this.g.r, a = r.air; if (!a || a.gap == null || a.t < 0.12) return 9; if (a.aim && !a.aim.dead) { if (r.vel.y > -1) return 9; return Math.max(0, r.pos.y - a.aim.mesh.position.y - 1.5) / -r.vel.y; } return a.cl > 0.8 ? Math.max(0, a.gap) / a.cl : 9; }

  // ---------- ЛКМ: отдать силу воде ----------
  push(ride, air, inp) {
    const g = this.g, r = g.r, w = g.w, id = this.id;
    if (ride && r.landT < 0.11 && r.landV > 4 && r.mode === 'face') return g.bounce(r.landT < 0.05 ? 2 : 1, r.landV); // чуть опоздал: игра прощает
    if (ride && r.mode === 'rail') { const q = 1 - Math.min(1, Math.abs(r.bal) * 2); r.mode = 'face'; r.th = 0.35; g.launch(g.F, true, 0.55 + 0.6 * q); g.trick(q > 0.7 ? 'Сорвался с ровной доски' : 'Сорвался с гребня', 160 + 260 * q, { quiet: true }); this.fx(0.8); return; }
    if (this.thr) { this.jumpOff(); return; }
    const v = this.v1.id;
    if (ride) {
      if (r.qte) { if (id === 'mantis') this.strike(inp); else { g.leap(); this.fx(1); } return; }
      if (v === 'sew') return this.sew(); if (this.rec > 0) return; if (v === 'smack') return this.smack(); if (v === 'strike') return this.strike(inp); if (v === 'punch') return this.punch(); if (v === 'freeze') return this.freeze(); return this.pump();
    }
    if (air) {
      const a = r.air, tc = this.tc(); if (tc < 0.34) { if (a.bn == null || g.t - a.bn > 0.25) { a.bn = g.t; g.audio.tone(320, 0.05, 0.08, 'sine'); } return; }
      if (v === 'sew') return this.sew();
      if (id === 'elastic' && !a.two) { a.two = true; r.vel.y = Math.max(r.vel.y, 0) + 8.5; a.T += 0.8; a.gap = 9; this.act('punchD', 0.34); this.arm = { dir: V3(0.15, -1, 0.1), L: Math.min(9, 2 + Math.max(0, r.pos.y - 0)), t: 0, T: 0.34 }; g.audio.tone(140, 0.3, 0.3, 'triangle', 0, 520); g.trick('Второй прыжок', 200, { quiet: true }); g.kick = 0.6; return; }
      // удар вниз: чем быстрее падаешь, тем выше подбросит, если попадёшь в такт
      r.vel.y = Math.min(r.vel.y, 0) - 10; a.slam = true; r.slam = true; this.act('stomp', 0.5); g.audio.whoosh(); g.audio.tone(95, 0.25, 0.35, 'sine', 0, 45); if (id === 'mantis') { this.react(); r.vel.x += g.base * 0.15; }
    }
  }
  fx(k) { const g = this.g; g.kick = Math.max(g.kick || 0, k); g.shake = Math.max(g.shake, k * 0.3); g.rumble(k * 0.6); }
  // толчок: сила зависит от нагрузки. Частить бесполезно, ноги устают
  pump() {
    const g = this.g, r = g.r, q = this.ld, on = q > 0.62, tube = g.inTube, k = (tube ? 0.30 : 0.07 + 0.33 * q) / (1 + this.tired * 1.6) * (this.heavy ? 0.85 : 1); this.rec = 0.36; this.tired += on ? 0.2 : 0.8; r.V += g.base * k; g.rig.hit(-3 - 3 * q); this.act('extend', 0.26); this.fx(0.25 + q * 0.7); g.sheet(0.5 + q); g.fan(g.F, 30 + 90 * q | 0, 1, 0.9 + q * 0.6); g.dent(0.25 + q * 0.4);
    g.audio.noise(420, 1700, 0.26, 0.2 + 0.35 * q, 'bandpass', 0.7); if (on) { this.streak = (g.t - (this.lastOn ?? -9) < 3.2 ? this.streak || 0 : 0) + 1; this.lastOn = g.t; g.audio.tone(262 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, this.streak - 1)] / 12), 0.2, 0.2); g.trick(this.streak > 1 ? `В такт ×${this.streak}` : 'Толчок в такт', 120 + 60 * this.streak, { quiet: this.streak % 3 !== 0 }); g.addFlow(0.03); } else if (tube) g.trick('Пробой', 260, { quiet: true });
  }
  // верхний поворот: доска бьёт в гребень, вода летит веером, нос падает вниз
  smack() {
    const g = this.g, r = g.r, q = this.v1.q, w = g.w; this.rec = 0.45; r.th = -0.55 - 0.45 * q; r.thv = -3; r.V += g.base * (0.08 + 0.2 * q); r.up = 0; r.upF = 0; r.cut = true; g.shake = Math.max(g.shake, 0.35 + 0.4 * q); this.fx(0.5 + 0.5 * q); this.act('snap', 0.42); g.rig.hit(4); g.sheet(1.2 + q, 1); g.fan(g.F, 120 + 160 * q | 0, 1, 1.6 + q); g.dent(0.7); g.stop = q > 0.7 ? 0.045 : 0; g.audio.splash(0.6 + 0.4 * q); g.audio.noise(2600, 500, 0.35, 0.4 * q, 'highpass'); if (this.id === 'mantis') this.react();
    g.trick(q > 0.7 ? 'Снёс гребень' : 'Удар по гребню', 320 + 620 * q, { note: q > 0.85 ? 'чисто' : '' }); if (this.heavy) { w.curl -= 6; g.addFlow(0.04); }
  }
  // Лио: камешек по озеру. Кулак бьёт воду позади, тело летит низкой дугой
  punch() {
    const g = this.g, r = g.r, q = this.ld, tube = g.inTube; this.rec = 0.3; this.react(); this.act('punchB', 0.4); this.arm = { dir: V3(-0.85, -0.5, 0.15), L: 5.5, t: 0, T: 0.36 }; r.V += g.base * (0.1 + 0.22 * q); g.audio.tone(170, 0.3, 0.32, 'triangle', 0, 560); this.fx(0.5 + q * 0.4); g.sheet(0.9 + q); g.dent(0.8); g.burst(r.pos, 40, 0.3, 6);
    if (tube) { r.V += g.base * 0.22; g.trick('Рикошет от стены', 300, { quiet: true }); return; } g.launch(g.F, false, 0, 6.2 + 3.4 * q + fOf(r.v) * 2.2); r.air.skip = true; g.trick(q > 0.62 ? 'Камешек в такт' : 'Камешек', 140 + 200 * q, { quiet: true });
  }
  // Шэн: рывок по прямой. Второй в ритм режет гребень, третий бьёт вниз
  strike(inp) {
    const g = this.g, r = g.r; const cb = this.beat1 != null && g.t - this.beat1 < 0.85 && g.t - this.beat1 > 0.2 ? (this.cb || 0) + 1 : 1; this.cb = cb; this.beat1 = g.t; this.rec = 0.2; this.react(); if (r.qte) g.leap(); this.dash = 0.3; r.inv = Math.max(r.inv, 0.5);
    r.dth = cb === 2 ? 1.05 : inp.steer > 0.3 ? 0.95 : inp.steer < -0.3 ? -0.85 : clamp(r.th, -0.3, 0.3); r.V = Math.max(r.V, g.base * 1.15) + g.base * 0.22; this.act(cb === 2 ? 'strike2' : 'mantis', 0.36); g.audio.whoosh(); g.audio.tone(90 + cb * 40, 0.2, 0.35, 'sine', 0, 45); this.fx(0.6); g.sheet(0.8 + cb * 0.3); g.fan(g.F, 80, 1, 1.5);
    g.trick(['', 'Удар богомола', 'Срез сквозь гребень', 'Третий удар'][Math.min(3, cb)], 180 * cb, { quiet: cb < 2 }); if (cb >= 2) r.cutUp = 0.6;
  }
  freeze() { const g = this.g, r = g.r, w = g.w; this.ch -= 1; this.rec = 0.3; this.react(); this.iceT = 3; r.V += g.base * 0.2; this.act('extend', 0.3); this.fx(0.5); g.audio.tone(1400, 0.3, 0.12, 'triangle', 0, 2600); g.audio.noise(5200, 1400, 0.5, 0.25, 'highpass'); for (let i = 0; i < 60; i++) g.scn.spray(r.pos.x + Math.random() * 14, r.pos.y + Math.random(), r.pos.z + Math.random() * 3 - 1, r.V * 0.8, 1 + Math.random() * 3, w.c, 0.07, 0.9, ICE, 1, 5); g.trick('Стена во льду', 200, { quiet: true }); }

  // ---------- ПКМ: держать и копить ----------
  shape(ride, air, inp, up, dt) {
    const g = this.g, r = g.r, w = g.w, on = inp.a2, id = this.id;
    if (ride && r.mode === 'rail') { if (on) { this.charge = Math.min(1, this.charge + dt * 0.9); r.balV *= Math.exp(-3.5 * dt); this.act('crouch', 0.1); } else if (up && this.charge > 0.25) { const c = this.charge; this.charge = 0; r.mode = 'face'; r.th = 0.35; g.launch(g.F, true, 0.4 + 0.9 * c); g.trick('Выпрыгнул с гребня', 180 + 300 * c, { quiet: true }); this.fx(0.7); } else this.charge = 0; return; }
    if (id === 'elastic' || id === 'thread') { if (this.p2 && !this.tie) this.tieTo(ride); if (this.tie) { if (on) this.tied(ride, inp, dt); else this.untie(true); } return; }
    if (air) { this.hold = 0; return; } // в воздухе ПКМ держит доску, это считает game.air
    if (id === 'mantis') {
      if (on) { this.snake = true; this.hold += dt; if (r.qte) { if (this.hold < 0.45 || this.p2) { r.qte = null; w.curl = r.x - w.tl * 0.3; r.V += g.base * 0.5; r.inv = 1; this.fx(1); g.stop = 0.06; g.sheet(1.6); g.trick('Отвёл волну', 900); g.audio.ring(); } else if (this.hold < 3) r.qte.t = Math.max(r.qte.t, 0.5); } g.goLive('snake', 'Стойка змеи', 260, dt); } else { this.hold = 0; if (g.live && g.live.k === 'snake') g.endLive(); } return;
    }
    if (id === 'ice') { if (on) { this.belly = true; this.hold += dt; g.goLive('belly', 'На пузе', 300, dt); } else { if (g.live && g.live.k === 'belly') g.endLive(); if (up && this.hold > 0.3 && fOf(r.v) > 0.62 && r.th > 0.2) { g.launch(g.F, true, 0.9); g.trick('Вылетел с пуза', 420, { quiet: true }); this.fx(0.8); } this.hold = 0; } return; }
    // рука в воде: доска вертится вокруг руки, поворот копит силу в три ступени
    if (on) {
      this.drift = true; const was = this.tier; this.charge = Math.min(1.7, this.charge + dt * (g.inTube ? 0.8 : 0.18 + 1.15 * Math.abs(r.edge)) * (this.heavy ? 1.25 : 1)); this.tier = this.charge > 1.5 ? 3 : this.charge > 0.9 ? 2 : this.charge > 0.4 ? 1 : 0; if (this.tier > was) { g.audio.tone([0, 392, 494, 659][this.tier], 0.16, 0.2, 'triangle'); g.rumble(0.2 * this.tier); }
      if (Math.random() < dt * 80) { const s = r.edge < 0 ? 1 : -1; TMP.copy(g.F.V).multiplyScalar(-s * 0.8).add(r.pos); g.scn.spray(TMP.x, TMP.y + 0.1, TMP.z, r.V * 0.35, 2 + Math.random() * 3, w.c + R1() * 2, 0.16 + 0.06 * this.tier, 0.6, TIER[this.tier]); }
    } else if (up && this.tier) { const t = this.tier; r.V += g.base * [0, 0.16, 0.32, 0.5][t]; this.fx(0.3 + 0.25 * t); g.sheet(0.7 + 0.4 * t); g.fan(g.F, 50 * t, 1, 1.2 + 0.2 * t); this.act('extend', 0.3); g.audio.whoosh(); g.trick(g.inTube ? 'Выстрел из трубы' : ['', 'Поворот с рукой', 'Глубокий поворот', 'Развернул волну'][t], [0, 160, 380, 800][t], { quiet: t < 3 }); g.addFlow(0.02 * t); this.charge = 0; this.tier = 0; }
    else { this.charge = 0; this.tier = 0; }
  }
  // за что ухватиться: медуза впереди, иначе гребень
  tieTo(ride) {
    const g = this.g, r = g.r, w = g.w; let it = null, bd = 40; for (const q of g.items) if (q.type === 'jelly' || q.type === 'gate') { const d = q.mesh.position.distanceTo(r.pos); if (q.mesh.position.x > r.pos.x + 4 && d < bd) { bd = d; it = q; } }
    const el = this.id === 'elastic', T = (this.tie = { it, x: r.x + (el ? 9 : 7) + r.V * (el ? 0.18 : 0.12), at: V3(), t: 0, q: 0, D0: 0, air: !ride }); this.react(); this.anchor(0); T.D0 = T.at.distanceTo(r.pos); if (ride && !it) T.sky = false; else if (!it) { T.sky = !el; if (T.sky) T.off = V3(13, 11, 0); this.anchor(0); T.D0 = T.at.distanceTo(r.pos); }
    T.L = el ? 4 : T.D0 * 0.96; g.audio.tone(el ? 180 : 640, 0.3, 0.2, 'triangle', 0, el ? 420 : 1100); g.audio.whoosh(); void w;
  }
  anchor(dt) { const T = this.tie, g = this.g, w = g.w; if (T.it && !T.it.dead) { T.at.copy(T.it.mesh.position); if (T.it.type === 'jelly') T.at.y -= 0.6; return; } if (T.sky) { if (!T.set) { T.set = true; T.at.copy(g.r.pos).add(T.off); T.rz = T.at.z - w.Z; } T.at.x += g.base * 0.35 * dt; T.at.z = T.rz + w.Z; return; } T.x += g.base * (this.id === 'elastic' ? 1.0 : 0.4) * dt; frame(w, T.x, RV, this.F); T.at.copy(this.F.P); }
  tied(ride, inp, dt) {
    const g = this.g, r = g.r, T = this.tie, el = this.id === 'elastic'; T.t += dt; this.anchor(dt); D.subVectors(T.at, r.pos); const L = D.length() || 1; if (T.at.x < r.pos.x - (el ? 2 : 14) || T.t > 6) { this.untie(true); return; }
    if (el) {
      T.q = clamp((L - 5) / 17, 0, 1); if (ride) { // рука держит слабо, но помнит растяжение. Тяни вниз и назад
        const f = fOf(r.v); r.V = damp(r.V, g.base * (inp.down ? 0.72 : 0.94), 1.6, dt); if (!inp.steer && f > 0.12) r.th = damp(r.th, -0.55, 4, dt); r.wob = Math.max(r.wob || 0, T.q * 0.2); if (Math.random() < dt * 20 * T.q) g.rumble(T.q * 0.3);
        const st = Math.floor(T.q * 5); if (st > (T.st || 0)) { g.audio.tone(150 + 60 * st, 0.12, 0.14, 'triangle'); } T.st = st;
      } else { const a = clamp((L - 2.5) * 4.2, 0, 46); r.vel.addScaledVector(D, a / L * dt); r.vel.multiplyScalar(Math.exp(-0.35 * dt)); r.air.T += dt; if (L < 3) this.untie(true); }
    } else { T.q = clamp(T.t / 1.2, 0, 1);
      if (ride) { // маятник на стене: нить натянулась, скорость поворачивает вокруг узла и не теряется
        const F = g.F, m = F.metric, px = r.pos.x - T.at.x, pv = (r.v - RV) * m, d = Math.hypot(px, pv), ax = g.base * 0.4; let ux = r.V * Math.cos(r.th) - ax, uv = r.V * Math.sin(r.th); T.L = Math.max(9, T.L - 11 * dt); if (d >= T.L) { const s = Math.hypot(ux, uv), tx = -pv / d, tv = px / d, k = ux * tx + uv * tv >= 0 ? 1 : -1, in_ = Math.min(13, (d - T.L) * 3 + 4), sr = Math.sqrt(Math.max(9, s * s - in_ * in_ * 0.5)); ux = tx * sr * k - px / d * in_; uv = tv * sr * k - pv / d * in_; r.th = clamp(Math.atan2(uv, Math.max(0.2, ux + ax)), -1.3, 1.28); r.V = clamp(Math.hypot(ux + ax, uv) * 1.004, g.base * 0.8, g.base * 1.9); T.taut = true; r.thv = 0; } }
      else { TMP.copy(r.vel); TMP.x -= g.base * 0.35; D.negate(); const d = D.length(); if (d > T.L) { const o = TMP.dot(D) / d; if (o > 0) { const s = TMP.length(); TMP.addScaledVector(D, -o / d); if (TMP.lengthSq() > 0.01) TMP.setLength(s); r.vel.set(TMP.x + g.base * 0.35, TMP.y, TMP.z); } r.pos.addScaledVector(D, -(d - T.L) / d * Math.min(1, dt * 12)); } r.air.T += dt; g.goLive('hang', 'На нити', 420, dt); }
    }
  }
  untie(live) {
    const g = this.g, r = g.r, T = this.tie; this.tie = null; if (g.live && g.live.k === 'hang') g.endLive(); if (!live || !g.w) return; const el = this.id === 'elastic', q = T.q; this.fx(0.3 + q * 0.7);
    if (r.state === 'water') { if (el) { if (q < 0.08) return; const F = g.F; D.subVectors(T.at, r.pos); r.fling = 0.55; r.flTh = clamp(Math.atan2(Math.max(2, (RV - r.v) * F.metric), Math.max(3, D.x)) + 0.25, 0.6, 1.12); r.V = g.base * (1.1 + 0.75 * q); r.flQ = q; this.act('fling', 0.55); g.audio.tone(120, 0.35, 0.45, 'sawtooth', 0, 700); g.audio.whoosh(); g.sheet(1 + q); g.dent(0.6 + q); g.trick(q > 0.75 ? 'Рогатка до упора' : 'Рогатка', 200 + 700 * q, { quiet: q < 0.6 }); }
      else if (T.taut) { r.V += g.base * 0.15; if (r.th > 0.55 && fOf(r.v) > 0.5) { g.launch(g.F, true, 0.9); this.act('fling', 0.4); } g.trick('Маятник', 240 + 300 * Math.max(0, Math.sin(r.th)), { quiet: true }); } }
    else if (r.state === 'air') { r.vel.y = Math.max(r.vel.y, 2) + (el ? 4.5 : 2.5) * (0.4 + 0.6 * q); r.vel.x = clamp(r.vel.x, g.base * 0.8, g.base * 1.7); r.air.two = false; r.air.gap = Math.max(r.air.gap || 0, 3); g.solve(); this.act('fling', 0.35); g.trick(el ? 'Подтянулся' : 'Маятник в небе', 320, { quiet: true }); g.audio.whoosh(); }
  }
  // поправка к скорости и повороту для физики езды
  mod() { let v = 1, t = 1, up = 0.85, dn = 0.85; if (this.dash > 0) { v *= 1.3; up = 0.1; } if (this.snake) { v *= 1.06; t *= 1.75; up = 0.15; } if (this.belly) { v *= 1.05; t *= 0.5; dn = 1.9; up = 0.5; } if (this.drift) { v *= this.g.inTube ? 0.7 : 0.94; t *= this.heavy ? 1.45 : 1.7; } if (this.iceT > 0 || (this.id === 'ice' && this.ut > 0)) { v *= 1.15; up = 0.1; } return { v, t, up, dn }; }
  grab(inp) { return this.id === 'elastic' || this.id === 'thread' || !inp.a2 ? null : inp.up && !inp.down ? 'g12' : inp.down ? 'g2' : Math.abs(inp.steer) > 0.6 && this.g.need2('super') ? 'g3' : 'g1'; }
  // отскок: 0 нет, 1 хорошо, 2 точно в такт
  quality() { const g = this.g, a = g.r.air, W = this.B.win * (1 - Math.min(0.35, (g.chain || 0) * 0.05)), d = a.bn == null ? 9 : g.t - a.bn, q = d < 0.07 * W ? 2 : d < 0.18 * W ? 1 : 0; return this.id === 'elastic' && this.ut > 0 && !g.input.down ? Math.max(1, q) : q; }
  ult() { const g = this.g; this.ut = this.K.ut; g.flowT = g.flowMax = this.K.ut; g.ui.announce(this.K.u, 'flow'); this.react(); g.shake = 0.8; g.kick = 1; g.stop = 0.12; g.audio.flow(); g.dent(1.4); this.ch = this.K.ch; for (let i = 0; i < 160; i++) { const a = i / 160 * 6.283, s = 9 + Math.random() * 5; g.scn.spray(g.r.pos.x, g.r.pos.y + 0.7, g.r.pos.z, (g.r.V || 0) * 0.9 + Math.cos(a) * s, 1 + Math.random() * 3, (g.w ? g.w.c : 0) + Math.sin(a) * s, 0.10, 1.3, this.tone(), 1, 2, 0); } }
  tone() { const c = new THREE.Color(this.K ? this.K.col : '#ffc83d').convertLinearToSRGB(); return V3(c.r, c.g, c.b).multiplyScalar(1.25); }

  // ---- нить-рельс: дуга над гребнем, привязана к волне ----
  sew() { const g = this.g, r = g.r, w = g.w, night = g.scn.pl > 0.5, L = g.base * (night ? 4.2 : 3.2); if (this.tie) this.untie(false); this.ch -= this.ut > 0 ? 0.3 : 1; this.react(); this.fx(0.5); g.endLive(); r.offT = r.offD; this.thr = { x0: r.x, L, y0: r.pos.y, z0: r.pos.z - w.Z, k: 0, H: w.H0 + 2.5 + Math.random() * 2, a: 0 }; r.state = 'air'; r.mode = 'face'; g.inTube = false; r.air = { g: 13, T: 9, lip: true, t: 0.3, spin: 0, flip: 0, sv: 0, fv: 0, grabs: {}, top: r.pos.y, y0: r.pos.y, q0: r.q.clone(), k: 1, onRail: true }; r.vel.set(Math.max(r.V, g.base), 0, 0); g.audio.tone(520, 0.5, 0.14, 'triangle', 0, 1180); g.audio.whoosh(); this.rail.visible = true; }
  at(k, out) { const T = this.thr, w = this.g.w, e = k * k * (3 - 2 * k), x = T.x0 + k * T.L, up = Math.sin(Math.min(1, k * 1.12) * Math.PI * 0.62); const y = T.y0 + (T.H - T.y0) * up + Math.sin(k * 9) * 0.35 * (1 - k), z = T.z0 + (bend(w, x) + w.H0 * 0.42 - T.z0) * e; return out.set(x, y, z + w.Z); }
  jumpOff() { this.off_ = true; }
  ridden(dt, inp) {
    const g = this.g, r = g.r, T = this.thr, w = g.w; if (!w || r.state !== 'air') { this.thr = null; this.rail.visible = false; return; }
    const sp = Math.max(damp(r.V, g.base * 1.28, 2.2, dt), g.base * 0.8); r.V = sp; T.k += sp * dt / T.L; this.at(Math.min(T.k, 1), A); this.at(Math.min(T.k + 0.02, 1.02), B); r.pos.copy(A); r.x = A.x; r.vel.subVectors(B, A).normalize().multiplyScalar(sp); r.vel.z = 0; r.air.t = Math.max(r.air.t, 0.3); r.air.top = Math.max(r.air.top, r.pos.y); r.air.gap = 5; g.goLive('thr', 'По нити', 620 * (this.ut > 0 ? 1.4 : 1), dt); if (Math.random() < dt * 90) g.scn.spray(A.x, A.y, A.z, sp * 0.3, 1 + Math.random() * 2, w.c, 0.05, 0.6, this.tone(), 1, 5, 0);
    if (T.k >= 1 || ((this.off_ || (inp.jump && !r.jh)) && T.k > 0.1)) { r.jh = true; r.air.onRail = false; r.vel.y = Math.max(r.vel.y, T.k < 1 ? 7.5 : 3.5); r.vel.x = sp; r.air.t = 0.2; r.air.lip = true; g.endLive(); this.thr = null; this.fade = 0.8; g.solve(); if (T.k < 1) this.fx(0.5); } this.off_ = false;
  }

  // ---------- камешек ----------
  toss(q) { const g = this.g, r = g.r, a = g.cy, s = 11 + 15 * q; if (this.st) return; this.st = { p: V3(r.pos.x + Math.cos(a) * 0.5, r.pos.y + 0.75, r.pos.z + Math.sin(a) * 0.5), v: V3(Math.cos(a) * s, 0.6 + 1.6 * q, Math.sin(a) * s), n: 0, t: 0 }; this.stone.visible = true; this.act('toss', 0.4); g.audio.noise(1200, 2600, 0.18, 0.14); }
  stones(dt) {
    const s = this.st, g = this.g; if (!s) return; s.t += dt; s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); const X = wx(s.p.x, s.p.z), Z = wz(s.p.x, s.p.z), ground = g.scn.T.at(X, Z), y = amb(s.p.x, s.p.z), h = Math.hypot(s.v.x, s.v.z); this.stone.position.copy(s.p); this.stone.rotation.y += dt * 26;
    const end = () => { this.st = null; this.stone.visible = false; if (s.n > 1) { const W = g.ws || {}, rec = s.n > (W.skips || 0); g.ui.toast(`Блинчик: ${s.n} ${s.n < 5 ? 'касания' : 'касаний'}${rec ? ', рекорд' : ''}`); if (rec && g.ws) { W.skips = s.n; g.keep(); g.reward(s.n * 2); } } };
    if (ground > y && s.p.y < ground + 0.05) { g.audio.noise(500, 160, 0.12, 0.14, 'lowpass'); return end(); }
    if (s.p.y < y) { g.scn.ripple.splat(X, Z, 0.55, -0.5, 0.9); const k = Math.min(1, h / 18); for (let i = 0; i < 16 + 20 * k; i++) g.scn.spray(s.p.x, y + 0.05, s.p.z, s.v.x * 0.3 + R1() * 1.2, 1.2 + Math.random() * 2.6 * k + 0.6, s.v.z * 0.3 + R1() * 1.2, 0.12, 0.6); g.audio.tone(700 + s.n * 90, 0.07, 0.12, 'sine', 0, 300 + s.n * 60); if (h > 5.5 && s.n < 14) { s.n++; s.p.y = y + 0.02; s.v.y = Math.max(1.35, Math.abs(s.v.y) * 0.72); s.v.x *= 0.84; s.v.z *= 0.84; } else { g.audio.splash(0.12); end(); } } else if (s.t > 7) end();
  }

  // рука или нить: конец считается в точке привязки или по направлению удара
  ropes(dt) {
    const g = this.g, K = this.K, el = this.id === 'elastic'; if (this.thr || this.fade > 0) { this.fade = this.thr ? 0.8 : this.fade - dt; if (this.thr) this.last = { ...this.thr }; const keep = this.thr; this.thr = this.thr || this.last; if (g.w && this.thr) { const p = this.rg.attributes.position, wd = 0.045 * Math.min(1, this.fade * 2); for (let i = 0; i < this.N; i++) { this.at(i / (this.N - 1), A); p.setXYZ(i * 2, A.x, A.y - 0.05 - wd, A.z - wd); p.setXYZ(i * 2 + 1, A.x, A.y - 0.05 + wd, A.z + wd); } p.needsUpdate = true; this.rail.visible = this.fade > 0; } else this.rail.visible = false; this.thr = keep; } else this.rail.visible = false;
    const a = this.arm, T = this.tie; this.reach = null; if (a) { a.t += dt; if (a.t > a.T) this.arm = null; } if (!K || (!a && !T)) { this.rope.visible = false; return; }
    A.set(0.3, 0.95, -0.1).applyQuaternion(g.riderG.quaternion).add(g.riderG.position); if (T) { B.copy(T.at); const k = clamp(T.t / 0.12, 0, 1); B.sub(A).multiplyScalar(k).add(A); } else if (a.to === 'board') B.copy(g.boardG.position); else if (a.pt) { B.copy(a.pt).sub(A).multiplyScalar(Math.sin(Math.min(1, a.t / a.T * 1.1) * 2.6) ** 0.5).add(A); } else B.copy(A).addScaledVector(TMP.copy(a.dir).normalize(), a.L * Math.sin(clamp(a.t / a.T, 0, 1) * Math.PI) ** 0.6);
    if (el) { this.rope.visible = false; (this.rp ||= V3()).copy(B); this.reach = this.rp; return; } // у Лио тянется настоящая рука, её рисует rider.js
    this.rope.material.color.set('#ffd0e4'); this.rope.material.emissive.set('#ff3f86'); this.rope.material.emissiveIntensity = 1.4; D.subVectors(B, A); const L = D.length() || 0.01; this.rope.position.copy(A).addScaledVector(D, 0.5); this.rope.quaternion.setFromUnitVectors(UP, D.divideScalar(L)); this.rope.scale.set(0.018, L, 0.018); this.rope.visible = true;
  }
}
const A = V3(), B = V3(), D = V3(), TMP = V3(), UP = V3(0, 1, 0), GLOW = V3(0.3, 1.2, 1.6), ICE = V3(0.8, 1, 1.15), TIER = [undefined, V3(1, 0.95, 0.7), V3(1, 0.8, 0.25), V3(1, 0.45, 0.28)];
void seaY; void ang; void sg; void vOf;
