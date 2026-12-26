// Открытый мир: ходьба, ныряние, зов волны, люди островов, жемчужины-дары, пять колец и гонка с Рэем.
// Всё живое считается в системе волны (локально), а суша, люди и жемчужины стоят в мировых координатах.
import * as THREE from '../vendor/three.module.js';
import { sea, makeWave, stepWave, wx, wz, lx, lz, fr, seaY, amb, bend, frame, newFrame } from './wave.js';
import { makeRider } from './rider.js';
import { makeBoard, BOARDS } from './boards.js';
import { KITS } from './kits.js';
import { ISLES } from './terrain.js';
import { rideCore, vOf, fOf } from './ride.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const HEAD = 0.607; // серфер едет по волне наискосок: этот угол и есть его курс в системе волны
const PEOPLE = {
  oma: { id: 'oma', body: 'human', name: 'Ома', x: 5.5, z: -224, fur: '#a8714f', belly: '#c08a66', dark: '#3b2c5a', hair: '#e8e4ea', suit: '#7a5ab8', suit2: '#ffd98a', iris: '#6a4a2a', cut: 'knot' },
  tik: { id: 'tik', body: 'human', name: 'Тик', x: 24, z: -258, k: 0.84, fur: '#c98a5e', belly: '#e0a880', dark: '#1d5f7a', hair: '#ffb12e', suit: '#23a6b8', suit2: '#fff1d6', iris: '#3f8f9a', cut: 'spike' },
  ray: { id: 'ray', body: 'human', name: 'Рэй', x: -15, z: -238, fur: '#e8bd9a', belly: '#f4d0b2', dark: '#1a2036', hair: '#2b3a6b', suit: '#2c3f8f', suit2: '#8fe6ff', iris: '#3f7fd0', cut: 'braid' },
};
const TALK = {
  oma0: ['Проснулся. Значит, и тебе он снился: вал до неба, а за ним остров, которого нет на картах.', 'Это Первый остров. Он ушёл под воду, когда люди перестали звать волны и начали за ними гоняться.', 'Поднять его может только Девятый вал. А он приходит к тому, кого море знает по имени.', 'Пусть море тебя узнает. На рифе перед пляжем лежит жемчужина. Нырни за ней.'],
  oma1: ['Риф прямо перед пляжем. Свет под водой не спутаешь ни с чем.'],
  oma2: ['Волну не ловят. Выйди на глубину, держи курс и слушай, как дрожит вода.', 'Где дрожь чаще, туда и плыви. Море само поднимется там, куда ты смотришь.'],
  oma5: ['Днём море говорит, ночью поёт. Поймай волну, когда вода светится.', 'Ложись у огня. Я разбужу, как взойдёт луна.'],
  oma6: ['Ты видел? Море запомнило тебя: дар, голос и упрямство.', 'Следующий сон ведёт к Спящему, туда, где гора дышит. Но это уже другая глава.'],
  oma7: ['Море никуда не денется. Плыви, куда смотришь.'],
  tik0: ['Стой! На волне я развесил пять колец. Собери хотя бы четыре.', 'Позови волну и целься в кольца: они висят то внизу, то у самого гребня.'],
  tik1: ['Кольца на месте. Зови волну ещё раз, если хочешь.'],
  ray0: ['Меня зовут Рэй. Во мне сидит гроза, поэтому я быстрее всех и поэтому же тону как камень.', 'Одна волна, полкилометра. Кто первый в большое кольцо, тот и прав.'],
  ray1: ['Ещё раз? Зови волну, я рядом.'],
};
// главы первой истории: цель, куда вести стрелку
export const STEPS = [
  { goal: 'Поговори с Омой на берегу', to: 'oma' }, { goal: 'Найди жемчужину на рифе и нырни за ней', to: 'pearl' }, { goal: 'Позови волну: плыви на глубину, держи курс, слушай круги. Потом пробел' }, { goal: 'Тик ждёт на пирсе', to: 'tik' }, { goal: 'Рэй ждёт на пляже: гонка один на один', to: 'ray' }, { goal: 'Поймай волну ночью, когда светится планктон', to: null }, { goal: 'Расскажи Оме, что видел', to: 'oma' }, { goal: '' },
];

export class World {
  constructor(g) {
    this.g = g; this.scn = g.scn; this.T = g.scn.T; this.W = g.scn.W; this.res = 0; this.ph = 0; this.vein = -1.2; this.on = false; this.dlg = null; this.arm = null; this.breath = 1; this.C = V3();
    this.npc = {}; for (const [k, d] of Object.entries(PEOPLE)) { const rig = makeRider(d), G = new THREE.Group(); G.add(rig.group); G.scale.setScalar(d.k || 1); this.W.add(G); this.npc[k] = { d, rig, G, X: d.x, Z: d.z, y: 0, a: -PI / 2, near: 0 }; }
    // соперник едет на той же физике, что и игрок
    const b = makeBoard(BOARDS.find((q) => q.id === 'bolt')).clone(); this.ray = new Racer(g, this.npc.ray, b);
    // жемчужины: свет внутри раковины
    const shell = (() => { const q = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.cos(a * 11) * Math.hypot(x, z); p.setXYZ(i, x * k, y * 0.45, z * k * 0.86); } q.computeVertexNormals(); return q; })();
    this.pearls = [{ id: 'elastic', c: '#ff8a3c', x: 0, z: 0 }, { id: 'thread', c: '#ff5fa2', x: 0, z: 0 }].map((P, i) => { const G = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e9d2c4', roughness: 0.35, side: THREE.DoubleSide }), lo = new THREE.Mesh(shell, m), up = new THREE.Mesh(shell, m), c = new THREE.Color(P.c), orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 40, 28), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(2.6), fog: false })); lo.rotation.x = PI; lo.scale.setScalar(0.62); up.scale.setScalar(0.62); up.position.set(0, 0.1, 0.42); up.rotation.x = -1.15; orb.position.y = 0.14; G.add(lo, up, orb); const s = this.spotFor(i ? [-980, -430, 90, 4.5, 7.5] : [14, -318, 34, 5.5, 8.5]); P.x = s[0]; P.z = s[1]; P.y = this.T.at(P.x, P.z) + 0.3; G.position.set(P.x, P.y, P.z); this.W.add(G); return { ...P, G, orb, v: c }; });
  }
  spotFor([x0, z0, R, d0, d1]) { for (let r = 0; r < R; r += 3) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, d = -this.T.at(x, z); if (d > d0 && d < d1 && this.T.slope(x, z) < 0.35) return [x, z]; } return [x0, z0]; }
  get st() { return this.g.ws; }
  kitOf(def) { return this.st && this.st.gift[def.id] || def.kit || null; }
  pearl() { return this.pearls[0]; }

  // ---------- вход и выход ----------
  enter() {
    const g = this.g, r = g.r; this.on = true; this.res = 0; this.dlg = null; this.arm = null; this.wv = null; this.breath = 1; this.lastIsle = null; this.fadeK = 0; this.ray.stop(); this.ray.stay = false; this.scn.nature.turtle.call = null;
    r.state = 'foot'; r.x = lx(0.4, -240); r.z = lz(0.4, -240); r.a = -PI / 2; r.fx = r.fz = 0; r.vy = 0; r.skim = 0; r.y = this.floor(0.4, -240, 9); r.ground = true; r.pos.set(r.x, r.y, r.z); g.cy = -PI / 2; g.cp = 0.12; g.ty = NaN; this.pick(); this.goal(); g.kit.set(this.kitOf(g.riderDef));
  }
  leave() { this.on = false; this.dlg = null; this.g.ui.talk(null); this.g.ui.goal(''); this.ray.stop(); this.scn.U.uCall.value.w = 0; this.scn.nature.turtle.call = null; }
  goal() { const s = STEPS[this.st.step]; this.g.ui.goal(this.arm === 'rings' ? 'Позови волну и собери 4 кольца из 5' : this.arm === 'race' ? 'Позови волну: Рэй едет с тобой' : s.goal); }
  advance(n) { if (n <= this.st.step) return; this.st.step = n; this.g.keep(); this.goal(); this.g.audio.ring(); }
  toName() { return { oma: 'Ома', tik: 'Тик', ray: 'Рэй', pearl: 'Жемчужина' }[STEPS[this.st.step].to] || ''; }
  target() { const s = STEPS[this.st.step]; if (this.arm || !s.to) return null; if (s.to === 'pearl') { const p = this.pearl(); return this.C.set(p.x, p.y + 0.8, p.z); } const n = this.npc[s.to]; return this.C.set(n.X, n.y + 2.1, n.Z); }

  // ---------- земля под ногами ----------
  floor(X, Z, y) { let h = this.T.at(X, Z); if (X > 23 && X < 25 && Z > -262.4 && Z < -237.4 && y > 0.7) h = Math.max(h, 1.42); for (const u of this.scn.nature.huts) if (y > u.y - 1.0 && Math.hypot(X - u.x, Z - u.z) < 2.45) h = Math.max(h, u.y + 0.09); return h; }
  foot(dt, inp) {
    const g = this.g, r = g.r, K = g.kit, f = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), s = -inp.steer, look = g.cy; let dx = Math.cos(look) * f - Math.sin(look) * s, dz = Math.sin(look) * f + Math.cos(look) * s; if (inp.dir) [dx, dz] = inp.dir; const L = Math.hypot(dx, dz), go = L > 0.2; if (L > 1) { dx /= L; dz /= L; }
    const X = wx(r.x, r.z), Z = wz(r.x, r.z), gy = this.floor(X, Z, r.y), wade = clamp(-gy / 0.7, 0, 1); r.run = go && inp.flow; const top = (go ? (r.run ? 8.6 : 4.8) : 0) * (1 - 0.5 * wade), acc = r.ground ? 9 : 2.2;
    if (r.ground || go) { r.fx = damp(r.fx, dx * top, acc, dt); r.fz = damp(r.fz, dz * top, acc, dt); } if (go) r.a += clamp(ang(Math.atan2(dz, dx) - r.a), -11 * dt, 11 * dt);
    // ЛКМ: у воды бросить доску и скользить, на песке рывок своим телом. ПКМ: пустить камешек
    this.wet = gy < 0.5 && gy > -0.5 ? 1 : 0; const cx = Math.cos(look), cz = Math.sin(look), id = K.id, hot = K.p1 && K.rec <= 0; if (hot && r.skim > 0) { r.skim = 0; r.vy = 6.5; r.ground = false; g.audio.jump(0.4); K.rec = 0.4; K.act('air', 0.3); }
    else if (hot && this.wet) { K.rec = 0.5; r.skim = 6; r.sv = Math.max(r.sp, 4) + 5.5; r.a = go ? Math.atan2(dz, dx) : look; r.vy = 2.6; r.ground = false; g.audio.whoosh(); g.audio.splash(0.35); g.kick = 0.7; g.burst(r.pos, 24, 0.2, 4); }
    else if (hot) { K.rec = 0.9; g.kick = 0.6; if (id === 'elastic') { K.arm = { pt: V3(r.x + cx * 17, Math.max(this.floor(wx(r.x + cx * 17, r.z + cz * 17), wz(r.x + cx * 17, r.z + cz * 17), 99), 0) + 0.4, r.z + cz * 17), t: 0, T: 0.6 }; r.vy = 8.5; r.fx = cx * 15; r.fz = cz * 15; } else if (id === 'thread') { r.vy = 11.5; r.fx = cx * 8; r.fz = cz * 8; } else { const s = id === 'mantis' ? 17 : 12; r.fx = cx * s; r.fz = cz * s; r.vy = id === 'ice' ? 0 : 4; r.a = look; } if (id === 'mantis') K.act('mantis', 0.35); r.ground = false; g.audio.whoosh(); }
    if (r.skim > 0) return this.skimming(dt, inp);
    if (K.v2.id === 'stone' && r.ground) { if (inp.a2 && !K.st) { K.sc = Math.min(1, (K.sc || 0) + dt * 1.1); K.act('windup', 0.12); } else if (K.up2 && K.sc > 0.05) { r.a = look; K.toss(K.sc); K.sc = 0; } else K.sc = 0; } else K.sc = 0;
    const glide = id === 'thread' && inp.a2 && !r.ground; if (glide) { r.vy = Math.max(r.vy, -1.8); r.fx = damp(r.fx, Math.cos(look) * 9, 1.5, dt); r.fz = damp(r.fz, Math.sin(look) * 9, 1.5, dt); }
    const press = inp.jump && !r.jh; r.jh = !!inp.jump; if (press && r.ground) { r.vy = K.id === 'elastic' ? 10.5 : K.id === 'mantis' ? 9 : 7.4; r.ground = false; g.audio.jump(0.3); }
    // шаг с упором в крутой склон: скользим вдоль него
    const step = (vx, vz) => { const nx = r.x + vx * dt, nz = r.z + vz * dt, h = this.floor(wx(nx, nz), wz(nx, nz), r.y + 0.6), d = Math.hypot(vx, vz) * dt; if (h - r.y > 1.15 * d + (r.ground ? 0.34 : 0.05)) return false; r.x = nx; r.z = nz; return true; }; if (!step(r.fx, r.fz)) { if (!step(r.fx, 0)) { if (step(0, r.fz)) r.fx = 0; else r.fx = r.fz = 0; } else r.fz = 0; }
    const X1 = wx(r.x, r.z), Z1 = wz(r.x, r.z), h = this.floor(X1, Z1, r.y + 0.35); r.vy -= 21 * dt; r.y += r.vy * dt; if (r.y <= h || (r.ground && r.y - h < 0.45)) { if (!r.ground && r.vy < -5) { g.audio.noise(420, 120, 0.16, 0.25, 'lowpass'); g.rig.hit(Math.min(7, -r.vy * 0.4)); if (K.id === 'elastic' && inp.jump && r.vy < -6) { r.vy = Math.min(17, -r.vy * 1.12); r.y = h; r.pos.set(r.x, r.y, r.z); g.audio.tone(150, 0.25, 0.2, 'triangle', 0, 420); return; } } r.y = h; r.vy = 0; r.ground = true; } else r.ground = false;
    r.step = (r.step || 0) + Math.hypot(r.fx, r.fz) * dt; r.sp = Math.hypot(r.fx, r.fz); r.V = r.sp; r.pos.set(r.x, r.y, r.z); r.nrm = UP; if (r.ground && r.step - (r.lstep || 0) > 1.25 && r.sp > 1) { r.lstep = r.step; g.audio.noise(h < 0.1 ? 1100 : 700, h < 0.1 ? 300 : 220, 0.10, h < 0.1 ? 0.10 : 0.045, h < 0.1 ? 'lowpass' : 'bandpass'); if (h < 0.05) { this.scn.ripple.splat(X1, Z1, 0.5, 0.22, 0.6); for (let i = 0; i < 6; i++) this.scn.spray(r.x, 0.1, r.z, r.fx * 0.5 + Math.random() * 2 - 1, 1 + Math.random() * 2, r.fz * 0.5 + Math.random() * 2 - 1, 0.07, 0.5); } }
    const w = amb(r.x, r.z); if (h < -0.62 && r.y < w - 0.3) this.toBoard(1);
  }
  // доска на тонкой плёнке воды: мокрый песок почти не тормозит, сухой останавливает
  skimming(dt, inp) {
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), gy = this.floor(X, Z, r.y), sea0 = amb(r.x, r.z), y = Math.max(gy, Math.min(sea0, gy + 0.9)), wet = gy < 0.55; r.skim -= dt * 0.2; { const at = (o) => this.floor(wx(r.x + Math.cos(r.a + o) * 3.5, r.z + Math.sin(r.a + o) * 3.5), wz(r.x + Math.cos(r.a + o) * 3.5, r.z + Math.sin(r.a + o) * 3.5), 9), err = clamp((at(0) - 0.12) * 1.6, -1, 1), sl = at(0.6) - at(-0.6); if (Math.abs(sl) > 0.02) r.a -= Math.sign(sl) * err * 2.4 * dt * (1 - 0.6 * Math.abs(inp.steer)); /* доска сама держится мокрой полосы */ } r.a += inp.steer * -1.9 * dt * (r.ground ? 1 : 0.4); r.edge = damp(r.edge || 0, inp.steer, 8, dt); r.sv = Math.max(0, r.sv - dt * (r.ground ? (wet ? 1.1 + (gy < -0.3 ? 1.4 : 0) : 7) : 0.2)); r.sp = r.sv; r.V = r.sv;
    const nx = r.x + Math.cos(r.a) * r.sv * dt, nz = r.z + Math.sin(r.a) * r.sv * dt, h = this.floor(wx(nx, nz), wz(nx, nz), r.y + 0.4); if (h - gy > 0.9 * r.sv * dt + 0.05) r.sv *= 0.5; else { r.x = nx; r.z = nz; } if (inp.jump && !r.jh && r.ground) { r.vy = 5.6; r.ground = false; g.audio.jump(0.4); g.kick = 0.4; this.sp0 = 0; } r.jh = !!inp.jump;
    r.vy -= 17 * dt; r.y += r.vy * dt; if (!r.ground) this.sp0 = (this.sp0 || 0) + (inp.a2 ? 9 : 0) * dt; if (r.y <= y) { if (!r.ground && r.vy < -3) { g.rig.hit(3); g.audio.splash(0.3); g.burst(r.pos, 18, 0.2, 3); if (this.sp0 > 4.5) { g.reward(1); g.ui.toast('Оборот на скиме'); } this.sp0 = 0; } r.y = y; r.vy = 0; r.ground = true; } r.pos.set(r.x, r.y, r.z); r.nrm = UP;
    if (r.ground && wet && r.sv > 1) { this.scn.ripple.splat(X, Z, 0.7, -0.2, 0.9); const s = r.edge < 0 ? 1 : -1; for (let i = 0; i < 1 + r.sv * 0.35; i++) this.scn.spray(r.x - Math.cos(r.a) * 0.5 * Math.random(), r.y + 0.05, r.z - Math.sin(r.a) * 0.5 * Math.random(), Math.cos(r.a) * r.sv * 0.3 - Math.sin(r.a) * s * (1 + 3 * Math.abs(r.edge)) * Math.random(), 0.8 + Math.random() * 1.8, Math.sin(r.a) * r.sv * 0.3 + Math.cos(r.a) * s * (1 + 3 * Math.abs(r.edge)) * Math.random(), 0.12, 0.45); if ((this.sn = (this.sn || 0) - dt) < 0) { this.sn = 0.16; g.audio.noise(2600, 1500, 0.2, 0.05 + r.sv * 0.006, 'bandpass'); } }
    if (r.sv < 1.6 || r.skim <= 0) { r.skim = 0; r.fx = Math.cos(r.a) * r.sv; r.fz = Math.sin(r.a) * r.sv; r.ground = true; } if (gy < -0.75 && r.ground && r.sv < 5) { r.skim = 0; this.toBoard(1); }
  }
  toBoard(soft) { const g = this.g, r = g.r, old = r.pos.clone(); r.state = 'sea'; r.idle = 0; r.sp = soft ? 3 : 1; r.dive = r.arm = 0; r.jh = true; r.inv = 1; r.stam = 1; r.pos.set(r.x, seaY(r.x, r.z), r.z); g.glide(old, 0.6, 0.5); g.audio.splash(0.25); g.kit.arm = null; this.breath = 1; this.quiet = 3; }
  toFoot() { const g = this.g, r = g.r, old = r.pos.clone(); r.state = 'foot'; r.y = this.floor(wx(r.x, r.z), wz(r.x, r.z), 9); r.fx = Math.cos(r.a) * r.sp; r.fz = Math.sin(r.a) * r.sp; r.vy = 0; r.ground = true; r.jh = true; r.pos.set(r.x, r.y, r.z); g.glide(old, 0.45, 0.35); this.res = 0; }

  // ---------- под водой по своей воле ----------
  toX(p) { return wx(p.x, p.z); }
  toZ(p) { return wz(p.x, p.z); }
  get BUB() { return BUB; }
  goDive() { const g = this.g, r = g.r; r.state = 'dive'; r.bx = r.x; r.bz = r.z; r.y = seaY(r.x, r.z) - 0.4; r.vel.set(Math.cos(r.a) * 2, -3.2, Math.sin(r.a) * 2); r.idle = 0; r.br = 0; this.jet = 0; this.riding = null; g.audio.splash(0.35); g.burst(r.pos, 16, 0.2, 3); g.cp = Math.max(g.cp, 0.25); this.under = 0; if (!g.kit.swim && !this.told) { this.told = true; g.ui.toast('Дар тянет ко дну. Иди по песку, ЛКМ вернёт к доске. Держи ПКМ у дна и отпусти: выпрыгнешь'); } }
  dive(dt, inp) {
    const g = this.g, r = g.r, K = g.kit, f = (inp.up ? 1 : 0) - (inp.down ? 1 : 0), s = -inp.steer, cy = g.cy, pit = -g.cp * 0.9 + 0.12, top = seaY(r.x, r.z), X = wx(r.x, r.z), Z = wz(r.x, r.z), bed = this.T.at(X, Z) + 0.02; this.under += dt; const v = r.vel;
    if (r.rise > 0) { r.rise -= dt; const k = 1 - Math.exp(-6 * dt); r.x += (r.bx - r.x) * k; r.z += (r.bz - r.z) * k; r.y += (top - r.y) * k; r.pos.set(r.x, r.y, r.z); if (r.rise <= 0 || top - r.y < 0.5) { r.rise = 0; this.up(); } return; }
    if (K.swim) { const sp = inp.flow ? 6.6 : 4.4, cp = Math.cos(pit); T1.set(Math.cos(cy) * cp * f - Math.sin(cy) * s, Math.sin(pit) * f, Math.sin(cy) * cp * f + Math.cos(cy) * s); if (T1.lengthSq() > 1) T1.normalize(); T1.multiplyScalar(sp); if (inp.jump) T1.y += 3.6; if (inp.g3 && this.under > 0.5) T1.y -= 3; v.lerp(T1, 1 - Math.exp(-2.6 * dt)); }
    else { const sp = inp.flow ? 4.6 : 3.1; T1.set((Math.cos(cy) * f - Math.sin(cy) * s) * sp, 0, (Math.sin(cy) * f + Math.cos(cy) * s) * sp); v.x = damp(v.x, T1.x, 3, dt); v.z = damp(v.z, T1.z, 3, dt); v.y = damp(v.y, -3.4, 1.6, dt); if (inp.jump && !r.jh && r.y - bed < 0.15) v.y = 5.2; r.jh = inp.jump; }
    const nx = r.x + v.x * dt, nz = r.z + v.z * dt, nb = this.T.at(wx(nx, nz), wz(nx, nz)); if (nb < -0.9 && nb - r.y < 1.2) { r.x = nx; r.z = nz; } else { v.x *= 0.2; v.z *= 0.2; } r.y += v.y * dt; const fl = Math.max(bed, nb) + (K.swim ? 0.45 : 0.02); if (r.y < fl) { r.y = fl; v.y = Math.max(v.y, 0); } r.walk = !K.swim && r.y - fl < 0.12;
    const hs = Math.hypot(v.x, v.z); if (hs > 0.4) r.a += clamp(ang(Math.atan2(v.z, v.x) - r.a), -5 * dt, 5 * dt); r.tilt = damp(r.tilt || 0, K.swim ? Math.atan2(v.y, Math.max(hs, 0.8)) : 0, 4, dt); r.stroke += dt * (1.5 + v.length() * 1.1); r.step = (r.step || 0) + hs * dt; r.sp = hs; r.pos.set(r.x, r.y, r.z); r.nrm = UP;
    const D = Math.hypot(r.x - r.bx, r.z - r.bz); if (D > 14) { r.bx += (r.x - r.bx) * (1 - 14 / D); r.bz += (r.z - r.bz) * (1 - 14 / D); } // доска плывёт следом на лише
    { const N = this.scn.nature, tu = N.turtle, near = (o) => o && o.p && Math.hypot(o.p.x - X, o.p.z - Z) < 4.2 && Math.abs(o.p.y - r.y) < 3; this.grabbable = !this.saved && near(tu) && !tu.call ? tu : near(N.manta) ? N.manta : null; if (!this.grabbable) this.grabbable = g.deep.near(X, Z, r.y);
      if (K.p1 && K.rec <= 0) { if (K.swim) { K.rec = 0.55; const cp = Math.cos(pit); v.set(Math.cos(cy) * cp, Math.sin(pit), Math.sin(cy) * cp).multiplyScalar(9.5); g.kick = 0.6; this.breath -= 0.02; g.audio.noise(300, 900, 0.3, 0.25, 'lowpass'); for (let i = 0; i < 26; i++) this.scn.spray(r.x + Math.random() * 0.4 - 0.2, r.y + 0.3, r.z + Math.random() * 0.4 - 0.2, -v.x * 0.2 + Math.random() - 0.5, 0.5 + Math.random(), -v.z * 0.2 + Math.random() - 0.5, 0.02 + Math.random() * 0.03, 1.5, BUB, 0.55, -1.5); } else { this.pullBoard(); K.arm = { to: 'board', t: 0, T: 0.6 }; } }
      if (inp.a2 && this.riding == null && this.grabbable && K.p2) { this.riding = this.grabbable; g.audio.tone(420, 0.2, 0.12, 'sine', 0, 620); g.ui.toast(this.riding.steer ? 'Держись! Разгонись и задери нос: гиппокамп выпрыгнет из воды' : 'Держись крепче'); }
      if (this.riding) { const o = this.riding; if (!inp.a2) { this.riding = null; r.br = 0; o.ride = null; v.set(Math.cos(cy) * 6, 2, Math.sin(cy) * 6); } else { o.ride = o === tu || o.steer ? { yaw: cy + fr.a, pit: Math.sin(pit) } : 1; const LX = lx(o.p.x, o.p.z), LZ = lz(o.p.x, o.p.z), k = 1 - Math.exp((o.steer ? -26 : -7) * dt); if (o.steer) { const ca = Math.cos(o.a), sa = Math.sin(o.a); r.a = Math.atan2(lz(ca, sa) - lz(0, 0), lx(ca, sa) - lx(0, 0)); r.tilt = o.pit; r.walk = false; } r.x += (LX - r.x) * k; r.z += (LZ - r.z) * k; r.y += (o.p.y + (o.steer ? 0.34 : 0.5) - r.y) * k; v.multiplyScalar(0.9); this.breath = Math.min(1, this.breath + dt * 0.02); r.br = 0; } }
      else if (inp.a2) { r.br = Math.min(1, (r.br || 0) + dt * 0.9); v.multiplyScalar(Math.exp(-2.2 * dt)); v.y -= dt * 2.2; K.act('tuckP', 0.1); }
      else if (r.br > 0.12) { const q = r.br; r.br = 0; if (K.swim || r.y - fl < 0.3) { this.jet = 0.9; v.set(Math.cos(cy) * 3.5, 9 + 8 * q, Math.sin(cy) * 3.5); this.jq = q; g.kick = 0.9; g.audio.noise(260, 1400, 0.6, 0.35, 'lowpass'); g.audio.whoosh(); } else r.br = 0; }
      if (this.jet > 0) { this.jet -= dt; v.y = Math.max(v.y, 7 + 6 * this.jq); for (let i = 0; i < 3; i++) this.scn.spray(r.x + Math.random() * 0.5 - 0.25, r.y - 0.2, r.z + Math.random() * 0.5 - 0.25, Math.random() - 0.5, -1, Math.random() - 0.5, 0.03, 1.2, BUB, 0.6, -1.5); if (r.y > top - 0.45) { this.jet = 0; return this.breach(this.jq); } } }
    if (Math.random() < dt * 5) for (let i = 0; i < 4; i++) this.scn.spray(r.x + Math.random() * 0.2, r.y + 0.6, r.z, 0, 0.9 + Math.random() * 0.8, 0, 0.02 + Math.random() * 0.025, 1.6, BUB, 0.55, -1.5);
    const wet = top - r.y > 0.55; this.breath = wet ? this.breath - dt / (K.id === 'mantis' ? 60 : 32) * (inp.flow ? 1.5 : 1) : Math.min(1, this.breath + dt * 0.7); if (this.breath < 0.22 && this.breath > 0 && (this.beat = (this.beat || 0) + dt) > 0.8) { this.beat = 0; g.audio.tone(62, 0.22, 0.35, 'sine', 0, 48); }
    if (this.breath <= 0) { this.breath = 0.001; this.rescue('Воздух кончился'); return; }
    if (!wet && !this.riding && this.under > 0.8 && (K.swim ? r.y > top - 0.3 && (v.y > 0.3 || inp.jump) : true)) this.up();
  }
  up() { const g = this.g, r = g.r; r.x = r.bx; r.z = r.bz; this.toBoard(); g.audio.gasp(); g.burst(r.pos, 24, 0.22, 4); if (-this.T.at(wx(r.x, r.z), wz(r.x, r.z)) < 0.6) this.toFoot(); }
  // свечка: вылетаешь из воды и падаешь прямо на доску
  breach(q) { const g = this.g, r = g.r; r.bx = r.x; r.bz = r.z; const old = r.pos.clone(); old.y = seaY(r.x, r.z); this.toBoard(); g.glide(old, 0.95 + 0.35 * q, 2.2 + 3.4 * q); r.leap = 0.9 + 0.35 * q; r.inv = 2; g.audio.splash(0.8); g.audio.gasp(); g.burst(old, 90, 0.35, 8); g.shake = 0.5; g.trick(q > 0.8 ? 'Свечка с самого дна' : 'Свечка', 200 + 400 * q, { quiet: true }); this.riding = null; if (q > 0.8) g.reward(1); }
  pullBoard() { const r = this.g.r; if (r.state !== 'dive' || r.rise > 0) return; r.rise = 1.4; this.g.audio.whoosh(); }
  // черепаха подплывает и выносит к доске
  rescue(why) { const g = this.g, r = g.r, tu = this.scn.nature.turtle; tu.p.set(wx(r.x, r.z) + 6, r.y - 1, wz(r.x, r.z) + 3); tu.call = V3(wx(r.x, r.z), r.y, wz(r.x, r.z)); g.ui.toast(why + '. Черепаха выносит наверх'); this.saved = 1.7; g.audio.wipe(); }

  // ---------- зов волны ----------
  lane(X, Z, th, max = 700) { let d = 0, low = 99; for (d = 40; d <= max; d += 20) { const h = -this.T.at(X + Math.cos(th) * d, Z + Math.sin(th) * d); if (h < 2.6) break; if (d < 380) low = Math.min(low, h); } return { d: d - 20, low }; }
  pick() { const r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), L = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = this.lane(X, Z, a); L.push([a, q.d * (0.8 + 0.4 * Math.random()), q.d]); } const need = this.arm === 'race' ? 580 : this.arm === 'rings' ? 480 : 240, ok = L.filter((q) => q[2] >= need), S = ok.length ? ok : L; S.sort((a, b) => b[1] - a[1]); this.vein = S[Math.floor(Math.random() * Math.min(4, S.length))][0]; this.px = X; this.pz = Z; }
  sense(dt, inp) {
    const g = this.g, r = g.r, U = this.scn.U, X = wx(r.x, r.z), Z = wz(r.x, r.z), dep = -this.T.at(X, Z), course = r.a + fr.a, idle = sea.waves.length === 0; let al = 0.5 + 0.5 * Math.cos(course - this.vein); if (Math.hypot(X - this.px, Z - this.pz) > 220) this.pick(); this.vein += Math.sin(g.t * 0.13) * 0.02 * dt; this.align = al;
    const da = Math.abs(ang(r.a - (this.la ?? r.a))) / Math.max(dt, 1e-3); this.la = r.a; this.steady = damp(this.steady || 0, r.sp > 1.6 && da < 0.5 ? 1 : 0, 2.5, dt);
    if (idle) { const deep = clamp((dep - 2.5) / 3, 0, 1), L = r.listen || 0, lk = 0.5 + 0.5 * Math.cos(g.cy + fr.a - this.vein); if (L > 0.5) this.align = al = lk; this.res = clamp(this.res + dt * (L > 0.5 ? (0.02 + 0.26 * lk * lk * lk) * deep : this.steady > 0.3 ? (0.045 + 0.115 * al * al * al) * this.steady * deep : -0.02), 0, 1); } else this.res = damp(this.res, 0, 3, dt);
    const was = Math.floor(this.ph); this.ph += dt * (0.45 + 2.0 * this.res); const beat = idle && dep > 2.5; if (beat && Math.floor(this.ph) !== was) { const k = 0.25 + 0.75 * this.res; g.audio.tone(46 + 44 * this.res * al, 0.55, 0.10 + 0.34 * k * al, 'sine', 0, 40); g.rumble(0.15 + 0.6 * this.res * al); g.shake = Math.max(g.shake, this.res * al * 0.28); this.scn.ripple.splat(X, Z, 1.2, -0.10 - 0.16 * this.res, 0.5 * this.res); }
    U.uCall.value.set(X, Z, this.ph, damp(U.uCall.value.w, beat ? 0.30 + 0.70 * this.res : 0, 2.5, dt)); U.uCallD.value.set(Math.cos(this.vein), Math.sin(this.vein));
    if (inp.jump && !r.jh && idle) { r.jh = true; if (this.res < 0.25) { g.ui.toast(dep < 3 ? 'Здесь мелко. Волне нужна глубина' : r.sp > 1.5 ? 'Рано. Держи курс и слушай' : 'Плыви: море слышит того, кто движется'); g.audio.tone(70, 0.3, 0.2, 'sine', 0, 45); } else this.call(course); }
  }
  call(course) {
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), race = this.arm === 'race', rings = this.arm === 'rings', L = this.lane(X, Z, course), need = race ? 560 : rings ? 460 : 220; if (L.d < need) { g.ui.toast(race || rings ? `Нужно ${need} м чистой воды. Разверни курс от берега` : 'Впереди берег. Разверни курс к открытой воде'); return; }
    const E = this.scn.env, k = Math.pow(this.res, 1.25), H = clamp(race ? 13 : rings ? 12 : (6 + 16 * k) * (1 + 0.15 * E.night + 0.5 * E.cur.rain), 5, Math.max(6, (L.low - 2.2) / 0.3)) * (this.st.step < 3 ? 0.75 : 1), speed = 19 * Math.sqrt(H / 15) * 1.04;
    this.rebase(course - HEAD, 6, 24); const c = speed * 0.68, D = 62 + 2 * H, w = makeWave({ H, speed, hol: 0.97, tl: 14 + H * 1.7, T: sea.t + D / c, xp: -4, rnd: Math.random }); w.gz = D + 8; w.fade = 60; w.world = true;
    if (race || rings) { w.L = speed * 48; w.Zend = c * 52; } if (rings) { w.gate = 0; w.pts = []; for (let i = 0; i < 5; i++) w.pts.push(['gate', 150 + i * 78, vOf([0.35, 0.78, 0.45, 0.85, 0.55][i]), { n: i }]); w.got = 0; } else if (race) { w.pts = [['gate', 540, vOf(0.55), { fin: true }]]; w.fin = 540; } else g.sections(w);
    stepWave(w, 0); sea.waves.push(w); this.wv = w; this.res = 0; this.swing = 1.6; g.audio.horn(); g.audio.thunder(); g.rumble(1); g.shake = 0.9; g.ui.announce(race ? 'ГОНКА' : rings ? 'ПЯТЬ КОЛЕЦ' : `МОРЕ ОТВЕТИЛО, ${Math.round(H)} М`, 'flow'); if (race) this.ray.start(w);
  }
  // мир поворачивается вокруг серфера так, чтобы его курс совпал с ходом волны. На экране не меняется ничего
  rebase(a, x1, z1) {
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), x0 = r.x, z0 = r.z, d = fr.a - a, c = Math.cos(a), s = Math.sin(a), rot = (v) => { const x = v.x - x0, z = v.z - z0, C = Math.cos(d), S = Math.sin(d); v.x = C * x - S * z + x1; v.z = S * x + C * z + z1; }, dir = (v) => { const x = v.x, z = v.z, C = Math.cos(d), S = Math.sin(d); v.x = C * x - S * z; v.z = S * x + C * z; };
    this.scn.setFrame(a, X - (c * x1 - s * z1), Z - (s * x1 + c * z1)); this.scn.turn(d, x0, z0, x1, z1); r.x = x1; r.z = z1; rot(r.pos); dir(r.off); dir(r.vel); r.a = ang(r.a + d); r.q.premultiply(Q.setFromAxisAngle(UP, -d)); g.cy = ang(g.cy + d); if (isFinite(g.lyw)) g.lyw += d; rot(g.cam.position); dir(g.camUp); this.la = r.a;
  }

  // ---------- разговоры и дела ----------
  talk(who, lines, done) { if (this.g.soul) lines = this.g.soul.greet(who, lines); this.dlg = { who, lines, i: 0, done, hold: true }; this.g.ui.talk(who, lines[0], lines.length > 1); this.voice(who, lines[0]); }
  voice(who, t) { this.g.audio.babble({ Ома: 'oma', Тик: 'tik', Рэй: 'ray' }[who] || 'oma', t); }
  choose(who, text, opts) { this.dlg = { who, opts, hold: true }; this.g.ui.talk(who, text, false, opts.map((o) => o[0])); }
  pre(dt, inp) {
    if (this.saved > 0) { this.saved -= dt; const g = this.g, r = g.r, top = seaY(r.x, r.z); r.y = Math.min(top, damp(r.y, top + 0.3, 1.6, dt)); r.pos.set(r.x, r.y, r.z); this.scn.nature.turtle.call.set(wx(r.x, r.z), r.y - 0.7, wz(r.x, r.z)); if (this.saved <= 0) { this.scn.nature.turtle.call = null; this.breath = 1; r.bx = r.x; r.bz = r.z; this.up(); } return { steer: 0 }; }
    this.rawE = inp.exit; const d = this.dlg; if (!d) return inp; const e = inp.exit || inp.jump || inp.a1, q = inp.look || inp.a2; if (d.hold) { if (!e && !q) d.hold = false; return { steer: 0 }; }
    if (d.opts) { const i = e ? 0 : q ? 1 : -1; if (i >= 0) { this.dlg = null; this.g.ui.talk(null); d.opts[i][1](); this.eh = true; } } else if (e) { d.i++; d.hold = true; if (d.i >= d.lines.length) { this.dlg = null; this.g.ui.talk(null); this.eh = true; if (d.done) d.done(); } else { this.g.ui.talk(d.who, d.lines[d.i], d.i < d.lines.length - 1); this.voice(d.who, d.lines[d.i]); } } this.g.r.jh = true; return { steer: 0 };
  }
  near() { // что можно сделать рядом
    const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), s = this.st, id = g.riderDef.id; if (r.state === 'dive') { const wk = g.life.wreck; if (wk && !s.wreck && Math.hypot(wk.x - X, wk.z - Z) < 2.6 && Math.abs(wk.y - r.y) < 2.8) return ['Открыть сундук', () => { s.wreck = true; g.keep(); g.life.openWreck(); g.reward(50); g.audio.flow(); g.ui.announce('СУНДУК СЕВЕРНОГО ШТОРМА', 'flow'); g.ui.toast('На крышке вырезано: «Вал пришёл оттуда, где нет ветра»'); for (let i = 0; i < 90; i++) { const a = Math.random() * TAU, q = 0.5 + Math.random() * 2.5; this.scn.spray(lx(wk.x, wk.z), wk.y, lz(wk.x, wk.z), Math.cos(a) * q, 1 + Math.random() * 3, Math.sin(a) * q, 0.05, 2.2, V3(1.8, 1.25, 0.4), 1, 0, 0.3); } }]; for (const p of this.pearls) if (p.G.visible && Math.hypot(p.x - X, p.z - Z) < 2.6 && Math.abs(p.y - r.y) < 2.6) return ['Взять жемчужину', () => this.take(p)]; return null; }
    if (g.ride || r.state === 'under') return null; const st = s.step, want = STEPS[st].to, dst = (k) => { const n = this.npc[k]; return n.off ? 99 : Math.hypot(n.X - X, n.Z - Z) - (k === want ? 2 : 0); }, who = ['oma', 'tik', 'ray'].sort((a, b) => dst(a) - dst(b))[0], at = (k, R) => { const n = this.npc[k]; return k === who && !n.off && Math.hypot(n.X - X, n.Z - Z) < R; };
    if (at('oma', 3.4)) return ['Поговорить с Омой', () => { if (st === 0) this.talk('Ома', TALK.oma0, () => this.advance(1)); else if (st === 1) this.talk('Ома', TALK.oma1); else if (st === 2) this.talk('Ома', TALK.oma2); else if (st === 5) this.talk('Ома', TALK.oma5, () => this.sleep(21.6)); else if (st === 6) this.talk('Ома', TALK.oma6, () => { this.advance(7); g.ui.announce('КОНЕЦ ПЕРВОЙ ГЛАВЫ', 'flow'); setTimeout(() => g.ui.toast('Вторая глава ещё не сделана. Море открыто'), 2600); }); else if (st === 7) this.choose('Ома', TALK.oma7[0] + ' Подождать у огня до другого времени?', [[this.scn.env.night > 0.4 ? 'До рассвета' : 'До ночи', () => this.sleep(this.scn.env.night > 0.4 ? 6.4 : 21.6)], ['Нет', () => {}]]); else this.talk('Ома', TALK.oma7); }];
    if (at('tik', r.state === 'sea' ? 7 : 3.4)) return ['Поговорить с Тиком', () => this.talk('Тик', s.rings ? TALK.tik1 : TALK.tik0, () => { this.arm = 'rings'; this.pick(); this.goal(); })];
    if (at('ray', 3.4)) return ['Вызвать Рэя на гонку', () => this.talk('Рэй', s.race ? TALK.ray1 : TALK.ray0, () => { this.arm = 'race'; this.pick(); this.goal(); })];
    const S = this.scn.nature.stone; if (Math.hypot(S.x - X, S.z - Z) < 4 && s.gift[id]) return ['Вернуть дар морю', () => this.choose('Камень Зова', `Камень гудит. Отдать «${KITS[s.gift[id]].name}» обратно?`, [['Отдать и снова плавать', () => { delete s.gift[id]; g.keep(); g.kit.set(this.kitOf(g.riderDef)); g.ui.kit(g.kit); g.audio.flow(); g.ui.announce('ДАР ВЕРНУЛСЯ В МОРЕ', 'flow'); }], ['Оставить', () => {}]])];
    if (!this.arm && r.state === 'foot' && Math.hypot(X - 0.4, Z + 240) < 16) return ['Выйти в море: волны, звери, добыча', () => this.choose('Доска', 'Море открыто. Собирай жемчуг, усмиряй зверей и возвращайся, пока цел. Раз в несколько минут идёт Девятый вал.', [['Выйти в море', () => g.ui.sea()], ['Мой путь и поручения', () => g.ui.way()]])]; return null;
  }
  take(p) {
    const g = this.g, s = this.st, id = g.riderDef.id, K = KITS[p.id], own = this.kitOf(g.riderDef) === p.id, fin = () => { if (s.step === 1) this.advance(2); }; if (own) { g.ui.announce('ЖЕМЧУЖИНА УЗНАЛА ТЕБЯ', 'flow'); g.addFlow(1); g.audio.flow(); p.sleep = 40; fin(); return; }
    this.choose('Жемчужина', `${K.name}. ${K.txt[1].replace('ЛКМ: ', '')}. ${K.txt[2].replace('ПКМ: ', '')}. Плата одна: плавать ты больше не сможешь, вода потянет ко дну. Камень Зова вернёт всё назад.`, [['Принять дар', () => { s.gift[id] = p.id; g.keep(); g.kit.set(p.id); g.ui.kit(g.kit); g.audio.flow(); g.shake = 1; g.ui.announce(K.name.toUpperCase(), 'flow'); p.sleep = 40; for (let i = 0; i < 120; i++) { const a = Math.random() * TAU, q = 1 + Math.random() * 4; this.scn.spray(g.r.x, g.r.y + 0.6, g.r.z, Math.cos(a) * q, Math.random() * 4 - 1, Math.sin(a) * q, 0.05, 1.6, V3(p.v.r, p.v.g, p.v.b).multiplyScalar(1.6), 1, 0, 0.5); } fin(); }], ['Оставить морю', () => { g.ui.toast('Жемчужина осталась на месте. Море это запомнило'); fin(); }]]);
  }
  sleep(h) { this.nap = 1.2; this.napTo = h; }
  // вызывается, когда серфер сошёл с волны
  ended(w, age, score, fell) {
    this.pick(); if (!w || !w.world) return; w.Zend = Math.min(w.Zend, w.Z); w.fade = 50; const s = this.st, g = this.g; if (this.arm === 'rings') { const ok = w.got >= 4; g.ui.announce(ok ? `КОЛЬЦА: ${w.got} ИЗ 5` : `КОЛЬЦА: ${w.got} ИЗ 5, НАДО 4`, ok ? 'flow' : ''); if (ok) { s.rings = Math.max(s.rings, w.got); this.arm = null; g.reward(60); if (s.step === 3) this.advance(4); else this.goal(); g.keep(); } else this.goal(); }
    else if (this.arm === 'race') { if (!w.won) g.ui.announce('РЭЙ ВПЕРЕДИ. ЕЩЁ РАЗ?'); this.ray.stop(true); if (w.won) { this.arm = null; if (s.step === 4) this.advance(5); else this.goal(); } }
    else if (s.step === 2 && (age > 6 || score > 600)) { this.advance(3); setTimeout(() => g.ui.toast('Море запомнило твой голос'), 900); }
    else if (s.step === 5 && this.scn.env.night > 0.4 && (age > 7 || score > 900)) this.advance(6); void fell;
  }
  gate(it) { const g = this.g, w = it.w; if (it.fin) return this.finish(true); w.got++; g.trick(`Кольцо ${w.got} из 5`, 500 + w.got * 150); g.audio.ring(); }
  finish(me) { const w = this.wv, g = this.g; if (!w || w.over) return; w.over = true; w.won = me; g.ui.announce(me ? 'ТЫ ПЕРВЫЙ' : 'РЭЙ ПЕРВЫЙ', me ? 'flow' : ''); if (me) { this.st.race++; g.reward(80); g.audio.cheer(); g.keep(); } else g.audio.horn(); }

  step(dt, inp) {
    const g = this.g, r = g.r, E = this.scn.env, X = wx(r.x, r.z), Z = wz(r.x, r.z); g.far = false;
    if (this.nap > 0) { this.nap -= dt; g.ui.fade(this.nap > 0.6 ? (1.2 - this.nap) / 0.6 : this.nap / 0.6); if (this.nap < 0.6 && this.napTo != null) { E.setTime(this.napTo); E.set('clear', true); this.napTo = null; } if (this.nap <= 0) g.ui.fade(0); }
    if (this.swing > 0 && r.state === 'sea') { this.swing -= dt; const k = 1 - Math.exp(-3 * dt); g.cy = ang(g.cy + ang(-PI / 2 - 0.25 - g.cy) * k); g.cp += (0.10 - g.cp) * k; }
    if (r.state === 'sea') { this.sense(dt, inp); this.quiet = (this.quiet || 0) - dt; const dep = -this.T.at(X, Z); if (dep < 0.5 && r.offT > r.offD) this.toFoot(); else if (inp.g3 && !r.dh2 && !g.can && !sea.waves.length) { if (dep > 1.6) this.goDive(); else g.ui.toast('Здесь слишком мелко'); } } else { this.res = Math.max(0, this.res - dt); this.scn.U.uCall.value.w = damp(this.scn.U.uCall.value.w, 0, 4, dt); } r.dh2 = !!inp.g3;
    const n = this.dlg ? null : this.near(); this.hint = n ? n[0] : null; if (n && inp.exit && !this.eh) { this.eh = true; n[1](); } if (!this.rawE) this.eh = false;
    // край карты: течение мягко возвращает
    const D = Math.max(Math.abs(X), Math.abs(Z)); if (D > 1430 && r.state !== 'water' && r.state !== 'air') { const k = (D - 1430) * 0.02 * dt, dx = -Math.sign(X) * (Math.abs(X) > 1430 ? 1 : 0), dz = -Math.sign(Z) * (Math.abs(Z) > 1430 ? 1 : 0); r.x += (fr.c * dx + fr.s * dz) * k * 30; r.z += (-fr.s * dx + fr.c * dz) * k * 30; }
    { const q = this.T.isle(X, Z), id = q.d < 120 ? q.I.id : null; if (id && id !== this.lastIsle) { this.lastIsle = id; if (g.t > 4) { g.ui.announce(q.I.name.toUpperCase()); g.ui.toast(q.I.say); } if (!this.st.seen.includes(id)) { this.st.seen.push(id); g.keep(); } } else if (!id && q.d > 260) this.lastIsle = null; }
    for (const [k, p] of Object.entries(this.npc)) {
      if (p.off) continue; const R = this.plan(k, E), need = (STEPS[this.st.step].to === k && !g.soul?.gather && !(k === 'oma' && (E.night > 0.55 || E.cur.rain > 0.25))) || (this.dlg && this.dlg.who === p.d.name), dx = X - p.X, dz = Z - p.Z, d = Math.hypot(dx, dz); p.y = this.floor(p.X, p.Z, 9); p.G.visible = d < 260; const tx = need ? p.d.x : R[0], tz = need ? p.d.z : R[1], mx = tx - p.X, mz = tz - p.Z, md = Math.hypot(mx, mz);
      if (md > 60) { p.X = tx; p.Z = tz; } const talk = this.dlg && this.dlg.who === p.d.name, go = md > 0.35 && !talk && !(d < 2.6); p.sp = damp(p.sp || 0, go ? (k === 'tik' ? 2.6 : k === 'oma' ? 1.0 : 1.5) : 0, 6, dt); if (md > 0.05) { p.X += mx / md * Math.min(md, p.sp * dt); p.Z += mz / md * Math.min(md, p.sp * dt); } p.wk = (p.wk || 0) + p.sp * dt * (k === 'tik' ? 3.6 : 4.3); if (!p.G.visible) continue;
      const see = d < 14 && !go && !(R[4] && d > 6), want = go ? Math.atan2(mz, mx) : see ? Math.atan2(dz, dx) : need ? -PI / 2 : R[2]; p.a += clamp(ang(want - p.a), -2.8 * dt, 2.8 * dt); p.G.position.set(p.X, p.y - 0.03, p.Z); p.G.rotation.set(0, -p.a, 0); const walk = p.sp > 0.3, act = !walk && !see && R[3], hail = !walk && see && d > 5 && Math.sin(g.t * 0.9 + p.d.x) > 0.4; p.rig.update(dt, walk ? 'run' : talk ? ['talk1', 'talk2', 'stand', 'talk1'][(g.t / 1.3 | 0) % 4] : hail ? 'shaka' : act || 'stand', { deck: 0, wind: 0.2 + 0.8 * E.cur.rain, run: walk ? p.wk : null, gait: k === 'tik' ? 0.72 : 0.5, turn: walk ? 0 : Math.sin(g.t * 0.5 + p.d.x) * (see ? 0.05 : R[4] ? 0.12 : 0.4) }); if (talk && Math.random() < dt * 5) p.rig.hit(0.5);
      if (R[4] && !walk && d < 8 && !p.said && !this.dlg) { p.said = true; g.ui.toast(R[4]); } if (!R[4]) p.said = false;
    }
    for (const p of this.pearls) { p.sleep = (p.sleep || 0) - dt; p.G.visible = p.sleep <= 0; const q = 1 + 0.12 * Math.sin(g.t * 2.3); p.orb.scale.setScalar(q); p.orb.material.color.copy(p.v).multiplyScalar(2.2 + 1.2 * Math.sin(g.t * 2.3)); if (p.G.visible && Math.hypot(p.x - X, p.z - Z) < 60 && Math.random() < dt * 9) this.scn.spray(lx(p.x, p.z) + Math.random() * 0.6 - 0.3, p.y + 0.3, lz(p.x, p.z) + Math.random() * 0.6 - 0.3, 0, 1.2, 0, 0.03 + Math.random() * 0.03, 5, V3(p.v.r, p.v.g, p.v.b).multiplyScalar(1.8), 1, 0, 0); }
    this.ray.step(dt); if (inp.skip && !sea.waves.length) { E.tod = (E.tod + dt * 1.6) % 24; }
    if (r.state === 'under' && !g.kit.swim) { const tu = this.scn.nature.turtle; if (!tu.call) { tu.p.set(X + 7, r.pos.y - 1, Z + 4); tu.call = V3(); } tu.call.set(X, r.pos.y - 0.7, Z); } else if (this.saved <= 0 || !this.saved) this.scn.nature.turtle.call = null;
  }
  // карта: острова с настоящей высотой, ты, цель, жемчужины
  // чем заняты люди: [x, z, куда смотрит, поза, мысль вслух]. Зависит от часа и погоды
  plan(k, E) {
    const h = E.tod, storm = E.cur.rain > 0.25, night = E.night > 0.55, t = this.g.t; if (this.g.soul?.gather && !storm && !night) return this.g.soul.spot(k);
    if (k === 'oma') return storm ? [-4, -243, -PI / 2, 'watch', 'Ома смотрит на шторм и шевелит губами, будто считает волны'] : night ? [-1.75, -207, 0, 'perch'] : h > 17.6 ? [9, -241, -PI / 2, 'watch'] : [5.5, -224, -1.9, null];
    if (k === 'tik') { if (storm || night) return storm ? [16, -207, -1.2, 'stand'] : [0.9, -205.5, -2.1, 'perch']; const q = (t / 13 | 0) % 4, L = [[24, -258, -PI / 2, null], [34, -236, -2.0, 'dig'], [40, -234, 2.8, 'dig'], [24, -250, -PI / 2, 'shaka']]; return L[q]; }
    if (storm || night) return storm ? [-20, -207, -0.6, 'stand'] : [0.9, -208.5, 2.1, 'perch']; const q = (t / 19 | 0) % 3; return [[-15, -238, -PI / 2, 'mantis'], [-22, -236, -PI / 2, 'snake'], [-9, -239, -PI / 2, 'stand']][q];
  }
  // карта: рисованная лоция. Глубины ступенями с тушевой линией, берег заштрихован, путь пунктиром
  drawMap(cv) {
    const S = cv.width, x = cv.getContext('2d'), n = 1536, H = this.T.H, k = S / 3072, P = (X, Z) => [X * k + S / 2, Z * k + S / 2], seen = this.g.ws.seen || [], INK = '#10303f', PAPER = '#fff1d6';
    if (!this.mapI) {
      const im = x.createImageData(S, S), lv = new Int8Array(S * S), hs = new Float32Array(S * S), at = (i, j) => { const u = i / S * n, v = j / S * n, a = Math.min(n - 2, u | 0), b = Math.min(n - 2, v | 0), p = u - a, q = v - b, o = b * n + a; return (H[o] * (1 - p) + H[o + 1] * p) * (1 - q) + (H[o + n] * (1 - p) + H[o + n + 1] * p) * q; }, C = [[132, 196, 196], [150, 209, 205], [175, 222, 212], [207, 234, 218], [246, 226, 176], [176, 200, 118], [141, 176, 104], [176, 158, 118], [205, 190, 158]], L = [-24, -14, -7, -0.2, 2.6, 20, 52, 90];
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const h = at(i, j); let q = 0; while (q < 8 && h > L[q]) q++; lv[j * S + i] = q; hs[j * S + i] = h; }
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = j * S + i, q = lv[o]; let c = C[q].slice(), e = 0, coast = 0; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= S || v >= S) continue; const r = lv[v * S + u]; if (r !== q) { e = 1; if ((r > 3) !== (q > 3)) coast = 1; } } const g = 5 * Math.sin(i * 12.9 + j * 78.2) * Math.sin(i * 3.1 - j * 1.7), sh = q > 3 && i > 1 && j > 1 ? clamp((hs[o] - hs[o - 1 - S]) * 9, -44, 44) : 0; c = c.map((w) => w + g + sh); const m = coast ? 0.86 : e ? (q > 3 ? 0.20 : 0.26) : 0; c = c.map((w, z) => w + ([16, 48, 63][z] - w) * m); im.data.set([...c, 255], o * 4); }
      const t = document.createElement('canvas'); t.width = t.height = S; const y = t.getContext('2d'); y.putImageData(im, 0, 0); y.lineCap = 'round'; y.strokeStyle = '#10303f55'; y.lineWidth = 2;
      let sd = 7; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let q = 0; q < 170; q++) { const a = R() * S, b = R() * S; if (lv[(b | 0) * S + (a | 0)] > 0 || hs[Math.min(S * S - 1, ((b | 0) + 26) * S + (a | 0))] > -14) continue; y.beginPath(); y.arc(a, b, 6, Math.PI * 1.15, Math.PI * 1.95); y.arc(a + 11, b, 6, Math.PI * 1.15, Math.PI * 1.95); y.stroke(); }
      y.save(); y.translate(S - 92, S - 96); y.fillStyle = INK; y.strokeStyle = INK; y.lineWidth = 2.5; for (let q = 0; q < 8; q++) { const l = q % 2 ? 27 : 52; y.save(); y.rotate(q * Math.PI / 4); y.beginPath(); y.moveTo(0, -l); y.lineTo(8, -8); y.lineTo(0, 0); y.closePath(); y.fill(); y.beginPath(); y.moveTo(0, -l); y.lineTo(-8, -8); y.lineTo(0, 0); y.closePath(); y.fillStyle = PAPER; y.fill(); y.stroke(); y.fillStyle = INK; y.restore(); } y.font = '800 24px Bahnschrift, Arial, sans-serif'; y.textAlign = 'center'; y.fillText('С', 0, -60); y.restore(); this.mapI = t;
    }
    x.drawImage(this.mapI, 0, 0); x.textAlign = 'center'; x.lineJoin = 'round'; x.lineCap = 'round'; const t = this.target(), r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), [a, b] = P(X, Z);
    for (const I of ISLES) { const [u, v] = P(I.x, I.z + I.r + 62), ok = seen.includes(I.id); x.font = `800 ${ok ? 24 : 20}px Bahnschrift, Arial, sans-serif`; x.lineWidth = 6; x.strokeStyle = '#fff1d6e6'; x.fillStyle = ok ? INK : '#10303f88'; const s = ok ? I.name : 'не бывал'; x.strokeText(s, u, v); x.fillText(s, u, v); }
    for (const pass of [0, 1]) for (const I of this.g.deep?.sites || []) { // мифы: трезубец; найденный золотой и с именем
      const [u, v] = P(I.x, I.z), ok = (this.g.ws.myth || []).includes(I.id); x.save(); x.translate(u, v); x.lineCap = 'round'; if (!pass) for (const [w, c] of [[9, PAPER], [4.5, ok ? '#d98a12' : '#10303f77']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(0, 20); x.lineTo(0, -20); x.moveTo(-11, -17); x.quadraticCurveTo(-12, 1, 0, 1); x.quadraticCurveTo(12, 1, 11, -17); x.stroke(); } if (pass && ok) { x.font = '800 18px Bahnschrift, Arial, sans-serif'; x.lineWidth = 5; x.strokeStyle = '#fff1d6e6'; x.fillStyle = INK; const [ax, ay, al] = { guard: [-19, 4, 'right'], city: [19, 4, 'left'], temple: [19, 4, 'left'], horse: [0, -30, 'center'], cyclops: [0, -30, 'center'] }[I.id] || [0, 42, 'center']; x.textAlign = al; x.strokeText(I.name, ax, ay); x.fillText(I.name, ax, ay); } x.restore(); }
    if (t) { const [u, v] = P(t.x, t.z), d = Math.hypot(u - a, v - b); if (d > 26) { x.strokeStyle = '#ff5a3c'; x.lineWidth = 4; x.setLineDash([3, 11]); x.beginPath(); x.moveTo(a, b); const m = Math.min(50, d * 0.2); x.quadraticCurveTo((a + u) / 2 - (v - b) / d * m, (b + v) / 2 + (u - a) / d * m, u, v); x.stroke(); x.setLineDash([]); } x.strokeStyle = '#fff1d6'; for (const [w, c] of [[13, '#fff1d6'], [7, '#ff5a3c']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(u - 10, v - 10); x.lineTo(u + 10, v + 10); x.moveTo(u + 10, v - 10); x.lineTo(u - 10, v + 10); x.stroke(); } }
    x.save(); x.translate(a, b); x.rotate(this.g.lookYaw() + fr.a); x.beginPath(); x.moveTo(24, 0); x.quadraticCurveTo(4, 11, -20, 6); x.quadraticCurveTo(-16, 0, -20, -6); x.quadraticCurveTo(4, -11, 24, 0); x.closePath(); x.lineWidth = 7; x.strokeStyle = PAPER; x.stroke(); x.fillStyle = '#ff5a3c'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo(-14, 0); x.lineTo(15, 0); x.stroke(); x.restore();
  }
}

// ---------- Рэй: та же физика езды, свои решения и свой дар ----------
class Racer {
  constructor(g, npc, board) { this.g = g; this.npc = npc; this.tag = 'гроза'; this.act = 0; this.on = false; this.B = { ...BOARDS.find((b) => b.id === 'bolt') }; this.F = newFrame(); this.G = new THREE.Group(); this.board = board; this.G.add(board); this.G.visible = false; g.scene.add(this.G); this.r = { x: 0, v: 0.4, th: 0, thv: 0, V: 0, edge: 0 }; this.q = new THREE.Quaternion(); }
  start(w) { this.on = true; this.w = w; this.t = 0; this.cd = 5; this.act = 0; this.falls = 0; this.dir = 1; this.wait = true; this.npc.off = true; this.npc.G.visible = false; this.G.add(this.npc.rig.group); this.G.visible = true; this.r = { x: 16, z: 22, v: vOf(0.4), th: -0.2, thv: 0, V: w.speed, edge: 0, a: -PI / 2 }; }
  stop(stay) { if (!this.on) { return; } this.on = false; this.act = 0; this.G.visible = false; this.npc.G.add(this.npc.rig.group); this.npc.off = false; void stay; }
  step(dt) {
    if (!this.on) return; const g = this.g, w = this.w, r = this.r, me = g.r; this.t += dt; if (w.amp <= 0.05) { this.stop(); return; }
    if (this.wait) { // ждёт рядом на доске и встаёт вместе с тобой
      const y = seaY(r.x, r.z); this.G.position.set(r.x, y + 0.05, r.z); this.G.rotation.set(0, PI / 2, 0); this.npc.rig.update(dt, 'sit', { deck: 0.035, turn: 0.3 }); if (g.w === w) { this.wait = false; r.x = Math.max(me.x + 5, w.curl + 24); r.V = w.speed; } else if (w.Z > 60) this.stop(); return; }
    const F = frame(w, r.x, r.v, this.F), f = fOf(r.v), gap = me.x - r.x; if (f > 0.74) this.dir = -1; else if (f < 0.24) this.dir = 1; const steer = clamp((this.dir * (this.dir > 0 ? 0.85 : 0.95) - r.th) * 3, -1, 1); this.cd -= dt; this.act -= dt; if (this.cd < 0) { this.cd = 7.5; this.act = 1.3; r.V += w.speed * 0.28; if (Math.abs(gap) < 70) { g.audio.noise(900, 90, 0.7, 0.35, 'lowpass'); g.ui.toast('Рэй: громовой рывок'); } }
    rideCore(r, w, F, steer, dt, { B: this.B, base: w.speed, up: true, tube: F.c.h > 0.5, m: { v: 0.95 + clamp(gap * 0.0012, -0.05, 0.07) + (this.act > 0 ? 0.22 : 0), t: 1, up: 0.85 } });
    if (r.x - w.curl < -w.tl * 0.55) { this.falls++; r.x = w.curl + 16; r.v = vOf(0.35); r.V *= 0.75; }
    basisQ(F, r.th, Q); this.q.slerp(Q, 1 - Math.exp(-14 * dt)); this.G.position.copy(F.P).addScaledVector(F.N, 0.09); this.G.quaternion.copy(this.q); T1.copy(UP).applyQuaternion(Q.copy(this.q).invert()); this.npc.rig.update(dt, this.act > 0 ? 'tuck' : Math.abs(r.edge) > 0.5 ? 'crouch' : 'ride', { deck: 0.035, lean: -r.edge, tiltZ: T1.z, tiltX: T1.x, wind: 0.7 });
    if (Math.random() < dt * 70) { const p = this.G.position; g.scn.spray(p.x - 0.8, p.y, p.z, w.speed * 0.3, 2 + Math.random() * 3, w.c + Math.random() * 3, 0.12 + Math.random() * 0.25, 0.7); if (this.act > 0) for (let i = 0; i < 4; i++) g.scn.spray(p.x + Math.random() * 1.4 - 0.7, p.y + Math.random() * 1.5, p.z + Math.random() - 0.5, r.V * 0.8, Math.random() * 6 - 2, w.c + Math.random() * 6 - 3, 0.05, 0.35, ZAP, 1, 0, 0); }
    if (w.fin && r.x > w.fin) g.world.finish(false);
  }
}
const UP = V3(0, 1, 0), T1 = V3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), bx = V3(), by = V3(), bz = V3(), BUB = V3(0.75, 0.95, 1), ZAP = V3(0.6, 1.1, 1.9);
function basisQ(F, th, out) { bx.copy(F.X).multiplyScalar(Math.cos(th)).addScaledVector(F.V, Math.sin(th)).normalize(); by.copy(F.N); bz.crossVectors(bx, by).normalize(); by.crossVectors(bz, bx).normalize(); M.makeBasis(bx, by, bz); return out.setFromRotationMatrix(M); }
void bend;
