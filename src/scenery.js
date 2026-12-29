// Сцена: собирает небо, мир, воду, брызги и свет в одно целое
import * as THREE from '../vendor/three.module.js';
import { MAXS, bend, sea, point, frame, newFrame, col, amb, seaY, VF, VL, fr, land, wx, wz, lx, lz } from './wave.js';
import { noiseTexture } from './noise.js';
import { createEnv, GLSL_SS, GLSL_SKY, GLSL_COMET, lin, raw, WEATHER } from './env.js';
import { createTerrain } from './terrain.js';
import { createWater, createRipple, SLOTS } from './water.js';
import { createNature } from './nature.js';
import { createLand } from './land.js';
import { Moist } from './moist.js';
import { createSplash } from './splash.js';
import { glowU } from './glow.js';
export { createPost } from './post.js';
void MAXS;

import { createIBL, setU } from './assets.js';
const KEYL = new THREE.Vector3(-0.60, 0.52, 0.61); // в меню солнце за статуей, а свет на героя идёт спереди слева
// общие величины шейдеров нужны и главному экрану, поэтому рождаются раньше мира
export function createU() {
  const noise = noiseTexture(), nh = noise.userData.h, nAt = (x, y) => { x = ((x % 1) + 1) % 1 * 512; y = ((y % 1) + 1) % 1 * 512; const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, g = (a, b) => nh[(b & 511) * 512 + (a & 511)]; return (g(ix, iy) * (1 - fx) + g(ix + 1, iy) * fx) * (1 - fy) + (g(ix, iy + 1) * (1 - fx) + g(ix + 1, iy + 1) * fx) * fy; };
  const ssj = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const val = (v) => ({ value: v }), v4 = () => new THREE.Vector4(), U = {
    uT: val(0), uChop: val(1), uN: val(noise), uTop: val(raw('#2d8fd6')), uHor: val(raw('#cfeefa')), uSunC: val(raw('#fff3cf')), uSunD: val(new THREE.Vector3(0, 1, 0)),
    uDeep: val(raw('#0b5f86')), uMid: val(raw('#19a3b8')), uGlowC: val(raw('#7ff0d8')), uFoam: val(raw('#ffffff')), uFog: val(0.002), uNight: val(0), uStorm: val(0), uLace: val(0), uFlash: val(0), uUnder: val(0), uBio: val(0), uVolc: val(0), uLava: val(0),
    ...glowU(), uRider: val(new THREE.Vector3()), uWh: val(v4()), uWhA: val(0), uX: val(0), uH: val(10), uDA: val(null), uDB: val(null), uDk: val(0), uFr: val(new THREE.Vector4(1, 0, 0, 0)), uHM: val(null), uH0: val(0),
    uCav: val(0), uMo: val(null), uMoC: val(new THREE.Vector4(1e6, 1e6, 0, 0)), uLamp: val(new THREE.Vector4(0, -99, 0, 0)), uSh: val(null), uShM: val(new THREE.Matrix4()), uShK: val(0), uSc: val(null), uSd: val(null), uRes: val(new THREE.Vector2()), uNF: val(new THREE.Vector2(0.15, 5200)), uRip: val(null), uRipC: val(new THREE.Vector4(0, 0, 0, 0)), uPl: val(0), uCall: val(v4()), uCallD: val(new THREE.Vector2(1, 0)), uWeave: val(0), uIce: val(0), uPj: val(new THREE.Matrix4()), uSsr: val(1), uShW: val(0), uMist: val(0), uSp: val(0), uWet: val(0), uHush: val(0), uDent: val(v4()), uDentT: val(9),
  };
  return { U, noise, nAt, ssj, val, v4 };
}
// мир строится по кусочкам: br() отдаёт кадр, когда время куска вышло
export async function createScenery(scene, K9, br) {
  const { U, noise, nAt, ssj, val, v4 } = K9;
  await br();
  const env = await createEnv(U, br), W = new THREE.Group(); W.matrixAutoUpdate = false; scene.add(W); const T = await createTerrain(U, noise, br), moist = new Moist(U, T); land.at = T.at; W.add(T.G);
  await br();
  const splash = createSplash(scene, U); const water = createWater(scene, U), { heroes, OU, setHero } = water, ripple = createRipple(U), pUni = { uPx: val(900), uN: val(noise), uT: U.uT };
  await br();
  const frameTo = () => { U.uFr.value.set(fr.c, fr.s, fr.ox, fr.oz); W.matrix.set(fr.c, 0, fr.s, -(fr.c * fr.ox + fr.s * fr.oz), 0, 1, 0, 0, -fr.s, 0, fr.c, fr.s * fr.ox - fr.c * fr.oz, 0, 0, 0, 1); W.matrixWorldNeedsUpdate = true; };

  // --- небо: цвет, облака из карты, солнце, луна, звёзды, млечный путь, сияние ---
  await br();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4600, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD; uniform float uT; uniform sampler2D uN; ${GLSL_SS}${GLSL_SKY}${GLSL_COMET}
      vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
      float stars(vec3 w,float n){vec3 a=abs(w);vec2 q=a.x>a.y&&a.x>a.z?w.yz/a.x:a.y>a.z?w.xz/a.y+7.:w.xy/a.z+13.;q*=n;vec2 i=floor(q),f=q-i-.5,r=h2(i);float m=pow(r.x,15.);f-=(r-.5)*.86;float wd=min(fwidth(q.x)*1.1+.02,.15);return m*exp(-dot(f,f)/(wd*wd))*(.75+.25*sin(uT*3.+r.y*60.));}
      void main(){ vec3 d=normalize(vD);
        vec3 c=skyCol(d); float s=dot(d,uSunD); vec3 w=toW(d);
        if(uNight>.02&&d.y>-.02){ float n=uNight*ss(-.02,.24,d.y); c+=vec3(.82,.90,1.)*(stars(w,46.)*2.8+stars(w.zxy,90.)*1.7)*n*n; float tw=stars(w.yzx,17.); c+=mix(vec3(1.,.82,.62),vec3(.66,.82,1.),step(.5,fract(w.x*31.)))*tw*3.4*n; c+=comets(w)*n*(1.-uStorm);
          float mw=dot(w,normalize(vec3(.55,.25,-.80))),mn=texture2D(uN,vec2(atan(w.z,w.x)*.5,w.y*.6)).r,mb=exp(-mw*mw*17.)*(.30+1.35*mn*mn)*n,ml=texture2D(uN,vec2(atan(w.z,w.x)*1.3,w.y*2.1+.4)).r,dk=ss(.055,.0,abs(mw+.03*(mn-.5)))*ss(.42,.62,ml); c+=mix(vec3(.26,.40,.86),vec3(.98,.56,.72),ss(.35,.75,mn))*mb*(1.-.72*dk)*.74+vec3(1.,.86,.72)*exp(-mw*mw*120.)*mn*n*.16*(1.-dk); c+=vec3(.9,.94,1.)*stars(w.xzy,110.)*mb*2.4;
          float a0=atan(w.z,w.x),n1=texture2D(uN,vec2(a0*.32+uT*.0016,.2+uT*.0010)).r,n2=texture2D(uN,vec2(a0*.9-uT*.004,.6)).r,e0=.14+.30*n1,h0=(d.y-e0)/.42; float cur=ss(-.06,.03,h0)*exp(-max(h0,0.)*3.6)*(.35+.65*texture2D(uN,vec2(a0*5.+uT*.006,d.y*.05)).r)*ss(.40,.68,n2+n1*.25)*ss(.25,.8,-w.z+.35); c+=mix(vec3(.10,.95,.62),vec3(.55,.20,1.),clamp(h0*1.6,0.,1.))*cur*.62*uNight; }
        if(uNight<.5){ float wd=fwidth(s)*1.5+.00005; c=mix(c,uSunC*2.6+.4,smoothstep(.99935-wd,.99948+wd,s)*(1.-uStorm)); }
        else { float R=.036; vec3 r=normalize(cross(uSunD,vec3(0.,1.,0.))),u=cross(r,uSunD); vec2 m=vec2(dot(d,r),dot(d,u))/R; float l=length(m),wd=clamp(fwidth(l),.004,.2),nz=sqrt(max(1.-min(l*l,1.),0.)),cr=textureLod(uN,m*.13+.3,0.).r*.6+textureLod(uN,m*.31,0.).r*.4; vec3 mc=vec3(1.05,1.03,.96)*(.62+.55*cr)*(.55+.45*nz)*1.02; c=mix(c,mc,(1.-smoothstep(1.-wd,1.+wd,l))*step(0.,s)*(1.-uStorm)); }
        vec4 k=dome(vec3(d.x,max(d.y,.004),d.z)); c=mix(c,c*k.a+k.rgb,ss(-.01,.03,d.y)); if(uUnder>.5&&d.y<.05)c=abyss(d); gl_FragColor=${lin('c+uFlash*.05')}; }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  // --- маяк, лодки, буи канала (стоят в мире) ---
  await br();
  const std = (c, r = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }), fixed = new THREE.Group(); W.add(fixed);
  await br();
  const light = new THREE.Group(); { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(new THREE.Vector2(4.2 - 1.9 * Math.sqrt(t), t * 34)); }
    light.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), std(0xf4efe4)));
    for (const y of [9, 21]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(4.24 - 1.9 * Math.sqrt((y + 5) / 34), 4.24 - 1.9 * Math.sqrt(y / 34), 5, 40, 1, true), std(0xd8402c)); b.position.y = y + 2.5; light.add(b); }
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 1, 40), std(0x26343c)); gal.position.y = 34.3; const roof = new THREE.Mesh(new THREE.SphereGeometry(2.3, 32, 16, 0, 6.3, 0, 1.57), std(0xd8402c)); roof.position.y = 38.4;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3.6, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.1) })); lamp.position.y = 36.6; light.add(gal, roof, lamp); }
  await br();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(15, 0.6, 420, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: val(0) }, vertexShader: 'varying float vT;varying vec3 vN2,vE;void main(){vT=uv.y;vec4 m=modelViewMatrix*vec4(position,1.);vN2=normalize(normalMatrix*normal);vE=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float vT;varying vec3 vN2,vE;uniform float uA;void main(){float f=pow(abs(dot(normalize(vN2),normalize(vE))),3.);gl_FragColor=vec4(vec3(.86,.92,1.)*uA*f*pow(clamp(1.-vT,0.,1.),1.9)*.26,1.);}' })); beam.geometry.translate(0, 210, 0); beam.geometry.rotateZ(-Math.PI / 2); beam.position.y = 36.6; light.add(beam);
  await br();
  { const g = new THREE.SphereGeometry(17, 48, 32), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.5 * nAt(x * 0.013 + 0.3, z * 0.013 + y * 0.017); p.setXYZ(i, x * k, y * k * 0.36, z * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, std(0x6f675c, 0.95)); m.position.y = -1.2; light.add(m); } light.children.forEach((m) => { if (m.geometry.type === 'LatheGeometry') m.position.y = 3; }); light.position.set(-196, T.at(-196, -262) + 1.4, -262); fixed.add(light);
  await br();
  const boats = [[70, -330, 0xff5a3c, 0], [-120, -400, 0xffc83d, 1], [420, -240, 0xffffff, 2]].map(([x, z, c, i]) => { const G = new THREE.Group(), hull = new THREE.SphereGeometry(1, 40, 20, 0, 6.2832, 1.5708, 1.5708), p = hull.attributes.position; for (let k = 0; k < p.count; k++) { const X = p.getX(k); p.setXYZ(k, X * 6.5, p.getY(k) * 1.7 + 0.5 * X * X, p.getZ(k) * 1.9); } hull.computeVertexNormals(); const h = new THREE.Mesh(hull, std(0xf7efe0, 0.35, { side: THREE.DoubleSide })); h.position.y = 1.2; G.add(h); const deck = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 48), std(0xa8743f)); deck.scale.set(5.6, 1, 1.65); deck.position.y = 1.0; const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 14, 16), std(0xe8dcc4)); mast.position.y = 7.6; G.add(deck, mast);
    const sl = (w, H, s) => { const g = new THREE.PlaneGeometry(1, 1, 20, 24), q = g.attributes.position; for (let k = 0; k < q.count; k++) { const u = q.getX(k) + 0.5, v = q.getY(k) + 0.5; q.setXYZ(k, s * u * w * (1 - v), 1.9 + v * H, Math.sin(u * 3) * (1 - v) * 1.1); } g.computeVertexNormals(); return new THREE.Mesh(g, std(c, 0.7, { side: THREE.DoubleSide })); }; G.add(sl(5.4, 12, -1), sl(4.6, 10, 1)); G.position.set(x, 0, z); G.userData.i = i; fixed.add(G); return G; });

  // --- кит: тень под доской, иногда выпрыгивает вдали ---
  await br();
  const wg = new THREE.SphereGeometry(1, 64, 40), wp3 = wg.attributes.position; for (let i = 0; i < wp3.count; i++) { let x = wp3.getX(i), y = wp3.getY(i), z = wp3.getZ(i); const t = (x + 1) / 2, k = Math.pow(ssj(-0.05, 0.62, t), 0.8) * 0.93 + 0.07; wp3.setXYZ(i, x * 12.5, y * 2.7 * k * (y < 0 ? 1.12 : 0.95) + (1 - t) ** 3 * 1.6, z * 2.75 * k); } wg.computeVertexNormals();
  await br();
  const whale = new THREE.Group(), wm = std(0x26343f, 0.35), finG = new THREE.SphereGeometry(1, 32, 16); whale.add(new THREE.Mesh(wg, wm)); for (const s of [1, -1]) { const f = new THREE.Mesh(finG, wm); f.scale.set(1.2, 0.18, 3.6); f.position.set(4.2, -1.3, s * 4.3); f.rotation.set(s * 0.35, s * 0.5, 0); const tl = new THREE.Mesh(finG, wm); tl.scale.set(1.2, 0.16, 2.6); tl.position.set(-13.2, 1.6, s * 2.1); tl.rotation.y = s * 0.55; whale.add(f, tl); } whale.visible = false; scene.add(whale);
  await br();
  const wh = { x: 60, z: -70, a: 0.4, t: 0, jump: null, next: 18 };

  // --- брызги и водяная пыль ---
  await br();
  const PN = 12000, pp = new Float32Array(PN * 3).fill(-9999), pa = new Float32Array(PN * 4), ps = new Float32Array(PN), vel = new Float32Array(PN * 3), life = new Float32Array(PN), max = new Float32Array(PN), sz = new Float32Array(PN), grav = new Float32Array(PN), gro = new Float32Array(PN);
  await br();
  const pg = new THREE.BufferGeometry(), dyn = (a, n) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage); pg.setAttribute('position', dyn(pp, 3)); pg.setAttribute('aC', dyn(pa, 4)); pg.setAttribute('aS', dyn(ps, 1)); pg.setAttribute('aV', dyn(vel, 3)); const camV = new THREE.Vector3(), camP = new THREE.Vector3();
  await br();
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...pUni, uHor: U.uHor, uGlowC: U.uGlowC, uCv: val(camV) }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aC;attribute float aS;attribute vec3 aV;varying vec4 vC;varying vec2 vO,vD;varying float vBig,vL;uniform float uPx;uniform vec3 uCv;void main(){vC=aC;float id=float(gl_VertexID);vO=vec2(fract(id*.371),fract(id*.683));vBig=smoothstep(.16,.32,aS);vec4 m=modelViewMatrix*vec4(position,1.);float z=max(-m.z,.3),s=min(aS*1.6*uPx/z,mix(uPx*.0045,uPx*.42,step(.16,aS)));
      vec3 v=mat3(viewMatrix)*(aV-uCv);vec2 sv=(v.xy+m.xy/z*v.z)*uPx/z*.012;float L=vBig>.5?0.:min(length(sv)*.5,s*.8);vD=length(sv)>.01?normalize(sv)*vec2(1.,-1.):vec2(1.,0.);
      float w=max(s,2.2);gl_PointSize=w+L;vL=L/(w+L);vC.a*=min(1.,s/2.2+.04)*mix(1.,.72,vL)*smoothstep(.8+aS*.8,3.+aS*3.2,z);gl_Position=projectionMatrix*m;
      if(vBig>.0){vec4 q=projectionMatrix*vec4(m.xy,min(m.z+aS*1.5*vBig,-.2),1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`,
    fragmentShader: `varying vec4 vC;varying vec2 vO,vD;varying float vBig,vL;uniform sampler2D uN;uniform vec3 uHor,uGlowC;void main(){vec2 p=(gl_PointCoord-.5)*2.;float a;
      if(vBig<.5){float t=dot(p,vD);p-=vD*clamp(t,-vL,vL);float d=length(p)/(1.-vL);a=vC.a*(1.-smoothstep(.1,1.,d));} else{float d=length(p),t=texture2D(uN,vO+gl_PointCoord*.13).r,k=texture2D(uN,vO.yx+gl_PointCoord*.4).r;float f=max(0.,1.-d*d);a=vC.a*f*f*smoothstep(.25,.85,t*.7+k*.45);}
      if(a<.003)discard;vec3 c=mix(vC.rgb,vC.rgb*mix(uHor,vec3(1.),.35),vBig*(1.-smoothstep(1.01,1.06,max(vC.r,vC.b))));gl_FragColor=${lin('c', 'a')};}` }));
  points.frustumCulled = false; points.renderOrder = 5; scene.add(points); let pi = 0, lo = 0; const foamC = new THREE.Vector3(1, 1, 1), mistC = new THREE.Vector3(1, 1, 1);
  // одна «брызга» = горсть мелких капель и иногда лёгкая водяная пыль, а не комок ваты
  function spray(x, y, z, vx, vy, vz, size, t, c, alpha = 0.8, gr = 10, grow = 0.9) {
    if (size > 0.95 || gr <= 3) return put(x, y, z, vx, vy, vz, size, t, c, alpha, gr, grow); const v = 0.22 * (Math.abs(vx) + Math.abs(vy)) + 0.6, j = () => (Math.random() - 0.5) * v;
    for (let i = 0; i < 4; i++) { const q = Math.random() ** 7; put(x + j() * 0.16, y + j() * 0.16, z + j() * 0.16, vx + j() * 1.3, vy + j() * 1.3, vz + j() * 1.3, 0.006 + size * (0.007 + 0.075 * q), t * (0.45 + 0.6 * Math.random()) * (0.8 + 0.5 * q), c, Math.min(1, alpha * (0.45 + 0.6 * q) + 0.1), gr, 0.1); }
    if (Math.random() < 0.2) put(x, y, z, vx * 0.7, vy * 0.6, vz * 0.8, size * 1.5 + 0.25, t * 1.1, !c || c === foamC ? mistC : c, 0.11 * alpha, gr * 0.45, 1.8);
  }
  function put(x, y, z, vx, vy, vz, size, t, c, alpha, gr, grow) { const i = pi = (pi + 1) % PN, k = i * 3; c = c || foamC; pp[k] = x; pp[k + 1] = y; pp[k + 2] = z; vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz; pa[i * 4] = c.x; pa[i * 4 + 1] = c.y; pa[i * 4 + 2] = c.z; pa[i * 4 + 3] = 0; max[i] = alpha; life[i] = t; sz[i] = 1 / t; ps[i] = size; grav[i] = gr; gro[i] = grow; }
  function stepSpray(dt) { while (lo !== pi && life[(lo + 1) % PN] <= 0) lo = (lo + 1) % PN; const cnt = (pi - lo + PN) % PN; if (!cnt && !this9.dirty) return; this9.dirty = cnt > 0; for (let q = 1; q <= cnt; q++) { const i = (lo + q) % PN; if (life[i] <= 0) continue; life[i] -= dt; const k = i * 3; if (life[i] <= 0) { pp[k + 1] = -9999; continue; } vel[k + 1] -= grav[i] * dt; const dr = 1 - 0.55 * dt; vel[k] *= dr; vel[k + 2] *= dr; if (grav[i] < 3) vel[k + 1] *= dr; pp[k] += vel[k] * dt; pp[k + 1] += vel[k + 1] * dt; pp[k + 2] += vel[k + 2] * dt; ps[i] *= 1 + gro[i] * dt; const f = life[i] * sz[i]; pa[i * 4 + 3] = max[i] * Math.min(1, f * 1.7, (1 - f) * 12); } const a = (lo + 1) % PN, b = a + Math.max(cnt, 1); for (const n of ['position', 'aC', 'aS', 'aV']) { const A = pg.attributes[n], k = A.itemSize; A.clearUpdateRanges(); if (b <= PN) A.addUpdateRange(a * k, (b - a) * k); else { A.addUpdateRange(a * k, (PN - a) * k); A.addUpdateRange(0, (b - PN) * k); } A.needsUpdate = true; } } const this9 = { dirty: true };

  // --- след доски: сначала сплошная взбитая вода, потом две расходящиеся кромки и гладкая дорожка между ними ---
  await br();
  const TN = 150, tp = new Float32Array(TN * 6), tc = new Float32Array(TN * 8), tu = new Float32Array(TN * 8), ti = []; for (let i = 0; i < TN - 1; i++) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  await br();
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', dyn(tp, 3)); tg.setAttribute('aC', dyn(tc, 4)); tg.setAttribute('aU', dyn(tu, 4)); tg.setIndex(ti);
  await br();
  const trailMesh = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: { uN: U.uN, uGlowC: U.uGlowC, uMid: U.uMid, uSunD: U.uSunD, uNight: U.uNight, uBio: U.uBio }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'attribute vec4 aC;attribute vec4 aU;varying vec4 vU;varying vec4 vC;void main(){vC=aC;vU=aU;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec4 vU;varying vec4 vC;uniform sampler2D uN;uniform vec3 uGlowC,uMid,uSunD;uniform float uNight,uBio;${GLSL_SS}
      float den(vec2 u,float age){float s=abs(u.x),X=u.x*vU.w;float n=texture2D(uN,vec2(u.y*.13,X*.16)).r-.5,m=texture2D(uN,vec2(u.y*.22+.3,X*.26)).g,m2=texture2D(uN,vec2(u.y*.62+.1,X*.70)).g,f=texture2D(uN,vec2(u.y*1.3,X*1.5+.5)).r-.5;float e=s+n*.7;
        float ed=ss(.38,.74,e)*(1.-ss(.76,1.,e)),core=(1.-ss(.1,.85,e))*exp(-age*11.)*.95;return core+ed*(.80-age*.18)+n*.5+(m-.42)*(.75+age*.1)+(m2-.42)*.62+f*.3;}
      void main(){float age=vU.z;vec2 u=vU.xy;float X=u.x*vU.w,s=abs(u.x),r1=texture2D(uN,vec2(u.y*.05,X*.10+.2)).r-.5,r2=texture2D(uN,vec2(u.y*.34,X*.5+.6)).r-.5,r3=texture2D(uN,vec2(u.y*.9+.3,X*1.3)).r-.5,rag=s+r1*.9+r2*.75+r3*.35,side=1.-ss(.42,.96,rag);
        float d=den(u,age),th=.42+age*.21,w=fwidth(d)*1.1+.15+age*.03,foam=ss(th-w,th+w,d)*side;float g=den(u+vec2(.05,0.),age)-d,h=den(u+vec2(0.,.12),age)-d;float l=clamp(.74-(g*1.6+h*1.1)*1.2,0.,1.2);
        // под кружевом взбитая вода с пузырями: светлая и мягкая, а не тёмные дыры
        float aer=(1.-ss(.10,.92,rag))*exp(-age*.95)*.72*(.75+r2*.8)*ss(0.,.05,age);vec3 av=mix(uMid,uGlowC,.62)*mix(1.,1.15,uNight);vec3 c=mix(av,vC.rgb*mix(.78,1.06,l),foam);float a=max(foam*(.94-.16*age),aer)*vC.a;gl_FragColor=${lin('c', 'a')};}` }));
  trailMesh.frustumCulled = false; trailMesh.renderOrder = 3; scene.add(trailMesh); const trail = [], F = newFrame(); let tl = 0;
  await br();
  const pushTrail = (w, x, v, wd, c, on) => { const p = trail[0]; if (p && p.w !== w) p.on = on = false; /* след не тянется с волны на волну */ tl += p ? Math.min(3, Math.abs(p.x - x) + 0.1) : 0.6; trail.unshift({ w, x, v, wd, c, on, t: 0, l: tl }); if (trail.length > TN) trail.pop(); };
  function stepTrail(dt) {
    trailMesh.visible = trail.length > 1; if (!trailMesh.visible) return;
    for (let i = 0; i < TN; i++) {
      const j = Math.min(i, trail.length - 1), p = trail[j]; if (i < trail.length) { p.t += dt; p.v = Math.min(p.v + dt * 0.018 * (p.v > VF ? 1 : 0.3), VL - 0.012); }
      const al = i < trail.length && p.on ? Math.min(1, (3.4 - p.t) * 1.2) : 0; frame(p.w, p.x, p.v, F); const wd = p.wd * 1.45 + 1.5 * (1 - Math.exp(-p.t * 2.4)) + p.t * 0.3;
      const a = trail[Math.max(j - 1, 0)], q = trail[Math.min(j + 1, trail.length - 1)], dx = a.x - q.x, dv = (a.v - q.v) * F.metric, L = Math.hypot(dx, dv) || 1, tw = wd * Math.min(1, 0.22 + p.t * 3), sx = -dv / L * tw, sv = dx / L * tw;
      for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, o = i * 6 + k * 3; tp[o] = F.P.x + s * (F.X.x * sx + F.V.x * sv) + F.N.x * 0.05; tp[o + 1] = F.P.y + s * (F.X.y * sx + F.V.y * sv) + F.N.y * 0.05; tp[o + 2] = F.P.z + s * (F.X.z * sx + F.V.z * sv) + F.N.z * 0.05; const u = i * 8 + k * 4; tc[u] = p.c.x; tc[u + 1] = p.c.y; tc[u + 2] = p.c.z; tc[u + 3] = Math.max(0, al); tu[u] = s; tu[u + 1] = p.l; tu[u + 2] = p.t; tu[u + 3] = tw; }
    }
    for (const k of ['position', 'aC', 'aU']) tg.attributes[k].needsUpdate = true;
  }

  // --- дождь: мягкие полоски ---
  await br();
  const RN = 900, rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); rg.setIndex([0, 1, 2, 1, 3, 2]); { const r = new Float32Array(RN * 3); for (let i = 0; i < r.length; i++) r[i] = Math.random(); rg.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 3)); }
  await br();
  const rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 aR;uniform float uT;varying vec2 vU;void main(){vU=position.xy;vec3 b=vec3(60.,36.,60.),p=(aR-.5)*b+vec3(-9.,-38.,7.)*uT-cameraPosition;p=mod(p+b*.5,b)-b*.5+cameraPosition;vec3 d=normalize(vec3(-9.,-38.,7.));vec3 e=normalize(cameraPosition-p),s=normalize(cross(d,e));p+=d*position.y*1.5+s*position.x*.014;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 vU;void main(){float a=max(1.-vU.x*vU.x,0.)*sin(clamp(vU.y,0.,1.)*3.14)*.26;gl_FragColor=vec4(vec3(.6,.7,.72),a);}' })); rain.frustumCulled = false; rain.renderOrder = 6; scene.add(rain);

  await br();
  const CU = { ...U, uW: val(new THREE.Vector4()), uOpen: val(0), uRockC: val(raw('#3a3a63')), uCry: val(raw('#63f3e6')), uGoal: val(1e6) };
  await br();
  const cave = new THREE.Group(); cave.visible = false; scene.add(cave); const GLSL_CAVE = `uniform vec4 uW;uniform float uOpen;uniform sampler2D uN;
    vec3 cv(float x,float t){float H=uW.x,a=(t*1.16-.08)*3.14159;float n=textureLod(uN,vec2(x*.0021,t*.9),3.).r-.5,m=textureLod(uN,vec2(x*.0092+.3,t*2.6),4.).r-.5,k=textureLod(uN,vec2(x*.034,t*8.),5.).r-.5;
      float R=1.+n*.75+m*.30+k*.09;float Wd=uW.w,sa=sin(a); /* Wd: насколько свод шире ради всех рядов арены */ vec2 e=vec2(1.25*H+(3.5*H*R+Wd)*cos(a),-3.+(2.75*H+Wd*.12)*(Wd>1.?sign(sa)*pow(abs(sa),.6):sa)*R);
      float s=sign(.5-t),u=min(abs(t-.5)*-2.+1.,1.);vec2 w=vec2(1.1*H+s*(3.1*H+Wd+H*(n*2.4+m*1.1+k*.35)+u*H*1.3),-4.+u*3.1*H*(1.+n*1.5));return vec3(x,mix(e.y,w.y,uOpen),mix(e.x,w.x,uOpen)+uW.y);}`;
  await br();
  { const NX = 420, NT = 120, pos = [], idx = []; for (let i = 0; i <= NX; i++) { const u = i / NX, x = -170 + 900 * u ** 1.25; for (let j = 0; j <= NT; j++) { pos.push(x, j / NT, 0); if (i < NX && j < NT) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: CU, side: THREE.DoubleSide, vertexShader: `${GLSL_CAVE} varying vec3 vP,vNn;varying float vT;void main(){float x=uW.z+position.x,t=position.y;vec3 p=cv(x,t);vNn=normalize(cross(cv(x,t+.004)-cv(x,t-.004),cv(x+.8,t)-cv(x-.8,t)));vP=p;vT=t;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vP,vNn;varying float vT;uniform float uOpen,uT,uGoal;uniform vec4 uW;uniform sampler2D uN;uniform vec3 uRockC,uCry,uRider;${GLSL_SS}${GLSL_SKY}
        void main(){ if(uOpen>.5&&abs(vT-.5)<.02)discard; vec3 E=cameraPosition-vP;float dist=length(E);E/=dist;vec3 N=normalize(vNn);if(dot(N,E)<0.)N=-N; vec2 q=vec2(vP.x*.02,vP.y*.02+vP.z*.013);
          vec4 a=texture2D(uN,q*.6),b=texture2D(uN,q*2.3),c=texture2D(uN,q*7.); N=normalize(N+(vec3(a.b,a.a,b.b)-.5)*.9+(vec3(c.a,c.b,b.a)-.5)*.6);
          float l=.35+.65*max(dot(N,uSunD),0.); vec3 k=uRockC*(.35+.85*b.r)*(.55+.6*a.r)*l; float wet=ss(9.,0.,vP.y); k*=1.-.45*wet;
          float v=pow(texture2D(uN,q*1.4+b.ba*.02).g,6.),vn=ss(.45,.68,a.r);
          if(uOpen<.5){ vec3 cr=mix(uCry,vec3(.72,.38,1.),ss(.35,.65,texture2D(uN,vec2(vP.x*.0012,.4)).r)); k+=cr*(.05+.10*b.r)+cr*v*vn*1.7*(.8+.2*sin(uT*1.3+vP.x*.1)); k+=cr*.16*wet*pow(texture2D(uN,vP.xz*.03+uT*.012).g,3.)*2.; float gl=ss(150.,-60.,uGoal-vP.x); k+=vec3(1.,.90,.70)*gl*(.18+.30*b.r)*(.5+.8*a.r); }
          else { float f=pow(texture2D(uN,q*vec2(1.1,.6)).g,5.)*ss(.40,.62,a.r); k+=vec3(1.8,.55,.10)*f*1.2; k+=vec3(1.,.28,.05)*exp(-max(vP.y,0.)*.10)*(.35+.4*b.r); }
          k+=uCry*.25*exp(-length(vP-uRider)*.10)*l; gl_FragColor=${lin('haze(k,E,dist)')}; }` })); m.frustumCulled = false; cave.add(m); }
  // друзы кристаллов вдоль стен: светятся, стоят через равные промежутки, поэтому хватает одной партии
  await br();
  const cry = (() => { const N = 90, g = new THREE.CylinderGeometry(0, 1, 1, 6, 1), pr = new THREE.CylinderGeometry(0.72, 1, 1, 6, 1), pos = [], nor = []; for (const [q, y, h] of [[pr, 0.35, 0.7], [g, 0.85, 0.3]]) { const e = q.toNonIndexed(); if (q === g) e.scale(0.72, 1, 0.72); e.scale(1, h, 1); e.translate(0, y, 0); e.computeVertexNormals(); pos.push(...e.attributes.position.array); nor.push(...e.attributes.normal.array); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', ge.attributes.position); ig.setAttribute('normal', ge.attributes.normal); ig.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); ig.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(N), 1)); ig.instanceCount = N;
    const m = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: CU, side: THREE.DoubleSide, vertexShader: `${GLSL_CAVE} attribute vec4 iA;attribute float iB;varying vec3 vP,vNn;varying vec2 vC;void main(){vec3 b=cv(iA.x,iA.y),c=vec3(iA.x+iB*40.,.9*uW.x,1.25*uW.x+uW.y+clamp(b.z-uW.y,-uW.w,uW.w)),d=normalize(c-b),u=normalize(cross(d,vec3(1.,.13,.07))),v=cross(d,u);float L=iA.z;vec3 p=b+d*((position.y-.3)*L-2.)+(u*position.x+v*position.z)*L*.17;vNn=normalize(u*normal.x+d*normal.y+v*normal.z);vP=p;vC=vec2(iA.w,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vP,vNn;varying vec2 vC;uniform float uT;uniform sampler2D uN;uniform vec3 uCry;${GLSL_SS}${GLSL_SKY}
        void main(){vec3 E=cameraPosition-vP;float dist=length(E);E/=dist;vec3 N=normalize(vNn);if(dot(N,E)<0.)N=-N;vec3 b=mix(uCry,vec3(.74,.36,1.),vC.x);float f=pow(1.-max(dot(N,E),0.),2.),l=.5+.5*N.y;vec3 k=b*(.16+.42*l+.50*ss(.1,1.,vC.y))+b*f*.55+vec3(1.)*pow(max(dot(reflect(-E,N),normalize(vec3(.4,.8,.3))),0.),18.)*.5;k*=.88+.12*sin(uT*1.4+vC.x*30.);gl_FragColor=${lin('haze(k,E,dist)')};}` })); m.frustumCulled = false; m.userData.n = N; m.userData.b = null; cave.add(m); return m; })();
  await br();
  const clamp01 = (v) => Math.max(0, Math.min(1, v)), cs = (k) => { const v = Math.sin(k * 127.1) * 43758.5; return v - Math.floor(v); };
  function setCave(s) { cave.visible = !!(s.cave || s.lava); CU.uOpen.value = s.lava ? 1 : 0; CU.uRockC.value.copy(raw(s.c.rock)); CU.uCry.value.copy(raw(s.c.glow)); CU.uGoal.value = s.cave ? s.goal : 1e6; cry.visible = !!s.cave; cave.userData.on = cave.visible; }
  function stepCave(w, x) { cave.visible = !!(cave.userData.on && w && w.trial); if (!cave.visible) return; const A9 = w.pr ? sea.waves.filter((q) => q.pr) : null, m9 = A9 && (A9.find((q) => q.lane === 0) || w), H = m9 ? m9.H0 : w.H0, z0 = m9 ? m9.Z + bend(m9, x) : w.Z + bend(w, x); /* на арене свод стоит над средним рядом и не прыгает за доской */ CU.uW.value.set(H, z0, Math.round(x / 4) * 4, m9 ? Math.max(0, (Math.max(...A9.map((q) => Math.abs(q.lane))) * 2 + 1.25) * m9.Ef - 3.1 * H) : 0); if (!cry.visible) return; const step = 7, b = Math.floor((x - 60) / step); if (cry.userData.b === b) return; cry.userData.b = b; const A = cry.geometry.attributes.iA, B = cry.geometry.attributes.iB;
    for (let i = 0; i < cry.userData.n; i++) { const n = b + i, g = Math.floor(n / 3), u = cs(n + 0.37), left = cs(g + 0.21) < 0.5; A.setXYZW(i, (g + 0.5) * step * 3 + (u - 0.5) * 8, (left ? 0.10 + 0.2 * cs(g + 0.71) : 0.62 + 0.22 * cs(g + 0.13)) + (cs(n + 0.55) - 0.5) * 0.03, 5 + 11 * cs(n + 0.9) ** 2, clamp01(cs(g + 0.5) + (u - 0.5) * 0.3)); B.setX(i, u - 0.5); }
    A.needsUpdate = B.needsUpdate = true; }


  await br();
  const hemi = new THREE.HemisphereLight(0xffffff, 0x336677, 1.5), sun = new THREE.DirectionalLight(0xffffff, 2.4); scene.add(hemi, sun, sun.target); scene.fog = new THREE.FogExp2(0xffffff, 0.002);
  await br();
  for (const o of [points, trailMesh, rain, beam]) o.layers.set(1); const nature = (setU(U), await createNature(W, U, T, moist, br)), ground = await createLand(W, U, T, br); let shR = 9;
  await br();
  let spot = null, flash = 0, nextFlash = 5, fill = 1; const tmp = new THREE.Vector3(), cc = {}, near = [], me = new THREE.Vector3(), PALN = ['uTop', 'uHor', 'uSunC', 'uDeep', 'uMid', 'uGlowC', 'uFoam'], cL = (c, v) => c.setRGB(v.x, v.y, v.z).convertSRGBToLinear();
  // кит падает боком: стена воды в обе стороны и пелена пены
  await br();
  const WHT = new THREE.Vector3(0.98, 0.90, 0.88);
  await br();
  const boom = (x, z, k) => { for (let i = 0; i < 150 * k; i++) { const a = Math.random() * 6.283, q = 4 + Math.random() * 9 * k; spray(x + Math.cos(a) * 5, 0.4, z + Math.sin(a) * 2.6, Math.cos(a) * q * 1.3, 4 + Math.random() * 12 * k, Math.sin(a) * q, 0.25 + Math.random() * 0.9, 1.6 + Math.random() * 0.9, WHT, 0.75, 9, 0.35); } for (let i = 0; i < 40 * k; i++) { const a = Math.random() * 6.283, q = 3 + Math.random() * 6 * k; splash.clump(x + Math.cos(a) * 5, 0.6, z + Math.sin(a) * 2.6, Math.cos(a) * q, 6 + Math.random() * 10 * k, Math.sin(a) * q, 0.7 + Math.random() * 1.3 * k, 1.6 + Math.random() * 0.6, WHT, 0.95, 9, 1.0); } for (let i = 0; i < 18 * k; i++) spray(x + (Math.random() - 0.5) * 16, 0.8, z + (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 5, 2.5 + Math.random() * 3, 3.2, mistC, 0.16, 0.8, 0.9); };
  await br();
  const api = {
    U, env, W, T, moist, FL: water.FL, nature, ripple, spray, splash, foamC, sun, hemi, pushTrail, clearTrail: () => { trail.length = 0; }, setPx: (h) => { pUni.uPx.value = h; }, onThunder: null, wh, whale, boats, light, pl: 0,
    setFill(k) { fill = k; }, setChop(v) { U.uChop.value = v; sea.chop = v; }, clearSpray() { life.fill(0); pp.fill(-9999); }, setFrame(a, ox, oz) { fr.set(a, ox, oz); frameTo(); },
    // повернуть и сдвинуть всё, что живёт в системе волны: старая точка (x0,z0) становится (x1,z1)
    turn(d, x0, z0, x1, z1) { const c = Math.cos(d), s = Math.sin(d); for (let i = 0; i < PN; i++) { if (life[i] <= 0) continue; const k = i * 3, x = pp[k] - x0, z = pp[k + 2] - z0, a = vel[k], b = vel[k + 2]; pp[k] = c * x - s * z + x1; pp[k + 2] = s * x + c * z + z1; vel[k] = c * a - s * b; vel[k + 2] = s * a + c * b; } trail.length = 0; const x = wh.x - x0, z = wh.z - z0; wh.x = c * x - s * z + x1; wh.z = s * x + c * z + z1; wh.a += d; wh.jump = null; camP.set(1e9, 0, 0); },
    setSpot(s) {
      spot = s; /* isle: свободное море живёт по часам и погоде острова */ env.frozen = !s.world && !s.isle; env.live = null; if (!s.world && !s.isle) { env.setTime(s.tod ?? (s.night ? 23 : 10)); env.set(s.sky || (s.storm ? 'storm' : 'clear'), true); }
      U.uBio.value = s.glow || 0; U.uVolc.value = s.volcano || 0; U.uLava.value = s.lava || 0; setCave(s); U.uFlash.value = 0; flash = 0; U.uH.value = s.H; fill = 1; this.setFrame(...(s.frame || [0, 0, -498])); if (!s.world) this.setChop(s.chop); this.clearSpray(); env.fresh(); this.apply(0);
    },
    apply(dt) { // сутки и погода → все цвета сцены
      env.step(dt); const s = spot, c = s.c, sky = s.world || s.isle; for (const n of PALN) U[n].value.copy(env.C[n]); if (s.isle) this.setChop(s.chop * (0.6 + 0.4 * env.cur.chop / WEATHER.swell.chop)); else if (!s.world) for (const [k, v] of [['uDeep', c.deep], ['uMid', c.mid], ['uGlowC', c.glow], ['uFoam', c.foam], ['uTop', c.top], ['uHor', c.hor], ['uSunC', c.sun]]) { const q = U[k].value.copy(raw(v)); if (env.live) { const a = env.live.C[k], b = env.C[k]; for (const n of ['x', 'y', 'z']) q[n] *= Math.max(this.plank && k !== 'uTop' && k !== 'uHor' ? 0.72 : 0.25, Math.min(1.7, (b[n] + 0.04) / (a[n] + 0.04))); } } else this.setChop(env.cur.chop * 0.85);
      if (s.isle) { const w = env.sunW, y = w.y, k = Math.sqrt(1 - y * y) / Math.hypot(s.sunDir[0], s.sunDir[2]); w.set(s.sunDir[0] * k, y, s.sunDir[2] * k); } /* высота солнца островная, сторона прежняя: впереди доски */
      if (!sky) { const L = env.live, dy = L ? env.sunW.y - L.y : 0; env.sunW.set(...s.sunDir).normalize(); if (L) { env.sunW.y = Math.max(0.035, env.sunW.y + dy * 0.8); env.sunW.normalize(); this.setChop(s.chop * (0.6 + 0.4 * env.cur.chop / L.chop)); } env.aim(); U.uNight.value = Math.max(0, Math.min(1, (s.night || 0) + (L ? env.night - L.night : 0))); U.uStorm.value = L ? Math.max((s.storm || 0) * (0.4 + 0.6 * env.cur.rain), env.cur.rain * 0.9) : s.storm || 0; U.uFog.value = s.fog * 0.75 * (L ? Math.min(3, Math.max(0.5, env.cur.fog / L.fog)) : 1); } else { U.uNight.value = env.night; U.uStorm.value = env.cur.rain * 0.9; U.uFog.value = env.cur.fog; } this.pl = sky ? env.night * (0.75 + 0.25 * (1 - env.cur.gray)) : this.plank || 0; if (!sky && this.plank) { U.uBio.value = Math.max(s.glow || 0, 0.2 * this.plank); U.uDeep.value.multiplyScalar(1.25); U.uMid.value.multiplyScalar(1.45); U.uGlowC.value.multiplyScalar(1.35); } else if (!s.world) U.uBio.value = s.glow || 0; U.uPl.value = this.pl;
      const w = env.sunW, d = U.uSunD.value.set(fr.c * w.x + fr.s * w.z, w.y, -fr.s * w.x + fr.c * w.z); void d; foamC.copy(U.uFoam.value).multiplyScalar(1 - 0.12 * U.uNight.value * (1 - U.uBio.value)); if (this.pl > 0.05) { foamC.x *= 1 - 0.2 * this.pl; foamC.y *= 1 + 0.08 * this.pl; foamC.z *= 1 + 0.2 * this.pl; } mistC.copy(foamC).lerp(U.uGlowC.value, 0.18);
      hemi.intensity = (sky ? env.amb : s.amb) * fill * 0.42; scene.environmentIntensity = 0.95 * fill; cL(hemi.color, U.uHor.value).lerp(WHITE, 0.45); cL(hemi.groundColor, U.uMid.value); cL(sun.color, U.uSunC.value); const lk = env.live && !sky ? Math.max(0.3, Math.min(1.6, env.light / env.live.light)) : 1; sun.intensity = sky ? env.light : s.light * lk; if (this.menu) { sun.color.lerp(WHITE, 0.55); hemi.color.lerp(WHITE, 0.35); sun.intensity = Math.max(sun.intensity, 1.5) * (1 - 0.25 * U.uNight.value); }
    },
    paint(R, t, cam) { if (W.visible) nature.lod(cam); env.paint(R, t); (this.ibl ||= createIBL(R, scene, U)).step(spot?.world || spot?.isle ? env.tod : 100 + (spot?.id || '').length, env.cur.gray, U.uUnder.value > 0.5, Math.atan2(fr.s, fr.c)); ripple.step(R, this.rdt || 0.016, wx(U.uRider.value.x, U.uRider.value.z), wz(U.uRider.value.x, U.uRider.value.z)); },
    update(dt, t, cam, rPos, primary, under) {
      this.rdt = dt; this.apply(dt); const uw = cam.position.y < seaY(cam.position.x, cam.position.z) - 0.02 && T.at(wx(cam.position.x, cam.position.z), wz(cam.position.x, cam.position.z)) < 0.3; under = under || uw; U.uT.value = sea.t; { const h9 = env.tod, dawn = ssj(4.6, 6, h9) * (1 - ssj(7.2, 9.6, h9)); U.uMist.value = under || spot.cave ? 0 : 0.0011 * (0.10 + dawn + 0.35 * env.night + 1.6 * (env.kind === 'fog' ? 1 : 0) + 0.5 * U.uStorm.value); } U.uX.value = Math.round(rPos.x * 2) / 2; U.uRider.value.copy(rPos); U.uUnder.value = under ? 1 : 0; const ds = Math.exp(Math.min(0, rPos.y) * 0.05); cL(scene.fog.color, under ? tmp.copy(U.uDeep.value).multiplyScalar(0.5).addScaledVector(U.uMid.value, 0.4 * ds) : U.uHor.value); scene.fog.density = under ? 0.030 : U.uFog.value * 0.8;
      me.set(wx(rPos.x, rPos.z), rPos.y, wz(rPos.x, rPos.z)); T.follow(wx(cam.position.x, cam.position.z), wz(cam.position.x, cam.position.z)); W.visible = !spot.cave && !spot.race; /* с трассы островов не видно, не рисуем */ if (W.visible) nature.update(dt, t, me, under, !!primary); stepCave(primary, rPos.x); const rainy = spot.world || env.live ? env.cur.rain > 0.25 : !!spot.storm; rain.visible = rainy && !under; beam.material.uniforms.uA.value = 0.9 * U.uNight.value + 0.4 * U.uStorm.value; beam.visible = !under && beam.material.uniforms.uA.value > 0.05;
      near.length = 0; for (const w of sea.waves) if (w.grow > 0 && w.amp > 0 && !(w.seg && (w.seg[1] < rPos.x - 260 || w.seg[0] > rPos.x + 1300))) near.push(w); const far = (w) => Math.abs(w.Z - rPos.z) + (w.seg ? Math.max(0, w.seg[0] - rPos.x) * 0.5 : 0); near.sort((a, b) => (b === primary) - (a === primary) || far(a) - far(b));
      const rest = sea.waves.filter((w) => w.grow === 0 && w.amp > 0); while (near.length < SLOTS && rest.length) near.push(rest.shift());
      heroes.forEach((h, i) => { const w = near[i], B = OU.uB.value[i]; if (!w) { h.m.visible = false; B.set(0, 0, 0, 0); return; } setHero(h, w); h.m.renderOrder = -6 + 0.1 * Math.round(Math.abs(w.Z - cam.position.z) / 10); B.set(w.Z, w.Eb, U.uX.value, 1); OU.uBb.value[i].set(w.A1, w.p1, w.A2, w.p2); OU.uBe.value[i].set(w.xp, w.Ef, w.seg ? w.seg[0] : -1e6, w.seg ? w.seg[1] : 1e6); for (let k = 0; k < 3; k++) { const q = w.shf && w.shf[k], u = OU.uBs.value[i * 3 + k]; q ? u.set(q[0], q[1], q[2]) : u.set(0, 0, 1); } });
      for (let i = 0; i < SLOTS; i++) { const w = rest[i], o = OU.uO.value[i]; if (!w) { o.set(0, 0, 0, 0); continue; } o.set(w.Z, 0.5 * w.H0 * w.amp, w.xp, w.L); OU.uOb.value[i].set(w.A1, w.p1, w.A2, w.p2); OU.uOs.value[i] = w.H0; }
      OU.uC.value.set(cam.position.x, cam.position.z); sky.position.copy(cam.position); sun.position.copy(rPos).addScaledVector(this.menu ? KEYL : U.uSunD.value, 40); sun.target.position.copy(rPos);
      { // на суше тень захватывает двор, на волне держится у доски
        const gy = T.at(me.x, me.z), yard = !spot.cave && gy > 0.6 && !primary && this.pl < 0.05, R = yard ? 24 : 9, c = sun.shadow.camera; if (R !== shR) { shR = R; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); sun.shadow.normalBias = yard ? 0.07 : 0.03; nature.shadows(yard); }
        const calmSun = U.uSunD.value.y > 0.03 ? (1 - 0.8 * U.uStorm.value) * (1 - 0.35 * U.uNight.value) * ssj(0.03, 0.14, U.uSunD.value.y) : 0, onW = !!primary && !under && U.uSsr.value > 0.5 && calmSun > 0.05; sun.shadow.autoUpdate = !!this.menu || yard || onW; /* тень доски и серфера на волне, слабой карте не нужна */ U.uShW.value = onW ? calmSun : 0; U.uSh.value = sun.shadow.map ? sun.shadow.map.depthTexture : null; U.uShM.value = sun.shadow.matrix; U.uShK.value = (!!this.menu || yard) && U.uSunD.value.y > 0.03 ? (1 - 0.72 * U.uStorm.value) * (1 - 0.25 * U.uNight.value) * ssj(0.03, 0.14, U.uSunD.value.y) : 0;
        if (W.visible) ground.update(wx(cam.position.x, cam.position.z), wz(cam.position.x, cam.position.z), me.x, me.z, !under && !spot.cave); } beam.rotation.y = t * 0.5;
      for (const b of boats) { const p = b.position, X = lx(p.x, p.z), Z = lz(p.x, p.z); p.y = amb(X, Z) - 0.25; b.rotation.z = (amb(X + 3, Z) - amb(X - 3, Z)) / 7 + Math.sin(t * 0.8 + b.userData.i) * 0.03; b.rotation.x = Math.sin(t * 0.65 + b.userData.i * 2) * 0.07; b.rotation.y = b.userData.i * 1.1; }
      // кит
      wh.t += dt; wh.next -= dt; wh.a += Math.sin(wh.t * 0.13) * 0.05 * dt; const dx = rPos.x - wh.x, dz = rPos.z - wh.z, dd = Math.hypot(dx, dz), want = Math.atan2(dz, dx) + (dd < 45 ? 1.2 : 0); let da = want - wh.a; da = Math.atan2(Math.sin(da), Math.cos(da)); wh.a += Math.max(-0.16, Math.min(0.16, da)) * dt; const ws = dd > 160 ? 11 : 4.2; wh.x += Math.cos(wh.a) * ws * dt; wh.z += Math.sin(wh.a) * ws * dt;
      U.uWh.value.set(wh.x, wh.z, wh.a, 1.0); U.uWhA.value = spot.world ? 0.55 + 0.4 * Math.sin(wh.t * 0.21) : 0; // кит остался только в открытом мире
      if (wh.next < 0 && !wh.jump && spot.world) { wh.jump = { t: 0, x: rPos.x + 60 + Math.random() * 130, z: rPos.z - 190 - Math.random() * 90, d: Math.random() < 0.5 ? 1 : -1 }; wh.next = 38 + Math.random() * 40; }
      whale.visible = false; if (under && spot.world) { /* в открытом мире кит живёт сам по себе */ } else if (false) { whale.visible = true; wh.u = (wh.u ?? -1) + dt * 5; TV.set(rPos.x - cam.position.x, 0, rPos.z - cam.position.z).normalize(); const sd = wh.u - 13; whale.position.set(rPos.x + TV.x * 21 - TV.z * sd, rPos.y - 3.5 + Math.sin(wh.t * 0.8) * 0.6, rPos.z + TV.z * 21 + TV.x * sd); whale.rotation.set(0.1, Math.atan2(-TV.x, -TV.z), Math.sin(wh.t * 0.8) * 0.06); } else wh.u = -1; if (under) { /* кит уже проплывает */ }
      else if (wh.jump) { const j = wh.jump; j.t += dt; const k = j.t / 3.4, y = -9 + 62 * k * (1 - k) * 1.15; whale.visible = true; whale.position.set(j.x + j.d * k * 20, y, j.z); whale.rotation.set(k * 1.6, j.d > 0 ? 0 : Math.PI, 1.15 - k * 2.1); if (y > -2 && !j.up) { j.up = true; boom(j.x + j.d * k * 20, j.z, 0.8); } if (k > 0.6 && y < 1.5 && !j.dn) { j.dn = true; boom(j.x + j.d * k * 20, j.z, 1.6); if (api.onWhale) api.onWhale(Math.hypot(j.x - rPos.x, j.z - rPos.z)); } if (y < 3 && y > -8) for (let i = 0; i < 4; i++) spray(whale.position.x + (Math.random() - 0.5) * 14, 0.5, j.z + (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 9, 5 + Math.random() * 12, (Math.random() - 0.5) * 9, 0.8 + Math.random() * 2, 1.9, null, 0.6); if (k > 1.05) wh.jump = null; }

      // козырёк, водяная пыль, обвал
      for (let s = 0; s < Math.min(2, near.length); s++) {
        const w = near[s], H = w.H0, S = H / 10; if (w.brk <= 0 || w.amp < 0.15 || under) continue; const k = s ? 0.4 : 1, n = Math.ceil(dt * 420 * k);
        for (let i = 0; i < n; i++) {
          const cx = Math.abs(rPos.x - w.curl) < 160 ? rPos.x : w.curl, x = cx - 26 * S + Math.random() * 120 * S; col(w, x, cc); if (cc.E < 0.3) continue;
          if (cc.h > 0.5 && cc.k < 0.6) { point(w, x, VL - 0.003, tmp); spray(tmp.x, tmp.y, tmp.z, 1.5, -1 - Math.random() * 2, w.c + 1 + Math.random() * 3 * S, 0.09 + Math.random() * 0.26, 1.2 + 0.3 * S, null, 0.7); if (Math.random() < 0.12) { point(w, x, VF + 0.01, tmp); spray(tmp.x, tmp.y + 1, w.Z + cc.b + 1.18 * cc.H, 3, 3 + Math.random() * 5 * S, w.c * 0.9 + Math.random() * 6, 1.6 * S + Math.random() * 2 * S, 1.6, null, 0.16, 3, 1.1); } }
          else if (cc.st > 0.4) { point(w, x, VL, tmp); spray(tmp.x, tmp.y, tmp.z, 1, 1.5 + Math.random() * 3 * S, w.c * 0.35 - Math.random() * 5, 0.10 + Math.random() * 0.28, 1.4, null, 0.55, 5); if (Math.random() < 0.08) spray(tmp.x, tmp.y + 0.5, tmp.z, 1, 2 * S, w.c * 0.2, 1 + Math.random() * 2 * S, 1.8, null, 0.10, 1, 1.3); }
          if (i % 3 === 0) { const X = w.curl - w.tl * (0.35 + Math.random() * 1.1) - Math.random() * 30 * S; col(w, X, cc); if (cc.E > 0.3) { const big = Math.random() < 0.3; spray(X, Math.random() * H * 0.4, w.Z + cc.b + H * (0.5 + Math.random()), 4 + Math.random() * 7, 3 + Math.random() * 10 * Math.sqrt(S), w.c * (0.7 + Math.random() * 0.5), big ? (2 + Math.random() * 3) * S : 0.3 + Math.random() * 0.9, big ? 2.2 : 1.5, big ? mistC : null, big ? 0.11 : 0.6, big ? 2.5 : 9, 0.8); } }
        }
      }
      if (rainy) { nextFlash -= dt; if (nextFlash < 0) { nextFlash = 5 + Math.random() * 10; flash = 1; if (this.onThunder) this.onThunder(); } flash = Math.max(0, flash - dt * 2.2); U.uFlash.value = under ? 0 : flash * (0.4 + 0.6 * Math.abs(Math.sin(t * 34))); } else U.uFlash.value = 0;
      if (spot.lava && primary && !under && Math.random() < dt * 40) spray(rPos.x + Math.random() * 90 - 10, 1, primary.Z + Math.random() * 60, 0, 9 + Math.random() * 9, primary.c, 0.25, 1.8, EMBER, 1, 9);
      { const X = lx(1040, -560), Z = lz(1040, -560); if (!under && Math.hypot(X - rPos.x, Z - rPos.z) < 2600 && Math.random() < dt * 4) spray(X + Math.random() * 40 - 20, 175, Z + Math.random() * 40 - 20, -5, 17, 0, 34 + Math.random() * 30, 11, SMOKE, 0.30, -0.5, 0.14); }
      if (spot.volcano && !under && Math.random() < dt * 26) spray(cam.position.x + Math.random() * 50 - 15, cam.position.y + Math.random() * 14 - 3, cam.position.z + Math.random() * 50 - 25, -3, -0.5, 1, 0.05 + Math.random() * 0.06, 2.6, EMBER, 0.9, 0, 0);
      if (under) { for (let i = 0; i < dt * 26; i++) spray(cam.position.x + Math.random() * 16 - 8, cam.position.y + Math.random() * 9 - 4.5, cam.position.z + Math.random() * 16 - 8, 0.1, 0.02, 0.1, 0.008 + Math.random() * 0.014, 5, this.pl > 0.3 ? PLNK : BUB, this.pl > 0.3 ? 0.95 : 0.30, 0, 0); }
      if (this.pl > 0.2 && !under && Math.random() < dt * 14) spray(rPos.x + Math.random() * 30 - 15, 0.2, rPos.z + Math.random() * 30 - 15, 0, 0.25 + Math.random() * 0.4, 0, 0.012 + Math.random() * 0.02, 4, PLNK, 0.8, 0, 0);
      if (dt > 0) { TV.copy(cam.position).sub(camP).divideScalar(dt); if (TV.length() < 90) camV.lerp(TV, 0.35); else camV.set(0, 0, 0); camP.copy(cam.position); } stepSpray(dt); stepTrail(dt); splash.update(dt);
    },
  };
  return api;
}
const TV = new THREE.Vector3(), EMBER = new THREE.Vector3(1, 0.5, 0.15), SMOKE = new THREE.Vector3(0.62, 0.58, 0.60), BUB = new THREE.Vector3(0.7, 0.95, 0.95), PLNK = new THREE.Vector3(0.25, 1.1, 1.5), WHITE = new THREE.Color(1, 1, 1); void WEATHER;
