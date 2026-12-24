// Предметы на волне: небесная медуза (живой батут) и плетёный обруч Тика
import * as THREE from '../vendor/three.module.js';
import { lin } from './env.js';

export const BELL = 1.5; // высота купола над началом координат: сюда встаёт доска
const TAU = Math.PI * 2;
let G = null, M = null, HG = null, HM = null;
function geo() {
  const P = [], N = [], A = [], I = [], push = (x, y, z, nx, ny, nz, a, b, c) => { P.push(x, y, z); N.push(nx, ny, nz); A.push(a, b, c); return P.length / 3 - 1; };
  // купол: снаружи и внутри одна поверхность с оборкой по краю. aK = (часть, 0..1 от макушки к краю, угол)
  const NA = 96, NR = 34; const prof = (t) => { const a = t * Math.PI * 0.56; return [2.95 * Math.sin(a) ** 0.92 * (1 - 0.05 * Math.max(0, t - 0.85) * 6), 1.62 * Math.cos(a) - 0.04 + 0.10 * Math.exp(-((t - 0.35) ** 2) * 30)]; };
  const base = P.length / 3; for (let i = 0; i <= NR; i++) { const t = i / NR, [r, y] = prof(t), [r1, y1] = prof(Math.min(1, t + 0.01)), [r0, y0] = prof(Math.max(0, t - 0.01)), tx = r1 - r0, ty = y1 - y0, l = Math.hypot(tx, ty) || 1; for (let j = 0; j <= NA; j++) { const a = j / NA * TAU, rib = 1 + 0.035 * Math.cos(a * 16) * t * t, fr = t > 0.86 ? (t - 0.86) / 0.14 : 0, R = r * rib * (1 + 0.05 * fr * Math.sin(a * 24)), Y = y - fr * 0.12 * (0.5 + 0.5 * Math.sin(a * 24 + 1)); push(Math.cos(a) * R, Y, Math.sin(a) * R, Math.cos(a) * -ty / l, tx / l, Math.sin(a) * -ty / l, 0, t, a); if (i < NR && j < NA) { const p = base + i * (NA + 1) + j, q = p + NA + 1; I.push(p, p + 1, q, q, p + 1, q + 1); } } }
  // лепестки внутри, видны на просвет
  for (let k = 0; k < 4; k++) { const a0 = k / 4 * TAU + 0.4, c = P.length / 3; push(Math.cos(a0) * 0.85, 0.75, Math.sin(a0) * 0.85, 0, 1, 0, 1, 0, a0); for (let j = 0; j <= 28; j++) { const a = j / 28 * TAU, rr = 0.52 * (0.75 + 0.25 * Math.cos(a - a0) + 0.05 * Math.sin(a * 6)); push(Math.cos(a0) * 0.85 + Math.cos(a) * rr, 0.72 + 0.16 * Math.sin(a * 3), Math.sin(a0) * 0.85 + Math.sin(a) * rr, 0, 1, 0, 1, 1, a); if (j < 28) I.push(c, c + 1 + j, c + 2 + j); } }
  // щупальца: восемь тонких и четыре широких, кружевных
  const strip = (a, r0, len, wd, part, n = 30) => { const s = P.length / 3, ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i <= n; i++) { const t = i / n; for (const e of [-1, 1]) { const w = wd * (part === 3 ? (0.55 + 0.45 * Math.sin(t * 34 + a * 3)) * (1 - t * 0.75) : 1 - t * 0.8); push(ca * r0 - sa * e * w, -0.05 - t * len, sa * r0 + ca * e * w, ca, 0, sa, part, t, a); } if (i < n) { const q = s + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } };
  for (let k = 0; k < 14; k++) strip(k / 14 * TAU + 0.1, 2.72, 3.6 + 1.4 * Math.sin(k * 2.4), 0.035, 2); for (let k = 0; k < 5; k++) strip(k / 5 * TAU, 0.6, 3.4 + 0.5 * Math.sin(k), 0.34, 3, 44);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); return g;
}
export function makeJelly(U) {
  G ||= geo(); M ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.uT, uGlowC: U.uGlowC, uSunC: U.uSunC, uSunD: U.uSunD, uNight: U.uNight },
    vertexShader: `attribute vec3 aK;varying vec3 vN,vW,vK;uniform float uT;void main(){vK=aK;vec3 p=position;float ph=modelMatrix[3].x*.7;float pu=sin(uT*1.7+ph);
      if(aK.x<.5){float e=smoothstep(.55,1.,aK.y);p.xz*=1.-e*.10*pu;p.y+=e*.12*pu;}
      else if(aK.x>1.5){float t=aK.y;float s=t*t*(aK.x>2.5?.7:1.);p.x+=s*(sin(uT*1.3+ph+t*3.4+aK.z)*.9-1.5*t);p.z+=s*cos(uT*1.05+ph+t*2.8+aK.z*1.7)*.8;p.xz*=1.-.10*pu*(1.-t);p.y+=t*.35*pu;}
      vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vW,vK;uniform float uT,uNight;uniform vec3 uGlowC,uSunC,uSunD;void main(){vec3 E=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,E)<0.)N=-N;float f=pow(1.-max(dot(N,E),0.),1.6);vec3 rose=vec3(1.,.47,.60),cream=vec3(1.,.86,.72),c;float a;
      float th=.5+.5*dot(N,uSunD),bk=pow(max(dot(-E,uSunD),0.),3.);
      if(vK.x<.5){float rib=smoothstep(.75,1.,abs(cos(vK.z*8.)))*smoothstep(.15,.9,vK.y);float spots=smoothstep(.55,.75,sin(vK.z*16.)*.5+.5)*smoothstep(.12,.0,abs(vK.y-.62));c=mix(mix(cream,rose,smoothstep(.1,.95,vK.y)),vec3(1.),spots*.7);c=mix(c,rose*.85,rib*.35);c*=.62+.5*th;c+=uSunC*bk*.35*rose;a=.34+.58*f+rib*.10+spots*.3+smoothstep(.90,1.,vK.y)*.25;float top=smoothstep(.3,.0,vK.y);c+=top*pow(max(dot(N,normalize(uSunD+E)),0.),30.)*.9;}
      else if(vK.x<1.5){c=mix(vec3(1.,.62,.25),rose,vK.y)*1.1;a=.75*(1.-vK.y*.5);}
      else{c=mix(rose,cream,vK.y);a=(vK.x>2.5?.5:.8)*(1.-vK.y)*(.6+.4*th);}
      float pu=.5+.5*sin(uT*1.7+vW.x*.02);c*=mix(1.,.55,uNight);c+=uNight*(vK.x<1.5?mix(vec3(.2,.9,1.),vec3(1.,.4,.8),vK.y):vec3(.3,.8,1.)*(1.-vK.y))*(.35+.5*pu)*(.4+f);gl_FragColor=${lin('c', 'clamp(a,0.,.96)')};}` });
  const m = new THREE.Mesh(G, M); m.frustumCulled = false; m.renderOrder = 4; m.layers.set(1); return m;
}
// обруч: три ивовых прута вперехлёст, обмотка и три лоскута на ветру
export function makeHoop() {
  if (!HG) {
    const P = [], N = [], C = [], I = [], tube = (f, r, col, n, close) => { const s = P.length / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Color(col); for (let i = 0; i <= n; i++) { f(i / n, a); f(i / n + 0.001, b); t.subVectors(b, a).normalize(); u.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); v.crossVectors(t, u); for (let j = 0; j <= 12; j++) { const g = j / 12 * TAU, x = u.x * Math.cos(g) + v.x * Math.sin(g), y = u.y * Math.cos(g) + v.y * Math.sin(g), z = u.z * Math.cos(g) + v.z * Math.sin(g), R = typeof r === 'function' ? r(i / n) : r; P.push(a.x + x * R, a.y + y * R, a.z + z * R); N.push(x, y, z); C.push(q.r, q.g, q.b); if (i < n && j < 12) { const k = s + i * 13 + j; I.push(k, k + 13, k + 1, k + 13, k + 14, k + 1); } } } void close; };
    for (let k = 0; k < 3; k++) tube((t, o) => { const a = t * TAU, w = a * 14 + k * TAU / 3; o.set(Math.cos(a) * (3.1 + 0.1 * Math.cos(w)), Math.sin(a) * (3.1 + 0.1 * Math.cos(w)), 0.1 * Math.sin(w)); }, 0.085, ['#c98a45', '#e0aa62', '#b87838'][k], 420);
    for (let k = 0; k < 6; k++) { const a0 = k / 6 * TAU + 0.26; for (let j = 0; j < 5; j++) tube((t, o) => { const g = t * TAU, a = a0 + j * 0.055 + t * 0.055; o.set(Math.cos(a) * (3.1 + 0.23 * Math.cos(g)), Math.sin(a) * (3.1 + 0.23 * Math.cos(g)), 0.23 * Math.sin(g)); }, 0.045, k % 2 ? '#ff5a3c' : '#ffc83d', 26); }
    // лоскуты
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k - 1) * 0.42, s = P.length / 3, q = new THREE.Color(['#ff5a3c', '#fff1d6', '#23a6b8'][k]); for (let i = 0; i <= 14; i++) { const t = i / 14; for (const e of [-1, 1]) { P.push(Math.cos(a) * 3.3 + e * 0.17 * (1 - t * 0.25), Math.sin(a) * 3.3 - t * (1.5 + 0.3 * k), 0.16 * Math.sin(t * 6 + k)); N.push(0, 0, 1); C.push(q.r, q.g, q.b); } if (i < 14) { const p = s + i * 2; I.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } } }
    HG = new THREE.BufferGeometry(); HG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); HG.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); HG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); HG.setIndex(I); HM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0x5a3418, emissiveIntensity: 0.55 });
  }
  const m = new THREE.Mesh(HG, HM); m.castShadow = true; return m;
}
