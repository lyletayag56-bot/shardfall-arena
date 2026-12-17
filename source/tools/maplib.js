// The game's own rules, loaded for a tool or a test: node only. SRC=dir names another tree of the sources than src.
const fs = require('fs'), path = require('path');
module.exports = function load(dir) {
  dir = dir || process.env.SRC || path.join(__dirname, '..', 'src');
  const code = ['01_data.js', '02_map.js', '03_sim.js', '04_ai.js'].map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  return new Function(code + `
    return { MAP, MAPS, MAP_DAY, MAP_NOW, mapSet, mapWalls0, mapField, mapLoops, mapThin, mapMid, mapShape, mapTurn, mapSin, mapCos, sdg, fine, nav, FN, FC, NN, NC, SDC, W, BLUE, RED, NEUTRAL,
      walkable, sdAt, findPath, laneSd, LANE_PATH, LANE_NAMES, newGame, step, HERO_KEYS, HEROES, nearestWalkable, bushAt, KIT_V, hyp, segDist, polyDist, progOf, pointAlong, losWalk, navCell, TURRET_RANGE, pracSpot, spawnDummy, mathSet,
      recNew: typeof recNew === 'function' ? recNew : null, roadSd: typeof roadSd === 'function' ? roadSd : laneSd, yard: typeof yard === 'object' ? yard : null, mapYards: typeof mapYards === 'function' ? mapYards : null,       // (a tree of before the turrets had yards has none of the three)
      get G() { return G; } };`)();
};
