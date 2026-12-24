# Скалы: сканы Poly Haven (CC0) по 0.4-1.8 млн треугольников -> три уровня подробности, свои нормали сохраняются.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
SRC = {'coast_rocks_01': (16000, 3000), 'coastal_cliff_02': (14000, 2600), 'namaqualand_cliff_02': (12000, 2200), 'coast_land_rocks_03': (9000, 1500), 'rock_moss_set_01': (9000, 1600)}
pick = [a[7:] for a in sys.argv if a.startswith('--only=')]
for k, (n0, n1) in SRC.items():
    if pick and k not in pick: continue
    clean(); bpy.ops.import_scene.gltf(filepath=f'{LIB}/ph/{k}/{k}.gltf'); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; print(k, [(o.name, tris(o), [round(v, 1) for v in o.dimensions]) for o in obs], flush=True); T = sum(tris(o) for o in obs); res = []
    for o in obs:
        only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=len(obs) == 1, rotation=True, scale=True); weld(o); nm = o.name; t = tris(o); l1 = o.copy(); l1.data = o.data.copy(); bpy.context.collection.objects.link(l1); decimate(o, max(300, n0 * t / T)); decimate(l1, max(80, n1 * t / T)); o.name = nm + '_L0'; l1.name = nm + '_L1'; res += [o, l1]
    if '--look' in sys.argv:
        for o in res: o.hide_render = o.name.endswith('_L1')
        D = max(max(o.dimensions) for o in res); look(os.environ['SHOT'] + f'/{k}.jpg', cam=(D * .5, -D * 1.1, D * .5), at=(0, 0, D * .08), fov=45, size=(800, 520))
    shrink(1024); export(k, res, q=80)
