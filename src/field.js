// Физика воды арены (EnvironmentalPhysicsSystem). Сетка 4 м × 16 полос на каждом из пяти рядов, окно едет за игроком.
// T жар (>0) и лёд (<0), Q заряд, S пар, U течение (>0 вперёд, <0 назад). O чьё это: 0 ничьё, 1.. номер гонщика.
// Состояния растекаются, остывают и встречаются. Сетка читается физикой езды и рисуется в шейдере волны: что видишь, то и работает.
import * as THREE from '../vendor/three.module.js';
import { VF, VL } from './wave.js';

export const NX = 160, NV = 16, NL = 5, ML = 2, CX = 4, HZ = 1 / 15, NC = NX * NV, N = NC * NL, SPAN = NX * CX;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mod = (a, n) => ((a % n) + n) % n;
export class Field {
  constructor() {
    for (const k of ['T', 'Q', 'S', 'U', 'a', 'b', 'c', 'd']) this[k] = new Float32Array(N); this.O = new Uint8Array(N); this.B = new Uint8Array(N); this.px = new Uint8Array(N * 4); this.tex = new THREE.DataTexture(this.px, NX, NV * NL, THREE.RGBAFormat, THREE.UnsignedByteType); this.tex.wrapS = THREE.RepeatWrapping; this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.src = []; this.ev = []; this.o = { T: 0, Q: 0, S: 0, U: 0, own: 0 }; this.reset(0);
  }
  reset(x) { for (const k of ['T', 'Q', 'S', 'U']) this[k].fill(0); this.O.fill(0); this.B.fill(0); this.c0 = Math.floor((x - 180) / CX); this.acc = 0; this.src = []; this.ev.length = 0; this.sum = { T: 0, S: 0, Q: 0 }; this.pack(); }
  // окно едет вперёд: новые столбцы чистые
  follow(x) { const c = Math.floor((x - 180) / CX); if (c <= this.c0) return; for (let q = Math.max(this.c0 + NX, c); q < c + NX; q++) { const i = mod(q, NX); for (let j = 0; j < NV * NL; j++) { const k = j * NX + i; this.T[k] = this.Q[k] = this.S[k] = this.U[k] = 0; this.O[k] = 0; } } this.c0 = c; }
  in(x) { const c = Math.floor(x / CX); return c >= this.c0 && c < this.c0 + NX; }
  row(w, v) { return (w.lane + ML) * NV + clamp(v * NV | 0, 0, NV - 1); }
  // что в этой точке воды
  at(w, x, v, o = this.o) {
    o.T = o.Q = o.S = o.U = o.own = 0; if (!this.in(x)) return o; const fx = x / CX - 0.5, i0 = Math.floor(fx), tx = fx - i0, a = mod(i0, NX), b = mod(i0 + 1, NX), fv = clamp(v * NV - 0.5, 0, NV - 1.001), j = fv | 0, tv = fv - j, R = ((w.lane + ML) * NV + j) * NX, k00 = R + a, k10 = R + b, k01 = R + NX + a, k11 = R + NX + b, w00 = (1 - tx) * (1 - tv), w10 = tx * (1 - tv), w01 = (1 - tx) * tv, w11 = tx * tv;
    for (const c of ['T', 'Q', 'S', 'U']) { const A = this[c]; o[c] = A[k00] * w00 + A[k10] * w10 + A[k01] * w01 + A[k11] * w11; } o.own = this.O[this.row(w, v) * NX + mod(Math.floor(x / CX), NX)]; return o;
  }
  // кисть: эллипс rx метров × rv по стене. Край волны перетекает на соседнюю
  paint(w, x, v, rx, rv, c, val, own = 0, rate = 1) {
    this.dab(w.lane, x, v, rx, rv, c, val, own, rate); if (v - rv < 0 && w.lane > -ML) this.dab(w.lane - 1, x, v + 1, rx, rv, c, val, own, rate); if (v + rv > 1 && w.lane < ML) this.dab(w.lane + 1, x, v - 1, rx, rv, c, val, own, rate);
  }
  dab(l, x, v, rx, rv, c, val, own, rate) {
    const i0 = Math.max(this.c0, Math.floor((x - rx) / CX)), i1 = Math.min(this.c0 + NX - 1, Math.floor((x + rx) / CX)), j0 = Math.max(0, Math.floor((v - rv) * NV)), j1 = Math.min(NV - 1, Math.floor((v + rv) * NV)), A = this[c]; let st = 0, who = 0;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const dx = ((i + 0.5) * CX - x) / (rx + CX * 0.3), dv = ((j + 0.5) / NV - v) / (rv + 0.3 / NV), d = dx * dx + dv * dv; if (d >= 1) continue; const k = ((l + ML) * NV + j) * NX + mod(i, NX), e = val * Math.min(1, (1 - d) * 2.2) * rate;
      if (c === 'T') { const t = A[k]; if (t * e < -0.02) { const m = Math.min(Math.abs(t), Math.abs(e)); if (m > 0.12) { this.S[k] = Math.min(1, this.S[k] + m * 1.5); st += m; who = this.O[k] || who; } } A[k] = clamp(t + e, -1, 1); if (Math.abs(e) > 0.02) this.O[k] = own; }
      else if (c === 'Q') { if (this.T[k] < -0.35) { if (e > 0.25 && this.S[k] < 0.3) { st -= e; who = this.O[k] || who; } continue; } A[k] = Math.min(1, Math.max(A[k], A[k] * 0.6 + e)); this.O[k] = own; } else if (c === 'U') { A[k] = clamp(A[k] + e, -1, 1); if (!this.O[k]) this.O[k] = own; } else A[k] = clamp(A[k] + e, 0, 1); }
    if (st > 0.7) this.emit('steam', l, x, v, st, own, who); else if (st < -0.7) this.emit('crack', l, x, v, -st, own, who);
  }
  emit(t, l, x, v, p, a = 0, b = 0) { if (this.ev.length < 40) this.ev.push({ t, l, x, v, p, a, b }); }
  // убавить: лёд растаял, огонь сдуло, заряд ушёл. k: сколько осталось
  calm(w, x, v, rx, rv, c, k) { const A = this[c]; for (let i = Math.max(this.c0, Math.floor((x - rx) / CX)); i <= Math.min(this.c0 + NX - 1, Math.floor((x + rx) / CX)); i++) for (let j = Math.max(0, Math.floor((v - rv) * NV)); j <= Math.min(NV - 1, Math.floor((v + rv) * NV)); j++) A[((w.lane + ML) * NV + j) * NX + mod(i, NX)] *= k; }
  // прямая полоса от a до b: следы старых сил
  strip(w, a, b, v, rv, c, val, own = 0) { const A = this[c]; for (let i = Math.max(this.c0, Math.floor(a / CX)); i <= Math.min(this.c0 + NX - 1, Math.floor(b / CX)); i++) for (let j = Math.max(0, Math.floor((v - rv) * NV)); j <= Math.min(NV - 1, Math.floor((v + rv) * NV)); j++) { const k = ((w.lane + ML) * NV + j) * NX + mod(i, NX); if (c === 'T' && A[k] * val < -0.05) this.S[k] = Math.min(1, this.S[k] + 0.5 * Math.min(Math.abs(A[k]), Math.abs(val))); if (c === 'Q' && this.T[k] < -0.35) continue; A[k] = val > 0 ? Math.max(A[k], val) : Math.min(A[k], val); this.O[k] = own; } }
  // постоянный источник: горячая вода «Котла», стылая вода грота
  source(w, x, v, rx, rv, c, val) { this.src.push({ w, x, v, rx, rv, c, val }); }
  // env: { rain 0..1, heat -1..1 (температура воды), wind 0..1 }
  step(dt, env, waves) {
    this.acc += dt; if (this.acc < HZ) return false; const h = Math.min(this.acc, 0.12); this.acc = 0; const { T, Q, S, U, a, b, c, d, B, O } = this, melt = 0.1 + 0.16 * Math.max(0, env.heat) - 0.05 * Math.max(0, -env.heat), cool = 0.15 + 0.3 * env.rain, sf = 0.15 + 0.3 * env.wind, qf = 0.3 - 0.1 * env.rain, cond = 2.6 * (1 + 0.8 * env.rain);
    B.fill(0); for (const w of waves) for (const o of w.obs) { if (o.ice || (o.sub || 0) > 0.6 || !this.in(o.x)) continue; const i = mod(Math.floor(o.x / CX), NX), j = clamp((VF + o.f * (VL - VF)) * NV | 0, 1, NV - 2), R = ((w.lane + ML) * NV + j) * NX; B[R + i] = 1; for (const q of [-2, -1, 1, 2]) { const z = R + q * NX; if (j + q >= 0 && j + q < NV) for (const e of [0, 1, 2]) { const y = z + mod(i + e, NX); if (!B[y]) B[y] = 2; } } }
    for (const q of this.src) if (this.in(q.x)) { const l = q.w.lane, j0 = Math.max(0, Math.floor((q.v - q.rv) * NV)), j1 = Math.min(NV - 1, Math.floor((q.v + q.rv) * NV)); for (let i = Math.floor((q.x - q.rx) / CX); i <= Math.floor((q.x + q.rx) / CX); i++) if (i >= this.c0 && i < this.c0 + NX) for (let j = j0; j <= j1; j++) { const dx = ((i + 0.5) * CX - q.x) / q.rx, dv = ((j + 0.5) / NV - q.v) / q.rv, e = 1 - dx * dx - dv * dv; if (e <= 0) continue; const k = ((l + ML) * NV + j) * NX + mod(i, NX), g = q.val * Math.min(1, e * 2); if (q.c === 'U') { if (B[k] !== 1 && U[k] < g) U[k] += (g - U[k]) * Math.min(1, h * 1.4); continue; } T[k] += (g - T[k]) * Math.min(1, h * 0.7); if (Math.abs(T[k] - g) < 0.4) O[k] = 0; } }
    let sT = 0, sS = 0, sQ = 0; const i0 = mod(this.c0, NX), i9 = mod(this.c0 + NX - 1, NX);
    for (let l = 0; l < NL; l++) for (let j = 0; j < NV; j++) { const R = (l * NV + j) * NX, up = j < NV - 1 ? R + NX : l < NL - 1 ? R + NX : -1, dn = j > 0 ? R - NX : l > 0 ? R - NX : -1; for (let i = 0; i < NX; i++) {
      const k = R + i, L = i === i0 ? k : i ? k - 1 : R + NX - 1, P = i === i9 ? k : i < NX - 1 ? k + 1 : R, V = up < 0 ? k : up + i, W = dn < 0 ? k : dn + i, u = U[k], t0 = T[k], q0 = Q[k], s0 = S[k]; if (!(t0 || q0 || s0 || u || T[L] || T[P] || T[V] || T[W] || Q[L] || Q[P] || Q[V] || Q[W] || S[L] || S[P] || S[V] || S[W] || U[L] || U[P])) { a[k] = b[k] = c[k] = d[k] = 0; continue; }
      const cf = Math.min(0.9, Math.abs(u) * 22 * h / CX), F = u > 0 ? L : P; let t = t0 + (T[F] - t0) * cf + (T[L] + T[P] + T[V] + T[W] - 4 * t0) * 0.16 * h, q = q0 + (Q[F] - q0) * cf, s = s0 + (S[F] - s0) * cf * 0.5 + (S[L] + S[P] + S[V] + S[W] - 4 * s0) * 0.5 * h + (S[W] - s0) * 0.35 * h; // пар ползёт вверх по стене
      if (F !== k && Math.abs(u) > 0.25) { if (T[F] * t0 >= 0 && Math.abs(T[F]) < Math.abs(t0)) t = t0 + (T[L] + T[P] + T[V] + T[W] - 4 * t0) * 0.1 * h; if (Q[F] < q0) q = q0; } // река растягивает жар и заряд, а не уносит их
      if (t0 > -0.35) { const K = Math.min(0.24, cond * h), riv = Math.abs(u) > 0.25; if (riv && q0 > 0.05) q += qf * 0.65 * h; for (const z of riv ? [L, P] : [L, P, V, W]) if (T[z] > -0.35) q += (Q[z] - q0) * K; } if (O[k] === 0 && cf > 0.05 && O[F]) O[k] = O[F]; else if (!O[k] && (Math.abs(t) > 0.2 || q > 0.2)) O[k] = O[L] || O[P] || O[V] || O[W];
      t -= Math.sign(t) * Math.min(Math.abs(t), (t < 0 ? melt : cool) * h); if (t > 0.45) s += (t - 0.45) * 0.25 * h; q = Math.max(0, q - (qf + 0.15 * q) * h); s = Math.max(0, s - sf * h); let n = u + (U[F] - u) * cf - Math.sign(u) * Math.min(Math.abs(u), 0.16 * h);
      if (B[k] === 1) n = 0; else if (B[k] === 2 && Math.abs(U[F]) > 0.12) n += (clamp(U[F] * 1.8, -1, 1) - n) * Math.min(1, 6 * h); // камень делит течение: по бокам быстрее
      if (s > 0.35 && q > 0.28 && Math.random() < h * 0.05) this.emit('cloud', l - ML, (this.c0 + mod(i - i0, NX) + 0.5) * CX, (j + 0.5) / NV, s, O[k]); a[k] = clamp(t, -1, 1); b[k] = Math.min(1, q); c[k] = Math.min(1, s); d[k] = n; if (Math.abs(t) < 0.02 && q < 0.02 && Math.abs(n) < 0.02) O[k] = 0; sT += t > 0 ? t : t * 0.6; sS += s; sQ += q; } }
    [this.T, this.a] = [a, T]; [this.Q, this.b] = [b, Q]; [this.S, this.c] = [c, S]; [this.U, this.d] = [d, U]; this.sum.T = sT; this.sum.S = sS; this.sum.Q = sQ; this.pack(); return true;
  }
  pack() { const { T, Q, S, U, px } = this; for (let k = 0, p = 0; k < N; k++, p += 4) { px[p] = 127.5 + 127.5 * T[k]; px[p + 1] = 255 * Q[k]; px[p + 2] = 255 * S[k]; px[p + 3] = 127.5 + 127.5 * U[k]; } this.tex.needsUpdate = true; }
}
// как это выглядит на воде. fl: r жар/лёд, g заряд, b пар, a течение. Вставляется в шейдер волны (water.js)
export const FIELD_GLSL = /* glsl */`
  if(uLn>-.5){ float bz=texture2D(uN,ql*.045).r-.5,bz2=texture2D(uN,ql*.16+.3).r-.5; vec2 fu=vec2((vP.x+bz*5.+bz2*2.)/${SPAN}.,(uLn*${NV}.+clamp((vV+bz*.05+bz2*.02)*${NV}.,.5,${NV - 0.5}))/${NV * NL}.); vec4 fl=texture2D(uFl,fu); float ft=fl.r*2.-1.0039,fq=fl.g,fs=fl.b,fw=fl.a*2.-1.0039; { float ev=ss(.01,.18,vV)*(1.-ss(.92,.995,vV)); ft*=ev; fq*=ev; fs*=ev; fw*=ev; } /* у кромок волны цвет тает, а не обрывается */
    if(abs(fw)>.05){ float dr=sign(fw),s1=texture2D(uN,vec2(ql.x*.018-uT*.55*dr,ql.y*.11)).g,s2=texture2D(uN,vec2(ql.x*.05-uT*1.1*dr,ql.y*.30)).g,li=ss(.60,.92,s1*.7+s2*.45),m=ss(.05,.45,abs(fw)),cv9=fract((vP.x+abs(fract(vV*4.5)-.5)*13.)*.105-uT*1.25*dr),ch9=ss(.0,.10,cv9)*(1.-ss(.16,.34,cv9)); vec3 gc=dr>0.?uGlowC:vec3(.30,.12,.55); colr=mix(colr,mix(uMid,gc,.45),m*.36)+gc*(li*.26+ch9*.26)*m; }
    if(ft<-.06){ float m=ss(.10,.42,-ft),ed=m*(1.-ss(.42,.8,-ft)); float cr=pow(texture2D(uN,ql*.09).g,7.)+pow(web3,9.)*.6; float fz=texture2D(uN,ql*vec2(.012,.05)).r; vec3 ic=mix(vec3(.16,.56,.86),vec3(.62,.92,1.05),ss(.30,.72,b.r*.6+fz*.5+up*.2))*(.74+.42*df)*mix(1.,.6,uNight)+vec3(.55,.85,1.)*cr*.30+pow(max(dot(N,Hh),0.),90.)*uSunC*.5+vec3(.6,.95,1.1)*ed*.28; colr=mix(colr,min(mix(ic,rf,fr*.35),vec3(.80,.93,.99)),m*.9); }
    else if(ft>.06){ float m=ss(.08,.55,ft),e1=texture2D(uN,ql*.05+vec2(-uT*.22,uT*.02)).g,e2=texture2D(uN,ql*vec2(.16,.13)+vec2(-uT*.45,0.)).g,hh=e1*.6+e2*.5+ft*.26; vec3 hot=mix(vec3(.80,.12,.02),mix(vec3(1.7,.55,.07),vec3(2.2,1.7,.7),ss(.92,1.2,hh)),ss(.55,.9,hh)); colr=mix(colr,colr*.35+hot*ss(.46,.80,hh),m); }
    if(fq>.05){ float m=ss(.05,.5,fq),tk=floor(uT*15.); vec2 jt=vec2(fract(tk*.37),fract(tk*.71)); float l1=abs(texture2D(uN,ql*vec2(.035,.04)+jt).r-.5),l2=abs(texture2D(uN,ql*vec2(.11,.12)-jt).r-.5); colr=mix(colr,colr*.6+vec3(.02,.10,.24),m*.6)+vec3(.55,.92,2.1)*(exp(-l1*75.)*1.5+exp(-l2*60.)*.6)*m*(.6+.7*fract(tk*.618)); }
    if(fs>.04){ float n1=texture2D(uN,ql*.022+vec2(uT*.03,-uT*.05)).r,n2=texture2D(uN,ql*.07+vec2(-uT*.04,-uT*.09)).r; colr=mix(colr,mix(uFoam,uHor,.25)*mix(1.,.5,uNight),ss(.04,.7,fs)*ss(.18,.62,n1*.6+n2*.5)*.8); } }
`;
