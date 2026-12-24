// Удар о воду тремя слоями: полотно с канта, рваные комья, корона при падении. Капли и пыль остаются в scenery.js
import * as THREE from '../vendor/three.module.js';
import { lin } from './env.js';

const TAU = Math.PI * 2, dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage), val = (v) => ({ value: v });
// вода на просвет: в тени цвет моря, на свету белая, с тонкой яркой кромкой там, где плёнка рвётся
const LIT = /* glsl */`uniform sampler2D uN;uniform vec3 uFoam,uMid,uGlowC,uSunC,uSunD;uniform float uNight,uBio;
  float ss(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.)*clamp((x-a)/(b-a),0.,1.)*(3.-2.*clamp((x-a)/(b-a),0.,1.));}
  vec3 wet(float l,float thick,vec3 tint){vec3 sh=mix(uMid,uGlowC,.55)*mix(.95,.6,uNight),hi=uFoam*mix(1.,.62,uNight*(1.-uBio));vec3 c=mix(sh,hi,clamp(.30+l*.75+thick*.35,0.,1.));float mx=max(tint.r,max(tint.g,tint.b)),mn=min(tint.r,min(tint.g,tint.b)),sat=clamp((mx-mn)/max(mx,.01)*1.6-.15,0.,1.);vec3 own=tint/max(mx,.01)*(.42+.62*clamp(l+thick*.4,0.,1.))+vec3(.22)*clamp(l-.45,0.,1.);c=mix(c*tint,own,sat*.88);return c+uSunC*.10*l*(1.-uNight*.7);}`;

// вода между камерой и серфером редеет: героя видно всегда
const SEE_V = 'uniform vec3 uRider;varying vec4 vS;varying vec4 vR;void see(){vec4 c=projectionMatrix*viewMatrix*vec4(uRider+vec3(0.,.75,0.),1.);vR=vec4(c.xy/c.w,c.w,projectionMatrix[1][1]);vS=vec4(gl_Position.xyw,projectionMatrix[1][1]/projectionMatrix[0][0]);}';
const SEE_F = 'varying vec4 vS;varying vec4 vR;float see(){if(vS.z>vR.z+.4||vR.z<.5)return 1.;vec2 d=(vS.xy/vS.z-vR.xy)*vec2(vS.w,1.);return mix(.16,1.,ss(.55,1.7,length(d)*vR.z/(1.25*vR.w)));}';

export function createSplash(scene, U) {
  const tm = val(0), uni = { uN: U.uN, uFoam: U.uFoam, uMid: U.uMid, uGlowC: U.uGlowC, uSunC: U.uSunC, uSunD: U.uSunD, uNight: U.uNight, uBio: U.uBio, uRider: U.uRider, uS: tm };
  const add = (g, vs, fs, order, side = THREE.DoubleSide) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side, vertexShader: SEE_V + vs, fragmentShader: LIT + SEE_F + fs })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };

  // ---------- 1. полотно: плёнка воды, сорванная кантом. Столбец помнит, где и с какой скоростью её сорвали ----------
  const C = 220, R = 14, NV = C * R, sp = new Float32Array(NV * 3), sv = new Float32Array(NV * 3), sw = new Float32Array(NV * 3), sb = new Float32Array(NV * 4), sc = new Float32Array(NV * 3), si = [];
  for (let i = 0; i < C; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = ((i + 1) % C) * R + j; si.push(a, b, a + 1, b, b + 1, a + 1); }
  sb.fill(-99); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', dyn(sp, 3)); sg.setAttribute('aV', dyn(sv, 3)); sg.setAttribute('aW', dyn(sw, 3)); sg.setAttribute('aB', dyn(sb, 4)); sg.setAttribute('aC', dyn(sc, 3)); sg.setIndex(si);
  add(sg, /* glsl */`attribute vec3 aV,aW,aC;attribute vec4 aB;uniform float uS;varying vec3 vP,vC;varying vec4 vB;void main(){float a=max(uS-aB.x,0.),s=aB.y;vB=vec4(a,s,aB.z,aB.w);vC=aC;vec3 p=position+aW*a+aV*(s*a*(1.-.35*a))+vec3(0.,-6.5*a*a*s,0.);if(a>1.2||aB.w<=.001)p=position+aW*min(a,1.2);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);see();}`,
    /* glsl */`varying vec3 vP,vC;varying vec4 vB;void main(){float a=vB.x,s=vB.y,l=vB.z,k=vB.w,T=.42+.34*min(k,1.4),t=a/T;if(t>1.||k<.02)discard;
      // l: метры вдоль канта, языки по краю тянутся вдоль полёта
      float f=texture2D(uN,vec2(l*.22,s*.05+l*.013)).r,g=texture2D(uN,vec2(l*.85+.3,s*.20-a*.1)).r,h=texture2D(uN,vec2(l*1.5+.7,s*.55-a*.3)).r*.6+texture2D(uN,vec2(l*.4+.2,s*.12-a*.15)).r*.4;
      float tip=.58+1.25*(f-.40)+1.1*(g-.5);float body=(tip-s)*1.6+.42-(h*.95+g*.2-.22)*(.45+1.3*s);float er=mix(-.05,.95,t*t*.7+t*.3)*(.55+.6*s);float d=body-er-(1.-ss(.25,.62,h+g*.35-s*.10))*(.18+1.1*t)*ss(.05,.5,s),w=fwidth(d)*1.2+.05+.40*t*s;
      float A=ss(-w,w,d);float st=texture2D(uN,vec2(l*.95+s*.12,s*.16-a*.35)).r*.62+texture2D(uN,vec2(l*2.3+.4,s*.30-a*.5)).r*.38;A*=mix(1.,ss(.36,.60,st+(.30-t*.42)*(1.-s*.5)),ss(.0,.22,t+s*.25));if(A<.01)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float df=abs(dot(n,uSunD));float rim=1.-ss(0.,.30,d);
      vec3 c=wet(clamp(df*.8+rim*.8+s*.25,0.,1.),rim*.8+h*.3,vC);A*=mix(.12+.40*s,.90,clamp(rim*.7+s*.25+(h-.3)*1.1,0.,1.))*(1.-.65*t*(1.-s))*ss(1.6,6.5,length(cameraPosition-vP))*see()*ss(0.,.10,t+.06)*ss(.94,.40,t)*min(1.,k*2.2);gl_FragColor=${lin('c', 'A')};}`, 4);
  let head = 0, len = 0, run = 0, live = false, dirty = false; const last = new THREE.Vector3(); const writeCol = (i, p, V, W, k, c) => { for (let j = 0; j < R; j++) { const n = i * R + j, q = n * 3, s = j / (R - 1); sp[q] = p.x; sp[q + 1] = p.y; sp[q + 2] = p.z; sv[q] = V.x; sv[q + 1] = V.y; sv[q + 2] = V.z; sw[q] = W.x; sw[q + 1] = W.y; sw[q + 2] = W.z; sc[q] = c.x; sc[q + 1] = c.y; sc[q + 2] = c.z; sb[n * 4] = tm.value; sb[n * 4 + 1] = s; sb[n * 4 + 2] = len; sb[n * 4 + 3] = k; } };
  // p: точка канта, V: куда бросает, W: скорость самой воды, k: сила 0..1.6
  function sheet(p, V, W, k, c) { if (!live) { head = (head + 2) % C; writeCol(head, p, V, W, 0, c); last.copy(p); live = true; run = 0; } k *= Math.min(1, ++run / 9); const d = last.distanceTo(p); if (d > 6) { live = false; return sheet(p, V, W, k, c); } len += d; last.copy(p); head = (head + 1) % C; writeCol(head, p, V, W, k, c); writeCol((head + 1) % C, p, V, W, 0, c); dirty = true; }
  const cut = () => { live = false; };

  // ---------- 2. комья: рваная пена с объёмом, а не белые точки ----------
  const N = 420, ip = new Float32Array(N * 4), ia = new Float32Array(N * 4), ic = new Float32Array(N * 3), iv = new Float32Array(N * 3), L = new Float32Array(N), M = new Float32Array(N), G = new Float32Array(N), Gr = new Float32Array(N), Y = new Float32Array(N).fill(-1e4); let ci = 0, alive = 0;
  const qg = new THREE.InstancedBufferGeometry(); qg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); qg.setIndex([0, 1, 2, 1, 3, 2]); const at = (a, n) => { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b; }; qg.setAttribute('iP', at(ip, 4)); qg.setAttribute('iA', at(ia, 4)); qg.setAttribute('iC', at(ic, 3)); qg.setAttribute('iV', at(iv, 3)); qg.instanceCount = N;
  add(qg, /* glsl */`attribute vec4 iP,iA;attribute vec3 iC,iV;varying vec2 vU;varying vec4 vA;varying vec3 vC,vL;uniform vec3 uSunD;void main(){vU=position.xy;vA=iA;vC=iC;if(iA.x>=1.){gl_Position=vec4(9.);return;}
      vec4 m=viewMatrix*vec4(iP.xyz,1.);vec2 v=(viewMatrix*vec4(iV,0.)).xy;float sp=length(v),st=1.+min(sp*.055,.9)*(1.-iA.x);vec2 e=sp>.1?v/sp:vec2(1.,0.);vec2 o=position.xy*iP.w*vec2(st,1./sqrt(st));m.xy+=e*o.x+vec2(-e.y,e.x)*o.y;vec3 l=(viewMatrix*vec4(uSunD,0.)).xyz;vL=normalize(vec3(dot(l.xy,e),dot(l.xy,vec2(-e.y,e.x)),l.z));gl_Position=projectionMatrix*m;vA.w*=smoothstep(1.2,4.6,-m.z);see();}`,
    /* glsl */`varying vec2 vU;varying vec4 vA;varying vec3 vC,vL;float fd(vec2 p){vec2 o=vec2(vA.y,vA.z);float d=1.-length(p);return d*.85+(texture2D(uN,o+p*.11).r-.5)*2.1+(texture2D(uN,o.yx+p*.33).r-.5)*1.7+(.42-texture2D(uN,o+p*.21).g)*.75;}
      void main(){float t=vA.x,b=fd(vU),th=mix(.22,1.15,t*t*.5+t*.5),w=fwidth(b)+.05,a=ss(th-w*.5,th+w,b)*vA.w*ss(1.,.86,length(vU))*see();if(a<.01)discard;float e=.09;vec2 g=vec2(fd(vU+vec2(e,0.))-b,fd(vU+vec2(0.,e))-b)/e;vec3 n=normalize(vec3(-g*.95,1.));float l=clamp(dot(n,vL)*.62+.30,0.,1.);float rim=1.-ss(0.,.22,b-th);vec3 c=wet(l,rim*.25,vC)*.93;a*=mix(.95,.7,rim);gl_FragColor=${lin('c', 'a')};}`, 5, THREE.DoubleSide);
  function clump(x, y, z, vx, vy, vz, size, t, c, alpha = 0.95, gr = 9, grow = 1.6) { const i = ci = (ci + 1) % N, q = i * 4, k = i * 3; ip[q] = x; ip[q + 1] = y; ip[q + 2] = z; ip[q + 3] = size; iv[k] = vx; iv[k + 1] = vy; iv[k + 2] = vz; ia[q] = 0; ia[q + 1] = Math.random(); ia[q + 2] = Math.random(); ia[q + 3] = alpha; ic[k] = c ? c.x : 1; ic[k + 1] = c ? c.y : 1; ic[k + 2] = c ? c.z : 1; L[i] = 0; M[i] = t; G[i] = gr; Gr[i] = grow; alive = Math.max(alive, t); }
  for (let i = 0; i < N; i++) ia[i * 4] = 1;

  // ---------- 3. корона: кольцо воды с языками, встаёт вокруг места удара ----------
  const crowns = []; { const A = 120, H = 12, p = [], ix = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= H; j++) { p.push(i / A * TAU, j / H, 0); if (i < A && j < H) { const a = i * (H + 1) + j, b = a + H + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    for (let i = 0; i < 4; i++) { const u = { uK: val(new THREE.Vector4(9, 1, 0, 1)), uQ: val(new THREE.Vector3(1, 1, 1)) }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...uni, ...u }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: SEE_V + /* glsl */`uniform vec4 uK;uniform sampler2D uN;varying vec3 vP;varying vec2 vU;varying float vT;void main(){float a=position.x,s=position.y,t=uK.x,k=uK.y;float n=textureLod(uN,vec2(a/6.28318*1.,uK.z),4.).r,n2=textureLod(uN,vec2(a/6.28318*3.,uK.z+.4),3.).r;float tg=clamp(.35+1.5*(n-.35)+1.1*(n2-.5),.15,1.5);
          float up=t*(1.05-t)*3.9,r=k*(.45+2.1*pow(t,.62));float h=k*1.55*tg*up;vec3 p=vec3(cos(a)*(r+s*s*h*.55),s*h-.12*k-t*t*.3*k,sin(a)*(r+s*s*h*.55));vU=vec2(a,s);vT=t;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;see();}`,
      fragmentShader: LIT + SEE_F + /* glsl */`uniform vec4 uK;uniform vec3 uQ;varying vec3 vP;varying vec2 vU;varying float vT;void main(){float a=vU.x/6.28318,s=vU.y;float g=texture2D(uN,vec2(a*3.,s*.22-vT*.15+uK.z)).r,h=texture2D(uN,vec2(a*2.,s*.3+uK.z)).g;float d=1.02-s*.75-(h*.5+g*.35)*(.35+.9*s)-(vT*vT*.85+vT*.1)*(.6+.5*s),w=fwidth(d)*1.2+.03,A=ss(-w,w,d);if(A<.01||vT>1.)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float rim=1.-ss(0.,.28,d);vec3 c=wet(clamp(abs(dot(n,uSunD))*.7+rim*.8+s*.3,0.,1.),rim*.7+h*.3,uQ);A*=mix(.34,.92,clamp(rim+s*.4,0.,1.))*ss(1.,.7,vT)*ss(1.6,5.5,length(cameraPosition-vP))*see();gl_FragColor=${lin('c', 'A')};}` }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); crowns.push({ m, u, t: 9, T: 0.6, v: new THREE.Vector3() }); } }
  let cn = 0; const UP = new THREE.Vector3(0, 1, 0);
  function crown(p, F, vx, wc, k, c) { const q = crowns[cn = (cn + 1) % 4], s = Math.min(1.9, k); q.t = 0; q.T = 0.42 + 0.22 * s; q.m.visible = true; q.m.position.copy(p); q.m.quaternion.setFromUnitVectors(UP, F ? F.N : UP); q.v.set(vx * 0.55, 0, wc); q.u.uK.value.set(0, 0.7 + 1.25 * s, Math.random(), 1); q.u.uQ.value.copy(c); for (let i = 0; i < 6 + 16 * s; i++) { const a = Math.random() * TAU, e = (2.4 + Math.random() * 3.6) * (0.6 + 0.5 * s); clump(p.x + Math.cos(a) * 0.5, p.y + 0.1, p.z + Math.sin(a) * 0.5, vx * 0.5 + Math.cos(a) * e, (2 + Math.random() * 4) * (0.6 + 0.4 * s), wc + Math.sin(a) * e, 0.16 + 0.22 * Math.random() * s, 0.45 + Math.random() * 0.4, c); } }

  function update(dt) {
    tm.value += dt; if (dirty) { for (const k of ['position', 'aV', 'aW', 'aB', 'aC']) sg.attributes[k].needsUpdate = true; dirty = false; } if (alive > -1) { alive -= dt; for (let i = 0; i < N; i++) { if (ia[i * 4] >= 1) continue; L[i] += dt; const q = i * 4, k = i * 3, dr = 1 - 0.9 * dt; ia[q] = Math.min(1, L[i] / M[i]); iv[k + 1] -= G[i] * dt; iv[k] *= dr; iv[k + 2] *= dr; ip[q] += iv[k] * dt; ip[q + 1] += iv[k + 1] * dt; ip[q + 2] += iv[k + 2] * dt; ip[q + 3] *= 1 + Gr[i] * dt * (1 - ia[q]); } for (const k of ['iP', 'iA', 'iV', 'iC']) qg.attributes[k].needsUpdate = true; }
    for (const q of crowns) { if (!q.m.visible) continue; q.t += dt; q.m.position.addScaledVector(q.v, dt); const k = q.t / q.T; q.u.uK.value.x = k; if (k >= 1) q.m.visible = false; }
  }
  void Y; return { sheet, cut, clump, crown, update };
}
