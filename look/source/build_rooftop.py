"""Builds the Demon Digital building in Blender, bakes its light, exports the GLB for the next page (next/media).
The look test page keeps the files an earlier run of this script made (look/media, commit 39e7254).
Run:  blender --background --factory-startup --python look/source/build_rooftop.py -- [quick]
Metres, Z up, same numbers as next/world/plan.js. The front (display wall, y = 0) faces north east, so +y is south west and +x is north west.
Leaves rooftop.blend beside this script (not in the repo) for opening by hand."""
import bpy, bmesh, math, os, sys, json, random, time
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, 'textures'); MEDIA = os.path.join(HERE, '..', '..', 'next', 'media'); BAKES = os.path.join(HERE, 'bakes'); os.makedirs(BAKES, exist_ok=True)
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; QUICK = 'quick' in ARGS; T0 = time.time()
def log(*a): print('[%5.1fs]' % (time.time() - T0), *a, flush=True)
R = random.Random(8)
FH = 4.6; F1, F2, F7, F8 = (.15, 5.95), (5.95, 12.35), (30.75, 35.35), (35.35, 41.35); RT = 42.55; UPR = RT - 34.65; F3Z = F2[1]; X1, Y1 = 14, 24; PHI = (1 + 5 ** .5) / 2
SUN = Vector((.30, .95, .135)).normalized(); SUN_POWER = 8.0; SUN_COL = (1, .46, .17); SKY_POWER = 1.9; LM_RANGE, SKY_RANGE, INT_RANGE = 6.0, 2.0, 3.0

for o in list(bpy.data.objects): bpy.data.objects.remove(o)
scene = bpy.context.scene

# ---------- materials ----------
IMG = {}
def img(n, data=False):
    if n not in IMG: IMG[n] = bpy.data.images.load(os.path.join(TEX, n)); IMG[n].colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return IMG[n]
def lin(h): h = h.lstrip('#'); return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
def swatch(name, cols, linear=False):
    """A strip of flat colours, so many plain-coloured parts share one material"""
    im = bpy.data.images.new(name, 32 * len(cols), 32); px = np.ones((32, 32 * len(cols), 4), np.float32)
    for i, c in enumerate(cols): px[:, i * 32:(i + 1) * 32, :3] = [int(c[k:k + 2], 16) / 255 for k in (1, 3, 5)]
    im.pixels.foreach_set(px.ravel()); im.filepath_raw = os.path.join(TEX, name + '.png'); im.file_format = 'PNG'; im.save(); IMG[name] = im; return im
PAINT = dict(iron='#20262c', galv='#8b9094', cream='#d9cbb0', letter='#94170f', crimson='#5c0d1c', soil='#241a14', black='#101114', cloth='#cfc2ae', terra='#8a4a34', brass='#9c7a43', castiron='#4f6379', store='#17140f', awning='#0b0b0d', curb='#8a857c', stripe='#c9c6bd')
NEON = dict(red='#ff2c1c', pink='#ff1a66', warm='#ffc27a', dim='#7a4a22', teal='#38ffd8', cream='#ffe0b0', door='#ff2a7a', sign='#ff2038')
PI, NI = {k: i for i, k in enumerate(PAINT)}, {k: i for i, k in enumerate(NEON)}
swatch('paint', list(PAINT.values())); swatch('neon', list(NEON.values()))
MAT = {}; NEON_POWER = 15.0
def material(name, c=None, n=None, rough=.8, metal=0, flat=None, emit=0, bump=1.0, alpha=False, glow=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
    def tex(f, data=False): t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(f, data) if '.' in f else IMG[f]; nt.links.new(uv.outputs[0], t.inputs[0]); return t
    if flat: b.inputs['Base Color'].default_value = (*lin(flat), 1)
    if c:
        t = tex(c); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])
        if emit: nt.links.new(t.outputs[0], b.inputs['Emission Color'])
    elif emit: b.inputs['Emission Color'].default_value = (*lin(flat), 1)
    if emit: b.inputs['Emission Strength'].default_value = emit; b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    if glow: t = tex(glow); nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
    if n: t = tex(n, True); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump; nm.uv_map = 'UVMap'; nt.links.new(t.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal'])
    MAT[name] = m; return m
material('brick', 'brick_c.jpg', 'brick_n.jpg', .86); material('stone', 'stone_c.jpg', 'stone_n.jpg', .78); material('wood', 'wood_c.jpg', 'wood_n.jpg', .72)
material('gravel', 'gravel_c.jpg', 'gravel_n.jpg', .95); material('paint', 'paint', None, .42, .25); material('panel', 'panel_c.jpg', 'panel_n.jpg', .62); material('neon', 'neon', emit=NEON_POWER)
material('glass', None, 'glass_n.jpg', .04, flat='#000000'); material('leaf', 'sprig.png', None, .9, alpha=True)
material('city', 'city_c.jpg', None, .85, glow='city_e.jpg'); material('river', None, 'water_n.jpg', .14, .2, flat='#141c38'); material('hill', None, None, 1, flat='#1c1826')
material('sign', 'sign_c.png', emit=1); material('signs', 'signs.png', None, .9, alpha=True); material('asphalt', 'asphalt_c.jpg', 'asphalt_n.jpg', .35); material('walk', 'walk_c.jpg', 'walk_n.jpg', .55)
TILE = dict(brick=2.7, stone=1.6, gravel=1.7, glass=2.6)

# ---------- mesh builder ----------
class Part:
    def __init__(s, name): s.name, s.v, s.f, s.uv, s.m, s.smooth, s.mats, s.col = name, [], [], [], [], [], [], []
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def face(s, pts, uvs, m, smooth=False, idx=None):
        if idx is None: idx = list(range(len(s.v), len(s.v) + len(pts))); s.v += [tuple(p) for p in pts]
        s.f.append(idx); s.uv += uvs; s.m.append(s.mi(m)); s.smooth.append(smooth)
    def build(s):
        me = bpy.data.meshes.new(s.name); me.from_pydata(s.v, [], s.f); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array(s.uv, np.float32).ravel())
        for m in s.mats: me.materials.append(MAT[m])
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.smooth)
        o = bpy.data.objects.new(s.name, me); scene.collection.objects.link(o)
        if s.col: a = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); a.data.foreach_set('color', np.array(s.col, np.float32).ravel())
        return o
def split(m): return m.split(':') if ':' in m else (m, None)
def flatuv(m, sub, n): i, k = (PI[sub], len(PI)) if m == 'paint' else (NI[sub], len(NI)); return [((i + .5) / k, .5)] * n
def quad(o, m, pts):
    """world-mapped quad: texture sits in metres, whatever the size of the face"""
    m, sub = split(m); pts = [Vector(p) for p in pts]
    if sub: return o.face(pts, flatuv(m, sub, len(pts)), m)
    n = (pts[1] - pts[0]).cross(pts[2] - pts[0]); ax = max(range(3), key=lambda i: abs(n[i])); t = TILE.get(m, 2.4)
    o.face(pts, [((p.y if ax == 0 else p.x) / t, (p.y if ax == 2 else p.z) / t) for p in pts], m)
def board_uv(l, w): r, u = R.randrange(8), R.random(); return lambda a, b: (u + a * l / 2.4, (r + .06 + .88 * min(1, w * 7) * b) / 8)
CORN = [(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]
SIDES = {'b': (3, 2, 1, 0), 't': (4, 5, 6, 7), 's': (0, 1, 5, 4), 'n': (2, 3, 7, 6), 'w': (3, 0, 4, 7), 'e': (1, 2, 6, 5)}
def box(o, m, x0, x1, y0, y1, z0, z1, skip=''):
    lo, d = (x0, y0, z0), (x1 - x0, y1 - y0, z1 - z0); P = [Vector([lo[i] + c[i] * d[i] for i in range(3)]) for c in CORN]; L = max(range(3), key=lambda i: d[i])
    for k, q in SIDES.items():
        if k in skip: continue
        if split(m)[0] == 'wood':
            ax = 2 if k in 'bt' else 1 if k in 'sn' else 0; oth = [i for i in range(3) if i != ax]; la = L if L != ax else max(oth, key=lambda i: d[i]); wa = [i for i in oth if i != la][0]; f = board_uv(d[la], d[wa]); o.face([P[i] for i in q], [f(CORN[i][la], CORN[i][wa]) for i in q], 'wood')
        else: quad(o, m, [P[i] for i in q])
def beam(o, m, p, q, w=.06, h=None):
    p, q = Vector(p), Vector(q); h = h or w; d = (q - p); L = d.length; d.normalize(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .95 else Vector((0, 1, 0))).normalized() * w / 2; u = s.cross(d).normalized() * h / 2; m0, sub = split(m)
    ring = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; A = [p + s * a + u * b for a, b in ring]; B = [q + s * a + u * b for a, b in ring]
    for i in range(4):
        j = (i + 1) % 4; f = board_uv(L, w); o.face([A[i], A[j], B[j], B[i]][::-1], (flatuv(m0, sub, 4) if sub else [f(0, 0), f(0, 1), f(1, 1), f(1, 0)][::-1]), m0)
    for c in (A, B[::-1]): o.face(c, flatuv(m0, sub, 4) if sub else [(0, 0), (.02, 0), (.02, .1), (0, .1)], m0)
SEGS = []
def tube(o, m, pts, r, n=6, closed=False):
    if m.startswith('neon') and o is neon and m != 'neon:pink': SEGS.extend((m[5:], pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts) - (0 if closed else 1)))
    m, sub = split(m); pts = [Vector(p) for p in pts]; N = len(pts); base = len(o.v); up = None
    for i, p in enumerate(pts):
        a = pts[i - 1] if (i or closed) else None; b = pts[(i + 1) % N] if (i < N - 1 or closed) else None; t1 = (p - a).normalized() if a else None; t2 = (b - p).normalized() if b else None; t = ((t1 or t2) + (t2 or t1)).normalized(); k = 1 / max(.35, t.dot(t2 or t1))
        ref = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((0, 0, 1)); s = t.cross(ref).normalized(); u = s.cross(t)
        for j in range(n): c = 2 * math.pi * j / n; o.v.append(tuple(p + s * math.cos(c) * r * k + u * math.sin(c) * r))
    for i in range(N if closed else N - 1):
        for j in range(n): a, b = base + i * n, base + ((i + 1) % N) * n; o.face(None, flatuv(m, sub, 4), m, True, [a + j, a + (j + 1) % n, b + (j + 1) % n, b + j][::-1])
def cyl(o, m, x, y, z0, z1, r0, r1, n=16, cap=True, smooth=True):
    m0, sub = split(m); base = len(o.v); wood = m0 == 'wood'
    for z, r in ((z0, r0), (z1, r1)):
        for j in range(n): a = 2 * math.pi * j / n; o.v.append((x + math.cos(a) * r, y + math.sin(a) * r, z))
    for j in range(n):
        k = (j + 1) % n; f = board_uv(z1 - z0, 2 * math.pi * r0 / n); idx = [base + j, base + k, base + n + k, base + n + j]
        o.face(None, [f(0, 0), f(0, 1), f(1, 1), f(1, 0)] if wood else flatuv(m0, sub, 4) if sub else [(j / 4, 0), ((j + 1) / 4, 0), ((j + 1) / 4, 1), (j / 4, 1)], m0, smooth, idx)
    if cap and r1 > .01: pts = [(x + math.cos(2 * math.pi * j / n) * r1, y + math.sin(2 * math.pi * j / n) * r1, z1) for j in range(n)]; o.face(pts, flatuv(m0, sub, n) if sub else [(p[0] / 2.4, p[1] / 2.4) for p in pts], m0)
def extrude(o, m, poly, place, d0, d1):
    """poly: outline in (a, z), counter clockwise seen from outside. place(a, d, z): puts it in the world, d is depth"""
    n = len(poly); quads = [[place(*poly[i][:1], d1, poly[i][1]), place(poly[i][0], d0, poly[i][1]), place(poly[(i + 1) % n][0], d0, poly[(i + 1) % n][1]), place(poly[(i + 1) % n][0], d1, poly[(i + 1) % n][1])] for i in range(n)]
    for q in quads: quad(o, m, q)
    quad(o, m, [place(a, d0, z) for a, z in poly])

# ---------- the facade ----------
top, f7, g8, g7, i8, i7, neon = Part('top'), Part('floor7'), Part('glass8'), Part('glass7'), Part('inside8'), Part('inside7'), Part('neon')
base, g1, g2, i2, i1, sign, decal, street = Part('base'), Part('glass1'), Part('glass2'), Part('inside2'), Part('inside1'), Part('sign'), Part('decals'), Part('street')
S = lambda a, d, z: (a, d, z); E_ = lambda a, d, z: (X1 - d, a, z)      # d: metres in from the wall face. S faces the street, E_ the side street
def pb(o, m, pl, a0, a1, d0, d1, z0, z1, skip=''):
    if pl is S: box(o, m, a0, a1, d0, d1, z0, z1, 'n' + skip)
    else: box(o, m, X1 - d1, X1 - d0, a0, a1, z0, z1, 'w' + skip)
FRONT = [(.95 + 4.2 * b, 4.65 + 4.2 * b) for b in range(3)]; SIDE = [(1.1 + 2.825 * b, 3.1 + 2.825 * b) for b in range(8)]
def wall(o, pl, a0, a1, z0, z1, opens, w0, w1):
    e = [a0] + [v for op in opens for v in op] + [a1]; q = lambda x0, x1, y0, y1, m='brick': quad(o, m, [pl(x0, 0, y0), pl(x1, 0, y0), pl(x1, 0, y1), pl(x0, 0, y1)])
    q(a0, a1, z0, w0, 'stone'); q(a0, a1, w1, z1, 'stone')
    for i in range(0, len(e), 2): q(e[i], e[i + 1], w0, w1)
    for a, b in opens:
        D = .3; quad(o, 'brick', [pl(a, 0, w0), pl(a, D, w0), pl(a, D, w1), pl(a, 0, w1)]); quad(o, 'brick', [pl(b, D, w0), pl(b, 0, w0), pl(b, 0, w1), pl(b, D, w1)]); quad(o, 'stone', [pl(a, D, w1), pl(b, D, w1), pl(b, 0, w1), pl(a, 0, w1)])
def window(o, g, pl, a, b, z0, z1, tall):
    I = 'paint:iron'; d0, d1 = .15, .23; w = .075; tr = z0 + (z1 - z0) * .8
    pb(o, I, pl, a, a + w, d0, d1, z0, z1, 'b'); pb(o, I, pl, b - w, b, d0, d1, z0, z1, 'b'); pb(o, I, pl, a, b, d0, d1, z1 - w, z1, 't'); pb(o, I, pl, a, b, d0 - .02, d1, z0, z0 + w); pb(o, I, pl, a, b, d0 - .02, d1, tr - .032, tr + .032)
    big = b - a > 3; muls = [a + (b - a) * .19, b - (b - a) * .19] if big else [(a + b) / 2]
    for m in muls: pb(o, I, pl, m - .032, m + .032, d0 - .015, d1, z0, z1)
    k = 1 if big else 4
    for i in range(1, k): x = a + (b - a) * i / k; pb(o, I, pl, x - .014, x + .014, d0 + .02, d1 - .02, tr, z1, 'tb')
    e = [a] + muls + [b]
    for i in range(len(e) - 1): quad(g, 'glass', [pl(e[i], .19, z0), pl(e[i + 1], .19, z0), pl(e[i + 1], .19, z1), pl(e[i], .19, z1)])
    pb(o, 'stone', pl, a - .14, b + .14, -.15, .15, z0 - .17, z0); pb(o, 'stone', pl, a - .16, b + .16, -.05, .0, z1, z1 + .27)
    m = (a + b) / 2; extrude(o, 'stone', [(m - .13, z1 - .03), (m + .13, z1 - .03), (m + .2, z1 + .33), (m - .2, z1 + .33)], pl, -.11, 0)
def quoins(o, z0, z1):
    n = round((z1 - z0) / .45); h = (z1 - z0) / n
    for i in range(n):
        k, a, b = .16 * (i % 2), z0 + i * h, z0 + (i + 1) * h - .022
        box(o, 'stone', 13.3 + k, 14.2, -.2, .7 - k, a, b, 'nw'); box(o, 'stone', 0, .7 - k, -.2, .4, a, b, 'n'); box(o, 'stone', 13.6, 14.2, 23.3 + k, 24.02, a, b, 'w')
def storey(o, g, F, w0, w1, tall):
    wall(o, S, 0, X1, *F, FRONT, w0, w1); wall(o, E_, 0, Y1, *F, SIDE, w0, w1); quad(o, 'brick', [(X1, Y1, F[0]), (0, Y1, F[0]), (0, Y1, F[1]), (X1, Y1, F[1])]); quad(o, 'brick', [(0, Y1, F[0]), (0, 10, F[0]), (0, 10, F[1]), (0, Y1, F[1])])
    for a, b in FRONT: window(o, g, S, a, b, w0, w1, tall)
    for a, b in SIDE: window(o, g, E_, a, b, w0, w1, tall)
    for x in (4.9, 9.1): pb(o, 'brick', S, x - .24, x + .24, -.09, 0, F[0] + .15, F[1] - .15, 'bt')
    for i in range(7): y = 3.5125 + 2.825 * i; pb(o, 'brick', E_, y - .24, y + .24, -.09, 0, F[0] + .15, F[1] - .15, 'bt')
    quoins(o, F[0] + .15, F[1] - (.15 if o is f7 else 0)); pb(o, 'stone', S, 0, 14.15, -.15, 0, F[0] - .15, F[0] + .15); pb(o, 'stone', E_, 0, Y1, -.15, 0, F[0] - .15, F[0] + .15, 's')
    pb(o, 'stone', S, 0, 14.22, -.22, 0, F[0] + .06, F[0] + .15); pb(o, 'stone', E_, 0, Y1, -.22, 0, F[0] + .06, F[0] + .15, 's')
storey(top, g8, F8, F8[0] + .6, F8[1] - .55, True); storey(f7, g7, F7, F7[0] + .5, F7[1] - .42, False)
def annex(o, z0, z1):      # the plain stair tower on the west side
    for q in ([(-4, -.4), (0, -.4)], [(-4, 10), (-4, -.4)], [(0, 10), (-4, 10)], [(0, -.4), (0, 0)]): (a, b), (c, d) = q; quad(o, 'brick', [(a, b, z0), (c, d, z0), (c, d, z1), (a, b, z1)])
    for x in (-3.86, -.5): box(o, 'brick', x, x + .36, -.48, -.4, z0, z1, 'nbt')
annex(f7, *F7); annex(top, F8[0], RT + 1)
def escape(o, z, up):      # one landing of the fire escape on the lift tower, and the stair up to the next
    I = 'paint:iron'; x0, x1, y0, y1 = -5.4, -4.0, -.2, 5.4; box(o, I, x0, x1, y0, y1, z, z + .06)
    for a, b in (((x0, y0), (x0, y1)), ((x0, y0), (x1, y0)), ((x0, y1), (x1, y1))):
        for h in (.55, 1.05): beam(o, I, (*a, z + h), (*b, z + h), .035)
        n = max(2, round(math.dist(a, b) / .45))
        for i in range(n + 1): t = i / n; q = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); beam(o, I, (*q, z + .06), (*q, z + 1.05), .022)
    for y in (y0 + .3, y1 - .3): beam(o, I, (x1, y, z - .75), (x0 + .1, y, z - .02), .05)
    if up:
        for x in (x0 + .12, x0 + .78): beam(o, I, (x, y0 + .9, z + .06), (x, y1 - .9, z + up), .05, .14)
        for i in range(1, 12): t = i / 12; y = y0 + .9 + (y1 - y0 - 1.8) * t; box(o, I, x0 + .12, x0 + .78, y - .1, y + .1, z + up * t, z + up * t + .025)
escape(top, F8[0] + .1, 0); escape(f7, F7[0] + .1, FH); escape(base, F2[0] + .1, F2[1] - F2[0])
quad(top, 'brick', [(0, 0, RT), (0, 10, RT), (0, 10, (35.65 + UPR)), (0, 0, (35.65 + UPR))]); quad(top, 'gravel', [(-4, -.4, (35.6 + UPR)), (0, -.4, (35.6 + UPR)), (0, 10, (35.6 + UPR)), (-4, 10, (35.6 + UPR))])
for a in ((-4.12, .1, -.54, -.12), (-4.12, .1, 9.75, 10.1), (-4.12, -3.75, -.12, 9.75), (-.25, .1, -.12, 9.75)): box(top, 'stone', *a, (35.58 + UPR), (35.78 + UPR))
# brick corbels under the cornice
for i in range(31): x = .84 + i * .413; pb(top, 'brick', S, x, x + .21, -.1, 0, (33.17 + UPR), (33.45 + UPR), 't')
for i in range(55): y = .84 + i * .413; pb(top, 'brick', E_, y, y + .21, -.1, 0, (33.17 + UPR), (33.45 + UPR), 't')
# the cornice: one profile swept along the front and the side
PRO = [(0, (33.45 + UPR)), (.14, (33.45 + UPR)), (.14, (33.58 + UPR)), (.24, (33.68 + UPR)), (.24, (33.98 + UPR)), (.44, (34.04 + UPR)), (.70, (34.07 + UPR)), (.70, (34.24 + UPR)), (.76, (34.30 + UPR)), (.85, (34.46 + UPR)), (.85, RT), (-1.05, RT)]; K = .765
for (d0, z0), (d1, z1) in zip(PRO, PRO[1:]):
    quad(top, 'stone', [(-.35, -d0, z0), (14 + d0 * K, -d0, z0), (14 + d1 * K, -d1, z1), (-.35, -d1, z1)]); quad(top, 'stone', [(14 + d0 * K, -d0, z0), (14 + d0 * K, Y1, z0), (14 + d1 * K, Y1, z1), (14 + d1 * K, -d1, z1)])
quad(top, 'stone', [(-.35, -d, z) for d, z in PRO]); quad(top, 'stone', [(14 + d * K, Y1, z) for d, z in PRO])
for i in range(43): x = .06 + i * .335; box(top, 'stone', x, x + .17, -.40, -.2, (33.72 + UPR), (33.98 + UPR), 'nt')
for i in range(72): y = .05 + i * .333; box(top, 'stone', 14.15, 14.33, y, y + .17, (33.72 + UPR), (33.98 + UPR), 'wt')
BR = [(0, (33.05 + UPR)), (.10, (33.0 + UPR)), (.2, (33.12 + UPR)), (.22, (33.42 + UPR)), (.34, (33.62 + UPR)), (.60, (33.80 + UPR)), (.62, (34.06 + UPR)), (0, (34.06 + UPR))]
def bracket(pl, a, k):
    for s in (-1, 1): q = [pl(a + s * .13, -d * k, z) for d, z in BR]; n = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[3]) - Vector(q[0])); quad(top, 'stone', q if n.dot(Vector(pl(s, 0, 0)) - Vector(pl(0, 0, 0))) > 0 else q[::-1])
    for (d0, z0), (d1, z1) in zip(BR[1:], BR[2:-1]): quad(top, 'stone', [pl(a - .13, -d0 * k, z0), pl(a + .13, -d0 * k, z0), pl(a + .13, -d1 * k, z1), pl(a - .13, -d1 * k, z1)])
for x in (.35, 2.8, 4.9, 7, 9.1, 11.2, 13.65): bracket(S, x, 1)
for i in range(9): bracket(E_, .35 if i == 0 else 23.6 if i == 8 else .6875 + 2.825 * i, .8)
# neon tucked under the cornice, washing the brick

# ---------- the roof ----------
quad(top, 'gravel', [(0, 1.05, RT), (13.2, 1.05, RT), (13.2, Y1, RT), (0, Y1, RT)])
box(top, 'brick', 0, 14.2, 23.7, 24, RT, RT + .55, 'tb'); box(top, 'stone', -.05, 14.3, 23.62, 24.1, RT + .55, RT + .68); box(top, 'brick', 0, .3, 10.1, 23.7, RT, RT + .55, 'tb'); box(top, 'stone', -.08, .38, 10.1, 23.62, RT + .55, RT + .68)
y = 1.86
while y < 8.9:       # deck boards
    x = .55
    while x < 12.2:
        L = min(12.2 - x, R.choice([2.4, 3, 3.6])); L = 12.2 - x if 12.2 - x - L < .8 else L; box(top, 'wood', x, x + L - .008, y, y + .142, RT + .02, RT + .11 + R.random() * .004, 'b'); x += L
    y += .152
def planter(x0, x1, y0, y1, along):
    h = .5; n = max(1, round((x1 - x0 if along == 'x' else y1 - y0) / 2.6)); L = ((x1 - x0) if along == 'x' else (y1 - y0)) / n
    for i in range(n):
        for k in range(3):
            z0, z1 = RT + .02 + k * .16, RT + .17 + k * .16
            if along == 'x': a = x0 + i * L; box(top, 'wood', a, a + L - .01, y0, y0 + .05, z0, z1, 'nb'); box(top, 'wood', a, a + L - .01, y1 - .05, y1, z0, z1, 'sb')
            else: a = y0 + i * L; box(top, 'wood', x0, x0 + .05, a, a + L - .01, z0, z1, 'eb'); box(top, 'wood', x1 - .05, x1, a, a + L - .01, z0, z1, 'wb')
        if along == 'x': box(top, 'paint:iron', x0 + i * L - .03, x0 + i * L + .03, y0 - .02, y1 + .02, RT, RT + h + .02, 'b')
        else: box(top, 'paint:iron', x0 - .02, x1 + .02, y0 + i * L - .03, y0 + i * L + .03, RT, RT + h + .02, 'b')
    for k in range(3):      # the short ends
        z0, z1 = RT + .02 + k * .16, RT + .17 + k * .16
        if along == 'x': box(top, 'wood', x1 - .05, x1, y0, y1, z0, z1, 'wb'); box(top, 'wood', x0, x0 + .05, y0, y1, z0, z1, 'eb')
        else: box(top, 'wood', x0, x1, y0, y0 + .05, z0, z1, 'nb'); box(top, 'wood', x0, x1, y1 - .05, y1, z0, z1, 'sb')
    for a in ((x0, x1, y0 - .03, y0 + .09), (x0, x1, y1 - .09, y1 + .03), (x0 - .03, x0 + .09, y0, y1), (x1 - .09, x1 + .03, y0, y1)): box(top, 'wood', *a, RT + h, RT + h + .045)
    quad(top, 'paint:soil', [(x0 + .05, y0 + .05, RT + .42), (x1 - .05, y0 + .05, RT + .42), (x1 - .05, y1 - .05, RT + .42), (x0 + .05, y1 - .05, RT + .42)])
planter(.6, 13.7, .3, 1.7, 'x'); planter(12.3, 13.7, 1.72, 23, 'y')
# water tank
I = 'paint:iron'; TX, TY = 5.3, 10.3; LEG = [(4, 9), (6.6, 9), (6.6, 11.6), (4, 11.6)]
for x, y in LEG: box(top, I, x - .12, x + .12, y - .12, y + .12, RT, RT + 3.2, 'b'); box(top, 'paint:galv', x - .25, x + .25, y - .25, y + .25, RT, RT + .05, 'b')
for i in range(4):
    a, b = LEG[i], LEG[(i + 1) % 4]; beam(top, I, (*a, RT + .5), (*b, RT + 2.9), .045); beam(top, I, (*a, RT + 2.9), (*b, RT + .5), .045); beam(top, I, (*a, RT + 3.05), (*b, RT + 3.05), .14); beam(top, I, (*a, RT + .45), (*b, RT + .45), .07)
for k in range(7): x = TX - 1.8 + k * .6; box(top, 'wood', x - .06, x + .06, TY - 1.95, TY + 1.95, RT + 3.12, RT + 3.26)
cyl(top, 'wood', TX, TY, RT + 3.24, RT + 6.6, 1.88, 1.9, 40, False, False); cyl(top, 'wood', TX, TY, RT + 3.2, RT + 3.28, 1.96, 1.96, 24)
for z in (3.45, 3.8, 4.2, 4.65, 5.15, 5.7, 6.3):
    cyl(top, 'paint:galv', TX, TY, RT + z, RT + z + .045, 1.915, 1.915, 32, False); 
cyl(top, 'wood', TX, TY, RT + 6.58, RT + 7.96, 2.12, .1, 26, True, False); cyl(top, 'paint:galv', TX, TY, RT + 7.9, RT + 8.12, .16, .05, 10); cyl(top, 'paint:galv', TX, TY, RT, RT + 3.2, .11, .11, 10, False)
for s in (-.2, .2): beam(top, I, (TX + 1.98, TY + s, RT), (TX + 1.98, TY + s, RT + 6.8), .035)
for i in range(22): beam(top, I, (TX + 1.98, TY - .2, RT + .3 + i * .3), (TX + 1.98, TY + .2, RT + .3 + i * .3), .025)
# skylight over the penthouse
box(top, I, 8.6, 11.2, 13, 18, RT, RT + .42, 'b'); ZR = RT + .44
for i in range(6):
    y0, y1 = 13.06 + i * .82, 13.06 + i * .82 + .76
    quad(neon, 'neon:dim', [(8.66, y1, ZR), (8.66, y0, ZR), (9.9, y0, ZR + .6), (9.9, y1, ZR + .6)]); quad(neon, 'neon:dim', [(11.14, y0, ZR), (11.14, y1, ZR), (9.9, y1, ZR + .6), (9.9, y0, ZR + .6)])
for i in range(7): y = 13.03 + i * .82; beam(top, I, (8.62, y, ZR), (9.9, y, ZR + .62), .05); beam(top, I, (11.18, y, ZR), (9.9, y, ZR + .62), .05)
beam(top, I, (9.9, 13, ZR + .63), (9.9, 18, ZR + .63), .08)
for y in (13.03, 17.95): quad(top, I, [(8.6, y, ZR), (11.2, y, ZR), (9.9, y, ZR + .62)])
# plant and pipes
for x, y in ((2.2, 14), (2.2, 17), (5.4, 19.5)):
    box(top, 'paint:galv', x - .8, x + .8, y - .65, y + .65, RT + .25, RT + 1.35); cyl(top, 'paint:black', x, y, RT + 1.35, RT + 1.42, .5, .5, 16)
    for a in (-.6, .6): box(top, I, x - .8, x + .8, y + a - .06, y + a + .06, RT, RT + .25, 'b')
    for k in range(6): box(top, 'paint:iron', x - .7, x + .7, y - .67, y - .65, RT + .4 + k * .14, RT + .45 + k * .14, 'n')
beam(top, 'paint:galv', (3, 14, RT + .5), (7.5, 14, RT + .5), .16); beam(top, 'paint:galv', (7.5, 14, RT + .5), (7.5, 21.5, RT + .5), .16)
for x, y, h in ((7.8, 20.5, 1.1), (10.6, 20.4, .8), (4.2, 22.3, 1.3), (-2.6, 7.2, 2.0)): zb = (35.6 + UPR) if x < 0 else RT; cyl(top, 'paint:galv', x, y, zb, zb + h, .11, .11, 10); cyl(top, 'paint:galv', x, y, zb + h + .06, zb + h + .22, .24, .02, 10)
box(top, 'brick', -3.3, -2.1, 2.2, 3.2, (35.6 + UPR), (37.0 + UPR), 'bt'); box(top, 'stone', -3.4, -2.0, 2.1, 3.3, (37.0 + UPR), (37.16 + UPR)); [cyl(top, 'paint:terra', x, 2.7, (37.16 + UPR), (37.6 + UPR), .16, .12, 10, True) for x in (-3.0, -2.4)]
beam(top, I, (-1.2, 8.4, (35.6 + UPR)), (-1.2, 8.4, (39.4 + UPR)), .045)
for z, l in (((39.3 + UPR), .5), ((39.0 + UPR), .75), ((38.65 + UPR), 1.0)): beam(top, I, (-1.2 - l, 8.4, z), (-1.2 + l, 8.4, z), .025)
# a place to sit
def sofa(x0, x1, y0, y1, back):
    box(top, 'wood', x0, x1, y0, y1, RT + .2, RT + .34); [box(top, 'wood', x, x + .08, y, y + .08, RT + .11, RT + .2, 'tb') for x in (x0 + .05, x1 - .13) for y in (y0 + .05, y1 - .13)]; n = max(1, round(max(x1 - x0, y1 - y0) / .8))
    for i in range(n):
        if x1 - x0 > y1 - y0: a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; box(top, 'paint:cloth', a + .02, b - .02, y0 + .03, y1 - .03, RT + .34, RT + .5, 'b'); box(top, 'paint:cloth', a + .02, b - .02, y1 - .22, y1 - .03, RT + .5, RT + .9, 'b')
        else: a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n; box(top, 'paint:cloth', x0 + .03, x1 - .03, a + .02, b - .02, RT + .34, RT + .5, 'b'); box(top, 'paint:cloth', x0 + .03, x0 + .22, a + .02, b - .02, RT + .5, RT + .9, 'b')
sofa(8.0, 10.6, 7.7, 8.6, 'n'); sofa(7.0, 7.85, 5.4, 7.5, 'w'); box(top, 'wood', 8.6, 9.9, 6.1, 6.8, RT + .36, RT + .43); [box(top, I, x, x + .05, y, y + .05, RT + .11, RT + .36, 'tb') for x in (8.65, 9.8) for y in (6.15, 6.7)]
for x, y in ((9.0, 6.4), (9.45, 6.55), (11.6, 8.3), (.95, 4.6)): cyl(neon, 'neon:warm', x, y, RT + (.44 if y < 7 and x > 5 else .12), RT + (.6 if y < 7 and x > 5 else .4), .045 if x > 5 and y < 7 else .09, .045 if x > 5 and y < 7 else .09, 8)
# string lights
GLOW = []
def strand(a, b, sag):
    a, b = Vector(a), Vector(b); L = (b - a).length; f = lambda t: a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))); tube(top, 'paint:black', [f(i / 9) for i in range(10)], .009, 3); n = int(L / .62)
    for i in range(n):
        p = f((i + .5) / n) - Vector((0, 0, .09)); GLOW.append([round(v, 3) for v in p] + [.42, 0]); base = len(neon.v); r = .04
        neon.v += [tuple(p + Vector(d) * r) for d in ((1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1.2), (0, 0, -1.4))]
        for q in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)): neon.face(None, flatuv('neon', 'warm', 3), 'neon', True, [base + k for k in q])
for x, y in ((.8, 8.7), (12.0, 8.7), (.8, 2.1)): beam(top, I, (x, y, RT), (x, y, RT + 3.0), .06)
H = RT + 2.95; strand((.8, 8.7, H), (6.6, 9, RT + 3.0), .35); strand((6.6, 9, RT + 3.0), (12, 8.7, H), .4); strand((.8, 8.7, H), (5.9, 3.8, H - .2), .5); strand((12, 8.7, H), (6.2, 3.8, H - .2), .6); strand((12, 8.7, H), (11.95, 3.8, H - .2), .4); strand((.8, 2.1, H), (.8, 8.7, H), .5); strand((.8, 2.1, H), (5.9, 3.7, H - .2), .4)

# ---------- the sign: a red light box that grows by the golden ratio ----------
# DEMON swells by phi on its way to the corner, DIGITAL narrows by phi on its way down, and the whole sign stands phi times as tall as it is wide.
# The letters scale with the box, so both arms read as one perspective. The corner square wears two horns, each a golden spiral.
SGY = 6.4; SREG = json.load(open(os.path.join(TEX, 'sign.json'))); BK = 'paint:black'; Q = 2.6; CX, CZ = 15.0, RT + 3.7; LNP = math.log(PHI)
UH = 3.72; LH = Q * UH * (1 - 1 / PHI) / LNP; LV = PHI * (LH + Q) - Q; UV = LV * LNP / (Q * (1 - 1 / PHI))
grow = lambda u, U: (Q * U / LNP * (1 - PHI ** (-u / U)), Q * PHI ** (-u / U))      # distance from the corner, and the box's size there
def arm(key, U, L, place, n=14):
    """place(d, a): d = distance from the corner, a = across the box. The texture runs along the arm at the scale of the box"""
    st_ = [(k / n, *grow(U * k / n, U)) for k in range(n + 1)]
    for y, back in ((SGY - .16, False), (SGY + .16, True)):
        u0, v0, u1, v1 = SREG[key + ('b' if back else '')]
        for (t0, d0, w0), (t1, d1, w1) in zip(st_, st_[1:]):
            P_ = [place(d0, 0), place(d1, 0), place(d1, w1), place(d0, w0)]; pts = [(x, y, z) for x, z in P_]
            if key == 'v': uv = [(u0, v1 + (v0 - v1) * t0), (u0, v1 + (v0 - v1) * t1), (u1, v1 + (v0 - v1) * t1), (u1, v1 + (v0 - v1) * t0)]
            else: uv = [(u1 + (u0 - u1) * t0, v0), (u1 + (u0 - u1) * t1, v0), (u1 + (u0 - u1) * t1, v1), (u1 + (u0 - u1) * t0, v1)]
            if back: uv = [(u0 + u1 - a, b) for a, b in uv]
            n_ = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0])).y; f = (n_ < 0) != back
            sign.face(pts if f else pts[::-1], uv if f else uv[::-1], 'sign')
    inn, out = [place(d, 0) for _, d, _w in st_], [place(d, w) for _, d, w in st_]
    for line in (inn, out, [inn[-1], out[-1]]):
        for a, b in zip(line, line[1:]): beam(top, BK, (a[0], SGY, a[1]), (b[0], SGY, b[1]), .26, .42)
    return inn[-1], out[-1]
def face4(key, x0, x1, z0, z1):
    for y, back in ((SGY - .18, False), (SGY + .18, True)):
        u0, v0, u1, v1 = SREG[key + ('b' if back else '')]; pts = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]; uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]; uv = [(u0 + u1 - a, b) for a, b in uv] if back else uv
        sign.face(pts[::-1] if back else pts, uv[::-1] if back else uv, 'sign')
    for a, b in (((x0, z0), (x1, z0)), ((x1, z0), (x1, z1)), ((x1, z1), (x0, z1)), ((x0, z1), (x0, z0))): beam(top, BK, (a[0], SGY, a[1]), (b[0], SGY, b[1]), .3, .48)
face4('q', CX, CX + Q, CZ, CZ + Q)
arm('h', UH, LH, lambda d, a: (CX - d, CZ + a)); e0, e1 = arm('v', UV, LV, lambda d, a: (CX + a, CZ - d))
log('sign', round(LH + Q, 2), 'by', round(LV + Q, 2), 'ratio', round((LV + Q) / (LH + Q), 4))
# DIGITAL breaks into pixels below the last letter, each one phi smaller than the last
PIX = []; px_, z_ = Q / PHI ** 3, e0[1] - .35; PR = random.Random(5)
for i in range(9):
    s_ = px_ * PHI ** (-i * .42); z_ -= s_ * 1.35; x_ = CX + s_ / 2 + PR.random() * max(.05, 1.35 - i * .1 - s_)
    box(neon, 'neon:sign', x_ - s_ / 2, x_ + s_ / 2, SGY - .1, SGY + .1, z_ - s_ / 2, z_ + s_ / 2)
# the horns: r = r0 * phi ^ (turn / 90 degrees)
def horn(cx, cz, flip, r1=1.28):
    pts = []; n = 26
    for k in range(n + 1): a = 1.5 * math.pi * k / n; r = r1 * PHI ** (-a / (math.pi / 2)); th = math.pi + .25 - a if not flip else a - .25; pts.append((cx + math.cos(th) * r, SGY, cz + math.sin(th) * r))
    for k in range(n): t = .30 * (1 - k / n) + .07; beam(top, BK, pts[k], pts[k + 1], t, t + .06)
    for y_ in (SGY - .24, SGY + .24): tube(neon, 'neon:sign', [(x, y_, z) for x, _, z in pts], .045, 5)
for f_ in (False, True): horn(CX + Q / 2 + (-.28 if not f_ else .28) * 0 + (.62 if f_ else -.62), CZ + Q + .62, f_, .95)
for x in (CX - LH + .5, CX - LH * .55, CX - 1.6):      # the roof structure the sign rides on
    for y in (SGY - .9, SGY + .9): beam(top, I, (x, y, RT), (x, y, CZ), .12); beam(top, I, (x, y, RT + .1), (x, SGY, CZ - .1), .06)
x0_, x1_, x2_ = CX - LH + .5, CX - LH * .55, CX - 1.6
for y in (SGY - .9, SGY + .9): beam(top, I, (x0_, y, CZ - .06), (x2_, y, CZ - .06), .12); beam(top, I, (x0_, y, RT + .1), (x1_, y, CZ - .1), .05); beam(top, I, (x2_, y, RT + .1), (x1_, y, CZ - .1), .05)
for z in (RT - 3.0, RT - 8.4): beam(top, BK, (14.0, SGY, z), (15.0, SGY, z), .14, .14)

# ---------- evergreens in the planters, at the spots the ride uses ----------
leaf = Part('leaf'); LN = []
def card(p, up, out, w, h):
    up = up.normalized(); s = up.cross(out).normalized(); q = R.randrange(4); u0, v0 = (q % 2) * .5, .5 - (q // 2) * .5; fl = R.random() < .5
    c = [p - s * w / 2, p + s * w / 2, p + s * w / 2 + up * h, p - s * w / 2 + up * h]; e = .008; U = [(u0 + e, v0 + .015), (u0 + .5 - e, v0 + .015), (u0 + .5 - e, v0 + .5 - e), (u0 + e, v0 + .5 - e)]
    if fl: U = [U[1], U[0], U[3], U[2]]
    leaf.face(c, U, 'leaf', True)
def evergreen(x, y, topz, r):
    z0 = RT + .42; H = topz - z0; cyl(top, 'wood', x, y, z0, z0 + H * .7, .05, .02, 6, False)
    for i in range(130):
        t = (i / 130) ** .8 * .93; a = i * 2.39996 + R.random() * .5; rr = r * (1 - t) ** .85 * (.45 + .4 * R.random()) + .02; o = Vector((math.cos(a), math.sin(a), 0)); p = Vector((x, y, z0 + t * H - .05)) + o * rr; sz = (.42 + .3 * (1 - t)) * (.85 + .3 * R.random()); n0 = len(leaf.f)
        card(p, o * (.75 - .5 * t) + Vector((0, 0, .75 + t * .5)) + Vector((R.gauss(0, .15), R.gauss(0, .15), 0)), o.lerp(Vector((R.gauss(0, 1), R.gauss(0, 1), 0)), .3), sz * .9, sz); LN.append((o + Vector((0, 0, .45))).normalized())
k = 0
for x in (1.2, 2.9, 4.6, 6.3, 8, 9.7, 11.4, 13): evergreen(x, 1, RT + 2.5 + (k % 3) * .55, .8); k += 1
for y in (3.2, 5.0, 7.9, 9.8, 12, 14.2, 16.4, 18.6, 20.8, 22.6): evergreen(13, y, RT + 2.6 + (k % 3) * .6, .8); k += 1
def low(x, y):
    for i in range(3): a = R.random() * 6.28; o = Vector((math.cos(a), math.sin(a), 0)); s = .28 + R.random() * .22; card(Vector((x + o.x * .1, y + o.y * .1, RT + .38)), o * .5 + Vector((0, 0, 1)), o, s, s); LN.append((o * .5 + Vector((0, 0, 1))).normalized())
for i in range(46): low(.85 + i * .275, R.choice((.55, 1.42)) + R.gauss(0, .05))
for i in range(66): low(R.choice((12.55, 13.45)) + R.gauss(0, .05), 1.95 + i * .315)

# ---------- the two street floors: the cast iron Gallery over the bodega ----------
CI, ST, AW = 'paint:castiron', 'paint:store', 'paint:awning'; SG_REG = json.load(open(os.path.join(TEX, 'signs.json')))
def qf(o, m, pts, toward):
    n = (Vector(pts[1]) - Vector(pts[0])).cross(Vector(pts[2]) - Vector(pts[0])); quad(o, m, pts if n.dot(Vector(toward)) > 0 else pts[::-1])
def word(key, bl, br, tr, tl): u0, v0, u1, v1 = SG_REG[key]; decal.face([bl, br, tr, tl], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], 'signs')
def arch(o, g, pl, a, b, z0, z1, n=10):
    r = (b - a) / 2; zc = z1 - r; m = (a + b) / 2; arc = [(m - r * math.cos(math.pi * i / n), zc + r * math.sin(math.pi * i / n)) for i in range(n + 1)]; c = Vector(pl(m, .15, zc)); out = Vector(pl(0, -1, 0)) - Vector(pl(0, 0, 0))
    for (p, q), (s_, t) in zip(arc, arc[1:]):
        quad(o, CI, [pl(p, 0, q), pl(s_, 0, t), pl(s_, 0, z1 + .25), pl(p, 0, z1 + .25)]); mid = Vector(pl((p + s_) / 2, .15, (q + t) / 2)); qf(o, CI, [pl(p, 0, q), pl(s_, 0, t), pl(s_, .3, t), pl(p, .3, q)], c - mid)
        qf(o, 'paint:iron', [pl(p, .15, q), pl(s_, .15, t), pl(m + (s_ - m) * .92, .15, zc + (t - zc) * .92), pl(m + (p - m) * .92, .15, zc + (q - zc) * .92)], out)
    qf(o, CI, [pl(a, 0, z0), pl(a, .3, z0), pl(a, .3, zc), pl(a, 0, zc)], c - Vector(pl(a, .15, zc))); qf(o, CI, [pl(b, 0, z0), pl(b, .3, z0), pl(b, .3, zc), pl(b, 0, zc)], c - Vector(pl(b, .15, zc)))
    quad(g, 'glass', [pl(a, .19, z0), pl(b, .19, z0)] + [pl(p, .19, q) for p, q in arc[::-1]])
    pb(o, 'paint:iron', pl, m - .035, m + .035, .15, .23, z0, z1 - .03); pb(o, 'paint:iron', pl, a, b, .15, .23, zc - .035, zc + .035); pb(o, 'paint:iron', pl, a, a + .06, .15, .23, z0, zc); pb(o, 'paint:iron', pl, b - .06, b, .15, .23, z0, zc); pb(o, CI, pl, a - .08, b + .08, -.1, .3, z0 - .14, z0)
def ironfront(o, g, pl, L, opens, piers, z0=F2[0] + .6, z1=F2[1] - .72):
    q = lambda x0, x1, y0, y1: quad(o, CI, [pl(x0, 0, y0), pl(x1, 0, y0), pl(x1, 0, y1), pl(x0, 0, y1)])
    e = [0] + [v for op in opens for v in op] + [L]; q(0, L, F2[0], z0); q(0, L, z1 + .25, F2[1])
    for i in range(0, len(e), 2): q(e[i], e[i + 1], z0, z1 + .25)
    for a, b in opens: arch(o, g, pl, a, b, z0, z1)
    for x in piers: pb(o, CI, pl, x - .12, x + .12, -.13, 0, z0 - .1, z1 + .05, 'b'); pb(o, CI, pl, x - .19, x + .19, -.2, 0, z1 + .05, z1 + .3); pb(o, CI, pl, x - .19, x + .19, -.2, 0, z0 - .4, z0 - .1)
    pb(o, CI, pl, 0, L, -.22, 0, F2[1] - .5, F2[1] - .12); pb(o, CI, pl, 0, L, -.3, 0, F2[1] - .12, F2[1]); pb(o, CI, pl, 0, L, -.2, 0, F2[0] - .12, F2[0] + .22)
FRONT2 = [(x0 + s_, x0 + s_ + 1.6) for x0 in (.7, 4.9, 9.1) for s_ in (.35, 2.25)]; SIDE2 = [(1.1 + 2.825 * b, 3.1 + 2.825 * b) for b in range(8)]
ironfront(base, g2, S, X1, FRONT2, [.5, 2.8, 4.9, 7.0, 9.1, 11.2, 13.5]); ironfront(base, g2, E_, Y1, SIDE2, [.6] + [.6875 + 2.825 * i for i in range(1, 8)] + [23.5])
quad(base, 'brick', [(X1, Y1, 0), (0, Y1, 0), (0, Y1, F2[1]), (X1, Y1, F2[1])]); quad(base, 'brick', [(0, Y1, 0), (0, 10, 0), (0, 10, F2[1]), (0, Y1, F2[1])]); annex(base, 0, F2[1])
# the bodega: a dark shopfront set back under the awning, the corner cut for its door
LIFT = [(p_, len(p_.v)) for p_ in (base, neon, decal, g1)]; UPS = F1[1] - 5.15
P1 = lambda a, d, z: (a, .6 + d, z); DG = lambda a, d, z: (12.6 + (a - d) * .7071, .6 + (a + d) * .7071, z)
def shop(o, g, pl, a0, a1, opens, z0=.15, z1=5.15, w0=.6, w1=3.75):
    q = lambda x0, x1, y0, y1: y1 > y0 and quad(o, ST, [pl(x0, 0, y0), pl(x1, 0, y0), pl(x1, 0, y1), pl(x0, 0, y1)]); e = [a0] + [v for op in opens for v in op] + [a1]; q(a0, a1, z0, w0); q(a0, a1, w1, z1)
    for i in range(0, len(e), 2): q(e[i], e[i + 1], w0, w1)
    for a, b in opens:
        quad(g, 'glass', [pl(a, .05, w0), pl(b, .05, w0), pl(b, .05, w1), pl(a, .05, w1)]); m = (a + b) / 2
        for x0, x1, y0, y1 in ((m - .03, m + .03, w0, w1), (a, b, min(3.0, w1 - .5), min(3.06, w1 - .44)), (a, a + .05, w0, w1), (b - .05, b, w0, w1)): quad(o, 'paint:iron', [pl(x0, -.02, y0), pl(x1, -.02, y0), pl(x1, -.02, y1), pl(x0, -.02, y1)])
shop(base, g1, P1, 2.6, 12.6, [(4.25, 6.35), (6.6, 8.7), (8.95, 11.05), (11.3, 12.4)]); shop(base, g1, E_, 2.0, Y1, [(2.6 + 3.05 * i, 5.1 + 3.05 * i) for i in range(7)]); shop(base, g1, DG, 0, 1.98, [(.34, 1.64)], w0=.15, w1=2.75)
box(base, ST, 2.6, 3.0, 0, .6, .15, 5.15, 'bt'); box(base, ST, 13.65, 14, -.15, .2, .15, 5.15, 'bt'); qf(base, ST, [(2.6, .6, .15), (2.6, 1.2, .15), (2.6, 1.2, 4.6), (2.6, .6, 4.6)], (-1, 0, 0)); qf(base, 'brick', [(0, 0, .15), (0, 1.2, .15), (0, 1.2, 4.6), (0, 0, 4.6)], (1, 0, 0))
for a, b, c, d in ((0, .45, .15, 4.6), (2.15, 2.6, .15, 4.6), (.45, 2.15, 2.9, 4.6)): quad(base, ST, [(a, 1.2, c), (b, 1.2, c), (b, 1.2, d), (a, 1.2, d)])
quad(base, ST, [(.45, 1.26, .15), (2.15, 1.26, .15), (2.15, 1.26, 2.9), (.45, 1.26, 2.9)])
for a in (.55, 1.35): quad(neon, 'neon:door', [(a, 1.22, .55), (a + .7, 1.22, .55), (a + .7, 1.22, 2.7), (a, 1.22, 2.7)])
qf(base, ST, [(0, 0, 4.6), (2.6, 0, 4.6), (2.6, 1.2, 4.6), (0, 1.2, 4.6)], (0, 0, -1)); quad(base, ST, [(0, 0, 4.6), (2.6, 0, 4.6), (2.6, 0, 5.15), (0, 0, 5.15)]); qf(base, ST, [(2.6, 0, 5.14), (14, 0, 5.14), (14, 2.0, 5.14), (12.6, .6, 5.14), (2.6, .6, 5.14)], (0, 0, -1))
qf(base, AW, [(-.05, -1.6, 4.28), (15.6, -1.6, 4.28), (15.6, 0, 4.98), (-.05, 0, 4.98)], (0, -1, 2)); qf(base, AW, [(-.05, -1.6, 3.72), (15.6, -1.6, 3.72), (15.6, -1.6, 4.28), (-.05, -1.6, 4.28)], (0, -1, 0)); qf(base, AW, [(-.05, -1.6, 3.72), (15.6, -1.6, 3.72), (15.6, 0, 4.9), (-.05, 0, 4.9)], (0, 0, -1))
qf(base, AW, [(15.6, 0, 4.28), (15.6, 23.5, 4.28), (14, 23.5, 4.98), (14, 0, 4.98)], (1, 0, 2)); qf(base, AW, [(15.6, -1.6, 3.72), (15.6, 23.5, 3.72), (15.6, 23.5, 4.28), (15.6, -1.6, 4.28)], (1, 0, 0)); qf(base, AW, [(15.6, 0, 3.72), (15.6, 23.5, 3.72), (14, 23.5, 4.9), (14, 0, 4.9)], (0, 0, -1))
qf(base, AW, [(-.05, -1.6, 3.72), (-.05, -1.6, 4.28), (-.05, 0, 4.98), (-.05, 0, 4.9)], (-1, 0, 0)); qf(base, AW, [(14, 23.5, 4.9), (15.6, 23.5, 3.72), (15.6, 23.5, 4.28), (14, 23.5, 4.98)], (0, 1, 0))
Y = -1.62; word('awning1', (.9, Y, 3.75), (4.9, Y, 3.75), (4.9, Y, 4.25), (.9, Y, 4.25)); word('awning2', (5.9, Y, 3.82), (11.66, Y, 3.82), (11.66, Y, 4.18), (5.9, Y, 4.18)); word('num', (12.6, Y, 3.82), (13.56, Y, 3.82), (13.56, Y, 4.18), (12.6, Y, 4.18))
word('gallery', (.55, 1.17, 3.1), (2.05, 1.17, 3.1), (2.05, 1.17, 3.475), (.55, 1.17, 3.475)); word('eat', (3.05, .57, .95), (4.15, .57, .95), (4.15, .57, 3.15), (3.05, .57, 3.15)); 
LATE = [('art', 9.65, 10.85, .12, F2[0] + 1.1, F2[0] + 3.5), ('tower', -3.2, -.8, -.5, 26.2, 29.8)]
for p_, n_ in LIFT: p_.v[n_:] = [(x, y, z + UPS * min(1, max(0, (z - .6) / 2.1))) for x, y, z in p_.v[n_:]]
for k_, a_, b_, y_, c_, d_ in LATE: word(k_, (a_, y_, c_), (b_, y_, c_), (b_, y_, d_), (a_, y_, d_))
# pavement, kerb, road, crossings, lamp posts, street trees
def flatq(o, m, x0, x1, y0, y1, z, t=3.0): o.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(x0 / t, y0 / t), (x1 / t, y0 / t), (x1 / t, y1 / t), (x0 / t, y1 / t)], m)
flatq(base, 'walk', -22, 17.5, -4, 1.25, .15); flatq(base, 'walk', 14, 17.5, 1.25, 38, .15); box(base, 'paint:curb', -22, 17.65, -4.15, -4, 0, .15, 'b'); box(base, 'paint:curb', 17.5, 17.65, -4, 38, 0, .15, 'b'); flatq(street, 'asphalt', -300, 300, -300, 45, 0, 6.0)
for i in range(13): y = -18.4 + i * 1.1; quad(base, 'paint:stripe', [(14.4, y, .012), (17.2, y, .012), (17.2, y + .5, .012), (14.4, y + .5, .012)])
for i in range(5): x = 18.0 + i * 1.1; quad(base, 'paint:stripe', [(x, -3.6, .012), (x + .5, -3.6, .012), (x + .5, -.8, .012), (x, -.8, .012)])
POSTS = [(-1.6, -3.4), (15.9, -3.4), (16.9, 13.5), (-12, -3.4)]
for x, y in POSTS: cyl(base, 'paint:iron', x, y, .15, 4.3, .07, .05, 8, False); cyl(base, 'paint:iron', x, y, .15, .9, .13, .08, 8, False); cyl(neon, 'neon:warm', x, y, 4.3, 4.7, .14, .2, 8); cyl(base, 'paint:iron', x, y, 4.7, 4.82, .24, .05, 8)
TWINKLE = []; TREES = [(-8.5, -2.4), (-14.8, -2.2), (24.6, -2.6), (24.8, 5.5), (16.4, 20)]
def streettree(x, y):
    H = 3.4 + R.random(); cyl(base, 'wood', x, y, .15, H + 1.5, .17, .07, 7, False); c = Vector((x, y, H + 2.6)); rx, rz = 2.5 + R.random() * .5, 2.3
    for i in range(240):
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = c + Vector((d.x * rx, d.y * rx, d.z * rz)) * R.random() ** .4; s_ = .7 + .5 * R.random(); o = Vector((d.x, d.y, 0)); o = o.normalized() if o.length > .1 else Vector((1, 0, 0))
        card(p - Vector((0, 0, s_ / 2)), Vector((R.gauss(0, .3), R.gauss(0, .3), 1)), o.lerp(Vector((R.gauss(0, 1), R.gauss(0, 1), 0)), .4) + Vector((.01, 0, 0)), s_, s_); LN.append((d + Vector((0, 0, .5))).normalized())
    for i in range(46): d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); p = c + Vector((d.x * rx, d.y * rx, d.z * rz)) * (.55 + .45 * R.random()); TWINKLE.append([round(v, 2) for v in p])
for t in TREES: streettree(*t)

# ---------- behind the glass: two warm floors, only as deep as you can see ----------
def flat(n, c, e=0): n in MAT or material(n, flat=c, emit=e, rough=1); return n
BULBS = []; POW = dict(pent=330, work=260, gallery=300, bodega=280)
def inside(o, F, kind):
    pent = kind == 'pent'
    z0, z1 = F[0] + .1, F[1] - .32; X = 13.7; flat('i_white', '#c9bba4'); flat('i_dark', '#2a2320'); flat('i_ceil', '#6b5a49'); flat('i_lamp', '#ffb468', 14 if pent else 11); flat('i_teal', '#2ef2c8', 7); flat('i_cyan', '#7dc8ff', 3.2); flat('i_sofa', '#7a2530'); flat('i_green', '#2f4a28'); flat('i_navy', '#1d2a44')
    def ib(m, *a, skip='b'): box(o, m, *a, skip)
    quad(o, 'wood', [(.3, .3, z0), (X, .3, z0), (X, 6.8, z0), (.3, 6.8, z0)]) if False else None
    for i in range(33):      # floorboards
        y = .3 + i * .72; x0 = .3 if y < 6.4 else 8; f = board_uv(6, .3); o.face([(x0, y, z0), (X, y, z0), (X, y + .72, z0), (x0, y + .72, z0)], [f(0, 0), f((X - x0) / 6, 0), f((X - x0) / 6, 1), f(0, 1)], 'wood')
    quad(o, 'i_ceil', [(.3, 6.8, z1), (X, 6.8, z1), (X, .3, z1), (.3, .3, z1)]); quad(o, 'i_ceil', [(8, 23.7, z1), (X, 23.7, z1), (X, 6.8, z1), (8, 6.8, z1)])
    w1, w2 = dict(pent=('i_white', 'brick'), work=('brick', 'i_navy'), gallery=('i_white', 'i_white'), bodega=('brick', 'i_dark'))[kind]
    quad(o, w1, [(.3, 6.8, z0), (8, 6.8, z0), (8, 6.8, z1), (.3, 6.8, z1)]); quad(o, w2, [(8, 6.8, z0), (8, 23.7, z0), (8, 23.7, z1), (8, 6.8, z1)]); quad(o, 'brick', [(.3, .3, z0), (.3, 6.8, z0), (.3, 6.8, z1), (.3, .3, z1)]); quad(o, 'brick', [(X, 23.7, z0), (8, 23.7, z0), (8, 23.7, z1), (X, 23.7, z1)])
    # the back of the outside walls, seen across the corner
    for a, b in zip([.3] + [q for p in FRONT for q in p], [q for p in FRONT for q in p] + [X]):
        if (a, b) not in FRONT: quad(o, 'i_white', [(b, .31, z0), (a, .31, z0), (a, .31, z1), (b, .31, z1)])
    for i in range(9): ib('i_dark', .3 if i < 3 else 8, X, .9 + i * 2.8, 1.08 + i * 2.8, z1 - .22, z1, skip='t')
    def lamp(x, y, d, r=.24): z = z1 - d; BULBS.append((x, y, z - .3, POW[kind])); cyl(o, 'i_lamp', x, y, z - .12, z, r, r * .5, 10); quad(o, 'i_lamp', [(x - r * .7, y + r * .7, z - .12), (x + r * .7, y + r * .7, z - .12), (x + r * .7, y - r * .7, z - .12), (x - r * .7, y - r * .7, z - .12)]); ib('i_dark', x - .01, x + .01, y - .01, y + .01, z, z1, skip='bt')
    def art(x0, x1, za, zb, y=None, x=None, big=0):
        cs = R.sample(['#c23b2a', '#e0a13a', '#1f5d6b', '#d8cdb8', '#4b2a5c', '#e06a3c', '#23345c', '#7fae9a'], 4); D = .05; put = (lambda a, z, d: (a, 6.8 - d, z)) if y else (lambda a, z, d: (8 + d, a, z)); fr = lambda a0, a1, b0, b1, d, m: quad(o, m, [put(a0, b0, d), put(a1, b0, d), put(a1, b1, d), put(a0, b1, d)])
        fr(x0 - .06, x1 + .06, za - .06, zb + .06, D, 'i_dark'); W, Hh = x1 - x0, zb - za; names = [flat('i_' + c[1:], c) for c in cs]; fr(x0, x1, za, zb, D + .01, names[0]); t = .3 + .4 * R.random(); fr(x0, x0 + W * t, za, zb, D + .015, names[1]); fr(x0 + W * .2, x0 + W * .8, za + Hh * .2, za + Hh * (.45 + .3 * R.random()), D + .02, names[2]); fr(x0 + W * (.4 + .2 * R.random()), x0 + W * .9, za + Hh * .5, za + Hh * .85, D + .025, names[3])
    def shelf(x0, x1, y0, y1, h, n):
        ib('i_dark', x0, x1, y0, y1, z0, z0 + h) if False else None; along_y = y1 - y0 > x1 - x0
        for i in range(n + 1): z = z0 + h * i / n; ib('i_dark', x0, x1, y0, y1, z, z + .04, skip='')
        for i in range(n):
            t = 0; L = (y1 - y0) if along_y else (x1 - x0); z = z0 + h * i / n + .04
            while t < L - .1:
                w = .05 + R.random() * .12; hh = h / n * (.5 + .35 * R.random()); m = R.choice(['i_c23b2a', 'i_e0a13a', 'i_1f5d6b', 'i_white', 'i_dark', 'i_23345c', 'i_green'])
                for c in ('c23b2a', 'e0a13a', '1f5d6b', '23345c'): flat('i_' + c, '#' + c)
                if R.random() < .82: ib(m, *((x0 + .05, x1 - .05, y0 + t, y0 + t + w - .01) if along_y else (x0 + t, x0 + t + w - .01, y0 + .05, y1 - .05)), z, z + hh)
                t += w
    def couch(x0, x1, y0, y1, side, m='i_sofa'): ib(m, x0, x1, y0, y1, z0 + .12, z0 + .45); a = dict(n=(x0, x1, y1 - .22, y1), s=(x0, x1, y0, y0 + .22), w=(x0, x0 + .22, y0, y1), e=(x1 - .22, x1, y0, y1))[side]; ib(m, *a, z0 + .45, z0 + .88)
    def fern(x, y, h):
        cyl(o, 'i_dark', x, y, z0, z0 + .4, .16, .22, 8)
        for i in range(16): a = i * 2.4; r = .25 + .3 * R.random(); z = z0 + .5 + R.random() * h; p, t = Vector((x, y, z)), Vector((x + math.cos(a) * r, y + math.sin(a) * r, z + .25)); s = Vector((-math.sin(a), math.cos(a), 0)) * .07; quad(o, 'i_green', [p - s, p + s, t + s, t - s]); quad(o, 'i_green', [p + s, p - s, t - s, t + s])
    if pent:
        for x, y, d in ((2.8, 3.2, .9), (7, 2.6, 1.1), (7.5, 3.4, .8), (11.2, 3.2, .9), (11, 8.6, 1.0), (11, 14.2, .9), (11, 19.8, 1.0)): lamp(x, y, d)
        couch(1.4, 3.9, 4.2, 5.1, 'n'); couch(10.2, 12.4, 3.6, 4.5, 'n'); ib('wood', 5.8, 8.4, 2.4, 3.4, z0 + .7, z0 + .76); [ib('i_dark', x, x + .06, y, y + .06, z0, z0 + .7) for x in (5.9, 8.2) for y in (2.5, 3.25)]
        art(1.0, 2.6, z0 + 1.5, z0 + 3.2, y=1); art(3.0, 3.9, z0 + 1.6, z0 + 2.8, y=1); art(4.2, 5.1, z0 + 1.9, z0 + 3.1, y=1); art(5.6, 7.6, z0 + 1.4, z0 + 3.0, y=1)
        shelf(8.0, 8.36, 7.4, 11.0, 3.0, 7); art(11.6, 13.4, z0 + 1.3, z0 + 3.0); quad(o, 'i_cyan', [(8.06, 14.4, z0 + 1.2), (8.06, 17, z0 + 1.2), (8.06, 17, z0 + 2.6), (8.06, 14.4, z0 + 2.6)]); couch(10.6, 11.6, 14.5, 17, 'e', 'i_navy'); art(17.8, 19.0, z0 + 1.4, z0 + 3.0); shelf(8.0, 8.36, 19.6, 22.8, 3.0, 7); fern(13.0, 6.6, 1.2); fern(1.0, 1.4, 1.0); fern(12.9, 12.2, 1.0); fern(9.0, 1.1, .9)
        ib('i_dark', 12.7, 12.74, 9.3, 9.34, z0, z0 + 1.5); cyl(o, 'i_lamp', 12.72, 9.32, z0 + 1.45, z0 + 1.8, .22, .13, 10); ib('i_dark', 4.9, 4.94, 1.3, 1.34, z0, z0 + 1.5); cyl(o, 'i_lamp', 4.92, 1.32, z0 + 1.45, z0 + 1.8, .22, .13, 10)
        cloth = flat('i_cloth', '#b98f6a')
        def curtain(pl, a0, a1, d=.42):
            n = 9; pts = [(a0 + (a1 - a0) * i / n, d + .05 * (i % 2)) for i in range(n + 1)]
            for (a, e), (b2, e2) in zip(pts, pts[1:]): quad(o, cloth, [pl(a, e, z0), pl(b2, e2, z0), pl(b2, e2, z1), pl(a, e, z1)])
        for a, b2 in FRONT: curtain(S, a - .15, a + .42); curtain(S, b2 - .42, b2 + .15)
        for a, b2 in SIDE[1::2]: curtain(E_, a - .12, a + .3); curtain(E_, b2 - .3, b2 + .12)
    elif kind == 'work':
        for x, y in ((2.8, 3), (7, 3), (11.2, 3), (11, 9.5), (11, 15.5), (11, 21)): lamp(x, y, .55, .3)
        quad(o, 'i_teal', [(.6, 6.76, z1 - .28), (7.9, 6.76, z1 - .28), (7.9, 6.76, z1 - .22), (.6, 6.76, z1 - .22)]); quad(o, 'i_teal', [(8.04, 7, z1 - .28), (8.04, 23.5, z1 - .28), (8.04, 23.5, z1 - .22), (8.04, 7, z1 - .22)])
        for i in range(9):      # the disc wall
            for j in range(3): c = R.choice(['e0a13a', 'c23b2a', '2ef2c8', 'd8cdb8', 'e06a3c']); x, z = 1.0 + i * .5, z0 + 1.0 + j * .5; o.face([(x + math.cos(-a * .5236) * .19, 6.74, z - math.sin(-a * .5236) * .19) for a in range(12)][::-1] if False else [(x + math.cos(a * .5236) * .19, 6.74, z + math.sin(a * .5236) * .19) for a in range(12)], [(0, 0)] * 12, flat('i_' + c + 'd', '#' + c))
        ib('wood', 5.2, 8.4, 2.2, 3.3, z0 + .8, z0 + .88); ib('i_dark', 5.4, 8.2, 2.4, 3.1, z0, z0 + .8); ib('wood', 10.4, 11.8, 8.6, 12.4, z0 + .8, z0 + .88); ib('i_dark', 10.6, 11.6, 8.8, 12.2, z0, z0 + .8); quad(o, 'i_cyan', [(8.06, 9, z0 + 1), (8.06, 11.2, z0 + 1), (8.06, 11.2, z0 + 2.2), (8.06, 9, z0 + 2.2)])
        for x, y in ((11.8, 4.6), (11.2, 17.2)): cyl(o, 'i_white', x, y, z0, z0 + 1.5, .03, .03, 6); cyl(o, 'i_e0a13a', x, y, z0 + 1.35, z0 + 1.5, .34, .34, 12, False); cyl(o, 'i_white', x, y, z0 + .6, z0 + .75, .3, .34, 12)
        art(12.6, 14.2, z0 + 1, z0 + 2.4); shelf(8.0, 8.36, 15, 18.4, 2.4, 5); art(19.2, 21, z0 + 1, z0 + 2.4); fern(12.9, 6.9, .8); fern(9.1, 1.2, .8); couch(1.4, 3.6, 3.8, 4.6, 'n', 'i_navy')
        bl = flat('i_blind', '#a98c68')
        for a, b2, dr in ((*SIDE[1], .5), (*SIDE[4], .85), (*SIDE[5], .3)): quad(o, bl, [E_(a - .05, .36, z1 - dr * 1.9), E_(b2 + .05, .36, z1 - dr * 1.9), E_(b2 + .05, .36, z1), E_(a - .05, .36, z1)])
    elif kind == 'gallery':      # white walls, big pictures, things on plinths
        for c in ('c23b2a', 'e0a13a', '1f5d6b', '23345c'): flat('i_' + c, '#' + c)
        for x in (1.6, 3.6, 5.8, 7.9, 10, 12.2): lamp(x, 2.4, .7, .2)
        for y in (8, 11.5, 15, 18.5, 22): lamp(11, y, .7, .2)
        for a, b2 in ((.9, 2.5), (3.1, 4.3), (4.9, 7.3)): art(a, b2, z0 + 1.2, z0 + 3.6, y=1)
        for a, b2 in ((8, 10.4), (11.4, 13.2), (14.6, 17.4), (18.6, 20), (20.8, 23)): art(a, b2, z0 + 1.2, z0 + 3.4)
        for x, y, h in ((2.4, 3.6, 1.0), (5.6, 4.2, 1.2), (9.4, 3.2, .9), (11.2, 10, 1.1), (11.6, 16.6, 1.0), (10.8, 21, 1.2)): ib('i_white', x - .3, x + .3, y - .3, y + .3, z0, z0 + h); ib(R.choice(['i_c23b2a', 'i_e0a13a', 'i_1f5d6b', 'i_sofa']), x - .16, x + .16, y - .16, y + .16, z0 + h, z0 + h + .5 + .4 * R.random())
        for x, y in ((1.0, 1.3), (4.8, 1.2), (9.0, 1.2), (13.0, 1.4), (12.9, 6.9), (12.9, 12.6), (12.9, 18.2)): fern(x, y, 1.1)
        couch(6.2, 8.6, 4.6, 5.4, 'n', 'i_navy')
    else:      # the bodega: shelves of books and records, a counter, hanging lamps
        for c in ('c23b2a', 'e0a13a', '1f5d6b', '23345c'): flat('i_' + c, '#' + c)
        for x in (4.6, 7.0, 9.4, 11.8): lamp(x, 2.6, 1.0, .22)
        for y in (6, 10, 14, 18, 22): lamp(11.6, y, 1.0, .22)
        shelf(3.0, 7.9, 6.44, 6.8, 3.4, 8); shelf(8.0, 8.36, 7.2, 15, 3.4, 6)
        ib('wood', 5.0, 9.0, 3.6, 4.4, z0 + 1.0, z0 + 1.08); ib('i_dark', 5.1, 8.9, 3.7, 4.3, z0, z0 + 1.0)
        for x in (5.6, 6.6, 7.6, 8.4): cyl(o, 'i_dark', x, 3.1, z0, z0 + .7, .03, .03, 6); cyl(o, 'i_e0a13a', x, 3.1, z0 + .7, z0 + .76, .18, .18, 10)
        for y in (8.5, 12.5, 16.5, 20.5):
            ib('wood', 10.6, 12.4, y, y + 1.6, z0 + .8, z0 + .88); ib('i_dark', 10.7, 12.3, y + .1, y + 1.5, z0, z0 + .8)
            for k in range(3): ib(R.choice(['i_c23b2a', 'i_e0a13a', 'i_1f5d6b', 'i_white']), 10.8 + k * .5, 11.2 + k * .5, y + .3, y + 1.3, z0 + .88, z0 + 1.0 + .3 * R.random())
        for x, y in ((3.2, 1.2), (9.6, 1.3), (13.0, 2.6), (12.9, 9.6), (12.9, 15.7), (12.9, 21.8)): fern(x, y, 1.0)
inside(i8, F8, 'pent'); inside(i7, F7, 'work'); inside(i2, F2, 'gallery'); inside(i1, F1, 'bodega')

# ---------- the city below: one mesh, one small texture ----------
city, river, hill = Part('city'), Part('river'), Part('hills'); LAMPS = []; C = random.Random(21)
TINTS = ['#c9a98a', '#a8674c', '#8d5a4a', '#b3a89a', '#7d7486', '#94785e', '#b08a5a', '#6f6a74', '#a5705c']
def block(x0, x1, y0, y1, h, tint=None, roof=None):
    t = lin(tint or C.choice(TINTS)); rf = lin(roof or C.choice(['#4a4248', '#574a48', '#3c3a44', '#5e524c'])); u, v = C.randrange(10) / 10, C.randrange(8) / 8; fl = max(1, round(h / 3)); 
    def side(a, b, L): bays = max(1, round(L / 2.4)); city.face([(*a, 0), (*b, 0), (*b, h), (*a, h)], [(u, v), (u + bays / 10, v), (u + bays / 10, v + fl / 8), (u, v + fl / 8)], 'city'); city.col.extend([(*t, 1)] * 4)
    side((x0, y0), (x1, y0), x1 - x0); side((x1, y0), (x1, y1), y1 - y0); side((x1, y1), (x0, y1), x1 - x0); side((x0, y1), (x0, y0), y1 - y0); w = (.012, .3)
    def cap(a, b, c, d, z): city.face([(a, c, z), (b, c, z), (b, d, z), (a, d, z)], [w] * 4, 'city'); city.col.extend([(*rf, 1)] * 4)
    cap(x0, x1, y0, y1, h)
    if x1 - x0 > 6 and h < 60 and C.random() < .7:      # a little life on the roof
        a, b = C.uniform(x0 + 1, x1 - 3.5), C.uniform(y0 + 1, max(y0 + 1.1, y1 - 3.5)); hh = C.uniform(1, 2.6); cap(a, a + 2.4, b, b + 2.4, h + hh)
        for p, q in (((a, b), (a + 2.4, b)), ((a + 2.4, b), (a + 2.4, b + 2.4)), ((a + 2.4, b + 2.4), (a, b + 2.4)), ((a, b + 2.4), (a, b))): city.face([(*p, h), (*q, h), (*q, h + hh), (*p, h + hh)], [w] * 4, 'city'); city.col.extend([(*rf, 1)] * 4)
def plate(x0, x1, y0, y1): city.face([(x0, y0, .05), (x1, y0, .05), (x1, y1, .05), (x0, y1, .05)], [(.012, .3)] * 4, 'city'); city.col.extend([(*lin('#6d655f'), 1)] * 4)
def tree(x, y):      # a rounded street tree, lumpy and smooth shaded
    r, h, n = C.uniform(1.5, 2.4), C.uniform(4, 6), 8; g = lin(C.choice(['#3f4a22', '#4a3a1c', '#33401f', '#55401e'])); base = len(city.v); RG = [(-.8, .45), (-.25, .95), (.35, .9), (.8, .5)]
    for z, q in RG: city.v += [(x + math.cos(6.283 * i / n) * q * r * k, y + math.sin(6.283 * i / n) * q * r * k, h + z * r + C.uniform(-.2, .2)) for i in range(n) for k in (C.uniform(.75, 1.2),)]
    city.v.append((x, y, h + r))
    for j in range(len(RG) - 1):
        for i in range(n): a, b = base + j * n, base + (j + 1) * n; k = C.uniform(.7, 1.25); city.face(None, [(.012, .3)] * 4, 'city', True, [a + i, a + (i + 1) % n, b + (i + 1) % n, b + i]); city.col.extend([(*(v * k for v in g), 1)] * 4)
    for i in range(n): city.face(None, [(.012, .3)] * 3, 'city', True, [base + 3 * n + i, base + 3 * n + (i + 1) % n, base + 4 * n]); city.col.extend([(*g, 1)] * 3)
# the near neighbours, same places and colours as the ride
for a in ((-19, -10, 0, 9, 9, '#c9b48e'), (-19, -10, 9, 18, 11, '#7f9a8e'), (-19, -10, 18, 30, 12.5, '#7e8faa'), (26, 35, 0, 9, 9.5, '#9a7a9e'), (26, 35, 9, 18, 12, '#ba6b52'), (26, 35, 18, 30, 11, '#c5933f'), (-19, -8, 30, 38, 13, '#ba6b52'), (-8, 4, 30, 38, 11, '#c5933f'), (4, 14, 30, 38, 12, '#9a7a9e'), (14, 24, 30, 38, 10.5, '#c9b48e'), (24, 35, 30, 38, 13.5, '#7f9a8e')): block(*a)
cols = [(-19, 35)] + [(47 + 66 * i, 101 + 66 * i) for i in range(5)] + [(-85 - 66 * i, -31 - 66 * i) for i in range(6)]; rows = [(-4, 38)] + [(-66 - 60 * i, -22 - 60 * i) for i in range(5)]
for a, b in cols:
    for c, d in rows:
        home = (a, c) == (-19, -4); (plate(-22, 14, 0, 38), plate(23, 38, -4, 38)) if home else plate(a - 3, b + 3, c - 3, -42 if (a, c) == (-19, -66) else d + (3 if d != 38 else 0)); [tree(x, y) for x in np.arange(a + 3, b, 9.5) for y in (c - 1.9, d + 1.9) if C.random() < .75 and 95 < math.hypot(x - 7, y - 10) < 230 and (y < 38)]
        far = math.hypot((a + b) / 2 - 7, (c + d) / 2 - 10)
        if home: LAMPS.extend([x, y, 4.5] for x, y in POSTS); continue
        for x in np.arange(a, b, 14): LAMPS.append([float(x), c - 1.5, 4.6]); LAMPS.append([float(x) + 5, d + 1.5, 4.6])
        for y in np.arange(c, d, 15): LAMPS.append([a - 1.5, float(y), 4.6]); LAMPS.append([b + 1.5, float(y), 4.6])
        x = a
        while x < b - 6:
            w = min(C.uniform(8, 15), b - x); w = b - x if b - x - w < 7 else w; m = (c + d) / 2
            for y0, y1 in ((c, m - C.uniform(1, 5)), (m + C.uniform(1, 5), d)):
                if (a, c) == (-19, -66) and y1 == d: continue      # the open crossing in front of the building
                h = C.uniform(8, 16) if far < 120 or C.random() < .75 else C.uniform(16, 34); block(x, x + w - (.3 if C.random() < .7 else 1.6), y0, y1, h)
            x += w
for x in np.arange(-150, 160, 7.5): tree(float(x) + C.uniform(-1.5, 1.5), 41 + C.uniform(0, 12))
for i in range(46):      # downtown, off toward the sun
    a = math.radians(C.gauss(9, 7)); r = C.uniform(520, 860); x, y = math.cos(a) * r, math.sin(a) * r; w = C.uniform(18, 34); y = 20 - abs(y - 20) if y > 20 else y; block(x, x + w, y, y + w, C.uniform(40, 95) + 90 * math.exp(-((math.degrees(a) - 9) / 5) ** 2) * C.random(), '#7a6a78')
quad(river, 'river', [(-1300, 58, -.8), (1400, 58, -.8), (1400, 176, -.8), (-1300, 176, -.8)]); river.uv = [(p[0] / 60, p[1] / 60) for p in river.v]
def hz(x, y): t = min(1, max(0, (y - 190) / 330)); return .45 + t * t * (3 - 2 * t) * (55 + 12 * math.sin(x * .011 + 1.3) + 7 * math.sin(x * .027) + 9 * math.sin(x * .0047))
NX, NY = 110, 12
for j in range(NY + 1):
    for i in range(NX + 1): x, y = -1300 + 2700 * i / NX, 175 + 380 * j / NY; hill.v.append((x, y, hz(x, y)))
for j in range(NY):
    for i in range(NX): a = j * (NX + 1) + i; hill.face(None, [(0, 0)] * 4, 'hill', True, [a, a + 1, a + NX + 2, a + NX + 1])
HILL = []
for k in range(30):
    cx, cy, n, an = C.uniform(-600, 900), C.uniform(210, 480), C.randint(25, 80), C.uniform(0, 3.14)
    for i in range(n): u, v = (int(C.random() * 8) - 4) * 7 + C.random() * 2, (C.random() - .5) * 44; x, y = cx + u * math.cos(an) - v * math.sin(an), cy + u * math.sin(an) + v * math.cos(an); (200 < y < 540) and HILL.append([round(x, 1), round(y, 1), round(hz(x, y) + 2, 1)])

OB = {p.name: p.build() for p in (top, f7, g8, g7, i8, i7, neon, leaf, city, river, hill, base, g1, g2, i2, i1, sign, decal, street)}
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
log('built', {k: tris(o) for k, o in OB.items()})
for k in ('top', 'floor7', 'inside8', 'inside7', 'base', 'inside2', 'inside1'):
    bm = bmesh.new(); bm.from_mesh(OB[k].data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bm.to_mesh(OB[k].data); bm.free()
OB['leaf'].data.normals_split_custom_set([tuple(LN[i // 4]) for i in range(len(OB['leaf'].data.loops))])

# ---------- second UVs for the baked light ----------
def unwrap(names, layer, margin):
    bpy.ops.object.select_all(action='DESELECT')
    for n in names: o = OB[n]; o.data.uv_layers.new(name=layer); o.data.uv_layers.active = o.data.uv_layers[layer]; o.select_set(True)
    bpy.context.view_layer.objects.active = OB[names[0]]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=margin, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    # what faces the river or the alley gets a third of the detail, the rest shares the room
    for n in names:
        bm = bmesh.from_edit_mesh(OB[n].data); uv = bm.loops.layers.uv[layer]
        for f in bm.faces:
            if layer == 'Light' and names[0] == 'top' and f.calc_area() > 10 and (f.normal.y > .9 or f.normal.x < -.9): [setattr(l[uv], 'uv', l[uv].uv * .4) for l in f.loops]
            if layer == 'Light' and names[0] == 'base' and f.calc_area() > 20 and (f.normal.z > .9 or f.normal.y > .9 or f.normal.x < -.9): [setattr(l[uv], 'uv', l[uv].uv * .22) for l in f.loops]
        bmesh.update_edit_mesh(OB[n].data)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=margin * .8, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); log('unwrapped', names, 'filled', round(sum(abs(sum(u[i - 1].cross(u[i]) for i in range(len(u)))) / 2 for n in names for p in OB[n].data.polygons for u in [[OB[n].data.uv_layers[layer].data[j].uv for j in p.loop_indices]]), 2))
unwrap(['top', 'floor7'], 'Light', .0006); unwrap(['inside8', 'inside7'], 'Light', .0022); unwrap(['base'], 'Light', .0008); unwrap(['inside2', 'inside1'], 'Light', .0022)

ca = OB['leaf'].data.color_attributes; ca.new('Col', 'FLOAT_COLOR', 'CORNER'); ca.active_color_index = 0; ca.render_color_index = 0

# ---------- light and bake ----------
w = bpy.data.worlds.new('Sunset'); scene.world = w; w.use_nodes = True; nt = w.node_tree; sk = bpy.data.images.load(os.path.join(TEX, 'sky_full.png')); sk.colorspace_settings.name = 'Non-Color'; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = sk; pw = nt.nodes.new('ShaderNodeVectorMath'); pw.operation = 'MULTIPLY'; sc = nt.nodes.new('ShaderNodeVectorMath'); sc.operation = 'SCALE'; sc.inputs['Scale'].default_value = 4 * SKY_POWER
nt.links.new(e.outputs[0], pw.inputs[0]); nt.links.new(e.outputs[0], pw.inputs[1]); nt.links.new(pw.outputs[0], sc.inputs[0]); nt.links.new(sc.outputs[0], nt.nodes['Background'].inputs[0])
sl = bpy.data.lights.new('Sun', 'SUN'); sl.energy = SUN_POWER; sl.color = SUN_COL; sl.angle = .02; sun = bpy.data.objects.new('Sun', sl); scene.collection.objects.link(sun); sun.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler(); sun.location = SUN * 60 + Vector((7, 10, RT))
dm = Part('below'); material('below', flat='#2a2422', rough=1); box(dm, 'below', 0, 14, 0, 24, F3Z + .05, F7[0] - .05, 't'); box(dm, 'below', -4, 0, -.4, 10, F3Z + .05, F7[0] - .05, 't'); quad(dm, 'below', [(-150, -150, -.02), (150, -150, -.02), (150, 150, -.02), (-150, 150, -.02)]); below = dm.build()
BL = []
def bulb(p, power, col, r=.06): l = bpy.data.lights.new('bake', 'POINT'); l.energy = power; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('bake', l); o.location = p; scene.collection.objects.link(o); BL.append(o)
for x, y, z, *_ in GLOW: bulb((x, y, z - .1), 7, (1, .55, .22))
for x, y, z, pw_ in BULBS: bulb((x, y, z), pw_, (1, .58, .26), .2)
for x, y in POSTS: bulb((x, y, 4.2), 230, (1, .66, .36), .15)
for x, y in TREES: bulb((x, y, 5.2), 160, (1, .6, .25), .5)
scene.render.engine = 'CYCLES'; cp = bpy.context.preferences.addons['cycles'].preferences; cp.compute_device_type = 'OPTIX'; cp.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in cp.devices]; cy = scene.cycles; cy.device = 'GPU'; cy.max_bounces = 6; cy.diffuse_bounces = 5; cy.sample_clamp_indirect = 8; cy.use_adaptive_sampling = False
for n in ('glass8', 'glass7', 'glass1', 'glass2', 'decals', 'street', 'city', 'river', 'hills'): OB[n].hide_render = True
MAT['sign'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0      # the sign's glow is added in the page, so copied floors do not copy it
def bake(names, kind, size, samples, filt=None, target='IMAGE_TEXTURES'):
    cy.samples = max(8, samples // 16) if QUICK else samples; bpy.ops.object.select_all(action='DESELECT'); [OB[n].select_set(True) for n in names]; bpy.context.view_layer.objects.active = OB[names[0]]; im = None
    if target == 'IMAGE_TEXTURES':
        im = bpy.data.images.new('bake', size, size, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
        for m in {m for n in names for m in OB[n].data.materials}: nd = m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage'); nd.name = 'BAKE'; nd.image = im; m.node_tree.nodes.active = nd; nd.select = True
    kw = dict(pass_filter=filt) if filt else {}; bpy.ops.object.bake(type=kind, margin=6, use_clear=True, target=target, **kw); log('baked', names, kind, filt, cy.samples)
    if im: a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(size, size, 4)[..., :3].copy()
def srgb(v): v = np.clip(v, 0, 1); return np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)
def keep(a, path, q):
    h, w_ = a.shape[:2]; px = np.ones((h, w_, 4), np.float32); px[..., :3] = np.clip(a, 0, 1); im = bpy.data.images.new('out', w_, h); im.pixels.foreach_set(px.ravel()); im.file_format = 'JPEG'; im.filepath_raw = path; im.save(filepath=path, quality=q); bpy.data.images.remove(im); log('wrote', os.path.basename(path), os.path.getsize(path) // 1024, 'KB')
EXT = ['top', 'floor7']; INS = ['inside8', 'inside7']; EXT2 = ['base']; INS2 = ['inside2', 'inside1']; LS = 2048
# two baked pictures, so the sky can go dark while the neon and the lamps stay on
GLOWING = {m: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value for m in MAT.values()}
def lamps(on):
    for m, v in GLOWING.items(): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v if on else 0
    for o in BL: o.hide_render = not on
def daylight(on): sun.hide_render = not on; scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1 if on else 0
lamps(False); ind = bake(EXT, 'DIFFUSE', LS, 640, {'INDIRECT'}); ind2 = bake(EXT2, 'DIFFUSE', LS, 480, {'INDIRECT'}); lt = MAT['leaf'].node_tree; al = lt.nodes['Principled BSDF'].inputs['Alpha']; asrc = al.links[0].from_socket; lp = lt.nodes.new('ShaderNodeLightPath'); mx = lt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; lt.links.new(asrc, mx.inputs[0]); lt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[1]); lt.links.new(mx.outputs[0], al)
# each leaf card gets a 6 pixel square of a throwaway picture; its corners are read back as vertex colours
me = OB['leaf'].data; nc = len(me.polygons); side = math.ceil(math.sqrt(nc)); LP = side * 6; lay = me.uv_layers.new(name='Cards'); uvs = np.empty((nc, 4, 2), np.float32)
for i, p in enumerate(me.polygons):
    for j in range(4): k = (j if len(p.vertices) == 4 else 0); uvs[i, j] = (((i % side) * 6 + (1, 5, 5, 1)[k]) / LP, ((i // side) * 6 + (1, 1, 5, 5)[k]) / LP)
assert all(len(p.vertices) == 4 for p in me.polygons); lay.data.foreach_set('uv', uvs.ravel()); me.uv_layers.active = lay; lay.active_render = True
def cards(): lb = bake(['leaf'], 'DIFFUSE', LP, 256, {'DIRECT', 'INDIRECT'}); return np.array([[lb[(i // side) * 6 + y:(i // side) * 6 + y + 2, (i % side) * 6 + x:(i % side) * 6 + x + 2].mean((0, 1)) for x, y in ((1, 1), (3, 1), (3, 3), (1, 3))] for i in range(nc)])
LEAF = cards(); lamps(True); daylight(False); LEAFLAMP = cards(); daylight(True); lamps(False); me.uv_layers.remove(me.uv_layers['Cards']); log('leaf light', LEAF.mean(), LEAFLAMP.mean())
lt.links.new(asrc, al); lt.nodes.remove(mx); lt.nodes.remove(lp)
sun.hide_render = True; dire = bake(EXT, 'DIFFUSE', LS, 640, {'DIRECT'}); dire2 = bake(EXT2, 'DIFFUSE', LS, 480, {'DIRECT'}); lamps(True); daylight(False); lampl = bake(EXT, 'DIFFUSE', LS, 640, {'DIRECT', 'INDIRECT'}); lampl2 = bake(EXT2, 'DIFFUSE', LS, 640, {'DIRECT', 'INDIRECT'})
# weather: soot and rain streaks, multiplied into the baked light so the tiled brick stops repeating
grime = {}
for m in {m for n in EXT + EXT2 for m in OB[n].data.materials}:
    nt = m.node_tree; out = nt.nodes['Material Output']; grime[m] = out.inputs[0].links[0].from_socket; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, 1.4, .16); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Detail'].default_value = 6; n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .5; n2.inputs['Detail'].default_value = 5; em = nt.nodes.new('ShaderNodeEmission'); cx = nt.nodes.new('ShaderNodeCombineXYZ')
    n1.inputs['Scale'].default_value = 1.6; nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n1.inputs[0]); nt.links.new(tc.outputs['Object'], n2.inputs[0]); nt.links.new(n1.outputs[0], cx.inputs[0]); nt.links.new(n2.outputs[0], cx.inputs[1]); nt.links.new(cx.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
g = bake(EXT, 'EMIT', LS, 64); g2 = bake(EXT2, 'EMIT', LS, 64)
for m, s in grime.items(): m.node_tree.links.new(s, m.node_tree.nodes['Material Output'].inputs[0])
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); dirt = (.62 + .38 * st(.36, .56, g[..., 0])) * (.74 + .42 * st(.3, .7, g[..., 1])); light = (ind + dire) * dirt[..., None]; lampl = lampl * dirt[..., None]; log('sky mean p99', light.mean(), np.percentile(light, 99), 'lamps mean p99', lampl.mean(), np.percentile(lampl, 99))
keep(srgb(light / SKY_RANGE), os.path.join(MEDIA, 'light-sky.jpg'), 88); keep(srgb(lampl / LM_RANGE), os.path.join(MEDIA, 'light-lamps.jpg'), 90)
dirt2 = (.7 + .3 * st(.36, .56, g2[..., 0])) * (.8 + .3 * st(.3, .7, g2[..., 1])); log('street sky lamps p99', np.percentile(ind2 + dire2, 99), np.percentile(lampl2, 99)); keep(srgb((ind2 + dire2) * dirt2[..., None] / SKY_RANGE), os.path.join(MEDIA, 'light-sky2.jpg'), 86); keep(srgb(lampl2 * dirt2[..., None] / LM_RANGE), os.path.join(MEDIA, 'light-lamps2.jpg'), 88)
ins = bake(INS, 'COMBINED', 1024 if QUICK else 2048, 900, {'EMIT', 'DIRECT', 'INDIRECT', 'DIFFUSE', 'COLOR'} if False else None); log('inside p50 p99', np.percentile(ins, 50), np.percentile(ins, 99)); keep(srgb(ins / INT_RANGE), os.path.join(BAKES, 'inside.jpg'), 84); ins2 = bake(INS2, 'COMBINED', 1024 if QUICK else 2048, 900); keep(srgb(ins2 / INT_RANGE), os.path.join(BAKES, 'insideB.jpg'), 84)
la = OB['leaf'].data.color_attributes['Col']; a = np.ones((len(la.data), 4), np.float32); q = LEAF; q = q * .4 + q.mean(1, keepdims=True) * .6; a[:, :3] = np.clip(q.reshape(-1, 3) / 4, 0, 1); a[:, 3] = 1; la.data.foreach_set('color', a.ravel()); log('leaf light', q.mean())

# the leaves' lamp light rides along in a spare UV set: red and green, blue is worked out from green
ll = me.uv_layers.new(name='Lamp') if False else OB['leaf'].data.uv_layers.new(name='Lamp'); m4 = LEAFLAMP.mean(1, keepdims=True).repeat(4, 1) * .6 + LEAFLAMP * .4; ll.data.foreach_set('uv', np.clip(m4[..., :2], 0, 4).astype(np.float32).ravel()); daylight(True)

# ---------- the insides become one picture on one material ----------
for nm, grp in (('inside', INS), ('insideB', INS2)):
  bpy.data.images.load(os.path.join(BAKES, nm + '.jpg')).name = nm; IMG[nm] = bpy.data.images[nm]; mi = material(nm, nm, rough=1)
  for n in grp:
    me = OB[n].data; u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['Light'].data.foreach_get('uv', u); me.uv_layers['UVMap'].data.foreach_set('uv', u); me.uv_layers.remove(me.uv_layers['Light']); me.materials.clear(); me.materials.append(mi); me.polygons.foreach_set('material_index', [0] * len(me.polygons))
for m in bpy.data.materials:
    if m.node_tree and m.node_tree.nodes.get('BAKE'): m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
for n in OB: OB[n].hide_render = False
bpy.data.objects.remove(below); [bpy.data.objects.remove(o) for o in BL]
cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); scene.collection.objects.link(cam); cam.data.lens = 28; cam.location = (30, -20, 42); cam.rotation_euler = (Vector((6, 6, 35)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); scene.camera = cam
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'rooftop.blend'))
MAT['neon'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1; MAT['sign'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in OB.values()]
bpy.ops.export_scene.gltf(filepath=os.path.join(MEDIA, 'rooftop.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_animations=False, export_lights=False, export_cameras=False, export_vertex_color='ACTIVE', export_image_format='AUTO', export_tangents=False)
json.dump(dict(roof=RT, sign=[CX, SGY, CZ, Q, LH, LV], twinkle=TWINKLE, sun=list(SUN), sunPower=SUN_POWER, sunColor=SUN_COL, lightRange=LM_RANGE, skyRange=SKY_RANGE, insideRange=INT_RANGE, leafRange=4, bulbs=GLOW, lamps=[[round(v, 1) for v in p] for p in LAMPS], hill=HILL), open(os.path.join(MEDIA, 'rooftop.json'), 'w'), separators=(',', ':'))
log('done. GLB', os.path.getsize(os.path.join(MEDIA, 'rooftop.glb')) // 1024, 'KB')
