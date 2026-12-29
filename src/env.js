// Небо, сутки, погода. Цвета в шейдерах «как на экране», lin() переводит их в линейные перед записью.
// Облака трассируются в карту полусферы по кусочкам, поэтому стоят копейки, а вода отражает ту же карту.
import * as THREE from '../vendor/three.module.js';
import { cloudNoise } from './noise.js';

const LIN = 'vec4(pow(max(COL,0.),vec3(2.2)),ALP)';
export const lin = (c, a = '1.') => LIN.replace('COL', c).replace('ALP', a);
export const raw = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
export const GLSL_SS = 'float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}';
// uFr: поворот и сдвиг «система волны → мир»: мир = (c·x − s·z + ox, s·x + c·z + oz)
// тень солнца или луны: карта рисуется вокруг героя, дальше её края тени нет
export const GLSL_SHD = `uniform highp sampler2DShadow uSh;uniform mat4 uShM;uniform float uShK;float shd(vec3 p){if(uShK<.01)return 1.;vec3 q=(uShM*vec4(p,1.)).xyz;vec2 e=abs(q.xy-.5);float f=max(e.x,e.y);if(f>.499||q.z>1.)return 1.;q.z-=.0009;const float o=1.6/2048.;float s=texture(uSh,q)*.28+.18*(texture(uSh,q+vec3(o,o*.4,0.))+texture(uSh,q+vec3(-o*.4,o,0.))+texture(uSh,q+vec3(-o,-o*.4,0.))+texture(uSh,q+vec3(o*.4,-o,0.)));return mix(1.,s,.88*uShK*(1.-smoothstep(.36,.49,f)));}`;
export const GLSL_SKY = /* glsl */`
uniform vec3 uTop,uHor,uSunC,uSunD,uDeep,uMid; uniform float uNight,uStorm,uFlash,uFog,uUnder,uDk,uMist; uniform vec4 uFr,uLamp; uniform float uCav; uniform sampler2D uDA,uDB;
vec3 toW(vec3 d){return vec3(uFr.x*d.x-uFr.y*d.z,d.y,uFr.y*d.x+uFr.x*d.z);}
vec2 toW(vec2 p){return vec2(uFr.x*p.x-uFr.y*p.y+uFr.z,uFr.y*p.x+uFr.x*p.y+uFr.w);}
vec3 skyCol(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(uHor,uTop,1.-exp(-y*3.4)); float s=max(dot(d,uSunD),0.),low=1.-ss(.05,.45,uSunD.y);
  c+=uSunC*(pow(s,5.)*(.10+.22*low)*exp(-y*2.)+pow(s,48.)*.32)*(1.-uNight*.72)*(1.-uStorm*.8);
  return c+uFlash*vec3(.45,.5,.6)*(.5+y);
}
vec3 ambi(float n){vec3 a=mix(uHor*.55+.12,uTop*.45+.22,n*.5+.5);float rd=clamp((uHor.r-uHor.b)*1.5,0.,1.);a=mix(a,vec3(dot(a,vec3(.40,.38,.36)))*vec3(1.10,1.,.98)+.30,rd*.72);return a*mix(1.,.74,uNight)+uNight*vec3(.07,.10,.15);} vec4 dm1(vec2 q){return mix(texture2D(uDA,q),texture2D(uDB,q),uDk);} vec4 dome(vec3 d){vec3 w=toW(d);vec2 q=w.xz/(1.+max(w.y,0.))*.4975+.5,o=vec2(.00125,.00052);return (dm1(q+o)+dm1(q-o)+dm1(q+vec2(-o.y,o.x))+dm1(q-vec2(-o.y,o.x)))*.25;}
vec3 sky(vec3 d){d.y=max(d.y,.004);vec4 c=dome(normalize(d));return skyCol(d)*c.a+c.rgb;}
vec3 abyss(vec3 d){float y=d.y*.5+.5,k=exp(min(cameraPosition.y,0.)*.028);return mix(uDeep*.42,mix(mix(uDeep,uMid,.52)*.94,uMid*1.25,ss(.5,1.,y)),ss(.12,.52,y))*(.35+.65*k);}
vec3 haze(vec3 c,vec3 E,float dist){ // E: от точки к камере
  if(uUnder>.5){float py=cameraPosition.y-E.y*dist,cy=min(cameraPosition.y-1.2,-.3),dw=py>1.2?dist*clamp(cy/min(cy-py+1.2,-.01),0.,1.):dist;if(uLamp.w>.01){vec3 lq=cameraPosition-E*dist-uLamp.xyz;vec3 lc=clamp(c,0.,1.);c+=lc*(1.-lc)*uLamp.w*vec3(2.5,2.1,1.5)*exp(-dot(lq,lq)*.020);}c*=1.-.62*uCav*exp(-dist*.055);return c*exp(-dw*vec3(.021,.011,.010))+abyss(-E)*(1.-exp(-dw*.023))*(1.-.5*uCav);}
  float y0=max(cameraPosition.y,0.)/9.,y1=max(cameraPosition.y-E.y*dist,0.)/9.,dy=y1-y0,m9=abs(dy)<.01?exp(-y0):(exp(-y0)-exp(-y1))/dy; // дымка лежит у самой воды и тает к девяти метрам
  return mix(c,skyCol(normalize(vec3(-E.x,.02,-E.z))),1.-exp(-pow(dist*uFog,1.35)-min(dist,900.)*uMist*m9));
}`;
// ночное небо: две кометы с хвостами, падающие звёзды. w: направление в мире. Нужны uN и uT
export const GLSL_COMET = /* glsl */`
vec3 comet1(vec3 w,vec3 C,vec3 T,float k,float L){ vec3 B=cross(C,T); float z=dot(w,C),u=dot(w,T),v=dot(w,B); if(z<.2||u<-.08||u>L*1.2)return vec3(0.); float r=length(vec2(u,v)),q=max(u,0.)/L; vec3 c=vec3(1.,.97,.88)*(exp(-r*r*26000./k/k)*3.2+exp(-r*95./k)*.55);
  float bv=v-u*u*.42,w1=.0045*k+u*.135,n=texture2D(uN,vec2(bv/w1*.11+.3,u*.5-uT*.004)).r; c+=vec3(.86,.80,.98)*exp(-bv*bv/(w1*w1))*exp(-q*3.2)*ss(1.1,.5,q)*(.45+1.0*n)*.62*step(0.,u);
  float w2=.0022*k+u*.030; c+=vec3(.36,.72,1.)*exp(-v*v/(w2*w2))*exp(-q*2.1)*ss(1.15,.6,q)*.60*step(0.,u); return c; }
vec3 meteor(vec3 w,float T,float s){ float a=uT/T+s,i=floor(a),f=fract(a)*T; vec3 h=fract(sin(vec3(i*12.98+s*7.,i*78.23+s,i*37.7+s*3.))*43758.5453); if(f>1.1)return vec3(0.); vec3 C=normalize(vec3(h.x*2.-1.,.35+.5*h.y,-.35-h.z)),D=normalize(cross(C,normalize(vec3(h.y-.5,1.,h.x-.5)))*(h.z>.5?1.:-1.)-C*.02-vec3(0.,.55,0.)); D=normalize(D-C*dot(C,D)); float p=dot(w-C,D)-f*.75+.3,q=length((w-C)-D*dot(w-C,D)); return vec3(.95,.97,1.)*exp(-q*q*160000.)*ss(-.26,0.,p)*step(p,0.)*ss(0.,.12,f)*ss(1.1,.6,f)*2.6; }
vec3 comets(vec3 w){ return comet1(w,normalize(vec3(-.42,.36,-.83)),normalize(vec3(.62,.62,-.045)),1.55,.72)+comet1(w,normalize(vec3(.70,.55,.46)),normalize(vec3(-.55,.62,.10)),.8,.34)*.8+meteor(w,6.5,.13)+meteor(w,9.7,.62); }`;
export const GLSL_CAUS = /* glsl */`
float caus(vec2 p,float t){float a=texture2D(uN,p*.052+t*vec2(.0125,.008)).g,b=texture2D(uN,p*.067-t*vec2(.009,.0135)).g;float k=pow(min(a,b)*1.55,3.2);return (uUnder>.5?k:min(k,.9)*.45)*(1.-uNight*.92);}`;

// час, верх, горизонт, солнце, глубина, толща воды, просвет гребня, пена, прямой свет, рассеянный
const K = [
  [0, '#060c26', '#17315f', '#bcd3ff', '#041430', '#0b3a5e', '#2aa7c4', '#bfe9ff', 1.0, 1.0],
  [4.6, '#0b1538', '#3a4a7c', '#bcd3ff', '#061a38', '#11456a', '#3fb0c8', '#cfeaff', 0.8, 1.0],
  [5.7, '#33478e', '#e89a86', '#ff9a72', '#0c2f55', '#2a6a86', '#ffb89a', '#ffe9dc', 0.9, 1.1],
  [6.8, '#4478c0', '#ffcfa2', '#ffc58c', '#0c4a78', '#2f97a6', '#ffe0a8', '#fff6e8', 2.0, 1.25],
  [9, '#2a78cc', '#cbe8f5', '#fff0cf', '#0a5a92', '#18a4b8', '#8df5dc', '#ffffff', 2.8, 1.45],
  [13, '#1a69c8', '#bfe4f6', '#fffae6', '#085a98', '#12acc0', '#8bf7e0', '#ffffff', 3.1, 1.55],
  [16.0, '#2f73bf', '#ffe3b0', '#ffdf9e', '#0a5288', '#1d9fae', '#c8f3b8', '#fffaf0', 2.8, 1.4],
  [17.6, '#4a4a98', '#ff9a58', '#ff9250', '#1c2f60', '#7a5a78', '#ffb060', '#ffe6cc', 2.2, 1.2],
  [18.6, '#2a2a66', '#d8645c', '#ff6a48', '#141f4a', '#4a4070', '#ff8a70', '#f6d8d8', 1.0, 1.0],
  [19.8, '#0d1540', '#4a3f7c', '#bcd3ff', '#07163a', '#12406a', '#48a8cc', '#cfe4ff', 0.7, 1.0],
  [24, '#060c26', '#17315f', '#bcd3ff', '#041430', '#0b3a5e', '#2aa7c4', '#bfe9ff', 1.0, 1.0],
].map((k) => k.map((v) => (typeof v === 'string' ? raw(v) : v)));
export const WEATHER = {
  clear: { name: 'Ясно', cov: 0.33, fog: 0.00042, chop: 0.8, gray: 0, rain: 0, wind: 0.5 },
  clouds: { name: 'Облака', cov: 0.60, fog: 0.00060, chop: 1.05, gray: 0.18, rain: 0, wind: 0.8 },
  fog: { name: 'Туман', cov: 0.52, fog: 0.0060, chop: 0.55, gray: 0.30, rain: 0, wind: 0.2 },
  swell: { name: 'Большая вода', cov: 0.92, fog: 0.0012, chop: 1.35, gray: 0.76, rain: 0.42, wind: 1.3 },
  storm: { name: 'Шторм', cov: 0.90, fog: 0.0019, chop: 2.0, gray: 0.85, rain: 1, wind: 1.6 },
};

export async function createEnv(U, br) {
  const S = 1024, TL = 8, HF = THREE.HalfFloatType, rts = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(S, S, { type: HF, depthBuffer: false })), val = (v) => ({ value: v });
  const u = { uV: val(await cloudNoise(br)), uN: U.uN, uCov: val(0.4), uCt: val(0), uGray: val(0), uS: val(new THREE.Vector3(0, 1, 0)), uTop: U.uTop, uHor: U.uHor, uSunC: U.uSunC, uNight: U.uNight };
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: /* glsl */`precision highp sampler3D; varying vec2 vU; uniform sampler3D uV; uniform sampler2D uN; uniform float uCov,uCt,uGray,uNight; uniform vec3 uS,uTop,uHor,uSunC; ${GLSL_SS}
      float den(vec3 p,float fine){ float h=(p.y-1.05)/1.75; if(h<0.||h>1.)return 0.; vec3 q=p+vec3(uCt*.012,0.,uCt*.005);
        float m=textureLod(uN,q.xz*.026+.13,2.).r*.6+textureLod(uN,q.xz*.071,2.).r*.4; float b=textureLod(uV,q*vec3(.19,.26,.19),0.).r;
        float cv=ss(.62-uCov*.42,.80-uCov*.26,m); float top=mix(.32,1.,cv); float sh=ss(0.,.09,h)*(1.-ss(top*.45,top,h));
        float d=b*sh-(1.-cv*.92)*.78+.06; if(d<=0.)return 0.; if(fine>.5)d-=(1.-textureLod(uV,q*vec3(.83,.9,.83)+vec3(uCt*.004),0.).g)*.17*(1.-ss(.0,.45,d)); return clamp(d*3.2,0.,1.); }
      float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){ vec2 q=(vU-.5)/.4975; float r2=min(dot(q,q),.9995); vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);
        float dy=max(d.y,.022),t0=1.05/dy,t1=min(2.8/dy,t0+30.); const int NS=56; float st=(t1-t0)/float(NS),t=t0+st*hash(gl_FragCoord.xy),T=1.; vec3 C=vec3(0.);
        float mu=dot(d,uS),ph=.55+.75*pow(max(mu,0.),6.)+1.3*pow(max(mu,0.),40.); vec3 sunL=uSunC*(1.15-uNight*.75)*(1.-uGray*.62),amT=mix(uTop*.75+.16,vec3(.30,.33,.38),uGray*.7)*(1.-uNight*.55),amB=mix(uHor*.62+uTop*.12,vec3(.17,.19,.23),uGray*.8)*(1.-uNight*.45);
        for(int i=0;i<NS;i++){ vec3 p=d*t; float a=den(p,1.); if(a>.004){ float l=0.; for(int k=1;k<=5;k++)l+=den(p+uS*(.05+.13*float(k)*float(k)*.42),0.)*(.10+.09*float(k)); float h=(p.y-1.05)/1.75;
            float be=exp(-l*5.2)*.82+exp(-l*1.3)*.26; vec3 L=sunL*be*ph*(.45+.55*ss(0.,.35,a+h*.4))+mix(amB,amT,ss(.0,.8,h)); L=mix(L,uHor*(.98-uGray*.35),1.-exp(-t*.036)); float al=1.-exp(-a*st*7.5); C+=T*al*L; T*=1.-al; if(T<.012)break; } t+=st; }
        float f=ss(.0,.05,d.y); gl_FragColor=vec4(C*f,mix(1.,T,f)); }` }));
  quad.frustumCulled = false; sc.add(quad); let back = 2, tile = 0, k = 1, a = 0, b = 1, fresh = true;
  const tileTo = (R, rt, i) => { const w = S / TL; rt.scissorTest = true; rt.scissor.set((i % TL) * w, Math.floor(i / TL) * w, w, w); const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(null); R.autoClear = ac; };
  const cur = { ...WEATHER.clear }, tmp = new THREE.Vector3(), C = {}, NAMES = ['uTop', 'uHor', 'uSunC', 'uDeep', 'uMid', 'uGlowC', 'uFoam']; for (const n of NAMES) C[n] = new THREE.Vector3();
  const GR = new THREE.Vector3(), E = {
    tod: 9.2, day: 1, speed: 24 / 780, kind: 'clear', next: 140, cur, sunW: new THREE.Vector3(0, 1, 0), light: 2.6, amb: 1.5, night: 0, C, frozen: false,
    aim() { if (!this.yaw) return; const y = this.sunW.y, r = Math.hypot(this.sunW.x, this.sunW.z), a = -0.057 - 0.24 * this.night; this.sunW.set(Math.sin(a) * r, y, -Math.cos(a) * r); }, set(kind, now) { this.kind = kind; if (now) { Object.assign(cur, WEATHER[kind]); fresh = true; } }, setTime(h) { this.tod = h; fresh = true; },
    step(dt) {
      if (!this.frozen) { this.tod += dt * this.speed; if (this.tod >= 24) { this.tod -= 24; this.day++; } this.next -= dt; if (this.next < 0) { const o = { clear: ['clouds', 'clouds', 'fog'], clouds: ['clear', 'storm', 'clear'], fog: ['clear', 'clouds'], storm: ['clouds', 'clear'] }[this.kind]; this.set(o[Math.random() * o.length | 0]); this.next = { clear: 190, clouds: 120, fog: 70, storm: 85 }[this.kind] * (0.7 + Math.random() * 0.7); } }
      const W = WEATHER[this.kind], e = 1 - Math.exp(-dt / 9); for (const n of ['cov', 'fog', 'chop', 'gray', 'rain', 'wind']) cur[n] += (W[n] - cur[n]) * e;
      let i = 0; while (K[i + 1][0] <= this.tod) i++; const A = K[i], B = K[i + 1], f = (this.tod - A[0]) / (B[0] - A[0]); NAMES.forEach((n, j) => C[n].copy(A[j + 1]).lerp(B[j + 1], f)); this.light = A[8] + (B[8] - A[8]) * f; this.amb = A[9] + (B[9] - A[9]) * f;
      const g = cur.gray; for (const [n, m, q] of [['uTop', 0.55, 0.75], ['uHor', 0.72, 0.62], ['uSunC', 0.8, 0.5], ['uDeep', 0.55, 0.5], ['uMid', 0.55, 0.45], ['uGlowC', 0.6, 0.35]]) { const v = C[n], l = v.x * 0.3 + v.y * 0.55 + v.z * 0.15; v.lerp(GR.set(l * m * 0.95, l * m, l * m * 1.08), g * q); } this.light *= 1 - g * 0.72; this.amb *= 1 - g * 0.15;
      const h = (this.tod - 6) / 12 * Math.PI, day = Math.sin(h) > -0.06; this.night = Math.max(0, Math.min(1, (-0.04 - Math.sin(h)) / 0.26)); const q = day ? h : h + Math.PI; this.sunW.set(Math.cos(q) * 0.92, Math.max(0.035, Math.sin(q) * (day ? 0.86 : 0.62)), day ? -0.52 : -0.70).normalize(); this.aim();
    },
    // раз в кадр: один кусочек карты облаков
    paint(R, t) {
      u.uCt.value = t * 0.35; u.uCov.value = cur.cov; u.uGray.value = cur.gray; u.uS.value.copy(this.sunW);
      if (fresh) { fresh = false; for (let i = 0; i < TL * TL; i++) tileTo(R, rts[a], i); for (let i = 0; i < TL * TL; i++) tileTo(R, rts[b], i); tile = 0; k = 0; U.uDA.value = rts[a].texture; U.uDB.value = rts[b].texture; return; }
      tileTo(R, rts[back], tile++); k = Math.min(1, tile / (TL * TL)); U.uDk.value = k; if (tile >= TL * TL) { tile = 0; const o = a; a = b; b = back; back = o; U.uDA.value = rts[a].texture; U.uDB.value = rts[b].texture; U.uDk.value = 0; k = 0; }
    },
    fresh() { fresh = true; }, clock() { return `${this.tod | 0}:${String((this.tod % 1) * 60 | 0).padStart(2, '0')}`; }, tmp,
  };
  return E;
}
