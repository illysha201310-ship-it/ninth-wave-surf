// Живой риф: коралловые бугры и сады на них, пояса глубин, облака мелкой рыбы, гроты с настоящими стенами, струи воздуха, морской снег.
// Бугры считаются по клеткам моря из одной формулы, поэтому риф везде один и тот же и нигде не хранится.
import * as THREE from '../vendor/three.module.js';
import { LIB, pbr } from './assets.js';
import { sculptA, slices, ell, cone, fn, field } from './sculpt.js';
import { gateAt } from './terrain.js';

const cs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const D = new THREE.Object3D(), C = new THREE.Color(), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V3(), N = V3(), T = V3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
export const FORM = ['stag', 'finger', 'brain', 'table', 'tube', 'fan', 'barrel', 'lettuce', 'soft', 'anem', 'whip'], F = Object.fromEntries(FORM.map((k, i) => [k, i]));
const SIZE = [0.8, 0.72, 0.66, 0.85, 0.66, 0.85, 0.62, 0.72, 0.62, 0.55, 0.8], GAIN = [1, 1, 1, 1, 1, 1, 1.7, 2.3, 2.5, 2.4, 2.2], NEARN = [80, 70, 60, 50, 60, 70, 46, 70, 80, 70, 60], FARN = 620;
// пояса: что растёт сверху, что на склоне, какие краски. Глубже пластины, веера и губки сменяют твёрдые сады
const ZONES = [
  { d: 7, top: ['stag', 'brain', 'finger', 'anem', 'table', 'soft'], side: ['brain', 'soft', 'finger', 'lettuce'], pal: ['#ffb43c', '#ff7d5e', '#f7d86a', '#7fd6b8', '#ff94b8', '#c9e07a'] },
  { d: 15, top: ['table', 'lettuce', 'stag', 'soft', 'anem', 'finger'], side: ['fan', 'lettuce', 'tube', 'soft'], pal: ['#ff6a88', '#c98bff', '#5fd0d8', '#ffa24a', '#ff5fb0', '#8fb0ff'] },
  { d: 99, top: ['barrel', 'whip', 'lettuce', 'fan', 'soft'], side: ['fan', 'tube', 'whip', 'barrel'], pal: ['#e0405a', '#ff8a35', '#8c62e8', '#3f8fe0', '#f0c04a', '#d94fa8'] },
].map((z) => ({ ...z, top: z.top.map((k) => F[k]), side: z.side.map((k) => F[k]), pal: z.pal.map((c) => { C.set(c); return [C.r * 1.35, C.g * 1.35, C.b * 1.35]; }) }));
const CELL = 11.5, RR = 76;

// гроты: тело из лепки. Поле расстояний одно и для картинки, и для стен, об которые упирается пловец и камера
const GROTS = {
  arch: { body: [ell(0, 1.2, 0, 10.5, 6.0, 8.0, 2), ell(6, 0.4, 4, 6.5, 4.4, 5.5, 2), ell(-7, 0.2, -3, 6, 4, 5.5, 2)], hall: [0, 2.5, 0, 4.0, 2.5, 3.6], runs: [[0, 2.0, 0, -1, 1.8, 12, 1.9], [2, 2.1, 0, 14, 1.6, -5, 1.8], [-1, 4.2, -1, -2, 9, -2, 1.3]] },
  long: { body: [ell(0, 1.4, 0, 16, 6.6, 8.6, 2), ell(12, 0.8, 5, 8, 5.2, 7, 2), ell(-12, 0.6, -5, 8.5, 5, 7, 2)], hall: [1, 2.8, 0, 5.2, 3.0, 4.0], runs: [[0, 2.2, 0, -11, 2.0, -4, 1.9], [-11, 2.0, -4, -17, 1.7, -14, 1.8], [2, 2.4, 0, 12, 2.3, 5, 1.9], [12, 2.3, 5, 21, 1.8, 12, 1.8]] },
};

export function createReef(W, U, terr, spray) {
  const at = terr.at, R2 = LIB.reef2, L0 = [], L1 = [], grow = 'p*=.04+.96*smoothstep(1.2,2.8,distance(cameraPosition,(modelMatrix*vec4(o,1.)).xyz));', bend = (k) => `p.xz+=vec2(sin(uT*1.1+o.x+p.y*1.4),cos(uT*.9+o.z+p.y))*p.y*p.y*${k};`, MOVE = { fan: bend('.07'), soft: bend('.05'), whip: bend('.06'), anem: 'float aw=max(0.,p.y-.12);p.x+=sin(uT*1.6+position.z*7.+o.x)*aw*.34;p.z+=cos(uT*1.3+position.x*7.+o.z)*aw*.34;' };
  const paint = 'float cn=texture2D(uN,(vWP.xz+vWP.y)*.35).r;diffuseColor.rgb*=.66+.66*cn;', glow = '(uPl+uCav*.55)*diffuseColor.rgb*.9*pow(texture2D(uN,vWP.xz*.35+uT*.01).g,3.)';
  for (const k of FORM) { const S = LIB.reef[k + '0'] ? LIB.reef : R2, m = pbr(S[k + '0'].material, { move: grow + (MOVE[k] || ''), rough: 0.8, env: 0.75, paint, glow }); for (const [l, L, n] of [['0', L0, NEARN[F[k]]], ['1', L1, FARN]]) { const q = new THREE.InstancedMesh(S[k + l].geometry, m, n); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); q.count = 0; q.frustumCulled = false; W.add(q); L.push(q); } }
  // камень рифа: известняк в розовой корке, в нишах темнее
  const ROCK = 'float r1=texture2D(uN,vWP.xz*.11+vWP.y*.07).r,r2=texture2D(uN,vec2(vWP.x+vWP.z,vWP.y*1.3)*.43).r,r3=texture2D(uN,vWP.zy*1.3+vWP.x*.7).r;diffuseColor.rgb*=mix(vec3(.80,.76,.70),mix(vec3(.80,.42,.46),vec3(.52,.50,.30),ss(.40,.62,r2)),ss(.38,.62,r1))*(.55+.55*r2+.45*r3);';
  const bm = pbr(R2.bommie0.material, { paint: ROCK, env: 0.6, rough: 0.9 }); bm.color.setRGB(1.12, 1.0, 0.92);
  const BN = [44, 150], bom = ['0', '1'].map((l, i) => { const q = new THREE.InstancedMesh(R2['bommie' + l].geometry, bm, BN[i]); q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BN[i] * 3).fill(1), 3); q.count = 0; q.frustumCulled = false; W.add(q); return q; });

  // точки на поверхности: куда садится коралл
  function* skinG(g, n, far, ok = () => true) { const p = g.attributes.position, q = g.attributes.normal, L = []; for (let i = 0; i < 4000 && L.length < n; i++) { if (i % 60 === 0) yield; const k = (cs(i, 5.3) * p.count) | 0, a = [p.getX(k), p.getY(k), p.getZ(k)], b = [q.getX(k), q.getY(k), q.getZ(k)]; if (b[1] < -0.12 || !ok(a, b) || L.some((o) => Math.hypot(o[0] - a[0], o[1] - a[1], o[2] - a[2]) < far)) continue; L.push([...a, ...b, k]); } return L; } const skin = (...a) => { const g = skinG(...a); let r; do r = g.next(); while (!r.done); return r.value; };
  const SK = skin(R2.bommie0.geometry, 130, 0.13, (a) => a[1] > -0.35); const BB = R2.bommie0.geometry; BB.computeBoundingBox();
  const zone = (y, r) => ZONES[-y < 7 + r * 3 ? 0 : -y < 15 + r * 4 ? 1 : 2];
  const plantOn = (out, x, y, z, nx, ny, nz, s, k, col, r) => { N.set(nx, ny, nz).lerp(UP, k === F.fan || k === F.whip || k === F.barrel ? 0.75 : k === F.lettuce ? 0.45 : 0.35).normalize(); Q.setFromUnitVectors(UP, N).multiply(Q2.setFromAxisAngle(UP, r * TAU)); const e = s * SIZE[k]; P.set(x - N.x * 0.06 * e, y - N.y * 0.06 * e, z - N.z * 0.06 * e); M1.compose(P, Q, T.set(e, e * (0.85 + 0.35 * cs(r * 90, 3)), e)); out.push({ k, x, y, z, s: e, m: M1.toArray(), c: col.map((v) => v * GAIN[k] * (0.85 + 0.3 * cs(r * 50, k))) }); };

  let sites = []; const cells = new Map(), clearOf = (x, z) => sites.every((s) => Math.hypot(s.x - x, s.z - z) > s.r);
  function cell(i, j) { // одна клетка моря: бугор с садом или ничего
    const key = i * 4096 + j; let o = cells.get(key); if (o !== undefined) return o; o = null; const a = cs(i, j + 0.7), b = cs(j + 0.4, i), x = (i + 0.15 + 0.7 * a) * CELL, z = (j + 0.15 + 0.7 * b) * CELL, y = at(x, z), c = cs(i + 0.3, j + 0.9), den = terr.nAt(x * 0.0053, z * 0.0053) * 0.5 + terr.nAt(x * 0.021, z * 0.021) * 0.5;
    if (y < -2.6 && y > -30 && gateAt(x, z) > 30 && clearOf(x, z) && (den > 0.475 || c < 0.12)) {
      const big = c > 0.86 ? 1.55 : 1, s = Math.min((1.25 + 2.1 * cs(i + 4, j + 2)) * big * (0.7 + ss(0.47, 0.6, den) * 0.5), (-y - 1.1) / 1.25), Z = zone(y, cs(i, 9 + j)), G = [], kin = [0, 1, 2].map((n) => cs(i + n, j + 31)), hue = [0, 1, 2].map((n) => Z.pal[(cs(i + n * 3, j + 17) * Z.pal.length) | 0]);
      if (s > 0.7) {
        const ry = a * TAU, sy = s * (0.75 + 0.45 * b), yb = y + sy * 0.30; Q.setFromAxisAngle(UP, ry); const m = M2.compose(P.set(x, yb, z), Q, T.set(s, sy, s)).toArray(), M = M2.clone(), n = Math.min(SK.length, (22 + s * 24) | 0), q9 = 0.72 + 0.5 * b;
        for (let k = 0; k < n; k++) { const p = SK[(k * 7 + ((c * 100) | 0)) % SK.length]; P.set(p[0], p[1], p[2]).applyMatrix4(M); if (P.y < at(P.x, P.z) - 0.05) continue; N.set(p[3] / s, p[4] / sy, p[5] / s).normalize().applyAxisAngle(UP, ry); const r = cs(k * 3.1 + i, j), pt = cs(Math.round(p[0] * 1.7) + i, Math.round(p[2] * 1.7) + j * 3), q = r < 0.72 ? pt : r, who = q < 0.45 ? 0 : q < 0.75 ? 1 : 2, L = N.y > 0.45 ? Z.top : Z.side, e = (0.42 + 0.62 * cs(k, i + j) ** 1.6) * (0.75 + 0.16 * s); if (P.y + e > -0.35) continue; plantOn(G, P.x, P.y, P.z, N.x, N.y, N.z, e, L[(kin[who] * L.length) | 0], hue[who], cs(k, r)); }
        const nf = 3 + ((c * 6) | 0); for (let k = 0; k < nf; k++) { const f = cs(k, i * 3 + j) * TAU, d = s * (1.15 + 0.7 * cs(k + 8, j)), X = x + Math.cos(f) * d, Zz = z + Math.sin(f) * d, Y = at(X, Zz); if (Y < -2) plantOn(G, X, Y, Zz, 0, 1, 0, 0.45 + 0.5 * cs(k, j), Z.top[(cs(k, i) * Z.top.length) | 0], hue[k % 3], cs(k, 7 + i)); }
        o = { x, y: yb, z, s, sy, m, G, q: [q9, q9, q9 * 1.03], cloud: c > 0.35 && s > 1.4 };
      }
    }
    if (cells.size > 3000) cells.clear(); cells.set(key, o); return o;
  }

  // ---------- гроты ----------
  const caves = []; const caveM = pbr(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), { paint: ROCK + 'vec3 gw9=pow(abs(normalize(cross(dFdx(vWP),dFdy(vWP)))),vec3(4.))+1e-4;', env: 0.5, glow: 'uCav*mix(vec3(.02,.30,.42),vec3(.16,.10,.46),ss(.42,.58,texture2D(uN,vWP.xz*.05).r))*ss(.95,.4,vColor.r)*(.05+1.5*pow(ss(.40,.74,dot(vec3(texture2D(uN,vWP.zy*.9).g,texture2D(uN,vWP.xz*.9).g,texture2D(uN,vWP.xy*.9).g),gw9/(gw9.x+gw9.y+gw9.z))),2.)*ss(.48,.66,texture2D(uN,vWP.zy*.13+vWP.x*.09).r))' }); caveM.color.setRGB(0.50, 0.43, 0.39);
  const shapes = {}; async function addCave(id, kind, x, z, turn) {
    const K = GROTS[kind], hull = field(K.body), cuts = [ell(...K.hall, 0.8, { cut: 1 }), ...K.runs.map((r) => cone(...r.slice(0, 6), r[6], r[6] * 1.12, 0.7, { cut: 1 }))], F0 = field([...K.body, ...cuts]);
    if (!shapes[kind]) { const g = await sculptA([...K.body, ...cuts, fn((X, Y) => -3.2 - Y, 0.2, { and: 1 })], '#ffffff', [], 0.34), p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color, wob = (X, Y, Z) => 0.34 * Math.sin(X * 1.3 + Z * 0.7) * Math.sin(Y * 1.7 + X * 0.4) + 0.20 * Math.sin(X * 2.9 - Y * 2.1) * Math.sin(Z * 3.1 + 1) + 0.10 * Math.sin(X * 6.1 + Z * 5.3) * Math.sin(Y * 6.7) + 0.55 * ss(-0.6, 0.2, hull(X, Y, Z)) * (Math.abs(Math.sin(X * 0.62 + Math.sin(Z * 0.5) * 1.6)) * Math.abs(Math.sin(Z * 0.71 + X * 0.2)) * 1.6 - 0.4);
      await slices((function* () { for (let i = 0; i < p.count; i++) { if (i % 300 === 0) yield; const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), w = wob(X, Y, Z), ins = ss(-0.3, -1.6, hull(X, Y, Z)), l = 1 - 0.72 * ins; p.setXYZ(i, X + q.getX(i) * w, Y + q.getY(i) * w, Z + q.getZ(i) * w); c.setXYZ(i, l, l * (1 + 0.04 * ins), l * (1 + 0.12 * ins)); } yield; g.computeVertexNormals(); yield; g.computeBoundingSphere(); })()); shapes[kind] = g; }
    { let bt = turn, bs = -1e9; for (let i = 0; i < 36; i++) { const t = turn + i * TAU / 36, u = Math.cos(t), v = Math.sin(t); let s = 9; for (const r of K.runs) for (const k of [0.55, 0.8, 1]) if (r[4] < 6) { const X = r[0] + (r[3] - r[0]) * k, Y = r[1] + (r[4] - r[1]) * k, Z = r[2] + (r[5] - r[2]) * k; s = Math.min(s, at(x, z) - 0.15 + Y - at(x + X * u + Z * v, z - X * v + Z * u)); } if (s > bs) { bs = s; bt = t; } } turn = bt; } // входы смотрят туда, где дно ниже
    const g = shapes[kind], y = at(x, z) - 0.15, m = new THREE.Mesh(g, caveM), ca = Math.cos(turn), sa = Math.sin(turn); m.position.set(x, y, z); m.rotation.y = turn; m.visible = false; W.add(m);
    const loc = (X, Y, Z) => { X -= x; Z -= z; return [X * ca - Z * sa, Y - y, X * sa + Z * ca]; }, wor = (X, Y, Z) => [x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca], q = { id, x, y, z, r: 27, m, G: [], loc, wor, gate: wor(...K.runs[0].slice(3, 6)), hall: wor(K.hall[0], K.hall[1], K.hall[2]), top: y + K.hall[1] + K.hall[4], f: (X, Y, Z) => { const [a, b, c] = loc(X, Y, Z); return F0(a, b, c); }, inside: (X, Y, Z) => { const [a, b, c] = loc(X, Y, Z); return hull(a, b, c) < -0.5 ? 1 : 0; } };
    const dep = zone(y, 0.5), L = await slices(skinG(g, 620, 0.62)); await slices((function* () { for (let i = 0; i < L.length; i++) { if (i % 12 === 0) yield; const p = L[i]; const [X, Y, Z] = wor(p[0], p[1], p[2]), ins = hull(p[0], p[1], p[2]) < -1; if (Y < at(X, Z) + 0.05 || Y > -1.2) continue; if (ins && (Math.hypot(p[0] - K.hall[0], p[2] - K.hall[2]) < 1.9 || cs(i, 4) < 0.74)) continue; if (!ins && terr.nAt(X * 0.09, Z * 0.09) < 0.40) continue; const nx = p[3] * ca + p[5] * sa, nz = -p[3] * sa + p[5] * ca, S = p[4] > 0.45 ? dep.top : dep.side, h = dep.pal[(cs((p[0] / 4) | 0, (p[2] / 4) | 0) * dep.pal.length) | 0], k = ins ? [F.anem, F.tube, F.soft][(cs(i, 2) * 3) | 0] : S[(cs((p[0] / 5) | 0, (p[2] / 5) | 0) * S.length) | 0]; plantOn(q.G, X, Y, Z, nx, p[4], nz, ins ? 0.35 + 0.5 * cs(i, 8) : 0.62 + 0.95 * cs(i, 8) ** 1.5, k, ins ? [0.3, 0.9, 1.1] : h, cs(i, 6)); } })());
    caves.push(q); sites.push({ x, z, r: 30 }); cells.clear(); rx = 1e9; return q;
  }

  // ---------- расстановка вокруг пловца ----------
  let rx = 1e9, rz = 1e9; const near = [], cnt0 = FORM.map(() => 0), cnt1 = FORM.map(() => 0);
  const put = (Ms, k, n, o) => { const Mh = Ms[k]; if (n[k] >= Mh.instanceMatrix.count) return false; Mh.instanceMatrix.array.set(o.m, n[k] * 16); Mh.instanceColor.array.set(o.c, n[k] * 3); n[k]++; return true; };
  function plant(X, Z) {
    if (Math.hypot(X - rx, Z - rz) < 5) return; rx = X; rz = Z; near.length = 0; cnt0.fill(0); cnt1.fill(0); const nb = [0, 0], all = [], i0 = Math.floor((X - RR) / CELL), i1 = Math.ceil((X + RR) / CELL), j0 = Math.floor((Z - RR) / CELL), j1 = Math.ceil((Z + RR) / CELL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const o = cell(i, j); if (!o) continue; const d = Math.hypot(o.x - X, o.z - Z); if (d > RR) continue; o.d = d; all.push(o); if (d < 40) near.push(o); }
    all.sort((a, b) => a.d - b.d); for (const o of all) { const l = o.d < 26 && nb[0] < BN[0] ? 0 : 1; if (nb[l] < BN[l]) { bom[l].instanceMatrix.array.set(o.m, nb[l] * 16); bom[l].instanceColor.array.set(o.q, nb[l] * 3); nb[l]++; } }
    const sow = (o, d) => { for (const g of o.G) { const e = Math.hypot(g.x - X, g.z - Z); if (e > api.far * 26 && g.s < 0.42 + (e - api.far * 26) * 0.016 / api.far) continue; if (!(e < 10.5 * api.far && put(L0, g.k, cnt0, g))) put(L1, g.k, cnt1, g); } }; for (const q of caves) { const d = Math.hypot(q.x - X, q.z - Z); q.m.visible = d < 110; if (d < 90) sow(q, d); } for (const o of all) sow(o, o.d);
    L0.forEach((q, i) => { q.count = cnt0[i]; }); L1.forEach((q, i) => { q.count = cnt1[i]; }); bom.forEach((q, i) => { q.count = nb[i]; }); for (const q of [...L0, ...L1, ...bom]) { q.visible = q.count > 0; q.instanceMatrix.clearUpdateRanges(); q.instanceMatrix.addUpdateRange(0, q.count * 16); q.instanceColor.clearUpdateRanges(); q.instanceColor.addUpdateRange(0, q.count * 3); q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }
    clouds(all);
  }

  // ---------- облака мелкой рыбы над буграми: всё движение считает видеокарта ----------
  const FN = 420; let cl = null, ca4 = null; { const v = [], c = [], t = (a, b, d, k) => { for (const q of [a, b, d]) { v.push(...q); c.push(...k); } }, A = [1, 1, 1], B = [0.55, 0.6, 0.75]; for (const e of [1, -1]) { t([0.5, 0, 0], [0.05, 0.19, 0.07 * e], [0.05, -0.17, 0.07 * e], A); t([0.05, 0.19, 0.07 * e], [-0.38, 0.02, 0], [0.05, -0.17, 0.07 * e], A); t([-0.34, 0, 0], [-0.62, 0.17, 0], [-0.52, 0, 0], B); t([-0.34, 0, 0], [-0.52, 0, 0], [-0.62, -0.17, 0], B); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); ca4 = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4); g.setAttribute('aC', ca4); const s = new Float32Array(FN * 4); for (let i = 0; i < FN * 4; i++) s[i] = cs(i, 21); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = 0; cl = g; }
  function clouds(all) { let n = 0; for (const o of all) { if (!o.cloud || o.d > 46) continue; const m = 14 + ((o.s * 6) | 0); for (let i = 0; i < m && n < FN; i++) ca4.setXYZW(n++, o.x, o.y + o.sy * 0.9 + 0.5, o.z, o.s); if (n >= FN) break; } cl.instanceCount = n; ca4.needsUpdate = true; }
  const api = { far: 1, stand(x, y, z, k) { const m = new THREE.Mesh(R2.bommie0.geometry, bm); m.scale.set(0.62, 0.5, 0.62); m.position.set(x, y + 0.22, z); m.rotation.y = k; return m; }, caves, sites, near, addCave, plant, L0, L1, bom, FN, fishG: cl, free: clearOf, keep(x, z, r) { sites.push({ x, z, r }); cells.clear(); rx = 1e9; },
    // расстояние до камня: меньше нуля внутри. Бугры эллипсоиды, гроты из своего поля
    solid(X, Y, Z) { let d = 9; for (const q of caves) if (Math.hypot(q.x - X, q.z - Z) < q.r) d = Math.min(d, q.f(X, Y, Z)); for (const o of near) { const u = (X - o.x) / (o.s * 0.98), v = (Y - o.y) / (o.sy * 0.86), w = (Z - o.z) / (o.s * 0.92), l = Math.hypot(u, v, w); if (l < 3) d = Math.min(d, (l - 1) * Math.min(o.s, o.sy) * 0.9); } return d; },
    push(p, R) { let hit = 0; for (let n = 0; n < 3; n++) { const d = this.solid(p.x, p.y, p.z); if (d >= R) break; const e = 0.12, gx = this.solid(p.x + e, p.y, p.z) - this.solid(p.x - e, p.y, p.z), gy = this.solid(p.x, p.y + e, p.z) - this.solid(p.x, p.y - e, p.z), gz = this.solid(p.x, p.y, p.z + e) - this.solid(p.x, p.y, p.z - e), l = Math.hypot(gx, gy, gz) || 1, k = Math.min(R - d, 0.6); p.x += gx / l * k; p.y += gy / l * k; p.z += gz / l * k; hit = 1; } return hit; },
    cave(X, Y, Z) { for (const q of caves) if (Math.hypot(q.x - X, q.z - Z) < q.r && q.inside(X, Y, Z)) return q; return null; },
    // струя пузырей со дна: возле неё можно дышать
    vent(X, Z) { let b = null, bd = 1e9; const E = 46, i0 = Math.floor(X / E), j0 = Math.floor(Z / E); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { if (cs(i + 3, j + 6) > 0.62) continue; const x = (i + 0.2 + 0.6 * cs(i, j + 2)) * E, z = (j + 0.2 + 0.6 * cs(j, i + 2)) * E, y = at(x, z); if (y > -4.5 || y < -30) continue; const d = Math.hypot(x - X, z - Z); if (d < bd) { bd = d; b = { x, y, z, d }; } } return b; } };
  void spray; return api;
}
