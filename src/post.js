// Кадр: снимок сцены без воды → вся сцена → свечение → лучи солнца → тон. Под водой ещё и столбы света.
import * as THREE from '../vendor/three.module.js';
import { fr } from './wave.js';

export function createPost(renderer, U) {
  const HF = THREE.HalfFloatType, val = (v) => ({ value: v }); U.uEp ||= val(new THREE.Vector4(0, 0, 0, 0)); U.uEc ||= val(new THREE.Vector3(1, 1, 1)); U.uEs ||= val(new THREE.Vector2(0.5, 0.5)); U.uFl ||= val(new THREE.Vector4(0, 0, 0, 0)); U.uFp ||= val(new THREE.Vector2(0.5, 0.5)); const rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4 }), pre = new THREE.WebGLRenderTarget(4, 4, { type: HF }), a = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), b = a.clone(), ray = a.clone(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  pre.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); U.uSc.value = pre.texture; U.uSd.value = pre.depthTexture; renderer.shadowMap.autoUpdate = false;
  const mk = (frag, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;' + frag });
  const br = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(t,vU+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.5,l),1.);}', { t: val(rt.texture), p: val(new THREE.Vector2()) });
  const bl = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vU).rgb*.1964;c+=(texture2D(t,vU+d*1.41).rgb+texture2D(t,vU-d*1.41).rgb)*.2969;c+=(texture2D(t,vU+d*3.29).rgb+texture2D(t,vU-d*3.29).rgb)*.0945;c+=(texture2D(t,vU+d*5.2).rgb+texture2D(t,vU-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}', { t: val(null), d: val(new THREE.Vector2()) });
  const GH = 'float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
  // лучи: над водой от солнца по небу, под водой столбы света, считаются по глубине сцены
  const rays = mk(`uniform sampler2D t,uN;uniform highp sampler2D uSd;uniform vec3 uHz,uS2,uCp,uSun,uGlowC,uSunC;uniform vec4 uFr;uniform mat4 uIv;uniform float uU,uK,uT,uNight,uStorm;${GH}
    void main(){vec3 c=vec3(0.);float j=h(gl_FragCoord.xy);
      if(uU<.5){if(uK>.001){vec2 d=(uS2.xy-vU)/20.,q=vU+d*j;float w=1.;for(int i=0;i<20;i++){float sk=step(.99999,texture2D(uSd,q).r)*step(0.,dot(vec3(q,1.),uHz));vec3 s=min(texture2D(t,q).rgb,vec3(2.2));c+=s*sk*w*smoothstep(.35,1.3,max(s.r,max(s.g,s.b)));w*=.93;q+=d;}c*=uK/11.;}}
      else{vec4 p=uIv*vec4(vU*2.-1.,texture2D(uSd,vU).r*2.-1.,1.);vec3 v=p.xyz/p.w-uCp;float L=min(length(v),38.);v=normalize(v);if(v.y>.001)L=min(L,-uCp.y/v.y);float st=L/14.;for(int i=0;i<14;i++){float s=(float(i)+j)*st;vec3 q=uCp+v*s;vec2 o=q.xz-uSun.xz/max(uSun.y,.25)*q.y;o=vec2(uFr.x*o.x-uFr.y*o.y+uFr.z,uFr.y*o.x+uFr.x*o.y+uFr.w);float n=texture2D(uN,o*.021+uT*.0022).g*texture2D(uN,o*.034-uT*.0031).g;c+=pow(n*1.75,3.2)*exp(-s*.045)*exp(q.y*.035);}
        c*=st*.075*(uGlowC*vec3(.62,.50,.92)+uSunC*vec3(.34,.32,.56))*(1.-uStorm*.8)*(1.-uNight*.72)*(.6+.8*pow(max(dot(v,uSun),0.),3.));}
      gl_FragColor=vec4(c,1.);}`, { t: val(pre.texture), uN: U.uN, uSd: U.uSd, uS2: val(new THREE.Vector3()), uHz: val(new THREE.Vector3(0, 0, 1)), uCp: val(new THREE.Vector3()), uSun: U.uSunD, uGlowC: U.uGlowC, uSunC: U.uSunC, uFr: U.uFr, uIv: val(new THREE.Matrix4()), uU: U.uUnder, uK: val(0), uT: U.uT, uNight: U.uNight, uStorm: U.uStorm });
  const fin = mk(`uniform sampler2D t,g,ry;uniform float uT,uU,uA,uHush;uniform vec4 uEp;uniform vec3 uEc;uniform vec2 uEs,uFp;uniform vec4 uFl;${GH}
    void main(){vec2 u=vU;if(uU>.5)u+=vec2(sin(vU.y*14.+uT*1.7),cos(vU.x*11.+uT*1.3))*.0022;vec3 c=texture2D(t,u).rgb;{vec2 e=1./vec2(textureSize(t,0));vec3 a=min(texture2D(t,u+vec2(e.x,0.)).rgb,vec3(2.)),b=min(texture2D(t,u-vec2(e.x,0.)).rgb,vec3(2.)),d=min(texture2D(t,u+vec2(0.,e.y)).rgb,vec3(2.)),f=min(texture2D(t,u-vec2(0.,e.y)).rgb,vec3(2.)),lo=min(min(a,b),min(d,f)),hi=max(max(a,b),max(d,f));c=clamp(c+(c*4.-a-b-d-f)*.16,min(lo,c)*.92,max(hi,c)*1.05);}if(uEp.y>.004){vec2 v9=(uEs-vU)*.12*uEp.y;for(int i=1;i<14;i++)c+=texture2D(t,u+v9*(float(i)+h(gl_FragCoord.xy)-.5)/13.).rgb;c/=14.;}c+=texture2D(g,u).rgb*(.55-.3*uEp.y)+texture2D(ry,u).rgb;c=mix(c,1.-exp(-c*1.25),smoothstep(.7,1.6,max(c.r,max(c.g,c.b))));
    c=pow(max(c,0.),vec3(1./2.2));vec2 q=(vU-.5)*vec2(uA,1.);float r=length(q);if(uHush>.01){float l=dot(c,vec3(.3,.55,.15));c=mix(c,mix(vec3(l),c,.35)*vec3(.92,1.,.96),uHush*smoothstep(.12,.55,r));}
    if(uEp.x+uEp.y+uEp.z+uEp.w>.003){vec2 e=(vU-uEs)*vec2(uA,1.);float R9=length(e),L=exp(-R9*R9*4.5),l=dot(c,vec3(.3,.55,.15)),b9=smoothstep(.72,1.,max(c.r,max(c.g,c.b)));vec3 tn=uEc/max(.001,max(uEc.r,max(uEc.g,uEc.b)));
      vec3 dk=mix(c,vec3(l),.45)*(.16+.34*tn)+tn*.035;c=mix(c,mix(dk,c,max(b9*.85,L*.45)),uEp.x);
      if(uEp.y>.01){float a9=atan(e.y,e.x)*24.,ln=h(vec2(floor(a9)*7.,3.))*.6+.4*h(vec2(floor(a9*2.3)*5.,9.));c+=tn*smoothstep(.70,.98,ln)*smoothstep(.28,.95,R9)*uEp.y*.5;c=mix(c,vec3(1.)-(vec3(1.)-c)*(1.-tn*.35),uEp.y*exp(-R9*R9*22.)*.5);}
      if(uEp.w>.01)c+=tn*(exp(-abs(e.y)*150.)*exp(-abs(e.x)*2.6)*.8+exp(-R9*9.)*.25)*uEp.w;if(uEp.z>.5)c=tn*(exp(-abs(e.y)*300.)*exp(-abs(e.x)*1.5)+exp(-R9*46.)*2.);}
    if(uFl.x+uFl.y>.004){vec2 e=(vU-uFp)*vec2(uA,1.);float R9=length(e),l=dot(c,vec3(.3,.55,.15)),a9=atan(e.y,e.x);float s9=floor(uFl.z*15.),n1=h(vec2(floor(a9*31.),s9)),n2=h(vec2(floor(a9*83.),s9+7.));float far9=smoothstep(.16,.62,R9);
      float ln=max(smoothstep(.80,.97,n1),.7*smoothstep(.86,.98,n2))*smoothstep(.40+.22*n2,1.05,R9);c=mix(c,mix(vec3(l),c,.42),uFl.x*far9*.85);c*=1.-.20*uFl.x*far9;c=mix(c,vec3(.97,.98,1.),ln*uFl.x*.55);
      if(uFl.y>.004){float lo=smoothstep(.36,.43,l*(.62+.38*smoothstep(.03,.2,R9))+(h(gl_FragCoord.xy)-.5)*.05),hi=smoothstep(.74,.80,l);float hatch=step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)*.125));float b9=lo*(hi+(1.-hi)*(.62+.38*hatch));b9=mix(b9,1.-b9,smoothstep(.9,1.,uFl.y));b9=mix(b9,0.,ln*step(.62,b9));c=mix(c,vec3(b9),smoothstep(0.,.35,uFl.y));}}
    c=mix(c,c*c*(3.-2.*c),.16);c*=1.-.20*smoothstep(.45,1.15,r);if(uU>.5)c*=1.-.34*smoothstep(.3,1.05,r);c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: val(rt.texture), g: val(a.texture), ry: val(ray.texture), uT: val(0), uU: U.uUnder, uA: val(1.6), uHush: U.uHush, uEp: U.uEp, uEc: U.uEc, uEs: U.uEs, uFl: U.uFl, uFp: U.uFp });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); }, s = new THREE.Vector3(); void fr;
  return {
    get rt() { return rt; },
    pre, scale: 0.6,
    // слабая карта: сглаживание дешевле, снимок под водой мельче
    low(on) { const n = on ? 2 : 4; if (rt.samples === n) return; rt.dispose(); rt.samples = n; this.scale = on ? 0.45 : 0.6; },
    size(w, h) { rt.setSize(w, h); pre.setSize(Math.max(1, Math.round(w * this.scale)), Math.max(1, Math.round(h * this.scale))); for (const q of [a, b, ray]) q.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); br.uniforms.p.value.set(1 / w, 1 / h); fin.uniforms.uA.value = w / h; U.uRes.value.set(1 / w, 1 / h); },
    render(scene, camera, t, to = null) {
      camera.updateMatrixWorld(); U.uNF.value.set(camera.near, camera.far); renderer.shadowMap.needsUpdate = true;
      camera.layers.set(0); renderer.setRenderTarget(pre); renderer.render(scene, camera); camera.layers.enable(1); camera.layers.enable(2);
      renderer.setRenderTarget(rt); renderer.render(scene, camera); pass(br, a); for (let i = 0; i < 2; i++) { const k = 1 + i * 1.4; bl.uniforms.t.value = a.texture; bl.uniforms.d.value.set(k / a.width, 0); pass(bl, b); bl.uniforms.t.value = b.texture; bl.uniforms.d.value.set(0, k / a.height); pass(bl, a); }
      const u = rays.uniforms; s.copy(U.uSunD.value).multiplyScalar(1000).add(camera.position).project(camera); const on = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.hypot(s.x, s.y) - 1) / 0.7) : 0; u.uS2.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, 0); u.uK.value = on * 0.42 * (U.rayK?.value ?? 1) * (1 - U.uNight.value * 0.6) * (1 - U.uStorm.value); { const e = camera.matrixWorld.elements, h = Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1), w = h * camera.aspect; u.uHz.value.set(2 * w * e[1], 2 * h * e[5], -w * e[1] - h * e[5] - e[9]); } /* лучи берём только с неба выше горизонта */ u.uCp.value.copy(camera.position); u.uIv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); pass(rays, ray); bl.uniforms.t.value = ray.texture; bl.uniforms.d.value.set(1 / a.width, 0); pass(bl, b); bl.uniforms.t.value = b.texture; bl.uniforms.d.value.set(0, 1 / a.height); pass(bl, ray);
      fin.uniforms.uT.value = t; pass(fin, to);
    },
  };
}
