"""The stones of the walls: boulders in groups, broken ruins among them. In metres, feet on the ground."""
from props import *
RK, RK2, MS, RU, GD = '#8a9088', '#7a8278', '#5d7a4a', '#a9b4b4', '#c9a24e'


def group(*bs):
    """bs: (seed, size (x, y, z half), where (x, y, z), turn, colour, triangles)"""
    out = []
    for sd, size, at, yaw, c, keep in bs: V, F, N = boulder(sd, size, at, yaw, keep=keep); out.append((V, F, N, c))
    return out


def make():
    s = Sheet(1024)
    s.add('r0', *group((3, (.98, .92, .74), (0, .44, 0), .2, RK, 340), (8, (.52, .46, .46), (-.92, .20, .30), 1.1, RK2, 200), (12, (.36, .30, .34), (.86, .12, .44), 2.0, RK, 150), (15, (.20, .16, .2), (.30, .06, .80), .4, RK2, 80)))
    s.add('r1', *group((21, (.74, 1.12, .66), (-.22, .50, -.06), .7, RK, 340), (23, (.58, .66, .54), (.62, .28, .14), 2.2, RK2, 230), (27, (.30, .24, .28), (-.74, .10, .50), .2, RK, 120)))
    s.add('r2', *group((31, (1.16, .56, .70), (.06, .22, 0), .15, RK, 340), (35, (.44, .42, .42), (-.96, .18, .24), .9, RK2, 180), (38, (.26, .20, .24), (.72, .08, .58), .1, RK, 100)))
    s.add('r3', *group((43, (.60, .52, .56), (0, .22, 0), .4, RK, 260), (47, (.30, .26, .28), (.54, .10, .28), 1.2, RK2, 130), (49, (.18, .14, .18), (-.44, .05, .40), .3, RK, 80)))
    # ruins: a carved pillar's stump and its fallen drum; the end of an old wall, a gilded band along it
    ru = []
    for sz, at, yaw, tl, c, sd in (((.52, .17, .52), (0, .12, 0), .12, (0, 0), RU, 5), ((.44, .10, .44), (0, .36, 0), .12, (0, 0), RU, 6)): V, F, N = blockstone(sz, at, yaw, tl, .06, sd, 160); ru.append((V, F, N, c))
    V, F, N = turned([(.34, .42), (.38, .47), (.35, .52), (.31, .56), (.30, 1.02), (.33, 1.05), (.335, 1.12), (.30, 1.16), (.02, 1.13)], 18); ru.append((V, F, N, RU)); V, F, N = turned([(.335, .60), (.345, .62), (.345, .68), (.335, .70)], 18); ru.append((V, F, N, GD))
    V, F, N = boulder(61, (.46, .34, .40), (.66, .12, .30), .8, keep=160); ru.append((V, F, N, RK)); V, F, N = boulder(63, (.30, .24, .30), (-.58, .08, .36), .3, keep=110); ru.append((V, F, N, RK2)); s.add('u0', *ru)
    wl = []
    for sz, at, yaw, tl, c, sd in (((.86, .26, .30), (0, .22, 0), .06, (0, .0), RU, 11), ((.56, .22, .27), (-.24, .66, -.02), .02, (0, .03), RU, 12), ((.34, .20, .26), (.44, .62, .02), .10, (0, -.20), RU, 13), ((.70, .045, .32), (-.10, .47, 0), .05, (0, .01), GD, 14)): V, F, N = blockstone(sz, at, yaw, tl, .05, sd, 150); wl.append((V, F, N, c))
    V, F, N = boulder(71, (.42, .36, .36), (.88, .12, .26), .8, keep=150); wl.append((V, F, N, RK)); V, F, N = boulder(73, (.34, .24, .30), (-.90, .08, .30), 1.9, keep=120); wl.append((V, F, N, RK2)); s.add('u1', *wl); return s.unfold()


def moss(c, p, n, ao, i):       # green creeps up from the foot, and lies where it is flat and shaded
    import paint as PT
    q = PT.fbm(p, 3.2, 5, 3); k = art.sstep(.34, -.02, p[:, 1] - .30 * (q - .5)) * .75 + art.sstep(.80, .98, n[:, 1]) * art.sstep(.52, .64, q) * .7; k = np.clip(k, 0, .85)[:, None]; return c * (1 - k) + lin(hexc(MS)) * (.35 + .9 * ao[:, None]) * k
PROMPT = 'Repaint these six game props on their grid as finished assets for a mobile MOBA battlefield, seen from high above. Keep every stone exactly in its place with the same outline and size. Big smooth chiselled boulders with broad planes: light warm grey tops, cool dark green-grey sides, pale worn edges, soft visible brush strokes, a few painted cracks, dark green moss creeping up from the foot. The last two are old carved pale stone ruins with a tarnished gold band. Hand-painted textures, soft light from the upper left, same plain grey background.'
