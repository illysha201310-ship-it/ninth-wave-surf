# Ужимает картинки внутри dist/a/*.js: JPEG -> WebP того же размера. Сетки и кости не трогает.
# Запуск: python -X utf8 -I tools/slim.py. Повторный запуск ничего не портит: уже ужатое пропускает.
import re, base64, json, struct, io, glob, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
def webp(d, q):
    im = Image.open(io.BytesIO(d))
    if im.format != 'JPEG': return None
    o = io.BytesIO(); im.save(o, 'WEBP', quality=q, method=5); r = o.getvalue(); return r if len(r) < len(d) * .92 else None
was = now = 0
for f in sorted(glob.glob('dist/a/*.js')):
    s = open(f, encoding='utf8').read(); L = re.findall(r'"([A-Za-z0-9+/=]{200,})"', s); was += len(s)
    if not L: now += len(s); continue
    m = max(L, key=len); b = base64.b64decode(m)
    if b[:4] != b'glTF':
        r = webp(b, 84) if b[:2] == b'\xff\xd8' else None
    else:
        jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); body = b[28 + jl:]; new = {}
        nor = {j['textures'][x['normalTexture']['index']]['source'] for x in j.get('materials', []) if 'normalTexture' in x}
        for n, i in enumerate(j.get('images', [])):
            v = j['bufferViews'][i['bufferView']]; d = body[v.get('byteOffset', 0):][:v['byteLength']]; w = webp(d, 86 if n in nor else 82)
            if w: new[i['bufferView']] = w; i['mimeType'] = 'image/webp'
        r = None
        if new:
            out = bytearray() # буфер 0 собираем заново; буферы meshopt без данных не трогаем
            for n, v in enumerate(j['bufferViews']):
                e = v.get('extensions', {}).get('EXT_meshopt_compression'); h = e if e else v
                if h.get('buffer', 0) != 0: continue
                d = new.get(n) or body[h.get('byteOffset', 0):][:h['byteLength']]
                while len(out) % 8: out.append(0)
                h['byteOffset'] = len(out); h['byteLength'] = len(d); out += d
            while len(out) % 4: out.append(0)
            j['buffers'][0]['byteLength'] = len(out); t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
            t += b' ' * (-len(t) % 4); r = struct.pack('<4sIIII', b'glTF', 2, 20 + len(t) + 8 + len(out), len(t), 0x4E4F534A) + t + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
    if r:
        z = s.replace(m, base64.b64encode(r).decode(), 1); open(f, 'w', encoding='utf8', newline='').write(z); print(os.path.basename(f), len(s) // 1024, '->', len(z) // 1024); now += len(z)
    else: now += len(s)
print('всего МБ', round(was / 2**20, 1), '->', round(now / 2**20, 1))
