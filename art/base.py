# Этап 1 персонажей: тело Blender Studio (CC0) -> веса костей -> поза чертежа игры -> карта нормалей.
# Запуск: blender -b -P base.py -- male|female. Результат: work/base_<пол>.blend (тело, глаза, веса, развёртка, нормали)
# Оси здесь: лицо смотрит в -Y, вверх Z. Игра: лицо в -z, вверх y. Поворот делает people.py при выгрузке.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np
WHO = sys.argv[-1]; WORK = os.path.join(LIB, '..', 'work'); SRC = LIB + '/human/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend'
J = {'male': dict(sh=(.163, .0, 1.345), el=(.283, .003, 1.105), wr=(.363, -.060, .905), tip=(.432, -.108, .735), hip=(.095, -.012, .885), kn=(.134, .008, .475), an=(.173, .048, .088), nk=1.50, top=1.684),
     'female': dict(sh=(.152, .008, 1.300), el=(.262, .022, 1.040), wr=(.348, -.045, .852), tip=(.415, -.090, .705), hip=(.090, -.002, .862), kn=(.107, .006, .465), an=(.122, .032, .082), nk=1.462, top=1.641)}[WHO]
SH = {'male': .166, 'female': .150}[WHO]; UA, LA = .285, .265
T = dict(sh=(SH, 0, 1.235), hip=(.084, 0, .79), kn=(.084, 0, .425), an=(.084, 0, .075)); D = Vector((.8, 0, -.6)); T['el'] = tuple(Vector(T['sh']) + D * UA); T['wr'] = tuple(Vector(T['sh']) + D * (UA + LA)); T['tip'] = tuple(Vector(T['sh']) + D * (UA + LA + .178))
clean(); n0 = f'GEO-body_{WHO}_realistic'
with bpy.data.libraries.load(SRC) as (a, b): b.objects = [n for n in a.objects if n.startswith(n0)]
obs = list(b.objects)
for o in obs: bpy.context.collection.objects.link(o)
bpy.context.view_layer.update(); body = next(o for o in obs if o.name == n0); eyes = [o for o in obs if '.eye' in o.name]
for o in obs: only(o); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
hi = body.copy(); hi.data = body.data.copy(); bpy.context.collection.objects.link(hi); hi.modifiers[0].levels = 3; mod_ = hi.modifiers[0].name; only(hi); bpy.ops.object.modifier_apply(modifier=mod_)
only(body); body.modifiers[0].levels = 1; body.modifiers[0].sculpt_levels = 1; bpy.ops.object.multires_base_apply(modifier=body.modifiers[0].name); bpy.ops.object.modifier_remove(modifier=body.modifiers[0].name)
xs = [(body.matrix_world @ v.co).x for v in body.data.vertices]; cx = (min(xs) + max(xs)) / 2
for o in (body, hi, *eyes): o.location.x -= cx; only(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
# развёртка: швы художника, лицо крупнее, всё в один квадрат
me = body.data; uv = me.uv_layers[0].data
for l in me.loops:
    if me.vertices[l.vertex_index].co.z > J['nk'] - .03: u = uv[l.index].uv; c = Vector((math.floor(u.x) + .5, math.floor(u.y) + .5)); uv[l.index].uv = c + (u - c) * 1.0
def island_scale():
    only(body); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.context.scene.tool_settings.use_uv_select_sync = True; bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for l in me.loops:
        if me.vertices[l.vertex_index].co.z > J['nk'] + .0: pass
    b = bmesh.new(); b.from_mesh(me); L = b.loops.layers.uv[0]; seen = set()
    for f in b.faces: # острова развёртки обходом по общим UV
        if f.index in seen: continue
        isl, st = [], [f]; seen.add(f.index)
        while st:
            g = st.pop(); isl.append(g)
            for l in g.loops:
                for k in l.edge.link_loops:
                    if k.face.index not in seen and ((k.link_loop_next[L].uv - l[L].uv).length < 1e-5 and (k[L].uv - l.link_loop_next[L].uv).length < 1e-5): seen.add(k.face.index); st.append(k.face)
        z = sum(g.calc_center_median().z for g in isl) / len(isl); k = 2.1 if z > J['nk'] - .02 else 1.0
        for g in isl:
            for l in g.loops: l[L].uv = l[L].uv * k
    b.to_mesh(me); b.free()
    only(body); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004, rotate=True, scale=True, udim_source='CLOSEST_UDIM'); bpy.ops.object.mode_set(mode='OBJECT')
    u = [d.uv for d in me.uv_layers[0].data]; mx = max(max(q.x for q in u), max(q.y for q in u)); mn = min(min(q.x for q in u), min(q.y for q in u)); print('развёртка', round(mn, 3), round(mx, 3))
    sx = math.floor(min(q.x for q in u)); sy = math.floor(min(q.y for q in u))
    for d in me.uv_layers[0].data: d.uv = (d.uv.x - sx, d.uv.y - sy)
island_scale()
body.data.materials.clear(); m = mat('skin_' + WHO, rough=.5); body.data.materials.append(m); hi.data.materials.clear(); hi.data.materials.append(mat('h'))
no = bake(body, hi, 'NORMAL', 1024, 'skin_n_' + WHO, .012, 6); ao = bake(body, None, 'AO', 1024, 'skin_ao_' + WHO, samples=24) if False else None
bpy.data.objects.remove(hi); print('нормали готовы', flush=True)
# скелет и тепловые веса
arm = bpy.data.armatures.new('A'); ao_ = bpy.data.objects.new('A', arm); bpy.context.collection.objects.link(ao_); only(ao_); bpy.ops.object.mode_set(mode='EDIT')
def bone(n, a, b, p=None):
    e = arm.edit_bones.new(n); e.head, e.tail = a, b
    if p: e.parent = arm.edit_bones[p]
zc = (J['hip'][2] + J['sh'][2]) / 2; bone('pel', (0, .0, J['hip'][2] - .03), (0, .0, zc - .03)); bone('ch', (0, .0, zc - .03), (0, .0, J['sh'][2] + .03), 'pel'); bone('hd', (0, -.02, J['nk'] - .02), (0, -.05, J['top'] - .02), 'ch')
for s, g in (('F', 1), ('B', -1)):
    q = {k: Vector((v[0] * g, v[1], v[2])) for k, v in J.items() if isinstance(v, tuple)}; bone('ua' + s, q['sh'], q['el'], 'ch'); bone('la' + s, q['el'], q['wr'], 'ua' + s); bone('h' + s, q['wr'], q['tip'], 'la' + s); bone('ul' + s, q['hip'], q['kn'], 'pel'); bone('ll' + s, q['kn'], q['an'], 'ul' + s); bone('f' + s, q['an'], (q['an'].x + .03 * g, q['an'].y - .14, .02), 'll' + s)
bpy.ops.object.mode_set(mode='OBJECT'); only(ao_, body); body.select_set(True); bpy.context.view_layer.objects.active = ao_; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); names = [g.name for g in body.vertex_groups]; print('кости', names)
N = len(me.vertices); W = np.zeros((N, len(names)))
for v in me.vertices:
    for g in v.groups: W[v.index, g.group] = g.weight
S = W.sum(1); print('без весов', int((S < .01).sum())); W /= np.maximum(S, 1e-6)[:, None]
for m_ in list(body.modifiers): body.modifiers.remove(m_)
body.parent = None; bpy.data.objects.remove(ao_)
# поза чертежа
P = np.array([v.co[:] for v in me.vertices]); G = .925 if WHO == 'male' else .95; HK = 1.09 if WHO == 'male' else 1.10
src = [0, J['an'][2], J['kn'][2], J['hip'][2], J['sh'][2], J['nk'], J['top']]; dst = [0, .075, .425, .79, 1.235, 1.385, 1.385 + (J['top'] - J['nk']) * HK]
def torso(p): z = np.interp(p[:, 2], src, dst); k = G + (HK - G) * np.clip((p[:, 2] - (J['nk'] - .06)) / .07, 0, 1); return np.stack([p[:, 0] * k * (1 if WHO == 'male' else 1), (p[:, 1] + .010) * k - .004, z], 1)
def seg(p, a0, a1, b0, b1, g, f0=(0, -1, 0), f1=(0, -1, 0), s=None):
    a0, a1, b0, b1 = map(np.array, (a0, a1, b0, b1)); da, db = a1 - a0, b1 - b0; la, lb = np.linalg.norm(da), np.linalg.norm(db); da, db = da / la, db / lb; fr = lambda d, f: (lambda q: q / np.linalg.norm(q))(np.array(f, float) - d * np.dot(d, f)); fa, fb = fr(da, f0), fr(db, f1); ra, rb = np.cross(da, fa), np.cross(db, fb); q = p - a0; return b0 + np.outer(q @ da, db) * (s or lb / la) + g * (np.outer(q @ fa, fb) + np.outer(q @ ra, rb))
feet = P[(P[:, 2] < .05) & (P[:, 0] > 0)]; toe = feet[feet[:, 1] < np.quantile(feet[:, 1], .25)].mean(0); heel = feet[feet[:, 1] > np.quantile(feet[:, 1], .8)].mean(0); fd = toe - heel; fd[2] = 0; fd /= np.linalg.norm(fd); print('стопа', fd.round(2))
R = np.zeros_like(P); A = {n: None for n in names}
for i, n in enumerate(names):
    if n in ('pel', 'ch', 'hd'): q = torso(P)
    else:
        g = 1 if n[-1] == 'F' else -1; M = lambda v: (v[0] * g, v[1], v[2]); k = n[:-1]
        if k == 'ua': q = seg(P, M(J['sh']), M(J['el']), M(T['sh']), M(T['el']), G)
        elif k == 'la': q = seg(P, M(J['el']), M(J['wr']), M(T['el']), M(T['wr']), G)
        elif k == 'h': q = seg(P, M(J['wr']), M(J['tip']), M(T['wr']), M(T['tip']), .98, s=1.0)
        elif k == 'ul': q = seg(P, M(J['hip']), M(J['kn']), M(T['hip']), M(T['kn']), G * .98)
        elif k == 'll': q = seg(P, M(J['kn']), M(J['an']), M(T['kn']), M(T['an']), G)
        else: a = np.array(M(J['an'])); q = P - a; u = np.array((fd[0] * g, fd[1], 0)); v = np.cross((0, 0, 1), u); u1 = np.array((.05 * g, -1, 0)); u1 /= np.linalg.norm(u1); v1 = np.cross((0, 0, 1), u1); q = np.array(M(T['an'])) + .94 * (np.outer(q @ u, u1) + np.outer(q @ v, v1)) + np.outer(q[:, 2], (0, 0, 1)) * (.075 / J['an'][2])
    R += q * W[:, i:i + 1]
for v in me.vertices: v.co = R[v.index]
me.update(); mod(body, 'CORRECTIVE_SMOOTH', factor=.5, iterations=2, use_only_smooth=True) if False else None
E = [np.array([v.co[:] for v in e.data.vertices]) for e in eyes]
for e, p in zip(eyes, E):
    q = torso(p); c = q.mean(0); r = np.abs(q - c).max(); body['eye' + ('L' if c[0] > 0 else 'R')] = [float(c[0]), float(c[1]), float(c[2]), float(r)]; print('глаз', c.round(3), round(float(r), 4)); bpy.data.objects.remove(e)
b = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = no; q = m.node_tree.nodes.new('ShaderNodeNormalMap'); m.node_tree.links.new(t.outputs[0], q.inputs[1]); m.node_tree.links.new(q.outputs[0], b.inputs['Normal']); b.inputs['Base Color'].default_value = (.62, .36, .24, 1)
body.name = 'body'; np.save(os.path.join(WORK, f'w_{WHO}.npy'), W); body['bones'] = ','.join(names); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, f'base_{WHO}.blend'))
look(os.environ.get('SHOT', OUT) + f'/base_{WHO}.jpg', cam=(0, -4.2, 1.0), at=(0, 0, .82), fov=30, size=(900, 760), sun=(.5, -.8, .7), samples=16)
