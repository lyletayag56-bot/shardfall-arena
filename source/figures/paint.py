"""The painting of a hero. Every spot of its texture is found on its body, and is given light from above, shade where little of the sky
is seen, bright worn edges, folds, brush marks and whatever its cloth, leather, metal, skin or hair calls for. What comes out is not a
colour but how light a spot is (L), where the second colour of the piece shows (G) and where it is alight (B): the game puts the colours
in, so that every skin of a hero is painted by the same hand."""
import numpy as np
from numba import njit, prange
from scipy import ndimage


@njit(cache=True)
def raster(uv, F, size, tid, bar):
    for t in range(len(F)):
        a, b, c = uv[F[t, 0]] * size, uv[F[t, 1]] * size, uv[F[t, 2]] * size
        x0 = max(int(min(a[0], b[0], c[0]) - 1.0), 0); x1 = min(int(max(a[0], b[0], c[0]) + 1.5), size - 1); y0 = max(int(min(a[1], b[1], c[1]) - 1.0), 0); y1 = min(int(max(a[1], b[1], c[1]) + 1.5), size - 1)
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-12: continue
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5; w0 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / d; w1 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / d; w2 = 1 - w0 - w1; m = min(w0, w1, w2)
                if m >= -1e-4 or (tid[y, x] < 0 and m > -.12):
                    tid[y, x] = t; bar[y, x, 0] = min(max(w0, 0.), 1.); bar[y, x, 1] = min(max(w1, 0.), 1.); bar[y, x, 2] = min(max(w2, 0.), 1.)


@njit(cache=True)
def _h(x, y, z, s):
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0


@njit(parallel=True, cache=True)
def vnoise(P, s):       # 0..1, smooth, a lump to each metre: scale what is given to it
    out = np.empty(len(P))
    for i in prange(len(P)):
        x, y, z = P[i]; X, Y, Z = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - X, y - Y, z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); r = 0.0
        for a in range(2):
            for b in range(2):
                for c in range(2): r += (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w) * _h(X + a, Y + b, Z + c, s)
        out[i] = r
    return out


def fbm(P, f, s=1, o=4):
    P = np.asarray(P, float) * f; r = 0; a = .5; t = 0
    for i in range(o): r = r + a * vnoise(P * (1, 1, 1), s + i); t += a; a *= .5; P = P * 2.03 + 7.3
    return r / t


def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def line(x, at, w): return np.exp(-((x - at) / w) ** 2)


class Spots:
    """the spots of one piece: P where on the body, N which way they face, and the piece's own numbers (hd, hs, u, v, fl, arm, leg, up, ang ...)"""
    def __init__(self, P, N, at, hero, piece): self.P, self.N, self.hero, self.p, self.o = P, N, hero, piece, piece.opt; self.at = at; self.n = len(P); self.h = np.zeros(self.n); self.L = np.ones(self.n); self.G = np.zeros(self.n); self.B = np.zeros(self.n); self.edge = .5; self.lit = 1.0; self.ao = 1.0

    def __getattr__(self, k):
        if k in self.__dict__.get('at', {}): return self.at[k]
        raise AttributeError(k)

    def seed(self): return self.o.get('seed', 3)


# ---------- what things are made of ----------
def trim(s, w=.018, bead=True):
    """an edging in the second colour along the hem: a flat band, a groove either side of it, now and then a stud"""
    d = s.hd; m = sm(w + .0012, w - .0012, d); s.G = np.maximum(s.G, m); s.L *= 1 - .5 * line(d, w + .002, .0022); s.h += .0011 * m - .0008 * line(d, w * .5, w * .16) * m
    s.L *= 1 + .28 * line(d, w * .82, w * .12) * m + .2 * line(d, w * .15, w * .12) * m
    if bead: s.L *= 1 - .22 * m * line(np.abs((s.hs / (w * 1.5)) % 1 - .5), 0, .12) * line(d, w * .5, w * .3)


def motif(s, kind, at, size, rep=None):
    """a figure in the second colour, over and over along the hem: 'key', 'leaf', 'dia', 'wave', 'rays', 'scale'"""
    d = (s.hd - at) / size; k = rep or 1.0; x = (s.hs / (size * k)) % 1; a = np.abs(x - .5) * 2; r = None
    if kind == 'dia': r = sm(.08, -.02, np.abs(d - .5) * 1.0 + a * .5 - .42) * (1 - sm(.1, 0, np.abs(d - .5) + a * .5 - .2))
    elif kind == 'leaf': r = sm(.05, -.03, np.abs(d - .5 - .32 * np.sin(x * 6.283)) - .10) + sm(.05, -.03, np.hypot((x - .25) * 1.6, d - .52) - .16) + sm(.05, -.03, np.hypot((x - .75) * 1.6, d - .48) - .16)
    elif kind == 'wave': r = sm(.05, -.03, np.abs(d - .5 - .3 * np.sin(x * 6.283)) - .09)
    elif kind == 'key': u = (x * 4) % 4; q = (d * 4); r = (((u < 3) & (q > 3) & (q < 4)) | ((u < 1) & (q > 0) & (q < 4)) | ((u > 1) & (u < 3) & (q > 1) & (q < 2)) | ((u > 2) & (u < 3) & (q > 1) & (q < 3)) | ((q > 0) & (q < 1) & (u > 0) & (u < 4) & (u > 3))).astype(float)
    elif kind == 'rays': r = sm(.05, -.04, a * .5 - .38 * (1 - np.clip(d, 0, 1)))
    elif kind == 'scale': r = 1 - sm(.0, .1, np.abs(np.hypot((x - .5) * 1.1, d) - .5))
    r = np.clip(r, 0, 1) * ((d > 0) & (d < 1)); s.G = np.maximum(s.G, r); s.h += .0006 * r; return r


def folds(s, amp=.004, f=16, along=(0, 1, 0), stretch=.28, seed=0):
    """the creases of cloth, long the way it hangs"""
    A = np.asarray(along, float); P = s.P - np.outer(s.P @ A, A) * (1 - stretch); w = fbm(P, f * .5, seed + 11, 3); q = fbm(P + (w[:, None] - .5) * .12, f, seed + 5, 3); r = 1 - np.abs(q * 2 - 1); r = sm(.45, 1, r); s.h += amp * r; return r


def cloth(s):
    o = s.o; sd = s.seed(); r = folds(s, o.get('fold', .0045), o.get('ff', 13), o.get('along', (0, 1, 0)), o.get('stretch', .25), sd)
    for k, c in (('arm', 1.0), ('leg', 1.0)):       # it gathers at the elbow and behind the knee
        if k in s.at: q = s.at[k]; s.h += o.get('gather', 1) * .004 * line(q, c, .22) * np.sin((q - c) * 34 + 6 * fbm(s.P, 9, sd + 3, 2) + s.P[:, 2] * 25) * (q > 0)
    s.L *= 1 + .10 * (fbm(s.P * (1, .35, 1), 26, sd + 2, 3) - .5) + .08 * (fbm(s.P, 5, sd + 1, 2) - .5) * 2
    s.L *= 1 + .05 * (vnoise(s.P * 420, 5) - .5); s.edge = .45
    if o.get('trim'): trim(s, o['trim'])
    if o.get('motif'): motif(s, *o['motif'])
    if o.get('grad'): s.L *= 1 - o['grad'] * sm(.25, 0, s.hd)


def silk(s): s.o = dict(s.o); s.o.setdefault('fold', .0055); s.o.setdefault('ff', 9); cloth(s); s.edge = .6; s.lit = 1.35


def leather(s):
    o = s.o; sd = s.seed(); s.h += .0009 * fbm(s.P, 150, sd, 2) + .0022 * folds(s, 0, 11, o.get('along', (0, 1, 0)), .5, sd) * 1; s.L *= 1 + .26 * (fbm(s.P, 13, sd + 1, 4) - .5) - .16 * sm(.62, .8, fbm(s.P * (1, .5, 1), 40, sd + 7, 3)); s.edge = 1.15
    for k, c in (('arm', 1.0), ('leg', 1.0)):
        if k in s.at: q = s.at[k]; s.h += .003 * line(q, c, .16) * np.sin((q - c) * 44 + 5 * fbm(s.P, 9, sd + 3, 2)) * (q > 0)
    if o.get('trim'): trim(s, o['trim'], False)
    if o.get('stitch', 1): d = o.get('trim', .004) + .008; s.L *= 1 + .5 * line(s.hd, d, .0012) * ((s.hs * 110) % 1 < .55) - .3 * line(s.hd, d + .003, .0016)
    if o.get('motif'): motif(s, *o['motif'])


def metal(s):
    o = s.o; sd = s.seed(); y = s.N[:, 1]; k = s.N @ np.array([.42, .72, .55])
    s.L *= .36 + .66 * sm(-.45, .95, k) + .62 * line(k, .80, .13) + .22 * line(k, .28, .10) - .20 * line(y, -.12, .22) + .20 * line(y, -.62, .22)       # sky, a dark horizon and the light off the ground
    s.L *= 1 + .16 * (fbm(s.P, 18, sd, 4) - .5) - .22 * sm(.6, .82, fbm(s.P, 34, sd + 4, 3)) + .18 * line(fbm(s.P * (1, .2, 1), 60, sd + 9, 2), .5, .02); s.edge = 1.9; s.lit = .45
    if o.get('trim'): trim(s, o['trim'], o.get('bead', True))
    if o.get('groove'): s.h -= .0025 * line(s.hd, o['groove'], .0035); s.L *= 1 - .45 * line(s.hd, o['groove'], .003)
    if o.get('motif'): motif(s, *o['motif'])


def hair(s):
    u, v = s.u, s.v; sd = s.seed(); k = s.o.get('strands', 7); q = np.stack([v * k, u * 1.1, np.full(s.n, sd * 1.7)], 1); a = vnoise(q * (3, 1, 1), 3); b = vnoise(q * (8, 1.4, 1), 4); c = vnoise(q * (20, 2, 1), 5); st = .45 * a + .33 * b + .22 * c; s.h += .0026 * st
    s.L *= .34 + .92 * st; s.L *= 1 + .60 * line(u, .30 + .12 * (a - .5), .11) * (.35 + b) + .22 * line(u, .66 + .1 * (b - .5), .10) * c; s.L *= .50 + .50 * sm(0, .30, u) + .16 * sm(.65, 1, u); s.L *= 1 + .16 * (_h1(sd) - .5) * 2; s.edge = .6; s.lit = 1.25


def _h1(x): return np.modf(np.sin(np.asarray(x, float) * 12.9898) * 43758.5453)[0] % 1


def fur(s): sd = s.seed(); q = fbm(s.P * (1, .4, 1), 70, sd, 3); s.h += .006 * q; s.L *= .72 + .55 * q; s.edge = .4


def wood(s): sd = s.seed(); q = fbm(np.stack([s.v * 9, s.u * 2.5, s.v * 0 + sd], 1), 2.2, sd, 4); s.h += .003 * q; s.L *= .66 + .62 * q; s.edge = 1.0


def bone(s): s.L *= .82 + .3 * fbm(s.P, 22, s.seed(), 4) - .1 * sm(.6, .8, fbm(s.P, 60, s.seed() + 2, 2)); s.edge = .9


def crystal(s): q = fbm(s.P, 26, s.seed(), 3); s.L *= .35 + 1.3 * sm(.25, .8, q) * (.6 + .5 * sm(-.4, .8, s.N[:, 1])); s.B = np.clip(sm(.35, .8, fbm(s.P, 18, s.seed() + 3, 3)), 0, 1) * s.o.get('glow', .5); s.edge = 1.8


def plain(s): s.edge = s.o.get('edge', .4)


def glow(s): s.B[:] = s.o.get('glow', 1.0); s.edge = 0


def skin(s):
    b = s.hero.body; P = s.P; sd = s.seed(); s.L *= 1 + .06 * (fbm(P, 16, sd, 3) - .5) * 2; s.edge = .16; s.lit = .9
    s.L *= 1 + .16 * (s.hero.musc - .2) * (s.curv if 'curv' in s.at else 0) * -1.6


def face(s):
    """the face: G is the second colour of whatever part of it a spot is on (the lips' here, the hair's at the brows)"""
    skin(s); H = s.hero; f = H.face; P = s.P; o = s.o; x = np.abs(P[:, 0]); c = f['eye']; w = f['ew']; dx = (x - c[0]) / w; dy = (P[:, 1] - c[1]) / w; fr = sm(c[2] - 3.2 * w, c[2] - 1.2 * w, P[:, 2]) if 0 else sm(-.2, .3, s.N[:, 2] + (P[:, 2] - c[2]) * 6)
    # the eyes: a dark line at their lids, shade in their hollows, a light on the brow bone and the cheek
    e = np.hypot(dx / 1.0, (dy - .02) / .62); up = sm(-.1, .25, dy); liner = o.get('liner', .8 if H.sex == 'f' else .5)
    s.L *= 1 - fr * (.34 * line(e, .9, .42) * (.45 + .55 * up) + liner * .75 * line(e, .86, .13) * up + liner * .35 * line(e, .84, .10) * (1 - up)); s.L *= 1 - fr * liner * .6 * line(dy - .30 - .22 * (dx - .9), 0, .07) * sm(.75, .95, dx) * sm(1.5, 1.05, dx)
    s.L *= 1 - fr * .30 * line(dy, .74 + .06 * dx, .10) * sm(-1.0, -.5, dx) * sm(1.05, .6, dx) + fr * .10 * line(dx, .35, .5) * line(dy, 1.0, .18)
    # brows, hair by hair
    t = (dx + 1.05) / 2.35; by = o.get('brow_y', 1.42) + o.get('brow_a', .16 if H.sex == 'f' else .05) * np.sin(np.clip(t, 0, 1) * 2.4) - o.get('brow_tilt', .0) * (1 - t) - .16 * np.clip(t - .62, 0, 1) * 1.6; th = o.get('brow_t', .13 if H.sex == 'f' else .2) * (1.05 - .7 * np.clip(t, 0, 1)); br = sm(th * 1.15, th * .55, np.abs(dy - by)) * sm(-.03, .06, t) * sm(1.05, .8, t) * fr
    hs = vnoise(np.stack([dx * 9 + dy * 7, dy * 3 - dx * 2, dx * 0], 1), 9); br = br * (.62 + .5 * hs); hi = P[:, 1] > c[1] + w * .8; s.brow = np.clip(br, 0, 1) * hi; s.G = np.where(hi, s.brow, 0); s.L *= 1 - .25 * s.brow
    # the lips
    lp = s.lip if 'lip' in s.at else 0 * x; m = sm(.18, .5, lp) * fr; s.G = np.where(hi, s.G, np.maximum(s.G, m * o.get('lips', .85 if H.sex == 'f' else .35))); my = f['mouth'][1]; mw = f['mw']
    s.L *= 1 - fr * .62 * line(P[:, 1], my + .0008 * np.cos(x / mw * 3), .0016) * sm(mw * 1.04, mw * .8, x); s.L *= 1 + fr * .22 * line(P[:, 1], my - .0085, .0035) * sm(mw * .6, 0, x) * m; s.L *= 1 - fr * .20 * line(P[:, 1], my - .0185, .005) * sm(mw * .7, .1 * mw, x)
    s.L *= 1 - .86 * sm(f['mouth'][2] - .008, f['mouth'][2] - .014, P[:, 2]) * sm(mw * 1.0, mw * .85, x) * sm(.017, .012, np.abs(P[:, 1] - my)); s.lit = np.ones(s.n) * .9
    # nose, cheeks, beard shadow
    nz = f['nose']; s.L *= 1 + fr * .13 * line(x, 0, .0055) * sm(nz[1] - .012, nz[1] + .006, P[:, 1]) * sm(c[1] + w * .9, c[1], P[:, 1]) * o.get('noselight', 1); s.L *= 1 - fr * .18 * line(P[:, 1], nz[1] - .012, .004) * sm(.022, .008, x)
    ck = np.hypot((x - c[0] * 1.32) / (w * 1.25), (P[:, 1] - (nz[1] + .006)) / (w * .85)); s.blush = np.exp(-ck ** 2) * fr
    if o.get('stubble'): st = sm(nz[1] + .004, my - .02, P[:, 1] + .02 * np.abs(x) / .06) * sm(-.02, .03, P[:, 2]) * (1 - m); s.L *= 1 - o['stubble'] * st * (.45 + .5 * vnoise(P * 700, 8))
    if o.get('mark'): o['mark'](s, dx, dy, x, P, f)


def eye(s):
    """the ball of an eye: the second colour is its iris"""
    c, r = s.o['c'], s.o['r']; g = s.o.get('gaze', np.array([0, -.03, 1.0])); g = g / np.linalg.norm(g); d = (s.P - c) / r; d /= np.linalg.norm(d, axis=1)[:, None]; a = np.arccos(np.clip(d @ g, -1, 1)); R = s.o.get('iris', .60); s.G = sm(R + .03, R - .03, a); an = np.arctan2(d[:, 1], d[:, 0]); fib = vnoise(np.stack([an * 7, a * 3, a * 0], 1), 4)
    ir = (.75 + .7 * fib) * (.55 + .95 * sm(.35, -.35, d[:, 1])) * (1 - .55 * line(a, R - .02, .07)); s.L = np.where(a < R + .03, ir, 1.0); pu = s.o.get('pupil', .26); s.L *= 1 - .96 * sm(pu + .04, pu - .03, a); s.L *= 1 - .42 * sm(-.02, .42, d[:, 1]) * (a > .0)
    for (x, y, q, k) in ((-.20, .26, .115, 3.6), (.17, -.20, .06, 1.6)): e = sm(q, q * .55, np.hypot(d[:, 0] - x, d[:, 1] - y)); s.L = s.L * (1 - e) + k * e; s.G *= 1 - e
    s.B = s.G * s.o.get('glow', 0); s.edge = 0; s.lit = .2; s.ao = .55


PAINT = dict(cloth=cloth, silk=silk, leather=leather, metal=metal, hair=hair, fur=fur, wood=wood, bone=bone, crystal=crystal, plain=plain, glow=glow, skin=skin, face=face, eye=eye)


def paint(hero, V, N, F, uv, at, pid, ao, curv, size):
    """the three sheets of the hero's texture"""
    tid = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3)); raster(uv.astype(np.float64), F.astype(np.int64), size, tid, bar); yy, xx = np.nonzero(tid >= 0); t = tid[yy, xx]; b = bar[yy, xx]; f = F[t]
    I = lambda A: (A[f] * (b[..., None] if A.ndim > 1 else b)).sum(1); P = I(V); n = I(N); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; pc = pid[t]
    H = np.zeros((size, size)); L = np.ones(len(t)); G = np.zeros(len(t)); B = np.zeros(len(t)); E = np.zeros(len(t)); T = np.ones(len(t)); A = np.ones(len(t)); o_ = I(ao); c_ = I(curv); hh = np.zeros(len(t)); at_ = {k: I(v) for k, v in at.items()}; at_['curv'] = c_
    for i, p in enumerate(hero.pieces):
        m = np.nonzero(pc == i)[0]
        if not len(m): continue
        s = Spots(P[m], n[m], {k: v[m] for k, v in at_.items()}, hero, p); PAINT[p.paint](s)
        if p.opt.get('extra'): p.opt['extra'](s)
        hh[m] = s.h; L[m] = s.L; G[m] = s.G; B[m] = s.B; E[m] = s.edge; T[m] = s.lit; A[m] = s.ao * p.opt.get('ao', 1)
        if p.opt.get('inside'): L[m] *= .55
    # the relief of it, lit from above and a little in front
    H[yy, xx] = hh; pd = np.full((size, size), -1); pd[yy, xx] = pc; X = np.zeros((size, size, 3)); X[yy, xx] = P; g = np.zeros((len(t), 3))
    for ax in (0, 1):
        a_, b_ = np.roll(pd, -1, ax), np.roll(pd, 1, ax); ok = (a_ == pd) & (b_ == pd); dh = (np.roll(H, -1, ax) - np.roll(H, 1, ax)); dX = np.roll(X, -1, ax) - np.roll(X, 1, ax); l2 = (dX ** 2).sum(2); ok &= (l2 > 1e-10) & (l2 < 6e-4); g += np.where(ok, dh / np.maximum(l2, 1e-10), 0)[yy, xx, None] * dX[yy, xx]
    key = np.array([.30, .78, .55]); key /= np.linalg.norm(key); nb = n - g * 1.0; nb /= np.linalg.norm(nb, axis=1)[:, None]; k0, k1 = n @ key, nb @ key
    lit = .60 + .50 * sm(-.8, .95, k1); rel = np.clip(1 + (k1 - k0) * 1.45, .4, 1.8); cv = np.clip(-c_ * 3.4, -1, 1); edge = 1 + E * (np.maximum(cv, 0) ** 1.4 * .55 + np.minimum(cv, 0) * .16)
    y = P[:, 1] / hero.body.tall; fall = .72 + .34 * sm(.02, .82, y); q = 1 + .07 * (fbm(P, 30, 77, 2) - .5) * 2; shade = 1 - A * (1 - np.clip(o_, 0, 1) ** 1.25) * .82
    out = L * (1 + (lit - 1) * T) * rel * edge * fall * q * shade
    S = np.zeros((3, size, size)); mask = np.zeros((size, size), bool); mask[yy, xx] = True; S[0][yy, xx] = np.clip(.5 * np.sqrt(np.maximum(out, 0)), 0, 1); S[1][yy, xx] = np.clip(G, 0, 1); S[2][yy, xx] = np.clip(B, 0, 1)
    idx = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True); return np.stack([a[idx[0], idx[1]] for a in S])
