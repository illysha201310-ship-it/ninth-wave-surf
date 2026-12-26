// Лучшие моменты: короткие ролики прямо из игры. Запись идёт не всегда, а когда пахнет делом (замах врага, босс, поток почти пойман, финиш рядом).
// Ничего не случилось: плёнка выбрасывается. Случилось: дописываем две секунды и кладём в браузер игрока. Хранится 8 роликов, никуда не отправляется.
const W = 960, H = 540, MAX = 14, KEEP = 8;
export class Clips {
  constructor(g, src) {
    this.g = g; this.src = src; this.on = true; this.rec = null; this.want = null; this.cd = 0; this.now = []; this.n = 0; this.hot = 0; this.stat = { start: 0, drop: 0, kept: 0 }; this.type = typeof MediaRecorder === 'undefined' ? '' : ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
    g.race.bus.on('begin', () => { this.stop(false); this.now = []; this.n = 0; this.cd = 0; });
  }
  get ok() { return this.on && !!this.type && !this.off && !document.hidden; }
  heat(t = 1.5) { this.hot = Math.max(this.hot, t); }
  start() { if (!this.cv) { this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.x = this.cv.getContext('2d', { alpha: false }); } try { const st = this.cv.captureStream(30), r = new MediaRecorder(st, { mimeType: this.type, videoBitsPerSecond: 9e6 }), q = { r, st, t: 0, parts: [], keep: null }; r.ondataavailable = (e) => { if (e.data.size) q.parts.push(e.data); }; r.onstop = () => { for (const k of st.getTracks()) k.stop(); if (q.keep) this.save(q); }; r.start(); this.rec = q; this.stat.start++; } catch { this.off = true; this.rec = null; } }
  stop(keep) { const q = this.rec; if (!q) return; this.rec = null; if (!keep) { q.keep = null; this.stat.drop++; } try { if (q.r.state !== 'inactive') q.r.stop(); } catch { /* запись уже закрыта */ } }
  // момент случился. top: насколько он важен
  moment(title, top = 3, sub = '') { if (!this.ok || !this.rec || this.n >= 5 && top < 8) return false; const k = this.rec.keep; if (k) { if (top > k.top) Object.assign(k, { title, top, sub }); k.end = Math.min(MAX + 3, this.rec.t + 1.8); return true; } if (this.cd > 0 && top < 8) return false; this.rec.keep = { title, top, sub, at: this.rec.t, end: this.rec.t + 1.8 }; return true; }
  // после рисования кадра
  frame(dt) {
    this.cd -= dt; this.hot -= dt; const g = this.g, R = g.race; if (!this.ok || !R.on || R.kind === 'lesson' || !R.go) { if (this.rec) this.stop(!!this.rec.keep); return; }
    const w = R.wild, z = R.zone; if (z && (z.on ? z.t0 > g.t - 3 : z.z > 0.55) || w && w.on && (w.cur && w.boss || w.cur && w.hp <= 1) || !w?.on && R.goal - g.r.pos.x < 260 || g.r.state === 'air' && !(g.r.air && g.r.air.hop) || R.riv?.duel) this.heat(1.2);
    if (!this.rec) { if (this.hot > 0 && this.cd <= 0) this.start(); else return; if (!this.rec) return; } const q = this.rec, x = this.x, s = this.src, a = s.width / s.height, b = W / H; q.t += dt; let sx = 0, sy = 0, sw = s.width, sh = s.height; if (a > b) { sw = sh * b; sx = (s.width - sw) / 2; } else { sh = sw / b; sy = (s.height - sh) / 2; } x.drawImage(s, sx, sy, sw, sh, 0, 0, W, H);
    x.fillStyle = '#fff1d6'; x.font = '800 20px Bahnschrift, Arial, sans-serif'; x.textAlign = 'right'; x.globalAlpha = 0.8; x.fillText('ДЕВЯТЫЙ ВАЛ', W - 22, 34); x.globalAlpha = 1; if (q.keep) { const u = Math.min(1, (q.t - q.keep.at) / 0.25); x.save(); x.translate(-420 * (1 - u), 0); x.fillStyle = '#04182ae6'; x.beginPath(); x.moveTo(0, H - 104); x.lineTo(470, H - 104); x.lineTo(440, H - 34); x.lineTo(0, H - 34); x.fill(); x.fillStyle = '#ffc83d'; x.textAlign = 'left'; x.font = '800 28px Bahnschrift, Arial, sans-serif'; x.fillText(q.keep.title, 24, H - 70, 400); x.fillStyle = '#fff1d6'; x.font = '600 17px Bahnschrift, Arial, sans-serif'; x.fillText(q.keep.sub, 24, H - 46, 400); x.restore(); }
    if (q.keep ? q.t > q.keep.end : q.t > MAX || this.hot < -1.5) { const k = !!q.keep; this.stop(k); this.cd = k ? 12 : 0.2; }
  }
  save(q) { const b = new Blob(q.parts, { type: q.r.mimeType }), k = q.keep; if (b.size < 20000 || q.t < 1.5) return; const p = { id: Date.now(), title: k.title, sub: k.sub, top: k.top, len: +q.t.toFixed(1), hero: this.g.riderDef ? this.g.riderDef.name : '', b }; this.n++; this.stat.kept++; this.now.unshift(p); this.put(p); if (this.ready) this.ready(p); }
  open() { return this.db ||= new Promise((ok) => { try { const q = indexedDB.open('ninth-clips', 1); q.onupgradeneeded = () => q.result.createObjectStore('c', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } }); }
  async all() { const d = await this.open(); if (!d) return this.now.slice(); return new Promise((ok) => { const q = d.transaction('c').objectStore('c').getAll(); q.onsuccess = () => ok(q.result.sort((a, b) => b.top - a.top || b.id - a.id)); q.onerror = () => ok(this.now.slice()); }); }
  async put(p) { const d = await this.open(); if (!d) return; const L = await this.all(); const s = d.transaction('c', 'readwrite').objectStore('c'); s.put(p); for (const o of L.filter((o) => o.id !== p.id).slice(KEEP - 1)) s.delete(o.id); }
  async drop(id) { this.now = this.now.filter((p) => p.id !== id); const d = await this.open(); if (d) d.transaction('c', 'readwrite').objectStore('c').delete(id); }
  file(p) { const mp4 = /mp4/.test(p.b.type); return new File([p.b], `ninth-wave-${p.id}.${mp4 ? 'mp4' : 'webm'}`, { type: mp4 ? 'video/mp4' : 'video/webm' }); }
  load(p) { const f = this.file(p), a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  can(p) { try { return !!(navigator.canShare && navigator.canShare({ files: [this.file(p)] })); } catch { return false; } }
  async share(p) { try { await navigator.share({ files: [this.file(p)], title: `Девятый вал: ${p.title}` }); } catch { /* игрок передумал */ } }
}
