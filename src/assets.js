// Модели из Blender: загрузка GLB, общий материал с физическим светом, небо как источник отражений.
// Файлы лежат рядом с игрой (a/имя.js, внутри base64), поэтому работает и по ссылке, и с диска двойным кликом.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/jsm/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/jsm/meshopt_decoder.module.js';
import { GLSL_SS, GLSL_SKY, GLSL_CAUS } from './env.js';

// тени без зерна: у three.js выборка крутится шумом, на коже и песке это видно полосами
{ const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment, b = a.replace(/(float interleavedGradientNoise\( vec2 position \) \{)[^}]*\}/, '$1 return .37; }'); if (a === b) console.warn('тени: шум не найден'); C.shadowmap_pars_fragment = b; }

export const LIB = {}; const wait = {};
const script = (k) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = `a/${k}.js`; s.onload = ok; s.onerror = () => no(new Error('нет файла a/' + k + '.js')); document.head.append(s); });
const bytes = (b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const again = async (f, n = 4) => { try { return await f(); } catch (e) { if (!n) throw e; await new Promise((r) => setTimeout(r, 500 * (5 - n))); return again(f, n - 1); } };
export function model(k) { // {имя узла: mesh}
  return wait[k] ||= (async () => {
    await again(() => script(k)); const d9 = window.__A[k], b = bytes(d9.glb || d9); delete window.__A[k]; await MeshoptDecoder.ready; const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const g = await L.parseAsync(b.buffer, ''), out = { extras: {} }; if (d9.rig) out.rig = d9.rig; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { Object.assign(out.extras, o.userData); if (o.isMesh) { const n = o.name || o.parent.name; if (!o.isSkinnedMesh && !(o.matrixWorld.equals(new THREE.Matrix4()))) { o.geometry = o.geometry.clone(); for (const q of ['position', 'normal']) { const a = o.geometry.attributes[q], f = new Float32Array(a.count * 3), v = new THREE.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); f.set([v.x, v.y, v.z], i * 3); } o.geometry.setAttribute(q, new THREE.BufferAttribute(f, 3)); } o.geometry.applyMatrix4(o.matrixWorld); } out[n] = o; } });
    return LIB[k] = out;
  })();
}
export async function image(k) { // картинка для земли: a/имя.js с jpg внутри
  await again(() => script(k)); const d = bytes(window.__A[k]), b = new Blob([d], { type: d[0] === 0x52 ? 'image/webp' : 'image/jpeg' }); delete window.__A[k]; return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

const NEED = ['uTop', 'uHor', 'uSunC', 'uSunD', 'uDeep', 'uMid', 'uNight', 'uStorm', 'uFlash', 'uFog', 'uMist', 'uUnder', 'uDk', 'uFr', 'uDA', 'uDB', 'uN', 'uT', 'uPl', 'uLamp', 'uCav', 'uMo', 'uMoC'];
let UU = null; export const setU = (U) => { UU = U; };
// из материала GLB делаем игровой. move: ветер, thin: просвет листа, skin: мягкая кожа, wet: 0..1, paint: своё
export function pbr(src, { move = '', thin = 0, skin = 0, wet = 0, paint = '', far = 0, tint = 0, rough = null, env = 1, glow = '', hero = 0, vdecl = '', fdecl = '' } = {}) {
  const m = src.clone(); m.side = thin ? THREE.DoubleSide : m.side; m.envMapIntensity = env; if (rough !== null) m.roughness = rough; if (m.normalMap) m.normalScale.set(1, 1);
  m.onBeforeCompile = (s) => {
    for (const k of NEED) s.uniforms[k] = UU[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uT;' + vdecl)
      .replace('#include <begin_vertex>', `vec3 p=position; ${move ? `vec3 o=vec3(0.);\n#ifdef USE_INSTANCING\no=instanceMatrix[3].xyz;\n#endif\n${move}` : ''} vec3 transformed=p;`)
      .replace('#include <fog_vertex>', `vec4 wp0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvWP=(modelMatrix*wp0).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP;uniform sampler2D uN;uniform float uT,uPl;${GLSL_SS}${GLSL_SKY}${GLSL_CAUS}${fdecl}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint}${tint ? 'float ty=vWP.y;' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow ? `totalEmissiveRadiance+=${glow};` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${wet ? `float wl=ss(.55,.05,vWP.y+.25*texture2D(uN,vWP.xz*.21).r)*${wet.toFixed(2)};roughnessFactor=mix(roughnessFactor,.22,wl);diffuseColor.rgb*=1.-.42*wl;` : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 Vw=normalize(vWP-cameraPosition); float bk=max(dot(Vw,uSunD),0.); vec3 sL=pow(uSunC,vec3(2.2))*(1.-uNight*.6)*(1.-uStorm*.65);
          ${thin ? `reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.25,1.15,.45)*sL*${thin.toFixed(2)}*(.22+1.5*pow(bk,3.));` : ''}
          ${hero ? `${skin ? 'reflectedLight.indirectDiffuse*=vec3(1.20,.94,.88);' : ''}vec3 Vn=normalize(vViewPosition);float fz=pow(1.-saturate(dot(normal,Vn)),2.6),day=1.-uNight*.58;vec3 Lr=normalize((viewMatrix*vec4(uSunD.x,.35,uSunD.z,0.)).xyz);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.74,.56,.50)*day*(.55+.45*dot(normal,Vn))*${hero.toFixed(2)};reflectedLight.directSpecular+=(sL*vec3(1.,.86,.68)*ss(-.35,.75,dot(normal,Lr))*.42+pow(uTop,vec3(2.2))*.30)*fz*${hero.toFixed(2)}*(diffuseColor.rgb*1.4+.10);${skin ? '' : 'reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.05)*pow(uTop,vec3(2.2))*fz*.9;'}` : ''}
          ${skin ? 'vec3 Ls=normalize((viewMatrix*vec4(uSunD,0.)).xyz);float nl=dot(normal,Ls);reflectedLight.directDiffuse+=diffuseColor.rgb*sL*vec3(.42,.15,.08)*ss(-.42,.10,nl)*(1.-ss(.0,.55,nl))*.75;' : ''}
          if(vWP.y<-.05){ float dep=-vWP.y; vec3 at=exp(-dep*mix(vec3(.060,.022,.019),vec3(.026,.014,.010),uUnder)); float cs=caus(toW(vWP.xz),uT)*ss(26.,2.,dep); reflectedLight.directDiffuse=reflectedLight.directDiffuse*at*(.62+2.6*cs)+diffuseColor.rgb*sL*at*cs*.35; reflectedLight.indirectDiffuse*=at*1.15; reflectedLight.directSpecular*=.15; reflectedLight.indirectSpecular*=.25; } }`)
      .replace('#include <fog_fragment>', '{ vec3 E9=cameraPosition-vWP; float d9=length(E9); vec3 c9=pow(max(gl_FragColor.rgb,0.),vec3(1./2.2)); gl_FragColor.rgb=pow(max(haze(c9,E9/d9,d9),0.),vec3(2.2)); }');
  };
  const key = 'pbr' + move + thin + skin + wet + paint + glow + hero; m.customProgramCacheKey = () => key; void far; return m;
}

// Небо → отражения и рассеянный свет. Пересчёт редкий: по времени суток и погоде
export function createIBL(renderer, scene, U) {
  const pm = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), u = {}; for (const k of NEED) u[k] = U[k];
  const ball = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform sampler2D uN;uniform float uT;${GLSL_SS}${GLSL_SKY}void main(){vec3 d=normalize(vD),c;if(uUnder>.5)c=abyss(d);else{c=sky(d);if(d.y<.02)c=mix(c,mix(uHor*.5,uMid*.62,ss(-.05,-.5,d.y)),ss(.02,-.06,d.y));}gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);}` })); sc.add(ball);
  let rt = null, a0 = 0, key = '';
  return { get ready() { return !!rt; }, step(tod, gray, under, ang) {
    const k = `${Math.round(tod * 3)}|${Math.round(gray * 5)}|${under ? 1 : 0}`; if (k !== key) { key = k; a0 = ang; const old = rt; rt = pm.fromScene(sc, 0, 0.1, 100, { size: 128 }); scene.environment = rt.texture; if (old) old.dispose(); }
    scene.environmentRotation.set(0, ang - a0, 0);
  } };
}

// Слои земли: полоса из квадратов 1024 в массив текстур. Значения берём как есть, землю красим в пространстве экрана
export async function layers(k, n = 5) {
  const b = await image(k), S = b.width, c = new OffscreenCanvas(S, S), x = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(S * S * 4 * n); for (let i = 0; i < n; i++) { x.drawImage(b, 0, -i * S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); } b.close();
  const t = new THREE.DataArrayTexture(d, S, S, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (LIB[k] = t);
}
