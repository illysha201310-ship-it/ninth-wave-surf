# Записывает реплики комментаторов нейроголосами (edge-tts). Реплики с подстановками ({он}, {n}) пропускаются.
# Запуск после правки реплик: python -X utf8 tools/voice.py
import asyncio, io, os, re, edge_tts
root = os.path.join(os.path.dirname(__file__), '..')
src = io.open(os.path.join(root, 'src/broadcast.js'), encoding='utf-8').read()
def h(s):
    x = 2166136261
    for c in s: x = ((x ^ ord(c)) * 16777619) & 0xffffffff
    return format(x, '08x')
lines = {(w, t) for w, t in re.findall(r"\[([TK]), '((?:[^'\\]|\\.)*)'\]", src) if '{' not in t}
out = os.path.join(root, 'dist/voice'); os.makedirs(out, exist_ok=True)
async def one(sem, who, text):
    f = os.path.join(out, h(text) + '.mp3')
    if os.path.exists(f) and os.path.getsize(f) > 1000: return
    loud = '!' in text
    say = text.replace('НЕЕЕТ', 'Не-е-ет').lower().capitalize()
    if who == 'T': v, r, p, vol = 'ru-RU-DmitryNeural', '+28%' if loud else '+14%', '+38Hz' if loud else '+22Hz', '+30%' if loud else '+10%'
    else: v, r, p, vol = 'ru-RU-SvetlanaNeural', '+14%' if loud else '+6%', '+10Hz' if loud else '-2Hz', '+15%' if loud else '+0%'
    async with sem:
        for k in range(5):
            try:
                await edge_tts.Communicate(say, v, rate=r, pitch=p, volume=vol).save(f + '.part'); os.replace(f + '.part', f); return
            except Exception as e:
                if k == 4: print('не записалась:', text, e)
                await asyncio.sleep(3 + 3 * k)
async def main():
    sem = asyncio.Semaphore(1)
    await asyncio.gather(*(one(sem, w, t) for w, t in lines))
    have = sorted(h(t) for _, t in lines if os.path.exists(os.path.join(out, h(t) + '.mp3')) and os.path.getsize(os.path.join(out, h(t) + '.mp3')) > 1000)
    io.open(os.path.join(root, 'src/voicelist.js'), 'w', encoding='utf-8').write("// создано tools/voice.py\nexport const CLIPS = new Set('%s'.split(' '));\n" % ' '.join(have))
    print('реплик', len(lines), 'записано', len(have), 'КБ', sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) // 1024)
asyncio.run(main())
