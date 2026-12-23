"""Vance, the Cinder-Shot: a broad battered hat with goggles on it, a long scorched coat, a boiler on his back with pipes over his shoulder, vials at his belt."""
from kit import *

SAY = 'a rugged steampunk gunslinger: wide-brimmed worn dark leather hat with brass goggles with glowing orange lenses, stubble beard, confident semi-realistic face with orange eyes, long scorched dark brown leather coat with ragged hem and brass buckles, rust red scarf, leather straps with brass cogs across the chest, glowing orange vials on the belt, a brass boiler tank with copper pipes on his back, heavy leather gloves with brass plates, dark trousers with knee guards, heavy buckled boots'
BACK = 'a rugged steampunk gunslinger: wide-brimmed worn dark leather hat, a big riveted brass boiler tank with copper pipes, gauges and a glowing orange window strapped on his back, long scorched dark brown leather coat with a ragged hem split in the middle, heavy buckled boots'


def make():
    f = person('vance', 'm', 'lean', 2.08, (.5, 1), muscle=.66, shoulders=1.07); anime.head(f, jaw=1.06); s, P, J, ny, hy, x, g = marks(f); V = s.V; BR, HI, ST = 'brass', 'brass+0.3', 'steel'
    show(f, chest=.88); anime.eyes(f, '#e08a2a', tilt=.06, open_=.84); anime.brows(f, 'hair-0.2', tilt=.35, thick=1.6); anime.mouth(f, .044, smile=.45, side=.5)
    cut(f, torso(f, -.1, .97, .2), .009, 8, 'scarf-0.35', None, 'cloth', fold=.004); cut(f, legs(f, -1, 1.2, 0, .06), .010, 8, 'pants', None, 'cloth', fold=.006)
    cut(f, coatbody(f, -.04, .95, 1.86, (.80, .13)), .018, 8, 'body', 'strap', 'leather', 'leather', trim=.018, fold=.006, gather=1.3, stitch=1); collar(f, .095, .66, .045, 'coat2', 'strap', back=1.0, front=.6, point=.02, line='body-0.4', wa='leather', wb='leather', trim=.012)
    cf = lambda A, d: np.minimum(np.where(np.abs(A) < 2.0, np.abs(A) - (.30 + .45 * d), np.maximum(np.abs(np.abs(A) - np.pi) - .03 - .18 * np.maximum(d - .3, 0), .3 - d)), 1.0 - d - .055 * np.abs(np.sin(A * 11)) - .035 * np.abs(np.sin(A * 27)) + .01)
    skirt(f, hy + .06, lambda A: .22 + .05 * np.cos(A), flare=.20, off=.026, fold=.024, nf=8, rows=14, cols=96, a='body', b='strap', wa='leather', wb='leather', line='body-0.45', cutf=cf, trim=.014, back=.12, legw=.52, seed=6, stitch=0)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; pauldron(f, sd, 1.12, 2, 'strap' if sd > 0 else BR, BR if sd > 0 else HI, 'leather' if sd > 0 else 'metal', 'gold', .018, trimw=.010); cuff(f, 'fore' + S, .30, .92, .024, 'strap-0.1', BR, 'leather', 'gold', flare=(.020, 0), trim=.010); glove(f, sd, 'dark', 1.80, .010)
        for t in (.42, .62, .80): cuff(f, 'fore' + S, t, t + .045, .034, BR, None, 'gold', rows=3)
        cuff(f, 'arm' + S, .60, .70, .024, 'strap', BR, 'leather', 'gold', trim=.005)
    # ---- straps with a cog where they cross, belts, vials
    for k in (1, -1): strap(f, [[k * .15, ny - .06, .05], [k * .09, ny - .19, .14], [-k * .02, ny - .33, .155], [-k * .13, hy + .12, .11]], .046, .034, 'strap', BR, 'leather', 'gold', trim=.004); strap(f, [[k * .15, ny - .06, -.04], [k * .10, ny - .20, -.14], [-k * .10, hy + .14, -.12]], .046, .034, 'strap', BR, 'leather', 'gold', trim=.004)
    C = np.array([0, ny - .305, .200]); tor(f, C, .042, .011, ['spine'], BR, 'gold', up=(0, .1, 1)); ball(f, C, .020, 'spine', 'glow', 'crystal', 10, sz=.6, paint='crystal', glow=.7)
    for i in range(10): a = i / 10 * 6.283; ball(f, C + [np.sin(a) * .056, np.cos(a) * .056, 0], .011, 'spine', HI, 'gold', 6)
    band(f, hy + .085, .070, .040, 'strap-0.2', 'leather', BR, 'gold', trim=.007); band(f, hy + .025, .045, .046, 'strap-0.3', 'leather', BR, 'gold', tilt=-.035, trim=.005); z = g(hy + .08, 0) + .046; box(f, [0, hy + .085, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], (.080, .066, .018), BR, 'hips', wa='gold')
    for i in range(5): a = .62 + i * .20; r = g(hy, a) + .070; c = np.array([np.sin(a) * r, hy - .012 - .012 * i, np.cos(a) * r]); cord(f, [c - [0, .034, 0], c + [0, .026, 0]], .0150, 'hips', 'vial', 'crystal', 9, 4, taper=lambda t: 1, paint='crystal', glow=.7); cord(f, [c + [0, .024, 0], c + [0, .044, 0]], .0110, 'hips', BR, 'gold', 8, 3, taper=lambda t: 1)
    a = -1.0; r = g(hy, a) + .070; c = np.array([np.sin(a) * r, hy - .03, np.cos(a) * r]); O = norm(c * [1, 0, 1]); box(f, c, np.cross([0, 1.0, 0], O), [0, 1, 0], O, (.095, .12, .054), 'strap-0.1', [('hips', .7), ('legR', .3)])
    boots(f, .86, 'boot', .020, trim=.010, b=BR, wb='gold', toe=.25, heel=.024, w=1.08)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cop(f, sd, 'strap', BR, 1.05, wa='leather')
        for t in (.36, .54, .72): cuff(f, 'shin' + S, t, t + .045, .030, 'strap', None, 'leather', rows=3); ball(f, limb(f, 'shin' + S).at(t + .022, .6, .036), .014, 'shin' + S, BR, 'gold', 6)
    # ---- the boiler: a tank with its bands, a window with the fire in it, two pipes up behind his shoulder
    D = np.array([.035, ny - .26, -.265]); cord(f, [D - [0, .19, 0], D - [0, .165, 0], D + [0, .165, 0], D + [0, .19, 0]], .125, 'spine', BR, 'gold', 20, 14, taper=lambda t: np.interp(t, [0, .07, .16, .84, .93, 1], [.45, .80, 1, 1, .80, .45])); 
    for y in (-.13, 0, .13): tor(f, D + [0, y, 0], .125, .011, ['spine'], ST, 'metal', n=26); [ball(f, D + [np.sin(a_) * .134, y, np.cos(a_) * .134], .008, 'spine', HI, 'gold', 6) for a_ in np.arange(12) / 12 * 6.283]
    W0 = D + [0, -.062, -.112]; tor(f, W0, .040, .010, ['spine'], ST, 'metal', up=(0, 0, 1)); ball(f, W0, .036, 'spine', 'glow', 'glow', 12, sz=.4, paint='glow', glow=1.0); q = D + [-.055, .068, -.108]; tor(f, q, .026, .007, ['spine'], HI, 'gold', up=(0, 0, 1)); ball(f, q, .023, 'spine', '#efe6d0', 'plain', 10, sz=.3)
    for i, (dx, h_, r_) in enumerate(((.065, .40, .026), (-.030, .30, .021))): B = D + [dx, .15, .01]; cord(f, [B, B + [dx * .3, h_ * .5, -.03], B + [dx * .9, h_, -.055]], r_, 'spine', 'brass-0.3', 'metal', 11, 10, taper=lambda t: 1); tor(f, B + [dx * .9, h_, -.055], r_ * 1.1, r_ * .35, ['spine'], BR, 'gold', up=(dx * 3, 1, -.15)); tor(f, B + [dx * .2, h_ * .4, -.025], r_ * 1.05, r_ * .28, ['spine'], BR, 'gold', up=(0, 1, 0))
    for k in (1, -1): cord(f, [D + [k * .11, .08, .03], D + [k * .19, .16, .10], [k * .165, ny - .09, .03]], .016, 'spine', 'brass-0.2', 'metal', 8, 10, taper=lambda t: 1); cord(f, [D + [k * .11, -.08, .03], D + [k * .17, -.14, .12], [k * .13, hy + .17, -.02]], .013, 'spine', ST, 'metal', 7, 10, taper=lambda t: 1)
    # ---- scarf, stubble, hair, the hat with its goggles
    nz = J['neck01'][2]
    for i, (y, R_, r) in enumerate([(-.048, .118, .040), (-.010, .102, .036)]): A = np.linspace(0, 2 * np.pi, 34) + np.pi; pth = np.stack([np.sin(A) * R_ * 1.06, ny + y + .012 * np.sin(A * 2 + i) - .035 * np.cos(A), nz + .008 + np.cos(A) * R_ * .98], 1); p = tube(pth, r * (1 + .13 * np.sin(A * 3 + i * 2)), 12, f.w(('spine', .85), ('head', .15), n=34), cap=False, flat=.86, a='scarf', wa='cloth', paint='cloth', fold=.007, ff=20, stretch=.6, seed=i + 2); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    ln = dict(hi=-.05, side=.1); haircap(f, 'hair', .008, **ln); S = scalp(f); mane(f, 'hair', .15, 5, 18, .030, 5, .05, .2, 0, .020, a0=.5, a1=2 * np.pi - .5, u1=.5, jit=.09, **ln); swept(f, 'hair', .6, .09, 7, .024, 4, **ln)
    c = np.array([0, S.line(0, **ln) + .030, S.c[2] - .004]); rx, rz = S.half + .034, (S.front - S.back) / 2 + .038; A = np.linspace(-np.pi, np.pi, 45)[:-1]; pr = [(.02, .165), (.50, .168), (.80, .150), (.92, .100), (1.0, .020), (1.05, .004), (1.55, -.004), (2.05, .004), (2.10, -.006), (2.02, -.012), (1.5, -.018), (1.0, -.012)]
    G = np.array([np.stack([np.sin(A) * rx * r, c[1] + h - .10 * max(0, r - 1) ** 1.5 * (np.cos(A * 2) * .9 - .1) - .022 * np.exp(-(np.sin(A) / .35) ** 2) * (r < .7) + .012 * np.sin(A * 3 + 1) * max(0, r - 1), c[2] + np.cos(A) * rz * r], 1) for r, h in pr]); p = sheet(G, f.w('head', n=G.shape[0] * 44), wrap=True, a='hatc', b='strap', wa='leather', wb='leather', paint='leather', stitch=0); orient(p, c - [0, .02, 0]); hem_dist(p, None); f.add(p)
    hb = np.array([np.stack([np.sin(A) * rx * r, np.full(44, c[1] + h), c[2] + np.cos(A) * rz * r], 1) for r, h in ((.99, .066), (1.045, .040), (1.055, .014))]); p = sheet(hb, f.w('head', n=132), wrap=True, a='strap', b=BR, wa='leather', wb='gold', paint='leather', trim=.005, stitch=0); orient(p, c); hem_dist(p, None); f.add(p)
    for k in (1, -1): o = norm(np.array([k * .34, .25, .92])); e = c + [k * .050, .050, rz * 1.06]; tor(f, e, .038, .012, ['head'], BR, 'gold', up=o); tor(f, e + o * .014, .036, .007, ['head'], HI, 'gold', up=o); ball(f, e + o * .004, .034, 'head', 'lens', 'crystal', glow=.75, sz=.7, paint='crystal')
    beard(f, 'hair', .028, 36, .018, wild=.12, mous=True); return f
