// Живая вода в воздухе: жгуты, ленты и капли одним материалом. Сквозь воду видна сцена (преломление по снимку uSc), толща красит, край блестит.
// Всё живёт в мировой группе W. Кадр собирается заново: begin → tube/drop → end. Пустой кадр ничего не стоит.
import * as THREE from '../vendor/three.module.js';
import { GLSL_SS, GLSL_SKY, lin } from './env.js';

export const NP = 32; const M = 10, MAX = 46, ND = 420, TAU = Math.PI * 2;
const V = () => new THREE.Vector3(), T = V(), S = V(), B = V(), UP = new THREE.Vector3(0, 1, 0), O = new THREE.Object3D(), Q = new THREE.Quaternion();
const VERT = `attribute vec4 aK;varying vec3 vP,vNn,vO;varying vec4 vK;void main(){vK=aK;vec4 w=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
w=instanceMatrix*w;n=mat3(instanceMatrix)*n;vK=vec4(instanceMatrix[3].x*.3,length(instanceMatrix[1].xyz),1.,0.);
#endif
vO=w.xyz;w=modelMatrix*w;vP=w.xyz;vNn=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG = `varying vec3 vP,vNn,vO;varying vec4 vK;uniform sampler2D uN,uSc;uniform highp sampler2D uSd;uniform vec2 uRes,uNF;uniform float uT,uPl,uBio,uSalt;uniform vec3 uGlowC,uFoam;${GLSL_SS}${GLSL_SKY}
float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){ vec3 E=cameraPosition-vP;float dist=length(E);E/=dist;vec3 N=normalize(vNn);if(dot(N,E)<0.)N=-N;
  // рябь бежит вдоль струи: две скорости, поэтому рисунок не повторяется
  vec2 a=vec2(vK.x*.41-uT*.75,vO.y*.31+vO.x*.17),b=vec2(vK.x*.93-uT*1.5+a.y*.7,(vO.z*.8+vO.y)*.61+vK.x*.23); vec4 n1=texture2D(uN,a),n2=texture2D(uN,b); vec3 w9=vec3(n1.b-.5,n1.a-.5,n2.b-.5)+.6*vec3(n2.a-.5,n2.b-.5,n1.a-.5);
  N=normalize(N+w9*.62); float f=1.-max(dot(N,E),0.),fr=.03+.97*pow(f,4.5),th=vK.y;
  vec2 uv=gl_FragCoord.xy*uRes,off=(viewMatrix*vec4(N,0.)).xy*(.030+.10*min(th,.6))/(1.+dist*.06),u2=clamp(uv-off,.002,.998); if(lz(texture2D(uSd,u2).r)<lz(gl_FragCoord.z)-.05)u2=uv;
  vec3 bg=pow(max(min(texture2D(uSc,u2).rgb,vec3(3.)),0.),vec3(1./2.2)); float d=min(th*2.*(1.-f*.7),1.6);
  float lit=(1.-uNight*.62)*(1.-uStorm*.4); vec3 body=mix(mix(uMid,uGlowC,.28),mix(uDeep,uMid,.45),uSalt)*(.55+.45*lit),c=bg*exp(-d*mix(vec3(1.15,.34,.26),vec3(1.5,.55,.34),uSalt)); c=mix(c,body,1.-exp(-d*.85-.03));
  float bk=pow(max(dot(-E,uSunD),0.),4.); c+=body*bk*.55*(1.-uStorm*.7);                       // солнце просвечивает
  vec3 R=reflect(-E,N); c=mix(c,sky(vec3(R.x,abs(R.y),R.z)),clamp(fr*.85+.03,0.,1.));
  c+=uSunC*(pow(max(dot(R,uSunD),0.),220.)*1.9+pow(max(dot(R,uSunD),0.),26.)*.12)*(1.-uStorm*.8)*mix(1.,.5,uNight);
  float net=ss(.60,.78,n2.g*.62+n1.g*.45+vK.w*.42+f*.10)*ss(.02,.6,vK.w+.12); net=mix(net,vK.w*.55,ss(4.,15.,dist)); c=mix(c,uFoam*(.62+.38*lit),clamp(net,0.,1.)*.86);
  c+=uPl*vec3(.15,.8,1.)*pow(n2.g,6.)*1.6; float al=clamp(vK.z,0.,1.)*ss(.0,.35,dist-.35); al*=mix(1.,.86,ss(.8,.2,f)); if(al<.01)discard;
  gl_FragColor=${lin('haze(c,E,dist)', 'al')}; }`;

export class Aqua {
  constructor(W, U) {
    const n = MAX * NP * M; this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); this.k = new Float32Array(n * 4); const ix = [];
    for (let t = 0; t < MAX; t++) for (let i = 0; i < NP - 1; i++) for (let j = 0; j < M; j++) { const o = (t * NP + i) * M, a = o + j, b = o + (j + 1) % M; ix.push(a, b, a + M, b, b + M, a + M); }
    const g = this.g = new THREE.BufferGeometry(), dy = (a, s) => new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', dy(this.p, 3)); g.setAttribute('normal', dy(this.n, 3)); g.setAttribute('aK', dy(this.k, 4)); g.setIndex(ix); g.setDrawRange(0, 0);
    this.salt = { value: 0 }; const u = { ...U, uSalt: this.salt }, mat = () => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true });
    this.m = new THREE.Mesh(g, mat()); const dg = new THREE.IcosahedronGeometry(1, 1); dg.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(dg.attributes.position.count * 4), 4)); this.dm = new THREE.InstancedMesh(dg, mat(), ND); this.dm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.dm.count = 0;
    for (const m of [this.m, this.dm]) { m.frustumCulled = false; m.layers.set(1); m.renderOrder = 7; W.add(m); } this.c = 0; this.dc = 0;
  }
  begin() { this.c = 0; this.dc = 0; }
  // P: точки (мир), R: толщина в каждой, o: {a прозрачность, foam, flat [ширина, толщина], ax: нормаль ленты, close}
  tube(P, R, o = {}) {
    if (this.c >= MAX) return; const b = this.c++ * NP * M, fl = o.flat, al = o.a ?? 1, foam = o.foam || 0, { p, n, k } = this; let run = o.s || 0; S.set(1, 0.03, 0.02);
    for (let i = 0; i < NP; i++) {
      const i0 = i ? i - 1 : o.close ? NP - 2 : 0, i1 = i < NP - 1 ? i + 1 : o.close ? 1 : i; T.set(P[i1 * 3] - P[i0 * 3], P[i1 * 3 + 1] - P[i0 * 3 + 1], P[i1 * 3 + 2] - P[i0 * 3 + 2]); const L = T.length(); if (L > 1e-5) T.divideScalar(L); else T.copy(UP); run += L * 0.5;
      if (o.ax) S.crossVectors(o.ax.isVector3 ? o.ax : S.fromArray(o.ax, i * 3), T); else S.addScaledVector(T, -S.dot(T)); if (S.lengthSq() < 1e-6) S.set(0.02, 0.03, 1).addScaledVector(T, -T.z); S.normalize(); B.crossVectors(T, S); const r = Math.max(R[i], 0.0005), ra = fl ? r * fl[0] : r, rb = fl ? r * fl[1] : r, q = Array.isArray(foam) ? foam[i] : foam;
      for (let j = 0; j < M; j++) { const a = j / M * TAU, c = Math.cos(a), s = Math.sin(a), v = b + i * M + j, v3 = v * 3, v4 = v * 4, w = fl ? 1 : 1 + 0.10 * Math.sin(a * 2 + run * 5 - (o.t || 0) * 9); p[v3] = P[i * 3] + (S.x * c * ra + B.x * s * rb) * w; p[v3 + 1] = P[i * 3 + 1] + (S.y * c * ra + B.y * s * rb) * w; p[v3 + 2] = P[i * 3 + 2] + (S.z * c * ra + B.z * s * rb) * w; const nx = c / ra, ny = s / rb, nl = Math.hypot(nx, ny); n[v3] = (S.x * nx + B.x * ny) / nl; n[v3 + 1] = (S.y * nx + B.y * ny) / nl; n[v3 + 2] = (S.z * nx + B.z * ny) / nl; k[v4] = run; k[v4 + 1] = Math.min(ra, rb * 2.5); k[v4 + 2] = al; k[v4 + 3] = q; }
    }
  }
  drop(x, y, z, r, vx = 0, vy = 0, vz = 0) { if (this.dc >= ND) return; T.set(vx, vy, vz); const v = T.length(), st = 1 + Math.min(1.1, v * 0.06); O.position.set(x, y, z); if (v > 0.2) Q.setFromUnitVectors(UP, T.divideScalar(v)); else Q.identity(); O.quaternion.copy(Q); O.scale.set(r / Math.sqrt(st), r * st, r / Math.sqrt(st)); O.updateMatrix(); this.dm.setMatrixAt(this.dc++, O.matrix); }
  end() {
    this.m.visible = this.c > 0; this.g.setDrawRange(0, this.c * (NP - 1) * M * 6); if (this.c) for (const [q, s] of [['position', 3], ['normal', 3], ['aK', 4]]) { const a = this.g.attributes[q]; a.clearUpdateRanges(); a.addUpdateRange(0, this.c * NP * M * s); a.needsUpdate = true; }
    this.dm.count = this.dc; this.dm.visible = this.dc > 0; if (this.dc) { const a = this.dm.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, this.dc * 16); a.needsUpdate = true; }
  }
}
