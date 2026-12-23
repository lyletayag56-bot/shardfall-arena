"""Sari, the Temporal Nomad: brown skin, brown hair cut anyhow, brass goggles pushed up into it; a teal cowl, a sleeveless tunic under a harness
of straps, a brass gauntlet, wide breeches in tall boots, a tabard, a pouch. (The hourglass and the staff are built in the game.)"""
from figure import *
from wear import *
import anime

BACK = 'turquoise desert tunic and wrapped scarf with soft folds, crossed brown leather harness, belts and pouches, a big brass clockwork gauntlet on the right arm, a banner of turquoise cloth with golden pattern, brown breeches, strapped leather boots, dark brown dreadlocks'
SAY = 'turquoise desert tunic and wrapped scarf with soft folds, brown leather harness and belts with brass buckles, a big brass clockwork gauntlet on the right arm, a banner of turquoise cloth with golden pattern before the legs, brown breeches, strapped leather boots, dark brown dreadlocks, brass goggles with glowing aqua lenses on the brow, semi-realistic tanned face with green eyes'


def make():
    f = Figure('sari', sex='f', muscle=.50, weight=.32, height=.55, ideal=.95, cup=.34, firm=.9, head=1.28, hand=1.04, shoulders=.97, waist=.91, legs=1.05, grip=(1, .35), tall=1.94, t={'neck/neck-scale-horiz-decr': .6})
    anime.head(f, eye=1.06)
    s = f.skin; P = f.P; J = f.J; ny = J['neck01'][1]; hy = P['hips'][1]; V = s.V; x = np.abs(V[:, 0]); g = girth(f)
    f.flesh(OR(np.where(s.wh > .2, 1.0, -1), (s.arm + .3) * .3, np.where((s.up > .75) & (s.wa < .6), 1.0, -1)))
    anime.eyes(f, '#4fc4b4', tilt=.06, open_=1.05); anime.brows(f, 'hair-0.25', tilt=.1, thick=1.25); anime.mouth(f, .040, smile=.8, side=.4)
    # ---- the tunic: teal, sleeveless, bound at its edges
    cut(f, torso(f, -.05, .95, .14), .010, 6, 'body', 'leather', 'cloth', 'leather', trim=.014, bead=False, fold=.006, ff=15, edge=lambda c, q: c[1] > hy + .1)
    # ---- breeches, wide and gathered into the boots; boots to the knee, folded down and strapped
    cut(f, legs(f, -1, 1.20, 0, .04), lambda k: .012 + .046 * bump(.62, .42, k.leg) * (k.wl > .3) + .012 * (k.leg > .1), 14, 'pants', None, 'cloth', fold=.010, ff=12, gather=1.6, keep=.5)
    boots(f, .84, 'boot', .016, trim=.010, b='leather+0.15', wb='leather', toe=.15, heel=.018, k=8)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cuff(f, 'shin' + S, .10, .29, .024, 'scarf-0.1', 'leather', 'cloth', 'leather', flare=(.010, .006), trim=.010, bead=False, fold=.004, cut1=lambda a: .025 * np.cos(a - 1.4))
        for t in (.44, .62, .86): cuff(f, 'shin' + S, t, t + .05, .0215, 'leather', None, 'leather', rows=3); ball(f, limb(f, 'shin' + S).at(t + .025, .35, .028), .013, 'shin' + S)
    # ---- the cowl: wound thick about her neck, an end of it down her back
    nz = J['neck01'][2]; rng = np.random.default_rng(3)
    for i, (y, R, r, tl) in enumerate([(-.052, .118, .040, .10), (-.018, .100, .036, -.05), (.016, .088, .031, .08)]):
        A = np.linspace(0, 2 * np.pi, 34); pth = np.stack([np.sin(A) * R * 1.05, ny + y + .012 * np.sin(A * 2 + i) - .035 * np.cos(A) * (1 - i * .3) + tl * .1 * np.sin(A), nz + .008 + np.cos(A) * R * .96], 1); rr = r * (1 + .13 * np.sin(A * 3 + i * 2) + .08 * np.sin(A * 7 + i)); p = tube(pth, rr, 12, f.w(('spine', .85), ('head', .15), n=34), cap=False, flat=.86, a='scarf', wa='cloth', paint='cloth', fold=.007, ff=20, stretch=.6, seed=i + 2); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    f.chain('scarf', [.05, ny - .02, nz - .13], .52, 'spine'); u = np.linspace(0, 1, 12); G = np.array([[[.05 + (v - .5) * (.13 + .05 * t) + .015 * np.sin(t * 5), ny - .02 - .52 * t - (.05 * np.abs(v - .5) if t > .9 else 0), nz - .135 - .012 * np.sin(v * 9 + t * 3) - .02 * t] for v in np.linspace(0, 1, 9)] for t in u]); p = sheet(G, chainw(f, 'scarf', G.reshape(-1, 3)), a='scarf', b='trim', wa='cloth', wb='gold', paint='cloth', trim=.010, bead=False, motif=('wave', .014, .03, 2.0)); orient(p, [0.05, ny - .3, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 9) * .7; f.add(lining(p)); lip(p, .005, .002); f.add(p)
    # ---- the harness, brass where its straps meet
    for sd in (1, -1):
        strap(f, [[sd * .105, ny - .03, -.01], [sd * .100, ny - .12, .10], [sd * .088, ny - .24, .13], [sd * .070, hy + .20, .11], [sd * .085, hy + .09, .10]], .034, .020, 'leather'); strap(f, [[sd * .105, ny - .03, -.02], [sd * .085, ny - .14, -.13], [sd * .03, ny - .30, -.13], [-sd * .05, hy + .16, -.12], [-sd * .10, hy + .09, -.09]], .034, .020, 'leather')
        a = .74 * sd; y = ny - .135; ball(f, [sd * .100, y + .01, g(y, .85) * .72 + .036], .017, 'spine', sz=.5)
    band(f, ny - .315, .036, .020, 'leather', trim=.004); k = g(ny - .315, 0) + .028; tor(f, [0, ny - .315, k], .021, .006, ['spine'], up=(0, .1, 1)); ball(f, [0, ny - .315, k - .004], .013, 'spine', 'lens', 'crystal', sz=.6, glow=.5)
    # ---- belts, buckle, pouch, vials
    band(f, hy + .070, .082, .030, 'leather', 'leather', 'trim', 'gold', trim=.006, motif=('dia', .022, .038, 1.0)); z = g(hy + .07, 0) + .042; tor(f, [0, hy + .07, z], .036, .010, ['hips'], up=(0, 0, 1)); tor(f, [0, hy + .07, z], .019, .006, ['hips'], up=(0, 0, 1)); ball(f, [0, hy + .07, z - .004], .016, 'hips', 'lens', 'crystal', sz=.6, glow=.6)
    for i in range(8): a = i / 8 * 6.283; ball(f, [np.sin(a) * .037, hy + .07 + np.cos(a) * .037, z], .0085, 'hips')
    band(f, hy + .005, .036, .038, 'leather-0.12', 'leather', tilt=-.030)
    for sd, y, w, h in ((-1, -.055, .068, .11), (1, -.035, .045, .075)):
        a = sd * 1.25; r = g(hy + y, a) + .040; c = np.array([np.sin(a) * r, hy + y, np.cos(a) * r + .01]); O = norm(c * [1, 0, 1]); T = np.cross([0, 1.0, 0], O); box(f, c, T, [0, 1, 0], O, (w, h, .040), 'leather', [('hips', .7), ('legL' if sd > 0 else 'legR', .3)]); box(f, c + np.array([0, h * .30, 0]) + O * .006, T, [0, 1, 0], O, (w * 1.10, h * .46, .042), 'leather+0.12', [('hips', .7), ('legL' if sd > 0 else 'legR', .3)]); ball(f, c + O * .048 + [0, h * .10, 0], .011, 'hips', sz=.6)
    for i in range(3):
        a = .72 + i * .17; r = g(hy, a) + .046; c = np.array([np.sin(a) * r, hy - .028, np.cos(a) * r]); cord(f, [c + [0, -.030, 0], c + [0, .024, 0]], .0125, 'hips', a=('sand', 'lens', 'star')[i], wa='crystal', paint='crystal', glow=.7, n=8, steps=3, taper=lambda t: 1.0); cord(f, [c + [0, .022, 0], c + [0, .040, 0]], .0085, 'hips', a='trim', steps=3, taper=lambda t: 1.0)
    # ---- the tabard before and behind, their hems ragged; lifted by her knees
    for n, k, ln in (('tabF', 1, .47), ('tabB', -1, .52)):
        at = [0, hy - .015, k * (g(hy, 0 if k > 0 else np.pi) + .020)]; f.bones.append(n); f.extra.append((n, 'hips', [0.0, -.015, float(at[2])])); f.P[n] = np.array(at); f.body.R[n] = np.eye(3); u = np.linspace(0, 1, 12); v = np.linspace(-1, 1, 11)
        G = np.array([[[q * (.098 + .022 * t), at[1] + .05 - ln * t - (.045 * np.abs(np.sin(q * 7.0)) if t > .95 else 0), at[2] + k * (.012 + .055 * t - .03 * q * q + .007 * np.sin(q * 8 + t * 2) * t)] for q in v] for t in u]); p = sheet(G, f.w(n, n=132), a='body-0.05', b='trim', wa='cloth', wb='gold', paint='cloth', trim=.012, motif=('key', .020, .032, 1.6), fold=.006); orient(p, [0, at[1] - .2, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 11) * .55; f.add(lining(p)); lip(p, .006, .002); f.add(p)
    # ---- her left arm: a brass band, the forearm bound in leather, a glove without fingers
    cuff(f, 'armL', .42, .50, .009, 'trim', None, 'gold', trim=.004, rows=4, belly=.004); cut(f, sleeves(f, 1.10, 2.02, 1), .008, 6, 'leather', 'trim', 'leather', 'gold', trim=.006)
    for t in (.18, .36, .54, .72): cuff(f, 'foreL', t, t + .065, .0125, 'leather-0.15', None, 'leather', rows=3)
    # ---- her right: the gauntlet, plate over plate, pipes at its cuff, a stone on the wrist
    cuff(f, 'armR', .54, .66, .009, 'leather', None, 'leather', rows=4); cut(f, sleeves(f, 1.66, 3.2, -1), .0075, 2, 'trim-0.12', 'trim+0.2', 'gold', 'gold', keep=.5, trim=.005)
    for a, b, o, fl in ((.52, .82, .014, .006), (.34, .62, .018, .007), (.14, .42, .022, .008), (-.02, .22, .026, .020)): cuff(f, 'foreR', a, b, o, 'trim', 'trim+0.25', 'gold', 'gold', flare=(fl, 0), trim=.008, belly=.003)
    R = f.body.R['foreR']; C = P['foreR']; at = lambda t, a, r: C + R @ np.array([np.sin(a) * r, -t * .40, np.cos(a) * r])
    for a in (2.6, 3.5): cord(f, [at(.42, a, .058), at(.10, a, .066), at(-.10, a, .078)], .0095, 'foreR', a='trim-0.25', steps=8); cord(f, [at(-.09, a, .077), at(-.17, a, .081)], .0145, 'foreR', a='trim+0.1', steps=4, taper=lambda t: .8 + .5 * t)
    gem(f, at(.74, -1.4, .062), .020, 'foreR', R @ np.array([-1.0, 0, .15]), 'lens')
    # ---- hair: thick, brown, never combed
    ln = dict(hi=-.1, side=.1, burn=.6, nape=.2); haircap(f, 'hair-0.1', .010, **ln); S = scalp(f); rng = np.random.default_rng(9)
    R_ = roots(f, 7, 17, seed=6, u0=.02, u1=.95, **ln); jt = rng.normal(0, .55, (len(R_), 3)); key = {tuple(np.round(r, 5)): j for r, j in zip(R_, jt)}
    def wild(p, r, t): o = norm(p - S.c); q = key.get(tuple(np.round(r, 5)), 0); a = S.ang(r); fr = max(0, np.cos(a)); return o * (.75 - 1.5 * t) + np.array([r[0] * 4 * (1 - .5 * t), -.55 - .55 * t, -.6 * (1 - fr) + fr * (.75 - .7 * t)]) + q * (1 - .4 * t)
    comb(f, R_, wild, .100 + .035 * rng.uniform(0, 1, len(R_)), .0215, 8, lambda t: .012 + .022 * np.sin(np.clip(t * 1.1, 0, 1) * 2.8), .3, flat=.30, seed=12, jit=.10, hug=1)
    # ---- the goggles, up on her brow
    c = np.array([0, S.line(0, **ln) + .062, S.front + .026]); A = np.linspace(.55, 2 * np.pi - .55, 30); r = lambda a: (S.half + .052) / np.sqrt(np.sin(a) ** 2 + (np.cos(a) * (S.half + .052) / (S.front - S.c[2] + .045)) ** 2); pth = np.stack([np.sin(A) * r(A), c[1] - .028 * (1 - np.cos(A)) * .5, S.c[2] + np.cos(A) * r(A)], 1); p = tube(pth, .013, 8, f.w('head', n=30), cap=False, flat=.35, up=[0, 1, 0], a='leather', wa='leather', paint='leather', stitch=0); f.add(orient(p, S.c))
    for k in (1, -1): o = norm(np.array([k * .30, .32, .92])); e = c + [k * .050, 0, -.004]; tor(f, e + o * .010, .040, .0115, ['head'], up=o); tor(f, e + o * .024, .038, .007, ['head'], 'trim+0.2', up=o); ball(f, e + o * .012, .036, 'head', 'lens', 'crystal', glow=.55, sz=.7)
    cord(f, [c + [-.012, 0, .012], c + [.012, 0, .012]], .008, 'head', steps=3, taper=lambda t: 1)
    return f
