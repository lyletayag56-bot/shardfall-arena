// A layout of the map, checked with the game's own rules before it goes into the game: can it be read, does everything stand on
// ground, can every place be walked to, are the roads whole, do the turrets guard their road; and then whole matches of bots on it.
//   node tools/map_check.js "<the message, or the edits>" [matches = 2]        (SRC=dir: another tree of the sources)
// Prints what it found; the last line says ok or how many things are wrong. The edits as the game will take them are printed first.
const A = require('./maplib.js')(), { MAP, MAPS, W } = A;
const raw = process.argv[2] || '', at = raw.indexOf('SFM1'), edits = (at < 0 ? raw : raw.slice(at)).replace(/\s+/g, ' ').trim().replace(/ ?; ?/g, ';').replace(/[.\s]+$/, ''), N = process.argv[3] == null ? 2 : +process.argv[3];
const errs = [], warns = [], E = s => errs.push(s), Wn = s => warns.push(s), R = Math.round, at2 = p => R(p.x) + ',' + R(p.y);
A.mapSet(edits);
console.log('edits:', edits || '(none: the classic layout)');
if (MAPS.bad) E(MAPS.bad + ' of the edits cannot be read');
const kinds = {}; for (const op of edits.split(';')) { if (op.indexOf(':') < 0) continue; const k = op.split(':')[0].replace(/\d+$/, ''); if (k && k !== 'SFM1') kinds[k] = (kinds[k] || 0) + 1; }
const NAMES = { k: 'bases', x: 'crystals moved alone', r: 'turret reach', t: 'turrets', c: 'camps', p: 'pits', g: 'grass changed', G: 'grass added', w: 'walls changed', W: 'walls added', O: 'openings', lt: 'top lane', lm: 'middle lane', lb: 'bottom lane' };
console.log('changes:', Object.keys(kinds).map(k => (NAMES[k] || k) + ' ' + kinds[k]).join(' · ') || 'none', '| ground made again:', MAPS.remade, '| walkable cells', A.fine.reduce((a, b) => a + b, 0), '(classic 110022, and 8364 more in its turrets\' yards)', '| opened by the turrets\' yards:', MAPS.yards);
const b0 = MAP.bounds[0], b1 = MAP.bounds[1], inB = p => p.x >= b0 && p.y >= b0 && p.x <= b1 && p.y <= b1, sd = p => A.sdAt(p.x, p.y), T = ['blue', 'red'];
// 1. the bases
for (let t = 0; t < 2; t++) {
  const c = MAP.crystal[t], s = MAP.spawn[t];
  if (!inB(c) || sd(c) < 60) E('the ' + T[t] + ' crystal at ' + at2(c) + ' has no room (' + R(sd(c)) + ')');
  if (!inB(s) || sd(s) < 90) E('the ' + T[t] + ' fountain at ' + at2(s) + ' has no room (' + R(sd(s)) + ')');
  if (A.hyp(c.x - s.x, c.y - s.y) > 900) Wn('the ' + T[t] + ' fountain is ' + R(A.hyp(c.x - s.x, c.y - s.y)) + ' from its crystal');
}
if (A.hyp(MAP.crystal[0].x - MAP.crystal[1].x, MAP.crystal[0].y - MAP.crystal[1].y) < 3000) E('the crystals are only ' + R(A.hyp(MAP.crystal[0].x - MAP.crystal[1].x, MAP.crystal[0].y - MAP.crystal[1].y)) + ' apart');
// 2. every place can be walked to from blue's fountain
const from = MAP.spawn[0], reach = (p, what, pad) => { const k = A.navCell(p.x, p.y), cx = (k % A.NN + 0.5) * A.NC, cy = (((k / A.NN) | 0) + 0.5) * A.NC; if (k < 0 || A.hyp(cx - p.x, cy - p.y) > (pad || 100)) { E(what + ' at ' + at2(p) + ' is not on ground that can be walked'); return false; } if (!A.findPath(from.x, from.y, p.x, p.y)) { E(what + ' at ' + at2(p) + ' cannot be walked to'); return false; } return true; };
reach(MAP.spawn[1], 'the red fountain'); reach(MAP.crystal[0], 'the blue crystal', 260); reach(MAP.crystal[1], 'the red crystal', 260);
MAP.camps.forEach((c, i) => { if (reach(c, 'camp ' + i + ' (' + c.type + ')') && sd(c) < 80) E('camp ' + i + ' (' + c.type + ') at ' + at2(c) + ' has no room (' + R(sd(c)) + ')'); });
[[MAP.turtle, 'the turtle pit'], [MAP.lord, 'the lord pit']].forEach(q => { if (reach(q[0], q[1]) && sd(q[0]) < 96) E(q[1] + ' at ' + at2(q[0]) + ' has no room (' + R(sd(q[0])) + ')'); });
// 3. the lanes: whole, on the map, long enough
for (const n of A.LANE_NAMES) {
  let low = 1e9, where = null;
  const pts = MAP.lanes[n]; let len = 0;
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = A.hyp(b[0] - a[0], b[1] - a[1]); len += l; if (l < 120 && i > 0 && i + 2 < pts.length) Wn('the ' + n + ' lane has two bends only ' + R(l) + ' apart'); for (let s = 0; s <= l; s += 16) { const x = a[0] + (b[0] - a[0]) * s / (l || 1), y = a[1] + (b[1] - a[1]) * s / (l || 1), d = A.sdAt(x, y); if (d < low) { low = d; where = R(x) + ',' + R(y); } } }
  if (low < 96) E('the ' + n + ' lane has no room at ' + where + ' (' + R(low) + '): it runs off the map there');
  if (len < 3500) E('the ' + n + ' lane is only ' + R(len) + ' long');
  console.log('  ' + n + ' lane: ' + R(len) + ' long, ' + pts.length + ' points');
}
// 4. the turrets: on their own road, in order from the base outwards, apart from each other
for (const n of A.LANE_NAMES) for (let t = 0; t < 2; t++) {
  const path = A.LANE_PATH[t][n], ts = MAP.turrets.filter(q => q.team === t && q.lane === n).sort((a, b) => b.tier - a.tier); let last = 0;
  for (const q of ts) {
    const pr = A.progOf(path, q.x, q.y), who = 'the ' + T[t] + ' ' + n + ' turret ' + q.tier + ' at ' + at2(q);
    const rg = q.range || A.TURRET_RANGE, dl = A.polyDist(q.x, q.y, MAP.lanes[n]), np = A.pointAlong(path, pr);
    if (sd(q) < 40) E(who + ' stands in a wall');
    else if (A.roadSd(q.x, q.y) <= 20) {       // off its road: it has to reach the road, and the waves have to be able to walk up to it
      if (dl - 290 > rg - 120) E(who + ' is too far from its lane to guard it (' + R(dl) + ' from the middle of the road, it shoots ' + rg + ')');
      else if (!A.losWalk(q.x, q.y, np.x, np.y)) E(who + ' is walled off from its lane');
      else Wn(who + ' stands off the road, ' + R(dl) + ' from its middle');
    } else if (dl > 300) Wn(who + ' stands on another road than its own');
    if (rg !== A.TURRET_RANGE) Wn(who + ' shoots ' + rg + ' far (others ' + A.TURRET_RANGE + ')');
    if (pr < last + 200) E(who + ' is out of order or too close to the one behind it (' + R(pr) + ' along, the one behind ' + R(last) + ')'); last = pr;
    if (pr > path.len * 0.5 + 100) Wn(who + ' stands past the middle of its lane');
    for (const c of MAP.crystal) if (A.hyp(c.x - q.x, c.y - q.y) < 240) E(who + ' stands on a crystal');
  }
}
// 5. the grass
let lost = 0; for (const b of MAP.bushes) if (A.sdAt(b.x, b.y) < -20) lost++; if (lost) Wn(lost + ' patches of grass lie in the rock');
if (MAP.bushes.length > 90) E('there are ' + MAP.bushes.length + ' patches of grass (90 at the most)');
// 6. a match: everybody starts on ground
try { A.newGame({ seed: 11, fx: false, diff: 1, map: edits }); for (const u of A.G.units) if (!u.dead && u.kind !== 'turret' && u.kind !== 'crystal' && !A.walkable(u.x, u.y)) E('a ' + u.kind + ' starts off the ground at ' + at2(u)); for (let i = 0; i < 600; i++) A.step(1 / 30); } catch (e) { E('a match cannot start: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' / ')); }
for (const w of warns) console.log('  note: ' + w);
for (const e of errs) console.log('  WRONG: ' + e);
// 7. whole matches of bots
let wins = [0, 0], open = 0, mins = [];
if (!errs.length) for (let m = 0; m < N; m++) {
  try { A.newGame({ seed: 4400 + m * 7919, fx: false, diff: 2, map: edits }); const G = A.G; while (!G.over && G.t < 45 * 60) { A.step(1 / 30); G.events.length = 0; } if (G.over) { wins[G.winner]++; mins.push((G.t / 60).toFixed(1)); } else open++; }
  catch (e) { E('match ' + m + ' broke: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' / ')); console.log('  WRONG: ' + errs[errs.length - 1]); break; }
}
if (!errs.length && N) { console.log('  ' + N + ' matches of bots: blue won ' + wins[0] + ', red ' + wins[1] + (open ? ', NOT OVER after 45 minutes: ' + open : '') + ' · minutes ' + mins.join(', ')); if (open) E(open + ' matches did not end'); }
console.log(errs.length ? errs.length + ' WRONG' : 'ok   the layout can be played' + (warns.length ? ' (' + warns.length + ' notes)' : ''));
process.exit(errs.length ? 1 : 0);
