"""The heroes' heads, drawn: a round skull over a small face that runs to a point, large eyes, a nose that is hardly there. The body's own head
is laid onto that shape corner by corner (so hair, hats and collars still find it), and the features are drawn on it: flat shapes, cut clean."""
import numpy as np
import mesh as M
from mesh import Piece, sheet, clip, norm, normals, smooth
from body import BI

Y = [0, .04, .10, .18, .27, .36, .45, .55, .66, .78, .88, .95, 1.0]
SHAPE = {'f': dict(w=[.040, .105, .185, .262, .318, .352, .372, .386, .386, .350, .272, .178, .02], f=[.330, .362, .376, .382, .388, .388, .384, .390, .388, .350, .272, .180, .02]),
         'm': dict(w=[.062, .135, .218, .288, .330, .354, .368, .378, .378, .345, .268, .175, .02], f=[.345, .372, .382, .386, .392, .390, .384, .392, .388, .350, .272, .180, .02])}
BACK = [.05, .09, .16, .25, .34, .41, .455, .475, .470, .425, .325, .215, .02]


class Head:
    """jaw: how broad below the cheeks (1 as drawn), chin: how long; eye: how large the eyes are, eyey, eyex: where; nose: how far it stands out"""
    def __init__(self, body, jaw=1.0, chin=0.0, cheek=1.0, eye=1.0, eyey=.405, eyex=.180, nose=1.0, wide=1.0, brow=0.0):
        b = self.b = body; B = b.B; V = b.V; self.sex = b.sex; q = SHAPE[b.sex]; y = np.array(Y); jw = 1 + (jaw - 1) * np.interp(y, [0, .1, .25, .45], [1, 1, .8, 0]) + (cheek - 1) * np.exp(-((y - .34) / .12) ** 2); self.kw = np.array(q['w']) * jw * wide; self.kf = np.array(q['f']) + chin * .02 * np.interp(y, [0, .12], [1, 0]) + brow * .012 * np.exp(-((y - .56) / .06) ** 2); self.kb = np.array(BACK); self.nose = nose
        hd = [i for i, n in enumerate(B.bn) if b._under(n, 'head')]; self.hw = B.W[:, hd].sum(1); used = np.isin(np.arange(len(V)), np.unique(B.groups['body'])); m = used & (self.hw > .5); self.m = m
        tm = lambda n: (lambda d, t: (d.__setitem__(t[0], np.linalg.norm(t[1], axis=1)), d)[1])(np.zeros(len(V)), B.target(n)); ch = tm('chin/chin-prominent-incr'); ch /= ch.max(); eL = V[np.unique(B.groups['helper-l-eye'])].mean(0); er = np.linalg.norm(V[np.unique(B.groups['helper-l-eye'])] - eL, axis=1).mean()
        up = tm('mouth/mouth-upperlip-volume-incr') + tm('mouth/mouth-lowerlip-volume-incr'); my = V[up > .3 * up.max(), 1].mean(); cy = (V[ch > .8, 1]).min(); top = V[m, 1].max(); self.H = H = top - cy; self.y0 = cy; mid = m & (np.abs(V[:, 1] - eL[1]) < .03 * H * 3); self.z0 = (V[mid, 2].max() + V[mid, 2].min()) / 2 + .01 * H
        nz = m & (np.abs(V[:, 0]) < .012) & (V[:, 1] < eL[1]) & (V[:, 1] > my); ny = V[nz][np.argmax(V[nz, 2]), 1] - .018 * H
        self.eye = np.array([eyex, eyey]); self.src = [cy - .5 * H, cy, my, ny, eL[1], eL[1] + er * 1.25, top]; self.dst = [-.5, 0, .165, .262, eyey, .56, 1.0]
        self.hx = (.098 if b.sex == 'f' else .088) * eye; self.hu = (.083 if b.sex == 'f' else .055) * eye; self.hl = (.060 if b.sex == 'f' else .040) * eye
        # ---- lay the head onto the shape
        P = V.copy(); yn = np.interp(V[:, 1], self.src, self.dst); a = np.arctan2(V[:, 0], V[:, 2] - self.z0); S = self.at(a, yn); ear = tm('ears/l-ear-scale-incr') + tm('ears/r-ear-scale-incr'); ear = np.clip(ear / ear.max() * 2.2, 0, 1); N = np.zeros_like(V)
        for s in (1, -1):
            e = (ear > .25) & (V[:, 0] * s > 0); c = V[e].mean(0); ce = self.at(np.arctan2(c[0], c[2] - self.z0), np.array(.385)); ce = ce + np.array([s * .012, 0, -.006]) * (H / .3); q = (V[:, 0] * s > 0)[:, None] * ear[:, None]; S = S * (1 - q) + (ce + (V - c) * [1.0, 1.0, 1.0]) * q
        w = np.clip((self.hw - .25) / .6, 0, 1); w = (w * w * (3 - 2 * w))[:, None]; b.V = P * (1 - w) + S * w; self.ear = ear
        u = np.unique(B.groups['body']); inv = np.zeros(len(V), int); inv[u] = np.arange(len(u)); F = inv[M.tris(B.groups['body'])]; pin = (w[u, 0] < .02) | (w[u, 0] > .98); b.V[u] = smooth(b.V[u], F, 10, .5, pin)       # (the seam between the two, eased)
        self.face = (self.hw > .85) & (ear < .1)

    def prof(self, y): y = np.asarray(y, float); return np.interp(y, Y, self.kw), np.interp(y, Y, self.kf), np.interp(y, Y, self.kb)

    def at(self, a, y):
        a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float)); w, f, b = self.prof(y); s, c = np.sin(a), np.cos(a); n = np.where(c > 0, 2.35, 2.0); r = (np.abs(s / w) ** n + np.abs(c / np.where(c > 0, f, b)) ** n) ** (-1 / n); x, z = r * s, r * c; z = z + self.bump(x, y) * (c > 0); return np.stack([x * self.H, self.y0 + y * self.H, self.z0 + z * self.H], -1)

    def bump(self, x, y): d = y - .272; return self.nose * .044 * np.exp(-(x / .021) ** 2) * np.exp(-(d / np.where(d > 0, .062, .020)) ** 2) + .010 * np.exp(-(x / .05) ** 2 - ((y - .150) / .022) ** 2) - .010 * np.exp(-((np.abs(x) - self.eye[0]) / .07) ** 2 - ((y - self.eye[1]) / .06) ** 2)

    def on(self, x, y, off=0.0):
        """the face at x across and y up (both in heads): a point `off` in front of it, and which way it faces"""
        def P(x, y): w, f, _ = self.prof(y); z = f * np.maximum(1 - np.abs(x / w) ** 2.35, .02) ** (1 / 2.35) + self.bump(x, y); return np.stack([x * self.H, self.y0 + y * self.H, self.z0 + z * self.H], -1)
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); p = P(x, y); e = .004; n = norm(np.cross(P(x + e, y) - P(x - e, y), P(x, y + e) - P(x, y - e))); return p + n * off, n

    def normals(self, N):
        """the way the head faces for the light: rounder and plainer than it is, so that light falls on it in one clean shape"""
        V = self.b.V; c = np.array([0, self.y0 + .50 * self.H, self.z0 - .02 * self.H]); e = norm((V - c) / (np.array([.40, .56, .42]) * self.H) ** 2); w = np.clip((self.hw - .5) / .4, 0, 1) * (1 - self.ear); return norm(N * (1 - w[:, None]) + e * w[:, None])


def patch(f, h, field, x0, x1, y0, y1, nx, ny, off, a, b=None, wa='eye', wb='eye', paint='plain', side=1, **opt):
    """a drawing laid on the face: what of a rectangle of it (in heads) field(x, y) is above 0 on"""
    X, Y_ = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y1, y0, ny)); P, N = h.on(X * side, Y_, off); p = sheet(P, f.w('head', n=nx * ny), a=a, b=b, wa=wa, wb=wb, paint=paint, res=opt.pop('res', 3.0) * .4, guide=not opt.get('glow'), **opt); p.N = N.reshape(-1, 3);       # (guide: it shows the painter where to paint, and is not there when that is done)
    p.at['dx'] = X.ravel(); p.at['dy'] = Y_.ravel(); 
    if (normals(p.V, p.F) * p.N).sum() < 0: p.flip()
    q = clip(p, field(p.at['dx'], p.at['dy'])); return f.add(M.thin(q, opt.get('keep', .22)))


def eyes(f, iris='eye', white='#f7f2ef', tilt=.10, open_=1.0, lash=1.0, low=1.0, look=(0.0, 0.0), wing=1.0, pupil=1.0, ink='#1c1216', crease=True, sleepy=0.0, glow=0.0, slit=False, round_=0.0):
    """the eyes. tilt: how far the outer corner is lifted; open_: how wide; lash, wing: how heavy the line over them, how far it runs out; sleepy: how far the lid comes down flat"""
    h = f.head; ex, ey = h.eye; hx, hu, hl = h.hx, h.hu * open_, h.hl * (.55 + .45 * open_); T = tilt * hx; tl = .20 * h.hu * lash * (1.0 if f.sex == 'f' else .95)
    up = lambda X: hu * np.maximum(1 - np.abs(X * .985) ** (2.3 - round_ * .3), 0) ** .52 * (1 + .10 * X) * (1 - sleepy * .45) - sleepy * .02 * X + T * X; lo = lambda X: -hl * np.maximum(1 - np.abs(X) ** 2.7, 0) ** .62 * (1 - .10 * X) + T * X * .75
    th = lambda X: tl * np.interp(X, [-1.05, -.8, -.1, .6, 1.0, 1.3], [.25, .55, .95, 1.25, 1.35, .15])
    for k in (1, -1):
        def fld(x, y):
            X, Z = (x - ex) / hx, y - ey; w = np.minimum(up(X) - Z, Z - lo(X)); w = np.where(np.abs(X) < 1, w, -.01 - np.abs(np.abs(X) - 1) * .02); ls = np.minimum(up(np.clip(X, -1, 1)) + th(X) + np.maximum(X - 1, 0) * hx * (.55 * wing) - Z, Z - (up(np.clip(X, -1, 1)) - .012 * hx + np.maximum(X - 1, 0) * hx * (.30 * wing))); ls = np.minimum(ls, np.minimum(X + 1.06, 1 + .30 * wing - X) * hx * .5); bl = np.minimum(Z - (lo(X) - .070 * h.hu * low), lo(X) + .004 - Z); bl = np.minimum(bl, np.minimum(X - (-.35 if f.sex == 'f' else .1), 1.0 - X) * .02); cr = np.minimum(.0042 - np.abs(Z - (up(np.clip(X * .92, -1, 1)) + th(X) * .8 + .030)), np.minimum(X + .55, .95 - X) * .02) if crease else -1
            return np.maximum.reduce([w, ls, bl, cr * np.ones_like(w)])
        def pt(s):
            X, Z = (s.dx - ex) / hx, s.dy - ey; white_ = (Z < up(X) + .0) & (Z > lo(X)) & (np.abs(X) < 1); ix, iy = X * 1.0 - (.02 + look[0] * k), (Z - (hu - hl) * .5 * .55 - look[1] * hu) / ((hu + hl) * .5); rx, ry = (.62 if f.sex == 'f' else .55), (1.04 if f.sex == 'f' else 1.10); r = np.hypot(ix / rx, iy / ry); ir = (r < 1) & white_; g = np.clip(iy / ry * .5 + .5, 0, 1); s.L[:] = .012; shade = Z > up(X) - .24 * hu - .10 * hu * X; s.L[white_] = np.where(shade, .62, 1.0)[white_]
            c = np.where(r > .87, .16, np.where(g > .62, .30, np.where(g > .40, .62, 1.05))); c = np.where((g < .30) & (r < .80), 1.75, c); pu = np.hypot(ix / (rx * (.34 if not slit else .12) * pupil), (iy - .05) / (ry * .44 * pupil)) < 1; c = np.where(pu, .05, c); s.L[ir] = c[ir]; s.G[ir] = 1
            hi = (np.hypot((ix * k + .20) / .20, (iy - .44) / .27) < 1) & white_; h2 = (np.hypot((ix * k - .22) / .10, (iy + .48) / .13) < 1) & white_; s.L[hi | h2] = 1.12; s.G[hi | h2] = 0; s.edge = 0; s.lit = 0; s.ao = 0; s.B[ir & ~hi] = glow
        patch(f, h, fld, ex - hx * 1.12, ex + hx * (1.10 + .32 * wing), ey - hl * 1.35 - .02, ey + hu * 1.75 + .03, 46, 40, .0022, white, iris, paint='plain', extra=pt, side=k)


def brows(f, a='hair-0.35', y=.0, tilt=0.0, arch=.5, thick=1.0, len_=1.0, inner=1.0):
    """tilt: above 0 drawn down at the nose (stern), below it worried"""
    h = f.head; ex, ey = h.eye; hx = h.hx; y0 = ey + h.hu * 1.0 + (.085 if f.sex == 'f' else .066) + y; t = (.0085 if f.sex == 'f' else .0140) * thick
    def fld(x, y): X = (x - ex) / hx / len_; c = y0 + arch * .020 * np.cos(np.clip(X - .25, -1.6, 1.6) * 1.2) - tilt * .030 * (1 - np.clip((X + 1.1) / 1.6, 0, 1)) - .010 * np.maximum(X - .3, 0); w = t * np.interp(X, [-1.18, -1.0, -.5, .4, 1.25], [.55, 1.0, 1.1, .8, .05]); return np.minimum(w - np.abs(y - c), np.minimum(X + 1.15, 1.25 - X) * .05)
    for k in (1, -1): patch(f, h, fld, ex - hx * 1.3, ex + hx * 1.35, y0 - .06, y0 + .055, 34, 20, .0030, a, wa='plain', wb='plain', side=k, res=1.0)


def mouth(f, w=.050, smile=.4, open_=0.0, lip=None, y=.0, line='#6e2a30', side=0.0, teeth=False, fang=0, full=1.0, thick=1.0):
    """open_: how far it is open; lip: the colour of lips, if they are painted"""
    h = f.head; my = .158 + y; c = lambda X: my + smile * .016 * (X * X - .35) + side * .010 * X; sw = lambda X, p=.6: np.maximum(1 - X * X, 0) ** p
    if lip:
        U = lambda X: c(X) + full * (.0175 * sw(X, .8) - .006 * np.exp(-(X / .22) ** 2)); D = lambda X: c(X) - open_ * .5 * sw(X) - full * .0215 * sw(X, .75)
        def pt(s): X = s.dx / w; s.L[s.dy < c(X) - .002] *= 1.0; s.L[s.dy > c(X)] *= .80; q = np.hypot((X - .12) / .34, (s.dy - (c(X) - open_ * .5 - .0125 * full)) / .0042) < 1; s.L[q] *= 1.55; s.ao = 0
        patch(f, h, lambda x, q: np.where(np.abs(x / w) < 1, np.minimum(U(x / w) - q, q - D(x / w)), -.01), -w * 1.05, w * 1.05, my - .05, my + .04, 26, 26, .0024, lip, wa='plain', wb='plain', extra=pt, res=2.0)
    t = .0042 * thick
    if open_ > 0:
        o = open_
        def pt(s): X = s.dx / w; v = (c(X) - s.dy) / o; s.L[:] = .55; s.G[:] = 0; tt = teeth and (v < .30); s.L[v > .62] = 1.5; s.G[tt] = 1; s.L[tt] = 1; e = np.minimum(c(X) + .001 - s.dy, s.dy - (c(X) - o * sw(X, .55))) < .0035; s.G[e] = 0; s.L[e] = .25; s.ao = 0
        patch(f, h, lambda x, q: np.where(np.abs(x / w) < 1, np.minimum(c(x / w) + .002 - q, q - (c(x / w) - o * sw(x / w, .55))), -.01), -w * 1.05, w * 1.05, my - .02 - o, my + .03, 28, 26, .0032, '#a8424a', '#fffaf4', wa='plain', wb='plain', extra=pt, res=2.4)
    else: patch(f, h, lambda x, q: np.where(np.abs(x / w) < 1.0, t * (.45 + .55 * sw(x / w, .5)) - np.abs(q - c(x / w)), -.01), -w * 1.05, w * 1.05, my - .03, my + .03, 28, 22, .0032, line, wa='plain', wb='plain', res=1.0)
    for k in ((1, -1) if fang == 2 else (1,) if fang else ()): patch(f, h, lambda x, q, k=k: np.minimum(c(x / w) - q, .010 * (1 - np.abs(x - k * w * .5) / .007) - (c(x / w) - q)), -w, w, my - .03, my + .02, 40, 24, .0036, '#fffaf4', wa='plain', wb='plain', res=1.0)


def drawface(s):
    """the skin of the face: a flush on the cheeks, the least line for a nose, no shade but what hair and hat throw"""
    h = s.hero.head; o = s.o; x, y, z = s.P[:, 0] / h.H, (s.P[:, 1] - h.y0) / h.H, s.P[:, 2]; fr = np.clip((s.N[:, 2] - .15) / .3, 0, 1) * (y > .02) * (y < .8); d = np.hypot((np.abs(x) - .215) / .075, (y - .245) / .034); s.G = np.clip(1.25 - d, 0, 1) * fr * o.get('blush', .5 if s.hero.sex == 'f' else .18) * .8
    if o.get('blush', 1) > .3 and s.hero.sex == 'f': q = np.abs(((x * np.sign(x) - .215) * 1.0 + (y - .245) * .55) * 62 % 1 - .5) < .13; s.L *= 1 - .16 * (q & (d < .72)) * fr
    n = np.hypot((x - .010) / .011, (y - .2525) / .0052) < 1; s.L *= 1 - .42 * n * fr; n2 = (np.abs(x - .019 - (y - .27) * .10) < .0028) & (y > .262) & (y < .300); s.L *= 1 - .20 * n2 * fr * (1 if s.hero.sex == 'm' else .5); s.shade = .16; s.lit = .35; s.ao = .55; s.edge = 0
    if o.get('mark'): o['mark'](s, x, y, fr)


def head(f, **k):
    """gives a figure its drawn head: before anything is cut from it"""
    b = f.body; f.head = h = Head(b, **k); f.skin.__init__(b, f.skin.W.shape[1]); f.skin.N = h.normals(f.skin.N); e = np.array([h.eye[0] * h.H, h.y0 + h.eye[1] * h.H, h.z0 + .36 * h.H]); f.face.update(eye=e, ew=h.H * .085, er=h.H * .08, mouth=np.array([0, h.y0 + .16 * h.H, h.z0 + .38 * h.H]), mw=.05 * h.H, nose=np.array([0, h.y0 + .27 * h.H, h.z0 + .43 * h.H])); return h
