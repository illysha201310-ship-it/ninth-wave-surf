// Обучение в первой гонке: четыре жеста по очереди, каждый засчитывается, когда его сделали в игре.
const STEPS = [
  ['lift', 'Нажми на героя и веди мышь ВВЕРХ, отпусти', 'вода поднимет тебя на вал', '↑'],
  ['side', 'Зажми кнопку и веди ВБОК, отпусти', 'удар водой по сопернику', '← →'],
  ['guard', 'Веди ВВЕРХ сбоку от героя', 'водяная стенка против чужого удара', '↕'],
  ['two', 'Зажми ОБЕ кнопки, веди и отпусти почти разом', 'ЦУНАМИ: сносит всех впереди', '✦'],
];
export class Teach {
  constructor(g, race) { this.g = g; this.race = race; this.i = 0; this.on = false; this.seen = 0; race.bus.on('form', (e) => this.hear(e)); addEventListener('keydown', (e) => { if (this.on && e.code === 'Enter') this.done(); }); }
  get taught() { try { return !!localStorage.getItem('taught9'); } catch { return false; } }
  hear(e) { if (!this.on) return; const want = STEPS[this.i][0]; if (want === 'two' ? e.pair : e.list.includes(want)) { this.g.audio.ring(); this.g.ui.toast('Есть! ' + STEPS[this.i][2]); this.seen++; if (++this.i >= STEPS.length) this.done(); else this.paint(); } }
  done() { this.on = false; if (this.box) this.box.style.display = 'none'; try { localStorage.setItem('taught9', '1'); } catch {} }
  paint() {
    if (!this.box) { const d = (this.box = document.createElement('div')); d.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);min-width:300px;max-width:86vw;padding:9px 20px;border-radius:16px;background:rgba(4,22,42,.82);border:2px solid #6ff0ff;color:#fff;font:700 16px/1.35 system-ui;text-align:center;pointer-events:none;z-index:8'; document.body.appendChild(d); }
    const [, how, why, ic] = STEPS[this.i]; this.box.style.display = ''; this.box.innerHTML = `<small style="color:#6ff0ff">ОБУЧЕНИЕ ${this.i + 1} из ${STEPS.length} · Enter — пропустить</small><div style="font-size:30px;color:#6ff0ff">${ic}</div>${how}<br><span style="font-weight:400;opacity:.8">${why}</span>`;
  }
  // пока учим: вода в руках не кончается и соперники не бьют
  step() {
    const R = this.race, live = R.on && R.go && !R.over && !R.les;
    if (!this.on && live && !this.taught && !this.seen) { this.on = true; this.i = 0; this.paint(); }
    if (!this.on) return; if (!live) { this.on = false; this.box.style.display = 'none'; return; }
    if (R.me.pow) R.me.pow.e = 1; const b = this.g.bend; if (b) { b.thWait = 6; }
  }
}
