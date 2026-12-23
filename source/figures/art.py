"""The colours of a figure. It is photographed flat, from the front and the back (guide); a painter (ai/painter.py: an open image model)
paints over those pictures in the hand the game is drawn in; what comes back is laid on the figure's own sheet (project), every spot of it
taken from the picture that sees it best."""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
import paint as PT
from view import View, bilinear, lin, srgb, hexc, oklab, colour

BG = np.array([.72, .74, .77])


def pals(D, look):
    c = np.array([lin(hexc(colour(look, s))) for s, _ in D['slots']]); return c[D['sa']], c[D['sb']]


def guide(D, look, v, flat=.0):
    """the figure as view v sees it, its colours laid in and lit softly from above"""
    E = D['G']; tid, zb, bar = v.raster(E['V'], E['F']); m = tid >= 0; f = E['F'][tid[m]]; b = bar[m]; I = lambda A: (A[f] * b[..., None]).sum(1); uv = I(E['UV']); n = I(E['N']); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    sz = D['S'].shape[1]; L, G, sh, B = (bilinear(D['S'][k], uv[:, 0] * sz, uv[:, 1] * sz) for k in range(4)); ca, cb = pals(D, look); p = E['PI'][tid[m]]; G = np.clip((G - .35) / .3, 0, 1)[:, None]; c = ca[p] * (1 - G) + cb[p] * G
    key = v.d * .62 + v.u * .74 - v.r * .30; key /= np.linalg.norm(key); q = np.clip(n @ key, 0, 1); sh = (sh - .5) * 2; lit = (.44 + .66 * q) * (1 + np.clip(sh, -.7, .3) * .7) * (1 - flat) + flat; c = c * ((L * 2) ** 2)[:, None] * (lit[:, None] * [1.0, .985, .96] + (1 - np.minimum(lit, 1))[:, None] * [.02, .04, .10]) + B[:, None] * cb[p] * .5
    out = np.tile(lin(BG), (v.h, v.w, 1)); out[m] = c
    z = np.where(m, zb, -9.0); mx = ndimage.maximum_filter(z, 3); e = (mx - z > .035) & m; out[e] *= .45       # a dark line where one thing passes before another
    return srgb(out), tid, zb


def fit(D, w, h, az, el=0, pad=22, head=None):
    """a view that holds all of the figure (or its head)"""
    V = D['G']['V']; v = View(az, el, w, h, 1.0, [0, 0, 0]); X, Y, _ = v.put(V); x0, x1, y0, y1 = X.min(), X.max(), Y.min(), Y.max(); k = min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)); at = v.r * ((x0 + x1) / 2 - w / 2) + v.u * (h / 2 - (y0 + y1) / 2); return View(az, el, w, h, k, at)


def pair(D, look, w=512, h=768, az=((0, 8), (180, 24)), k=None):       # (the back from higher up: that is how it is mostly seen)
    vs = [fit(D, w, h, a, e) for a, e in az]; s = min(v.ppm for v in vs); im = []
    for v in vs: v.ppm = s; im.append(guide(D, look, v)[0])
    return np.concatenate(im, 1), vs


def save(im, p): os.makedirs(os.path.dirname(p) or '.', exist_ok=True); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(p)


def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def spots(D):
    """every spot of the figure's sheet: where on it, which triangle, its place and the way it faces"""
    if 'spots' not in D:
        sz = D['S'].shape[1]; tid = np.full((sz, sz), -1, np.int32); bar = np.zeros((sz, sz, 3)); PT.raster(D['UV'].astype(np.float64), D['F'].astype(np.int64), sz, tid, bar); yy, xx = np.nonzero(tid >= 0); t = tid[yy, xx]; b = bar[yy, xx]; f = D['F'][t]
        from scipy.spatial import cKDTree       # (which way a spot faces is taken from all that is about it: a sliver of a triangle knows no better)
        d, j = cKDTree(D['V']).query(D['V'], 14, workers=-1); w = ((D['vp'][j] == D['vp'][:, None]) & (d < .022))[..., None]; Ns = (D['N'][j] * w).sum(1); Ns = np.where((Ns * D['N']).sum(1)[:, None] < 0, D['N'], Ns)
        I = lambda A: (A[f] * b[..., None]).sum(1); P, N = I(D['V']), I(Ns); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; D['spots'] = yy, xx, t, P, N
    return D['spots']


def undercoat(D, look):
    """the colour each spot has before anyone has painted it, softly shaded"""
    yy, xx, t, P, N = spots(D); L, G, sh, B = (D['S'][k][yy, xx] for k in range(4)); ca, cb = pals(D, look); p = D['PI'][t]; fl = np.array([q in ('face', 'skin', 'hair') for q in D['paints']])[p]; L = np.where(fl, .5, L); G = np.where(fl, 0, np.clip((G - .35) / .3, 0, 1)); c = ca[p] * (1 - G[:, None]) + cb[p] * G[:, None]
    q = np.clip(N @ [0, .8, .6], -.3, 1); c = c * ((L * 2) ** 2 * (.62 + .42 * q) * (1 + np.clip((sh - .5) * 2, -.7, .3) * .7))[:, None]; slot = np.where(G > .5, D['sb'][p], D['sa'][p]); return c, slot, G, B


def true_to(D, look, pic, v, m, s=9, lo=.050, hi=.088):
    """where the painter has kept a part's colour (1) and where it has made something else of it (0): not spot by spot, for ornament is welcome, but
    by the tone of each neighbourhood, against what that colour has mostly become"""
    from view import oklab as lab
    g, tid, _ = guide(D, look, v); a, b = lab(lin(pic))[..., 1:], lab(lin(g))[..., 1:]; w = ndimage.gaussian_filter(m.astype(float), s) + 1e-6; bl = lambda x: ndimage.gaussian_filter(np.where(m, x, 0), s) / w; d = np.stack([bl(a[..., i] - b[..., i]) for i in (0, 1)], -1); g0 = tid >= 0; p = np.where(m & g0, D['sa'][D['G']['PI'][np.maximum(tid, 0)]], -1); out = np.ones(m.shape)
    for q in np.unique(p[p >= 0]): u = p == q; c = np.median(d[u], 0); out[u] = 1 - sstep(lo, hi, np.linalg.norm(d[u] - c, axis=1))
    return np.where(m, out, 0)


def project(D, look, pics, say=None):
    """pics: [(picture as shown, its view, how much it counts)]: the paint laid on the sheet; the rest filled out from what lies next to it"""
    from scipy.spatial import cKDTree
    yy, xx, t, P, N = spots(D); base, slot, G, B = undercoat(D, look); hd = np.array([q == 'face' for q in D['paints']])[D['PI'][t]]; acc = np.zeros((len(t), 3)); ws = np.zeros(len(t))
    for pic, v, k in pics:
        gt, zb, _ = v.raster(D['V'], D['F']); m = gt >= 0; k = k * true_to(D, look, pic, v, m); z = np.where(m, zb, -9.0); inn = ndimage.binary_erosion(m, iterations=4); ix = ndimage.distance_transform_edt(~inn, return_distances=False, return_indices=True); I = lin(pic)[ix[0], ix[1]]
        far = sstep(.09, .02, ndimage.maximum_filter(z, 9) - z); X, Y, Z = v.put(P); xi, yi = np.clip(X.astype(int), 0, v.w - 1), np.clip(Y.astype(int), 0, v.h - 1); see = Z >= z[yi, xi] - .012 - .02 * (1 - np.clip(N @ v.d, 0, 1)); fc = np.clip(N @ v.d, 0, 1)
        w = see * np.where(hd, sstep(.24, .56, fc), sstep(.22, .70, fc)) ** 1.5 * (.04 + .96 * far[yi, xi]) * k[yi, xi]; inside = (X > 1) & (X < v.w - 2) & (Y > 1) & (Y < v.h - 2); w = w * inside; acc += w[:, None] * bilinear(I, X, Y); ws += w
    best = np.zeros(len(t)); [np.maximum(best, np.clip(N @ v.d, 0, 1) * (ws > .1), out=best) for _, v, _ in pics]; got = ws > .06; col = np.where(got[:, None], acc / np.maximum(ws, 1e-6)[:, None], 0)
    # what no picture saw well: its own undercoat, moved to where the paint next to it (of the same colour) went
    lb = np.log(base + .004); lc = np.log(col + .004); out = np.where(got[:, None], col, 0.0)
    for s in np.unique(slot):
        a = (slot == s) & got; u = (slot == s) & (ws < .5); 
        if not u.any(): continue
        if a.sum() < 20: out[u & ~got] = base[u & ~got]; continue
        ia = np.nonzero(a & (ws > .3) & (best > .62))[0]; ia = ia if len(ia) > 60 else np.nonzero(a & (ws > .15))[0]; ia = ia if len(ia) > 20 else np.nonzero(a)[0]
        if len(ia) > 60000: ia = np.random.default_rng(1).choice(ia, 60000, replace=False)
        iu = np.nonzero(u)[0]; d, j = cKDTree(np.concatenate([P[ia], N[ia] * .10], 1)).query(np.concatenate([P[iu], N[iu] * .10], 1), 24, workers=-1); q = 1 / (d + .012) ** 1.5; q /= q.sum(1, keepdims=True); mv = ((lc[ia] - lb[ia])[j] * q[..., None]).sum(1); sk = np.array([q_ in ('face', 'skin') for q_ in D['paints']])[D['PI'][t[iu]]][:, None]; mv = np.where(sk, .25 * mv + .75 * np.median((lc[ia] - lb[ia])[best[ia] > .8] if (best[ia] > .8).sum() > 50 else lc[ia] - lb[ia], 0), mv); fill = np.exp(lb[iu] + np.clip(mv, -1.6, 1.6)) - .004
        k = sstep(.02, .45, ws[iu])[:, None]; out[iu] = np.where(got[iu][:, None], out[iu], 0) * k + fill * (1 - k)
    out = np.clip(out, 0, 1.5); sz = D['S'].shape[1]; T = np.zeros((sz, sz, 3)); mk = np.zeros((sz, sz), bool); T[yy, xx] = out; mk[yy, xx] = True; ix = ndimage.distance_transform_edt(~mk, return_distances=False, return_indices=True); T = T[ix[0], ix[1]]
    # what colour each of its colours came out as, for painting it over in another's
    pal = {}
    for s in np.unique(slot): a = (slot == s) & (np.abs(G - .5) > .4); a = a if a.sum() > 30 else slot == s; pal[int(s)] = np.median(out[a], 0)
    D['slot'] = slot; D['ws'] = ws
    if say: print('  painted from life: %d%%' % (100 * got.mean()))
    D['T'], D['pal'] = T, pal; return T


def look3(D, T, v, bg=BG):
    """the painted figure as a view sees it, as a check"""
    tid, zb, bar = v.raster(D['V'], D['F']); m = tid >= 0; f = D['F'][tid[m]]; uv = (D['UV'][f] * bar[m][..., None]).sum(1); sz = T.shape[0]; out = np.tile(lin(bg), (v.h, v.w, 1)); out[m] = bilinear(T, uv[:, 0] * sz, uv[:, 1] * sz); return srgb(out)


def say(who, side):
    """what the painter is told: the front with the face, the back with only what can be seen from there"""
    if side == 'f': return f'Repaint this character as a finished high quality hero from a mobile MOBA game. Keep exactly the same pose, proportions, outline, position and outfit. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'
    return f'Repaint this character, seen from behind and a little from above, as a finished high quality hero from a mobile MOBA game. Keep exactly the same pose, proportions, outline, position, seams and edges, and the colour every part has now. Add no new parts and no openings. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'
