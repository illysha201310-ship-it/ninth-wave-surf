# Общие шаги конвейера: чистая сцена, импорт сканов, облегчение, запекание, экспорт в GLB.
# Оси: в Blender вверх смотрит Z, экспорт поворачивает в Y-вверх (x, y, z) -> (x, z, -y).
import bpy, bmesh, os, math, sys
from mathutils import Vector, Matrix, noise
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets'); LIB = os.environ.get('ART_LIB', os.path.expanduser('~/tools3d/lib'))

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = False
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try:
                p.compute_device_type = t; p.get_devices()
                if any(d.type == t for d in p.devices):
                    for d in p.devices: d.use = d.type == t
                    s.cycles.device = 'GPU'; break
            except Exception: pass
    except Exception as e: print('gpu', e)
def only(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for q in o: q.select_set(True)
    bpy.context.view_layer.objects.active = o[0]
def mesh(name, V, F, uv=None, col=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if uv:
        L = me.uv_layers.new(name='UVMap')
        for l in me.loops: L.data[l.index].uv = uv[l.vertex_index]
    if col: paint(ob, lambda i, p, n: col[i])
    return ob
def paint(ob, f, name='Color'):
    me = ob.data; a = me.color_attributes.get(name) or me.color_attributes.new(name, 'FLOAT_COLOR', 'POINT')
    for v in me.vertices: c = f(v.index, v.co, v.normal); a.data[v.index].color = (c[0], c[1], c[2], c[3] if len(c) > 3 else 1.0)
    me.color_attributes.active_color = a
def mod(ob, t, **k):
    m = ob.modifiers.new(t, t)
    for a, b in k.items(): setattr(m, a, b)
    only(ob); bpy.ops.object.modifier_apply(modifier=m.name); return ob
def tris(ob): ob.data.calc_loop_triangles(); return len(ob.data.loop_triangles)
def weld(ob, d=1e-4): # у сканов вершины разрезаны по швам развёртки: без сшивки облегчение рвёт модель
    b = bmesh.new(); b.from_mesh(ob.data); n = len(b.verts); bmesh.ops.remove_doubles(b, verts=b.verts, dist=d); print('сшито', ob.name, n, '->', len(b.verts)); b.to_mesh(ob.data); b.free(); ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
    if ob.data.has_custom_normals: only(ob); bpy.ops.mesh.customdata_custom_splitnormals_clear()
def decimate(ob, n):
    t = tris(ob)
    if t > n: mod(ob, 'DECIMATE', ratio=n / t)
    return ob
def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
def mat(name, col=None, nor=None, arm=None, base=(0.8, 0.8, 0.8), rough=0.7, metal=0.0, vcol=False, scale=1.0, emit=None, alpha=None, two=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; m.use_backface_culling = not two
    def tex(i, data):
        t = N.new('ShaderNodeTexImage'); t.image = i if not isinstance(i, str) else img(i, data)
        if scale != 1.0: mp = N.new('ShaderNodeMapping'); uv = N.new('ShaderNodeUVMap'); mp.inputs['Scale'].default_value = (scale,) * 3; L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0])
        return t
    if col:
        t = tex(col, False); L.new(t.outputs[0], b.inputs['Base Color'])
        if alpha: L.new(t.outputs[1], b.inputs['Alpha'])
    if nor: t = tex(nor, True); nm = N.new('ShaderNodeNormalMap'); L.new(t.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal'])
    if vcol: vc = N.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; L.new(vc.outputs[0], b.inputs['Base Color'])
    if arm: t = tex(arm, True); s = N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0], s.inputs[0]); L.new(s.outputs[1], b.inputs['Roughness']); L.new(s.outputs[2], b.inputs['Metallic'])
    return m
def bake(low, high, kind, size, name, cage=0.05, samples=24, src=None):
    # запечь с тяжёлой модели на лёгкую: kind = NORMAL, AO, DIFFUSE, COMBINED
    s = bpy.context.scene; s.cycles.samples = samples; i = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False); i.colorspace_settings.name = 'sRGB' if kind == 'DIFFUSE' else 'Non-Color'
    m = low.data.materials[0]; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = i; m.node_tree.nodes.active = n; n.select = True
    if high: only(low, high); high.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
    else: only(low)
    k = dict(type=kind, margin=8, use_clear=True)
    if high: k.update(use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.5)
    if kind == 'DIFFUSE': k.update(pass_filter={'COLOR'})
    bpy.ops.object.bake(**k); m.node_tree.nodes.remove(n); i.pack(); return i
def unwrap(ob, angle=66, margin=0.004):
    only(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=margin); bpy.ops.object.mode_set(mode='OBJECT')
def shrink(n): # текстуры под веб
    for i in bpy.data.images:
        if i.size[0] > n: i.scale(n, max(1, i.size[1] * n // i.size[0])); i.pack()
def export(name, obs, tex='JPEG', q=86, skin=False, anim=False, draco=False):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name + '.glb'); only(*obs)
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_apply=not skin, export_yup=True, export_image_format=tex, export_image_quality=q, export_skins=skin, export_animations=anim, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_tangents=False, export_draco_mesh_compression_enable=draco)
    print('GLB', name, round(os.path.getsize(p) / 1e6, 2), 'MB', {o.name: tris(o) for o in obs if o.type == 'MESH'})
def look(path, obs=None, cam=(3, -4, 2), at=(0, 0, 0.8), fov=35, size=(900, 700), sun=(0.5, -0.6, 0.9), samples=32, hdri=True, bg=None):
    # контрольный снимок: на что похожа модель до движка
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); co.location = cam; d = Vector(at) - Vector(cam); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.lens_unit = 'FOV'; c.angle = math.radians(fov); s.camera = co
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3.4; l.angle = 0.03; lo = bpy.data.objects.new('s', l); s.collection.objects.link(lo); lo.rotation_euler = Vector(sun).to_track_quat('Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bgn = w.node_tree.nodes['Background']; bgn.inputs[0].default_value = (*(bg or (0.55, 0.72, 0.9)), 1); bgn.inputs[1].default_value = 1.0
    s.render.resolution_x, s.render.resolution_y = size; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.filepath = path; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)
    for o in (co, lo): bpy.data.objects.remove(o)
