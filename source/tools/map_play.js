// Whole matches of bots on a layout: does a match end, how long does it take, does anybody get stuck, are all the lanes and camps used?
//   node tools/map_play.js "<edits>" [matches = 2] [difficulty = 2]      (SRC=dir: another tree of the sources)
const A = require('./maplib.js')(), edits = (process.argv[2] || '').replace(/^.*?(SFM1)/, '$1'), N = +process.argv[3] || 2, diff = +process.argv[4] || 2;
let bad = 0;
for (let m = 0; m < N; m++) {
  A.newGame({ seed: 4400 + m * 7919, fx: false, diff, map: edits }); const G = A.G, t0 = Date.now();
  const stuck = new Map(), lane = { top: [0, 0], mid: [0, 0], bot: [0, 0] }; let off = 0, worst = 0, camps = new Set(), ticks = 0, pushes = { top: [0, 0], mid: [0, 0], bot: [0, 0] };
  while (!G.over && G.t < 45 * 60) {
    A.step(1 / 30); G.events.length = 0; ticks++;
    if (ticks % 30 === 0) for (const u of G.units) {
      if (u.dead || u.kind === 'turret' || u.kind === 'crystal') continue;
      if (!A.walkable(u.x, u.y)) { off++; const d = -A.sdAt(u.x, u.y); if (d > worst) worst = d; }
      if (u.kind === 'minion' && u.path) { const p = A.progOf(u.path, u.x, u.y) / u.path.len; for (const n of A.LANE_NAMES) if (u.path === A.LANE_PATH[u.team][n] && p > pushes[n][u.team]) pushes[n][u.team] = p; }
      if (u.kind === 'monster' && u.aggro) camps.add(u.camp != null ? u.camp : u.name);
    }
  }
  const kills = G.heroes.reduce((a, h) => a + h.kills, 0), tur = G.turrets.filter(t => t.dead).length;
  const line = 'match ' + m + ': ' + (G.over ? 'won by ' + ['blue', 'red'][G.winner] + ' at ' + (G.t / 60).toFixed(1) + ' min' : 'NOT OVER at 45 min') + ' · kills ' + kills + ' · turrets down ' + tur + '/' + G.turrets.length +
    ' · furthest a wave got (blue/red) ' + A.LANE_NAMES.map(n => n + ' ' + pushes[n].map(v => v.toFixed(2)).join('/')).join(', ') + ' · units seen off the ground ' + off + (off ? ' (deepest ' + worst.toFixed(0) + ')' : '') + ' · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s';
  console.log(line); if (!G.over) bad++;
}
console.log(bad ? bad + ' matches did not end' : 'ok   every match ended');
process.exit(bad ? 1 : 0);
