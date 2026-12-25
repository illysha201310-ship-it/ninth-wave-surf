// Связка: три разные силы подряд вызывают змея своей стихии. Он ныряет и выпрыгивает из воды, прыгает с вала на вал за теми, кто впереди,
// а за собой оставляет дорожку: огонь, течение, заряд или поднятый вал. Впереди никого: остаётся рядом с хозяином и закрывает от одного удара. От змея уходят прыжком, а щит разворачивает его на хозяина. Правило одно для всех, только соперникам на связку даётся вдвое больше времени: силы они тратят реже.
import * as THREE from '../vendor/three.module.js';
import { frame, newFrame, seaY } from './wave.js';
import { vOf, fOf } from './ride.js';
import { CZ } from './arena.js';
import { EL } from './abilities.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), R0 = Math.random, R1 = () => R0() * 2 - 1;
const NP = 24, SEG = 1.75, NU = 110, NA = 16; export const WIN = 11, NEED = 3;
export const BEAST = { fire: { name: 'Огненный змей', i: 0, c: [1.7, 0.55, 0.12] }, water: { name: 'Водяной змей', i: 1, c: [0.25, 0.95, 1.4] }, bolt: { name: 'Грозовой змей', i: 2, c: [0.75, 0.6, 2] }, earth: { name: 'Каменный змей', i: 3, c: [1.3, 0.85, 0.3] } };
let GEO = null; const geo = () => { if (GEO) return GEO; const p = [], ix = []; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++) p.push(i / NU, j / NA, 0); for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } GEO = new THREE.BufferGeometry(); GEO.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); GEO.setIndex(ix); return GEO; };
const VERT = /* glsl */`uniform vec3 uP[${NP}];uniform float uT,uR,uE;varying vec3 vW,vN;varying vec2 vA;varying float vC;
vec3 at(float u){float f=clamp(u,0.,1.)*${(NP - 1).toFixed(1)};int i=int(min(floor(f),${(NP - 2).toFixed(1)}));float t=f-float(i);vec3 a=uP[max(i-1,0)],b=uP[i],c=uP[i+1],d=uP[min(i+2,${NP - 1})];return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
float rad(float u,float a){
  float r=mix(.42,1.28,smoothstep(0.,.058,u))-.55*smoothstep(.062,.118,u)+.34*smoothstep(.14,.36,u); r*=1.-pow(smoothstep(.36,1.,u),1.5);
  float top=cos(a); // 1 сверху, -1 снизу
  r*=1.-.22*smoothstep(.09,.0,u)*top; // морда опущена, лоб выше
  float saw=1.-fract(u*24.); r+=(.30+.75*saw)*smoothstep(.93,1.,top)*smoothstep(.09,.15,u)*(1.-smoothstep(.55,.95,u));
  float hn=exp(-pow((abs(a)-.72)*5.,2.)); r+=1.7*hn*exp(-pow((u-.098)*62.,2.)); // рога
  r+=1.9*exp(-pow((abs(a)-1.72)*4.5,2.))*exp(-pow((u-.235)*36.,2.)); // плавники
  r+=1.3*exp(-pow((abs(a)-1.57)*4.,2.))*smoothstep(.90,.965,u)*(1.-smoothstep(.985,1.,u)); r*=sqrt(smoothstep(-.001,.016,u)); return r*uR;}
vec3 pos(float u,float a){vec3 p=at(u),t=normalize(at(u-.006)-at(u+.006)),s=normalize(cross(t,vec3(0.,1.,0.))+vec3(0.,0.,1e-4)),n=cross(s,t);float r=rad(u,a);return p+(n*cos(a)*(u<.08?.82:1.)+s*sin(a))*r;}
void main(){float u=position.x,a=(position.y*2.-1.)*3.14159265;vec3 p=pos(u,a),du=pos(u+.004,a)-pos(u-.004,a),da=pos(u,a+.06)-pos(u,a-.06);vN=normalize(cross(da,du)+vec3(1e-5));vC=(rad(u,a)/uR);vW=p;vA=vec2(u,a);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FRAG = /* glsl */`uniform sampler2D uN;uniform float uT,uE,uK;uniform vec3 uSunD,uC;varying vec3 vW,vN;varying vec2 vA;varying float vC;
void main(){vec3 N=normalize(vN),E=normalize(cameraPosition-vW);if(dot(N,E)<0.)N=-N;float f=1.-max(dot(N,E),0.),df=max(dot(N,uSunD),0.);vec2 q=vec2(vA.x*13.,vA.y*.32);
  float a=texture2D(uN,q*vec2(.35,.5)+vec2(uT*.35,0.)).g,b=texture2D(uN,q*vec2(1.1,1.2)-vec2(-uT*.9,uT*.1)).g,sc=texture2D(uN,q*vec2(.9,1.6)).r; vec3 c;float al=1.;
  if(uE<.5){float h=a*.62+b*.55+f*.18+smoothstep(1.1,1.9,vC)*.35;c=mix(vec3(.22,.03,.02),mix(vec3(1.5,.32,.04),vec3(2.7,1.75,.6),smoothstep(.72,1.05,h)),smoothstep(.36,.66,h));}
  else if(uE<1.5){float w=a*.6+b*.5;c=mix(uC*.34,vec3(.55,1.05,1.15),smoothstep(.45,.95,w)*.75)*(.65+.5*df)+uC*pow(f,2.2)*1.1+vec3(1.)*smoothstep(1.05,1.8,vC)*(.35+.4*b);c+=pow(max(dot(N,normalize(uSunD+E)),0.),50.)*.9;al=.93;}
  else if(uE<2.5){float t=floor(uT*18.);float l=abs(texture2D(uN,q*vec2(.5,.7)+fract(t*vec2(.37,.71))).r-.5),m=abs(texture2D(uN,q*vec2(1.6,1.9)-fract(t*vec2(.53,.19))).r-.5);c=vec3(.07,.05,.22)+vec3(.30,.22,.95)*pow(f,1.6)*1.6+vec3(1.1,1.05,2.6)*(exp(-l*60.)*1.3+exp(-m*55.)*.7)+vec3(.6,.6,1.8)*smoothstep(1.1,1.9,vC);}
  else{float cr=abs(sc-.5)*2.;vec3 st=mix(vec3(.20,.16,.13),vec3(.52,.43,.33),b)*(.45+.8*df+.25*f);c=st+vec3(1.9,.85,.18)*exp(-cr*22.)*(.7+.5*sin(uT*5.-vA.x*30.));}
  float ey=exp(-pow((vA.x-.060)*150.,2.)-pow((abs(vA.y)-.98)*7.,2.));c=mix(c,uE>.5&&uE<1.5?vec3(2.2,2.2,1.5):vec3(2.8,2.5,1.3),clamp(ey*1.6,0.,1.));
  c=mix(c,vec3(.03),smoothstep(.8,1.,exp(-pow((abs(vA.y)-1.95)*6.,2.))*(1.-smoothstep(.028,.052,vA.x)))*.7); // пасть
  gl_FragColor=vec4(pow(max(c,0.),vec3(1.6)),al*uK*smoothstep(3.5,11.,length(cameraPosition-vW)));}`;
const A = V3(), B = V3(), Fr = newFrame();
export class Beasts {
  constructor(g, race) { this.g = g; this.race = race; this.S = []; this.L = []; race.bus.on('cast', (e) => this.link(e)); race.bus.on('begin', () => { this.told = false; }); }
  pool() { while (this.S.length < 3) { const U = this.g.scn.U, u = { uP: { value: Array.from({ length: NP }, () => V3()) }, uT: U.uT, uN: U.uN, uSunD: U.uSunD, uR: { value: 1.2 }, uE: { value: 0 }, uK: { value: 1 }, uC: { value: V3() } }, m = new THREE.Mesh(geo(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true })); m.frustumCulled = false; m.layers.set(1); m.visible = false; m.renderOrder = 2; this.g.scene.add(m); this.S.push({ m, u, on: false }); } return this.S; }
  meshes() { return this.pool().map((s) => s.m); }
  reset() { for (const s of this.S) { s.on = false; s.m.visible = false; } this.L = []; for (const q of this.race.all || []) q.lk = null; }
  // какие силы уже в связке: [номера], секунд осталось
  chain(q) { const k = q.lk; return k && this.race.t - k.t < WIN * (q.me ? 1 : 2) ? k.s : null; }
  link(e) {
    const q = e.who, R = this.race; if (!q || !q.pow || R.kind === 'lesson' || R.over) return; const i = q.pow.kit.indexOf(e.id); if (i < 0) return; if (this.L.some((b) => b.who === q)) return; let k = this.chain(q) ? q.lk : (q.lk = { s: [], t: 0 }); if (!k.s.includes(i)) k.s.push(i); k.t = R.t;
    if (q.me && k.s.length === NEED - 1 && !this.told) { this.told = true; this.g.ui.toast('Связка! Ещё одна другая сила вызовет змея'); } if (k.s.length >= NEED) { q.lk = null; this.call(q, 0.55); }
  }
  call(q, wait = 0) {
    const g = this.g, R = this.race, s = this.pool().find((k) => !k.on); if (!s || !q.pos) return null; const el = q.pow ? q.pow.el : q.el, D = BEAST[el]; if (!D) return null; s.on = true; const b = { s, who: q, el, D, t: -wait, T: 7, w: q.w || g.w, v: q.r.v, p: V3(), H: [], hit: new Set([q]), n: 0, dist: 0, hop: null, vx: 30, out: 0 }; this.L.push(b); s.u.uE.value = D.i; s.u.uC.value.set(...D.c); s.u.uK.value = 1; s.u.uR.value = 1.5;
    if (q.me) { g.ui.announce(D.name.toUpperCase(), 'flow'); g.trick('Связка: ' + D.name, 500, { note: 'стихия' }); } else g.ui.foeCast(q, D.name, EL[el].col); R.emit('beast', { who: q, el }); return b;
  }
  begin(b) { const q = b.who, R = this.race, g = this.g; b.w = q.w || g.w || R.waves[0]; b.v = clamp(q.r.v || 0.5, vOf(0.25), vOf(0.8)); const sd = b.v < vOf(0.5) ? -1 : 1; b.p.set(q.pos.x + 15, q.pos.y - 9, q.pos.z - R.zc + 5 * sd); b.H = [b.p.clone()]; for (let i = 1; i < 40; i++) b.H.push(V3(b.p.x - i * 0.35, b.p.y - i * 0.94, b.p.z)); /* встаёт из воды впереди, а не в камеру */ b.vx = (q.vx ?? 25) + 16; b.live = true; A.set(b.p.x, q.pos.y, b.p.z + R.zc); R.epic.impact(A, b.el, 0.8); g.audio.at(q.pos, () => { g.audio.noise(60, 420, 1.6, 1, 'lowpass'); g.audio.tone(70, 1.3, 0.5, 'sawtooth', 0, 160); }); if (q.me) { g.shake = Math.max(g.shake, 0.7); g.kick = 1; } this.aim(b); }
  aim(b) { const R = this.race, x = b.p.x; let t = null; for (const q of R.all) if (!b.hit.has(q) && !q.out && !q.done && q.w && q.x > x - 3 && q.x < x + 210 && (!t || q.x < t.x)) t = q; b.tg = t; if (!t && !b.guard && b.n === 0 && !b.who.out) { b.guard = true; b.T = b.t + 9; if (b.who.me) this.g.ui.toast('Впереди никого. Змей закроет от одного удара'); } if (t && t.me) this.g.ui.toast(`${b.D.name} идёт за тобой. Прыгай или щит`); }
  step(dt) {
    const R = this.race, g = this.g; for (const b of this.L) { b.t += dt; if (b.t < 0) continue; if (!b.live) this.begin(b); this.move(b, dt); this.trail(b, dt); if (!b.out) this.bite(b); this.draw(b); } this.L = this.L.filter((b) => { if (b.out && b.t > b.out) { b.s.on = false; b.s.m.visible = false; return false; } return true; }); void g; void R;
  }
  move(b, dt) {
    const R = this.race, p = b.p, t = b.tg && !b.tg.out && !b.tg.done ? b.tg : null; if (!t && !b.guard && !b.out && b.t > 1.2 && b.t < b.T - 1.6) b.T = b.t + 1.6;
    if (!b.out && b.t > b.T) { b.out = b.t + 1.3; } const o = b.who, gd = b.guard && !b.out, w = t && t.w ? t.w : gd && o.w ? o.w : b.w, v = t ? clamp(t.r.v ?? b.v, vOf(0.08), vOf(0.93)) : gd ? clamp((o.r.v || 0.5) + 0.13 * Math.sin(b.t * 1.5), vOf(0.1), vOf(0.92)) : b.v, dx = t ? t.x - p.x : 40, V = gd ? clamp((o.vx ?? 26) + clamp((o.x + 24 - p.x) * 1.6, -14, 22), 10, 78) : clamp((t ? t.vx ?? 26 : o.vx ?? 26) + clamp(dx * 1.1, 8, 28), 24, 74); if (w !== b.w) { b.w = w; b.hop = null; } b.v = v; b.vx = damp(b.vx, V, 4, dt); p.x += b.vx * dt; frame(w, p.x, v, Fr); const z1 = Fr.P.z - R.zc, dz = z1 - p.z; if (Math.abs(dz) > 14 && !b.hop) b.hop = { d: Math.abs(dz), k: 0 };
    const sp = 30 + Math.abs(dz) * 1.2, mz = clamp(dz, -sp * dt, sp * dt); p.z += mz; b.dist += Math.hypot(b.vx * dt, mz); let up = 1.9 + 3.3 * Math.sin(b.dist * 0.15); if (b.hop) { const k = clamp(1 - Math.abs(dz) / b.hop.d, 0, 1); up = Math.max(up * (1 - Math.sin(k * Math.PI)), 0) + Math.min(13, 3 + b.hop.d * 0.13) * Math.sin(k * Math.PI); if (Math.abs(dz) < 3) b.hop = null; } if (b.out) up = -9 * (1 - (b.out - b.t) / 1.3);
    let y = seaY(p.x, p.z + R.zc); if (!isFinite(y) || y < -50) y = Fr.P.y; b.sy = b.sy == null ? y : damp(b.sy, y, 14, dt); if (b.t < 0.7) up = Math.max(up, 4.5); const y1 = b.sy + up; const wet = p.y < b.sy; p.y = damp(p.y, y1, 10, dt); b.up = p.y - b.sy;
    if (wet !== p.y < b.sy) { A.set(p.x, b.sy, p.z + R.zc); this.splash(A, b); } b.H.unshift(p.clone()); let L = 0, i = 1; for (; i < b.H.length && L < NP * SEG + 3; i++) L += b.H[i].distanceTo(b.H[i - 1]); b.H.length = i;
  }
  splash(P, b) { const g = this.g, n = P.distanceTo(g.cam.position) < 130 ? 46 : 14; for (let i = 0; i < n; i++) { const a = R0() * 6.28, k = 2 + R0() * 6; g.scn.spray(P.x + Math.cos(a), P.y, P.z + Math.sin(a), b.vx * 0.5 + Math.cos(a) * k, 5 + R0() * 9, CZ + Math.sin(a) * k, 0.2 + R0() * 0.5, 1.1, null, 0.85, 11, 0.4); } this.race.epic.glow.add(P, b.D.c, { k: 0.7, T: 0.8, ring: 17, s: 0.7 }); g.audio.at(P, () => g.audio.splash(0.6)); }
  trail(b, dt) {
    const R = this.race, g = this.g, p = b.p, z = p.z + R.zc, w = b.w; A.set(p.x, p.y, z); R.epic.glow.live(A.clone(), b.D.c, 1.25); if (b.hop || b.out) return; const x = p.x - 12, v = b.v, ix = b.who.ix; R.field.paint(w, x, v, 8, 0.1, 'U', 2.6 * dt, ix); if (b.el === 'fire') R.field.paint(w, x, v, 6, 0.08, 'T', 3.4 * dt, ix); else if (b.el === 'bolt') R.field.paint(w, x, v, 7, 0.09, 'Q', 3.2 * dt, ix); else if (b.el === 'earth' && !b.sh) { b.sh = R.shape.add(w, p.x, 34, 0.3, b.T - b.t + 0.8, 0.5); b.sh.w0 = w; b.sh.at = () => (b.w === b.sh.w0 && !b.out ? b.p.x - 8 : b.sh.x); }
    if (p.distanceTo(B.copy(g.cam.position).setZ(g.cam.position.z - R.zc)) < 150) for (let i = 0; i < dt * 90; i++) { const h = b.H[R0() * Math.min(b.H.length, 26) | 0]; g.scn.spray(h.x + R1(), h.y + R1(), h.z + R.zc + R1(), b.vx * 0.4, 1 + R0() * 3, CZ + R1() * 2, 0.08 + R0() * 0.14, 0.6, A.set(b.D.c[0], b.D.c[1], b.D.c[2]).clone(), 1, b.el === 'fire' ? -2 : 6, 0); }
    if (b.el === 'bolt' && R0() < dt * 14) { const h = b.H[R0() * Math.min(b.H.length, 24) | 0], P = V3(h.x, h.y, h.z + R.zc), a = R0() * 6.28; R.epic.arc(P, R.epic.ground(V3(P.x + Math.cos(a) * 8, P.y, P.z + Math.sin(a) * 6)), 'bolt', 0.2, 1, 1); }
  }
  // змей рядом принимает удар на себя
  save(q) { const b = this.L.find((k) => k.who === q && k.guard && k.live && !k.out); if (!b) return false; b.T = b.t; b.guard = false; const P = A.set(b.p.x, b.p.y, b.p.z + this.race.zc); this.race.epic.impact(P, b.el, 1); if (q.me) { this.g.trick('Змей закрыл собой', 400, { note: 'связка' }); this.g.kick = 0.6; } return true; }
  bite(b) {
    if (b.guard) { if ((b.sc = (b.sc || 0) + 1) % 30 === 0) { const q = this.race.all.find((k) => !b.hit.has(k) && !k.out && !k.done && k.w && k.x > b.p.x + 4 && k.x < b.p.x + 150); if (q) { b.guard = false; b.tg = q; } } return; }
    const R = this.race, g = this.g, q = b.tg, p = b.p; if (b.t < 0.35) return; if (!q || q.out || q.done) { b.hit.add(q); this.aim(b); return; } A.set(p.x, p.y, p.z + R.zc); const d = Math.hypot(A.x - q.pos.x, (A.z - q.pos.z) * 0.8, (A.y - q.pos.y) * 0.5), sky = q.me ? g.r.state === 'air' : !!q.air;
    if (d < 4.6 && !sky) { b.hit.add(q); if (q.sh) { const o = b.who; R.chg.guard(q, o); b.who = q; b.hit = new Set([q]); b.T = b.t + 4.5; b.tg = null; if (o && !o.out && !o.done) { b.tg = o; b.p.x = Math.min(b.p.x, o.x + 2); } if (q.me) { g.trick('Змей разворачивается', 700, { note: 'щит' }); g.kick = 1; } else if (o.me) g.ui.toast('Щит! Змей идёт обратно к тебе'); return; }
      const ok = R.rx.hit(q, 0.3, 1.2, b.who.ix, { spin: true }); if (ok) { b.n++; R.epic.impact(q.pos, b.el, 1.2); if (b.el === 'water' || b.el === 'earth') R.el.lift(q, 11, b.who.ix, true); if (b.who.me) g.trick(b.n > 1 ? `${b.D.name} достал ещё одного` : `${b.D.name} достал`, 350 + 250 * b.n, { note: 'связка' }); } b.T = Math.min(b.T + 1.2, 11); this.aim(b); }
    else if (p.x > q.pos.x + 7) { b.hit.add(q); if (q.me && sky) { g.trick('Змей прошёл под доской', 450, { note: 'уворот' }); g.addFlow(0.1); } this.aim(b); }
  }
  draw(b) {
    const R = this.race, P = b.s.u.uP.value, H = b.H, zc = R.zc; let i = 1, L = 0, l0 = 0; P[0].set(H[0].x, H[0].y, H[0].z + zc); for (let n = 1; n < NP; n++) { const D = n * SEG; while (i < H.length && L < D) { l0 = L; L += H[i].distanceTo(H[i - 1]); i++; } const a = H[Math.max(0, i - 2)], c = H[Math.min(H.length - 1, i - 1)], k = L > l0 ? clamp((D - l0) / (L - l0), 0, 1) : 1; P[n].set(a.x + (c.x - a.x) * k, a.y + (c.y - a.y) * k, a.z + (c.z - a.z) * k + zc); } b.s.u.uK.value = b.out ? clamp((b.out - b.t) * 2, 0, 1) : clamp(b.t * 5, 0, 1); b.s.m.visible = true;
  }
}
void fOf;
