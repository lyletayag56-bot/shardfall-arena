"""Rook, the Mountain Breaker: an old giant, bald, white-bearded, bare-chested, one shoulder in iron and one in a pelt, fists in stone and iron."""
from kit import *

SAY = 'a huge muscular old mountain warrior: bald head, long braided snow-white beard, bushy white brows, tanned weathered skin with strong painted muscles and scars, one big spiked dark iron shoulder plate, a grey wolf pelt over the other shoulder, brown leather harness with an iron disc on the chest, heavy stone and iron gauntlets, wide leather belt with an iron bear buckle, leather war skirt with iron studs, brown trousers, fur boots'
BACK = 'a huge muscular old mountain warrior: bald head, tanned skin with strong painted back muscles, one big spiked dark iron shoulder plate, a grey wolf pelt over the other shoulder, brown leather harness straps, heavy stone and iron gauntlets, wide leather belt, leather war skirt with iron studs, brown trousers, fur boots'


def make():
    f = person('rook', 'm', 'huge', 2.18, (.7, 1), age=.42, muscle=1.0, weight=.58, shoulders=1.18, hand=1.18); anime.head(f, jaw=1.16, chin=1.12, eye=.80); s, P, J, ny, hy, x, g = marks(f)
    show(f, arms=(-.5, 1.6), chest=.0, belly=True); anime.eyes(f, '#6f93ad', tilt=-.02, open_=.70, lash=.3); anime.brows(f, 'hair', tilt=.35, thick=2.2); anime.mouth(f, .044, smile=.1)
    IR, LE, PE = '#5b6068', 'body', '#a9a9a2'
    cut(f, legs(f, -1, 1.2, 0, .06), .018, 10, 'body-0.5', None, 'cloth', fold=.008, gather=1.4)
    # ---- harness
    for k in (1, -1): strap(f, [[k * .16, ny - .05, .05], [k * .13, ny - .17, .17], [k * .03, ny - .30, .19], [-k * .13, hy + .18, .15]], .058, .020, LE + '-0.15', IR, 'leather', 'metal', trim=.005); strap(f, [[k * .16, ny - .05, -.05], [k * .10, ny - .18, -.16], [-k * .12, hy + .18, -.13]], .058, .020, LE + '-0.15', IR, 'leather', 'metal', trim=.005)
    z = .215; ball(f, [0, ny - .285, z - .012], .066, 'spine', IR, 'metal', 14, sz=.34); tor(f, [0, ny - .285, z], .054, .010, ['spine'], 'trim', 'metal', up=(0, .1, 1)); ball(f, [0, ny - .285, z + .004], .026, 'spine', 'trim', 'metal', 10, sz=.6)
    # ---- iron over the left shoulder, a pelt over the right
    R = f.body.R['armL']; pauldron(f, 1, 1.66, 3, IR, 'trim', 'metal', 'metal', .026, trimw=.014, step=.060, point=.02)
    for u, z_, l in ((.15, .0, .20), (.11, .10, .14), (.11, -.10, .14)): c = P['armL'] + R @ np.array([u, .055, z_]); cord(f, [c, c + (R @ np.array([.70, .62, z_ * 5])) * l], .030, 'armL', IR, 'metal', 8, 7, taper=lambda t: 1 - t * .96)
    rg = np.random.default_rng(8); L = []; Rr = f.body.R['armR']
    for i in range(130):
        t = rg.uniform(0, 1); a = rg.uniform(-1.75, 1.75); q = P['armR'] + Rr @ np.array([-np.cos(a) * (.115 + .02 * t) + .10 * (1 - t), .075 - .30 * t * .8, np.sin(a) * (.13)]); o = norm(Rr @ np.array([-np.cos(a) * .55, -1.0, np.sin(a) * .5])); L.append(lock(f, np.array([q + o * .13 * v + (Rr @ np.array([-np.cos(a), 0, np.sin(a)])) * .020 * np.sin(v * 3) for v in np.linspace(0, 1, 6)]), .040, .42, PE if i % 3 else PE + '-0.25', None, up=Rr @ np.array([-np.cos(a), 0, np.sin(a)]), W=f.w(('armR', .72), ('spine', .28), n=6), seed=i))
    for c in (PE, PE + '-0.25'):
        A = [l for l in L if l.a == c]; q = A[0].join(*A[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
    # ---- fists of stone and iron
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cuff(f, 'arm' + S, .62, .74, .012, LE + '-0.1', IR, 'leather', 'metal', trim=.006); bracer(f, sd, '#77736a', IR, .08, .98, .034, .034, .06, wa='bone', wb='metal', trim=.020, paint='bone'); glove(f, sd, LE + '-0.35', 1.86, .012)
        for t in (.22, .52, .82): cuff(f, 'fore' + S, t, t + .09, .046, IR, None, 'metal', rows=3)
        for i in range(4): a = .3 - i * .55; q = limb(f, 'fore' + S).at(.56, a, .052); ball(f, q, .015, 'fore' + S, 'trim', 'metal', 6)
    # ---- the belt, the war skirt
    band(f, hy + .070, .125, .040, LE + '-0.2', 'leather', IR, 'metal', trim=.012); ball(f, [0, hy + .070, g(hy + .07, 0) + .044], .076, 'hips', IR, 'metal', 14, sz=.38, sy=.95); tor(f, [0, hy + .070, g(hy + .07, 0) + .062], .058, .011, ['hips'], 'trim', 'metal', up=(0, 0, 1))
    skirt(f, hy + .02, lambda A: hy - .36 - .05 * np.abs(np.cos(A)), flare=.10, off=.034, fold=0, nf=1, cols=110, a=LE, b=IR, wa='leather', wb='metal', trim=.012, legw=.72, cutf=lambda A, d: .42 - np.abs(((A / (2 * np.pi) * 11 + .5) % 1) - .5), seed=4, motif=('dia', .03, .05, 1.0))
    boots(f, .95, 'boot', .026, trim=0, toe=.15, heel=.02, w=1.18, k=10)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; L = []
        for i in range(36): a = i / 36 * 6.283; q = limb(f, 'shin' + S).at(.12 + .03 * np.sin(i * 7), a, .026); o = norm(q - (P['shin' + S] + [0, -.05, 0])) * [1, 0, 1]; L.append(lock(f, np.array([q + (o * .30 + [0, -1, 0]) * .14 * t for t in np.linspace(0, 1, 5)]), .038, .4, 'hair-0.12', None, up=o, W=f.w('shin' + S, n=5), seed=i))
        q = L[0].join(*L[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
        for t in (.42, .68): cuff(f, 'shin' + S, t, t + .07, .034, LE + '-0.2', None, 'leather', rows=3)
    # ---- the beard, plaited to a point, bound in iron
    beard(f, 'hair', .27, 42, .032, wild=.05, point=.8); S = scalp(f); m = f.face['mouth']
    for y in (-.20, -.255): tor(f, [0, m[1] + y, m[2] + .020 + (y + .20) * .4], .026, .009, ['head'], IR, 'metal', up=(0, 1, .2))
    for k in (1, -1): R = np.array([S.V[S.t.query([k * S.half, S.e[1] - .01 + .018 * i, S.c[2] - .02 - .02 * i])[1]] for i in range(4)]); comb(f, R, lambda p, r, t: np.array([k * .3, -1.0, -.1]), .11, .028, 7, .012, .3, a='hair', seed=9 + k)
    return f
