// Влага острова. Вода есть в почве, траве, кустах и пальмах; её можно забрать и вернуть, и это видно.
// Окно 256 × 256 м вокруг игрока, клетка 1 м. Клетки за окном помнят своё состояние и сохнут или оживают по часам.
// Картинка читает текстуру uMo: r сухость земли, g лишняя вода, b увядание растений, a чаша родника.
import * as THREE from '../vendor/three.module.js';

const N = 256, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const GLSL_MO = `uniform sampler2D uMo;uniform vec4 uMoC;vec4 mo(vec2 w){vec2 e=abs(w-uMoC.xy);float f=1.-smoothstep(98.,120.,max(e.x,e.y));vec4 m=f>0.?textureLod(uMo,w/${N}.,0.)*f:vec4(0.);m.g=max(m.g,uMoC.w);return m;}`;
// лист вянет не весь сразу: сперва желтеют края и старые листья, потом буреет всё
export const GLSL_WILT = 'vec3 wilt(vec3 k,float d,float n){float a=smoothstep(n*.62,n*.62+.30,d*1.02),b=smoothstep(.45+n*.35,.85+n*.35,d*1.12),l=dot(k,vec3(.30,.60,.10));k=mix(k,vec3(l*1.75,l*1.28,l*.42),a*.92);return mix(k,vec3(l*1.35,l*.88,l*.46),b*.85);}';

// родники и сухие чаши (springs.js). hid: жила под землёй, её открывает бур
export const POOLS = [{ id: 'dawn', x: -59, z: -221, R: 4.4 }, { id: 'grot', x: 195, z: -1015, R: 4.4 }, { id: 'sleeper', x: 746, z: -542, R: 4.6, hid: true }, { id: 'fangs', x: -627, z: 772, R: 4.4, hid: true }];
// чаша родника в земле: ровный берег и дно глубиной 0,85 м. Зовёт terrain.js при постройке карты высот
export function carve(h0) {
  for (const p of POOLS) p.y = h0(p.x, p.z);
  return (h, x, z) => { for (const p of POOLS) { const d = Math.hypot(x - p.x, z - p.z); if (d > p.R + 7) continue; const bank = h + (p.y + 0.12 - h) * (1 - ss(p.R + 1.5, p.R + 7, d)); h = d < p.R + 1.4 ? bank - 1.0 * (1 - ss(0.25, 1, d / (p.R + 1.4))) : bank; } return h; };
}

export class Moist {
  constructor(U, T) {
    this.U = U; this.T = T; const n = N * N; this.R = new Float32Array(n); this.G = new Float32Array(n); this.B = new Float32Array(n); this.S = new Float32Array(n); this.bR = new Float32Array(n); this.bG = new Float32Array(n); this.bA = new Float32Array(n);
    this.id = new Float64Array(n).fill(NaN); this.on = new Uint8Array(n); this.act = []; this.far = new Map(); this.plantL = new Map(); this.hash = new Map(); this.zones = []; this.t = 0; this.acc = 0; this.rain = 0; this.cx = 1e9; this.cz = 1e9;
    this.d = new Uint8Array(n * 4); const x = this.tex = new THREE.DataTexture(this.d, N, N, THREE.RGBAFormat); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = x.magFilter = THREE.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; U.uMo.value = x;
  }
  key(i, j) { return (i + 4096) * 8192 + j + 4096; }
  at(i, j) { return ((j & 255) << 8) | (i & 255); }
  // растения: сколько воды и где. h: высота, из которой тянется струйка
  plant(x, y, z, L, h, r) { const i = Math.floor(x), j = Math.floor(z), k = this.key(i, j); this.plantL.set(k, (this.plantL.get(k) || 0) + L); const q = this.key(Math.floor(x / 8), Math.floor(z / 8)); let a = this.hash.get(q); if (!a) this.hash.set(q, a = []); a.push({ x, y, z, L, h, r }); }
  near(x, z, R, out = []) { out.length = 0; for (let j = Math.floor((z - R) / 8); j <= Math.floor((z + R) / 8); j++) for (let i = Math.floor((x - R) / 8); i <= Math.floor((x + R) / 8); i++) for (const p of this.hash.get(this.key(i, j)) || []) if (Math.hypot(p.x - x, p.z - z) < R) out.push(p); return out; }
  zone(z) { this.zones.push(z); return z; }
  // вода почвы: сырой песок у моря, сухой пляж, земля под травой, камень
  soil(i, j) { const x = i + 0.5, z = j + 0.5, y = this.T.at(x, z); if (y < -0.1) return 0; if (y < 0.55) return 0.9; if (y < 2.2) return 0.10; const s = this.T.slope(x, z); return s > 0.8 ? 0.04 : 0.24; }
  cap(i, j) { return this.soil(i, j) + (this.plantL.get(this.key(i, j)) || 0); }
  base(i, j, k) { let r = 0, g = 0, a = 0; const x = i + 0.5, z = j + 0.5; for (const q of this.zones) { const d = Math.hypot(x - q.x, z - q.z); if (d > q.r) continue; if (q.pool) { g = Math.max(g, (1 - ss(q.pool + 0.8, q.r, d)) * q.k); a = Math.max(a, 1 - ss(q.pool, q.pool + 1.2, d)); if (q.k < 0.5) r = Math.max(r, 1 - ss(q.r * 0.6, q.r, d)); } else if (d > (q.f || 0)) r = Math.max(r, 0.97 * (1 - ss(q.r * 0.72, q.r, d))); } this.bR[k] = r; this.bG[k] = g; this.bA[k] = a; }
  wake(k) { if (!this.on[k]) { this.on[k] = 1; this.act.push(k); } }
  put(k) { const o = k * 4; this.d[o] = this.R[k] * 255; this.d[o + 1] = this.G[k] * 255; this.d[o + 2] = this.B[k] * 255; this.d[o + 3] = this.bA[k] * 255; }
  load(i, j) {
    const k = this.at(i, j), id = this.key(i, j); if (this.id[k] === id) return; const old = this.id[k];
    if (old === old && (Math.abs(this.R[k] - this.bR[k]) > 0.02 || Math.abs(this.B[k] - this.bR[k]) > 0.02 || this.G[k] > this.bG[k] + 0.02)) this.far.set(old, [this.R[k], this.G[k], this.B[k], this.S[k], this.t]);
    this.id[k] = id; this.base(i, j, k); const f = this.far.get(id); if (f) { this.far.delete(id); const q = Math.exp(-(this.t - f[4]) / 170); this.R[k] = this.bR[k] + (f[0] - this.bR[k]) * q; this.G[k] = this.bG[k] + (f[1] - this.bG[k]) * q * q; this.B[k] = this.bR[k] + (f[2] - this.bR[k]) * q; this.S[k] = f[3]; this.wake(k); } else { this.R[k] = this.B[k] = this.bR[k]; this.G[k] = this.bG[k]; this.S[k] = 0; } this.put(k);
  }
  // окно едет за игроком, новые клетки читаются построчно
  slide(X, Z) { const cx = Math.round(X), cz = Math.round(Z), H = N / 2; if (cx === this.cx && cz === this.cz) return; const dx = cx - this.cx, dz = cz - this.cz; this.cx = cx; this.cz = cz; this.U.uMoC.value.x = cx; this.U.uMoC.value.y = cz; if (Math.abs(dx) >= 48 || Math.abs(dz) >= 48) { for (let j = cz - H; j < cz + H; j++) for (let i = cx - H; i < cx + H; i++) this.load(i, j); } else { const x0 = dx > 0 ? cx + H - dx : cx - H, x1 = x0 + Math.abs(dx), z0 = dz > 0 ? cz + H - dz : cz - H, z1 = z0 + Math.abs(dz); for (let j = cz - H; j < cz + H; j++) for (let i = x0; i < x1; i++) this.load(i, j); for (let j = z0; j < z1; j++) for (let i = cx - H; i < cx + H; i++) this.load(i, j); } this.dirty = true; }
  rebase(z) { const R = Math.ceil(z.r) + 1; for (let j = Math.floor(z.z) - R; j <= z.z + R; j++) for (let i = Math.floor(z.x) - R; i <= z.x + R; i++) { const k = this.at(i, j); if (this.id[k] !== this.key(i, j)) continue; this.base(i, j, k); this.wake(k); } }
  avail(x, z) { const i = Math.floor(x), j = Math.floor(z), k = this.at(i, j); if (this.id[k] !== this.key(i, j)) return 0; return this.cap(i, j) * (1 - this.R[k]) + this.G[k] * 1.3; }
  // забрать до L мер воды из клетки. Возвращает [сколько, сколько из них солёной]
  take(x, z, L) { const i = Math.floor(x), j = Math.floor(z), k = this.at(i, j); if (this.id[k] !== this.key(i, j)) return [0, 0]; const g = Math.min(L, Math.max(0, this.G[k] - this.bG[k] * 0.5) * 1.3); this.G[k] -= g / 1.3; let n = g; const c = this.cap(i, j), y = this.T.at(x, z); if (c > 0 && n < L) { const q = Math.min(L - n, c * Math.max(0, 0.97 - this.R[k])); this.R[k] += q / c; n += q; } this.wake(k); return [n, y < 0.6 ? n : g * this.S[k]]; }
  // вылить L мер: земля темнеет, сухое оживает; от солёной воды растения вянут
  pour(x, z, L, salt = 0) { const R = 0.75 + Math.sqrt(Math.max(0, L)) * 0.42; let W = 0; const c = []; for (let j = Math.floor(z - R); j <= z + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) { const d = Math.hypot(i + 0.5 - x, j + 0.5 - z); if (d > R + 0.4) continue; const w = Math.exp(-d * d / (R * R) * 1.6); W += w; c.push([i, j, w]); }
    for (const [i, j, w] of c) { const k = this.at(i, j); if (this.id[k] !== this.key(i, j) || this.T.at(i + 0.5, j + 0.5) < 0) continue; const a = L * w / W, cap = Math.max(0.3, this.cap(i, j)), g = this.G[k]; this.S[k] = (this.S[k] * g + salt * a) / Math.max(0.01, g + a); this.G[k] = Math.min(1, g + a / 1.3); this.R[k] = Math.max(0, this.R[k] - a / cap); this.wake(k); } }
  step(dt, X, Z, rain) {
    this.t += dt; this.slide(X, Z); this.rain = rain; this.acc += dt; this.U.uMoC.value.w = rain * 0.6; if (this.acc < 0.1) return; const h = this.acc; this.acc = 0; const { R, G, B, S, bR, bG } = this; let n = 0;
    for (const k of this.act) { const heal = (1 / 150 + 0.05 * rain) * (G[k] > 0.12 ? 3 : 1), dr = bR[k] - R[k]; R[k] += dr * (1 - Math.exp(-h * (dr > 0 ? 0.03 : heal))); if (G[k] > 0.05 && S[k] < 0.4 && R[k] > 0) { const q = Math.min(R[k], h * 0.10 * G[k]); R[k] -= q; } G[k] += (bG[k] - G[k]) * (1 - Math.exp(-h / 38));
      const bad = Math.max(ss(0.32, 0.9, R[k]), S[k] > 0.4 ? Math.min(1, G[k] * 1.6) : 0), db = bad - B[k]; B[k] += db * (1 - Math.exp(-h * (db > 0 ? 0.20 : G[k] > 0.1 ? 0.16 : 0.022))); this.put(k);
      if (Math.abs(R[k] - bR[k]) < 0.008 && Math.abs(G[k] - bG[k]) < 0.008 && Math.abs(B[k] - ss(0.32, 0.9, bR[k])) < 0.012) { this.on[k] = 0; continue; } this.act[n++] = k; }
    if (this.act.length) this.dirty = true; this.act.length = n; if (this.dirty) { this.dirty = false; this.tex.needsUpdate = true; }
  }
}
