// Посчитанное один раз не считаем снова: рельеф и облака лежат в хранилище браузера.
// Ключ включает сам текст расчёта, поэтому после правки формулы старая копия не подойдёт. Нет хранилища: считаем как раньше.
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('369-keep', 1); r.onupgradeneeded = () => r.result.createObjectStore('v'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
const late = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('late')), ms))]);
const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };
let db = null;
export async function keep(name, src, len, make) {
  const id = hash(src);
  try { db ||= late(DB(), 600); const d = await db, v = await late(new Promise((ok, no) => { const r = d.transaction('v').objectStore('v').get(name); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), 1500); if (v && v.id === id && v.a.length === len) return v.a; } catch { /* считаем сами */ }
  const a = await make(); try { const d = await db; d.transaction('v', 'readwrite').objectStore('v').put({ id, a }, name); } catch { /* в следующий раз посчитаем снова */ } return a;
}
