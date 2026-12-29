// Дорога валов: гребёшь к острову, море отвечает, и гладкий вал несёт через архипелаг до чужого берега.
// Вал стоит в местной системе, поворачивается мир вокруг доски (setFrame). Поэтому поворот вала ничего не рвёт в физике.
// На каждом острове поющий камень: повтори его напев водой, и остров отдаст голос. Голос меняет следующие дороги.
import * as THREE from '../vendor/three.module.js';
import { ISLES, GATE } from './terrain.js';
import { pbr } from './assets.js';
import { natMat } from './nature.js';
import { makeWave, stepWave, sea, fr, wx, wz, lx, lz, amb, VF, VL } from './wave.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), ang = (a) => Math.atan2(Math.sin(a), Math.cos(a)), vOf = (f) => VF + f * (VL - VF);
export const ROAD_STEP = 6; // дорога открывается, когда вода впервые ответила
const KEYS = ['←', '↓', '↑', '→'];
// ворота острова: пологий берег лицом к дому. f: четыре ноты, p: напев, gift: что голос меняет в дороге
export const GATES = {
  dawn: { f: [262, 330, 392, 523] },
  sleeper: { f: [196, 233, 294, 349], p: [0, 1, 3, 2, 0], c: [1.0, 0.45, 0.2], voice: 'ГОЛОС ГОРЫ', gift: 'Валы дороги идут быстрее' },
  ring: { f: [330, 392, 494, 587], p: [3, 2, 0, 2, 1], c: [0.35, 1.0, 0.85], voice: 'ГОЛОС ЛАГУНЫ', gift: 'Вал круче поворачивает за твоим взглядом' },
  spit: { f: [262, 330, 392, 523], p: [0, 2, 1, 3, 3], c: [1.0, 0.85, 0.5], voice: 'ГОЛОС ПЕСКА', gift: 'На дороге вдвое больше ракушек' },
  fangs: { f: [220, 262, 330, 440], p: [2, 3, 1, 3, 0], c: [0.75, 0.7, 1.0], voice: 'ГОЛОС ВЕТРА', gift: 'Прыжки с вала выше' },
  grot: { f: [165, 196, 247, 330], p: [1, 0, 2, 0, 3], c: [0.3, 0.6, 1.0], voice: 'ГОЛОС ГЛУБИНЫ', gift: 'Вал дороги выше на треть' },
};
for (const [k, [x, z]] of Object.entries(GATE)) Object.assign(GATES[k], { x, z });
const FAR = Object.keys(GATES).filter((k) => k !== 'dawn'), isle = (id) => ISLES.find((q) => q.id === id);

function stoneGeo(seed) { // стоячий камень: сужается кверху, грани сбиты, верх скошен
  const g = new THREE.CylinderGeometry(0.42, 0.78, 3.4, 26, 26), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), n = 1 + 0.07 * Math.sin(a * 3 + seed + y * 0.9) + 0.045 * Math.sin(a * 5 - y * 2.3 + seed * 2) + 0.03 * Math.sin(y * 7 + a * 2 + seed) + 0.025 * Math.sin(a * 9 + y * 4) * Math.sin(y * 11 - a * 3); x *= n * 1.12; z *= n * 0.62; if (y > 1.2) y -= (x + 0.4) * 0.35 * (y - 1.2); p.setXYZ(i, x + 0.05 * y * Math.sin(seed), y + 1.45, z); const q = 0.36 + 0.09 * Math.sin(y * 5 + a * 4 + seed) + 0.05 * y; c[i * 3] = q * 1.02; c[i * 3 + 1] = q; c[i * 3 + 2] = q * 0.94; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
function glyphGeo() { // знак: завиток волны и четыре риски под ним, по числу нот
  const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = -0.6 + u * 8.2, r = 0.3 * (1 - u) ** 0.8 + 0.03; P.push(V3(Math.cos(a) * r, Math.sin(a) * r + 2.05, 0)); }
  const L = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.026, 6)]; for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(0.05, 0.2 + 0.07 * (i % 2), 0.05); b.translate(-0.24 + i * 0.16, 1.42, 0); L.push(b); }
  const v = [], put = (g, e, z) => { const q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) v.push(q.getX(i) * e, q.getY(i), (q.getZ(i) + z) * e); }; for (const e of [1, -1]) L.forEach((g, i) => put(g, e, i ? 0.45 : 0.38)); const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return G; // обе стороны одним рисунком
}
function birdGeo() { // птица: тело и два крыла по два сустава, машет вершинный шейдер
  const v = [], c = [], t = (a, b, d, k) => { for (const q of [a, b, d]) { v.push(...q); c.push(k, k, k * 1.02); } }, W = 0.95, D = 0.45; t([0.5, 0, 0], [-0.1, 0.07, 0.09], [-0.1, 0.07, -0.09], W); t([0.5, 0, 0], [-0.1, -0.08, 0], [-0.1, 0.07, 0.09], 0.8); t([0.5, 0, 0], [-0.1, 0.07, -0.09], [-0.1, -0.08, 0], 0.8); t([-0.1, 0.07, 0.09], [-0.1, -0.08, 0], [-0.55, 0.03, 0], 0.85); t([-0.1, 0.07, -0.09], [-0.55, 0.03, 0], [-0.1, -0.08, 0], 0.85); t([-0.1, 0.07, 0.09], [-0.55, 0.03, 0], [-0.1, 0.07, -0.09], W);
  for (const s of [1, -1]) { t([0.2, 0.04, 0.05 * s], [-0.14, 0.04, 0.05 * s], [0.14, 0.04, 0.55 * s], W); t([-0.14, 0.04, 0.05 * s], [-0.14, 0.04, 0.55 * s], [0.14, 0.04, 0.55 * s], W); t([0.14, 0.04, 0.55 * s], [-0.14, 0.04, 0.55 * s], [-0.2, 0.04, 1.25 * s], D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const CS = 20, CR = 1600, CN = (2 * CR) / CS, cell = (v) => clamp(((v + CR) / CS) | 0, 0, CN - 1); // клетки фарватера
const NB = 11, D = new THREE.Object3D(), T1 = V3(), FOAM = V3(1, 1, 1);

export class Road {
  constructor(W) {
    this.W = W; this.g = W.g; const scn = W.scn, U = scn.U; this.w = null; this.id = null; this.aim = null; this.ec = null; this.tr = 0; this.hd = 0; this.side = 1; this.safe = null; this.G = new THREE.Group(); scn.W.add(this.G); this.S = {}; const sm = pbr(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { paint: 'float r1=texture2D(uN,vec2(vWP.x+vWP.z,vWP.y)*.16).r,r2=texture2D(uN,vec2(vWP.x-vWP.z,vWP.y*1.4)*.55).r,r3=texture2D(uN,vWP.zy*.9+vWP.x).r;float r4=texture2D(uN,vec2(vWP.x*1.3+vWP.z,vWP.y*.8)*2.3).r,cr=smoothstep(.035,.0,abs(texture2D(uN,vec2(vWP.x+vWP.z*.7,vWP.y*.6)*.42).r-.5));diffuseColor.rgb*=(.42+1.5*r2*r4+.5*(r3-.5))*(1.-.62*cr);diffuseColor.rgb*=mix(vec3(1.55,1.22,.86),vec3(1.12,1.05,.92),r1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.05)*(.6+r2),ss(.60,.74,r1+.25*(r4-.5))*.7);', env: 0.5 }), gl = glyphGeo();
    for (const [id, q] of Object.entries(GATES)) { const I = isle(id), dx = id === 'dawn' ? 0 : I.x - q.x, dz = id === 'dawn' ? 1 : I.z - q.z, l = Math.hypot(dx, dz), s = (this.S[id] = { id, q, ix: dx / l, iz: dz / l, k: 0, G: new THREE.Group() }); s.x = q.x + s.ix * 4; s.z = q.z + s.iz * 4; s.y = scn.T.at(s.x, s.z); s.G.position.set(s.x, s.y, s.z); s.G.rotation.y = Math.atan2(s.ix, s.iz); const m = new THREE.Mesh(stoneGeo(s.x), sm); m.castShadow = m.receiveShadow = true; s.G.add(m); s.m = new THREE.MeshBasicMaterial({ color: 0x222222 }); s.G.add(new THREE.Mesh(gl, s.m)); this.G.add(s.G); }
    // столбы воды: четыре ноты камня
    this.C = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.7, 1, 24, 16, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uT, uK: { value: 0 }, uC: { value: V3(1, 1, 1) } }, vertexShader: 'varying vec2 u;varying float f;uniform float uT,uK;void main(){u=uv;vec3 p=position;float w=1.+.12*sin(uv.x*18.85+uv.y*9.-uT*9.)+.08*sin(uv.x*31.4-uv.y*17.+uT*13.);p.xz*=w*(.55+.75*pow(1.-uv.y,5.)+1.1*pow(uv.y,5.));vec4 v=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*vec3(position.x,0.,position.z));f=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u;varying float f;uniform float uT,uK;uniform vec3 uC;float s(vec2 p){return sin(p.x)*sin(p.y);}void main(){float n=.5+.5*s(vec2(u.x*37.7,u.y*7.-uT*11.))*s(vec2(u.x*18.85+2.,u.y*15.-uT*17.));float a=uK*(.62+.6*n)*(1.-pow(u.y,3.))*smoothstep(.02,.75,f);vec3 c=mix(mix(vec3(.22,.66,.74),uC,.5),vec3(1.),.10+.62*smoothstep(.40,.95,n));gl_FragColor=vec4(c,clamp(a,0.,.95));}' })); m.layers.set(1); m.scale.y = 0.01; m.position.y = -50; m.frustumCulled = false; this.G.add(m); return { m, k: 0, x: 0, z: 0 }; });
    this.birds = new THREE.InstancedMesh(birdGeo(), natMat(U, { thin: 1, move: 'float bw=abs(p.z),bf=sin(uT*(7.+fract(id*.37)*2.5)+id*1.9);p.y+=bw*bw*bf*.42+bw*bf*.16;p.y+=.05*bf;' }), NB); this.birds.frustumCulled = false; this.bp = V3(0, -60, 0); this.bk = 0; this.G.add(this.birds); this.birds.position.y = 0;
  }
  get st() { const s = this.g.ws; return (s.road ||= { v: [], log: [], n: 0 }); }
  has(k) { return this.st.v.includes(k); }
  get ready() { return this.W.on && this.g.ws.step >= ROAD_STEP; }
  name(id) { return isle(id).name; }
  // первые кадры под заставкой показываем всё сразу: шейдеры соберутся до игры
  warm() { this.chart(); this.wm = 24; this.birds.visible = true; for (const c of this.C) c.m.visible = true; for (const s of Object.values(this.S)) { s.G.visible = true; s.G.children.forEach((o) => { o.frustumCulled = false; }); } }
  stop() { if (this.w) { this.w = null; } this.id = this.aim = null; this.ec = null; this.tr = 0; this.run = 0; this.keys(false); }

  // ---------- приметы: какой остров по курсу ----------
  pick(X, Z, a, cone) { let b = null, bd = cone; for (const id of Object.keys(GATES)) { const q = GATES[id], d = Math.hypot(q.x - X, q.z - Z); if (d < 330) continue; const e = Math.abs(ang(Math.atan2(q.z - Z, q.x - X) - a)) * (id === this.aim || id === this.id ? 0.8 : 1); if (e < bd) { bd = e; b = id; } } return b; }
  bear(id, X, Z) { const q = GATES[id]; return Math.atan2(q.z - Z, q.x - X); }
  // гребля: вода звучит туда, где остров. Возвращает направление зыби или null
  look(X, Z, course) {
    if (!this.ready || this.w || sea.waves.length) { this.aim = null; return null; } const id = this.pick(X, Z, course, 0.42), g = this.g;
    if (id !== this.aim) { this.aim = id; if (id && !(g.t < (this.said || 0))) { this.said = g.t + 9; g.ui.toast(g.ws.seen.includes(id) ? `Птицы летят к острову ${this.name(id)}. Держи курс за ними` : 'Птицы летят к земле, где ты не был. Держи курс за ними'); } }
    return id ? this.bear(id, X, Z) : null;
  }

  // ---------- вал ----------
  go() {
    if (!this.ready || !this.aim || this.w) return false; const g = this.g, r = g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), id = this.aim, big = this.has('grot') ? 1.33 : 1, H = 15 * big * (this.st.song ? 1.25 : 1), sp = 19 * (this.has('sleeper') ? 1.18 : 1);
    const w = makeWave({ H, speed: sp, hol: 0, tl: H * 2, T: 0, xp: -260, rnd: () => 0.4 }); this.dl = Math.atan2(w.c, sp * 1.1); this.id = id; this.from = this.W.T.isle(X, Z).I.id; this.hd = this.bear(id, X, Z); const a = this.avoid(X, Z, this.hd);
    this.W.rebase(a - this.dl, 60, 0); Object.assign(w, { road: true, L: 1e6, Zend: 1e9, fade: 30, flo: 0.84, ws: 2.0, wb: 6, Eb: H * 8, px: r.x, brk: 1, go: true, owner: 'me', gz: 110, T: sea.t + (2.2 * H + 78) / w.c, curl: r.x - 90, tr: 30 }); stepWave(w, 0); sea.waves.push(w); this.w = w; this.tr = 0; this.age = 0; this.dv = this.dl; this.lp = null; this.safe = null; this.nx = 150; this.m = 0; this.pts = [[X | 0, Z | 0]]; r.arm = 60; r.jh = true; this.W.res = 0;
    g.audio.horn(); g.audio.noise(120, 60, 4, 0.5, 'lowpass', 0.4); g.rumble(0.8); g.shake = 0.5; g.ui.announce(g.ws.seen.includes(id) ? `ВАЛ К ОСТРОВУ ${this.name(id).toUpperCase()}` : 'ВАЛ К НЕЗНАКОМОЙ ЗЕМЛЕ', 'flow'); if (!this.st.n) setTimeout(() => this.w && g.ui.toast('Вал сам поднимет тебя. Дальше он поворачивает туда, куда смотришь'), 1500); return true;
  }
  // фарватер: карта глубин один раз превращается в поле путей до каждых ворот, вал идёт по нему и не заходит в тупики
  chart() {
    if (this.fld) return; const T = this.W.T; this.fld = {};
    const c = (this.cost = new Float32Array(CN * CN)), rock = new Uint8Array(CN * CN), at = (k) => (k + 0.5) * CS - CR;
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = at(i), z = at(j), h = Math.max(T.at(x, z), T.at(x + 7, z + 7), T.at(x - 7, z - 7), T.at(x + 7, z - 7), T.at(x - 7, z + 7)); if (h > -3.4 || Math.hypot(x + 196, z + 262) < 50) rock[j * CN + i] = 1; c[j * CN + i] = h > -7 ? 2 : 1; }
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) if (rock[j * CN + i]) for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const a = i + u, e = j + v, d = Math.hypot(u, v); if (a < 0 || e < 0 || a >= CN || e >= CN || d > 4.2) continue; const q = d < 1 ? 60 : 1 + 9 * (1 - d / 4.4) ** 1.5 * 1.6; if (q > c[e * CN + a]) c[e * CN + a] = q; }
    for (const id of Object.keys(GATES)) this.fld[id] = this.flood(GATES[id]);
  }
  flood(q) { // Дейкстра от ворот наружу; у самих ворот мель не мешает: там вал и ложится
    const N = CN * CN, F = new Float32Array(N).fill(1e9), c = this.cost, B = [], put = (k, v) => { F[k] = v; (B[v | 0] ||= []).push(k); }, ci = cell(q.x), cj = cell(q.z), w = (k) => { const i = k % CN, j = (k / CN) | 0; return Math.hypot(i - ci, j - cj) < 5 ? Math.min(c[k], 1.5) : c[k]; }; put(cj * CN + ci, 0);
    for (let s = 0; s < B.length; s++) { const L = B[s]; if (!L) continue; for (let n = 0; n < L.length; n++) { const k = L[n], f = F[k]; if ((f | 0) !== s) continue; const i = k % CN, j = (k / CN) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const a = i + u, e = j + v; if ((!u && !v) || a < 0 || e < 0 || a >= CN || e >= CN) continue; const m = e * CN + a, g = f + (u && v ? 1.414 : 1) * w(m); if (g < F[m] - 1e-4) put(m, g); } } } return F;
  }
  // курс по фарватеру: самая дальняя точка пути, до которой прямая чиста. Без цели держим взгляд и обходим камни
  // корабль плавает, поэтому его нет на карте: отворачиваем от него на ходу
  avoid(X, Z, a) { const b = this.lane(X, Z, a), s = this.g.life.ship; if (!s?.on) return b; const d = Math.hypot(s.p.x - X, s.p.z - Z); if (d > 280) return b; const c = Math.atan2(s.p.z - Z, s.p.x - X), e = ang(b - c), n = Math.asin(Math.min(1, 95 / Math.max(d, 95))); return Math.abs(e) < n ? c + (e < 0 ? -n : n) : b; }
  lane(X, Z, a) {
    this.chart(); const T = this.W.T, clear = (x, z) => { const d = Math.hypot(x - X, z - Z); for (let s = CS; s < d; s += CS) if (this.cost[cell(Z + ((z - Z) * s) / d) * CN + cell(X + ((x - X) * s) / d)] > 7) return false; return true; };
    const h = fr.a + (this.dv ?? this.dl); this.near = 345; for (let d = 12; d < 345; d += d < 60 ? 12 : 20) { const x = X + Math.cos(h) * d, z = Z + Math.sin(h) * d, q = this.id && GATES[this.id]; if (q && Math.hypot(x - q.x, z - q.z) < 110) break; if (this.cost[cell(z) * CN + cell(x)] > 7 || T.at(x, z) > -3.2) { this.near = d; break; } }
    if (!this.id) { for (let k = 0; k <= 14; k++) for (const s of [this.side, -this.side]) { const b = a + k * 0.15 * s; if (clear(X + Math.cos(b) * 200, Z + Math.sin(b) * 200)) { if (k) this.side = s; return b; } } return a; }
    const F = this.fld[this.id]; let i = cell(X), j = cell(Z), bx = null, bz = 0; for (let n = 0; n < 11; n++) { let f = F[j * CN + i], bi = i, bj = j; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const p = i + u, e = j + v; if (p >= 0 && e >= 0 && p < CN && e < CN && F[e * CN + p] < f) { f = F[e * CN + p]; bi = p; bj = e; } } if (bi === i && bj === j) break; i = bi; j = bj; const x = (i + 0.5) * CS - CR, z = (j + 0.5) * CS - CR; if (n < 3 || clear(x, z)) { bx = x; bz = z; } else break; } return bx === null ? a : Math.atan2(bz - Z, bx - X);
  }
  turn(da) { const r = this.g.r, X = wx(r.x, r.z), Z = wz(r.x, r.z), a = fr.a + da, c = Math.cos(a), s = Math.sin(a); this.W.scn.setFrame(a, X - (c * r.x - s * r.z), Z - (s * r.x + c * r.z)); if (this.g.mouseT < 1.6) this.g.oy = ang(this.g.oy - da); }
  ride(dt) {
    const g = this.g, r = g.r, w = this.w; if (!sea.waves.includes(w)) { this.w = null; return; } w.curl = r.x - 90; w.cv = 0; w.px = w.px + (r.x - w.px) * (1 - Math.exp(-3 * dt)); this.age += dt;
    if (g.w !== w && r.state === 'sea' && g.mouseT > 1.2) { const to = this.age < 3.6 ? -PI / 2 - 0.35 : this.dl * 0.8; g.cy = ang(g.cy + ang(to - g.cy) * (1 - Math.exp(-2.4 * dt))); g.cp += (0.08 - g.cp) * (1 - Math.exp(-2 * dt)); }
    if (g.w !== w) { if (w.Z > r.z + w.H0 * 1.4) { w.Zend = w.Z; this.w = null; g.ui.toast('Вал ушёл дальше без тебя. Держи курс, придёт другой'); } return; }
    r.z = r.pos.z; const X = wx(r.x, r.pos.z), Z = wz(r.x, r.pos.z);
    // куда несёт на самом деле: быстрый едет вдоль вала, медленный вместе с ним
    if (this.lp && dt > 0) { const u = r.pos.x - this.lp[0], v = r.pos.z - this.lp[1]; if (Math.hypot(u, v) > 3 * dt) this.dv = damp(this.dv, clamp(Math.atan2(v, u), -0.3, 2.4), 1.2, dt); } this.lp = [r.pos.x, r.pos.z]; const head = fr.a + this.dv; { let ok = true; for (let i = 0; i < 6; i++) if (this.W.T.at(X + Math.cos(i) * 9, Z + Math.sin(i) * 9) > -2.2) ok = false; if (ok) this.safe = [X, Z]; }
    if (g.mouseT < 0.25 && Math.abs(g.oy) > 0.12) { this.hd = g.lookYaw() + fr.a; const id = this.pick(X, Z, this.hd, 0.3); if (id && id !== this.id) { this.id = id; g.audio.tone(330, 0.5, 0.12, 'triangle', 0, 494); g.ui.toast(`Вал поворачивает: ${g.ws.seen.includes(id) ? this.name(id) : 'незнакомая земля'}`); } }
    if (this.id) this.hd = this.bear(this.id, X, Z); if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = 0.1; this.want = this.avoid(X, Z, this.hd); }
    const mx = (this.has('ring') ? 0.3 : 0.19) + (this.near < 230 ? 0.2 : 0) + (this.id ? 0.3 * clamp((330 - Math.hypot(GATES[this.id].x - X, GATES[this.id].z - Z)) / 120, 0, 1) : 0) + 0.75 * clamp((150 - this.near) / 100, 0, 1), da = ang(this.want - head); this.tr = damp(this.tr, clamp(da * (this.near < 150 ? 1.6 : 0.9), -mx, mx), this.near < 150 ? 5 : 2.2, dt); this.turn(this.tr * dt);
    if (this.W.T.at(X, Z) > -1.2 && !(this.id && Math.hypot(GATES[this.id].x - X, GATES[this.id].z - Z) < 130)) return void this.leave({}, { E: 0, rock: 1 }); // скала: вал рассыпается, доска остаётся на воде
    if (r.state === 'air' && this.id && Math.hypot(GATES[this.id].x - X, GATES[this.id].z - Z) < 60) return void this.leave({}, { E: 1 }); // у ворот прыжок кончается водой, а не песком
    if (r.state === 'air' && !this.up && r.vel.y > 0) { this.up = true; if (this.has('fangs')) r.vel.y *= 1.22; } if (r.state === 'water') this.up = false;
    // ракушки по ходу вала
    if (r.x > this.nx - 230) { const n = this.has('spit') ? 14 : 7, a = 0.12 + 0.2 * Math.random(), p = Math.random() * 6; w.pts = Array.from({ length: n }, (_, i) => ['star', this.nx + i * 8, vOf(0.5 + a * Math.sin(p + i * 0.75))]); this.nx += n * 8 + 120; g.spawn(w); }
    const L = this.pts[this.pts.length - 1]; if (Math.hypot(X - L[0], Z - L[1]) > 45) { this.m += Math.hypot(X - L[0], Z - L[1]); this.pts.push([X | 0, Z | 0]); }
    // голоса островов подпевают в пути
    if (this.st.v.length && (this.sg = (this.sg ?? 5) - dt) < 0) { this.sg = 7; const q = GATES[this.st.v[(this.si = (this.si || 0) + 1) % this.st.v.length]]; q.p.forEach((n, i) => g.audio.tone(q.f[n], 1.1, 0.035, 'sine', i * 0.34, q.f[n] * 1.002)); }
  }
  // сход: у ворот вал ложится и отдаёт ход доске, она сама скользит к песку
  leave(inp, c) {
    const g = this.g, r = g.r, w = this.w || g.w, X = wx(r.x, r.pos.z), Z = wz(r.x, r.pos.z), d = this.id ? Math.hypot(GATES[this.id].x - X, GATES[this.id].z - Z) : 1e9; if (inp.leave) { w.Zend = w.Z; this.w = null; g.ui.toast('Ушёл за гребень'); g.toSea(true); return true; }
    this.lo = c.E < 0.4 ? (this.lo || 0) + 1 / 60 : 0; if (!(c.rock || this.lo > (d < 190 ? 0.05 : 0.9) || w.amp < 0.45 || d < 52 || this.W.T.at(X, Z) > -1.6)) return false; this.lo = 0; w.Zend = w.Z; this.w = null; g.toSea(false); r.sp = 9; const S = this.st;
    if (d < 190) { r.a = ang(this.bear(this.id, X, Z) - fr.a); g.cy = r.a; this.r0 = this.run = 9 + Math.max(0, d - 60) / 8.5; this.pts.push([GATES[this.id].x, GATES[this.id].z]); S.n++; S.log.push({ a: this.from, b: this.id, m: Math.round(this.m + d), p: this.pts }); if (S.log.length > 8) S.log.shift(); g.keep(); if (this.id !== 'dawn' && !this.has(this.id)) setTimeout(() => this.W.on && g.ui.toast('На берегу стоит камень. Он гудит'), 3800); } else { this.run = 0; const f = this.safe; if (f && this.W.T.at(X, Z) > -2) { const old = r.pos.clone(); r.x = lx(f[0], f[1]); r.z = lz(f[0], f[1]); r.pos.set(r.x, 0, r.z); g.glide(old, 0.9, 1.5); r.sp = 1; g.burst(r.pos, 60, 0.35, 7); } r.a = ang(this.hd - fr.a); g.cy = r.a; g.ui.toast(c.rock ? 'Вал разбился о камни. Позови другой' : 'Мелко: вал лёг. Отойди на глубину и позови снова'); } return true;
  }
  glide(dt) { const g = this.g, r = g.r; if (r.state !== 'sea') { this.run = 0; return; } this.run -= dt; const q = GATES[this.id]; if (!q || this.run < this.r0 - 1.6 && (Math.abs(g.input.steer) > 0.3 || g.input.down)) { this.run = 0; return; } /* поворот, зажатый ещё на валу, скольжение не срывает */ const X = wx(r.x, r.z), Z = wz(r.x, r.z); r.a += clamp(ang(this.bear(this.id, X, Z) - fr.a - r.a), -1.5 * dt, 1.5 * dt); r.sp = Math.max(r.sp, 8.5); if (Math.random() < dt * 40) this.W.scn.spray(r.x - Math.cos(r.a), r.pos.y + 0.1, r.z - Math.sin(r.a), Math.random() * 2 - 1, 1 + Math.random(), Math.random() * 2 - 1, 0.18, 0.7); }

  // ---------- поющий камень ----------
  hint(X, Z) {
    if (this.g.r.state !== 'foot' || !this.ready || this.ec) return null; for (const s of Object.values(this.S)) { if (Math.hypot(s.x - X, s.z - Z) > 4.2) continue; if (s.id === 'dawn') { const n = this.st.v.length; return n < FAR.length ? [`Камень ждёт голоса островов: ${n} из ${FAR.length}`, () => this.g.ui.toast(n ? 'Камень тихо вторит: ' + this.st.v.map((k) => this.name(k)).join(', ') : 'Уплыви на вале к другому острову. Там стоит такой же камень')] : ['Сыграть песню островов', () => this.song()]; } return [this.has(s.id) ? 'Послушать камень снова' : 'Ответить камню', () => this.echo(s)]; } return null;
  }
  seat(s) { const g = this.g, r = g.r, W = this.W, old = r.pos.clone(), X = s.x + s.ix * 2.1 - s.iz * 1.7, Z = s.z + s.iz * 2.1 + s.ix * 1.7; r.x = lx(X, Z); r.z = lz(X, Z); r.fx = r.fz = r.vy = 0; r.y = W.floor(X, Z, 9); r.ground = true; r.pos.set(r.x, r.y, r.z); r.a = ang(Math.atan2(-s.iz, -s.ix) - fr.a); g.glide(old, 0.6, 0.2); let d = 13; while (d < 60 && this.W.T.at(s.x - s.ix * d, s.z - s.iz * d) > -0.8) d += 1; this.C.forEach((c, i) => { const v = (i - 1.5) * 5.6 - 6.5; c.x = s.x - s.ix * d + s.iz * v; c.z = s.z - s.iz * d - s.ix * v; c.m.position.set(c.x, -0.3, c.z); c.m.material.uniforms.uC.value.set(...(s.q.c || [0.6, 0.95, 1])); }); }
  echo(s) { this.seat(s); this.ec = { s, len: 3, k: 'play', i: 0, t: -1.0, prev: -1, miss: 0 }; this.keys(true, 'Слушай'); }
  note(i, q, vol = 1) { const g = this.g, c = this.C[i], f = q.f[i]; c.k = 1.15; g.audio.tone(f, 1.5, 0.2 * vol, 'sine', 0, f * 1.002); g.audio.tone(f * 2, 0.9, 0.06 * vol, 'triangle', 0.01, f * 2); g.audio.noise(900, 300, 0.7, 0.16 * vol, 'lowpass'); this.W.scn.ripple.splat(c.x, c.z, 1.6, -0.4, 0.8); this.lit(i); if (this.ec) this.ec.s.k = 1.6; }
  pre(inp) { // пока говорит камень, стрелки и WASD принадлежат ему
    const e = this.ec; if (!e) return inp; const n = this.tap ?? (inp.steer > 0.5 ? 0 : inp.steer < -0.5 ? 3 : inp.up ? 2 : inp.down ? 1 : -1); this.tap = undefined; if (e.k === 'hear' && n >= 0 && n !== e.prev) this.answer(n); e.prev = n; if (e.k !== 'win' && inp.exit && e.t9 > 0.6) { this.ec = null; this.keys(false); this.W.eh = true; } this.g.r.jh = true; return { steer: 0 };
  }
  answer(n) {
    const e = this.ec, q = e.s.q; this.note(n, q); if (n === q.p[e.i]) { if (++e.i >= e.len) { if (e.len < q.p.length) { e.len = q.p.length; e.k = 'play'; e.i = 0; e.t = -1.3; this.keys(true, 'Верно. Теперь весь напев'); } else this.win(); } }
    else { e.k = 'play'; e.i = 0; e.t = -1.5; e.miss++; this.keys(true, 'Камень повторит'); this.g.audio.tone(110, 0.5, 0.14, 'sine', 0.15, 92); }
  }
  win() { const e = this.ec, g = this.g, id = e.s.id, first = !this.has(id); e.k = 'win'; setTimeout(() => this.W.on && this.W.goal(), 100); e.t = 0; this.keys(false); e.s.q.p.forEach((n, i) => setTimeout(() => this.ec === e && this.note(n, e.s.q, 0.8), 260 * i)); if (!first) return; this.st.v.push(id); g.reward(60); g.keep(); setTimeout(() => { if (!this.W.on) return; g.ui.announce(e.s.q.voice, 'flow'); g.ui.toast(e.s.q.gift + (this.st.v.length >= FAR.length ? '. Все голоса с тобой: камень ждёт дома' : '')); g.audio.flow(); }, 1500); }
  song() { const g = this.g, s = this.S.dawn, first = !this.st.song; this.seat(s); const L = []; for (const k of this.st.v) for (const n of GATES[k].p) L.push([n, GATES[k]]); this.ec = { s, k: 'song', L, i: 0, t: -0.6 }; if (first) { this.st.song = true; g.keep(); } this.first = first; }
  echoStep(dt) {
    const e = this.ec, g = this.g, W = this.W, s = e.s; e.t += dt; e.t9 = (e.t9 || 0) + dt; g.cy = ang(g.cy + ang(Math.atan2(-s.iz, -s.ix) + 0.1 - fr.a - g.cy) * (1 - Math.exp(-3.5 * dt))); g.cp += (0.1 - g.cp) * (1 - Math.exp(-3 * dt));
    if (e.k === 'play' && e.t > 0) { if (e.i < e.len) { this.note(s.q.p[e.i++], s.q); e.t = -0.62; if (e.i >= e.len) e.t = -0.7; } else { e.k = 'hear'; e.i = 0; this.keys(true, 'Повтори'); } }
    else if (e.k === 'song' && e.t > 0) { if (e.i < e.L.length) { const [n, q] = e.L[e.i++]; this.C[n].m.material.uniforms.uC.value.set(...q.c); this.note(n, q, 0.8); e.t = -0.3; } else { this.ec = null; if (this.first) { g.reward(300); g.ui.announce('ПЕСНЯ АРХИПЕЛАГА', 'flow'); g.ui.toast('Море запомнило тебя. Валы дороги стали выше'); g.audio.cheer(); } } }
    else if (e.k === 'win') { for (const c of this.C) c.k = Math.max(c.k, 1.7 * Math.min(1, e.t * 2) * (e.t < 2.6 ? 1 : 0)); s.k = 2; if (e.t > 3.4) this.ec = null; } void W;
  }
  keys(on, txt) { let el = this.el; if (!el) { if (!on) return; el = this.el = document.createElement('div'); el.id = 'echo'; el.innerHTML = '<p></p>' + KEYS.map((k, i) => `<button data-i="${i}">${k}</button>`).join(''); el.onpointerdown = (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); this.tap = +b.dataset.i; } }; document.querySelector('#hud').append(el); } el.hidden = !on; if (on && txt) el.firstChild.textContent = txt; }
  lit(i) { const b = this.el && this.el.querySelectorAll('button')[i]; if (!b) return; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }

  // ---------- птицы ----------
  flock(dt) {
    const g = this.g, r = g.r, id = this.w ? this.id : this.aim, X = wx(r.pos.x, r.pos.z), Z = wz(r.pos.x, r.pos.z), on = id && (this.w || r.state === 'sea'); this.bk = damp(this.bk, on ? 1 : 0, on ? 0.9 : 0.5, dt); this.birds.visible = this.bk > 0.02 || this.wm > 0; if (this.bk <= 0.02) { this.bp.y = -60; return; }
    if (on) { const a = this.bear(id, X, Z), R = this.w ? 58 : 44, tx = X + Math.cos(a) * R, tz = Z + Math.sin(a) * R, ty = (this.w ? r.pos.y + 8 : 9); if (this.bp.y < -10) this.bp.set(X + Math.cos(a) * 130, 42, Z + Math.sin(a) * 130); const k = 1 - Math.exp(-1.5 * dt); this.bp.x += (tx - this.bp.x) * k; this.bp.z += (tz - this.bp.z) * k; this.bp.y += (ty - this.bp.y) * k; this.ba = a; } else { this.bp.x += Math.cos(this.ba || 0) * 14 * dt; this.bp.z += Math.sin(this.ba || 0) * 14 * dt; this.bp.y += 5 * dt; }
    const a = this.ba || 0, t = g.t || 0; for (let i = 0; i < NB; i++) { const s = i % 2 ? 1 : -1, n = Math.ceil(i / 2), u = -n * 2.0 + 0.7 * Math.sin(t * 0.7 + i * 2), v = s * n * 1.7 + 0.6 * Math.sin(t * 0.5 + i); D.position.set(this.bp.x + Math.cos(a) * u - Math.sin(a) * v, this.bp.y + 0.7 * Math.sin(t * 0.9 + i * 1.3), this.bp.z + Math.sin(a) * u + Math.cos(a) * v); D.rotation.set(0.12 * Math.sin(t * 0.6 + i), -a, 0, 'YXZ'); D.scale.setScalar(Math.max(0.001, 1.25 * Math.min(1, this.bk * 1.5))); D.updateMatrix(); this.birds.setMatrixAt(i, D.matrix); } this.birds.instanceMatrix.needsUpdate = true;
  }
  step(dt) {
    if (this.wm > 0) { if (--this.wm === 0) for (const s of Object.values(this.S)) s.G.children.forEach((o) => { o.frustumCulled = true; }); } if (this.w) this.ride(dt); if (this.run > 0) this.glide(dt); if (this.ec) this.echoStep(dt); this.flock(dt); const g = this.g, scn = this.W.scn;
    for (const s of Object.values(this.S)) { const own = s.id === 'dawn' ? this.st.v.length / FAR.length : this.has(s.id) ? 1 : 0; s.k = damp(s.k, 0, 1.8, dt); const c = s.q.c || [0.6, 0.95, 1], q = 0.10 + 0.5 * own + s.k + (own < 1 && s.id !== 'dawn' ? 0.22 + 0.2 * Math.sin(g.t * 1.7) : 0); s.m.color.setRGB(c[0] * q, c[1] * q, c[2] * q); }
    for (const c of this.C) { c.k = damp(c.k, 0, 1.9, dt); const k = Math.min(1, c.k); c.m.visible = c.k > 0.02 || this.wm > 0; if (c.k <= 0.02) continue; c.m.scale.set(1, 0.05 + 6.2 * c.k, 1); c.m.material.uniforms.uK.value = k; const x = lx(c.x, c.z), z = lz(c.x, c.z), h = 6 * c.k; for (let i = 0; i < 16 * k; i++) { const a = Math.random() * TAU, lo = i % 3 === 0, q = lo ? 3.4 : 1.7; scn.spray(x + Math.cos(a) * 0.5, lo ? 0.2 : h * (0.35 + 0.65 * Math.random()), z + Math.sin(a) * 0.5, Math.cos(a) * q, (lo ? 3 : 1.5) + 3 * Math.random(), Math.sin(a) * q, 0.16 + 0.26 * Math.random(), 1.0, FOAM, 0.85); } }
    // непройденный камень слышно издали: по нему идут, когда не видно
    if (!this.ec && g.r.state === 'foot' && (this.hm = (this.hm || 0) - dt) < 0) { this.hm = 2.6; const X = wx(g.r.x, g.r.z), Z = wz(g.r.x, g.r.z); for (const id of FAR) { const s = this.S[id], d = Math.hypot(s.x - X, s.z - Z); if (d < 70 && !this.has(id)) { g.audio.tone(s.q.f[s.q.p[0]], 2.2, 0.09 * (1 - d / 75), 'sine', 0, s.q.f[s.q.p[0]] * 1.003); s.k = Math.max(s.k, 0.6); } } } void T1; void amb;
  }
  // пройденные дороги на карте
  draw(x, P) { x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; for (const L of this.st.log) for (const [w, c] of [[6, '#fff1d6aa'], [2.6, '#1f7f8c']]) { x.lineWidth = w; x.strokeStyle = c; x.setLineDash([9, 7]); x.beginPath(); L.p.forEach(([X, Z], i) => { const [u, v] = P(X, Z); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); } x.setLineDash([]); for (const id of this.st.v) { const [u, v] = P(GATES[id].x, GATES[id].z), c = GATES[id].c.map((q) => Math.round(q * 200)); for (const [r, f] of [[10, '#fff1d6'], [6.5, `rgb(${c})`]]) { x.fillStyle = f; x.beginPath(); x.arc(u, v, r, 0, TAU); x.fill(); } } x.restore(); }
}
