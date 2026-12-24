# Этап 2 персонажей: черты, раскраска, одежда, волосы, мимика -> assets/<имя>.glb. Кости называются как в src/human.js
# Запуск: blender -b -P people.py -- lio nita ... [--look]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import toon
import numpy as np, random
from mathutils.bvhtree import BVHTree
WORK = os.path.join(LIB, '..', 'work'); BN = ['pel', 'ch', 'hd', 'uaF', 'eF', 'laF', 'hF', 'uaB', 'eB', 'laB', 'hB', 'ulF', 'kF', 'llF', 'fF', 'ulB', 'kB', 'llB', 'fB']
def hx(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return Vector([x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c])
mix = lambda a, b, t: a + (b - a) * max(0, min(1, t))
def ss(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
nz = lambda p, s, o=0.: noise.noise(Vector((p[0] * s + o, p[1] * s - o, p[2] * s + o * .7)))
MOUTH = 1.383
CAST = {
  'lio': dict(sh=0.115, head=1.24, eyes=0.78, lids=.16, chin_w=.80, shade='#e8743f', nose=.86, chin=.004, sex='male', girth=1.0, skin='#dc9a68', hair='#2fb89f', tip='#8ff0d8', eye='#2c8f7a', style='spike', suit='#ff6b3d', suit2='#ffe9c4', dark='#2a3f5f', eyek=1.08, jaw=.97),
  'nita': dict(sh=0.1, head=1.26, eyes=0.86, lids=.34, chin_w=.72, mouth=.62, shade='#d8367c', nose=.84, wide=.97, sex='female', girth=1.0, skin='#8f5a3c', hair='#3a1f3d', tip='#7c3f78', eye='#7a4630', style='braid', suit='#e8487f', suit2='#ffd27a', dark='#5b2147', eyek=1.14, jaw=.95),
  'shen': dict(sh=0.114, head=1.20, eyes=0.62, lids=.50, chin_w=.80, shade='#4f7a34', nose=.92, chin=.007, wide=1.03, brow=.003, sex='male', girth=.95, skin='#e6b48c', hair='#1c1a20', tip='#3a3542', eye='#5a3a20', style='knot', suit='#6fae3c', suit2='#f6e7b8', dark='#23422f', eyek=1.02, jaw=1.0),
  'oma': dict(sh=0.106, head=1.24, eyes=0.76, lids=.42, chin_w=.76, mouth=.70, shade='#7a5ab8', nose=1.14, wide=1.05, sex='female', girth=1.10, skin='#a8714f', hair='#cfc9d2', tip='#ffffff', eye='#6a4a2a', style='bun', suit='#7a5ab8', suit2='#ffd98a', dark='#3b2c5a', eyek=1.1, jaw=1.04),
  'tik': dict(sh=0.112, head=1.36, eyes=0.92, lids=.06, chin_w=.90, thin=.9, shade='#e07a4a', nose=.80, wide=1.04, chin=-.006, sex='male', girth=.90, skin='#e0a273', hair='#e09a22', tip='#ffd98a', eye='#3f8f9a', style='short', suit='#23a6b8', suit2='#fff1d6', dark='#1d5f7a', eyek=1.1, jaw=.94),
  'ray': dict(sh=0.114, head=1.18, eyes=0.7, lids=.46, chin_w=.70, mouth=.62, thin=1.06, shade='#3f62c8', nose=.82, chin=.010, wide=.95, sex='male', girth=.97, skin='#f0c8ae', hair='#2b3a6b', tip='#5f7fd0', eye='#3f7fd0', style='swept', suit='#2c3f8f', suit2='#8fe6ff', dark='#1a2036', eyek=1.05, jaw=.97),
  'fisher': dict(sh=0.126, head=1.22, eyes=0.56, lids=.34, chin_w=.94, thin=.8, shade='#8a5a3a', nose=1.16, wide=1.05, chin=.004, brow=.004, sex='male', girth=1.08, skin='#a9704a', hair='#2a2320', tip='#4a3f38', eye='#5a4028', style='crop', suit='#e8e0cc', suit2='#5b7fa3', dark='#46546b', eyek=1.0, jaw=1.03),
}
def load(sex):
    with bpy.data.libraries.load(os.path.join(WORK, f'base_{sex}.blend')) as (a, b): b.objects = ['body']
    o = b.objects[0]; bpy.context.collection.objects.link(o); return o
def groups(ob): return [g.name for g in ob.vertex_groups]
def armw(ob, v, nm): return sum(g.weight for g in v.groups if nm[g.group][:2] in ('ua', 'la', 'hF', 'hB'))
def tree(ob): return BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())

def face(ob, C):
    me = ob.data; E = [Vector(ob['eyeL'][:3]), Vector(ob['eyeR'][:3])]; k = C['eyek']
    for v in me.vertices:
        p = v.co
        if p.z < 1.25: continue
        if p.z < 1.46 and abs(p.y) < .2: # челюсть
            w = ss(1.46, 1.37, p.z) * ss(1.27, 1.33, p.z); p.x *= mix(1, C['jaw'], w)
        fem_ = C['sex'] == 'female'; sg = 1 if p.x > 0 else -1; g_ = lambda x, y, z, q: math.exp(-(((abs(p.x) - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2) / q ** 2)); m_ = .55 if fem_ else 1.0; p.x += sg * (.0042 * m_ * g_(.058, -.035, 1.372, .022) - .0040 * g_(.047, -.092, 1.398, .018) + .0022 * g_(.052, -.105, 1.437, .016)); p.y -= .0045 * m_ * g_(0, -.125, 1.348, .020) + .0030 * m_ * g_(.030, -.135, 1.487, .016) - .0016 * g_(.040, -.108, 1.398, .016); p.y -= (.0022 if fem_ else .0012) * g_(.008, -.140, MOUTH + .004, .010) + (.0030 if fem_ else .0018) * g_(.006, -.140, MOUTH - .008, .010)
        k_ = C.get('nose', 1); w = ss(.022, .010, abs(p.x) * .8) * ss(1.462, 1.440, p.z) * ss(1.398, 1.406, p.z) * ss(-.128, -.138, p.y); p.x *= mix(1, k_, w); p.x *= mix(1, C.get('wide', 1), ss(1.36, 1.42, p.z) * ss(.03, .06, abs(p.x))); p.z -= C.get('chin', 0) * ss(1.375, 1.345, p.z) * ss(1.30, 1.335, p.z) * ss(-.05, -.09, p.y); p.y -= C.get('brow', 0) * ss(1.478, 1.488, p.z) * ss(1.515, 1.498, p.z) * ss(-.10, -.12, p.y)
        for c in E:
            d = (p - c).length
            if d < .040: p += (p - c) * (k - 1) * ss(.040, .015, d)
    if C['girth'] != 1:
        ax = {}
        for v in me.vertices:
            p = v.co; w = sum(g.weight for g in v.groups if groups_[g.group] in ('pel', 'ch')); f = mix(1, C['girth'], w); p.x *= f; p.y *= mix(1, C['girth'] ** 1.6, w)
    me.update(); return [(c, ob['eyeL'][3] * k * .985) for c in E]
def vao(ob, n=28, dist=.16):
    t = tree(ob); R = random.Random(1); D = []
    while len(D) < n:
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); D.append(d)
    out = []
    for v in ob.data.vertices:
        p = v.co + v.normal * .0015; h = 0; m = 0
        for d in D:
            c = d.dot(v.normal)
            if c < 0: d = -d; c = -c
            m += c; r = t.ray_cast(p, d, dist)
            if r[0] is not None: h += c * (1 - r[3] / dist * .6)
        out.append(1 - h / m)
    return out
def scalp(p): # >0: здесь растут волосы
    zl = float(np.interp(p[1], [-.15, -.11, -.075, -.045, -.02, .02, .05], [1.532, 1.527, 1.512, 1.462, 1.478, 1.415, 1.392])); return p[2] - zl
def skin(ob, C, E):
    S = hx(C['skin']); red = Vector((.62, .10, .06)); blush = Vector((min(1, S.x * 1.12 + .06), S.y * .34, S.z * .42)); shade = hx(C['shade']); H = hx(C['hair']); A = vao(ob); fem = C['sex'] == 'female'; lip = mix(S, Vector((.62, .055, .075)) * (.60 + .6 * S.x), .86 if fem else .50); light = mix(S, Vector((.85, .62, .48)), .40)
    def f(i, p, n):
        c = S.copy(); hd = ss(1.30, 1.36, p.z); a = A[i]
        for s in (1, -1): c = mix(c, blush, .92 * math.exp(-((Vector((s * .047, -.108, 1.418)) - p).length / .0215) ** 2) * hd)
        c = mix(c, blush, .70 * math.exp(-((Vector((0, -.150, 1.424)) - p).length / .015) ** 2) * hd); c = mix(c, blush, .42 * ss(.066, .078, abs(p.x)) * hd)
        for q, r in (((.084, -.04, .425), .05), ((.166 + .228, 0, 1.064), .045), ((.166 + .50, 0, .86), .05)):
            for s in (1, -1): c = mix(c, red, .13 * math.exp(-((Vector((q[0] * s, q[1], q[2])) - p).length / r) ** 2))
        if hd > .5:
            G_ = lambda x, y, z, q: math.exp(-(((abs(p.x) - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2) / q ** 2)); c = c * (1 - .10 * G_(.052, -.085, 1.405, .020) - .10 * G_(.030, -.118, 1.476, .012) - .22 * ss(1.352, 1.330, p.z) + .16 * G_(0, -.150, 1.440, .013) + .12 * G_(.044, -.118, 1.442, .011) + .10 * G_(0, -.135, 1.520, .026))
        if p.y < -.11: c = mix(c, lip, ss(1.25, .75, math.hypot(p.x / .026, (p.z - MOUTH - .001) / (.0095 if fem else .0080))) * hd)
        for e, r in E:
            d = (p - e).length
            if d < r * 2.0 and p.y < e.y + .004: up_ = ss(e.z - .001, e.z + .005, p.z); c = mix(c, mix(S * .6, shade, .75), (.80 if fem else .50) * ss(r * 1.95, r * 1.2, d) * up_); c = mix(c, blush, .45 * ss(r * 1.7, r * 1.1, d) * (1 - up_)); c = mix(c, Vector((.008, .004, .006)), ss(r * 1.17, r * 1.05, d) * (.25 + .75 * up_))
        if k_name == 'tik' and hd > .5: c = mix(c, S * .50, .7 * (noise.noise(p * 260) > .34) * math.exp(-((p.z - 1.428) / .014) ** 2) * ss(-.09, -.11, p.y))
        if k_name == 'shen' and hd > .5: c = mix(c, Vector((.70, .06, .05)), ss(.0042, .0026, math.hypot(p.x, (p.z - 1.512) * .55)) * ss(-.1, -.12, p.y))
        if hd > .5: s = scalp(p); c = mix(c, H * .45, ss(-.004, .010, s) * (1 if abs(p.x) < .074 or p.z > 1.50 or p.y > 0 else 0))
        if p.z < .014 or (n.z < -.35 and abs(p.x) > .55): c = mix(c, light, .6)
        if C.get('old') and hd > .5: c = mix(c, S * .72, .5 * max(0, nz(p, 70)) * ss(1.53, 1.50, p.z))
        k = .42 + .58 * a; c = Vector((c.x * (k ** .75), c.y * k, c.z * (k ** 1.08))); c *= 1 + .05 * nz(p, 42); return (*c, 1)
    paint(ob, f)
def garment(ob, name, C, z0=None, z1=None, sleeve=None, collar=None, vee=None, off=lambda p: .010, smooth=6, sub=1, folds=(.010, 9), col=None, legs=False, skirt=None, rough=.86, tight=False):
    o = ob.copy(); o.data = ob.data.copy(); o.name = name; bpy.context.collection.objects.link(o); o.data.materials.clear()
    if o.data.shape_keys: o.shape_key_clear()
    for a in list(o.data.color_attributes): o.data.color_attributes.remove(a)
    nm = groups(o); aw = [armw(o, v, nm) for v in o.data.vertices]; b = bmesh.new(); b.from_mesh(o.data); dl = b.verts.layers.deform.verify(); arm_i = [i for i, n in enumerate(nm) if n[:2] in ('ua', 'la', 'hF', 'hB')]
    AW = lambda v: sum(v[dl].get(i, 0) for i in arm_i)
    def cut(co, no, test): # точный разрез плоскостью только нужной части тела
        fs = [f for f in b.faces if test(f)]; g = list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}) + fs; bmesh.ops.bisect_plane(b, geom=g, plane_co=co, plane_no=no, dist=1e-5); co, no = Vector(co), Vector(no); bmesh.ops.delete(b, geom=[f for f in b.faces if test(f) and (f.calc_center_median() - co).dot(no) > 0], context='FACES')
    arm = lambda f: sum(AW(v) for v in f.verts) / len(f.verts) > .45; notarm = lambda f: not arm(f)
    if sleeve is not None:
        for s in (1, -1): cut((s * (.166 + .8 * sleeve), 0, 1.235 - .6 * sleeve), (.8 * s, 0, -.6), (lambda s: lambda f: arm(f) and f.calc_center_median().x * s > 0)(s))
    else: bmesh.ops.delete(b, geom=[f for f in b.faces if arm(f)], context='FACES')
    if z0 is not None: cut((0, 0, z0), (0, 0, -1), notarm if sleeve is not None else lambda f: True)
    if z1 is not None: cut((0, 0, z1), (0, 0, 1), lambda f: True)
    if collar is not None: cut((0, 0, collar), Vector((0, -.42, 1)).normalized(), notarm)
    if vee is not None:
        for s in (1, -1): cut((0, 0, vee), Vector((-2.4 * s, 0, 1)).normalized(), (lambda s: lambda f: f.calc_center_median().x * s >= 0 and f.calc_center_median().y < 0 and f.calc_center_median().z > vee - .02)(s))
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(o.data); b.free(); me = o.data; me.update()
    if skirt is not None: # юбка: одна труба вместо двух ног
        rows, seg = 16, 56; V, F = [], []; t = tree(ob)
        for i in range(rows + 1):
            q = i / rows; z = mix(z1, z0, q)
            for j in range(seg): a = j / seg * math.tau; R = skirt(q, a); V.append((math.sin(a) * R[0], -math.cos(a) * R[1], z))
            if i < rows: F += [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for j in range(seg)]
        n2 = bpy.data.meshes.new(name); n2.from_pydata(V, [], F); n2.update(); o.data = n2; me = n2; o.vertex_groups.clear(); gs = {k: o.vertex_groups.new(name=k) for k in nm}
        for v in me.vertices: q = ss(.80, .42, v.co.z); r = ss(-.09, .09, v.co.x); gs['pel'].add([v.index], 1 - .72 * q, 'ADD'); gs['ulF'].add([v.index], .5 * q * r, 'ADD'); gs['llF'].add([v.index], .22 * q * r, 'ADD'); gs['ulB'].add([v.index], .5 * q * (1 - r), 'ADD'); gs['llB'].add([v.index], .22 * q * (1 - r), 'ADD')
    else:
        N = [v.normal.copy() for v in me.vertices]
        for v, n in zip(me.vertices, N): o_ = off(v.co); v.co += n * (mix(o_, mix(min(o_, .013), o_, ss(.045, .095, abs(v.co.x))), ss(.78, .70, v.co.z)) if legs else o_)
        me.update()
        if smooth: mod(o, 'SMOOTH', factor=.5, iterations=smooth)
        if legs:
            for v in me.vertices:
                if v.co.z < .765 and abs(v.co.x) < .06: v.co.z -= .020 * ss(.06, .0, abs(v.co.x)) * ss(.70, .74, v.co.z)
                if v.co.z < .725: s = 1 if v.co.x > 0 else -1; v.co.x = s * max(abs(v.co.x), .0035)
    def outside(d):
        m = o.modifiers.new('sw', 'SHRINKWRAP'); m.target = ob; m.wrap_mode = 'OUTSIDE'; m.offset = d; only(o); bpy.ops.object.modifier_apply(modifier=m.name)
    outside(.0045 if not tight else .0022)
    if sub: mod(o, 'SUBSURF', levels=sub)
    amp, fr = folds; N = [v.normal.copy() for v in me.vertices]
    def fold(p, k=1.0): # складки: вдоль ткани длинные, у пояса и паха сходятся
        q = Vector((p.x * fr * 1.5, p.y * fr * 1.5, p.z * fr * .55)); w = noise.noise(q * .5) * 1.6; a = noise.noise(Vector((q.x + w, q.y - w, q.z + w * .8))); r = 1 - abs(noise.noise(Vector((q.x * 1.7 + w * 2, q.y * 1.7, q.z * 1.4 - w)))) * 2.2; return a * .75 + max(0, r) * .55 * k - .2
    for v, n in zip(me.vertices, N): v.co += n * amp * fold(v.co)
    me.update(); outside(.0038 if not tight else .0022); COLLARS.extend(loops_top(o) if name not in ('shorts', 'pants', 'leggings', 'skirt') else []); mod(o, 'SOLIDIFY', thickness=.0055 if not tight else .003, offset=-1.0, use_rim=True, use_quality_normals=True); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); lo = o; hi = o.copy(); hi.data = o.data.copy(); bpy.context.collection.objects.link(hi); hi.name = name + 'H'; mod(hi, 'SUBSURF', levels=2); H = hi.data; N = [v.normal.copy() for v in H.vertices]
    for v, n in zip(H.vertices, N): p = v.co; v.co += n * (amp * .16 * noise.noise(Vector((p.x * 60, p.y * 60, p.z * 26))) + amp * .10 * noise.noise(p * 130))
    H.update(); A = None
    def cf(i, p, n):
        g = (-p.x, p.z, p.y); c = col(g, (abs(p.x) - .166) * .8 - (p.z - 1.235) * .6 if abs((abs(p.x) - .166) * .6 + (p.z - 1.235) * .8) < .105 and p.z > 1.0 else -1, n); c = c * (.93 + .16 * noise.noise(p * 38) + .05 * math.sin(p.x * 2400) * math.sin(p.z * 2400)); return (*[max(0, min(1, x)) for x in c], 1)
    paint(hi, cf); hm = mat('h', vcol=True); H.materials.clear(); H.materials.append(hm); m = mat(f'{name}_m', rough=rough); lo.data.materials.append(m); decimate(lo, 6200); unwrap(lo, 60, .006); cn = bake(lo, hi, 'NORMAL', 512, name + '_n', .012, 6); hi.hide_render = True; ao = bake(lo, None, 'AO', 512, name + '_ao', samples=24); hi.hide_render = False; cc = bake(lo, hi, 'DIFFUSE', 512, name + '_c', .012, 6)
    a = np.array(ao.pixels[:]); c = np.array(cc.pixels[:]); k = np.repeat(.5 + .5 * a[0::4], 4); k[3::4] = 1; cc.pixels = (c * k).tolist(); cc.pack(); bpy.data.objects.remove(hi); nt = m.node_tree; b_ = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = cc; nt.links.new(t.outputs[0], b_.inputs['Base Color']); t = nt.nodes.new('ShaderNodeTexImage'); t.image = cn; q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], b_.inputs['Normal']); lo['skirt'] = skirt is not None; lo['zone'] = [z0 if z0 is not None else 0, (z1 - .045) if z1 is not None else (min(vee - .035, 1.07) if vee is not None else 1.17 if (sleeve or 0) > .1 else 1.07)]
    for x in list(lo.data.color_attributes): lo.data.color_attributes.remove(x)
    print('одежда', name, tris(lo), flush=True); return lo
def strands_tex():
    n = 256; r = np.random.RandomState(3); h = np.zeros(n)
    for f, a in ((9, .5), (17, .7), (31, .8), (53, .6), (90, .4)): h += a * np.sin(np.arange(n) / n * math.tau * f + r.rand() * 7)
    d = (np.roll(h, -1) - np.roll(h, 1)) * .42; nx = -d / np.sqrt(d * d + 1); nzz = 1 / np.sqrt(d * d + 1); im = np.ones((8, n, 4)); im[..., 0] = nx * .5 + .5; im[..., 1] = .5; im[..., 2] = nzz * .5 + .5; i = bpy.data.images.new('hair_n', n, 8); i.colorspace_settings.name = 'Non-Color'; i.pixels = im.ravel().tolist(); i.pack(); return i
def hair(ob, C, seed=5):
    st = C['style']; R = random.Random(seed); t = tree(ob); H, T = hx(C['hair']), hx(C['tip']); me = ob.data; V, F, U, K = [], [], [], []
    fs = [(p.center.copy(), p.normal.copy(), p.area) for p in me.polygons if p.center.z > 1.38 and p.center.z < (1.566 if k_name == 'lio' else 1.545 if k_name == 'fisher' else 9) and p.center.y > -.16 and abs(p.center.x) < (.0745 if p.center.z < 1.505 else .2) and scalp(p.center) > .001]; tot = sum(f[2] for f in fs)
    def lock(p, n, flow, L, w, stiff, grav, steps=6, hug=0., thick=.46, curl=0., tp=1., end=None, lift=.35, dark=0):
        w *= 1.02
        d = (n * lift + flow(p)).normalized(); q = p - n * .003; pts = [q.copy()]; nr = [n.copy()]; c0 = R.uniform(.86, 1.14); ph = R.random() * 6
        for i in range(steps):
            u = (i + 1) / steps; fl = flow(q)
            if end is not None: fl = (end - q).normalized() * 1.6
            d = (d * stiff + fl * (1 - stiff) + Vector((0, 0, -1)) * grav * u + Vector((math.sin(ph + u * 6), math.cos(ph + u * 5), 0)) * curl).normalized(); q = q + d * L / steps; co, nn, _, ds = t.find_nearest(q)
            if co is not None:
                s = (q - co).dot(nn); m = .004 + w * thick * .7
                if s < m and ds < .05: q = co + nn * m
                elif hug and s > m: q = q - nn * (s - m) * hug
                nr.append(nn.copy())
            else: nr.append(nr[-1])
            pts.append(q.copy())
        b = len(V); S = 4
        for i, q in enumerate(pts):
            u = i / steps; tn = (pts[min(steps, i + 1)] - pts[max(0, i - 1)]).normalized(); up = (nr[i] - tn * nr[i].dot(tn)); up = up.normalized() if up.length > 1e-3 else tn.orthogonal().normalized(); sd = tn.cross(up); pr = (.70 + .30 * min(1, u * 4)) * (1 - max(0, (u - .30) / .70) ** 1.5 * tp) + .015
            c = mix(mix(H * .42, H, u * 3.2), T, max(0, u - .30) * 1.15) * c0 * (1 - dark)
            for j in range(S + 1): a = j / S * math.tau; o_ = sd * math.cos(a) * w * pr + up * math.sin(a) * w * pr * thick; V.append(q + o_); U.append((j / S * 1.5, u * 2)); K.append((*(c * (.80 + .28 * max(-.4, math.sin(a)))), 1))
            if i < steps: F.extend((b + i * (S + 1) + j, b + i * (S + 1) + j + 1, b + (i + 1) * (S + 1) + j + 1, b + (i + 1) * (S + 1) + j) for j in range(S))
    def spread(n, f):
        P = []
        for _ in range(int(n * 1.02)):
            best = None
            for _ in range(7):
                x = R.random() * tot
                for c, nn, a in fs:
                    x -= a
                    if x <= 0: break
                d = min([(c - q).length for q in P] or [9])
                if best is None or d > best[0]: best = (d, c, nn)
            P.append(best[1]); f(best[1], best[2])
    top = lambda p: ss(1.50, 1.575, p.z); X = Vector
    if st == 'spike':
        fl = lambda p: X((p.x * 7, .55 + 1.1 * ss(-.12, .02, p.y), .62 * top(p) - .10 - .5 * ss(1.50, 1.42, p.z)))
        spread(270, lambda p, n: lock(p, n, fl, mix(.045, .125, top(p)) * R.uniform(.7, 1.3), R.uniform(.0065, .0115), .66, .10, curl=.16, lift=.55))
        for i in range(17): x = (i - 8) * .0078; lock(X((x, -.112 + abs(x) * .25 + .012 * (i % 3), 1.556)), X((0, -.45, .9)), lambda p, x=x: X((x * 7 + .45, .10 - .25 * (i % 2), .55)), R.uniform(.08, .135), R.uniform(.008, .0115), .74, .42, curl=.14, lift=1.0)
        for s in (1, -1):
            for k in range(3): lock(X((s * .073, -.058 + k * .012, 1.505)), X((s, -.1, .1)), lambda p, s=s: X((s * .25, .35, -.8)), .055, .010, .6, .2, lift=.2)
    elif st == 'short':
        fl = lambda p: X((p.x * 6 + .25, -.25 + 1.2 * ss(-.06, .04, p.y), .45 * top(p) - .35 * (1 - top(p)))); spread(260, lambda p, n: lock(p, n, fl, mix(.030, .066, top(p)) * R.uniform(.8, 1.3), R.uniform(.0065, .0105), .62, .10, steps=5, curl=.22, lift=.7))
    elif st == 'crop':
        spread(260, lambda p, n: lock(p, n, lambda q: X((q.x * 5, -.1 + ss(-.05, .03, q.y), -.2)), R.uniform(.018, .030), .0075, .5, .1, steps=4, curl=.15, lift=.35))
        for k in range(90): # борода
            a = (k / 89 - .5) * 2.7; r = R.random(); c, n, _, _ = t.find_nearest(X((math.sin(a) * .066, -.075 - math.cos(a) * .070, 1.372 - .032 * r - .006 * math.cos(a) + .05 * ss(.9, 1.35, abs(a)))));
            if abs(c.x) < .022 and c.z > 1.372: continue
            lock(c, n, lambda q: X((0, -.05, -1)), R.uniform(.018, .034), .008, .5, .3, steps=4, lift=.30)
    elif st in ('braid', 'knot', 'bun'):
        E_ = {'braid': X((0, .062, 1.455)), 'knot': X((0, .018, 1.606)), 'bun': X((0, .078, 1.535))}[st]
        spread(210, lambda p, n: lock(p, n, lambda q: (E_ - q).normalized(), min(.24, (E_ - p).length * 1.12 + .01), R.uniform(.007, .0115), .30, 0, steps=8, hug=.75, tp=.35, end=E_, lift=.12))
        if st != 'braid':
            r = .030 if st == 'knot' else .042
            for i in range(26): a, e = i * 2.4, (i + .5) / 26 * 2 - 1; p = E_ + X((math.cos(a) * math.sqrt(1 - e * e), math.sin(a) * math.sqrt(1 - e * e), e)) * r * .6 + X((0, .012, .012)); lock(p, (p - E_).normalized(), lambda q: (q - E_ - X((0, .012, .012))).cross(X((.3, .2, 1))).normalized(), r * 2.0, r * .36, .55, 0, steps=6, lift=.2)
        for s, L, w in {'braid': ((1, .135, .011), (-1, .105, .010), (1, .085, .008)), 'knot': ((1, .070, .006), (-1, .055, .005)), 'bun': ((1, .070, .006), (-1, .080, .006))}[st]:
            for k in range(3): lock(X((s * (.050 + .005 * k), -.098 + .012 * k, 1.528)), X((s * .6, -.6, .4)), lambda p, s=s: X((s * .55, -.35, -.35)), L * R.uniform(.85, 1.1), w, .72, .42, lift=.5, curl=.10)
        if st == 'braid':
            for i in range(10): x = -.030 + i * .0085; lock(X((x, -.112, 1.548)), X((0, -.6, .8)), lambda p, x=x: X((-.95, -.35, .05)), R.uniform(.075, .105), .0125, .70, .42, lift=.8, curl=.05)
    elif st == 'swept':
        def fl(p): s = 1 if p.x > -.022 else -1; return X((s * (.9 - 6 * abs(p.x)), .45 * ss(-.10, .0, p.y) - .1, -.55 - .5 * (1 - top(p))))
        spread(250, lambda p, n: lock(p, n, fl, mix(.10, .17, ss(-.10, .04, p.y)) * R.uniform(.85, 1.2), R.uniform(.007, .0115), .60, .32, steps=8, lift=.45, curl=.07))
        for i in range(8): lock(X((-.022 + i * .007, -.112, 1.555)), X((0, -.5, .85)), lambda p: X((.95, -.25, .1)), R.uniform(.09, .13), .013, .74, .40, lift=.9)
    for i in range(12): # тонкие выбившиеся волоски
        c, n, a = R.choice(fs)
        if c.z > 1.47: lock(c, n, lambda q: X((q.x * 9 + .1, -.2 + 1.2 * ss(-.08, .03, q.y), -.45)), R.uniform(.05, .09) * (.6 if st in ('short', 'crop') else 1), .0034, .60, .45, curl=.12, lift=.45)
    br = mix(H * .30, Vector((.012, .008, .008)), .55) if k_name not in ('tik',) else H * .42
    
    for s in (1, -1): # брови из коротких волосков
        for i in range(96):
            q = i / 95; x = .0135 + .046 * q; z = 1.4835 + .0070 * math.sin(q * 2.2) - .0035 * q + (.004 * (1 - q) if st in ('knot', 'swept') else 0) * -1; r = t.ray_cast(X((s * x, -.3, z + R.uniform(-.0034, .0034) * (1 - .62 * q) * (.72 if C['sex'] == 'female' else 1.1))), X((0, 1, 0)))
            if r[0] is None: continue
            p, n = r[0], r[1]; b = len(V); d = X((s, .25, .55 - .85 * q)).normalized(); d = (d - n * d.dot(n)).normalized(); u = n.cross(d); L = .0112 * (1 - .3 * q); w = .00095 * (1.2 - .5 * q) * (.8 if C['sex'] == 'female' else 1.15)
            for k_, (f_, g_) in enumerate(((0, 1), (.5, 1), (1, .1))): V.extend((p + n * .0010 + d * L * f_ + u * w * g_, p + n * .0018 + d * L * f_, p + n * .0010 + d * L * f_ - u * w * g_)); U.extend(((0, f_), (.5, f_), (1, f_))); K.extend([(*br, 1)] * 3)
            for k_ in range(2): F.extend(((b + k_ * 3, b + k_ * 3 + 1, b + k_ * 3 + 4, b + k_ * 3 + 3), (b + k_ * 3 + 1, b + k_ * 3 + 2, b + k_ * 3 + 5, b + k_ * 3 + 4)))
        if True:
            e, r_ = [q for q in E_all if q[0].x * s > 0][0]
            for i in range(0): # ресницы теперь в коже
                a = (i / 15 - .5) * 1.9; el = .42 * math.cos(a) ** .7; p = e + X((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el))) * r_ * 1.05; d = X((math.sin(a) * .9 + s * .25, -math.cos(a), .75)).normalized(); u = d.cross(X((0, 0, 1))).normalized(); b = len(V); L = .0052 if C['sex'] == 'female' else .0034
                for f_, g_ in ((0, 1), (.6, .7), (1, .05)): V.extend((p + d * L * f_ + X((0, 0, .003 * f_ * f_)) + u * .0009 * g_, p + d * L * f_ + X((0, 0, .003 * f_ * f_)) - u * .0009 * g_)); U.extend(((0, 0), (1, 0))); K.extend([(.008, .005, .006, 1)] * 2)
                F.extend(((b, b + 1, b + 3, b + 2), (b + 2, b + 3, b + 5, b + 4)))
    o = mesh('hair', V, F, U, K); m = mat('hair_m', rough=.42, vcol=True, two=True); nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = strands_tex(); q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tx.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal']); o.data.materials.append(m); print('волосы', st, tris(o), flush=True); return o
def lashes(ob, E, C):
    V, F, K = [], [], []; fem = C['sex'] == 'female'; W = []; n = 18
    for c, r in E:
        s = 1 if c.x > 0 else -1; b = len(V)
        for i in range(n + 1):
            u = i / n; a = (u - .5) * 2.05 * s; el = .40 * max(0, math.cos(a)) ** .6; wing = ss(.62, 1, u); th = (.0008 + .0026 * math.sin(min(1, u * 1.15) * math.pi) ** .8 + .0010 * wing) * (1 if fem else .72)
            for j, (rr, dz) in enumerate(((1.035, -.0004), (1.10, th * .55), (1.05, th))): V.append(c + Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el))) * r * rr + Vector((s * .0055 * wing * (1 if fem else .45), .001 * wing, dz + .0040 * wing * (1 if fem else .3)))); K.append((.006, .003, .005, 1)); W.append((c, r, el, u))
            if i: F += [(b + (i - 1) * 3 + j, b + (i - 1) * 3 + j + 1, b + i * 3 + j + 1, b + i * 3 + j) for j in range(2)]
    o = mesh('lash', V, F, [(.001, .001)] * len(V), K); o.data.uv_layers[0].name = ob.data.uv_layers[0].name; o.vertex_groups.new(name='hd').add(range(len(V)), 1, 'REPLACE'); o.data.materials.append(ob.data.materials[0]); n0 = len(ob.data.vertices); only(ob, o); bpy.ops.object.join(); kb = ob.data.shape_keys.key_blocks['blink']; ob['lash0'] = n0
    for i, (c, r, el, u) in enumerate(W): p = ob.data.vertices[n0 + i].co.copy(); q = p - c; rad = math.hypot(q.y, q.z); ph = math.atan2(q.z, -q.y) - (el + .32 * math.cos((u - .5) * 2.4)) ; kb.data[n0 + i].co = c + Vector((q.x, -math.cos(ph) * rad, math.sin(ph) * rad))
def keys(ob, E):
    B = [v.co.copy() for v in ob.data.vertices]; ob.shape_key_add(name='Basis'); a = ob.shape_key_add(name='blink'); s_ = ob.shape_key_add(name='smile'); o_ = ob.shape_key_add(name='open')
    for q in (a, s_, o_): q.value = 0
    for i, p in enumerate(B):
        if p.z < 1.31 or p.y > 0: continue
        for c, r in E:
            q = p - c; d = q.length
            if d < r * 2.3 and q.y < .006:
                rad = math.hypot(q.y, q.z); ph = math.atan2(q.z, -q.y); lo = math.radians(-20)
                if ph > math.radians(2): w = ss(math.radians(88), math.radians(26), ph) * ss(r * 1.55, r * .9, abs(q.x)) * ss(r * 2.2, r * 1.25, d); ph2 = ph - (ph - lo) * w if ph < math.radians(34) else ph - math.radians(50) * w; rr = max(rad, r * 1.05 * math.sqrt(max(.05, 1 - min(1, (q.x / r) ** 2)))) if w > .3 else rad; a.data[i].co = c + Vector((q.x, -math.cos(ph2) * rr, math.sin(ph2) * rr))
        for s in (1, -1): k = math.exp(-((p - Vector((s * .026, -.132, MOUTH))).length / .017) ** 2); s_.data[i].co += Vector((s * .0055, .0030, .0068)) * k; k = math.exp(-((p - Vector((s * .044, -.118, 1.424))).length / .020) ** 2); s_.data[i].co += Vector((s * .001, -.0016, .0028)) * k
        k = ss(MOUTH + .0012, MOUTH - .0016, p.z) * ss(-.035, -.085, p.y) * ss(1.315, 1.345, p.z); o_.data[i].co += Vector((0, .0035, -.0125)) * k
SWAP = lambda n: n[:-1] + {'F': 'B', 'B': 'F'}[n[-1]] if n[-1] in 'FB' else n
def helpers(ob): # локоть и колено получают свою промежуточную кость, как в игре
    nm = groups(ob); W = []
    for v in ob.data.vertices:
        w = {}
        for g in v.groups: w[nm[g.group]] = w.get(nm[g.group], 0) + g.weight
        for s in 'FB':
            for a, b, h in (('ua', 'la', 'e'), ('ul', 'll', 'k')):
                x, y = w.pop(a + s, 0), w.pop(b + s, 0); t = x + y
                if t > 1e-5: q = y / t; w[a + s] = t * max(0, 1 - 2 * q); w[h + s] = t * (1 - abs(2 * q - 1)); w[b + s] = t * max(0, 2 * q - 1)
        q = sorted(w.items(), key=lambda k: -k[1])[:4]; t = sum(k[1] for k in q) or 1; W.append([(SWAP(n), k / t) for n, k in q if k > 1e-4]) # модель разворачивается лицом в -z: стороны меняются местами
    ob.vertex_groups.clear(); gs = {n: ob.vertex_groups.new(name=n) for n in BN}
    for i, q in enumerate(W):
        for n, k in q: gs[n].add([i], k, 'REPLACE')
def hide(ob, clothes, margin): # кожу под тканью убираем
    ts = [tree(c) for c in clothes]; me = ob.data; hid = []; nm_ = groups(ob)
    bd = [[(e.verts[0].co + e.verts[1].co) / 2 for e in b.edges if e.is_boundary] for b in []]
    for v in me.vertices:
        h = False
        for t in ts:
            n = 0
            for d in (v.normal, (v.normal + Vector((0, 0, .7))).normalized(), (v.normal - Vector((0, 0, .7))).normalized(), (v.normal + v.normal.orthogonal() * .7).normalized(), (v.normal - v.normal.orthogonal() * .7).normalized()): n += t.ray_cast(v.co + v.normal * .0005, d, .07)[0] is not None
            if n == 5: h = True; break
        aw_ = armw(ob, v, nm_)
        for c in clothes:
            if aw_ < .3 and c['zone'][0] + .045 < v.co.z < c['zone'][1]: h = True
        if v.co.z > 1.13 and math.hypot(v.co.x, v.co.y + .01) < .125: h = False # шею и грудь под воротом оставляем: при наклоне головы край не виден
        hid.append(h)
    b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); f = [f for f in b.faces if all(hid[v.index] for v in f.verts)]; bmesh.ops.delete(b, geom=f, context='FACES'); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(me); b.free(); print('кожа после выреза', tris(ob))
def clothes(k, ob, C):
    S, S2, D = hx(C['suit']), hx(C['suit2']), hx(C['dark']); st = lambda c, on, d, w=.0012: mix(c, on, ss(w, -w, d)); fr = lambda x: x - math.floor(x)
    def shorts(z0, ro=.020): return dict(z0=z0, z1=.925, legs=True, off=lambda p: mix(.004, ro + .052, ss(.88, .60, p.z)), smooth=10, folds=(.015, 8))
    def trunk(g, p, n): # бортшорты: тёмное поле, волна по бедру, пояс и шнурок
        x, y, z = g; c = D.copy(); w = y - .690 - .022 * math.sin(math.atan2(z, abs(x) - .084) * 3 + (1 if x > 0 else 2.2)); c = st(c, S, abs(w) - .020); c = st(c, S2, abs(w - .034) - .0055); c = st(c, S2, abs(w + .032) - .0045); c = st(c, D * 1.7, .900 - y); c = st(c, S2 * .9, max(abs(abs(x) - .010 - .014 * ss(.91, .86, y)) - .0022, abs(y - .885) - .032, z + .02)); return c
    if k == 'lio': return [garment(ob, 'shorts', C, col=trunk, **shorts(.575)), garment(ob, 'vest', C, z0=.985, z1=None, sleeve=.060, vee=1.095, collar=1.300, off=lambda p: .034 + .014 * abs(math.sin(p.z * 34.5 + .4)) + .012 * ss(1.10, .99, p.z), smooth=5, folds=(.007, 12), col=lambda g, p, n: st(st(st(S, S2, abs(fr(g[1] * 5.5 + .1) - .5) - .16, .004), S * .75, g[1] - .998), hx('#c9ccd2') * (.6 + .4 * (math.sin(g[1] * 900) > 0)), max(abs(g[0]) - .0045, g[2])))]
    if k == 'nita': return [garment(ob, 'leggings', C, z0=.235, z1=.955, legs=True, off=lambda p: mix(.004, .098, ss(.84, .25, p.z)), smooth=9, folds=(.016, 8), rough=.85, col=lambda g, p, n: st(st(st(S, S * .6, abs(abs(abs(g[0]) - .150) - .010) - .0012 if abs(g[2]) < .05 else 1), S * .55, abs(g[1] - .335) - .0015), S2 * .9, max(abs(abs(g[0]) - .010 - .014 * ss(.935, .875, g[1])) - .0020, abs(g[1] - .91) - .028, g[2] + .02))), garment(ob, 'top', C, z0=1.045, sleeve=.440, collar=1.285, off=lambda p: .010 + .012 * ss(1.10, 1.0, p.z) + .085 * ss(.12, .46, (abs(p.x) - .15) * .8 - (p.z - 1.235) * .6) * (abs(p.x) > .17), smooth=7, folds=(.010, 10), rough=.85, col=lambda g, p, n: st(st(st(S, S2, abs(g[1] - 1.063) - .009), D, abs(p - .30) - .020 if p > .0 else 1), S2, abs(p - .335) - .006 if p > 0 else 1))]
    if k == 'shen': return [garment(ob, 'pants', C, z0=.200, z1=.880, legs=True, off=lambda p: mix(.008, .105, ss(.86, .30, p.z)), smooth=12, folds=(.020, 7), col=lambda g, p, n: st(st(D, S2, abs(g[1] - .222) - .010), S, max(abs(abs(g[0]) - .16) - .010, .25 - g[1]))), garment(ob, 'tunic', C, z0=.740, sleeve=.300, vee=1.120, collar=1.310, off=lambda p: .016 + .040 * ss(.92, .74, p.z) + .070 * ss(.08, .30, (abs(p.x) - .166) * .8 - (p.z - 1.235) * .6) * (abs(p.x) > .18), smooth=10, folds=(.014, 8), col=lambda g, p, n: st(st(st(S2 * .92, S2 * .62, abs(abs(g[0]) - .055) - .0010 if g[2] < 0 else 1), S2 * .7, g[1] - .785), hx('#14110f'), abs(g[1] - .925) - .024))]
    if k == 'oma': return [garment(ob, 'skirt', C, z0=.170, z1=.930, skirt=lambda q, a: ((.122 + .19 * q ** 1.5 + .020 * q * math.sin(a * 9)) * C['girth'], (.106 + .19 * q ** 1.5 + .020 * q * math.sin(a * 9 + .6)) * C['girth']), folds=(.010, 7), col=lambda g, p, n: st(st(D, S2, abs(g[1] - .225 - .014 * math.sin(math.atan2(g[0], g[2]) * 14)) - .009), S, abs(g[1] - .275) - .010)), garment(ob, 'blouse', C, z0=.905, sleeve=.330, collar=1.300, off=lambda p: .014 + .010 * ss(1.0, .90, p.z) + .075 * ss(.05, .33, (abs(p.x) - .15) * .8 - (p.z - 1.235) * .6) * (abs(p.x) > .17), smooth=10, folds=(.011, 9), col=lambda g, p, n: st(st(S2, S2 * .72, abs(p - .186) - .0012 if p > .1 else 1), S2 * .72, abs(g[1] - .872) - .0012))]
    if k == 'ray': return [garment(ob, 'pants', C, z0=.110, z1=.880, legs=True, off=lambda p: mix(.006, .030, ss(.86, .60, p.z)) * mix(.35, 1, ss(.14, .50, p.z)), smooth=7, folds=(.011, 11), col=lambda g, p, n: st(D * 1.6, S2, max(abs(g[2]) - .007, .13 - abs(g[0])))), garment(ob, 'shirt', C, z0=.800, sleeve=.215, vee=1.150, collar=1.305, off=lambda p: .013 + .018 * ss(1.0, .80, p.z), smooth=10, folds=(.012, 9), col=lambda g, p, n: st(st(st(S, hx('#c9ccd2') * (.6 + .4 * (math.sin(g[1] * 900) > 0)), max(abs(g[0]) - .0045, g[2])), S2, abs(p - .200) - .007 if p > .1 else 1), S * .6, abs(abs(g[0]) - .085) - .0012 if g[2] < 0 and g[1] < .98 else 1))]
    if k == 'fisher': return [garment(ob, 'pants', C, z0=.330, z1=.880, legs=True, off=lambda p: mix(.008, .070, ss(.86, .40, p.z)), smooth=9, folds=(.016, 8), col=lambda g, p, n: st(st(hx('#3f5f86') * (.80 + .35 * noise.noise(Vector(g) * 14)), hx('#c98a3a') * .8, abs(abs(abs(g[0]) - .152) - .004) - .0008 if abs(g[2]) < .04 else 1), hx('#2c4566'), abs(g[1] - .345) - .0012)), garment(ob, 'shirt', C, z0=.790, sleeve=.300, collar=1.300, off=lambda p: .030 + .020 * ss(1.0, .80, p.z), smooth=10, folds=(.013, 9), col=lambda g, p, n: st(S, S2, abs(fr(g[1] * 15) - .5) - .17, .02))]
    return [garment(ob, 'shorts', C, col=trunk, **shorts(.540, .024)), garment(ob, 'tee', C, z0=.770, sleeve=.120, collar=1.292, off=lambda p: .026 + .036 * ss(1.05, .78, p.z), smooth=10, folds=(.011, 9), col=lambda g, p, n: st(st(S, S2, abs(g[1] - 1.085 - .014 * math.sin(g[0] * 45)) - .024), S2, abs(p - .122) - .008 if p > .1 else 1))]
def loops_top(o): # верхние открытые края ткани: ворот
    b = bmesh.new(); b.from_mesh(o.data); E = [e for e in b.edges if e.is_boundary]; seen, out = set(), []
    for e in E:
        if e.index in seen: continue
        seen.add(e.index); a, v = e.verts; L = [a.co.copy(), v.co.copy()]; st = a
        while v is not st:
            n = next((q for q in v.link_edges if q.is_boundary and q.index not in seen), None)
            if n is None: break
            seen.add(n.index); v = n.other_vert(v); L.append(v.co.copy())
        c = sum(L, Vector()) / len(L)
        if c.z > 1.16 and abs(c.x) < .05: out.append(L[:-1])
    b.free(); return out
def gear(ob, k, C):
    V, F, K = [], [], []; col = {n: hx(C[n]) for n in ('suit', 'suit2', 'dark')}; gold = hx('#d9a441'); steel = hx('#cfd6dc')
    def tube(P, w, h, c, closed=True, seg=8, nrm=None, rib=0):
        n = len(P); b = len(V)
        for i, p in enumerate(P):
            a_, z_ = P[(i - 1) % n if closed else max(0, i - 1)], P[(i + 1) % n if closed else min(n - 1, i + 1)]; t = (z_ - a_).normalized(); u = nrm(p) if nrm else Vector((p.x, p.y - .0, 0)); u = (u - t * u.dot(t)).normalized(); q = t.cross(u); r_ = 1 - rib * (i % 2)
            for j in range(seg): a = j / seg * math.tau; V.append(p + u * math.cos(a) * w * r_ + q * math.sin(a) * h); K.append((*(c * (.85 + .15 * math.cos(a))), 1))
        for i in range(n if closed else n - 1): F.extend((b + i * seg + j, b + ((i + 1) % n) * seg + j, b + ((i + 1) % n) * seg + (j + 1) % seg, b + i * seg + (j + 1) % seg) for j in range(seg))
    def smooth_(L, n=72): # ровный шаг и сглаживание кольца
        for _ in range(6): L = [(L[i - 1] + L[i] * 2 + L[(i + 1) % len(L)]) / 4 for i in range(len(L))]
        D = [0]; 
        for i in range(len(L)): D.append(D[-1] + (L[(i + 1) % len(L)] - L[i]).length)
        out = []; j = 0
        for i in range(n):
            d = D[-1] * i / n
            while D[j + 1] < d: j += 1
            out.append(L[j].lerp(L[(j + 1) % len(L)], (d - D[j]) / max(1e-6, D[j + 1] - D[j])))
        return out
    trim = {'nita': col['suit'] * .8, 'oma': col['suit2'] * .9, 'tik': col['suit'] * .75, 'fisher': hx('#2f5f8f'), 'shen': col['suit2'] * .8, 'ray': col['suit'] * .8, 'lio': col['suit'] * .8}[k]
    for L in COLLARS: tube(smooth_(L), .0042, .0088 if k in ('tik', 'fisher', 'oma', 'nita') else .0050, trim, rib=.10)
    if False: # капюшон лежит на плечах
        c = {'lio': col['suit'], 'shen': col['suit2'], 'ray': col['suit']}[k]; n, m = 60, 14; b = len(V); A0 = .30 if k != 'shen' else .24; R = random.Random(3)
        for i in range(n + 1):
            a = A0 + (math.tau - 2 * A0) * i / n; bk = (1 - math.cos(a)) / 2; cx, cy = .084 * math.sin(a), .016 - .083 * math.cos(a); o = Vector((math.sin(a), -math.cos(a), 0)); z0 = 1.232 + .056 * bk ** .8; h = mix(.010, .020, bk); dr = mix(.020, .092, bk ** 1.5); w = mix(.009, .024, bk)
            for j in range(m):
                q = j / m * math.tau; u = math.cos(q); v = math.sin(q); rad = -.004 + w * (.5 + .5 * -u) ** 1.1 + (.018 * bk * max(0, -v)); up = (h * v if v > 0 else dr * v) ; p = Vector((cx, cy, z0)) + o * rad + Vector((0, 0, up)); f = noise.noise(Vector((p.x * 24, p.y * 24, p.z * 10))) * .009 * (.4 + bk) + .005 * bk * math.sin(a * 9 + q * 2); p += o * f; V.append(p); K.append((*(c * (.62 + .42 * ss(-.8, .7, v) + .10 * noise.noise(p * 60))), 1))
            if i < n: F.extend((b + i * m + j, b + i * m + (j + 1) % m, b + (i + 1) * m + (j + 1) % m, b + (i + 1) * m + j) for j in range(m))
    D = Vector((.8, 0, -.6))
    def wrist(s, off, w, h, c, rib=0): # кольцо вокруг запястья по живым вершинам
        ax = Vector((D.x * s, 0, D.z)); o = Vector((s * .166 if C['sex'] == 'male' else s * .150, 0, 1.235)) + ax * (.55 - off); pts = [v.co - o for v in ob.data.vertices if v.co.x * s > .3 and abs((v.co - o).dot(ax)) < .010]; cen = sum((p - ax * p.dot(ax) for p in pts), Vector()) / max(1, len(pts)); r_ = max((p - ax * p.dot(ax) - cen).length for p in pts); u = Vector((0, 1, 0)); v = ax.cross(u); tube([o + cen + (u * math.cos(a) + v * math.sin(a)) * (r_ * (.96 + .06 * abs(math.cos(a))) + w * .7) for a in [i / 40 * math.tau for i in range(40)]], w, h, c, nrm=lambda p: (p - o - cen), rib=rib)
    W_ = {'lio': [(1, .012, .0032, .0032, gold), (1, .021, .0026, .0026, hx('#7a4a2a')), (-1, .014, .0026, .010, hx('#2a1a12'))], 'nita': [(1, .012, .0026, .0026, gold), (1, .020, .0022, .0022, gold), (-1, .012, .0028, .0028, gold)], 'shen': [(1, .016, .0030, .012, hx('#1a1614')), (-1, .016, .0030, .012, hx('#1a1614'))], 'oma': [(1, .012, .0030, .0030, gold), (-1, .012, .0030, .0030, gold), (-1, .021, .0024, .0024, hx('#8a4a2a'))], 'tik': [(1, .014, .0030, .007, col['suit2'] * .9)], 'ray': [(1, .014, .0030, .007, hx('#15151c'))], 'fisher': [(-1, .014, .0030, .008, hx('#5a3a22'))]}[k]
    for a in W_: wrist(*a, rib=.25 if a[4].x < .3 else 0)
    if k in ('ray',):
        t = tree(ob)
        for s in ((1, -1) if k != 'ray' else (1,)): c, _, _, _ = t.find_nearest(Vector((s * .078, -.012, 1.402))); rr = {'nita': .0085, 'oma': .015, 'ray': .0095}[k]; c = c + Vector((s * .0015, 0, -rr * .85)); tube([c + Vector((0, math.sin(a) * rr, math.cos(a) * rr)) for a in [i / 28 * math.tau for i in range(28)]], .0013, .0013, gold if k != 'ray' else steel, seg=6, nrm=lambda p, c=c: p - c)
    o = mesh('gear', V, F, [(0, 0)] * len(V), K); o.data.materials.append(mat('gear_m', rough=.62, vcol=True)); from mathutils.kdtree import KDTree; kd = KDTree(len(ob.data.vertices))
    for v in ob.data.vertices: kd.insert(v.co, v.index)
    kd.balance(); nm = groups(ob); gs = {n: o.vertex_groups.new(name=n) for n in nm}
    for v in o.data.vertices:
        _, i, _ = kd.find(v.co)
        w = {nm[g.group]: g.weight for g in ob.data.vertices[i].groups}
        if abs(v.co.x) < .13 and v.co.z > 1.15 and v.co.z < 1.36 and abs(v.co.x) + abs(v.co.y) > .06: w = {'ch': 1}
        if abs(v.co.x) > .4: w = {('la' + ('F' if v.co.x > 0 else 'B')): 1}
        for n, q in w.items(): gs[n].add([v.index], q, 'REPLACE')
    print('мелочи', tris(o)); return o
def shrink_head(obs, E): # голова меньше: рост 7 голов
    c = Vector((0, -.012, 1.372)); K = .925; f = lambda p: c + (p - c) * mix(1, K, ss(1.325, 1.395, p.z))
    for o in obs:
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                for d in kb.data: d.co = f(d.co)
        for v in o.data.vertices: v.co = f(v.co)
        o.data.update()
    return [(f(e), r * K) for e, r in E]
def rig(obs):
    a = bpy.data.armatures.new('rig'); o = bpy.data.objects.new('rig', a); bpy.context.collection.objects.link(o); only(o); bpy.ops.object.mode_set(mode='EDIT')
    for n in BN: e = a.edit_bones.new(n); e.head = (0, 0, 1); e.tail = (0, 0, 1.1)
    bpy.ops.object.mode_set(mode='OBJECT')
    for q in obs: q.parent = o; m = q.modifiers.new('A', 'ARMATURE'); m.object = o
    return o
def make(k):
    global groups_, E_all, k_name, COLLARS
    k_name = k; COLLARS = []
    clean(); C = CAST[k]; ob = load(C['sex']); groups_ = groups(ob); E_all = E = face(ob, C); toon.doll(ob, E); skin(ob, C, E); cl = clothes(k, ob, C); hr = toon.hairdo(ob, C, scalp, tree(ob), strands_tex, E); gr = gear(ob, k, C); ty = toon.toys(k, ob, C, cl); hide(ob, cl, .02); keys(ob, E); lashes(ob, E, C); hr.vertex_groups.new(name='hd').add(range(len(hr.data.vertices)), 1, 'REPLACE'); E = toon.warp([ob, hr, gr, ty, *cl], E, C); cl += [gr, ty]; m = ob.data.materials[0]; nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color'])
    if '--look' in sys.argv:
        ey = []; ob.data.shape_keys.key_blocks['blink'].value = C['lids']
        for c, r in E:
            for q, rr, off, cl_ in ((1, 1, 0, (.60, .57, .54)), (.86, .70, .36, tuple(hx(C['eye']) * .35)), (.66, .66, .42, tuple(hx(C['eye']) * 1.2)), (.42, .40, .70, (.003, .003, .004))): bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r * rr, location=c + Vector((0, -r * off, 0))); o = bpy.context.object; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(mat('w', base=cl_, rough=.08)); ey.append(o)
        for d, e_, c_ in ((( -1, .9, .5), 5, (1, .75, .55)), ((1, .8, .3), 4, (.6, .8, 1))):
            l = bpy.data.lights.new('r', 'SUN'); l.energy = e_; l.color = c_; l.angle = .1; q = bpy.data.objects.new('r', l); bpy.context.collection.objects.link(q); q.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); ey.append(q)
        S = os.environ['SHOT']; kw = dict(sun=(.5, -.8, .9), bg=(.62, .58, .60), samples=20); look(f'{S}/{k}_a.jpg', cam=(1.5, -3.4, 1.15), at=(0, 0, .92), fov=33, size=(640, 720), **kw); look(f'{S}/{k}_f.jpg', cam=(.34, -1.06, 1.50), at=(0, -.03, 1.50), fov=29, size=(720, 720), **kw)
        for o in ey: bpy.data.objects.remove(o)
        ob.data.shape_keys.key_blocks['blink'].value = 0
    for o in [ob, *cl]: helpers(o)
    helpers(hr); obs = [ob, *cl, hr]; far = []
    for o, n in [(ob, 4200)] + [(c, 1300) for c in cl] + [(hr, 3400)]:
        q = o.copy(); q.data = o.data.copy(); bpy.context.collection.objects.link(q)
        if q.data.shape_keys: q.shape_key_clear()
        decimate(q, n); far.append(q)
    ob.name = 'skin'
    for o, q in zip(obs, far): q.name = o.name + '_far'
    obs += far
    for o in obs: # лицо в -z игры
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                for d in kb.data: d.co = Vector((-d.co.x, -d.co.y, d.co.z))
        for v in o.data.vertices: v.co = Vector((-v.co.x, -v.co.y, v.co.z))
        o.data.update()
    r = rig(obs); r['eyes'] = [float(x) for c, q in E for x in (-c.x, c.z, c.y, q)]; os.makedirs(OUT, exist_ok=True); p = f'{OUT}/{k}.glb'; only(r, *obs)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_image_quality=86, export_skins=True, export_animations=False, export_morph=True, export_morph_normal=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=True, export_def_bones=False, export_try_sparse_sk=True)
    print('GLB', k, round(os.path.getsize(p) / 1e6, 2), 'МБ', {o.name: tris(o) for o in obs})
if __name__ == '__main__':
    for k in [a for a in sys.argv if a in CAST]: make(k)
