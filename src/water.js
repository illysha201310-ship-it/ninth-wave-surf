// Вода: стена волны и открытое море. Прозрачность берёт снимок сцены без воды (uSc, uSd), толща гасит свет по закону Бера.
import { GLOW_DECL, GLOW_GLSL } from './glow.js';
import * as THREE from '../vendor/three.module.js';
import { FIELD_GLSL } from './field.js';
import { GLSL_SEA, GLSL_WAVE, GLSL_HM, MAXS, VF, VL, DN, DS } from './wave.js';
import { GLSL_CREST } from './crest.js';
import { GLSL_SS, GLSL_SKY, GLSL_CAUS, GLSL_COMET, GLSL_SHD, lin } from './env.js';

export const SLOTS = 5, PN = 7;
const VARY = 'varying vec3 vP,vNn; varying vec2 vQ; varying float vUp,vK,vHo,vSt,vLp,vBk,vV;';
const FRAG = /* glsl */`
uniform sampler2D uN,uSc,uRip; uniform highp sampler2D uSd; uniform vec3 uGlowC,uFoam,uRider; uniform float uT,uBio,uVolc,uH,uLava,uPl,uWeave,uIce,uLace; uniform vec4 uWh,uRipC,uCall; uniform vec2 uRes,uNF,uCallD; uniform float uWhA,uSsr,uShW; uniform mat4 uPj; ${GLOW_DECL}
${VARY}
${GLSL_SKY}${GLSL_HM}${GLSL_CAUS}${GLSL_COMET}
float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
float whale(vec2 p){
  p-=uWh.xy; float c=cos(uWh.z),s=sin(uWh.z); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y)/uWh.w; p.y+=sin(p.x*.22-uT*1.6)*(.5-p.x*.05)*.8;
  float b=1.-smoothstep(.55,1.15,length(vec2((p.x-1.)/12.,p.y/(2.9+.13*p.x*step(p.x,0.)))));
  vec2 t=vec2(p.x+13.,abs(p.y)); float tail=1.-smoothstep(.5,1.3,length(vec2((t.x+t.y*.55)/1.5,(t.y-1.9)/2.6)));
  vec2 f=vec2(p.x-3.5+abs(p.y)*.7,abs(p.y)-4.); float fin=1.-smoothstep(.5,1.25,length(f/vec2(1.3,2.6))); return clamp(max(b,max(tail,fin*.8)),0.,1.);
}
float thk(vec2 u,float wz,float k){vec2 o=uRes*.85;return (max(lz(texture2D(uSd,u+o).r)-wz,0.)+max(lz(texture2D(uSd,u-o).r)-wz,0.)+max(lz(texture2D(uSd,u+vec2(-o.x,o.y)).r)-wz,0.)+max(lz(texture2D(uSd,u-vec2(-o.x,o.y)).r)-wz,0.))*.25*k;}
#ifdef OCEAN
// отражение того, что видно в кадре: острова, статуя, лодки, доски. Луч идёт по снимку сцены, шаг растёт
vec4 ssr(vec3 P,vec3 R){
  vec3 o=(viewMatrix*vec4(P,1.)).xyz,d=(viewMatrix*vec4(R,0.)).xyz; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=(.5-o.z*.012)*(1.+.5*j),p=0.;
  for(int i=0;i<15;i++){ vec3 q=o+d*t; if(q.z>-.2)break; vec4 c=uPj*vec4(q,1.); vec2 s=c.xy/c.w*.5+.5; if(s.x<0.||s.x>1.||s.y>1.||s.y<0.)break; float dz=-q.z-lz(texture2D(uSd,s).r);
    if(dz>0.&&dz<(t-p)*1.4+.4){ float a=p,b=t; for(int k=0;k<4;k++){ float m=(a+b)*.5; q=o+d*m; c=uPj*vec4(q,1.); s=c.xy/c.w*.5+.5; if(-q.z>lz(texture2D(uSd,s).r))b=m; else a=m; } vec2 e=min(s,1.-s); return vec4(pow(max(min(texture2D(uSc,s).rgb,vec3(3.)),0.),vec3(1./2.2)),ss(0.,.08,min(e.x,e.y))); }
    p=t; t*=1.55; }
  return vec4(0.); }
#endif
#ifdef HERO
${GLSL_SHD.replace(/uShK/g, 'uShW').replace('uniform float uShW;', '')}
#endif
void main(){
  #ifdef HERO
  if(uSeg.y>uSeg.x&&(vP.x<uSeg.x||vP.x>uSeg.y))discard;
  #endif
  #ifdef OCEAN
  for(int i=0;i<${SLOTS};i++){ if(uB[i].w<.5||abs(vP.x-uB[i].z)>1380.||vP.x<uBe[i].z+1.||vP.x>uBe[i].w-1.)continue; float zl=vP.z-uB[i].x-bendF(uBb[i],uBe[i].x,vP.x); for(int j=0;j<3;j++){vec3 q=uBs[i*3+j]; if(q.x!=0.)zl-=q.x*ss(q.y,q.z,vP.x);} float ov=uUnder>.5?9.:uBd[i].z>.5?.4:2.5; if(zl>-uB[i].y+ov&&zl<uBe[i].y-ov)discard; }
  #endif
  vec3 N=normalize(vNn),E=cameraPosition-vP; float dist=length(E); E/=dist; bool below=dot(N,E)<0.; float up=clamp(vUp,0.,1.),nearF=1./(1.+dist*.006);
  vec2 q=toW(vec2(vQ.x,-vQ.y)),ql=vQ,wp=toW(vP.xz),q2=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);
  vec4 a=texture2D(uN,q*.019+uT*.0011),b=texture2D(uN,q2*.061+vec2(uT*.004)),c=texture2D(uN,q*vec2(.21,.17)-vec2(uT*.006)),d=texture2D(uN,q2*.63+uT*.011);
  vec2 g2=(b.ba-.5)*.62+(d.ba-.5)*.42*exp(-dist*.05); vec2 nn=(a.ba-.5)*.55+(c.ba-.5)*.62*nearF+vec2(g2.x*.8+g2.y*.6,-g2.x*.6+g2.y*.8);
  nn*=(1.-uNight*.25)*(.62+.5*uStorm)*mix(1.,.62,up)*(1.-.52*ss(35.,240.,dist)*(1.-ss(.0,.05,up))*(1.-uStorm*.6))*(1.-.72*ss(18.,110.,dist)*ss(.0,.03,up)*(1.-ss(.12,.45,up)));
  vec4 rip=vec4(0.); float rg=0.,call=0.;
  #ifdef OCEAN
  { vec2 rq=(wp-uRipC.xy)*uRipC.z+.5; if(max(abs(rq.x-.5),abs(rq.y-.5))<.49){ float o=1./256.; rip=texture2D(uRip,rq); nn+=vec2(texture2D(uRip,rq+vec2(o,0.)).r-texture2D(uRip,rq-vec2(o,0.)).r,texture2D(uRip,rq+vec2(0.,o)).r-texture2D(uRip,rq-vec2(0.,o)).r)*-2.6; rg=rip.b; { float rl=length(nn); nn*=min(1.,1.05/max(rl,.001)); } } }
  if(uCall.w>.001){ vec2 cd=wp-uCall.xy; float cq=length(cd)+.01,ds=.30+.70*pow(max(dot(cd/cq,uCallD),0.),3.); float ph=fract(cq/11.-uCall.z)-.5; call=exp(-ph*ph*60.)*exp(-cq*.030)*ss(1.2,4.,cq)*uCall.w*ds; nn+=cd/cq*ph*call*5.; }
  #endif
  vec2 nl=vec2(uFr.x*nn.x+uFr.y*nn.y,-uFr.y*nn.x+uFr.x*nn.y);
  vec3 T=normalize(vec3(1.,0.,0.)-N*N.x),B=cross(N,T),N0=N; N=normalize(N+T*nl.x-B*nl.y);
  vec2 suv=gl_FragCoord.xy*uRes; float wz=lz(gl_FragCoord.z); vec2 off=(viewMatrix*vec4(N-N0,0.)).xy;
  if(uUnder>.5){ // снизу: окно Снелла, за его краем зеркало глубины
    vec3 D=-E,Nu=N.y<0.?-N:N; Nu=normalize(vec3(Nu.x*1.5,Nu.y,Nu.z*1.5)); vec3 Tt=refract(D,-Nu,1.33); float win=ss(.0,.10,1.-1.77*(1.-pow(max(dot(D,Nu),0.),2.)));
    vec3 S=pow(max(texture2D(uSc,clamp(suv+off*.10,.002,.998)).rgb,0.),vec3(1./2.2)); vec3 Rr=reflect(D,-Nu); float cs=caus(wp*.7,uT);
    vec3 mir=abyss(Rr)*1.15+uMid*.16+uGlowC*cs*.10*(1.-uNight); mir+=uGlowC*pow(b.g,4.)*.10;
    vec3 u=mix(haze(mir,E,dist),S*vec3(.86,1.,1.)+uSunC*pow(max(dot(Tt,uSunD),0.),70.)*(1.-uStorm)*.9,win*step(.01,dot(Tt,Tt))); u+=uFoam*(vK*.35+vLp*.2)*exp(-dist*.05)+uPl*vec3(.10,.70,1.)*(rg*1.4+vK*.5+vLp*.5)*exp(-dist*.04);
    gl_FragColor=${lin('u')}; return; }
  if(below){N=-N;N0=-N0;}
  float ne=max(dot(N,E),0.),face=up*(1.-vBk);
  // толща: что лежит под водой, видно сквозь неё
  float sd=lz(texture2D(uSd,suv).r),t0=max(sd-wz,0.)*dist/wz; vec2 s2=clamp(suv+off*vec2(.075,.055)*min(t0*.35,1.)/(1.+dist*.02),.001,.999); float sd2=lz(texture2D(uSd,s2).r); if(sd2<wz){s2=suv;sd2=sd;} float th=thk(s2,wz,dist/wz);
  float dep=vP.y-hm(wp),see=1.-ss(.03,.30,up);
  vec3 scat=mix(uMid*1.06,uDeep*.86,ss(3.,42.,max(th,dep*.9))); scat*=mix(.72,1.06,pow(1.-max(dot(N0,E),0.),.8)); scat*=.86+.22*a.r;
  vec3 clr=pow(max(texture2D(uSc,s2).rgb*exp(-th*vec3(.170,.052,.040))+pow(max(scat,0.),vec3(2.2))*(1.-exp(-th*.115)),0.),vec3(1./2.2));
  vec3 wall=mix(uDeep*mix(.5,.95,pow(1.-max(dot(N0,E),0.),1.4)),uDeep*1.05,.35+.3*a.r); 
  #ifdef HERO
  float sw9=step(3.,uWb);
  #else
  const float sw9=0.;
  #endif
  wall=mix(wall,uMid,mix(ss(.02,.75,up)*.85,ss(.10,1.,up)*.46,sw9)); // sw9: вал дороги, густая синева открытого моря, свет держит только гребень
  vec3 colr=mix(wall,clr,see); float wh=whale(vP.xz)*uWhA*(1.-up)*ss(16.,26.,dep); colr*=1.-wh*.6;
  float back=max(dot(-E,uSunD),0.),thin=ss(.30,1.,up)*(1.-vK)*(.45+.55*vSt);
  thin*=mix(1.,.16+.50*ss(.72,1.,up),sw9);
  colr=mix(colr,uGlowC,clamp(thin*(.26+.46*b.r)*(.60+.75*back),0.,.88)); colr+=uSunC*uGlowC*thin*back*back*.30*(1.-uStorm)*(1.-uNight*.6);
  float df=max(dot(N,uSunD),0.); colr*=mix(1.,.80+.28*df,max(up,.35));
  float fr=.022+.86*pow(1.-ne,5.); vec3 R=reflect(-E,N); R.y=abs(R.y); vec3 rf=sky(R);
  #ifdef OCEAN
  if(uSsr>.5&&fr>.05){ vec3 R2=reflect(-E,normalize(mix(N0,N,.38))); R2.y=max(abs(R2.y),.015); vec4 sr=ssr(vP,R2); rf=mix(rf,haze(sr.rgb,E,dist*.5),sr.a); }
  #endif
  if(uNight>.35)rf+=comets(toW(R))*uNight*(1.-uStorm); colr=mix(colr,rf,clamp(fr,0.,.86)*(1.-.5*vHo*step(.01,up)));
  float gl=mix(520.,90.,ss(20.,600.,dist)); vec3 Hh=normalize(uSunD+E); float cl=dome(uSunD).a;
  colr+=.35*uSunC*pow(max(dot(N,Hh),0.),gl)*mix(mix(1.7,.62,ss(.05,.4,up)),.55,ss(20.,600.,dist))*(.25+.75*cl)*mix(1.,.35+1.1*c.r,ss(.05,.4,up))*(1.-uStorm*.85)*(1.-uNight*.35);
  { float op=1.-ss(.02,.30,up),wp9=texture2D(uN,q*.0031+uT*.0007).r*.65+texture2D(uN,q2*.0092-uT*.0010).r*.35-.5; colr*=1.+wp9*.62*op*(1.-uNight*.4); // пятна ветра: крупные и мягкие вместо рисунка
    // солнечная пыль: редкие круглые искры, вспыхивают по одной и только в дорожке под солнцем
    float path=pow(max(dot(normalize(mix(N0,N,.35)),Hh),0.),14.),du=0.; for(int k=0;k<2;k++){ float s9=k==0?.42:1.15; vec2 gq=q*s9+float(k)*7.3,ci=floor(gq),cf=fract(gq)-.5; float h1=fract(sin(dot(ci,vec2(127.1,311.7)))*43758.5453),h2=fract(h1*57.31); float dd=length(cf-vec2(h1-.5,h2-.5)*.6),fw=length(fwidth(gq)); du+=(k==0?1.:.6)*ss(.065+.05*h2+fw*.25,.0,dd)*pow(.5+.5*sin(uT*(1.1+1.9*h2)+h1*44.),7.)*step(.84,h1)*(1.-ss(.25,.9,fw)); }
    colr+=(uSunC*.92+uFoam*.08)*du*1.5*path*(.55+.45*op)*(.3+.7*cl)*(1.-uStorm*.95)*(1.-uNight*.45); }
  #ifdef HERO
  if(uShW>.01){ float sf=length(vP-uRider); if(sf<6.5){ float sh9=mix(1.,shd(vP+N0*.06),1.-ss(1.6,6.5,sf)); colr*=mix(vec3(.48,.58,.68),vec3(1.),sh9); } }
  #endif
  // стена течёт: вода поднимается по ней струями, у подошвы темнее, у губы просвечивает
  if(up>.01){ float fy=vQ.y-uT*(1.8+2.2*up),nrw=exp(-dist*.012),X=vP.x+(texture2D(uN,vec2(vP.x*.013,fy*.021)).r-.5)*16.+vQ.y*.30; float s1=texture2D(uN,vec2(X*.075,fy*.030)).r-.5,s2=texture2D(uN,vec2(X*.24+.3,fy*.085)).r-.5,s3=texture2D(uN,vec2(X*.80+.6,fy*.24)).r-.5; float st=(s1*1.15+s2*.85*nrw+s3*.5*nrw*nrw)*ss(.02,.30,up)*(1.-vK);
    colr*=1.+st*(.26+.24*up); colr=mix(colr,uGlowC*1.02,clamp(ss(.10,.50,st)*(.04+.50*up*up)*(.6+.6*back),0.,.5)); colr=mix(colr,uDeep*.80,ss(.12,.45,-st)*.30*(1.-up)); colr*=1.-.17*ss(.01,.09,up)*(1.-ss(.10,.34,up)); colr+=uSunC*pow(max(dot(normalize(N+T*(s2*.9+s3*.5)),Hh),0.),120.)*.22*nrw*(1.-uStorm*.8)*(1.-uNight*.4); }
  // пена на стене: рисунок тянется вдоль волны
  float web=texture2D(uN,ql*vec2(.052,.017)+nl*.012).g,web2=texture2D(uN,ql*vec2(.19,.075)+nl*.02).g;
  float web3=texture2D(uN,ql*vec2(.62,.31)+nl*.03).g; float nr=exp(-dist*.05); float val=web*.55+web2*.33+c.r*.22+((d.r-.5)*.35+(web3-.5)*.34)*nr;
  float big=texture2D(uN,ql*vec2(.006,.004)).r-.5;
  float amt=up*(.20+.03*vSt+.06*vHo)+up*big*.24+vLp*(.22+.5*vHo)+vBk*.42-uBio*.04-uPl*.03; float thr=1.10-amt,wd=.11+fwidth(val)*1.2; float foam=ss(thr-wd,thr+wd,val)*(.55+.45*nearF)*ss(.0,.04,up+vLp+vBk)*mix(1.,.30+.70*ss(.10,.60,web),up*vSt);
  foam=max(foam,vLp*vHo*ss(.25,.75,c.r+vLp*.45));
  float core9=0.;
  #ifdef HERO
  // ломающийся гребень: пена стекает со стены языками, гуще там, где вал рушится
  { float sm9=(1.-ss(.02,.3,vHo))*ss(.04,.34,vSt)*step(.18,up); /* ниже этой полосы пены не бывает: текстуры там не читаем */ float pk=sm9>.01?crestP(vP.x,uT,uP1):0.; if(sm9>.01&&1.-up<.20+.75*pk){ float n1=texture2D(uN,vec2(vP.x*.017,.31+uT*.008)).r,n2=texture2D(uN,vec2(vP.x*.071+.4,.62+uT*.017)).r;
    float L=.035+(.10+.50*pk)*ss(.30,.66,n1*.55+n2*.45),q9=(1.-up)/L,b9=texture2D(uN,vec2(vP.x*.085,vQ.y*.034)).g*.42+texture2D(uN,vec2(vP.x*.33,vQ.y*.14)).g*.33+texture2D(uN,vec2(vP.x*1.05,vQ.y*.46)).g*.25,h9=ss(.36,.56,texture2D(uN,vec2(vP.x*.62+nn.x*.02,vQ.y*.27)).g*.65+texture2D(uN,vec2(vP.x*.21,vQ.y*.09)).r*.35);
    float e9=q9+(b9-.45)*2.,cf=ss(.86,.46,e9)*mix(h9,1.,ss(.5,.12,q9)*pk); foam=max(foam,cf*sm9*(.42+.58*pk)*(1.-.35*uNight)); core9=ss(.42,.05,e9)*sm9*pk*(.35+.65*h9)*(1.-.5*uNight); } }
  #endif
  // кружево пены, как на большой воде: рваная сеть у подошвы, в ложбинах и языками вверх по стене
  if(uLace>.01){ float l1=texture2D(uN,ql*vec2(.030,.022)+nl*.02).g,l2=texture2D(uN,ql*vec2(.085,.060)-nl*.015+vec2(.0,uT*.006)).g,cell=abs(l1-.5)+abs(l2-.5)*.8,net=1.-ss(.035,.035+.10+fwidth(cell),cell),lp9=ss(.42,.62,texture2D(uN,ql*vec2(.0085,.0062)).r+(1.-up)*.06-ss(.05,.55,up)*.16); foam=max(foam,net*lp9*uLace*.26*(1.-uNight*.75)*ss(.03,.20,up)*(1.-.55*ss(.35,.9,up))*(1.-vK)); }
  // пена открытой воды: барашки в шторм и кружево у берега
  { float w1=texture2D(uN,q*.11+nn*.03).g,w2=texture2D(uN,q2*.043-uT*.003).g,cap=ss(1.02-uStorm*.30,1.22-uStorm*.26,w1*.6+w2*.6+(a.r-.5)*.8+min(vP.y-.4,1.6)*.16*uStorm)*.8; float rn=.5+.5*sin(dep*3.4+uT*.85+a.r*11.),lace=ss(.80,1.06,w1*.62+texture2D(uN,q*.45+nn*.05).g*.42+rn*.22),sh=1.-ss(.15,1.3,dep); foam=max(foam,(1.-up)*max(cap*(1.-ss(.0,.22,up))*step(.01,uStorm+max(uChop-1.1,0.)),sh*lace*.26+(1.-ss(.02,.20,dep+(w1-.5)*.12))*.8)); }
  float mt=ss(.15,.95,a.r*.5+b.r*.45+c.r*.35-.12); vec3 fc=uFoam*mix(.84+.16*df,.55+.8*b.r,uBio)*mix(1.,.45,uNight*(1.-uBio)),mound=uFoam*mix(mix(.60,1.04,mt)*(.86+.16*df),mt*mt*1.1,uBio)*mix(1.,.45,uNight*(1.-uBio));
  { vec3 lt=min(colr*1.22+uFoam*.10,vec3(1.35)); fc=max(fc,lt); mound=max(mound,lt*(.92+.14*mt)); } // пена всегда светлее воды под ней: ночью на светящемся вале она была тёмными кляксами
  colr=mix(colr,fc,clamp(foam,0.,1.)*.9); colr=mix(colr,mound,clamp(max(vK,core9*.9),0.,1.));
  float rd=length(vP-uRider); colr+=uBio*uFoam*exp(-rd*.45)*(.25+.8*web2);
  if(uPl>.01){ // планктон: вспыхивает там, где воду тронули
    vec3 pc=mix(vec3(.04,.62,1.),vec3(.25,1.,.85),b.r); float sp=pow(d.r*c.g,7.)*(.5+.5*sin(uT*4.+d.b*60.));
    colr+=uPl*pc*(rg*(.55+1.5*web2*web2+2.*sp)+foam*(.18+.25*web2)+vK*mt*.7+vLp*.85+thin*pow(web2,4.)*.5+sp*.35*exp(-dist*.03)*(.25+up+rg*2.)+ss(.45,.8,texture2D(uN,q*.008+uT*.0006).r)*.05); colr+=uPl*pc*exp(-rd*.5)*.18*(.4+web3); }
  #ifdef OCEAN
  { float b9=(1.-ss(17.,27.,abs(wp.x)))*(1.-ss(10.,16.,abs(abs(wp.y)-250.))); if(b9>.001)colr=mix(colr,mix(pow(max(texture2D(uSc,suv).rgb,0.),vec3(1./2.2)),colr,ss(.0,.34,th*max(E.y,.05))),b9); } // у пляжа накат рисует сам песок: море подходит к нему мягко, без прямой линии
  #endif
  colr+=mix(uGlowC,vec3(.3,.9,1.),uNight)*call*.42;
  if(uBio>.5){
    float ph=vP.x*.010+ql.y*.035+uT*.35+big*3.; vec3 nb=mix(vec3(.05,.95,1.),vec3(.62,.22,1.),.5+.5*sin(ph)); nb=mix(nb,vec3(1.,.18,.72),ss(.55,1.,sin(ph*.63+1.3))*.8);
    float vein=(pow(web2,5.)*1.1+pow(web3,7.)*nr*.9)*.45,puls=pow(.5+.5*sin(vP.x*.09-uT*3.1+up*2.5),8.); float lum=dot(colr,vec3(.33));
    colr=mix(colr,lum*nb*1.5,clamp(foam+vK,0.,1.)*.75); colr+=nb*(vein*(.20+.85*up)*(1.+1.6*puls)+up*up*.16+vLp*.65)*(1.-vK*.6);
    float sp=pow(d.r*c.g,9.)*(.5+.5*sin(uT*5.+d.b*60.)); colr+=(nb+.4)*sp*3.*exp(-dist*.02); colr+=nb*exp(-rd*.32)*.22; }
  if(uLava>.5){
    float e1=texture2D(uN,ql*vec2(.030,.016)+nl*.018+vec2(uT*.002,0.)).g,e2=texture2D(uN,ql*vec2(.10,.055)+nl*.03).g,ht=e1*.62+e2*.38+(a.r-.5)*.5+up*.16+vLp*.45+vHo*up*.10;
    float hw=.10+fwidth(ht),h1=ss(.60-hw,.80+hw,ht)*(1.-.75*exp(-rd*.16)),h2=ss(.80,1.10,ht); vec3 crust=vec3(.115,.055,.06)*(.45+.9*c.r)*(.55+.9*df)+uSunC*pow(max(dot(N,Hh),0.),40.)*.25;
    vec3 hot=mix(vec3(.62,.07,.015),mix(vec3(1.35,.42,.05),vec3(1.9,1.35,.45),h2),h1); colr=mix(crust,hot,h1*(.9+.1*sin(uT*1.7+a.r*20.))); colr+=vec3(.55,.10,.02)*ss(.35,.7,ht)*.38;
    colr=mix(colr,mix(vec3(.9,.20,.03),vec3(1.9,1.2,.35),mt),clamp(vK,0.,1.)); colr+=vec3(1.,.4,.08)*exp(-rd*.6)*.12; }
  if(uIce>.01){ float ir=ss(70.*uIce,40.*uIce,rd+(b.r-.5)*22.)*uIce; float cr=pow(texture2D(uN,ql*.09).g,7.)+pow(web3,9.)*.6; vec3 ic=mix(vec3(.56,.82,.95),vec3(.93,.99,1.),ss(.3,.8,b.r+up*.3))*(.62+.45*df)+cr*.7+pow(max(dot(N,Hh),0.),60.)*uSunC; colr=mix(colr,mix(ic,rf,fr*.8),ir*.88); }
  if(uWeave>.01){ // мир из нитей: вода расползается на светящиеся волокна
    float wr=ss(140.*uWeave,60.*uWeave,rd)*uWeave; vec2 tq=vec2(vP.x*.42,(up>.01?vQ.y:vP.z)*.42)+nl*.35; vec2 lw=fwidth(tq),wt=min(vec2(.085),lw*1.7+.008),ln=smoothstep(wt+lw,wt*.15,abs(fract(tq)-.5)); float th2=max(ln.x*.55,ln.y)*exp(-dist*.010); vec3 tc=mix(vec3(1.,.36,.62),vec3(1.,.86,.52),.5+.5*sin(vP.x*.07+uT*2.+vQ.y*.1)); colr=mix(colr,colr*.30+vec3(.05,.01,.07),wr*.85)+tc*th2*wr*(1.1+.7*sin(uT*5.+vP.x*.3)); }

  #ifdef HERO
  ${FIELD_GLSL}
  // пятна на стене: лёд, огонь, разряд, ветер, течение, предупреждающий круг. Номер вида = uPb.x
  for(int i=0;i<${PN};i++){ float ty=uPb[i].x; if(ty<.5)continue; vec4 A=uPa[i],Q=uPb[i];
    if(ty>5.5){ float dd=length(vP-A.xyz),rg2=exp(-pow((dd-A.w)*2.3,2.))+.7*exp(-pow((dd-A.w*Q.z)*2.8,2.))+.14*(1.-ss(A.w*.92,A.w,dd)); vec3 rc=Q.w<1.5?vec3(.62,.92,1.):Q.w<2.5?vec3(1.5,.50,.10):Q.w<3.5?vec3(.60,.80,2.):Q.w<4.5?vec3(.45,1.,1.15):vec3(1.35,.95,.42); colr=mix(colr,rc,clamp(rg2*Q.y,0.,.8)*ss(.0,.13,vV)*(1.-ss(.93,1.,vV))); continue; }
    float nz=texture2D(uN,ql*.045).r-.5,mx=ss(A.x-1.5,A.x+2.5,vP.x+nz*5.)*(1.-ss(A.y-2.5,A.y+1.5,vP.x+nz*5.)),m=mx*(1.-ss(A.w*.70,A.w,abs(vV-A.z)+nz*.07))*Q.y; if(m<.004)continue; float ed=ss(.10,.45,m)*(1.-ss(.5,.95,m));
    if(ty<1.5){ float cr=pow(texture2D(uN,ql*.09).g,7.)+pow(web3,9.)*.6; float fz=texture2D(uN,ql*vec2(.012,.05)).r; vec3 ic=mix(vec3(.16,.56,.86),vec3(.62,.92,1.05),ss(.30,.72,b.r*.6+fz*.5+up*.2))*(.74+.42*df)+vec3(.55,.85,1.)*cr*.30+pow(max(dot(N,Hh),0.),40.)*uSunC*1.3+vec3(.6,.95,1.1)*ed*.5; colr=mix(colr,mix(ic,rf,fr*.35),clamp(m*1.5,0.,.95)); }
    else if(ty<2.5){ float e1=texture2D(uN,ql*.05+vec2(-uT*.22,uT*.02)).g,e2=texture2D(uN,ql*vec2(.16,.13)+vec2(-uT*.45,0.)).g,hh=e1*.6+e2*.5+m*.22; vec3 hot=mix(vec3(.80,.12,.02),mix(vec3(1.7,.55,.07),vec3(2.2,1.7,.7),ss(.92,1.15,hh)),ss(.55,.9,hh)); colr=mix(colr,colr*.35+hot*ss(.40,.78,hh),m); }
    else if(ty<3.5){ float tk=floor(uT*15.); vec2 jt=vec2(fract(tk*.37),fract(tk*.71)); float l1=abs(texture2D(uN,ql*vec2(.035,.04)+jt).r-.5),l2=abs(texture2D(uN,ql*vec2(.11,.12)-jt).r-.5); colr=mix(colr,colr*.6+vec3(.02,.10,.24),m*.7)+vec3(.55,.92,2.1)*(exp(-l1*75.)*1.5+exp(-l2*60.)*.6)*m*(.6+.7*fract(tk*.618)); }
    else if(ty<4.5){ float w1=texture2D(uN,vec2(ql.x*.022-uT*.9,ql.y*.17+ql.x*.03)).g; colr=mix(colr,uFoam*1.04,m*ss(.48,.80,w1)*.8); }
    else { float s1=texture2D(uN,vec2(ql.x*.018-uT*.42,ql.y*.11)).g,s2=texture2D(uN,vec2(ql.x*.05-uT*.9,ql.y*.30)).g,li=ss(.62,.92,s1*.7+s2*.45),cv9=fract((vP.x+abs(vV-A.z)/A.w*3.4)*.105-uT*1.25),ch9=ss(.0,.10,cv9)*(1.-ss(.16,.34,cv9)); vec3 gc=Q.w<.5?uGlowC:Q.w<1.5?vec3(.40,.42,1.25):vec3(.30,.12,.55);colr=mix(colr,mix(uMid,gc,Q.w<.5?.45:.7),m*(Q.w<.5?.34:.40))+gc*(li*(Q.w<.5?.16:.36)+ch9*(Q.w<.5?.34:0.))*m; }
  }
  #endif
  ${GLOW_GLSL}
  colr+=uVolc*(1.-uLava)*vec3(1.,.30,.07)*pow(b.g,5.)*ss(.45,.7,a.r)*(.15+face)*.35;
  colr+=uFlash*.10; gl_FragColor=${lin('haze(colr,E,dist)')};
}`;

const NOP = [], val = (v) => ({ value: v }), v4 = () => new THREE.Vector4(), v2 = () => new THREE.Vector2(-1e5, -1e5 + 40);
export function createWater(scene, U) {
  const heroGeo = (nb, nf, r0, r1, r2) => {
    const NX = nb + nf, rows = []; for (let j = 0; j < r0; j++) { const t = j / r0; rows.push(VF * (1 - (1 - t) ** 1.25)); } for (let j = 0; j <= r1; j++) rows.push(VF + (VL - VF) * j / r1); for (let j = 1; j <= r2; j++) rows.push(VL + (1 - VL) * (j / r2) ** 1.35);
    const NV = rows.length, pos = new Float32Array(NX * NV * 3), idx = new Uint32Array((NX - 1) * (NV - 1) * 6); let k = 0;
    for (let i = 0; i < NX; i++) { let x; if (i < nb) { const u = (nb - i) / nb; x = -(70 * u + 1330 * u ** 4); } else { const u = (i - nb) / (nf - 1); x = 110 * u + 1290 * u ** 4; }
      for (let j = 0; j < NV; j++) { pos.set([x, rows[j], 0], (i * NV + j) * 3); if (i < NX - 1 && j < NV - 1) { const a = i * NV + j, b = a + NV; idx[k++] = a; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1; idx[k++] = a + 1; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
  };
  const gHi = heroGeo(120, 220, 28, 104, 48), gLo = heroGeo(64, 116, 14, 44, 26);
  const HERO_VERT = /* glsl */`
    ${GLSL_SEA}${GLSL_WAVE}
    uniform float uX,uDentT; uniform vec4 uDent; uniform sampler2D uN; ${VARY}
    void main(){
      float x=uX+position.x,v=position.y; float e=.003,a=min(v+e,1.),b=max(v-e,0.); if(v<=VL&&a>VL)a=VL; if(v>VL&&b<VL)b=VL;
      col(x+.6); vec3 pr=pt(x+.6,v); col(x-.6); vec3 pl=pt(x-.6,v); col(x); vec3 p=pt(x,v); float H=gH,W=gW,k=gk,g=uGrow,b0=gb; vHo=min(gh,1.); vSt=gst;
      vec3 tv=pt(x,a)-pt(x,b),tx=pr-pl; vec3 n=normalize(cross(tx,tv)); { float cr=exp(-pow((v-VL)/.05,2.))*(1.-ss(.05,.5,vHo))*.6; n=normalize(mix(n,normalize(vec3(n.x,1.,0.)),cr)); }
      float s; if(v<VF){float u=1.-v/VF,o=u*.35+.65*u*u*u;s=mix(-W,-gEf,o);} else if(v<VL)s=-W+(v-VF)/(VL-VF)*(W+.9*H);
      else{float q=(v-VL)/(1.-VL);s=mix(.9*H,gEb,q*.3+.7*q*q);}
      vQ=vec2(x,s-uZ-b0); float th=smoothstep(VF-.04,VF+.10,v);
      vUp=(v<VL?clamp((v-VF)/(VL-VF),0.,1.):1.-ss(VL+.02,VL+.13,v))*g*ss(.6,3.,H); vLp=exp(-abs(v-VL)*60.)*g*ss(1.,4.,H);
      vK=k*th*(1.-smoothstep(.84,.95,v))*ss(.3,2.,H); vBk=v>VL&&uHol>0.?ss(6.,-14.,x-uCurl)*uBrk*(1.-ss(VL+.05,.97,v))*ss(uXp-170.,uXp-60.,x)*g*ss(.3,2.,H):0.;
      vec4 t1=textureLod(uN,vec2(x*.013,(s-uZ)*.013),0.),t2=textureLod(uN,vec2(x*.05+uT*.03,(s-uZ)*.05-uT*.05),0.),t3=textureLod(uN,vec2(x*.14-uT*.05,(s-uZ)*.14-uT*.1),1.);
      p+=n*vK*((t1.r-.45)*uH0*.55+(t2.r-.45)*uH0*.45+(t3.r-.45)*uH0*.14); n=normalize(n+vK*vec3(t2.b-.5,.0,t2.a-.5)*2.2);
      if(uDent.w>.01){ // вода прогибается под ударом и отдаёт его кольцом
        vec3 q=p-uDent.xyz; float d=length(q)+.001; if(d<14.){ float A=uDent.w,t=uDentT,k=A*exp(-t*5.)*sin(t*15.),R=d-.8-t*8.,B=A*.42*exp(-t*2.8)*min(t*9.,1.),g1=exp(-d*d*.26),g2=exp(-R*R*1.5);
          p+=n*(-k*g1+B*g2); n=normalize(n-q/d*(k*g1*.52*d-B*g2*3.*R)); } }
      vP=p; vNn=n; vV=v; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`;
  const dmA = new Float32Array(DN * SLOTS * 4); for (let i = 0; i < DN * SLOTS; i++) dmA.set([1, -1, 0, 0], i * 4); const dm = new THREE.DataTexture(dmA, DN, SLOTS, THREE.RGBAFormat, THREE.FloatType); dm.needsUpdate = true; const DM = val(dm), FL = val(null);
  const heroes = Array.from({ length: SLOTS }, (_, i) => {
    const u = { ...U, uH0: val(6), uCurl: val(0), uHol: val(1), uTl: val(18), uXp: val(0), uL: val(700), uGrow: val(0), uBrk: val(0), uAmp: val(1), uWs: val(1.5), uWb: val(2.5), uTr: val(18), uZ: val(0), uEf: val(50), uEb: val(50), uP1: val(0), uBend: val(v4()), uShf: val([0, 1, 2].map(() => new THREE.Vector3())), uSeg: val(new THREE.Vector2(0, -1)), uFlo: val(0), uPa: val(Array.from({ length: PN }, v4)), uPb: val(Array.from({ length: PN }, v4)), uTubes: val(Array.from({ length: MAXS }, v2)), uRamps: val(Array.from({ length: MAXS }, v2)), uDM: DM, uDx: val(new THREE.Vector3(-512, DS, 0)), uRow: val(i), uLn: val(-1), uFl: FL };
    const m = new THREE.Mesh(i ? gLo : gHi, new THREE.ShaderMaterial({ defines: { HERO: 1 }, uniforms: u, side: THREE.DoubleSide, vertexShader: HERO_VERT, fragmentShader: GLSL_SS + `uniform float uChop,uLn,uWb,uP1;${GLSL_CREST}uniform sampler2D uFl;uniform vec2 uSeg;uniform vec4 uPa[${PN}],uPb[${PN}];` + FRAG }));
    m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return { m, u };
  });
  const OU = { ...U, uB: val(Array.from({ length: SLOTS }, v4)), uBb: val(Array.from({ length: SLOTS }, v4)), uBe: val(Array.from({ length: SLOTS }, v4)), uBs: val(Array.from({ length: SLOTS * 3 }, () => new THREE.Vector3())), uO: val(Array.from({ length: SLOTS }, v4)), uOb: val(Array.from({ length: SLOTS }, v4)), uOs: val(Array.from({ length: SLOTS }, () => 1)), uDM: DM, uBd: val(Array.from({ length: SLOTS }, v4)), uC: val(new THREE.Vector2()) };
  { const NR = 210, NA = 288, pos = new Float32Array((NR + 1) * (NA + 1) * 3), idx = []; let k = 0; for (let i = 0; i <= NR; i++) { const r = 1.3 * (Math.exp(i * 0.0365) - 1); for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2; pos[k++] = Math.cos(a) * r; pos[k++] = 0; pos[k++] = Math.sin(a) * r; if (i < NR && j < NA) { const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    var ocean = new THREE.Mesh(g, new THREE.ShaderMaterial({ defines: { OCEAN: 1 }, uniforms: OU, side: THREE.DoubleSide,
      vertexShader: `${GLSL_SEA} uniform vec4 uO[${SLOTS}],uOb[${SLOTS}]; uniform float uOs[${SLOTS}]; uniform vec2 uC; ${VARY}
        float hgt(vec2 p){float h=amb(p);for(int i=0;i<${SLOTS};i++){if(uO[i].y<=0.)continue;float e=(p.y-uO[i].x-bendF(uOb[i],uO[i].z,p.x))/(.8*uOs[i]);h+=uO[i].y*envF(uO[i].z,uO[i].w,p.x)*exp(-e*e);}return h;}
        void main(){vec2 p=uC+position.xz;float h=hgt(p),e=.4+length(position)*.004;vNn=normalize(vec3(hgt(p-vec2(e,0.))-hgt(p+vec2(e,0.)),2.*e,hgt(p-vec2(0.,e))-hgt(p+vec2(0.,e))));vP=vec3(p.x,h,p.y);vQ=vec2(p.x,-p.y);vUp=vK=vHo=vSt=vLp=vBk=vV=0.;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader: `${GLSL_SS} uniform float uChop; uniform vec4 uB[${SLOTS}],uBb[${SLOTS}],uBe[${SLOTS}]; uniform vec3 uBs[${SLOTS * 3}]; uniform vec4 uBd[${SLOTS}]; uniform sampler2D uDM; float bendF(vec4 b,float xp,float x){float d=x-xp;return b.x*sin(x*.011+b.y)+b.z*sin(x*.027+b.w)-5e-5*min(d*d,1e6);}` + FRAG }));
    ocean.frustumCulled = false; ocean.layers.set(1); scene.add(ocean); }
  const setHero = (h, w) => { const u = h.u; h.m.visible = true; u.uH0.value = w.H0; u.uCurl.value = w.curl; u.uHol.value = w.hol; u.uTl.value = w.tl; u.uXp.value = w.xp; u.uL.value = w.L; u.uGrow.value = w.grow; u.uBrk.value = w.brk; u.uAmp.value = w.amp; u.uZ.value = w.Z; u.uEf.value = w.Ef; u.uEb.value = w.Eb; u.uWs.value = w.ws || 1.5; u.uWb.value = w.wb || 2.5; u.uTr.value = w.tr || 18; u.uP1.value = w.p1; u.uBend.value.set(w.A1, w.p1, w.A2, w.p2); { const row = u.uRow.value * DN * 4, bd = OU.uBd.value[u.uRow.value]; u.uLn.value = w.pr ? w.lane + 2 : -1; if (w.pr) { const p = w.pr, i0 = Math.max(0, Math.min(p.n - DN, Math.floor((U.uX.value - 200 - p.x0) / 8))); for (let i = 0, k = row; i < DN; i++, k += 4) { dmA[k] = p.h[i0 + i]; dmA[k + 1] = p.st[i0 + i]; dmA[k + 2] = p.dz[i0 + i]; } u.uDx.value.set(p.x0 + i0 * 8, 8, 0); bd.set(p.x0 + i0 * 8, 8, 1, 0); dm.needsUpdate = true; h.dm = true; } else if (w.dm) { for (let i = 0, k = row; i < DN; i++, k += 4) { dmA[k] = w.dm[i]; dmA[k + 1] = -1; dmA[k + 2] = 0; } u.uDx.value.set(w.dx0, DS, 0); bd.z = 0; dm.needsUpdate = true; h.dm = true; } else if (h.dm !== false) { for (let i = 0, k = row; i < DN; i++, k += 4) { dmA[k] = 1; dmA[k + 1] = -1; dmA[k + 2] = 0; } bd.z = 0; dm.needsUpdate = true; h.dm = false; } }
    { const P = w.pat || NOP; for (let i = 0; i < PN; i++) { const p = P[i], b = u.uPb.value[i]; if (!p) { b.x = 0; continue; } u.uPa.value[i].set(p.a, p.b, p.c, p.d); b.set(p.fc ? 0 : p.ty, p.k, p.e || 0, p.s || 0); } }
    u.uFlo.value = w.flo; w.seg ? u.uSeg.value.set(w.seg[0], w.seg[1]) : u.uSeg.value.set(0, -1); for (let i = 0; i < 3; i++) { const s = w.shf && w.shf[i]; s ? u.uShf.value[i].set(s[0], s[1], s[2]) : u.uShf.value[i].set(0, 0, 1); }
    for (let i = 0; i < MAXS; i++) { const a = w.tubes[i], b = w.ramps[i]; u.uTubes.value[i].set(a ? a.x0 : -1e5, a ? a.x1 : -1e5 + 40); u.uRamps.value[i].set(b ? b.x0 : -1e5, b ? b.x1 : -1e5 + 40); } };
  return { heroes, OU, setHero, ocean, FL };
}

// Рябь и планктон на пятачке 48 м вокруг серфера: R высота, G скорость, B свечение
export function createRipple(U) {
  const N = 256, S = 48, o = { type: THREE.HalfFloatType, depthBuffer: false }, rt = [new THREE.WebGLRenderTarget(N, N, o), new THREE.WebGLRenderTarget(N, N, o)], MAX = 12, sp = Array.from({ length: MAX }, v4), gl = new Float32Array(MAX), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  const u = { t: val(null), uSh: val(new THREE.Vector2()), uS: val(sp), uG: val(gl), uK: val(0) }, q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 vU;uniform sampler2D t;uniform vec2 uSh;uniform vec4 uS[${MAX}];uniform float uG[${MAX}];uniform int uK;void main(){vec2 q=vU+uSh,p=vec2(1./${N}.,0.);vec4 c=texture2D(t,q);float m=(texture2D(t,q+p).r+texture2D(t,q-p).r+texture2D(t,q+p.yx).r+texture2D(t,q-p.yx).r)*.25,gb=(texture2D(t,q+p*1.5).b+texture2D(t,q-p*1.5).b+texture2D(t,q+p.yx*1.5).b+texture2D(t,q-p.yx*1.5).b)*.25;c.g+=(m-c.r)*.62;c.g*=.988;c.r=(c.r+c.g)*.994;c.b=mix(c.b,gb,.10)*.985;
      for(int i=0;i<uK;i++){float d=length(vU-uS[i].xy)/uS[i].z,g=exp(-d*d);c.g+=g*uS[i].w;c.b=min(1.6,max(c.b,g*uG[i]));} vec2 e=abs(vU-.5);float f=smoothstep(.5,.44,max(e.x,e.y));if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)c=vec4(0.);gl_FragColor=vec4(clamp(c.rg,-1.5,1.5)*f,c.b*f,1.);}` }));
  q.frustumCulled = false; sc.add(q); let cx = 0, cz = 0, acc = 0, k = 0, i = 0, first = true;
  return {
    splat(X, Z, r, s, g = 0) { if (k >= MAX) return; sp[k].set((X - cx) / S + 0.5, (Z - cz) / S + 0.5, r / S, s); gl[k++] = g; },
    step(R, dt, X, Z) {
      acc = Math.min(acc + dt, 0.05); if (acc < 1 / 60 && !first) return; const p = S / N, nx = Math.round(X / p) * p, nz = Math.round(Z / p) * p; if (first) { first = false; for (const t of rt) { R.setRenderTarget(t); R.clear(); } }
      let dx = (nx - cx) / S, dz = (nz - cz) / S; for (let j = 0; j < k; j++) { sp[j].x -= dx; sp[j].y -= dz; } u.uK.value = k;
      while (acc >= 1 / 60) { acc -= 1 / 60; u.t.value = rt[i].texture; u.uSh.value.set(dx, dz); dx = dz = 0; R.setRenderTarget(rt[1 - i]); R.render(sc, cam); i = 1 - i; u.uK.value = 0; } R.setRenderTarget(null);
      cx = nx; cz = nz; k = 0; U.uRip.value = rt[i].texture; U.uRipC.value.set(cx, cz, 1 / S, 1);
    },
  };
}
