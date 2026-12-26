// Ядро езды по стене волны. Одно и то же для игрока и соперника: скорость даёт только гравитация, крюк волны и повороты.
import * as THREE from '../vendor/three.module.js';
import { VF, VL, ss, point, frame, newFrame, faceAt, bend } from './wave.js';
// У подошвы вода широкая и плоская: чуть изменилась форма вала по ходу, и та же координата v оказывается на метры в стороне.
// Доска не может уйти вбок дальше, чем успела проехать сама и чем унесла её волна; лишнее убираем, пересчитав v.
const F9 = newFrame();
export function hold9(r, w, x0, z0, dt) {
  if (fOf(r.v) > 0.3 || !dt) return;
  const z = frame(w, r.x, r.v, F9).P.z, want = z0 + (w.c * dt) + (bend(w, r.x) - bend(w, x0)), off = z - want, lim = (r.V || 0) * Math.abs(Math.sin(r.th || 0)) * (r.kz || 1) * dt * 1.6 + 0.12;
  if (Math.abs(off) <= lim) return;
  r.v = faceAt(w, r.x, want + Math.sign(off) * lim).v;
}
const P9 = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
export const vOf = (f) => VF + f * (VL - VF), fOf = (v) => (v - VF) / (VL - VF);
// шаг поперёк волны в метрах. У подошвы сетка волны меняет густоту, и без разбивки доска перескакивала сразу на несколько метров
export function adv(r, ds, F, w) { const a = r.v; let v = a + ds / F.metric; const c = F.c; if (c.h < 0.3 && (a - VF) * (v - VF) < 0) { const m = Math.max(2, v > VF ? c.W / (VL - VF) : (c.Ef - c.W) * 0.35 / VF); v = VF + (ds - (VF - a) * F.metric) / m; }
  point(w, F.c.x, v, P9); const d = Math.hypot(P9.y - F.P.y, P9.z - F.P.z), s = Math.abs(ds); if (d > s * 1.25 + 0.04) v = a + (v - a) * Math.max(s / d, 0.05); r.v = v; } // сверка с настоящей водой: дальше своего хода доска не прыгнет
// r: { x, v, th, thv, V, edge, capT }, F: рамка волны в точке, o: { B доска, base, up, down, nose, drift, tube, flow, m: { v, t, up }, loop }
// Возвращает true, если серфер ушёл в петлю по потолку.
// курс прямо вниз или вверх держится почти секунду: успеваешь съехать с высокой волны, и только потом начинается полный круг
export const notch = (th, steer) => (steer * th > 0 ? 1 - 0.82 * Math.exp(-(((Math.abs(th) - 1.22) / 0.27) ** 2)) : 1);
// большой вал: стена длиннее, поэтому поперёк неё доска идёт во столько же раз быстрее, а вперёд заметно быстрее. Подъём занимает почти одно время на любой волне
export const big = (w, c) => (w.pr && !w.trial9 ? clamp(c.H / 20, 1, 3.2) : 1);
export const fwd = (k) => 1 + 0.2 * (k - 1);
// куда доска едет на самом деле: по этому углу её и рисуем
export const face9 = (r) => { const k = r.kz || 1; return k > 1.01 ? Math.atan2(Math.sin(r.th) * (1 + (k / fwd(k) - 1) * 0.6), Math.cos(r.th)) : r.th; };
export function rideCore(r, w, F, steer, dt, o) {
  const f = fOf(r.v), c = F.c, d = c.d, B = o.B, m = o.m, tr = 2.8 * B.tu * m.t * (o.nose ? 0.35 : 1);
  if (Math.abs(steer) > 0.05) r.thv = damp(r.thv, steer * tr * (o.full ? notch(r.th, steer) : 1), 11, dt); else if (o.free && f < 0.06) r.thv = damp(r.thv, 0, 8, dt); /* в ложбине доска держит курс игрока */ else { const suck = o.full && Math.abs(r.th) > 1.75 ? Math.sign(r.th) * Math.PI : o.tube ? 0.1 : 0; /* развернулся назад: доска так и едет назад */ r.thv = damp(r.thv, clamp((suck - r.th) * 3.4, -tr, tr), 9, dt); }
  r.th += r.thv * dt; if (f < 0.03 && !o.free) r.th += clamp((0.05 - f) * 14, 0, 4) * dt * (r.th < 0 ? 1 : 0.3); if (!o.full) r.th = clamp(r.th, f < -0.12 ? -1.2 : -1.72, 1.3); else { r.turn = Math.abs(r.thv) > 0.5 && (r.turn || 0) * r.thv >= 0 ? (r.turn || 0) + r.thv * dt : 0; if (r.th > Math.PI) r.th -= 2 * Math.PI; else if (r.th < -Math.PI) r.th += 2 * Math.PI; } r.edge = damp(r.edge, clamp(r.thv / 2.6, -1, 1) * clamp(r.V / 12, 0.4, 1), 9, dt);
  // труба мягко прижимает к середине стены: через потолок больше не выпадаешь
  const hol = ss(0.25, 0.75, c.h), cap = 1 - 0.38 * hol; if (hol > 0 && f > cap - 0.04 && f < 1.1 && r.th > 0) { r.capT = steer > 0.5 && hol > 0.8 ? (r.capT || 0) + dt : 0; if (r.capT > 0.28 && o.loop && o.loop()) { r.capT = 0; return true; } r.th = damp(r.th, o.full && r.th > 1.6 ? Math.PI : 0, 9, dt); r.thv = Math.min(r.thv, 0); }
  const sn = Math.sin(r.th), cs = Math.cos(r.th);
  let Vt = o.base * (0.9 + 0.22 * c.st) * (w.pr ? 0.74 + 0.26 * ss(0.22, 0.62, c.E) + 0.1 * ss(1, 1.6, c.E) : 1) /* в седловине волна не толкает */ * B.sp * (1 + (o.flow || 0) * 0.2) * m.v; if (o.up) Vt *= 1.17; if (o.down) Vt *= o.drift ? 0.85 : o.full ? 0.22 : 0.6; if (o.full && cs < -0.2) Vt *= 0.72; if (o.nose) Vt *= 0.95; if (f < 0) Vt *= o.free ? 0.92 : 0.75; if (d > 90) Vt *= 0.85; if (o.tube && !o.down) Vt *= 1.08;
  r.V += (Vt - r.V) * (o.down ? (o.full ? 1.7 : 1.2) : 0.55) * dt; const gs = -10 * F.V.y * sn * dt; r.V += gs * (gs < 0 ? Math.min(m.up, B.id === 'ice' || B.ice9 ? 0.35 : 1) : 0.85); r.V = clamp(r.V, o.base * (o.full ? (o.down ? 0.16 : 0.34) : 0.5), o.base * 2.1);
  r.x += r.V * (o.full ? (cs > 0 ? cs : cs * 0.75) : Math.max(cs, -0.1)) * dt * F.X.x * fwd(r.kz = damp(r.kz || 1, big(w, c), 3, dt)); adv(r, r.V * sn * dt * r.kz, F, w); if (hol > 0 && r.v > vOf(cap) && r.v < VL + 0.05) r.v = damp(r.v, vOf(cap), 7, dt); if (r.v < VF - 0.07 && !o.free) r.v = VF - 0.07; return false;
}
