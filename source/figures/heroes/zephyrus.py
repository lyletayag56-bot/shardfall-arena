"""Zephyrus, the Tempest Vanguard: an eagle's head, white-feathered, on a warrior's body in white storm-plate edged with gold over teal; two great wings."""
from kit import *

SAY = 'a majestic eagle warrior: white feathered eagle head with a sharp golden curved beak and fierce golden eyes, crest of long teal feathers, white feathered neck ruff, massive white and gold storm plate armour with teal enamel and engraved wind patterns, huge layered white shoulder plates with golden edges and a teal gem, teal cloth tabard with golden embroidery, white and gold plate skirt, white and gold greaves with golden talon feet, golden gauntlets, big folded white and grey feathered wings behind'
BACK = 'a majestic eagle warrior: white feathered head with a crest of long teal feathers, two big folded feathered wings, white at the shoulders and grey at the tips, huge layered white shoulder plates with golden edges, white and gold plate armour with teal cloth'


def make():
    f = person('zephyrus', 'm', 'strong', 2.14, (1, 1), shoulders=1.12, head=1.12); s, P, J, ny, hy, x, g = marks(f); V = s.V; W_, GD, TL = 'body', 'trim', 'teal'; f.head = anime.head(f, jaw=.8) or f.head
    cut(f, np.where(s.wh > .2, 1.0, -1), .010, 14, 'skin', None, 'fur', keep=.5, hem=False); S = scalp(f); e = S.e
    # ---- the head: feathers lying back from the beak, the beak, the brows, the eyes
    c = np.array([0, e[1] + .010, S.c[2]]); fr = np.array([0, e[1] - .012, S.front + .005]); L = []; rg = np.random.default_rng(3); used = S.V[S.V[:, 1] > ny + .02]
    for i in range(330):
        q = used[rg.integers(len(used))]; n_ = norm(q - c); 
        if n_[2] > .88 or (n_[2] > .30 and -.018 < q[1] - e[1] < .058 and abs(q[0]) < .092): continue
        d = norm(norm(q - fr) * .9 - n_ * ((norm(q - fr)) @ n_) * .85 + n_ * .28 + np.array([0, -.25, -.15])); l = .050 + .035 * (1 - max(0, n_[2])); L.append(lock(f, np.array([q + n_ * .010 + d * l * t + n_ * .008 * np.sin(t * 3) for t in np.linspace(0, 1, 5)]), .036, .30, 'skin' if i % 4 else 'skin-0.10', None, up=n_, W=f.w('head', n=5), seed=i, prof=lambda t: np.interp(t, [0, .2, .7, 1], [.5, 1, .9, .2])))
    for a in {q.a for q in L}: A = [q for q in L if q.a == a]; p = A[0].join(*A[1:]); p.wa = 'cloth'; p.paint = 'fur'; f.add(p)
    B = np.array([0, e[1] - .020, S.front - .030]); cord(f, [B, B + [0, .016, .090], B + [0, -.006, .165], B + [0, -.078, .196]], .064, 'head', 'beak', 'gold', 12, 14, flat=.86, up=[1, 0, 0], taper=lambda t: (1 - t) ** .62 * .98 + .02); cord(f, [B + [0, -.040, 0], B + [0, -.050, .085], B + [0, -.064, .135]], .044, 'head', 'beak-0.25', 'gold', 10, 8, flat=.55, up=[1, 0, 0], taper=lambda t: 1 - .85 * t)
    for k in (1, -1):
        E = np.array([k * .062, e[1] + .022, S.front - .004]); ball(f, E, .028, 'head', 'eye', 'eye', 12, paint='glow', glow=.45, sz=.8); ball(f, E + [k * .008, 0, .017], .012, 'head', '#17120d', 'eye', 8, paint='plain'); cord(f, [E + [-k * .044, .002, .034], E + [k * .004, .032, .024], E + [k * .056, .042, -.036]], .017, 'head', 'skin-0.15', 'cloth', 7, 9, flat=.6, taper=lambda t: .6 + .6 * np.sin(t * 3.1), paint='fur')
    # ---- the crest on its hinge
    h = hinge(f, 'crest', 'head', [0, S.top - P['head'][1] - .030, S.c[2] - P['head'][2] + .010])
    for i, (a, b_, l, w) in enumerate(((0, .55, .36, .062), (.30, .50, .33, .056), (-.30, .50, .33, .056), (.62, .36, .28, .050), (-.62, .36, .28, .050), (.16, .85, .25, .050), (-.16, .85, .25, .050), (.40, .80, .21, .044), (-.40, .80, .21, .044), (.9, .2, .22, .042), (-.9, .2, .22, .042))): d = np.array([np.sin(a) * .8, b_, -.80]); d = norm(d); feather(f, h, [[np.sin(a) * .03, -.02, .02], d * l * .55 + [0, .03, 0], d * l + [0, -.01, -.03]], w, 'hair' if i % 2 else 'hair+0.2', 'crest', up=norm(np.array([np.sin(a) * .4, .7, .5])), seed=i)
    # ---- plate
    cut(f, torso(f, -.1, .97, .5), .010, 9, 'pants', None, 'cloth'); cut(f, sleeves(f, -.1, 1.9), .009, 6, 'pants', None, 'cloth', fold=.004); cut(f, legs(f, -1, 1.2, 0, .06), .010, 8, 'pants', None, 'cloth', fold=.004)
    breast(f, W_, GD, .14, .92, .0, .036, .020, (.84, .06), trim=.016, motif=('leaf', .024, .044, 2.0)); gem(f, [0, ny - .22, .190], .036, 'spine', (0, .1, 1), 'glow', GD, tall=1.4); band(f, ny - .36, .030, .044, GD, 'gold', a0=-1.3, a1=1.3, n=18)
    fluff(f, ruff(f, 150, .085, .205, .025, -.080, 1.35, seed=4), .105, .044, 'skin', 'skin-0.10', 5, flat=.35)
    for sd in (1, -1):
        S_ = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S_]; pauldron(f, sd, 1.62, 3, W_, GD, 'metal', 'gold', .026, trimw=.017, point=.040, step=.060, motif=('wave', .024, .030, 2.2)); gem(f, P['arm' + S_] + R @ np.array([sd * .150, .030, .055]), .026, 'arm' + S_, R @ np.array([sd * .7, .3, .6]), 'glow', GD)
        cord(f, [P['arm' + S_] + R @ np.array([sd * .10, .115, 0]), P['arm' + S_] + R @ np.array([sd * .20, .16, -.01]), P['arm' + S_] + R @ np.array([sd * .27, .27, -.03])], .032, 'arm' + S_, GD, 'gold', 8, 9, flat=.4, taper=lambda t: 1 - .96 * t); cuff(f, 'arm' + S_, .58, .98, .016, W_, GD, trim=.009, rows=5, **MET); bracer(f, sd, W_, GD, .02, .96, .022, .030, .10, trim=.013); glove(f, sd, GD + '-0.15', 1.86, .010, 'gold')
        cuff(f, 'leg' + S_, .30, .86, .020, W_, GD, half=130, turn=70, rows=6, trim=.011, cut1=lambda A: .05 * np.cos(A), **MET); greave(f, sd, W_, GD, .02, .93, .026, 180, .08, .013, k=1.15)
        for a in (-.55, 0, .55): F0 = P['foot' + S_]; d = np.array([np.sin(a) * 1.0 + sd * .10, 0, np.cos(a)]); q = np.array([F0[0], .050, F0[2] + .035]); cord(f, [q, q + d * .10 + [0, .012, 0], q + d * .165 + [0, -.012, 0], q + d * .195 + [0, -.046, 0]], .028, 'shin' + S_, 'beak', 'gold', 8, 10, taper=lambda t: 1 - .92 * t ** 1.5)
        cord(f, [np.array([F0[0], .055, F0[2] - .02]), np.array([F0[0], .045, F0[2] - .09]), np.array([F0[0], .010, F0[2] - .125])], .024, 'shin' + S_, 'beak', 'gold', 7, 7, taper=lambda t: 1 - .9 * t)
    band(f, hy + .085, .085, .044, 'boot', 'leather', GD, 'gold', trim=.010); ball(f, [0, hy + .085, g(hy + .08, 0) + .048], .050, 'hips', GD, 'gold', 12, sz=.4); gem(f, [0, hy + .085, g(hy + .08, 0) + .062], .022, 'hips', a='glow', setting=None)
    faulds(f, 2, hy + .060, .080, W_, GD, .030, .018); tasset(f, W_, GD, .80, .42, hy - .02, .32, .060, .055); skirt(f, hy + .03, hy - .34, flare=.070, off=.020, fold=.014, nf=9, a='cloth', b=GD, trim=.014, legw=.68, seed=3)
    tabard(f, 'tabF', 1, .110, .66, 'cloth', GD, .035, hem='point', trim=.018, motif=('wave', .028, .040, 2.3), off=.075); tabard(f, 'tabB', -1, .11, .60, 'cloth', GD, .035, hem='point', trim=.018, off=.06)
    # ---- the wings, folded as he stands: an arm out to the wrist, a hand of long feathers from there
    for S_, k in (('L', 1), ('R', -1)):
        h1 = hinge(f, 'zw' + S_, 'spine', [k * .115, ny - P['spine'][1] - .085, -.215], (-.14, k * .72, k * .98)); h2 = hinge(f, 'zw' + S_ + '2', 'zw' + S_, [k * .60, .07, 0], (0, 0, -k * 1.92)); n1, n2 = 'zw' + S_, 'zw' + S_ + '2'
        cord(f, [h1.put([0, 0, 0]), h1.put([k * .30, .075, 0]), h1.put([k * .60, .07, 0])], .050, n1, 'wing', 'cloth', 9, 9, flat=.7, taper=lambda t: 1.1 - .3 * t, paint='fur'); cord(f, [h2.put([0, 0, 0]), h2.put([k * .16, .045, 0]), h2.put([k * .34, .03, 0])], .040, n2, 'wing', 'cloth', 8, 8, flat=.7, taper=lambda t: 1 - .75 * t, paint='fur')
        for row, (n, l0, w, z, col) in enumerate(((7, .52, .092, -.012, 'wing2+0.15'), (8, .33, .080, .006, 'wing'), (8, .18, .070, .020, 'wing'))):
            for i in range(n): t = (i + .5) / n; at = np.array([k * .62 * t, .06 * np.sin(t * 3) + .01, z]); feather(f, h1, [at, at + [k * .015, -l0 * .55, z * .4], at + [k * .05, -l0 * (.86 + .22 * t), 0]], w, col if (i + row) % 2 else col + '-0.10' if '+' not in col else 'wing2+0.05', n1, seed=i + row * 9)
        for row, (n, l0, w, z, col) in enumerate(((9, .92, .096, -.018, 'wing2'), (8, .50, .084, .004, 'wing2+0.35'), (7, .26, .072, .020, 'wing'))):
            for i in range(n): t = i / (n - 1); a = np.radians(-92 + 86 * t); d = np.array([k * np.cos(a), np.sin(a), 0]); l = l0 * (.72 + .36 * np.sin(np.pi * (.25 + .6 * t))); at = np.array([k * .34 * t, .035, z]); feather(f, h2, [at, at + d * l * .55 + [0, .02, z * .4], at + d * l + [0, 0, 0]], w, col if (i + row) % 2 else col + '-0.12' if '+' not in col else 'wing2+0.22', n2, seed=i + row * 9 + 40, tip=.25)
    return f
