/* ============================================================
   3D models: the rigs of heroes, minions, monsters
   and structures, and their procedural animation.
   Models face +Z; the right hand is at -X.
   ============================================================ */
const TPL = { hero: {}, unit: {} };
const HP2 = Math.PI / 2;

function mkRig(b) {
  const R = { pb: {}, b, B: {} }, nb = (n, x, y, z, p) => (R.B[n] = bone(n, x, y, z, p));
  R.root = new THREE.Group();
  nb('body', 0, 0, 0, R.root); nb('hips', 0, 0.78, 0, R.B.body); nb('spine', 0, 0.05, 0, R.B.hips); nb('head', 0, 0.51, 0, R.B.spine);
  const sx = 0.235 * b + 0.035;
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    nb('arm' + s, k * sx, 0.46, 0, R.B.spine); nb('fore' + s, 0, -0.27, 0, R.B['arm' + s]); nb('hand' + s, 0, -0.27, 0, R.B['fore' + s]);
    nb('wpn' + s, 0, 0, 0, R.B['hand' + s]).rotation.x = HP2;
    nb('leg' + s, k * 0.115 * b, 0, 0, R.B.hips); nb('shin' + s, 0, -0.36, 0, R.B['leg' + s]);
  }
  nb('cape', 0, 0.47, -0.125 * b - 0.02, R.B.spine);
  R.nb = nb; R.P = n => { let q = R.pb[n]; if (!q) { q = R.pb[n] = new PB(); q.arms = /^wpn/.test(n); } return q; };
  return R;
}
function finishRig(R) {
  for (const k in R.pb) if (!R.pb[k].empty) { const m = R.pb[k].mesh(GX.mat.vc); m.userData.cm = 1; R.B[k].add(m); if (R.H && !R.pb[k].bare) lineOf(m); }       // (bare: without the drawn line about it: thin plates, which it would turn black)
  return R.root;
}
/* What is alight on a hero, gathered by bone and colour (Gs: 'bone|colour' -> its pieces), made into one piece a bone whatever its
   colours are: the colour goes into the corners of the pieces and one material shows them all. (A piece for each colour on each
   bone was a thing to draw for each: on Halvar's three tails of flame alone, eighteen where nine will do.) */
function glowParts(R, Gs) {
  const by = {}, mat = GX.mat.gv || (GX.mat.gv = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, opacity: 0 }));
  for (const key in Gs) { const q = key.split('|'), pb = Gs[key], c = q[1] ? lin(q[1]) : null, a = by[q[0]] || (by[q[0]] = new PB());       // (a key with no colour: the parts keep the colours they were made in)
    a.join(pb, c); }
  for (const bn in by) if (by[bn].p.length) R.B[bn].add(new THREE.Mesh(by[bn].geo(), mat));
}
function glowPart(R, boneName, geo, hex, x, y, z, haloSize) {
  const m = new THREE.Mesh(geo, glowMat(hex)); m.position.set(x || 0, y || 0, z || 0); R.B[boneName].add(m);
  if (haloSize) { const h = halo(hex, haloSize, 0.7); h.position.copy(m.position); R.B[boneName].add(h); }
  return m;
}
/* A woman's figure under what she wears: a bone of its own on her chest, and on it two rounded forms that run into one another, of
   the colour of what she wears there. It is a bone so that it can follow the rest of her a moment late (bustSpring). Each of the
   nine has her own: o.r: how large, o.x: how far apart (both by her build), o.y, o.z: where on the spine, o.sy, o.sz: how round;
   o.c2: the colour at the top of the forms; o.k: how freely it moves (1: cloth; less under a heavy coat; hardly at all under
   armour). What is returned says where things worn over it go, in the bone's own frame: front (the foremost of the forms) and
   cleft (the hollow between them), and P, the builder of parts on the bone. */
function bustOn(R, col, o) {
  o = o || {}; const b = R.b, y = o.y == null ? 0.325 : o.y, z = (o.z == null ? 0.106 : o.z) * b, r = (o.r || 0.115) * b, x = (o.x || (o.r || 0.115) * 0.72) * b, sy = o.sy || 0.86, sz = (o.sz || 0.88) * 0.84;
  const bn = R.nb('bust', 0, y, z, R.B.spine), P = R.P('bust');
  for (const k of [-1, 1]) P.sph(r, col, { x: k * x, sx: 1.0, sy, sz, c2: o.c2 || shade(col, 0.14), sh: 0.8 }, 10, 7);       // (flattened a little, and the colour of the cloth round them: the shape of what she wears, not something worn on it)
  P.sph(r, col, { sx: 1.25, sy: sy * 0.9, sz: sz * 0.72, y: r * 0.06, c2: o.c2 || shade(col, 0.14), sh: 0.85 });       // (the cloth goes across from one to the other)
  bn.userData.k = o.k == null ? 1 : o.k; bn.userData.y0 = y; bn.userData.z0 = z; bn.userData.r = r;
  return { P, y, z, r, x, front: r * sz, cleft: sz * Math.sqrt(Math.max(0, r * r - x * x)) };
}
/* An open neckline: a wedge of skin on her breastbone, its top under her collar and its point down between the forms. */
function neckV(R, skin, o) {
  o = o || {}; const w = o.w || 0.082, h = o.h || 0.17;
  R.P('spine').cone(w, h, skin, { y: o.y == null ? 0.4 : o.y, z: (o.z == null ? 0.152 : o.z) * R.b, rx: Math.PI, sz: 0.2, c2: shade(skin, 0.06), sh: 0.9 }, 4);
}
/* It follows her a moment late. A point is hung on her chest by a spring, and what is drawn is how far the point is from where it
   hangs: up and down mostly, a little to either side and fore and aft, never more than a few hundredths. The point is pushed by
   how the chest's own speed changes (a step, a stop, a leap, a landing, a blow), not by the speed itself: running straight it
   keeps its place. (Where the chest is in the world is taken as of the frame before: this frame's is not worked out yet when
   this runs, and a frame's lag is nothing here.) */
const BUST_K = 420, BUST_C = 12, BUST_GAIN = 1, BUST_UP = 0.04, BUST_DOWN = 0.045, BUST_SIDE = 0.02;
const _bw = new THREE.Vector3();
function bustSpring(v, B, s, dt) {
  const bn = B.bust, U = bn.userData, e = B.spine.matrixWorld.elements, j = v.bj || (v.bj = { x: 0, y: 0, z: 0, ux: 0, uy: 0, uz: 0, px: 0, py: 0, pz: 0, ax: 0, ay: 0, az: 0, on: 0 });
  _bw.set(0, U.y0, U.z0).applyMatrix4(B.spine.matrixWorld);
  const dx = _bw.x - j.px, dy = _bw.y - j.py, dz = _bw.z - j.pz; j.px = _bw.x; j.py = _bw.y; j.pz = _bw.z;
  if (!j.on || !(dt > 0) || dt > 0.2 || s.dead > 0 || Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1.2) { j.on = dt > 0 ? 1 : j.on; j.x = j.y = j.z = j.ux = j.uy = j.uz = j.ax = j.ay = j.az = 0; }       // (the first frame, a long pause, a fall, or a step across the map: at rest where she is)
  else {
    const ax = dx / dt, ay = dy / dt, az = dz / dt, lim = 7, cl = q => q > lim ? lim : q < -lim ? -lim : q;
    j.ux -= cl(ax - j.ax); j.uy -= cl(ay - j.ay); j.uz -= cl(az - j.az); j.ax = ax; j.ay = ay; j.az = az;       // the chest's speed changed by so much: the point, which has not felt it yet, is that much behind
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) { j.ux += (-BUST_K * j.x - BUST_C * j.ux) * h; j.uy += (-BUST_K * j.y - BUST_C * j.uy) * h; j.uz += (-BUST_K * j.z - BUST_C * j.uz) * h; j.x += j.ux * h; j.y += j.uy * h; j.z += j.uz * h; }
  }
  // in her own frame (the spine's axes as they stand in the world; their length is her size)
  const sc = e[0] * e[0] + e[1] * e[1] + e[2] * e[2] || 1, g = BUST_GAIN * U.k / sc;
  const lx = clamp((j.x * e[0] + j.y * e[1] + j.z * e[2]) * g, -BUST_SIDE, BUST_SIDE), ly = clamp((j.x * e[4] + j.y * e[5] + j.z * e[6]) * g, -BUST_DOWN, BUST_UP), lz = clamp((j.x * e[8] + j.y * e[9] + j.z * e[10]) * g, -BUST_SIDE, BUST_SIDE);
  bn.position.set(lx, U.y0 + ly, U.z0 + lz * 0.6); bn.rotation.x = -ly * 2.4; bn.rotation.z = lx * 1.6; bn.scale.set(1 - ly * 0.9, 1 + ly * 1.8, 1 - ly * 0.9);
  v.bjy = ly; v.bjx = lx;
}
/* Every hero's own figure: what the body under the clothes is like (baseBody builds it; the numbers are parts of a build of 1).
   A woman's (f): w: her waist (the torso is drawn in to it between her ribs and her belt), sh: her shoulders, hip: her hips,
   arm, del: her upper arm and the round of her shoulder, th: her thigh. A man's (m: how much muscle, 0 to 3): his shoulders, neck,
   arms and legs grow with it, and the muscle of the upper arm stands out (bi: that alone, for a lean man with bare arms); pec: a
   broad chest that shows under what he wears. A hero who is not here is lean: the body as it always was. */
const FIGURE = {
  kaela:  { f: 1, w: 0.143, sh: 0.206, hip: 0.19, arm: 0.071, del: 0.093, th: 0.122 },       // a fighter: a waist, and her shoulders kept
  hesta:  { f: 1, w: 0.16, sh: 0.215, hip: 0.19, arm: 0.076, del: 0.1 },                      // strong, in scale: as broad as she was, with a waist
  lyra:   { f: 1, w: 0.138, sh: 0.197, hip: 0.186, arm: 0.066, del: 0.088 },
  odile:  { f: 1, w: 0.136, sh: 0.197, hip: 0.194, arm: 0.066, del: 0.088, th: 0.126 },       // a duellist in close trousers
  mira:   { f: 1, w: 0.143, sh: 0.2, hip: 0.188, arm: 0.068, del: 0.09, th: 0.122 },
  sera:   { f: 1, w: 0.142, sh: 0.197, hip: 0.186, arm: 0.066, del: 0.088 },
  miel:   { f: 1, w: 0.15, sh: 0.2, hip: 0.188, arm: 0.068, del: 0.09 },
  sorrel: { f: 1, w: 0.155, sh: 0.202, hip: 0.18, arm: 0.069, del: 0.091 },                   // lean, under her coat
  kiri:   { f: 1, w: 0.153, sh: 0.197, hip: 0.176, arm: 0.064, del: 0.086 },                  // slight
  hana:   { f: 1, w: 0.147, sh: 0.2, hip: 0.19, arm: 0.066, del: 0.086 },                    // (Version 44) slender under her robes
  sari:   { f: 1, w: 0.146, sh: 0.2, hip: 0.186, arm: 0.068, del: 0.088 },                    // (Version 41) wiry, as one who walks the desert
  nerith: { f: 1, w: 0.128, sh: 0.186, hip: 0.17, arm: 0.058, del: 0.078 },                  // (Version 71) slight, and long in the arm: a thing of the water
  ravel:  { w: 0.15, sh: 0.212, hip: 0.158, arm: 0.066, del: 0.092 },                         // (KIT_V 53) narrow and upright, as one who is always on a stage
  sable:  { f: 1, w: 0.15, sh: 0.202, hip: 0.182, arm: 0.066, del: 0.09 },                    // (KIT_V 52) straight-backed in her frock coat
  rook:     { m: 3, pec: 1 },       // the mountain breaker: bare arms, and a chest that fills his tunic
  halvar:   { m: 1, bi: 1.2, pec: 1 },       // a wanderer who fights with his hands: lean, his bare arms corded, his chest open
  bram:     { m: 2 },               // heavy, in plate
  thorn:    { m: 2 },
  zephyrus: { m: 1.5 },
  orin:     { m: 1 },
  tavi:     { m: 0, bi: 0.6 },      // a runner: lean, and his bare arms wiry
  vance:    { m: 1 },               // (Version 53) broad enough under the coat to carry a boiler and a cannon all day
  zarek:    { m: 0.5 },             // young and lean, under his greatcoat
};
/* The head: what was a ball of FACE's size is a face: brow, sockets, a nose, cheeks, a chin on a jaw that narrows to it (f: a woman's,
   finer). Hats, hair and helmets sit on it as they did on the ball: above the eyes it is the ball still. headAt: where the skin is, the
   way (x, y, z) from the middle of the head. */
const HEAD_K = 0.93; let HEAD_F = 0;
function headAt(x, y, z, f) {
  const low = smooth(clamp((-y - 0.02) / 0.9, 0, 1)), fr = z > 0 ? z : 0, ax = Math.abs(x), G = (v, m, w) => { const q = (v - m) / w; return Math.exp(-q * q); };
  let px = x * 0.27 * (1 - (f ? 0.33 : 0.23) * low - 0.03 * G(y, 0.1, 0.4)), py = y * 0.2592, pz = z * 0.27 * (z > 0 ? 1 - 0.07 * low : 1 - 0.36 * low);
  if (fr > 0.1) {
    const nt = (0.1 - y) / 0.33, np = nt < 0 ? 0 : nt < 1 ? Math.pow(nt, 1.5) : G(nt, 1, 0.17), nw = 0.062 + 0.05 * clamp(nt, 0, 1);
    pz += (f ? 0.027 : 0.034) * np * G(x, 0, nw) + 0.006 * G(x, 0, 0.16) * G(y, -0.44, 0.1) + (f ? 0.02 : 0.026) * G(x, 0, f ? 0.17 : 0.24) * G(y, -0.8, 0.17);
    const sk = G(ax, 0.37, 0.14) * G(y, 0.04, 0.1), ck = G(ax, 0.52, 0.2) * G(y, -0.24, 0.17), br = f ? 0 : G(ax, 0.32, 0.26) * G(y, 0.24, 0.08), q = -0.006 * sk + 0.007 * ck + 0.005 * br; px += x * q; pz += z * q;
  }
  return [px, 0.3 + py, pz];
}
function headGeo(f) {
  const n = Math.max(30, Math.round(44 * PB.k)), m = Math.max(20, Math.round(30 * PB.k)), P = [], I = [], th = i => { const u = i / n * 2 - 1; return Math.PI * (0.42 * u + 0.58 * u * u * u); }, ph = j => { const v = j / m; return Math.PI * (v + 0.062 * Math.sin(TAU * v)); };
  P.push(...headAt(0, 1, 0, f)); for (let j = 1; j < m; j++) for (let i = 0; i < n; i++) { const a = th(i), b = ph(j), s = Math.sin(b); P.push(...headAt(Math.sin(a) * s, Math.cos(b), Math.cos(a) * s, f)); } P.push(...headAt(0, -1, 0, f)); const e = P.length / 3 - 1;
  for (let i = 0; i < n; i++) { const i1 = (i + 1) % n; I.push(0, 1 + i, 1 + i1); for (let j = 0; j < m - 2; j++) { const a = 1 + j * n + i, b = 1 + j * n + i1; I.push(a, a + n, b, b, a + n, b + n); } I.push(1 + (m - 2) * n + i, e, 1 + (m - 2) * n + i1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function skinTone(skin) {       // warmer on the cheeks, the nose and the ears, darker about the eyes and under the chin
  const s = lin(skin), q = new THREE.Color(), G = (v, w) => Math.exp(-v * v / (w * w));
  return (x, y, z) => { const ax = Math.abs(x), ck = z > 0 ? G(ax - 0.135, 0.055) * G(y - 0.225, 0.04) + 0.7 * G(ax, 0.025) * G(y - 0.24, 0.03) : 0, ey = z > 0.1 ? G(ax - 0.098, 0.062) * G(y - 0.318, 0.045) : 0, un = clamp((0.1 - y) / 0.09, 0, 1) * 0.2; return q.setRGB(s.r * (1 + 0.06 * ck - 0.2 * ey - un), s.g * (1 - 0.12 * ck - 0.27 * ey - un * 1.25), s.b * (1 - 0.1 * ck - 0.24 * ey - un * 1.35)); };
}
/* An eye, laid to the face in thin pieces: the white, the iris with a lighter foot, the pupil, a light in it, the line of the lashes. */
const EYE_OF = { bram: '#4f7fa8', thorn: '#7a6a2e', rook: '#4a7fa5', tavi: '#7d5a2a', zephyr: '#1fae96', orin: '#5f8a3a', mira: '#4b8f6d', sera: '#4a8fc4', miel: '#a86a1e', hesta: '#6b3f1e', sorrel: '#5c8f4a', odile: '#9a4a86', caelen: '#3f8fb0', hana: '#5a2a24', sari: '#a8742a', halvar: '#c07a24', vance: '#8a5a2a', sable: '#6a4a34', ravel: '#7dffb0' };
const BROWS = new Set(['rook', 'tavi', 'halvar', 'vance', 'caelen', 'thorn']);       // (who have their own, in HERO_BUILD)
function eyeOn(H, k, skin, o) {
  const x0 = k * (o.x || 0.098), y0 = o.y || 0.31, w = o.w || 0.047, h = o.h || (o.f ? 0.036 : 0.028), tl = (o.tilt == null ? (o.f ? 0.007 : 0.002) : o.tilt), E = FACE, X = u => x0 + w * u, sw = (u, p) => Math.pow(Math.max(0, 1 - u * u), p), hi = u => y0 + h * sw(u, 0.62) + tl * u * k, lo = u => y0 - h * 0.72 * sw(u, 0.7) + tl * u * k, iris = o.iris, ri = h * 0.84, ix = x0 - k * 0.004, iy = y0 + h * 0.08;
  const put = (Q, a, b, c, l, x, n, rows, m) => Q.add(facePatch(E, x || X, a, b, l, n || 12, rows || 1), c, { sh: 1, m: m || 'eye' }), disc = (Q, cx, cy, r, c, l, n, c2) => { const uu = x => (x - x0) / w; Q.add(facePatch(E, u => cx + r * u, u => Math.min(cy + r * sw(u, 0.5), hi(uu(cx + r * u)) - 0.0005), u => Math.max(cy - r * sw(u, 0.5), lo(uu(cx + r * u)) + 0.0005), l, n || 12, 2), c, { sh: 1, c2: c2, m: 'eye' }); };
  put(H, hi, lo, o.white || '#efe9e2', 0.0022, null, 14, 2);
  if (!o.glow) { disc(H, ix, iy, ri, shade(iris, -0.5), 0.0034, 14); disc(H, ix, iy, ri * 0.86, shade(iris, 0.18), 0.0042, 14, shade(iris, -0.32)); } else disc(o.glow, ix, iy, ri * 0.95, iris, 0.004, 14);
  disc(H, ix, iy, ri * 0.44, '#120d10', 0.005, 10); disc(H, ix + 0.0085, iy + ri * 0.42, ri * 0.24, '#ffffff', 0.0062, 8);
  const lash = o.lash || '#1d1416', lt = o.f ? 0.0095 : 0.0065; put(H, u => hi(u * 0.98) + lt * (0.55 + 0.45 * u * k) * sw(u, 0.3) + (o.f ? 0.007 * Math.max(0, u * k - 0.55) : 0), u => hi(u) - 0.003, lash, 0.0066, u => x0 + (w + 0.004) * u, 14, 1, 'hair');
  put(H, u => lo(u) + 0.0015, u => lo(u) - 0.0032 * sw(u, 0.5), hexMix(skin, '#5a2a26', 0.42), 0.0055, null, 10, 1, 'skin');
}
function browOn(H, k, c, w, t, y, rz) { H.add(facePatch(FACE, u => k * 0.1 + w * u, u => y - 0.013 * u * u + rz * w * u * k * -1 * -1 + t * 0.5 * (1 - 0.55 * Math.max(0, u * k)), u => y - 0.013 * u * u + rz * w * u * k - t * 0.5 * (1 - 0.75 * Math.max(0, u * k)), 0.007, 10, 2), c, { sh: 0.9, m: 'hair' }); }       // (thick by the nose and drawn out thin; rz: up at its outer end)
/* A hand shut round what it holds: the back of it, four fingers round the grip, the thumb over them (k: 1 left, -1 right; s: its size). */
function handOn(P, y, k, c, s) {
  const c2 = shade(c, 0.1), R = 0.037 * s, t = 0.0172 * s;
  P.loft([[y - 0.052 * s, 0.012 * s, 0.036 * s, 0, 2.6, k * 0.03 * s], [y - 0.034 * s, 0.021 * s, 0.05 * s, 0, 2.6, k * 0.032 * s], [y, 0.026 * s, 0.052 * s, 0, 2.6, k * 0.026 * s], [y + 0.035 * s, 0.034 * s, 0.045 * s, 0, 2.3, k * 0.01 * s], [y + 0.062 * s, 0.036 * s, 0.038 * s]], c, { c2, sh: 0.88 }, 10);
  for (let i = 0; i < 4; i++) P.tor(R, t * (i === 3 ? 0.88 : 1), c, { y: y - 0.004 * s, z: (0.04 - i * 0.0265) * s, rz: k > 0 ? -4.0 : Math.PI, c2, sh: 0.86 }, 6, 9, 4.0);
  P.loft([[-0.036 * s, 0.01 * s, 0.01 * s], [-0.024 * s, 0.0185 * s, 0.018 * s], [0.012 * s, 0.021 * s, 0.02 * s], [0.04 * s, 0.017 * s, 0.017 * s], [0.052 * s, 0.007 * s, 0.007 * s]], c2, { x: -k * 0.02 * s, y: y + 0.026 * s, z: 0.043 * s, rx: 0.5, rz: k * 0.75 }, 7);
}
function footOn(P, c, b, sole) {       // a shoe under a shin: heel, instep, toe, and what it stands on
  const F = [[-0.1, 0.045 * b, 0.03, 0.004], [-0.082, 0.068 * b, 0.05, 0.0], [-0.03, 0.078 * b, 0.064, -0.012], [0.035, 0.078 * b, 0.056, -0.002], [0.1, 0.088 * b, 0.043, 0.011], [0.16, 0.086 * b, 0.038, 0.016], [0.2, 0.064 * b, 0.029, 0.022], [0.216, 0.026 * b, 0.014, 0.028]];
  P.loft(F.map(q => [q[0], q[1], q[2], q[3], 2.4]), c, { y: -0.365, rx: HP2, sh: 0.9 }, 12);
  P.loft(F.map(q => [q[0] * 1.02, q[1] * 1.06, 0.0125, 0.0435, 3]), sole, { y: -0.365, rx: HP2, sh: 1 }, 12, 1);
}
function baseBody(R, o) {
  const b = R.b, T = R.P('spine'), Hp = R.P('hips'), Hd = R.P('head');
  const X = R.look || {}, body = o.body, skin = o.skin, pants = X.pants || o.pants || shade(body, -0.45), boot = X.boot || o.boot || '#2b2622';
  const F = R.fig || {}, mus = F.m || 0, body2 = o.body2 || shade(body, 0.14), rSh = (F.sh || 0.215 + 0.008 * mus) * b;
  const hp = (F.hip || 0.17) * b, tb = (0.165 + 0.003 * mus) * b, rW = F.w ? F.w * b : tb * 0.965, dk = shade(boot, -0.42);
  Hp.loft([[0.11, hp * 0.84, hp * 0.64, 0], [0.05, hp * 0.92, hp * 0.72, 0], [-0.03, hp * 0.98, hp * 0.82, -0.004], [-0.09, hp * 0.8, hp * 0.74, -0.002], [-0.135, hp * 0.34, hp * 0.42, 0]], pants, { sh: 0.8 });
  // the trunk, in one: waist, ribs, chest, the slope of the shoulders into the neck
  T.loft([[-0.02, tb * 0.98, tb * 0.78, 0, 2.1], [0.06, tb * 0.985, tb * 0.77, 0, 2.1], [0.15, rW, rW * 0.8, 0.002, 2.1], [0.27, lerp(rW, rSh, 0.62), rSh * 0.7, 0.003, 2.25], [0.37, rSh * 0.96, rSh * 0.74, 0.004, 2.3], [0.45, rSh * 0.95, rSh * 0.66, 0, 2.2], [0.505, rSh * (0.7 + 0.03 * mus), rSh * 0.52, -0.006, 2.1], [0.545, rSh * (0.42 + 0.03 * mus), rSh * 0.42, -0.008]], body, { c2: body2, sh: 0.75 });
  T.trunk = [[-0.02, tb * 0.98, tb * 0.78], [0.06, tb * 0.985, tb * 0.77], [0.15, rW, rW * 0.8], [0.27, lerp(rW, rSh, 0.62), rSh * 0.7], [0.37, rSh * 0.96, rSh * 0.74], [0.45, rSh * 0.95, rSh * 0.66], [0.505, rSh * 0.72, rSh * 0.52], [0.545, rSh * 0.44, rSh * 0.42]];       // (what a strap across it lies along)
  if (F.pec) for (const k of [-1, 1]) T.sph(0.112 * b, body2, { x: k * 0.092 * b, y: 0.375, z: 0.085 * b, sy: 0.72, sz: 0.62, c2: shade(body2, 0.06), sh: 0.85 });       // a broad chest that shows under what he wears
  T.cyl(0.177 * b, 0.177 * b, 0.075, o.trim, { y: 0.03, sz: 0.8, m: 'leather' }, 10);
  { const nr = 0.074 + 0.009 * mus; T.loft([[0.47, nr * 1.3, nr * 1.15, -0.004], [0.52, nr * 1.05, nr * 1.02, 0], [0.57, nr * 0.96, nr * 0.98, 0.004], [0.63, nr, nr, 0.004]], skin, { sh: 0.8 }); }
  HEAD_F = F.f ? 1 : 0; Hd.add(headGeo(HEAD_F), skin, { cf: skinTone(skin), sh: 0.95 }); R.B.head.scale.setScalar(HEAD_K); R.B.head.position.y = 0.532;
  for (const k of [-1, 1]) Hd.sph(0.052, skin, { x: k * 0.262, y: 0.275, z: -0.012, sx: 0.36, sy: 1.12, sz: 0.74, rx: -0.2, ry: k * 0.35 }).sph(0.03, shade(skin, -0.3), { x: k * 0.277, y: 0.28, z: -0.004, sx: 0.3, sy: 1.2, sz: 0.7, rx: -0.2, ry: k * 0.35 });
  if (!o.noEyes) for (const k of [-1, 1]) { eyeOn(Hd, k, skin, { iris: X.eye || EYE_OF[R.key] || '#6b4526', f: F.f }); if (!BROWS.has(R.key)) browOn(Hd, k, X.brow || X.hair || X.beard || '#33241a', 0.05, F.f ? 0.011 : 0.017, 0.382, F.f ? 0.1 : -0.12); }
  const sl = o.sleeve || body, fo = o.fore || sl, gl = o.glove || skin;
  const aT = (F.arm || 0.078 + 0.005 * mus) * b, dl = (F.del || 0.1 + 0.007 * mus) * b, fT = (F.f ? 0.062 : 0.068 + 0.005 * mus) * b, fB = (F.f ? 0.055 : 0.06 + 0.002 * mus) * b, bi = F.bi != null ? F.bi : mus, th = (F.th || 0.118 + 0.006 * mus) * b, kn = (F.f ? 0.08 : 0.085 + 0.004 * mus) * b, cf = (F.f ? 0.082 : 0.086 + 0.003 * mus) * b, ak = (F.f ? 0.06 : 0.066) * b;
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    const m1 = aT * (0.94 + 0.09 * bi);       // the round of the shoulder, the muscle of the upper arm, the elbow
    R.P('arm' + s).loft([[dl * 0.96, dl * 0.3, dl * 0.3], [dl * 0.8, dl * 0.62, dl * 0.62], [dl * 0.42, dl * 0.93, dl * 0.93], [-0.01, dl, dl], [-0.07, lerp(dl, m1, 0.6), lerp(dl, m1, 0.5)], [-0.135, m1 * 0.94, m1 * 1.04, 0.004 * bi], [-0.21, aT * 0.86, aT * 0.86, 0], [-0.27, aT * 0.8, aT * 0.82, -0.003], [-0.31, aT * 0.62, aT * 0.64], [-0.33, aT * 0.24, aT * 0.24]], sl, { sh: 0.85 });
    R.P('fore' + s).loft([[0.045, fT * 0.5, fT * 0.5], [0.025, fT * 0.84, fT * 0.84], [-0.02, fT * 1.02, fT * 1.02], [-0.075, fT * 1.07, fT * 1.05, 0.002], [-0.14, fT * 0.94, fT * 0.92], [-0.205, fB * 0.88, fB * 0.84], [-0.255, fB * 0.78, fB * 0.76]], fo, { sh: 0.85 });
    handOn(R.P('fore' + s), -0.285, k, gl, (F.f ? 0.93 : 1.04 + 0.03 * mus) * b);
    R.P('leg' + s).loft([[0.07, th * 0.5, th * 0.5, 0, 2, -k * 0.04 * b], [0.03, th * 0.8, th * 0.84, 0, 2, -k * 0.032 * b], [-0.05, th * 0.92, th * 0.98, 0, 2, -k * 0.018 * b], [-0.15, th * 0.9, th * 0.94, 0.004, 2, -k * 0.007 * b], [-0.27, lerp(th, kn, 0.75), lerp(th, kn, 0.75), 0.004], [-0.355, kn, kn * 1.02, 0.004], [-0.4, kn * 0.82, kn * 0.84, 0.004], [-0.43, kn * 0.35, kn * 0.35]], pants, {});
    R.P('shin' + s).loft([[0.045, cf * 0.5, cf * 0.5], [0.02, cf * 0.84, cf * 0.86], [-0.04, cf * 0.97, cf * 1.0, 0], [-0.11, cf * 1.05, cf * 1.1, -0.008], [-0.19, cf * 0.92, cf * 0.96, -0.007], [-0.27, ak * 1.05, ak * 1.1, -0.004], [-0.335, ak, ak * 1.06, 0], [-0.38, ak * 0.9, ak * 0.98]], boot, {});
    R.P('shin' + s).tor(cf * 0.97, 0.015, shade(boot, 0.16), { y: -0.012, rx: HP2, sz: 1.02 }, 6, 24);       // the rolled top of the boot
    footOn(R.P('shin' + s), boot, b, dk);
  }
  if (o.robe) { Hp.cyl((F.f ? Math.max(0.185, (F.hip || 0.17) + 0.008) : 0.185) * b, 0.31 * b, o.robe, body, { y: -o.robe / 2 + 0.03, sz: 0.86, c2: shade(body, 0.12), sh: 0.68 }, 12); Hp.cyl(0.315 * b, 0.322 * b, 0.05, o.trim, { y: -o.robe + 0.045, sz: 0.86 }, 12); }
}
/* A toothed wheel of n teeth lying in the plane of x and y, on a builder of parts: the wheel, its teeth and its hub. */
function cogOn(P, r, c, n, th) {
  const c2 = shade(c, 0.4);
  P.cyl(r, r, th, c, { rx: HP2, c2 }, 12).cyl(r * 0.62, r * 0.62, th + 0.006, shade(c, -0.22), { rx: HP2 }, 10).cyl(r * 0.3, r * 0.3, th + 0.016, c2, { rx: HP2 }, 8);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; P.box(r * 0.34, r * 0.3, th, c, { x: Math.cos(a) * r * 1.08, y: Math.sin(a) * r * 1.08, rz: a, c2 }); }
}
/* A paper crane, folded: its body, neck and tail as one shape (side 0), or one wing (side 1: its left, -1: its right) that springs
   from the body's shoulder and is the wing's own shape to beat. s: its size, about the length of the body. Both faces of every
   fold are drawn, a sheet of paper having two. Used for Hana's cranes, for what she throws and for what her skills leave in the air. */
function craneGeo(s, side) {
  const T = [], f = (a, b, c) => { T.push(a, b, c, a, c, b); };
  if (!side) { const F = [0, 0, 0.5], K = [0, 0, -0.45], U = [0, 0.2, 0], Dn = [0, -0.2, 0], Sl = [0.2, 0, 0], Sr = [-0.2, 0, 0], hd = [0, 0.62, 0.95], bk = [0, 0.42, 1.28], tl = [0, 0.7, -1.05];
    f(F, U, Sl); f(F, Sr, U); f(K, Sl, U); f(K, U, Sr); f(F, Sl, Dn); f(F, Dn, Sr); f(K, Dn, Sl); f(K, Sr, Dn);
    f(F, hd, U); f(hd, bk, [0, 0.38, 0.86]); f(K, U, tl); }
  else f([0, 0, 0.3], [0, 0, -0.28], [side * 1.2, 0.34, -0.12]);
  const a = []; for (const p of T) a.push(p[0] * s, p[1] * s, p[2] * s);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
}
/* a pointed lock, tuft or tatter from a to t: a cone on a line of its own, r thick where it begins. o: what else a part takes (sx, sz to flatten it, c2 for its tip); n: its sides */
function cylOn(P, r0, r1, c, a, t, o, n) { const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], ln = Math.hypot(dx, dy, dz) || 1e-6; return P.cyl(r1, r0, ln * 1.04, c, Object.assign({ x: (a[0] + t[0]) / 2, y: (a[1] + t[1]) / 2, z: (a[2] + t[2]) / 2, rz: -Math.asin(clamp(dx / ln, -1, 1)), rx: Math.atan2(dz, dy) }, o), n || 6); }       // (r0 thick at a, r1 at t)
function spikeGeo(r, h, n) { const g = loftGeo([[-h / 2, r * 0.94, r * 0.94], [-h * 0.2, r * 0.86, r * 0.86], [h * 0.14, r * 0.58, r * 0.58], [h * 0.38, r * 0.24, r * 0.24], [h / 2, 0.001, 0.001]], n, 1); return g; }       // (full for most of its length, then drawn to a point)
function spikeOn(P, r, c, a, t, o, n) { const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], ln = Math.hypot(dx, dy, dz) || 1e-6; return P.add(spikeGeo(r, ln, sidesOf(r, 0, 6, 16)), c, Object.assign({ x: (a[0] + t[0]) / 2, y: (a[1] + t[1]) / 2, z: (a[2] + t[2]) / 2, rz: -Math.asin(clamp(dx / ln, -1, 1)), rx: Math.atan2(dz, dy) }, o), n || 4); }
/* A hood of cloth: arches from its brim over the head to a point that hangs behind, dark within. */
function hoodGeo() {
  const A = [[0.235, 0.232, 0.575, 0.05, 1], [0.255, 0.262, 0.62, 0.03, 1], [0.2, 0.292, 0.638, 0.0, 1], [0.06, 0.315, 0.652, -0.03, 1], [-0.1, 0.31, 0.64, -0.05, 1], [-0.22, 0.262, 0.6, -0.05, 1], [-0.32, 0.17, 0.53, 0.0, 1], [-0.4, 0.08, 0.43, 0.14, 1], [-0.45, 0.008, 0.31, 0.28, 1]], n = Math.round(26 * PB.k), P = [], S = [], I = [], put = (ins) => { const b0 = P.length / 3, q = ins ? 0.94 : 1;
    A.forEach(([z, wx, top, bot], j) => { for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n), c = Math.cos(a), sn = Math.sin(a), ym = bot + (top - bot) * 0.5, y = sn < 0.45 && i !== 0 && i !== n ? bot + (top - bot) * 0.5 * (sn / 0.45) : i === 0 || i === n ? bot : ym + (top - ym) * Math.pow((sn - 0.45) / 0.55, 0.8), w = wx * Math.sign(c) * Math.pow(Math.min(1, Math.abs(c) * 1.12), 0.55) * (1 + 0.02 * Math.sin(j * 2.1 + i)); P.push(w * q, bot + (y - bot) * q, z - (ins ? 0.004 : 0)); S.push(ins ? 0.22 : j === 0 ? 0.7 : 0.94 + 0.08 * Math.sin(j * 1.7 + i * 0.9)); } });
    for (let j = 0; j < A.length - 1; j++) for (let i = 0; i < n; i++) { const a = b0 + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (ins) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); } };
  put(false); put(true); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('gs', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function hairCap(H, c, th, tilt) { H.add(hairGeo(0.29, th || Math.PI * 0.55, (H.p.length * 0.37) % 17), c, { y: 0.3, rx: tilt == null ? -0.3 : tilt, sh: 0.82, m: 'hair' }); }
function bowGeo(P, wood, tip, half) {
  P.cyl(0.03, 0.03, 0.2, '#33261a', {}, 6);
  for (const k of [-1, 1]) {
    P.box(0.04, half * 0.54, 0.032, wood, { y: k * half * 0.34, z: 0.02, rx: -k * 0.22 });
    P.box(0.034, half * 0.5, 0.028, wood, { y: k * half * 0.8, z: -0.09, rx: -k * 0.62 });
    P.sph(0.034, tip, { y: k * half * 1.02, z: -0.21 }, 6, 5);
  }
  P.box(0.01, half * 2.04, 0.01, '#f1ead8', { z: -0.21 });
}
/* Cloth. Anything that hangs (cape, sash ends, scarf, streamers) is cut across a chain of up to three bones, root, root1, root2,
   each a hinge at the top of its piece, so it can bend and trail; clothStep() swings the hinges. */
const CLOTH_N = 3, _gc = new THREE.Color();
function gradHex(c, c2, sh, u) { const a = lin(c), b = lin(c2), k = sh + (1 - sh) * u; _gc.setRGB((a.r + (b.r - a.r) * u) * k, (a.g + (b.g - a.g) * u) * k, (a.b + (b.b - a.b) * u) * k).convertLinearToSRGB(); return '#' + _gc.getHexString(); }
function chainOf(R, root, len) {       // the hinge spacing of a chain; the first strip hung on it decides
  const ch = R.ch || (R.ch = {}), seg = ch[root] || (ch[root] = len / CLOTH_N);
  for (let i = 1; i < CLOTH_N; i++) if (!R.B[root + i]) R.nb(root + i, 0, -seg, 0, R.B[i > 1 ? root + (i - 1) : root]);
  return seg;
}
/* a strip `len` long hanging from the root bone (o.y0: starting that far below it; o.x, o.rz: offset and slant; o.c2, o.sh: shading top to bottom) */
function wrapGeo(R, t, seed) {       // a length of cloth wound once round a neck: a lumpy ring, its folds turning slowly about it, dark in the hollows between them
  const N = 44, M = 16, P = [], S = [], I = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, tk = t * (1 + 0.17 * Math.sin(a * 2 + seed) + 0.09 * Math.sin(a * 5 + seed * 2.3)), dy = 0.012 * Math.sin(a * 2 + seed * 1.7), rr = R * (1 + 0.04 * Math.sin(a * 3 + seed)); for (let j = 0; j < M; j++) { const b = j / M * TAU, u = b * 3 + a * 2 + 0.7 * Math.sin(a * 3 + seed), g = Math.pow(0.5 + 0.5 * Math.cos(u), 2.2) * (0.65 + 0.35 * Math.sin(a * 4 + seed * 3)), r = tk * (1 - 0.30 * g), x = rr + Math.cos(b) * r * 0.86; P.push(Math.sin(a) * x, dy + Math.sin(b) * r * 1.12, Math.cos(a) * x); S.push((1.06 - 0.52 * g) * (0.86 + 0.14 * Math.sin(b))); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = (i + 1) % N * M + j, d = (i + 1) % N * M + (j + 1) % M; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('gs', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function strip(R, root, w, len, d, c, o) {
  o = o || {}; const y00 = o.y0 || 0, seg = chainOf(R, root, y00 + len), c2 = o.c2 || c, sh = o.sh == null ? 1 : o.sh, sn = Math.sin(o.rz || 0);
  for (let i = 0; i < CLOTH_N; i++) {
    const a = Math.max(y00, i * seg), b = i === CLOTH_N - 1 ? y00 + len : Math.min(y00 + len, (i + 1) * seg); if (b - a < 0.004) continue;
    const mid = (a + b) / 2, s0 = a - y00, s1 = b - y00;
    R.P(i ? root + i : root).add(clothGeo(w, b - a + 0.014, d), gradHex(c, c2, sh, 1 - s1 / len), { x: (o.x || 0) + sn * ((s0 + s1) / 2 - len / 2), y: -(mid - i * seg), z: o.z || 0, rz: o.rz || 0, c2: gradHex(c, c2, sh, 1 - s0 / len), sh: 1 });
  }
}
/* the part builder and height to use for something fixed to a chain `y` below its root (a hem, a weight, a tip) */
function onStrip(R, root, y) { const seg = R.ch[root], i = Math.min(CLOTH_N - 1, Math.floor(y / seg + 1e-6)); return [R.P(i ? root + i : root), -(y - i * seg), i ? root + i : root]; }
function capeGeo(R, w, len, c, x) { strip(R, 'cape', w, len, 0.035, c, { x: x || 0, c2: shade(c, 0.28), sh: 0.62 }); }

/* A curved blade: a flat crescent along a smooth curve through pts, lying in the plane whose normal is nrm (its edge to the side
   given by the turn of the curve, side: 1 or -1), wid across at its widest and th thick at its spine, coming to a point at both ends.
   Flat-shaded, ready for PB.add. (Kiri's Abyssal blades) */
function bladeGeo(pts, wid, th, nrm, side, n) {
  n = n || 14; const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), N = new THREE.Vector3(nrm[0], nrm[1], nrm[2]).normalize(), P = [], ring = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = cv.getPointAt(t), T = cv.getTangentAt(t), W = new THREE.Vector3().crossVectors(T, N).normalize().multiplyScalar(side || 1), w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.75), h = th * (0.25 + 0.75 * Math.sin(Math.PI * Math.pow(t, 0.7)));
    ring.push([c.clone().addScaledVector(W, -w * 0.18), c.clone().addScaledVector(N, h), c.clone().addScaledVector(W, w), c.clone().addScaledVector(N, -h)]);
  }
  const q = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) P.push(v.x, v.y, v.z); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = ring[i][j], b = ring[i][(j + 1) % 4], c = ring[i + 1][(j + 1) % 4], d = ring[i + 1][j]; q(a, d, c, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/* A butterfly's wing on the bone that beats it: a fore wing and a hind one, flat, seen from either face (k: the side, 1 or -1). */
function wingGeo(k, s) {
  const F = [[0, 0, 0.012], [k * 0.07, 0, 0.075], [k * 0.112, 0, 0.03], [k * 0.085, 0, -0.005]], Hd = [[0, 0, -0.004], [k * 0.07, 0, -0.012], [k * 0.06, 0, -0.06], [k * 0.02, 0, -0.05]], P = [];
  for (const W of [F, Hd]) for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) for (const tri of [[a, b, c], [a, c, b]]) for (const i of tri) P.push(W[i][0] * s, W[i][1] * s, W[i][2] * s);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/* Two looks on one rig (Kiri): what is built inside formOn(R, f, fn) goes on bones of its own under the bones it would have gone on
   (spine_k0 under spine, and so on: each at the same place, so it moves with it), and whatever new bone is hung from one of those
   hangs from the form's own; only the form she is in is shown (applyForm). fn(map, gp): map gives the form's own bone for a bone of
   the rig; gp(bone, colour) a builder of what is alight on it. The bust is the one bone the two share (bustSpring moves it). */
const KF_MAIN = new Set(['body', 'hips', 'spine', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'wpnL', 'wpnR', 'legL', 'legR', 'shinL', 'shinR', 'cape', 'bust']);
function formOn(R, f, fn) {
  const P0 = R.P, nb0 = R.nb, kf = R.kf || (R.kf = [[], []]), G = {};
  const map = n => { if (!KF_MAIN.has(n) || !R.B[n]) return n; const s = n + '_k' + f; if (!R.B[s]) { nb0(s, 0, 0, 0, R.B[n]); kf[f].push(s); } return s; };
  R.P = n => P0(map(n));
  R.nb = (n, x, y, z, p) => R.B[n] || nb0(n, x, y, z, n !== 'bust' && p && KF_MAIN.has(p.name) ? R.B[map(p.name)] : p);
  fn(map, (bn, c) => { const k = map(bn) + '|' + c; return G[k] || (G[k] = new PB()); });
  glowParts(R, G); R.P = P0; R.nb = nb0;
}
/* a spike: a cone from (x, y, z) pointing along its turn (rx, rz), its last third alight (g: a builder of what is alight, or none) */
function spikeG(P, g, r, len, c, c2, x, y, z, rx, rz, n) {
  P.cone(r, len, c, { x: x, y: y, z: z, rx: rx || 0, rz: rz || 0, c2: c2 }, n || 5);
  if (g) { const dx = -Math.sin(rz || 0), dy = Math.cos(rz || 0) * Math.cos(rx || 0), dz = Math.cos(rz || 0) * Math.sin(rx || 0), d = len * 0.36; g.cone(r * 0.36, len * 0.3, '#fff', { x: x + dx * d, y: y + dy * d, z: z + dz * d, rx: rx || 0, rz: rz || 0 }, n || 5); }
}

/* ---------- mouths ----------
   A mouth is laid to the curve of the face it is on, in thin pieces one over another: lips, the dark of it, teeth, the line between
   them. E is the ball it lies on: its middle, and how far it reaches each way (the head's own, but for a beard, a hood). */
const FACE = [0, 0.3, 0, 0.27, 0.2592, 0.27];
function onFace(px, py, lift) {       // the skin at a height and so far across, lift off it, and which way it faces
  let x = px / 0.27, y = (py - 0.3) / 0.2592, z = 1; const f = HEAD_F, fit = () => { const l = x * x + y * y; if (l > 0.96) { const k = Math.sqrt(0.96 / l); x *= k; y *= k; } z = Math.sqrt(1 - x * x - y * y); };
  let q; for (let i = 0; i < 7; i++) { fit(); q = headAt(x, y, z, f); x += (px - q[0]) / 0.27; y += (py - q[1]) / 0.2592; } fit(); q = headAt(x, y, z, f);
  const e = 0.03, at = (a, b) => headAt(a, b, Math.sqrt(Math.max(0.02, 1 - a * a - b * b)), f), u = at(x + e, y), v = at(x, y + e), ax = u[0] - q[0], ay = u[1] - q[1], az = u[2] - q[2], bx = v[0] - q[0], by = v[1] - q[1], bz = v[2] - q[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  return [q[0] + nx * lift, q[1] + ny * lift, q[2] + nz * lift, nx, ny, nz];
}
/* one piece: all that lies between two lines across the face, hi(u) and lo(u) giving a height for u from -1 (his right) to 1, x(u) how far across; lift: how far it stands off the skin */
function facePatch(E, x, hi, lo, lift, n, rows) {
  const P = [], N = [], at = (u, t) => { if (E === FACE) return onFace(x(u), lerp(lo(u), hi(u), t), lift); const px = x(u), py = lerp(lo(u), hi(u), t), dx = (px - E[0]) / E[3], dy = (py - E[1]) / E[4], dz = Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy)), nx = dx / E[3], ny = dy / E[4], nz = dz / E[5], l = Math.hypot(nx, ny, nz); return [px + nx / l * lift, py + ny / l * lift, E[2] + dz * E[5] + nz / l * lift, nx / l, ny / l, nz / l]; };
  const put = q => { P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); };
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = at(-1 + 2 * i / n, j / rows), b = at(-1 + 2 * (i + 1) / n, j / rows), c = at(-1 + 2 * (i + 1) / n, (j + 1) / rows), d = at(-1 + 2 * i / n, (j + 1) / rows); put(a); put(b); put(c); put(a); put(c); put(d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
function hexMix(a, b, t) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = s => Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); }
/* P: the parts of his head; skin: the colour the mouth is in (its line and its lips are made from it unless they are given).
   m: { x, y: the middle of it, w: half its width, c: how far its corners are lifted (below 0: drawn down), k: how much higher his left corner is than his right (a smirk),
     t: how thick the line of a shut mouth is; open: how far an open one gapes, arch: how much of that is above the line of it (0: a grin, flat along the top);
     lip: the lips' colour, lt: how full they are; line: the colour of the line, or of the dark within; teeth: 'up' a row above, 'grit' both, shut, 'saw' points that meet; tooth: their colour, gold: which of them is gold;
     fang: their length, at either side; tongue: its colour; under: a shadow under the lower lip; E, lift, G: parts that glow, for the whole of it } */
function mouthOn(P, skin, m) {
  const E = m.E || FACE, y0 = m.y == null ? 0.185 : m.y, x0 = m.x || 0, w = m.w, c = m.c || 0, k = m.k || 0, up = m.lift || 0, D = m.G || P, X = u => x0 + w * u, mid = u => y0 + c * u * u + k * u, sw = (u, p) => Math.pow(Math.max(0, 1 - u * u), p || 0.5);
  const line = m.line || hexMix(shade(skin, -0.68), '#4a1418', 0.45), flat = { sh: 1 }, put = (Q, hi, lo, col, lift, x, n, rows) => Q.add(facePatch(E, x || X, hi, lo, up + lift, n || 10, rows || 1), col, flat);
  const o = m.open || 0, ar = m.arch || 0, t = m.t || 0.013;
  const hi = o ? u => mid(u) + o * ar * sw(u) + 0.002 : u => mid(u) + t / 2 * sw(u, 0.35), lo = o ? u => mid(u) - o * (1 - ar) * sw(u, 0.55) - 0.002 : u => mid(u) - t / 2 * sw(u, 0.35);
  if (m.under) put(P, u => lo(u * 0.6) - 0.014, u => lo(u * 0.6) - 0.014 - 0.009 * sw(u), shade(skin, -0.2), 0.004, u => x0 + w * 0.6 * u, 6);
  if (m.lip) { const lt = m.lt || 0.012, W = u => x0 + (w + lt * 0.55) * u;       // the lips: the upper dipped at its middle, the lower fuller
    put(P, u => hi(u) + lt * (0.8 * sw(u, 0.7) - 0.34 * Math.exp(-u * u * 34)), u => lo(u) - lt * 1.2 * sw(u, 0.75), m.lip, 0.004, W, 14, 2);
    if (!o) put(P, u => lo(u * 0.5) - lt * 0.28, u => lo(u * 0.5) - lt * 0.62, shade(m.lip, 0.3), 0.0062, u => x0 + w * 0.42 * u, 6); }
  put(D, hi, lo, line, 0.0055, null, 12, o ? 2 : 1);
  if (!o) return;
  if (m.tongue) put(P, u => lo(u * 0.62) + o * 0.42 * sw(u), u => lo(u * 0.62) + 0.003, m.tongue, 0.007, u => x0 + w * 0.62 * u, 8);
  const T = m.G2 || P, tc = m.tooth || '#fbf6ea', TX = u => x0 + w * 0.86 * u, h1 = u => hi(u * 0.86) - 0.0025, l1 = u => lo(u * 0.86) + 0.0025;
  if (m.teeth === 'up') put(T, h1, u => Math.max(l1(u), h1(u) - Math.max(0.009, o * 0.36)), tc, 0.0075, TX, 10);
  if (m.teeth === 'grit') { put(T, h1, l1, tc, 0.0075, TX, 10); const cut = shade(line, 0.12);
    put(P, u => (h1(u) + l1(u)) / 2 + 0.0016, u => (h1(u) + l1(u)) / 2 - 0.0016, cut, 0.009, TX, 8); for (const q of [-0.6, -0.3, 0, 0.3, 0.6]) put(P, u => h1(q), u => l1(q), cut, 0.009, u => x0 + w * 0.86 * q + 0.0014 * u, 1); }
  if (m.gold != null) put(P, u => h1(m.gold), u => Math.max(l1(m.gold), h1(m.gold) - Math.max(0.009, o * 0.36)), '#ffc23a', 0.0095, u => x0 + w * 0.86 * m.gold + 0.0062 * u, 1);
  if (m.teeth === 'saw') { const n = m.n || 6, W = 1.72 / n; for (let i = 0; i < n; i++) { const q = -0.86 + W * (i + 0.5), a = u => q + u * W * 0.5; put(T, u => hi(a(u)), u => lerp(hi(q), lo(q), 0.62 * (1 - Math.abs(u))) , tc, 0.0075, u => x0 + w * a(u), 2);
      if (i) { const r = q - W / 2, e = u => r + u * W * 0.4; put(T, u => lerp(lo(r), hi(r), 0.5 * (1 - Math.abs(u))), u => lo(e(u)), tc, 0.0078, u => x0 + w * e(u), 2); } } }
  if (m.fang) for (const s of [-1, 1]) { const q = s * (m.fq || 0.5), hw = 0.0075 / w; put(T, u => hi(q + u * hw) + 0.001, u => hi(q) - m.fang * (1 - Math.abs(u)), tc, 0.0095, u => x0 + w * (q + u * hw), 2); }
}
/* The mouth each of them has: what suits who he is and what he does in a fight. (Golgoth's is a jaw of its own, Zephyrus's is his beak: both in HERO_BUILD.) lp: lips a little redder than the skin. */
const lp = (L, t) => hexMix(shade(L.skin, -0.14), '#b8323c', t == null ? 0.42 : t);
const MOUTH = {
  bram:   L => ({ y: 0.17, w: 0.062, c: -0.012, t: 0.016, under: 1 }),       // a warden: shut and set, the corners down; he will not be moved
  thorn:  L => ({ E: [0, 0.12, 0.15, 0.187, 0.204, 0.1394], y: 0.155, w: 0.078, c: 0.004, open: 0.05, arch: 0.4, teeth: 'grit' }),       // teeth bared in his beard, as he hauls on the chain
  kaela:  L => ({ y: 0.192, w: 0.05, c: 0.012, k: 0.008, open: 0.03, teeth: 'up', lip: hexMix(L.skin, '#b3262c', 0.62), lt: 0.007 }),       // a duellist's grin, up at one side: she likes this
  rook:   L => ({ E: [0, 0.13, 0.15, 0.2013, 0.1925, 0.1488], y: 0.172, w: 0.072, c: 0.014, open: 0.062, teeth: 'up', tongue: '#c4555a' }),       // a great laugh in a great beard
  vex:    L => ({ E: [0, 0.25, 0.1, 0.225, 0.16, 0.207], y: 0.196, w: 0.088, c: 0.026, open: 0.034, arch: 0.35, line: '#0b0a10', teeth: 'saw', tooth: L.trim, n: 7, glow: L.trim }),       // nothing of him seen in the hood but two eyes, and a grin all points
  tavi:   L => ({ y: 0.19, w: 0.05, c: 0.01, k: 0.014, t: 0.013, under: 1 }),       // a smirk, his veil pulled down off it: already gone when you turn round
  lyra:   L => ({ y: 0.19, w: 0.034, c: 0.004, t: 0.006, lip: '#cf7f95', lt: 0.011 }),       // a queen's, cool and composed
  zephyr: L => ({ y: 0.192, w: 0.06, c: 0.016, open: 0.034, teeth: 'up' }),       // a broad bold grin, the storm being his
  orin:   L => ({ y: 0.178, w: 0.05, c: -0.003, k: -0.004, t: 0.013, under: 1 }),       // level and quiet: a woodsman watching
  mira:   L => ({ y: 0.172, w: 0.046, c: 0.012, k: 0.011, t: 0.008, lip: lp(L), lt: 0.009 }),       // a trapper's sly smile
  sera:   L => ({ y: 0.182, w: 0.03, open: 0.05, arch: 0.45, lip: lp(L, 0.55), lt: 0.011, tongue: '#d8707a' }),       // singing
  miel:   L => ({ y: 0.196, w: 0.047, c: 0.014, open: 0.036, teeth: 'up', tongue: '#dd7a80' }),       // a warm open smile
  hesta:  L => ({ y: 0.185, w: 0.052, c: -0.004, open: 0.066, arch: 0.42, teeth: 'up', tongue: '#c25a5c', lip: lp(L, 0.4), lt: 0.009 }),       // a herald, crying out over the gong
  sorrel: L => ({ x: 0.014, y: 0.186, w: 0.032, c: -0.003, k: 0.005, t: 0.008, lip: lp(L), lt: 0.008 }),       // pressed shut and pulled to one side, holding her breath for the shot
  odile:  L => ({ y: 0.186, w: 0.042, c: 0.005, k: 0.011, t: 0.007, lip: '#b0406e', lt: 0.01 }),       // painted, and cold: half a smile
  senka:  L => ({ E: [0, 0.3, 0, 0.279, 0.279, 0.279], y: 0.19, w: 0.066, c: 0.026, open: 0.017, line: L.eye || L.glow, fang: 0.03, fq: 0.52, tooth: '#f6f0ff', glow: L.eye || L.glow }),       // a thin lit crescent in the dark of his face, two small fangs in it
  caelen: L => ({ y: 0.184, w: 0.046, c: 0.007, k: 0.006, t: 0.011, under: 1 }),       // thin, a little amused: a scholar who has seen how this ends
  hana:   L => ({ y: 0.19, w: 0.03, c: -0.002, t: 0.006, lip: L.lip || '#b3262e', lt: 0.014 }),       // small, red, giving nothing away
  sari:   L => ({ y: 0.19, w: 0.058, c: 0.021, k: 0.004, t: 0.009, lip: lp(L, 0.34), lt: 0.008 }),       // an easy traveller's smile
  halvar: L => ({ y: 0.18, w: 0.06, c: -0.007, k: 0.011, t: 0.017, under: 1 }),       // jaw set, one corner hitched up: he has been hurt worse, and got up
  vance:  L => ({ E: [0, 0.3, 0, 0.279, 0.27, 0.279], y: 0.188, w: 0.066, c: 0.01, k: 0.015, open: 0.034, teeth: 'up', gold: 0.42 }),       // a crooked grin, one tooth of it gold
  zarek:  L => ({ y: 0.178, w: 0.05, c: -0.009, k: 0.007, t: 0.014, under: 1 }),       // hard and shut, a sneer at one side of it
  ravel:  L => ({ y: 0.186, w: 0.03, c: 0.002, t: 0.004, lip: shade(L.mask || '#f6f1e6', -0.25), lt: 0.004 }),       // (a mask's: a line, and that is all)
  sable:  L => ({ y: 0.186, w: 0.038, c: 0.004, k: 0.004, t: 0.007, lip: lp(L, 0.5), lt: 0.009 }),       // composed, and not to be argued with
  nerith: L => ({ y: 0.168, w: 0.042, c: 0.013, t: 0.008, lip: hexMix(shade(L.skin, -0.3), '#a83f9a', 0.35), lt: 0.009 }),       // a small calm smile
};
function faceMouth(R, key, L) {
  if (!MOUTH[key]) return; const m = MOUTH[key](L), Gs = {};
  if (m.glow) { const G = Gs['head|' + m.glow] = new PB(); if (m.teeth) m.G2 = G; else m.G = G; }
  mouthOn(R.P('head'), L.skin, m); if (m.glow) glowParts(R, Gs);
}

const HERO_BUILD = {
  bram(R, L) {
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: shade(L.body, 0.1), fore: shade(L.body, -0.25), glove: shade(L.body, -0.35), pants: '#3a4654', boot: '#4a5562' });
    const T = R.P('spine'), H = R.P('head'), lt = shade(L.body, 0.3);
    T.sph(0.2, lt, { y: 0.31, z: 0.085, sx: 1.4, sz: 0.62 }).oct(0.075, L.trim, { y: 0.33, z: 0.215, sz: 0.35 });
    for (const k of [-1, 1]) { T.sph(0.165, lt, { x: k * 0.37, y: 0.5, sy: 0.72 }); T.tor(0.155, 0.024, L.trim, { x: k * 0.37, y: 0.455, rx: HP2 }, 5, 12); }
    R.P('hips').cyl(0.21, 0.26, 0.2, shade(L.body, -0.2), { y: -0.06, sz: 0.82 }, 10);
    H.dome(0.3, lt, { y: 0.3 }, Math.PI * 0.52);
    for (const k of [-1, 1]) H.box(0.05, 0.22, 0.2, lt, { x: k * 0.265, y: 0.2, z: 0.07 });
    H.box(0.05, 0.19, 0.04, lt, { y: 0.34, z: 0.285 }).tor(0.298, 0.016, L.trim, { y: 0.318, rx: HP2, sz: 1.0 }, 6, 40);
    { const cr = L.acc || '#d2553f', c2 = L.acc ? shade(L.acc, 0.4) : '#f08a5c'; for (let i = 0; i < 9; i++) { const a = -0.85 + i * 0.27, r = 0.31, y = 0.3 + Math.cos(a) * r, z = -Math.sin(a) * r; if (i < 8) H.sph(0.036, L.trim, { y, z, sx: 0.8, sy: 0.7, sz: 1.35, rx: -a }); spikeOn(H, 0.052 - Math.abs(i - 4) * 0.002, cr, [0, y, z], [0, y + Math.cos(a + 0.28) * (0.2 - Math.abs(i - 3.5) * 0.012), z - Math.sin(a + 0.28) * 0.2 - 0.02], { c2, sx: 0.62, m: 'fur' }, 8); } }       // a crest of red plumes, front to back
    capeGeo(R, 0.54, 0.86, L.cape); R.P('cape').box(0.58, 0.07, 0.06, L.trim, { y: -0.02 });
    const Wp = R.P('wpnR'); Wp.cyl(0.03, 0.036, 0.62, '#5a4630', { y: 0.22 }, 6).cyl(0.05, 0.05, 0.05, L.trim, { y: 0.43 }, 6).sph(0.125, L.metal || '#aab2bb', { y: 0.58 }, 8, 6).cone(0.045, 0.13, '#e6ebef', { y: 0.74 }, 5);
    for (let i = 0; i < 6; i++) Wp.cone(0.045, 0.13, '#e6ebef', { x: Math.cos(i * 1.047) * 0.15, y: 0.58, z: Math.sin(i * 1.047) * 0.15, rz: -HP2, ry: -i * 1.047 }, 5);
    { const S = R.P('wpnL'), z = 0.04, sb = shade(L.body, -0.12);       // a tower shield, bowed, in a rim of gold, with a boss and four ribs running out from it
      S.loft([[-0.04, 0.262, 0.362, z, 6], [-0.075, 0.3, 0.4, z, 6.5], [-0.105, 0.306, 0.406, z, 6.5], [-0.128, 0.288, 0.388, z, 6.5], [-0.12, 0.262, 0.362, z, 6]], L.trim, { m: 'gold' }, 44, 2).loft([[-0.03, 0.2, 0.3, z, 5], [-0.05, 0.268, 0.368, z, 6], [-0.112, 0.266, 0.366, z, 6], [-0.136, 0.2, 0.29, z, 4.5], [-0.15, 0.1, 0.15, z, 3], [-0.154, 0.01, 0.015, z, 2]], sb, { c2: lt, m: 'steel' }, 40, 2);
      for (const [dx, dz, ln] of [[1, 0, 0.2], [-1, 0, 0.2], [0, 1, 0.3], [0, -1, 0.3]]) spikeOn(S, 0.034, L.trim, [dx * 0.05, -0.148, z + dz * 0.05], [dx * (ln + 0.045), -0.122, z + dz * (ln + 0.045)], { m: 'gold' }, 8);
      S.dome(0.1, L.trim, { y: -0.142, z, rx: Math.PI, sy: 0.72, m: 'gold' }, HP2, 24).tor(0.105, 0.017, shade(L.trim, 0.15), { y: -0.148, z, rx: HP2, m: 'gold' }, 7, 32); for (const [kx, kz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.sph(0.022, L.trim, { x: kx * 0.2, y: -0.13, z: z + kz * 0.29, m: 'gold' }); }
    return { style: 'smash', wl: 0 };
  },
  thorn(R, L) {
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: shade(L.body, 0.08), fore: '#3d4347', glove: '#2e3336', pants: '#33402f', boot: '#3a3d3a' });
    const T = R.P('spine'), H = R.P('head'), iron = L.metal || '#7b858b', bd = L.beard || '#4a3323';
    T.sph(0.21, '#3b3128', { y: 0.5, sx: 1.6, sy: 0.42, sz: 1.05 }).sph(0.19, shade(L.body, 0.22), { y: 0.3, z: 0.08, sx: 1.35, sz: 0.6 }).cyl(0.075, 0.075, 0.03, L.trim, { y: 0.045, z: 0.2, rx: HP2 }, 8);
    for (const k of [-1, 1]) { T.sph(0.155, iron, { x: k * 0.38, y: 0.51, sy: 0.75 }); T.cone(0.055, 0.22, '#efe7d2', { x: k * 0.43, y: 0.64, rz: -k * 0.6 }, 5); }
    R.P('hips').cyl(0.21, 0.26, 0.18, '#3b3128', { y: -0.06, sz: 0.82 }, 10);
    H.dome(0.3, iron, { y: 0.3 }, Math.PI * 0.5).cyl(0.306, 0.306, 0.055, L.trim, { y: 0.3 }, 12).box(0.05, 0.16, 0.04, L.trim, { y: 0.36, z: 0.29 });
    for (const k of [-1, 1]) { H.cone(0.08, 0.26, '#e8e0cc', { x: k * 0.31, y: 0.46, rz: -k * 1.15 }, 6); H.cone(0.052, 0.24, '#f6f0df', { x: k * 0.455, y: 0.61, rz: -k * 0.3 }, 6); }
    H.sph(0.17, bd, { y: 0.12, z: 0.15, sx: 1.1, sy: 1.2, sz: 0.82 }).sph(0.08, bd, { y: -0.1, z: 0.17 }, 6, 5).sph(0.045, L.trim, { y: -0.2, z: 0.17 }, 6, 5).box(0.22, 0.05, 0.06, bd, { y: 0.225, z: 0.25 });
    capeGeo(R, 0.56, 0.8, L.cape);
    const Wp = R.P('wpnR'); Wp.cyl(0.035, 0.04, 0.3, '#4a3a28', { y: 0.05 }, 6);
    for (let i = 0; i < 4; i++) Wp.tor(0.05, 0.016, '#c9d0d5', { y: 0.27 + i * 0.08, ry: i % 2 ? HP2 : 0 }, 4, 8);
    Wp.tor(0.16, 0.04, '#dfe5ea', { y: 0.74, rz: -0.6 }, 5, 12, 4.3).cone(0.055, 0.2, '#f6f8fa', { x: 0.15, y: 0.83, rz: 0.9 }, 5);
    R.P('foreL').sph(0.11, '#3d4347', { y: -0.27 });
    return { style: 'slash' };
  },
  kaela(R, L) {       // the Crimson Duelist: a fire-swordswoman with a long crimson tail of hair caught up high in a flame of gold, a sleeveless crimson top under a high ivory collar, a pleated skirt of charcoal with a sash at one hip, a heavy gauntlet on her left arm with an ember burning in its back, and a greatsword too big for her, dark, with fire in its core
    const b = R.b, gold = L.trim, gold2 = shade(gold, 0.35), red = L.body, red2 = shade(red, 0.16), ivory = L.ivory || '#f2ece2', dark = L.dark || '#26222b', dark2 = shade(dark, 0.18),
      skin = L.skin, hair = L.hair, hairS = shade(hair, -0.3), hairH = shade(hair, 0.14), stock = L.pants || '#9e1b2b', boot = L.boot || '#26222b', ember = L.glow || '#ff7a2a', sash = L.cape || '#7a1622';
    baseBody(R, { body: red, body2: red2, trim: dark, skin, sleeve: skin, fore: dark, glove: dark, pants: stock, boot: stock, noEyes: true });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), Gs = {}, gp = (bn, c) => (Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB()));
    { const U = bustOn(R, red, { r: 0.122, sy: 0.9, c2: red2 }); U.P.box(0.07, 0.2, 0.02, ivory, { y: -0.02, z: U.cleft + 0.01, c2: shade(ivory, -0.05) }); }       // her top: crimson, a strip of ivory down the front,
    for (const y of [0.25, 0.33, 0.41]) T.sph(0.014, gold, { y, z: 0.17 * b + 0.012 }, 6, 4);       // buttoned in gold,
    T.cyl(0.1, 0.118, 0.12, ivory, { y: 0.55, c2: shade(ivory, -0.08) }, 12).tor(0.118, 0.012, gold, { y: 0.495, rx: HP2 }, 4, 14).tor(0.1, 0.01, gold, { y: 0.61, rx: HP2 }, 4, 14).oct(0.026, gold, { y: 0.55, z: 0.118, sy: 1.3, sz: 0.5, c2: gold2 });       // a high ivory collar, gold-edged, a clasp at her throat
    gp('spine', ember).oct(0.013, ember, { y: 0.55, z: 0.134, sy: 1.3, sz: 0.5 });
    T.cyl(0.178 * b, 0.178 * b, 0.07, dark, { y: 0.045, sz: 0.8, c2: dark2 }, 12).box(0.07, 0.06, 0.02, gold, { y: 0.045, z: 0.178 * b * 0.8 + 0.006, c2: gold2 });       // a dark belt, a gold buckle
    T.strap(0.05, 0.62, 0.022, dark, { x: -0.03, y: 0.28, z: 0.152 * b + 0.035, rz: -0.62, c2: dark2 }).strap(0.05, 0.62, 0.022, dark, { x: -0.03, y: 0.28, z: -0.152 * b - 0.02, rz: 0.62, c2: dark2 }).box(0.045, 0.045, 0.026, gold, { x: 0.06, y: 0.39, z: 0.17 * b + 0.04, rz: -0.62 });       // the strap of her sword across her, from her right shoulder to her left hip
    // her skirt: short, pleated, charcoal, crimson in its folds and gold at its hem; a crimson sash hung from her right hip
    Hp.cyl(0.19 * b, 0.32 * b, 0.27, dark, { y: -0.1, sz: 0.84, c2: dark2, sh: 0.7 }, 16).cyl(0.322 * b, 0.326 * b, 0.03, gold, { y: -0.225, sz: 0.84 }, 16);
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU; spikeOn(Hp, 0.022, i % 2 ? red : dark2, [Math.sin(a) * 0.2 * b, 0.02, Math.cos(a) * 0.2 * b * 0.84], [Math.sin(a) * 0.318 * b, -0.215, Math.cos(a) * 0.318 * b * 0.84], { sx: 1.6, sz: 0.5, ry: 0 }, 4); }       // its pleats
    Hp.box(0.13, 0.24, 0.02, red, { y: -0.1, z: 0.25 * b * 0.84 + 0.012, rx: -0.43, c2: shade(red, -0.15) }).box(0.135, 0.025, 0.024, gold, { y: -0.215, z: 0.31 * b * 0.84 + 0.015, rx: -0.43 });       // a crimson panel before
    Hp.cyl(0.33 * b, 0.336 * b, 0.035, ivory, { y: -0.248, sz: 0.84 }, 16);
    R.nb('tails', -0.2 * b, 0.0, 0.08, R.B.hips);
    strip(R, 'tails', 0.11, 0.62, 0.016, sash, { c2: shade(sash, 0.22), sh: 0.7, rz: 0.1 }); { const q = onStrip(R, 'tails', 0.6); q[0].box(0.12, 0.035, 0.02, gold, { x: 0.02, y: q[1] }); R.P('tails').box(0.07, 0.07, 0.03, gold, { y: -0.01, z: 0.01, c2: gold2 }); }
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const A = R.P('arm' + s), Fo = R.P('fore' + s), Lg = R.P('leg' + s), Sh = R.P('shin' + s);
      A.tor(0.077 * b, 0.012, gold, { y: -0.21, rx: HP2 }, 4, 12);       // bare arms, a band of gold above the elbow
      Lg.tor(0.11 * b, 0.014, dark, { y: -0.05, rx: HP2 }, 4, 12);
      Sh.cyl(0.1 * b, 0.093 * b, 0.16, boot, { y: -0.27, c2: shade(boot, 0.12) }, 10)       // short boots over crimson stockings,
        .tor(0.098 * b, 0.013, gold, { y: -0.21, rx: HP2 }, 4, 12).tor(0.1 * b, 0.012, gold, { y: -0.3, rx: HP2 }, 4, 12).box(0.16 * b, 0.03, 0.05, gold, { y: -0.33, z: 0.17 }).box(0.2 * b, 0.04, 0.12, shade(boot, -0.3), { y: -0.425, z: -0.06 });       // gold-strapped, a heel
      Sh.cyl(0.103 * b, 0.097 * b, 0.22, stock, { y: -0.1, c2: shade(stock, 0.12) }, 10);       // crimson stockings above them
    }
    // her right forearm: a dark guard to the elbow, a gold cuff; her left: a heavy gauntlet of dark plate and gold, an ember burning in its back
    R.P('foreR').tor(0.066 * b, 0.012, gold, { y: -0.22, rx: HP2 }, 4, 12).tor(0.07 * b, 0.01, gold, { y: -0.02, rx: HP2 }, 4, 12);
    R.P('foreL').cyl(0.092 * b, 0.084 * b, 0.2, dark, { y: -0.15, c2: dark2, sh: 0.85 }, 10).cyl(0.098 * b, 0.098 * b, 0.05, gold, { y: -0.21, c2: gold2 }, 10).cyl(0.094 * b, 0.094 * b, 0.025, gold, { y: -0.06, c2: gold2 }, 10)
      .box(0.05, 0.05, 0.04, gold, { x: 0.085 * b, y: -0.21, c2: gold2 }).box(0.11, 0.09, 0.05, dark, { y: -0.31, z: 0.05, rx: 0.2, c2: dark2 });
    gp('foreL', ember).oct(0.03, ember, { y: -0.31, z: 0.08, rx: 0.2, sy: 1.4, sz: 0.4 }); gp('foreL', ember).box(0.008, 0.06, 0.008, ember, { x: 0.02, y: -0.3, z: 0.078, rz: 0.6 }).box(0.008, 0.06, 0.008, ember, { x: -0.02, y: -0.3, z: 0.078, rz: -0.6 });
    R.P('armL').sph(0.115 * b, dark, { x: 0.02, y: 0.03, sx: 1.2, sy: 0.6, sz: 1.08, c2: dark2, sh: 0.85 }, 10, 6).tor(0.105 * b, 0.012, gold, { x: 0.02, y: 0.0, rx: HP2, sz: 0.9 }, 4, 14);       // a small dark guard on her left shoulder
    // her face: amber eyes, crimson brows, a small sure smile
    for (const k of [-1, 1]) {
      eyeOn(H, k, skin, { iris: L.eye || '#e0581f', f: 1, lash: '#2a1216' }); browOn(H, k, hairS, 0.044, 0.012, 0.38, 0.12);
      H.sph(0.016, gold, { x: k * 0.268, y: 0.2, z: 0.04 }, 6, 4);       // gold studs in her ears
    }
    // her hair: crimson, swept to the side across her brow, locks down beside her face, and caught up high behind in a long tail
    hairCap(H, hair, Math.PI * 0.56, -0.36); H.sph(0.262, hair, { y: 0.32, z: -0.08, sy: 1.06, sz: 0.9, c2: hairH }, 12, 8);
    H.sph(0.13, hair, { x: 0.02, y: 0.475, z: 0.165, sx: 1.9, sy: 0.55, sz: 0.62, rz: 0.12, c2: hairH }, 10, 6);       // her fringe, swept to one side,
    for (const [x0, x1, y1, r] of [[-0.2, -0.235, 0.27, 0.05], [-0.13, -0.17, 0.355, 0.055], [-0.05, -0.1, 0.375, 0.055], [0.03, -0.03, 0.385, 0.05], [0.11, 0.06, 0.38, 0.05], [0.18, 0.15, 0.36, 0.045], [0.22, 0.235, 0.26, 0.045]])       // in pointed locks over her brow
      spikeOn(H, r, hair, [x0, 0.47, 0.2 - Math.abs(x0) * 0.25], [x1, y1, 0.262 - Math.abs(x1) * 0.28], { sz: 0.5, c2: hairS }, 5);
    for (const k of [-1, 1]) { spikeOn(H, 0.06, hair, [k * 0.23, 0.36, 0.1], [k * 0.27, -0.06, 0.13], { sz: 0.5, c2: hairS }, 5); spikeOn(H, 0.045, hair, [k * 0.2, 0.3, 0.17], [k * 0.22, 0.04, 0.2], { sz: 0.45, c2: hairS }, 5); }       // locks beside her face
    H.tor(0.07, 0.022, gold, { y: 0.56, z: -0.2, rx: 0.5, c2: gold2 }, 5, 12).sph(0.085, hair, { y: 0.56, z: -0.2, sy: 0.9 }, 8, 6);       // the tie: a ring of gold,
    for (const [x, rz, s] of [[0.05, -0.5, 1], [-0.05, 0.5, 1], [0, 0, 1.25]]) H.cone(0.035 * s, 0.17 * s, gold, { x, y: 0.62 + 0.03 * s, z: -0.22, rz, sz: 0.4, c2: gold2 }, 4);       // a flame of gold standing up from it
    gp('head', ember).oct(0.022, ember, { y: 0.565, z: -0.135, sy: 1.3, sz: 0.5, rx: 0.5 });
    R.nb('pony', 0, 0.56, -0.25, R.B.head);       // the tail: three lengths, swinging behind her
    { const seg = chainOf(R, 'pony', 1.02), r0 = 0.115;
      for (let i = 0; i < 3; i++) { const P = R.P(i ? 'pony' + i : 'pony'), u0 = i / 3, u1 = (i + 1) / 3, ra = r0 * (1 - u0 * 0.55), rb = r0 * (1 - u1 * 0.55);
        P.cyl(ra, rb, seg + 0.06, hair, { y: -seg / 2, sz: 0.85, c2: i ? hairS : hairH, sh: 0.82 }, 10);
        for (const k of [-1, 1]) P.cyl(ra * 0.6, rb * 0.5, seg + 0.02, i % 2 ? hairH : hairS, { x: k * ra * 0.6, y: -seg / 2, z: -0.03, sz: 0.8, rz: k * 0.06 }, 6); }
      R.P('pony').sph(0.13, hair, { y: -0.02, sy: 0.8, sz: 0.85, c2: hairH }, 10, 6);
      const q = R.P('pony2'); for (const [x, rz, ln] of [[-0.04, 0.28, 0.24], [0.04, -0.3, 0.22], [0, 0.02, 0.32]]) q.cone(0.04, ln, hairS, { x: x + Math.sin(rz) * ln * 0.4, y: -seg - ln / 2 + 0.03, rz: Math.PI + rz, sz: 0.55, c2: hair }, 5); }
    // the greatsword: a long grip bound in crimson, a gold guard of three flames, a broad dark blade with a hook near its foot, pale edges, and fire in the channel down its middle (wglow)
    const W = R.P('wpnR'), bl = L.blade || '#2c252d', edge = L.edge || '#e7ddd6';
    W.cyl(0.03, 0.03, 0.3, sash, { y: 0.03, c2: shade(sash, 0.25) }, 6).tor(0.032, 0.008, gold, { y: -0.05, rx: HP2 }, 4, 8).tor(0.032, 0.008, gold, { y: 0.08, rx: HP2 }, 4, 8).oct(0.05, gold, { y: -0.15, sy: 1.3, c2: gold2 });
    W.box(0.34, 0.06, 0.08, gold, { y: 0.2, c2: gold2 }).cone(0.035, 0.14, gold, { x: 0.18, y: 0.25, rz: -0.55, sz: 0.5 }, 4).cone(0.035, 0.14, gold, { x: -0.18, y: 0.25, rz: 0.55, sz: 0.5 }, 4).oct(0.04, gold, { y: 0.24, z: 0, sy: 1.4, sz: 0.6 });
    gp('wpnR', ember).oct(0.026, ember, { y: 0.22, z: 0.045, sy: 1.3, sz: 0.4 });
    W.box(0.17, 1.1, 0.034, bl, { y: 0.8, c2: shade(bl, 0.22), sh: 0.85 }).box(0.016, 1.08, 0.028, edge, { x: 0.09, y: 0.8, c2: shade(edge, 0.3), sh: 0.9 }).box(0.016, 1.0, 0.028, edge, { x: -0.09, y: 0.76, c2: shade(edge, 0.3), sh: 0.9 })
      .cone(0.12, 0.28, bl, { x: 0.02, y: 1.48, sz: 0.14, ry: 0, rz: -0.18, c2: edge }, 4)       // the tip, cut aslant
      .cone(0.05, 0.16, bl, { x: -0.11, y: 0.36, rz: 2.3, sz: 0.3, c2: edge }, 4).box(0.05, 0.05, 0.04, gold, { y: 0.29 });       // the hook at its foot
    glowParts(R, Gs);
    return { style: 'slash' };
  },
  rook(R, L) {
    baseBody(R, { body: L.body, trim: '#4a3624', skin: L.skin, sleeve: L.skin, fore: L.skin, glove: '#4a3624', pants: '#5a4630', boot: '#3a2d22' });
    const T = R.P('spine'), H = R.P('head'), b = R.b;
    T.strap(0.08, 0.6, 0.03, '#3a2a1c', { y: 0.27, z: 0.158 * b, rz: 0.7 }).sph(0.16, '#8d949c', { x: 0.39, y: 0.51, sy: 0.7 }).cone(0.05, 0.16, '#d9d2c4', { x: 0.42, y: 0.64 }, 5);
    R.P('hips').cyl(0.2 * b, 0.275 * b, 0.24, '#6a5238', { y: -0.1, sz: 0.85, c2: '#8a6e4c' }, 10);
    for (const s of ['L', 'R']) { R.P('fore' + s).cyl(0.082 * b, 0.074 * b, 0.15, '#4a3624', { y: -0.15 }, 8); R.P('shin' + s).cyl(0.105 * b, 0.1 * b, 0.08, L.hair, { y: -0.03 }, 8); }
    H.sph(0.175, L.hair, { y: 0.13, z: 0.15, sx: 1.15, sy: 1.1, sz: 0.85 }).cone(0.1, 0.2, L.hair, { y: -0.02, z: 0.17, rx: Math.PI }, 6).box(0.22, 0.055, 0.07, L.hair, { y: 0.225, z: 0.25 });
    for (const k of [-1, 1]) { H.box(0.1, 0.035, 0.05, L.hair, { x: k * 0.1, y: 0.39, z: 0.235, rz: -k * 0.25 }); H.sph(0.055, L.skin, { x: k * 0.27, y: 0.3 }, 6, 5); }
    R.P('wpnR').cyl(0.036, 0.042, 1.12, '#5a4630', { y: 0.3 }, 6).box(0.42, 0.28, 0.28, L.metal || '#8d949c', { y: 0.84, c2: shade(L.metal || '#8d949c', 0.32) }).box(0.07, 0.31, 0.31, L.trim, { x: 0.15, y: 0.84 }).box(0.07, 0.31, 0.31, L.trim, { x: -0.15, y: 0.84 }).cone(0.07, 0.16, '#d9d2c4', { y: 1.06 }, 5);
    return { style: 'smash2' };
  },
  vex(R, L) {
    const belt = L.belt || '#5a4a7a';
    baseBody(R, { body: L.body, trim: belt, skin: '#1b1823', sleeve: L.body, fore: L.fore || '#272238', glove: L.fore ? shade(L.fore, -0.3) : '#1d1a2b', pants: '#262233', boot: '#1d1a2b', noEyes: true });
    const T = R.P('spine'), H = R.P('head');
    T.oct(0.065, L.trim, { y: 0.33, z: 0.16, sz: 0.4 }).cyl(0.185, 0.185, 0.04, belt, { y: 0.14, sz: 0.8, rz: 0.22 }, 10);
    for (const k of [-1, 1]) T.cone(0.075, 0.22, shade(L.body, 0.28), { x: k * 0.31, y: 0.56, rz: -k * 0.9 }, 5);
    H.add(hoodGeo(), L.cape, { sh: 0.8 }).sph(0.22, '#15131d', { y: 0.24, z: 0.1, sy: 0.62, sz: 0.9 });
    T.tor(0.2, 0.055, L.cape, { y: 0.52, rx: HP2, sz: 0.85, sy: 1.0, c2: shade(L.cape, 0.12) }, 8, 20);       // the foot of his hood, about his shoulders
    for (const k of [-1, 1]) { const e = glowPart(R, 'head', new THREE.SphereGeometry(0.036, 12, 8), L.trim, k * 0.098, 0.325, 0.27); e.scale.set(1.3, 0.5, 0.5); e.rotation.z = k * 0.32; }
    strip(R, 'cape', 0.12, 0.64, 0.02, shade(L.trim, -0.4), { x: -0.1, rz: 0.12 }); strip(R, 'cape', 0.12, 0.5, 0.02, shade(L.trim, -0.52), { x: 0.1, rz: -0.14 });
    if (L.crescent) for (const s of ['L', 'R']) R.P('wpn' + s).cyl(0.024, 0.024, 0.2, '#1d1a2b', { y: 0.02 }, 6).sph(0.04, L.trim, { y: -0.1 }, 6, 5)       // sickle moons instead of daggers
      .tor(0.25, 0.05, L.blade || '#dcd5ee', { x: 0.2, y: 0.32, sz: 0.3, rz: 1.25, c2: '#ffffff', sh: 0.85 }, 4, 12, Math.PI * 0.95).cone(0.05, 0.16, '#ffffff', { x: 0.45, y: 0.41, rz: -1.9, sz: 0.3 }, 4);
    else for (const s of ['L', 'R']) R.P('wpn' + s).cyl(0.023, 0.023, 0.14, '#1d1a2b', {}, 6).box(0.14, 0.032, 0.05, L.trim, { y: 0.08 }).box(0.066, 0.38, 0.022, L.blade || '#dcd5ee', { y: 0.28, c2: '#ffffff', sh: 0.9 }).cone(0.047, 0.11, '#f1ecff', { y: 0.525, sz: 0.3, ry: Math.PI / 4 }, 4);
    return { style: 'dual', wl: -HP2 };
  },
  tavi(R, L) {       // a desert runner: wrapped head, his veil pulled down under his chin, sleeveless tunic, a short cloak off one shoulder, a bladed ring in each hand
    const wrap = L.wrap || '#efe4cc', sash = L.sash || '#c2452d', gold = L.trim, cloak = L.cape, b = R.b, steel = L.blade || '#e9f1f4', lea = '#3a2a1c';
    baseBody(R, { body: L.body, trim: sash, skin: L.skin, sleeve: L.skin, fore: wrap, glove: '#2a2320', pants: L.pants || '#3b3229', boot: L.boot || '#2a2320' });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    T.strap(0.07, 0.5, 0.03, lea, { y: 0.28, z: 0.158 * b, rz: -0.72 }).strap(0.07, 0.5, 0.03, lea, { y: 0.28, z: -0.158 * b, rz: 0.72 }).oct(0.05, gold, { x: 0.02, y: 0.3, z: 0.178 * b, sz: 0.4 })       // a strap across the chest
      .tor(0.125, 0.03, gold, { y: 0.5, rx: HP2 }, 5, 10)
      .sph(0.175, cloak, { x: 0.3 * b, y: 0.5, sy: 0.62, sz: 0.95, c2: shade(cloak, 0.25), sh: 0.8 }, 8, 6)       // the cloak gathered on the left shoulder
      .sph(0.135, gold, { x: -0.31 * b, y: 0.52, sy: 0.6, c2: shade(gold, 0.4), sh: 0.8 }, 8, 6).cone(0.05, 0.13, gold, { x: -0.36 * b, y: 0.6, rz: 0.5 }, 5);       // a bronze guard on the right
    Hp.cyl(0.19 * b, 0.262 * b, 0.21, L.body, { y: -0.09, sz: 0.84, c2: shade(L.body, 0.16) }, 10).cyl(0.205 * b, 0.205 * b, 0.1, sash, { y: 0.03, sz: 0.82, c2: shade(sash, 0.25) }, 10).sph(0.07, sash, { x: 0.15, y: 0.02, z: 0.1, sy: 0.8 }, 6, 5);
    for (const s of ['L', 'R']) {
      R.P('leg' + s).cyl(0.136 * b, 0.118 * b, 0.3, L.pants || '#3b3229', { y: -0.2 }, 8);       // loose trousers, bound at the shin
      R.P('shin' + s).cyl(0.104 * b, 0.1 * b, 0.05, wrap, { y: -0.03 }, 8).cyl(0.097 * b, 0.094 * b, 0.05, wrap, { y: -0.11 }, 8);
      R.P('arm' + s).cyl(0.088 * b, 0.088 * b, 0.04, gold, { y: -0.12 }, 8);
      R.P('fore' + s).cyl(0.075 * b, 0.075 * b, 0.035, gold, { y: -0.03 }, 8).cyl(0.07 * b, 0.07 * b, 0.03, lea, { y: -0.21 }, 8);
    }
    if (L.comet) {       // the star-runner: a deep hood edged with light, the same veil under his chin, eyes alight
      H.dome(0.318, wrap, { y: 0.31, z: -0.02, rx: -0.3, c2: shade(wrap, 0.3), sh: 0.8 }, Math.PI * 0.58).cone(0.2, 0.42, wrap, { y: 0.5, z: -0.27, rx: -1.25, c2: shade(wrap, 0.25) }, 8).tor(0.265, 0.022, gold, { y: 0.4, z: 0.07, rx: 0.42 }, 4, 18, Math.PI).oct(0.05, '#ffffff', { y: 0.585, z: 0.2, sz: 0.5 })
        .tor(0.165, 0.062, shade(L.body, -0.3), { y: 0.055, z: 0.03, rx: HP2 + 0.16, sz: 1.25, c2: shade(L.body, 0.2), sh: 0.8 }, 7, 16);
      for (const k of [-1, 1]) glowPart(R, 'head', new THREE.SphereGeometry(0.036, 8, 6), gold, k * 0.1, 0.315, 0.252, 0.35);
    } else {
      // the head: a wound turban with a jewel, dark brows, a veil, pulled down under his chin
      H.dome(0.3, wrap, { y: 0.34, rx: -0.14, c2: shade(wrap, 0.18), sh: 0.8 }, Math.PI * 0.5)
        .tor(0.262, 0.075, wrap, { y: 0.46, rx: HP2 - 0.12, c2: shade(wrap, 0.2), sh: 0.75 }, 6, 14).tor(0.225, 0.07, shade(wrap, -0.1), { y: 0.535, rx: HP2 + 0.16, c2: wrap, sh: 0.75 }, 6, 12).sph(0.15, wrap, { y: 0.6, z: -0.03, sy: 0.6 }, 8, 6)
        .oct(0.052, L.glow || gold, { y: 0.47, z: 0.325, sz: 0.5 }).cone(0.03, 0.12, gold, { y: 0.56, z: 0.31, rx: -0.2 }, 4)
        .tor(0.165, 0.062, shade(L.body, -0.25), { y: 0.055, z: 0.03, rx: HP2 + 0.16, sz: 1.25, c2: shade(L.body, 0.05), sh: 0.8 }, 7, 16);
      for (const k of [-1, 1]) H.box(0.095, 0.026, 0.03, L.hair, { x: k * 0.1, y: 0.372, z: 0.243, rz: -k * 0.22 }).sph(0.05, L.hair, { x: k * 0.255, y: 0.28, z: 0.05, sy: 1.5 }, 6, 5);
      R.nb('wtail', -0.12, 0.44, -0.25, R.B.head);       // the loose end of the turban, down the back
      strip(R, 'wtail', 0.12, 0.5, 0.03, wrap, { c2: shade(wrap, 0.25), sh: 0.7 }); strip(R, 'wtail', 0.1, 0.14, 0.028, shade(wrap, -0.12), { y0: 0.49 });
    }
    R.nb('tails', -0.12, -0.02, -0.14, R.B.hips);       // the sash ends, streaming behind
    strip(R, 'tails', 0.13, 0.52, 0.024, sash, { c2: shade(sash, 0.3), sh: 0.7 }); strip(R, 'tails', 0.1, 0.38, 0.022, shade(sash, -0.2), { x: 0.16, rz: 0.12, c2: sash, sh: 0.75 });
    capeGeo(R, 0.3, 0.52, cloak, 0.12); { const [Q, y] = onStrip(R, 'cape', 0.5); Q.box(0.3, 0.035, 0.04, gold, { x: 0.12, y }); }
    for (const s of ['L', 'R']) {       // ring blades: held by a bar across the middle, three teeth on the rim
      const Wp = R.P('wpn' + s);
      Wp.cyl(0.02, 0.02, 0.4, lea, { y: 0.06 }, 6).tor(0.215, 0.03, steel, { y: 0.06, sz: 0.42, c2: '#ffffff', sh: 0.9 }, 5, 20).tor(0.215, 0.014, gold, { y: 0.06, sz: 0.9 }, 4, 20);
      for (let i = 0; i < 3; i++) { const a = HP2 + i * TAU / 3; Wp.cone(0.05, 0.15, steel, { x: Math.cos(a) * 0.29, y: 0.06 + Math.sin(a) * 0.29, rz: a - HP2, sz: 0.3, c2: '#ffffff' }, 4); }
      if (L.comet) { Wp.oct(0.17, steel, { y: 0.06, sx: 0.22, sz: 0.16, c2: '#ffffff' }).oct(0.17, steel, { y: 0.06, sy: 0.22, sz: 0.16, c2: '#ffffff' }); glowPart(R, 'wpn' + s, new THREE.OctahedronGeometry(0.05, 0), L.acc || gold, 0, 0.06, 0, 0.5); }       // a four-point star set in each ring
    }
    return { style: 'fans' };
  },
  kiri(R, L) {       // the Eclipse Weaver, in two forms on the one rig (formOn): the Mystic Mage (0), silver-haired and pointed of ear, in violet and gold, a dark orb ringed with light over one palm and a crystal turning by the other, butterflies of light about her; and the Abyssal Assassin (1), grey of skin and horned, in black plate cracked with light, a curved blade of it down each forearm, claws, and a spined tail
    const b = R.b, gold = L.trim, gold2 = shade(gold, 0.35), V0 = L.heron, V1 = L.tiger;
    formOn(R, 0, (m, gp) => {
      const robe = L.body, robe2 = shade(robe, 0.2), deep = L.under || shade(robe, -0.42), skin = L.skin, hair = L.hair, hairS = shade(hair, -0.28), boot = L.boot, gem = L.glow;
      baseBody(R, { body: robe, body2: robe2, trim: gold, skin, sleeve: robe, fore: robe, glove: skin, pants: boot, boot, noEyes: true });
      const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
      bustOn(R, robe, { r: 0.106, z: 0.1, c2: robe2 });
      neckV(R, skin, { w: 0.058, h: 0.13, y: 0.44, z: 0.15 });
      T.cone(0.08, 0.15, gold, { y: 0.215, z: 0.112, rx: Math.PI, sz: 0.22, c2: gold2 }, 4).cone(0.06, 0.11, deep, { y: 0.222, z: 0.118, rx: Math.PI, sz: 0.2 }, 4);       // a gold point under her breast, dark within,
      gp('spine', gem).oct(0.024, gem, { y: 0.24, z: 0.135, sy: 1.5, sz: 0.5 });       // a violet stone set in it,
      for (const k of [-1, 1]) T.box(0.016, 0.21, 0.016, gold, { x: k * 0.112, y: 0.37, z: 0.118, rz: k * 0.3, rx: -0.15, c2: gold2 });       // gold down either side of her bodice
      T.tor(0.112, 0.022, gold, { y: 0.555, rx: HP2, rz: 2.41, c2: gold2 }, 5, 12, 4.6);       // a high collar, open at her throat,
      for (const k of [-1, 1]) T.cone(0.05, 0.17, robe, { x: k * 0.13, y: 0.62, z: 0.02, rz: -k * 0.38, rx: 0.1, sz: 0.45, c2: gold }, 4).cone(0.045, 0.15, robe, { x: k * 0.11, y: 0.61, z: -0.085, rz: -k * 0.3, rx: -0.2, sz: 0.45, c2: gold }, 4);
      T.oct(0.036, gold, { y: 0.478, z: 0.122, sy: 1.3, sz: 0.5, c2: gold2 }); gp('spine', gem).oct(0.02, gem, { y: 0.478, z: 0.137, sy: 1.4, sz: 0.5 });       // a stone at the collar,
      T.cone(0.065, 0.11, gold, { y: -0.005, z: 0.128, rx: Math.PI, sz: 0.25, c2: gold2 }, 4); gp('spine', gem).oct(0.02, gem, { y: 0.0, z: 0.142, sy: 1.4, sz: 0.5 });       // and one at her belt
      Hp.cyl(0.152 * b, 0.19 * b, 0.13, robe, { y: -0.025, sz: 0.84, c2: robe2 }, 12);       // about her hips,
      Hp.box(0.15, 0.4, 0.02, deep, { y: -0.21, z: 0.16 * b + 0.02, rx: -0.2, c2: shade(deep, 0.3), sh: 0.8 }).cone(0.075, 0.12, deep, { y: -0.45, z: 0.16 * b + 0.07, rx: Math.PI - 0.2, sz: 0.13 }, 4);       // a dark panel to her knees before her, pointed,
      for (const k of [-1, 1]) Hp.box(0.016, 0.4, 0.024, gold, { x: k * 0.075, y: -0.21, z: 0.16 * b + 0.024, rx: -0.2, c2: gold2 });       // edged in gold
      gp('hips', gem).oct(0.02, gem, { y: -0.3, z: 0.16 * b + 0.06, rx: -0.2, sy: 1.5, sz: 0.5 });
      for (const [s, k] of [['L', 1], ['R', -1]]) {
        const A = R.P('arm' + s), Fo = R.P('fore' + s), Lg = R.P('leg' + s), Sh = R.P('shin' + s);
        A.sph(0.118, gold, { x: k * 0.02, y: 0.0, sx: 1.22, sy: 0.34, sz: 1.1, c2: gold2 }, 10, 4).sph(0.114, robe, { x: k * 0.02, y: 0.035, sx: 1.2, sy: 0.62, sz: 1.06, c2: robe2, sh: 0.85 }, 10, 6);       // a pauldron of two plates on each shoulder, gold at their edges,
        A.sph(0.105, gold, { x: k * 0.05, y: -0.058, sx: 1.16, sy: 0.3, sz: 1.04, rz: -k * 0.5 }, 10, 4).sph(0.1, robe, { x: k * 0.052, y: -0.04, sx: 1.12, sy: 0.5, sz: 1.0, rz: -k * 0.5, c2: robe2 }, 10, 5);
        A.cone(0.05, 0.22, robe, { x: k * 0.11, y: 0.12, z: -0.01, rz: -k * 0.72, sz: 0.32, c2: gold }, 4).tor(0.034, 0.008, gold, { x: k * 0.128, y: 0.01, z: 0.05, ry: k * 0.8 }, 4, 10);       // swept up to a point, a curl of gold on its face
        A.tor(0.066, 0.01, gold, { y: -0.245, rx: HP2 }, 4, 12);
        Fo.cyl(0.066, 0.058, 0.17, robe2, { y: -0.15, c2: shade(robe2, 0.12) }, 8).tor(0.064, 0.011, gold, { y: -0.07, rx: HP2 }, 4, 12).tor(0.058, 0.012, gold, { y: -0.235, rx: HP2 }, 4, 12)       // her cuffs, gold-banded,
          .cone(0.03, 0.1, gold, { x: k * 0.06, y: -0.15, rz: k * HP2, sz: 0.3 }, 4);
        Lg.cyl(0.106, 0.098, 0.13, skin, { y: -0.075, c2: shade(skin, 0.05) }, 10).tor(0.1, 0.012, gold, { y: -0.142, rx: HP2 }, 4, 12).cone(0.04, 0.085, gold, { y: -0.17, z: 0.092, rx: Math.PI, sz: 0.3, c2: gold2 }, 4);       // bare above her boots, gold at their tops
        Lg.box(0.2, 0.64, 0.018, robe, { x: k * 0.135, y: -0.3, z: -0.01, ry: k * 1.25, rz: k * 0.08, c2: robe2, sh: 0.72 }).box(0.022, 0.64, 0.024, gold, { x: k * 0.17, y: -0.3, z: 0.075, ry: k * 1.25, rz: k * 0.08, c2: gold2 });       // the long skirts of her coat, at her sides, gold at their front edge
        Sh.oct(0.048, gold, { y: -0.02, z: 0.072, sy: 1.3, sz: 0.55, c2: gold2 }); gp('shin' + s, gem).oct(0.016, gem, { y: -0.02, z: 0.096, sy: 1.4, sz: 0.5 });       // her knees,
        Sh.cone(0.028, 0.1, boot, { y: -0.39, z: -0.075 }, 5).cone(0.062, 0.13, boot, { y: -0.375, z: 0.225, rx: HP2, sz: 0.55 }, 5).cone(0.04, 0.06, gold, { y: -0.373, z: 0.27, rx: HP2, sz: 0.55 }, 5);       // a heel, a pointed toe tipped in gold
      }
      strip(R, 'cape', 0.42, 0.82, 0.024, robe, { y0: 0.44, c2: robe2, sh: 0.68 }); { const q = onStrip(R, 'cape', 1.24); q[0].box(0.44, 0.03, 0.034, gold, { y: q[1] }); const w = onStrip(R, 'cape', 0.86); w[0].cone(0.05, 0.12, gold, { y: w[1] - 0.05, z: -0.018, rx: Math.PI, sz: 0.2 }, 4); }
      // her face: violet eyes, a small mouth; long pointed ears, a stone hung from each
      for (const k of [-1, 1]) {
        eyeOn(H, k, skin, { iris: gem, glow: gp('head', gem), f: 1, lash: '#2b1e3a' }); browOn(H, k, shade(hair, -0.5), 0.042, 0.009, 0.377, 0.14);
        H.cone(0.042, 0.22, skin, { x: k * 0.28, y: 0.35, z: -0.03, rz: -k * 1.02, rx: -0.28, sz: 0.4, c2: shade(skin, -0.06) }, 4);
        gp('head', gem).oct(0.024, gem, { x: k * 0.262, y: 0.18, z: 0.02, sy: 1.9 });
      }
      mouthOn(H, skin, { y: 0.182, w: 0.038, c: 0.005, k: 0.005, t: 0.006, lip: '#c06a7c', lt: 0.013 });       // (a quiet smile that knows more than you)
      // her hair: silver, parted, falling past her shoulders before and down her back to her thighs
      hairCap(H, hair, Math.PI * 0.53, -0.42);
      H.sph(0.256, hair, { y: 0.28, z: -0.07, sy: 1.1, sz: 0.86, c2: shade(hair, 0.12) }, 12, 8);
      for (const k of [-1, 1]) {
        H.sph(0.12, hair, { x: k * 0.1, y: 0.45, z: 0.165, sx: 1.25, sy: 0.34, sz: 0.8, rz: k * 0.3, c2: shade(hair, 0.15) }, 8, 6);       // parted at the middle, swept to either side,
        H.root([[k * 0.17, 0.46, 0.17], [k * 0.25, 0.32, 0.15], [k * 0.27, 0.1, 0.1], [k * 0.23, -0.2, 0.11]], 0.042, 0.01, hairS, { c2: hair, sh: 0.85 }, 6, 12);       // a lock before each ear down over her breast,
        H.root([[k * 0.22, 0.44, 0.06], [k * 0.3, 0.24, 0.02], [k * 0.31, -0.02, -0.03], [k * 0.27, -0.3, -0.05]], 0.06, 0.012, hairS, { c2: hair, sh: 0.85 }, 6, 12);       // more behind it
      }
      H.sph(0.2, hair, { y: 0.08, z: -0.16, sx: 1.2, sy: 1.25, sz: 0.62, c2: shade(hair, 0.1) }, 10, 8);       // down the back of her head,
      R.nb('pony', 0, 0.52, -0.15, R.B.spine);       // and on down her back to her thighs
      strip(R, 'pony', 0.42, 0.82, 0.05, hairS, { c2: hair, sh: 0.8 });
      for (const k of [-1, 1]) strip(R, 'pony', 0.2, 0.9, 0.04, hairS, { x: k * 0.15, rz: k * 0.06, z: -0.012, c2: shade(hair, 0.08), sh: 0.8 });
      { const q = onStrip(R, 'pony', 0.82); for (const x of [-0.16, 0, 0.16]) q[0].cone(0.075, 0.15, hairS, { x, y: q[1] - 0.06, rx: Math.PI, sz: 0.45 }, 5); }
      // a gold circlet, a stone at her brow, and wings of it at her temples
      H.tor(0.248, 0.011, gold, { y: 0.43, rx: HP2 + 0.14, c2: gold2 }, 4, 24).oct(0.034, gold, { y: 0.415, z: 0.262, sy: 1.5, sz: 0.4, c2: gold2 });
      gp('head', gem).oct(0.02, gem, { y: 0.418, z: 0.274, sy: 1.6, sz: 0.5 });
      for (const k of [-1, 1]) H.cone(0.03, 0.15, gold, { x: k * 0.215, y: 0.5, z: 0.08, rz: -k * 0.45, rx: -0.8, sz: 0.3, c2: gold2 }, 4).cone(0.024, 0.11, gold, { x: k * 0.245, y: 0.45, z: 0.05, rz: -k * 0.9, rx: -0.7, sz: 0.3, c2: gold2 }, 4);
      // the orb over her right palm: dark, ringed with light, two smaller ones going round it
      R.nb('korb', 0, -0.05, 0.2, R.B.handR); R.nb('korb2', 0, 0, 0, R.B.korb);
      R.P('korb').sph(0.098, '#1a1030', { c2: '#3b2466', sh: 0.75 }, 12, 10);
      gp('korb', V0).tor(0.16, 0.008, V0, { rx: HP2 + 0.4, rz: 0.25 }, 4, 30); gp('korb', '#efe2ff').tor(0.122, 0.0045, '#fff', { rx: HP2 - 0.55, ry: 0.7 }, 3, 26);
      R.B.korb.add(halo(V0, 0.62, 0.75));
      for (const a of [0, 2.6]) { R.P('korb2').sph(0.026, '#1a1030', { x: Math.cos(a) * 0.22, y: Math.sin(a) * 0.05, z: Math.sin(a) * 0.22, c2: '#3b2466' }, 6, 5); gp('korb2', V0).tor(0.03, 0.004, V0, { x: Math.cos(a) * 0.22, y: Math.sin(a) * 0.05, z: Math.sin(a) * 0.22, rx: HP2 }, 3, 10); }
      // the crystal by her left hand, in a broken ring
      R.nb('kcrys', 0.15, -0.12, 0.05, R.B.handL);
      gp('kcrys', L.crystal || '#c9a8ff').oct(0.07, '#fff', { sx: 0.55, sy: 1.55, sz: 0.55 }); gp('kcrys', '#ffffff').oct(0.03, '#fff', { sx: 0.6, sy: 1.6, sz: 0.6 });
      for (let i = 0; i < 3; i++) gp('kcrys', V0).tor(0.12, 0.006, V0, { rx: HP2 + 0.25, rz: i * 2.1 }, 3, 8, 1.4);
      for (const k of [-1, 1]) gp('kcrys', L.crystal || '#c9a8ff').oct(0.022, '#fff', { x: k * 0.075, y: -0.1, sy: 1.6, rz: k * 0.4 });
      R.B.kcrys.add(halo(V0, 0.5, 0.7));
      // butterflies of light about her (they fly: animHero)
      R.nb('kbf', 0, 0, 0, R.B.body);
      for (let i = 0; i < 3; i++) { const bn = 'kbf' + i, c = i === 1 ? (L.bfly2 || '#9fdcff') : (L.bfly || '#d8b8ff'); R.nb(bn, 0, 1.3, 0, R.B.kbf); gp(bn, '#ffffff').cyl(0.006, 0.004, 0.05, '#fff', { rx: HP2 }, 4);
        for (const [w, k] of [['L', 1], ['R', -1]]) { const wn = bn + w; R.nb(wn, 0, 0, 0, R.B[bn]); gp(wn, c).add(wingGeo(k, 1.1), '#fff'); }
        R.B[bn].add(halo(c, 0.32, 0.6)); }
      R.nb('veil', 0, 0.44, -0.17, R.B.spine);       // a shawl of something like light across her back, hanging at her sides (see-through: below)
      for (const k of [-1, 1]) { strip(R, 'veil', 0.34, 1.04, 0.012, shade(L.shawl || '#c7b2f2', -0.15), { x: k * 0.27, rz: k * 0.3, c2: L.shawl || '#c7b2f2', sh: 1 }); const q = onStrip(R, 'veil', 0.99); q[0].box(0.34, 0.05, 0.016, gem, { x: k * (0.27 + Math.sin(0.3) * (0.99 - q[1] * 0 - 0.52)), y: q[1], rz: k * 0.3 }); }
    });
    formOn(R, 1, (m, gp) => {
      const plate = L.plate || '#2a2833', plate2 = shade(plate, 0.07), edge = shade(plate, 0.15), under = L.under1 || '#4a1f33', skin = L.skin1 || '#75688a', hair = L.hair1 || '#1b1526', hairH = L.hair1b || '#3b2a5a', horn = L.horn || '#4a3d4a', G1 = V1, blade = L.blade || V1, bladeHi = shade(blade, 0.6);
      baseBody(R, { body: plate, body2: plate2, trim: plate2, skin, sleeve: under, fore: plate, glove: plate, pants: under, boot: plate, noEyes: true });
      const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), g = c => gp('spine', c);
      bustOn(R, plate, { r: 0.104, z: 0.1, c2: edge, k: 0.35 });
      neckV(R, skin, { w: 0.06, h: 0.14, y: 0.445, z: 0.15 });
      T.cone(0.05, 0.13, plate2, { y: 0.255, z: 0.118, rx: Math.PI, sz: 0.3, c2: edge }, 4); g(G1).oct(0.026, G1, { y: 0.262, z: 0.136, sy: 1.6, sz: 0.5 });       // a stone of light under her breast, in a setting of black spines
      for (const k of [-1, 1]) { T.cone(0.022, 0.1, plate2, { x: k * 0.045, y: 0.27, z: 0.125, rz: k * 0.9, sz: 0.5 }, 4); g(G1).box(0.008, 0.13, 0.008, G1, { x: k * 0.035, y: 0.16, z: 0.106, rz: -k * 0.45 }).box(0.007, 0.08, 0.007, G1, { x: k * 0.08, y: 0.1, z: 0.1, rz: k * 0.6 }); }       // light running from it in cracks
      T.box(0.11, 0.045, 0.022, plate2, { y: 0.135, z: 0.098, c2: edge }).box(0.1, 0.045, 0.022, plate2, { y: 0.082, z: 0.1, c2: edge });       // her belly in plates
      for (const k of [-1, 1]) { spikeG(T, g(G1), 0.03, 0.2, plate2, edge, k * 0.1, 0.6, 0.03, -0.1, -k * 0.35); spikeG(T, null, 0.026, 0.16, plate2, edge, k * 0.08, 0.6, -0.09, -0.4, -k * 0.25); }       // spines standing at her collar
      Hp.cone(0.085, 0.17, plate2, { y: -0.04, z: 0.15 * b + 0.02, rx: Math.PI - 0.15, sz: 0.25, c2: edge }, 4); gp('hips', G1).box(0.008, 0.11, 0.008, G1, { y: -0.03, z: 0.15 * b + 0.04, rx: -0.15 });
      for (const k of [-1, 1]) { Hp.box(0.12, 0.17, 0.024, plate, { x: k * 0.155, y: -0.07, z: 0.03, ry: k * 1.25, rz: k * 0.28, c2: edge }); spikeG(Hp, gp('hips', G1), 0.022, 0.12, plate2, edge, k * 0.2, -0.17, 0.03, 0, -k * 2.6); }       // plates at her hips, a spine down from each
      for (const [s, k] of [['L', 1], ['R', -1]]) {
        const A = R.P('arm' + s), Fo = R.P('fore' + s), Hn = R.P('hand' + s), Lg = R.P('leg' + s), Sh = R.P('shin' + s), gA = gp('arm' + s, G1), gF = gp('fore' + s, blade);
        A.sph(0.13, plate, { x: k * 0.03, y: 0.03, sx: 1.3, sy: 0.55, sz: 1.15, rz: -k * 0.2, c2: edge, sh: 0.8 }, 8, 5).sph(0.104, plate, { x: k * 0.055, y: -0.055, sx: 1.18, sy: 0.5, sz: 1.02, rz: -k * 0.55, c2: plate2 }, 10, 5);       // pauldrons of black plate,
        spikeG(A, gA, 0.042, 0.27, plate2, edge, k * 0.05, 0.2, -0.02, -0.1, -k * 0.32); spikeG(A, gA, 0.032, 0.19, plate2, edge, k * 0.14, 0.12, 0.05, 0.25, -k * 0.95); spikeG(A, gA, 0.03, 0.17, plate2, edge, k * 0.1, 0.11, -0.09, -0.45, -k * 0.7); spikeG(A, null, 0.028, 0.15, plate2, edge, k * 0.16, 0.0, 0.0, 0.1, -k * 1.45); spikeG(A, null, 0.026, 0.13, plate2, edge, k * 0.14, -0.06, 0.07, 0.6, -k * 1.6);       // three spines each, lit at their points,
        gA.box(0.008, 0.09, 0.008, G1, { x: k * 0.1, y: 0.02, z: 0.1, rz: k * 0.7 }).box(0.007, 0.07, 0.007, G1, { x: k * 0.06, y: -0.13, z: 0.065, rz: -k * 0.3 });       // and cracked with light
        Fo.cyl(0.072, 0.064, 0.2, plate, { y: -0.13, c2: edge }, 8).tor(0.068, 0.012, plate2, { y: -0.03, rx: HP2 }, 4, 10);       // a bracer,
        for (let i = 0; i < 3; i++) spikeG(Fo, null, 0.018, 0.1, plate2, edge, k * 0.06, -0.06 - i * 0.065, -0.03, -1.2, -k * 1.0);
        gF.add(bladeGeo([[k * 0.045, 0.0, -0.02], [k * 0.085, -0.24, -0.03], [k * 0.15, -0.5, -0.03], [k * 0.29, -0.7, -0.01], [k * 0.47, -0.78, 0.01]], 0.085, 0.016, [0, 0, 1], -k, 16), '#fff');       // and down from it, past her hand, a curved blade of light
        gp('fore' + s, bladeHi).add(bladeGeo([[k * 0.05, -0.03, -0.02], [k * 0.088, -0.25, -0.03], [k * 0.152, -0.5, -0.03], [k * 0.29, -0.69, -0.01], [k * 0.44, -0.76, 0.01]], 0.022, 0.022, [0, 0, 1], -k, 16), '#fff');
        for (const [x, y] of [[0.12, -0.45], [0.3, -0.68]]) { const h = halo(blade, 0.42, 0.5); h.position.set(k * x, y, -0.02); R.B[m('fore' + s)].add(h); }
        for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.024, c = [[x, -0.035, 0.03], [x * 1.15, -0.09, 0.055], [x * 1.25, -0.135, 0.075]];       // four clawed fingers and a thumb
          Hn.root(c, 0.016, 0.012, plate, { c2: plate2 }, 5, 4); gp('hand' + s, G1).root([c[2], [x * 1.3, -0.17, 0.08], [x * 1.3, -0.2, 0.06]], 0.011, 0, '#fff', {}, 4, 4); }
        Hn.root([[k * 0.04, -0.02, 0.03], [k * 0.07, -0.06, 0.06], [k * 0.07, -0.1, 0.08]], 0.016, 0.01, plate, {}, 5, 4);
        Lg.box(0.075, 0.24, 0.11, plate, { x: k * 0.075, y: -0.17, rz: k * 0.08, c2: edge }); gp('leg' + s, G1).box(0.008, 0.16, 0.008, G1, { x: k * 0.02, y: -0.17, z: 0.092, rz: k * 0.25 });       // plate at her thighs, light in the cracks of them
        Sh.sph(0.062, plate2, { y: -0.01, z: 0.045, sz: 0.9, c2: edge }, 8, 6); spikeG(Sh, gp('shin' + s, G1), 0.03, 0.15, plate2, edge, 0, 0.02, 0.1, 1.0, 0);       // a spined knee,
        Sh.box(0.05, 0.26, 0.04, plate2, { y: -0.17, z: 0.075, c2: edge }); for (let i = 0; i < 2; i++) spikeG(Sh, null, 0.02, 0.11, plate2, edge, 0, -0.1 - i * 0.1, -0.08, -2.1, 0);       // a ridge down her shin, spines at her calf,
        for (const x of [-0.045, 0, 0.045]) Sh.root([[x, -0.37, 0.17], [x * 1.2, -0.38, 0.25], [x * 1.3, -0.41, 0.3], [x * 1.3, -0.45, 0.31]], 0.028, 0.002, plate2, { c2: edge }, 5, 6);       // and talons for feet
        Sh.cone(0.025, 0.13, plate2, { y: -0.4, z: -0.1, rx: -2.2 }, 4);
      }
      R.nb('ktb', 0, 0.02, -0.13, R.B.hips); R.B.ktb.rotation.x = 0.85; R.nb('wtail', 0, 0, 0, R.B.ktb);       // the tail: a chain of three, spined along its back
      { const seg = chainOf(R, 'wtail', 0.99), r0 = 0.068;
        for (let i = 0; i < 3; i++) { const P = R.P(i ? 'wtail' + i : 'wtail'), u0 = i / 3, u1 = (i + 1) / 3, ra = r0 * (1 - u0 * 0.82), rb = r0 * (1 - u1 * 0.82);
          P.cyl(ra, rb, seg + 0.03, plate, { y: -seg / 2, c2: edge, sh: 0.85 }, 8).tor((ra + rb) / 2 + 0.004, 0.012, plate2, { y: -seg * 0.5, rx: HP2 }, 4, 10);
          for (let j = 0; j < 2; j++) spikeG(P, null, 0.022 * (1 - u0 * 0.5), 0.1 * (1 - u0 * 0.45), plate2, edge, 0, -seg * (0.25 + j * 0.5), -(ra + rb) / 2, -2.0, 0, 4); }
        spikeG(R.P('wtail2'), gp('wtail2', G1), 0.026, 0.2, plate2, edge, 0, -seg - 0.06, 0, Math.PI, 0); }
      // her face: eyes alight, a dark mouth, brows drawn down; ears pointed; light in a crack on either cheek
      for (const k of [-1, 1]) {
        gp('head', G1).sph(0.03, G1, { x: k * 0.098, y: 0.315, z: 0.238, sx: 1.45, sy: 0.7, sz: 0.45 }, 8, 5); { const h = halo(G1, 0.22, 0.85); h.position.set(k * 0.1, 0.315, 0.26); R.B[m('head')].add(h); }
        H.box(0.09, 0.02, 0.022, hair, { x: k * 0.098, y: 0.368, z: 0.245, rz: k * 0.3 });
        H.cone(0.042, 0.22, skin, { x: k * 0.28, y: 0.35, z: -0.03, rz: -k * 1.02, rx: -0.28, sz: 0.4, c2: shade(skin, -0.1) }, 4);
        gp('head', G1).box(0.007, 0.07, 0.007, G1, { x: k * 0.135, y: 0.24, z: 0.222, rz: k * 0.35 });
      }
      mouthOn(H, skin, { y: 0.182, w: 0.064, c: 0.01, open: 0.05, arch: 0.35, lip: '#1a0f22', lt: 0.009, line: shade(G1, -0.45), G: gp('head', shade(G1, -0.45)), fang: 0.032, fq: 0.5, teeth: 'up' });       // (and in this form a snarl, fanged, lit from within)
      // her hair: black, wild, streaked with violet, flying back
      hairCap(H, hair, Math.PI * 0.5, -0.5); H.sph(0.256, hair, { y: 0.29, z: -0.1, sy: 1.1, sz: 0.84, c2: hairH }, 12, 8).cone(0.06, 0.15, hair, { y: 0.49, z: 0.215, rx: Math.PI - 0.5, sz: 0.4 }, 4);
      for (const k of [-1, 1]) {
        H.sph(0.13, hair, { x: k * 0.12, y: 0.47, z: 0.11, sx: 1.2, sy: 0.5, sz: 0.85, rz: k * 0.55, c2: hairH }, 8, 6);
        H.root([[k * 0.22, 0.42, -0.04], [k * 0.32, 0.28, -0.2], [k * 0.38, 0.06, -0.34], [k * 0.42, -0.16, -0.44]], 0.06, 0.008, hair, { c2: hairH }, 6, 12);
        H.root([[k * 0.25, 0.3, -0.04], [k * 0.31, 0.08, -0.12], [k * 0.33, -0.16, -0.2], [k * 0.36, -0.4, -0.26]], 0.055, 0.008, hair, { c2: hairH }, 6, 12);
        gp('head', G1).root([[k * 0.24, 0.36, -0.1], [k * 0.34, 0.2, -0.26], [k * 0.39, -0.02, -0.38], [k * 0.43, -0.24, -0.48]], 0.012, 0.002, '#fff', {}, 4, 10);
      }
      H.sph(0.2, hair, { y: 0.08, z: -0.17, sx: 1.25, sy: 1.25, sz: 0.62, c2: hairH }, 10, 8);
      R.nb('scarf', 0, 0.52, -0.16, R.B.spine);
      strip(R, 'scarf', 0.3, 0.66, 0.06, hair, { c2: hairH, sh: 0.8 });
      for (const k of [-1, 1]) strip(R, 'scarf', 0.16, 0.6, 0.05, hair, { x: k * 0.17, rz: k * 0.28, z: -0.015, c2: hairH, sh: 0.8 });
      { const q = onStrip(R, 'scarf', 0.64); for (const x of [-0.12, 0.12]) q[0].cone(0.07, 0.18, hair, { x, y: q[1] - 0.07, rx: Math.PI, rz: x, sz: 0.45 }, 5); }
      // horns: up from above her temples, ridged, curling in at their tips, which are alight; and a crown of spines about her face
      for (const k of [-1, 1]) {
        H.root([[k * 0.12, 0.48, 0.12], [k * 0.23, 0.6, 0.02], [k * 0.3, 0.75, -0.02], [k * 0.29, 0.88, 0.04], [k * 0.21, 0.96, 0.13]], 0.074, 0.006, horn, { c2: shade(horn, 0.14), fl: [5, 0.22, 0.4, 1 + k], kn: [[0.12, 0.22], [0.3, 0.18], [0.48, 0.14], [0.64, 0.1]], sh: 0.75 }, 8, 22);
        gp('head', G1).root([[k * 0.285, 0.875, 0.035], [k * 0.255, 0.925, 0.085], [k * 0.21, 0.96, 0.13]], 0.016, 0.002, '#fff', {}, 4, 4);
        for (let j = 0; j < 3; j++) spikeG(H, null, 0.026 - j * 0.004, 0.13 - j * 0.02, horn, shade(horn, 0.3), k * (0.22 + 0.03 * j), 0.46 - 0.09 * j, 0.15 - 0.06 * j, -0.3, -k * (0.75 + 0.3 * j), 4);
      }
    });
    for (const n of R.kf[1]) R.B[n].visible = false;
    { const mat = GX.mat.kveil || (GX.mat.kveil = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, roughness: 0.5, emissive: lin('#3a2766') }));       // the shawl: see-through
      for (const n of ['veil', 'veil1', 'veil2']) if (R.pb[n]) { const pb = R.pb[n]; delete R.pb[n]; const ms = new THREE.Mesh(pb.geo(), mat); ms.renderOrder = 3; R.B[n].add(ms); } }
    return { style: 'cast' };
  },
  lyra(R, L) {       // the Frostborn Sovereign: platinum hair in a long side braid under a crown of ice, a collar of white fur, silver plate over a corset of blue, an open coat of night-blue with a panel of clear ice before, boots of crystal, a mantle of glacier ice that hangs in shards behind her, a staff with a snowflake caught in its antlers, and a wolf pup at her heel
    const b = R.b, sil = L.trim, sil2 = shade(sil, 0.3), silD = shade(sil, -0.32), blue = L.body, blue2 = shade(blue, 0.18), navy = L.cape, navy2 = shade(navy, 0.22), fur = L.fur || '#f2f5fa', furS = shade(fur, -0.16),
      ice = L.glow || '#8fe0ff', crys = L.crys || '#cdeeff', crys2 = L.crys2 || '#7cc4ee', skin = L.skin, hair = L.hair, hairS = shade(hair, -0.22), hairH = shade(hair, 0.12), dark = L.shaft || '#2e2a45';
    baseBody(R, { body: blue, body2: blue2, trim: sil, skin, sleeve: blue, fore: blue, glove: L.glove || '#d4e4f4', pants: L.pants || '#232c52', boot: L.boot || crys, noEyes: true });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), Gs = {}, gp = (bn, c) => (Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB())), TP = {}, tp = bn => (TP[bn] || (TP[bn] = new PB()));
    // an open tube of cloth (thetaStart t0, round t1), drawn inside as well as out (lin: the colour of its lining)
    const shell = (P, rt, rb, h, c, lin2, o, t0, t1, n) => { P.add(new THREE.CylinderGeometry(rt, rb, h, n || 14, 1, true, t0, t1), c, o);
      const g = new THREE.CylinderGeometry(rt * 0.985, rb * 0.985, h, n || 14, 1, true, t0, t1).toNonIndexed(), p = g.attributes.position.array, nm = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const a = i + 3 + j, z = i + 6 + j, tp0 = p[a]; p[a] = p[z]; p[z] = tp0; const tn = nm[a]; nm[a] = nm[z]; nm[z] = tn; }
      for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; P.add(g, lin2, Object.assign({}, o, { c2: null })); };
    // her bodice: blue silk, a great gem of ice in silver on it, her throat bare under the collar
    { const U = bustOn(R, blue, { r: 0.116, sy: 0.9, c2: blue2, k: 0.3 }); U.P.oct(0.058, silD, { y: -0.02, z: U.cleft + 0.016, sy: 1.5, sz: 0.4, c2: sil });
      gp('bust', ice).oct(0.04, ice, { y: -0.02, z: U.cleft + 0.03, sy: 1.5, sz: 0.4 }); }
    // the corset: blue, a darker panel before, silver worked over it in a V, a belt of silver and a gem in its clasp
    T.box(0.15, 0.2, 0.02, shade(blue, -0.18), { y: 0.13, z: 0.108 * b + 0.01, rx: -0.12, c2: blue });
    for (const k of [-1, 1]) { T.box(0.016, 0.26, 0.014, sil, { x: k * 0.055, y: 0.15, z: 0.118 * b + 0.012, rz: k * 0.32, rx: -0.12 }).box(0.014, 0.12, 0.012, sil2, { x: k * 0.1, y: 0.2, z: 0.124 * b + 0.006, rz: -k * 0.5, rx: -0.12 }); }
    T.cyl(0.18 * b, 0.18 * b, 0.06, sil, { y: 0.03, sz: 0.8, c2: sil2 }, 12).oct(0.062, silD, { y: 0.03, z: 0.18 * b * 0.8 + 0.008, sy: 1.4, sz: 0.4, c2: sil });
    gp('spine', ice).oct(0.038, ice, { y: 0.03, z: 0.18 * b * 0.8 + 0.022, sy: 1.4, sz: 0.4 });
    // the collar of white fur, deep about her shoulders and standing up behind her neck
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, ca = Math.cos(a); if (ca > 0.72) continue; const back = Math.max(0, -ca);
      T.sph(0.092 + 0.02 * back, i % 2 ? fur : shade(fur, -0.06), { x: Math.sin(a) * 0.205, y: 0.5 + 0.07 * back, z: ca * 0.16 - 0.02, sy: 0.85 + 0.35 * back, c2: furS, sh: 0.85 }, 7, 5); }
    T.sph(0.17, fur, { y: 0.6, z: -0.13, sx: 1.4, sy: 0.85, sz: 0.55, c2: furS, sh: 0.85 }, 10, 7);
    // her pauldrons: three plates of silver, a gem of ice in each, crystals standing up from them; her forearms in silver with fur at the elbow
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const A = R.P('arm' + s), Fo = R.P('fore' + s), Sh = R.P('shin' + s), Lg = R.P('leg' + s);
      A.sph(0.128 * b, sil, { x: k * 0.02, y: 0.05, sx: 1.12, sy: 0.6, sz: 1.06, c2: sil2, sh: 0.8 }, 8, 5).sph(0.118 * b, blue, { x: k * 0.045, y: -0.025, sx: 1.08, sy: 0.55, sz: 1.0, c2: blue2, sh: 0.8 }, 8, 5).sph(0.1 * b, silD, { x: k * 0.06, y: -0.09, sx: 1.0, sy: 0.5, sz: 0.92, c2: sil, sh: 0.8 }, 8, 5)
        .tor(0.118 * b, 0.01, blue2, { x: k * 0.02, y: 0.03, rx: HP2, sz: 0.95 }, 4, 14);
      A.oct(0.034, silD, { x: k * 0.135, y: 0.04, sx: 0.5, sy: 1.3 }); gp('arm' + s, ice).oct(0.022, ice, { x: k * 0.15, y: 0.04, sx: 0.5, sy: 1.3 });
      for (const [dx, dz, h, r] of [[0.06, -0.04, 0.2, 0.03], [0.1, 0.03, 0.14, 0.024], [0.02, 0.05, 0.11, 0.02]]) spikeOn(A, r, crys, [k * dx, 0.09, dz], [k * (dx + h * 0.45), 0.09 + h, dz - 0.02], { c2: '#ffffff', sh: 0.9 }, 4);
      Fo.cyl(0.074 * b, 0.066 * b, 0.19, sil, { y: -0.16, c2: sil2, sh: 0.8 }, 8).tor(0.075 * b, 0.026, fur, { y: -0.04, rx: HP2, c2: furS }, 5, 10).tor(0.068 * b, 0.01, blue2, { y: -0.25, rx: HP2 }, 4, 10)
        .oct(0.026, silD, { y: -0.16, z: 0.07 * b, sz: 0.5, sy: 1.4 });
      gp('fore' + s, ice).oct(0.016, ice, { y: -0.16, z: 0.07 * b + 0.01, sz: 0.5, sy: 1.4 });
      // leggings of night-blue, boots of crystal with fur at their tops, a point of crystal at the knee
      Sh.cyl(0.104 * b, 0.094 * b, 0.25, crys, { y: -0.2, c2: crys2, sh: 0.85 }, 8).cone(0.05, 0.14, crys, { y: -0.37, z: 0.25, rx: HP2, sx: 1.4, sz: 0.6, c2: '#ffffff' }, 4)
        .tor(0.1 * b, 0.04, fur, { y: -0.07, rx: HP2, c2: furS }, 5, 10).oct(0.05, crys, { y: 0.0, z: 0.085, sy: 1.6, sz: 0.5, c2: '#ffffff' }).cone(0.035, 0.12, crys2, { y: -0.2, x: k * 0.085, rz: -k * 0.5, sz: 0.5 }, 4);
      Lg.tor(0.104 * b, 0.01, sil, { y: -0.3, rx: HP2 }, 4, 10);
    }
    // the coat: night-blue, open before over a panel of clear ice, long behind, edged in silver; a plate of silver at either hip
    { const h = 0.74, rt = 0.19 * b, rb = 0.37 * b, t0 = 0.58, sz = 0.86, oo = { y: -h / 2 + 0.03, sz, c2: navy2, sh: 0.7 };
      shell(Hp, rt, rb, h, navy, shade(blue, -0.25), oo, t0, TAU - 2 * t0, 16);
      Hp.add(new THREE.CylinderGeometry(rb * 1.01, rb * 1.03, 0.05, 16, 1, true, t0, TAU - 2 * t0), sil, { y: -h + 0.055, sz });
      for (const k of [-1, 1]) cylOn(Hp, 0.012, 0.014, sil, [k * Math.sin(t0) * rt * 1.01, 0.03, Math.cos(t0) * rt * sz], [k * Math.sin(t0) * rb * 1.02, -h + 0.04, Math.cos(t0) * rb * sz], {}, 4);
      tp('hips').add(new THREE.CylinderGeometry(rt * 0.96, rb * 0.9, h - 0.12, 8, 1, true, -t0 - 0.12, 2 * t0 + 0.24), L.mantle || '#e6f7ff', { y: -(h - 0.12) / 2 + 0.02, sz, c2: L.mantle3 || '#aee4ff', sh: 1 });
      for (const [y, s] of [[-0.3, 0.06], [-0.5, 0.045]]) { const r = rt + (rb - rt) * (-y / h), z = r * 0.9 * sz + 0.004; for (let i = 0; i < 3; i++) Hp.box(0.008, s * 2, 0.006, '#f4fbff', { x: (y < -0.4 ? 0.07 : -0.03), y, z, rz: i * Math.PI / 3, rx: -0.18 }); }
      for (const k of [-1, 1]) { Hp.sph(0.115, silD, { x: k * 0.2 * b, y: -0.07, z: 0.02, sx: 0.55, sy: 1.05, sz: 1.0, c2: sil, sh: 0.8 }, 9, 6).oct(0.03, silD, { x: k * (0.2 * b + 0.06), y: -0.08, z: 0.02, sx: 0.5, sy: 1.3 });
        gp('hips', ice).oct(0.019, ice, { x: k * (0.2 * b + 0.07), y: -0.08, z: 0.02, sx: 0.5, sy: 1.3 }); } }
    // her face: eyes of ice that shine, pale brows, a gem on her brow
    for (const k of [-1, 1]) {
      eyeOn(H, k, skin, { iris: L.eye || '#7fe0ff', glow: gp('head', L.eye || '#7fe0ff'), f: 1, lash: '#1c2440' }); H
.box(0.03, 0.01, 0.01, '#1c2440', { x: k * 0.15, y: 0.34, z: 0.22, rz: -k * 0.5 });
      H.oct(0.02, crys, { x: k * 0.268, y: 0.18, z: 0.04, sy: 1.6 });       // drops of ice at her ears
    }
    H.sph(0.01, shade(skin, -0.08), { y: 0.245, z: 0.27, sy: 1.2, sz: 0.6 }, 6, 4);
    // her hair: platinum, parted, falling either side of her face and long down her back, one braid over her shoulder
    hairCap(H, hair, Math.PI * 0.56, -0.36); H.sph(0.262, hair, { y: 0.32, z: -0.08, sy: 1.06, sz: 0.9, c2: hairH }, 12, 8);
    for (const k of [-1, 1]) { H.sph(0.12, hair, { x: k * 0.1, y: 0.47, z: 0.15, sx: 1.4, sy: 0.55, sz: 0.62, rz: -k * 0.42, c2: hairH }, 10, 6);
      spikeOn(H, 0.065, hair, [k * 0.2, 0.42, 0.13], [k * 0.25, -0.08, 0.14], { sz: 0.5, c2: hairS }, 5); spikeOn(H, 0.05, hair, [k * 0.15, 0.44, 0.19], [k * 0.21, 0.08, 0.21], { sz: 0.45, c2: hairS }, 5);
      spikeOn(H, 0.09, hair, [k * 0.24, 0.32, -0.02], [k * 0.29, -0.4, -0.06], { sz: 0.55, c2: hairS }, 5); }
    H.sph(0.25, hair, { y: 0.12, z: -0.16, sx: 1.12, sy: 1.5, sz: 0.62, c2: hairH }, 10, 8);
    R.nb('scarf', 0, 0.5, -0.21, R.B.spine);
    for (const [x, len, rz] of [[-0.09, 0.5, 0.1], [0, 0.6, 0], [0.09, 0.52, -0.1]]) { strip(R, 'scarf', 0.11, len, 0.06, x ? hairH : hair, { x, rz, c2: hairS, sh: 0.85 });
      const q = onStrip(R, 'scarf', len - 0.01); q[0].cone(0.056, 0.17, x ? hair : hairH, { x: x + Math.sin(rz) * len / 2, y: q[1] - 0.07, rx: Math.PI, rz, sz: 0.5, c2: hairS }, 5); }
    R.nb('pony', 0.22, 0.26, -0.06, R.B.head);       // the braid
    { const seg = chainOf(R, 'pony', 0.78);
      for (let i = 0; i < 3; i++) { const P = R.P(i ? 'pony' + i : 'pony'); for (let j = 0; j < 4; j++) { const u = (i * 4 + j) / 12, r = 0.062 * (1 - u * 0.45); P.sph(r, j % 2 ? hair : hairH, { x: (j % 2 ? 1 : -1) * r * 0.28, y: -seg * (j + 0.5) / 4, sy: 1.25, rz: (j % 2 ? 1 : -1) * 0.45, c2: hairS, sh: 0.85 }, 7, 5); } }
      const q = R.P('pony2'); q.tor(0.03, 0.012, sil, { y: -seg - 0.01, rx: HP2 }, 4, 8); q.cone(0.045, 0.14, hair, { y: -seg - 0.08, rx: Math.PI, c2: hairS }, 5); }
    // the crown: a band of silver, crystals of ice standing up from it, tallest before; a gem on her brow
    H.tor(0.252, 0.017, sil, { y: 0.46, z: -0.01, rx: HP2 - 0.3, c2: sil2 }, 5, 20);
    for (let i = 0; i < 7; i++) { const d = Math.abs(i - 3), a = HP2 + (i - 3) * 0.3, ht = [0.36, 0.2, 0.15, 0.1][d], x = Math.cos(a) * 0.25, z = Math.sin(a) * 0.25 - 0.01, y = 0.535 - d * 0.02 + ht / 2;
      H.oct(0.05 - d * 0.006, crys, { x, y, z, sy: ht / (0.1 - d * 0.012), sz: 0.6, rz: -Math.cos(a) * 0.5, c2: '#ffffff', sh: 0.9 });
      if (d < 2) gp('head', ice).oct(0.022 - d * 0.004, ice, { x, y: y - ht * 0.15, z: z + 0.015, sy: 2.4, sz: 0.5, rz: -Math.cos(a) * 0.5 }); }
    for (const k of [-1, 1]) H.oct(0.024, ice === '#8fe0ff' ? '#4fa9e6' : ice, { x: k * 0.13, y: 0.5, z: 0.21, sz: 0.5 });
    H.oct(0.034, sil, { y: 0.455, z: 0.245, sy: 1.5, sz: 0.4 }); gp('head', ice).oct(0.022, ice, { y: 0.455, z: 0.258, sy: 1.5, sz: 0.4 });
    // the glacier mantle: shards of ice hung edge to edge from her collar, jagged at their ends, catching teal and violet in them
    { const m1 = L.mantle || '#d6f6ff', m2 = L.mantle2 || '#9a8cff', m3 = L.mantle3 || '#6fe6d8', P = [[-0.31, 1.0, -0.3], [-0.19, 1.12, -0.17], [-0.065, 1.22, -0.05], [0.065, 1.2, 0.05], [0.19, 1.1, 0.17], [0.31, 0.98, 0.3]];
      P.forEach(([x, len, rz], i) => { const cb = i % 2 ? m2 : m3; strip(R, 'cape', 0.15, len, 0.02, m1, { x, rz, c2: cb, sh: 1 });
        const q = onStrip(R, 'cape', len - 0.02), dx = Math.sin(rz) * len / 2;
        q[0].cone(0.062, 0.26, cb, { x: x + dx + Math.sin(rz) * 0.1, y: q[1] - 0.1, rx: Math.PI, rz, sz: 0.3, c2: m1 }, 4);
        for (const f of [0.35, 0.65]) { const r = onStrip(R, 'cape', len * f), sx = x + Math.sin(rz) * (len * f - len / 2), side = (i + (f > 0.5 ? 1 : 0)) % 2 ? 1 : -1;
          r[0].cone(0.035, 0.17, i % 2 ? m3 : m2, { x: sx + side * 0.07, y: r[1] - 0.05, rz: Math.PI - side * 0.7, sz: 0.3 }, 4);
          r[0].oct(0.04, '#ffffff', { x: sx, y: r[1], z: -0.012, sy: 1.8, sz: 0.25 }); } });
      const mat = GX.mat['lyice' + ice] || (GX.mat['lyice' + ice] = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, roughness: 0.2, metalness: 0.15, emissive: lin(shade(ice, -0.45)) }));
      for (const n of ['cape', 'cape1', 'cape2']) if (R.pb[n]) { TP[n] = R.pb[n]; delete R.pb[n]; }
      for (const n in TP) { const ms = new THREE.Mesh(TP[n].geo(), mat); ms.renderOrder = 3; R.B[n].add(ms); } }
    // the Staff of the North Star: a dark shaft, ice from its middle up, antlers of ice at its head and a snowflake alight between them
    const W = R.P('wpnR');
    W.cyl(0.027, 0.03, 0.92, dark, { y: -0.16, c2: shade(dark, 0.3) }, 6).cone(0.034, 0.2, crys, { y: -0.7, rx: Math.PI, c2: '#ffffff' }, 5);
    for (const y of [-0.58, -0.12, 0.27]) W.cyl(0.036, 0.036, 0.035, sil, { y, c2: sil2 }, 6);
    W.cyl(0.03, 0.042, 0.66, crys, { y: 0.62, c2: crys2, sh: 0.85 }, 6);
    for (const [y, r, rz] of [[0.42, 0.05, 0.2], [0.6, 0.056, -0.25], [0.78, 0.052, 0.3], [0.9, 0.06, 0]]) W.oct(r, crys, { y, rz, sy: 1.7, sz: 0.8, c2: '#ffffff', sh: 0.85 });
    for (const [pts, r] of [
      [[[0, 0.92, 0], [0.09, 1.02, 0], [0.19, 1.17, 0], [0.22, 1.36, 0], [0.16, 1.52, 0]], 0.036],
      [[[0, 0.92, 0], [-0.1, 1.03, 0], [-0.2, 1.19, 0], [-0.21, 1.38, 0], [-0.14, 1.5, 0]], 0.036],
      [[[0.17, 1.13, 0], [0.28, 1.15, 0], [0.37, 1.24, 0]], 0.022],
      [[[-0.18, 1.15, 0], [-0.3, 1.19, 0], [-0.36, 1.31, 0]], 0.022]])
      W.root(pts, r, 0.006, crys, { c2: '#ffffff', sh: 0.85 }, 5, 10);
    W.cone(0.03, 0.2, crys, { y: 1.6, c2: '#ffffff' }, 4).oct(0.034, crys, { x: 0.16, y: 1.55, sy: 1.8, rz: -0.4 }).oct(0.034, crys, { x: -0.14, y: 1.53, sy: 1.8, rz: 0.4 });
    for (const [x, y] of [[0.13, 1.0], [-0.13, 1.02], [0.33, 1.12]]) { W.box(0.004, 0.06, 0.004, sil, { x, y: y - 0.02 }); W.oct(0.022, crys, { x, y: y - 0.08, sy: 2.2, c2: '#ffffff' }); }
    R.nb('flake', 0, 1.25, 0, R.B.wpnR);
    { const F = gp('flake', '#ffffff'), F2 = gp('flake', ice);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, ca = Math.cos(a), sa = Math.sin(a);
        F.box(0.016, 0.13, 0.008, '#fff', { x: -sa * 0.07, y: ca * 0.07, rz: a });
        for (const s of [-1, 1]) F2.box(0.01, 0.045, 0.006, '#fff', { x: -sa * 0.085 + Math.cos(a + s * 0.9) * 0.0, y: ca * 0.085, rz: a + s * 0.85 });
        F2.oct(0.018, '#fff', { x: -sa * 0.14, y: ca * 0.14, rz: a, sy: 1.6, sz: 0.4 }); }
      F.oct(0.03, '#fff', { sz: 0.5 }); glowPart(R, 'flake', new THREE.SphereGeometry(0.02, 6, 5), ice, 0, 0, 0, 1.0); }
    // the frost wolf pup: grey and white, blue runes in its coat, eyes of ice, a tail curled over its back; it keeps at her left side
    { const g1 = L.pup || '#97a6bd', g2 = shade(g1, 0.18), wh = '#f3f6fb', whS = '#d6dee9', nose = '#1c1f2b', rn = ice;
      R.nb('pup', 0.66, 0, 0.16, R.root); R.nb('pupB', 0, 0.235, -0.08, R.B.pup);
      const PB_ = R.P('pupB');
      PB_.sph(0.12, g1, { y: 0.03, z: 0.13, sx: 0.95, sy: 0.88, sz: 1.5, c2: g2, sh: 0.85 }, 10, 8).sph(0.1, wh, { y: -0.025, z: 0.15, sx: 0.85, sy: 0.72, sz: 1.3, c2: whS }, 8, 6)
        .sph(0.1, wh, { y: 0.04, z: 0.28, sx: 1.1, sy: 1.15, sz: 0.8, c2: whS }, 8, 6).sph(0.1, g1, { y: 0.04, z: -0.01, sx: 1.05, sy: 0.95, sz: 0.9, c2: g2 }, 8, 6);
      for (const k of [-1, 1]) gp('pupB', rn).box(0.008, 0.05, 0.03, rn, { x: k * 0.112, y: 0.05, z: 0.1, rx: 0.5 }).box(0.008, 0.035, 0.025, rn, { x: k * 0.112, y: 0.05, z: 0.15, rx: -0.5 });
      [['pupL1', 0.068, 0.27, g1], ['pupL2', -0.068, 0.27, g1], ['pupL3', 0.072, 0.02, g1], ['pupL4', -0.072, 0.02, g1]].forEach(([n, x, z, c]) => { R.nb(n, x, -0.03, z, R.B.pupB);
        R.P(n).cyl(0.04, 0.033, 0.16, c, { y: -0.08, c2: wh, sh: 0.9 }, 7).sph(0.04, wh, { y: -0.17, z: 0.015, sy: 0.7, sz: 1.3 }, 7, 5); });
      R.nb('pupH', 0, 0.12, 0.31, R.B.pupB); const Hh = R.P('pupH');
      Hh.sph(0.13, g1, { y: 0.06, sx: 1.06, sy: 0.95, sz: 0.95, c2: g2, sh: 0.85 }, 10, 8).sph(0.11, wh, { y: 0.015, z: 0.05, sx: 1.02, sy: 0.78, sz: 0.9, c2: whS }, 8, 6)
        .sph(0.062, wh, { y: 0.0, z: 0.13, sx: 1.0, sy: 0.72, sz: 1.05 }, 8, 6).sph(0.022, nose, { y: 0.03, z: 0.19, sx: 1.2, sy: 0.8 }, 6, 4).sph(0.03, '#e27585', { y: -0.035, z: 0.155, sy: 0.55, sz: 0.8 }, 6, 4)
        .sph(0.024, wh, { y: 0.18, z: 0.0, sx: 0.7 }, 5, 4);
      for (const k of [-1, 1]) { Hh.cone(0.056, 0.13, g1, { x: k * 0.075, y: 0.19, z: -0.01, rz: -k * 0.28, sz: 0.5, c2: g2 }, 4).cone(0.032, 0.08, '#f5d9df', { x: k * 0.073, y: 0.18, z: 0.012, rz: -k * 0.28, sz: 0.3 }, 4)
          .sph(0.05, wh, { x: k * 0.095, y: -0.01, z: 0.03, sx: 0.8, sz: 0.9 }, 6, 5).sph(0.031, nose, { x: k * 0.055, y: 0.065, z: 0.118, sz: 0.5 }, 6, 5);
        gp('pupH', rn).sph(0.022, rn, { x: k * 0.055, y: 0.065, z: 0.128, sz: 0.5 }, 6, 5); Hh.sph(0.008, '#ffffff', { x: k * 0.06, y: 0.075, z: 0.142 }, 4, 3); }
      gp('pupH', rn).oct(0.02, rn, { y: 0.13, z: 0.118, sy: 1.5, sz: 0.4 });
      R.nb('pupT', 0, 0.08, -0.08, R.B.pupB); const Tl = R.P('pupT');
      for (const [y, z, r, c] of [[0.02, -0.03, 0.045, g1], [0.08, -0.07, 0.058, g1], [0.15, -0.065, 0.062, g2], [0.21, -0.02, 0.056, g1], [0.23, 0.04, 0.042, wh]]) Tl.sph(r, c, { y, z, c2: wh, sh: 0.9 }, 7, 5); }
    glowParts(R, Gs); R.B.wpnR.rotation.z = 0.3;
    return { style: 'cast' };
  },
  zephyr(R, L) {
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: L.body, fore: shade(L.body, 0.16), glove: L.skin, pants: '#1f5f5c', boot: '#e8f6f2', robe: 0.58 });
    const T = R.P('spine'), H = R.P('head');
    T.strap(0.09, 0.62, 0.03, L.trim, { y: 0.27, z: 0.158, rz: -0.55 });
    for (const k of [-1, 1]) T.sph(0.13, L.trim, { x: k * 0.31, y: 0.5, sy: 0.6 }).cone(0.07, 0.24, '#ffd76a', { x: k * 0.36, y: 0.62, rz: -k * 0.7 }, 5);
    hairCap(H, L.hair, Math.PI * 0.55, -0.3);
    H.cone(0.1, 0.32, L.hair, { y: 0.62, z: -0.06, rx: -0.5 }, 5).cone(0.085, 0.28, L.hair, { x: 0.13, y: 0.57, z: -0.09, rx: -0.6, rz: -0.45 }, 5).cone(0.085, 0.28, L.hair, { x: -0.13, y: 0.57, z: -0.09, rx: -0.6, rz: 0.45 }, 5);
    H.tor(0.215, 0.022, '#ffd76a', { y: 0.47, rx: HP2 - 0.25 }, 5, 14);
    for (let i = 0; i < 5; i++) { const a = HP2 + (i - 2) * 0.5; H.cone(0.035, 0.13, '#ffd76a', { x: Math.cos(a) * 0.215, y: 0.56 - Math.abs(i - 2) * 0.02, z: Math.sin(a) * 0.215 + 0.02 }, 4); }
    capeGeo(R, 0.5, 0.84, L.cape);
    R.nb('orb', -0.38, 1.22, 0.3, R.B.body); R.nb('motes', 0, 0, 0, R.B.orb);
    glowPart(R, 'orb', new THREE.SphereGeometry(0.13, 12, 10), L.glow, 0, 0, 0, 1.0);
    for (const k of [-1, 1]) glowPart(R, 'motes', new THREE.SphereGeometry(0.04, 6, 5), '#ffffff', k * 0.25, k * 0.05, 0);
    return { style: 'orb', hover: 0.16, stride: 0.22 };
  },
  orin(R, L) {       // a warden of the thornwood: laurels of beaten copper in his hair, a cowl at his throat, one armoured shoulder, and a leaf of iron as long as his arm to throw
    const b = R.b, cop = L.trim, cop2 = shade(cop, 0.4), copD = shade(cop, -0.3), lea = L.body, cl = L.cape, glow = L.wglow || L.glow || '#b8f06a', steel = L.blade || '#93a69d', dark = '#261d17';
    baseBody(R, { body: lea, body2: shade(lea, 0.18), trim: cop, skin: L.skin, sleeve: shade(cl, -0.06), fore: shade(lea, 0.12), glove: dark, pants: L.pants || '#27352e', boot: L.boot || '#2e241d' });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), sx = 0.235 * b + 0.035;
    // a breastplate with a leaf worked into it, a strap for what he carries on his back, a buckle
    T.sph(0.2, copD, { y: 0.335, z: 0.05, sx: 0.98, sy: 0.84, sz: 0.66, c2: cop, sh: 0.82 }, 10, 7)
      .box(0.026, 0.21, 0.02, cop2, { y: 0.335, z: 0.182 }).box(0.1, 0.026, 0.02, cop2, { x: 0.04, y: 0.385, z: 0.176, rz: 0.55 }).box(0.1, 0.026, 0.02, cop2, { x: -0.04, y: 0.385, z: 0.176, rz: -0.55 })
      .box(0.085, 0.075, 0.03, cop2, { y: 0.03, z: 0.152 * b + 0.004 }).strap(0.06, 0.5, 0.024, dark, { x: -0.02, y: 0.3, z: -0.158 * b, rz: -0.66 });
    // the cowl: a thick roll round the neck, the hood itself hanging down behind
    T.tor(0.165, 0.078, cl, { y: 0.505, rx: HP2, c2: shade(cl, 0.3), sh: 0.78 }, 6, 12).sph(0.135, shade(cl, -0.1), { y: 0.44, z: -0.2, sy: 1.2, sz: 0.72, c2: cl }, 8, 6).cone(0.085, 0.2, shade(cl, -0.16), { y: 0.3, z: -0.235, rx: Math.PI - 0.22 }, 6);
    // one armoured shoulder (the one he does not throw with): three scales and a leaf tip
    T.sph(0.18, copD, { x: sx + 0.03, y: 0.525, sy: 0.6, sz: 1.04, c2: cop, sh: 0.8 }, 9, 6).sph(0.158, copD, { x: sx + 0.09, y: 0.455, sy: 0.56, sz: 0.98, c2: cop, sh: 0.8 }, 9, 6).sph(0.13, copD, { x: sx + 0.13, y: 0.385, sy: 0.55, sz: 0.9, c2: cop, sh: 0.8 }, 8, 5)
      .cone(0.05, 0.2, cop2, { x: sx + 0.07, y: 0.655, rz: -0.7, sz: 0.45 }, 4).sph(0.105, dark, { x: -sx - 0.01, y: 0.5, sy: 0.62 }, 7, 5).cyl(0.03, 0.03, 0.02, cop2, { x: -sx - 0.03, y: 0.5, z: 0.09, rx: HP2 }, 6);
    // two spare leaves in a sling on his back, their points standing up behind the armoured shoulder
    { const z = -0.205 * b - 0.04; T.box(0.24, 0.1, 0.05, dark, { x: 0.075, y: 0.345, z: z + 0.012, rz: -0.48, c2: shade(lea, 0.2) }).box(0.25, 0.022, 0.056, cop, { x: 0.068, y: 0.39, z: z + 0.012, rz: -0.48 });
      for (const [x, rz, len] of [[0.0, -0.26, 0.5], [0.11, -0.6, 0.46]]) { const dx = -Math.sin(rz), dy = Math.cos(rz), o = { x, y: 0.31, z, rz, rx: -0.08 };
        T.add(leafGeo(len, 0.17, 0.012), '#dfeae3', Object.assign({ c2: '#f6fbf7', sh: 0.9 }, o)).add(leafGeo(len * 0.92, 0.12, 0.04), shade(steel, -0.42), Object.assign({ c2: steel, sh: 0.8 }, o, { x: x + dx * 0.02, y: 0.31 + dy * 0.02 }))
          .cyl(0.02, 0.022, 0.13, dark, { x: x - dx * 0.065, y: 0.31 - dy * 0.065, z, rz }, 5).sph(0.03, cop, { x: x - dx * 0.14, y: 0.31 - dy * 0.14, z }, 5, 4); } }
    // tassets, a hem of copper, and a pouch of seed pods at the hip
    Hp.cyl(0.19 * b, 0.265 * b, 0.2, shade(lea, -0.14), { y: -0.08, sz: 0.82, c2: shade(lea, 0.08) }, 10).cyl(0.268 * b, 0.272 * b, 0.034, cop, { y: -0.176, sz: 0.82 }, 10)
      .sph(0.082, '#4d5a26', { x: 0.2, y: 0.0, z: 0.06, sy: 1.12, c2: '#6f7f34' }, 7, 6).box(0.11, 0.03, 0.09, dark, { x: 0.2, y: 0.07, z: 0.06 }).sph(0.034, glow, { x: 0.225, y: 0.11, z: 0.075 }, 6, 5).sph(0.028, shade(glow, -0.2), { x: 0.17, y: 0.105, z: 0.05 }, 6, 5);
    for (const s of ['L', 'R']) {
      R.P('fore' + s).cyl(0.08 * b, 0.07 * b, 0.15, copD, { y: -0.15, c2: cop, sh: 0.85 }, 8).cyl(0.083 * b, 0.083 * b, 0.022, cop2, { y: -0.075 }, 8);
      R.P('shin' + s).sph(0.076, copD, { y: -0.015, z: 0.062, sy: 1.1, sz: 0.55, c2: cop }, 7, 5).box(0.1, 0.2, 0.03, copD, { y: -0.15, z: 0.088, c2: cop, sh: 0.85 }).cyl(0.105 * b, 0.1 * b, 0.04, dark, { y: -0.03 }, 8);
    }
    R.P('armR').cyl(0.086 * b, 0.086 * b, 0.035, cop, { y: -0.12 }, 8);
    // hair swept back, the wreath: a band of copper with leaves standing along either side, a bead of light at the brow
    hairCap(H, L.hair, Math.PI * 0.56, -0.34); H.sph(0.1, L.hair, { x: 0.03, y: 0.465, z: 0.2, sx: 1.7, sy: 0.55, sz: 0.6, rz: -0.14 });
    for (const [x, y, z, rx, rz, r] of [[0, 0.56, -0.16, -1.05, 0, 0.1], [-0.11, 0.52, -0.2, -1.2, 0.35, 0.085], [0.11, 0.52, -0.2, -1.2, -0.35, 0.085], [0, 0.42, -0.27, -1.6, 0, 0.09]]) H.cone(r, 0.24, L.hair, { x, y, z, rx, rz, c2: shade(L.hair, 0.2) }, 5);
    H.tor(0.286, 0.017, cop, { y: 0.39, rx: HP2 - 0.17 }, 4, 22);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const a = 0.62 + i * 0.5, x = k * Math.sin(a) * 0.292, z = Math.cos(a) * 0.292; H.cone(0.043, 0.15 - i * 0.012, i % 2 ? cop : cop2, { x, y: 0.455 - z * 0.17 + i * 0.004, z, rz: -k * (0.42 + i * 0.05), rx: -0.5 - i * 0.12, sz: 0.36, c2: cop2 }, 4); }
    for (const k of [-1, 1]) H.box(0.078, 0.02, 0.012, glow, { x: k * 0.105, y: 0.236, z: 0.246, rz: k * 0.16 });       // a stripe of paint under each eye
    glowPart(R, 'head', new THREE.OctahedronGeometry(0.03, 0), glow, 0, 0.432, 0.268, 0.28).scale.set(0.8, 1.25, 0.5);
    // the cloak: two long tails, each hemmed in copper
    strip(R, 'cape', 0.26, 0.76, 0.032, cl, { x: -0.135, rz: 0.06, c2: shade(cl, 0.3), sh: 0.6 }); strip(R, 'cape', 0.26, 0.66, 0.032, shade(cl, -0.1), { x: 0.135, rz: -0.06, c2: shade(cl, 0.24), sh: 0.6 });
    { const [Q, y] = onStrip(R, 'cape', 0.74); Q.box(0.26, 0.03, 0.04, cop, { x: -0.135 + Math.sin(0.06) * 0.36, y, rz: 0.06 }); const [Q2, y2] = onStrip(R, 'cape', 0.64); Q2.box(0.26, 0.03, 0.04, cop, { x: 0.135 - Math.sin(0.06) * 0.31, y: y2, rz: -0.06 }); }
    // the leaf he throws: a grip, a guard like a curled stem, and a broad blade with a vein of light
    const Wp = R.P('wpnR');
    Wp.cyl(0.027, 0.03, 0.2, dark, {}, 6).sph(0.042, cop, { y: -0.118, c2: cop2 }, 6, 5).box(0.18, 0.044, 0.07, copD, { y: 0.118, c2: cop }).cone(0.035, 0.1, cop2, { x: 0.11, y: 0.15, rz: -0.9 }, 4).cone(0.035, 0.1, cop2, { x: -0.11, y: 0.15, rz: 0.9 }, 4)
      .add(leafGeo(0.82, 0.32, 0.02), '#e4eee7', { y: 0.12, c2: '#ffffff', sh: 0.9 }).add(leafGeo(0.77, 0.255, 0.058), shade(steel, -0.45), { y: 0.145, c2: steel, sh: 0.78 });
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) Wp.box(0.085 - i * 0.014, 0.012, 0.05, shade(steel, -0.45), { x: k * (0.04 - i * 0.004), y: 0.36 + i * 0.13, rz: k * 0.62 });       // side veins, cut in
    glowPart(R, 'wpnR', new THREE.BoxGeometry(0.02, 0.56, 0.066), glow, 0, 0.46, 0, 0);
    return { style: 'hurl' };
  },
  mira(R, L) {
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: L.skin, fore: '#5a3a1c', glove: L.skin, pants: '#4a321c', boot: '#3a2a1c' });
    const T = R.P('spine'), H = R.P('head');
    bustOn(R, L.body, { r: 0.116 }); neckV(R, L.skin, { w: 0.09, h: 0.16 });       // (her tunic cut low at the neck)
    R.P('hips').cyl(0.19, 0.255, 0.19, shade(L.body, -0.15), { y: -0.07, sz: 0.82 }, 10);
    for (const s of ['L', 'R']) R.P('arm' + s).cyl(0.086, 0.086, 0.05, L.trim, { y: -0.11 }, 8);
    T.sph(0.17, '#5a3a1c', { x: 0.31, y: 0.5, sx: 1.1, sy: 0.6, sz: 1.1 }).tor(0.11, 0.022, L.trim, { y: 0.5, rx: HP2 }, 5, 10).cyl(0.072, 0.062, 0.42, '#4a321c', { x: 0.14, y: 0.3, z: -0.21, rz: 0.35 }, 7);
    for (let i = 0; i < 3; i++) T.cyl(0.012, 0.012, 0.2, '#e9dcc0', { x: 0.22 - i * 0.03, y: 0.57, z: -0.24 + i * 0.03, rz: 0.35 }, 4).box(0.045, 0.07, 0.008, L.trim, { x: 0.25 - i * 0.03, y: 0.65, z: -0.24 + i * 0.03, rz: 0.35 });
    hairCap(H, L.hair, Math.PI * 0.58, -0.3);
    H.sph(0.105, L.hair, { y: 0.14, z: -0.24 }).sph(0.09, L.hair, { y: -0.02, z: -0.27 }).sph(0.072, L.hair, { y: -0.17, z: -0.28 }).sph(0.052, L.trim, { y: -0.28, z: -0.28 }, 6, 5)
      .cone(0.055, 0.3, L.trim, { x: 0.2, y: 0.6, z: -0.1, rz: -0.35, rx: -0.25, sz: 0.3 }, 5).box(0.3, 0.032, 0.02, L.trim, { y: 0.235, z: 0.262 });
    capeGeo(R, 0.4, 0.42, L.cape); bowGeo(R.P('wpnL'), L.wood || '#4a321c', L.trim, 0.6);
    return { style: 'bow' };
  },
  sera(R, L) {
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: L.body, fore: shade(L.body, 0.1), glove: L.skin, pants: '#cfc4a8', boot: '#b89a5a', robe: 0.62 });
    const T = R.P('spine'), H = R.P('head');
    { const U = bustOn(R, L.body, { r: 0.114 }); U.P.box(0.05, 0.2, 0.022, L.trim, { y: 0, z: U.cleft + 0.012 }); }
    T.box(0.085, 0.44, 0.03, L.trim, { y: 0.27, z: 0.157 }).tor(0.112, 0.03, L.trim, { y: 0.5, rx: HP2 }, 5, 10);
    for (const s of ['L', 'R']) R.P('fore' + s).cyl(0.07, 0.122, 0.2, L.body, { y: -0.16 }, 8).cyl(0.125, 0.125, 0.032, L.trim, { y: -0.255 }, 8);
    hairCap(H, L.hair, Math.PI * 0.57, -0.3); H.sph(0.265, L.hair, { y: 0.1, z: -0.13, sx: 1.12, sy: 1.7, sz: 0.62 });
    for (const k of [-1, 1]) H.sph(0.088, L.hair, { x: k * 0.215, y: 0.16, z: 0.08, sy: 2.0, sz: 0.7 });
    const wn = L.wingN || 3, wc = L.wing || '#fbf7ec', big = wn > 3, hc = L.halo || '#ffd76a';
    for (const k of [-1, 1]) for (let i = 0; i < wn; i++) T.box(big ? 0.12 : 0.1, big ? 0.7 - i * 0.09 : 0.4 - i * 0.07, 0.022, wc, { x: k * (0.17 + i * (big ? 0.11 : 0.1)), y: 0.46 + i * (big ? 0.06 : 0.03), z: -0.18, rz: -k * (0.45 + i * (big ? 0.3 : 0.4)), c2: shade(wc, 0.45) });
    capeGeo(R, 0.42, 0.4, L.cape);
    R.P('wpnR').cyl(0.021, 0.025, 0.52, L.trim, { y: 0.17 }, 6).sph(0.036, L.trim, { y: -0.09 }, 6, 5);
    glowPart(R, 'wpnR', new THREE.OctahedronGeometry(0.085, 0), L.glow, 0, 0.5, 0, 0.7);
    const hr = glowPart(R, 'head', new THREE.TorusGeometry(0.2, 0.025, 6, 20), hc, 0, 0.75, 0, 0); hr.rotation.x = HP2;
    const hh = halo(hc, 0.8, 0.5); hh.position.set(0, 0.75, 0); R.B.head.add(hh);
    return { style: 'cast' };
  },
  miel(R, L) {       // a keeper of bees: a wide straw hat with a veil down the back of it, a cream smock with three cells of comb sewn on the bib, long gloves, a honey pot at her belt, and a crook from which a straw skep hangs glowing. Three of her bees are always about her.
    const veil = L.veil || '#fbf5e4', glove = L.glove || '#9a7448', wood = L.wood || '#7a5a38', straw = L.straw, b = R.b, zf = 0.158 * b;
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: L.body, fore: glove, glove, pants: L.pants, boot: L.boot, robe: 0.58 });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    { const U = bustOn(R, L.body, { r: 0.108 }), zb = U.front + 0.004;       // (the bib of her smock hangs from it, the cells of comb sewn on the bib)
      U.P.box(0.25, 0.3, 0.03, shade(L.body, -0.1), { y: 0.3 - U.y, z: zb, c2: shade(L.body, 0.06) });
      for (const [x, y] of [[0, 0.37], [-0.052, 0.28], [0.052, 0.28]]) U.P.cyl(0.05, 0.05, 0.02, L.trim, { x, y: y - U.y, z: zb + 0.02, rx: HP2, ry: HP2 / 3 }, 6); }
    T.cyl(0.1, 0.31 * b, 0.17, L.cape, { y: 0.455, sz: 0.82, c2: shade(L.cape, 0.25), sh: 0.8 }, 10).tor(0.105, 0.026, L.trim, { y: 0.535, rx: HP2 }, 5, 10);       // a short mantle over the shoulders
    for (const s of ['L', 'R']) R.P('fore' + s).cyl(0.075, 0.105, 0.13, glove, { y: -0.075 }, 8).cyl(0.108, 0.108, 0.026, shade(glove, -0.25), { y: -0.012 }, 8);       // the cuffs of the gloves
    Hp.box(0.075, 0.26, 0.03, L.trim, { x: 0.15 * b, y: -0.12, z: 0.155 * b, rz: 0.1, c2: shade(L.trim, 0.2) }).box(0.06, 0.2, 0.03, shade(L.trim, -0.15), { x: 0.2 * b, y: -0.1, z: 0.14 * b, rz: 0.24 }).sph(0.045, L.trim, { x: 0.165 * b, y: 0.03, z: 0.165 * b });
    Hp.cyl(0.058, 0.058, 0.028, L.band, { x: -0.2 * b, y: 0.012, z: 0.12 * b }, 8); glowPart(R, 'hips', new THREE.CylinderGeometry(0.048, 0.054, 0.09, 8), L.glow, -0.2 * b, -0.045, 0.12 * b, 0.42);       // the honey pot
    H.sph(0.255, L.hair, { y: 0.2, z: -0.1, sx: 1.06, sy: 1.12, sz: 0.72 }); hairCap(H, L.hair, Math.PI * 0.5, -0.32);
    for (const k of [-1, 1]) H.sph(0.078, L.hair, { x: k * 0.215, y: 0.18, z: 0.09, sy: 1.9, sz: 0.7 });
    if (L.hat === 'tiara') {       // the queen's own: no straw, a coronet of comb cells and a mantle of gauze from it
      H.tor(0.215, 0.026, L.trim, { y: 0.49, rx: HP2 - 0.18 }, 5, 14);
      for (let i = 0; i < 5; i++) { const a = HP2 + (i - 2) * 0.48, d = Math.abs(i - 2); H.cyl(0.052 - d * 0.006, 0.052 - d * 0.006, 0.02, L.trim, { x: Math.cos(a) * 0.225, y: 0.585 - d * 0.03, z: Math.sin(a) * 0.225 + 0.03, rx: HP2, ry: HP2 / 3 - (a - HP2) }, 6); }
      glowPart(R, 'head', new THREE.OctahedronGeometry(0.04, 0), L.glow, 0, 0.59, 0.268, 0.5);
      R.nb('veil', 0, 0.52, -0.2, R.B.head); strip(R, 'veil', 0.4, 0.62, 0.02, veil, { c2: shade(veil, -0.2), sh: 0.85 });
    } else {
      const tilt = -0.1;
      H.cyl(0.44, 0.47, 0.03, straw, { y: 0.49, rx: tilt, c2: shade(straw, 0.18), sh: 0.9 }, 18).tor(0.455, 0.02, shade(straw, -0.22), { y: 0.49, rx: HP2 + tilt }, 4, 18)
        .cyl(0.215, 0.265, 0.17, straw, { y: 0.585, z: -0.012, rx: tilt, c2: shade(straw, 0.16) }, 12).sph(0.215, shade(straw, 0.16), { y: 0.665, z: -0.02, sy: 0.4, rx: tilt, sh: 0.92 }, 12, 6)
        .cyl(0.268, 0.272, 0.055, L.band, { y: 0.528, z: -0.006, rx: tilt }, 12);
      H.cyl(0.05, 0.05, 0.02, L.trim, { y: 0.535, z: 0.268, rx: HP2, ry: HP2 / 3 }, 6);       // one cell of comb pinned to the band
      for (const a of [3.38, 3.72, 4.06, 5.365, 5.705, 6.045]) H.box(0.16, 0.27, 0.014, veil, { x: Math.cos(a) * 0.385, y: 0.35 + Math.sin(a) * 0.04, z: Math.sin(a) * 0.385, ry: HP2 - a, c2: shade(veil, -0.18), sh: 0.92 });       // the veil: gathered at the sides, and loose down the back
      R.nb('veil', 0, 0.475, -0.4, R.B.head); strip(R, 'veil', 0.34, 0.5, 0.016, veil, { c2: shade(veil, -0.22), sh: 0.88 });
    }
    capeGeo(R, 0.44, 0.62, L.cape);
    const W = R.P('wpnR'), hk = 0.155;       // the crook, and the skep on its cord: the skep has a bone of its own, so that it can hang plumb whatever she does with the crook
    W.cyl(0.026, 0.031, 1.56, wood, { y: 0.2, c2: shade(wood, 0.2) }, 6).sph(0.04, L.trim, { y: -0.58 }, 6, 5).tor(hk, 0.026, wood, { x: -hk, y: 0.98 }, 5, 12, Math.PI).sph(0.034, L.trim, { x: -2 * hk, y: 0.98 }, 6, 5).cyl(0.034, 0.034, 0.05, L.trim, { y: 0.9 }, 6);
    R.nb('skep', -2 * hk, 0.975, 0, R.B.wpnR); const S = R.P('skep'), sc = L.skep || straw;
    S.cyl(0.008, 0.008, 0.12, L.band, { y: -0.05 }, 4).tor(0.022, 0.009, L.band, { y: -0.105 }, 4, 8);
    [[0.048, -0.135], [0.088, -0.18], [0.116, -0.232], [0.132, -0.288], [0.138, -0.345], [0.134, -0.4]].forEach(([r, y], i) => S.tor(r, 0.034, i % 2 ? shade(sc, -0.14) : sc, { y, rx: HP2 }, 5, 12));
    S.sph(0.118, shade(sc, -0.3), { y: -0.3, sy: 1.25 }, 8, 6).cyl(0.165, 0.165, 0.022, shade(wood, -0.1), { y: -0.44 }, 10).sph(0.046, '#2a1c10', { y: -0.385, z: 0.118, sz: 0.5 }, 6, 5);
    glowPart(R, 'skep', new THREE.SphereGeometry(0.03, 6, 5), L.glow, 0, -0.385, 0.14, 0.75);
    R.nb('bees', 0, 1.34, 0, R.B.body); R.nb('bees2', 0, 0.98, 0, R.B.body);
    for (const [bn, r, y, a, dir] of [['bees', 0.62, 0, 0, 1], ['bees', 0.5, 0.22, 2.5, 1], ['bees2', 0.7, 0, 4.2, -1], ['bees2', 0.55, 0.26, 1.1, -1]]) {       // four bees on their rounds, each one a bee to look at: striped, winged, nose to the way it flies; and behind each a glow that the view colours by her temper (bee: 2)
      const g = beeMesh(0.27, L.bee); g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = dir * HP2 - a; R.B[bn].add(g);
      const hl = halo(L.tend || L.glow, 0.34, 0.7); hl.position.copy(g.position); hl.userData.bee = 2; R.B[bn].add(hl);
    }
    return { style: 'cast' };
  },
  hesta(R, L) {       // a herald in bronze and verdigris: scale armour to the knee, a mirror plate on the breast, her hair bound up in a tall knot with a red tassel down the back, a great gong on her left arm for a shield and the beater for it in her right hand
    const b = R.b, zf = 0.158 * b, metal = L.metal || '#c98a3c', dark = shade(L.body, -0.28), plume = L.plume || L.cape, wood = '#5a3d28';
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: shade(L.body, 0.06), fore: metal, glove: '#3a2a22', pants: L.pants, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    for (let i = 0; i < 3; i++) T.cyl((0.224 - i * 0.012) * b, (0.236 - i * 0.012) * b, 0.075, i % 2 ? shade(L.body, 0.18) : L.body, { y: 0.4 - i * 0.12, sz: 0.76, c2: dark, sh: 0.8 }, 10);       // bands of scale round the chest
    { const U = bustOn(R, L.body, { k: 0.15, r: 0.118, z: 0.122, c2: shade(L.body, 0.2) }), zp = U.front - 0.012, yp = 0.31 - U.y;       // (under scale: it hardly moves; the mirror plate rests on it)
      U.P.cyl(0.125, 0.125, 0.03, metal, { y: yp, z: zp, rx: HP2, c2: shade(metal, 0.35) }, 14).sph(0.05, shade(metal, 0.45), { y: yp, z: zp + 0.018, sz: 0.5 }, 8, 6).tor(0.125, 0.016, L.trim, { y: yp, z: zp + 0.008 }, 4, 14); }       // the mirror plate
    T.cyl(0.11, 0.135, 0.075, L.trim, { y: 0.53, sz: 0.85 }, 10);
    for (const k of [-1, 1]) { T.sph(0.17, metal, { x: k * 0.36, y: 0.5, sy: 0.6, c2: shade(metal, 0.3), sh: 0.85 }); T.sph(0.15, L.body, { x: k * 0.41, y: 0.42, sy: 0.55, sz: 0.9 }); T.tor(0.152, 0.02, L.trim, { x: k * 0.385, y: 0.455, rx: HP2 }, 4, 12); }
    Hp.cyl(0.2 * b, 0.3 * b, 0.34, L.body, { y: -0.14, sz: 0.84, c2: dark, sh: 0.7 }, 12).cyl(0.305 * b, 0.31 * b, 0.045, L.trim, { y: -0.3, sz: 0.84 }, 12).cyl(0.205 * b, 0.215 * b, 0.07, metal, { y: 0.02, sz: 0.84 }, 12);       // the skirt of scales, and the belt
    Hp.box(0.15, 0.36, 0.03, L.cape, { y: -0.16, z: 0.17 * b + 0.06, rx: -0.2, c2: shade(L.cape, 0.25) }).cyl(0.05, 0.05, 0.03, L.trim, { y: 0.02, z: 0.18 * b + 0.01, rx: HP2 }, 8);
    for (const s of ['L', 'R']) { R.P('fore' + s).cyl(0.08 * b, 0.07 * b, 0.16, metal, { y: -0.14, c2: shade(metal, 0.3) }, 8).cyl(0.084 * b, 0.084 * b, 0.025, L.trim, { y: -0.06 }, 8); R.P('shin' + s).cyl(0.105 * b, 0.095 * b, 0.14, metal, { y: -0.1, c2: shade(metal, 0.3) }, 8); }
    hairCap(H, L.hair, Math.PI * 0.56, -0.3); H.sph(0.24, L.hair, { y: 0.24, z: -0.1, sx: 1.05, sz: 0.7 });
    for (const k of [-1, 1]) { H.sph(0.07, L.hair, { x: k * 0.225, y: 0.2, z: 0.07, sy: 1.8, sz: 0.75 }); H.sph(0.035, L.trim, { x: k * 0.272, y: 0.12, z: 0.03 }, 6, 5); }
    H.tor(0.275, 0.022, L.trim, { y: 0.43, rx: HP2 - 0.12 }, 5, 16).cyl(0.05, 0.05, 0.02, metal, { y: 0.415, z: 0.272, rx: HP2 }, 10);       // the band across the brow, with a small disc of its own
    H.cyl(0.075, 0.095, 0.1, L.trim, { y: 0.62, z: -0.05 }, 8).sph(0.115, L.hair, { y: 0.73, z: -0.06, sy: 1.15 }).sph(0.07, L.hair, { y: 0.86, z: -0.08 });       // the knot, through a ring
    R.nb('tassel', 0, 0.68, -0.15, R.B.head); strip(R, 'tassel', 0.1, 0.46, 0.03, plume, { c2: shade(plume, 0.3), sh: 0.75 });
    capeGeo(R, 0.5, 0.66, L.cape); R.P('cape').box(0.54, 0.06, 0.05, L.trim, { y: -0.02 });
    R.P('wpnR').cyl(0.028, 0.034, 0.62, wood, { y: 0.2, c2: shade(wood, 0.2) }, 6).sph(0.04, L.trim, { y: -0.12 }, 6, 5).sph(0.13, plume, { y: 0.57, sy: 0.9, c2: shade(plume, 0.35), sh: 0.75 }, 12, 9).tor(0.08, 0.022, L.trim, { y: 0.47, rx: HP2 }, 4, 10);       // the beater: a short haft, a padded head bound in cloth
    const gy = -0.11, gz = 0.05;       // the gong, face outward: a wide disc with a raised rim, rings beaten into it and a boss at its middle
    R.P('wpnL').cyl(0.43, 0.43, 0.045, metal, { y: gy, z: gz, c2: shade(metal, 0.28), sh: 0.85 }, 24).tor(0.43, 0.03, shade(metal, -0.25), { y: gy, z: gz, rx: HP2 }, 5, 24).tor(0.3, 0.012, shade(metal, -0.32), { y: gy - 0.024, z: gz, rx: HP2 }, 4, 20).tor(0.2, 0.012, shade(metal, -0.32), { y: gy - 0.024, z: gz, rx: HP2 }, 4, 18)
      .sph(0.11, shade(metal, 0.45), { y: gy - 0.03, z: gz, sy: 0.4 }, 12, 6);
    return { style: 'smash', wl: 0 };
  },
  sorrel(R, L) {       // a gamekeeper of the high moor: a flat cap with her glass pushed up on it, a scarf wound to the chin, a waxed coat to the knee under a short cape, a bandolier of brass across it, and a shardlock long gun nearly as tall as she is (along the hand's own z, so that it points where her forearm does)
    const b = R.b, zf = 0.158 * b, brass = L.trim, br2 = shade(brass, 0.4), coat = L.body, dark = shade(coat, -0.3), wood = L.wood || '#4a3222', metal = L.metal || '#8a8f98', glow = L.wglow || L.glow || '#7fd8ff', scarf = L.cape, leather = '#3a2a20', cap = shade(coat, -0.2);
    baseBody(R, { body: coat, body2: shade(coat, 0.16), trim: leather, skin: L.skin, sleeve: coat, fore: shade(coat, -0.12), glove: leather, pants: L.pants, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    // the coat's skirts, a belt with a brass buckle, a pouch at either hip
    Hp.cyl(0.2 * b, 0.3 * b, 0.4, coat, { y: -0.17, sz: 0.84, c2: dark, sh: 0.7 }, 12).cyl(0.205 * b, 0.212 * b, 0.06, leather, { y: 0.03, sz: 0.84 }, 12).box(0.07, 0.06, 0.03, brass, { y: 0.03, z: 0.18 * b, c2: br2 });
    for (const k of [-1, 1]) Hp.box(0.09, 0.1, 0.06, leather, { x: k * 0.18, y: -0.04, z: 0.08, c2: shade(leather, 0.3) }).box(0.095, 0.025, 0.065, brass, { x: k * 0.18, y: 0.0, z: 0.08 });
    // the bandolier: a strap from one shoulder to the other hip, five brass rounds along the front of it
    const U = bustOn(R, coat, { k: 0.5, r: 0.116 });       // (under a waxed coat: it moves less; the bandolier goes over it)
    T.strap(0.075, 0.6, 0.03, leather, { y: 0.26, z: zf + 0.012, rz: 0.72, c2: shade(leather, 0.25) }).strap(0.075, 0.56, 0.03, leather, { y: 0.26, z: -zf - 0.028, rz: -0.72 });
    U.P.box(0.075, 0.3, 0.026, leather, { x: -0.065 * Math.sin(0.72), y: 0.26 + 0.065 * Math.cos(0.72) - U.y, z: U.front - 0.002, rz: 0.72, c2: shade(leather, 0.25) });
    for (let i = 0; i < 5; i++) { const q = (i - 2) * 0.1, on = i >= 2 && i <= 3; (on ? U.P : T).cyl(0.018, 0.018, 0.075, brass, { x: -q * Math.sin(0.72), y: 0.26 + q * Math.cos(0.72) - (on ? U.y : 0), z: on ? U.front + 0.024 : zf + 0.04, rz: 0.72 - HP2, c2: br2 }, 6); }
    // the short cape over her shoulders (what she goes under), pinned at the collarbone with a chip of shard; the scarf: a thick roll to the chin, two ends down her back
    for (const k of [-1, 1]) T.sph(0.155, scarf, { x: k * 0.29, y: 0.47, sy: 0.55, sz: 0.98, c2: shade(scarf, 0.25), sh: 0.8 }, 8, 6);
    capeGeo(R, 0.5, 0.46, scarf); R.P('cape').box(0.52, 0.035, 0.045, shade(scarf, -0.25), { y: -0.015 });
    glowPart(R, 'spine', new THREE.OctahedronGeometry(0.036, 0), glow, -0.14, 0.455, zf + 0.035, 0.3).scale.set(0.8, 1.3, 0.5);
    T.tor(0.15, 0.072, shade(scarf, 0.12), { y: 0.545, rx: HP2, c2: shade(scarf, 0.4), sh: 0.78 }, 6, 12);
    R.nb('scarf', 0.09, 0.52, -0.13 * b - 0.05, R.B.spine); strip(R, 'scarf', 0.1, 0.4, 0.028, shade(scarf, 0.12), { c2: shade(scarf, 0.4), sh: 0.7 }); strip(R, 'scarf', 0.085, 0.28, 0.028, shade(scarf, -0.05), { x: -0.1, c2: shade(scarf, 0.3), sh: 0.7 });
    // cuffs and kneepads of leather
    for (const s of ['L', 'R']) { R.P('fore' + s).cyl(0.076 * b, 0.07 * b, 0.07, leather, { y: -0.2 }, 8); R.P('shin' + s).sph(0.072, leather, { y: -0.02, z: 0.07, sy: 1.1, sz: 0.5, c2: shade(leather, 0.3) }, 7, 5).cyl(0.104 * b, 0.1 * b, 0.05, leather, { y: -0.09 }, 8); }
    // hair cut short, a strand loose at either cheek
    hairCap(H, L.hair, Math.PI * 0.58, -0.32); H.sph(0.21, L.hair, { y: 0.2, z: -0.12, sx: 1.14, sz: 0.8 });
    for (const k of [-1, 1]) H.sph(0.058, L.hair, { x: k * 0.225, y: 0.19, z: 0.09, sy: 1.9, sz: 0.7 });
    // the flat cap: a low crown pulled well forward, a short peak, a button on top; her glass pushed up on it: two brass rings on a strap, a lens of shard-light in each
    H.sph(0.305, cap, { y: 0.47, z: 0.03, sy: 0.4, sz: 1.1, c2: shade(cap, 0.35), sh: 0.8 }, 12, 7).cyl(0.288, 0.292, 0.05, shade(cap, -0.2), { y: 0.42 }, 14).box(0.32, 0.026, 0.19, shade(cap, -0.28), { y: 0.405, z: 0.33, rx: 0.2 }).sph(0.03, brass, { y: 0.595, z: 0.03 }, 6, 5)
      .tor(0.29, 0.016, leather, { y: 0.455, rx: HP2 - 0.14 }, 4, 16).box(0.05, 0.022, 0.022, brass, { y: 0.505, z: 0.3, rx: -0.45 });
    for (const k of [-1, 1]) { H.tor(0.062, 0.018, brass, { x: k * 0.088, y: 0.505, z: 0.283, rx: -0.45, c2: br2 }, 5, 12); glowPart(R, 'head', new THREE.CylinderGeometry(0.05, 0.05, 0.014, 10), glow, k * 0.088, 0.505, 0.286, 0).rotation.x = HP2 - 0.45; }
    // the long gun: stock and fore-end of walnut, a steel lock with the shard alight in it, a long barrel banded and capped in brass, a brass glass along the top
    R.P('wpnR').box(0.065, 0.11, 0.34, wood, { y: -0.035, z: -0.25, rx: -0.1, c2: shade(wood, 0.25), sh: 0.8 }).box(0.072, 0.13, 0.03, brass, { y: -0.052, z: -0.43, c2: br2 }).box(0.055, 0.12, 0.05, wood, { y: -0.075, z: -0.02, rx: 0.3 })
      .box(0.07, 0.085, 0.3, metal, { y: 0.02, z: 0.1, c2: shade(metal, 0.3), sh: 0.85 }).box(0.02, 0.05, 0.1, brass, { y: -0.045, z: 0.07 }).box(0.058, 0.06, 0.36, wood, { y: 0.0, z: 0.42, c2: shade(wood, 0.2), sh: 0.85 })
      .cyl(0.021, 0.024, 0.9, metal, { y: 0.04, z: 0.68, rx: HP2, c2: shade(metal, 0.35) }, 8).cyl(0.034, 0.034, 0.07, brass, { y: 0.04, z: 1.12, rx: HP2, c2: br2 }, 8).cyl(0.03, 0.03, 0.03, brass, { y: 0.04, z: 0.6, rx: HP2 }, 8)
      .cyl(0.034, 0.034, 0.32, brass, { y: 0.125, z: 0.13, rx: HP2, c2: br2 }, 10).cyl(0.044, 0.034, 0.06, brass, { y: 0.125, z: 0.31, rx: HP2 }, 10).cyl(0.034, 0.042, 0.05, brass, { y: 0.125, z: -0.04, rx: HP2 }, 10)
      .box(0.02, 0.05, 0.03, metal, { y: 0.085, z: 0.06 }).box(0.02, 0.05, 0.03, metal, { y: 0.085, z: 0.22 });
    glowPart(R, 'wpnR', new THREE.OctahedronGeometry(0.042, 0), glow, 0, 0.035, 0.27, 0.36).scale.set(0.75, 1.1, 1.5);
    glowPart(R, 'wpnR', new THREE.CylinderGeometry(0.031, 0.031, 0.012, 10), glow, 0, 0.125, 0.345, 0).rotation.x = HP2;
    return { style: 'rifle' };
  },
  odile(R, L) {       // a duellist out of the glassworks: a high-collared coat with tails, her hair pinned up with a sliver of glass, one polished pauldron, a round looking glass slung on her back, and a long blade of rose glass that she holds in both hands
    baseBody(R, { body: L.body, trim: L.trim, skin: L.skin, sleeve: L.body, fore: shade(L.body, -0.22), glove: '#20242c', pants: L.pants, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), b = R.b, glow = L.glow, mir = L.mirror || '#dfe8f5', zf = 0.158 * b, zb = -0.17 * b;
    { const U = bustOn(R, L.body, { k: 0.8, r: 0.118 }); neckV(R, L.skin, { w: 0.06, h: 0.2, y: 0.41 });       // (her coat open between its lapels)
      for (const k of [-1, 1]) U.P.box(0.024, 0.2, 0.018, L.trim, { x: k * 0.034 * b, y: 0.0, z: U.cleft + 0.03, rz: -k * 0.2 });
      U.P.box(0.05, 0.3, 0.016, shade(L.trim, -0.4), { x: -0.03 * Math.sin(0.72), y: 0.29 + 0.03 * Math.cos(0.72) - U.y, z: U.front - 0.004, rz: 0.72 }); }
    T.tor(0.118, 0.034, shade(L.body, 0.1), { y: 0.535, rx: HP2 }, 5, 12);                                    // the collar, standing
    for (const k of [-1, 1]) T.box(0.028, 0.4, 0.02, L.trim, { x: k * 0.062 * b, y: 0.27, z: zf + 0.004, rz: -k * 0.13 });      // a silver edge down each lapel
    for (const k of [-1, 1]) Hp.box(0.17 * b, 0.4, 0.03, L.body, { x: k * 0.095 * b, y: -0.2, z: -0.15 * b, rx: -0.2, rz: k * 0.1, c2: shade(L.body, 0.16) }).box(0.172 * b, 0.03, 0.034, L.trim, { x: k * 0.11 * b, y: -0.385, z: -0.19 * b, rx: -0.2, rz: k * 0.1 });      // the coat's two tails, silver at the hem
    Hp.cyl(0.184 * b, 0.194 * b, 0.1, L.sash || glow, { y: 0.035, sz: 0.82, c2: shade(L.sash || glow, 0.2) }, 10).box(0.07, 0.07, 0.03, L.trim, { y: 0.035, z: 0.152 * b }).box(0.09, 0.3, 0.02, L.sash || glow, { x: -0.13 * b, y: -0.15, z: 0.11 * b, rz: 0.1, c2: shade(L.sash || glow, -0.2) });      // a sash at her waist, its end hanging at her hip, and a silver buckle
    T.strap(0.05, 0.6, 0.018, shade(L.trim, -0.4), { y: 0.29, z: zf + 0.012, rz: 0.72 });                      // the strap of the looking glass, across her chest
    T.cyl(0.245, 0.245, 0.028, shade(mir, -0.3), { y: 0.3, z: zb - 0.02, rx: HP2 }, 18);                      // the looking glass on her back: its frame,
    T.cyl(0.208, 0.208, 0.034, mir, { y: 0.3, z: zb - 0.026, rx: HP2, c2: '#ffffff', sh: 1 }, 18);          // its face,
    T.box(0.05, 0.3, 0.012, '#ffffff', { x: -0.05, y: 0.32, z: zb - 0.046, rz: 0.6, sh: 1 });                 // and the light across it
    glowPart(R, 'spine', new THREE.TorusGeometry(0.228, 0.011, 4, 22), glow, 0, 0.3, zb - 0.04, 0);
    T.sph(0.112, shade(mir, -0.5), { x: 0.29 * b, y: 0.5, sx: 1.05, sy: 0.46, c2: shade(mir, -0.2) }).sph(0.085, shade(mir, -0.58), { x: 0.335 * b, y: 0.43, sx: 1.0, sy: 0.46, c2: shade(mir, -0.3) }).tor(0.1, 0.013, L.sash || glow, { x: 0.29 * b, y: 0.468, rx: HP2 }, 4, 12);      // one pauldron of two polished plates, on the arm that does not hold the blade
    for (const s of ['L', 'R']) { R.P('fore' + s).cyl(0.075 * b, 0.066 * b, 0.09, L.trim, { y: -0.2 }, 8); R.P('shin' + s).cyl(0.108 * b, 0.1 * b, 0.05, L.trim, { y: -0.02 }, 8); }
    hairCap(H, L.hair, Math.PI * 0.56, -0.3);
    H.sph(0.13, L.hair, { x: -0.06, y: 0.47, z: 0.17, sx: 1.85, sy: 0.5, sz: 0.6, rz: -0.16 });               // her fringe, swept to the one side
    H.sph(0.06, L.hair, { x: -0.24, y: 0.25, z: 0.07, sy: 1.9, sz: 0.8 });                                    // and a lock down by her cheek on that side
    H.sph(0.125, L.hair, { y: 0.57, z: -0.19 }).tor(0.1, 0.02, L.trim, { y: 0.52, z: -0.16, rx: 0.9 }, 4, 10);      // the knot high at the back, bound in silver
    glowPart(R, 'head', new THREE.CylinderGeometry(0.011, 0.004, 0.42, 5), glow, 0, 0.58, -0.19, 0).rotation.z = 1.15;      // the sliver of glass through it
    const W = R.P('wpnR');
    W.cyl(0.022, 0.024, 0.38, '#20242c', { y: -0.1 }, 6).cyl(0.028, 0.028, 0.03, L.trim, { y: -0.2 }, 6).sph(0.04, L.trim, { y: -0.31, sy: 1.25 }, 6, 5);      // a grip long enough for both her hands, bound once in silver, and its pommel
    W.box(0.3, 0.03, 0.04, L.trim, { y: 0.1 }).tor(0.062, 0.012, L.trim, { y: 0.1, rx: HP2 }, 5, 14);      // the guard: a straight bar, and the ring it has always had
    for (const k of [-1, 1]) W.box(0.06, 0.03, 0.04, L.trim, { x: k * 0.165, y: 0.118, rz: k * 0.55 });      // (the ends of the bar turned up toward the blade)
    if (L.bloom) {       // the Nightbloom's blade: a broad crescent of lilac glass that leans back toward its point, light along its edge, a flower for a guard, two rings on its back
      const bl = L.blade || '#f0dcff';
      for (let i = 0; i < 10; i++) { const q = i / 9, y = 0.2 + i * 0.118, x = -0.16 * q * q, w = 0.075 + 0.07 * Math.sin(q * Math.PI * 0.85), rz = 0.04 + 0.3 * q;
        W.box(w, 0.17, 0.012, bl, { x, y, rz, c2: '#ffffff', sh: 1 }); glowPart(R, 'wpnR', new THREE.BoxGeometry(0.012, 0.16, 0.018), glow, x + w * 0.5 - 0.004, y, 0, 0).rotation.z = rz; }
      W.cone(0.05, 0.2, bl, { x: -0.215, y: 1.37, sz: 0.2, rz: 0.42 }, 4);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; W.sph(0.046, L.sash || glow, { x: Math.cos(a) * 0.06, y: 0.1, z: Math.sin(a) * 0.06, sy: 0.42 }, 6, 5); }
      for (const y of [0.52, 0.76]) W.tor(0.04, 0.009, L.acc || L.trim, { x: -0.07 - 0.16 * ((y - 0.26) / 0.93) * ((y - 0.26) / 0.93) - 0.05, y, ry: HP2 }, 4, 10);
    } else {
    W.box(0.056, 1.06, 0.012, L.blade || '#ffd9ea', { y: 0.66, c2: '#ffffff', sh: 1 }).cone(0.04, 0.17, L.blade || '#ffd9ea', { y: 1.275, sz: 0.24, ry: Math.PI / 4 }, 4);      // the blade: long, slender, of glass
    glowPart(R, 'wpnR', new THREE.BoxGeometry(0.012, 1.1, 0.018), glow, 0, 0.67, 0, 0);                       // the light held in it,
    }
    glowPart(R, 'wpnR', new THREE.OctahedronGeometry(0.03, 0), glow, 0, -0.31, 0, 0.2);                       // and a bead of it in the pommel
    return { style: 'long' };
  },
  senka(R, L) {       // a tailor of the unlit hours, and as much a moth as a man: a head of pale fur with a dark face set in it and two lamps for eyes, a male moth's broad feathered feelers, a mantle of the same fur over his shoulders, a waistcoat with a strap of spare needles across it, close trousers in tall boots, his forearms wound with thread, a spool at his hip, a moth's wings folded down his back like the tails of a coat, his needles standing in a bound tuft at the back of his head, and a bodkin as long as his forearm
    const b = R.b, thr = L.thread || '#f4ecd6', w1 = L.wing || '#6a5a86', w2 = L.wing2 || '#d6c79a', spot = L.spot || '#ffb347', steel = L.needle || '#e6e9f2', glow = L.glow, dark = '#241f30', fur = L.hair, face = L.face || shade(L.body, -0.5);
    baseBody(R, { body: L.body, trim: L.sash || L.trim, skin: fur, sleeve: L.body, fore: thr, glove: dark, pants: L.pants, boot: L.boot, noEyes: true });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), zf = 0.158 * b, zb = -0.165 * b, zw = 0.141 * b;       // (zw: the front of him at the middle of his chest)
    H.dome(0.2765, face, { y: 0.3, rx: HP2 + 0.1, sz: 0.96, sh: 0.92 }, 0.76, 16, 5);       // the face: a dark round of short velvet on the front of the fur, lying to the curve of his head,
    H.cone(0.062, 0.15, fur, { y: 0.43, z: 0.236, sz: 0.32, rx: Math.PI - 0.42 }, 5);       // with the fur coming down to a point between his eyes
    for (const k of [-1, 1]) {
      glowPart(R, 'head', new THREE.SphereGeometry(0.047, 10, 8).scale(1, 1.14, 0.45), L.eye || glow, k * 0.103, 0.305, 0.27, 0);       // an eye: a lamp, lit
      H.sph(0.05, fur, { x: k * 0.112, y: 0.392, z: 0.243, sx: 1.45, sy: 0.4, sz: 0.5, rz: k * 0.34, rx: 0.3 }, 8, 5);       // a brow of fur over it, drawn down toward the middle
      H.sph(0.07, fur, { x: k * 0.248, y: 0.165, z: 0.045, sx: 0.8, sy: 1.65, sz: 0.85, rz: k * 0.5 }, 8, 6).sph(0.052, fur, { x: k * 0.19, y: 0.105, z: 0.115, sx: 0.8, sy: 1.5, sz: 0.8, rz: k * 0.3, rx: -0.2 }, 7, 5);       // tufts at the jaw
    }
    H.sph(0.06, fur, { y: 0.585, z: 0.075, sx: 0.8, sy: 1.5, sz: 0.8, rx: 0.6 }, 8, 6).sph(0.052, fur, { x: 0.085, y: 0.575, z: -0.01, sx: 0.8, sy: 1.45, sz: 0.8, rz: -0.5, rx: -0.2 }, 7, 5).sph(0.052, fur, { x: -0.085, y: 0.575, z: -0.01, sx: 0.8, sy: 1.45, sz: 0.8, rz: 0.5, rx: -0.2 }, 7, 5);       // and a crest of it, tousled
    for (const [s, k] of [['L', 1], ['R', -1]]) {       // the feelers: broad and feathered, as a male moth's are: a quill with a vane down both sides of it, each on a hinge of its own (animHero)
      R.nb('an' + s, k * 0.105, 0.535, 0.1, R.B.head); R.B['an' + s].rotation.set(-0.5, 0, -k * 0.5);
      const An = R.P('an' + s), q0 = shade(w2, -0.38);
      An.sph(0.1, w2, { y: 0.27, sx: 0.62, sy: 2.45, sz: 0.085, c2: shade(w2, 0.3), sh: 0.88 }, 10, 8);       // the vane
      An.cyl(0.005, 0.013, 0.55, q0, { y: 0.275, z: 0.008 }, 5);       // the quill
      for (let i = 0; i < 5; i++) for (const q of [-1, 1]) An.box(0.058 - Math.abs(i - 1.5) * 0.007, 0.009, 0.02, q0, { x: q * 0.026, y: 0.115 + i * 0.076, z: 0.004, rz: q * 0.55 });       // and the barbs marked on it
    }
    T.tor(0.168, 0.082, w2, { y: 0.5, rx: HP2, sz: 0.96, c2: '#ffffff', sh: 0.8 }, 6, 12).tor(0.12, 0.06, shade(w2, 0.1), { y: 0.575, rx: HP2, sz: 0.94, c2: '#ffffff', sh: 0.85 }, 6, 12);       // the mantle: two rolls of fur, the upper one close under his jaw
    T.box(0.2 * b, 0.33, 0.02, shade(L.body, 0.3), { y: 0.25, z: zw + 0.002, rx: 0.08 });       // the front of his waistcoat, paler than the coat,
    for (let i = 0; i < 3; i++) T.sph(0.02, L.trim, { y: 0.36 - i * 0.1, z: zw + 0.022 + (0.36 - i * 0.1 - 0.25) * 0.08 }, 6, 5);       // with three bone buttons
    T.strap(0.052, 0.5, 0.016, shade(L.boot, 0.45), { x: 0.012, y: 0.26, z: zw + 0.016, rz: -0.6, rx: 0.08 });       // a strap from his left shoulder to his right hip,
    for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.085; T.cyl(0.006, 0.006, 0.085, steel, { x: 0.012 + Math.sin(0.6) * u, y: 0.26 + Math.cos(0.6) * u, z: zw + 0.03, rz: 0.97, c2: '#ffffff' }, 4); }       // and the spare needles put through it
    Hp.cyl(0.188 * b, 0.218 * b, 0.11, shade(L.body, -0.12), { y: -0.035, sz: 0.84, c2: L.body }, 10).cyl(0.22 * b, 0.223 * b, 0.026, L.trim, { y: -0.092, sz: 0.84 }, 10);       // the hem of his coat: short, to the hip, pale at its edge
    Hp.cyl(0.05, 0.05, 0.1, thr, { x: -0.2 * b, y: -0.03, z: 0.07, rz: HP2, c2: shade(thr, 0.2) }, 8).cyl(0.064, 0.064, 0.014, L.trim, { x: -0.2 * b - 0.055, y: -0.03, z: 0.07, rz: HP2 }, 8).cyl(0.064, 0.064, 0.014, L.trim, { x: -0.2 * b + 0.055, y: -0.03, z: 0.07, rz: HP2 }, 8);       // a spool of thread at his right hip
    Hp.box(0.085, 0.1, 0.065, shade(L.boot, 0.38), { x: 0.205 * b, y: -0.06, z: 0.05 }).box(0.089, 0.03, 0.069, L.trim, { x: 0.205 * b, y: -0.02, z: 0.05 });       // and a pouch at his left
    for (const s of ['L', 'R']) {
      R.P('arm' + s).sph(0.114 * b, w2, { y: 0.03, sy: 0.72, c2: '#ffffff', sh: 0.82 }, 8, 6);       // the mantle lies over his shoulders
      R.P('fore' + s).cyl(0.071 * b, 0.068 * b, 0.026, shade(thr, -0.28), { y: -0.07 }, 8).cyl(0.069 * b, 0.065 * b, 0.026, shade(thr, -0.28), { y: -0.16 }, 8);       // the turns of the thread on his forearms
      R.P('shin' + s).cyl(0.113 * b, 0.104 * b, 0.075, shade(L.boot, 0.32), { y: -0.035 }, 8);       // his boots are tall, and turned down at the knee
    }
    H.sph(0.1, fur, { y: 0.41, z: -0.25, sz: 0.85 }).tor(0.075, 0.02, L.sash || L.trim, { y: 0.41, z: -0.2, rx: 0.2 }, 4, 10);       // a tuft at the back of his head, bound: his needles stand in it
    for (let i = 0; i < 5; i++) {       // the needles he has gathered: nd0..nd4, standing in the tuft like a fan (senkaExtras shows as many as he has)
      const a = (i - 2) * 0.46, m = glowPart(R, 'head', new THREE.CylinderGeometry(0.006, 0.019, 0.34, 5), L.ndl || glow, Math.sin(a) * 0.25, 0.42 + Math.cos(a) * 0.25, -0.27, 0);
      m.rotation.z = -a; m.rotation.x = -0.22; m.name = 'nd' + i;
    }
    for (const [s, k] of [['L', 1], ['R', -1]]) {       // his wings: a forewing with an eye on it over a pale hindwing, hung from the shoulder blade; animHero folds and opens them
      R.nb('mw' + s, k * 0.085 * b, 0.445, zb - 0.03, R.B.spine);
      const Wg = R.P('mw' + s);
      Wg.sph(0.19, w2, { x: k * 0.03, y: -0.3, z: 0.016, sx: 1.0, sy: 1.5, sz: 0.07, c2: shade(w2, -0.25), sh: 0.9 }, 10, 8);       // hindwing
      Wg.sph(0.2, shade(w1, 0.22), { x: k * 0.075, y: -0.4, z: -0.012, sx: 0.98, sy: 2.15, sz: 0.075, c2: shade(w1, -0.2), sh: 0.95 }, 12, 8);       // forewing, paler toward its tip
      Wg.sph(0.2, w2, { x: k * 0.08, y: -0.7, z: -0.02, sx: 0.72, sy: 0.5, sz: 0.07, c2: shade(w2, -0.1), sh: 0.95 }, 10, 6);       // the pale band at its tip
      Wg.cyl(0.082, 0.082, 0.014, '#1b1524', { x: k * 0.085, y: -0.39, z: -0.03, rx: HP2 }, 12);       // the eye: dark,
      glowPart(R, 'mw' + s, new THREE.CylinderGeometry(0.05, 0.05, 0.012, 12).rotateX(HP2), spot, k * 0.085, -0.39, -0.038, 0);       // and lit at its middle
      Wg.box(0.016, 0.74, 0.014, shade(w1, -0.35), { x: k * 0.005, y: -0.37, z: -0.022, rz: k * 0.045 });       // the vein along its leading edge
    }
    const W = R.P('wpnR');
    W.cyl(0.024, 0.024, 0.15, dark, {}, 6).tor(0.04, 0.012, L.trim, { y: -0.11 }, 5, 10).cyl(0.03, 0.03, 0.022, L.trim, { y: 0.085 }, 8)       // grip; the eye at its end, for the thread; a collar
      .cyl(0.005, 0.021, 0.7, steel, { y: 0.44, c2: '#ffffff', sh: 0.9 }, 6);       // the bodkin, to its point
    glowPart(R, 'wpnR', new THREE.CylinderGeometry(0.003, 0.009, 0.66, 4), glow, 0, 0.45, 0.014, 0);
    return { style: 'stitch', wr: Math.PI - 0.5 };
  },
  zephyrus(R, L) {       // a warrior of the high eyries: an eagle's head, white-feathered, with a golden beak and a crest of teal feathers swept back; white storm-plate edged with gold over teal, great pauldrons, a skirt of plate with a teal tabard over it, taloned greaves; two great wings, white at the shoulder and grey at the tips, each on two hinges (zwL, zwL2 and their like on the right: animHero folds and opens them); and a glaive as tall as he is, a broad blade at either end
    const b = R.b, plate = L.body, lt = shade(plate, 0.2), gold = L.trim, gold2 = shade(gold, 0.35), teal = L.teal || '#1c8f88', cloth = L.cloth || '#176e6a', fea = L.skin, fea2 = shade(fea, -0.16), w1 = L.wing || '#eceef1', w2 = L.wing2 || '#8d97a6', beak = L.beak || '#f0b93a', glow = L.glow, steel = L.blade || '#d3f7f2', shaft = L.shaft || '#2b4850', dark = '#1f2c34', hi = shade(plate, 0.4), feaHi = shade(fea, 0.35), wHi = shade(w1, 0.35);
    baseBody(R, { body: plate, body2: lt, trim: gold, skin: fea, sleeve: teal, fore: plate, glove: shade(gold, -0.32), pants: L.pants, boot: L.boot, noEyes: true });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), zf = 0.158 * b, zb = -0.165 * b;
    H.sph(0.2, fea, { y: 0.405, z: 0.1, sx: 1.22, sy: 0.42, sz: 1.0, rx: 0.3, c2: feaHi, sh: 0.9 }, 10, 6)       // the flat of his crown, coming forward and down into a brow that overhangs his eyes,
      .sph(0.1, beak, { y: 0.275, z: 0.245, sx: 1.0, sy: 0.86, sz: 0.9, c2: shade(beak, 0.25) }, 8, 6)       // the cere, where the beak leaves his face,
      .cone(0.095, 0.31, beak, { y: 0.245, z: 0.375, rx: HP2 + 0.36, sx: 0.72, c2: shade(beak, 0.22), sh: 0.9 }, 6)       // the upper bill, deep and bent down
      .cone(0.045, 0.13, shade(beak, -0.28), { y: 0.142, z: 0.492, rx: Math.PI - 0.22, sx: 0.75 }, 5)       // to its hook,
      .cone(0.052, 0.19, shade(beak, -0.22), { y: 0.142, z: 0.31, rx: HP2 + 0.62, sx: 0.9, c2: shade(beak, -0.05) }, 5)       // the lower bill dropped open under it, for the cry he comes in on,
      .cone(0.05, 0.19, '#5c1a20', { y: 0.182, z: 0.315, rx: HP2 + 0.46, sx: 0.95, sh: 1 }, 6).sph(0.024, '#d0606a', { y: 0.163, z: 0.335, sx: 0.8, sy: 0.4, sz: 2.2, rx: 0.5 }, 6, 4);       // the red of his mouth between them, and his tongue
    for (const k of [-1, 1]) {
      H.sph(0.06, '#1f262c', { x: k * 0.118, y: 0.335, z: 0.218, sx: 1.2, sy: 0.7, sz: 0.5, rz: k * 0.34 }, 8, 6);       // the dark about an eye,
      glowPart(R, 'head', new THREE.SphereGeometry(0.03, 8, 6).scale(1.1, 0.8, 0.5), L.eye || '#ffd76a', k * 0.118, 0.332, 0.244, 0);       // the eye, lit, under the brow,
      H.sph(0.085, fea2, { x: k * 0.238, y: 0.19, z: -0.02, sx: 0.75, sy: 1.55, sz: 1.1, rz: k * 0.4, c2: fea }, 8, 6)       // the feathers of his cheek, swept back,
        .cone(0.075, 0.26, fea2, { x: k * 0.13, y: 0.2, z: -0.24, rx: -2.25, rz: -k * 0.3, sz: 0.55, c2: fea }, 5);       // and of his nape, hanging in points
    }
    H.cone(0.085, 0.3, fea2, { y: 0.17, z: -0.27, rx: -2.3, sz: 0.55, c2: fea }, 5);
    R.nb('crest', 0, 0.54, 0.02, R.B.head);       // the crest: on a hinge of its own, it lies back when he runs (animHero)
    for (const [x, len, rx, rz, w] of [[0, 0.52, -1.0, 0, 0.078], [0.075, 0.44, -1.14, -0.3, 0.064], [-0.075, 0.44, -1.14, 0.3, 0.064], [0.14, 0.33, -1.28, -0.52, 0.052], [-0.14, 0.33, -1.28, 0.52, 0.052], [0, 0.34, -0.5, 0, 0.06]]) {
      const ax = -Math.sin(rz), ay = Math.cos(rz) * Math.cos(rx), az = Math.cos(rz) * Math.sin(rx);       // (which way the feather points)
      R.P('crest').sph(0.1, L.hair, { x: x + ax * len * 0.46, y: ay * len * 0.46, z: az * len * 0.46, sx: w / 0.1, sy: len / 0.2, sz: 0.24, rx, rz, c2: shade(L.hair, 0.4), sh: 0.85 }, 6, 5);
    }
    T.tor(0.165, 0.075, fea, { y: 0.52, rx: HP2, c2: feaHi, sh: 0.82 }, 6, 12)       // the ruff of feathers at his neck,
      .tor(0.185 * b, 0.028, gold, { y: 0.462, rx: HP2, sy: 0.8, c2: gold2 }, 5, 14);       // over the golden rim of his gorget
    T.sph(0.205 * b, lt, { y: 0.33, z: 0.07 * b, sx: 1.22, sy: 0.92, sz: 0.62, c2: hi, sh: 0.82 }, 12, 8);       // the breastplate,
    for (const k of [-1, 1]) T.box(0.2, 0.026, 0.02, gold, { x: k * 0.085, y: 0.205, z: zf + 0.012, rz: k * 0.5 }).sph(0.07, teal, { x: k * 0.135 * b, y: 0.36, z: zf + 0.012, sx: 0.8, sy: 1.2, sz: 0.3, rz: -k * 0.35, c2: shade(teal, 0.3) }, 8, 6);       // a chevron of gold under it, teal set into it to either side,
    T.box(0.2 * b, 0.13, 0.02, teal, { y: 0.115, z: zf * 0.94, c2: shade(teal, 0.25) })       // teal at his middle,
      .tor(0.072, 0.016, gold, { y: 0.355, z: zf + 0.05, c2: gold2 }, 5, 14);       // and a ring of gold on his breast,
    glowPart(R, 'spine', new THREE.OctahedronGeometry(0.05, 0), glow, 0, 0.355, zf + 0.054, 0.45).scale.set(0.9, 1.15, 0.5);       // with a stormstone set in it
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      R.P('arm' + s).sph(0.165 * b, plate, { x: k * 0.03, y: 0.045, sx: 1.12, sy: 0.74, sz: 1.02, c2: hi, sh: 0.82 }, 10, 7)       // a great pauldron,
        .tor(0.16 * b, 0.02, gold, { x: k * 0.03, y: -0.005, rx: HP2, c2: gold2 }, 5, 14)       // rimmed in gold,
        .sph(0.125 * b, teal, { x: k * 0.045, y: -0.07, sx: 1.05, sy: 0.6, c2: shade(teal, 0.3) }, 8, 6)       // a second plate under it, teal,
        .cone(0.055, 0.2, gold, { x: k * 0.12, y: 0.17, rz: -k * 0.55, sz: 0.6, c2: gold2 }, 5)       // a fin of gold standing from it,
        .sph(0.1 * b, teal, { x: k * 0.135 * b, y: 0.04, sx: 0.42, sy: 0.62, sz: 0.74, c2: shade(teal, 0.3) }, 8, 6);       // and teal set into its face
      R.P('fore' + s).cyl(0.082 * b, 0.07 * b, 0.19, plate, { y: -0.13, c2: lt }, 8).cyl(0.085 * b, 0.085 * b, 0.028, gold, { y: -0.045 }, 8).cyl(0.073 * b, 0.073 * b, 0.024, gold, { y: -0.225 }, 8).box(0.035, 0.11, 0.02, teal, { y: -0.135, z: 0.077 * b });       // a vambrace: white, banded in gold, a strip of teal down it
      R.P('leg' + s).sph(0.108 * b, plate, { y: -0.335, z: 0.05, sy: 0.82, c2: hi }, 8, 6).cyl(0.03, 0.03, 0.02, gold, { y: -0.335, z: 0.05 + 0.108 * b, rx: HP2 }, 6);       // the cop of his knee
      R.P('shin' + s).cyl(0.113 * b, 0.1 * b, 0.2, L.boot, { y: -0.11, c2: shade(L.boot, 0.35), sh: 0.85 }, 8).cyl(0.116 * b, 0.116 * b, 0.026, gold, { y: -0.015 }, 8).box(0.05, 0.15, 0.02, teal, { y: -0.115, z: 0.106 * b });       // a greave, gold at its top, teal down its front,
      for (const q of [-1, 0, 1]) R.P('shin' + s).cone(0.03, 0.11, gold, { x: q * 0.055 * b, y: -0.385, z: 0.232, rx: HP2 + 0.25, c2: gold2 }, 5);       // and three talons at the toe
    }
    Hp.cyl(0.2 * b, 0.285 * b, 0.32, plate, { y: -0.065, sz: 0.86, c2: lt, sh: 0.78 }, 12).cyl(0.288 * b, 0.292 * b, 0.034, gold, { y: -0.222, sz: 0.86 }, 12).cyl(0.272 * b, 0.281 * b, 0.03, teal, { y: -0.186, sz: 0.86 }, 12);       // a skirt of plate to the middle of his thigh, gold at its hem
    Hp.box(0.2, 0.4, 0.026, cloth, { y: -0.22, z: 0.215 * b + 0.03, rx: -0.15, c2: shade(cloth, 0.3), sh: 0.8 })       // the tabard over it: teal, to the knee,
      .box(0.215, 0.036, 0.03, gold, { y: -0.405, z: 0.215 * b + 0.058, rx: -0.15 })       // gold at its foot
      .box(0.03, 0.34, 0.03, gold, { y: -0.21, z: 0.215 * b + 0.034, rx: -0.15 })       // and down its middle,
      .cyl(0.058, 0.058, 0.03, gold, { y: 0.03, z: 0.19 * b, rx: HP2, c2: gold2 }, 8)       // under a round buckle;
      .box(0.2, 0.38, 0.024, cloth, { y: -0.21, z: -0.225 * b, rx: 0.16, c2: shade(cloth, 0.25), sh: 0.78 }).box(0.215, 0.034, 0.028, gold, { y: -0.39, z: -0.225 * b - 0.03, rx: 0.16 });       // and the tail of it behind
    glowPart(R, 'hips', new THREE.OctahedronGeometry(0.03, 0), glow, 0, 0.03, 0.19 * b + 0.022, 0);
    for (const [s, k] of [['L', 1], ['R', -1]]) {       // his wings. Each is an arm (zw.) from the shoulder blade out to a wrist, with the shorter feathers hung from it, and a hand (zw.2) hinged at the wrist with the long ones fanned from it. As built they are spread: out to the side, feathers down
      R.nb('zw' + s, k * 0.1 * b, 0.43, zb - 0.03, R.B.spine); R.nb('zw' + s + '2', k * 0.52, 0.06, 0, R.B['zw' + s]);
      const Wi = R.P('zw' + s), Wo = R.P('zw' + s + '2');
      Wi.cyl(0.036, 0.05, 0.54, w1, { x: k * 0.26, y: 0.03, rz: -k * (HP2 - 0.115), c2: wHi }, 6)       // the arm of the wing, feathered,
        .sph(0.075, gold, { x: k * 0.04, y: 0.05, sx: 1.25, sy: 0.9, sz: 0.9, c2: gold2 }, 8, 6);       // and the gold at its root
      for (let i = 0; i < 6; i++) { const u = 0.07 + i * 0.088, len = 0.5 + i * 0.04, a = 0.05 + i * 0.07;       // the feathers of the arm, longer and leaning further out toward the wrist
        Wi.sph(0.1, w2, { x: k * (u + Math.sin(a) * len * 0.5), y: 0.02 + u * 0.115 - Math.cos(a) * len * 0.5, z: -0.012 - (i % 2) * 0.014, sx: 0.66, sy: len / 0.2, sz: 0.14, rz: k * a, c2: w1, sh: 0.95 }, 6, 5); }
      for (let i = 0; i < 5; i++) { const u = 0.06 + i * 0.105, len = 0.24 + i * 0.012;       // and the short ones that lie over their roots
        Wi.sph(0.1, w1, { x: k * (u + 0.02), y: 0.03 + u * 0.115 - len * 0.42, z: 0.004, sx: 0.74, sy: len / 0.2, sz: 0.26, rz: k * 0.1, c2: wHi, sh: 0.95 }, 6, 5); }
      Wo.sph(0.078, gold, { sx: 1.25, sy: 0.95, sz: 0.9, c2: gold2 }, 8, 6).cone(0.036, 0.17, gold, { x: k * 0.02, y: 0.11, rz: -k * 0.2, sz: 0.6, c2: gold2 }, 5);       // the wrist, capped in gold
      R.B['zw' + s].scale.setScalar(1.1);
      for (let i = 0; i < 7; i++) { const a = 1.4 - i * 0.18, len = 0.84 - i * 0.04, sa = Math.sin(a), ca = Math.cos(a), z = -0.01 - (i % 2) * 0.014;       // the long feathers of the hand, fanned from straight out to nearly straight down: pale, and dark toward their tips
        Wo.sph(0.1, shade(w1, -0.06), { x: k * sa * (0.03 + len * 0.5), y: -ca * (0.03 + len * 0.5), z, sx: 0.62, sy: len / 0.2, sz: 0.13, rz: k * a, c2: w1, sh: 0.95 }, 6, 5)
          .sph(0.1, w2, { x: k * sa * (0.03 + len * 0.8), y: -ca * (0.03 + len * 0.8), z, sx: 0.54, sy: len * 0.4 / 0.2, sz: 0.15, rz: k * a, c2: shade(w2, 0.18), sh: 0.95 }, 6, 5); }
      for (let i = 0; i < 4; i++) { const a = 1.25 - i * 0.26, len = 0.3, sa = Math.sin(a), ca = Math.cos(a);       // and the short ones over their roots
        Wo.sph(0.1, w1, { x: k * sa * (0.02 + len * 0.5), y: -ca * (0.02 + len * 0.5), z: 0.004, sx: 0.7, sy: len / 0.2, sz: 0.25, rz: k * a, c2: wHi, sh: 0.95 }, 6, 5); }
    }
    const W = R.P('wpnR'), sh0 = 0.46, bl = 0.56;       // the glaive: a shaft bound at its middle where he holds it, and a broad blade at either end, the one's edge to the one side and the other's to the other
    W.cyl(0.021, 0.021, sh0 * 2, shaft, { c2: shade(shaft, 0.25) }, 6).cyl(0.027, 0.027, 0.3, dark, {}, 6).cyl(0.033, 0.033, 0.03, gold, { y: 0.17 }, 6).cyl(0.033, 0.033, 0.03, gold, { y: -0.17 }, 6);
    for (const q of [1, -1]) {       // (q: which end)
      const flip = q < 0 ? Math.PI : 0, y0 = sh0 + 0.05;
      W.cyl(q > 0 ? 0.047 : 0.03, q > 0 ? 0.03 : 0.047, 0.11, gold, { y: q * sh0, c2: gold2 }, 6)       // the socket,
        .cone(0.115, bl, steel, { x: q * 0.03, y: q * (y0 + bl / 2), sz: 0.1, rx: flip, c2: '#ffffff', sh: 0.88 }, 4)       // the blade, to its point,
        .sph(0.1, steel, { x: q * 0.078, y: q * (y0 + bl * 0.3), sx: 0.82, sy: bl * 0.4 / 0.1, sz: 0.085, c2: '#ffffff', sh: 0.9 }, 8, 6)       // the belly of its edge,
        .cone(0.04, 0.16, gold, { x: -q * 0.105, y: q * (y0 + 0.06), rz: q * (HP2 + 0.45), sz: 0.5, c2: gold2 }, 4);       // and a spur of gold at its back
      const e = glowPart(R, 'wpnR', new THREE.BoxGeometry(0.014, bl * 0.72, 0.018), glow, q * 0.14, q * (y0 + bl * 0.36), 0, 0); e.rotation.z = -q * 0.13;       // the storm along its edge,
      glowPart(R, 'wpnR', new THREE.OctahedronGeometry(0.034, 0), glow, 0, q * (y0 + 0.03), 0.03, 0.5);       // and a stone of it at the blade's root
    }
    R.B.wpnR.rotation.z = GLAIVE_Z;
    return { style: 'glaive', wr: GLAIVE_X };
  },
  caelen(R, L) {       // a weaver of glass: silver hair swept back from a lean face, pointed ears; a long green coat edged in gold over navy, its collar standing high, a wide belt; his left forearm and hand of clear crystal, lit from inside; shards of stained glass turning in the air by that hand (gsh: animHero); a six-sided pane of it set in the back of his coat; and in his right hand a slender lance tipped with crystal
    const b = R.b, coat = L.body, gold = L.trim, gold2 = shade(gold, 0.35), navy = L.under || '#232a4a', glow = L.glow, cry = L.crystal || '#cfeeff', dark = '#141722', GLS = GLASS_C;
    baseBody(R, { body: coat, body2: shade(coat, 0.14), trim: gold, skin: L.skin, sleeve: coat, fore: shade(coat, -0.22), glove: L.skin, pants: shade(coat, -0.12), boot: L.boot, robe: 0.56 });       // (his legs are the colour of his coat: what shows of them at its waist is not seen)
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'), zf = 0.158 * b;
    T.box(0.11, 0.42, 0.02, navy, { y: 0.27, z: zf + 0.004, c2: shade(navy, 0.2) });       // navy at the open front of his coat,
    for (const k of [-1, 1]) T.box(0.024, 0.44, 0.022, gold, { x: k * 0.066, y: 0.27, z: zf + 0.008, rz: -k * 0.1, c2: gold2 });       // a gold edge down each side of it,
    T.tor(0.135, 0.03, gold, { y: 0.55, rx: HP2, rz: 2.41, c2: gold2 }, 5, 12, 4.6);       // and the collar, open at his throat,
    for (const k of [-1, 1]) T.cone(0.062, 0.2, shade(coat, -0.1), { x: k * 0.15, y: 0.63, z: 0.035, rz: -k * 0.42, rx: 0.12, sz: 0.5, c2: gold }, 4).cone(0.05, 0.17, shade(coat, -0.1), { x: k * 0.13, y: 0.62, z: -0.09, rz: -k * 0.34, rx: -0.2, sz: 0.5, c2: gold }, 4);       // its points standing high beside his jaw, gold at their tips
    T.tor(0.1, 0.011, gold, { y: 0.5, z: zf - 0.07, rx: 1.15, c2: gold2 }, 4, 10, Math.PI).oct(0.03, gold, { y: 0.415, z: zf + 0.014, sz: 0.5 }); glowPart(R, 'spine', new THREE.OctahedronGeometry(0.024, 0), GLS[2], 0, 0.415, zf + 0.03, 0.22);       // a chain across his chest, and a stone of glass hung on it
    Hp.cyl(0.19 * b, 0.2 * b, 0.1, navy, { y: 0.03, sz: 0.84, c2: shade(navy, 0.25) }, 10).cyl(0.196 * b, 0.196 * b, 0.016, gold, { y: 0.078, sz: 0.84 }, 10).cyl(0.205 * b, 0.205 * b, 0.016, gold, { y: -0.018, sz: 0.84 }, 10).oct(0.055, gold, { y: 0.03, z: 0.17 * b + 0.022, sz: 0.4, c2: gold2 });       // a wide belt, gold at its edges, and its clasp
    glowPart(R, 'hips', new THREE.OctahedronGeometry(0.03, 0), GLS[3], -0.13 * b, -0.09, 0.17 * b, 0).scale.set(0.6, 1.5, 0.4);       // (a shard of glass hung from it)
    Hp.box(0.13, 0.56, 0.02, navy, { y: -0.25, z: 0.214 * b + 0.012, rx: -0.17, c2: shade(navy, 0.18), sh: 0.8 });       // the coat is open below it too, on navy,
    for (const k of [-1, 1]) Hp.box(0.024, 0.57, 0.024, gold, { x: k * 0.076, y: -0.25, z: 0.214 * b + 0.016, rx: -0.17, c2: gold2 });       // edged in gold to its hem
    for (const [s, k] of [['L', 1], ['R', -1]]) R.P('arm' + s).sph(0.118 * b, gold, { x: k * 0.01, y: 0.035, sx: 1.12, sy: 0.6, c2: gold2, sh: 0.85 }, 8, 6).sph(0.085 * b, coat, { x: k * 0.02, y: 0.07, sx: 1.0, sy: 0.5 }, 8, 5);       // a small pauldron of gold on each shoulder
    R.P('foreR').cyl(0.074 * b, 0.068 * b, 0.05, gold, { y: -0.21, c2: gold2 }, 8);       // a gold cuff on his right sleeve
    glowPart(R, 'foreL', new THREE.CylinderGeometry(0.084 * b, 0.074 * b, 0.275, 6), cry, 0, -0.14, 0, 0);       // his left forearm: crystal, six-sided,
    glowPart(R, 'foreL', new THREE.IcosahedronGeometry(0.108 * b, 0), '#ffffff', 0, -0.29, 0, 0.6);       // and the hand of it, lit from inside,
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.6, m = glowPart(R, 'foreL', new THREE.ConeGeometry(0.022, 0.13, 4), i % 2 ? cry : '#ffffff', Math.cos(a) * 0.045 * b, -0.38, Math.sin(a) * 0.045 * b, 0); m.rotation.set(Math.PI + Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); }       // with fingers of it;
    for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.3, m = glowPart(R, 'foreL', new THREE.OctahedronGeometry(0.03, 0), ['#ffffff', GLS[1], GLS[2]][i], Math.cos(a) * 0.08 * b, -0.1 - i * 0.055, Math.sin(a) * 0.08 * b, 0); m.scale.set(0.45, 2.3, 0.45); }       // facets down the forearm that catch the light
    for (const [x, z, rz] of [[0.05, 0.02, -0.5], [-0.05, 0.03, 0.5], [0, -0.05, 0]]) { const m = glowPart(R, 'foreL', new THREE.ConeGeometry(0.03, 0.15, 4), '#ffffff', x * b, 0.03, z * b, 0); m.rotation.z = rz; }       // (shards of it growing up past his elbow)
    hairCap(H, L.hair, Math.PI * 0.52, -0.42);
    H.sph(0.21, L.hair, { y: 0.37, z: -0.13, sx: 1.04, sy: 0.9, sz: 0.82, c2: shade(L.hair, 0.3) }, 10, 8)       // his hair, swept back,
      .sph(0.11, L.hair, { x: 0.05, y: 0.505, z: 0.15, sx: 1.6, sy: 0.5, sz: 0.75, rz: 0.2, c2: shade(L.hair, 0.3) }, 8, 6)       // a lock of it over his brow,
      .cone(0.09, 0.26, L.hair, { y: 0.3, z: -0.3, rx: -2.0, sz: 0.6 }, 5);       // and to a point at his nape;
    { const hi = shade(L.hair, 0.38), lo = shade(L.hair, -0.18);       // (locks of it, combed back from his brow and standing a little off his head: lighter at their ends)
      for (const [x, y, z, r, len, rx, rz] of [[0, 0.585, 0.06, 0.085, 0.36, -1.08, 0], [0.115, 0.56, 0.05, 0.07, 0.32, -1.12, -0.3], [-0.115, 0.56, 0.05, 0.07, 0.32, -1.12, 0.3], [0.2, 0.47, 0.02, 0.06, 0.3, -1.3, -0.5], [-0.2, 0.47, 0.02, 0.06, 0.3, -1.3, 0.5], [0.06, 0.52, -0.2, 0.07, 0.26, -1.6, -0.15], [-0.07, 0.5, -0.2, 0.07, 0.26, -1.65, 0.18]])
        H.cone(r, len, lo, { x, y, z, rx, rz, sz: 0.62, c2: hi }, 5);
      for (const k of [-1, 1]) H.cone(0.045, 0.15, lo, { x: k * 0.085, y: 0.575, z: 0.2, rx: -0.35, rz: -k * 0.35, sz: 0.6, c2: hi }, 4); }       // and two that will not lie down, over his brow
    for (const k of [-1, 1]) H.cone(0.04, 0.19, L.skin, { x: k * 0.285, y: 0.35, z: -0.04, rz: -k * 0.62, rx: -0.5, sz: 0.5 }, 4).box(0.085, 0.02, 0.03, shade(L.hair, -0.45), { x: k * 0.1, y: 0.385, z: 0.25, rz: k * 0.12 });       // his ears, pointed; and a level brow
    capeGeo(R, 0.46, 0.92, coat); { const q = onStrip(R, 'cape', 0.9); q[0].box(0.48, 0.03, 0.045, gold, { y: q[1] }); }       // the back of his coat, to his calves, gold at its hem,
    R.P('cape').cyl(0.158, 0.158, 0.022, gold, { y: -0.2, z: -0.03, rx: HP2, c2: gold2 }, 6);       // and set in it between his shoulders a six-sided pane of stained glass, in gold:
    for (let i = 0; i < 3; i++) { const m = glowPart(R, 'cape', new THREE.CircleGeometry(0.132, 2, i * 2.0944 + 0.5236, 2.0944), GLS[[2, 0, 4][i]], 0, -0.2, -0.045, 0); m.rotation.y = Math.PI; }       // three lozenges of it
    R.nb('gsh', 0.36 * b, 1.1, 0.2, R.B.body);       // the shards that turn in the air by his crystal hand
    for (let i = 0; i < 3; i++) { const a = i * 2.0944, m = glowPart(R, 'gsh', new THREE.OctahedronGeometry(0.07, 0), GLS[[0, 1, 2][i]], Math.cos(a) * 0.23, (i - 1) * 0.08, Math.sin(a) * 0.23, 0.2); m.scale.set(0.5, 1.5, 0.22); m.rotation.set(0.4 * (i - 1), a, 0.5); }
    const W = R.P('wpnR');       // the lance: slender, banded in gold, a long point of crystal at its head and a bead of it at its foot
    W.cyl(0.017, 0.02, 1.5, dark, { y: 0.25, c2: shade(dark, 0.5) }, 6).cyl(0.027, 0.027, 0.03, gold, { y: 0.12 }, 6).cyl(0.027, 0.027, 0.03, gold, { y: -0.12 }, 6).cyl(0.04, 0.024, 0.07, gold, { y: 1.0, c2: gold2 }, 6);
    for (const k of [-1, 1]) W.cone(0.022, 0.14, gold, { x: k * 0.06, y: 1.05, rz: -k * 0.9, c2: gold2 }, 4);
    glowPart(R, 'wpnR', new THREE.ConeGeometry(0.05, 0.4, 4), cry, 0, 1.23, 0, 0.5); glowPart(R, 'wpnR', new THREE.OctahedronGeometry(0.035, 0), cry, 0, -0.52, 0, 0);
    return { style: 'weave' };
  },
  hana(R, L) {       // the last of a clan of paper-weavers: black hair in a knot with two pins through it, a porcelain mask at the right side of her head; a crimson robe over black, crossed at the breast and edged with gold, sheets of it layered on her shoulders, wide cuffs; a broad sash with a bow behind; a skirt of paper pleats over a black underskirt, and a folded fan of paper down her back; a great folding blade in her right hand, shears in her left (shA, shB: its two blades); and four paper cranes about her (crn0..3, each with its wings crn0L, crn0R: animHero)
    const b = R.b, zf = 0.158 * b, red = L.body, redD = shade(red, -0.3), redL = shade(red, 0.2), gold = L.trim, gold2 = shade(gold, 0.4), goldD = shade(gold, -0.3), blk = L.robe || '#1d1519', blk2 = shade(blk, 0.3), obi = L.obi || blk, maskC = L.mask || '#f4efe6', lip = L.lip || '#b3262e', bladeC = L.blade || red, steel = L.steel || '#e9d9b0', c1 = L.crane || '#ff5a4a', c2 = L.crane2 || '#ffcf5a';
    baseBody(R, { body: red, body2: redL, trim: obi, skin: L.skin, sleeve: red, fore: red, glove: L.skin, pants: blk, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    // the robe crossed at her breast: a black collar under it, a little of her throat, and the two gold edges coming down to the sash
    const U = bustOn(R, red, { r: 0.106, k: 0.85 }); neckV(R, L.skin, { w: 0.058, h: 0.12, y: 0.435 });
    T.cyl(0.1, 0.115, 0.05, blk, { y: 0.5, c2: blk2 }, 8);
    for (const k of [-1, 1]) { U.P.box(0.028, 0.25, 0.02, gold, { x: k * 0.05, y: 0.04, z: U.front * 0.9, rz: k * 0.52, c2: gold2 }); T.box(0.03, 0.17, 0.02, gold, { x: -k * 0.06 * b, y: 0.24, z: zf * 0.86, rz: k * 0.5, c2: gold2 }); }
    // sheets of paper layered on her shoulders, each a little smaller than the one under it and edged with gold
    for (const [s, k] of [['L', 1], ['R', -1]]) { const A = R.P('arm' + s);
      for (let i = 0; i < 3; i++) { const w = 0.25 - i * 0.045, d = 0.27 - i * 0.04; A.box(w, 0.016, d, i % 2 ? redL : red, { x: k * (0.035 - i * 0.012), y: -0.035 + i * 0.034, rz: k * (0.62 - i * 0.1), c2: redL }).box(0.022, 0.02, d + 0.004, gold, { x: k * (0.035 - i * 0.012 + Math.cos(0.62 - i * 0.1) * w / 2), y: -0.035 + i * 0.034 - Math.sin(0.62 - i * 0.1) * w / 2, rz: k * (0.62 - i * 0.1), c2: gold2 }); }
      // wide cuffs: the sleeve opens out to the wrist, black within, a band of gold at its edge
      R.P('fore' + s).cyl(0.074 * b, 0.142 * b, 0.21, red, { y: -0.15, sz: 0.82, c2: redD, sh: 0.8 }, 8).cyl(0.145 * b, 0.147 * b, 0.026, gold, { y: -0.262, sz: 0.82, c2: gold2 }, 8).cyl(0.12 * b, 0.132 * b, 0.02, blk, { y: -0.272, sz: 0.8 }, 8); }
    // the sash: broad and black, a gold cord round it knotted in front, its bow behind
    T.cyl(0.17 * b, 0.176 * b, 0.16, obi, { y: 0.11, sz: 0.8, c2: blk2 }, 12).cyl(0.18 * b, 0.18 * b, 0.022, gold, { y: 0.115, sz: 0.8, c2: gold2 }, 12).sph(0.03, lip, { y: 0.115, z: 0.146 * b, sz: 0.7 }, 6, 5)
      .box(0.3, 0.15, 0.075, obi, { y: 0.14, z: -zf - 0.035, c2: blk2 }).box(0.08, 0.18, 0.085, gold, { y: 0.14, z: -zf - 0.04, c2: gold2 });
    for (const k of [-1, 1]) T.box(0.07, 0.24, 0.03, obi, { x: k * 0.07, y: -0.02, z: -zf - 0.05, rz: k * 0.2, c2: blk2 });
    // a folded fan of paper down her back, from between her shoulders: five blades of it, crimson and gold by turns
    for (let i = -2; i <= 2; i++) { const sp = i * 0.33, len = 0.62 - Math.abs(i) * 0.06; T.cone(0.085, len, i % 2 ? gold : red, { x: Math.sin(sp) * len / 2, y: 0.43 - Math.cos(sp) * len / 2, z: -zf - 0.07 - (2 - Math.abs(i)) * 0.006, rz: sp, sz: 0.1, c2: i % 2 ? gold2 : redL, sh: 0.7 }, 4); }
    // the skirt: black beneath, and over it pleats of paper that open out towards the hem, light and dark by turns, each with a gold foot; and a shorter row of points over those
    Hp.cyl(0.19 * b, 0.3 * b, 0.5, blk, { y: -0.23, sz: 0.88, c2: blk2, sh: 0.68 }, 12);
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, g = new THREE.BoxGeometry(0.15 * b, 0.47, 0.014), h = new THREE.BoxGeometry(0.15 * b, 0.035, 0.018);
      g.rotateX(-0.25); g.translate(0, -0.235, 0.262 * b); h.rotateX(-0.25); h.translate(0, -0.455, 0.317 * b);
      Hp.add(g, i % 2 ? red : redD, { ry: a, c2: i % 2 ? redL : red, sh: 0.72 }).add(h, gold, { ry: a, c2: gold2 }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = new THREE.ConeGeometry(0.105 * b, 0.3, 4); g.rotateX(Math.PI); g.scale(1, 1, 0.12); g.rotateX(-0.3); g.translate(0, -0.11, 0.25 * b); Hp.add(g, i % 2 ? gold : redL, { ry: a, c2: i % 2 ? gold2 : shade(redL, 0.15), sh: 0.75 }); }
    // her head: hair drawn up into a knot high at the back, a gold band under it, two long pins through it with red ends; a lock by each ear, a parted fringe; dark brows, red lips
    { const hi = shade(L.hair, 0.16);
      hairCap(H, L.hair, Math.PI * 0.58, -0.32); H.sph(0.205, L.hair, { y: 0.33, z: -0.125, sx: 1.12, sz: 0.9, c2: hi }, 10, 8);
      H.sph(0.125, L.hair, { y: 0.655, z: -0.12, sy: 0.82, c2: hi }, 10, 8).cyl(0.075, 0.095, 0.05, gold, { y: 0.575, z: -0.11, c2: gold2 }, 8);
      for (const k of [-1, 1]) { H.cyl(0.011, 0.011, 0.52, gold, { y: 0.665, z: -0.12, rz: k * 1.12, c2: gold2 }, 5).sph(0.028, lip, { x: -k * 0.235, y: 0.78, z: -0.12 }, 6, 5);
        H.sph(0.058, L.hair, { x: k * 0.238, y: 0.25, z: 0.08, sy: 2.3, sz: 0.7, c2: hi }, 6, 6).sph(0.1, L.hair, { x: k * 0.12, y: 0.535, z: 0.165, sx: 1.3, sy: 0.4, sz: 0.6, rz: -k * 0.5, c2: hi }, 8, 5)
          .box(0.085, 0.016, 0.02, shade(L.hair, -0.2), { x: k * 0.1, y: 0.39, z: 0.25, rz: -k * 0.14 }); }
    }
    // the mask, worn at the right side of her head on its cord: white, two dark slits for eyes, a red brow over each and a red mouth
    H.sph(0.165, maskC, { x: -0.2, y: 0.47, z: 0.045, sx: 0.42, sy: 1.12, sz: 0.88, c2: '#ffffff', sh: 0.9 }, 10, 8).tor(0.268, 0.009, lip, { y: 0.47, z: -0.01, rx: HP2 + 0.2 }, 4, 16);
    for (const q of [-1, 1]) H.box(0.014, 0.02, 0.058, '#1b1b22', { x: -0.27, y: 0.5, z: 0.045 + q * 0.062, rx: q * 0.25 }).box(0.014, 0.014, 0.05, lip, { x: -0.266, y: 0.545, z: 0.045 + q * 0.062, rx: q * 0.4 });
    H.box(0.014, 0.014, 0.05, lip, { x: -0.262, y: 0.4, z: 0.045 });
    // the great folding blade, in her right hand: a long leaf of crimson with a gold back, a second leaf folded against it at the foot, a gold guard, a black grip and a ring at its end
    const W = R.P('wpnR');
    W.cyl(0.021, 0.024, 0.26, blk, { y: -0.02, c2: blk2 }, 6).tor(0.04, 0.012, gold, { y: -0.19, c2: gold2 }, 4, 10).box(0.19, 0.03, 0.05, gold, { y: 0.125, c2: gold2 }).sph(0.026, lip, { y: 0.125, z: 0.03 }, 6, 5)
      .cone(0.105, 1.12, bladeC, { y: 0.7, sz: 0.13, c2: shade(bladeC, 0.35), sh: 0.75 }, 4).cone(0.06, 0.52, gold, { x: 0.045, y: 0.41, z: 0.008, sz: 0.1, rz: -0.07, c2: gold2 }, 4).box(0.016, 0.72, 0.03, gold, { x: -0.052, y: 0.5, rz: 0.08, c2: gold2 });
    // the shears, in her left: two long blades on a pin, and a ring for the hand at the other end of each
    const WL = R.P('wpnL'); WL.cyl(0.03, 0.03, 0.05, gold, { y: 0.2, rx: HP2, c2: gold2 }, 8); glowPart(R, 'wpnL', new THREE.SphereGeometry(0.02, 6, 5), c1, 0, 0.2, 0.03, 0);
    for (const [n, k] of [['shA', 1], ['shB', -1]]) { R.nb(n, 0, 0.2, 0, R.B.wpnL).rotation.z = k * 0.24;
      R.P(n).cone(0.07, 0.7, steel, { y: 0.36, z: k * 0.008, sz: 0.09, c2: '#ffffff', sh: 0.8 }, 4).box(0.014, 0.5, 0.016, gold, { x: k * 0.03, y: 0.27, z: k * 0.008, rz: k * 0.07, c2: gold2 })
        .box(0.024, 0.2, 0.02, gold, { x: -k * 0.02, y: -0.1, rz: -k * 0.18, c2: gold2 }).tor(0.058, 0.016, gold, { x: -k * 0.05, y: -0.25, c2: gold2 }, 5, 12); }
    // her cranes: four of them in the air about her shoulders (their places: userData.p0; animHero moves them and beats their wings)
    [[-0.5, 1.5, -0.32, 0.15, c1], [0.52, 1.72, -0.28, 0.13, c2], [-0.18, 2.06, -0.42, 0.11, c2], [0.3, 1.24, -0.5, 0.12, c1]].forEach(([x, y, z, s, c], i) => {
      const n = 'crn' + i, bn = R.nb(n, x, y, z, R.B.body); bn.userData.p0 = [x, y, z]; bn.userData.i = i;
      R.P(n).add(craneGeo(s, 0), c, { flat: true, c2: shade(c, 0.35), sh: 0.75 });
      for (const [w, k] of [['L', 1], ['R', -1]]) { R.nb(n + w, k * 0.1 * s, 0.1 * s, 0, bn); R.P(n + w).add(craneGeo(s, k), shade(c, 0.12), { flat: true, c2: shade(c, 0.5), sh: 0.8 }); }
      const h = halo(c, s * 5, 0.45); bn.add(h);
    });
    return { style: 'fold' };
  },
  sari(R, L) {       // a nomad of the time-worn desert: short dark hair, brass goggles pushed up into it; a teal cowl and a sleeveless tunic under a harness of straps; a wide belt with a round brass buckle, a pouch at her hip, a tabard to the knee front and back (tabF, tabB: lifted by her knees, animHero); baggy trousers into boots; a brass gauntlet on her right arm, her left forearm wrapped; the great hourglass on her back (glass: gone from it while it is thrown); and in her left hand a staff headed with cogs that turn (cog0..3)
    const b = R.b, zf = 0.158 * b, teal = L.body, tealD = shade(teal, -0.28), brass = L.trim, br2 = shade(brass, 0.4), brD = shade(brass, -0.3), lea = L.leather || '#6b4a2c', leaD = shade(lea, -0.3), scarf = L.scarf || tealD, lens = L.lens || '#6fe0d8', sandC = L.sand || '#ffd76a', star = L.star || '#b79cff', tan = '#c8b088', wood = '#5a4028', glassC = '#cfe9ee';
    baseBody(R, { body: teal, body2: shade(teal, 0.12), trim: lea, skin: L.skin, sleeve: L.skin, fore: L.skin, glove: lea, pants: L.pants, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    // the cowl: wound thick about her neck, a fold of it lying on her chest and an end of it down her back
    T.tor(0.135, 0.062, scarf, { y: 0.535, rx: HP2, c2: shade(scarf, 0.22), sh: 0.8 }, 6, 12).sph(0.135, scarf, { y: 0.475, z: 0.075 * b, sx: 1.15, sy: 0.46, sz: 0.8, c2: shade(scarf, 0.2), sh: 0.8 }, 8, 6).cone(0.085, 0.24, scarf, { x: 0.06, y: 0.4, z: -zf - 0.03, rx: Math.PI - 0.2, sz: 0.4, c2: shade(scarf, 0.2) }, 5);
    for (const k of [-1, 1]) T.sph(0.095 * b, teal, { x: k * 0.2 * b, y: 0.475, sx: 1.0, sy: 0.5, sz: 0.9, c2: shade(teal, 0.15), sh: 0.85 }, 8, 5);       // the tunic's shoulders: it has no sleeves
    // her figure under the tunic, and the harness over it: a strap over each shoulder, one round her under them, brass where they meet
    const U = bustOn(R, teal, { r: 0.11, k: 0.8 });
    for (const k of [-1, 1]) { U.P.box(0.042, 0.19, 0.018, lea, { x: k * U.x * 0.95, y: 0.015, z: U.front + 0.003, c2: shade(lea, 0.25) }).box(0.052, 0.034, 0.024, brass, { x: k * U.x * 0.95, y: 0.05, z: U.front + 0.006, c2: br2 });
      T.box(0.042, 0.16, 0.018, lea, { x: k * 0.085 * b, y: 0.135, z: zf + 0.006, rz: k * 0.12, c2: shade(lea, 0.25) }).box(0.042, 0.5, 0.018, lea, { x: k * 0.085 * b, y: 0.27, z: -zf - 0.012, rz: -k * 0.1 }); }
    T.cyl(0.158 * b, 0.162 * b, 0.04, lea, { y: 0.215, sz: 0.78, c2: shade(lea, 0.25) }, 10).box(0.06, 0.05, 0.024, brass, { y: 0.215, z: 0.125 * b + 0.012, c2: br2 });
    // the belt: wide leather, a round brass buckle with a stone in it; a second, narrower, slung low to carry the pouch at her right hip
    Hp.cyl(0.198 * b, 0.204 * b, 0.1, lea, { y: 0.035, sz: 0.84, c2: shade(lea, 0.25) }, 12).cyl(0.058, 0.058, 0.026, brass, { y: 0.035, z: 0.168 * b + 0.016, rx: HP2, c2: br2 }, 10).cyl(0.034, 0.034, 0.034, brD, { y: 0.035, z: 0.168 * b + 0.016, rx: HP2 }, 8)
      .tor(0.207 * b, 0.02, leaD, { y: -0.035, rx: HP2 + 0.16 }, 4, 14)
      .box(0.105, 0.115, 0.07, lea, { x: -0.19 * b, y: -0.09, z: 0.075, c2: shade(lea, 0.2) }).box(0.112, 0.045, 0.076, shade(lea, 0.18), { x: -0.19 * b, y: -0.04, z: 0.075 }).box(0.03, 0.03, 0.012, brass, { x: -0.19 * b, y: -0.065, z: 0.116 });
    glowPart(R, 'hips', new THREE.SphereGeometry(0.02, 6, 5), lens, 0, 0.035, 0.168 * b + 0.036, 0);
    // the tabard: a panel of the tunic's cloth to the knee before her and a longer one behind, edged, their hems ragged
    R.nb('tabF', 0, -0.015, 0.166 * b, R.B.hips).rotation.x = -0.05; R.nb('tabB', 0, -0.015, -0.166 * b, R.B.hips).rotation.x = 0.05;
    for (const [n, len, k] of [['tabF', 0.44, 1], ['tabB', 0.48, -1]]) { const P = R.P(n);
      P.box(0.19, len, 0.036, teal, { y: -len / 2, z: k * 0.018, c2: tealD, sh: 0.72 });
      for (const q of [-1, 1]) P.box(0.02, len, 0.04, tan, { x: q * 0.094, y: -len / 2, z: k * 0.019, c2: shade(tan, -0.2) });
      for (let i = 0; i < 4; i++) P.cone(0.034, 0.07 + (i % 2) * 0.05, tealD, { x: (i - 1.5) * 0.05, y: -len - 0.03 - (i % 2) * 0.02, z: k * 0.018, rx: Math.PI, sz: 0.5 }, 4); }
    // baggy trousers gathered into her boots; the boots turned down at the top in the tunic's colour, a strap and a buckle on each
    for (const s of ['L', 'R']) {
      R.P('leg' + s).cyl(0.136 * b, 0.152 * b, 0.33, L.pants, { y: -0.19, c2: shade(L.pants, 0.14), sh: 0.8 }, 8);
      R.P('shin' + s).sph(0.148 * b, L.pants, { y: -0.035, sy: 0.72, c2: shade(L.pants, 0.12), sh: 0.8 }, 8, 6).cyl(0.112 * b, 0.106 * b, 0.1, tealD, { y: -0.125, c2: shade(tealD, 0.2) }, 8).cyl(0.108 * b, 0.108 * b, 0.028, lea, { y: -0.235 }, 8).box(0.04, 0.036, 0.02, brass, { y: -0.235, z: 0.105 * b });
    }
    // her left arm: a brass band above the elbow, the forearm wrapped in leather to the knuckles
    R.P('armL').cyl(0.074 * b, 0.074 * b, 0.036, brass, { y: -0.13, c2: br2 }, 8);
    R.P('foreL').cyl(0.07 * b, 0.064 * b, 0.19, lea, { y: -0.135, c2: shade(lea, 0.2) }, 8).cyl(0.073 * b, 0.073 * b, 0.022, leaD, { y: -0.07 }, 8).cyl(0.069 * b, 0.069 * b, 0.022, leaD, { y: -0.19 }, 8);
    // her right arm: the gauntlet. A strap above the elbow, a flared cuff with two little pipes at it, plates down the forearm, a stone on the wrist, and a fist of brass with plated fingers
    R.P('armR').cyl(0.076 * b, 0.076 * b, 0.05, lea, { y: -0.12 }, 8).box(0.035, 0.035, 0.02, brass, { y: -0.12, z: 0.072 * b });
    const GA = R.P('foreR');
    GA.cyl(0.108 * b, 0.09 * b, 0.07, brass, { y: -0.02, c2: br2 }, 8).cyl(0.09 * b, 0.08 * b, 0.22, brass, { y: -0.15, c2: brD, sh: 0.85 }, 8).cyl(0.094 * b, 0.094 * b, 0.022, br2, { y: -0.1 }, 8).cyl(0.088 * b, 0.088 * b, 0.022, br2, { y: -0.2 }, 8)
      .sph(0.102 * b, brass, { y: -0.3, sy: 0.92, c2: br2, sh: 0.85 }, 8, 6).box(0.15 * b, 0.05, 0.1 * b, brD, { y: -0.345, z: 0.012 }).box(0.16 * b, 0.03, 0.06 * b, brass, { y: -0.375, z: 0.03, c2: br2 });
    for (const k of [-1, 1]) GA.cyl(0.014, 0.014, 0.1, brD, { x: k * 0.04, y: 0.04, z: -0.075 * b, rx: 0.3 }, 5).cyl(0.02, 0.016, 0.03, brass, { x: k * 0.04, y: 0.1, z: -0.09 * b, rx: 0.3 }, 5);
    glowPart(R, 'foreR', new THREE.SphereGeometry(0.03, 8, 6), lens, 0, -0.235, 0.088 * b, 0.28).scale.set(1, 1, 0.6);
    // her head: hair cut short and never combed, a brow under it, and the goggles up on her forehead on their strap
    { const hi = shade(L.hair, 0.3), lo = shade(L.hair, -0.12);
      hairCap(H, L.hair, Math.PI * 0.56, -0.36); H.sph(0.2, L.hair, { y: 0.35, z: -0.13, sx: 1.14, sy: 0.98, sz: 0.9, c2: hi }, 10, 8);
      for (const [x, y, z, r, sx, sy, sz, rz] of [[0.03, 0.555, 0.03, 0.085, 1.5, 0.42, 1.3, 0.2], [0.15, 0.515, 0.0, 0.08, 1.2, 0.45, 1.3, -0.5], [-0.15, 0.51, -0.02, 0.08, 1.2, 0.45, 1.3, 0.55], [0.07, 0.5, -0.19, 0.085, 1.3, 0.5, 1.1, -0.2], [-0.09, 0.47, -0.21, 0.085, 1.3, 0.55, 1.1, 0.3], [0, 0.3, -0.25, 0.12, 1.5, 1.0, 0.7, 0]])
        H.sph(r, lo, { x, y, z, sx, sy, sz, rz, c2: hi, sh: 0.8 }, 7, 5);       // (locks of it, lying every way)
      for (const [x, y, z, len, rx, rz] of [[0.06, 0.61, -0.02, 0.13, -0.5, -0.5], [-0.1, 0.59, -0.04, 0.12, -0.6, 0.6], [0.2, 0.5, -0.1, 0.12, -0.9, -1.0], [-0.21, 0.48, -0.12, 0.12, -1.0, 1.05], [0.0, 0.52, -0.27, 0.13, -1.5, 0.1]])
        H.cone(0.06, len, lo, { x, y, z, rx, rz, sz: 0.8, c2: hi }, 5);       // (and the ends of a few that will not lie down)
      for (const k of [-1, 1]) H.sph(0.07, L.hair, { x: k * 0.235, y: 0.3, z: 0.07, sy: 1.7, sz: 0.7 }, 6, 5).box(0.088, 0.02, 0.03, shade(L.hair, -0.4), { x: k * 0.1, y: 0.385, z: 0.25, rz: -k * 0.1 });
      H.cone(0.05, 0.14, lo, { x: 0.12, y: 0.47, z: 0.215, rx: 1.1, rz: -0.5, sz: 0.6, c2: hi }, 4).cone(0.045, 0.12, lo, { x: -0.15, y: 0.46, z: 0.2, rx: 1.2, rz: 0.6, sz: 0.6, c2: hi }, 4); }
    H.tor(0.262, 0.022, lea, { y: 0.43, z: -0.01, rx: HP2 + 0.12 }, 4, 16);
    for (const k of [-1, 1]) { H.cyl(0.062, 0.07, 0.065, brass, { x: k * 0.082, y: 0.452, z: 0.232, rx: HP2 - 0.32, c2: br2 }, 10).cyl(0.072, 0.072, 0.02, brD, { x: k * 0.082, y: 0.443, z: 0.206, rx: HP2 - 0.32 }, 10);
      const m = glowPart(R, 'head', new THREE.CircleGeometry(0.049, 12), lens, k * 0.082, 0.463, 0.2645, 0); m.rotation.x = -0.32; }
    H.box(0.05, 0.03, 0.03, brass, { y: 0.45, z: 0.228, rx: -0.32 });
    // the hourglass on her back, slung a little askew: two brass ends, three posts between them, and the glass: the upper bulb clear with a star in it, the lower full of sand
    { const g = R.nb('glass', 0.03, 0.36, -zf - 0.19, R.B.spine); g.rotation.z = 0.32; g.rotation.x = 0.1; const P = R.P('glass');
      for (const k of [-1, 1]) P.cyl(0.165, 0.165, 0.04, brass, { y: k * 0.255, c2: br2 }, 10).cyl(0.135, 0.15, 0.03, brD, { y: k * 0.225 }, 10).sph(0.128, k > 0 ? glassC : sandC, { y: k * 0.118, sy: 0.95, c2: k > 0 ? '#ffffff' : shade(sandC, 0.3), sh: 0.85 }, 10, 8);
      P.cyl(0.036, 0.036, 0.07, glassC, {}, 8).cyl(0.05, 0.05, 0.016, brass, {}, 8);
      for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5; P.cyl(0.015, 0.015, 0.5, brass, { x: Math.cos(a) * 0.14, z: Math.sin(a) * 0.14, c2: br2 }, 5); }
      glowPart(R, 'glass', new THREE.OctahedronGeometry(0.035, 0), star, 0, 0.13, 0, 0.3); glowPart(R, 'glass', new THREE.SphereGeometry(0.06, 8, 6), sandC, 0, -0.14, 0, 0.45).scale.set(1.5, 0.8, 1.5); }
    // the staff, in her left hand: a spike at its foot, brass bands, and at its head four cogs of brass on their own pins, a light at the hub of the greatest
    const W = R.P('wpnL');
    W.cyl(0.02, 0.024, 1.5, wood, { y: 0.2, c2: shade(wood, 0.3) }, 6).cone(0.032, 0.15, brass, { y: -0.62, rx: Math.PI, c2: br2 }, 5).cyl(0.033, 0.033, 0.045, brass, { y: -0.52 }, 6).cyl(0.03, 0.03, 0.035, brass, { y: 0.1 }, 6).cyl(0.03, 0.03, 0.035, brass, { y: -0.12 }, 6)
      .cyl(0.05, 0.03, 0.1, brass, { y: 0.94, c2: br2 }, 6).box(0.3, 0.035, 0.03, brD, { x: 0.01, y: 0.99, z: -0.022 }).box(0.035, 0.34, 0.03, brD, { x: 0.05, y: 1.14, z: -0.022, rz: -0.28 });
    for (const [i, x, y, z, r, n] of [[0, 0, 1.15, 0, 0.135, 10], [1, 0.165, 0.985, 0.012, 0.082, 8], [2, -0.155, 1.0, -0.012, 0.07, 7], [3, 0.1, 1.325, 0.012, 0.052, 6]]) { R.nb('cog' + i, x, y, z, R.B.wpnL); cogOn(R.P('cog' + i), r, i === 2 ? br2 : brass, n, 0.032); }
    glowPart(R, 'cog0', new THREE.SphereGeometry(0.04, 8, 6), sandC, 0, 0, 0.012, 0.55);
    return { style: 'chrono' };
  },
  halvar(R, L) {       // a wanderer with a lantern where his heart was. Lean and scarred; dark hair grown long and wild, in locks over his brow and down the sides of his face, in tufts behind, and tied up high at the back where it sprays from the tie; two braids bound with jade and brass down the right side of his face (pony); a sleeveless tunic of saffron with a broad dark band down each edge of its open front, ragged at the armholes, over a broad dark sash and wide charcoal trousers gathered below the knee; two turns of rope over the sash, a pouch at his left hip and the rope's beaded ends behind it (scarf), a tag of brass at his right; the tunic's skirts before and behind, torn into tongues (hvF, hvB: lifted by his knees, animHero); a studded bracer of hide on his right forearm, the left bound in rope; fists in wraps of hide; shins bound in hide and cord; a rope about his neck with tags of brass on it; and hung from that, set in his breastbone, the lantern: jade under a roof of brass, with the flame in its round window (lant; lcore: the flame, which beats: animHero), and its light in cracks in the skin about it. The Sovereign is built on the same bones and hidden until he lets it out (sov, sovH, sovL, sovR, sovT: a mantle of flame on his shoulders, a crest of it at his brow, his eyes and his fists alight, and three tails of it behind him on a chain of their own: wtail)
    const b = R.b, zf = 0.16 * b, cloth = L.body, cl2 = shade(cloth, 0.16), clD = shade(cloth, -0.3), under = L.cloth2 || '#3d3936', un2 = shade(under, 0.22), rope = L.rope || '#b89a6a', rp2 = shade(rope, 0.25), brass = L.trim, br2 = shade(brass, 0.4), brD = shade(brass, -0.3),
      jade = L.jade || '#3fae8a', jd2 = shade(jade, 0.35), wrap = L.wrap || '#5a4030', wr2 = shade(wrap, 0.25), linen = L.linen || '#cdbb96', bead = L.bead || brass, glow = L.glow, core = L.core || '#ffffff', hair = L.hair, hi = shade(hair, 0.16), scar = shade(L.skin, 0.22), Gs = {}, GP = (bn, c) => Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB());       // (GP: what is alight on a bone, in one colour, as one piece)
    const stain = shade(cloth, -0.4), wrD = shade(wrap, -0.25), tag = (P, x, y, z, w, h, o) => P.box(w, h, 0.012, brass, Object.assign({ x, y, z, c2: br2 }, o)).box(w * 0.5, h * 0.5, 0.016, brD, Object.assign({ x, y, z }, o));       // (a tag of brass with a mark cut in it)
    baseBody(R, { body: shade(L.skin, -0.07), body2: L.skin, trim: under, skin: L.skin, sleeve: L.skin, fore: L.skin, glove: wrap, pants: L.pants, boot: L.boot });
    R.nb('hvTop', 0, 0, 0, R.B.spine);       // (Version 70: what he wears above the sash, apart from him: his chest is bare under it, and while the Sovereign is out the tunic is not there: setForm)
    const T = R.P('spine'), TP = R.P('hvTop'), H = R.P('head'), Hp = R.P('hips'), zt = zf + 0.009, rSh = 0.223 * b;
    TP.cyl(rSh * 1.04, 0.176 * b, 0.455, cloth, { y: 0.25, sz: 0.76, c2: cl2, sh: 0.75 }, 10).sph(rSh * 1.04, cl2, { y: 0.46, sy: 0.42, sz: 0.76, sh: 0.9 }, 10, 6);
    for (const k of [-1, 1]) TP.sph(0.117 * b, cl2, { x: k * 0.092 * b, y: 0.375, z: 0.09 * b, sy: 0.72, sz: 0.63, c2: shade(cl2, 0.06), sh: 0.85 }, 8, 6);
    // the tunic on his chest: sleeveless, open in a deep V to the lantern, with a broad dark band down each edge of it, the left laid over the right; a broad dark sash at his waist; and the armholes hung with what is left of the sleeves
    TP.cone(0.13, 0.34, L.skin, { y: 0.36, z: 0.17 * b, rx: Math.PI, sz: 0.2, c2: shade(L.skin, 0.06), sh: 0.9 }, 4);
    T.cyl(0.19 * b, 0.186 * b, 0.19, under, { y: 0.095, sz: 0.8, c2: un2, sh: 0.8 }, 10).tor(0.189 * b, 0.012, un2, { y: 0.1, rx: HP2, sy: 0.8 }, 4, 14);
    for (const k of [-1, 1]) { TP.box(0.062, 0.37, 0.026, under, { x: k * 0.088, y: 0.37, z: zt - 0.003 + (k > 0 ? 0.006 : 0), rz: -k * 0.36, ry: k * 0.3, c2: un2 });
      for (let i = 0; i < 6; i++) { const q = (i - 2.5) / 2.5, up = Math.cos(q * 1.3), ln = 0.07 + (i % 2) * 0.06 + (i % 3) * 0.02, x0 = k * (0.215 * b), y0 = 0.4 + up * 0.11, z0 = q * 0.125;
        spikeOn(TP, 0.045, i % 3 ? under : stain, [x0, y0, z0], [x0 + k * (0.035 + ln * 0.45), y0 - ln * (1.05 - up * 0.35), z0 + q * 0.035], { sz: 0.5, c2: i % 3 ? un2 : cloth }); } }
    for (const [x, y, rz, ln] of [[-0.052, 0.455, 0.55, 0.075], [0.048, 0.47, -0.45, 0.065], [-0.012, 0.505, 0.12, 0.05], [0.03, 0.435, -1.15, 0.04], [-0.035, 0.42, 1.2, 0.035]]) GP('spine', glow).box(0.007, ln, 0.005, '#fff', { x, y, z: zt + 0.004 - Math.abs(x) * 0.12, rz });       // the lantern's light in his skin, in cracks about it
    T.box(0.01, 0.07, 0.008, scar, { x: 0.155 * b, y: 0.5, z: 0.1, rz: 0.5 });
    // the rope about his neck that the lantern hangs by, knotted either side, with tags of brass on it
    TP.tor(0.118, 0.021, rope, { y: 0.535, rx: HP2 + 0.16, c2: rp2 }, 5, 12);
    for (const k of [-1, 1]) { spikeOn(TP, 0.02, rope, [k * 0.105, 0.535, zt - 0.035], [k * 0.02, 0.4, zt + 0.012], { c2: rp2 }, 5); TP.cyl(0.019, 0.019, 0.17, rope, { x: k * 0.062, y: 0.47, z: zt - 0.008, rz: -k * 0.54, rx: 0.2, c2: rp2 }, 5).sph(0.03, rp2, { x: k * 0.098, y: 0.52, z: zt - 0.022, c2: rope }, 6, 5); }
    TP.box(0.01, 0.06, 0.01, rope, { x: -0.118, y: 0.475, z: zt - 0.012 }).sph(0.013, wrD, { x: -0.118, y: 0.44, z: zt - 0.008 }, 5, 4).box(0.01, 0.045, 0.01, rope, { x: 0.122, y: 0.485, z: zt - 0.014 });
    tag(TP, -0.118, 0.385, zt - 0.004, 0.046, 0.085, { rz: 0.08 }); tag(TP, 0.122, 0.425, zt - 0.008, 0.036, 0.06, { rz: -0.1 });
    // the lantern in his breastbone: a body of jade six-sided under a roof of brass, a foot of brass below, and a round window in it bound with brass, where the flame is
    { R.nb('lant', 0, 0.315, zf + 0.004, R.B.spine); const at = o => Object.assign({}, o, { y: (o.y || 0) + 0.315, z: (o.z || 0) + zf + 0.004 }),       // (the bone is only where the flame is hung: the lantern itself is of a piece with his chest, one thing to draw and not two)
        Ln = { sph(r, c, o, w, h) { T.sph(r, c, at(o), w, h); return Ln; }, cone(r, h, c, o, n) { T.cone(r, h, c, at(o), n); return Ln; }, cyl(a, d, h, c, o, n) { T.cyl(a, d, h, c, at(o), n); return Ln; }, tor(r, t, c, o, a, d) { T.tor(r, t, c, at(o), a, d); return Ln; }, box(w, h, d, c, o) { T.box(w, h, d, c, at(o)); return Ln; } };
      Ln.sph(0.104, jade, { sy: 0.98, sz: 0.6, c2: jd2, flat: true }, 6, 4).cone(0.092, 0.056, brass, { y: 0.122, sz: 0.65, c2: br2, flat: true }, 6).cyl(0.04, 0.056, 0.022, brD, { y: 0.09, sz: 0.65 }, 6).sph(0.017, br2, { y: 0.158 }, 6, 5)
        .cyl(0.06, 0.04, 0.03, brass, { y: -0.103, sz: 0.65, c2: br2 }, 6).sph(0.016, brass, { y: -0.13, c2: br2 }, 6, 5).tor(0.043, 0.01, brass, { z: 0.056, c2: br2 }, 4, 10);
      for (const k of [-1, 1]) Ln.box(0.012, 0.15, 0.014, brass, { x: k * 0.092, z: 0.02, c2: br2 });
      GP('spine', glow).cone(0.014, 0.05, '#fff', at({ x: 0.075, y: 0.085, z: 0.05, rz: -0.6 }), 4).cone(0.01, 0.035, '#fff', at({ x: 0.105, y: 0.125, z: 0.045, rz: -0.25 }), 4);       // (and a lick of it gets out)
      R.nb('lcore', 0, 0, 0.042, R.B.lant); glowPart(R, 'lcore', new THREE.SphereGeometry(0.036, 8, 6), glow, 0, 0, 0, 0.5); }
    // his hips: the tunic over them; two turns of rope over the sash, knotted before; a pouch at his left hip; a tag of brass hung at his right
    Hp.cyl(0.204 * b, 0.23 * b, 0.13, cloth, { y: -0.045, sz: 0.85, c2: cl2, sh: 0.8 }, 10)
      .tor(0.206 * b, 0.024, rope, { y: 0.055, rx: HP2 - 0.05, sy: 0.84, c2: rp2 }, 5, 14).tor(0.21 * b, 0.022, rp2, { y: 0.012, rx: HP2 + 0.09, sy: 0.84, c2: rope }, 5, 14).sph(0.04, rope, { x: -0.03, y: 0.035, z: 0.178 * b, c2: rp2 }, 6, 5).sph(0.028, rp2, { x: 0.012, y: 0.02, z: 0.184 * b }, 6, 5)
      .sph(0.07, wrap, { x: 0.185 * b, y: -0.085, z: 0.1, sy: 1.15, c2: wr2 }, 7, 6).cyl(0.03, 0.045, 0.035, wr2, { x: 0.185 * b, y: -0.01, z: 0.1 }, 6).tor(0.034, 0.009, rope, { x: 0.185 * b, y: -0.012, z: 0.1, rx: HP2 }, 4, 8)
      .box(0.01, 0.07, 0.01, rope, { x: -0.13 * b, y: -0.035, z: 0.165 * b });
    tag(Hp, -0.13 * b, -0.11, 0.17 * b, 0.042, 0.08, { rx: -0.08 });
    for (const k of [-1, 1]) { Hp.box(0.024, 0.31, 0.17 * b, stain, { x: k * 0.25 * b, y: -0.2, z: -0.01, rz: k * 0.17, c2: cloth, sh: 0.95 });       // (the tunic's sides, down over his thighs)
      for (let i = 0; i < 3; i++) Hp.cone(0.034, 0.07 + (i % 2) * 0.05, stain, { x: k * (0.278 * b), y: -0.385 - (i % 2) * 0.02, z: -0.01 + (i - 1) * 0.055 * b, rx: Math.PI, rz: -k * 0.17, sx: 0.4 }, 4); }
    // the rope's two ends at his left hip behind the pouch, beads on them and a tassel
    { const sx = 0.215 * b, sy = 0.02, sz = 0.02;       // (they hang as they are: a chain of their own to swing them was three more things to draw for two cords)
      Hp.box(0.024, 0.32, 0.024, rp2, { x: sx + 0.012, y: sy - 0.16, z: sz, rz: 0.06, c2: rope }).box(0.024, 0.24, 0.024, rope, { x: sx - 0.014, y: sy - 0.12, z: sz - 0.035, rz: 0.04, c2: rp2 })
        .sph(0.022, jade, { x: sx + 0.022, y: sy - 0.3, z: sz, c2: jd2 }, 6, 5).cone(0.026, 0.07, rope, { x: sx + 0.024, y: sy - 0.355, z: sz, rx: Math.PI, c2: rp2 }, 5).sph(0.02, brass, { x: sx - 0.009, y: sy - 0.24, z: sz - 0.035, c2: br2 }, 6, 5).sph(0.02, wrD, { x: sx + 0.016, y: sy - 0.14, z: sz }, 6, 5); }
    // the tunic's skirts, before and behind: torn into tongues of unequal length, darker and stained toward their ends, with the sash's two ends hanging between those in front
    R.nb('hvF', 0, -0.03, 0.176 * b, R.B.hips).rotation.x = -0.05; R.nb('hvB', 0, -0.03, -0.176 * b, R.B.hips).rotation.x = 0.05;
    { const tongue = (P, x, w, len, c, z, rz) => { P.box(w * b, len, 0.022, c === under ? under : stain, { x: x * b, y: -len / 2, z, rz: rz || 0, c2: c, sh: 0.95 }); const sn = Math.sin(rz || 0), xe = x * b + sn * len / 2;
          P.cone(w * b * 0.55, 0.075, c === under ? under : stain, { x: xe - w * b * 0.2, y: -len - 0.03, z, rx: Math.PI, sz: 0.3 }, 4).cone(w * b * 0.4, 0.05, c === under ? under : stain, { x: xe + w * b * 0.28, y: -len - 0.018, z, rx: Math.PI, sz: 0.3 }, 4); };
      const F = R.P('hvF'), Bk = R.P('hvB');
      tongue(F, 0.15, 0.115, 0.4, cloth, 0, 0.06); tongue(F, 0.055, 0.1, 0.31, cl2, 0.004, 0); tongue(F, -0.065, 0.095, 0.28, cloth, 0.002, 0); tongue(F, -0.155, 0.105, 0.37, cloth, 0, -0.06);
      tongue(F, 0.0, 0.058, 0.36, under, 0.016, 0.03); tongue(F, -0.04, 0.046, 0.25, under, 0.02, -0.06);
      tongue(Bk, -0.11, 0.115, 0.41, cloth, 0, -0.04); tongue(Bk, 0.0, 0.12, 0.47, cl2, -0.004, 0); tongue(Bk, 0.112, 0.11, 0.36, cloth, 0, 0.04);
      for (const [P, x, y, r] of [[F, 0.14, -0.27, 0.022], [F, -0.14, -0.2, 0.017], [Bk, 0.02, -0.33, 0.024], [Bk, -0.11, -0.22, 0.016]]) P.oct(r, shade(under, -0.3), { x: x * b, y, z: P === F ? 0.008 : -0.008, sy: 1.5, sz: 0.3 }); }       // (and holes worn through them)
    // his arms: bare, a band of cloth about each above the elbow, the right one's ends flying; on the right forearm a bracer of hide, strapped and studded; the left bound in rope to the wrist with an end of it hanging; fists in wraps of hide, studs on the knuckles
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const A = R.P('arm' + s), F = R.P('fore' + s);
      A.cyl(0.094 * b, 0.09 * b, 0.05, k < 0 ? linen : rope, { y: -0.115, c2: k < 0 ? shade(linen, -0.2) : rp2 }, 8).box(0.01, 0.085, 0.01, scar, { x: k * 0.082 * b, y: -0.2, rz: 0.4 });
      if (k < 0) { spikeOn(A, 0.022, linen, [-0.085 * b, -0.12, -0.02], [-0.135 * b, -0.215, -0.06], { sz: 0.4, c2: shade(linen, -0.25) }); spikeOn(A, 0.018, linen, [-0.085 * b, -0.125, 0.0], [-0.12 * b, -0.235, -0.02], { sz: 0.4, c2: shade(linen, -0.25) });
        F.cyl(0.09 * b, 0.079 * b, 0.19, wrap, { y: -0.12, c2: wr2, sh: 0.85 }, 8).cyl(0.094 * b, 0.092 * b, 0.028, wrD, { y: -0.045 }, 8).cyl(0.084 * b, 0.082 * b, 0.026, wrD, { y: -0.19 }, 8).tor(0.088 * b, 0.008, rope, { y: -0.115, rx: HP2 + 0.3 }, 4, 10).tor(0.086 * b, 0.008, rope, { y: -0.125, rx: HP2 - 0.3 }, 4, 10);
        for (let i = 0; i < 4; i++) { const q = -1.9 + i * 0.63; F.sph(0.014, br2, { x: Math.cos(q) * 0.094 * b, y: -0.045, z: -Math.sin(q) * 0.094 * b }, 5, 4).sph(0.013, br2, { x: Math.cos(q) * 0.084 * b, y: -0.19, z: -Math.sin(q) * 0.084 * b }, 5, 4); } }
      else { for (let i = 0; i < 6; i++) F.tor((0.074 - i * 0.0018) * b, 0.014, i % 2 ? rp2 : rope, { y: -0.07 - i * 0.03, rx: HP2 + (i % 2 ? 0.12 : -0.1) }, 4, 10);
        F.box(0.014, 0.07, 0.014, rope, { x: 0.068 * b, y: -0.24, z: -0.03, rz: 0.1, c2: rp2 }).sph(0.016, rp2, { x: 0.071 * b, y: -0.285, z: -0.03 }, 5, 4); }
      F.cyl(0.071 * b, 0.068 * b, 0.034, wrD, { y: -0.237 }, 8); for (let i = 0; i < 3; i++) F.sph(0.017, br2, { x: (i - 1) * 0.044 * b, y: -0.345, z: 0.045 }, 5, 4);
      // his legs: trousers cut wide and gathered below the knee, the shins bound in hide and cord, a plate of brass on each foot
      R.P('leg' + s).cyl(0.124 * b, 0.15 * b, 0.31, L.pants, { y: -0.17, c2: shade(L.pants, 0.16), sh: 0.8 }, 8);
      R.P('shin' + s).sph(0.156 * b, L.pants, { y: -0.035, sy: 0.72, c2: shade(L.pants, 0.14), sh: 0.85 }, 8, 6).cyl(0.142 * b, 0.1 * b, 0.1, shade(L.pants, -0.12), { y: -0.125, c2: L.pants }, 8)
        .cyl(0.106 * b, 0.1 * b, 0.15, wrap, { y: -0.245, c2: wr2, sh: 0.85 }, 8).tor(0.106 * b, 0.009, rope, { y: -0.21, rx: HP2 + 0.28 }, 4, 10).tor(0.104 * b, 0.009, rope, { y: -0.255, rx: HP2 - 0.28 }, 4, 10).cyl(0.11 * b, 0.108 * b, 0.024, wrD, { y: -0.175 }, 8)
        .box(0.075 * b, 0.018, 0.065, brD, { y: -0.3, z: 0.13, rx: 0.32, c2: brass }).box(0.2 * b, 0.03, 0.33, shade(L.boot, 0.3), { y: -0.41, z: 0.055 });
    }
    // his head: dark hair grown long and left to itself. It falls over his brow in locks, longer down either side of his face; it stands in tufts over the crown and behind; and what will reach is tied up high at the back, where it sprays out of the tie. Heavy brows, a cut through the left one
    { const C = 0.3, hp = (az, el, rr) => [Math.sin(az) * Math.cos(el) * rr, C + Math.sin(el) * rr * 0.97, Math.cos(az) * Math.cos(el) * rr], lo = shade(hair, -0.18);
      hairCap(H, hair, Math.PI * 0.47, -0.55);
      for (const [a0, e0, a1, e1, r] of [[-0.1, 0.74, -0.3, 0.33, 0.075], [0.24, 0.74, 0.4, 0.37, 0.068], [-0.5, 0.64, -0.66, 0.16, 0.072], [0.6, 0.64, 0.7, 0.21, 0.066], [-0.95, 0.52, -1.0, -0.36, 0.078], [1.0, 0.52, 0.98, -0.3, 0.072], [-1.38, 0.36, -1.3, -0.5, 0.074], [1.4, 0.36, 1.34, -0.42, 0.068]])       // the locks over his brow, and those down either side of his face
        spikeOn(H, r, hair, hp(a0, e0, 0.285), hp(a1, e1, 0.298), Object.assign({ c2: hi }, Math.abs(a0) > 0.8 ? { sx: 0.5 } : { sz: 0.5 }));
      for (const [az, el, ln, r] of [[0, 1.02, 0.11, 0.1], [-0.75, 0.98, 0.12, 0.09], [0.7, 0.95, 0.1, 0.09], [-1.5, 0.75, 0.13, 0.095], [1.55, 0.78, 0.11, 0.09], [-2.2, 0.5, 0.14, 0.1], [2.25, 0.55, 0.12, 0.095], [Math.PI, 0.25, 0.13, 0.1], [-2.6, -0.05, 0.1, 0.09], [2.65, 0.0, 0.09, 0.09], [Math.PI, -0.3, 0.08, 0.09]]) {       // the tufts that stand from it, all swept toward the back
        const a = hp(az, el, 0.23), t = hp(az, el, 0.275 + ln * 0.8); spikeOn(H, r, lo, a, [t[0], t[1] + 0.01, t[2] - 0.12], { c2: hair }, 5); }
      const tie = [0, 0.565, -0.19];
      H.sph(0.075, hair, { x: tie[0], y: tie[1] - 0.01, z: tie[2] + 0.02, c2: hi }, 7, 6).cyl(0.05, 0.056, 0.04, rope, { x: tie[0], y: tie[1] + 0.03, z: tie[2] - 0.03, rx: -0.8, c2: rp2 }, 7);
      for (const [x, y, z, r] of [[0.0, 0.83, -0.44, 0.095], [0.1, 0.72, -0.53, 0.09], [-0.11, 0.75, -0.5, 0.085], [0.0, 0.56, -0.56, 0.09], [0.13, 0.88, -0.32, 0.05], [-0.07, 0.43, -0.48, 0.075], [-0.14, 0.9, -0.37, 0.045], [0.05, 0.63, -0.6, 0.06]]) spikeOn(H, r, hair, [tie[0], tie[1] + 0.03, tie[2] - 0.03], [x, y, z], { c2: hi }, 5);       // the spray of it out of the tie
      for (const k of [-1, 1]) H.box(0.095, 0.026, 0.03, shade(hair, -0.3), { x: k * 0.1, y: 0.38, z: 0.25, rz: -k * 0.22 });
      H.box(0.014, 0.12, 0.012, scar, { x: 0.118, y: 0.345, z: 0.24, rz: 0.2, ry: 0.42 }).box(0.012, 0.06, 0.01, scar, { x: -0.16, y: 0.22, z: 0.2, rz: -0.5, ry: -0.6 }); }
    // the braids: two of them down the right side of his face, from behind the temple to his collar, bound with jade and brass
    { R.nb('pony', -0.262, 0.42, 0.03, R.B.head);
      for (const [x, z, len] of [[-0.03, 0.035, 0.44], [-0.012, -0.05, 0.35]]) { strip(R, 'pony', 0.04, len, 0.04, hair, { x, z, c2: hi, sh: 0.85 });
        for (const [q, c] of [[len * 0.3, bead], [len * 0.58, brass], [len * 0.84, bead]]) { const [Q, y] = onStrip(R, 'pony', q); Q.cyl(0.03, 0.03, 0.03, c, { x, y, z, c2: shade(c, 0.35) }, 6); }
        const [Q, y] = onStrip(R, 'pony', len); Q.cone(0.03, 0.07, hair, { x, y: y - 0.03, z, rx: Math.PI, c2: hi }, 4); } }
    if (L.stars) {       // the Starlit Wanderer: stars caught in the cloth, on his chest, his back and his skirts. (Those on his body are alight with the cracks about the lantern, in one piece with them; those on his skirts are pale stitches in the cloth itself: as pieces of their own, in two colours on three bones, they were six more things to draw on him and on every afterimage of him)
      const sg = GP('spine', glow), st = (x, y, z, big) => sg.oct(big ? 0.022 : 0.014, '#fff', { x, y, z }), F2 = R.P('hvF'), B2 = R.P('hvB'), pale = '#fff6dc';
      for (const [x, y, k] of [[-0.14, 0.2, 0], [0.13, 0.26, 1], [0.15, 0.44, 0], [-0.16, 0.36, 0], [0.05, 0.17, 0]]) st(x * b, y, zt + 0.012 - Math.abs(x) * 0.12, k);
      for (const [x, y, k] of [[-0.12, 0.42, 1], [0.1, 0.3, 0], [-0.04, 0.2, 0], [0.14, 0.46, 0], [-0.15, 0.24, 0], [0.02, 0.36, 0]]) st(x * b, y, -zf - 0.014 + Math.abs(x) * 0.12, k);
      for (const [x, y, k] of [[-0.08, -0.08, 0], [0.07, -0.15, 1], [-0.02, -0.21, 0]]) { F2.oct(k ? 0.022 : 0.015, pale, { x: x * b, y, z: 0.016 }); B2.oct(k ? 0.022 : 0.015, pale, { x: -x * b, y: y - 0.05, z: -0.016 }); }
    }
    // ---- the Sovereign (Version 70: made over) ----
    // While it is out he is another figure: fire getting out beside the lantern (sovB), his hair burning and his eyes alight (sovH); each fist in a
    // gauntlet of flame, its tongues swept back along the forearm like claws (sovL, sovR); two wings of flame out behind his shoulders (sov), and three tails of
    // it from the small of his back (sovT). The flames are graded, deep at the root and the tip and full between, so that he is not one flat brightness
    for (const [n, p, x, y, z] of [['sov', 'spine', 0, 0, 0], ['sovB', 'spine', 0, 0, 0], ['sovH', 'head', 0, 0, 0], ['sovL', 'handL', 0, 0, 0], ['sovR', 'handR', 0, 0, 0], ['sovT', 'spine', 0, 0.27, -0.15 * b]]) R.nb(n, x, y, z, R.B[p]).visible = false;
    { const Fl = {}, GF = bn => Fl[bn] || (Fl[bn] = []),       // (GF: the tongues of flame on a bone: flameMesh)
        dp = (hex, p, m) => { const c = new THREE.Color(hex); return '#' + c.setRGB(Math.min(1, Math.pow(c.r, p) * m), Math.min(1, Math.pow(c.g, p) * m), Math.min(1, Math.pow(c.b, p) * m)).getHexString(); },       // (a colour made deeper: fuller, and less bright)
        ramp = stops => { const cs = stops.map(x => new THREE.Color(x)); return u => { const x = clamp(u, 0, 1) * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(x)); return '#' + cs[i].clone().lerp(cs[i + 1], Math.round((x - i) * 4) / 4).getHexString(); }; },
        f1 = dp(glow, 1.55, 0.95), f0 = dp(glow, 2.7, 0.78), pale = shade(glow, 0.45), gY = shade(glow, 0.2),
        rWing = ramp([f0, f1, glow, glow, f1, f0, f0]), rIn = ramp([glow, gY, glow]), rHair = ramp([f0, f1, glow, f1]), rLick = ramp([f1, glow, f1, f0]), rClaw = ramp([gY, glow, f1, f0]), rCore = ramp([shade(core, -0.3), core, shade(core, 0.3)]);
      // a tongue of flame: from `rt`, in the upright plane turned `az` about him, setting out at `th` above the level and bending by `curl` toward its end, wavering by `wav` on the way; `len` long, `w` across at its fullest
      const lick = (P, rt, az, th, len, curl, w, rp, N, wav) => { const ux = Math.cos(az), uz = -Math.sin(az), p = [rt], ws = [], c = []; N *= 2;
          for (let j = 0; j <= N; j++) { const u = j / N; ws.push(w * 2.7 * Math.pow(u + 0.06, 0.42) * Math.pow(Math.max(0, 1 - u) + 0.04, 0.62)); c.push(rp(u)); if (j < N) { const a = th + curl * Math.pow((j + 0.5) / N, 1.5) + (wav || 0) * Math.sin((j + 0.5) / N * 5.4 + rt[1] * 9), d = len / N, q = p[j]; p.push([q[0] + Math.cos(a) * ux * d, q[1] + Math.sin(a) * d, q[2] + Math.cos(a) * uz * d]); } }
          P.push({ p, w: ws, c }); };
      // the wings: six tongues behind each shoulder, fanned from above his head round to his hip, the longest level with his chest and their ends curled up; a paler heart in the longer ones
      { const W = GF('sov'), zr = -0.2 * b;
        for (const k of [-1, 1]) { const az = k > 0 ? 0.3 : Math.PI - 0.3, m = k > 0 ? 1 : 0.93, dv = k > 0 ? 0 : 0.07;
          [[1.3, 0.6, -0.5, 0.07, 0.07, 0.5], [0.94, 0.9, 0.5, 0.088, 0.11, 0.45], [0.56, 1.02, 0.65, 0.096, 0.13, 0.39], [0.16, 0.88, 0.8, 0.088, 0.14, 0.32], [-0.3, 0.7, 0.95, 0.078, 0.13, 0.25]].forEach(([th, len, curl, w, x, y], i) => {
            const rt = [k * x * b, y, zr - (i % 2) * 0.014];
            lick(W, rt, az, th + dv, len * m, curl, w, rWing, 5, 0.26);
            if (i > 0 && i < 4) lick(W, [rt[0], rt[1], rt[2] + 0.02], az, th + dv + 0.06, len * m * 0.62, curl * 0.4, w * 0.62, rIn, 3, 0.2);
            lick(W, [rt[0] + k * Math.cos(th + dv) * len * 0.33, y + Math.sin(th + dv) * len * 0.33, rt[2] - 0.01], az, th + dv + (i % 2 ? -0.75 : 0.7), len * 0.36, i % 2 ? -0.6 : 0.7, w * 0.6, rLick, 3); });       // (and a lesser one off its side, above and below by turns)
          lick(W, [k * 0.21 * b, 0.5, -0.06], az, 1.2, 0.24, -0.5, 0.05, rLick, 3); lick(W, [k * 0.13 * b, 0.52, -0.1 * b], az, 1.45, 0.2, 0.4, 0.045, rLick, 3); }       // and flames standing on his shoulders
      }       // (no halo behind him now: the wings are light enough, and it was one more thing to draw)
      // and beside the lantern, the spirit's own colour getting out
      { const V = GF('sovB'); lick(V, [0.085, 0.33, zf + 0.03], -0.15, 0.55, 0.2, 1.2, 0.034, rCore, 3); lick(V, [0.08, 0.37, zf + 0.026], -0.1, 1.0, 0.15, 0.9, 0.026, rCore, 3); lick(V, [0.09, 0.285, zf + 0.03], -0.2, -0.25, 0.13, 1.1, 0.024, rCore, 3); }
      // his hair, stood up from his head and streaming to one side, dark where it leaves him and alight toward its ends, with flames among it; and his eyes
      { const Hh = GF('sovH');
        for (const [x, y, z, az, th, len, curl, w] of [[0.0, 0.54, 0.06, 0.5, 1.3, 0.46, -0.95, 0.07], [-0.1, 0.52, 0.0, 0.8, 1.5, 0.56, -1.1, 0.075], [0.1, 0.52, -0.05, 0.3, 1.05, 0.44, -0.75, 0.066], [-0.18, 0.46, -0.05, 0.9, 1.75, 0.42, -1.0, 0.062], [0.0, 0.5, -0.14, 1.2, 1.2, 0.5, -0.8, 0.07], [0.16, 0.44, -0.12, 0.7, 0.8, 0.4, -0.4, 0.06], [-0.05, 0.55, 0.11, 0.1, 1.4, 0.34, -0.9, 0.056], [-0.2, 0.42, 0.08, 0.4, 1.9, 0.34, -0.9, 0.052]])
          lick(Hh, [x, y, z], az, th, len, curl, w, rHair, 4, 0.22);
        for (const [x, y, z, az, th, len, curl, w] of [[0.06, 0.6, -0.06, 0.6, 1.2, 0.5, -0.9, 0.04], [-0.1, 0.6, -0.1, 1.0, 1.4, 0.44, -0.8, 0.036], [0.16, 0.52, 0.0, 0.2, 0.9, 0.4, 0.5, 0.034]]) lick(Hh, [x, y, z], az, th, len, curl, w, rLick, 4, 0.3);
        for (const k of [-1, 1]) { const e = halo(glow, 0.12, 0.6); e.position.set(k * 0.066, 0.322, 0.2); R.B.sovH.add(e); } }
      // his fists: each in a gauntlet of flame: the fist alight, five tongues from about it swept back along the outside of the forearm, their ends hooked out like claws, and shorter ones between them
      for (const [n, k] of [['sovL', 1], ['sovR', -1]]) { const Gq = GF(n), a0 = k > 0 ? 0 : Math.PI;
        [-2.0, -1.0, 0, 1.0, 2.0].forEach((da, i) => { const a = a0 + da; lick(Gq, [Math.cos(a) * 0.07, -0.03, Math.sin(a) * 0.07], -a, 1.42, 0.44 - Math.abs(da) * 0.045 + (i % 2) * 0.06, -0.85, 0.062, rClaw, 4, 0.15); });
        for (const da of [-0.5, 0.5, 3.14]) { const a = a0 + da; lick(Gq, [Math.cos(a) * 0.06, 0.0, Math.sin(a) * 0.06], -a, 1.5, 0.28, -0.3, 0.05, rLick, 3); } R.B[n].add(halo(glow, 0.62, 0.6)); }
      // the tails: three of them from the small of his back, each a string of flames that grow less (sovT turns their chain to stream out behind him rather than hang)
      { R.B.sovT.rotation.x = 1.38; R.nb('wtail', 0, 0, 0, R.B.sovT); const seg = chainOf(R, 'wtail', 0.96), rTail = ramp([f1, glow, glow, f1, f0]);
        const NS = 2, NT = CLOTH_N * NS, TW = q => 0.4 * Math.pow(q + 0.04, 0.45) * Math.pow(Math.max(0, 1 - q), 0.85);       // (how thick a tail is, so far along it: slight where it leaves him, fullest a third of the way out, and down to a point)
        for (const k of [-1, 0, 1]) { const rz0 = k * 0.56, sn = Math.sin(rz0), cs = Math.cos(rz0), len = k ? 0.86 : 1.02, fat = k ? 0.8 : 1, ph = k * 1.9 + 0.6;
          const pt = j => { const q = j / NT, s = q * len, w = Math.sin(q * 5.2 + ph) * 0.09 * q; return [k * 0.05 + sn * s + cs * w, -cs * s + sn * w, -0.22 * q * q]; };       // (its middle line: out from the small of his back, swaying to one side and the other, and lifting toward its end)
          for (let i = 0; i < CLOTH_N; i++) { const bn = i ? 'wtail' + i : 'wtail', M = 4, p = [], w = [], c = []; for (let m = 0; m <= M; m++) { const j = (i + m / M) * NS, q = pt(j); p.push([q[0], q[1] + i * seg, q[2]]); w.push(TW(Math.min(1, j / NT)) * fat * 1.5 + 0.02); c.push(rTail(j / NT)); }
            GF(bn).push({ p, w, c, u: [i / CLOTH_N, (i + 1) / CLOTH_N] });       // the body of it, a length to a hinge, each as broad where it begins as the last was where it ended
            const side = (i + k + 1) % 2 ? 1 : -1, q = pt((i + 0.4) * NS), rt = [q[0], q[1] + i * seg, q[2]]; if (i < CLOTH_N - 1) lick(GF(bn), rt, side > 0 ? 0 : Math.PI, -1.0 + rz0 * side, 0.34, 0.5, 0.06, rLick, 3); } } }       // and a lick of flame off its edge, to one side and the other by turns
      for (const bn in Fl) R.B[bn].add(flameMesh(Fl[bn])); }
    glowParts(R, Gs);
    return { style: 'brawl' };
  },
  vance(R, L) {       // an alchemist with a siege gun: a wide hat curled up at either side, his goggles on its band; greying hair to the collar, a jaw gone unshaved; a scarf to the chin inside the turned-up collar of a long singed coat, open below the belt (ctL, ctR: its two fronts, lifted by his knees; tails: its back: animHero); a bandolier across it, four vials of his brew alight at the shoulder end; a brass gauntlet on his right arm; high on his back, over his left shoulder, a boiler with a grate of fire in it and two pipes (boil; pipe0, pipe1: where they smoke); tall buckled boots with a piston at each ankle; and in both hands a twin-barrelled cannon, its stock under his right arm (fill: the brew in its glass, as much of it as he has Pressure: the view)
    const b = R.b, zf = 0.158 * b, coat = L.body, coatD = L.coat2 || shade(coat, -0.3), coatL = shade(coat, 0.16), brass = L.brass || L.trim, br2 = shade(brass, 0.4), brD = shade(brass, -0.32), steel = L.steel || '#5c6067', st2 = shade(steel, 0.35), dark = L.dark || '#1f1a18', lea = L.strap || '#5a3d28', lea2 = shade(lea, 0.25),
      scarf = L.scarf || '#7a4a2c', hatc = L.hatc || shade(coat, -0.25), glow = L.glow, vial = L.vial || glow, lens = L.lens || glow, wood = L.wood || '#4a3020', stub = shade(L.skin, -0.2), Gs = {}, GP = (bn, c) => Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB());       // (GP: what is alight on a bone, in one colour, as one piece)
    baseBody(R, { body: coat, body2: shade(coat, 0.14), trim: lea, skin: L.skin, sleeve: coat, fore: shade(coat, -0.12), glove: dark, pants: L.pants, boot: L.boot });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    // the coat on his chest: a dark waistcoat where it stands open, a broad lapel either side of that; its shoulders square, a tab of hide buttoned down on each
    T.box(0.105, 0.38, 0.02, coatD, { y: 0.25, z: zf + 0.002, c2: shade(coatD, 0.2) });
    for (const k of [-1, 1]) T.box(0.066, 0.4, 0.022, shade(coat, 0.1), { x: k * 0.09, y: 0.26, z: zf + 0.008, rz: -k * 0.15, c2: shade(coat, 0.28) }).sph(0.118 * b, coat, { x: k * 0.245 * b, y: 0.475, sy: 0.5, sz: 0.95, c2: coatL, sh: 0.85 }, 8, 5)
      .box(0.13, 0.022, 0.07, lea, { x: k * 0.235 * b, y: 0.54, c2: lea2 }).sph(0.016, brass, { x: k * 0.29 * b, y: 0.552 }, 5, 4);
    // the scarf: a thick roll of it to his chin, a fold of it on his chest and its two ragged ends hanging there
    T.tor(0.118, 0.056, scarf, { y: 0.548, rx: HP2, c2: shade(scarf, 0.25), sh: 0.8 }, 6, 12).sph(0.125, scarf, { y: 0.478, z: 0.072 * b, sx: 1.1, sy: 0.5, sz: 0.85, c2: shade(scarf, 0.2), sh: 0.8 }, 8, 6)
      .cone(0.06, 0.2, shade(scarf, -0.12), { x: 0.05, y: 0.385, z: zf + 0.016, rx: Math.PI, rz: 0.12, sz: 0.4, c2: scarf }, 4).cone(0.05, 0.15, scarf, { x: -0.02, y: 0.4, z: zf + 0.022, rx: Math.PI, rz: -0.15, sz: 0.4, c2: shade(scarf, 0.2) }, 4);
    // the coat's collar, turned up: behind his neck, and standing at either side of his jaw
    T.box(0.34, 0.18, 0.03, coat, { y: 0.61, z: -0.17, rx: -0.2, c2: coatL });
    for (const k of [-1, 1]) T.box(0.03, 0.18, 0.2, coat, { x: k * 0.195, y: 0.6, z: -0.07, rz: -k * 0.2, ry: k * 0.28, c2: coatL }).box(0.028, 0.14, 0.12, shade(coat, 0.08), { x: k * 0.18, y: 0.575, z: 0.07, rz: -k * 0.3, ry: -k * 0.45, c2: coatL });
    // the bandolier: from his right shoulder to his left hip and round behind; four vials of what he brews in loops along the upper end of it, each capped with brass
    T.strap(0.085, 0.58, 0.03, lea, { y: 0.26, z: zf + 0.012, rz: 0.72, c2: lea2 }).strap(0.085, 0.56, 0.03, lea, { y: 0.26, z: -zf - 0.02, rz: -0.72 }).box(0.05, 0.05, 0.03, brass, { x: 0.12, y: 0.125, z: zf + 0.02, rz: 0.72, c2: br2 });
    for (let i = 0; i < 4; i++) { const q = -0.03 + i * 0.082, x = -q * Math.sin(0.72), y = 0.26 + q * Math.cos(0.72), z = zf + 0.046 - i * 0.008, ax = Math.cos(0.72), ay = Math.sin(0.72);       // (ax, ay: the way a vial lies, across the strap)
      GP('spine', vial).cyl(0.022, 0.022, 0.07, vial, { x, y, z, rz: 0.72 - HP2 }, 6);
      T.cyl(0.027, 0.027, 0.022, brass, { x: x + ax * 0.045, y: y + ay * 0.045, z, rz: 0.72 - HP2, c2: br2 }, 6).cyl(0.025, 0.025, 0.012, brD, { x: x - ax * 0.038, y: y - ay * 0.038, z, rz: 0.72 - HP2 }, 6).box(0.082, 0.02, 0.012, lea2, { x, y, z: z + 0.02, rz: 0.72 }); }
    { const h = halo(vial, 0.42, 0.55); h.position.set(-0.07, 0.34, zf + 0.07); R.B.spine.add(h); }
    // the boiler's harness: a strap over his left shoulder, buckled on his chest, and a plate of hide on his back that the boiler is bolted to; a hose from under it round his right side, to where the cannon's stock is
    T.box(0.06, 0.32, 0.026, lea, { x: 0.15 * b, y: 0.37, z: zf - 0.016, rz: -0.1, rx: -0.14, c2: lea2 }).box(0.076, 0.05, 0.03, brass, { x: 0.153 * b, y: 0.33, z: zf, c2: br2 }).box(0.06, 0.05, 0.3, lea, { x: 0.168 * b, y: 0.538, z: -0.01 }).box(0.06, 0.4, 0.026, lea, { x: 0.15 * b, y: 0.33, z: -zf + 0.004, rz: -0.1 })
      .box(0.3, 0.32, 0.03, dark, { x: 0.09, y: 0.33, z: -zf - 0.014, c2: shade(dark, 0.3) }).tor(0.215 * b, 0.02, dark, { y: 0.1, rx: HP2, rz: 2.3, sy: 0.82, c2: shade(dark, 0.45) }, 5, 12, 2.5);
    { const bn = R.nb('boil', 0.175, 0.39, -zf - 0.15, R.B.spine), P = R.P('boil'); bn.rotation.z = -0.1;
      P.cyl(0.135, 0.135, 0.33, brass, { c2: br2, sh: 0.72 }, 12).dome(0.135, brass, { y: 0.165, sy: 0.72, c2: br2, sh: 0.85 }).cyl(0.14, 0.112, 0.055, brD, { y: -0.19 }, 12).cyl(0.142, 0.142, 0.026, brD, { y: 0.115 }, 12).cyl(0.142, 0.142, 0.026, brD, { y: -0.11 }, 12)
        .cyl(0.014, 0.014, 0.05, steel, { y: 0.28 }, 5).tor(0.04, 0.009, steel, { y: 0.31, rx: HP2, c2: st2 }, 4, 10).tor(0.08, 0.021, brD, { x: -0.03, y: -0.235, rx: HP2, c2: brass }, 5, 12).tor(0.065, 0.019, brD, { x: -0.03, y: -0.27, rx: HP2, c2: brass }, 5, 10);       // (a wheel to shut it off on top; the hose coiled under it)
      for (let i = 0; i < 6; i++) { const a = -1.15 + i * 0.63, sn = Math.sin(a), cs = Math.cos(a);       // the grate: six slots round the back and the outer side of it, the fire seen through them
        P.box(0.044, 0.17, 0.012, dark, { x: sn * 0.132, z: -cs * 0.132, ry: Math.PI - a }); GP('boil', glow).box(0.022, 0.145, 0.012, glow, { x: sn * 0.138, z: -cs * 0.138, ry: Math.PI - a }); }
      for (const [i, k, hg] of [[0, 1, 0.24], [1, -1, 0.15]]) { const x = k * 0.07, y0 = 0.19, y1 = y0 + hg, dx = k * 0.644, dy = 0.671, dz = -0.367;       // the two pipes: up out of its shoulders, and bent out and back (dx, dy, dz: the way the bent length goes)
        P.cyl(0.031, 0.034, hg, steel, { x, y: y0 + hg / 2, z: -0.02, c2: st2 }, 7).sph(0.035, steel, { x, y: y1, z: -0.02 }, 6, 5).cyl(0.031, 0.031, 0.11, steel, { x: x + dx * 0.055, y: y1 + dy * 0.055, z: -0.02 + dz * 0.055, rz: -k * 0.7, rx: -0.5, c2: st2 }, 7)
          .cyl(0.045, 0.034, 0.04, brD, { x: x + dx * 0.125, y: y1 + dy * 0.125, z: -0.02 + dz * 0.125, rz: -k * 0.7, rx: -0.5, c2: brass }, 7);
        R.nb('pipe' + i, x + dx * 0.15, y1 + dy * 0.15, -0.02 + dz * 0.15, bn); }
      const h = halo(glow, 0.8, 0.7); h.position.set(0.05, 0, -0.12); bn.add(h); }
    // his arms: on the right one a strap above the elbow, a cop of brass on the elbow and the gauntlet below it, banded, a bead of the brew on the back of the wrist; on the left a buckled strap and a cuff of hide
    R.P('armR').cyl(0.092 * b, 0.092 * b, 0.03, lea, { y: -0.14 }, 8);
    R.P('foreR').sph(0.092 * b, brass, { y: 0.0, z: -0.02, c2: br2, sh: 0.85 }, 8, 6).cyl(0.1 * b, 0.086 * b, 0.07, brass, { y: -0.05, c2: br2 }, 8).cyl(0.086 * b, 0.078 * b, 0.19, brass, { y: -0.16, c2: brD, sh: 0.85 }, 8).cyl(0.09 * b, 0.09 * b, 0.022, br2, { y: -0.12 }, 8).cyl(0.084 * b, 0.084 * b, 0.022, br2, { y: -0.21 }, 8).box(0.13 * b, 0.05, 0.1 * b, brD, { y: -0.3 });
    GP('foreR', vial).sph(0.026, vial, { x: -0.075 * b, y: -0.165, sx: 0.6 }, 6, 5);
    R.P('armL').cyl(0.092 * b, 0.092 * b, 0.03, lea, { y: -0.12 }, 8).box(0.034, 0.036, 0.02, brass, { x: 0.085 * b, y: -0.12 });
    R.P('foreL').cyl(0.082 * b, 0.076 * b, 0.1, lea, { y: -0.19, c2: lea2 }, 8).box(0.03, 0.03, 0.016, brass, { x: 0.07 * b, y: -0.17 });
    // his belt, its buckle of brass; a pouch at his left hip, and a spare canister hung behind his right; the coat under it, as far as his hips
    Hp.cyl(0.2 * b, 0.207 * b, 0.08, lea, { y: 0.03, sz: 0.84, c2: lea2 }, 12).box(0.08, 0.068, 0.03, brass, { y: 0.03, z: 0.172 * b + 0.008, c2: br2 }).box(0.04, 0.03, 0.034, brD, { y: 0.03, z: 0.172 * b + 0.01 })
      .cyl(0.203 * b, 0.236 * b, 0.13, coat, { y: -0.07, sz: 0.84, c2: coatL, sh: 0.78 }, 12)
      .box(0.1, 0.11, 0.07, lea, { x: 0.19 * b, y: -0.055, z: 0.085, ry: 0.5, c2: lea2 }).box(0.106, 0.045, 0.076, lea2, { x: 0.19 * b, y: -0.012, z: 0.085, ry: 0.5 }).box(0.03, 0.03, 0.014, brass, { x: 0.207 * b, y: -0.035, z: 0.118, ry: 0.5 })
      .cyl(0.052, 0.052, 0.14, brass, { x: -0.17 * b, y: -0.075, z: -0.13, rz: 0.15, c2: br2 }, 8).cyl(0.057, 0.057, 0.022, brD, { x: -0.17 * b - 0.01, y: -0.005, z: -0.13, rz: 0.15 }, 8).cyl(0.02, 0.02, 0.03, steel, { x: -0.17 * b - 0.014, y: 0.02, z: -0.13 }, 6);
    GP('hips', glow).cyl(0.055, 0.055, 0.03, glow, { x: -0.17 * b + 0.004, y: -0.09, z: -0.13, rz: 0.15 }, 8);
    // the coat below his belt: its two fronts, each a length before the thigh and one outside it, their inner edges turned back; and its back in three lengths. All of it wider at the hem, ragged there and singed
    for (const [n, k] of [['ctL', 1], ['ctR', -1]]) { R.nb(n, k * 0.115 * b, -0.1, 0, R.B.hips); const P = R.P(n);
      P.box(0.21 * b, 0.47, 0.028, coat, { x: k * 0.04, y: -0.23, z: 0.172 * b, ry: k * 0.36, rx: -0.08, rz: k * 0.06, c2: coatD, sh: 0.74 }).box(0.028, 0.47, 0.23 * b, coat, { x: k * 0.168 * b, y: -0.23, z: 0.006, rz: k * 0.13, c2: coatD, sh: 0.74 })
        .box(0.036, 0.47, 0.036, coatL, { x: -k * 0.058, y: -0.23, z: 0.207 * b, rx: -0.08, c2: shade(coat, -0.1), sh: 0.8 });
      for (let i = 0; i < 5; i++) P.cone(0.038, 0.07 + (i % 2) * 0.05, coatD, { x: k * (-0.045 + i * 0.05), y: -0.48 - (i % 2) * 0.02, z: 0.215 * b - i * 0.014, rx: Math.PI, sz: 0.45 }, 4);
      for (let i = 0; i < 3; i++) P.cone(0.038, 0.08 + (i % 2) * 0.04, coatD, { x: k * 0.215 * b, y: -0.485, z: 0.09 - i * 0.075, rx: Math.PI, sx: 0.45 }, 4); }
    R.nb('tails', 0, -0.1, -0.172 * b, R.B.hips);
    strip(R, 'tails', 0.21, 0.5, 0.028, coat, { x: -0.122, rz: -0.13, c2: coatD, sh: 0.7 }); strip(R, 'tails', 0.21, 0.46, 0.028, coat, { x: 0.122, rz: 0.13, c2: coatD, sh: 0.7 }); strip(R, 'tails', 0.12, 0.4, 0.024, shade(coat, -0.14), { z: 0.014, c2: coatD, sh: 0.7 });
    { const [Q, y] = onStrip(R, 'tails', 0.5); for (let i = 0; i < 3; i++) Q.cone(0.042, 0.09 + (i % 2) * 0.05, coatD, { x: -0.23 + i * 0.06, y: y - 0.04, rx: Math.PI, sz: 0.4 }, 4);
      const [Q2, y2] = onStrip(R, 'tails', 0.46); for (let i = 0; i < 3; i++) Q2.cone(0.042, 0.1 - (i % 2) * 0.04, coatD, { x: 0.11 + i * 0.06, y: y2 - 0.04, rx: Math.PI, sz: 0.4 }, 4); }
    // his legs: two buckled straps on the left thigh, a pocket on the right, a plate of steel on the right knee; tall boots turned down at the top, two buckles on each, steel at the toe, and at the outside of each ankle a piston
    R.P('legL').cyl(0.127 * b, 0.124 * b, 0.028, lea, { y: -0.1 }, 8).cyl(0.121 * b, 0.118 * b, 0.028, lea, { y: -0.2 }, 8).box(0.034, 0.036, 0.02, brass, { y: -0.1, z: 0.125 * b }).box(0.034, 0.036, 0.02, brass, { y: -0.2, z: 0.119 * b });
    R.P('legR').box(0.05, 0.12, 0.085, lea, { x: -0.118 * b, y: -0.15, c2: lea2 }).box(0.055, 0.04, 0.09, lea2, { x: -0.12 * b, y: -0.1 });
    R.P('shinR').sph(0.082, steel, { y: -0.012, z: 0.072, sy: 1.15, sz: 0.5, c2: st2 }, 7, 5);
    for (const [s, k] of [['L', 1], ['R', -1]]) { const px = k * 0.11 * b;
      R.P('shin' + s).cyl(0.108 * b, 0.103 * b, 0.07, shade(L.boot, 0.3), { y: -0.07, c2: shade(L.boot, 0.5) }, 8)
        .cyl(0.099 * b, 0.097 * b, 0.022, lea, { y: -0.16 }, 8).box(0.036, 0.032, 0.02, brass, { y: -0.16, z: 0.098 * b, c2: br2 }).cyl(0.096 * b, 0.094 * b, 0.022, lea, { y: -0.24 }, 8).box(0.036, 0.032, 0.02, brass, { y: -0.24, z: 0.094 * b, c2: br2 })
        .box(0.196 * b, 0.07, 0.1, steel, { y: -0.384, z: 0.165, c2: st2 })
        .sph(0.026, brD, { x: px, y: -0.115, z: -0.035 }, 6, 5).cyl(0.023, 0.023, 0.1, steel, { x: px, y: -0.17, z: -0.035, c2: st2 }, 6).cyl(0.012, 0.012, 0.15, brass, { x: px, y: -0.26, z: -0.035, c2: br2 }, 5).sph(0.03, brass, { x: px, y: -0.33, z: -0.035, c2: br2 }, 6, 5); }
    // his head: greying hair to the collar and a lock or two of it on his brow, a jaw gone unshaved, heavy brows drawn down, a scar on his left cheek
    { const hi = shade(L.hair, 0.3);
      hairCap(H, L.hair, Math.PI * 0.6, -0.5); H.sph(0.215, L.hair, { y: 0.19, z: -0.12, sx: 1.14, sy: 1.1, sz: 0.8, c2: hi }, 10, 8).dome(0.278, stub, { y: 0.3, rx: Math.PI - 0.6, sh: 0.95 }, Math.PI * 0.22).box(0.012, 0.08, 0.012, shade(L.skin, 0.16), { x: 0.14, y: 0.25, z: 0.224, rz: 0.3, ry: 0.5 });
      for (const k of [-1, 1]) H.sph(0.062, L.hair, { x: k * 0.234, y: 0.24, z: 0.06, sy: 2.0, sz: 0.7, c2: hi }, 6, 5).box(0.094, 0.026, 0.03, shade(L.hair, -0.35), { x: k * 0.1, y: 0.378, z: 0.248, rz: k * 0.16 });
      H.cone(0.05, 0.13, L.hair, { x: 0.13, y: 0.42, z: 0.215, rx: Math.PI - 0.3, rz: 0.4, sz: 0.6, c2: hi }, 4).cone(0.045, 0.11, L.hair, { x: -0.15, y: 0.425, z: 0.2, rx: Math.PI - 0.3, rz: -0.5, sz: 0.6, c2: hi }, 4).cone(0.04, 0.1, L.hair, { x: 0.02, y: 0.44, z: 0.25, rx: Math.PI - 0.35, rz: 0.1, sz: 0.6, c2: hi }, 4); }
    // the hat (a bone of its own, tipped forward): a wide brim, dipped before and behind and curled up at either side; a tall crown, a band; and his goggles pushed up on the band: two rings of brass with a lens of the brew's colour in each
    { const hb = R.nb('hat', 0, 0.445, 0, R.B.head), P = R.P('hat'), hat2 = shade(hatc, 0.4), g = new THREE.CylinderGeometry(0.47, 0.47, 0.026, 20, 1), q = g.attributes.position; hb.rotation.x = 0.1;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), u = Math.abs(x) / 0.47, w = u * u; q.setXYZ(i, x * (1 - 0.2 * w), q.getY(i) + 0.16 * w * Math.sqrt(u) - 0.035 * (z / 0.47) * (z / 0.47), z * 1.04); }       // (a disc, its rim lifted by how far it is to the side)
      P.add(g, hatc, { flat: true, c2: hat2, sh: 0.82 }).cyl(0.268, 0.3, 0.05, lea, { y: 0.04, c2: lea2 }, 14).cyl(0.222, 0.264, 0.2, hatc, { y: 0.16, c2: hat2, sh: 0.8 }, 14).sph(0.224, hatc, { y: 0.255, sy: 0.3, c2: hat2 }, 12, 6).box(0.2, 0.03, 0.34, shade(hatc, -0.2), { y: 0.29 });
      for (const k of [-1, 1]) { P.cyl(0.066, 0.07, 0.05, brass, { x: k * 0.085, y: 0.088, z: 0.262, rx: HP2 - 0.12, c2: br2 }, 10).cyl(0.075, 0.075, 0.018, brD, { x: k * 0.085, y: 0.085, z: 0.243, rx: HP2 - 0.12 }, 10); GP('hat', lens).cyl(0.052, 0.052, 0.012, lens, { x: k * 0.085, y: 0.091, z: 0.287, rx: HP2 - 0.12 }, 10); }
      P.box(0.05, 0.03, 0.03, brass, { y: 0.088, z: 0.258 }); }
    // the cannon, along his hand's own z: a stock of dark wood shod with brass; a body of steel with brass cheeks, a dial on top of it and one on its side, a row of lamps, a valve to turn; under it a glass of the brew caged in brass; and two barrels, one over the other and a little aside, banded and clamped, their mouths shrouded and pierced, a grip of wood in the crook of them for his other hand
    const W = R.P('wpnR'), BA = [0.04, 0.095, -0.5, 0.87], BB = [-0.04, -0.015, -0.75, 0.66];       // (each barrel: where its middle is, and which way across it its glow shows)
    W.box(0.07, 0.125, 0.3, wood, { y: -0.05, z: -0.25, rx: -0.14, c2: shade(wood, 0.25), sh: 0.8 }).box(0.08, 0.15, 0.03, brass, { y: -0.071, z: -0.4, rx: -0.14, c2: br2 }).box(0.056, 0.13, 0.056, wood, { y: -0.08, z: -0.02, rx: 0.3 }).box(0.02, 0.05, 0.1, brass, { y: -0.055, z: 0.07 })
      .box(0.17, 0.16, 0.4, steel, { y: 0.04, z: 0.14, c2: st2, sh: 0.82 }).box(0.182, 0.09, 0.22, brass, { y: 0.04, z: 0.1, c2: br2 }).cyl(0.138, 0.138, 0.075, brD, { y: 0.04, z: 0.355, rx: HP2, sx: 0.92, c2: brass }, 10)
      .cyl(0.012, 0.012, 0.07, brass, { y: 0.15, z: 0.26 }, 5).box(0.1, 0.02, 0.02, brass, { y: 0.19, z: 0.26, c2: br2 })
      .cyl(0.04, 0.04, 0.17, '#4a3524', { y: -0.088, z: 0.215, rx: HP2, c2: '#6a4a30' }, 8).cyl(0.058, 0.058, 0.03, brass, { y: -0.088, z: 0.125, rx: HP2, c2: br2 }, 8).cyl(0.058, 0.058, 0.03, brass, { y: -0.088, z: 0.305, rx: HP2, c2: br2 }, 8).box(0.01, 0.01, 0.17, brD, { y: -0.142, z: 0.215 })
      .box(0.27, 0.14, 0.03, brD, { y: 0.04, z: 0.6, rz: 0.94, c2: brass }).box(0.26, 0.135, 0.03, brD, { y: 0.04, z: 0.79, rz: 0.94, c2: brass }).box(0.08, 0.08, 0.17, wood, { x: 0.064, y: -0.01, z: 0.44, c2: shade(wood, 0.25) });
    for (const k of [-1, 1]) W.box(0.01, 0.01, 0.17, brD, { x: k * 0.052, y: -0.088, z: 0.215 });
    W.cyl(0.042, 0.042, 0.03, brass, { y: 0.128, z: 0.02, rx: -0.5, c2: br2 }, 10).cyl(0.033, 0.033, 0.034, '#efe3c2', { y: 0.13, z: 0.019, rx: -0.5 }, 10).box(0.006, 0.004, 0.03, '#b3261e', { y: 0.146, z: 0.01, rx: -0.5, ry: 0.6 })
      .cyl(0.042, 0.042, 0.03, brass, { x: -0.093, y: 0.045, z: 0.2, rz: HP2, c2: br2 }, 10).cyl(0.033, 0.033, 0.034, '#efe3c2', { x: -0.094, y: 0.045, z: 0.2, rz: HP2 }, 10).box(0.004, 0.03, 0.006, '#b3261e', { x: -0.112, y: 0.052, z: 0.2, rx: 0.7 });
    for (let i = 0; i < 4; i++) GP('wpnR', glow).sph(0.014, glow, { x: -0.066, y: 0.124, z: 0.08 + i * 0.04 }, 5, 4);
    for (const [x, y, ux, uy] of [BA, BB]) { W.cyl(0.054, 0.058, 0.56, steel, { x, y, z: 0.66, rx: HP2, c2: st2 }, 8).cyl(0.066, 0.066, 0.04, brass, { x, y, z: 0.5, rx: HP2, c2: br2 }, 8).cyl(0.064, 0.064, 0.04, brass, { x, y, z: 0.7, rx: HP2, c2: br2 }, 8)
        .cyl(0.074, 0.072, 0.12, dark, { x, y, z: 0.88, rx: HP2, c2: shade(dark, 0.5) }, 8).cyl(0.079, 0.077, 0.024, brass, { x, y, z: 0.945, rx: HP2, c2: br2 }, 8);
      GP('wpnR', glow).box(0.018, 0.018, 0.13, glow, { x: x + ux * 0.053, y: y + uy * 0.053, z: 0.6 }).cyl(0.042, 0.042, 0.006, glow, { x, y, z: 0.958, rx: HP2 }, 8);
      for (let i = 0; i < 3; i++) GP('wpnR', glow).box(0.02, 0.02, 0.02, glow, { x: x + ux * 0.068, y: y + uy * 0.068, z: 0.845 + i * 0.035 }); }       // (the holes in the shrouds, lit from inside)
    R.nb('fill', 0, -0.088, 0.135, R.B.wpnR); GP('fill', vial).cyl(0.048, 0.048, 0.16, vial, { z: 0.08, rx: HP2 }, 8);
    { const h = halo(vial, 0.45, 0.6); h.position.set(0, -0.088, 0.215); R.B.wpnR.add(h); }
    glowParts(R, Gs);
    return { style: 'cannon' };
  },
  golgoth(R, L) {       // the Rot-Behemoth: a hulk grown of root and bark, hunched like a great ape under a hump of moss. Every part of him is grown of roots twisted together, the grain of them running round him in deep dark grooves; his arms longest and thickest at the forearm, on great hands of long knotted root fingers that end in claws; a beast's skull of bark carried low before his shoulders, a heavy brow drawn down in a V over eyes like lamps, the maw gaping on fangs with a light in the throat of it, a mane of root tendrils swept back off it and branches out of the crown like antlers; on his back a stump gone hollow and alight, glowing caps standing about it in the moss, shelves of fungus stepped up his right shoulder, purple caps at his wrists
    let sd = 11; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rs = (a, b) => a + (b - a) * rr();       // (the same scatter of bark and fungus every time it is built)
    const bark = L.bark || L.body, bark2 = L.bark2 || shade(bark, -0.35), barkL = shade(bark, 0.26), moss = L.moss || L.trim, moss2 = L.moss2 || shade(moss, -0.3), mossL = shade(moss, 0.2), cap = L.cap || L.glow, shelf = L.shelf || '#e08a3a', shelf2 = shade(shelf, 0.35),
      wrist = L.wrist || '#a35cd8', eye = L.eye || '#ffd23a', maw = L.maw || '#1c0f08', fang = L.fang || '#e6dab4', twig = L.twig || shade(bark, 0.1), claw = shade(bark2, -0.4), spore = L.spore || '#9dff5a', B = R.B, Gs = {}, GP = (bn, c) => Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB());
    // the colour of him, corner by corner: bark streaked light and dark along its grain, near black down in its grooves, and moss over whatever of it faces up (on his arms, out as well) and is not in a groove
    const cB = lin(bark), cB2 = lin(bark2), cBL = lin(barkL), cDK = lin(shade(bark2, -0.55)), cM2 = lin(moss2), cML = lin(mossL), _q = new THREE.Color(), _m = new THREE.Color(), sq = v => v * v;
    const sn = (x, y, z) => Math.sin(x * 9.1 + Math.sin(y * 7.3 + z * 3.1) * 1.9) * Math.sin(z * 8.7 + Math.sin(x * 5.9) * 1.6 + y * 2.3);
    const W = (mk, up, ox) => (x, y, z, nx, ny, nz, gv) => {
      const g = sn(x * 1.6, y * 0.55, z * 1.6); _q.copy(cB).lerp(g > 0 ? cBL : cB2, Math.min(1, Math.abs(g) * 0.6)).lerp(cBL, 0.4 * Math.max(0, 1 - gv * 5));       // (the ridges between the grooves catch the light)
      if (gv > 0) _q.lerp(cDK, Math.min(1, gv * 1.5));
      if (mk) { const f = ox ? Math.max(ny, nx * ox - 0.1) : ny, m = clamp((f - up) * 2.4 + 0.75 * sn(x * 2.2 + 3.1, y * 2.6, z * 2.2 - 1.7), 0, 1) * mk * (1 - Math.min(1, gv * 2));
        if (m > 0) { _m.copy(cM2).lerp(cML, clamp(0.5 + 0.6 * sn(x * 3.7, y * 3.1 + 1, z * 3.3), 0, 1)); _q.lerp(_m, m); } }
      return _q;
    };
    const wd = W(1, 0.5), wh = W(0.8, 0.76), bk = W(0), wtw = W(0.6, 0.65), wft = W(0.5, 0.8), mos = (x, y, z, nx, ny, nz) => _q.copy(cM2).lerp(cML, clamp(0.35 + 0.5 * ny + 0.4 * sn(x * 4.1, y * 3.3, z * 3.9), 0, 1));
    const T = R.P('spine'), Hp = R.P('hips'), Hd = R.P('head'), J = R.P('jaw');
    for (const [s, k] of [['L', 1], ['R', -1]]) { B['arm' + s].position.set(k * 0.49, 0.42, 0.04); B['fore' + s].position.y = -0.34; B['hand' + s].position.y = -0.44; B['fore' + s].rotation.z = -k * 0.2; B['leg' + s].position.x = k * 0.23; B['shin' + s].position.set(k * 0.13, -0.31, 0.1); }
    B.head.scale.setScalar(1.36); R.nb('jaw', 0, 0.02, 0.03, B.head);
    B.spine.rotation.x = 0.36; { const nk = R.nb('gneck', 0, 0.39, 0.33, B.spine); nk.rotation.x = -0.36; nk.add(B.head); B.head.position.set(0, 0, 0); }       // he stoops: all of him above the hips leans out over his feet like an ape's, his head lifted again on its neck to look before him (the spine is not otherwise turned about x; gneck: the head's own place, under that turn)
    const shroom = (bn, a, d, r, h, c, sp) => {       // a mushroom out of bone bn at a, growing along d: a pale stem h long, thick and flared at its foot, and a round cap r across, both alight, the cap lighter at its crown (sp: with pale spots on it), its gills in shadow under the cap
      const ln = Math.hypot(d[0], d[1], d[2]) || 1, ux = d[0] / ln, uy = d[1] / ln, uz = d[2] / ln, t = [a[0] + ux * h, a[1] + uy * h, a[2] + uz * h], o = { x: t[0], y: t[1], z: t[2], rz: -Math.asin(clamp(ux, -1, 1)), rx: Math.atan2(uz, uy) }, sc = shade(c, 0.62);
      cylOn(GP(bn, sc), r * 0.44, r * 0.27, sc, a, t, {}, 6);
      GP(bn, c).dome(r, c, Object.assign({ sy: 0.82, c2: shade(c, 0.42), sh: 0.55 }, o), Math.PI / 2, 10, 4); R.P(bn).cyl(r * 0.97, r * 0.4, r * 0.16, shade(c, -0.6), o, 9);
      if (sp) { const e = new THREE.Euler(o.rx, 0, o.rz), v = new THREE.Vector3();       // the spots: set over the cap, each a little flattened disc of paler light
        for (let i = 0; i < sp; i++) { const az = i * 2.4 + r * 40, el = 0.35 + 0.8 * ((i * 0.618) % 1); v.set(Math.cos(az) * Math.cos(el) * r * 1.01, Math.sin(el) * r * 0.82 * 1.01, Math.sin(az) * Math.cos(el) * r * 1.01).applyEuler(e);
          GP(bn, shade(c, 0.7)).sph(r * 0.16, shade(c, 0.7), { x: t[0] + v.x, y: t[1] + v.y, z: t[2] + v.z, sy: 0.45 }, 5, 3); } }
    };
    const shelfOn = (P, x, y, z, nx, nz, r) => { const ry = Math.atan2(nx, nz); P.dome(r, shelf, { x, y, z, ry, sy: 0.32, sz: 0.62, c2: shade(shelf, -0.18), sh: 0.85 }, Math.PI / 2, 12, 3).cyl(r * 0.97, r * 0.97, 0.012, shade(shelf, -0.45), { x, y: y - 0.004, z, ry, sz: 0.6, sh: 1 }, 12).tor(r * 0.97, 0.012, shelf2, { x, y, z, ry, rx: HP2, sy: 0.6, sh: 1 }, 3, 12); };       // a bracket of fungus standing out of him along (nx, nz)
    const at = (p, s) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(s * n)), f = s * n - i; return [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f), lerp(p[i][2], p[i + 1][2], f)]; };
    const branch = (P, p, r, forks) => { P.root(p, r, r * 0.18, twig, { cf: wtw, pw: 0.8, fl: [3, 0.16, 1.2] }, 6, 8); for (const [s, e, fr] of forks || []) { const b = at(p, s); P.root([b, [lerp(b[0], e[0], 0.5), lerp(b[1], e[1], 0.6) + 0.02, lerp(b[2], e[2], 0.5)], e], r * (fr || 0.55), r * 0.1, twig, { cf: wtw }, 5, 5); } };       // a branch with forks off it (s: how far along; e: where the fork ends)
    const vine = (P, y0, y1, q0, q1, a0, turns, r) => P.root([0, 0.2, 0.4, 0.6, 0.8, 1].map(t => { const a = a0 + turns * TAU * t, q = lerp(q0, q1, t); return [Math.cos(a) * q, lerp(y0, y1, t), Math.sin(a) * q]; }), r, r * 0.7, bark, { cf: wd }, 5, 11);       // a root wound round a limb
    // the trunk of him, as a few great forms that run into one another, grooved like bark: belly, chest out over it, the root of his neck low before the hump, his shoulders, and the hump of his back rising over all
    const EL = [[0, 0.05, 0, 0.29, 0.24, 0.23, 30, 10, 6], [0, 0.27, 0.1, 0.41, 0.29, 0.27, 35, 12, 7], [0, 0.47, -0.13, 0.51, 0.39, 0.41, 40, 14, 8], [0, 0.33, 0.3, 0.24, 0.15, 0.16, 25, 8, 5], [0.33, 0.47, 0.0, 0.25, 0.18, 0.23, 30, 10, 6], [-0.33, 0.47, 0.0, 0.25, 0.18, 0.23, 30, 10, 6]];       // (x, y, z, its three radii; then how many segments round it and down it, and how many grooves: five segments to a groove, or they are facets and not grooves)
    EL.forEach(([x, y, z, a, b, c, ws, hs, k], i) => T.fball(bark, { x, y, z, sx: a, sy: b, sz: c, cf: wd, sh: 0.6 }, [k, 0.13, 0.9 * (i % 2 ? 1 : -1), i * 1.7], ws, hs));
    const surf = (x, y, dir) => { let best = null; for (const [cx, cy, cz, a, b, c] of EL) { const q = 1 - sq((x - cx) / a) - sq((y - cy) / b); if (q <= 0) continue; const z = cz + dir * c * Math.sqrt(q); if (best == null || z * dir > best * dir) best = z; } return best; };       // where the front (dir 1) or back (-1) of him is, at x, y
    const top = (x, z) => { let best = -1; for (const [cx, cy, cz, a, b, c] of EL) { const q = 1 - sq((x - cx) / a) - sq((z - cz) / c); if (q > 0) best = Math.max(best, cy + b * Math.sqrt(q)); } return best; };       // and the top of him, at x, z
    const pad = (x, z, r, sink) => {       // a cushion of moss on the top of him at x, z: turned to lie along the slope there and sunk into it, a swelling of the moss and not a plate laid on him
      let best = null; for (const [cx, cy, cz, a, b, c] of EL) { const q = 1 - sq((x - cx) / a) - sq((z - cz) / c); if (q > 0) { const y = cy + b * Math.sqrt(q); if (!best || y > best[1]) best = [x, y, z, (x - cx) / (a * a), (y - cy) / (b * b), (z - cz) / (c * c)]; } }
      if (!best) return; const ln = Math.hypot(best[3], best[4], best[5]), ux = best[3] / ln, uy = best[4] / ln, uz = best[5] / ln, d = r * (sink || 0.3);
      T.sph(1, moss, { x: x - ux * d, y: best[1] - uy * d, z: z - uz * d, sx: r, sy: r * 0.45, sz: r * rs(0.75, 0.95), rz: -Math.asin(clamp(ux, -1, 1)), rx: Math.atan2(uz, uy), cf: mos }, 10, 6);
    };
    const fib = (pts, r0, r1, dir) => { const p = []; for (const [x, y] of pts) { const z = surf(x, y, dir); if (z != null) p.push([x, y, z - dir * 0.012]); } if (p.length > 1) T.root(p, r0, r1, bark, { cf: wd, en: 0.25, fl: [2, 0.22, 0.6, r0 * 40] }, 10, 7); };       // a great root laid along his front or back
    for (const k of [-1, 1]) {
      fib([[k * 0.09, -0.12], [k * 0.18, 0.08], [k * 0.3, 0.3], [k * 0.44, 0.52]], 0.075, 0.065, 1); fib([[k * 0.3, -0.02], [k * 0.28, 0.17], [k * 0.15, 0.33], [k * 0.03, 0.4]], 0.07, 0.055, 1);       // roots across his chest to his shoulders, and up out of his sides to the root of his neck
      fib([[k * 0.03, 0.36], [k * 0.16, 0.32], [k * 0.3, 0.36], [k * 0.43, 0.45]], 0.075, 0.06, 1); fib([[k * 0.05, 0.2], [k * 0.2, 0.18], [k * 0.34, 0.26], [k * 0.45, 0.38]], 0.07, 0.06, 1);       // and over the breast of him, two and two like the muscles there
      fib([[k * 0.05, -0.16], [k * 0.08, -0.02], [k * 0.07, 0.13]], 0.06, 0.05, 1); fib([[k * 0.17, -0.14], [k * 0.21, 0.0], [k * 0.25, 0.13]], 0.058, 0.05, 1); fib([[k * 0.29, -0.1], [k * 0.35, 0.08], [k * 0.4, 0.26]], 0.06, 0.05, 1);       // and up his belly and his flanks
      fib([[k * 0.48, 0.58], [k * 0.36, 0.4], [k * 0.22, 0.22], [k * 0.12, 0.02]], 0.07, 0.055, -1); fib([[k * 0.3, 0.74], [k * 0.2, 0.5], [k * 0.08, 0.28], [k * 0.02, 0.06]], 0.065, 0.05, -1);       // and down his back
      T.root([[k * 0.36, 0.42, 0.2], [k * 0.43, 0.6, 0.08], [k * 0.44, 0.63, -0.08], [k * 0.4, 0.52, -0.24]], 0.06, 0.05, bark, { cf: wd, fl: [3, 0.2, 0.6] }, 8, 9);       // a root arched over each shoulder
      for (const [x, z, r] of [[k * 0.4, 0.02, 0.14], [k * 0.3, -0.12, 0.12]]) pad(x, z, r);       // moss on them
    }
    for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.65 + rs(-0.1, 0.1), x = Math.sin(a) * 0.5, z = -0.13 - Math.cos(a) * 0.4, y = 0.47 + rs(-0.04, 0.05), h = rs(0.12, 0.24);
      T.root([[x, y, z], [x * 1.07, y - h * 0.45, z * 1.07 - 0.01], [x * 1.09, y - h, z * 1.09]], 0.03, 0.004, moss2, { cf: mos }, 4, 4); }       // moss hanging from the edge of the hump
    for (const [x, z, r] of [[0.0, -0.1, 0.22], [-0.22, -0.12, 0.18], [0.22, -0.2, 0.17], [0.08, -0.38, 0.15], [-0.14, 0.08, 0.15], [0.32, 0.0, 0.13], [-0.36, -0.03, 0.13], [-0.3, -0.32, 0.12], [0.38, -0.27, 0.11]]) pad(x, z, r);       // cushions of moss over the hump, uneven
    // on his back: a stump gone hollow, rotten and alight inside (where the spores come up out of him: gvent, for the view), branches standing out of him, glowing caps about it all in the moss, shelves of fungus stepped up his right shoulder
    { const a = [-0.2, top(-0.2, -0.34) - 0.08, -0.34], u = [-0.25, 1, -0.38], ln = Math.hypot(u[0], u[1], u[2]), h = 0.31; for (let i = 0; i < 3; i++) u[i] /= ln;
      const t = [a[0] + u[0] * h, a[1] + u[1] * h, a[2] + u[2] * h], o = { rz: -Math.asin(u[0]), rx: Math.atan2(u[2], u[1]) }, ctr = d => ({ x: a[0] + u[0] * d, y: a[1] + u[1] * d, z: a[2] + u[2] * d });
      T.root([a, t], 0.155, 0.125, bark, { cf: wd, fl: [7, 0.2, 0.5] }, 35, 6).cyl(0.1, 0.1, 0.02, maw, Object.assign(ctr(h + 0.003), o, { sh: 1 }), 10);
      GP('spine', spore).cyl(0.075, 0.075, 0.01, spore, Object.assign(ctr(h + 0.013), o), 10);
      for (let i = 0; i < 7; i++) { const q = i / 7 * TAU + rs(-0.2, 0.2), rx = Math.cos(q) * 0.112, rz = Math.sin(q) * 0.112, e = [t[0] + rx, t[1] - 0.01, t[2] + rz], hh = rs(0.05, 0.17); spikeOn(T, 0.036, bark, e, [e[0] + u[0] * hh + rx * 0.15, e[1] + u[1] * hh, e[2] + u[2] * hh + rz * 0.15], { c2: barkL }, 4); }       // its broken rim
      R.nb('gvent', t[0], t[1] + 0.02, t[2], B.spine); const hv = halo(spore, 0.42, 0.6); hv.position.set(t[0], t[1] + 0.03, t[2]); B.spine.add(hv); }
    branch(T, [[0.3, 0.72, -0.3], [0.38, 0.88, -0.42], [0.42, 1.02, -0.5], [0.5, 1.12, -0.52]], 0.05, [[0.45, [0.28, 1.02, -0.6]], [0.75, [0.58, 1.04, -0.4], 0.45]]);
    branch(T, [[-0.03, 0.6, -0.48], [-0.06, 0.74, -0.64], [-0.02, 0.88, -0.75]], 0.046, [[0.5, [-0.16, 0.82, -0.72]]]);
    branch(T, [[-0.44, 0.6, -0.12], [-0.54, 0.76, -0.2], [-0.58, 0.9, -0.3]], 0.04, [[0.55, [-0.66, 0.84, -0.12]]]);
    branch(T, [[0.44, 0.58, 0.0], [0.54, 0.72, -0.04], [0.62, 0.8, -0.1]], 0.034);
    for (const [x, z, r, h, lx, lz, sp] of [[0.0, -0.22, 0.15, 0.2, 0.05, -0.2, 7], [-0.2, -0.05, 0.1, 0.11, -0.3, 0.1, 5], [-0.33, -0.15, 0.09, 0.1, -0.5, -0.1, 4], [-0.11, 0.07, 0.08, 0.08, -0.1, 0.3, 4], [-0.39, 0.04, 0.068, 0.07, -0.6, 0.25, 3],
      [0.22, -0.12, 0.08, 0.09, 0.35, -0.05, 4], [0.34, 0.02, 0.055, 0.06, 0.6, 0.2, 0], [0.15, -0.38, 0.06, 0.07, 0.3, -0.4, 0], [0.03, -0.45, 0.07, 0.08, 0, -0.6, 3], [0.1, 0.08, 0.05, 0.055, 0.2, 0.3, 0]]) shroom('spine', [x, top(x, z) - 0.02, z], [lx, 1, lz], r, h, cap, sp);       // the glowing caps, most of them over his right shoulder: one great one over all, and the rest stood about it
    for (let i = 0; i < 3; i++) { const x = rs(-0.4, 0.4), z = rs(-0.4, 0.1), r = rs(0.024, 0.036); shroom('spine', [x, top(x, z) - 0.01, z], [x * 0.6, 1, z * 0.6], r, r * rs(1, 1.5), cap); }
    for (const [x, z] of [[-0.06, -0.33], [-0.3, -0.36], [0.27, -0.27], [0.07, -0.1]]) { const r = rs(0.024, 0.036); shroom('spine', [x, top(x, z) - 0.01, z], [x, 1, z * 0.5], r, r * 1.4, wrist); }       // and small purple ones among them
    for (let i = 0; i < 10; i++) { const a = rs(-2.4, 2.4), y = rs(0.22, 0.6), z = surf(Math.sin(a) * 0.3, y, -1); if (z != null) GP('spine', cap).sph(rs(0.01, 0.017), cap, { x: Math.sin(a) * 0.3, y, z: z - 0.005 }, 4, 3); }       // specks of the same light in his bark
    for (const [y, th, r] of [[0.58, 0.35, 0.14], [0.58, 0.95, 0.12], [0.49, 0.15, 0.125], [0.49, 0.7, 0.13], [0.41, 0.45, 0.11], [0.41, 1.1, 0.09]]) {       // the shelves, stepped up the front and outside of his right shoulder
      const s = Math.sqrt(Math.max(0.05, 1 - sq((y - 0.43) / 0.21))), dx = -Math.sin(th), dz = Math.cos(th); shelfOn(T, -0.36 + dx * 0.25 * s * 0.98, y, 0.02 + dz * 0.23 * s * 0.98, dx, dz, r); }
    for (const [y, th, r] of [[0.55, 2.3, 0.1], [0.46, 2.0, 0.085], [0.46, 2.7, 0.08]]) { const s = Math.sqrt(Math.max(0.05, 1 - sq((y - 0.43) / 0.21))), dx = Math.sin(th), dz = Math.cos(th); shelfOn(T, 0.36 + dx * 0.25 * s * 0.98, y, 0.02 + dz * 0.23 * s * 0.98, dx, dz, r); }       // and a few behind the left
    // his hips: a knot of root, and roots hanging from it before and behind
    Hp.fball(bark, { y: -0.05, sx: 0.35, sy: 0.24, sz: 0.28, cf: wd, sh: 0.6 }, [7, 0.1, 0.8, 2.2], 28, 9);
    for (const k of [-1, 1]) for (const [p, r] of [[[[k * 0.02, 0.12, 0.24], [k * 0.08, -0.02, 0.27], [k * 0.15, -0.14, 0.2], [k * 0.21, -0.2, 0.1]], 0.05], [[[k * 0.17, 0.1, 0.2], [k * 0.24, -0.02, 0.2], [k * 0.27, -0.13, 0.12]], 0.045]])
      Hp.root(p, r, r * 0.7, bark, { cf: wd, en: 0.2, fl: [2, 0.2, 0.5, r * 60] }, 10, 9);       // roots down over the front of his hips and into his thighs
    for (let i = 0; i < 12; i++) { const a = -2.9 + i * 0.527 + rs(-0.08, 0.08), x = Math.sin(a) * 0.31, z = Math.cos(a) * 0.25, h = rs(0.13, 0.24); if (Math.abs(x) > 0.18 && Math.abs(z) < 0.16 || i % 2) continue;
      Hp.root([[x, -0.04, z], [x * 1.1, -0.04 - h * 0.45, z * 1.12], [x * 1.12 + rs(-0.03, 0.03), -0.04 - h, z * 1.16]], rs(0.05, 0.064), 0.01, bark, { cf: bk }, 7, 5); }
    // his legs: trunks of twisted root, a knot at the knee, and each foot a spread of roots over the ground, clawed
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const Lg = R.P('leg' + s), Sh = R.P('shin' + s);
      const fz = -0.1, fx = -k * 0.03;       // (the knee is carried forward of the hip and out from it, and the foot set back under it again and in a little: he stands crouched, bow-legged)
      Lg.root([[0, 0.1, 0], [k * 0.06, -0.12, 0.06], [k * 0.13, -0.31, 0.1]], 0.215, 0.155, bark, { cf: wd, en: 0.16, fl: [8, 0.22, 1.1 * k, 0.4] }, 40, 12);
      Sh.fball(bark, { sx: 0.16, sy: 0.15, sz: 0.165, cf: wd }, [7, 0.12, 0.5, 1], 28, 8).root([[0, 0.02, 0.0], [fx * 0.45, -0.15, fz * 0.55], [fx, -0.32, fz]], 0.14, 0.17, bark, { cf: wd, fl: [8, 0.22, -0.9 * k, 1.3] }, 40, 12);
      Sh.sph(1, bark, { x: fx, y: -0.335, z: 0.05 + fz, sx: 0.18, sy: 0.065, sz: 0.21, cf: wft }, 8, 5);
      for (const [dx, dz, l] of [[0.12, 0.27, 1], [0.035, 0.31, 1.05], [-0.06, 0.28, 1], [0.17, 0.1, 0.8]]) {       // toes of root, clawed
        const q = k * dx, x = q + fx, e = [x, -0.385, dz * l + fz]; Sh.root([[q * 0.3 + fx, -0.27, 0.04 + fz], [q * 0.75 + fx, -0.35, dz * 0.55 * l + fz], e], 0.066, 0.032, bark, { cf: wft }, 6, 5);
        Sh.root([e, [x + q * 0.06, -0.39, e[2] + 0.045], [x + q * 0.08, -0.4, e[2] + 0.085]], 0.032, 0, claw, { c2: shade(claw, 0.35), sh: 0.6 }, 4, 3); }
      Sh.root([[fx, -0.27, -0.04 + fz], [fx, -0.35, -0.13 + fz], [fx, -0.39, -0.19 + fz]], 0.06, 0.012, bark, { cf: wd }, 6, 5);       // and a spur behind
    }
    // his arms: a ball of shoulder under moss; the arm a trunk of roots twisted together, a knot at the elbow; the forearm thicker than the arm above it, with a root wound round it, broken branches out of it and purple caps at the outside of the wrist; and a great hand of four long fingers of root, knotted at the joints and curling under, each ending in a claw, and a thumb
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const A = R.P('arm' + s), F = R.P('fore' + s), H = R.P('hand' + s), wo = W(1, 0.45, k), cl = { c2: shade(claw, 0.35), sh: 0.6 };
      A.fball(bark, { x: k * 0.02, sx: 0.225, sy: 0.21, sz: 0.22, cf: wd }, [6, 0.16, 0.7 * k, 0.5], 30, 10).sph(1, moss, { x: k * 0.05, y: 0.15, sx: 0.17, sy: 0.07, sz: 0.16, ry: k, cf: mos }, 8, 5).root([[0, 0.06, 0], [0, -0.15, 0.01], [0, -0.37, 0]], 0.16, 0.13, bark, { cf: wo, fl: [7, 0.24, 1.1 * k, 0.9] }, 35, 10);
      vine(A, 0.02, -0.32, 0.145, 0.13, 2 - k, 0.22 * k, 0.032);
      for (const [p, r] of [[[[k * 0.13, -0.22, 0.1], [k * 0.17, 0.0, 0.15], [k * 0.08, 0.19, 0.11], [-k * 0.07, 0.19, 0.06]], 0.048], [[[k * 0.2, -0.16, 0.0], [k * 0.235, 0.07, -0.01], [k * 0.11, 0.215, -0.02], [-k * 0.05, 0.2, -0.04]], 0.05], [[[k * 0.12, -0.22, -0.11], [k * 0.15, 0.0, -0.16], [k * 0.06, 0.18, -0.13], [-k * 0.08, 0.17, -0.09]], 0.045]])
        A.root(p, r, r * 0.8, bark, { cf: wd, en: 0.2, fl: [2, 0.2, 0.5, r * 50] }, 10, 10);       // roots up over the ball of his shoulder and into him, so that it is all of a piece with him
      A.fball(bark, { y: -0.35, z: -0.015, sx: 0.135, sy: 0.125, sz: 0.14, cf: wo }, [6, 0.12, 0.4, 2], 24, 7);
      F.root([[0, 0.04, 0], [0, -0.2, 0.012], [0, -0.46, 0]], 0.145, 0.185, bark, { cf: wo, fl: [8, 0.22, -1.3 * k, 0.2], kn: [[0.55, 0.24]] }, 40, 12); vine(F, -0.02, -0.4, 0.175, 0.205, 1 + k, -0.25 * k, 0.034);
      branch(F, [[k * 0.17, -0.3, -0.1], [k * 0.24, -0.27, -0.15], [k * 0.29, -0.2, -0.19]], 0.022); branch(F, [[k * 0.05, -0.1, 0.17], [k * 0.07, -0.05, 0.26], [k * 0.05, 0.02, 0.31]], 0.02);
      branch(F, [[k * 0.13, -0.06, -0.07], [k * 0.22, 0.03, -0.13], [k * 0.28, 0.12, -0.13]], 0.036); branch(F, [[k * 0.16, -0.16, 0.03], [k * 0.26, -0.11, 0.05], [k * 0.33, -0.05, 0.03]], 0.03);
      for (let i = 0; i < 5; i++) shroom('fore' + s, [k * 0.19, -0.27 - i * 0.033, rs(-0.08, 0.08)], [k, rs(0.1, 0.6), rs(-0.4, 0.4)], rs(0.04, 0.064), rs(0.04, 0.07), wrist);
      for (let i = 0; i < 3; i++) GP('fore' + s, cap).sph(0.013, cap, { x: -k * 0.08 + i * 0.03, y: -0.12 - i * 0.08, z: 0.19 }, 4, 3);
      H.fball(bark, { y: -0.07, z: 0.025, sx: 0.19, sy: 0.12, sz: 0.15, cf: wo }, [6, 0.1, 0.3, 1], 10, 7);
      for (let i = 0; i < 4; i++) { const x = k * (0.12 - i * 0.08), l = i === 1 || i === 2 ? 1 : 0.88, p = [[x, -0.09, 0.06], [x * 1.15, -0.09 - 0.09 * l, 0.16], [x * 1.28, -0.09 - 0.21 * l, 0.22], [x * 1.34, -0.09 - 0.33 * l, 0.2]], e = p[3];
        H.root(p, 0.054, 0.035, bark, { cf: wo, kn: [[0.3, 0.2], [0.68, 0.18]], fl: [3, 0.18, 0.5, i] }, 6, 8); H.root([e, [e[0] * 1.02, e[1] - 0.06, e[2] - 0.005], [e[0] * 1.03, e[1] - 0.1, e[2] - 0.055]], 0.036, 0, claw, cl, 5, 4); }
      { const p = [[-k * 0.13, -0.05, 0.06], [-k * 0.19, -0.14, 0.12], [-k * 0.18, -0.24, 0.18]], e = p[2]; H.root(p, 0.05, 0.035, bark, { cf: wo, kn: [[0.5, 0.15]], fl: [3, 0.18, 0.5] }, 7, 7); H.root([e, [e[0] * 0.95, e[1] - 0.05, e[2] + 0.035], [e[0] * 0.85, e[1] - 0.07, e[2] + 0.085]], 0.036, 0, claw, cl, 5, 4); }
    }
    // his head: a beast's skull of bark, wide at the brow and the cheeks: one heavy brow across it all, drawn down into a V over the lamps of his eyes, deep in their hollows under it; the hollow of his nose a dark cleft between them, the bones of his cheeks drawn back from it, under them the arch of his upper jaw, fangs hanging from it, and the maw gaping under that with a light in the throat of it; moss over the crown, a mane of root tendrils swept back off it close over his skull and down his neck, and branches out of the crown like antlers
    Hd.fball(bark, { y: 0.13, z: -0.03, sx: 0.19, sy: 0.15, sz: 0.18, cf: wh, sh: 0.65 }, [7, 0.1, 0.6, 0.3], 28, 10).fball(bark, { y: 0.1, z: 0.085, sx: 0.15, sy: 0.1, sz: 0.105, cf: wh, sh: 0.62 }, [6, 0.1, 0.3, 1.1], 24, 8);       // the dome of his skull, and the face under the brow
    for (const k of [-1, 1]) Hd.root([[k * 0.18, 0.205, -0.04], [k * 0.165, 0.228, 0.07], [k * 0.1, 0.214, 0.152], [k * 0.012, 0.166, 0.196]], 0.052, 0.022, bark, { cf: wh, kn: [[0.3, 0.18]], fl: [3, 0.2, 0.3, 0.7 + k] }, 12, 12);       // the brow, a ridge from each temple, thick there, coming down to meet the other in a V over his nose
    for (const k of [-1, 1]) for (const [x, y, z, h] of [[0.15, 0.255, 0.06, 0.07], [0.11, 0.245, 0.12, 0.05], [0.06, 0.225, 0.165, 0.035]]) spikeOn(Hd, 0.016, bark, [k * x, y - 0.012, z], [k * (x + 0.02), y + h * 0.7, z - h * 0.7], { c2: barkL }, 4);       // thorns along the top of the brow
    for (const k of [-1, 1]) for (const [p, r] of [[[[k * 0.035, 0.2, 0.185], [k * 0.05, 0.255, 0.135], [k * 0.06, 0.29, 0.05]], 0.013], [[[k * 0.125, 0.16, 0.135], [k * 0.165, 0.18, 0.075], [k * 0.185, 0.18, -0.01]], 0.012], [[[k * 0.05, 0.112, 0.18], [k * 0.1, 0.07, 0.162], [k * 0.15, 0.045, 0.12]], 0.011], [[[k * 0.11, 0.25, 0.08], [k * 0.12, 0.28, 0.0], [k * 0.12, 0.27, -0.09]], 0.012]])
      Hd.root(p, r, r * 0.4, bark, { cf: wh }, 5, 6);       // and the wrinkles of his face: thin roots over his brow and cheeks and back from his eyes
    Hd.root([[0.13, 0.03, -0.01], [0.125, 0.035, 0.1], [0.065, 0.045, 0.185], [0, 0.05, 0.205], [-0.065, 0.045, 0.185], [-0.125, 0.035, 0.1], [-0.13, 0.03, -0.01]], 0.033, 0.033, bark, { cf: bk, fl: [2, 0.16, 0.3] }, 10, 14);       // the arch of the upper jaw
    Hd.sph(1, maw, { y: 0.018, z: 0.08, sx: 0.115, sy: 0.03, sz: 0.125, sh: 1 }, 10, 6); GP('head', eye).sph(1, eye, { y: -0.04, z: 0.09, sx: 0.088, sy: 0.042, sz: 0.088 }, 10, 6);       // the roof of his mouth, and the light in his throat
    Hd.cone(0.034, 0.075, maw, { y: 0.112, z: 0.188, rx: Math.PI, sz: 0.5, sh: 1 }, 3);       // the hollow of his nose, under the V of the brow
    for (const k of [-1, 1]) {
      Hd.root([[k * 0.06, 0.1, 0.175], [k * 0.13, 0.095, 0.13], [k * 0.19, 0.11, 0.05], [k * 0.205, 0.13, -0.03]], 0.04, 0.03, bark, { cf: wh, en: 0.2, fl: [2, 0.18, 0.3] }, 10, 9);       // the bones of his cheeks, drawn back from his nose to the side of his skull
      Hd.sph(1, maw, { x: k * 0.078, y: 0.143, z: 0.158, sx: 0.055, sy: 0.036, sz: 0.04, rz: k * 0.3 }, 8, 6);       // the hollows of his eyes
      GP('head', eye).sph(1, eye, { x: k * 0.078, y: 0.143, z: 0.178, sx: 0.04, sy: 0.022, sz: 0.022, rz: k * 0.3 }, 8, 6);
      const h = halo(eye, 0.34, 0.85); h.position.set(k * 0.078, 0.143, 0.196); B.head.add(h);
      for (const [p, r] of [[[[k * 0.17, 0.24, 0.02], [k * 0.19, 0.265, -0.1], [k * 0.18, 0.21, -0.22], [k * 0.16, 0.09, -0.3], [k * 0.15, -0.04, -0.34]], 0.021], [[[k * 0.08, 0.275, 0.0], [k * 0.1, 0.292, -0.12], [k * 0.1, 0.225, -0.25], [k * 0.09, 0.1, -0.33], [k * 0.08, -0.02, -0.38]], 0.02],
        [[[k * 0.2, 0.15, 0.03], [k * 0.215, 0.15, -0.07], [k * 0.205, 0.07, -0.17], [k * 0.19, -0.04, -0.23]], 0.018], [[[k * 0.13, 0.26, -0.05], [k * 0.15, 0.255, -0.17], [k * 0.14, 0.15, -0.28], [k * 0.12, 0.02, -0.35]], 0.018],
        [[[k * 0.2, 0.09, 0.02], [k * 0.215, 0.06, -0.06], [k * 0.21, -0.02, -0.12], [k * 0.19, -0.1, -0.15]], 0.016], [[[k * 0.03, 0.288, -0.04], [k * 0.04, 0.282, -0.16], [k * 0.04, 0.2, -0.27], [k * 0.03, 0.08, -0.34]], 0.016]]) Hd.root(p, r, 0.004, bark, { cf: wd, pw: 0.6 }, 6, 9);       // the mane, swept back close over his skull and down his neck
      branch(Hd, [[k * 0.06, 0.24, -0.02], [k * 0.1, 0.37, -0.06], [k * 0.13, 0.47, -0.14], [k * 0.17, 0.54, -0.25]], 0.036, [[0.35, [k * 0.24, 0.48, -0.04]]]);       // the antlers
      branch(Hd, [[k * 0.13, 0.21, -0.1], [k * 0.2, 0.32, -0.17], [k * 0.26, 0.41, -0.21], [k * 0.31, 0.46, -0.3]], 0.03, [[0.4, [k * 0.22, 0.49, -0.1]]]);
    }
    const tooth = (P, x, y, z, ln, dn, r) => P.root([[x, y, z], [x * 1.03, y + dn * ln * 0.5, z + 0.012], [x * 1.06, y + dn * ln, z - 0.008]], r, 0, fang, { c2: shade(fang, 0.25), sh: 0.55 }, 5, 4);       // a fang: hooked a little, to a point
    for (const [f, ln, r] of [[-0.95, 0.05, 0.015], [-0.72, 0.075, 0.018], [-0.45, 0.15, 0.027], [-0.2, 0.065, 0.016], [0.2, 0.065, 0.016], [0.45, 0.15, 0.027], [0.72, 0.075, 0.018], [0.95, 0.05, 0.015]]) { const a = f * 1.35; tooth(Hd, 0.118 * Math.sin(a), 0.025, 0.04 + 0.17 * Math.cos(a), ln, -1, r); }
    // the lower jaw (a bone of its own, hung open: animHero): a heavy U of bark coming to a point at the chin, fangs standing up out of it, roots hanging from the chin
    J.root([[0.13, 0.0, -0.03], [0.12, -0.04, 0.075], [0.075, -0.075, 0.165], [0, -0.092, 0.2], [-0.075, -0.075, 0.165], [-0.12, -0.04, 0.075], [-0.13, 0.0, -0.03]], 0.044, 0.044, bark, { cf: bk, kn: [[0.5, 0.3]], fl: [2, 0.16, 0.4] }, 10, 16);
    J.sph(1, bark, { y: -0.105, z: 0.185, sx: 0.06, sy: 0.045, sz: 0.048, cf: bk }, 8, 6).sph(1, maw, { y: -0.045, z: 0.065, sx: 0.105, sy: 0.03, sz: 0.125, sh: 1 }, 10, 6);
    for (const [f, ln, r] of [[-0.85, 0.05, 0.015], [-0.55, 0.15, 0.026], [-0.25, 0.055, 0.014], [0.25, 0.055, 0.014], [0.55, 0.15, 0.026], [0.85, 0.05, 0.015]]) { const a = f * 1.35; tooth(J, 0.108 * Math.sin(a), -0.04, 0.02 + 0.168 * Math.cos(a), ln, 1, r); }
    for (const x of [-0.04, 0.045]) J.root([[x, -0.115, 0.165], [x * 1.3, -0.195, 0.145], [x * 1.5, -0.275, 0.095]], 0.024, 0.004, bark2, { cf: bk }, 6, 5);
    glowParts(R, Gs);
    { const g = R.nb('gpods', 0, 0, 0, B.spine);       // the light of the caps on his back, which breathes
      for (const [x, z, s, dy] of [[0.0, -0.22, 0.9, 0.2], [-0.2, -0.05, 0.65, 0.1], [-0.33, -0.15, 0.55, 0.09], [0.22, -0.12, 0.5, 0.08], [-0.11, 0.07, 0.45, 0.07]]) { const h = halo(cap, s, 0.55); h.position.set(x, top(x, z) + dy, z); h.userData.s0 = s; g.add(h); }
      for (const k of [-1, 1]) { const h = halo(wrist, 0.32, 0.6); h.position.set(k * 0.2, -0.32, 0); B['fore' + (k > 0 ? 'L' : 'R')].add(h); } }
    return { style: 'maul', size: 1.18, ptop: 1.9 };       // (ptop: how high his posters are framed from; he carries his head low)
  },
  zarek(R, L) {       // the Fulgurite Conduit: a young man, lean, his black hair swept up and back from his brow, a lock or two fallen over it, lightning caught in it, and eyes that glow; a navy greatcoat with a high collar lined in teal and long tails behind, open over a teal vest buttoned in brass; layered pauldrons of brass with a blue gem, a brass gorget at his throat; a strap of leather across his chest from his right shoulder, a belt with a round brass buckle, pouches, and vials of lightning that glow; fingerless gloves under brass bracers striped with light, dark trousers, brown boots with brass at the knee; two Fulgurite Spires crossed on his back, their grips up over his shoulders. His hands are empty until he draws one to throw (dartL, dartR); for a skill he calls a ring of them round himself (zring)
    const b = R.b, zf = 0.158 * b, coat = L.body, coatL = shade(coat, 0.16), coatD = shade(coat, -0.32), vest = L.vest || '#1d7468', vestL = shade(vest, 0.2), brass = L.brass || L.trim, br2 = shade(brass, 0.2), brD = L.brass2 || shade(brass, -0.35),
      lea = L.leather || '#6b4528', lea2 = shade(lea, 0.2), leaD = shade(lea, -0.3), glove = L.glove || shade(lea, -0.45), gem = L.gem || '#3fa8ff', vial = L.vial || L.glow, crys = L.crys || '#c4f6ff', core = L.core || '#ffd25a', bolt = L.bolt || L.glow,
      hair = L.hair, hairH = L.hair2 || shade(hair, 0.3), skin = L.skin,
      Gs = {}, gp = (bn, c) => (Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB())), TP = {}, tp = bn => (TP[bn] || (TP[bn] = new PB()));
    const inner = g => { g = g.toNonIndexed(); const p = g.attributes.position.array, nm = g.attributes.normal.array;       // (a surface seen from inside: its faces turned about)
      for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const a = i + 3 + j, z = i + 6 + j, q = p[a]; p[a] = p[z]; p[z] = q; const n = nm[a]; nm[a] = nm[z]; nm[z] = n; }
      for (let i = 0; i < nm.length; i++) nm[i] = -nm[i]; return g; };
    baseBody(R, { body: coat, body2: coatL, trim: lea, skin, sleeve: coat, fore: coat, glove, pants: L.pants || '#18203c', boot: L.boot || lea, noEyes: true });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'); R.B.head.scale.setScalar(0.95);       // (his head a little smaller than most: he is drawn nearer a man's proportions)
    // the vest where the coat stands open: teal, buttoned in brass down one side, a darker band at its foot; the coat's lapels either side of it, edged in brass
    T.box(0.24, 0.37, 0.02, vest, { y: 0.255, z: zf + 0.002, c2: vestL, sh: 0.85 }).box(0.24, 0.05, 0.024, shade(vest, -0.3), { y: 0.075, z: zf + 0.004 })
      .box(0.014, 0.34, 0.022, shade(vest, -0.28), { x: 0.03, y: 0.27, z: zf + 0.008, rz: -0.22 });       // (the edge of its flap, buttoned across)
    for (let i = 0; i < 4; i++) T.sph(0.015, brass, { x: 0.075 - i * 0.012, y: 0.38 - i * 0.075, z: zf + 0.016, sz: 0.6, c2: br2 }, 6, 4);
    for (const k of [-1, 1]) T.box(0.05, 0.42, 0.024, coatL, { x: k * 0.135, y: 0.26, z: zf + 0.008, rz: -k * 0.1, c2: coat }).box(0.012, 0.42, 0.028, brass, { x: k * 0.112, y: 0.26, z: zf + 0.012, rz: -k * 0.1, c2: br2 });
    // the strap: leather across his chest from his right shoulder to his left hip, a brass buckle on it; and round behind, the harness the spears hang in: two straps crossed, a disc of brass where they cross
    T.strap(0.055, 0.6, 0.022, lea, { x: 0.0, y: 0.25, z: zf + 0.026, rz: 0.6, c2: lea2 }).box(0.05, 0.035, 0.03, brass, { x: -0.035, y: 0.3, z: zf + 0.036, rz: 0.6, c2: br2 }).box(0.03, 0.02, 0.034, brD, { x: -0.035, y: 0.3, z: zf + 0.04, rz: 0.6 });
    for (const k of [-1, 1]) T.strap(0.05, 0.56, 0.022, lea, { y: 0.27, z: -zf - 0.012, rz: k * 0.62, c2: lea2 });
    T.cyl(0.055, 0.055, 0.02, brass, { y: 0.28, z: -zf - 0.03, rx: HP2, c2: br2 }, 12).cyl(0.032, 0.032, 0.024, brD, { y: 0.28, z: -zf - 0.034, rx: HP2 }, 10);
    gp('spine', gem).oct(0.02, gem, { y: 0.28, z: -zf - 0.05, sz: 0.5, sy: 1.3 });
    // the gorget: a crescent of brass at his throat, a stud of the blue in it
    T.tor(0.12, 0.03, brass, { y: 0.5, z: 0.02, rx: HP2 + 0.25, rz: Math.PI + 0.5, sz: 0.8, c2: br2 }, 5, 14, Math.PI - 1.0).box(0.08, 0.045, 0.02, brD, { y: 0.47, z: 0.13, rx: -0.3 });
    gp('spine', gem).oct(0.02, gem, { y: 0.47, z: 0.145, sz: 0.5, sy: 1.3 });
    // the collar: standing high round the back and sides of his neck, open before, flared at the top, lined teal, a line of brass along its edge
    { const h = 0.2, t0 = 0.75, tl = TAU - 2 * t0, r0 = 0.15, r1 = 0.2, sz = 0.92;
      T.add(new THREE.CylinderGeometry(r1, r0, h, 14, 1, true, t0, tl), coat, { y: 0.6, z: -0.02, sz, c2: coatL, sh: 0.75 });
      T.add(inner(new THREE.CylinderGeometry(r1 * 0.97, r0 * 0.97, h, 14, 1, true, t0, tl)), shade(vest, -0.1), { y: 0.6, z: -0.02, sz });
      T.add(new THREE.CylinderGeometry(r1 * 1.01, r1 * 1.01, 0.022, 14, 1, true, t0, tl), brass, { y: 0.69, z: -0.02, sz }); }
    // the pauldrons: curved plates laid one under another down each shoulder, the top one brass with a blue gem in it, those below it the coat's blue edged in brass; brass gauntlets over dark gloves with the fingers out, flared at the elbow, a fin on the outside, striped with light
    const shell = (P, r, len, c, c2, k, o, ex) => { ex = ex || 0; const t0 = (k > 0 ? HP2 - 0.45 : Math.PI - 0.55) - ex, tl = HP2 + 1.0 + 2 * ex;
      P.add(new THREE.CylinderGeometry(r, r, len, 9, 1, true, t0, tl), c, Object.assign({ rx: HP2, c2, sh: 0.72 }, o));
      P.add(inner(new THREE.CylinderGeometry(r * 0.97, r * 0.97, len, 9, 1, true, t0, tl)), coatD, Object.assign({ rx: HP2 }, o)); };
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const A = R.P('arm' + s), Fo = R.P('fore' + s), Sh = R.P('shin' + s);
      for (const [r, len, x, y, rz, top] of [[0.112, 0.19, 0.07, -0.11, 0.85, 0], [0.122, 0.22, 0.045, -0.055, 0.5, 0], [0.13, 0.24, 0.02, 0.0, 0.18, 1]]) {
        if (!top) shell(A, r * 0.975 * b, len + 0.035, brass, br2, k, { x: k * x, y: y - 0.01, rz: k * rz }, 0.14);       // (the brass edge, under it and showing round it)
        shell(A, r * b, len, top ? brass : coatL, top ? br2 : coat, k, { x: k * (x - (top ? 0 : 0.004)), y: y + (top ? 0 : 0.004), rz: k * rz }); }
      A.cyl(0.042, 0.042, 0.018, brD, { x: k * 0.115, y: 0.06, rz: k * (HP2 - 0.45), c2: brass }, 10);
      gp('arm' + s, gem).sph(0.027, gem, { x: k * 0.125, y: 0.066, rz: k * (HP2 - 0.45), sy: 0.5 }, 8, 5);
      Fo.cyl(0.098 * b, 0.074 * b, 0.21, brass, { y: -0.16, c2: brD, sh: 0.8 }, 8).cyl(0.106 * b, 0.098 * b, 0.028, br2, { y: -0.05 }, 8).cyl(0.078 * b, 0.078 * b, 0.022, brD, { y: -0.26 }, 8)
        .box(0.05, 0.016, 0.03, lea2, { y: -0.31, z: 0.06 * b });
      spikeOn(Fo, 0.03, brass, [k * 0.07 * b, -0.12, -0.01], [k * 0.15 * b, -0.01, -0.02], { sz: 0.35, c2: br2 }, 4);       // (the fin)
      for (const [x, z] of [[0, 1], [k * 0.7, 0.7]]) gp('fore' + s, vial).box(0.018, 0.11, 0.012, vial, { x: x * 0.084 * b, y: -0.16, z: z * 0.084 * b, ry: Math.atan2(x, z) });
      // brown boots to below the knee, a cuff turned at the top, a brass strap, and a round guard of brass over the knee
      Sh.cyl(0.108 * b, 0.104 * b, 0.06, lea2, { y: -0.035, c2: lea }, 8).cyl(0.1 * b, 0.098 * b, 0.022, brD, { y: -0.2 }, 8).box(0.03, 0.03, 0.016, brass, { y: -0.2, z: 0.1 * b })
        .sph(0.074, brass, { y: 0.005, z: 0.07, sy: 1.15, sz: 0.6, c2: br2, sh: 0.72 }, 9, 7).tor(0.068, 0.009, brD, { y: 0.005, z: 0.084, sy: 1.15 }, 4, 14).box(0.03, 0.05, 0.02, brD, { y: -0.075, z: 0.09 }).box(0.2 * b, 0.04, 0.32, leaD, { y: -0.415, z: 0.055 });
    }
    // the belt: leather, a round brass buckle with a ring of the blue in it; three vials of lightning in brass caps at his left hip, a pouch at his right, and two more vials behind
    Hp.cyl(0.198 * b, 0.204 * b, 0.07, lea, { y: 0.03, sz: 0.84, c2: lea2 }, 12).cyl(0.048, 0.048, 0.022, brass, { y: 0.03, z: 0.172 * b + 0.012, rx: HP2, c2: br2 }, 12).cyl(0.028, 0.028, 0.026, brD, { y: 0.03, z: 0.172 * b + 0.016, rx: HP2 }, 10);
    gp('hips', gem).tor(0.034, 0.006, gem, { y: 0.03, z: 0.172 * b + 0.028 }, 3, 12);
    Hp.box(0.09, 0.1, 0.06, lea, { x: -0.15 * b, y: -0.035, z: 0.11, ry: -0.5, c2: lea2 }).box(0.095, 0.035, 0.066, lea2, { x: -0.15 * b, y: 0.002, z: 0.11, ry: -0.5 }).sph(0.012, brass, { x: -0.15 * b - 0.02, y: -0.02, z: 0.145, ry: -0.5 }, 5, 4);
    { const V = [[0.11, 0.135], [0.16, 0.1], [0.2, 0.05], [-0.15, -0.1], [-0.19, -0.04]];
      for (const [x, z] of V) { const xx = x * b, zz = z * b; Hp.cyl(0.024, 0.024, 0.022, brass, { x: xx, y: 0.075, z: zz, c2: br2 }, 6).cyl(0.022, 0.022, 0.016, brD, { x: xx, y: -0.05, z: zz }, 6); gp('hips', vial).cyl(0.019, 0.019, 0.11, vial, { x: xx, y: 0.012, z: zz }, 6); } }
    // the greatcoat below the belt: open before, its skirt down to his shins, and its long tails behind, edged in brass
    { const h = 0.5, rt = 0.205 * b, rb = 0.32 * b, t0 = 0.95, sz = 0.88;
      Hp.add(new THREE.CylinderGeometry(rt, rb, h, 16, 1, true, t0, TAU - 2 * t0), coat, { y: -h / 2, sz, c2: coatD, sh: 0.72 });
      Hp.add(inner(new THREE.CylinderGeometry(rt * 0.985, rb * 0.985, h, 16, 1, true, t0, TAU - 2 * t0)), shade(vest, -0.25), { y: -h / 2, sz });
      Hp.add(new THREE.CylinderGeometry(rb * 1.01, rb * 1.02, 0.03, 16, 1, true, t0, TAU - 2 * t0), brass, { y: -h + 0.02, sz });
      for (const k of [-1, 1]) cylOn(Hp, 0.011, 0.013, brass, [k * Math.sin(t0) * rt * 1.01, 0.0, Math.cos(t0) * rt * sz], [k * Math.sin(t0) * rb * 1.02, -h + 0.02, Math.cos(t0) * rb * sz], {}, 4); }
    R.nb('tails', 0, -0.06, -0.19 * b, R.B.hips);
    for (const [x, rz, len] of [[-0.11, -0.1, 0.8], [0.11, 0.1, 0.8], [0, 0, 0.72]]) { strip(R, 'tails', x ? 0.2 : 0.14, len, 0.026, x ? coat : coatD, { x, z: x ? 0 : 0.012, rz, c2: coatD, sh: 0.7 });
      if (x) { const [Q, y] = onStrip(R, 'tails', len - 0.01); Q.box(0.2, 0.026, 0.032, brass, { x: x + Math.sin(rz) * len / 2, y, rz, c2: br2 }); } }
    // his face: eyes that glow blue, set hard under straight dark brows drawn down at the middle; a straight nose, a lean jaw, a set mouth
    for (const k of [-1, 1]) {
      eyeOn(H, k, skin, { iris: L.eye || bolt, glow: gp('head', L.eye || bolt), lash: '#141a26' }); browOn(H, k, shade(hair, 0.08), 0.05, 0.018, 0.372, -0.14);
    }
    H.cone(0.022, 0.07, shade(skin, -0.04), { y: 0.245, z: 0.268, rx: -0.4, sz: 0.7 }, 4);
    // his hair: black with a sheen of blue, swept up and back from his brow in thick locks and short at the sides; a lock or two fallen forward over his brow; and lightning caught in it
    hairCap(H, hair, Math.PI * 0.55, -0.42); H.sph(0.258, hair, { y: 0.32, z: -0.07, sy: 1.0, sz: 0.94, c2: hairH }, 12, 8);
    H.sph(0.2, hair, { y: 0.5, z: 0.01, sx: 1.12, sy: 0.62, sz: 1.22, rx: -0.35, c2: hairH }, 12, 7);       // (the height of it over his brow)
    const SP = [       // [base x, y, z, tip x, y, z, r]: up and back from his brow; back over the crown; back and down behind; laid back flat over his ears
      [0.0, 0.5, 0.19, 0.02, 0.72, 0.0, 0.1], [0.12, 0.48, 0.17, 0.17, 0.68, -0.02, 0.085], [-0.12, 0.48, 0.17, -0.16, 0.67, -0.03, 0.085],
      [0.05, 0.62, 0.02, 0.08, 0.7, -0.34, 0.1], [-0.07, 0.62, 0.02, -0.1, 0.68, -0.34, 0.1], [0.17, 0.57, 0.0, 0.25, 0.6, -0.3, 0.08], [-0.17, 0.57, 0.0, -0.25, 0.59, -0.31, 0.08],
      [0.0, 0.48, -0.16, 0.02, 0.42, -0.46, 0.09], [0.14, 0.43, -0.15, 0.22, 0.36, -0.42, 0.075], [-0.14, 0.43, -0.15, -0.22, 0.35, -0.42, 0.075],
      [0.22, 0.38, 0.05, 0.28, 0.4, -0.18, 0.055], [-0.22, 0.38, 0.05, -0.28, 0.39, -0.19, 0.055]];
    for (const [x, y, z, tx, ty, tz, r] of SP) spikeOn(H, r, hair, [x, y, z], [tx, ty, tz], { sz: 0.66, c2: hairH, sh: 0.85 }, 5);
    for (const [x, tx, ty, r] of [[0.03, 0.075, 0.36, 0.036], [-0.06, -0.09, 0.385, 0.03]]) spikeOn(H, r, hair, [x, 0.52, 0.2], [tx, ty, 0.275], { sz: 0.55, c2: hairH }, 4);       // (fallen over his brow)
    for (const [x, y, z, ry] of [[0.16, 0.7, -0.08, 0.4], [-0.18, 0.66, -0.12, -0.5]]) {       // (zigzags of lightning in it)
      const P = gp('head', bolt); P.box(0.012, 0.07, 0.012, bolt, { x, y, z, rz: 0.6, ry }).box(0.012, 0.07, 0.012, bolt, { x: x + 0.02, y: y - 0.055, z, rz: -0.6, ry }).box(0.012, 0.05, 0.012, bolt, { x: x + 0.005, y: y - 0.1, z, rz: 0.5, ry }); }
    // a Fulgurite Spire, as in his hand or on his back: a pommel of brass, a short banded shaft, a grip of brass rings with his light between them, a flared collar with claws, and the long blade of pale crystal, a golden core in it. Along +y from the pommel (scale s: 1 is 0.8 long), y0 where it starts
    const spire = (bn, s, y0) => { const P = R.P(bn), G = gp(bn, vial), C = tp(bn), Co = gp(bn, core), at = y => (y0 || 0) + y * s;
      P.sph(0.034 * s, brass, { y: at(0.02), c2: br2 }, 6, 5).cyl(0.019 * s, 0.019 * s, 0.17 * s, brD, { y: at(0.105), c2: brass }, 6).cyl(0.023 * s, 0.023 * s, 0.014 * s, brass, { y: at(0.07) }, 6).cyl(0.023 * s, 0.023 * s, 0.014 * s, brass, { y: at(0.15) }, 6);
      G.cyl(0.025 * s, 0.025 * s, 0.11 * s, vial, { y: at(0.25) }, 6); for (let i = 0; i < 3; i++) P.tor(0.031 * s, 0.008 * s, brass, { y: at(0.205 + i * 0.045), rx: HP2, c2: br2 }, 3, 9);
      P.cyl(0.04 * s, 0.03 * s, 0.03 * s, brass, { y: at(0.315), c2: br2 }, 8).tor(0.044 * s, 0.009 * s, brD, { y: at(0.335), rx: HP2 }, 3, 10);
      for (let i = 0; i < 4; i++) { const q = i / 4 * TAU + 0.4; spikeOn(P, 0.011 * s, brass, [Math.cos(q) * 0.036 * s, at(0.33), Math.sin(q) * 0.036 * s], [Math.cos(q) * 0.05 * s, at(0.41), Math.sin(q) * 0.05 * s], {}, 3); }
      C.oct(0.075 * s, crys, { y: at(0.57), sy: 3.1, sz: 0.62, c2: '#ffffff' }).oct(0.036 * s, crys, { x: 0.04 * s, y: at(0.43), sy: 2.0, sz: 0.6, rz: -0.4 }).oct(0.034 * s, crys, { x: -0.038 * s, y: at(0.44), sy: 2.0, sz: 0.6, rz: 0.45 });
      Co.oct(0.026 * s, core, { y: at(0.55), sy: 6.5, sz: 0.8 }); };
    // two on his back, crossed: their pommels and grips up over his shoulders to be drawn, their blades down across his back (bkL, bkR: each its own, so that the one drawn is gone from his back until another comes to it)
    for (const [s, k] of [['L', 1], ['R', -1]]) { const B = R.nb('bk' + s, k * 0.27, 0.9, -0.28, R.B.spine), d = new THREE.Vector3(-k * 0.5, -0.86, -0.13).normalize();
      B.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); spire('bk' + s, 1.05); }
    // the spire drawn into his hand to be thrown (dartL, dartR: shown as he throws, animHero), held at its grip; and the ring of them he calls round himself for a skill (zring)
    for (const s of ['L', 'R']) { R.nb('dart' + s, 0, -0.03, 0.01, R.B['hand' + s]).rotation.x = Math.PI; spire('dart' + s, 1.05, -0.26); }
    R.nb('zring', 0, 1.15, 0, R.B.body); for (let i = 0; i < 4; i++) { R.nb('zr' + i, 0, 0, 0, R.B.zring); spire('zr' + i, 0.9, -0.2); }
    // light that crackles at his hands
    R.nb('spark', 0, -0.08, 0.03, R.B.handR); R.nb('sparkL', 0, -0.08, 0.03, R.B.handL);
    { const mat = GX.mat['zkcrys' + crys] || (GX.mat['zkcrys' + crys] = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, roughness: 0.15, metalness: 0.1, emissive: lin(shade(crys, -0.5)) }));
      for (const n in TP) { const ms = new THREE.Mesh(TP[n].geo(), mat); ms.renderOrder = 3; R.B[n].add(ms); } }
    glowParts(R, Gs);
    for (const n of ['zr0', 'zr1', 'zr2', 'zr3']) { const h = halo(core, 0.55, 0.7); h.position.set(0, 0.3, 0); R.B[n].add(h); }
    R.B.dartL.visible = R.B.dartR.visible = R.B.zring.visible = false;
    return { style: 'zflick' };
  },
  ravel(R, L) {       // the Spellthief (KIT_V 53), as he stands until his painted figure is here: the mask, the coat with its high collar and tails, the ivory at his breast, white gloves; the cane with an empty ring at its head
    const b = R.b, go = L.trim, co = L.body, iv = L.shirt; baseBody(R, { body: co, trim: go, skin: L.mask, sleeve: co, fore: co, glove: L.glove, pants: L.pants, boot: L.boot, eye: L.glow });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'); T.box(0.13, 0.4, 0.03, iv, { y: 0.27, z: 0.158 * b }).sph(0.07, iv, { y: 0.45, z: 0.13 * b, sz: 0.6, sy: 1.4 }); glowPart(R, 'spine', new THREE.OctahedronGeometry(0.03, 0), L.glow, 0, 0.46, 0.2 * b, 0.25);
    T.cyl(0.2, 0.14, 0.17, co, { y: 0.56, z: -0.03, sz: 0.95, c2: shade(co, 0.2) }, 16).tor(0.2, 0.012, go, { y: 0.645, z: -0.03, rx: HP2 }, 5, 20); for (const k of [-1, 1]) T.sph(0.13, L.cape, { x: k * 0.26 * b, y: 0.43, sy: 0.72 }).tor(0.13, 0.012, go, { x: k * 0.27 * b, y: 0.38, rx: HP2, rz: k * 0.3 }, 5, 18);
    Hp.cyl(0.2, 0.215, 0.06, shade(L.cape, 0.1), { y: 0.06, sz: 0.85 }, 14); R.nb('tails', 0, 0.05, -0.1, R.B.hips); strip(R, 'tails', 0.44, 0.74, 0.03, co, { c2: shade(co, 0.15), sh: 0.7 });
    for (const k of [-1, 1]) Hp.box(0.12, 0.56, 0.03, co, { x: k * 0.18, y: -0.22, z: 0.07, rz: k * 0.12, ry: k * 0.6 }).box(0.016, 0.56, 0.034, go, { x: k * 0.13, y: -0.22, z: 0.11, rz: k * 0.12, ry: k * 0.6 });
    hairCap(H, L.hair); H.sph(0.09, L.hair, { y: 0.32, z: -0.22, sy: 1.4 });
    const W = R.P('wpnR'); W.cyl(0.015, 0.018, 1.36, L.cane, { y: 0.1 }, 10).cyl(0.02, 0.008, 0.14, go, { y: -0.65 }, 10).tor(0.165, 0.017, L.ring, { y: 1.09 }, 8, 30).sph(0.035, go, { y: 0.84 });
    return { style: 'cane' };
  },
  sable(R, L) {       // the Clockwork Falconer (KIT_V 52), as she stands until her painted figure is here: the frock coat, the epaulettes, the waistcoat and the cravat, her hair up, the glass at her eye; the gauntlet, and the ivory-stocked rifle (along the hand's own z, as Sorrel's gun lies). Her hawks (hk0..5) go with the painted figure too: HERO_KIT
    const b = R.b, go = L.trim, br = L.brass, le = L.leather, iv = L.stock; baseBody(R, { body: L.body, trim: go, skin: L.skin, sleeve: L.body, fore: L.body, glove: shade(le, -0.25), pants: L.pants, boot: L.boot, eye: EYE_OF.sable });
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips'); bustOn(R, L.vest, { r: 0.104 }); T.sph(0.075, L.cravat, { y: 0.45, z: 0.14 * b, sz: 0.6, sy: 1.3 }).oct(0.026, L.lens, { y: 0.44, z: 0.2 * b }); T.tor(0.14, 0.05, shade(L.body, -0.1), { y: 0.5, rx: HP2, sz: 1.1 }, 6, 16).tor(0.16, 0.012, go, { y: 0.545, rx: HP2 }, 5, 20);
    for (const k of [-1, 1]) { T.sph(0.1, go, { x: k * 0.27 * b, y: 0.48, sy: 0.45 }); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.4; T.cyl(0.011, 0.011, 0.11, i & 1 ? go : shade(go, 0.3), { x: k * (0.27 * b + Math.cos(a) * 0.085), y: 0.41, z: Math.sin(a) * 0.09 }, 5); } }
    Hp.cyl(0.2, 0.215, 0.07, le, { y: 0.06, sz: 0.85 }, 14).box(0.07, 0.06, 0.03, go, { y: 0.06, z: 0.18 * b }); R.nb('tails', 0, 0.05, -0.1, R.B.hips); strip(R, 'tails', 0.42, 0.62, 0.03, L.body, { c2: shade(L.body, 0.15), sh: 0.7 });
    for (const k of [-1, 1]) { Hp.box(0.12, 0.5, 0.03, L.body, { x: k * 0.17, y: -0.2, z: 0.1, rz: k * 0.12, ry: k * 0.5 }).box(0.016, 0.5, 0.034, go, { x: k * 0.12, y: -0.2, z: 0.13, rz: k * 0.12, ry: k * 0.5 }); R.P('shin' + (k > 0 ? 'L' : 'R')).sph(0.075, le, { y: -0.01, z: 0.05 }).tor(0.085, 0.012, go, { y: -0.08, rx: HP2 }, 5, 14); }
    hairCap(H, L.hair); H.sph(0.12, L.hair, { y: 0.63, z: -0.14, sy: 0.8 }).cyl(0.008, 0.008, 0.36, go, { x: 0.03, y: 0.66, z: -0.14, rz: 1.1 }, 5).tor(0.066, 0.015, go, { x: 0.1, y: 0.3, z: 0.265 }, 6, 18); glowPart(R, 'head', new THREE.SphereGeometry(0.052, 12, 8), L.lens, 0.1, 0.3, 0.262, 0.2);
    const F = R.P('foreL'); F.cyl(0.095, 0.075, 0.2, br, { y: -0.1, c2: go }, 14).cyl(0.075, 0.07, 0.1, br, { y: -0.23 }, 12).tor(0.08, 0.012, go, { y: -0.19, rx: HP2 }, 5, 16).cyl(0.02, 0.02, 0.34, shade(br, -0.25), { x: 0.09, y: -0.16 }, 8).sph(0.055, br, { y: -0.31 }); glowPart(R, 'foreL', new THREE.CylinderGeometry(0.082, 0.08, 0.02, 16), L.lens, 0, -0.14, 0, 0.3);
    const W = R.P('wpnR'); W.box(0.05, 0.08, 0.3, iv, { y: -0.05, z: -0.24, rx: -0.22 }).box(0.055, 0.085, 0.24, br, { y: 0.036, z: 0.1 }).cyl(0.02, 0.022, 0.7, L.metal, { y: 0.045, z: 0.58, rx: HP2 }, 10).tor(0.024, 0.008, go, { y: 0.045, z: 0.4 }, 5, 12).tor(0.022, 0.008, go, { y: 0.045, z: 0.72 }, 5, 12).cyl(0.022, 0.022, 0.24, go, { y: 0.115, z: 0.13, rx: HP2 }, 10);
    return { style: 'falcon' };
  },
  nerith(R, L) {       // the Tidebell (Version 71): a pale witch of the deep, blue of skin, who never touches the ground. For a hat a great glowing jellyfish bell, seen through, with the four petals of light that a jellyfish has inside it, a scalloped rim of beads and frilled arms hanging down her back where hair would be; a frilled mantle, a string of pearls, fins on her forearms; a smaller bell for a skirt, and under it no legs, but ribbons and tendrils that trail as she drifts (one mesh of its own, bent afresh every frame: nerStep). In her right hand a little bell of shell, its clapper alight.
    const b = R.b, bell = L.bell, bell2 = L.bell2, rim = L.rim, fr = L.frill, core = L.core, pearl = L.pearl, skin = L.skin, body = L.body, eye = L.eye,
      Gs = {}, gp = (bn, c) => (Gs[bn + '|' + c] || (Gs[bn + '|' + c] = new PB())), TP = {}, tp = bn => (TP[bn] || (TP[bn] = new PB()));
    baseBody(R, { body, body2: shade(body, 0.12), trim: L.trim, skin, sleeve: skin, fore: skin, glove: skin, pants: body, boot: body, noEyes: true });
    for (const n of ['legL', 'legR', 'shinL', 'shinR']) delete R.pb[n];       // (no legs)
    const T = R.P('spine'), H = R.P('head'), Hp = R.P('hips');
    { const U = bustOn(R, body, { r: 0.1 }); U.P.oct(0.03, L.trim, { y: 0.02, z: U.cleft + 0.03, sy: 1.4, sz: 0.5 }); gp('bust', L.glow).oct(0.022, L.glow, { y: 0.02, z: U.cleft + 0.045, sy: 1.4, sz: 0.5 }); }
    // the mantle: two rows of frilled petals round her shoulders, and a high collar like a sea fan behind her neck
    for (const [n, r, y, len, c, c2] of [[12, 0.2, 0.44, 0.17, shade(fr, -0.3), fr], [10, 0.15, 0.5, 0.13, fr, shade(fr, 0.4)]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, x = Math.cos(a), z = Math.sin(a); if (z > 0.86) continue;
      spikeOn(T, 0.062, c, [x * r * b * 0.72, y + 0.015, z * r * b * 0.62], [x * (r + len) * b, y - 0.075, z * (r + len * 0.8) * b * 0.92], { c2, sz: 0.5, sh: 0.9 }, 5); }
    for (let i = 0; i < 7; i++) { const a = -HP2 + (i - 3) * 0.36, h = 0.2 - Math.abs(i - 3) * 0.028; spikeOn(T, 0.05, fr, [Math.cos(a) * 0.12, 0.49, Math.sin(a) * 0.11], [Math.cos(a) * 0.27, 0.53 + h, Math.sin(a) * 0.25 - 0.02], { c2: shade(bell, 0.25), sz: 0.35 }, 4); }
    for (let i = 0; i < 9; i++) { const a = HP2 + (i - 4) * 0.27, d = Math.abs(i - 4); T.sph(i === 4 ? 0.036 : 0.024, pearl, { x: Math.cos(a) * 0.158 * b, y: 0.36 + d * d * 0.0095, z: 0.03 + Math.sin(a) * 0.15 * b, c2: '#ffffff', sh: 0.9 }, 7, 5); }       // the pearls
    T.tor(0.15 * b, 0.018, L.trim, { y: 0.075, rx: HP2, sy: 0.8 }, 5, 14);
    // fins on her forearms, webbed hands
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, F = R.P('fore' + s);
      F.cyl(0.066, 0.07, 0.045, L.trim, { y: -0.055 }, 8).cyl(0.062, 0.066, 0.03, L.trim, { y: -0.225 }, 8);
      for (let i = 0; i < 3; i++) spikeOn(F, 0.05, fr, [k * 0.045, -0.07 - i * 0.055, -0.02], [k * (0.2 - i * 0.035), 0.0 - i * 0.07, -0.13 + i * 0.02], { c2: bell2, sz: 0.3 }, 4); }
    // her face: large eyes that glow, no whites to them, a fleck of light under each, and a gill or two at the jaw
    for (const k of [-1, 1]) { H.sph(0.064, '#141a35', { x: k * 0.105, y: 0.3, z: 0.222, sx: 1.0, sy: 1.22, sz: 0.5, rz: -k * 0.18, sh: 1 }, 9, 7); gp('head', eye).sph(0.036, eye, { x: k * 0.106, y: 0.305, z: 0.249, sx: 0.95, sy: 1.25, sz: 0.4, rz: -k * 0.18 }, 8, 6);
      gp('head', L.glow).sph(0.011, L.glow, { x: k * 0.135, y: 0.215, z: 0.225 }, 5, 4).sph(0.008, L.glow, { x: k * 0.165, y: 0.235, z: 0.205 }, 5, 4);
      H.box(0.012, 0.05, 0.03, shade(skin, -0.3), { x: k * 0.232, y: 0.16, z: 0.1, rz: k * 0.4 }); }
    // hair: a cap of it, smooth as weed under water, a parted fringe, and a lock before each ear
    hairCap(H, L.hair, Math.PI * 0.52, -0.34); H.sph(0.245, L.hair, { y: 0.2, z: -0.09, sx: 1.08, sy: 1.15, sz: 0.74, c2: shade(L.hair, 0.15) });
    for (const k of [-1, 1]) { spikeOn(H, 0.06, L.hair, [k * 0.21, 0.36, 0.1], [k * 0.27, -0.09, 0.11], { c2: bell, sz: 0.6 }, 6); spikeOn(H, 0.075, L.hair, [k * 0.05, 0.53, 0.17], [k * 0.2, 0.37, 0.235], { c2: shade(L.hair, 0.2), sz: 0.5 }, 5); }
    // the bell
    R.nb('bell', 0, 0.47, -0.05, R.B.head).rotation.x = -0.2; const B = R.P('bell'), br = 0.47;
    tp('bell').dome(br, bell2, { sy: 0.8, c2: bell, sh: 1 }, Math.PI * 0.56, 24, 9);
    gp('bell', shade(bell, 0.1)).dome(br * 0.7, bell, { y: 0.02, sy: 0.5 }, HP2, 16, 5);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78, x = Math.cos(a) * br * 0.38, z = Math.sin(a) * br * 0.38; gp('bell', core).tor(0.092, 0.024, core, { x, y: br * 0.56, z, rx: HP2 + 0.2 * Math.sin(a), rz: -a + 2.3, sz: 1 }, 5, 12, Math.PI * 1.55); }       // (its four petals of light)
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = Math.cos(a), z = Math.sin(a), ry = -br * 0.8 * 0.17;       // the rim: scallops with a bead between each two, and a rib of light up from every other one
      B.sph(0.062, fr, { x: x * br * 0.985, y: ry - 0.012, z: z * br * 0.985, sy: 0.8, c2: rim, sh: 0.95 }, 6, 5); gp('bell', rim).sph(0.02, rim, { x: Math.cos(a + 0.196) * br * 1.03, y: ry - 0.032, z: Math.sin(a + 0.196) * br * 1.03 }, 5, 4);
      if (i % 2 === 0) for (let j = 1; j < 5; j++) { const q = 0.3 + j * 0.27, rr = br * Math.sin(q) * 1.012, yy = br * 0.8 * Math.cos(q) * 1.012; gp('bell', rim).sph(0.0105 + 0.002 * j, rim, { x: x * rr, y: yy, z: z * rr }, 5, 4); } }
    B.tor(br * 0.985, 0.02, rim, { y: -br * 0.136, rx: HP2 }, 5, 28);
    for (let i = 0; i < 13; i++) { const a = -HP2 + (i - 6) * 0.355, len = 0.2 + 0.055 * (i % 3) + 0.06 * Math.max(0, Math.cos(a + HP2)); spikeOn(B, 0.02, rim, [Math.cos(a) * br * 0.97, -0.09, Math.sin(a) * br * 0.97], [Math.cos(a) * br * 1.02, -0.09 - len, Math.sin(a) * br * 1.02], { c2: bell2 }, 4); }       // threads hanging from it at the sides and the back (none before her face)
    { const h = halo(L.glow, 1.7, 0.42); h.position.set(0, 0.2, 0); R.B.bell.add(h); }
    // the frilled arms that hang from the bell down her back: cloth
    R.nb('veil', 0, 0.4, -0.27, R.B.head); for (const [x, len, w, c, rz] of [[0, 0.92, 0.17, fr, 0], [-0.13, 0.78, 0.13, bell2, -0.1], [0.13, 0.78, 0.13, bell2, 0.1]]) { strip(R, 'veil', w, len, 0.022, c, { x, rz, z: x ? 0.02 : -0.015, c2: shade(c, -0.25), sh: 0.92 });
      for (let i = 0; i < 6; i++) { const q = onStrip(R, 'veil', len * (0.1 + i * 0.15)), sx = x + Math.sin(rz) * (len * (0.1 + i * 0.15) - len / 2); for (const k of [-1, 1]) q[0].sph(0.036, i % 2 ? rim : c, { x: sx + k * w * 0.5, y: q[1], z: x ? 0.02 : -0.015, sx: 0.8, sy: 1.1, sz: 0.4 }, 5, 4); } }
    // the skirt: a smaller bell, seen through, over the root of her ribbons
    R.nb('skirt', 0, 0.03, 0, R.B.hips); tp('skirt').dome(0.33 * b, bell2, { y: -0.13, sy: 0.62, c2: body, sh: 1 }, Math.PI * 0.53, 20, 7);
    const S = R.P('skirt'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; S.sph(0.045, i % 2 ? fr : bell2, { x: Math.cos(a) * 0.325 * b, y: -0.155, z: Math.sin(a) * 0.325 * b, sy: 0.85, c2: rim }, 5, 4); if (i % 2) gp('skirt', rim).sph(0.014, rim, { x: Math.cos(a) * 0.34 * b, y: -0.19, z: Math.sin(a) * 0.34 * b }, 5, 4); }
    Hp.cone(0.17 * b, 0.42, body, { y: -0.2, rx: Math.PI, c2: shade(body, -0.35), sh: 0.8 }, 9);
    // the little bell in her hand
    const W = R.P('handR'); W.cyl(0.018, 0.018, 0.1, L.trim, { y: -0.08 }, 6).dome(0.075, fr, { y: -0.2, sy: 1.15, c2: rim, sh: 0.9 }, HP2, 10, 5).tor(0.075, 0.013, L.trim, { y: -0.2, rx: HP2 }, 5, 12); gp('handR', L.glow).sph(0.028, L.glow, { y: -0.215 }, 6, 5);
    { const h = halo(L.glow, 0.42, 0.6); h.position.set(0, -0.21, 0); R.B.handR.add(h); }
    const mat = GX.mat['nbell' + bell] || (GX.mat['nbell' + bell] = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false, roughness: 0.18, metalness: 0.05, emissive: lin(shade(bell, -0.45)) }));
    for (const n in TP) { const ms = new THREE.Mesh(TP[n].geo(), mat); ms.renderOrder = 3; R.B[n].add(ms); }
    glowParts(R, Gs);
    { const m = new THREE.Mesh(nerTendGeo(L, b), GX.mat.vc); m.name = 'tend'; m.userData.cm = 1; m.castShadow = true; m.frustumCulled = false; m.position.y = -0.06; R.B.hips.add(m); }
    return { style: 'tide', hover: 0.24, stride: 0.1, ptop: 2.45 };
  },
};
/* A Clockwork Hawk of Sable's, made here: brass from beak to tail, a plate of it to each feather, a cog at the root of each wing, and
   aether alight in its eyes, its breast and the joints of its wings. It faces +z, half a metre from beak to tail and a little more than
   one across, wings out. hawkParts fills three builders (body, left wing, right wing: each wing about its own root) and one for what is
   alight; hawkObj: a hawk that flies by itself (a dive, a patrol, the spiral); hawkPose: how its wings are held: open 0 (folded down its
   back) to 1 (spread), and how far down or up in their beat. Royal hawks are of paler gold. */
const HAWK_ROOT = [0.052, 0.035, 0.03];
function hawkCol(L, royal) { const b = royal ? '#f6d680' : L.trim || '#d9a94c'; return { a: shade(b, royal ? -0.12 : -0.3), b: shade(b, royal ? 0.12 : -0.08), c: shade(L.brass || '#b98a3c', royal ? -0.15 : -0.42), d: L.metal || '#4a5160', g: L.lens || L.glow || '#6fe6ec' }; }
function hawkParts(B, WL, WR, Gl, C) {
  B.loft([[-0.19, 0.022, 0.016], [-0.12, 0.04, 0.034], [-0.03, 0.058, 0.052], [0.06, 0.066, 0.062], [0.12, 0.054, 0.052], [0.17, 0.036, 0.038], [0.2, 0.032, 0.034]], C.a, { rx: HP2, c2: C.b, m: 'gold' }, 14, 2);
  for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) { const an = (i - 2 + (q & 1) * 0.5) * 0.62 - HP2, z = 0.13 - q * 0.062, ra = [0.05, 0.063, 0.062, 0.054][q]; B.add(bladeGeo([[Math.cos(an) * ra, Math.sin(an) * ra * 0.94, z], [Math.cos(an) * (ra + 0.007), Math.sin(an) * (ra + 0.007) * 0.94, z - 0.045], [Math.cos(an) * (ra - 0.002), Math.sin(an) * (ra - 0.002) * 0.94, z - 0.09]], 0.05, 0.005, [Math.cos(an), Math.sin(an), 0], 1, 4), (i + q) & 1 ? C.c : C.b, { c2: C.a, m: 'gold' }); }       // plates on its breast, laid like slates
  B.sph(0.04, C.b, { y: 0.03, z: 0.222, sz: 1.35, sy: 0.86, c2: C.a, m: 'gold' }, 12, 9).root([[0, 0.028, 0.256], [0, 0.03, 0.302], [0, 0.012, 0.334], [0, -0.016, 0.335]], 0.0225, 0.003, C.d, { m: 'steel' }, 7, 8);
  for (const k of [-1, 1]) B.add(bladeGeo([[k * 0.01, 0.058, 0.288], [k * 0.036, 0.061, 0.245], [k * 0.05, 0.06, 0.175]], 0.034, 0.009, [0, 1, 0], k, 6), C.c, { c2: C.a, m: 'gold' });       // its brows, drawn back to a crest
  for (let i = -2; i <= 2; i++) B.add(bladeGeo([[i * 0.016, 0.004 - Math.abs(i) * 0.003, -0.13], [i * 0.044, 0.004 - Math.abs(i) * 0.004, -0.24], [i * 0.072, -0.004 * Math.abs(i), -0.37 + Math.abs(i) * 0.016]], 0.082, 0.007, [0, 1, 0], 1, 7), i & 1 ? C.c : C.a, { c2: C.b, m: 'gold' });
  B.add(bladeGeo([[0, 0.071, 0.12], [0, 0.078, 0.02], [0, 0.056, -0.12]], 0.05, 0.01, [0, 1, 0], 1, 7), C.c, { c2: C.a, m: 'gold' });       // a plate down its back
  for (const k of [-1, 1]) { B.root([[k * 0.034, -0.05, 0.0], [k * 0.04, -0.098, 0.012]], 0.017, 0.009, C.c, { m: 'gold' }, 6, 4); for (const q of [-0.4, 0.15, 0.7]) B.root([[k * 0.04, -0.098, 0.012], [k * (0.04 + q * 0.02), -0.112, 0.045], [k * (0.04 + q * 0.03), -0.128, 0.056]], 0.0065, 0.002, C.d, { m: 'steel' }, 5, 4); Gl.sph(0.011, C.g, { x: k * 0.031, y: 0.037, z: 0.257 }, 7, 6); }
  Gl.sph(0.026, C.g, { y: -0.05, z: 0.09, sy: 0.6 }, 9, 7);
  for (const [P, k, s] of [[WL, 1, 'L'], [WR, -1, 'R']]) {
    P.root([[0, 0, 0], [k * 0.14, 0.022, 0.055], [k * 0.29, 0.012, 0.03], [k * 0.4, 0, -0.03]], 0.026, 0.009, C.c, { m: 'gold' }, 7, 9);
    for (let i = 0; i < 9; i++) { const u = i / 8, x0 = 0.03 + u * 0.35, z0 = 0.055 * Math.sin(u * 2.6) - u * u * 0.05, a = lerp(0.06, 1.12, Math.pow(u, 1.7)), l = lerp(0.2, 0.36, Math.pow(Math.sin(u * 2.2), 1.2)), dx = Math.sin(a) * l, dz = -Math.cos(a) * l;       // the long feathers, each half over the next
      P.add(bladeGeo([[k * x0, 0.002 - 0.003 * i, z0], [k * (x0 + dx * 0.5), 0.012 - 0.003 * i, z0 + dz * 0.52], [k * (x0 + dx), -0.003 * i, z0 + dz]], lerp(0.092, 0.066, u), 0.006, [0, 1, 0], k, 7), i & 1 ? C.a : C.b, { c2: C.a, m: 'gold' }); }
    for (let i = 0; i < 6; i++) { const u = i / 5, x0 = 0.03 + u * 0.3, z0 = 0.05 * Math.sin(u * 2.4) + 0.012; P.add(bladeGeo([[k * x0, 0.022, z0], [k * (x0 + 0.02 + 0.03 * u), 0.026, z0 - 0.055], [k * (x0 + 0.03 + 0.06 * u), 0.014, z0 - 0.12]], 0.078, 0.007, [0, 1, 0], k, 5), i & 1 ? C.c : C.a, { c2: C.c, m: 'gold' }); }       // and the short ones over their roots
    P.cyl(0.03, 0.03, 0.018, C.c, { x: k * 0.012, y: 0.026, z: 0.012, m: 'gold' }, 12); Gl[s].sph(0.016, C.g, { x: k * 0.012, y: 0.036, z: 0.012, sy: 0.6 }, 8, 6);
  }
}
function hawkObj(L, s, royal) {
  const C = hawkCol(L, royal), key = 'hawk' + C.a + C.g; let q = GX.hawkG && GX.hawkG[key];
  if (!q) { const P = [new PB(), new PB(), new PB(), new PB()]; P[3].L = P[4] = new PB(); P[3].R = P[5] = new PB(); hawkParts(P[0], P[1], P[2], P[3], C); q = (GX.hawkG || (GX.hawkG = {}))[key] = P.map(p => p.geo()); }
  const g = new THREE.Group(), put = (geo, mat, to) => { const m = new THREE.Mesh(geo, mat); m.userData.own = 0; (to || g).add(m); return m; }, W = [];
  put(q[0], GX.mat.vc).castShadow = true; put(q[3], glowMat(C.g));
  for (const [i, k] of [[1, 1], [2, -1]]) { const pv = new THREE.Group(); pv.position.set(k * HAWK_ROOT[0], HAWK_ROOT[1], HAWK_ROOT[2]); put(q[i], GX.mat.vc, pv); put(q[i + 3], glowMat(C.g), pv); g.add(pv); W.push(pv); }
  g.userData.w = W; g.scale.setScalar(s); return g;
}
function hawkPose(W, open, beat) {
  for (let i = 0; i < 2; i++) { const k = i ? -1 : 1, w = W[i]; w.position.y = HAWK_ROOT[1] + lerp(0.022, 0, open); w.rotation.set(lerp(0.26, 0, open), k * lerp(1.42, 0, open), k * (lerp(-0.12, 0.06, open) + beat * lerp(0.05, 1, open)), 'YZX'); w.scale.x = lerp(0.8, 1, open); }
}
/* where her hawks are when they are with her: the first on the gauntlet, the other two (and three royal ones outside them) wheeling about her
   shoulders. v.hkV[i]: is that hawk with her (the view says so, from the match; in the hall all three are); v.hkK[i]: how far it has come in. */
const _hkA = new THREE.Vector3(), _hkB = new THREE.Vector3();
function flockStep(v, B, s, t, dt, A, C) {
  const K = v.hkK || (v.hkK = [1, 1, 1, 0, 0, 0]), I = v.hkI || 0;
  for (let i = 0; i < 6; i++) {
    const h = B['hk' + i], on = v.hkV ? v.hkV[i] : i < 3; if (!h) continue;
    if (!on || s.dead > 0) { K[i] = 0; h.visible = false; continue; }
    const k = K[i] = Math.min(1, K[i] + dt * 3.4), e = 1 - Math.pow(1 - k, 3); h.visible = true; const W = [B['hk' + i + 'L'], B['hk' + i + 'R']];
    if (i === 0) {       // on her arm: it shifts its weight, looks about, and opens its wings to keep its balance when she moves
      B.body.updateWorldMatrix(true, false); B.foreL.updateWorldMatrix(true, false); B.foreL.localToWorld(_hkA.set(0.075, -0.13, 0.06)); B.body.worldToLocal(_hkA); const bal = Math.max(v.runK * 0.55, A >= 0 || C || s.leap || s.dash ? 0.85 : 0, 1 - e, I);
      v.hkB = (v.hkB || 0) + (bal - (v.hkB || 0)) * Math.min(1, dt * 7); h.position.set(_hkA.x + (1 - e) * 0.5, _hkA.y + 0.105 + (1 - e) * 1.0, _hkA.z - (1 - e) * 0.5); h.rotation.set(-0.42 + 0.15 * v.hkB, 0.35 + 0.35 * Math.sin(t * 0.7 + v.seed) * (1 - v.hkB), 0.05 * Math.sin(t * 2.1)); hawkPose(W, v.hkB, Math.sin(t * 12) * 0.38 * v.hkB); continue;
    }
    const ro = i > 2, a = t * (ro ? -1.5 : 1.15) + (ro ? (i - 3) * TAU / 3 : (i - 1) * Math.PI) + v.seed, r = (ro ? 1.12 : 0.86) + (1 - e) * 0.9, y = (ro ? 2.5 : 2.12) + 0.12 * Math.sin(t * 1.7 + i * 2) + (1 - e) * 1.1, dir = ro ? -1 : 1;
    h.position.set(Math.cos(a) * r, y, Math.sin(a) * r * 0.7 - 0.42); h.rotation.set(-0.1, -a + (dir > 0 ? 0 : Math.PI), 0); h.rotation.z = -dir * 0.38; hawkPose(W, 1, Math.sin(t * 9 + i * 1.9) * 0.42 * (0.55 + 0.45 * Math.sin(t * 0.9 + i)));
  }
}
/* Nerith's ribbons and tendrils: thirteen of them in a ring under her skirt, each a run of NTN rings of four corners (a ribbon broad and
   thin, a tendril round), all in one mesh. nerLay bends them: each goes down from where it hangs a length at a time, every length turned a
   little further than the last by the way she moves, by a wave that runs down it, and by what she is doing. */
const NTN = 11, NT_LIST = (() => { const l = []; for (let i = 0; i < 6; i++) l.push({ a: i / 6 * TAU + 0.52, r: 0.125, len: i % 2 ? 0.8 : 0.92, w: 0.062, th: 0.011, rib: 1, ph: i * 1.9 }); for (let i = 0; i < 7; i++) l.push({ a: i / 7 * TAU, r: 0.19, len: 0.74 + 0.08 * (i % 3), w: 0.019, th: 0.019, rib: 0, ph: i * 2.3 + 1 }); return l; })();
function nerTendGeo(L, b) {
  const n = NT_LIST.length * NTN * 4, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), ix = []; let v = 0;
  NT_LIST.forEach((t, i) => { const c0 = t.rib ? lin(i % 2 ? L.ribbon : L.bell) : lin(L.tent), c1 = t.rib ? lin(i % 2 ? L.bell2 : L.frill) : lin(L.rim), v0 = v;
    for (let j = 0; j < NTN; j++) { const q = j / (NTN - 1), e = t.rib ? q * q : q, k = 0.72 + 0.28 * q, band = !t.rib && j % 3 === 2 ? 0.45 : 0;
      for (let c = 0; c < 4; c++) { const o = v++ * 3, ed = t.rib && c < 2 ? 0.35 : band, m = Math.min(1, e + ed * (1 - e)); C[o] = (c0.r + (c1.r - c0.r) * m) * k; C[o + 1] = (c0.g + (c1.g - c0.g) * m) * k; C[o + 2] = (c0.b + (c1.b - c0.b) * m) * k; }
      if (j) for (const [p, r] of [[0, 2], [2, 1], [1, 3], [3, 0]]) { const u = v0 + (j - 1) * 4, w = v0 + j * 4; ix.push(u + p, w + p, u + r, u + r, w + p, w + r); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(ix);
  nerLay(g, 0, { back: 0, side: 0, twist: 0, flare: 0, amp: 1, lash: 0 }); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 1.6); return g;
}
function nerLay(g, t, m) {       // m: back, side: how far they are blown behind her and to a side; twist: wound round her; flare: thrown out from her; amp: how much they wave; lash: those before her flung forward
  const P = g.attributes.position.array, N = g.attributes.normal.array; let o = 0;
  for (const q of NT_LIST) {
    const ca = Math.cos(q.a), sa = Math.sin(q.a), L = q.len / (NTN - 1), fw = Math.max(0, sa) * m.lash; let x = ca * q.r, y = 0, z = sa * q.r;
    for (let j = 0; j < NTN; j++) {
      const s = j / (NTN - 1), wv = Math.sin(t * 2.4 - s * 4.6 + q.ph) * (0.16 + 0.34 * s) * m.amp, wv2 = Math.cos(t * 1.9 - s * 3.7 + q.ph * 1.7) * (0.1 + 0.3 * s) * m.amp;
      const out = (0.62 + m.flare) * (1 - s * 0.75) + wv * 0.6 - 0.12 * s, sd = wv2 + m.twist * s, dx = ca * out - sa * sd + m.side * (0.25 + s), dz = sa * out + ca * sd - m.back * (0.25 + s) + fw * (0.4 + s * 1.5), dy = -1 + fw * (0.2 + s * 0.9);
      const l = 1 / Math.hypot(dx, dy, dz), ux = dx * l, uy = dy * l, uz = dz * l;       // which way this length of it goes
      let tx = -sa * 1, tz = ca * 1; const d = tx * ux + tz * uz; tx -= d * ux; let ty = -d * uy; tz -= d * uz; const tl = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= tl; ty *= tl; tz *= tl;       // across it
      const nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx, tap = q.rib ? (0.75 + 0.5 * s) * (j === NTN - 1 ? 0.15 : 1) * (1 + 0.22 * Math.sin(j * 2.6 + q.ph)) : (1 - 0.72 * s), w = q.w * tap, h = q.th * (1 - 0.6 * s);       // (the edge of a ribbon is frilled; a tendril tapers)
      for (let c = 0; c < 4; c++) { const k = c === 0 ? 1 : c === 1 ? -1 : 0, e = c === 2 ? 1 : c === 3 ? -1 : 0, i = o++ * 3; P[i] = x + tx * w * k + nx * h * e; P[i + 1] = y + ty * w * k + ny * h * e; P[i + 2] = z + tz * w * k + nz * h * e; N[i] = tx * k * 0.6 + nx * e; N[i + 1] = ty * k * 0.6 + ny * e + 0.25; N[i + 2] = tz * k * 0.6 + nz * e; }
      x += ux * L; y += uy * L; z += uz * L;
    }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
}
/* What of her moves by itself: the two bells beat, slowly at rest and quicker as she goes, and she rises a little on each beat; the
   ribbons follow (a view has a mesh of them of its own from the first time it is drawn). */
function nerStep(v, B, s, t, dt, A, C, cu) {
  const q = v.nr || (v.nr = { g: B.tend.geometry.clone(), ph: v.seed, back: 0, side: 0, tw: 0, fl: 0, lash: 0, am: 1 }); if (B.tend.geometry !== q.g) B.tend.geometry = q.g;
  const act = A >= 0 ? Math.sin(Math.min(1, A) * Math.PI) : 0, cast = C ? Math.sin(Math.min(1, cu * 1.15) * Math.PI) : 0, w = v.cq || {}, k = Math.min(1, dt * 6), dead = s.dead > 0;
  q.ph += dt * (2.2 + v.runK * 2.6 + cast * 3); const beat = dead ? 0 : Math.pow(0.5 + 0.5 * Math.sin(q.ph), 3), e = 0.1 + 0.05 * v.runK;
  B.bell.scale.set(1 - e * beat, 1 + e * 0.9 * beat, 1 - e * beat); B.bell.rotation.x = -0.2 - 0.14 * v.runK - 0.12 * cast; B.bell.rotation.z = Math.sin(t * 1.1 + v.seed) * 0.03; { const f = 1 - 0.1 * beat + 0.16 * cast + 0.1 * act; B.skirt.scale.set(f, 1.06 - 0.06 * beat, f); }
  const cl = (x, m) => clamp(x || 0, -m, m);
  q.back += (cl(w.vf * 0.24, 1.5) - q.back) * k; q.side += (cl(-(w.vl || 0) * 0.2, 1) - q.side) * k; q.tw += (cl(-(w.w || 0) * 0.16, 1.3) + (C && v.clipI === 2 ? 1.4 * cast : 0) - q.tw) * k; q.fl += (0.12 - 0.3 * beat * v.runK + 0.9 * cast + 0.25 * act + (s.air > 0 ? 0.9 : 0) - q.fl) * Math.min(1, dt * 9);
  q.lash += ((A >= 0 ? (A < 0.42 ? -0.35 : 1.5) * act : 0) + (C && v.clipI < 2 ? 0.9 * cast : 0) - q.lash) * Math.min(1, dt * 16); q.am += ((dead ? 0.15 : 1 + 0.3 * v.runK) - q.am) * k;
  nerLay(q.g, t + v.seed, { back: q.back, side: q.side, twist: q.tw, flare: q.fl, amp: q.am, lash: q.lash });
}
/* where the long gun's muzzle is in the world right now (a hero whose weapon lies along its hand's z) */
const _mz = new THREE.Vector3();
function muzzleOf(v) { return v.b.wpnR.localToWorld(_mz.set(0, 0.04, v.style === 'cannon' ? 1.0 : v.style === 'falcon' ? 0.95 : 1.16)); }       // (Vance's cannon is the shorter: between its two mouths)
/* ---------- skins: extra pieces bolted onto the rig ---------- */
const SKIN_PARTS = {
  pauldrons(R, L) { const T = R.P('spine'), sx = 0.235 * R.b + 0.1, c = L.trim, c2 = shade(c, 0.4);
    for (const k of [-1, 1]) T.sph(0.19, shade(c, -0.25), { x: k * sx, y: 0.54, sy: 0.72, c2: c, sh: 0.8 }).cone(0.065, 0.3, c2, { x: k * (sx + 0.07), y: 0.71, rz: -k * 0.5 }, 5).cone(0.05, 0.22, c2, { x: k * (sx + 0.17), y: 0.6, rz: -k * 1.1 }, 5); },
  plume(R, L) { const c = L.acc || L.trim; for (const [y, z, k, rx] of [[0.84, -0.02, 1, -0.45], [0.76, -0.2, 0.8, -0.95], [0.62, -0.33, 0.62, -1.4]]) glowPart(R, 'head', new THREE.ConeGeometry(0.085 * k, 0.4 * k, 5), c, 0, y, z, k === 1 ? 0.9 : 0).rotation.x = rx; },
  shards(R, L) { const c = L.glow || L.trim; R.nb('skorb', 0, 1.12, 0, R.B.body);
    for (let i = 0; i < 4; i++) glowPart(R, 'skorb', new THREE.OctahedronGeometry(0.075, 0), c, Math.cos(i * HP2) * 0.64, i % 2 ? 0.14 : -0.1, Math.sin(i * HP2) * 0.64, i % 2 ? 0 : 0.55).scale.y = 1.9; },
  visor(R, L) { glowPart(R, 'head', new THREE.BoxGeometry(0.36, 0.055, 0.05), L.trim, 0, 0.315, 0.25, 0.6); },
  spines(R, L) { const T = R.P('spine'), c = L.trim; for (let i = 0; i < 3; i++) T.cone(0.055 - i * 0.008, 0.3 - i * 0.05, c, { y: 0.56 - i * 0.17, z: -0.16 * R.b - 0.08, rx: -1.25 - i * 0.2, c2: shade(c, 0.4) }, 4); },
  banner(R, L) { const T = R.P('spine'), c = L.cape || L.body, z = -0.14 * R.b - 0.07;
    T.cyl(0.018, 0.018, 1.1, '#3a2a1c', { y: 0.82, z }, 5).sph(0.04, L.trim, { y: 1.39, z }, 6, 5).box(0.32, 0.5, 0.02, c, { x: 0.17, y: 1.1, z, c2: shade(c, 0.3), sh: 0.7 }).box(0.32, 0.05, 0.026, L.trim, { x: 0.17, y: 1.33, z }).oct(0.07, L.trim, { x: 0.17, y: 1.08, z: z + 0.012, sz: 0.25 }); },
  gem(R, L) { glowPart(R, 'spine', new THREE.OctahedronGeometry(0.068, 0), L.glow || L.trim, 0, 0.33, 0.165 * R.b + 0.035, 0.5); },
  bloomtail(R, L) {       // the Nightbloom: her hair let down from its knot in one long tail that pales toward its end, a comb with a green stone in the knot, two blossoms by her ear
    const H = R.P('head'), hc = L.hair, a = L.acc || L.glow, pet = L.sash || L.glow;
    R.nb('pony', 0, 0.6, -0.27, R.B.head); strip(R, 'pony', 0.17, 1.0, 0.075, hc, { c2: shade(hc, 0.3), sh: 0.8 }); strip(R, 'pony', 0.11, 0.42, 0.06, shade(L.glow, -0.25), { y0: 0.72, c2: L.glow, sh: 0.9 });
    H.box(0.26, 0.045, 0.035, L.trim, { y: 0.66, z: -0.14, rx: 0.5 }); for (const k of [-1, 1]) H.cyl(0.009, 0.009, 0.17, L.trim, { x: k * 0.15, y: 0.7, z: -0.16, rz: -k * 1.0 }, 5); glowPart(R, 'head', new THREE.OctahedronGeometry(0.05, 0), a, 0, 0.7, -0.1, 0.45);
    for (const [x, y, z, s] of [[-0.265, 0.42, 0.1, 1], [-0.275, 0.31, 0.01, 0.72]]) { for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; H.sph(0.034 * s, pet, { x, y: y + Math.cos(q) * 0.04 * s, z: z + Math.sin(q) * 0.04 * s, sx: 0.4, c2: '#ffe3f4' }, 6, 5); } H.sph(0.018 * s, '#ffe9a8', { x: x - 0.012, y, z }, 6, 5); }
  },
  bloomrobe(R, L) {       // and her dress: sleeves that hang wide from her forearms with a pale hem, a clasp of green stone at her collar, a cord of beads at her sash, a blossom on her pauldron
    const a = L.acc || L.glow, b = R.b, pet = L.sash || L.glow, Hp = R.P('hips');
    for (const s of ['L', 'R']) R.P('fore' + s).box(0.03, 0.34, 0.2, pet, { y: -0.13, z: -0.12, rx: 0.3, c2: shade(pet, 0.25) }).box(0.036, 0.04, 0.21, L.trim, { y: -0.3, z: -0.172, rx: 0.3 });
    glowPart(R, 'spine', new THREE.OctahedronGeometry(0.045, 0), a, 0, 0.47, 0.15 * b + 0.03, 0.4);
    Hp.cyl(0.01, 0.01, 0.3, a, { x: 0.15 * b, y: -0.13, z: 0.1 * b, rz: -0.08 }, 5).sph(0.034, a, { x: 0.146 * b, y: -0.02, z: 0.1 * b }, 6, 5).sph(0.028, a, { x: 0.16 * b, y: -0.2, z: 0.1 * b }, 6, 5).cone(0.035, 0.14, pet, { x: 0.163 * b, y: -0.34, z: 0.1 * b, rx: Math.PI }, 6);
    { const T = R.P('spine'), x = 0.3 * b, y = 0.58; for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; T.sph(0.036, pet, { x: x + Math.cos(q) * 0.045, y, z: Math.sin(q) * 0.045, sy: 0.4, c2: '#ffe3f4' }, 6, 5); } T.sph(0.02, '#ffe9a8', { x, y: y + 0.012 }, 6, 5); }
  },
  scarf(R, L) { const c = L.acc || L.trim; R.P('spine').tor(0.13, 0.05, c, { y: 0.53, rx: HP2 }, 5, 10); R.nb('scarf', 0.07, 0.52, -0.125 * R.b - 0.03, R.B.spine);
    strip(R, 'scarf', 0.15, 0.5, 0.03, c, { c2: shade(c, 0.3), sh: 0.75 }); strip(R, 'scarf', 0.13, 0.34, 0.028, shade(c, -0.15), { x: 0.02, rz: 0.08, y0: 0.47 }); },
  halo(R, L) { const c = L.glow || L.trim; glowPart(R, 'head', new THREE.TorusGeometry(0.37, 0.02, 5, 28), c, 0, 0.34, -0.22, 1.3);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; glowPart(R, 'head', new THREE.ConeGeometry(0.025, 0.12, 4), c, Math.cos(a) * 0.47, 0.34 + Math.sin(a) * 0.47, -0.22, 0).rotation.z = a - HP2; } },
  crown(R, L) { const H = R.P('head'), c = L.trim; H.tor(0.2, 0.024, c, { y: 0.5, rx: HP2 - 0.2 }, 5, 14); for (let i = 0; i < 5; i++) { const a = HP2 + (i - 2) * 0.5, d = Math.abs(i - 2) * 0.025; H.cone(0.034, 0.14 - d, c, { x: Math.cos(a) * 0.2, y: 0.585 - d, z: Math.sin(a) * 0.2 + 0.03 }, 4); } },
  horns(R, L) { const H = R.P('head'), c = L.trim; for (const k of [-1, 1]) H.cone(0.07, 0.26, shade(c, -0.3), { x: k * 0.25, y: 0.54, rz: -k * 0.75, c2: c }, 5).cone(0.045, 0.2, c, { x: k * 0.37, y: 0.68, rz: -k * 0.15 }, 5); },
  antlers(R, L) { const H = R.P('head'), c = '#8a6a48'; for (const k of [-1, 1]) { H.cyl(0.02, 0.03, 0.34, c, { x: k * 0.2, y: 0.68, rz: -k * 0.42 }, 5).cyl(0.014, 0.02, 0.2, c, { x: k * 0.33, y: 0.76, rz: -k * 1.15 }, 5).cyl(0.014, 0.018, 0.18, c, { x: k * 0.24, y: 0.89, rz: k * 0.25 }, 5); for (const [x, y] of [[0.42, 0.8], [0.22, 0.99], [0.29, 0.86]]) H.sph(0.035, L.trim, { x: k * x, y }, 5, 4); } },
  /* the Eclipse set: a black sun at the back, four blades that hang in the air behind the shoulders, and the trimmings */
  corona(R, L) {
    const c = L.trim; R.nb('corona', 0, 0.62, -0.34, R.B.spine); R.nb('rays', 0, 0, 0, R.B.corona);
    R.P('corona').cyl(0.4, 0.4, 0.03, '#050308', { rx: HP2 }, 24);       // the dark disc
    glowPart(R, 'corona', new THREE.TorusGeometry(0.42, 0.028, 5, 36), c, 0, 0, 0, 0);
    R.B.rays.add(new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), fxMat(c, 0.85, { map: GX.tex.corona })));       // its glow and flares: a ring, so the disc itself stays black from either side
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, len = i % 3 === 0 ? 0.36 : i % 3 === 1 ? 0.16 : 0.24, m = glowPart(R, 'rays', new THREE.ConeGeometry(0.03, len, 4), i % 3 ? L.acc || c : c, Math.cos(a) * (0.47 + len / 2), Math.sin(a) * (0.47 + len / 2), 0, 0); m.rotation.z = a - HP2; m.scale.z = 0.3; }
  },
  wingblades(R, L) {
    const c = L.trim; R.nb('wings', 0, 1.36, -0.36, R.B.body);
    for (let i = 0; i < 4; i++) {
      const k = i < 2 ? -1 : 1, hi = i % 2, n = 'wb' + i; R.nb(n, k * (0.3 + hi * 0.12), hi ? 0.2 : -0.08, 0, R.B.wings); R.B[n].userData.k = k; R.B[n].userData.hi = hi;
      const len = hi ? 1.0 : 0.78;       // a long leaf of a blade: broad at the shoulder, drawn to a point, one edge alight
      R.P(n).cone(0.13, len, '#0d0916', { y: len / 2 + 0.06, sz: 0.16, c2: shade(L.body, 0.3), sh: 0.75 }, 4).cone(0.13, 0.16, '#0d0916', { y: -0.02, rx: Math.PI, sz: 0.16 }, 4).oct(0.05, L.belt || c, { y: 0.06, sz: 0.7 });
      const ed = glowPart(R, n, new THREE.ConeGeometry(0.02, len * 0.92, 3), c, -k * 0.055, len / 2 + 0.05, 0, 0); ed.rotation.z = -k * 0.068; glowPart(R, n, new THREE.OctahedronGeometry(0.04, 0), L.acc || c, 0, 0.06, 0.03, hi ? 0.45 : 0);
    }
  },
  eclipsed(R, L) {
    const T = R.P('spine'), H = R.P('head'), c = L.trim, sx = 0.235 * R.b + 0.08;
    glowPart(R, 'head', new THREE.BoxGeometry(0.27, 0.03, 0.04), L.acc || c, 0, 0.335, 0.283, 0.7);       // a burning slit across the two eyes
    for (const k of [-1, 1]) { T.cone(0.08, 0.34, '#0d0916', { x: k * sx, y: 0.6, rz: -k * 0.55, c2: c, sh: 0.6 }, 5).cone(0.055, 0.24, '#0d0916', { x: k * (sx + 0.1), y: 0.5, rz: -k * 1.15, c2: c, sh: 0.6 }, 5); H.cone(0.05, 0.3, c, { x: k * 0.17, y: 0.66, z: -0.06, rz: -k * 0.4, rx: -0.25, c2: '#fff3d0' }, 4); }
    T.tor(0.11, 0.022, c, { y: 0.33, z: 0.158, sz: 0.3 }, 5, 16); glowPart(R, 'spine', new THREE.SphereGeometry(0.05, 8, 6), L.acc || c, 0, 0.33, 0.172, 0.6);       // a ringed sun on the chest
    for (const s of ['L', 'R']) R.P('fore' + s).cyl(0.075, 0.07, 0.11, c, { y: -0.17, c2: shade(c, 0.4) }, 8);
    strip(R, 'cape', 0.1, 0.9, 0.02, '#0a0712', { x: -0.22, rz: 0.2, c2: c, sh: 0.6 }); strip(R, 'cape', 0.1, 0.8, 0.02, '#0a0712', { x: 0.22, rz: -0.22, c2: c, sh: 0.6 }); strip(R, 'cape', 0.09, 1.0, 0.02, '#0a0712', { c2: L.acc || c, sh: 0.55 });
  },
  starhalo(R, L) {       // a tilted ring of light behind the head and shoulders, five stars riding round it
    const c = L.trim, a2 = L.acc || c; R.nb('corona', 0, 0.74, -0.3, R.B.spine); R.nb('rays', 0, 0, 0, R.B.corona); R.B.corona.rotation.x = -0.3;
    glowPart(R, 'corona', new THREE.TorusGeometry(0.5, 0.012, 4, 44), c, 0, 0, 0, 0); glowPart(R, 'corona', new THREE.TorusGeometry(0.4, 0.006, 4, 36), a2, 0, 0, 0, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, m = glowPart(R, 'rays', new THREE.OctahedronGeometry(0.07, 0), i % 2 ? a2 : '#ffffff', Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0, i % 2 ? 0.3 : 0.5); m.scale.set(0.45, 1.5, 0.3); m.rotation.z = a - HP2; }
  },
  cometcape(R, L) {       // two long streamers from the shoulders, dark at the root and bright at the tip
    const c = L.trim, v = L.cape; R.nb('wtail', 0, 0.5, -0.17, R.B.spine);
    for (const k of [-1, 1]) { strip(R, 'wtail', 0.15, 1.15, 0.02, c, { x: k * 0.17, rz: k * 0.16, c2: shade(v, -0.25), sh: 1 }); const [Q, y] = onStrip(R, 'wtail', 1.24); Q.cone(0.075, 0.2, c, { x: k * 0.265, y, rx: Math.PI, sz: 0.2 }, 4);
      const seg = R.ch.wtail, sn = Math.sin(k * 0.16); for (let i = 0; i < CLOTH_N; i++) { const e = glowPart(R, i ? 'wtail' + i : 'wtail', new THREE.BoxGeometry(0.014, seg, 0.014), c, k * 0.255 + sn * ((i + 0.5) * seg - 0.575), -seg / 2, -0.012, 0); e.rotation.z = k * 0.16; } }
  },
  constellation(R, L) {       // stars pinned across chest and shoulders, joined by lines of light
    const c = L.trim, a2 = L.acc || c, b = R.b, pts = [[-0.17, 0.44], [-0.05, 0.3], [0.1, 0.38], [0.16, 0.2], [0.0, 0.12]];
    pts.forEach((q, i) => glowPart(R, 'spine', new THREE.OctahedronGeometry(i === 2 ? 0.034 : 0.024, 0), i === 2 ? '#ffffff' : c, q[0], q[1], 0.168 * b, i === 2 ? 0.4 : 0));
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i], p1 = pts[i + 1], dx = p1[0] - p0[0], dy = p1[1] - p0[1], m = glowPart(R, 'spine', new THREE.BoxGeometry(0.008, Math.hypot(dx, dy), 0.004), c, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0.164 * b, 0); m.rotation.z = Math.atan2(-dx, dy); }
    glowPart(R, 'spine', new THREE.OctahedronGeometry(0.06, 0), a2, -0.31 * b, 0.62, 0, 0.45);
    for (const s of ['L', 'R']) { R.P('fore' + s).cyl(0.078 * b, 0.072 * b, 0.12, shade(L.body, 0.2), { y: -0.14, c2: c, sh: 0.4 }, 8); R.P('shin' + s).cyl(0.105 * b, 0.1 * b, 0.03, c, { y: -0.03 }, 8); }
  },
  ruff(R, L) { R.P('spine').tor(0.2, 0.075, '#f4f7fa', { y: 0.5, rx: HP2, c2: '#ffffff' }, 6, 12); for (const k of ['L', 'R']) R.P('fore' + k).tor(0.075 * R.b, 0.035, '#f4f7fa', { y: -0.2, rx: HP2 }, 5, 8); },
};
/* a skin's light about a painted weapon (its runes and its edge are lit in the paint already) */
function figGlow(R, key, c) {
  const at = { kaela: [['R', 0.5, 0.8], ['R', 1.05, 0.8]], vex: [['L', 0.34, 0.6], ['R', 0.34, 0.6]], tavi: [['L', 0.06, 0.8], ['R', 0.06, 0.8]], rook: [['R', 0.84, 1.1]], bram: [['R', 0.62, 0.7]], thorn: [['R', 0.85, 0.8]], hesta: [['L', -0.18, 0.8, 0.05]], orin: [['R', 0.46, 0.95], ['R', 0.8, 0.5]], sorrel: [['R', 0.04, 0.6, 1.14]], sable: [['R', 0.04, 0.5, 0.94]], mira: [['L', 0.6, 0.45, -0.15], ['L', -0.6, 0.45, -0.15]], odile: [['R', 0.6, 0.6], ['R', 1.1, 0.5]], senka: [['R', 0.6, 0.5]], zephyrus: [['R', 0.8, 0.7], ['R', -0.8, 0.7]], lyra: [['R', 1.2, 0.8]], sera: [['R', 0.515, 0.8]] }[key];
  for (const [s, y, k, z] of at || []) { const h = halo(c, k, 0.62); h.position.set(0, y, z || 0); R.B['wpn' + s].add(h); }
}
function wglow(R, key, c) {      // a glowing edge on the hero's weapon
  const slab = (bn, y, len, w) => glowPart(R, bn, new THREE.BoxGeometry(w || 0.03, len, 0.036), c, 0, y, 0, 0);
  const aura = (bn, y, k, z) => { const h = halo(c, k, 0.7); h.position.set(0, y, z || 0); R.B[bn].add(h); };
  if (key === 'kaela') { slab('wpnR', 0.78, 1.04, 0.036); aura('wpnR', 0.55, 0.9); aura('wpnR', 1.1, 0.9); }
  else if (key === 'vex' && R.look.crescent) for (const k of ['L', 'R']) { const m = glowPart(R, 'wpn' + k, new THREE.TorusGeometry(0.25, 0.022, 4, 14, Math.PI * 0.95), c, 0.2, 0.32, 0, 0); m.rotation.z = 1.25; m.scale.z = 0.5; aura('wpn' + k, 0.4, 0.55); }
  else if (key === 'vex') for (const k of ['L', 'R']) { slab('wpn' + k, 0.28, 0.34, 0.026); aura('wpn' + k, 0.32, 0.6); }
  else if (key === 'tavi') for (const k of ['L', 'R']) { glowPart(R, 'wpn' + k, new THREE.TorusGeometry(0.24, 0.014, 4, 22), c, 0, 0.06, 0, 0); aura('wpn' + k, 0.06, 0.75); }
  else if (key === 'rook') { glowPart(R, 'wpnR', new THREE.BoxGeometry(0.44, 0.07, 0.3), c, 0, 0.84, 0, 1.2); glowPart(R, 'wpnR', new THREE.BoxGeometry(0.1, 0.3, 0.3), c, 0, 0.84, 0, 0); }
  else if (key === 'bram') glowPart(R, 'wpnR', new THREE.TorusGeometry(0.135, 0.022, 5, 14), c, 0, 0.58, 0, 1.0).rotation.x = HP2;
  else if (key === 'thorn') glowPart(R, 'wpnR', new THREE.TorusGeometry(0.16, 0.047, 5, 12, 4.3), c, 0, 0.74, 0, 0.9).rotation.z = -0.6;
  else if (key === 'hesta') { glowPart(R, 'wpnL', new THREE.TorusGeometry(0.445, 0.018, 5, 28), c, 0, -0.11, 0.05, 0).rotation.x = HP2; aura('wpnL', -0.16, 0.9, 0.05); }       // the rim of the gong alight
  else if (key === 'orin') { aura('wpnR', 0.46, 1.0); aura('wpnR', 0.86, 0.5); }       // his leaf already carries a vein of light: a skin makes the whole blade glow
  else if (key === 'sorrel') { glowPart(R, 'wpnR', new THREE.BoxGeometry(0.012, 0.012, 0.86), c, 0, 0.072, 0.68, 0); const h = halo(c, 0.7, 0.7); h.position.set(0, 0.04, 1.14); R.B.wpnR.add(h); }       // a line of light along the barrel, a glow at its mouth
  else if (key === 'mira') { const hf = 0.6; glowPart(R, 'wpnL', new THREE.BoxGeometry(0.016, hf * 2.04, 0.016), c, 0, 0, -0.21, 0); for (const k of [-1, 1]) aura('wpnL', k * hf * 1.02, 0.45, -0.21); }
}
/* What each thing about a hero is made of, by its colour in their look: skin, hair, metal; what is not here is told from the colour. */
const WEAR_AS = { skin: 'skin', hair: 'hair', beard: 'hair', fur: 'fur', metal: 'steel', blade: 'steel', body: 'cloth', cape: 'cloth', pants: 'cloth', sash: 'silk', boot: 'leather', wood: 'wood' };
const HERO_WEAR = { bram: { body: 'steel' }, vex: { skin: 'leather' }, senka: { skin: 'fur' }, zephyrus: { skin: 'fur', body: 'steel', hair: 'fur' }, golgoth: { skin: 'wood', body: 'wood' }, nerith: { skin: 'shell', body: 'silk', hair: 'shell' }, lyra: { body: 'silk' } };
function heroWear(key, L) { const W = {}, A = Object.assign({}, WEAR_AS, HERO_WEAR[key]); for (const k in A) if (typeof L[k] === 'string' && L[k][0] === '#') W[L[k]] = A[k]; return W; }
function buildHeroTemplate(key, skin) {
  const L = heroLook(key, skin), sk = SKINS[key][skin | 0] || {}, bulk = { bram: 1.28, thorn: 1.26, kaela: 0.95, rook: 1.34, vex: 0.9, kiri: 0.86, tavi: 1.02, lyra: 0.9, zephyr: 0.92, orin: 1.0, mira: 0.92, sera: 0.9, miel: 0.92, hesta: 1.2, sorrel: 0.93, halvar: 1.02, odile: 0.88, senka: 0.98, zephyrus: 1.14, caelen: 0.94, sari: 0.93, hana: 0.94, vance: 1.04, golgoth: 1.3, zarek: 0.96, nerith: 0.9, sable: 0.92, ravel: 0.95 }[key] || 1;
  const R = mkRig(bulk); R.look = L; R.key = key; PB.wear = heroWear(key, L); R.fig = FIGURE[key] || null; const info = HERO_BUILD[key](R, L); faceMouth(R, key, L);
  for (const n of sk.parts || []) SKIN_PARTS[n](R, L);
  if (L.wglow) wglow(R, key, L.wglow);
  if (info.wl != null) R.B.wpnL.rotation.x = info.wl; if (info.wr != null) R.B.wpnR.rotation.x = info.wr;
  finishRig(R); PB.wear = null;
  R.root.userData.info = { style: sk.style || info.style, hover: sk.hover || info.hover || 0, stride: sk.stride != null ? sk.stride : info.stride == null ? 1 : info.stride, size: info.size || 1, ptop: info.ptop || 2.3 };       // (size: how much bigger than the rest he is drawn: Golgoth)
  return R.root;
}
function bonesOf(o) { const b = {}; o.traverse(x => { if (x.name) b[x.name] = x; }); return b; }
/* A hero whose body has come in as a file (05ab_fig.js): the bones where that body has them, its skin on them, and on them what HERO_KIT
   builds: arms, and what floats or burns about the hero. */
const HERO_KIT = {}, FIG_KEYS = new Set([...THINGS.map(n => 'u_' + n), 'caelen', 'hana', 'sari', 'kaela', 'bram', 'thorn', 'rook', 'vex', 'tavi', 'lyra', 'zephyr', 'orin', 'mira', 'sera', 'miel', 'hesta', 'sorrel', 'halvar', 'odile', 'senka', 'zephyrus', 'vance', 'zarek', 'nerith', 'sable', 'ravel', 'kiri', 'kiri1', 'golgoth', 'u_pup']);
/* What has always been built here and still is: pets, bees, orbs, flames, bells. They are taken off the hero as it used to be made (HERO_BUILD, on
   bones that are thrown away after) and put on the bones of its painted body. keep: a bone, with all that hangs from it, or [bone, how large,
   where from its parent: x, y, z, how many times larger or smaller the places of what hangs from it]; stub: bones the animation looks for, with nothing on them.
   What the hero carries comes with its body (its file has a bone wpnR or wpnL); if it does not, the old one does. */
function kitOld(R, L, keep, stub) {
  const R0 = mkRig(1); R0.look = L; R0.key = R.key; const info = Object.assign({}, HERO_BUILD[R.key](R0, L)), own = R.H.bones;
  const adopt = b => { const n = b.name; R.B[n] = b; if (R0.pb[n]) R.pb[n] = R0.pb[n]; for (const c of b.children) if (c.name && R0.B[c.name] === c) adopt(c); };
  const goods = (n, all) => { const from = R0.B[n], to = R.B[n]; if (R0.pb[n] && all) { if (R.pb[n]) R.pb[n].join(R0.pb[n]); else R.pb[n] = R0.pb[n]; } for (const c of from.children.slice()) if (!(c.name && R0.B[c.name] === c)) to.add(c); };
  for (const n of ['wpnL', 'wpnR']) { R.B[n].rotation.copy(R0.B[n].rotation); if (!own.includes(n)) goods(n, true); }
  for (const k of keep || []) { const [n, sc, x, y, z] = Array.isArray(k) ? k : [k], b = R0.B[n]; if (!b) continue; if (R.B[n] && !stub?.includes(n) && /^(hand|head|spine|hips|fore|arm)/.test(n)) { goods(n, true); continue; }
    const pn = b.parent.name, pm = /^(.+)_k\d$/.exec(pn); if (pm && !R.B[pn] && R.B[pm[1]]) R.nb(pn, 0, 0, 0, R.B[pm[1]]);       // (what one of two forms alone has)
    const p = R.B[pn] || R.root; if (x != null) b.position.set(x, y, z); if (sc) b.scale.multiplyScalar(sc); p.add(b); adopt(b); }
  for (const k of stub || []) { const [n, x, y, z] = Array.isArray(k) ? k : [k], b = R0.B[n]; if (R.B[n] || !b) continue; const p = b.position; R.nb(n, x == null ? p.x : x, y == null ? p.y : y, z == null ? p.z : z, R.B[b.parent.name] || R.B.body).rotation.copy(b.rotation); }
  R.old = R0; delete info.ptop; return info;
}
/* where the head of a painted figure is, from its bone: the top of the skull, its middle, how large it is beside the heads there used to be */
function skullOf(R) { const r = R.H.rig, top = r.top - r.hip - 0.05 - r.head[0]; return { top, mid: top - 0.108, z: 0.012, k: 0.46 }; }
/* the shards that go round a weaver of glass (gsh), as many as n: each cut its own way, in the colours of stained glass */
Object.assign(HERO_KIT, {
  caelen(R, L) {       // his lance, slender, banded in gold, a long point of crystal at its head and a bead of it at its foot; and stained glass turning in the air about him
    const gold = L.trim, gold2 = shade(gold, 0.35), cry = L.crystal || '#cfeeff', dark = '#141722', GLS = GLASS_C, W = R.P('wpnR'), put = (bn, g, hex, x, y, z, s) => { const m = new THREE.Mesh(g, crystalMat(hex)); m.position.set(x, y, z); if (s) m.scale.set(...s); R.B[bn].add(m); return m; };
    if (!R.H.bones.includes('wpnR')) { W.cyl(0.0125, 0.015, 1.62, dark, { y: 0.28, c2: shade(dark, 0.4), m: 'wood' }, 12); for (const y of [0.16, -0.16, -0.44, 0.72]) W.tor(0.0165, 0.006, gold, { y, rx: HP2 }, 6, 14); W.cyl(0.036, 0.016, 0.11, gold, { y: 1.09, c2: gold2 }, 14).tor(0.036, 0.009, gold2, { y: 1.145, rx: HP2 }, 6, 16);
    for (let i = 0; i < 4; i++) { const a = i * HP2; W.root([[Math.cos(a) * 0.03, 1.12, Math.sin(a) * 0.03], [Math.cos(a) * 0.075, 1.2, Math.sin(a) * 0.075], [Math.cos(a) * 0.052, 1.33, Math.sin(a) * 0.052]], 0.012, 0.003, gold, { c2: gold2, m: 'gold' }, 7, 6); }
    put('wpnR', gemGeo(0.045, 4), cry, 0, 1.33, 0, [1, 4.6, 1]); put('wpnR', gemGeo(0.026, 2), cry, 0, -0.56, 0, [1, 1.8, 1]); } { const h = halo(cry, 0.42, 0.6); h.position.set(0, 1.36, 0); R.B.wpnR.add(h); }
    R.nb('gsh', 0.42, 1.18, 0.16, R.B.body); const n = 7; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 0.24 + 0.07 * (i % 3), m = put('gsh', gemGeo(0.05 + 0.022 * (i % 3), i + 1), GLS[i % GLS.length], Math.cos(a) * r, (i % 3 - 1) * 0.11, Math.sin(a) * r, [0.55, 1.7, 0.24]); m.rotation.set(0.5 * (i % 3 - 1), -a, 0.55); }
    { const h = halo(L.glow, 0.5, 0.5); h.position.set(0, 0, 0); R.B.handL.add(h); }
    return { style: 'weave' };
  },
  hana(R, L) {       // a great folding blade of crimson in her right hand, a second leaf folded against its foot; shears in her left (shA, shB); four paper cranes about her (crn0..3)
    const gold = L.trim, gold2 = shade(gold, 0.35), blk = L.robe || '#1d1519', lip = L.lip || '#b3262e', bl = L.blade || L.body, steel = L.steel || '#e9d9b0', c1 = L.crane || '#ff5a4a', c2 = L.crane2 || '#ffcf5a', W = R.P('wpnR');
    if (!R.H.bones.includes('wpnR')) { W.cyl(0.016, 0.018, 0.27, blk, { y: -0.03, m: 'leather' }, 12); for (let i = 0; i < 5; i++) W.tor(0.0185, 0.0045, gold, { y: -0.13 + i * 0.045, rx: HP2 + 0.35 }, 5, 14); W.tor(0.03, 0.008, gold, { y: -0.195 }, 7, 18).add(bladeGeo([[-0.11, 0.1, 0], [-0.03, 0.135, 0], [0.05, 0.13, 0], [0.13, 0.17, 0]], 0.036, 0.018, [0, 0, 1], 1, 12), gold, { c2: gold2, m: 'gold' });
    W.add(bladeGeo([[-0.03, 0.12, 0], [-0.052, 0.42, 0], [-0.03, 0.8, 0], [0.075, 1.24, 0]], 0.155, 0.013, [0, 0, 1], 1, 22), bl, { c2: shade(bl, 0.3), m: 'steel', sh: 0.8 }).add(bladeGeo([[-0.045, 0.13, 0], [-0.075, 0.45, 0], [-0.052, 0.82, 0], [0.055, 1.22, 0]], 0.03, 0.017, [0, 0, 1], 1, 20), gold, { c2: gold2, m: 'gold' })
      .add(bladeGeo([[0.03, 0.14, 0.014], [0.085, 0.3, 0.018], [0.1, 0.52, 0.014], [0.05, 0.72, 0.01]], 0.05, 0.008, [0, 0, 1], -1, 14), gold, { c2: gold2, m: 'gold' }).sph(0.022, lip, { y: 0.14, z: 0.02, m: 'gem' }); }
    const WL = R.P('wpnL'); WL.cyl(0.02, 0.02, 0.035, gold, { y: 0.13, rx: HP2, m: 'gold' }, 16).sph(0.012, c1, { y: 0.13, z: 0.02, m: 'gem' });
    for (const [n, k] of [['shA', 1], ['shB', -1]]) { R.nb(n, 0, 0.13, 0, R.B.wpnL).rotation.z = k * 0.24; R.P(n).arms = true;
      R.P(n).add(bladeGeo([[k * 0.012, -0.04, k * 0.006], [k * 0.034, 0.14, k * 0.006], [k * 0.026, 0.34, k * 0.006], [-k * 0.012, 0.58, k * 0.004]], 0.062, 0.006, [0, 0, 1], -k, 18), steel, { c2: '#ffffff', m: 'steel' }).add(bladeGeo([[k * 0.03, 0.0, k * 0.01], [k * 0.05, 0.15, k * 0.01], [k * 0.043, 0.36, k * 0.008]], 0.016, 0.006, [0, 0, 1], -k, 10), gold, { c2: gold2, m: 'gold' })
        .root([[0, 0, 0], [-k * 0.02, -0.07, 0], [-k * 0.034, -0.13, 0]], 0.012, 0.009, gold, { m: 'gold' }, 8, 6).tor(0.042, 0.0095, gold, { x: -k * 0.05, y: -0.17, sy: 1.25 }, 7, 22); }
    [[-0.52, 1.55, -0.3, 0.12, c1], [0.54, 1.74, -0.26, 0.1, c2], [-0.24, 2.06, -0.42, 0.085, c2], [0.36, 1.2, -0.48, 0.095, c1]].forEach(([x, y, z, s, c], i) => {
      const n = 'crn' + i, bn = R.nb(n, x, y, z, R.B.body); bn.userData.p0 = [x, y, z]; bn.userData.i = i; R.P(n).add(craneGeo(s, 0), c, { flat: true, c2: shade(c, 0.35), sh: 0.75, m: 'paper' });
      for (const [w, k] of [['L', 1], ['R', -1]]) { R.nb(n + w, k * 0.1 * s, 0.1 * s, 0, bn); R.P(n + w).add(craneGeo(s, k), shade(c, 0.12), { flat: true, c2: shade(c, 0.5), sh: 0.8, m: 'paper' }); } bn.add(halo(c, s * 4.5, 0.4)); });
    return { style: 'fold' };
  },
  sari(R, L) {       // the hourglass on her back (glass), and in her left hand a staff headed with cogs that turn (cog0..3)
    const brass = L.trim, br2 = shade(brass, 0.35), brD = shade(brass, -0.3), sandC = L.sand || '#ffd76a', star = L.star || '#b79cff', wood = '#5a4028', lea = L.leather || '#6b4a2c';
    const g = R.nb('glass', 0.02, 0.36, -0.29, R.B.spine); g.rotation.z = 0.3; g.rotation.x = 0.08; const P = R.P('glass'), clear = GX.mat.glassy || (GX.mat.glassy = new THREE.MeshStandardMaterial({ color: lin('#dff4f6'), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.28, envMapIntensity: 1.6, depthWrite: false }));
    for (const k of [-1, 1]) { P.cyl(0.128, 0.142, 0.03, brass, { y: k * 0.232, m: 'gold' }, 30).tor(0.138, 0.012, br2, { y: k * 0.215, rx: HP2 }, 8, 34).tor(0.13, 0.012, br2, { y: k * 0.25, rx: HP2 }, 8, 34).dome(0.07, brD, { y: k * 0.246, sy: 0.35 * k, m: 'gold' }, HP2, 20).sph(0.016, br2, { y: k * 0.282 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.sph(0.0085, br2, { x: Math.cos(a) * 0.144, y: k * 0.232, z: Math.sin(a) * 0.144 }); } }
    for (let i = 0; i < 4; i++) { const a = i * HP2 + 0.5, c = Math.cos(a) * 0.121, s = Math.sin(a) * 0.121; P.loft([[-0.22, 0.012, 0.012], [-0.17, 0.018, 0.018], [-0.13, 0.009, 0.009], [0, 0.0135, 0.0135], [0.13, 0.009, 0.009], [0.17, 0.018, 0.018], [0.22, 0.012, 0.012]], brass, { x: c, z: s, m: 'gold' }, 9, 2); }
    { const bulb = new THREE.LatheGeometry([[0.004, -0.205], [0.075, -0.2], [0.102, -0.15], [0.096, -0.09], [0.05, -0.035], [0.014, -0.006], [0.014, 0.006], [0.05, 0.035], [0.096, 0.09], [0.102, 0.15], [0.075, 0.2], [0.004, 0.205]].map(q => new THREE.Vector2(q[0], q[1])), 28), m = new THREE.Mesh(bulb, clear); m.renderOrder = 2; g.add(m); P.tor(0.02, 0.008, brass, { rx: HP2 }, 7, 18); }
    { const sand = new THREE.Mesh(new THREE.LatheGeometry([[0.002, -0.196], [0.07, -0.192], [0.095, -0.15], [0.09, -0.115], [0.045, -0.085], [0.002, -0.06]].map(q => new THREE.Vector2(q[0], q[1])), 22), glowMat(sandC)), up = new THREE.Mesh(new THREE.LatheGeometry([[0.002, 0.012], [0.04, 0.036], [0.07, 0.066], [0.066, 0.076], [0.002, 0.062]].map(q => new THREE.Vector2(q[0], q[1])), 20), glowMat(sandC)); g.add(sand); g.add(up); const h = halo(sandC, 0.62, 0.55); g.add(h); const st = halo(star, 0.22, 0.8); st.position.y = 0.13; g.add(st); }
    P.box(0.05, 0.4, 0.02, lea, { x: 0.06, z: 0.125, rz: -0.3, m: 'leather' });
    const W = R.P('wpnL');
    if (!R.H.bones.includes('wpnL')) { W.cyl(0.0145, 0.0175, 1.52, wood, { y: 0.2, c2: shade(wood, 0.25), m: 'wood' }, 12).loft([[-0.7, 0.001, 0.001], [-0.6, 0.017, 0.017], [-0.56, 0.026, 0.026], [-0.53, 0.018, 0.018]], brass, { c2: br2, m: 'gold' }, 12, 2); for (const y of [-0.5, -0.14, 0.13, 0.62]) W.cyl(0.0215, 0.0215, 0.036, brass, { y, m: 'gold' }, 16).tor(0.022, 0.005, br2, { y: y + 0.018, rx: HP2 }, 5, 16).tor(0.022, 0.005, br2, { y: y - 0.018, rx: HP2 }, 5, 16);
    for (let i = 0; i < 6; i++) W.tor(0.0185, 0.005, lea, { y: -0.09 + i * 0.034, rx: HP2 + 0.25, m: 'leather' }, 5, 12); W.loft([[0.9, 0.017, 0.017], [0.95, 0.034, 0.034], [0.985, 0.024, 0.024], [1.01, 0.03, 0.03]], brass, { c2: br2, m: 'gold' }, 14, 2);
    for (const k of [-1, 1]) W.root([[k * 0.015, 0.98, -0.02], [k * 0.13, 1.02, -0.022], [k * 0.175, 1.15, -0.022], [k * 0.12, 1.3, -0.022], [k * 0.03, 1.36, -0.022]], 0.012, 0.007, brD, { m: 'gold' }, 8, 14); }
    for (const [i, x, y, z, r, n] of [[0, 0, 1.17, 0, 0.13, 12], [1, 0.165, 1.02, 0.014, 0.075, 9], [2, -0.158, 1.03, -0.012, 0.064, 8], [3, 0.095, 1.335, 0.014, 0.05, 7]]) { R.nb('cog' + i, x, y, z, R.B.wpnL); R.P('cog' + i).add(cogGeo(r, n, 0.022, i === 0 ? 5 : 4), i === 2 ? br2 : brass, { c2: br2, m: 'gold' }).cyl(r * 0.2, r * 0.2, 0.04, brD, { rx: HP2, m: 'gold' }, 14); }
    glowPart(R, 'cog0', new THREE.SphereGeometry(0.034, 14, 10), sandC, 0, 0, 0.012, 0.5); { const h = halo(sandC, 0.9, 0.35); h.position.set(0, 1.17, 0); R.B.wpnL.add(h); }
    return { style: 'chrono' };
  },
});
for (const k of ['kaela', 'bram', 'thorn', 'rook', 'vex', 'tavi', 'orin', 'mira', 'hesta', 'sorrel', 'odile', 'zephyrus', 'ravel']) HERO_KIT[k] = (R, L) => kitOld(R, L);       // (all they have is on them, or in their hands)
Object.assign(HERO_KIT, {
  lyra(R, L) {       // her staff's snowflake, and the pup at her heel (a file of its own: u_pup)
    const i = kitOld(R, L, ['flake', 'pup']), P = thingOf('pup'); if (P) { for (const n of P.bones) { const b = R.B[n]; if (!b) return i; delete R.pb[n]; for (const c of b.children.slice()) if (c.isMesh) b.remove(c); } R.pup = P; } return i; },
  kiri: (R, L) => kitOld(R, L, ['korb', 'kcrys', 'kbf']),
  zephyr: (R, L) => kitOld(R, L, ['orb']),
  sera(R, L) { const i = kitOld(R, L), h = skullOf(R), hc = L.halo || '#ffd76a', q = glowPart(R, 'head', new THREE.TorusGeometry(0.115, 0.0085, 8, 40), hc, 0, h.top + 0.105, -0.015, 0.42); q.rotation.x = HP2 - 0.16; return i; },       // her ring of light
  miel: (R, L) => kitOld(R, L, ['skep', 'bees', 'bees2']),
  senka(R, L) {       // the needles he has gathered stand like a fan in the fur at the back of his head
    const i = kitOld(R, L), h = skullOf(R), c = L.ndl || L.glow; for (let j = 0; j < 5; j++) { const a = (j - 2) * 0.46, m = glowPart(R, 'head', new THREE.CylinderGeometry(0.0035, 0.0095, 0.27, 6), c, Math.sin(a) * 0.19, h.mid + 0.055 + Math.cos(a) * 0.19, -0.155, 0); m.rotation.z = -a; m.rotation.x = -0.25; m.name = 'nd' + j; R.B[m.name] = m; } return i; },
  halvar: (R, L) => kitOld(R, L, ['lant', 'sov', 'sovB', ['sovH', 0.5, 0, -0.29, 0], ['sovL', 0.8], ['sovR', 0.8], 'sovT'], ['hvTop', 'hvF', 'hvB']),
  vance: (R, L) => kitOld(R, L, ['fill'], ['boil', 'pipe0', 'pipe1', 'ctL', 'ctR']),
  sable(R, L) {       // her flock: hk0 (on the gauntlet), hk1, hk2, and the royal three (hk3..5), each with a wing on a bone of its own to either side
    const i = kitOld(R, L), Gs = {}; for (let n = 0; n < 6; n++) { const k = 'hk' + n, h = R.nb(k, 0, 1.8, 0, R.B.body); h.scale.setScalar(n > 2 ? 0.92 : 0.98); for (const [s, q] of [['L', 1], ['R', -1]]) R.nb(k + s, q * HAWK_ROOT[0], HAWK_ROOT[1], HAWK_ROOT[2], h); const q = Gs[k + '|'] = new PB(); q.L = Gs[k + 'L|'] = new PB(); q.R = Gs[k + 'R|'] = new PB(); hawkParts(R.P(k), R.P(k + 'L'), R.P(k + 'R'), q, hawkCol(L, n > 2)); for (const s of ['', 'L', 'R']) R.P(k + s).bare = true; }
    glowParts(R, Gs); return i; },
  zarek: (R, L) => kitOld(R, L, ['bkL', 'bkR', 'dartL', 'dartR', 'zring', 'spark', 'sparkL']),
  nerith(R, L) {       // the bell she wears, seen through, with its light in it; the frilled arms down her back; the ribbons she floats on; the little bell in her hand
    const h = skullOf(R), i = kitOld(R, L, [['bell', 0.66, 0, h.top - 0.015, -0.03], ['veil', 0.72, 0, h.top - 0.06, -0.17]]), t = R.old.B.hips.children.find(q => q.name === 'tend'); R.B.hips.add(t);
    R.P('handR').cyl(0.012, 0.012, 0.1, L.trim, { y: -0.05, m: 'gold' }, 10).dome(0.066, L.frill, { y: -0.17, sy: 1.15, c2: L.rim, sh: 0.9, m: 'gem' }, HP2, 20).tor(0.066, 0.0095, L.trim, { y: -0.17, rx: HP2, m: 'gold' }, 7, 26); glowPart(R, 'handR', new THREE.SphereGeometry(0.021, 12, 9), L.glow, 0, -0.182, 0, 0.36); return Object.assign(i, { ptop: 2.45 }); },
});
/* what a skin adds to a painted figure (SKIN_PARTS are for the figures there used to be) */
const FIG_PARTS = {
  _c: (R, bn, hex, r, seed, x, y, z, sx, sy, sz, rx, rz, h) => { const m = new THREE.Mesh(gemGeo(r, seed), crystalMat(hex)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, 0, rz || 0); R.B[bn].add(m); if (h) { const q = halo(hex, h, 0.55); q.position.set(x, y, z); R.B[bn].add(q); } return m; },
  pauldrons(R, L) { const c = L.glow || L.acc || L.trim; for (const [s, k] of [['L', 1], ['R', -1]]) for (const [i, x, y, z, l, a] of [[0, 0.035, 0.145, -0.01, 1.9, 0.18], [1, 0.095, 0.12, 0.03, 1.45, 0.62], [2, 0.09, 0.115, -0.05, 1.3, 0.72]]) FIG_PARTS._c(R, 'arm' + s, c, 0.034 + (i ? 0 : 0.008), i + 2, k * x, y, z, 0.8, l, 0.8, i === 2 ? -0.3 : i === 1 ? 0.22 : 0, -k * a, i ? 0 : 0.3); },
  plume(R, L) { const c = L.acc || L.trim, h = skullOf(R), P = new PB(); for (let i = 0; i < 6; i++) { const q = i / 5; P.root([[0, h.top + 0.05 - q * 0.05, 0.05 - q * 0.17], [0, h.top + 0.17 - q * 0.07, -0.02 - q * 0.22], [0, h.top + 0.24 - q * 0.17, -0.13 - q * 0.26]], 0.036 - 0.003 * i, 0.002, '#ffffff', {}, 7, 9); } const m = new THREE.Mesh(P.geo(), glowMat(c)); R.B.head.add(m); const g = halo(c, 0.6, 0.5); g.position.set(0, h.top + 0.15, -0.08); R.B.head.add(g); },
  shards(R, L) { const c = L.glow || L.trim, n = 5; R.nb('skorb', 0, 1.12, 0, R.B.body); for (let i = 0; i < n; i++) { const a = i / n * TAU; FIG_PARTS._c(R, 'skorb', c, 0.045 + 0.012 * (i % 2), i + 1, Math.cos(a) * 0.62, i % 2 ? 0.16 : -0.12, Math.sin(a) * 0.62, 0.7, 2.1, 0.7, 0, 0.25 * (i % 2 ? 1 : -1), i % 2 ? 0 : 0.5); } },
  visor(R, L) { const h = skullOf(R), m = glowPart(R, 'head', new THREE.TorusGeometry(0.108, 0.0075, 8, 26, 2.1), L.trim, 0, h.mid + 0.004, h.z + 0.012, 0); m.rotation.set(-HP2, 0, -1.05 - HP2 + Math.PI); const g = halo(L.trim, 0.34, 0.5); g.position.set(0, h.mid, 0.13); R.B.head.add(g); },
  spines(R, L) { const c = L.glow || L.trim; for (let i = 0; i < 4; i++) FIG_PARTS._c(R, 'spine', c, 0.044 - i * 0.005, i + 1, 0, 0.45 - i * 0.12, -0.185, 0.75, 1.9 - i * 0.15, 0.75, -1.15 - i * 0.12, 0, i ? 0 : 0.35); },
  banner(R, L) { const T = R.P('spine'), c = L.cape || L.body, z = -0.2; T.cyl(0.0125, 0.0145, 1.15, '#4a3424', { y: 0.72, z, m: 'wood' }, 10).sph(0.027, L.trim, { y: 1.31, z, m: 'gold' }).cone(0.02, 0.1, L.trim, { y: 1.38, z, m: 'gold' }, 10).tor(0.0175, 0.006, L.trim, { y: 1.22, z, rx: HP2, m: 'gold' }, 6, 14);
    const G = (x0, x1, y0, y1, dz, nx) => { const g = new THREE.PlaneGeometry(1, 1, nx || 12, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, x = lerp(x0, x1, u), y = lerp(y0, y1, v); p.setXYZ(i, x, y - 0.02 * x * x * 6, 0.05 * Math.sin(x * 11 + v * 1.4) * Math.min(1, x * 5) + dz); } g.computeVertexNormals(); return g; };
    for (const k of [1, -1]) { const f = G(0.012, 0.36, 0.72, 1.2, k * 0.003), t = G(0.012, 0.375, 0.7, 0.735, k * 0.006), t2 = G(0.012, 0.375, 1.185, 1.215, k * 0.006), t3 = G(0.345, 0.375, 0.7, 1.215, k * 0.006, 2); for (const [g, hx] of [[f, c], [t, L.trim], [t2, L.trim], [t3, L.trim]]) { if (k < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } g.computeVertexNormals(); } T.add(g, hx, { z, c2: shade(hx, 0.2), sh: 0.85, m: hx === c ? 'cloth' : 'gold' }); } } },
  gem(R, L) { FIG_PARTS._c(R, 'spine', L.glow || L.trim, 0.03, 3, 0, R.H.rig.arm[1] - 0.14, 0.185, 0.85, 1.35, 0.6, -0.1, 0, 0.42); },
  scarf(R, L) { if (R.B.scarf) return; const c = L.acc || L.trim, y = R.H.rig.head[0] - 0.118, zb = R.H.rig.head[1] - 0.01; for (const [r, t, dy, q, sd] of [[0.117, 0.037, -0.020, 0.17, 1], [0.103, 0.033, 0.014, -0.06, 4], [0.092, 0.024, 0.040, 0.06, 7]]) R.P('spine').add(wrapGeo(r, t, sd), shade(c, sd === 4 ? 0.07 : -0.03), { y: y + dy, z: zb + 0.012, rx: q, c2: shade(c, 0.12), sh: 0.8, m: 'cloth' });
    R.nb('scarf', 0.05, y - 0.01, zb - 0.125, R.B.spine); strip(R, 'scarf', 0.115, 0.56, 0.014, c, { c2: shade(c, 0.22), sh: 0.8 }); strip(R, 'scarf', 0.095, 0.42, 0.012, shade(c, -0.1), { x: -0.07, rz: -0.14, z: -0.012, c2: c, sh: 0.8 }); },
  halo(R, L) { const c = L.glow || L.trim, h = skullOf(R); glowPart(R, 'head', new THREE.TorusGeometry(0.2, 0.0075, 8, 48), c, 0, h.mid + 0.02, -0.15, 0.75); glowPart(R, 'head', new THREE.TorusGeometry(0.172, 0.0035, 6, 48), c, 0, h.mid + 0.02, -0.15, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i % 2 ? 0.045 : 0.085; glowPart(R, 'head', new THREE.ConeGeometry(0.0095, l, 5), c, Math.cos(a) * (0.212 + l / 2), h.mid + 0.02 + Math.sin(a) * (0.212 + l / 2), -0.15, 0).rotation.z = a - HP2; } },
  crown(R, L) { const H = R.P('head'), c = L.trim, h = skullOf(R), y = h.top - 0.01, r = 0.092; H.tor(r, 0.0085, c, { y, z: h.z, rx: HP2 - 0.16, m: 'gold' }, 8, 36).tor(r * 0.99, 0.006, shade(c, 0.3), { y: y + 0.02, z: h.z - 0.003, rx: HP2 - 0.16, m: 'gold' }, 6, 36); for (let i = 0; i < 9; i++) { const a = HP2 + (i - 4) * 0.36, l = 0.075 - Math.abs(i - 4) * 0.009, x = Math.cos(a) * r, z = Math.sin(a) * r; H.cone(0.0115, l, c, { x, y: y + 0.012 + l / 2 - z * 0.16, z: z + h.z, sz: 0.55, ry: -a + HP2, m: 'gold' }, 7).sph(0.006, shade(c, 0.4), { x, y: y + 0.014 + l - z * 0.16, z: z + h.z }); }
    FIG_PARTS._c(R, 'head', L.glow || '#7dffb5', 0.017, 2, 0, y + 0.012 + 0.012, r + h.z + 0.008, 0.8, 1.4, 0.7, 0, 0, 0.16); },
  horns(R, L) { const H = R.P('head'), c = L.trim, h = skullOf(R); for (const k of [-1, 1]) H.root([[k * 0.075, h.top - 0.045, 0.03], [k * 0.15, h.top + 0.0, 0.03], [k * 0.19, h.top + 0.09, 0.05], [k * 0.165, h.top + 0.18, 0.075]], 0.027, 0.002, shade(c, -0.25), { c2: c, sh: 0.8, m: 'shell' }, 9, 16); },
  antlers(R, L) { const H = R.P('head'), c = '#8a6a48', h = skullOf(R), t = L.trim; for (const k of [-1, 1]) { H.root([[k * 0.06, h.top - 0.035, 0.02], [k * 0.13, h.top + 0.05, 0.0], [k * 0.21, h.top + 0.14, 0.0], [k * 0.2, h.top + 0.29, 0.03]], 0.0165, 0.003, c, { c2: shade(c, 0.35), sh: 0.8, m: 'wood' }, 8, 18);
      for (const [a, b] of [[[0.12, 0.04, 0.0], [0.1, 0.15, 0.05]], [[0.175, 0.095, 0.0], [0.28, 0.14, 0.02]], [[0.21, 0.17, 0.0], [0.3, 0.26, 0.02]], [[0.2, 0.2, 0.01], [0.14, 0.29, 0.03]]]) H.root([[k * a[0], h.top + a[1], a[2]], [k * (a[0] + b[0]) / 2 + k * 0.012, h.top + (a[1] + b[1]) / 2 - 0.01, (a[2] + b[2]) / 2], [k * b[0], h.top + b[1], b[2]]], 0.0105, 0.002, c, { c2: shade(c, 0.4), sh: 0.8, m: 'wood' }, 7, 9);
      for (const [x, y] of [[0.28, 0.14], [0.3, 0.26], [0.2, 0.29]]) glowPart(R, 'head', new THREE.SphereGeometry(0.013, 10, 8), t, k * x, h.top + y, 0.025, 0.14); } },
  corona(R, L) {       // a black sun at his back
    const c = L.trim; R.nb('corona', 0, 0.6, -0.34, R.B.spine); R.nb('rays', 0, 0, 0, R.B.corona); R.P('corona').cyl(0.34, 0.34, 0.02, '#050308', { rx: HP2, m: 'plain' }, 48); glowPart(R, 'corona', new THREE.TorusGeometry(0.355, 0.017, 8, 64), c, 0, 0, 0, 0); R.B.rays.add(new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), fxMat(c, 0.85, { map: GX.tex.corona })));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, len = i % 4 === 0 ? 0.32 : i % 2 ? 0.13 : 0.2, m = glowPart(R, 'rays', new THREE.ConeGeometry(0.019, len, 6), i % 2 ? L.acc || c : c, Math.cos(a) * (0.385 + len / 2), Math.sin(a) * (0.385 + len / 2), 0, 0); m.rotation.z = a - HP2; m.scale.z = 0.35; } },
  wingblades(R, L) {       // four blades that hang in the air behind his shoulders
    const c = L.trim; R.nb('wings', 0, 1.36, -0.36, R.B.body);
    for (let i = 0; i < 4; i++) { const k = i < 2 ? -1 : 1, hi = i % 2, n = 'wb' + i, len = hi ? 1.0 : 0.78; R.nb(n, k * (0.3 + hi * 0.12), hi ? 0.2 : -0.08, 0, R.B.wings); R.B[n].userData.k = k; R.B[n].userData.hi = hi;
      R.P(n).add(bladeGeo([[0, -0.08, 0], [k * 0.02, len * 0.3, 0], [k * 0.01, len * 0.7, 0], [-k * 0.05, len, 0]], 0.115, 0.012, [0, 0, 1], k, 24), '#15101f', { c2: shade(L.body, 0.3), sh: 0.75, m: 'steel' }).oct(0.032, L.belt || c, { y: 0.03, sz: 0.6, m: 'gold' }); const ed = new THREE.Mesh(bladeGeo([[k * 0.055, 0.02, 0], [k * 0.075, len * 0.35, 0], [k * 0.05, len * 0.7, 0], [-k * 0.045, len * 1.0, 0]], 0.022, 0.0135, [0, 0, 1], k, 20), glowMat(c)); R.B[n].add(ed); glowPart(R, n, new THREE.OctahedronGeometry(0.024, 1), L.acc || c, 0, 0.03, 0.022, hi ? 0.42 : 0); } },
  eclipsed(R, L) { const c = L.trim, ys = R.H.rig.arm[1]; FIG_PARTS.pauldrons(R, Object.assign({}, L, { glow: c })); glowPart(R, 'spine', new THREE.TorusGeometry(0.05, 0.007, 8, 32), c, 0, ys - 0.15, 0.19, 0.4); FIG_PARTS._c(R, 'spine', L.acc || c, 0.022, 2, 0, ys - 0.15, 0.192, 1, 1, 0.7, 0, 0, 0.3); FIG_PARTS.visor(R, { trim: L.acc || c }); },
  starhalo(R, L) {       // a tilted ring of light behind the head and shoulders, five stars riding round it
    const c = L.trim, a2 = L.acc || c; R.nb('corona', 0, 0.72, -0.27, R.B.spine); R.nb('rays', 0, 0, 0, R.B.corona); R.B.corona.rotation.x = -0.3; glowPart(R, 'corona', new THREE.TorusGeometry(0.42, 0.0085, 8, 72), c, 0, 0, 0, 0); glowPart(R, 'corona', new THREE.TorusGeometry(0.35, 0.004, 6, 64), a2, 0, 0, 0, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, m = glowPart(R, 'rays', new THREE.OctahedronGeometry(0.055, 0), i % 2 ? a2 : '#ffffff', Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, i % 2 ? 0.28 : 0.45); m.scale.set(0.42, 1.5, 0.3); m.rotation.z = a - HP2; } },
  cometcape(R, L) { if (!R.B.wtail) SKIN_PARTS.cometcape(R, L); },
  constellation(R, L) {       // stars pinned across his chest, joined by lines of light
    const c = L.trim, a2 = L.acc || c, y0 = R.H.rig.arm[1] - 0.46, pts = [[-0.12, 0.43], [-0.04, 0.33], [0.06, 0.385], [0.115, 0.27], [0.0, 0.2]], zf = (x, y) => 0.165 - x * x * 2.2 - Math.max(0, 0.3 - y) * 0.12;
    pts.forEach((q, i) => glowPart(R, 'spine', new THREE.OctahedronGeometry(i === 2 ? 0.02 : 0.014, 0), i === 2 ? '#ffffff' : c, q[0], q[1] + y0, zf(q[0], q[1]), i === 2 ? 0.3 : 0));
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], A = new THREE.Vector3(p[0], p[1] + y0, zf(p[0], p[1])), D = new THREE.Vector3(q[0], q[1] + y0, zf(q[0], q[1])).sub(A), m = glowPart(R, 'spine', new THREE.CylinderGeometry(0.0028, 0.0028, D.length(), 5), c, A.x + D.x / 2, A.y + D.y / 2, A.z + D.z / 2, 0); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); } },
  bloomtail(R, L) { FIG_PARTS.blossoms(R, L); }, bloomrobe() {},
  blossoms(R, L) { const H = R.P('head'), h = skullOf(R), pet = L.sash || L.glow; for (const [x, y, z, s] of [[-0.098, 0.05, 0.03, 1], [-0.105, 0.01, -0.02, 0.8], [-0.085, 0.085, -0.005, 0.7]]) { for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; H.sph(0.0165 * s, pet, { x, y: h.mid + y + Math.cos(q) * 0.021 * s, z: z + Math.sin(q) * 0.021 * s, sx: 0.4, c2: '#ffe3f4', m: 'cloth' }, 8, 6); } H.sph(0.0095 * s, '#ffe9a8', { x: x - 0.006, y: h.mid + y, z }, 7, 5); } },
  ruff(R, L) { const y = R.H.rig.head[0] - 0.05; for (const [r, t, dy] of [[0.125, 0.05, -0.02], [0.105, 0.04, 0.03]]) R.P('spine').tor(r, t, '#f4f7fa', { y: y + dy, z: R.H.rig.head[1] + 0.01, rx: HP2, c2: '#ffffff', m: 'fur' }, 9, 28); },
};
/* a toothed wheel, cut through between its spokes: r to the foot of its teeth, n of them, th thick */
function cogGeo(r, n, th, spokes) {
  const s = new THREE.Shape(), q = TAU / n; for (let i = 0; i < n; i++) for (const [a, k] of [[-0.5, 1], [-0.27, 1], [-0.17, 1.2], [0.17, 1.2], [0.27, 1]]) { const w = (i + a) * q, R = r * k; if (!i && a === -0.5) s.moveTo(Math.cos(w) * R, Math.sin(w) * R); else s.lineTo(Math.cos(w) * R, Math.sin(w) * R); } s.closePath();
  for (let i = 0; i < spokes; i++) { const a0 = (i + 0.14) / spokes * TAU, a1 = (i + 0.86) / spokes * TAU, h = new THREE.Path(); h.absarc(0, 0, r * 0.76, a0, a1, false); h.absarc(0, 0, r * 0.36, a1 - 0.1, a0 + 0.1, true); h.closePath(); s.holes.push(h); }
  const g = new THREE.ExtrudeGeometry(s, { depth: th * 0.5, bevelEnabled: true, bevelThickness: th * 0.25, bevelSize: r * 0.035, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -th * 0.25); g.deleteAttribute('uv'); return g;
}
/* Golgoth is no man: his shape and his bones are as they always were (HERO_BUILD), and only what covers them is painted (figures/things.py) */
function buildThingHero(key, skin, far) {
  const H = FIG.got[key], root = buildHeroTemplate(key, skin), old = []; root.traverse(x => { if (x.isMesh && x.material.blending !== THREE.AdditiveBlending) old.push(x); }); for (const x of old) x.parent.remove(x);
  const R = { H, B: bonesOf(root), root }; for (const n of H.bones) if (!R.B[n]) R.B[n] = root; figSkin(R, far); root.userData.info = Object.assign({}, root.userData.info); return root;
}
function buildFigTemplate(key, skin, far) {
  if (FIG.got[key].rig.thing) return buildThingHero(key, skin, far);
  const H = FIG.got[key], L = heroLook(key, skin), sk = SKINS[key][skin | 0] || {}, R = figRig(H); R.look = L; R.key = key; PB.wear = heroWear(key, L); const info = HERO_KIT[key] ? HERO_KIT[key](R, L) : { style: 'slash' };
  for (const n of sk.parts || []) if (FIG_PARTS[n]) FIG_PARTS[n](R, L);
  if (L.wglow) { if (H.bones.includes('wpnR') || H.bones.includes('wpnL')) figGlow(R, key, L.wglow); else wglow(R, key, L.wglow); } if (info.wl != null) R.B.wpnL.rotation.x = info.wl; if (info.wr != null) R.B.wpnR.rotation.x = info.wr;
  finishRig(R); PB.wear = null; if (H.two) { for (const [n, p, at] of H.two.extra) if (!R.B[n]) R.nb(n, at[0], at[1], at[2], R.B[p]); figSkin(R, far, null, 'k0'); figSkin(R, far, H.two, 'k1'); } else figSkin(R, far); if (R.pup) figSkin(R, far, R.pup, 'pup');
  R.root.userData.info = { style: sk.style || info.style, hover: sk.hover || info.hover || 0, stride: sk.stride != null ? sk.stride : info.stride == null ? 1 : info.stride, size: info.size || 1, ptop: info.ptop || H.rig.top + 0.12 }; return R.root;
}
function heroInstance(key, skin, far) {       // far: for a match, seen from high up
  const H = FIG.got[key]; if (!H) figWant(key); if (far) far = V.q === 0 ? 2 : 1; const tk = (H ? far ? far > 1 ? 'low:' : 'far:' : 'fig:' : '') + key + (skin | 0);
  if (!TPL.hero[tk]) { const pk = PB.k; PB.k = Math.max(pk, 0.82); try { TPL.hero[tk] = H ? buildFigTemplate(key, skin | 0, far) : buildHeroTemplate(key, skin | 0); } finally { PB.k = pk; } }       // (heroes keep more of their roundness on a phone than the rest does)
  const o = figClone(TPL.hero[tk]), info = TPL.hero[tk].userData.info, mat = H ? figMat(H, heroLook(key, skin), key, skin) : charMat(); let mat2 = null;
  if (H) { mat2 = charMat(); mat2.color = mat.color; mat2.emissive = mat.emissive; for (const p of ['opacity', 'transparent']) Object.defineProperty(mat2, p, { get: () => mat[p], set() {} }); mat.addEventListener('dispose', () => mat2.dispose()); }       // (what it carries is of another stuff, but is tinted, lit and faded with it)
  let line = null, line2 = null; if (H) { line2 = lineMat().clone(); line2.onBeforeCompile = lineMat().onBeforeCompile; line2.customProgramCacheKey = lineMat().customProgramCacheKey; line2.color = mat.color; for (const p of ['opacity', 'transparent']) Object.defineProperty(line2, p, { get: () => mat[p], set() {} }); line = figLine(H, heroLook(key, skin), mat); mat.addEventListener('dispose', () => { line.dispose(); line2.dispose(); }); }
  const more = {}, also = x => { const h2 = /pup$/.test(x.name) ? FIG.got.u_pup : H.two, k = /pup$/.test(x.name) ? 'pup' : 'two'; if (!more[k]) { const m = figMat(h2, heroLook(key, skin), key, skin), tie = q => { q.color = mat.color; for (const p of ['opacity', 'transparent']) Object.defineProperty(q, p, { get: () => mat[p], set() {} }); }, l = figLine(h2, heroLook(key, skin), m); m.emissive = mat.emissive; tie(m); tie(l); more[k] = [m, l]; mat.addEventListener('dispose', () => { m.dispose(); l.dispose(); }); } return more[k][x.userData.line ? 1 : 0]; };       // (Kiri's other form, Lyra's pup: files of their own, tinted and faded with the hero)
  o.traverse(x => { if (x.userData.two) { x.material = also(x); if (!x.userData.line) x.castShadow = true; } else if (x.userData.line) { if (x.isSkinnedMesh) x.material = line; else if (H) x.material = line2; } else if (x.isMesh && x.userData.cm) { x.material = H && !x.isSkinnedMesh ? mat2 : mat; x.castShadow = true; } }); if (H && H.two) for (const n of ['skin_k1', 'line_k1']) o.traverse(x => { if (x.name === n) x.visible = false; });
  return { o, b: bonesOf(o), mat, mat2, fig: H || null, kind: 'hero', key, skin: skin | 0, style: info.style, hover: info.hover, stride: info.stride, size: info.size || 1, ptop: info.ptop || 2.3, hipY: 0.78, walk: 0, runK: 0, seed: Math.random() * 9, alt: 0, clipT: 9, clipDur: 0.4, lastAtk: 0, deadT: 0, face: null, clip: null, clipU: 0, clipD: 1, clipI: 0 };
}

/* ---------- minions ---------- */
function buildMinion(type, team) {
  const tc = teamHex(team), dk = shade(tc, -0.45), root = new THREE.Group(), body = bone('body', 0, 0, 0, root), B = {}, P = {};
  const nb = (n, x, y, z, p) => (B[n] = bone(n, x, y, z, p)), pb = n => P[n] || (P[n] = new PB());
  if (type === 'siege') {
    nb('chassis', 0, 0.3, 0, body); nb('barrel', 0, 0.3, 0.08, B.chassis);
    const wd = '#7a5a38', wd2 = '#a07a4c', ir = '#4b525b', gd = '#c9962e', C = pb('chassis'), Br = pb('barrel');       // a cannon on a cart: planks bound in iron, spoked wheels, a shield of the side's colour before it
    for (let i = 0; i < 5; i++) C.box(0.112, 0.1, 0.98, i & 1 ? wd : wd2, { x: (i - 2) * 0.118, y: 0.06, sh: 0.9, m: 'wood' }); for (const k of [-1, 1]) C.box(0.07, 0.17, 1.02, wd, { x: k * 0.31, y: 0.05, m: 'wood' }).box(0.08, 0.3, 0.42, wd2, { x: k * 0.2, y: 0.22, z: -0.02, m: 'wood' }).box(0.09, 0.05, 0.44, ir, { x: k * 0.2, y: 0.38, z: -0.02, m: 'iron' });
    for (const z of [-0.4, 0, 0.4]) C.box(0.72, 0.19, 0.05, ir, { y: 0.05, z, m: 'iron' }); for (const z of [0.3, -0.3]) C.cyl(0.03, 0.03, 0.82, ir, { y: -0.1, z, rz: HP2, m: 'iron' }, 8);
    for (const [x, z] of [[-0.38, 0.3], [0.38, 0.3], [-0.38, -0.3], [0.38, -0.3]]) { C.tor(0.18, 0.03, wd, { x, y: -0.1, z, ry: HP2, m: 'wood' }, 7, 22).tor(0.205, 0.016, ir, { x, y: -0.1, z, ry: HP2, m: 'iron' }, 6, 22).cyl(0.055, 0.055, 0.1, ir, { x, y: -0.1, z, rz: HP2, m: 'iron' }, 12).sph(0.03, gd, { x: x * 1.14, y: -0.1, z }); for (let i = 0; i < 4; i++) C.box(0.035, 0.35, 0.03, wd2, { x, y: -0.1, z, rx: i * 0.785, m: 'wood' }); }
    C.loft([[-0.06, 0.34, 0.03, 0, 5], [0.2, 0.36, 0.03, 0, 5], [0.34, 0.24, 0.025, 0, 3], [0.4, 0.06, 0.02, 0]], tc, { y: 0.05, z: 0.52, c2: shade(tc, 0.12), m: 'shell' }, 22).tor(0.1, 0.016, gd, { y: 0.17, z: 0.555 }, 6, 20).oct(0.06, gd, { y: 0.17, z: 0.555, sz: 0.4, m: 'gold' });
    Br.cyl(0.1, 0.145, 0.78, ir, { z: 0.3, rx: HP2, c2: '#6a727c', m: 'iron' }, 22).tor(0.108, 0.03, ir, { z: 0.68, m: 'iron' }, 8, 22).cyl(0.075, 0.075, 0.02, '#0d0e10', { z: 0.7, rx: HP2, m: 'plain' }, 16).sph(0.145, ir, { z: -0.09, m: 'iron' }).sph(0.045, gd, { z: -0.24 }); for (const [z, r] of [[0.02, 0.146], [0.24, 0.132], [0.47, 0.12]]) Br.tor(r, 0.016, gd, { z }, 6, 22);
    B.barrel.rotation.x = -0.4;
  } else {
    nb('hips', 0, 0.4, 0, body); nb('armR', -0.22, 0.34, 0, B.hips); nb('armL', 0.22, 0.34, 0, B.hips); nb('legL', 0.085, 0, 0, B.hips); nb('legR', -0.085, 0, 0, B.hips);
    const H = pb('hips');
    const arm = '#8d98a6', gd = '#c9962e', limb = (P, c, r0, r1, len) => P.loft([[r0 * 0.7, r0 * 0.5, r0 * 0.5], [0.0, r0, r0], [-len * 0.45, r0 * 0.92, r0 * 0.95], [-len, r1, r1], [-len - r1 * 0.6, r1 * 0.5, r1 * 0.5]], c, {}, 9, 1);
    if (type === 'melee') {       // a small soldier: a coat of the side's colour under a breastplate, a crested helm, a short sword and a round shield
      H.loft([[-0.1, 0.19, 0.15, 0], [0.02, 0.165, 0.125, 0], [0.14, 0.165, 0.125, 0], [0.28, 0.2, 0.145, 0], [0.38, 0.17, 0.12, 0], [0.42, 0.08, 0.07, 0]], shade(tc, -0.35), { c2: shade(tc, -0.1), m: 'cloth' }, 14, 1).loft([[0.12, 0.176, 0.138, 0], [0.24, 0.206, 0.165, 0.005], [0.34, 0.2, 0.15, 0], [0.385, 0.14, 0.11, 0]], arm, { m: 'steel', sh: 0.7 }, 14, 1).cyl(0.176, 0.176, 0.05, '#4a3524', { y: 0.06, sz: 0.8, m: 'leather' }, 14).box(0.06, 0.05, 0.03, gd, { y: 0.06, z: 0.145 });
      H.sph(0.15, '#d8b79c', { y: 0.53, m: 'skin' }).dome(0.176, arm, { y: 0.545, m: 'steel' }, Math.PI * 0.54).tor(0.172, 0.018, gd, { y: 0.53, rx: HP2 }, 6, 20).box(0.035, 0.13, 0.03, gd, { y: 0.53, z: 0.168 });
      for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.42; H.sph(0.052, tc, { y: 0.545 + Math.cos(a) * 0.2, z: -Math.sin(a) * 0.2, sx: 0.5, sy: 1.3, rx: -a, c2: shade(tc, 0.2), m: 'fur' }); }       // (its crest)
      for (const k of [-1, 1]) H.sph(0.024, '#1b1b22', { x: k * 0.055, y: 0.52, z: 0.143, sy: 1.3, sz: 0.5, m: 'eye' }).box(0.02, 0.12, 0.09, arm, { x: k * 0.158, y: 0.47, z: 0.05, m: 'steel' });
      for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, A = pb('arm' + s), Lg = pb('leg' + s); limb(A, shade(tc, -0.3), 0.056, 0.042, 0.21); A.sph(0.085, arm, { x: k * 0.01, y: 0.02, sy: 0.72, m: 'steel' }).tor(0.08, 0.012, gd, { x: k * 0.01, y: 0.0, rx: HP2 }, 5, 14).sph(0.05, '#4a3524', { y: -0.25, m: 'leather' });
        limb(Lg, '#3a3f49', 0.07, 0.05, 0.27); Lg.cyl(0.062, 0.056, 0.13, arm, { y: -0.24, m: 'steel' }, 10).sph(0.066, '#33281e', { y: -0.36, z: 0.03, sy: 0.6, sz: 1.5, m: 'leather' }); }
      pb('armR').add(new THREE.CylinderGeometry(0.5, 0.5, 0.44, 4, 1).scale(0.075, 1, 0.03), '#e6ebef', { y: -0.26, z: 0.29, rx: HP2, flat: true, m: 'steel' }).cone(0.037, 0.09, '#f4f7fa', { y: -0.26, z: 0.553, rx: HP2, sz: 0.4, m: 'steel' }, 4).box(0.17, 0.03, 0.045, gd, { y: -0.26, z: 0.07 }).cyl(0.018, 0.018, 0.12, '#4a3524', { y: -0.26, z: 0.0, rx: HP2 }, 7).sph(0.028, gd, { y: -0.26, z: -0.065 });
      pb('armL').cyl(0.185, 0.185, 0.03, tc, { x: 0.075, y: -0.2, z: 0.06, rz: HP2, m: 'shell' }, 26).tor(0.182, 0.02, arm, { x: 0.078, y: -0.2, z: 0.06, ry: HP2, m: 'steel' }, 6, 26).sph(0.058, gd, { x: 0.092, y: -0.2, z: 0.06, sx: 0.6 }).tor(0.11, 0.01, gd, { x: 0.092, y: -0.2, z: 0.06, ry: HP2 }, 5, 22);
    } else {       // an adept: a robe in folds, a deep hood with nothing in it but two lit eyes, a staff of gnarled wood
      H.add(skirtGeo(0.135, 0.27, 0.52), shade(tc, -0.42), { y: -0.05, c2: shade(tc, -0.22), sh: 0.7, m: 'cloth' }).loft([[0.14, 0.14, 0.12], [0.26, 0.17, 0.13], [0.34, 0.15, 0.12], [0.4, 0.08, 0.08]], shade(tc, -0.26), { c2: shade(tc, -0.14), m: 'cloth' }, 14, 1).cyl(0.268, 0.272, 0.03, gd, { y: -0.3 }, 26).cyl(0.146, 0.146, 0.05, gd, { y: 0.16, sz: 0.95 }, 16).add(clothGeo(0.1, 0.34, 0.012), tc, { y: -0.02, z: 0.195, rx: -0.27, m: 'cloth' });
      H.sph(0.14, '#12141a', { y: 0.46 }).add(hoodGeo(), shade(tc, -0.3), { y: 0.24, s: 0.68, c2: shade(tc, -0.05), m: 'cloth' }).tor(0.15, 0.035, shade(tc, -0.2), { y: 0.36, rx: HP2, sy: 0.9, m: 'cloth' }, 8, 18);
      for (const s of ['L', 'R']) { const A = pb('arm' + s); A.loft([[0.06, 0.03, 0.03], [0.02, 0.065, 0.065], [-0.1, 0.07, 0.07], [-0.22, 0.09, 0.09], [-0.25, 0.05, 0.05]], shade(tc, -0.3), { c2: shade(tc, -0.15), m: 'cloth' }, 11, 1).sph(0.04, '#c9a488', { y: -0.26, m: 'skin' }); }
      pb('armR').root([[0, -0.66, -0.04], [0.012, -0.3, 0.1], [-0.01, 0.0, 0.22], [0.0, 0.12, 0.27]], 0.022, 0.018, '#6b4f33', { m: 'wood' }, 7, 8); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; pb('armR').root([[0, 0.06, 0.25], [Math.cos(a) * 0.09, 0.12, 0.26 + Math.sin(a) * 0.09], [Math.cos(a) * 0.07, 0.24, 0.28 + Math.sin(a) * 0.07]], 0.014, 0.004, '#6b4f33', { m: 'wood' }, 5, 5); }
    }
  }
  for (const k in P) { const m = P[k].mesh(GX.mat.vc); B[k].add(m); }
  if (type === 'ranged') { const g = new THREE.Mesh(gemGeo(0.075, 4), crystalMat(shade(tc, 0.3))); g.scale.y = 1.4; g.position.set(0, 0.2, 0.28); B.armR.add(g); const h = halo(tc, 0.5, 0.7); h.position.copy(g.position); B.armR.add(h); for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), glowMat(shade(tc, 0.5))); e.scale.set(1.3, 0.7, 0.6); e.position.set(k * 0.05, 0.47, 0.137); B.hips.add(e); } }
  return root;
}

/* ---------- Riverback's four kinds (TURTLES, KIT_V 48) ----------
   One beast, four shells, and none of them tame: each stands more than twice the size of the Riverback of old (the Elder three times),
   low on bent, clawed legs, with a saw-toothed rim to its shell, a wedge of a skull on a thick neck, a hooked beak over a jaw of
   teeth that hangs open and snaps (B.jaw), and brows drawn down over eyes that are lit. The Wind Riverback is storm-blue, with
   blades for sails down its spine (a bone of their own, B.sail: they flutter), swept blades at its sides and a bladed whip of a
   tail; the Shield Riverback is a fortress in iron and bronze, plated and studded, a spiked wall on each shoulder, a ram on its
   brow, tusks, and a morning star for a tail; the Chaos Riverback is black and violet under a thicket of spikes, its shell split
   by a burning seam, with a ram's horns, a second pair of eyes, and a green crystal on one side and a blue one on the other (the
   health and the mana it gives); the Elder Riverback is the largest and carries something of all three, tusked, bearded and
   crowned with horn. What moves about each of them is the view's (turtleExtras). */
const TURTLE_LOOK = [
  { sh: '#0f2a40', sh2: '#2c6a8e', rim: '#1b4560', belly: '#7f989e', skin: '#1f4a5e', skin2: '#447f96', bone: '#dff3f8', eye: '#c9f7ff', high: 0.62, g: '#8fe9ff', sc: 2.25, scute: '#8fcfe6', scute2: '#f2fdff' },
  { sh: '#29221b', sh2: '#5c4a2e', rim: '#a8762a', belly: '#6f6248', skin: '#3d382f', skin2: '#6a624f', bone: '#ecdcae', eye: '#ffb52e', high: 0.78, g: '#ffc04a', sc: 2.35, scute: '#8a6424', scute2: '#e0b050' },
  { sh: '#120a1e', sh2: '#3d1c5c', rim: '#2a153f', belly: '#221a2c', skin: '#261c36', skin2: '#4d3a6c', bone: '#cfbfe2', eye: '#ff3fd0', high: 0.7, g: '#ff4fd6', sc: 2.35, scute: '#1c1029', scute2: '#ff3fd0' },
  { sh: '#0f2a30', sh2: '#2f7068', rim: '#a8822a', belly: '#8f8866', skin: '#234438', skin2: '#55836a', bone: '#f3ead0', eye: '#ffd24a', high: 0.74, g: '#ffe28a', sc: 3.0, scute: '#1d4a4a', scute2: '#e6b840' },
];
function limbOn(P, rt, rb, c, a, t, o, n) { const dx = t[0] - a[0], dy = t[1] - a[1], dz = t[2] - a[2], ln = Math.hypot(dx, dy, dz) || 1e-6, h = ln / 2, rm = (rt + rb) * 0.515; return P.loft([[-h - rb * 0.72, rb * 0.42, rb * 0.42], [-h - rb * 0.36, rb * 0.84, rb * 0.84], [-h, rb, rb], [0, rm, rm], [h, rt, rt], [h + rt * 0.36, rt * 0.84, rt * 0.84], [h + rt * 0.72, rt * 0.42, rt * 0.42]], c, Object.assign({ x: (a[0] + t[0]) / 2, y: (a[1] + t[1]) / 2, z: (a[2] + t[2]) / 2, rz: -Math.asin(clamp(dx / ln, -1, 1)), rx: Math.atan2(dz, dy) }, o), 0, 1); }       // (rb thick at a, rt at t, round at both ends)
function turtleParts(tk, nb, pb, B, body, glows, root) {
  const C = TURTLE_LOOK[tk], wind = tk === 0, shell = tk === 1, chaos = tk === 2, elder = tk === 3, H = () => pb('hips'), HD = () => pb('head'), J = () => pb('jaw'), SZ = 1.15,
    top = (x, z) => -0.14 + 0.8 * C.high * Math.sqrt(Math.max(0.02, 1 - x * x / 0.64 - z * z / (0.64 * SZ * SZ)));       // the height of the shell over (x, z)
  nb('hips', 0, 0.5, 0, body); nb('head', 0, 0.6, 1.0, B.hips); nb('jaw', 0, -0.07, 0.0, B.head);
  root.scale.setScalar(C.sc);
  // the shell: long and low, an edge of teeth all round it, and three rows of keeled plates down it
  H().dome(0.8, C.sh, { y: -0.14, sy: C.high, sz: SZ, c2: C.sh2, sh: 0.5 }, HP2, 12, 5).tor(0.8, 0.075, C.rim, { y: -0.12, rx: HP2, sy: SZ }, 5, 18).cyl(0.76, 0.56, 0.2, C.belly, { y: -0.26, sz: SZ, c2: shade(C.belly, -0.3) }, 12);
  for (let i = 0; i < 18; i++) { const a = (i + 0.5) / 18 * TAU, cx = Math.cos(a), sz = Math.sin(a); if (sz > 0.8) continue; const big = i % 2 === 0, l = (big ? 0.34 : 0.22) * (sz < -0.5 ? 1.25 : 1);
    spikeOn(H(), big ? 0.15 : 0.11, C.rim, [cx * 0.78, -0.12, sz * 0.78 * SZ], [cx * (0.8 + l), -0.1, sz * (0.8 + l) * SZ - 0.1], { sz: 0.45, c2: wind ? C.scute : C.bone, sh: 0.7 }, 4); }
  const mid = [[0.52, 0.2], [0.2, 0.32], [-0.14, 0.38], [-0.46, 0.3], [-0.74, 0.2]], side = [[0.38, 0.18], [0.04, 0.24], [-0.3, 0.24], [-0.6, 0.16]];
  if (!chaos) {
    const kr = wind ? 0.7 : shell ? 1.2 : 1, kh = wind ? 1.7 : shell ? 0.75 : 1.1, lean = wind ? 0.34 : 0.1;
    if (wind || elder) nb('sail', 0, 0, 0, B.hips);
    for (const [z, h] of mid) spikeOn(wind || elder ? pb('sail') : H(), 0.19 * kr, C.scute, [0, top(0, z) - 0.06, z], [0, top(0, z) + h * kh * (elder ? 1.3 : 1), z - lean * (1 + h)], { sx: wind ? 0.45 : 0.8, c2: C.scute2, sh: 0.6 }, 4);
    for (const k of [-1, 1]) for (const [z, h] of side) spikeOn(H(), 0.17 * kr, C.scute, [k * 0.42, top(0.42, z) - 0.06, z], [k * (0.48 + (wind ? 0.12 : 0.04)), top(0.42, z) + h * kh, z - lean * (1 + h)], { sx: wind ? 0.5 : 1, c2: C.scute2, sh: 0.6 }, 4);
  }
  // legs: wide, bent at the elbow, each ending in three long claws; the fore pair heavier, and reaching forward
  for (const [k, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const g = f > 0 ? 1.15 : 0.95, sh = [k * 0.58, -0.12, f * 0.56], el = [k * 1.02, 0.0, f * 0.74 + (f > 0 ? 0.08 : -0.06)], ft = [k * 1.2, -0.4, f * 0.86 + (f > 0 ? 0.2 : -0.1)];
    limbOn(H(), 0.17 * g, 0.22 * g, C.skin, sh, el, { c2: C.skin2 }, 6); H().dod(0.2 * g, C.skin2, { x: el[0], y: el[1], z: el[2], c2: C.skin }); limbOn(H(), 0.19 * g, 0.16 * g, C.skin, el, ft, { c2: C.skin2 }, 6);
    spikeOn(H(), 0.07 * g, C.bone, [el[0], el[1] + 0.08, el[2]], [el[0] + k * 0.16, el[1] + 0.34, el[2] - 0.12], null, 4);       // (a spur at the elbow)
    H().dod(0.23 * g, C.skin, { x: ft[0], y: ft[1] - 0.02, z: ft[2], sy: 0.5, sz: 1.2, c2: C.skin2 });
    for (let c = -1; c <= 1; c++) spikeOn(H(), 0.06 * g, C.bone, [ft[0] + k * 0.08 + c * 0.1, ft[1], ft[2] + 0.14], [ft[0] + k * (0.2 + (c === k ? 0.14 : 0)) + c * 0.2, ft[1] - 0.08, ft[2] + 0.5 * g], null, 4); }
  // the neck, thick and maned with spines, and the head: a broad plated skull, a ridged wedge of a snout, the hook of a beak, teeth
  limbOn(H(), 0.27, 0.38, C.skin, [0, -0.06, 0.56], [0, 0.6, 1.0], { c2: C.skin2 }, 7); H().dod(0.34, C.skin, { y: 0.02, z: 0.66, c2: C.skin2 });       // (reared: it holds its head over the heads of those it fights, and looks down at them)
  for (let i = 0; i < 3; i++) { const u = 0.2 + i * 0.28, y = -0.06 + 0.66 * u, z = 0.56 + 0.44 * u; spikeOn(H(), 0.08, C.scute, [0, y + 0.2, z - 0.16], [0, y + 0.5, z - 0.42], { sx: 0.6, c2: C.scute2 }, 4); }
  HD().dod(0.37, C.skin, { z: 0.02, sx: 1.2, sy: 0.74, sz: 1.1, c2: C.skin2 }).cyl(0.1, 0.33, 0.62, C.skin, { y: 0.02, z: 0.5, rx: HP2, sz: 0.55, c2: C.skin2 }, 4)
    .box(0.56, 0.09, 0.4, C.sh, { y: 0.24, z: -0.06, rx: 0.1, c2: C.sh2 }).box(0.16, 0.07, 0.5, C.sh, { y: 0.2, z: 0.32, rx: 0.3, c2: C.sh2 });       // (a plate over the skull, a ridge down the snout)
  spikeOn(HD(), 0.11, C.bone, [0, 0.06, 0.72], [0, -0.22, 0.86], { sx: 0.8 }, 4);
  for (const k of [-1, 1]) {
    HD().box(0.3, 0.09, 0.14, C.sh, { x: k * 0.25, y: 0.21, z: 0.16, ry: k * 0.5, rz: -k * 0.3, c2: C.sh2 });       // the brow, drawn down toward the snout
    glows.push(['head', new THREE.BoxGeometry(0.17, 0.07, 0.06).rotateY(k * 0.5), C.eye, k * 0.27, 0.165, 0.27, 1, 0.75]);       // and the eye under it, a lit slit
    spikeOn(HD(), 0.09, C.bone, [k * 0.38, 0.02, -0.06], [k * 0.72, 0.1, -0.34], null, 4); spikeOn(HD(), 0.07, C.bone, [k * 0.4, -0.04, 0.1], [k * 0.64, -0.02, -0.04], null, 4);       // cheek spikes
    for (let i = 0; i < 4; i++) { const x = k * (0.27 - i * 0.05), z = 0.28 + i * 0.12; spikeOn(HD(), 0.035, C.bone, [x, -0.02, z], [x * 1.05, -0.17 - (i === 1 ? 0.05 : 0), z + 0.02], null, 4); spikeOn(J(), 0.035, C.bone, [x * 0.9, 0.0, z - 0.05], [x * 0.95, 0.14 + (i === 2 ? 0.05 : 0), z - 0.04], null, 4); }
    spikeOn(J(), 0.06, C.bone, [k * 0.2, -0.06, 0.2], [k * 0.34, -0.2, 0.3], null, 4);       // (barbs under the chin)
  }
  J().cyl(0.09, 0.29, 0.64, C.skin, { y: -0.07, z: 0.4, rx: HP2, sz: 0.42, c2: C.belly }, 4).dod(0.22, C.skin, { y: -0.08, z: 0.06, sx: 1.3, sy: 0.6, c2: C.skin2 }); spikeOn(J(), 0.08, C.bone, [0, -0.04, 0.66], [0, 0.14, 0.76], { sx: 0.8 }, 4);
  glows.push(['head', new THREE.BoxGeometry(0.3, 0.05, 0.44), C.g, 0, -0.075, 0.36, 1, 0.9]);       // the light in its throat
  // the tail, ridged
  limbOn(H(), 0.1, 0.22, C.skin, [0, -0.14, -0.84], [0, -0.2, -1.6], { c2: C.skin2 }, 6); for (let i = 0; i < 4; i++) spikeOn(H(), 0.07, C.scute, [0, -0.06 - i * 0.02, -0.96 - i * 0.17], [0, 0.16 - i * 0.03, -1.08 - i * 0.17], { sx: 0.6, c2: C.scute2 }, 4);
  if (wind) {       // the storm's: blades swept back from its flanks and its skull, a fan of blades for a tail, rings of wind turning round its keel
    for (const k of [-1, 1]) { spikeOn(H(), 0.26, '#3f8fb4', [k * 0.66, 0.02, 0.2], [k * 1.5, 0.3, -0.9], { sz: 0.14, c2: '#eaffff', sh: 0.55 }, 4); spikeOn(H(), 0.2, '#3f8fb4', [k * 0.62, 0.0, -0.3], [k * 1.2, 0.22, -1.2], { sz: 0.14, c2: '#eaffff', sh: 0.55 }, 4);
      spikeOn(HD(), 0.085, C.bone, [k * 0.2, 0.24, -0.1], [k * 0.44, 0.52, -0.86], null, 5); spikeOn(HD(), 0.06, C.bone, [k * 0.34, 0.2, -0.06], [k * 0.66, 0.32, -0.56], null, 4);
      spikeOn(H(), 0.16, '#3f8fb4', [k * 0.04, -0.2, -1.55], [k * 0.5, -0.1, -2.2], { sz: 0.16, c2: '#eaffff', sh: 0.55 }, 4); }
    spikeOn(HD(), 0.07, C.bone, [0, 0.26, -0.12], [0, 0.62, -0.7], { sx: 0.5 }, 4); spikeOn(H(), 0.18, '#3f8fb4', [0, -0.2, -1.55], [0, -0.06, -2.4], { sz: 0.16, c2: '#eaffff', sh: 0.55 }, 4);
    glows.push(['hips', new THREE.OctahedronGeometry(0.09, 0), C.g, 0.42, top(0.42, 0.2) + 0.08, 0.2, 2.0, 0.7], ['hips', new THREE.OctahedronGeometry(0.09, 0), C.g, -0.42, top(0.42, 0.2) + 0.08, 0.2, 2.0, 0.7]);
  }
  if (shell || elder) H().tor(0.66, 0.05, C.scute2, { y: top(0.66, 0) + 0.02, rx: HP2, sy: SZ * 0.98 }, 4, 18);       // a band of bronze round the shell
  if (shell) {       // the fortress: a spiked wall on each shoulder, studs between the plates, a ram's plate and a horn on its brow, tusks, a morning star for a tail
    for (const k of [-1, 1]) {
      H().box(0.74, 0.7, 0.1, '#33291c', { x: k * 0.84, y: 0.1, z: 0.62, ry: k * 0.95, rx: -0.12, c2: '#6b5530', sh: 0.6 }).box(0.8, 0.09, 0.13, C.scute2, { x: k * 0.84, y: 0.44, z: 0.62, ry: k * 0.95, rx: -0.12 }).box(0.8, 0.09, 0.13, C.scute, { x: k * 0.84, y: -0.24, z: 0.62, ry: k * 0.95 });
      const nx = k * Math.sin(0.95), nz = Math.cos(0.95); for (const [u, v] of [[0, 0.1], [-0.22, 0.28], [0.22, 0.28], [-0.22, -0.08], [0.22, -0.08]]) { const bx = k * 0.84 + u * nz, bz = 0.62 - u * nx; spikeOn(H(), 0.07, C.bone, [bx + nx * 0.04, v, bz + nz * 0.04], [bx + nx * 0.34, v, bz + nz * 0.34], null, 4); }
      spikeOn(J(), 0.07, C.bone, [k * 0.24, 0.0, 0.34], [k * 0.36, 0.5, 0.48], null, 5);       // tusks
      spikeOn(HD(), 0.1, '#33291c', [k * 0.3, 0.2, -0.14], [k * 0.78, 0.36, 0.14], { c2: C.bone }, 5); spikeOn(HD(), 0.07, C.bone, [k * 0.74, 0.34, 0.1], [k * 0.7, 0.3, 0.46], null, 5);       // a bull's horns, turned forward
      for (const z of [0.2, -0.14, -0.46]) H().dod(0.075, C.scute2, { x: k * 0.2, y: top(0.2, z) + 0.02, z }); }
    HD().box(0.5, 0.12, 0.46, '#33291c', { y: 0.3, z: -0.06, rx: 0.1, c2: '#6b5530' }).box(0.54, 0.05, 0.08, C.scute2, { y: 0.34, z: 0.16, rx: 0.1 }); spikeOn(HD(), 0.1, C.bone, [0, 0.22, 0.44], [0, 0.56, 0.7], null, 5);
    limbOn(H(), 0.07, 0.07, '#33291c', [0, -0.2, -1.55], [0, -0.14, -1.86], null, 5); H().dod(0.3, '#33291c', { y: -0.12, z: -2.06, c2: '#6b5530' });
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, 0, -0.7], [-0.7, 0, -0.7], [0, 0.7, -0.7], [0, 0.7, 0.7]]) spikeOn(H(), 0.08, C.bone, [x * 0.22, -0.12 + y * 0.22, -2.06 + z * 0.22], [x * 0.56, -0.12 + y * 0.56, -2.06 + z * 0.56], null, 4);
    glows.push(['hips', new THREE.OctahedronGeometry(0.1, 0), C.g, 0.2, top(0.2, 0.46) + 0.06, 0.46, 1.2, 0.8], ['hips', new THREE.OctahedronGeometry(0.1, 0), C.g, -0.2, top(0.2, 0.46) + 0.06, 0.46, 1.2, 0.8]);
  }
  if (chaos || elder) {       // spikes of dark crystal, none like the next (the Elder carries a stand of them at its back)
    const sp = chaos ? [[0, 0.3, 0.1, -0.1, 0.8], [0.3, 0.34, 0.5, 0.2, 0.5], [-0.34, 0.2, -0.56, 0.1, 0.66], [0.2, -0.3, 0.3, -0.5, 0.74], [-0.2, -0.5, -0.36, -0.4, 0.5], [0.5, -0.1, 0.6, -0.34, 0.56], [-0.52, -0.14, -0.74, -0.1, 0.5], [0.46, 0.5, 0.44, 0.3, 0.4], [-0.1, 0.56, -0.2, 0.3, 0.42], [-0.5, 0.44, -0.7, 0.4, 0.44], [0.06, -0.66, 0.1, -0.7, 0.62], [0.36, 0.1, 0.3, 0.0, 0.34], [-0.26, 0.1, -0.3, 0.2, 0.36], [0.4, -0.6, 0.6, -0.6, 0.5], [-0.44, -0.62, -0.6, -0.5, 0.56], [0, 0.0, 0.14, -0.3, 1.05], [-0.14, -0.26, -0.3, -0.56, 0.9]]
      : [[0.3, -0.62, 0.44, -0.6, 0.6], [-0.3, -0.62, -0.44, -0.56, 0.52], [0.56, -0.3, 0.7, -0.34, 0.44], [-0.56, -0.3, -0.7, -0.3, 0.44]];
    for (const [x, z, lx, lz, h] of sp) spikeOn(H(), 0.08 + h * 0.09, chaos ? '#1c1029' : '#1a2a32', [x, top(x, z) - 0.08, z], [x + lx * h * 0.6, top(x, z) + h, z + lz * h * 0.6], { c2: chaos ? '#ff3fd0' : '#b46be0', sh: 0.8 }, 4);
  }
  if (chaos) {       // the seam burning across its shell, a ram's horns and a second pair of eyes, a forked tail; the green crystal and the blue
    for (const [x, z, ry, w] of [[-0.1, 0.3, 0.5, 0.56], [0.2, -0.04, -0.7, 0.52], [-0.22, -0.34, 0.3, 0.46], [0.36, 0.36, 1.1, 0.34], [0.1, -0.6, 0.9, 0.36]]) glows.push(['hips', new THREE.BoxGeometry(w, 0.04, 0.07).rotateY(ry), '#ff3fd0', x, top(x, z) + 0.005, z, 1, 0]);
    for (const k of [-1, 1]) { spikeOn(HD(), 0.13, '#120a1c', [k * 0.26, 0.2, -0.12], [k * 0.74, 0.56, -0.4], { c2: '#3d1c5c' }, 5); spikeOn(HD(), 0.1, '#1c1029', [k * 0.72, 0.54, -0.38], [k * 0.98, 0.5, 0.06], { c2: '#3d1c5c' }, 5); spikeOn(HD(), 0.07, '#3d1c5c', [k * 0.97, 0.5, 0.02], [k * 0.82, 0.62, 0.44], { c2: '#ff3fd0' }, 4);       // horns: out, round, and forward
      spikeOn(HD(), 0.06, '#120a1c', [k * 0.12, 0.26, -0.2], [k * 0.2, 0.56, -0.5], { c2: '#3d1c5c' }, 4);
      glows.push(['head', new THREE.BoxGeometry(0.1, 0.05, 0.05).rotateY(k * 0.5), C.eye, k * 0.36, 0.13, 0.12, 1, 0.4]);
      limbOn(H(), 0.05, 0.1, C.skin, [k * 0.04, -0.2, -1.55], [k * 0.4, -0.1, -2.1], { c2: C.skin2 }, 5); spikeOn(H(), 0.1, '#1c1029', [k * 0.38, -0.1, -2.05], [k * 0.6, 0.0, -2.5], { c2: '#ff3fd0', sh: 0.8 }, 4); spikeOn(H(), 0.06, '#1c1029', [k * 0.34, -0.1, -1.96], [k * 0.7, 0.04, -2.06], { c2: '#ff3fd0' }, 4); }
    glows.push(['hips', new THREE.OctahedronGeometry(0.17, 0), '#7dff9a', -0.5, top(0.5, 0.3) + 0.16, 0.3, 2.3, 1.4], ['hips', new THREE.OctahedronGeometry(0.1, 0), '#7dff9a', -0.64, top(0.64, 0.06) + 0.08, 0.06, 1.9, 0], ['hips', new THREE.OctahedronGeometry(0.17, 0), '#6fb7ff', 0.56, top(0.56, 0.02) + 0.16, 0.02, 2.3, 1.4], ['hips', new THREE.OctahedronGeometry(0.1, 0), '#6fb7ff', 0.44, top(0.44, 0.44) + 0.08, 0.44, 1.9, 0]);
  }
  if (elder) {       // the oldest: a crown of horn, tusks, a beard of weed, moss on its shell, the mace of the one and the blades of the other; and the three lights
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.6, top2 = i === 2; spikeOn(HD(), 0.08, C.rim, [Math.sin(a) * 0.3, 0.24, -0.12 - Math.abs(a) * 0.06], [Math.sin(a) * (top2 ? 0 : 0.62), (top2 ? 0.84 : 0.7 - Math.abs(a) * 0.1), -0.34 - Math.abs(a) * 0.12], { c2: C.bone }, 5); }
    HD().tor(0.3, 0.04, C.scute2, { y: 0.27, z: -0.1, rx: HP2 + 0.1 }, 4, 12);
    for (const k of [-1, 1]) { spikeOn(J(), 0.08, C.bone, [k * 0.25, 0.0, 0.32], [k * 0.4, 0.6, 0.5], null, 5); spikeOn(HD(), 0.12, '#1a2a32', [k * 0.36, 0.14, -0.1], [k * 0.9, 0.3, -0.3], { c2: C.skin2 }, 5); spikeOn(HD(), 0.09, C.bone, [k * 0.88, 0.3, -0.3], [k * 0.96, 0.4, 0.24], { c2: C.bone }, 5);
      spikeOn(H(), 0.24, '#3f8f84', [k * 0.66, 0.02, 0.0], [k * 1.4, 0.28, -1.0], { sz: 0.14, c2: '#e9fff4', sh: 0.55 }, 4); }
    for (const [x, l] of [[0, 0.6], [0.13, 0.44], [-0.13, 0.44], [0.24, 0.3], [-0.24, 0.3]]) spikeOn(J(), 0.07, '#dfe8d4', [x, -0.1, 0.24], [x * 1.2, -0.1 - l, 0.16], { sz: 0.5, c2: '#9fb89a' }, 4);
    H().sph(0.26, '#2f6238', { x: 0.36, y: top(0.36, 0.4) - 0.02, z: 0.4, sy: 0.36, c2: '#6aa850', sh: 0.5 }, 8, 6).sph(0.22, '#2f6238', { x: -0.48, y: top(0.48, -0.1) - 0.02, z: -0.1, sy: 0.36, c2: '#6aa850', sh: 0.5 }, 8, 6);
    limbOn(H(), 0.07, 0.07, '#1a2a32', [0, -0.2, -1.55], [0, -0.14, -1.84], null, 5); H().dod(0.27, '#1a2a32', { y: -0.12, z: -2.02, c2: C.rim });
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, 0, -0.7], [-0.7, 0, -0.7]]) spikeOn(H(), 0.07, C.bone, [x * 0.2, -0.12 + y * 0.2, -2.02 + z * 0.2], [x * 0.5, -0.12 + y * 0.5, -2.02 + z * 0.5], null, 4);
    glows.push(['hips', new THREE.OctahedronGeometry(0.13, 0), '#ffd36a', 0.24, top(0.24, 0.3) + 0.1, 0.3, 1.8, 1.2], ['hips', new THREE.OctahedronGeometry(0.13, 0), '#9fe8ff', -0.24, top(0.24, 0.3) + 0.1, 0.3, 1.8, 1.2], ['hips', new THREE.OctahedronGeometry(0.13, 0), '#d77bff', 0.24, top(0.24, -0.3) + 0.1, -0.3, 1.8, 1.2], ['hips', new THREE.OctahedronGeometry(0.09, 0), '#7dff9a', -0.24, top(0.24, -0.3) + 0.08, -0.3, 1.8, 0]);
  }
}

/* ---------- what else comes through the rifts (Wave Defense) ----------
   crawler: a thing of eight thin legs, low to the ground (legA and legB: the two sets it goes on by turns); brood: the mother of them,
   the same with a sack of eggs behind and tusks before; burster: a bloated pod on three stubs of legs, lit from inside; wraith: an
   empty hood and two long hands over nothing; shaman: a bent thing under antlers, with a staff that burns green; hoard: a beetle with a back of gold
   (Gildback, in the pits). */
function wdCrawlerParts(nb, pb, B, body, glows, big) {
  const c = big ? '#3a2b3a' : '#2c2733', c2 = big ? '#6a4a55' : '#4c4358', leg = '#1c1922', eye = big ? '#ff5a3a' : '#ff4a4a', y = big ? 0.36 : 0.24;
  nb('hips', 0, y, 0, body); nb('legA', 0, 0, 0, B.hips); nb('legB', 0, 0, 0, B.hips);
  pb('hips').sph(0.17, c, { y: 0.0, z: 0.12, sy: 0.72, sz: 1.1, c2, sh: 0.6 }, 9, 6).sph(big ? 0.36 : 0.24, c, { y: big ? 0.13 : 0.07, z: big ? -0.4 : -0.24, sy: 0.82, sz: 1.2, c2, sh: 0.55 }, 10, 7);
  for (const k of [-1, 1]) spikeOn(pb('hips'), 0.03, '#cfc4a8', [k * 0.06, -0.02, 0.27], [k * 0.03, -0.12, 0.42], null, 4);
  for (let i = 0; i < 4; i++) { const z = 0.2 - i * 0.11, fz = 0.42 - i * 0.3;
    for (const k of [-1, 1]) { const P = pb((i + (k > 0 ? 1 : 0)) % 2 ? 'legA' : 'legB'), kn = [k * 0.36, 0.24 + (i % 2) * 0.05, (z + fz) / 2], ft = [k * 0.6, -y, fz];
      limbOn(P, 0.018, 0.03, leg, [k * 0.1, 0.0, z], kn, null, 4); spikeOn(P, 0.026, leg, kn, ft, { c2: '#55495f' }, 4); } }
  const E = new PB(); for (const [x, ey, r] of [[0.05, 0.05, 0.026], [-0.05, 0.05, 0.026], [0.095, 0.075, 0.019], [-0.095, 0.075, 0.019], [0.03, 0.095, 0.016], [-0.03, 0.095, 0.016]]) E.sph(r, '#ffffff', { x, y: ey, z: 0.275 }, 5, 4);
  glows.push(['hips', E.geo(), eye, 0, 0, 0, 1, 0]);
  if (big) {       // the mother: ridges of bone down her, tusks, and the eggs she carries, lit from within
    for (let i = 0; i < 5; i++) spikeOn(pb('hips'), 0.05, '#b9ad92', [0, 0.36 - Math.abs(i - 2) * 0.05, -0.12 - i * 0.14], [0, 0.62 - Math.abs(i - 2) * 0.08, -0.24 - i * 0.16], { sx: 0.6 }, 4);
    for (const k of [-1, 1]) spikeOn(pb('hips'), 0.055, '#e2d8bd', [k * 0.13, 0.0, 0.22], [k * 0.1, -0.1, 0.62], null, 5);
    const Q = new PB(); for (const [x, ey, z, r] of [[0.2, 0.02, -0.68, 0.11], [-0.2, 0.0, -0.66, 0.12], [0, -0.06, -0.78, 0.13], [0.32, 0.06, -0.44, 0.08], [-0.32, 0.08, -0.42, 0.085]]) Q.sph(r, '#ffffff', { x, y: ey, z }, 7, 5);
    glows.push(['hips', Q.geo(), '#b8c26a', 0, 0, 0, 1, 0]);
  }
}
function wdBursterParts(nb, pb, B, body, glows) {
  nb('hips', 0, 0.42, 0, body);
  pb('hips').sph(0.36, '#4c5a35', { sy: 0.95, c2: '#8a9a55', sh: 0.55 }, 11, 8).sph(0.13, '#6d3f3a', { x: 0.2, y: 0.18, z: 0.18, c2: '#a35f4e' }, 7, 5).sph(0.1, '#6d3f3a', { x: -0.24, y: 0.05, z: 0.2, c2: '#a35f4e' }, 7, 5).sph(0.12, '#6d3f3a', { x: -0.1, y: 0.2, z: -0.24, c2: '#a35f4e' }, 7, 5);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + HP2; limbOn(pb('hips'), 0.09, 0.06, '#3b4529', [Math.cos(a) * 0.18, -0.2, Math.sin(a) * 0.18], [Math.cos(a) * 0.28, -0.42, Math.sin(a) * 0.28], null, 5); }
  for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.1 + (i % 3) * 0.1, r = Math.sqrt(0.13 - h * h * 0.6); spikeOn(pb('hips'), 0.035, '#2f3a22', [Math.cos(a) * r * 0.9, h, Math.sin(a) * r * 0.9], [Math.cos(a) * (r + 0.12), h + 0.12, Math.sin(a) * (r + 0.12)], null, 4); }
  const M = new PB(); M.box(0.3, 0.035, 0.03, '#ffffff', { y: -0.05, z: 0.345 }); for (const k of [-1, 0, 1]) M.box(0.03, 0.1, 0.03, '#ffffff', { x: k * 0.09, y: -0.05, z: 0.345 }); for (const [x, y, z, r] of [[0.12, 0.12, 0.31, 0.04], [-0.1, 0.13, 0.31, 0.05], [0.3, -0.06, 0.12, 0.06], [-0.3, 0.12, -0.08, 0.07], [0.1, 0.32, 0.02, 0.07]]) M.sph(r, '#ffffff', { x, y, z }, 6, 5);
  glows.push(['hips', M.geo(), '#c8f04a', 0, 0, 0, 1, 1.5]);
}
function wdWraithParts(nb, pb, B, body, glows) {
  const c = '#25262f', c2 = '#565a6e'; nb('hips', 0, 0.75, 0, body); nb('armL', 0.2, 0.26, 0.04, B.hips); nb('armR', -0.2, 0.26, 0.04, B.hips); nb('rag', 0, -0.1, 0, B.hips);
  pb('hips').add(skirtGeo(0.12, 0.27, 0.58), c, { y: 0.02, c2, sh: 0.5 }).loft([[0.24, 0.13, 0.12], [0.32, 0.21, 0.13], [0.38, 0.15, 0.11], [0.42, 0.07, 0.07]], c2, { c2, sh: 0.8 }, 14, 1).add(hoodGeo(), c, { y: 0.24, z: -0.02, s: 0.68, c2, sh: 0.6 }).sph(0.13, '#07070c', { y: 0.45, z: 0.05, m: 'plain' });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; spikeOn(pb('rag'), 0.1, c2, [Math.cos(a) * 0.17, -0.02, Math.sin(a) * 0.17], [Math.cos(a) * 0.24, -0.46 - (i % 2) * 0.14, Math.sin(a) * 0.24 - 0.1], { sz: 0.35, c2: c }, 4); }
  for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; limbOn(pb('arm' + s), 0.09, 0.045, c, [0, 0, 0], [k * 0.1, -0.16, 0.26], { c2 }, 6); for (let i = -1; i <= 1; i++) spikeOn(pb('arm' + s), 0.022, '#b8b4a4', [k * 0.1 + i * 0.035, -0.17, 0.27], [k * 0.1 + i * 0.075, -0.3, 0.46], null, 4); }
  const E = new PB(); for (const k of [-1, 1]) E.box(0.065, 0.028, 0.02, '#ffffff', { x: k * 0.055, y: 0.47, z: 0.19, rz: k * 0.35 }); glows.push(['hips', E.geo(), '#8fe6ff', 0, 0, 0, 1, 0.7]);
}
function wdShamanParts(nb, pb, B, body, glows) {
  const sk = '#574a3d', cl = '#3b2f2b', bn = '#d9cfb4'; nb('hips', 0, 0.55, 0, body); nb('head', 0, 0.42, 0.14, B.hips); nb('armL', 0.24, 0.26, 0.04, B.hips); nb('armR', -0.24, 0.26, 0.06, B.hips);
  pb('hips').cyl(0.17, 0.3, 0.7, cl, { y: -0.18, c2: '#6b5a48', sh: 0.55 }, 8).dod(0.25, sk, { y: 0.24, z: -0.04, sx: 1.1, sy: 0.8, c2: '#7b6a55' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; spikeOn(pb('hips'), 0.05, bn, [Math.cos(a) * 0.23, 0.02, Math.sin(a) * 0.23], [Math.cos(a) * 0.27, -0.18, Math.sin(a) * 0.27], null, 4); }
  pb('head').sph(0.15, bn, { sy: 1.05, sz: 1.1, c2: '#f1e9d2' }, 9, 7).box(0.12, 0.12, 0.16, bn, { y: -0.08, z: 0.1 }).box(0.08, 0.02, 0.01, '#1a1512', { y: -0.1, z: 0.185 });
  for (const k of [-1, 1]) { const H = pb('head'); H.sph(0.045, '#120d0b', { x: k * 0.06, y: 0.02, z: 0.135 }, 6, 5); limbOn(H, 0.024, 0.03, '#6b563f', [k * 0.08, 0.1, 0], [k * 0.3, 0.4, -0.05], null, 5); spikeOn(H, 0.022, '#6b563f', [k * 0.3, 0.4, -0.05], [k * 0.26, 0.68, 0.04], null, 4); spikeOn(H, 0.02, '#6b563f', [k * 0.22, 0.3, -0.04], [k * 0.46, 0.44, 0.08], null, 4); spikeOn(H, 0.02, '#6b563f', [k * 0.3, 0.4, -0.05], [k * 0.5, 0.62, -0.1], null, 4); }
  limbOn(pb('armL'), 0.06, 0.04, sk, [0, 0, 0], [0.08, -0.22, 0.2], null, 6); limbOn(pb('armR'), 0.06, 0.04, sk, [0, 0, 0], [-0.08, -0.2, 0.22], null, 6);
  pb('armR').cyl(0.022, 0.028, 1.25, '#4a3a2a', { x: -0.1, y: -0.12, z: 0.26 }, 5).tor(0.11, 0.02, '#6b563f', { x: -0.1, y: 0.6, z: 0.26 }, 4, 8).cone(0.03, 0.12, bn, { x: -0.1, y: 0.78, z: 0.26 }, 4);
  glows.push(['armR', new THREE.OctahedronGeometry(0.065, 0), '#7dff9a', -0.1, 0.6, 0.26, 1.4, 0.9]); const E = new PB(); for (const k of [-1, 1]) E.sph(0.022, '#ffffff', { x: k * 0.06, y: 0.02, z: 0.17 }, 5, 4); glows.push(['head', E.geo(), '#7dff9a', 0, 0, 0, 1, 0]);
}
function wdHoardParts(nb, pb, B, body, glows) {
  const g = '#c08a22', g2 = '#ffd766', dk = '#3a2c1a'; nb('hips', 0, 0.46, 0, body); nb('head', 0, 0, 0.56, B.hips); nb('legA', 0, 0, 0, B.hips); nb('legB', 0, 0, 0, B.hips);
  pb('hips').sph(0.56, dk, { y: -0.08, sy: 0.45, sz: 1.15, c2: '#5a4428' }, 12, 7).dome(0.6, g, { y: -0.08, sy: 0.95, sz: 1.12, c2: g2, sh: 0.55 }, HP2, 12, 6).tor(0.585, 0.02, dk, { y: -0.08, ry: HP2, sy: 0.95, sx: 1.12 }, 6, 30, Math.PI);
  for (const [x, z, r] of [[0.26, 0.2, 0.13], [-0.28, 0.12, 0.15], [0.3, -0.24, 0.15], [-0.24, -0.32, 0.12], [0.08, 0.42, 0.09]]) pb('hips').oct(r, '#ffe9a3', { x, y: 0.42 - (x * x + z * z) * 0.9, z, sy: 1.5, rz: -x, rx: z, c2: '#fff6d0' });
  pb('head').sph(0.22, dk, { sy: 0.8, c2: '#6b5230' }, 9, 6); for (const k of [-1, 1]) { spikeOn(pb('head'), 0.06, g, [k * 0.12, 0.02, 0.14], [k * 0.24, 0.1, 0.5], { c2: g2 }, 5); spikeOn(pb('head'), 0.045, g, [k * 0.24, 0.1, 0.48], [k * 0.08, 0.12, 0.7], { c2: g2 }, 4); }
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) { const P = pb((i + (k > 0 ? 1 : 0)) % 2 ? 'legA' : 'legB'), z = 0.36 - i * 0.36; limbOn(P, 0.04, 0.06, dk, [k * 0.42, -0.12, z], [k * 0.78, 0.04, z * 1.2], null, 5); spikeOn(P, 0.05, dk, [k * 0.78, 0.04, z * 1.2], [k * 0.94, -0.46, z * 1.35], { c2: g }, 4); }
  const E = new PB(); for (const k of [-1, 1]) E.sph(0.04, '#ffffff', { x: k * 0.13, y: 0.08, z: 0.14 }, 6, 5); glows.push(['head', E.geo(), '#ffd76a', 0, 0, 0, 1, 0], ['hips', new THREE.OctahedronGeometry(0.16, 0), '#ffe28a', 0, 0.56, -0.05, 1.7, 1.9]);
}
const WD_PARTS = { crawler: (nb, pb, B, b, g) => wdCrawlerParts(nb, pb, B, b, g, false), brood: (nb, pb, B, b, g) => wdCrawlerParts(nb, pb, B, b, g, true), burster: wdBursterParts, wraith: wdWraithParts, shaman: wdShamanParts, hoard: wdHoardParts };
const CRIMSON = { glow: '#ff5a3a', main: '#80625a' };       // (the red golem is the blue one of another stone, with fire in its runes)
const MOB_TOP = { sprite: 0.85, azure: 1.95, crimson: 1.95, warden: 1.8, skitter: 0.95, crawler: 0.8, brood: 1.0, burster: 1.1, wraith: 1.75, shaman: 1.75, hoard: 1.35 };       // where the bar of each stands over it

/* ---------- jungle monsters ---------- */
function buildMonster(type, hexOverride, tk) {
  const root = new THREE.Group(), body = bone('body', 0, 0, 0, root), B = { body }, P = {};
  const nb = (n, x, y, z, p) => (B[n] = bone(n, x, y, z, p)), pb = n => P[n] || (P[n] = new PB());
  const glows = [], rk = (n, r, c, x, y, z, o, sd) => pb(n).rock(r, c, Object.assign({ x, y, z, c2: shade(c, 0.22), sh: 0.62 }, o), sd || 1); PB.base = { sprite: 'skin', skitter: 'shell', hoard: 'shell', burster: 'skin', crawler: 'shell', brood: 'shell', wraith: 'cloth', shaman: 'cloth' }[type] || 'hide';
  if (type === 'sprite') {
    nb('hips', 0, 0.26, 0, body);
    pb('hips').sph(0.27, '#6f9a4f', { sy: 0.92, c2: '#93c064', sh: 0.7 }, 10, 8).sph(0.2, '#b7dc8a', { y: -0.04, z: 0.1, sy: 0.8 }, 8, 6)
      .cone(0.08, 0.28, '#4f7a38', { x: 0.17, y: 0.27, rz: -0.5, sz: 0.4 }, 5).cone(0.08, 0.28, '#4f7a38', { x: -0.17, y: 0.27, rz: 0.5, sz: 0.4 }, 5)
      .cyl(0.012, 0.012, 0.12, '#4f7a38', { y: 0.3 }, 4).sph(0.05, '#ffd76a', { y: 0.38 }, 6, 5)
      .sph(0.07, '#55793c', { x: 0.13, y: -0.23, z: 0.05, sy: 0.6 }, 6, 5).sph(0.07, '#55793c', { x: -0.13, y: -0.23, z: 0.05, sy: 0.6 }, 6, 5);
    for (const k of [-1, 1]) { pb('hips').sph(0.06, '#fff6c0', { x: k * 0.1, y: 0.06, z: 0.225, sh: 1 }, 7, 6).sph(0.03, '#1b1b22', { x: k * 0.1, y: 0.06, z: 0.275, sh: 1 }, 5, 4); }
  } else if (type === 'skitter') {       // a river crab: wide shell, eyes on stalks, two big claws (armL/armR, so it swings like the golems)
    const sh = '#2f9aa0', sh2 = '#7fe0d0', leg = '#1f6f78', cl = '#ff9a5a';
    nb('hips', 0, 0.3, 0, body); nb('armL', 0.4, 0.06, 0.2, B.hips); nb('armR', -0.4, 0.06, 0.2, B.hips);
    pb('hips').sph(0.4, sh, { sy: 0.5, sz: 0.82, c2: sh2, sh: 0.6 }, 12, 8).sph(0.3, '#e9dcb4', { y: -0.08, sy: 0.4, sz: 0.75 }, 10, 6)
      .cone(0.07, 0.16, sh2, { y: 0.2, z: -0.1 }, 5).cone(0.06, 0.13, sh2, { x: 0.17, y: 0.17, z: -0.05 }, 5).cone(0.06, 0.13, sh2, { x: -0.17, y: 0.17, z: -0.05 }, 5);
    for (const k of [-1, 1]) {
      pb('hips').root([[k * 0.08, 0.1, 0.2], [k * 0.13, 0.24, 0.27], [k * 0.12, 0.34, 0.26]], 0.03, 0.022, leg, {}, 7, 5).sph(0.055, '#fff6c0', { x: k * 0.12, y: 0.37, z: 0.26, sh: 1, m: 'eye' }).sph(0.03, '#1b1b22', { x: k * 0.123, y: 0.375, z: 0.297, sh: 1, m: 'eye' }).dome(0.06, sh, { x: k * 0.12, y: 0.375, z: 0.255, rx: -0.35 }, 1.25);
      for (let i = 0; i < 3; i++) { const z = 0.1 - i * 0.2, kn = [k * (0.6 + (i === 1 ? 0.05 : 0)), 0.08, z * 1.45]; limbOn(pb('hips'), 0.03, 0.045, leg, [k * 0.3, -0.04, z], kn, { c2: sh }); spikeOn(pb('hips'), 0.034, leg, kn, [k * (0.76 + (i === 1 ? 0.06 : 0)), -0.29, z * 1.75], { c2: sh2 }); }
      for (let i = 0; i < 4; i++) pb('hips').sph(0.045 - i * 0.004, sh2, { x: k * (0.12 + i * 0.075), y: 0.185 - i * 0.032, z: 0.02 - (i & 1) * 0.12, sy: 0.6 });       // knobs on its shell
    }
    for (const [s, k] of [['L', 1], ['R', -1]]) { const A = pb('arm' + s); limbOn(A, 0.05, 0.06, leg, [-k * 0.08, -0.04, -0.06], [k * 0.06, 0.03, 0.18], { c2: sh }); A.sph(0.15, cl, { z: 0.31, sy: 0.72, sz: 1.2, c2: '#ffd0a0', sh: 0.6 }).root([[k * 0.05, 0.02, 0.4], [k * 0.13, 0.03, 0.54], [k * 0.06, 0.02, 0.68]], 0.075, 0.012, cl, { c2: '#ffe6c8' }, 9, 8).root([[-k * 0.07, -0.02, 0.4], [-k * 0.13, -0.02, 0.5], [-k * 0.04, 0.0, 0.62]], 0.05, 0.01, cl, { c2: '#ffe6c8' }, 8, 7); }
    glows.push(['hips', new THREE.OctahedronGeometry(0.07, 0), '#7dffb0', 0, 0.26, -0.02, 1.4, 0.8]);
  } else if (type === 'azure' || type === 'crimson' || type === 'warden') {
    const wd = type === 'warden', c = type === 'azure' ? '#4f9dff' : wd ? '#e9c46a' : '#ff6a4a', st = wd ? '#66704f' : '#69747f', st2 = wd ? '#8f9c68' : '#8a96a2';
    if (wd) root.scale.setScalar(0.9);
    nb('hips', 0, 0.62, 0, body); nb('armL', 0.52, 0.42, 0, B.hips); nb('armR', -0.52, 0.42, 0, B.hips);
    const s0 = wd ? '#4d5540' : '#50585f';       // boulders, held together by what glows between them: a chest and two shoulders, a belly, a hip, legs, a low brow of a head
    rk('hips', 0.4, st, 0, 0.42, 0, { sx: 1.2, sy: 0.86, sz: 0.95 }, 1); rk('hips', 0.27, st2, 0.33, 0.56, -0.03, { ry: 1 }, 2); rk('hips', 0.27, st2, -0.33, 0.56, -0.03, { ry: 2.2 }, 3); rk('hips', 0.27, s0, 0, 0.05, 0.02, { sx: 1.1, sy: 0.8 }, 4); rk('hips', 0.24, st, 0.0, 0.28, 0.24, { sx: 1.25, sy: 0.7, sz: 0.6 }, 5);
    for (const k of [-1, 1]) { rk('hips', 0.19, st, k * 0.2, -0.22, 0.0, { sy: 1.2, ry: k }, 6); rk('hips', 0.21, s0, k * 0.22, -0.48, 0.05, { sy: 0.72, sz: 1.25, ry: k }, 7); }
    rk('hips', 0.18, st2, 0, 0.8, 0.1, { sx: 1.05, sy: 0.85 }, 8); pb('hips').sph(0.125, '#14171b', { y: 0.79, z: 0.17, sx: 1.25, sy: 0.55, m: 'plain' }); rk('hips', 0.12, st, 0, 0.885, 0.22, { sx: 1.7, sy: 0.4, sz: 0.8, rx: 0.2 }, 4); rk('hips', 0.11, st, 0, 0.7, 0.22, { sx: 1.35, sy: 0.55, sz: 0.8 }, 6);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; rk('arm' + s, 0.22, st2, 0, 0.0, 0, { ry: k }, 2); rk('arm' + s, 0.17, st, k * 0.02, -0.27, 0, { sy: 1.2 }, 3); rk('arm' + s, 0.22, st, k * 0.02, -0.55, 0.03, { sy: 1.15, ry: k * 2 }, 5); for (let q = 0; q < 3; q++) rk('arm' + s, 0.085, s0, (q - 1) * 0.12, -0.78, 0.1, { sy: 1.3 }, q + 6); rk('arm' + s, 0.075, s0, -k * 0.17, -0.68, 0.1, {}, 9); }
    if (wd) {       // overgrown: moss on the shoulders, a pair of bark horns
      pb('hips').sph(0.3, '#4f8a3c', { x: 0.3, y: 0.62, z: -0.05, sy: 0.45, c2: '#7fc064', sh: 0.5 }, 8, 6).sph(0.26, '#4f8a3c', { x: -0.32, y: 0.6, z: -0.08, sy: 0.45, c2: '#7fc064', sh: 0.5 }, 8, 6)
        ; for (const k of [-1, 1]) pb('hips').root([[k * 0.1, 0.9, 0.08], [k * 0.3, 1.02, 0.04], [k * 0.4, 1.24, 0.1], [k * 0.34, 1.4, 0.18]], 0.055, 0.008, '#5a4630', { m: 'wood', c2: '#8a7048' }, 7, 8).root([[k * 0.32, 1.05, 0.05], [k * 0.46, 1.1, 0.02], [k * 0.54, 1.22, 0.06]], 0.035, 0.006, '#5a4630', { m: 'wood' }, 6, 5);
      for (const s of ['L', 'R']) pb('arm' + s).sph(0.17, '#4f8a3c', { y: 0.12, sy: 0.5, c2: '#7fc064' }, 7, 5);
    }
    glows.push(['hips', new THREE.OctahedronGeometry(0.17, 0), c, -0.2, 0.74, -0.2, 1.7, 0.9], ['hips', new THREE.OctahedronGeometry(0.22, 0), c, 0.02, 0.86, -0.26, 2.0, 1.2], ['hips', new THREE.OctahedronGeometry(0.15, 0), c, 0.24, 0.74, -0.18, 1.6, 0],
      ['hips', new THREE.SphereGeometry(0.042, 10, 7).scale(1.3, 0.6, 0.6).rotateZ(0.3), c, 0.085, 0.8, 0.295, 1, 0.45], ['hips', new THREE.SphereGeometry(0.042, 10, 7).scale(1.3, 0.6, 0.6).rotateZ(-0.3), c, -0.085, 0.8, 0.295, 1, 0.45], ['hips', new THREE.OctahedronGeometry(0.1, 0), c, 0, 0.42, 0.42, 1.3, 0.7]);
  } else if (type === 'turtle' && tk != null) { turtleParts(tk, nb, pb, B, body, glows, root);
  } else if (type === 'turtle') {
    nb('hips', 0, 0.42, 0, body); nb('head', 0, 0.02, 0.72, B.hips);
    pb('hips').dome(0.78, '#2f6e73', { y: -0.12, sy: 0.78, c2: '#4f9a96', sh: 0.6 }, HP2, 14, 6).tor(0.76, 0.07, '#7fd0c4', { y: -0.1, rx: HP2 }, 5, 16).cyl(0.74, 0.6, 0.12, '#e3d9b6', { y: -0.2 }, 14)
      .tor(0.45, 0.035, '#7fd0c4', { y: 0.33, rx: HP2 }, 4, 14).cone(0.1, 0.4, '#3d7f5e', { y: -0.12, z: -0.82, rx: -1.9 }, 5);
    for (const [x, z] of [[0.52, 0.42], [-0.52, 0.42], [0.52, -0.42], [-0.52, -0.42]]) pb('hips').cyl(0.15, 0.18, 0.3, '#4a7f58', { x, y: -0.27, z }, 7);
    pb('head').sph(0.25, '#5f9a68', { sz: 1.2, c2: '#7fba80' }, 10, 8).sph(0.19, '#5f9a68', { y: -0.04, z: -0.26 }, 8, 6);
    for (const k of [-1, 1]) pb('head').sph(0.055, '#ffe9a0', { x: k * 0.14, y: 0.1, z: 0.2, sh: 1 }, 6, 5).sph(0.028, '#1b1b22', { x: k * 0.15, y: 0.1, z: 0.245, sh: 1 }, 5, 4);
    glows.push(['hips', new THREE.OctahedronGeometry(0.16, 0), '#8fe6d6', -0.3, 0.42, 0.05, 1.8, 0], ['hips', new THREE.OctahedronGeometry(0.24, 0), '#8fe6d6', 0, 0.56, -0.05, 2.0, 1.6], ['hips', new THREE.OctahedronGeometry(0.16, 0), '#8fe6d6', 0.3, 0.42, 0.05, 1.8, 0], ['hips', new THREE.OctahedronGeometry(0.13, 0), '#8fe6d6', 0.05, 0.36, -0.42, 1.6, 0]);
  } else if (WD_PARTS[type]) { WD_PARTS[type](nb, pb, B, body, glows);
  } else {   // lord
    const c = hexOverride || '#c070ff', d1 = '#3a2f47', d2 = '#55456a', d0 = '#2a2233';
    nb('hips', 0, 1.2, 0, body); nb('head', 0, 0.98, 0.12, B.hips); nb('armL', 0.92, 0.66, 0, B.hips); nb('armR', -0.92, 0.66, 0, B.hips);
    const hn = '#cfc3a4', hn2 = '#f2ead4', pl = '#6b5a86', g = '#b98a35';
    // a hulk of dark hide: a back like a wall, plates of horn grown over the shoulders and the breast, thick legs on three claws
    pb('hips').loft([[-0.5, 0.3, 0.26, 0, 2.3], [-0.3, 0.46, 0.38, 0, 2.4], [-0.02, 0.5, 0.42, 0.02, 2.4], [0.28, 0.68, 0.52, 0.02, 2.5], [0.58, 0.88, 0.6, -0.02, 2.5], [0.84, 0.82, 0.54, -0.08, 2.4], [1.02, 0.5, 0.36, -0.1, 2.2], [1.1, 0.2, 0.18, -0.08]], d1, { c2: d2, sh: 0.6, m: 'hide' }, 28);
    for (const k of [-1, 1]) {
      pb('hips').sph(0.36, d2, { x: k * 0.31, y: 0.64, z: 0.34, sx: 1.05, sy: 0.75, sz: 0.62, c2: shade(d2, 0.12) }).rock(0.4, pl, { x: k * 0.8, y: 0.92, z: -0.08, sx: 1.05, sy: 0.62, c2: hn, sh: 0.6, rz: -k * 0.35 }, k + 3).rock(0.24, pl, { x: k * 0.3, y: 0.72, z: 0.54, sx: 1.25, sy: 0.8, sz: 0.42, c2: shade(pl, 0.25), rz: k * 0.2 }, k + 5);
      pb('hips').root([[k * 0.72, 1.0, -0.05], [k * 0.98, 1.24, -0.12], [k * 1.06, 1.56, -0.1], [k * 0.94, 1.82, 0.0]], 0.13, 0.015, hn, { c2: hn2, m: 'bone' }, 10, 12).root([[k * 0.5, 0.98, -0.32], [k * 0.62, 1.24, -0.5], [k * 0.58, 1.5, -0.58]], 0.1, 0.012, hn, { c2: hn2, m: 'bone' }, 9, 9);
      pb('hips').loft([[-0.2, 0.2, 0.22, 0, 2.2], [-0.36, 0.29, 0.31, 0.02], [-0.6, 0.27, 0.28, 0.03], [-0.76, 0.2, 0.21, 0.0], [-0.9, 0.22, 0.24, -0.03], [-1.06, 0.19, 0.21, 0.0], [-1.14, 0.15, 0.17, 0.02]], d0, { x: k * 0.32, c2: d1, sh: 0.7, m: 'hide' }, 18).sph(0.27, d0, { x: k * 0.32, y: -1.1, z: 0.1, sy: 0.42, sz: 1.2, c2: d1 }).rock(0.17, pl, { x: k * 0.32, y: -0.74, z: 0.18, sz: 0.6, c2: hn }, 4);
      for (let i = -1; i <= 1; i++) spikeOn(pb('hips'), 0.065, hn, [k * 0.32 + i * 0.14, -1.08, 0.32], [k * 0.32 + i * 0.2, -1.17, 0.6], { c2: hn2, m: 'bone' }, 8);
    }
    pb('hips').cyl(0.5, 0.48, 0.16, '#3b2a1c', { y: -0.16, sz: 0.86, m: 'leather' }, 26).tor(0.5, 0.025, g, { y: -0.09, rx: HP2, sy: 0.86 }, 6, 36).add(clothGeo(0.42, 0.62, 0.03), '#4a1f3c', { y: -0.52, z: 0.42, c2: '#7a2f5c', sh: 0.6, m: 'cloth' }).rock(0.14, g, { y: -0.16, z: 0.42, sz: 0.5, m: 'gold' }, 2);
    // its head: a long skull, a brow like a shelf, a jaw of teeth; two great horns that go out and forward
    const HD = pb('head'); HD.loft([[-0.3, 0.13, 0.12, 0.16, 2.4], [-0.2, 0.2, 0.18, 0.12, 2.5], [-0.05, 0.25, 0.25, 0.05, 2.4], [0.1, 0.28, 0.28, 0.0, 2.3], [0.22, 0.22, 0.24, -0.04], [0.3, 0.1, 0.12, -0.06]], d0, { c2: d1, sh: 0.7, m: 'hide' }, 22).box(0.46, 0.09, 0.16, pl, { y: 0.1, z: 0.24, rx: 0.35, m: 'bone', c2: hn }).loft([[-0.34, 0.1, 0.1, 0.2], [-0.27, 0.17, 0.17, 0.18], [-0.2, 0.16, 0.15, 0.16]], d1, { m: 'hide' }, 16);
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.052; spikeOn(HD, 0.02, hn2, [x, -0.13, 0.32 - Math.abs(x) * 0.25], [x, -0.22, 0.335 - Math.abs(x) * 0.25], { m: 'bone' }, 6); if (i < 5) spikeOn(HD, 0.018, hn2, [x + 0.026, -0.24, 0.335 - Math.abs(x) * 0.25], [x + 0.026, -0.16, 0.345 - Math.abs(x) * 0.25], { m: 'bone' }, 6); }
    if (FESTIVE && !WORLD.gloom) pb('head').tor(0.27, 0.085, '#f7f4ee', { y: 0.2, rx: HP2, sh: 0.9 }, 6, 12).cone(0.25, 0.55, '#d8262e', { x: -0.05, y: 0.5, z: -0.03, rz: 0.22, c2: '#ef4a4a', sh: 0.8 }, 9).cone(0.12, 0.34, '#d8262e', { x: -0.27, y: 0.66, z: -0.05, rz: 1.75, sh: 0.9 }, 7).sph(0.1, '#f7f4ee', { x: -0.44, y: 0.6, z: -0.05, sh: 0.9 }, 7, 6);       // the season: a Santa hat between the horns, its tip flopped over to one side
    for (const k of [-1, 1]) HD.root([[k * 0.2, 0.14, 0.0], [k * 0.44, 0.22, -0.06], [k * 0.62, 0.4, 0.02], [k * 0.6, 0.62, 0.18], [k * 0.46, 0.74, 0.36]], 0.105, 0.01, hn, { c2: hn2, m: 'bone', sh: 0.75 }, 12, 16).tor(0.1, 0.02, g, { x: k * 0.38, y: 0.195, z: -0.045, ry: HP2, rz: 0.3 * k }, 6, 16);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, A = pb('arm' + s); A.loft([[0.26, 0.16, 0.18], [0.12, 0.3, 0.32], [-0.08, 0.31, 0.32], [-0.3, 0.23, 0.25, 0.02], [-0.48, 0.19, 0.2], [-0.66, 0.26, 0.27, 0.01], [-0.86, 0.23, 0.24, 0.02], [-1.0, 0.16, 0.17, 0.02]], d2, { c2: d2, sh: 0.62, m: 'hide' }, 20).rock(0.24, pl, { x: k * 0.14, y: -0.72, sx: 0.62, sy: 1.25, c2: hn }, 3).cyl(0.2, 0.2, 0.09, '#3b2a1c', { y: -0.95, z: 0.02, m: 'leather' }, 18).tor(0.2, 0.018, g, { y: -0.9, z: 0.02, rx: HP2 }, 6, 22);
      A.sph(0.22, d0, { y: -1.12, z: 0.04, sx: 1.05, sy: 0.8, sz: 0.85, c2: d1 }); for (let i = -1; i <= 2; i++) { const x = (i - 0.5) * 0.12; A.root([[x, -1.18, 0.12], [x * 1.1, -1.32, 0.2], [x * 1.05, -1.42, 0.14]], 0.058, 0.045, d0, { m: 'hide', c2: d1 }, 8, 5); spikeOn(A, 0.045, hn, [x * 1.05, -1.4, 0.15], [x * 0.95, -1.58, 0.02], { c2: hn2, m: 'bone' }, 7); } }
    glows.push(['hips', new THREE.OctahedronGeometry(0.26, 0), c, 0, 0.5, 0.7, 1.5, 2.2], ['head', new THREE.SphereGeometry(0.05, 12, 8).scale(1.3, 0.6, 0.5).rotateZ(0.3), c, 0.12, 0.035, 0.285, 1, 0.5], ['head', new THREE.SphereGeometry(0.05, 12, 8).scale(1.3, 0.6, 0.5).rotateZ(-0.3), c, -0.12, 0.035, 0.285, 1, 0.5],
      ['hips', new THREE.OctahedronGeometry(0.17, 0), c, 0.45, 1.05, -0.35, 1.9, 0], ['hips', new THREE.OctahedronGeometry(0.2, 0), c, -0.4, 1.1, -0.3, 2.0, 0]);
  }
  PB.base = null; for (const k in P) B[k].add(P[k].mesh(GX.mat.vcFlat));
  for (const [bn, geo, hex, x, y, z, sy, hs] of glows) { const cut = geo.type === 'OctahedronGeometry', m = new THREE.Mesh(cut ? gemGeo(geo.parameters.radius * 1.12, (Math.abs(x) * 100 | 0) % 9 + 1) : geo, cut ? crystalMat(hex) : glowMat(hex)); m.position.set(x, y, z); m.scale.y = sy; B[bn].add(m); if (hs) { const h = halo(hex, hs, 0.6); h.position.set(x, y, z); B[bn].add(h); } }
  return root;
}

/* ---------- structures ---------- */
function crystalMat(hex, ghost) {
  const k = (ghost ? 'cg' : 'c') + hex; return GX.mat[k] || (GX.mat[k] = gemMat({ color: lin(hex), emissive: lin(hex), transparent: !!ghost, opacity: ghost ? 0.3 : 1, depthWrite: !ghost }));
}
const STONE = { st: '#7c7e76', st2: '#96968a', dk: '#4c5154' };       // what the towers and shrines are built of: a pale stone, a paler one for what is cut fine, a dark one underfoot
const PLATE_Y = [1.44, 1.74, 2.04, 2.34];       // gold plating: four bands up a turret's shaft, the topmost the first to go
function plateMats() { const T = artTex('plate', '#c8922e'); return [propMat('plate', T), propMat('plate', T, { ghost: 1 })]; }
function plateGeo(w) {       // one band: a ring of it down and out, a lip under it; the picture goes five times round
  const row = [[0.125, w - 0.02, 0], [0.11, w + 0.012, 0.07], [0.0, w + 0.03, 0.5], [-0.095, w + 0.066, 0.92], [-0.118, w + 0.062, 1], [-0.118, w - 0.03, 0.96]], N = 40, pos = [], uv = [], ix = []; for (let j = 0; j <= N; j++) for (const [y, r, v] of row) { const a = j / N * TAU; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(j / N * 5, v); }
  const n = row.length; for (let j = 0; j < N; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); { const q = g.attributes.normal; for (let i = 0; i < n; i++) { const e = N * n + i, x = q.getX(i) + q.getX(e), y = q.getY(i) + q.getY(e), z = q.getZ(i) + q.getZ(e), l = Math.hypot(x, y, z) || 1; for (const k of [i, e]) q.setXYZ(k, x / l, y / l, z / l); } } return g;
}
function platesOn(root, wide) {       // the gold plating a turret wears at first: a band to each of PLATE_Y
  const pl = bone('plates', 0, 0, 0, root); pl.visible = false;       // shown by animStructure, as many as the turret still wears
  if (wide) {       // (painted, for a painted turret: scales of gold, each band flared out over the one below it)
    const g = plateGeo(wide); PLATE_Y.forEach((y, i) => { const m = new THREE.Mesh(g, plateMats()[0]); m.position.y = y; m.rotation.y = i * 0.21; m.name = 'plate' + i; m.receiveShadow = false; pl.add(m); }); return;
  }
  PLATE_Y.forEach((y, i) => {
    const r = (wide || 0.56 - (y - 0.55) / 2.3 * 0.16) + 0.05, q = new PB();
    q.cyl(r - 0.008, r + 0.012, 0.25, '#dc9f28', { c2: '#ffd766', sh: 0.85 }, 20).cyl(r + 0.03, r + 0.03, 0.04, '#ffe9a3', { y: 0.127 }, 20).cyl(r + 0.036, r + 0.036, 0.04, '#c08a22', { y: -0.127 }, 20);
    for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + 0.3927 + (i % 2) * 0.7854, d = r * 0.924 + 0.022; q.oct(0.07, '#fff3c8', { x: Math.cos(a) * d, z: Math.sin(a) * d, sy: 1.3, ry: -a }); }
    const m = q.mesh(GX.mat.gold); m.position.y = y; m.name = 'plate' + i; m.receiveShadow = false; pl.add(m);
  });
}
/* A painted tower or shrine (figures/props/keep.py, art/keep0.prop for the allies; the same in the paint of keep1.webp for the foes): standing, fallen, and the crystal
   over it. KEEP: the two files, once they are here. */
const KEEP = [null, null];
function keepWant() {
  if (KEEP[0]) return; const here = (i, P) => { KEEP[i] = P; if (V.structs) { for (const v of V.structs.values()) V.ug.remove(v.o); V.structs.clear(); } };
  artProps('keep0').then(P => { if (!P) return; here(0, P); if (typeof scvShards === 'function') scvShards(); fxShards(); const t = artTex('keep1', '#8a9094', { clamp: 1, then: () => here(1, { geo: P.geo, tex: t }) }); });
}
function keepOf(team) { const i = teamHex(team) === PAL.blue ? 0 : 1; return KEEP[i] ? { P: KEEP[i], i } : null; }
function buildKeep(K, big, hex) {
  const root = new THREE.Group(), M = propMat('keep' + K.i, K.P.tex, { lit: 1 }), Q = propMat('keep' + K.i, K.P.tex, { lit: 1, ghost: 1 }), mk = (n, name, to) => { const m = new THREE.Mesh(K.P.geo[n], M); m.name = name; m.userData.two = 1; m.castShadow = true; to.add(m); return m; }, k = big ? 'c' : 't';
  const tower = mk(k + '0', 'tower', root); tower.receiveShadow = true; const rub = mk(k + '1', 'rubble', root); rub.visible = false; rub.receiveShadow = true; if (!big) platesOn(root, 0.62);
  const cr = bone('crystal', 0, big ? 2.75 : 4.05, 0, root); mk(k + '2', 'gem', cr); if (big) { const orbit = bone('orbit', 0, 0, 0, cr); for (let i = 0; i < 3; i++) { const m = mk('c3', '', orbit); m.position.set(Math.cos(i * 2.094) * 1.2, Math.sin(i * 2.4) * 0.3, Math.sin(i * 2.094) * 1.2); } }
  const h = halo(hex, big ? 4.2 : 2.4, big ? 0.36 : 0.5); h.name = 'halo'; cr.add(h); root.userData.keep = [M, Q]; return root;
}
function buildTurret(team) {
  const tc = teamHex(team), { st, st2, dk } = STONE, gd = '#c9962e', iron = '#4b525b', root = new THREE.Group(), pb = new PB(), rAt = y => 0.545 - (y - 0.55) / 2.3 * 0.155;
  pb.course(0.09, 0.95, 0.2, 18, 0.34, dk, 1).cyl(0.8, 0.8, 0.18, '#3b3e42', { y: 0.09, m: 'cut' }).course(0.28, 0.8, 0.2, 16, 0.3, st, 2).cyl(0.7, 0.7, 0.36, '#45484c', { y: 0.19, m: 'cut' });
  pb.tor(0.665, 0.03, gd, { y: 0.39, rx: HP2 }, 5, 26).cyl(0.36, 0.5, 2.4, '#4a4c4f', { y: 1.6, m: 'cut' });       // (the dark of the mortar, behind the blocks)
  for (let i = 0; i < 10; i++) { const y = 0.52 + i * 0.234; pb.course(y, rAt(y), 0.234, 12, 0.13, i % 4 === 3 ? st2 : st, i + 3); }
  for (const [y, h] of [[1.2, 0.085], [2.22, 0.075]]) { const r = rAt(y) + 0.012; pb.cyl(r, r + 0.008, h, shade(tc, -0.12), { y, m: 'shell', sh: 1 }, 30).tor(r + 0.004, 0.014, gd, { y: y + h / 2, rx: HP2 }, 5, 24).tor(r + 0.01, 0.014, gd, { y: y - h / 2, rx: HP2 }, 5, 24); }       // bands of enamel in the side's colour, edged in gold
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + 0.785, s = Math.sin(a), c = Math.cos(a), e = i / 4 * TAU, es = Math.sin(e), ec = Math.cos(e);       // piers at the corners, a banner on each face between them
    pb.loft([[0.3, 0.14, 0.2, 0.0, 6], [0.62, 0.135, 0.19, -0.01, 6], [0.66, 0.12, 0.17, -0.02, 6], [1.0, 0.105, 0.13, -0.07, 6], [1.24, 0.09, 0.05, -0.13, 6]], st2, { x: s * 0.66, z: c * 0.66, ry: a, m: 'cut', sh: 0.8 }, 16, 1).box(0.3, 0.07, 0.42, dk, { x: s * 0.67, y: 0.4, z: c * 0.67, ry: a, m: 'cut' }).box(0.16, 0.05, 0.035, gd, { x: s * 0.835, y: 0.58, z: c * 0.835, ry: a });
    pb.gem(0.05, shade(tc, 0.3), { x: s * 0.83, y: 0.78, z: c * 0.83, sy: 1.5, sz: 0.6, ry: a }, i + 1);
    pb.box(0.12, 0.36, 0.06, st2, { x: s * (rAt(1.75) + 0.005), y: 1.76, z: c * (rAt(1.75) + 0.005), ry: a, m: 'cut' }).box(0.05, 0.24, 0.03, '#17191d', { x: s * (rAt(1.75) + 0.03), y: 1.76, z: c * (rAt(1.75) + 0.03), ry: a, m: 'plain' });       // (an arrow slit)
    const r = rAt(2.2) + 0.085; pb.add(clothGeo(0.27, 0.82, 0.014), tc, { x: es * r, y: 2.1, z: ec * r, ry: e, rx: 0, c2: shade(tc, -0.2), sh: 0.8, m: 'cloth' }).cyl(0.018, 0.018, 0.36, gd, { x: es * r, y: 2.52, z: ec * r, ry: e, rz: HP2 }, 8).box(0.27, 0.03, 0.03, gd, { x: es * r, y: 1.7, z: ec * r, ry: e });
    pb.oct(0.07, '#f4ead0', { x: es * (r + 0.02), y: 2.14, z: ec * (r + 0.02), ry: e, sz: 0.25, sy: 1.5, m: 'gold' });
  }
  // the head of it: corbels, a walk, merlons, and four claws of iron and gold about the crystal
  pb.cyl(0.6, 0.42, 0.24, st, { y: 2.93, m: 'cut', sh: 0.65 }, 30); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; pb.box(0.085, 0.2, 0.2, st2, { x: Math.sin(a) * 0.53, y: 2.9, z: Math.cos(a) * 0.53, ry: a, rx: 0.42, m: 'cut' }); }
  pb.course(3.1, 0.665, 0.1, 16, 0.24, st2, 21).cyl(0.5, 0.5, 0.1, '#5d6167', { y: 3.09, m: 'cut' }, 26).tor(0.662, 0.022, gd, { y: 3.155, rx: HP2 }, 5, 26);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39, x = Math.sin(a) * 0.575, z = Math.cos(a) * 0.575; pb.box(0.23, 0.24, 0.14, st, { x, y: 3.27, z, ry: a, m: 'cut' }).box(0.26, 0.06, 0.18, st2, { x, y: 3.41, z, ry: a, m: 'cut' }); }
  pb.cyl(0.24, 0.34, 0.14, iron, { y: 3.2 }, 20).tor(0.25, 0.022, gd, { y: 3.27, rx: HP2 }, 5, 20);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, s = Math.sin(a), c = Math.cos(a); pb.root([[s * 0.22, 3.2, c * 0.22], [s * 0.4, 3.42, c * 0.4], [s * 0.44, 3.72, c * 0.44], [s * 0.33, 3.98, c * 0.33]], 0.045, 0.008, iron, { m: 'iron' }, 8, 8).tor(0.043, 0.012, gd, { x: s * 0.41, y: 3.46, z: c * 0.41, rx: HP2 }, 5, 12); }
  const tower = pb.mesh(GX.mat.vc); tower.name = 'tower'; tower.receiveShadow = false; root.add(tower);
  platesOn(root);
  const cr = bone('crystal', 0, 4.05, 0, root);
  const gem = new THREE.Mesh(gemGeo(0.34, 3), crystalMat(shade(tc, 0.15))); gem.scale.set(1, 1.7, 1); gem.castShadow = true; gem.name = 'gem'; gem.userData.hex = shade(tc, 0.15); cr.add(gem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 8, 44), glowMat(shade(tc, 0.3))); ring.rotation.x = HP2; ring.position.y = -0.5; ring.name = 'ring'; cr.add(ring);
  const h = halo(tc, 2.4, 0.6); h.name = 'halo'; cr.add(h);
  // rubble shown once the turret has fallen
  const rb = new PB(); rb.course(0.09, 0.95, 0.2, 18, 0.34, dk, 1).cyl(0.8, 0.8, 0.18, '#3b3e42', { y: 0.09, m: 'cut' }); [[-0.3, -0.06, 0.34, 0.6], [0.2, -0.1, 0.4, 0.7], [0.45, 0.2, 0.26, 0.6], [-0.1, 0.3, 0.3, 0.5], [-0.55, 0.3, 0.2, 0.6]].forEach(([x, z, r, sy], i) => rb.rock(r, st, { x, y: 0.16 + r * sy * 0.5, z, sy, ry: x * 9, c2: st2 }, i + 1));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.35 + (i % 4) * 0.2; rb.box(0.27, 0.21, 0.15, i % 3 ? st : st2, { x: Math.sin(a) * d, y: 0.25 + (i % 3) * 0.05, z: Math.cos(a) * d, rx: i * 1.3, ry: a, rz: i * 0.7, m: 'cut' }); } rb.course(0.42, 0.5, 0.23, 12, 0.13, st, 4, { rz: 0.16 });
  const rub = rb.mesh(GX.mat.vcFlat); rub.name = 'rubble'; rub.visible = false; root.add(rub);
  return root;
}
function buildCrystal(team) {
  const tc = teamHex(team), { st, st2, dk } = STONE, gd = '#c9962e', root = new THREE.Group(), pb = new PB();
  pb.course(0.1, 1.5, 0.22, 30, 0.4, dk, 1).cyl(1.3, 1.3, 0.2, '#3b3e42', { y: 0.1, m: 'cut' }, 40).course(0.3, 1.24, 0.2, 24, 0.36, st, 2).cyl(1.0, 1.0, 0.2, '#4a4c4f', { y: 0.28, m: 'cut' }, 40).course(0.48, 0.98, 0.18, 20, 0.3, st2, 3).cyl(0.78, 0.78, 0.2, '#3a4048', { y: 0.46, m: 'cut' }, 36);
  pb.tor(1.235, 0.026, gd, { y: 0.4, rx: HP2 }, 6, 56).tor(0.97, 0.026, gd, { y: 0.57, rx: HP2 }, 6, 48).cyl(0.7, 0.72, 0.07, shade(tc, -0.35), { y: 0.57, m: 'shell' }, 40).tor(0.7, 0.03, gd, { y: 0.6, rx: HP2 }, 6, 44);
  for (let i = 0; i < 4; i++) {       // four horns of stone that lean in over it, banded in gold, each ending in a crystal
    const a = i / 4 * TAU + 0.785, s = Math.sin(a), c = Math.cos(a), at = (d, y) => [s * d, y, c * d];
    pb.box(0.5, 0.34, 0.5, dk, { x: s * 1.12, y: 0.5, z: c * 1.12, ry: a, m: 'cut' }).box(0.42, 0.16, 0.42, st2, { x: s * 1.12, y: 0.74, z: c * 1.12, ry: a, m: 'cut' });
    pb.root([at(1.12, 0.74), at(1.3, 1.25), at(1.26, 1.85), at(1.02, 2.4), at(0.66, 2.78)], 0.2, 0.05, st, { m: 'cut', c2: st2, sh: 0.8 }, 14, 16);
    for (const [d, y, r, t] of [[1.17, 0.9, 0.2, -0.3], [1.285, 1.5, 0.165, 0.0], [1.13, 2.19, 0.115, 0.6]]) pb.add(new THREE.TorusGeometry(r, 0.026, 7, 26).rotateX(HP2), gd, { x: s * d, y, z: c * d, rx: -t * c, rz: t * s, m: 'gold' });
    pb.gem(0.1, shade(tc, 0.3), { x: s * 1.45, y: 1.5, z: c * 1.45, sy: 1.6 }, i + 1);
  }
  const base = pb.mesh(GX.mat.vc); base.name = 'tower'; root.add(base);
  const cr = bone('crystal', 0, 2.75, 0, root);
  const gem = new THREE.Mesh(gemGeo(0.62, 5), crystalMat(shade(tc, 0.1))); gem.scale.set(1, 2.1, 1); gem.castShadow = true; gem.name = 'gem'; gem.userData.hex = shade(tc, 0.1); cr.add(gem);
  { const q = new PB(); for (const [a, d, r, h, l] of [[0.3, 0.42, 0.13, 2.6, 0.35], [1.4, 0.36, 0.1, 2.4, 0.3], [2.5, 0.45, 0.12, 2.2, 0.45], [3.6, 0.4, 0.14, 2.7, 0.3], [4.7, 0.44, 0.1, 2.3, 0.42], [5.6, 0.36, 0.11, 2.8, 0.25]]) q.add(gemGeo(r, a * 10 | 0), shade(tc, 0.12), { x: Math.sin(a) * d, y: -2.1 + r * h * 0.6, z: Math.cos(a) * d, sy: h, rx: Math.cos(a) * l, rz: -Math.sin(a) * l, sh: 0.55, c2: shade(tc, 0.4) }); cr.add(new THREE.Mesh(q.geo(), GX.mat.gemv)); }       // young crystals about its foot
  const orbit = bone('orbit', 0, 0, 0, cr);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(gemGeo(0.14, i + 7), crystalMat(shade(tc, 0.3))); m.scale.y = 1.9; m.position.set(Math.cos(i * 2.094) * 1.05, Math.sin(i * 2.4) * 0.3, Math.sin(i * 2.094) * 1.05); orbit.add(m); }
  const h = halo(tc, 4.2, 0.4); h.name = 'halo'; cr.add(h);
  const rb = new PB(); rb.course(0.1, 1.5, 0.22, 30, 0.4, dk, 1).cyl(1.3, 1.3, 0.2, '#3b3e42', { y: 0.1, m: 'cut' }, 40).course(0.3, 1.24, 0.2, 24, 0.36, st, 2).cyl(1.0, 1.0, 0.2, '#4a4c4f', { y: 0.28, m: 'cut' }, 40);
  rb.gem(0.42, shade(tc, -0.4), { y: 0.8, sy: 1.5, rz: 0.1 }, 5).gem(0.26, shade(tc, -0.3), { x: 0.4, y: 0.68, sy: 1.6, rz: -0.5 }, 2).gem(0.24, shade(tc, -0.45), { x: -0.4, y: 0.62, sy: 1.6, rz: 0.6 }, 3);
  for (const [x, z, r] of [[-1.5, 0.3, 0.2], [-0.9, 1.3, 0.14], [1.4, 0.8, 0.22], [1.8, -0.4, 0.13], [0.4, 1.7, 0.16], [-1.9, -0.9, 0.12]]) rb.gem(r, shade(tc, -0.15), { x, y: r * 0.6, z, sy: 1.6, rz: x, rx: z }, 4);
  [[0.9, 0.7, 0.26], [-0.8, -0.7, 0.3], [0.8, -0.9, 0.22]].forEach(([x, z, r], i) => rb.rock(r, st, { x, y: 0.4 + r * 0.4, z, c2: st2 }, i + 2));
  const rub = rb.mesh(GX.mat.vcFlat); rub.name = 'rubble'; rub.visible = false; root.add(rub);
  return root;
}

function lordHat(root) {       // the season: a Santa hat between the painted lord's horns, its tip flopped over to one side
  const hd = root.getObjectByName('head'); if (!FESTIVE || WORLD.gloom || !hd || !root.getObjectByName('skinned')) return root; const P = new PB();
  P.tor(0.27, 0.085, '#f7f4ee', { y: 0.2, rx: HP2, sh: 0.9, m: 'fur' }, 10, 28).loft([[0.2, 0.255, 0.255], [0.42, 0.2, 0.2, -0.02], [0.62, 0.13, 0.13, -0.08], [0.74, 0.085, 0.085, -0.17], [0.73, 0.06, 0.06, -0.3], [0.64, 0.03, 0.03, -0.42]], '#c9222a', { c2: '#ef4a4a', sh: 0.8, m: 'cloth' }, 24).sph(0.1, '#f7f4ee', { x: -0.44, y: 0.6, sh: 0.9, m: 'fur' }, 14, 10);
  const m = P.mesh(GX.mat.vc); m.castShadow = true; m.scale.setScalar(0.74); m.position.set(0.03, 0.10, -0.15); m.rotation.x = -0.42; hd.add(m); return root;       // (set back on the crown: from above, too, the face is to be seen under it)
}
/* ---------- instancing from templates ---------- */
function unitTemplate(key, make) { return TPL.unit[key] || (TPL.unit[key] = make()); }
/* A Gilded Ward: what a Gildback leaves on the bank of its pit for the side that killed it. Its shell stood on end on its own six legs,
   drawn in under it, split down the middle, and in the split an eye of light in the side's colour that looks slowly about it, a ring
   turning round it. (Three blows break it: each takes a piece of the shell off: nk0 to nk2.) */
function buildWard(team) {
  const tc = teamHex(team), root = new THREE.Group(), body = bone('body', 0, 0, 0, root), B = { body }, P = {}, nb = (n, x, y, z, p) => (B[n] = bone(n, x, y, z, p)), pb = n => P[n] || (P[n] = new PB()), g = '#c08a22', g2 = '#ffd766', dk = '#3a2c1a';
  nb('hips', 0, 0, 0, body); const H = pb('hips'); H.cyl(0.24, 0.32, 0.12, dk, { y: 0.06, c2: '#5a4428' }, 9).cyl(0.2, 0.23, 0.07, g, { y: 0.15, c2: g2 }, 9);
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, x = Math.cos(a), z = Math.sin(a); limbOn(H, 0.045, 0.055, dk, [x * 0.16, 0.16, z * 0.16], [x * 0.42, 0.26, z * 0.42], null, 5); spikeOn(H, 0.045, dk, [x * 0.42, 0.26, z * 0.42], [x * 0.5, 0.0, z * 0.5], { c2: g }, 4); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + HP2 + Math.PI / 3, x = Math.cos(a), z = Math.sin(a), n = 'nk' + i; nb(n, 0, 0.18, 0, B.hips);       // three leaves of the shell, standing round the eye and leaning out from it at the top
    pb(n).cone(0.21, 0.92, g, { x: x * 0.2, y: 0.42, z: z * 0.2, rx: z * 0.16, rz: -x * 0.16, c2: g2, sh: 0.6 }, 5).oct(0.075, '#ffe9a3', { x: x * 0.38, y: 0.3, z: z * 0.38, sy: 1.6, c2: '#fff6d0' }).box(0.03, 0.5, 0.03, dk, { x: x * 0.33, y: 0.45, z: z * 0.33, rx: z * 0.3, rz: -x * 0.3 }); }
  for (const k in P) B[k].add(P[k].mesh(GX.mat.vc));
  nb('eye', 0, 1.02, 0, body); const e = new THREE.Mesh(gemGeo(0.19, 4), crystalMat(shade(tc, 0.2))), pu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glowMat('#ffffff')), h = halo(tc, 1.5, 0.75); e.scale.y = 1.35; pu.position.z = 0.15; pu.scale.z = 0.5; B.eye.add(e); B.eye.add(pu); B.eye.add(h);
  nb('ring', 0, 1.02, 0, body); const r = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.015, 7, 40), glowMat(g2)); r.rotation.x = HP2; B.ring.add(r); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), glowMat(tc)), a = i / 3 * TAU; q.position.set(Math.cos(a) * 0.31, 0, Math.sin(a) * 0.31); B.ring.add(q); }
  return root;
}
function wardStep(v, u, t) {
  const B = v.b, n = clamp(Math.ceil(u.hp), 0, 3), hit = v.wn != null && n < v.wn; if (hit) v.wk = t; v.wn = n; const j = v.wk != null ? Math.max(0, 1 - (t - v.wk) / 0.35) : 0, up = smooth(Math.min(1, ((u.life0 || 120) - (u.life == null ? 0 : u.life)) / 0.45));
  for (let i = 0; i < 3; i++) if (B['nk' + i].visible !== i < n) { B['nk' + i].visible = i < n; B['nk' + i].scale.setScalar(i < n ? 1 : 0.001); }       // (what is painted is one skin: a leaf of it is put away by drawing its bone in)
  B.body.position.set(Math.sin(t * 70) * 0.05 * j, (up - 1) * 1.1, 0); B.body.rotation.z = Math.sin(t * 55) * 0.09 * j;
  const low = u.life < 10 ? 0.6 + 0.4 * Math.sin(t * 9) : 1; B.eye.position.y = 1.02 + Math.sin(t * 1.8 + v.seed) * 0.05; B.eye.rotation.y = Math.sin(t * 0.55 + v.seed) * 2.6; B.eye.scale.setScalar(low * (1 + 0.5 * j)); B.ring.rotation.set(Math.sin(t * 0.9) * 0.25, t * 1.3, Math.cos(t * 0.7) * 0.25); B.ring.position.y = B.eye.position.y;
}
function unitInstance(u) {
  let tpl, v = { kind: u.kind, walk: 0, runK: 0, seed: Math.random() * 9, clipT: 9, clipDur: 0.4, lastAtk: 0, face: null, deadT: 0 };
  const sw = (WORLD.swap ? 's' : '') + (V.q === 0 ? 'l' : ''), got = n => thingOf(n) ? 'p' : '', mate = teamHex(u.team) === PAL.blue, side = mate ? { team: '#2b5c9c', glow: '#62d2ff' } : { team: '#8a2a2e', glow: '#ff9a3c' };       // (a team's things are kept in both colours: which one is the allies' depends on who is looking)
  if (u.kind === 'minion') {
    const md = u.mdl && u.mdl !== 'lord' && u.mdl !== 'melee' && u.mdl !== 'ranged' && u.mdl !== 'siege' ? u.mdl : null;       // Wave Defense: a foe in the shape of one of the creatures of the woods (v.mob: it moves as they do)
    if (md) { const tk = md === 'turtle' ? 2 : null; const mn = md === 'turtle' ? 'turtle2' : md === 'crimson' ? 'azure' : md; tpl = unitTemplate('wd' + md + got(mn), () => thingDress(buildMonster(md, null, tk), mn, md === 'crimson' ? 'c' : '', md === 'crimson' ? CRIMSON : null)); v.sub = md; v.mob = 1; v.top = tk != null ? 4.3 : MOB_TOP[md]; }
    else if (u.mtype === 'lord') { tpl = unitTemplate('lord' + u.team + sw + (WORLD.gloom ? 'g' : '') + got('lord'), () => lordHat(thingDress(buildMonster('lord', teamHex(u.team)), 'lord', mate ? 'a' : 'e', { glow: teamHex(u.team) }))); v.sub = 'lord'; v.top = 3.5; }
    else { tpl = unitTemplate(u.mtype + u.team + sw + got(u.mtype), () => thingDress(buildMinion(u.mtype, u.team), u.mtype, mate ? 'a' : 'e', side)); v.sub = u.mtype; v.top = u.mtype === 'siege' ? 1.15 : 1.3; }
  } else if (u.kind === 'monster') { const tk = u.mtype === 'turtle' && u.tk != null ? u.tk : null; const mn = u.mtype === 'turtle' ? 'turtle' + (tk == null ? 1 : tk) : u.mtype === 'crimson' ? 'azure' : u.mtype; tpl = unitTemplate('m' + u.mtype + (tk == null ? '' : tk) + got(mn), () => { const o = thingDress(buildMonster(u.mtype, null, tk), mn, u.mtype === 'crimson' ? 'c' : '', u.mtype === 'crimson' ? CRIMSON : null); return u.mtype === 'lord' ? lordHat(o) : o; }); v.sub = u.mtype; v.top = tk != null ? [3.9, 4.1, 4.3, 5.6][tk] : u.mtype === 'turtle' ? 1.6 : u.mtype === 'lord' ? 3.5 : MOB_TOP[u.mtype]; }
  else if (u.kind === 'turret') { const K = keepOf(u.team); tpl = unitTemplate('t' + u.team + sw + (K ? 'p' : ''), () => K ? buildKeep(K, false, teamHex(u.team)) : buildTurret(u.team)); v.top = 4.75; }
  else if (u.kind === 'ward') { tpl = unitTemplate('w' + u.team + sw + got('ward'), () => thingDress(buildWard(u.team), 'ward', mate ? 'a' : 'e', { glow: teamHex(u.team) })); v.top = 1.55; }
  else { const K = keepOf(u.team); tpl = unitTemplate('c' + u.team + sw + (K ? 'p' : ''), () => K ? buildKeep(K, true, teamHex(u.team)) : buildCrystal(u.team)); v.top = 5.3; }
  v.o = figClone(tpl); v.b = bonesOf(v.o); v.painted = !!tpl.userData.painted; v.keep = tpl.userData.keep || null;
  v.o.traverse(x => { if (x.isMesh && !x.userData.line) x.castShadow = true; });
  return v;
}

/* ---------- animation ---------- */
const STANCE = {   // idle arm pose: [armL.x, foreL.x, armL.z, armR.x, foreR.x, armR.z]
  slash: [0.08, -0.35, 0.14, -0.45, -0.95, -0.12],
  smash: [-0.75, -0.85, 0.05, -0.4, -1.0, -0.12],
  smash2: [-0.72, -0.78, -0.3, -0.6, -0.9, 0.22],
  dual: [-0.3, -1.1, 0.16, -0.3, -1.1, -0.16],
  fans: [-0.15, -1.25, 0.5, -0.15, -1.25, -0.5],
  reap: [0.2, -0.3, 0.62, 0.2, -0.3, -0.62],
  cast: [0.08, -0.3, 0.14, -0.35, -1.15, -0.1],
  claw: [-0.2, -1.0, 0.45, -0.2, -1.0, -0.45],       // Kiri's Abyssal Assassin: her arms out wide and low, the blades down them hanging point-outward
  orb: [0.05, -0.4, 0.2, -0.55, -0.7, -0.2],
  bow: [-0.4, -0.55, 0.12, 0.06, -0.35, -0.12],
  hurl: [0.1, -0.5, 0.18, -0.3, -0.85, -0.16],
  brawl: [-0.5, -1.55, 0.2, -0.5, -1.55, -0.2],       // fists up before his chin
  long: [0.08, -0.35, 0.14, -0.45, -0.95, -0.12],       // (what Odile's arms do with only one hand on her sword: thrown, stunned, fallen. Otherwise the sword leads them: longStep)
  stitch: [-0.5, -1.45, -0.18, -0.42, -0.95, -0.06],       // Senka: the bodkin held out low before him, his other hand up by his chest as if it had the thread
  rifle: [-1.02, -0.36, -0.6, -0.5, -0.83, -0.05],       // the long gun at the low ready: in the right hand, the left under its fore-end
  fold: [-0.3, -0.95, 0.34, -0.2, -0.45, -0.3],       // Hana: the shears held up before her in her left hand, the great blade low at her right side, its point down and back
  chrono: [-0.38, -1.12, 0.1, -0.2, -0.7, -0.2],       // Sari: her staff upright in her left hand, the gauntlet held a little before her, half closed
  weave: [-0.7, -0.95, -0.12, -0.3, -1.1, -0.18],       // Caelen: his crystal hand held up before him, open; the lance upright at his right side
  cannon: [-0.95, -0.5, -0.55, 0.5, -1.94, -0.5],       // Vance: the cannon at his hip and across him, his right hand at its grip (his left is put under its barrels wherever they are: animHero)
  glaive: [-0.84, -1.01, -0.63, -0.42, -0.78, 0.15],       // Zephyrus: the glaive across his body in both hands, its upper blade over his left shoulder: the right hand low before his hip, the left higher on the shaft
  tide: [-0.3, -0.62, 0.52, -0.5, -0.85, -0.4],       // Nerith: her arms adrift, a little out from her sides, the bell held up in the right
  zflick: [0.05, -0.42, 0.2, 0.05, -0.45, -0.2],       // Zarek: his hands empty and a little out from his sides, ready
  cane: [-0.42, -1.28, 0.3, -0.3, -0.82, -0.24],       // Ravel: his left hand held up before him, the fingers a little spread, as if something hung from them; the cane upright at his right
  falcon: [-0.32, -1.12, 0.62, -0.05, -0.34, -0.17],       // Sable: her left arm held out before her for a hawk to sit on, the rifle down at her side in her right hand
  maul: [0.1, -0.3, 0.6, 0.1, -0.3, -0.6],       // Golgoth: his long arms hanging well out from his sides, the claws over the ground (drawn back a little at the shoulder against the stoop of him, which would carry them out before him)
};
/* the colours of Caelen's stained glass: his shards, the pane in his coat, his mirrors and his storm are made of these */
const GLASS_C = ['#ff8fb0', '#ffd76a', '#6fe6d6', '#b48cff', '#7ab8ff'];       // his five colours as light,
const GLASS_D = ['#ff4f8b', '#ffbe1f', '#16cfb2', '#9a5cff', '#3d8bff'];       // and as glass a thing is made of (deeper: a pale colour is lost on bright ground)
/* how Zephyrus' glaive lies in his right hand, as turns of it about the grip (x, then z): across his body, for that stance; and
   upright, for the arm he rests on it with when he stands idle */
const GLAIVE_X = 1.448, GLAIVE_Z = -0.929, GLAIVE_UP_X = 1.413, GLAIVE_UP_Z = 0.619;
/* Vance and his cannon. He stands side-on behind it, his left shoulder leading. hy: how far his hips are turned so, standing (hyA:
   firing; hyS: at anchor), and tw: his chest on top of that (twR: running, when his hips face the way he goes). psi, wy: how far
   the forearm that holds the cannon is turned in at the shoulder, and the cannon in that hand, so that it lies across him. aim:
   how far in all he has to be turned for the cannon to point where he faces (aimS: with its barrels up, at anchor). grip: where
   on the cannon his left hand goes, in the cannon's own frame, and valve: where it goes to give the valve a turn; sh: how far
   that shoulder is brought in and forward to reach */
const VN = { hy: -0.25, hyA: -0.5, hyS: -0.42, tw: 0.2, twR: 0.4, psi: 0.5, wy: 0.2, aim: 0.84, aimS: 1.0, grip: [0.092, -0.06, 0.43], valve: [0, 0.215, 0.26], sh: [0.01, 0.05] };
const _vnM = new THREE.Matrix4(), _vnV = new THREE.Vector3();
/* Sorrel holds her long gun in both hands. Her arms are posed as ever, and the gun points where that pose has it; but she stands
   to it with her left shoulder leading (SR_TW: her chest turned so, which the gun is turned back from, so that it still points the
   way she faces), and the gun is moved (no further than it has to be) until her left hand can reach under its fore-end as well as
   her right its grip, with the stock and her right hand kept out of her body; then her right arm is put where the grip now is (the
   hand turned so the gun points as it should) and her left on the fore-end. Not while her left hand has work of its own (a grenade
   lobbed: clip 1; the cape drawn across her face: clip 0; her cap pushed up, standing idle: I), nor when she is thrown, held,
   dashing, called home or has fallen. SR_GRIP: where on the gun her left hand goes, in the gun's own frame; SR_REACH: how far from
   each shoulder a hand is let go (short of a straight arm); SR_STOCK: points along the stock back from her right hand, kept SR_BODY
   from her spine unless they are above her shoulders (SR_OVER). v.srK: her arms as the pose had them, put back before the next
   pose (as Vance's left is); v.srH: how her right hand sits on her wrist. */
const SR_TW = 0.55, SR_GRIP = [0, -0.045, 0.3], SR_REACH = 0.47, SR_STOCK = [[0, -0.035, -0.42], [0, -0.035, -0.28], [0, -0.035, -0.14], [0, -0.02, 0]], SR_BODY = 0.2, SR_OVER = 0.6;
const _srM = new THREE.Matrix4(), _srA = new THREE.Vector3(), _srB = new THREE.Vector3(), _srH = new THREE.Vector3(), _srT = new THREE.Vector3(), _srD = new THREE.Vector3(), _srQ = new THREE.Quaternion(), _srQ2 = new THREE.Quaternion(), _srR = new THREE.Quaternion(), _srY = new THREE.Vector3(0, 1, 0);
function srGrip(v, B, s, C, cu, I, dt) {
  const free = !!s.stun || s.air > 0 || s.dead > 0 || s.recall > 0 || s.dash || s.leap || (!!C && (v.clipX === 0 || v.clipX === 1) && cu < 0.85);
  const gw = free ? 0 : 1 - I, g0 = v.srG == null ? 1 : v.srG, g = v.srG = Math.abs(gw - g0) < 0.004 ? gw : g0 + (gw - g0) * Math.min(1, dt * (gw > g0 ? 9 : 18));
  const K = v.srK || (v.srK = [0, 0, 0, 0, 0, 0]); K[0] = B.armL.rotation.x; K[1] = B.armL.rotation.z; K[2] = B.foreL.rotation.x; K[3] = B.armR.rotation.x; K[4] = B.armR.rotation.z; K[5] = B.foreR.rotation.x;
  if (!v.srH) v.srH = B.handR.quaternion.clone();
  B.handR.quaternion.copy(v.srH);
  if (g <= 0) return;
  _srR.setFromAxisAngle(_srY, SR_TW * g);       // (her chest is turned by -SR_TW * g: animHero)
  B.armR.updateMatrix(); B.foreR.updateMatrix(); B.handR.updateMatrix(); B.wpnR.updateMatrix();
  _srM.copy(B.armR.matrix).multiply(B.foreR.matrix).multiply(B.handR.matrix); _srH.setFromMatrixPosition(_srM).applyQuaternion(_srR);       // her right hand, as the pose has it,
  _srQ.copy(B.armR.quaternion).multiply(B.foreR.quaternion).multiply(B.handR.quaternion).premultiply(_srR);       // and which way it holds the gun
  _srM.multiply(B.wpnR.matrix); _srA.set(SR_GRIP[0], SR_GRIP[1], SR_GRIP[2]).applyMatrix4(_srM).applyQuaternion(_srR);       // the fore-end
  const L = B.armL.position, R = B.armR.position, P = v.srP || (v.srP = SR_STOCK.map(() => new THREE.Vector3())); _srT.set(0, 0, 0);
  for (let j = 0; j < P.length; j++) P[j].set(SR_STOCK[j][0], SR_STOCK[j][1], SR_STOCK[j][2]).applyMatrix4(_srM).applyQuaternion(_srR);
  for (let i = 0; i < 10; i++) {       // the least move of the gun that puts the fore-end in reach of her left shoulder and the grip of her right, with the stock out of her
    _srD.set(_srA.x + _srT.x - L.x, _srA.y + _srT.y - L.y, _srA.z + _srT.z - L.z); let d = _srD.length(); if (d > SR_REACH) _srT.addScaledVector(_srD, -(1 - SR_REACH / d));
    _srD.set(_srH.x + _srT.x - R.x, _srH.y + _srT.y - R.y, _srH.z + _srT.z - R.z); d = _srD.length(); if (d > SR_REACH) _srT.addScaledVector(_srD, -(1 - SR_REACH / d));
    for (const q of P) { const x = q.x + _srT.x, z = q.z + _srT.z, r = Math.hypot(x, z); if (q.y + _srT.y < SR_OVER && r < SR_BODY) { if (r < 1e-4) _srT.x -= SR_BODY; else { _srT.x += x * (SR_BODY / r - 1); _srT.z += z * (SR_BODY / r - 1); } } }
  }
  armReach(B.armR, B.foreR, _srH.x + _srT.x, _srH.y + _srT.y, _srH.z + _srT.z, -0.6, -0.75, -0.2, 0.27, g);
  _srQ2.copy(B.armR.quaternion).multiply(B.foreR.quaternion).invert().multiply(_srQ); B.handR.quaternion.slerp(_srQ2, g);       // (the gun points as it should)
  B.armR.updateMatrix(); B.foreR.updateMatrix(); B.handR.updateMatrix();
  _srM.copy(B.armR.matrix).multiply(B.foreR.matrix).multiply(B.handR.matrix).multiply(B.wpnR.matrix); _srB.set(SR_GRIP[0], SR_GRIP[1], SR_GRIP[2]).applyMatrix4(_srM);
  armReach(B.armL, B.foreL, _srB.x, _srB.y, _srB.z, 0.6, -0.75, -0.2, 0.28, g);
}
function tri(u, a, b, c) {       // stance -> wind-up -> strike (lands at 0.6) -> recover
  if (u < 0.42) return lerp(a, b, smooth(u / 0.42));
  if (u < 0.6) return lerp(b, c, smooth((u - 0.42) / 0.18));
  if (u < 0.72) return c;
  return lerp(c, a, smooth((u - 0.72) / 0.28));
}
/* Skill clips. Each channel is [time, value, time, value, ...] over the clip's 0..1 and is blended in and out on its own.
   hipY is an offset; spin and roll are whole turns of the body; hop is the peak lift in metres. */
const CLIPS = {
  rlift:   { d: 0.62, aLx: [0, -0.5, 0.2, -0.7, 0.44, -2.35, 1, -2.0], fLx: [0, -1.1, 0.2, -0.7, 0.44, -0.75, 1, -0.95], aLz: [0, 0.1, 0.44, 0.22, 1, 0.3], spRy: [0, 0.3, 0.2, 0.4, 0.44, -0.3, 1, -0.05], hipRx: [0, 0.16, 0.2, 0.22, 0.44, -0.14, 1, 0], headRx: [0, 0.1, 0.44, -0.24, 1, -0.05], aRx: [0, -0.4, 0.44, 0.2, 1, -0.2], aRz: [0, -0.3, 0.44, -0.55, 1, -0.3], hipY: [0, -0.06, 0.44, 0.03, 1, 0] },       // his left hand reached out low, closed on the threads, and drawn up over his head
  rswing:  { d: 0.55, aLx: [0, -2.3, 0.18, -2.45, 0.42, -1.05, 1, -0.7], fLx: [0, -0.8, 0.18, -0.9, 0.42, -0.1, 1, -0.7], aLz: [0, 0.7, 0.18, 0.95, 0.42, -0.65, 1, -0.1], spRy: [0, 0.4, 0.18, 0.55, 0.42, -0.6, 1, -0.05], hipRx: [0, -0.08, 0.42, 0.2, 1, 0.03], lLx: [0, 0, 0.42, -0.4, 1, 0], lRx: [0, 0, 0.42, 0.28, 1, 0], headRy: [0, 0.25, 0.42, -0.25, 1, 0] },       // and swept down across him, letting go
  rfray:   { d: 0.48, aLx: [0, -1.1, 0.2, -1.0, 0.38, -1.55, 1, -1.25], fLx: [0, -2.0, 0.2, -2.15, 0.38, -0.06, 1, -0.5], aLz: [0, -0.45, 0.2, -0.6, 0.38, 0.12, 1, 0.1], spRy: [0, 0.45, 0.2, 0.55, 0.38, -0.45, 1, -0.05], hipRx: [0, -0.06, 0.38, 0.2, 1, 0.03], headRy: [0, 0.18, 0.38, -0.12, 1, 0], lLx: [0, 0.08, 0.38, -0.36, 1, 0], lRx: [0, 0, 0.38, 0.24, 1, 0] },       // the fingers flicked out
  rtheft:  { d: 0.72, aLx: [0, -1.5, 0.22, -1.62, 0.5, -0.65, 1, -0.7], fLx: [0, -0.05, 0.22, 0, 0.5, -2.1, 1, -1.7], aLz: [0, 0.12, 0.22, 0.1, 0.5, -0.35, 1, -0.05], spRy: [0, -0.45, 0.22, -0.5, 0.5, 0.35, 1, 0.05], aRx: [0, -0.5, 0.5, -1.05, 1, -0.7], fRx: [0, -0.8, 0.5, -1.3], hipRx: [0, 0.2, 0.22, 0.22, 0.5, -0.12, 1, 0], headRx: [0, 0.05, 0.5, 0.14, 1, 0], headRy: [0, 0, 0.5, 0.2, 1, 0], lLx: [0, -0.35, 0.5, 0.05, 1, 0] },       // an open hand held out at them, and closed, and drawn in to his breast
  rcast:   { d: 0.62, aRx: [0, -0.7, 0.24, -2.5, 0.42, -1.42, 1, -1.05], fRx: [0, -1.4, 0.24, -0.85, 0.42, -0.1, 1, -0.5], aRz: [0, -0.2, 0.24, -0.35, 0.42, 0.12, 1, 0], aLx: [0, -0.6, 0.42, 0.25, 1, -0.2], fLx: [0, -1.2, 0.42, -0.7], aLz: [0, 0.3, 0.42, 0.65, 1, 0.4], spRy: [0, -0.35, 0.24, -0.45, 0.42, 0.42, 1, 0.05], hipRx: [0, -0.05, 0.24, -0.12, 0.42, 0.22, 1, 0.03], lLx: [0, 0, 0.42, -0.42, 1, 0], lRx: [0, 0, 0.42, 0.28, 1, 0], headRx: [0, -0.1, 0.42, 0.08, 1, 0] },       // what he stole, let out of the ring of his cane
  fflare:  { d: 0.6, aRx: [0, -0.7, 0.14, -1.2, 0.24, -1.5, 0.32, -1.72, 0.5, -1.48, 1, -1.2], fRx: [0, -0.5, 0.24, -0.05, 0.32, -0.16, 0.5, -0.08, 1, -0.3], aRz: [0, -0.1, 0.24, 0.06, 1, 0], aLx: [0, -0.9, 0.26, -1.0, 0.42, -1.6, 1, -1.2], fLx: [0, -1.5, 0.26, -1.6, 0.42, -0.15, 1, -0.7], aLz: [0, 0.5, 0.42, 0.28, 1, 0.4], spRy: [0, -0.35, 0.24, -0.45, 0.42, 0.3, 1, 0], hipRx: [0, 0.02, 0.24, -0.06, 0.32, -0.16, 0.5, 0.08], lLx: [0, 0, 0.24, -0.4, 1, 0], lRx: [0, 0, 0.24, 0.3, 1, 0], headRx: [0, 0] },       // Sable: the flare from a straight arm, the kick of it, and her other hand flung out after it: loose
  fvent:   { d: 0.5, snap: 1, aRx: [0, -1.25, 0.12, -1.5, 0.5, -1.15, 1, -0.6], fRx: [0, -0.08, 0.12, -0.2, 1, -0.4], aRz: [0, 0.05], aLx: [0, -1.3, 0.3, -0.9], fLx: [0, -0.35, 0.3, -1.0], aLz: [0, 0.75], hipRx: [0, -0.36, 0.6, -0.16, 1, 0], headRx: [0, 0.2], lLx: [0, -0.9, 0.6, -0.55, 1, 0], sLx: [0, 0.6, 1, 0.2], lRx: [0, -0.5, 1, 0], sRx: [0, 0.85, 1, 0.2] },       // the blank, fired as she goes back off the ground
  fcall:   { d: 0.95, hop: 0.06, aRx: [0, -0.6, 0.2, -2.55, 0.62, -2.6, 1, -1.4], fRx: [0, -0.5, 0.2, -0.12], aRz: [0, -0.12, 0.2, -0.22], aLx: [0, -0.8, 0.3, -1.1, 0.46, -2.85, 1, -2.4], fLx: [0, -1.2, 0.3, -1.3, 0.46, -0.12], aLz: [0, 0.4, 0.46, 0.35], headRx: [0, 0, 0.24, -0.38, 1, -0.2], hipRx: [0, 0.05, 0.24, -0.12], spRy: [0, -0.3, 0.46, 0.25] },       // the signal flare put up into the sky, and then the gauntlet: all of them, up
  fdrop:   { d: 0.6, aLx: [0, -2.9, 0.18, -3.0, 0.4, -1.15, 1, -0.9], fLx: [0, -0.12, 0.4, -0.05], aLz: [0, 0.3, 0.4, 0.05], spRy: [0, 0.3, 0.4, -0.4, 1, 0], hipRx: [0, -0.1, 0.4, 0.26], lLx: [0, 0, 0.4, -0.45, 1, 0], lRx: [0, 0, 0.4, 0.3, 1, 0], headRx: [0, -0.3, 0.4, 0.1] },       // and brought down
  fsend:   { d: 0.6, aLx: [0, 0.1, 0.2, 0.25, 0.44, -1.95, 1, -1.5], fLx: [0, -1.5, 0.2, -1.6, 0.44, -0.12, 1, -0.6], aLz: [0, 0.35, 0.2, 0.45, 0.44, 0.42], spRy: [0, 0.35, 0.2, 0.5, 0.44, -0.35, 1, 0], hipRx: [0, 0.1, 0.44, -0.08], hipY: [0, -0.05, 0.44, 0.02, 1, 0], headRx: [0, 0.05, 0.44, -0.25] },       // a hawk thrown off the gauntlet, up and out
  fhome:   { d: 0.6, aLx: [0, -1.0, 0.25, -1.45, 1, -1.0], fLx: [0, -1.0, 0.25, -0.75], aLz: [0, 0.35, 0.25, 0.75, 1, 0.45], aRx: [0, -0.4, 0.25, 0.1], spRy: [0, 0, 0.25, 0.35, 1, 0], headRx: [0, 0, 0.25, -0.22], headRy: [0, 0.3] },       // the arm held out for them to come to
  zthrust: { d: 0.55, zk: [0.24, 'fwd'], aRx: [0, -0.55, 0.16, -0.6, 0.28, -1.55, 0.6, -1.5, 1, -1.2], fRx: [0, -1.0, 0.16, -1.1, 0.28, -0.03, 1, -0.2], aRz: [0, -0.95, 0.16, -1.0, 0.28, 0.05, 1, 0], aLx: [0, -0.55, 0.16, -0.6, 0.28, 0.3, 1, 0.1], fLx: [0, -1.0, 0.16, -1.1, 0.28, -0.4], aLz: [0, 0.95, 0.16, 1.0, 0.28, 0.45, 1, 0.3],
    spRy: [0, -0.15, 0.16, -0.3, 0.28, 0.45, 1, 0.15], hipRx: [0, -0.08, 0.16, -0.1, 0.28, 0.22, 1, 0.08], lLx: [0, 0, 0.28, -0.45, 1, -0.3], lRx: [0, 0, 0.28, 0.3, 1, 0.2], sLx: [0, 0.1, 0.28, 0.25], sRx: [0, 0.2, 0.28, 0.4], headRx: [0, -0.1, 0.28, 0.05] },       // (Zarek, and each of his skills: arms flung wide as the darts he calls wheel about him, then out with them. Here his right palm is thrust at them and the darts go with the bolt)
  zplant:  { d: 0.6, zk: [0.26, 'down'], aRx: [0, -0.9, 0.16, -1.0, 0.3, -0.5, 1, -0.5], aLx: [0, -0.9, 0.16, -1.0, 0.3, -0.5, 1, -0.5], aRz: [0, -1.3, 0.16, -1.4, 0.3, -0.9, 1, -0.8], aLz: [0, 1.3, 0.16, 1.4, 0.3, 0.9, 1, 0.8], fRx: [0, -0.6, 0.16, -0.7, 0.3, -0.05], fLx: [0, -0.6, 0.16, -0.7, 0.3, -0.05],
    hipY: [0, 0, 0.16, 0.03, 0.3, -0.12, 1, -0.06], hipRx: [0, -0.12, 0.3, 0.25, 1, 0.1], headRx: [0, -0.15, 0.3, 0.2] },       // (both arms swept down and out: the darts go into the ground either side, and the rods stand up where they go in)
  zcall:   { d: 1.0, hop: 0.12, zk: [0.62, 'up'], aRx: [0, -2.6, 0.5, -3.0, 0.66, -1.4, 1, -1.2], fRx: [0, -0.3, 0.5, -0.2, 0.66, -0.05], aRz: [0, -0.5, 0.5, -0.35, 0.66, 0.05], aLx: [0, -2.6, 0.5, -3.0, 0.66, -0.5, 1, -0.3], aLz: [0, 0.5, 0.5, 0.35, 0.66, 0.6], fLx: [0, -0.3, 0.66, -0.5],
    headRx: [0, -0.45, 0.5, -0.55, 0.66, 0.12, 1, 0], hipRx: [0, -0.18, 0.5, -0.22, 0.66, 0.4, 1, 0.1], hipY: [0, 0.04, 0.5, 0.07, 0.66, -0.2, 1, 0] },       // (both hands raised while the darts wheel over him, sent up into the sky, and his right palm brought down with the bolt)
  zhurl:   { d: 0.5, zk: [0.28, 'fwd'], aRx: [0, -2.4, 0.18, -2.6, 0.32, -1.1, 1, -0.9], fRx: [0, -1.4, 0.18, -1.6, 0.32, -0.05, 1, -0.3], aRz: [0, -0.4, 0.32, 0.1], spRy: [0, -0.5, 0.18, -0.55, 0.32, 0.45, 1, 0.1], hipRx: [0, -0.12, 0.18, -0.14, 0.32, 0.3, 1, 0.05], aLx: [0, -1.3, 0.32, -0.1], aLz: [0, 0.5, 0.32, 0.25],
    lLx: [0, 0, 0.32, -0.4, 1, -0.25], lRx: [0, 0, 0.32, 0.3, 1, 0.2] },       // (the spire flung overhand from over his shoulder, the darts after it)
  rush:    { d: 0.42, aLx: [0, -1.5], fLx: [0, -0.35], aLz: [0, -0.25], aRx: [0, 0.7], fRx: [0, -0.5], hipRx: [0, 0.5], spRy: [0, 0.3] },
  guard:   { d: 0.6, aLx: [0, -2.5, 0.25, -2.5, 0.42, -1.1, 1, -0.9], fLx: [0, -0.4, 0.25, -0.4, 0.42, -0.9], aRx: [0, -0.2, 0.42, 0.3], aRz: [0, -0.6], hipY: [0, 0.05, 0.25, 0.06, 0.42, -0.2, 1, 0], hipRx: [0, -0.1, 0.25, -0.12, 0.42, 0.3, 1, 0.05] },
  leap:    { d: 0.85, aRx: [0, -3.0, 0.52, -3.0, 0.62, -0.45, 1, -0.5], aLx: [0, -2.2, 0.52, -2.2, 0.62, -0.9, 1, -0.8], fRx: [0, -0.5, 0.52, -0.5, 0.62, -0.1], hipRx: [0, 0.1, 0.52, 0.1, 0.62, 0.6, 1, 0.1], hipY: [0, 0, 0.52, 0, 0.62, -0.24, 1, 0] },
  throw:   { d: 0.5, aRx: [0, -2.9, 0.16, -2.9, 0.32, -0.75, 1, -0.6], fRx: [0, -1.5, 0.16, -1.5, 0.32, -0.1, 1, -0.5], aRz: [0, -0.35, 0.32, 0.2], spRy: [0, -0.6, 0.16, -0.6, 0.32, 0.5, 1, 0.1], hipRx: [0, -0.1, 0.16, -0.1, 0.32, 0.28, 1, 0.05], aLx: [0, -0.9, 0.32, 0.4] },
  slam:    { d: 0.56, aRx: [0, -3.0, 0.3, -3.05, 0.45, -0.5, 1, -0.6], aLx: [0, -3.0, 0.3, -3.05, 0.45, -0.6, 1, -0.6], fRx: [0, -0.6, 0.3, -0.6, 0.45, -0.1], fLx: [0, -0.6, 0.3, -0.6, 0.45, -0.1], hipRx: [0, -0.25, 0.3, -0.28, 0.45, 0.55, 1, 0.1], hipY: [0, 0.08, 0.3, 0.1, 0.45, -0.22, 1, 0] },
  pull:    { d: 0.6, aRx: [0, -1.5, 0.3, -1.5, 0.5, -0.6], aLx: [0, -1.5, 0.3, -1.5, 0.5, -0.6], aRz: [0, -1.2, 0.3, -1.2, 0.5, 0.25], aLz: [0, 1.2, 0.3, 1.2, 0.5, -0.25], fRx: [0, -0.1, 0.3, -0.1, 0.5, -1.6], fLx: [0, -0.1, 0.3, -0.1, 0.5, -1.6], hipRx: [0, 0.12, 0.3, 0.12, 0.5, -0.25], hipY: [0, -0.08, 0.5, 0.04] },
  roar:    { d: 0.7, aRx: [0, 0.35], aLx: [0, 0.35], aRz: [0, -1.15], aLz: [0, 1.15], fRx: [0, -0.9], fLx: [0, -0.9], hipRx: [0, -0.3], headRx: [0, -0.45], hipY: [0, 0.06] },
  sweep:   { d: 0.42, spin: 1, aRx: [0, -0.5], fRx: [0, -0.15], aRz: [0, -1.35], aLz: [0, 0.9], aLx: [0, 0.2], hipRx: [0, 0.2], hipY: [0, -0.06] },
  lunge:   { d: 0.4, aRx: [0, -1.55], fRx: [0, -0.05], aRz: [0, 0.1], aLx: [0, 0.9], spRy: [0, 0.45], hipRx: [0, 0.55] },
  stab:    { d: 0.55, hop: 0.35, aRx: [0, -2.9, 0.4, -2.9, 0.55, -0.7, 1, -0.5], aLx: [0, -2.9, 0.4, -2.9, 0.55, -0.7, 1, -0.5], fRx: [0, -1.2, 0.4, -1.2, 0.55, -0.2], fLx: [0, -1.2, 0.4, -1.2, 0.55, -0.2], hipRx: [0, -0.15, 0.4, -0.15, 0.55, 0.5, 1, 0.1] },
  bolt:    { d: 0.48, aRx: [0, -0.5, 0.14, -0.5, 0.3, -1.7, 1, -1.5], fRx: [0, -2.0, 0.14, -2.0, 0.3, -0.05, 1, -0.2], spRy: [0, -0.45, 0.14, -0.45, 0.3, 0.4, 1, 0.1], hipRx: [0, -0.08, 0.3, 0.22, 1, 0.05], aLx: [0, -0.5, 0.3, 0.3], orb: [0, -0.2, 0.14, -0.2, 0.3, 1.3, 1, 0.3] },
  channel: { d: 0.75, aRx: [0, -2.95], fRx: [0, -0.25], aRz: [0, -0.2], aLx: [0, -1.3], aLz: [0, 0.6], fLx: [0, -0.5], headRx: [0, -0.3], hipRx: [0, -0.1], orb: [0, 0.5] },
  invoke:  { d: 1.0, hop: 0.16, aRx: [0, -2.85], aLx: [0, -2.85], aRz: [0, -0.55], aLz: [0, 0.55], fRx: [0, -0.2], fLx: [0, -0.2], headRx: [0, -0.5], hipRx: [0, -0.16], orb: [0, 0.2] },
  beam:    { d: 1.05, aRx: [0, -1.1, 0.5, -1.0, 0.6, -1.6, 1, -1.55], aLx: [0, -1.1, 0.5, -1.0, 0.6, -1.6, 1, -1.55], fRx: [0, -1.9, 0.5, -2.0, 0.6, -0.05], fLx: [0, -1.9, 0.5, -2.0, 0.6, -0.05], aRz: [0, 0.3, 0.6, 0.1], aLz: [0, -0.3, 0.6, -0.1], hipRx: [0, -0.2, 0.5, -0.26, 0.6, 0.3, 1, 0.2], orb: [0, -0.3, 0.5, -0.45, 0.6, 1.6, 1, 1.2] },
  shot:    { d: 0.45, aLx: [0, -1.52], fLx: [0, -0.06], aLz: [0, -0.1], aRx: [0, -1.25], fRx: [0, -2.3, 0.2, -2.3, 0.3, -0.5, 1, -0.7], aRz: [0, -0.25], spRy: [0, -0.3], hipRx: [0, -0.18, 0.2, -0.18, 0.3, 0.1], headRy: [0, 0.25] },
  volley:  { d: 0.6, aLx: [0, -1.75, 0.3, -1.6, 1, -1.5], fLx: [0, -0.06], aLz: [0, -0.1], aRx: [0, -1.35], fRx: [0, -2.3, 0.22, -2.3, 0.32, -0.5, 1, -0.7], aRz: [0, -0.25], spRy: [0, -0.7, 0.22, -0.6, 0.6, 0.25, 1, -0.2], hipRx: [0, -0.25, 0.3, 0.05], headRy: [0, 0.25] },
  roll:    { d: 0.3, roll: 1, aRx: [0, -1.4], aLx: [0, -1.4], fRx: [0, -1.8], fLx: [0, -1.8], lLx: [0, -1.5], lRx: [0, -1.5], sLx: [0, 1.9], sRx: [0, 1.9] },
  brace:   { d: 0.55, aLx: [0, -1.95, 0.4, -1.95, 0.62, -1.25, 1, -1.2], aLz: [0, 0.55, 0.4, 0.55, 0.62, -0.1], fLx: [0, -0.35], aRx: [0, -0.9, 0.4, -0.9, 0.62, -0.25], fRx: [0, -2.05, 0.4, -2.05, 0.62, -1.1], aRz: [0, 0.5, 0.62, 0.1], hipY: [0, -0.1, 0.4, -0.13, 0.62, 0.04, 1, 0], hipRx: [0, 0.2, 0.4, 0.22, 0.62, -0.1, 1, 0], headRx: [0, 0.18, 0.4, 0.18, 0.62, -0.22, 1, 0], lLx: [0, -0.35, 0.62, 0], sLx: [0, 0.5, 0.62, 0] },       // down behind the bow held across the chest, then up
  ward:    { d: 0.55, aRx: [0, -0.6, 0.4, -0.6, 0.62, -0.4, 1, -0.3], fRx: [0, -1.02, 0.4, -1.02, 0.62, -0.85], aRz: [0, 0.55, 0.4, 0.55, 0.62, -0.1], aLx: [0, -1.05, 0.4, -1.05, 0.62, -0.2], fLx: [0, -1.25, 0.4, -1.25, 0.62, -0.4], aLz: [0, -0.5, 0.4, -0.5, 0.62, 0.15], hipY: [0, -0.1, 0.4, -0.13, 0.62, 0.04, 1, 0], hipRx: [0, 0.2, 0.4, 0.22, 0.62, -0.1, 1, 0], headRx: [0, 0.18, 0.4, 0.18, 0.62, -0.22, 1, 0], lLx: [0, -0.35, 0.62, 0], sLx: [0, 0.5, 0.62, 0] },       // down behind the leaf held upright before the chest, a palm against its flat; then up
  lobL:    { d: 0.5, aLx: [0, 0.55, 0.2, 0.55, 0.38, -1.6, 1, -1.2], fLx: [0, -0.4, 0.2, -0.4, 0.38, -0.08], aLz: [0, 0.1, 0.38, -0.12], spRy: [0, 0.4, 0.2, 0.4, 0.38, -0.35, 1, -0.05], hipRx: [0, 0.28, 0.38, 0.08], hipY: [0, -0.1, 0.38, 0], aRx: [0, -0.5, 0.38, 0.2], headRx: [0, 0.1, 0.38, -0.15] },       // an underarm lob with the free hand
  focus:   { d: 0.7, aLx: [0, -2.7], fLx: [0, -0.1], aRx: [0, -2.1], fRx: [0, -2.1], aRz: [0, 0.35], headRx: [0, -0.3], hipRx: [0, -0.12] },
  send:    { d: 0.5, aRx: [0, -2.5, 0.16, -2.6, 0.34, -1.25, 1, -1.1], fRx: [0, -1.1, 0.16, -1.2, 0.34, -0.08, 1, -0.3], aRz: [0, -0.5, 0.34, 0.15], spRy: [0, -0.55, 0.16, -0.6, 0.34, 0.45, 1, 0.1], hipRx: [0, -0.1, 0.16, -0.12, 0.34, 0.24, 1, 0.05], aLx: [0, -1.5, 0.34, -1.45, 1, -0.9], fLx: [0, -0.1], aLz: [0, 0.3, 0.34, -0.1], headRx: [0, -0.1, 0.34, 0.08] },
  hive:    { d: 1.0, hop: 0.14, aRx: [0, -1.5, 0.25, -1.78, 1, -1.72], fRx: [0, -0.1, 0.25, -0.02], aRz: [0, -0.1], aLx: [0, -0.7, 0.25, -0.3], aLz: [0, 0.9, 0.25, 1.25], fLx: [0, -0.5, 0.25, -0.25], headRx: [0, -0.2, 0.25, -0.45], hipRx: [0, -0.05, 0.25, -0.14] },       // the crook held up at arm's length, the skep high over her, the other arm flung wide
  heave:   { d: 0.5, hop: 0.12, aLx: [0, 0.35, 0.2, 0.55, 0.44, -2.75, 1, -2.2], fLx: [0, -0.9, 0.2, -1.05, 0.44, -0.15, 1, -0.5], aLz: [0, -0.2, 0.44, 0.12], aRx: [0, 0.3, 0.44, 0.7, 1, 0.2], fRx: [0, -0.6], hipRx: [0, 0.42, 0.2, 0.5, 0.44, -0.26, 1, 0], hipY: [0, -0.15, 0.2, -0.2, 0.44, 0.05, 1, 0], spRy: [0, 0.35, 0.44, -0.2, 1, 0], headRx: [0, 0.2, 0.44, -0.4, 1, 0] },       // down behind the shield, then up with it from the knees
  queen:   { d: 1.1, hop: 0.2, spin: 1, aRx: [0, -0.6, 0.18, -0.4, 0.42, -1.9, 1, -1.75], fRx: [0, -1.0, 0.18, -1.1, 0.42, -0.05], aRz: [0, 0.3, 0.42, -0.12], aLx: [0, -0.4, 0.42, -0.9, 1, -0.5], aLz: [0, 0.4, 0.42, 1.35, 1, 1.2], fLx: [0, -0.9, 0.42, -0.2], headRx: [0, 0.15, 0.42, -0.5, 1, -0.4], hipRx: [0, 0.2, 0.18, 0.25, 0.42, -0.16, 1, -0.1], hipY: [0, -0.12, 0.18, -0.16, 0.42, 0.04, 1, 0] },       // gathered low over the skep, then a full turn with the crook swept up overhead and the free arm flung wide
  fade:    { d: 0.45, aLx: [0, -1.7, 0.3, -2.05, 1, -1.2], fLx: [0, -1.4, 0.3, -1.75, 1, -0.8], aLz: [0, -0.5], hipY: [0, -0.1, 0.4, -0.2, 1, -0.05], hipRx: [0, 0.2, 0.4, 0.34, 1, 0.1], headRx: [0, 0.22], lLx: [0, -0.5], sLx: [0, 0.8], lRx: [0, -0.3], sRx: [0, 0.6] },       // down under the cape, an arm drawing it across her face
  aim:     { d: 0.64, aRx: [0, -0.9, 0.3, -1.44], fRx: [0, -0.5, 0.3, -0.1], aRz: [0, 0.1], aLx: [0, -1.1, 0.3, -1.32], fLx: [0, -0.4, 0.3, -0.28], aLz: [0, -0.55], lLx: [0, -0.4, 0.35, -1.4], sLx: [0, 0.5, 0.35, 1.4], lRx: [0, 0, 0.35, 0.15], sRx: [0, 0.4, 0.35, 1.5], hipY: [0, -0.08, 0.35, -0.34], hipRx: [0, 0.1], headRy: [0, 0.25], headRx: [0, 0.08] },       // down on one knee, the long gun brought up to the shoulder
  recoil:  { d: 0.64, snap: 1, aRx: [0, -1.68, 0.16, -1.44], fRx: [0, -0.24, 0.16, -0.1], aRz: [0, 0.1], aLx: [0, -1.46, 0.16, -1.32], fLx: [0, -0.28], aLz: [0, -0.55], lLx: [0, -1.4], sLx: [0, 1.4], lRx: [0, 0.15], sRx: [0, 1.5], hipY: [0, -0.34], hipRx: [0, 0.0, 0.18, 0.1], headRy: [0, 0.25], headRx: [0, -0.08, 0.18, 0.08] },       // still on her knee: the kick of a round, and the gun settling back onto its mark (snap: it is held from the first instant, with no way in from standing)
  gong:    { d: 0.55, aLx: [0, -1.2], fLx: [0, -0.75], aLz: [0, -0.3], aRx: [0, -1.5, 0.22, -1.6, 0.4, -0.95, 1, -0.6], aRz: [0, -1.25, 0.22, -1.35, 0.4, 0.55, 1, 0.1], fRx: [0, -0.7, 0.22, -0.8, 0.4, -0.35, 1, -0.8], spRy: [0, -0.5, 0.22, -0.55, 0.4, 0.3, 1, 0], hipRx: [0, -0.08, 0.4, 0.14, 1, 0], headRx: [0, -0.25, 0.4, -0.3, 1, 0], hipY: [0, 0, 0.4, -0.06, 1, 0] },       // the beater swung out wide and brought across onto the gong held before her
  raise:   { d: 1.0, hop: 0.1, aLx: [0, -2.3, 0.22, -2.95], fLx: [0, -0.35, 0.22, -0.12], aLz: [0, 0.12], aRx: [0, -0.5, 0.22, -0.25], aRz: [0, -0.8, 0.22, -1.2], fRx: [0, -0.7, 0.22, -0.45], headRx: [0, -0.3, 0.22, -0.45], hipRx: [0, -0.06, 0.22, -0.14] },       // the gong lifted high over her head, the beater held wide
  toss:    { d: 0.45, aRx: [0, 0.5, 0.18, 0.5, 0.36, -1.5, 1, -1.2], fRx: [0, -0.3, 0.36, -0.1], hipRx: [0, 0.3, 0.36, 0.1], hipY: [0, -0.1, 0.36, 0] },
  fanout:  { d: 0.46, aRx: [0, -1.3, 0.2, -1.3, 0.38, -1.45, 1, -1.2], aLx: [0, -1.3, 0.2, -1.3, 0.38, -1.45, 1, -1.2], aRz: [0, 0.6, 0.2, 0.6, 0.38, -1.15, 1, -0.8], aLz: [0, -0.6, 0.2, -0.6, 0.38, 1.15, 1, 0.8], fRx: [0, -1.7, 0.2, -1.7, 0.38, -0.05], fLx: [0, -1.7, 0.2, -1.7, 0.38, -0.05], hipRx: [0, -0.14, 0.2, -0.14, 0.38, 0.32, 1, 0.05], hipY: [0, 0.03, 0.2, 0.04, 0.38, -0.08, 1, 0] },
  /* Kaela's Triple Cadence: a forehand cut across on the step in, a backhand cut back the other way, and a leap (the sim lifts her) with
     the blade held high in both hands, brought down into the ground as she lands on one knee */
  cadA:    { d: 0.36, aRx: [0, -0.3, 0.14, -0.3, 0.46, -0.75, 1, -0.5], aRz: [0, -1.5, 0.14, -1.5, 0.46, 0.7, 1, 0.3], fRx: [0, -0.25, 0.46, -0.1, 1, -0.6], spRy: [0, -0.85, 0.14, -0.85, 0.46, 0.9, 1, 0.35], hipRx: [0, 0.32, 0.46, 0.42, 1, 0.12], hipY: [0, -0.06, 0.46, -0.12, 1, 0], aLx: [0, -0.5, 0.46, 0.75], aLz: [0, 0.3, 0.46, 0.75], lLx: [0, -0.8, 0.6, -0.65, 1, 0], sLx: [0, 0.6, 0.6, 0.55, 1, 0], lRx: [0, 0.6, 0.6, 0.5, 1, 0], sRx: [0, 0.25, 1, 0], headRy: [0, 0.3, 0.46, -0.25, 1, 0] },
  cadB:    { d: 0.36, aRx: [0, -0.8, 0.14, -0.8, 0.46, -0.3, 1, -0.4], aRz: [0, 0.8, 0.14, 0.8, 0.46, -1.5, 1, -0.9], fRx: [0, -0.55, 0.14, -0.55, 0.46, -0.08, 1, -0.6], spRy: [0, 0.95, 0.14, 0.95, 0.46, -0.85, 1, -0.3], hipRx: [0, 0.32, 0.46, 0.42, 1, 0.12], hipY: [0, -0.06, 0.46, -0.12, 1, 0], aLx: [0, 0.5, 0.46, -0.45], aLz: [0, 0.7, 0.46, 0.35], lRx: [0, -0.8, 0.6, -0.65, 1, 0], sRx: [0, 0.6, 0.6, 0.55, 1, 0], lLx: [0, 0.6, 0.6, 0.5, 1, 0], sLx: [0, 0.25, 1, 0], headRy: [0, -0.3, 0.46, 0.25, 1, 0] },
  cadC:    { d: 0.74, aRx: [0, -2.6, 0.12, -2.95, 0.38, -3.05, 0.47, -0.12, 0.76, -0.12, 1, -0.5], aLx: [0, -2.3, 0.12, -2.8, 0.38, -2.95, 0.47, -0.3, 0.76, -0.3, 1, -0.2], aRz: [0, -0.2, 0.38, -0.12, 0.47, 0.12, 1, 0], aLz: [0, 0.35, 0.38, 0.22, 0.47, -0.15, 1, 0.1], fRx: [0, -0.6, 0.38, -0.35, 0.47, -0.08, 0.76, -0.08, 1, -0.6], fLx: [0, -0.8, 0.38, -0.55, 0.47, -0.5, 0.76, -0.5, 1, -0.3], spRy: [0, -0.25, 0.38, -0.3, 0.47, 0.12, 1, 0], hipRx: [0, -0.15, 0.38, -0.4, 0.47, 0.82, 0.76, 0.78, 1, 0.1], hipY: [0, 0.04, 0.38, 0.08, 0.47, -0.36, 0.76, -0.34, 1, 0], headRx: [0, -0.3, 0.38, -0.4, 0.47, 0.25, 0.76, 0.2, 1, 0], lLx: [0, -1.0, 0.38, -0.55, 0.47, -1.85, 0.76, -1.8, 1, 0], sLx: [0, 1.6, 0.38, 1.1, 0.47, 1.8, 0.76, 1.75, 1, 0], lRx: [0, -0.45, 0.38, 0.25, 0.47, -0.7, 0.76, -0.68, 1, 0], sRx: [0, 1.4, 0.38, 0.9, 0.47, 1.4, 0.76, 1.38, 1, 0] },
  vault:   { d: 0.36, roll: 1, lift: 0.8, aRx: [0, -2.6], aLx: [0, -2.6], fRx: [0, -0.4], fLx: [0, -0.4], lLx: [0, -1.3], lRx: [0, -1.3], sLx: [0, 1.7], sRx: [0, 1.7] },
  /* the Eclipse skin's own moves: a whirling throw, a somersault out of the rift, and a rise into the air that ends in a two-handed fall */
  hurlE:    { d: 0.52, spin: 1, hop: 0.3, aRx: [0, -0.3, 0.5, -0.3, 0.7, -1.55, 1, -1.3], aRz: [0, -1.45, 0.5, -1.45, 0.7, 0.25], fRx: [0, -0.15], aLx: [0, 0.4], aLz: [0, 1.3, 0.6, 1.3, 1, 0.5], hipRx: [0, 0.18], lLx: [0, -0.5], sLx: [0, 0.9] },
  riftE:    { d: 0.62, roll: 1, lift: 1.4, aRx: [0, -2.95, 0.6, -2.95, 0.8, -0.6], aLx: [0, -2.95, 0.6, -2.95, 0.8, -0.6], fRx: [0, -0.3], fLx: [0, -0.3], lLx: [0, -1.4, 0.7, -1.4, 1, 0], lRx: [0, -1.4, 0.7, -1.4, 1, 0], sLx: [0, 1.8, 0.7, 1.8, 1, 0.4], sRx: [0, 1.8, 0.7, 1.8, 1, 0.4] },
  eclipseE: { d: 1.05, hop: 1.0, spin: 2, aRx: [0, -0.15, 0.5, -0.15, 0.62, -2.95, 0.74, -0.45, 1, -0.5], aLx: [0, -0.15, 0.5, -0.15, 0.62, -2.95, 0.74, -0.45, 1, -0.5], aRz: [0, -1.55, 0.5, -1.55, 0.62, -0.3], aLz: [0, 1.55, 0.5, 1.55, 0.62, 0.3], fRx: [0, -0.1], fLx: [0, -0.1], headRx: [0, -0.55, 0.55, -0.55, 0.72, 0.35, 1, 0], lLx: [0, -0.55], lRx: [0, 0.3], sLx: [0, 1.1], sRx: [0, 0.5], hipRx: [0, -0.2, 0.55, -0.2, 0.72, 0.5, 1, 0.1] },
  /* Odile's: what her body does (her sword, and so her arms, are led by longStep). A step into a thrust; drawn up to her full height
     behind the upright blade; and up off her knee with the turn of a rising cut */
  lthrust: { d: 0.4, hipRx: [0, 0.14, 0.3, 0.2, 0.52, 0.5, 1, 0.3], spRy: [0, -0.25, 0.3, -0.3, 0.52, 0.22, 1, 0.1], lLx: [0, 0.1, 0.3, 0.16, 0.52, -0.85, 1, -0.6], sLx: [0, 0, 0.3, 0.1, 0.52, 0.6], lRx: [0, 0, 0.52, 0.5], hipY: [0, -0.03, 0.52, -0.12, 1, -0.06], headRx: [0, -0.1] },
  lsalute: { d: 0.9, hop: 0.07, headRx: [0, -0.18, 0.5, -0.26, 0.8, 0.05, 1, 0], hipRx: [0, -0.06, 0.5, -0.1, 0.78, 0.12, 1, 0], hipY: [0, 0.02, 0.5, 0.04, 0.78, -0.05, 1, 0], spRy: [0, 0, 0.55, 0, 0.76, -0.4, 1, 0] },
  /* Senka's: his needles flung out underhand from his free hand as he turns into it; his leap, arms swept back and his legs
     trailing, as a moth goes (his wings: animHero); and a lamp pinched out: a hand lifted high and closed, and brought down to his chest */
  nfling:  { d: 0.4, aLx: [0, 0.45, 0.2, 0.55, 0.4, -1.5, 1, -1.15], fLx: [0, -1.5, 0.2, -1.6, 0.4, -0.08, 1, -0.4], aLz: [0, -0.5, 0.4, 0.3], aRx: [0, -0.7, 0.4, 0.25], fRx: [0, -1.2], spRy: [0, 0.5, 0.2, 0.6, 0.4, -0.5, 1, -0.05], hipRx: [0, 0.05, 0.4, 0.24, 1, 0.05], hipY: [0, -0.04, 0.4, -0.02, 1, 0], headRy: [0, -0.2, 0.4, 0.15, 1, 0] },
  mothleap: { d: 0.5, aLx: [0, 0.95], aRx: [0, 0.95], aLz: [0, 0.75], aRz: [0, -0.75], fLx: [0, -0.25], fRx: [0, -0.25], hipRx: [0, 0.7], lLx: [0, 0.55], lRx: [0, 0.2], sLx: [0, 0.5], sRx: [0, 1.0], headRx: [0, -0.55] },
  snuff:   { d: 0.9, hop: 0.07, aLx: [0, -2.85, 0.46, -2.95, 0.68, -1.25, 1, -1.1], fLx: [0, -0.2, 0.46, -0.1, 0.68, -1.95, 1, -1.6], aLz: [0, 0.22, 0.68, -0.32], aRx: [0, -0.25, 0.46, -0.2, 0.68, 0.45], aRz: [0, -0.55, 0.68, -0.85], fRx: [0, -0.6], headRx: [0, -0.45, 0.46, -0.52, 0.68, 0.26, 1, 0.1], hipRx: [0, -0.12, 0.46, -0.15, 0.68, 0.12, 1, 0], hipY: [0, 0.03, 0.46, 0.05, 0.68, -0.08, 1, 0] },
  /* Zephyrus': the dash, low behind the glaive held out wide, which he brings across as he arrives; the full turn of Gale Burst,
     the glaive out level at arm's length; and the Crash: up, the glaive over his head in both hands, and down on one knee behind it
     as he lands (what the glaive does in each: animHero; his wings: animHero) */
  zdash:   { d: 0.42, aRx: [0, -0.85, 0.55, -0.95, 0.8, -1.3, 1, -1.1], fRx: [0, -0.5, 0.55, -0.4, 0.8, -0.1], aRz: [0, -1.15, 0.55, -1.1, 0.8, 0.55, 1, 0.3], aLx: [0, 0.85], aLz: [0, 0.5], fLx: [0, -0.3], spRy: [0, -0.55, 0.55, -0.55, 0.8, 0.65, 1, 0.2], hipRx: [0, 0.6, 0.8, 0.5, 1, 0.2], headRx: [0, -0.35], lLx: [0, -0.9, 0.8, -0.7, 1, 0], sLx: [0, 0.35], lRx: [0, 0.75, 0.8, 0.6, 1, 0], sRx: [0, 0.5] },
  zgale:   { d: 0.5, spin: 1, aRx: [0, -0.2], fRx: [0, -0.12], aRz: [0, -1.42], aLx: [0, -0.1], aLz: [0, 1.25], fLx: [0, -0.2], hipRx: [0, 0.12], hipY: [0, -0.07], lLx: [0, -0.35], lRx: [0, 0.3], sLx: [0, 0.4], sRx: [0, 0.2] },
  zcrash:  { d: 1.05, aRx: [0, -2.6, 0.2, -3.0, 0.52, -3.05, 0.6, -0.95, 0.85, -0.95, 1, -0.6], aLx: [0, -2.4, 0.2, -2.85, 0.52, -2.95, 0.6, -1.15, 0.85, -1.15, 1, -0.8], fRx: [0, -0.5, 0.52, -0.4, 0.6, -0.95, 0.85, -0.95, 1, -0.8], fLx: [0, -0.6, 0.52, -0.5, 0.6, -1.05, 0.85, -1.05, 1, -1.0], aRz: [0, 0.1, 0.6, 0.22], aLz: [0, -0.2, 0.6, -0.42], hipRx: [0, -0.25, 0.52, -0.3, 0.6, 0.5, 0.85, 0.45, 1, 0.1], hipY: [0, 0, 0.52, 0, 0.6, -0.3, 0.85, -0.28, 1, 0], headRx: [0, -0.4, 0.52, -0.3, 0.6, 0.3, 0.85, 0.25, 1, 0], lLx: [0, -0.8, 0.52, -0.5, 0.6, -1.5, 0.85, -1.45, 1, 0], sLx: [0, 1.3, 0.52, 0.9, 0.6, 1.5, 0.85, 1.45, 1, 0], lRx: [0, -0.3, 0.52, 0.2, 0.6, 0.1, 0.85, 0.12, 1, 0], sRx: [0, 1.1, 0.52, 0.6, 0.6, 1.55, 0.85, 1.5, 1, 0] },
  /* Caelen's: the spikes thrown from his crystal arm, drawn back to his shoulder and sent; the mirrors raised, his lance lifted and
     brought across as if it drew the row of them, his other hand lifted open; and the storm: the lance up in both hands, turned
     point down, and driven into the ground (what the lance does in each: animHero) */
  hcrane:  { d: 0.42, aRx: [0, -0.5, 0.2, -0.35, 0.4, -1.5, 1, -1.2], fRx: [0, -1.7, 0.2, -1.9, 0.4, -0.08, 1, -0.3], aRz: [0, 0.75, 0.2, 0.85, 0.4, -0.45, 1, -0.2], spRy: [0, -0.5, 0.2, -0.6, 0.4, 0.55, 1, 0.1], hipRx: [0, -0.06, 0.2, -0.08, 0.4, 0.24, 1, 0.05], aLx: [0, 0.3, 0.4, 0.5], aLz: [0, 0.35], fLx: [0, -0.5], headRy: [0, -0.2, 0.4, 0.15, 1, 0], lRx: [0, 0.15, 0.4, -0.45, 1, 0], lLx: [0, -0.1, 0.4, 0.3, 1, 0] },       // Hana: the great blade drawn back across her and swept out flat: the cranes leave its edge
  hstorm:  { d: 0.5, spin: 1, aRx: [0, -0.15], fRx: [0, -0.1], aRz: [0, -1.45], aLx: [0, -0.15], aLz: [0, 1.45], fLx: [0, -0.1], hipRx: [0, 0.1], hipY: [0, -0.05], lLx: [0, -0.3], lRx: [0, 0.25], sLx: [0, 0.35], sRx: [0, 0.2] },       // both arms out and round she goes (and on, while the storm lasts: s.spin)
  hfold:   { d: 0.72, aRx: [0, -2.5, 0.34, -2.95, 0.48, -0.55, 1, -0.45], aLx: [0, -2.5, 0.34, -2.95, 0.48, -0.55, 1, -0.6], aRz: [0, 0.45, 0.34, 0.6, 0.48, -0.8, 1, -0.25], aLz: [0, -0.45, 0.34, -0.6, 0.48, 0.8, 1, 0.25], fRx: [0, -0.7, 0.34, -0.5, 0.48, -0.12, 1, -0.5], fLx: [0, -0.7, 0.34, -0.5, 0.48, -0.12, 1, -0.9], hipRx: [0, -0.3, 0.34, -0.32, 0.48, 0.55, 0.8, 0.45, 1, 0.1], hipY: [0, 0, 0.34, 0.02, 0.48, -0.28, 0.8, -0.24, 1, 0], headRx: [0, -0.35, 0.34, -0.3, 0.48, 0.3, 1, 0], lLx: [0, -0.9, 0.34, -0.55, 0.48, -1.35, 0.8, -1.3, 1, 0], sLx: [0, 1.3, 0.34, 0.9, 0.48, 1.4, 0.8, 1.35, 1, 0], lRx: [0, -0.35, 0.34, 0.25, 0.48, 0.15, 0.8, 0.15, 1, 0], sRx: [0, 1.0, 0.34, 0.5, 0.48, 1.45, 0.8, 1.4, 1, 0] },       // both blades crossed over her head as she goes up, and drawn down and apart through him as she lands
  hstep:   { d: 0.3, aRx: [0, 0.95, 0.6, 0.8, 1, 0.1], aLx: [0, 0.95, 0.6, 0.8, 1, 0.1], aRz: [0, -0.55, 1, -0.2], aLz: [0, 0.55, 1, 0.2], fRx: [0, -0.2], fLx: [0, -0.2], hipRx: [0, 0.6, 0.6, 0.5, 1, 0.15], headRx: [0, -0.4, 1, 0], lLx: [0, -0.9, 0.6, -0.7, 1, 0], sLx: [0, 0.4, 1, 0], lRx: [0, 0.8, 0.6, 0.6, 1, 0], sRx: [0, 0.5, 1, 0] },       // (after her cranes: low and forward, both blades trailing)
  cgears:  { d: 0.45, aRx: [0, -0.4, 0.2, -0.3, 0.38, -1.55, 1, -1.3], fRx: [0, -2.0, 0.2, -2.1, 0.38, -0.05, 1, -0.3], aRz: [0, 0.2, 0.38, -0.05], spRy: [0, -0.5, 0.2, -0.55, 0.38, 0.5, 1, 0.1], hipRx: [0, -0.08, 0.2, -0.1, 0.38, 0.22, 1, 0.05], aLx: [0, -0.5], fLx: [0, -1.0], headRy: [0, -0.2, 0.38, 0.15, 1, 0], lRx: [0, 0.1, 0.38, -0.4, 1, 0], lLx: [0, 0, 0.38, 0.25, 1, 0] },       // Sari: the gauntlet drawn back by her ear and thrown open at them
  crift:   { d: 0.6, aLx: [0, -0.9, 0.3, -1.4, 0.55, -0.45, 1, -0.5], fLx: [0, -0.6, 0.3, -0.18, 0.55, -0.05, 1, -0.8], aLz: [0, 0.1, 0.3, 0.2, 0.55, -0.15, 1, 0], aRx: [0, -1.2, 0.55, -1.65], aRz: [0, -0.4, 0.55, -0.75], fRx: [0, -0.9, 0.3, -0.5, 0.55, -1.1], spRy: [0, 0.4, 0.3, 0.45, 0.55, -0.4, 1, -0.1], headRx: [0, -0.2], hipRx: [0, -0.06, 0.55, 0.1] },       // the staff lifted high and brought down to point at the place, her other hand turning as if it wound something
  cglass:  { d: 0.75, hop: 0.08, aRx: [0, -2.6, 0.32, -3.3, 0.5, -1.1, 1, -0.6], fRx: [0, -1.6, 0.32, -1.9, 0.5, -0.15, 1, -0.4], aRz: [0, -0.2, 0.5, 0.1], aLx: [0, -0.7, 0.5, -0.3, 1, -0.4], fLx: [0, -0.9, 0.5, -1.2, 1, -1.1], spRy: [0, -0.5, 0.32, -0.6, 0.5, 0.55, 1, 0.1], hipRx: [0, -0.18, 0.32, -0.22, 0.5, 0.35, 1, 0.05], hipY: [0, 0.02, 0.32, 0.04, 0.5, -0.1, 1, 0], headRx: [0, -0.3, 0.32, -0.35, 0.5, 0.2, 1, 0], lLx: [0, 0, 0.5, -0.45, 1, 0], lRx: [0, 0, 0.5, 0.3, 1, 0] },       // her gauntlet hand back over her shoulder for the hourglass, and the whole of her behind the throw
  wspike:  { d: 0.45, aLx: [0, -0.4, 0.2, -0.3, 0.38, -1.55, 1, -1.3], fLx: [0, -2.0, 0.2, -2.1, 0.38, -0.05, 1, -0.3], aLz: [0, -0.2, 0.38, 0.05], spRy: [0, 0.5, 0.2, 0.55, 0.38, -0.5, 1, -0.1], hipRx: [0, -0.08, 0.2, -0.1, 0.38, 0.22, 1, 0.05], aRx: [0, -0.15], headRy: [0, 0.2, 0.38, -0.15, 1, 0], lLx: [0, 0.1, 0.38, -0.4, 1, 0], lRx: [0, 0, 0.38, 0.25, 1, 0] },
  wmirror: { d: 0.6, aRx: [0, -2.6, 0.3, -2.8, 0.55, -1.2, 1, -0.9], fRx: [0, -0.4, 0.55, -0.3], aRz: [0, -0.6, 0.3, -0.7, 0.55, 0.5, 1, 0.2], aLx: [0, -1.4, 0.55, -1.7], aLz: [0, 0.4, 0.55, 0.7], fLx: [0, -0.6], spRy: [0, -0.4, 0.3, -0.45, 0.55, 0.4, 1, 0.1], headRx: [0, -0.2], hipRx: [0, -0.06, 0.55, 0.1] },
  wstorm:  { d: 0.95, hop: 0.1, aRx: [0, -2.7, 0.35, -2.95, 0.5, -1.0, 0.85, -1.0, 1, -0.6], aLx: [0, -2.5, 0.35, -2.8, 0.5, -1.15, 0.85, -1.15, 1, -0.8], fRx: [0, -0.4, 0.35, -0.3, 0.5, -0.9, 0.85, -0.9, 1, -1.0], fLx: [0, -0.5, 0.35, -0.4, 0.5, -1.0, 0.85, -1.0, 1, -0.9], aRz: [0, 0.1, 0.5, 0.25], aLz: [0, -0.2, 0.5, -0.45], hipRx: [0, -0.2, 0.35, -0.25, 0.5, 0.4, 0.85, 0.36, 1, 0.1], hipY: [0, 0.03, 0.35, 0.05, 0.5, -0.14, 0.85, -0.12, 1, 0], headRx: [0, -0.4, 0.35, -0.4, 0.5, 0.3, 0.85, 0.25, 1, 0], lLx: [0, 0, 0.5, -0.5, 0.85, -0.5, 1, 0], sLx: [0, 0, 0.5, 0.6, 0.85, 0.6, 1, 0], lRx: [0, 0, 0.5, 0.3, 0.85, 0.3, 1, 0] },
  /* Vance's: the Siege Blast, braced behind the cannon and driven back on his heels by it; Recoil Vent, the cannon thrown open before
     him as it throws him back, his feet leading (the sim lifts him); and the anchor: down on one knee, the barrels brought up (the
     pose he then holds: s.siege). His left hand, and how the cannon lies in his right: animHero */
  vblast:  { d: 0.55, snap: 1, aRx: [0, 0.5, 0.1, 0.82, 0.5, 0.6, 1, 0.5], fRx: [0, -1.94, 0.1, -2.14, 0.5, -1.98, 1, -1.94], aRz: [0, -0.5], hipRx: [0, 0.12, 0.1, -0.2, 0.5, -0.04, 1, 0], hipY: [0, -0.07, 0.5, -0.05, 1, 0], hipRy: [0, -0.5], spRy: [0, -0.35], headRy: [0, 0], headRx: [0, 0.05, 0.1, -0.12, 0.5, 0], lLx: [0, -0.42], sLx: [0, 0.42], lRx: [0, 0.4, 0.1, 0.52, 1, 0.3], sRx: [0, 0.25] },
  vvent:   { d: 0.5, snap: 1, aRx: [0, 0.4, 0.5, 0.52], fRx: [0, -1.7, 0.5, -1.92], aRz: [0, -0.5], hipRx: [0, -0.4, 0.6, -0.2, 1, 0], hipRy: [0, -0.5], spRy: [0, -0.35], headRy: [0, 0], headRx: [0, 0.22], lLx: [0, -0.95, 0.6, -0.6, 1, 0], sLx: [0, 0.5, 0.6, 0.6, 1, 0], lRx: [0, -0.6, 0.6, -0.3, 1, 0], sRx: [0, 0.8, 0.6, 0.7, 1, 0] },
  vanchor: { d: 1.0, lLx: [0, 0, 0.3, -1.4], sLx: [0, 0, 0.3, 1.4], lRx: [0, 0, 0.3, 0.15], sRx: [0, 0, 0.3, 1.5], hipY: [0, 0, 0.3, -0.34], hipRx: [0, 0.22, 0.3, 0.06], hipRy: [0, -0.3, 0.3, -0.42], aRx: [0, 0.5, 0.3, 0.35], fRx: [0, -1.94, 0.3, -2.4], aRz: [0, -0.5], spRy: [0, -0.3, 0.3, -0.58], headRx: [0, 0.16, 0.3, -0.14], headRy: [0, 0] },
  /* Halvar's: the Gyre, a step in behind his right fist as his whole body turns into it; the echoes sent out, low and forward with a
     hand flung back to either side; the Sovereign let out: bent over the lantern, arms crossed on it, then thrown wide with his chest
     to the sky; the Palm: both hands drawn back to his hips and then driven out together; the Collapse: the fire gathered between
     his hands before his chest, and let go along both arms; and the Disc, wound up across his body and thrown flat, backhand.
     (The Vault is the somersault others use, as long as the sim keeps him in the air.) */
  hvgyre:  { d: 0.42, aRx: [0, -0.3, 0.18, -0.3, 0.42, -1.6, 1, -1.45], fRx: [0, -2.1, 0.18, -2.1, 0.42, -0.05, 1, -0.2], aRz: [0, -0.3, 0.42, 0.12], aLx: [0, -0.9, 0.42, 0.6, 1, 0.3], fLx: [0, -1.7, 0.42, -1.2], spRy: [0, -0.7, 0.18, -0.75, 0.42, 0.6, 1, 0.2], hipRx: [0, 0.45, 1, 0.3], headRy: [0, 0.3, 0.42, -0.2, 1, 0], lLx: [0, -0.95, 0.7, -0.7, 1, 0], sLx: [0, 0.4, 1, 0], lRx: [0, 0.8, 0.7, 0.55, 1, 0], sRx: [0, 0.5, 1, 0] },
  hvecho:  { d: 0.4, aLx: [0, 0.5, 0.5, 0.7, 1, 0.2], aRx: [0, 0.5, 0.5, 0.7, 1, 0.2], aLz: [0, 0.9, 0.5, 1.1, 1, 0.3], aRz: [0, -0.9, 0.5, -1.1, 1, -0.3], fLx: [0, -0.3], fRx: [0, -0.3], hipRx: [0, 0.62, 0.7, 0.5, 1, 0.15], headRx: [0, -0.4, 1, 0], lLx: [0, -0.95, 0.7, -0.7, 1, 0], sLx: [0, 0.4, 1, 0], lRx: [0, 0.85, 0.7, 0.6, 1, 0], sRx: [0, 0.5, 1, 0] },
  hvsov:   { d: 0.8, hop: 0.12, aRx: [0, -0.6, 0.2, -1.0, 0.45, 0.3, 1, 0.25], aLx: [0, -0.6, 0.2, -1.0, 0.45, 0.3, 1, 0.25], aRz: [0, 0.4, 0.2, 0.5, 0.45, -1.2, 1, -1.05], aLz: [0, -0.4, 0.2, -0.5, 0.45, 1.2, 1, 1.05], fRx: [0, -1.9, 0.2, -2.1, 0.45, -0.7, 1, -0.9], fLx: [0, -1.9, 0.2, -2.1, 0.45, -0.7, 1, -0.9], hipRx: [0, 0.3, 0.2, 0.4, 0.45, -0.32, 1, -0.2], headRx: [0, 0.3, 0.2, 0.35, 0.45, -0.5, 1, -0.35], hipY: [0, -0.1, 0.2, -0.14, 0.45, 0.06, 1, 0.02] },
  hvpalm:  { d: 0.78, aRx: [0, -0.2, 0.42, 0.1, 0.52, -1.5, 0.85, -1.5, 1, -1.0], aLx: [0, -0.2, 0.42, 0.1, 0.52, -1.5, 0.85, -1.5, 1, -1.0], fRx: [0, -1.6, 0.42, -2.1, 0.52, -0.08, 0.85, -0.08, 1, -0.6], fLx: [0, -1.6, 0.42, -2.1, 0.52, -0.08, 0.85, -0.08, 1, -0.6], aRz: [0, -0.1, 0.42, -0.15, 0.52, 0.22], aLz: [0, 0.1, 0.42, 0.15, 0.52, -0.22], hipRx: [0, -0.05, 0.42, -0.12, 0.52, 0.42, 0.85, 0.38, 1, 0.1], hipY: [0, -0.08, 0.42, -0.14, 0.52, -0.1, 1, 0], headRx: [0, 0.1, 0.42, 0.12, 0.52, -0.2, 1, 0], lLx: [0, -0.3, 0.42, -0.35, 0.52, -0.7, 0.85, -0.65, 1, 0], sLx: [0, 0.5, 0.42, 0.6, 0.52, 0.5, 1, 0], lRx: [0, 0.2, 0.42, 0.25, 0.52, 0.5, 0.85, 0.45, 1, 0], sRx: [0, 0.3, 0.52, 0.2, 1, 0] },
  hvcol:   { d: 1.25, aRx: [0, -0.9, 0.55, -0.8, 0.62, -1.55, 0.9, -1.55, 1, -1.0], aLx: [0, -0.9, 0.55, -0.8, 0.62, -1.55, 0.9, -1.55, 1, -1.0], fRx: [0, -1.9, 0.55, -2.05, 0.62, -0.06, 0.9, -0.06, 1, -0.6], fLx: [0, -1.9, 0.55, -2.05, 0.62, -0.06, 0.9, -0.06, 1, -0.6], aRz: [0, 0.35, 0.55, 0.4, 0.62, 0.16], aLz: [0, -0.35, 0.55, -0.4, 0.62, -0.16], hipRx: [0, -0.1, 0.55, -0.2, 0.62, 0.3, 0.9, 0.26, 1, 0.1], hipY: [0, -0.06, 0.55, -0.12, 0.62, -0.06, 1, 0], headRx: [0, 0.2, 0.55, 0.25, 0.62, -0.15, 1, 0], lLx: [0, -0.25, 0.62, -0.6, 0.9, -0.55, 1, 0], sLx: [0, 0.4, 0.62, 0.45, 1, 0], lRx: [0, 0.2, 0.62, 0.45, 0.9, 0.4, 1, 0], sRx: [0, 0.25, 1, 0] },
  hvdisc:  { d: 0.5, aRx: [0, -0.9, 0.2, -0.8, 0.4, -1.35, 1, -1.1], aRz: [0, 0.9, 0.2, 1.0, 0.4, -0.9, 1, -0.5], fRx: [0, -1.5, 0.2, -1.6, 0.4, -0.06, 1, -0.3], spRy: [0, -0.7, 0.2, -0.8, 0.4, 0.7, 1, 0.15], hipRx: [0, 0.05, 0.4, 0.26, 1, 0.05], aLx: [0, -0.4, 0.4, 0.3], aLz: [0, 0.3, 0.4, 0.8, 1, 0.3], fLx: [0, -1.0, 0.4, -0.4], headRy: [0, -0.25, 0.4, 0.15, 1, 0], lLx: [0, 0.1, 0.4, -0.5, 1, 0], lRx: [0, 0, 0.4, 0.3, 1, 0] },
  /* Golgoth's: Overgrowth, both claws thrown up and driven into the ground before him as the roots go; Spore Burst, his arms flung wide
     and his back arched as the pods on it burst; and Mycelial Onslaught, both claws high and then sunk deep, bent over them while the
     rot goes down them into the earth (his jaw, open in each: animHero) */
  groot:   { d: 0.6, aRx: [0, -2.3, 0.14, -2.7, 0.26, -0.5, 0.75, -0.5, 1, -0.35], aLx: [0, -2.1, 0.14, -2.6, 0.26, -0.55, 0.75, -0.55, 1, -0.35], fRx: [0, -0.7, 0.14, -0.6, 0.26, -0.1], fLx: [0, -0.7, 0.14, -0.6, 0.26, -0.1], aRz: [0, -0.3, 0.26, 0.05], aLz: [0, 0.3, 0.26, -0.05], hipRx: [0, -0.15, 0.14, -0.22, 0.26, 0.55, 0.75, 0.5, 1, 0.2], hipY: [0, 0.04, 0.14, 0.06, 0.26, -0.2, 0.75, -0.18, 1, 0], headRx: [0, -0.3, 0.26, -0.15], lLx: [0, 0, 0.26, -0.4], sLx: [0, 0, 0.26, 0.45], lRx: [0, 0, 0.26, 0.3], sRx: [0, 0, 0.26, 0.4] },
  gburst:  { d: 0.66, aRx: [0, -0.6, 0.12, -0.9, 0.24, 0.25, 1, 0.2], aLx: [0, -0.6, 0.12, -0.9, 0.24, 0.25, 1, 0.2], aRz: [0, -0.4, 0.12, -0.2, 0.24, -1.25, 1, -1.1], aLz: [0, 0.4, 0.12, 0.2, 0.24, 1.25, 1, 1.1], fRx: [0, -1.4, 0.12, -1.6, 0.24, -0.5], fLx: [0, -1.4, 0.12, -1.6, 0.24, -0.5], hipRx: [0, 0.3, 0.12, 0.4, 0.24, -0.32, 1, -0.25], headRx: [0, 0.2, 0.12, 0.3, 0.24, -0.5, 1, -0.4], hipY: [0, -0.08, 0.12, -0.1, 0.24, 0.05, 1, 0.02] },
  gsink:   { d: 1.0, hop: 0.08, aRx: [0, -2.7, 0.18, -3.0, 0.3, -0.4, 0.85, -0.4, 1, -0.3], aLx: [0, -2.7, 0.18, -3.0, 0.3, -0.4, 0.85, -0.4, 1, -0.3], fRx: [0, -0.4, 0.18, -0.3, 0.3, -0.05], fLx: [0, -0.4, 0.18, -0.3, 0.3, -0.05], aRz: [0, -0.25, 0.3, 0.1], aLz: [0, 0.25, 0.3, -0.1], hipRx: [0, -0.3, 0.18, -0.35, 0.3, 0.62, 0.85, 0.58, 1, 0.3], hipY: [0, 0.05, 0.18, 0.08, 0.3, -0.28, 0.85, -0.26, 1, 0], headRx: [0, -0.5, 0.18, -0.55, 0.3, -0.25], lLx: [0, 0, 0.3, -0.55], sLx: [0, 0, 0.3, 0.7], lRx: [0, 0, 0.3, 0.35], sRx: [0, 0, 0.3, 0.55] },
  /* Nerith's: the wave sent out, both arms swept up from behind her and over; the bubble, her hands cupped at her lips and then opened as
     she blows; and the flood, the bell lifted high and rung as her other arm opens, and both brought down */
  ntide:   { d: 0.52, aRx: [0, 0.8, 0.14, 0.9, 0.4, -1.75, 1, -1.2], aLx: [0, 0.8, 0.14, 0.9, 0.4, -1.75, 1, -1.2], fRx: [0, -0.4, 0.4, -0.1, 1, -0.4], fLx: [0, -0.4, 0.4, -0.1, 1, -0.4], aRz: [0, -0.5, 0.4, -0.15], aLz: [0, 0.5, 0.4, 0.15], hipRx: [0, 0.3, 0.14, 0.34, 0.4, -0.12, 1, 0], hipY: [0, -0.08, 0.4, 0.1, 1, 0], headRx: [0, 0.1, 0.4, -0.15] },
  nbubble: { d: 0.62, aRx: [0, -1.15, 0.3, -1.2, 0.46, -1.35, 1, -1.0], aLx: [0, -1.15, 0.3, -1.2, 0.46, -1.35, 1, -1.0], fRx: [0, -2.0, 0.3, -2.1, 0.46, -0.5, 1, -0.7], fLx: [0, -2.0, 0.3, -2.1, 0.46, -0.5, 1, -0.7], aRz: [0, 0.5, 0.3, 0.55, 0.46, -0.5, 1, -0.4], aLz: [0, -0.5, 0.3, -0.55, 0.46, 0.5, 1, 0.4], headRx: [0, -0.25, 0.3, -0.3, 0.46, 0.2, 1, 0], hipRx: [0, -0.16, 0.3, -0.2, 0.46, 0.2, 1, 0.05] },
  nflood:  { d: 1.05, hop: 0.26, aRx: [0, -2.6, 0.2, -3.0, 0.5, -2.95, 0.64, -0.7, 1, -0.6], fRx: [0, -0.3, 0.5, -0.1, 0.64, -0.25], aRz: [0, -0.2, 0.5, -0.12, 0.64, -0.9, 1, -0.6], aLx: [0, -0.9, 0.2, -1.6, 0.5, -1.9, 0.64, -0.7, 1, -0.5], fLx: [0, -0.6, 0.5, -0.2], aLz: [0, 0.5, 0.2, 1.1, 0.5, 1.2, 0.64, 1.0, 1, 0.6], headRx: [0, -0.3, 0.5, -0.45, 0.64, 0.25, 1, 0], hipRx: [0, -0.1, 0.5, -0.18, 0.64, 0.26, 1, 0], spRy: [0, -0.2, 0.5, 0.25, 0.64, 0] },
  lrise: { d: 0.44, hipRx: [0, 0.26, 0.46, 0.02, 1, 0], hipY: [0, -0.06, 0.46, 0.04, 1, 0], spRy: [0, 0.5, 0.2, 0.55, 0.46, -0.45, 1, 0], headRx: [0, 0.15, 0.46, -0.12, 1, 0] },
};
const CLIP_CH = ['aLx', 'fLx', 'aLz', 'aRx', 'fRx', 'aRz', 'lLx', 'lRx', 'sLx', 'sRx', 'hipRx', 'spRy', 'headRx', 'headRy'];
/* which clip each hero plays for skill 1, skill 2 and the ultimate ([name, seconds] overrides the length); entries 3..5 are for
   their second casts, 6..8 for a second form's, 9..11 for third casts. A skin may bring a set of its own (clips). */
const HERO_CLIPS = { bram: ['rush', 'guard', 'leap', null, 'heave'], thorn: ['throw', 'slam', 'pull'], kaela: ['cadA', 'lunge', 'roar', 'cadB', null, null, null, null, null, 'cadC'], rook: [['slam', 0.78], 'roar', null], vex: ['throw', 'sweep', 'stab'],
  tavi: ['throw', 'fanout', 'vault', 'lunge', 'pull', 'vault'],
  kiri: ['toss', 'bolt', 'roar', null, null, null, 'vault', 'lunge', 'roar'],       // 6..8: the Tiger's leap, rush and the turn back
  lyra: ['bolt', 'channel', 'invoke'], zephyr: ['bolt', 'channel', 'beam'], orin: ['ward', 'throw', 'lobL'], mira: ['shot', 'toss', 'focus'], sera: ['channel', 'bolt', 'invoke'], miel: ['send', 'ward', 'queen'], hesta: ['rush', 'gong', 'raise'], sorrel: ['fade', 'lobL', 'aim', null, null, 'recoil'],
  halvar: ['hvgyre', 'hvecho', 'hvsov', 'hvpalm', ['vault', 0.42], 'hvcol', 'hvdisc', null, null],       // (0 the Gyre, 1 the echoes, 2 the Sovereign; 3 the Palm, 4 the Vault, 5 the Collapse; 6 the Disc)
  odile: ['lthrust', null, 'lsalute', null, 'lrise'],
  senka: ['nfling', 'mothleap', 'snuff'],
  zephyrus: ['zdash', 'zgale', 'zcrash'], caelen: ['wspike', 'wmirror', 'wstorm'], sari: ['cgears', 'crift', 'cglass'], hana: ['hcrane', 'hstorm', 'hfold', null, 'hstep'],
  vance: ['vblast', 'lobL', 'vanchor', null, 'vvent', null], golgoth: ['groot', 'gburst', 'gsink'],
  zarek: ['zthrust', 'zplant', 'zcall', null, null, null, null, null, null, null, null, null, 'zhurl'],
  nerith: ['ntide', 'nbubble', 'nflood'],
  ravel: ['rlift', 'rfray', 'rtheft', 'rswing', null, 'rcast'],       // (5: whatever he has stolen: castI 6)
  sable: ['fflare', 'fvent', 'fcall', null, null, 'fdrop', null, null, null, null, null, null, 'fsend', 'fhome'] };       // (12: Grounding Spire, his fourth skill: castI 13)       // (vance 1: the canister, lobbed with his left hand; 4: Recoil Vent)       // (1: Anneal is a pose she holds, not a motion: s.kneel; 4: Rise. What her sword does in each is in longStep)       // (sorrel 5: each round of the four)
/* a hero as it was before it was made over (a recording of an older match): the clips of the kit it had then */
const CLIPS_WAS = { halvar: ['raise', 'lunge', 'roar', null, null, null, 'lunge', 'roar', 'leap'] };
function KF(u, a) { if (u <= a[0]) return a[1]; for (let i = 2; i < a.length; i += 2) if (u <= a[i]) return lerp(a[i - 1], a[i + 1], smooth((u - a[i - 2]) / (a[i] - a[i - 2]))); return a[a.length - 1]; }
/* a two-form hero's view follows the unit's form: which of Kiri's two looks is shown (formOn), how she stands and strikes */
function applyForm(v, f) {
  const B = v.b; v.form = f;
  if (B.sov) { for (const n of ['sov', 'sovB', 'sovH', 'sovL', 'sovR', 'sovT']) B[n].visible = !!f; B.hvTop.visible = !f; v.sovK = f ? 0.001 : 0; return; }       // Halvar: the Sovereign let out, or gone back into the lantern (how it stands: animHero)
  if (v.style0 === undefined) v.style0 = v.style; v.style = f ? 'claw' : v.style0;
  if (v.key === 'kiri') { for (const n in B) { if (n.endsWith('_k0')) B[n].visible = !f; else if (n.endsWith('_k1')) B[n].visible = !!f; }
    B.legL.rotation.z = f ? 0.34 : 0; B.legR.rotation.z = f ? -0.34 : 0; B.shinL.rotation.z = f ? -0.3 : 0; B.shinR.rotation.z = f ? 0.3 : 0; }       // (the Assassin stands wide)
}
function startClip(v, i) {
  const was = CLIPS_WAS[v.key] && v.u && v.u.def && v.u.def !== HEROES[v.key], set = was ? CLIPS_WAS[v.key] : (SKINS[v.key][v.skin] || {}).clips || HERO_CLIPS[v.key], spec = set && (set[i] !== undefined ? set[i] : set[i % 3]); v.clipI = i % 3; v.clipX = i; if (!spec) { v.clip = null; return; }
  const arr = Array.isArray(spec); v.clip = CLIPS[arr ? spec[0] : spec]; v.clipD = arr ? spec[1] : v.clip.d; v.clipU = 0;
}
const _p = {};
/* s: { moving, speed (m/s), atk (-1 or 0..1), cast (0..1), dash, leap, spin, stun, air (0, or 0..1 through a knock-up), recall, dead (0..1) } */
/* ---------------- cloth ----------------
   Each chain is a damped pendulum per hinge, pushed by the wind of the hero's own movement (measured from how the model actually moved
   this frame, so dashes, leaps, knock-backs and blinks all count), flung out by turning, lifted by falling, and never quite still.
   rest: how it hangs; kv: how easily the wind takes it; K, D: spring and damping; fl: flutter; min: it cannot swing through the body. */
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; }
const CLOTH = {
  cape:  { rest: 0.07, kv: 0.3, K: 62, D: 4.4, fl: 0.05, min: 0.03 },
  scarf: { rest: 0.10, kv: 0.36, K: 46, D: 3.8, fl: 0.09, min: 0.03 },
  tails: { rest: 0.14, kv: 0.32, K: 52, D: 4.2, fl: 0.08, min: 0.04 },
  wtail: { rest: 0.16, kv: 0.34, K: 44, D: 3.6, fl: 0.09, min: 0.05 },
  pony:  { rest: 0.22, kv: 0.24, K: 85, D: 6.0, fl: 0.03, min: 0.05 },
  veil:  { rest: 0.06, kv: 0.3, K: 50, D: 4.2, fl: 0.07, min: 0.02 },
};
function clothInit(v) {
  v.cloth = [];
  for (const n in CLOTH) { const b0 = v.b[n]; if (!b0) continue; const d = CLOTH[n], bs = [b0]; for (let i = 1; i < CLOTH_N && v.b[n + i]; i++) bs.push(v.b[n + i]);
    v.cloth.push({ d, bs, x: bs.map((_, i) => i ? 0 : d.rest), z: bs.map(() => 0), vx: bs.map(() => 0), vz: bs.map(() => 0), ph: Math.random() * 9 }); }
  v.cq = { x: 0, y: 0, z: 0, yaw: 0, vf: 0, vl: 0, vy: 0, w: 0, on: false };
}
function clothStep(v, t, dt, flare) {
  if (!v.cloth) clothInit(v); if (!v.cloth.length || dt <= 0) return;
  const B = v.b, q = v.cq, P = v.root ? v.root.position : null, face = v.o.rotation.y, yaw = face + B.body.rotation.y + B.spine.rotation.y, h0 = Math.min(dt, 0.1);
  let vf = 0, vl = 0, vy = 0, w = 0;
  if (q.on) {
    w = clamp(angDiff(yaw, q.yaw) / h0, -26, 26);
    if (P) { let dx = P.x - q.x, dy = P.y - q.y, dz = P.z - q.z; if (dx * dx + dz * dz > 9) { dx = dz = dy = 0; flare += 0.9; }       // a blink: no wind, just a jolt
      const sn = Math.sin(face), cs = Math.cos(face); vf = clamp((dx * sn + dz * cs) / h0, -6, 15); vl = clamp((dx * cs - dz * sn) / h0, -9, 9); vy = clamp(dy / h0, -9, 9); }
  }
  if (P) { q.x = P.x; q.y = P.y; q.z = P.z; } q.yaw = yaw; q.on = true;
  const sm = Math.min(1, h0 * 14); q.vf += (vf - q.vf) * sm; q.vl += (vl - q.vl) * sm; q.vy += (vy - q.vy) * sm; q.w += (w - q.w) * sm;
  const wind = Math.hypot(q.vf, q.vl), busy = 0.35 + Math.min(1.7, wind * 0.3 + Math.abs(q.w) * 0.06 + flare), n = Math.max(1, Math.min(6, Math.ceil(h0 / 0.0168))), h = h0 / n;
  for (const c of v.cloth) {
    const d = c.d, tx = d.rest + clamp(d.kv * q.vf, -0.3, 1.3) + clamp(-q.vy * 0.17, -0.35, 0.9) + Math.min(1.15, q.w * q.w * 0.007) + flare * 0.55, tz = clamp(-d.kv * q.vl + q.w * 0.085, -0.9, 0.9), m = c.bs.length;
    for (let s = 0; s < n; s++) for (let i = 0; i < m; i++) {
      const g = i ? 0.34 : m > 1 ? 0.6 : 1, K = d.K / (1 + i * 0.55), fl = Math.sin(t * (5.2 + i * 1.9) + c.ph - i * 1.4) * d.fl * busy * (1 + i * 0.6);
      const gx = tx * g + fl - (i ? c.vx[i - 1] * 0.07 : 0), gz = tz * g + Math.cos(t * (4.1 + i * 1.3) + c.ph * 1.7 - i) * d.fl * busy * 0.7 - (i ? c.vz[i - 1] * 0.07 : 0);       // a piece lags the one above it: that is the whip
      c.vx[i] += ((gx - c.x[i]) * K - c.vx[i] * d.D) * h; c.x[i] += c.vx[i] * h; c.vz[i] += ((gz - c.z[i]) * K - c.vz[i] * d.D) * h; c.z[i] += c.vz[i] * h;
      const lo = i ? -0.45 : d.min; if (c.x[i] < lo) { c.x[i] = lo; if (c.vx[i] < 0) c.vx[i] *= -0.25; } else if (c.x[i] > 1.55) { c.x[i] = 1.55; c.vx[i] = 0; }
      if (c.z[i] > 0.95) { c.z[i] = 0.95; c.vz[i] = 0; } else if (c.z[i] < -0.95) { c.z[i] = -0.95; c.vz[i] = 0; }
    }
    for (let i = 0; i < m; i++) { c.bs[i].rotation.x = c.x[i]; c.bs[i].rotation.z = c.z[i]; }
  }
}
/* ---------------- recall ----------------
   Six seconds of waiting for the way home, and every hero waits in their own manner. Each function poses the hero for moment T (seconds
   in) and progress k (0..1); R takes what the pose channels cannot hold: lift, lean, head tilt, a slow turn (yaw) or a steady spin. */
const _rq = { y: 0, rx: 0, hz: 0, yaw: null, spin: 0, wp: 0, gz: null };       // wp: a turn of what the right hand holds, about the grip
function kneel(p, d) { p.hipY -= 0.34 * d; p.lLx = lerp(p.lLx, -1.4, d); p.sLx = lerp(p.sLx, 1.4, d); p.lRx = lerp(p.lRx, 0.15, d); p.sRx = lerp(p.sRx, 1.5, d); p.hipRx = lerp(p.hipRx, 0.1, d); }
const RECALL = {
  ravel(p, R, T, k) {      // the cane stood before him, he draws a circle in the air with his free hand, and again, and a last time over his head; and bows, and is gone
    const u = smooth(seg01(k, 0.8, 0.95)), a = T * 3.4; p.aRx = lerp(-0.72, -0.35, u); p.fRx = lerp(-0.86, -0.8, u); p.aRz = lerp(0.06, -0.3, u); p.aLx = lerp(-1.45 + 0.34 * Math.sin(a), -0.75, u); p.fLx = lerp(-0.7 + 0.26 * Math.cos(a), -2.1, u); p.aLz = lerp(0.12 + 0.3 * Math.cos(a), -0.5, u);
    p.hipRx = lerp(0.02, 0.5, u); p.headRx = lerp(-0.06, 0.3, u); p.headRy = lerp(0.1 * Math.cos(a), 0, u); p.spRy = 0.05 * Math.sin(a) * (1 - u); },
  sable(p, R, T, k) {      // the rifle grounded at her side, she winds the hawk on her wrist with a fingertip and looks it over; at the last the arm goes up, and it is off, and she after it
    const u = smooth(seg01(k, 0.82, 0.94)), w = Math.sin(T * 5) * (1 - u); p.aLx = lerp(-0.95, -2.75, u); p.fLx = lerp(-1.35, -0.15, u); p.aLz = lerp(0.16, 0.3, u); p.aRx = lerp(-0.95 + w * 0.04, -0.2, u); p.fRx = lerp(-1.75 + w * 0.09, -0.4, u); p.aRz = lerp(0.42, -0.2, u);
    p.headRx = lerp(0.2, -0.45, u); p.headRy = 0.25 * (1 - u); p.spRy = 0.12 * (1 - u); p.hipRx = lerp(0.02, -0.08, u); R.y = u * 0.05; },
  nerith(p, R, T, k) {      // she lets herself hang in the water: arms adrift, turning slowly, going up and down on the beat of her bell; at the last both arms go down and she is drawn up like a breath
    const u = smooth(seg01(k, 0.82, 0.94)), w = Math.sin(T * 1.6); p.aRx = lerp(-0.6 + w * 0.2, 0.25, u); p.aLx = lerp(-0.6 - w * 0.2, 0.25, u); p.aRz = lerp(-1.05 - w * 0.15, -0.15, u); p.aLz = lerp(1.05 - w * 0.15, 0.15, u); p.fRx = -0.45; p.fLx = -0.45; p.headRx = lerp(0.12, -0.5, u); R.y = 0.1 + Math.sin(T * 2.2) * 0.07 + u * 0.12; R.spin = 0.35 + u * 2; },
  bram(p, R, T, k) {       // the oath: weapon held high, a fist beaten on the breastplate
    const beat = Math.pow(Math.max(0, Math.sin(T * 4.4)), 6); p.aRx = -2.95; p.fRx = -0.05; p.aRz = -0.12; p.aLx = -0.95; p.fLx = -2.15 + beat * 0.55; p.aLz = -0.28; p.headRx = -0.28; p.hipRx = -0.05; R.y = beat * 0.035; },
  thorn(p, R, T, k) {      // one knee, a palm flat on the earth, head bowed
    kneel(p, 1); p.aRx = -0.62; p.fRx = -0.12; p.aRz = 0.1; p.aLx = -1.05; p.fLx = -1.25; p.aLz = -0.1; p.headRx = 0.42 + Math.sin(T * 1.6) * 0.04; p.hipRx = 0.3; },
  kaela(p, R, T, k) {      // the duelist's salute: blade upright before the face, then swept down into a bow
    const u = smooth(seg01(k, 0.78, 0.92)); p.aRx = lerp(-1.38, 0.25, u); p.fRx = lerp(-1.78, -0.1, u); p.aRz = lerp(0.26, -0.55, u); p.aLx = 0.55; p.fLx = -1.35; p.aLz = -0.22; p.headRx = lerp(-0.12, 0.4, u); p.hipRx = lerp(0, 0.3, u); },
  rook(p, R, T, k) {       // showing off: both arms flexed, then fists pounded together, over and over
    const ph = (T % 2.4) / 2.4, fx = ph < 0.55, pulse = Math.sin(T * 9) * 0.12, hit = Math.pow(Math.max(0, Math.sin(T * 7.5)), 4);
    if (fx) { p.aLz = 1.4; p.aRz = -1.4; p.aLx = p.aRx = -0.1; p.fLx = p.fRx = -2.25 + pulse; p.headRx = -0.3; R.y = Math.abs(pulse) * 0.1; }
    else { p.aLx = p.aRx = -0.95; p.aLz = -0.5 + hit * 0.22; p.aRz = 0.5 - hit * 0.22; p.fLx = p.fRx = -1.25; p.headRx = 0.1; p.hipRx = 0.12; R.y = -hit * 0.03; } },
  vex(p, R, T, k) {        // folded into the dark: crouched, arms crossed, turning slowly
    if (!p.hov) { p.hipY -= 0.3; p.lLx = p.lRx = -1.15; p.sLx = p.sRx = 1.85; } p.aLx = p.aRx = -0.9; p.fLx = p.fRx = -2.2; p.aLz = -0.58; p.aRz = 0.58; p.headRx = 0.32; p.hipRx = 0.18; R.spin = 2.1; },
  tavi(p, R, T, k) {       // the whirl: one arm to the sky, one to the earth, faster and faster
    p.aRx = p.aLx = 0; p.aRz = -2.0; p.aLz = 1.05; p.fRx = p.fLx = -0.15; p.lLx = -0.45; p.sLx = 0.85; R.hz = 0.24; R.spin = 3.5 + k * 9.5; R.y = 0.03; },
  kiri(p, R, T, k) {       // a shrine dance: arms swept side to side, a step with each sweep
    const f = T * 2.3, sn = Math.sin(f), cs = Math.cos(f); p.aRz = -0.95 - sn * 0.55; p.aLz = 0.95 - sn * 0.55; p.aRx = -0.65 + cs * 0.42; p.aLx = -0.65 - cs * 0.42; p.fRx = p.fLx = -0.55;
    p.lLx = -Math.max(0, sn) * 0.55; p.sLx = Math.max(0, sn) * 0.95; p.lRx = -Math.max(0, -sn) * 0.55; p.sRx = Math.max(0, -sn) * 0.95; R.hz = sn * 0.2; R.yaw = Math.sin(f * 0.5) * 0.8; R.y = Math.abs(sn) * 0.04; },
  lyra(p, R, T, k) {       // afloat, legs folded, staff upright, turning like a slow planet
    p.hipY += 0.3 + Math.sin(T * 1.8) * 0.05; p.lLx = p.lRx = -1.45; p.sLx = p.sRx = 2.1; p.aLx = -0.5; p.fLx = -1.2; p.aLz = 0.36; p.aRx = -0.72; p.fRx = -1.32; p.aRz = -0.42; p.headRx = -0.12 - k * 0.25; p.hipRx = -0.05; R.spin = 1.25; },
  zephyr(p, R, T, k) {     // taken by the wind: arms swept back, rising in a tightening spiral
    p.aLx = p.aRx = 0.75; p.aLz = 0.8; p.aRz = -0.8; p.fLx = p.fRx = -0.1; p.hipRx = 0.36; p.headRx = -0.38; p.lLx = 0.32; p.lRx = 0.14; p.sLx = 0.5; p.sRx = 0.62; R.spin = 2 + k * k * 11; R.y = 0.12 + k * k * 0.85; },
  orin(p, R, T, k) {       // the warden's vigil: on one knee, his leaf set point-down in the earth and both hands on its hilt, watching the tree line; then up, and the leaf held to the sky
    const u = smooth(seg01(k, 0.8, 0.9)), d = 1 - u; kneel(p, d);
    p.aRx = lerp(-2.9, -0.62, d); p.fRx = lerp(-0.1, -0.92, d); p.aRz = lerp(-0.12, 0.36, d); p.aLx = lerp(0.15, -0.62, d); p.fLx = lerp(-0.35, -0.92, d); p.aLz = lerp(0.22, -0.36, d);
    p.headRy = Math.sin(T * 1.25) * 0.6 * d; p.headRx = lerp(-0.5, 0.06, d); p.hipRx = lerp(-0.04, 0.16, d); R.wp = -(p.aRx + p.fRx) + lerp(-HP2, HP2, d); },
  mira(p, R, T, k) {       // can't stand still: hopping on the spot, waving for the bird
    const h = Math.abs(Math.sin(T * 5.2)); R.y = h * 0.17; p.lLx = p.lRx = -0.28 * h; p.sLx = p.sRx = 0.55 * h; p.aRx = -2.78; p.aRz = -0.35 + Math.sin(T * 10.4) * 0.42; p.fRx = -0.3; p.aLz = 0.5; p.aLx = -0.1; R.hz = Math.sin(T * 5.2) * 0.14; R.yaw = Math.sin(T * 2.6) * 0.32; },
  sera(p, R, T, k) {       // a prayer on both knees; at the last her arms open and she rises into the light
    const u = smooth(seg01(k, 0.72, 0.93)); p.hipY -= 0.34 * (1 - u * 0.6); p.lLx = p.lRx = 0.1; p.sLx = p.sRx = lerp(1.55, 0.9, u); p.aLx = p.aRx = lerp(-0.78, -2.45, u); p.fLx = p.fRx = lerp(-1.92, -0.3, u); p.aLz = lerp(-0.3, 0.72, u); p.aRz = lerp(0.3, -0.72, u);
    p.headRx = lerp(0.36, -0.48, u); p.hipRx = 0.04; R.y = u * 0.18 + Math.sin(T * 2) * 0.01; },
  miel(p, R, T, k) {       // calling the hive home: down on one knee with the crook planted, a hand held out for them to settle on, her head following one bee and then another; then up, and the crook raised
    const u = smooth(seg01(k, 0.8, 0.92)), d = 1 - u; kneel(p, d);
    p.aRx = lerp(-2.7, -0.95, d); p.fRx = lerp(-0.15, -0.75, d); p.aRz = lerp(-0.2, -0.3, d); p.aLx = lerp(-0.4, -1.05, d); p.fLx = lerp(-0.3, -0.75 + Math.sin(T * 2.2) * 0.07, d); p.aLz = lerp(0.3, 0.42, d);
    p.headRy = Math.sin(T * 1.5) * 0.55 * d; p.headRx = lerp(-0.42, -0.12 + Math.sin(T * 3) * 0.1, d); p.hipRx = lerp(-0.06, 0.1, d); },
  senka(p, R, T, k) {      // winding up his thread: the bodkin held upright before him, his other hand going round and round it; at the last both go up, and his wings open
    const u = smooth(seg01(k, 0.82, 0.94)), f = T * 5.5; p.aRx = lerp(-0.55, -2.6, u); p.fRx = lerp(-1.05, -0.3, u); p.aRz = lerp(0.3, -0.2, u);
    p.aLx = lerp(-0.85 + Math.sin(f) * 0.2, -2.6, u); p.fLx = lerp(-1.55 + Math.cos(f) * 0.16, -0.3, u); p.aLz = lerp(-0.42 + Math.cos(f) * 0.14, 0.2, u); p.headRx = lerp(0.2, -0.4, u); p.headRy = lerp(-0.12, 0, u); p.hipRx = lerp(0.05, -0.08, u); R.wp = lerp(-1.1, 0, u); R.y = u * 0.05; },
  zephyrus(p, R, T, k) {      // down on one knee behind the glaive, which stands upright before him in both hands, his head bowed and his wings half open; at the last he is up, the glaive lifted high, and his wings go wide
    const u = smooth(seg01(k, 0.8, 0.92)), d = 1 - u; kneel(p, d);
    p.aRx = lerp(-2.85, -0.95, d); p.fRx = lerp(-0.2, -0.95, d); p.aRz = lerp(-0.25, 0.22, d); p.aLx = lerp(-0.5, -1.15, d); p.fLx = lerp(-0.4, -1.05, d); p.aLz = lerp(0.6, -0.42, d);
    p.headRx = lerp(-0.45, 0.3 + Math.sin(T * 1.4) * 0.04, d); p.hipRx = lerp(-0.08, 0.14, d); R.gz = lerp(0, -0.12, d); R.wp = lerp(0.05, 0.42, d); R.y = u * 0.05; },
  hana(p, R, T, k) {      // the blade grounded at her side and the shears held up before her, working: she cuts the air into shapes while her cranes close in; at the last both arms open
    const u = smooth(seg01(k, 0.82, 0.94)), f = T * 5;
    p.aRx = lerp(-0.2, -1.9, u); p.fRx = lerp(-0.25, -0.3, u); p.aRz = lerp(-0.3, -0.7, u); p.aLx = lerp(-1.0 + Math.sin(f * 0.5) * 0.12, -1.9, u); p.fLx = lerp(-1.25 + Math.cos(f * 0.5) * 0.1, -0.3, u); p.aLz = lerp(-0.12, 0.7, u);
    p.headRx = lerp(0.12, -0.35, u); p.headRy = lerp(0.2, 0, u); p.hipRx = lerp(0.04, -0.08, u); R.y = u * 0.05; R.snip = (1 - u) * (0.5 + 0.5 * Math.sin(f)); },
  sari(p, R, T, k) {      // her staff stood before her and the gauntlet hand winding at the air beside it, round and round, as one winds a clock; at the last she lets go and both arms go up
    const u = smooth(seg01(k, 0.82, 0.94)), f = T * 4.2;
    p.aLx = lerp(-0.85, -1.4, u); p.fLx = lerp(-0.95, -0.2, u); p.aLz = lerp(-0.1, 0.2, u); p.aRx = lerp(-1.1 + Math.sin(f) * 0.22, -2.6, u); p.fRx = lerp(-1.35 + Math.cos(f) * 0.2, -0.3, u); p.aRz = lerp(0.35 + Math.cos(f) * 0.14, -0.25, u);
    p.headRx = lerp(0.14, -0.4, u); p.headRy = lerp(-0.16, 0, u); p.hipRx = lerp(0.04, -0.08, u); R.y = u * 0.05; },
  halvar(p, R, T, k) {     // down on one knee, his head bowed, both hands cupped about the lantern while it burns up; at the last he opens them and looks up
    const u = smooth(seg01(k, 0.8, 0.94)); kneel(p, 1); p.aLx = lerp(-0.55, -0.2, u); p.fLx = lerp(-1.75, -0.9, u); p.aLz = lerp(-0.3, 0.7, u); p.aRx = lerp(-0.55, -0.2, u); p.fRx = lerp(-1.75, -0.9, u); p.aRz = lerp(0.3, -0.7, u); p.headRx = lerp(0.36, -0.3, u); p.hipRx = 0.14; R.y = Math.sin(T * 1.7) * 0.008; },
  golgoth(p, R, T, k) {       // he roots himself: down on his knees with both claws sunk in the earth and his head bowed, breathing slow, the light of his pods swelling with each breath (the roots and the glow: the view). At the last he lifts his head
    const u = smooth(seg01(k, 0.84, 0.95)), br = Math.sin(T * 1.25); kneel(p, 1);
    p.aRx = -0.72; p.aLx = -0.72; p.fRx = p.fLx = -0.12; p.aRz = -0.12; p.aLz = 0.12; p.hipRx = lerp(0.36, 0.1, u); p.headRx = lerp(0.3 + br * 0.05, -0.3, u); R.y = br * 0.012; },
  vance(p, R, T, k) {      // the cannon up on his shoulder and his other hand on his hip; he looks the sky over while the boiler blows off what it holds (the steam: the view). At the last he straightens and his face lifts
    const u = smooth(seg01(k, 0.82, 0.94));
    p.aRx = -1.0; p.fRx = -2.4 + Math.sin(T * 1.3) * 0.03; p.aRz = -0.1; p.aLx = 0.3; p.fLx = -1.5; p.aLz = 0.62; p.spRy = 0.08; p.lLx = p.sLx = p.lRx = p.sRx = 0; p.hipY += 0.012;
    p.headRx = lerp(-0.12, -0.42, u); p.headRy = Math.sin(T * 0.8) * 0.3 * (1 - u); p.hipRx = lerp(0.0, -0.08, u); R.y = u * 0.05; },
  caelen(p, R, T, k) {      // his lance stood on the ground before him, his crystal hand lifted, palm up, the shards going round over it; at the last he lifts it higher and his face after it
    const u = smooth(seg01(k, 0.8, 0.94));
    p.aRx = -0.75; p.fRx = -0.85; p.aRz = 0.1; R.wp = 0.03; p.aLx = lerp(-1.25, -2.5, u) + Math.sin(T * 1.7) * 0.04; p.fLx = lerp(-1.1, -0.35, u); p.aLz = lerp(0.2, 0.35, u);
    p.headRx = lerp(0.12, -0.4, u); p.headRy = lerp(0.22, 0, u); p.hipRx = lerp(0.03, -0.08, u); R.y = u * 0.05; },
  odile(p, R, T, k) {      // the blade upright before her in both hands, turned slowly so that the light runs along it (longStep); at the last her face lifts to it
    p.headRx = lerp(0.12, -0.3, smooth(seg01(k, 0.8, 0.95))); p.hipRx = -0.03; R.y = 0.015 + Math.sin(T * 1.5) * 0.01; },
  sorrel(p, R, T, k) {     // the long watch: on one knee with the gun across it, her head turning along the skyline; then up, and the gun raised to the sky
    const u = smooth(seg01(k, 0.8, 0.92)), d = 1 - u; kneel(p, d);
    p.aRx = lerp(-2.75, -0.75, d); p.fRx = lerp(-0.1, -0.7, d); p.aRz = lerp(-0.1, 0.25, d); p.aLx = lerp(-0.3, -1.05, d); p.fLx = lerp(-0.3, -0.85, d); p.aLz = lerp(0.25, -0.5, d);
    p.headRy = Math.sin(T * 1.1) * 0.65 * d; p.headRx = lerp(-0.45, 0.04, d); p.hipRx = lerp(-0.04, 0.14, d); },
  hesta(p, R, T, k) {      // a slow measure beaten on the gong held out before her, her head bowed over it; at the last the gong goes up over her head
    const u = smooth(seg01(k, 0.8, 0.92)), beat = Math.pow(Math.max(0, Math.sin(T * 3.2)), 5) * (1 - u);
    p.aLx = lerp(-1.25, -2.9, u); p.fLx = lerp(-0.7, -0.15, u); p.aLz = lerp(-0.25, 0.1, u);
    p.aRx = lerp(-1.25 + beat * 0.2, -0.3, u); p.aRz = lerp(-1.0 + beat * 1.45, -1.1, u); p.fRx = lerp(-0.75 + beat * 0.35, -0.5, u);
    p.headRx = lerp(0.22, -0.45, u); p.hipRx = lerp(0.06, -0.1, u); R.y = beat * 0.02; },
};
/* ---------- Odile's long blade: a sword held in two hands ----------
   Her arms do not carry the sword: the sword leads her arms. Each frame it is given a place and a heading in the space of her chest
   (a LONG pose: where the right hand is, which way the blade points, which way its edge leads, and where along it the left hand
   holds), both arms are bent to reach it, and the blade is turned in the right hand to its heading. In that space +x is her left,
   +y up and +z before her; her shoulders are at (+-0.24, 0.46, 0) and a hand reaches 0.54 from its shoulder.
   v.lg: c, where the sword is now; g, how much of all this holds (none of it while she is thrown, stunned or fallen: then she has
   it in one hand, as STANCE.long); fk, her arms as they would be without it; out, seconds left of the end of the cut she steps
   out of the glass with. */
const LONG = {
  //        the right hand         the blade points        its edge leads         the left hand (along the blade from the right; -0.16: on the grip, nearer the pommel)
  guard:   [ 0.02, 0.18, 0.32,     0.05, 0.71, 0.70,       0.0, -0.7, 0.71,       -0.16],       // before her, the point at the height of a face
  carry:   [-0.10, 0.30, 0.26,    -0.45, 0.85, -0.27,      0.5, 0.0, -0.85,       -0.16],       // on the move: at her right shoulder, the blade up and back
  w1:      [-0.20, 0.60, 0.16,    -0.28, 0.80, -0.53,      0.3, -0.3, -0.9,       -0.16],       // gathered high on her right, the blade back over her shoulder,
  m1:      [-0.04, 0.42, 0.34,     0.08, 0.55, 0.83,       0.2, -0.8, 0.55,       -0.16],
  s1:      [ 0.06, 0.14, 0.30,     0.42, -0.30, 0.86,      0.45, -0.85, -0.25,    -0.16],       // and cut down across to her low left
  w2:      [ 0.10, 0.14, 0.22,     0.55, -0.25, -0.80,     -0.6, -0.3, -0.75,     -0.16],       // gathered low on her left, the blade behind her,
  m2:      [ 0.02, 0.20, 0.34,     0.30, -0.15, 0.94,      -0.5, 0.6, 0.6,        -0.16],
  s2:      [-0.12, 0.40, 0.34,    -0.50, 0.62, 0.60,       -0.6, 0.5, -0.6,       -0.16],       // and cut up across to her high right
  draw:    [ 0.02, 0.36, 0.34,     0.0, -0.05, 1.0,        0.0, -1.0, 0.0,        -0.16],       // drawn back to her chest, the point at them,
  thrust:  [ 0.0, 0.34, 0.43,      0.0, -0.07, 1.0,        0.0, -1.0, 0.0,        -0.16],       // and sent out
  salute:  [ 0.0, 0.79, 0.34,      0.0, 1.0, 0.03,         1.0, 0.0, 0.0,         -0.16],       // upright before her face
  sweep:   [-0.14, 0.18, 0.28,    -0.75, -0.35, 0.56,      -0.5, 0.2, -0.8,       -0.16],       // and swept down to her right
  upright: [ 0.0, 0.42, 0.34,      0.0, 1.0, 0.0,          1.0, 0.0, 0.0,         -0.16],
  out:     [ 0.10, 0.20, 0.26,     0.85, -0.15, 0.50,      0.5, 0.1, -0.85,       -0.16],       // the end of a cut across
  level:   [-0.28, 0.30, 0.31,     0.97, 0.12, 0.20,       0.0, 0.6, 0.8,          0.44],       // laid level before her, her left hand under the flat of it
  rest:    [-0.06, 0.32, 0.24,    -0.38, 0.50, -0.78,      0.4, 0.3, -0.85,       -0.16],       // laid back on her right shoulder
  look:    [-0.26, 0.60, 0.37,     0.98, 0.10, 0.12,       0.0, 0.3, 0.95,         0.42],       // held level before her eyes, to look in the flat of it
};
const _lgT = new Float64Array(10), _lgB = new Float64Array(10), _lgA = new Float64Array(10), _lgM = new THREE.Matrix4(), _lgQ = new THREE.Quaternion(), _lgQ2 = new THREE.Quaternion(), _lgQ0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(HP2, 0, 0));
function lgSet(T, P) { for (let i = 0; i < 10; i++) T[i] = P[i]; }
function lgMix(T, P, w) { if (w <= 0) return; for (let i = 0; i < 10; i++) T[i] += (P[i] - T[i]) * w; }
function lgBez(T, W, M, S, u) { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; for (let i = 0; i < 10; i++) T[i] = a * W[i] + b * (2 * M[i] - (W[i] + S[i]) / 2) + c * S[i]; }       // from W to S by way of M
function lgCut(T, base, W, M, S, A) {       // a cut over an attack's 0..1: gathered by 0.36, loosed at 0.42, home at 0.6 (when the blow lands), held, and back
  if (A < 0.42) { lgSet(T, base); lgMix(T, W, smooth(A / 0.36)); }
  else if (A < 0.6) { const u = (A - 0.42) / 0.18; lgBez(T, W, M, S, u * (0.3 + 0.7 * u)); }
  else { lgSet(T, S); if (A > 0.72) lgMix(T, base, smooth((A - 0.72) / 0.28)); }
}
/* bend an arm so that what is l2 beyond its elbow comes to (tx, ty, tz) in the space of her chest, the elbow toward the pole
   (px, py, pz); w: how much of that, over what the arm was doing */
function armReach(arm, fore, tx, ty, tz, px, py, pz, l2, w) {
  const l1 = 0.27, S = arm.position; let ax = tx - S.x, ay = ty - S.y, az = tz - S.z, d = Math.sqrt(ax * ax + ay * ay + az * az);
  const dm = l1 + l2 - 0.003, dn = Math.abs(l1 - l2) + 0.03; if (d < 1e-5) { ax = 0; ay = -1; az = 0; d = 1; }
  const dd = d > dm ? dm : d < dn ? dn : d, ux = ax / d, uy = ay / d, uz = az / d;
  const cb = (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), sb = Math.sqrt(Math.max(0, 1 - cb * cb));
  const pd = px * ux + py * uy + pz * uz; let qx = px - pd * ux, qy = py - pd * uy, qz = pz - pd * uz, ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
  if (ql < 1e-4) { qx = uz; qy = 0; qz = -ux; ql = Math.sqrt(qx * qx + qz * qz); if (ql < 1e-4) { qx = 1; qz = 0; ql = 1; } }       // (the pole is along the arm: any way across it)
  qx /= ql; qy /= ql; qz /= ql;
  const ex = cb * ux + sb * qx, ey = cb * uy + sb * qy, ez = cb * uz + sb * qz;       // from the shoulder to the elbow,
  const fx = (dd * ux - l1 * ex) / l2, fy = (dd * uy - l1 * ey) / l2, fz = (dd * uz - l1 * ez) / l2, cq = Math.max(-1, Math.min(1, fx * ex + fy * ey + fz * ez)), bend = Math.acos(cq);       // and from the elbow on
  let zx = fx - cq * ex, zy = fy - cq * ey, zz = fz - cq * ez, zl = Math.sqrt(zx * zx + zy * zy + zz * zz); if (zl < 1e-4) { zx = -qx; zy = -qy; zz = -qz; zl = 1; } zx /= zl; zy /= zl; zz /= zl;
  const yx = -ex, yy = -ey, yz = -ez, xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx;
  _lgM.set(xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, 0, 0, 0, 1); _lgQ.setFromRotationMatrix(_lgM);
  if (w >= 1) { arm.quaternion.copy(_lgQ); fore.rotation.set(-bend, 0, 0); } else { arm.quaternion.slerp(_lgQ, w); fore.rotation.x += (-bend - fore.rotation.x) * w; }
}
function longSolve(v, g) {       // her arms and her blade, from where the sword is (v.lg.c)
  const B = v.b, c = v.lg.c; if (g <= 0) { B.wpnR.quaternion.copy(_lgQ0); return; }
  let dx = c[3], dy = c[4], dz = c[5], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
  armReach(B.armR, B.foreR, c[0], c[1], c[2], -0.55, -0.75, -0.35, 0.27, g);
  const lh = c[9]; armReach(B.armL, B.foreL, c[0] + dx * lh, c[1] + dy * lh - (lh > 0 ? 0.04 : 0), c[2] + dz * lh, 0.55, -0.75, -0.35, 0.29, g);       // (a hand that is on the blade is under it)
  let ex = c[6], ey = c[7], ez = c[8]; const ed = ex * dx + ey * dy + ez * dz; ex -= ed * dx; ey -= ed * dy; ez -= ed * dz; l = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (l < 1e-4) { ex = dy; ey = -dx; ez = 0; l = Math.sqrt(ex * ex + ey * ey); if (l < 1e-4) { ex = 1; ey = 0; l = 1; } } ex /= l; ey /= l; ez /= l;
  const zx = ey * dz - ez * dy, zy = ez * dx - ex * dz, zz = ex * dy - ey * dx;
  _lgM.set(ex, dx, zx, 0, ey, dy, zy, 0, ez, dz, zz, 0, 0, 0, 0, 1); _lgQ2.setFromRotationMatrix(_lgM);
  _lgQ.copy(B.armR.quaternion).multiply(B.foreR.quaternion).invert().multiply(_lgQ2);       // the blade's heading, as the right hand has to hold it
  if (g >= 1) B.wpnR.quaternion.copy(_lgQ); else B.wpnR.quaternion.copy(_lgQ0).slerp(_lgQ, g);
}
function longStep(v, s, t, dt, A, C, cu, k) {
  const B = v.b, L = v.lg || (v.lg = { c: Float64Array.from(LONG.guard), g: 1, fk: [0, 0, 0, 0, 0, 0], out: 0 }), F = L.fk, T = _lgT, base = _lgB, P = _lgA;
  F[0] = B.armL.rotation.x; F[1] = B.armL.rotation.z; F[2] = B.foreL.rotation.x; F[3] = B.armR.rotation.x; F[4] = B.armR.rotation.z; F[5] = B.foreR.rotation.x;
  const rk = smooth(v.runK), w = v.walk, sd = v.seed || 0;
  lgSet(base, LONG.guard); lgMix(base, LONG.carry, rk);
  base[1] += Math.sin(t * 2.2 + sd) * 0.006 * (1 - rk) + Math.abs(Math.cos(w)) * 0.025 * rk; base[3] += Math.sin(t * 1.3 + sd) * 0.03 * (1 - rk) + Math.sin(w) * 0.07 * rk; base[4] += Math.sin(t * 1.7 + sd) * 0.02 * (1 - rk); base[5] += Math.cos(w) * 0.05 * rk;       // the point is never quite still, and the blade sways with her stride
  lgSet(T, base);
  if (s.kneel > 0) lgMix(T, LONG.level, smooth(s.kneel));
  if (v.idW > 0) { const lk = win(((v.idle - IDLE_AT) % 7.4) / 7.4, 0.5, 0.92, 0.07); lgMix(T, LONG.rest, v.idW * (1 - lk)); lgMix(T, LONG.look, v.idW * lk); }       // standing idle: the blade on her shoulder, and now and then before her eyes
  if (A >= 0) { const av = v.av || 0; if (av === 2) { if (A < 0.42) { lgSet(T, base); lgMix(T, LONG.draw, smooth(A / 0.36)); } else if (A < 0.6) { const u = (A - 0.42) / 0.18; lgSet(T, LONG.draw); lgMix(T, LONG.thrust, u * (0.3 + 0.7 * u)); } else { lgSet(T, LONG.thrust); if (A > 0.72) lgMix(T, base, smooth((A - 0.72) / 0.28)); } }       // the third of her string: drawn back, and the point sent in
    else if (av === 1) lgCut(T, base, LONG.w2, LONG.m2, LONG.s2, A); else lgCut(T, base, LONG.w1, LONG.m1, LONG.s1, A); }
  if (C) {
    const x = v.clipX, wc = Math.min(1, cu / 0.08) * (1 - smooth(seg01(cu, 0.8, 1))); let on = true;
    if (x === 0) { if (cu < 0.3) { lgSet(P, base); lgMix(P, LONG.draw, smooth(cu / 0.22)); } else { lgSet(P, LONG.draw); lgMix(P, LONG.thrust, smooth((cu - 0.3) / 0.2)); } }       // Glasswalk: drawn back, and the point sent at them
    else if (x === 2) { if (cu < 0.55) { lgSet(P, base); lgMix(P, LONG.salute, smooth(cu / 0.2)); } else { lgSet(P, LONG.salute); lgMix(P, LONG.sweep, smooth((cu - 0.55) / 0.19)); } }       // Quicksilver: the blade upright before her face, then swept down to her side
    else if (x === 4) { if (cu < 0.2) { lgSet(P, LONG.level); lgMix(P, LONG.w2, smooth(cu / 0.16)); } else if (cu < 0.46) { const u = (cu - 0.2) / 0.26; lgBez(P, LONG.w2, LONG.m2, LONG.s2, u * (0.3 + 0.7 * u)); } else lgSet(P, LONG.s2); }       // Rise: off her knee with a cut up across
    else on = false;
    if (on) lgMix(T, P, wc);
  }
  if (L.out > 0) { L.out -= dt; lgMix(T, LONG.out, smooth(Math.min(1, L.out / 0.2))); }
  if (s.recall > 0) { lgSet(P, LONG.upright); P[6] = Math.cos(t * 0.8); P[7] = 0; P[8] = Math.sin(t * 0.8); lgMix(T, P, smooth(Math.min(1, s.recall / 0.04))); }
  const free = !!s.stun || s.air > 0 || s.dead > 0; L.g += ((free ? 0 : 1) - L.g) * Math.min(1, dt * (free ? 14 : 7)); if (L.g < 0.003) L.g = 0; else if (L.g > 0.997) L.g = 1;
  const c = L.c, kk = L.out > 0 ? Math.max(k, Math.min(1, dt * 38)) : k; for (let i = 0; i < 10; i++) c[i] += (T[i] - c[i]) * kk;
  longSolve(v, L.g);
}
/* for one who is not being drawn just now (in the glass), set at once into the end of a cut: which = 0 down across to her left,
   1 up across to her right, 2 the thrust. So that the shape of her seen at each cut is of her making it. */
function longSnap(v, which) {
  if (v.style !== 'long') return; const B = v.b, L = v.lg || (v.lg = { c: Float64Array.from(LONG.guard), g: 1, fk: [0, 0, 0, 0, 0, 0], out: 0 });
  lgSet(L.c, which === 2 ? LONG.thrust : which ? LONG.s2 : LONG.s1); L.g = 1;
  B.hips.rotation.x = which === 1 ? 0.06 : 0.36; B.hips.position.y = v.hipY - (which === 1 ? 0 : 0.09); B.spine.rotation.y = which === 2 ? 0.2 : which ? -0.5 : 0.6; B.head.rotation.set(-0.08, -B.spine.rotation.y * 0.7, 0);
  B.legL.rotation.x = which === 1 ? 0.4 : -0.65; B.shinL.rotation.x = which === 1 ? 0.1 : 0.45; B.legR.rotation.x = which === 1 ? -0.55 : 0.45; B.shinR.rotation.x = which === 1 ? 0.35 : 0.1;
  B.body.rotation.set(0, 0, 0); B.body.position.set(0, 0, 0); longSolve(v, 1);
}
/* ---------- Idle: what each hero does with time on its hands ----------
   A hero that has had nothing asked of it for IDLE_AT seconds eases into its own way of standing about, and out of it the moment
   it moves, attacks or casts. Each is a loop: a way of standing, and a thing done every few seconds. fn(p, Q, T, I, v): p the
   pose to change, by weight I (0..1); T seconds into it; Q what does not fit in a pose (y, rx: the body lifted, tipped; hz: the
   head on one side; spin: the body turning, rad/s; wp: what the right hand holds turned in the hand, wps: or kept turning, rad/s,
   wys: or spun about its own length; wo: or let up out of the hand; orb: Zephyr's, sent round him). */
const IDLE_AT = 0.9, _iq = { y: 0, rx: 0, hz: 0, spin: 0, wp: 0, wps: 0, wys: 0, wo: 0, orb: 0, gz: null };       // (gz: Zephyrus' glaive, see animHero)
const win = (u, a, b, e) => u <= a || u >= b ? 0 : smooth(Math.min(1, (u - a) / e)) * smooth(Math.min(1, (b - u) / e));       // 1 between a and b of a loop's 0..1, eased over e at either end
/* how high the hips must be for the lower foot (or, kneeling, the knee) to be on the ground, from how the legs of pose p are bent
   and how far the hips are tipped: a thigh of 0.36 and a shin and boot of 0.42 (0.78 standing straight) */
const _legDepth = (p, tx, sx) => { const a = p.hipRx + tx, b = a + sx; return 0.36 * Math.cos(a) + Math.max(0.42 * Math.cos(b), 0.09); };
const footed = p => Math.max(_legDepth(p, p.lLx, p.sLx), _legDepth(p, p.lRx, p.sRx));
const IDLE = {
  ravel(p, Q, T, I) {       // he walks a puppet that is not there across the air before him, on the fingers of his left hand; then leans on the cane, and tips his head to one side, and looks at you
    const u = (T % 9) / 9, a = I * win(u, 0.05, 0.52, 0.07), b = I * win(u, 0.6, 0.96, 0.07), w = Math.sin(T * 6.2);
    p.aLx = lerp(p.aLx, -1.35 + 0.1 * w, a); p.fLx = lerp(p.fLx, -0.85 - 0.12 * w, a); p.aLz = lerp(p.aLz, 0.25 + 0.3 * Math.sin(T * 1.5), a); p.headRy = 0.3 * a * Math.sin(T * 1.5) + 0.1 * b; p.headRx = 0.16 * a + 0.05 * b; Q.hz = 0.06 * a * w + 0.26 * b;
    p.aRx = lerp(p.aRx, -0.5, b); p.fRx = lerp(p.fRx, -0.62, b); p.aRz = lerp(p.aRz, -0.1, b); p.aLx = lerp(p.aLx, 0.35, b); p.fLx = lerp(p.fLx, -1.75, b); p.aLz = lerp(p.aLz, 0.45, b); p.spRy += 0.1 * a - 0.12 * b; p.hipRx += 0.05 * b; },
  sable(p, Q, T, I, v) {       // she lifts the hawk on her wrist and it stretches its wings for her (v.hkI: flockStep); then she looks along the skyline, the rifle laid back on her shoulder
    const u = (T % 9) / 9, a = I * win(u, 0.05, 0.48, 0.08), b = I * win(u, 0.55, 0.96, 0.07); v.hkI = I * win(u, 0.16, 0.42, 0.05);
    p.aLx = lerp(p.aLx, -1.05, a); p.fLx = lerp(p.fLx, -1.3, a); p.aLz = lerp(p.aLz, 0.3, a); p.headRy = 0.42 * a + b * 0.6 * Math.sin(seg01(u, 0.6, 0.94) * TAU); p.headRx = -0.12 * a - 0.05 * b; Q.hz = 0.1 * a;
    p.aRx = lerp(p.aRx, -0.5, b); p.fRx = lerp(p.fRx, -2.55, b); p.aRz = lerp(p.aRz, -0.12, b); p.spRy += 0.12 * a - 0.08 * b; p.hipRx -= 0.02 * I; },
  nerith(p, Q, T, I) {       // she lifts the little bell to her ear, rings it, and listens; then lets a hand trail through her own ribbons
    const u = (T % 7.5) / 7.5, a = I * win(u, 0.06, 0.5, 0.09), b = I * win(u, 0.58, 0.95, 0.09), r = Math.sin(T * 13) * win(u, 0.18, 0.32, 0.03);
    p.aRx = lerp(p.aRx, -1.5, a); p.fRx = lerp(p.fRx, -2.0 + r * 0.16, a); p.aRz = lerp(p.aRz, -0.3 + r * 0.1, a); Q.hz = -0.22 * a + 0.12 * b; p.headRy = -0.3 * a + 0.3 * b; p.aLx = lerp(p.aLx, 0.25 + Math.sin(T * 1.7) * 0.2, b); p.aLz = lerp(p.aLz, 0.75, b); p.fLx = lerp(p.fLx, -0.2, b); p.headRx = lerp(p.headRx, 0.18, b); Q.y = Math.sin(T * 1.3) * 0.04 * I; },
  bram(p, Q, T, I) {       // bored of standing guard: a great stretch, shield and mace lifted wide over his head and his back arched; then he rolls his head from one shoulder to the other, and settles
    const u = (T % 7) / 7, st = I * win(u, 0.1, 0.5, 0.11), roll = I * win(u, 0.58, 0.96, 0.06), r = Math.sin(seg01(u, 0.6, 0.94) * TAU);
    p.aLx = lerp(p.aLx, -2.75, st); p.fLx = lerp(p.fLx, -0.3, st); p.aLz = lerp(p.aLz, 0.8, st); p.aRx = lerp(p.aRx, -2.75, st); p.fRx = lerp(p.fRx, -0.3, st); p.aRz = lerp(p.aRz, -0.8, st);
    p.hipRx -= 0.2 * st; p.headRx = -0.32 * st + 0.1 * roll; Q.y = 0.035 * st; Q.hz = 0.4 * roll * r; p.spRy += 0.1 * roll * r; p.aLx += 0.12 * roll; p.aRx += 0.12 * roll; p.hipY -= 0.02 * I; },
  thorn(p, Q, T, I) {       // a fist on his hip, and the hook going round and round on its chain at his side; now and then he stops it and lets it go again
    const u = (T % 7) / 7, hold = win(u, 0.78, 0.95, 0.05);
    p.aRx = lerp(p.aRx, -0.3, I); p.fRx = lerp(p.fRx, -0.7 - 0.55 * hold, I); p.aRz = lerp(p.aRz, -0.9, I); Q.wps = 5.6 * I * (1 - hold);
    p.aLx = lerp(p.aLx, 0.3, I); p.fLx = lerp(p.fLx, -1.5, I); p.aLz = lerp(p.aLz, 0.5, I); p.headRx = 0.1 * I; p.headRy = -0.3 * I * (1 - hold); p.hipRx += 0.05 * I; },
  kaela(p, Q, T, I) {       // her sword laid back on her shoulder, a hand on her hip, a foot tapping; and when she tires of waiting, a turn of the blade through the air
    const u = (T % 7.5) / 7.5, fl = I * win(u, 0.62, 0.9, 0.06), r = I - fl, a = seg01(u, 0.66, 0.86) * TAU;
    p.aRx = lerp(p.aRx, -0.55, r); p.fRx = lerp(p.fRx, -2.15, r); p.aRz = lerp(p.aRz, -0.25, r); Q.wp = -0.3 * r + 1.5 * fl * Math.sin(a * 2);
    p.aLx = lerp(p.aLx, 0.25, I); p.fLx = lerp(p.fLx, -1.5, I); p.aLz = lerp(p.aLz, 0.55, I);
    p.lRx -= 0.14 * I; p.sRx += 0.16 * r * Math.max(0, Math.sin(T * 7)); Q.hz = 0.1 * r;
    p.aRx = lerp(p.aRx, -1.25 + 0.3 * Math.sin(a * 2), fl); p.fRx = lerp(p.fRx, -0.5, fl); p.aRz = lerp(p.aRz, 0.5 * Math.sin(a), fl); },
  rook(p, Q, T, I) {       // the hammer's head set on the ground before him and both hands on the end of its haft; he hefts it and lets it drop again
    const u = (T % 6.8) / 6.8, up = win(u, 0.68, 0.92, 0.08) * Math.sin(seg01(u, 0.7, 0.9) * Math.PI);
    p.aRx = lerp(p.aRx, -0.95 - 0.5 * up, I); p.aLx = lerp(p.aLx, -0.95 - 0.5 * up, I); p.fRx = lerp(p.fRx, -0.35, I); p.fLx = lerp(p.fLx, -0.35, I); p.aRz = lerp(p.aRz, 0.3, I); p.aLz = lerp(p.aLz, -0.3, I);
    Q.wp = I * 2.87; p.hipRx += I * (0.14 - 0.12 * up); p.hipY += I * (-0.03 + 0.05 * up); p.headRy = I * 0.35 * Math.sin(T * 0.7) * (1 - up); },
  vex(p, Q, T, I) {       // down on his haunches, a knife turned over and over in his fingers; and a look over each shoulder
    const u = (T % 6) / 6, sp = I * win(u, 0.14, 0.52, 0.05), look = I * win(u, 0.6, 0.96, 0.05), lk = Math.sin(seg01(u, 0.62, 0.94) * TAU);
    p.hipRx += 0.2 * I; p.lLx -= 1.1 * I; p.sLx += 1.5 * I; p.lRx -= 0.95 * I; p.sRx += 1.45 * I; p.hipY += footed(p) - 0.78;       // (knees forward, his feet under him)
    p.aRx = lerp(p.aRx, -0.9, sp); p.fRx = lerp(p.fRx, -1.2, sp); Q.wps = 14 * sp; p.headRy = look * 0.9 * lk; p.spRy += look * 0.25 * lk; },
  tavi(p, Q, T, I) {       // never still: from foot to foot like a runner before the start, and a ring set spinning round his hand
    const b = Math.sin(T * 6.2), u = (T % 5) / 5, sp = I * win(u, 0.4, 0.88, 0.06);
    p.hipY += I * Math.abs(b) * 0.035; p.lLx -= I * 0.32 * Math.max(0, b); p.sLx += I * 0.5 * Math.max(0, b); p.lRx -= I * 0.32 * Math.max(0, -b); p.sRx += I * 0.5 * Math.max(0, -b);
    p.aLx += I * 0.25 * b; p.aRx -= I * 0.25 * b; p.aRx = lerp(p.aRx, -1.1, sp); p.fRx = lerp(p.fRx, -1.0, sp); p.aRz = lerp(p.aRz, -0.7, sp); Q.wps = 16 * sp; p.headRy = I * 0.3 * Math.sin(T * 1.1); },
  kiri(p, Q, T, I, v) {       // the Mage turns her orb over in her lifted hand; the Assassin sways low from foot to foot, then goes down on her haunches and rakes the ground with one blade and the other, and shakes her head
    if (v.form) { const u = (T % 6.5) / 6.5, rk = I * win(u, 0.1, 0.62, 0.08), a = seg01(u, 0.16, 0.58) * TAU * 2.5, sh = I * win(u, 0.72, 0.96, 0.03), sw = (I - rk) * Math.sin(T * 1.6), fx = Math.sin(T * 5) * 0.25 * (I - rk);
      p.hipRx += 0.12 * I + 0.36 * rk; p.lLx -= 1.38 * rk + 0.25 * Math.max(0, sw); p.lRx -= 1.38 * rk + 0.25 * Math.max(0, -sw); p.sLx += 0.3 * I + 0.9 * rk; p.sRx += 0.3 * I + 0.9 * rk; p.hipY += footed(p) - 0.78; p.spRy += 0.3 * sw + 0.14 * rk * Math.sin(a);
      p.aLx = lerp(p.aLx, -1.2 + 0.5 * Math.sin(a), rk); p.fLx = lerp(p.fLx, -0.45 - 0.45 * Math.max(0, Math.cos(a)), rk) + fx; p.aRx = lerp(p.aRx, -1.2 - 0.5 * Math.sin(a), rk); p.fRx = lerp(p.fRx, -0.45 - 0.45 * Math.max(0, -Math.cos(a)), rk) - fx; p.headRx -= 0.12 * rk;
      Q.hz = sh * Math.sin(T * 30) * 0.35; p.spRy += sh * Math.sin(T * 30 + 1) * 0.12; return; }
    const u = (T % 9) / 9, ri = I * win(u, 0.08, 0.55, 0.1), sw = Math.sin(seg01(u, 0.1, 0.53) * TAU);       // (the Mage lifts the orb high and turns it in her fingers, watching it, and lets it down; the other hand sways by the crystal)
    p.aRx = lerp(p.aRx, -0.9, ri); p.fRx = lerp(p.fRx, -1.4 + 0.2 * sw, ri); p.aRz = lerp(p.aRz, -0.35, ri); p.spRy += 0.15 * ri * sw; p.headRx -= 0.15 * ri; p.headRy = -0.25 * ri + I * 0.1 * Math.sin(T * 0.6);
    p.aLz = lerp(p.aLz, 0.5 + 0.12 * Math.sin(T * 1.3), I); p.hipRx += I * 0.02 * Math.sin(T * 1.2); Q.hz = I * 0.05 * Math.sin(T * 0.9); },
  lyra(p, Q, T, I) {       // her staff stood upright beside her and her free hand held open before her, which she studies; then she turns the staff so that its crescent comes round
    const u = (T % 8) / 8, tw = win(u, 0.6, 0.94, 0.06), r = I * (1 - tw);
    p.aRx = lerp(p.aRx, -0.1, I); p.fRx = lerp(p.fRx, -0.2, I); p.aRz = lerp(p.aRz, -0.3, I); Q.wp = -1.27 * I; Q.wys = 5 * I * tw;
    p.aLx = lerp(p.aLx, -0.75, r); p.fLx = lerp(p.fLx, -1.35, r); p.aLz = lerp(p.aLz, -0.15, r); p.headRx = 0.28 * r; p.headRy = 0.3 * r - 0.5 * I * tw; Q.hz = 0.06 * I; p.hipRx += 0.04 * I; },
  zephyr(p, Q, T, I) {       // sits on the air with his legs folded and his hands together in his lap, turning slowly, while the orb goes round him
    p.lLx = lerp(p.lLx, -1.45, I); p.sLx = lerp(p.sLx, 2.1, I); p.lRx = lerp(p.lRx, -1.3, I); p.sRx = lerp(p.sRx, 2.25, I);
    p.aLx = lerp(p.aLx, -0.4, I); p.fLx = lerp(p.fLx, -1.2, I); p.aLz = lerp(p.aLz, -0.35, I); p.aRx = lerp(p.aRx, -0.4, I); p.fRx = lerp(p.fRx, -1.2, I); p.aRz = lerp(p.aRz, 0.35, I);
    p.hipY += I * (0.1 + Math.sin(T * 1.3) * 0.05); Q.spin = 0.55 * I; Q.orb = I; p.headRx = -0.08 * I; },
  orin(p, Q, T, I) {       // tosses the iron leaf up end over end and takes it out of the air again; then tries its edge with his thumb
    const u = (T % 5.6) / 5.6, f = seg01(u, 0.14, 0.48), toss = I * win(u, 0.1, 0.52, 0.04), edge = I * win(u, 0.6, 0.94, 0.06);
    p.aRx = lerp(p.aRx, -1.15 - 0.2 * Math.sin(f * Math.PI), toss); p.fRx = lerp(p.fRx, -0.6, toss); Q.wo = 0.6 * toss * Math.sin(f * Math.PI); Q.wp = toss * f * TAU; p.headRx = -0.25 * toss * Math.sin(f * Math.PI);
    p.aRx = lerp(p.aRx, -0.9, edge); p.fRx = lerp(p.fRx, -1.35, edge); p.aRz = lerp(p.aRz, 0.3, edge); p.aLx = lerp(p.aLx, -0.95, edge); p.fLx = lerp(p.fLx, -1.3, edge); p.aLz = lerp(p.aLz, -0.3, edge); p.headRx += 0.3 * edge; },
  mira(p, Q, T, I) {       // her bow lowered, she shades her eyes and searches the distance one way and then the other; then tries the string
    const u = (T % 7.6) / 7.6, look = I * win(u, 0.08, 0.56, 0.06), lk = Math.sin(seg01(u, 0.1, 0.54) * TAU), pl = I * win(u, 0.66, 0.95, 0.05), tw = Math.max(0, Math.sin(seg01(u, 0.7, 0.92) * Math.PI * 3));
    p.aRx = lerp(p.aRx, -2.25, look); p.fRx = lerp(p.fRx, -1.9, look); p.aRz = lerp(p.aRz, 0.35, look); p.headRy = look * 0.75 * lk; p.spRy += look * 0.3 * lk; p.headRx = -0.06 * look;
    p.aLx = lerp(p.aLx, -1.1, pl); p.fLx = lerp(p.fLx, -0.5, pl); p.aRx = lerp(p.aRx, -1.0, pl); p.fRx = lerp(p.fRx, -1.25 - 0.5 * tw, pl); p.aRz = lerp(p.aRz, 0.15, pl); p.headRx += 0.2 * pl; },
  sera(p, Q, T, I) {       // her hands folded on her wand before her and her head bowed; she rises a little, lifts her face and the wand to the light, and comes down again
    const up = win((T % 8.4) / 8.4, 0.55, 0.94, 0.1);
    p.aRx = lerp(p.aRx, -0.95 - 1.75 * up, I); p.fRx = lerp(p.fRx, -1.35 + 1.2 * up, I); p.aRz = lerp(p.aRz, 0.42 - 0.3 * up, I);
    p.aLx = lerp(p.aLx, -0.95 - 0.25 * up, I); p.fLx = lerp(p.fLx, -1.35 + 0.5 * up, I); p.aLz = lerp(p.aLz, -0.42 + 0.9 * up, I);
    p.headRx = I * (0.28 - 0.6 * up); Q.y = I * (0.03 + 0.06 * up + Math.sin(T * 1.5) * 0.012); },
  miel(p, Q, T, I) {       // lifts the skep on its crook to look in at her bees; then waves one of them off the brim of her hat
    const u = (T % 7.2) / 7.2, lk = I * win(u, 0.08, 0.54, 0.07), wv = I * win(u, 0.62, 0.94, 0.05), w = Math.sin(seg01(u, 0.64, 0.92) * Math.PI * 5);
    p.aRx = lerp(p.aRx, -1.35, lk); p.fRx = lerp(p.fRx, -0.95, lk); p.aRz = lerp(p.aRz, 0.25, lk); p.headRx = -0.12 * lk; p.headRy = -0.3 * lk; Q.hz = 0.12 * lk;
    p.aLx = lerp(p.aLx, -2.5, wv); p.fLx = lerp(p.fLx, -1.3 + 0.35 * w, wv); p.aLz = lerp(p.aLz, 0.25 + 0.2 * w, wv); p.headRx += 0.1 * wv; },
  hesta(p, Q, T, I) {       // holds her gong out at arm's length, draws the beater back and gives it one soft stroke; then stands listening to it, her head on one side, the beater hanging at her side and the gong still swaying on her arm
    const u = (T % 7) / 7, g = I * win(u, 0.08, 0.92, 0.07), dr = g * smooth(seg01(u, 0.15, 0.29)), hit = g * smooth(seg01(u, 0.29, 0.35)), low = g * smooth(seg01(u, 0.44, 0.58)), tt = (u - 0.35) * 7, wob = tt > 0 ? Math.sin(tt * 11) * Math.exp(-tt * 1.5) : 0, ls = g * win(u, 0.36, 0.92, 0.08);
    p.aLx = lerp(p.aLx, -1.4, g); p.fLx = lerp(p.fLx, -0.3 + 0.16 * wob, g); p.aLz = lerp(p.aLz, 0.32 + 0.07 * wob, g);
    p.aRx = lerp(p.aRx, -1.0, dr); p.fRx = lerp(p.fRx, -1.0, dr); p.aRz = lerp(p.aRz, -1.05, dr);       // drawn back, out to her right
    p.aRx = lerp(p.aRx, -1.3, hit); p.fRx = lerp(p.fRx, -0.4, hit); p.aRz = lerp(p.aRz, 0.5, hit);       // across, to the gong
    p.aRx = lerp(p.aRx, 0.06, low); p.fRx = lerp(p.fRx, -0.25, low); p.aRz = lerp(p.aRz, -0.16, low);       // and let hang
    p.spRy += -0.3 * dr * (1 - hit / (g || 1)) + 0.32 * hit * (1 - low / (g || 1)); Q.hz = -0.3 * ls; p.headRy = 0.3 * ls; p.hipY += 0.015 * I; p.hipRx -= 0.03 * I; },
  sorrel(p, Q, T, I) {       // the long gun sloped back on her shoulder; she pushes her cap up with her free hand and takes a long look round under it
    const u = (T % 8) / 8, cap = win(u, 0.5, 0.94, 0.06), lk = Math.sin(seg01(u, 0.56, 0.92) * TAU);
    p.aRx = lerp(p.aRx, -0.6, I); p.fRx = lerp(p.fRx, -2.6, I); p.aRz = lerp(p.aRz, -0.12, I);
    p.aLx = lerp(p.aLx, 0.1 - 2.45 * cap, I); p.fLx = lerp(p.fLx, -0.3 - 1.5 * cap, I); p.aLz = lerp(p.aLz, 0.15 - 0.45 * cap, I);
    p.headRy = I * cap * 0.8 * lk; p.spRy += I * cap * 0.25 * lk; p.headRx = -0.05 * I * cap; p.hipRx -= 0.03 * I; },
  halvar(p, Q, T, I, v) {       // he breathes with the lantern, his open hands turned up before his belt and his head bowed, and it burns up (v.lnI: animHero); then goes slowly through a piece of his form: a palm pushed out to the left, one to the right, and again, sunk a little on his knees
    const u = (T % 8) / 8, br = I * win(u, 0.04, 0.44, 0.07), fm = I * win(u, 0.5, 0.95, 0.06), q = seg01(u, 0.52, 0.93), l = Math.max(0, Math.sin(q * TAU * 2)), r = Math.max(0, -Math.sin(q * TAU * 2));
    p.aLx = lerp(p.aLx, -0.25, br); p.fLx = lerp(p.fLx, -1.35, br); p.aLz = lerp(p.aLz, 0.05, br); p.aRx = lerp(p.aRx, -0.25, br); p.fRx = lerp(p.fRx, -1.35, br); p.aRz = lerp(p.aRz, -0.05, br); p.headRx = 0.16 * br; Q.y = 0.012 * br * Math.sin(T * 1.6); v.lnI = br;
    p.aLx = lerp(p.aLx, -0.9 - 0.6 * l, fm); p.fLx = lerp(p.fLx, -1.5 + 1.35 * l, fm); p.aRx = lerp(p.aRx, -0.9 - 0.6 * r, fm); p.fRx = lerp(p.fRx, -1.5 + 1.35 * r, fm); p.spRy += fm * 0.4 * (r - l); p.hipY -= 0.05 * fm; p.lLx = lerp(p.lLx, -0.3, fm); p.sLx = lerp(p.sLx, 0.35, fm); p.lRx = lerp(p.lRx, 0.22, fm); p.sRx = lerp(p.sRx, 0.2, fm); },
  senka(p, Q, T, I, v) {       // he threads his bodkin: holds it upright before his eye, and draws the thread out long to the side with his other hand, twice; then lets it down, and a shiver goes through his wings, as through a moth's at rest
    const u = (T % 7.6) / 7.6, up = I * win(u, 0.06, 0.62, 0.07), out = up * Math.abs(Math.sin(seg01(u, 0.14, 0.6) * TAU)), sh = win(u, 0.72, 0.9, 0.04);       // (out: 0, 1, 0, 1, 0 over the threading: the two pulls)
    p.aRx = lerp(p.aRx, -0.62, up); p.fRx = lerp(p.fRx, -1.25, up); p.aRz = lerp(p.aRz, 0.32, up); Q.wp = -0.85 * up;
    p.aLx = lerp(p.aLx, -1.0, up); p.fLx = lerp(p.fLx, -1.75, up); p.aLz = lerp(p.aLz, -0.42, up);       // his left hand at the eye of it,
    p.aLx = lerp(p.aLx, -1.25, out); p.fLx = lerp(p.fLx, -0.2, out); p.aLz = lerp(p.aLz, 1.05, out);       // and drawn away with the thread
    p.headRx = I * (0.02 - 0.16 * up); p.headRy = -0.28 * up + 0.4 * out; Q.hz = 0.14 * up; p.spRy += 0.14 * out; p.hipY += 0.012 * I;
    v.mwI = I * sh * (0.34 + 0.16 * Math.sin(T * 34)); Q.y = 0.012 * I * sh; },
  zephyrus(p, Q, T, I, v) {       // he sets the foot of the glaive on the ground at his side and stands to it, a fist on his hip, and stretches his wings wide, shakes them out and folds them; then looks about him as an eagle does, his head turning in quick starts, tilted
    const u = (T % 8.4) / 8.4, st = I * win(u, 0.05, 0.94, 0.06), sp = win(u, 0.14, 0.46, 0.07), sh = win(u, 0.3, 0.42, 0.03), lk = win(u, 0.56, 0.9, 0.04), q = seg01(u, 0.58, 0.88);
    p.aRx = lerp(p.aRx, -0.45, st); p.fRx = lerp(p.fRx, -0.85, st); p.aRz = lerp(p.aRz, -0.7, st); Q.wp = (GLAIVE_UP_X - GLAIVE_X) * st; Q.gz = lerp(GLAIVE_Z, GLAIVE_UP_Z, st);
    p.aLx = lerp(p.aLx, 0.28, st); p.fLx = lerp(p.fLx, -1.5, st); p.aLz = lerp(p.aLz, 0.52, st);
    const look = q < 0.3 ? -0.75 : q < 0.6 ? 0.7 : q < 0.82 ? -0.2 : 0, h0 = v.zhY || 0, hy = v.zhY = h0 + (look * lk - h0) * 0.22;       // (in starts: his head is there almost at once, and then still)
    p.headRy = I * hy; Q.hz = I * lk * (q < 0.3 ? 0.22 : q < 0.6 ? -0.2 : 0.1); p.headRx = I * (-0.12 * sp + 0.05 * lk); p.hipRx -= 0.06 * I * sp; p.hipY += 0.015 * I;
    v.zwI = I * sp; v.zwS = I * sh * 0.11 * Math.sin(T * 31); Q.y = 0.02 * I * sp; },
  hana(p, Q, T, I, v) {       // she brings the shears up and tries them, twice, looking along their edge; then holds out her blade hand for a crane to come to
    const u = (T % 8.6) / 8.6, look = I * win(u, 0.05, 0.42, 0.06), sn = Math.max(0, Math.sin(seg01(u, 0.14, 0.38) * TAU * 2)), out = I * win(u, 0.55, 0.9, 0.07);
    p.aLx = lerp(p.aLx, -1.15, look); p.fLx = lerp(p.fLx, -1.35, look); p.aLz = lerp(p.aLz, -0.2, look); p.headRy = 0.28 * look - 0.3 * out; p.headRx = 0.08 * look - 0.12 * out; v.snip = look * sn;
    p.aRx = lerp(p.aRx, -0.75, out); p.fRx = lerp(p.fRx, -0.9, out); p.aRz = lerp(p.aRz, -0.75, out); p.hipY += 0.012 * I; v.crI = out; },
  sari(p, Q, T, I, v) {       // she lifts the gauntlet and works its fingers, looking it over, while the wheels of her staff run faster; then knocks the foot of the staff twice on the ground
    const u = (T % 8.2) / 8.2, look = I * win(u, 0.06, 0.56, 0.07), fl = Math.sin(seg01(u, 0.14, 0.52) * TAU * 2), tap = I * win(u, 0.68, 0.92, 0.05), tp = Math.abs(Math.sin(seg01(u, 0.7, 0.9) * TAU));
    p.aRx = lerp(p.aRx, -1.2, look); p.fRx = lerp(p.fRx, -1.45 + 0.1 * fl, look); p.aRz = lerp(p.aRz, 0.3 + 0.1 * fl, look);
    p.headRy = -0.26 * look + 0.12 * tap; p.headRx = 0.1 * look; Q.hz = 0.06 * look * fl;
    p.aLx = lerp(p.aLx, -0.62 + 0.16 * tp, tap); p.fLx = lerp(p.fLx, -0.95, tap); Q.y = -0.012 * tap * (1 - tp); p.hipY += 0.012 * I; v.cgI = look; },
  vance(p, Q, T, I, v) {       // the cannon let down a little while he looks its dials over; then his hand off its barrels to give the valve on top a turn or two (v.vnI: animHero puts the hand there)
    const u = (T % 7.6) / 7.6, look = I * win(u, 0.1, 0.82, 0.07), turn = win(u, 0.32, 0.72, 0.06);
    p.fRx += 0.12 * I; p.headRx = 0.32 * look; p.headRy = -0.3 * look; p.hipRx += 0.03 * look; p.hipY += 0.008 * I; v.vnI = turn; },
  golgoth(p, Q, T, I, v) {       // a slow, heavy breath, the light of the pods on his back swelling with it; a claw dragged through the earth before him; then a shudder that shakes a cloud of spores off him (v.gsI: the view)
    const u = (T % 8.4) / 8.4, br = Math.sin(T * 1.3), drag = I * win(u, 0.16, 0.5, 0.06), dr = smooth(seg01(u, 0.2, 0.46)), shake = I * win(u, 0.64, 0.82, 0.03);
    p.hipY += 0.014 * I * br; p.headRx = I * 0.05 * br; p.aLz += 0.04 * I * br; p.aRz -= 0.04 * I * br;
    p.aRx = lerp(p.aRx, -0.95 + 0.75 * dr, drag); p.fRx = lerp(p.fRx, -0.15, drag); p.aRz = lerp(p.aRz, 0.02, drag); p.hipRx += 0.2 * drag; p.headRy = -0.3 * drag; p.lRx -= 0.15 * drag;
    Q.hz = 0.06 * shake * Math.sin(T * 34); p.spRy += 0.07 * shake * Math.sin(T * 27); p.hipY -= 0.02 * shake; v.gsI = shake; },
  caelen(p, Q, T, I, v) {       // he turns his crystal hand over before his eyes and watches the shards go round above it; then stands his lance on its foot and rolls it once between his fingers
    const u = (T % 8) / 8, hand = I * win(u, 0.06, 0.6, 0.07), turn = Math.sin(seg01(u, 0.14, 0.56) * TAU * 1.5), roll = win(u, 0.7, 0.92, 0.05);
    p.aLx = lerp(p.aLx, -1.3, hand); p.fLx = lerp(p.fLx, -1.3 + 0.12 * turn, hand); p.aLz = lerp(p.aLz, -0.25 + 0.15 * turn, hand);
    p.headRy = I * (0.24 * hand - 0.2 * roll); p.headRx = I * (0.06 * hand + 0.1 * roll); Q.hz = 0.1 * hand * turn;
    p.aRx = lerp(p.aRx, -0.6, I * roll); p.fRx = lerp(p.fRx, -1.0, I * roll); Q.wys = 9 * I * roll * Math.sin(seg01(u, 0.72, 0.9) * Math.PI); p.hipY += 0.012 * I; v.gshI = hand; },
  odile(p, Q, T, I) {       // her blade laid back on her shoulder; and now and then held level before her eyes, to look at herself in the flat of it (her sword, and so her arms: longStep). Here, the rest of her
    const lk = win((T % 7.4) / 7.4, 0.5, 0.92, 0.07); p.headRx = I * (0.02 + 0.2 * lk); p.headRy = I * (0.25 - 0.4 * lk); p.spRy -= 0.1 * I * (1 - lk); p.hipY += 0.02 * I; },
};
/* Lyra's frost wolf pup: it keeps at her left side, trots when she runs (a little behind her), sits when she stands still, looks about
   and wags, hops when she casts or strikes, and lies down by her when she falls. Her staff's snowflake turns, and swells as she casts. */
function pupStep(v, s, t, dt) {
  const B = v.b, rk = v.runK, dead = s.dead > 0, k5 = Math.min(1, dt * 5);
  v.pupStill = s.moving ? 0 : (v.pupStill || 0) + dt;
  const S = v.pupS = (v.pupS || 0) + ((!s.moving && !dead && v.pupStill > 0.45 ? 1 : 0) - (v.pupS || 0)) * k5, D = v.pupD = (v.pupD || 0) + ((dead ? 1 : 0) - (v.pupD || 0)) * Math.min(1, dt * 4);
  const u = v.walk * 1.3, a = Math.sin(u) * 0.8 * rk, act = Math.max(s.cast > 0 ? Math.sin(Math.min(1, s.cast) * Math.PI) : 0, s.atk >= 0 ? Math.sin(Math.min(1, s.atk) * Math.PI) : 0);
  B.pup.position.set(0.66, Math.abs(Math.sin(u)) * 0.035 * rk + act * 0.07 * (1 - D), 0.16 - 0.14 * rk);
  B.pupB.position.y = 0.235 - 0.075 * S - 0.13 * D; B.pupB.rotation.x = -0.5 * S + 0.06 * rk - 0.1 * act;
  B.pupL1.rotation.x = a + 0.5 * S - 1.3 * D; B.pupL2.rotation.x = -a + 0.5 * S - 1.3 * D;
  B.pupL3.rotation.x = -a - 0.95 * S - 1.4 * D; B.pupL4.rotation.x = a - 0.95 * S - 1.4 * D;
  B.pupH.rotation.set(0.4 * S + 0.4 * D + Math.sin(u * 2) * 0.05 * rk - 0.25 * act, Math.sin(t * 0.37 + v.seed) * 0.35 * S, Math.sin(t * 0.8 + v.seed) * 0.2 * S);
  B.pupT.rotation.set(-0.25 * rk + 0.3 * D, 0, Math.sin(t * (S > 0.5 ? 9 : 13)) * (0.35 + 0.2 * act) * (1 - D * 0.85));
  if (B.flake) { B.flake.rotation.z = t * 1.1; B.flake.scale.setScalar(1 + 0.45 * (s.cast > 0 ? Math.sin(Math.min(1, s.cast) * Math.PI) : 0)); }
}
/* Zarek's spires: one drawn from his back into the hand that throws, from when his hand reaches it until it is let go (and gone from his back until a fresh one comes to it); and for a skill, four of them
   called round him (zring) that wheel about him, flare out to where he holds them, and go with what he sends: forward after a bolt,
   down into the ground either side, or up into the sky (zk: when they go, and where) */
const _zu = new THREE.Vector3(0, 1, 0), _zd = new THREE.Vector3(), _zt = new THREE.Vector3();
function zkStep(v, B, A, av, C, cu, t) {
  const side = A >= 0 ? (av === 1 ? 'L' : 'R') : null, hand = side && A >= 0.28 && A < 0.6 ? side : null;       // (drawn from his back as his hand reaches it, gone from his hand as it is let go)
  if (B.dartR.visible !== (hand === 'R')) B.dartR.visible = hand === 'R';
  if (B.dartL.visible !== (hand === 'L')) B.dartL.visible = hand === 'L';
  for (const s of ['L', 'R']) { const bk = B['bk' + s]; if (!bk) continue; const gone = side === s && A >= 0.28 && A < 0.88, grow = side === s && A >= 0.88 ? smooth((A - 0.88) / 0.12) : 1;       // (and another comes to his back after it)
    if (bk.visible === gone) bk.visible = !gone; const sc = gone ? 1 : 0.2 + 0.8 * grow; if (bk.scale.x !== sc) bk.scale.setScalar(sc); }
  const Z = B.zring, zk = C && C.zk, go = zk ? (cu < zk[0] ? 0 : Math.min(1, (cu - zk[0]) / 0.16)) : 1;
  if (go >= 1) { if (Z.visible) Z.visible = false; return; }
  Z.visible = true; const mode = zk[1], app = smooth(Math.min(1, cu / 0.1)), rad = 0.3 + 0.5 * app, spin = t * 6.5, e = go * go;
  for (let i = 0; i < 4; i++) {
    const b = B['zr' + i], q = spin + i * TAU / 4, cx = Math.cos(q) * rad, cz = Math.sin(q) * rad, cy = Math.sin(t * 5 + i * 1.7) * 0.07 + (mode === 'up' ? 0.5 * smooth(seg01(cu, 0.25, zk[0])) : 0);
    _zd.set(Math.cos(q), 0.75, Math.sin(q)).normalize();
    if (mode === 'fwd') _zt.set((i - 1.5) * 0.15, -0.1, 3.4);
    else if (mode === 'down') _zt.set(cx >= 0 ? 1.4 : -1.4, -1.15, 0.5 + cz * 0.4);
    else _zt.set(cx * 0.3, 2.6, cz * 0.3 + 0.6);
    const px = lerp(cx, _zt.x, e), py = lerp(cy, _zt.y, e), pz = lerp(cz, _zt.z, e);
    if (go > 0) { _zt.set(_zt.x - cx, _zt.y - cy, _zt.z - cz).normalize(); _zd.lerp(_zt, Math.min(1, go * 3)).normalize(); }
    b.position.set(px, py, pz); b.quaternion.setFromUnitVectors(_zu, _zd); b.scale.setScalar(Math.max(0.001, app * (1 - 0.4 * go)));
  }
}
function animHero(v, s, t, dt) {
  const B = v.b, st = STANCE[v.style], p = _p;
  v.runK += ((s.moving ? 1 : 0) - v.runK) * Math.min(1, dt * 10);
  if (s.moving) v.walk += dt * s.speed * 4.6;
  const rk = v.runK, lk = rk * v.stride, sw = Math.sin(v.walk), cw = Math.cos(v.walk);
  p.aLx = st[0]; p.fLx = st[1]; p.aLz = st[2]; p.aRx = st[3]; p.fRx = st[4]; p.aRz = st[5];
  p.lLx = -sw * 0.8 * lk; p.lRx = sw * 0.8 * lk; p.sLx = Math.max(0, cw) * lk; p.sRx = Math.max(0, -cw) * lk;
  p.hipY = v.hipY + Math.abs(cw) * 0.045 * rk + Math.sin(t * 2.2 + v.seed) * 0.012; p.hipRx = 0.13 * rk; p.spRy = sw * 0.12 * rk; p.headRx = 0; p.headRy = 0;
  if (v.style === 'claw') { const q = 1 - rk; p.hipRx += 0.2; p.headRx = -0.16; p.lLx -= 0.32 * q; p.lRx -= 0.32 * q; p.sLx += 0.55 * q; p.sRx += 0.55 * q; p.hipY += (footed(p) - 0.78) * q; }       // the Abyssal Assassin stalks: leaning in, chin up, low on bent knees
  else if (B.korb) { p.aRx = -0.15; p.fRx = -1.7; p.aRz = -0.85; p.aLx = 0.05; p.fLx = -0.55; p.aLz = 0.5; }       // the Mystic Mage: her right palm lifted under the orb, her left hand out low by the crystal
  if (v.style === 'long') { const q = 1 - rk; p.lLx -= 0.24 * q; p.sLx += 0.12 * q; p.lRx += 0.2 * q; p.sRx += 0.16 * q; p.hipY -= 0.03 * q; p.spRy += 0.14 * q; }       // Odile stands to her guard: one foot before the other, her knees a little bent, her left shoulder leading
  let hipRy = 0;       // (his hips turned from the way he faces: Vance's alone)
  if (v.style === 'cannon') { const q = 1 - rk; hipRy = VN.hy * q; p.spRy -= lerp(VN.twR, VN.tw, q); p.lLx -= 0.14 * q; p.sLx += 0.1 * q; p.lRx += 0.16 * q; p.sRx += 0.12 * q; p.hipY -= 0.012 * q; }       // Vance carries the cannon across him, his left shoulder leading; standing, a foot before the other under its weight
  if (v.style === 'rifle') p.spRy -= SR_TW * (v.srG == null ? 1 : v.srG);       // Sorrel stands to her gun, her left shoulder leading (srGrip)
  let headRz = 0, bodyRx = 0, bodyY = 0, spin = 0, orb = 0, atkSpin = -1, flare = 0, gx = 0, gz = GLAIVE_Z;       // flare: a gust in the clothes from what the body is doing, on top of the wind of moving
  const light = v.style === 'bow' || v.style === 'smash' || v.style === 'hurl' ? 0.35 : v.style === 'rifle' || v.style === 'glaive' || v.style === 'cannon' ? 0.12 : v.style === 'weave' ? 0.3 : v.style === 'chrono' || v.style === 'tide' ? 0.2 : v.style === 'falcon' ? 0.22 : v.style === 'cane' ? 0.3 : v.style === 'maul' ? 0.7 : 1;
  p.aLx += sw * 0.55 * rk * light; p.aRx += -sw * 0.45 * rk * (v.style === 'bow' ? 1 : v.style === 'glaive' || v.style === 'cannon' ? 0.12 : 0.4);
  if (v.hover) { p.hipY += v.hover + Math.sin(t * 2.4 + v.seed) * 0.05; p.lLx = 0.12 + rk * 0.25; p.lRx = -0.1 + rk * 0.3; p.sLx = 0.4; p.sRx = 0.55; }
  /* at rest: nothing asked of it for a moment, and from then on what this hero does with time on its hands (IDLE) */
  const rest = !s.moving && !(s.atk >= 0) && !v.clip && !(s.cast > 0) && !s.stun && !(s.air > 0) && !(s.dead > 0) && !(s.recall > 0) && !(s.kneel > 0) && !(s.siege > 0) && !s.dash && !s.leap && !(s.arrive > 0) && !s.spin && !s.busy;
  v.idle = rest ? (v.idle || 0) + dt : 0;
  const I = v.idle > IDLE_AT ? smooth(Math.min(1, (v.idle - IDLE_AT) / 0.7)) : 0, Q = _iq; v.idW = I; Q.y = Q.rx = Q.hz = Q.spin = Q.wp = Q.wps = Q.wys = Q.wo = Q.orb = 0; Q.gz = null;
  v.gsI = 0; v.hkI = 0; if (I > 0) { const fn = IDLE[v.key]; if (fn) fn(p, Q, v.idle - IDLE_AT, I, v); headRz += Q.hz; bodyY += Q.y; bodyRx += Q.rx; }
  /* an attack: the first, second or third of this hero's string (v.av), each a different motion over the same timing (gathered by
     0.42, landing at 0.6) */
  const A = s.atk, av = v.av || 0;
  if (A >= 0) {
    switch (v.style) {
      case 'slash':       // a cut down across; a backhand cut back the other way; and a third that is the hero's own (Thorn turns right round with his hook out on its chain, anyone else cuts up from below)
        if (av === 1) { p.aRx = tri(A, p.aRx, -1.75, -1.2); p.fRx = tri(A, p.fRx, -1.5, -0.1); p.aRz = tri(A, p.aRz, 0.95, -0.75); p.spRy = tri(A, p.spRy, 0.65, -0.6); p.hipRx += tri(A, 0, 0.05, 0.2); }
        else if (av === 2 && v.key === 'thorn') { atkSpin = A; p.aRx = tri(A, p.aRx, -0.9, -1.25); p.fRx = tri(A, p.fRx, -0.6, -0.08); p.aRz = tri(A, p.aRz, -0.9, -1.35); p.aLz = tri(A, p.aLz, 0.5, 0.9); p.hipRx += tri(A, 0, 0.05, 0.16); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, 0.75, -2.5); p.fRx = tri(A, p.fRx, -0.5, -0.25); p.aRz = tri(A, p.aRz, -0.3, 0.2); p.spRy = tri(A, p.spRy, -0.6, 0.45); p.hipRx += tri(A, 0, 0.28, -0.12); p.hipY += tri(A, 0, -0.08, 0.05); }
        else { p.aRx = tri(A, p.aRx, -2.75, -0.35); p.fRx = tri(A, p.fRx, -1.2, -0.12); p.aRz = tri(A, p.aRz, -0.55, 0.45); p.spRy = tri(A, p.spRy, -0.55, 0.6); p.hipRx += tri(A, 0, -0.08, 0.22); }
        break;
      case 'smash':       // down from overhead; across from the right; and a third of the hero's own (Bram puts his shoulder behind his shield, Hesta brings the beater up from below)
        if (av === 1) { p.aRx = tri(A, p.aRx, -1.1, -1.25); p.fRx = tri(A, p.fRx, -0.9, -0.1); p.aRz = tri(A, p.aRz, -1.15, 0.7); p.spRy = tri(A, p.spRy, -0.7, 0.65); p.hipRx += tri(A, 0, 0, 0.22); }
        else if (av === 2 && v.key === 'bram') { p.aLx = tri(A, p.aLx, -0.5, -1.45); p.fLx = tri(A, p.fLx, -1.6, -0.35); p.aLz = tri(A, p.aLz, -0.1, -0.3); p.spRy = tri(A, p.spRy, 0.5, -0.6); p.hipRx += tri(A, 0, -0.05, 0.3); p.lLx = tri(A, p.lLx, 0.1, -0.5); p.lRx = tri(A, p.lRx, 0, 0.35); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, 0.7, -2.3); p.fRx = tri(A, p.fRx, -0.4, -0.3); p.spRy = tri(A, p.spRy, -0.5, 0.4); p.hipRx += tri(A, 0, 0.25, -0.1); p.hipY += tri(A, 0, -0.07, 0.04); }
        else { p.aRx = tri(A, p.aRx, -3.0, -0.6); p.fRx = tri(A, p.fRx, -0.7, -0.1); p.spRy = tri(A, p.spRy, -0.3, 0.25); p.hipRx += tri(A, 0, -0.15, 0.3); }
        break;
      case 'smash2':       // the great hammer: down from overhead; swept round from the right, his whole body behind it; and swung up from behind his heel
        if (av === 1) { p.aRx = tri(A, p.aRx, -1.2, -1.15); p.aLx = tri(A, p.aLx, -1.3, -1.05); p.fRx = tri(A, p.fRx, -0.9, -0.2); p.fLx = tri(A, p.fLx, -1.1, -0.3); p.aRz = tri(A, p.aRz, -0.75, 0.85); p.aLz = tri(A, p.aLz, -1.0, 0.35); p.spRy = tri(A, p.spRy, -0.85, 0.8); p.hipRx += tri(A, 0, 0.05, 0.25); p.hipY += tri(A, 0, -0.03, -0.08); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, 0.45, -2.35); p.aLx = tri(A, p.aLx, 0.3, -2.3); p.fRx = tri(A, p.fRx, -0.5, -0.25); p.fLx = tri(A, p.fLx, -0.7, -0.3); p.spRy = tri(A, p.spRy, -0.45, 0.3); p.hipRx += tri(A, 0, 0.35, -0.15); p.hipY += tri(A, 0, -0.1, 0.05); }
        else { p.aRx = tri(A, p.aRx, -3.0, -0.85); p.aLx = tri(A, p.aLx, -3.0, -0.95); p.fRx = tri(A, p.fRx, -0.6, -0.15); p.fLx = tri(A, p.fLx, -0.6, -0.15); p.hipRx += tri(A, 0, -0.22, 0.45); p.hipY += tri(A, 0, 0.05, -0.1); }
        break;
      case 'brawl':       // a straight left, a straight right, and then his own: a kick, the knee brought up and the foot driven out, leaning back from it
        if (av === 2) { p.lRx = tri(A, p.lRx, -1.25, -1.5); p.sRx = tri(A, p.sRx, 1.75, 0.08); p.hipRx += tri(A, 0, 0.12, -0.3); p.spRy = tri(A, p.spRy, 0.3, -0.25); p.aRx = tri(A, p.aRx, -0.7, 0.3); p.aLx = tri(A, p.aLx, -0.9, -0.6); p.aRz = tri(A, p.aRz, 0.1, -0.5); p.lLx = tri(A, p.lLx, 0.05, 0.22); break; }
      case 'dual':       // a stab with the right, a stab with the left, and both blades drawn across from wide
        if (av === 2) { p.aRx = tri(A, p.aRx, -1.0, -1.15); p.aLx = tri(A, p.aLx, -1.0, -1.15); p.fRx = tri(A, p.fRx, -0.5, -0.2); p.fLx = tri(A, p.fLx, -0.5, -0.2); p.aRz = tri(A, p.aRz, -1.25, 0.75); p.aLz = tri(A, p.aLz, 1.25, -0.75); p.hipRx += tri(A, 0, -0.1, 0.3); p.hipY += tri(A, 0, 0.04, -0.06); break; }
        if (av === 1) { p.aLx = tri(A, p.aLx, 0.35, -1.45); p.fLx = tri(A, p.fLx, -1.7, -0.1); p.spRy = tri(A, p.spRy, 0.45, -0.5); }
        else { p.aRx = tri(A, p.aRx, 0.35, -1.45); p.fRx = tri(A, p.fRx, -1.7, -0.1); p.spRy = tri(A, p.spRy, -0.45, 0.5); }
        p.hipRx += tri(A, 0, 0, 0.18); break;
      case 'long':       // Odile: a cut down across from high on her right, a cut up across from low on her left, and a thrust. The sword leads (longStep); this is what her body does behind it: the turn of her chest, the step under the cut
        if (av === 2) { p.spRy = tri(A, p.spRy, -0.3, 0.22); p.hipRx += tri(A, 0, 0.12, 0.45); p.hipY += tri(A, 0, -0.03, -0.1); p.lLx = tri(A, p.lLx, 0.15, -0.85); p.sLx = tri(A, p.sLx, 0.1, 0.55); p.lRx = tri(A, p.lRx, 0, 0.5); }
        else if (av === 1) { p.spRy = tri(A, p.spRy, 0.6, -0.5); p.hipRx += tri(A, 0, 0.26, -0.04); p.hipY += tri(A, 0, -0.09, 0.03); p.lRx = tri(A, p.lRx, 0.12, -0.55); p.sRx = tri(A, p.sRx, 0.1, 0.35); p.lLx = tri(A, p.lLx, 0, 0.4); }
        else { p.spRy = tri(A, p.spRy, -0.55, 0.6); p.hipRx += tri(A, 0, -0.1, 0.34); p.hipY += tri(A, 0, 0.03, -0.08); p.lLx = tri(A, p.lLx, 0.12, -0.6); p.sLx = tri(A, p.sLx, 0.1, 0.4); p.lRx = tri(A, p.lRx, 0, 0.42); }
        break;
      case 'stitch':       // Senka: a stitch put in, his bodkin sent straight out as his other hand draws back; a quick cut up across with it from low on his left; and a hop, with the bodkin brought down in both hands
        if (av === 1) { p.aRx = tri(A, p.aRx, -0.35, -2.15); p.fRx = tri(A, p.fRx, -1.35, -0.2); p.aRz = tri(A, p.aRz, 1.0, -0.6); p.spRy = tri(A, p.spRy, 0.65, -0.55); p.aLx = tri(A, p.aLx, -0.7, 0.35); p.hipRx += tri(A, 0, 0.22, -0.06); p.hipY += tri(A, 0, -0.07, 0.03); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -2.85, -0.95); p.aLx = tri(A, p.aLx, -2.65, -1.05); p.fRx = tri(A, p.fRx, -0.9, -0.25); p.fLx = tri(A, p.fLx, -1.25, -0.65); p.aRz = tri(A, p.aRz, 0.2, 0.25); p.aLz = tri(A, p.aLz, -0.35, -0.4); bodyY += Math.sin(Math.min(1, A / 0.72) * Math.PI) * 0.17; p.hipRx += tri(A, 0, -0.2, 0.42); p.lLx = tri(A, p.lLx, -0.5, -0.2); p.lRx = tri(A, p.lRx, -0.3, 0.3); p.sLx = tri(A, p.sLx, 0.9, 0.3); p.sRx = tri(A, p.sRx, 0.7, 0.2); }
        else { p.aRx = tri(A, p.aRx, 0.45, -1.42); p.fRx = tri(A, p.fRx, -1.75, -0.04); p.aRz = tri(A, p.aRz, -0.25, 0.08); p.aLx = tri(A, p.aLx, -1.2, 0.55); p.fLx = tri(A, p.fLx, -1.3, -0.7); p.aLz = tri(A, p.aLz, -0.2, 0.3); p.spRy = tri(A, p.spRy, -0.55, 0.5); p.hipRx += tri(A, 0, -0.02, 0.26); p.lLx = tri(A, p.lLx, 0.05, -0.55); p.lRx = tri(A, p.lRx, 0, 0.35); }
        break;
      case 'glaive':       // Zephyrus: the upper blade swept level from his right across to his left; the glaive turned end for end and its other blade brought round from his left; and the glaive lifted over his head in both hands and brought down. (gx, gz: how it lies in his hand)
        if (av === 1) { p.aRx = tri(A, p.aRx, -1.25, -1.05); p.fRx = tri(A, p.fRx, -1.5, -0.2); p.aRz = tri(A, p.aRz, 0.95, -1.05); p.spRy = tri(A, p.spRy, 0.75, -0.7); p.aLx = tri(A, p.aLx, -0.2, 0.55); p.fLx = tri(A, p.fLx, -1.1, -0.5); p.aLz = tri(A, p.aLz, 0.1, 0.85); p.hipRx += tri(A, 0, 0.06, 0.22); p.lRx = tri(A, p.lRx, 0.05, -0.45); p.lLx = tri(A, p.lLx, 0, 0.3); gz = tri(A, GLAIVE_Z, -0.3, 0.1); gx = tri(A, 0, -Math.PI * 0.7, -Math.PI + 1.1); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -2.95, -0.8); p.aLx = tri(A, p.aLx, -2.8, -0.95); p.fRx = tri(A, p.fRx, -0.45, -0.2); p.fLx = tri(A, p.fLx, -0.6, -0.45); p.aRz = tri(A, p.aRz, 0.1, 0.22); p.aLz = tri(A, p.aLz, -0.25, -0.5); p.hipRx += tri(A, 0, -0.22, 0.46); p.hipY += tri(A, 0, 0.05, -0.1); bodyY += Math.sin(Math.min(1, A / 0.7) * Math.PI) * 0.16; p.headRx = tri(A, 0, -0.3, 0.2); gz = tri(A, GLAIVE_Z, -0.1, 0); gx = tri(A, 0, 0.1, 0.95); }
        else { p.aRx = tri(A, p.aRx, -0.75, -1.3); p.fRx = tri(A, p.fRx, -0.6, -0.12); p.aRz = tri(A, p.aRz, -1.2, 0.6); p.spRy = tri(A, p.spRy, -0.75, 0.7); p.aLx = tri(A, p.aLx, -0.6, 0.6); p.fLx = tri(A, p.fLx, -1.0, -0.6); p.aLz = tri(A, p.aLz, 0.3, 0.6); p.hipRx += tri(A, 0, -0.04, 0.22); p.lLx = tri(A, p.lLx, 0.05, -0.5); p.lRx = tri(A, p.lRx, 0, 0.3); gz = tri(A, GLAIVE_Z, -0.25, 0.05); gx = tri(A, 0, 0.5, 1.1); }
        break;
      case 'weave':       // Caelen: glass thrown from his crystal hand, sent straight out; a second sent with a backhand sweep of it from across his body; and the lance levelled at them (gx: the lance, turned in his hand)
        if (av === 1) { p.aLx = tri(A, p.aLx, -1.2, -1.25); p.fLx = tri(A, p.fLx, -1.3, -0.1); p.aLz = tri(A, p.aLz, -1.0, 0.75); p.spRy = tri(A, p.spRy, -0.6, 0.55); p.hipRx += tri(A, 0, 0, 0.14); p.headRy = tri(A, 0, -0.15, 0.2); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -0.5, -1.45); p.fRx = tri(A, p.fRx, -1.9, -0.12); p.aRz = tri(A, p.aRz, -0.3, 0.1); p.spRy = tri(A, p.spRy, -0.55, 0.45); p.aLx = tri(A, p.aLx, -0.9, 0.3); p.hipRx += tri(A, 0, -0.05, 0.24); p.lLx = tri(A, p.lLx, 0.05, -0.5); p.lRx = tri(A, p.lRx, 0, 0.3); gx = tri(A, 0, 0.5, 1.4); }
        else { p.aLx = tri(A, p.aLx, -0.3, -1.5); p.fLx = tri(A, p.fLx, -1.9, -0.08); p.aLz = tri(A, p.aLz, -0.3, 0.05); p.spRy = tri(A, p.spRy, 0.5, -0.45); p.hipRx += tri(A, 0, -0.06, 0.18); p.headRy = tri(A, 0, 0.15, -0.1); }
        break;
      case 'claw':       // the Tiger: one set of claws, the other, and both brought down together from over its head
        if (av === 2) { p.aRx = tri(A, p.aRx, -2.7, -0.7); p.aLx = tri(A, p.aLx, -2.7, -0.7); p.fRx = tri(A, p.fRx, -0.9, -0.2); p.fLx = tri(A, p.fLx, -0.9, -0.2); p.aRz = tri(A, p.aRz, -0.35, 0.2); p.aLz = tri(A, p.aLz, 0.35, -0.2); p.hipRx += tri(A, 0, -0.25, 0.42); p.hipY += tri(A, 0, 0.06, -0.12); break; }
      case 'fans':       // a wide flick of one ring, then the other, and then a turn on his heel with both of them out
        if (av === 2 && v.style === 'fans') { atkSpin = A; p.aRx = tri(A, p.aRx, -1.2, -1.3); p.aLx = tri(A, p.aLx, -1.2, -1.3); p.aRz = tri(A, p.aRz, -1.1, -1.45); p.aLz = tri(A, p.aLz, 1.1, 1.45); p.fRx = p.fLx = -0.12; break; }
        if (av === 1) { p.aLx = tri(A, p.aLx, -1.9, -0.55); p.fLx = tri(A, p.fLx, -1.55, -0.12); p.aLz = tri(A, p.aLz, 0.95, -0.45); p.spRy = tri(A, p.spRy, 0.6, -0.65); }
        else { p.aRx = tri(A, p.aRx, -1.9, -0.55); p.fRx = tri(A, p.fRx, -1.55, -0.12); p.aRz = tri(A, p.aRz, -0.95, 0.45); p.spRy = tri(A, p.spRy, -0.6, 0.65); }
        p.hipRx += tri(A, 0, -0.06, 0.2); break;
      case 'reap':       // a full turn with both blades out; a rising two-handed cut that lifts off the ground; and the two blades closed on them from either side
        if (av === 0) { atkSpin = A; p.aRx = tri(A, p.aRx, -0.3, -1.3); p.aLx = tri(A, p.aLx, -0.3, -1.3); p.aRz = tri(A, p.aRz, -1.5, -0.2); p.aLz = tri(A, p.aLz, 1.5, 0.2); p.fRx = p.fLx = -0.1; }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -1.1, -1.2); p.aLx = tri(A, p.aLx, -1.1, -1.2); p.aRz = tri(A, p.aRz, -1.5, 0.8); p.aLz = tri(A, p.aLz, 1.5, -0.8); p.fRx = p.fLx = -0.15; bodyY += Math.sin(Math.min(1, A / 0.75) * Math.PI) * 0.15; p.hipRx += tri(A, 0, -0.15, 0.3); }
        else { p.aRx = tri(A, p.aRx, 0.5, -2.7); p.aLx = tri(A, p.aLx, 0.5, -2.7); p.aRz = tri(A, p.aRz, 0.4, -0.5); p.aLz = tri(A, p.aLz, -0.4, 0.5); p.fRx = tri(A, p.fRx, -1.2, -0.15); p.fLx = tri(A, p.fLx, -1.2, -0.15); bodyY += Math.sin(Math.min(1, A / 0.75) * Math.PI) * 0.3; p.hipRx += tri(A, 0, 0.3, -0.25); }
        break;
      case 'bow': {       // standing to it; down on one knee for it; and a high one, leaning back
        const e = smooth(seg01(A, 0, 0.22)) * (1 - smooth(seg01(A, 0.8, 1))), q = A < 0.6 ? smooth(seg01(A, 0.12, 0.55)) : 1 - smooth(seg01(A, 0.6, 0.66)), hi = av === 2 ? 0.3 : 0;
        p.aLx = lerp(p.aLx, -1.52 - hi, e); p.fLx = lerp(p.fLx, -0.06, e); p.aLz = lerp(p.aLz, -0.1, e); p.aRx = lerp(p.aRx, -1.25 - hi, e); p.fRx = lerp(p.fRx, lerp(-0.7, -2.2, q), e); p.aRz = lerp(p.aRz, -0.25, e); p.spRy = lerp(p.spRy, -0.3, e); p.headRy = 0.25 * e;
        if (av === 1) { const kn = e * clamp((v.clipDur - 0.24) / 0.2, 0.35, 1);       // (as far down as there is time for: a quick shot is only a dip)
          p.lLx = lerp(p.lLx, -1.45, kn); p.sLx = lerp(p.sLx, 1.55, kn); p.lRx = lerp(p.lRx, 0.2, kn); p.sRx = lerp(p.sRx, 1.45, kn); p.hipY += footed(p) - 0.78; p.spRy = lerp(p.spRy, -0.52, e); p.aLz = lerp(p.aLz, 0.14, e); }
        else if (av === 2) { p.hipRx -= 0.2 * e; p.headRx = -0.14 * e; p.lRx = lerp(p.lRx, 0.3, e); p.lLx = lerp(p.lLx, -0.2, e); }
        break;
      }
      case 'rifle': {       // the long gun brought up to the shoulder; fired from the hip; and from one knee. It kicks as the shot leaves (at 0.6) and settles
        const e = smooth(seg01(A, 0, 0.3)) * (1 - smooth(seg01(A, 0.84, 1))), kick = A >= 0.6 ? 1 - smooth(seg01(A, 0.6, 0.8)) : 0;
        if (av === 1) { p.aRx = lerp(p.aRx, 0.25 - 0.12 * kick, e); p.fRx = lerp(p.fRx, -1.75, e); p.aRz = lerp(p.aRz, -0.12, e); p.aLx = lerp(p.aLx, -0.55 - 0.1 * kick, e); p.fLx = lerp(p.fLx, -0.95, e); p.aLz = lerp(p.aLz, -0.5, e); p.hipRx -= (0.1 + 0.1 * kick) * e; p.hipY -= 0.04 * e; p.headRy = 0.2 * e; p.lLx = lerp(p.lLx, -0.25, e); p.lRx = lerp(p.lRx, 0.25, e); break; }
        p.aRx = lerp(p.aRx, -1.44 - 0.2 * kick, e); p.fRx = lerp(p.fRx, -0.1, e); p.aRz = lerp(p.aRz, 0.1, e); p.aLx = lerp(p.aLx, -1.32 - 0.12 * kick, e); p.fLx = lerp(p.fLx, -0.28, e); p.aLz = lerp(p.aLz, -0.55, e); p.headRy = 0.25 * e; p.headRx = 0.06 * e - 0.1 * kick * e; p.hipRx -= 0.07 * kick * e;
        if (av === 2) { const kn = e * clamp((v.clipDur - 0.24) / 0.2, 0.35, 1); p.hipRx += 0.1 * kn; p.lLx = lerp(p.lLx, -1.45, kn); p.sLx = lerp(p.sLx, 1.55, kn); p.lRx = lerp(p.lRx, 0.2, kn); p.sRx = lerp(p.sRx, 1.45, kn); p.hipY += footed(p) - 0.78; p.headRx += 0.08 * e; }       // (leaning into the stock)
        break;
      }
      case 'cane':       // Ravel: a thread flicked off his fingers; the ring of the cane swung over and pointed at them; and a backhand sweep of his left hand from across him, as one turns a page
        if (av === 1) { p.aRx = tri(A, p.aRx, -2.3, -1.4); p.fRx = tri(A, p.fRx, -1.1, -0.1); p.aRz = tri(A, p.aRz, -0.4, 0.15); p.spRy = tri(A, p.spRy, -0.45, 0.42); p.hipRx += tri(A, 0, -0.08, 0.18); p.aLx = tri(A, p.aLx, -0.7, 0.15); p.lLx = tri(A, p.lLx, 0, -0.32); }
        else if (av === 2) { p.aLx = tri(A, p.aLx, -1.15, -1.2); p.fLx = tri(A, p.fLx, -1.6, -0.12); p.aLz = tri(A, p.aLz, -1.0, 0.85); p.spRy = tri(A, p.spRy, -0.5, 0.5); p.headRy = tri(A, 0, -0.15, 0.2); }
        else { p.aLx = tri(A, p.aLx, -0.6, -1.5); p.fLx = tri(A, p.fLx, -2.05, -0.08); p.aLz = tri(A, p.aLz, -0.35, 0.1); p.spRy = tri(A, p.spRy, 0.45, -0.42); p.hipRx += tri(A, 0, -0.05, 0.16); p.headRy = tri(A, 0, 0.12, -0.1); }
        break;
      case 'falcon': {       // Sable: from a straight arm; from the hip; and across the gauntlet, the barrel laid on it. Each time her left arm goes up as the shot leaves (at 0.6), and a hawk with it
        const e = smooth(seg01(A, 0, 0.3)) * (1 - smooth(seg01(A, 0.84, 1))), kick = A >= 0.6 ? 1 - smooth(seg01(A, 0.6, 0.82)) : 0, up = A >= 0.5 ? smooth(seg01(A, 0.5, 0.64)) * (1 - smooth(seg01(A, 0.8, 1))) : 0;
        if (av === 1) { p.aRx = lerp(p.aRx, 0.2 - 0.12 * kick, e); p.fRx = lerp(p.fRx, -1.72 - 0.12 * kick, e); p.aRz = lerp(p.aRz, -0.14, e); p.spRy = lerp(p.spRy, 0.12, e); p.lLx = lerp(p.lLx, -0.3, e); p.lRx = lerp(p.lRx, 0.28, e); }
        else if (av === 2) { p.aRx = lerp(p.aRx, -1.34 - 0.1 * kick, e); p.fRx = lerp(p.fRx, -0.16 - 0.06 * kick, e); p.aRz = lerp(p.aRz, 0.3, e); p.spRy = lerp(p.spRy, 0.32, e); p.aLx = lerp(p.aLx, -1.15, e); p.fLx = lerp(p.fLx, -1.45, e); p.aLz = lerp(p.aLz, -0.1, e); p.headRx = 0.08 * e; p.lLx = lerp(p.lLx, -0.4, e); p.sLx = lerp(p.sLx, 0.35, e); p.lRx = lerp(p.lRx, 0.3, e); }
        else { p.aRx = lerp(p.aRx, -1.46 - 0.12 * kick, e); p.fRx = lerp(p.fRx, -0.05 - 0.1 * kick, e); p.aRz = lerp(p.aRz, 0.04, e); p.spRy = lerp(p.spRy, 0.3, e); p.headRy = -0.1 * e; p.lRx = lerp(p.lRx, -0.25, e); p.lLx = lerp(p.lLx, 0.22, e); }
        p.aLx = lerp(p.aLx, -1.9, up); p.fLx = lerp(p.fLx, -0.35, up); p.aLz = lerp(p.aLz, 0.5, up); p.hipRx -= 0.07 * kick * e; p.headRx -= 0.06 * kick * e; break;
      }
      case 'cannon': {       // Vance, all from the hip: squared up to it; a long step into it; and down low behind it. His chest comes round until the cannon points where he faces, it kicks as the shot leaves (0.6), and he rides it back. (At anchor the pose is s.siege's, below, and the kick with it)
        const e = smooth(seg01(A, 0, 0.3)) * (1 - smooth(seg01(A, 0.86, 1))), kick = A >= 0.6 ? 1 - smooth(seg01(A, 0.6, 0.9)) : 0;
        hipRy = lerp(hipRy, VN.hyA, e); p.spRy = lerp(p.spRy, -VN.aim - VN.hyA, e); p.aRx += 0.2 * kick * e; p.fRx -= 0.1 * kick * e; p.hipRx -= (0.05 + 0.11 * kick) * e; p.headRx = -0.08 * kick * e;
        if (s.siege > 0) break;
        if (av === 1) { p.lLx = lerp(p.lLx, -0.5, e); p.sLx = lerp(p.sLx, 0.4, e); p.lRx = lerp(p.lRx, 0.42, e); p.sRx = lerp(p.sRx, 0.25, e); }
        else if (av === 2) { p.lLx = lerp(p.lLx, -0.75, e); p.sLx = lerp(p.sLx, 0.95, e); p.lRx = lerp(p.lRx, 0.05, e); p.sRx = lerp(p.sRx, 0.75, e); p.hipRx += 0.12 * e; }
        if (av) p.hipY += footed(p) - 0.78;
        break;
      }
      case 'hurl':       // an overarm throw; a low sidearm one from the right; and a backhand from across his body. The leaf leaves his hand as the arm comes through (see below: it is gone from the hand until he has a fresh one)
        if (av === 1) { p.aRx = tri(A, p.aRx, -0.75, -1.3); p.fRx = tri(A, p.fRx, -1.0, -0.05); p.aRz = tri(A, p.aRz, -1.3, 0.35); p.spRy = tri(A, p.spRy, -0.9, 0.7); p.aLx = tri(A, p.aLx, -0.9, 0.3); p.hipRx += tri(A, 0, 0.1, 0.3); p.hipY += tri(A, 0, -0.06, -0.08); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -1.0, -1.4); p.fRx = tri(A, p.fRx, -1.9, -0.05); p.aRz = tri(A, p.aRz, 1.0, -0.35); p.spRy = tri(A, p.spRy, 0.75, -0.5); p.aLx = tri(A, p.aLx, 0.3, -0.6); p.hipRx += tri(A, 0, 0.05, 0.2); }
        else { p.aRx = tri(A, p.aRx, -2.6, -1.25); p.fRx = tri(A, p.fRx, -1.9, -0.05); p.aRz = tri(A, p.aRz, -0.4, 0.3); p.spRy = tri(A, p.spRy, -0.7, 0.55); p.aLx = tri(A, p.aLx, -1.0, 0.5); p.fLx = tri(A, p.fLx, -0.3, -0.5); p.hipRx += tri(A, 0, -0.1, 0.28); }
        break;
      case 'cast':       // sent from both hands; swung over and down at them with what she holds; and a third of each one's own
        if (av === 1) { p.aRx = tri(A, p.aRx, -2.75, -1.25); p.fRx = tri(A, p.fRx, -0.9, -0.1); p.aRz = tri(A, p.aRz, -0.3, 0.25); p.aLx = tri(A, p.aLx, -0.3, 0.2); p.fLx = tri(A, p.fLx, -1.3, -0.9); p.spRy = tri(A, p.spRy, -0.45, 0.4); p.hipRx += tri(A, 0, -0.1, 0.2); }
        else if (av === 2 && v.key === 'lyra') { p.aLx = tri(A, p.aLx, -0.4, -1.55); p.fLx = tri(A, p.fLx, -1.7, -0.05); p.aLz = tri(A, p.aLz, 0.2, -0.1); p.aRx = tri(A, p.aRx, -0.55, -0.5); p.fRx = tri(A, p.fRx, -1.2, -1.3); p.spRy = tri(A, p.spRy, 0.45, -0.5); p.hipRx += tri(A, 0, -0.05, 0.16); }       // her open left hand sent out, the staff held upright at her side
        else if (av === 2 && v.key === 'sera') { p.aRx = tri(A, p.aRx, -3.0, -1.5); p.fRx = tri(A, p.fRx, -0.1, -0.05); p.aLx = tri(A, p.aLx, -1.2, -0.9); p.fLx = tri(A, p.fLx, -1.5, -1.3); p.aLz = tri(A, p.aLz, -0.35, -0.3); p.headRx = tri(A, 0, -0.3, 0); bodyY += tri(A, 0, 0.06, 0); }       // the wand lifted high, and brought down to point
        else if (av === 2 && v.key === 'miel') { p.aRx = tri(A, p.aRx, -0.5, -1.45); p.fRx = tri(A, p.fRx, -1.6, -0.1); p.aLx = tri(A, p.aLx, -0.5, -1.3); p.fLx = tri(A, p.fLx, -1.6, -0.5); p.aLz = tri(A, p.aLz, -0.3, -0.45); p.aRz = tri(A, p.aRz, 0.2, 0.3); p.hipRx += tri(A, 0, -0.08, 0.22); p.lLx = tri(A, p.lLx, 0, -0.4); }       // the crook levelled at them in both hands, a step behind it
        else if (av === 2) { p.aRx = tri(A, p.aRx, -0.6, -1.5); p.fRx = tri(A, p.fRx, -1.9, -0.1); p.aLx = tri(A, p.aLx, -0.6, -1.5); p.fLx = tri(A, p.fLx, -1.9, -0.1); p.aRz = tri(A, p.aRz, 0.35, 0.3); p.aLz = tri(A, p.aLz, -0.35, -0.3); p.hipRx += tri(A, 0, -0.1, 0.2); }       // (the Heron) both palms sent out together
        else { p.aRx = tri(A, p.aRx, -0.9, -1.3); p.fRx = tri(A, p.fRx, -1.7, -0.45); p.aLx = tri(A, p.aLx, -0.6, -1.25); p.fLx = tri(A, p.fLx, -0.8, -0.15); p.hipRx += tri(A, 0, -0.06, 0.14); }
        break;
      case 'fold':       // Hana: a cut down across with the great blade; the shears put straight out and shut; and both drawn across from wide
        if (av === 2) { p.aRx = tri(A, p.aRx, -1.0, -1.15); p.aLx = tri(A, p.aLx, -1.0, -1.15); p.fRx = tri(A, p.fRx, -0.5, -0.2); p.fLx = tri(A, p.fLx, -0.5, -0.2); p.aRz = tri(A, p.aRz, -1.25, 0.75); p.aLz = tri(A, p.aLz, 1.25, -0.75); p.hipRx += tri(A, 0, -0.1, 0.3); p.hipY += tri(A, 0, 0.04, -0.06); }
        else if (av === 1) { p.aLx = tri(A, p.aLx, 0.3, -1.45); p.fLx = tri(A, p.fLx, -1.7, -0.1); p.spRy = tri(A, p.spRy, 0.45, -0.5); p.hipRx += tri(A, 0, 0, 0.18); v.snip = A < 0.42 ? A / 0.42 : A < 0.6 ? 1 - (A - 0.42) / 0.18 : 0; }
        else { p.aRx = tri(A, p.aRx, -2.6, -0.4); p.fRx = tri(A, p.fRx, -1.1, -0.12); p.aRz = tri(A, p.aRz, -0.5, 0.5); p.spRy = tri(A, p.spRy, -0.55, 0.6); p.hipRx += tri(A, 0, -0.08, 0.22); }
        break;
      case 'chrono':       // Sari: a cog flung from the gauntlet, underhand; the staff swung over to point; and a backhand flick of the gauntlet across her body
        if (av === 1) { p.aLx = tri(A, p.aLx, -1.5, -0.5); p.fLx = tri(A, p.fLx, -0.25, -0.05); p.aLz = tri(A, p.aLz, 0.25, -0.15); p.aRx = tri(A, p.aRx, -0.3, 0.25); p.spRy = tri(A, p.spRy, 0.45, -0.4); p.hipRx += tri(A, 0, -0.1, 0.2); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -1.25, -1.4); p.fRx = tri(A, p.fRx, -1.7, -0.08); p.aRz = tri(A, p.aRz, 0.95, -0.45); p.spRy = tri(A, p.spRy, 0.5, -0.35); p.hipRx += tri(A, 0, 0.04, 0.16); }
        else { p.aRx = tri(A, p.aRx, 0.5, -1.5); p.fRx = tri(A, p.fRx, -1.1, -0.1); p.aRz = tri(A, p.aRz, -0.25, 0.1); p.spRy = tri(A, p.spRy, -0.45, 0.45); p.hipRx += tri(A, 0, 0.08, 0.2); p.hipY += tri(A, 0, -0.04, 0.02); }
        break;
      case 'maul':       // Golgoth: a slap down with the right claw from high on that side; the left brought across backhand; and both brought down together from over his head
        if (av === 1) { p.aLx = tri(A, p.aLx, -1.5, -1.0); p.fLx = tri(A, p.fLx, -1.0, -0.2); p.aLz = tri(A, p.aLz, 1.2, -0.55); p.spRy = tri(A, p.spRy, 0.7, -0.55); p.hipRx += tri(A, 0, 0.05, 0.2); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -2.8, -0.75); p.aLx = tri(A, p.aLx, -2.8, -0.75); p.fRx = tri(A, p.fRx, -0.7, -0.15); p.fLx = tri(A, p.fLx, -0.7, -0.15); p.aRz = tri(A, p.aRz, -0.35, 0.05); p.aLz = tri(A, p.aLz, 0.35, -0.05); p.hipRx += tri(A, 0, -0.22, 0.4); p.hipY += tri(A, 0, 0.04, -0.12); }
        else { p.aRx = tri(A, p.aRx, -2.6, -0.85); p.fRx = tri(A, p.fRx, -0.9, -0.1); p.aRz = tri(A, p.aRz, -0.45, 0.2); p.spRy = tri(A, p.spRy, -0.5, 0.45); p.hipRx += tri(A, 0, -0.1, 0.3); }
        break;
      case 'tide':       // Nerith: the bell rung out before her; a wave of her other hand, palm out; and both arms drawn in and opened toward them (each time the tendrils before her lash out: nerStep)
        if (av === 1) { p.aLx = tri(A, p.aLx, -0.5, -1.55); p.fLx = tri(A, p.fLx, -1.9, -0.12); p.aLz = tri(A, p.aLz, -0.25, 0.1); p.spRy = tri(A, p.spRy, 0.4, -0.45); p.aRx = tri(A, p.aRx, -0.2, 0.15); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -1.1, -1.45); p.aLx = tri(A, p.aLx, -1.1, -1.45); p.fRx = tri(A, p.fRx, -2.0, -0.15); p.fLx = tri(A, p.fLx, -2.0, -0.15); p.aRz = tri(A, p.aRz, 0.4, -0.5); p.aLz = tri(A, p.aLz, -0.4, 0.5); bodyY += tri(A, 0, 0.05, 0.02); }
        else { p.aRx = tri(A, p.aRx, -2.5, -1.4); p.fRx = tri(A, p.fRx, -1.2, -0.1); p.aRz = tri(A, p.aRz, -0.4, 0.2); p.spRy = tri(A, p.spRy, -0.4, 0.4); p.aLx = tri(A, p.aLx, -0.6, 0.2); }
        p.hipRx += tri(A, 0, -0.1, 0.16); break;
      case 'zflick':       // Zarek: he reaches up over his shoulder, draws a spire from his back and hurls it overhand at them, his other hand pointing the way; the right, the left, and the right again with his weight thrown in after it
        if (av === 1) { p.aLx = tri(A, p.aLx, -2.95, -1.35); p.fLx = tri(A, p.fLx, -1.65, -0.08); p.aLz = tri(A, p.aLz, 0.22, -0.1); p.spRy = tri(A, p.spRy, 0.4, -0.5); p.aRx = tri(A, p.aRx, -1.15, 0.35); p.fRx = tri(A, p.fRx, -0.3, -0.6); p.aRz = tri(A, p.aRz, -0.1, -0.25); p.lRx = tri(A, p.lRx, 0, -0.4); p.lLx = tri(A, p.lLx, 0, 0.25); }
        else { const w = av === 2 ? 1.25 : 1; p.aRx = tri(A, p.aRx, -2.95, -1.35); p.fRx = tri(A, p.fRx, -1.65, -0.08); p.aRz = tri(A, p.aRz, -0.22, 0.1); p.spRy = tri(A, p.spRy, -0.4 * w, 0.5 * w); p.aLx = tri(A, p.aLx, -1.15, 0.35); p.fLx = tri(A, p.fLx, -0.3, -0.6); p.aLz = tri(A, p.aLz, 0.1, 0.25); p.lLx = tri(A, p.lLx, 0, -0.4 * w); p.lRx = tri(A, p.lRx, 0, 0.25 * w);
          if (av === 2) bodyY += tri(A, 0, 0.05, 0.08); }
        p.hipRx += tri(A, 0, -0.08, 0.22); p.hipY += tri(A, 0, 0.0, -0.05); p.headRx = tri(A, p.headRx, -0.1, 0.08); break;
      case 'orb':       // pushed out from both hands; swept across with one; and lifted over his head and brought down
        if (av === 1) { p.aRx = tri(A, p.aRx, -1.3, -1.35); p.fRx = tri(A, p.fRx, -1.2, -0.1); p.aRz = tri(A, p.aRz, 0.9, -0.7); p.aLx = tri(A, p.aLx, -0.3, -0.2); p.spRy = tri(A, p.spRy, 0.5, -0.5); orb = tri(A, 0, -0.1, 1); }
        else if (av === 2) { p.aRx = tri(A, p.aRx, -2.8, -1.2); p.aLx = tri(A, p.aLx, -2.8, -1.2); p.fRx = tri(A, p.fRx, -0.3, -0.1); p.fLx = tri(A, p.fLx, -0.3, -0.1); p.aRz = tri(A, p.aRz, -0.3, 0.1); p.aLz = tri(A, p.aLz, 0.3, -0.1); bodyY += tri(A, 0, 0.1, -0.04); orb = tri(A, 0, -0.3, 1); }
        else { p.aRx = tri(A, p.aRx, -0.2, -1.5); p.fRx = tri(A, p.fRx, -1.3, -0.08); p.aLx = tri(A, p.aLx, -0.2, -1.2); p.fLx = tri(A, p.fLx, -1.0, -0.2); orb = tri(A, 0, -0.15, 1); }
        break;
    }
  }
  if (s.dead > 0) v.clip = null;
  let C = v.clip, cu = 0;
  if (C) { cu = (v.clipU += dt / v.clipD); if (cu >= 1) C = v.clip = null; }
  const c = C ? 0 : s.cast || 0;
  if (c > 0) {       // plain cast pose (battle spells and skills without a clip)
    if (v.style === 'cast' || v.style === 'orb') { p.aRx = lerp(p.aRx, -2.3, c * 0.85); p.aLx = lerp(p.aLx, -1.9, c * 0.85); p.fRx = lerp(p.fRx, -0.5, c); orb = Math.max(orb, c * 0.6); }
    else { p.aLx = lerp(p.aLx, -1.5, c * 0.7); p.fLx = lerp(p.fLx, -0.3, c); p.spRy += 0.25 * c; }
    p.hipRx -= 0.08 * c;
  }
  if (s.dash) { p.hipRx = 0.5; p.lLx = -0.95; p.sLx = 0.3; p.lRx = 0.8; p.sRx = 0.5; p.aLx = 0.9; p.aRx = Math.min(p.aRx, -0.2); flare = 0.3; }
  if (s.leap) { p.lLx = p.lRx = -0.9; p.sLx = p.sRx = 1.4; p.aRx = -2.7; p.aLx = v.style === 'smash2' ? -2.7 : -2.0; p.hipRx = 0.2; flare = 0.3; }
  if (s.spin) { spin = 1; p.aRz = -1.45; p.aLz = 1.45; p.aRx = p.aLx = 0; p.fRx = p.fLx = -0.1; flare = 0.2; }
  if (C) {
    const w = (C.snap ? 1 : Math.min(1, cu / 0.1)) * (1 - smooth(seg01(cu, 0.78, 1)));
    for (const ch of CLIP_CH) { const a = C[ch]; if (a) p[ch] = lerp(p[ch], KF(cu, a), w); }
    if (C.hipY) p.hipY += KF(cu, C.hipY) * w;
    if (C.hipRy) hipRy = lerp(hipRy, KF(cu, C.hipRy), w);
    if (C.orb) orb = lerp(orb, KF(cu, C.orb), w);
    if (C.hop) bodyY += C.hop * Math.sin(Math.min(1, cu / 0.62) * Math.PI);
    flare = Math.max(flare, 0.55 * w);
  }
  if (A >= 0) flare = Math.max(flare, 0.3 * Math.sin(Math.min(1, A) * Math.PI));
  if (s.kneel > 0) {       // on one knee (Odile's Anneal), her head bowed over the blade she holds level before her (the blade: longStep)
    const k = smooth(s.kneel); p.hipY = lerp(p.hipY, 0.47, k) + Math.sin(t * 2.4) * 0.008 * k; p.hipRx = lerp(p.hipRx, 0.12, k); p.spRy = lerp(p.spRy, 0, k);
    p.lLx = lerp(p.lLx, -1.5, k); p.sLx = lerp(p.sLx, 1.5, k); p.lRx = lerp(p.lRx, 0.12, k); p.sRx = lerp(p.sRx, 1.6, k);
    p.aRx = lerp(p.aRx, -1.05, k); p.fRx = lerp(p.fRx, -0.75, k); p.aRz = lerp(p.aRz, 0.12, k); p.aLx = lerp(p.aLx, -0.55, k); p.fLx = lerp(p.fLx, -1.25, k); p.aLz = lerp(p.aLz, -0.2, k); p.headRx = lerp(p.headRx, 0.32, k);
  }
  if (s.siege > 0) {       // Vance at anchor: down on his right knee, his left foot planted before him, the cannon's barrels up to lob over what is between; each shell kicks it back down the line of them
    const k = smooth(s.siege), kick = A >= 0.6 ? 1 - smooth(seg01(A, 0.6, 0.9)) : 0;
    p.hipY = lerp(p.hipY, v.hipY - 0.34 - 0.03 * kick + Math.sin(t * 2.4) * 0.006, k); p.lLx = lerp(p.lLx, -1.4, k); p.sLx = lerp(p.sLx, 1.4, k); p.lRx = lerp(p.lRx, 0.15, k); p.sRx = lerp(p.sRx, 1.5, k); p.hipRx = lerp(p.hipRx, 0.06 - 0.1 * kick, k);
    p.aRx = lerp(p.aRx, 0.35 + 0.2 * kick, k); p.fRx = lerp(p.fRx, -2.4 + 0.12 * kick, k); p.aRz = lerp(p.aRz, -0.5, k); hipRy = lerp(hipRy, VN.hyS, k); p.spRy = lerp(p.spRy, -VN.aimS - VN.hyS, k); p.headRy = lerp(p.headRy, 0, k); p.headRx = lerp(p.headRx, -0.14 - 0.06 * kick, k);
  }
  if (s.stun) { p.hipRx = 0.14 + Math.sin(t * 9) * 0.04; p.headRx = 0.35; headRz = Math.sin(t * 6) * 0.3; p.aLx = p.aRx = 0.1; p.fLx = p.fRx = -0.2; if (v.style === 'cannon') { p.aRx = 0.4; p.fRx = -1.55; } }       // (Vance does not let go of the cannon: it sags in his hands)
  let rYaw = null, rSpin = I > 0 ? Q.spin : 0, lift = 0, wpT = I > 0 ? Q.wp : 0, airRx = 0;
  if (s.air > 0) {       // thrown into the air: flung back, arms and legs trailing; gathered in again on the way down
    const e = Math.min(1, s.air * 7) * (1 - smooth(seg01(s.air, 0.82, 1))), w = Math.sin(t * 13 + v.seed) * 0.12; airRx = -0.62 * e;
    p.aLz = lerp(p.aLz, 1.3 + w, e); p.aRz = lerp(p.aRz, -1.3 + w, e); p.aLx = lerp(p.aLx, -0.7, e); p.aRx = lerp(p.aRx, -0.7, e); p.fLx = lerp(p.fLx, -0.5, e); p.fRx = lerp(p.fRx, -0.5, e);
    p.lLx = lerp(p.lLx, -0.55 - w, e); p.lRx = lerp(p.lRx, 0.2 + w, e); p.sLx = lerp(p.sLx, 0.9, e); p.sRx = lerp(p.sRx, 0.5, e); p.headRx = lerp(p.headRx, -0.35, e); p.hipRx = lerp(p.hipRx, -0.12, e); headRz *= 1 - e; flare = Math.max(flare, 0.5 * e);
  }
  if (s.recall > 0) {       // each hero's own way of waiting; at the very end they are drawn up and away
    const R = _rq, fn = RECALL[v.key]; R.y = R.rx = R.hz = R.spin = R.wp = 0; R.yaw = null; R.gz = null; p.hov = !!v.hover;
    if (fn) fn(p, R, s.recall * 6, s.recall); else { p.aLz += 0.25; p.aRz -= 0.25; p.headRx = -0.2; R.y = 0.04 + Math.sin(t * 4) * 0.02; }
    bodyY += R.y; bodyRx += R.rx; headRz += R.hz; rYaw = R.yaw; rSpin = R.spin; wpT = R.wp; flare = Math.max(flare, 0.12);       // (wpT: the weapon turned in the hand)
    const q = seg01(s.recall, 0.93, 1); lift = q * q;
  }
  if (s.arrive > 0) lift = Math.max(lift, (1 - smooth(Math.min(1, s.arrive / 0.7))) * 1.1);       // and set down again at the fountain, with a bend of the knees
  if (s.arrive > 0.55) { const a = Math.sin(seg01(s.arrive, 0.55, 1) * Math.PI); p.hipY -= 0.16 * a; p.lLx -= 0.5 * a; p.lRx -= 0.5 * a; p.sLx += 0.9 * a; p.sRx += 0.9 * a; p.hipRx += 0.15 * a; }
  bodyY += lift * 1.5;
  if (s.dead > 0 && v.style === 'reap') { const d = smooth(Math.min(1, s.dead * 1.5)); bodyY = 0.95 * d; spin = 1; p.aLz = 1.5; p.aRz = -1.5; p.aLx = p.aRx = -0.2; p.fLx = p.fRx = -0.1; p.headRx = -0.7 * d; p.lLx = 0.2; p.lRx = -0.15; p.sLx = p.sRx = 0.6; }       // it does not fall: it is lifted, turning, arms wide, into its own eclipse
  else if (s.dead > 0) { const d = smooth(Math.min(1, s.dead * 2.2)); airRx = 0; bodyRx = -1.5 * d; bodyY = 0.14 * d; p.aLz = lerp(p.aLz, 1.2, d); p.aRz = lerp(p.aRz, -1.2, d); p.aLx = p.aRx = 0; p.lLx = -0.2 * d; p.lRx = 0.15 * d; p.hipY = v.hipY; if (v.style === 'cannon') p.fRx = lerp(p.fRx, -0.3, d); }       // (Vance's cannon down beside him, not stood on its stock)
  const k = Math.min(1, dt * (A >= 0 || C || s.dash || s.leap ? 38 : 16)), set = (o, ax, val) => { o.rotation[ax] += (val - o.rotation[ax]) * k; };
  if (v.lg) { const F = v.lg.fk; B.armL.rotation.set(F[0], 0, F[1]); B.foreL.rotation.set(F[2], 0, 0); B.armR.rotation.set(F[3], 0, F[4]); B.foreR.rotation.set(F[5], 0, 0); }       // (Odile: her arms as they would be without her sword to lead them, before it does)
  else if (v.vk) { const F = v.vk; B.armL.rotation.set(F[0], 0, F[1]); B.foreL.rotation.set(F[2], 0, 0); }       // (and Vance's left, before it is put on his cannon)
  else if (v.srK) { const F = v.srK; B.armL.rotation.set(F[0], 0, F[1]); B.foreL.rotation.set(F[2], 0, 0); B.armR.rotation.set(F[3], 0, F[4]); B.foreR.rotation.set(F[5], 0, 0); }       // (and Sorrel's, before they are put on her gun: srGrip)
  set(B.armL, 'x', p.aLx); set(B.foreL, 'x', p.fLx); set(B.armL, 'z', p.aLz); set(B.armR, 'x', p.aRx); set(B.foreR, 'x', p.fRx); set(B.armR, 'z', p.aRz);
  set(B.legL, 'x', p.lLx); set(B.legR, 'x', p.lRx); set(B.shinL, 'x', p.sLx); set(B.shinR, 'x', p.sRx);
  { const hy = v.fig && v.fig.rig.hip ? v.fig.rig.hip + (p.hipY - 0.78) * v.fig.legK : p.hipY; B.hips.position.y += (hy - B.hips.position.y) * k; } set(B.hips, 'x', p.hipRx); set(B.spine, 'y', p.spRy);       // (the heights of the poses are given for legs as they were in the first figures)
  if (v.style === 'cannon') { if (s.dead > 0 || s.air > 0 || s.recall > 0) hipRy = 0; set(B.hips, 'y', hipRy); p.headRy -= (hipRy + 0.3 * p.spRy) * 0.9; }       // (Vance's head stays on what he faces, however the rest of him is turned)
  set(B.head, 'x', p.headRx); set(B.head, 'y', p.headRy - p.spRy * 0.7); set(B.head, 'z', headRz);
  if (v.style === 'long') longStep(v, s, t, dt, A, C, cu, k);
  if (C && C.roll) { const a = TAU * C.roll * cu, h = 0.8, ca = Math.cos(a); B.body.rotation.x = a; B.body.position.y = h - h * ca + (0.21 + (C.lift || 0) * 0.5) * (1 - ca); B.body.position.z = -h * Math.sin(a); }      // somersault about the hips, lifted so the head (and whatever it wears) clears the ground
  else {
    if (B.body.rotation.x > Math.PI) B.body.rotation.x -= TAU;
    B.body.rotation.x += (bodyRx + airRx - B.body.rotation.x) * Math.min(1, dt * 14); B.body.position.y += (bodyY - B.body.position.y) * k; B.body.position.z = 0;
  }
  if (C && C.spin) B.body.rotation.y = -TAU * C.spin * (1 - (1 - cu) * (1 - cu));
  else if (atkSpin >= 0) B.body.rotation.y = -TAU * smooth(Math.min(1, atkSpin / 0.7));
  else if (spin) B.body.rotation.y -= dt * 21; else if (rSpin) B.body.rotation.y += dt * rSpin; else B.body.rotation.y = angLerp(B.body.rotation.y, rYaw == null ? 0 : rYaw, Math.min(1, dt * (rYaw == null ? 14 : 7)));
  { const sy = 1 + lift * 0.55, sx = 1 - Math.min(0.8, lift * 0.7), bs = B.body.scale; bs.x += (sx - bs.x) * k; bs.z = bs.x; bs.y += (sy - bs.y) * k; }       // drawn thin as the light takes them
  if (B.crest) set(B.crest, 'x', -0.12 - rk * 0.42 + Math.sin(t * 3.1 + v.seed) * 0.05 - (C ? 0.2 : 0));
  if (B.corona) { B.rays.rotation.z = t * 0.5; const q = 1 + Math.sin(t * 2.3 + v.seed) * 0.04 + (C || A >= 0 ? 0.14 : 0), c0 = B.corona.scale.x; B.corona.scale.setScalar(c0 + (q - c0) * Math.min(1, dt * 8)); }
  if (B.anL) {       // Senka's feelers: laid back when he runs and flat in a leap, spread while he is unseen (v.dusk), and at rest one twitches and then the other
    const back = s.leap || s.air > 0 ? 0.6 : rk * 0.42 + (C ? 0.18 : 0), sw = Math.sin(t * 2.3 + v.seed) * 0.05, q1 = Math.pow(Math.max(0, Math.sin(t * 0.9 + v.seed)), 8), q2 = Math.pow(Math.max(0, Math.sin(t * 0.9 + v.seed + 1.3)), 8), sp = v.dusk ? 0.22 : 0, b0 = v.anB || 0, bk = v.anB = b0 + (back - b0) * Math.min(1, dt * 9);
    B.anL.rotation.x = -0.5 - bk + sw - q1 * 0.3; B.anR.rotation.x = -0.5 - bk - sw - q2 * 0.3; B.anL.rotation.z = -(0.5 + sp) + q1 * 0.14; B.anR.rotation.z = 0.5 + sp - q2 * 0.14;
  }
  if (B.gsh) {       // Caelen's shards: they go round by his crystal hand, wider and quicker when he casts or strikes, and close over his palm when he stands and watches them (v.gshI)
    const busy = C || A >= 0 ? 1 : 0, bq = v.gshB = (v.gshB || 0) + (busy - (v.gshB || 0)) * Math.min(1, dt * 8), gi = I > 0 ? (v.gshI || 0) : 0, gq = v.gshQ = (v.gshQ || 0) + (gi - (v.gshQ || 0)) * Math.min(1, dt * 5);
    v.gshA = (v.gshA == null ? v.seed : v.gshA) + dt * (1.7 + bq * 5.5 + gq * 1.2); B.gsh.rotation.y = v.gshA; B.gsh.rotation.z = Math.sin(t * 1.3 + v.seed) * 0.16;
    if (v.gshX == null) v.gshX = B.gsh.position.x; B.gsh.position.set(v.gshX * (1 - 0.16 * gq), 1.1 + 0.36 * gq + Math.sin(t * 2.1 + v.seed) * 0.04, 0.2 + 0.2 * gq); B.gsh.scale.setScalar(1 + bq * 0.45 - gq * 0.3);
  }
  if (B.zwL) {       // Zephyrus' wings: at rest folded behind him, their wrists high and the long feathers hanging; wide in a leap (and beating) and in the air; swept back in his dash; open when he casts, half open when he strikes, a little as he runs; opened wide in his idle stretch (v.zwI, with a shake: v.zwS) and as a recall goes through
    const want = s.dead > 0 ? 0.1 : s.leap ? 1 : s.air > 0 ? 0.85 : s.dash ? 0.75 : C ? (v.clipI === 2 ? 1 : 0.8) : s.recall > 0 ? 0.3 + 0.7 * smooth(seg01(s.recall, 0.8, 0.93)) : A >= 0 ? 0.26 + 0.3 * Math.sin(Math.min(1, A) * Math.PI) : Math.max(rk * 0.28, I > 0 ? (v.zwI || 0) : 0);
    const o0 = v.wOpen || 0, o = v.wOpen = o0 + (want - o0) * Math.min(1, dt * (want > o0 ? 12 : 4.5));
    const beat = s.leap ? Math.sin(t * 15) * 0.3 : Math.sin(t * 1.7 + v.seed) * (0.022 + 0.04 * o) + (I > 0 ? (v.zwS || 0) : 0), back = s.dash ? 0.55 : rk * 0.22;
    for (const [w, w2, kk] of [[B.zwL, B.zwL2, 1], [B.zwR, B.zwR2, -1]]) { w.rotation.z = kk * (0.98 - 0.48 * o + beat); w.rotation.y = kk * (0.72 - 0.52 * o + back); w.rotation.x = -0.14 * (1 - o); w2.rotation.z = kk * (-1.92 + 2.04 * o - beat * 0.7); }
  }
  if (B.mwL) {       // Senka's wings: folded down his back; wide open in a leap, half open when he strikes, casts or runs; a slow breath of them while he is unseen (v.dusk), a shiver when he idles (v.mwI)
    const dk = v.dusk ? 0.16 + 0.08 * Math.sin(t * 2.1 + v.seed) : 0, want = s.dead > 0 ? 0.5 : s.leap || s.air > 0 ? 1 : s.dash ? 0.85 : C ? 0.62 : A >= 0 ? 0.3 + 0.25 * Math.sin(Math.min(1, A) * Math.PI) : Math.max(rk * 0.2, dk), o0 = v.wOpen || 0;
    const o = v.wOpen = o0 + (want - o0) * Math.min(1, dt * (want > o0 ? 16 : 5)), fl = Math.sin(t * (s.leap ? 40 : 7) + v.seed) * (s.leap ? 0.2 : 0.02 + rk * 0.03) + (I > 0 ? (v.mwI || 0) : 0);
    for (const [w, kk] of [[B.mwL, 1], [B.mwR, -1]]) { w.rotation.z = kk * (0.1 + o * 1.5 + fl); w.rotation.x = 0.16 - o * 0.52; w.rotation.y = -kk * o * 0.4; }
  }
  if (B.wings) {       // the hanging blades spread when it strikes or casts and fold when it idles
    const o = v.wOpen = (v.wOpen || 0) + (Math.min(1, (A >= 0 ? 1 : 0) + (C ? 1 : 0) + rk * 0.45) - (v.wOpen || 0)) * Math.min(1, dt * 9);
    B.wings.position.y = 1.36 + (v.hover || 0) + Math.sin(t * 1.9 + v.seed) * 0.05;
    for (let i = 0; i < 4; i++) { const w = B['wb' + i], kk = w.userData.k, hi = w.userData.hi; w.rotation.z = -kk * ((hi ? 0.35 : 0.95) + o * (hi ? 0.5 : 0.55) + Math.sin(t * 2.2 + i * 1.3) * 0.05); w.rotation.x = -0.25 - o * 0.35 + Math.sin(t * 1.7 + i) * 0.04; }
  }
  if (v.style === 'weave') {       // Caelen's lance, turned in his hand: levelled for a thrust (gx, from his attacks); brought down level as it is drawn across for the mirrors; and for the storm turned point down over his head, and driven in
    if (C) { const w = (C.snap ? 1 : Math.min(1, cu / 0.1)) * (1 - smooth(seg01(cu, 0.78, 1))), i = v.clipI; gx = lerp(gx, i === 2 ? -2.8 * smooth(seg01(cu, 0.08, 0.34)) : i === 1 ? 1.1 * smooth(seg01(cu, 0.3, 0.55)) : -0.1, w); }
    wpT += gx;
  }
  if (v.style === 'glaive') {       // the glaive in his hand: laid across his body at rest (GLAIVE_Z), turned in his fist to lead with a blade in a cut, end for end between one cut and the next, and stood upright when he rests on it (gx, gz from his attacks and skills; Q, R from his idle and his recall)
    if (v.wr0 == null) v.wr0 = B.wpnR.rotation.x;
    if (C) { const w = (C.snap ? 1 : Math.min(1, cu / 0.1)) * (1 - smooth(seg01(cu, 0.78, 1))), i = v.clipI;       // in a skill: the dash and the turn lead with a blade, as a cut does; in the Crash it is over his head, and then upright before him
      gz = lerp(gz, i === 2 ? -0.12 : i === 1 ? 0 : -0.77, w); gx = lerp(gx, i === 2 ? (cu < 0.56 ? 0.2 : 0.42) : i === 1 ? 0.15 : 1.03, w); }
    const gq = s.recall > 0 ? _rq.gz : I > 0 ? Q.gz : null, kk = Math.min(1, dt * (A >= 0 || C ? 30 : 11)), z1 = gq == null ? gz : gq, x1 = gx + wpT;
    v.gx = (v.gx || 0) + (x1 - (v.gx || 0)) * kk; v.gz = v.gz == null ? z1 : v.gz + (z1 - v.gz) * kk;
    B.wpnR.rotation.x = v.wr0 + v.gx; B.wpnR.rotation.z = v.gz;
  } else if (v.style !== 'long') {       // what the right hand holds, turned in the hand (wpT), kept turning (wps: Thorn's hook on its chain) or spun about its own length (wys), and let up out of the hand (wo: Orin's leaf, tossed)
    const ws = I > 0 ? Q.wps : 0, wy = I > 0 ? Q.wys : 0, wo = I > 0 ? Q.wo : 0, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (ws) v.wsA = (v.wsA || 0) + dt * ws; else if (v.wsA) { v.wsA = wrap(v.wsA) * Math.max(0, 1 - dt * 10); if (Math.abs(v.wsA) < 0.01) v.wsA = 0; }
    if (wy) v.wyA = (v.wyA || 0) + dt * wy; else if (v.wyA) { v.wyA = wrap(v.wyA) * Math.max(0, 1 - dt * 10); if (Math.abs(v.wyA) < 0.01) v.wyA = 0; }
    if (wpT || v.wpT || v.wsA || v.wsOn) { v.wpT = (v.wpT || 0) + (wpT - (v.wpT || 0)) * Math.min(1, dt * (wpT ? (A >= 0 || C ? 26 : 9) : 18)); if (!wpT && Math.abs(v.wpT) < 0.004) v.wpT = 0; if (v.wr0 == null) v.wr0 = B.wpnR.rotation.x; B.wpnR.rotation.x = v.wr0 + v.wpT + (v.wsA || 0); v.wsOn = !!v.wsA; }
    if (v.wyA || v.wyOn) { B.wpnR.rotation.y = v.wyA || 0; v.wyOn = !!v.wyA; }
    if (wo || v.woT) { v.woT = (v.woT || 0) + (wo - (v.woT || 0)) * Math.min(1, dt * 30); if (!wo && Math.abs(v.woT) < 0.004) v.woT = 0; B.wpnR.position.z = v.woT; }
  }
  if (v.style === 'zflick') zkStep(v, B, A, av, C, cu, t);
  if (v.style === 'hurl') {       // what he throws is out of his hand from the moment of release, and a fresh leaf snaps into it soon after
    const w = B.wpnR, out = (A >= 0.6 && A < 0.96) || (!!C && v.clipI === 1 && cu > 0.3 && cu < 0.9);
    if (out) { if (w.visible) w.visible = false; v.wk = 0; }
    else { if (!w.visible) { w.visible = true; v.wk = 0.001; } if (v.wk > 0) { v.wk = Math.min(1, v.wk + dt * 6.5); const q = v.wk, e = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2); w.scale.setScalar(0.3 + 0.7 * e); if (q >= 1) { v.wk = 0; w.scale.setScalar(1); } } }
  }
  clothStep(v, t, dt, flare + (v.hover ? 0.12 : 0));
  if (B.tend) nerStep(v, B, s, t, dt, A, C, cu);
  if (B.hk0) flockStep(v, B, s, t, dt, A, C);
  if (B.pup) pupStep(v, s, t, dt);
  if (B.skorb) { B.skorb.rotation.y = t * 1.7 + v.seed; B.skorb.position.y = 1.12 + Math.sin(t * 2.1 + v.seed) * 0.06; }
  if (B.orb) { const oi = v.orbI = (v.orbI || 0) + ((I > 0 ? Q.orb : 0) - (v.orbI || 0)) * Math.min(1, dt * 6), oa = t * 1.5; B.orb.position.x = Math.sin(oa) * 0.62 * oi; B.orb.position.z = lerp(0.3 + orb * 0.5, Math.cos(oa) * 0.62, oi); B.orb.position.y = 1.22 + Math.sin(t * 2.6) * 0.06 + (v.hover || 0); const sc = 1 + Math.max(0, orb) * 0.6; B.orb.scale.set(sc, sc, sc); B.motes.rotation.y = t * 3.2; B.motes.rotation.x = t * 1.1; }
  if (B.bees) {       // her bees: slow rounds close to her while she tends, fast and wide while she stings (v.sting, 0..1, is set by the view from her temper)
    const q = v.sting || 0, sc = 1 + q * 0.3; v.beeA = (v.beeA == null ? v.seed : v.beeA) + dt * (2.3 + q * 4.8);
    B.bees.rotation.y = v.beeA; B.bees.rotation.z = Math.sin(t * 1.7 + v.seed) * (0.2 + q * 0.25); B.bees.position.y = 1.34 + Math.sin(t * 2.3 + v.seed) * 0.05; B.bees.scale.setScalar(sc);
    B.bees2.rotation.y = -v.beeA * 1.37; B.bees2.rotation.x = Math.sin(t * 1.3 + v.seed) * (0.22 + q * 0.3); B.bees2.scale.setScalar(sc);
    if (!v.beeW) { v.beeW = []; B.bees.traverse(x => { if (x.userData.beeWing) v.beeW.push(x); }); B.bees2.traverse(x => { if (x.userData.beeWing) v.beeW.push(x); }); }
    for (let i = 0; i < v.beeW.length; i++) v.beeW[i].scale.y = Math.cos(t * (46 + q * 16) + i * 1.9);       // wings
  }
  if (B.skep) {       // the skep hangs plumb from the crook, and comes round to it a little late when the crook is swung
    if (s.dead > 0) { B.skep.quaternion.slerp(_skI, Math.min(1, dt * 6)); v.skq = null; }
    else {
      B.wpnR.getWorldQuaternion(_skA); v.o.getWorldQuaternion(_skB);
      if (!v.skq) v.skq = new THREE.Quaternion().copy(_skB); else v.skq.copy(_skA).multiply(B.skep.quaternion).slerp(_skB, Math.min(1, dt * 10));
      B.skep.quaternion.copy(_skA).invert().multiply(v.skq);
    }
  }
  if (B.crn0) {       // Hana. Her cranes ride the air about her, each round its own place, their wings beating; while she spins they go round her with the storm, and one comes to her blade hand when she holds it out (v.crI). The shears open and shut as she strikes with them or tries them (v.snip; a recall says so by _rq.snip)
    const sp = s.spin ? 1 : 0, sk = v.crS = (v.crS || 0) + (sp - (v.crS || 0)) * Math.min(1, dt * 7), ci = I > 0 ? (v.crI || 0) : 0;
    for (let i = 0; i < 4; i++) { const c = B['crn' + i], p0 = c.userData.p0, ph = t * (0.9 + i * 0.13) + i * 1.7 + v.seed, ra = t * 7 + i * (TAU / 4);
      let x = p0[0] + Math.sin(ph) * 0.07, y = p0[1] + Math.sin(ph * 1.7) * 0.08, z = p0[2] + Math.cos(ph * 0.8) * 0.06;
      if (sk > 0.01) { x = lerp(x, Math.cos(ra) * 0.95, sk); z = lerp(z, Math.sin(ra) * 0.95, sk); y = lerp(y, 0.7 + i * 0.32, sk); }
      if (i === 1 && ci > 0) { x = lerp(x, -0.62, ci); y = lerp(y, 1.32, ci); z = lerp(z, 0.36, ci); }
      c.position.set(x, y, z); c.rotation.y = sk > 0.01 ? lerp(Math.sin(ph * 0.6) * 0.5, -ra, sk) : Math.sin(ph * 0.6) * 0.5; c.rotation.x = Math.sin(ph * 1.3) * 0.12;
      const fl = 0.25 + Math.sin(t * (9 + i * 1.3) + i * 2) * (0.5 + 0.2 * sk); B['crn' + i + 'L'].rotation.z = fl; B['crn' + i + 'R'].rotation.z = -fl; }
    const sn = Math.max(A >= 0 || I > 0 ? (v.snip || 0) : 0, s.recall > 0 ? (_rq.snip || 0) : 0), op = 0.2 + sn * 0.5; if (!(A >= 0) && !(I > 0)) v.snip = 0;
    B.shA.rotation.z += (op - B.shA.rotation.z) * Math.min(1, dt * 30); B.shB.rotation.z = -B.shA.rotation.z;
  }
  if (B.tabF || B.tabB) {       // the panels that hang before and behind: each is lifted by whichever knee comes up under it
    const fw = Math.max(0, -p.lLx, -p.lRx), bw = Math.max(0, p.lLx, p.lRx), kk = Math.min(1, dt * 16), sway = Math.sin(t * 2.2 + v.seed) * 0.025;
    if (B.tabF) B.tabF.rotation.x += (-0.02 - fw * 0.95 + sway - B.tabF.rotation.x) * kk; if (B.tabB) B.tabB.rotation.x += (0.02 + bw * 0.95 + sway - B.tabB.rotation.x) * kk;
  }
  if (B.cog0) {       // Sari. The wheels of her staff turn against one another, faster when she casts or strikes (and while she looks her gauntlet over: v.cgI); and the hourglass is gone from her back while it is thrown and its dome stands (v.hgOut: the view says so), and back with a start
    const busy = C || A >= 0 ? 1 : 0, bq = v.cgB = (v.cgB || 0) + (busy - (v.cgB || 0)) * Math.min(1, dt * 6); v.cgA = (v.cgA == null ? v.seed : v.cgA) + dt * (0.8 + bq * 6.5 + (I > 0 ? (v.cgI || 0) : 0) * 1.5);
    B.cog0.rotation.z = v.cgA; B.cog1.rotation.z = 0.2 - v.cgA * 1.65; B.cog2.rotation.z = 0.1 - v.cgA * 1.93; B.cog3.rotation.z = 0.3 - v.cgA * 2.6;
    const g = B.glass; if (v.hgOut) { if (g.visible) g.visible = false; v.hgK = 0; } else { if (!g.visible) { g.visible = true; v.hgK = 0.001; } if (v.hgK > 0) { v.hgK = Math.min(1, v.hgK + dt * 5); const q = v.hgK, e = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2); g.scale.setScalar(0.3 + 0.7 * e); if (q >= 1) { v.hgK = 0; g.scale.setScalar(1); } } }
  }
  if (B.boil) {       // Vance. The cannon lies across him: the forearm that holds it turned in at the shoulder, and it a little in that hand (not when it is up on his shoulder for a recall, and less when he is thrown). His left hand is put under its barrels wherever they are, but for when he lobs a canister with it, or is thrown, or has fallen; standing idle it goes to the valve on top and turns it (v.vnI). Each front of his coat is lifted by the knee under it. And the boiler shakes with what it holds (v.vnP, 0..1: the view says)
    const F = v.vk || (v.vk = [0, 0, 0]), free = s.air > 0 || s.dead > 0, up = s.recall > 0, kk = Math.min(1, dt * 12), ac = up ? 0 : free ? 0.4 : 1;
    F[0] = B.armL.rotation.x; F[1] = B.armL.rotation.z; F[2] = B.foreL.rotation.x;
    B.armR.rotation.y += (VN.psi * ac - B.armR.rotation.y) * kk; B.wpnR.rotation.y += (VN.wy * ac - B.wpnR.rotation.y) * kk;
    const gw = free || up || (!!C && v.clipX === 1 && cu < 0.8) ? 0 : 1, g0 = v.vnG == null ? 1 : v.vnG, g = v.vnG = Math.abs(gw - g0) < 0.004 ? gw : g0 + (gw - g0) * Math.min(1, dt * (gw ? 9 : 18));
    if (v.vnX == null) { v.vnX = B.armL.position.x; v.vnY = B.boil.position.y; } B.armL.position.x = v.vnX - VN.sh[0] * g; B.armL.position.z = VN.sh[1] * g;
    if (g > 0) { const vi = I > 0 ? (v.vnI || 0) : 0, a = VN.grip, b = VN.valve;
      B.armR.updateMatrix(); B.foreR.updateMatrix(); B.handR.updateMatrix(); B.wpnR.updateMatrix(); _vnM.copy(B.armR.matrix).multiply(B.foreR.matrix).multiply(B.handR.matrix).multiply(B.wpnR.matrix);
      _vnV.set(lerp(a[0], b[0], vi) + Math.sin(t * 7) * 0.03 * vi, lerp(a[1], b[1], vi), lerp(a[2], b[2], vi) + Math.cos(t * 7) * 0.03 * vi).applyMatrix4(_vnM);
      armReach(B.armL, B.foreL, _vnV.x, _vnV.y, _vnV.z, 0.6, -0.7, -0.25, 0.28, g); }
    const ck = Math.min(1, dt * 16), sway = Math.sin(t * 2.2 + v.seed) * 0.02;
    B.ctL.rotation.x += (-0.02 - Math.max(0, -p.lLx) * 0.92 + sway - B.ctL.rotation.x) * ck; B.ctR.rotation.x += (-0.02 - Math.max(0, -p.lRx) * 0.92 - sway - B.ctR.rotation.x) * ck;
    const pr = v.vnP || 0, sh = pr * pr * 0.014; B.boil.rotation.x = Math.sin(t * 33 + v.seed) * sh; B.boil.position.y = v.vnY + Math.sin(t * 41 + v.seed) * sh * 0.3;
  }
  if (v.style === 'rifle') srGrip(v, B, s, C, cu, I, dt);
  if (B.lant) {       // Halvar. The flame in his lantern beats: slowly at rest, hard when he strikes or casts, and it burns up while he breathes with it (v.lnI) or waits for the way home. Each skirt of his tunic is lifted by whichever knee comes up under it. And while the Sovereign is out (v.form) its flames stand up out of him and waver, and his fists turn in theirs
    const busy = C || A >= 0 ? 1 : 0, bq = v.lnB = (v.lnB || 0) + (busy - (v.lnB || 0)) * Math.min(1, dt * 7), li = s.recall > 0 ? 0.6 + 0.4 * s.recall : I > 0 ? (v.lnI || 0) : 0, beat = 0.5 + 0.5 * Math.sin(t * (2.6 + bq * 9) + v.seed);
    B.lcore.scale.setScalar(s.dead > 0 ? 0.5 : 0.92 + 0.14 * beat + 0.3 * bq + 0.4 * li + (v.form ? 0.4 : 0));
    const fw = Math.max(0, -p.lLx, -p.lRx), bw = Math.max(0, p.lLx, p.lRx), kk = Math.min(1, dt * 16), sway = Math.sin(t * 2.2 + v.seed) * 0.025;
    B.hvF.rotation.x += (-0.05 - fw * 0.95 + sway - B.hvF.rotation.x) * kk; B.hvB.rotation.x += (0.05 + bw * 0.95 + sway - B.hvB.rotation.x) * kk;
    if (v.form) { const e = v.sovK = Math.min(1, (v.sovK || 0.001) + dt / 0.35), up = e + 0.25 * Math.sin(e * Math.PI), f1 = Math.sin(t * 11 + v.seed), f2 = Math.sin(t * 7.3 + v.seed * 2);
      B.sov.scale.set(up * (1 + 0.04 * f2), up * (1 + 0.08 * f1), up * (1 + 0.04 * f2)); B.sovH.scale.set(1, up * (1 + 0.04 * f2), 1); B.sovT.scale.setScalar(up * (1 + 0.05 * f1));
      B.sovL.scale.setScalar(up * (1 + 0.06 * Math.sin(t * 13 + 1.7))); B.sovR.scale.setScalar(up * (1 + 0.06 * Math.sin(t * 13))); B.sovL.rotation.y = 0.3 * Math.sin(t * 6.1); B.sovR.rotation.y = 0.3 * Math.sin(t * 6.1 + 2); }       // (the gauntlets flicker and turn a little either way: they do not spin, now that they are claws)
  }
  if (B.jaw) {       // Golgoth. His jaw drops as he roars into a skill, a little with each blow and at the top of each breath; and the light of the pods on his back breathes with him, brighter while he is among his spore pods (v.gnear: the view) or recalling
    const br = Math.sin(t * 1.3 + v.seed), want = 0.56 + (s.dead > 0 ? 0.16 : C ? 0.36 * Math.sin(Math.min(1, cu / 0.5) * Math.PI) + 0.06 : A >= 0 ? 0.24 * Math.sin(Math.min(1, A) * Math.PI) : s.stun || s.air > 0 ? 0.2 : 0.05 * Math.max(0, br) + (I > 0 ? 0.2 * (v.gsI || 0) : 0));       // (it hangs open always, gaping on its fangs)
    B.jaw.rotation.x += (want - B.jaw.rotation.x) * Math.min(1, dt * 14);
    const gl = 0.86 + 0.14 * br + (v.gnear ? 0.18 : 0) + (s.recall > 0 ? 0.3 * s.recall : 0) + (C ? 0.25 : 0);
    for (const h of B.gpods.children) h.scale.setScalar(h.userData.s0 * gl);
  }
  if (B.korb && !v.form) {       // Kiri the Mage: the orb turns over her palm and its two moons go round it (quicker as she casts or strikes), the crystal turns by her other hand, and her butterflies fly about her
    const bq = v.kbB = (v.kbB || 0) + ((C || A >= 0 ? 1 : 0) - (v.kbB || 0)) * Math.min(1, dt * 8);
    B.korb.rotation.y = t * 0.8; B.korb2.rotation.y = t * (2.2 + bq * 6); B.korb2.rotation.z = 0.3; B.korb.position.z = 0.2 + Math.sin(t * 2.2 + v.seed) * 0.02; B.korb.scale.setScalar(1 + bq * 0.25);
    B.kcrys.rotation.y = t * 1.4; B.kcrys.position.y = -0.12 + Math.sin(t * 1.9 + v.seed + 1) * 0.025;
    for (let i = 0; i < 3; i++) { const bf = B['kbf' + i], a = t * (0.85 + 0.18 * i) * (i === 1 ? -1 : 1) + i * 2.1 + v.seed, r = 0.62 + 0.12 * Math.sin(t * 0.7 + i * 1.7), fl = 0.25 + 0.95 * Math.abs(Math.sin(t * 13 + i * 1.3));
      bf.position.set(Math.cos(a) * r, 1.25 + 0.32 * Math.sin(t * 1.1 + i * 2.3) + 0.05 * Math.sin(t * 7 + i), Math.sin(a) * r); bf.rotation.set(0.25 * Math.sin(t * 3 + i), -a + (i === 1 ? Math.PI : 0), 0);
      B['kbf' + i + 'L'].rotation.z = fl; B['kbf' + i + 'R'].rotation.z = -fl; }
  }
  if (B.bust) bustSpring(v, B, s, dt);
}
const _skA = new THREE.Quaternion(), _skB = new THREE.Quaternion(), _skI = new THREE.Quaternion();
function animUnit(v, u, s, t, dt) {
  if (v.kind === 'ward') { wardStep(v, u, t); return; }
  const B = v.b, sub = v.sub;
  v.runK += ((s.moving ? 1 : 0) - v.runK) * Math.min(1, dt * 10);
  if (s.moving) v.walk += dt * s.speed * (sub === 'lord' ? 2.2 : 6);
  const sw = Math.sin(v.walk), A = s.atk, k = Math.min(1, dt * 22);
  if (v.kind === 'minion' && sub !== 'lord' && !v.mob) {
    if (sub === 'siege') {
      B.chassis.position.y = 0.3 + Math.abs(sw) * 0.02 * v.runK; B.chassis.rotation.z = sw * 0.03 * v.runK;
      B.barrel.position.z = 0.08 - (A >= 0 ? (A < 0.6 ? 0 : (1 - seg01(A, 0.6, 1)) * 0.22) : 0);
    } else {
      if (B.legL) { B.legL.rotation.x = -sw * 0.7 * v.runK; B.legR.rotation.x = sw * 0.7 * v.runK; }
      B.hips.position.y = 0.4 + Math.abs(Math.cos(v.walk)) * 0.03 * v.runK + (sub === 'ranged' ? Math.sin(t * 3 + v.seed) * 0.02 : 0);
      const ar = A >= 0 ? (sub === 'melee' ? tri(A, -0.5, -2.6, -0.2) : tri(A, -0.5, -0.9, -1.5)) : -0.5 - sw * 0.3 * v.runK;
      B.armR.rotation.x += (ar - B.armR.rotation.x) * Math.min(1, dt * 34); B.armL.rotation.x = -0.6 + sw * 0.3 * v.runK;
      B.hips.rotation.x = A >= 0 ? tri(A, 0, -0.1, 0.22) : 0.08 * v.runK;
    }
    return;
  }
  const br = Math.sin(t * 2 + v.seed);
  if (sub === 'sprite') {
    const hop = s.moving ? Math.abs(Math.sin(v.walk)) * 0.16 : 0, lunge = A >= 0 ? tri(A, 0, -0.12, 0.3) : 0;
    B.hips.position.y = 0.26 + hop; B.hips.position.z = lunge; B.hips.scale.y = 1 + br * 0.04 - (A >= 0 ? tri(A, 0, 0.12, -0.08) : 0);
  } else if (sub === 'crawler' || sub === 'brood' || sub === 'hoard') {       // many legs, in two sets: one goes forward as the other goes back
    const w = v.walk * (sub === 'crawler' ? 2.1 : 1.1), s2 = Math.sin(w), c2 = Math.cos(w), big = sub !== 'crawler', y0 = sub === 'hoard' ? 0.46 : sub === 'brood' ? 0.36 : 0.24, tw = !s.moving && Math.sin(t * 0.9 + v.seed * 3) > 0.93 ? Math.sin(t * 40) * 0.08 : 0;       // (tw: standing, it twitches now and then)
    B.legA.rotation.y = s2 * 0.3 * v.runK + tw; B.legB.rotation.y = -s2 * 0.3 * v.runK - tw; B.legA.position.y = Math.max(0, c2) * 0.05 * v.runK; B.legB.position.y = Math.max(0, -c2) * 0.05 * v.runK;
    B.hips.position.y = y0 + br * 0.012 + Math.abs(s2) * 0.02 * v.runK + (A >= 0 ? tri(A, 0, big ? 0.14 : 0.2, 0) : 0); B.hips.position.z = A >= 0 ? tri(A, 0, -0.1, big ? 0.16 : 0.3) : 0; B.hips.rotation.x = A >= 0 ? tri(A, 0, -0.45, 0.2) : 0; B.hips.rotation.z = s2 * 0.05 * v.runK;
    if (B.head) B.head.rotation.y = Math.sin(t * 0.8 + v.seed) * 0.2;
  } else if (sub === 'burster') {       // it waddles, and what is in it swells and sinks
    const sw2 = 1 + 0.07 * Math.sin(t * 5 + v.seed), hop = Math.abs(sw) * 0.08 * v.runK; B.hips.position.y = 0.42 + hop; B.hips.rotation.z = sw * 0.16 * v.runK; B.hips.scale.set(sw2, 2 - sw2 + (A >= 0 ? tri(A, 0, 0.18, -0.12) : 0), sw2); B.hips.position.z = A >= 0 ? tri(A, 0, -0.08, 0.2) : 0;
  } else if (sub === 'wraith') {       // it goes by floating
    B.hips.position.y = 0.75 + Math.sin(t * 1.7 + v.seed) * 0.07; B.hips.rotation.x = 0.1 + 0.22 * v.runK + (A >= 0 ? tri(A, 0, -0.2, 0.25) : 0); B.hips.rotation.z = Math.sin(t * 1.1 + v.seed) * 0.06; B.rag.rotation.x = 0.25 * v.runK + Math.sin(t * 2.6 + v.seed) * 0.12; B.rag.rotation.z = Math.sin(t * 2.1 + v.seed) * 0.08;
    const a = A >= 0 ? tri(A, -0.2, -1.5, -0.5) : -0.2 + Math.sin(t * 1.9 + v.seed) * 0.14; B.armL.rotation.x += (a - B.armL.rotation.x) * Math.min(1, dt * 20); B.armR.rotation.x += (a - 0.1 - B.armR.rotation.x) * Math.min(1, dt * 20);
  } else if (sub === 'shaman') {
    B.hips.position.y = 0.55 + Math.abs(sw) * 0.04 * v.runK + br * 0.01; B.hips.rotation.x = 0.16 + (A >= 0 ? tri(A, 0, -0.15, 0.1) : 0); B.hips.rotation.z = sw * 0.08 * v.runK; B.head.rotation.y = Math.sin(t * 1.3 + v.seed) * 0.3; B.head.rotation.x = -0.1 + br * 0.05;
    const a = A >= 0 ? tri(A, 0, -0.9, 0.25) : br * 0.04; B.armR.rotation.x += (a - B.armR.rotation.x) * Math.min(1, dt * 20); B.armL.rotation.x = -0.2 + sw * 0.3 * v.runK;
  } else if (sub === 'turtle') {
    if (B.jaw) {       // one of Riverback's kinds (turtleParts): it breathes heavily, sways its head, and lunges with its jaws wide to bite
      const slow = Math.sin(t * 1.3 + v.seed);
      B.hips.position.y = 0.5 + br * 0.025 + Math.abs(sw) * 0.03 * v.runK; B.hips.rotation.z = sw * 0.05 * v.runK; B.hips.rotation.x = A >= 0 ? tri(A, 0, 0.08, -0.12) : 0;
      B.head.position.z = 1.0 + (A >= 0 ? tri(A, 0, -0.22, 0.6) : br * 0.04); B.head.position.y = 0.6 + (A >= 0 ? tri(A, 0, 0.16, -0.5) : br * 0.03); B.head.rotation.x = A >= 0 ? tri(A, 0.4, 0.0, 0.8) : 0.4 + br * 0.04;       // (it strikes down, at what stands under it) B.head.rotation.y = A >= 0 ? 0 : slow * 0.22;
      B.jaw.rotation.x = A >= 0 ? tri(A, 0.3, 0.95, 0) : 0.3 + (br + 1) * 0.07;
      if (B.sail) { B.sail.rotation.z = Math.sin(t * 3.2 + v.seed) * 0.1; B.sail.rotation.x = Math.sin(t * 2.1 + v.seed) * 0.05; }       // (the wind in its sails)
      return;
    }
    B.hips.position.y = 0.42 + br * 0.015; B.hips.rotation.z = sw * 0.03 * v.runK;
    B.head.position.z = 0.72 + (A >= 0 ? tri(A, 0, -0.2, 0.4) : br * 0.03); B.head.rotation.x = A >= 0 ? tri(A, 0, -0.3, 0.2) : 0;
  } else {   // golems and the lord
    const big = sub === 'lord', crab = sub === 'skitter', h0 = big ? 1.2 : crab ? 0.3 : 0.62;
    B.hips.position.y = h0 + br * (big ? 0.03 : 0.015) + Math.abs(sw) * 0.04 * v.runK; B.hips.rotation.z = sw * 0.05 * v.runK;
    if (crab) {       // claws snap forward instead of swinging overhead, and it scuttles with a wobble
      const sn = A >= 0 ? tri(A, 0, -0.9, 0.5) : 0; B.armR.rotation.x += (sn + br * 0.06 - B.armR.rotation.x) * Math.min(1, dt * 30); B.armL.rotation.x += ((A >= 0 ? sn * 0.5 : 0) - br * 0.06 - B.armL.rotation.x) * Math.min(1, dt * 30);
      B.armR.rotation.y = -0.25 + sw * 0.2 * v.runK; B.armL.rotation.y = 0.25 + sw * 0.2 * v.runK; B.hips.rotation.y = sw * 0.12 * v.runK; B.hips.rotation.x = A >= 0 ? tri(A, 0, -0.1, 0.2) : 0; return;
    }
    const ar = A >= 0 ? tri(A, 0, -2.6, -0.5) : -sw * 0.35 * v.runK + br * 0.04, al = A >= 0 ? tri(A, 0, big ? -2.6 : 0.3, big ? -0.5 : 0.1) : sw * 0.35 * v.runK - br * 0.04;
    B.armR.rotation.x += (ar - B.armR.rotation.x) * Math.min(1, dt * 30); B.armL.rotation.x += (al - B.armL.rotation.x) * Math.min(1, dt * 30);
    B.hips.rotation.x = A >= 0 ? tri(A, 0, -0.12, 0.25) : 0;
    if (B.head) B.head.rotation.y = Math.sin(t * 0.8 + v.seed) * 0.2;
  }
}
function animStructure(v, s, t, dt) {
  const cr = v.b.crystal, dead = s.dead;
  if (!v.tw) { v.tw = v.o.getObjectByName('tower'); v.rb = v.o.getObjectByName('rubble'); v.gem = v.o.getObjectByName('gem'); v.halo = cr.getObjectByName('halo'); }
  v.tw.visible = !dead; v.rb.visible = dead; cr.visible = !dead;
  if (s.kind === 'turret') { const n = dead ? 0 : s.plates | 0; if (v.pn !== n || v.pg !== s.ghost) { if (!v.pl) v.pl = v.o.getObjectByName('plates'); v.pl.visible = n > 0; v.pl.children.forEach((m, i) => { m.visible = i < n; m.material = v.keep ? plateMats()[s.ghost ? 1 : 0] : s.ghost ? GX.mat.goldGhost : GX.mat.gold; m.castShadow = !s.ghost; }); v.pn = n; v.pg = s.ghost; } }
  if (dead) return;
  if (v.ghost !== s.ghost) { v.ghost = s.ghost; const K = v.keep; v.tw.material = K ? K[s.ghost ? 1 : 0] : s.ghost ? GX.mat.vcGhost : GX.mat.vc; v.tw.castShadow = !s.ghost; v.gem.material = K ? K[s.ghost ? 1 : 0] : crystalMat(v.gem.userData.hex, s.ghost); v.halo.visible = !s.ghost; }
  const charge = s.windT > 0 ? 1 : 0; v.ch = (v.ch || 0) + (charge - (v.ch || 0)) * Math.min(1, dt * 12);
  if (s.kind === 'turret') {
    cr.position.y = 4.05 + Math.sin(t * 2 + v.seed) * 0.1; cr.rotation.y = t * (1.1 + v.ch * 5);
    const sc = 1 + v.ch * 0.25; cr.scale.set(sc, sc, sc);
    v.halo.scale.setScalar(2.4 + v.ch * 1.6 + Math.sin(t * 3) * 0.15);
  } else {
    cr.position.y = 2.75 + Math.sin(t * 1.6) * 0.12; cr.getObjectByName('gem').rotation.y = t * 0.6; v.b.orbit.rotation.y = -t * 0.9;
    v.halo.scale.setScalar(4.2 + Math.sin(t * 3) * 0.3 + v.ch * 2);
  }
}
