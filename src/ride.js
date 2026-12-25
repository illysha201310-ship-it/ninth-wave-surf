// Ядро езды по стене волны. Одно и то же для игрока и соперника: скорость даёт только гравитация, крюк волны и повороты.
import { VF, VL, ss } from './wave.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
export const vOf = (f) => VF + f * (VL - VF), fOf = (v) => (v - VF) / (VL - VF);
// r: { x, v, th, thv, V, edge, capT }, F: рамка волны в точке, o: { B доска, base, up, down, nose, drift, tube, flow, m: { v, t, up }, loop }
// Возвращает true, если серфер ушёл в петлю по потолку.
export function rideCore(r, w, F, steer, dt, o) {
  const f = fOf(r.v), c = F.c, d = c.d, B = o.B, m = o.m, tr = 2.8 * B.tu * m.t * (o.nose ? 0.35 : 1);
  if (Math.abs(steer) > 0.05) r.thv = damp(r.thv, steer * tr, 11, dt); else { const suck = o.tube ? 0.1 : 0; r.thv = damp(r.thv, clamp((suck - r.th) * 3.4, -tr, tr), 9, dt); }
  r.th += r.thv * dt; if (f < 0.03) r.th += clamp((0.05 - f) * 14, 0, 4) * dt * (r.th < 0 ? 1 : 0.3); r.th = clamp(r.th, -1.72, 1.3); r.edge = damp(r.edge, clamp(r.thv / 2.6, -1, 1) * clamp(r.V / 12, 0.4, 1), 9, dt);
  // труба мягко прижимает к середине стены: через потолок больше не выпадаешь
  const hol = ss(0.25, 0.75, c.h), cap = 1 - 0.38 * hol; if (hol > 0 && f > cap - 0.04 && r.th > 0) { r.capT = steer > 0.5 && hol > 0.8 ? (r.capT || 0) + dt : 0; if (r.capT > 0.28 && o.loop && o.loop()) { r.capT = 0; return true; } r.th = damp(r.th, 0, 9, dt); r.thv = Math.min(r.thv, 0); }
  const sn = Math.sin(r.th), cs = Math.cos(r.th);
  let Vt = o.base * (0.9 + 0.22 * c.st) * B.sp * (1 + (o.flow || 0) * 0.2) * m.v; if (o.up) Vt *= 1.17; if (o.down) Vt *= o.drift ? 0.85 : 0.6; if (o.nose) Vt *= 0.95; if (f < 0) Vt *= 0.75; if (d > 90) Vt *= 0.85; if (o.tube && !o.down) Vt *= 1.08;
  r.V += (Vt - r.V) * (o.down ? 1.2 : 0.55) * dt; const gs = -10 * F.V.y * sn * dt; r.V += gs * (gs < 0 ? Math.min(m.up, B.id === 'ice' || B.ice9 ? 0.35 : 1) : 0.85); r.V = clamp(r.V, o.base * 0.5, o.base * 2.1);
  r.x += r.V * Math.max(cs, -0.1) * dt * F.X.x; r.v += r.V * sn * dt / F.metric; if (hol > 0 && r.v > vOf(cap)) r.v = damp(r.v, vOf(cap), 7, dt); if (r.v < VF - 0.07) r.v = VF - 0.07; return false;
}
