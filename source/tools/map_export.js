// What the map editor in the chat has to know of the classic ground that it cannot work out itself: the rim's outline and the six
// shapes of wall (the 24 blocks are these six, mirrored), coarse. Everything else the editor draws as the game's generator does.
//   node tools/map_export.js [eps]
const A = require('./maplib.js')(), { W } = A, eps = +process.argv[2] || 14, W0 = A.mapWalls0(), R = Math.round;
const mirP = p => [W - p[0], W - p[1]], mirM = p => [W - p[1], W - p[0]];
const near = (x, y) => { let b = -1, bd = 1e9; W0.walls.forEach((w, i) => { const d = Math.hypot(w.x - x, w.y - y); if (d < bd) { bd = d; b = i; } }); return b; };
const seen = new Set(), out = [];
W0.walls.forEach((w, i) => {
  if (seen.has(i)) return;
  const m = near(...mirM([w.x, w.y])), p = near(...mirP([w.x, w.y])), pm = near(...mirP(mirM([w.x, w.y])));
  for (const k of [i, m, pm, p]) seen.add(k);
  out.push({ ix: [i, m, pm, p], c: [R(w.x), R(w.y)], pts: A.mapThin(w.pts, eps).map(q => [R(q[0]), R(q[1])]) });       // (the order of the four: as it is, across the mid lane, both, turned half round: the generator's own)
});
// half the rim: from its point nearest the top left corner to that point's twin, the other half is this one turned half round
const rim = W0.rim; let s = 0, sd = 1e9; rim.forEach((q, i) => { const d = q[0] + q[1]; if (d < sd) { sd = d; s = i; } });
let e = 0, ed = 1e9; rim.forEach((q, i) => { const d = Math.hypot(q[0] - (W - rim[s][0]), q[1] - (W - rim[s][1])); if (d < ed) { ed = d; e = i; } });
const half = []; for (let i = s; i !== e; i = (i + 1) % rim.length) half.push(rim[i]); half.push(rim[e]);
const open = (p, eps) => { const keep = new Uint8Array(p.length), st = [[0, p.length - 1]]; keep[0] = keep[p.length - 1] = 1; while (st.length) { const [a, b] = st.pop(); let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const d = A.segDist(p[i][0], p[i][1], p[a][0], p[a][1], p[b][0], p[b][1]); if (d > md) { md = d; m = i; } } if (m >= 0) { keep[m] = 1; st.push([a, m], [m, b]); } } return p.filter((q, i) => keep[i]); };
const h = open(half, eps).slice(0, -1).map(q => [R(q[0]), R(q[1])]);
console.log('// walls: [the four blocks this shape is (as it is, across the mid lane, both, turned half round)], its middle, its outline');
for (const w of out) console.log(JSON.stringify([w.ix, w.c, [].concat(...w.pts)]) + ',');
console.log('// rim (half; the other half is this one turned half round):'); console.log(JSON.stringify([].concat(...h)));
console.log('// points:', out.reduce((a, w) => a + w.pts.length, 0), 'in the walls,', h.length, 'in half the rim; rim start', s, 'end', e, 'of', rim.length);
if (process.argv[3]) require('fs').writeFileSync(process.argv[3], JSON.stringify({ walls: out, rim: h }));
