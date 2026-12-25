"""Look test, step 1: paints every texture and the sunset sky with numpy. No outside images.
Run:  python look/source/textures.py      Writes to look/source/textures and look/media."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'textures'); MEDIA = os.path.join(HERE, '..', 'media')
os.makedirs(OUT, exist_ok=True); os.makedirs(MEDIA, exist_ok=True)

def noise(h, w, beta=2.0, seed=0, ax=1.0, ay=1.0, lo=0):
    """Tileable noise, 0 to 1. beta: smoothness. ax, ay: stretch. lo: drops waves longer than size/lo."""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.normal(size=(h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h * ay; fx = np.fft.rfftfreq(w)[None] * w * ax
    k = np.hypot(fx, fy); k[0, 0] = 1; a = k ** (-beta / 2); a[k < lo] = 0; a[0, 0] = 0
    n = np.fft.irfft2(f * a, s=(h, w)); n = (n - n.mean()) / n.std(); return np.clip(n / 5 + .5, 0, 1)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * (t[..., None] if np.ndim(t) and np.ndim(t) < np.ndim(a) + (np.ndim(a) == 1) * 2 else t)
def col(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def save(name, a, q=88, d=OUT): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(os.path.join(d, name), quality=q, subsampling=0 if name.endswith('n.jpg') else 2)
def normal(h, strength):
    """height (in pixels) to a tangent space normal map, green up"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * strength; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * strength
    n = np.stack([-dx, dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
def blur(a, r): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 65535).astype(np.uint16).astype(np.int32), 'I').convert('F').filter(ImageFilter.GaussianBlur(r))) / 65535

def brick():
    """2.7 m square: 12 bricks across, 36 courses, running bond"""
    N = 1024; y, x = np.mgrid[0:N, 0:N] / N; r = np.random.default_rng(4)
    wob = (noise(N, N, 2.2, 1, lo=6) - .5) * .05; row = np.floor(y * 36).astype(int) % 36
    u = x * 12 + (row % 2) * .5 + wob; v = y * 36 + (noise(N, N, 2.2, 2, lo=6) - .5) * .14
    row = np.floor(v).astype(int) % 36; u = x * 12 + (row % 2) * .5 + wob; c = np.floor(u).astype(int) % 12
    fu, fv = u % 1, v % 1; e = np.minimum(np.minimum(fu, 1 - fu) * 225, np.minimum(fv, 1 - fv) * 75)     # mm to the brick edge
    chip = (noise(N, N, 1.2, 3, lo=20) - .5) * 9; face = ss(4, 8.5, e + chip)
    tone = r.random((36, 12))[row, c]; tilt = (r.random((36, 12))[row, c] - .5)
    pal = np.array([col('#7e3320'), col('#8f3f26'), col('#6b2a1c'), col('#9a4b2e'), col('#5a2720'), col('#84402c')])
    p = pal[(r.random((36, 12)) * 6).astype(int)[row, c]] * (.82 + .36 * tone)[..., None]
    fine = noise(N, N, .9, 5, lo=16); p = p * (.72 + .56 * fine)[..., None]
    burnt = ss(.9, .97, r.random((36, 12))[row, c]); p = mix(p, col('#3a201c') * np.ones_like(p), burnt * .6)
    mort = col('#8d7f70') * (.7 + .5 * noise(N, N, 1, 6, lo=12))[..., None]; a = mix(mort, p, face)
    stain = noise(N, N, 2.4, 7); a = a * (.84 + .32 * stain)[..., None]; bloom = ss(.62, .85, noise(N, N, 2, 8, lo=3)) * .16; a = mix(a, col('#b9a797') * np.ones_like(a), bloom)
    h = face * 3.2 + tilt * face * (fu - .5) * 1.4 + (fine - .5) * 2.2 * face + tone * .8 * face
    save('brick_c.jpg', a); save('brick_n.jpg', normal(h, 1.0), 74)

def stone():
    N = 512; f = noise(N, N, 1, 11, lo=10); b = noise(N, N, 2, 12); pits = ss(.68, .78, noise(N, N, .8, 13, lo=24))
    a = mix(col('#bfae92'), col('#a08e74'), b)[...] * (.84 + .32 * f)[..., None]; a = a * (1 - .3 * pits)[..., None]
    run = noise(N, N, 1.6, 14, ax=6, ay=.6); a = a * (.86 + .22 * run)[..., None]
    save('stone_c.jpg', a); save('stone_n.jpg', normal((f - .5) * 3 - pits * 1.8, 1), 84)

def wood():
    """8 boards stacked, each 1/8 of the height; grain runs along u, 2.4 m long"""
    W, H = 1024, 1024; out = np.zeros((H, W, 3)); hh = np.zeros((H, W)); r = np.random.default_rng(3); bh = H // 8
    for i in range(8):
        g = noise(bh, W, 1.7, 20 + i, ax=.32, ay=1.6, lo=1); warp = noise(bh, W, 2.6, 40 + i, ax=.8)
        y = np.linspace(0, 1, bh)[:, None]; rings = .5 + .5 * np.sin((y * 7 + warp * 9 + g * 3) * 6.283)
        fib = noise(bh, W, .8, 60 + i, ax=.06, ay=1, lo=.6)
        base = mix(col('#6d4a30'), col('#8b6847'), np.array(r.random())) * (.85 + .3 * r.random())
        a = base * (.62 + .3 * rings + .5 * (fib - .5) + .5 * g)[..., None]; a = mix(a, col('#8a8178') * (.6 + .5 * fib)[..., None], ss(.45, .8, warp) * .35)
        out[i * bh:(i + 1) * bh] = a; hh[i * bh:(i + 1) * bh] = rings * .8 + (fib - .5) * 5
    save('wood_c.jpg', out); save('wood_n.jpg', normal(hh, .55).reshape(512, 2, 512, 2, 3).mean((1, 3)), 80)

def gravel():
    N = 512; r = np.random.default_rng(9); n = 5200; d1 = np.full((N, N), 1e9); cid = np.zeros((N, N), int); px = r.random((n, 2)) * N; rad = 3 + r.random(n) * 3.2
    for i in range(n):
        R = 7; yy = np.arange(int(px[i, 0]) - R, int(px[i, 0]) + R + 1); xx = np.arange(int(px[i, 1]) - R, int(px[i, 1]) + R + 1)
        d = np.hypot(yy[:, None] - px[i, 0], xx[None] - px[i, 1]) / rad[i]; iy, ix = np.ix_(yy % N, xx % N); m = d < d1[iy, ix]
        d1[iy, ix] = np.where(m, d, d1[iy, ix]); cid[iy, ix] = np.where(m, i, cid[iy, ix])
    dome = np.sqrt(np.clip(1 - d1 ** 2, 0, 1)); t = r.random(n)[cid]; a = mix(col('#5d534c'), col('#a3968a'), t) * (.35 + .65 * dome)[..., None] * (.8 + .4 * noise(N, N, 2, 15))[..., None]
    save('gravel_c.jpg', a, 82); save('gravel_n.jpg', normal(dome * 3.4, .8), 80)

def panel():
    """The sign's enamel sheet, 8.8 x 4.2 m, one to one"""
    W, H = 1024, 489; a = np.ones((H, W, 3)) * col('#2e0710'); y, x = np.mgrid[0:H, 0:W]; m = x / W * 8.8; z = y / H * 4.2
    a = a * (.8 + .4 * noise(H, W, 2.2, 31))[..., None]
    drip = noise(H, W, 1.3, 32, ax=1, ay=.05, lo=3); a = a * (1 - .5 * ss(.5, .8, drip) * ss(0, 3.4, z))[..., None]
    h = np.zeros((H, W)); sx = np.minimum((m + .0) % 1.1, 1.1 - (m % 1.1)); sz = np.minimum(z % 2.1, 2.1 - z % 2.1); seam = np.minimum(sx, sz)
    a = a * (1 - .6 * (1 - ss(0, .018, seam)))[..., None]; h -= (1 - ss(0, .025, seam)) * 2
    rx = np.abs((m % .275) - .1375); rz = np.abs(sz - .06); d = np.hypot(rx, rz); rv = 1 - ss(.012, .026, d); d2 = np.hypot(np.abs((z % .3) - .15), np.abs(sx - .06)); rv = np.maximum(rv, 1 - ss(.012, .026, d2))
    h += rv * 2.5; rust = ss(.6, .78, noise(H, W, 1.5, 33, ay=.35, lo=3)) * .55; a = mix(a, col('#54281a') * np.ones_like(a), rust * (.35 + .65 * (1 - ss(0, .2, seam))))
    save('panel_c.jpg', a, 88); save('panel_n.jpg', normal(h, .8), 82)

def sprig():
    """Leaf cards for the planters: small evergreen sprays with see-through gaps"""
    S = 1024; im = Image.new('RGBA', (S, S), (30, 48, 26, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(5)
    def leaf(x, y, a, L, w, c):
        t = np.linspace(0, 1, 9); prof = np.sin(np.pi * t ** .8) * w; ca, sa = np.cos(a), np.sin(a)
        up = [(x + ca * L * k - sa * p, y + sa * L * k + ca * p) for k, p in zip(t, prof)]; dn = [(x + ca * L * k + sa * p, y + sa * L * k - ca * p) for k, p in zip(t, prof)]
        d.polygon(up + dn[::-1], fill=tuple(c) + (255,)); d.line([(x, y), (x + ca * L * .9, y + sa * L * .9)], fill=tuple(int(v * 1.25) for v in c) + (255,), width=2)
    for q in range(4):
        ox, oy = (q % 2) * S / 2, (q // 2) * S / 2
        for b in range(9):
            a0 = -np.pi / 2 + (b - 4) * .27 + r.normal() * .06; L = S * (.44 - abs(b - 4) * .035) * (.85 + .15 * r.random()); bx, by = ox + S / 4, oy + S * .485
            pts = [(bx + np.cos(a0) * L * t, by + np.sin(a0) * L * t + 14 * np.sin(t * 3)) for t in np.linspace(0, 1, 15)]; d.line(pts, fill=(58, 44, 28, 255), width=4)
            for i, (px, py) in enumerate(pts[2:]):
                for s in (-1, 1):
                    k = r.random(); c = (np.array([44, 74, 34]) * (1 - k) + np.array([92, 118, 50]) * k).astype(int); leaf(px, py, a0 + s * (.75 + .25 * r.random()), 30 + 14 * r.random(), 7.5, c)
    A = np.asarray(im).copy(); rgb = A[..., :3].astype(float); al = A[..., 3] / 255.
    for q in range(4): pass
    im = im.resize((512, 512), Image.LANCZOS); im.save(os.path.join(OUT, 'sprig.png'))

def city():
    """A 24 m square of city wall: 8 floors, 10 bays. Colour, and a second image for the lit windows"""
    N = 512; r = np.random.default_rng(77); im = Image.new('RGB', (N, N), (150, 140, 132)); em = Image.new('RGB', (N, N)); d = ImageDraw.Draw(im); e = ImageDraw.Draw(em); fh, bw = N / 8, N / 10
    for f in range(8):
        d.rectangle([0, f * fh, N, f * fh + 3], fill=(178, 168, 156))
        for b in range(10):
            x0, y0, x1, y1 = b * bw + 15, f * fh + 17, b * bw + bw - 15, f * fh + fh - 15; d.rectangle([x0 - 2, y0 - 3, x1 + 2, y1 + 3], fill=(186, 176, 160)); d.rectangle([x0, y0, x1, y1], fill=(26, 30, 42))
            if r.random() < .4:
                c = [(255, 176, 92), (255, 150, 66), (255, 206, 140), (190, 205, 255)][r.choice(4, p=[.45, .3, .19, .06])]; k = .35 + .65 * r.random(); c = tuple(int(v * k) for v in c)
                e.rectangle([x0, y0 + (r.random() < .4) * 12, x1, y1], fill=c)
            d.line([(x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2)], fill=(90, 84, 78)); e.line([(x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2)], fill=(20, 12, 6))
    a = np.asarray(im) / 255. * (.8 + .4 * noise(N, N, 1.6, 78))[..., None]; save('city_c.jpg', a, 80); em.save(os.path.join(OUT, 'city_e.jpg'), quality=85)

def glassn():
    N = 256; save('glass_n.jpg', normal((noise(N, N, 3.2, 90, lo=2) - .5) * 26, .16), 90); save('water_n.jpg', normal((noise(N, N, 2.0, 91, ax=1, ay=2.2, lo=3) - .5) * 14, .5), 85)

SUN = np.array([-.915, -.38, .135]); SUN /= np.linalg.norm(SUN)
def sky():
    """The sunset. Equirect, 0 = straight down, 1 = straight up, stored as square root of light / 4"""
    W, H = 4096, 2048; T = 2048; n1 = noise(T, T, 3.3, 101, lo=4); n2 = noise(T, T, 3.1, 102, ax=1.0, ay=.22, lo=2); n3 = noise(T, T, 2.7, 103, lo=9); wx, wy = noise(T, T, 4.2, 104, lo=2) - .5, noise(T, T, 4.2, 105, lo=2) - .5
    def samp(t, p, q):
        p = (p % 1) * T; q = (q % 1) * T; i, j = np.floor(p).astype(int), np.floor(q).astype(int); a, b = p - i, q - j; i1, j1 = (i + 1) % T, (j + 1) % T; i, j = i % T, j % T
        return (t[j, i] * (1 - a) + t[j, i1] * a) * (1 - b) + (t[j1, i] * (1 - a) + t[j1, i1] * a) * b
    v = (np.arange(H)[::-1] + .5) / H; u = (np.arange(W) + .5) / W; el = ((v - .5) * np.pi)[:, None]; az = ((.5 - u) * 2 * np.pi)[None]
    dx, dy, dz = np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el) * np.ones_like(az)
    cs = dx * SUN[0] + dy * SUN[1] + dz * SUN[2]; saz = np.arctan2(SUN[1], SUN[0]); ca = np.cos(az - saz) * np.ones_like(dz); toward = .5 + .5 * ca; e = np.clip(dz, 0, 1)
    L = lambda *c: np.array(c)
    zen, midc, midf = L(.012, .022, .085), L(.13, .07, .19), L(.045, .045, .15)
    hor_s, hor_f, band = L(1.75, .56, .10), L(.30, .13, .20), L(.80, .20, .15)
    t2 = toward ** 1.5; low = hor_f + (hor_s - hor_f) * t2[..., None]; bnd = L(.17, .09, .21) + (band - L(.17, .09, .21)) * t2[..., None]; mid = midf + (midc - midf) * toward[..., None]
    c = mix(low, bnd, ss(.0, .11, e)); c = mix(c, mid, ss(.08, .36, e)); c = mix(c, zen * np.ones_like(c), ss(.22, .75, e))
    c += L(1.6, .75, .25) * (np.clip(cs, 0, 1) ** 26)[..., None] * .8 + L(3.5, 1.9, .8) * (np.clip(cs, 0, 1) ** 260)[..., None]
    k = 1 / (np.clip(dz, 0, 1) + .11); px, py = dx * k, dy * k; sx, sy = SUN[0] / np.hypot(*SUN[:2]), SUN[1] / np.hypot(*SUN[:2])
    F = lambda t, s: np.fft.irfft2(np.fft.rfft2(t) * np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(T)[:, None] ** 2 + np.fft.rfftfreq(T)[None] ** 2)), s=(T, T))
    def far(t, p, q, w): return samp(t[0], p, q) * (1 - w) + samp(t[1], p, q) * w      # softer toward the horizon, where a pixel covers more cloud
    soft = ss(2.0, 6.5, k); n1, n2, n3 = [(t, F(t, 7)) for t in (n1, n2, n3)]
    def layer(c, t, sc, ox, th0, th1, bright, op, rot, detail):
        cr, sr = np.cos(rot), np.sin(rot); p = (px * cr - py * sr) * sc + ox; q = (px * sr + py * cr) * sc + ox * .7; p, q = p + (samp(wx, p * .7, q * .7)) * .10, q + (samp(wy, p * .7, q * .7)) * .10
        f = lambda dp, dq: far(t, p + dp, q + dq, soft) + (far(n3, (p + dp) * 2.3, (q + dq) * 2.3, np.minimum(1, soft * 2)) - .5) * detail * (1 - .7 * soft)
        sp, sq = (sx * cr - sy * sr) * .012, (sx * sr + sy * cr) * .012; d0 = f(0, 0); D = np.clip((d0 - th0) / (th1 - th0), 0, 1); d1 = np.clip((f(sp, sq) - th0) / (th1 - th0), 0, 1); d2 = np.clip((f(sp * 3, sq * 3) - th0) / (th1 - th0), 0, 1)
        lit = np.clip(.50 + (D - d1) * 5 + (D - d2) * 2.6 - D * .30, 0, 1.4)
        hot = L(2.3, .66, .13) * (toward ** 1.2)[..., None] + L(.40, .12, .19) * (1 - toward ** 1.2)[..., None]; pink = L(.95, .20, .20) * toward[..., None] + L(.20, .08, .18) * (1 - toward)[..., None]
        lc = mix(hot, pink, ss(.10, .55, e)); shade = mix(L(.20, .07, .12) * np.ones_like(lc), L(.030, .024, .070) * np.ones_like(lc), ss(.05, .6, e)); cc = mix(shade, lc * bright, np.clip(lit, 0, 1.3))
        A = (1 - np.exp(-3.2 * D)) / (1 - np.exp(-3.2)); return mix(c, cc, A * op * ss(.012, .10, e))
    c = layer(c, n2, .13, .31, .50, 1.05, .8, .7, -.55, .06); c = layer(c, n1, .13, .62, .51, .98, 1.0, .95, .2, .17)
    haze = np.exp(-e * 26) * .55; c = mix(c, low, haze); below = mix(low * .42, L(.05, .035, .05) * np.ones_like(low), ss(0, .25, -dz)); c = np.where((dz < 0)[..., None], below, c); c = np.clip(c, 0, 4) ** 1.18 * .8
    enc = np.sqrt(c / 4); Y = int(H * .52); save('sky_full.png', enc)
    im = Image.fromarray((enc[:Y] * 255 + np.random.default_rng(1).random((Y, W, 1))).clip(0, 255).astype(np.uint8)); im.save(os.path.join(MEDIA, 'sky.jpg'), quality=90, subsampling=0)
    Image.fromarray((enc * 255).astype(np.uint8)).resize((512, 256), Image.BOX).save(os.path.join(MEDIA, 'sky-reflect.jpg'), quality=93, subsampling=0)
    hz = c[int(H * .5) - 24, ::W // 16].round(3); print('horizon by azimuth', hz.tolist())
    tm = np.clip(c * .9, 0, None); tm = (tm * (2.51 * tm + .03)) / (tm * (2.43 * tm + .59) + .14); Image.fromarray((np.clip(tm, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).resize((2048, 1024)).save(os.path.join(OUT, 'sky_preview.jpg'))
if __name__ == '__main__':
    import sys, subprocess      # one process per texture, side by side. Name some to redo only those
    names = sys.argv[1:] or ['brick', 'stone', 'wood', 'gravel', 'panel', 'sprig', 'city', 'glassn', 'sky']
    if len(names) == 1: globals()[names[0]]()
    else:
        jobs = [subprocess.Popen([sys.executable, os.path.abspath(__file__), n]) for n in names]; sys.exit(max(j.wait() for j in jobs))
