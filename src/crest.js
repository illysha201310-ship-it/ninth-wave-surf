// Живой гребень: участки, где вал ломается. Место обвала считается одной формулой здесь и в шейдере, поэтому пыль летит ровно оттуда, где видна пена.
import * as THREE from '../vendor/three.module.js';
import { col, point, ss, sea, VL } from './wave.js';
export const crestP = (x, t, p) => ss(0.22, 0.86, 0.5 + 0.5 * (Math.sin(x * 0.0231 + t * 0.33 + p) * 0.62 + Math.sin(x * 0.0517 - t * 0.21 + p * 1.7) * 0.38));
export const GLSL_CREST = 'float crestP(float x,float t,float p){return ss(.22,.86,.5+.5*(sin(x*.0231+t*.33+p)*.62+sin(x*.0517-t*.21+p*1.7)*.38));}';
const P = new THREE.Vector3(), c = {}, R = Math.random;
export const breaking = (g, w, x) => (w && w.hol === 0 && w.H0 > 5 ? crestP(x, g.scn.U.uT.value, w.p1) : 0);
let mist = null;
export function stepCrest(g, dt) {
  const r = g.r, W = g.race.on ? g.race.waves : sea.waves, s = g.scn; if (r.state === 'under' || r.state === 'dive' || g.mode === 'menu') return; mist ||= new THREE.Color(0xf2fbff);
  for (const w of W) {
    if (w.hol !== 0 || w.H0 < 5 || w.amp < 0.3 || w.grow < 0.5) continue; const near = Math.abs(w.Z - r.pos.z); if (near > 150) continue; const me = w === g.w, S = w.H0 / 10, k = me ? 1 : 0.45;
    for (let n = dt * 420 * k * (R() + 0.5); n > 0; n--) { if (n < 1 && R() > n) break; const x = r.pos.x - 22 + R() * 150, pk = crestP(x, s.U.uT.value, w.p1); if (R() > pk * pk) continue; col(w, x, c); if (c.H < 4 || c.st < 0.14 || c.h > 0.3) continue; point(w, x, VL - 0.012 * R(), P);
      // ветер с берега срывает пыль назад, за вал; тяжёлые капли падают вперёд по стене
      if (R() < 0.16) s.spray(P.x, P.y + 0.4, P.z - 0.6, w.speed * 0.12, 1.2 + R() * 2.2 * S, w.c * 0.25 - R() * 5, (1.1 + R() * 1.6) * Math.min(2, S), 1.5, mist, 0.13, 1.2, 1.2);
      else if (R() < 0.6) s.spray(P.x, P.y + 0.1, P.z, w.speed * 0.15 + R() * 2, 2 + R() * 4.5 * Math.sqrt(S), w.c * 0.4 - R() * 6, 0.09 + R() * 0.24, 1.3, null, 0.75, 6);
      else s.spray(P.x, P.y, P.z + 0.3, R() * 2, 0.5 + R() * 1.6, w.c + 1 + R() * 3.5, 0.14 + R() * 0.30, 0.9, null, 0.8, 11); }
  }
}
