// Аудит: настоящий заезд с жестами мышью (события DOM) раз в несколько секунд. Кадры 8/с для ролика и счётчики неудобств.
{ const g = G9, C = D9.club, c = D9.save.career, L = [], EL = window.ELT || 'water'; c.on = true; c.tut = 6; c.els = [EL]; c.el = EL; for (const k of ['e1', 'e2', 'e3', 'e4']) c.seen['l_' + k] = 1; D9.useOwn(); C.start(window.EV || 'e3'); await new Promise((r) => setTimeout(r, 1800)); const R = g.race, me = R.me, B = g.bend;
  const cv = D9.renderer.domElement, W = innerWidth, H = innerHeight, ev = (el, type, button, x, y) => el.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, { button, clientX: x, clientY: y, bubbles: true, pointerType: 'mouse' }));
  const st = { brk: 0, hit: 0, cast: 0, under: 0, yaw: 0, fail: 0 }; R.bus.on('break', (e) => { if (e.who === me) st.brk++; }); const k0 = B.stat.hit;
  const path = [[[0, 0], [0.5, 0]], [[0, 0.2], [0, -0.35]], [[0, -0.2], [0, 0.35]], 'O', [[0, 0], [0.02, 0.01]]]; let n = 0, f = 0, q = null, wait = 2.5, py = null; go9(3.2);
  const T = window.T9 || 26, cc = document.createElement('canvas'), rec = (n) => { D9.scn && D9.hud(0.016); D9.draw(); const s = D9.renderer.domElement; cc.width = s.width; cc.height = s.height; const x = cc.getContext('2d'); x.drawImage(s, 0, 0); if (B.on && B.ink) x.drawImage(B.ink, 0, 0, cc.width, cc.height); x.fillStyle = '#fff'; x.font = '600 18px system-ui'; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 5; if (B.on) x.fillText(B.list().map((k) => B.S.names[k]).join(' → ') + ' · ' + 'I'.repeat(B.on.lv), cc.width / 2, cc.height * 0.82); __save(n + '|' + cc.toDataURL('image/jpeg', 0.88).split(',')[1]); };
  for (let i = 0; i < T * 60 && !R.over; i++) {
    g.step(1 / 60, { steer: 0, ...bot9() }); if (g.r.state === 'under') st.under += 1 / 60;
    { wait -= 1 / 60;
      if (!q && wait <= 0 && B.usable()) { ev(cv, 'mousedown', 2, W / 2, H / 2); if (B.on) q = { t: 0, p: path[n++ % path.length] }; else { st.fail++; wait = 1; } }
      if (q) { q.t += 1 / 60; if (!B.on) { q = null; wait = 2; } else { const u = Math.min(1, q.t / 0.9), p = q.p === 'O' ? [0.18 * Math.cos(u * 7) - 0.18, 0.18 * Math.sin(u * 7)] : [q.p[0][0] + (q.p[1][0] - q.p[0][0]) * u, q.p[0][1] + (q.p[1][1] - q.p[0][1]) * u]; if (i % 2 === 0) ev(cv, 'pointermove', -1, W / 2 + p[0] * H, H / 2 - p[1] * H);
          if (q.t > 1.7) { ev(cv, 'mousedown', 0, W / 2 + p[0] * H, H / 2 - p[1] * H); ev(window, 'mouseup', 2, 0, 0); st.cast++; q = null; wait = 3.2; } } } }
    const d = g.cam.getWorldDirection(g.cam.position.clone()), y = Math.atan2(d.z, d.x); if (py !== null) st.yaw = Math.max(st.yaw, Math.abs(Math.atan2(Math.sin(y - py), Math.cos(y - py))) * 60); py = y;
    if (i % (window.EVERY || 8) === 0) rec(EL + String(f++).padStart(4, '0'));
  }
  st.hit = B.stat.hit - k0; L.push(JSON.stringify(st), 'место ' + me.place, 'кадров ' + f);
  [L, errs9]; }
