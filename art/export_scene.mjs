// Одна и та же сцена для двух движков: волна, место серфера, пальмы, скалы, кораллы
import { writeFileSync } from 'node:fs';
import * as THREE from '../vendor/three.module.js';
import { createTerrain, pathAt } from '../src/terrain.js';
import { noiseTexture } from '../src/noise.js';
import { makeWave, frame, newFrame, sea, col } from '../src/wave.js';
const T = createTerrain({ uHM: { value: null } }, noiseTexture()), at = T.at, rn = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const w = makeWave({ H: 7.5, speed: 13, hol: 0.95, tl: 26, T: 0, xp: -30, rnd: () => 0.5 }); Object.assign(w, { Z: -338, brk: 1, grow: 1, amp: 1, curl: -6, L: 500 }); sea.t = 3; void col;
const F = newFrame(); frame(w, 6, 0.47, F); const v = (q) => [q.x, q.y, q.z].map((x) => +x.toFixed(4));
const out = { t: sea.t, wave: { H0: w.H0, curl: w.curl, hol: w.hol, tl: w.tl, xp: w.xp, L: w.L, grow: 1, brk: 1, amp: 1, Z: w.Z, Ef: w.Ef, Eb: w.Eb, p1: w.p1, bend: [w.A1, w.p1, w.A2, w.p2] }, rider: { P: v(F.P), X: v(F.X), V: v(F.V), N: v(F.N) }, palms: [], rocks: [], corals: [], shrubs: [] };
for (let i = 0; i < 900; i++) { const x = (rn(i, 1) * 2 - 1) * 150, z = -238 + 150 * rn(i, 2), y = at(x, z); if (y < 1.6 || y > 26 || T.slope(x, z) > 0.55 || pathAt(x, z) < 2.5) continue; if (out.palms.length < 90 && rn(i, 3) < (z > -200 ? 0.55 : 0.16)) out.palms.push([x, y - 0.2, z, rn(i, 4) * 6.283, 0.8 + 0.45 * rn(i, 5)]); else if (out.shrubs.length < 220) out.shrubs.push([x, y, z, rn(i, 6) * 6.283, 0.7 + 0.8 * rn(i, 7), i % 3]); }
for (let i = 0; i < 4000 && out.corals.length < 420; i++) { const x = (rn(i, 11) * 2 - 1) * 46, z = -326 + 52 * rn(i, 12), y = at(x, z); if (y > -2.2 || y < -11) continue; if (rn(Math.floor(x / 5), Math.floor(z / 5)) < 0.35) continue; out.corals.push([x, y - 0.05, z, rn(i, 13) * 6.283, 0.6 + 1.1 * rn(i, 14) ** 2, Math.floor(rn(i, 15) * 6), Math.floor(rn(i, 16) * 6)]); }
out.rocks = [['coast_rocks_01', -64, -249, 0.4, 0.8], ['coast_land_rocks_03', 46, -243, 2.0, 1.4], ['coast_land_rocks_03', -36, -243, 4.1, 1.1], ['rock_moss_set_01', 34, -226, 1.0, 1], ['namaqualand_cliff_02', 88, -230, 0.3, 1.5], ['namaqualand_cliff_02', -98, -215, 2.6, 1.7]].map(([k, x, z, a, s]) => [k, x, at(x, z) - 0.4, z, a, s]);
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.rider, out.palms.length, out.shrubs.length, out.corals.length, 'глубина под волной', at(6, -338).toFixed(1), at(0, -300).toFixed(1), at(0, -270).toFixed(1));
