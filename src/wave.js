// Форма моря. Одна и та же математика живёт дважды: здесь (физика) и в GLSL ниже (картинка).
// Меняешь формулу в одном месте, меняй и во втором, иначе доска оторвётся от воды.
//
// Мир: x вдоль берега, y вверх, z к берегу. Волны идут из -z в +z. Гребень волны w стоит в z = w.Z + изгиб(x).
// v вдоль сечения волны: 0 = край спереди, VF = подошва, VL = кромка гребня, 1 = край позади.
import * as THREE from '../vendor/three.module.js';

export const VF = 0.22, VL = 0.74, MAXS = 3;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
export const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const sea = { t: 0, chop: 1, waves: [] };

// Система волны внутри мира: мир = поворот(локальное) + сдвиг. Волны всегда идут локально в +z, а мир поворачивается вокруг них.
export const fr = { a: 0, c: 1, s: 0, ox: 0, oz: 0, set(a, ox, oz) { this.a = a; this.c = Math.cos(a); this.s = Math.sin(a); this.ox = ox; this.oz = oz; } }, land = { at: null };
export const wx = (x, z) => fr.c * x - fr.s * z + fr.ox, wz = (x, z) => fr.s * x + fr.c * z + fr.oz;
export const lx = (X, Z) => fr.c * (X - fr.ox) + fr.s * (Z - fr.oz), lz = (X, Z) => -fr.s * (X - fr.ox) + fr.c * (Z - fr.oz);
export const depthAt = (x, z) => (land.at ? -land.at(wx(x, z), wz(x, z)) : 99);
const shore = (d) => 0.2 + 0.8 * ss(0.5, 8, d); // у берега зыбь стихает
export const MAP = 3072, GLSL_HM = `uniform sampler2D uHM; float hm(vec2 w){vec2 q=w/${MAP.toFixed(1)}+.5;vec2 e=abs(q-.5);if(max(e.x,e.y)>.4995)return -34.;vec2 t=textureLod(uHM,q,0.).rg;return t.r+t.g;}`;
// как волна чувствует дно: множитель высоты вдоль гребня, общий для физики и картинки
export const DN = 128, DS = 8;
function shoal(w, dt) { const c = w.cx ?? w.curl, x0 = Math.round(c / DS) * DS - DN * DS / 2, D = (w.dm ||= new Float32Array(DN)), O = w.road && w.dmR ? w.dmR.set(D) || w.dmR : null, sh = O ? (x0 - w.dx0) / DS : 0; w.dx0 = x0; for (let i = 0; i < DN; i++) { const x = x0 + i * DS, z = w.Z + bend(w, x), d = Math.min(depthAt(x, z), depthAt(x, z + w.H0 * 0.7 + 4), depthAt(x, z - w.H0 * 0.5)); D[i] = ss(0.2, w.road ? 3.4 : 2.5 + w.H0 * 0.3, d); if (w.road) { const q = x - (w.px ?? c); D[i] *= (q < 0 ? 1 - ss(70, 330, -q) : 1 - ss(110, 400, q)) * (1 + 0.07 * Math.sin(x * 0.021 + w.p2)); } } /* дорога: у вала вершина под доской и два плеча, а не труба до горизонта */ for (let k = 0; k < (w.road ? 4 : 2); k++) { let p = D[0]; for (let i = 1; i < DN - 1; i++) { const v = (p + 2 * D[i] + D[i + 1]) / 4; p = D[i]; D[i] = v; } } if (O) { const q = 0.9 * dt; for (let i = 0; i < DN; i++) { const o = O[Math.max(0, Math.min(DN - 1, i + sh))]; D[i] = Math.max(o - q, Math.min(o + q, D[i])); } } else if (w.road) w.dmR = new Float32Array(DN); } // дорога: вал оседает плавно, одиночный камень не вырезает яму под доской
// w.pr: профиль арены (arena.js). Читаем по трём точкам: склон без изломов, иначе по воде идут поперечные складки
const prAt = (p, A, x) => { const q = Math.max(1, Math.min(p.n - 2, (x - p.x0) / 8)), i = Math.round(q), t = q - i, a = 0.5 * (0.5 - t) * (0.5 - t), b = 0.5 * (0.5 + t) * (0.5 + t); return A[i - 1] * a + A[i] * (1 - a - b) + A[i + 1] * b; };
// купол вала: круглая макушка, полные бока, мягкая подошва. u: 0 гребень, 1 подошва
export const oval = (u) => { const q = 1 - u * u; return q <= 0 ? 0 : q * Math.sqrt(q); };
const dmAt = (w, x) => { if (w.pr) return prAt(w.pr, w.pr.h, x); if (!w.dm) return 1; const q = Math.max(0, Math.min(DN - 1.001, (x - w.dx0) / DS)), i = q | 0; return w.dm[i] + (w.dm[i + 1] - w.dm[i]) * (q - i); };

// зыбь открытого моря: направление, длина, высота
const AMB = [[0.12, 0.99, 96, 0.62], [-0.5, 0.86, 47, 0.27], [0.75, 0.66, 23, 0.12], [-0.25, 0.97, 11.5, 0.05]].map(([x, z, l, a], i) => { const k = 2 * Math.PI / l; return [x * k, z * k, Math.sqrt(9.8 * k) * 0.8, a, i * 1.7]; });
export function amb(x, z) { const X = wx(x, z), Z = wz(x, z); let h = 0; for (const [kx, kz, w, a, p] of AMB) h += a * Math.sin(kx * X + kz * Z - w * sea.t + p); return h * sea.chop * (land.at ? shore(-land.at(X, Z)) : 1); }

export function makeWave({ H, speed, hol, tl, T, xp, rnd = Math.random, tubes = [], ramps = [] }) {
  const c = speed * 0.68;
  return { H0: H, speed, c, hol, tl, T, xp, L: speed * 36, Zend: c * 38, A1: 7 + rnd() * 8, p1: rnd() * 6.28, A2: 2 + rnd() * 2.5, p2: rnd() * 6.28, tubes, ramps, curl: xp - 45, cv: speed * 0.97, flo: 0, seg: null, shf: null, brk: 0, grow: 0, amp: 1, Z: -1e4, Ef: 3 * H + 20, Eb: 4 * H, ws: 1.5, tr: 18 };
}
export function stepWave(w, dt) {
  w.Z = w.c * (sea.t - w.T); w.grow = ss(-(w.gz || 150), -8, w.Z); w.amp = 1 - ss(w.Zend, w.Zend + (w.fade || 120), w.Z);
  if (w.Z > -4 || w.go) { w.brk = Math.min(1, w.brk + dt / 2.4); w.curl += w.cv * dt; }
  if (land.at && !w.seg) shoal(w, dt);
}
// shf: повороты трассы [сдвиг, начало, конец]
const shift = (w, x) => { let z = 0; for (const s of w.shf) z += s[0] * ss(s[1], s[2], x); return z; };
export const bend = (w, x) => { const d = x - w.xp; return (w.shf ? shift(w, x) : 0) + (w.pr ? prAt(w.pr, w.pr.dz, x) : 0) + w.A1 * Math.sin(x * 0.011 + w.p1) + w.A2 * Math.sin(x * 0.027 + w.p2) - 5e-5 * Math.min(d * d, 1e6); };
// seg: вал живёт только на отрезке [x0, x1], по краям гаснет
export const env = (w, x) => w.seg ? ss(w.seg[0], w.seg[0] + 100, x) * (1 - ss(w.seg[1] - 110, w.seg[1], x)) : ss(w.xp - 300, w.xp - 80, x) * (1 - ss(w.xp + w.L, w.xp + w.L + 220, x));

// параметры сечения в точке x
export function col(w, x, c = {}) {
  const d = x - w.curl; let ts = 0, r = 0;
  const tr = w.tr || 18; for (const s of w.tubes) ts = Math.max(ts, ss(s.x0, s.x0 + tr, x) * (1 - ss(s.x1 - tr, s.x1, x)));
  for (const s of w.ramps) { const t = (x - s.x0) / (s.x1 - s.x0); if (t > 0 && t < 1) r = Math.max(r, Math.sin(Math.PI * t) ** 2); }
  ts *= w.brk; r *= w.brk;
  const S = w.H0 / 10, fl = w.pr ? prAt(w.pr, w.pr.st, x) : w.flo, sm = w.hol === 0, sh = sm ? Math.max(ts, r, fl) : Math.max(1 - ss(14 * S, 130, d), ts, r, fl), st = sm ? sh : Math.max(1 - ss(6 * S, 95, d), ts, r, fl), E = env(w, x) * w.amp * dmAt(w, x), left = ss(w.xp - 170, w.xp - 60, x), g = w.grow;
  c.d = d; c.r = r; c.st = st * g; c.g = g; c.E = E; c.x = x; c.b = bend(w, x);
  c.H = w.H0 * E * mix(0.5, (mix(0.42, 1, sh) + 0.3 * r) * (1 + 0.05 * Math.sin(x * 0.031 + w.p1)), g) + 0.02;
  // вода поделена между соседями ровно по середине ложбины: сдвиг гребня забираем из своей полосы, край стоит на месте
  const dz = w.pr ? prAt(w.pr, w.pr.dz, x) : 0; c.Ef = w.Ef - dz; c.Eb = w.Eb + dz;
  c.W = Math.min(Math.max(c.H * mix(3.1, w.ws || 1.5, c.st), 2), c.Ef * 0.94); c.Wb = Math.min(Math.max(c.H * (w.wb || 2.5), 3), c.Eb * 0.94);
  const live = w.brk * ss(0.25, 0.7, E);
  const q9 = (w.tr || 18) / 18 * (w.tr || 18) / 18; /* где вал ломается позади серфера: на арене плавно, без обрыва */
  c.h = Math.max((1 - ss(-7 * S * q9, 6 * S, d)) * w.hol * left, ts) * live;
  c.h2 = sm ? ts * 0.45 : Math.max(1 - ss(-w.tl * 0.8, -2, d), ts * 0.45);
  c.k = sm ? 0 : (1 - ss(-w.tl - 12 * q9, -w.tl, d)) * left * w.brk;
  return c;
}

const calm = (c) => (c.E > 0.34 ? 1 : c.E * 3); // у конца отрезка вода снова становится открытым морем
export const wf = (v) => (v < VF ? mix(1, 0.3, ss(0, VF, v)) : v < VL ? mix(0.3, 0.1, (v - VF) / (VL - VF)) : mix(0.1, 1, ss(VL, 1, v)));
export function prof(w, v, c, out) {
  const { H, W, h, h2, k, g } = c, cz = 0.5 * H, rz = 0.5 * H, ry = 0.47 * H; let az, ay, bz, by, qz, qy;
  if (v < VF) { const u = 1 - v / VF, o = u * 0.35 + 0.65 * u * u * u; az = W + (c.Ef - W) * o; bz = cz + (c.Ef - cz) * o; qz = 1.5 * H + (c.Ef - 1.5 * H) * o; ay = by = qy = 0; }
  else {
    const tip = (95 - 95 * Math.min(h, 1) - 50 * h2) * RAD;
    if (v < VL) {
      const q = (v - VF) / (VL - VF); az = W * (1 - q); ay = H * oval(1 - q);
      const a = 270 * RAD - q * (270 * RAD - tip), co = Math.cos(a), fw = a < 2 ? 1 + 0.4 * ss(0, 0.9, co) : 1; bz = cz + rz * co * fw; by = ry + ry * Math.sin(a);
      qz = 0.5 * H + H * (1 - q); qy = 0.5 * H * Math.sin(q * Math.PI / 2);
    } else {
      const p = (v - VL) / (1 - VL), sp = 0.28;
      if (p < sp) {
        const m = p / sp; az = -0.3 * H * m; ay = H * oval(-az / c.Wb);
        const a = mix(tip, 100 * RAD, m), R = 1 + 0.1 * Math.sin(m * Math.PI / 2), co = Math.cos(a); bz = cz + rz * R * co * (1 + 0.4 * ss(0, 0.9, co)); by = ry + ry * R * Math.sin(a);
        qz = 0.5 * H - 0.3 * H * m; qy = 0.5 * H;
      } else {
        const n = (p - sp) / (1 - sp), o = n * 0.55 + 0.45 * n * n * n; const f = (z0, y0) => { const z = z0 + (-c.Eb - z0) * o, e = (z - z0) / (1.4 * H); return [z, y0 * Math.exp(-e * e)]; };
        az = -0.3 * H + (-c.Eb + 0.3 * H) * o; ay = H * oval(-az / c.Wb); [bz, by] = f(0.4045 * H, 0.98 * H); [qz, qy] = f(0.2 * H, 0.5 * H);
      }
    }
  }
  const hb = Math.min(h, 1), z = mix(mix(az, bz, hb), qz, k); let y = mix(mix(ay, by, hb), qy, k);
  if (g < 1) { const e = z / (0.8 * w.H0); y = mix(H * Math.exp(-e * e), y, g); }
  out.z = z; out.y = y; return out;
}
const _c = {}, _o = { z: 0, y: 0 };
export function point(w, x, v, out) { prof(w, v, col(w, x, _c), _o); const z = _o.z + w.Z + _c.b; return out.set(x, _o.y + amb(x, z) * mix(1, wf(v), w.grow * calm(_c)), z); }

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export const newFrame = () => ({ P: new THREE.Vector3(), X: new THREE.Vector3(), V: new THREE.Vector3(), N: new THREE.Vector3(), metric: 1, c: {} });
export function frame(w, x, v, F) {
  const e = 0.003, v1 = v < VL ? Math.min(v + e, VL - 0.0005) : v + e, v0 = v < VL ? v - e : Math.max(v - e, VL + 0.0005);
  point(w, x, v, F.P); point(w, x, v1, _a); point(w, x, v0, _b);
  F.V.subVectors(_a, _b).divideScalar(v1 - v0); F.metric = Math.max(F.V.length(), 2); F.V.normalize();
  point(w, x + 0.6, v, _a); point(w, x - 0.6, v, _b); F.X.subVectors(_a, _b).normalize();
  F.N.crossVectors(F.X, F.V).normalize(); F.V.crossVectors(F.N, F.X).normalize(); col(w, x, F.c); return F;
}

// первая поверхность спереди под точкой z (сюда приземляются)
const FV = []; for (let i = 0; i < 12; i++) FV.push(VF * i / 12); for (let i = 0; i <= 56; i++) FV.push(VF + (VL - 0.003 - VF) * i / 56);
export function faceAt(w, x, z) {
  const c = col(w, x, {}), o = { z: 0, y: 0 }, zl = z - w.Z - c.b; let pz = Infinity, py = 0, pv = 0;
  for (const v of FV) { prof(w, v, c, o); if (o.z <= zl) { const t = pz === Infinity ? 1 : clamp01((pz - zl) / Math.max(1e-4, pz - o.z)), V = mix(pv, v, t); return { v: V, y: mix(py, o.y, t) + amb(x, z) * mix(1, wf(V), w.grow * calm(c)), c, ok: true }; } pz = o.z; py = o.y; pv = v; }
  return { v: VL - 0.02, y: c.H * 0.97, c, ok: false };
}
const BV = []; for (let i = 0; i <= 40; i++) BV.push(1 - (1 - VL - 0.001) * i / 40);
// поверхность со стороны океана (спина волны и крыша козырька)
export function backAt(w, x, z) {
  const c = col(w, x, {}), o = { z: 0, y: 0 }, zl = z - w.Z - c.b; let pz = -Infinity, py = 0, pv = 1;
  for (const v of BV) { prof(w, v, c, o); if (o.z >= zl) { const t = pz === -Infinity ? 1 : clamp01((zl - pz) / Math.max(1e-4, o.z - pz)), V = mix(pv, v, t); return { v: V, y: mix(py, o.y, t) + amb(x, z) * mix(1, wf(V), w.grow * calm(c)), c, ok: true }; } pz = o.z; py = o.y; pv = v; }
  return { v: VL, y: -1e9, c, ok: false };
}
export function roofAt(w, x, z) { const c = col(w, x, _c); if (c.h < 0.35 || c.k > 0.5) return -1e9; const b = backAt(w, x, z); return b.ok && b.v < VL + 0.28 * (1 - VL) + 0.01 ? b.y : -1e9; }
export const inBand = (w, x, z) => { if (w.seg && (x < w.seg[0] || x > w.seg[1])) return null; const zl = z - w.Z - bend(w, x), dz = w.pr ? prAt(w.pr, w.pr.dz, x) : 0; return zl > -w.Eb - dz && zl < w.Ef - dz ? zl : null; };

// высота моря в точке; fromFront: считать, что мы перед гребнем
export function seaY(x, z) {
  for (const w of sea.waves) { const zl = inBand(w, x, z); if (zl === null) continue; const f = faceAt(w, x, z), b = backAt(w, x, z); if (f.ok && b.ok) return f.c.h > 0.3 ? f.y : Math.min(f.y, b.y) > f.y - 0.5 ? f.y : Math.min(f.y, b.y); return f.ok ? f.y : b.ok ? b.y : amb(x, z); }
  return amb(x, z);
}
// точка внутри воды? Луч вверх: нечётное число пересечений = вода
const WV = [...FV, ...BV.slice().reverse()];
export function inWater(x, y, z) {
  for (const w of sea.waves) {
    const zl = inBand(w, x, z); if (zl === null) continue;
    const c = col(w, x, _c), o = _o; let pz = 0, py = 0, n = 0; const a = amb(x, z), yy = y - a * 0.4;
    for (let i = 0; i < WV.length; i++) { prof(w, WV[i], c, o); if (i && (pz > zl) !== (o.z > zl)) { const t = (zl - pz) / (o.z - pz); if (mix(py, o.y, t) > yy) n++; } pz = o.z; py = o.y; }
    return n % 2 === 1;
  }
  return y < amb(x, z);
}

export const GLSL_SEA = /* glsl */`
#define PI 3.14159265
uniform float uT,uChop;
uniform vec4 uFr; ${GLSL_HM}
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
vec2 w2(vec2 p){return vec2(uFr.x*p.x-uFr.y*p.y+uFr.z,uFr.y*p.x+uFr.x*p.y+uFr.w);}
float amb(vec2 l){vec2 p=w2(l);return uChop*(.2+.8*ss(.5,8.,-hm(p)))*(${AMB.map(([kx, kz, w, a, p]) => `${a.toFixed(4)}*sin(${kx.toFixed(6)}*p.x+${kz.toFixed(6)}*p.y-${w.toFixed(6)}*uT+${p.toFixed(3)})`).join('+')});}
float bendF(vec4 b,float xp,float x){float d=x-xp;return b.x*sin(x*.011+b.y)+b.z*sin(x*.027+b.w)-5e-5*min(d*d,1e6);}
float envF(float xp,float L,float x){return ss(xp-300.,xp-80.,x)*(1.-ss(xp+L,xp+L+220.,x));}
`;
export const GLSL_WAVE = /* glsl */`
#define VF ${VF.toFixed(2)}
#define VL ${VL.toFixed(2)}
uniform float uH0,uCurl,uHol,uTl,uXp,uL,uGrow,uBrk,uAmp,uZ,uEf,uEb,uP1; uniform vec4 uBend; uniform vec3 uShf[3]; uniform vec2 uSeg; uniform float uFlo,uWs,uTr,uWb;
uniform vec2 uTubes[${MAXS}]; uniform vec2 uRamps[${MAXS}]; uniform sampler2D uDM; uniform vec3 uDx; uniform int uRow;
// r рост, g крутизна (меньше нуля: взять uFlo), b сдвиг вбок
vec4 dmf(float x){float q=clamp((x-uDx.x)/uDx.y,1.,${DN - 2}.),i=floor(q+.5),t=q-i,a=.5*(.5-t)*(.5-t),b=.5*(.5+t)*(.5+t);int k=int(i);return texelFetch(uDM,ivec2(k-1,uRow),0)*a+texelFetch(uDM,ivec2(k,uRow),0)*(1.-a-b)+texelFetch(uDM,ivec2(k+1,uRow),0)*b;}
float oval(float u){float q=max(1.-u*u,0.);return q*sqrt(q);}
float gH,gW,gh,gh2,gk,gst,gb,gE,gWb,gEf,gEb;
void col(float x){
  float d=x-uCurl,ts=0.,r=0.;
  for(int i=0;i<${MAXS};i++){
    ts=max(ts,ss(uTubes[i].x,uTubes[i].x+uTr,x)*(1.-ss(uTubes[i].y-uTr,uTubes[i].y,x)));
    float t=(x-uRamps[i].x)/(uRamps[i].y-uRamps[i].x); if(t>0.&&t<1.){float s=sin(PI*t);r=max(r,s*s);}
  }
  ts*=uBrk;r*=uBrk; vec4 D=dmf(x); float fl=D.g<0.?uFlo:D.g;
  float S=uH0/10.,sm=uHol==0.?1.:0.,sh=max(max((1.-ss(14.*S,130.,d))*(1.-sm),ts),max(r,fl)); gst=max(max((1.-ss(6.*S,95.,d))*(1.-sm),ts),max(r,fl))*uGrow;
  float ev=uSeg.y>uSeg.x?ss(uSeg.x,uSeg.x+100.,x)*(1.-ss(uSeg.y-110.,uSeg.y,x)):envF(uXp,uL,x);
  float E=ev*uAmp*D.r,left=ss(uXp-170.,uXp-60.,x); gb=bendF(uBend,uXp,x)+D.b; for(int i=0;i<3;i++)if(uShf[i].x!=0.)gb+=uShf[i].x*ss(uShf[i].y,uShf[i].z,x); gE=min(E*3.,1.);
  gH=uH0*E*mix(.5,(mix(.42,1.,sh)+.3*r)*(1.+.05*sin(x*.031+uP1)),uGrow)+.02;
  gEf=uEf-D.b;gEb=uEb+D.b; gW=min(max(gH*mix(3.1,uWs,gst),2.),gEf*.94); gWb=min(max(gH*uWb,3.),gEb*.94);
  float live=uBrk*ss(.25,.7,E);
  float q9=uTr*uTr/324.; gh=max((1.-ss(-7.*S*q9,6.*S,d))*uHol*left,ts)*live;
  gh2=max((1.-ss(-uTl*.8,-2.,d))*(1.-sm),ts*.45);
  gk=(1.-ss(-uTl-12.*q9,-uTl,d))*left*uBrk*(1.-sm);
}
float wf(float v){return v<VF?mix(1.,.3,ss(0.,VF,v)):v<VL?mix(.3,.1,(v-VF)/(VL-VF)):mix(.1,1.,ss(VL,1.,v));}
vec2 bk(float z0,float y0,float o){float z=z0+(-gEb-z0)*o,e=(z-z0)/(1.4*gH);return vec2(z,y0*exp(-e*e));}
vec2 prof(float v){
  float H=gH,cz=.5*H,rz=.5*H,ry=.47*H; vec2 A,B,C;
  if(v<VF){float u=1.-v/VF,o=u*.35+.65*u*u*u;A=vec2(mix(gW,gEf,o),0.);B=vec2(mix(cz,gEf,o),0.);C=vec2(mix(1.5*H,gEf,o),0.);}
  else{
    float tip=radians(95.-95.*min(gh,1.)-50.*gh2);
    if(v<VL){
      float q=(v-VF)/(VL-VF); A=vec2(gW*(1.-q),H*oval(1.-q));
      float a=radians(270.)-q*(radians(270.)-tip),co=cos(a); B=vec2(cz+rz*co*(a<2.?1.+.4*ss(0.,.9,co):1.),ry+ry*sin(a));
      C=vec2(.5*H+H*(1.-q),.5*H*sin(q*PI*.5));
    }else{
      float p=(v-VL)/(1.-VL),sp=.28;
      if(p<sp){float m=p/sp;A=vec2(-.3*H*m,H*oval(.3*H*m/gWb));float a=mix(tip,radians(100.),m),R=1.+.1*sin(m*PI*.5),co=cos(a);
        B=vec2(cz+rz*R*co*(1.+.4*ss(0.,.9,co)),ry+ry*R*sin(a));C=vec2(.5*H-.3*H*m,.5*H);}
      else{float n=(p-sp)/(1.-sp),o=n*.55+.45*n*n*n;{float z=mix(-.3*H,-gEb,o);A=vec2(z,H*oval(-z/gWb));}B=bk(.4045*H,.98*H,o);C=bk(.2*H,.5*H,o);}
    }
  }
  vec2 P=mix(mix(A,B,min(gh,1.)),C,gk);
  float e=P.x/(.8*uH0); P.y=mix(gH*exp(-e*e),P.y,uGrow); return P;
}
vec3 pt(float x,float v){vec2 q=prof(v);float z=q.x+uZ+gb;return vec3(x,q.y+amb(vec2(x,z))*mix(1.,wf(v),uGrow*gE),z);}
vec3 wp(float x,float v){col(x);return pt(x,v);}
`;
