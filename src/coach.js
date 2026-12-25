// Тренеры с фабрики. Смотрят, что было в гонке, и говорят одно: самое слабое место. К совету дают личное задание на следующую гонку.
// Роли те же, что в OCEAN FACTORY: Пикси учит трюкам, Гвоздь отвечает за доску и камни, Барон за борьбу с соперниками, Ома за воду.
const T9 = [ // when: насколько это слабое место (0 = всё хорошо); need: событие, которое засчитает задание
  { id: 'rock', who: 'gvozd', n: 1, when: (s) => (s.crash >= 2 ? 2 + s.crash : 0), say: 'Камень видно за сто метров по белой пене. Уходи выше заранее, а не в последний миг.', task: 'Доедь без единого камня', end: (s) => s.crash === 0 },
  { id: 'fall', who: 'gvozd', n: 1, when: (s) => (s.fall >= 1 ? 2.5 + s.fall : 0), say: 'Ты падаешь на приземлении. Сядь в воду ровно: доска вдоль хода, нос чуть вниз.', task: 'Доедь без падений', end: (s) => s.fall === 0 },
  { id: 'broken', who: 'baron', n: 1, when: (s) => (s.lostCh >= 1 ? 3 + s.lostCh : 0), say: 'У тебя срывают заряд. Копи силу, когда рядом никого, или подними щит на E.', task: 'Примени главную силу и не дай её сорвать', on: (e, me) => e.type === 'cast' && me(e.who) && e.ult },
  { id: 'hurt', who: 'baron', n: 1, when: (s) => (s.hurt >= 2 && !s.block ? 2 + s.hurt : 0), say: 'В тебя попадают, а щит простаивает. E за треть секунды до удара, и удар уйдёт обратно.', task: 'Поймай один удар щитом', on: (e, me) => (e.type === 'block' || e.type === 'counter') && me(e.who) },
  { id: 'lazy', who: 'baron', n: 3, when: (s) => (s.el && s.cast < 4 ? 4 : 0), say: 'Сила копится сама, а ты её возишь домой. Трать: к концу гонки запас ничего не стоит.', task: 'Попади силой 3 раза', on: (e, me) => e.type === 'hit' && me(e.by) && !me(e.who) },
  { id: 'hop', who: 'oma', n: 4, when: (s) => (s.hops < 3 ? 2.4 : 0), say: 'Вода живёт кусками. Где вал оседает, там скорости нет. Смотри на карту сверху и уходи туда, где горб.', task: 'Смени вал 4 раза', hops: true },
  { id: 'trick', who: 'piksi', n: 2, when: (s) => (s.trick < 2 ? 2.2 : 0), say: 'Ты едешь как почтальон! Прыгни и крути: каждый трюк даёт силу. S и пробел, дальше A или D.', task: 'Сделай 2 трюка от 800', on: (e) => e.type === 'trick' && e.val >= 800 },
  { id: 'meet', who: 'oma', n: 1, when: (s) => (s.el && !s.meet ? 1.6 : 0), say: 'Стихии любят встречаться. Ударь молнией по воде с паром или огнём по льду и посмотри, что выйдет.', task: 'Устрой одну встречу стихий', on: (e, me) => e.type === 'meet' && (me(e.who) || me(e.by)) },
  { id: 'break', who: 'baron', n: 1, when: (s) => (s.el && !s.broke ? 1.3 : 0), say: 'Когда соперник светится, он стоит и копит. Это лучшая секунда, чтобы ударить.', task: 'Сорви один чужой заряд', on: (e, me) => e.type === 'break' && me(e.by) && !me(e.who) },
  { id: 'air', who: 'piksi', n: 2, when: (s) => (!s.glide ? 1.1 : 0), say: 'Над паром и ветром воздух держит. Прыгни и держи Q: полетишь, как я!', task: 'Поймай 2 воздушных потока', on: (e) => e.type === 'glide' },
];
export const TASK = Object.fromEntries(T9.map((t) => [t.id, t]));
const NAME = { gvozd: 'Гвоздь', baron: 'Барон', piksi: 'Пикси', oma: 'Ома' };
export class Coach {
  constructor(g, a) { this.g = g; this.a = a; this.s = {}; g.race.bus.on('*', (e) => this.hear(e)); }
  hear(e) {
    const R = this.g.race, me = (q) => !!(q && q.me), s = this.s; if (e.type === 'begin') { this.s = { crash: 0, fall: 0, lostCh: 0, hurt: 0, block: 0, cast: 0, hops: 0, trick: 0, meet: 0, broke: 0, glide: 0, el: !!R.ev.el }; this.n = 0; this.ok = false; return; } if (!R.on || R.kind === 'lesson') return;
    if (e.type === 'crash') s.crash++; else if (e.type === 'fall' && me(e.who)) s.fall++; else if (e.type === 'break') { if (me(e.who)) s.lostCh++; else if (me(e.by)) s.broke++; } else if (e.type === 'hit' && me(e.who) && e.by && !me(e.by)) s.hurt++; else if (e.type === 'block' || e.type === 'counter') { if (me(e.who)) s.block++; } else if (e.type === 'cast' && me(e.who)) s.cast++; else if (e.type === 'trick' && e.val >= 800) s.trick++; else if (e.type === 'meet' && (me(e.who) || me(e.by))) s.meet++; else if (e.type === 'glide') s.glide++;
    const t = TASK[(this.a.save.career.task || {}).id]; if (t && t.on && !this.ok && t.on(e, me) && ++this.n >= t.n) this.win(t);
  }
  win(t) { this.ok = true; this.a.save.stars += 40; this.a.save.career.task = null; this.done = t; this.g.ui.toast(`${NAME[t.who]}: задание сделано, +40`); this.g.audio.ring(); this.a.store(); }
  // после гонки: закрыть задание и дать следующее
  after(r) {
    const c = this.a.save.career, s = this.s; s.hops = r.hops || 0; const old = TASK[(c.task || {}).id]; this.done = this.ok ? this.done : null; if (old && !this.ok && r.time !== undefined && ((old.end && old.end(s)) || (old.hops && s.hops >= old.n))) this.win(old);
    let b = null, v = 0; for (const t of T9) { const k = t.when(s) * (c.lastTip === t.id ? 0.4 : 1); if (k > v) { v = k; b = t; } } if (!b) return { done: this.done, tip: null }; c.lastTip = b.id; c.task = { id: b.id }; this.a.store(); return { done: this.done, tip: { who: b.who, name: NAME[b.who], say: b.say, task: b.task } };
  }
}
