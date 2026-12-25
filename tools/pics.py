# Картинки для лестницы и альбома: python -I tools/pics.py <папка кадров> dist/pic
# Кадры снимают tools/pics/*.js через tools/cdp.mjs: P_ портреты, T_ трассы, C_ живность
import sys, glob, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); total = 0
CROP = {'whale': .80, 'hippo': .72, 'dolphin': .80, 'octo': .92}
for p in sorted(glob.glob(src + '/[PTC]_*.jpg')):
    k = os.path.basename(p)[:-4]; im = Image.open(p).convert('RGB'); kind, n = k.split('_', 1); w, h = im.size
    if kind == 'C' and n in CROP: c = CROP[n]; im = im.crop((int(w*(1-c)/2), int(h*(1-c)/2), int(w*(1+c)/2), int(h*(1+c)/2)))
    size, name, q = ((288, 288), n, 86) if kind == 'P' else ((880, 495), 't_' + n, 80) if kind == 'T' else ((300, 300), 'c_' + n, 84)
    im.resize(size, Image.LANCZOS).save(f'{out}/{name}.jpg', quality=q, optimize=True, progressive=True); total += os.path.getsize(f'{out}/{name}.jpg')
print(len(os.listdir(out)), 'файлов', total // 1024, 'КБ')
