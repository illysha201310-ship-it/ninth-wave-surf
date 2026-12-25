// Мастерство стихии и артефакты: то, что растёт между гонками. Здесь правила, экран рисует club.js.
// Опыт стихии идёт за дело: применил, попал, свёл стихии, отбил удар. Очки кладутся в три ветки по три узла, раздать заново можно всегда.
import { KIT, AB } from './abilities.js';
export const NEED = [120, 280, 480, 720, 1000, 1320, 1680, 2080, 2520]; // опыт до уровней 1–9
export const lvOf = (xp) => { let l = 0; while (l < NEED.length && xp >= NEED[l]) l++; return l; };
const pc = (v) => Math.round(v * 100) + '%';
// узел: [id, имя, что даёт, ключ в Power.own, прибавка]
export const TREE = (el) => [
  { id: 'hit', name: 'Натиск', n: [0, 1, 2].map((i) => ({ id: 's' + i, name: AB[KIT[el][i]].name, txt: `сильнее на ${pc(0.18)}`, k: 's' + i, v: 0.18 })) },
  { id: 'run', name: 'Поток', n: [{ id: 'start', name: 'Разогрев', txt: 'старт с запасом силы +20', k: 'start', v: 0.2 }, { id: 'regen', name: 'Глубокий вдох', txt: 'сила копится быстрее', k: 'regen', v: 0.009 }, { id: 'orb', name: 'Жадные руки', txt: 'сгусток даёт больше силы', k: 'orb', v: 0.08 }] },
  { id: 'pace', name: 'Темп', n: [{ id: 'cheap', name: 'Лёгкая рука', txt: `силы дешевле на ${pc(0.14)}`, k: 'cheap', v: 0.14 }, { id: 'haste', name: 'Быстрое эхо', txt: `откат короче на ${pc(0.16)}`, k: 'haste', v: 0.19 }, { id: 's3', name: AB[KIT[el][3]].name, txt: `главная сила мощнее на ${pc(0.2)}`, k: 's3', v: 0.2 }] },
];
export const mast = (c, el) => ((c.mast ||= {})[el] ||= { xp: 0, on: [] });
export const free = (c, el) => { const m = mast(c, el); return lvOf(m.xp) - m.on.length; };
export const canTake = (c, el, b, i) => { const m = mast(c, el), T = TREE(el)[b]; return free(c, el) > 0 && !m.on.includes(T.n[i].id) && (i === 0 || m.on.includes(T.n[i - 1].id)); };
export function own(c, el) { const o = {}; if (!KIT[el]) return o; const m = mast(c, el); for (const T of TREE(el)) for (const q of T.n) if (m.on.includes(q.id)) o[q.k] = (o[q.k] || 0) + q.v; return o; }

// артефакты: у каждого испытание, которое засчитывается в любой гонке. Надеть можно два
export const ARTF = {
  aeol: { name: 'Мех Эола', ic: 'el_wind', txt: 'После дальнего прыжка держишься в воздухе дольше', how: 'Поймай 6 воздушных потоков за одну гонку', n: 6 },
  heph: { name: 'Искра Гефеста', ic: 'el_fire', txt: 'Заряд копится на четверть быстрее', how: 'Сорви чужой заряд 3 раза', n: 3, all: true },
  triton: { name: 'Раковина Тритона', ic: 'breach', txt: 'Кит всплывает чаще и отдаёт больше силы', how: 'Проедь по спине кита', n: 1 },
  shard: { name: 'Осколок трезубца', ic: 'el_water', txt: 'Первая встреча стихий в гонке даёт половину уровня', how: 'Устрой 5 разных встреч стихий', n: 5, all: true },
  eye: { name: 'Глаз циклопа', ic: 'x_shield', txt: 'Щит прощает: окно ответного удара шире вдвое', how: 'Отбей 3 удара в последний миг', n: 3, all: true },
  pearl: { name: 'Жемчужина Тефиды', ic: 'sun', txt: 'После падения возвращается четверть силы', how: 'Упади в гонке и всё равно приди первым', n: 1 },
  icar: { name: 'Перо Икара', ic: 'glide', txt: 'Чистый трюк от 1500 толкает вперёд', how: 'Сделай трюк на 3000 очков', n: 1 },
  thread: { name: 'Нить Ариадны', ic: 'x_seal', txt: 'Печать и обманка заряжаются на треть быстрее', how: 'Поймай печатью 3 соперников', n: 3, all: true },
};
export class Mastery {
  constructor(g, a) { this.g = g; this.a = a; this.c = () => a.save.career; this.reset(); g.race.bus.on('*', (e) => this.hear(e)); }
  reset() { this.xp = 0; this.got = []; this.r = { lift: 0, fall: 0 }; this.met = false; }
  has(k) { return this.g.race.on && this.g.race.arts && this.g.race.arts.includes(k); }
  add(n) { const R = this.g.race; if (R.kind !== 'lesson') this.xp += n; }
  // засчитать шаг испытания
  mark(k, n = 1, set) { const c = this.c(), A = ARTF[k]; if ((c.arts ||= {})[k]) return; c.artN ||= {}; c.artN[k] = set !== undefined ? Math.max(c.artN[k] || 0, set) : (c.artN[k] || 0) + n; if (c.artN[k] >= A.n) { c.arts[k] = 1; if ((c.worn ||= []).length < 2) c.worn.push(k); this.got.push(k); this.g.ui.toast(`Найден артефакт: ${A.name}`); this.g.audio.ring(); this.g.kick = 0.6; this.a.store(); } }
  hear(e) {
    const g = this.g, R = g.race, me = (q) => !!(q && q.me); if (e.type === 'begin') { this.reset(); return; } if (!R.on || R.kind === 'lesson') return;
    if (e.type === 'cast' && me(e.who)) this.add(e.ult ? 14 : 5); else if (e.type === 'hit' && me(e.by) && !me(e.who)) this.add(9);
    else if (e.type === 'meet' && (me(e.who) || me(e.by))) { this.add(12); setTimeout(() => this.mark('shard', 0, Object.keys(this.c().meets || {}).length)); if (this.has('shard') && !this.met) { this.met = true; const P = R.me.pow; if (P && ++P.ess >= 2) { P.ess = 0; P.pts++; P.wait = 0; } g.ui.toast('Осколок трезубца: половина уровня'); } }
    else if (e.type === 'counter' && me(e.who)) { this.add(16); this.mark('eye'); } else if (e.type === 'break' && me(e.by) && !me(e.who)) { this.add(12); this.mark('heph'); } else if (e.type === 'seal' && me(e.by) && !me(e.who)) { this.add(10); this.mark('thread'); }
    else if (e.type === 'lift' && (me(e.who) || !e.who)) this.mark('aeol', 0, ++this.r.lift);
    else if (e.type === 'fall' && me(e.who)) { this.r.fall++; if (this.has('pearl')) { g.flow = Math.min(1, g.flow + 0.25); g.ui.toast('Жемчужина Тефиды: сила вернулась'); } }
    else if (e.type === 'trick') { if (e.val >= 3000) this.mark('icar'); if (e.val >= 1500 && this.has('icar') && !(this.icT > g.t)) { this.icT = g.t + 3; R.boost(R.me, 0.14, 1.6); } }
    else if (e.type === 'whale' && e.k === 'ride') { this.add(15); this.mark('triton'); }
    else if (e.type === 'finish') { this.add(R.me.place === 1 ? 45 : 25); if (this.r.fall && R.me.place === 1 && R.all.length > 1) this.mark('pearl'); }
  }
  // конец гонки: опыт уходит в стихию
  bank(el) { if (!KIT[el] || !(this.xp > 0)) return null; const c = this.c(), m = mast(c, el), a = lvOf(m.xp); m.xp += Math.round(this.xp); const r = { el, xp: Math.round(this.xp), up: lvOf(m.xp) - a, lv: lvOf(m.xp), arts: this.got.slice() }; this.reset(); return r; }
}
