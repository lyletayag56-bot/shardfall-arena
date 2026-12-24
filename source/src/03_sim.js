/* ============================================================
   simulation core (no DOM). One global match state: G
   ============================================================ */
let G = null;
function rnd() { let t = (G.seed += 0x6D2B79F5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function fx(k, x, y, o) { if (G.fxOn) { const e = o ? Object.assign({ k, x, y }, o) : { k, x, y }; G.fx.push(e); } }
function skfx(h, n, x, y, o) { if (G.fxOn) G.fx.push(Object.assign({ k: 'sk', n, x, y, id: h.id }, o)); }      // a named skill effect, coloured by the caster's skin
function sfx(n, x, y) { if (G.fxOn) G.sfx.push({ n, x, y }); }
function ev(o) { o.time = G.t; G.events.push(o); if (G.events.length > 200) G.events.shift(); if (G.rec) recMark(G.rec, o); }

const MINION = {
  melee:  { hp: 1150, ad: 52, range: 110, asp: 0.9, r: 22, ms: 235, gold: 36, xp: 42, armor: 10 },
  ranged: { hp: 780,  ad: 78, range: 470, asp: 0.8, r: 20, ms: 235, gold: 30, xp: 34, armor: 5 },
  siege:  { hp: 2100, ad: 105, range: 560, asp: 0.6, r: 30, ms: 225, gold: 70, xp: 70, armor: 25 },
  lord:   { hp: 9500, ad: 330, range: 240, asp: 0.75, r: 80, ms: 215, gold: 250, xp: 300, armor: 60 },
};
const MONSTER = {
  sprite:  { name: 'Mosskin',        hp: 1250, ad: 52,  range: 110, asp: 0.9, r: 26, gold: 46,  xp: 60,  armor: 10, leash: 480 },
  warden:  { name: 'Stonehide',      hp: 2500, ad: 74,  range: 130, asp: 0.8, r: 42, gold: 78,  xp: 112, armor: 18, leash: 500 },
  skitter: { name: 'Reedskitter',    hp: 1900, ad: 44,  range: 120, asp: 0.9, r: 34, gold: 64,  xp: 84,  armor: 12, leash: 460, mend: 0.1 },
  azure:   { name: 'Azure Golem',    hp: 3300, ad: 88,  range: 130, asp: 0.8, r: 46, gold: 96,  xp: 140, armor: 20, leash: 520 },
  crimson: { name: 'Crimson Brute',  hp: 3300, ad: 88,  range: 130, asp: 0.8, r: 46, gold: 96,  xp: 140, armor: 20, leash: 520 },
  turtle:  { name: 'Riverback',      hp: 7500, ad: 140, range: 170, asp: 0.7, r: 74, gold: 0,   xp: 0,   armor: 35, leash: 560, epic: true },
  lord:    { name: 'The Shardlord',  hp: 13000, ad: 230, range: 200, asp: 0.7, r: 86, gold: 0,  xp: 0,   armor: 50, leash: 560, epic: true },
  hoard:   { name: 'Gildback',       hp: 4200, ad: 105, range: 140, asp: 0.8, r: 50, gold: 110, xp: 160, armor: 24, leash: 520 },       // (Wave Defense: see WD.hoard; in the two pits of the ordinary game, a lesser one: GILD)
};
/* ---------------- Gildbacks in the ordinary game, and the wards they become (KIT_V 51) ----------------
   Five a side, a Gildback comes up in each of the two pits while the great beast of that pit is not there: never within `clear`
   seconds of the beast's coming, and one that is still about when it comes is gone. Riverback's pit is by the EXP lane and the
   Shardlord's by the Gold lane, and what the Gildback pays goes by that (GILD.exp, GILD.gold): both pay gold and experience, the one
   a good deal more experience and the other a good deal more gold. That extra is the slayer's; friends within `near` have half as
   much again to themselves.
   What is left of it keeps watch for the side that slew it: a ward (a unit of kind 'ward') at the rim of the pit on the lane's side,
   where the beast does not stand on it, for `wardT` seconds. It sees as a hero does. It counts blows and not damage: WARD_HP of them
   from heroes of the other side break it (a skill that strikes several times at once is one blow: WARD_GAP), and minions, monsters
   and turrets leave it alone. It is hidden from the other side as a hero is, by distance. The pit's next Gildback comes when its
   ward's time is up (again). c.pit: which pit a camp is ('turtle', 'lord'). */
const GILD = { hp: 2500, ad: 62, r: 44, first: 35, again: 120, clear: 25, near: 900, gold: 75, xp: 95, exp: { gold: 0, xp: 150 }, goldy: { gold: 130, xp: 0 }, wardT: 120, rim: 310 };
const WARD_HP = 3, WARD_GAP = 0.25, WARD_SEE = 980;
function gildSide(c) { return c.pit === 'turtle' ? 'exp' : 'gold'; }
function gildTick(c, dt) {       // (in place of an ordinary camp's wait)
  const E = G.epic, big = c.pit === 'turtle' ? E.turtle : E.lord, due = c.pit === 'turtle' ? (E.turtleDone ? 1e9 : E.turtleT) : E.lordT;
  if (big && !big.dead) {
    if (c.units.length) { const m = c.units[0]; m.dead = true; c.units = []; fx('burrow', m.x, m.y, { id: m.id }); }
    c.respT = Math.max(c.respT, 30); return;       // (and half a minute's quiet once the beast has fallen)
  }
  if (c.units.length) return; c.respT -= dt; if (c.respT > 0 || due < GILD.clear) return;
  const m = spawnMonster('hoard', c.x, c.y, c), sc = m.maxHp / MONSTER.hoard.hp; m.hp = m.maxHp = GILD.hp * sc; m.ad = GILD.ad * sc; m.r = GILD.r; c.units = [m];
  ev({ t: 'gildUp', side: gildSide(c) });
}
function gildSlain(u, kh, sc) {
  const c = u.camp, side = gildSide(c), X = side === 'exp' ? GILD.exp : GILD.goldy, g = Math.round((GILD.gold + X.gold) * sc), x = Math.round(X.xp * sc);
  kh.stats.cs++; giveGold(kh, g); shareXp(kh.team, u.x, u.y, GILD.xp * sc, 700, kh); if (x) giveXp(kh, x);
  fx('hoard', u.x, u.y, { id: kh.id }); fx('gold', u.x, u.y, { v: g, id: kh.id }); sfx('coin', u.x, u.y);
  for (const h of G.heroes) if (h !== kh && h.team === kh.team && !h.dead && hyp(h.x - u.x, h.y - u.y) <= GILD.near) { const q = Math.round(X.gold * sc / 2); if (q) { giveGold(h, q); fx('gold', h.x, h.y, { v: q, id: h.id }); } if (x) giveXp(h, Math.round(x / 2)); }
  wardUp(c, kh); ev({ t: 'gild', by: kh.name, id: kh.id, team: kh.team, side, gold: g, xp: x });
}
function wardUp(c, kh) {
  const k = (c.pit === 'turtle' ? -1 : 1) * GILD.rim * Math.SQRT1_2, p = nearestWalkable(c.x + k, c.y + k), w = newUnit('ward', kh.team, p.x, p.y, { r: 30, maxHp: WARD_HP, hp: WARD_HP, range: 0, life: GILD.wardT, life0: GILD.wardT, side: gildSide(c), hitAt: -9, name: 'Gilded Ward', by: kh.id });
  w.vis = [kh.team === BLUE, kh.team === RED]; fx('wardUp', w.x, w.y, { id: w.id, team: w.team }); G.visT = 0; return w;
}
function wardTick(w, dt) {       // it stands where it stands: nothing holds, moves or marks it
  w.life -= dt; if (w.flash > 0) w.flash -= dt; if (w.buffs.length) w.buffs = []; w.stunT = w.rootT = w.tauntT = 0; w.disp = w.air = null; w.z = 0;
  if (w.life <= 0) { w.dead = true; fx('wardEnd', w.x, w.y, { id: w.id, team: w.team }); }
}
function wardStruck(src, w, f) {
  const h = src && src.kind === 'hero' ? src : src && src.kind === 'clone' ? src.owner : null; if (!h || h.team === w.team || f.dot || f.reflect || G.t - w.hitAt < WARD_GAP) return 0;
  w.hitAt = G.t; w.hp--; w.flash = 0.12; if (src === h) { h.lastCombatT = G.t; h.revealT = G.t + 1.2; } fx('wardHit', w.x, w.y, { id: w.id, n: w.hp });
  if (w.hp <= 0) { w.dead = true; w.hp = 0; fx('wardEnd', w.x, w.y, { id: w.id, team: w.team, hit: 1 }); sfx('thud', w.x, w.y); ev({ t: 'wardDown', by: h.name, id: h.id, team: w.team, side: w.side }); }
  return 0;
}
/* ---------------- Riverback's four kinds, and what each leaves the side that slays it (KIT_V 48) ----------------
   Riverback comes up as one kind after another: the first is the Wind Riverback, the next (once that one is slain) the Shield
   Riverback, then the Chaos Riverback, and every one after those the Elder Riverback, which is all three at once (G.epic.turtleN:
   how many have been slain; a unit's tk: its kind). From this kit on it goes on coming up for the whole match, TURTLE_AGAIN seconds
   after the last one fell.
   Whoever slays one, his whole side has TURTLE_K times the gold and experience Riverback used to give, and its blessing (h.boon:
   the bits of BOON a hero holds; G.boon: { team, kind, bits, by: the slayer's id, t: when }):
     wind (1)    WIND_MS times his Move Speed while he stands in the water (the river and the two pits: inWater);
     shell (2)   a shield of shellOf(h) that is whole again once he has gone SHELL_CALM seconds without being hurt;
     chaos (4)   BOON_HP of his max health and BOON_MP of his max mana a second, on top of what he mends by himself.
   A blessing lasts until the next Riverback comes up. A hero who is slain loses his; the one who slew Riverback keeps his through
   death. (A hero who was dead when it fell has it when he is back.) */
const TURTLES = [
  { k: 'wind',  name: 'Wind Riverback',   bits: 1, boon: 'Blessing of the Wind',  short: 'Wind',  c: '#9fe8ff', say: 'x1.5 speed in the river' },
  { k: 'shell', name: 'Shield Riverback', bits: 2, boon: 'Blessing of the Shell', short: 'Shell', c: '#ffcf6a', say: 'a shield that regrows' },
  { k: 'chaos', name: 'Chaos Riverback',  bits: 4, boon: 'Blessing of Chaos',     short: 'Chaos', c: '#d77bff', say: 'health and mana regen' },
  { k: 'elder', name: 'Elder Riverback',  bits: 7, boon: "Elder's Blessing",      short: 'Elder', c: '#fff1c2', say: 'all three blessings' },
];
const TURTLE_R = [170, 220];       // how large the kinds stand (the Elder larger still); their reach grows by as much, so they strike from where they stand
const BOON_WIND = 1, BOON_SHELL = 2, BOON_CHAOS = 4, TURTLE_K = 1.5, TURTLE_AGAIN = 120, WIND_MS = 1.5, SHELL_CALM = 6, BOON_HP = 0.01, BOON_MP = 0.01;
const shellOf = h => 80 + 20 * h.level + 0.06 * h.maxHp;
function inWater(x, y) {
  for (const c of MAP.corridors) if (c.kind === 'river' && polyDist(x, y, c.pts) <= c.w / 2) return true;
  for (const c of MAP.circles) if (c.kind === 'pit' && hyp(x - c.x, y - c.y) <= c.r) return true;
  return false;
}
function boonOff(h) { if (!h.boon) return; h.boon = 0; h.wet = false; if (h.shields.length) h.shields = h.shields.filter(q => q.k !== 'shell'); }
function boonEnd() { if (!G.boon) return; G.boon = null; for (const h of G.heroes) boonOff(h); }       // (the next Riverback is up)
function boonGive(kh, kind) {
  const T = kh.team, d = TURTLES[kind];
  for (const h of G.heroes) { if (h.team !== T) { boonOff(h); continue; } h.boon = d.bits; h.shellT = -99; }
  G.boon = { team: T, kind, bits: d.bits, by: kh.id, t: G.t };
}
/* the shell of a blessed hero, every step: raised if he has none, mended whole once he has been left alone long enough */
function shellTick(h) {
  let s = null; for (const q of h.shields) if (q.k === 'shell') { s = q; break; }
  const calm = G.t - h.lastDmgT >= SHELL_CALM, full = shellOf(h);
  if (!s) { if (calm || h.shellT === -99) { h.shields.push({ v: full, t: 1e9, k: 'shell' }); h.shellT = G.t; fx('shell', h.x, h.y, { id: h.id }); } }
  else if (calm && s.v < full) { if (s.v < full - 1) fx('shell', h.x, h.y, { id: h.id }); s.v = full; }
}
const XP_SHARE = [1, 0.62, 0.46, 0.38, 0.32];
const xpNeed = lv => 150 + 42 * (lv - 1);

/* ---------------- match setup ---------------- */
/* opts.mode 'duel': one hero a side on the middle lane and nothing else on the map (two turrets a side, no camps, no great beasts;
   and see duelRush).
   opts.humans: a networked match. [{ team, hero, spell, skin, role }], one for each seat, in the order every machine has them in;
   each seat's hero is moved by the frames its player sends (netApply), the other places are bots. opts.me: the seat at this
   machine (which hero the screen follows: nothing in the sim depends on it). opts.det: sines and cosines that are the same on every
   machine (see mathSet); a networked match always has it. */
function newGame(opts) {
  const brawl = opts.mode === 'brawl', duel = opts.mode === 'duel', one = duel || brawl, wdef = opts.mode === 'defense'; mathSet(!!opts.det);       // (one: one lane; wdef: Wave Defense)
  const map = mapSet(brawl ? MAP_BRAWL : opts.map != null ? opts.map : (opts.kit || KIT_V) >= 36 ? MAP_NOW : '');       // the ground it is played on: the layout it names, else the layout of the day (for a match of before kit 36: the classic one)
  G = {
    seed: (opts.seed || 1) >>> 0, seed0: (opts.seed || 1) >>> 0, t: 0, uid: 0, fxOn: opts.fx !== false,
    units: [], heroes: [], turrets: [], crystals: [], projs: [], areas: [], camps: [], cx: null,
    fx: [], sfx: [], events: [], pending: [],
    kills: [0, 0], over: false, winner: -1, firstBlood: false,
    night: [0, 0], tied: [],       // night[T]: until when side T is in the dark (Senka's Snuff the Lamps); tied: the heroes on a tether of hers
    waveT: 10, waveN: 0, visT: 0, frontT: 0,
    player: null, diff: opts.diff == null ? 1 : opts.diff,
    input: newInput(),
    laneFront: [{}, {}], epic: { turtle: null, lord: null, turtleT: 120, lordT: 480, turtleDone: false, turtleN: 0 }, boon: null,
    alert: [null, null], plateOff: false, plateWarn: false, orgOv: opts.org || null,       // orgOv: [blue, red] team-play levels forced on the bots (tests)
    dull: opts.dull == null ? -1 : opts.dull, aiOff: opts.aiOff | 0, aiOffT: opts.aiOffT || null,       // (tests) dull: the side whose bots play as they did before kit 34; aiOff: which of the things they have learnt since are left out (the bits of smart); aiOffT: the same for each side, [blue, red]
    kit: opts.kit || KIT_V, map, det: !!opts.det, duel, brawl, wd: null, runes: [], glyphs: [], lanes: one ? DUEL_LANES : LANE_NAMES, lanesM: one ? DUEL_LANES : LANES_M, humans: null, net: null, pre: 0, botDiff: null,       // lanes: the lanes in play (lanesM: the middle one first)
    /* practice: the player alone on the map, no waves unless asked for, crystals sealed. free: no cooldowns, mana never runs out.
       sum/n/t0/last: damage the player has dealt to heroes in the current burst (a burst ends after 3 quiet seconds) */
    practice: opts.practice ? { free: false, waves: false, sum: 0, n: 0, t0: 0, last: -9 } : null,
  };
  if (G.practice) G.waveT = 1e9;
  if (one) { G.epic.turtleDone = true; G.epic.lordT = 1e12; }       // no great beasts in a duel, nor in a brawl
  if (wdef) { G.waveT = 1e9; G.epic.turtleDone = true; G.epic.lordT = 1e12; G.plateOff = true; wdNew(); }       // Wave Defense: no minions of the usual kind, no beasts in their pits, no plating; what comes instead comes through the rifts (wdTick)
  // structures
  for (const t of MAP.turrets) {
    if (duel && (t.lane !== 'mid' || t.tier === 2)) continue;       // a duel: the middle lane's outer and inner turrets only
    if (wdef && t.team === RED) continue;       // Wave Defense: the other side has no turrets
    const s = newUnit('turret', t.team, t.x, t.y, { r: 62, maxHp: TURRET_HP[t.tier], armor: 45, mr: 45, ad: TURRET_AD[t.tier], range: t.range || TURRET_RANGE, asp: 1.0, lane: t.lane, tier: t.tier, ramp: 0, tgt: null });
    s.hp = s.maxHp; s.plate = t.tier === 1 && !brawl && !wdef ? PLATES * PLATE_HP : 0; G.turrets.push(s);
  }
  for (const team of [BLUE, RED]) {
    const c = newUnit('crystal', team, MAP.crystal[team].x, MAP.crystal[team].y, { r: 105, maxHp: CRYSTAL_HP, armor: 50, mr: 50, ad: CRYSTAL_AD, range: CRYSTAL_RANGE, asp: 1.0, ramp: 0, tgt: null });
    c.hp = c.maxHp; G.crystals[team] = c;
  }
  updateStructureLocks();
  // heroes
  const need = POS_KEYS;
  const fits = { top: ['Fighter'], jungle: ['Assassin', 'Fighter'], mid: ['Mage'], carry: ['Marksman'], roam: ['Tank', 'Support'] };
  /* keys: the heroes to draw from. A recording made when there were fewer is played with the heroes there were (opts.roster: how many).
     A hero with roles can be drawn for the place of any of them, and plays the role of the place it was drawn for; the player's
     hero plays the role the player chose (opts.player.role).
     A player may ask for a place (pos: one of POS_KEYS) whatever the hero: it is theirs, and the bots of their side take the places
     nobody asked for. Two players of one side may ask for the same place; the side then has more places open than bots to fill
     them, and goes without the ones it can best do without (POS_SPARE, first to last). */
  const keys = opts.roster ? HERO_KEYS.slice(0, opts.roster) : HERO_KEYS;
  const roleAt = (k, pos) => { const rs = HEROES[k].roles; if (rs) for (let i = 0; i < rs.length; i++) if (rs[i].pos === pos && !rs[i].player) return i; return -1; };       // (player: a role only a player takes)
  const roleOf = (def, i) => def.roles ? Math.max(0, Math.min(def.roles.length - 1, i | 0)) : 0, posOf = (def, i) => def.roles ? def.roles[i].pos : def.pos;
  const humans = opts.humans || null; if (humans) G.humans = humans.map(() => null);
  for (const team of [BLUE, RED]) {
    const taken = {}, roster = [];
    const left = opts.practice ? [] : wdef ? (team === BLUE ? WD.places.slice() : []) : duel ? ['mid'] : brawl ? ['mid', 'mid', 'mid', 'mid', 'mid'] : need.slice(), cap = left.length;       // (a brawl: five places, all of them the one lane. Wave Defense: three, a lane each, and nobody on the other side)
    if (humans) humans.forEach((p, seat) => {       // each takes the place it asked for; one that asked for none, the place its hero is made for, or the first that is free
      if (p.team !== team || roster.length >= cap || taken[p.hero]) return;
      const def = HEROES[p.hero], ri = roleOf(def, p.role), asked = wdef ? (left.includes(p.pos) ? p.pos : null) : !one && need.includes(p.pos) ? p.pos : null, want = one ? 'mid' : wdef ? wdPlace(posOf(def, ri)) : posOf(def, ri), pos = asked || (left.includes(want) ? want : left[0]); taken[def.key] = 1;       // (Wave Defense: a lane is one hero's; whoever asks for one that is taken has the first that is free)
      roster.push({ key: def.key, pos, seat, spell: p.spell, skin: p.skin | 0, role: ri, name: typeof p.name === 'string' && p.name ? p.name.slice(0, 14) : '' }); if (left.includes(pos)) left.splice(left.indexOf(pos), 1);
    });
    else if (team === BLUE && opts.player) {
      const def = HEROES[opts.player.hero], ri = roleOf(def, opts.player.role), pos = one ? 'mid' : wdef ? wdPlace(opts.player.pos || posOf(def, ri)) : need.includes(opts.player.pos) ? opts.player.pos : posOf(def, ri); taken[def.key] = 1;
      roster.push({ key: def.key, pos, player: true, spell: opts.player.spell, role: ri });
      left.splice(left.indexOf(pos), 1);
    }
    if (opts.force && opts.force.team === team) { const def = HEROES[opts.force.key], ri = roleOf(def, opts.force.role), pos = posOf(def, ri); if (left.includes(pos)) { taken[def.key] = 1; roster.push({ key: def.key, pos, role: ri }); left.splice(left.indexOf(pos), 1); } }       // tests: put a given hero on a given side
    while (left.length > Math.max(0, cap - roster.length)) left.splice(left.indexOf(POS_SPARE.find(q => left.includes(q))), 1);       // (two players in one place: fewer bots than places)
    if (one) { for (const pos of left) { const pick = duel && opts.foe && team === RED && HEROES[opts.foe.hero] ? opts.foe.hero : null, pool = keys.filter(k => !taken[k]), key = pick || pool[(rnd() * pool.length) | 0]; taken[key] = 1; roster.push({ key, pos, role: pick ? roleOf(HEROES[key], opts.foe.role) : 0 }); } }       // a duel: any hero will do for the other side (or the one asked for)
    else for (const pos of left) {
      const pool = keys.filter(k => !taken[k] && (fits[pos].includes(HEROES[k].cls) || roleAt(k, pos) >= 0) && !(wdef && WD.unfit.includes(k)));
      const key = pool[(rnd() * pool.length) | 0] || keys.find(k => !taken[k]);
      taken[key] = 1; roster.push({ key, pos, role: Math.max(0, roleAt(key, pos)) });
    }
    roster.forEach((r, i) => {
      const a = i / roster.length * TAU, sp = MAP.spawn[team];
      const sk = r.player ? (opts.player.skin | 0) : r.seat != null ? Math.min(r.skin, SKINS[r.key].length - 1) : opts.skins === false ? 0 : (G.seed0 + i * 7 + team * 3 + r.key.length) % SKINS[r.key].length;
      const h = makeHero(r.key, team, sp.x + fcos(a) * 90, sp.y + fsin(a) * 90, sk);
      h.pos = r.pos; if (h.def.roles) { const ro = h.def.roles[r.role | 0]; h.role = r.role | 0; h.cls = ro.cls; h.bld = ro.build; }
      h.sting = h.cls === 'Mage';       // (a temper to begin in, for a hero who has one: a mage's is to sting)
      const d = opts.diffs ? opts.diffs[team] : team === BLUE && opts.player ? 1 : G.diff;       // (diffs: a difficulty for each side)
      if (r.player) { h.isPlayer = true; h.inp = G.input; h.spell = r.spell || h.def.spell; G.player = h; }
      else if (r.seat != null) { h.isPlayer = true; h.inp = newInput(); h.seat = r.seat; if (r.name) h.name = r.name; h.spell = SPELLS[r.spell] ? r.spell : h.def.spell; h.botDiff = d; G.humans[r.seat] = h; }       // (botDiff: how the bot plays that takes this hero over if its player goes)
      else {
        h.spell = r.pos === 'jungle' ? 'retribution' : h.def.spell; if (one && h.spell === 'retribution') h.spell = 'execute';       // (nothing to smite in a duel)
        aiInit(h, r.pos, d);
      }
      if (wdef && h.spell === 'execute') h.spell = 'retribution';       // (no hero to execute in Wave Defense: whoever would have that spell, player or bot, has the one for what comes through the rifts)
      h.retri = h.spell === 'retribution';
    });
  }
  if (brawl) { for (const h of G.heroes) { pracLevel(h, BRAWL.level, !!h.ai); h.gold = h.goldEarned = BRAWL.gold; } G.runes = MAP.runes.map(r => ({ x: r.x, y: r.y, upT: BRAWL.rune0, armT: 0, team: -1 })); }       // a brawl: everybody begins at this level, with this much gold
  if (humans) { G.player = opts.me != null && G.humans[opts.me] ? G.humans[opts.me] : null; G.net = { me: opts.me == null ? -1 : opts.me, turn: 0, out: [], hold: {}, gone: false }; G.pre = NET_PRE; }       // (pre: a match between players waits before it begins, see NET_PRE)
  // jungle camps
  if (!duel) MAP.camps.forEach((c, i) => G.camps.push({ id: i, x: c.x, y: c.y, type: c.type, side: c.side, units: [], respT: brawl ? 20 : c.type === 'small' ? 25 : 30 }));
  if (wdef) wdPeople();
  if (G.kit >= 51 && !one && !wdef) for (const pit of ['turtle', 'lord']) G.camps.push({ id: G.camps.length, x: MAP[pit].x, y: MAP[pit].y, type: 'hoard', pit, side: NEUTRAL, units: [], respT: GILD.first });       // Gildbacks, in the pits (GILD)
  if (typeof aiCost === 'function') { aiCost(BLUE); aiCost(RED); }       // the bots' map of ground to stay off, made now and not in the middle of a fight
  if (opts.rec && G.player && !G.practice) G.rec = recNew(opts);
  return G;
}
function newInput() { return { mx: 0, my: 0, atk: false, atkMode: 0, fresh: false, tgtHint: null }; }
const DUEL_LANES = ['mid'], LANES_M = ['mid', 'top', 'bot'];
function newUnit(kind, team, x, y, o) {
  const u = Object.assign({
    id: ++G.uid, kind, team, x, y, r: 30, hp: 1, maxHp: 1, armor: 0, mr: 0, ad: 0, range: 120, asp: 1, ms: 0, msBase: 0,
    face: team === RED ? Math.PI * 0.75 : -Math.PI / 4, vx: 0, vy: 0, atkCd: 0, windT: 0, windup: 0.25, windTgt: null,
    buffs: [], stunT: 0, rootT: 0, tauntT: 0, tauntBy: null, shields: [], dead: false, vis: [true, true], bush: -1, revealT: 0,
    lastDmgT: -99, lastHeroHit: null, lastHeroHitT: -99, anim: rnd() * 10, atkAnim: 0, flash: 0, moving: false,
  }, o);
  G.units.push(u); return u;
}
function makeHero(key, team, x, y, skin) {
  const def = heroDef(key);
  const h = newUnit('hero', team, x, y, {
    def, key, name: def.name, skin: skin | 0, look: heroLook(key, skin), castN: 0, castI: 0, r: 36, level: 1, xp: 0, gold: 300, goldEarned: 300, items: [], itemStats: {},
    sk: def.skills.length > 3 ? sk5() : [0, 0, def.freeUlt ? 1 : 0], cds: sk5(), chg: sk5(), chT: sk5(), form: 0, sp: 1, spell: def.spell, spellCd: 0, mp: 1, maxMp: 1, ap: 0,
    kills: 0, deaths: 0, assists: 0, streak: 0, multi: 0, lastKillT: -99, dmgLog: {},
    boon: 0, wet: false, shellT: 0,       // boon: the bits of Riverback's blessing it holds (BOON_*); wet: the wind has it, in the water; shellT: when its shell was last raised
    stats: { dmgHero: 0, dmgTurret: 0, taken: 0, heal: 0, cs: 0, plate: 0, inP: 0, inM: 0, inB: 0, got: 0, shd: 0 }, plateAcc: 0,       // (inP, inM: the physical and the magic damage the other side's heroes have aimed at it, before its armour; inB: how much of that by basic attacks; got: what has mended it; shd: what its shields have taken for it. The bots read these when they choose what to buy)
    respawnT: 0, recallT: 0, dash: null, leap: null, disp: null, castLock: 0, castAnim: 0, z: 0,
    mvx: 0, mvy: 0, atkTarget: null, chase: false, aggroT: -99, lastCombatT: -99, isPlayer: false, ai: null, inp: null, seat: -1,       // inp: what its player is holding (a hero with a player); seat: which player, in a networked match
    pos: 'top', role: 0, cls: def.cls, bld: null, retri: false, melee: def.melee, pv: {}, has: {}, reviveT: 0, reviveCd: 0, wardCd: 0,       // role, cls, bld: the role it is played in, that role's class and build (heroes with more than one)
    healCd: 0, mend: null, flurry: null, tie: null, actCd: 0, actN: 0, dlog: [], recap: null, re: [null, null, null], castT: [-9, -9, -9, -9, -9],       // re[i]: what skill i left behind for its second cast { until, ready, ... }
  });
  recalc(h); h.hp = h.maxHp; h.mp = h.maxMp;
  G.heroes.push(h); return h;
}

/* ---------------- stats ---------------- */
/* What the bag is worth. Each item's numbers are added up, a second copy of the same complete item too (KIT_V 24: canBuy), but not
   everything of a second copy counts again: its Move Speed and its penetration do not (ITEM_ONCE), and its passive does not either
   (h.has knows that an item is held, not how many of it). Parts were always free to repeat, and add up in full as they always did. */
const ITEM_ONCE = { ms: 1, ppen: 1, ppenP: 1, mpen: 1, mpenP: 1 };
function recalcItems(h) {
  const s = {}, n = {};
  for (const k of h.items) { const it = ITEMS[k], again = !it.part && n[k] === 1; n[k] = 1; for (const p in it) if (typeof it[p] === 'number' && p !== 'cost' && !(again && ITEM_ONCE[p] === 1)) s[p] = (s[p] || 0) + it[p]; }
  h.itemStats = s; h.has = {}; for (const k of h.items) h.has[k] = 1;
}
function recalc(h) {
  const b = h.def.base, l = h.level - 1, it = h.itemStats;
  let ad = 0, adP = 0, ap = 0, as = 0, armor = 0, mr = 0, ls = 0, range = 0, cdr = 0, slowMul = 1, haste = 0, noSlow = false, mpR = 0, asK = 1, asCap = 2.5, asCapK = 1;       // (asK, asCap: Inspire's; asCapK: the Leaden Hauberk's)
  for (const f of h.buffs) {
    if (f.asMul) { asK *= f.asMul; if (f.asCap > asCap) asCap = f.asCap; if (f.asCapK) asCapK *= f.asCapK; }
    if (f.ad) ad += f.ad; if (f.adP) adP += f.adP; if (f.ap) ap += f.ap; if (f.as) as += f.as; if (f.armor) armor += f.armor; if (f.mr) mr += f.mr;
    if (f.ls) ls += f.ls; if (f.range) range += f.range; if (f.cdr) cdr += f.cdr; if (f.mpR) mpR += f.mpR;
    if (f.msMul) { if (f.msMul < 1) slowMul = Math.min(slowMul, f.msMul); else haste += f.msMul - 1; }
    if (f.noSlow) noSlow = true;
  }
  const oldMax = h.maxHp;
  const fm0 = h.form && h.def.forms ? h.def.forms : null;
  h.maxHp = b.hp + b.hpG * l + (it.hp || 0) + (fm0 && fm0.hp ? fm0.hp(h) : 0);       // (forms.hp: the Stormhorn's own)
  if (h.wdK) h.maxHp *= h.wdK;       // (a fallen hero of Wave Defense)
  h.maxMp = h.def.energy ? ENERGY_MAX : b.mp + b.mpG * l + (it.mp || 0);       // (energy: Focus, a bar of one size whatever she carries)
  h.ad = (b.ad + b.adG * l + (it.ad || 0) + ad) * (1 + adP);
  h.ap = ((it.ap || 0) + ap + (h.def.steal ? (h.pv.pg | 0) * LT_PAGE : 0)) * (h.has.zenith ? 1.2 : 1);
  h.armor = b.armor + b.armorG * l + (it.armor || 0) + armor + (fm0 ? fm0.tough : 0);
  h.mr = b.mr + b.mrG * l + (it.mr || 0) + mr + (fm0 ? fm0.tough : 0);
  const fm = h.form && h.def.forms ? h.def.forms : null;       // the second form fights hand to hand
  h.asp = Math.min(asCap * asCapK, b.as * (1 + (b.asG * l + (it.as || 0) + as + (fm ? fm.as : 0)) / 100) * asK);
  h.range = (fm ? fm.range : b.range) + range + (h.def.lethal && lethalReady(h) ? LETHAL_RANGE : 0); h.melee = fm ? true : !!h.def.melee;
  h.crit = (it.crit || 0) / 100 + (h.def.lethal && h.sk ? SNIPE_CRIT * h.sk[2] : 0); h.critDmg = h.has.reaver ? 2.2 : 1.85; h.ls = ((it.ls || 0) + ls) / 100; h.sv = (it.sv || 0) / 100;
  h.cdr = Math.min(h.has.wellspring ? WELL_CAP : CDR_CAP, ((it.cdr || 0) + cdr) / 100);
  h.ppen = it.ppen || 0; h.ppenP = (it.ppenP || 0) / 100; h.mpen = it.mpen || 0; h.mpenP = (it.mpenP || 0) / 100;
  h.hpRegen = b.hpRegen + l * 0.7 + (it.hpRegen || 0);
  h.mpRegen = h.def.energy ? ENERGY_REGEN * (h.camo ? 2 : 1) : b.mpRegen + l * 0.28 + h.maxMp * (mpR + (h.has.scepter ? 0.01 : 0));
  if (h.boon & BOON_CHAOS) { h.hpRegen += h.maxHp * BOON_HP; if (!h.def.energy) h.mpRegen += h.maxMp * BOON_MP; }
  h.msBase = b.ms + (it.ms || 0);
  h.ms = Math.max(110, h.msBase * (1 + haste) * (noSlow ? 1 : slowMul));
  if (h.boon & BOON_WIND) { h.wet = !h.dead && inWater(h.x, h.y); if (h.wet) h.ms *= WIND_MS; }       // (wet: the wind has him)
  if (oldMax > 1 && h.maxHp > oldMax) h.hp += h.maxHp - oldMax;
  if (h.hp > h.maxHp) h.hp = h.maxHp; if (h.mp > h.maxMp) h.mp = h.maxMp;
}
function skillCd(s, lv) { return s.max > 1 ? lerp(s.cd[0], s.cd[1], (lv - 1) / (s.max - 1)) : s.cd[0]; }
/* A skill that keeps more than one cast ready (charges, as of the kit chKit: Senka's Silk Tether, two since kit 29). h.chg[i]: how
   many of them are spent; h.chT[i]: how long until the next one is back (they come back one at a time, each after the skill's
   cooldown). h.cds[i] stays what every asker of it takes it for, the time until the skill can be cast: the gap after a cast
   that left another ready, or the wait for one to come back. */
function chargesOf(s) { return s.charges > 1 && G.kit >= (s.chKit || 0) ? s.charges : 0; }
function chargesLeft(h, i) { const n = i === 2 && h.st ? 0 : chargesOf(skDef(h, i)); return n ? n - h.chg[i] : -1; }       // (-1: not a skill of that kind)
function skillCost(s, lv) { const c = s.costWas && G.kit < s.costWas.kit ? s.costWas.v : s.cost; return Math.round(s.max > 1 ? lerp(c[0], c[1], (lv - 1) / (s.max - 1)) : c[0]); }       // (costWas: what it cost in matches of an older kit)
/* A hero with two forms keeps a second set of skills in `alt`; whichever form he is in decides what a slot casts. */
/* A fourth skill (Zarek's, from KIT_V 48), on the W key. Its state is slot SK_W of a hero's skill arrays (sk, cds, chg, chT, re,
   castT), and a cast of it is asked for as skill SK_W: slot 3 is the battle spell's when a cast is asked for, and never a skill's.
   In the hero's own list of skills it is the fourth (skills[3]). The arrays are five long for every hero; only one with a fourth
   skill ever reads the last. slotsOf: the slots a hero has; basicsOf: the ones that are not the ultimate, in the order a bot
   reaches for them; combOf: everything, in the order a bot fights with it. */
const SK_W = 4, skIx = i => i === SK_W ? 3 : i, four = h => h.def.skills.length > 3;
const SLOTS3 = [0, 1, 2], SLOTS4 = [0, 1, 2, SK_W], BASIC2 = [0, 1], BASIC3 = [0, SK_W, 1], COMB3 = [2, 0, 1];
const slotsOf = h => four(h) ? SLOTS4 : SLOTS3, basicsOf = h => four(h) ? BASIC3 : BASIC2, combOf = h => h.def.comb || COMB3;
const skLv = (h, i) => i === 2 && h.st ? h.st.lv : h.sk[i];       // the level a slot's skill is cast at (Ravel: what he has stolen has a level of its own)
const sk5 = () => [0, 0, 0, 0, 0];
function skDef(h, i) { if (i === 2 && h.st) return h.st.s; const s = h.def.skills[skIx(i)]; return h.form && s.alt ? s.alt : s; }
function baseSk(h) { return four(h) ? sk5() : [0, 0, h.def.freeUlt ? 1 : 0]; }       // freeUlt: the ultimate (a change of form) is known from the start
function canLevel(h, i) {
  if (h.sp < 1 || i === 3 || i > SK_W) return false; const s = h.def.skills[skIx(i)]; if (!s) return false;
  if (h.sk[i] >= s.max) return false;
  if (i === 2) return h.sk[2] < Math.floor(h.level / 4) + (h.def.freeUlt ? 1 : 0);
  return true;
}
function levelSkill(h, i) { if (!canLevel(h, i)) return false; h.sk[i]++; h.sp--; return true; }
function levelLow(h) { let b = -1; for (const i of basicsOf(h)) if (canLevel(h, i) && (b < 0 || h.sk[i] < h.sk[b])) b = i; return b >= 0 && levelSkill(h, b); }       // a hero with three skills besides the ultimate: the one furthest behind (ties: in the order of basicsOf)
/* What buying `key` would take: the parts of its recipe the hero already holds are used up (each held part once) and come off the price. */
function recipeUse(h, key) {
  const it = ITEMS[key], used = []; let price = it.cost;
  if (it.from) for (const c of it.from) { const i = h.items.findIndex((k, j) => k === c && !used.includes(j)); if (i >= 0) { used.push(i); price -= ITEMS[c].cost; } }
  return { price, used };
}
function itemPrice(h, key) { return recipeUse(h, key).price; }
function missingParts(h, key) { const it = ITEMS[key], have = h.items.slice(), out = []; for (const c of it.from || []) { const i = have.indexOf(c); if (i >= 0) have.splice(i, 1); else out.push(c); } return out; }
function canBuy(h, key) {
  const it = ITEMS[key]; if (!it) return false;
  if (G.brawl && h.out) return false;       // a brawl: the shop is open only in the circle a hero comes to life in
  const u = recipeUse(h, key);
  if (h.gold < u.price || h.items.length - u.used.length >= 6) return false;
  if (!it.part && G.kit < 24 && h.items.includes(key)) return false;       // (before kit 24: one of each complete item. Since then a second of the same may be bought, and a third: what of it counts again is recalcItems's business. Parts could always repeat.)
  if (it.boots && h.items.some((k, i) => ITEMS[k].boots && !u.used.includes(i))) return false;
  return true;
}
function buyItem(h, key) {
  if (!canBuy(h, key)) return false; const u = recipeUse(h, key);
  h.gold -= u.price; h.items = h.items.filter((k, i) => !u.used.includes(i)); h.items.push(key); recalcItems(h); recalc(h); return true;
}
/* The next purchase towards the recommended build: the item itself once it can be paid for, until then its dearest part that can.
   A part is only bought if the rest of the recipe still fits in the bag afterwards. */
function nextStep(h) {
  const k = nextBuild(h); if (!k) return null;
  if (canBuy(h, k)) return k;
  let best = null; const miss = missingParts(h, k), room = 6 - h.items.length;
  if (room < 1) return null;
  for (const c of miss) if (canBuy(h, c) && (!best || ITEMS[c].cost > ITEMS[best].cost)) best = c;
  return best;
}
function sellItem(h, slot) { const k = h.items[slot]; if (!k || (G.brawl && h.out)) return false; h.gold += Math.round(ITEMS[k].cost * 0.6); h.items.splice(slot, 1); recalcItems(h); recalc(h); return true; }
function nextBuild(h) { for (const k of (h.ai && h.ai.build) || h.bld || h.def.build) if (!h.items.includes(k)) return k; return null; }       // a bot's build answers the other side (aiBuild)
function giveGold(h, n) { h.gold += n; h.goldEarned += n; }
function giveXp(h, n) {
  if (h.level >= 15) return;
  h.xp += n;
  while (h.level < 15 && h.xp >= xpNeed(h.level)) {
    h.xp -= xpNeed(h.level); h.level++; h.sp++;
    recalc(h); h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.08); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.1);
    fx('level', h.x, h.y, { id: h.id });
    if (h === G.player) sfx('level', h.x, h.y);
  }
  if (h.level >= 15) h.xp = 0;
}
function shareXp(team, x, y, amt, rad, bonusFor) {
  const hs = G.heroes.filter(h => h.team === team && !h.dead && hyp(h.x - x, h.y - y) < rad);
  if (bonusFor && !hs.includes(bonusFor) && !bonusFor.dead) hs.push(bonusFor);
  if (!hs.length) return;
  const m = XP_SHARE[Math.min(hs.length, 5) - 1];
  for (const h of hs) giveXp(h, amt * m);
}

/* ---------------- queries ---------------- */
function enemiesIn(team, x, y, r) {
  const out = [];
  for (const u of G.units) {
    if (u.dead || u.team === team || u.kind === 'turret' || u.kind === 'crystal' || u.away === true) continue;       // (away: Odile, in the glass)
    const dx = u.x - x, dy = u.y - y, rr = r + u.r * 0.6;
    if (dx * dx + dy * dy <= rr * rr) out.push(u);
  }
  return out;
}
function enemiesInCone(team, x, y, r, ang, half) {
  return enemiesIn(team, x, y, r).filter(u => {
    const d = hyp(u.x - x, u.y - y); if (d < u.r + 30) return true;
    let da = fatan2(u.y - y, u.x - x) - ang; da = fatan2(fsin(da), fcos(da));
    return Math.abs(da) <= half + fatan2(u.r * 0.6, d);
  });
}
function alliesIn(team, x, y, r) { return G.heroes.filter(h => h.team === team && !h.dead && hyp(h.x - x, h.y - y) <= r + h.r * 0.6); }
function nearestEnemyHero(h, tx, ty, searchR, maxFromHero) {
  let best = null, bd = 1e9;
  for (const e of G.heroes) {
    if (e.team === h.team || e.dead || !e.vis[h.team] || ((G.night[h.team] > G.t || h.blindT > G.t) && nightFar(h, e))) continue;
    if (hyp(e.x - h.x, e.y - h.y) > maxFromHero) continue;
    const d = hyp(e.x - tx, e.y - ty); if (d <= searchR && d < bd) { bd = d; best = e; }
  }
  return best;
}
function canTarget(src, t) {
  if (!t || t.dead || t.locked) return false;
  if (t.team === src.team) return false;
  if (t.team !== NEUTRAL && src.team !== NEUTRAL && !t.vis[src.team]) return false;
  if ((G.night[src.team] > G.t || src.blindT > G.t) && nightFar(src, t)) return false;       // in the dark, or blinded (Hana's storm): nothing further off than he can see himself
  return true;
}
/* how far a hero's basic attack reaches at this target. A Long Shot's extra reach (Sorrel) is in h.range while one is ready, and is
   not for turrets and crystals: it is never fired at them, and nothing is to out-reach a turret. */
function reachTo(h, t) { return h.def.lethal && (t.kind === 'turret' || t.kind === 'crystal') && lethalReady(h) ? h.range - LETHAL_RANGE : h.range; }
function minionsNear(team, x, y, r) { let n = 0; for (const u of G.units) if (u.kind === 'minion' && u.team === team && !u.dead && hyp(u.x - x, u.y - y) < r) n++; return n; }

/* ---------------- status ---------------- */
function addBuff(u, b) {
  if (u.dead) return;
  for (let i = 0; i < u.buffs.length; i++) if (u.buffs[i].k === b.k) { u.buffs[i] = b; return; }
  u.buffs.push(b);
}
/* ---------------- what killed a hero: the death recap ----------------
   Every blow a hero takes and everything that holds him down is written to his log with who did it and what it is called. G.cx is
   the skill at work right now: set while a skill's own code runs and carried by whatever it leaves behind (shots, areas, leaps,
   dashes), so damage that lands seconds later is still put down to the right skill. When he dies the last ten seconds become his
   recap. */
const RECAP_SPAN = 10;
function whoOf(u) {
  if (!u) return { wk: 'other', who: 'The wilds', key: '', skin: 0, wid: 0, team: NEUTRAL };
  if (u.kind === 'hero') return { wk: 'hero', who: u.name, key: u.key, skin: u.skin, wid: u.id, team: u.team };
  if (u.kind === 'clone') return { wk: 'hero', who: u.name, key: u.key, skin: u.skin, wid: u.owner.id, team: u.team };
  if (u.kind === 'turret') return { wk: 'turret', who: 'Turret', key: '', skin: 0, wid: 0, team: u.team };
  if (u.kind === 'crystal') return { wk: 'turret', who: 'Enemy fountain', key: '', skin: 0, wid: 0, team: u.team };
  if (u.kind === 'minion') return { wk: 'minion', who: u.fk ? u.name : u.mtype === 'lord' ? 'Shardlord' : 'Minions', key: u.mtype, skin: 0, wid: 0, team: u.team };
  return { wk: 'monster', who: u.name || 'Creep', key: u.mtype || '', skin: 0, wid: 0, team: NEUTRAL };
}
function hitName(src, f) {
  if (f.n) return [f.n, f.ic || 'orb'];
  if (!src) return ['Unknown', 'orb'];
  if (src.kind === 'hero') {
    const pv = src.def.passive, cx = G.cx;
    if (f.reflect) return [ITEMS.ironbark.name, ITEMS.ironbark.ic];
    if (f.skip) return [pv ? pv.name : 'Skip', pv ? pv.ic : 'arrow'];
    if (f.basic) return ['Basic attack', 'sword'];
    if (cx && cx.h === src) return [cx.n, cx.ic];
    return pv ? [pv.name, pv.ic] : ['Ability', 'orb'];
  }
  if (src.kind === 'turret') return ['Turret shot', 'tower'];
  if (src.kind === 'crystal') return ['Fountain beam', 'home'];
  if (src.kind === 'clone') return src.lan ? ['Incense Echoes', 'incense'] : ['Echoes', 'echo'];       // (an echo's blows are put down to the skill that made it, as every blow is to its skill)
  if (src.kind === 'minion') return [src.fk ? (f.basic ? 'Attack' : 'Slam') : src.mtype === 'lord' ? (f.basic ? 'Shardlord strike' : 'Shardlord slam') : src.mtype === 'siege' ? 'Siege minion' : src.mtype === 'ranged' ? 'Ranged minion' : 'Melee minion', 'pawn'];
  return [f.basic ? 'Attack' : 'Slam', 'claws'];
}
function logHit(src, tgt, a, abs, type, f) {
  const L = tgt.dlog, w = whoOf(src), nm = hitName(src, f);
  L.push({ t: G.t, a, abs, ty: type, n: nm[0], ic: nm[1], wk: w.wk, who: w.who, key: w.key, skin: w.skin, wid: w.wid, team: w.team, crit: f.crit === true, hp: Math.max(0, tgt.hp) });
  if (L.length > 240) L.splice(0, 80);
}
function logHold(u, cc, d, p) {       // a stun, root, slow or pull that took hold of a hero, and whose skill it was
  if (u.kind !== 'hero' || !u.dlog || !(d > 0)) return;
  const cx = G.cx, h = cx && cx.h && cx.h.team !== u.team ? cx.h : null, w = h ? whoOf(h) : null;
  u.dlog.push({ t: G.t, cc, d, p: p || 0, n: h ? cx.n : '', ic: h ? cx.ic : '', who: w ? w.who : '', key: w ? w.key : '', skin: w ? w.skin : 0, wid: w ? w.wid : 0 });
}
function makeRecap(u, kh, src, assists) {
  const k = whoOf(src || kh), log = u.dlog.filter(e => e.t >= G.t - RECAP_SPAN);       // killer: whoever struck the last blow; credit: the hero the kill went to, when that is someone else
  u.recap = { t: G.t, n: u.deaths, killer: k, credit: kh && kh !== src ? whoOf(kh) : null, assists: assists.map(a => ({ who: a.name, key: a.key, skin: a.skin, wid: a.id })), log, level: u.level, maxHp: u.maxHp, x: u.x, y: u.y };
  u.dlog = [];
}
function hasBuff(u, k) { for (const b of u.buffs) if (b.k === k) return b; return null; }
/* what is left of a stun, a root, a taunt or a throw on somebody who shrugs a part of it off (a buff with `ten`: Halvar's Tempered Focus) */
function holdK(u) { if (u.kind === 'hero') for (const b of u.buffs) if (b.ten) return 1 - b.ten; return 1; }
/* Two kinds of protection a hero can stand under. steady: nothing can stun, root or move him (a shield that steadies its bearer).
   immune: that, and no slow or mark sticks either (the totem). What is turned away is shown, a couple of times a second at most. */
function steadyOf(u) { if (u.kind !== 'hero') return null; for (const b of u.buffs) if (b.steady || b.immune) return b; return null; }
/* KIT_V 23: two holds go through the totem (pierce): the stun of Tempest Beam and the taunt of Brazen Call. A shield that steadies its
   bearer still turns them away; Unshaken does not, and it is shown giving way. */
function steadyFor(u, pierce) { if (!pierce) return steadyOf(u); if (u.kind !== 'hero') return null; let sb = null, im = null; for (const b of u.buffs) { if (b.immune) im = b; else if (b.steady) sb = b; } if (!sb && im) fx('pierce', u.x, u.y, { id: u.id, c: im.shell || '#ffffff' }); return sb; }
function immuneOf(u) { if (u.kind !== 'hero') return null; for (const b of u.buffs) if (b.immune) return b; return null; }
function blocked(u, b) { if (G.t - (u.blockT || -9) > 0.45) { u.blockT = G.t; fx('block', u.x, u.y, { id: u.id, c: b.shell || b.aura || '#ffffff', ci: b.ci, all: !!b.immune }); } }
function slow(u, pct, dur) { if (u.kind === 'turret' || u.kind === 'crystal' || u.dead || u.away === true) return; const im = immuneOf(u); if (im) { blocked(u, im); return; } if (!(u.kind === 'hero' && hasBuff(u, 'sprint') && hasBuff(u, 'sprint').noSlow)) logHold(u, 'slow', dur, pct); addBuff(u, { k: 'slow' + Math.round(pct * 100), t: dur, msMul: 1 - (u.epic ? pct * 0.4 : pct) }); }
function stun(u, dur, pierce) { if (u.kind === 'turret' || u.kind === 'crystal' || u.dead || u.away === true) return; const sb = steadyFor(u, pierce); if (sb) { blocked(u, sb); return; } if (u.epic) dur *= 0.35; if (u.has && u.has.wardboots) dur *= 0.75; dur *= holdK(u); logHold(u, 'stun', dur); u.stunT = Math.max(u.stunT, dur); u.windT = 0; if (u.kind === 'hero') { u.recallT = 0; } }
/* Thrown into the air: helpless until it comes down. It holds like a stun, and the same things shrug it off or shorten it; the height
   (u.z) is for the eye. A hero in the middle of a leap of his own is only stunned: he is in the air already. */
function knockUp(u, dur, ht) {
  if (u.kind === 'turret' || u.kind === 'crystal' || u.dead || u.locked) return false;       // (locked: a hero in the middle of being brought back, whom nothing touches)
  const sb = steadyOf(u); if (sb) { blocked(u, sb); return false; }
  if (u.epic) dur *= 0.35; if (u.has && u.has.wardboots) dur *= 0.75; dur *= holdK(u);
  logHold(u, 'air', dur); u.stunT = Math.max(u.stunT, dur); u.windT = 0; if (u.kind === 'hero') u.recallT = 0;
  if (!u.leap) u.air = { t: 0, dur, h: (ht || 150) * (u.epic ? 0.25 : 1), z0: u.z || 0 };
  fx('air', u.x, u.y, { id: u.id, dur, big: u.r > 45 ? 1 : 0 }); sfx('whoosh', u.x, u.y); return true;
}
function root(u, dur) { if (u.kind === 'turret' || u.kind === 'crystal' || u.dead || u.away === true) return; const sb = steadyOf(u); if (sb) { blocked(u, sb); return; } if (u.epic) dur *= 0.35; if (u.has && u.has.wardboots) dur *= 0.75; dur *= holdK(u); logHold(u, 'root', dur); u.rootT = Math.max(u.rootT, dur); if (u.kind === 'hero') { u.dash = null; u.recallT = 0; } }
/* Taunted: for a moment a unit can do nothing but come at whoever called it out and hit him with its basic attack. No skill, no
   spell, no item, no recall, no step of its own choosing. Whatever shrugs off a stun shrugs this off and whatever shortens one
   shortens this. It ends early if whoever called it out falls or cannot be touched. Returns whether it took hold. */
function taunt(u, by, dur, pierce) {
  if (u.kind === 'turret' || u.kind === 'crystal' || u.dead || u.locked || !by || by.dead || by === u) return false;
  const sb = steadyFor(u, pierce); if (sb) { blocked(u, sb); return false; }
  if (u.epic) dur *= 0.35; if (u.has && u.has.wardboots) dur *= 0.75; dur *= holdK(u);
  logHold(u, 'taunt', dur); u.tauntT = Math.max(u.tauntT || 0, dur); u.tauntBy = by; if (u.windTgt !== by) u.windT = 0;
  if (u.kind === 'hero') { u.dash = null; u.recallT = 0; u.atkTarget = by; u.chase = true; }
  else if (u.kind === 'minion' || u.kind === 'clone') { u.tgt = by; u.thinkT = Math.max(u.thinkT, dur); }
  else if (u.kind === 'monster') { u.aggro = by; u.calmT = 0; }
  by.revealT = Math.max(by.revealT, G.t + dur);       // (whoever is called out sees who is calling)
  fx('taunt', u.x, u.y, { id: u.id, by: by.id, dur: u.tauntT }); return true;
}
function shield(u, amt, dur) { u.shields.push({ v: amt, t: dur }); }
/* Withered (KIT_V 27): for t seconds what mends this hero mends WITHER_K as much (heal, and what he mends by himself), and a shield
   on him is worth WITHER_K as much (dmg). One state whatever brought it on: the longest of them holds. */
function wither(u, t) {
  if (u.kind !== 'hero' || u.dead || u.locked) return;
  const b = hasBuff(u, 'wither'); if (b) { if (b.t < t) b.t = t; return; }
  addBuff(u, { k: 'wither', t }); fx('wither', u.x, u.y, { id: u.id });
}
/* Alight (the Cinderbrand's Sear): SEAR_PCT of its max health a second, a part of it every SEAR_TICK, for SEAR_T from the last time
   it was set alight. Like a sting it is the hurt of something left in the target: it makes no fight of it (dmg, f.dot). */
function sear(h, e) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal') return;
  const s = e.sear && e.sear.until > G.t ? e.sear : null;
  e.sear = { until: G.t + SEAR_T, next: s ? s.next : G.t + SEAR_TICK, by: h.id };
}
function searTick(u) {       // (called for every unit that is alight, every step)
  const s = u.sear; if (u.dead) { u.sear = null; return; }
  if (G.t >= s.next) {
    s.next += SEAR_TICK; const h = unitById(s.by);
    if (h) { let a = u.maxHp * SEAR_PCT; if (u.kind !== 'hero' && a > SEAR_CAP) a = SEAR_CAP; dmg(h, u, a * SEAR_TICK, 'magic', { dot: true, noVamp: true, n: ITEMS.cinderbrand.name, ic: ITEMS.cinderbrand.ic }); }
  }
  if (u.sear === s && (u.dead || G.t >= s.until)) u.sear = null;
}
function shieldOf(u) { let s = 0; for (const x of u.shields) s += x.v; return s; }
function heal(src, u, amt) {
  if (u.dead) return 0;
  const hp = src && src.kind === 'hero' ? src.def.passive : null;
  if (hp && hp.healMul) amt *= hp.healMul(src, u);
  const wk = u.kind === 'hero' && hasBuff(u, 'wither') ? 1 : 0; if (wk) amt *= WITHER_K;       // withered
  const a = Math.min(amt, u.maxHp - u.hp); u.hp += a; if (u.kind === 'hero') u.stats.got += a;
  if (hp && hp.healed && a > 0) hp.healed(src, u);
  if (src && src.kind === 'hero' && src !== u) src.stats.heal += a; else if (src && src.kind === 'hero') src.stats.heal += a * 0.5;
  if (a > 8) fx('heal', u.x, u.y, wk ? { v: a, tgt: u.id, src: src ? src.id : 0, w: 1 } : { v: a, tgt: u.id, src: src ? src.id : 0 });
  return a;
}

/* ---------------- damage & death ---------------- */
function dmg(src, tgt, amt, type, f) {
  if (!tgt || tgt.dead || tgt.locked || G.over) return 0;
  if (tgt.tpG > G.t) return 0;       // (somebody is on his way to it by Teleport: it cannot be hurt until he is there)
  f = f || {};
  if (tgt.kind === 'ward') return wardStruck(src, tgt, f);
  if (tgt.lan) return lanStruck(src, tgt, f);       // (a Lantern Echo of Halvar's counts blows, not damage)
  const structure = tgt.kind === 'turret' || tgt.kind === 'crystal';
  if (structure && !f.basic) return 0;
  let a = amt;
  if (type === 'phys') { let ar = tgt.armor; if (tgt.shredT > G.t) ar *= 1 - tgt.shredK; if (f.penP) ar *= 1 - f.penP; if (src) ar = ar * (1 - (src.ppenP || 0)) - (src.ppen || 0); if (f.pen) ar -= f.pen; a *= 100 / (100 + Math.max(0, ar)); }       // (pen: armour this one blow goes through: Inspire's; penP: a share of it: Vance's Siege Blast on a full gauge)
  else if (type === 'magic') { let mr = tgt.mr; if (src) mr = mr * (1 - (src.mpenP || 0)) - (src.mpen || 0); a *= 100 / (100 + Math.max(0, mr)); const im = immuneOf(tgt); if (im && im.mres) a *= 1 - im.mres; }
  if (structure && src && !src.fk && minionsNear(src.team, tgt.x, tgt.y, tgt.range + 60) === 0) a *= 0.4;         // backdoor protection (not against what comes through the rifts: those come for the walls from wherever they stand)
  if (structure && src) { tgt.hitBy = src; tgt.hitT = G.t; }
  if (src) {
    if (src.numbT > G.t) a *= 1 - NUMB_K;       // (numbed by Nerith's nettles)
    if (src.frayT > G.t) a *= 1 - src.frayK;       // (frayed by Ravel's bolt)
    if (f.skill && G.cx && G.cx.amp && G.cx.h === src) a *= G.cx.amp;       // (a skill Ravel has stolen from somebody who lives by his Attack)
    if (src.kind === 'minion' && tgt.kind === 'hero') a *= 0.75;
    if (src.fk && src.kind === 'hero') a *= structure ? src.wdD * WD.fallen.wall : src.wdD;       // (a fallen hero of Wave Defense)
    if (src.kind === 'hero' && tgt.kind === 'monster' && src.retri) a *= 1.25;
    if (src.kind === 'monster' && tgt.kind === 'hero' && tgt.retri) a *= 0.75;
    if (src.kind === 'hero' && tgt.kind === 'minion' && f.skill) a *= 1.1;
    if (src.kind === 'hero') {
      const pv = src.def.passive; if (pv && pv.dmgMul) a *= pv.dmgMul(src, tgt, f);
      if (src.has.giantslayer && tgt.maxHp > src.maxHp) a *= 1.1;
      if (tgt.kind === 'hero' && src.team !== tgt.team && (src.has.glaive || src.has.cinderbrand)) { if (src.has.glaive && (tgt.itemStats.hp || 0) > (src.itemStats.hp || 0)) a *= 1 + TOPPLE_K; if (a > 0) wither(tgt, WITHER_T); }       // Sawtooth Glaive, Cinderbrand
      if (f.skill && src.has.stormorb && tgt.hp > tgt.maxHp * 0.7) a *= 1.1;
      if (src.has.ruinblade && !structure && tgt.hp < tgt.maxHp * RUIN_AT) { const rb = hasBuff(src, 'ruin'); if (!rb) { if (f.basic && type === 'phys') a *= 1 + RUIN_K; fx('ruin', src.x, src.y, { id: src.id }); } addBuff(src, { k: 'ruin', t: RUIN_T, adP: RUIN_K }); }       // Blade of Ruin (the blow that wakes it is already the stronger for it, if it is a basic attack)
    }
  }
  if ((G.duel || G.brawl) && structure) a *= duelRush();
  if (tgt.med && type !== 'true') a *= 1 - (src && (src.kind === 'turret' || src.kind === 'crystal') ? AN_DR_T : AN_DR);       // Odile on her knees (Anneal)
  if (tgt.siege && type !== 'true') a *= 1 - SG_DR;       // Vance at anchor (Siege Barrage)
  if (tgt.pv && tgt.pv.pal && type !== 'true') a *= 1 - PALM_DR;       // Halvar drawing breath (Aether Palm)
  let left = a;
  if (tgt.shields.length) {
    if (tgt.kind === 'hero' && hasBuff(tgt, 'wither')) { for (const s of tgt.shields) { const use = Math.min(s.v * WITHER_K, left); s.v -= use / WITHER_K; left -= use; if (left <= 0) break; } }       // withered: a shield is worth WITHER_K as much
    else for (const s of tgt.shields) { const use = Math.min(s.v, left); s.v -= use; left -= use; if (left <= 0) break; }
    if (tgt.kind === 'hero') tgt.stats.shd += a - left;
  }
  if (tgt.kind === 'hero' && left >= tgt.hp && tgt.has.bastion && tgt.reviveCd <= G.t) {
    tgt.hp = 1; tgt.reviveT = 2; tgt.reviveCd = G.t + 150; tgt.locked = true; tgt.buffs = tgt.buffs.filter(b => b.k === 'azure' || b.k === 'crimson'); tgt.stunT = tgt.rootT = 0; tgt.tauntT = 0; tgt.tauntBy = null; tgt.tie = null; tgt.dash = tgt.leap = tgt.disp = tgt.air = null; tgt.z = 0; tgt.windT = 0; tgt.atkTarget = null; tgt.recallT = 0; tgt.mvx = tgt.mvy = 0;
    fx('revive', tgt.x, tgt.y, { id: tgt.id }); sfx('ult', tgt.x, tgt.y); ev({ t: 'revive', id: tgt.id });
    return a;
  }
  if (tgt.plate > 0 && left > 0) left -= plateHit(src, tgt, left);
  if (tgt.dummy) left = Math.min(left, tgt.hp - 1);       // a practice dummy cannot be killed
  if (G.practice && src && src.isPlayer && tgt.kind === 'hero') { const P = G.practice; if (G.t - P.last > 3) { P.sum = 0; P.n = 0; P.t0 = G.t; } P.sum += a; P.n++; P.last = G.t; }
  tgt.hp -= left; if (!f.dot || tgt.dummy) tgt.lastDmgT = G.t; tgt.flash = 0.12; if (tgt.camo && a > 0) camoOff(tgt);       // (f.dot: the hurt of something left in the target a while ago, a sting. It does not make a fight of it: it holds up no recall, shows nobody, draws no turret)
  if (tgt.kind === 'hero' && a > 0) logHit(src, tgt, a, a - left, type, f);
  if (tgt.kind === 'hero' && tgt.has.dawnshard && tgt.hp > 0 && tgt.hp < tgt.maxHp * LAST_AT && !(tgt.lastCd > G.t)) { tgt.lastCd = G.t + LAST_CD; shield(tgt, lastShield(tgt), LAST_T); addBuff(tgt, { k: 'laststand', t: LAST_T, armor: LAST_DEF, mr: LAST_DEF, msMul: LAST_MS }); fx('laststand', tgt.x, tgt.y, { id: tgt.id, dur: LAST_T }); sfx('guard', tgt.x, tgt.y); }       // Dawnshard Blade
  if (tgt.kind === 'hero' && tgt.has.hauberk && tgt.hp > 0 && tgt.hp < tgt.maxHp * RALLY_AT && !(tgt.rallyCd > G.t)) { tgt.rallyCd = G.t + RALLY_CD; tgt.rally = { n: RALLY_N, acc: RALLY_T / RALLY_N }; fx('rally', tgt.x, tgt.y, { id: tgt.id, dur: RALLY_T }); sfx('guard', tgt.x, tgt.y); }       // Leaden Hauberk (Rally: tickHero)
  if (src && src.kind === 'clone' && !src.owner.dead) { const o = src.owner; o.lastCombatT = G.t; tgt.lastHeroHit = o; tgt.lastHeroHitT = G.t; if (tgt.kind === 'hero') { tgt.dmgLog[o.id] = G.t; o.stats.dmgHero += a; } else if (structure) o.stats.dmgTurret += a; else if (tgt.fk) o.stats.dmgFoe = (o.stats.dmgFoe || 0) + a; }       // (what an echo does is put down to whoever it is an echo of)
  if (src && src.kind === 'hero') {
    if (!f.dot) { src.lastCombatT = G.t; src.revealT = G.t + 1.2; tgt.lastHeroHit = src; tgt.lastHeroHitT = G.t; }       // (nor does it count as the last blow of a hero's for whoever finishes the target off: only its own kill is its own)
    if (tgt.kind === 'hero') { tgt.dmgLog[src.id] = G.t; if (!f.dot) { src.aggroT = G.t; src.aggroV = tgt; } src.stats.dmgHero += a; if (src.team !== tgt.team && !f.reflect) { if (type === 'phys') tgt.stats.inP += amt; else if (type === 'magic') tgt.stats.inM += amt; if (f.basic) tgt.stats.inB += amt; } }
    else if (structure) src.stats.dmgTurret += a;
    else if (tgt.fk) src.stats.dmgFoe = (src.stats.dmgFoe || 0) + a;       // (Wave Defense: what it has done to the foes)
    if (!f.noVamp && a > 0) {
      if (f.basic && src.ls > 0) heal(src, src, a * src.ls * (structure ? 0 : 1));
      else if (f.skill && src.sv > 0) heal(src, src, a * src.sv * (tgt.kind === 'hero' ? 1 : 0.35));
    }
  }
  if (tgt.kind === 'hero') { tgt.stats.taken += a; if (!f.dot) { tgt.recallT = 0; tgt.lastCombatT = G.t; } }
  if (src && src.kind !== 'hero' && tgt.kind === 'hero' && !f.reflect && src.team !== tgt.team) { const tp = tgt.def.passive; if (tp && tp.anyHurt && G.kit >= tp.anyHurt && tp.hurt) tp.hurt(tgt, src, a, f); }       // (Hesta's gong as of KIT_V 41: a blow from anything rings in it, not a hero's alone)
  if (src && src.kind === 'hero' && !f.reflect) {
    const pv = src.def.passive;
    if (pv && pv.dealt) pv.dealt(src, tgt, a, f);
    if (f.skill) { if (pv && pv.hit) pv.hit(src, tgt, a); if (src.has.frostdiadem && tgt.hp > 0) slow(tgt, 0.2, 1.5); if (src.has.cinderbrand && type === 'magic' && a > 0 && tgt.hp > 0 && src.team !== tgt.team) sear(src, tgt); }
    if (tgt.kind === 'hero') {
      const tp = tgt.def.passive; if (tp && tp.hurt) tp.hurt(tgt, src, a, f);
      if (f.skill && tgt.has.spellward && tgt.wardCd <= G.t && tgt.hp > 0) { tgt.wardCd = G.t + 18; shield(tgt, 250 + 0.1 * tgt.maxHp, 3); fx('ring', tgt.x, tgt.y, { c: '#7ad0c4', r: 110 }); }
      if (f.basic && tgt.has.ironbark && tgt.hp > 0 && !src.dead) dmg(tgt, src, amt * 0.2, 'magic', { reflect: true, noVamp: true });
      if (tgt.has.hauberk && a > 0 && src.team !== tgt.team && !src.dead) { if (!hasBuff(src, 'leaden')) fx('leaden', src.x, src.y, { id: src.id }); addBuff(src, { k: 'leaden', t: LEAD_T, asMul: LEAD_K, asCapK: LEAD_K }); }       // Leaden Hauberk
    }
  }
  if (tgt.kind === 'monster' && src && src.team !== NEUTRAL) { if (!tgt.aggro || tgt.aggro.dead || src.kind === 'hero') tgt.aggro = src; tgt.calmT = 0; }
  if (structure && src && (src.kind === 'hero' || tgt.kind === 'crystal' || tgt.tier === 3)) G.alert[tgt.team] = { x: tgt.x, y: tgt.y, t: G.t, tier: tgt.kind === 'crystal' ? 4 : tgt.tier, lane: tgt.lane || null };
  if (G.fxOn && a >= 1) G.fx.push({ k: 'dmg', x: tgt.x, y: tgt.y, v: a, type, crit: !!f.crit, src: src ? src.id : 0, tgt: tgt.id });
  if (tgt.hp <= 0) kill(tgt, src);
  return a;
}
/* Gold plating on an outer turret: it takes the blow before the turret does, and pays the hero who struck it for what he knocked off.
   Minions wear it down too, for nothing. Returns how much of the blow the plating took. */
function plateHit(src, t, amt) {
  const use = Math.min(t.plate, amt), n0 = Math.ceil(t.plate / PLATE_HP - 1e-9); t.plate -= use; if (t.plate < 0.01) t.plate = 0;
  const n1 = Math.ceil(t.plate / PLATE_HP - 1e-9), hero = src && src.kind === 'hero' ? src : null;
  if (hero) {
    hero.plateAcc += use * PLATE_GOLD / PLATE_HP; const g = Math.floor(hero.plateAcc + 1e-6);
    if (g > 0) { hero.plateAcc -= g; giveGold(hero, g); hero.stats.plate += g; fx('gold', t.x, t.y, { v: g, id: hero.id, plate: 1 }); if (hero === G.player) sfx('coin', t.x, t.y); }
  }
  if (n1 < n0) { fx('plate', t.x, t.y, { id: t.id, n: n1, lost: n0 - n1 }); sfx('plate', t.x, t.y); if (!n1) ev({ t: 'plateGone', team: t.team, lane: t.lane, by: hero ? hero.name : null }); }
  return use;
}
function tickPlating() {       // at PLATE_TIME whatever plating is left comes off by itself; half a minute before, it is said so
  if (G.plateOff) return;
  if (!G.plateWarn && G.t >= PLATE_TIME - 30) { G.plateWarn = true; const n = G.turrets.filter(t => t.plate > 0 && !t.dead).length; if (n) ev({ t: 'plateWarn', n }); }
  if (G.t < PLATE_TIME) return; G.plateOff = true; let n = 0;
  for (const t of G.turrets) if (t.plate > 0 && !t.dead) { n++; fx('plateOff', t.x, t.y, { id: t.id, n: Math.ceil(t.plate / PLATE_HP - 1e-9) }); t.plate = 0; }
  for (const t of G.turrets) t.plate = 0;
  if (n) sfx('plate', G.player ? G.player.x : 0, G.player ? G.player.y : 0);
  ev({ t: 'plateOff', n });
}
function kill(u, src) {
  if (u.dead) return; u.dead = true; u.hp = 0;
  let kh = src && src.kind === 'hero' ? src : src && src.kind === 'clone' && !src.owner.dead ? src.owner : null;
  if (!kh && u.lastHeroHit && G.t - u.lastHeroHitT < (u.kind === 'hero' ? 8 : 2.5)) kh = u.lastHeroHit;
  const foe = u.team === NEUTRAL ? (kh ? kh.team : -1) : 1 - u.team;
  if (u.kind === 'hero') heroDeath(u, kh, src);
  else if (u.fk) wdSlain(u, kh);       // (Wave Defense: a foe from the rifts)
  else if (u.kind === 'minion') {
    const sc = 1 + Math.min(G.t / 60, 25) * 0.02, d = MINION[u.mtype];
    if (kh) { giveGold(kh, Math.round(d.gold * sc)); kh.stats.cs++; fx('gold', u.x, u.y, { v: Math.round(d.gold * sc), id: kh.id }); }
    else for (const h of G.heroes) if (h.team === foe && !h.dead && hyp(h.x - u.x, h.y - u.y) < 950) giveGold(h, Math.round(d.gold * sc * 0.35));
    shareXp(foe, u.x, u.y, d.xp * (1 + Math.min(G.t / 60, 25) * 0.03), 1050, kh);
    fx('poof', u.x, u.y, { c: u.team === BLUE ? '#46b4ff' : '#ff5d5d' });
    if (u.mtype === 'lord') ev({ t: 'lordDown', team: u.team });
  } else if (u.kind === 'monster') monsterDeath(u, kh);
  else if (u.kind === 'clone') { if (u.lan) { u.dead = false; lanEnd(u, 'broken'); } else fx('echoEnd', u.x, u.y, { id: u.id, c: u.look.glow, hit: 1 }); }
  else if (u.kind === 'turret') {
    updateStructureLocks();
    for (const h of G.heroes) if (h.team === foe) giveGold(h, 90);
    if (kh) giveGold(kh, 110);
    shareXp(foe, u.x, u.y, 180, 1400, kh);
    fx('explode', u.x, u.y, {}); sfx('crash', u.x, u.y);
    ev({ t: 'turret', team: u.team, lane: u.lane, tier: u.tier, by: kh ? kh.name : null });
  } else if (u.kind === 'crystal') {
    G.over = true; G.winner = 1 - u.team; fx('explode', u.x, u.y, { big: true }); sfx('crash', u.x, u.y);
    ev({ t: 'end', winner: G.winner });
  }
}
function heroDeath(u, kh, src) {
  const vs = u.streak; u.deaths++; u.streak = 0; u.multi = 0; u.locked = false; u.reviveT = 0;
  u.respawnT = G.practice ? 3 : G.brawl ? 5 + u.level * 0.9 + Math.min(G.t / 60, 15) : G.wd ? WD.respawn[0] + u.level * WD.respawn[1] : 4 + u.level * 1.6 + Math.min(G.t / 60, 20) * 0.7;
  if (G.brawl) { if (G.t - (u.bornT || 0) >= BRAWL.glyphLife) { G.glyphs.push({ x: u.x, y: u.y, from: G.t + BRAWL.glyphWait, until: G.t + BRAWL.glyphT }); fx('ring', u.x, u.y, { c: '#ff9fc0', r: 90 }); } u.out = false; }       // it had lived long: a heartshard where it fell. And the shop is open to it again
  const hadBuffs = ['azure', 'crimson'].filter(k => hasBuff(u, k));
  if (u.snipe) snipeEnd(u, true); if (u.camo) u.camo = false;
  if (u.tp) tpStop(u, false); if (u.form && u.def.forms.beast) beastOff(u, true); if (u.def.forms && u.def.forms.sov) { sovOff(u, true); u.pv.pal = u.pv.col = null; } if (u.med) anEnd(u, true); u.twin = null; if (u.gw) { u.gw = null; u.away = false; }
  u.buffs = []; u.shields = []; u.stunT = u.rootT = 0; u.tauntT = 0; u.tauntBy = null; u.dash = u.leap = u.disp = u.air = null; u.recallT = 0; u.windT = 0; u.atkTarget = null; u.mvx = u.mvy = 0; u.z = 0;
  if (u.boon) { if (G.boon && G.boon.by === u.id) { u.shellT = -99; u.wet = false; } else { boonOff(u); fx('boonLost', u.x, u.y, { id: u.id }); } }       // (the one who slew Riverback keeps its blessing; his shell is whole again when he is back)
  for (const r of u.re) if (r && r.pts) for (const q of r.pts) if (q.prop) q.prop.t = 0;
  u.re = [null, null, null]; u.mend = null; u.om = null; u.rally = null; u.sear = null; u.tie = null; u.mm = null; u.gs = null; u.rr = null; u.pm = null; u.pb = null; u.cb = null; u.rot = null; u.ion = null; u.blindT = 0; endFlurry(u); if (u.def.cannon) { u.siege = null; u.pv.pr = 0; } u.al = null; u.seen = null; u.frayT = 0; if (u.st) theftEnd(u); if (u.def.falcon || (u.def.steal && u.pv.hk)) sableFell(u); if (u.form) { u.form = 0; u.cds[0] = u.cds[1] = 0; recalc(u); }
  if (u.fk) { wdFell(u, kh); return; }       // (a fallen hero: what it was worth is a foe's worth)
  const E = 1 - u.team; G.kills[E]++;
  const assists = [];
  for (const h of G.heroes) if (h.team === E && h !== kh && G.t - (u.dmgLog[h.id] || -99) < 10) assists.push(h);
  u.dmgLog = {}; makeRecap(u, kh, src, assists);
  let first = false, multi = 0;
  if (kh) {
    kh.kills++; kh.streak++;
    kh.multi = G.t - kh.lastKillT < 10 ? kh.multi + 1 : 1; kh.lastKillT = G.t; multi = kh.multi;
    if (!G.firstBlood) { G.firstBlood = true; first = true; }
    giveGold(kh, 180 + Math.min(vs * 40, 200) + (first ? 100 : 0));
    fx('gold', u.x, u.y, { v: 180 + Math.min(vs * 40, 200) + (first ? 100 : 0), id: kh.id });
    for (const k of hadBuffs) grantJungleBuff(kh, k);
    { const q = kh.def.skills[2]; if (q.killReset && G.kit >= q.killReset && (G.kit < 40 || FOLD_BY === kh) && kh.cds[2] > 0) { fx('glass', kh.x, kh.y, { id: kh.id, v: kh.cds[2] }); kh.cds[2] = 0; } }       // (Hana's Thousand Fold: ready again the moment it has killed a hero; in kit 39, the moment she had killed one by any means)
  }
  for (const a of assists) { a.assists++; giveGold(a, 80); }
  for (const h of assists.concat(kh ? [kh] : [])) { const pv = h.def.passive; if (pv && pv.takedown) pv.takedown(h); if (h.has.victorglass && h.cds[2] > 0) { const cut = h.cds[2] * GLASS_K; h.cds[2] -= cut; fx('glass', h.x, h.y, { id: h.id, v: cut }); } }       // (Victor's Hourglass: the glass turns)
  const xp = 110 + 28 * u.level, share = assists.concat(kh ? [kh] : []);
  if (share.length) { const m = XP_SHARE[Math.min(share.length, 5) - 1]; for (const h of share) giveXp(h, xp * m); }
  fx('death', u.x, u.y, { c: u.team === BLUE ? '#46b4ff' : '#ff5d5d', id: u.id }); sfx('death', u.x, u.y);
  ev({ t: 'kill', killer: kh ? kh.id : 0, by: kh ? kh.name : (src ? (src.fk ? src.name : src.kind) : 'the wilds'), victim: u.id, assists: assists.map(a => a.id), first, multi, streak: kh ? kh.streak : 0, shutdown: vs >= 3 });
  if (G.heroes.every(h => h.team !== u.team || h.dead)) ev({ t: 'ace', team: E });
}
function grantJungleBuff(h, type) {
  if (type === 'azure') addBuff(h, { k: 'azure', t: 80, cdr: 15, mpR: 0.012, aura: '#4f9dff' });
  else addBuff(h, { k: 'crimson', t: 80, aura: '#ff6a4a' });
}
function monsterDeath(u, kh) {
  const d = MONSTER[u.mtype], sc = 1 + Math.min(G.t / 60, 25) * 0.025;
  fx('poof', u.x, u.y, { c: '#c9d6c0', big: u.r > 40 });
  if (u.camp) { const c = u.camp; c.units = c.units.filter(m => m !== u); if (!c.units.length) c.respT = c.type === 'small' ? 70 : c.type === 'skitter' ? (G.brawl ? 45 : 75) : 90; if (G.wd) c.respT = c.type === 'hoard' ? WD.hoard.again : c.respT * WD.camp.resp; }
  if (u.camp && u.camp.pit) { u.camp.respT = GILD.again; if (kh) gildSlain(u, kh, sc); return; }       // (a Gildback of the ordinary game)
  if (!kh) return;
  if (G.wd) { wdHunt(u, kh, d, sc); return; }       // (Wave Defense: the woods pay better, and pay everybody)
  if (u.mtype === 'turtle' || u.mtype === 'lord') {
    const T = kh.team, big = u.mtype === 'lord', tk = !big && u.tk != null, k = tk ? TURTLE_K : 1;       // (tk: one of Riverback's kinds, KIT_V 48)
    for (const h of G.heroes) if (h.team === T) { giveGold(h, Math.round((big ? 130 : 100) * k)); giveXp(h, Math.round((big ? 320 : 220) * k)); }
    giveGold(kh, Math.round(90 * k));
    if (big) { G.epic.lord = null; G.epic.lordT = 180; G.pending.push({ t: G.t + 5, team: T }); }
    else { G.epic.turtle = null; G.epic.turtleT = tk ? TURTLE_AGAIN : 120; }
    if (tk) { G.epic.turtleN++; boonGive(kh, u.tk); ev({ t: 'epic', which: u.mtype, team: T, by: kh.name, kind: u.tk, id: kh.id }); fx('boon', u.x, u.y, { kind: u.tk, team: T, id: kh.id }); }
    else ev({ t: 'epic', which: u.mtype, team: T, by: kh.name });
    sfx('horn', u.x, u.y);
    return;
  }
  giveGold(kh, Math.round(d.gold * sc)); kh.stats.cs++;
  fx('gold', u.x, u.y, { v: Math.round(d.gold * sc), id: kh.id });
  shareXp(kh.team, u.x, u.y, d.xp * sc, 700, kh);
  if (u.mtype === 'azure' || u.mtype === 'crimson') grantJungleBuff(kh, u.mtype);
  if (d.mend && !kh.dead) { heal(kh, kh, kh.maxHp * d.mend); kh.mp = Math.min(kh.maxMp, kh.mp + kh.maxMp * d.mend); fx('ring', kh.x, kh.y, { c: '#7dffb0', r: 110 }); }
}
/* A duel does not drag on: from its sixth minute the turrets and crystals take more and more damage (twice as much at nine minutes,
   three times at twelve, five times at the most), on both sides alike. */
const DUEL_RUSH_T = 360, DUEL_RUSH_K = 1 / 180, DUEL_RUSH_MAX = 4;
function duelRush() { const t = G.t - (G.brawl ? BRAWL.rushT : DUEL_RUSH_T); return t <= 0 ? 1 : 1 + Math.min(t * (G.brawl ? BRAWL.rushK : DUEL_RUSH_K), DUEL_RUSH_MAX); }
function updateStructureLocks() {
  for (const team of [BLUE, RED]) {
    let open = false;
    for (const lane of G.lanes) {
      const ts = G.turrets.filter(t => t.team === team && t.lane === lane).sort((a, b) => a.tier - b.tier);
      let prevAlive = false;
      for (const t of ts) { t.locked = prevAlive; if (!t.dead) prevAlive = true; }
      if (!prevAlive) open = true;
    }
    if (G.crystals[team]) G.crystals[team].locked = !open || !!G.practice || (!!G.wd && team === RED);       // (Wave Defense: the other side's crystal is sealed, there is nothing to win there)
  }
}
function laneOpen(team, lane) { return G.turrets.every(t => t.team !== team || t.lane !== lane || t.dead); }
function nextStructure(team, lane) {      // the structure of `team` an attacker in `lane` must hit next
  let best = null;
  for (const t of G.turrets) if (t.team === team && t.lane === lane && !t.dead && (!best || t.tier < best.tier)) best = t;
  return best || (G.crystals[team].dead ? null : G.crystals[team]);
}

/* ---------------- movement ---------------- */
function moveUnit(u, dx, dy, step) {       // (dx,dy) unit direction; walls turn the step along themselves
  if (!wallSlide(u.x, u.y, dx * step, dy * step, 0.4)) {
    u.vx = u.vy = 0;
    if (sdAt(u.x, u.y) < -6) { const p = nearestWalkable(u.x, u.y); u.x = p.x; u.y = p.y; }      // never leave anything inside a wall
    return false;
  }
  roundPosts(u, dx, dy, step);
  const k = step > 1e-6 ? u.ms / step : 0, mx = _wx - u.x, my = _wy - u.y; u.vx = mx * k; u.vy = my * k; u.x = _wx; u.y = _wy; return mx * mx + my * my > 1e-6;
}
/* Turrets and crystals stand in the way like walls, only round: a walker that meets one is carried round its side, at half its pace at
   least however squarely it walked in, instead of being held against it. Works on the step the walls allowed, (_wx, _wy). */
function roundPosts(u, dx, dy, step) {
  const S = G.posts || (G.posts = G.turrets.concat(G.crystals));
  for (let i = 0; i < S.length; i++) {
    const t = S[i]; if (t.dead || t === u) continue;
    const rr = (u.r + t.r) * 0.9 + 0.5, ex = _wx - t.x, ey = _wy - t.y; if (ex * ex + ey * ey >= rr * rr) continue;
    let nx = u.x - t.x, ny = u.y - t.y; const n = hyp(nx, ny); if (n < 1e-3) { nx = -dx; ny = -dy; } else { nx /= n; ny /= n; }
    if (dx * nx + dy * ny >= 0) return;       // on its way out already
    const along = dy * nx - dx * ny, R = Math.max(n, rr), arc = Math.max(Math.abs(along), 0.5) * step / R;
    let side = along > 0.02 ? 1 : along < -0.02 ? -1 : (u.id & 1 ? 1 : -1);       // dead on: every walker keeps to a side of its own
    for (let k = 0; k < 2; k++, side = -side) {
      const a = side * arc, c = fcos(a), sn = fsin(a), qx = t.x + (nx * c - ny * sn) * R, qy = t.y + (nx * sn + ny * c) * R;
      if (sdAt(qx, qy) > 0.5) { _wx = qx; _wy = qy; return; }
      if (Math.abs(along) > 0.5) break;       // it picked that side itself: no turning back into its own push
    }
    return;       // a wall on that side: leave the step as the walls allowed it and squeeze by
  }
}
/* A spot to walk to must not lie under a turret or a crystal, or the walker would circle it for ever: it is moved to the nearest
   spot beside it. (A spot at the very middle of one means the thing itself is the target, and stays.) */
function postFree(q, r) {
  const S = G.posts || (G.posts = G.turrets.concat(G.crystals));
  for (let i = 0; i < S.length; i++) {
    const t = S[i]; if (t.dead) continue;
    const rr = (r + t.r) * 0.9 + 3, ex = q.x - t.x, ey = q.y - t.y, d = hyp(ex, ey); if (d >= rr) continue;
    if (d < 20) return q;
    const ux = ex / d, uy = ey / d;
    for (let k = 0; k < 8; k++) {       // straight out first, then further and further round it until the spot can be stood on
      const a = (k + 1 >> 1) * (k & 1 ? -0.7 : 0.7), c = fcos(a), sn = fsin(a), x = t.x + (ux * c - uy * sn) * rr, y = t.y + (ux * sn + uy * c) * rr;
      if (sdAt(x, y) > 1) { q.x = x; q.y = y; return q; }
    }
    return q;
  }
  return q;
}
function planPath(u, x, y) { const P = findPath(u.x, u.y, x, y); if (P) for (let i = 0; i < P.length; i++) postFree(P[i], u.r); return P; }
/* Walk to a spot, going round walls instead of pushing into them: straight when the line is clear, along a found path when it is not,
   looked at again every 0.45 s. key names the destination (a unit's id, or a negative number for a place) so a new one is planned afresh. */
function goTo(u, key, x, y, dt) {
  let c = u.cp;
  if (!c || c.id !== key || G.t > c.until) c = u.cp = { id: key, until: G.t + 0.45, i: 0, path: losWalk(u.x, u.y, x, y) ? null : planPath(u, x, y) };
  const P = c.path; let px = x, py = y;
  if (P && P.length) { c.i = pathStep(P, c.i, u.x, u.y, 50); px = P[c.i].x; py = P[c.i].y; }
  const ok = moveToward(u, px, py, dt);
  if (!ok && c.until > G.t + 0.1) c.until = G.t + 0.1;       // held up: look again at once
  return ok;
}
function chaseMove(h, t, dt) { return goTo(h, t.id, t.x, t.y, dt); }       // walk to an attack target
function moveToward(u, tx, ty, dt) {
  const dx = tx - u.x, dy = ty - u.y, d = hyp(dx, dy); if (d < 2) return false;
  u.face = fatan2(dy, dx); u.moving = true;
  return moveUnit(u, dx / d, dy / d, Math.min(d, u.ms * dt));
}
function blink(h, x, y) { if (h.tie) { const q = tiePt(h, x, y); if (q) { x = q.x; y = q.y; } } if (h.leap) { h.leap = null; h.z = 0; } h.dash = null; const p = clampWalk(h.x, h.y, x, y); h.x = p.x; h.y = p.y; if (h.siege) siegeMoved(h); h.atkTarget = null; if (h.ai) h.ai.path = null; }
function startDash(h, ang, d, speed, o) { if (h.tie) d = tieRun(h, ang, d); h.dash = { ang, left: d, speed, hit: {}, o: o || {}, cx: G.cx }; h.windT = 0; h.face = ang; }
function leapTo(h, x, y, dur, onLand) { if (h.tie) { const q = tiePt(h, x, y); if (q) { x = q.x; y = q.y; } } const p = clampWalk(h.x, h.y, x, y); h.leap = { x0: h.x, y0: h.y, x1: p.x, y1: p.y, t: 0, dur, onLand, cx: G.cx }; h.windT = 0; if (h.ai) h.ai.path = null; }
function pullTo(u, x, y, dur) {
  if (u.dead || u.leap || u.kind === 'turret' || u.kind === 'crystal' || u.away === true) return;
  const sb = steadyOf(u); if (sb) { blocked(u, sb); return; }
  if (u.tie) { const q = tiePt(u, x, y); if (q) { x = q.x; y = q.y; } }
  const p = clampWalk(u.x, u.y, x, y); u.disp = { x0: u.x, y0: u.y, x1: p.x, y1: p.y, t: 0, dur }; u.dash = null; u.windT = 0; u.recallT = 0; logHold(u, 'pull', dur);
  if (u.ai) u.ai.path = null;
}

/* ---------------- projectiles & areas ---------------- */
function lineProj(h, ang, o) {
  const p = { x: h.x + fcos(ang) * 30, y: h.y + fsin(ang) * 30, ang, vx: fcos(ang) * o.speed, vy: fsin(ang) * o.speed, left: o.range - 30, w: o.w, team: h.team, src: h, pierce: !!o.pierce, hitIds: {}, hit: o.hit, end: o.end, look: o.look || 'orb', c: o.c || '#fff', speed: o.speed, ci: o.ci, big: o.big, quiet: o.quiet, step: o.step, cx: G.cx };
  G.projs.push(p); return p;
}
function homingProj(src, tgt, speed, onHit, look, c) {
  G.projs.push({ homing: true, x: src.x, y: src.y, tgt, speed, onHit, team: src.team, src, look: look || 'shot', c: c || '#fff', ang: fatan2(tgt.y - src.y, tgt.x - src.x), h: src.kind === 'turret' || src.kind === 'crystal' ? 110 : 34, cx: G.cx });
}
/* A shot that skips on: from what it hit to the nearest enemy this chain has not touched yet, up to o.n times, o.k times weaker each
   skip (flat: not weaker at all). Never a turret or a crystal, never a hero out of sight, and a camp left in peace stays that way
   unless the chain started on a creep. o.f: how the damage counts (basic or skill). */
function ricochet(h, from, amt, o) {
  const seen = {}; seen[from.id] = 1; const wild = from.kind === 'monster';
  const hop = (src, a, left) => {
    let best = null, bd = 1e9;
    for (const u of G.units) {
      if (u.dead || u.locked || u.team === h.team || seen[u.id] || u.kind === 'turret' || u.kind === 'crystal') continue;
      if (u.kind === 'hero' && !u.vis[h.team]) continue;
      if (u.kind === 'monster' && !u.aggro && !wild) continue;
      const d = hyp(u.x - src.x, u.y - src.y) - u.r * 0.6; if (d <= o.r && d < bd) { bd = d; best = u; }
    }
    if (!best) return;
    seen[best.id] = 1;
    G.projs.push({ homing: true, skip: true, x: src.x, y: src.y, tgt: best, speed: 1500, team: h.team, src: h, look: 'skip', c: o.c || '#fff', ci: o.ci, cx: G.cx, ang: fatan2(best.y - src.y, best.x - src.x),
      onHit(t) { dmg(h, t, a, 'phys', Object.assign({ skip: true }, o.f)); sfx('tick', t.x, t.y); if (left > 1) hop(t, o.flat ? a : a * o.k, left - 1); } });
  };
  hop(from, amt, o.n);
}
/* a blade flying home to its thrower from (x, y), cutting through whatever stands in between */
function retProj(h, x, y, o) { G.projs.push({ ret: true, x, y, ang: fatan2(h.y - y, h.x - x), speed: o.speed, w: o.w, team: h.team, src: h, hitIds: {}, hit: o.hit, life: 2.4, look: o.look || 'orb', c: o.c || '#fff', ci: o.ci, cx: G.cx }); }
/* something left lying on the ground for a while (a thrown ring blade waiting to be called back): seen, never touched */
function prop(h, x, y, o) { const a = { type: 'prop', x, y, r: 0, t: o.dur, dur: o.dur, team: h.team, src: h, look: o.look, ci: o.ci, ang: o.ang || 0 }; G.areas.push(a); return a; }
function delayAoE(h, x, y, o) { G.areas.push({ type: 'delay', x, y, r: o.r, t: o.delay, dur: o.delay, team: h.team, src: h, hit: o.hit, done: o.done, c: o.c, look: o.look || 'slam', ci: o.ci, n: o.n, follow: o.follow || null, cx: G.cx }); }
function trap(h, x, y, o) { const a = { type: 'trap', x, y, r: o.r, arm: o.arm, t: o.dur, dur: o.dur, team: h.team, src: h, spring: o.spring, gone: o.gone, look: o.look, ci: o.ci, c: o.c, cx: G.cx }; G.areas.push(a); return a; }
/* Spirit marks: left by one form's skills (two at most, 8s), spent one at a time by the other form's hits for bonus magic damage. */
function markOf(e) { return e.km && e.km.until > G.t ? e.km.n : 0; }
function mark(h, e) { if (e.dead || e.kind === 'turret' || e.kind === 'crystal') return; const im = immuneOf(e); if (im) { blocked(e, im); return; } const n = Math.min(2, markOf(e) + 1); e.km = { n, until: G.t + 8, c: h.look.heron || '#8fe6ff' }; skfx(h, 'mark', e.x, e.y, { tid: e.id, dur: 8, n }); }
function useMark(h, e) {
  if (e.dead || markOf(e) < 1) return false; e.km.n--; if (e.km.n < 1) e.km.until = 0;
  skfx(h, 'markx', e.x, e.y, { tid: e.id, n: e.km.n }); dmg(h, e, 100 + 14 * h.level + 0.4 * h.ap, 'magic', { skill: true, n: 'Spirit mark', ic: 'mask' }); return true;
}
function setForm(h, f) { h.form = f; h.cds[0] = h.cds[1] = 0; h.re[0] = h.re[1] = null; h.atkTarget = null; h.windT = 0; recalc(h); }
function zone(h, x, y, o) { const a = { type: 'zone', x, y, r: o.r, t: o.dur, dur: o.dur, tick: o.tick, acc: o.tick, team: h.team, src: h, hit: o.hit, each: o.each || null, follow: o.follow || null, hold: o.hold ? { stay: o.hold.stay, root: o.hold.root, fx: o.hold.fx || null, k: 0, by: {} } : null, c: o.c, look: o.look || 'zone', ci: o.ci, cx: G.cx }; G.areas.push(a); return a; }       // hit: every enemy in it, each tick; each: once a tick, whoever is in it (what it does for its own side); hold: { stay, root }: an enemy that has been in it for `stay` seconds running is rooted for `root`, once
/* a zone that holds: by[id] is how many ticks running (n) that unit has been in it, as of which tick (k), and whether it has been held by it already */
function zoneHold(a, e) {
  const H = a.hold, s = H.by[e.id] || (H.by[e.id] = { n: 0, k: -9, held: false }); s.n = s.k === H.k - 1 ? s.n + 1 : 1; s.k = H.k;
  if (!s.held && !e.dead && (s.n - 1) * a.tick >= H.stay - 1e-6) { s.held = true; const sb = steadyOf(e); root(e, H.root); if (H.fx && !sb && e.rootT > 0) skfx(a.src, H.fx, e.x, e.y, { tid: e.id, dur: e.rootT }); }       // (fx: what it looks like on whoever it holds)
}
function beam(h, ang, o) { G.areas.push({ type: 'beam', x: h.x, y: h.y, ang, len: o.len, w: o.w, t: o.delay, dur: o.delay, team: h.team, src: h, hit: o.hit, c: o.c, look: 'beam', ci: o.ci, cx: G.cx }); }
/* The wind that Gale Burst leaves round Zephyrus (an area with `turn`): a shot of the other side's that is in it is turned aside and
   lost, whatever it was thrown at and whoever it was meant for. Not a turret's or a crystal's shot. T: the winds there are. */
function turned(p, T) {
  const s = p.src; if (s && (s.kind === 'turret' || s.kind === 'crystal')) return false;
  for (const a of T) {
    if (a.team === p.team) continue;
    const f = a.follow && !a.follow.dead ? a.follow : a, dx = p.x - f.x, dy = p.y - f.y;
    if (dx * dx + dy * dy <= a.r * a.r) { const back = a.back && !p.back && s && throwBack(a, p, s) ? 1 : 0; a.n = (a.n | 0) + 1; fx('turned', p.x, p.y, { ang: p.ang, c: p.c, id: a.src.id, sid: s ? s.id : 0, back }); sfx('wind', p.x, p.y); return true; }
  }
  return false;
}
/* From kit 32 the wind throws back what comes into it (a.back: the damage of that, set when the wind was raised). The shot is one
   of Zephyrus' own now, looking as it did (vs: whose it looked like), and what it does is the wind's doing, not what its thrower
   meant by it. One that was after somebody goes after whoever threw it; one thrown along a line goes back along it and strikes
   the first enemy in its way. A shot that has been thrown back once is only turned aside by another wind (back), and one whose
   thrower has fallen meanwhile, if it would have gone after him, is lost as before. */
function throwBack(a, p, s) {
  const z = a.src, amt = a.back, c = p.ci != null && s.kind === 'hero' ? skinColor(s.key, s.skin, p.ci) : p.c, cx = a.cx || null,
    hit = e => { dmg(z, e, amt, 'phys', { skill: true, n: 'Gale Burst', ic: 'galeburst' }); };
  if (p.homing || p.ret) { if (s.dead) return false; G.projs.push({ homing: true, back: 1, x: p.x, y: p.y, tgt: s, speed: Math.max(ZB_SPEED, p.speed || 0), onHit: hit, team: a.team, src: z, vs: s, look: p.look, c, ang: fatan2(s.y - p.y, s.x - p.x), h: 34, cx }); }
  else { const ang = p.ang + Math.PI; G.projs.push({ back: 1, x: p.x, y: p.y, ang, vx: fcos(ang) * p.speed, vy: fsin(ang) * p.speed, left: ZB_RANGE, w: p.w, team: a.team, src: z, vs: s, pierce: false, hitIds: {}, hit, look: p.look, c, speed: p.speed, big: p.big, cx }); }
  return true;
}
function stasisAt(p, S) { for (const a of S) if (a.team !== p.team && hyp(p.x - a.x, p.y - a.y) <= a.r) return true; return false; }       // is this shot in a dome of the other side's?
function tickProjs(dt) {
  const P = G.projs; let T = null, S = null;
  if (G.kit >= 30) for (const a of G.areas) if (a.turn && a.t > 0) (T || (T = [])).push(a);       // (the winds that turn shots aside)
  if (G.kit >= 33) for (const a of G.areas) if (a.stasis && a.t > 0) (S || (S = [])).push(a);       // (the domes that all but stop them)
  let B = null; if (G.kit >= 52) for (const a of G.areas) if (a.screen && a.t > 0) (B || (B = [])).push(a);       // (Sable's Brass Screens)
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; let done = !!p.kill;       // kill: taken out of the air by whoever threw it
    if (p.wait > 0 && !done) { p.wait -= dt; continue; }       // (not thrown yet: Senka's needles leave his hand one after another)
    G.cx = p.cx || null;
    if (T && !done && turned(p, T)) done = true;
    const pdt = S && !done && stasisAt(p, S) ? dt * HS_SHOT : dt;
    if (B && !done) for (const a of B) if (a.t > 0 && a.team !== p.team && a.dur - a.t >= AW_ARM && screenStop(p, a, p.speed * pdt)) { done = true; break; }
    if (done) { /* gone */ } else if (p.homing) {
      const t = p.tgt;
      if (t.dead) done = true;
      else {
        const dx = t.x - p.x, dy = t.y - p.y, d = hyp(dx, dy), st = p.speed * pdt;
        p.ang = fatan2(dy, dx);
        if (d <= st + t.r * 0.5) { p.onHit(t); if (!p.quiet) fx('spark', t.x, t.y, { c: p.c, small: p.look === 'pellet', id: p.ci != null ? p.src.id : 0, ci: p.ci, lf: p.look === 'leaf' || p.look === 'skip' ? 1 : 0 }); done = true; } else { p.x += dx / d * st; p.y += dy / d * st; }
      }
    } else if (p.ret) {
      const t = p.src; let st = p.speed * pdt; p.life -= pdt;
      if (t.dead || p.life <= 0) done = true;
      while (st > 0 && !done) {
        const dx = t.x - p.x, dy = t.y - p.y, d = hyp(dx, dy); if (d < 34) { done = true; break; }
        const s = Math.min(st, 28, d); st -= s; p.ang = fatan2(dy, dx); p.x += dx / d * s; p.y += dy / d * s;
        for (const e of enemiesIn(p.team, p.x, p.y, p.w / 2)) { if (p.hitIds[e.id]) continue; p.hitIds[e.id] = 1; p.hit(e, p); fx('spark', p.x, p.y, { c: p.c, id: p.src.id, ci: p.ci, ang: p.ang }); }
      }
    } else {
      let st = p.speed * pdt;
      while (st > 0 && !done) {
        const s = Math.min(st, 28); st -= s; p.x += fcos(p.ang) * s; p.y += fsin(p.ang) * s; p.left -= s;
        if (p.step) p.step(p);
        for (const e of enemiesIn(p.team, p.x, p.y, p.w / 2)) {
          if (p.hitIds[e.id]) continue; p.hitIds[e.id] = 1; p.hit(e, p);
          if (!p.quiet) fx('spark', p.x, p.y, { c: p.c, id: p.src.id, ci: p.ci, ang: p.ang, lf: p.look === 'leaf' ? 1 : 0 });
          if (!p.pierce) { done = true; break; }
        }
        if (!done && p.left <= 0) { if (p.end) p.end(p); done = true; }
      }
    }
    if (done) { P[i] = P[P.length - 1]; P.pop(); }
  }
  G.cx = null;
}
function tickAreas(dt) {
  const A = G.areas;
  for (let i = A.length - 1; i >= 0; i--) {
    const a = A[i]; a.t -= dt; G.cx = a.cx || null;
    if (a.type === 'trap') {       // lies in wait: the first enemy to come near once it is armed springs it (a hero first, if several are there)
      if (a.t > 0 && a.dur - a.t >= a.arm) { const es = enemiesIn(a.team, a.x, a.y, a.r), e = es.find(q => q.kind === 'hero') || es[0]; if (e) { a.t = 0; a.sprung = true; a.spring(e, a); } }
      if (a.t <= 0 && a.gone) a.gone(a);
    } else if (a.type === 'delay' && a.follow) { if (a.follow.dead) a.follow = null; else { a.x = a.follow.x; a.y = a.follow.y; } }
    if (a.type === 'trap') { /* handled */ } else if (a.type === 'zone') {
      if (a.follow) { if (a.follow.dead) a.t = 0; else { a.x = a.follow.x; a.y = a.follow.y; } }
      a.acc += dt;
      if (a.acc >= a.tick && a.t > -dt) { a.acc -= a.tick; for (const e of enemiesIn(a.team, a.x, a.y, a.r)) { a.hit(e); if (a.hold) zoneHold(a, e); } if (a.hold) a.hold.k++; if (a.each) a.each(a); }
    } else if (a.t <= 0) {
      if (a.type === 'delay') { if (a.n) skfx(a.src, a.n, a.x, a.y, { r: a.r }); else fx('quake', a.x, a.y, { c: a.c, r: a.r }); sfx('thud', a.x, a.y); for (const e of enemiesIn(a.team, a.x, a.y, a.r)) a.hit(e); if (a.done) a.done(a); }
      else if (a.type === 'beam') {
        const ex = a.x + fcos(a.ang) * a.len, ey = a.y + fsin(a.ang) * a.len;
        fx('beam', a.x, a.y, { c: a.c, x2: ex, y2: ey, w: a.w, id: a.src.id, ci: a.ci }); sfx('boom', a.x, a.y);
        for (const u of G.units) {
          if (u.dead || u.team === a.team || u.kind === 'turret' || u.kind === 'crystal') continue;
          if (segDist(u.x, u.y, a.x, a.y, ex, ey) <= a.w / 2 + u.r * 0.6) a.hit(u);
        }
      }
    }
    if (a.t <= 0) { A[i] = A[A.length - 1]; A.pop(); }
  }
  G.cx = null;
}

/* ---------------- basic attacks ---------------- */
/* A flurry (Vex's Death Mark): the next few basic attacks on one marked hero come almost on top of each other, whatever his attack speed;
   then, or when the time runs out or the marked hero falls, he swings as he always does. */
function startFlurry(h, t, ci) { h.flurry = { tgt: t, n: FLURRY_N, until: G.t + FLURRY_T, ci }; h.atkCd = 0; h.windT = 0; h.atkTarget = t; h.chase = true; addBuff(t, { k: 'deathmark', t: FLURRY_T, src: h.id }); fx('flurry', t.x, t.y, { id: h.id, tgt: t.id, ci, n: FLURRY_N }); }
function flurryOf(u, t) { const f = u.flurry; if (!f) return null; if (f.n <= 0 || G.t >= f.until || f.tgt.dead) { endFlurry(u); return null; } return !t || f.tgt === t ? f : null; }
function endFlurry(u) { const f = u.flurry; if (!f) return; u.flurry = null; const t = f.tgt; if (t && t.buffs) t.buffs = t.buffs.filter(b => !(b.k === 'deathmark' && b.src === u.id)); }
function attackStep(u, t) {
  if (u.windT > 0 || u.atkCd > 0) return;
  const fl = u.flurry ? flurryOf(u, t) : null;
  u.windup = fl ? FLURRY_WIND : Math.max(0.07, (u.kind === 'hero' ? 0.26 : 0.3) / u.asp); u.windT = u.windup; u.windTgt = t; u.atkAnim = 1;
  u.face = fatan2(t.y - u.y, t.x - u.x);
}
function fireBasic(u, t) {
  u.revealT = G.t + 1.2;
  if (u.siege) { siegeShell(u, t); return; }       // Vance at anchor: a shell, which comes down where the target stands (nothing else of an attack goes with it)
  const structure = t.kind === 'turret' || t.kind === 'crystal';
  let amt = u.ad, crit = false, type = 'phys';
  const ls = u.kind === 'hero' && !!u.def.lethal && !structure && lethalReady(u);       // a Long Shot (Sorrel)
  if (u.kind === 'hero') {
    if (structure) { amt = Math.max(u.ad, u.def.base.ad + u.def.base.adG * (u.level - 1) + u.ap * 0.6); if (u.def.cannon) { if (u.camo) camoOff(u); prAdd(u, PR_HIT); } }       // (Vance: a shot at a wall builds Pressure too; the round a full gauge holds is kept for something alive)
    else if (ls ? rnd() < u.crit + LETHAL_CRIT : u.crit > 0 && rnd() < u.crit) { crit = true; amt *= u.critDmg; }
  } else if (u.kind === 'minion') { if (structure) amt *= u.fk ? u.stK : (u.mtype === 'siege' ? 2.4 : u.mtype === 'lord' ? 2.0 : 1.0); }
  else if (u.kind === 'clone') { if (structure) amt *= 0.5; }
  else if (u.kind === 'turret' || u.kind === 'crystal') {
    amt = (u.ad + Math.min(G.t / 60, 20) * 12);
    if (t.kind === 'hero') { amt *= 1 + 0.4 * Math.min(u.ramp, 4); u.ramp++; }
  }
  let ctx = null;
  if (u.kind === 'hero' && !structure) {
    ctx = { amt, magic: 0, heal: 0, slow: null, big: false, ls, crit }; const pv = u.def.passive; if (pv && pv.basic) pv.basic(u, t, ctx); if (ctx.type) type = ctx.type;
    if (u.has.galebow) ctx.magic += 30 + 4 * u.level;
    if (u.has.quickblade) { u.pv.qb = (u.pv.qb || 0) + 1; if (u.pv.qb % 4 === 0) { ctx.amt *= 1.8; ctx.big = true; } }
    if (u.has.squallsong) { if (G.t >= Math.max(u.sqAt || 0, u.sqMin || 0)) { ctx.squall = true; u.sqAt = G.t + SQUALL_CD0; u.sqMin = G.t + SQUALL_CD1; } else u.sqAt -= SQUALL_STEP; }
    amt = ctx.amt; if (ctx.big) crit = crit || 'big';
  }
  const insp = u.kind === 'hero' ? hasBuff(u, 'inspire') : null, fl = { basic: true, crit: crit === true }; let inspH = 0;       // Inspire: this is one of its attacks
  if (insp && insp.n > 0) { fl.pen = inspirePen(u); inspH = inspireHeal(u); if (--insp.n <= 0) insp.t = 0; }
  const apply = tgt => {
    if (tgt.dead) return;
    dmg(u, tgt, amt, type, fl); if (inspH > 0 && !u.dead) heal(u, u, inspH); if (ctx && ctx.focus && !u.dead) u.mp = Math.min(u.maxMp, u.mp + ctx.focus);
    if (ctx && ctx.tru > 0 && !tgt.dead) dmg(u, tgt, ctx.tru, 'true', { noVamp: true, n: 'Anneal', ic: 'kneel' });       // a keen edge (Odile)
    if (ctx && ctx.twin && !u.dead && !tgt.dead) u.twin = { at: G.t + TWIN_GAP, tgt, amt: amt * TWIN_K, tru: ctx.tru || 0, magic: ctx.magic, crit: fl.crit };       // Second Image: her reflection's blow follows
    if (ctx && ctx.after) ctx.after(tgt, amt);
    if (ctx && ctx.squall && !u.dead) squall(u, tgt);
    if (ctx) { if (ctx.magic > 0 && !tgt.dead) dmg(u, tgt, ctx.magic, 'magic', { noVamp: true }); if (ctx.heal > 0 && !u.dead) heal(u, u, ctx.heal); if (ctx.slow && !tgt.dead) slow(tgt, ctx.slow[0], ctx.slow[1]); if (ctx.mark && !tgt.dead) useMark(u, tgt); }
    if (u.kind === 'hero' && !tgt.dead && hasBuff(u, 'crimson') && !structure) { dmg(u, tgt, 18 + 5 * u.level, 'true', { noVamp: true, n: 'Crimson buff', ic: 'rage' }); slow(tgt, u.melee ? 0.2 : 0.1, 1); }
  };
  const pc = G.cx; G.cx = { h: u, n: 'Basic attack', ic: 'sword' };
  if (u.range <= 260) {
    if (hyp(t.x - u.x, t.y - u.y) <= u.range + t.r + 110) { apply(t); fx('hit', t.x, t.y, { c: u.kind === 'hero' || u.kind === 'clone' ? (u.look.glow || u.look.trim) : '#ffffff', big: !!crit, ax: u.x, ay: u.y, hero: u.kind === 'hero' || u.epic, id: u.kind === 'hero' ? u.id : 0 }); sfx(u.kind === 'hero' ? 'hit' : 'tick', t.x, t.y); }
  } else {
    const sp = u.kind === 'hero' ? (ls ? 2300 : u.look.weapon === 'rifle' || u.look.weapon === 'falcon' ? 1900 : u.look.weapon === 'cannon' ? 1750 : 1500) : u.kind === 'minion' ? 1000 : 1500;
    const look = u.kind === 'turret' || u.kind === 'crystal' ? 'bolt' : u.kind === 'hero' ? (u.look.weapon === 'bow' ? 'arrow' : u.look.weapon === 'leaf' ? 'leaf' : u.look.weapon === 'rifle' ? (ls ? 'longshot' : 'slug') : u.look.weapon === 'lance' ? 'glass' : u.look.weapon === 'cogstaff' ? 'cog' : u.look.weapon === 'cannon' ? 'cinder' : u.look.weapon === 'eclipse' ? 'void' : u.look.weapon === 'icestaff' ? 'icicle' : u.look.weapon === 'fulgspear' ? 'zap' : u.look.weapon === 'tendril' ? 'nettle' : u.look.weapon === 'falcon' ? 'slug' : 'shot') : 'pellet';
    const c = u.kind === 'hero' ? (u.look.glow || u.look.trim) : u.team === BLUE ? '#7ac8ff' : '#ff8a7a';
    if (ctx && ctx.shot) ctx.shot(apply);       // (an Overpressure Round: Vance's own to fire, through everything in its way)
    else {
      homingProj(u, t, sp, apply, look, c);
      sfx(u.kind === 'hero' ? (u.look.weapon === 'rifle' || u.look.weapon === 'falcon' ? (ls ? 'shot' : 'rifle') : u.look.weapon === 'cannon' ? 'cannon' : 'shoot') : u.kind === 'minion' ? 'tick' : 'zap', u.x, u.y);
    }
  }
  G.cx = pc;
}

/* ---------------- Odile: Glasswalk, Anneal, Quicksilver, Second Image ----------------
   Glasswalk. h.gw = { lv, n: cuts made, t: time to the next, first, last, got: who has been cut, x0 y0: where she went in, lx ly:
   where the last cut fell, out: time left after the last cut }. From the cast until she steps out she is locked (nothing can be
   done to her: dmg, canTarget) and away (she is not seen, and nothing that sweeps an area finds her: enemiesIn, tickVision, and
   stun, slow, root and taunt pass her by). She is moved to each one she cuts, so that whoever watches her follows the cuts. */
function gwPick(h, tx, ty, slack) {       // whom a cast at this point goes for: the enemy nearest it, a hero before anything else that is about as near, within her reach and in sight; and with nobody near the point, whoever is nearest her
  let best = null, bs = 1e9, own = null, os = 1e9; const reach = GW_RANGE + 40 + (slack || 0);
  for (const u of G.units) {
    if (u.dead || u.team === h.team || u.kind === 'turret' || u.kind === 'crystal' || !canTarget(h, u)) continue;
    const dh = hyp(u.x - h.x, u.y - h.y) - u.r; if (dh > reach) continue;
    const k = u.kind === 'hero' ? 140 : 0, so = dh - k; if (so < os) { os = so; own = u; }
    const d = hyp(u.x - tx, u.y - ty) - u.r * 0.6; if (d > GW_PICK) continue;
    const s = d - k; if (s < bs) { bs = s; best = u; }
  }
  return best || own;
}
function gwStart(h, t, lv) {
  if (h.med) anEnd(h);
  h.gw = { lv, n: 0, t: GW_FIRST, first: t, last: null, got: {}, x0: h.x, y0: h.y, lx: h.x, ly: h.y, out: GW_OUT, c: G.cx };
  h.locked = true; h.away = true; h.atkTarget = null; h.chase = false; h.windT = 0; h.dash = null; h.mvx = h.mvy = 0; h.recallT = 0;
  h.vis[1 - h.team] = false;
  if (G.kit >= 26) h.re[reIx(h, 0)] = { until: G.t + GW_FIRST + GW_GAP * (GW_N - 1) + GW_OUT + 0.4, ready: G.t + GW_ARM };       // (kit 26: pressed again in the glass, the skill is her choice of where to step out: gwTurn)
  skfx(h, 'odile0', h.x, h.y, { tx: t.x, ty: t.y, tid: t.id });
}
function gwTurn(h) {       // Glasswalk pressed again while she is in the glass: out where she went in; and again: beside them after all
  const S = h.gw, ri = skAt(h, 0), r = h.re[ri]; if (!S || !r) { h.re[ri] = null; return false; }
  S.back = !S.back; h.re[ri] = { until: r.until, ready: 0, span: r.span };       // (lit still: she may change her mind until she is out)
  skfx(h, 'odile0b', S.x0, S.y0, { on: S.back ? 1 : 0 });
}
function gwNext(h, S) {       // who is cut next: the nearest not yet cut within a step of the last one; failing that the first of them again, or the nearest of those already cut
  let best = null, bd = 1e9, again = null, ad = 1e9;
  for (const u of G.units) {
    if (u.dead || u.locked || u.team === h.team || u.kind === 'turret' || u.kind === 'crystal') continue;
    const got = S.got[u.id] === 1; if (!got && u.team !== NEUTRAL && !u.vis[h.team]) continue;       // (somebody she cannot see is not found by it)
    const d = hyp(u.x - S.lx, u.y - S.ly) - u.r * 0.6; if (d > GW_HOP) continue;
    if (got) { if (d < ad) { ad = d; again = u; } } else if (d < bd) { bd = d; best = u; }
  }
  if (best) return best;
  const f = S.first; if (S.got[f.id] === 1 && !f.dead && !f.locked && hyp(f.x - S.lx, f.y - S.ly) - f.r * 0.6 <= GW_HOP * 1.5) return f;
  return again;
}
function gwTick(h, dt) {
  const S = h.gw; h.mvx = h.mvy = 0; h.moving = false; h.atkTarget = null; S.t -= dt;
  while (S.t <= 0 && S.n < GW_N) {
    const e = S.n === 0 && !S.first.dead && !S.first.locked ? S.first : gwNext(h, S);
    if (!e) { S.n = GW_N; break; }
    const again = S.got[e.id] === 1, pve = e.kind === 'minion' || e.kind === 'monster';
    const ang = fatan2(S.ly - e.y, S.lx - e.x) + (S.n === 0 ? 0 : S.n % 2 ? 2.3 : -2.3);       // each cut from another side of them
    const p = clampWalk(e.x, e.y, e.x + fcos(ang) * (e.r + 46), e.y + fsin(ang) * (e.r + 46)); h.x = p.x; h.y = p.y; h.face = fatan2(e.y - h.y, e.x - h.x);
    skfx(h, 'odile0h', e.x, e.y, { ix: S.n, ang: h.face, again: again ? 1 : 0, x0: S.lx, y0: S.ly, tid: e.id });
    S.got[e.id] = 1; S.last = e; S.lx = e.x; S.ly = e.y; S.n++; S.t += GW_GAP;
    const pc = G.cx; G.cx = S.c; dmg(h, e, gwDmg(h, S.lv) * (again ? GW_SAME : 1) * (pve ? GW_PVE : 1), 'phys', { skill: true }); G.cx = pc;
  }
  if (S.n >= GW_N) { S.out -= dt; if (S.out <= 0) gwEnd(h); }
}
function gwEnd(h) {       // out of the glass: beside the first of them if they still stand, else beside the last one cut, else where she went in; or where she went in because she chose to (S.back)
  const S = h.gw; if (!S) return; h.gw = null; h.locked = false; h.away = false; { const ri = skAt(h, 0); if (h.re[ri]) h.re[ri] = null; }
  const who = !S.first.dead && !S.first.locked ? S.first : S.last && !S.last.dead && !S.last.locked ? S.last : null, t = S.back ? null : who;
  if (t) { const a = fatan2(S.y0 - t.y, S.x0 - t.x), p = clampWalk(t.x, t.y, t.x + fcos(a) * (t.r + 52), t.y + fsin(a) * (t.r + 52)); h.x = p.x; h.y = p.y; h.face = fatan2(t.y - h.y, t.x - h.x); }
  else { h.x = S.x0; h.y = S.y0; if (S.back && who) h.face = fatan2(who.y - h.y, who.x - h.x); }       // (back where she went in, by choice: facing what she left)
  { const w = nearestWalkable(h.x, h.y); h.x = w.x; h.y = w.y; }
  h.revealT = Math.max(h.revealT, G.t + 1.2);
  if (t && canTarget(h, t)) { h.atkTarget = t; h.chase = true; }       // and she goes on at them
  if (h.ai) h.ai.path = null;
  skfx(h, 'odile0x', h.x, h.y, S.back ? { cuts: S.n, back: 1 } : { cuts: S.n });
}
/* Anneal. h.med = { t: time left, acc, lv, k: half seconds knelt }. She kneels where she is: no step, no blow. It ends when its time
   is up, when she moves or is told to attack, when she casts anything (the second press of the skill itself is Rise), or when she
   is seized (a stun, a taunt, a throw); and however it ends her edge is keen (the buff 'keen', which her passive reads). */
function anStart(h, lv) {
  h.med = { t: AN_T, acc: 0, lv, k: 0 }; h.re[reIx(h, 1)] = { until: G.t + AN_T + 0.3, ready: G.t + AN_READY };
  h.atkTarget = null; h.chase = false; h.windT = 0; h.mvx = h.mvy = 0;
  skfx(h, 'odile1', h.x, h.y, { dur: AN_T });
}
function anEnd(h, dead) {
  const M = h.med; if (!M) return; h.med = null; h.re[skAt(h, 1)] = null; if (dead) return;
  addBuff(h, { k: 'keen', t: KEEN_T, lv: M.lv }); h.atkCd = 0;
  skfx(h, 'odile1x', h.x, h.y, { dur: KEEN_T });
}
function anTick(h, dt) {       // (true: she is still on her knees, and does nothing else this step)
  const M = h.med;
  if (h.mvx || h.mvy || (h.atkTarget && h.chase)) { anEnd(h); return false; }
  h.atkTarget = null; h.windT = 0; h.moving = false;
  for (const b of h.buffs) if (b.k === 'quick' || b.k === 'keen') b.t += dt;       // they wait for her
  if (h.pv.n) h.pv.tu = G.t + TWIN_HOLD;
  M.t -= dt; M.acc += dt;
  while (M.acc >= AN_TICK) {
    M.acc -= AN_TICK; M.k++; heal(h, h, anHeal(M.lv) * AN_TICK * (2 - h.hp / h.maxHp));
    if (M.k % 2 === 0 && (h.pv.n || 0) < TWIN_N - 1) { h.pv.n = (h.pv.n || 0) + 1; h.pv.tu = G.t + TWIN_HOLD; }
  }
  if (M.t <= 0) { anEnd(h); return false; }
  return true;
}
function qsStart(h, lv) {       // Quicksilver: whatever is slowing her is shaken off, and nothing slows her while it lasts (noSlow)
  h.buffs = h.buffs.filter(b => !(b.msMul && b.msMul < 1));
  addBuff(h, { k: 'quick', t: QS_T, msMul: 1 + qsMs(lv), as: qsAs(lv), noSlow: true });
  skfx(h, 'odile2', h.x, h.y, { dur: QS_T });
}
/* Second Image: the fourth blow's second, a moment after the first (h.twin = { at, tgt, amt, tru, magic, crit }, set where the blow
   lands: fireBasic). It carries what rode on the blow itself: a keen edge's true damage, a Gale Bow's magic. */
function twinStrike(h) {
  const W = h.twin; h.twin = null; const t = W.tgt; if (h.dead || !t || t.dead || t.locked) return;
  const pc = G.cx; G.cx = { h, n: 'Second Image', ic: 'twin', c: h.def.passive.c };
  dmg(h, t, W.amt, 'phys', { basic: true, crit: W.crit });
  if (W.tru > 0 && !t.dead) dmg(h, t, W.tru, 'true', { noVamp: true, n: 'Anneal', ic: 'kneel' });
  if (W.magic > 0 && !t.dead) dmg(h, t, W.magic, 'magic', { noVamp: true });
  G.cx = pc; fx('twin', t.x, t.y, { id: h.id, tid: t.id, ax: h.x, ay: h.y, c: h.look.glow }); sfx('hit', t.x, t.y);
}

/* ---------------- Senka: her needles, the tether, and the lamps put out ----------------
   Needles: h.pv.nd of them, NEEDLE_MAX at most, once Needlework is learned: one for every basic attack that lands, and one every
   NEEDLE_REST seconds while she is unseen (h.pv.dusk: nobody of theirs sees her and nothing has hurt her for DUSK_AFTER seconds;
   then she also mends and is quicker on her feet: senkaTick). Needlework throws all she has down one line, each a shot of its own
   that goes through everything, each leaving her hand a moment after the one before (p.wait) so that they land one after another.
   The tether: u.tie = { x, y, r, until, by, dur } on a hero, and G.tied the heroes that have one. He cannot be further than r
   from (x, y): a step that would take him out is brought back onto the ring at the end of every step of the match (tieStep), and
   a leap, a flicker, a pull or a dash that would is cut short where it starts (tiePt, tieRun). Carried further than TETHER_SNAP
   beyond the ring in one go (a Teleport), the thread is left behind.
   The lamps: G.night[T] is the time until which side T is in the dark. While it is, its heroes are its only eyes, each seeing
   NIGHT_R around itself and no further (tickVision: what the side as a whole knows; nightFar: what each of its heroes can make
   out himself, which is all he can aim at). Its minions and turrets fight on as ever (e.visW: what the side would see by day). */
function needleVolley(h, lv, ang) {
  const n = h.pv.nd | 0; if (n < 1) return false;
  h.pv.nd = 0; h.pv.ndT = G.t + NEEDLE_REST; const a = needleDmg(h, lv, G.kit), fan = G.kit >= 29 ? NEEDLE_FAN : 0;
  for (let i = 0; i < n; i++) {       // (until kit 29: one line, one after another. Since: a fan, all but together, the first of them down the middle)
    const p = lineProj(h, fan ? ang + NEEDLE_SLOT[i] * fan : ang, { speed: NEEDLE_SPEED, range: NEEDLE_RANGE, w: NEEDLE_W, pierce: true, look: 'needle', c: '#d9c8ff', ci: 0, quiet: fan ? false : i > 1,
      hit(e) { dmg(h, e, e.kind === 'hero' ? a : a * NEEDLE_PVE, 'phys', { skill: true }); } });
    p.wait = i * (fan ? NEEDLE_FLICK : NEEDLE_GAP); p.nk = i; p.nn = n; if (fan) p.fan = 1;       // (nk of nn: which needle of how many, for the eye)
  }
  skfx(h, 'senka0', h.x, h.y, { ang, cnt: n, fan });
}
function sapHit(h, t) {       // a basic attack of hers on a hero: a little of his quickness is hers for a while
  if (h.dead || t.dead || t.kind !== 'hero' || t.team === h.team) return;
  const im = immuneOf(t); if (im) { blocked(t, im); return; }
  const tb = hasBuff(t, 'sapped'), tn = Math.min(SAP_MAX, (tb ? tb.n : 0) + 1), hb = hasBuff(h, 'sap'), hn = Math.min(SAP_MAX, (hb ? hb.n : 0) + 1);
  addBuff(t, { k: 'sapped', t: SAP_T, n: tn, as: -SAP_AS * tn }); addBuff(h, { k: 'sap', t: SAP_T, n: hn, as: SAP_AS * hn });
  fx('sap', t.x, t.y, { id: h.id, tid: t.id, n: hn });
}
function senkaTick(h, dt) {
  const pv = h.pv;
  if (pv.jump) { if (h.leap !== pv.jump.l) pv.jump = null; else tetherSeek(h); }
  const hid = !h.vis[1 - h.team] && G.t - h.lastDmgT > DUSK_AFTER;
  if (hid !== !!pv.dusk) { pv.dusk = hid; pv.ndT = G.t + NEEDLE_REST; }
  if (hid) {
    h.hp = Math.min(h.maxHp, h.hp + h.maxHp * DUSK_REGEN * dt * (hasBuff(h, 'wither') ? WITHER_K : 1));
    const b = hasBuff(h, 'dusk'); if (b) b.t = 0.3; else addBuff(h, { k: 'dusk', t: 0.3, msMul: DUSK_MS });
    if (h.sk[0] > 0 && (pv.nd | 0) < NEEDLE_MAX) { if (G.t >= pv.ndT) { pv.nd = (pv.nd | 0) + 1; pv.ndT = G.t + NEEDLE_REST; } } else pv.ndT = G.t + NEEDLE_REST;
  }
  if (pv.kept) { const b = hasBuff(h, 'kept'); if (b && b.n === pv.kept) b.t = 9; else addBuff(h, { k: 'kept', t: 9, n: pv.kept, as: SAP_KEEP * pv.kept }); }
}
function tetherLeap(h, lv, ang) {
  const x0 = h.x, y0 = h.y;
  leapTo(h, x0 + fcos(ang) * TETHER_RANGE, y0 + fsin(ang) * TETHER_RANGE, 0.2, () => { h.pv.jump = null; skfx(h, 'senka1l', h.x, h.y, {}); });
  const l = h.leap, d = hyp(l.x1 - x0, l.y1 - y0); l.dur = 0.12 + d / TETHER_SPEED; l.h = 70 + d * 0.14; h.pv.jump = { l, lv };
  skfx(h, 'senka1', x0, y0, { x1: l.x1, y1: l.y1, dur: l.dur });
}
function tetherSeek(h) {       // in the air: has she come down on somebody? (asked every step of the leap, before she is moved)
  const J = h.pv.jump; let e = null, bd = 1e9;
  for (const q of G.heroes) { if (q.team === h.team || q.dead || q.locked || q.away === true || (G.kit >= 29 && q.tie && q.tie.by === h.id && q.tie.until > G.t)) continue; const d = hyp(q.x - h.x, q.y - h.y) - q.r; if (d <= TETHER_CATCH && d < bd) { bd = d; e = q; } }       // (as of kit 29, with two leaps to make: not one who is on his thread already. He goes over that one)
  if (!e) return;
  h.pv.jump = null; h.leap = null; h.z = 0;
  if (!walkable(h.x, h.y)) { const p = clampWalk(e.x, e.y, h.x, h.y); h.x = p.x; h.y = p.y; }       // (over a wall when she met him: she comes down on his side of it)
  h.face = fatan2(e.y - h.y, e.x - h.x);
  const pc = G.cx; G.cx = J.l.cx || null;
  skfx(h, 'senka1h', h.x, h.y, { tid: e.id });
  dmg(h, e, tetherDmg(h, J.lv), 'phys', { skill: true }); if (!e.dead) tether(h, e, tetherT(J.lv));
  G.cx = pc;
}
function tieOf(u) { const l = u.tie; return l && l.until > G.t ? l : null; }
function tiePt(u, x, y) {       // a place he means to get to in one go, brought back inside the thread's reach (null: it is inside already)
  const l = tieOf(u); if (!l) return null; const dx = x - l.x, dy = y - l.y, d = hyp(dx, dy); if (d <= l.r) return null;
  return clampWalk(l.x, l.y, l.x + dx / d * l.r, l.y + dy / d * l.r);
}
function tieRun(u, ang, d) {       // how far a dash that way can go before the thread is taut
  const l = tieOf(u); if (!l) return d; const px = u.x - l.x, py = u.y - l.y, c = fcos(ang), s = fsin(ang), b = px * c + py * s, q = b * b - (px * px + py * py - l.r * l.r);
  return q <= 0 ? 0 : Math.max(0, Math.min(d, Math.sqrt(q) - b));
}
function tether(h, u, dur) {       // returns whether it took hold
  if (u.dead || u.locked || u.kind !== 'hero' || u.away === true) return false;
  const sb = steadyOf(u); if (sb) { blocked(u, sb); return false; }
  if (u.has.wardboots) dur *= 0.75;
  logHold(u, 'tether', dur);
  u.tie = { x: h.x, y: h.y, r: TETHER_R, until: G.t + dur, dur, by: h.id }; if (!G.tied.includes(u)) G.tied.push(u);
  u.recallT = 0; if (u.tp) tpStop(u, true);
  if (u.leap) { const l = u.leap, p = tiePt(u, l.x1, l.y1); if (p) { l.x0 = u.x; l.y0 = u.y; l.x1 = p.x; l.y1 = p.y; l.dur = Math.max(0.05, l.dur - l.t); l.t = 0; } }       // (in the air when it caught him: he comes down inside the ring)
  if (u.disp) { const d = u.disp, p = tiePt(u, d.x1, d.y1); if (p) { d.x0 = u.x; d.y0 = u.y; d.x1 = p.x; d.y1 = p.y; d.dur = Math.max(0.05, d.dur - d.t); d.t = 0; } }
  if (u.dash) u.dash.left = tieRun(u, u.dash.ang, u.dash.left);
  fx('tether', u.x, u.y, { id: u.id, by: h.id, px: h.x, py: h.y, r: TETHER_R, dur }); sfx('chain', u.x, u.y);
  return true;
}
function tieStep() {       // at the end of every step: whoever is tied is inside his ring, wherever the step took him
  const T = G.tied;
  for (let i = T.length - 1; i >= 0; i--) {
    const u = T[i], l = u.tie;
    if (!l || u.dead || G.t >= l.until) { if (l) { u.tie = null; if (!u.dead) fx('tetherEnd', u.x, u.y, { id: u.id }); } T.splice(i, 1); continue; }
    if (u.away === true) continue;
    const dx = u.x - l.x, dy = u.y - l.y, d = hyp(dx, dy); if (d <= l.r) continue;
    if (d > l.r + TETHER_SNAP) { u.tie = null; T.splice(i, 1); fx('tetherEnd', u.x, u.y, { id: u.id, snap: 1 }); continue; }
    const p = clampWalk(l.x, l.y, l.x + dx / d * l.r, l.y + dy / d * l.r); u.x = p.x; u.y = p.y;
  }
}
function nightFall(h, lv) {
  const T = 1 - h.team;
  G.night[T] = Math.max(G.night[T], G.t + NIGHT_T); G.visT = 0;       // (what each side sees is worked out afresh at the next step)
  addBuff(h, { k: 'lampless', t: NIGHT_T, dur: NIGHT_T, msMul: 1 + nightMs(lv), as: nightAs(lv) });
  if (h.sk[0] > 0) { h.pv.nd = NEEDLE_MAX; h.pv.ndT = G.t + NEEDLE_REST; }
  for (const e of G.heroes) if (e.team === T && !e.dead) logHold(e, 'dark', NIGHT_T);
  skfx(h, 'senka2', h.x, h.y, { dur: NIGHT_T, team: T }); ev({ t: 'night', team: T, by: h.id, dur: NIGHT_T });
}
function nightSeen(T, e) {       // by night: is one of side T's heroes near enough to e to make it out?
  for (const v of G.heroes) {
    if (v.team !== T || v.dead) continue;
    const dx = v.x - e.x, dy = v.y - e.y, d2 = dx * dx + dy * dy; if (d2 > NIGHT_R * NIGHT_R) continue;
    if (e.camo ? d2 < CAMO_SEE * CAMO_SEE || e.revealT > G.t : e.bush < 0 || v.bush === e.bush || d2 < 190 * 190 || e.revealT > G.t) return true;
  }
  return false;
}
function nightFar(src, t) {       // (asked only while src's side is in the dark) too far from src himself for him to make out
  if ((src.kind !== 'hero' && src.kind !== 'clone') || t.kind === 'turret' || t.kind === 'crystal') return false;
  const dx = t.x - src.x, dy = t.y - src.y; return dx * dx + dy * dy > NIGHT_R * NIGHT_R;
}

/* ---------------- Halvar: his echoes, and the Stormhorn ----------------
   An echo is a unit of its own (kind 'clone'): it has health, can be hit and killed, and is seen or not as a hero would be. It
   carries enough of what a hero carries (key, skin, look, def, castN, castI, ...) for the view to draw it as him. It hits what he
   hits, or failing that whoever of theirs is nearest it, and never strays far from him; what it does is put down to him (dmg, kill).
   It is worth nothing to whoever kills it. */
function echoesOf(h) { const out = []; for (const u of G.units) if (u.kind === 'clone' && u.owner === h && !u.dead) out.push(u); return out; }
function echoEnd(u) { if (u.dead) return; u.dead = true; u.hp = 0; fx('echoEnd', u.x, u.y, { id: u.id, c: u.look.glow }); }
function echoSpawn(h, x, y, lv, slot) {
  const u = newUnit('clone', h.team, x, y, { owner: h, key: h.key, skin: h.skin, look: h.look, def: h.def, name: h.name, level: h.level, r: 34, slot, lv,
    maxHp: Math.round(h.maxHp * ECHO_HP), armor: h.armor, mr: h.mr, ad: h.ad * echoAd(lv), asp: h.asp, range: h.range, ms: h.ms * 1.06, msBase: h.ms * 1.06, melee: true, face: h.face,
    life: ECHO_T, tgt: null, thinkT: 0, dash: null, leap: null, form: 0, castN: 0, castI: 0, castAnim: 0, z: 0, mp: 1, maxMp: 1, pv: {}, has: {}, recallT: 0, reviveT: 0 });
  u.hp = Math.max(1, u.maxHp * (h.hp / h.maxHp)); u.bush = h.bush; u.vis = [h.vis[0], h.vis[1]];
  fx('echo', u.x, u.y, { id: u.id, x0: h.x, y0: h.y, c: h.look.glow }); return u;
}
function echoFist(u, e, amt) {       // his Stormknuckle found somebody: the echo goes for the same one
  if (u.dead || u.stunT > 0 || u.disp || u.air || e.dead) return; const d = hyp(e.x - u.x, e.y - u.y); if (d > ECHO_FIST_R) return;
  const ang = fatan2(e.y - u.y, e.x - u.x); u.tgt = e; u.castN++; u.castI = 1; u.castAnim = 0.3;
  startDash(u, ang, d + FIST_PUSH + 60, 1700, { w: 60, aim: e, stopOn: q => q === e, hit(q) { if (q === e) { dmg(u, e, amt, 'phys', { skill: true, n: 'Echoes', ic: 'echo' }); fx('echoHit', e.x, e.y, { c: u.look.glow, ang }); } } });
}
function tickEcho(u, dt) {
  const h = u.owner; u.life -= dt;
  if (u.lan) { if (h.dead) { lanEnd(u, 'gone'); return; } if (u.life <= 0) { lanEnd(u, 'time'); return; } u.ad = h.ad * lanAd(u.lv); u.asp = h.asp; }       // (a Lantern Echo: it stays through his other form, and strikes as he would now)
  else if (u.life <= 0 || h.dead || h.form) { echoEnd(u); return; }
  if (u.castAnim > 0) u.castAnim -= dt;
  if (u.stunT > 0 || u.disp || u.air) { u.dash = null; return; }
  if (u.dash) { const q = u.dash.o.aim; if (q && !q.dead) u.dash.ang = fatan2(q.y - u.y, q.x - u.x); stepDash(u, dt); return; }       // (it runs at whoever he struck, wherever the blow has sent them)
  const side = h.face + (u.slot === 2 ? Math.PI : u.slot ? 2.3 : -2.3);
  if (hyp(u.x - h.x, u.y - h.y) > ECHO_LEASH + 240) { const p = nearestWalkable(h.x + fcos(side) * 100, h.y + fsin(side) * 100); u.x = p.x; u.y = p.y; u.tgt = null; u.windT = 0; u.cp = null; }       // left behind (he flickered, or went home): it is beside him again
  if (u.lan && u.rootT <= 0) { const dx = u.x - h.x, dy = u.y - h.y, d = hyp(dx, dy); if (d < LAN_APART) { const a = d > 1 ? fatan2(dy, dx) : side, p = clampWalk(u.x, u.y, u.x + fcos(a) * LAN_DRIFT * dt, u.y + fsin(a) * LAN_DRIFT * dt); u.x = p.x; u.y = p.y; } }       // (a Lantern Echo does not stand in him: it drifts off to one side, so that he can be told from it)
  u.thinkT -= dt;
  if (u.thinkT <= 0 || (u.tgt && !canTarget(u, u.tgt))) {
    u.thinkT = 0.25; let t = null; const ht = h.atkTarget;
    if (u.tauntT > 0 && u.tauntBy && !u.tauntBy.dead) t = u.tauntBy;
    else if (ht && canTarget(u, ht) && hyp(ht.x - h.x, ht.y - h.y) < ECHO_LEASH) t = ht;
    else { let bd = 1e9; for (const e of G.units) { if (e.team === NEUTRAL || e.kind === 'turret' || e.kind === 'crystal' || !canTarget(u, e) || hyp(e.x - h.x, e.y - h.y) > ECHO_LEASH) continue; let d = hyp(e.x - u.x, e.y - u.y) - e.r; if (d > ECHO_SEEK) continue; if (e.kind !== 'hero') d += 300; if (d < bd) { bd = d; t = e; } } }
    u.tgt = t;
  }
  const t = u.tgt;
  if (t) {
    const d = hyp(t.x - u.x, t.y - u.y) - t.r;
    if (d <= u.range) { u.face = fatan2(t.y - u.y, t.x - u.x); attackStep(u, t); if (u.lan) u.busyT = G.t; }
    else if (u.windT <= 0 && u.rootT <= 0) chaseMove(u, t, dt);
  } else if (u.rootT <= 0) {
    const x = h.x + fcos(side) * 105, y = h.y + fsin(side) * 105;
    if (hyp(x - u.x, y - u.y) > 46) goTo(u, -7 - u.slot, x, y, dt); else u.face = h.face;
  }
}
/* The Stormhorn. On: his echoes go, his own two cooldowns are noted (they go on running while he is the ram), the ram's skills are
   ready, he is bigger and has more health (recalc: forms.hp). Off: when its time is up (his passive's tick) or he falls; his own
   cooldowns are what they would have come down to, and only now does the ultimate's start. */
function beastOn(h, lv) {
  for (const u of echoesOf(h)) echoEnd(u);
  h.pv.keep = { t: G.t, c: [h.cds[0], h.cds[1]] }; h.pv.bt = G.t + BEAST_T; h.pv.sky = false;
  h.form = 1; h.r = BEAST_R; h.cds[0] = h.cds[1] = 0; h.re = [null, null, null]; h.windT = 0;
  addBuff(h, { k: 'beast', t: BEAST_T + 0.5, msMul: BEAST_MS }); recalc(h);
}
function beastOff(h, dead) {
  if (!h.form) return; const k = h.pv.keep, s = h.def.skills[2];
  h.form = 0; h.r = 36; h.re = [null, null, null]; h.windT = 0; h.buffs = h.buffs.filter(b => b.k !== 'beast');
  for (let i = 0; i < 2; i++) h.cds[i] = k ? Math.max(0, k.c[i] - (G.t - k.t)) : 0;
  h.cds[2] = skillCd(s, h.sk[2]) * (1 - h.cdr); h.pv.keep = null;
  recalc(h); if (!dead) { fx('beastOff', h.x, h.y, { id: h.id }); sfx('skill', h.x, h.y); }
}
/* ---------------- Halvar, the Lantern-Heart (KIT_V 42) ----------------
   A Lantern Echo is an echo as above (kind 'clone', drawn as him) with `lan`: it is made of smoke, so it has no health to speak
   of and counts blows (hp: how many of an enemy hero's it still stands; lanStruck), it stays when he becomes the Sovereign, and
   however it goes out it tells him so (lanEnd; why: 'time' its time is up, 'broken', 'gyre' gone into a Twin Gyre, 'vault' kicked
   off, 'still' drawn back by Aether Palm, 'gone' he fell). All but the last two are Returning Sparks (sparks). busyT: when it last
   struck or was struck. */
function lanSpawn(h, x, y, lv, slot) {
  const u = newUnit('clone', h.team, x, y, { owner: h, key: h.key, skin: h.skin, look: h.look, def: h.def, name: h.name, level: h.level, r: 34, slot, lv, lan: true,
    maxHp: LAN_HITS, hp: LAN_HITS, armor: 0, mr: 0, ad: h.ad * lanAd(lv), asp: h.asp, range: LAN_RANGE, ms: h.ms * 1.1, msBase: h.ms * 1.1, melee: true, face: h.face,
    life: LAN_T, busyT: G.t, tgt: null, thinkT: 0, dash: null, leap: null, form: 0, castN: 0, castI: 0, castAnim: 0, z: 0, mp: 1, maxMp: 1, pv: {}, has: {}, recallT: 0, reviveT: 0 });
  u.bush = h.bush; u.vis = [h.vis[0], h.vis[1]];
  fx('lan', u.x, u.y, { id: u.id, x0: h.x, y0: h.y, c: h.look.glow }); return u;
}
function lanStruck(src, u, f) {
  if (f.dot) return 0;
  const w = !src || src.kind === 'hero' || src.kind === 'clone' || src.epic ? 1 : src.kind === 'turret' || src.kind === 'crystal' ? LAN_HITS : LAN_SMALL;
  u.hp -= w; u.busyT = u.lastDmgT = G.t; u.flash = 0.12;
  if (src && src.kind === 'hero') { src.lastCombatT = G.t; src.revealT = G.t + 1.2; }
  fx('lanHit', u.x, u.y, { id: u.id, c: u.look.glow });
  if (u.hp <= 1e-6) lanEnd(u, 'broken');
  return 0;
}
function lanEnd(u, why) {
  if (u.dead) return; u.dead = true; u.hp = 0; const h = u.owner;
  fx('lanEnd', u.x, u.y, { id: u.id, c: u.look.glow, why, hid: h.id });
  if (why !== 'gone' && why !== 'still' && !h.dead) sparks(h);
}
function sparks(h) {       // Returning Sparks
  for (let i = 0; i < 2; i++) if (h.cds[i] > 0) h.cds[i] = Math.max(0, h.cds[i] - SPARK_CD);
  const b = hasBuff(h, 'kindled'), n = Math.min(KIN_MAX, (b ? b.n : 0) + 1);
  addBuff(h, { k: 'kindled', t: KIN_T, n, as: KIN_AS * n, msMul: 1 + KIN_MS * n }); fx('sparks', h.x, h.y, { id: h.id, n });
}
/* his passive, every step: what is due (the form's end, the Palm's breath drawn, the Collapse let go), and Stoked Flame */
function wickTick(h, dt) {
  const P = h.pv;
  if (h.form && G.t >= P.st && !P.col) sovOff(h);
  if (P.pal && G.t >= P.pal.t) palmGo(h);
  if (P.col && G.t >= P.col.t) collapseGo(h);
  const k = lerp(WICK_HI, WICK_LO, clamp((h.hp / h.maxHp - WICK_AT) / (1 - WICK_AT), 0, 1));
  h.hp = Math.min(h.maxHp, h.hp + h.maxHp * k * dt * (hasBuff(h, 'wither') ? WITHER_K : 1)); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * k * dt);       // (withered: it mends him the less, as everything does)
}
/* his basic attack: the true damage of Tempered Focus while it has blows left, and as the Sovereign the claws that take in whoever
   else stands in the arc in front of him */
function wickBasic(h, t, ctx) {
  const tb = hasBuff(h, 'tempered'), tru = tb && tb.n > 0 ? temperDmg(h) : 0, sov = !!h.form;
  if (tru) { if (--tb.n <= 0) tb.t = 0; ctx.big = true; }
  if (tru || sov) ctx.after = (tgt, amt) => {
    if (tru && !tgt.dead) { dmg(h, tgt, tru, 'true', { noVamp: true, n: 'Tempered Focus', ic: 'palm' }); fx('temper', tgt.x, tgt.y, { id: h.id, tid: tgt.id }); }
    if (sov) { for (const e of enemiesInCone(h.team, h.x, h.y, h.range + 90, h.face, SOV_ARC)) if (e !== tgt) dmg(h, e, amt * SOV_CLEAVE, 'phys', { n: 'Sovereign Reach', ic: 'sovereign' }); fx('sovClaw', h.x, h.y, { id: h.id, ang: h.face }); }
  };
}
/* Solar Gyre: a lunge that stops in the first enemy it meets. The echo that is near enough as he sets off (twin) goes into the blow
   if it is still standing when the blow lands; a lunge that meets nobody leaves it be. Either way the Palm is his for a while. */
function solarGyre(h, lv, ang) {
  let twin = null, bd = GYRE_ECHO_R; for (const u of echoesOf(h)) { const d = hyp(u.x - h.x, u.y - h.y); if (d <= bd) { bd = d; twin = u; } }
  skfx(h, 'hvQ', h.x, h.y, { ang, d: GYRE_D, tw: twin ? twin.id : 0 });
  h.re[reIx(h, 0)] = { until: G.t + PALM_T, ready: G.t + PALM_ARM };
  startDash(h, ang, GYRE_D, GYRE_SPEED, { w: GYRE_W, stopOn: () => true, hit(e) { gyreHit(h, lv, e, ang, twin); } });
}
function gyreHit(h, lv, e, ang, twin) {
  const tw = twin && !twin.dead ? twin : null, a = gyreDmg(h, lv) * (tw ? GYRE_TWIN : 1);
  if (tw) { const x0 = tw.x, y0 = tw.y; lanEnd(tw, 'gyre'); skfx(h, 'hvQt', e.x, e.y, { ang, x0, y0, r: GYRE_AOE }); for (const o of enemiesIn(h.team, e.x, e.y, GYRE_AOE)) if (o !== e) dmg(h, o, a, 'phys', { skill: true }); }
  dmg(h, e, a, 'phys', { skill: true });
  if (!e.dead) { e.shredT = G.t + GYRE_SHRED_T; e.shredK = GYRE_SHRED; if (tw) stun(e, GYRE_STUN); if (!e.epic) pullTo(e, e.x + fcos(ang) * GYRE_PUSH, e.y + fsin(ang) * GYRE_PUSH, 0.16); }
  skfx(h, 'hvQh', e.x, e.y, { ang, tid: e.id, tw: tw ? 1 : 0, t: GYRE_SHRED_T });
}
/* The Searing Star-Disc (Solar Gyre while he is the Sovereign): it flies through whatever is not a hero and bursts on the first
   hero, or where its flight ends, into a vortex that hurts and slows for a while. */
function starDisc(h, lv, ang) {
  let burst = false; h.re[reIx(h, 0)] = { until: G.t + PALM_T, ready: G.t + PALM_ARM };
  const go = (x, y) => { if (burst) return; burst = true; discVortex(h, lv, x, y); };
  skfx(h, 'hvD', h.x, h.y, { ang });
  lineProj(h, ang, { speed: DISC_SPEED, range: DISC_RANGE, w: DISC_W, pierce: true, quiet: true, look: 'stardisc', c: '#ffd76a', ci: 0,
    hit(e, p) { if (burst || e.kind !== 'hero') return; p.left = 0; go(e.x, e.y); }, end(p) { go(p.x, p.y); } });
}
function discVortex(h, lv, x, y) {
  const n = Math.round(DISC_T / DISC_TICK); let k = 0;
  skfx(h, 'hvDv', x, y, { r: DISC_R, dur: DISC_T }); sfx('boom', x, y);
  zone(h, x, y, { dur: DISC_T, r: DISC_R, tick: DISC_TICK, look: 'vortex', c: '#ffd76a', ci: 0, each() { k++; },
    hit(e) { if (k >= n) return; let hp = e.maxHp * DISC_HP; if (e.kind !== 'hero' && hp > DISC_CAP) hp = DISC_CAP; dmg(h, e, (discDmg(h, lv) + hp) / n, 'phys', { skill: true }); slow(e, DISC_SLOW, DISC_TICK + 0.2); } });
}
/* Aether Palm. The press: he stands and draws breath (h.pv.pal; what is struck at him meanwhile is the less for it: dmg), an idle
   echo is drawn back for Tempered Focus (Still Flame), and Solar Gyre's cooldown becomes the Palm's. The breath drawn (palmGo, from
   his passive's tick): the cone, and the lantern's sight. Caught and held in the middle of the breath, nothing comes of it. */
function aetherPalm(h, lv, ang) {
  h.pv.pal = { t: G.t + PALM_DRAW, ang, lv }; h.castLock = Math.max(h.castLock, PALM_DRAW); h.mvx = h.mvy = 0;
  h.cds[0] = Math.max(h.cds[0], palmCd(lv) * (1 - h.cdr));
  let idle = null; for (const u of echoesOf(h)) if (G.t - u.busyT >= LAN_IDLE && (!idle || u.busyT < idle.busyT)) idle = u;
  if (idle) { lanEnd(idle, 'still'); addBuff(h, { k: 'tempered', t: TEMPER_T, n: TEMPER_N, ten: TEMPER_TEN }); }
  skfx(h, 'hvE', h.x, h.y, { ang, t: PALM_DRAW, still: idle ? 1 : 0, sx: idle ? idle.x : 0, sy: idle ? idle.y : 0 });
}
function palmGo(h) {
  const P = h.pv.pal; h.pv.pal = null; if (h.stunT > 0 || h.disp || h.air || h.reviveT > 0) return;
  const pc = G.cx, s = h.def.skills[0].two; G.cx = { h, n: s.name, ic: s.ic, c: s.c };
  skfx(h, 'hvE2', h.x, h.y, { ang: P.ang, r: PALM_R, a: PALM_A, see: PALM_SEE }); sfx('slam', h.x, h.y);
  for (const e of enemiesInCone(h.team, h.x, h.y, PALM_R, P.ang, PALM_A)) { dmg(h, e, palmDmg(h, P.lv), 'phys', { skill: true }); if (!e.dead) knockUp(e, PALM_UP, 150); }
  for (const e of G.units) {
    if (e.dead || e.team === h.team || e.team === NEUTRAL || e.kind === 'turret' || e.kind === 'crystal' || hyp(e.x - h.x, e.y - h.y) > PALM_SEE) continue;
    const hid = e.kind === 'hero' && (!e.vis[h.team] || e.camo || e.bush >= 0); e.revealT = Math.max(e.revealT, G.t + PALM_SEE_T);
    if (hid) skfx(h, 'hvEs', e.x, e.y, { tid: e.id, dur: PALM_SEE_T });
  }
  G.cx = pc;
}
/* Incense Echoes: the dash, and the echoes that stand up out of its smoke, to either side of where it will end (a third, as the
   Sovereign, behind). Echoes still standing from the last time go out first, as if their time were up. */
function incenseEchoes(h, lv, ang) {
  for (const u of echoesOf(h)) lanEnd(u, 'time');
  const n = h.form ? LAN_N2 : LAN_N, x0 = h.x, y0 = h.y, c = fcos(ang), sn = fsin(ang);
  for (let i = 0; i < n; i++) { const side = i === 2 ? 0 : i ? 1 : -1, f = i === 2 ? 0.3 : 0.78, p = clampWalk(x0, y0, x0 + c * INC_D * f - sn * 88 * side, y0 + sn * INC_D * f + c * 88 * side); lanSpawn(h, p.x, p.y, lv, i); }
  skfx(h, 'hvW', x0, y0, { ang, d: INC_D });
  h.re[reIx(h, 1)] = { until: G.t + VAULT_T, ready: G.t + VAULT_ARM };
  startDash(h, ang, INC_D, INC_SPEED, {});
}
/* Spark Vault: the echo he kicks off is the one that lets him land nearest the spot he points at (of those within VAULT_PICK of him:
   vaultPick); he lands within VAULT_D of where it stood. No echo near enough: no vault (and the press is not spent). */
function vaultPick(h, tx, ty) {
  let best = null, bs = 1e9;
  for (const u of echoesOf(h)) { const du = hyp(u.x - h.x, u.y - h.y); if (du > VAULT_PICK) continue; const sc = Math.max(0, hyp(tx - u.x, ty - u.y) - VAULT_D) * 4 + du; if (sc < bs) { bs = sc; best = u; } }
  return best;
}
function sparkVault(h, lv, tx, ty) {
  if (h.rootT > 0) return false; const u = vaultPick(h, tx, ty); if (!u) return false;
  const dx = tx - u.x, dy = ty - u.y, d = hyp(dx, dy); if (d > VAULT_D) { tx = u.x + dx / d * VAULT_D; ty = u.y + dy / d * VAULT_D; }
  const x0 = h.x, y0 = h.y, ex = u.x, ey = u.y; lanEnd(u, 'vault');
  leapTo(h, tx, ty, VAULT_FLY, () => { skfx(h, 'hvW2l', h.x, h.y, { r: VAULT_R }); sfx('slam', h.x, h.y); for (const e of enemiesIn(h.team, h.x, h.y, VAULT_R)) dmg(h, e, vaultDmg(h, lv), 'phys', { skill: true }); });
  h.leap.h = 170; skfx(h, 'hvW2', x0, y0, { ex, ey, x1: h.leap.x1, y1: h.leap.y1, t: VAULT_FLY });
}
/* Unchained Sovereign: a form on a clock (h.pv.st: when it ends), like the Stormhorn before it but worn, not become: his skills
   and their cooldowns stay his own. The ultimate's button is a chain held open for as long as the form lasts (re[2].hold), so its
   cooldown starts when the flame goes out, and its second press is the Collapse: the flame drawn in (h.pv.col, he stands), then
   the beam (collapseGo, from his passive's tick), which ends the form. */
function sovOn(h, lv) {
  const sh = { v: sovShield(h, lv), t: SOV_T }; h.shields.push(sh);
  h.pv.st = G.t + SOV_T; h.pv.col = null; h.pv.ssh = sh; h.form = 1; h.windT = 0;
  h.re[2] = { until: G.t + SOV_T + COL_T, ready: G.t + SOV_ARM, hold: true };
  addBuff(h, { k: 'sovereign', t: SOV_T + COL_T + 0.5, msMul: 1 + sovMs(lv), as: sovAs(lv) }); recalc(h);
  skfx(h, 'hvR', h.x, h.y, { dur: SOV_T });
}
function sovOff(h, dead) {
  if (!h.form) return; h.form = 0; h.re[2] = null; h.pv.col = null; h.windT = 0; h.buffs = h.buffs.filter(b => b.k !== 'sovereign');
  if (h.pv.ssh) { h.pv.ssh.v = 0; h.pv.ssh = null; }
  recalc(h); if (!dead) { fx('sovOff', h.x, h.y, { id: h.id }); sfx('skill', h.x, h.y); }
}
function collapse(h, lv, ang) {
  h.pv.col = { t: G.t + COL_T, ang, lv }; h.castLock = Math.max(h.castLock, COL_T); h.mvx = h.mvy = 0;
  skfx(h, 'hvC', h.x, h.y, { ang, t: COL_T, len: COL_LEN, w: COL_W });
}
function collapseGo(h) {
  const C = h.pv.col; h.pv.col = null; const pc = G.cx, s = h.def.skills[2].two; G.cx = { h, n: s.name, ic: s.ic, c: s.c };
  const ex = h.x + fcos(C.ang) * COL_LEN, ey = h.y + fsin(C.ang) * COL_LEN;
  skfx(h, 'hvC2', h.x, h.y, { ang: C.ang, x2: ex, y2: ey, w: COL_W }); sfx('boom', h.x, h.y); h.face = C.ang;
  for (const u of G.units) {
    if (u.dead || u.team === h.team || u.kind === 'turret' || u.kind === 'crystal' || u.away === true || segDist(u.x, u.y, h.x, h.y, ex, ey) > COL_W / 2 + u.r * 0.6) continue;
    let m = (u.maxHp - u.hp) * COL_HP; if (u.kind !== 'hero' && m > COL_CAP) m = COL_CAP;
    dmg(h, u, colDmg(h, C.lv) + m, 'magic', { skill: true });
  }
  G.cx = pc; sovOff(h);
}
/* Squallsong: the squall its bearer's basic attack lets loose at t and whoever else of theirs is nearest t */
function squall(h, t) {
  let a = squallDmg(h), crit = false; if (h.crit > 0 && rnd() < h.crit) { a *= h.critDmg; crit = true; }
  const hit = t.dead ? [] : [t], near = [];
  for (const e of G.units) {
    if (e === t || e.dead || e.locked || e.team === h.team || e.kind === 'turret' || e.kind === 'crystal') continue;
    if ((e.kind === 'hero' || e.kind === 'clone') && !e.vis[h.team]) continue;
    if (e.kind === 'monster' && !e.aggro && t.kind !== 'monster') continue;
    const d = hyp(e.x - t.x, e.y - t.y) - e.r * 0.6; if (d <= SQUALL_R) near.push([d, e]);
  }
  near.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id); for (let i = 0; i < near.length && hit.length < SQUALL_N; i++) hit.push(near[i][1]);
  fx('squall', t.x, t.y, { id: h.id, ids: hit.map(e => e.id), crit });
  for (const e of hit) dmg(h, e, e.kind === 'minion' ? a * 2 : a, 'magic', { noVamp: true, crit, n: 'Squall', ic: 'fan' });
  addBuff(h, { k: 'squall', t: 2, msMul: SQUALL_MS });
}
/* ---------------- per-unit tick ---------------- */
function tickCommon(u, dt) {
  if (u.stunT > 0) u.stunT -= dt; if (u.rootT > 0) u.rootT -= dt;
  if (u.tauntT > 0) { u.tauntT -= dt; const by = u.tauntBy; if (u.tauntT <= 0 || !by || by.dead || by.locked) { u.tauntT = 0; u.tauntBy = null; if (u.kind === 'hero' && u.atkTarget === by) { u.atkTarget = null; u.chase = false; } } }
  if (u.flash > 0) u.flash -= dt; if (u.atkAnim > 0) u.atkAnim -= dt * 3 * Math.max(1, u.asp);
  if (u.shields.length) { for (const s of u.shields) { if (s.pool) s.t = s.by.dead ? 0 : s.until - G.t; else s.t -= dt; } u.shields = u.shields.filter(s => s.t > 0 && s.v > 0.5); }       // (pool: a shield shared by several, in each one's list: it keeps its own time, and goes with whoever raised it)
  if (u.sg) stingTick(u);
  if (u.pb) paperBleed(u);
  if (u.sear) searTick(u);
  if (u.cb) cinderTick(u);
  if (u.rot) rotTick(u);       // (Golgoth's Mycelial Onslaught)
  if (u.buffs.length) { let ch = false; for (const b of u.buffs) { b.t -= dt; if (b.sh && !(b.sh.v > 0.5 && b.sh.t > 0)) b.t = 0; if (b.t <= 0) ch = true; } if (ch) u.buffs = u.buffs.filter(b => b.t > 0); }       // sh: gone with the shield it came with
  if (u.kind !== 'hero' && u.msBase) { let m = 1; for (const b of u.buffs) if (b.msMul && b.msMul < m) m = b.msMul; u.ms = u.msBase * m; }
  if (u.disp) {
    const d = u.disp; d.t += dt; const k = Math.min(1, d.t / d.dur);
    u.x = lerp(d.x0, d.x1, k); u.y = lerp(d.y0, d.y1, k); if (k >= 1) u.disp = null;
  }
  if (u.air) {       // thrown up: over the top and down again
    const a = u.air; a.t += dt; const k = a.t / a.dur;
    if (k >= 1) { u.air = null; if (!u.leap) u.z = 0; fx('land', u.x, u.y, { id: u.id }); sfx('thud', u.x, u.y); }
    else if (!u.leap) u.z = a.lift ? a.z0 * (1 - k) + a.h * Math.min(1, a.t / 0.22, (a.dur - a.t) / 0.13) : a.z0 * (1 - k) + 4 * k * (1 - k) * a.h;       // (lift: hung up by Ravel's threads: up, and there for as long as they hold)
  }
  const ak = G.kit >= 33 && u.buffs.length ? atkK(u) : 1;       // (slowed of hand: Sari's gears and her dome)
  if (u.windT > 0) {
    const t = u.windTgt;
    if (!t || t.dead || t.locked || u.stunT > 0 || u.disp || (t.camo && u.kind !== 'turret' && u.kind !== 'crystal' && !t.vis[u.team])) u.windT = 0;
    else { u.windT -= dt * ak; if (u.windT <= 0) {
      const fl = u.flurry ? flurryOf(u, t) : null;
      fireBasic(u, t);
      if (fl) { fl.n--; fx('flurryHit', t.x, t.y, { id: u.id, ci: fl.ci, n: fl.n, ang: u.face }); if (fl.n > 0 && !t.dead) u.atkCd = FLURRY_GAP; else { endFlurry(u); u.atkCd = Math.max(0.05, 1 / u.asp - 0.26 / u.asp); } }       // the last of them: back to his own pace
      else u.atkCd = Math.max(0.05, 1 / u.asp - u.windup);
    } }
  } else if (u.atkCd > 0) u.atkCd -= dt * ak;
  u.moving = false; u.vx = u.vy = 0;
}
/* What a turret or crystal may shoot: whoever is inside its range AND standing on lane or base ground. The woods are out of bounds
   to it, however close. The one exception is whoever is hitting it: that it answers, from a little further out too. */
function guards(s, u) { const d = hyp(u.x - s.x, u.y - s.y); return d <= s.range + u.r && laneSd(u.x, u.y) > 0; }
function answers(s, u) { return s.hitBy === u && G.t - s.hitT < 2.5 && hyp(u.x - s.x, u.y - s.y) <= s.range + 400; }
/* and whoever has just hurt one of its own heroes on its ground, from just outside it too: stepping into the trees does not make a dive safe */
function defends(s, e) { const v = e.aggroV; return e.kind === 'hero' && G.t - e.aggroT < 2 && !!v && !v.dead && v.team === s.team && guards(s, v) && hyp(e.x - s.x, e.y - s.y) <= s.range + 150; }
function tickStructure(s, dt) {
  let t = s.tgt;
  if (t && (t.dead || !(guards(s, t) || answers(s, t) || defends(s, t)))) t = null;
  if (!t || t.kind !== 'hero') {
    for (const e of G.heroes) if (e.team !== s.team && !e.dead && G.t - e.aggroT < 2 && (guards(s, e) || defends(s, e))) { t = e; break; }
  }
  if (!t) {
    let bd = 1e9;
    const U = G.units;
    for (let i = 0; i < U.length; i++) { const u = U[i]; if (u.dead || u.team === s.team || (u.kind !== 'minion' && u.kind !== 'clone')) continue; const dx = u.x - s.x, dy = u.y - s.y, lim = s.range + u.r; if (dx * dx + dy * dy > lim * lim * 1.000001) continue; const d = hyp(dx, dy); if (d < bd && d <= lim && guards(s, u)) { bd = d; t = u; } }       // (the plain squares first: most of the map is nowhere near)
    if (!t) for (const u of G.heroes) { if (u.team === s.team || u.dead) continue; const d = hyp(u.x - s.x, u.y - s.y); if (d < bd && d <= s.range + u.r && guards(s, u)) { bd = d; t = u; } }
    if (!t && s.hitBy && !s.hitBy.dead && answers(s, s.hitBy)) t = s.hitBy;
  }
  if (t !== s.tgt) { s.tgt = t; s.ramp = 0; }
  if (t) attackStep(s, t);
}
function tickMinion(m, dt) {
  if (m.stunT > 0 || m.disp) return;
  if (m.pw) wdPower(m, dt);       // (a foe of Wave Defense that can do more than strike)
  m.thinkT -= dt;
  if (m.thinkT <= 0 || (m.tgt && (m.tgt.dead || m.tgt.locked))) {
    m.thinkT = 0.3 + rnd() * 0.1; let best = null, bd = 1e9;
    const ar = m.fk ? m.ar : m.mtype === 'lord' ? 620 : 540;
    for (const u of G.units) {
      if (u.dead || u.team === m.team || u.team === NEUTRAL || u.locked || u.kind === 'ward') continue;
      if (m.sack && u.kind !== 'turret' && u.kind !== 'crystal') continue;       // (a raider: walls and nothing else)
      if (u.kind === 'hero' && !u.vis[m.team] && !(G.night[m.team] > G.t && u.visW && u.visW[m.team])) continue;       // (by night a minion sees as by day: visW)
      let d = hyp(u.x - m.x, u.y - m.y) - u.r; if (d > ar) continue;
      if (m.fk) { if (u.kind === 'hero') d += m.ph; else if (u.kind === 'turret' || u.kind === 'crystal') d += m.ps; }       // (a foe of Wave Defense has its own likings)
      else if (u.kind === 'hero') d += 260; else if (u.kind === 'turret' || u.kind === 'crystal') d += (m.mtype === 'siege' || m.mtype === 'lord') ? -200 : 120;
      if (d < bd) { bd = d; best = u; }
    }
    if (!best && m.tgt) m.wp = nextWp(m.path, m.x, m.y);
    m.tgt = best;
  }
  const t = m.tgt;
  if (t) {
    const d = hyp(t.x - m.x, t.y - m.y) - t.r;
    if (d <= m.range) { m.face = fatan2(t.y - m.y, t.x - m.x); attackStep(m, t); }
    else if (m.windT <= 0 && m.rootT <= 0) chaseMove(m, t, dt);
  } else if (m.rootT <= 0) {
    const P = m.path.p; let w = P[m.wp];
    if (hyp(w.x - m.x, w.y - m.y) < 150 && m.wp < P.length - 1) w = P[++m.wp];
    goTo(m, -2 - m.wp, w.x + m.ox, w.y + m.oy, dt);       // back to the lane round the walls after a chase took it off it
  }
}
function nextWp(path, x, y) {
  const pr = progOf(path, x, y);
  for (let i = 1; i < path.p.length; i++) if (path.cum[i] > pr + 60) return i;
  return path.p.length - 1;
}
const LORD_QUAKE = [5, 10, 1.4, 380, 1.1, 1.0];       // the Shardlord's Shatter (KIT_V 40): seconds into a fight before the first · between them · of warning · how far about it · of its Attack as magic damage · seconds in the air
function tickMonster(m, dt) {
  if (m.stunT > 0 || m.disp) return;
  const d = MONSTER[m.mtype], t = m.aggro;
  const far = hyp(m.x - m.hx, m.y - m.hy);
  if (t && (t.dead || far > d.leash || hyp(t.x - m.hx, t.y - m.hy) > d.leash + 380)) { m.aggro = null; }
  if (m.aggro) {
    m.calmT += dt; if (m.calmT > 6) { m.aggro = null; return; }
    const tt = m.aggro, dd = hyp(tt.x - m.x, tt.y - m.y) - tt.r;
    if (dd <= m.range) { m.face = fatan2(tt.y - m.y, tt.x - m.x); attackStep(m, tt); }
    else if (m.windT <= 0 && m.rootT <= 0) chaseMove(m, tt, dt);
    if (m.mtype === 'lord') { m.slamT -= dt; if (m.slamT <= 0) { m.slamT = 6; delayAoE(m, tt.x, tt.y, { delay: 1.0, r: 260, c: '#c070ff', hit(e) { dmg(m, e, m.ad * 1.6, 'magic', {}); slow(e, 0.3, 1.5); } }); } }
    if (m.mtype === 'lord' && G.kit >= 40) {       // the Shardlord's Shatter: the ground about it marked, and whoever is still on it when it breaks is hurt and thrown into the air
      m.quakeT = (m.quakeT == null ? LORD_QUAKE[0] : m.quakeT) - dt;
      if (m.quakeT <= 0) { m.quakeT = LORD_QUAKE[1]; fx('lordQuake', m.x, m.y, { id: m.id, t: LORD_QUAKE[2] }); delayAoE(m, m.x, m.y, { delay: LORD_QUAKE[2], r: LORD_QUAKE[3], c: '#ffb040', follow: m, hit(e) { dmg(m, e, m.ad * LORD_QUAKE[4], 'magic', {}); if (!e.dead) knockUp(e, LORD_QUAKE[5], 180); } }); }
    }
  } else {
    if (far > 20) { m.ms = m.msBase * 1.5; goTo(m, -1, m.hx, m.hy, dt); }
    if (m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.12 * dt);
  }
}

/* ---------------- heroes ---------------- */
/* A passive with two tempers that its player chooses between (Miel's hive, as of KIT_V 22): the press that changes it. It can be
   made whatever else the hero is doing; the temper then keeps for MOOD_GAP seconds before it can be changed again. */
const MOOD_GAP = 1;
function canMood(h) { const ps = h.def.passive; return !!(ps && ps.toggle) && G.kit >= 22 && !h.dead && !(h.reviveT > 0) && !G.over && !(G.t < (h.moodT || 0)); }
function toggleMood(h) { if (!canMood(h)) return false; h.sting = !h.sting; h.moodT = G.t + MOOD_GAP; fx('mood', h.x, h.y, { id: h.id, m: h.sting ? 1 : 0 }); return true; }
function startRecall(h) { if (G.brawl || h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.dash || h.leap || h.gw) return false; if (h.med) anEnd(h); h.recallT = 6; h.atkTarget = null; h.windT = 0; fx('recall', h.x, h.y, { id: h.id }); return true; }
/* the second cast skill i is waiting for, if any: within its window, after whatever had to land first, and not while a refreshed
   skill is to be thrown again before its follow-up (more) */
function recastOf(h, i) { const r = h.re[i]; return r && r.until > G.t && !(r.ready > G.t) && !(r.more && h.cds[i] <= 0 && h.mp >= skillCost(skDef(h, i), skLv(h, i))) ? r : null; }
/* A chain of casts on one button (hold): its cooldown waits while the chain is open, and between two of its presses the button is
   neither a fresh cast nor yet the next one. stageDef: what the button casts for the follow-up it has waiting. */
function chainHold(h, i) { const r = h.re[i]; return !!(r && r.hold && r.until > G.t); }
function stageDef(s0, re) { return re ? (re.n === 3 && s0.three) || s0.two || s0 : s0; }
function castMend(h) {       // the built-in heal
  if (h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.gw || h.healCd > 0 || G.over || (h.hp >= h.maxHp - 1 && h.mp >= h.maxMp - 1)) return false;       // nothing to restore: it is not spent
  h.healCd = MEND.cd; h.mend = { n: MEND.n, acc: 0 }; addBuff(h, { k: 'mend', t: MEND.dur, aura: MEND.c });
  skfx(h, 'mend', h.x, h.y, { c: MEND.c }); sfx('holy', h.x, h.y); return true;
}
/* The item a hero can press (one at most is of any use: the first in the bag), whether it can be pressed now, and pressing it. */
function activeItem(h) { for (const k of h.items) if (ITEMS[k].act) return k; return null; }
function itemReady(h) { return !!activeItem(h) && !h.dead && !(h.reviveT > 0) && !(h.stunT > 0) && !(h.tauntT > 0) && !h.gw && !(h.actCd > 0) && !G.over; }
function useItem(h) {
  if (!itemReady(h)) return false;
  const A = ITEMS[activeItem(h)].act, dur = A.dur[Math.min(h.actN, A.dur.length - 1)];
  A.fn(h, A, dur); h.actCd = A.cd; h.actN++; h.revealT = G.t + 1.2; if (h.camo) camoOff(h); return true;
}
function castSkill(h, i, tx, ty) {
  if (h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.disp || (h.gw && !(i === skAt(h, 0) && recastOf(h, i))) || (h.castLock > 0 && !(h.snipe && i !== 2)) || G.over) return false;       // (in the middle of Four Rounds her other two skills are hers to break it off with, and her battle spell is hers to use)
  const f0 = h.form;
  if ((h.dash || h.leap) && !(h.def.fluid && i < 3)) return false;       // a fluid hero throws and flashes in the middle of his own dash
  const sp = i === 3, s0 = sp ? SPELLS[h.spell] : skDef(h, i);
  const lv = sp ? 1 : skLv(h, i), th = i === 2 && h.st ? h.st : null; if (lv < 1) return false;
  const re = sp ? null : recastOf(h, i), s = stageDef(s0, re);
  if (!re && !sp && chainHold(h, i)) return false;       // between two presses of a chain: not yet
  if (!re && (sp ? h.spellCd : h.cds[i]) > 0) return false;
  if (th && th.used && !re) return false;       // (stolen, and cast already)
  const cm = sp || re || th ? 0 : chargesOf(s0); if (cm && h.chg[i] >= cm) return false;
  const cost = sp || re ? 0 : skillCost(s0, lv); if (h.mp < cost) return false;
  if (s.noRoot && h.rootT > 0) return false;
  let dx = tx - h.x, dy = ty - h.y, d = hyp(dx, dy);
  if (!(d > 1)) { dx = fcos(h.face); dy = fsin(h.face); d = 1; tx = h.x + dx; ty = h.y + dy; }
  const ang = fatan2(dy, dx);
  if (s.cast === 'point' && s.range && d > s.range) { tx = h.x + dx / d * s.range; ty = h.y + dy / d * s.range; }
  { const pc = G.cx; G.cx = { h, n: s.name, ic: s.ic, c: s.c }; if (th) { G.cx.st = 1; if (th.amp) G.cx.amp = 1 + ST_AMP * h.ap; } const went = s.fn(h, lv, tx, ty, ang, re); G.cx = pc; if (went === false) return false; }
  if (h.tp && !sp) tpStop(h, true);
  if (h.med && !(i === skAt(h, 1) && (re || !sp))) anEnd(h);       // (anything but Anneal itself, which is how she got there, and Rise, which is how she gets up)
  h.mp -= cost; if (h.camo && !s.hush) camoOff(h);       // (whatever she casts from under her cape, but the cape itself, brings her out from under it)
  if (re) { if (h.re[i] === re) h.re[i] = null; } else if (sp) h.spellCd = s.cd; else if (cm) { if (!(h.chg[i] > 0)) h.chT[i] = skillCd(s0, lv) * (1 - h.cdr); h.chg[i]++; h.cds[i] = h.chg[i] >= cm ? h.chT[i] : s0.gap || 0.5; }       // (one of several kept ready: the first of them spent starts the wait for it; the last leaves only that wait)
  else if (th) h.pv.cdF = h.cds[i] = Math.max(ST_MIN[clamp(h.sk[2], 1, 3) - 1], skillCd(s0, lv)) * (1 - h.cdr);       // (cdF: the whole of the wait, for his button)
  else h.cds[i] = s0.cdNow != null ? s0.cdNow : skillCd(s0, lv) * (1 - h.cdr);
  if (!re && !sp && !s.quiet && G.kit >= 53) { skillSeen(h, i, s0, f0, th); if (h.def.steal && i !== 2 && h.snipe) snipeBreak(h); }
  if (s.quiet) return true;       // (a choice made, not a cast: nothing of hers moves, and nothing of it is seen or heard but what its own effect shows)
  if (s.cast !== 'self') h.face = ang;
  if (!re && !sp) h.castT[i] = G.t;
  h.recallT = 0; h.windT = 0; h.castAnim = 0.3; h.castN++; h.castI = th ? 6 : i === SK_W ? (re ? 14 : 13) : re ? i + (s.stage === 3 ? 10 : 4) : f0 && !sp && !th && h.def.skills[i].alt ? i + 7 : i; if (!s.hush) h.revealT = G.t + 1.2; h.lastCombatT = G.t;       // castI 4..6: the second cast of skill 0..2; 10..12: the third
  if (!sp) { const pv = h.def.passive; if (pv && pv.cast) pv.cast(h, i); }
  const big = !!s0.ult && !re && !s0.swap;
  fx('cast', h.x, h.y, { c: s.c, id: h.id, ult: big, i }); sfx(s.snd || (big ? 'ult' : 'skill'), h.x, h.y); if (s.snd && big) sfx('ult', h.x, h.y);
  return true;
}
function acquire(h, mode, inRangeOnly) {
  let best = null, bs = 1e9; const reach = inRangeOnly ? h.range : h.range + 420;
  for (const u of G.units) {
    if (!canTarget(h, u)) continue;
    const d = hyp(u.x - h.x, u.y - h.y) - u.r; if (d > (inRangeOnly ? reachTo(h, u) : reach)) continue;
    if (inRangeOnly && u.kind === 'monster' && !u.aggro) continue;
    if (inRangeOnly && (u.kind === 'turret' || u.kind === 'crystal') && laneSd(h.x, h.y) <= 0) continue;       // standing idle in the woods never picks a fight with a turret
    let sc = d;
    if (mode === 1) sc = (u.kind === 'minion' || u.kind === 'monster') ? u.hp * 0.2 + d * 0.2 - 2000 : d;
    else if (mode === 2) sc = (u.kind === 'turret' || u.kind === 'crystal') ? d - 2000 : d;
    else if (u.kind === 'hero' || u.kind === 'clone') sc = d - (d <= h.range + 220 ? 2000 : 0) + (u.hp / u.maxHp) * 150;
    if (sc < bs) { bs = sc; best = u; }
  }
  return best;
}
function playerControl(h) {
  const I = h.inp; h.mvx = I.mx; h.mvy = I.my;
  const moving = I.mx || I.my;
  if (h.atkTarget && (!canTarget(h, h.atkTarget) || hyp(h.atkTarget.x - h.x, h.atkTarget.y - h.y) > h.range + 900)) h.atkTarget = null;
  if (moving && h.siege && G.kit >= 38) { siegePoint(h, I.mx, I.my); I.fresh = false; I.tgtHint = null; return; }       // Vance at anchor: the stick points his guns
  if (moving) { h.atkTarget = null; h.chase = false; I.fresh = false; return; }
  if (h.camo && h.atkTarget && !h.chase) h.atkTarget = null;       // (a target Sorrel fell to shooting at by herself is let go under her cape: see below)
  const fl = h.flurry ? flurryOf(h) : null, ft = fl && canTarget(h, fl.tgt) && hyp(fl.tgt.x - h.x, fl.tgt.y - h.y) < h.range + 340 ? fl.tgt : null;       // a marked hero close by: the flurry is for him
  if (I.atk || I.fresh) {
    if (!h.atkTarget || I.fresh) { const hint = I.tgtHint && canTarget(h, I.tgtHint) ? I.tgtHint : null; h.atkTarget = hint || (I.atkMode === 0 && ft) || acquire(h, I.atkMode, false); if (h.siege && G.kit >= 43) siegeGround(h, h.atkTarget ? null : h.face); }       // (Vance at anchor with nobody to shell: the ground ahead)
    I.fresh = false; I.tgtHint = null; h.chase = true;
  } else if (ft && h.recallT <= 0) { h.atkTarget = ft; h.chase = true; }
  else if (!h.atkTarget && h.recallT <= 0 && !h.camo) { h.atkTarget = acquire(h, 0, true); h.chase = false; }       // (under her cape Sorrel shoots when she is told to, not because somebody walked into reach: a shot gives her away)
}
/* Four Rounds (Sorrel's ultimate). h.snipe = { tgt, n: rounds left, acc: time to the next, lv }. She stands and counts them out at one
   hero, who is kept in sight for it; whatever takes hold of her, or losing her mark, cuts it short (and so does she, with either of
   her other skills: snipeBreak). A round flies at its mark and follows them (step), a little past SNIPE_R at most: it goes by minions
   and creeps and stops in the first enemy hero it meets, so only somebody in the way, or a great deal of distance, saves the mark. */
function snipeShot(h, S) {
  const t = S.tgt, ang = fatan2(t.y - h.y, t.x - h.x), lv = S.lv, def = h.st ? h.st.s : h.def.skills[2], pc = G.cx; let live = true;
  S.n--; h.face = ang; h.castN++; h.castI = 6; h.revealT = Math.max(h.revealT, G.t + 1.2);
  G.cx = { h, n: def.name, ic: def.ic, c: def.c }; if (h.st) G.cx.amp = 1 + ST_AMP * h.ap;
  lineProj(h, ang, { speed: SNIPE_SPEED, range: SNIPE_R + 200, w: SNIPE_W, pierce: true, quiet: true, look: 'round', c: def.c, ci: 2,
    step(p) { if (live && !t.dead && !t.locked) p.ang = fatan2(t.y - p.y, t.x - p.x); }, hit(e, p) {
    if (!live || e.kind !== 'hero') return; live = false; p.left = 0;
    dmg(h, e, snipeDmg(h, lv, e), 'phys', { skill: true }); if (!h.dead) h.mp = Math.min(h.maxMp, h.mp + SNIPE_FOCUS);
    skfx(h, 'sorrel2h', e.x, e.y, { ang: p.ang, tid: e.id });
  } });
  G.cx = pc; skfx(h, 'sorrel2s', h.x, h.y, { ang, left: S.n }); sfx('shot', h.x, h.y);
}
function snipeEnd(h, cut) {
  const S = h.snipe; if (!S) return; h.snipe = null; h.castLock = cut ? 0 : 0.15;
  if (S.n > 0) h.cds[2] *= 1 - SNIPE_REFUND * S.n;
  fx('snipe', h.x, h.y, { id: h.id, left: S.n });
}
function snipeBreak(h) { const S = h.snipe; if (!S) return; if (S.n > 0 && !S.tgt.dead && !S.tgt.locked) snipeShot(h, S); snipeEnd(h, true); }
function snipeTick(h, dt) {
  const S = h.snipe, t = S.tgt;
  if (h.stunT > 0 || h.tauntT > 0 || h.disp || h.leap || h.dash || h.air || h.reviveT > 0 || t.dead || t.locked) { snipeEnd(h, true); return; }
  t.revealT = Math.max(t.revealT, G.t + 0.5); h.revealT = Math.max(h.revealT, G.t + 0.6); h.face = fatan2(t.y - h.y, t.x - h.x); if (h.castLock < 0.12) h.castLock = 0.12;
  S.acc -= dt; if (S.acc <= 0) { S.acc += SNIPE_GAP; snipeShot(h, S); if (S.n <= 0) snipeEnd(h, false); }
}
/* ---------------- practice tools ---------------- */
function autoSkills(h) { let g = 0; while (h.sp > 0 && g++ < 40) { if (canLevel(h, 2)) levelSkill(h, 2); else if (four(h)) { if (!levelLow(h)) break; } else { const i = h.sk[0] <= h.sk[1] ? 0 : 1; if (!levelSkill(h, i) && !levelSkill(h, 1 - i)) break; } } }
/* set a hero's level outright. auto: spend the skill points at once (ultimate first, the other two evenly); otherwise they are handed back to place by hand */
function pracLevel(h, lv, auto) {
  if (h.form && h.def.forms.beast) beastOff(h, true); if (h.form && h.def.forms.sov) sovOff(h, true);
  h.level = clamp(lv | 0, 1, 15); h.xp = 0; h.sk = baseSk(h); h.sp = h.level; h.form = 0; h.st = null; h.cds = sk5(); h.chg = sk5(); h.chT = sk5(); h.re = [null, null, null];
  if (auto) autoSkills(h);
  recalc(h); h.hp = h.maxHp; h.mp = h.maxMp;
}
const DUMMY_KEYS = ['bram', 'orin', 'lyra', 'kaela'];
function spawnDummy(x, y, key) {       // an enemy hero that never acts and cannot die; it heals up after three quiet seconds
  const p = nearestWalkable(x, y), n = G.heroes.filter(u => u.dummy).length, h = makeHero(key || DUMMY_KEYS[n % DUMMY_KEYS.length], RED, p.x, p.y, 0);
  h.dummy = true; h.name = 'Dummy'; h.pos = 'mid'; h.retri = false; h.gold = 0; h.face = fatan2(G.player.y - p.y, G.player.x - p.x);
  pracLevel(h, G.player.level, true); return h;
}
function spawnFriend(x, y, key) {       // an ally that never acts and cannot die, kept at half health: what a heal gives it shows, and three quiet seconds later it is wounded again
  const p = nearestWalkable(x, y), n = G.heroes.filter(u => u.friend).length, h = makeHero(key || DUMMY_KEYS[(n + 1) % DUMMY_KEYS.length], BLUE, p.x, p.y, 0);
  h.dummy = true; h.friend = true; h.name = 'Friend'; h.pos = 'mid'; h.retri = false; h.gold = 0; h.face = fatan2(G.player.y - p.y, G.player.x - p.x);
  pracLevel(h, G.player.level, true); h.hp = h.hpWas = h.maxHp * 0.5; h.quietT = 0; return h;
}
function spawnSpar(x, y, key) {       // a real bot to fight: same level as the player, comes back three seconds after it falls
  const p = nearestWalkable(x, y), pool = HERO_KEYS.filter(k => k !== G.player.key), h = makeHero(key || pool[(rnd() * pool.length) | 0], RED, p.x, p.y, 0);
  h.spar = true; h.pos = 'mid'; h.spell = h.def.spell; h.retri = h.spell === 'retribution'; aiInit(h, 'mid', G.diff);
  h.level = G.player.level; h.sp = h.level; h.sk = baseSk(h); for (let k = 0; k < 4 && h.sp > 0; k++) aiLevel(h); recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; return h;
}
function pracClear() {       // every enemy hero leaves the map, and every friend
  for (const h of G.heroes) if (h.team === RED || h.friend) { h.dead = true; h.gone = true; }
  G.heroes = G.heroes.filter(h => !h.gone); G.units = G.units.filter(u => !u.gone);
  for (const a of G.areas) if (a.src && a.src.gone) a.t = 0; G.projs = G.projs.filter(p => !(p.src && p.src.gone) && !(p.tgt && p.tgt.gone));
}
function pracWaves(on) { G.practice.waves = !!on; G.waveT = on ? 2 : 1e9; if (!on) for (const u of G.units) if (u.kind === 'minion') u.dead = true; }
function pracCamps() { for (const c of G.camps) if (!c.units.length) c.respT = 0; }
function pracRefresh(h) { h.cds = sk5(); h.chg = sk5(); h.chT = sk5(); h.spellCd = 0; h.healCd = 0; h.actCd = 0; h.actN = 0; h.hp = h.maxHp; h.mp = h.maxMp; h.stunT = h.rootT = 0; h.tauntT = 0; h.tauntBy = null; }
/* Where practice is held: a little short of the middle of the middle lane on blue's side, and which way the lane runs there. On the
   classic layout that is the spot it always was, said outright. */
function pracSpot() {
  if (!MAPS.key) return { x: W / 2 - 210, y: W / 2 + 210, dx: Math.SQRT1_2, dy: -Math.SQRT1_2 };
  const p = LANE_PATH[BLUE].mid, s = Math.max(0, p.len / 2 - 297), a = pointAlong(p, s), b = pointAlong(p, Math.min(p.len, s + 40)), l = hyp(b.x - a.x, b.y - a.y) || 1, q = nearestWalkable(a.x, a.y);
  return { x: q.x, y: q.y, dx: (b.x - a.x) / l, dy: (b.y - a.y) / l };
}
function pracGo(h, x, y) { const p = nearestWalkable(x, y); h.x = p.x; h.y = p.y; h.dash = h.leap = h.disp = h.air = null; h.z = 0; h.recallT = 0; h.atkTarget = null; h.vx = h.vy = 0; }
function tickHero(h, dt) {
  if (G.practice) {
    if (h.isPlayer && G.practice.free && !h.dead) { h.cds[0] = h.cds[1] = h.cds[2] = h.cds[SK_W] = 0; h.chg[0] = h.chg[1] = h.chg[2] = h.chg[SK_W] = 0; h.spellCd = 0; h.healCd = 0; h.actCd = 0; h.actN = 0; h.mp = h.maxMp; }
    if (h.friend) {       // (whatever has mended or hurt it shows as a jump in its health: three seconds after the last of those it goes back to half)
      const half = h.maxHp * 0.5; if (Math.abs(h.hp - h.hpWas) > h.maxHp * 0.004 || G.t - h.lastDmgT < 0.1) h.quietT = G.t + 3;
      if (G.t >= h.quietT && h.hp !== half) { const d = h.maxHp * dt * 0.8; h.hp = h.hp > half ? Math.max(half, h.hp - d) : Math.min(half, h.hp + d); }
      h.hpWas = h.hp;
    } else if (h.dummy && G.t - h.lastDmgT > 3 && h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * dt * 1.5);
  }
  const ck = G.kit >= 33 && h.buffs.length && !h.dead ? cdRate(h) : 1;       // (in Sari's dome, on her side of it)
  for (const i of slotsOf(h)) if (h.cds[i] > 0 && !chainHold(h, i) && !(i === 0 && h.camo && h.def.lethal)) h.cds[i] -= dt * ck;       // cooldowns never stop (a fallen hero comes back with its skills as rested as the wait allowed), except that a chain's only starts once the chain is over
  for (const i of slotsOf(h)) if (h.chg[i] > 0) { h.chT[i] -= dt * ck; if (h.chT[i] <= 0) { h.chg[i]--; if (h.chg[i] > 0) h.chT[i] += skillCd(skDef(h, i), h.sk[i]) * (1 - h.cdr); else h.chT[i] = 0; } }       // a cast that was spent comes back; the next one's wait starts then
  if (h.spellCd > 0) h.spellCd -= dt; if (h.healCd > 0) h.healCd -= dt; if (h.actCd > 0) h.actCd -= dt;
  if (h.dead) {
    h.respawnT -= dt;
    if (h.ai && !h.fk) aiDead(h);
    if (h.respawnT <= 0) { const sp = G.practice && h.isPlayer ? pracSpot() : MAP.spawn[h.team]; h.dead = false; h.bornT = G.t; h.x = sp.x + (rnd() - .5) * 120; h.y = sp.y + (rnd() - .5) * 120; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; h.vis = [true, true]; h.lastDmgT = -99; if (h.ai) { h.ai.path = null; h.ai.mode = 'lane'; } fx('ring', h.x, h.y, { c: '#fff', r: 120 }); }
    return;
  }
  recalc(h);
  if (h.boon & BOON_SHELL && !(h.reviveT > 0)) shellTick(h);
  { const pv = h.def.passive; if (pv && pv.tick) pv.tick(h, dt); }
  if (h.has.wellspring && !h.def.energy) { if (h.wsT == null) h.wsT = G.t + WELL_T; else if (G.t >= h.wsT) { h.wsT = G.t + WELL_T; const mp = Math.min(h.maxMp - h.mp, h.maxMp * WELL_MP); if (mp > 0.5) { h.mp += mp; fx('mana', h.x, h.y, { v: mp, tgt: h.id }); } } }       // Wellspring Charm
  if (h.tp && (h.stunT > 0 || h.tauntT > 0 || h.disp || h.air || h.reviveT > 0)) tpStop(h, true);
  if (h.med && (h.stunT > 0 || h.tauntT > 0 || h.disp || h.air || h.reviveT > 0)) anEnd(h);
  if (h.def.lethal) { if (h.camo && !hasBuff(h, 'camo')) camoOff(h); h.pv.n = lethalReady(h) ? 1 : 0; if (h.snipe) snipeTick(h, dt); }       // Sorrel: the cloak's time is up; a Long Shot is ready (shown as a passive that is full); her four rounds
  if (h.reviveT > 0) {
    h.reviveT -= dt; h.mvx = h.mvy = 0; h.atkTarget = null;
    if (h.reviveT <= 0) { h.locked = false; h.hp = Math.max(h.hp, h.maxHp * 0.18); shield(h, h.maxHp * 0.1, 3); h.lastDmgT = G.t; fx('ring', h.x, h.y, { c: '#ffe08a', r: 200 }); if (h.ai) { h.ai.path = null; h.ai.mode = 'retreat'; } }
    return;
  }
  if (h.castAnim > 0) h.castAnim -= dt; if (h.castLock > 0) h.castLock -= dt;
  if (h.mend) { const m = h.mend; m.acc -= dt; if (m.acc <= 0) { m.acc += MEND.dur / MEND.n; heal(h, h, h.maxHp * MEND.pct / MEND.n); const mp = Math.min(h.maxMp - h.mp, h.maxMp * MEND.mp / MEND.n); if (mp > 0.5) { h.mp += mp; fx('mana', h.x, h.y, { v: mp, tgt: h.id }); } if (--m.n <= 0) h.mend = null; } }
  if (h.rally) { const r = h.rally; r.acc -= dt; if (r.acc <= 0) { r.acc += RALLY_T / RALLY_N; heal(h, h, h.maxHp * RALLY_PCT / RALLY_N); if (--r.n <= 0) h.rally = null; } }       // Leaden Hauberk
  if (h.has.bulwark && !h.away) {       // Hollowheart Bulwark: enemy heroes near him are withered, and he is the harder to hurt for each of them
    let n = 0; for (const e of G.heroes) { if (e.team === h.team || e.dead || e.locked || e.away === true) continue; if (hyp(e.x - h.x, e.y - h.y) <= WITHER_R + e.r * 0.6) { n++; wither(e, WITHER_STAY); } }
    if (n > 0) { const d = RANKS_DEF * Math.min(n, RANKS_MAX); addBuff(h, { k: 'ranks', t: 0.25, armor: d, mr: d, n }); }
  }
  // regen & fountain
  const sp = MAP.spawn[h.team], dsp = hyp(h.x - sp.x, h.y - sp.y);
  const ooc = G.t - h.lastCombatT > 5 ? 2.2 : 1;
  { let rg = h.hpRegen * ooc + (h.has.titan && ooc > 1 ? h.maxHp * 0.015 : 0); if (hasBuff(h, 'wither')) rg *= WITHER_K; h.hp = Math.min(h.maxHp, h.hp + rg * dt); }       // (withered: what he mends by himself too)
  h.mp = Math.min(h.maxMp, h.mp + h.mpRegen * ooc * dt);
  if (dsp < 430 && !(G.brawl && h.out)) { h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.16 * dt); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.16 * dt); }
  const es = MAP.spawn[1 - h.team];
  if (hyp(h.x - es.x, h.y - es.y) < 520) { h.fountT = (h.fountT || 0) + dt; if (h.fountT > 0.25) { h.fountT = 0; dmg(G.crystals[1 - h.team], h, h.maxHp * 0.06, 'true', {}); if (h.dead) return; } }
  // forced movement
  if (h.gw) { gwTick(h, dt); return; }       // Odile in the glass (nothing of a bot runs while she is in it: where she steps out is a choice only a player makes)
  if (h.leap) {
    const l = h.leap; l.t += dt; const k = Math.min(1, l.t / l.dur);
    h.x = lerp(l.x0, l.x1, k); h.y = lerp(l.y0, l.y1, k); h.z = fsin(k * Math.PI) * (l.h || 130); h.moving = true; if (h.siege) siegeMoved(h);       // (a leap is always the leaper's own: Vance's anchor goes with him, KIT_V 44)
    if (k >= 1) { h.leap = null; h.z = 0; G.cx = l.cx || null; l.onLand(); G.cx = null; }
    return;
  }
  if (h.disp) return;
  if (h.stunT > 0) { h.dash = null; return; }
  if (h.dash) { stepDash(h, dt); return; }
  if (h.tauntT > 0) { h.mvx = h.mvy = 0; h.atkTarget = h.tauntBy; h.chase = true; }       // called out: at whoever did it, and nothing else (a player's stick and a bot's plans wait)
  else if (h.isPlayer) playerControl(h); else if (h.ai) { if (h.fk && h.pw) wdPower(h, dt); aiTick(h, dt); } else { h.mvx = h.mvy = 0; h.atkTarget = null; }       // a dummy just stands there
  if (h.dead) return;
  if (h.siege) siegeHold(h);       // Vance at anchor: he stays where he is, until he moves of his own accord
  if (h.castLock > 0) return;
  if (h.tp && tpTick(h, dt)) return;       // on his way by Teleport: he stands where he is
  if (h.med && anTick(h, dt)) return;       // Odile on her knees
  // recall
  const wantMove = (h.mvx || h.mvy) && h.rootT <= 0;
  if (h.recallT > 0) {
    if (h.mvx || h.mvy || h.atkTarget && h.chase) h.recallT = 0;
    else { h.recallT -= dt; if (h.recallT <= 0) { h.x = sp.x; h.y = sp.y; h.recallT = 0; if (h.ai) h.ai.path = null; fx('ring', h.x, h.y, { c: '#9fd8ff', r: 140 }); sfx('skill', h.x, h.y); } return; }
  }
  if (h.mvx || h.mvy) {
    h.windT = 0;
    if (wantMove) {
      h.face = fatan2(h.mvy, h.mvx); h.moving = true;
      const ok = moveUnit(h, h.mvx, h.mvy, h.ms * dt);
      if (h.ai && (!ok || h.vx * h.mvx + h.vy * h.mvy < h.ms * 0.3) && h.ai.repT > 0.12) h.ai.repT = 0.12;       // a bot held up by a wall plans its way again at once
    }
  } else if (h.atkTarget && (canTarget(h, h.atkTarget) || (h.tauntT > 0 && h.atkTarget === h.tauntBy))) {
    const t = h.atkTarget, d = hyp(t.x - h.x, t.y - h.y) - t.r, rg = reachTo(h, t);
    if (d <= rg) { h.face = fatan2(t.y - h.y, t.x - h.x); attackStep(h, t); }
    else if (h.windT > 0 && d <= rg + 90) { /* finishing the swing */ }
    else if (h.chase && h.rootT <= 0) { h.windT = 0; chaseMove(h, t, dt); }
  } else if (h.siege && h.siege.gx != null && G.kit >= 43) {       // Vance at anchor with nobody to shell: the ground his guns are laid on (siegeGround)
    const S = h.siege, g = S.pt || (S.pt = { x: 0, y: 0, r: 0, ground: true }); g.x = S.gx; g.y = S.gy; h.face = fatan2(g.y - h.y, g.x - h.x); attackStep(h, g);
  }
}
function stepDash(h, dt) {
  const d = h.dash; let st = Math.min(d.left, d.speed * dt); const c = fcos(d.ang), s = fsin(d.ang);
  h.moving = true; h.face = d.ang; G.cx = d.cx || null;
  while (st > 0 && h.dash) {
    const q = Math.min(st, 22);
    if (!wallSlide(h.x, h.y, c * q, s * q, 0) || (_wx - h.x) * c + (_wy - h.y) * s < q * 0.35) { d.left = 0; break; }      // a dash glances along a wall and stops when it runs into one
    h.x = _wx; h.y = _wy; st -= q; d.left -= q;
    if (d.o.hit) for (const e of enemiesIn(h.team, h.x, h.y, d.o.w || 60)) {
      if (d.hit[e.id]) continue; d.hit[e.id] = 1; d.o.hit(e);
      if ((d.o.stopOnHero && e.kind === 'hero') || (d.o.stopOn && d.o.stopOn(e))) { d.left = 0; st = 0; break; }
    }
  }
  if (h.dash === d && d.left <= 0.5) { h.dash = null; if (d.o.end) d.o.end(); }
  G.cx = null;
}

/* ---------------- spawning ---------------- */
function spawnWave() {
  G.waveN++;
  const min = G.t / 60, sc = 1 + Math.min(min, 30) * 0.065 + Math.max(0, min - 12) * 0.05;
  for (const team of [BLUE, RED]) for (const lane of G.lanes) {
    const path = LANE_PATH[team][lane];
    const types = ['melee', 'melee', 'melee', 'ranged'];
    if (G.waveN % 3 === 0) types.push('siege');
    const open = laneOpen(1 - team, lane);
    if (open) types.push('siege');
    types.forEach((ty, i) => spawnMinion(team, lane, ty, path, 240 - i * 55, sc * (open ? 1.35 : 1), (i % 2 ? 1 : -1) * 28));
  }
}
function spawnMinion(team, lane, ty, path, along, sc, side) {
  const d = MINION[ty], p = pointAlong(path, along);
  const q = pointAlong(path, along + 30), nx = -(q.y - p.y) / 30, ny = (q.x - p.x) / 30;
  const m = newUnit('minion', team, p.x + nx * side, p.y + ny * side, { mtype: ty, lane, path, wp: 1, r: d.r, maxHp: d.hp * sc, ad: d.ad * sc, armor: d.armor, mr: d.armor, range: d.range, asp: d.asp, msBase: d.ms, ms: d.ms, thinkT: rnd() * 0.3, tgt: null, ox: nx * side, oy: ny * side, epic: ty === 'lord' });
  m.hp = m.maxHp; m.wp = nextWp(path, m.x, m.y); return m;
}
function spawnMonster(type, x, y, camp) {
  const d = MONSTER[type], sc = 1 + Math.min(G.t / 60, 25) * 0.05;
  const m = newUnit('monster', NEUTRAL, x, y, { mtype: type, name: d.name, r: d.r, maxHp: d.hp * sc, ad: d.ad * sc, armor: d.armor, mr: d.armor, range: d.range, asp: d.asp, msBase: 250, ms: 250, hx: x, hy: y, aggro: null, calmT: 0, camp: camp || null, epic: !!d.epic, slamT: 4, face: Math.PI / 2 });
  m.hp = m.maxHp; return m;
}
function tickSpawns(dt) {
  G.waveT -= dt; if (G.waveT <= 0) { G.waveT += 30; spawnWave(); }
  for (const c of G.camps) {
    if (c.pit) { gildTick(c, dt); continue; }
    if (c.units.length) continue;
    c.respT -= dt;
    if (c.respT <= 0) {
      if (c.type === 'small') c.units = [spawnMonster('sprite', c.x - 45, c.y - 10, c), spawnMonster('sprite', c.x + 45, c.y + 20, c)];
      else c.units = [spawnMonster(c.type, c.x, c.y, c)];
    }
  }
  const E = G.epic;
  if (!E.turtle && !E.turtleDone) {
    if (G.kit >= 48) {       // one kind after another, for as long as the match lasts (TURTLES)
      E.turtleT -= dt;
      if (E.turtleT <= 0) { const kind = Math.min(E.turtleN, TURTLES.length - 1), m = E.turtle = spawnMonster('turtle', MAP.turtle.x, MAP.turtle.y); m.tk = kind; m.name = TURTLES[kind].name; m.r = kind === 3 ? TURTLE_R[1] : TURTLE_R[0]; m.range += m.r - MONSTER.turtle.r; boonEnd(); ev({ t: 'spawn', which: 'turtle', kind }); }
    }
    else if (G.t > 470) E.turtleDone = true;
    else { E.turtleT -= dt; if (E.turtleT <= 0) { E.turtle = spawnMonster('turtle', MAP.turtle.x, MAP.turtle.y); ev({ t: 'spawn', which: 'turtle' }); } }
  }
  if (!E.lord) { E.lordT -= dt; if (E.lordT <= 0) { E.lord = spawnMonster('lord', MAP.lord.x, MAP.lord.y); ev({ t: 'spawn', which: 'lord' }); sfx('horn', MAP.lord.x, MAP.lord.y); } }
  for (let i = G.pending.length - 1; i >= 0; i--) {
    const p = G.pending[i]; if (G.t < p.t) continue; G.pending.splice(i, 1);
    // march down the lane where the enemy has the fewest turrets left
    let lane = 'mid', best = 9;
    for (const n of ['mid', 'top', 'bot']) { const c = G.turrets.filter(t => t.team === 1 - p.team && t.lane === n && !t.dead).length; if (c < best && c > 0) { best = c; lane = n; } }
    if (best === 9) lane = 'mid';
    const sc = 1 + Math.min(G.t / 60, 30) * 0.04;
    spawnMinion(p.team, lane, 'lord', LANE_PATH[p.team][lane], 260, sc, 0);
    ev({ t: 'lordSummon', team: p.team, lane });
  }
}
function tickVision() {
  let eyes = null; if (G.kit >= 52) for (const a of G.areas) if (a.see && a.t > 0) (eyes || (eyes = [])).push(a);
  for (const u of G.units) if (!u.dead && (u.kind === 'hero' || u.kind === 'minion' || u.kind === 'clone')) u.bush = bushAt(u.x, u.y);
  for (const T of [BLUE, RED]) {
    const viewers = G.units.filter(u => u.team === T && !u.dead && u.kind !== 'monster'), night = G.night[T] > G.t;       // (night: Senka has put this side's lamps out)
    for (const e of G.units) {
      if (e.team !== 1 - T || e.dead) continue;
      if (e.kind !== 'hero' && e.kind !== 'minion' && e.kind !== 'clone' && e.kind !== 'ward') { e.vis[T] = true; continue; }
      if (e.fk) { e.vis[T] = true; continue; }       // (Wave Defense: what has come through a rift is seen wherever it is)
      let seen = false;
      for (const v of viewers) {
        const sr = v.kind === 'hero' ? 980 : v.kind === 'ward' ? WARD_SEE : v.kind === 'minion' ? 720 : 900;
        const dx = v.x - e.x, dy = v.y - e.y, d2 = dx * dx + dy * dy;
        if (d2 > sr * sr) continue;
        if (e.camo ? d2 < CAMO_SEE * CAMO_SEE || e.revealT > G.t : e.bush < 0 || v.bush === e.bush || d2 < 190 * 190 || e.revealT > G.t) { seen = true; break; }
      }
      if (!seen && eyes) for (const a of eyes) if (a.team === T && a.on <= G.t && hyp(a.x - e.x, a.y - e.y) <= a.see + e.r * 0.6 && (!e.camo || e.revealT > G.t)) { seen = true; break; }       // (under a patrol of Sable's: in the grass and behind walls too)
      if (e.seen && e.seen.team === T && e.seen.until > G.t) seen = true;       // (her quarry)
      e.vis[T] = seen && e.away !== true;
      if (night) { (e.visW || (e.visW = [false, false]))[T] = e.vis[T]; if (e.vis[T]) e.vis[T] = nightSeen(T, e); }       // by night: only what one of its heroes is near enough to make out (visW: what it would see by day, which its minions still go by)
    }
  }
}
function tickFronts() {
  for (const T of [BLUE, RED]) for (const lane of G.lanes) {
    let best = null, bp = -1, n = 0; const path = LANE_PATH[T][lane];
    for (const u of G.units) {
      if (u.kind !== 'minion' || u.team !== T || u.lane !== lane || u.dead) continue;
      const p = progOf(path, u.x, u.y); n++; if (p > bp) { bp = p; best = u; }
    }
    G.laneFront[T][lane] = best ? { prog: bp, x: best.x, y: best.y, n } : null;
  }
}
/* Units that overlap push one another apart. Every pair is looked at, in the order of the list, so the positions, radii and kinds are
   laid out in plain arrays first: the pairs that have nothing to do with one another (nearly all of them) cost next to nothing. The
   arithmetic and its order are what they always were. C: 0 dead, 1 a turret or a crystal, 2 a hero, 3 a hero in a leap or a dash
   (nothing moves it), 4 anything else. */
let _sepN = 0, _sepX = null, _sepY = null, _sepR = null, _sepC = null;
function separate() {
  const U = G.units, n = U.length;
  if (n > _sepN) { _sepN = n + 64; _sepX = new Float64Array(_sepN); _sepY = new Float64Array(_sepN); _sepR = new Float64Array(_sepN); _sepC = new Uint8Array(_sepN); }
  const X = _sepX, Y = _sepY, R = _sepR, C = _sepC;
  for (let i = 0; i < n; i++) { const u = U[i]; X[i] = u.x; Y[i] = u.y; R[i] = u.r; C[i] = u.dead ? 0 : u.kind === 'turret' || u.kind === 'crystal' ? 1 : u.kind === 'hero' ? (u.leap || u.dash || u.away === true ? 3 : 2) : u.kind === 'ward' ? 3 : 4; }
  for (let i = 0; i < n; i++) {
    const ca = C[i]; if (ca === 0 || ca === 3) continue;
    const sa = ca === 1, ra = R[i];
    for (let j = i + 1; j < n; j++) {
      const cb = C[j]; if (cb === 0) continue;
      const sb = cb === 1;
      if (sa ? sb : !sb && (ca === 2 || cb === 2 || cb === 3)) continue;      // two structures; or a hero and a unit: heroes slip through units
      const dx = X[j] - X[i], dy = Y[j] - Y[i], rr = (ra + R[j]) * (sa || sb ? 0.9 : 0.8), d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 0.01, push = (rr - d), ux = dx / d, uy = dy / d;
      if (sa) { if (cb !== 3) { const b = U[j]; nudge(b, ux * push, uy * push); X[j] = b.x; Y[j] = b.y; } }
      else if (sb) { const a = U[i]; nudge(a, -ux * push, -uy * push); X[i] = a.x; Y[i] = a.y; }
      else { const a = U[i], b = U[j]; nudge(a, -ux * push * 0.5, -uy * push * 0.5); nudge(b, ux * push * 0.5, uy * push * 0.5); X[i] = a.x; Y[i] = a.y; X[j] = b.x; Y[j] = b.y; }
    }
  }
}
function nudge(u, dx, dy) { if (u.disp) return; if (wallSlide(u.x, u.y, dx, dy, 0)) { u.x = _wx; u.y = _wy; } }

/* ---------------- main step ---------------- */
/* ---------------- Brawl ----------------
   One lane, five a side (newGame, opts.mode 'brawl'; the ground: mapBrawl). What is its own:
   - level and gold to begin with, and gold and experience that come in by themselves faster than elsewhere (gold1, xp1: a second);
   - h.out: has this hero left the circle it came to life in? Until it has, and while it is dead, the shop is open to it (canBuy,
     sellItem); once it has, the shop is shut and the circle is too (brawlWall: the base is shut behind whoever leaves it, and
     nobody of the other side gets near it at all). There is no going home (startRecall) and no fountain to stand in;
   - G.runes: a mending rune is up from upT. A hero that steps on it arms it for their side (armT); when that moment comes
     everybody of that side within reach of it is mended, and the rune is down for a while;
   - G.glyphs: a hero that had been alive for glyphLife seconds leaves a heartshard where it falls. From a moment after, the first
     hero to touch it, of either side, is mended a little; left alone it is gone after glyphT seconds;
   - a brawl does not drag on either: from rushT the turrets and crystals weaken as a duel's do (duelRush). */
const BRAWL = { level: 4, gold: 800, gold1: 8, xp1: 6, rushT: 420, rushK: 1 / 120, out: 500, wall: 480, keep: 545, rune0: 30, runeT: 45, runeWait: 1.2, runeR: 85, runeHeal: 0.25, runeMp: 0.15, runeReach: 520, glyphLife: 100, glyphT: 25, glyphWait: 1, glyphR: 75, glyphHeal: 0.12 };
function brawlMend(h, hp, mp) { heal(null, h, h.maxHp * hp); if (!h.def.energy) { const m = Math.min(h.maxMp - h.mp, h.maxMp * mp); if (m > 0.5) { h.mp += m; fx('mana', h.x, h.y, { v: m, tgt: h.id }); } } }
function brawlTick(dt) {
  if (G.t > 10) { G.xpAcc = (G.xpAcc || 0) + BRAWL.xp1 * dt; if (G.xpAcc >= 1) { const n = Math.floor(G.xpAcc); G.xpAcc -= n; for (const h of G.heroes) giveXp(h, n); } }
  for (const r of G.runes) {
    if (G.t < r.upT) continue;
    if (!r.armT) { for (const h of G.heroes) if (!h.dead && h.away !== true && !h.gw && hyp(h.x - r.x, h.y - r.y) <= BRAWL.runeR + h.r) { r.armT = G.t + BRAWL.runeWait; r.team = h.team; fx('ring', r.x, r.y, { c: '#7dffb0', r: 160 }); break; } continue; }
    if (G.t < r.armT) continue;
    for (const h of G.heroes) if (h.team === r.team && !h.dead && hyp(h.x - r.x, h.y - r.y) <= BRAWL.runeReach) { brawlMend(h, BRAWL.runeHeal, BRAWL.runeMp); fx('ring', h.x, h.y, { c: '#7dffb0', r: 110 }); }
    fx('ring', r.x, r.y, { c: '#7dffb0', r: BRAWL.runeReach }); sfx('level', r.x, r.y); r.upT = G.t + BRAWL.runeT; r.armT = 0; r.team = -1;
  }
  for (let i = G.glyphs.length - 1; i >= 0; i--) {
    const g = G.glyphs[i]; let got = null;
    if (G.t < g.until) { if (G.t >= g.from) for (const h of G.heroes) if (!h.dead && h.away !== true && !h.gw && hyp(h.x - g.x, h.y - g.y) <= BRAWL.glyphR + h.r) { got = h; break; } if (!got) continue; brawlMend(got, BRAWL.glyphHeal, BRAWL.glyphHeal); fx('ring', g.x, g.y, { c: '#ff9fc0', r: 120 }); }
    G.glyphs.splice(i, 1);
  }
}
function brawlWall() {       // the bases are shut: at the end of every step whoever may not be inside a circle is outside it, wherever the step took them
  for (const h of G.heroes) {
    if (h.dead) continue;
    for (let T = 0; T < 2; T++) {
      const sp = MAP.spawn[T], own = T === h.team; let dx = h.x - sp.x, dy = h.y - sp.y, d = hyp(dx, dy);
      if (own && !h.out) { if (d > BRAWL.out) h.out = true; continue; }
      const R = own ? BRAWL.wall : BRAWL.keep; if (d >= R) continue;
      const cr = MAP.crystal[T], cx = cr.x - sp.x, cy = cr.y - sp.y, cl = hyp(cx, cy);
      if (d < 1) { dx = cx; dy = cy; d = cl; }
      let x = sp.x + dx / d * R, y = sp.y + dy / d * R; if (!walkable(x, y)) { x = sp.x + cx / cl * R; y = sp.y + cy / cl * R; }       // (straight out; where that is rock, out toward the crystal)
      h.x = x; h.y = y;
    }
  }
}
/* ---------------- Wave Defense ----------------
   Three heroes of one side, a lane each, hold their base against what comes through three rifts (newGame, opts.mode 'defense').
   The ground is the ordinary one. The other side has no turrets and no minions of the usual kind, and its crystal is sealed.
   What is its own:
   - G.wd: { n: the wave (1..of), of, phase: 'rest' | 'fight', t: seconds to the next wave while resting, T0: when this one began,
     q: what each lane's rift has yet to let out, gapT, alive: foes on the map, left: alive and those still to come, size, name,
     boss, thrust: the lane that has more than its share this wave (-1: none), rifts: [{ lane, x, y, prog: how far down the lane the
     foes come out }], k: the difficulty's
     [health, attack], slain, cleared: the last wave all slain, nests: [for each lane, the tall grass beside it that crawlers wait in],
     lurk: [{ t, li, n }] the ambushes this wave still has to spring, fallen: the ids of the fallen heroes, next: which of them wakes next };
   - a foe is a minion of the red side with a kind of its own (u.fk, a key of WD_FOES; u.mtype: the ordinary minion it is counted
     as by whatever asks). Each wave's foes are stronger than the last one's (hpK, adK), and worth more (payK);
   - what a foe is worth goes to the hero that slew it, with a share to the heroes near; what a wall slew is shared by the heroes
     near; an elite's is everybody's. A wave all slain pays everybody, brings back the fallen and mends the walls a little;
   - a wave that is not dealt with in `late` seconds does not hold the next one up;
   - the fallen heroes: real heroes, of the red side, with their own skills and one more besides (WD_FALLEN). WD.fallen.n of them are
     chosen when the match is made, out of those nobody is playing, and lie dead until a wave calls for one (letter H). It then
     steps out of a rift, as strong as the wave says, walks down the lane (aiRaid) and is slain like any other elite; a later wave may
     call it again. A fallen hero is a hero to everything that asks (u.kind) and a foe as well (u.fk 'fallen');
   - the woods are not empty: the ordinary camps are there, on both sides, back sooner than elsewhere, and what is slain in them pays
     whoever slew it and everybody else a share (WD.camp). In the two pits a Gildback comes up now and then, which pays everybody (WD.hoard);
   - from wave `lurk0` on crawlers come out of the tall grass beside a lane as well, nearer to the walls than the rifts are;
   - whoever falls is back sooner than elsewhere (respawn), and gold comes in by itself a little faster (gold1); between waves
     everybody mends where they stand (breath): nobody has to go home;
   - the match is won when the last wave is slain, and lost when the crystal falls. */
const WD = {
  places: ['top', 'mid', 'carry'],       // the three places, a hero to a lane (carry: the bottom one)
  first: 16, rest: 14, restBoss: 18, late: 75,       // seconds: before the first wave · between waves · before a great one · after which a wave no longer holds the next one up
  rank: 3, gap: 1.3,       // foes to a rank (crawlers: five) · seconds between ranks
  hpK: 0.12, adK: 0.09, payK: 0.07,       // what a wave adds to the one before: health, attack, what a foe is worth
  diff: [[0.93, 0.92], [1.0, 0.99], [1.14, 1.1]],       // easy, normal, hard: the foes' health and attack
  thrust0: 4, thrustK: 0.4,       // from this wave on one lane has this much more than its share (never when a great one comes)
  gold1: 3, share: 1050, shareK: [0.4, 0.65],       // gold a second · how near a hero has a share of a foe · the share when a hero slew it, and when a wall did
  clearG: [60, 16], clearX: [40, 10], mend: 0.1, up: 2, breath: 0.05,       // a wave all slain: gold and experience (a + b for each wave), what the walls mend, seconds until the fallen are back; and between waves a hero mends this share of health and mana a second
  respawn: [5, 1],       // seconds a fallen hero is away: a + b for each level
  unfit: ['kiri', 'sari'],       // heroes a bot holds no lane with alone (measured: lanes they held fell in nearly every match): no bot takes them for a lane nobody took
  camp: { gold: 1.5, share: 0.5, resp: 0.6 },       // the woods: what a creature pays, times what it does elsewhere · what every other hero has of it · how long a camp is empty, as a share of what it is elsewhere
  hoard: { first: 55, again: 100, gold: 120, more: 14 },       // Gildbacks: seconds before the first comes up in one pit (the other has its own half as long again after) · before the next in the same pit · gold for every hero, and that much more for each wave gone by
  lurk0: 3, lurkN: [3, 0.28], lurkGap: 8,       // ambushes: from this wave on · crawlers in one: a + b for each wave · seconds between two of them
  fallen: { n: 4, hp: [1.9, 0.12], ad: [0.62, 0.024], pow: 150, lv: [4, 0.8], item: 0.3, wall: 0.8, gold: 90, xp: 130, scale: 1.24 },       // fallen heroes: how many lie waiting · their health and their damage, times what a hero of their level and bag has: a + b for each wave · the attack their own super skill goes by (grown by adK) · level: a + b for each wave · complete items: this for each wave · their damage to walls · worth
};
/* The foes. as: the ordinary minion it is counted as; mdl: what it looks like (a minion, or one of the creatures of the woods; vs:
   how large); st: what its blows on a wall are multiplied by; ph, ps: how much further off than it is a hero / a wall seems to it
   when it chooses whom to strike (a minion's own: 260 and 120); ar: how far it looks; sack: it strikes walls and nothing else;
   epic: an elite (hard to hold, and what it is worth is everybody's); boss: one of the great ones; flat: as strong whatever
   the wave; pw: what it can do beyond striking (wdPower); burst: what it leaves where it falls (a marked blast: { delay, r, dk, slow }). */
const WD_FOES = {
  grunt:   { name: 'Rift Grunt',    as: 'melee',  mdl: 'melee',   hp: 900,   ad: 60,  range: 110, asp: 0.9,  r: 22, ms: 235, armor: 8,  gold: 18, xp: 23, st: 0.5, ph: 140 },
  archer:  { name: 'Rift Archer',   as: 'ranged', mdl: 'ranged',  hp: 600,   ad: 74,  range: 470, asp: 0.8,  r: 20, ms: 235, armor: 4,  gold: 18, xp: 23, st: 0.5, ph: 0, ps: 160 },
  ram:     { name: 'Rift Ram',      as: 'siege',  mdl: 'siege',   hp: 1800,  ad: 80,  range: 560, asp: 0.6,  r: 30, ms: 222, armor: 22, gold: 40, xp: 46, st: 1.6, ps: -200 },
  skulk:   { name: 'Mosskin',       as: 'melee',  mdl: 'sprite',  hp: 500,   ad: 44,  range: 100, asp: 1.1,  r: 20, ms: 300, armor: 4,  gold: 11, xp: 14, st: 0.5, vs: 0.8, ph: 60, ps: 160 },
  raider:  { name: 'Reedskitter',   as: 'melee',  mdl: 'skitter', hp: 1050,  ad: 54,  range: 110, asp: 1.0,  r: 26, ms: 315, armor: 10, gold: 26, xp: 31, st: 1.2, sack: true, vs: 0.85 },
  brute:   { name: 'Stonehide',     as: 'melee',  mdl: 'warden',  hp: 3300,  ad: 135, range: 130, asp: 0.75, r: 40, ms: 215, armor: 22, gold: 60, xp: 72, st: 0.7, ph: 120 },
  crawler: { name: 'Gloom Crawler', as: 'melee',  mdl: 'crawler', vs: 0.85, hp: 290,   ad: 34,  range: 90,  asp: 1.25, r: 16, ms: 335, armor: 0,  gold: 6,  xp: 8,  st: 0.45, ph: 0, ps: 200, ar: 640 },
  burster: { name: 'Blightpod',     as: 'melee',  mdl: 'burster', hp: 820,   ad: 58,  range: 90,  asp: 0.7,  r: 27, ms: 262, armor: 4,  gold: 22, xp: 26, st: 1.0, ph: 40, ps: 60,
             burst: { delay: 0.75, r: 215, dk: 3.0, slow: [0.35, 1.5], c: '#a6e04a', n: 'Blight Burst' } },
  wraith:  { name: 'Hollow Wraith', as: 'ranged', mdl: 'wraith',  hp: 980,   ad: 88,  range: 440, asp: 0.7,  r: 24, ms: 225, armor: 2,  gold: 32, xp: 38, st: 0.4, ph: -80, ps: 260, ar: 640,
             pw: [{ k: 'slam', cd: 5.5, t0: 1.5, reach: 580, delay: 0.85, r: 135, dk: 1.5, slow: [0.4, 1.6], c: '#7ad0e0', n: 'Grave Chill' }] },
  shaman:  { name: 'Hexcaller',     as: 'ranged', mdl: 'shaman',  hp: 1700,  ad: 70,  range: 500, asp: 0.7,  r: 27, ms: 218, armor: 8,  gold: 55, xp: 60, st: 0.4, ph: 0, ps: 200,
             pw: [{ k: 'mend', cd: 5, t0: 2, reach: 900, r: 430, pct: 0.13, c: '#6fe08a' }, { k: 'call', cd: 13, t0: 5, reach: 900, kind: 'crawler', n: 3 }] },
  azure:   { name: 'Azure Golem',   as: 'melee',  mdl: 'azure',   hp: 6200,  ad: 170, range: 140, asp: 0.8,  r: 46, ms: 220, armor: 28, gold: 70, xp: 110, st: 0.8, ph: 0, ps: 200, epic: true,
             pw: [{ k: 'slam', cd: 7, t0: 2, reach: 430, delay: 1.0, r: 230, dk: 1.5, slow: [0.3, 1.5], c: '#6fb0ff', n: 'Golem Slam' }] },
  crimson: { name: 'Crimson Brute', as: 'melee',  mdl: 'crimson', hp: 6200,  ad: 170, range: 140, asp: 0.8,  r: 46, ms: 220, armor: 28, gold: 70, xp: 110, st: 0.8, ph: 0, ps: 200, epic: true,
             pw: [{ k: 'slam', cd: 7, t0: 2, reach: 430, delay: 1.0, r: 230, dk: 1.5, slow: [0.3, 1.5], c: '#ff7a5a', n: 'Brute Slam' }] },
  fallen:  { name: 'Fallen Hero',   r: 44, epic: true },       // (a hero: wdWake)
  turtle:  { name: 'Riverback',     as: 'melee',  mdl: 'turtle',  hp: 15000, ad: 170, range: 230, asp: 0.7,  r: 120, vs: 0.95, ms: 200, armor: 40, gold: 220, xp: 300, st: 1.45, ps: -200, ar: 620, epic: true, boss: true, flat: true,
             pw: [{ k: 'crash', cd: 9, t0: 4, reach: 300, delay: 1.3, r: 340, dk: 1.3, up: 0.9, c: '#7fe0ff', n: 'Tidal Crash' }] },
  brood:   { name: 'The Broodmother', as: 'melee', mdl: 'brood', vs: 2.5, hp: 16000, ad: 190, range: 190, asp: 0.8,  r: 88, ms: 215, armor: 30, gold: 200, xp: 270, st: 1.2, ph: 0, ps: 40, ar: 620, epic: true, boss: true, flat: true,
             pw: [{ k: 'call', cd: 8, t0: 3, reach: 900, kind: 'crawler', n: 5 }, { k: 'ring', cd: 9, t0: 5, reach: 560, delay: 0.9, r: 130, n8: 6, ring: 230, dk: 1.1, slow: [0.45, 2], c: '#c8d0a0', n: 'Web Snare' }] },
  twinA:   { name: 'Azure Twin',    as: 'melee',  mdl: 'azure',   hp: 14000, ad: 240, range: 160, asp: 0.8,  r: 62, ms: 225, armor: 34, gold: 170, xp: 240, st: 0.85, ph: 0, ps: 200, ar: 620, epic: true, boss: true, flat: true, vs: 1.45,
             pw: [{ k: 'slam', cd: 6, t0: 2, reach: 470, delay: 1.0, r: 270, dk: 1.6, slow: [0.35, 1.5], c: '#6fb0ff', n: 'Twin Slam' }] },
  twinC:   { name: 'Crimson Twin',  as: 'melee',  mdl: 'crimson', hp: 14000, ad: 240, range: 160, asp: 0.8,  r: 62, ms: 225, armor: 34, gold: 170, xp: 240, st: 0.85, ph: 0, ps: 200, ar: 620, epic: true, boss: true, flat: true, vs: 1.45,
             pw: [{ k: 'slam', cd: 6, t0: 2, reach: 470, delay: 1.0, r: 270, dk: 1.6, slow: [0.35, 1.5], c: '#ff7a5a', n: 'Twin Slam' }] },
  lord:    { name: 'The Shardlord', as: 'lord',   mdl: 'lord',    hp: 30000, ad: 280, range: 240, asp: 0.75, r: 80, ms: 205, armor: 55, gold: 400, xp: 0, st: 1.3, ps: -200, ar: 620, epic: true, boss: true, flat: true,
             pw: [{ k: 'slam', cd: 6, t0: 3, reach: 520, delay: 1.0, r: 260, dk: 1.6, slow: [0.3, 1.5], c: '#c070ff', n: 'Shardlord Slam' },
                  { k: 'crash', cd: 10, t0: 6, reach: 330, delay: 1.4, r: 380, dk: 1.1, up: 1.0, c: '#ffb040', n: 'Shatter' },
                  { k: 'call', cd: 16, t0: 9, kind: 'crawler', n: 6 }] },
};
/* The heroes that may have fallen, and the super skill each has over and above its own three (a power, wdPower; hk: its health is this much of a fallen hero's, for the hardier ones). Left out: heroes
   whose own skills go by their health (a fallen hero has several times a hero's), and those a bot makes little of. */
const WD_FALLEN = {
  kaela:    { k: 'line',  cd: 8,  t0: 3, reach: 640, delay: 0.75, r: 135, n8: 6, dk: 2.0, c: '#ff6a3a', n: 'Cinder Fissure', hk: 0.9 },
  thorn:    { k: 'pull',  cd: 11, t0: 4, reach: 430, delay: 1.0, r: 470, r2: 250, dk: 1.2, dk2: 2.4, c: '#8fd06a', n: 'Grave Chains', hk: 0.72 },
  vex:      { k: 'stalk', cd: 8,  t0: 3, reach: 900, delay: 0.9, r: 200, dk: 2.3, slow: [0.4, 1.5], c: '#a070ff', n: 'Death From Dusk' },
  lyra:     { k: 'ring',  cd: 9,  t0: 3, reach: 700, delay: 0.95, r: 125, n8: 7, ring: 245, mid: 190, dk: 1.9, slow: [0.5, 2], c: '#9fe8ff', n: 'Winter Grave' },
  zephyr:   { k: 'rain',  cd: 8,  t0: 3, reach: 760, delay: 0.8, r: 140, n8: 8, dk: 1.8, c: '#8ff0e0', n: 'Dead Sky' },
  orin:     { k: 'fan',   cd: 8,  t0: 3, reach: 760, delay: 0.75, r: 110, n8: 5, dk: 1.8, c: '#ffb35c', n: 'Volley of the Damned' },
  senka:    { k: 'stalk', cd: 7,  t0: 3, reach: 900, delay: 0.85, r: 190, dk: 2.2, slow: [0.5, 1.5], c: '#c9b6ff', n: 'Lightless Leap' },
  zephyrus: { k: 'line',  cd: 8,  t0: 3, reach: 700, delay: 0.7, r: 140, n8: 6, dk: 1.9, up: 0.7, c: '#9ff3e6', n: 'Ruin Gale', hk: 0.9 },
  zarek:    { k: 'rain',  cd: 7,  t0: 3, reach: 760, delay: 0.75, r: 130, n8: 9, dk: 1.7, c: '#7fe6ff', n: 'Storm of Shards' },
};
/* The waves. What comes down each lane, a letter a foe, in the order it comes out: g grunt, a archer, r ram, s skulk (Mosskin),
   k raider (Reedskitter), b brute (Stonehide), c crawler, u burster (Blightpod), w wraith, h shaman (Hexcaller), o a golem (the azure one; in the bottom lane the crimson one), H a fallen hero, and the great ones:
   T Riverback, B the Broodmother, A and C the twin golems, L the Shardlord. all: every lane that is not named; lead: one lane, a different one each
   match (the great one or the fallen hero of that wave comes down it). */
const WD_KEY = { g: 'grunt', a: 'archer', r: 'ram', s: 'skulk', k: 'raider', b: 'brute', c: 'crawler', u: 'burster', w: 'wraith', h: 'shaman', o: 'azure', H: 'fallen', T: 'turtle', B: 'brood', A: 'twinA', C: 'twinC', L: 'lord' };
const WD_WAVES = [
  { name: 'Scouts',            all: 'gggcc' },
  { name: 'Creeping Things',   all: 'ggaccccc' },
  { name: 'Mosskin Pack',      all: 'ggassssau' },
  { name: 'The First Fallen',  lead: 'gggaaHccc', all: 'gggaacccr' },
  { name: 'Riverback',         boss: true, lead: 'ggaawT', all: 'gggaawu' },
  { name: 'Reed Raiders',      lead: 'kkkkaawH', all: 'kkkkaawccccc' },
  { name: 'Stonehides',        all: 'ggbbaawuuh' },
  { name: 'The Broodmother',   boss: true, lead: 'cccccaaB', all: 'cccccccccaaur' },
  { name: 'Heavy Assault',     lead: 'ggbbaarH',  all: 'ggbbaawrh' },
  { name: 'The Twin Golems',   boss: true, top: 'ggaawA', bot: 'ggaawC', mid: 'gggaawHr' },
  { name: 'Wall Breakers',     all: 'kkkkkbbuuaah' },
  { name: 'War Host',          lead: 'gggbbaawrH', all: 'gggbbaawwrh' },
  { name: 'The Three Fallen',  all: 'ggaawwcccccH' },
  { name: 'The Last Host',     all: 'ssscccccbbwaaruuh' },
  { name: 'The Shardlord',     boss: true, mid: 'bbaawwhL', all: 'gggaawwoH' },
];
function wdPlace(pos) { return pos === 'top' ? 'top' : pos === 'mid' || pos === 'jungle' ? 'mid' : 'carry'; }       // the lane a place of the ordinary match stands for
function wdNew() {
  const k = WD.diff[Math.max(0, Math.min(WD.diff.length - 1, G.diff | 0))];
  const rifts = LANE_NAMES.map(lane => {       // a rift: where the other side's outer turret of the lane would stand (a layout with none there: a third of the way down the lane)
    const path = LANE_PATH[RED][lane]; let t1 = null;
    for (const t of MAP.turrets) if (t.team === RED && t.lane === lane && t.tier === 1) t1 = t;
    const prog = t1 ? progOf(path, t1.x, t1.y) : path.len * 0.36, p = t1 || pointAlong(path, prog);
    return { lane, x: p.x, y: p.y, prog };
  });
  const nests = LANE_NAMES.map((lane, li) => {       // the tall grass beside this lane, between the rift and the foremost wall, that somebody could walk out of straight onto the road (none: a stretch of the road itself)
    const path = LANE_PATH[RED][lane]; let end = path.len * 0.66;
    for (const t of MAP.turrets) if (t.team === BLUE && t.lane === lane && t.tier === 1) end = progOf(path, t.x, t.y);
    const out = [];
    for (const b of MAP.bushes) { const pr = progOf(path, b.x, b.y), q = pointAlong(path, pr); if (pr > rifts[li].prog + 250 && pr < end - 260 && hyp(q.x - b.x, q.y - b.y) < 820 && walkable(b.x, b.y) && losWalk(b.x, b.y, q.x, q.y)) out.push({ x: b.x, y: b.y }); }
    if (!out.length) { const q = pointAlong(path, (rifts[li].prog + end) / 2); out.push({ x: q.x, y: q.y }); }
    return out;
  });
  G.wd = { n: 0, of: WD_WAVES.length, phase: 'rest', t: WD.first, T0: 0, q: [[], [], []], gapT: [0, 0, 0], alive: 0, left: 0, size: 0, name: '', boss: false, thrust: -1, rifts, k, slain: 0, cleared: 0, nests, lurk: [], fallen: [], next: 0, hoards: 0 };
}
function wdPeople() {       // once the players' side is made: the heroes that have fallen, and the two pits
  const S = G.wd, pool = Object.keys(WD_FALLEN).filter(k => HEROES[k] && !G.heroes.some(h => h.key === k));
  for (let i = 0; i < WD.fallen.n && pool.length; i++) {
    const key = pool.splice((rnd() * pool.length) | 0, 1)[0], rf = S.rifts[1], h = makeHero(key, RED, rf.x, rf.y, 0), ro = h.def.roles && h.def.roles[0];
    if (ro) { h.cls = ro.cls; h.bld = ro.build; }
    h.fk = 'fallen'; h.epic = true; h.name = 'Fallen ' + h.def.name; h.lane = 'mid'; h.pos = 'mid'; h.r = WD_FOES.fallen.r; h.gold = 0; h.spell = h.def.spell; h.sting = h.cls === 'Mage'; h.vs = WD.fallen.scale; h.wdD = 1; h.wdK = 1; h.tgt = null;
    aiInit(h, 'mid', G.diff); h.dead = true; h.hp = 0; h.respawnT = 1e12; S.fallen.push(h.id);
  }
  [MAP.turtle, MAP.lord].forEach((p, i) => G.camps.push({ id: G.camps.length, x: p.x, y: p.y, type: 'hoard', side: NEUTRAL, units: [], respT: WD.hoard.first * (1 + i * 0.5) }));
}
function wdWake(li, x, y) {       // the next fallen hero steps out of lane li's rift; null if they are all about already
  const S = G.wd, F = WD.fallen, n = S.n; let h = null;
  for (let i = 0; i < S.fallen.length && !h; i++) { const q = unitById(S.fallen[(S.next + i) % S.fallen.length]); if (q && q.dead) { h = q; S.next = (S.next + i + 1) % S.fallen.length; } }
  if (!h) return null;
  h.dead = false; h.bornT = G.t; h.x = x; h.y = y; h.z = 0; h.lane = LANE_NAMES[li]; h.ai.lane = h.ai.homeLane = h.lane; h.ai.path = null; h.ai.tgt = null; h.ai.think = 0; h.face = Math.PI * 0.75; h.respawnT = 0;
  h.wdK = (F.hp[0] + F.hp[1] * (n - 1)) * S.k[0] * (WD_FALLEN[h.key].hk || 1); h.wdD = (F.ad[0] + F.ad[1] * (n - 1)) * S.k[1]; h.pwA = F.pow * (1 + WD.adK * (n - 1)) * S.k[1] / h.wdD;       // (pwA: what its super skill strikes with, before dmg makes it wdD times that)
  const pay = 1 + WD.payK * (n - 1); h.worth = Math.round(F.gold * pay); h.xpW = F.xp * pay; h.wave = n;
  const bag = (h.bld || h.def.build).filter(k => k !== 'bastion'); h.items = bag.slice(0, Math.min(6, Math.floor(1 + n * F.item))); recalcItems(h);
  pracLevel(h, Math.round(F.lv[0] + F.lv[1] * n), true); h.vis = [true, true]; h.lastDmgT = -99; h.stunT = h.rootT = 0; h.spellCd = 8; h.dmgLog = {}; h.lastHeroHit = null;
  addBuff(h, { k: 'fallen', t: 1e9, cdr: 20, mpR: 0.02, msMul: 0.92, noSlow: false }); recalc(h); h.hp = h.maxHp; h.mp = h.maxMp;
  h.pw = [{ d: WD_FALLEN[h.key], t: WD_FALLEN[h.key].t0 }]; S.alive++;
  ev({ t: 'fallen', id: h.id, name: h.name, lane: h.lane, say: WD_FALLEN[h.key].n }); fx('fallen', x, y, { id: h.id }); sfx('horn', x, y);
  return h;
}
function wdFell(u, kh) {       // a fallen hero is slain again: a kill for whoever did it, and what it was worth is everybody's
  u.respawnT = 1e12; u.pw = null; const near = [];
  for (const h of G.heroes) if (h.team !== u.team && h !== kh && G.t - (u.dmgLog[h.id] || -99) < 10) near.push(h);
  G.kills[1 - u.team]++; if (kh) kh.kills++; for (const h of near) h.assists++;
  for (const h of near.concat(kh ? [kh] : [])) { const pv = h.def.passive; if (pv && pv.takedown) pv.takedown(h); if (h.has.victorglass && h.cds[2] > 0) { const cut = h.cds[2] * GLASS_K; h.cds[2] -= cut; fx('glass', h.x, h.y, { id: h.id, v: cut }); } }
  u.dmgLog = {}; fx('death', u.x, u.y, { c: '#a070ff', id: u.id }); sfx('death', u.x, u.y);
  ev({ t: 'fallenDown', id: u.id, name: u.name, by: kh ? kh.name : null });
  wdSlain(u, kh);
}
function wdHunt(u, kh, d, sc) {       // something of the woods is slain
  const C = WD.camp, S = G.wd; kh.stats.cs++;
  if (u.mtype === 'hoard') {
    const g = WD.hoard.gold + WD.hoard.more * S.n; S.hoards++;
    for (const h of G.heroes) if (h.team === kh.team) { giveGold(h, g); fx('gold', h.x, h.y, { v: g, id: h.id }); }
    giveGold(kh, Math.round(d.gold * sc)); shareXp(kh.team, u.x, u.y, d.xp * sc, 700, kh); fx('hoard', u.x, u.y, { id: kh.id }); sfx('coin', u.x, u.y); ev({ t: 'hoard', by: kh.name, id: kh.id, gold: g }); return;
  }
  const g = Math.round(d.gold * sc * C.gold), part = Math.round(g * C.share);
  giveGold(kh, g); fx('gold', u.x, u.y, { v: g, id: kh.id });
  for (const h of G.heroes) if (h.team === kh.team && h !== kh) giveGold(h, part);
  shareXp(kh.team, u.x, u.y, d.xp * sc, 700, kh);
  if (u.mtype === 'azure' || u.mtype === 'crimson') grantJungleBuff(kh, u.mtype);
  if (d.mend && !kh.dead) { heal(kh, kh, kh.maxHp * d.mend); kh.mp = Math.min(kh.maxMp, kh.mp + kh.maxMp * d.mend); fx('ring', kh.x, kh.y, { c: '#7dffb0', r: 110 }); }
}
function wdFoe(kind, li, x, y, ox, oy) {       // one foe of this kind in lane li, here
  const S = G.wd, d = WD_FOES[kind], lane = LANE_NAMES[li], path = LANE_PATH[RED][lane], n = d.flat ? 1 : S.n;
  const hk = (1 + WD.hpK * (n - 1)) * S.k[0], ak = (1 + WD.adK * (n - 1)) * S.k[1], pay = 1 + WD.payK * (n - 1);
  const m = newUnit('minion', RED, x, y, { mtype: d.as, fk: kind, name: d.name, mdl: d.mdl, vs: d.vs || 1, lane, path, wp: 1, r: d.r, maxHp: d.hp * hk, ad: d.ad * ak, armor: d.armor, mr: d.armor, range: d.range, asp: d.asp, msBase: d.ms, ms: d.ms,
    thinkT: rnd() * 0.3, tgt: null, ox, oy, epic: !!d.epic, boss: !!d.boss, sack: !!d.sack, stK: d.st || 1, ph: d.ph == null ? 260 : d.ph, ps: d.ps == null ? 120 : d.ps, ar: d.ar || 540, gold: Math.round(d.gold * pay), xp: d.xp * pay, wave: S.n,
    pw: d.pw ? d.pw.map(p => ({ d: p, t: p.t0 })) : null });
  m.hp = m.maxHp; m.wp = nextWp(path, m.x, m.y); S.alive++; return m;
}
function wdRank(li) {       // the next rank out of lane li's rift: up to WD.rank abreast, crawlers five (a big one comes alone)
  const S = G.wd, q = S.q[li], rf = S.rifts[li], path = LANE_PATH[RED][rf.lane], abreast = q[0] === 'crawler' ? 5 : WD.rank; let k = 0;
  while (q.length && k < abreast) {
    const kind = q[0], big = WD_FOES[kind].r >= 40; if (k > 0 && (big || (kind === 'crawler') !== (abreast === 5))) break;
    q.shift();
    const along = rf.prog + rnd() * 30, side = big ? 0 : (k + 1 >> 1) * (k & 1 ? -46 : 46) + (rnd() - 0.5) * 16;
    const p = pointAlong(path, along), p2 = pointAlong(path, along + 30), nx = -(p2.y - p.y) / 30, ny = (p2.x - p.x) / 30, ok = walkable(p.x + nx * side, p.y + ny * side);
    if (kind === 'fallen') { if (!wdWake(li, p.x, p.y)) wdFoe(li === 2 ? 'crimson' : 'azure', li, p.x, p.y, 0, 0); break; }       // (all of them about already: a golem in its place)
    wdFoe(kind, li, ok ? p.x + nx * side : p.x, ok ? p.y + ny * side : p.y, ok ? nx * side : 0, ok ? ny * side : 0);
    k++; if (big) break;
  }
  fx('rift', rf.x, rf.y, { lane: li });
}
function wdLurk(a) {       // an ambush: crawlers out of the tall grass beside a lane
  const S = G.wd, N = S.nests[a.li], b = N[(rnd() * N.length) | 0];
  for (let i = 0; i < a.n; i++) { const an = i / a.n * TAU, q = nearestWalkable(b.x + fcos(an) * 52, b.y + fsin(an) * 52), m = wdFoe('crawler', a.li, q.x, q.y, (i % 3 - 1) * 34, (i % 2) * 34 - 17); m.lurk = 1; }
  fx('lurk', b.x, b.y, {}); sfx('thud', b.x, b.y); ev({ t: 'lurk', lane: LANE_NAMES[a.li], n: a.n });
}
const wdLurking = S => { let n = 0; for (const a of S.lurk) n += a.n; return n; };
function wdStart() {       // the next wave: what each rift is to let out
  const S = G.wd, n = ++S.n, wv = WD_WAVES[n - 1]; let size = 0;
  S.phase = 'fight'; S.T0 = G.t; S.name = wv.name; S.boss = !!wv.boss;
  S.thrust = n >= WD.thrust0 && !wv.boss ? (rnd() * 3) | 0 : -1;
  const lead = wv.lead ? (rnd() * 3) | 0 : -1, at = [], fell = [];       // (at: the lanes a great one comes down; fell: those a fallen hero does)
  for (let li = 0; li < 3; li++) {
    const s = (li === lead ? wv.lead : wv[LANE_NAMES[li]]) || wv.all, list = [];
    for (let i = 0; i < s.length; i++) {
      const kind = s[i] === 'o' && li === 2 ? 'crimson' : WD_KEY[s[i]]; list.push(kind);
      if (li === S.thrust && i % 2 === 0 && list.length - i - 1 < Math.round(s.length * WD.thrustK) && !WD_FOES[kind].epic) list.push(kind);       // (the lane with more than its share: every other one of them twice)
    }
    for (const kind of list) S.q[li].push(kind); S.gapT[li] = 0; size += list.length; if (list.some(k => WD_FOES[k].boss)) at.push(LANE_NAMES[li]); if (list.includes('fallen')) fell.push(LANE_NAMES[li]);
  }
  if (n >= WD.lurk0) { const c = 1 + Math.floor(n / 4); for (let i = 0; i < c; i++) { const a = { t: 4 + i * WD.lurkGap + rnd() * 3, li: (rnd() * 3) | 0, n: Math.floor(WD.lurkN[0] + WD.lurkN[1] * n) }; S.lurk.push(a); size += a.n; } }
  S.size = size; S.left = S.alive + S.q[0].length + S.q[1].length + S.q[2].length + wdLurking(S);
  ev({ t: 'wave', n, of: S.of, name: wv.name, boss: !!wv.boss, lane: S.thrust >= 0 ? LANE_NAMES[S.thrust] : null, at, fell, size });
}
function wdCleared() {       // every foe of the wave is slain
  const S = G.wd, n = S.n, g = WD.clearG[0] + WD.clearG[1] * n, x = WD.clearX[0] + WD.clearX[1] * n, last = n >= S.of;
  for (const h of G.heroes) if (h.team === BLUE) { giveGold(h, g); giveXp(h, x); if (h.dead && h.respawnT > WD.up) h.respawnT = WD.up; }
  if (!last) for (const s of G.turrets.concat([G.crystals[BLUE]])) if (s.team === BLUE && !s.dead && s.hp < s.maxHp) { s.hp = Math.min(s.maxHp, s.hp + s.maxHp * WD.mend); fx('ring', s.x, s.y, { c: '#7dffb0', r: 150 }); }
  S.cleared = n; S.thrust = -1; S.left = 0;
  ev({ t: 'waveClear', n, of: S.of, gold: g });
  if (last) { G.over = true; G.winner = BLUE; ev({ t: 'end', winner: BLUE }); return; }
  S.phase = 'rest'; S.t = WD_WAVES[n].boss ? WD.restBoss : WD.rest;
}
function wdTick(dt) {
  const S = G.wd;
  if (S.phase === 'rest') {       // the lull: everybody gets their breath back where they stand
    for (const h of G.heroes) if (h.team === BLUE && !h.dead) { if (h.hp < h.maxHp) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * WD.breath * dt); if (h.mp < h.maxMp) h.mp = Math.min(h.maxMp, h.mp + h.maxMp * WD.breath * dt); }
    S.t -= dt; if (S.t <= 0) wdStart(); return;
  }
  let queued = 0;
  for (let li = 0; li < 3; li++) { const q = S.q[li]; if (!q.length) continue; S.gapT[li] -= dt; if (S.gapT[li] <= 0) { S.gapT[li] += WD.gap; wdRank(li); } queued += q.length; }
  if (S.lurk.length) { for (const a of S.lurk) { a.t -= dt; if (a.t <= 0) wdLurk(a); } S.lurk = S.lurk.filter(a => a.t > 0); queued += wdLurking(S); }
  S.left = queued + S.alive;
  if (S.left === 0) { wdCleared(); return; }
  if (!queued && S.n < S.of && G.t - S.T0 >= WD.late) { ev({ t: 'waveLate', n: S.n }); wdStart(); }       // it has taken too long: the next wave comes on top of what is left of this one
}
function wdSlain(u, kh) {       // a foe is down: what it is worth, and to whom
  const S = G.wd, hero = u.kind === 'hero', g = hero ? u.worth : u.gold, xp = hero ? u.xpW : u.xp; S.alive--; S.slain++;
  if (u.epic) {       // an elite: everybody's, wherever they are
    for (const h of G.heroes) if (h.team === BLUE) { giveGold(h, g); giveXp(h, xp); }
    if (kh) { kh.stats.cs++; fx('gold', u.x, u.y, { v: g, id: kh.id }); }
    if (u.boss) { ev({ t: 'bossDown', name: u.name, by: kh ? kh.name : null, n: S.n }); sfx('horn', u.x, u.y); }
  } else {
    if (kh) { giveGold(kh, g); kh.stats.cs++; fx('gold', u.x, u.y, { v: g, id: kh.id }); }
    const part = Math.round(g * WD.shareK[kh ? 0 : 1]);
    for (const h of G.heroes) if (h.team === BLUE && h !== kh && !h.dead && hyp(h.x - u.x, h.y - u.y) < WD.share) giveGold(h, part);
    shareXp(BLUE, u.x, u.y, xp, WD.share, kh);
  }
  const b = !hero && WD_FOES[u.fk].burst;       // (a Blightpod: what is in it, a moment after)
  if (b) delayAoE(u, u.x, u.y, { delay: b.delay, r: b.r, c: b.c, hit(e) { dmg(u, e, u.ad * b.dk, 'magic', { n: b.n, ic: 'claws' }); if (!e.dead) slow(e, b.slow[0], b.slow[1]); } });
  if (!hero) fx('poof', u.x, u.y, { c: '#ff5d5d', big: u.r > 40 });
}
/* What a foe can do beyond striking (m.pw: [{ d: the power as WD_FOES or WD_FALLEN has it, t: seconds until it is ready }]). A power waits for a
   hero to be within its reach; the ground it will hit is marked first, for `delay` seconds, as every such blow is.
   slam: the ground under the nearest hero; crash: the ground about the foe itself, and whoever is still on it is thrown into the
   air; call: more foes come up beside it; mend: every foe within r of it is given back a share of its health.
   The fallen heroes' (and the Broodmother's): line: a row of blasts running out from it through the nearest hero, one after another;
   fan: three such rows; rain: blasts all about the heroes near; ring: a ring of them round the nearest hero, and then the middle of
   it (mid) if he has stayed; pull: whoever is near is drawn in to it, and struck there a moment later; stalk: the ground under the
   weakest hero within reach, and it is there itself when the blow falls. */
function wdPower(m, dt) {
  for (const p of m.pw) {
    if (p.t > 0) { p.t -= dt; if (p.t > 0) continue; }
    const d = p.d; let best = null, bd = d.reach || 600; const near = [];
    for (const h of G.heroes) { if (h.team === m.team || h.dead || h.locked || h.away === true) continue; const q = hyp(h.x - m.x, h.y - m.y) - h.r; if (q < (d.reach || 600)) near.push(h); if (q < bd) { bd = q; best = h; } }
    if (!best) continue;
    if (d.k === 'mend') {       // (kept until somebody needs it)
      const hurt = G.units.filter(u => u.fk && !u.dead && u !== m && u.hp < u.maxHp * 0.85 && hyp(u.x - m.x, u.y - m.y) < d.r); if (!hurt.length) continue;
      for (const u of hurt) { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * d.pct * (u.epic ? 0.3 : 1)); fx('ring', u.x, u.y, { c: d.c, r: 60 }); } fx('ring', m.x, m.y, { c: d.c, r: d.r }); p.t = d.cd; continue;
    }
    p.t = d.cd; const A = m.pwA || m.ad;
    const at = (x, y, delay, o) => delayAoE(m, x, y, Object.assign({ delay, r: d.r, c: d.c, hit(e) { dmg(m, e, A * d.dk, 'magic', { n: d.n, ic: 'claws' }); if (e.dead) return; if (d.slow) slow(e, d.slow[0], d.slow[1]); if (d.up) knockUp(e, d.up, 150); } }, o));
    if (m.kind === 'hero') { fx('super', m.x, m.y, { id: m.id, say: d.n.toUpperCase(), c: d.c }); sfx('horn', m.x, m.y); }
    const row = ang => { const gap = d.r * 1.35; for (let i = 0; i < d.n8; i++) { const R = m.r + d.r * 0.7 + i * gap; at(m.x + fcos(ang) * R, m.y + fsin(ang) * R, d.delay + i * 0.11); } };
    if (d.k === 'slam') at(best.x, best.y, d.delay);
    else if (d.k === 'crash') { fx('lordQuake', m.x, m.y, { id: m.id, t: d.delay, say: d.n.toUpperCase(), c: d.c, r: d.r }); at(m.x, m.y, d.delay, { follow: m }); }
    else if (d.k === 'call') { const li = LANE_NAMES.indexOf(m.lane); for (let i = 0; i < d.n; i++) { const a = i / d.n * TAU, q = nearestWalkable(m.x + fcos(a) * (m.r + 60), m.y + fsin(a) * (m.r + 60)); wdFoe(d.kind, li, q.x, q.y, 0, 0); fx('ring', q.x, q.y, { c: '#c070ff', r: 70 }); } if (m.epic) sfx('horn', m.x, m.y); }
    else if (d.k === 'line') row(fatan2(best.y - m.y, best.x - m.x));
    else if (d.k === 'fan') { const a = fatan2(best.y - m.y, best.x - m.x); row(a - 0.34); row(a); row(a + 0.34); }
    else if (d.k === 'rain') for (let i = 0; i < d.n8; i++) { const h = near[i % near.length], a = rnd() * TAU, R = i < near.length ? 0 : 60 + rnd() * 260; at(h.x + fcos(a) * R, h.y + fsin(a) * R, d.delay + i * 0.14); }
    else if (d.k === 'ring') { const x = best.x, y = best.y, a0 = rnd() * TAU; for (let i = 0; i < d.n8; i++) { const a = a0 + i / d.n8 * TAU; at(x + fcos(a) * d.ring, y + fsin(a) * d.ring, d.delay); } if (d.mid) at(x, y, d.delay + 0.75, { r: d.mid }); }
    else if (d.k === 'pull') { fx('lordQuake', m.x, m.y, { id: m.id, t: d.delay, say: d.n.toUpperCase(), c: d.c, r: d.r });
      at(m.x, m.y, d.delay, { follow: m, hit(e) { dmg(m, e, A * d.dk, 'magic', { n: d.n, ic: 'claws' }); if (e.dead || e.kind !== 'hero') return; const a = fatan2(e.y - m.y, e.x - m.x); pullTo(e, m.x + fcos(a) * 110, m.y + fsin(a) * 110, 0.3); slow(e, 0.4, 1.2); } });
      delayAoE(m, m.x, m.y, { delay: d.delay + 1.0, r: d.r2, c: d.c, follow: m, hit(e) { dmg(m, e, A * d.dk2, 'magic', { n: d.n, ic: 'claws' }); } }); }
    else if (d.k === 'stalk') { let w = best; for (const h of near) if (h.hp / h.maxHp < w.hp / w.maxHp - 0.05 && hyp(h.x - MAP.spawn[h.team].x, h.y - MAP.spawn[h.team].y) > 900) w = h; const x = w.x, y = w.y; at(x, y, d.delay, { done() { if (!m.dead && !(m.stunT > 0)) blink(m, x, y); } }); }
  }
}
function step(dt) {
  if (G.over) return;
  if (G.det !== _mathDet) mathSet(G.det);       // (more than one match can be alive at a time: each is stepped with its own arithmetic)
  if (G.pre > 0) { G.pre--; return; }       // a match between players, before it begins: the steps are counted on every machine, and nothing else happens (NET_PRE)
  G.t += dt;
  if ((G.duel || G.brawl) && !G.rushSaid && G.t >= (G.brawl ? BRAWL.rushT : DUEL_RUSH_T)) { G.rushSaid = true; ev({ t: 'rush' }); }
  tickSpawns(dt); tickPlating();
  G.visT -= dt; if (G.visT <= 0) { G.visT = 0.2; tickVision(); }
  G.frontT -= dt; if (G.frontT <= 0) { G.frontT = 0.4; tickFronts(); }
  G.teamT = (G.teamT || 0) - dt; if (G.teamT <= 0) { G.teamT = 1; aiTeam(); }
  if (G.t > 10 && !G.practice) { G.goldAcc = (G.goldAcc || 0) + (G.brawl ? BRAWL.gold1 : G.wd ? WD.gold1 : 2.4) * dt; if (G.goldAcc >= 1) { const g = Math.floor(G.goldAcc); G.goldAcc -= g; for (const h of G.heroes) if (!h.fk) giveGold(h, g); } }
  if (G.brawl) brawlTick(dt);
  if (G.wd) { wdTick(dt); if (G.over) return; }
  const U = G.units;
  for (let i = 0; i < U.length; i++) {
    const u = U[i];
    if (u.kind === 'hero') { if (!u.dead) tickCommon(u, dt); tickHero(u, dt); continue; }
    if (u.dead) continue;
    if (u.kind === 'ward') { wardTick(u, dt); continue; }
    tickCommon(u, dt);
    if (u.kind === 'minion') tickMinion(u, dt);
    else if (u.kind === 'clone') tickEcho(u, dt);
    else if (u.kind === 'monster') tickMonster(u, dt);
    else tickStructure(u, dt);
    if (G.over) return;
  }
  tickProjs(dt); tickAreas(dt);
  separate();
  if (G.tied.length) tieStep();
  if (G.brawl) brawlWall();
  // cleanup
  let w = 0;
  for (let i = 0; i < U.length; i++) { const u = U[i]; if (!u.dead || u.kind === 'hero') U[w++] = u; }
  U.length = w;
}


/* ---------------- recording a match, and playing a recording ----------------
   A match is recorded as what went into it and nothing else: the options it was made with, how long every step was, and what the
   player did before each step (which way the stick pointed, what was pressed). Run again from the same start with the same steps and
   the same inputs, the sim does exactly what it did the first time: the bots draw the same numbers and make the same choices. So a
   recording is small (a hundred kilobytes or so for a quarter of an hour), and playing one is the match itself happening again, to
   be looked at from anywhere.

   For that to hold, nothing from outside may reach the sim except through here: step lengths go through tick() (whole counts of
   1/7200 s, 240 at most, a byte each), the player's doings through act(), and the six fields of G.input are read off before every step.
   The stick's direction is kept as one of 65535 headings, and the sim is given the heading that was written down, not the one that
   was measured. Every 256 steps a checksum of the heroes and of the random number state is noted; a playback that no longer matches
   it has drifted (another browser version rounding a sine differently would do it) and says so.

   rec (while recording): dt, ev: growing byte buffers; chk: the checksums; steps; last: the step of the last event written; shadow of
   G.input as the last step left it; marks: kills, turrets and beasts for the timeline.
   A finished recording: { v, sim, opts: { seed, diff, player }, steps, t, dt, ev, chk, marks, over, winner }.
   pb (while playing one): rec, i: the step to run next, e: read position in ev, next: the step the next event belongs to. */
const DT_Q = 7200, DU_MAX = 240, MOVE_NONE = 65535, REC_V = 1, ROSTER_0 = 12;
const KIT_V = 53, KIT_0 = 19;       // which state of the heroes' skills a match is played by (G.kit): a recording says its own, and one that says none is from before there was more than one (KIT_0). 53: Ravel (nothing an older match has is changed by him: what a hero cast last is only written down from this kit on, and only he reads it). 52: Sable (nothing an older match has is changed by her: her hawks, her locks, her screen and what her patrols see are set by her skills alone). 51: Nerith, and Gildbacks in the two pits with the wards they leave (GILD; an older match has neither). 50: Zarek, the first hero with four skills (nothing an older match has is changed by him: his charges, his circuit, his spires and rods are set by his skills alone, and the fourth skill's slot is read only for a hero that has one). 49: the bots fight each other for Riverback, hold their base when it is attacked, and are bolder (04_ai.js: smart49 bits 256, 512, 1024; nothing but the bots is changed). 48: Riverback comes up as four kinds, one after another and for the whole match, and leaves the side that slays it half as much again and a blessing (TURTLES; before, there was the one, which gave gold and experience and came up no more after 470 s). 47: the bots choose what they buy by what the other side is and does and by what they themselves lack, sell a finished item for a better answer, and press a fight harder (04_ai.js: aiBuild47, aiSwap, smart bits 64 and 128; nothing but the bots is changed). 46: Kaela's Lunging Strike shields her, her Bloodrage stuns whoever is in its eruption, and while she rages her basic attacks cleave (rageCleaveHit). 45: Golgoth (nothing an older match has is changed by him: his spore pods, the rot of his ultimate and the blindness of his spores are set by his skills alone). 44: Vance's anchor is not lifted when he moves himself (Flicker, Recoil Vent, Teleport: it goes in again where he is), and is when an enemy stuns him, throws him into the air, pushes or pulls him or calls him out (siegeMoved). 43: Vance's Siege Barrage bursts wider (220, from 150) and leaves a wider crater (160, from 110), and at anchor with nobody to shell he shells the ground he points at (siegeGround). 42: Halvar made over, the Lantern-Heart (a match of an older kit is played with the drover he was: heroDef, HEROES_WAS; and nothing else an older match has is changed: the armour a Solar Gyre takes, what Aether Palm turns of a blow and what Tempered Focus shrugs off are set by his skills alone). 41: Hana's Thousand Fold is cast on heroes alone; whatever hurts Hesta rings in her gong (a minion, a creep or a turret as well as a hero); the battle spell Petrify (nothing an older match has is changed by it). 40: Hana's Thousand Fold is ready again only when the fold itself kills a hero (not any kill of hers); the Shardlord in its pit has Shatter, a marked circle about it that hurts and throws into the air whoever stays in it. 39: Hana's Thousand Fold is ready again whenever she kills a hero, hits less hard (240 to 460 +85% Attack, from 300 to 600 +100%) and costs more mana (140 to 200, from 100 to 140). 38: Vance at anchor is not stood down by the stick, which points his guns instead (siegePoint). 37: Vance (nothing an older match has is changed by him: his Pressure, his burn, his anchor and what goes through armour are set by his skills alone). 36: a match says which layout of the map it is played on (G.map), and one that names none is played on the layout of the day (MAP_NOW); before, the map was the classic one and nothing said so. 35: Hana (nothing an older match has is changed by her: her marks, her bleeding and her blindness are set by her skills alone). 34: Sari's dome stands five seconds, not three; and the bots look for whoever they have lost sight of, step out of the way of shots, finish with their spell and turn on a weaker pursuer (04_ai.js: smart). 33: Sari (nothing an older match has is changed by her: what she slows and hastens is only looked for from this kit on). 32: the wind of Zephyrus' Gale Burst lasts 3.5 s (it was 1.25) and throws back the shots that come into it. 31: Caelen (nothing an older match has is changed by him). 30: Zephyrus (nothing an older match has is changed by him). 29: Senka's needles are thrown as a fan and hit harder, his Silk Tether keeps two leaps ready, and a bot of his throws them from nearer. 28: Senka (nothing an older match has is changed by her). 27: four more items, against healing, shields and quick hands (nothing an older match has is changed by them). 26: Glasswalk pressed again in the glass is Odile's choice of where to step out. 25: Odile (nothing an older match has is changed by her). 24: Halvar, four more items and the Teleport spell (nothing an older match has is changed by them); an item already held can be bought again. 20: Miel's stings. 21: Lyra's Starfall falls for longer, and holds whoever stays under it. 22: Bram's Shield Rush sweeps along what it meets and has a second cast; Hesta's taunt holds longer; Miel's temper is her player's to choose and her Queen's Flight bursts out and lasts longer. 23: the stun of Zephyr's Tempest Beam holds longer, and it and the taunt of Hesta's Brazen Call go through the totem.
const A_CAST = 1, A_MEND = 2, A_ITEM = 3, A_LEVEL = 4, A_RECALL = 5, A_BUY = 6, A_SELL = 7, A_INPUT = 8, A_MOOD = 9;
const ITEM_KEYS = Object.keys(ITEMS);
const SIM_NAME = typeof SIM_ID === 'string' ? SIM_ID : 'dev';       // which build of the sim: a recording only plays on a sim that runs the match exactly as the one that made it did
const SIM_SAME = { '074d407d': 1, '7d8704f1': 1, '9afb2ff4': 1, '3c2d709d': 1, '454b2863': 1, 'faf86074': 1, '977f94e6': 1, 'c575d909': 1, '7bf6a433': 1, '2b64e130': 1, 'ed914bb2': 1, 'f6b288f8': 1, '19ee9680': 1, 'f7a6c2fb': 1, 'd72e5d54': 1, '566df6ea': 1, '13704bd4': 1, '2391ea8f': 1, 'd7d18977': 1, '2f733608': 1, 'e6d151e6': 1, '4046a2af': 1, '6f6707f4': 1, '7113a043': 1, '4f03fadd': 1, 'e631d31b': 1, 'b27c39e2': 1, '4280e3de': 1, 'dcacf64e': 1, 'd377d92b': 1, 'ddb53de8': 1, '57eb44a8': 1, 'b021a977': 1, 'f9236ad3': 1, '5c98ae3d': 1 };       // older sims that this one runs exactly as, with the heroes they had (test/same_sim.js): Versions 16 to 18 (twelve heroes), Version 19 (thirteen, and its recordings say so), and those after it, whose recordings say which state of the skills they were played by (Versions 50 to 52, kit 36; kits 45 and 46, whose matches the bots of kit 47 leave as they were; the one of kit 47, whose Riverback is the one it had; the one of kits 48 and 49, whose matches Zarek leaves as they were; and the one before this, kit 50, whose matches Wave Defense leaves as they were: it is a kind of match of its own; and the one of kit 51, whose matches Sable leaves as they were)
function simPlays(id, def) { return id === SIM_NAME || (!def && SIM_SAME[id] === 1); }       // (def: a recording of Wave Defense, which only the rules it was made under can play)
const _cvF = new Float32Array(1), _cvD = new Float64Array(1), _cvB = new Uint8Array(_cvF.buffer), _cvU = new Uint32Array(_cvD.buffer);
function bufNew(n) { return { a: new Uint8Array(n), n: 0 }; }
function bufPut(b, v) { if (b.n >= b.a.length) { const a = new Uint8Array(b.a.length * 2); a.set(b.a); b.a = a; } b.a[b.n++] = v; }
function bufVar(b, v) { while (v >= 128) { bufPut(b, (v % 128) | 128); v = Math.floor(v / 128); } bufPut(b, v); }       // a whole number, seven bits to a byte
function bufF32(b, v) { _cvF[0] = v; bufPut(b, _cvB[0]); bufPut(b, _cvB[1]); bufPut(b, _cvB[2]); bufPut(b, _cvB[3]); }
function moveSet(I, mc) { if (mc === MOVE_NONE) { I.mx = I.my = 0; } else { const a = mc * (TAU / 65536); I.mx = fcos(a); I.my = fsin(a); } }
function moveCode(I) { if (!I.mx && !I.my) return MOVE_NONE; const c = Math.round(fatan2(I.my, I.mx) / TAU * 65536) & 65535; return c === MOVE_NONE ? 0 : c; }
/* a fingerprint of the match as it stands: every hero's place and health to the last bit, and how many random numbers have been drawn */
function simHash() {
  let x = G.seed | 0; const mix = v => { x = Math.imul(x ^ v, 0x9E3779B1); x ^= x >>> 15; }, bits = v => { _cvD[0] = v; mix(_cvU[0] | 0); mix(_cvU[1] | 0); };
  for (const h of G.heroes) { bits(h.x); bits(h.y); bits(h.hp); bits(h.mp); mix(h.gold | 0); mix(h.level * 4096 + h.kills * 64 + h.deaths); }
  mix(G.units.length); mix(G.projs.length); mix(G.uid); bits(G.t);
  return x >>> 0;
}
function recNew(opts) {
  return { dt: bufNew(16384), ev: bufNew(8192), chk: [], steps: 0, last: 0, mc: MOVE_NONE, bits: 0, hint: 0, marks: [],
    opts: Object.assign({ seed: G.seed0, diff: G.diff, roster: opts.roster || HERO_KEYS.length, kit: G.kit }, G.kit >= 36 ? { map: G.map } : null, { player: Object.assign({ hero: opts.player.hero, spell: opts.player.spell, skin: opts.player.skin | 0, role: opts.player.role | 0 }, POS_KEYS.includes(opts.player.pos) ? { pos: opts.player.pos } : null) }, opts.mode === 'duel' ? { mode: 'duel', foe: opts.foe ? { hero: opts.foe.hero, role: opts.foe.role | 0 } : null } : null, opts.mode === 'brawl' ? { mode: 'brawl' } : null, opts.mode === 'defense' ? { mode: 'defense' } : null) };
}
function recEv(R, k) { bufVar(R.ev, R.steps - R.last); R.last = R.steps; bufPut(R.ev, k); }
function recMark(R, o) {       // what the timeline of a recording shows
  if (o.t === 'kill') { const v = G.heroes.find(h => h.id === o.victim); R.marks.push({ t: G.t, k: 'kill', team: v ? 1 - v.team : 0, by: o.killer || 0, on: o.victim }); }
  else if (o.t === 'turret') R.marks.push({ t: G.t, k: 'turret', team: 1 - o.team });
  else if (o.t === 'epic') R.marks.push({ t: G.t, k: o.which, team: o.team });
}
function inputBits(I) { return (I.atk ? 1 : 0) | (I.fresh ? 2 : 0) | ((I.atkMode & 3) << 2) | (I.tgtHint ? 16 : 0); }
/* one step of the live match, du/7200 seconds long */
function tick(du) {
  const R = G.over ? null : G.rec, I = G.input, mc = moveCode(I); moveSet(I, mc);       // (a match that is over does not move: nothing more is written down)
  if (R) {
    const bits = inputBits(I), hint = I.tgtHint ? I.tgtHint.id : 0;
    if (mc !== R.mc || bits !== R.bits || hint !== R.hint) { recEv(R, A_INPUT); bufPut(R.ev, mc & 255); bufPut(R.ev, mc >> 8); bufPut(R.ev, bits); if (hint) bufVar(R.ev, hint); }
    bufPut(R.dt, du);
  }
  step(du / DT_Q);
  if (R) { R.steps++; R.mc = mc; R.bits = inputBits(I); R.hint = I.tgtHint ? I.tgtHint.id : 0; if ((R.steps & 255) === 0) R.chk.push(simHash()); }
}
/* whatever the player does to the match: cast (skill, x, y), heal, use the item, learn a skill, recall, buy (item key), sell (slot) */
function act(k, a, b, c) {
  const me = G.player; if (!me) return false;
  if (G.pb && !G.pb.doing) return false;       // a recording is played back, not played with: only what it holds is done
  if (k === A_CAST) { b = Math.fround(+b || 0); c = Math.fround(+c || 0); }       // aimed where the recording will say it was aimed
  if (G.net) return netAct(me, k, a, b, c);       // a networked match: the press is sent, and done on every machine at the same step
  const R = G.rec;
  if (R) { recEv(R, k); if (k === A_CAST) { bufPut(R.ev, a); bufF32(R.ev, b); bufF32(R.ev, c); } else if (k === A_LEVEL || k === A_SELL) bufPut(R.ev, a); else if (k === A_BUY) bufPut(R.ev, ITEM_KEYS.indexOf(a)); }
  return actFor(me, k, a, b, c);
}
function actFor(h, k, a, b, c) {
  switch (k) {
    case A_CAST: return castSkill(h, a, b, c);
    case A_MEND: return castMend(h);
    case A_ITEM: return useItem(h);
    case A_LEVEL: return levelSkill(h, a);
    case A_RECALL: return startRecall(h);
    case A_BUY: return buyItem(h, a);
    case A_SELL: return sellItem(h, a);
    case A_MOOD: return toggleMood(h);
  }
  return false;
}
/* ---------------- a networked match ----------------
   Every machine runs the whole match, bots and all, and they stay together because each gives every seat the same frame at the same
   turn and takes the same steps (NET_STEPS of NET_DU/7200 s to a turn, 15 turns a second). A frame is what one player held and
   pressed in one turn: { mc: where the stick pointed (moveCode), bits: what was held (inputBits), hint: the unit singled out, acts:
   [[k, a, b, c], ...] the presses, as act() takes them }. What a player does is not done at once: it is put in the frame for a turn
   a few turns ahead (the net layer's business), by which time every machine has it. G.net: me (the seat at this machine), turn
   (the next turn to play), out (presses waiting for the next frame), hold (kinds of press not taken again until the last has been
   done: buying twice because the first has not shown yet). */
const NET_DU = 240, NET_STEPS = 2, NET_HOLD = { [A_BUY]: 1, [A_SELL]: 1, [A_LEVEL]: 1 };
/* A match between players does not begin at once: for its first NET_PRE steps (seven seconds of them) nothing happens in it and
   nothing anyone presses is done (G.pre counts them down, in step). Those are the seconds every machine shows the two sides to
   its player (the ui's loadShow) and gets the battlefield ready, and because they are steps of the match like any other, taken
   turn by turn, the match then begins at the same moment for everyone, with all of its time still ahead of it. */
const NET_PRE = 210;
function actCan(h, k, a, b, c) {       // would this go through if it were done now? (so that a press is answered at once: it is done a moment later)
  switch (k) {
    case A_CAST: { if (h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.disp || (h.gw && !(a === skAt(h, 0) && recastOf(h, a))) || G.over) return false; const sp = a === 3; if (sp) return !(h.spellCd > 0); if (!(h.sk[a] >= 1)) return false; if (recastOf(h, a)) return true; if (chainHold(h, a) || h.cds[a] > 0 || (a === 2 && h.st && h.st.used)) return false; const s = skDef(h, a); if (h.mp < skillCost(s, skLv(h, a))) return false; return !(s.needs && b != null && !s.needs(h, b, c)); }       // (needs: a skill that is nothing without somebody to go for)
    case A_MEND: return !(h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.gw || h.healCd > 0 || G.over || (h.hp >= h.maxHp - 1 && h.mp >= h.maxMp - 1));
    case A_ITEM: return itemReady(h);
    case A_LEVEL: return canLevel(h, a);
    case A_RECALL: return !(G.brawl || h.dead || h.reviveT > 0 || h.stunT > 0 || h.tauntT > 0 || h.dash || h.leap || h.gw);
    case A_BUY: return canBuy(h, a);
    case A_SELL: return !!h.items[a];
    case A_MOOD: return canMood(h);
  }
  return false;
}
function netAct(me, k, a, b, c) {
  const N = G.net; if (N.gone || G.over || G.pre > 0 || !me.isPlayer || N.out.length >= 12 || !actCan(me, k, a, b, c) || (NET_HOLD[k] && N.hold[k])) return false;
  if (NET_HOLD[k]) N.hold[k] = true; N.out.push(k === A_CAST ? [k, a, b, c] : [k, a]); if (k === A_CAST) N.cast = { i: a }; return true;       // (cast: for the view, which has the hero begin the movement at once: netFeel)
}
/* the frames of one turn, done to the match: frames[seat], or null for a seat with nothing new (a hero whose player has gone is a bot by then) */
function netApply(frames) {
  const N = G.net, H = G.humans;
  for (let s = 0; s < H.length; s++) {
    const h = H[s], f = frames[s]; if (!h || !h.isPlayer || !f) continue;
    const I = h.inp; moveSet(I, f.mc); I.atk = !!(f.bits & 1); I.fresh = !!(f.bits & 2); I.atkMode = (f.bits >> 2) & 3; I.tgtHint = f.bits & 16 ? unitById(f.hint) : null;
    for (const q of f.acts) { if (!(G.pre > 0)) actFor(h, q[0], q[1], q[2], q[3]); if (s === N.me && NET_HOLD[q[0]]) N.hold[q[0]] = false; }       // (nothing is done before the match has begun)
  }
  N.turn++;
}
/* a seat whose player has gone: a bot takes the hero over, on every machine at the same turn */
function netGone(seat) {
  const h = G.humans[seat]; if (!h || !h.isPlayer) return;
  h.isPlayer = false; h.inp = null; h.left = true; if (!G.wd && h.spell === 'retribution' && h.pos !== 'jungle') h.spell = h.def.spell === 'retribution' ? 'execute' : h.def.spell;
  aiInit(h, h.pos, h.botDiff == null ? 1 : h.botDiff); if (seat === G.net.me) G.net.gone = true;
  ev({ t: 'left', id: h.id, seat });
}
/* the recording so far, as something that can be kept and played; the match goes on being recorded */
function recTake() {
  const R = G.rec; if (!R) return null;
  return { v: REC_V, sim: SIM_NAME, opts: R.opts, steps: R.steps, t: G.t, dt: R.dt.a.slice(0, R.steps), ev: R.ev.a.slice(0, R.ev.n), chk: Uint32Array.from(R.chk), marks: R.marks.slice(), over: G.over, winner: G.winner };
}
function pbOpen(rec) {       // the same match from the start, with the recording in the player's place
  newGame({ seed: rec.opts.seed, diff: rec.opts.diff, player: rec.opts.player, roster: rec.opts.roster || ROSTER_0, kit: rec.opts.kit || KIT_0, map: rec.opts.map, mode: rec.opts.mode, foe: rec.opts.foe || undefined, fx: true });       // (a recording that does not say how many heroes there were is from when there were ROSTER_0)
  G.pb = { rec, i: 0, e: 0, next: -1, at: 0, desync: -1, did: null, doing: false }; pbNext(G.pb);
  return G;
}
function pbVar(P) { const a = P.rec.ev; let v = 0, m = 1, b; do { b = a[P.e++]; v += (b & 127) * m; m *= 128; } while (b & 128); return v; }
function pbNext(P) { if (P.e >= P.rec.ev.length) { P.next = -1; return; } P.at += pbVar(P); P.next = P.at; }
function unitById(id) { for (const u of G.units) if (u.id === id) return u; for (const u of G.turrets) if (u.id === id) return u; for (const u of G.crystals) if (u.id === id) return u; return null; }
function pbEvent(P) {       // the event at the read position, done to the match
  const a = P.rec.ev, k = a[P.e++], I = G.input; P.doing = true;
  if (k === A_INPUT) { const mc = a[P.e] | (a[P.e + 1] << 8), bits = a[P.e + 2]; P.e += 3; moveSet(I, mc); I.atk = !!(bits & 1); I.fresh = !!(bits & 2); I.atkMode = (bits >> 2) & 3; I.tgtHint = bits & 16 ? unitById(pbVar(P)) : null; }
  else if (k === A_CAST) { const i = a[P.e++]; _cvB[0] = a[P.e]; _cvB[1] = a[P.e + 1]; _cvB[2] = a[P.e + 2]; _cvB[3] = a[P.e + 3]; const x = _cvF[0]; _cvB[0] = a[P.e + 4]; _cvB[1] = a[P.e + 5]; _cvB[2] = a[P.e + 6]; _cvB[3] = a[P.e + 7]; const y = _cvF[0]; P.e += 8; const ok = act(A_CAST, i, x, y); P.did = { k, a: i, ok, t: G.t }; }
  else if (k === A_LEVEL || k === A_SELL) { const i = a[P.e++], ok = act(k, i); P.did = { k, a: i, ok, t: G.t }; }
  else if (k === A_BUY) { const key = ITEM_KEYS[a[P.e++]], ok = act(k, key); P.did = { k, a: key, ok, t: G.t }; }
  else { const ok = act(k); P.did = { k, a: 0, ok, t: G.t }; }
  P.doing = false; pbNext(P);
}
/* one recorded step; false once the recording has run out (or the match in it is over) */
function pbStep() {
  const P = G.pb, r = P.rec; if (G.over) return false;
  if (P.i >= r.steps) return false;
  while (P.next === P.i) pbEvent(P);
  step(r.dt[P.i] / DT_Q); P.i++;
  if (P.i >= r.steps) while (P.next === P.i) pbEvent(P);       // (so the match ends as it was left)
  if ((P.i & 255) === 0) { const n = (P.i >> 8) - 1; if (n < r.chk.length && r.chk[n] !== simHash() && P.desync < 0) P.desync = P.i; }
  return true;
}
