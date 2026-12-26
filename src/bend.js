// Жестовая магия четырёх стихий (эталон — вода). ПКМ: сосредоточиться, мышь лепит воду, ЛКМ выпускает. До трёх жестов подряд = три действия.
// Жест не обязан быть ровным: смотрим только размах, направление и сколько раз провернули.
import * as THREE from '../vendor/three.module.js';
import { frame, newFrame } from './wave.js';
import { CZ } from './arena.js';
import { SPELLS } from './spells.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R0 = Math.random, R1 = () => R0() * 2 - 1;
const UP = V3(0, 1, 0), N = 48, M = 14, WHITE = V3(1.3, 1.6, 1.8);
export const FORMS = { jet: 'Струя', wall: 'Стена', vortex: 'Вихрь', rise: 'Подъём вала', mass: 'Глыба' };
// один каркас на все стихии: жесты, руки и камера общие; вид, звук, скорость и последствия свои
const C3 = (r, g, b) => V3(r, g, b);
export const STYLE = {
  water: { id: 't2', names: FORMS, c1: C3(0.01, 0.16, 0.3), c2: C3(0.12, 0.72, 0.82), c3: C3(0.92, 0.98, 1), spray: WHITE, T: 1, hit: 1, thick: 1, jag: 0, f: 280, q: 1.1, hint: 'Вода' },
  fire: { id: 'f2', names: { jet: 'Огненный шар', wall: 'Огненная стена', vortex: 'Огненный смерч', rise: 'Реактивный рывок', mass: 'Метеор' }, c1: C3(0.55, 0.05, 0), c2: C3(1.5, 0.42, 0.03), c3: C3(2.2, 1.5, 0.5), spray: C3(2.2, 0.8, 0.12), add: true, T: 0.85, hit: 1.1, thick: 1.1, jag: 0.12, f: 140, q: 0.5, paint: 'T', hint: 'Огонь' },
  bolt: { id: 'b2', names: { jet: 'Разряд', wall: 'Грозовая ограда', vortex: 'Клетка', rise: 'Молниевый бросок', mass: 'Удар с неба' }, c1: C3(0.25, 0.14, 0.9), c2: C3(0.85, 0.75, 2), c3: C3(2, 2, 2.4), spray: C3(1.3, 1.2, 2.4), add: true, T: 0.3, hit: 0.9, thick: 0.32, jag: 0.55, f: 1900, q: 3.5, paint: 'Q', hint: 'Молния' },
  earth: { id: 'e2', names: { jet: 'Камень', wall: 'Каменный гребень', vortex: 'Каменный вихрь', rise: 'Трамплин', mass: 'Скала' }, c1: C3(0.2, 0.12, 0.05), c2: C3(0.55, 0.4, 0.22), c3: C3(0.9, 0.75, 0.5), spray: C3(0.55, 0.45, 0.32), T: 1.35, hit: 1.3, thick: 1, jag: 0, f: 110, q: 0.7, rock: true, hint: 'Земля' },
};
const LV = [0, 0.55, 1.6], COST = [7, 14, 25], DRAIN = 0.045;

// штрих мыши → форма. p: точки в долях меньшей стороны экрана, y вверх
export function classify(p) {
  let len = 0, turn = 0, a0 = null, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, last = p[0];
  for (const q of p) {
    x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
    const dx = q.x - last.x, dy = q.y - last.y, d = Math.hypot(dx, dy); if (d < 0.015) continue;
    const a = Math.atan2(dy, dx); if (a0 !== null) turn += Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); a0 = a; len += d; last = q;
  }
  const w = x1 - x0, h = y1 - y0, dx = p[p.length - 1].x - p[0].x, dy = p[p.length - 1].y - p[0].y;
  if (Math.abs(turn) > 4.2 && w > 0.06 && h > 0.06) return 'vortex';
  if (len < 0.09) return 'jet';
  if (w > h * 1.4) return 'wall';
  if (h > w * 1.1) return dy > 0 ? 'rise' : 'mass';
  return Math.abs(dx) > Math.abs(dy) ? 'wall' : dy > 0 ? 'rise' : 'mass';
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

const VS = 'varying vec2 q;varying vec3 n,p;void main(){q=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}';
const NZ = 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}';
const FS = 'uniform float uT,uA;uniform vec3 c1,c2,c3;varying vec2 q;varying vec3 n,p;' + NZ + 'void main(){vec3 N=normalize(n),V=normalize(-p);float f=1.-abs(dot(N,V));float w=sin(q.x*6.2832);float fl=nz(vec2(w*2.+q.y*7.,q.y*22.-uT*7.))*.65+nz(vec2(w*5.+13.,q.y*55.-uT*13.))*.35;vec3 c=mix(c1,c2,pow(f,1.3));c=mix(c,c3,smoothstep(.62,.82,fl+f*.18));c+=pow(max(0.,dot(N,normalize(vec3(.3,.8,.5)))),28.)*1.2;gl_FragColor=vec4(c,(.46+.45*f+.25*smoothstep(.6,.85,fl))*uA*(.45+.55*smoothstep(4.,11.,-p.z)));}';
const FW = 'uniform float uT,uA;uniform vec3 c1,c2,c3;varying vec2 q;varying vec3 n,p;' + NZ + 'void main(){float fl=nz(vec2(q.x*16.,q.y*5.-uT*6.))*.6+nz(vec2(q.x*44.,q.y*14.-uT*11.))*.4;float top=smoothstep(.62,1.,q.y+fl*.25-.12),side=smoothstep(0.,.09,q.x)*smoothstep(1.,.91,q.x);vec3 c=mix(c1,c2,q.y);c=mix(c,c3,max(top,smoothstep(.66,.84,fl)));float a=(.62+.3*fl)*side*(1.-smoothstep(.93,1.08,q.y+fl*.16));gl_FragColor=vec4(c,a*uA*(.25+.75*smoothstep(3.,14.,-p.z)));}';

export class Bend {
  constructor(g) { this.g = g; this.v9 = V3(); this.on = null; this.fx = []; this.F = newFrame(); this.nx = 0; this.ny = 0; this.sn = 0; this.jabT = 0; this.stat = { cast: 0, hit: 0 }; g.race.bus.on('go', () => setTimeout(() => { if (this.usable()) g.ui.toast(STYLE[g.race.me.pow.el].hint + ': держи ПКМ и веди мышью, ЛКМ — выпустить'); }, 1800)); }
  init() {
    if (this.hand) return; const uT = { value: 0 }, W = STYLE.water, col = this.col = { c1: { value: W.c1.clone() }, c2: { value: W.c2.clone() }, c3: { value: W.c3.clone() } }; this.mats = []; const mk = (fs) => ({ uT, make: (u) => this.mats[this.mats.push(new THREE.ShaderMaterial({ uniforms: Object.assign(u, col), vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide })) - 1] });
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
  begin(cx, cy) {
    if (!this.usable() || this.on) return false; this.init(); const g = this.g, R = g.race, me = R.me; this.dress(me.pow.el); if (g.aim.on) g.aim.cancel(); if (me.ch) return false; if (!me.pow.can(COST[0])) { g.audio.tone(150, 0.1, 0.1, 'square'); if (g.ui.deny) g.ui.deny(0, 'e'); return false; }
    R.chg.start(me, 0, LV[2], null); me.ch.bend = true; const p = this.unit(cx, cy);
    this.on = { t: 0, k: 0, lv: 1, o: p, cur: p, stroke: [p], forms: [], still: 0, ch: me.ch };
    this.hand.busy = true; this.hand.H = this.hand.C = null; this.hand.reset(V3(0, 1.3, 0)); this.hand.u.uA.value = 1; this.tag.style.display = ''; this.ink.style.display = ''; this.trail = [[cx, cy]]; this.flow(true); return true;
  }
  move(cx, cy) {
    const a = this.on; if (!a) return; const p = this.unit(cx, cy), s = a.stroke, L = s[s.length - 1]; const d = Math.hypot(p.x - L.x, p.y - L.y); a.cur = p; if (d < 0.012) return; a.still = 0;
    // резкий разворот после заметного штриха = следующий жест
    if (s.length > 5) { const B = s[Math.max(0, s.length - 4)], ux = L.x - B.x, uy = L.y - B.y, vx = p.x - L.x, vy = p.y - L.y, c = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * d + 1e-6), span = Math.hypot(L.x - s[0].x, L.y - s[0].y); if (c < -0.35 && span > 0.12 && classify(s) !== 'vortex') { this.cut(); a.stroke = [L]; } }
    this.trail.push([cx, cy]); if (this.trail.length > 60) this.trail.shift(); a.stroke.push(p); if (a.stroke.length > 90) a.stroke.shift();
  }
  cut() { const a = this.on, f = classify(a.stroke); if (f === 'jet') return; a.forms.push(f); if (a.forms.length > 3) a.forms.shift(); this.g.audio.tone(520 + a.forms.length * 150, 0.14, 0.12, 'sine', 0, 760 + a.forms.length * 150); }
  list() { const a = this.on, f = classify(a.stroke), L = [...a.forms]; if (f !== 'jet' || !L.length) L.push(f); return L.slice(-3); }
  cancel() { if (!this.on) return false; const R = this.g.race; if (R.me && R.me.ch === this.on.ch) R.chg.end(R.me); this.close(); this.hand.busy = false; this.hand.m.visible = false; return true; }
  close() { this.on = null; if (this.tag) this.tag.style.display = this.ink.style.display = 'none'; this.flow(false); }
  // живой звук воды в руках: шум, который растёт с зарядом и свистит от быстрого жеста
  flow(on) {
    const A = this.g.audio, c = A.ctx; if (!c || !A.nb) return; if (!on) { const q = this.fl; if (q) { this.fl = null; q.G.gain.setTargetAtTime(0, c.currentTime, 0.08); q.s.stop(c.currentTime + 0.4); } return; }
    const s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = A.nb; s.loop = true; F.type = 'bandpass'; F.Q.value = 1.1; F.frequency.value = 380; G.gain.value = 0; s.connect(F).connect(G).connect(A.b_fx || A.out); s.start(); this.fl = { s, F, G, v: 0 };
  }
  draw(a, list) {
    const cv = this.ink, g = this.g; if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } const x = cv.getContext('2d'), T = this.trail; x.clearRect(0, 0, cv.width, cv.height); x.lineCap = x.lineJoin = 'round';
    for (let i = 1; i < T.length; i++) { const k = i / T.length; x.strokeStyle = `rgba(170,238,255,${0.75 * k})`; x.lineWidth = 1.5 + 5 * k * a.lv / 2; x.beginPath(); x.moveTo(...T[i - 1]); x.lineTo(...T[i]); x.stroke(); }
    // куда уйдёт: кольцо на цели
    const t = this.target(a.lv), P = t.foe ? this.v9.copy(t.foe.pos) : this.v9.copy(frame(t.w, t.x, t.v, this.F).P); if (t.foe) P.y += 0.9; P.project(g.cam); if (P.z > 1 || list[list.length - 1] === 'rise') return;
    const px = (P.x + 1) / 2 * cv.width, py = (1 - P.y) / 2 * cv.height, r = 14 + 6 * a.lv; x.strokeStyle = t.foe ? '#ffd27a' : 'rgba(200,244,255,.9)'; x.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const s = g.t * 2.4 + i * 2.094; x.beginPath(); x.arc(px, py, r, s, s + 1.3); x.stroke(); }
    if (t.foe) { x.fillStyle = '#ffd27a'; x.font = '600 13px system-ui'; x.textAlign = 'center'; x.fillText(t.foe.name, px, py - r - 7); }
  }
  take() { return this.pool.find((s) => !s.busy && s !== this.hand) || null; }
  // ЛКМ во время формирования
  release() {
    const a = this.on; if (!a) return false; const g = this.g, R = g.race, me = R.me, P = me.pow; const list = this.list(); let lv = a.lv; while (lv > 1 && !P.can(COST[lv - 1])) lv--;
    if (!P.spend(COST[lv - 1])) { this.cancel(); return false; }
    // разгон по волне и полёт усиливают удар
    const rush = clamp((me.V / me.w.speed - 1) * 0.9, 0, 0.45), air = g.r.state === 'air' ? 0.2 : 0, pw = (1 + rush + air) * P.aff();
    const tg = this.target(lv), from = this.hand.P.map((q) => q.clone()); R.chg.end(me); this.close(); this.hand.busy = false; this.hand.m.visible = false;
    list.forEach((f, i) => this.fx.push({ t: -i * 0.42, f, lv, pw, tg: { ...tg }, from, step: null }));
    this.stat.cast++; g.kit.act('throwP', 0.45); g.rig.hit(-3 - lv * 2); if (lv === 3) { g.stop = 0.1; g.shake = Math.max(g.shake, 0.7); }
    g.ui.toast(list.map((f) => this.S.names[f]).join(' → ') + (rush + air > 0.08 ? `  ·  с разгона +${Math.round((rush + air) * 100)}%` : ''));
    // свой голос у каждой формы
    const au = g.audio; list.forEach((f, i) => { const d = i * 0.42; if (f === 'jet') au.tone(900, 0.22, 0.16, 'sine', d, 240); else if (f === 'wall') { au.tone(70, 1.1, 0.32, 'sawtooth', d, 45); au.tone(140, 0.9, 0.14, 'triangle', d, 90); } else if (f === 'vortex') for (let k = 0; k < 4; k++) au.tone(300 + 130 * k, 0.3, 0.11, 'sine', d + k * 0.11, 520 + 130 * k); else if (f === 'rise') au.tone(90, 1.2, 0.3, 'triangle', d, 330); else au.tone(260, 0.7, 0.34, 'sine', d, 38); }); au.whoosh(); au.splash(0.4 + lv * 0.25); R.emit('cast', { bend: true, who: me, id: this.S.id, ult: lv === 3, k: a.k, tg: tg.foe, x: tg.x, w: tg.w }); return true;
  }
  // цель: соперник рядом с курсором, иначе вода под курсором, иначе впереди
  target(lv) {
    const g = this.g, R = g.race, me = R.me, range = 45 + lv * 20; let foe = null, bd = 0.3; const S = V3();
    for (const q of R.foes) { if (q.out || q.done || Math.abs(q.x - me.x) > range + 25) continue; S.copy(q.pos).project(g.cam); if (S.z > 1) continue; const d = Math.hypot(S.x - this.nx, S.y - this.ny); if (d < bd) { bd = d; foe = q; } }
    if (foe) return { foe, w: foe.w, x: foe.x + (foe.vx ?? foe.V) * 0.55, v: clamp(foe.r.v, 0.05, 0.95) };
    const p = g.aim.pick(this.nx, this.ny, {});
    if (p && p.w) return { foe: null, w: p.w, x: clamp(p.x, me.x + 6, me.x + range), v: clamp(p.v, 0.05, 0.95) };
    return { foe: null, w: me.w, x: me.x + range * 0.6, v: clamp(me.r.v, 0.2, 0.8) };
  }
  // слабый удар рукой: короткий плеск рядом с доской
  jab() {
    if (!this.usable() || this.jabT > 0) return false; this.init(); const g = this.g, R = g.race, me = R.me; this.dress(me.pow.el); this.jabT = 0.6; g.kit.act('throwP', 0.3); g.audio.splash(0.35);
    for (let i = 0; i < 26; i++) g.scn.spray(me.pos.x + 1.5 + R0(), me.pos.y + 1 + R0(), me.pos.z + R1(), me.V + 5 + R0() * 9, 1 + R0() * 4, CZ + R1() * 4, 0.1 + R0() * 0.18, 0.5, this.S.spray, 0.9, 10, 0);
    for (const q of R.foes) if (!q.out && !q.done && q.pos.distanceTo(me.pos) < 6) this.strike(q, 0.1, 0.5, {});
    return true;
  }
  strike(q, k, T, o) { const R = this.g.race; if (q.out || q.done || R.chg.guard(q, R.me)) return false; if (q.ch) R.chg.break(q, R.me); R.rx.hit(q, k * this.S.hit, T, R.me.ix, o); this.stat.hit++;
    if (this.el === 'bolt') { const P0 = R.me.pos.clone(); P0.y += 1.4; R.el.bolt(() => P0, () => q.pos, 0.28, 1.3); } return true; }
  // след стихии на воде: огонь греет, молния заряжает, земля оставляет камень
  mark(w, x, v, r, lv, stone) { const R = this.g.race; if (this.S.paint) R.field.paint(w, x, v, r + 2, 0.16, this.S.paint, 0.9, R.me.ix); if (stone && this.S.rock) R.stones.raise(w, x, v, 0.45 + 0.15 * lv, { T: 4 + lv, own: R.me }); }
  burst(P, n, up) { const g = this.g; for (let i = 0; i < n; i++) { const a = R0() * 6.28, k = R0() * up; g.scn.spray(P.x + Math.cos(a), P.y + 0.5, P.z + Math.sin(a), Math.cos(a) * k + 9, 3 + R0() * up * 1.4, CZ + Math.sin(a) * k, 0.15 + R0() * 0.55, 1.2, i % 3 ? this.S.spray : null, 0.85, 11, 0.4); } g.audio.at(P, () => g.audio.splash(1)); g.shake = Math.max(g.shake, 0.7 * clamp(1 - P.distanceTo(g.r.pos) / 70, 0, 1)); }

  step(dt) {
    if (!this.hand) return; const g = this.g, R = g.race; this.rocks.count = 0; this.rocks.visible = false; this.uT.value = g.t; this.jabT -= dt; const a = this.on;
    if (a) {
      const me = R.me;
      if (!this.usable() || me.ch !== a.ch || g.aim.on) { if (me && me.ch === a.ch) R.chg.end(me); this.close(); this.burst(this.hand.P[0].clone().add(me.pos), 30, 5); this.hand.busy = false; this.hand.m.visible = false; }
      else {
        a.t += dt; a.still += dt; if (a.still > 0.24 && a.stroke.length > 4) { const L = a.stroke[a.stroke.length - 1]; this.cut(); a.stroke = [L]; }
        if (me.pow.e > 0.02) { me.pow.e -= DRAIN * dt; a.k = Math.min(1, a.k + dt / LV[2]); }
        const lv = a.k >= 1 ? 3 : a.k >= LV[1] / LV[2] ? 2 : 1; if (lv !== a.lv) { a.lv = lv; g.audio.ring(); g.kick = Math.max(g.kick || 0, 0.2 * lv); } me.ch.k = a.k; me.ch.hx = clamp((a.cur.x - a.o.x) * 3.2, -1, 1); me.ch.hy = clamp((a.cur.y - a.o.y) * 3.2, -1, 1);
        // рука ведёт воду в плоскости экрана вокруг героя
        const cam = g.cam, X = V3().setFromMatrixColumn(cam.matrixWorld, 0), Y = V3().setFromMatrixColumn(cam.matrixWorld, 1), S = 6 + a.lv * 3;
        const goal = V3(5 + a.lv, 2.4 + a.lv * 0.7, 0).addScaledVector(X, clamp((a.cur.x - a.o.x) * S * 2.2, -14, 14)).addScaledVector(Y, clamp((a.cur.y - a.o.y) * S * 2.2, -3, 14));
        goal.x += Math.cos(g.t * 4.2) * (0.6 + a.lv * 0.35); goal.z += Math.sin(g.t * 4.2) * (0.6 + a.lv * 0.35); goal.y += Math.sin(g.t * 2.7) * 0.4;
        const palm = V3(0, 1.25, 0), Bn = g.rig.bones; if (Bn && Bn.hF) { Bn.hF.getWorldPosition(palm); palm.add(Bn.hB.getWorldPosition(V3())).multiplyScalar(0.5).sub(me.pos); if (palm.length() > 3) palm.set(0, 1.25, 0); } me.ch.fp = g.fp;
        this.hand.rise(goal, V3(-2.5 - a.lv, -0.5, 2 + Math.sin(g.t * 1.7) * 1.5), palm, a.lv, g.t, dt); this.show(this.hand, me.pos, 0.14 + 0.14 * a.lv + 0.1 * a.k, g.t);
        if (this.el === 'bolt' && R0() < dt * 14) { const P0 = palm.clone().add(me.pos), P1 = this.hand.P[(R0() * 20) | 0].clone().add(me.pos); R.el.bolt(() => P0, () => P1, 0.1, 0.45 + 0.2 * a.lv); }
        for (let i = 0; i < dt * 26 * a.lv; i++) { const q = this.hand.P[(R0() * N) | 0]; g.scn.spray(me.pos.x + q.x + R1() * 0.6, me.pos.y + q.y + R1() * 0.6, me.pos.z + q.z + R1() * 0.6, me.V + R1() * 3, R1() * 3, CZ + R1() * 3, 0.06 + R0() * 0.1, 0.5, this.S.spray, 0.8, 7, 0); }
        const list = this.list(); this.tag.innerHTML = `${list.map((f) => this.S.names[f]).join(' → ')} · ${'I'.repeat(a.lv)}<br><small style="opacity:.75">ЛКМ выпустить · отпусти ПКМ, чтобы отменить</small>`;
        g.tk9 = Math.min(g.tk9 ?? 1, 0.72); this.draw(a, list);
        const q = this.fl; if (q) { const L = a.stroke[a.stroke.length - 1], d = this.last9 ? Math.hypot(L.x - this.last9.x, L.y - this.last9.y) / dt : 0; this.last9 = L; q.v += (Math.min(1, d * 0.7) - q.v) * Math.min(1, dt * 9); const T = g.audio.ctx.currentTime; q.F.Q.value = this.S.q; q.F.frequency.setTargetAtTime(this.S.f + 260 * a.lv + 1500 * q.v, T, 0.05); q.G.gain.setTargetAtTime(0.06 + 0.07 * a.k + 0.22 * q.v, T, 0.05); }
      }
    }
    const wdt = g.wdt ?? dt;
    for (const e of this.fx) { e.t += wdt; if (e.t < 0) continue; if (!e.step) e.step = this.start(e); if (e.step(wdt)) e.dead = true; }
    if (this.fx.some((e) => e.dead)) this.fx = this.fx.filter((e) => !e.dead);
  }
  reset() { if (!this.hand) return; this.cancel(); this.fx = []; for (const s of this.pool) { s.busy = false; s.m.visible = false; } for (const w of this.walls) { w.busy = false; w.m.visible = false; } this.rocks.visible = false; }

  // каждая форма возвращает функцию шага; true = закончилась
  start(e) {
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
      return (dt) => { const k = e.t / (1.1 + lv * 0.3); if (k >= 1) { B(); return true; } A.forEach((q, i) => { if (!q) return; const side = i ? 1 : -1, H = (4 + lv * 3.5) * Math.sin(Math.PI * Math.min(1, k * 1.1)), goal = V3(-8 + 20 * k, H, side * (3 + lv * 1.4) * (1 - k * 0.55)); q.follow(goal, dt); q.u.uA.value = 1 - k * k; this.show(q, me.pos, 0.3 + 0.28 * lv, g.t); }); return false; };
    }
    if (e.f === 'wall') {
      const W = this.walls.find((q) => !q.busy) || this.walls[0]; W.busy = true; let x = tg.x, life = 1.8 + lv * 0.7; const span = 0.22 + 0.13 * lv, v0 = clamp(tg.v - span, 0, 1), v1 = clamp(tg.v + span, 0, 1), H = (2.6 + lv * 2.4) * Math.min(1.3, pw), hit = new Set(), q = W.m.geometry.attributes.position;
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
    // струя, вихрь и глыба летят из руки
    const q = this.take(); if (q) { q.busy = true; q.P.forEach((p, i) => p.copy(e.from[i])); }
    const done = () => { if (q) { q.busy = false; q.m.visible = false; } };
    const P0 = me.pos.clone(), O = e.from[0].clone().add(P0), T = (e.f === 'mass' ? 0.95 : 0.5) * this.S.T; let x = tg.x, hitAt = 0; const at = V3(), got = new Set();
    return (dt) => {
      const foe = tg.foe && !tg.foe.out && !tg.foe.done ? tg.foe : null; x += sp() * dt; const C = foe ? foe.pos : frame(w, x, tg.v, F).P, k = Math.min(1, e.t / T);
      if (k < 1) {
        at.lerpVectors(O.clone().add(V3(me.pos.x - P0.x, 0, me.pos.z - P0.z).multiplyScalar(1 - k)), C, k * k * (3 - 2 * k)); at.y += Math.sin(Math.PI * k) * (e.f === 'mass' ? 10 + lv * 4 : 2 + lv);
        if (e.f === 'mass') { const r = 0.6 + lv * 0.55, ph = e.t * 17; at.x += Math.cos(ph) * r; at.z += Math.sin(ph) * r; at.y += Math.sin(ph * 1.7) * r * 0.7; }
        if (q) { q.follow(at, dt); q.u.uA.value = 1; this.show(q, V3(), (e.f === 'mass' ? 0.55 + 0.45 * lv : 0.22 + 0.2 * lv) * Math.min(1.25, pw), g.t); }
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
      const H = (4 + lv * 3) * Math.min(1.25, pw), W = (1.4 + lv * 1.1) * (1 - clamp((u - 0.75) / 0.25, 0, 1)) + 0.1, C9 = C.clone();
      if (q) { for (let i = 0; i < N; i++) { const s = 1 - i / (N - 1), a = s * 15 - e.t * 13; q.P[i].set(Math.cos(a) * W * (0.4 + s), s * H * Math.min(1, u * 5), Math.sin(a) * W * (0.4 + s)); } q.u.uA.value = 1 - clamp((u - 0.7) / 0.3, 0, 1); this.show(q, C9, 0.2 + 0.2 * lv, g.t); }
      for (let i = 0; i < dt * 130; i++) { const a = R0() * 6.28, h = R0() * H; g.scn.spray(C9.x + Math.cos(a) * W, C9.y + h, C9.z + Math.sin(a) * W, sp() - Math.sin(a) * 8, 3 + R0() * 4, CZ + Math.cos(a) * 8, 0.1 + R0() * 0.2, 0.6, this.S.spray, 0.85, 8, 0.2); }
      for (const f of R.foes) if (!got.has(f) && !f.air && !f.out && f.pos.distanceTo(C9) < 3 + lv * 1.8) { got.add(f); if (el === 'bolt') { this.strike(f, 0.2 + 0.08 * lv, 1.2, { sky: true }); } else if (R.el.lift(f, 8 + lv * 3 * pw, me.ix, true)) this.stat.hit++; }
      if (el === 'bolt' && R0() < dt * 24) { const a = R0() * 6.28, A = V3(C9.x + Math.cos(a) * W, C9.y, C9.z + Math.sin(a) * W), B = A.clone(); B.y += H; R.el.bolt(() => A, () => B, 0.15, 1); }
      return false;
    };
  }
}
