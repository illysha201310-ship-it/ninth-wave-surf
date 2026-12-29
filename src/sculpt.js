// Лепка: форма складывается из простых тел с плавными стыками (поле расстояний), потом превращается в гладкую сетку.
import * as THREE from '../vendor/three.module.js';

// Тело: f(x,y,z) < 0 внутри. k: ширина плавного стыка. cut: вычесть, and: оставить только общее
export const ell = (x, y, z, a, b, c, k = 0.04, o = {}) => ({ f: (X, Y, Z) => { X -= x; Y -= y; Z -= z; const p = Math.hypot(X / a, Y / b, Z / c), q = Math.hypot(X / (a * a), Y / (b * b), Z / (c * c)); return q < 1e-9 ? -Math.min(a, b, c) : p * (p - 1) / q; }, k, bb: [x - a, y - b, z - c, x + a, y + b, z + c], ...o });
export const cone = (ax, ay, az, bx, by, bz, r1, r2, k = 0.04, o = {}) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz, R = Math.max(r1, r2); return { f: (X, Y, Z) => { X -= ax; Y -= ay; Z -= az; const h = Math.max(0, Math.min(1, (X * dx + Y * dy + Z * dz) / L)); return Math.hypot(X - dx * h, Y - dy * h, Z - dz * h) - (r1 + (r2 - r1) * h); }, k, bb: [Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, Math.max(az, bz) + R], ...o }; };
export const torus = (x, y, z, R, r, sy = 1, k = 0.02, o = {}) => ({ f: (X, Y, Z) => { X -= x; Y = (Y - y) / sy; Z -= z; return Math.hypot(Math.hypot(X, Z) - R, Y) - r; }, k, bb: [x - R - r, y - r * sy, z - R - r, x + R + r, y + r * sy, z + R + r], ...o });
export const fn = (f, k = 0.01, o = {}) => ({ f, k, bb: null, ...o });
export const mir = (p) => [p, { ...p, f: (x, y, z) => p.f(-x, y, z), bb: p.bb && [-p.bb[3], p.bb[1], p.bb[2], -p.bb[0], p.bb[4], p.bb[5]] }];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const field = (list) => { const P = list.flat(); return (x, y, z) => { let d = 1e3; for (const p of P) { const v = p.f(x, y, z); d = p.cut ? -smin(-d, v, p.k) : p.and ? -smin(-d, -v, p.k) : smin(d, v, p.k); } return d; }; };
// одежда: поле тела минус толщина. Отдельная запись, чтобы лишние тела отсеивались и внутри неё
export const shellOf = (list, off, bb, k = 0.01) => { const F = field(list), o = typeof off === 'function' ? off : () => off; return { f: (x, y, z) => F(x, y, z) - o(x, y, z), k, bb, sub: list.flat(), off: o }; };
// у каждого кубика сетки свой короткий список тел: дальние на форму не влияют
function near(P, x, y, z, dg) { let u = 1e3; const v = P.map((p) => { const d = p.f(x, y, z); if (!p.cut && !p.and) u = Math.min(u, d); return d; }), out = []; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.sub) { const s = near(p.sub, x, y, z, dg), F = field([s]), o = p.off; out.push({ f: (X, Y, Z) => F(X, Y, Z) - o(X, Y, Z), k: p.k }); } else if (!p.bb || (p.and && true) || (p.cut ? v[i] < dg * 2.2 + p.k : v[i] < u + dg * 2.2 + p.k)) out.push(p); } return out; }
const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

// paint: [[тело или функция, цвет, мягкость края], ...]
export const SC = { key: null, store: {} };
export function sculpt(list, base, paint = [], cell = 0.0095) { const key = SC.key; SC.key = null; const S = (key && SC.store[key]) || all(shape(list, cell)); if (key) SC.store[key] = S; return colour(S, base, paint); }
// то же самое порциями по несколько миллисекунд: большие тела лепятся прямо во время игры и не дают рывка
const all = (g) => { let r; do r = g.next(); while (!r.done); return r.value; };
export const PACE = { ms: 6 }; // игрок уже ждёт у двери: куски крупнее
export const slices = async (g, ms = 6) => { for (;;) { const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < Math.max(ms, PACE.ms)); if (r.done) return r.value; await new Promise((q) => setTimeout(q, 6)); } };
export const sculptA = async (list, base, paint = [], cell = 0.0095) => colour(await slices(shape(list, cell)), base, paint);
function* shape(list, cell) {
  const P = list.flat(), F = field(list), lo = [1e3, 1e3, 1e3], hi = [-1e3, -1e3, -1e3];
  for (const p of P) if (p.bb && !p.cut && !p.and) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.bb[i]); hi[i] = Math.max(hi[i], p.bb[i + 3]); }
  for (let i = 0; i < 3; i++) { lo[i] -= cell * 3; hi[i] += cell * 3; }
  const B = 5, n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell / B) * B + 1), [nx, ny, nz] = n, A = nx * ny, G = new Float32Array(A * nz).fill(NaN), diag = cell * B * 0.87 * 1.7;
  const bl = new Map(), bk = (i, j, k) => ((k / B | 0) * 4096 + (j / B | 0)) * 4096 + (i / B | 0), F0 = F; let FB;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) { yield; for (let i = 0; i < nx - 1; i += B) {
    const m = B / 2, d = F0(lo[0] + (i + m) * cell, lo[1] + (j + m) * cell, lo[2] + (k + m) * cell), far = Math.abs(d) > diag; if (!far) { FB = field([near(P, lo[0] + (i + m) * cell, lo[1] + (j + m) * cell, lo[2] + (k + m) * cell, diag)]); bl.set(bk(i, j, k), FB); }
    for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = (k + c) * A + (j + b) * nx + i + a; if (far) { if (G[q] !== G[q]) G[q] = d; } else if (G[q] !== G[q] || Math.abs(G[q]) > diag) G[q] = FB(lo[0] + (i + a) * cell, lo[1] + (j + b) * cell, lo[2] + (k + c) * cell); }
  } }
  const id = new Int32Array(A * nz).fill(-1), pos = [], own = [], idx = [], co = [0, 1, nx, nx + 1, A, A + 1, A + nx, A + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) { yield; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = k * A + j * nx + i; let m = 0; for (let c = 0; c < 8; c++) if (G[q + co[c]] < 0) m |= 1 << c; if (!m || m === 255) continue; let x = 0, y = 0, z = 0, t = 0;
    for (const [a, b] of E) { const va = G[q + co[a]], vb = G[q + co[b]]; if ((va < 0) === (vb < 0)) continue; const h = va / (va - vb); x += (a & 1) + h * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + h * (((b >> 1) & 1) - ((a >> 1) & 1)); z += (a >> 2) + h * ((b >> 2) - (a >> 2)); t++; }
    id[q] = pos.length / 3; own.push(bl.get(bk(i, j, k)) || F0); pos.push(lo[0] + (i + x / t) * cell, lo[1] + (j + y / t) * cell, lo[2] + (k + z / t) * cell);
  } }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) { yield; for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = k * A + j * nx + i, s = G[q] < 0;
    if (s !== G[q + 1] < 0) quad(id[q - nx - A], id[q - A], id[q], id[q - nx], s); if (s !== G[q + nx] < 0) quad(id[q - 1 - A], id[q - 1], id[q], id[q - A], s); if (s !== G[q + A] < 0) quad(id[q - 1 - nx], id[q - nx], id[q], id[q - 1], s); } }
  const nor = new Float32Array(pos.length), e = 0.0035;
  for (let i = 0; i < pos.length; i += 3) {
    if (i % 600 === 0) yield; let x = pos[i], y = pos[i + 1], z = pos[i + 2], gx, gy, gz; const F = own[i / 3];
    for (let s = 0; s < 2; s++) { gx = F(x + e, y, z) - F(x - e, y, z); gy = F(x, y + e, z) - F(x, y - e, z); gz = F(x, y, z + e) - F(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!s) { const d = Math.max(-cell, Math.min(cell, F(x, y, z))) * 0.9; x -= gx * d; y -= gy * d; z -= gz * d; } }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; nor[i] = gx; nor[i + 1] = gy; nor[i + 2] = gz;
  }
  return { pos: new Float32Array(pos), nor, idx };
}
function colour({ pos, nor, idx }, base, paint) {
  const col = new Float32Array(pos.length), C0 = lin(base), PT = paint.map(([p, c, w]) => [typeof p === 'function' ? p : p.f, lin(c), w || 0.012]);
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let [r, g, b] = C0;
    for (const [f, c, w] of PT) { let t = Math.max(0, Math.min(1, 0.5 - f(x, y, z) / (2 * w))); t = t * t * (3 - 2 * t); r += (c[0] - r) * t; g += (c[1] - g) * t; b += (c[2] - b) * t; } col[i] = r; col[i + 1] = g; col[i + 2] = b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

// мягкий материал с подсветкой по краю силуэта; tex: рисунок ткани, ложится без швов
export function clay({ rough = 0.78, rim = 0.35, tex = null, scale = 1.6, sy = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTex = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vON;${tex ? 'uniform sampler2D uTex;' : ''}`).replace('#include <color_fragment>', '#include <color_fragment>' + (tex ? `\nfloat wz=smoothstep(.35,.75,abs(vON.x));vec4 tt=mix(texture2D(uTex,vO.xy*vec2(1.,${sy.toFixed(2)})*${scale.toFixed(2)}+.5),texture2D(uTex,vO.zy*vec2(1.,${sy.toFixed(2)})*${scale.toFixed(2)}+vec2(.23,.5)),wz);diffuseColor.rgb=mix(diffuseColor.rgb,pow(tt.rgb,vec3(2.2)),tt.a);` : ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat rm=pow(1.-max(dot(normalize(normal),normalize(vViewPosition)),0.),3.);totalEmissiveRadiance+=(diffuseColor.rgb*.7+.12)*rm*${rim.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'clay' + (tex ? 't' + scale + sy : '') + rim; return m;
}
