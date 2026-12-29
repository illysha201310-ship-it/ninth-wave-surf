// Обучение в первой гонке: четыре жеста по очереди, каждый засчитывается, когда его сделали в игре.
const STEPS = [
  ['lift', 'Нажми на героя и веди мышь ВВЕРХ, отпусти', 'вода поднимет тебя на вал', '↑'],
  ['side', 'Зажми кнопку и веди ВБОК, отпусти', 'вода бросит доску по стене в ту сторону', '← →'],
  ['jet', 'Нарисуй любую линию ВПЕРЁД по волне', 'по ней побежит течение, едешь в нём быстрее', '↝'],
  ['two', 'Зажми ОБЕ кнопки, веди и отпусти почти разом', 'попутный вал подхватит и понесёт', '✦'],
];
export class Teach {
  constructor(g, race) { this.g = g; this.race = race; this.i = 0; this.on = false; this.seen = 0; race.bus.on('form', (e) => this.hear(e)); addEventListener('keydown', (e) => { if (this.on && e.code === 'Enter') this.done(); }); }
  get taught() { try { return !!localStorage.getItem('taught9'); } catch { return false; } }
  hear(e) { if (!this.on) return; const want = STEPS[this.i][0]; if (want === 'two' ? e.pair : e.list.includes(want)) { this.g.audio.ring(); this.g.ui.toast('Есть! ' + STEPS[this.i][2]); this.seen++; if (++this.i >= STEPS.length) this.done(); else this.paint(); } }
  done() { this.on = false; if (this.box) this.box.style.display = 'none'; try { localStorage.setItem('taught9', '1'); } catch {} }
  paint() {
    if (!this.box) { const d = (this.box = document.createElement('div')); d.id = 'teach9'; document.body.appendChild(d); }
    const [, how, why, ic] = STEPS[this.i]; this.box.style.display = ''; this.box.innerHTML = `<i>${ic}</i><p><small>Урок ${this.i + 1} из ${STEPS.length}</small><b>${document.body.classList.contains('touch') ? how.replace('веди мышь', 'веди палец').replace(/мышью/g, 'пальцем').replace(/мышь/g, 'палец') : how}</b><span>${why}</span>${document.body.classList.contains('touch') ? '' : '<small>Enter: пропустить</small>'}</p>`;
  }
  // пока учим: вода в руках не кончается
  step() {
    const R = this.race, live = R.on && R.go && !R.over && !R.les;
    if (!this.on && live && !this.taught && !this.seen) { this.on = true; this.i = 0; this.paint(); }
    if (!this.on) return; if (!live) { this.on = false; this.box.style.display = 'none'; return; }
    if (R.me.pow) R.me.pow.e = 1;
  }
}
