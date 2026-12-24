# Риф: семь форм. Тяжёлая модель (воксели + рельеф) -> лёгкая с запечёнными нормалями и цветом.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
def skin(name, V, E, R, sub=1):
    me = bpy.data.meshes.new(name); me.from_pydata(V, E, []); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); only(ob); m = ob.modifiers.new('S', 'SKIN'); m.use_smooth_shade = True
    for i, q in enumerate(me.skin_vertices[0].data): q.radius = (R[i], R[i])
    me.skin_vertices[0].data[0].use_root = True; bpy.ops.object.modifier_apply(modifier='S')
    if sub: mod(ob, 'SUBSURF', levels=sub)
    return ob
def tree(seed, n0, L0, r0, lv, spread, up, wob=.25):
    R = random.Random(seed); V, E, W = [(0, 0, -.05)], [], [r0 * 1.8]
    def go(p, d, L, r, k):
        prev = p; q = Vector(V[p]); st = 3
        for i in range(st): d = (d + Vector((R.gauss(0, wob), R.gauss(0, wob), up * .3))).normalized(); q = q + d * L / st; V.append(tuple(q)); W.append(max(.012, r * (1 - .10 * (i + 1)))); E.append((prev, len(V) - 1)); prev = len(V) - 1
        if k:
            for j in range(2 if k < lv or R.random() < .6 else 3): a = R.random() * math.tau; go(prev, (d + Vector((math.cos(a), math.sin(a), .25)) * spread).normalized(), L * R.uniform(.62, .86), r * .78, k - 1)
    for i in range(n0): a = i / n0 * math.tau + R.random() * .5; go(0, Vector((math.cos(a) * .9, math.sin(a) * .9, .8)).normalized(), L0, r0, lv)
    return V, E, W
def disp(ob, f, sm=0):
    me = ob.data; N = [v.normal.copy() for v in me.vertices]
    for v, n in zip(me.vertices, N): v.co += n * f(v.co, n)
    me.update()
    return ob
def vox(ob, s): mod(ob, 'REMESH', mode='VOXEL', voxel_size=s); ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons)); return ob
nz = lambda p, s, o=0: noise.noise(Vector((p.x * s + o, p.y * s, p.z * s)))
def ball(name, r, sc, seg=64):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r); o = bpy.context.object; o.name = name; o.scale = sc; bpy.ops.object.transform_apply(scale=True); return o
def forms():
    a = vox(skin('stag', *tree(4, 6, .34, .052, 3, .85, .7)), .013); disp(a, lambda p, n: .010 * max(0, nz(p, 38)) + .004 * nz(p, 80)); yield a, lambda p, n, h: (.62 + .48 * min(1, max(0, (h - .35) * 1.6)) + .25 * max(0, nz(p, 38)),) * 3, 1600, .035
    b = vox(skin('finger', *tree(9, 10, .30, .10, 1, .5, 1.2, .18)), .014); disp(b, lambda p, n: .014 * nz(p, 26) + .008 * max(0, nz(p, 60))); yield b, lambda p, n, h: (.60 + .45 * h + .3 * nz(p, 26),) * 3, 1500, .035
    c = ball('brain', .55, (1, .92, .72)); mod(c, 'SUBSURF', levels=2)
    def lab(p): w = Vector((nz(p, 3.2, 3), nz(p, 3.2, 9), nz(p, 3.2, 17))) * 1.5; q = p * 15 + w * 3.2; return math.sin(q.x + 1.6 * math.sin(q.y * .8)) * .5 + math.sin(q.y * 1.1 + 1.6 * math.sin(q.z * .9 + q.x * .5)) * .5
    disp(c, lambda p, n: .05 * nz(p, 3) - .030 * math.exp(-(lab(p) / .30) ** 2)); yield c, lambda p, n, h: (lambda k: (.95 - .55 * k,) * 3)(math.exp(-(lab(p) / .42) ** 2)), 1700, .06
    d = ball('table', 1.0, (1, .9, .10), 96); mod(d, 'SUBSURF', levels=1); disp(d, lambda p, n: .10 * nz(Vector((p.x, p.y, 0)), 2.2) * p.length + .035 * abs(nz(p, 9)) + .012 * nz(p, 30))
    for v in d.data.vertices: r = math.hypot(v.co.x, v.co.y); v.co.z += .52 + .12 * r * r
    st = skin('tst', [(0, 0, -.1), (.02, 0, .15), (0, .02, .34), (0, 0, .56)], [(0, 1), (1, 2), (2, 3)], [.20, .13, .16, .40]); only(d, st); bpy.ops.object.join(); vox(d, .018); disp(d, lambda p, n: (.018 * max(0, nz(p, 34)) if n.z > .1 else 0)); yield d, lambda p, n, h: (.55 + .35 * max(0, n.z) + .30 * (math.hypot(p.x, p.y) > .80) + .3 * nz(p, 34),) * 3, 2200, .05
    e0 = None
    for i, (x, y, h, r) in enumerate([(0, 0, .95, .115), (.22, .08, .72, .10), (-.19, .12, .60, .095), (.05, -.23, .52, .10), (-.13, -.17, .38, .085), (.27, -.13, .34, .075)]):
        V, F = [], []; prof = [(.001, -.06), (r * .75, -.05), (r * .95, h * .2), (r * .92, h * .6), (r * 1.12, h * .93), (r * 1.10, h), (r * .82, h * .985), (r * .70, h * .8), (r * .55, h * .35), (0.001, h * .30)]
        for j, (q, z) in enumerate(prof):
            for k in range(28): a = k / 28 * math.tau; V.append((x * (1 + z * .3) + math.cos(a) * q, y * (1 + z * .3) + math.sin(a) * q, z))
            if j: F += [((j - 1) * 28 + k, (j - 1) * 28 + (k + 1) % 28, j * 28 + (k + 1) % 28, j * 28 + k) for k in range(28)]
        o = mesh('tube', V, F); mod(o, 'SUBSURF', levels=1)
        if e0: only(e0, o); bpy.ops.object.join()
        else: e0 = o
    vox(e0, .013); disp(e0, lambda p, n: .016 * nz(p, 13) + .010 * abs(nz(p, 30))); yield e0, lambda p, n, h: (.50 + .40 * h + .35 * nz(p, 13) - .25 * (n.z < -.2),) * 3, 1900, .035
    R = random.Random(2); V, E, W = [(0, 0, -.05), (0, 0, .10)], [(0, 1)], [.045, .036]
    def fan(p, a, L, r, k):
        q = Vector(V[p]); prev = p
        for i in range(2): a += R.gauss(0, .16); q = q + Vector((math.sin(a) * L / 2, .05 * R.gauss(0, 1) * L, math.cos(a) * L / 2)); V.append(tuple(q)); W.append(max(.0075, r * .92)); E.append((prev, len(V) - 1)); prev = len(V) - 1
        if k:
            for s in (-1, 1) if R.random() < .82 else (-1, .1, 1): fan(prev, a * .92 + s * R.uniform(.22, .46), L * R.uniform(.78, .95), r * .74, k - 1)
    for a in (-.75, -.25, .25, .75): fan(1, a, .22, .028, 5)
    f = skin('fan', V, E, W, 0); yield f, lambda p, n, h: (.70 + .35 * h,) * 3, 3600, .03
def main():
    clean(); os.environ.setdefault('SHOT', OUT); res = []; only_ = [a[7:] for a in sys.argv if a.startswith('--only=')]
    for hi, colf, n, cage in forms():
        nm = hi.name
        if only_ and nm not in only_: bpy.data.objects.remove(hi); continue
        zs = [v.co.z for v in hi.data.vertices]; z0, z1 = min(zs), max(zs); paint(hi, lambda i, p, nn: [min(1, max(.03, c)) ** 1.4 for c in colf(p, nn, (p.z - z0) / (z1 - z0))]); mh = bpy.data.materials.new('h'); mh.use_nodes = True; vc = mh.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; mh.node_tree.links.new(vc.outputs[0], mh.node_tree.nodes['Principled BSDF'].inputs['Base Color']); hi.data.materials.clear(); hi.data.materials.append(mh)
        lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.collection.objects.link(lo); lo.name = nm + '0'; decimate(lo, n); lo.data.materials.clear(); m = mat('coral_' + nm, rough=.72); lo.data.materials.append(m); unwrap(lo, 60)
        no = bake(lo, hi, 'NORMAL', 512, nm + '_n', cage); co = bake(lo, hi, 'DIFFUSE', 512, nm + '_c', cage); hi.hide_render = True; ao = bake(lo, None, 'AO', 512, nm + '_ao', samples=32)
        a, c = list(ao.pixels), list(co.pixels)
        for i in range(0, len(c), 4):
            k = .35 + .65 * a[i]
            for j in range(3): c[i + j] *= k
        co.pixels = c; co.pack(); bpy.data.objects.remove(hi); bpy.data.meshes.remove
        b = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = co; m.node_tree.links.new(t.outputs[0], b.inputs['Base Color']); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = no; q = m.node_tree.nodes.new('ShaderNodeNormalMap'); m.node_tree.links.new(t.outputs[0], q.inputs[1]); m.node_tree.links.new(q.outputs[0], b.inputs['Normal'])
        for ca in list(lo.data.color_attributes): lo.data.color_attributes.remove(ca)
        l1 = lo.copy(); l1.data = lo.data.copy(); bpy.context.collection.objects.link(l1); l1.name = nm + '1'; decimate(l1, n // 5); res.append((lo, l1)); print('готово', nm, tris(lo), tris(l1), flush=True)
    if '--look' in sys.argv:
        for i, (l, l1) in enumerate(res): l.location = ((i % 3 - 1) * 1.9, (i // 3) * -1.9, 0); l1.hide_render = True
        look(os.environ['SHOT'] + '/reef.jpg', cam=(0, -6.2, 3.0), at=(0, -.9, .25), fov=44, size=(1000, 760))
        for l, _ in res: l.location = (0, 0, 0)
    export('reef', [o for p in res for o in p], q=88)
main()
