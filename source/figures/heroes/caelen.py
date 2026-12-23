"""Caelen, the Glass Weaver: a lean elf with silver hair swept back, a long green coat edged in gold over navy, a high collar, a mantle of
gold leaf on his shoulders, and a left forearm of living crystal."""
from figure import *
from wear import *
import anime

BACK = 'one unbroken emerald green coat falling from the belt to the heels in long soft folds, its hem embroidered in gold, a navy and gold belt, a mantle and layered shoulder plates of engraved polished gold, detailed silver hair over a high green collar; the left forearm and hand are pale blue crystal, the right hand is bare skin'
SAY = 'deep soft folds in the emerald green coat with gold embroidered edges, layered shoulder plates and mantle of engraved polished gold with bright edges and dark recesses, navy tunic, tall black leather boots, detailed silver swept-back hair, handsome semi-realistic elf face with amber eyes, his left forearm and hand entirely of glowing pale blue crystal'


def make():
    f = Figure('caelen', sex='m', muscle=.46, weight=.30, height=.72, ideal=1.0, head=1.24, hand=1.06, shoulders=1.02, waist=.90, legs=1.06, grip=(.05, 1), tall=2.08,
               t={'*ears/?-ear-shape-pointed': 1.0, '*ears/?-ear-scale-vert-incr': 1.0, '*ears/?-ear-scale-incr': .5, '*ears/?-ear-rot-backward': .4, 'neck/neck-scale-horiz-decr': .5})
    anime.head(f, jaw=.92, eye=1.02)
    s = f.skin; P = f.P; J = f.J; ny = J['neck01'][1]; hy = P['hips'][1]
    f.flesh(OR(np.where(s.wh > .2, 1.0, -1), np.where((s.side < 0) & (s.arm > 1.84), 1.0, -1), np.where((s.up > .86) & (s.wa < .3), 1.0, -1)))
    anime.eyes(f, '#c08a3e', tilt=.14, open_=.92); anime.brows(f, 'hair-0.4', tilt=.55, thick=1.0); anime.mouth(f, .042, smile=.25)
    # ---- under it: navy to the throat, dark breeches, tall boots
    cut(f, torso(f, -.1, .965, .2), .006, 4, 'under', None, 'cloth', fold=.004)
    cut(f, legs(f, -1, 1.6, 0, .06), .007, 5, 'dark-0.05', None, 'cloth', gather=1.2, seed=4)
    boots(f, 1.42, 'boot', .014, trim=.012, b='trim-0.1', wb='gold', toe=.5)
    for sd in (1, -1):
        cut(f, AND(legs(f, .93, 1.2, sd), np.where(s.V[:, 2] > -.02, 1, -1.0)), .026, 16, 'boot+0.06', 'trim', 'leather', 'gold', trim=.012, stitch=0); 
        b = 'shinL' if sd > 0 else 'shinR'
        for t in (1.45, 1.72): cut(f, legs(f, t, t + .055, sd), .019, 14, 'boot+0.12', None, 'leather', stitch=0); q = P['shinL'] * (1 - (t - 1)) + P['footL'] * (t - 1); ball(f, [sd * (abs(q[0]) + .058), q[1] - .01, .01], .016, b)
    # ---- the coat: open in front over the navy, close about the waist, long behind
    cb = cut(f, coatbody(f, -.03, .93, np.where(s.side > 0, 1.13, 1.80), (.86, .078)), .0165, 6, 'body', 'trim', 'cloth', 'gold', trim=.015, motif=('leaf', .021, .026, 3.0), fold=.0055, gather=1.3, edge=lambda c, q: True)
    cut(f, sleeves(f, 1.62, 1.84, -1), .023, 8, 'under', 'trim', 'cloth', 'gold', trim=.013, motif=('dia', .02, .03, 1.2))       # his right cuff
    cf = lambda A, d: np.where(np.abs(A) < 2.2, np.abs(A) - (.34 + .62 * d ** .8), 1.0)
    y1 = lambda A: .30 + .20 * np.cos(A) + .02 * np.cos(6 * A)
    skirt(f, hy + .055, y1, -np.pi, np.pi, .17, .024, .024, 7, 16, 60, 'body', 'trim', 'cloth', 'gold', line='under', cutf=cf, trim=.017, motif=('leaf', .024, .034, 3.0), back=.16, seed=6, fold_=0)
    skirt(f, hy + .04, lambda A: .70 + 0 * A, -.42, .42, .03, .012, .010, 5, 9, 10, 'under', 'trim', 'cloth', 'gold', trim=.012, motif=('dia', .018, .03, 1.2), seed=9)       # navy before his legs
    # ---- belt, sash, clasp
    band(f, hy + .075, .105, .026, 'under', 'cloth', 'trim', 'gold', trim=.012, motif=('dia', .028, .05, 1.1)); band(f, hy + .05, .036, .034, 'boot+0.05', 'leather', tilt=.012); gem(f, [0, hy + .072, girth(f)(hy + .07, 0) + .034], .026, 'hips', a='glow+0.2')
    for x, y in ((.075, 0), (-.075, 0)): ball(f, [x, hy + .073 + y, girth(f)(hy + .07, x * 6) + .033], .011, 'hips', sz=.7)
    # ---- the collar, standing to his jaw
    collar(f, .135, .56, .046, 'body-0.08', 'trim', back=.92, front=.62, point=.035, line='under+0.05', trim=.013, motif=('leaf', .017, .024, 3.0))
    collar(f, .062, .30, .006, 'under+0.05', 'trim', back=1.0, front=.95, r0=.003, trim=.009)
    # ---- the mantle: leaves of gold laid over his shoulders and chest
    x = np.abs(s.V[:, 0]); r = np.sqrt((s.V[:, 0] * .92) ** 2 + ((s.V[:, 1] - ny - .02) * 1.12) ** 2 + ((s.V[:, 2] - J['neck01'][2]) * .95) ** 2); mant = AND(.232 + .03 * np.cos(3 * np.arctan2(s.V[:, 0], -s.V[:, 2] + .02)) * (s.V[:, 2] < 0) - r, np.where(s.wh > .3, -1, 1), np.where(s.V[:, 2] > .02, (x - .036 - .35 * np.maximum(r - .10, 0)) * 1.5, 1))
    def etched(z): a = np.abs(np.sin(z.P[:, 0] * 70 + 6 * np.sin(z.P[:, 1] * 38))) ; g = PT.sm(.16, .04, a) * (z.hd > .014); z.L *= 1 - .45 * g; z.h -= .0016 * g
    cut(f, mant, .030, 14, 'trim-0.2', 'trim+0.1', 'gold', 'gold', trim=.013, extra=etched, thick=.009, keep=.7)
    for sd in (1, -1): pauldron(f, sd, 1.0, 3, 'trim-0.2', 'trim+0.1', 'gold', 'gold', .018, trimw=.010, point=.018, extra=etched)
    cord(f, [[.115, ny - .075, .095], [.05, ny - .135, .148], [0, ny - .15, .156], [-.05, ny - .135, .148], [-.115, ny - .075, .095]], .0062, 'spine'); gem(f, [0, ny - .158, .158], .021, 'spine', (0, .1, 1), a='glow+0.25', tall=1.3)
    # ---- the crystal arm
    a0 = np.where(s.side > 0, s.arm - 1.04, -1.0) * .3
    def facet(z):
        n = 26; q = np.floor(z.P * n + 2.2 * PT.fbm(z.P, 9, 4, 2)[:, None]); h = np.modf(np.sin(q @ np.array([12.99, 78.2, 37.7])) * 43758.5)[0]; z.L *= .62 + .85 * np.abs(h); z.B = np.clip(.04 + .62 * PT.sm(.5, 1, np.abs(np.modf(h * 7.3)[0])) * PT.sm(.95, 1.6, z.arm), 0, 1); z.G = PT.sm(.35, .7, np.abs(np.modf(h * 3.1)[0])) * .9; z.edge = 1.8
    p = s.cut(a0, .004, 1, a='crystal-0.35', b='sand', wa='crystal', wb='crystal', paint='crystal', extra=facet); p = M.thin(p, .5); hem_dist(p); f.add(p)
    rng = np.random.default_rng(5)
    for i in range(11):       # splinters of it growing up past his elbow
        an = i / 11 * 6.283 + rng.uniform(-.2, .2); t = rng.uniform(.0, .16); R = f.body.R['foreL']; c = P['foreL'] + R @ np.array([0, -t * .42, 0]); o = R @ np.array([np.sin(an), 0, np.cos(an)]); up = R @ np.array([0, 1.0, 0]); l = rng.uniform(.06, .15); cord(f, [c + o * .038, c + o * .058 + up * l], .015, ['foreL'], 'crystal', 'crystal', 5, 2, taper=None, glow=.8) if 0 else f.add(shardp(f, c + o * .036, norm(up + o * .35), l, .0165, ['foreL']))
    # ---- hair: swept back from his brow, long to the nape
    ln = dict(hi=.12, side=.15); haircap(f, 'hair-0.12', .006, **ln); S = scalp(f)
    def back(p, r, t): x = r[0] / S.half; hgt = (r[1] - S.e[1]) / (S.top - S.e[1]); return np.array([x * (.55 - .9 * t), .62 * (1 - t * 2.4) * max(0, hgt) - .55 * t - .25 * (1 - hgt), -1.0 + .35 * t])
    R = roots(f, 7, 22, -1.8, 1.8, 2, .0, .86, **ln); R = R[R[:, 2] > S.c[2] - .06]; hgt = np.clip((R[:, 1] - S.e[1]) / (S.top - S.e[1]), 0, 1)
    comb(f, R, back, .17 + .10 * hgt, .024, 10, lambda t: .009 + .024 * np.sin(np.clip(t * 1.2, 0, 1) * 2.7), .2, seed=7, jit=.05)
    R = roots(f, 5, 15, 1.7, 2 * np.pi - 1.7, 5, .05, .9, **ln); comb(f, R, lambda p, r, t: np.array([r[0] * 1.4 * (1 - t), -1.0, -.40 + .3 * t]), .17, .025, 9, lambda t: .010 + .014 * t, .3, seed=11, jit=.06)
    F = np.array([S.V[S.t.query([x, S.line(np.arctan2(x, .1), **ln), S.front])[1]] for x in (.024, .040, .052, -.012, -.03)])
    comb(f, F, lambda p, r, t: np.array([.80 * np.sign(r[0] + .02) + .1, .50 - 2.2 * t, .55 - 1.1 * t]), [.10, .125, .135, .08, .07], .0095, 11, lambda t: .009 + .015 * np.sin(t * 3), .5, seed=4, jit=.05)       # what will not lie down, over his brow
    return f


def shardp(f, at, d, l, r, bone, a='crystal', glow_=.85, n=6):
    d = norm(np.asarray(d, float)); u = norm(np.cross(d, [0, 0, 1.0] if abs(d[2]) < .8 else [1.0, 0, 0])); v = np.cross(d, u); A = np.arange(n) / n * 2 * np.pi; rg = lambda q, h: at + d * h + (np.cos(A)[:, None] * u + np.sin(A)[:, None] * v) * q
    P = np.concatenate([rg(r * .7, 0), rg(r, l * .55), [at + d * l], [at - d * l * .1]]); F = []
    for i in range(n): j = (i + 1) % n; F += [[i, j, n + i], [j, n + j, n + i], [n + i, n + j, 2 * n], [j, i, 2 * n + 1]]
    F = np.array(F); V = P[F.ravel()]; p = Piece(V, np.arange(len(V)).reshape(-1, 3), f.w(*bone, n=len(V)), a, None, 'crystal', None, 'crystal', glow=glow_); return orient(p, at + d * l * .4)
