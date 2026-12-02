/* ============================================================
   map geometry, collision grid, navigation
   Blue base bottom-left, red base top-right. Three lanes, a river
   on the opposite diagonal, four jungle triangles.
   ============================================================ */
const mirM = p => [W - p[1], W - p[0]];   // reflect across the mid lane
const mirP = p => [W - p[0], W - p[1]];   // rotate 180° about the centre (blue <-> red)

const MAP = (() => {
  const corridors = [];  // {pts, w, kind}
  const circles = [];    // {x,y,r,kind,team}
  const bushes = [];     // {x,y,r}
  const camps = [];      // {x,y,type,side}
  // The layout is drawn on a 5120 sheet and blown up to the world (K), so every route keeps its place while the ground gets roomier;
  // widths and radii below are in world units.
  const K = W / 5120, P = p => [p[0] * K, p[1] * K];
  const LANE_W = 580, MID_W = 620, RIVER_W = 540, PATH_W = 340;
  const C0 = P([700, 4420]), C1 = mirP(C0);
  const S0 = P([330, 4790]), S1 = mirP(S0);

  const top = [[700, 4420], [620, 3900], [620, 820], [820, 620], [3900, 620], [4420, 700]].map(P);
  const bot = top.map(mirM);
  const mid = [[700, 4420], [4420, 700]].map(P);
  corridors.push({ pts: top, w: LANE_W, kind: 'lane' }, { pts: bot, w: LANE_W, kind: 'lane' }, { pts: mid, w: MID_W, kind: 'lane' });
  corridors.push({ pts: [[780, 780], [4340, 4340]].map(P), w: RIVER_W, kind: 'river' });
  const B0 = P([600, 4520]), PT = P([1650, 1650]);
  circles.push({ x: B0[0], y: B0[1], r: 810, kind: 'base', team: BLUE }, { x: W - B0[0], y: W - B0[1], r: 810, kind: 'base', team: RED });
  circles.push({ x: PT[0], y: PT[1], r: 450, kind: 'pit' }, { x: W - PT[0], y: W - PT[1], r: 450, kind: 'pit' });

  // West jungle triangle (blue side, between top lane, river and mid lane), mirrored three times.
  const wPaths = [
    [[620, 2560], [1300, 2560]],
    [[1300, 2560], [1960, 1960]],
    [[1300, 2560], [1930, 3190]],
    [[620, 1500], [1090, 1750], [1300, 2560]],
    [[620, 3620], [1090, 3370], [1300, 2560]],
    [[1300, 2560], [1850, 2560], [2340, 2560]],     // through the den to the middle of the map
  ];
  const wCamps = [
    { p: [1300, 2560], r: 330, type: 'buff' },
    { p: [1090, 1750], r: 255, type: 'small' },
    { p: [1090, 3370], r: 255, type: 'small' },
    { p: [1850, 2560], r: 250, type: 'warden' },
  ];
  const wBush = [[455, 2250, 105], [1620, 2260, 100], [1605, 2875, 100], [850, 3500, 95], [850, 1620, 95], [1644, 3264, 95], [2150, 2330, 95], [560, 1180, 100], [2120, 2560, 80], [1575, 2560, 70]];
  const tris = [
    { f: p => p, side: BLUE, buff: 'azure' },
    { f: mirM, side: BLUE, buff: 'crimson' },
    { f: p => mirP(mirM(p)), side: RED, buff: 'crimson' },
    { f: mirP, side: RED, buff: 'azure' },
  ];
  for (const t of tris) {
    for (const path of wPaths) corridors.push({ pts: path.map(q => t.f(P(q))), w: PATH_W, kind: 'path' });
    for (const c of wCamps) {
      const p = t.f(P(c.p));
      circles.push({ x: p[0], y: p[1], r: c.r, kind: 'camp' });
      camps.push({ x: p[0], y: p[1], type: c.type === 'buff' ? t.buff : c.type, side: t.side });
    }
    for (const b of wBush) { const p = t.f(P([b[0], b[1]])); bushes.push({ x: p[0], y: p[1], r: b[2] * 1.3 }); }
  }
  // two skitters live in the river itself, half way between each pit and the middle: nobody's jungle
  for (const q of [P([2190, 2190]), mirP(P([2190, 2190]))]) camps.push({ x: q[0], y: q[1], type: 'skitter', side: NEUTRAL });

  // turrets: tier 1 = outer, 3 = closest to the crystal
  const tw = [];
  const blueT = {
    top: [[690, 1620], [690, 2620], [690, 3530]].map(P),       // about 1,230 and 1,350 apart: no turret can cover for its neighbour
    mid: [[2115, 3105], [1705, 3515], [1294, 3926]].map(P),   // 785 apart, and the middle of mid is still well outside both outer turrets
  };
  blueT.bot = blueT.top.map(mirM);
  for (const lane of ['top', 'mid', 'bot']) blueT[lane].forEach((p, i) => {
    tw.push({ x: p[0], y: p[1], team: BLUE, lane, tier: i + 1 });
    const q = mirP(p);
    // 180° rotation maps blue top lane onto red bot lane (same physical lane names are kept per path)
    tw.push({ x: q[0], y: q[1], team: RED, lane: lane === 'top' ? 'bot' : lane === 'bot' ? 'top' : 'mid', tier: i + 1 });
  });

  return {
    corridors, circles, bushes, camps, turrets: tw,
    crystal: [{ x: C0[0], y: C0[1] }, { x: C1[0], y: C1[1] }],
    spawn: [{ x: S0[0], y: S0[1] }, { x: S1[0], y: S1[1] }],
    lanes: { top, mid, bot },
    turtle: { x: PT[0], y: PT[1] }, lord: { x: W - PT[0], y: W - PT[1] },
    bounds: [70, W - 70],
  };
})();

/* ---------- geometry helpers ---------- */
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  return hyp(px - ax - dx * t, py - ay - dy * t);
}
function polyDist(px, py, pts) {
  let m = 1e9;
  for (let i = 0; i < pts.length - 1; i++) { const d = segDist(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); if (d < m) m = d; }
  return m;
}
// lane paths with cumulative lengths, per team direction
function makePath(pts) {
  const p = pts.map(q => ({ x: q[0], y: q[1] })); const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + dist(p[i], p[i - 1]));
  return { p, cum, len: cum[cum.length - 1] };
}
const LANE_NAMES = ['top', 'mid', 'bot'];
const LANE_PATH = [{}, {}];
for (const n of LANE_NAMES) { LANE_PATH[BLUE][n] = makePath(MAP.lanes[n]); LANE_PATH[RED][n] = makePath(MAP.lanes[n].slice().reverse()); }
function progOf(path, x, y) {
  let best = 1e18, prog = 0;
  for (let i = 0; i < path.p.length - 1; i++) {
    const a = path.p[i], b = path.p[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    let t = ((x - a.x) * dx + (y - a.y) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - a.x - dx * t, ey = y - a.y - dy * t, d = ex * ex + ey * ey;       // (written out: a square by multiplication is the same in every browser)
    if (d < best) { best = d; prog = path.cum[i] + Math.sqrt(l2) * t; }
  }
  return prog;
}
function pointAlong(path, s) {
  s = clamp(s, 0, path.len);
  for (let i = 0; i < path.p.length - 1; i++) {
    if (s <= path.cum[i + 1]) { const t = (s - path.cum[i]) / (path.cum[i + 1] - path.cum[i]); return { x: lerp(path.p[i].x, path.p[i + 1].x, t), y: lerp(path.p[i].y, path.p[i + 1].y, t) }; }
  }
  const e = path.p[path.p.length - 1]; return { x: e.x, y: e.y };
}

/* ---------- collision: a distance field over a 16u grid ----------
   sdg holds, at every cell centre, the distance to the edge of the walkable ground (positive inside, clamped to ±SDC).
   It is read bilinearly, so walls are smooth at any angle and movement can slide along them instead of catching on grid steps. */
const FC = 16, FN = W / FC, SDC = 96;
const fine = new Uint8Array(FN * FN), sdg = new Float32Array(FN * FN).fill(-SDC);
(() => {
  const SH = 16; // keep unit centres a little off the cliff edges
  const stamp = (x0, y0, x1, y1, f) => {       // raise the field inside a box of cells
    const i0 = Math.max(0, Math.floor(x0 / FC)), i1 = Math.min(FN - 1, Math.floor(x1 / FC)), j0 = Math.max(0, Math.floor(y0 / FC)), j1 = Math.min(FN - 1, Math.floor(y1 / FC));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = f(i * FC + FC / 2, j * FC + FC / 2), k = j * FN + i; if (d > sdg[k]) sdg[k] = d; }
  };
  for (const c of MAP.circles) { const R = c.r - SH, m = R + SDC; stamp(c.x - m, c.y - m, c.x + m, c.y + m, (x, y) => R - hyp(x - c.x, y - c.y)); }
  for (const c of MAP.corridors) {
    const R = c.w / 2 - SH, m = R + SDC;
    for (let q = 0; q < c.pts.length - 1; q++) {
      const a = c.pts[q], b = c.pts[q + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = hyp(dx, dy), f = (x, y) => R - segDist(x, y, a[0], a[1], b[0], b[1]);
      if (Math.abs(dy) * 4 < len) { stamp(Math.min(a[0], b[0]) - m, Math.min(a[1], b[1]) - m, Math.max(a[0], b[0]) + m, Math.max(a[1], b[1]) + m, f); continue; }      // nearly level: its bounding box is tight already
      const hw = m * len / Math.abs(dy), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m) / FC)), j1 = Math.min(FN - 1, Math.floor((Math.max(a[1], b[1]) + m) / FC));
      for (let j = j0; j <= j1; j++) { const y = j * FC + FC / 2, xc = a[0] + dx * clamp((y - a[1]) / dy, 0, 1); stamp(xc - hw, y, xc + hw, y, f); }      // slanted: only the band of cells beside it
    }
  }
  const B0 = MAP.bounds[0], B1 = MAP.bounds[1];
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
    const x = i * FC + FC / 2, y = j * FC + FC / 2, k = j * FN + i;
    const d = Math.max(-SDC, Math.min(sdg[k], SDC, x - B0, y - B0, B1 - x, B1 - y)); sdg[k] = d; if (d > 0) fine[k] = 1;
  }
})();
/* Turrets and crystals guard the road, not the woods: laneSd is how far inside lane or base ground a point is (negative off it).
   Jungle paths, camps, the river and the pits are all off it, so nobody roaming the jungle is ever shot at. */
function laneSd(x, y) {
  let m = -1e9;
  for (const c of MAP.corridors) if (c.kind === 'lane') { const d = c.w / 2 - polyDist(x, y, c.pts); if (d > m) m = d; }
  for (const c of MAP.circles) if (c.kind === 'base') { const d = c.r - hyp(x - c.x, y - c.y); if (d > m) m = d; }
  return m;
}
let _sgx = 0, _sgy = 0, _wx = 0, _wy = 0;
function sdAt(x, y) {       // distance to the nearest wall at any point; leaves the field's gradient in _sgx, _sgy
  const fx = x / FC - 0.5, fy = y / FC - 0.5, i = Math.floor(fx), j = Math.floor(fy);
  if (!(i >= 0 && j >= 0 && i < FN - 1 && j < FN - 1)) { _sgx = _sgy = 0; return -SDC; }
  const tx = fx - i, ty = fy - j, k = j * FN + i, a = sdg[k], b = sdg[k + 1], c = sdg[k + FN], d = sdg[k + FN + 1];
  _sgx = ((b - a) * (1 - ty) + (d - c) * ty) / FC; _sgy = ((c - a) * (1 - tx) + (d - b) * tx) / FC;
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
}
function walkable(x, y) { return sdAt(x, y) > 0; }
/* Move a point by (mx,my) without leaving the walkable ground: whatever would enter a wall is turned along it.
   `assist` (0..1) is the least share of the step kept when sliding, so brushing a wall at a steep angle never feels sticky;
   pushing almost straight in still stops. The result is left in _wx, _wy; returns false if the point cannot move. */
function wallSlide(x, y, mx, my, assist) {
  let nx = x + mx, ny = y + my, s = sdAt(nx, ny), gx = 0, gy = 0, hit = false;
  for (let it = 0; it < 4 && s < 0.5; it++) {
    const g2 = _sgx * _sgx + _sgy * _sgy; if (g2 < 1e-8) return false;
    const k = (0.75 - s) / g2; gx = _sgx; gy = _sgy; nx += gx * k; ny += gy * k; hit = true; s = sdAt(nx, ny);
  }
  if (s < 0) return false;
  if (hit && assist) {
    const gl = hyp(gx, gy), tx = -gy / gl, ty = gx / gl, m = hyp(mx, my) || 1, along = (mx * tx + my * ty) / m;
    if (Math.abs(along) > 0.12 && Math.abs(along) < assist) {
      const want = (along < 0 ? -assist : assist) * m; let px = x + tx * want, py = y + ty * want, ps = sdAt(px, py);
      for (let it = 0; it < 3 && ps < 0.5; it++) { const g2 = _sgx * _sgx + _sgy * _sgy; if (g2 < 1e-8) break; const k = (0.75 - ps) / g2; px += _sgx * k; py += _sgy * k; ps = sdAt(px, py); }
      if (ps >= 0 && (px - x) * mx + (py - y) * my > 0) { nx = px; ny = py; }
    }
  }
  _wx = nx; _wy = ny;
  return (nx - x) * (nx - x) + (ny - y) * (ny - y) > 1e-6;
}
function nearestWalkable(x, y) {
  if (walkable(x, y)) return { x, y };
  for (let r = FC; r < 700; r += FC) for (let a = 0; a < 16; a++) {
    const nx = x + fcos(a * TAU / 16) * r, ny = y + fsin(a * TAU / 16) * r;
    if (walkable(nx, ny)) return { x: nx, y: ny };
  }
  return { x: W / 2, y: W / 2 };
}
// walk back from (x1,y1) toward (x0,y0) until a walkable spot is found
function clampWalk(x0, y0, x1, y1) {
  if (walkable(x1, y1)) return { x: x1, y: y1 };
  const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 12);
  for (let i = n - 1; i >= 0; i--) { const t = i / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t); if (walkable(x, y)) return { x, y }; }
  return nearestWalkable(x0, y0);
}
/* Can the straight line be walked? Marches the distance field, stepping by the room there is, so no wall is ever stepped over however
   thin (the tip of a wedge between two paths used to slip between fixed samples, and whoever trusted the line ran into it). The line
   keeps LOS_PAD clear of walls, or as much as its two ends have if they are closer than that themselves. */
const LOS_PAD = 14;
function losWalk(x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, d = hyp(dx, dy); if (d < 1) return true;
  const s0 = sdAt(x0, y0), s1 = sdAt(x1, y1); if (s0 <= 0 || s1 <= 0) return false;
  const need = Math.min(LOS_PAD, s0 * 0.5, s1 * 0.5), ux = dx / d, uy = dy / d;
  for (let t = 0; t < d;) { const s = sdAt(x0 + ux * t, y0 + uy * t); if (s < need) return false; t += Math.min(64, Math.max(3, (s - need) * 0.85)); }
  return true;
}
function bushAt(x, y) {
  const B = MAP.bushes;
  for (let i = 0; i < B.length; i++) { const b = B[i], dx = x - b.x, dy = y - b.y; if (dx * dx + dy * dy < b.r * b.r) return i; }
  return -1;
}

/* ---------- nav grid (64u) + A* ---------- */
const NC = 64, NN = W / NC;
const nav = new Uint8Array(NN * NN);
function navBuild() {       // the nav grid, from the fine one (again whenever the walls are other ones: mapSet)
  const k = NC / FC;
  for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
    let n = 0;
    for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) n += fine[(j * k + b) * FN + i * k + a];
    nav[j * NN + i] = n >= k * k - 2 ? 1 : 0;
  }
}
navBuild();
const _g = new Float32Array(NN * NN), _par = new Int32Array(NN * NN), _gen = new Uint32Array(NN * NN), _closed = new Uint32Array(NN * NN);
let _genId = 0;
function navCell(x, y) {
  let i = clamp((x / NC) | 0, 0, NN - 1), j = clamp((y / NC) | 0, 0, NN - 1);
  if (nav[j * NN + i]) return j * NN + i;
  for (let r = 1; r < 8; r++) {
    let best = -1, bd = 1e9;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NN || jj >= NN || !nav[jj * NN + ii]) continue;
      const d = hyp((ii + .5) * NC - x, (jj + .5) * NC - y); if (d < bd) { bd = d; best = jj * NN + ii; }
    }
    if (best >= 0) return best;
  }
  return -1;
}
function openCentre(x, y, to) {       // a cell centre close by that can be walked to in a straight line, best one on the way to `to`
  const ci = clamp((x / NC) | 0, 0, NN - 1), cj = clamp((y / NC) | 0, 0, NN - 1); let best = null, bd = 1e9;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= NN || j >= NN || !nav[j * NN + i]) continue;
    const cx = (i + .5) * NC, cy = (j + .5) * NC, d = hyp(cx - x, cy - y) + (to ? hyp(cx - to.x, cy - to.y) : 0);
    if (d < bd && losWalk(x, y, cx, cy)) { bd = d; best = { x: cx, y: cy }; }
  }
  return best;
}
/* Which point of a found path to walk to now. A corner is cut only once the point after it can be reached in a straight line: turning
   early by distance alone walks straight into the wall the path was going round. */
function pathStep(P, i, x, y, near) {
  while (i < P.length - 1) { const d = hyp(P[i].x - x, P[i].y - y); if (d < 10 || d < near && losWalk(x, y, P[i + 1].x, P[i + 1].y)) i++; else break; }
  return i;
}
/* cost: an optional weight per nav cell, added to the price of stepping onto it. Ground that is dear is gone round where there is a way
   round (and still crossed where there is none, or where the goal lies in it); straightening never cuts a corner through dearer ground. */
function findPath(x0, y0, x1, y1, cost) {
  const s = navCell(x0, y0), e = navCell(x1, y1);
  if (s < 0 || e < 0) return null;
  if (s === e) return [{ x: x1, y: y1 }];
  const gen = ++_genId, ex = e % NN, ey = (e / NN) | 0;
  const heap = [], hf = [];
  const push = (n, f) => { let i = heap.length; heap.push(n); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = n; hf[i] = f; };
  const pop = () => {
    const top = heap[0], ln = heap.pop(), lf = hf.pop();
    if (heap.length) { let i = 0; const n = heap.length; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; heap[i] = heap[c]; hf[i] = hf[c]; i = c; } heap[i] = ln; hf[i] = lf; }
    return top;
  };
  const cGoal = cost ? cost[e] : 0;       // ground no dearer than where the goal lies is free: walking up to a turret costs nothing extra, and the search does not flood the map looking for a way round what it has to enter anyway
  const H = (i, j) => { const dx = Math.abs(i - ex), dy = Math.abs(j - ey); return (dx + dy) + (1.4142 - 2) * Math.min(dx, dy); };
  _g[s] = 0; _gen[s] = gen; _par[s] = -1; push(s, H(s % NN, (s / NN) | 0));
  let found = false;
  while (heap.length) {
    const c = pop(); if (c === e) { found = true; break; }
    if (_closed[c] === gen) continue; _closed[c] = gen;
    const ci = c % NN, cj = (c / NN) | 0, cg = _g[c];
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue;
      const ni = ci + a, nj = cj + b; if (ni < 0 || nj < 0 || ni >= NN || nj >= NN) continue;
      const n = nj * NN + ni; if (!nav[n] || _closed[n] === gen) continue;
      if (a && b && (!nav[cj * NN + ni] || !nav[nj * NN + ci])) continue;
      const ng = cg + (a && b ? 1.4142 : 1) + (cost && cost[n] > cGoal ? cost[n] - cGoal : 0);
      if (_gen[n] !== gen || ng < _g[n]) { _g[n] = ng; _gen[n] = gen; _par[n] = c; push(n, ng + H(ni, nj)); }
    }
  }
  if (!found) return null;
  const cells = []; for (let c = e; c !== -1; c = _par[c]) cells.push(c); cells.reverse();
  const pts = cells.map(c => ({ x: (c % NN + .5) * NC, y: (((c / NN) | 0) + .5) * NC }));
  const c0 = pts[0]; pts[0] = { x: x0, y: y0 };
  if (walkable(x1, y1)) pts[pts.length - 1] = { x: x1, y: y1 };
  // string pulling
  const out = []; let i = 0;
  const cell = (x, y) => clamp((y / NC) | 0, 0, NN - 1) * NN + clamp((x / NC) | 0, 0, NN - 1);
  const clear = cost ? (ax, ay, bx, by) => {       // a straight line that is walkable and passes over nothing dearer than its two ends
    if (!losWalk(ax, ay, bx, by)) return false;
    const n = Math.ceil(hyp(bx - ax, by - ay) / 40), lim = Math.max(cost[cell(ax, ay)], cost[cell(bx, by)]) + 0.01;
    for (let q = 1; q < n; q++) if (cost[cell(ax + (bx - ax) * q / n, ay + (by - ay) * q / n)] > lim) return false;
    return true;
  } : losWalk;
  {      // the first leg has to be walkable from where the walker stands: against a wall, the next cell may well be round the corner
    let j = Math.min(pts.length - 1, 14); while (j >= 1 && !clear(x0, y0, pts[j].x, pts[j].y)) j--;
    if (j >= 1) { out.push(pts[j]); i = j; }
    else { const o = losWalk(x0, y0, c0.x, c0.y) ? c0 : openCentre(x0, y0, pts[1]); if (o) { out.push(o); pts[0] = o; } }
  }
  while (i < pts.length - 1) {
    let j = Math.min(pts.length - 1, i + 14);
    while (j > i + 1 && !clear(pts[i].x, pts[i].y, pts[j].x, pts[j].y)) j--;
    out.push(pts[j]); i = j;
  }
  return out;
}

/* ---------- the map laid out anew (Version 45, kit 36) ----------
   Everything above draws the classic layout. A layout is that one with changes, written as a string of them with ';' between
   (the "edits"; '' is the classic layout itself). Numbers are whole world units; i is the piece's place in the classic lists.
     k<i>:dx,dy,rot              base i (0 blue, 1 red) moved by so much and turned rot degrees: its ground, and its crystal and fountain about the ground's middle
     t<i>:x,y                    turret i stands there (on its road or off it)          r<i>:n      and shoots n far (250 to 900; else as far as turrets do)
     x<i>:dx,dy                  the crystal of base i stands so far (450 at the most) from where its base has it; nothing of the ground
                                 follows, and the lanes end where they ended
     c<i>:x,y                    camp i is there (and its clearing)
     p<i>:x,y                    pit i (0 the turtle's, 1 the lord's)
     g<i>:x,y,r                  tall grass i is there and that big          g<i>:x      it is gone          G:x,y,r      one more
     w<i>:dx,dy,rot,pct          wall i moved by so much, turned rot degrees about its middle and sized pct percent          w<i>:x      it is gone
     W:x,y,size,rot,kind         one more wall: kind 0 round (size its radius), 1 a block (half its side), 2 a long bar (half its length),
                                 10 + i the shape of the classic wall i (size its percent)
     O:x,y,size,rot,kind         an opening: ground of that shape, whatever was there
     l<t|m|b>:x,y x,y ...        the bends of the top, middle or bottom lane between the two crystals, from blue's end ("-": none)
   Turns are in fifteens of a degree. A lane always runs from crystal to crystal. What cannot be read is left out (MAPS.bad counts it).
   The ground. The classic ground is drawn as roads and clearings, and what is left over is wall: 24 blocks of it, and the rim round
   the whole. mapWalls0 takes their outlines off the classic collision field (the line where it is 0) and numbers the blocks by where
   they lie, top row first. As long as the edits only move turrets and grass the classic field stands as it is. Otherwise the ground
   is made again (mapField), in this order: all is ground inside the rim; the walls are taken out of it; and then the lanes, the two
   bases, the pits, the camps' clearings (a little ground about a river camp too) and the openings are ground whatever stands there. So a road cuts through a wall that is
   dragged onto it, and a base or a lane moved out into the rim has its ground. An untouched wall stands where it stood to within a
   fraction of a unit.
   MAPS: key, the edits the map stands by now; rev, counts every change of it (whoever keeps something worked out from the map
   looks at it); remade, whether the ground is from the outlines; base, the classic layout kept; w0, the classic outlines.
   Only sums, products, quotients and roots are used on the way (and sines from a table): every machine gets the same ground. */
const MAP_DAY = 'SFM1;t6:3078,3873;r6:450;t7:3834,3039;r7:450;g4:966,1398,124;g7:724,1075,130;g17:5868,6197,130;g27:1044,715,130;g34:5946,5514,124;g37:6188,5837,130;w9:138,457,0,100;w14:-138,-457,0,100';       // the layout of the day: what a match is played on that names none (a map update writes it here; this one: patch/p46z_day.py)
/* What a match is played on that names no layout. In the page: the layout of the day. A test names its own (SF_MAP, set before this
   runs; the page built for the tests names the classic one). Outside a page, where a tool or a test runs the rules alone, it is the
   classic layout unless the environment names another: what the tests know of the map stays true whatever the layout of the day. */
const MAP_NOW = typeof SF_MAP === 'string' ? SF_MAP : typeof document !== 'undefined' ? MAP_DAY : typeof process !== 'undefined' && process.env && typeof process.env.SF_MAP === 'string' ? process.env.SF_MAP : '';
const MAPS = { key: '', rev: 0, remade: false, brawl: false, bad: 0, w0: null,
  base: { bushes: MAP.bushes.map(b => [b.x, b.y, b.r]), camps: MAP.camps.map(c => [c.x, c.y]), turrets: MAP.turrets.map(t => [t.x, t.y]), crystal: MAP.crystal.map(c => [c.x, c.y]), spawn: MAP.spawn.map(c => [c.x, c.y]),
    circles: MAP.circles.map(c => [c.x, c.y]), lanes: { top: MAP.lanes.top.map(p => [p[0], p[1]]), mid: MAP.lanes.mid.map(p => [p[0], p[1]]), bot: MAP.lanes.bot.map(p => [p[0], p[1]]) }, turtle: [MAP.turtle.x, MAP.turtle.y], lord: [MAP.lord.x, MAP.lord.y],
    campCircle: MAP.camps.map(c => MAP.circles.findIndex(q => q.kind === 'camp' && q.x === c.x && q.y === c.y)), sdg: sdg.slice(), fine: fine.slice(), nav: nav.slice() } };
MAPS.arr = { corridors: MAP.corridors, circles: MAP.circles, camps: MAP.camps, turrets: MAP.turrets };       // the classic layout's own lists (a brawl's ground has others: mapBrawl)
/* The ground a brawl is played on: one lane. It is laid out along the middle lane, in steps along it (s, from the middle of the map
   toward the red base) and across it (w): the two bases stand 700 nearer the middle than the classic ones, a turret a side stands
   900 from the middle and another 2,000; about the middle the woods open into a pocket 2,000 long and nearly as wide, with a short
   river across it, a Reedskitter at each end of the river and a mending rune behind each; four blocks of rock stand in the pocket
   and a clump of grass grows behind each. The pocket is the rim the ground is made inside of (mapField); the lane and the bases are
   ground as they always are. It looks the same turned half round. */
const MAP_BRAWL = 'BRAWL';
function mapBrawl() {
  const M = MAP, B = MAPS.base, c = W / 2, R2 = 0.7071067811865476, at = (s, w) => [c + (s + w) * R2, c + (w - s) * R2], D = 495;
  for (let i = 0; i < 2; i++) { const k = i ? -D : D; for (const [q, b] of [[M.crystal[i], B.crystal[i]], [M.spawn[i], B.spawn[i]]]) { q.x = b[0] + k; q.y = b[1] - k; } }
  const L = M.lanes.mid; L.length = 0; L.push([M.crystal[BLUE].x, M.crystal[BLUE].y], [M.crystal[RED].x, M.crystal[RED].y]);
  M.corridors = [{ pts: L, w: 620, kind: 'lane' }, { pts: [at(0, -760), at(0, 760)], w: 520, kind: 'river' }];
  M.circles = [0, 1].map(i => ({ x: B.circles[i][0] + (i ? -D : D), y: B.circles[i][1] - (i ? -D : D), r: 810, kind: 'base', team: i }));
  M.camps = [600, -600].map(w => { const p = at(0, w); return { x: p[0], y: p[1], type: 'skitter', side: NEUTRAL }; });
  M.turrets = []; for (const [tier, s] of [[1, 900], [3, 2000]]) for (const team of [BLUE, RED]) { const p = at(team === BLUE ? -s : s, 0); M.turrets.push({ x: p[0], y: p[1], team, lane: 'mid', tier, range: 0 }); }
  M.bushes = [[-520, 880], [520, -880], [520, 880], [-520, -880]].map(q => { const p = at(q[0], q[1]); return { x: p[0], y: p[1], r: 118 }; });
  M.runes = [890, -890].map(w => { const p = at(0, w); return { x: p[0], y: p[1] }; });
  const rim = [[-1000, -320], [-600, -980], [600, -980], [1000, -320], [1000, 320], [600, 980], [-600, 980], [-1000, 320]].map(q => at(q[0], q[1])), walls = [];
  for (const [s, w] of [[-500, 640], [500, 640], [500, -640], [-500, -640]]) walls.push([[s - 150, w - 130], [s + 150, w - 130], [s + 150, w + 130], [s - 150, w + 130]].map(q => at(q[0], q[1])));
  mapField(rim, walls, []); navBuild(); M.walls = walls; M.holes = []; MAPS.remade = true; MAPS.brawl = true;
}
const MAP_SIN = [0, 0.25881904510252074, 0.5, 0.7071067811865476, 0.8660254037844386, 0.9659258262890683, 1];
function mapSin(k) { k = ((k % 24) + 24) % 24; const q = k % 12, v = MAP_SIN[q <= 6 ? q : 12 - q]; return k < 12 ? v : -v; }       // the sine of k fifteen-degree steps, the same number on every machine
function mapCos(k) { return mapSin(k + 6); }
/* The lines along which a field F (a number for every fine cell) passes the level L, as closed rings of points: marching squares
   over the cells' middles, with a ring of `out` laid round the grid so that every line closes. */
function mapLoops(F, L, out) {
  const M = FN + 2, P = new Float32Array(M * M).fill(out);
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) P[(j + 1) * M + i + 1] = F[j * FN + i];
  const pt = e => { const k = e >> 1, i = k % M, j = (k / M) | 0, a = P[k], b = P[e & 1 ? k + M : k + 1], t = (L - a) / (b - a); return e & 1 ? [(i - 1) * FC + FC / 2, (j - 1 + t) * FC + FC / 2] : [(i - 1 + t) * FC + FC / 2, (j - 1) * FC + FC / 2]; };
  const segs = [], at = new Map(), add = (e1, e2) => { const s = segs.length; segs.push([e1, e2, 0]); let l = at.get(e1); if (l) l.push(s); else at.set(e1, [s]); l = at.get(e2); if (l) l.push(s); else at.set(e2, [s]); };
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < M - 1; i++) {
    const k = j * M + i, n = (P[k] > L ? 1 : 0) + (P[k + 1] > L ? 2 : 0) + (P[k + M + 1] > L ? 4 : 0) + (P[k + M] > L ? 8 : 0); if (n === 0 || n === 15) continue;
    const e0 = 2 * k, e1 = 2 * (k + 1) + 1, e2 = 2 * (k + M), e3 = 2 * k + 1;       // the square's four sides: towards j-, i+, j+, i-
    if (n === 1 || n === 14) add(e0, e3); else if (n === 2 || n === 13) add(e0, e1); else if (n === 4 || n === 11) add(e1, e2); else if (n === 8 || n === 7) add(e2, e3);
    else if (n === 3 || n === 12) add(e3, e1); else if (n === 6 || n === 9) add(e0, e2);
    else if ((n === 5) === ((P[k] + P[k + 1] + P[k + M] + P[k + M + 1]) / 4 > L)) { add(e0, e1); add(e2, e3); } else { add(e0, e3); add(e1, e2); }
  }
  const loops = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (segs[s0][2]) continue; const pts = []; let s = s0, e = segs[s0][0];
    for (;;) { segs[s][2] = 1; pts.push(pt(e)); const o = segs[s][0] === e ? segs[s][1] : segs[s][0], l = at.get(o), nx = l[0] === s ? l[1] : l[0]; e = o; if (nx === undefined || nx === s0) break; s = nx; }
    if (pts.length >= 3) loops.push(pts);
  }
  return loops;
}
function mapThin(p, eps) {       // a ring of points with those left out that lie within eps of the line through their neighbours (Douglas and Peucker's way)
  const n = p.length; let far = 0, fd = -1; for (let i = 1; i < n; i++) { const d = hyp(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > fd) { fd = d; far = i; } }
  const keep = new Uint8Array(n + 1), q = p.concat([p[0]]), st = [[0, far], [far, n]]; keep[0] = keep[far] = 1;
  while (st.length) { const ab = st.pop(), a = ab[0], b = ab[1]; let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const d = segDist(q[i][0], q[i][1], q[a][0], q[a][1], q[b][0], q[b][1]); if (d > md) { md = d; m = i; } } if (m >= 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(p[i]); return o;
}
function mapMid(p) {       // a ring's area (signed) and the middle of it
  let a = 0, cx = 0, cy = 0; for (let i = 0, n = p.length; i < n; i++) { const u = p[i], v = p[(i + 1) % n], c = u[0] * v[1] - v[0] * u[1]; a += c; cx += (u[0] + v[0]) * c; cy += (u[1] + v[1]) * c; }
  return { a: a / 2, x: cx / (3 * a), y: cy / (3 * a) };
}
function mapWalls0() {       // the classic ground's rim and its blocks of wall, worked out once
  if (MAPS.w0) return MAPS.w0;
  const all = mapLoops(MAPS.base.sdg, 0, -SDC).map(l => { const pts = mapThin(l, 0.5), m = mapMid(pts); return { pts, x: m.x, y: m.y, a: Math.abs(m.a) }; });
  let rim = 0; for (let i = 1; i < all.length; i++) if (all[i].a > all[rim].a) rim = i;
  const walls = all.filter((w, i) => i !== rim).sort((u, v) => Math.round(u.y) - Math.round(v.y) || Math.round(u.x) - Math.round(v.x));
  return MAPS.w0 = { rim: all[rim].pts, walls };
}
function mapShape(kind, size) {       // the outline of a wall or an opening that is not a classic one, about its own middle (kind 10 + i: the shape of the classic wall i, size its percent)
  if (kind >= 10) { const w = mapWalls0().walls[kind - 10]; if (w) return w.pts.map(p => [(p[0] - w.x) * size / 100, (p[1] - w.y) * size / 100]); }
  if (kind === 1) return [[-size, -size], [size, -size], [size, size], [-size, size]];
  if (kind === 2) { const h = Math.max(40, size * 0.28); return [[-size, -h], [size, -h], [size, h], [-size, h]]; }
  const p = []; for (let k = 0; k < 24; k += 2) p.push([size * mapCos(k), size * mapSin(k)]); return p;
}
function mapTurn(pts, cx, cy, rot, pct, x, y) {       // an outline sized and turned about (cx, cy), and its middle then put at (x, y)
  const k = Math.round(rot / 15), c = mapCos(k) * pct / 100, s = mapSin(k) * pct / 100;
  return pts.map(p => { const u = p[0] - cx, v = p[1] - cy; return [x + u * c - v * s, y + u * s + v * c]; });
}
/* Where anybody can walk, as the classic field has it (for every fine cell how far it is to the nearest wall, below zero inside
   one, kept within the bounds and within +-SDC), from the rim, the walls and the openings (outlines) and the map's lanes, bases,
   pits and clearings as they lie now. */
function mapField(rim, walls, holes) {
  const BIG = 1e9, SH = 16, S = new Float32Array(FN * FN).fill(BIG), U = new Float32Array(FN * FN), In = new Uint8Array(FN * FN), R = SDC + FC, xs = [];
  const one = (pts, mode) => {       // mode 0: the rim (ground inside it) · 1: a wall (none inside it) · 2: an opening (ground inside it, whatever was there)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const n = pts.length;
    for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    const i0 = mode ? Math.max(0, Math.floor((x0 - R) / FC)) : 0, i1 = mode ? Math.min(FN - 1, Math.floor((x1 + R) / FC)) : FN - 1, j0 = mode ? Math.max(0, Math.floor((y0 - R) / FC)) : 0, j1 = mode ? Math.min(FN - 1, Math.floor((y1 + R) / FC)) : FN - 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { U[j * FN + i] = BIG; In[j * FN + i] = 0; }
    for (let q = 0; q < n; q++) {
      const a = pts[q], b = pts[(q + 1) % n];
      const a0 = Math.max(i0, Math.floor((Math.min(a[0], b[0]) - R) / FC)), a1 = Math.min(i1, Math.floor((Math.max(a[0], b[0]) + R) / FC)), b0 = Math.max(j0, Math.floor((Math.min(a[1], b[1]) - R) / FC)), b1 = Math.min(j1, Math.floor((Math.max(a[1], b[1]) + R) / FC));
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const d = segDist(i * FC + FC / 2, j * FC + FC / 2, a[0], a[1], b[0], b[1]), k = j * FN + i; if (d < U[k]) U[k] = d; }
    }
    for (let j = j0; j <= j1; j++) {       // which cells of the row lie inside the ring: between its crossings of the row, in pairs
      const y = j * FC + FC / 2; xs.length = 0;
      for (let q = 0; q < n; q++) { const a = pts[q], b = pts[(q + 1) % n]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
      xs.sort((u, v) => u - v);
      for (let q = 0; q + 1 < xs.length; q += 2) { const ia = Math.max(i0, Math.ceil((xs[q] - FC / 2) / FC)), ib = Math.min(i1, Math.ceil((xs[q + 1] - FC / 2) / FC) - 1); for (let i = ia; i <= ib; i++) In[j * FN + i] = 1; }
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * FN + i, v = (mode === 1) === (In[k] === 1) ? -U[k] : U[k]; if (mode === 2 ? v > S[k] : v < S[k]) S[k] = v; }
  };
  one(rim, 0); for (const w of walls) if (w.length >= 3) one(w, 1);
  const disc = (cx, cy, r) => {       // ground within r of a point, as the classic field has its clearings
    const i0 = Math.max(0, Math.floor((cx - r - SDC) / FC)), i1 = Math.min(FN - 1, Math.floor((cx + r + SDC) / FC)), j0 = Math.max(0, Math.floor((cy - r - SDC) / FC)), j1 = Math.min(FN - 1, Math.floor((cy + r + SDC) / FC));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * FN + i, v = r - SH - hyp(i * FC + FC / 2 - cx, j * FC + FC / 2 - cy); if (v > S[k]) S[k] = v; }
  };
  const road = (pts, w) => {       // ground within w / 2 of a line of points, as the classic field has its roads
    for (let q = 0; q + 1 < pts.length; q++) {
      const a = pts[q], b = pts[q + 1], h = w / 2 + SDC;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - h) / FC)), i1 = Math.min(FN - 1, Math.floor((Math.max(a[0], b[0]) + h) / FC)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - h) / FC)), j1 = Math.min(FN - 1, Math.floor((Math.max(a[1], b[1]) + h) / FC));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * FN + i, v = w / 2 - SH - segDist(i * FC + FC / 2, j * FC + FC / 2, a[0], a[1], b[0], b[1]); if (v > S[k]) S[k] = v; }
    }
  };
  for (const c of MAP.corridors) if (c.kind === 'lane') road(c.pts, c.w);
  for (const c of MAP.circles) if (c.kind === 'base' || c.kind === 'pit' || c.kind === 'camp') disc(c.x, c.y, c.r);
  for (const c of MAP.camps) if (c.type === 'skitter') disc(c.x, c.y, 200);       // (a river camp has no clearing of its own; it keeps this much ground about it)
  for (const h of holes) if (h.length >= 3) one(h, 2);
  const B0 = MAP.bounds[0], B1 = MAP.bounds[1];
  for (let j = 0; j < FN; j++) for (let i = 0; i < FN; i++) {
    const x = i * FC + FC / 2, y = j * FC + FC / 2, k = j * FN + i, d = Math.max(-SDC, Math.min(S[k], SDC, x - B0, y - B0, B1 - x, B1 - y)); sdg[k] = d; fine[k] = d > 0 ? 1 : 0;
  }
}
function mapEdit(edits) {       // the classic layout stands; these are its changes
  const M = MAP, B = MAPS.base, num = s => /^-?\d{1,5}$/.test(s) ? parseInt(s, 10) : NaN, on = v => v < 0 ? 0 : v > W ? W : v, ok = (a, n) => a.length >= n && a.slice(0, n).every(v => v === v), opt = (a, n, d) => a.length > n && a[n] === a[n] ? a[n] : d;
  const bush = B.bushes.map(b => ({ x: b[0], y: b[1], r: b[2] })), more = [], wl = {}, wadd = [], holes = [], bends = {}, off = [null, null]; let remade = false, moved = false;
  for (const op of edits.split(';')) {
    const c = op.indexOf(':'); if (c < 1) { if (op && op !== 'SFM1') MAPS.bad++; continue; }
    const head = op.slice(0, c), arg = op.slice(c + 1), k = head[0], i = head.length > 1 ? num(head.slice(1)) : -1, a = arg.split(',').map(num);
    if (k === 'k' && (i === 0 || i === 1) && ok(a, 2)) {
      const b0 = B.circles[i], b = M.circles[i], r = Math.round(opt(a, 2, 0) / 15), co = mapCos(r), si = mapSin(r); b.x = on(b0[0] + a[0]); b.y = on(b0[1] + a[1]);
      for (const q of [[M.crystal[i], B.crystal[i]], [M.spawn[i], B.spawn[i]]]) { const u = q[1][0] - b0[0], v = q[1][1] - b0[1]; q[0].x = b.x + u * co - v * si; q[0].y = b.y + u * si + v * co; }
      moved = remade = true;
    }
    else if (k === 't' && i >= 0 && i < M.turrets.length && ok(a, 2)) { M.turrets[i].x = on(a[0]); M.turrets[i].y = on(a[1]); }
    else if (k === 'r' && i >= 0 && i < M.turrets.length && ok(a, 1)) M.turrets[i].range = clamp(a[0], 250, 900);
    else if (k === 'x' && (i === 0 || i === 1) && ok(a, 2)) off[i] = [a[0], a[1]];
    else if (k === 'c' && i >= 0 && i < M.camps.length && ok(a, 2)) { M.camps[i].x = on(a[0]); M.camps[i].y = on(a[1]); const q = M.circles[B.campCircle[i]]; if (q) { q.x = on(a[0]); q.y = on(a[1]); remade = true; } }
    else if (k === 'p' && (i === 0 || i === 1) && ok(a, 2)) { for (const q of [i ? M.lord : M.turtle, M.circles[2 + i]]) { q.x = on(a[0]); q.y = on(a[1]); } remade = true; }
    else if (k === 'g' && i >= 0 && i < bush.length && arg === 'x') bush[i] = null;
    else if (k === 'g' && i >= 0 && i < bush.length && ok(a, 3)) bush[i] = { x: on(a[0]), y: on(a[1]), r: clamp(a[2], 50, 300) };
    else if (head === 'G' && ok(a, 3)) more.push({ x: on(a[0]), y: on(a[1]), r: clamp(a[2], 50, 300) });
    else if (k === 'w' && i >= 0 && i < 64 && arg === 'x') { wl[i] = null; remade = true; }
    else if (k === 'w' && i >= 0 && i < 64 && ok(a, 2)) { wl[i] = { dx: a[0], dy: a[1], rot: opt(a, 2, 0), pct: clamp(opt(a, 3, 100), 30, 300) }; remade = true; }
    else if ((head === 'W' || head === 'O') && ok(a, 3)) { const kind = opt(a, 4, 0), old = kind >= 10; (head === 'W' ? wadd : holes).push(mapTurn(mapShape(kind, clamp(a[2], old ? 30 : 40, old ? 300 : 1500)), 0, 0, opt(a, 3, 0), 100, on(a[0]), on(a[1]))); remade = true; }
    else if (head === 'lt' || head === 'lm' || head === 'lb') {
      const pts = []; let good = true; if (arg !== '-') for (const q of arg.split(' ')) { const v = q.split(',').map(num); if (v.length === 2 && ok(v, 2)) pts.push([on(v[0]), on(v[1])]); else good = false; }
      if (good && pts.length <= 12) { bends[head === 'lt' ? 'top' : head === 'lm' ? 'mid' : 'bot'] = pts; remade = true; } else MAPS.bad++;
    }
    else MAPS.bad++;
  }
  M.bushes = bush.filter(b => b).concat(more);
  for (const n of LANE_NAMES) if (bends[n] || moved) {       // a lane runs from crystal to crystal by its bends
    const L = M.lanes[n], mid = bends[n] || B.lanes[n].slice(1, -1); L.length = 0; L.push([M.crystal[BLUE].x, M.crystal[BLUE].y]); for (const p of mid) L.push([p[0], p[1]]); L.push([M.crystal[RED].x, M.crystal[RED].y]);
  }
  for (let i = 0; i < 2; i++) if (off[i]) { const l = hyp(off[i][0], off[i][1]), f = l > 450 ? 450 / l : 1, c = M.crystal[i]; c.x = on(c.x + off[i][0] * f); c.y = on(c.y + off[i][1] * f); }       // (after the lanes: they end where the base has its crystal)
  if (remade) {
    const W0 = mapWalls0(), walls = [];
    W0.walls.forEach((w, i) => { const e = wl[i]; if (e === null) return; walls.push(e ? mapTurn(w.pts, w.x, w.y, e.rot, e.pct, w.x + e.dx, w.y + e.dy) : w.pts); });
    for (const w of wadd) walls.push(w);
    mapField(W0.rim, walls, holes); navBuild(); M.walls = walls; M.holes = holes; MAPS.remade = true;
  }
}
/* Make the map stand by a layout. Nothing happens if it stands by it already; else the classic layout is put back and the edits
   done to it. Returns the edits. Whoever shows the map looks at MAPS.key (the world: worldSide) or MAPS.rev. */
function mapSet(edits) {
  edits = edits ? String(edits) : ''; if (edits === MAPS.key) return edits;
  const M = MAP, B = MAPS.base;
  { const A = MAPS.arr; M.corridors = A.corridors; M.circles = A.circles; M.camps = A.camps; M.turrets = A.turrets; M.runes = null; MAPS.brawl = false; }       // (a brawl's ground had lists of its own)
  M.bushes = B.bushes.map(b => ({ x: b[0], y: b[1], r: b[2] })); M.walls = M.holes = null;
  M.camps.forEach((c, i) => { c.x = B.camps[i][0]; c.y = B.camps[i][1]; }); M.turrets.forEach((c, i) => { c.x = B.turrets[i][0]; c.y = B.turrets[i][1]; c.range = 0; });
  M.crystal.forEach((c, i) => { c.x = B.crystal[i][0]; c.y = B.crystal[i][1]; }); M.spawn.forEach((c, i) => { c.x = B.spawn[i][0]; c.y = B.spawn[i][1]; }); M.circles.forEach((c, i) => { c.x = B.circles[i][0]; c.y = B.circles[i][1]; });
  for (const n of LANE_NAMES) { const L = M.lanes[n]; L.length = 0; for (const p of B.lanes[n]) L.push([p[0], p[1]]); }
  M.turtle.x = B.turtle[0]; M.turtle.y = B.turtle[1]; M.lord.x = B.lord[0]; M.lord.y = B.lord[1];
  if (MAPS.remade) { sdg.set(B.sdg); fine.set(B.fine); nav.set(B.nav); }
  MAPS.remade = false; MAPS.bad = 0;
  if (edits === MAP_BRAWL) mapBrawl(); else if (edits) mapEdit(edits);
  for (const n of LANE_NAMES) { LANE_PATH[BLUE][n] = makePath(M.lanes[n]); LANE_PATH[RED][n] = makePath(M.lanes[n].slice().reverse()); }
  MAPS.key = edits; MAPS.rev++; return edits;
}
if (MAP_NOW) mapSet(MAP_NOW);
