"""What the heroes carry. Each thing is built in the frame of the bone that holds it (wpnR, wpnL: the grip at 0, y along the blade, the flat of it
toward z) and stands apart from the body while it is painted, on a picture of its own; in the game it is of one skin with the hero.
ARMS[key](f): builds them; SAYA[key]: what the painter is told of them."""
from kit import *

UP = np.eye(3)                                                             # as it is held: y up, its flat toward us
SHIELD = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)               # a shield on a forearm: its face is -y, its top z
BOW = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float)                  # a bow: it lies in y and z
GUN = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)                  # a gun lies along z: its muzzle to the right


class Grip:
    """the bone, and where it stands to be painted (x: how far to the side)"""
    def __init__(self, f, side, x, y=1.0, lay=UP):
        self.f, self.b = f, 'wpn' + side; self.P = np.array([x, y, 0.0]); self.R = lay
        if self.b not in f.bones: f.bones.append(self.b)
        f.P[self.b] = self.P; f.body.R[self.b] = lay
    def put(self, v): return self.P + np.asarray(v, float) @ self.R.T
    def w(self, n): return self.f.w(self.b, n=n)
    # ---- the makings of a weapon, in its own frame
    def cord(self, pts, r, a='trim', wa='gold', n=10, steps=14, up=None, **o): return cord(self.f, [self.put(p) for p in pts], r, self.b, a, wa, n, steps, up=None if up is None else self.R @ np.asarray(up, float), **o)
    def ball(self, at, r, a='trim', wa='gold', n=14, s=(1, 1, 1), **o):
        m = n // 2 + 1; T = np.linspace(0, np.pi, m); A = np.arange(n) / n * 2 * np.pi; G = np.stack([np.stack([np.sin(t) * np.sin(A) * s[0], np.full(n, np.cos(t)) * s[1], np.sin(t) * np.cos(A) * s[2]], 1) for t in T]) * r + np.asarray(at); return self._sheet(G, at, a, wa, wrap=True, **o)
    def ring(self, at, R, r, a='trim', wa='gold', up=(0, 1, 0), n=26, m=7, **o): return tor(self.f, self.put(at), R, r, self.b, a, wa, self.R @ np.asarray(up, float), n, m, **o)
    def gem(self, at, r, a='glow', out=(0, 0, 1), setting='trim', tall=1.0, **o): return gem(self.f, self.put(at), r, self.b, self.R @ np.asarray(out, float), a, setting, tall=tall, **o)
    def box(self, at, size, a='metal', wa='metal', X=(1, 0, 0), Y=(0, 1, 0), Z=(0, 0, 1), **o): R = self.R; return box(self.f, self.put(at), R @ np.asarray(X, float), R @ np.asarray(Y, float), R @ np.asarray(Z, float), size, a, self.b, wa=wa, **o)
    def _sheet(self, G, c, a, wa, wrap=False, **o):
        G = np.asarray(G, float); S = G.shape; V = self.put(G.reshape(-1, 3)).reshape(S); p = sheet(V, self.w(S[0] * S[1]), wrap=wrap, a=a, wa=wa, paint=o.pop('paint', {'gold': 'metal'}.get(wa, wa)), **o); c = self.put(c)
        if (normals(p.V, p.F) * (p.V - c)).sum() < 0: p.flip()
        return self.f.add(p)
    def turned(self, pr, a='trim', wa='gold', at=(0, 0, 0), ax='y', n=18, **o):
        """turned on a lathe: pr: [(how far along, how thick)]"""
        A = np.arange(n) / n * 2 * np.pi; X = {'y': lambda h, r: np.stack([np.sin(A) * r, np.full(n, h), np.cos(A) * r], 1), 'z': lambda h, r: np.stack([np.sin(A) * r, np.cos(A) * r, np.full(n, h)], 1), 'x': lambda h, r: np.stack([np.full(n, h), np.sin(A) * r, np.cos(A) * r], 1)}[ax]; hs = [h for h, _ in pr]; m = {'y': 1, 'z': 2, 'x': 0}[ax]; c = np.array(at, float); c[m] += (min(hs) + max(hs)) / 2
        return self._sheet(np.array([X(h, r) + np.asarray(at, float) for h, r in pr]), c, a, wa, wrap=True, **o)
    def blade(self, path, wl, wr, th, a='blade', b=None, wa='metal', wb=None, n=26, z=(0, 0, 1), bev=.55, trim=.012, fuller=0, **o):
        """a flat blade along a path in the plane across z: wl(t), wr(t): how far its two edges stand from the path; th(t): how thick; b: the colour of its edge"""
        P = curve(path, n); t = np.linspace(0, 1, n); T = norm(np.gradient(P, axis=0)); Z = np.asarray(z, float); X = norm(np.cross(T, Z)); L, R_, H = (np.maximum(np.array([q(v) for v in t]) if callable(q) else np.full(n, float(q)), .0006) for q in (wl, wr, th)); C = []; hd = []
        for (s, h, e) in ((-1, 0, 0), (-1, 1, 1), (0, 1 - fuller, 2), (1, 1, 1), (1, 0, 0), (1, -1, 1), (0, fuller - 1, 2), (-1, -1, 1)): w = np.where(s < 0, L, R_) * (1 if e == 0 else bev if e == 1 else 0); C.append(P + X * (s * w)[:, None] + Z * (h * H)[:, None]); hd.append((np.where(s <= 0, L, R_) - w))
        G = np.stack(C, 1); m = G.shape[1]; V = self.put(G.reshape(-1, 3)); p = sheet(V.reshape(G.shape), self.w(n * m), wrap=True, a=a, b=b, wa=wa, wb=wb, paint=o.pop('paint', {'gold': 'metal'}.get(wa, wa)), trim=trim if b else 0, **o); p.at['hd'] = np.stack(hd, 1).ravel(); Pw = np.repeat(self.put(P), m, 0)
        if (normals(p.V, p.F) * (p.V - Pw)).sum() < 0: p.flip()
        return self.f.add(p)
    def wrap(self, y0, y1, r, a='leather', k=9, ax='y', wa='leather', tilt=.35):
        """a grip bound round with cord or strap"""
        q = np.linspace(y0, y1, k); u = {'y': (tilt, 1, .1), 'z': (tilt, .1, 1)}[ax]; [self.ring((0, y, 0) if ax == 'y' else (0, 0, y), r, abs(y1 - y0) / k * .52, a if i % 2 else a + '-0.12', wa, u, 14, 6, paint=wa) for i, y in enumerate(q)]


ip = lambda t, *k: float(np.interp(t, k[0::2], k[1::2]))


def bram(f):
    W = Grip(f, 'R', -2.05, .55); W.turned([(-.17, .001), (-.165, .030), (-.13, .036), (-.10, .022), (.42, .021), (.44, .036), (.47, .036), (.48, .05), (.52, .052)], 'trim', 'gold'); W.wrap(-.09, .16, .0225, 'leather', 10); W.turned([(.17, .024), (.41, .024)], 'wood', 'wood')
    W.turned([(.49, .05), (.53, .075), (.62, .085), (.71, .075), (.75, .045), (.80, .028), (.88, .001)], 'metal', 'metal'); [W.ring((0, y, 0), r, .010, 'trim', 'gold') for y, r in ((.515, .066), (.725, .066))]
    for i in range(6):
        a = i / 6 * 2 * np.pi; o = np.array([np.sin(a), 0, np.cos(a)]); s = np.array([np.cos(a), 0, -np.sin(a)]); W.blade([o * .070 + [0, .50, 0], o * .105 + [0, .62, 0], o * .070 + [0, .74, 0]], lambda t: .095 * np.sin(np.pi * t) ** .7 + .004, lambda t: .004, lambda t: .013, 'metal+0.2', 'trim', n=13, z=s, trim=.010)
    W.gem((0, -.150, .030), .013, 'glow')
    L = Grip(f, 'L', -1.38, .95, SHIELD); U = np.linspace(-1, 1, 15); T = np.linspace(-1, 1, 21)
    def face(u, t, k=1.0, d=0): w = (.300 * np.clip(1 - .16 * np.maximum(t, 0) ** 3 - .62 * np.maximum(-t, 0) ** 3.2, 0, 1)) * k; return [u * w, -.05 - .085 * (1 - u * u) - d, .04 + .42 * t * k]
    p = L._sheet([[face(u, t) for u in U] for t in T[::-1]], (0, .3, .04), 'body', 'metal', b='trim', wb='gold', trim=.030); hem_dist(p, None); q = p.copy(); L.f.add(lining(p, .012, 'leather')); lip(p, .014, .004)
    E_ = [face(u, 1) for u in U] + [face(1, t) for t in T[::-1][1:]] + [face(u, -1) for u in U[::-1][1:]] + [face(-1, t) for t in T[1:]]; L.cord(E_, .020, 'trim', 'gold', 8, 72)
    L.turned([(-.215, .001), (-.205, .035), (-.185, .070), (-.150, .092), (-.130, .098)], 'trim', 'gold', (0, 0, .06), n=22); L.gem((0, -.212, .06), .032, 'glow', (0, -1, 0))
    for a in np.arange(8) / 8 * 2 * np.pi: d = np.array([np.sin(a), 0, np.cos(a)]); l = .25 if abs(d[2]) > .9 else .17 if abs(d[0]) > .9 else .19; e = np.array([0, 0, .06]) + d * l; e[1] = -.05 - .088 * (1 - (e[0] / .3) ** 2); s = np.array([0, 0, .06]) + d * .09; s[1] = -.135; L.cord([s, (s + e) / 2 + [0, -.012, 0], e], .017, 'trim', 'gold', 6, 8, flat=.6, up=[0, 1, 0], taper=lambda t: 1.1 - t)


def thorn(f):
    W = Grip(f, 'R', -1.35, .65); W.turned([(-.15, .001), (-.145, .032), (-.11, .036), (-.09, .024), (.18, .024), (.20, .040), (.235, .040), (.25, .02)], 'metal', 'metal'); W.wrap(-.08, .17, .0265, 'leather', 10); W.ring((0, .275, 0), .038, .011, 'metal', 'metal', (0, 0, 1), 16)
    for i in range(4): W.ring((0, .335 + i * .070, 0), .036, .0115, 'metal' if i % 2 else 'metal-0.15', 'metal', (1, 0, 0) if i % 2 == 0 else (0, 0, 1), 16, sx=1.0)
    W.ring((0, .610, 0), .038, .013, 'metal', 'metal', (0, 0, 1), 16); hk = [[0, .64, 0], [.03, .76, 0], [.02, .92, 0], [-.10, 1.02, 0], [-.24, .97, 0], [-.30, .83, 0], [-.25, .70, 0]]
    W.blade(hk, lambda t: ip(t, 0, .030, .5, .062, .85, .040, 1, .001), lambda t: ip(t, 0, .026, .5, .040, .85, .028, 1, .001), lambda t: ip(t, 0, .024, .5, .026, 1, .004), 'metal+0.1', 'metal+0.45', n=34, trim=.016)
    W.blade([[-.262, .745, 0], [-.205, .795, 0], [-.150, .800, 0]], lambda t: .020 * (1 - t), lambda t: .020 * (1 - t), lambda t: .014 * (1 - t) + .001, 'metal+0.1', 'metal+0.45', n=9, trim=.008)
    [W.cord([[x, y, 0], [x + dx, y + dy, 0]], .024, 'metal+0.3', 'metal', 8, 6, taper=lambda t: 1 - .98 * t) for x, y, dx, dy in ((.050, .80, .10, .03), (.045, .94, .10, .09), (-.06, 1.05, .01, .13), (-.21, 1.03, -.07, .10))]; W.wrap(.655, .735, .031, 'leather', 4)


def kaela(f):
    W = Grip(f, 'R', -1.35, .45); W.turned([(-.30, .001), (-.29, .026), (-.26, .034), (-.235, .020), (.02, .018), (.05, .026)], 'trim', 'gold'); W.wrap(-.225, .02, .0195, 'boot', 12); W.gem((0, -.262, .026), .017, 'glow')
    for k in (1, -1): W.blade([[k * .01, .065, 0], [k * .12, .070, 0], [k * .215, .125, 0], [k * .235, .215, 0]], lambda t: .034 * (1 - t) + .001, lambda t: .034 * (1 - t) + .001, lambda t: .026 * (1 - .8 * t), 'trim', 'trim+0.35', 'gold', 'gold', n=16, trim=.010)
    W.box((0, .075, 0), (.11, .075, .070), 'trim', 'gold'); W.gem((0, .078, .030), .026, 'glow')
    W.blade([[0, .10, 0], [0, .55, 0], [0, 1.02, 0], [.015, 1.38, 0]], lambda t: ip(t, 0, .060, .08, .088, .2, .072, .62, .084, .80, .098, .90, .070, 1, .001), lambda t: ip(t, 0, .060, .08, .088, .2, .072, .62, .084, .80, .086, .90, .052, 1, .001), lambda t: ip(t, 0, .022, .8, .015, 1, .002), 'blade', 'edge', n=40, trim=.022, fuller=.35)
    for i in range(7): y = .20 + i * .135; W.blade([[-.020 * (-1) ** i, y, 0], [.010 * (-1) ** i, y + .06, 0], [-.008 * (-1) ** i, y + .125, 0]], .009, .009, lambda t: .0175 - .0007 * i, 'glow', None, 'glow', n=7, paint='glow', glow=.95)
    for k in (1, -1): W.blade([[k * .070, .14, 0], [k * .130, .20, 0], [k * .150, .30, 0]], lambda t: .026 * (1 - t) + .001, lambda t: .026 * (1 - t) + .001, .010, 'blade+0.05', 'edge', n=9, trim=.008)


def rook(f):
    W = Grip(f, 'R', -1.45, .45); W.turned([(-.30, .001), (-.29, .034), (-.25, .040), (-.23, .028), (.66, .030)], 'wood', 'wood'); W.wrap(-.21, .08, .0315, 'leather', 12); W.turned([(-.31, .001), (-.30, .038), (-.24, .043), (-.225, .030)], 'trim', 'metal'); [W.turned([(y, .034), (y + .008, .041), (y + .040, .041), (y + .048, .034)], 'trim', 'metal') for y in (.14, .40, .62)]
    W.box((0, .84, 0), (.40, .27, .27), 'metal', 'metal', bev=.18); [W.box((k * .215, .84, 0), (.095, .315, .315), 'metal+0.12', 'metal', b='trim', wb='gold') for k in (1, -1)]; [W.box((k * .150, .84, 0), (.040, .335, .335), 'trim', 'gold') for k in (1, -1)]
    for k in (1, -1): [W.cord([[k * .255, .84 + y, z], [k * .335, .84 + y, z]], .036, 'metal+0.3', 'metal', 6, 4, taper=lambda t: 1 - .97 * t) for y, z in ((.09, .09), (-.09, .09), (.09, -.09), (-.09, -.09), (0, 0))]
    W.turned([(.96, .055), (.99, .060), (1.02, .040), (1.14, .001)], 'metal+0.25', 'metal'); [W.gem((0, .84, z), .058, 'glow', (0, 0, np.sign(z))) for z in (.130, -.130)]


def vex(f):
    for side, x in (('R', -1.60), ('L', -1.25)):
        W = Grip(f, side, x, .75); k = -1 if side == 'R' else 1; W.turned([(-.115, .001), (-.108, .020), (-.085, .024), (-.070, .015), (.055, .015), (.07, .022)], 'trim', 'metal'); W.wrap(-.065, .055, .0165, 'dark', 8); W.gem((0, -.090, .016), .011, 'glow')
        for q in (1, -1): W.blade([[0, .078, 0], [q * .055, .080, 0], [q * .095, .118 if q == k else .050, 0]], lambda t: .017 * (1 - t) + .001, lambda t: .017 * (1 - t) + .001, .011, 'trim', 'trim+0.4', 'metal', n=9, trim=.006)
        W.blade([[0, .080, 0], [k * .012, .25, 0], [0, .42, 0], [-k * .055, .60, 0]], lambda t: ip(t, 0, .026, .3, .036, .7, .032, 1, .001) * (1.15 if k > 0 else .8), lambda t: ip(t, 0, .026, .3, .036, .7, .032, 1, .001) * (.8 if k > 0 else 1.15), lambda t: ip(t, 0, .011, 1, .002), '#57506e', 'glow', wb='crystal', n=24, trim=.010, fuller=.3)
        W.blade([[-k * .030, .20, 0], [-k * .062, .235, 0], [-k * .080, .30, 0]], lambda t: .014 * (1 - t) + .001, lambda t: .014 * (1 - t) + .001, .007, '#57506e', 'glow', wb='crystal', n=7, trim=.005); W.gem((0, .085, .012), .015, 'glow')


def tavi(f):
    for side, x in (('R', -1.95), ('L', -1.30)):
        W = Grip(f, side, x, 1.0); C = np.array([0, .06, 0]); A = np.linspace(0, 2 * np.pi, 41); W.cord([[0, -.150, 0], [0, .27, 0]], .017, 'leather', 'leather', 10, 6); W.wrap(-.02, .14, .0185, 'leather', 7); [W.turned([(y - .018, .014), (y - .010, .023), (y + .010, .023), (y + .018, .014)], 'trim', 'gold') for y in (-.055, .175)]
        P = [C + [np.sin(a) * .215, np.cos(a) * .215, 0] for a in A]; T = norm(np.gradient(np.array(P), axis=0)); Z = np.array([0, 0, 1.0]); X = -norm(np.cross(T, Z)); Q = np.array(P); X[0] = X[-1] = [0, -1, 0] if X[0][1] < 0 else [0, 1, 0]; o = norm(Q - C); hd = []
        G = np.stack([Q + o * .052, Q + o * .012 + Z * .010, Q - o * .018 + Z * .013, Q - o * .032, Q - o * .018 - Z * .013, Q + o * .012 - Z * .010], 1); V = W.put(G.reshape(-1, 3)).reshape(G.shape); p = sheet(V, W.w(G.shape[0] * 6), wrap=True, a='metal', b='trim', wa='metal', wb='gold', paint='metal', trim=.018); p.at['hd'] = np.tile([.09, .05, .02, 0, .02, .05], 41).astype(float); Pw = np.repeat(W.put(Q), 6, 0)
        if (normals(p.V, p.F) * (p.V - Pw)).sum() < 0: p.flip()
        f.add(p)
        for i in range(3): a = i / 3 * 2 * np.pi + (0 if side == 'R' else np.pi); d = np.array([np.sin(a), np.cos(a), 0]); s = np.array([d[1], -d[0], 0]); W.blade([C + d * .225, C + d * .30 + s * .010, C + d * .375 + s * .055], lambda t: .046 * (1 - t) ** .8 + .001, lambda t: .046 * (1 - t) ** .8 + .001, lambda t: .012 * (1 - t) + .001, 'metal+0.1', 'trim', wb='gold', n=10, trim=.008); W.gem(C + d * .214 + [0, 0, .012], .014, 'glow')


def lyra(f):
    W = Grip(f, 'R', -1.45, .60); W.turned([(-.80, .001), (-.70, .026), (-.60, .032), (-.58, .024), (.30, .021), (.32, .036), (.37, .038), (.39, .024)], 'dark', 'wood'); W.turned([(-.80, .001), (-.68, .030), (-.60, .034)], 'crystal', 'crystal', paint='crystal', glow=.25); [W.turned([(y - .022, .024), (y - .012, .035), (y + .012, .035), (y + .022, .024)], 'trim', 'metal') for y in (-.56, -.14, .18, .35)]; W.wrap(-.10, .15, .0225, 'cape', 9)
    W.cord([[0, .36, 0], [0, .62, 0], [0, .88, 0], [0, 1.02, 0]], .034, 'crystal', 'crystal', 7, 9, taper=lambda t: 1 + .35 * np.sin(t * 9) ** 2, paint='crystal', glow=.35)
    for i, (y, a, l) in enumerate(((.42, .5, .15), (.50, -.6, .17), (.60, .55, .18), (.70, -.45, .19), (.80, .5, .17), (.88, -.6, .16))): W.cord([[0, y, .008], [np.sin(a) * l * .5, y + np.cos(a) * l * .55, .012], [np.sin(a) * l, y + np.cos(a) * l, 0]], .022, 'crystal+0.25', 'crystal', 6, 7, taper=lambda t: 1 - .97 * t, paint='crystal', glow=.3)
    for k in (1, -1):
        W.cord([[0, .98, 0], [k * .13, 1.03, 0], [k * .24, 1.14, 0], [k * .27, 1.30, 0], [k * .20, 1.46, 0], [k * .13, 1.58, 0]], .032, 'crystal', 'crystal', 8, 18, taper=lambda t: 1 - .95 * t, paint='crystal', glow=.3)
        for p, d in (((.20, 1.09), (.14, .02)), ((.265, 1.24), (.15, .08)), ((.245, 1.38), (.13, .14)), ((.13, 1.03), (.05, .16))): W.cord([[k * p[0], p[1], 0], [k * (p[0] + d[0] * .55), p[1] + d[1] * .4, 0], [k * (p[0] + d[0]), p[1] + d[1], 0]], .020, 'crystal+0.2', 'crystal', 6, 8, taper=lambda t: 1 - .96 * t, paint='crystal', glow=.3)
    W.turned([(.955, .030), (.97, .050), (1.0, .055), (1.03, .030)], 'trim', 'metal'); W.gem((0, .995, .048), .022, 'glow', tall=1.3)


def orin(f):
    W = Grip(f, 'R', -1.35, .70); W.turned([(-.155, .001), (-.148, .030), (-.12, .036), (-.10, .022), (.09, .020), (.11, .030)], 'trim', 'gold'); W.wrap(-.095, .095, .0225, 'leather', 9)
    for k in (1, -1): W.blade([[0, .125, 0], [k * .075, .125, 0], [k * .150, .185, 0]], lambda t: .030 * (1 - t) + .001, lambda t: .030 * (1 - t) + .001, .015, 'trim', 'trim+0.3', 'gold', 'gold', n=9, trim=.007)
    W.blade([[0, .13, 0], [0, .5, 0], [.012, .78, 0], [.045, 1.03, 0]], lambda t: ip(t, 0, .030, .16, .078, .42, .118, .68, .092, .88, .038, 1, .001), lambda t: ip(t, 0, .030, .16, .078, .42, .118, .68, .092, .88, .038, 1, .001), lambda t: ip(t, 0, .020, .6, .014, 1, .002), 'metal', 'trim', wb='gold', n=36, trim=.017, fuller=-.35)
    W.cord([[0, .15, .024], [0, .5, .022], [.010, .76, .014], [.036, .97, .005]], .0095, 'glow', 'glow', 6, 16, taper=lambda t: 1.2 - t, paint='glow', glow=1.0); W.cord([[0, .15, -.024], [0, .5, -.022], [.010, .76, -.014], [.036, .97, -.005]], .0095, 'glow', 'glow', 6, 16, taper=lambda t: 1.2 - t, paint='glow', glow=1.0)
    for i in range(5):
        for k in (1, -1): y = .26 + i * .115; l = (.055, .075, .080, .065, .045)[i]; [W.cord([[0, y, z], [k * l * .6, y + l * .45, z * .95], [k * l, y + l * .95, z * .6]], .0052, 'glow', 'glow', 5, 6, taper=lambda t: 1.1 - t, paint='glow', glow=.8) for z in (.019, -.019)]
    W.gem((0, .128, .016), .024, 'glow')


def mira(f):
    W = Grip(f, 'L', -1.30, 1.0, BOW); W.wrap(-.085, .085, .0225, 'leather', 9); h = .6
    for k in (1, -1):
        W.blade([[0, k * .07, 0], [0, k * .20, .045], [0, k * .40, .020], [0, k * .56, -.095], [0, k * .640, -.215], [0, k * .655, -.27]], lambda t: ip(t, 0, .022, .3, .032, .8, .018, 1, .002), lambda t: ip(t, 0, .022, .3, .032, .8, .018, 1, .002), lambda t: ip(t, 0, .020, .5, .014, 1, .004), 'wood', 'trim', 'wood', 'gold', n=26, z=(1, 0, 0), trim=.009); [W.turned([(k * (y - .016), .020), (k * (y - .008), .031), (k * (y + .008), .031), (k * (y + .016), .020)], 'trim', 'gold') for y in (.098,)]
        for y0, z0, l in ((.20, .070, .11), (.33, .055, .10), (.46, -.015, .085)): W.blade([[0, k * y0, z0 - .015], [0, k * (y0 + l * .5), z0 + .030], [0, k * (y0 + l), z0 + .022]], lambda t: .020 * np.sin(np.pi * min(1, t + .1)) + .001, lambda t: .020 * np.sin(np.pi * min(1, t + .1)) + .001, .006, 'leaf', 'trim', 'cloth', 'gold', n=9, z=(1, 0, 0), trim=.005)
        W.ball((0, k * .600, -.150), .017, 'trim', 'gold', 10); W.cord([[0, k * .612, -.21], [0, 0, -.21]], .0042, '#f1ead8', 'cloth', 5, 3, taper=lambda t: 1)
    W.gem((0, .0, .034), .020, 'glow', (0, 0, 1)); [W.gem((q * .018, .115, .02), .013, 'glow', (q, 0, 0)) for q in (1, -1)]


def sera(f):
    W = Grip(f, 'R', -1.30, .80); W.turned([(-.145, .001), (-.138, .020), (-.11, .026), (-.09, .014), (.26, .013), (.28, .022), (.31, .024), (.33, .013), (.37, .016), (.39, .030)], 'trim', 'gold'); W.wrap(-.07, .08, .0150, 'body', 8, wa='cloth'); W.gem((0, -.118, .020), .012, 'glow')
    A = np.linspace(.42, 2 * np.pi - .42, 30); C = np.array([0, .515, 0]); W.cord([C + [np.sin(a + np.pi) * .118, np.cos(a + np.pi) * .118, 0] for a in np.linspace(0, 2 * np.pi, 34)], .0125, 'trim', 'gold', 8, 40)
    for i in range(12): a = i / 12 * 2 * np.pi; d = np.array([np.sin(a), np.cos(a), 0]); l = .085 if i % 2 == 0 else .050; W.blade([C + d * .122, C + d * (.125 + l)], lambda t: (.019 if i % 2 == 0 else .013) * (1 - t) + .001, lambda t: (.019 if i % 2 == 0 else .013) * (1 - t) + .001, lambda t: .008 * (1 - t) + .001, 'trim', 'trim+0.4', 'gold', 'gold', n=6, trim=.005)
    W.cord([C - [0, .066, 0], C - [0, .02, 0], C + [0, .02, 0], C + [0, .070, 0]], .048, 'glow', 'crystal', 7, 9, taper=lambda t: np.sin(np.pi * (.06 + .88 * t)) ** .8, paint='crystal', glow=.95)
    for k in (1, -1): W.blade([[0, .385, 0], [k * .050, .375, 0], [k * .100, .40, 0], [k * .150, .465, 0], [k * .165, .54, 0]], lambda t: .022 * np.sin(np.pi * min(1, t * .8 + .2)) + .001, lambda t: .022 * np.sin(np.pi * min(1, t * .8 + .2)) + .001, .007, '#f6f1e6', 'trim', 'cloth', 'gold', n=14, trim=.005)


def miel(f):
    W = Grip(f, 'R', -1.20, .60); hk = .155; W.cord([[.012, -.58, 0], [-.008, -.2, 0], [.010, .2, 0], [-.006, .6, 0], [0, .92, 0], [0, .98, 0]], .026, 'wood', 'wood', 9, 26, taper=lambda t: 1 + .10 * np.sin(t * 23), paint='wood'); A = np.linspace(0, np.pi, 14); W.cord([[-hk + np.cos(a) * hk, .98 + np.sin(a) * hk * 1.12, 0] for a in A] + [[-2 * hk, .97, 0], [-2 * hk + .045, .925, 0], [-2 * hk + .085, .955, 0]], .0255, 'wood', 'wood', 9, 34, taper=lambda t: 1 - .55 * t ** 2, paint='wood')
    W.turned([(-.62, .001), (-.615, .028), (-.56, .036), (-.54, .028)], 'trim', 'gold'); [W.turned([(y - .024, .027), (y - .012, .036), (y + .012, .036), (y + .024, .027)], 'trim', 'gold') for y in (.88, .42)]; W.wrap(-.10, .16, .0285, 'leather', 10)
    for i in range(3): W.blade([[.022, .70 + i * .10, .01], [.075, .735 + i * .10, .02], [.105, .785 + i * .10, .01]], lambda t: .024 * np.sin(np.pi * min(1, t + .08)) + .001, lambda t: .024 * np.sin(np.pi * min(1, t + .08)) + .001, .004, 'leaf' if i != 1 else 'leaf+0.2', None, 'cloth', n=8, paint='cloth')
    for x, y in ((.030, .93), (.055, .66), (-.030, .52)):
        for j in range(5): a = j / 5 * 6.283; W.ball((x + np.sin(a) * .017, y + np.cos(a) * .017, .030), .0125, '#fff3d6' if x != .055 else 'body+0.35', 'cloth', 8, (1, 1, .5), paint='cloth')
        W.ball((x, y, .036), .0085, 'trim', 'gold', 8)
    W.gem((-hk, .98 + hk * 1.12, .026), .017, 'glow')


def hesta(f):
    W = Grip(f, 'R', -2.15, .70); W.turned([(-.155, .001), (-.148, .030), (-.11, .038), (-.09, .024), (.40, .022), (.42, .038), (.455, .040), (.47, .026)], 'trim', 'gold'); W.wrap(-.08, .10, .0255, 'leather', 9); W.turned([(.11, .0245), (.40, .0235)], 'wood', 'wood')
    W.turned([(.455, .050), (.475, .100), (.52, .128), (.57, .135), (.62, .128), (.665, .098), (.69, .045), (.70, .001)], 'plume', 'cloth', paint='cloth'); [W.cord([[np.sin(a) * .050, .46, np.cos(a) * .050], [np.sin(a) * .137, .57, np.cos(a) * .137], [np.sin(a) * .040, .695, np.cos(a) * .040]], .010, 'trim', 'gold', 6, 9) for a in np.arange(6) / 6 * 6.283]; W.ball((0, .705, 0), .030, 'trim', 'gold', 12, (1, .7, 1))
    L = Grip(f, 'L', -1.42, 1.0, SHIELD); y, z = -.11, .05; pr = [(-.020, .001), (-.066, .02), (-.070, .070), (-.045, .100), (-.030, .110), (-.034, .185), (-.012, .195), (-.014, .290), (.006, .300), (.004, .385), (-.014, .398), (-.018, .425), (.000, .440), (.022, .425), (.028, .30), (.026, .001)]
    L.turned([(h, r) for h, r in pr], 'metal', 'metal', (0, y, z), n=40); [L.ring((0, y + h, z), r, t, 'trim', 'gold', (0, 1, 0), 48, 7) for h, r, t in ((-.006, .428, .022), (-.026, .190, .011), (-.004, .297, .010))]
    for i in range(12): a = i / 12 * 6.283; d = np.array([np.sin(a), 0, np.cos(a)]); L.ball(np.array([0, y - .012, z]) + d * .342, .020, 'trim', 'gold', 10, (1, .7, 1))
    for i in range(8): a = i / 8 * 6.283 + .39; d = np.array([np.sin(a), 0, np.cos(a)]); L.cord([np.array([0, y - .036, z]) + d * .118, np.array([0, y - .040, z]) + d * .150, np.array([0, y - .032, z]) + d * .180], .014, 'trim', 'gold', 6, 6, taper=lambda t: 1 - .9 * t, flat=.6)
    L.gem((0, y - .068, z), .045, 'glow', (0, -1, 0))


def sorrel(f):
    W = Grip(f, 'R', -2.35, 1.0, GUN); br, wd = 'trim', 'wood'
    p = W.blade([[0, -.055, -.46], [0, -.045, -.30], [0, -.012, -.12], [0, .010, .02], [0, .008, .30], [0, .012, .42]], lambda t: ip(t, 0, .075, .25, .060, .5, .034, .62, .040, 1, .030), lambda t: ip(t, 0, .062, .25, .046, .5, .026, .62, .040, 1, .030), lambda t: ip(t, 0, .026, .5, .024, 1, .026), wd, br, 'wood', 'gold', n=26, z=(1, 0, 0), bev=.8, trim=.0); W.blade([[0, -.056, -.475], [0, -.050, -.445]], .084, .070, .029, br, None, 'gold', n=4, z=(1, 0, 0), bev=.9)
    W.blade([[0, -.02, -.03], [0, -.09, -.055], [0, -.155, -.085]], .026, .026, lambda t: .020, wd, None, 'wood', n=8, z=(1, 0, 0), bev=.8); W.cord([[0, -.03, .02], [0, -.085, .025], [0, -.090, .085], [0, -.03, .11]], .0065, br, 'gold', 7, 14); W.cord([[0, -.03, .055], [0, -.065, .045]], .006, 'metal', 'metal', 6, 3)
    W.box((0, .035, .10), (.062, .092, .26), 'metal', 'metal', b=br, wb='gold'); W.turned([(.20, .030), (.22, .036), (.28, .036), (.30, .027), (.62, .025), (.64, .032), (.68, .032), (.70, .023), (.98, .021), (1.0, .034), (1.03, .040), (1.12, .040), (1.14, .032), (1.145, .020), (1.10, .017)], 'metal', 'metal', (0, .04, 0), 'z', 14); [W.turned([(z_, r), (z_ + .004, r + .007), (z_ + .030, r + .007), (z_ + .034, r)], br, 'gold', (0, .04, 0), 'z', 14) for z_, r in ((.34, .026), (.52, .026), (.80, .023), (1.05, .038))]
    W.box((0, -.004, .42), (.042, .036, .34), wd, 'wood'); W.turned([(-.02, .001), (-.015, .026), (.01, .030), (.03, .022), (.24, .022), (.27, .030), (.33, .034), (.345, .030)], 'metal-0.2', 'metal', (0, .130, .02), 'z', 14); W.turned([(.338, .028), (.350, .020), (.352, .001)], 'glow', 'crystal', (0, .130, .02), 'z', 14, paint='crystal', glow=.9); [W.box((0, .092, z_), (.020, .034, .026), br, 'gold') for z_ in (.07, .22)]; [W.turned([(z_, .024), (z_ + .003, .029), (z_ + .018, .029), (z_ + .021, .024)], br, 'gold', (0, .130, 0), 'z', 14) for z_ in (.08, .20)]
    [W.gem((q * .034, .035, .10), .024, 'glow', (q, 0, 0), br, tall=.8) for q in (1, -1)]; [W.cord([[q * .032, .062, .02], [q * .034, .068, .10], [q * .030, .062, .19]], .0065, br, 'gold', 6, 8) for q in (1, -1)]
    [W.cord([[q * .024, .005, -.30], [q * .026, .0, -.22], [q * .024, .008, -.14]], .008, br, 'gold', 6, 7) for q in (1, -1)]; W.cord([[0, .055, 1.10], [0, .085, 1.10]], .007, br, 'gold', 6, 3)


def sable(f):
    W = Grip(f, 'R', -2.10, 1.0, GUN); br, iv = 'trim', 'stock'
    W.blade([[0, -.090, -.40], [0, -.070, -.27], [0, -.030, -.12], [0, .004, .02], [0, .012, .10]], lambda t: ip(t, 0, .066, .30, .050, .62, .028, .85, .036, 1, .030), lambda t: ip(t, 0, .054, .30, .036, .62, .020, .85, .036, 1, .030), lambda t: ip(t, 0, .024, .5, .022, 1, .025), iv, None, 'bone', n=26, z=(1, 0, 0), bev=.8, paint='bone'); W.blade([[0, -.092, -.418], [0, -.086, -.390]], .074, .062, .027, br, None, 'gold', n=4, z=(1, 0, 0), bev=.9)
    W.blade([[0, -.016, -.035], [0, -.080, -.060], [0, -.130, -.088]], .023, .023, lambda t: .018, iv, None, 'bone', n=8, z=(1, 0, 0), bev=.8, paint='bone'); W.cord([[0, -.028, .015], [0, -.078, .020], [0, -.082, .074], [0, -.028, .095]], .006, br, 'gold', 7, 14); W.cord([[0, -.028, .048], [0, -.058, .040]], .0055, 'metal', 'metal', 6, 3)
    W.box((0, .036, .105), (.056, .082, .23), 'brass', 'metal', b=br, wb='gold')
    W.turned([(.18, .026), (.20, .032), (.25, .032), (.27, .022), (.56, .020), (.58, .027), (.61, .027), (.63, .018), (.84, .016), (.86, .025), (.93, .027), (.95, .020), (.93, .010)], 'metal', 'metal', (0, .045, 0), 'z', 14); W.box((0, .006, .36), (.036, .032, .28), iv, 'bone', paint='bone'); [W.turned([(q, r), (q + .004, r + .007), (q + .026, r + .007), (q + .030, r)], br, 'gold', (0, .045, 0), 'z', 14) for q, r in ((.30, .021), (.47, .021), (.72, .018), (.88, .026))]
    W.turned([(.02, .001), (.024, .020), (.05, .024), (.07, .018), (.20, .018), (.22, .025), (.27, .028), (.28, .024)], br, 'gold', (0, .115, .0), 'z', 14); W.turned([(.274, .023), (.284, .016), (.286, .001)], 'lens', 'crystal', (0, .115, .0), 'z', 14, paint='crystal', glow=.9); [W.box((0, .086, q), (.016, .030, .022), br, 'gold') for q in (.07, .19)]
    [W.gem((q * .031, .036, .105), .023, 'lens', (q, 0, 0), br, tall=.8) for q in (1, -1)]; [W.ring((q * .032, .036, .105), .034, .005, br, 'gold', (1, 0, 0), 20) for q in (1, -1)]; [W.cord([[q * .022, -.030, -.30], [q * .026, -.052, -.22], [q * .022, -.022, -.14]], .0065, br, 'gold', 6, 8) for q in (1, -1)]; [W.cord([[q * .020, .006, .24], [q * .021, .012, .36], [q * .020, .004, .48]], .0055, br, 'gold', 6, 7) for q in (1, -1)]


def ravel(f):
    W = Grip(f, 'R', -1.35, .62); W.turned([(-.74, .001), (-.72, .016), (-.66, .020), (-.60, .024), (-.585, .014)], 'trim', 'gold'); W.turned([(-.59, .0135), (-.2, .0150), (.4, .0165), (.80, .0180)], 'cane', 'wood', n=14); W.wrap(-.10, .13, .0190, 'glove', 9)
    for y in (-.32, .19, .52): W.turned([(y - .030, .016), (y - .020, .025), (y, .021), (y + .020, .025), (y + .030, .016)], 'trim', 'gold')
    A = np.linspace(0, 1, 26); [W.cord([[np.sin(q * 9 + k) * .021, .20 + q * .58, np.cos(q * 9 + k) * .021] for q in A], .0050, 'thread', 'glow', 5, 60, paint='glow', glow=.95) for k in (0, np.pi)]
    W.turned([(.77, .018), (.80, .034), (.83, .026), (.86, .040), (.89, .022)], 'trim', 'gold'); C = np.array([0, 1.09, 0]); W.ring(C, .165, .0165, 'ring', 'gold', (0, 0, 1), 48, 10); W.ring(C, .138, .0060, 'ring+0.3', 'gold', (0, 0, 1), 44)
    for i, l in enumerate((.115, .050, .085, .050, .085, .050)):
        a = i / 6 * 2 * np.pi; d = np.array([np.sin(a), np.cos(a), 0])
        if i != 3: W.blade([C + d * .170, C + d * (.180 + l)], lambda t: .020 * (1 - t) + .001, lambda t: .020 * (1 - t) + .001, lambda t: .010 * (1 - t) + .001, 'ring', 'ring+0.35', 'gold', 'gold', n=7, trim=.005)
    for k in (1, -1):
        W.blade([[k * .012, .875, 0], [k * .110, .880, 0], [k * .205, .960, 0], [k * .250, 1.080, 0], [k * .225, 1.200, 0]], lambda t: ip(t, 0, .014, .4, .026, 1, .001), lambda t: ip(t, 0, .014, .4, .020, 1, .001), lambda t: .013 * (1 - .8 * t), 'ring', 'ring+0.35', 'gold', 'gold', n=20, trim=.006)
        W.cord([C + [k * .150, .02, 0], C + [k * .070, .012, .004], C + [k * .02, 0, 0]], .0035, 'thread', 'glow', 5, 10, paint='glow', glow=.95)
    W.gem((0, .825, .030), .018, 'glow', tall=1.2)


def odile(f):
    W = Grip(f, 'R', -1.30, .45); W.turned([(-.36, .001), (-.35, .020), (-.32, .034), (-.285, .020), (-.27, .018), (.06, .017), (.075, .026)], 'trim', 'metal'); W.wrap(-.26, .055, .0190, '#20242c', 14); W.ring((0, -.105, 0), .0215, .009, 'trim', 'metal'); W.gem((0, -.318, .024), .015, 'glow')
    for k in (1, -1): W.blade([[k * .012, .100, 0], [k * .085, .092, 0], [k * .150, .115, 0], [k * .190, .175, 0]], lambda t: .021 * (1 - t) + .001, lambda t: .021 * (1 - t) + .001, lambda t: .016 * (1 - .7 * t), 'trim', 'trim+0.35', 'metal', n=14, trim=.006); W.cord([[k * .02, .11, 0], [k * .06, .16, 0], [k * .035, .215, 0]], .009, 'trim', 'metal', 7, 8, taper=lambda t: 1 - .8 * t)
    W.ring((0, .1, 0), .050, .011, 'trim', 'metal', (0, 0, 1), 24); W.gem((0, .100, .012), .030, 'glow')
    W.blade([[0, .13, 0], [0, .6, 0], [0, 1.05, 0], [0, 1.38, 0]], lambda t: ip(t, 0, .022, .06, .034, .8, .029, .93, .020, 1, .001), lambda t: ip(t, 0, .022, .06, .034, .8, .029, .93, .020, 1, .001), lambda t: ip(t, 0, .012, .9, .008, 1, .002), 'blade', '#ffffff', 'crystal', 'crystal', n=38, trim=.008, paint='crystal', glow=.28, fuller=.2)
    [W.cord([[0, .20, z], [0, .7, z * .8], [0, 1.25, z * .4]], .0048, 'glow', 'glow', 5, 12, taper=lambda t: 1.1 - t, paint='glow', glow=1.0) for z in (.012, -.012)]


def senka(f):
    W = Grip(f, 'R', -1.25, .75); W.ring((0, -.140, 0), .034, .0085, 'trim', 'bone', (0, 0, 1), 18, paint='bone', sx=.72); W.turned([(-.108, .010), (-.100, .018), (-.08, .021), (-.065, .015), (.055, .015), (.070, .024), (.085, .032), (.100, .024), (.115, .014)], 'trim', 'bone', paint='bone'); W.wrap(-.060, .052, .0165, 'dark', 8)
    for k in (1, -1): W.blade([[0, .092, 0], [k * .050, .100, 0], [k * .098, .150, 0], [k * .085, .215, 0]], lambda t: .030 * np.sin(np.pi * min(1, t * .85 + .15)) + .001, lambda t: .022 * np.sin(np.pi * min(1, t * .85 + .15)) + .001, .006, 'wing', 'wing2', 'cloth', 'bone', n=14, trim=.006, paint='cloth')
    W.blade([[0, .11, 0], [0, .5, 0], [0, .93, 0]], lambda t: ip(t, 0, .014, .15, .0175, .8, .011, 1, .0008), lambda t: ip(t, 0, .014, .15, .0175, .8, .011, 1, .0008), lambda t: ip(t, 0, .012, .8, .008, 1, .001), 'needle', 'needle+0.4', n=22, trim=.005); [W.cord([[0, .13, z], [0, .5, z], [0, .82, z * .5]], .0045, 'glow', 'glow', 5, 8, taper=lambda t: 1.1 - t, paint='glow', glow=1.0) for z in (.011, -.011)]
    W.cord([[0, -.17, 0], [.03, -.22, .01], [-.02, -.29, .0], [.035, -.37, .01], [.005, -.45, 0]], .0052, 'thread', 'cloth', 6, 18, paint='cloth')


def zephyrus(f):
    W = Grip(f, 'R', -1.40, 1.05); h0 = .46; W.turned([(-h0, .021), (h0, .021)], 'boot', 'wood'); W.wrap(-.145, .145, .0225, 'dark', 12); [W.turned([(y - .022, .022), (y - .012, .033), (y + .012, .033), (y + .022, .022)], 'trim', 'gold') for y in (.175, -.175, .33, -.33)]
    for q in (1, -1):
        W.turned([(q * (h0 - .06), .022), (q * (h0 - .045), .036), (q * (h0 + .03), .046), (q * (h0 + .06), .030)][::q], 'trim', 'gold')
        W.blade([[0, q * (h0 + .02), 0], [q * .030, q * (h0 + .20), 0], [q * .055, q * (h0 + .42), 0], [-q * .015, q * (h0 + .72), 0]], (lambda t: ip(t, 0, .028, .10, .050, .30, .042, .7, .044, 1, .001)), (lambda t: ip(t, 0, .028, .12, .070, .35, .105, .68, .092, .88, .045, 1, .001)), lambda t: ip(t, 0, .018, .7, .012, 1, .002), 'body', 'trim', wb='gold', n=32, trim=.016, fuller=.25)
        for i in range(3): y = h0 + .10 + i * .10; W.blade([[-q * .030, q * y, 0], [-q * .085, q * (y + .035), 0], [-q * .130, q * (y + .100), 0]], lambda t: .024 * (1 - t) + .001, lambda t: .024 * (1 - t) + .001, .008, 'teal' if i % 2 else 'teal+0.15', 'trim', 'cloth', 'gold', n=9, trim=.005, paint='cloth')
        [W.cord([[q * .020, q * (h0 + .12), z], [q * .065, q * (h0 + .30), z * .9], [q * .060, q * (h0 + .50), z * .6]], .0085, 'glow', 'glow', 6, 10, taper=lambda t: 1.1 - t, paint='glow', glow=1.0) for z in (.017, -.017)]; [W.gem((0, q * (h0 + .035), z), .024, 'glow', (0, 0, np.sign(z)), tall=1.3) for z in (.034, -.034)]


def vance(f):
    W = Grip(f, 'R', -2.10, 1.0, GUN); br, st, wd = 'brass', 'steel', 'wood'
    W.blade([[0, -.085, -.43], [0, -.065, -.28], [0, -.030, -.10], [0, -.02, .04]], lambda t: ip(t, 0, .088, .6, .058, 1, .050), lambda t: ip(t, 0, .068, .6, .046, 1, .050), .031, wd, br, 'wood', 'gold', n=16, z=(1, 0, 0), bev=.82); W.blade([[0, -.090, -.445], [0, -.082, -.405]], .098, .078, .037, br, None, 'gold', n=4, z=(1, 0, 0), bev=.9); W.blade([[0, -.05, -.005], [0, -.12, -.03], [0, -.175, -.05]], .030, .030, .024, wd, None, 'wood', n=7, z=(1, 0, 0), bev=.8)
    W.cord([[0, -.06, .03], [0, -.12, .035], [0, -.125, .10], [0, -.07, .125]], .0075, br, 'gold', 7, 12); W.box((0, .030, .17), (.115, .165, .34), st, 'metal', b=br, wb='gold'); W.box((0, .118, .15), (.070, .030, .24), br, 'gold')
    for x, y in ((.040, .095), (-.040, -.015)):
        W.turned([(.34, .050), (.36, .066), (.42, .066), (.44, .056), (.66, .055), (.68, .066), (.73, .066), (.75, .056), (.86, .056), (.88, .070), (.97, .074), (.985, .066), (.988, .046), (.93, .043)], st, 'metal', (x, y, 0), 'z', 18); [W.turned([(z_, r), (z_ + .005, r + .008), (z_ + .030, r + .008), (z_ + .035, r)], br, 'gold', (x, y, 0), 'z', 18) for z_, r in ((.375, .066), (.50, .055), (.60, .055), (.69, .066), (.91, .073))]
        W.turned([(.945, .001), (.95, .042)], 'glow', 'glow', (x, y, 0), 'z', 14, paint='glow', glow=1.0); q = np.sign(x); [W.box((x + q * .058, y, z_), (.012, .022, .055), 'glow', 'glow', paint='glow', glow=1.0) for z_ in (.545, .64, .80)]
    for q in (1, -1): W.ring((q * .060, .040, .18), .046, .010, br, 'gold', (1, 0, 0), 22); W.ball((q * .058, .040, .18), .040, 'glow', 'crystal', 14, (.45, 1, 1), paint='crystal', glow=.8); [W.ball((q * .060, .040 + np.sin(a) * .062, .18 + np.cos(a) * .062), .0085, br + '+0.3', 'gold', 8) for a in np.arange(8) / 8 * 6.283]
    for z_ in (.130, .300): W.ring((0, -.088, z_ - .0), .046, .009, br, 'gold', (0, 0, 1), 18)
    W.cord([[0, -.03, .10], [0, .02, -.02], [0, .11, -.06], [0, .16, .03]], .014, br, 'metal', 9, 14); W.turned([(.13, .020), (.145, .040), (.170, .044), (.182, .036)], br, 'gold', (0, 0, .02), 'y', 16); W.turned([(.180, .036), (.184, .001)], '#efe3c2', 'plain', (0, 0, .02), 'y', 16)
    W.ring((0, .215, .26), .042, .009, br, 'gold', (0, 1, 0), 20); W.cord([[0, .12, .26], [0, .215, .26]], .009, st, 'metal', 7, 3); [W.cord([[-np.sin(a) * .042, .215, .26 - np.cos(a) * .042], [np.sin(a) * .042, .215, .26 + np.cos(a) * .042]], .006, br, 'gold', 6, 3) for a in (0, 1.57)]


def caelen(f):
    W = Grip(f, 'R', -1.35, .62); W.turned([(-.50, .010)] + [(y, .0125) for y in np.linspace(-.47, .98, 26)] + [(1.02, .016)], 'dark', 'wood'); W.wrap(-.13, .15, .0165, 'boot', 10)
    for y in (-.34, .24, .54, .82): W.turned([(y - .034, .0125), (y - .022, .021), (y, .0245), (y + .022, .021), (y + .034, .0125)], 'trim', 'gold')
    W.turned([(-.52, .012), (-.50, .024), (-.47, .021), (-.45, .0125)], 'trim', 'gold'); W.turned([(-.70, .001), (-.62, .021), (-.55, .025), (-.51, .012)], 'crystal', 'crystal', n=6, glow=.4)
    W.turned([(.96, .0135), (.99, .026), (1.02, .040), (1.05, .046), (1.08, .034), (1.11, .044), (1.15, .024)], 'trim', 'gold'); W.gem((0, 1.05, .044), .017, 'crystal')
    for k in (1, -1):
        W.blade([[k * .025, 1.04, 0], [k * .110, 1.05, 0], [k * .165, 1.14, 0], [k * .135, 1.30, 0]], lambda t: ip(t, 0, .018, .4, .030, 1, .001), lambda t: ip(t, 0, .018, .4, .022, 1, .001), lambda t: .014 * (1 - .8 * t), 'trim', 'trim+0.35', 'gold', 'gold', n=16, trim=.008)
        W.blade([[k * .022, 1.12, 0], [k * .062, 1.24, 0], [k * .078, 1.42, 0]], lambda t: ip(t, 0, .010, .35, .024, 1, .001), lambda t: ip(t, 0, .010, .35, .024, 1, .001), lambda t: ip(t, 0, .010, .35, .016, 1, .001), 'crystal', '#ffffff', 'crystal', 'crystal', n=10, trim=.004, glow=.5)
    W.blade([[0, 1.10, 0], [0, 1.38, 0], [0, 1.76, 0]], lambda t: ip(t, 0, .022, .28, .066, 1, .001), lambda t: ip(t, 0, .022, .28, .066, 1, .001), lambda t: ip(t, 0, .020, .28, .036, 1, .001), 'crystal', '#ffffff', 'crystal', 'crystal', n=18, trim=.007, glow=.55)


def hana(f):
    W = Grip(f, 'R', -1.35, .55); W.turned([(-.165, .012), (-.16, .019), (.10, .017)], 'robe', 'leather'); W.wrap(-.15, .085, .0185, 'robe', 9); W.ring((0, -.200, 0), .032, .0085, 'trim', 'gold', (0, 0, 1), 20)
    W.blade([[-.145, .085, 0], [-.05, .125, 0], [.05, .125, 0], [.155, .175, 0]], lambda t: .024 * np.sin(np.pi * (t * .9 + .05)) ** .6, lambda t: .024 * np.sin(np.pi * (t * .9 + .05)) ** .6, lambda t: .022 * np.sin(np.pi * (t * .9 + .05)) ** .5, 'trim', 'trim+0.35', 'gold', 'gold', n=16, trim=.006); W.gem((0, .125, .022), .018, 'lip')
    W.blade([[-.03, .12, 0], [-.052, .42, 0], [-.03, .80, 0], [.075, 1.26, 0]], lambda t: ip(t, 0, .030, .10, .070, .55, .085, .85, .060, 1, .001), lambda t: ip(t, 0, .024, .12, .085, .5, .100, .82, .070, 1, .001), lambda t: ip(t, 0, .014, .5, .012, 1, .003), 'blade', 'trim', 'metal', 'gold', n=30, trim=.016, motif=('wave', .030, .034, 2.2))
    W.blade([[.03, .14, .016], [.090, .30, .020], [.105, .52, .016], [.05, .74, .012]], lambda t: ip(t, 0, .012, .5, .030, 1, .001), lambda t: ip(t, 0, .012, .5, .030, 1, .001), lambda t: .006, 'trim', 'trim+0.35', 'gold', 'gold', n=18, trim=.006)


def sari(f):
    W = Grip(f, 'L', -1.35, .62); W.turned([(-.55, .012)] + [(y, .0162) for y in np.linspace(-.53, .90, 26)], 'wood', 'wood'); W.wrap(-.11, .11, .0185, 'leather', 8); W.turned([(-.74, .001), (-.63, .020), (-.585, .030), (-.555, .020), (-.52, .024), (-.50, .0165)], 'trim', 'gold')
    for y in (-.32, .17, .42, .68): W.turned([(y - .030, .0155), (y - .022, .024), (y - .010, .021), (y + .010, .021), (y + .022, .024), (y + .030, .0155)], 'trim', 'gold')
    W.turned([(.86, .0155), (.90, .028), (.94, .040), (.965, .026), (.99, .034), (1.02, .020)], 'trim', 'gold'); W.ring((0, 1.17, -.024), .188, .013, 'trim', 'gold', (0, 0, 1), 44); W.ring((0, 1.17, -.024), .166, .006, 'trim+0.3', 'gold', (0, 0, 1), 40)
    for i in range(12): a = i / 12 * 2 * np.pi; W.ball((np.sin(a) * .188, 1.17 + np.cos(a) * .188, -.012), .013 if i % 3 else .020, 'trim+0.3', 'gold', 8)
    for k in (1, -1): W.cord([[k * .015, .98, -.02], [k * .085, .965, -.022], [k * .150, 1.03, -.022]], .011, 'trim-0.25', 'gold', 8, 10)
    W.blade([[0, 1.36, -.022], [0, 1.41, -.022], [0, 1.50, -.022]], lambda t: ip(t, 0, .010, .35, .026, 1, .001), lambda t: ip(t, 0, .010, .35, .026, 1, .001), lambda t: ip(t, 0, .008, .35, .012, 1, .001), 'trim', 'trim+0.35', 'gold', 'gold', n=10, trim=.006)


ARMS = {k: v for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == __name__ and k in ('bram', 'thorn', 'kaela', 'rook', 'vex', 'tavi', 'lyra', 'orin', 'mira', 'sera', 'miel', 'hesta', 'sorrel', 'sable', 'ravel', 'odile', 'senka', 'zephyrus', 'vance', 'caelen', 'hana', 'sari')}
SAYA = dict(
    caelen='a slender ornate crystal lance: dark polished shaft with golden rings, a dark wrapped grip, an ornate golden winged socket holding a long faceted glowing pale blue crystal spearhead with small side crystals, and a small crystal at the foot',
    hana='a giant folding war fan blade: one broad crimson lacquered leaf shaped blade with golden edges and delicate golden wave ornaments, a small golden leaf folded at its foot, golden guard with a red gem, black wrapped grip with a golden ring pommel',
    sari='a brass clockwork staff: long dark wooden shaft with engraved brass rings, a brown leather grip, a pointed brass foot and an ornate round brass clock frame with studs at the top',
    bram='a heavy knightly flanged war mace of polished steel and gold with a leather grip, and a royal blue steel tower shield with a thick golden border, golden sunburst boss and a glowing gem',
    thorn='a brutal butcher hook: a giant barbed dark iron hook with sharp bright edge and spikes, hanging on heavy iron chain links from a leather wrapped handle',
    kaela='an epic fiery greatsword: broad black steel blade with bright sharp edges and a glowing orange molten lava crack running along its middle, ornate golden winged crossguard with a glowing orange gem, black leather grip, golden pommel',
    rook='a gigantic two-handed war hammer: massive dark iron block head with golden bands, blunt spikes on both faces and a glowing amber rune gem, thick wooden haft with iron rings and leather grip',
    vex='two curved assassin daggers: dark steel blades with glowing violet edges, ornate silver guards with violet gems, black wrapped grips',
    tavi='two round ring blades (chakrams): polished steel rings with sharp outer edge, golden inner rim with engraved ornaments, three curved spikes each, small glowing gems, leather grip bar across the middle',
    lyra='an enchanted frost staff: dark wooden shaft with silver rings, the upper half made of translucent glowing blue ice crystals, crowned by two curved antlers of blue ice with a glowing gem',
    orin='a big leaf-shaped throwing blade: polished greenish steel leaf with golden rim and glowing green veins like a leaf, golden guard with a glowing green gem, leather grip',
    mira='an elegant elven longbow of carved dark wood with golden inlays, golden tips and green leaf ornaments, a leather grip with a glowing green gem and a thin white string',
    sera='a holy golden sun sceptre: golden rod with a round golden sun ring with rays, small white wings and a big glowing yellow crystal in the middle, pommel with a gem',
    miel='a beekeeper shepherd crook of twisted honey-coloured wood with golden rings, small green leaves and cream blossoms, a glowing amber gem, leather grip',
    hesta='a war gong mallet with a red padded head bound in golden bands, and a big round ancient bronze gong shield with embossed golden rings, golden studs, engraved ornaments and a glowing amber gem in the middle',
    ravel='an elegant magician sorcerer cane staff: slender black lacquered shaft with golden rings and two thin threads of glowing green light spiralling around it, white wrapped grip, at the top an ornate empty golden ring with golden points and two curved golden horns around it, golden foot',
    sable='an ornate steampunk marksman rifle: carved ivory white stock and grip with gold filigree, polished brass receiver with a glowing teal gem and a small cog, dark blued steel barrel with golden rings, short brass scope with a glowing teal lens',
    sorrel='a long steampunk sniper rifle: dark walnut wood stock with brass inlays, long blued steel barrel with brass rings, brass scope with a glowing lens, a glowing gem set in the receiver, brass trigger guard',
    odile='a very long slender crystal sword: translucent shining glass blade with a glowing line of light along its middle, elegant silver swan wing crossguard with a glowing gem, long dark wrapped grip, silver pommel',
    senka='a giant silver sewing needle rapier: long thin polished steel spike with a glowing lavender line, bone needle eye pommel with white silk thread through it, small purple and cream moth wing guard, dark wrapped grip',
    zephyrus='a majestic double-bladed glaive: broad white steel blades with golden edges and glowing cyan wind runes at both ends, teal feathers and golden sockets with cyan gems, dark shaft with golden rings and a dark wrapped grip',
    vance='a huge steampunk twin-barrel siege cannon gun: two thick dark steel barrels with brass rings and glowing orange vents, brass receiver with a round glass window of glowing orange fuel, copper pipes, a pressure gauge, a brass valve wheel, dark wood stock with brass plates')
SAYA_ = 'Repaint {these} as finished high quality hero equipment from a mobile MOBA game. Keep exactly the same shape, size, outline and position. Rich hand-painted textures with painted light and shade: {what}. Crisp clean details, sharp highlights on metal, soft even studio light, same plain grey background.'


def arm(f):
    """gives a hero what it carries (what is added is marked: opt arm)"""
    n = len(f.pieces)
    if f.key in ARMS: ARMS[f.key](f)
    for p in f.pieces[n:]: p.opt['arm'] = 1
    return f


def say(k): w = SAYA[k]; return SAYA_.format(these='these weapons' if w.startswith('two') or ', and a' in w else 'this weapon', what=w)
