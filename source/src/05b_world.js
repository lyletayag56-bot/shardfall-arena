/* ============================================================
   3D world: the ground and what lies on it, raised jungle walls,
   river, forest, hideable grass and base decor
   ============================================================ */
const PAL = {
  top: '#2c6a40', top2: '#3a8749', top3: '#215436',
  rock: '#8a7f6d', rockHi: '#b0a48d', rockLo: '#585247',
  floor: '#5c9c53', lane: '#cbb383', lane2: '#dcc798', laneEdge: '#a18c63', yard: '#c2ad84', path: '#a59a6c',
  river: '#2c88a0', river2: '#45adbf', camp: '#8f8a66', pit: '#236a84', stone: '#8d96a0', stone2: '#aab3bc',
  blue: '#46b4ff', red: '#ff5d5d',
};
const WORLD = { N: 480, hgt: null, group: null, bushes: [], deco: [], ground: [], gmat: null, glv: -1, mask: null, msize: 1024, water: null, skirtY: 0.74, swap: false, gtex: null, mtex: null, sideG: null, key: '', half: true, far: null, loops: {}, tsize: 2048, gloom: false };
const teamHex = t => { if (WORLD.swap && (t === BLUE || t === RED)) t = 1 - t; return t === BLUE ? PAL.blue : t === RED ? PAL.red : '#e8b55a'; };
/* Which team is shown in the allies' colour. A player on the red team sees their own side blue and the other red, like the bars, the
   minimap and the score on their screen (the map itself is not turned: their base stays at the top right). Nothing is painted again
   for it: the two bases differ only in colour and the map is the same after a half turn, so the ground's paint and the bases'
   ornaments are simply turned half round; the units and buildings are built in the other colour as they come (see unitInstance). */
function worldSide(swap) {
  swap = !!swap; const gl = !!(typeof G !== 'undefined' && G && G.wd);       // (Wave Defense is fought in the same place gone dark: gloomPaint)
  /* The layout the match is played on is another than the one that stands built, or it is one that does not look the same turned
     half round: the world is built again, for such a one in the colours it is seen in (nothing is turned then). */
  if (WORLD.gloom !== gl || WORLD.key !== MAPS.key || (!WORLD.half && WORLD.swap !== swap)) { worldDrop(); WORLD.gloom = gl; WORLD.swap = worldHalf() ? false : swap; buildWorld(WORLD.tsize); }
  moodSet();
  if (WORLD.swap === swap) return; WORLD.swap = swap;
  if (WORLD.gtex) { WORLD.gtex.center.set(0.5, 0.5); WORLD.gtex.rotation = swap ? Math.PI : 0; WORLD.gtex.updateMatrix(); }
  if (WORLD.sideG) { WORLD.sideG.rotation.y = swap ? Math.PI : 0; WORLD.sideG.position.set(swap ? W * S3 : 0, 0, swap ? W * S3 : 0); WORLD.sideG.updateMatrixWorld(true); }
}

/* Does the layout look the same turned half round? Then one painting serves both sides, as with the classic layout (worldSide). */
function worldHalf() {
  if (!MAPS.key) return true;
  const n = FN * FN; if (MAPS.remade || MAPS.yards) for (let k = 0; k < n >> 1; k++) if (Math.abs(sdg[k] - sdg[n - 1 - k]) > 8) return false;
  const near = (a, b) => Math.abs(a - b) < 5, pair = (A, B, same) => A.length === B.length && A.every(a => B.some(b => near(b.x, W - a.x) && near(b.y, W - a.y) && (!same || same(a, b)))), pts = L => L.map(p => ({ x: p[0], y: p[1] }));
  return pair(MAP.bushes, MAP.bushes, (a, b) => near(a.r, b.r)) && pair(MAP.circles, MAP.circles, (a, b) => a.kind === b.kind) && pair(MAP.turrets, MAP.turrets) && pair(MAP.crystal, MAP.crystal) && pair(MAP.spawn, MAP.spawn) &&
    pair(pts(MAP.lanes.top), pts(MAP.lanes.bot)) && pair(pts(MAP.lanes.mid), pts(MAP.lanes.mid));
}
/* The ground of a layout whose walls are not the classic ones is not a list of roads and clearings any more, and neither is ground
   that the turrets' yards have been opened in (mapYards: every layout of three lanes), so it is measured off the game's collision field. WORLD.far is, for every fine cell, what sdWalk says there: how far it is to the walkable ground, below
   zero on it. The field knows that to 96 units; further into the rock the distance is carried on from cell to cell (two sweeps). */
function worldFar() {
  const n = FN, F = new Float32Array(n * n), deep = k => sdg[k] <= 0.01 - SDC, a = FC, b = FC * Math.SQRT2;
  for (let k = 0; k < n * n; k++) F[k] = deep(k) ? 1e6 : -sdg[k] - 16;
  const pull = (k, q, w) => { const v = F[q] + w; if (v < F[k]) F[k] = v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (!deep(k)) continue; if (i) pull(k, k - 1, a); if (j) { pull(k, k - n, a); if (i) pull(k, k - n - 1, b); if (i < n - 1) pull(k, k - n + 1, b); } }
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { const k = j * n + i; if (!deep(k)) continue; if (i < n - 1) pull(k, k + 1, a); if (j < n - 1) { pull(k, k + n, a); if (i < n - 1) pull(k, k + n + 1, b); if (i) pull(k, k + n - 1, b); } }
  return F;
}
function worldDrop() {       // the world as it stands built is taken down (its meshes' buffers and its textures are freed; the materials it shares with others are left)
  const g = WORLD.group; if (!g) return; GX.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  if (WORLD.gtex) WORLD.gtex.dispose(); if (WORLD.mtex) WORLD.mtex.dispose(); if (WORLD.macro) WORLD.macro.dispose(); WORLD.macro = null; for (const t of WORLD.dtex || []) t.dispose();
  GLM.on = false; for (const m of GLM.mats) m.dispose(); GLM.mats = [];
  if (WORLD.gmat) WORLD.gmat.dispose();
  WORLD.group = WORLD.sideG = WORLD.gtex = WORLD.mtex = WORLD.dtex = WORLD.far = WORLD.gmat = WORLD.mask = WORLD.gmask = null; WORLD.ground = []; WORLD.deco = []; WORLD.bushes = []; WORLD.loops = {};
}
/* signed distance to the walkable area in sim units: <0 walkable, >0 inside a wall */
function sdWalk(x, y) {
  if (WORLD.far) {       // a layout with walls of its own: off the field
    const fx = clamp(x / FC - 0.5, 0, FN - 1.001), fy = clamp(y / FC - 0.5, 0, FN - 1.001), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, F = WORLD.far, k = j * FN + i;
    return Math.max((F[k] * (1 - u) + F[k + 1] * u) * (1 - v) + (F[k + FN] * (1 - u) + F[k + FN + 1] * u) * v, MAP.bounds[0] - x, x - MAP.bounds[1], MAP.bounds[0] - y, y - MAP.bounds[1]);
  }
  let d = 1e9;
  for (const c of MAP.circles) { const v = Math.hypot(x - c.x, y - c.y) - c.r; if (v < d) d = v; }
  for (const c of MAP.corridors) { const v = polyDist(x, y, c.pts) - c.w / 2; if (v < d) d = v; }
  const b0 = MAP.bounds[0], b1 = MAP.bounds[1];
  return Math.max(d, b0 - x, x - b1, b0 - y, y - b1);
}
/* How high the ground stands so far (sd) from where anyone can walk: a wall of rock in two ledges, its edge broken in and out (never at
   its foot, which is where the game says the wall is), and uneven woodland on top. */
function heightOf(sd, x, y) {
  if (sd <= 0) return 0;
  const s = sd + ((vnoise(x / 46, y / 46, 31) - 0.5) * 34 + (vnoise(x / 17, y / 17, 32) - 0.5) * 13) * smooth(sd / 26);
  let h = smooth(s / 24) * (0.3 + 0.16 * vnoise(x / 90, y / 90, 33)) + smooth((s - 24) / 26) * (0.26 + 0.2 * vnoise(x / 230, y / 230, 7)) + smooth((sd - 70) / 260) * 0.55 * vnoise(x / 400 + 9, y / 400 + 3, 8) + smooth((sd - 40) / 60) * 0.07 * vnoise(x / 60, y / 60, 34);
  const e = Math.min(x, W - x, y, W - y);
  if (e < 140) h = lerp(WORLD.skirtY, h, Math.max(0, e) / 140);
  return h;
}
function hAt(x, z) {          // terrain height in metres at world metres
  const N = WORLD.N, fx = x / WM * N, fz = z / WM * N;
  if (fx <= 0 || fz <= 0 || fx >= N || fz >= N) return WORLD.skirtY;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, H = WORLD.hgt, r = N + 1;
  return (H[j * r + i] * (1 - u) + H[j * r + i + 1] * u) * (1 - v) + (H[(j + 1) * r + i] * (1 - u) + H[(j + 1) * r + i + 1] * u) * v;
}

/* ---------- painting (canvas 2D in sim units) ---------- */
function traceWalk(g, grow) {
  if (WORLD.far) {       // a layout with walls of its own: the ground as the field has it, grown by so much (its outlines, kept for the next painting)
    const L = WORLD.loops[grow] || (WORLD.loops[grow] = mapLoops(WORLD.far, grow, 1e6));
    g.beginPath(); for (const l of L) { g.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) g.lineTo(l[i][0], l[i][1]); g.closePath(); }
    g.fill('evenodd'); return;
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const c of MAP.corridors) { g.lineWidth = c.w + grow * 2; g.beginPath(); c.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
  for (const c of MAP.circles) { g.beginPath(); g.arc(c.x, c.y, c.r + grow, 0, TAU); g.fill(); }
}
/* The turrets' yards (mapYards), drawn in by so much from their edges, as a path to fill: where a yard runs on into its road there
   is no edge, so paving laid by this joins the road's without a seam. */
function traceYard(g, inset) {
  const key = 'yard' + MAPS.rev + ':' + inset; let L = WORLD.loops[key];
  if (!L) { const F = new Float32Array(FN * FN); for (let k = 0; k < F.length; k++) F[k] = -yard[k]; L = WORLD.loops[key] = mapLoops(F, -inset, 1e6); }
  g.beginPath(); for (const l of L) { g.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) g.lineTo(l[i][0], l[i][1]); g.closePath(); }
}
function clipBounds(g, grow) { const b0 = MAP.bounds[0] - grow, b1 = MAP.bounds[1] + grow; g.beginPath(); g.rect(b0, b0, b1 - b0, b1 - b0); g.clip(); }
function strokePoly(g, pts, w, col, dash) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col; g.setLineDash(dash || []);
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
}
/* Two paintings go with the ground, both the size of the map. The mask says what lies where: how much paving (red), bare earth (green)
   and cut slabs (blue), and in a painting of its own the river's bed (paintMask); its edges are soft, and it is the surfaces
   themselves that decide in the end where one gives way to another (groundMat, 05aa_surf). The tint (paintTint) is what is laid
   over them all as a colour through which they are seen: #bcbcbc changes nothing, darker is shade, and a side's rings are the
   side's colour. */
const TINT0 = '#bcbcbc';
function paintMask(size) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.setTransform(size / W, 0, 0, size / W, 0, 0); g.globalCompositeOperation = 'lighter'; return g; };
  const A = mk(), B = mk(), N = 5, ch = ['#330000', '#003300', '#000033'];
  const road = (g, pts, w, soft, k) => { for (let i = 0; i < N; i++) strokePoly(g, pts, Math.max(8, w - soft * (i / (N - 1)) * 2), ch[k]); };       // full in the middle, less toward its edges
  const disc = (g, x, y, r, soft, k) => { g.fillStyle = ch[k]; for (let i = 0; i < N; i++) { g.beginPath(); g.arc(x, y, Math.max(4, r - soft * i / (N - 1)), 0, TAU); g.fill(); } };
  for (const c of MAP.corridors) {
    if (c.kind === 'path') { road(A, c.pts, c.w - 36, 74, 1); }
    else if (c.kind === 'lane') { road(A, c.pts, c.w - 28, 46, 0); road(A, c.pts, c.w + 34, 30, 1); }
    else if (c.kind === 'river') road(B, c.pts, c.w + 26, 52, 0);
  }
  if (MAPS.yards) for (let i = 0; i < N; i++) { A.fillStyle = ch[0]; traceYard(A, 14 + i * 10); A.fill('evenodd'); }
  for (const c of MAP.circles) {
    if (c.kind === 'camp') disc(A, c.x, c.y, c.r * 0.96, c.r * 0.5, 1);
    else if (c.kind === 'pit') disc(B, c.x, c.y, c.r + 12, 60, 0);
    else if (c.kind === 'base') { disc(A, c.x, c.y, c.r + 6, 30, 2); disc(A, c.x, c.y, c.r + 40, 40, 1); }
  }
  for (const t of MAP.turrets) disc(A, t.x, t.y, 134, 20, 2);
  for (const b of MAP.bushes) disc(A, b.x, b.y, b.r * 0.8, b.r * 0.5, 1);
  const a = A.getImageData(0, 0, size, size).data, b = B.getImageData(0, 0, size, size).data, o = new Uint8Array(size * size * 4);
  for (let i = 0; i < o.length; i += 4) { const rv = b[i], sl = a[i + 2]; o[i + 1] = a[i + 1]; o[i + 2] = sl; o[i] = Math.min(a[i], 255 - sl); o[i + 3] = Math.max(0, rv - a[i] * 0.55); }       // (at a ford the road's stones lie under the water)
  A.canvas.width = B.canvas.width = 1; return o;
}
function paintTint(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), k = size / W; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = TINT0; g.fillRect(0, 0, W, W);
  const blob = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(col, a)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const D = 300, n = Math.ceil(W / D); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) for (let q = 0; q < 2; q++) { const v = hash2(i, j, 13 + q); blob((i + hash2(i, j, 1 + q)) * D, (j + hash2(i, j, 5 + q)) * D, 170 + hash2(i, j, 9 + q) * 200, v < 0.45 ? '#93a89c' : v < 0.7 ? '#d8d2b0' : '#b2c49c', 0.20); }
  // shade at the foot of the walls: the walls are drawn far to one side, and only their shadow falls into the picture
  const m = document.createElement('canvas'); m.width = m.height = size; const q = m.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, size, size); q.setTransform(k, 0, 0, k, 0, 0); q.globalCompositeOperation = 'destination-out'; q.save(); clipBounds(q, 0); q.fillStyle = q.strokeStyle = '#000'; traceWalk(q, 0); q.restore();
  g.setTransform(1, 0, 0, 1, 0, 0); g.shadowOffsetX = size * 2; for (const [col, bl] of [['rgba(38,62,56,0.62)', 78], ['rgba(26,46,42,0.55)', 20]]) { g.shadowColor = col; g.shadowBlur = bl * size / 2048; g.drawImage(m, -size * 2, 0); } g.shadowColor = 'transparent'; g.shadowOffsetX = 0;
  q.globalCompositeOperation = 'source-in'; q.fillStyle = '#8f9a92'; q.fillRect(0, 0, W, W); g.drawImage(m, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); m.width = 1;       // (the walls themselves are in the light)
  // the roads: worn paler down the middle, darker where nobody walks
  for (const c2 of MAP.corridors) if (c2.kind === 'lane') { strokePoly(g, c2.pts, c2.w - 30, 'rgba(120,104,84,0.16)'); strokePoly(g, c2.pts, c2.w - 150, 'rgba(216,206,188,0.2)'); strokePoly(g, c2.pts, c2.w - 240, 'rgba(226,216,198,0.18)'); } else if (c2.kind === 'river') { strokePoly(g, c2.pts, c2.w - 120, 'rgba(110,130,130,0.3)'); strokePoly(g, c2.pts, c2.w - 230, 'rgba(90,112,116,0.35)'); }
  for (const c2 of MAP.circles) {
    if (c2.kind === 'camp') { blob(c2.x, c2.y, c2.r * 0.9, '#d8c8a8', 0.3); blob(c2.x, c2.y, c2.r * 0.4, '#6a6258', 0.35); }
    else if (c2.kind === 'pit') blob(c2.x, c2.y, c2.r, '#4c6468', 0.85);
    else if (c2.kind === 'base') {
      const tc = teamHex(c2.team), cr = MAP.crystal[c2.team], sp = MAP.spawn[c2.team], ring = (x, y, r, w, col, dash) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.setLineDash([]); };
      ring(c2.x, c2.y, c2.r - 40, 60, 'rgba(110,112,120,0.5)'); ring(c2.x, c2.y, c2.r - 58, 13, rgba(tc, 0.85)); ring(c2.x, c2.y, c2.r - 82, 5, rgba(tc, 0.6)); ring(c2.x, c2.y, 410, 26, 'rgba(104,106,114,0.55)'); ring(c2.x, c2.y, 300, 10, 'rgba(100,102,110,0.5)');
      blob(cr.x, cr.y, 260, shade(tc, 0.35), 0.55); ring(cr.x, cr.y, 168, 12, rgba(tc, 0.95)); ring(cr.x, cr.y, 132, 6, rgba(tc, 0.7), [22, 16]);
      blob(sp.x, sp.y, 300, shade(tc, 0.3), 0.8); ring(sp.x, sp.y, 205, 8, 'rgba(255,255,255,0.75)', [28, 18]); ring(sp.x, sp.y, 236, 14, rgba(tc, 0.9));
    }
  }
  for (const t of MAP.turrets) { blob(t.x, t.y, 150, '#3c4044', 0.75); g.strokeStyle = rgba(teamHex(t.team), 0.85); g.lineWidth = 9; g.beginPath(); g.arc(t.x, t.y, 104, 0, TAU); g.stroke(); }
  for (const b of MAP.bushes) { blob(b.x, b.y + 30, b.r + 95, '#24402a', 0.92); blob(b.x, b.y + 36, b.r + 40, '#1c3324', 0.7); }       // (deep shade at the foot of the tall grass, more of it before than behind)
  return c;
}

/* ---------- terrain mesh ---------- */
/* Which stones of the paving are there. Each asks once, at its own middle (slabs.webp says where that is, and has a number of its own for each), how
   much paving the mask has there; so a stone lies there whole, or not at all. The answer goes into the blue of the mask as the card has it. */
function slabsLay() {
  const S = SURF.slabs, M = WORLD.mask, D = WORLD.gmask; if (!M || !D) return; D.set(M); if (!S) { for (let i = 2; i < D.length; i += 4) D[i] = 0; return; }
  const n = WORLD.msize, N = S.n, K = 0.132, had = new Map(), at = (x, z, c) => { const i = clamp(x / WM * n | 0, 0, n - 1), j = clamp(z / WM * n | 0, 0, n - 1); return M[(j * n + i) * 4 + c] / 255; };
  for (let j = 0; j < n; j++) { const v = (j + 0.5) / n * WM * K, fv = v - Math.floor(v), sj = (fv * N | 0) * N; for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * WM * K, o = (sj + ((u - Math.floor(u)) * N | 0)) * 4, qx = u + (S.d[o] - 127.5) / 255, qz = v + (S.d[o + 1] - 127.5) / 255, k = Math.round(qx * 40) * 8192 + Math.round(qz * 40); let w = had.get(k);
    if (w === undefined) { const x = qx / K, z = qz / K, b = at(x, z, 2), pr = Math.max(at(x, z, 0), b * 1.25), q = pr * (0.50 + 0.30 * b) + (vnoise(x / 7.5, z / 7.5, 71) - 0.5) * 0.62 + (S.d[o + 2] / 255 - 0.5) * 0.34; w = q > 0.375 ? 255 : 0; had.set(k, w); }
    D[(j * n + i) * 4 + 2] = w; } }
  if (WORLD.mtex) { WORLD.mtex.needsUpdate = true; if (WORLD.macro) groundBake(WORLD.mtex, WORLD.gloom, WORLD.macro); }
}
function groundTex() {       // (the mask as the card has it; as it was painted it is what the scattering of small things asks: groundAt)
  WORLD.gmask = new Uint8Array(WORLD.mask.length); slabsLay(); const t = new THREE.DataTexture(WORLD.gmask, WORLD.msize, WORLD.msize, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function groundAt(x, y, ch) { const n = WORLD.msize, i = clamp(x / W * n | 0, 0, n - 1), j = clamp(y / W * n | 0, 0, n - 1); return WORLD.mask[(j * n + i) * 4 + ch] / 255; }
function groundQuality(q) {       // the ground's material is made for each level of quality; the small growth on it is drawn on Medium, all of it on High
  const lv = q; if (!WORLD.group) return;
  if (WORLD.glv !== lv || !WORLD.gmat) { if (WORLD.gmat) WORLD.gmat.dispose(); if (lv > 1) { if (WORLD.macro) WORLD.macro.dispose(); WORLD.macro = null; } else WORLD.macro = groundBake(WORLD.mtex, WORLD.gloom, WORLD.macro); WORLD.gmat = groundMat(lv, WORLD.gtex, lv > 1 ? WORLD.mtex : WORLD.macro.texture, WORLD.gloom); WORLD.glv = lv; for (const m of WORLD.ground) m.material = WORLD.gmat; }
  for (const m of WORLD.deco) m.visible = q >= m.userData.lv && PACE.ec < 2;
}
function buildTerrain(texSize) {
  const N = WORLD.N, cell = W / N, R = N + 1, H = WORLD.hgt = new Float32Array(R * R);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i * cell, y = j * cell; H[j * R + i] = heightOf(sdWalk(x, y), x, y); }
  WORLD.msize = 1024; WORLD.mask = paintMask(WORLD.msize); const art = paintTint(texSize); if (WORLD.gloom) gloomPaint(art);
  const tex = WORLD.gtex = new THREE.CanvasTexture(art); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 1;
  WORLD.mtex = groundTex(); WORLD.ground = [];
  const CH = PB.k < 1 ? 4 : 8, per = N / CH, cm = cell * S3, I = [];
  for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) { const o = j * (per + 1) + i, n1 = per + 1; if ((i + j) & 1) I.push(o, o + n1, o + 1, o + 1, o + n1, o + n1 + 1); else I.push(o, o + n1, o + n1 + 1, o, o + n1 + 1, o + 1); }
  const index = new THREE.BufferAttribute(new Uint16Array(I), 1);
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
    const n1 = per + 1, pos = new Float32Array(n1 * n1 * 3), nor = new Float32Array(n1 * n1 * 3), uv = new Float32Array(n1 * n1 * 2);
    for (let j = 0; j <= per; j++) for (let i = 0; i <= per; i++) {
      const gi = ci * per + i, gj = cj * per + j, o = j * n1 + i, h = H[gj * R + gi];
      pos[o * 3] = gi * cm; pos[o * 3 + 1] = h; pos[o * 3 + 2] = gj * cm;
      const hl = H[gj * R + Math.max(0, gi - 1)], hr = H[gj * R + Math.min(N, gi + 1)], hu = H[Math.max(0, gj - 1) * R + gi], hd = H[Math.min(N, gj + 1) * R + gi];
      let nx = (hl - hr) / (2 * cm), nz = (hu - hd) / (2 * cm), ny = 1; const l = Math.hypot(nx, ny, nz);
      nor[o * 3] = nx / l; nor[o * 3 + 1] = ny / l; nor[o * 3 + 2] = nz / l;
      uv[o * 2] = gi / N; uv[o * 2 + 1] = 1 - gj / N;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(index);
    const m = new THREE.Mesh(g, null); m.receiveShadow = true; m.matrixAutoUpdate = false; WORLD.group.add(m); WORLD.ground.push(m);
  }
  // forest floor continuing past the map edge
  const E = 16;
  for (const [x0, z0, x1, z1] of [[-E, -E, WM + E, 0], [-E, WM, WM + E, WM + E], [-E, 0, 0, WM], [WM, 0, WM + E, WM]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, WORLD.skirtY - 0.01, (z0 + z1) / 2);
    const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, clamp(P.getX(i) / WM, 0, 1), clamp(1 - P.getZ(i) / WM, 0, 1));
    const m = new THREE.Mesh(g, null); m.receiveShadow = true; m.matrixAutoUpdate = false; WORLD.group.add(m); WORLD.ground.push(m);
  }
  WORLD.glv = -1; groundQuality(V.q);
}

/* ---------- river ---------- */
function waterCol(c) {       // the four colours of the water: its deep, its light, the glint on it and its foam
  const v = (r, g, b) => ({ value: new THREE.Vector3(r, g, b) }), h = x => { const q = new THREE.Color(x); return v(q.r, q.g, q.b); };
  return c ? { uW0: h(c[0]), uW1: h(c[1]), uW2: h(c[2]), uW3: h(c[3]) } : { uW0: v(0.105, 0.270, 0.310), uW1: v(0.150, 0.365, 0.385), uW2: v(0.275, 0.500, 0.455), uW3: v(0.62, 0.84, 0.80) };
}
/* The river: deep teal, darker toward the middle, clear at the banks where its bed shows (vE: 0 at its edge, 1 well out in it); long soft
   strokes of a lighter tone drift down it, crossed here and there by a glint. */
function buildWater() {
  const river = MAP.corridors.find(c => c.kind === 'river'), pits = MAP.circles.filter(c => c.kind === 'pit');
  const sd = (x, y) => { let d = polyDist(x, y, river.pts) - river.w / 2 + 12; for (const p of pits) d = Math.min(d, Math.hypot(x - p.x, y - p.y) - p.r + 14); return d + (vnoise(x / 70, y / 70, 61) - 0.5) * 34; };
  const c = 24, n = W / c, r = n + 1, val = new Float32Array(r * r), map = new Int32Array(r * r).fill(-1), pos = [], edge = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) val[j * r + i] = sd(i * c, j * c);
  const vid = (i, j) => { const o = j * r + i; if (map[o] < 0) { map[o] = pos.length / 3; pos.push(i * c * S3, 0.035, j * c * S3); edge.push(-val[o] / 100); } return map[o]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (Math.min(val[j * r + i], val[j * r + i + 1], val[(j + 1) * r + i], val[(j + 1) * r + i + 1]) > 0) continue;
    const a = vid(i, j), b = vid(i + 1, j), d = vid(i, j + 1), e = vid(i + 1, j + 1); idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: Object.assign({ uTime: TIME, tW: { value: SURF.tex.water } }, waterCol(WORLD.gloom ? ['#0c2328', '#1f4a4c', '#5f7f74', '#8fae9e'] : null)),
    vertexShader: 'attribute float aEdge; varying float vE; varying vec3 vW; void main(){ vE = aEdge; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform vec3 uW0, uW1, uW2, uW3; uniform sampler2D tW; varying float vE; varying vec3 vW;
      void main(){
        vec2 p = vW.xz, fl = vec2(0.030, 0.030) * uTime; vec4 a = texture2D(tW, p * 0.085 + fl), c = texture2D(tW, p * 0.033 - fl * 0.3); float d = vE + (c.w - 0.5) * 0.35 + (a.w - 0.5) * 0.10;
        vec3 col = mix(uW2, uW1, smoothstep(0.02, 0.42, d)); col = mix(col, uW0, smoothstep(0.30, 1.05, d)); vec2 q = vec2(p.x + p.y, (p.x - p.y) * 2.6); float st = texture2D(tW, q * 0.034 + vec2(uTime * 0.018, a.x * 0.05)).w; col = mix(col, uW2 * 1.12, smoothstep(0.50, 0.68, st) * 0.42); col *= 0.92 + 0.22 * smoothstep(0.35, 0.65, a.w);
        float net = texture2D(tW, p * 0.075 + (a.xy - 0.5) * 0.12 + fl * 0.7).z; col = mix(col, uW3, smoothstep(0.62, 0.95, net) * smoothstep(0.52, 0.66, c.w) * 0.42); col = mix(col, uW3, 0.30 * smoothstep(0.10, 0.03, abs(vE - 0.09 - 0.05 * sin(uTime * 0.8 + p.x * 0.6 + p.y * 0.4))) * step(0.45, a.w));
        gl_FragColor = vec4(col, mix(0.55, 0.95, smoothstep(0.05, 0.55, d)) * smoothstep(0.0, 0.16, vE));
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.matrixAutoUpdate = false; WORLD.group.add(m); WORLD.water = m;
}

function stillGroup(g) {       // most of what stands in it never moves: only what does is gone through before a picture
  g.updateMatrixWorld = function (force) { if (this.matrixAutoUpdate) this.updateMatrix(); if (force || this.matrixWorldNeedsUpdate) { THREE.Object3D.prototype.updateMatrixWorld.call(this, true); return; } for (const c of this.children) if (c.visible && (c.matrixAutoUpdate || c.children.length || c.matrixWorldNeedsUpdate)) c.updateMatrixWorld(false); }; return g;
}
/* ---------- instanced forest ---------- */
function geoShare(g) { const o = new THREE.BufferGeometry(); o.setIndex(g.index); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex); return o; }       // the same corners under bounds of its own: sent to the card once, not once for every part of the map as it comes into view
function setInto(geos, mat, items) {       // things that stand still and are of many kinds: each part of the map is made into one body, drawn at one go (scatter draws every kind in every part by itself)
  const CH = 9, E0 = -12, span = WM + 24, B = {}, m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
  for (const it of items) { const k = clamp(Math.floor((it.x - E0) / span * CH), 0, CH - 1) + ':' + clamp(Math.floor((it.z - E0) / span * CH), 0, CH - 1); (B[k] || (B[k] = [])).push(it); }
  for (const k in B) {
    let nv = 0, ni = 0; for (const it of B[k]) { const g = geos[it.t]; nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let o = 0, w = 0;
    for (const it of B[k]) {
      const g = geos[it.t], a = g.attributes, c = a.position.count, uA = a.uv.array || a.uv.data.array, uk = a.uv.normalized ? 1 / (uA instanceof Uint16Array ? 65535 : uA instanceof Uint8Array ? 255 : 32767) : 1; e.set(it.rx || 0, it.ry || 0, it.rz || 0); m4.compose(p.set(it.x, it.y, it.z), q.setFromEuler(e), s.set(it.s * (it.sx || 1), it.s * (it.sy || 1), it.s * (it.sx || 1))); n3.getNormalMatrix(m4); col.copy(lin(it.c)).multiplyScalar(it.b || 1);
      for (let i = 0; i < c; i++) { const j = (o + i) * 3; v.fromBufferAttribute(a.position, i).applyMatrix4(m4).toArray(P, j); v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize(); N[j] = v.x * 127; N[j + 1] = v.y * 127; N[j + 2] = v.z * 127; C[j] = Math.min(255, col.r * 127.5); C[j + 1] = Math.min(255, col.g * 127.5); C[j + 2] = Math.min(255, col.b * 127.5); U[(o + i) * 2] = a.uv.getX(i) * uk; U[(o + i) * 2 + 1] = a.uv.getY(i) * uk; }
      for (let i = 0; i < g.index.count; i++) I[w++] = g.index.getX(i) + o; o += c;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();       // (its colour at half, so that one lighter than white can be told: propMat, set)
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; WORLD.group.add(m);
  }
}
function scatter(geos, mat, items, shadow, depth, lv) {       // depth: the material its shade is drawn with, where that is not plain; lv: from which level of quality on it is drawn (groundQuality)
  const CH = 9, E0 = -12, span = WM + 24, B = {};
  for (const it of items) { const k = it.t + ':' + clamp(Math.floor((it.x - E0) / span * CH), 0, CH - 1) + ':' + clamp(Math.floor((it.z - E0) / span * CH), 0, CH - 1); (B[k] || (B[k] = [])).push(it); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  for (const k in B) {
    const arr = B[k], geo = geoShare(geos[arr[0].t]), im = new THREE.InstancedMesh(geo, mat, arr.length);
    let cx = 0, cz = 0; for (const it of arr) { cx += it.x; cz += it.z; } cx /= arr.length; cz /= arr.length; let rad = 0;
    arr.forEach((it, i) => {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e); m4.compose(p.set(it.x, it.y, it.z), q, s.set(it.s * (it.sx || 1), it.s * (it.sy || 1), it.s * (it.sx || 1)));
      im.setMatrixAt(i, m4); col.copy(lin(it.c)).multiplyScalar(it.b || 1); im.setColorAt(i, col);
      rad = Math.max(rad, Math.hypot(it.x - cx, it.z - cz));
    });
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 1.5, cz), rad + 2.4);
    im.castShadow = !!shadow; if (depth) im.customDepthMaterial = depth; if (lv) { im.userData.lv = lv; WORLD.deco.push(im); } im.receiveShadow = true; im.matrixAutoUpdate = false; im.frustumCulled = true; WORLD.group.add(im);
  }
}
/* Trees. A crown is a dome of painted clumps, each on a card turned half to the outside and half to the player's eye (which is always to the
   south and above), darker within and beneath; the trunk and its boughs are round and grow into one another (rootGeo). All about 1 high,
   on their own foot. */
const TO_EYE = [0, 0.80, 0.60];
function strewIn(to, geos, mat, items, shadow, depth) {       // the same kind of thing many times over in some other scene (the glade): one body for each kind
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  for (const t in geos) { const arr = items.filter(i => i.t === t); if (!arr.length) continue; const im = new THREE.InstancedMesh(geos[t], mat, arr.length); arr.forEach((it, i) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e); im.setMatrixAt(i, m4.compose(p.set(it.x, it.y, it.z), q, s.set(it.s * (it.sx || 1), it.s * (it.sy || 1), it.s * (it.sx || 1)))); im.setColorAt(i, col.copy(lin(it.c)).multiplyScalar(it.b || 1)); }); im.castShadow = !!shadow; if (depth) im.customDepthMaterial = depth; im.receiveShadow = true; im.frustumCulled = false; to.add(im); }
}
function treeGeo(kind, seed) {
  const lo = PB.k < 1, M = new Mesher(), R = k => hash2(k, seed, 421), bark = kind === 'pine' ? '#5a4332' : '#6b5038';
  const card = (x, y, z, ox, oy, oz, sz, roll, ao, k) => {       // a card at x, y, z, facing ox, oy, oz (one long); ao: how light it is; k: a colour of its own
    let ux = -oz, uy = 0, uz = ox; const ul = Math.hypot(ux, uz); if (ul < 1e-3) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; } let vx = oy * uz - oz * uy, vy = oz * ux - ox * uz, vz = ox * uy - oy * ux; const c = Math.cos(roll) * sz / 2, s = Math.sin(roll) * sz / 2, o = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = a * c - b * s, q = a * s + b * c, dx = ux * p + vx * q, dy = uy * p + vy * q, dz = uz * p + vz * q, L = Math.hypot(ox * sz + dx, oy * sz + dy + 0.25 * sz, oz * sz + dz), t = ao * (0.86 + 0.14 * (q / sz * 1.4)); o.push(M.v(x + dx, y + dy, z + dz, (ox * sz + dx) / L, (oy * sz + dy + 0.25 * sz) / L, (oz * sz + dz) / L, t * k[0], t * k[1], t * k[2], (a + 1) / 2, (b + 1) / 2)); }
    M.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
  };
  const puff = (x, y, z, sz, ao, q, w) => { const r = Math.hypot(x, z) || 1, a = [x / r * w + TO_EYE[0] * 0.9, 0.25 * w + TO_EYE[1] * 0.9, z / r * w + TO_EYE[2] * 0.9], l = Math.hypot(...a); card(x, y, z, a[0] / l, a[1] / l, a[2] / l, R(q) < 0.5 ? sz : -sz, (R(q + 1) - 0.5) * 0.7, ao, [0.96 + R(q + 2) * 0.08, 1, 0.96 + R(q + 3) * 0.08]); };       // (one in two the other way round)
  if (kind === 'broad') {
    const lean = (R(1) - 0.5) * 0.14, top = [lean, 0.6, (R(2) - 0.5) * 0.12]; M.add(rootGeo([[0, -0.03, 0], [lean * 0.2, 0.2, 0.02], [lean * 0.6, 0.42, 0], top], 0.066, 0.026, lo ? 5 : 7, lo ? 3 : 6, { pw: 0.7 }), bark, 2, 0.55);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + R(3), r = 0.05; if (!lo) M.add(rootGeo([[0, 0.05, 0], [Math.cos(a) * 0.07, 0.02, Math.sin(a) * 0.07], [Math.cos(a) * (0.13 + r * R(i)), -0.04, Math.sin(a) * (0.13 + r * R(i))]], 0.03, 0.006, 4, 2), bark, 1, 0.6); }
    for (const [n, d, y, sz, ao, w, k] of [[7, 0.30, 0.50, 0.36, 0.42, 0.95, 0], [6, 0.24, 0.62, 0.36, 0.66, 0.75, 0.5], [4, 0.13, 0.76, 0.34, 0.88, 0.5, 0.2], [1, 0.0, 0.87, 0.30, 1.0, 0.1, 0]]) for (let i = 0; i < n; i++) { const a = (i + k) / n * TAU + R(5) * 3 + (R(i * 7 + n) - 0.5) * 0.5, q = 40 + i * 5 + n * 31, e = d * (0.85 + R(q + 4) * 0.35); puff(top[0] + Math.cos(a) * e, y + (R(q + 5) - 0.5) * 0.10, top[2] + Math.sin(a) * e, sz * (0.9 + R(q + 6) * 0.3), ao, q, w); }
  } else if (kind === 'pine') {
    M.add(rootGeo([[0, -0.03, 0], [0.01, 0.4, 0], [0, 1.0, 0.01]], 0.05, 0.007, lo ? 4 : 7, lo ? 2 : 6), bark, 2, 0.5); const T = lo ? 7 : 8;
    for (let t = 0; t < T; t++) { const f = t / (T - 1), y = 0.2 + f * 0.7, L = 0.42 * (1 - f * 0.8), n = (lo ? 7 : 8) - (t >> 1); for (let i = 0; i < n; i++) {
      const a = (i + (t & 1) * 0.5) / n * TAU + R(t) * 0.8, c = Math.cos(a), s = Math.sin(a), l = L * (0.86 + R(t * 9 + i) * 0.28), w = l * (0.5 + 0.1 * f), dr = 0.36 - f * 0.12, o = [], ao = 0.62 + 0.38 * f;
      for (const [u, v] of [[0, 0], [0, 1], [0.55, 0], [0.55, 1], [1, 0], [1, 1]]) { const d = l * u, sd = (v - 0.5) * w * 1.7, yy = y + 0.05 * (1 - u) - dr * l * u * u * 1.2 - Math.abs(v - 0.5) * 0.05, k = ao * (0.52 + 0.62 * u); o.push(M.v(c * d - s * sd, yy, s * d + c * sd, c * 0.62 - s * sd * 1.6, 0.74, s * 0.62 + c * sd * 1.6, k * 0.92, k, k * 0.94, u, v)); }
      M.i.push(o[0], o[1], o[2], o[1], o[3], o[2], o[2], o[3], o[4], o[3], o[5], o[4]); } }
    for (let i = 0; i < 3; i++) { const a = i * 1.05, c = Math.cos(a) * 0.085, s = Math.sin(a) * 0.085, o = [M.v(-c, 0.86, -s, 0, 0.9, 0.4, 0.8, 0.86, 0.8, 0.35, 0), M.v(c, 0.86, s, 0, 0.9, 0.4, 0.8, 0.86, 0.8, 0.35, 1), M.v(0, 1.07, 0, 0, 0.9, 0.4, 1, 1.05, 1, 1, 0.5)]; M.i.push(o[0], o[1], o[2]); }
  } else {       // a shrub: a low round crown with no trunk to be seen
    for (const [n, d, y, sz, ao, w] of [[6, 0.27, 0.10, 0.36, 0.52, 0.9], [4, 0.16, 0.22, 0.36, 0.80, 0.6], [1, 0, 0.32, 0.32, 1.0, 0.1]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + R(n) * 3, q = 40 + i * 5 + n * 31; puff(Math.cos(a) * d, y + (R(q + 5) - 0.5) * 0.06, Math.sin(a) * d, sz * (0.9 + R(q + 6) * 0.3), ao, q, w); }
  }
  return M.geo();
}
function fernGeo(seed) {       // fronds out of one root, arching over
  const M = new Mesher(), n = 9; for (let i = 0; i < n; i++) {
    const a = i / n * TAU + hash2(i, seed, 431) * 0.5, c = Math.cos(a), s = Math.sin(a), l = 0.46 + hash2(i, seed, 432) * 0.16, w = 0.13, h = 0.26 + hash2(i, seed, 433) * 0.12; let o = null;
    for (let j = 0; j <= 4; j++) { const t = j / 4, d = l * t, y = h * Math.sin(t * 2.3) * 1.1 - 0.05 * t, k = 0.42 + 0.62 * t, q = [M.v(c * d - s * w, y, s * d + c * w, c * 0.4 - s * 0.35, 0.82, s * 0.4 + c * 0.35, k, k, k * 0.86, t, 0), M.v(c * d + s * w, y, s * d - c * w, c * 0.4 + s * 0.35, 0.82, s * 0.4 - c * 0.35, k, k, k * 0.86, t, 1)]; if (o) M.i.push(o[0], o[1], q[0], o[1], q[1], q[0]); o = q; }
  } return M.geo();
}
function deadTrees() {       // two bare trees, all limbs, for the woods of Wave Defense: as tall as the green ones (about 1), so they stand where those did
  const make = seed => {
    const M = new Mesher(), R = k => hash2(k, seed, 423), limb = (x, y, z, az, th, L, r, d) => {
      const kx = Math.sin(th) * Math.cos(az), ky = Math.cos(th), kz = Math.sin(th) * Math.sin(az), b = (R(d * 7 + az * 3) - 0.5) * L * 0.34, e = [x + kx * L, y + ky * L, z + kz * L]; M.add(rootGeo([[x, y, z], [x + kx * L * 0.5 + b, y + ky * L * 0.5 + L * 0.05, z + kz * L * 0.5 - b], e], r, r * 0.34, d > 1 ? 3 : d ? 4 : 7, d > 1 ? 2 : d ? 3 : 6), d ? '#8b8078' : '#756a62', 2, d ? 0.8 : 0.5);
      if (d < 3) for (let i = 0; i < (d ? 2 : 5); i++) { const t = d ? 0.6 + i * 0.36 : 0.44 + i * 0.13, f = Math.min(1, t); limb(x + (e[0] - x) * f, y + (e[1] - y) * f, z + (e[2] - z) * f, az + (d ? (i ? -1 : 1) * (0.6 + R(d + i) * 0.5) : i * 1.257 + R(i) * 0.6), d ? th + (R(d * 3 + i) - 0.45) * 0.7 : 0.95 - i * 0.14, L * (d ? 0.62 : 0.5) * (0.85 + R(i + d) * 0.3), r * (d ? 0.5 : 0.52) * (1 - 0.1 * i), d + 1); }
    };
    limb(0, -0.03, 0, seed, 0.08, 0.66, 0.066, 0); return M.geo();
  };
  return { dA: make(1), dB: make(4) };
}
/* where a brazier stands along the lanes: [x, y, which side, how far along, the lane's path, half its width, the way it runs] */
function brazierSpots() {
  const L = []; for (const lane of LANE_NAMES) { const co = MAP.corridors.find(c => c.pts === MAP.lanes[lane]); if (!co) continue; const path = LANE_PATH[BLUE][lane], hw = co.w / 2; let side = 1;
    for (let s = 520; s < path.len - 520; s += 610) { const p = pointAlong(path, s), q = pointAlong(path, s + 20), nx = -(q.y - p.y) / 20, ny = (q.x - p.x) / 20; side = -side; const x = p.x + nx * side * (hw + 54), y = p.y + ny * side * (hw + 54); if (sdWalk(x, y) < 38 || MAP.turrets.some(t => hyp(t.x - x, t.y - y) < 340)) continue; L.push({ x, y, side, s, path, hw, nx, ny, p, q }); } }
  return L;
}
function buildForest() {
  WORLD.braz = brazierSpots();
  const gl = WORLD.gloom, dead = gl ? deadTrees() : null, trees = [], pines = [], ferns = [], rocks = [], E0 = -11, E1 = WM + 11, step = 1.3;
  const blueG = gl ? ['#8a9a92', '#7a8c86', '#98a090'] : ['#ffffff', '#e6f6e4', '#dcf0f4', '#f4ffdc'], redG = gl ? ['#a8988a', '#988a92', '#a89a80'] : ['#ffffff', '#fff2cc', '#ffe9b8', '#eef8d8'], pineB = gl ? ['#8a9498', '#9aa4a0'] : ['#ffffff', '#eaf6ff', '#e6fff4'], pineR = gl ? ['#a09690', '#9a9a94'] : ['#ffffff', '#f2fae6', '#e8f4ff'], blooms = [];
  for (let gz = 0; E0 + gz * step < E1; gz++) for (let gx = 0; E0 + gx * step < E1; gx++) {
    const x = E0 + (gx + 0.15 + 0.7 * hash2(gx, gz, 21)) * step, z = E0 + (gz + 0.15 + 0.7 * hash2(gx, gz, 22)) * step, sx = x / S3, sy = z / S3;
    const inside = sx > 0 && sy > 0 && sx < W && sy < W, sd = inside ? sdWalk(sx, sy) : 500;
    if (sd < 58) continue;
    if (!inside && hash2(gx, gz, 27) < 0.4) continue; if (inside && WORLD.braz.some(b => Math.abs(b.x - sx) < 190 && Math.abs(b.y - sy) < 190 && hyp(b.x - sx, b.y - sy) < (sy > b.y ? 190 : 135))) continue;       // (none before a fire)
    let dN = 6; for (let d = 0.3; d < 6; d += 0.3) { const yy = sy - d / S3; if (yy > 0 && yy < W && sx > 0 && sx < W && sdWalk(sx, yy) < 0) { dN = d; break; } }
    const out = Math.max(-x, x - WM, z - WM, 0), y = hAt(x, z), cap = Math.min(dN * 1.3 - 0.2 - y, inside || z < 0 ? 9 : 0.5 + out * 0.85), v = hash2(gx, gz, 23), v2 = hash2(gx, gz, 24), v3 = hash2(gx, gz, 25);
    const red = hash2(gx, gz, 26) < smooth(((x - z) / WM + 0.28) / 0.56), fam = red ? redG : blueG, c = fam[Math.floor(v3 * fam.length) % fam.length], b = 0.95 + v2 * 0.3;
    if (hash2(gx, gz, 28) < 0.5) ferns.push({ t: 'fA', x: x + (v - 0.5) * 1.1, y: hAt(x + (v - 0.5) * 1.1, z + (v3 - 0.5) * 1.1) - 0.02, z: z + (v3 - 0.5) * 1.1, ry: v2 * TAU, s: 0.8 + v * 0.6, c: gl ? '#8a9486' : '#ffffff', b: 0.8 + v3 * 0.3 });
    if (v < 0.06) { rocks.push({ t: 'r3', x, y: y - 0.04, z, ry: (v3 - 0.5) * 1.2, s: 0.5 + v3 * 0.5, c: '#d3ebf6', b: gl ? 0.5 : 0.68 }); continue; }
    const pink = !gl && hash2(gx, gz, 29) < (red ? 0.20 : 0.07) + 0.25 * smooth(1 - Math.abs(x - (WM - z)) / 14), ry = (v2 - 0.5) * 1.1, to = pink ? blooms : trees;
    if (cap < 0.5) { if (v > 0.4) to.push({ t: 'tC', x, y: y - 0.03, z, ry, s: 0.9 + v3 * 0.5, c: pink ? '#ffffff' : c, b }); continue; }
    const want = inside ? 1.25 + v2 * 1.25 : 3.0 + v2 * 2.4, h = Math.min(cap, want);
    if (h < 1.05) { to.push({ t: 'tC', x, y: y - 0.03, z, ry, s: 1.1 + h * 0.7, c: pink ? '#ffffff' : c, b }); continue; }
    if (gl && v < 0.62 && v2 < 0.72) { trees.push({ t: v3 > 0.5 ? 'dA' : 'dB', x, y: y - 0.04, z, ry: v2 * 7 * TAU, rx: (v3 - 0.5) * 0.22, s: h * 1.06, c: '#ffffff', b }); continue; }       // most of what stood here is dead
    if (v > 0.56 && !pink) pines.push({ t: 'pA', x, y: y - 0.04, z, ry: v2 * TAU, s: h * 1.12, sx: (0.95 + v3 * 0.3) * (inside ? 1 : 1.25), c: (red ? pineR : pineB)[v3 * (red ? pineR : pineB).length | 0], b });
    else to.push({ t: v < 0.38 ? 'tA' : 'tB', x, y: y - 0.04, z, ry, s: h, sx: (1.05 + v3 * 0.35) * (inside ? 1 : 1.35), c: pink ? '#ffffff' : c, b });
  }
  scatter(Object.assign({ tA: treeGeo('broad', 1), tB: treeGeo('broad', 2), tC: treeGeo('shrub', 3) }, dead), leafMat('leaf', 0.03), trees, true, leafDepth('leaf'));
  if (blooms.length) scatter({ tA: treeGeo('broad', 1), tB: treeGeo('broad', 2), tC: treeGeo('shrub', 3) }, leafMat('blossom', 0.03), blooms, true, leafDepth('blossom'));
  scatter({ pA: treeGeo('pine', 5) }, leafMat('pine', 0.02), pines, true, leafDepth('pine'));
  /* The walls. Along their foot and lip lie great boulders in groups, and here and there a ruin (figures/props/rocks.py), so that a wall is stones
     and not a slope; each stands with its face to the player, as it was painted, and reaches no further out than the wall does. */
  const D = 92, n = Math.ceil(W / D), taken = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) {
    const sx = (i + hash2(i, j, 441 + q * 9)) * D, sy = (j + hash2(i, j, 442 + q * 9)) * D, sd = sdWalk(sx, sy), v = hash2(i, j, 443 + q * 9), v2 = hash2(i, j, 444 + q * 9), v3 = hash2(i, j, 445 + q * 9); if (sd < 34 || sd > 92 || sx < 60 || sy < 60 || sx > W - 60 || sy > W - 60) continue;
    if (WORLD.braz.some(b => hyp(b.x - sx, b.y - sy) < 120)) continue; const t = v < 0.05 ? 'u0' : v < 0.10 ? 'u1' : v2 < 0.32 ? 'r0' : v2 < 0.58 ? 'r1' : v2 < 0.82 ? 'r2' : 'r3', wd = { r0: 1.25, r1: 1.0, r2: 1.2, r3: 0.62, u0: 0.95, u1: 1.15 }[t], room = (sd + 8) * S3; let k = Math.min((room - 0.06) / (wd * 0.72), 0.72 + v3 * 0.42); if (k < 0.34) continue; const r = wd * k * 0.80 / S3; if (taken.some(o => hyp(o[0] - sx, o[1] - sy) < (o[2] + r) * 0.60)) continue; taken.push([sx, sy, r]);
    const x = sx * S3, z = sy * S3, y = Math.min(hAt(x, z), hAt(x, z + 0.4 * k), hAt(x - 0.5 * k, z), hAt(x + 0.5 * k, z)); rocks.push({ t, x, y: y - 0.05, z, ry: (v3 - 0.5) * 0.9, s: k, sx: (i + j) & 1 ? 1 : 0.94, sy: 0.9 + v2 * 0.35, c: gl ? '#c4c8d4' : '#d3ebf6', b: gl ? 0.55 : 0.74 + v * 0.16 });
  }
  { const G0 = WORLD.group; artProps('rocks').then(P => { if (!P || WORLD.group !== G0) return; const G = {}; for (const t of ['r0', 'r1', 'r2', 'r3', 'u0', 'u1']) G[t] = P.geo[t]; setInto(G, propMat('rocks', P.tex, { set: 1 }), rocks); }); }
}

/* ---------- hideable tall grass ---------- */
function buildBushes() {       // rows of painted tufts, one behind another, all with their faces to the player; thick in the middle, lower at the rim
  GX.mat.grass = leafMat('blades', 0.10); const lo = PB.k < 1, gl = WORLD.gloom; if (gl) GX.mat.grass.color.setRGB(0.34, 0.40, 0.44); else GX.mat.grass.color.setRGB(1, 1, 1);       // the grass never changes: whoever stands in it does (heroBush)
  MAP.bushes.forEach((b, bi) => {
    const M = new Mesher(), R = b.r * S3 * 1.02, row = lo ? 0.52 : 0.42, st = lo ? 0.74 : 0.60, r = (i, k) => hash2(bi * 7 + i, k, 471), c0 = gl ? [0.62, 0.70, 0.66] : [1, 1, 1]; let i = 0;
    for (let z = -R + 0.10; z <= R; z += row) { const half = Math.sqrt(Math.max(0, R * R - z * z)); for (let x = -half + r(i, 1) * st; x <= half; x += st) {
      i++; const X = x + (r(i, 2) - 0.5) * 0.26, Z = z + (r(i, 3) - 0.5) * row * 0.7, d = Math.hypot(X, Z) / R; if (d > 1.04) continue; const h = (1.34 + r(i, 4) * 0.42) * (1 - (Z > 0 ? 0.40 : 0.24) * d * d * d), w = h * (0.86 + r(i, 5) * 0.22), a = (r(i, 6) - 0.5) * 0.6, c = Math.cos(a), s = Math.sin(a), ln = (r(i, 7) - 0.5) * 0.34, back = 0.40 + r(i, 8) * 0.18, fl = r(i, 9) < 0.5 ? 1 : 0, two = r(i, 11) < 0.5 ? 0 : 0.5, o = [], v = 0.80 + r(i, 10) * 0.30;       // (leaning back from the player, so that the whole of a blade is seen)
      for (const [u, t] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { const k = v * (0.52 + 0.54 * t), px = X + c * u * w + ln * t * h, pz = Z - s * u * w - back * t * h; o.push(M.v(px, t * h * 0.86 - 0.05 - 0.07 * r(i, 12), pz, 0.1 * u, 0.85, 0.5, k * c0[0], k * c0[1], k * c0[2], (fl ? 0.5 - u : 0.5 + u) * 0.498 + 0.001 + two, 1 - t)); }
      M.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    } }
    const g = M.geo(), m = new THREE.Mesh(g, GX.mat.grass); m.position.set(b.x * S3, 0, b.y * S3); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); WORLD.group.add(m); WORLD.bushes[bi] = m;
  });
}
/* Small growth: short tufts over the open grass, flowers here and there, leaves of weeds and little stones. It is low, well under a
   hero's knee, so that nobody takes it for the tall grass that hides. Not on Low; half of it on Medium (groundQuality). */
function tuft(seed, n, hh, w) { const M = new Mesher(); for (let i = 0; i < n; i++) { const a = hash2(i, seed, 451) * TAU, d = Math.sqrt(hash2(i, seed, 452)) * 0.15; M.blade(Math.cos(a) * d, Math.sin(a) * d, -0.01, hh * (0.6 + hash2(i, seed, 453) * 0.7), w, a + (hash2(i, seed, 454) - 0.5) * 2, 0.03 + hash2(i, seed, 455) * 0.09, '#7f8f6a', '#ffffff', 2); } return M; }
function flower(seed, pet, mid) { const M = tuft(seed, 6, 0.09, 0.008); for (let q = 0; q < 4; q++) { const a = q * 1.7 + seed, d = 0.05 + 0.03 * q, h = 0.1 + hash2(q, seed, 456) * 0.06, x = Math.cos(a) * d, z = Math.sin(a) * d; M.blade(x, z, 0, h, 0.004, a, 0.01, '#8fae6a', '#b8d08a', 1); for (let i = 0; i < 5; i++) M.blade(x, z, h - 0.008, 0.016, 0.013, i / 5 * TAU, 0.03, pet, pet, 1); const c = lin(mid), o = [0, 1, 2, 3].map(i => M.v(x + Math.cos(i * (Math.PI / 2)) * 0.008, h + 0.014, z + Math.sin(i * (Math.PI / 2)) * 0.008, 0, 1, 0, c.r, c.g, c.b)); M.i.push(o[0], o[1], o[2], o[0], o[2], o[3]); } return M; };
function buildTufts() {
  const gl = WORLD.gloom;
  const geos = { a: (PB.k < 1 ? tuft(1, 7, 0.15, 0.017) : tuft(1, 13, 0.14, 0.012)).geo(), w: flower(4, '#ffffff', '#ffd24a').geo() }, L = [[], []], st = [], cols = gl ? ['#4e5c4a', '#475648', '#5a5a48'] : ['#6d8f52', '#5d8049', '#7a9a5a', '#547a4c'];
  const D = 30, n = Math.floor(W / D);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = hash2(i, j, 461), sx = (i + hash2(i, j, 462)) * D, sy = (j + hash2(i, j, 463)) * D; const pv = groundAt(sx, sy, 0), dt = groundAt(sx, sy, 1), sl = groundAt(sx, sy, 2), rv = groundAt(sx, sy, 3); if (sl > 0.3 || pv > 0.55 || rv > 0.3) continue;
    const clump = vnoise(sx / 150, sy / 150, 464), sdw = sdWalk(sx, sy), dens = (0.02 + 0.55 * clump * clump) * (1 - dt * 0.86) * (1 - pv) * (0.35 + 0.9 * smooth((sdw + 130) / 110)); const x = sx * S3, z = sy * S3;
    if (v > dens) { if (v > 0.985 && pv < 0.4) st.push({ t: 's', x, y: hAt(x, z), z, ry: v * 900, s: 0.03 + hash2(i, j, 465) * 0.05, sy: 0.8, c: gl ? '#a0a2a8' : '#ffffff', b: 1 }); continue; }
    const sd = sdw; if (sd > 0 && sd < 40) continue; const v2 = hash2(i, j, 466), v3 = hash2(i, j, 467), fl = !gl && v2 > 0.965 && dt < 0.4;
    L[fl ? 0 : (i + j) & 1].push({ t: fl ? 'w' : 'a', x, y: hAt(x, z), z, ry: v3 * TAU, s: fl ? 1.25 : 0.8 + v3 * 0.6 + (sd > 0 ? 0.4 : 0), c: fl ? ['#ffffff', '#ffe27a', '#d8a8ff', '#ffb0b8'][v3 * 4 | 0] : cols[v3 * cols.length | 0], b: fl ? 1 : 0.85 + v2 * 0.4 });
  }
  scatter(geos, bladeMat(0.09), L[0], false, null, 1); scatter(geos, bladeMat(0.09), L[1], false, null, 2); scatter({ s: stoneGeo(7, 8, 6) }, plainStone('#a9aca2'), st, false, null, PB.k < 1 ? 2 : 1);
}

/* Carved stones in the ground: a round one under each of the great camps and pits and where a side's heroes stand up again, broken slabs along the lanes.
   Their light is the colour of what is won there. */
function buildRunes() {
  const quad = u => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-HP2), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u + U.getX(i) * 0.5, 1 - U.getY(i)); return g; }, L = [], gl = WORLD.gloom, put = (t, x, y, s, c, ry) => { const X = x * S3, Z = y * S3; L.push({ t, x: X, y: hAt(X, Z) + 0.012, z: Z, s, ry: ry == null ? hash2(x | 0, y | 0, 611) * TAU : ry, c, b: gl ? 0.6 : 1 }); }, TL = '#3fe0d8';
  for (const c of MAP.camps) if (c.type === 'azure') put('a', c.x, c.y, 4.0, '#46a8ff'); else if (c.type === 'crimson') put('a', c.x, c.y, 4.0, '#ff6b3a'); else if (c.type === 'warden') put('a', c.x, c.y, 3.1, '#ffc84a'); else if (c.type === 'small') put('b', c.x, c.y + 20, 2.1, TL);
  if (MAP.camps.length > 6) { put('a', MAP.turtle.x, MAP.turtle.y, 6.4, TL); put('a', MAP.lord.x, MAP.lord.y, 6.4, '#a86bff'); }
  for (const lane of LANE_NAMES) { const co = MAP.corridors.find(c => c.pts === MAP.lanes[lane]); if (!co) continue; const P = LANE_PATH[BLUE][lane]; let k = 0; for (let s = 620; s < P.len - 620; s += 560, k++) { const p = pointAlong(P, s), q = pointAlong(P, s + 20), nx = -(q.y - p.y) / 20, ny = (q.x - p.x) / 20, side = k & 1 ? 1 : -1, d = co.w * (0.20 + 0.10 * hash2(s, k, 612)), x = p.x + nx * side * d, y = p.y + ny * side * d; if (groundAt(x, y, 3) > 0.12 || sdWalk(x, y) > -70 || MAP.turrets.some(t => hyp(t.x - x, t.y - y) < 190) || MAP.bushes.some(b => hyp(b.x - x, b.y - y) < b.r + 70)) continue; put('b', x, y, 1.7 + hash2(s, k, 613) * 0.7, TL); } }
  scatter({ a: quad(0), b: quad(0.5) }, runeMat(), L, false); for (const o of WORLD.group.children) if (o.material === GX.mat.rune) o.renderOrder = -2;
}
/* ---------- base decor: fountains and obelisks ---------- */
function buildDecor() {
  const gd = '#c9962e', ob = new PB().box(0.62, 0.16, 0.62, '#73777c', { y: 0.08, m: 'cut' }).box(0.5, 0.14, 0.5, '#a8a69c', { y: 0.22, m: 'cut' }).loft([[0.28, 0.2, 0.2, 0, 9], [0.5, 0.185, 0.185, 0, 9], [1.6, 0.125, 0.125, 0, 9], [1.72, 0.12, 0.12, 0, 9]], '#a8a69c', { c2: '#cac6b8', sh: 0.75, m: 'cut' }, 24, 1)
    .box(0.4, 0.05, 0.4, gd, { y: 0.52 }).box(0.29, 0.04, 0.29, gd, { y: 1.56 }).box(0.34, 0.09, 0.34, '#cac6b8', { y: 1.76, m: 'cut' }).cone(0.07, 0.16, gd, { x: 0.12, y: 1.88, z: 0.12 }, 10).cone(0.07, 0.16, gd, { x: -0.12, y: 1.88, z: 0.12 }, 10).cone(0.07, 0.16, gd, { x: 0.12, y: 1.88, z: -0.12 }, 10).cone(0.07, 0.16, gd, { x: -0.12, y: 1.88, z: -0.12 }, 10).geo();
  const SG = WORLD.sideG = new THREE.Group(); WORLD.group.add(SG);       // everything here wears a team's colour (see worldSide)
  for (const T of [BLUE, RED]) {
    const hex = teamHex(T), base = MAP.circles.find(c => c.kind === 'base' && c.team === T), sp = MAP.spawn[T];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, x = base.x + Math.cos(a) * 668, y = base.y + Math.sin(a) * 668;
      if (x < 0 || y < 0 || x > W || y > W || sdWalk(x, y) < 50) continue;
      const m = new THREE.Mesh(ob, GX.mat.vc); m.position.set(x * S3, hAt(x * S3, y * S3) - 0.05, y * S3); m.rotation.y = a; m.castShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); SG.add(m);
      const cr = new THREE.Mesh(gemGeo(0.2, i % 5 + 1), crystalMat(shade(hex, 0.2))); cr.position.set(m.position.x, m.position.y + 2.25, m.position.z); cr.scale.y = 1.7; cr.matrixAutoUpdate = false; cr.updateMatrix(); SG.add(cr);
      const h = halo(hex, 1.5, 0.55); h.position.copy(cr.position); SG.add(h);
    }
    // fountain: glowing ring and a soft column of light
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.2, 48), fxMat(hex, 0.3)); ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x * S3, 0.05, sp.y * S3); SG.add(ring);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.4, 28, 1, true), fxMat(hex, 0.12, { map: GX.tex.pillar })); col.position.set(sp.x * S3, 1.7, sp.y * S3); SG.add(col);
  }
}
/* the holiday season (Version 62): a dressed fir, its lights and its star unlit so they glow, snow on its boughs, presents at its foot */
const FESTIVE = true;
const XMAS_COL = ['#ff5a5a', '#ffd35a', '#6fc3ff', '#ffffff', '#ff8ad0'];
function xmasCane(pb, X, Z, ry, k) {       // a stick of candy, white with a red stripe wound round it
  const Y = hAt(X, Z) - 0.03, r = 0.052 * k, c = Math.cos(ry), s = Math.sin(ry), red = lin('#cf2730'), wh = lin('#f6f2ea'), at = (d, y) => [X + c * d, Y + y, Z - s * d];
  pb.root([at(0, 0), at(0, 0.5 * k), at(0, 0.95 * k), at(0.05 * k, 1.12 * k), at(0.16 * k, 1.18 * k), at(0.27 * k, 1.1 * k), at(0.3 * k, 0.96 * k)], r, r * 0.96, '#ffffff', { sh: 1, m: 'shell', cf: (x, y, z) => { const a = Math.atan2(z - Z, x - X) / TAU; return ((((y - Y) / k * 3.6 + a) % 1) + 1) % 1 < 0.45 ? red : wh; } }, 14, 40);
}
function starGeo(r) {
  const P = [], q = i => { const a = i / 10 * TAU, R = i & 1 ? r * 0.44 : r; return [Math.sin(a) * R, Math.cos(a) * R, 0]; }; for (let i = 0; i < 10; i++) { const a = q(i), b = q(i + 1); P.push(0, 0, r * 0.3, ...b, ...a, 0, 0, -r * 0.3, ...a, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/* A fir dressed for the season: a tree of the forest's own kind with frost on it (planted by buildProps, all of them at once: WORLD.firs),
   lights and glass balls at the ends of its boughs, a gold ribbon wound down it, a star, and presents at its foot. */
function xmasTree(pb, glow, X, Z, k, seed) {
  const Y = hAt(X, Z) - 0.04, H = 2.15 * k, sd = seed | 0; WORLD.firs.push({ t: sd & 1 ? 'a' : 'b', x: X, y: Y, z: Z, s: H, ry: seed, c: '#f2fbff', b: 1.12 });
  const rAt = f => 0.4 * (1 - f * 0.8) * H, yAt = f => Y + (0.2 + f * 0.7 - (0.36 - f * 0.12) * 0.42 * (1 - f * 0.8) * 1.0) * H;
  for (let t = 0; t < 6; t++) { const f = t / 6.6, n = 8 - t, r = rAt(f) * 0.93; for (let i = 0; i < n; i++) { const a = (i + (t & 1) * 0.5) / n * TAU + seed, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, y = yAt(f), c = XMAS_COL[(i + t + sd) % XMAS_COL.length]; if (i & 1) glow.sph(0.034 * k, c, { x, y, z, sh: 0.9 }); else pb.sph(0.056 * k, ['#c8252f', '#d9a02c', '#2f6fc0'][(i + t + sd) % 3], { x, y: y - 0.03 * k, z, m: 'shell', sh: 0.9 }); } }
  { const q = []; for (let i = 0; i <= 34; i++) { const f = i / 34 * 0.92, a = f * 26 + seed, r = rAt(f) * 0.86 + 0.02; q.push([X + Math.cos(a) * r, yAt(f) + 0.05 * H, Z + Math.sin(a) * r]); } pb.root(q, 0.017 * k, 0.012 * k, '#e0ab3a', { m: 'gold', sh: 1 }, 5, 110); }
  glow.add(starGeo(0.2 * k), '#ffe58a', { x: X, y: Y + 1.09 * H, z: Z, rx: -0.5, sh: 0.8, c2: '#fff6cc' });
  const h = halo('#ffd86a', 1.3 * k, 0.55); h.position.set(X, Y + 1.09 * H, Z); WORLD.group.add(h);
  for (let i = 0; i < 4; i++) {
    const a = seed * 1.7 + i * 1.7, d = (0.6 + (i & 1) * 0.16) * k, w = (0.2 + (i % 3) * 0.045) * k, hh = w * (0.62 + (i & 1) * 0.3), gx = X + Math.cos(a) * d, gz = Z + Math.sin(a) * d, gy = hAt(gx, gz), c = ['#b3222c', '#2a62a8', '#2c7a48', '#e9e4d8'][(i + sd) % 4], rb = c === '#e9e4d8' ? '#b3222c' : '#e0ab3a', o = (dx, dy, dz) => ({ x: gx + Math.cos(a) * dx + Math.sin(a) * dz, y: gy + dy, z: gz - Math.sin(a) * dx + Math.cos(a) * dz, ry: a });
    pb.box(w, hh, w, c, Object.assign(o(0, hh / 2, 0), { m: 'paper' })).box(w * 1.05, hh * 0.24, w * 1.05, c, Object.assign(o(0, hh * 0.92, 0), { m: 'paper', c2: shade(c, 0.12) })).box(w * 1.07, hh * 1.07, w * 0.17, rb, Object.assign(o(0, hh / 2, 0), { m: 'silk' })).box(w * 0.17, hh * 1.07, w * 1.07, rb, Object.assign(o(0, hh / 2, 0), { m: 'silk' }));
    for (const e of [-1, 1]) pb.tor(w * 0.15, w * 0.045, rb, Object.assign(o(e * w * 0.15, hh * 1.16, 0), { rz: e * 0.5, sy: 0.7, m: 'silk' }), 6, 12);
  }
}
function lantern(pb, glow, X, Y, Z, on) {       // a lamp of wrought iron on a foot of stone (on: with a flame in it)
  const ir = '#343a41', gd = '#b98a35';
  pb.box(0.26, 0.14, 0.26, '#73777c', { x: X, y: Y + 0.05, z: Z, m: 'cut' }).box(0.19, 0.1, 0.19, '#a8a69c', { x: X, y: Y + 0.16, z: Z, m: 'cut' }).cyl(0.032, 0.05, 0.95, ir, { x: X, y: Y + 0.66, z: Z, m: 'iron' }, 10).tor(0.05, 0.015, gd, { x: X, y: Y + 0.3, z: Z, rx: HP2 }, 5, 12).tor(0.044, 0.014, gd, { x: X, y: Y + 0.98, z: Z, rx: HP2 }, 5, 12)
    .cyl(0.14, 0.07, 0.07, ir, { x: X, y: Y + 1.15, z: Z, m: 'iron' }, 14).cone(0.19, 0.15, ir, { x: X, y: Y + 1.52, z: Z, m: 'iron' }, 14).cyl(0.17, 0.19, 0.03, ir, { x: X, y: Y + 1.44, z: Z, m: 'iron' }, 14).sph(0.03, gd, { x: X, y: Y + 1.62, z: Z });
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.785; pb.cyl(0.011, 0.011, 0.27, ir, { x: X + Math.cos(a) * 0.125, y: Y + 1.31, z: Z + Math.sin(a) * 0.125, m: 'iron' }, 6); }
  if (on) glow.sph(0.088, '#ffd98a', { x: X, y: Y + 1.3, z: Z, sy: 1.3, c2: '#fff0c4', sh: 0.85 });
}
/* A brazier: a block of old stone on two steps, bound with a worn band and a sign cut in each side, a bowl of iron on it with a fire in it.
   ry: which way it stands; k: how big. Its flame goes to F (fireMesh), its light on the ground to P. */
function brazier(pb, X, Y, Z, ry, k, F, P) {
  const st = '#6f736c', st2 = '#858880', dk = '#4c514f', ir = '#2b2c2f', c = Math.cos(ry), s = Math.sin(ry), B = (w, h, d, col, x, y, z, o) => pb.box(w * k, h * k, d * k, col, Object.assign({ x: X + (x * c + z * s) * k, y: Y + y * k, z: Z + (z * c - x * s) * k, ry, m: 'cut' }, o));
  B(1.06, 0.2, 1.06, dk, 0, 0.05, 0); B(0.86, 0.16, 0.86, st, 0.01, 0.21, -0.01); B(0.62, 0.46, 0.62, st, 0, 0.5, 0, { c2: st2 }); B(0.7, 0.07, 0.7, dk, 0, 0.36, 0); B(0.74, 0.1, 0.74, st2, 0, 0.77, 0); B(0.6, 0.08, 0.6, st, 0, 0.86, 0);
  for (let i = 0; i < 4; i++) { const a = i * HP2, x = Math.sin(a) * 0.318, z = Math.cos(a) * 0.318; pb.oct(0.085 * k, '#8f7a45', { x: X + (x * c + z * s) * k, y: Y + 0.56 * k, z: Z + (z * c - x * s) * k, ry: ry + a, sz: 0.22, sy: 1.35, m: 'gold' }); const cx = 0.33 * (i & 1 ? 1 : -1), cz = 0.33 * (i & 2 ? 1 : -1); B(0.13, 0.17, 0.13, st2, cx, 0.92, cz); }
  pb.loft([[0, 0.1 * k, 0.1 * k], [0.05 * k, 0.2 * k, 0.2 * k], [0.13 * k, 0.27 * k, 0.27 * k], [0.16 * k, 0.285 * k, 0.285 * k], [0.15 * k, 0.24 * k, 0.24 * k], [0.09 * k, 0.12 * k, 0.12 * k]], ir, { x: X, y: Y + 0.9 * k, z: Z, m: 'iron' }, 18, 1);
  const r = q => hash2(X * 9.1 + q, Z * 7.7, 97), R = PB.k < 1 ? 5 : 8; for (let i = 0; i < R; i++) { const a = r(i) * TAU, d = r(i + 9) * 0.14 * k; pb.sph(0.055 * k, i % 3 ? '#1d1613' : '#7a2c10', { x: X + Math.cos(a) * d, y: Y + 1.03 * k, z: Z + Math.sin(a) * d, sx: 1.5, sy: 0.8, ry: a, m: 'wood' }); }
  F.push([X, Y + 1.0 * k, Z, 0.92 * k, r(3)], [X + 0.07 * k, Y + 1.0 * k, Z + 0.05 * k, 0.62 * k, r(5)], [X - 0.08 * k, Y + 1.0 * k, Z + 0.04 * k, 0.56 * k, r(7)]); P.push([X, Z, 2.9 * k]);
  const h = halo('#ff9a3c', 2.3 * k, 0.5); h.position.set(X, Y + 1.25 * k, Z); WORLD.group.add(h);
}
/* the light of fires on what they stand by: a warm pool on the ground for each */
function firePools(P) {
  const pos = [], uv = [], ix = [], N = 9; for (const [x, z, r] of P) { const o = pos.length / 3; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / (N - 1), v = j / (N - 1), a = x + (u * 2 - 1) * r, b = z + (v * 2 - 1) * r; pos.push(a, hAt(a, b) + 0.045, b); uv.push(u, v); } for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const q = o + j * N + i; ix.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, GX.mat.pool || (GX.mat.pool = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uT: TIME },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uT; varying vec2 vU; void main(){ float d = length(vU), f = pow(max(0.0, 1.0 - d), 1.7) * (0.92 + 0.08 * sin(uT * 9.0 + vU.x * 3.0) + 0.06 * sin(uT * 14.3)); gl_FragColor = vec4(vec3(3.4, 1.55, 0.42) * f, 1.0); }' }))); m.renderOrder = 1; m.matrixAutoUpdate = false; return m;
}
function wreath(pb, glow, X, Y, Z) {       // fir twigs bound in a ring, berries, a red bow
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, r = 0.215 + 0.03 * Math.sin(i * 2.4), c = Math.cos(a), s = Math.sin(a), q = i * 1.9; spikeOn(pb, 0.03, i % 3 ? '#2a6b3c' : '#3f8a4c', [X + c * r, Y + s * r, Z], [X + c * r - s * 0.1 + c * 0.05 * Math.sin(q), Y + s * r + c * 0.1 + s * 0.05 * Math.sin(q), Z + 0.05 * Math.cos(q)], { c2: '#5aa860', m: 'fur' }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.6; (i & 1 ? glow : pb).sph(0.028, i & 1 ? '#ffd35a' : '#c8252f', { x: X + Math.cos(a) * 0.225, y: Y + Math.sin(a) * 0.225, z: Z + 0.055 }); }
  for (const e of [-1, 1]) { pb.tor(0.05, 0.02, '#c8252f', { x: X + e * 0.055, y: Y - 0.23, z: Z + 0.07, rz: e * 0.4, sy: 0.75, m: 'silk' }, 6, 12); spikeOn(pb, 0.026, '#c8252f', [X, Y - 0.23, Z + 0.07], [X + e * 0.07, Y - 0.37, Z + 0.07], { sz: 0.4, m: 'silk' }); }
}
function buildProps() {
  // lanterns along the lanes, glowing shard clusters around the two river pits
  const posts = new PB(), glow = new PB(), gem = new PB(), gl = WORLD.gloom, fires = [], pools = [], blooms = []; WORLD.firs = []; if (gl) gloomProps(posts, glow);
  for (const { x, y, side, s, path, hw, nx, ny } of WORLD.braz) {
    {
      const X = x * S3, Z = y * S3, Y = hAt(X, Z);
      if (gl && s > path.len * 0.42) { deadLamp(posts, X, Y, Z, s); continue; }       // Wave Defense: past the river nobody lights them any more
      brazier(posts, X, Y - 0.06, Z, Math.atan2(nx, ny) + (hash2(s, 5, 77) - 0.5) * 0.3, 0.92 + hash2(s, 6, 77) * 0.16, fires, pools);
      for (let i = 0; i < 11; i++) { const a = hash2(s + i, 7, 78) * TAU, d = 0.62 + hash2(s + i, 8, 78) * 0.42, bx = X + Math.cos(a) * d, bz = Z + Math.sin(a) * d, fl = i < 8; blooms.push({ t: fl ? 'w' : 'a', x: bx, y: hAt(bx, bz) - 0.01, z: bz, ry: a * 3, s: fl ? 1.5 + hash2(s + i, 9, 78) * 0.7 : 1.8, c: gl ? '#5a6478' : fl ? ['#6f86d8', '#8a9ae6', '#5a72c4'][i % 3] : '#3a5a3c', b: 1 }); }       // blue flowers at its foot
      if (FESTIVE && !gl) {       // the season: between two braziers, on whichever side has room, a dressed tree with presents under it
        const m = pointAlong(path, s + 305);
        for (const sd of [side, -side]) { const tx = m.x + nx * sd * (hw + 70), ty = m.y + ny * sd * (hw + 70); if (sdWalk(tx, ty) >= 52 && !MAP.turrets.some(t => hyp(t.x - tx, t.y - ty) < 300)) { xmasTree(posts, glow, tx * S3, ty * S3, 1.05 + hash2(s, 3, 71) * 0.35, s); break; } }
      }
    }
  }
  for (const [pit, hex] of MAPS.brawl ? [] : [[MAP.turtle, '#8fe6d6'], [MAP.lord, '#c58aff']]) for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + 0.2, x = pit.x + Math.cos(a) * 470, y = pit.y + Math.sin(a) * 470;
    if (sdWalk(x, y) < 55) continue;
    const X = x * S3, Z = y * S3, Y = hAt(X, Z) - 0.05, k = 0.8 + hash2(i, 3, 91) * 0.6;
for (const [dx, dz, r, sy, rz, rx] of [[0, 0, 0.16, 2.5, 0.12, 0.05], [0.2, 0.08, 0.11, 2.1, -0.5, 0.1], [-0.17, -0.08, 0.1, 2.2, 0.45, -0.2], [0.05, 0.19, 0.08, 1.9, -0.1, 0.5], [-0.12, 0.13, 0.06, 1.8, 0.4, 0.4]]) gem.gem(r * k, shade(hex, -0.12), { x: X + dx * k, y: Y + r * sy * k * 0.62, z: Z + dz * k, sy, rz, rx, c2: shade(hex, 0.4), sh: 0.45 }, i % 7 + 1 + (dx * 50 | 0)); posts.rock(0.17 * k, '#8d8a80', { x: X - 0.16 * k, y: Y + 0.04, z: Z + 0.2 * k, sy: 0.6 }, i % 5 + 1).rock(0.13 * k, '#8d8a80', { x: X + 0.24 * k, y: Y + 0.03, z: Z - 0.1 * k, sy: 0.6 }, i % 4 + 2);
    const h = halo(hex, 1.6 * k, 0.4); h.position.set(X, Y + 0.4, Z); WORLD.group.add(h);
  }
  if (FESTIVE && !gl) {       // a great tree beside each river pit
    for (const pit of MAPS.brawl ? [] : [MAP.turtle, MAP.lord]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 1.1, x = pit.x + Math.cos(a) * 560, y = pit.y + Math.sin(a) * 560; if (sdWalk(x, y) >= 60) { xmasTree(posts, glow, x * S3, y * S3, 1.8, i + 40); break; } }
  }
  if (WORLD.firs.length) scatter({ a: treeGeo('pine', 11), b: treeGeo('pine', 12) }, leafMat('pine', 0.05), WORLD.firs, true, leafDepth('pine'));
  if (fires.length) { WORLD.group.add(fireMesh(fires)); WORLD.group.add(firePools(pools)); scatter({ w: flower(4, '#ffffff', '#ffd98a').geo(), a: tuft(1, 11, 0.15, 0.015).geo() }, bladeMat(0.09), blooms, false, null, 1); }
  for (const m of posts.strew(GX.mat.vc, true, 12)) { m.receiveShadow = true; WORLD.group.add(m); } for (const m of gem.strew(GX.mat.gemv, false, 18)) WORLD.group.add(m);
  for (const m of glow.strew(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false, 18)) WORLD.group.add(m);
}
function buildWorld(texSize) {
  keepWant(); hazeSet(WORLD.gloom);
  WORLD.tsize = texSize; WORLD.key = MAPS.key; WORLD.half = worldHalf(); WORLD.far = MAPS.remade || MAPS.yards ? worldFar() : null; WORLD.loops = {};       // (which layout it is built for: worldSide)
  WORLD.group = stillGroup(new THREE.Group()); GX.scene.add(WORLD.group);
  buildTerrain(texSize); buildWater(); buildForest(); buildBushes(); buildTufts(); buildRunes(); buildDecor(); buildProps(); if (WORLD.gloom) gloomBuild(); groundQuality(V.q);
}

/* ---------- the arena gone dark: Wave Defense's own look ----------
   The mode is fought on the same ground (nothing the game itself knows of is different), but after something has had it for a long
   while. It is built that way when such a match comes on the screen, and built back when it leaves it (worldSide, WORLD.gloom):
   - the paint has its colours taken down and its light taken out, and over it lie dark roots that spread from the three rifts,
     cracks, claw marks, webs in the corners and old bones (gloomPaint); the river is black water; most trees are bare;
   - the lanterns burn on the defenders' half only: past the river they stand crooked and out (deadLamp); on the rock there are
     graves, ribs, and clutches of eggs that glow (gloomProps);
   - the light is a cold, low one, and the picture's grade is dull (moodSet);
   - and it is not empty (gloomBuild, gloomSync): eyes open among the trees, look at whoever is near and shut as they come close;
     dark things creep along the tops of the walls; mist lies on the ground, thicker away from the player's hero, and ash drifts.
   All of that keeps to the rock, where nothing that fights ever stands: whatever is on the open ground is real. */
const GLM = { on: false, mats: [], eyes: null, bugs: null };
const MOOD = {
  day: { sky: '#d6e2ff', ground: '#93a08e', hemi: 1.02, sun: '#fff3dc', sunK: 1.0, clear: '#14262a', sat: 1.04, con: 0.05, vig: 0.22, cool: [0.97, 1.0, 1.04], warm: [1.02, 1.01, 0.97] },
  gloom: { sky: '#cfdaee', ground: '#6a7068', hemi: 0.74, sun: '#e6e8ea', sunK: 1.0, clear: '#18221f', sat: 0.98, con: 0.12, vig: 0.34, cool: [0.92, 0.97, 1.08], warm: [1.02, 1.0, 0.98] },
};
function moodSet() {
  const k = WORLD.gloom ? 'gloom' : 'day', M = MOOD[k]; if (GLM.mood === k) return; GLM.mood = k;
  GX.hemi.color.copy(lin(M.sky)); GX.hemi.groundColor.copy(lin(M.ground)); GX.hemi.intensity = M.hemi; GX.sun.color.copy(lin(M.sun)); GX.sun.intensity = M.sunK;
  GX.r.setClearColor(new THREE.Color(M.clear), 1);
  if (POST.mOut) { const u = POST.mOut.uniforms; u.uSat.value = M.sat; u.uCon.value = M.con; u.uVig.value = M.vig; u.uCool.value.set(...M.cool); u.uWarm.value.set(...M.warm); }
}
function gloomPaint(cv) {       // over the finished painting (paintWorld): cv is its canvas
  const g = cv.getContext('2d'), n = cv.width, k = n / W; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'saturation'; g.globalAlpha = 0.42; g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1; g.fillStyle = '#e2e4e8'; g.fillRect(0, 0, n, n);
  const gr = g.createLinearGradient(n * 0.18, n * 0.82, n, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#efecf1'); gr.addColorStop(1, '#cfc4d6'); g.fillStyle = gr; g.fillRect(0, 0, n, n);       // the further toward where they come from, the worse
  g.globalCompositeOperation = 'source-over'; g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
  const D = 210, m = Math.ceil(W / D), R = (a, b, c) => hash2(a, b, c);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = (i + R(i, j, 301)) * D, y = (j + R(i, j, 302)) * D, v = R(i, j, 303), a = R(i, j, 304) * TAU, sd = sdWalk(x, y); if (sd > 120) continue;
    if (v < 0.34) { const q = g.createRadialGradient(x, y, 10, x, y, 90 + v * 260); q.addColorStop(0, 'rgba(6,8,12,0.5)'); q.addColorStop(1, 'rgba(6,8,12,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 90 + v * 260, 0, TAU); g.fill(); }       // damp
    else if (v < 0.56) {       // a crack
      g.strokeStyle = 'rgba(6,7,10,0.72)'; let px = x, py = y, b = a; for (let q = 0; q < 6; q++) { g.lineWidth = 7 - q; g.beginPath(); g.moveTo(px, py); b += (R(i + q, j, 305) - 0.5) * 1.5; px += Math.cos(b) * 34; py += Math.sin(b) * 34; g.lineTo(px, py); g.stroke(); if (q === 2) { g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b + 1.1) * 40, py + Math.sin(b + 1.1) * 40); g.stroke(); } }
    } else if (v < 0.7) {       // claws went over it here
      const c = Math.cos(a), s = Math.sin(a); for (let q = -1; q < 2; q++) { const ox = -s * q * 17, oy = c * q * 17, L = 52 - Math.abs(q) * 9; g.fillStyle = 'rgba(5,5,8,0.7)'; g.beginPath(); g.moveTo(x + ox - c * L, y + oy - s * L); g.quadraticCurveTo(x + ox - s * 7, y + oy + c * 7, x + ox + c * L, y + oy + s * L); g.quadraticCurveTo(x + ox + s * 5, y + oy - c * 5, x + ox - c * L, y + oy - s * L); g.fill(); }
    } else if (v < 0.8 && sd < -30) {       // bones
      g.strokeStyle = 'rgba(178,172,154,0.6)'; g.fillStyle = 'rgba(178,172,154,0.62)'; g.lineWidth = 6;
      for (let q = 0; q < 3; q++) { const b = a + q * 1.9, X = x + Math.cos(q * 2.3 + a) * 26, Y = y + Math.sin(q * 2.3 + a) * 26, c = Math.cos(b) * 16, s = Math.sin(b) * 16; g.beginPath(); g.moveTo(X - c, Y - s); g.lineTo(X + c, Y + s); g.stroke(); for (const e of [-1, 1]) { g.beginPath(); g.arc(X + c * e, Y + s * e, 5, 0, TAU); g.fill(); } }
      if (v > 0.75) { g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill(); g.fillRect(x - 7, y + 7, 14, 10); g.fillStyle = 'rgba(8,8,10,0.9)'; g.beginPath(); g.arc(x - 5, y + 1, 3.6, 0, TAU); g.arc(x + 5, y + 1, 3.6, 0, TAU); g.fill(); }
    } else if (v > 0.86 && sd > -90 && sd < 40) {       // a web, in from the wall
      g.strokeStyle = 'rgba(190,200,210,0.26)'; g.lineWidth = 2.4; const L = 90 + v * 40; for (let q = 0; q < 8; q++) { const b = a + q * TAU / 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); }
      for (let r = 0.25; r < 1; r += 0.2) { g.beginPath(); for (let q = 0; q <= 8; q++) { const b = a + q * TAU / 8, b2 = b - TAU / 16; if (q) g.quadraticCurveTo(x + Math.cos(b2) * L * r * 0.8, y + Math.sin(b2) * L * r * 0.8, x + Math.cos(b) * L * r, y + Math.sin(b) * L * r); else g.moveTo(x + Math.cos(b) * L * r, y + Math.sin(b) * L * r); } g.stroke(); }
    }
  }
  // the roots: out of each rift, down its lane and into the rock on both sides
  const root = (x, y, a, L, w, seed, d) => {
    const st = 46; let px = x, py = y; for (let q = 0; q * st < L; q++) {
      const f = 1 - q * st / L; a += (R(seed, q, 311) - 0.5) * 0.85; const qx = px + Math.cos(a) * st, qy = py + Math.sin(a) * st;
      g.strokeStyle = 'rgba(12,6,18,0.82)'; g.lineWidth = Math.max(3, w * f); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); g.strokeStyle = `rgba(150,80,190,${(0.34 * f).toFixed(3)})`; g.lineWidth = Math.max(1.2, w * f * 0.22); g.stroke();
      px = qx; py = qy; if (d < 2 && R(seed, q, 312) < 0.3) root(px, py, a + (R(seed, q, 313) < 0.5 ? -0.9 : 0.9), L * f * 0.45, w * f * 0.6, seed * 7 + q, d + 1);
    }
  };
  G.wd.rifts.forEach((r, i) => {
    const q = g.createRadialGradient(r.x, r.y, 60, r.x, r.y, 620); q.addColorStop(0, 'rgba(14,4,22,0.85)'); q.addColorStop(1, 'rgba(14,4,22,0)'); g.fillStyle = q; g.beginPath(); g.arc(r.x, r.y, 620, 0, TAU); g.fill();
    for (let b = 0; b < 11; b++) root(r.x, r.y, b / 11 * TAU + i, 520 + R(i, b, 314) * 620, 24, 40 + i * 20 + b, 0);
    const path = LANE_PATH[RED][LANE_NAMES[i]]; for (let s = 500; s < path.len * 0.62; s += 420) { const p = pointAlong(path, s), e = pointAlong(path, s + 30), sd = R(i, s, 315) < 0.5 ? -1 : 1, a = Math.atan2(e.y - p.y, e.x - p.x); root(p.x - Math.sin(a) * 190 * sd, p.y + Math.cos(a) * 190 * sd, a - sd * 0.35, 420, 17, s + i, 1); }
  });
  for (const c of MAP.circles) if (c.kind === 'camp') for (let b = 0; b < 5; b++) root(c.x + Math.cos(b * 1.26 + c.x) * c.r * 0.95, c.y + Math.sin(b * 1.26 + c.x) * c.r * 0.95, b * 1.26 + c.x + Math.PI, c.r * 0.6, 11, (c.x + c.y | 0) + b, 1);
  g.restore();
}
function deadLamp(pb, X, Y, Z, s) {
  const lean = 0.25 + hash2(s, 4, 331) * 0.4, sd = hash2(s, 5, 331) < 0.5 ? -1 : 1, dx = Math.sin(lean) * sd, dy = Math.cos(lean), rz = -lean * sd;
const at = (u, o) => ({ x: X + dx * u, y: Y + dy * u, z: Z, rz, m: 'iron', ...o }), ir = '#2a2d33'; pb.box(0.26, 0.14, 0.26, '#4c4f55', { x: X, y: Y + 0.04, z: Z, rz: rz * 0.5, m: 'stone' }).cyl(0.032, 0.05, 1.05, ir, at(0.55), 10).cyl(0.14, 0.07, 0.07, ir, at(1.12), 14).cone(0.19, 0.15, ir, at(1.45), 14);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4; pb.cyl(0.011, 0.011, 0.27, ir, at(1.28, { x: X + dx * 1.28 + Math.cos(a) * 0.12 * dy, z: Z + Math.sin(a) * 0.12 }), 6); }
}
function gloomProps(pb, glow) {       // on the rock beside the ways: graves, ribs and eggs
  const bone = '#a49c88', D = 250, m = Math.ceil(W / D);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = (i + hash2(i, j, 341)) * D, y = (j + hash2(i, j, 342)) * D, v = hash2(i, j, 343), a = hash2(i, j, 344) * TAU, sd = sdWalk(x, y); if (x < 90 || y < 90 || x > W - 90 || y > W - 90 || sd < 50 || sd > 105 || sdWalk(x, y + 130) > 0 && v < 0.5) continue;
    const X = x * S3, Z = y * S3, Y = hAt(X, Z) - 0.05;
    if (v < 0.3) { for (let q = 0; q < 2 + (v * 20 & 1); q++) { const gx = X + q * 0.42 - 0.3, gz = Z + (q & 1) * 0.16, h = 0.42 + hash2(i, q, 345) * 0.2, rz = (hash2(j, q, 346) - 0.5) * 0.5; pb.box(0.26, h, 0.08, '#6b6f78', { x: gx, y: hAt(gx, gz) + h / 2 - 0.05, z: gz, rz, c2: '#8a8f9a', m: 'stone' }).cyl(0.13, 0.13, 0.08, '#868b96', { m: 'stone',  x: gx - Math.sin(rz) * h * 0.5, y: hAt(gx, gz) + h - 0.06, z: gz, rx: Math.PI / 2 }, 10); } }
    else if (v < 0.56) {       // what is left of something large
      const c = Math.cos(a), s = Math.sin(a); for (let q = 0; q < 5; q++) { const d = (q - 2) * 0.24, r = 0.36 - Math.abs(q - 1.6) * 0.05; pb.tor(r, 0.03, bone, { x: X + c * d, y: Y + 0.02, z: Z - s * d, ry: a + Math.PI / 2, c2: '#c8c0aa', sh: 0.7 }, 4, 9, Math.PI * 0.86); }
      pb.ico(0.17, bone, { x: X + c * 0.85, y: Y + 0.14, z: Z - s * 0.85, sh: 0.7, m: 'bone' }).cone(0.05, 0.26, bone, { x: X + c * 0.85, y: Y + 0.32, z: Z - s * 0.85 + 0.1, rx: 0.6 }, 5).cone(0.05, 0.26, bone, { x: X + c * 0.85, y: Y + 0.32, z: Z - s * 0.85 - 0.1, rx: -0.6 }, 5);
    } else if (v < 0.78) {       // a clutch of eggs
      const col = v < 0.68 ? ['#3b5a34', '#a6e06a', '#a9ff6a'] : ['#4a2f5c', '#c98af0', '#c07cff'];
      for (let q = 0; q < 5; q++) { const b = q * 1.26 + a, d = q ? 0.24 : 0, k = 0.13 + hash2(i + q, j, 347) * 0.07; pb.sph(k, shade(col[0], -0.15), { x: X + Math.cos(b) * d, y: Y + k * 1.1, z: Z + Math.sin(b) * d, sy: 1.45, c2: shade(col[1], -0.25), sh: 0.5, m: 'shell' }, 9, 7); glow.sph(k * 0.2, col[2], { x: X + Math.cos(b) * d - k * 0.3, y: Y + k * 1.75, z: Z + Math.sin(b) * d + k * 0.62 }, 5, 4); }
      const h = halo(col[2], 1.3, 0.34); h.position.set(X, Y + 0.35, Z); WORLD.group.add(h);
    } else for (const [dx, h, r, lx] of [[0, 0.95, 0.13, Math.cos(a) * 0.3], [0.2, 0.62, 0.09, 0.3], [-0.18, 0.5, 0.08, -0.3], [0.05, 0.42, 0.07, 0.1]]) spikeOn(pb, r, '#1c1622', [X + dx, Y - 0.05, Z + (dx ? 0.06 : 0)], [X + dx + lx, Y + h, Z + 0.25 * Math.sin(a + dx * 9)], { c2: '#5a4a68', m: 'shell' });
  }
}
const EYE_C = ['#ff4a3a', '#ff4a3a', '#ffb03a', '#b8ff5a', '#c58aff'];
function gloomBuild() {
  const eyes = [], bugs = [], step = 92, n = Math.ceil(W / step), rock = (x, y) => { const s = sdWalk(x, y); return s > 62 ? s : 0; };
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) {
    const x = (i + hash2(i, j, 351) - 0.5) * step, y = (j + hash2(i, j, 352) - 0.5) * step, v = hash2(i, j, 353); if (x < 60 || y < 60 || x > W - 60 || y > W - 60) continue; const sd = rock(x, y); if (!sd || sd > 170) continue;
    if (v < 0.6 && (sdWalk(x, y + 150) < 0 || v < 0.12)) eyes.push({ x: x * S3, z: y * S3, y: hAt(x * S3, y * S3) + 0.28 + hash2(i, j, 354) * 0.4, k: 1.0 + hash2(i, j, 355) * 0.8, ph: hash2(i, j, 356) * 50, per: 5 + hash2(i, j, 357) * 7, c: EYE_C[hash2(i, j, 358) * EYE_C.length | 0], o: 0 });
    else if (v > 0.66) for (let q = 0; q < 6; q++) {       // somewhere on the same rock to creep to and back
      const a = hash2(i + q, j, 359) * TAU, d = 130 + hash2(i, j + q, 360) * 190, x2 = x + Math.cos(a) * d, y2 = y + Math.sin(a) * d; let ok = x2 > 60 && y2 > 60 && x2 < W - 60 && y2 < W - 60;
      for (let f = 0.15; ok && f <= 1; f += 0.17) if (!rock(x + (x2 - x) * f, y + (y2 - y) * f)) ok = false;
      if (ok) { bugs.push({ x: x * S3, z: y * S3, dx: (x2 - x) * S3, dz: (y2 - y) * S3, k: 0.75 + hash2(i, j, 361) * 0.75, ph: hash2(i, j, 362) * 60, per: 5.5 + hash2(i, j, 363) * 6, c: EYE_C[hash2(i, j, 364) * EYE_C.length | 0] }); break; }
    }
  }
  const inst = (geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); m.frustumCulled = false; m.matrixAutoUpdate = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < m.count; i++) m.setMatrixAt(i, z); WORLD.group.add(m); return m; };
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, opacity: 0 }), dark = new THREE.MeshLambertMaterial({ vertexColors: true });
  const eg = () => new PB().sph(0.05, '#ffffff', { x: -0.09, sy: 0.5, rz: -0.42, sx: 1.5, sz: 0.6 }, 7, 5).sph(0.05, '#ffffff', { x: 0.09, sy: 0.5, rz: 0.42, sx: 1.5, sz: 0.6 }, 7, 5);
  const k0 = PB.k; PB.k = Math.min(k0, 0.4); const body = new PB().ico(0.2, '#17141d', { y: 0.17, z: -0.1, sy: 0.75, sz: 1.3 }).ico(0.13, '#1f1a28', { y: 0.17, z: 0.17 });
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) body.cone(0.028, 0.34, '#120f17', { x: s * 0.24, y: 0.15, z: (q - 1) * 0.17, rz: s * 0.95, rx: (q - 1) * 0.35 }, 4).cone(0.02, 0.26, '#120f17', { x: s * 0.38, y: 0.1, z: (q - 1) * 0.23, rz: s * 2.7 }, 4);
  const be = new PB().oct(0.035, '#ffffff', { x: -0.06, y: 0.21, z: 0.28 }).oct(0.035, '#ffffff', { x: 0.06, y: 0.21, z: 0.28 });
  PB.k = k0; GLM.eyes = eyes; GLM.bugs = bugs; GLM.eM = inst(eg().geo(), lit, eyes); GLM.bM = inst(body.geo(), dark, bugs); GLM.bE = inst(be.geo(), lit, bugs);
  eyes.forEach((e, i) => GLM.eM.setColorAt(i, lin(e.c))); bugs.forEach((b, i) => GLM.bE.setColorAt(i, lin(b.c)));
  const fog = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: TIME, uAt: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform vec2 uAt; varying vec2 vW;
      float w(vec2 p, float t){ return sin(p.x + 1.3 * sin(p.y * 0.7 + t)) * sin(p.y * 1.1 + 1.1 * sin(p.x * 0.6 - t * 0.8)); }
      void main(){
        float t = uTime * 0.16, n = 0.55 * w(vW * 0.34 + vec2(t, -t * 0.6), t) + 0.3 * w(vW * 0.83 - vec2(t * 1.4, t * 0.5), t * 1.3) + 0.15 * w(vW * 1.9 + t, t * 2.0);
        float d = distance(vW, uAt), far = smoothstep(4.5, 13.0, d), m = smoothstep(-0.25, 0.9, n);
        vec3 col = mix(vec3(0.10, 0.12, 0.14), vec3(0.50, 0.55, 0.58), m * 0.75);
        gl_FragColor = vec4(col, m * (0.08 + 0.12 * far) + far * 0.04);
      }` });
  const pg = new THREE.PlaneGeometry(64, 64); pg.rotateX(-Math.PI / 2); const mist = GLM.mist = new THREE.Mesh(pg, fog); mist.renderOrder = 2; mist.frustumCulled = false; WORLD.group.add(mist);
  GLM.mats = [lit, dark, fog]; GLM.on = true; GLM.m4 = new THREE.Matrix4(); GLM.q = new THREE.Quaternion(); GLM.e = new THREE.Euler(); GLM.p = new THREE.Vector3(); GLM.s = new THREE.Vector3();
}
function gloomSync(t, dt) {
  const L = GLM; if (!L.on) return; const cx = V.cam.x * S3, cz = V.cam.y * S3, me = V.me && !V.me.dead ? V.me : V.focus, ax = me ? me.x * S3 : cx, az = me ? me.y * S3 : cz, M = L.m4;
  L.mist.visible = V.q > 0; L.mist.position.set(cx, 0.85, cz); const u = L.mist.material.uniforms.uAt.value; u.x += (ax - u.x) * Math.min(1, dt * 3); u.y += (az - u.y) * Math.min(1, dt * 3); if (Math.hypot(u.x - ax, u.y - az) > 14) u.set(ax, az);
  const put = (mesh, i, x, y, z, ry, sx, sy, sz) => { L.e.set(0, ry, 0); M.compose(L.p.set(x, y, z), L.q.setFromEuler(L.e), L.s.set(sx, sy, sz)); mesh.setMatrixAt(i, M); };
  let ne = 0; L.eyes.forEach((e, i) => {
    if (Math.abs(e.x - cx) > 15 || Math.abs(e.z - cz) > 14) { if (e.o > 0) { e.o = 0; put(L.eM, i, 0, -5, 0, 0, 0, 0, 0); ne = 1; } return; }
    const d = Math.hypot(e.x - ax, e.z - az), c = (t + e.ph) % (e.per * 2), open = d > 2.6 && c < e.per * 1.5, bl = (t * 0.9 + e.ph) % 3.1 < 0.13 ? 0.08 : 1;       // open for a while, gone for a while; it blinks, and shuts when somebody comes close
    e.o += ((open ? 1 : 0) - e.o) * Math.min(1, dt * (open ? 3 : 12)); const s = e.k * Math.min(1, 0.4 + e.o), dx = ax - e.x, dz = az - e.z, l = Math.max(1, d), sy = e.o < 0.03 ? 0 : s * e.o * bl;
    put(L.eM, i, e.x + dx / l * 0.09, e.y, e.z + dz / l * 0.09, clamp(Math.atan2(dx, Math.max(0.2, dz)), -0.8, 0.8), sy ? s : 0, sy, sy ? s : 0); ne = 1;
  });
  let nb = 0; L.bugs.forEach((b, i) => {
    if (Math.abs(b.x - cx) > 17 || Math.abs(b.z - cz) > 16) { if (b.on) { b.on = 0; put(L.bM, i, 0, -5, 0, 0, 0, 0, 0); put(L.bE, i, 0, -5, 0, 0, 0, 0, 0); nb = 1; } return; }
    b.on = 1; nb = 1; const c = ((t + b.ph) / b.per) % 2, leg = c < 1 ? c : 2 - c, go = clamp((leg - 0.36) / 0.28, 0, 1), f = smooth(go), run = go > 0 && go < 1, x = b.x + b.dx * f, z = b.z + b.dz * f, dir = Math.atan2(b.dx, b.dz) + (c < 1 ? 0 : Math.PI);
    const ry = dir + (run ? Math.sin(t * 26 + b.ph) * 0.13 : Math.sin(t * 0.9 + b.ph) * 0.35), y = hAt(x, z) - 0.02 + (run ? Math.abs(Math.sin(t * 21 + b.ph)) * 0.04 : 0);
    put(L.bM, i, x, y, z, ry, b.k, b.k * (run ? 0.9 : 1 + 0.05 * Math.sin(t * 2.2 + b.ph)), b.k); put(L.bE, i, x, y, z, ry, b.k, b.k, b.k);
  });
  if (ne) L.eM.instanceMatrix.needsUpdate = true; if (nb) { L.bM.instanceMatrix.needsUpdate = true; L.bE.instanceMatrix.needsUpdate = true; }
  if (V.q > 0 && Math.random() < dt * 9) FX.add.emit(cx + (Math.random() - 0.5) * 20, 0.3 + Math.random() * 2, cz + (Math.random() - 0.5) * 15, 0.25, 0.12 + Math.random() * 0.2, 0.1, 3.4, 0.05, 0.02, Math.random() < 0.7 ? '#7f8a94' : '#9a6ac0', 0.5, 0, 0);       // ash and embers of the rifts
}

/* ---------- what the jungle hides ----------
   Whatever is not lane, base or a turret's yard and lies inside the ring of the lanes is jungle: its paths and camps, the river and
   the two pits (Riverback's and the Shardlord's), and the rock and trees between them. The side the screen belongs to sees into
   the jungle only where one of its own stands near enough: a hero, a minion, a turret, its crystal, as far as each of them sees an
   enemy (tickVision: 980, 720, 900). The ground itself looks the same everywhere, nothing is darkened; but what is in the jungle
   out of that sight is not shown: the monsters of the camps and of the pits (seen), what is cast and thrown and struck there
   (ingestFx, syncProjs, syncAreas), and what it sounds like (playWorldSfx). On the lanes nothing is hidden by this.
   All of it is the view's: the game itself is as it was (a bot knows what it knew, a recording plays as it did), and whoever only
   watches (V.team < 0) sees everything. A brawl has no jungle.
   FOW.J: for every cell of a grid of its own, how much jungle it is (0 on the lanes, 1 well off them). FOW.eyes: where the side's
   own stand and how far each sees. */
const FOW_N = 192, FOW_C = W / FOW_N;
const FOW = { key: null, J: new Float32Array(FOW_N * FOW_N), on: false, any: false, eyes: [], ne: 0, G: null, camp: [] };
function fowMask() {       // which of the ground is jungle, for the layout that stands now
  const n = FOW_N, c = FOW_C, J = FOW.J, out = new Uint8Array(n * n), st = []; let any = false;
  FOW.key = MAPS.key + '|' + MAPS.rev;
  if (MAPS.brawl) J.fill(0);
  else {
    for (let k = 0; k < n * n; k++) J[k] = -laneSd((k % n + 0.5) * c, ((k / n | 0) + 0.5) * c);       // how far off the lanes
    const push = k => { if (!out[k] && J[k] > 0) { out[k] = 1; st.push(k); } };       // what can be reached from the edge of the world without crossing a lane lies outside the ring of them: that is not jungle
    for (let i = 0; i < n; i++) { push(i); push((n - 1) * n + i); push(i * n); push(i * n + n - 1); }
    while (st.length) { const k = st.pop(), i = k % n, j = k / n | 0; if (i) push(k - 1); if (i < n - 1) push(k + 1); if (j) push(k - n); if (j < n - 1) push(k + n); }
    for (let k = 0; k < n * n; k++) { const v = out[k] ? 0 : clamp(J[k] / 80, 0, 1); J[k] = v; if (v > 0) any = true; }
  }
  FOW.any = any;
}
function fowTick() {       // every frame: where the side's eyes are
  if (FOW.key !== MAPS.key + '|' + MAPS.rev) fowMask();
  const T = V.team, on = FOW.on = T >= 0 && FOW.any, E = FOW.eyes; let ne = 0;
  if (on) {
    if (V.dark && V.me) { E[0] = V.me.x; E[1] = V.me.y; E[2] = NIGHT_R; ne = 1; }       // its lamps are out: no further than its player's own hero makes out (seen)
    else for (const u of G.units) { if (u.team !== T || u.dead || u.kind === 'monster') continue; E[ne * 3] = u.x; E[ne * 3 + 1] = u.y; E[ne * 3 + 2] = u.kind === 'hero' ? 980 : u.kind === 'ward' ? WARD_SEE : u.kind === 'minion' ? 720 : 900; ne++; }
    if (!(V.dark && V.me)) for (const a of G.areas) if (a.see && a.team === T && a.t > 0 && a.on <= G.t) { E[ne * 3] = a.x; E[ne * 3 + 1] = a.y; E[ne * 3 + 2] = a.see; ne++; }       // (Sable's hawks on patrol)
  }
  FOW.ne = ne;
  if (!RP.on && FOW.G !== G) { FOW.G = G; FOW.camp = []; }       // another match: nothing is known of its camps
}
/* Is this place in the jungle and out of sight of the side the screen belongs to? Within some 40 units of a lane it is not: that is
   the lane's own edge. */
function fowDark(x, y) {
  if (!FOW.on) return false;
  const n = FOW_N, i = x / FOW_C | 0, j = y / FOW_C | 0; if (i < 0 || j < 0 || i >= n || j >= n || FOW.J[j * n + i] < 0.5) return false;
  const E = FOW.eyes; for (let e = 0, m = FOW.ne * 3; e < m; e += 3) { const dx = E[e] - x, dy = E[e + 1] - y, r = E[e + 2]; if (dx * dx + dy * dy < r * r) return false; }
  return true;
}
/* A camp on the minimap: is it known to be up? Its first coming is known to everyone; after that a side knows of a camp what it saw
   there last, so one that the other side has emptied out of sight still shows until somebody looks. */
function fowCamp(c) {
  const up = c.units.length > 0; if (!FOW.on || RP.on) return up;
  if (!fowDark(c.x, c.y) || (FOW.camp[c.id] === undefined && up)) FOW.camp[c.id] = up;
  return FOW.camp[c.id] === true;
}
