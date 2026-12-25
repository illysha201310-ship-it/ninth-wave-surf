// Кадр: снимок сцены без воды → вся сцена → свечение → лучи солнца → тон. Под водой ещё и столбы света.
import * as THREE from '../vendor/three.module.js';
import { fr } from './wave.js';

export function createPost(renderer, U) {
  const HF = THREE.HalfFloatType, val = (v) => ({ value: v }), rt = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 4 }), pre = new THREE.WebGLRenderTarget(4, 4, { type: HF }), a = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), b = a.clone(), ray = a.clone(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  pre.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); U.uSc.value = pre.texture; U.uSd.value = pre.depthTexture; renderer.shadowMap.autoUpdate = false;
  const mk = (frag, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vU;' + frag });
  const br = mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(t,vU+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.5,l),1.);}', { t: val(rt.texture), p: val(new THREE.Vector2()) });
  const bl = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vU).rgb*.1964;c+=(texture2D(t,vU+d*1.41).rgb+texture2D(t,vU-d*1.41).rgb)*.2969;c+=(texture2D(t,vU+d*3.29).rgb+texture2D(t,vU-d*3.29).rgb)*.0945;c+=(texture2D(t,vU+d*5.2).rgb+texture2D(t,vU-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}', { t: val(null), d: val(new THREE.Vector2()) });
  const GH = 'float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
  // лучи: над водой от солнца по небу, под водой столбы света, считаются по глубине сцены
  const rays = mk(`uniform sampler2D t,uN;uniform highp sampler2D uSd;uniform vec3 uS2,uCp,uSun,uGlowC,uSunC;uniform vec4 uFr;uniform mat4 uIv;uniform float uU,uK,uT,uNight,uStorm;${GH}
    void main(){vec3 c=vec3(0.);float j=h(gl_FragCoord.xy);
      if(uU<.5){if(uK>.001){vec2 d=(uS2.xy-vU)/20.,q=vU+d*j;float w=1.;for(int i=0;i<20;i++){float sk=step(.99999,texture2D(uSd,q).r);vec3 s=min(texture2D(t,q).rgb,vec3(2.2));c+=s*sk*w*smoothstep(.35,1.3,max(s.r,max(s.g,s.b)));w*=.93;q+=d;}c*=uK/11.;}}
      else{vec4 p=uIv*vec4(vU*2.-1.,texture2D(uSd,vU).r*2.-1.,1.);vec3 v=p.xyz/p.w-uCp;float L=min(length(v),38.);v=normalize(v);if(v.y>.001)L=min(L,-uCp.y/v.y);float st=L/14.;for(int i=0;i<14;i++){float s=(float(i)+j)*st;vec3 q=uCp+v*s;vec2 o=q.xz-uSun.xz/max(uSun.y,.25)*q.y;o=vec2(uFr.x*o.x-uFr.y*o.y+uFr.z,uFr.y*o.x+uFr.x*o.y+uFr.w);float n=texture2D(uN,o*.021+uT*.0022).g*texture2D(uN,o*.034-uT*.0031).g;c+=pow(n*1.75,3.2)*exp(-s*.045)*exp(q.y*.035);}
        c*=st*.075*(uGlowC*vec3(.62,.50,.92)+uSunC*vec3(.34,.32,.56))*(1.-uStorm*.8)*(1.-uNight*.72)*(.6+.8*pow(max(dot(v,uSun),0.),3.));}
      gl_FragColor=vec4(c,1.);}`, { t: val(pre.texture), uN: U.uN, uSd: U.uSd, uS2: val(new THREE.Vector3()), uCp: val(new THREE.Vector3()), uSun: U.uSunD, uGlowC: U.uGlowC, uSunC: U.uSunC, uFr: U.uFr, uIv: val(new THREE.Matrix4()), uU: U.uUnder, uK: val(0), uT: U.uT, uNight: U.uNight, uStorm: U.uStorm });
  const fin = mk(`uniform sampler2D t,g,ry;uniform float uT,uU,uA,uHush;${GH}
    void main(){vec2 u=vU;if(uU>.5)u+=vec2(sin(vU.y*14.+uT*1.7),cos(vU.x*11.+uT*1.3))*.0022;vec3 c=texture2D(t,u).rgb+texture2D(g,u).rgb*.55+texture2D(ry,u).rgb;c=mix(c,1.-exp(-c*1.25),smoothstep(.7,1.6,max(c.r,max(c.g,c.b))));
    c=pow(max(c,0.),vec3(1./2.2));vec2 q=(vU-.5)*vec2(uA,1.);float r=length(q);if(uHush>.01){float l=dot(c,vec3(.3,.55,.15));c=mix(c,mix(vec3(l),c,.35)*vec3(.92,1.,.96),uHush*smoothstep(.12,.55,r));}
    c=mix(c,c*c*(3.-2.*c),.16);c*=1.-.20*smoothstep(.45,1.15,r);if(uU>.5)c*=1.-.34*smoothstep(.3,1.05,r);c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: val(rt.texture), g: val(a.texture), ry: val(ray.texture), uT: val(0), uU: U.uUnder, uA: val(1.6), uHush: U.uHush });
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); }, s = new THREE.Vector3(); void fr;
  return {
    get rt() { return rt; },
    pre, scale: 0.6,
    size(w, h) { rt.setSize(w, h); pre.setSize(Math.max(1, Math.round(w * this.scale)), Math.max(1, Math.round(h * this.scale))); for (const q of [a, b, ray]) q.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); br.uniforms.p.value.set(1 / w, 1 / h); fin.uniforms.uA.value = w / h; U.uRes.value.set(1 / w, 1 / h); },
    render(scene, camera, t) {
      camera.updateMatrixWorld(); U.uNF.value.set(camera.near, camera.far); renderer.shadowMap.needsUpdate = true;
      camera.layers.set(0); renderer.setRenderTarget(pre); renderer.render(scene, camera); camera.layers.enable(1); camera.layers.enable(2);
      renderer.setRenderTarget(rt); renderer.render(scene, camera); pass(br, a); for (let i = 0; i < 2; i++) { const k = 1 + i * 1.4; bl.uniforms.t.value = a.texture; bl.uniforms.d.value.set(k / a.width, 0); pass(bl, b); bl.uniforms.t.value = b.texture; bl.uniforms.d.value.set(0, k / a.height); pass(bl, a); }
      const u = rays.uniforms; s.copy(U.uSunD.value).multiplyScalar(1000).add(camera.position).project(camera); const on = s.z < 1 ? Math.max(0, 1 - Math.max(0, Math.hypot(s.x, s.y) - 1) / 0.7) : 0; u.uS2.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5, 0); u.uK.value = on * 0.42 * (U.rayK?.value ?? 1) * (1 - U.uNight.value * 0.6) * (1 - U.uStorm.value); u.uCp.value.copy(camera.position); u.uIv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); pass(rays, ray); bl.uniforms.t.value = ray.texture; bl.uniforms.d.value.set(1 / a.width, 0); pass(bl, b); bl.uniforms.t.value = b.texture; bl.uniforms.d.value.set(0, 1 / a.height); pass(bl, ray);
      fin.uniforms.uT.value = t; pass(fin, null);
    },
  };
}
