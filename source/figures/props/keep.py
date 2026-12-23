"""What each side holds: its towers and the crystal of its base, standing (t0, c0), fallen (t1, c1), and the crystals that hang over them (t2, c2, c3).
They are painted in the blue of the allies; a second sheet, the same paint turned red, is made for the other side (sides)."""
from props import *
import things as TH
from things import Part, ip
from kit import curve
ST, S2, DK, GD, TM, CR, MS = '#98a4a8', '#b4bfc0', '#5c686e', '#d0a045', '#2f6fc0', '#5cc4ff', '#5d7a4a'
SEED = 11


class Bench(TH.Thing):
    """a place to build: one bone, its pieces taken off as a prop's"""
    def __init__(self): super().__init__('bench', dict(b=(None, (0, 0, 0)))); self.B = self.on('b')
    def pieces_(self):
        out = []
        for p in self.pieces: p.compact(); N = p.nrm(); V, F = p.V, p.F; c = p.a.split('+')[0].split('-')[0]; from view import shade; k = p.a[len(c):]; out.append((V, F, N, shade(c, float(k)) if k else c, (1.0 if c == TM else 0.0, 1.0 if p.opt.get('glow') else 0.0, 1.0 if c in (TM, CR) else 0.0)))
        return out


def stone(seed, size, at, yaw, c=ST, keep=120): V, F, N = boulder(seed, size, at, yaw, keep=keep); return (V, F, N, c, (0, 0, 0))
def block(size, at, yaw=0, tilt=(0, 0), c=ST, seed=1, keep=120, bevel=.06): V, F, N = blockstone(size, at, yaw, tilt, bevel, seed, keep); return (V, F, N, c, (0, 0, 0))
P = lambda a, d, y: [np.sin(a) * d, y, np.cos(a) * d]


def crystal(B, at, h, r, c=CR, tilt=(0, 0), n=6, seed=0, glow=.6):
    """a tall cut crystal, pointed at both ends"""
    rg = np.random.default_rng(seed); A = np.arange(n) / n * 2 * np.pi + rg.uniform(0, 1); rows = ((-.50, .02), (-.30, .62), (.10, 1.0), (.30, .84), (.50, .02)); G = []
    for y, k in rows: q = r * k * (1 + rg.uniform(-.10, .10, n)); G.append(np.stack([np.sin(A) * q, y * h + rg.uniform(-.03, .03, n) * h * (0 < k < 1 and k > .1), np.cos(A) * q], 1))
    G = np.array(G); a, b = tilt; Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Rz = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]]); G = G @ (Rz @ Rx).T + np.asarray(at, float); p = B._sheet(G, at, c, 'crystal', wrap=True, paint='crystal', glow=glow); V, F, N = crease(p.V, p.F, 12); p.V, p.F, p.N = V, F, N; p.W = np.tile(p.W[0], (len(V), 1)); p.at = {k: np.zeros(len(V)) for k in p.at}; return p


def wing(B, k, at, l, n=5, a='#dfe6e6', b=GD):
    for i in range(n): t = i / (n - 1); L = l * (.62 + .50 * t); o = np.asarray(at, float) + [0, .05 * i, -.02 * i]; B.blade([o, o + [k * L * (.62 - .34 * t), L * (.12 + .42 * t), 0], o + [k * L * (.95 - .52 * t), L * (.42 + .72 * t), -.02]], lambda t: ip(t, 0, .05, .5, .085, .85, .05, 1, .004) * l, lambda t: ip(t, 0, .05, .5, .085, .85, .05, 1, .004) * l, .028, a if i % 2 else GD, None, n=11, z=(0, .3, 1))


def make():
    s = Sheet(1024); T = Bench(); B = T.B; X = []
    # ---- the tower
    B.turned([(0, 1.06), (.09, 1.06), (.14, .99), (.22, .97)], DK, 'plain', n=16); B.turned([(.20, .90), (.24, .90), (.36, .88), (.42, .80), (.50, .64), (.62, .57), (1.2, .49), (2.1, .43), (2.52, .45), (2.72, .54)], ST, 'plain', n=20)
    [X.append(block((.13, .075, .20), P(a, .94, .27), a, c=S2 if i % 2 else ST, seed=i + 1, keep=60)) for i, a in enumerate(np.arange(14) / 14 * 6.283)]; [B.ring((0, y, 0), r, t, GD, 'gold', n=30, m=7) for y, r, t in ((.50, .655, .034), (1.18, .505, .026), (2.52, .462, .030))]
    B.turned([(1.24, .500), (1.27, .515), (1.40, .505), (1.43, .485)], TM, 'plain', n=24); B.ring((0, 1.44, 0), .492, .020, GD, 'gold', n=28)
    for i in range(4):        # four fangs of stone up its corners, banded in gold, a crystal in each
        a = .785 + i * 1.571; pth = [P(a, .92, .10), P(a, .93, .52), P(a, .74, 1.05), P(a, .53, 1.72), P(a, .56, 2.05)]; B.cord(pth, .175, S2, 'plain', 7, 14, taper=lambda t: ip(t, 0, 1.05, .5, .72, 1, .10), paint='plain'); [B.ring(P(a, d, y), r, .024, GD, 'gold', (np.sin(a) * u, 1, np.cos(a) * u), 16, 6) for d, y, r, u in ((.93, .42, .172, .05), (.80, .92, .140, -.4))]; crystal(B, P(a, 1.055, .66), .30, .070, seed=i, glow=.9)
    for i in range(4):        # a window alight on each side, over it the side's banner
        a = i * 1.571; o = np.array([np.sin(a), 0, np.cos(a)]); r = np.array([np.cos(a), 0, -np.sin(a)]); q = lambda x, y, d: o * d + r * x + np.array([0, y, 0]); B.blade([q(0, .66, .57), q(0, .86, .545), q(0, 1.10, .515)], .075, .075, .05, CR, None, 'glow', n=8, z=o, paint='glow', glow=1.0, bev=.8); B.blade([q(0, .60, .56), q(0, .86, .535), q(0, 1.17, .50)], lambda t: .125 * np.sin(np.pi * (.12 + .76 * t)) ** .5, lambda t: .125 * np.sin(np.pi * (.12 + .76 * t)) ** .5, .045, GD, None, 'gold', n=10, z=o, bev=.85)
        U = np.linspace(-1, 1, 9); G = [[q(u * (.215 - .015 * t), 2.62 - 1.02 * t + .11 * abs(u) * (t > .93) - .0, .575 - .055 * np.sin(np.pi * t) + .02 * np.sin(u * 5 + t * 3) + .015) for u in U] for t in np.linspace(0, 1, 9)]; B._sheet(G, q(0, 2.1, .2), TM, 'cloth', paint='cloth'); [B.cord([q(k * .218, 2.64, .575), q(k * .214, 2.1, .53), q(k * .205, 1.70, .58)], .017, GD, 'gold', 6, 8) for k in (1, -1)]; B.cord([q(-.27, 2.65, .585), q(.27, 2.65, .585)], .030, GD, 'gold', 8, 3); B.cord([q(-.205, 1.70, .585), q(0, 1.585, .575), q(.205, 1.70, .585)], .019, GD, 'gold', 6, 7)
        B.blade([q(0, 1.86, .560), q(0, 2.08, .555), q(0, 2.36, .575)], lambda t: .085 * np.sin(np.pi * t) ** .8 + .004, lambda t: .085 * np.sin(np.pi * t) ** .8 + .004, .022, GD, None, 'gold', n=11, z=o)
    B.turned([(2.66, .50), (2.80, .60), (2.92, .74), (3.02, .80), (3.12, .80), (3.15, .70), (3.05, .56), (3.00, .20)], S2, 'plain', n=20); B.ring((0, 3.07, 0), .805, .036, GD, 'gold', n=34, m=7); [X.append(block((.075, .13, .10), P(a, .66, 2.78), a, (.35, 0), ST, i + 3, 50)) for i, a in enumerate(np.arange(10) / 10 * 6.283)]
    for i in range(8): a = (i + .5) / 8 * 6.283; X.append(block((.145, .17, .085), P(a, .745, 3.27), a, (-.10, 0), S2, i + 9, 70)); B.cord([P(a, .755, 3.40), P(a, .77, 3.52), P(a, .775, 3.64)], .075, GD, 'gold', 5, 4, taper=lambda t: 1 - .95 * t)
    B.turned([(3.02, .44), (3.10, .46), (3.22, .34), (3.30, .30), (3.34, .20)], GD, 'gold', n=18); B.turned([(3.335, .21), (3.36, .001)], CR, 'glow', n=14, paint='glow', glow=1.0)
    for i in range(4): a = .39 + i * 1.571; B.cord([P(a, .40, 3.08), P(a, .62, 3.38), P(a, .66, 3.78), P(a, .48, 4.14), P(a, .30, 4.30)], .080, S2, 'plain', 8, 14, taper=lambda t: ip(t, 0, 1.1, .6, .72, 1, .08), paint='plain'); B.ring(P(a, .655, 3.62), .070, .020, GD, 'gold', (0, 1, 0), 14, 6)
    wing(B, 1, (.62, 2.70, .10), .92); wing(B, -1, (-.62, 2.70, .10), .92); s.add('t0', *T.pieces_(), *X)
    # ---- the tower fallen: its foot, a broken stump, what came down
    T = Bench(); B = T.B; X = []; B.turned([(0, 1.06), (.09, 1.06), (.14, .99), (.22, .97)], DK, 'plain', n=16); [X.append(block((.13, .075, .20), P(a, .94, .27), a, c=S2 if i % 2 else ST, seed=i + 1, keep=50)) for i, a in enumerate(np.arange(14) / 14 * 6.283) if i not in (2, 9)]
    A = np.arange(18) / 18 * 6.283; J = np.random.default_rng(4).uniform(.55, 1.15, 18); B._sheet([np.stack([np.sin(A) * r, np.minimum(y, J * .95), np.cos(A) * r], 1) for y, r in ((.20, .88), (.42, .80), (.58, .60), (.95, .54), (1.2, .52))] + [np.stack([np.sin(A) * .40, J * .95 - .03, np.cos(A) * .40], 1), np.stack([np.sin(A) * .36, np.full(18, .5), np.cos(A) * .36], 1)], (0, .4, 0), ST, 'plain', wrap=True); B.ring((0, .50, 0), .655, .034, GD, 'gold', n=26, m=6)
    [X.append(stone(sd, sz, at, y, c, 90)) for sd, sz, at, y, c in ((3, (.34, .26, .30), (.62, .28, .62), .3, ST), (5, (.26, .22, .26), (-.72, .26, .52), 1.2, S2), (9, (.30, .22, .24), (-.30, .26, .94), 2.0, ST), (12, (.22, .18, .20), (.98, .16, -.10), .7, DK), (14, (.24, .20, .22), (.20, .60, .10), .7, S2), (15, (.18, .15, .16), (-1.02, .12, -.12), .2, ST))]; X.append(block((.30, .16, .17), (.12, .34, .98), .5, (.2, .3), S2, 4, 80)); X.append(block((.17, .20, .11), (-.90, .34, .10), 1.3, (.4, .2), ST, 6, 70))
    B.cord([[.52, .30, .80], [.80, .30, 1.02], [1.12, .28, .98], [1.32, .22, .72]], .12, S2, 'plain', 7, 9, taper=lambda t: 1.1 - t, paint='plain'); [crystal(B, at, h, r, '#6f8fa8', tl, seed=i, glow=0) for i, (at, h, r, tl) in enumerate((((-.05, .92, .20), .60, .16, (.5, .4)), ((.34, .62, .52), .42, .11, (-.6, -.8)), ((-.48, .52, .70), .36, .10, (.9, .5))))]; s.add('t1', *T.pieces_(), *X)
    # ---- the crystal over it (about its own middle)
    T = Bench(); B = T.B; crystal(B, (0, 0, 0), 1.24, .30, seed=3, n=7); crystal(B, (.24, -.16, .10), .62, .13, tilt=(.1, -.28), seed=5); crystal(B, (-.22, -.20, .08), .54, .12, tilt=(.05, .30), seed=7); crystal(B, (.02, -.20, -.24), .56, .12, tilt=(-.3, 0), seed=8); s.add('t2', *T.pieces_())
    # ---- the shrine: steps, a basin of light, four horns that lean in over it
    T = Bench(); B = T.B; X = []; B.turned([(0, 1.66), (.10, 1.66), (.16, 1.58), (.24, 1.56)], DK, 'plain', n=28); B.turned([(.22, 1.40), (.36, 1.38), (.42, 1.30)], ST, 'plain', n=28); B.turned([(.40, 1.14), (.54, 1.12), (.62, 1.02), (.60, .84), (.52, .80)], S2, 'plain', n=28); B.ring((0, .405, 0), 1.315, .032, GD, 'gold', n=48, m=7); B.ring((0, .615, 0), 1.03, .042, GD, 'gold', n=44, m=8); B.turned([(.53, .84), (.535, .001)], CR, 'glow', n=26, paint='glow', glow=1.0)
    [X.append(block((.17, .085, .19), P(a, 1.52, .28), a, c=S2 if i % 3 else ST, seed=i + 1, keep=50)) for i, a in enumerate(np.arange(20) / 20 * 6.283)]
    for i in range(4):
        a = .785 + i * 1.571; X.append(block((.29, .22, .29), P(a, 1.26, .52), a, c=DK, seed=i + 40, keep=90)); X.append(block((.23, .10, .23), P(a, 1.26, .80), a, c=S2, seed=i + 50, keep=80)); B.cord([P(a, 1.24, .84), P(a, 1.46, 1.34), P(a, 1.42, 1.98), P(a, 1.10, 2.55), P(a, .72, 2.92)], .225, S2, 'plain', 8, 18, taper=lambda t: ip(t, 0, 1.05, .5, .78, 1, .10), paint='plain')
        [B.ring(P(a, d, y), r, .032, GD, 'gold', (np.sin(a) * u, 1, np.cos(a) * u), 20, 7) for d, y, r, u in ((1.30, .98, .222, .35), (1.46, 1.58, .185, 0), (1.25, 2.32, .135, -.65))]; crystal(B, P(a, 1.63, 1.60), .42, .10, seed=i, glow=.9); crystal(B, P(a, .64, 3.10), .40, .085, seed=i + 9, glow=.9)
        a2 = i * 1.571; o = np.array([np.sin(a2), 0, np.cos(a2)]); B.blade([o * 1.10 + [0, .60, 0], o * 1.20 + [0, .74, 0], o * 1.16 + [0, .92, 0]], lambda t: .20 * np.sin(np.pi * (.15 + .6 * t)), lambda t: .20 * np.sin(np.pi * (.15 + .6 * t)), .05, GD, None, 'gold', n=9, z=o); crystal(B, P(a2, 1.24, .78), .26, .080, seed=i + 4, glow=.9); U = np.linspace(-1, 1, 7); B._sheet([[o * (1.405 + .16 * t) + np.array([o[2], 0, -o[0]]) * u * .20 + [0, .50 - .42 * t, 0] for u in U] for t in np.linspace(0, 1, 6)], o * 1.0 + [0, .2, 0], TM, 'cloth', paint='cloth')
    [crystal(B, P(a, d, .52 + h * .42), h, r, tilt=(np.cos(a) * l, -np.sin(a) * l), seed=i + 20) for i, (a, d, r, h, l) in enumerate(((.3, .46, .13, .74, .35), (1.4, .40, .10, .52, .3), (2.5, .50, .12, .60, .45), (3.6, .44, .14, .80, .3), (4.7, .48, .11, .56, .42), (5.6, .42, .12, .70, .25)))]; s.add('c0', *T.pieces_(), *X)
    # ---- the shrine fallen
    T = Bench(); B = T.B; X = []; B.turned([(0, 1.66), (.10, 1.66), (.16, 1.58), (.24, 1.56)], DK, 'plain', n=28); B.turned([(.22, 1.40), (.36, 1.38), (.42, 1.30)], ST, 'plain', n=28); B.turned([(.40, 1.14), (.54, 1.12), (.62, 1.02), (.50, .84), (.40, .001)], S2, 'plain', n=28); B.ring((0, .405, 0), 1.315, .032, GD, 'gold', n=48, m=6)
    [X.append(block((.17, .085, .19), P(a, 1.52, .28), a, c=S2 if i % 3 else ST, seed=i + 1, keep=40)) for i, a in enumerate(np.arange(20) / 20 * 6.283) if i % 7]
    for i in range(4): a = .785 + i * 1.571; X.append(block((.29, .22, .29), P(a, 1.26, .52), a, c=DK, seed=i + 40, keep=70)); l = (.55, .9, .4, .7)[i]; B.cord([P(a, 1.24, .72), P(a, 1.40, .72 + l * .5), P(a, 1.46, .72 + l)], .215, S2, 'plain', 8, 7, taper=lambda t: 1.05 - .25 * t, paint='plain'); X.append(stone(i + 60, (.24, .18, .22), P(a + .5, 1.30, .46), a, ST if i % 2 else S2, 80))
    [crystal(B, at, h, r, '#6f8fa8', tl, seed=i, glow=0) for i, (at, h, r, tl) in enumerate((((0, 1.0, 0), 1.25, .36, (.35, .5)), ((.50, .72, .30), .80, .20, (-.5, -.9)), ((-.46, .70, .34), .70, .18, (.8, .6)), ((-.10, .62, .72), .60, .15, (1.2, .1)), ((.90, .44, .80), .40, .11, (1.0, .9)), ((-1.1, .40, .5), .36, .10, (.6, 1.1))))]; s.add('c1', *T.pieces_(), *X)
    T = Bench(); B = T.B; crystal(B, (0, 0, 0), 2.60, .60, seed=13, n=7); crystal(B, (.46, -.42, .16), 1.20, .24, tilt=(.1, -.26), seed=15); crystal(B, (-.44, -.50, .14), 1.05, .22, tilt=(.05, .28), seed=17); crystal(B, (.04, -.46, -.46), 1.10, .22, tilt=(-.28, 0), seed=18); crystal(B, (.08, -.62, .46), .90, .18, tilt=(.30, .04), seed=19); s.add('c2', *T.pieces_())
    T = Bench(); crystal(T.B, (0, 0, 0), .54, .125, seed=23); s.add('c3', *T.pieces_()); return s.unfold()


def moss(c, p, n, ao, i):
    if i in (2, 5, 6): return c
    import paint as PT
    q = PT.fbm(p, 3.2, 5, 3); k = art.sstep(.30, -.02, p[:, 1] - .30 * (q - .5)) * .6; k = np.clip(k, 0, .7)[:, None]; g = c.max(1, keepdims=True) > 1.5 * c.min(1, keepdims=True); return np.where(g, c, c * (1 - k) + lin(hexc(MS)) * (.35 + .9 * ao[:, None]) * k)


CELLS = dict(t0=(512, 768), t1=(384, 384), t2=(256, 384), c0=(640, 640), c1=(512, 512), c2=(384, 512), c3=(256, 256))
LOOK_ = 'Hand-painted textures with painted light and shade, crisp clean details, soft even light, same plain grey background.'
SAY = dict(
    t0='Repaint this building as a finished high quality defence tower from a mobile MOBA battlefield, seen from above. Keep exactly the same shape, outline, size and position. A majestic round tower of pale carved grey-blue stone blocks with chiselled worn edges, golden rings and golden crown spikes, four curved stone fangs with golden bands and small glowing blue crystals, glowing blue arched windows, royal blue cloth banners with golden border and golden emblem, golden and white stone wings on both sides, a dark stepped stone base with a little green moss. ' + LOOK_,
    t1='Repaint this ruin as a finished high quality destroyed tower from a mobile MOBA battlefield, seen from above. Keep exactly the same shape, outline, size and position. Broken pale grey-blue stone blocks, cracked stump, a bent golden ring, dull grey-blue broken crystals, dark stone base with moss. ' + LOOK_,
    t2='Repaint this crystal cluster as finished high quality magic crystals from a mobile MOBA game. Keep exactly the same shape, outline, size and position. Glowing translucent sky blue crystal with bright inner light, sharp white edges, painted facets and sparkles. ' + LOOK_,
    c0='Repaint this building as a finished high quality base crystal shrine from a mobile MOBA battlefield, seen from above. Keep exactly the same shape, outline, size and position. A round stepped platform of pale carved grey-blue stone with golden rings and royal blue cloth drapes, a basin full of glowing blue light with small blue crystals growing in it, four huge curved stone horns with golden bands and small glowing blue crystals leaning inward, dark mossy foot. ' + LOOK_,
    c1='Repaint this ruin as a finished high quality destroyed crystal shrine from a mobile MOBA battlefield, seen from above. Keep exactly the same shape, outline, size and position. Broken pale grey-blue stone steps, snapped stone horns, dull shattered grey-blue crystal pieces, golden ring, moss. ' + LOOK_,
    c2='Repaint this crystal cluster as one finished high quality huge magic crystal from a mobile MOBA game. Keep exactly the same shape, outline, size and position. Glowing translucent sky blue crystal with bright inner light, sharp white edges, painted facets and sparkles. ' + LOOK_,
    c3='Repaint this crystal as a finished high quality magic crystal from a mobile MOBA game. Keep exactly the same shape, outline, size and position. Glowing translucent sky blue crystal with bright inner light, sharp white edges, painted facets. ' + LOOK_)
