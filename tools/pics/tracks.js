var TR9=[['lagoon',6,3],['reef',14,5],['cliffs',10,4],['neon',12,9]];
// кадры трасс
var D = D9, L = [], g = G9; __save('SIZE|960x540x1'); for (var [k, T, sd] of TR9) { D.race({ kind: 'speed', track: k, foes: ['mila', 'gus', 'ash'].map((q) => ({ ...D.FOES[q], el: null })), el: null, seed: sd, count: 0.1 }); go9(T); var c = g.race; for (var i = 0; i < c.foes.length; i++) { var f = c.foes[i]; f.air = null; f.w = g.w; f.r.x = g.r.pos.x + 9 + i * 11; } go9(0.3); shot9('T_' + k); L.push(k + ' ' + g.r.state); await new Promise((r) => setTimeout(r, 60)); } L.push(errs9); L;
