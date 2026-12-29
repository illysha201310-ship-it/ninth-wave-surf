// Шумы: плоский (узоры, пена, рельеф) и объёмный (облака)
import * as THREE from '../vendor/three.module.js';
import { keep } from './keep.js';

// Бесшовный шум: R облака, G пена (ячейки разного размера), BA наклон
export function noiseTexture() {
  const S = 512, h = new Float32Array(S * S), w = new Float32Array(S * S); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let o = 0, n = 4, a0 = 0.5; o < 7; o++, n *= 2, a0 *= 0.5) {
    const g = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < S; y++) { const fy = y / S * n, iy = fy | 0; let ty = fy - iy; ty = ty * ty * ty * (ty * (ty * 6 - 15) + 10); const r0 = iy * n, r1 = ((iy + 1) % n) * n;
      for (let x = 0; x < S; x++) { const fx = x / S * n, ix = fx | 0; let tx = fx - ix; tx = tx * tx * tx * (tx * (tx * 6 - 15) + 10); const ix1 = (ix + 1) % n, a = g[r0 + ix], b = g[r0 + ix1], c = g[r1 + ix], d = g[r1 + ix1]; h[y * S + x] += a0 * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty); } }
  }
  for (const [N, amp] of [[9, 0.62], [21, 0.38]]) {
    const pts = Array.from({ length: N * N }, () => [rnd(), rnd()]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const wx = (h[y * S + x] - 0.5) * 0.9, fx = x / S * N + wx, fy = y / S * N + wx, ix = Math.floor(fx), iy = Math.floor(fy); let d1 = 9, d2 = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = pts[((iy + j + N) % N) * N + (ix + i + N) % N], dx = ix + i + p[0] - fx, dy = iy + j + p[1] - fy, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
      const e = Math.sqrt(d2) - Math.sqrt(d1); w[y * S + x] += amp * Math.exp(-e * 3.4);
    }
  }
  const data = new Uint8Array(S * S * 4), H = (x, y) => h[((y + S) % S) * S + (x + S) % S], cl = (v) => Math.max(0, Math.min(255, v));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; data[i] = cl(h[y * S + x] * 255); data[i + 1] = cl(w[y * S + x] * 255); data[i + 2] = cl(128 + (H(x + 1, y) - H(x - 1, y)) * 2300); data[i + 3] = cl(128 + (H(x, y + 1) - H(x, y - 1)) * 2300); }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; t.userData.h = h; return t;
}

// Объёмный шум 64³ для облаков: R крупные клубы, G мелкая рвань краёв
export const cloudNoise = async (br) => { const S = 64, d = await keep('облака', String(cloudBits), S * S * S * 2, () => cloudBits(br)), t = new THREE.Data3DTexture(d, S, S, S); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
async function cloudBits(br) {
  const S = 64, d = new Uint8Array(S * S * S * 2); let seed = 31; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cells = (n) => { const p = new Float32Array(n * n * n * 3).map(rnd); return (x, y, z) => { const fx = x * n, fy = y * n, fz = z * n, ix = fx | 0, iy = fy | 0, iz = fz | 0; let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((iz + k + n) % n * n + (iy + j + n) % n) * n + (ix + i + n) % n) * 3, dx = ix + i + p[q] - fx, dy = iy + j + p[q + 1] - fy, dz = iz + k + p[q + 2] - fz, e = dx * dx + dy * dy + dz * dz; if (e < m) m = e; } return 1 - Math.min(1, Math.sqrt(m)); }; };
  const value = (n) => { const g = new Float32Array(n * n * n).map(rnd), s = (t) => t * t * (3 - 2 * t); return (x, y, z) => { const fx = x * n, fy = y * n, fz = z * n, ix = fx | 0, iy = fy | 0, iz = fz | 0, u = s(fx - ix), v = s(fy - iy), w = s(fz - iz), G = (a, b, c) => g[((iz + c) % n * n + (iy + b) % n) * n + (ix + a) % n], L = (a, b, t) => a + (b - a) * t; return L(L(L(G(0, 0, 0), G(1, 0, 0), u), L(G(0, 1, 0), G(1, 1, 0), u), v), L(L(G(0, 0, 1), G(1, 0, 1), u), L(G(0, 1, 1), G(1, 1, 1), u), v), w); }; };
  const a = cells(4), b = cells(9), c = cells(17), v1 = value(4), v2 = value(8), v3 = value(16); let k = 0;
  for (let z = 0; z < S; z++) { await br(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S, Y = y / S, Z = z / S, W = a(X, Y, Z) * 0.6 + b(X, Y, Z) * 0.4, P = v1(X, Y, Z) * 0.55 + v2(X, Y, Z) * 0.3 + v3(X, Y, Z) * 0.15; d[k++] = Math.min(255, (W * 0.62 + P * 0.5) * 255); d[k++] = Math.min(255, (b(X, Y, Z) * 0.55 + c(X, Y, Z) * 0.45) * 255); } }
  return d;
}
