// Снимки героев и досок для меню. Запускать, когда поменялись модель, поза или рисунок: PORT=8810 bash tools/play/run.sh bake, потом bash tools/bake.sh <папка кадров>
var D = D9, L = [], w = (t) => new Promise((r) => setTimeout(r, t)), B = D.bake; D.hold = false; await w(1800); D.hold = true; for (const r of D.RIDERS) { const q = (G9.riders[r.id] ||= null); void q; }
for (const r of D.RIDERS) { G9.setLook(D.BOARDS[0], r); if (G9.rig.ready) await G9.rig.ready; await w(60); B.portraits([r]); __save('r_' + r.id + '|' + B.faces[r.id].split(',')[1]); }
await G9.crew.load(); if (G9.crew.ok) { B.portraits(G9.crew.rigs()); for (const k of ['tsypa', 'kolibri']) __save(k + '|' + B.faces[k].split(',')[1]); }
B.deckPics(); await w(400); B.deckPics(); for (const b of D.BOARDS) __save('b_' + b.id + '|' + B.decks[b.id].split(',')[1]); 'сняты: ' + D.RIDERS.length + ' героев, ' + D.BOARDS.length + ' досок';
