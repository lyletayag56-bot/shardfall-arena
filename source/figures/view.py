"""Seeing a figure flat from one side, and laying back on it what was painted over that picture.
A view is a camera a long way off (nothing gets smaller with distance): so many pixels to the metre, turned `az` degrees about the
upright (0 the front, 90 from its left side, 180 the back) and looking down by `el`."""
import numpy as np
from numba import njit, prange
from scipy import ndimage


@njit(cache=True)
def _z(X, Y, Z, F, W, H, tid, zb, bar):
    for t in range(len(F)):
        i, j, k = F[t, 0], F[t, 1], F[t, 2]; ax, ay, bx, by, cx, cy = X[i], Y[i], X[j], Y[j], X[k], Y[k]
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-12: continue
        x0 = max(int(np.floor(min(ax, bx, cx) - .5)), 0); x1 = min(int(np.ceil(max(ax, bx, cx) + .5)), W - 1); y0 = max(int(np.floor(min(ay, by, cy) - .5)), 0); y1 = min(int(np.ceil(max(ay, by, cy) + .5)), H - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5; w0 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d; w1 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d; w2 = 1 - w0 - w1
                if w0 < 0 or w1 < 0 or w2 < 0: continue
                z = w0 * Z[i] + w1 * Z[j] + w2 * Z[k]
                if z > zb[y, x]: zb[y, x] = z; tid[y, x] = t; bar[y, x, 0] = w0; bar[y, x, 1] = w1; bar[y, x, 2] = w2


class View:
    def __init__(self, az, el, w, h, ppm, at):
        a, e = np.radians(az), np.radians(el); self.w, self.h, self.ppm, self.at = w, h, ppm, np.asarray(at, float)
        self.d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); self.r = np.array([np.cos(a), 0, -np.sin(a)]); self.u = np.cross(self.d, self.r)

    def put(self, P): q = P - self.at; return self.w / 2 + (q @ self.r) * self.ppm, self.h / 2 - (q @ self.u) * self.ppm, q @ self.d

    def raster(self, V, F):
        X, Y, Z = self.put(V); tid = np.full((self.h, self.w), -1, np.int32); zb = np.full((self.h, self.w), -1e9); bar = np.zeros((self.h, self.w, 3)); _z(X, Y, Z, F.astype(np.int64), self.w, self.h, tid, zb, bar); return tid, zb, bar


def bilinear(I, x, y):
    h, w = I.shape[:2]; x = np.clip(x - .5, 0, w - 1.001); y = np.clip(y - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); u, v = (x - i), (y - j)
    if I.ndim == 3: u, v = u[:, None], v[:, None]
    return (I[j, i] * (1 - u) + I[j, i + 1] * u) * (1 - v) + (I[j + 1, i] * (1 - u) + I[j + 1, i + 1] * u) * v


def lin(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def srgb(c): c = np.clip(np.asarray(c, float), 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255


def oklab(c):       # linear rgb -> how light, green-red, blue-yellow, as the eye has it
    c = np.maximum(c, 0); l = np.cbrt(c @ [.4122214708, .5363325363, .0514459929]); m = np.cbrt(c @ [.2119034982, .6806995451, .1073969566]); s = np.cbrt(c @ [.0883024619, .2817188376, .6299787005])
    return np.stack([.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s], -1)


# the look's colours, as the game finds them (figCol, 05ab_fig.js)
import re
ELSE = dict(hair='#2a2320', pants='body-0.35', boot='#2b2622', cape='body-0.2', metal='#aab2bb', eye='#6b4526', glow='trim', acc='trim', under='body-0.4', sash='trim', leather='#5a4030', brow='hair', lip='skin-0.22', lining='body-0.45', beard='hair', dark='#26222b', wood='#6b4a30', crystal='glow', leaf='#6fae4e', blade='metal', brass='trim', steel='metal', plate='#2a2833', under1='#4a1f33', skin1='#75688a', hair1='#1b1526', hair1b='#4a3470', horn='#4a3d4a', tiger='glow', blade1='tiger')


def shade(h, f): c = hexc(h) * 255; c = c * (1 + f) if f < 0 else c + (255 - c) * f; return '#%02x%02x%02x' % tuple(int(v) for v in c)


def colour(look, s):
    for _ in range(6):
        m = re.match(r'^(.*?)([+-]\d*\.?\d+)?$', s); b, k = m[1], float(m[2]) if m[2] else 0; c = b if b[0] == '#' else look.get(b) if isinstance(look.get(b), str) else None
        if c: return shade(c, k) if k else c
        e = ELSE.get(b)
        if not e: return '#888888'
        s = (e + m[2] if (e[0] == '#' or not re.search('[+-]', e[1:])) else e) if k else e
    return '#888888'
