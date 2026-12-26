// вдвоём по-настоящему: два запуска в одной комнате. PRE="window.ROLE='a';window.ROOM='XXXX';"
{ const D = window.__dbg, g = window.__game, net = D.net, L = [], sl = (t) => new Promise((r) => setTimeout(r, t)), A = window.ROLE === 'a'; D.hold = true;
if (!A) await sl(2500);
window.TOASTS = []; const T0 = g.ui.toast; g.ui.toast = (m) => { window.TOASTS.push(m); T0.call(g.ui, m); };
net.open(window.ROOM);
if (A) { await sl(300); D.draw(); }
let t0 = Date.now(); while (net.phase !== 'race' && Date.now() - t0 < 25000) await sl(100);
L.push('связь: ' + net.phase + ', серверов ' + net.links.filter((l) => l.ready).length + ', я хозяин: ' + net.host + ', seed ' + net.seed);
if (net.phase === 'race') {
  const R = g.race; await sl(1500); let n = 0, atk = false; t0 = Date.now(); let last = Date.now(), msgs = 0, prev = 0;
  while (Date.now() - t0 < 22000) {
    const now = Date.now(), k = Math.min(4, Math.round((now - last) / 16.7)) || 1; last = now; for (let i = 0; i < k; i++) { g.step(1 / 60, { steer: 0, ...bot9() }); }
    if (net.peer.state && net.peer.state.n !== prev) { prev = net.peer.state.n; msgs++; }
    const F = R.foes[0], el = (now - t0) / 1000;
    if (el > 6 * (n + 1) && n < 3) { n++; L.push(`${n * 6} с: я x=${g.r.pos.x.toFixed(0)} ряд ${g.w.lane}; друг у меня x=${F.r.x.toFixed(0)} ряд ${F.w.lane}, прислал x=${net.peer.state ? net.peer.state.x.toFixed(0) : '-'}; до него ${F.pos.distanceTo(R.me.pos).toFixed(0)} м; виден ${F.G.visible}`); if (n === 2) { D.draw(); __save('duo_' + window.ROLE + '|' + D.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]); } }
    if (A && !atk && el > 9) { atk = true; R.me.pow.e = 1; g.r.inv = 0; const B = g.bend, cx = innerWidth / 2, cy = innerHeight * 0.4, dir = B.sideOf(F.pos) || 1, c = B.stat.cast; B.begin(cx, cy, dir < 0 ? 0 : 2); for (let i = 1; i <= 8; i++) B.move(cx + dir * i * 45, cy); B.release(dir < 0 ? 0 : 2); L.push('бью вбок по другу, бросков ' + (B.stat.cast - c)); }
    if (A && atk && !window.U9 && el > 14) { window.U9 = 1; const B = g.bend; R.me.pow.e = 1; const cx = innerWidth / 2, cy = innerHeight * 0.4; B.begin(cx, cy, 0); B.begin(cx, cy, 2); for (let i = 1; i <= 8; i++) B.move(cx + i * 40, cy - i * 2); for (let i = 0; i < 40; i++) g.step(1 / 60, { steer: 0, ...bot9() }); B.release(0); B.release(2); L.push('ульт: ' + B.fx.map((e) => e.f).join() + ', кадров чёрно-белых ' + (g.impact ? g.impact.n : 0)); }
    if (!A && !window.U8 && g.bend.fx.some((e) => e.who)) { window.U8 = 1; L.push('вижу ульт друга: ' + g.bend.fx.filter((e) => e.who).map((e) => e.f).join()); for (let i = 0; i < 40; i++) g.step(1 / 60, { steer: 0, ...bot9() }); D.draw(); __save('ult_b|' + D.renderer.domElement.toDataURL('image/jpeg', 0.85).split(',')[1]); }
    await sl(8);
  }
  L.push(`сообщений о друге за 22 с: ${msgs}; отбил ${g.bend.stat.block || 0}, пропустил ${g.bend.stat.took || 0}; соперников ${R.foes.length}; сила воды ${R.me.pow ? 'есть' : 'нет'}`);
  L.push('счёт ' + net.score.join(':') + ', табло: ' + (net.tab ? net.tab.textContent : 'нет'));
  L.push('тосты: ' + (window.TOASTS || []).join(' | '));
  // финиш и «Ещё раз»
  R.goal = Math.min(g.r.pos.x, net.peer.state.x) + 15; t0 = Date.now(); last = Date.now();
  while (net.phase === 'race' && Date.now() - t0 < 14000) { const now = Date.now(), k = Math.min(4, Math.round((now - last) / 16.7)) || 1; last = now; for (let i = 0; i < k; i++) g.step(1 / 60, { steer: 0, ...bot9() }); await sl(8); }
  L.push('гонка окончена: ' + g.race.over); D.hold = false; t0 = Date.now(); while (net.phase === 'race' && Date.now() - t0 < 12000) await sl(200);
  await sl(1500); L.push('после финиша: счёт ' + net.score.join(':') + ', ' + net.phase + ', место ' + net.place9());
  if (net.phase === 'done') { await sl(1000); net.again = true; net.ui(); net.beat(); t0 = Date.now(); while (net.phase !== 'race' && Date.now() - t0 < 8000) await sl(100); L.push('ещё раз: ' + net.phase + ', соперников ' + g.race.foes.length); }
}
[L, errs9]; }
