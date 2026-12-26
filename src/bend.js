// Жестовая магия четырёх стихий: держишь ПКМ и рисуешь путь — туда и летит. Круг — вихрь, зигзаг — стена, линия к себе — разгон. ПКМ: сосредоточиться, мышь лепит воду, ЛКМ выпускает. До трёх жестов подряд = три действия.
// Жест не обязан быть ровным: смотрим только размах, направление и сколько раз провернули.
import * as THREE from '../vendor/three.module.js';
import { Impact } from './impact.js';
import { tsunami, dome, dragon, part } from './mass.js';
import { Teach } from './teach.js';
import { frame, newFrame } from './wave.js';
import { CZ } from './arena.js';
import { SPELLS } from './spells.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R0 = Math.random, R1 = () => R0() * 2 - 1;
const UP = V3(0, 1, 0), N = 48, M = 14, WHITE = V3(1.3, 1.6, 1.8);
export const FORMS = { jet: 'Поток', wall: 'Стена', vortex: 'Вихрь', rise: 'Подъём вала', shield: 'Щит', side: 'Удар вбок', lift: 'Подъём волной', guard: 'Стенка', mass: 'Глыба' };
// один каркас на все стихии: жесты, руки и камера общие; вид, звук, скорость и последствия свои
const C3 = (r, g, b) => V3(r, g, b);
export const STYLE = {
  water: { id: 't2', names: FORMS, c1: C3(0.01, 0.16, 0.3), c2: C3(0.12, 0.72, 0.82), c3: C3(0.92, 0.98, 1), spray: WHITE, T: 1, hit: 1, thick: 1, jag: 0, f: 280, q: 1.1, hint: 'Вода' },
  fire: { id: 'f2', names: { jet: 'Огненный путь', wall: 'Огненная стена', vortex: 'Огненный смерч', rise: 'Реактивный рывок', mass: 'Метеор' }, c1: C3(0.55, 0.05, 0), c2: C3(1.5, 0.42, 0.03), c3: C3(2.2, 1.5, 0.5), spray: C3(2.2, 0.8, 0.12), add: true, T: 0.85, hit: 1.1, thick: 1.1, jag: 0.12, f: 140, q: 0.5, paint: 'T', hint: 'Огонь' },
  bolt: { id: 'b2', names: { jet: 'Разряд', wall: 'Грозовая ограда', vortex: 'Клетка', rise: 'Молниевый бросок', mass: 'Удар с неба' }, c1: C3(0.25, 0.14, 0.9), c2: C3(0.85, 0.75, 2), c3: C3(2, 2, 2.4), spray: C3(1.3, 1.2, 2.4), add: true, T: 0.3, hit: 0.9, thick: 0.32, jag: 0.55, f: 1900, q: 3.5, paint: 'Q', hint: 'Молния' },
  earth: { id: 'e2', names: { jet: 'Камнепад', wall: 'Каменный гребень', vortex: 'Каменный вихрь', rise: 'Трамплин', mass: 'Скала' }, c1: C3(0.2, 0.12, 0.05), c2: C3(0.55, 0.4, 0.22), c3: C3(0.9, 0.75, 0.5), spray: C3(0.55, 0.45, 0.32), T: 1.35, hit: 1.3, thick: 1, jag: 0, f: 110, q: 0.7, rock: true, hint: 'Земля' },
};
const LV = [0, 0.55, 1.6], COST = [7, 14, 25], DRAIN = 0.045;

// рисунок → что делать. p: точки экрана в долях меньшей стороны, y вверх; home: где на экране герой; held: сколько держали
export function classify(p, home, held) {
  let len = 0, turn = 0, rev = 0, a0 = null, last = p[0];
  for (const q of p) { const dx = q.x - last.x, dy = q.y - last.y, d = Math.hypot(dx, dy); if (d < 0.035) continue; const a = Math.atan2(dy, dx); if (a0 !== null) { const t = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); turn += t; if (Math.abs(t) > 2.1) rev++; } a0 = a; len += d; last = q; }
  if (len < 0.07) return [held > 1.2 ? 'mass' : 'jet'];
  const end = p[p.length - 1];
  if (rev >= 3) return ['wall'];
  if (Math.abs(turn) > 4.6 && home) { let cx = 0, cy = 0; for (const q of p) { cx += q.x; cy += q.y; } if (Math.hypot(cx / p.length - home.x, cy / p.length - home.y) < 0.2) return ['shield']; }
  if (Math.abs(turn) > 4.6) return len > 1.35 ? ['jet', 'vortex'] : ['vortex'];
  // прямой штрих: вбок — удар по тому, кто с той стороны; вверх-вниз по центру — волна поднимает; вверх-вниз сбоку — стенка
  { const s0 = p[0], dx = end.x - s0.x, dy = end.y - s0.y, ch = Math.hypot(dx, dy);
    if (home && ch > 0.16 && ch / len > 0.86) { if (Math.abs(dx) > 2.2 * Math.abs(dy)) return ['side']; if (Math.abs(dy) > 2.2 * Math.abs(dx)) return [Math.abs((s0.x + end.x) / 2 - home.x) < 0.14 ? 'lift' : 'guard']; } }
  if (home && len > 0.18 && Math.hypot(end.x - home.x, end.y - home.y) < 0.13) return ['rise'];
  return ['jet'];
}

// живой водяной жгут: цепочка точек и труба вокруг неё
class Serpent {
  constructor(scene, mat) {
    this.P = Array.from({ length: N }, () => V3()); this.pos = new Float32Array(N * M * 3); this.nor = new Float32Array(N * M * 3); const uv = new Float32Array(N * M * 2), ix = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { uv.set([j / M, i / (N - 1)], (i * M + j) * 2); if (i < N - 1) { const a = i * M + j, b = i * M + (j + 1) % M; ix.push(a, b, a + M, b, b + M, a + M); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.u = { uT: mat.uT, uA: { value: 1 } }; this.m = new THREE.Mesh(g, mat.make(this.u)); this.m.frustumCulled = false; this.m.layers.set(1); this.m.renderOrder = 7; this.m.visible = false; scene.add(this.m); this.busy = false;
    this.T = V3(); this.S = V3(); this.B = V3();
  }
  reset(p) { for (const q of this.P) q.copy(p); }
  // голова идёт в цель, хвост догоняет: вода повторяет движение руки
  follow(p, dt) { this.P[0].lerp(p, 1 - Math.exp(-22 * dt)); const k = 1 - Math.exp(-30 * dt); for (let i = 1; i < N; i++) this.P[i].lerp(this.P[i - 1], k); }
  // вода идёт из моря через ладони героя к голове у курсора
  rise(goal, root, palm, lv, t, dt) {
    const H = this.H ||= goal.clone(), C = this.C ||= palm.clone(); H.lerp(goal, 1 - Math.exp(-14 * dt)); C.copy(palm);
    const cx = (C.x - H.x * 0.16 - root.x * 0.36) / 0.48, cy = (C.y - H.y * 0.16 - root.y * 0.36) / 0.48, cz = (C.z - H.z * 0.16 - root.z * 0.36) / 0.48;
    for (let i = 0; i < N; i++) { const s = i / (N - 1), a = 1 - s, A = a * a, B = 2 * a * s, D = s * s, w = Math.sin(Math.PI * s) * (0.3 + 0.32 * lv) * clamp(Math.abs(s - 0.6) * 3.5, 0, 1), f = s * 13 - t * 7;
      this.P[i].set(H.x * A + cx * B + root.x * D + Math.cos(f) * w, H.y * A + cy * B + root.y * D + Math.sin(f * 0.7) * w * 0.5, H.z * A + cz * B + root.z * D + Math.sin(f) * w); }
  }
  build(at, R, t) {
    const { P, pos, nor, T, S, B } = this; S.set(1, 0, 0);
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1); T.subVectors(P[Math.max(i - 1, 0)], P[Math.min(i + 1, N - 1)]); if (T.lengthSq() < 1e-8) T.copy(UP); T.normalize(); S.addScaledVector(T, -S.dot(T)); if (S.lengthSq() < 1e-6) S.set(0, 0, 1).addScaledVector(T, -T.z); S.normalize(); B.crossVectors(T, S);
      const thin = this.thin ? 0.18 + 0.82 * clamp(Math.abs(s - 0.6) * 2.6, 0, 1) : 1, r = R * thin * Math.pow(Math.sin(Math.PI * clamp(0.14 + s * 0.86, 0, 1)), 0.65) * (1 + 0.22 * Math.sin(s * 19 - t * 11));
      for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = (i * M + j) * 3, nx = S.x * c + B.x * d, ny = S.y * c + B.y * d, nz = S.z * c + B.z * d, q = r * (1 + 0.2 * Math.sin(a * 3 + s * 31 - t * 9)); pos[k] = at.x + P[i].x + nx * q; pos[k + 1] = at.y + P[i].y + ny * q; pos[k + 2] = at.z + P[i].z + nz * q; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; }
    }
    this.m.geometry.attributes.position.needsUpdate = true; this.m.geometry.attributes.normal.needsUpdate = true;
  }
}

// вода в руках — та же вода, что в море: цвета глубины и гребня, та же сеть пены и ночной планктон, без стеклянных бликов
const VS = 'varying vec2 q;varying vec3 n,p,o;void main(){q=uv;n=normalize(normalMatrix*normal);vec4 w=modelMatrix*vec4(position,1.);o=w.xyz;vec4 m=viewMatrix*w;p=m.xyz;gl_Position=projectionMatrix*m;}';
const SEA = 'uniform float uT,uA,uBio,uPl;uniform sampler2D uN;uniform vec3 uDeep,uMid,uGlowC,uFoam;varying vec2 q;varying vec3 n,p,o;'
  + 'vec3 sea(float up,float f,float extra){float a=texture2D(uN,vec2(o.x*.045+uT*.04,(o.y+o.z*.7)*.05-uT*.11)).g,b=texture2D(uN,vec2(o.z*.11-uT*.03,(o.y+o.x*.5)*.12-uT*.19)).g;float cell=abs(a-.5)+abs(b-.5)*.8,net=1.-smoothstep(.03,.15,cell);'
  + 'vec3 c=mix(uDeep,uMid,clamp(up+(a-.5)*.7,0.,1.));c=mix(c,uGlowC*.85,f*f*.42);vec3 vein=mix(uMid*1.5+uGlowC*.25,uFoam*.8,.45);vein=mix(vein,vec3(.82,.68,1.),uBio*.5);c=mix(c,vein,net*.72);'
  + 'c=mix(c,uFoam*(.78-.2*uBio),clamp(extra,0.,1.));c+=uPl*vec3(.25,.9,1.)*pow(texture2D(uN,vec2(o.x*.31,o.y*.29+o.z*.23-uT*.1)).g,9.)*5.;return c;}';
const FS = SEA + 'void main(){vec3 N=normalize(n),V=normalize(-p);float f=1.-abs(dot(N,V));float crest=smoothstep(.7,.95,texture2D(uN,vec2(q.x*2.,q.y*9.-uT*1.6)).g+f*.25),rim=smoothstep(.55,.92,f);gl_FragColor=vec4(sea(.2+.45*f+.18*N.y,f,crest*.45)+uGlowC*rim*.45+uFoam*pow(f,5.)*.35,clamp(.86+.14*f,0.,1.)*uA*(.5+.5*smoothstep(3.,9.,-p.z)));}';
const FW = SEA + 'void main(){float fl=texture2D(uN,vec2(q.x*5.,q.y*1.6-uT*.7)).g*.6+texture2D(uN,vec2(q.x*13.,q.y*4.-uT*1.3)).g*.4;float top=smoothstep(.80,1.02,q.y+(fl-.5)*.55),side=smoothstep(0.,.11,q.x)*smoothstep(1.,.89,q.x);float a=side*(1.-smoothstep(.95,1.1,q.y+(fl-.5)*.5));vec3 N=normalize(n);gl_FragColor=vec4(sea(q.y*.85,1.-abs(N.z),top),a*uA*.96*(.3+.7*smoothstep(3.,14.,-p.z)));}';

// докуда достаёт вода от героя на ступенях I, II, III
const REACH = [15, 20, 26];
const segD = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, t = clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z || 1), 0, 1); return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t, p.z - a.z - z * t); };

export { VS, FS };
export class Bend {
  bal = 1;
  constructor(g) { this.g = g; this.v9 = V3(); this.on = null; this.fx = []; this.F = newFrame(); this.nx = 0; this.ny = 0; this.sn = 0; this.jabT = 0; this.stat = { cast: 0, hit: 0 }; g.race.bus.on('go', () => setTimeout(() => { if (this.usable()) g.ui.toast(STYLE[g.race.me.pow.el].hint + ': зажми ПКМ, нарисуй путь и отпусти'); }, 1800)); }
  init() {
    if (this.hand) return; const uT = { value: 0 }, W = STYLE.water, col = this.col = { c1: { value: W.c1.clone() }, c2: { value: W.c2.clone() }, c3: { value: W.c3.clone() } }; this.mats = []; const S9 = this.g.scn.U, mk = (fs) => ({ uT, make: (u) => this.mats[this.mats.push(new THREE.ShaderMaterial({ uniforms: Object.assign(u, col, { uN: S9.uN, uFoam: S9.uFoam, uDeep: S9.uDeep, uMid: S9.uMid, uGlowC: S9.uGlowC, uBio: S9.uBio, uPl: S9.uPl }), vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide })) - 1] });
    this.uT = uT; const ms = mk(FS); this.pool = Array.from({ length: 6 }, () => new Serpent(this.g.scene, ms)); this.hand = this.pool[0]; this.hand.thin = true;
    const mw = mk(FW); this.walls = Array.from({ length: 2 }, () => { const u = { uT, uA: { value: 1 } }, g = new THREE.PlaneGeometry(1, 1, 36, 10), m = new THREE.Mesh(g, mw.make(u)); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 7; m.visible = false; this.g.scene.add(m); return { m, u, busy: false }; });
    const rk = this.rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a6a46, roughness: 0.92, flatShading: true }), N * 3); rk.frustumCulled = false; rk.visible = false; rk.count = 0; this.g.scene.add(rk); this.m4 = new THREE.Matrix4(); this.qr = new THREE.Quaternion(); this.er = new THREE.Euler(); this.s9 = V3(); this.p9 = V3();
    const d = this.tag = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);pointer-events:none;z-index:30;text-align:center;color:#dff8ff;font:600 15px/1.35 system-ui,sans-serif;letter-spacing:.04em;text-shadow:0 1px 6px #00222e,0 0 2px #00222e;white-space:nowrap;display:none'; document.body.appendChild(d);
    const cv = this.ink = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:29;display:none'; document.body.appendChild(cv);
  }
  // вид стихии: цвета и способ смешивания
  dress(el) { const S = this.S = STYLE[el]; if (this.el === el) return; this.el = el; for (const k of ['c1', 'c2', 'c3']) this.col[k].value.copy(S[k]); for (const m of this.mats) { m.blending = S.add ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true; } }
  // жгут: труба воды, пламени или разряда; у земли — цепочка камней
  show(s, at, R, t) {
    const S = this.S; if (S.jag) for (let i = 2; i < N - 1; i++) { s.P[i].x += R1() * S.jag * 0.25; s.P[i].y += R1() * S.jag * 0.25; s.P[i].z += R1() * S.jag * 0.25; }
    if (!S.rock) { s.build(at, R * S.thick, t); s.m.visible = true; return; } s.m.visible = false; const rk = this.rocks, palm = s.thin;
    for (let i = 1; i < N; i++) { const k = palm ? 0.25 + 0.75 * clamp(Math.abs(i / N - 0.6) * 2.6, 0, 1) : 1, h = Math.sin(i * 12.9898) * 0.5 + 0.5; this.er.set(t * (1 + h * 2) + i, t * 1.7 + h * 6, i); this.qr.setFromEuler(this.er); const r = R * (0.22 + 0.55 * h * h) * k; this.s9.set(r * 1.3, r, r); this.p9.copy(at).add(s.P[i]); this.p9.x += Math.sin(i * 7.3 + t * 3) * R * 0.7; this.p9.y += Math.cos(i * 4.1 + t * 2) * R * 0.6; this.p9.z += Math.sin(i * 2.9 - t * 3) * R * 0.7; this.m4.compose(this.p9, this.qr, this.s9); if (rk.count < rk.instanceMatrix.count) rk.setMatrixAt(rk.count++, this.m4); }
    rk.instanceMatrix.needsUpdate = true; rk.visible = true;
  }
  // работает в гонке у любой из четырёх стихий, кроме урока
  usable() { const g = this.g, R = g.race, P = R.me && R.me.pow; return !!(R.on && R.go && !R.over && !R.les && P && STYLE[P.el] && g.r.state !== 'under'); }
  unit(cx, cy) { const s = Math.min(innerWidth, innerHeight); return { x: cx / s, y: -cy / s }; }
  // переключает поля на нужную руку: весь остальной код работает с «текущей»
  use(q) { this.cur9 = q; this.on = q.on; this.trail = q.trail; this.head = q.head; this.hand = q.hand; }
  keep() { const q = this.cur9; if (!q) return; q.on = this.on; q.head = this.head; }
  held() { return (this.hands ||= []).filter((q) => q.on); }
  begin(cx, cy, btn = 2) {
    if (!this.usable()) return false; this.init(); this.hands ||= []; if (this.hands.some((q) => q.btn === btn && q.on)) return false; const other = this.held()[0];
    if (other) { const g = this.g, me = g.race.me, p = this.unit(cx, cy); if (!me.pow.can(COST[0])) return false; const hand = this.pool[1]; hand.busy = true; hand.thin = true; hand.H = hand.C = null; hand.reset(V3(0, 1.3, 0)); hand.u.uA.value = 1;
      const q = { btn, on: { t: 0, k: 0, lv: 1, o: p, cur: p, stroke: [p], ch: other.on.ch }, trail: [[cx, cy]], head: null, hand }; this.hands.push(q); this.two9 = true; this.use(q); g.audio.ring(); return true; } const g = this.g, R = g.race, me = R.me; this.dress(me.pow.el); if (g.aim.on) g.aim.cancel(); if (me.ch) return false; if (!me.pow.can(COST[0])) { g.audio.tone(150, 0.1, 0.1, 'square'); if (g.ui.deny) g.ui.deny(0, 'e'); return false; }
    R.chg.start(me, 0, LV[2], null); me.ch.bend = true; this.head = null; this.whipAt = new Map(); const p = this.unit(cx, cy);
    this.on = { t: 0, k: 0, lv: 1, o: p, cur: p, stroke: [p], ch: me.ch };
    this.hand = this.pool[0]; this.hand.busy = true; this.hand.H = this.hand.C = null; this.hand.reset(V3(0, 1.3, 0)); this.hand.u.uA.value = 1; this.tag.style.display = ''; this.ink.style.display = ''; this.trail = [[cx, cy]]; this.hands = [{ btn, on: this.on, trail: this.trail, head: null, hand: this.hand }]; this.cur9 = this.hands[0]; this.two9 = false; this.flow(true); return true;
  }
  move(cx, cy) {
    for (const q of this.held()) { const a = q.on, p = this.unit(cx, cy), s = a.stroke, L = s[s.length - 1], d = Math.hypot(p.x - L.x, p.y - L.y); a.cur = p; if (d < 0.012) continue;
      q.trail.push([cx, cy]); if (q.trail.length > 160) q.trail.splice(1, 1); s.push(p); if (s.length > 160) s.splice(1, 1); }
  }
  home() { const g = this.g, P = this.v9.copy(g.race.me.pos); P.y += 0.8; P.project(g.cam); return this.unit((P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight); }
  list() { const a = this.on; return classify(a.stroke, this.home(), a.t); }
  cancel() { const L = this.held(); if (!L.length) return false; const R = this.g.race; for (const q of L) { if (R.me && R.me.ch === q.on.ch) R.chg.end(R.me); q.on = null; q.hand.busy = false; q.hand.m.visible = false; } this.close(); return true; }
  // убирает текущую руку; если вторая ещё держит, переключается на неё
  close() { if (this.cur9) this.cur9.on = null; this.on = null; const next = this.held()[0]; if (next) { this.use(next); return; } this.cur9 = null; if (this.tag) this.tag.style.display = this.ink.style.display = 'none'; this.flow(false); }
  // живой звук воды в руках: шум, который растёт с зарядом и свистит от быстрого жеста
  flow(on) {
    const A = this.g.audio, c = A.ctx; if (!c || !A.nb) return; if (!on) { const q = this.fl; if (q) { this.fl = null; q.G.gain.setTargetAtTime(0, c.currentTime, 0.08); q.s.stop(c.currentTime + 0.4); } return; }
    const s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = A.nb; s.loop = true; F.type = 'bandpass'; F.Q.value = 1.1; F.frequency.value = 380; G.gain.value = 0; s.connect(F).connect(G).connect(A.b_fx || A.out); s.start(); this.fl = { s, F, G, v: 0 };
  }
  mark9(a, x) { const g = this.g, f = this.pickSide(Math.sign(a.cur.x - a.o.x) || 1); if (!f) return; const P = f.pos.clone(); P.y += 1; P.project(g.cam); const px = clamp((P.x + 1) / 2 * innerWidth, 30, innerWidth - 30), py = clamp((1 - P.y) / 2 * innerHeight, 50, innerHeight - 30), r = 30 + 5 * Math.sin(g.t * 9);
    x.save(); x.strokeStyle = '#ff4a5e'; x.lineWidth = 4; x.shadowColor = '#000'; x.shadowBlur = 8; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.stroke(); x.fillStyle = '#fff'; x.font = '800 15px system-ui'; x.textAlign = 'center'; x.fillText('ЦЕЛЬ: ' + f.name, px, py - r - 8); x.restore(); }
  draw(a, list) {
    const cv = this.ink, g = this.g; if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } const x = cv.getContext('2d'), T = this.trail; x.lineCap = x.lineJoin = 'round';
    { const g = this.g, me = g.race.me, r = this.reach(a.lv), Q = this.v9; x.setLineDash([6, 10]); x.strokeStyle = 'rgba(235,252,255,.92)'; x.lineWidth = 3.5; x.shadowColor = 'rgba(0,40,70,.9)'; x.shadowBlur = 6; x.beginPath(); let on = false; for (let i = 0; i <= 64; i++) { const an = i / 64 * 6.283; Q.set(me.pos.x + Math.cos(an) * r, me.pos.y + 0.3, me.pos.z + Math.sin(an) * r).project(g.cam); if (Q.z > 1) { on = false; continue; } const px = (Q.x + 1) / 2 * innerWidth, py = (1 - Q.y) / 2 * innerHeight; if (on) x.lineTo(px, py); else x.moveTo(px, py); on = true; } x.stroke(); x.setLineDash([]); x.shadowBlur = 0; }
    const col = { water: '150,232,255', fire: '255,160,70', bolt: '205,185,255', earth: '228,190,130' }[this.el], n = T.length;
    for (const [w9, al] of [[9 + 3 * a.lv, 0.22], [2.5 + a.lv, 0.95]]) { x.strokeStyle = `rgba(${col},${al})`; x.lineWidth = w9; x.beginPath(); x.moveTo(...T[0]); for (let i = 1; i < n; i++) x.lineTo(...T[i]); x.stroke(); }
    if (n > 3) { const e = T[n - 1], s = T[n - 4], an = Math.atan2(e[1] - s[1], e[0] - s[0]), h = 16 + 3 * a.lv; x.fillStyle = `rgba(${col},.95)`; x.beginPath(); x.moveTo(e[0] + Math.cos(an) * h, e[1] + Math.sin(an) * h); x.lineTo(e[0] + Math.cos(an + 2.5) * h, e[1] + Math.sin(an + 2.5) * h); x.lineTo(e[0] + Math.cos(an - 2.5) * h, e[1] + Math.sin(an - 2.5) * h); x.fill(); }
    else { x.strokeStyle = `rgba(${col},.95)`; x.lineWidth = 2.5; x.beginPath(); x.arc(T[0][0], T[0][1], 12 + 5 * a.lv, 0, 6.283); x.stroke(); }
    if (list[0] === 'side') this.mark9(a, x);
  }
  take() { return this.pool.find((s) => !s.busy && s !== this.hand) || null; }
  // ЛКМ во время формирования
  release(btn = null) {
    const L = this.held(); if (!L.length) return false; const q = btn === null ? L[0] : L.find((k) => k.btn === btn); if (!q) return false; this.use(q);
    const a = this.on; if (!a) return false; const g = this.g, R = g.race, me = R.me, P = me.pow; const list = this.list(), bal9 = this.bal; let lv = a.lv; while (lv > 1 && !P.can(COST[lv - 1])) lv--;
    if (!P.spend(COST[lv - 1])) { this.cancel(); return false; }
    // разгон по волне и полёт усиливают удар
    const rush = clamp((me.V / me.w.speed - 1) * 0.9, 0, 0.45), air = g.r.state === 'air' ? 0.2 : 0, pw = (1 + rush + air) * P.aff() * (0.7 + 0.5 * bal9);
    const way = this.way(lv), tg = this.aimed(list, lv), from = this.hand.P.map((q) => q.clone()), both = this.held().length > 1, pair = !both && this.two9 && g.t - (this.lastRel ?? -9) < 0.4; if (!both) R.chg.end(me); this.lastRel = g.t; const hand9 = this.hand, T0 = this.trail[0], T1 = this.trail[this.trail.length - 1], h = this.home(); this.close(); hand9.busy = false; hand9.m.visible = false;
    const k9 = Math.min(innerWidth, innerHeight);
    const dir = list[0] === 'side' ? Math.sign(T1[0] - T0[0]) || 1 : Math.sign((T0[0] + T1[0]) / 2 / k9 - h.x) || 1;
    if (pair) { g.ui.toast('ДВЕ РУКИ!'); R.emit('two', { who: me }); } else if (lv === 3) R.emit('big', { who: me });
    if (pair || lv >= 2) (g.impact ||= new Impact(g)).hit(pair ? '#ff2bd6' : ['#19f6ff', '#19f6ff', '#ffd400'][lv - 1], pair ? 2 : lv - 1);
    R.emit('form', { list, pair });
    if (pair) this.fx.push({ t: 0, f: ((has) => (has('shield') ? 'dome' : has('wall') ? 'dragon' : has('mass') ? 'part' : 'tsunami'))((k) => list.includes(k) || !!this.prev9?.includes(k)), lv: 3, pw: pw * 1.35, dir, tg: { ...tg }, way, from, step: null }); this.prev9 = list;
    if (pair) { if (g.net?.phase === 'race') g.net.send({ t: 'ult', k: this.fx[this.fx.length - 1].f }); this.fx = this.fx.filter((q9) => !q9.pre9 || q9.step); }
    if (!pair && !both && g.net?.phase === 'race') g.net.send({ t: 'cast', l: list, lv });
    const wait = both && this.two9 ? 0.45 : 0;
    if (!pair) list.forEach((f, i) => this.fx.push({ t: -i * 0.42 - wait, pre9: wait > 0, f, lv, pw, dir, tg: { ...tg }, way, from, step: null }));
    this.stat.cast++; g.kit.act('throwP', 0.45); g.rig.hit(-3 - lv * 2); if (lv === 3) { g.shake = Math.max(g.shake, 0.7); }
    g.ui.toast(list.map((f) => this.S.names[f]).join(' → ') + (rush + air > 0.08 ? `  ·  с разгона +${Math.round((rush + air) * 100)}%` : ''));
    // свой голос у каждой формы
    const au = g.audio; list.forEach((f, i) => { const d = i * 0.42; if (f === 'jet') au.tone(900, 0.22, 0.16, 'sine', d, 240); else if (f === 'wall') { au.tone(70, 1.1, 0.32, 'sawtooth', d, 45); au.tone(140, 0.9, 0.14, 'triangle', d, 90); } else if (f === 'vortex') for (let k = 0; k < 4; k++) au.tone(300 + 130 * k, 0.3, 0.11, 'sine', d + k * 0.11, 520 + 130 * k); else if (f === 'rise') au.tone(90, 1.2, 0.3, 'triangle', d, 330); else au.tone(260, 0.7, 0.34, 'sine', d, 38); }); au.whoosh(); au.splash(0.4 + lv * 0.25); R.emit('cast', { bend: true, who: me, id: this.S.id, ult: lv === 3, k: a.k, tg: tg.foe, x: tg.x, w: tg.w }); return true;
  }
  // цель: соперник рядом с курсором, иначе вода под курсором, иначе впереди
  target(lv, nx = this.nx, ny = this.ny, far = 1) {
    const g = this.g, R = g.race, me = R.me, range = this.reach(lv) * far; let foe = null, bd = 0.16; const S = V3();
    for (const q of R.foes) { if (q.out || q.done || Math.abs(q.x - me.x) > range + 25) continue; S.copy(q.pos).project(g.cam); if (S.z > 1) continue; const d = Math.hypot(S.x - nx, S.y - ny); if (d < bd) { bd = d; foe = q; } }
    if (foe) return { foe, w: foe.w, x: foe.x + (foe.vx ?? foe.V) * 0.55, v: clamp(foe.r.v, 0.05, 0.95) };
    const p = g.aim.pick(nx, ny, {}); if (p && p.w) p.x = clamp(p.x, me.x - range, me.x + range);
    if (p && p.w) return { foe: null, w: p.w, x: clamp(p.x, me.x + 6, me.x + range), v: clamp(p.v, 0.05, 0.95) };
    return { foe: null, w: me.w, x: me.x + range * 0.6, v: clamp(me.r.v, 0.2, 0.8) };
  }
  // куда ставить вихрь, стену и глыбу: середина нарисованного (глыба — под курсором)
  aimed(list, lv) {
    const far = list.includes('wall') || list.includes('mass') ? 2.6 : 1;
    const T = this.trail; if (list[0] === 'mass' || list[0] === 'jet' && list.length === 1 || T.length < 3) return this.target(lv, ...this.ndc(T[T.length - 1]), far);
    let x = 0, y = 0; for (const q of T) { x += q[0]; y += q[1]; } return this.target(lv, ...this.ndc([x / T.length, y / T.length]), far);
  }
  ndc(q) { return [q[0] / innerWidth * 2 - 1, 1 - q[1] / innerHeight * 2]; }
  // нарисованный путь → точки на воде; соперник, через которого провели линию, добавляется в путь и не уворачивается
  way(lv) {
    const g = this.g, R = g.race, me = R.me, T = this.trail, range = this.reach(lv), W = [], S = V3(), n = Math.min(9, T.length - 1);
    const far = T.length > 2 && Math.hypot(T[T.length - 1][0] - T[0][0], T[T.length - 1][1] - T[0][1]) > 24;
    if (far) for (let i = 1; i <= n; i++) { const q = T[Math.round(i / n * (T.length - 1))], [nx, ny] = this.ndc(q), p = g.aim.pick(nx, ny, {}); if (p && p.w) W.push({ w: p.w, x: clamp(p.x, me.x - range * 0.6, me.x + range), v: clamp(p.v, 0.02, 0.98), s: q, foe: null }); }
    for (const f of R.foes) { if (f.out || f.done || Math.abs(f.x - me.x) > range + 20) continue; S.copy(f.pos).project(g.cam); if (S.z > 1) continue; const px = (S.x + 1) / 2 * innerWidth, py = (1 - S.y) / 2 * innerHeight; let bi = -1, bd = 0.085 * Math.min(innerWidth, innerHeight); T.forEach((q, i) => { const d = Math.hypot(q[0] - px, q[1] - py); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { const at = W.findIndex((o) => T.indexOf(o.s) > bi), o = { w: f.w, x: f.x, v: f.r.v, s: T[bi], foe: f }; if (at < 0) W.push(o); else W.splice(at, 0, o); } }
    if (!W.length) { const t = this.target(lv); W.push({ w: t.w, x: t.x, v: t.v, foe: t.foe }); }
    return W;
  }
  // полёт по нарисованному пути
  path(e) {
    const g = this.g, R = g.race, me = R.me, { lv, pw } = e, el = this.el, W = e.way, F = this.F, wet = el === 'bolt' && R.wx.rain > 0.25, R9 = (1.9 + lv * 0.7) * (el === 'bolt' ? wet ? 1.5 : 1.15 : 1);
    if (wet && !this.saidWet) { this.saidWet = true; g.ui.toast('Дождь: молния бьёт шире'); }
    const q = this.take(); if (q) { q.busy = true; q.P.forEach((p, i) => p.copy(e.from[i])); }
    const O = me.pos.clone(); O.y += 1.3; const pts = [O], lead = V3(), got = new Set(), at = V3();
    const put = () => { pts.length = 1; for (const o of W) { const P = o.foe && !o.foe.out ? o.foe.pos.clone() : frame(o.w, o.x + lead.x, o.v, F).P.clone(); P.y += 1.1; pts.push(P); } };
    put(); let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
    const bolt = el === 'bolt', T = bolt ? 0.16 : clamp(len / (el === 'earth' ? 45 : 68), 0.3, 1.5);
    const cr = (k) => { const n = pts.length - 1, s = Math.min(n - 1e-4, k * n), i = s | 0, u = s - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)], u2 = u * u, u3 = u2 * u; for (const c of ['x', 'y', 'z']) at[c] = 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * u3); return at; };
    const k9 = (0.14 + 0.07 * lv * pw) * (bolt ? 1.1 : 1);
    if (bolt) { // молния бьёт по всему пути сразу, ветвится и перескакивает на соседей
      for (let i = 1; i < pts.length; i++) { const A = pts[i - 1].clone(), B = pts[i].clone(); R.el.bolt(() => A, () => B, 0.42, 1.4 + 0.7 * lv); R.el.bolt(() => A, () => B, 0.26, 0.8); if (lv > 1) { const C = B.clone(); C.x += R1() * 9; C.z += R1() * 9; C.y -= 1.5; R.el.bolt(() => B, () => C, 0.3, 0.8); } }
      g.scn.U.uFlash.value = 0.35 + 0.15 * lv; R.el.fl = g.scn.U.uFlash.value; g.shake = Math.max(g.shake, 0.25 * lv); g.audio.thunder(); g.audio.noise(6000, 400, 0.35, 0.8, 'highpass'); }
    const done = () => { if (q) { q.busy = false; q.m.visible = false; } };
    let hitEnd = false;
    return (dt) => {
      lead.x += W[0].w.speed * 0.8 * dt; put(); const k = Math.min(1, e.t / T), head = cr(k).clone(); head.y += Math.sin(Math.PI * k) * (bolt ? 0 : 1.2);
      if (bolt && !e.swept) { e.swept = true; for (let i = 0; i <= 14; i++) this.sweep(cr(i / 14).clone(), R9); } else if (!bolt && e.t <= T) this.sweep(head, R9);
      if (q) { if (bolt) { for (let i = 0; i < N; i++) { const s = k * (1 - i / N * 0.9); q.P[i].copy(cr(s)); } } else q.follow(head, dt); this.show(q, V3(), (0.24 + 0.2 * lv) * Math.min(1.25, pw), g.t); q.u.uA.value = 1 - clamp((e.t - T) / 0.25, 0, 1); }
      for (let i = 0; i < dt * (60 + 40 * lv); i++) g.scn.spray(head.x + R1() * 0.5, head.y + R1() * 0.5, head.z + R1() * 0.5, me.V * 0.6 + R1() * 4, R1() * 4, CZ + R1() * 4, 0.08 + R0() * 0.2, 0.6, this.S.spray, 0.85, 8, 0.1);
      if (bolt && !e.laid) { e.laid = true; for (let i = 1; i <= 8; i++) this.trailOn(W, i / 8, lead.x, lv); } else if (!bolt && e.t <= T) this.trailOn(W, k, lead.x, lv);
      for (const f of R.foes) { if (got.has(f) || f.out || f.done) continue; let near = f.pos.distanceTo(head) < R9 + 0.6; if (bolt) for (let i = 1; i < pts.length && !near; i++) near = segD(f.pos, pts[i - 1], pts[i]) < R9; const marked = W.some((o) => o.foe === f); if (marked && k >= (bolt ? 0.2 : 1)) near = true; if (near && (marked || !f.air)) { got.add(f); if (this.strike(f, k9, 0.7 + 0.4 * lv, { sky: true, spin: lv > 2 })) { this.burst(f.pos.clone(), 40 + 20 * lv, 5 + lv); if (bolt) this.chain(f, lv - 1, got, k9 * 0.7); } } }
      if (k >= 1 && !hitEnd) { hitEnd = true; const L = W[W.length - 1], E9 = head.clone(); this.burst(E9, 30 + lv * 30, 4 + lv * 2); this.mark(L.w, L.x + lead.x, L.v, R9 + lv, lv, el === 'earth' && lv > 1); R.el.ring(L.w, L.x + lead.x, L.v, R9 + 3, 0.6, 1); if (bolt && lv > 1) R.el.strike(me, L.w, L.x + lead.x, L.v, 0.05, 0.1 + 0.05 * lv, { R: R9 + lv }); }
      if (e.t > T + 0.25) { done(); return true; } return false;
    };
  }
  sweep(P, rad) {
    const g = this.g; for (const it of g.items) { if (it.dead || it.pulled || it.mesh.position.distanceTo(P) > rad + 2) continue; if (it.type === 'star' || it.type === 'orb') it.pulled = true; else if (it.type === 'rock') { it.dead = true; it.mesh.visible = false; this.burst(it.mesh.position.clone(), 30, 6); g.ui.toast('Камень разбит'); } }
    g.race.surge?.hit(P, rad);
  }
  // след по всему пути: вода оставляет течение (по своему катишься быстрее), огонь жар, молния ток.
  // Дальше работают реакции игры: жар на льду даёт пар, ток в воде бьёт соперников.
  trailOn(W, k, lx, lv) {
    const R = this.g.race, n = W.length, s = Math.min(n - 1, k * n - 1); if (s < 0) return; const i = s | 0, u = s - i, a = W[i], c = W[Math.min(n - 1, i + 1)], x = a.x + (c.x - a.x) * u + lx, v = a.v + (c.v - a.v) * u, w = a.w;
    const [ch, val] = { water: ['U', 0.85], fire: ['T', 0.9], bolt: ['Q', 0.9], earth: [null, 0] }[this.el]; if (ch) R.field.paint(w, x, v, 7 + 2 * lv, 0.13, ch, val, R.me.ix);
    if (this.el === 'water' && R.field.at(w, x, v).T > 0.3) { R.field.calm(w, x, v, 14, 0.3, 'T', 0); R.field.paint(w, x, v, 14, 0.3, 'S', 0.9, R.me.ix); R.rx.meet('steam', R.me.ix, R.me.ix, this.g.r.pos); }
  }
  // равновесие: ровный ход держит воду, резкие виражи, удары и полёт расплёскивают
  balance(dt) {
    const g = this.g, R = g.race, r = g.r;
    if (!this.bar) { this.bar = document.createElement('div'); this.bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:220px;height:8px;border-radius:6px;background:rgba(6,30,45,.55);overflow:hidden;pointer-events:none;z-index:5;display:none'; this.fill = this.bar.appendChild(document.createElement('div')); this.fill.style.cssText = 'height:100%;width:100%'; const t = this.bar.appendChild(document.createElement('div')); t.textContent = 'РАВНОВЕСИЕ'; document.body.appendChild(this.bar); this.cap = document.createElement('div'); this.cap.textContent = 'равновесие'; this.cap.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);color:#cdeefa;font:600 11px system-ui;letter-spacing:.08em;text-transform:uppercase;text-shadow:0 1px 3px #000;pointer-events:none;z-index:5;display:none'; document.body.appendChild(this.cap); }
    const show = !!(R.on && R.go && !R.over && !R.les);
    if (!this.panel) { const d = (this.panel = document.createElement('div')); d.style.cssText = 'position:fixed;right:14px;top:50%;transform:translateY(-50%);width:210px;padding:10px 12px;border-radius:14px;background:rgba(4,20,36,.62);border:1px solid rgba(120,220,255,.35);color:#e6f8ff;font:600 13px system-ui;pointer-events:none;z-index:5;display:none'; d.innerHTML = '<div style="color:#7ff0ff;letter-spacing:.08em;font-size:11px;margin-bottom:6px">СПОСОБНОСТИ · ЛКМ левая рука · ПКМ правая</div>' + [['side', '← →', 'удар вбок'], ['lift', '↑', 'по центру: волна поднимает'], ['guard', '↕', 'сбоку: стенка'], ['shield', '◯', 'вокруг себя: щит'], ['wall', '⩘', 'зигзаг: гора'], ['mass', '●', 'держать: провал'], ['jet', '↝', 'любой путь: поток']].map(([k, ic, t]) => `<div data-k="${k}" style="display:flex;gap:8px;padding:3px 6px;border-radius:8px"><b style="width:30px;color:#7ff0ff">${ic}</b><span>${t}</span></div>`).join('') + '<div style="color:#ff9ae8;font-size:11px;margin:8px 0 2px">ОБЕ КНОПКИ РАЗОМ</div><div>→ цунами · ◯ купол<br>⩘ дракон · ● море расступается</div>'; document.body.appendChild(d); }
    this.lookT = this.on || (this.stat.cast < 3 && R.t < 24) ? 1.4 : Math.max(0, (this.lookT || 0) - dt); const tch = this.teach && this.teach.on; this.panel.style.display = show && !tch && this.lookT > 0 && innerWidth > 800 ? '' : 'none'; // список приёмов виден, пока рисуешь жест, и в начале гонки, пока приёмы не пробовал
    if (show) { const now = this.on ? this.list() : []; for (const q of this.panel.querySelectorAll('[data-k]')) q.style.background = now.includes(q.dataset.k) ? 'rgba(127,240,255,.28)' : ''; const P = R.me.pow; if (P) P.e = Math.min(1, P.e + 0.06 * dt); }
    this.bar.style.display = this.cap.style.display = show && (this.bal ?? 1) < 0.72 ? '' : 'none'; if (!show) { this.bal = 1; return; }
    const hard = Math.min(1, Math.abs(r.thv || 0) / 2.8), aim = clamp(1 - hard * 0.45 - (r.wob || 0) * 0.7 - (r.state === 'air' ? 0.25 : 0), 0, 1);
    this.bal += (aim - this.bal) * Math.min(1, dt * (aim < this.bal ? 2.6 : 0.9));
    this.fill.style.width = (this.bal * 100).toFixed(0) + '%'; this.fill.style.background = this.bal > 0.6 ? '#5ee0c0' : this.bal > 0.35 ? '#ffd166' : '#ff6b5a';
    
  }
  reach(lv) { return REACH[lv - 1] * (0.75 + 0.25 * this.bal); }
  whip(me, P, speed, lv, dt) {
    this.sweep(P, 2 + lv * 0.5); if (speed < 9) return; const R = this.g.race, now = this.g.t;
    for (const f of R.foes) { if (f.out || f.done || f.air || f.pos.distanceTo(P) > 3 + lv * 0.7 || now - (this.whipAt.get(f) ?? -9) < 1.2) continue; this.whipAt.set(f, now); if (this.strike(f, 0.07 + 0.04 * lv, 0.6, { sky: true })) { this.burst(f.pos.clone(), 30, 5); me.pow.e = Math.max(0, me.pow.e - 0.04); } }
  }
  // щит: два водяных жгута ходят кругом, удары и обвалы не берут
  shield(e) {
    const g = this.g, R = g.race, me = R.me, { lv } = e, dur = 1.8 + lv * 0.8, A = [this.take(), this.take()], got = new Set();
    A.forEach((q) => { if (q) { q.busy = true; q.reset(V3()); } }); this.burst(me.pos.clone(), 50 + lv * 25, 4 + lv); g.ui.toast('Щит');
    return (dt) => {
      const u = e.t / dur; if (u >= 1) { A.forEach((q) => q && (q.busy = false, q.m.visible = false)); return true; }
      me.fx.inv = Math.max(me.fx.inv, 0.15); g.r.inv = Math.max(g.r.inv, 0.15);
      A.forEach((q, k) => { if (!q) return; for (let i = 0; i < N; i++) { const s9 = i / (N - 1), an = e.t * 7 + k * Math.PI - s9 * 3.6, r = 3.2 + lv * 0.4; q.P[i].set(Math.cos(an) * r, 1.4 + s9 * (1.2 + lv * 0.4) + Math.sin(an * 2) * 0.25, Math.sin(an) * r); } q.u.uA.value = 1 - clamp((u - 0.8) / 0.2, 0, 1); this.show(q, me.pos, 0.75 + 0.18 * lv, g.t); });
      this.sweep(me.pos, 4 + lv); for (const f of R.foes) if (!got.has(f) && !f.out && !f.air && f.pos.distanceTo(me.pos) < 4.5 + lv) { got.add(f); if (this.strike(f, 0.1 + 0.05 * lv, 0.7, { spin: true })) this.burst(f.pos.clone(), 40, 6); }
      return false;
    };
  }
  terrain(w, x, lv, dh, name) {
    const g = this.g, R = g.race, me = R.me, rad = 26 + lv * 8, T = 4.5 + lv; if (!w.pr || !R.shape) return;
    R.shape.add(w, x, rad, dh, T, 0.5); g.ui.toast(name); g.shake = Math.max(g.shake, 0.35 + 0.15 * lv); g.audio.noise(dh > 0 ? 120 : 500, dh > 0 ? 500 : 60, 1.4, 0.7, 'lowpass');
    for (let i = 0; i < 90 + lv * 50; i++) { const P = frame(w, x + R1() * rad * 1.2, R0(), this.F).P; g.scn.spray(P.x, P.y + 1, P.z, w.speed * 0.7 + R1() * 8, 5 + R0() * 12, CZ + R1() * 8, 0.4 + R0() * 0.9, 1.2, this.S.spray, 0.85, 11, 0.3); }
    const got = new Set(); this.fx.push({ t: 0, step: null, f: 'zone', zone: (dt, t) => {
      for (const f of R.foes) if (!got.has(f) && !f.out && !f.done && !f.air && f.w === w && Math.abs(f.x - x) < rad * 0.8) { got.add(f); if (this.strike(f, 0.2 + 0.08 * lv, 1 + 0.3 * lv, { spin: true, sky: true })) { this.burst(f.pos.clone(), 50, 8); g.ui.toast(`${f.d.name}: ${dh > 0 ? 'врезался в гору' : 'провалился'}`); } }
      return t > T - 1; } });
  }
  // на какой стороне экрана кто: -1 слева, 1 справа
  sideOf(P) { const g = this.g, A = this.v9.copy(g.race.me.pos).project(g.cam).x, B = V3().copy(P).project(g.cam); return B.z > 1 ? 0 : Math.sign(B.x - A) || 1; }
  // в кого полетит волна: ближайший с той стороны, куда ведёшь, а если там пусто, просто ближайший
  pickSide(dir) { const R = this.g.race; let a = null, b = null, da = 130, db = 130; for (const f of R.foes) { if (f.out || f.done) continue; const d = f.pos.distanceTo(R.me.pos); if (d < db) { db = d; b = f; } if (d < da && this.sideOf(f.pos) === dir) { da = d; a = f; } } return a || b; }
  side(e) {
    const g = this.g, R = g.race, me = R.me; const foe = this.pickSide(e.dir);
    if (!foe) g.ui.toast('Рядом никого'); else if (foe.d.net) g.net.send({ t: 'atk' });
    const lv = e.lv, W = this.walls.find((q) => !q.busy) || this.walls[0], q = W.m.geometry.attributes.position, cr = V3().setFromMatrixColumn(g.cam.matrixWorld, 0), zs = Math.sign(cr.z * e.dir) || e.dir;
    const free = V3(10, 0, zs * (20 + lv * 7)), D = V3(), C = V3(), d = V3(), s9 = V3(), T = clamp((foe ? foe.pos.distanceTo(me.pos) : free.length()) / 45, 0.4, 0.95); let hit = false; W.busy = true;
    g.audio.noise(160, 900, T + 0.4, 0.6, 'lowpass'); this.burst(me.pos.clone(), 40 + lv * 30, 5 + lv);
    return (dt) => {
      const u = e.t / T; if (u >= 1.55) { W.busy = false; W.m.visible = false; return true; }
      const k = Math.min(1, u); if (foe && !foe.out) D.copy(foe.pos).sub(me.pos); else D.copy(free);
      C.copy(me.pos).addScaledVector(D, 0.45 * k + 0.55 * k * k); C.y = Math.max(g.wet(C.x, C.z), C.y - 3);
      d.set(D.x, 0, D.z).normalize(); s9.set(-d.z, 0, d.x);
      const fade = u < 1 ? 1 : clamp(1 - (u - 1) / 0.55, 0, 1), H = (4 + lv * 2.4) * (0.35 + 0.65 * k) * fade, wide = (10 + lv * 4) * (0.5 + 0.5 * k);
      for (let j = 0; j <= 10; j++) for (let i = 0; i <= 36; i++) {
        const s = i / 36, h = j / 10, off = (s - 0.5) * wide, arc = Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * s)), 0.6), hh = H * arc * (0.86 + 0.14 * Math.sin(s * 15 - g.t * 11));
        const fw = h * h * hh * 0.85 - off * off / wide * 0.7; /* гребень загибается вперёд, края отстают */
        q.setXYZ(j * 37 + i, C.x + s9.x * off + d.x * fw, C.y - 0.8 + hh * h * (1.55 - 0.55 * h), C.z + s9.z * off + d.z * fw);
      }
      q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = fade;
      for (let i = 0; i < dt * 220 * fade; i++) { const off = R1() * wide * 0.5; g.scn.spray(C.x + s9.x * off + d.x * H * 0.8, C.y + H * (0.7 + R0() * 0.4), C.z + s9.z * off + d.z * H * 0.8, me.V + d.x * 9 + R1() * 4, 2 + R0() * 7, CZ + d.z * 9 + R1() * 3, 0.15 + R0() * 0.35, 0.8, this.S.spray, 0.85, 10, 0.3); }
      if (k >= 1 && !hit) { hit = true; this.burst(C.clone(), 90 + lv * 50, 9 + lv * 2); this.sweep(C, 6 + lv); if (foe && !foe.d.net && !foe.out && Math.hypot(foe.pos.x - C.x, foe.pos.z - C.z) < 9 + lv * 2) this.strike(foe, 0.2 + 0.06 * lv, 1.3 + 0.4 * lv, { spin: true, sky: true, force: true }); }
      return false;
    };
  }
  // волна под доской: горб воды и подброс
  lift(e) {
    const g = this.g, R = g.race, me = R.me, { lv } = e, A = [this.take(), this.take()]; A.forEach((q) => { if (q) { q.busy = true; q.reset(V3(0, -3, 0)); } });
    if (me.w.pr) R.shape.add(me.w, me.x + 16, 24, 0.22 + 0.1 * lv, 3.5, 0.35);
    if (g.r.state === 'water') g.launch(g.F, true, 0.5 + 0.2 * lv, 8 + 3 * lv); else {
      // в воздухе воде не от чего толкать: один раз за полёт она раскрывается крыльями и заново отрывает доску, скорости не складываются
      const a = g.r.air; if (!a || a.wing) { g.ui.toast('Крылья уже раскрыты. Коснись воды'); A.forEach((q) => { if (q) { q.busy = false; q.m.visible = false; } }); return () => true; }
      a.wing = g.t; g.r.vel.y = Math.max(g.r.vel.y, 6 + 1.5 * lv); a.t = Math.max(a.t, 0.13); if (!a.back && !a.hop) g.solve();
    }
    g.r.inv = Math.max(g.r.inv, 1.2); me.fx.inv = Math.max(me.fx.inv, 1.2); R.boost(me, 0.1 + 0.04 * lv, 1.4); this.burst(me.pos.clone(), 70 + lv * 40, 7 + lv * 2); g.ui.toast('Волна подняла');
    return (dt) => {
      const u = e.t / 1.3; if (u >= 1) { A.forEach((q) => q && (q.busy = false, q.m.visible = false)); return true; }
      A.forEach((q, k) => { if (!q) return; for (let i = 0; i < N; i++) { const s = 1 - i / (N - 1), an = s * 7 - e.t * 9 + k * Math.PI, r = 1 + (1 - s) * (2.4 + lv * 0.5); q.P[i].set(Math.cos(an) * r - (1 - s) * 2, -0.6 - (1 - s) * (5 + lv * 2) * Math.min(1, u * 3), Math.sin(an) * r); } q.u.uA.value = 1 - u * u; this.show(q, me.pos, 0.7 + 0.15 * lv, g.t); });
      return false;
    };
  }
  // вертикальная стенка сбоку: держит удар с этой стороны
  wallUp(e) {
    const g = this.g, R = g.race, me = R.me, { lv } = e, dur = 2.2 + lv * 0.9, W = this.walls.find((q) => !q.busy) || this.walls[0]; W.busy = true;
    const cr = V3().setFromMatrixColumn(g.cam.matrixWorld, 0), zs = Math.sign(cr.z * e.dir) || e.dir, H = 3.6 + lv * 1.4, q = W.m.geometry.attributes.position; this.guard = { dir: e.dir, till: g.t + dur, at: g.t }; g.ui.toast(e.dir < 0 ? 'Стенка слева' : 'Стенка справа'); this.burst(me.pos.clone().add(V3(2, 0, zs * 3.4)), 50, 6);
    return (dt) => {
      const u = e.t / dur; if (u >= 1) { W.busy = false; W.m.visible = false; return true; }
      const up = Math.min(1, e.t * 6) * (1 - clamp((u - 0.8) / 0.2, 0, 1)), P = me.pos;
      for (let j = 0; j <= 10; j++) for (let i = 0; i <= 36; i++) { const s = i / 36, h = j / 10, hh = H * up * (0.8 + 0.2 * Math.sin(s * 13 + g.t * 7)) * Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * s)), 0.35); q.setXYZ(j * 37 + i, P.x - 5 + 14 * s, P.y - 1 + h * hh, P.z + zs * (2.8 + 3 * (1 - s) + Math.sin(s * 9 + h * 5 - g.t * 8) * 0.25 + h * h * 1.8)); }
      q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = up * 0.8;
      for (let i = 0; i < dt * 50; i++) g.scn.spray(P.x - 5 + R0() * 14, P.y + H * up * 0.9, P.z + zs * 3, me.V, 1 + R0() * 3, CZ, 0.1 + R0() * 0.2, 0.5, this.S.spray, 0.85, 9, 0.2);
      return false;
    };
  }
  // соперники бьют водой сбоку: есть время поставить стенку с той стороны или щит
  duel(dt) {
    const g = this.g, R = g.race, me = R.me; if (R.wild?.on || !R.on || !R.go || R.over || R.les) { this.th = null; this.thWait = 5; return; }
    const t = this.th;
    if (!t) {
      if (R.ev && R.ev.id === 'duo') return; if ((this.thWait = (this.thWait ?? 5) - dt) > 0 || g.r.state !== 'water') return;
      const L = R.foes.filter((f) => !f.out && !f.done && f.pos.distanceTo(me.pos) < 70); if (!L.length) return;
      this.init(); this.dress('water'); const V9 = R.riv.duel, f = V9 && L.includes(V9.f) ? V9.f : L[R0() * L.length | 0], q = this.take(); if (!q) return; q.busy = true; q.reset(V3()); const dir = this.sideOf(f.pos) || (R0() < 0.5 ? -1 : 1);
      this.th = { f, q, dir, t: 0, from: f.pos.clone().sub(me.pos) }; g.ui.toast(`${f.d.name} бьёт ${dir < 0 ? 'слева' : 'справа'}: ставь стенку!`); R.emit('duel', { name: f.d.name }); g.audio.noise(500, 2400, 1.5, 0.3, 'bandpass'); return;
    }
    t.t += dt; const k = Math.min(1, t.t / 1.8), head = V3().copy(t.from).multiplyScalar(1 - k * k); head.y += 1.2 + Math.sin(Math.PI * k) * 5;
    t.q.follow(head, dt); t.q.u.uA.value = 1; this.show(t.q, me.pos, 1.5, g.t); this.th.head = head; if (R0() < dt * 120) { const H9 = head.clone().add(me.pos); g.scn.spray(H9.x, H9.y, H9.z, me.V + R1() * 8, R1() * 8, CZ + R1() * 8, 0.2 + R0() * 0.3, 0.6, this.S.spray, 0.85, 8, 0); }
    if (k < 1) return;
    const G = this.guard, blocked = (G && G.till > g.t && G.dir === t.dir) || g.r.inv > 0 || me.fx.inv > 0; t.q.busy = false; t.q.m.visible = false; this.th = null; this.thWait = R.riv.duel || (R.riv.heart && R.riv.heart.who === me) ? 2.6 + R0() * 1.6 : 4 + R0() * 3; this.burst(me.pos.clone(), 50, 6);
    g.net?.flash(!!blocked); if (t.net) { g.net.send({ t: 'res', ok: blocked ? 1 : 0 }); if (!blocked) g.net.mark(1); } if (blocked) { this.stat.block = (this.stat.block || 0) + 1; g.score += 250 * g.mult; g.ui.toast('Отбил!'); g.audio.ring(); R.cast.want('guard'); }
    else { this.stat.took = (this.stat.took || 0) + 1; R.emit('struck', { who: me, by: t.f }); g.r.inv = 1.2; me.fx.inv = 1.2; g.r.V *= 0.68; g.r.wob = 1; g.mult = Math.max(1, g.mult - 1); g.shake = 0.8; this.bal = Math.min(this.bal, 0.3); g.ui.toast('Пропустил удар'); g.audio.thud(); R.cast.want('hurt', { он: t.f.d.name }); }
  }
  chain(from, n, got, k) { const R = this.g.race; let a = from; for (let i = 0; i < n; i++) { let b = null, d = 34; for (const f of R.foes) if (!got.has(f) && !f.out && !f.done) { const l = f.pos.distanceTo(a.pos); if (l < d) { d = l; b = f; } } if (!b) break; got.add(b); const P = a.pos.clone(), Q = b.pos; R.el.bolt(() => P, () => Q, 0.45, 1.2); this.strike(b, k, 0.8, { sky: true }); a = b; } }

  // слабый удар рукой: короткий плеск рядом с доской
  jab() {
    if (!this.usable() || this.jabT > 0) return false; this.init(); const g = this.g, R = g.race, me = R.me; this.dress(me.pow.el); this.jabT = 0.6; g.kit.act('throwP', 0.3); g.audio.splash(0.35);
    for (let i = 0; i < 26; i++) g.scn.spray(me.pos.x + 1.5 + R0(), me.pos.y + 1 + R0(), me.pos.z + R1(), me.V + 5 + R0() * 9, 1 + R0() * 4, CZ + R1() * 4, 0.1 + R0() * 0.18, 0.5, this.S.spray, 0.9, 10, 0);
    for (const q of R.foes) if (!q.out && !q.done && q.pos.distanceTo(me.pos) < 6) this.strike(q, 0.1, 0.5, {});
    return true;
  }
  strike(q, k, T, o) { const R = this.g.race; if (q.mob) { const ok = R.wild.hit(q, k, o || {}, this.now || 'whip'); if (ok) this.stat.hit++; return ok; } if (q.d.net) { if (q.out || q.done) return false; this.g.net.send({ t: 'hit', k }); this.burst(q.pos.clone(), 90, 8); this.stat.hit++; return true; } if (q.out || q.done || (!o.force && R.chg.guard(q, R.me))) return false; if (q.ch) R.chg.break(q, R.me); R.rx.hit(q, k * this.S.hit, T, R.me.ix, o); this.stat.hit++; if (R.t - (q.st9 ?? -9) > 0.8) { q.st9 = R.t; R.emit('struck', { who: q, by: R.me }); } this.knock(q, k); (this.g.impact ||= new Impact(this.g)).hit('#ff2b3d', 1);
    if (this.el === 'bolt') { const P0 = R.me.pos.clone(); P0.y += 1.4; R.el.bolt(() => P0, () => q.pos, 0.28, 1.3); } return true; }
  knock(q, k) { const g = this.g; if (!q.air) q.lift(0.9 + k * 2.5, 3 + k * 22, true); q.r.V *= 1 - Math.min(0.4, k * 1.3); q.splash(120); this.burst(q.pos.clone(), 110, 9); g.score += Math.round(2000 * k) * g.mult; g.ui.toast(`СБИТ: ${q.name}!`); g.shake = Math.max(g.shake, 0.5); g.audio.thud(); g.audio.splash(1); }
  // след стихии на воде: огонь греет, молния заряжает, земля оставляет камень
  mark(w, x, v, r, lv, stone) { const R = this.g.race; if (this.S.paint) R.field.paint(w, x, v, r + 2, 0.16, this.S.paint, 0.9, R.me.ix); if (stone && this.S.rock) R.stones.raise(w, x, v, 0.45 + 0.15 * lv, { T: 4 + lv, own: R.me }); }
  burst(P, n, up) { const g = this.g; n = Math.round(n * 1.6); up *= 1.2; for (let i = 0; i < n; i++) { const a = R0() * 6.28, k = R0() * up; g.scn.spray(P.x + Math.cos(a), P.y + 0.5, P.z + Math.sin(a), Math.cos(a) * k + 9, 3 + R0() * up * 1.4, CZ + Math.sin(a) * k, 0.15 + R0() * 0.55, 1.2, i % 3 ? this.S.spray : null, 0.85, 11, 0.4); } g.audio.at(P, () => g.audio.splash(1)); g.shake = Math.max(g.shake, 0.7 * clamp(1 - P.distanceTo(g.r.pos) / 70, 0, 1)); }

  step(dt) {
    this.balance(dt); if (!(this.g.race.ev && this.g.race.ev.id === 'duo')) (this.teach ||= new Teach(this.g, this.g.race)).step(); this.duel(dt); if (!this.hand) return; const g = this.g, R = g.race; this.rocks.count = 0; this.rocks.visible = false; this.uT.value = g.t; this.jabT -= dt; g.impact?.step(dt);
    if (this.ink && this.held().length) this.ink.getContext('2d').clearRect(0, 0, this.ink.width, this.ink.height);
    for (const slot of this.held()) { this.use(slot); const a = this.on;
    if (a) {
      const me = R.me;
      if (!this.usable() || me.ch !== a.ch || g.aim.on) { if (me && me.ch === a.ch) R.chg.end(me); this.close(); this.burst(this.hand.P[0].clone().add(me.pos), 30, 5); this.hand.busy = false; this.hand.m.visible = false; }
      else {
        a.t += dt;
        if (me.pow.e > 0.02) { me.pow.e -= DRAIN * dt; a.k = Math.min(1, a.k + dt * (R.zone ? R.zone.charge : 1) / LV[2]); }
        const lv = a.k >= 1 ? 3 : a.k >= LV[1] / LV[2] ? 2 : 1; if (lv !== a.lv) { a.lv = lv; g.audio.ring(); g.kick = Math.max(g.kick || 0, 0.2 * lv); } me.ch.k = a.k; me.ch.hx = clamp((a.cur.x - a.o.x) * 3.2, -1, 1); me.ch.hy = clamp((a.cur.y - a.o.y) * 3.2, -1, 1);
        // рука ведёт воду: куда показываешь, туда она и идёт, но не дальше досягаемости
        const reach = this.reach(a.lv), T9 = this.trail[this.trail.length - 1], [nx, ny] = this.ndc(T9), pk = g.aim.pick(nx, ny, {});
        const goal = pk && pk.w ? frame(pk.w, pk.x, pk.v, this.F).P.clone().sub(me.pos) : V3(reach * 0.7, 2, nx * 12);
        const flat = Math.hypot(goal.x, goal.z); if (flat > reach) goal.multiplyScalar(reach / flat); goal.y = clamp(goal.y, -4, 14) + 1.6 + Math.sin(g.t * 2.7) * 0.3;
        if (this.held().length > 1) goal.z += slot.btn === 0 ? -3 : 3; const was = V3().copy(this.head || goal); (this.head ||= goal.clone()).lerp(goal, 1 - Math.exp(-11 * dt)); goal.copy(this.head); const speed = was.distanceTo(this.head) / Math.max(dt, 1e-3);
        this.whip(me, this.head.clone().add(me.pos), speed, a.lv, dt);
        const palm = V3(0, 1.25, 0), Bn = g.rig.bones; if (Bn && Bn.hF) { Bn[slot.btn === 0 ? 'hF' : 'hB'].getWorldPosition(palm); palm.sub(me.pos); if (palm.length() > 3) palm.set(0, 1.25, 0); } me.ch.fp = g.fp;
        /* вода поднимается от доски сбоку, а не из-за спины: героя не закрывает */ this.hand.rise(goal, V3(0.9, -1.1, (slot.btn === 0 ? -1 : 1) * (1.2 + Math.sin(g.t * 1.7) * 0.4)), palm, a.lv, g.t, dt); this.show(this.hand, me.pos, 0.13 + 0.07 * a.lv + 0.06 * a.k, g.t);
        if (this.el === 'bolt' && R0() < dt * 14) { const P0 = palm.clone().add(me.pos), P1 = this.hand.P[(R0() * 20) | 0].clone().add(me.pos); R.el.bolt(() => P0, () => P1, 0.1, 0.45 + 0.2 * a.lv); }
        for (let i = 0; i < dt * 26 * a.lv; i++) { const q = this.hand.P[(R0() * N) | 0]; g.scn.spray(me.pos.x + q.x + R1() * 0.6, me.pos.y + q.y + R1() * 0.6, me.pos.z + q.z + R1() * 0.6, me.V + R1() * 3, R1() * 3, CZ + R1() * 3, 0.06 + R0() * 0.1, 0.5, this.S.spray, 0.8, 7, 0); }
        const list = this.list(); this.tag.innerHTML = `${list.map((f) => this.S.names[f] || FORMS[f]).join(' → ')} · ${'I'.repeat(a.lv)}<br><small style="opacity:.75">отпусти — полетит по линии</small>`;
        this.draw(a, list);
        const q = this.fl; if (q) { const L = a.stroke[a.stroke.length - 1], d = this.last9 ? Math.hypot(L.x - this.last9.x, L.y - this.last9.y) / dt : 0; this.last9 = L; q.v += (Math.min(1, d * 0.7) - q.v) * Math.min(1, dt * 9); const T = g.audio.ctx.currentTime; q.F.Q.value = this.S.q; q.F.frequency.setTargetAtTime(this.S.f + 260 * a.lv + 1500 * q.v, T, 0.05); q.G.gain.setTargetAtTime(0.06 + 0.07 * a.k + 0.22 * q.v, T, 0.05); }
      }
    }
    this.keep(); }
    const wdt = g.wdt ?? dt;
    for (const e of this.fx) { e.t += wdt; if (e.t < 0) continue; this.now = e.f; if (!e.step) e.step = this.start(e); if (e.step(wdt)) e.dead = true; } this.now = null;
    if (this.fx.some((e) => e.dead)) this.fx = this.fx.filter((e) => !e.dead);
  }
  reset() { this.th = null; this.guard = null; this.thWait = 5; if (!this.hand) return; this.cancel(); this.fx = []; for (const s of this.pool) { s.busy = false; s.m.visible = false; } for (const w of this.walls) { w.busy = false; w.m.visible = false; } this.rocks.visible = false; }

  // каждая форма возвращает функцию шага; true = закончилась
  start(e) {
    if (e.f === 'zone') return (dt) => e.zone(dt, e.t);
    if (e.f === 'tsunami') return tsunami(this, e); if (e.f === 'dome') return dome(this, e); if (e.f === 'dragon') return dragon(this, e); if (e.f === 'part') return part(this, e);
    const g = this.g, R = g.race, me = R.me, { lv, pw, tg } = e, w = tg.w, F = this.F, sp = () => w.speed * 0.85, el = this.el;
    if (e.f === 'rise' && el !== 'water') { // каждая стихия разгоняется по-своему
      this.burst(me.pos.clone(), 30 + lv * 30, 4 + lv * 2);
      if (el === 'earth') { SPELLS.e1(R.el, { who: me, w: me.w, x: me.x, v: me.r.v, p: (0.6 + 0.3 * lv) * pw, L: lv, k: 1 }); return () => true; }
      if (el === 'bolt') { me.V += me.w.speed * 0.14 * lv * pw; R.boost(me, 0.12 + 0.05 * lv, 0.8); const P0 = me.pos.clone(); return (dt) => { if (R0() < dt * 30) R.el.bolt(() => P0, () => me.pos, 0.16, 1); return e.t > 0.5 + lv * 0.15; }; }
      me.V += me.w.speed * 0.08 * lv * pw; R.boost(me, 0.14 + 0.06 * lv * pw, 1.2 + lv * 0.5); return (dt) => { R.el.jet(me, 60 + 40 * lv); if (R0() < dt * 8) R.field.paint(me.w, me.x - 3, me.r.v, 5, 0.1, 'T', 0.5, me.ix); return e.t > 1 + lv * 0.4; };
    }
    if (e.f === 'wall' && el === 'earth') { // настоящие камни поперёк волны: огибай или разбейся
      const n = 2 + lv, span = 0.16 + 0.1 * lv; for (let i = 0; i < n; i++) R.stones.raise(w, tg.x + (i % 2) * 1.5, clamp(tg.v - span + 2 * span * i / (n - 1), 0.05, 0.92), 0.55 + 0.12 * lv, { T: 4 + lv, own: me });
      for (const f of R.foes) if (!f.air && f.w === w && Math.abs(f.x - tg.x) < 6 && Math.abs(f.r.v - tg.v) < span) this.strike(f, 0.14 + 0.08 * lv, 0.9, { spin: true }); return () => true; }
    if (e.f === 'rise') {
      const s = R.shape.add(me.w, me.x + 8, 20 + lv * 7, 0.05 + 0.055 * lv, 2.2 + lv); if (s) s.at = () => me.x + 8;
      R.boost(me, 0.08 + 0.06 * lv * pw, 1.4 + lv); R.el.cover(me.w, me.x + 8, 20 + lv * 7, me.ix);
      const A = [this.take()], B = () => A.forEach((q) => q && (q.busy = false, q.m.visible = false)); if (A[0]) A[0].busy = true; A.push(this.take()); if (A[1]) A[1].busy = true; A.forEach((q) => q && q.reset(V3()));
      this.burst(me.pos.clone(), 40 + lv * 40, 4 + lv * 3);
      return (dt) => { const k = e.t / (1.1 + lv * 0.3); if (k >= 1) { B(); return true; } A.forEach((q, i) => { if (!q) return; const side = i ? 1 : -1, H = (7 + lv * 5.5) * Math.sin(Math.PI * Math.min(1, k * 1.1)), goal = V3(-8 + 20 * k, H, side * (3 + lv * 1.4) * (1 - k * 0.55)); q.follow(goal, dt); q.u.uA.value = 1 - k * k; this.show(q, me.pos, 0.55 + 0.45 * lv, g.t); }); return false; };
    }
    if (e.f === 'wall' && !e.hill) { e.hill = true; this.terrain(w, tg.x, lv, 0.3 + 0.16 * lv, 'Гора воды'); }
    if (e.f === 'mass' && !e.hill) { e.hill = true; this.terrain(w, tg.x, lv, -(0.28 + 0.13 * lv), 'Провал'); }
    if (e.f === 'wall') {
      const W = this.walls.find((q) => !q.busy) || this.walls[0]; W.busy = true; let x = tg.x, life = 1.8 + lv * 0.7; const span = 0.22 + 0.13 * lv, v0 = clamp(tg.v - span, 0, 1), v1 = clamp(tg.v + span, 0, 1), H = (3.5 + lv * 3.2) * Math.min(1.3, pw), hit = new Set(), q = W.m.geometry.attributes.position;
      const base = Array.from({ length: 37 }, () => V3()); this.burst(frame(w, x, tg.v, F).P.clone(), 50 + lv * 30, 4 + lv * 2);
      return (dt) => {
        x += w.speed * 0.72 * dt; const k = e.t / life; if (el === 'bolt' && R0() < dt * 26) { const i = (R0() * 37) | 0, A = base[i].clone(), B = A.clone(); B.y += H; R.el.bolt(() => A, () => B, 0.14, 1.1); }
        if (el !== 'water' && R0() < dt * 5) this.mark(w, x, v0 + (v1 - v0) * R0(), 4, lv); if (k >= 1) { W.busy = false; W.m.visible = false; return true; }
        const up = Math.min(1, e.t * 4) * (1 - clamp((k - 0.78) / 0.22, 0, 1));
        for (let i = 0; i <= 36; i++) base[i].copy(frame(w, x, v0 + (v1 - v0) * i / 36, F).P);
        for (let j = 0; j <= 10; j++) for (let i = 0; i <= 36; i++) { const s = i / 36, h = j / 10, B = base[i], hh = H * up * (0.72 + 0.28 * Math.sin(s * 11 + g.t * 5)) * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * s)), 0.45); q.setXYZ(j * 37 + i, B.x - h * h * H * 0.45 + Math.sin(s * 17 + h * 6 - g.t * 8) * 0.25, B.y - 0.3 + h * hh, B.z); }
        q.needsUpdate = true; W.m.geometry.computeVertexNormals(); W.m.visible = true; W.u.uA.value = Math.min(1, up * 1.4) * (el === 'bolt' ? 0.3 : 1);
        for (let i = 0; i < dt * 110 * up; i++) { const B = base[(R0() * 37) | 0]; g.scn.spray(B.x - H * 0.35, B.y + H * up * (0.6 + R0() * 0.4), B.z, sp() + R1() * 3, R0() * 4, CZ + R1() * 2, 0.12 + R0() * 0.25, 0.8, this.S.spray, 0.85, 10, 0.3); }
        for (const f of R.foes) if (!hit.has(f) && !f.air && base.some((B) => Math.abs(B.x - f.pos.x) < 3 && Math.hypot(B.z - f.pos.z, B.y - f.pos.y) < 2.5)) { hit.add(f); if (this.strike(f, 0.16 + 0.1 * lv * pw, 0.8 + 0.4 * lv, { spin: lv > 1 })) this.burst(f.pos.clone(), 60, 7); }
        return false;
      };
    }
    if (e.f === 'shield') return this.shield(e);
    if (e.f === 'side') return this.side(e);
    if (e.f === 'lift') return this.lift(e);
    if (e.f === 'guard') return this.wallUp(e);
    if (e.f === 'jet') return this.path(e);
    if (e.tg && e.tg.w && e.f !== 'rise') this.sweep(frame(e.tg.w, e.tg.x, e.tg.v, this.F).P.clone(), 9);
    // вихрь и глыба летят из руки
    const q = this.take(); if (q) { q.busy = true; q.P.forEach((p, i) => p.copy(e.from[i])); }
    const done = () => { if (q) { q.busy = false; q.m.visible = false; } };
    const P0 = me.pos.clone(), O = e.from[0].clone().add(P0), T = (e.f === 'mass' ? 0.95 : 0.5) * this.S.T; let x = tg.x, hitAt = 0; const at = V3(), got = new Set();
    return (dt) => {
      const foe = tg.foe && !tg.foe.out && !tg.foe.done ? tg.foe : null; x += sp() * dt; const C = foe ? foe.pos : frame(w, x, tg.v, F).P, k = Math.min(1, e.t / T);
      if (k < 1) {
        at.lerpVectors(O.clone().add(V3(me.pos.x - P0.x, 0, me.pos.z - P0.z).multiplyScalar(1 - k)), C, k * k * (3 - 2 * k)); at.y += Math.sin(Math.PI * k) * (e.f === 'mass' ? 10 + lv * 4 : 2 + lv);
        if (e.f === 'mass') { const r = 0.6 + lv * 0.55, ph = e.t * 17; at.x += Math.cos(ph) * r; at.z += Math.sin(ph) * r; at.y += Math.sin(ph * 1.7) * r * 0.7; }
        if (q) { q.follow(at, dt); q.u.uA.value = 1; this.show(q, V3(), (e.f === 'mass' ? 1.1 + 0.75 * lv : 0.42 + 0.34 * lv) * Math.min(1.25, pw), g.t); }
        return false;
      }
      if (!hitAt) {
        hitAt = e.t; const R9 = e.f === 'mass' ? 4 + lv * 2.2 : e.f === 'vortex' ? 3 + lv * 1.8 : 2.5 + lv; this.burst(C.clone(), (e.f === 'mass' ? 90 : 40) + lv * 30, 4 + lv * 3); R.el.ring(w, x, tg.v, R9 + 2, 0.7, 1); this.mark(w, x, tg.v, R9, lv, e.f === 'mass');
        if (el === 'bolt' && e.f === 'mass') R.el.strike(me, w, x, tg.v, 0.05, 0.12 + 0.06 * lv, { R: R9 });
        // в цель вода попадает и в прыжке: от неё не отпрыгнуть, спасает только щит
        if (e.f !== 'vortex') for (const f of R.foes) if ((f === foe || !f.air) && f.pos.distanceTo(C) < R9) this.strike(f, (e.f === 'mass' ? 0.22 : 0.13) + 0.07 * lv * pw, 0.7 + 0.4 * lv, { spin: e.f === 'mass', sky: true });
        if (e.f === 'mass') { R.dent(w, x, 0.1 + 0.09 * lv, 10 + lv * 5, 2); g.stop = Math.max(g.stop || 0, 0.04 * lv); }
      }
      if (e.f !== 'vortex') { done(); return true; }
      const u = (e.t - hitAt) / (1.2 + lv * 0.6); if (u >= 1) { done(); return true; }
      const H = (9 + lv * 5) * Math.min(1.25, pw), W = (2.2 + lv * 1.6) * (1 - clamp((u - 0.75) / 0.25, 0, 1)) + 0.1, C9 = C.clone();
      if (q) { for (let i = 0; i < N; i++) { const s = 1 - i / (N - 1), a = s * 15 - e.t * 13; q.P[i].set(Math.cos(a) * W * (0.4 + s), s * H * Math.min(1, u * 5), Math.sin(a) * W * (0.4 + s)); } q.u.uA.value = 1 - clamp((u - 0.7) / 0.3, 0, 1); this.show(q, C9, 0.2 + 0.2 * lv, g.t); }
      for (let i = 0; i < dt * 130; i++) { const a = R0() * 6.28, h = R0() * H; g.scn.spray(C9.x + Math.cos(a) * W, C9.y + h, C9.z + Math.sin(a) * W, sp() - Math.sin(a) * 8, 3 + R0() * 4, CZ + Math.cos(a) * 8, 0.1 + R0() * 0.2, 0.6, this.S.spray, 0.85, 8, 0.2); }
      for (const f of R.foes) if (!got.has(f) && !f.air && !f.out && f.pos.distanceTo(C9) < 3 + lv * 1.8) { got.add(f); if (el === 'bolt') { this.strike(f, 0.2 + 0.08 * lv, 1.2, { sky: true }); } else if (R.el.lift(f, 8 + lv * 3 * pw, me.ix, true)) this.stat.hit++; }
      if (el === 'bolt' && R0() < dt * 24) { const a = R0() * 6.28, A = V3(C9.x + Math.cos(a) * W, C9.y, C9.z + Math.sin(a) * W), B = A.clone(); B.y += H; R.el.bolt(() => A, () => B, 0.15, 1); }
      return false;
    };
  }
}
