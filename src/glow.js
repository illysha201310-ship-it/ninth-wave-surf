// Свет сил на воде и кольца от ударов. Пять самых сильных источников уходят в шейдер воды: вода вокруг светится цветом стихии, от удара бежит кольцо пены.
import * as THREE from '../vendor/three.module.js';
import { CZ } from './arena.js';
export const GN = 5;
export const glowU = () => ({ uGp: { value: Array.from({ length: GN }, () => new THREE.Vector4(0, 0, 0, 0)) }, uGc: { value: Array.from({ length: GN }, () => new THREE.Vector4(0, 0, 0, 0)) }, uGs: { value: new Float32Array(GN) } });
export const GLOW_DECL = `uniform vec4 uGp[${GN}],uGc[${GN}];uniform float uGs[${GN}];`;
export const GLOW_GLSL = /* glsl */`
  { vec3 ls=vec3(0.); for(int i=0;i<${GN};i++){ if(uGc[i].w+uGs[i]<.01)continue; vec3 gd=uGp[i].xyz-vP; float g2=dot(gd,gd),ga=uGc[i].w/(1.+g2*.035)*ss(1500.,250.,g2); vec3 gn=gd/sqrt(g2+.01);
    ls+=uGc[i].rgb*ga*(.16+.34*max(dot(N,gn),0.)+.9*pow(max(dot(N,normalize(gn+E)),0.),44.))*(.75+.7*web2);
    if(uGs[i]>.01){ float gr=length(vP.xz-uGp[i].xz)-uGp[i].w,wd9=.7+uGp[i].w*.05,rr=exp(-gr*gr/(wd9*wd9)); colr=mix(colr,uFoam*(.75+.25*c.r),clamp(rr*(.10+1.2*web2)*uGs[i],0.,.85)); ls+=uGc[i].rgb*exp(-abs(gr)/(wd9*1.6))*uGs[i]*.22; } }
    colr+=(1.-exp(-ls*1.3))*max(1.05-.7*max(colr.r,max(colr.g,colr.b)),.12); }`;
export class Glow {
  constructor(U, cam) { this.U = U; this.cam = cam; this.L = []; this.F = []; }
  // k: свет, T: сколько живёт, ring: скорость кольца м/с, s: сила кольца
  add(P, c, o = {}) { if (this.L.length > 24) this.L.shift(); this.L.push({ p: P.clone(), c, k: 1, T: 0.8, ring: 0, s: 0, t: 0, ...o }); }
  // свет на один кадр: летящий шар, комета, заряд в руках
  live(P, c, k) { this.F.push({ p: P, c, k, t: 0, T: 1, now: 1 }); }
  reset() { this.L.length = this.F.length = 0; this.step(0); }
  step(dt) {
    const W = []; for (const q of this.L) { q.t += dt; q.p.z += CZ * dt; if (q.t < q.T) { const u = q.t / q.T, f = (1 - u) * (1 - u) * Math.min(1, q.t * 30 + 0.4); W.push([q, q.k * f, q.ring * q.t * (1 - 0.35 * u), q.s * (1 - u)]); } } this.L = this.L.filter((q) => q.t < q.T);
    for (const q of this.F) W.push([q, q.k, 0, 0]); const C = this.cam.position; for (const w of W) w[4] = (w[1] + w[3]) / (1 + w[0].p.distanceTo(C) * 0.012); W.sort((a, b) => b[4] - a[4]);
    for (let i = 0; i < GN; i++) { const w = W[i]; if (!w) { this.U.uGc.value[i].w = 0; this.U.uGs.value[i] = 0; continue; } const q = w[0]; this.U.uGp.value[i].set(q.p.x, q.p.y, q.p.z, w[2]); this.U.uGc.value[i].set(q.c[0], q.c[1], q.c[2], w[1]); this.U.uGs.value[i] = w[3]; } this.F.length = 0;
  }
}
