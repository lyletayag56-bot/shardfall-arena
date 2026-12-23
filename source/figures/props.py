"""Things of the world that stand still: boulders, ruins, pedestals. Shaped here, laid flat into one sheet, photographed from where the
player's eye is (the battlefield is always seen from the south, 53 degrees up), painted over (art.py) and packed into one file.
A prop is a list of pieces: (corners, triangles, the way each corner faces, its undercoat colour)."""
import io, json, struct, zlib
import numpy as np
from PIL import Image
import art
from view import View, lin, srgb, hexc
EYE = 53.13
norm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def ico(n):
    t = (1 + 5 ** .5) / 2; V = norm(np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float))
    F = np.array([[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]])
    for _ in range(n):
        E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); u, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.reshape(3, -1) + len(V); V = np.concatenate([V, norm(V[u].mean(1))]); a, b, c = inv; F = np.concatenate([np.stack([F[:, 0], a, c], 1), np.stack([F[:, 1], b, a], 1), np.stack([F[:, 2], c, b], 1), np.stack([a, b, c], 1)])
    return V, F


def facing(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; return norm(N)


def slim(V, F, N, keep):
    import meshoptimizer as mo
    out = np.zeros(len(F) * 3, np.uint32); n = mo.simplify(out, F.ravel().astype(np.uint32), V.astype(np.float32), target_index_count=int(keep) * 3, target_error=.2); f = out[:n].astype(int).reshape(-1, 3); u, inv = np.unique(f, return_inverse=True); return V[u], inv.reshape(-1, 3), N[u]


def boulder(seed, size, at=(0, 0, 0), yaw=0, planes=13, soft=.055, keep=260, flat=.0, sub=4, rough=.03):
    """a stone cut by broad flat planes that meet at worn edges"""
    rg = np.random.default_rng(seed); D, F = ico(sub); i = np.arange(planes) + .5; ph = np.arccos(1 - 2 * i / planes); th = np.pi * (1 + 5 ** .5) * i + rg.uniform(0, 6.28); P = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], 1); P = norm(np.concatenate([P + rg.normal(size=P.shape) * .22, [[.12, 1, .10], [0, -1, 0]]])); d = np.concatenate([rg.uniform(.74, .97, planes), [.76 - flat, .8]])
    c = D @ P.T; t = np.where(c > .08, d / np.maximum(c, .08), 9.0); t = np.concatenate([t, np.full((len(D), 1), 1.12)], 1); r = -soft * np.log(np.exp(-t / soft).sum(1)); V = D * r[:, None]
    import paint as PT
    V = V * (1 + rough * (PT.fbm(D * 1.0, 3.1, seed, 3) - .5)[:, None] * 2); V = V * np.asarray(size, float); a = yaw; R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); V = V @ R.T; N = facing(V, F); V, F, N = slim(V, F, N, keep); return V + np.asarray(at, float), F, N


def blockstone(size, at=(0, 0, 0), yaw=0, tilt=(0, 0), bevel=.07, seed=1, keep=200, rough=.02):
    """a dressed block, its edges worn round"""
    rg = np.random.default_rng(seed); D, F = ico(4); P = np.concatenate([np.eye(3), -np.eye(3)]); s = np.asarray(size, float) / max(size); d = np.concatenate([s, s]); c = D @ P.T; t = np.where(c > .02, d / np.maximum(c, .02), 99.0); r = t.min(1); k = bevel; r2 = -k * np.log(np.exp(-np.minimum(t, 30) / k).sum(1)); V = D * np.minimum(r, r2 + k * .4)[:, None]
    import paint as PT
    V = V * (1 + rough * (PT.fbm(D, 4.0, seed, 3) - .5)[:, None] * 2) * max(size); a, b = tilt; Rx = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); Rz = np.array([[np.cos(b), -np.sin(b), 0], [np.sin(b), np.cos(b), 0], [0, 0, 1]]); Ry = np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0], [-np.sin(yaw), 0, np.cos(yaw)]]); V = V @ (Ry @ Rz @ Rx).T; N = facing(V, F); V, F, N = slim(V, F, N, keep); return V + np.asarray(at, float), F, N


def turned(prof, n=20, at=(0, 0, 0), arc=None, squash=1.0):
    """what comes off a wheel: prof [(radius, height)] from the foot up"""
    p = np.array(prof, float); A = np.linspace(0, 2 * np.pi, n, endpoint=False) if arc is None else np.linspace(arc[0], arc[1], n); V = np.stack([np.outer(p[:, 0], np.sin(A)), np.repeat(p[:, 1:2], n, 1), np.outer(p[:, 0], np.cos(A)) * squash], -1).reshape(-1, 3); F = []
    m = n if arc is None else n - 1
    for i in range(len(p) - 1):
        for j in range(m): k = (j + 1) % n; a, b, c, d = i * n + j, i * n + k, (i + 1) * n + j, (i + 1) * n + k; F += [[a, b, d], [a, d, c]]
    F = np.array(F); return crease(V + np.asarray(at, float), F)


def crease(V, F, deg=38):
    """corners split where the surface breaks, smooth where it does not"""
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ar = np.linalg.norm(n, axis=1); ok = ar > 1e-12; F, n, ar = F[ok], n[ok], ar[ok]; u = n / ar[:, None]; q = np.round(V * 1e4).astype(np.int64); _, pid = np.unique(q, axis=0, return_inverse=True); pid = pid.ravel(); inc = {}
    for t in range(len(F)):
        for c in range(3): inc.setdefault(pid[F[t, c]], []).append(t)
    cs = np.cos(np.radians(deg)); O, NO, G, key = [], [], np.zeros_like(F), {}
    for t in range(len(F)):
        for c in range(3):
            L = inc[pid[F[t, c]]]; s = sum((n[x] for x in L if u[x] @ u[t] > cs), np.zeros(3)); s = s / max(np.linalg.norm(s), 1e-12); k = (pid[F[t, c]],) + tuple(np.round(s * 40).astype(int))
            if k not in key: key[k] = len(O); O.append(V[F[t, c]]); NO.append(s)
            G[t, c] = key[k]
    return np.array(O), G, np.array(NO)


class Sheet:
    """many props on one sheet of paint"""
    def __init__(self, size=1024): self.size = size; self.items = []       # name, pieces

    def add(self, name, *pieces): self.items.append((name, pieces)); return self

    def unfold(self):
        import xatlas
        import paint as PT
        at = xatlas.Atlas(); V, F, N, C, I, K = [], [], [], [], [], []; n = 0       # (K: what is said of a piece besides its colour: keep.py)
        for i, (_, ps) in enumerate(self.items):
            for (v, f, nn, c, *kk) in ps: K.append(np.tile(np.asarray(kk[0] if kk else (0, 0, 0), float), (len(v), 1))); V.append(v); F.append(f + n); N.append(nn); C.append(np.tile(lin(hexc(c)) if isinstance(c, str) else c, (len(v), 1)) if isinstance(c, str) or np.ndim(c) == 1 else c); I.append(np.full(len(f), i)); n += len(v)
        V, F, N, C, I, K = map(np.concatenate, (V, F, N, C, I, K)); co = xatlas.ChartOptions(); co.max_iterations = 2; po = xatlas.PackOptions(); po.resolution = self.size; po.padding = 4; po.bilinear = True
        for i in range(len(self.items)): f = F[I == i]; u, inv = np.unique(f, return_inverse=True); at.add_mesh(V[u].astype(np.float32), inv.reshape(-1, 3).astype(np.uint32), N[u].astype(np.float32))
        at.generate(co, po); print('  sheet %d%% full, %d x %d' % (at.utilization * 100, at.width, at.height)); O = [[], [], [], [], [], [], []]; k = 0
        for i in range(len(self.items)): f = F[I == i]; u = np.unique(f); vm, f2, uv = at[i]; O[0].append(V[u][vm]); O[1].append(N[u][vm]); O[2].append(C[u][vm]); O[3].append(uv); O[4].append(f2.astype(int) + k); O[5].append(np.full(len(f2), i)); O[6].append(K[u][vm]); k += len(vm)
        V, N, C, UV, F, I, self.K = map(np.concatenate, O); self.V, self.N, self.C, self.UV, self.F, self.I = V, N, C, UV, F, I; self.of = [np.unique(F[I == i]) for i in range(len(self.items))]; return self

    def ao(self, rays=80, far=1.2, ground=True):
        from embreex import rtcore_scene as rs, mesh_construction as mc
        A = np.ones(len(self.V))
        for i, vi in enumerate(self.of):
            f = self.F[self.I == i]; V = self.V; sc = rs.EmbreeScene(); mc.TriangleMesh(sc, V[f].astype(np.float32)); N = self.N[vi]; O = (V[vi] + N * .01).astype(np.float32); hit = np.zeros(len(vi)); tot = 0; rg = np.random.default_rng(3)
            for _ in range(rays): d = norm(rg.normal(size=(len(vi), 3))); d = norm(d + N * 1.02); t = sc.run(O, d.astype(np.float32), query='DISTANCE'); g = np.where(d[:, 1] < -.02, (V[vi][:, 1] - 0) / np.maximum(-d[:, 1], .02), 99.0) if ground else 99.0; t = np.minimum(t, np.maximum(g, 0)); hit += np.clip(1 - t / far, 0, 1); tot += 1
            A[vi] = 1 - hit / tot
        return A

    def layout(self, cols, cell, ppm=None, el=EYE, only=None):
        """where each prop stands in its picture: one view for each, cell pixels square, side by side in rows"""
        vs = []; L = [i for i in range(len(self.items)) if only is None or i in only]; k = []
        for i in L: v = View(0, el, cell, cell, 1.0, [0, 0, 0]); X, Y, _ = v.put(self.V[self.of[i]]); k.append(min((cell - 44) / (X.max() - X.min()), (cell - 44) / (Y.max() - Y.min()))); vs.append((X.min(), X.max(), Y.min(), Y.max()))
        s = ppm or min(k); out = []
        for i, (a, b, c, d) in zip(L, vs): v0 = View(0, el, cell, cell, 1.0, [0, 0, 0]); at = v0.r * ((a + b) / 2 - cell / 2) + v0.u * (cell / 2 - (c + d) / 2); out.append((i, View(0, el, cell, cell, s, at)))
        self.cols, self.cell = cols, cell; return out

    def single(self, cells, el=EYE, pad=14):
        """one picture to a prop, each of its own size: name -> (view, prop)"""
        out = {}
        for i, (name, _) in enumerate(self.items):
            w, h = cells[name]; v = View(0, el, w, h, 1.0, [0, 0, 0]); X, Y, _ = v.put(self.V[self.of[i]]); k = min((w - 2 * pad) / (X.max() - X.min()), (h - 2 * pad) / (Y.max() - Y.min())); at = v.r * ((X.min() + X.max()) / 2 - w / 2) + v.u * (h / 2 - (Y.min() + Y.max()) / 2); out[name] = (View(0, el, w, h, k, at), i)
        return out

    def photo(self, v, i, bg=art.BG, extra=None):
        """one prop as one view sees it, in its undercoat"""
        ao = getattr(self, '_ao', None); ao = self._ao = self.ao() if ao is None else ao; L = norm(np.array([-.42, .80, .42])); f = self.F[self.I == i]; tid, zb, bar = v.raster(self.V, f); m = tid >= 0; g = f[tid[m]]; b = bar[m][..., None]; c, n, p, a = ((X[g] * b).sum(1) for X in (self.C, self.N, self.V, ao[:, None])); gl = (self.K[g] * b).sum(1)[:, 1:2]; n = norm(n); l = np.clip(n @ L, -.2, 1); c0 = c; c = c * (.34 + .86 * np.maximum(l, 0) + .10 * l)[:, None] * (.25 + .85 * a ** 1.4); c = extra(c, p, n, a[:, 0], i) if extra else c; c = c * (1 - .6 * gl) + c0 * (.55 + .6 * np.maximum(l, 0))[:, None] * .6 * gl; o = np.tile(lin(bg), (v.h, v.w, 1)); o[m] = c
        from scipy import ndimage; z = np.where(m, zb, -9.0); e = (ndimage.maximum_filter(z, 3) - z > .05) & m; o[e] *= .5; return srgb(o)

    def guide(self, views, bg=art.BG, extra=None):
        rows = -(-len(views) // self.cols); W = np.tile(bg, (rows * self.cell, self.cols * self.cell, 1)); ao = self.ao(); L = norm(np.array([-.42, .80, .42]))
        for j, (i, v) in enumerate(views):
            f = self.F[self.I == i]; tid, zb, bar = v.raster(self.V, f); m = tid >= 0; g = f[tid[m]]; b = bar[m][..., None]; c, n, p, a = ((X[g] * b).sum(1) for X in (self.C, self.N, self.V, ao[:, None])); n = norm(n); l = np.clip(n @ L, -.2, 1)
            c = c * (.34 + .86 * np.maximum(l, 0) + .10 * l)[:, None] * (.25 + .85 * a ** 1.4); c = extra(c, p, n, a[:, 0], i) if extra else c; o = lin(W[(j // self.cols) * self.cell:(j // self.cols + 1) * self.cell, (j % self.cols) * self.cell:(j % self.cols + 1) * self.cell]); o[m] = c; W[(j // self.cols) * self.cell:(j // self.cols + 1) * self.cell, (j % self.cols) * self.cell:(j % self.cols + 1) * self.cell] = srgb(o)
        return W

    def project(self, views, pic, more=(), dark=.55):
        """the painted picture laid on the sheet. What it does not show (the far sides) is filled from what it does, darker"""
        import paint as PT
        from scipy import ndimage; from scipy.spatial import cKDTree
        from view import bilinear
        sz = self.size; tid = np.full((sz, sz), -1, np.int32); bar = np.zeros((sz, sz, 3)); PT.raster(self.UV.astype(np.float64), self.F.astype(np.int64), sz, tid, bar); yy, xx = np.nonzero(tid >= 0); t = tid[yy, xx]; b = bar[yy, xx][..., None]; f = self.F[t]; P = (self.V[f] * b).sum(1); N = norm((self.N[f] * b).sum(1)); I = self.I[t]; acc = np.zeros((len(t), 3)); ws = np.zeros(len(t)); ao = self.ao(); A = (ao[f][..., None] * b).sum(1)[:, 0]
        for vl, pc, k in [(views, pic, 1.0)] + list(more):
            for j, (i, v) in enumerate(vl):
                if isinstance(pc, dict): Q = lin(pc[i])       # (a picture for each)
                else: r, c = j // self.cols * self.cell, j % self.cols * self.cell; Q = lin(pc[r:r + self.cell, c:c + self.cell])
                s = np.nonzero(I == i)[0]; ff = self.F[self.I == i]; gt, zb, _ = v.raster(self.V, ff); m = gt >= 0; z = np.where(m, zb, -99.0); inn = ndimage.binary_erosion(m, iterations=2); ix = ndimage.distance_transform_edt(~inn, return_distances=False, return_indices=True); Q = Q[ix[0], ix[1]]
                X, Y, Z = v.put(P[s]); xi, yi = np.clip(X.astype(int), 0, v.w - 1), np.clip(Y.astype(int), 0, v.h - 1); fc = np.clip(N[s] @ v.d, 0, 1); see = Z >= z[yi, xi] - .02 - .05 * (1 - fc); w = see * art.sstep(.06, .5, fc) ** 1.4 * k; acc[s] += w[:, None] * bilinear(Q, X, Y); ws[s] += w
        got = ws > .05; col = np.where(got[:, None], acc / np.maximum(ws, 1e-6)[:, None], 0); out = col.copy()
        for i in range(len(self.items)):
            a = np.nonzero((I == i) & (ws > .2))[0]; u = np.nonzero((I == i) & (ws < .4))[0]
            if not len(a) or not len(u): continue
            d, j = cKDTree(np.concatenate([P[a], N[a] * .3], 1)).query(np.concatenate([P[u], N[u] * .3], 1), 40, workers=-1); q = 1 / (d + .03) ** 1.2; q /= q.sum(1, keepdims=True); fill = (col[a][j] * q[..., None]).sum(1) * (dark + (1 - dark) * np.clip(N[u][:, 1:2], 0, 1)); k = art.sstep(.03, .35, ws[u])[:, None]; out[u] = np.where(got[u][:, None], out[u], 0) * k + fill * (1 - k)
        T = np.zeros((sz, sz, 3)); mk = np.zeros((sz, sz), bool); T[yy, xx] = out; mk[yy, xx] = True; ix = ndimage.distance_transform_edt(~mk, return_distances=False, return_indices=True); self.T = T[ix[0], ix[1]]; KT = np.zeros((sz, sz, 3)); KT[yy, xx] = (self.K[f] * b).sum(1); self.KT = KT[ix[0], ix[1]]; print('  painted from life: %d%%' % (100 * got.mean())); return self.T

    def turned_to(self, a, b, which=2, band=.55):
        """the sheet with one of its colours turned into another (a, b: both as #hex) where a piece says it is the side's (K[which]), or its paint plainly is of that colour"""
        from view import oklab
        A, B = oklab(lin(hexc(a))[None])[0], oklab(lin(hexc(b))[None])[0]; L = oklab(np.clip(self.T, 0, 1)); hu = lambda q: np.arctan2(q[..., 2], q[..., 1]); d = np.abs((hu(L) - hu(A) + np.pi) % (2 * np.pi) - np.pi); ch = np.hypot(L[..., 1], L[..., 2]); k = art.sstep(band * 1.35, band * .8, d) * art.sstep(.048, .085, ch); k = np.maximum(k * .98, self.KT[..., which] * art.sstep(.012, .04, ch) * (d < 1.4)); r = hu(B) - hu(A); c, s = np.cos(r), np.sin(r); g = np.hypot(B[1], B[2]) / np.hypot(A[1], A[2]); M = np.stack([L[..., 0], (L[..., 1] * c - L[..., 2] * s) * g, (L[..., 1] * s + L[..., 2] * c) * g], -1); hi = art.sstep(.62, .95, L[..., 0]); M[..., 1:] *= (1 + .75 * hi * art.sstep(1.0, .9, L[..., 0]))[..., None]; M[..., 0] = np.clip(M[..., 0] + (B[0] - A[0]) * .75 * np.clip(1.6 - L[..., 0] * 1.3, 0, 1) - .13 * hi * art.sstep(.99, .90, L[..., 0]), 0, 1)       # (what is pale blue is not pink on the other side, but bright red)
        q = M; l_ = (q[..., 0] + .3963377774 * q[..., 1] + .2158037573 * q[..., 2]) ** 3; m_ = (q[..., 0] - .1055613458 * q[..., 1] - .0638541728 * q[..., 2]) ** 3; s_ = (q[..., 0] - .0894841775 * q[..., 1] - 1.2914855480 * q[..., 2]) ** 3; R = np.stack([4.0767416621 * l_ - 3.3077115913 * m_ + .2309699292 * s_, -1.2684380046 * l_ + 2.6097574011 * m_ - .3413193965 * s_, -.0041960863 * l_ - .7034186147 * m_ + 1.7076147010 * s_], -1); return self.T * (1 - k[..., None]) + np.clip(R, 0, 1.2) * k[..., None]

    def picture(self, quality=80):
        """the sheet as a file (webp); where it is alight is what its fourth number falls short of a full one"""
        rgb = (srgb(self.T) * 255 + .5).astype(np.uint8); lit = getattr(self, 'KT', np.zeros(rgb.shape))[..., 1]; rgb = np.dstack([rgb, np.round(255 - 170 * np.clip(lit, 0, 1)).astype(np.uint8)]) if lit.max() > 0 else rgb; bio = io.BytesIO(); Image.fromarray(rgb).save(bio, 'WEBP', quality=quality, method=6, exact=True); return bio.getvalue()

    def write(self, path, quality=80, **more):
        """'SPRP', the length of the head, the head, each prop's corners and triangles, the sheet (webp)"""
        head = dict(tex=self.size, items=[], **more); blob = b''
        for i, (name, _) in enumerate(self.items):
            f = self.F[self.I == i]; u, inv = np.unique(f, return_inverse=True); V, N, UV = self.V[u], self.N[u], self.UV[u]; lo, hi = V.min(0), V.max(0); q = np.round((V - lo) / np.maximum(hi - lo, 1e-6) * 65535).astype(np.uint16); n8 = np.round(N * 127).astype(np.int8); uv = np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16); assert len(u) < 65535
            head['items'].append(dict(name=name, n=len(u), f=len(f), lo=[round(float(x), 4) for x in lo], hi=[round(float(x), 4) for x in hi])); blob += q.T.tobytes() + uv.T.tobytes() + inv.reshape(-1).astype(np.uint16).tobytes() + n8.T.tobytes() + (b'\0' if (len(u) * 3) % 2 else b'')
        z = zlib.compress(blob, 9)[2:-4]; pic = self.picture(quality); head['geo'] = len(z); head['raw'] = len(blob); h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(b'SPRP' + struct.pack('<I', len(h)) + h + z + pic); print(f'{path}: {len(self.items)} props, {len(self.F)} triangles, {len(z) // 1024}K + {len(pic) // 1024}K')
