// Морские находки: ракушка (валюта), большая раковина (редкая, ценная), жемчужина (награда за чистую езду).
// Один InstancedMesh на вид: им рисуются и линии на волне, и всё, что летает.
// Полёт в объектив считается в осях камеры (x вправо, y вверх, -z вперёд): предмет уже летит вместе с доской,
// поэтому дуга одинаково читается на любой скорости. Таких полётов мало: общий перерыв и не больше трёх сразу.
import * as THREE from '../vendor/three.module.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R0 = Math.random, R1 = () => R0() * 2 - 1, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
const SMEAR = { shell: 0.7, conch: 0, pearl: 0.45 }, MAX = 96, GAP = 4.5, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V3(), S = V3(), W = V3(), C = new THREE.Color();
const TINT = ['#ff9f80', '#ffd9a6', '#ffb3c4', '#fff0dc', '#d9b8ff'].map((c) => new THREE.Color(c)), WHITE = new THREE.Color(1, 1, 1);
export const GEM = 20; // цена жемчужины в ракушках
export const SIZE = { shell: 0.78, conch: 1.1, pearl: 0.46 };

// сетка nu × nv: f(u, v) отдаёт [x, y, z, r, g, b]
function grid(nu, nv, f, out) { const o = out.p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); out.p.push(q[0], q[1], q[2]); out.c.push(q[3], q[4], q[5]); if (i < nu && j < nv) { const a = o + i * (nv + 1) + j, b = a + nv + 1; out.i.push(a, b, a + 1, b, b + 1, a + 1); } } }
function make(fill) { const o = { p: [], c: [], i: [] }, g = new THREE.BufferGeometry(); fill(o); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); g.computeVertexNormals(); return g; }
// гребешок: две выпуклые створки веером, рёбра до самого края, у замка маленькие ушки
const shellGeo = () => make((o) => {
  for (const side of [1, -1]) grid(54, 12, (u, v) => { const a = (u * 2 - 1) * 1.18, rib = 0.5 + 0.5 * Math.cos(u * TAU * 9), r = (0.05 + 0.95 * v) * (1 - 0.10 * (u * 2 - 1) ** 2) * (1 - 0.07 * (1 - rib) * v), dome = Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.75 * (1 - 0.55 * (u * 2 - 1) ** 4), h = (0.34 * dome + 0.07 * rib * v * (1.1 - v * 0.6)) * (side > 0 ? 1 : 0.75) * side, band = 0.5 + 0.5 * Math.cos(v * 17), k = (0.62 + 0.38 * rib) * (0.86 + 0.14 * band), w = clamp((v - 0.8) * 4, 0, 1); return [Math.sin(a) * r, Math.cos(a) * r - 0.5, h, k + (1 - k) * w, k + (1 - k) * w, k + (1 - k) * w]; }, o);
  grid(10, 8, (u, v) => { const a = u * TAU, b = v * Math.PI, s = Math.sin(b); return [Math.cos(a) * s * 0.36, Math.cos(b) * 0.13 - 0.47, Math.sin(a) * s * 0.13, 0.92, 0.88, 0.86]; }, o);
});
// большая раковина: завиток с шипами и розовым устьем
const conchGeo = () => make((o) => grid(150, 16, (u, v) => {
  const a = u * TAU * 3.7, f = u ** 1.35, b = v * TAU, lip = clamp((u - 0.92) / 0.08, 0, 1), knob = Math.max(0, Math.cos(a * 3.5)) ** 5 * Math.max(0, Math.cos(b - 0.8)) ** 3, r = (0.05 + 0.40 * f) * (1 + 0.42 * knob + 0.28 * lip), R = 0.02 + 0.40 * f, x = R + Math.cos(b) * r, y = 0.85 - 1.22 * u ** 1.4 + Math.sin(b) * r * 1.25;
  const s = 0.5 + 0.5 * Math.sin(a * 5 + b * 2), q = [1, 0.80 - 0.22 * s, 0.52 - 0.22 * s], p = [1, 0.48, 0.56], m = clamp(lip * 1.2 + (Math.cos(b) < -0.3 ? 0.7 : 0), 0, 1); return [Math.cos(a) * x, y, Math.sin(a) * x, q[0], q[1] + (p[1] - q[1]) * m, q[2] + (p[2] - q[2]) * m];
}, o));
const pearlGeo = () => { const g = new THREE.SphereGeometry(1, 24, 16); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };

const MAT = {
  shell: { roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, emissive: 0xff9a78, emissiveIntensity: 0.10 },
  conch: { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, emissive: 0xff8a50, emissiveIntensity: 0.16 },
  pearl: { color: 0xe9d6dc, roughness: 0.22, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 1, iridescenceIOR: 1.7, emissive: 0xffd9c8, emissiveIntensity: 0.05 },
};
const mat = (k, inst) => {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, ...MAT[k] }), glow = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*' + (k === 'pearl' ? '(.10+.45*pow(1.-abs(normalize(vViewPosition).z*normal.z),2.))' : '.26') + ';'); }; /* свой цвет чуть светится: ночью и в тени ракушка не чернеет */ if (!inst) { m.onBeforeCompile = glow; m.customProgramCacheKey = () => 'loot0'; return m; }
  // смаз как в рисованном кино: задняя по ходу сторона вытягивается в хвост. aS.xyz: путь за выдержку, aS.w: предмет у объектива, рисуется поверх воды
  m.onBeforeCompile = (s) => { glow(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aS;').replace('#include <project_vertex>', '#include <project_vertex>\n{ float sl=length(aS.xyz); if(sl>.001){ vec3 nW=normalize(mat3(instanceMatrix)*objectNormal); float bk=max(0.,-dot(nW,aS.xyz/sl)); mvPosition.xyz-=mat3(viewMatrix)*aS.xyz*bk; gl_Position=projectionMatrix*mvPosition; } if(aS.w>.5)gl_Position.z=-.97*gl_Position.w+.02*gl_Position.z; }'); };
  m.customProgramCacheKey = () => 'loot' + (k === 'pearl'); return m;
};
export const GEO = { shell: shellGeo(), conch: conchGeo(), pearl: pearlGeo() };
// ракушка для пула предметов гонки
export const shellMesh = () => { shellMesh.g ||= GEO.shell.clone().scale(SIZE.shell, SIZE.shell, SIZE.shell); return new THREE.Mesh(shellMesh.g, (shellMesh.m ||= TINT.slice(0, 4).map((c) => { const m = mat('shell'); m.color.copy(c); return m; }))[(shellMesh.n = (shellMesh.n || 0) + 1) % 4]); };

export class Loot {
  constructor(g) {
    this.g = g; this.fly = []; this.air = []; this.wait = []; this.cd = 0; this.side = 1; this.roll = this.rv = this.yaw = this.yv = 0; this.m = {};
    for (const k in GEO) { const q = GEO[k].clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute('aS', a); const m = new THREE.InstancedMesh(q, mat(k, true), MAX); m.setColorAt(0, WHITE); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.layers.set(1); g.scene.add(m); this.m[k] = m; m.userData = { n: 0, a }; }
    g.race.bus.on('crash', (e) => { if (e.who === g.race.me) this.spill(3); });
  }
  // положить предмет в кадр: линии на волне зовут это каждый шаг
  put(kind, pos, q, size, tint = WHITE, smear = null, lens = 0) { const m = this.m[kind], u = m.userData; if (u.n >= MAX) return; const i = u.n++; m.setMatrixAt(i, M4.compose(pos, q, S.setScalar(size))); m.setColorAt(i, tint); if (smear) u.a.setXYZW(i, smear.x, smear.y, smear.z, lens); else u.a.setXYZW(i, 0, 0, 0, lens); }
  tint(x) { return TINT[Math.abs(Math.floor(x * 0.37)) % TINT.length]; }

  // ---------- события ----------
  // подобрал: предмет подскакивает и тает; каждый двенадцатый подряд и всё редкое летит в объектив
  pick(kind, pos, n = 0) { const v = this.g.r.V || 20; if (kind !== 'shell') return this.lens(kind, pos, { force: true }); if (n && n % 12 === 0 && this.lens('shell', pos)) return; this.toss('shell', pos, W.set(v * 0.98, 7 + 2 * R0(), this.wc + R1() * 2), 0.42, this.tint(pos.x)); }
  // падение и удар: несколько штук веером по миру, одна-две мимо объектива
  spill(n = 6) { const g = this.g, r = g.r, have = g.race.wild?.on ? g.race.wild.bag.pearls : g.stars; if (!have) return; n = Math.min(n, have); const v = (r.V || 20) * 0.75; for (let i = 0; i < n; i++) { const a = i / n * TAU + R0(); this.toss('shell', r.pos, W.set(v + Math.cos(a) * 5, 7 + 5 * R0(), this.wc + Math.sin(a) * 6), 1.1 + 0.4 * R0(), TINT[i % 5]); } this.lens('shell', r.pos, { force: n > 3 }); if (n > 5) this.lens('shell', r.pos, { force: true, delay: 0.16, far: 1.25 }); }
  // чистая посадка с высоты: вода выбрасывает две ракушки, одна проходит у стекла
  leap() { const r = this.g.r; this.toss('shell', r.pos, W.set((r.V || 20), 10, this.wc + R1() * 4), 0.9, TINT[R0() * 5 | 0]); this.lens('shell', r.pos); }
  get wc() { return this.g.w ? this.g.w.c : 0; }
  toss(kind, pos, v, T, tint) { if (this.air.length < 24) this.air.push({ kind, p: pos.clone().add(P.set(R1() * 0.4, 0.8, R1() * 0.4)), v: v.clone(), q: new THREE.Quaternion().random(), ax: V3(R1(), R1(), R1()).normalize(), w: 7 + 6 * R0(), t: 0, T, tint }); }
  lens(kind, pos, o = {}) { if (this.fly.length + this.wait.length >= 3 || (this.cd > 0 && !o.force)) return false; this.cd = GAP; this.side *= -1; this.wait.push({ kind, pos: pos.clone(), at: o.delay || 0, side: this.side, far: o.far || 1, tint: kind === 'shell' ? this.tint(pos.x) : WHITE }); return true; }

  // ---------- шаг: сразу после камеры ----------
  start(q) {
    const cam = this.g.cam, p = cam.worldToLocal(q.pos.clone()); p.y += 0.6; if (p.z > -3.2) p.z = -3.2; const Z = (q.kind === 'conch' ? 3.6 : q.kind === 'pearl' ? 2.0 : 2.7) * q.far, hh = Math.tan(cam.fov * Math.PI / 360) * Z, hw = hh * cam.aspect, T = 0.62 + 0.10 * R0(), G = hh * 4.6;
    const tx = q.side * Math.min(hw * 0.58, hh * 0.92), ty = hh * 0.20; this.fly.push({ ...q, p, v: V3((tx - p.x) / T, (ty - p.y) / T + G * T / 2, (-Z - p.z) / T), G, T, t: 0, Z, q: new THREE.Quaternion().random(), ax: V3(R1() * 0.6, q.side, R1() * 0.6).normalize(), w: q.kind === 'conch' ? 5.5 : 9 });
  }
  // камера уклоняется от пролёта и пружиной встаёт обратно
  dodge(side, k) { const c = this.g.calm ? 0.25 : 1; this.rv += side * 0.55 * k * c; this.yv += side * 0.26 * k * c; this.g.kick = Math.max(this.g.kick || 0, 0.30 * k * c); this.g.audio.whoosh(); }
  step(dt) {
    const g = this.g, cam = g.cam; this.cd -= dt; if (g.mode === 'menu' || !g.race.on) { this.fly.length = this.air.length = this.wait.length = 0; this.roll = this.rv = this.yaw = this.yv = 0; }
    this.rv += (-90 * this.roll - 13 * this.rv) * dt; this.roll += this.rv * dt; this.yv += (-90 * this.yaw - 13 * this.yv) * dt; this.yaw += this.yv * dt; if (Math.abs(this.roll) + Math.abs(this.yaw) > 1e-4) { cam.rotateY(this.yaw); cam.rotateZ(this.roll); } cam.updateMatrixWorld();
    for (const q of [...this.wait]) if ((q.at -= dt) <= 0) { this.wait.splice(this.wait.indexOf(q), 1); this.start(q); }
    for (let i = this.fly.length; i--;) {
      const q = this.fly[i]; q.t += dt; const past = q.t > q.T; if (past && !q.hit) { q.hit = true; this.dodge(q.side, q.kind === 'shell' ? 0.7 : 1); }
      q.v.y -= q.G * (past ? 1.5 : 1) * dt; if (past) { q.v.z *= Math.exp(-7 * dt); q.v.x *= Math.exp(-1.2 * dt); } q.p.addScaledVector(q.v, dt); q.p.z = Math.min(q.p.z, -q.Z * 0.8, -SIZE[q.kind] / (0.47 * Math.tan(cam.fov * Math.PI / 360))); /* камера сузила угол: находка держится дальше и не закрывает полкадра */ const sz = SIZE[q.kind], hh = Math.tan(cam.fov * Math.PI / 360) * -q.p.z;
      if (q.p.y < -hh - sz * 1.4 || q.t > 2.6) { this.fly.splice(i, 1); continue; } q.q.premultiply(Q.setFromAxisAngle(q.ax, q.w * dt)); const sm = W.copy(q.v).applyQuaternion(cam.quaternion).multiplyScalar(1 / 45).clampLength(0, sz * SMEAR[q.kind]); this.put(q.kind, P.copy(q.p).applyMatrix4(cam.matrixWorld), q.q, sz * Math.min(1, 0.7 + q.t * 1.5), q.tint, sm, 1);
    }
    for (let i = this.air.length; i--;) { const q = this.air[i]; q.t += dt; const k = q.t / q.T; if (k >= 1) { this.air.splice(i, 1); continue; } q.v.y -= 17 * dt; q.p.addScaledVector(q.v, dt); q.q.premultiply(Q.setFromAxisAngle(q.ax, q.w * dt)); this.put(q.kind, q.p, q.q, SIZE[q.kind] * (1 - k * k * k), q.tint); }
    for (const k in this.m) { const m = this.m[k], u = m.userData; m.count = u.n; if (u.n) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = u.a.needsUpdate = true; } u.n = 0; }
  }
}
void C; void clamp;
