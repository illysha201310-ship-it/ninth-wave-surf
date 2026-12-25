// Шина событий гонки. Кто угодно сообщает (emit), кто угодно слушает (on): судья, комментаторы, характеры соперников, тренер, звук.
// Событие: { type, t, who, by, ... }. Память последних событий нужна NPC и комментаторам.
export class Bus {
  constructor() { this.L = {}; this.mem = []; this.t = 0; }
  on(type, fn) { (this.L[type] ||= []).push(fn); return this; }
  emit(type, d = {}) { const e = { type, t: this.t, ...d }; this.mem.push(e); if (this.mem.length > 160) this.mem.splice(0, 60); for (const f of this.L[type] || []) f(e); for (const f of this.L['*'] || []) f(e); return e; }
  // сколько раз за последние T секунд
  count(type, T, ok) { let n = 0; for (let i = this.mem.length - 1; i >= 0; i--) { const e = this.mem[i]; if (this.t - e.t > T) break; if (e.type === type && (!ok || ok(e))) n++; } return n; }
  clear() { this.mem.length = 0; this.t = 0; }
}
