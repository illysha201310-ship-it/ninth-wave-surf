// Открытое море: ожидание сета, гребля, соперники, езда, трюки, падение под воду, камера мышкой
import { Moves } from './moves.js';
import * as THREE from '../vendor/three.module.js';
import { wx, wz, lx, lz, fr, VF, VL, ss, sea, makeWave, stepWave, bend, col, frame, newFrame, faceAt, backAt, roofAt, inBand, inWater, seaY, point, amb } from './wave.js';
import { BOARDS, makeBoard, rocker } from './boards.js';
import { makeRider, RIVALS } from './rider.js';
import { createBeach } from './beach.js';
import { rideCore, vOf, fOf } from './ride.js';
import { Kit } from './kits.js';
import { World } from './world.js';
import { makeJelly, makeHoop, BELL } from './things.js';
import { createLife } from './life.js';
import { createDeep } from './deep.js';
import { createStage } from './stage.js';
import { Race } from './race.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), PI = Math.PI, TAU = PI * 2, ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const UP = V3(0, 1, 0), AX = V3(1, 0, 0), AZ = V3(0, 0, 1);
export const CONTEST = 360;
// что умеет серфер с каждым уровнем. Прыжок, вращение, инди, скольжение и труба есть сразу
export const SKILLS = [['spin', 2, 'Оборот 360 на воде', 'K на волне'], ['shaka', 2, 'Шака', 'L на волне'], ['slide', 3, 'Пауэрслайд', 'S вместе с A или D'], ['flip', 3, 'Сальто', 'S или W в воздухе'], ['method', 4, 'Метод', 'K в воздухе'], ['flow', 5, 'Поток', 'Shift, когда шкала полная'], ['nose', 6, 'Хэнг-тен', 'J на волне'], ['super', 7, 'Супермен', 'L в воздухе'], ['loop', 8, 'Петля в трубе', 'A внутри трубы'], ['rocket', 9, 'Ракета', 'J и K в воздухе']];
const LV = Object.fromEntries(SKILLS.map(([k, l]) => [k, l])), NAMES = Object.fromEntries(SKILLS.map((q) => [q[0], q[2]])), RV = VL + 0.75 * 0.28 * (1 - VL);
function blob() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.45, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); }

const PLAIN = new Set(['Срез с гребня', 'Нижний поворот', 'Спутная струя', 'Спуск с гребня', 'Течение', 'Карв', 'Оттеснил', 'Перелёт', 'Пауэрслайд']);
export class Game {
  constructor(scene, cam, scn, ui, audio) {
    Object.assign(this, { scene, cam, scn, ui, audio }); this.F = newFrame(); this.t = 0; this.mode = 'menu';
    this.cy = -PI / 2; this.cp = 0.2; this.oy = 0; this.op = 0; this.mouseT = 9; this.zoom = 1; this.dist = 6; this.camUp = V3(0, 1, 0); this.ty = 0; this.fov = 68; this.shake = 0;
    this.boardG = new THREE.Group(); this.riderG = new THREE.Group(); scene.add(this.boardG, this.riderG);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshBasicMaterial({ color: 0x00131c, map: blob(), transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false })); this.shadow.renderOrder = 2; scene.add(this.shadow);
    this.pools(); this.riders = {}; this.items = []; this.beach = createBeach(scene, scn.U, scn.spray);
    this.rivals = RIVALS.map((d, i) => { const rig = makeRider(d), b = makeBoard(BOARDS.find((q) => q.id === d.board)).clone(), G = new THREE.Group(); G.add(rig.group, b); scene.add(G); return { d_: d, dist: 14, rig, G, i, x: 0, z: 0, a: -PI / 2, sp: 0, st: 'sit', q: new THREE.Quaternion(), score: 0, best: [0, 0], F: newFrame(), ph: i * 2 }; });
    this.racers = []; this.kit = new Kit(this); this.world = new World(this); this.stage = createStage(this); this.racers.push(this.world.ray); this.race = new Race(this);
  }
  get open() { return !!this.spot && !!this.spot.world && this.mode !== 'menu'; }
  pools() {
    const st = new THREE.Shape(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU + PI / 2, r = 0.36 + 0.15 * Math.cos(5 * (a - PI / 2)) + 0.02 * Math.cos(10 * (a - PI / 2)); i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new THREE.ExtrudeGeometry(st, { depth: 0.1, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 6 }); sg.translate(0, 0, -0.05); const sm = new THREE.MeshStandardMaterial({ color: 0xffb21a, emissive: 0xff7a00, emissiveIntensity: 0.6, roughness: 0.35 });
    const mk = (n, f) => Array.from({ length: n }, () => { const m = f(); m.visible = false; this.scene.add(m); return m; });
    this.pool = { jelly: mk(10, () => makeJelly(this.scn.U)), rock: mk(10, () => new THREE.Mesh(ROCKG, ROCKM)), star: mk(44, () => new THREE.Mesh(sg, sm)), gate: mk(5, makeHoop) };
    this.life = createLife(this); this.deep = createDeep(this); this.scn.onWhale = (d) => { const k = clamp(1 - d / 260, 0, 1); this.audio.noise(170, 45, 2.2, 0.9 * k, 'lowpass', 0.4); this.audio.splash(0.8 * k); };
  }
  has(k) { return !LV[k] || (this.lvl ?? 99) >= LV[k]; }
  need(k) { if (this.has(k)) return true; if (this.t > (this.lockT || 0)) { this.lockT = this.t + 5; this.ui.lock(NAMES[k], LV[k]); } return false; }
  // плавный переход: серфер долетает из старой точки в новую, а не телепортируется
  glide(old, T, arc = 0) { const r = this.r; r.off.copy(old).sub(r.pos); r.offT = 0; r.offD = T; r.arc = arc; }
  addOff() { const r = this.r; if (r.offT >= r.offD) return; const k = r.offT / r.offD, e = (1 - k) * (1 - k) * (1 + 2 * k); r.pos.addScaledVector(r.off, e); r.pos.y += r.arc * Math.sin(k * PI); }
  get ride() { return !!this.w && (this.r.state === 'water' || this.r.state === 'air'); }
  setLook(board, rider) {
    if (this.board !== board) { this.board = board; this.boardG.clear(); this.boardM = makeBoard(board); this.boardG.add(this.boardM); this.trailC = V3(...new THREE.Color(board.trail).convertLinearToSRGB().toArray()); this.sprC = this.trailC.clone().lerp(V3(1, 1, 1), 0.55); }
    if (this.riderDef !== rider) { this.riderDef = rider; this.riderG.clear(); this.rig = this.riders[rider.id] ||= makeRider(rider); this.riderG.add(this.rig.group); }
  }

  start(spot, mode, board, rider) {
    if (this.best) { this.lastBest = this.best; this.lastTotal = this.total; this.lastStars = this.stars; this.lastWaves = this.waves.length; }
    this.race.end(); this.auto2 = false; this.flowIn = 0; this.spot = spot; this.mode = mode; this.setLook(board, rider); this.stage.show(mode === 'menu', spot); this.scn.setSpot(spot); this.scn.clearTrail(); this.life.reset(); for (const i of this.items) i.mesh.visible = false; this.items = [];
    const open = spot.world && mode !== 'menu'; if (this.world.on) this.world.leave(); if (!open && mode !== 'menu') this.scn.setFrame(0, -2700, spot.trial ? 2400 : -100); this.t = 0; this.pT = this.pH = null; this.far = false; if (!open) sea.t = 0; sea.waves = []; this.kit.set(this.world.kitOf(rider)); this.ui.kit(this.kit); this.time = CONTEST; this.over = false; this.inTube = false; this.w = null; this.warp = 1;
    this.total = 0; this.waves = []; this.stars = 0; this.score = 0; this.mult = 1; this.comboT = 0; this.flow = 0; this.flowT = 0; this.recent = []; this.best = { trick: 0, name: '', air: 0, tube: 0, mult: 1, wave: 0 }; this.live = null; this.danger = 0; this.setN = 0; this.legN = 0; this.lockT = 0; if (this.mode !== 'menu') this.board = { ...board, ...(this.boost ? this.boost(board) : {}) };
    const menu = mode === 'menu'; this.lineup = { x: 8, z: 22 };
    this.chain = 0; this.stop = 0; this.kick = 0; this.r = { state: 'sea', x: menu ? -235 : 6, z: menu ? 60 : 30, a: menu ? -0.5 : -PI / 2, sp: 0, stam: 1, idle: 9, stroke: 0, pos: V3(), vel: V3(), nrm: V3(0, 1, 0), q: new THREE.Quaternion(), v: 0, V: 0, th: 0, thv: 0, edge: 0, yaw: 0, inv: 0, ph0: Math.random() * 6, charge: 0, floatT: 0, spinW: 0, spinCd: 0, tauntT: 0, up: 0, dive: 0, mode: 'face', off: V3(), offT: 1, offD: 0, arc: 0, arm: 0, hold: 0, hitT: 0, slide: 0, slideT: 0, bal: 0, balV: 0, railT: 0, qn: 0, age: 0 };
    this.cy = menu ? -0.62 : -PI / 2; this.cp = 0.07; this.oy = this.op = 0; this.dist = 6; this.ty = NaN; this.camUp.set(0, 1, 0); this.cat = null; this.dyw = this.dpt = 0;
    this.nextT = menu ? -14 : spot.legends ? 6 : 3.5; if (spot.race && !menu) this.race.begin(spot.race); else if (spot.trial && !menu) this.startTrial(); else if (!open) this.schedule(); this.scn.wh.x = 90; this.scn.wh.z = -110; this.scn.wh.next = 26; this.scn.wh.jump = null;
    this.rivals.forEach((R, i) => { Object.assign(R, { x: [-20, 26, 44][i], z: [34, 44, 27][i], a: -PI / 2, sp: 0, st: 'sit', score: 0, best: [0, 0], w: null, cool: 0 }); R.G.visible = !menu && !spot.trial && !spot.legends && !open; }); this.bot = { ph: 0, t: 0 }; this.beach.show(menu || open, spot); { const G = this.beach.G; if (open) { this.scn.W.add(G); G.position.set(0, 0, -236); } else { this.scene.add(G); G.position.set(0, 0, 262); } } if (menu) { this.r.state = 'beach'; this.scn.setChop(0.32); this.scn.setFill(1.7); } this.scn.menu = menu; ROCKM.color.set(spot.lava ? 0x1d1518 : 0x4a4a78); ROCKM.emissive.set(spot.lava ? 0x5a1400 : 0x1a2f66);
    for (const w of sea.waves) stepWave(w, 0); this.r.pos.set(this.r.x, seaY(this.r.x, this.r.z), this.r.z); if (open) this.world.enter(); this.place(0);
  }

  // ---------- сеты ----------
  schedule() { // держим в море все волны, которые видно до горизонта
    const s = this.spot, rnd = Math.random, menu = this.mode === 'menu'; if (s.trial && !menu) return; if (this.open) return this.sweep();
    while (this.nextT < sea.t + 1000 / (s.speed * 0.68)) {
      const n = menu || s.legends ? 1 : 3 + (rnd() < 0.35 ? 1 : 0), mega = !menu && this.setN > 0 && this.setN % 3 === 1, monster = this.setN > 0 && (mega || rnd() < 0.45) ? n - 1 : -1;
      for (let i = 0; i < n; i++) {
        const leg = s.legends && !menu ? s.legends[this.legN++ % s.legends.length] : null, k = menu ? 0.9 + rnd() * 0.35 : this.setN === 0 && i === 0 ? 0.75 : i === monster ? (mega ? Math.min(1.9, 62 / s.H) : 1.3) : 0.5 + rnd() * 0.6, H = leg ? leg.H : s.H * k, speed = leg ? 19 * Math.sqrt(H / 15) : s.speed * Math.sqrt(H / s.H);
        const xp = menu ? 0 : -24 + rnd() * 62, gap = this.pH ? (3 * H + 20 + 4 * this.pH) / (Math.min(speed, this.pS) * 0.68) + 1.5 : 0; if (this.pT != null) this.nextT = Math.max(this.nextT, this.pT + gap);
        const w = makeWave({ H, speed, hol: leg ? leg.hol || 1 : s.hol, tl: leg ? H * 2.1 : s.tl * Math.max(0.6, k), T: this.nextT, xp, rnd }); w.set = this.setN; w.i = i; w.n = n; w.big = i === monster; w.mega = i === monster && mega; w.leg = leg; if (menu) { w.Zend = 62; w.fade = 78; w.L = 1400; } this.sections(w); stepWave(w, 0); sea.waves.push(w); this.pT = this.nextT; this.pH = H; this.pS = speed; this.nextT += menu || s.legends ? s.P : s.P * 0.42;
      }
      this.setN++; this.nextT += menu ? 0 : rnd() * 1.5;
    }
    this.sweep();
  }
  sweep() {
    if (sea.waves.some((w) => w.amp <= 0)) { const dead = sea.waves.filter((w) => w.amp <= 0); this.items = this.items.filter((i) => !dead.includes(i.w) || (i.mesh.visible = false)); if (dead.includes(this.w)) this.toSea(true); sea.waves = sea.waves.filter((w) => w.amp > 0); }
  }
  sections(w) { let x = w.xp + 95 + Math.random() * 40; while (x < w.xp + w.L - 120) x = this.section(w, x); }
  section(w, x) { // трубы, трамплины, дорожки звёзд, струи-ускорители
    const s = this.spot, m = s.mix, S = w.H0 / 10, last = w.last || ''; let k = Math.random() * (m.stars + m.tube + m.ramp), type = 'stars'; for (const n of ['stars', 'tube', 'ramp']) if ((k -= m[n]) < 0) { type = n; break; }
    if (type === last && type !== 'tube') type = 'stars'; if (type === 'tube' && w.tubes.length >= 3) type = 'ramp'; if (type === 'ramp' && w.ramps.length >= 3) type = 'stars'; w.last = type; let L = w.speed * 3; const add = (...q) => (w.pts = [...(w.pts || []), ...q]);
    if (type === 'tube') { L = w.speed * (3.4 + Math.random() * (s.id === 'glass' ? 3 : 1.6)); w.tubes.push({ x0: x, x1: x + L, name: 'ТРУБА' }); add(...Array.from({ length: 6 }, (_, i) => ['star', x + 26 + i * (L - 46) / 6, vOf(0.3 + 0.12 * Math.sin(i))]));  }
    else if (type === 'ramp') { L = w.speed * 2.8 + 18 * S; w.ramps.push({ x0: x, x1: x + L, name: 'ТРАМПЛИН' }); add(...Array.from({ length: 5 }, (_, i) => ['star', x + L * (0.18 + i * 0.07), vOf(0.15 + i * 0.19)]), ...[0, 1, 2].map((i) => ['jelly', x + L * 0.5 + w.speed * (0.95 + i * 1.45), 0, { h: w.H0 * 1.2 + 1.2 + i * 2.2, dz: 2.2 + 0.8 * Math.sin(x + i * 2) }])); L += w.speed * 2.2; }
    else { add(...Array.from({ length: 7 }, (_, i) => ['star', x + i * L / 7, vOf(0.42 + 0.3 * Math.sin(x + i * 0.8))])); if (s.trial) for (let i = 0; i < 2; i++) add(['rock', x + L * (0.15 + i * 0.5), vOf(0.15 + Math.random() * 0.6)]); }
    return x + L + w.speed * (s.trial ? 0.9 + Math.random() * 0.8 : 1.6 + Math.random() * 1.6);
  }
  // испытание: сразу на волне, волна не кончается, пока не проедешь дистанцию
  startTrial() {
    const s = this.spot, w = makeWave({ H: s.H, speed: s.speed, hol: s.hol, tl: s.tl, T: -30, xp: -200 }), r = this.r; w.Zend = 1e9; w.L = 1e6; w.brk = 1; w.go = true; w.curl = -60; w.owner = 'me'; w.trial = true; sea.waves.push(w); stepWave(w, 0); w.nx = 130; this.goal = s.goal; this.clock = 0; r.pos.set(20, s.H, w.Z + 40);
    this.stand({ w, f: 0.45, v: vOf(0.45), trial: true }); r.offT = r.offD; this.trialMore();
  }
  trialMore() { const w = this.w; if (!w || !w.trial) return; const x = this.r.x; w.tubes = w.tubes.filter((q) => q.x1 > x - 160); w.ramps = w.ramps.filter((q) => q.x1 > x - 160); if (w.nx < x + 420 && w.nx < this.goal - 60) { w.nx = this.section(w, w.nx); this.spawn(w); } }
  spawn(w) { for (const [type, x, v, o] of w.pts || []) { const mesh = this.pool[type].find((m) => !m.visible); if (mesh) { mesh.visible = true; this.items.push({ type, x, v, w, mesh, ...o }); } } w.pts = null; }
  clearItems() { for (const i of this.items) i.mesh.visible = false; this.items = []; }
  stepItems() {
    const r = this.r, F = this.F2 ||= newFrame(), c = TMP4.copy(r.pos).addScaledVector(r.nrm, 0.7);
    for (const it of this.items) {
      const m = it.mesh, w = it.w; if (it.x < r.x - (it.type === 'jelly' ? 26 : 4) || r.state === 'sea' || r.state === 'under' && !w.trial) { it.dead = true; m.visible = false; continue; }
      if (it.type === 'jelly') { // небесная медуза: живой батут. Наступил сверху, она прогнулась и бросила дальше
        const J = m.userData; J.v = (J.v || 0) + (-(J.s || 0) * 190 - (J.v || 0) * 9) * this.dt; J.s = (J.s || 0) + J.v * this.dt; const pu = Math.sin(this.t * 1.7 + it.x) * 0.05; m.position.set(it.x, it.h + 0.4 * Math.sin(this.t * 0.9 + it.x), w.Z + bend(w, it.x) + it.dz); m.scale.set(1 - J.s * 0.45 - pu, 1 + J.s + pu, 1 - J.s * 0.45 - pu); m.rotation.y = it.x;
        const dx = r.pos.x - it.x, dz = r.pos.z - m.position.z, dy = r.pos.y - m.position.y - BELL, a = r.air; it.cool = (it.cool || 0) - this.dt; if (it.cool > 0 || Math.hypot(dx, dz) > 3.1) continue;
        if (r.state === 'air' && a && !a.onRail && r.vel.y < 1.5 && dy < 0.35 && dy > -2.2) { it.cool = 1; J.v = -7; this.bounce(this.kit.quality() === 2 ? 2 : 1, Math.max(4, -r.vel.y), it); }
        else if (r.state === 'water' && Math.abs(dy) < 3) { it.cool = 1; J.v = -5; r.th = 0.3; this.launch(this.F, true, 0, 12); } continue; }
      frame(w, it.x, it.v, F); m.position.copy(F.P).addScaledVector(F.N, 0.95 + Math.sin(this.t * 3 + it.x) * 0.1); m.rotation.y = this.t * 2.6 + it.x;
      const dist = m.position.distanceTo(c);
      if (it.type === 'gate') { const k = it.fin ? 2.6 : 1; m.position.copy(F.P).addScaledVector(F.N, 1.6 * k); m.rotation.set(0, PI / 2, this.t * 0.6); m.scale.setScalar(k * (1 + 0.04 * Math.sin(this.t * 5 + it.x))); if (it.fin ? r.x > it.x : dist < 4.1) { it.dead = true; m.visible = false; this.world.gate(it); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; this.scn.spray(it.x, m.position.y + Math.cos(a) * 3.1 * k, m.position.z + Math.sin(a) * 3.1 * k, r.V * 0.8, Math.cos(a) * 5, w.c + Math.sin(a) * 5, 0.18, 0.8, GOLD, 1, 3); } } continue; }
      if (it.type === 'rock') { m.position.copy(F.P); basis(F.X, F.V, F.N, it.x, m.quaternion); if (dist < 2.9 && r.inv <= 0 && r.state === 'water') { r.inv = 1.4; r.V *= 0.6; r.wob = 0.9; this.mult = Math.max(1, this.mult - 2); this.shake = 1; this.audio.splash(1); this.burst(r.pos, 40, 0.3, 6); this.ui.toast('Удар о камень'); } continue; }
      if (it.type === 'star' && dist < (this.race.on ? 3 : 2.4)) { it.dead = true; m.visible = false; this.stars++; this.score += 50 * this.mult; this.addFlow(0.006); this.audio.star(this.stars); for (let i = 0; i < 7; i++) this.scn.spray(m.position.x, m.position.y, m.position.z, r.V + Math.random() * 6 - 3, Math.random() * 6 - 2, w.c + Math.random() * 6 - 3, 0.14, 0.5, GOLD, 1, 5); }
    }
    this.items = this.items.filter((i) => !i.dead);
  }

  // ---------- очки ----------
  reward(n) { this.stars += n; this.ui.toast(`Морские звёзды: +${n}`); this.gift && this.gift(n); }
  rumble(k) { if (this.buzz) this.buzz(k); }
  pullBoard() { this.world.pullBoard(); }
  addFlow(a) { if (this.flowT <= 0) { const was = this.flow; this.flow = Math.min(1, this.flow + a); if (was < 1 && this.flow >= 1) { this.ui.announce('ПОТОК ГОТОВ', 'flow'); this.audio.ring(); } } }
  trick(name, pts, { quiet = false, note = '' } = {}) {
    if (this.race.on && this.race.kind === 'trick' && PLAIN.has(name)) { pts *= 0.12; quiet = true; } // на заезде трюков езда по стене почти не стоит очков
    const rep = this.recent.filter((n) => n === name).length; this.recent.push(name); if (this.recent.length > 6) this.recent.shift();
    const val = Math.round(pts * Math.pow(0.7, rep) * this.mult * (this.flowT > 0 ? 2 : 1) / 10) * 10; this.score += val; if (val > this.best.trick) { this.best.trick = val; this.best.name = name; }
    this.addFlow(Math.min(0.2, pts / 13000 + 0.008)); this.ui.trick(name, val, this.mult, note, rep); if (!quiet) { this.mult = Math.min(10, this.mult + 1); this.best.mult = Math.max(this.best.mult, this.mult); } this.comboT = 6; return val;
  }
  burst(p, n, s = 0.4, sp = 7) { const c = this.w ? this.w.c * 0.8 : 0; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = Math.random() * sp; this.scn.spray(p.x, p.y, p.z, this.r.V * 0.5 + Math.cos(a) * k, 2 + Math.random() * sp, c + Math.sin(a) * k, s * (0.4 + Math.random()), 0.7 + Math.random() * 0.8); }  for (let i = 0; i < n / 6; i++) { const a = Math.random() * TAU, k = Math.random() * sp * 0.8; this.scn.splash.clump(p.x, p.y, p.z, this.r.V * 0.5 + Math.cos(a) * k, 1.5 + Math.random() * sp * 0.8, c + Math.sin(a) * k, s * (0.35 + 0.6 * Math.random()), 0.45 + Math.random() * 0.45, this.tint()); } }
  startFlow() { if (this.flow < 1 || this.flowT > 0) return; this.flow = 0; if (this.kit.K) return this.kit.ult(); this.flowT = this.flowMax = this.board.id === 'lava' ? 13 : 8; this.ui.announce('ПОТОК', 'flow'); this.audio.flow(); }
  endWave(fell) {
    this.endLive(); const s = Math.round(this.score); const ew = this.w, ea = this.r.age; this.waves.push(s); this.best.wave = Math.max(this.best.wave, s); const top = [...this.waves].sort((a, b) => b - a); this.total = (top[0] || 0) + (top[1] || 0); this.score = 0; this.mult = 1; this.comboT = 0; this.recent = []; if (s > 300) this.ui.wave(s, this.total, this.waves.length, fell); this.clearItems(); if (this.open) this.world.ended(ew, ea, s, fell);
  }
  table() { return [{ name: 'Ты', me: true, s: this.total }, ...this.rivals.map((R) => ({ name: R.d_.name, s: R.best[0] + R.best[1], ride: R.st === 'ride' }))].sort((a, b) => b.s - a.s); }

  // ---------- шаг ----------
  step(dt, inp) {
    if (!this.spot) return; dt = clamp(dt, 0, 0.05); if ((this.auto || this.auto2) && this.mode !== 'menu') inp = { ...this.pilot(dt), ...(this.auto2 ? { jump: false, flow: false } : {}) }; const open = this.open; if (open) inp = this.world.pre(dt, inp); this.input = inp; const mv = (this.moves ||= new Moves(this)); if (!this.stop && mv.step(dt, inp)) { if (inp.exit) inp = this.input = { ...inp, exit: false }; const c = mv.cur; if (c && (c.st === 'foot' || c.st === 'sea' || c.m.hold && c.st !== 'dive')) inp = this.input = { ...inp, down: false, steer: c.m.hold && c.st === 'foot' ? inp.steer * 0.25 : 0, up: c.m.hold && c.st === 'foot' && c.up && inp.up, dir: null, jump: c.st === 'water' && inp.jump, a1: false, a2: false, g3: false }; }
    if (this.stop > 0) { this.stop -= dt; dt *= 0.06; } this.kick = Math.max(0, (this.kick || 0) - dt * 2.6); this.dt = dt;
    const r = this.r, real = dt, race = this.race.on, slow = race ? 1 : r.state === 'air' ? (this.flowT > 0 ? 0.7 : Math.abs(r.air.flip) > 7 && r.air.t > 0.4 ? 0.8 : 1) : r.qte ? 0.45 : 1; if (race && this.race.go !== undefined) this.race.pre(dt, inp); r.offT += dt; r.landT = (r.landT ?? 9) + dt; dt *= slow; this.t += dt; r.inv -= dt; this.kit.step(dt, race ? { ...inp, a1: false, a2: false } : inp); const ks = this.kit.slow(); this.flowT = Math.max(0, this.flowT - real);
    if (this.mode === 'contest' && !this.over) { this.time = Math.max(0, this.time - real); if (this.time <= 0 && (r.state === 'sea' || r.state === 'under')) { this.over = true; this.ui.end(); return; } }
    if (this.comboT > 0 && r.state === 'water' && !this.live) { this.comboT -= dt; if (this.comboT <= 0) this.mult = 1; }
    if (!race && inp.flow && (r.state === 'water' || r.state === 'air') && this.flow >= 1 && (this.kit.K || this.need('flow'))) this.startFlow(); if (!race && this.w && this.w.trial) { if (!this.over) this.clock += real; this.trialMore(); if (r.x > this.goal && r.state === 'water' && !this.over) { this.over = true; this.ui.end(); return; } }
    let wd = dt * ks; this.warp = 1; this.wdt = wd; sea.t += wd;
    if (this.ride) { const w = this.w, S = w.H0 / 10, d = r.x - w.curl, want = 9 + 6 * S; this.base = w.speed; let cv = w.speed * (1 + clamp((d - want) * 0.02 / Math.sqrt(S), inp.down ? -0.2 : -0.34, r.age < 4 ? 1.4 : 0.6)); if (r.qte) cv = Math.min(cv, r.V * 0.9); if (r.state === 'air') cv = Math.min(cv, r.vel.x * 0.97); if (r.inv > 0 && d < want) cv *= 0.6; if (this.kit.id === 'ice' && this.kit.ut > 0) cv = Math.min(cv, d < want ? 0 : cv); w.cv = cv; }
    for (const w of sea.waves) { if (w !== this.w) { w.cv = w.speed * 0.97; if (r.state === 'sea' && w.owner == null && this.mode !== 'menu') { const gap = r.z - w.Z, dx = r.x - w.xp; if (gap > -5 && gap < 120 && dx > -160 && dx < 500) w.cv = clamp((r.x - 26 - w.H0 * 0.5 - w.curl) * 0.5, 0, w.cv); } } if (!race) stepWave(w, wd); } if (race) { this.race.curls(wd); for (const w of this.race.waves) stepWave(w, wd); } else this.schedule();
    if (r.state === 'water') this.water(dt, inp); else if (r.state === 'air') this.air(dt, inp); else if (r.state === 'under') this.under(dt, inp); else if (r.state === 'sea') this.sea(dt, inp); else if (r.state === 'foot') this.world.foot(dt, inp); else if (r.state === 'dive') this.world.dive(dt, inp);
    if (race) this.race.post(dt); if (open) this.world.step(dt, inp); else if (!this.spot.trial && !this.spot.legends) this.stepRivals(wd); this.wake(dt); this.place(dt); if (this.mode !== 'menu') this.stepItems(); if (!race) this.nav(); this.camera(real, inp); if (race) this.race.draw();
    { const d = this.dn, u = this.scn.U.uDent; if (d && d.t < 1.2) { d.t += dt; u.value.set(d.p.x, d.p.y, d.p.z, d.k); d.p.x += (this.w ? 0 : 0); d.p.z += (this.w ? this.w.c : 0) * (this.wdt ?? dt); this.scn.U.uDentT.value = d.t; } else u.value.w = 0; }
    this.scn.update(dt, this.t, this.cam, r.pos, this.w, r.state === 'under' && this.below);
    this.life.step(dt); this.deep.step(dt); this.stage.step(dt);
    let near = 0; for (const w of sea.waves) if (w.amp > 0.1) near = Math.max(near, (1 - clamp(Math.abs(r.pos.z - w.Z) / 230, 0, 1)) * (0.35 + 0.65 * w.brk) * clamp(w.H0 / 16, 0.5, 1.4)); this.near = near;
    this.audio.update(real, { speed: this.ride ? r.V / this.base : 0.15, tube: this.inTube ? 1 : 0, air: r.state === 'air' ? 1 : 0, near: this.mode === 'menu' ? near * 0.4 : near, big: this.spot.H / 20, flow: this.flowT > 0, ride: this.ride, under: this.scn.U.uUnder.value > 0.5, chop: this.scn.U.uChop.value });
    const d = this.ride ? r.x - this.w.curl : 99; this.danger = r.state === 'water' && r.inv <= 0 ? clamp((-d - this.w.tl * 0.3) / (this.w.tl * 0.6), 0, 1) : 0; if (this.danger > 0) this.shake = Math.max(this.shake, this.danger * 0.35); if (near > 0.75 && !this.ride) this.shake = Math.max(this.shake, (near - 0.75) * 0.5);
    if (this.boardM.userData.mat && this.board.pulse) this.boardM.userData.mat.emissiveIntensity = 0.75 + 0.35 * Math.sin(this.t * 4);
  }
  // круги и свечение на воде от доски, рук и ныряльщика
  wake(dt) {
    const r = this.r, R = this.scn.ripple, X = wx(r.pos.x, r.pos.z), Z = wz(r.pos.x, r.pos.z); this.wk = (this.wk || 0) - dt; if (this.wk > 0 || this.mode === 'menu') return; this.wk = 0.05;
    if (r.state === 'sea') { const k = clamp(r.sp / 5, 0, 1); R.splat(X, Z, 0.7, -0.03 - 0.09 * k, 0.10 + 0.75 * k); if (k > 0.2) { const s = Math.sin(r.stroke) > 0 ? 1 : -1; R.splat(X - Math.sin(r.a + fr.a) * 0.6 * s, Z + Math.cos(r.a + fr.a) * 0.6 * s, 0.35, 0.10 * k, 0.9 * k); } }
    else if (r.state === 'dive' && r.pos.y > -2.5) R.splat(X, Z, 0.8, 0.05, 0.5 * clamp(r.sp / 3, 0, 1)); else if (r.state === 'water' && fOf(r.v) < 0.12) R.splat(X, Z, 0.9, -0.2, 1.2);
  }
  nextWave() { let b = null; for (const w of sea.waves) if (w.Z < this.r.z - w.H0 * 0.4 && (!b || w.Z > b.Z)) b = w; return b; }
  nav() { // куда грести и сколько ждать
    const r = this.r, w = this.nextWave(); if (!w || r.state === 'foot' || r.state === 'dive') { this.nv = null; return; } const px = w.xp + 10, pz = this.lineup.z, dx = px - r.x, dz = pz - r.z; this.nv = { w, eta: (r.z - w.Z) / w.c, dist: Math.hypot(dx, dz), m: r.z - w.Z, rel: ang(Math.atan2(dz, dx) - this.lookYaw()) }; if (this.mode === 'menu') return; const eta = this.nv.eta; if (w.leg) { if (!w.said && eta < 16) { w.said = true; this.ui.legend(w.leg); this.audio.horn(); } } else { if (!w.said && w.i === 0 && eta < 18) { w.said = true; this.ui.announce('СЕТ НА ГОРИЗОНТЕ'); this.audio.horn(); } if (!w.said2 && w.big && eta < 14) { w.said2 = true; this.ui.announce(w.mega ? `МЕГАВОЛНА, ${Math.round(w.H0)} М` : `ИДЁТ БОЛЬШАЯ, ${Math.round(w.H0)} М`, 'flow'); this.audio.horn(); if (w.mega) this.shake = 1; } }
  }

  // ---------- море: сидим, гребём, ловим ----------
  sea(dt, inp) {
    const r = this.r, B = this.board, look = this.cy; let dx = 0, dz = 0;
    if (inp.dir) [dx, dz] = inp.dir; else { const f = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), s = -inp.steer; dx = Math.cos(look) * f - Math.sin(look) * s; dz = Math.sin(look) * f + Math.cos(look) * s; }
    if (this.mode === 'menu') dx = dz = 0; const K = this.kit, play = this.mode !== 'menu', listen = play && inp.a2 && K.v2.id === 'listen'; if (listen) dx = dz = 0; r.listen = damp(r.listen || 0, listen ? 1 : 0, 6, dt); const go = Math.hypot(dx, dz) > 0.2, sprint = go && inp.flow && r.stam > 0.02; r.stam = clamp(r.stam + (sprint ? -0.13 : 0.11) * dt, 0, 1);
    if (play && K.p1 && !this.can) { // мощный гребок: частый бьёт впустую, ровный разгоняет
      const on = Math.abs(K.beat - 0.62) < 0.16; K.beat = 0; r.sp = Math.min(on ? 11.5 : 8, r.sp + (on ? 3.6 : 2) * (0.4 + 0.6 * r.stam)); r.stam = Math.max(0, r.stam - (on ? 0.05 : 0.13)); r.idle = 0; r.pw = 0.45; this.rig.hit(1.5); this.audio.splash(on ? 0.3 : 0.18); if (on) { this.audio.tone(196, 0.12, 0.14, 'triangle'); this.kick = 0.35; } this.rumble(0.2); const s = (r.ps = -(r.ps || 1)); for (let i = 0; i < 16; i++) this.scn.spray(r.pos.x + Math.cos(r.a) * 0.5 - Math.sin(r.a) * 0.45 * s, r.pos.y + 0.1, r.pos.z + Math.sin(r.a) * 0.5 + Math.cos(r.a) * 0.45 * s, -Math.cos(r.a) * 2.5 + Math.random() * 2 - 1, 1.5 + Math.random() * 2.4, -Math.sin(r.a) * 2.5 + Math.random() * 2 - 1, 0.2, 0.7); this.scn.ripple.splat(wx(r.pos.x, r.pos.z), wz(r.pos.x, r.pos.z), 0.9, -0.35, 0.9);
    } r.pw = Math.max(0, (r.pw || 0) - dt); r.idle = go ? 0 : r.idle + dt;
    let top = (sprint ? 8.2 : 5.2) * (B.id === 'shark' ? 1.25 : 1) * (0.7 + 0.3 * B.sp); const nw = this.nv && this.nv.w; if (nw && dz > 0.3 && r.z - nw.Z < nw.H0 * 3) top = Math.min(top, nw.c * 0.55); // от своей волны не убежишь
    if (go) { const da = ang(Math.atan2(dz, dx) - r.a); r.a += clamp(da, -3 * dt, 3 * dt); { const tg = top * Math.max(0.15, Math.cos(da)); r.sp = damp(r.sp, tg, r.sp > tg ? 0.75 : 1.8, dt); } r.stroke += dt * (sprint ? 9.5 : 6.2); if (Math.random() < dt * 12) this.scn.spray(r.pos.x + Math.cos(r.a) * 0.6 + (Math.random() - 0.5), r.pos.y + 0.1, r.pos.z + Math.sin(r.a) * 0.6 + (Math.random() - 0.5), 0, 1 + Math.random() * 1.6, 0, 0.1 + Math.random() * 0.16, 0.6); } else r.sp = damp(r.sp, 0, r.pw > 0 ? 0.3 : 0.9, dt);
    let vx = Math.cos(r.a) * r.sp, vz = Math.sin(r.a) * r.sp; const ed = this.open ? 0 : Math.hypot(r.x - 300, r.z - 60); if (ed > 720) { vx -= (r.x - 300) / ed * 6; vz -= (r.z - 60) / ed * 6; } // течение не пускает слишком далеко
    r.dive = Math.max(0, r.dive - dt); r.arm = Math.max(0, r.arm - dt); this.can = null; r.nrm = UP; let hit = null;
    // встать можно на любой высоте: спереди, на самом гребне, чуть позади него и даже из пены
    for (const w of sea.waves) {
      const zl = inBand(w, r.x, r.z); if (zl === null || w.grow < 0.3 || this.mode === 'menu') continue; const h = faceAt(w, r.x, r.z), c = h.c, f = fOf(h.v); if (c.H < 2.5 || c.E < 0.35) continue;
      const foam = c.k > 0.35 && zl > -0.3 * c.H && zl < 1.9 * c.H, roof = !foam && c.h > 0.35 && zl < 1.1 * w.H0 && zl > -0.4 * c.H, back = !h.ok && zl > -1.1 * c.H;
      if (foam || roof) { this.can = { w, f: 0.35, foam: true }; if (foam ? zl < 1.3 * c.H : zl < 0.8 * w.H0) hit = w; }
      else if (back) this.can = { w, f: 0.9, foam: false };
      else if (h.ok && f > 0.02) { this.can = { w, f: Math.min(f, 0.92), foam: false }; const k = Math.min(1, f / 0.12) * (1 - ss(3, 5, r.hold)); vz += w.c * (0.6 + 0.3 * ss(0.6, 0.95, f)) * k; r.carry = 0.3; }
    }
    r.hold = this.can ? r.hold + dt : 0; r.hitT = hit ? r.hitT + dt : 0; if (hit && r.inv <= 0 && r.dive <= 0 && r.hitT > 0.5) return this.goUnder('Накрыло обвалом', hit); if (hit && r.dive > 0 && !hit.dv) { hit.dv = true; this.ui.toast('Нырнул под обвал'); }
    const press = inp.jump && !r.jh; if (!inp.jump) r.jh = false;
    if (this.can && play && K.p1) { r.jh = true; const c = this.can; this.stand(c); r.V += this.base * 0.28; K.rec = 0.4; K.act('extend', 0.35); this.sheet(1.3); this.kick = 0.6; this.trick('Встал с толчка', 220, { quiet: true }); return; }
    if (this.can && (press || (r.arm > 0 && (this.can.f > 0.34 || this.can.foam)))) { r.jh = true; return this.stand(this.can); }
    if (press && this.mode !== 'menu' && (!this.open || sea.waves.length)) { r.jh = true; if (!(r.arm > 0)) this.audio.jump(0.3); r.arm = 60; }
    if (K.up2 && r.dive > 0.35 && r.dive < 1.5) { r.dive = 0.35; r.sp += 3; this.burst(r.pos, 30, 0.3, 5); this.audio.splash(0.4); this.kick = 0.4; } if ((inp.g3 || (K.p2 && K.v2.id === 'duck' && !this.can)) && r.dive <= 0 && !r.dh && this.mode !== 'menu' && (!this.open || sea.waves.length)) { r.dive = 1.7; r.dh = true; this.audio.splash(0.35); this.burst(r.pos, 14, 0.25, 3); } if (!inp.g3 && !inp.a2) r.dh = false;
    r.carry = (r.carry || 0) - dt; r.x += vx * dt; r.z += vz * dt; r.y = seaY(r.x, r.z); r.V = r.sp; r.pos.set(r.x, r.y, r.z);
  }
  stand(can) {
    const r = this.r, w = can.w, S = w.H0 / 10, old = r.pos.clone(), f = clamp(can.f, 0.06, 0.9); this.w = w; w.go = true; r.state = 'water'; r.mode = 'face'; r.loop = r.qte = null; r.arm = 0;
    if (!can.trial) { if (w.brk < 0.3) w.curl = Math.max(w.curl, r.x - 60 - 20 * S); else if (r.x - w.curl > 220) w.curl = r.x - 220; } r.x = Math.max(r.x, w.curl + 13 * S + 8);
    r.v = vOf(f); r.th = f > 0.6 ? -0.8 : -0.3; r.thv = 0; r.V = Math.max(w.speed * 0.9, w.c); r.inv = 2.2; r.yaw = 0; r.up = 0; r.floatT = 0; r.charge = 0; r.slide = r.slideT = 0; r.qn = 0; this.base = w.speed; if (!can.keep) { this.score = 0; this.mult = 1; this.recent = []; } this.audio.jump(0.8); this.rig.hit(2); r.jh = true; r.age = 0; this.chain = 0; r.fling = 0; r.landT = 9;
    frame(w, r.x, r.v, this.F); r.pos.copy(this.F.P); const D = r.pos.distanceTo(old); this.glide(old, clamp(D / 38, 0.45, 1.2), 0.7 + D * 0.07); if (can.keep) return;
    this.oy = ang(this.cy - this.auto0()); this.op = 0; this.mouseT = 9; this.clearItems(); this.spawn(w); w.owner = w.owner || 'me'; if (can.trial) return;
    this.trick(can.foam ? 'Выскочил из пены' : `Встал на высоте ${Math.max(1, Math.round(this.F.P.y))} м`, 100 + f * w.H0 * 12, { quiet: true }); const boss = this.rivals.find((R) => R.w === w && R.st === 'ride'); if (boss) this.ui.toast(`${boss.d_.name} тоже на этой волне`); this.rivals.forEach((R) => { if (R.st === 'race' && R.w === w) R.st = 'sit'; }); this.burst(old, 30, 0.3, 5);
  }
  toSea(back) { // сошли с волны: перелетаем через гребень и садимся на доску
    const r = this.r, w = this.w; if (!this.ride && r.state === 'sea') return; if (w && w.trial) return this.stand({ w, f: 0.45, trial: true, keep: true }); const cy = this.lookYaw(), old = r.pos.clone(); if (this.score > 0 || r.age > 2) this.endWave(); this.w = null; r.state = 'sea'; r.mode = 'face'; r.loop = r.qte = null; r.x = r.pos.x; r.z = back && w ? w.Z + bend(w, r.x) - w.H0 * 0.7 : r.pos.z; r.a = 0; r.sp = 4; r.idle = 0; r.inv = 1.5; r.dive = r.arm = 0; r.jh = true; r.nrm = UP; this.inTube = false; r.floating = false; this.cy = cy; this.cp = 0.2; this.oy = this.op = 0; this.ui.live(null); this.clearItems(); this.scn.clearTrail(); if (Math.hypot(r.x, r.z) > 130 && this.mode !== 'menu') this.far = true; if (this.open) r.a = 0.607;
    r.pos.set(r.x, seaY(r.x, r.z), r.z); this.glide(old, 1.2, back ? 2.5 : 0.4); if (!w || w.amp > 0.6) this.audio.whoosh();
  }
  lineupGo() { const r = this.r; if (this.open) { if (!this.ride && !this.world.dlg) { this.ui.toast('Черепаха отвезла тебя к пляжу'); this.start(this.spot, this.mode, this.baseBoard || this.board, this.riderDef); } return; } if (r.state !== 'sea') return; r.x = this.lineup.x - 4; r.z = 48; r.a = -PI / 2; r.sp = 0; this.cy = -PI / 2; this.cp = 0.07; this.ty = NaN; this.far = false; r.idle = 9; const w = sea.waves.find((q) => q.Z > -70 && q.Z < 110); if (w) r.z = w.Z > 40 ? Math.min(48, w.Z - w.H0 * 1.5) : w.Z - w.H0 * 2; r.inv = 3; r.offT = r.offD; }

  // ---------- под водой ----------
  goUnder(why, w) {
    const r = this.r; if (r.state === 'under' || r.inv > 0 && r.state === 'sea') return; if (this.ride && this.kit.id === 'thread' && this.kit.pas <= 0) { this.kit.pas = 18; const W = this.w, old = r.pos.clone(); W.curl = Math.min(W.curl, r.x - 24); this.stand({ w: W, f: 0.6, trial: true, keep: true }); r.pos.copy(this.F.P); this.glide(old, 0.7, 3); this.kit.arm = { up: true, t: 0, T: 0.8 }; this.trick('Страховка нитью', 200, { quiet: true }); this.audio.tone(700, 0.4, 0.15, 'triangle', 0, 240); return; } const rode = this.ride, cy = this.lookYaw(); w = w || this.w; const tr = w.trial; if (rode) { this.live = null; if (!tr) this.endWave(true); else { this.mult = 1; this.falls = (this.falls || 0) + 1; } } if (!tr) this.w = null; r.state = 'under'; r.mode = 'face'; r.loop = r.qte = null; this.inTube = false; r.floating = false; r.ut = 0; this.below = false; r.T = tr ? 1.5 : 2.6 + w.H0 * 0.035; r.uw = w; r.depth = 5 + w.H0 * 0.28; r.x = r.pos.x; r.z = r.pos.z; r.sy = r.pos.y; r.rq = r.q.clone(); r.jh = true; this.cy = cy; this.cp = -0.2; this.oy = this.op = 0; this.shake = 1.2; this.audio.wipe(); this.ui.live(null); this.ui.wipe(why); this.scn.clearTrail(); if (!tr) this.clearItems(); this.scn.clearSpray();
  }
  under(dt, inp) {
    const r = this.r, w = r.uw; if (inp.jump && !r.jh) { r.jh = true; r.ut += 0.22; this.audio.whoosh(); } if (!inp.jump) r.jh = false; r.ut += dt; const k = clamp(r.ut / r.T, 0, 1), roll = Math.max(0, 1 - k * 1.3); r.z += (w.c * 0.38 * roll + 0.5) * dt; r.x += w.speed * 0.12 * roll * dt; const top = amb(r.x, r.z), y = top - r.depth * Math.sin(Math.min(1, k * 1.02 + 0.12) * PI) ** 0.8; r.sy = damp(r.sy, y, 5, dt); r.pos.set(r.x, r.sy, r.z); this.below = r.ut > 0.3; r.rq.multiply(Q.setFromAxisAngle(TMP.set(0.5, 0.25, 0.83).normalize(), (0.5 + roll * 5) * dt)); if (roll > 0.3) this.shake = Math.max(this.shake, roll * 0.5);
    if (k >= 1 && w.trial) { this.ui.respawn(); this.audio.gasp(); w.curl = Math.min(w.curl, r.x - 30); return this.stand({ w, f: 0.45, trial: true, keep: true }); }
    if (k >= 1) { const old = r.pos.clone(); r.state = 'sea'; r.a = -PI / 2; r.sp = 0; r.idle = 0; r.inv = 2; r.jh = true; r.nrm = UP; this.cy = -PI / 2; this.cp = 0.1; const b = sea.waves.find((q) => { const z = inBand(q, r.x, r.z); return q.brk > 0 && z !== null && z > -q.H0 && z < 1.8 * q.H0; }); if (b) r.z = b.Z + bend(b, r.x) - b.H0 * 1.2; r.pos.set(r.x, seaY(r.x, r.z), r.z); this.glide(old, 0.5, 0); this.ui.respawn(); this.audio.gasp(); this.burst(r.pos, 40, 0.3, 5); if (Math.hypot(r.x, r.z) > 130) this.far = true; if (this.open) { r.a = 0.607; this.cy = 0.607; } }
  }

  // ---------- соперники ----------
  stepRivals(dt) {
    if (this.mode === 'menu') return; const r = this.r, nw = sea.waves.filter((w) => w.Z < 60 && !w.done).sort((a, b) => b.Z - a.Z)[0];
    for (const R of this.rivals) {
      R.t = (R.t || 0) + dt; R.cool -= dt; const home = [[-20, 38], [26, 46], [44, 34]][R.i];
      if (R.st === 'ride') {
        const w = R.w, S = w.H0 / 10; R.rt += dt; const mine = this.w === w; R.dist = damp(R.dist, (mine ? 34 : 13) * Math.sqrt(S) + 5 * Math.sin(R.t * 0.7), 0.8, dt); R.x = Math.max(w.curl + R.dist, R.x + w.speed * 0.4 * dt); const pf = R.f; R.f = 0.42 + 0.33 * Math.sin(R.rt * 1.15 + 3.6) * Math.min(1, R.rt); R.th = damp(R.th, clamp((R.f - pf) / Math.max(dt, 0.001) * 2.1, -1, 1), 6, dt); frame(w, R.x, vOf(R.f), R.F); basis(R.F.X, R.F.V, R.F.N, R.th, Q); R.q.slerp(Q, 1 - Math.exp(-10 * dt)); R.G.position.copy(R.F.P).addScaledVector(R.F.N, 0.09); R.G.quaternion.copy(R.q); TMP.copy(UP).applyQuaternion(Q.copy(R.q).invert()); R.rig.update(dt, col(w, R.x, CC).h > 0.6 ? 'tube' : Math.abs(R.th) > 0.6 ? 'crouch' : 'ride', { deck: 0.035, tiltZ: TMP.z, tiltX: TMP.x, lean: -R.th * 0.4, wind: 0.6 });
        if (Math.abs(R.x - r.x) < 220 && Math.random() < dt * 60) { const p = R.G.position; this.scn.spray(p.x - 0.8, p.y, p.z, w.speed * 0.3, 2 + Math.random() * 3, w.c + Math.random() * 3, 0.15 + Math.random() * 0.3, 0.7); }
        if (R.rt > R.dur || w.amp < 0.5) { const s = Math.round((5200 + 1500 * R.rt) * (0.55 + 0.6 * R.d_.skill) / 10) * 10; R.best = [...R.best, s].sort((a, b) => b - a).slice(0, 2); this.ui.rival(R.d_.name, s); R.st = 'gone'; R.cool = 10 + Math.random() * 8; R.w = null; }
        continue;
      }
      if (R.st === 'gone') { R.G.visible = false; if (R.cool < 0) { R.st = 'sit'; R.x = home[0] + 8; R.z = 95; R.G.visible = true; } continue; }
      let tx = home[0], tz = home[1], v = 2.4;
      if (nw && nw.Z > -nw.c * 9.5 && (this.mode === 'contest' || nw.set > 0 || nw.i > 0) && !nw.owner && R.cool < 0) { R.st = 'race'; R.w = nw; tx = nw.xp + 14 + R.i * 7; tz = 20 + R.i * 3; v = 3.6 + 2.2 * R.d_.skill; } else if (R.st === 'race') { R.st = 'sit'; R.w = null; }
      const dx = tx - R.x, dz = tz - R.z, D = Math.hypot(dx, dz); let vz = 0; if (D > 2.5) { R.a += clamp(ang(Math.atan2(dz, dx) - R.a), -2.4 * dt, 2.4 * dt); R.sp = damp(R.sp, v, 2, dt); } else { R.sp = damp(R.sp, 0, 1.5, dt); if (R.st === 'race' && nw.Z > -22) R.a += clamp(ang(PI / 2 - R.a), -2.6 * dt, 2.6 * dt); }
      if (R.st === 'race') { const w = nw, h = inBand(w, R.x, R.z) !== null ? faceAt(w, R.x, R.z) : null, f = h ? fOf(h.v) : -1; if (h && w.brk > 0.1 && f > 0.12) { const mineD = Math.abs(r.x - w.xp - 10), my = r.state === 'sea' && (r.arm > 0 || this.can || this.mode === 'free' && r.z > w.Z - 5 && mineD < 60 || r.z > w.Z - 5 && r.sp > 1.5 && mineD < Math.abs(R.x - w.xp - 10) + 14); if (!w.owner && !my && Math.random() < 0.6 + 0.4 * R.d_.skill) { w.owner = R; R.st = 'ride'; R.rt = 0; R.dur = 8 + Math.random() * 16 * (0.5 + R.d_.skill * 0.6); R.f = f; R.th = -0.4; R.dist = R.x - w.curl; this.ui.toast(`Волну взял ${R.d_.name}`); continue; } if (my || w.owner) { R.st = 'sit'; R.cool = 3; } } }
      R.x += Math.cos(R.a) * R.sp * dt; R.z += Math.sin(R.a) * R.sp * dt; for (const w of sea.waves) { if (w.brk <= 0) continue; const zl = inBand(w, R.x, R.z); if (zl !== null && zl > -w.H0 && zl < w.H0 * 2 && col(w, R.x, CC).h > 0.3) { R.under = 1.5; } } R.under = Math.max(0, (R.under || 0) - dt);
      const y = seaY(R.x, R.z), e = 0.8, nX = seaY(R.x - e, R.z) - seaY(R.x + e, R.z), nZ = seaY(R.x, R.z - e) - seaY(R.x, R.z + e); TMP.set(nX, 2 * e, nZ).normalize(); if (TMP.y < 0.3) TMP.set(0, 1, 0); head(R.a, TMP, Q); R.q.slerp(Q, 1 - Math.exp(-6 * dt)); R.G.position.set(R.x, y + 0.07 - (R.under > 0 ? 3 : 0), R.z); R.G.quaternion.copy(R.q); R.stroke = (R.stroke || 0) + dt * (2 + R.sp * 1.1); const pad = R.sp > 0.7; R.rig.update(dt, pad ? 'prone' : 'sit', { deck: 0.035, stroke: pad ? R.stroke : null, turn: pad ? 0 : Math.sin(R.t * 0.4 + R.ph) * 0.5, wind: 0.1 });
    }
  }

  // ---------- езда ----------
  endLive() { if (!this.live) return; const L = this.live; this.live = null; this.ui.live(null); if (L.t > 0.7) { if (L.k === 'tube') this.best.tube = Math.max(this.best.tube, L.t); this.trick(`${L.name} ${L.t.toFixed(1).replace('.', ',')} с`, L.pts); } }
  goLive(k, name, rate, dt) { if (this.live && this.live.k !== k) this.endLive(); const L = this.live ||= { k, name, t: 0, pts: 0 }; L.t += dt; L.pts += rate * dt * (1 + Math.min(L.t, 5) * 0.25); this.addFlow(dt * 0.035 * (k === 'tube' && this.board.id === 'neon' ? 2 : 1)); this.ui.live(name, L.t, L.pts * this.mult); }
  water(dt, inp) {
    const r = this.r, B = this.board, w = this.w; r.age += dt; if (r.loop) return this.loopRide(dt, inp); if (r.mode === 'rail') return this.rail(dt, inp);
    const F = frame(w, r.x, r.v, this.F), f = fOf(r.v), c = F.c, d = c.d, S = w.H0 / 10, flow = this.flowT > 0 ? 1 : 0;
    const K = this.kit, m = this.race.on ? this.race.mod(K.mod()) : K.mod(), steer = clamp(inp.steer, -1, 1) * (r.fling > 0 || K.dash > 0 ? 0 : 1), nose = inp.g1 && Math.abs(steer) < 0.6 && f < 0.85 && this.need('nose');
    // пауэрслайд: доска идёт боком, копит рывок
    const drift = inp.down && Math.abs(steer) > 0.4 && f > 0.02 && !this.inTube && (this.has('slide') || (r.slideT > 0.5 && this.need('slide'))); r.slide = damp(r.slide, drift && this.has('slide') ? Math.sign(steer) : 0, 7, dt);
    if (inp.down && Math.abs(steer) > 0.4 && !this.inTube) r.slideT += dt; else { if (r.slideT > 0.45 && this.has('slide') && f > 0) { r.V += this.t - (r.slT || -9) > 6 ? Math.min(3.5, r.slideT * 3) : 0; r.slT = this.t; this.trick('Пауэрслайд', 160 + Math.min(3, r.slideT) * 260); this.fan(F, 90, Math.sign(r.slide), 1.6); this.audio.whoosh(); } r.slideT = 0; }
    if (rideCore(r, w, F, steer, dt, { B, base: this.base, flow, up: inp.up, down: inp.down, drift, nose, tube: this.inTube, m, loop: () => this.need('loop') })) return this.startLoop(F);
    if (r.fling > 0) { r.fling -= dt; r.th = damp(r.th, r.flTh, 16, dt); r.thv = 0; r.V = Math.max(r.V, this.base * 1.15); } else if (K.dash > 0) { r.th = damp(r.th, r.dth, 24, dt); r.thv = 0; } r.cutUp = Math.max(0, (r.cutUp || 0) - dt);
    if (r.pullT > 0) { r.pullT -= dt; r.v += (vOf(clamp(r.pullV, 0.05, 0.9)) - r.v) * (1 - Math.exp(-7 * dt)); } const hol = ss(0.25, 0.75, c.h), sn = Math.sin(r.th), cs = Math.cos(r.th); r.pos.copy(F.P); this.addOff(); r.nrm = NRM.copy(F.N); const nf = fOf(r.v);
    if (r.th > 0.6) { r.up = 0.95; r.upF = Math.max(r.upF || 0, nf); } else r.up -= dt;
    if (r.up > 0 && r.th < -0.35) { if ((r.upF || 0) > 0.66 && c.h < 0.5) this.snap('Срез с гребня', 420); else if ((r.upF || 0) > 0.4) this.trick('Карв', 120, { quiet: true }); r.up = 0; r.upF = 0; }
    if (r.th < -1.5 && !r.cut) { r.cut = true; this.snap('Катбэк', 420); } if (r.th > -0.4) r.cut = false;
    if (r.th < -0.45 && nf < 0.3) r.low = 0.7; else r.low = (r.low || 0) - dt; if (r.low > 0 && r.th > 0.5) { r.low = 0; r.V += 2.5; this.trick('Нижний поворот', 140, { quiet: true }); this.fan(F, 26); }
    // вход в трубу и выход из неё
    const was = this.inTube, tubeT = this.live?.k === 'tube' ? this.live.t : 0; this.inTube = c.h > (was ? 0.45 : 0.6) && c.k < 0.6 && nf > -0.05 && r.inv < 1.2;
    if (was && !this.inTube && tubeT > 1.2 && d > -w.tl * 0.5) { this.endLive(); r.V += this.base * 0.45; this.trick('Выстрел из трубы', 500); this.audio.whoosh(); this.fan(F, 140, 1, 1.6); this.shake = Math.max(this.shake, 0.5); }
    if (this.inTube) this.goLive('tube', inp.down ? 'Труба, рука в стене' : 'Труба', inp.down ? 620 : 430, dt); else if (nose && nf > 0.02 && c.st > 0.3) this.goLive('nose', 'Хэнг-тен', B.id === 'long' ? 560 : 280, dt); else this.endLive();
    if (inp.g2 && r.spinW <= 0 && r.spinCd <= 0 && this.need('spin')) { r.spinW = 0.6; r.spinCd = 1.3; this.audio.whoosh(); } r.spinCd -= dt; if (r.spinW > 0) { r.spinW -= dt; if (r.spinW <= 0) { r.V += 3; this.trick('360 на воде', 260); } }
    if (inp.g3 && this.need('shaka')) { r.tauntT += dt; if (r.tauntT > 0.9) { r.tauntT = -1.2; this.trick('Шака', 200); } } else r.tauntT = Math.min(0, r.tauntT + dt);
    if (this.leave(inp, c, nf)) return;
    // пена догоняет: одно нажатие выносит вперёд
    if (r.qte) { r.qte.t -= dt / 0.45; if (inp.jump && !r.jh) return this.leap(); if (!inp.jump) r.jh = false; if (r.qte.t <= 0) { this.goUnder('Накрыло обвалом', w); return; } }
    else if (d < -w.tl * 0.72 && r.inv <= 0) { r.qte = { t: Math.max(0.8, 1.7 - r.qn * 0.25) }; r.qte.T = r.qte.t; r.charge = 0; if (inp.jump) r.jh = true; this.audio.horn(); }
    else if (d < -w.tl * 0.72) w.curl = r.x + w.tl * 0.72; r.qn = Math.max(0, r.qn - dt * 0.12);
    if (!r.qte) { if (inp.jump && !r.jh) r.charge = Math.min(1, r.charge + dt * 1.9); if (!inp.jump) { r.jh = false; if (r.charge > 0) { const p = r.charge; r.charge = 0; if (F.N.y > 0.12) { this.launch(F, nf > 0.85, p); return; } } } }
    // гребень: влетел круто = вылет, подъехал полого = скольжение по кромке
    if (nf > 0.93 && hol < 0.1) { const vup = r.V * sn; r.v = Math.min(r.v, vOf(0.985)); if ((r.th > 0.62 || r.charge > 0 || r.cutUp > 0) && vup > 4.2) { const p = r.fling > 0 ? 0.6 + 1.1 * r.flQ : r.cutUp > 0 ? 0.95 : r.charge; r.charge = 0; this.launch(F, true, p); return; } this.toRail(); return; }
    const cr = Math.max(Math.abs(r.edge) * r.V / this.base, Math.abs(r.slide)); this.railSpray(cr, dt); if (cr > 0.4) this.fan(F, Math.ceil(cr * dt * 120), Math.sign(r.slide || r.edge), 1 + Math.abs(r.slide) * 0.5);
    if (Math.random() < dt * 24) this.scn.spray(r.pos.x - 0.8, r.pos.y + 0.05, r.pos.z, r.V * 0.4, 1.5 + Math.random() * 2, w.c + 1 + Math.random(), 0.14 + Math.random() * 0.2, 0.6, this.tint());
    if ((inp.down || this.inTube) && nf > 0.1) { point(w, r.x - 0.4, Math.min(r.v + 1.1 / F.metric, VL - 0.02), TMP); this.scn.spray(TMP.x, TMP.y, TMP.z, r.V * 0.45, 1 + Math.random() * 3, w.c + 2 + Math.random() * 2, 0.1 + Math.random() * 0.18, 0.5, this.tint()); }
    r.tr = (r.tr || 0) + r.V * dt; if (r.tr > 0.6 && r.offT >= r.offD) { r.tr = 0; this.scn.pushTrail(w, r.x - cs * 0.6, r.v, (B.foil ? 0.07 : 0.16) + Math.max(Math.abs(r.edge), Math.abs(r.slide)) * 0.35, this.tint(true), true); }
  }
  leave(inp, c, nf) { const w = this.w; if (w.trial) return false; if (inp.leave) { this.ui.toast('Ушёл за гребень'); this.toSea(true); return true; } if (c.E < 0.4 || w.amp < 0.45) { this.ui.toast('Волна доехала до конца'); this.toSea(true); return true; } if (nf < -0.2 && c.d > 160) { this.toSea(); return true; } return false; }
  leap() { const r = this.r, w = this.w, S = w.H0 / 10, old = r.pos.clone(); r.qte = null; r.qn++; r.jh = true; r.x = w.curl + 12 * S + 6; r.v = vOf(0.35); r.th = -0.1; r.thv = 0; r.V = this.base * 1.35; r.inv = 1.6; this.inTube = false; this.endLive(); frame(w, r.x, r.v, this.F); r.pos.copy(this.F.P); this.glide(old, 0.95, 2.5 + S * 1.5); this.trick('Прыжок из пены', 400); this.audio.jump(1); this.burst(old, 60, 0.4, 8); }
  // ---------- гребень: скользим по кромке, держим равновесие ----------
  toRail(note) { const r = this.r, old = r.pos.clone(); this.endLive(); r.mode = 'rail'; r.state = 'water'; r.railT = 0; r.bal = 0; r.balV = 0; r.th = r.thv = r.edge = r.slide = 0; r.charge = 0; r.v = RV; frame(this.w, r.x, r.v, this.F); r.pos.copy(this.F.P); this.glide(old, 0.32, 0.45); r.jh = true; this.inTube = false; this.scn.pushTrail(this.w, r.x, r.v, 0.2, this.tint(), false); this.audio.jump(0.4); if (note) this.trick(note, 300); }
  rail(dt, inp) {
    const r = this.r, w = this.w; r.v = RV; const F = frame(w, r.x, r.v, this.F), c = F.c, st = clamp(inp.steer, -1, 1); r.railT += dt; r.V = damp(r.V, this.base * (inp.up ? 1.25 : 1.1) * this.board.sp, 1.5, dt); r.x += r.V * dt * F.X.x; r.pos.copy(F.P); this.addOff(); r.nrm = NRM.copy(F.N);
    const hard = Math.min(1, Math.max(0, r.railT - 1.2) / 4) / this.board.st * (this.kit.id === 'mantis' ? 0.55 : 1); r.balV += (r.bal * 1.7 * hard + Math.sin(this.t * 1.7 + r.ph0) * 1.25 * hard - st * 3.6) * dt; r.balV *= Math.exp(-1.6 * dt); r.bal = r.bal + r.balV * dt; if (!hard) r.bal = damp(r.bal, st * -0.4, 6, dt); r.edge = damp(r.edge, -r.bal * 0.9, 9, dt); r.th = damp(r.th, Math.sin(this.t * 2.3) * 0.1 - r.bal * 0.12, 6, dt);
    this.goLive('rail', 'Скольжение по гребню', 480, dt); this.fan(F, Math.ceil(dt * 150), 1, 0.7); if (Math.random() < dt * 60) this.fan(F, 1, -1, 1.2); if (this.leave(inp, c, 1)) return;
    if (!inp.jump) r.jh = false; const nl = r.railT > 0.25; if (nl && inp.jump && !r.jh) { r.mode = 'face'; r.th = 0.35; this.launch(F, true, 0.7); return; }
    if ((nl && inp.down) || Math.abs(r.bal) > 1) { const slip = Math.abs(r.bal) > 1; if (slip) { this.live = null; this.ui.live(null); this.mult = Math.max(1, this.mult - 2); this.ui.toast('Потерял равновесие'); } this.dropIn(F, slip); }
  }
  dropIn(F, slip) { const r = this.r, old = r.pos.clone(); this.endLive(); r.mode = 'face'; r.edge = 0; if (F.c.h > 0.2) { r.th = 0; this.launch(F, true, 0); return; } r.v = vOf(0.86); r.th = -0.85; r.thv = 0; r.V += slip ? -2 : 4; r.wob = slip ? 0.9 : 0; frame(this.w, r.x, r.v, this.F); r.pos.copy(this.F.P); this.glide(old, 0.3, 0.25); if (!slip) this.trick('Спуск с гребня', 200); }
  // ---------- петля по стенам трубы ----------
  startLoop(F) { const r = this.r, c = F.c, tip = (95 - 95 * Math.min(c.h, 1) - 50 * c.h2) * PI / 180, q = clamp(fOf(r.v), 0, 1), a = 1.5 * PI - q * (1.5 * PI - tip); this.endLive(); r.loop = { a0: a, k: 0, T: 0.95 + this.w.H0 * 0.012, th0: r.th }; r.thv = 0; this.audio.whoosh(); const old = r.pos.clone(); this.loopPos(); this.glide(old, 0.25, 0); }
  loopPos() {
    const r = this.r, L = r.loop, w = this.w, c = col(w, r.x, CC), a = L.a0 + (-PI / 2 - L.a0) * L.k, co = Math.cos(a), si = Math.sin(a), H = c.H, z = 0.5 * H + 0.5 * H * co * (a < 2 ? 1 + 0.4 * ss(0, 0.9, co) : 1) * 0.985 + w.Z + c.b; r.pos.set(r.x, 0.47 * H * (1 + si * 0.985) + amb(r.x, z) * 0.2, z);
    const F = this.F; F.P.copy(r.pos); F.N.set(0, -si, -co); F.V.set(0, -co, si); F.X.set(1, 0, 0); r.nrm = NRM.copy(F.N); r.th = 0.95 * Math.sin(Math.min(1, 0.35 + L.k) * PI * 0.62);
  }
  loopRide(dt, inp) { const r = this.r, L = r.loop, w = this.w; L.k += dt / L.T; r.V = damp(r.V, this.base * 1.05, 2, dt); r.x += r.V * dt; this.inTube = true; r.jh = inp.jump; if (L.k >= 1) { L.k = 1; this.loopPos(); const old = r.pos.clone(); r.loop = null; r.v = vOf(0.02); r.th = 0.35; r.V = this.base * 1.3; frame(w, r.x, r.v, this.F); r.pos.copy(this.F.P); this.glide(old, 0.3, 0); this.trick('Петля в трубе', 1500); this.audio.cheer(); this.fan(this.F, 90, 1, 1.4); this.rig.hit(3); return; } this.loopPos(); this.addOff(); this.fan(this.F, Math.ceil(dt * 220), 1, 0.8); }
  tint(tr) { return this.flowT > 0 ? FLOWC[(this.t * 14 | 0) % 3] : this.board.emissive ? (tr ? this.trailC : this.sprC) : this.scn.foamC; }
  snap(n, p) { this.trick(n, p * (this.board.id === 'fish' ? 1.5 : 1)); this.fan(this.F, 110, 1, 1.7); this.audio.splash(0.5); this.shake = Math.max(this.shake, 0.25); this.r.snapT = 0.35; }
  fan(F, n, sg = 1, k = 1) { const r = this.r, c = this.tint(), wc = this.w ? this.w.c : 0; for (let i = 0; i < n; i++) { const a = 2 + Math.random() * 7 * k; this.scn.spray(r.pos.x - Math.random() * 1.2, r.pos.y + 0.05, r.pos.z, r.V * (0.3 + Math.random() * 0.3) - F.V.x * a, F.N.y * a * 0.7 - F.V.y * a * sg * 0.75 + 1.5, wc + F.N.z * a * 0.7 - F.V.z * a * sg * 0.75, 0.07 + Math.random() * 0.2 * k, 0.6 + Math.random() * 0.7, c); } if (n > 20) for (let i = 0; i < n / 7; i++) { const a = 2 + Math.random() * 6 * k; this.scn.splash.clump(r.pos.x - Math.random(), r.pos.y + 0.1, r.pos.z, r.V * (0.35 + Math.random() * 0.25) - F.V.x * a, F.N.y * a * 0.7 - F.V.y * a * sg * 0.7 + 2, wc + F.N.z * a * 0.7 - F.V.z * a * sg * 0.7, 0.16 + Math.random() * 0.3 * k, 0.5 + Math.random() * 0.5, c); } }
  launch(F, lip, charge, vyF) {
    const r = this.r, B = this.board, w = this.w, H = w.H0, sn = Math.sin(r.th); this.endLive(); r.mode = 'face'; r.slide = 0; r.fling = 0; r.offT = r.offD; const g = 13 * (B.foil ? 0.84 : 1), pop = B.pop * (this.flowT > 0 ? 1.1 : 1) * (this.kit.iceT > 0 ? 1.18 : 1);
    let vy = lip ? (2.6 + r.V * sn * 0.45 + charge * 2.6 + F.c.r * 3.2) * pop : (3.6 + 4.4 * charge + Math.max(0, r.V * sn * F.V.y) * 0.45) * pop; if (charge > 1) vy = 5.5 + charge * 5.2; vy = Math.min(vy, 11 + H * 0.32 + (charge > 1 ? 4 : 0)); if (vyF) vy = vyF * pop;
    r.vel.set(Math.max(r.V * Math.cos(r.th), this.base * 0.85), vy, 0); this.goAir(g, 1.3, lip); this.solve(F.c.b); this.dent(lip ? 0.5 : 0.35); this.sheet(lip ? 1.4 : 0.8); this.kick = Math.max(this.kick || 0, lip ? 0.5 : 0.25); if (lip) { this.fan(F, 80, 1, 1.5); this.audio.jump(1); } else this.audio.jump(0.5);
  }
  nextJelly() { const r = this.r; let b = null; for (const it of this.items) if (it.type === 'jelly' && !(it.cool > 0) && it.x > r.pos.x + 5 && it.x < r.pos.x + this.base * 2.7 && (!b || it.x < b.x)) b = it; return b; }
  // куда падать: на ближайшую медузу, если до неё честно долетишь, иначе на стену волны
  solve(b0) {
    const r = this.r, a = r.air, w = this.w, g = a.g, vy = r.vel.y, y0 = r.pos.y, z0 = r.pos.z - w.Z, J = this.nextJelly(); a.aim = null; if (b0 == null) b0 = bend(w, r.pos.x);
    if (J) { const top = J.mesh.position.y + BELL, q = vy * vy + 2 * g * (y0 - top); if (q > 0) { const T = (vy + Math.sqrt(q)) / g, vx = (it => it.x - r.pos.x)(J) / T; if (T > 0.35 && vx > this.base * 0.5 && vx < this.base * 1.75) { r.vel.x = vx; r.vel.z = (bend(w, J.x) + J.dz - z0) / T; a.T = T; a.aim = J; return; } } }
    let T = 1.3, zt = z0; const c2 = {}, cu = w.curl, vx = r.vel.x;
    for (let i = 0; i < 3; i++) { w.curl = cu + (w.cv || this.base) * T; col(w, r.pos.x + vx * T, c2); const yt = a.lip ? c2.H * 0.4 : y0 * 0.95; zt = a.lip ? c2.b + (c2.h > 0.5 ? c2.H * 0.95 : c2.W * 0.45) : z0 + 0.8 + (c2.b - b0); T = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (y0 - yt)))) / g; } w.curl = cu; r.vel.z = (zt - z0) / Math.max(T, 0.2); a.T = T;
  }
  // ---------- отскок: вода и медузы пружинят, если толкнуться в миг касания ----------
  bounce(q, vimp, it) {
    const r = this.r, w = this.w, K = this.kit, B = K.B; let sp = 0, sv = 0, fl = 0, fv = 0, nm = null, wide = 0; if (r.state === 'air') { const a = r.air, ns = Math.round(a.spin / PI), nf = Math.round(a.flip / TAU); nm = this.landName(false); sp = a.spin - ns * PI; sv = a.sv; fl = a.flip - nf * TAU; fv = a.fv; wide = Math.abs(fl); }
    if (wide > 2.3 && K.id !== 'elastic' && r.inv <= 0) { this.goUnder('Головой вниз', w); return; }
    const n = (this.chain = (this.chain || 0) + 1), e = (q === 2 ? 0.99 : 0.8) * B.rest, h = it ? 4.6 + 1.3 * Math.min(n, 5) + (q === 2 ? 2.4 : 0) : clamp(vimp * vimp / 26 * e * e + (q === 2 ? 1.6 : 0.4) * B.rest, 2.1, 6 + w.H0 * 0.6 + n * 0.5), vy = Math.sqrt(26 * h) * (it ? B.rest : 1);
    r.state = 'water'; r.offT = r.offD; if (it) r.pos.y = it.mesh.position.y + BELL; else r.pos.copy(this.F.P); r.vel.set(clamp(r.vel.x || r.V, this.base * 0.9, this.base * 1.35), vy, 0); r.slam = false; this.goAir(13, 1.4, true); const a = r.air; a.spin = sp; a.sv = sv; a.flip = fl; a.fv = fv; a.full = true; a.chain = n; this.solve();
    this.rig.hit(-6); K.act('spring', 0.3); this.stop = q === 2 ? 0.05 : 0; this.kick = 0.4 + 0.3 * q; this.shake = Math.max(this.shake, 0.3 + 0.15 * q); this.rumble(0.35 * q); if (!it) { this.dent(1 + 0.4 * q); this.crown(0.7 + 0.4 * q + Math.min(1, vimp / 20)); this.audio.splash(0.55); }
    const k = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)]; this.audio.tone(130 * 2 ** (k / 12), 0.35, 0.4, 'triangle', 0, 390 * 2 ** (k / 12)); if (q === 2) this.audio.tone(784 * 2 ** (k / 12), 0.3, 0.12, 'sine', 0.03);
    const pts = 150 * n * (q === 2 ? 1.6 : 1) + (nm ? nm.pts : 0); this.trick(nm ? `${nm.nm} и отскок` : n > 1 ? `Отскок ×${n}` : 'Отскок', pts, { note: q === 2 ? 'в такт' : '' }); this.addFlow(0.025 * Math.min(n, 5)); if (n === 5) this.addFlow(0.25);
  }
  endChain() { const n = this.chain || 0; this.chain = 0; if (n > 2) { this.trick(`Цепь из ${n} отскоков`, 220 * n * Math.sqrt(n)); this.audio.cheer(); } }
  need2(k) { return this.has(k); }
  // вода прогибается под ударом и расходится волной. Доска стоит в этой же вмятине
  dent(k) { const d = (this.dn ||= { t: 9, k: 0, p: V3() }); if (d.t < 0.12 && d.k > k) return; d.t = 0; d.k = k; d.p.copy(this.r.pos); }
  sheet(k, s) { const r = this.r; r.shT = 0.26; r.shK = k; r.shS = s || Math.sign(r.slide || r.edge || 1) || 1; }
  // полотно воды с канта: чем резче и быстрее поворот, тем выше
  railSpray(cr, dt) {
    const r = this.r, F = this.F, S = this.scn.splash; r.shT = Math.max(0, (r.shT || 0) - dt); const sh = r.shT > 0 ? r.shK * r.shT / 0.26 : 0, k = Math.max(sh, clamp((cr - 0.24) * 1.35, 0, 1.5)), sg = sh > cr ? r.shS : Math.sign(r.slide || r.edge) || 1; if (k < 0.04) { S.cut(); return; } if (sg !== r.shD) { S.cut(); r.shD = sg; }
    const a = (3.2 + 3.6 * k) * clamp(r.V / this.base, 0.6, 1.3), wc = this.w.c, cs = Math.cos(r.th), sn = Math.sin(r.th), px = -sn * -sg, pv = cs * -sg; // поперёк доски, наружу от поворота
    TMP.copy(r.pos).addScaledVector(F.X, -cs * 0.35 + px * 0.24).addScaledVector(F.V, -sn * 0.35 + pv * 0.24); const n = 0.88 + 0.16 * Math.sin(this.t * 13); SV.set(0, 0, 0).addScaledVector(F.X, px * a * 0.72 + cs * r.V * 0.10).addScaledVector(F.V, pv * a * 0.72 + sn * r.V * 0.10).addScaledVector(F.N, a * n); SW.set(0, 0, wc).addScaledVector(F.X, cs * r.V * 0.06);
    S.sheet(TMP, SV, SW, k, this.tint()); r.clT = (r.clT || 0) + dt * (12 + 48 * k); while (r.clT > 1) { r.clT--; const q = 0.35 + 0.75 * Math.random(); S.clump(TMP.x - cs * 0.3 * Math.random(), TMP.y + 0.05, TMP.z, SW.x + SV.x * q, SW.y + SV.y * q + 0.6, SW.z + SV.z * q, 0.09 + 0.17 * Math.random() ** 2 * (0.5 + k), 0.28 + 0.28 * Math.random(), this.tint()); }
  }
  crown(k) { const r = this.r, F = this.F, wc = this.w ? this.w.c : 0, n = 60 * k | 0; this.scn.splash.crown(r.pos, r.state === 'under' || !this.w ? null : F, r.V * 0.45, wc, k, this.tint()); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = (3 + Math.random() * 5) * k; this.scn.spray(r.pos.x + Math.cos(a) * 0.6, r.pos.y + 0.1, r.pos.z + Math.sin(a) * 0.6, r.V * 0.5 + Math.cos(a) * s, (3 + Math.random() * 6) * k, wc + Math.sin(a) * s, 0.2, 0.8, this.tint()); } }

  goAir(g, T, lip) { const r = this.r; r.state = 'air'; r.pos.y += 0.1; this.inTube = false; r.air = { g, T, lip, t: 0, spin: 0, flip: 0, sv: 0, fv: 0, grabs: {}, top: r.pos.y, y0: r.pos.y, q0: r.q.clone(), k: 0 }; this.scn.pushTrail(this.w, r.x, r.v, 0.2, this.tint(), false); }
  air(dt, inp) {
    const r = this.r, a = r.air, w = this.w, sp = (this.board.id === 'galaxy' ? 1.33 : 1) * (a.cur ? 1.3 : 1), steer = clamp(inp.steer, -1, 1), fk = (inp.down ? 1 : 0) - (inp.up ? 1 : 0) * (inp.a2 && this.kit.v2.id === 'grab' ? 0 : 1), fl = fk && !this.kit.tie && a.t > 0.18 && this.need('flip') ? fk : 0; a.t += dt; r.vel.y -= a.g * dt; r.pos.addScaledVector(r.vel, dt); r.pos.z += w.c * (this.wdt ?? dt); r.x = r.pos.x; if (a.onRail) { a.gap = 5; return; } a.top = Math.max(a.top, r.pos.y); r.charge = 0; r.jh = inp.jump;
    const near = r.vel.y < 0 && (a.gap ?? 9) < -r.vel.y * 0.34 + 0.6; // у самой воды доска сама доворачивается до ровного
    if (Math.abs(steer) > 0.25 && !near) a.sv = damp(a.sv, steer * 7.0 * sp, 7, dt); else { const tg = Math.round((a.spin + a.sv * 0.13) / PI) * PI; a.sv += ((tg - a.spin) * (near ? 150 : 70) - a.sv * (near ? 20 : 14)) * dt; }
    if (fl && !near) a.fv = damp(a.fv, fl * 6.4 * sp, 7, dt); else { const tg = Math.round((a.flip + a.fv * 0.16) / TAU) * TAU; a.fv += ((tg - a.flip) * (near ? 90 : 46) - a.fv * (near ? 15 : 11.5)) * dt; } a.spin += a.sv * dt; a.flip += a.fv * dt; if (a.boost) { const q = Math.min(a.boost.left, 13 * dt); a.boost.left -= q; a.flip += a.boost.s * q; a.fv = 0; if (a.boost.left <= 0) a.boost = null; }
    const kg = a.t > 0.12 ? this.kit.grab(inp) : null, g = kg ? kg : inp.g1 && inp.g2 && this.need('rocket') ? 'g12' : inp.g1 ? 'g1' : inp.g2 && this.need('method') ? 'g2' : inp.g3 && this.need('super') ? 'g3' : null; a.cur = g; if (g) { a.grabs[g] = (a.grabs[g] || 0) + dt; this.addFlow(dt * 0.02); }
    const zl = inBand(w, r.x, r.pos.z); if (a.hop && a.t < a.T * 0.55) { a.gap = 9; return; } if (zl === null || zl > w.Ef - 2) { if (r.pos.y < amb(r.x, r.pos.z)) this.toSea(); return; }
    const h = faceAt(w, r.x, r.pos.z), rf = roofAt(w, r.x, r.pos.z), py = r.pos.y - r.vel.y * dt; r.v = h.v; { const gp = r.pos.y - h.y, cl = a.gap == null || a.gap === 5 ? -r.vel.y : (a.gap - gp) / Math.max(dt, 1e-3); a.cl = a.cl == null ? cl : damp(a.cl, cl, 30, dt); a.gap = gp; } // cl: с какой скоростью сближаемся с водой
    if (rf > h.y + 0.8 && py >= rf - 0.4 && r.pos.y < rf + 0.05 && r.vel.y < 0 && a.t > 0.25) { this.burst(r.pos, 34, 0.3, 5); this.audio.splash(0.4); const e = Math.abs(ang(a.spin)) > 1.05 && Math.abs(Math.abs(ang(a.spin)) - PI) > 1.05; if (e) { this.goUnder('Недокрутил', w); return; } const n = this.landName(false); this.endChain(); r.yaw = 0; this.toRail(); if (n) this.trick(n.nm + ' на гребень', n.pts + 300); else this.trick('Приземлился на гребень', 300); }
    else if (a.aim && !a.aim.dead && a.aim.x > r.x - 1.5 && r.pos.y > h.y - 1.2) { /* летим над волной к медузе */ }
    else if ((a.t > 0.12 && a.gap <= 0.02 && (r.vel.y < 0 || a.gap < -0.4)) || a.t > 9) this.land(h);
  }
  land(h) {
    const r = this.r, a = r.air, st = this.board.st, w = this.w, F = frame(w, r.x, clamp(h.v, VF - 0.07, VL - 0.02), this.F), ns = Math.round(a.spin / PI), nf = Math.round(a.flip / TAU), es = Math.abs(a.spin - ns * PI), ef = Math.abs(a.flip - nf * TAU);
    const bad = es > 1.05 * st || ef > 1.15 * st || (a.cur === 'g3' && !this.auto), sloppy = !bad && (es > 0.7 || ef > 0.75), old = r.pos.clone(), far = old.distanceTo(F.P); r.pos.copy(F.P); r.v = clamp(h.v, VF - 0.07, VL - 0.02); const imp = clamp(-r.vel.dot(F.N) / 16, 0.15, 1);
    this.burst(r.pos, 40 + imp * 90 | 0, 0.3, 4 + imp * 7); this.audio.splash(0.4 + imp * 0.6); this.shake = Math.max(this.shake, imp * 0.6); this.rig.hit(3.5 + imp * 4); const K = this.kit, el = K.id === 'elastic';
    r.landT = 0; r.landV = Math.max(-r.vel.y, Math.min(a.cl || 0, 16)); { const q = K.quality(); if (q && r.landV > 1) { this.bounce(q, r.landV); return; } } this.dent(0.35 + imp * 0.9); this.dip = Math.max(this.dip || 0, imp); if (imp > 0.45) this.crown(0.35 + imp * 0.6);
    if (r.slam) { r.slam = false; r.V += this.base * 0.35; this.burst(r.pos, 120, 0.4, 14); this.shake = 1; this.audio.thud(); this.trick('Удар в стену', 420); }
    if (el && bad && K.pas <= 0 && r.inv <= 0) { if (bad) K.pas = 6; const vy = K.ut > 0 ? Math.min(24, Math.max(10, -r.vel.y * 1.06 + 1.5)) : 9.5, n = this.landName(false); r.state = 'water'; if (n && !bad) this.trick(n.nm + ' и отскок', n.pts + 200); else if (bad) this.trick('Отскок', 150, { quiet: true }); this.goAir(13, 2 * vy / 13, true); r.pos.y += 0.3; r.vel.set(Math.max(r.vel.x, this.base), vy, 0); this.audio.tone(130, 0.3, 0.35, 'triangle', 0, 520); return; }
    if (bad && r.inv <= 0) { this.goUnder(a.cur === 'g3' ? 'Не отпустил доску' : 'Недокрутил', w); return; }
    this.race.on && this.race.landed(!sloppy); this.endChain(); r.state = 'water'; r.mode = 'face'; if (far > 0.25) { this.glide(old, clamp(far / 20, 0.12, 0.6), far * 0.06); r.pos.copy(old); } else r.offT = r.offD; const vv = r.vel.dot(F.V); r.th = clamp(Math.atan2(vv * 0.3, r.vel.x), -0.8, 0.15); r.thv = 0; r.up = 0; r.upF = 0; r.V = clamp(Math.hypot(r.vel.x, vv * 0.4), this.base * 0.9, this.base * 1.7); r.floatT = 0; r.yaw = a.spin - ns * PI + (ns % 2 ? PI : 0); this.best.air = Math.max(this.best.air, a.top - F.P.y);
    const { parts, pts: p0 } = this.landName(true); let pts = p0;
    if (parts.length) { pts += Math.max(0, a.top - Math.max(a.y0, 0)) * 35; const clean = es < 0.28 && ef < 0.3 && !a.cur; if (sloppy) pts *= 0.5; else if (clean && pts > 200) { pts *= 1.2; r.V += 2; } let nm = parts.join(' + '); nm = nm[0].toUpperCase() + nm.slice(1); this.trick(nm, pts, { note: sloppy ? 'криво' : clean && pts > 200 ? 'чисто' : '', quiet: pts < 100 }); if (pts > 1500) { r.tauntPose = 1.0; this.audio.cheer(); } } if (sloppy) { r.V *= 0.8; r.wob = 0.8; }
  }

  landName(full) { const a = this.r.air, ns = Math.round(a.spin / PI), nf = Math.round(a.flip / TAU);
    const parts = [], AN = Math.abs(nf), as = Math.abs(ns); let pts = 0; if (AN) { parts.push(['', '', 'Двойной ', 'Тройной ', 'Четверной '][Math.min(AN, 4)] + (nf > 0 ? 'бэкфлип' : 'фронтфлип')); pts += 850 * Math.pow(AN, 1.45); } if (as) { parts.push(String(as * 180)); pts += 170 * Math.pow(as, 1.55); }
    const G = { g1: ['Инди', 260], g2: ['Метод', 320], g3: ['Супермен', 520], g12: ['Ракета', 480] }; for (const k in a.grabs) if (a.grabs[k] > 0.18) { parts.push(G[k][0]); pts += G[k][1] + a.grabs[k] * 420; } if (AN && as) pts *= 1.25; if (!parts.length && a.lip && a.t > 0.8) { parts.push('Вылет'); pts = 90; }
    if (full) return { parts, pts }; if (!parts.length || pts < 100) return null; let nm = parts.join(' + '); return { nm: nm[0].toUpperCase() + nm.slice(1), pts }; }

  // кольцо под ногами сжимается к доске: сомкнулось = жми. Внутри окна золотое
  beatRing() {
    const r = this.r, K = this.kit, R = (this.ringM ||= (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(1, 1, 1) }, uW: { value: 0.06 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uA,uW;uniform vec3 uC;void main(){float d=abs(length(v)-.86),w=fwidth(d),a=(1.-smoothstep(uW-w,uW+w,d))+.35*exp(-d*14.);gl_FragColor=vec4(uC,a*uA);}' })); m.renderOrder = 6; this.scene.add(m); return m; })());
    const tc = r.state === 'air' && this.mode !== 'menu' ? K.tc() : 9; if (tc > 0.62) { R.visible = false; return; } const J = r.air.aim, hot = tc < 0.115, k = clamp(tc / 0.6, 0, 1); R.visible = true; if (J && !J.dead) { R.position.copy(J.mesh.position); R.position.y += BELL + 0.12; R.quaternion.setFromAxisAngle(AX, -PI / 2); } else { const F = frame(this.w, r.x, clamp(r.v, 0.02, VL - 0.02), this.F3 ||= newFrame()); R.position.copy(F.P).addScaledVector(F.N, 0.15); M4.makeBasis(F.X, F.V, F.N); R.quaternion.setFromRotationMatrix(M4); } R.scale.setScalar(1.25 + 3.4 * k); const u = R.material.uniforms; u.uA.value = (1 - k) * (hot ? 1 : 0.62); u.uW.value = 0.010 + 0.018 * (1 - k); hot ? u.uC.value.setRGB(1, 0.72, 0.12) : u.uC.value.setRGB(1, 0.97, 0.9);
  }
  // ---------- расстановка моделей ----------
  place(dt) { this.place0(dt); if (this.moves) this.moves.apply(dt); }
  place0(dt) {
    const r = this.r, B = this.board, rig = this.rig, inp = this.input || {}; let pose = 'ride', o = { deck: 0.035, wind: 0.6 }; const hand = () => { const q = this.kit.reach; if (!q) return null; return (this.rch ||= V3()).copy(q).sub(this.riderG.position).applyQuaternion(Q3.copy(this.riderG.quaternion).invert()); }; this.riderG.visible = this.boardG.visible = true;
    if (r.state === 'beach') { this.beach.step(dt, this); return; }
    if (r.state === 'foot') { this.addOff(); head(r.a, UP, Q); r.q.slerp(Q, dt ? 1 - Math.exp(-14 * dt) : 1); this.riderG.position.copy(r.pos); this.riderG.quaternion.copy(r.q); const mv = r.sp > 0.7; if (!r.ground) pose = this.kit.id === 'thread' && inp.a2 ? 'float' : 'air'; else pose = mv ? 'run' : 'stand'; if (this.kit.pose && !mv) pose = this.kit.pose; if (r.skim > 0) { head(r.a, UP, Q); Q.multiply(Q2.setFromAxisAngle(UP, !r.ground ? (this.world.sp0 || 0) : 0)).multiply(Q2.setFromAxisAngle(AX, -(r.edge || 0) * 0.28)); r.q.slerp(Q, dt ? 1 - Math.exp(-18 * dt) : 1); this.boardG.position.copy(r.pos); this.boardG.position.y += 0.07; this.boardG.quaternion.copy(r.q); this.riderG.position.copy(this.boardG.position); this.riderG.quaternion.copy(r.q); this.shadow.visible = true; this.shadow.position.copy(r.pos); this.shadow.position.y = this.world.floor(wx(r.x, r.z), wz(r.x, r.z), r.y + 0.5) + 0.04; this.shadow.quaternion.setFromAxisAngle(AX, -PI / 2); this.shadow.scale.setScalar(0.9); rig.update(dt || 0.4, !r.ground ? 'air' : Math.abs(r.edge || 0) > 0.5 ? 'crouch' : 'ride', { deck: 0.035, lean: -(r.edge || 0) * 0.6, wind: 0.6 }); return; } o = { deck: 0.0, wind: mv ? 0.5 : 0.15, run: r.ground && mv ? r.step * (r.sp > 6 ? 1.75 : 2.3) : null, turn: mv ? 0 : clamp(-ang(this.cy - r.a) * 0.5, -0.8, 0.8) }; if (r.offT < r.offD) o.run = null; o.reach = hand(); b1.set(Math.cos(r.a + PI / 2), 0, Math.sin(r.a + PI / 2)); this.boardG.position.copy(r.pos).addScaledVector(b1, 0.36); this.boardG.position.y += 0.74 + (mv ? Math.abs(Math.sin(r.step * 2)) * 0.05 : 0); this.boardG.quaternion.copy(r.q).multiply(Q2.setFromAxisAngle(AX, 1.45)); this.shadow.visible = r.pos.y < 40; this.shadow.position.set(r.pos.x, 0, r.pos.z); this.shadow.position.y = this.world.floor(wx(r.x, r.z), wz(r.x, r.z), r.y + 0.5) + 0.05; this.shadow.quaternion.setFromAxisAngle(AX, -PI / 2); this.shadow.scale.setScalar(0.6); this.shadow.material.opacity = 0.35 / (1 + Math.max(0, r.pos.y - this.shadow.position.y) * 0.6); rig.update(dt || 0.4, pose, o); return; }
    if (r.state === 'dive') { head(r.a, UP, Q); const sw = this.kit.swim || !r.walk; Q.multiply(Q2.setFromAxisAngle(AZ, (r.tilt || 0) * 0.9)); r.q.slerp(Q, dt ? 1 - Math.exp(-7 * dt) : 1); this.riderG.position.copy(r.pos); this.riderG.quaternion.copy(r.q); const up_ = this.world.riding?.steer; pose = up_ ? 'sit' : r.walk ? (r.sp > 0.6 ? 'run' : 'stand') : this.kit.swim ? 'swim' : 'float'; o = { deck: 0, wind: 0.6, run: r.walk && r.sp > 0.6 ? r.step * 1.9 : null, stroke: sw && this.kit.swim && r.sp > 0.6 && !up_ ? r.stroke : null }; const y = seaY(r.bx, r.bz); this.boardG.position.set(r.bx, y + 0.05, r.bz); head(r.a, UP, Q); this.boardG.quaternion.slerp(Q, 0.05); this.shadow.visible = false; o.reach = hand(); rig.update(dt || 0.4, pose, o); return; }
    if (r.state === 'under') { this.riderG.position.copy(r.pos); this.riderG.quaternion.copy(r.rq); TMP.set(1.6, 1.1, -0.8).applyQuaternion(Q.copy(r.rq).invert()); this.boardG.position.copy(r.pos).add(TMP); this.boardG.quaternion.copy(r.rq).multiply(Q2.setFromAxisAngle(AX, 1.3)); this.shadow.visible = false; rig.update(dt, 'fall', o); return; }
    if (r.state === 'sea') {
      const e = 0.8, S = (x, z) => seaY(x, z), nx = S(r.x - e, r.z) - S(r.x + e, r.z), nz = S(r.x, r.z - e) - S(r.x, r.z + e); TMP.set(nx, 2 * e, nz).normalize(); if (TMP.y < 0.25) TMP.set(0, 1, 0); head(r.a, TMP, Q); if (r.dive > 0) Q.multiply(Q2.setFromAxisAngle(AZ, -0.5)); r.q.slerp(Q, dt ? 1 - Math.exp(-8 * dt) : 1); r.leap = Math.max(0, (r.leap || 0) - dt); const sit = r.idle > 1.4 || r.listen > 0.4, menu = this.mode === 'menu', pad = !sit && !menu; pose = menu ? (Math.sin(this.t * 0.35) > 0.55 ? 'shaka' : 'ride') : r.leap > 0.15 ? 'breach' : r.listen > 0.4 ? 'listen' : sit ? 'sit' : 'prone'; o.wind = 0.15; o.stroke = pad && r.sp > 0.6 && r.idle < 0.3 && r.carry < 0 ? r.stroke : null; TMP.copy(UP).applyQuaternion(Q.copy(r.q).invert()); o.tiltZ = TMP.z; o.tiltX = TMP.x; if (sit && !menu) o.turn = clamp(-ang(this.cy - r.a) * 0.5, -0.8, 0.8);
      this.addOff(); const dy = 0.09 + (sit ? -0.05 : 0) - (r.dive > 0 ? 2.2 * Math.sin(Math.min(1, r.dive / 1.7) * PI) : 0); this.boardG.position.copy(r.pos).addScaledVector(UP, dy + (menu ? (B.foil || 0) + 0.02 : 0));
    } else if (r.state === 'water') {
      let F = this.F; if (r.loop) this.loopPos(); else { F = frame(this.w, r.x, r.v, this.F); r.pos.copy(F.P); r.nrm = NRM.copy(F.N); } this.addOff(); r.yaw = damp(r.yaw, 0, 7, dt); const wy = r.spinW > 0 ? (1 - r.spinW / 0.6) * TAU : 0; r.wob = Math.max(0, (r.wob || 0) - dt);
      basis(F.X, F.V, F.N, r.th, Q); Q.multiply(Q2.setFromAxisAngle(UP, r.yaw + wy + r.slide * 0.95 + (r.mode === 'rail' ? 0.12 + r.bal * 0.25 : 0))).multiply(Q2.setFromAxisAngle(AX, -r.edge * 0.55 + Math.sin(this.t * 24) * r.wob * 0.25)).multiply(Q2.setFromAxisAngle(AZ, inp.g1 ? -0.03 : 0.06)); r.q.slerp(Q, dt ? 1 - Math.exp(-(r.age < 0.6 ? 8 : 22) * dt) : 1); r.snapT = (r.snapT || 0) - dt; r.tauntPose = (r.tauntPose || 0) - dt;
      const K = this.kit; if (r.age < 0.35) pose = 'crouch'; else if (K.pose) pose = K.pose; else if (K.tie) pose = 'pull'; else if (K.drift) pose = this.inTube ? 'tube' : r.edge > 0 ? 'handB' : 'handF'; else if (K.snake) pose = 'snake'; else if (K.belly) pose = 'prone'; else if (K.dash > 0) pose = 'mantis'; else if (this.live?.k === 'nose') pose = 'nose'; else if (r.loop) pose = 'crouch'; else if (r.offT < r.offD * 0.8 && r.arc > 1) pose = 'air'; else if (r.mode === 'rail') pose = Math.abs(r.bal) > 0.55 ? 'float' : 'slide'; else if (Math.abs(r.slide) > 0.4) pose = 'snap'; else if (inp.jump) pose = 'crouch'; else if (this.inTube) pose = 'tube'; else if (inp.down) pose = 'stall'; else if (r.snapT > 0) pose = 'snap'; else if (inp.g3 || r.tauntPose > 0) pose = 'shaka'; else if (inp.up) pose = 'tuck'; else if (Math.abs(r.edge) > 0.55) pose = 'crouch';
      TMP.copy(UP).applyQuaternion(Q.copy(r.q).invert()); o.lean = -r.edge; o.tiltZ = TMP.z; o.tiltX = TMP.x; this.boardG.position.copy(r.pos).addScaledVector(F.N, (B.foil || 0) + 0.09);
    } else {
      const a = r.air; a.k = Math.min(1, a.t / 0.4); TMP.set(r.vel.x, clamp(r.vel.y, -8, 10) * 0.45, r.vel.z * 0.7).normalize(); const up = TMP2.set(0, 1, 0.18), z = TMP3.crossVectors(TMP, up).normalize(); up.crossVectors(z, TMP).normalize(); M4.makeBasis(TMP, up, z); Q.setFromRotationMatrix(M4);
      const gap = a.gap ?? 5; if (r.vel.y < 0 && gap < 4 && gap > -2) { const F = frame(this.w, r.x, r.v, this.F2 ||= newFrame()); basis(F.X, F.V, F.N, -0.25, Q3); Q.slerp(Q3, clamp(1 - gap / 4, 0, 1) * 0.8); } const k = a.full ? 1 : a.k * a.k * (3 - 2 * a.k); Q3.copy(a.q0).slerp(Q, k); const g = a.cur; a.tw = damp(a.tw || 0, g === 'g2' ? 0.75 : g === 'g1' ? -0.45 : 0, 9, dt);
      Q.copy(Q3).multiply(Q2.setFromAxisAngle(UP, a.spin)).multiply(Q2.setFromAxisAngle(AZ, a.flip)).multiply(Q2.setFromAxisAngle(AX, a.tw)); r.q.copy(Q); r.nrm = UP; TMP.set(0, 0.62, 0).applyQuaternion(Q3); TMP2.set(0, 0.62, 0).applyQuaternion(Q); this.boardG.position.copy(r.pos).add(TMP).sub(TMP2).addScaledVector(UP, B.foil || 0); pose = g || this.kit.pose || (this.kit.tie ? 'hang' : r.slam ? 'stomp' : a.onRail ? 'slide' : (a.gap ?? 9) < 1.6 && r.vel.y < 0 ? 'reach' : a.t < 0.16 ? 'float' : 'air');
    }
    if (r.state === 'sea' && this.lowK > 0.01) this.boardG.position.y -= 0.16 * this.lowK; this.boardG.quaternion.copy(r.q); this.riderG.position.copy(this.boardG.position); this.riderG.quaternion.copy(r.q); if (pose === 'nose') o.deck += rocker(B, 0.8); o.reach = hand(); rig.update(dt || 0.5, pose, o); this.beatRing();
    this.shadow.visible = r.state !== 'sea' && !r.loop && r.state !== 'beach' && !!this.w; if (this.shadow.visible) { const F = frame(this.w, r.x, r.mode === 'rail' ? RV : clamp(r.v, 0.02, VL - 0.02), this.F3 ||= newFrame()), gap = r.state === 'air' ? Math.max(0, r.air.gap || 0) : r.offT < r.offD ? TMP.copy(r.pos).sub(F.P).length() : 0; this.shadow.position.copy(F.P).addScaledVector(F.N, 0.04); M4.makeBasis(F.X, F.V, F.N); this.shadow.quaternion.setFromRotationMatrix(M4); this.shadow.scale.setScalar(1 + gap * 0.09); this.shadow.material.opacity = 0.34 / (1 + gap * 0.12); }
  }

  // ---------- камера: мышь крутит вокруг серфера, сквозь воду не проходит ----------
  mouse(dx, dy) { if (this.mode === 'menu') return; this.mouseT = 0; const k = 0.0024; if (this.ride) { this.oy = clamp(ang(this.oy + dx * k), -PI, PI); this.op = clamp(this.op + dy * k * 0.8, -0.5, 1.1); } else { this.cy = ang(this.cy + dx * k); this.cp = clamp(this.cp + dy * k * 0.8, this.r.state === 'foot' ? -0.35 : -0.95, 1.2); } }
  wheel(d) { this.zoom = clamp(this.zoom * (d > 0 ? 1.12 : 0.89), 0.55, 3.2); }
  auto0() { const r = this.r; if (r.state === 'air') return 0.12; const F = this.F, cs = Math.cos(r.th), sn = Math.sin(r.th), x = F.X.x * cs + F.V.x * sn, z = F.X.z * cs + F.V.z * sn; return clamp(Math.atan2(z, Math.max(x, 0.25)) * (this.race.on ? 0.2 : 0.42), -0.7, 0.7) + (this.race.on ? Math.atan(this.race.slope(r.pos.x + 34)) * 0.8 : 0.05); }
  lookYaw() { return this.ride ? (this.ay || 0) + this.oy : this.cy; }
  camera(dt, inp) {
    const r = this.r, cam = this.cam, por = cam.aspect < 0.8 ? 1.3 : 1; this.shake = Math.max(0, this.shake - dt * 1.8); this.mouseT += dt; let yaw, pit, D, fov = 68, upK = 0; const N = r.nrm || UP;
    if (this.mode === 'menu') { this.beach.camera(cam, dt, cam.aspect); this.setFov(cam.aspect < 0.8 ? 52 : 48); return; }
    if (this.ride) { const a = this.auto0(); this.ay = isFinite(this.ay) && r.age > 0.05 ? this.ay + ang(a - this.ay) * (1 - Math.exp(-4 * dt)) : a; if (this.mouseT > 1.6) { const k = 1 - Math.exp(-1.6 * dt); this.oy -= this.oy * k; this.op -= this.op * k; } yaw = this.ay + this.oy; pit = (r.state === 'air' ? 0.17 : this.inTube ? 0.07 : this.race.on ? 0.25 + Math.sin(r.th) * 0.04 : 0.2 + Math.sin(r.th) * 0.1) + this.op; D = (this.inTube ? 4.5 : r.state === 'air' ? (r.air.hop ? 8.6 : 6.2) : this.race.on ? 6.2 : 5.2) * por; upK = (r.state === 'water' && !r.loop ? (this.race.on ? 0.13 : 0.42) : 0.05) * clamp(1 - Math.abs(this.oy) / 1.2, 0, 1); fov = 70 + clamp((r.V / this.base - 0.9) * 22, 0, 14) + (this.flowT > 0 ? 5 : 0) + (this.race.on && this.race.me.fx.bT > 0 ? 9 : 0) + 6 * (this.flowIn || 0) + 7 * Math.min(1, this.kick || 0); }
    else if (r.state === 'foot') { yaw = this.cy; pit = this.cp + 0.06; D = 4.5 * por; fov = 58 + (r.run ? 5 : 0) + 6 * Math.min(1, this.kick || 0); if (inp && inp.look) yaw += PI; }
    else if (r.state === 'dive') { yaw = this.cy; pit = this.cp * 0.9 - 0.12; D = (this.world.riding?.steer ? 6.6 : 4.8) * por; if (this.hopT > 0) pit = Math.max(pit, -0.1); fov = 66; }
    else if (r.state === 'under') { yaw = this.cy; pit = -0.32 + this.cp * 0.3; D = 4.6; fov = 74; }
    else { yaw = this.cy; pit = this.cp; D = (r.idle > 1.4 ? 5.2 : 6.2) * por; fov = 52; if (inp && inp.look) yaw += PI; }
    const lowQ = r.state === 'sea' && (this.low ? this.cp < -0.10 : this.cp < -0.20); this.low = lowQ; if (lowQ) D = 3.7 * por; if (r.state === 'sea' && !lowQ) pit = Math.max(pit, -0.16); const cat = this.ride ? 1 : r.state === 'under' ? 2 : 0; if (cat !== this.cat && this.cat != null && isFinite(this.lyw) && dt) { this.dyw = ang(this.lyw - yaw); this.dpt = this.lpt - pit; } this.cat = cat; { const k = Math.exp(-4.5 * dt); this.dyw = (this.dyw || 0) * k; this.dpt = (this.dpt || 0) * k; } yaw += this.dyw; pit += this.dpt; this.lyw = yaw; this.lpt = pit;
    D *= this.zoom; const T = TMP.copy(r.pos).addScaledVector(N, r.state === 'under' ? 0.2 : r.state === 'dive' ? 0.45 : r.state === 'sea' ? 0.95 : 1.15), sl = r.state === 'water' ? 16 : 13; if (r.state === 'air' || r.state === 'under') this.ty = isNaN(this.ty) ? T.y : damp(this.ty, T.y, 14, dt); else this.ty = isNaN(this.ty) ? T.y : damp(this.ty, T.y, sl, dt); T.y = this.ty;
    this.dip = Math.max(0, (this.dip || 0) - dt * 3.2); T.y -= 0.42 * Math.sin(Math.min(1, this.dip) * PI) * 0.8; const cp = Math.cos(pit), dirx = -Math.cos(yaw) * cp, diry = Math.sin(pit), dirz = -Math.sin(yaw) * cp; let free = D;
    const roof = r.state === 'sea' && sea.waves.some((w) => w.brk > 0 && Math.abs(r.z - w.Z) < w.H0 * 1.6 && col(w, r.x, CC).h > 0.3); if (this.ride || roof) { const n = 14; free = D; for (let i = 1; i <= n; i++) { const s = D * i / n + 0.35, x = T.x + dirx * s, y = T.y + diry * s, z = T.z + dirz * s; if (inWater(x, y - 0.38, z) || (this.ride && inWater(x, y + 0.45, z))) { free = Math.max(0.9, D * (i - 1) / n); break; } } }
    this.dist = free < this.dist ? damp(this.dist, free, 22, dt) : damp(this.dist, free, 3.2, dt); const s = this.shake * this.shake * 0.35, d = this.dist, lift = clamp(1 - d / D, 0, 1); const R = () => (Math.random() - 0.5) * s;
    cam.position.set(T.x + dirx * d + R(), T.y + diry * d + lift * 0.35 + R(), T.z + dirz * d + R()); this.lowK = damp(this.lowK || 0, lowQ ? 1 : 0, 9, dt); if (r.state === 'foot' || r.state === 'dive' || lowQ) { const G = this.world.floor(wx(cam.position.x, cam.position.z), wz(cam.position.x, cam.position.z), 99) + 0.4, y = amb(cam.position.x, cam.position.z); this.ly = 0; if (r.state === 'foot') cam.position.y = Math.max(cam.position.y, G, y + 0.35); else { this.hopT = this.world.riding?.steer && r.pos.y > y - 0.3 ? 0.7 : Math.max(0, (this.hopT || 0) - dt); cam.position.y = this.hopT > 0 ? Math.max(cam.position.y, y + 0.55) : Math.max(Math.min(cam.position.y, y - 0.42), G); } } else if (r.state === 'sea' && !roof) { let up = 0; for (const f of [0.35, 0.65, 1]) { const x = T.x + dirx * d * f, z = T.z + dirz * d * f, need = seaY(x, z) + 0.2 + 0.3 * f - (T.y + diry * d * f); up = Math.max(up, need / f); } this.ly = up > (this.ly || 0) ? damp(this.ly || 0, up, 18, dt) : damp(this.ly || 0, up, 4, dt); cam.position.y += clamp(this.ly, 0, 14); const y = seaY(cam.position.x, cam.position.z) + 0.3; if (cam.position.y < y && y - cam.position.y < 6) cam.position.y = y; } else this.ly = 0; if (r.state === 'under' && this.below) cam.position.y = Math.min(cam.position.y, amb(cam.position.x, cam.position.z) - 1.4);
    TMP2.copy(UP).lerp(N, upK); TMP2.y = Math.max(TMP2.y, 0.3); TMP2.normalize(); this.camUp.lerp(TMP2, 1 - Math.exp(-4 * dt)).normalize(); cam.up.copy(this.camUp); const ah = this.ride ? 2.2 : 0.6; cam.lookAt(T.x - dirx * ah, T.y - diry * ah + (this.ride ? 0.35 : 0.25), T.z - dirz * ah); this.setFov(damp(this.fov, fov, 3, dt)); if (this.open) this.talkCam(dt);
  }
  // разговор: камера уходит за плечо героя, лицо собеседника выше панели
  talkCam(dt) {
    const W = this.world, p = W.dlg && Object.values(W.npc).find((q) => q.d.name === W.dlg.who), r = this.r, cam = this.cam; this.tk = damp(this.tk || 0, p ? 1 : 0, p ? 5 : 7, dt); if (this.tk < 0.004) { this.tks = 0; return; }
    if (p) { const nx = lx(p.X, p.Z), nz = lz(p.X, p.Z), k = p.d.k || 1; let ax = nx - r.pos.x, az = nz - r.pos.z; const L = Math.max(0.6, Math.hypot(ax, az)); ax /= L; az /= L; if (!this.tks) this.tks = (cam.position.x - r.pos.x) * -az + (cam.position.z - r.pos.z) * ax > 0 ? 1 : -1; const s = this.tks, b = Math.max(1.15, 2.5 - L); (this.tp ||= new THREE.Vector3()).set(r.pos.x - ax * b - az * s * 0.95, Math.max(r.pos.y + 1.55, p.y + 1.25 * k), r.pos.z - az * b + ax * s * 0.95); (this.tl ||= new THREE.Vector3()).set(nx - ax * 0.2, p.y + 0.88 * k, nz - az * 0.2); if (r.state === 'foot') r.a += clamp(ang(Math.atan2(az, ax) - r.a), -5 * dt, 5 * dt); }
    const e = this.tk * this.tk * (3 - 2 * this.tk), d = cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(4).add(cam.position); cam.position.lerp(this.tp, e); d.lerp(this.tl, e); cam.up.lerp(UP, e).normalize(); cam.lookAt(d); const f = this.cam.fov + ((cam.aspect < 0.8 ? 52 : 40) - this.cam.fov) * e; cam.fov = f; cam.updateProjectionMatrix();
  }
  setFov(f) { this.fov = f; const v = this.cam.aspect < 0.8 ? f * 1.12 : f; if (Math.abs(this.cam.fov - v) > 0.01) { this.cam.fov = v; this.cam.updateProjectionMatrix(); } }

  // ---------- автопилот для проверок ----------
  pilot(dt) {
    const r = this.r, b = this.bot, i = { steer: 0, up: false, down: false, jump: false, g1: false, g2: false, g3: false, flow: false }; b.t += dt;
    if (r.state === 'under') { i.jump = Math.sin(this.t * 25) > 0; return i; }
    if (r.state === 'sea') { b.ph = 0; if (this.far) this.lineupGo(); const w = this.nextWave(); if (!w) return i; const dx = w.xp + 12 - r.x, dz = 22 - r.z; if (r.z - w.Z < w.H0 * 2.6) { i.dir = [clamp(dx * 0.02, -0.4, 0.4), 1]; i.flow = true; i.jump = !!this.can && this.can.f > 0.18; } else if (Math.hypot(dx, dz) > 3) { i.dir = [dx, dz]; i.flow = w.Z > -90; } return i; }
    i.flow = this.flow >= 1; const w = this.w, f = fOf(r.v); if (r.qte) { i.jump = r.qte.t < r.qte.T * 0.6; return i; } if (r.mode === 'rail') { i.steer = clamp(r.bal * 2.5 + r.balV * 1.5, -1, 1); i.jump = r.railT > 2.4; return i; } if (r.loop) return i;
    if (r.state === 'air') { const a = r.air; if (!b.plan) b.plan = { s: Math.random() < 0.5 ? -1 : 1, fl: Math.random(), g: Math.random() * 4 | 0 }; const left = Math.max(0, a.T - a.t); if (a.lip && a.T > 1.1) { if (b.plan.fl < 0.45) { if (a.t < a.T * 0.55 && Math.abs(a.flip) < 5.2) i.down = true; } else if (left > 0.42) i.steer = b.plan.s; if (a.t > 0.25 && left > 0.4) i[['g1', 'g2', 'g3', 'g1'][b.plan.g]] = true; } b.ph = 0; b.t = 0; return i; }
    b.plan = null; let want = 0; const cc = this.F.c, tb = w.tubes.find((q) => q.x1 > r.x && q.x0 - r.x < 24);
    if (cc.h > 0.5 || tb) { want = clamp((0.3 - f) * 3, -0.6, 0.6); b.ph = 0; b.t = 0; i.up = true; } else if (b.ph === 0) { want = clamp((0.4 - f) * 2.5, -0.7, 0.7); if (b.t > 1.4) { b.ph = 1; b.t = 0; } } else if (b.ph === 1) { want = -0.75; i.up = true; if (f < 0.16 || b.t > 3) { b.ph = 2; b.t = 0; } } else { want = 1.15; i.up = true; if (b.t > 4) { b.ph = 0; b.t = 0; } }
    i.steer = clamp((want - r.th) * 3, -1, 1); return i;
  }
}
const inpDown = (g) => g.input && g.input.down, CC = {}, NRM = V3(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), TMP = V3(), TMP2 = V3(), TMP3 = V3(), TMP4 = V3(), SV = V3(), SW = V3(), b1 = V3(), b2 = V3(), b3 = V3();
const ROCKG = (() => { const g = new THREE.IcosahedronGeometry(1, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 3.1 + 1) * Math.sin(y * 2.7) + 0.12 * Math.sin(z * 4.3 + x * 2) + 0.05 * Math.sin(y * 9 + z * 7); p.setXYZ(i, x * 1.5 * k, y * 2.7 * k * (1 - 0.12 * y), z * 1.5 * k); } g.computeVertexNormals(); return g; })(), ROCKM = new THREE.MeshStandardMaterial({ color: 0x4a4458, roughness: 0.55, emissive: 0x000000 }); export { ROCKM };
const GOLD = V3(1, 0.8, 0.25), FLOWC = [V3(1, 0.36, 0.24), V3(1, 0.82, 0.25), V3(0.3, 0.95, 0.9)];
function basis(X, Vv, N, th, out) { b1.copy(X).multiplyScalar(Math.cos(th)).addScaledVector(Vv, Math.sin(th)).normalize(); b2.copy(N); b3.crossVectors(b1, b2).normalize(); b2.crossVectors(b3, b1).normalize(); M4.makeBasis(b1, b2, b3); return out.setFromRotationMatrix(M4); }
function head(a, N, out) { b1.set(Math.cos(a), 0, Math.sin(a)); b1.addScaledVector(N, -b1.dot(N)).normalize(); b3.crossVectors(b1, N).normalize(); M4.makeBasis(b1, N, b3); return out.setFromRotationMatrix(M4); }
