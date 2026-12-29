// Архипелаг: одна функция высоты для ног, дна и картинки. Мир 3072×3072 м, шаг карты 2 м.
import { carve, POOLS, GLSL_MO, GLSL_WILT } from './moist.js';
import { LIB } from './assets.js';
import { keep } from './keep.js';
import * as THREE from '../vendor/three.module.js';
import { GLSL_SS, GLSL_SKY, GLSL_CAUS, GLSL_SHD, lin } from './env.js';
import { MAP, GLSL_HM } from './wave.js';

export const SIZE = MAP, N = 1536, STEP = SIZE / N; const HALF = SIZE / 2;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// Острова: имя, центр, радиус, вид. Пирамид нет: силуэты держат столбы с зелёными шапками, вулкан, кольцо и коса
export const ISLES = [
  { id: 'dawn', name: 'Рассветная', x: 0, z: 0, r: 235, kind: 'home', say: 'Деревня серферов. Здесь всё начинается' },
  { id: 'sleeper', name: 'Спящий', x: 1040, z: -560, r: 290, kind: 'volcano', say: 'Гора дышит. Волны у её подножия тёплые' },
  { id: 'ring', name: 'Кольцо', x: -980, z: -430, r: 215, kind: 'atoll', say: 'Внутри кольца тихо, как в чашке' },
  { id: 'spit', name: 'Белая коса', x: 760, z: 760, r: 120, kind: 'spit', say: 'Полоска песка, которой в прилив почти нет' },
  { id: 'fangs', name: 'Клыки', x: -560, z: 900, r: 150, kind: 'fangs', say: 'Между столбами ветер поёт на разные голоса' },
  { id: 'grot', name: 'Немая скала', x: 180, z: -1130, r: 130, kind: 'rock', say: 'Внутри скалы шумит волна, которой снаружи не видно' },
];
// каменные столбы: x, z, радиус, высота
const TOW = [[-300, -330, 38, 78], [-345, -262, 24, 46], [-262, -418, 20, 34], [330, -392, 46, 112], [402, -330, 27, 60], [265, -470, 18, 30], [-70, 92, 62, 118], [58, 118, 50, 88], [-150, 40, 36, 58], [8, 170, 40, 70], [140, 60, 30, 44],
  [-600, 860, 44, 96], [-520, 930, 36, 124], [-650, 960, 30, 66], [-480, 830, 22, 48], [-560, 1010, 26, 80], [-440, 950, 18, 38], [180, -1130, 92, 64], [236, -1090, 46, 92], [110, -1170, 40, 50], [620, -150, 24, 52], [668, -118, 15, 28], [-820, 260, 30, 72], [-775, 300, 17, 33], [470, 1020, 26, 58], [-1240, 520, 34, 84], [1240, 260, 32, 76], [1200, 316, 18, 36]];
// тропы деревни: от полотенца к костру, хижинам, пирсу и Камню. Одни и те же для картинки, травы и мелочи
const PATHS = [[0, -231, 0, -210], [-2, -205, -12, -190], [-12, -190, -14, -175], [-12, -190, -24, -193], [-26, -193, -42, -182], [2, -205, 13, -188], [13, -188, 16, -171], [13, -188, 25, -190], [27, -190, 44, -178], [0, -204, 0, -180], [0, -180, 0, -157], [24, -238, 14, -221], [14, -221, 3, -209]];
const SPOTS = [[0, -207, 2.6], [-26, -196, 1.9], [-44, -180, 1.9], [27, -192, 1.9], [46, -176, 1.9], [-14, -172, 1.9], [16, -168, 1.9], [0, -150, 3.4]];
export const pathAt = (x, z) => { let d = 99; for (const [a, b, c, e] of PATHS) { const u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } for (const [a, b, r] of SPOTS) d = Math.min(d, Math.hypot(x - a, z - b) - r); return d; };
const f1 = (v) => v.toFixed(1); export const GLSL_PATH = `float psg(vec2 p,vec4 s){vec2 a=p-s.xy,b=s.zw-s.xy;return length(a-b*clamp(dot(a,b)/dot(b,b),0.,1.));}float pth(vec2 w){if(abs(w.x)>58.||abs(w.y+194.)>52.)return 99.;float d=99.;${PATHS.map((p) => `d=min(d,psg(w,vec4(${p.map(f1).join()})));`).join('')}${SPOTS.map(([a, b, r]) => `d=min(d,length(w-vec2(${f1(a)},${f1(b)}))-${f1(r)});`).join('')}return d;}float hut(vec2 w){float d=99.;${SPOTS.slice(1, 7).map(([a, b]) => `d=min(d,length(w-vec2(${f1(a)},${f1(b)})));`).join('')}return smoothstep(3.6,1.2,d);}`;
// ворота островов (дорога валов, road.js): берег, где стоит поющий камень. Площадку вокруг держим чистой
export const GATE = { dawn: [-44, -247], sleeper: [698, -530], ring: [-758, -370], spit: [675, 689], fangs: [-537, 774], grot: [145, -999] };
export const gateAt = (x, z) => { let d = 1e9; for (const [k, [a, b]] of Object.entries(GATE)) { const I = ISLES.find((q) => q.id === k), l = k === 'dawn' ? [0, 1] : [I.x - a, I.z - b], n = Math.hypot(l[0], l[1]); d = Math.min(d, Math.hypot(x - a - l[0] / n * 8, z - b - l[1] / n * 8)); } return d; };
export const SITE = { x: 0, z: -236 }; // начало пляжа с полотенцем: лицом к морю, на -z
const site = (x, z) => { const s = z + 10.5 + Math.sin(x * 0.09) * 1.6; return (s > 0 ? 2.3 * (1 - Math.exp(-s * 0.105)) : s * 0.13) + 0.07 * Math.sin(x * 0.9 + z * 0.35) * Math.sin(z * 0.7 - x * 0.2) * cl(s / 6); };

export async function createTerrain(U, noise, br) {
  const nh = noise.userData.h, nAt = (x, y) => { x = (x - Math.floor(x)) * 512; y = (y - Math.floor(y)) * 512; const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, jx = (ix + 1) & 511, y0 = iy * 512, y1 = ((iy + 1) & 511) * 512; const a = nh[y0 + ix], b = nh[y0 + jx], c = nh[y1 + ix], d = nh[y1 + jx]; return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  await br();
  let H = null;
  function calc(x, z) {
    const n1 = nAt(x * 0.00055 + 0.13, z * 0.00055 + 0.7) - 0.5, n2 = nAt(x * 0.0023 + 0.4, z * 0.0023) - 0.5, n3 = nAt(x * 0.0092 + 0.2, z * 0.0092) - 0.5, n4 = nAt(x * 0.031, z * 0.031 + 0.5) - 0.5;
    let h = -33 + n1 * 34 + n2 * 16 + n3 * 6 + n4 * 1.6;
    for (const I of ISLES) {
      const dx = x - I.x, dz = z - I.z, D = Math.sqrt(dx * dx + dz * dz); if (D > I.r + 560) continue; let d = D - I.r * (1 + n2 * 0.75 + n1 * 0.5) + n3 * 16;
      if (I.kind === 'home') { const m = ss(150, 60, Math.abs(x)) * ss(40, -90, z); d = mix(d, -z - 246.5 + Math.sin(x * 0.03) * 6 * ss(20, 70, Math.abs(x)), m); }
      let k;
      if (I.kind === 'atoll') { const w = Math.abs(D - I.r) - 20 * (1 + n2 * 2.4) + n3 * 14; k = D < I.r ? Math.max(-6.5 + n3 * 5, -4.2 * ss(0, 40, w)) : -3.4 * ss(0, 45, w) - 14 * ss(120, 190, w) - 18 * ss(190, 430, w); if (w < 0) k = 2.4 * ss(0, -16, w) + n3 * 1.5 * ss(-6, -20, w); }
      else {
        k = -7.4 * ss(0, 85, d) + (4.2 + n3 * 3.5) * Math.exp(-(((d - 150) / 27) ** 2)) + (n3 * 3 + n4 * 2.2) * ss(20, 60, d) - 14 * ss(170, 245, d) - 19 * ss(245, 500, d);
        if (d < 0) { k = 2.5 * ss(0, -30, d) + 4.5 * ss(-32, -80, d) + n3 * 3.4 * ss(-26, -70, d);
          if (I.kind === 'home') k += ss(-70, -190, d) * (10 + n2 * 34 + n3 * 9);
          else if (I.kind === 'volcano') { const q = cl(1 - D / (I.r * 0.93)); k += 235 * Math.pow(q, 1.75) * (1 + n2 * 0.5) + n3 * 26 * q; const cr = D / 52; if (cr < 1) k -= 46 * (1 - cr * cr); }
          else if (I.kind === 'spit') k = 1.7 * ss(0, -30, d) + n3 * 0.8; else if (I.kind === 'rock') k += ss(-30, -80, d) * 14; }
      }
      const bl = ss(I.r + 560, I.r + 330, D); h = Math.max(h, mix(-60, k, bl)); if (I.kind === 'atoll' && D < I.r) h = k;
    }
    for (const [tx, tz, R, T] of TOW) { const dx = x - tx, dz = z - tz, dd = dx * dx + dz * dz; if (dd > R * R * 3.4) continue; const D = Math.sqrt(dd), t = 1 - D / (R * (1.02 + n3 * 0.85 + n4 * 0.22)); const foot = -9 + 9 * ss(-0.75, 0, t); if (t > -0.8) h = Math.max(h, Math.min(foot, h + 6)); if (t > 0) h = Math.max(h, (T + n2 * 20) * (0.50 * ss(0, 0.10, t) + 0.30 * ss(0.12, 0.26, t) + 0.20 * ss(0.24, 0.8, t)) + n4 * 5 * ss(0.05, 0.3, t)); }
    const sx = x - SITE.x, sz = z - SITE.z, m = ss(58, 34, Math.abs(sx)) * ss(-34, -22, sz) * ss(30, 16, sz); if (m > 0) h = mix(h, site(sx, sz), m);
    return h;
  }
  await br();
  const dig = carve(calc); // заодно ставит высоту родников: она нужна и при готовом рельефе
  H = await keep('рельеф', [calc, carve, site, nAt, ss, mix, N, SIZE].join() + JSON.stringify([ISLES, TOW, SITE, POOLS]), N * N, async () => { const H = new Float32Array(N * N); for (let j = 0, k = 0; j < N; j++) { if (!(j & 7)) await br(); const z = (j + 0.5) * STEP - HALF; for (let i = 0; i < N; i++, k++) { const x = (i + 0.5) * STEP - HALF; H[k] = dig(calc(x, z), x, z); } } return H; });
  // высота в мировой точке, за краем карты ровное глубокое дно
  await br();
  const at = (x, z) => { const u = (x + HALF) / STEP - 0.5, v = (z + HALF) / STEP - 0.5; if (!(u > 0 && v > 0 && u < N - 1 && v < N - 1)) return -34; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; };
  // в текстуре высота разложена на две половинки: так полуточность не даёт ступенек на вершинах
  await br();
  const hd = new Uint16Array(N * N * 2), F = THREE.DataUtils; for (let k = 0; k < N * N; k++) { const c = Math.round(H[k]); hd[k * 2] = F.toHalfFloat(c); hd[k * 2 + 1] = F.toHalfFloat(H[k] - c); }
  await br();
  const tex = new THREE.DataTexture(hd, N, N, THREE.RGFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false; tex.needsUpdate = true; U.uHM.value = tex;

  await br();
  const GH = GLSL_HM;
  await br();
  const G = new THREE.Group(), mk = (n, s, lvl) => {
    const p = new Float32Array((n + 1) * (n + 1) * 3); let k = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p[k++] = (i - n / 2) * s; p[k++] = 0; p[k++] = (j - n / 2) * s; }
    const pa = new THREE.BufferAttribute(p, 3), u = { ...U, uLC: { value: LIB.land_col }, uLN: { value: LIB.land_nor }, uC: { value: new THREE.Vector2() }, uIn: { value: new THREE.Vector3(0, 0, -1) } };
    const M = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: `${GH} uniform vec2 uC;varying vec3 vP,vW;void main(){vec2 w=uC+position.xz;float h=hm(w);vW=vec3(w.x,h,w.y);{vec2 sq=smoothstep(vec2(31.,16.),vec2(25.,11.),abs(w-vec2(0.,-233.)));vW.y-=.16*sq.x*sq.y;}vec4 p=modelMatrix*vec4(vW${lvl ? '-vec3(0.,' + (lvl * 0.25).toFixed(2) + ',0.)' : ''},1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`, fragmentShader: TERR_FRAG(GH) });
    // сетка нарезана на плитки: то, что за спиной и сбоку, видеокарта пропускает. Середину дальних сеток закрывает ближняя
    const K = 6, tiles = [], hole = lvl ? Math.floor((lvl === 1 ? 230 * 2 / 2 - 2 * 1.5 : 220 * 6 / 2 - 6 * 1.5) / s) - 3 : 0, e = (t) => Math.round(t * n / K);
    for (let tj = 0; tj < K; tj++) for (let ti = 0; ti < K; ti++) { const ix = [], x0 = e(ti), x1 = e(ti + 1), z0 = e(tj), z1 = e(tj + 1); for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) { if (hole && Math.max(Math.abs(i + 0.5 - n / 2), Math.abs(j + 0.5 - n / 2)) < hole) continue; const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } if (!ix.length) continue;
      const g = new THREE.BufferGeometry(), c = new THREE.Vector3(((x0 + x1) / 2 - n / 2) * s, 88, ((z0 + z1) / 2 - n / 2) * s); g.setAttribute('position', pa); g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); g.boundingSphere = new THREE.Sphere(c.clone(), Math.hypot(Math.hypot(x1 - x0, z1 - z0) / 2 * s, 124)); G.add(new THREE.Mesh(g, M)); tiles.push({ g, c }); }
    return { u, n, s, tiles };
  };
  await br();
  const L = [mk(230, 2, 0), mk(220, 6, 1), mk(250, 14, 2)];
  return {
    G, at, GH, H, nAt, SITE, siteY: site,
    slope(x, z) { return Math.hypot(at(x + 2, z) - at(x - 2, z), at(x, z + 2) - at(x, z - 2)) / 4; },
    follow(x, z) { let px = 0, pz = 0, pr = -1; for (const l of L) { const s = l.s, cx = Math.round(x / s) * s + (s === 2 ? 1 : 0), cz = Math.round(z / s) * s + (s === 2 ? 1 : 0); l.u.uC.value.set(cx, cz); for (const t of l.tiles) t.g.boundingSphere.center.set(t.c.x + cx, t.c.y, t.c.z + cz); l.u.uIn.value.set(px, pz, pr); px = cx; pz = cz; pr = l.n * s / 2 - s * 1.5; } },
    // ближайший остров, чтобы знать имя места
    isle(x, z) { let b = null, bd = 1e9; for (const I of ISLES) { const d = Math.hypot(x - I.x, z - I.z) - I.r; if (d < bd) { bd = d; b = I; } } return { I: b, d: bd }; },
  };
}
const TERR_FRAG = (GH) => /* glsl */`varying vec3 vP,vW; uniform sampler2D uN; uniform float uT,uBio,uH0; uniform vec3 uFoam,uGlowC,uIn,uRider; uniform highp sampler2DArray uLC,uLN; ${GLSL_SS}${GLSL_SKY}${GLSL_CAUS}${GLSL_SHD}${GLSL_PATH}${GH}${GLSL_MO}${GLSL_WILT}
float crk(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),h=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5);float d=length(g+h-f);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;} // трещины сухой земли
const mat2 R1=mat2(.6,.8,-.8,.6);
// слой земли: мелкий рисунок вблизи, тот же слой крупнее вдали, чтобы не было видно плитки. c: цвет, n: наклон и высота
void layer(float L,vec2 p,vec2 gx,vec2 gy,float far,float br,out vec3 c,out vec3 n){ float m=mix(ss(.35,.65,br)*.55,.88,far); c=n=vec3(0.); m=m<.04?0.:m;
  if(m<1.){c=textureGrad(uLC,vec3(p,L),gx,gy).rgb;n=textureGrad(uLN,vec3(p,L),gx,gy).rgb;n.xy=n.xy*2.-1.;}
  if(m>0.){vec2 q=R1*p*.31+vec2(.37,.11)*br,hx=R1*gx*.31,hy=R1*gy*.31; vec3 n2=textureGrad(uLN,vec3(q,L),hx,hy).rgb; n2.xy=(n2.xy*2.-1.)*R1; c=mix(c,textureGrad(uLC,vec3(q,L),hx,hy).rgb,m); n=mix(n,n2,m);} n.xy*=1.-far*.6;}
void main(){
  if(uIn.z>0.&&max(abs(vW.x-uIn.x),abs(vW.z-uIn.y))<uIn.z)discard;
  vec3 E=cameraPosition-vP; float dist=length(E); E/=dist; vec2 w=vW.xz; float y=vW.y;
  float e=2.; vec3 Ng=normalize(vec3(hm(w-vec2(e,0.))-hm(w+vec2(e,0.)),2.*e,hm(w-vec2(0.,e))-hm(w+vec2(0.,e)))),N=Ng,Ng0=Ng;
  float nr=exp(-dist*.012),slope=1.-Ng.y;
  vec4 a=texture2D(uN,w*.0053),b=texture2D(uN,w*.027),c=texture2D(uN,w*.17),d=mix(vec4(.5),(texture2D(uN,mat2(.80,-.60,.60,.80)*w*.47)+texture2D(uN,mat2(.38,.92,-.92,.38)*w*.81))*.5,exp(-dist*.02)*1.3);
  vec2 cw=abs(Ng.x)>abs(Ng.z)?vec2(vW.z,y):vec2(vW.x,y); vec4 r1=texture2D(uN,cw*vec2(.021,.034)),r2=texture2D(uN,cw*vec2(.09,.14)); // камень: проекция на стену
  float cliff=ss(.20,.46,slope+(b.r-.5)*.22);
  N.xz+=((b.ba-.5)*.55+(c.ba-.5)*.55*nr+(d.ba-.5)*.35*nr)*(1.-cliff); N+=vec3(r1.b-.5,(r1.a-.5),r1.b-.5)*1.1*cliff+vec3(r2.b-.5,r2.a-.5,r2.b-.5)*.8*cliff*nr; N=normalize(N); Ng=N; N=normalize(vec3(uFr.x*N.x+uFr.y*N.z,N.y,-uFr.y*N.x+uFr.x*N.z));
  float nd=exp(-dist*.075),ng=max(exp(-dist*.030),.0); vec4 f1=mix(vec4(.5),texture2D(uN,w*1.55+b.rr*.4),ng),f2=mix(vec4(.5),texture2D(uN,mat2(.6,.8,-.8,.6)*w*4.3),nd); N.xz+=0.;
  float fr1=ss(9.,70.,dist); vec3 sN,gN,eN,rN,rN2,sC,gC,eC,rC,rC2; vec2 wx_=dFdx(w),wy_=dFdy(w); float yx=dFdx(y),yy=dFdy(y),nz_=(b.r-.5)*3.4+(c.r-.5)*1.2; bool wS=cliff<.98&&y+nz_<4.6,wG=y+nz_>1.0,wR=cliff>.02;
  sC=vec3(.90,.80,.62);gC=vec3(.31,.47,.17);sN=gN=eN=rN=rN2=vec3(0.,0.,.5);rC=rC2=vec3(.5);eC=vec3(.6,.5,.35); if(wS)layer(0.,w*.42,wx_*.42,wy_*.42,fr1,b.r,sC,sN); if(wG)layer(1.,w*.46,wx_*.46,wy_*.46,fr1,c.r,gC,gN);
  vec3 sand=sC*vec3(1.06,1.08,1.11)*(.93+.14*b.r);
  float strata=ss(.35,.65,texture2D(uN,vec2(.3,y*.021+a.r*.22)).r);
  float rfar=ss(25.,190.,dist); vec2 aw=pow(abs(Ng0.xz)+.02,vec2(5.)); aw/=aw.x+aw.y; if(wR){ if(aw.x>.03)layer(2.,vec2(vW.z,-y)*.115,vec2(wx_.y,-yx)*.115,vec2(wy_.y,-yy)*.115,rfar,b.r,rC,rN); if(aw.y>.03)layer(2.,vec2(vW.x,-y)*.115,vec2(wx_.x,-yx)*.115,vec2(wy_.x,-yy)*.115,rfar,b.r,rC2,rN2); } rC=rC*aw.x+rC2*aw.y; float rh=rN.z*aw.x+rN2.z*aw.y;
  vec3 rock=rC*mix(vec3(1.16,1.12,1.06),vec3(.80,.81,.84),strata)*(.60+.72*r1.r); rock=mix(rock,vec3(.78,.62,.44)*(.6+.6*r1.r),ss(.52,.75,a.g)*.45); rock*=1.-.45*ss(.30,.62,r1.g)*ss(.5,.9,r2.g);
  vec3 grass=mix(gC,vec3(dot(gC,vec3(.35,.5,.15))),.16)*mix(vec3(.86,.94,.84),vec3(1.62,1.32,1.10),ss(.28,.72,b.r*.7+c.r*.3))*(.78+.42*c.r); grass=mix(grass,gC*vec3(1.75,1.30,.95),ss(.52,.74,a.g)*.5); grass=mix(grass,gC*vec3(.50,.74,.86),ss(.48,.66,a.r)*.6);
  float gl=ss(2.55,3.25,y+(b.r-.5)*3.4+(c.r-.5)*1.2+(gN.z-sN.z)*1.5); float pd=pth(w)+(b.r-.5)*1.1+(c.r-.5)*.7+(f1.r-.5)*.5+(f2.r-.5)*.25,pa=1.-ss(.40,.95,pd); if(pa>.01)layer(3.,w*.5,wx_*.5,wy_*.5,fr1,c.r,eC,eN); vec3 earth=eC*(.86+.28*c.r); pa=ss(.0,.9,pa*1.5+(eN.z-gN.z)*.7-.25); grass=mix(grass,grass*vec3(1.12,.98,.72),(1.-ss(.9,2.4,pd))*.6); grass=mix(grass,earth,pa); sand*=1.-.13*pa; vec3 k=mix(sand,grass,gl); vec3 moss=mix(rock,grass*.85,ss(.50,.62,r1.r+Ng.y*.35)*.75); k=mix(k,moss,cliff);
  vec4 mq=y>.05?mo(w):vec4(0.); if(mq.r+mq.g+mq.b>.01){ float q=clamp(mq.r+(c.r-.5)*.5*mq.r,0.,1.),lu=dot(k,vec3(.3,.6,.1)); k=mix(k,wilt(k,mq.b,c.g),gl*(1.-pa)*(1.-cliff)*.95); k=mix(k,vec3(lu)*vec3(1.30,1.16,.92),q*.42*(1.-cliff));
    if(q>.25&&dist<60.&&y>1.9){ vec2 cw9=w*1.35+(b.rg-.5)*2.2; float cr=crk(cw9),cw2=fwidth(cr)+.02; k*=1.-.62*ss(.25,.8,q)*(1.-ss(.035,.035+cw2+.05,cr))*exp(-dist*.035)*(1.-cliff)*ss(.2,.9,gl+pa); }
    float we=clamp(mq.g*1.35+(c.r-.5)*.5*mq.g,0.,1.)*(1.-cliff*.5); k*=mix(vec3(1.),vec3(.52,.50,.49),we*.85); k=mix(k,eC*vec3(.50,.47,.44),mq.a*.85); }
  float wet=1.-ss(.25,.9,y+(b.r-.5)*.3); if(y>-.3)k*=mix(vec3(1.),vec3(.62,.585,.56),wet*(1.-cliff*.4));
  { vec2 fn=mix(mix(sN.xy*.75,gN.xy*1.0,gl),eN.xy*.9,pa*gl)*vec2(1.,-1.)*(1.-cliff)*(1.-wet*.6); vec3 rn=(vec3(rN2.x,rN2.y,0.)*aw.y+vec3(0.,rN.y,rN.x)*aw.x)*1.15*cliff; rn.xz+=fn; N=normalize(N+vec3(uFr.x*rn.x+uFr.y*rn.z,rn.y,-uFr.y*rn.x+uFr.x*rn.z)); k*=mix(1.,.62+.60*rh,cliff); }
  float sh=y>-.4?shd(vP):1.; float df=max(dot(N,uSunD),0.),wrap=max(dot(N,uSunD)*.6+.4,0.),lit=1.-uStorm*.65; vec3 sunL=uSunC*lit*mix(1.,.42,uNight),am=ambi(N.y);
  if(y<.0){ // под водой: риф, песок с рябью, солнечная сетка
    float dep=-y; float reef=ss(.47,.60,b.r*.55+a.r*.45+.05*ss(3.,9.,dep))*ss(1.2,3.,dep)*ss(30.,14.,dep); reef=max(reef,cliff);
    float rp=.5+.5*sin(w.x*1.9+w.y*.7+b.r*22.+c.r*4.); float d0=ss(.0,.40,dep); /* у кромки свет тот же, что на сухом песке: иначе по берегу шла прямая линия */ k=sand*(mix(1.,.90,d0)+.12*rp*nr*ss(.1,.8,dep))*mix(vec3(.99,1.,1.02),vec3(1.03,.97,1.05),uUnder)*mix(vec3(.62,.585,.56),vec3(1.),ss(.0,1.1,dep));
    vec3 cor=mix(vec3(.42,.36,.40),vec3(.62,.44,.47),ss(.4,.65,c.r)); cor=mix(cor,mix(vec3(.52,.55,.34),vec3(.55,.50,.44),uUnder),ss(.5,.68,b.g)); cor=mix(cor,vec3(.80,.52,.50),ss(.60,.80,d.g*c.g*1.5)*.7); vec3 oC=vec3(.55),oN=vec3(0.,0.,.5); if(reef>.02)layer(4.,w*.30,wx_*.30,wy_*.30,ss(6.,45.,dist),b.r,oC,oN); oC=mix(oC,vec3(dot(oC,vec3(.40,.38,.22)))*vec3(1.04,1.0,.96),.62*uUnder*(1.-cliff*.4)); k=mix(k,cor*oC*1.75*(.55+.75*oN.z),reef*mix(.94,.62,uUnder*(1.-cliff)));
    vec3 att=exp(-dep*mix(vec3(.050,.020,.018),vec3(.020,.012,.008),uUnder)); float cs=caus(w,uT)*ss(.04,.9,dep)*ss(26.,2.,dep)*(1.-uStorm*.8);
    vec3 L=sunL*(.42*wrap+.36*df)*att+am*.62*att; k*=mix(sunL*(df*.78*sh+.10*wrap*(.3+.7*sh))+am*.80*(.78+.22*sh),L*(1.02+.16*uUnder),d0); k+=k*cs*(1.35+.35*uUnder)*sunL*df; k+=uBio*uFoam*pow(texture2D(uN,w*.21+uT*.004).g,9.)*.35*reef; }
  else { k*=sunL*(df*.78*sh+.10*wrap*(.3+.7*sh))+am*.80*(.78+.22*sh)*(1.-.45*hut(w)); {vec2 rd=vP.xz-uRider.xz;k*=1.-.34*exp(-dot(rd,rd)*7.)*step(abs(vP.y-uRider.y),1.);} k+=sh*gl*(1.-cliff)*sunL*vec3(.10,.13,.02)*pow(max(dot(-E,uSunD),0.),3.); }
  k+=uFlash*.10; gl_FragColor=${lin('haze(k,E,dist)')};
}`;
