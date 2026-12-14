# 3D-Story-Teller · Blender pipeline (Blender 4.2 – 5.x, headless or GUI)
#
#   1) node tools/export_scene.mjs --out out/blender_in   (+ --card / --plan / film.json)   -> world.glb, anim.json, meta.json, camtrack.json
#   2) blender -b -P blender/st_blender.py -- --in out/blender_in --render out/blender_frames [--frames 0-120] [--samples 32] [--scale 0.5]
#      blender -b -P blender/st_blender.py -- --in out/blender_in --save out/film.blend        (open in Blender and art-direct)
#
# What Blender adds on top of the three.js world:
#   * Cycles path tracing (CPU-safe), real glass transmission, clay sheen, clear-coat gloss
#   * Freestyle ink lines for Ink & Cel / Deep Below / Blueprint (and any card with --ink)
#   * palette-driven sky, sun, mist fog, bloom glare, lift/gain grade and vignette in the compositor
#   * the exact camera of the three.js rig (camtrack.json) and every animated node (anim.json)
# Also works without the export: --card N builds a small test world (ground, hero, sky) from data/.
import bpy, json, math, os, sys, argparse
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, '..', 'data')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--in', dest='inp', default=None)
ap.add_argument('--card', type=int, default=None)
ap.add_argument('--palette', default=None)
ap.add_argument('--render', default=None)
ap.add_argument('--save', default=None)
ap.add_argument('--frames', default=None)
ap.add_argument('--samples', type=int, default=32)
ap.add_argument('--scale', type=float, default=1.0)
ap.add_argument('--engine', default='CYCLES', choices=['CYCLES', 'BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE', 'BLENDER_WORKBENCH'])
ap.add_argument('--ink', action='store_true', help='force Freestyle ink lines')
ap.add_argument('--no-comp', action='store_true')
A = ap.parse_args(argv)
WARN = []
def warn(m): WARN.append(m); print('[st] WARN', m)
def log(m): print('[st]', m)

def load(f):
    with open(os.path.join(DATA, f)) as fh: return json.load(fh)
PAL_DATA, STYLES = load('palettes.json'), load('styles.json')

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
def rgba(h, a=1.0): return (*srgb(h), a)
def y2z(v): return Vector((v[0], -v[2], v[1]))   # three.js (Y up) -> Blender (Z up)

# ------------------------------------------------------------------ inputs
meta, track, anim = {}, None, None
if A.inp:
    with open(os.path.join(A.inp, 'meta.json')) as f: meta = json.load(f)
    if os.path.exists(os.path.join(A.inp, 'camtrack.json')):
        with open(os.path.join(A.inp, 'camtrack.json')) as f: track = json.load(f)
    if os.path.exists(os.path.join(A.inp, 'anim.json')):
        with open(os.path.join(A.inp, 'anim.json')) as f: anim = json.load(f)
card_n = A.card if A.card is not None else meta.get('card', 0)
style = next((c for c in STYLES['cards'] if c['card'] == card_n), STYLES['cards'][0])
pal = meta.get('palette') if (meta.get('palette') and not A.palette) else PAL_DATA['palettes'].get(A.palette or style['palette'])
if pal is None: warn('palette not found, using card00'); pal = PAL_DATA['palettes']['card00']
surface = style['surface']
log(f"card {style['card']} {style['name']} · surface {surface} · palette {pal.get('name')}")

# ------------------------------------------------------------------ fresh scene
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
fps = (track or anim or {}).get('fps', 24)
sc.render.fps = int(fps)
FORMATS = {'16:9': (1920, 1080), '9:16': (1080, 1920), '1:1': (1080, 1080), '4:5': (1080, 1350)}
W, H = FORMATS.get((track or {}).get('format', '16:9'), (1920, 1080))
sc.render.resolution_x, sc.render.resolution_y = int(W * A.scale) // 2 * 2, int(H * A.scale) // 2 * 2
sc.render.resolution_percentage = 100

# ------------------------------------------------------------------ world: import or test build
if A.inp and os.path.exists(os.path.join(A.inp, 'world.glb')):
    try:
        bpy.ops.import_scene.gltf(filepath=os.path.join(A.inp, 'world.glb'))
        log(f'imported world.glb: {len(bpy.data.objects)} objects')
    except Exception as e:
        warn(f'glTF import failed ({e}); building test world'); A.inp = None
if not A.inp:
    bpy.ops.mesh.primitive_plane_add(size=200)
    g = bpy.context.object; g.name = 'st_ground'
    m = bpy.data.materials.new('ground'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = rgba(pal['ground'][0]); g.data.materials.append(m)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=(0, 0, 1))
    h = bpy.context.object; h.name = 'st_hero'
    m = bpy.data.materials.new('hero'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = rgba(pal['hero']); h.data.materials.append(m)

# ------------------------------------------------------------------ materials by surface family
def set_in(node, names, val):
    for n in names if isinstance(names, (list, tuple)) else [names]:
        if n in node.inputs:
            try: node.inputs[n].default_value = val; return True
            except Exception: pass
    return False
for m in bpy.data.materials:
    if not m.use_nodes: m.use_nodes = True
    bs = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bs: continue
    emissive = False
    try: emissive = bs.inputs['Emission Strength'].default_value > 0.01 and max(bs.inputs['Emission Color'].default_value[:3]) > 0.01
    except Exception: pass
    if emissive: set_in(bs, 'Emission Strength', max(4.0, bs.inputs['Emission Strength'].default_value * 3)); continue
    if surface in ('clay',): set_in(bs, 'Roughness', 0.72); set_in(bs, ['Sheen Weight', 'Sheen'], 0.4)
    elif surface in ('gloss',): set_in(bs, 'Roughness', 0.25); set_in(bs, ['Coat Weight', 'Clearcoat'], 1.0)
    elif surface in ('metal',): set_in(bs, 'Metallic', 0.8); set_in(bs, 'Roughness', 0.35)
    elif surface in ('glass',) and bs.inputs['Transmission Weight'].default_value > 0.5 if 'Transmission Weight' in bs.inputs else False:
        set_in(bs, 'Roughness', 0.35)
    elif surface in ('facet', 'paper', 'stone', 'ink', 'toon'): set_in(bs, 'Roughness', 0.9); set_in(bs, ['Specular IOR Level', 'Specular'], 0.2)
    elif surface == 'line': set_in(bs, 'Alpha', 0.06); set_in(bs, 'Roughness', 1.0)

# ------------------------------------------------------------------ light + sky + mist
k = pal['key']; kd = y2z(k[2]).normalized()
sun_d = bpy.data.lights.new('st_sun', 'SUN'); sun_d.color = srgb(k[0]); sun_d.energy = k[1] * 1.1; sun_d.angle = math.radians(1.5 if pal.get('light') != 'overcast' else 12)
sun = bpy.data.objects.new('st_sun', sun_d); sc.collection.objects.link(sun)
sun.rotation_euler = (-kd).to_track_quat('-Z', 'Y').to_euler()
world = bpy.data.worlds.new('st_sky'); sc.world = world; world.use_nodes = True
nt = world.node_tree; nt.nodes.clear()
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB'); bg = nt.nodes.new('ShaderNodeBackground'); out = nt.nodes.new('ShaderNodeOutputWorld')
mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.1; mr.inputs['From Max'].default_value = 1.0
nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], ramp.inputs['Fac'])
def _mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(rgba(a), rgba(b)))
cr = ramp.color_ramp; cr.elements[0].position = 0.06; cr.elements[0].color = rgba(pal['fog'][0]); cr.elements[1].position = 1.0; cr.elements[1].color = rgba(pal['sky'][1])
e = cr.elements.new(0.12); e.color = rgba(pal['sky'][0]); e = cr.elements.new(0.45); e.color = _mix(pal['sky'][0], pal['sky'][1], 0.6)
nt.links.new(ramp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = pal['fill'][2] * 0.9
nt.links.new(bg.outputs[0], out.inputs[0])
fog = meta.get('fog') or [pal['fog'][0].lstrip('#'), pal['fog'][1], pal['fog'][2]]
world.mist_settings.start = float(fog[1]); world.mist_settings.depth = float(fog[2]) - float(fog[1]); world.mist_settings.falloff = 'LINEAR'
sc.view_layers[0].use_pass_mist = True; sc.view_layers[0].use_pass_z = True

# ------------------------------------------------------------------ camera from camtrack.json (the three.js rig)
cam_d = bpy.data.cameras.new('st_cam'); cam = bpy.data.objects.new('st_cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam_d.sensor_fit = 'VERTICAL'; cam_d.clip_start = 0.05; cam_d.clip_end = 5000
def cam_matrix(p, t, up, roll):
    P, T, U = y2z(p), y2z(t), y2z(up)
    f = (T - P).normalized(); r = f.cross(U)
    if r.length < 1e-6: r = f.orthogonal()
    r.normalize(); u = r.cross(f)
    M = Matrix((r, u, -f)).transposed().to_4x4(); M.translation = P
    return M @ Matrix.Rotation(roll, 4, 'Z')
if track:
    fr = track['frames']
    a0, a1 = 0, len(fr) - 1
    if A.frames: a0, a1 = [int(x) for x in A.frames.split('-')]
    sc.frame_start, sc.frame_end = a0, a1
    for F in fr:
        f = F['f']
        cam.matrix_world = cam_matrix(F['pos'], F['target'], F['up'], F['roll'])
        cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_euler', frame=f)
        if F['ortho']: cam_d.type = 'ORTHO'; cam_d.ortho_scale = 2 * F['orthoH']; cam_d.keyframe_insert('ortho_scale', frame=f)
        else: cam_d.type = 'PERSP'; cam_d.angle_y = math.radians(F['fov']); cam_d.keyframe_insert('lens', frame=f)
        if F.get('aperture', 0) > 0.05 and A.engine == 'CYCLES':
            cam_d.dof.use_dof = True; cam_d.dof.focus_distance = F['focus']; cam_d.dof.aperture_fstop = max(1.4, 8 / (F['aperture'] * 4)); cam_d.dof.keyframe_insert('focus_distance', frame=f)
    # shot cuts must not interpolate: constant interpolation on the frame of each cut
    if cam.animation_data and cam.animation_data.action:
        cuts = {s['t0'] for s in track['shots']}
        try:
            fcs = cam.animation_data.action.fcurves
        except AttributeError:  # Blender 5 layered actions
            fcs = [fc for l in cam.animation_data.action.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
        for fc in fcs:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    log(f'camera: {len(fr)} keyframes from the three.js rig')
else:
    cam.matrix_world = cam_matrix([8, 4, 10], [0, 1, 0], [0, 1, 0], 0); cam_d.angle_y = math.radians(35)
    sc.frame_start, sc.frame_end = 0, 0

# ------------------------------------------------------------------ animated nodes from anim.json
if anim:
    n_ok = 0
    names = {o.name: o for o in bpy.data.objects}
    for name, frames in anim['nodes'].items():
        o = names.get(name)
        if not o: continue
        o.rotation_mode = 'QUATERNION'
        for i, k8 in enumerate(frames):
            px, py, pz, qx, qy, qz, qw, sx, sy, sz = k8
            o.location = (px, -pz, py); o.rotation_quaternion = Quaternion((qw, qx, -qz, qy)); o.scale = (sx, sz, sy)
            f = int(round(anim.get('t0', 0) * fps)) + i
            o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f); o.keyframe_insert('scale', frame=f)
        n_ok += 1
    log(f'animation: {n_ok}/{len(anim["nodes"])} nodes keyed')
    if n_ok < len(anim['nodes']): warn(f'{len(anim["nodes"]) - n_ok} animated nodes not found after import (renamed by importer?)')

# ------------------------------------------------------------------ engine, ink lines, colour management
eng = A.engine
try: sc.render.engine = eng
except Exception: warn(f'engine {eng} unavailable, using CYCLES'); sc.render.engine = eng = 'CYCLES'
if eng == 'CYCLES':
    sc.cycles.device = 'CPU'; sc.cycles.samples = A.samples; sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 6; sc.cycles.transmission_bounces = 8; sc.cycles.use_adaptive_sampling = True
sc.render.film_transparent = False
if surface in ('ink', 'toon', 'line') or A.ink:
    sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 2.2 * A.scale + 0.6
    vl = sc.view_layers[0]; vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new('ink')
    ls.linestyle.color = srgb(pal['ink'] if surface != 'line' else pal['plant'][0])
    log('freestyle ink lines on')
try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Base Contrast'
except Exception:
    try: sc.view_settings.view_transform = 'Filmic'
    except Exception: pass
sc.view_settings.exposure = math.log2(pal['grade'].get('expo', 1.0))

# ------------------------------------------------------------------ compositor: mist fog, bloom, lift, vignette
def build_comp():
    g = bpy.data.node_groups.new('st_grade', 'CompositorNodeTree')
    if hasattr(sc, 'compositing_node_group'):
        sc.compositing_node_group = g
        g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); outn = g.nodes.new('NodeGroupOutput'); out_sock = outn.inputs[0]
    else:
        sc.use_nodes = True; g = sc.node_tree; g.nodes.clear(); outn = g.nodes.new('CompositorNodeComposite'); out_sock = outn.inputs['Image']
    N, L = g.nodes, g.links
    rl = N.new('CompositorNodeRLayers')
    mix = N.new('CompositorNodeMixRGB') if hasattr(bpy.types, 'CompositorNodeMixRGB') else N.new('ShaderNodeMix')
    img = rl.outputs['Image']
    # mist only on geometry (the sky has infinite depth and keeps its gradient, like three.js fog:false)
    m_lt = N.new('ShaderNodeMath') if not hasattr(bpy.types, 'CompositorNodeMath') else N.new('CompositorNodeMath')
    m_lt.operation = 'LESS_THAN'; L.new(rl.outputs['Depth'], m_lt.inputs[0]); m_lt.inputs[1].default_value = 1.0e5
    m_mul = N.new(m_lt.bl_idname); m_mul.operation = 'MULTIPLY'; L.new(rl.outputs['Mist'], m_mul.inputs[0]); L.new(m_lt.outputs[0], m_mul.inputs[1])
    mist_f = m_mul.outputs[0]
    # fog = mix(image, fog colour, mist)
    if mix.bl_idname == 'ShaderNodeMix':
        mix.data_type = 'RGBA'; L.new(mist_f, mix.inputs['Factor']); L.new(img, mix.inputs[6]); mix.inputs[7].default_value = rgba('#' + str(fog[0]).lstrip('#')); fog_out = mix.outputs[2]
    else:
        L.new(mist_f, mix.inputs['Fac']); L.new(img, mix.inputs[1]); mix.inputs[2].default_value = rgba('#' + str(fog[0]).lstrip('#')); fog_out = mix.outputs[0]
    cur = fog_out
    bl = pal['grade'].get('bloom', 0)
    if bl > 0.02:
        gl = N.new('CompositorNodeGlare')
        try: gl.inputs['Type'].default_value = 'Bloom'
        except Exception:
            try: gl.glare_type = 'BLOOM'
            except Exception: gl.glare_type = 'FOG_GLOW'
        for nm, v in (('Threshold', 0.9), ('Strength', min(1.0, bl * 1.6)), ('Size', 0.6)):
            try: gl.inputs[nm].default_value = v
            except Exception: pass
        L.new(cur, gl.inputs['Image']); cur = gl.outputs['Image']
    cb = N.new('CompositorNodeColorBalance')
    lift = srgb(pal['grade'].get('lift', '#000000'))
    try:
        cb.correction_method = 'LIFT_GAMMA_GAIN'; cb.lift = (1 + lift[0] * 4, 1 + lift[1] * 4, 1 + lift[2] * 4)
    except Exception: pass
    try: cb.inputs['Fac'].default_value = 1.0
    except Exception: pass
    L.new(cur, cb.inputs['Image']); cur = cb.outputs['Image']
    hs = N.new('CompositorNodeHueSat')
    try: hs.inputs['Saturation'].default_value = pal['grade'].get('sat', 1.0)
    except Exception: pass
    L.new(cur, hs.inputs['Image']); cur = hs.outputs['Image']
    L.new(cur, out_sock)
    return True
if not A.no_comp:
    try: build_comp(); log('compositor: mist fog, bloom, lift, saturation')
    except Exception as e: warn(f'compositor skipped ({e}) — render still works, grade in your editor')

# ------------------------------------------------------------------ save / render
if A.save:
    os.makedirs(os.path.dirname(os.path.abspath(A.save)), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A.save)); log(f'saved {A.save}')
if A.render:
    os.makedirs(A.render, exist_ok=True)
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
    sc.render.filepath = os.path.join(os.path.abspath(A.render), 'f_')
    log(f'rendering frames {sc.frame_start}-{sc.frame_end} at {sc.render.resolution_x}x{sc.render.resolution_y}, {A.samples} samples')
    bpy.ops.render.render(animation=True)
    log('render done')
if WARN: print('[st] warnings:\n  ' + '\n  '.join(WARN))
