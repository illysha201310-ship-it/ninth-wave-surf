// боковой удар, камера на колёсике, отсутствие старых значков, кадры старта
{ const D9 = window.__dbg, g = window.__game, L = [], C = D9.club, c = D9.save.career; c.on = true; c.tut = 6; c.els = ['water']; c.el = 'water'; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start('e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, B = g.bend;
const cc = document.createElement('canvas'), shot = async (nm) => { D9.draw(); const s = D9.renderer.domElement; cc.width = s.width; cc.height = s.height; const x = cc.getContext('2d'); x.filter = s.style.filter || 'none'; x.drawImage(s, 0, 0); __save(nm + '|' + cc.toDataURL('image/jpeg', 0.88).split(',')[1]); };
const sim = async (t) => { for (let i = 0; i < t * 60; i++) { R.me.fx.inv = 1; R.goal = 1e5; g.step(1 / 60, { steer: 0, ...bot9() }); } };
go9(1); await sim(1.5); await shot('start');
await sim(6); await shot('mid');
L.push('старые значки скрыты: ' + document.querySelector('#racts').hidden);
L.push('замедление: ' + (g.stop || 0) + ' / ' + (g.tk9 ?? 1));
if (B.teach) { B.teach.on = false; B.teach.seen = 1; }
let tries = 0, hits = 0;
for (let n = 0; n < 6; n++) {
  R.me.pow.e = 1; g.r.inv = 3;
  const foe = R.foes.filter((f) => !f.out && !f.air).sort((a, b) => a.pos.distanceTo(R.me.pos) - b.pos.distanceTo(R.me.pos))[0]; if (!foe) break;
  const dir = B.sideOf(foe.pos) || 1, cx = innerWidth * 0.5, cy = innerHeight * 0.4, h0 = B.stat.hit;
  B.begin(cx, cy, dir < 0 ? 0 : 2); for (let i = 1; i <= 8; i++) { B.move(cx + dir * i * 45, cy); await sim(0.05); }
  if (n === 5) { await sim(0.05); __save('ink|' + B.ink.toDataURL('image/png').split(',')[1]); } L.push('жест: ' + B.list().join()); B.release(dir < 0 ? 0 : 2); tries++;
  for (let i = 0; i < 12; i++) { await sim(0.1); if (n === 0 && i === 3) { await shot('side'); } if (B.stat.hit > h0) break; }
  if (B.stat.hit > h0) { hits++; L.push('сбит, соперник в воздухе: ' + !!foe.air + ', дистанция ' + foe.pos.distanceTo(R.me.pos).toFixed(0) + ' м'); await sim(0.25); if (hits === 1) await shot('hit'); }
  await sim(3);
}
L.push(`удары вбок: ${hits} из ${tries}`); for (let i = 0; i < 4; i++) D9.hud(1 / 60); __save('map|' + document.querySelector('#rmap').toDataURL('image/png').split(',')[1]);
g.wheel(100); await sim(1); L.push('камера наблюдения: ' + g.cctv); await shot('cctv'); { const h = g.r.pos.clone(); h.y += 1; const n = h.clone().project(g.cam), c = g.cam.position; L.push('герой в кадре ' + n.x.toFixed(2) + ',' + n.y.toFixed(2) + ',' + n.z.toFixed(3) + ' камера-герой ' + (c.x - h.x).toFixed(0) + ',' + (c.y - h.y).toFixed(0) + ',' + (c.z - h.z).toFixed(0) + ' up ' + g.cam.up.toArray().map((q) => q.toFixed(1)) + ' вода у камеры ' + (g.wet(c.x, c.z) - c.y).toFixed(1) + ' состояние ' + g.r.state); }
g.wt9 = -9; g.wheel(-100); await sim(0.3); L.push('камера выключена: ' + !g.cctv);
[L, errs9]; }
