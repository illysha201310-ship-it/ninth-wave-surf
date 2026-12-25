// Арена: переход по воде в обе стороны, короткий и дальний бросок. LOG: что произошло
{ const L = [], g = G9, R = g.race, F = D9.FOES; let r; D9.save.career.el ||= 'fire';
  D9.race({ id: 'x1', kind: 'speed', name: 'Проба', track: window.TRK || 'reef', foes: [F.tik, F.mila, F.volt], el: 'fire', seed: 5 }); r = g.r; go9(6);
  L.push(['волны', R.waves.map((w) => w.k + ':' + w.list.map((q) => q.kind + ' ' + Math.round(q.a) + '-' + Math.round(q.b)).join(', '))]);
  const til = (inp, ok, T) => { let t = 0; for (; t < T; t += 1 / 60) { g.step(1 / 60, { steer: 0, up: true, ...inp(t) }); if (ok()) return +t.toFixed(2); } return 'НЕТ v=' + r.v.toFixed(2) + ' th=' + r.th.toFixed(2) + ' ' + r.state + ' lane ' + (g.w && g.w.lane); };
  shot9('A0'); let v0 = r.V; const l0 = () => g.w.lane;
  L.push(['вниз до плоской', til(() => ({ steer: -1 }), () => r.v < 0.1, 5)]); shot9('A1');
  L.push(['на соседа справа', til(() => ({ steer: -1 }), () => l0() === -1, 6)]); shot9('A2');
  L.push(['до его гребня', til(() => ({ steer: -1 }), () => r.state === 'air' || r.v < 0.74, 6), 'ход', v0.toFixed(1), r.V.toFixed(1)]); shot9('A3');
  L.push(['на стене', til(() => ({ steer: 0 }), () => r.state === 'water' && r.v < 0.73, 4), 'v', r.v.toFixed(2)]); shot9('A4'); go9(2);
  L.push(['вверх через гребень', til(() => ({ steer: r.th < 0.9 ? 1 : 0.4 }), () => r.v > 0.76 && r.state === 'water', 8), r.state]); shot9('A5');
  L.push(['на соседа слева', til(() => ({ steer: 0.4 }), () => l0() === 0, 6)]); shot9('A6');
  L.push(['вверх по нему', til(() => ({ steer: r.th < 0.8 ? 1 : 0 }), () => r.v > 0.45 && r.state === 'water', 6)]); go9(2.5);
  L.push(['Q коротко', til((t) => ({ hop: t < 0.05, steer: 1 }), () => l0() === 1 && r.state === 'water', 4), 'lane', l0()]); shot9('A7'); go9(2);
  const x0 = r.pos.x; L.push(['Q дальний вправо', til((t) => ({ hop: t < 0.8, steer: t < 1 ? -1 : 0 }), () => l0() === -1 && r.state === 'water', 6), 'lane', l0(), 'м', Math.round(r.pos.x - x0)]); shot9('A8');
  go9(24); L.push(['финиш', R.over, R.me.place, R.foes.map((q) => Math.round(q.r.x - r.pos.x)).join(' '), 'переходов', R.cross, 'прыжков', R.hops, 'падений', R.hits, 'время', (R.t - R.t0).toFixed(1)]);
  [...L, errs9]; }
