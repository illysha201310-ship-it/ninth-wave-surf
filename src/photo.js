// Плёнка Пеликана. G: снимок из объектива оператора. Он же снимает твою победу. Последние 12 снимков лежат в браузере (IndexedDB), никуда не отправляются.
import * as THREE from '../vendor/three.module.js';
const U9 = new THREE.Vector3(), D9 = new THREE.Vector3();
export class Photo {
  constructor(g, shot) { this.g = g; this.shot = shot; this.run = []; this.now = []; this.cd = 0; this.db = null; g.race.bus.on('begin', () => { this.now = []; this.won = null; this.cd = 0; this.want = null; }); }
  // просьба снять: птица ждёт до 0,7 с, пока героя не закроет доска
  ask(why = '') { const g = this.g; if (!(g.crew && g.crew.on)) { g.ui.toast('Оператор ещё не долетел'); return; } if (this.cd > g.t || this.want) return; this.want = { why, t: g.t + 0.7 }; }
  step() { const g = this.g, w = this.want; if (w) { const C = g.crew; U9.set(0, 1, 0).applyQuaternion(g.r.q); if (U9.dot(D9.subVectors(C.lens, g.r.pos).normalize()) > 0.05 || g.t > w.t) { this.want = null; this.take(w.why); } } const R = this.g.race; if (R.over && R.kind !== 'lesson' && R.me.place === 1 && R.endT > 1.5 && this.won !== R.ev) { this.won = R.ev; this.ask('Победа'); } }
  open() { return this.db ||= new Promise((ok) => { try { const q = indexedDB.open('ninth-film', 1); q.onupgradeneeded = () => q.result.createObjectStore('p', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } }); }
  async all() { const d = await this.open(); if (!d) return this.run.slice(); return new Promise((ok) => { const q = d.transaction('p').objectStore('p').getAll(); q.onsuccess = () => ok(q.result.sort((a, b) => b.id - a.id)); q.onerror = () => ok(this.run.slice()); }); }
  async keep(p) { this.run.unshift(p); if (this.run.length > 6) this.run.pop(); const d = await this.open(); if (!d) return; const L = await this.all(); const s = d.transaction('p', 'readwrite').objectStore('p'); s.put(p); for (const q of L.slice(11)) s.delete(q.id); }
  async drop(id) { this.run = this.run.filter((q) => q.id !== id); const d = await this.open(); if (d) d.transaction('p', 'readwrite').objectStore('p').delete(id); }
  // снять: сцена рисуется ещё раз из объектива птицы
  async take(why = '') {
    const g = this.g; if (this.cd > g.t || !g.crew || !g.crew.on) { if (!(g.crew && g.crew.on)) g.ui.toast('Оператор ещё не долетел'); return null; } this.cd = g.t + 1.2; g.crew.shoot(); const b = await this.shot(1280, 720); if (!b) return null;
    const p = { id: Date.now(), why, hero: g.riderDef ? g.riderDef.name : '', place: g.race.ev ? g.race.T.def.name : '', b }; this.now.unshift(p); await this.keep(p); if (g.race.on) g.race.emit('photo', { who: g.race.me }); if (g.ui.photo) g.ui.photo(p); return p;
  }
  save(p) { const a = document.createElement('a'), u = URL.createObjectURL(p.b); a.href = u; a.download = `ninth-wave-${p.id}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  can() { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'a.jpg', { type: 'image/jpeg' })] })); } catch { return false; } }
  async share(p) { const f = new File([p.b], 'ninth-wave.jpg', { type: 'image/jpeg' }); try { await navigator.share({ files: [f], title: 'Девятый вал' }); return true; } catch { return false; } }
}
