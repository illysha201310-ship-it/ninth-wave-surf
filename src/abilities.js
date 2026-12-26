// Способности (AbilitySystem): данные, энергия, уровни. Что именно происходит с водой, написано в spells.js.
// Любое применение это команда { who, slot, w, x, v, tg, k }: кто, что, куда, с каким зарядом. Клавиша, палец, голова соперника
// и когда-нибудь сеть присылают одно и то же. Новая способность = строка в AB, строка в KIT и функция в spells.js.
// kind: self без цели, foe по сопернику, line бросок, spot точка, zone участок, channel копится, пока держишь
export const EL = {
  fire: { name: 'Огонь', col: '#ff6a2a', say: 'Греет воду, рвёт лёд, живёт солнцем', like: 'солнце', team: 'forge' },
  water: { name: 'Вода', col: '#37c8ff', say: 'Меняет сам вал, течения и лёд', like: 'волнение и холод' },
  bolt: { name: 'Молния', col: '#a99bff', say: 'Заряжает воду, бьёт цепью, ждёт грозу', like: 'гроза и дождь' },
  earth: { name: 'Земля', col: '#e3b45a', say: 'Поднимает дно, двигает скалы', like: 'камни и мель' },
  // у боссов остались старые силы
  ice: { name: 'Лёд', col: '#7fdcff', npc: true }, wind: { name: 'Ветер', col: '#9ff5c8', npc: true }, tide: { name: 'Прилив', col: '#c79bff', npc: true },
};
// Пока в игре одна вода. Огонь, молния и земля остаются в коде: вернуть = дописать их сюда.
export const ELS = ['water'];
// cost: доля силы 0..1. cd: секунды. R: дальность, A: радиус, метров. l3: чем отличается третий уровень
export const AB = {
  f1: { el: 'fire', name: 'Выброс', kind: 'self', cost: 0.18, cd: 5, txt: 'Струя огня толкает вперёд, вода за доской кипит', l3: 'след горит вдвое дольше' },
  f2: { el: 'fire', name: 'Огненный шар', kind: 'line', cost: 0.2, cd: 4, R: 95, A: 6, txt: 'Бросок в точку. Топит лёд, раскаляет камень', l3: 'раскалывает стену' },
  f3: { el: 'fire', name: 'Гейзер', kind: 'channel', cost: 0.28, cd: 9, R: 80, A: 9, hold: 1.3, txt: 'Держи: вода закипает. Отпусти: столб подбросит любого', l3: 'второй столб следом' },
  f4: { el: 'fire', name: 'Комета', kind: 'self', ult: true, cost: 1, cd: 8, txt: 'Четыре секунды летишь огненным шаром', l3: 'на две секунды дольше' },
  t1: { el: 'water', name: 'Подъём', kind: 'self', cost: 0.18, cd: 6, txt: 'Вал под тобой вырастает и накрывает камни', l3: 'несёт за собой течение' },
  t2: { el: 'water', name: 'Водяной столб', kind: 'foe', cost: 0.26, cd: 8, R: 75, A: 4, txt: 'Поднимает соперника с воды, ход пропадает', l3: 'столб бьёт и соседей' },
  t3: { el: 'water', name: 'Мороз', kind: 'zone', cost: 0.22, cd: 7, R: 85, A: 15, txt: 'Участок волны замерзает: тебе ход, чужим скользко', l3: 'лёд держится дольше' },
  t4: { el: 'water', name: 'Большая вода', kind: 'self', ult: true, cost: 1, cd: 8, txt: 'Твоё направление растёт, соседние мельчают', l3: 'ещё выше' },
  b1: { el: 'bolt', name: 'Разряд', kind: 'self', cost: 0.18, cd: 5, txt: 'Бросок вперёд. На заряженной воде летит вдвое дальше', l3: 'цепляет двоих' },
  b2: { el: 'bolt', name: 'Удар в воду', kind: 'spot', cost: 0.24, cd: 7, R: 90, A: 6, txt: 'Молния в точку. Заряд растекается по воде', l3: 'бьёт дважды' },
  b3: { el: 'bolt', name: 'Цепь', kind: 'channel', cost: 0.24, cd: 8, R: 60, A: 0, hold: 1.4, auto: true, txt: 'Держи и копи заряд. Отпусти: молния прыгает по соперникам', l3: 'ещё два прыжка' },
  b4: { el: 'bolt', name: 'Гроза', kind: 'self', ult: true, cost: 1, cd: 8, txt: 'Приводит грозу: тучи, дождь, удары по всем впереди', l3: 'гроза дольше' },
  e1: { el: 'earth', name: 'Каменный трамплин', kind: 'self', cost: 0.18, cd: 6, txt: 'Дно поднимается перед доской: высокий вылет', l3: 'после вылета ход держится' },
  e2: { el: 'earth', name: 'Бросок скалы', kind: 'line', cost: 0.24, cd: 6, R: 85, A: 5, txt: 'Вырывает ближний камень и бросает. Он остаётся стоять', l3: 'осколки бьют рядом' },
  e3: { el: 'earth', name: 'Стена', kind: 'spot', cost: 0.26, cd: 9, R: 80, A: 7, txt: 'Скалы встают поперёк волны. Течение огибает их и ускоряется', l3: 'стена длиннее' },
  e4: { el: 'earth', name: 'Новый берег', kind: 'self', ult: true, cost: 1, cd: 8, txt: 'Дно поднимает твой вал впереди без провалов, у соседей встают камни', l3: 'вал ещё длиннее' },
};
export const KIT = { fire: ['f1', 'f2', 'f3', 'f4'], water: ['t1', 't2', 't3', 't4'], bolt: ['b1', 'b2', 'b3', 'b4'], earth: ['e1', 'e2', 'e3', 'e4'] };
export const MAXL = 3;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// сила одного гонщика. У игрока запас силы = g.flow: та же шкала, что копится трюками
export class Power {
  constructor(who, el, race, o = {}) { this.who = who; this.el = el; this.kit = KIT[el]; this.race = race; this.cd = [0, 0, 0, 0]; this.cd0 = [1, 1, 1, 1]; this.lv = [1, 1, 1, 1]; this.use = [0, 0, 0, 0]; this.pts = 0; this.ess = 0; this.got = 0; this.wait = 0; this.own = o.own || {}; this.lock = o.lock || [0, 0, 0, 0]; this.e9 = 0.25; if (who.me) race.g.flow = 0.35 + (this.own.start || 0); }
  get e() { return this.who.me ? this.race.g.flow : this.e9; } set e(v) { v = clamp(v, 0, 1); if (this.who.me) this.race.g.flow = v; else this.e9 = v; }
  can(c100) { return this.e >= c100 / 100 - 1e-4; } spend(c100) { if (!this.can(c100)) return false; this.e -= c100 / 100; return true; }
  ab(i) { return AB[this.kit[i]]; }
  cost(i) { return this.ab(i).cost * (this.ab(i).ult ? 1 : 1 - (this.own.cheap || 0)); }
  why(i) { return this.lock[i] ? 'lock' : this.cd[i] > 0 ? 'cd' : this.e < this.cost(i) - 1e-4 ? 'e' : null; }
  // сила удара: уровень в гонке × мастерство × погода
  mul(i) { return (1 + 0.22 * (this.lv[i] - 1)) * (1 + (this.own['s' + i] || 0)) * this.aff(); }
  aff() { return this.race.wx ? this.race.wx.aff(this.el, this.who) : 1; }
  step(dt) {
    for (let i = 0; i < 4; i++) this.cd[i] = Math.max(0, this.cd[i] - dt * (1 + (this.own.haste || 0))); this.e += dt * (0.026 + (this.own.regen || 0)) * this.aff() * (this.who.me ? 1 : 0.8 + 0.4 * this.who.d.wits);
    if (this.pts > 0 && (!this.who.me || (this.wait += dt) > 14)) { this.wait = 0; let b = 0; for (let i = 1; i < 3; i++) if (!this.lock[i] && this.lv[i] < MAXL && (this.lv[b] >= MAXL || this.use[i] > this.use[b])) b = i; this.up(b); }
  }
  // сгусток: запас и половина уровня
  orb() { this.got++; this.e += 0.16 + (this.own.orb || 0); return false; if (++this.ess >= 2 && this.lv.some((l, i) => l < MAXL && !this.lock[i])) { this.ess = 0; this.pts++; this.wait = 0; return true; } return false; }
  up(i) { if (this.pts <= 0 || this.lock[i] || this.lv[i] >= MAXL) return false; this.pts--; this.lv[i]++; this.wait = 0; const g = this.race.g; if (this.who.me) { g.audio.ring(); g.kick = Math.max(g.kick || 0, 0.5); if (g.ui.levelUp) g.ui.levelUp(i, this.lv[i]); } return true; }
}
