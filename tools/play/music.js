// Музыка: записываем 20 секунд в офлайн-контекст тем же проигрывателем, что и в игре, и сохраняем в файл для прослушивания.
{ const A = G9.audio.constructor, L = [], SR = 22050;
  for (const mood of ['race']) {
    const off = new OfflineAudioContext(1, SR * 20, SR), a = new A(); let now = 0;
    Object.defineProperty(off, 'state', { get: () => 'running' }); Object.defineProperty(off, 'currentTime', { get: () => now });
    a.ctx = off; a.mus = off.createGain(); a.mus.gain.value = 0.8; a.mus.connect(off.destination); a.send = off.createGain(); a.nb = off.createBuffer(1, SR, SR); { const d = a.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } a.step = 0; a.next = 0.05; a.mood = mood; a.hz = 1;
    for (now = 0; now < 19.5; now += 0.06) a.seq();
    const d = (await off.startRendering()).getChannelData(0); let peak = 0, sum = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    L.push(mood + ' пик ' + peak.toFixed(2) + ' средний ' + Math.sqrt(sum / d.length).toFixed(3));
    const b = new DataView(new ArrayBuffer(44 + d.length * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + d.length * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, d.length * 2, true); d.forEach((v, i) => b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v / Math.max(1, peak))) * 32000, true));
    let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); __save('music_' + mood + '|' + btoa(s));
  }
  [L, errs9]; }
