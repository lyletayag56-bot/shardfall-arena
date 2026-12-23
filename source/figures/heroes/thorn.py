"""Thorn, the Chainbreaker: a horned helm of iron, a black beard, a green gambeson over mail, fur and spiked iron at his shoulders, broken chains."""
from kit import *

SAY = 'a burly viking warrior: dark iron helmet with two big ivory horns and a riveted rim, thick black beard, weathered tan face with stern eyes, green padded gambeson over chain mail, brown fur mantle, spiked dark iron shoulder plates, crossed leather straps and a heavy iron chain over the chest, wide belt with a big round iron buckle, strips of brown leather over a green kilt, iron bracers, fur-topped leather boots'
BACK = 'a burly viking warrior: dark iron helmet with two big ivory horns, brown fur mantle over the shoulders, spiked dark iron shoulder plates, green gambeson, crossed leather straps, wide leather belt, strips of leather over a green kilt, iron bracers, fur-topped leather boots'


def make():
    f = person('thorn', 'm', 'huge', 2.12, (.6, 1), muscle=.92, weight=.58); anime.head(f, jaw=1.14, chin=1.1, eye=.82); s, P, J, ny, hy, x, g = marks(f)
    show(f, arms=(.45, 3.2)); anime.eyes(f, '#6b8f6a', tilt=.04, open_=.72, lash=.4); anime.brows(f, 'hair', tilt=.55, thick=1.9); anime.mouth(f, .044, smile=-.2)
    IR, HD = 'trim-0.35', '#5a4330'
    cut(f, torso(f, -.1, .98, .50), .012, 10, 'body', HD, 'cloth', 'leather', trim=.022, fold=.004); cut(f, AND(torso(f, .30, .88, .0), .165 - x), .024, 10, IR, HD, 'metal', 'leather', trim=.012, motif=('scale', .02, .035, 1.0))
    cut(f, legs(f, -1, 1.2, 0, .06), .016, 10, 'body-0.45', None, 'cloth', fold=.006)
    # ---- fur, iron and spikes on his shoulders
    rg = np.random.default_rng(3); L = []
    for i in range(110):
        a = rg.uniform(-np.pi, np.pi); r = rg.uniform(.0, 1.0); at = np.array([np.sin(a) * (.115 + .14 * r), ny - .010 - .07 * r - .06 * (np.cos(a) > 0) * r, J['neck01'][2] + np.cos(a) * (.085 + .085 * r)]); o = norm(np.array([np.sin(a), -.55 - .5 * r, np.cos(a) * .8])); L.append(lock(f, np.array([at + o * .115 * t + np.array([0, .020 * np.sin(t * 3), 0]) for t in np.linspace(0, 1, 6)]), .034, .45, '#6b4c33', None, up=[0, 1, 0], W=f.near(np.tile(at, (6, 1))), seed=i))
    q = L[0].join(*L[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S]; pauldron(f, sd, 1.42, 2, IR, 'trim', 'metal', 'metal', .034, trimw=.012, step=.060)
        for i, (u, z, l) in enumerate(((.115, .0, .15), (.085, .085, .11), (.085, -.085, .11))): c = P['arm' + S] + R @ np.array([sd * u, .050, z]); cord(f, [c, c + (R @ np.array([sd * .75, .55, z * 5])) * l], .026, 'arm' + S, '#d9cfb4', 'bone', 8, 7, taper=lambda t: 1 - t * .96, paint='bone')
        bracer(f, sd, IR, 'trim', .22, .94, .016, .020, .05, wb='metal'); cuff(f, 'fore' + S, .40, .50, .028, 'leather', None, 'leather', rows=3); cuff(f, 'fore' + S, .66, .76, .026, 'leather', None, 'leather', rows=3)
    # ---- straps, the chain
    for k in (1, -1): strap(f, [[k * .15, ny - .07, .06], [k * .09, ny - .20, .16], [0, ny - .33, .17], [-k * .12, hy + .13, .14]], .052, .040, HD, 'trim', 'leather', 'metal', trim=.004)
    pth = curve([[.17, ny - .10, .10], [.09, ny - .22, .185], [-.02, ny - .27, .200], [-.13, ny - .20, .17], [-.19, ny - .08, .08]], 26)
    for i in range(0, 25): tor(f, pth[i], .019, .0062, ['spine'], IR, 'metal', up=(np.array([.2, .3, 1]) if i % 2 else np.array([.1, 1, .2])), n=10, m=4)
    band(f, hy + .075, .095, .046, HD, 'leather', 'trim', 'metal', trim=.008); ball(f, [0, hy + .075, g(hy + .07, 0) + .050], .062, 'hips', IR, 'metal', 12, sz=.40); tor(f, [0, hy + .075, g(hy + .07, 0) + .064], .050, .010, ['hips'], 'trim', 'metal', up=(0, 0, 1))
    skirt(f, hy + .05, hy - .34, flare=.09, off=.030, fold=.014, nf=11, a='body', b=HD, wb='leather', trim=.024, legw=.7, seed=4)
    skirt(f, hy + .055, lambda A: hy - .27 - .04 * np.cos(A * 10), flare=.115, off=.040, fold=0, nf=1, cols=100, a=HD, b='trim', wa='leather', wb='metal', trim=.008, legw=.7, cutf=lambda A, d: np.abs(((A / (2 * np.pi) * 14) % 1) - .5) * -1 + .40, seed=4)
    boots(f, .92, 'boot', .022, trim=0, toe=.2, heel=.018, w=1.14, k=10)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; L = []
        for i in range(34): a = i / 34 * 6.283; q = limb(f, 'shin' + S).at(.10 + .03 * np.sin(i * 7), a, .024); o = norm(q - (P['shin' + S] + [0, -.05, 0])) * [1, 0, 1]; L.append(lock(f, np.array([q + (o * .30 + [0, -1, 0]) * .13 * t for t in np.linspace(0, 1, 5)]), .036, .4, '#7a5a3e', None, up=o, W=f.w('shin' + S, n=5), seed=i))
        q = L[0].join(*L[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
        for t in (.40, .66): cuff(f, 'shin' + S, t, t + .06, .030, HD, None, 'leather', rows=3)
    # ---- head
    beard(f, 'hair', .19, 36, .030, wild=.10); S = helm(f, IR, 'trim', .026, 'open', nasal=True, wb='metal', k=16)
    haircap(f, 'hair', .008, lambda V: S.e[1] + .02 - V[:, 1]); mane(f, 'hair', .16, 3, 16, .030, 5, a0=1.5, a1=2 * np.pi - 1.5, u1=.25)
    for k in (1, -1): cord(f, [[k * (S.half + .005), S.e[1] + .085, S.c[2] - .01], [k * (S.half + .055), S.e[1] + .095, S.c[2] - .01]], .040, 'head', 'trim', 'metal', 10, 5, taper=lambda t: 1); horn(f, [[k * (S.half + .045), S.e[1] + .095, S.c[2] - .01], [k * (S.half + .145), S.e[1] + .125, S.c[2] + .01], [k * (S.half + .175), S.e[1] + .235, S.c[2] + .03], [k * (S.half + .130), S.e[1] + .335, S.c[2] + .045]], .038, '#e0d6ba')
    for i in range(9): a = (i - 4) * .30; ball(f, [np.sin(a) * (S.half + .042), S.e[1] + S.u * 2.5 - .012 * (1 - np.cos(a)), S.c[2] + np.cos(a) * (S.front - S.c[2] + .042)], .009, 'head', 'trim', 'metal', 6)
    return f
