/* ============================================================
   3D world: painted terrain with raised jungle walls, river,
   forest, hideable grass and base decor
   ============================================================ */
const PAL = {
  top: '#2c6a40', top2: '#3a8749', top3: '#215436',
  rock: '#8a7f6d', rockHi: '#b0a48d', rockLo: '#585247',
  floor: '#5c9c53', lane: '#cbb383', lane2: '#dcc798', laneEdge: '#a18c63', yard: '#c2ad84', path: '#a59a6c',
  river: '#2c88a0', river2: '#45adbf', camp: '#8f8a66', pit: '#236a84', stone: '#8d96a0', stone2: '#aab3bc',
  blue: '#46b4ff', red: '#ff5d5d',
};
const WORLD = { N: 240, hgt: null, group: null, bushes: [], water: null, skirtY: 0.74, swap: false, gtex: null, mtex: null, sideG: null, key: '', half: true, far: null, loops: {}, tsize: 2048, gloom: false };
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
  if (WORLD.gtex) WORLD.gtex.dispose(); if (WORLD.mtex) WORLD.mtex.dispose(); for (const t of WORLD.dtex || []) t.dispose();
  GLM.on = false; for (const m of GLM.mats) m.dispose(); GLM.mats = [];
  WORLD.group = WORLD.sideG = WORLD.gtex = WORLD.mtex = WORLD.dtex = WORLD.far = null; WORLD.bushes = []; WORLD.loops = {};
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
function heightOf(sd, x, y) {
  if (sd <= 0) return 0;
  let h = smooth(sd / 60) * (0.56 + 0.2 * vnoise(x / 230, y / 230, 7)) + smooth((sd - 70) / 260) * 0.55 * vnoise(x / 400 + 9, y / 400 + 3, 8);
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
function paintFloor(g) {
  g.fillStyle = PAL.floor; g.fillRect(0, 0, W, W);
  const D = 150, n = Math.ceil(W / D) + 1;
  for (let gy = -1; gy <= n; gy++) for (let gx = -1; gx <= n; gx++) for (let k = 0; k < 2; k++) {
    const px = (gx + hash2(gx, gy, 1 + k)) * D, py = (gy + hash2(gx, gy, 5 + k)) * D, r = 60 + hash2(gx, gy, 9 + k) * 90, v = hash2(gx, gy, 13 + k);
    g.fillStyle = v > 0.5 ? 'rgba(160,220,110,0.16)' : 'rgba(20,70,40,0.17)'; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
  }
  // grass tufts, pebbles and flowers
  for (let gy = 0; gy <= n; gy++) for (let gx = 0; gx <= n; gx++) for (let k = 0; k < 4; k++) {
    const px = (gx + hash2(gx, gy, 20 + k)) * D, py = (gy + hash2(gx, gy, 30 + k)) * D, v = hash2(gx, gy, 40 + k);
    if (v < 0.55) { g.strokeStyle = v < 0.3 ? 'rgba(190,240,140,0.55)' : 'rgba(30,90,50,0.5)'; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(px - 8, py); g.lineTo(px - 12, py - 15); g.moveTo(px, py); g.lineTo(px, py - 20); g.moveTo(px + 8, py); g.lineTo(px + 12, py - 14); g.stroke(); }
    else if (v < 0.8) { g.fillStyle = 'rgba(40,50,45,0.35)'; g.beginPath(); g.ellipse(px, py, 6 + v * 6, 4 + v * 4, v * 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(210,215,200,0.35)'; g.beginPath(); g.ellipse(px - 1, py - 2, 4 + v * 3, 2 + v * 2, v * 6, 0, TAU); g.fill(); }
    else { g.fillStyle = v > 0.93 ? 'rgba(255,236,150,0.9)' : v > 0.86 ? 'rgba(255,170,190,0.85)' : 'rgba(215,190,255,0.85)'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(px + (q - 1) * 9, py + ((q * 7) % 5) * 2 - 4, 3.6, 0, TAU); g.fill(); } }
  }
  // jungle paths: packed earth
  for (const c of MAP.corridors) if (c.kind === 'path') { strokePoly(g, c.pts, c.w - 70, rgba(PAL.path, 0.5)); strokePoly(g, c.pts, c.w - 130, rgba('#b9ad7c', 0.5)); strokePoly(g, c.pts, c.w - 150, 'rgba(90,80,50,0.18)', [18, 60]); }
  // camps
  for (const c of MAP.circles) if (c.kind === 'camp') {
    const gr = g.createRadialGradient(c.x, c.y, c.r * 0.25, c.x, c.y, c.r); gr.addColorStop(0, PAL.camp); gr.addColorStop(0.7, rgba(PAL.camp, 0.92)); gr.addColorStop(1, rgba(PAL.camp, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, c.r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,55,40,0.4)'; g.lineWidth = 7; g.setLineDash([26, 20]); g.beginPath(); g.arc(c.x, c.y, c.r * 0.6, 0, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,240,200,0.22)'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y, c.r * 0.42, 0, TAU); g.stroke();
  }
  // lanes: stone road with paving seams
  const lanes = MAP.corridors.filter(c => c.kind === 'lane');
  for (const c of lanes) strokePoly(g, c.pts, c.w - 26, PAL.laneEdge);
  // the turrets' yards: paved like the road they open off, a shade greyer, with a kerb where the rock begins (laid over the road's own kerb: where a yard opens there is none)
  if (MAPS.yards) { g.fillStyle = PAL.laneEdge; traceYard(g, 13); g.fill('evenodd'); g.fillStyle = PAL.yard; traceYard(g, 33); g.fill('evenodd'); }
  for (const c of lanes) strokePoly(g, c.pts, c.w - 66, PAL.lane);
  for (const c of lanes) { strokePoly(g, c.pts, c.w - 180, PAL.lane2); strokePoly(g, c.pts, c.w - 70, 'rgba(110,88,54,0.22)', [9, 87]); strokePoly(g, c.pts, c.w - 200, 'rgba(255,246,214,0.18)', [44, 52]); strokePoly(g, c.pts, 40, 'rgba(120,96,60,0.13)', [60, 36]); }
  // river bed (the animated water sits on top), with fords where lanes cross
  for (const c of MAP.corridors) if (c.kind === 'river') { strokePoly(g, c.pts, c.w - 16, PAL.river); strokePoly(g, c.pts, c.w - 110, rgba(PAL.river2, 0.85)); strokePoly(g, c.pts, c.w - 230, 'rgba(190,240,245,0.20)', [70, 130]); }
  for (const c of MAP.circles) if (c.kind === 'pit') {
    const gr = g.createRadialGradient(c.x, c.y, 20, c.x, c.y, c.r - 10); gr.addColorStop(0, '#164d68'); gr.addColorStop(0.75, PAL.pit); gr.addColorStop(1, PAL.river);
    g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, c.r - 10, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(170,235,245,0.4)'; g.lineWidth = 7; g.setLineDash([34, 24]); g.beginPath(); g.arc(c.x, c.y, c.r - 70, 0, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(170,235,245,0.22)'; g.lineWidth = 4; g.beginPath(); g.arc(c.x, c.y, c.r - 150, 0, TAU); g.stroke();
  }
  g.globalAlpha = 0.42; for (const c of lanes) strokePoly(g, c.pts, c.w - 110, PAL.lane2); g.globalAlpha = 1;
  // bases
  for (const c of MAP.circles) if (c.kind === 'base') {
    const tc = teamHex(c.team);
    g.fillStyle = PAL.stone; g.beginPath(); g.arc(c.x, c.y, c.r - 12, 0, TAU); g.fill();
    g.fillStyle = PAL.stone2; g.beginPath(); g.arc(c.x, c.y, c.r - 92, 0, TAU); g.fill();
    g.strokeStyle = rgba(tc, 0.75); g.lineWidth = 12; g.beginPath(); g.arc(c.x, c.y, c.r - 58, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(40,48,58,0.3)'; g.lineWidth = 4;
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; g.beginPath(); g.moveTo(c.x + Math.cos(a) * 200, c.y + Math.sin(a) * 200); g.lineTo(c.x + Math.cos(a) * (c.r - 96), c.y + Math.sin(a) * (c.r - 96)); g.stroke(); }
    for (const rr of [300, 410]) { g.beginPath(); g.arc(c.x, c.y, rr, 0, TAU); g.stroke(); }
    const cr = MAP.crystal[c.team], sp = MAP.spawn[c.team];
    g.fillStyle = '#b9c2cb'; g.beginPath(); g.arc(cr.x, cr.y, 200, 0, TAU); g.fill();
    g.strokeStyle = rgba(tc, 0.95); g.lineWidth = 10; g.beginPath(); g.arc(cr.x, cr.y, 160, 0, TAU); g.stroke();
    g.strokeStyle = rgba(tc, 0.5); g.lineWidth = 5; g.setLineDash([22, 16]); g.beginPath(); g.arc(cr.x, cr.y, 128, 0, TAU); g.stroke(); g.setLineDash([]);
    const gr = g.createRadialGradient(sp.x, sp.y, 30, sp.x, sp.y, 250); gr.addColorStop(0, rgba(shade(tc, 0.55), 0.95)); gr.addColorStop(0.8, rgba(tc, 0.7)); gr.addColorStop(1, rgba(tc, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(sp.x, sp.y, 250, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 6; g.setLineDash([28, 18]); g.beginPath(); g.arc(sp.x, sp.y, 205, 0, TAU); g.stroke(); g.setLineDash([]);
  }
  // turret plinths
  for (const t of MAP.turrets) {
    g.fillStyle = 'rgba(70,74,82,0.55)'; g.beginPath(); g.arc(t.x, t.y, 118, 0, TAU); g.fill();
    g.fillStyle = '#a7aeb7'; g.beginPath(); g.arc(t.x, t.y, 104, 0, TAU); g.fill();
    g.strokeStyle = rgba(teamHex(t.team), 0.8); g.lineWidth = 8; g.beginPath(); g.arc(t.x, t.y, 86, 0, TAU); g.stroke();
  }
  // shade under the tall grass
  for (const b of MAP.bushes) { const gr = g.createRadialGradient(b.x, b.y, b.r * 0.3, b.x, b.y, b.r + 26); gr.addColorStop(0, 'rgba(20,62,34,0.85)'); gr.addColorStop(0.8, 'rgba(24,70,38,0.6)'); gr.addColorStop(1, 'rgba(24,70,38,0)'); g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r + 26, 0, TAU); g.fill(); }
}
function paintPlateau(g) {
  g.fillStyle = PAL.top; g.fillRect(0, 0, W, W);
  const D = 130, n = Math.ceil(W / D) + 1;
  for (let gy = -1; gy <= n; gy++) for (let gx = -1; gx <= n; gx++) for (let k = 0; k < 3; k++) {
    const px = (gx + hash2(gx, gy, 50 + k)) * D, py = (gy + hash2(gx, gy, 60 + k)) * D, r = 40 + hash2(gx, gy, 70 + k) * 60, v = hash2(gx, gy, 80 + k);
    g.fillStyle = v < 0.4 ? rgba(PAL.top2, 0.55) : v < 0.75 ? rgba(PAL.top3, 0.6) : 'rgba(120,170,90,0.25)';
    g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
  }
}
function paintWorld(size) {
  const k = size / W;
  const mk = (s) => { const c = document.createElement('canvas'); c.width = c.height = s || size; const g = c.getContext('2d'); g.setTransform((s || size) / W, 0, 0, (s || size) / W, 0, 0); return [c, g]; };
  // walkable mask
  const [mc, mg] = mk(); mg.save(); clipBounds(mg, 0); mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; traceWalk(mg, 0); mg.restore();
  // floor art, soft contact shadow from the walls, cut to the walkable shape
  const [fc, fg] = mk(); paintFloor(fg);
  const [ic, ig] = mk(); ig.fillStyle = '#000'; ig.fillRect(0, 0, W, W); ig.setTransform(1, 0, 0, 1, 0, 0); ig.globalCompositeOperation = 'destination-out'; ig.drawImage(mc, 0, 0);
  fg.setTransform(1, 0, 0, 1, 0, 0);
  fg.shadowColor = 'rgba(6,24,16,0.85)'; fg.shadowBlur = 22 * size / 2048; fg.shadowOffsetX = size * 2; fg.drawImage(ic, -size * 2, 0);
  fg.shadowBlur = 7 * size / 2048; fg.drawImage(ic, -size * 2, 0);
  fg.shadowColor = 'transparent'; fg.shadowOffsetX = 0;
  fg.globalCompositeOperation = 'destination-in'; fg.drawImage(mc, 0, 0); fg.globalCompositeOperation = 'source-over';
  // plateau and cliff bands underneath
  const [bc, bg] = mk(); paintPlateau(bg);
  const band = (grow, col) => { bg.save(); clipBounds(bg, grow); bg.fillStyle = col; bg.strokeStyle = col; traceWalk(bg, grow); bg.restore(); };
  band(80, 'rgba(20,50,30,0.5)'); band(68, PAL.rockHi); band(56, PAL.rock); band(18, PAL.rockLo);
  bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(fc, 0, 0);
  // detail-blend mask: red = stone-like surfaces
  const ms = 512, [kc, kg] = mk(ms);
  kg.fillStyle = '#000'; kg.fillRect(0, 0, W, W);
  kg.save(); clipBounds(kg, 64); kg.fillStyle = '#fff'; kg.strokeStyle = '#fff'; traceWalk(kg, 64); kg.restore();
  kg.save(); clipBounds(kg, 0); kg.fillStyle = '#000'; kg.strokeStyle = '#000'; traceWalk(kg, 0); kg.restore();
  for (const c of MAP.corridors) if (c.kind === 'path') strokePoly(kg, c.pts, c.w - 90, '#555');
  for (const c of MAP.circles) if (c.kind === 'camp') { kg.fillStyle = '#666'; kg.beginPath(); kg.arc(c.x, c.y, c.r * 0.8, 0, TAU); kg.fill(); }
  if (MAPS.yards) { kg.fillStyle = '#fff'; traceYard(kg, 20); kg.fill('evenodd'); }
  for (const c of MAP.corridors) if (c.kind === 'lane') strokePoly(kg, c.pts, c.w - 40, '#fff');
  for (const c of MAP.corridors) if (c.kind === 'river') strokePoly(kg, c.pts, c.w - 30, '#444');
  for (const c of MAP.circles) if (c.kind === 'base') { kg.fillStyle = '#fff'; kg.beginPath(); kg.arc(c.x, c.y, c.r - 14, 0, TAU); kg.fill(); }
  for (const t of MAP.turrets) { kg.fillStyle = '#fff'; kg.beginPath(); kg.arc(t.x, t.y, 110, 0, TAU); kg.fill(); }
  mc.width = mc.height = fc.width = fc.height = ic.width = ic.height = 1;       // release the scratch canvases
  return { color: bc, mask: kc, k };
}
function detailTex(kind) {
  const S = 256;
  const t = canvasTex(S, S, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
    const wrap = (fn) => { for (const ox of [0, -S]) for (const oy of [0, -S]) { g.save(); g.translate(ox, oy); fn(); g.restore(); } };
    if (kind === 'grass') {
      for (let i = 0; i < 900; i++) {
        const x = hash2(i, 1, 3) * S, y = hash2(i, 2, 3) * S, l = 5 + hash2(i, 3, 3) * 9, a = -1.57 + (hash2(i, 4, 3) - .5) * 1.3, v = hash2(i, 5, 3);
        wrap(() => { g.strokeStyle = v > 0.5 ? `rgba(255,255,255,${0.10 + v * 0.16})` : `rgba(0,0,0,${0.10 + v * 0.22})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); });
      }
      for (let i = 0; i < 70; i++) { const x = hash2(i, 6, 3) * S, y = hash2(i, 7, 3) * S, r = 8 + hash2(i, 8, 3) * 22, v = hash2(i, 9, 3); wrap(() => { g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); }
    } else {
      g.fillStyle = '#626262'; g.fillRect(0, 0, S, S);
      const n = 6, c = S / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const off = (j % 2) * c * 0.5, x = i * c + off + (hash2(i, j, 11) - .5) * 7, y = j * c + (hash2(i, j, 12) - .5) * 7, w = c - 5 - hash2(i, j, 13) * 4, h = c - 5 - hash2(i, j, 14) * 4, v = 0.44 + hash2(i, j, 15) * 0.18;
        wrap(() => { const q = Math.round(v * 255); g.fillStyle = `rgb(${q},${q},${q})`; const r = 7; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 4, y + 3, w - 8, 3); });
        wrap(() => { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x + 4, y + h - 5, w - 8, 3); });
      }
      for (let i = 0; i < 260; i++) { const x = hash2(i, 16, 3) * S, y = hash2(i, 17, 3) * S, v = hash2(i, 18, 3); g.fillStyle = v > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.10)'; g.fillRect(x, y, 2, 2); }
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: GX.maxAniso });
  return t;
}

/* ---------- terrain mesh ---------- */
function buildTerrain(texSize) {
  const N = WORLD.N, cell = W / N, R = N + 1, H = WORLD.hgt = new Float32Array(R * R);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i * cell, y = j * cell; H[j * R + i] = heightOf(sdWalk(x, y), x, y); }
  const art = paintWorld(texSize); if (WORLD.gloom) gloomPaint(art.color);
  const tex = WORLD.gtex = new THREE.CanvasTexture(art.color); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = GX.maxAniso;
  const mtex = WORLD.mtex = new THREE.CanvasTexture(art.mask), dA = detailTex('grass'), dB = detailTex('stone'); WORLD.dtex = [dA, dB];
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uDetA = { value: dA }; sh.uniforms.uDetB = { value: dB }; sh.uniforms.uMask = { value: mtex };
    sh.fragmentShader = 'uniform sampler2D uDetA, uDetB, uMask;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      `vec4 texelColor = mapTexelToLinear(texture2D(map, vUv));
       float dm = texture2D(uMask, vUv).r;
       vec3 det = mix(texture2D(uDetA, vUv * 58.0).rgb, texture2D(uDetB, vUv * 27.0).rgb, dm);
       diffuseColor.rgb *= texelColor.rgb * (0.5 + det);`);
  };
  const CH = 8, per = N / CH, cm = cell * S3;
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) {
    const n1 = per + 1, pos = new Float32Array(n1 * n1 * 3), nor = new Float32Array(n1 * n1 * 3), uv = new Float32Array(n1 * n1 * 2), idx = [];
    for (let j = 0; j <= per; j++) for (let i = 0; i <= per; i++) {
      const gi = ci * per + i, gj = cj * per + j, o = j * n1 + i, h = H[gj * R + gi];
      pos[o * 3] = gi * cm; pos[o * 3 + 1] = h; pos[o * 3 + 2] = gj * cm;
      const hl = H[gj * R + Math.max(0, gi - 1)], hr = H[gj * R + Math.min(N, gi + 1)], hu = H[Math.max(0, gj - 1) * R + gi], hd = H[Math.min(N, gj + 1) * R + gi];
      let nx = (hl - hr) / (2 * cm), nz = (hu - hd) / (2 * cm), ny = 1; const l = Math.hypot(nx, ny, nz);
      nor[o * 3] = nx / l; nor[o * 3 + 1] = ny / l; nor[o * 3 + 2] = nz / l;
      uv[o * 2] = gi / N; uv[o * 2 + 1] = 1 - gj / N;
      if (i < per && j < per) idx.push(o, o + n1, o + 1, o + 1, o + n1, o + n1 + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; WORLD.group.add(m);
  }
  // forest floor continuing past the map edge
  const sk = new THREE.MeshLambertMaterial({ color: lin(WORLD.gloom ? '#22352c' : shade(PAL.top, -0.12)) }), E = 16;
  for (const [x0, z0, x1, z1] of [[-E, -E, WM + E, 0], [-E, WM, WM + E, WM + E], [-E, 0, 0, WM], [WM, 0, WM + E, WM]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, sk); m.position.set((x0 + x1) / 2, WORLD.skirtY - 0.01, (z0 + z1) / 2); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); WORLD.group.add(m);
  }
}

/* ---------- river ---------- */
function waterCol(c) {       // the four colours of the water: its deep, its light, the glint on it and its foam
  const v = (r, g, b) => ({ value: new THREE.Vector3(r, g, b) }), h = x => { const q = new THREE.Color(x); return v(q.r, q.g, q.b); };
  return c ? { uW0: h(c[0]), uW1: h(c[1]), uW2: h(c[2]), uW3: h(c[3]) } : { uW0: v(0.10, 0.42, 0.58), uW1: v(0.24, 0.70, 0.76), uW2: v(0.30, 0.36, 0.34), uW3: v(0.90, 0.99, 1.0) };
}
function buildWater() {
  const river = MAP.corridors.find(c => c.kind === 'river'), pits = MAP.circles.filter(c => c.kind === 'pit');
  const sd = (x, y) => { let d = polyDist(x, y, river.pts) - river.w / 2 + 34; for (const p of pits) d = Math.min(d, Math.hypot(x - p.x, y - p.y) - p.r + 38); return d; };
  const c = 32, n = W / c, r = n + 1, val = new Float32Array(r * r), map = new Int32Array(r * r).fill(-1), pos = [], edge = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) val[j * r + i] = sd(i * c, j * c);
  const vid = (i, j) => { const o = j * r + i; if (map[o] < 0) { map[o] = pos.length / 3; pos.push(i * c * S3, 0.035, j * c * S3); edge.push(clamp(-val[o] / 70, 0, 1)); } return map[o]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if (Math.min(val[j * r + i], val[j * r + i + 1], val[(j + 1) * r + i], val[(j + 1) * r + i + 1]) > 0) continue;
    const a = vid(i, j), b = vid(i + 1, j), d = vid(i, j + 1), e = vid(i + 1, j + 1); idx.push(a, d, b, b, d, e);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: Object.assign({ uTime: TIME }, waterCol(WORLD.gloom ? ['#17383f', '#2f5f60', '#3a5a4c', '#8fae9e'] : null)),
    vertexShader: 'attribute float aEdge; varying float vE; varying vec2 vW; void main(){ vE = aEdge; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uTime; uniform vec3 uW0, uW1, uW2, uW3; varying float vE; varying vec2 vW;
      float wv(vec2 p, float t){ return sin(p.x * 1.9 + t * 1.3) + sin(p.y * 2.3 - t * 1.1) + sin((p.x + p.y) * 1.4 + t * 0.7) + sin((p.x - p.y) * 2.9 - t * 1.7); }
      void main(){
        vec2 fl = vec2(0.22, 0.22) * uTime;
        float a = wv(vW * 1.5 + fl, uTime) * 0.25, b = wv(vW * 3.9 - fl * 1.6, uTime * 1.3) * 0.25, c = a * 0.6 + b * 0.4;
        float ca = 1.0 - smoothstep(0.02, 0.30, abs(c));
        vec3 col = mix(uW0, uW1, 0.5 + 0.5 * c) + ca * uW2;
        float foam = (1.0 - smoothstep(0.0, 0.55, vE)) * (0.55 + 0.45 * sin(vE * 26.0 - uTime * 2.4 + c * 5.0));
        col = mix(col, uW3, clamp(foam, 0.0, 1.0) * 0.7);
        gl_FragColor = vec4(col, smoothstep(0.0, 0.3, vE) * 0.56 + clamp(foam, 0.0, 1.0) * 0.22 * step(0.02, vE));
      }`,
  });
  const m = new THREE.Mesh(g, mat); m.renderOrder = 1; m.matrixAutoUpdate = false; WORLD.group.add(m); WORLD.water = m;
}

/* ---------- instanced forest ---------- */
function scatter(geos, mat, items, shadow) {
  const CH = 9, E0 = -12, span = WM + 24, B = {};
  for (const it of items) { const k = it.t + ':' + clamp(Math.floor((it.x - E0) / span * CH), 0, CH - 1) + ':' + clamp(Math.floor((it.z - E0) / span * CH), 0, CH - 1); (B[k] || (B[k] = [])).push(it); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  for (const k in B) {
    const arr = B[k], geo = geos[arr[0].t].clone(), im = new THREE.InstancedMesh(geo, mat, arr.length);
    let cx = 0, cz = 0; for (const it of arr) { cx += it.x; cz += it.z; } cx /= arr.length; cz /= arr.length; let rad = 0;
    arr.forEach((it, i) => {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e); m4.compose(p.set(it.x, it.y, it.z), q, s.set(it.s * (it.sx || 1), it.s * (it.sy || 1), it.s * (it.sx || 1)));
      im.setMatrixAt(i, m4); col.copy(lin(it.c)).multiplyScalar(it.b || 1); im.setColorAt(i, col);
      rad = Math.max(rad, Math.hypot(it.x - cx, it.z - cz));
    });
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 1.5, cz), rad + 2.4);
    im.castShadow = !!shadow; im.receiveShadow = true; im.matrixAutoUpdate = false; im.frustumCulled = true; WORLD.group.add(im);
  }
}
function deadTrees() {       // two bare trees, all limbs, for the woods of Wave Defense: as tall as the green ones (about 1), so they stand where those did
  const bark = '#ffffff', tip = '#b9b2b0';
  const limb = (pb, x, y, z, az, th, L, r) => { const dx = Math.sin(th) * Math.cos(az), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(az); pb.cyl(r * 0.3, r, L, bark, { x: x + dx * L / 2, y: y + dy * L / 2, z: z + dz * L / 2, rz: -th * Math.cos(az), rx: th * Math.sin(az), c2: tip, sh: 0.6 }, 4); return [x + dx * L, y + dy * L, z + dz * L]; };
  const make = seed => {
    const pb = new PB(); let p = limb(pb, 0, 0, 0, seed, 0.1, 0.42, 0.075); p = limb(pb, p[0], p[1] - 0.03, p[2], seed + 2.4, 0.22, 0.34, 0.052);
    for (let i = 0; i < 5; i++) { const az = seed + i * 1.257 + hash2(i, seed, 3) * 0.6, y = 0.36 + i * 0.075, q = limb(pb, p[0] * (y / 0.8), y, p[2] * (y / 0.8), az, 0.85 - i * 0.09, 0.3 + hash2(i, seed, 5) * 0.12, 0.03); limb(pb, q[0], q[1], q[2], az + 0.7, 0.35, 0.2, 0.014); limb(pb, q[0], q[1], q[2], az - 0.6, 1.0, 0.17, 0.012); }
    limb(pb, p[0], p[1] - 0.02, p[2], seed + 1, 0.3, 0.3, 0.028); return pb.geo();
  };
  return { dA: make(1), dB: make(4) };
}
function buildForest() {
  const leaf = '#f4fbef', leaf2 = '#d9ead2', bark = '#8a6a48';
  const tA = new PB().cyl(0.04, 0.07, 0.5, bark, { y: 0.25 }, 6)
    .ico(0.3, leaf, { y: 0.66, sh: 0.55 }).ico(0.22, leaf2, { x: 0.17, y: 0.55, z: 0.1, sh: 0.55 }).ico(0.2, leaf2, { x: -0.16, y: 0.58, z: -0.07, sh: 0.55 }).ico(0.17, leaf, { x: 0.02, y: 0.9, z: -0.03, sh: 0.6 }).ico(0.16, leaf2, { x: -0.04, y: 0.6, z: 0.2, sh: 0.55 }).geo();
  const tB = new PB().cyl(0.035, 0.06, 0.3, bark, { y: 0.15 }, 6)
    .cone(0.3, 0.42, leaf2, { y: 0.42, sh: 0.5, flat: true }, 7).cone(0.23, 0.38, leaf, { y: 0.67, sh: 0.55, flat: true }, 7).cone(0.15, 0.34, leaf, { y: 0.9, sh: 0.6, flat: true }, 6).geo();
  const tC = new PB().ico(0.3, leaf2, { y: 0.2, sy: 0.75, sh: 0.5 }).ico(0.22, leaf, { x: 0.2, y: 0.17, z: 0.12, sy: 0.8, sh: 0.5 }).ico(0.2, leaf, { x: -0.17, y: 0.16, z: -0.1, sy: 0.8, sh: 0.5 }).geo();
  const rk = new PB().dod(0.3, '#ffffff', { y: 0.12, sy: 0.7, sh: 0.6 }).dod(0.17, '#e9e9e9', { x: 0.24, y: 0.07, z: 0.1, sy: 0.7, sh: 0.6 }).geo();
  const gl = WORLD.gloom, dead = gl ? deadTrees() : null, trees = [], rocks = [], E0 = -11, E1 = WM + 11, step = 1.3;
  const blueG = gl ? ['#47705a', '#4f7860', '#406468', '#5c7455'] : ['#3fa257', '#2f9468', '#4bb061', '#2c8a72'], redG = gl ? ['#6a6a54', '#7a6450', '#8a4c42', '#5c5670', '#6e7058', '#94483e'] : ['#86ad42', '#a2b548', '#d98c3c', '#c4623c', '#e3bd4e', '#7ba03e'];
  for (let gz = 0; E0 + gz * step < E1; gz++) for (let gx = 0; E0 + gx * step < E1; gx++) {
    const x = E0 + (gx + 0.15 + 0.7 * hash2(gx, gz, 21)) * step, z = E0 + (gz + 0.15 + 0.7 * hash2(gx, gz, 22)) * step, sx = x / S3, sy = z / S3;
    const inside = sx > 0 && sy > 0 && sx < W && sy < W, sd = inside ? sdWalk(sx, sy) : 500;
    if (sd < 64) continue;
    if (!inside && hash2(gx, gz, 27) < 0.5) continue;
    let dN = 6; for (let d = 0.3; d < 6; d += 0.3) { const yy = sy - d / S3; if (yy > 0 && yy < W && sx > 0 && sx < W && sdWalk(sx, yy) < 0) { dN = d; break; } }
    const out = Math.max(-x, x - WM, z - WM, 0), y = hAt(x, z), cap = Math.min(dN * 1.3 - 0.2 - y, inside || z < 0 ? 9 : 0.5 + out * 0.85), v = hash2(gx, gz, 23), v2 = hash2(gx, gz, 24), v3 = hash2(gx, gz, 25);
    const side = smooth(((x - z) / WM + 0.28) / 0.56), fam = hash2(gx, gz, 26) < side ? redG : blueG, c = fam[Math.floor(v3 * fam.length) % fam.length], b = 0.82 + v2 * 0.3;
    if (v < 0.09 || (sd < 95 && v < 0.2)) { rocks.push({ t: 'rk', x, y: y - 0.03, z, ry: v2 * TAU, s: 0.7 + v3 * 1.3, sy: 0.7 + v2 * 0.6, c: gl ? (v3 > 0.5 ? '#80828a' : '#686a72') : v3 > 0.5 ? '#9a917f' : '#7f786c', b }); continue; }
    if (cap < 0.5) { if (v > 0.55) trees.push({ t: 'tC', x, y, z, ry: v2 * TAU, s: 0.7 + v3 * 0.5, c, b }); continue; }
    const want = inside ? 1.15 + v2 * 1.25 : 3.0 + v2 * 2.4, h = Math.min(cap, want);
    if (h < 1.05) { trees.push({ t: 'tC', x, y, z, ry: v2 * TAU, s: 0.9 + h * 0.8, c, b }); continue; }
    if (gl && v < 0.62 && v2 < 0.72) { trees.push({ t: v3 > 0.5 ? 'dA' : 'dB', x, y: y - 0.04, z, ry: v2 * 7 * TAU, rx: (v3 - 0.5) * 0.22, s: h * 1.06, c: v2 > 0.4 ? '#978d84' : '#807f8a', b }); continue; }       // most of what stood here is dead
    trees.push({ t: v > 0.62 ? 'tB' : 'tA', x, y: y - 0.04, z, ry: v2 * TAU, s: h, sx: (0.85 + v3 * 0.35) * (inside ? 1 : 1.35), c, b });
  }
  const tm = new THREE.MeshLambertMaterial({ vertexColors: true }); tm.onBeforeCompile = swayInject(0.035, 0.3);
  scatter(Object.assign({ tA, tB, tC }, dead), tm, trees, true);
  scatter({ rk }, GX.mat.vcFlat, rocks, true);
}

/* ---------- hideable tall grass ---------- */
function buildBushes() {
  GX.mat.grass = new THREE.MeshLambertMaterial({ vertexColors: true }); GX.mat.grass.onBeforeCompile = swayInject(0.11, 0.0);       // the grass never changes: whoever stands in it does (heroBush)
  const gc = WORLD.gloom ? ['#2f5340', '#2a483e', '#9aac84', '#7c9078'] : ['#2f8a45', '#2a7a40', '#a6e070', '#86cf62'];
  MAP.bushes.forEach((b, bi) => {
    const pb = new PB(), n = Math.round(52 + b.r * 0.2), R = b.r * S3;
    for (let i = 0; i < n; i++) {
      const a = hash2(bi, i, 5) * TAU, d = Math.sqrt(hash2(bi, i, 6)) * R * 0.97, h = 0.55 + hash2(bi, i, 7) * 0.45, v = hash2(bi, i, 8);
      pb.cone(0.085 + v * 0.05, h, v > 0.6 ? gc[0] : gc[1], { x: Math.cos(a) * d, y: h / 2, z: Math.sin(a) * d, rx: (hash2(bi, i, 9) - .5) * 0.4, rz: (hash2(bi, i, 10) - .5) * 0.4, ry: v * 3, c2: v > 0.5 ? gc[2] : gc[3], sh: 0.75, flat: true }, 4);
    }
    const m = pb.mesh(GX.mat.grass, false); m.position.set(b.x * S3, 0, b.y * S3); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); WORLD.group.add(m); WORLD.bushes[bi] = m;
  });
}

/* ---------- base decor: fountains and obelisks ---------- */
function buildDecor() {
  const ob = new PB().box(0.5, 0.16, 0.5, '#7b838c', { y: 0.08 }).cyl(0.13, 0.2, 1.7, '#9aa3ad', { y: 1.0, c2: '#c3cad2' }, 4).box(0.36, 0.1, 0.36, '#6c747d', { y: 1.88 }).geo();
  const SG = WORLD.sideG = new THREE.Group(); WORLD.group.add(SG);       // everything here wears a team's colour (see worldSide)
  for (const T of [BLUE, RED]) {
    const hex = teamHex(T), base = MAP.circles.find(c => c.kind === 'base' && c.team === T), sp = MAP.spawn[T];
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, x = base.x + Math.cos(a) * 668, y = base.y + Math.sin(a) * 668;
      if (x < 0 || y < 0 || x > W || y > W || sdWalk(x, y) < 50) continue;
      const m = new THREE.Mesh(ob, GX.mat.vc); m.position.set(x * S3, hAt(x * S3, y * S3) - 0.05, y * S3); m.rotation.y = a; m.castShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); SG.add(m);
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat(shade(hex, 0.25))); cr.position.set(m.position.x, m.position.y + 2.25, m.position.z); cr.scale.y = 1.7; cr.matrixAutoUpdate = false; cr.updateMatrix(); SG.add(cr);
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
function xmasCane(pb, X, Z, ry, k) {
  const Y = hAt(X, Z) - 0.03, r = 0.06 * k;
  for (let i = 0; i < 6; i++) pb.cyl(r, r, 0.17 * k, i & 1 ? '#f4f1ea' : '#d8343a', { x: X, y: Y + (0.085 + i * 0.17) * k, z: Z, sh: 1 }, 7);
  pb.tor(0.15 * k, r, '#d8343a', { x: X + Math.cos(ry) * 0.15 * k, y: Y + 1.02 * k, z: Z - Math.sin(ry) * 0.15 * k, ry, c2: '#f4f1ea', sh: 1 }, 6, 10, Math.PI);
}
function xmasTree(pb, glow, X, Z, k, seed) {
  const Y = hAt(X, Z) - 0.04;
  pb.cyl(0.07 * k, 0.1 * k, 0.4 * k, '#6b4a30', { x: X, y: Y + 0.2 * k, z: Z }, 6);
  for (let t = 0; t < 3; t++) {
    const r = (0.62 - t * 0.16) * k, h = (0.75 - t * 0.08) * k, y = Y + (0.72 + t * 0.48) * k;
    pb.cone(r, h, '#1f7a44', { x: X, y, z: Z, ry: t * 0.6, c2: '#3fa257', sh: 0.6, flat: true }, 8).cone(r * 0.5, h * 0.42, '#f4f8fb', { x: X, y: y + h * 0.3, z: Z, ry: t * 0.6, sh: 0.9, flat: true }, 8);
    for (let i = 0; i < 6 - t; i++) { const a = (i / (6 - t)) * TAU + t * 0.9 + seed, rr = r * 0.78; glow.sph(0.055 * k, XMAS_COL[(i + t + (seed | 0)) % XMAS_COL.length], { x: X + Math.cos(a) * rr, y: y - h * 0.28, z: Z + Math.sin(a) * rr, sh: 0.8 }, 6, 5); }
  }
  glow.oct(0.13 * k, '#ffe27a', { x: X, y: Y + 2.2 * k, z: Z, sy: 1.5, sh: 0.9 }).oct(0.13 * k, '#ffe27a', { x: X, y: Y + 2.2 * k, z: Z, sx: 1.5, sy: 0.6, sh: 0.9 });
  const h = halo('#ffd86a', 1.3 * k, 0.55); h.position.set(X, Y + 2.2 * k, Z); WORLD.group.add(h);
  for (let i = 0; i < 3; i++) {
    const a = seed * 1.7 + i * 2.1, d = (0.62 + (i & 1) * 0.14) * k, w = (0.2 + i * 0.045) * k, gx = X + Math.cos(a) * d, gz = Z + Math.sin(a) * d, gy = hAt(gx, gz), c = ['#d8343a', '#2f7fd0', '#3fa257'][(i + (seed | 0)) % 3];
    pb.box(w, w * 0.8, w, c, { x: gx, y: gy + w * 0.4, z: gz, ry: a }).box(w * 1.04, w * 0.82, w * 0.2, '#ffd35a', { x: gx, y: gy + w * 0.4, z: gz, ry: a }).box(w * 0.2, w * 0.82, w * 1.04, '#ffd35a', { x: gx, y: gy + w * 0.4, z: gz, ry: a });
  }
}
function buildProps() {
  // lanterns along the lanes, glowing shard clusters around the two river pits
  const posts = new PB(), glow = new PB(), gl = WORLD.gloom; if (gl) gloomProps(posts, glow);
  for (const lane of LANE_NAMES) {
    const co = MAP.corridors.find(c => c.pts === MAP.lanes[lane]); if (!co) continue; const path = LANE_PATH[BLUE][lane], hw = co.w / 2; let side = 1;
    for (let s = 520; s < path.len - 520; s += 610) {
      const p = pointAlong(path, s), q = pointAlong(path, s + 20), nx = -(q.y - p.y) / 20, ny = (q.x - p.x) / 20; side = -side;
      const x = p.x + nx * side * (hw + 54), y = p.y + ny * side * (hw + 54);
      if (sdWalk(x, y) < 38 || MAP.turrets.some(t => hyp(t.x - x, t.y - y) < 340)) continue;
      const X = x * S3, Z = y * S3, Y = hAt(X, Z);
      if (gl && s > path.len * 0.42) { deadLamp(posts, X, Y, Z, s); continue; }       // Wave Defense: past the river nobody lights them any more
      posts.cyl(0.04, 0.06, 1.15, '#3d444b', { x: X, y: Y + 0.55, z: Z }, 5).box(0.22, 0.05, 0.22, '#3d444b', { x: X, y: Y + 1.14, z: Z }).cone(0.16, 0.16, '#2c3238', { x: X, y: Y + 1.52, z: Z, flat: true }, 4);
      glow.oct(0.1, '#ffe7ad', { x: X, y: Y + 1.31, z: Z, sy: 1.3, sh: 0.85 });
      const h = halo('#ffc866', 1.5, 0.5); h.position.set(X, Y + 1.31, Z); WORLD.group.add(h);
      if (FESTIVE && !gl) {       // the season: a wreath with a bow on every lantern and a candy cane beside it; between two lanterns, on whichever side has room, a dressed tree with presents under it
        posts.tor(0.24, 0.07, '#2f8a45', { x: X, y: Y + 0.82, z: Z + 0.09, c2: '#4bb061' }, 5, 10).box(0.2, 0.1, 0.06, '#d8343a', { x: X, y: Y + 0.58, z: Z + 0.15 });
        for (let i = 0; i < 5; i++) glow.sph(0.04, i & 1 ? '#ffd35a' : '#ff5a5a', { x: X + Math.cos(i * 1.26 + 0.6) * 0.24, y: Y + 0.82 + Math.sin(i * 1.26 + 0.6) * 0.24, z: Z + 0.17 }, 5, 4);
        xmasCane(posts, (x + nx * side * 16 + (q.x - p.x) * 1.9) * S3, (y + ny * side * 16 + (q.y - p.y) * 1.9) * S3, s * 0.7, 1.1);
        const m = pointAlong(path, s + 305);
        for (const sd of [side, -side]) { const tx = m.x + nx * sd * (hw + 70), ty = m.y + ny * sd * (hw + 70); if (sdWalk(tx, ty) >= 52 && !MAP.turrets.some(t => hyp(t.x - tx, t.y - ty) < 300)) { xmasTree(posts, glow, tx * S3, ty * S3, 1.05 + hash2(s, 3, 71) * 0.35, s); break; } }
      }
    }
  }
  for (const [pit, hex] of MAPS.brawl ? [] : [[MAP.turtle, '#8fe6d6'], [MAP.lord, '#c58aff']]) for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + 0.2, x = pit.x + Math.cos(a) * 470, y = pit.y + Math.sin(a) * 470;
    if (sdWalk(x, y) < 55) continue;
    const X = x * S3, Z = y * S3, Y = hAt(X, Z) - 0.05, k = 0.8 + hash2(i, 3, 91) * 0.6;
    glow.oct(0.16 * k, shade(hex, -0.25), { x: X, y: Y + 0.3 * k, z: Z, sy: 2.4, rz: 0.15, c2: shade(hex, 0.45), sh: 0.7 }).oct(0.11 * k, shade(hex, -0.3), { x: X + 0.2, y: Y + 0.18 * k, z: Z + 0.08, sy: 2.0, rz: -0.5, c2: shade(hex, 0.3), sh: 0.7 }).oct(0.09 * k, shade(hex, -0.3), { x: X - 0.17, y: Y + 0.15 * k, z: Z - 0.1, sy: 2.0, rz: 0.6, c2: shade(hex, 0.3), sh: 0.7 });
    const h = halo(hex, 1.6 * k, 0.4); h.position.set(X, Y + 0.4, Z); WORLD.group.add(h);
  }
  if (FESTIVE && !gl) {       // a great tree beside each river pit
    for (const pit of MAPS.brawl ? [] : [MAP.turtle, MAP.lord]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 1.1, x = pit.x + Math.cos(a) * 560, y = pit.y + Math.sin(a) * 560; if (sdWalk(x, y) >= 60) { xmasTree(posts, glow, x * S3, y * S3, 1.8, i + 40); break; } }
  }
  const pm = posts.mesh(GX.mat.vc); pm.matrixAutoUpdate = false; WORLD.group.add(pm);
  const gm = new THREE.Mesh(glow.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); gm.matrixAutoUpdate = false; WORLD.group.add(gm);
}
function buildWorld(texSize) {
  WORLD.tsize = texSize; WORLD.key = MAPS.key; WORLD.half = worldHalf(); WORLD.far = MAPS.remade || MAPS.yards ? worldFar() : null; WORLD.loops = {};       // (which layout it is built for: worldSide)
  WORLD.group = new THREE.Group(); GX.scene.add(WORLD.group);
  buildTerrain(texSize); buildWater(); buildForest(); buildBushes(); buildDecor(); buildProps(); if (WORLD.gloom) gloomBuild();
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
  day: { sky: '#dfeaff', ground: '#6c8a5c', hemi: 0.63, sun: '#fff0d2', sunK: 0.98, clear: '#1e4a30', sat: 1.12, con: 0.26, vig: 0.26, cool: [0.95, 0.98, 1.06], warm: [1.04, 1.01, 0.96] },
  gloom: { sky: '#cfdaee', ground: '#6a7068', hemi: 0.74, sun: '#e6e8ea', sunK: 1.0, clear: '#18221f', sat: 0.98, con: 0.22, vig: 0.3, cool: [0.94, 0.98, 1.06], warm: [1.02, 1.0, 0.98] },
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
  pb.cyl(0.035, 0.06, 1.1, '#2a2d33', { x: X + dx * 0.5, y: Y + dy * 0.5, z: Z, rz }, 5).box(0.22, 0.05, 0.22, '#2a2d33', { x: X + dx * 1.08, y: Y + dy * 1.08, z: Z, rz }).cone(0.16, 0.16, '#1d2025', { x: X + dx * 1.34, y: Y + dy * 1.34, z: Z, rz, flat: true }, 4);
}
function gloomProps(pb, glow) {       // on the rock beside the ways: graves, ribs and eggs
  const bone = '#a49c88', D = 250, m = Math.ceil(W / D);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = (i + hash2(i, j, 341)) * D, y = (j + hash2(i, j, 342)) * D, v = hash2(i, j, 343), a = hash2(i, j, 344) * TAU, sd = sdWalk(x, y); if (x < 90 || y < 90 || x > W - 90 || y > W - 90 || sd < 50 || sd > 105 || sdWalk(x, y + 130) > 0 && v < 0.5) continue;
    const X = x * S3, Z = y * S3, Y = hAt(X, Z) - 0.05;
    if (v < 0.3) { for (let q = 0; q < 2 + (v * 20 & 1); q++) { const gx = X + q * 0.42 - 0.3, gz = Z + (q & 1) * 0.16, h = 0.42 + hash2(i, q, 345) * 0.2, rz = (hash2(j, q, 346) - 0.5) * 0.5; pb.box(0.26, h, 0.08, '#5b5f69', { x: gx, y: hAt(gx, gz) + h / 2 - 0.05, z: gz, rz, c2: '#7a7f8a' }).cyl(0.13, 0.13, 0.08, '#767b86', { x: gx - Math.sin(rz) * h * 0.5, y: hAt(gx, gz) + h - 0.06, z: gz, rx: Math.PI / 2 }, 10); } }
    else if (v < 0.56) {       // what is left of something large
      const c = Math.cos(a), s = Math.sin(a); for (let q = 0; q < 5; q++) { const d = (q - 2) * 0.24, r = 0.36 - Math.abs(q - 1.6) * 0.05; pb.tor(r, 0.03, bone, { x: X + c * d, y: Y + 0.02, z: Z - s * d, ry: a + Math.PI / 2, c2: '#c8c0aa', sh: 0.7 }, 4, 9, Math.PI * 0.86); }
      pb.ico(0.17, bone, { x: X + c * 0.85, y: Y + 0.14, z: Z - s * 0.85, sh: 0.7 }).cone(0.05, 0.26, bone, { x: X + c * 0.85, y: Y + 0.32, z: Z - s * 0.85 + 0.1, rx: 0.6 }, 5).cone(0.05, 0.26, bone, { x: X + c * 0.85, y: Y + 0.32, z: Z - s * 0.85 - 0.1, rx: -0.6 }, 5);
    } else if (v < 0.78) {       // a clutch of eggs
      const col = v < 0.68 ? ['#3b5a34', '#a6e06a', '#a9ff6a'] : ['#4a2f5c', '#c98af0', '#c07cff'];
      for (let q = 0; q < 5; q++) { const b = q * 1.26 + a, d = q ? 0.24 : 0, k = 0.13 + hash2(i + q, j, 347) * 0.07; glow.sph(k, col[0], { x: X + Math.cos(b) * d, y: Y + k * 1.1, z: Z + Math.sin(b) * d, sy: 1.45, c2: col[1], sh: 0.75 }, 8, 6); }
      const h = halo(col[2], 1.3, 0.34); h.position.set(X, Y + 0.35, Z); WORLD.group.add(h);
    } else pb.cone(0.13, 0.95, '#1c1622', { x: X, y: Y + 0.42, z: Z, rz: 0.3 * Math.cos(a), rx: 0.3 * Math.sin(a), c2: '#4a3a58', flat: true }, 5).cone(0.09, 0.62, '#1c1622', { x: X + 0.2, y: Y + 0.26, z: Z + 0.05, rz: -0.5, c2: '#4a3a58', flat: true }, 5).cone(0.08, 0.5, '#1c1622', { x: X - 0.18, y: Y + 0.2, z: Z + 0.08, rz: 0.6, c2: '#4a3a58', flat: true }, 5);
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
  const body = new PB().ico(0.2, '#17141d', { y: 0.17, z: -0.1, sy: 0.75, sz: 1.3 }).ico(0.13, '#1f1a28', { y: 0.17, z: 0.17 });
  for (const s of [-1, 1]) for (let q = 0; q < 3; q++) body.cone(0.028, 0.34, '#120f17', { x: s * 0.24, y: 0.15, z: (q - 1) * 0.17, rz: s * 0.95, rx: (q - 1) * 0.35 }, 4).cone(0.02, 0.26, '#120f17', { x: s * 0.38, y: 0.1, z: (q - 1) * 0.23, rz: s * 2.7 }, 4);
  const be = new PB().oct(0.035, '#ffffff', { x: -0.06, y: 0.21, z: 0.28 }).oct(0.035, '#ffffff', { x: 0.06, y: 0.21, z: 0.28 });
  GLM.eyes = eyes; GLM.bugs = bugs; GLM.eM = inst(eg().geo(), lit, eyes); GLM.bM = inst(body.geo(), dark, bugs); GLM.bE = inst(be.geo(), lit, bugs);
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
