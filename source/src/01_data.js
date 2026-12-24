'use strict';
/* ============================================================
   SHARDFALL ARENA — data: constants, items, spells, heroes
   ============================================================ */
const W = 6912;                       // world is W x W units
const BLUE = 0, RED = 1, NEUTRAL = 2;
const TAU = Math.PI * 2;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
/* The length of (x, y). This is Math.hypot of two numbers written out, step for step as the browser this game was made on works it
   out (both scaled by the larger, squared, added, rooted, scaled back), so it gives the same answer there to the last bit, gives that
   same answer in every other browser as well (which matters to a recorded match played again), and takes a tenth of the time. */
function hyp(x, y) {
  x = Math.abs(x); y = Math.abs(y);
  let m = 0; if (x > m) m = x; if (y > m) m = y;
  if (m === Infinity) return Infinity; if (x !== x || y !== y) return NaN; if (m === 0) return 0;
  const a = x / m, b = y / m;
  return Math.sqrt(a * a + b * b) * m;
}
/* Sines, cosines and angles worked out in plain arithmetic (the fdlibm way: the argument brought to within an eighth of a turn, then
   a polynomial), so that every browser gets the same answer to the last bit. A browser's own Math.sin may round the last place
   differently from another engine's: nothing to a match played alone, everything to one that two machines must each play out and
   arrive at the same place. A networked match uses these (mathSet(true)); every other match uses the browser's own, as it always did,
   so what was recorded before plays as it was. The sim calls fsin, fcos and fatan2, which are the one or the other. */
const _S1 = -1.66666666666666324348e-01, _S2 = 8.33333333332248946124e-03, _S3 = -1.98412698298579493134e-04, _S4 = 2.75573137070700676789e-06, _S5 = -2.50507602534068634195e-08, _S6 = 1.58969099521155010221e-10;
const _C1 = 4.16666666666666019037e-02, _C2 = -1.38888888888741095749e-03, _C3 = 2.48015872894767294178e-05, _C4 = -2.75573143513906633035e-07, _C5 = 2.08757232129817482790e-09, _C6 = -1.13596475577881948265e-11;
const _INVPIO2 = 6.36619772367581382433e-01, _PIO2_1 = 1.57079632673412561417e+00, _PIO2_1T = 6.07710050650619224932e-11, _PIO2_2 = 6.07710050630396597660e-11, _PIO2_2T = 2.02226624879595063154e-21;
const _ATHI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00], _ATLO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const _AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
const _PI_HI = 3.1415926535897931160e+00, _PI_LO = 1.2246467991473531772e-16;
let _ry0 = 0, _ry1 = 0;
function _ksin(x, y, iy) { const z = x * x, v = z * x, r = _S2 + z * (_S3 + z * (_S4 + z * (_S5 + z * _S6))); return iy ? x - ((z * (0.5 * y - v * r) - y) - v * _S1) : x + v * (_S1 + z * r); }
function _kcos(x, y) { const z = x * x, r = z * (_C1 + z * (_C2 + z * (_C3 + z * (_C4 + z * (_C5 + z * _C6))))), ax = x < 0 ? -x : x; if (ax < 0.3) return 1 - (0.5 * z - (z * r - x * y)); const qx = ax > 0.78125 ? 0.28125 : ax * 0.25, hz = 0.5 * z - qx; return (1 - qx) - (hz - (z * r - x * y)); }
function _rem(x) {       // x = n quarter turns + _ry0 + _ry1, the remainder within an eighth of a turn; returns n
  let ax = x < 0 ? -x : x; if (ax > 8e5) ax -= TAU * Math.floor(ax / TAU);       // (further than the sim ever asks: whole turns off first)
  const n = Math.round(ax * _INVPIO2), t = ax - n * _PIO2_1; let w = n * _PIO2_2; const r = t - w; w = n * _PIO2_2T - ((t - r) - w);
  const y0 = r - w, y1 = (r - y0) - w; if (x < 0) { _ry0 = -y0; _ry1 = -y1; return -n; } _ry0 = y0; _ry1 = y1; return n;
}
function dsin(x) {
  if (x !== x || x === Infinity || x === -Infinity) return NaN; const ax = x < 0 ? -x : x;
  if (ax <= 0.7853981633974483) return ax < 7.450580596923828e-9 ? x : _ksin(x, 0, 0);
  switch (_rem(x) & 3) { case 0: return _ksin(_ry0, _ry1, 1); case 1: return _kcos(_ry0, _ry1); case 2: return -_ksin(_ry0, _ry1, 1); default: return -_kcos(_ry0, _ry1); }
}
function dcos(x) {
  if (x !== x || x === Infinity || x === -Infinity) return NaN; const ax = x < 0 ? -x : x;
  if (ax <= 0.7853981633974483) return ax < 7.450580596923828e-9 ? 1 : _kcos(x, 0);
  switch (_rem(x) & 3) { case 0: return _kcos(_ry0, _ry1); case 1: return -_ksin(_ry0, _ry1, 1); case 2: return -_kcos(_ry0, _ry1); default: return _ksin(_ry0, _ry1, 1); }
}
function _atan(x) {       // x >= 0
  if (x >= 7.378697629483821e19) return _ATHI[3] + _ATLO[3];
  let id = -1;
  if (x < 0.4375) { if (x < 1.862645149230957e-9) return x; }
  else if (x < 1.1875) { if (x < 0.6875) { id = 0; x = (2 * x - 1) / (2 + x); } else { id = 1; x = (x - 1) / (x + 1); } }
  else if (x < 2.4375) { id = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { id = 3; x = -1 / x; }
  const z = x * x, w = z * z, s1 = z * (_AT[0] + w * (_AT[2] + w * (_AT[4] + w * (_AT[6] + w * (_AT[8] + w * _AT[10]))))), s2 = w * (_AT[1] + w * (_AT[3] + w * (_AT[5] + w * (_AT[7] + w * _AT[9]))));
  return id < 0 ? x - x * (s1 + s2) : _ATHI[id] - ((x * (s1 + s2) - _ATLO[id]) - x);
}
function datan2(y, x) {
  if (x !== x || y !== y) return NaN;
  const ny = y < 0 || (y === 0 && 1 / y < 0), nx = x < 0 || (x === 0 && 1 / x < 0);
  if (y === 0) return nx ? (ny ? -_PI_HI : _PI_HI) : y;
  if (x === 0) return ny ? -_ATHI[3] : _ATHI[3];
  const ix = x === Infinity || x === -Infinity, iy = y === Infinity || y === -Infinity;
  if (ix) { const z = iy ? (nx ? 3 * _ATHI[1] : _ATHI[1]) : (nx ? _PI_HI : 0); return ny ? -z : z; }
  if (iy) return ny ? -_ATHI[3] : _ATHI[3];
  const q = (ny ? -y : y) / (nx ? -x : x);
  if (q > 1.152921504606847e18) { const z = _ATHI[3] + 0.5 * _PI_LO; return ny ? -z : z; }       // straight up or straight down, whichever side x is on
  const z = nx && q < 8.673617379884035e-19 ? 0 : _atan(q);
  return nx ? (ny ? (z - _PI_LO) - _PI_HI : _PI_HI - (z - _PI_LO)) : (ny ? -z : z);
}
let fsin = Math.sin, fcos = Math.cos, fatan2 = Math.atan2, _mathDet = false;
function mathSet(det) { det = !!det; if (det === _mathDet) return; _mathDet = det; if (det) { fsin = dsin; fcos = dcos; fatan2 = datan2; } else { fsin = Math.sin; fcos = Math.cos; fatan2 = Math.atan2; } }
const dist = (a, b) => hyp(a.x - b.x, a.y - b.y);
const dist2 = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; };
const L = (lv, base, per) => base + per * (lv - 1);
const R = n => Math.round(n);

/* ---------------- items ---------------- */
/* Items come in two tiers. Parts are cheap and plain; a complete item is forged from the parts listed in `from` plus a fee, so its
   price drops by whatever parts the buyer already holds, and those parts are used up (their slots come free). */
const ITEMS = {
  // parts
  edge:        { name: 'Iron Edge',       cat: 'Attack',  cost: 320, ad: 14, part: true, ic: 'dagger', c: '#d9c2a8' },
  greatblade:  { name: 'Steel Greatblade', cat: 'Attack', cost: 680, ad: 30, part: true, ic: 'sword', c: '#d9c2a8' },
  lightdagger: { name: 'Light Dagger',    cat: 'Attack',  cost: 300, as: 12, part: true, ic: 'dagger', c: '#b8f06a' },
  hawkcharm:   { name: 'Hawk Charm',      cat: 'Attack',  cost: 380, crit: 8, part: true, ic: 'target', c: '#ffcf5c' },
  bloodvial:   { name: 'Blood Vial',      cat: 'Attack',  cost: 420, ad: 8, ls: 5, part: true, ic: 'vial', c: '#ff5d7a' },
  barbtip:     { name: 'Barbed Tip',      cat: 'Attack',  cost: 400, ppen: 8, part: true, ic: 'spear', c: '#ffa35c' },
  tome:        { name: 'Apprentice Tome', cat: 'Magic',   cost: 320, ap: 20, part: true, ic: 'book', c: '#9fb8ff' },
  wand:        { name: 'Spark Wand',      cat: 'Magic',   cost: 700, ap: 42, part: true, ic: 'staff', c: '#9fb8ff' },
  manashard:   { name: 'Mana Shard',      cat: 'Magic',   cost: 280, mp: 250, part: true, ic: 'gem', c: '#7aa8ff' },
  hexcharm:    { name: 'Hex Charm',       cat: 'Magic',   cost: 380, mpen: 8, part: true, ic: 'orb', c: '#d07aff' },
  hourglass:   { name: 'Sand Glass',      cat: 'Magic',   cost: 380, cdr: 5, part: true, ic: 'hourglass', c: '#f2c14e' },
  vest:        { name: 'Leather Vest',    cat: 'Defense', cost: 280, armor: 16, part: true, ic: 'armor', c: '#b08a5a' },
  chainmail:   { name: 'Chain Mail',      cat: 'Defense', cost: 600, armor: 32, part: true, ic: 'armor', c: '#c9d0d5' },
  wovencloak:  { name: 'Woven Cloak',     cat: 'Defense', cost: 280, mr: 16, part: true, ic: 'cloak', c: '#8fc8bf' },
  runemantle:  { name: 'Rune Mantle',     cat: 'Defense', cost: 600, mr: 32, part: true, ic: 'cloak', c: '#b9a8ff' },
  vitalstone:  { name: 'Vital Stone',     cat: 'Defense', cost: 320, hp: 230, part: true, ic: 'heart', c: '#ff9a8a' },
  giantbelt:   { name: "Giant's Belt",    cat: 'Defense', cost: 640, hp: 480, part: true, ic: 'heart', c: '#ff6a6a' },
  wornboots:   { name: 'Worn Boots',      cat: 'Boots',   cost: 300, ms: 25, boots: true, part: true, ic: 'boot', c: '#b08a5a' },
  // attack
  warblade:    { name: 'Warblade',        cat: 'Attack',  cost: 1850, ad: 65, cdr: 10, ic: 'sword', c: '#ff8a5c', from: ['greatblade', 'edge', 'hourglass'] },
  reaver:      { name: "Reaver's Edge",   cat: 'Attack',  cost: 2100, ad: 70, crit: 25, ic: 'sword', c: '#ffcf5c', from: ['greatblade', 'hawkcharm', 'hawkcharm'] },
  galebow:     { name: 'Gale Bow',        cat: 'Attack',  cost: 1950, ad: 25, as: 35, crit: 20, ic: 'bow', c: '#8be0c0', from: ['lightdagger', 'lightdagger', 'hawkcharm'] },
  fang:        { name: 'Vampiric Fang',   cat: 'Attack',  cost: 1900, ad: 55, ls: 18, ic: 'fang', c: '#ff5d7a', from: ['greatblade', 'bloodvial', 'edge'] },
  sunder:      { name: 'Sunder Axe',      cat: 'Attack',  cost: 2000, ad: 55, hp: 450, ppen: 25, ic: 'axe', c: '#ffa35c', from: ['greatblade', 'vitalstone', 'barbtip'] },
  giantslayer: { name: 'Giantslayer',     cat: 'Attack',  cost: 2000, ad: 55, ppenP: 35, ic: 'spear', c: '#e8e0c8', from: ['greatblade', 'barbtip', 'edge'] },
  quickblade:  { name: 'Twin Fangs',      cat: 'Attack',  cost: 1850, ad: 30, as: 45, ms: 15, ic: 'dagger', c: '#b8f06a', from: ['greatblade', 'lightdagger', 'lightdagger'] },
  // magic
  scepter:     { name: 'Arcane Scepter',  cat: 'Magic',   cost: 1800, ap: 75, mp: 400, cdr: 10, ic: 'staff', c: '#7aa8ff', from: ['wand', 'manashard', 'hourglass'] },
  stormorb:    { name: 'Stormcaller Orb', cat: 'Magic',   cost: 2150, ap: 100, mpen: 15, ic: 'orb', c: '#b98cff', from: ['wand', 'tome', 'hexcharm'] },
  voidcrystal: { name: 'Void Crystal',    cat: 'Magic',   cost: 2000, ap: 70, mpenP: 35, ic: 'gem', c: '#d07aff', from: ['wand', 'tome', 'hexcharm'] },
  soultome:    { name: 'Soul Tome',       cat: 'Magic',   cost: 1900, ap: 65, sv: 18, hp: 300, ic: 'book', c: '#ff7ab8', from: ['wand', 'tome', 'vitalstone'] },
  frostdiadem: { name: 'Frost Diadem',    cat: 'Magic',   cost: 1950, ap: 65, hp: 500, cdr: 5, ic: 'crown', c: '#8fe6ff', from: ['wand', 'vitalstone', 'hourglass'] },
  zenith:      { name: 'Zenith Staff',    cat: 'Magic',   cost: 2450, ap: 130, ic: 'staff', c: '#ffd76a', from: ['wand', 'wand', 'tome'] },
  // defense
  ironbark:    { name: 'Ironbark Plate',  cat: 'Defense', cost: 1850, armor: 60, hp: 550, ic: 'armor', c: '#c9a26a', from: ['chainmail', 'vest', 'vitalstone'] },
  spellward:   { name: 'Spellward Cloak', cat: 'Defense', cost: 1850, mr: 60, hp: 550, hpRegen: 10, ic: 'cloak', c: '#7ad0c4', from: ['runemantle', 'wovencloak', 'vitalstone'] },
  titan:       { name: "Titan's Heart",   cat: 'Defense', cost: 2000, hp: 1300, hpRegen: 25, ic: 'heart', c: '#ff6a6a', from: ['giantbelt', 'giantbelt', 'vitalstone'] },
  bastion:     { name: 'Bastion Shield',  cat: 'Defense', cost: 2100, armor: 35, mr: 35, hp: 400, cdr: 10, ic: 'shield', c: '#9db8d8', from: ['chainmail', 'runemantle', 'hourglass'] },
  totem:       { name: 'Ironwill Totem',  cat: 'Defense', cost: 2250, ad: 30, hp: 720, ic: 'totem', c: '#c4b5ff', from: ['giantbelt', 'greatblade', 'vitalstone'] },
  // boots (one pair only)
  swift:       { name: 'Swift Boots',     cat: 'Boots',   cost: 700, ms: 60, boots: true, ic: 'boot', c: '#f2c14e', from: ['wornboots'] },
  greaves:     { name: 'Iron Greaves',    cat: 'Boots',   cost: 900, ms: 40, armor: 25, boots: true, ic: 'boot', c: '#c9a26a', from: ['wornboots', 'vest'] },
  treads:      { name: 'Arcane Treads',   cat: 'Boots',   cost: 900, ms: 40, mpen: 15, boots: true, ic: 'boot', c: '#b98cff', from: ['wornboots', 'hexcharm'] },
  wardboots:   { name: 'Warded Boots',    cat: 'Boots',   cost: 900, ms: 40, mr: 25, boots: true, ic: 'boot', c: '#7ad0c4', from: ['wornboots', 'wovencloak'] },
  // added since: each new item goes at the end of this list, whatever its kind, because a recorded match knows the items by their place in it
  victorglass: { name: "Victor's Hourglass", cat: 'Magic', cost: 2050, ap: 65, mp: 300, cdr: 15, ic: 'hourturn', c: '#ffd76a', from: ['wand', 'hourglass', 'hourglass'] },
  squallsong:  { name: 'Squallsong',       cat: 'Attack', cost: 1900, as: 40, ms: 20, crit: 10, ic: 'fan', c: '#8fe6d8', from: ['lightdagger', 'lightdagger', 'hawkcharm'] },
  dawnshard:   { name: 'Dawnshard Blade',  cat: 'Attack', cost: 1950, ad: 40, as: 20, ls: 10, ic: 'comet', c: '#ff9ab0', from: ['greatblade', 'bloodvial', 'lightdagger'] },
  ruinblade:   { name: 'Blade of Ruin',    cat: 'Attack', cost: 2950, ad: 120, ms: 12, ic: 'ruin', c: '#d0425a', from: ['greatblade', 'greatblade', 'edge'] },
  wellspring:  { name: 'Wellspring Charm', cat: 'Magic',  cost: 1850, ap: 50, hp: 250, cdr: 20, ic: 'charm', c: '#7fe0d0', from: ['wand', 'vitalstone', 'hourglass'] },
  bulwark:     { name: 'Hollowheart Bulwark', cat: 'Defense', cost: 2000, armor: 40, mr: 40, ms: 12, ic: 'bulwark', c: '#b7a0e8', from: ['chainmail', 'runemantle'] },
  glaive:      { name: 'Sawtooth Glaive',  cat: 'Attack', cost: 2000, ad: 55, as: 20, ic: 'glaive', c: '#e8848f', from: ['greatblade', 'lightdagger', 'edge'] },
  cinderbrand: { name: 'Cinderbrand',      cat: 'Magic',  cost: 2050, ap: 65, hp: 300, ms: 12, ic: 'brand', c: '#ff9a4a', from: ['wand', 'vitalstone', 'tome'] },
  hauberk:     { name: 'Leaden Hauberk',   cat: 'Defense', cost: 2100, hp: 900, armor: 40, ic: 'hauberk', c: '#a9b6c6', from: ['giantbelt', 'chainmail', 'vitalstone'] },
};
/* The four items of KIT_V 24. Squallsong: between SQUALL_CD0 and SQUALL_CD1 seconds from one squall to the next (STEP sooner for
   each basic attack), what a squall deals, how far from its target it reaches and how many it strikes. Dawnshard Blade (Last Stand):
   left under LAST_AT of his health, a shield, LAST_DEF armour and magic resist and some speed for LAST_T, once every LAST_CD. Blade of
   Ruin: RUIN_K more Attack for RUIN_T after hurting somebody under RUIN_AT of their health. Wellspring Charm: WELL_MP of his mana
   back every WELL_T, and a higher ceiling on cooldown reduction (WELL_CAP against CDR_CAP). */
const SQUALL_CD0 = 5, SQUALL_CD1 = 2, SQUALL_STEP = 0.2, SQUALL_R = 330, SQUALL_N = 3, SQUALL_MS = 1.05;
function squallDmg(h) { return 110 + 14 * h.level; }
const LAST_AT = 0.3, LAST_T = 3, LAST_CD = 60, LAST_DEF = 25, LAST_MS = 1.15;
function lastShield(h) { return 380 + 60 * h.level; }
const RUIN_AT = 0.5, RUIN_K = 0.25, RUIN_T = 2;
const WELL_T = 10, WELL_MP = 0.15, WELL_CAP = 0.45, CDR_CAP = 0.4;
const GLASS_K = 0.3;       // Victor's Hourglass: the share of what is left of the ultimate's cooldown that a kill or an assist takes off
/* The four items of KIT_V 27, which a side takes against healing, shields and quick hands. Withered: what mends a hero mends WITHER_K
   as much and a shield on it is worth WITHER_K as much, for WITHER_T after a blow from the Sawtooth Glaive's or the Cinderbrand's
   bearer, and for as long as it stands within WITHER_R of the Hollowheart Bulwark's (and WITHER_STAY after). Close Ranks: RANKS_DEF
   armour and resist for each enemy hero that near, RANKS_MAX of them at the most. Topple: TOPPLE_K more damage to an enemy hero who
   carries more health from items. Sear: SEAR_PCT of its max health a second for SEAR_T, every SEAR_TICK (SEAR_CAP a second at the
   most to anything but a hero). Leaden Blows: LEAD_K of his attack speed, and of the fastest he may attack, for LEAD_T. Rally: left
   under RALLY_AT of his health, RALLY_PCT of it back in RALLY_N parts over RALLY_T, once every RALLY_CD. */
const WITHER_K = 0.6, WITHER_T = 3, WITHER_R = 500, WITHER_STAY = 1;
const RANKS_DEF = 8, RANKS_MAX = 5, TOPPLE_K = 0.08;
const SEAR_PCT = 0.01, SEAR_T = 3, SEAR_TICK = 0.5, SEAR_CAP = 60;
const LEAD_K = 0.8, LEAD_T = 2, RALLY_AT = 0.3, RALLY_PCT = 0.2, RALLY_T = 2, RALLY_N = 4, RALLY_CD = 60;
const WITHER_TXT = `what heals it heals ${Math.round((1 - WITHER_K) * 100)}% less and its shields are ${Math.round((1 - WITHER_K) * 100)}% weaker`;
for (const k in ITEMS) { const it = ITEMS[k]; if (it.from) { it.fee = it.cost - it.from.reduce((s, c) => s + ITEMS[c].cost, 0); for (const c of it.from) (ITEMS[c].into || (ITEMS[c].into = [])).includes(k) || ITEMS[c].into.push(k); } }
const ITEM_PASSIVE = {
  reaver: 'Critical hits deal 220% damage instead of 185%.',
  galebow: 'Basic attacks deal 30 (+4 per level) bonus magic damage.',
  giantslayer: 'Deal 10% more damage to enemies with more max HP than you.',
  quickblade: 'Every fourth basic attack strikes twice.',
  scepter: 'Regenerate an extra 1% of your max mana every second.',
  stormorb: 'Skills deal 10% more damage to enemies above 70% HP.',
  frostdiadem: 'Your skills slow enemies by 20% for 1.5s.',
  zenith: 'Increases your total Magic Power by 20%.',
  ironbark: 'Returns 20% of basic attack damage you take to the attacker as magic damage.',
  spellward: 'When an enemy hero hits you with a skill, gain a shield of 250 (+10% max HP) for 3s. 18s cooldown.',
  titan: 'Out of combat for 5s, regenerate 1.5% of max HP every second.',
  bastion: 'Second Wind: lethal damage instead makes you untouchable for 2s, then you return with 18% HP. 150s cooldown.',
  wardboots: 'Stuns, roots and taunts on you end 25% sooner.',
  victorglass: `Turn of the Glass: a kill or an assist takes ${Math.round(GLASS_K * 100)}% off what is left of your ultimate's cooldown.`,
  squallsong: `Squall: every ${SQUALL_CD0}s, and ${SQUALL_STEP}s sooner for each basic attack you make (${SQUALL_CD1}s at the least), your next basic attack lets a squall loose: its target and up to ${SQUALL_N - 1} more enemies near it take 110 (+14 per level) magic damage, which can strike critically. Minions take double. Each squall quickens you by ${Math.round((SQUALL_MS - 1) * 100)}% for 2s.`,
  dawnshard: `Last Stand: when a blow leaves you under ${Math.round(LAST_AT * 100)}% of your health you gain a shield of 380 (+60 per level), ${LAST_DEF} Armor and Magic Resist and ${Math.round((LAST_MS - 1) * 100)}% Move Speed for ${LAST_T}s. ${LAST_CD}s cooldown.`,
  ruinblade: `Ruin: damaging an enemy who is under ${Math.round(RUIN_AT * 100)}% of their health gives you ${Math.round(RUIN_K * 100)}% more Attack for ${RUIN_T}s. A basic attack that sets it off already strikes with it.`,
  wellspring: `Wellspring: every ${WELL_T}s you regain ${Math.round(WELL_MP * 100)}% of your max mana, and your Cooldown Reduction can reach ${Math.round(WELL_CAP * 100)}% instead of ${Math.round(CDR_CAP * 100)}%.`,
  bulwark: `Hollow: an enemy hero inside the ring round you is withered: ${WITHER_TXT}, until ${WITHER_STAY}s after it has left the ring. Close Ranks: +${RANKS_DEF} Armor and Magic Resist for each enemy hero in the ring, up to +${RANKS_DEF * RANKS_MAX}.`,
  glaive: `Sawtooth: a hero you damage is withered for ${WITHER_T}s: ${WITHER_TXT}. Topple: ${Math.round(TOPPLE_K * 100)}% more damage to enemy heroes who carry more health from items than you do.`,
  cinderbrand: `Sear: the magic damage of your skills sets what it hurts alight for ${SEAR_T}s: ${SEAR_PCT * 100}% of its max health as magic damage every second (${SEAR_CAP} a second at the most to anything but a hero). A hero you damage is withered for ${WITHER_T}s: ${WITHER_TXT}.`,
  hauberk: `Leaden Blows: an enemy hero who damages you attacks ${Math.round((1 - LEAD_K) * 100)}% slower for ${LEAD_T}s, and the fastest he can attack is ${Math.round((1 - LEAD_K) * 100)}% lower. Rally: when a blow leaves you under ${Math.round(RALLY_AT * 100)}% of your health you regain ${Math.round(RALLY_PCT * 100)}% of your max health over ${RALLY_T}s. ${RALLY_CD}s cooldown.`,
};
for (const k in ITEM_PASSIVE) ITEMS[k].p = ITEM_PASSIVE[k];
/* An item with `act` is pressed, not just carried: it gets a button of its own beside the skills, and a cooldown that no stat
   shortens. dur: how long each use lasts, the first, the second, ... (the last entry from then on). */
const ITEM_ACTIVE = {
  totem: { name: 'Unshaken', cd: 90, dur: [6, 5, 4], mres: 0.6, c: '#c4b5ff',
    desc: "Clears every slow, root, tether and mark on you. For 6s nothing can stun, root, slow, pull, taunt, tether or mark you, and magic damage you take is cut by 60%. Two things go through it all the same: the stun of Zephyr's Tempest Beam and the taunt of Hesta's Brazen Call. Each use lasts 1s less than the one before, down to 4s. It cannot be pressed while you are stunned or taunted.",
    fn(h, A, dur) {
      let n = 0; const keep = []; for (const b of h.buffs) { if (b.msMul && b.msMul < 1) n++; else keep.push(b); } h.buffs = keep;
      if (h.rootT > 0) { h.rootT = 0; n++; } if (h.tie && h.tie.until > G.t) { h.tie = null; n++; } if (h.km && h.km.until > G.t) { h.km.until = 0; n++; } if (h.om && h.om.until > G.t) { h.om.until = 0; n++; }
      addBuff(h, { k: 'unshaken', t: dur, dur, immune: true, mres: A.mres, shell: A.c });
      fx('totem', h.x, h.y, { id: h.id, c: A.c, n, dur }); sfx('guard', h.x, h.y); sfx('ult', h.x, h.y);
    } },
};
for (const k in ITEM_ACTIVE) ITEMS[k].act = ITEM_ACTIVE[k];
const STAT_LABEL = {
  ad: ['Attack', ''], ap: ['Magic Power', ''], hp: ['HP', ''], mp: ['Mana', ''], armor: ['Armor', ''], mr: ['Magic Resist', ''],
  as: ['Attack Speed', '%'], crit: ['Crit Chance', '%'], ls: ['Lifesteal', '%'], sv: ['Spell Vamp', '%'], cdr: ['Cooldown Reduction', '%'],
  ms: ['Move Speed', ''], ppen: ['Armor Pen', ''], ppenP: ['Armor Pen', '%'], mpen: ['Magic Pen', ''], mpenP: ['Magic Pen', '%'],
  hpRegen: ['HP Regen', '/s'],
};
function itemStatText(it) {
  const out = [];
  for (const k in STAT_LABEL) if (it[k]) out.push('+' + it[k] + STAT_LABEL[k][1] + ' ' + STAT_LABEL[k][0]);
  return out;
}
const BUILDS = {
  Tank:     ['greaves', 'ironbark', 'spellward', 'titan', 'bastion', 'sunder'],
  Fighter:  ['greaves', 'warblade', 'totem', 'sunder', 'ironbark', 'fang'],
  Assassin: ['swift', 'warblade', 'totem', 'giantslayer', 'reaver', 'fang'],
  Mage:     ['treads', 'scepter', 'stormorb', 'voidcrystal', 'zenith', 'frostdiadem'],
  Marksman: ['swift', 'galebow', 'reaver', 'totem', 'fang', 'giantslayer'],
  Support:  ['wardboots', 'scepter', 'frostdiadem', 'soultome', 'bastion', 'titan'],
};

/* ---------------- class base stats ---------------- */
const CLASS_BASE = {
  Tank:     { hp: 2900, hpG: 235, mp: 430, mpG: 36, ad: 112, adG: 7.0,  armor: 28, armorG: 4.2, mr: 16, mrG: 2.2, as: 0.82, asG: 1.2, range: 150, ms: 255, hpRegen: 10, mpRegen: 3.2 },
  Fighter:  { hp: 2650, hpG: 205, mp: 400, mpG: 32, ad: 122, adG: 9.5,  armor: 23, armorG: 3.6, mr: 12, mrG: 1.8, as: 0.90, asG: 1.6, range: 150, ms: 260, hpRegen: 9,  mpRegen: 3.0 },
  Assassin: { hp: 2450, hpG: 170, mp: 400, mpG: 32, ad: 128, adG: 11,   armor: 19, armorG: 3.0, mr: 10, mrG: 1.5, as: 0.95, asG: 1.8, range: 150, ms: 268, hpRegen: 8,  mpRegen: 3.0 },
  Mage:     { hp: 2350, hpG: 150, mp: 520, mpG: 46, ad: 104, adG: 5.0,  armor: 16, armorG: 2.6, mr: 10, mrG: 1.5, as: 0.80, asG: 1.0, range: 540, ms: 248, hpRegen: 6,  mpRegen: 4.2 },
  Marksman: { hp: 2300, hpG: 150, mp: 400, mpG: 30, ad: 116, adG: 10,   armor: 16, armorG: 2.6, mr: 10, mrG: 1.5, as: 0.95, asG: 2.4, range: 590, ms: 245, hpRegen: 6,  mpRegen: 2.8 },
  Support:  { hp: 2570, hpG: 172, mp: 520, mpG: 44, ad: 104, adG: 5.0,  armor: 18, armorG: 2.8, mr: 12, mrG: 1.8, as: 0.80, asG: 1.0, range: 520, ms: 252, hpRegen: 7,  mpRegen: 4.4 },
};
/* structures: a turret reaches just past a marksman's range (590 + the turret's own radius), no further */
const TURRET_RANGE = 540, CRYSTAL_RANGE = 620;
/* what a turret is made of: health and the weight of its shot, by tier (1 the outer turret, 3 the one at the base), and the crystal's own */
const TURRET_HP = [0, 6900, 8000, 9100], TURRET_AD = [0, 430, 460, 490], CRYSTAL_HP = 12500, CRYSTAL_AD = 520;
/* Vex's Death Mark: the marked hero is his for FLURRY_N basic attacks, each FLURRY_WIND in the swing and FLURRY_GAP apart, within FLURRY_T seconds */
const FLURRY_N = 3, FLURRY_T = 4, FLURRY_WIND = 0.09, FLURRY_GAP = 0.13;
/* Kaela's Triple Cadence: each cut steps up to CAD_STEP forward (no further than the first enemy in the way) and sweeps CAD_REACH around
   her, CAD_ARC to either side of where she faces.
   The next cut must follow within CAD_WIN seconds and no sooner than CAD_GAP. The third is a leap instead of a step: CAD_JUMP seconds
   in the air, CAD_HOP high, and what the blow hits when she comes down on the ground is thrown CAD_LIFT high for CAD_AIR seconds. */
const CAD_STEP = 150, CAD_REACH = 215, CAD_ARC = 1.05, CAD_WIN = 3, CAD_GAP = 0.3, CAD_AIR = 0.8, CAD_LIFT = 150, CAD_JUMP = 0.34, CAD_HOP = 150;
/* Kaela's buffs. Lunging Strike raises a shield of LUNGE_SH (+ LUNGE_SHP of her max HP) for LUNGE_SHT seconds. Bloodrage stuns whoever
   is in the eruption for RAGE_STUN seconds, and while she rages her basic attacks cleave: everyone else in a cone from her through
   her target, RAGE_CLV_R beyond it and RAGE_CLV_A to either side, takes rageCleave of the blow. All three came with KIT_V 46: a match
   recorded before it is played again without them (G.kit). */
const LUNGE_SHT = 3, LUNGE_SHP = 0.06, RAGE_CLV_R = 250, RAGE_CLV_A = 0.75;
const lungeShield = (h, lv) => L(lv, 120, 40) + LUNGE_SHP * h.maxHp, rageStun = lv => L(lv, 0.8, 0.2), rageCleave = lv => L(lv, 0.5, 0.15);
function rageCleaveHit(h, tgt, amt, lv) {
  const ang = fatan2(tgt.y - h.y, tgt.x - h.x), r = hyp(tgt.x - h.x, tgt.y - h.y) + RAGE_CLV_R, k = rageCleave(lv);
  for (const e of enemiesInCone(h.team, h.x, h.y, r, ang, RAGE_CLV_A)) if (e !== tgt) dmg(h, e, amt * k, 'phys', { noVamp: true, n: 'Cleave', ic: 'rage' });
  fx('cleave', h.x, h.y, { id: h.id, ang, r, a: RAGE_CLV_A });
}
function cadDmg(h, lv, n) { return n >= 3 ? L(lv, 135, 30) + 0.6 * h.ad : L(lv, 95, 22) + 0.45 * h.ad; }
function cadence(h, lv, ang, n) {       // cut n of three
  const last = n >= 3, amt = cadDmg(h, lv, n), seen = {};
  const cut = e => { if (seen[e.id]) return; seen[e.id] = 1; dmg(h, e, amt, 'phys', { skill: true }); const up = last && !e.dead && knockUp(e, CAD_AIR, CAD_LIFT); skfx(h, 'kaela0h', e.x, e.y, { ang, st: n, up: up ? 1 : 0 }); };
  const sweep = () => { skfx(h, 'kaela0c', h.x, h.y, { ang, st: n, r: CAD_REACH, a: CAD_ARC }); for (const e of enemiesInCone(h.team, h.x, h.y, CAD_REACH, ang, CAD_ARC)) cut(e); };
  const ca = fcos(ang), sa = fsin(ang), ahead = e => { const dx = e.x - h.x, dy = e.y - h.y; return dx * ca + dy * sa > 0.5 * hyp(dx, dy); };       // in her way: within 60 degrees of where she is going
  const touch = h.rootT > 0 ? [] : enemiesIn(h.team, h.x, h.y, 70), stay = h.rootT > 0 || touch.some(ahead);
  if (last) {       // the leap: up, and down on the ground in front of the first enemy in her way (or straight down, held fast or already up against one)
    let d = stay ? 0 : CAD_STEP;
    if (!stay) for (const e of enemiesIn(h.team, h.x + ca * CAD_STEP * 0.5, h.y + sa * CAD_STEP * 0.5, CAD_STEP * 0.5 + 75)) if (ahead(e)) d = Math.min(d, Math.max(0, (e.x - h.x) * ca + (e.y - h.y) * sa - (72 + e.r * 0.6)));
    const x0 = h.x, y0 = h.y; leapTo(h, h.x + ca * d, h.y + sa * d, CAD_JUMP, () => { for (const e of enemiesIn(h.team, h.x, h.y, 70)) cut(e); sweep(); }); h.leap.h = CAD_HOP;
    skfx(h, 'kaela0', x0, y0, { ang, st: n, d: hyp(h.leap.x1 - x0, h.leap.y1 - y0), t: CAD_JUMP }); return;
  }
  skfx(h, 'kaela0', h.x, h.y, { ang, st: n, d: stay ? 0 : CAD_STEP });
  if (h.rootT > 0) sweep();       // held fast, she cuts where she stands
  else if (stay) { for (const e of touch) cut(e); sweep(); }       // already up against someone: no step
  else startDash(h, ang, CAD_STEP, 1500, { w: 70, hit: cut, stopOn: ahead, end: sweep });       // the step stops at the first enemy in her way, so she cuts from in front of him
  if (!last) h.re[reIx(h, 0)] = { until: G.t + CAD_WIN, ready: G.t + CAD_GAP, n: n + 1, of: 3, hold: true };
}
/* gold plating: the outer turret of every lane wears PLATES plates of PLATE_HP until PLATE_TIME. The plating takes every blow first, and a hero
   is paid PLATE_GOLD for each plate's worth of it that he knocks off himself; whatever is still on at PLATE_TIME crumbles, unpaid */
const PLATES = 4, PLATE_HP = 500, PLATE_GOLD = 100, PLATE_TIME = 300;
const POS_OF = { Tank: 'roam', Fighter: 'top', Assassin: 'jungle', Mage: 'mid', Marksman: 'carry', Support: 'roam' };
/* The five places of a side. top: the EXP lane, alone; jungle: the camps; mid: the middle lane; carry: the Gold lane; roam: with the
   carry at first, then wherever the fight is. POS_SPARE: the order a side goes without them when it has fewer bots than open places. */
const POS_KEYS = ['top', 'jungle', 'mid', 'carry', 'roam'], POS_SPARE = ['roam', 'jungle', 'carry', 'top', 'mid'];
/* Miel's two tempers. With an allied hero within TEND_R of her she tends: what she heals and shields is TEND_K times stronger. With
   none she stings: her skills hit STING_K times harder. Her comb stands COMB_T seconds and is COMB_R across; the hive flies HIVE_T
   seconds, HIVE_R around her. */
const TEND_R = 600, TEND_K = 1.2, STING_K = 1.2, COMB_R = 250, COMB_T = 4, HIVE_R = 430, HIVE_T = 5;
/* As of KIT_V 22 the temper is the player's to choose (h.sting, changed with toggleMood: a press of its own, A_MOOD); a bot still
   goes by the company it is in, as everyone did before. HIVE_T2: how long the Queen's Flight lasts as of the same kit. */
const HIVE_T2 = 6;
function tendNear(h) { for (const a of G.heroes) if (a !== h && a.team === h.team && !a.dead && hyp(a.x - h.x, a.y - h.y) <= TEND_R) return true; return false; }
function tending(h) { return G.kit >= 22 && h.isPlayer ? !h.sting : tendNear(h); }
/* Her stings. Every enemy that Stinger Flight goes through keeps a sting for STING_T seconds: each second it takes stingDmg and it is
   STING_SLOW slower. A flight that hits a stung enemy adds another sting (STING_MAX at most) and starts the time of all of them
   again; the hurt and the slow are both as many times over as there are stings. (u.sg, on the stung: n stings until `until`, the
   next hurt at `next`, by whom, at what level of the skill, and cx, the skill to put it down to in a recap.)
   The hurt is of the lingering kind (dmg's f.dot): it is no blow, so it holds up no recall, gives her away to nobody, draws no
   turret on her, and whoever else finishes a stung enemy off has not done it for her.
   This came with KIT_V 20: a match recorded before it is played again without (G.kit). */
const STING_T = 8, STING_MAX = 3, STING_SLOW = 0.06;
/* Lyra's Starfall, as of KIT_V 21: the stars fall for STARFALL_T seconds, and an enemy that has been under them for STARFALL_STAY
   seconds without a break is rooted for STARFALL_ROOT, once for each Starfall (see zone's hold). */
const STARFALL_T = 5, STARFALL_STAY = 1.5, STARFALL_ROOT = 2;
function stingDmg(h, lv) { return L(lv, 5, 1.8) + 0.025 * h.ap; }
function sting(h, e, lv) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || immuneOf(e)) return;
  const s = e.sg && e.sg.until > G.t && e.sg.by === h.id ? e.sg : null, n = Math.min(STING_MAX, (s ? s.n : 0) + 1);
  e.sg = { n, until: G.t + STING_T, next: s ? s.next : G.t + 1, by: h.id, lv, cx: G.cx };
  slow(e, STING_SLOW * n, 1.2);
}
function stingTick(u) {       // (called for every stung unit, every step)
  const s = u.sg; if (u.dead) { u.sg = null; return; }
  if (G.t >= s.next) {
    s.next += 1; const h = unitById(s.by);
    if (h) { const pc = G.cx; G.cx = s.cx || null; dmg(h, u, s.n * stingDmg(h, s.lv), 'magic', { skill: true, dot: true }); if (!u.dead) slow(u, STING_SLOW * s.n, 1.2); G.cx = pc; }
  }
  if (u.sg === s && (u.dead || G.t >= s.until)) u.sg = null;
}

/* ---------------- battle spells ---------------- */
/* Bram's Shield Rush as of KIT_V 22. RUSH_AGAIN: how long after the charge its second cast, Heave, can be made; HEAVE_R, HEAVE_A: how
   far in front of him Heave reaches and how wide to either side (radians); HEAVE_T: how long it keeps them in the air. */
const RUSH_AGAIN = 4, HEAVE_R = 270, HEAVE_A = 1.15, HEAVE_T = 1;
/* Inspire: for INSPIRE_T seconds the next INSPIRE_N basic attacks are quicker (INSPIRE_AS times, and up to INSPIRE_CAP a second, past
   the usual limit of 2.5), go through some armour and give back some health. */
const INSPIRE_T = 5, INSPIRE_N = 8, INSPIRE_AS = 1.55, INSPIRE_CAP = 4.2;
function inspirePen(h) { return 8 + h.level; }
/* Petrify (KIT_V 41): everyone of the other side within PETRIFY_R of the caster is turned to stone: hurt, held for PETRIFY_STUN seconds,
   and slowed by PETRIFY_SLOW for PETRIFY_SLOW_T seconds after the stone lets go. */
const PETRIFY_R = 270, PETRIFY_STUN = 0.8, PETRIFY_SLOW = 0.5, PETRIFY_SLOW_T = 0.8;
function petrifyDmg(h) { return 100 + 15 * h.level; }
function inspireHeal(h) { return 60 + 0.15 * h.ad + 0.15 * h.ap; }
/* Hesta's gong. CALL_R: how far Brazen Call reaches; POOL_R, POOL_T: the reach and the life of the shield her side shares; RING_MAX:
   how many Rings the gong holds before her next basic attack lets them out; PEAL_R: how far that peal carries. */
const CALL_R = 300, POOL_R = 480, POOL_T = 5, RING_MAX = 4, PEAL_R = 300;
function callT(lv, kit) { return kit < 22 ? L(lv, 0.9, 0.1) : L(lv, 1.5, 0.4); }       // how long Brazen Call holds a hero: 1.5 to 3.5s as of KIT_V 22 (0.9 to 1.4 before; a description gives no kit and says today's)
function ringAdd(h) { if (h.dead || h.key !== 'hesta') return; const n = h.pv.n || 0; if (n >= RING_MAX) return; h.pv.n = n + 1; if (n + 1 === RING_MAX) skfx(h, 'hestaR', h.x, h.y, {}); }
function pealAmt(h) { return 40 + 0.05 * h.maxHp; }
function peal(h) {       // the gong let out: a blow to everyone near her, and a shield for her of as much
  const amt = pealAmt(h); skfx(h, 'hestaP', h.x, h.y, { r: PEAL_R }); sfx('gong', h.x, h.y);
  for (const e of enemiesIn(h.team, h.x, h.y, PEAL_R)) { dmg(h, e, amt, 'magic', { n: 'Resound', ic: 'gong' }); slow(e, 0.3, 1); }
  shield(h, amt, 3);
}
/* KIT_V 23. Tempest Beam's stun, by the level of the skill: 1 to 1.4s (half a second before; a description gives no kit and says today's). */
function beamStun(lv, kit) { return kit < 23 ? 0.5 : L(lv, 1.0, 0.2); }
/* Sorrel. ENERGY_*: her Focus, the bar others fill with mana: its size, what comes back each second by itself and what a basic attack
   that hits returns. LETHAL_*: the Long Shot: how long unhurt before one is ready, how much further it reaches, how much likelier it
   is to strike critically, what it deals of an attack's damage and what more it does to minions and creeps. CAMO_*: Fade Out: how long, and from how near she is seen
   all the same. NADE_*: Blast Charge: reach, half its angle, how far it throws and how far she springs back. SNIPE_*: Four Rounds:
   how many, the wait before the first and between them, how far, what each unfired one takes off the cooldown, the Focus one gives
   back, how wide a round is, how fast, and the crit chance each level of the skill gives all her attacks. */
const ENERGY_MAX = 100, ENERGY_REGEN = 2, ENERGY_HIT = 5;
const LETHAL_T = 5, LETHAL_RANGE = 150, LETHAL_CRIT = 0.3, LETHAL_K = 1.15, LETHAL_PVE = 1.4;
const CAMO_T = 3, CAMO_SEE = 190;
const NADE_R = 420, NADE_A = 0.6, NADE_PUSH = 230, NADE_HOP = 250;
const SNIPE_N = 4, SNIPE_GAP = 0.5, SNIPE_AIM = 0.5, SNIPE_R = 1500, SNIPE_REFUND = 0.1, SNIPE_FOCUS = 10, SNIPE_W = 64, SNIPE_SPEED = 3200, SNIPE_CRIT = 0.05;
function snipeDmg(h, lv, e) { return L(lv, 150, 60) + 0.45 * h.ad + 0.05 * (e.maxHp - e.hp); }
/* a Long Shot is ready: a skill has just been cast, or she has gone LETHAL_T seconds without a blow landing on her or firing one */
function lethalReady(h) { return !!h.pv.arm || G.t - Math.max(h.lastDmgT, h.pv.shot == null ? -99 : h.pv.shot) >= LETHAL_T; }
/* Fade Out. h.camo: she is under the cloak. Their side sees her only from CAMO_SEE or while something shows her (tickVision), so
   nothing can single her out; what covers ground still catches her. It ends with its time, with her own shot or cast, or with
   any blow that lands on her; her skill's cooldown only runs once it has ended (tickHero). */
function camoOn(h, lv) { addBuff(h, { k: 'camo', t: CAMO_T, msMul: 1.3, ad: L(lv, 30, 12) }); h.camo = true; h.revealT = 0; h.vis[1 - h.team] = false; fx('camo', h.x, h.y, { id: h.id, on: 1 }); }
function camoOff(h) { if (!h.camo) return; h.camo = false; h.buffs = h.buffs.filter(b => b.k !== 'camo'); fx('camo', h.x, h.y, { id: h.id, on: 0 }); }
/* Teleport (KIT_V 24): TP_T standing still, then he is beside the turret, crystal or minion of his own side that he chose (the one
   nearest the spot he pointed at, within TP_PICK of it). Until he arrives what he is coming to cannot be hurt (tpG). Broken off (by
   his own feet, or by a stun, a taunt or a throw) it gives TP_BACK of its cooldown back. */
const TP_T = 3, TP_CD = 75, TP_BACK = 30, TP_PICK = 520;
function tpAnchor(h, tx, ty) {
  let best = null, bd = TP_PICK;
  const see = u => { if (u.dead || u.team !== h.team) return; const d = hyp(u.x - tx, u.y - ty); if (d < bd) { bd = d; best = u; } };
  for (const u of G.turrets) see(u); for (const u of G.crystals) see(u); for (const u of G.units) if (u.kind === 'minion') see(u);
  return best;
}
function tpStart(h, a) { h.tp = { t: TP_T, a }; a.tpG = G.t + TP_T + 0.1; h.atkTarget = null; h.chase = false; h.windT = 0; h.recallT = 0; h.mvx = h.mvy = 0; fx('tp', h.x, h.y, { id: h.id, aid: a.id, x1: a.x, y1: a.y, dur: TP_T }); fx('tpAt', a.x, a.y, { id: h.id, aid: a.id, dur: TP_T }); sfx('holy', h.x, h.y); sfx('holy', a.x, a.y); }
function tpStop(h, back) { const T = h.tp; if (!T) return; h.tp = null; if (T.a.tpG) T.a.tpG = 0; if (back) { h.spellCd = Math.max(0, h.spellCd - TP_BACK); fx('tpx', h.x, h.y, { id: h.id }); } }
function tpTick(h, dt) {       // true while he stands there on his way
  const T = h.tp, a = T.a;
  if (a.dead || h.mvx || h.mvy || (h.atkTarget && h.chase)) { tpStop(h, true); return false; }
  T.t -= dt; if (T.t > 0) return true;
  const sp = MAP.spawn[h.team], d = hyp(sp.x - a.x, sp.y - a.y) || 1, off = a.r + h.r + 30, p = nearestWalkable(a.x + (sp.x - a.x) / d * off, a.y + (sp.y - a.y) / d * off), x0 = h.x, y0 = h.y;
  tpStop(h, false); h.x = p.x; h.y = p.y; h.face = fatan2(a.y - sp.y, a.x - sp.x); if (h.ai) h.ai.path = null; if (h.siege) siegeMoved(h);
  for (let i = 1; i <= 3; i++) addBuff(h, { k: 'tp' + i, t: i, msMul: 1.2 });       // (three that end one after another: 60% more speed, fading over three seconds)
  fx('tpin', h.x, h.y, { id: h.id, x0, y0 }); sfx('skill', h.x, h.y); return false;
}
/* Halvar (KIT_V 24). ECHO_*: his echoes: how many, how long, how far to either side of him they appear, how far from him they may
   go and how far they look for somebody to hit, what they have of his health, how near one must be to follow his Stormknuckle;
   echoAd: what a blow of theirs is of his Attack. FIST_*: Stormknuckle's run, its reach to either side, how far it throws, and
   what an echo's following blow is of his own. BEAST_*: the Stormhorn: how long, how big, how far its blows reach, the armour and
   magic resist and the speed it adds, the share of a blow that reaches the others in front of him and how wide "in front" is;
   beastHp: the health it adds. Then the ram's three skills, and what his blood mends of the health he is missing every second. */
const ECHO_N = 2, ECHO_T = 8, ECHO_GAP = 95, ECHO_LEASH = 760, ECHO_SEEK = 560, ECHO_HP = 0.35, ECHO_FIST_R = 640;
function echoAd(lv) { return L(lv, 0.3, 0.04); }
const FIST_D = 330, FIST_W = 75, FIST_PUSH = 210, FIST_ECHO = 0.4;
const BEAST_T = 12, BEAST_R = 52, BEAST_RANGE = 190, BEAST_TOUGH = 18, BEAST_MS = 1.12, BEAST_CLEAVE = 0.6, BEAST_ARC = 1.0;
function beastHp(lv) { return L(lv, 500, 350); }
const CHARGE_D = 540, CHARGE_W = 95, CHARGE_UP = 0.7, BELLOW_R = 430, BELLOW_A = 0.62, SKY_R = 620, SKY_AOE = 270, SKY_STUN = 1, RAM_REGEN = 0.016;
/* Halvar, the Lantern-Heart (KIT_V 42: the hero made over; what is above is the drover he was, kept for matches of an older kit).
   LAN: his Lantern Echoes: how many (N2: as the Sovereign), how long, how many blows of an enemy hero's one stands (a turret's is
   worth all of them, a minion's or a creep's SMALL of one), how long one must have neither struck nor been struck to count as
   idle (Still Flame), how far from him they may go and how far they look for somebody to hit; lanAd: what a blow of theirs is of
   his Attack. WICK: Stoked Flame, the share of his max health and mana he mends a second, at full health and at AT of it or
   less. SPARK, KIN: Returning Sparks: what an echo going out takes off his two skills' cooldowns, and Kindled Momentum (attack
   speed in %, move speed as a share, for T seconds, MAX times over). GYRE: Solar Gyre: the lunge, its reach to either side and
   its speed, how far the blow throws, the armour it takes and for how long; ECHO_R: how near an echo must be to go into the
   blow, TWIN: what the blow is worth then, to everybody within AOE, with a STUN for the one struck. DISC: the Searing Star-Disc:
   its flight, and the vortex it bursts into (R wide, T long, a part of the damage every TICK, the slow, the share of max health
   and what that is at most on anything but a hero). PALM: Aether Palm: how long the button offers it, the breath before it and
   what that turns of a blow, the cone, the time in the air, how far the lantern sees and for how long, and what Solar Gyre's
   cooldown becomes once it is used ([first level, last]). TEMPER: Tempered Focus: how long, how many blows, and how much
   shorter stuns, roots, taunts and throws are on him meanwhile. INC, VAULT: Incense Echoes' dash; Spark Vault: how long the
   button offers it, how near an echo must be, how far from the echo he may land (REACH: from himself, at most), the flight and
   the landing. SOV: Unchained Sovereign: how long, how long before the Collapse can be let go, the reach of his blows, what the
   others in the arc take and how wide the arc is. COL: Sovereign Collapse: the drawing in, the beam, the share of missing health
   and what that is at most on anything but a hero. */
const LAN_N = 2, LAN_N2 = 3, LAN_T = 5, LAN_HITS = 2, LAN_SMALL = 0.25, LAN_IDLE = 1.5, LAN_RANGE = 150, LAN_APART = 80, LAN_DRIFT = 170;
function lanAd(lv) { return L(lv, 0.25, 0.04); }
const WICK_LO = 0.0025, WICK_HI = 0.012, WICK_AT = 0.3, SPARK_CD = 1.25, KIN_AS = 8, KIN_MS = 0.04, KIN_T = 4, KIN_MAX = 3;
const GYRE_D = 375, GYRE_W = 75, GYRE_SPEED = 1500, GYRE_PUSH = 90, GYRE_SHRED = 0.15, GYRE_SHRED_T = 4, GYRE_ECHO_R = 300, GYRE_TWIN = 1.3, GYRE_AOE = 190, GYRE_STUN = 0.75;
function gyreDmg(h, lv) { return L(lv, 150, 36) + 0.7 * h.ad; }
const DISC_RANGE = 950, DISC_W = 90, DISC_SPEED = 1500, DISC_R = 230, DISC_T = 1.5, DISC_TICK = 0.25, DISC_SLOW = 0.4, DISC_HP = 0.06, DISC_CAP = 320;
function discDmg(h, lv) { return L(lv, 230, 54) + 0.9 * h.ad; }
const PALM_T = 3, PALM_ARM = 0.25, PALM_DRAW = 0.4, PALM_DR = 0.35, PALM_R = 325, PALM_A = 0.55, PALM_UP = 0.85, PALM_SEE = 850, PALM_SEE_T = 3, PALM_CD = [13, 9];
function palmDmg(h, lv) { return L(lv, 140, 34) + 0.6 * h.ad; }
function palmCd(lv) { return lerp(PALM_CD[0], PALM_CD[1], (lv - 1) / 5); }
const TEMPER_T = 4, TEMPER_N = 3, TEMPER_TEN = 0.2;
function temperDmg(h) { return 60 + 8 * (h.level - 1); }
const INC_D = 450, INC_SPEED = 1400, VAULT_T = 3, VAULT_ARM = 0.38, VAULT_PICK = 520, VAULT_D = 475, VAULT_REACH = 700, VAULT_FLY = 0.42, VAULT_R = 190;
function vaultDmg(h, lv) { return L(lv, 110, 26) + 0.45 * h.ad; }
const SOV_T = 10, SOV_ARM = 2, SOV_RANGE = 230, SOV_CLEAVE = 0.5, SOV_ARC = 0.5, COL_T = 0.75, COL_LEN = 1200, COL_W = 210, COL_HP = 0.12, COL_CAP = 500;
function sovShield(h, lv) { return L(lv, 350, 250) + 0.1 * h.maxHp; }
function sovMs(lv) { return L(lv, 0.3, 0.08); }
function sovAs(lv) { return L(lv, 25, 10); }
function colDmg(h, lv) { return L(lv, 520, 280) + 1.1 * h.ad; }
/* Aether Palm: the second press of Solar Gyre, and of the Star-Disc that the gyre is while he is the Sovereign */
const AETHER_PALM = { name: 'Aether Palm', ic: 'palm', c: '#ffe7a8', cast: 'dir', range: PALM_R, noRoot: false, card: true,
  ind: { t: 'cone', a: PALM_A }, ai: { t: 'palm' },
  desc: lv => `Draw breath for ${PALM_DRAW}s, taking ${Math.round(PALM_DR * 100)}% less damage, then drive both palms out: enemies in a cone ${PALM_R} long take ${L(lv, 140, 34)} (+60% Attack) damage and are thrown into the air for ${PALM_UP}s. Lantern Sight: every enemy within ${PALM_SEE} is shown for ${PALM_SEE_T}s, hidden in the grass or not. Still Flame: an echo that has neither struck nor been struck for ${LAN_IDLE}s is drawn back into the lantern, for Tempered Focus: for ${TEMPER_T}s his next ${TEMPER_N} basic attacks deal 60 (+8 a level) true damage more, and stuns, roots, taunts and throws on him end ${Math.round(TEMPER_TEN * 100)}% sooner. Using the Palm makes Solar Gyre's cooldown ${PALM_CD[0]} to ${PALM_CD[1]}s.`,
  fn(h, lv, tx, ty, ang) { aetherPalm(h, lv, ang); } };
const SPELLS = {
  flicker: {
    name: 'Flicker', ic: 'blink', c: '#ffd76a', cd: 90, range: 420, cast: 'point', ind: { t: 'circle', r: 60 }, noRoot: true,
    desc: 'Teleport a short distance toward your aim.',
    fn(h, lv, tx, ty) { const x0 = h.x, y0 = h.y; blink(h, tx, ty); skfx(h, 'spF', h.x, h.y, { x0, y0, c: '#ffd76a' }); },
  },
  sprint: {
    name: 'Sprint', ic: 'boot', c: '#8be0c0', cd: 75, cast: 'self', ind: { t: 'self', r: 0 },
    desc: 'Gain 45% movement speed for 6 seconds and shrug off slows.',
    fn(h) { addBuff(h, { k: 'sprint', t: 6, msMul: 1.45, noSlow: true }); skfx(h, 'spS', h.x, h.y, { c: '#8be0c0' }); },
  },
  aegis: {
    name: 'Aegis', ic: 'shield', c: '#9db8d8', cd: 80, cast: 'self', ind: { t: 'self', r: 0 },
    desc: 'Gain a shield of 700 (+60 per level) for 4 seconds.',
    fn(h) { shield(h, 700 + 60 * h.level, 4); skfx(h, 'spA', h.x, h.y, { c: '#cfe4ff' }); },
  },
  execute: {
    name: 'Execute', ic: 'skull', c: '#ff5d5d', cd: 80, range: 520, cast: 'point', ind: { t: 'circle', r: 150 }, heroTarget: true,
    desc: 'Deal 350 (+45 per level) true damage plus 12% of missing HP to a nearby enemy hero.',
    fn(h, lv, tx, ty) {
      const t = nearestEnemyHero(h, tx, ty, 260, 620); if (!t) return false;
      skfx(h, 'spE', t.x, t.y, { c: '#ff5d5d' });
      dmg(h, t, executeDmg(h, t), 'true', { skill: true, noVamp: true });
    },
  },
  inspire: {
    name: 'Inspire', ic: 'inspire', c: '#ff8a4a', cd: 75, cast: 'self', ind: { t: 'self', r: 0 },
    desc: `For ${INSPIRE_T} seconds your next ${INSPIRE_N} basic attacks come 55% faster, past the usual limit on attack speed. Each one ignores 8 (+1 per level) of the target's Armor and restores 60 (+15% Attack, +15% Magic) health.`,
    fn(h) { addBuff(h, { k: 'inspire', t: INSPIRE_T, n: INSPIRE_N, asMul: INSPIRE_AS, asCap: INSPIRE_CAP, aura: '#ff8a4a' }); skfx(h, 'spI', h.x, h.y, { c: '#ff8a4a' }); },
  },
  petrify: {
    name: 'Petrify', ic: 'stone', c: '#b9bfc9', cd: 90, cast: 'self', ind: { t: 'self', r: PETRIFY_R },
    desc: `Turn the enemies around you to stone: 100 (+15 per level) magic damage, stunned for ${PETRIFY_STUN} seconds, then slowed by ${Math.round(PETRIFY_SLOW * 100)}% for ${PETRIFY_SLOW_T} seconds. With no enemy in reach it is not cast.`,
    fn(h) {
      const es = enemiesIn(h.team, h.x, h.y, PETRIFY_R); if (!es.length) return false;
      skfx(h, 'spP', h.x, h.y, { c: '#b9bfc9', r: PETRIFY_R });
      for (const e of es) { dmg(h, e, petrifyDmg(h), 'magic', { skill: true, noVamp: true }); if (e.dead) continue; slow(e, PETRIFY_SLOW, PETRIFY_STUN + PETRIFY_SLOW_T); stun(e, PETRIFY_STUN); if (e.stunT > 0) skfx(h, 'spPh', e.x, e.y, { tid: e.id, t: e.stunT }); }
    },
  },
  retribution: {
    name: 'Retribution', ic: 'smite', c: '#f2c14e', cd: 35, range: 480, cast: 'point', ind: { t: 'circle', r: 120 },
    desc: 'Deal 600 (+70 per level) true damage to a creep or minion. You deal 25% more damage to creeps and take 25% less from them.',
    fn(h, lv, tx, ty) {
      let best = null, bd = 1e9;
      for (const u of G.units) {
        if (u.dead || (u.kind !== 'monster' && u.kind !== 'minion') || u.team === h.team) continue;
        if (hyp(u.x - h.x, u.y - h.y) > 560 + u.r) continue;
        const d = hyp(u.x - tx, u.y - ty) - (u.kind === 'monster' ? 150 + u.r : 0);
        if (d < bd) { bd = d; best = u; }
      }
      if (!best) return false;
      skfx(h, 'spR', best.x, best.y, { c: '#f2c14e' });
      dmg(h, best, retriDmg(h), 'true', { skill: true, noVamp: true });
    },
  },
  teleport: {
    name: 'Teleport', ic: 'gate', c: '#b9a8ff', cd: TP_CD, cast: 'map', ind: { t: 'self', r: 0 },
    desc: `Choose one of your side's turrets, your crystal or one of your minions on the map. Stand still for ${TP_T}s and you arrive beside it, running 60% faster for a moment (it fades over 3s). What you are coming to cannot be hurt until you are there. Moving, or being stunned, taunted or thrown, breaks it off and gives back ${TP_BACK}s of the cooldown.`,
    fn(h, lv, tx, ty) { if (h.tie && h.tie.until > G.t) return false; const a = tpAnchor(h, tx, ty); if (!a) return false; tpStart(h, a); },       // (not on a tether: Senka's)
  },
};
/* the heal every hero carries beside Recall, whatever battle spell was picked */
const MEND = { name: 'Heal', ic: 'heal', c: '#7dff9a', c2: '#6fb7ff', cd: 60, dur: 3, pct: 0.18, mp: 0.18, n: 6, desc: 'Restore 18% of your max HP and 18% of your max mana over 3 seconds. Every hero has it.' };
function executeDmg(h, t) { return 350 + 45 * h.level + 0.12 * (t.maxHp - t.hp); }
function retriDmg(h) { return 600 + 70 * h.level; }

/* ---------------- heroes ----------------
   skill: { name, ic, c, max, cd:[first,last], cost:[first,last], range, cast:'dir'|'point'|'self',
            ind:{t:'line',w}|{t:'circle',r}|{t:'cone',a}|{t:'self',r}, ai:{...}, desc(lv), fn(h,lv,tx,ty,ang) }
   two: what the same button does on its second cast, while the first one left something to follow up (h.re[i]): free, no cooldown of
        its own; anything it does not name is taken from the skill itself.
   three: the same for a third cast (h.re[i].n === 3). A follow-up marked hold keeps the skill's cooldown from running until the
        chain is over: finished, or left to lapse. */
/* ---- Odile (KIT_V 25) ----
   GW: Glasswalk. She is out of the world (locked: nothing touches her; away: nor is she seen) from the cast until she steps out:
   GW_FIRST to the first cut, GW_GAP between cuts, GW_OUT after the last. A cut finds somebody not cut yet within GW_HOP of the last
   one cut; with nobody new in reach, the first of them again (or whoever of those cut is nearest, if the first is gone), for GW_SAME of it. Minions and monsters take GW_PVE times as much.
   AN: Anneal, the kneel. KEEN: the edge it leaves. QS: Quicksilver. TWIN: Second Image, the passive. */
const GW_RANGE = 560, GW_PICK = 300, GW_HOP = 470, GW_N = 4, GW_FIRST = 0.14, GW_GAP = 0.19, GW_OUT = 0.14, GW_SAME = 0.25, GW_PVE = 1.5, GW_ARM = 0.12,
  AN_T = 4, AN_TICK = 0.5, AN_DR = 0.55, AN_DR_T = 0.28, AN_READY = 0.35, KEEN_T = 5,
  QS_T = 7, QS_MORE = 7, QS_CUT = 0.7, TWIN_N = 4, TWIN_K = 0.5, TWIN_GAP = 0.13, TWIN_HOLD = 4;
const gwBase = lv => L(lv, 150, 34), GW_AD = 0.85;
const gwDmg = (h, lv) => gwBase(lv) + GW_AD * h.ad;
const anHeal = lv => L(lv, 62, 24);       // a second, before what her wounds add (as much again at death's door)
const KEEN_AD = 0.22, keenBase = lv => L(lv, 22, 9);
const keenDmg = (h, lv) => keenBase(lv) + KEEN_AD * Math.max(0, h.ad - (h.def.base.ad + h.def.base.adG * (h.level - 1)));       // (+22% of the Attack she has beyond her own)
const qsMs = lv => L(lv, 0.3, 0.08), qsAs = lv => L(lv, 35, 20);
/* ---- Senka (KIT_V 28; as of KIT_V 29 a man, his needles a fan and his tether with a second leap) ----
   NEEDLE: Needlework, and the needles he gathers for it. Until kit 29 they went down one line, each leaving his hand NEEDLE_GAP
   after the one before it; since then they leave together (NEEDLE_FLICK apart, for the eye) as a fan: the first where he
   aims and the rest to either side of it by turns (NEEDLE_SLOT: which place in the fan each takes, NEEDLE_FAN of an angle
   from one place to the next), and hit harder (needleBase, needleAd). DUSK: what being unseen does for him. SAP: what his blows take from
   a hero. TETHER_N: how many leaps Silk Tether keeps ready as of kit 29, TETHER_GAP: the wait from one to the next.
   TETHER: Silk Tether, the leap (RANGE, SPEED, CATCH: how near a hero he has to pass to come down on him) and the thread (R: its
   length; SNAP: carried further than this beyond it in one go, it is left behind). NIGHT: Snuff the Lamps. */
const NEEDLE_MAX = 5, NEEDLE_REST = 1.5, NEEDLE_RANGE = 780, NEEDLE_W = 70, NEEDLE_SPEED = 2100, NEEDLE_GAP = 0.045, NEEDLE_PVE = 0.7, NEEDLE_AD = 0.3,
  NEEDLE_FAN = 0.14, NEEDLE_SLOT = [0, 1, -1, 2, -2], NEEDLE_FLICK = 0.012, NEEDLE_AD29 = 0.45, TETHER_N = 2, TETHER_GAP = 0.8,
  DUSK_AFTER = 2, DUSK_REGEN = 0.02, DUSK_MS = 1.12, SAP_AS = 5, SAP_MAX = 8, SAP_T = 7, SAP_KEEP = 2, SAP_KEEP_MAX = 10,
  TETHER_RANGE = 620, TETHER_SPEED = 1500, TETHER_CATCH = 58, TETHER_R = 380, TETHER_SNAP = 700, TETHER_AD = 0.65,
  NIGHT_T = 4, NIGHT_R = 340;
const needleBase = (lv, kit) => kit < 29 ? L(lv, 76, 16) : L(lv, 95, 21), needleAd = kit => kit < 29 ? NEEDLE_AD : NEEDLE_AD29, needleDmg = (h, lv, kit) => needleBase(lv, kit) + needleAd(kit) * h.ad;       // each needle (kit: the match's; none given, today's)
function needlesAt(n, d, r) { let k = 0; for (let i = 0; i < n; i++) if (d * fsin(Math.abs(NEEDLE_SLOT[i]) * NEEDLE_FAN) <= NEEDLE_W / 2 + r * 0.6) k++; return k; }       // of n needles thrown as a fan at something of radius r that is d away, where he aimed: how many pass through it
const tetherBase = lv => L(lv, 120, 36), tetherDmg = (h, lv) => tetherBase(lv) + TETHER_AD * h.ad, tetherT = lv => L(lv, 2.25, 0.2);
const nightMs = lv => L(lv, 0.3, 0.05), nightAs = lv => L(lv, 30, 15);
/* Zephyrus (KIT_V 30). AERO: Aero-Charge, his passive: MAX charges; full, his next basic attack that lands throws a gale R long
   and A to either side of the blow, which pushes what it strikes PUSH further off over PUSH_T seconds.
   ZD: Skyward Dash: D long at SPEED; the air he went through is quick for T seconds, W wide, and a hero of his side who leaves it
   keeps its speed for STAY seconds. ZG: Gale Burst: R all round him, and for T seconds the wind stays there and turns shots aside
   (T0: for how long in a match of a kit before 32). ZB: from kit 32 the wind throws them back: a shot that was after somebody
   goes after whoever threw it, at SPEED at least; one thrown along a line goes back along it, RANGE far.
   ZC: Cyclone Crash: a leap of FLY seconds, HIGH at its top, to a point up to RANGE away; R: what the landing strikes; IN: how near
   the middle it draws them; AIR: how long they are in the air; the whirlwind stands T seconds and its lightning strikes every TICK. */
const AERO_MAX = 5, AERO_R = 340, AERO_A = 0.6, AERO_PUSH = 130, AERO_PUSH_T = 0.2,
  ZD_D = 430, ZD_SPEED = 1350, ZD_W = 190, ZD_T = 3, ZD_STAY = 1.2,
  ZG_R = 270, ZG_T = 3.5, ZG_T0 = 1.25, ZB_RANGE = 900, ZB_SPEED = 950,
  ZC_RANGE = 620, ZC_R = 300, ZC_FLY = 0.6, ZC_HIGH = 330, ZC_IN = 70, ZC_AIR = 0.9, ZC_T = 2.5, ZC_TICK = 0.5;
const aeroDmg = h => 40 + 10 * h.level + 0.4 * h.ad, skyMs = lv => L(lv, 20, 3), zdDmg = (h, lv) => L(lv, 150, 36) + 0.6 * h.ad, zgDmg = (h, lv) => L(lv, 170, 40) + 0.7 * h.ad, zgBack = (h, lv) => L(lv, 60, 14) + 0.3 * h.ad, zcDmg = (h, lv) => L(lv, 260, 120) + 0.8 * h.ad, zcShock = (h, lv) => L(lv, 30, 14) + 0.1 * h.ad;
function aeroAdd(h) { if ((h.pv.n | 0) < AERO_MAX) h.pv.n = (h.pv.n | 0) + 1; }
/* a skill of his own has hurt somebody: a charge, once for the whole cast, whichever of its blows lands first and whenever it does
   (G.cx is the cast a blow belongs to: the dash, the landing and the whirlwind's lightning all carry theirs) */
function aeroHit(h) { const cx = G.cx; if (!cx || cx.h !== h || cx.aero || !h.def.skills.some(s => s.name === cx.n)) return; cx.aero = 1; aeroAdd(h); }
/* the gale of a full Aero-Charge, from a basic attack that has just landed on t */
function aeroGale(h, t) {
  const ang = fatan2(t.y - h.y, t.x - h.x), c = fcos(ang), s = fsin(ang), a = aeroDmg(h);
  skfx(h, 'zephyrusP', h.x, h.y, { ang, r: AERO_R, a: AERO_A });
  for (const e of enemiesInCone(h.team, h.x, h.y, AERO_R, ang, AERO_A)) {
    dmg(h, e, a, 'phys', { n: 'Aero-Charge', ic: 'aero' });
    if (!e.dead && !e.epic) pullTo(e, e.x + c * AERO_PUSH, e.y + s * AERO_PUSH, AERO_PUSH_T);
  }
}
/* The quick air of a Skyward Dash: an area whose ground is the line from where the dash began (x0, y0) to where he is (x1, y1). It
   is paid out behind him while that dash lasts (skyTick, each step) and ends where the dash does (skyEnd). skyway: once a tick,
   every hero of his side on the line is the quicker for it (bc: the colour of it, for the view). */
function skyTick(h) { const z = h.pv.sky; if (!z) return; if (h.dash && h.dash.o === z.o) { z.x1 = h.x; z.y1 = h.y; } else h.pv.sky = null; }
function skyEnd(h) { const z = h.pv.sky; if (z) { z.x1 = h.x; z.y1 = h.y; h.pv.sky = null; } }
function skyway(z, lv) {
  const k = 1 + skyMs(lv) / 100;
  for (const u of G.heroes) { if (u.team !== z.team || u.dead || u.away === true) continue; if (segDist(u.x, u.y, z.x0, z.y0, z.x1, z.y1) <= z.w / 2 + u.r * 0.6) addBuff(u, { k: 'skyway', t: ZD_STAY, msMul: k, c: z.bc }); }
}
/* Caelen (KIT_V 31). GLASS: the shards he leaves lying about: MAX of them at once (the oldest goes), each for T seconds; an enemy
   with his spikes in it (for SPIKED_T) counts as one too, where it stands. MARK_T: how long a Mirror Mark lasts, MARK_SH_T the
   shield that spending one gives him.
   PS: Prism Spike: RANGE, SPEED, W of the cast; the three shards it leaves behind whoever it strikes first lie DROP further on, SIDE
   apart; the rest of the cascade goes on PAST that enemy and strikes whoever else is there for REST of the damage.
   SR: Shattering Reflection: a row of mirrors LEN long, up to RANGE away, for T seconds; every TICK each piece of his glass
   within LINK of the row's middle throws a beam to the row, and an enemy within W / 2 of a beam, or NEAR the row itself, is hurt and
   slowed by SLOW.
   CS: Crystal Storm: after DELAY, within R of a point up to RANGE away: every piece of his glass there bursts (up to MAX of them
   count), and enemies are drawn to within IN of the middle and stunned for STUN. */
const GLASS_MAX = 8, GLASS_T = 9, GLASS_NEAR = 72, SPIKED_T = 6, MARK_T = 6, MARK_SH_T = 2.5,
  PS_RANGE = 880, PS_SPEED = 1700, PS_W = 80, PS_DROP = [95, 165, 235], PS_SIDE = 36, PS_PAST = 260, PS_REST = 0.5,
  SR_RANGE = 700, SR_LEN = 340, SR_T = 2.5, SR_TICK = 0.25, SR_LINK = 560, SR_W = 46, SR_NEAR = 62, SR_SLOW = 0.45,
  CS_RANGE = 650, CS_R = 330, CS_DELAY = 0.55, CS_IN = 80, CS_STUN = 1, CS_MAX = 6;
const markDmg = h => 40 + 10 * h.level + 0.25 * h.ap, markShield = h => 80 + 16 * h.level + 0.3 * h.ap, psDmg = (h, lv) => L(lv, 230, 46) + 0.85 * h.ap, srDmg = (h, lv) => L(lv, 30, 7) + 0.09 * h.ap, csDmg = (h, lv) => L(lv, 340, 150) + h.ap, csPiece = (h, lv) => L(lv, 40, 16) + 0.1 * h.ap;
/* Mirror Mark: on a unit, whose it is and until when (u.mm). mmSet leaves one (the Ironwill Totem turns it away); mmUse spends one
   that is there: bonus damage, and a shield for him, one a cast however many marks that cast spends. */
function mmOn(h, e) { return !!e.mm && e.mm.by === h.id && e.mm.until > G.t && !e.dead; }
function mmSet(h, e) { if (e.dead || e.kind === 'turret' || e.kind === 'crystal') return; const im = immuneOf(e); if (im) { blocked(e, im); return; } e.mm = { by: h.id, until: G.t + MARK_T }; }
function mmUse(h, e) {
  if (!mmOn(h, e)) return false; e.mm = null; skfx(h, 'caelenMx', e.x, e.y, { tid: e.id });
  const cx = G.cx; if (!cx || !cx.mmSh) { if (cx) cx.mmSh = 1; h.shields = h.shields.filter(q => q.k !== 'mirror'); h.shields.push({ v: markShield(h), t: MARK_SH_T, k: 'mirror' }); fx('mirrorSh', h.x, h.y, { id: h.id }); }
  dmg(h, e, markDmg(h), 'magic', { n: 'Mirror Mark', ic: 'mirrormark' }); return true;
}
/* His glass. h.pv.gl: the shards on the ground, oldest first, each a place and the thing that is drawn there (a prop: it does
   nothing by itself). glassAdd lays one at (x, y), come at from (fx, fy) so that it does not lie the other side of a wall.
   glassNodes: every piece of his glass there is now: the shards, and each enemy with his spikes in it. */
function glassLive(h) { const g = h.pv.gl || (h.pv.gl = []); for (let i = g.length - 1; i >= 0; i--) if (!(g[i].a.t > 0)) g.splice(i, 1); return g; }
function glassAdd(h, fx0, fy0, x, y) {
  const g = glassLive(h); while (g.length >= GLASS_MAX) g.shift().a.t = 0;
  const p = clampWalk(fx0, fy0, x, y), a = prop(h, p.x, p.y, { dur: GLASS_T, look: 'shard', ci: 0, ang: ((h.pv.gn = (h.pv.gn | 0) + 1) * 2.4) % TAU }); a.sc = h.pv.gn % 5; g.push({ x: p.x, y: p.y, a });
}
function glassDrop(h, t) { const a = (h.pv.ga = ((h.pv.ga || 0) + 2.4) % TAU); glassAdd(h, t.x, t.y, t.x + fcos(a) * GLASS_NEAR, t.y + fsin(a) * GLASS_NEAR); }       // (one by the target of a basic attack: each a little further round it than the last)
function spiked(h, e) { return !!e.gs && e.gs.by === h.id && e.gs.until > G.t && !e.dead; }
function glassNodes(h) {
  const out = []; for (const s of glassLive(h)) out.push({ x: s.x, y: s.y, s });
  for (const u of G.units) if (u.team !== h.team && spiked(h, u) && u.away !== true) out.push({ x: u.x, y: u.y, u });
  return out;
}
/* Shattering Reflection, once a tick. a: its area, whose row of mirrors runs from (x0, y0) to (x1, y1). Each piece of glass near
   enough throws a beam to the nearest point of the row (a.beams: for the view); an enemy on a beam or at the row is struck, once
   a tick however many beams cross it. The first blow on a marked enemy spends the mark (S: who has been struck by this cast). */
function mirrorTick(h, a, lv, S) {
  const beams = []; for (const n of glassNodes(h)) { if (hyp(n.x - a.x, n.y - a.y) > SR_LINK) continue; const q = segNear(n.x, n.y, a.x0, a.y0, a.x1, a.y1); beams.push([n.x, n.y, q.x, q.y]); }
  a.beams = beams; a.k = (a.k | 0) + 1;
  for (const e of enemiesIn(h.team, a.x, a.y, SR_LINK + SR_LEN / 2)) {
    const rr = e.r * 0.6; let on = segDist(e.x, e.y, a.x0, a.y0, a.x1, a.y1) <= SR_NEAR + rr;
    if (!on) for (const b of beams) if (segDist(e.x, e.y, b[0], b[1], b[2], b[3]) <= SR_W / 2 + rr) { on = true; break; }
    if (!on) continue;
    if (!S[e.id]) { S[e.id] = 1; mmUse(h, e); if (e.dead) continue; }
    dmg(h, e, srDmg(h, lv), 'magic', { skill: true }); slow(e, SR_SLOW, 0.6); skfx(h, 'caelen1h', e.x, e.y, { tid: e.id });
  }
}
function segNear(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0; return { x: ax + dx * t, y: ay + dy * t }; }       // the point of a stretch nearest a place
/* Crystal Storm bursts: every piece of his glass within the storm is gone (shards, the spikes in whoever stands there, and a row of
   mirrors that reaches into it), and how many there were is what the burst is the stronger by, up to CS_MAX. */
function glassBurst(h, x, y) {
  let n = 0; const g = glassLive(h);
  for (let i = g.length - 1; i >= 0; i--) if (hyp(g[i].x - x, g[i].y - y) <= CS_R) { skfx(h, 'caelen2s', g[i].x, g[i].y, { x1: x, y1: y, sc: g[i].a.sc }); g[i].a.t = 0; g.splice(i, 1); n++; }
  for (const u of G.units) if (u.team !== h.team && spiked(h, u) && hyp(u.x - x, u.y - y) <= CS_R + u.r * 0.6) { u.gs = null; skfx(h, 'caelen2s', u.x, u.y, { x1: x, y1: y, sc: 2 }); n += 2; }
  for (const a of G.areas) if (a.look === 'mirrors' && a.src === h && a.t > 0 && segDist(x, y, a.x0, a.y0, a.x1, a.y1) <= CS_R) { skfx(h, 'caelen2m', a.x, a.y, { x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1 }); a.t = 0; n += 2; }
  return Math.min(CS_MAX, n);
}
/* Sari (KIT_V 33).
   TA: Time Anchor: once every CD seconds a cast of hers leaves a sand remnant DROP in front of her (MAX of them at once, the
   oldest goes; T seconds each). She takes one up by coming within R of it once it has lain there ARM seconds: MP0 and MP of her
   mana back, and HASTE more speed of foot for HASTE_T.
   CG: Chrono-Shards: N gears, FAN of an angle apart, each RANGE far at SPEED and W wide, through everything in its way. A gear
   after the first to strike the same enemy does MORE of the damage. Whoever is struck is SLOW slower of foot and of hand for T.
   RR: Recall Rift: marks the hero nearest a point up to RANGE away (within PICK of it), friend or foe; T later whoever it marked
   is back where the mark was laid. A friend is given back LOST of the health lost since then.
   HS: Hourglass Stasis: thrown to a point up to RANGE away (FLY in the air), then a dome R wide for T (T0 in a match of kit 33): enemies in it are SLOW
   slower of foot and of hand, their turrets of hand, their shots cross it at SHOT of their speed, and the skills of her own
   side in it come back CD times as fast (TICK: how often it looks who is in it). */
const TA_CD = 6, TA_T = 10, TA_MAX = 3, TA_R = 80, TA_ARM = 0.5, TA_DROP = 230, TA_MP = 0.07, TA_MP0 = 20, TA_HASTE = 0.35, TA_HASTE_T = 2,
  CG_RANGE = 860, CG_SPEED = 1500, CG_W = 64, CG_FAN = 0.17, CG_N = 3, CG_MORE = 0.35, CG_SLOW = 0.35, CG_T = 2,
  RR_RANGE = 720, RR_PICK = 200, RR_T = 3, RR_LOST = 0.4,
  HS_RANGE = 700, HS_R = 340, HS_T = 5, HS_T0 = 3, HS_FLY = 0.45, HS_SLOW = 0.8, HS_SHOT = 0.2, HS_CD = 3, HS_TICK = 0.1;
const cgDmg = (h, lv) => L(lv, 210, 44) + 0.7 * h.ap, rrDmg = (h, lv) => L(lv, 230, 52) + 0.8 * h.ap, rrHeal = (h, lv) => L(lv, 90, 28) + 0.35 * h.ap, hsDmg = (h, lv) => L(lv, 200, 100) + 0.5 * h.ap;
/* Slowed of hand as well as of foot. b.atkMul on a unit: what is left of the pace of its basic attacks (the sim counts its swings
   down that much slower: atkK); b.cdK on a hero: how many times as fast its skills come back (cdRate). */
function chronoSlow(e, pct, dur) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || e.away === true) return;
  const im = immuneOf(e); slow(e, pct, dur); if (im) return;       // (slow says so itself when something shrugs it off)
  addBuff(e, { k: 'chrono', t: dur, atkMul: 1 - (e.epic ? pct * 0.4 : pct) });
}
function atkK(u) { let k = 1; for (const b of u.buffs) if (b.atkMul && b.atkMul < k) k = b.atkMul; return k; }
function cdRate(h) { let k = 1; for (const b of h.buffs) if (b.cdK > k) k = b.cdK; return k; }
/* Time Anchor. h.pv.sr: her sand remnants, oldest first, each a place, the thing that is drawn there (a prop) and when it can be
   taken up; h.pv.taAt: when the next one can be left. sandDrop: a cast of hers leaves one in front of her, if it is time.
   sandTick: she walks through one. */
function sandLive(h) { const g = h.pv.sr || (h.pv.sr = []); for (let i = g.length - 1; i >= 0; i--) if (!(g[i].a.t > 0)) g.splice(i, 1); return g; }
function sandDrop(h) {
  if (G.t < (h.pv.taAt || 0)) return; h.pv.taAt = G.t + TA_CD;
  const g = sandLive(h); while (g.length >= TA_MAX) g.shift().a.t = 0;
  const p = clampWalk(h.x, h.y, h.x + fcos(h.face) * TA_DROP, h.y + fsin(h.face) * TA_DROP), a = prop(h, p.x, p.y, { dur: TA_T, look: 'sand', ci: 0, ang: 0 });
  g.push({ x: p.x, y: p.y, a, at: G.t + TA_ARM }); skfx(h, 'sariS', p.x, p.y, { x0: h.x, y0: h.y });
}
function sandTick(h) {
  const g = h.pv.sr; if (!g || !g.length) return; sandLive(h);
  for (let i = g.length - 1; i >= 0; i--) {
    const s = g[i]; if (G.t < s.at || hyp(h.x - s.x, h.y - s.y) > TA_R + h.r * 0.6) continue;
    s.a.t = 0; g.splice(i, 1);
    const mp = Math.min(h.maxMp - h.mp, TA_MP0 + TA_MP * h.maxMp); h.mp += mp; addBuff(h, { k: 'anchor', t: TA_HASTE_T, msMul: 1 + TA_HASTE });
    skfx(h, 'sariP', s.x, s.y, { v: Math.round(mp) }); sfx('coin', h.x, h.y);
  }
}
/* Recall Rift. riftPick: whom a cast at a point marks: the hero nearest it (of either side, herself too) within RR_PICK of it; with
   no hero there, the nearest thing of theirs; and with nothing there at all, herself. riftMark lays the mark: an area that does
   nothing but wait (a.tgt: whom it is on; a.hp0: the health they had; a.foe), and u.rr on whoever is marked says which mark is
   theirs (one at a time: a newer one takes the place of the older; it goes when they fall). riftBack, RR_T later: back they come. */
function riftPick(h, x, y) {
  let best = null, bd = 1e9;
  for (const u of G.heroes) { if (u.dead || u.away === true || u.locked || (u.team !== h.team && !u.vis[h.team])) continue; const d = hyp(u.x - x, u.y - y) - u.r * 0.6; if (d <= RR_PICK && d < bd) { bd = d; best = u; } }
  if (best) return best;
  for (const u of G.units) { if (u.dead || u.team === h.team || u.kind === 'hero' || u.kind === 'turret' || u.kind === 'crystal' || u.away === true || u.locked) continue; const d = hyp(u.x - x, u.y - y) - u.r * 0.6; if (d <= RR_PICK && d < bd) { bd = d; best = u; } }
  return best || h;
}
function riftMark(h, t, lv) {
  const foe = t.team !== h.team;
  if (foe) { const im = immuneOf(t); if (im) { blocked(t, im); return; } }
  if (t.rr && t.rr.t > 0) t.rr.t = 0;
  const a = zone(h, t.x, t.y, { dur: RR_T + 0.05, r: 0, tick: RR_T, look: 'rift', c: '#ffd76a', ci: 1, hit() {}, each(z) { if (z.rk++) riftBack(h, z, lv); } });       // (a zone looks about it once as it is made, and again a tick later: the second time is the recall)
  a.rk = 0; a.tgt = t; a.tid = t.id; a.hp0 = t.hp; a.foe = foe ? 1 : 0; t.rr = a;
  skfx(h, 'sari1', t.x, t.y, { tid: t.id, foe: a.foe });
}
function riftMove(u, x, y) {
  if (u.leap) { u.leap = null; u.z = 0; } u.dash = null; u.disp = null;
  if (u.tie) { const q = tiePt(u, x, y); if (q) { x = q.x; y = q.y; } }
  if (!walkable(x, y)) { const p = clampWalk(u.x, u.y, x, y); x = p.x; y = p.y; }       // (marked in the middle of a leap over a wall: as near as the ground allows)
  u.x = x; u.y = y; u.windT = 0; u.atkTarget = null; if (u.kind === 'hero') u.recallT = 0; if (u.ai) u.ai.path = null;
}
function riftBack(h, z, lv) {
  const t = z.tgt; z.t = 0;
  if (!t || t.dead || t.rr !== z) return; t.rr = null;
  if (t.away === true || t.locked) { skfx(h, 'sari1f', z.x, z.y, {}); return; }       // (not in the world just now: Odile in the glass)
  const x0 = t.x, y0 = t.y;
  if (z.foe) {
    const im = immuneOf(t); if (im) { blocked(t, im); skfx(h, 'sari1f', z.x, z.y, {}); return; }
    const sb = steadyOf(t); if (sb) blocked(t, sb); else if (!t.epic) riftMove(t, z.x, z.y);       // (whoever cannot be moved stays, and is hurt where he stands)
    skfx(h, 'sari1b', t.x, t.y, { x0, y0, tid: t.id, foe: 1 }); dmg(h, t, rrDmg(h, lv), 'magic', { skill: true });
  } else {
    riftMove(t, z.x, z.y); skfx(h, 'sari1b', t.x, t.y, { x0, y0, tid: t.id, foe: 0 });
    heal(h, t, rrHeal(h, lv) + RR_LOST * Math.max(0, z.hp0 - t.hp));
  }
}
/* Hourglass Stasis, once it has landed: the dome (a.stasis: what tickProjs slows their shots in). Every tick, each enemy in it is
   held (the Ironwill Totem shrugs it off) and it is put down once to whoever did it; their turrets and crystal in it are slowed of
   hand; and the heroes of her side in it have their skills come back faster. */
function stasisDome(h, x, y) {
  const S = {};
  const a = zone(h, x, y, { dur: G.kit >= 34 ? HS_T : HS_T0, r: HS_R, tick: HS_TICK, look: 'stasis', c: '#ffd76a', ci: 2,
    hit(e) {
      const im = immuneOf(e); if (im) { blocked(e, im); return; }
      if (!S[e.id]) { S[e.id] = 1; logHold(e, 'slow', Math.max(0.3, a.t), HS_SLOW); }
      if (e.kind === 'hero' && e.dmgLog) e.dmgLog[h.id] = G.t;
      const k = 1 - (e.epic ? HS_SLOW * 0.4 : HS_SLOW); addBuff(e, { k: 'stasis', t: HS_TICK * 2.5, msMul: k, atkMul: k });
    },
    each() {
      for (const u of G.units) if ((u.kind === 'turret' || u.kind === 'crystal') && !u.dead && u.team !== h.team && hyp(u.x - x, u.y - y) <= HS_R + u.r) addBuff(u, { k: 'stasis', t: HS_TICK * 2.5, atkMul: 1 - HS_SLOW });
      for (const p of G.heroes) if (p.team === h.team && !p.dead && hyp(p.x - x, p.y - y) <= HS_R + p.r * 0.6) addBuff(p, { k: 'timeflow', t: HS_TICK * 2.5, cdK: HS_CD });
    } });
  a.stasis = 1; return a;
}
/* Hana (KIT_V 35).
   PMK: Paper Mark, her passive: a basic attack of hers that lands, and each of her skills once for whomever it strikes, lays a mark
   (T seconds; the next one within that time is laid on top). The MAX-th sets them alight: the count starts over and the paper bleeds
   whoever wore it, TICKS times, GAP apart (PVE times as much to a minion or a monster). Whoever has been marked within T is hers to
   leap at, alight or not.
   CRN: Crane Dart: N cranes, FAN of an angle apart, each RANGE far at SPEED and W wide, through everything in its way; a crane
   after the first to strike the same enemy does MORE of the damage. For AGAIN seconds the same button takes her to wherever the
   crane that has got furthest is (or was, when it came down), and cuts whoever is within CUT of the straight line there.
   PST: Paper Storm: R all round her and with her for T seconds, striking every TICK; a shot of the other side's that comes into it is
   gone; a hero of theirs in it cannot make out anything further off than NIGHT_R (blindT) until BLIND after it last struck him.
   TFD: Thousand Fold: a leap of FLY seconds to somebody marked, up to RANGE away; if he is within CATCH of where she comes down he is
   cut, and dies of it if that leaves him under EXEC of his health (not the great monsters). Everybody else of theirs within R of
   him takes SIDE of the blow and is SLOW slower for SLOW_T. */
const PMK_T = 6, PMK_MAX = 3, PMK_TICKS = 3, PMK_GAP = 1, PMK_PVE = 1.6,
  CRN_RANGE = 760, CRN_SPEED = 1650, CRN_W = 62, CRN_N = 3, CRN_FAN = 0.13, CRN_MORE = 0.25, CRN_AGAIN = 4, CRN_CUT = 78, CRN_ARM = 0.15,
  PST_R = 250, PST_T = 2.5, PST_TICK = 0.25, PST_BLIND = 1,
  TFD_RANGE = 640, TFD_FLY = 0.26, TFD_CATCH = 300, TFD_R = 280, TFD_EXEC = 0.15, TFD_SIDE = 0.5, TFD_SLOW = 0.4, TFD_SLOW_T = 2;
const pmBleed = h => 58 + 15 * h.level + 0.5 * h.ad, crnDmg = (h, lv) => L(lv, 150, 36) + 0.55 * h.ad, crnCut = (h, lv) => L(lv, 110, 28) + 0.5 * h.ad,
  pstDmg = (h, lv) => (L(lv, 230, 52) + 0.9 * h.ad) / Math.round(PST_T / PST_TICK), tfdDmg = (h, lv) => G.kit >= 39 ? L(lv, 240, 110) + 0.85 * h.ad : L(lv, 300, 150) + 1.0 * h.ad;       // (KIT_V 39: a lighter blow that costs more, and comes back at once when it kills a hero: see heroDeath)
/* Paper Mark. e.pm: { by: whose, n: how many lie on him (0: just burnt off), until }; e.pb: the paper bleeding him (paperBleed, every
   step). paperOnce: a skill's mark, once for each enemy the cast strikes however many of its blows land (G.cx: the cast). */
function pmOn(h, e) { return !!e.pm && e.pm.by === h.id && e.pm.until > G.t && !e.dead; }
function paperMark(h, e) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || e.away === true) return;
  const im = immuneOf(e); if (im) { blocked(e, im); return; }
  const n = (pmOn(h, e) ? e.pm.n : 0) + 1;
  if (n < PMK_MAX) { e.pm = { by: h.id, n, until: G.t + PMK_T }; skfx(h, 'hanaP', e.x, e.y, { tid: e.id, m: n }); return; }       // (m: how many lie on him now)
  e.pm = { by: h.id, n: 0, until: G.t + PMK_T };
  e.pb = { by: h.id, left: PMK_TICKS, next: G.t + PMK_GAP, amt: pmBleed(h) / PMK_TICKS * (e.kind === 'minion' || e.kind === 'monster' ? PMK_PVE : 1), cx: G.cx };
  skfx(h, 'hanaI', e.x, e.y, { tid: e.id, dur: PMK_TICKS * PMK_GAP });
}
function paperOnce(h, e) { const cx = G.cx; if (cx && cx.h === h) { const S = cx.pm || (cx.pm = {}); if (S[e.id]) return; S[e.id] = 1; } paperMark(h, e); }
function paperBleed(u) {
  const s = u.pb; if (u.dead) { u.pb = null; return; }
  if (G.t >= s.next) { s.next += PMK_GAP; s.left--; const h = unitById(s.by); if (h) { const pc = G.cx; G.cx = s.cx || null; dmg(h, u, s.amt, 'phys', { n: 'Paper Mark', ic: 'papermark', dot: true }); G.cx = pc; } }
  if (u.pb === s && (u.dead || s.left <= 0)) u.pb = null;
}
/* Crane Dart: where the second cast would take her. C (h.re[0].cr): where she threw from and where each crane is or came down. */
function craneFar(C) { let best = null, bd = -1; const n = C.pts.length, m = (n - 1) >> 1; for (let j = 0; j < n; j++) { const q = C.pts[(m + j) % n], d = hyp(q.x - C.x0, q.y - C.y0); if (d > bd + 0.5) { bd = d; best = q; } } return best; }       // (of several as far as each other, the one in the middle of the fan)
function craneStep(h, lv, re) {
  const q = craneFar(re.cr), x0 = h.x, y0 = h.y; if (!q) return false;
  if (re.cr.a) re.cr.a.t = 0; blink(h, q.x, q.y); const dx = h.x - x0, dy = h.y - y0, d = hyp(dx, dy); if (d > 1) h.face = fatan2(dy, dx);
  skfx(h, 'hana0b', h.x, h.y, { x0, y0 });
  for (const e of enemiesIn(h.team, (x0 + h.x) / 2, (y0 + h.y) / 2, d / 2 + CRN_CUT + 60)) {
    const p = segNear(e.x, e.y, x0, y0, h.x, h.y); if (hyp(e.x - p.x, e.y - p.y) > CRN_CUT + e.r * 0.6) continue;
    dmg(h, e, crnCut(h, lv), 'phys', { skill: true }); if (!e.dead) paperOnce(h, e);
  }
  return true;
}
/* Thousand Fold: whom a cast aimed at a point is for: of the heroes she has marked, within reach and in sight, the one nearest that
   point (before KIT_V 41, with no hero marked, a marked minion or monster: now it is cast on heroes alone). foldLand: she has come down. */
function foldPick(h, x, y) {
  let best = null, bd = 1e9;
  for (const e of G.units) {
    if (G.kit >= 41 && e.kind !== 'hero') continue;       // (KIT_V 41: heroes only)
    if (e.team === h.team || !(pmOn(h, e) || h.def.steal) || e.away === true || e.locked || (e.team !== NEUTRAL && !e.vis[h.team]) || hyp(e.x - h.x, e.y - h.y) - e.r > TFD_RANGE) continue;
    const d = hyp(e.x - x, e.y - y) + (e.kind === 'hero' ? 0 : 1e5); if (d < bd) { bd = d; best = e; }
  }
  return best;
}
let FOLD_BY = null;       // (she whose Thousand Fold is landing this instant: a hero who dies of it is hers by the fold, see heroDeath)
function foldLand(h, t, lv) { FOLD_BY = h; try { foldBlow(h, t, lv); } finally { FOLD_BY = null; } }
function foldBlow(h, t, lv) {
  const hit = !!t && !t.dead && t.away !== true && !t.locked && hyp(t.x - h.x, t.y - h.y) <= TFD_CATCH, x = hit ? t.x : h.x, y = hit ? t.y : h.y;
  if (hit) h.face = fatan2(t.y - h.y, t.x - h.x);
  skfx(h, 'hana2', x, y, { r: TFD_R, ang: h.face, tid: hit ? t.id : 0 });
  if (hit) {
    dmg(h, t, tfdDmg(h, lv), 'phys', { skill: true });
    if (!t.dead) { paperOnce(h, t); if (!t.epic && t.hp <= t.maxHp * TFD_EXEC) { skfx(h, 'hana2x', t.x, t.y, { tid: t.id }); dmg(h, t, (t.hp + shieldOf(t)) * 4 + 1, 'true', { skill: true }); } }
  }
  for (const e of enemiesIn(h.team, x, y, TFD_R)) { if (e === t) continue; dmg(h, e, tfdDmg(h, lv) * TFD_SIDE, 'phys', { skill: true }); if (!e.dead) { slow(e, TFD_SLOW, TFD_SLOW_T); paperOnce(h, e); } }
}
/* Vance (KIT_V 37). PR_*: Pressure, the gauge on his boiler (h.pv.pr, 0 to PR_MAX): what a basic attack gives it (HIT; CRIT: one that
   strikes critically), what a skill gives it (CAST) and a shell of his barrage (SHELL); with no shot and no cast for PR_IDLE seconds
   it falls by PR_DECAY a second, and he is PR_MS the quicker while it does. OVP_*: the Overpressure Round, the basic attack a full
   gauge is spent on: how far from him the blast reaches and how wide it is, what share of an enemy's max health it burns away (BURN)
   over BURN_T seconds, a part every BURN_GAP (BURN_CAP in all at the most to anything but a hero).
   SB_*: Siege Blast: its reach and (FAR) its reach on a full gauge, its width and speed, how much weaker it is for each enemy it has
   been through (LESS) and the least it comes down to (MIN), the share of armour a full gauge goes through (PEN), and the scorched
   path a full gauge leaves: how long it lies (PATH_T), how wide, how often it burns whoever is on it (PATH_TICK) and for how long
   whoever it burns is shown (SEE). CZ_*: Cinder Canister: reach, the canister's flight, how wide the burning ground is, how long it
   burns, how often, and how long whoever is caught when it is set off is held (ROOT). RV_*: Recoil Vent, the canister's second
   cast: for how long it is his to cast (T) and from when (ARM), the blast's reach and half its angle, how far it throws them (PUSH),
   its slow and for how long, how far it throws him back (HOP; HOP2 on a full gauge) and for how long the smoke of a full gauge
   hides him (HIDE). SG_*: Siege Barrage: how long he stays anchored at the most (T), how long the braces take to go in (SET), the
   share of every blow that does not reach him (DR), the reach each level adds (RANGE), the attack speed (AS), how long a shell is in
   the air (DELAY), how wide it bursts (R), its crater: how wide, how long it burns and how often; and how far he can be moved
   before the braces give (SLIP). The burst and the crater are the wider as of KIT_V 43 (_WAS: as they were before it). */
const PR_MAX = 100, PR_HIT = 8, PR_CRIT = 12, PR_CAST = 15, PR_SHELL = 20, PR_IDLE = 5, PR_DECAY = 15, PR_MS = 0.15,
  OVP_LEN = 720, OVP_W = 100, OVP_BURN = 0.02, OVP_BURN_T = 3, OVP_BURN_GAP = 0.5, OVP_BURN_CAP = 150,
  SB_RANGE = 860, SB_FAR = 1100, SB_W = 90, SB_SPEED = 2600, SB_LESS = 0.1, SB_MIN = 0.5, SB_PEN = 0.25, SB_PATH_T = 2.5, SB_PATH_W = 120, SB_PATH_TICK = 0.5, SB_SEE = 2,
  CZ_RANGE = 700, CZ_FLY = 0.45, CZ_R = 250, CZ_T = 4, CZ_TICK = 0.5, CZ_ROOT = 0.8,
  RV_T = 5, RV_ARM = 0.25, RV_R = 400, RV_A = 0.55, RV_PUSH = 110, RV_SLOW = 0.4, RV_SLOW_T = 1.5, RV_HOP = 300, RV_HOP2 = 430, RV_HIDE = 1,
  SG_T = 6, SG_SET = 0.45, SG_DR = 0.35, SG_RANGE = [110, 180, 250], SG_AS = 25, SG_DELAY = 0.6, SG_R = 220, SG_PIT_R = 160, SG_R_WAS = 150, SG_PIT_R_WAS = 110, SG_PIT_T = 2, SG_PIT_TICK = 0.5, SG_SLIP = 40;
const ovpDmg = h => 50 + 12 * h.level + 0.25 * h.ad,
  sbDmg = (h, lv) => L(lv, 190, 44) + 0.85 * h.ad, sbBurn = (h, lv) => L(lv, 16, 5) + 0.06 * h.ad,
  czDmg = (h, lv) => (L(lv, 200, 48) + 1.0 * h.ap) / Math.round(CZ_T / CZ_TICK), czSlow = lv => 0.25 + 0.04 * (lv - 1), czBoom = (h, lv) => L(lv, 130, 36) + 0.5 * h.ad,
  rvDmg = (h, lv) => L(lv, 140, 36) + 0.5 * h.ad,
  sgDmg = (h, lv) => L(lv, 110, 60) + 1.0 * h.ad, sgBurn = (h, lv) => L(lv, 14, 8) + 0.05 * h.ad, sgRange = lv => SG_RANGE[clamp(lv, 1, SG_RANGE.length) - 1];
/* Pressure. prAdd: so much more of it (and the boiler is busy: h.pv.act, the moment of his last shot or cast, from which the wait
   for it to vent is counted). prFull: the gauge is full. */
function prAdd(h, n) { const p = h.pv.pr || 0, q = Math.min(PR_MAX, p + n); h.pv.pr = q; h.pv.act = G.t; if (q >= PR_MAX && p < PR_MAX) skfx(h, 'vanceF', h.x, h.y, { id: h.id }); }
function prFull(h) { return (h.pv.pr || 0) >= PR_MAX; }
/* The Overpressure Round. The blast is there at once: from him through whoever he shot at and on to OVP_LEN, through everybody in
   its way. Each of them takes the attack itself (apply: all that a basic attack of his does), the round's own damage on top, and is
   left burning (cinderBurn). A Cinder Zone of his that the blast goes through goes up (cinderLit). */
function overRound(h, t, apply) {
  const ang = fatan2(t.y - h.y, t.x - h.x), x0 = h.x, y0 = h.y, x1 = x0 + fcos(ang) * OVP_LEN, y1 = y0 + fsin(ang) * OVP_LEN;
  skfx(h, 'vanceP', x0, y0, { ang, len: OVP_LEN, id: h.id }); sfx('cannon', x0, y0);
  for (const e of enemiesIn(h.team, (x0 + x1) / 2, (y0 + y1) / 2, OVP_LEN / 2 + OVP_W)) {
    if (e !== t && segDist(e.x, e.y, x0, y0, x1, y1) > OVP_W / 2 + e.r * 0.6) continue;
    apply(e);
    if (!e.dead) dmg(h, e, ovpDmg(h), 'phys', { n: 'Overpressure Round', ic: 'pressure' });
    if (!e.dead) cinderBurn(h, e);
  }
  for (const a of G.areas) if (a.cz && a.src === h && a.t > 0 && segDist(a.x, a.y, x0, y0, x1, y1) <= a.r) cinderBoom(h, a);
}
/* Alight from an Overpressure Round. e.cb = { by: whose, left: how many parts are to come, next: when, amt: each part }. cinderTick:
   every step, for whoever burns. */
function cinderBurn(h, e) {
  if (e.kind === 'turret' || e.kind === 'crystal' || e.away === true) return;
  let a = e.maxHp * OVP_BURN; if (e.kind !== 'hero' && a > OVP_BURN_CAP) a = OVP_BURN_CAP;
  const n = Math.round(OVP_BURN_T / OVP_BURN_GAP);
  e.cb = { by: h.id, left: n, next: G.t + OVP_BURN_GAP, amt: a / n }; skfx(h, 'vanceB', e.x, e.y, { tid: e.id, dur: OVP_BURN_T });
}
function cinderTick(u) {
  const s = u.cb; if (u.dead) { u.cb = null; return; }
  if (G.t >= s.next) { s.next += OVP_BURN_GAP; s.left--; const h = unitById(s.by); if (h) dmg(h, u, s.amt, 'magic', { n: 'Overpressure Round', ic: 'pressure', dot: true, noVamp: true }); }
  if (u.cb === s && (u.dead || s.left <= 0)) u.cb = null;
}
/* Siege Blast. On a full gauge (over) it spends the gauge: it goes further, through a part of their armour, shows whoever it
   strikes, sets off his Cinder Zones on its way, and leaves a scorched path behind it: an area whose ground is the line from where
   he fired (x0, y0) to where the blast has got to (x1, y1), which burns and shows whoever stands on it (scorchTick). */
function siegeBlast(h, lv, ang) {
  const over = prFull(h), len = over ? SB_FAR : SB_RANGE, base = sbDmg(h, lv); let z = null, n = 0;
  if (over) {
    h.pv.pr = 0;
    z = zone(h, h.x, h.y, { dur: SB_PATH_T, r: 0, tick: SB_PATH_TICK, look: 'scorch', c: '#ff8a2a', ci: 0, hit() {}, each(a) { scorchTick(h, a, lv); } });
    z.x0 = z.x1 = h.x; z.y0 = z.y1 = h.y; z.w = SB_PATH_W;
  }
  skfx(h, 'vance0', h.x, h.y, { ang, len, over: over ? 1 : 0, id: h.id });
  lineProj(h, ang, { speed: SB_SPEED, range: len, w: SB_W, pierce: true, look: over ? 'moltenx' : 'molten', c: '#ff8a2a', ci: 0,
    step(p) { if (z) { z.x1 = p.x; z.y1 = p.y; cinderLit(h, p.x, p.y); } },
    hit(e) {
      dmg(h, e, base * Math.max(SB_MIN, 1 - SB_LESS * n), 'phys', over ? { skill: true, penP: SB_PEN } : { skill: true }); n++;
      if (over && !e.dead) e.revealT = Math.max(e.revealT || 0, G.t + SB_SEE);
    } });
}
function scorchTick(h, a, lv) {
  for (const e of enemiesIn(h.team, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, hyp(a.x1 - a.x0, a.y1 - a.y0) / 2 + a.w)) {
    if (segDist(e.x, e.y, a.x0, a.y0, a.x1, a.y1) > a.w / 2 + e.r * 0.6) continue;
    dmg(h, e, sbBurn(h, lv), 'magic', { skill: true }); if (!e.dead) e.revealT = Math.max(e.revealT || 0, G.t + SB_SEE);
  }
}
/* Cinder Canister. The canister comes down and the ground burns (a.cz: a Cinder Zone, a.lv: the level it was thrown at): enemies on
   it are burnt and slowed. Thermal Reaction: an Overpressure Round or a Siege Blast on a full gauge that goes through it sets it
   off (cinderLit: any of his that this point lies on; cinderBoom: this one), which is the end of the zone: everybody on it is
   struck and held where he stands. */
function cinderZone(h, x, y, lv) {
  const a = zone(h, x, y, { dur: CZ_T, r: CZ_R, tick: CZ_TICK, look: 'cinder', c: '#ffb347', ci: 1, hit(e) { dmg(h, e, czDmg(h, lv), 'magic', { skill: true }); if (!e.dead) slow(e, czSlow(lv), CZ_TICK + 0.25); } });
  a.cz = true; a.lv = lv; return a;
}
function cinderLit(h, x, y) { for (const a of G.areas) if (a.cz && a.src === h && a.t > 0 && hyp(a.x - x, a.y - y) <= a.r) cinderBoom(h, a); }
function cinderBoom(h, a) {
  a.t = 0; const pc = G.cx; G.cx = a.cx || pc; skfx(h, 'vance1x', a.x, a.y, { r: a.r });
  for (const e of enemiesIn(h.team, a.x, a.y, a.r)) { dmg(h, e, czBoom(h, a.lv), 'phys', { skill: true }); if (!e.dead) root(e, CZ_ROOT); }
  G.cx = pc;
}
/* Recoil Vent: the blast in front of him throws them back a little and slows them, and throws him back the other way (not while
   he is held fast). On a full gauge it throws him further and the smoke of it hides him (smokeOn: the cloak Sorrel's cape is, for
   RV_HIDE seconds; a shot, a cast or a blow that lands shows him again). The gauge is not spent on it. Anchored, it pulled his
   braces up before KIT_V 44; since, he takes them with him (siegeMoved). */
function smokeOn(h) { addBuff(h, { k: 'camo', t: RV_HIDE }); h.camo = true; h.revealT = 0; h.vis[1 - h.team] = false; fx('camo', h.x, h.y, { id: h.id, on: 1 }); }
function recoilVent(h, lv, ang) {
  const over = prFull(h), c = fcos(ang), s = fsin(ang), hop = over ? RV_HOP2 : RV_HOP;
  if (h.siege && G.kit < 44) siegeEnd(h);
  skfx(h, 'vance1v', h.x, h.y, { ang, r: RV_R, hop, over: over ? 1 : 0, id: h.id });
  for (const e of enemiesInCone(h.team, h.x, h.y, RV_R, ang, RV_A)) {
    dmg(h, e, rvDmg(h, lv), 'phys', { skill: true }); if (e.dead) continue;
    slow(e, RV_SLOW, RV_SLOW_T);
    if (!e.epic) { const dx = e.x - h.x, dy = e.y - h.y, d = hyp(dx, dy) || 1; pullTo(e, e.x + dx / d * RV_PUSH, e.y + dy / d * RV_PUSH, 0.2); }
  }
  if (h.rootT <= 0) { leapTo(h, h.x - c * hop, h.y - s * hop, 0.32, () => {}); h.leap.h = 60; }
  if (over) smokeOn(h); else h.revealT = G.t + 1.2;
}
/* Siege Barrage. h.siege = { until, set: when the braces are in, lv, x y: where he anchored, free: he has let go of the stick since }.
   Anchored he reaches further, fires faster and is the harder to hurt (dmg), and stays where he is: a basic attack of his is a
   shell (siegeShell, from the sim's fireBasic) that comes down where his target stood, on everybody there, and leaves a crater that
   burns. A turret or a crystal shot at takes the shell whole. It ends with its time, when he moves (siegeHold: the stick, once he
   has let go of it and the braces are in), when he is called out or moved more than SG_SLIP from his anchor, with his Recoil Vent,
   or when the skill is cast again.
   As of KIT_V 38 the stick no longer lifts the braces: it points the guns (siegePoint, from the sim's playerControl). While it is
   held he shells whoever of theirs in his reach stands nearest the way it points, within SG_AIM of it to either side (a hero
   before a minion or a wall that is SG_AIM_HERO nearer the line), and nobody if nobody is that way: he turns to where it points
   and waits. Let go, he keeps to whoever he was shelling. Standing down is the second cast, Recoil Vent, or the time running out.
   As of KIT_V 43, with nobody that way he does not wait: he shells the ground as far that way as he reaches (siegeGround: S.gx,
   S.gy, the sim's tickHero), and so he does too when told to attack with nobody in his reach (straight ahead). Whoever of theirs
   comes into his reach once the stick is let go is shelled before the ground.
   As of KIT_V 44 the braces go with him wherever he takes himself (a Flicker, his Recoil Vent, a Teleport: siegeMoved, from the
   sim's blink, its leaps and tpTick): they go in again where he is, and his guns are laid as they were. What ends it instead is
   being held by an enemy: stunned, thrown into the air, pushed or pulled, or called out (Vance's tick: what breaks a Teleport on
   its way breaks this too). Being moved some other way, more than SG_SLIP, still lifts them. */
const SG_AIM = 0.6, SG_AIM_COS = Math.cos(0.6), SG_AIM_HERO = 60;
function siegePoint(h, mx, my) {
  let best = null, bs = 1e9;
  for (const u of G.units) {
    if (!canTarget(h, u)) continue; const dx = u.x - h.x, dy = u.y - h.y, d = hyp(dx, dy) || 1; if (d - u.r > reachTo(h, u)) continue;
    const c = (dx * mx + dy * my) / d; if (c < SG_AIM_COS) continue;
    const sc = (1 - c) * 1000 - (u.kind === 'hero' ? SG_AIM_HERO : 0) + d * 0.02;
    if (sc < bs) { bs = sc; best = u; }
  }
  h.atkTarget = best; h.chase = false; if (!best && h.windT <= 0) h.face = fatan2(my, mx);
  if (G.kit >= 43) siegeGround(h, best ? null : fatan2(my, mx));
}
function siegeGround(h, ang) {       // where his guns are laid with nobody to shell (ang: the way; null: none)
  const S = h.siege; if (!S) return; if (ang == null) { S.gx = S.gy = null; return; }
  const r = h.range - 20; S.gx = clamp(h.x + fcos(ang) * r, 60, W - 60); S.gy = clamp(h.y + fsin(ang) * r, 60, W - 60);
}
function siegeMoved(h) {       // he has moved himself, at anchor (KIT_V 44): the braces go in again where he is, the ground he was shelling moved with him
  const S = h.siege; if (!S || G.kit < 44) return; const dx = h.x - S.x, dy = h.y - S.y; S.x = h.x; S.y = h.y;
  if (S.gx != null) { S.gx = clamp(S.gx + dx, 60, W - 60); S.gy = clamp(S.gy + dy, 60, W - 60); }
}
function siegeOn(h, lv) {
  h.siege = { until: G.t + SG_T, set: G.t + SG_SET, lv, x: h.x, y: h.y, free: false, gx: null, gy: null };
  addBuff(h, { k: 'siege', t: SG_T + 0.3, range: sgRange(lv), as: SG_AS });
  h.castLock = SG_SET; h.atkTarget = null; h.windT = 0;
  h.re[2] = { until: G.t + SG_T, ready: G.t + SG_SET + 0.25 };
  skfx(h, 'vance2a', h.x, h.y, { id: h.id, dur: SG_T, set: SG_SET });
}
function siegeEnd(h) {
  if (!h.siege) return; h.siege = null; h.buffs = h.buffs.filter(b => b.k !== 'siege'); h.re[2] = null; h.windT = 0;
  if (!h.dead) skfx(h, 'vance2z', h.x, h.y, { id: h.id });
}
function siegeHold(h) {
  const S = h.siege; if (h.tauntT > 0) { siegeEnd(h); return; }
  if (G.kit >= 38) { h.mvx = h.mvy = 0; h.chase = false; return; }       // (the stick points the guns: siegePoint)
  if (h.mvx || h.mvy) { if (S.free && G.t >= S.set) { siegeEnd(h); return; } h.mvx = h.mvy = 0; } else if (G.t >= S.set) S.free = true;
  h.chase = false;
}
function siegeShell(h, t) {
  const S = h.siege, lv = S.lv, x = t.x, y = t.y, wall = t.kind === 'turret' || t.kind === 'crystal', def = h.def.skills[2], pc = G.cx;
  if (h.camo) camoOff(h); prAdd(h, PR_SHELL);
  G.cx = { h, n: def.name, ic: def.ic, c: def.c };
  skfx(h, 'vance2s', h.x, h.y, { x1: x, y1: y, t: SG_DELAY, id: h.id }); sfx('mortar', h.x, h.y);
  const k43 = G.kit >= 43;
  delayAoE(h, x, y, { delay: SG_DELAY, r: k43 ? SG_R : SG_R_WAS, c: '#ff8a2a', ci: 2, n: 'vance2', look: 'shell',
    hit(e) { dmg(h, e, sgDmg(h, lv), 'phys', { skill: true }); },
    done() {
      if (wall && !t.dead) dmg(h, t, sgDmg(h, lv), 'phys', { basic: true });
      const z = zone(h, x, y, { dur: SG_PIT_T, r: k43 ? SG_PIT_R : SG_PIT_R_WAS, tick: SG_PIT_TICK, look: 'crater', c: '#ff8a2a', ci: 2, hit(e) { dmg(h, e, sgBurn(h, lv), 'magic', { skill: true }); } }); z.acc = 0;
    } });
  G.cx = pc;
}
/* Golgoth (KIT_V 45), the Rot-Behemoth: a hulk of root and bark under moss and glowing fungus. Decomposition: every DC_CD a spore pod
   sprouts beside him (h.pv.sp: his pods, oldest first, each a place and the prop that is drawn there; DC_MAX at most, DC_T each),
   and while he stands within DC_R of one he mends a share of his max health a second and has more armour and magic resist, more of
   both at the levels in DC_LV (decompTick; h.pv.near: he is by one). Overgrowth: roots that run along the ground through everything
   in their way and hold the first thing they reach. Spore Burst: a cloud round him that hurts, blinds the heroes in it (blindT, as
   Hana's storm does) and mends him by a share of what it did. Mycelial Onslaught: the ground erupts where he points MO_DELAY later,
   throws everybody there into the air and leaves the rot in them (u.rot: rotOn, rotTick), which burns and slows for MO_ROT_T. */
const DC_CD = 5, DC_MAX = 3, DC_T = 6, DC_R = 280, DC_DROP = 90, DC_LV = [1, 7, 13], DC_HEAL = [0.015, 0.025, 0.035], DC_DEF = [15, 30, 45],
  OG_RANGE = 760, OG_SPEED = 1400, OG_W = 100,
  SPB_R = 320, SPB_BLIND = 1.5, SPB_HEAL = 0.35, SPB_PVE = 0.15,
  MO_RANGE = 650, MO_R = 300, MO_DELAY = 0.6, MO_AIR = 1.25, MO_LIFT = 170, MO_ROT_T = 4, MO_ROT_GAP = 0.5, MO_ROT_HP = 0.02, MO_ROT_CAP = 120;
/* what a hero has over what its level alone would give it: from what it carries and what is on it now */
function bonusAd(h) { const b = h.def.base; return Math.max(0, h.ad - (b.ad + b.adG * (h.level - 1))); }
function bonusHp(h) { const b = h.def.base; return Math.max(0, h.maxHp - (b.hp + b.hpG * (h.level - 1))); }
const ogDmg = (h, lv) => L(lv, 80, 32) + 0.8 * bonusAd(h) + 0.04 * h.maxHp, ogRoot = lv => L(lv, 1.25, 0.12),
  spbDmg = (h, lv) => L(lv, 65, 28) + 0.5 * h.ap + 0.05 * bonusHp(h),
  moDmg = (h, lv) => L(lv, 180, 100) + 0.7 * h.ap + 0.08 * bonusHp(h), moRot = lv => L(lv, 25, 20), moSlow = lv => L(lv, 0.35, 0.1);
function dcTier(h) { return h.level >= DC_LV[2] ? 2 : h.level >= DC_LV[1] ? 1 : 0; }
function sporeLive(h) { const g = h.pv.sp || (h.pv.sp = []); for (let i = g.length - 1; i >= 0; i--) if (!(g[i].a.t > 0)) g.splice(i, 1); return g; }
function sporeSprout(h) {
  const g = sporeLive(h); while (g.length >= DC_MAX) g.shift().a.t = 0;
  const n = h.pv.spN = (h.pv.spN | 0) + 1, ang = h.face + Math.PI * 0.5 + n * 2.39996;       // (round him, each a golden angle on from the one before)
  const p = clampWalk(h.x, h.y, h.x + fcos(ang) * DC_DROP, h.y + fsin(ang) * DC_DROP), a = prop(h, p.x, p.y, { dur: DC_T, look: 'spore', ci: 1, ang });
  g.push({ x: p.x, y: p.y, a }); skfx(h, 'golgothP', p.x, p.y, { x0: h.x, y0: h.y });
}
function decompTick(h, dt) {
  if (G.t >= (h.pv.spAt || 0)) { h.pv.spAt = G.t + DC_CD; sporeSprout(h); }
  const g = sporeLive(h); let near = false; for (const s of g) if (hyp(h.x - s.x, h.y - s.y) <= DC_R) { near = true; break; }
  h.pv.near = near; if (!near) return;
  const k = dcTier(h); addBuff(h, { k: 'decomp', t: 0.25, armor: DC_DEF[k], mr: DC_DEF[k], aura: '#8dff8a', ci: 1 });
  let rg = h.maxHp * DC_HEAL[k]; if (hasBuff(h, 'wither')) rg *= WITHER_K; h.hp = Math.min(h.maxHp, h.hp + rg * dt);       // (withered: what he mends this way too)
}
/* Spore Burst on an enemy in the cloud that is still standing: a hero (or an echo of one) is blinded, unless nothing can hold him */
function sporeHit(h, e, S) {
  if (e.kind !== 'hero' && e.kind !== 'clone') return;
  const im = immuneOf(e); if (im) { blocked(e, im); return; }
  logHold(e, 'dark', SPB_BLIND); e.blindT = Math.max(e.blindT || 0, G.t + SPB_BLIND); skfx(h, 'golgoth1h', e.x, e.y, { tid: e.id, dur: SPB_BLIND });
}
/* The rot of a Mycelial Onslaught. u.rot = { by: whose, lv, left: how many parts are to come, next: when }: rotTick, every step. */
function rotOn(h, e, lv) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || e.away === true) return;
  e.rot = { by: h.id, lv, left: Math.round(MO_ROT_T / MO_ROT_GAP), next: G.t + MO_ROT_GAP };
  slow(e, moSlow(lv), MO_ROT_T); skfx(h, 'golgothR', e.x, e.y, { tid: e.id, dur: MO_ROT_T });
}
function rotTick(u) {
  const s = u.rot; if (u.dead) { u.rot = null; return; }
  if (G.t >= s.next) {
    s.next += MO_ROT_GAP; s.left--; const h = unitById(s.by);
    if (h) { let p = u.maxHp * MO_ROT_HP; if (u.kind !== 'hero' && p > MO_ROT_CAP) p = MO_ROT_CAP; dmg(h, u, (moRot(s.lv) + p) * MO_ROT_GAP, 'magic', { n: 'Rot', ic: 'mycelial', dot: true, noVamp: true }); }
  }
  if (u.rot === s && (u.dead || s.left <= 0)) u.rot = null;
}
/* Zarek (KIT_V 48), the Fulgurite Conduit: a young storm-mage in a navy greatcoat and brass, who throws darts of lightning-glass. The
   first hero with four skills (Q W E R: see SK_W). Ionic Circuit: what his skills hit is charged (u.ion = { by, until, live }) for
   IC_T, and every IC_GAP each charged enemy within IC_R of him or of another charged enemy is in his circuit: current runs to it and
   burns it (circuitTick; live: it was in the circuit at the last tick). A link that closes gives him back a share of his missing mana,
   once a second at most. His spires and rods are the circuit's nodes (h.pv.zn: { x, y, a, k }, k 'spire' or 'rod'): Arcing Discharge
   ricochets off one at the nearest enemy hero, and the circuit burns harder near a spire. Grounding Spire: a blast where it lands, and
   the spire stays (ZW_MAX at most). Voltage Tether: two rods ZE_W apart across where he points, three beams between them; whoever
   crosses the beams (or stands on them as they go up) is struck, held and charged, once a tether. Fulgurite Cataclysm: four spires in a
   diamond round where he points, then a thunderbolt in the middle; whoever is in his circuit there is stunned and struck harder. */
const IC_T = 5, IC_GAP = 0.5, IC_R = 560, IC_MP = 0.03, IC_MP_GAP = 1,
  ZQ_RANGE = 850, ZQ_SPEED = 1900, ZQ_W = 70, ZQ_NODE = 60, ZQ_RIC_R = 620, ZQ_RIC_K = 1.25,
  ZW_RANGE = 750, ZW_R = 220, ZW_DELAY = 0.3, ZW_SLOW = 0.3, ZW_SLOW_T = 1.5, ZW_T = 8, ZW_MAX = 2, ZW_AMP_R = 380, ZW_AMP = 0.4,
  ZE_RANGE = 700, ZE_W = 440, ZE_T = 4.5, ZE_BAND = 34, ZE_ROOT = 1.25,
  ZR_RANGE = 750, ZR_R = 320, ZR_DELAY = 0.9, ZR_STUN = 1.5, ZR_K = 1.2;
const icDmg = h => 30 + 8 * (h.level - 1) + 0.2 * h.ap,
  zqDmg = (h, lv) => L(lv, 230, 90) + 0.65 * h.ap, zwDmg = (h, lv) => L(lv, 200, 85) + 0.55 * h.ap,
  zeDmg = (h, lv) => L(lv, 210, 80) + 0.6 * h.ap, zrDmg = (h, lv) => L(lv, 480, 240) + 0.85 * h.ap;
function ionOn(h, e) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || e.away === true || e.team === h.team) return;
  const was = e.ion && e.ion.by === h.id && e.ion.until > G.t; e.ion = { by: h.id, until: G.t + IC_T, live: was ? e.ion.live : 0 };
  if (!was) skfx(h, 'zarekI', e.x, e.y, { tid: e.id, dur: IC_T });
}
const ionOf = (h, e) => !!(e.ion && e.ion.by === h.id && e.ion.until > G.t && !e.dead);
const zLinked = (h, e) => ionOf(h, e) && e.ion.live > G.t;
function zNodes(h) { const n = h.pv.zn || (h.pv.zn = []); for (let i = n.length - 1; i >= 0; i--) if (!(n[i].a.t > 0)) n.splice(i, 1); return n; }
function zNode(h, x, y, a, k) { zNodes(h).push({ x, y, a, k, id: h.pv.zk = (h.pv.zk | 0) + 1 }); }
function zAmp(h, e) { for (const q of zNodes(h)) if (q.k === 'spire' && hyp(e.x - q.x, e.y - q.y) <= ZW_AMP_R) return 1 + ZW_AMP; return 1; }
function circuitTick(h) {
  if (G.t < (h.pv.icAt || 0)) return; h.pv.icAt = G.t + IC_GAP;
  const C = []; for (const u of G.units) if (ionOf(h, u) && !(u.kind === 'hero' && !u.vis[h.team])) C.push(u);
  if (!C.length) return;
  const links = [], d0 = IC_R * IC_R; let fresh = false;
  for (const e of C) {
    let best = null, bd = d0; const dh = (e.x - h.x) ** 2 + (e.y - h.y) ** 2; if (dh <= bd) { bd = dh; best = h; }
    for (const q of C) if (q !== e) { const d = (e.x - q.x) ** 2 + (e.y - q.y) ** 2; if (d < bd) { bd = d; best = q; } }
    if (!best) continue;
    const k = zAmp(h, e); links.push(e.id, best.id, k > 1 ? 1 : 0); if (!(e.ion.live > G.t)) fresh = true;
    e.ion.live = G.t + IC_GAP + 0.1;
  }
  if (!links.length) return;
  for (let i = 0; i < links.length; i += 3) { const e = unitById(links[i]); if (e && !e.dead) dmg(h, e, icDmg(h) * IC_GAP * (links[i + 2] ? 1 + ZW_AMP : 1), 'magic', { n: 'Ionic Circuit', ic: 'ioniccircuit', dot: true, noVamp: true }); }
  if (fresh && G.t >= (h.pv.icMp || 0)) { h.pv.icMp = G.t + IC_MP_GAP; h.mp = Math.min(h.maxMp, h.mp + (h.maxMp - h.mp) * IC_MP); }
  skfx(h, 'zarekC', h.x, h.y, { L: links, dur: IC_GAP + 0.05 });
}
/* A spire of his: one of Grounding Spire's (kept: ZW_MAX at most, the oldest gives way), or one of the four of a Cataclysm (brief). */
function zSpire(h, x, y, dur, keep) {
  const p = nearestWalkable(x, y), a = prop(h, p.x, p.y, { dur, look: 'zspire', ci: 3, ang: h.face }); a.brief = !keep;
  if (keep) { const w = h.pv.zw || (h.pv.zw = []); for (let i = w.length - 1; i >= 0; i--) if (!(w[i].t > 0)) w.splice(i, 1); while (w.length >= ZW_MAX) w.shift().t = 0; w.push(a); }
  zNode(h, p.x, p.y, a, 'spire'); return a;
}
/* Arcing Discharge: the bolt, and (off a spire or a rod, once) its ricochet at the nearest enemy hero, a quarter harder */
function zBolt(h, lv, x, y, ang, range, ric) {
  const p = lineProj(h, ang, { speed: ZQ_SPEED, range, w: ZQ_W, look: 'zbolt', c: '#7fe6ff', ci: 0, quiet: true, big: ric,
    hit(e, q) { dmg(h, e, zqDmg(h, lv) * (ric ? ZQ_RIC_K : 1), 'magic', { skill: true }); skfx(h, 'zarek0h', q.x, q.y, { ang: q.ang, ric: ric ? 1 : 0 }); },
    step: ric ? null : q => {
      for (const n of zNodes(h)) {
        if (q.used && q.used[n.id]) continue; if (hyp(q.x - n.x, q.y - n.y) > ZQ_NODE) continue;
        (q.used || (q.used = {}))[n.id] = 1;
        let best = null, bd = ZQ_RIC_R; for (const e of G.heroes) if (e.team !== h.team && !e.dead && e.vis[h.team] && !q.hitIds[e.id] && e.away !== true) { const d = hyp(e.x - n.x, e.y - n.y); if (d < bd) { bd = d; best = e; } }
        if (!best) continue;
        q.left = 0; const a2 = fatan2(best.y - n.y, best.x - n.x); skfx(h, 'zarek0r', n.x, n.y, { ang: a2, k: n.k });
        zBolt(h, lv, n.x, n.y, a2, ZQ_RIC_R + 80, true); return;
      }
    } });
  p.x = x + fcos(ang) * 30; p.y = y + fsin(ang) * 30; return p;
}
/* Voltage Tether: the beams between its two rods. Whoever is on them, or crosses them between two steps, is struck (once a tether). */
function zTetherHit(h, lv, a, e) {
  if (a.hitIds[e.id]) return;
  const dx = e.x - a.x1, dy = e.y - a.y1, al = dx * a.ux + dy * a.uy, sd = dy * a.ux - dx * a.uy, pv = a.side[e.id]; a.side[e.id] = sd;
  if (al < -e.r * 0.5 || al > ZE_W + e.r * 0.5) return;
  if (!(Math.abs(sd) <= ZE_BAND + e.r * 0.5 || (pv != null && pv * sd < 0))) return;
  a.hitIds[e.id] = 1; dmg(h, e, zeDmg(h, lv), 'magic', { skill: true }); if (e.dead) return;
  root(e, ZE_ROOT); skfx(h, 'zarek1h', e.x, e.y, { tid: e.id, dur: e.rootT > 0 ? e.rootT : 0.4, x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 });
}
/* Nerith (KIT_V 51), the Tidebell: a sea-witch grown together with a great jellyfish, who has no feet and drifts over the ground.
   Nettle: her basic attacks and every strike of her skills leave a nettle on heroes and monsters (e.nt = { by, n, until }); the
   NT_MAX-th numbs whoever carries them (u.numbT: it deals NUMB_K less until then, whatever it strikes with: dmg) and lets a drop
   fall that mends the friend near her who is worst hurt. Ebb and Flow: a wave that runs out and comes back to wherever she is by
   then, dragging what it meets on the way home. Drift Bubble: slow and wide; a friend it passes over is shielded, the first enemy
   hero it reaches is carried off inside it, and it bursts. Drowned Hour: a pool that hinders the one side and bears up the other,
   and when its time is up the water goes down in the middle of it and takes everybody along. */
const NT_MAX = 4, NT_T = 5, NUMB_T = 2.5, NUMB_K = 0.2, NUMB_SLOW = 0.3, NT_MEND_R = 700,
  NQ_RANGE = 740, NQ_W = 170, NQ_SPEED = 1150, NQ_BACK = 1000, NQ_K = 0.7, NQ_DRAG = 190,
  NB_RANGE = 660, NB_W = 140, NB_SPEED = 640, NB_HOLD = 1.1, NB_CARRY = 230, NB_POP = 210, NB_SH_T = 3.5,
  NR_RANGE = 680, NR_R = 420, NR_T = 3.5, NR_TICK = 0.5, NR_STUN = 1, NR_MS = 1.2;
const ntDmg = h => 45 + 10 * h.level + 0.25 * h.ap, ntMend = h => 50 + 9 * h.level + 0.25 * h.ap,
  nqDmg = (h, lv) => L(lv, 150, 40) + 0.5 * h.ap, nqMend = (h, lv) => L(lv, 80, 22) + 0.25 * h.ap,
  nbDmg = (h, lv) => L(lv, 190, 48) + 0.6 * h.ap, nbShield = (h, lv) => L(lv, 150, 42) + 0.45 * h.ap,
  nrDmg = (h, lv) => L(lv, 42, 20) + 0.1 * h.ap, nrMend = (h, lv) => L(lv, 26, 12) + 0.06 * h.ap, nrEnd = (h, lv) => L(lv, 200, 110) + 0.5 * h.ap;
function nettle(h, e) {
  if (h.dead || e.dead || e.team === h.team || (e.kind !== 'hero' && e.kind !== 'monster' && !e.fk) || e.away === true || e.numbT > G.t) return;
  const im = immuneOf(e); if (im) { blocked(e, im); return; }
  const s = e.nt && e.nt.by === h.id && e.nt.until > G.t ? e.nt : null, n = s ? s.n + 1 : 1;
  if (n < NT_MAX) { e.nt = { by: h.id, n, until: G.t + NT_T }; skfx(h, 'nerithN', e.x, e.y, { tid: e.id, n }); return; }
  e.nt = null; e.numbT = G.t + NUMB_T; skfx(h, 'nerithX', e.x, e.y, { tid: e.id, dur: NUMB_T }); sfx('zap', e.x, e.y); slow(e, NUMB_SLOW, NUMB_T);
  let low = null, lf = 1; for (const p of alliesIn(h.team, h.x, h.y, NT_MEND_R)) { const f = p.hp / p.maxHp; if (f < lf) { lf = f; low = p; } }
  if (low) { heal(h, low, ntMend(h)); skfx(h, 'nerithD', low.x, low.y, { tid: low.id, x0: e.x, y0: e.y }); }
  dmg(h, e, ntDmg(h), 'magic', { n: 'Nettle', ic: 'nettle', noVamp: true });
}
/* Ebb and Flow, coming home: whoever it meets is struck again and dragged along with it, never past her */
function nEbb(h, lv, x, y) {
  if (h.dead) return;
  retProj(h, x, y, { speed: NQ_BACK, w: NQ_W, look: 'ebb', c: '#5fe0ff', ci: 0,
    hit(e) {
      dmg(h, e, nqDmg(h, lv) * NQ_K, 'magic', { skill: true }); if (e.dead || e.epic) return;
      const d = hyp(h.x - e.x, h.y - e.y), k = Math.min(NQ_DRAG, d - 100); if (k > 20) pullTo(e, e.x + (h.x - e.x) / d * k, e.y + (h.y - e.y) / d * k, 0.28);
    } });
}
/* Drift Bubble, with a hero in it: off the ground and carried the way it was going, for as long as he is held; then it bursts */
function nCatch(h, lv, e, ang) {
  if (!knockUp(e, NB_HOLD, 95)) { dmg(h, e, nbDmg(h, lv), 'magic', { skill: true }); skfx(h, 'nerith1x', e.x, e.y, { r: NB_POP }); return; }
  const t = Math.max(0.2, Math.min(NB_HOLD, e.stunT)); pullTo(e, e.x + fcos(ang) * NB_CARRY, e.y + fsin(ang) * NB_CARRY, t);
  skfx(h, 'nerith1h', e.x, e.y, { tid: e.id, dur: t });
  delayAoE(h, e.x, e.y, { delay: t, r: NB_POP, follow: e, c: '#b9a4ff', ci: 1, n: 'nerith1x', look: 'bubblepop', hit(u) { dmg(h, u, nbDmg(h, lv), 'magic', { skill: true }); if (!u.dead) slow(u, 0.3, 1); } });
}
/* Sable (KIT_V 52), the Clockwork Falconer: a marksman who fights with a flock. HK_*: her Clockwork Hawks: HK_N of her own and HK_ROYAL
   more while her ultimate has them out; how long one needs after a dive (HK_REST, at the attack speed she was born with: quicker hands
   wind them up quicker) and how far from her they obey (HK_CMD). h.pv.hk: one entry for each hawk: { i, at: from when it is ready, a: the
   patrol it is on, w: the Brass Screen it is in, ry: a royal one }; where a hawk is at any moment is hawkAt.
   AL_*: Aether Lock, the mark on whoever they are after (e.al = { by, until, b: laid by a shot of hers }): her shots lay it on one at a
   time, her skills on everybody they strike. Synchronized Dive: with each shot of hers a hawk that is ready dives (hawkDive), at
   whoever she shot at; but if that is no hero, and one of theirs is locked and in sight within HK_CMD of her, at them.
   RF_*: Razor-Feather Volley: the flare, and the feathers every hawk looses at the first hero it strikes (or at where it ends): how many
   each, how wide their fan, how far and how fast they go, what one after the first does to the same enemy.
   SKP_*: Skyward Patrol: a hawk over a place: how far off, what it sees, how long, the pause between two casts, how soon after one a second press is the call home (TAP), how near its post
   somebody must be for it to dive; its darts' slow; the way home: how wide and fast, and how long what it cuts stays locked.
   AW_*: Aegis Wing: the vault, the screen's time, how wide it is for each hawk in it, from when it is up; the burst: how far, half its
   angle, how far it throws.
   SRK_*: Sovereign's Reckoning: reach, the ground the flare looks over, how near a hero must be to the point itself to be the one meant,
   how long the quarry is in plain sight; the spiral: time, tick, reach, slow; the fall of it, what the quarry's wounds add at the most
   and at what health; how long after it a death still counts, and how long the royal hawks then stay. */
const HK_N = 3, HK_ROYAL = 3, HK_REST = 0.85, HK_CMD = 850, HK_SPEED = 1750, HK_K = 0.35, HK_SHOT = 0.7, HK_LOW = 0.35, HK_CRIT = 1.35, AL_T = 4,
  RF_RANGE = 850, RF_W = 76, RF_SPEED = 2100, RF_LOCK = 3, RF_N = 3, RF_FAN = 0.085, RF_FW = 46, RF_FSPEED = 2000, RF_FAR = 1150, RF_MORE = 0.4,
  SKP_RANGE = 950, SKP_R = 400, SKP_T = 10, SKP_GAP = 1.5, SKP_TAP = 0.9, SKP_DIVE = 700, SKP_SLOW = 0.2, SKP_FLY = 1500, SKP_BACK = 1500, SKP_W = 110, SKP_LOCK = 2,
  AW_HOP = 350, AW_T = 1.25, AW_HALF = 130, AW_ARM = 0.1, AW_R = 340, AW_A = 0.75, AW_PUSH = 200,
  SRK_RANGE = 1100, SRK_R = 350, SRK_PICK = 110, SRK_SEE = 4.5, SRK_T = 2.5, SRK_TICK = 0.5, SRK_AOE = 170, SRK_SLOW = 0.25, SRK_FALL = 0.32, SRK_MORE = 0.6, SRK_AT = 0.25, SRK_AFTER = 2, SRK_BLOOD = 4;
const hkFlat = h => 25 + 6 * (h.level - 1),
  rfDmg = (h, lv) => L(lv, 130, 80) + 0.65 * bonusAd(h), rfFeather = (h, lv) => L(lv, 44, 24) + 0.25 * bonusAd(h),
  skpDmg = (h, lv) => L(lv, 95, 55) + 0.35 * bonusAd(h), awDmg = (h, lv) => L(lv, 140, 75) + 0.5 * bonusAd(h),
  srkRain = (h, lv) => L(lv, 60, 30) + 0.2 * h.ad, srkFall = (h, lv) => L(lv, 340, 190) + 0.95 * bonusAd(h);
function alOn(h, e) { return !!e.al && e.al.by === h.id && e.al.until > G.t && !e.dead; }
function alSet(h, e, dur, shot) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal' || e.kind === 'ward' || e.away === true || e.team === h.team) return;
  const im = immuneOf(e); if (im) { blocked(e, im); return; }
  if (shot) { const o = h.pv.lk; if (o && o !== e && o.al && o.al.by === h.id && o.al.b) o.al = null; h.pv.lk = e; }       // (her shots keep one locked at a time)
  const was = alOn(h, e) ? e.al : null; e.al = { by: h.id, until: Math.max(was ? was.until : 0, G.t + dur), b: !!shot && !(was && !was.b) };
  if (!was) skfx(h, 'sableL', e.x, e.y, { tid: e.id });
}
/* the flock: made the first time it is asked for. royalOn: her three royal hawks are out (h.pv.ry: until when) */
function flock(h) { return h.pv.hk || (h.pv.hk = Array.from({ length: HK_N + HK_ROYAL }, (_, i) => ({ i, at: 0, a: null, w: null, ry: i >= HK_N }))); }
const royalOn = h => h.pv.ry > G.t, hawkRest = h => HK_REST * h.def.base.as / Math.max(0.2, h.asp);
const hawkOut = k => !!(k.a && k.a.t > 0), hawkHeld = k => !!(k.w && k.w.t > 0), spiralOn = h => !!h.pv.sk && !h.pv.sk.fell;
function hawkAt(h, k) {       // over its quarry in the spiral, in the screen, at its post, or about her shoulders
  if (hawkHeld(k)) return { x: k.w.x, y: k.w.y };
  if (spiralOn(h)) { const q = h.pv.sk.tgt, a = k.i / 6 * TAU; return { x: q.x + fcos(a) * 110, y: q.y + fsin(a) * 110 }; }
  if (hawkOut(k)) return { x: k.a.x, y: k.a.y };
  const a = h.face + Math.PI * 0.5 + (k.i % 3 - 1) * 1.9; return { x: h.x + fcos(a) * 55, y: h.y + fsin(a) * 55 };
}
/* Synchronized Dive: whose turn it is: of the hawks that are ready and can reach (one on patrol: SKP_DIVE from its post), the one that has rested the longest */
function hawkDive(h, t, crit) {
  if (t.kind !== 'hero') { let bd = HK_CMD; for (const e of G.heroes) if (e.team !== h.team && alOn(h, e) && canTarget(h, e) && e.away !== true) { const d = hyp(e.x - h.x, e.y - h.y); if (d < bd) { bd = d; t = e; } } }
  let n = h.pv.bl > G.t ? 2 : 1; const F = flock(h), pc = G.cx; if (spiralOn(h)) return;       // (all of them are in the spiral)
  while (n-- > 0) {
    let best = null; for (const k of F) { if (k.at > G.t || hawkHeld(k) || (k.ry && !royalOn(h))) continue; if (hawkOut(k) && hyp(t.x - k.a.x, t.y - k.a.y) > SKP_DIVE) continue; if (!best || k.at < best.at) best = k; }
    if (!best) break;
    const p = hawkAt(h, best), out = hawkOut(best); best.at = G.t + hawkRest(h);
    G.cx = { h, n: 'Synchronized Dive', ic: 'aetherlock', c: '#5fe2e8' };
    G.projs.push({ homing: true, quiet: true, x: p.x, y: p.y, tgt: t, speed: HK_SPEED, team: h.team, src: h, look: 'hawk', c: '#ffcf5c', ci: 0, hk: best.i, ry: best.ry, up: out ? 1 : 0, cx: G.cx, ang: fatan2(t.y - p.y, t.x - p.x), h: 34, onHit(e) { diveHit(h, e, best, crit); } });
    skfx(h, 'sableD', p.x, p.y, { hk: best.i, up: out ? 1 : 0, ang: fatan2(t.y - p.y, t.x - p.x) }); sfx('hawk', p.x, p.y);
  }
  G.cx = pc;
}
function diveHit(h, e, k, crit) {       // (crit: the shot it went with struck critically, and so does it)
  const low = e.hp < e.maxHp * HK_LOW, cr = low || !!crit, am = (HK_K * h.ad + hkFlat(h)) * (cr ? HK_CRIT + (h.critDmg - 1.85) : 1);
  skfx(h, 'sableH', e.x, e.y, { tid: e.id, hk: k.i, ry: k.ry ? 1 : 0, low: low ? 1 : 0, back: Math.max(0.2, k.at - G.t), px: hawkOut(k) ? k.a.x : null, py: hawkOut(k) ? k.a.y : null });
  dmg(h, e, am, 'phys', { basic: true, crit: cr, n: 'Synchronized Dive', ic: 'aetherlock' });
}
/* Razor-Feather Volley: every hawk that is out looses its fan from where it is, at a hero or at a place. Q: one for the whole cast: who has been struck by a feather */
function featherVolley(h, lv, x, y) {
  const S = {}, am = rfFeather(h, lv);
  for (const k of flock(h)) {
    if (k.ry && !royalOn(h)) continue; const o = hawkAt(h, k), dx = x - o.x, dy = y - o.y, d = hyp(dx, dy); if (d > RF_FAR) continue;
    const a0 = d > 20 ? fatan2(dy, dx) : h.face; skfx(h, 'sable0f', o.x, o.y, { ang: a0, hk: k.i });
    for (let j = 0; j < RF_N; j++) {
      const a = a0 + (j - (RF_N - 1) / 2) * RF_FAN, p = lineProj(h, a, { speed: RF_FSPEED, range: Math.min(RF_FAR, d + 140) + 30, w: RF_FW, look: 'feather', c: '#ffcf5c', ci: 0, quiet: true,
        hit(e, q) { const m = S[e.id] ? RF_MORE : 1; S[e.id] = 1; dmg(h, e, am * m, 'phys', { skill: true }); skfx(h, 'sable0h', q.x, q.y, { ang: q.ang, m: m < 1 ? 1 : 0 }); } });
      p.x = o.x + fcos(a) * 20; p.y = o.y + fsin(a) * 20; p.hy = 1;
    }
  }
}
function razorVolley(h, lv, ang) {
  let hero = null, done = false; const loose = (x, y) => { if (done || h.dead) return; done = true; featherVolley(h, lv, x, y); };
  skfx(h, 'sable0', h.x, h.y, { ang, len: RF_RANGE });
  lineProj(h, ang, { speed: RF_SPEED, range: RF_RANGE, w: RF_W, pierce: true, look: 'flare', c: '#ffcf5c', ci: 0,
    hit(e) { dmg(h, e, rfDmg(h, lv), 'phys', { skill: true }); if (!e.dead) alSet(h, e, RF_LOCK); if (!hero && e.kind === 'hero') { hero = e; loose(e.x, e.y); } },
    end(p) { loose(p.x, p.y); skfx(h, 'sable0e', p.x, p.y, {}); } });
}
/* Skyward Patrol. Who may be sent: a hawk of her own that is with her. The patrol (a.see: what tickVision goes by; a.on: from when it is
   there) grazes whoever comes into its ground, once each time they come in. hawksHome: the second cast: all of them back to her at once,
   through everybody in between. */
const hawkFree = (h, k) => !k.ry && !hawkOut(k) && !hawkHeld(k) && !spiralOn(h);
function patrolSend(h, lv, tx, ty) {
  let k = null; for (const q of flock(h)) if (hawkFree(h, q) && (!k || q.at < k.at)) k = q; if (!k) return false;
  const p0 = hawkAt(h, k), fly = hyp(tx - p0.x, ty - p0.y) / SKP_FLY, was = {};
  const a = zone(h, tx, ty, { dur: SKP_T + fly, r: SKP_R, tick: 0.2, look: 'patrol', c: '#5fe2e8', ci: 3,
    hit(e) { if (G.t < a.on) return; if (!(was[e.id] > G.t - 0.5)) { slow(e, SKP_SLOW, 1); skfx(h, 'sable3h', e.x, e.y, { x0: tx, y0: ty }); if (e.dmgLog) e.dmgLog[h.id] = G.t; } was[e.id] = G.t; },
    each(z) { if (h.dead) z.t = 0; } });
  a.on = G.t + fly; a.fly = fly; a.x0 = p0.x; a.y0 = p0.y; a.see = SKP_R; a.hk = k.i; a.lv = lv; k.a = a; k.at = Math.max(k.at, a.on);
  skfx(h, 'sable3', h.x, h.y, { x1: tx, y1: ty, t: fly, hk: k.i }); return true;
}
function hawksHome(h, lv) {
  let n = 0;
  for (const k of flock(h)) {
    if (!hawkOut(k)) continue; n++; const a = k.a, x = G.t < a.on ? lerp(a.x0, a.x, 1 - (a.on - G.t) / Math.max(0.01, a.fly)) : a.x, y = G.t < a.on ? lerp(a.y0, a.y, 1 - (a.on - G.t) / Math.max(0.01, a.fly)) : a.y; a.called = 1; a.t = 0; k.a = null;
    k.at = Math.max(k.at, G.t + hyp(h.x - x, h.y - y) / SKP_BACK);
    retProj(h, x, y, { speed: SKP_BACK, w: SKP_W, look: 'hawkhome', c: '#ffcf5c', ci: 3, hit(e) { dmg(h, e, skpDmg(h, lv), 'phys', { skill: true }); if (!e.dead) alSet(h, e, SKP_LOCK); } });
    G.projs[G.projs.length - 1].hk = k.i; skfx(h, 'sable3b', x, y, {});
  }
  return n;
}
/* Aegis Wing. The screen is an area (a.screen: what stops a shot, from the sim's tickProjs) across the way she fired, as wide as there
   are hawks in it. What comes to it: the shot of a hero or a monster (screenStop: it is gone, and the wings snap open); the small shot of
   a minion is only lost in it, and a turret's goes through. An enemy hero who walks into it sets it off too. */
function aegisWing(h, lv, ang) {
  const c = fcos(ang), s = fsin(ang), x0 = h.x + c * 40, y0 = h.y + s * 40, W2 = [];
  for (const k of flock(h).slice().sort((p, q) => p.at - q.at || p.i - q.i)) { if (W2.length >= 2) break; if (hawkHeld(k) || spiralOn(h) || (k.ry && !royalOn(h))) continue; const q = hawkAt(h, k); if (hyp(q.x - h.x, q.y - h.y) <= HK_CMD) W2.push(k); }
  skfx(h, 'sable1', h.x, h.y, { ang, hop: AW_HOP });
  if (W2.length) {
    const w = AW_HALF * W2.length / 2, a = zone(h, x0, y0, { dur: AW_T, r: w + 40, tick: 0, look: 'wings', c: '#ffcf5c', ci: 1,
      hit(e) { if (a.dur - a.t < AW_ARM || e.kind !== 'hero' || !(a.t > 0)) return; if (segDist(e.x, e.y, a.x1, a.y1, a.x2, a.y2) <= 26 + e.r * 0.6) wingBurst(h, a); } });
    Object.assign(a, { screen: 1, ang, w, lv, n: W2.length, x1: x0 + s * w, y1: y0 - c * w, x2: x0 - s * w, y2: y0 + c * w });
    for (const k of W2) { if (hawkOut(k)) { k.a.called = 1; k.a.t = 0; k.a = null; } k.w = a; k.at = Math.max(k.at, G.t + AW_T + 0.2); }
  }
  if (h.rootT <= 0) { leapTo(h, h.x - c * AW_HOP, h.y - s * AW_HOP, 0.34, () => {}); h.leap.h = 70; }
}
function screenStop(p, a, st) {       // would this shot, in its next stretch (st long), go through the screen?
  const s = p.src; if (s && (s.kind === 'turret' || s.kind === 'crystal')) return false;
  let an = p.ang; if (p.homing && p.tgt) an = fatan2(p.tgt.y - p.y, p.tgt.x - p.x); else if (p.ret) an = fatan2(s.y - p.y, s.x - p.x);
  const x2 = p.x + fcos(an) * st, y2 = p.y + fsin(an) * st, nx = fcos(a.ang), ny = fsin(a.ang), ux = -ny, uy = nx, d1 = (p.x - a.x) * nx + (p.y - a.y) * ny, d2 = (x2 - a.x) * nx + (y2 - a.y) * ny; if (Math.min(d1, d2) > 22 || Math.max(d1, d2) < -22) return false;
  const k = Math.abs(d1 - d2) < 1e-6 ? 0 : clamp(d1 / (d1 - d2), 0, 1), al = (p.x + (x2 - p.x) * k - a.x) * ux + (p.y + (y2 - p.y) * k - a.y) * uy; if (Math.abs(al) > a.w + (p.w || 0) * 0.35) return false;
  const h = a.src, x = a.x + ux * clamp(al, -a.w, a.w), y = a.y + uy * clamp(al, -a.w, a.w), small = !!s && s.kind === 'minion' && !s.fk;
  skfx(h, 'sable1b', x, y, { c2: p.c, small: small ? 1 : 0 }); sfx('guard', x, y); if (!small) wingBurst(h, a); return true;
}
function wingBurst(h, a) {
  if (!(a.t > 0)) return; a.t = 0; a.gone = 1; const pc = G.cx; G.cx = a.cx || pc; for (const k of flock(h)) if (k.w === a) { k.w = null; k.at = G.t + 0.25; }
  skfx(h, 'sable1x', a.x, a.y, { ang: a.ang, r: AW_R, a: AW_A });  sfx('hawk', a.x, a.y);
  for (const e of enemiesInCone(h.team, a.x - fcos(a.ang) * 40, a.y - fsin(a.ang) * 40, AW_R + 40, a.ang, AW_A)) {
    dmg(h, e, awDmg(h, a.lv), 'phys', { skill: true }); if (e.dead || e.epic) continue;
    const dx = e.x - a.x, dy = e.y - a.y, d = hyp(dx, dy), ux = d > 20 ? dx / d : fcos(a.ang), uy = d > 20 ? dy / d : fsin(a.ang); pullTo(e, e.x + ux * AW_PUSH, e.y + uy * AW_PUSH, 0.24);
  }
  G.cx = pc;
}
/* Sovereign's Reckoning. srkPick: whom a flare at this place is for: the hero at the place itself, else the one in its ground with the
   least health left. h.pv.sk: { tgt, lv, end: when the spiral ends, fell: when it fell, cx }: srkTick (her passive's, every step) sees to
   the fall of it and to what follows; srkDrop: the fall. */
function srkPick(h, x, y) {
  let near = null, nd = SRK_PICK, low = null;
  for (const e of G.heroes) {
    if (e.team === h.team || !canTarget(h, e) || e.away === true) continue; const d = hyp(e.x - x, e.y - y) - e.r * 0.6;
    if (d < nd) { nd = d; near = e; } if (d <= SRK_R && (!low || e.hp < low.hp)) low = e;
  }
  return near || low;
}
function reckoning(h, lv, x, y) {
  const t = srkPick(h, x, y); if (!t) return false;
  t.seen = { team: h.team, until: G.t + SRK_SEE }; t.revealT = Math.max(t.revealT || 0, G.t + SRK_SEE); if (t.camo) camoOff(t); alSet(h, t, SRK_SEE);
  for (const k of flock(h)) { if (hawkOut(k)) { k.a.called = 1; k.a.t = 0; k.a = null; } if (k.ry) { k.at = 0; k.w = null; } }
  const S = h.pv.sk = { tgt: t, lv, end: G.t + SRK_T, fell: 0, cx: G.cx }; h.pv.ry = S.end + SRK_FALL + SRK_AFTER; h.pv.bl = 0;
  S.z = zone(h, t.x, t.y, { dur: SRK_T, r: SRK_AOE, tick: SRK_TICK, follow: t, look: 'spiral', c: '#ffd76a', ci: 2, hit(e) { dmg(h, e, srkRain(h, lv), 'phys', { skill: true }); if (!e.dead) slow(e, SRK_SLOW, SRK_TICK + 0.2); }, each() { sfx('feather', t.x, t.y); } }); S.z.acc = 0;
  h.re[2] = { until: S.end, ready: G.t + 0.35 }; skfx(h, 'sable2', t.x, t.y, { tid: t.id, x0: h.x, y0: h.y, dur: SRK_T }); return true;
}
function srkDrop(h) {
  const S = h.pv.sk; if (!S || S.fell) return; S.fell = G.t; S.z.t = 0; h.re[2] = null; const t = S.tgt, lv = S.lv, pc = G.cx; if (t.dead) return; h.pv.ry = G.t + SRK_FALL + SRK_AFTER;
  for (const k of flock(h)) k.at = Math.max(k.at, G.t + SRK_FALL + 0.35);
  G.cx = S.cx; skfx(h, 'sable2d', t.x, t.y, { tid: t.id, t: SRK_FALL });
  delayAoE(h, t.x, t.y, { delay: SRK_FALL, r: 40, follow: t, c: '#ffd76a', ci: 2, n: 'sable2x', look: 'converge', hit(e) { if (e === t) dmg(h, t, srkFall(h, lv) * (1 + SRK_MORE * clamp((1 - t.hp / t.maxHp) / (1 - SRK_AT), 0, 1)), 'phys', { skill: true }); } }); G.cx = pc;
}
function sableTick(h) {
  for (const k of flock(h)) { if (k.a && !(k.a.t > 0)) { const bk = hyp(k.a.x - h.x, k.a.y - h.y) / SKP_FLY; k.at = Math.max(k.at, G.t + bk); skfx(h, 'sable3z', k.a.x, k.a.y, { hk: k.i, back: bk }); k.a = null; } if (k.w && !(k.w.t > 0)) k.w = null; }
  if (h.def.falcon) { let out = 0, free = 0, until = 0; const pts = []; for (const k of flock(h)) if (hawkOut(k)) { out++; until = Math.max(until, G.t + k.a.t); pts.push({ x: k.a.x, y: k.a.y, prop: k.a }); } else if (hawkFree(h, k)) free++;
    const s = h.def.skills[3], send = free > 0 && chargesLeft(h, SK_W) > 0 && h.mp >= skillCost(s, Math.max(1, h.sk[SK_W])), since = G.t - h.castT[SK_W], ready = send && since > SKP_TAP ? 1e9 : h.castT[SK_W] + 0.18;
    if (!out) h.re[SK_W] = null; else { const re = h.re[SK_W] || (h.re[SK_W] = {}); re.until = until; re.ready = ready; re.pts = pts; } }       // (the call home is hers for as long as a hawk is out: as a second press right after sending one, or with no other to send)
  const S = h.pv.sk; if (!S) return;
  if (S.tgt.dead) {       // Blooded Flock
    if (!S.fell) { S.fell = G.t; S.z.t = 0; h.re[2] = null; } h.pv.sk = null; h.pv.ry = h.pv.bl = G.t + SRK_BLOOD; for (const k of flock(h)) k.at = Math.min(k.at, G.t + 0.3); skfx(h, 'sableB', h.x, h.y, { id: h.id, dur: SRK_BLOOD }); return;
  }
  if (!S.fell) { if (G.t >= S.end || S.tgt.away === true) srkDrop(h); } else if (G.t > S.fell + SRK_FALL + SRK_AFTER) h.pv.sk = null;
}
function sableFell(h) { for (const k of flock(h)) { if (k.a) { k.a.called = 1; k.a.t = 0; } k.a = k.w = null; k.at = 0; } if (h.pv.sk) { h.pv.sk.z.t = 0; h.pv.sk = null; } h.pv.ry = h.pv.bl = 0; h.pv.lk = null; }       // (she is dead: what was in the air is over)
/* Ravel (KIT_V 53), the Spellthief: a masked conjurer who works with threads of light, and whose ultimate is whatever his enemies did last.
   MR_*: Marionette: how far off he can reach for somebody and how near the point they must be; how long they hang, how high; how far he can
   swing them before they come down (THROW), what is under them (R) and how long that is stunned; what is hung up is slowed as it gets up.
   FB_*: Fraying Bolt: reach, how near the point; how many more it leaps to, how far a leap goes, what each leap takes off it; for how long
   whoever it struck deals less damage, and for how long what it frayed off them shields a friend, and how near to him that friend must be.
   ST_*: Spell Theft: reach, how near the point; how long he holds what he took; for how long an ultimate stays the last thing somebody cast, whatever they do after it (KEEP); the least he waits after casting it, at each level; the wait if he
   let it go to waste; what a skill that is not a mage's or a support's gains for each point of his Magic (AMP); how long after its cast a stolen
   skill is still in his hands, so that what it does later finds its way (LINGER).
   LT_*: Loose Threads: how near an enemy hero must cast for him to learn from it, how much sooner his two skills are back, the mana, and
   how often at most; what each new skill he has cast is worth in Magic (PAGE), and how many are written down.
   h.st, what he holds: { key, ix, f: whose skill it is, which, and of which form; s: the skill; lv; until; used: he has cast it; last: when;
   amp }. While he holds one, the ultimate's slot is that skill for everybody who asks (skDef, skLv). A hero's lastSk = { key, ix, f, u: an ultimate, t: when }: the last
   skill they cast that can be taken. Every skill is written for the hero it belongs to, and one that leaves something for a second press names
   the slot it was written for: reIx says where that is for whoever is casting it. */
const MR_RANGE = 640, MR_PICK = 230, MR_T = 1.2, MR_H = 150, MR_THROW = 400, MR_R = 230, MR_STUN = 1, MR_SLOW = 0.3, MR_SLOW_T = 1.5,
  FB_RANGE = 700, FB_PICK = 230, FB_N = 5, FB_HOP = 360, FB_K = 0.9, FB_SPEED = 1700, FB_T = 3.5, FB_SH_T = 3, FB_NEAR = 850,
  ST_RANGE = 950, ST_PICK = 330, ST_T = 40, ST_KEEP = 5, ST_MIN = [14, 11, 8], ST_IDLE = 5, ST_AMP = 0.0006, ST_LINGER = 1.2, ST_BASIC = [0.5, 0.75, 1],
  LT_R = 1000, LT_CUT = 1, LT_MP = 0.02, LT_GAP = 0.4, LT_PAGE = 8, LT_MAX = 12;
const mrDmg = (h, lv) => L(lv, 180, 44) + 0.6 * h.ap, fbDmg = (h, lv) => L(lv, 190, 44) + 0.6 * h.ap, fbLess = lv => L(lv, 0.16, 0.024), fbShield = (h, lv) => L(lv, 85, 22) + 0.25 * h.ap;
const reIx = (h, i) => !h.def.steal ? i : h.st && !h.st.s.one ? 2 : SK_W;       // (SK_W: a slot he does not have: what is put there is lost, which is what is meant for a second press he cannot make)
const skAt = (h, i) => h.def.steal ? 2 : i;
/* somebody for a thread to take hold of: the enemy hero nearest the point, else whatever else of theirs is there; and with nobody near the point, the
   nearest hero to him in reach. Not a turret, not one of the great beasts. */
function threadPick(h, x, y, range, pick, epic) {
  let best = null, bs = 1e9, own = null, od = 1e9;
  for (const u of G.units) {
    if (u.dead || u.locked || u.away === true || u.team === h.team || u.kind === 'turret' || u.kind === 'crystal' || u.kind === 'ward' || (u.epic && !epic) || !canTarget(h, u)) continue;
    const dh = hyp(u.x - h.x, u.y - h.y) - u.r; if (dh > range) continue;
    if (u.kind === 'hero' && dh < od) { od = dh; own = u; }
    const d = hyp(u.x - x, u.y - y) - u.r * 0.6; if (d > pick) continue;
    const s = d + (u.kind === 'hero' ? 0 : 1000); if (s < bs) { bs = s; best = u; }
  }
  return best || own;
}
/* Marionette. Up they go (knockUp: whatever shrugs that off shrugs this off, and is only struck); a.lift keeps them at the top of it. What happens
   when they come down is an area that goes with them. The second press (mrThrow) only says where that is. */
function marionette(h, lv, x, y) {
  const t = threadPick(h, x, y, MR_RANGE, MR_PICK); if (!t) return false; h.face = fatan2(t.y - h.y, t.x - h.x);
  if (!knockUp(t, MR_T, MR_H)) { dmg(h, t, mrDmg(h, lv), 'magic', { skill: true }); skfx(h, 'ravel0x', t.x, t.y, { r: 120 }); return true; }
  const T = t.air ? t.air.dur : clamp(t.stunT, 0.3, MR_T); if (t.air) t.air.lift = 1;
  skfx(h, 'ravel0', t.x, t.y, { tid: t.id, dur: T, x0: h.x, y0: h.y });
  delayAoE(h, t.x, t.y, { delay: T, r: MR_R, follow: t, c: '#7dffb0', ci: 0, n: 'ravel0x', look: 'strings',
    hit(e) { dmg(h, e, mrDmg(h, lv), 'magic', { skill: true }); if (e.dead) return; if (e === t) slow(e, MR_SLOW, MR_SLOW_T); else stun(e, MR_STUN); } });
  if (T > 0.5) h.re[0] = { until: G.t + T - 0.28, ready: G.t + 0.15, tgt: t, end: G.t + T };
  return true;
}
function mrThrow(h, re, x, y) {
  const t = re.tgt; if (!t || t.dead) return false; const dx = x - t.x, dy = y - t.y, d = hyp(dx, dy), k = d > MR_THROW ? MR_THROW / d : 1, T = Math.max(0.25, re.end - G.t);
  skfx(h, 'ravel0t', t.x, t.y, { tid: t.id, x1: t.x + dx * k, y1: t.y + dy * k, dur: T, r: MR_R, x0: h.x, y0: h.y });
  pullTo(t, t.x + dx * k, t.y + dy * k, T); return true;
}
/* Fraying Bolt: from one to the next, the nearest it has not been to, heroes first; what it frays off a hero (frayT, frayK: dmg) is wound round the friend near him who needs it most. */
function frayBolt(h, lv, x, y) {
  const t = threadPick(h, x, y, FB_RANGE, FB_PICK, true); if (!t) return false; h.face = fatan2(t.y - h.y, t.x - h.x);
  const got = {}, wild = t.kind === 'monster'; skfx(h, 'ravel1', h.x, h.y, { ang: h.face });
  const go = (x0, y0, e, am, left) => {
    got[e.id] = 1;
    G.projs.push({ homing: true, quiet: true, x: x0, y: y0, tgt: e, speed: FB_SPEED, team: h.team, src: h, look: 'fray', c: '#b6ff8a', ci: 1, cx: G.cx, ang: fatan2(e.y - y0, e.x - x0), h: 34, onHit(u) {
      skfx(h, 'ravel1h', u.x, u.y, { x0, y0, tid: u.id, hero: u.kind === 'hero' ? 1 : 0, dur: FB_T }); sfx('tick', u.x, u.y);
      dmg(h, u, am, 'magic', { skill: true });
      if (u.kind === 'hero' && !u.dead) { const im = immuneOf(u); if (im) blocked(u, im); else { u.frayT = G.t + FB_T; u.frayK = fbLess(lv); } }
      if (u.kind === 'hero' && !h.dead) { let w = null, wf = 2; for (const p of alliesIn(h.team, h.x, h.y, FB_NEAR)) { const f = p.hp / p.maxHp; if (f < wf) { wf = f; w = p; } } if (w) { shield(w, fbShield(h, lv), FB_SH_T); skfx(h, 'ravel1s', w.x, w.y, { tid: w.id, x0: u.x, y0: u.y }); } }
      if (left < 1) return; let b = null, bs = 1e9;
      for (const q of G.units) {
        if (q.dead || q.locked || q.away === true || q.team === h.team || got[q.id] || q.kind === 'turret' || q.kind === 'crystal' || q.kind === 'ward') continue;
        if (q.kind === 'hero' && !q.vis[h.team]) continue; if (q.kind === 'monster' && !q.aggro && !wild) continue;
        const d = hyp(q.x - u.x, q.y - u.y) - q.r * 0.6; if (d > FB_HOP) continue; const s = d - (q.kind === 'hero' ? 500 : 0); if (s < bs) { bs = s; b = q; }
      }
      if (b) go(u.x, u.y, b, am * FB_K, left - 1);
    } });
  };
  go(h.x + fcos(h.face) * 40, h.y + fsin(h.face) * 40, t, fbDmg(h, lv), FB_N); return true;
}
/* Spell Theft. What a hero's last skill is, as a skill (null: none that can be taken): the hero of this match's kit it belongs to, and the form. */
function lastOf(e) { const q = e && e.lastSk; if (!q) return null; const d = heroDef(q.key), s = d && d.skills[q.ix]; return s ? (q.f && s.alt ? s.alt : s) : null; }
function theftPick(h, x, y, slack) {
  let best = null, bs = 1e9; const reach = ST_RANGE + (slack || 0);
  for (const e of G.heroes) {
    if (e.team === h.team || !e.lastSk || e.away === true || !canTarget(h, e) || hyp(e.x - h.x, e.y - h.y) - e.r > reach) continue;
    const d = hyp(e.x - x, e.y - y), s = d <= ST_PICK ? d : 1e4 + d; if (s < bs) { bs = s; best = e; }       // (nobody at the point who has cast anything: whoever is nearest it)
  }
  return best;
}
function theftLv(s, lv) { return s.ult ? Math.min(s.max, lv) : Math.ceil(s.max * ST_BASIC[clamp(lv, 1, 3) - 1]); }
function spellTheft(h, lv, x, y) {
  const e = theftPick(h, x, y), s = lastOf(e); if (!s) return false; const q = e.lastSk, d = heroDef(q.key);
  h.st = { key: q.key, ix: q.ix, f: q.f, s, lv: theftLv(s, lv), until: G.t + ST_T, used: 0, last: 0, amp: d.cls === 'Mage' || d.cls === 'Support' ? 0 : 1, from: e.id }; h.re[2] = null;
  if (s.stolen) s.stolen(h);
  skfx(h, 'ravel2', e.x, e.y, { tid: e.id, x1: h.x, y1: h.y, ic: s.ic, c2: s.c, ult: s.ult ? 1 : 0 }); return true;
}
function theftEnd(h, wasted) { if (!h.st) return; h.st = null; h.re[2] = null; if (wasted) { h.cds[2] = h.pv.cdF = Math.max(h.cds[2], ST_IDLE); fx('theftEnd', h.x, h.y, { id: h.id }); } }
/* every skill cast is remembered for him, and every one cast near him he learns from (castSkill, as of KIT_V 53) */
function skillSeen(h, i, s0, f0, T) {
  const k = T || { key: h.key, ix: skIx(i), f: f0 && s0.form ? 1 : 0 };
  if (T) { T.used = 1; T.last = G.t; const id = T.key + T.ix + (T.f ? 'f' : ''), P = h.pv.pages || (h.pv.pages = {}); if (!P[id] && (h.pv.pg | 0) < LT_MAX) { P[id] = 1; h.pv.pg = (h.pv.pg | 0) + 1; fx('page', h.x, h.y, { id: h.id, n: h.pv.pg }); } }
  { const w = h.lastSk; if (!s0.keep && (s0.ult || !(w && w.u && G.t - w.t < ST_KEEP))) h.lastSk = { key: k.key, ix: k.ix, f: k.f, u: s0.ult ? 1 : 0, t: G.t }; }       // (a great skill is there to be taken for a while, whatever they cast after it)
  for (const r of G.heroes) if (r.def.steal && r.team !== h.team && !r.dead && h.vis[r.team] && !(r.pv.lt > G.t) && hyp(r.x - h.x, r.y - h.y) <= LT_R) {
    r.pv.lt = G.t + LT_GAP; for (let j = 0; j < 2; j++) if (r.cds[j] > 0) r.cds[j] = Math.max(0, r.cds[j] - LT_CUT);
    r.mp = Math.min(r.maxMp, r.mp + r.maxMp * LT_MP); fx('thread', h.x, h.y, { id: r.id, tid: h.id });
  }
}
/* His passive's tick. The skills he takes were written for heroes whose own passives see to a part of them, step by step: that part is seen to here. */
function ravelTick(h, dt) {
  if (h.camo && !hasBuff(h, 'camo')) camoOff(h);
  if (h.snipe) snipeTick(h, dt);
  if (h.pv.hk) sableTick(h);
  if (h.pv.sky) skyTick(h);
  if (h.pv.jump) { if (h.leap !== h.pv.jump.l) h.pv.jump = null; else tetherSeek(h); }
  const T = h.st; if (!T) return;
  if (!T.used) { if (G.t >= T.until) theftEnd(h, true); return; }
  const r = h.re[2]; if (!(r && r.until > G.t) && G.t - T.last > ST_LINGER && !h.snipe && !h.gw && !h.med && !h.dash && !h.leap) theftEnd(h);
}
const HEROES = {
  bram: {
    name: 'Bram', title: 'Oathbound Warden', cls: 'Tank', spell: 'aegis', melee: true, rate: [9, 4, 7, 5],
    look: { body: '#5f7387', trim: '#e0b04a', skin: '#e2b792', hair: '#4a3323', hat: 'helm', weapon: 'shield', cape: '#31506e' },
    skills: [
      /* As of KIT_V 22 the charge no longer stops at the first hero: it sweeps everything in its way along to where it ends (each one
         is carried the rest of the way from where it was met, at the pace of the charge), and for RUSH_AGAIN seconds the skill has a
         second cast, Heave, that throws whatever is in front of him into the air. Before, it stunned the first hero it struck. */
      { name: 'Shield Rush', ic: 'dash', c: '#e0b04a', max: 6, cd: [9, 7], cost: [60, 85], range: 440, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: 120 }, ai: { t: 'gap', esc: true, thru22: true },
        desc: lv => `Charge forward behind the shield. Every enemy in the way takes ${L(lv, 130, 30)} (+40% Attack) damage and is pushed along to the end of the charge. Within ${RUSH_AGAIN}s cast again to heave the shield up: enemies in front of you take ${L(lv, 140, 30)} (+40% Attack) damage and are thrown into the air for ${HEAVE_T}s.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'bram0', h.x, h.y, { ang });
          if (G.kit < 22) {
            startDash(h, ang, 440, 1150, { w: 70, stopOnHero: true, hit(e) {
              dmg(h, e, L(lv, 220, 50) + 0.6 * h.ad, 'phys', { skill: true });
              if (e.kind === 'hero') stun(e, 0.8); else slow(e, 0.4, 1);
              skfx(h, 'bram0h', e.x, e.y, { ang });
            } });
            return;
          }
          const c = fcos(ang), s = fsin(ang);
          startDash(h, ang, 440, 1150, { w: 80, hit(e) {
            dmg(h, e, L(lv, 130, 30) + 0.4 * h.ad, 'phys', { skill: true });
            const left = h.dash ? h.dash.left : 0; if (!e.dead && !e.epic && left > 8) pullTo(e, e.x + c * left, e.y + s * left, left / 1150);       // swept along: the rest of the way, at his pace
            skfx(h, 'bram0h', e.x, e.y, { ang, push: 1 });
          } });
          h.re[reIx(h, 0)] = { until: G.t + RUSH_AGAIN + 0.4 };       // (the charge itself takes 0.4s of it)
        },
        two: { name: 'Heave', ic: 'heave', cast: 'dir', range: HEAVE_R, noRoot: false, ind: { t: 'cone', a: HEAVE_A }, ai: { t: 'heave', r: HEAVE_R },
          desc: lv => `Heave the shield up: enemies in front of you take ${L(lv, 140, 30)} (+40% Attack) damage and are thrown into the air for ${HEAVE_T}s.`,
          fn(h, lv, tx, ty, ang) {
            skfx(h, 'bram0u', h.x, h.y, { ang, r: HEAVE_R });
            for (const e of enemiesInCone(h.team, h.x, h.y, HEAVE_R, ang, HEAVE_A)) { dmg(h, e, L(lv, 140, 30) + 0.4 * h.ad, 'phys', { skill: true }); if (!e.dead) knockUp(e, HEAVE_T, 170); }
          } } },
      { name: 'Bulwark', ic: 'shield', c: '#9db8d8', max: 6, cd: [11, 8.5], cost: [70, 95], cast: 'self',
        ind: { t: 'self', r: 320 }, ai: { t: 'shield', r: 320 },
        desc: lv => `Gain a shield of ${L(lv, 300, 70)} (+8% max HP) for 3.5s. Nearby enemies take ${L(lv, 120, 35)} (+40% Attack) magic damage and are slowed 35% for 2s.`,
        fn(h, lv) {
          shield(h, L(lv, 300, 70) + 0.08 * h.maxHp, 3.5);
          skfx(h, 'bram1', h.x, h.y, { r: 320 });
          for (const e of enemiesIn(h.team, h.x, h.y, 320)) { dmg(h, e, L(lv, 120, 35) + 0.4 * h.ad, 'magic', { skill: true }); slow(e, 0.35, 2); }
        } },
      { name: 'Earthsplitter', ic: 'quake', c: '#ffb35c', max: 3, cd: [45, 35], cost: [120, 160], range: 650, cast: 'point', noRoot: true, ult: true,
        ind: { t: 'circle', r: 340 }, ai: { t: 'point', r: 340, delay: 0.45, ult: true },
        desc: lv => `Leap to the target area. On landing deal ${L(lv, 380, 180)} (+90% Attack, +6% max HP) damage and stun enemies for 1.2s.`,
        fn(h, lv, tx, ty) {
          leapTo(h, tx, ty, 0.45, () => {
            skfx(h, 'bram2', h.x, h.y, { r: 340 }); sfx('boom', h.x, h.y);
            for (const e of enemiesIn(h.team, h.x, h.y, 340)) { dmg(h, e, L(lv, 380, 180) + 0.9 * h.ad + 0.06 * h.maxHp, 'phys', { skill: true }); stun(e, 1.2); }
          });
          skfx(h, 'bram2a', h.leap.x1, h.leap.y1, { r: 340, x0: h.x, y0: h.y });
        } },
    ],
  },
  thorn: {
    name: 'Thorn', title: 'Chainbreaker', cls: 'Tank', spell: 'flicker', melee: true, rate: [9, 5, 9, 3],
    look: { body: '#4c6b52', trim: '#b9c2c8', skin: '#c99a78', hair: '#2b2b2b', hat: 'horn', weapon: 'chain', cape: '#2d4034' },
    skills: [
      { name: 'Grapple', ic: 'hook', c: '#b9c2c8', max: 6, cd: [14, 11.5], cost: [70, 95], range: 850, cast: 'dir',
        ind: { t: 'line', w: 90 }, ai: { t: 'line', speed: 1500 },
        desc: lv => `Hurl a chain. The first enemy hit takes ${L(lv, 200, 50)} (+50% Attack) magic damage, is dragged to you and stunned briefly.`,
        fn(h, lv, tx, ty, ang) {
          lineProj(h, ang, { speed: 1500, range: 850, w: 90, look: 'hook', c: '#b9c2c8', ci: 0, hit(e) {
            dmg(h, e, L(lv, 200, 50) + 0.5 * h.ad, 'magic', { skill: true }); skfx(h, 'thorn0h', e.x, e.y, { x2: h.x, y2: h.y });
            if (!e.dead && !e.epic) { const a = fatan2(e.y - h.y, e.x - h.x); pullTo(e, h.x + fcos(a) * 110, h.y + fsin(a) * 110, 0.28); stun(e, 0.6); }
          } });
        } },
      { name: 'Tremor', ic: 'quake', c: '#8fd17a', max: 6, cd: [9, 7], cost: [60, 85], cast: 'self',
        ind: { t: 'self', r: 320 }, ai: { t: 'self', r: 320, wave: true },
        desc: lv => `Slam the ground: nearby enemies take ${L(lv, 170, 40)} (+50% Attack) magic damage and are slowed 45% for 2s. Gain ${L(lv, 20, 5)} Armor and Magic Resist for 4s.`,
        fn(h, lv) {
          skfx(h, 'thorn1', h.x, h.y, { r: 320 });
          addBuff(h, { k: 'tremor', t: 4, armor: L(lv, 20, 5), mr: L(lv, 20, 5) });
          for (const e of enemiesIn(h.team, h.x, h.y, 320)) { dmg(h, e, L(lv, 170, 40) + 0.5 * h.ad, 'magic', { skill: true }); slow(e, 0.45, 2); }
        } },
      { name: 'Maelstrom', ic: 'vortex', c: '#6fe0b0', max: 3, cd: [50, 40], cost: [120, 160], cast: 'self', ult: true,
        ind: { t: 'self', r: 420 }, ai: { t: 'self', r: 400, ult: true },
        desc: lv => `Drag every enemy within reach to your side, dealing ${L(lv, 300, 150)} (+80% Attack) magic damage and stunning for ${L(lv, 1.0, 0.2).toFixed(1)}s.`,
        fn(h, lv) {
          const pts = []; sfx('boom', h.x, h.y);
          for (const e of enemiesIn(h.team, h.x, h.y, 420)) {
            if (pts.length < 16) pts.push(e.x, e.y);
            dmg(h, e, L(lv, 300, 150) + 0.8 * h.ad, 'magic', { skill: true });
            if (!e.dead && !e.epic) { const a = fatan2(e.y - h.y, e.x - h.x); pullTo(e, h.x + fcos(a) * 130, h.y + fsin(a) * 130, 0.3); }
            stun(e, L(lv, 1.0, 0.2));
          }
          skfx(h, 'thorn2', h.x, h.y, { r: 420, pts });
        } },
    ],
  },
  kaela: {
    name: 'Kaela', title: 'Crimson Duelist', cls: 'Fighter', spell: 'execute', melee: true, rate: [6, 7, 6, 7], wings: true,
    look: { body: '#c41f30', trim: '#e8b04a', skin: '#efc9a6', hair: '#b3192b', hat: 'tail', weapon: 'sword', cape: '#7a1622', ivory: '#f2ece2', dark: '#26222b', pants: '#9e1b2b', boot: '#26222b', glow: '#ff7a2a', wglow: '#ff6a1f', blade: '#2c252d', eye: '#e0581f' },
    skills: [
      { name: 'Triple Cadence', ic: 'cut1', c: '#ff6a1f', max: 6, cd: [9, 7], cost: [50, 75], range: CAD_STEP + CAD_REACH, cast: 'dir', chain: 3,
        ind: { t: 'step', d: CAD_STEP, w: 150, r: CAD_REACH, a: CAD_ARC }, ai: { t: 'near', r: 320, wave: true, step: CAD_STEP },
        desc: lv => `Step in and cut, up to three times, each within ${CAD_WIN}s of the last. The first two cuts deal ${L(lv, 95, 22)} (+45% Attack) damage each; for the third she leaps and comes down on the ground for ${L(lv, 135, 30)} (+60% Attack), throwing enemies into the air for ${CAD_AIR}s. The cooldown starts when the combo ends.`,
        fn(h, lv, tx, ty, ang) { cadence(h, lv, ang, 1); },
        two: { tag: 'Second cut', ic: 'cut2', ai: { t: 'chain', r: 320, step: CAD_STEP },
          desc: lv => `Step in and cut again for ${L(lv, 95, 22)} (+45% Attack) damage. One more press follows: a leap that comes down on the ground and throws enemies into the air.`,
          fn(h, lv, tx, ty, ang) { cadence(h, lv, ang, 2); } },
        three: { tag: 'Falling blow', ic: 'cut3', ai: { t: 'chain', r: 320, step: CAD_STEP },
          desc: lv => `Leap and come down on the ground for ${L(lv, 135, 30)} (+60% Attack) damage, throwing enemies in front of her into the air for ${CAD_AIR}s.`,
          fn(h, lv, tx, ty, ang) { cadence(h, lv, ang, 3); } } },
      { name: 'Lunging Strike', ic: 'dash', c: '#ffa424', max: 6, cd: [10, 8], cost: [55, 80], range: 400, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: 110 }, ai: { t: 'gap', esc: true },
        desc: lv => `Dash through enemies for ${L(lv, 180, 45)} (+70% Attack) damage, then gain ${L(lv, 30, 6)}% Attack Speed for 4s and a shield of ${L(lv, 120, 40)} (+${LUNGE_SHP * 100}% max HP) for ${LUNGE_SHT}s.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'kaela1', h.x, h.y, { ang });
          startDash(h, ang, 400, 1250, { w: 75, hit(e) { dmg(h, e, L(lv, 180, 45) + 0.7 * h.ad, 'phys', { skill: true }); skfx(h, 'kaela1h', e.x, e.y, { ang }); } });
          addBuff(h, { k: 'lunge', t: 4, as: L(lv, 30, 6) }); if (G.kit >= 46) shield(h, lungeShield(h, lv), LUNGE_SHT);
        } },
      { name: 'Bloodrage', ic: 'rage', c: '#ff3a1a', max: 3, cd: [50, 40], cost: [100, 140], cast: 'self', ult: true,
        ind: { t: 'self', r: 280 }, ai: { t: 'buff', ult: true },
        desc: lv => `Erupt for ${L(lv, 150, 100)} (+60% Attack) damage, stunning enemies caught in it for ${rageStun(lv).toFixed(1)}s, then rage for 7s: +${L(lv, 40, 20)} Attack, +${L(lv, 25, 10)}% Lifesteal, +20% Move Speed, and her basic attacks cleave, dealing ${Math.round(rageCleave(lv) * 100)}% of the blow to every other enemy in a cone behind her target. Wings of light stay on her back for as long as the rage lasts.`,
        fn(h, lv) {
          skfx(h, 'kaela2', h.x, h.y, { r: 280 });
          for (const e of enemiesIn(h.team, h.x, h.y, 280)) { dmg(h, e, L(lv, 150, 100) + 0.6 * h.ad, 'phys', { skill: true }); if (!e.dead && G.kit >= 46) stun(e, rageStun(lv)); }
          addBuff(h, { k: 'rage', t: 7, dur: 7, ad: L(lv, 40, 20), ls: L(lv, 25, 10), msMul: 1.2, aura: '#ff4a1f', ci: 2, lv });
        } },
    ],
  },
  rook: {
    name: 'Rook', title: 'Mountain Breaker', cls: 'Fighter', spell: 'sprint', melee: true, rate: [8, 6, 6, 4],
    look: { body: '#7a5a3a', trim: '#d9d2c4', skin: '#b98a66', hair: '#d9d2c4', hat: 'bald', weapon: 'hammer', cape: null },
    skills: [
      { name: 'Ground Slam', ic: 'quake', c: '#ffb35c', max: 6, cd: [6.5, 5], cost: [45, 70], range: 320, cast: 'point',
        ind: { t: 'circle', r: 230 }, ai: { t: 'point', r: 230, delay: 0.35, wave: true },
        desc: lv => `Smash the ground ahead: ${L(lv, 250, 55)} (+90% Attack) damage and a 40% slow for 1.5s.`,
        fn(h, lv, tx, ty) {
          delayAoE(h, tx, ty, { delay: 0.35, r: 230, c: '#ffb35c', ci: 0, n: 'rook0', hit(e) { dmg(h, e, L(lv, 250, 55) + 0.9 * h.ad, 'phys', { skill: true }); slow(e, 0.4, 1.5); } });
        } },
      { name: 'Warcry', ic: 'cry', c: '#ffd76a', max: 6, cd: [12, 9.5], cost: [60, 85], cast: 'self',
        ind: { t: 'self', r: 0 }, ai: { t: 'buff', esc: true },
        desc: lv => `Roar: gain a shield of ${L(lv, 250, 60)} (+7% max HP) and 30% Move Speed for 3s.`,
        fn(h, lv) { shield(h, L(lv, 250, 60) + 0.07 * h.maxHp, 3); addBuff(h, { k: 'warcry', t: 3, msMul: 1.3 }); skfx(h, 'rook1', h.x, h.y, { ang: h.face }); } },
      { name: 'Whirlwind', ic: 'spin', c: '#ff8a5c', max: 3, cd: [45, 35], cost: [110, 150], cast: 'self', ult: true,
        ind: { t: 'self', r: 300 }, ai: { t: 'self', r: 280, ult: true },
        desc: lv => `Spin for 3.5s, striking everything around you for ${L(lv, 110, 50)} (+45% Attack) damage every 0.5s while moving 15% faster.`,
        fn(h, lv) {
          addBuff(h, { k: 'whirl', t: 3.5, msMul: 1.15, spin: true }); skfx(h, 'rook2', h.x, h.y, { r: 300 });
          zone(h, h.x, h.y, { dur: 3.5, r: 300, tick: 0.5, follow: h, look: 'spin', c: '#ff8a5c', ci: 2, hit(e) { dmg(h, e, L(lv, 110, 50) + 0.45 * h.ad, 'phys', { skill: true }); } });
        } },
    ],
  },
  vex: {
    name: 'Vex', title: 'Dusk Stalker', cls: 'Assassin', spell: 'retribution', melee: true, rate: [3, 9, 3, 9],
    look: { body: '#3b3552', trim: '#b98cff', skin: '#d8b79c', hair: '#1d1a2b', hat: 'hood', weapon: 'dagger', cape: '#272238' },
    skills: [
      { name: 'Shadow Dart', ic: 'dart', c: '#b98cff', max: 6, cd: [7, 5], cost: [50, 75], range: 780, cast: 'dir',
        ind: { t: 'line', w: 70 }, ai: { t: 'line', speed: 1500 },
        desc: lv => `Throw a blade that deals ${L(lv, 275, 64)} (+90% Attack) damage to the first enemy hit and slows it 40% for 1.5s.`,
        fn(h, lv, tx, ty, ang) {
          lineProj(h, ang, { speed: 1500, range: 780, w: 70, look: 'dart', c: '#b98cff', ci: 0, hit(e) { dmg(h, e, L(lv, 275, 64) + 0.9 * h.ad, 'phys', { skill: true }); slow(e, 0.4, 1.5); skfx(h, 'vex0h', e.x, e.y, { ang }); } });
        } },
      { name: 'Blink Strike', ic: 'blink', c: '#d0b0ff', max: 6, cd: [9.5, 7], cost: [60, 85], range: 430, cast: 'point', noRoot: true,
        ind: { t: 'circle', r: 220 }, ai: { t: 'gap', esc: true, land: true },
        desc: lv => `Vanish and reappear at the target spot, slashing nearby enemies for ${L(lv, 200, 50)} (+80% Attack) damage.`,
        fn(h, lv, tx, ty) {
          const x0 = h.x, y0 = h.y;
          blink(h, tx, ty);
          skfx(h, 'vex1', h.x, h.y, { x0, y0, r: 220 });
          for (const e of enemiesIn(h.team, h.x, h.y, 220)) dmg(h, e, L(lv, 200, 50) + 0.8 * h.ad, 'phys', { skill: true });
        } },
      { name: 'Death Mark', ic: 'skull', c: '#ff5d7a', max: 3, cd: [40, 30], cost: [100, 140], range: 600, cast: 'point', noRoot: true, ult: true, heroTarget: true,
        ind: { t: 'circle', r: 150 }, ai: { t: 'target', ult: true, finisher: true },
        desc: lv => `Leap onto an enemy hero and strike for ${L(lv, 400, 200)} (+120% Attack) plus 24% of their missing HP. They are marked for ${FLURRY_T}s: your next ${FLURRY_N} basic attacks on the marked hero come in a flurry, one on the heels of the other, and then your attack speed is back to normal.`,
        fn(h, lv, tx, ty) {
          const t = nearestEnemyHero(h, tx, ty, 280, 700); if (!t) return false;
          const a = fatan2(h.y - t.y, h.x - t.x);
          const x0 = h.x, y0 = h.y;
          blink(h, t.x + fcos(a) * 90, t.y + fsin(a) * 90);
          skfx(h, 'vex2', t.x, t.y, { x0, y0, x1: h.x, y1: h.y }); sfx('boom', t.x, t.y);
          dmg(h, t, L(lv, 400, 200) + 1.2 * h.ad + 0.24 * (t.maxHp - t.hp), 'phys', { skill: true });
          if (!t.dead) startFlurry(h, t, 2);
        } },
    ],
  },
  tavi: {
    /* fluid: his skills can be cast in the middle of his own dash, with no pause between casts, so the whole kit chains */
    name: 'Tavi', title: 'Dune Strider', cls: 'Assassin', spell: 'retribution', melee: true, fluid: true, rate: [3, 10, 4, 10],
    look: { body: '#1d5c63', trim: '#e8b24a', skin: '#b07a52', hair: '#1c1614', hat: 'wrap', weapon: 'ring', cape: '#d9b77a', glow: '#ffd76a', wrap: '#efe4cc', sash: '#c2452d', blade: '#e9f1f4', pants: '#3b3229', boot: '#2a2320' },
    skills: [
      { name: 'Glint', ic: 'ringblade', c: '#ffd76a', max: 6, cd: [9, 6.5], cost: [45, 70], range: 820, cast: 'dir',
        ind: { t: 'line', w: 70 }, ai: { t: 'line', speed: 2100 },
        desc: lv => `Hurl a ring blade. The first enemy hit takes ${L(lv, 185, 44)} (+60% Attack) damage and is marked for 4s. Cast again at any moment, even mid-dash, to flash to the marked enemy and strike for ${L(lv, 145, 38)} (+60% Attack).`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'tavi0', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 2100, range: 820, w: 70, look: 'ring', c: '#ffd76a', ci: 0, hit(e) {
            dmg(h, e, L(lv, 185, 44) + 0.6 * h.ad, 'phys', { skill: true });
            if (!e.dead && !h.dead) { h.re[reIx(h, 0)] = { until: G.t + 4, tgt: e }; skfx(h, 'tavi0h', e.x, e.y, { tid: e.id, dur: 4 }); }
          } });
        },
        two: { name: 'Mirage Step', ic: 'blink', cast: 'self', noRoot: true, ind: { t: 'self', r: 0 }, ai: { t: 'mark' },
          desc: lv => `Flash to the marked enemy and strike for ${L(lv, 145, 38)} (+60% Attack) damage.`,
          fn(h, lv, tx, ty, ang, re) {
            const t = re.tgt; if (!t || t.dead || hyp(t.x - h.x, t.y - h.y) > 1500) { h.re[reIx(h, 0)] = null; return false; }
            const a = fatan2(h.y - t.y, h.x - t.x), x0 = h.x, y0 = h.y;
            blink(h, t.x + fcos(a) * (t.r + 50), t.y + fsin(a) * (t.r + 50)); h.face = fatan2(t.y - h.y, t.x - h.x);
            skfx(h, 'tavi0b', t.x, t.y, { x0, y0, x1: h.x, y1: h.y });
            dmg(h, t, L(lv, 145, 38) + 0.6 * h.ad, 'phys', { skill: true });
          } } },
      { name: 'Ring Scatter', ic: 'scatter', c: '#59e0d0', max: 6, cd: [11, 8.5], cost: [55, 80], range: 600, cast: 'dir',
        ind: { t: 'cone', a: 0.4 }, ai: { t: 'line', speed: 1700, wave: true, r: 520 },
        desc: lv => `Scatter five ring blades in a fan. Each deals ${L(lv, 105, 27)} (+40% Attack) damage; extra hits on the same enemy deal 30%. They hang in the air for 5s: cast again at any moment, even while they still fly, to call them back through everything in their way for ${L(lv, 86, 24)} (+35% Attack) each.`,
        fn(h, lv, tx, ty, ang) {
          const ri = reIx(h, 1), hm = {}, old = h.re[ri] && h.re[ri].until > G.t && h.re[ri].pts || [], pts = old.slice(), re = { until: G.t + 5, ready: G.t + 0.12, pts };
          skfx(h, 'tavi1', h.x, h.y, { ang });
          for (const q of old) if (q.prop) q.prop.t = q.prop.dur = 5;       // blades already out wait for the new ones
          for (let i = -2; i <= 2; i++) {
            const a = ang + i * 0.17, q = { x: h.x + fcos(a) * 600, y: h.y + fsin(a) * 600, prop: null, proj: null }; pts.push(q);
            q.proj = lineProj(h, a, { speed: 1700, range: 600, w: 60, pierce: true, look: 'ring', c: '#59e0d0', ci: 1, quiet: i !== 0,
              hit(e) { const m = hm[e.id] ? 0.3 : 1; hm[e.id] = 1; dmg(h, e, (L(lv, 105, 27) + 0.4 * h.ad) * m, 'phys', { skill: true }); },
              end(p) { q.proj = null; q.x = p.x; q.y = p.y; if (h.re[ri] && h.re[ri].pts && h.re[ri].pts.includes(q) && !h.dead) q.prop = prop(h, q.x, q.y, { dur: h.re[ri].until - G.t, look: 'ring', ci: 1, ang: a }); } });
          }
          h.re[ri] = re;
        },
        two: { name: 'Gather', ic: 'recall', cast: 'self', noRoot: false, ind: { t: 'self', r: 0 }, ai: { t: 'recall' },
          desc: lv => `Call every ring blade back to you, from the air or from where it hangs. Each deals ${L(lv, 86, 24)} (+35% Attack) damage to enemies in its way and slows them 25% for 1s; extra hits on the same enemy deal 30%.`,
          fn(h, lv, tx, ty, ang, re) {
            const hm = {}; skfx(h, 'tavi1r', h.x, h.y, { n: re.pts.length });
            for (const q of re.pts) {
              let x = q.x, y = q.y;
              if (q.proj) { x = q.proj.x; y = q.proj.y; q.proj.kill = true; q.proj = null; }       // still flying: it turns round where it is
              if (q.prop) q.prop.t = 0;
              retProj(h, x, y, { speed: 2000, w: 70, look: 'ring', c: '#59e0d0', ci: 1, hit(e) { const m = hm[e.id] ? 0.3 : 1; hm[e.id] = 1; dmg(h, e, (L(lv, 86, 24) + 0.35 * h.ad) * m, 'phys', { skill: true }); slow(e, 0.25, 1); } });
            }
          } } },
      { name: 'Sandstride', ic: 'stride', c: '#ffb86a', max: 3, cd: [42, 32], cost: [80, 120], range: 470, cast: 'point', noRoot: true, ult: true,
        ind: { t: 'circle', r: 190 }, ai: { t: 'gap', ult: true, esc2: true },
        desc: lv => `Dash to the target spot, striking nearby enemies for ${L(lv, 135, 88)} (+50% Attack) damage, and instantly refresh Glint and Ring Scatter; blades already out stay out. Within 5s you can cast it again to dash once more. You can throw and flash in the middle of the dash.`,
        fn(h, lv, tx, ty) {
          const x0 = h.x, y0 = h.y;
          leapTo(h, tx, ty, 0.18, () => { skfx(h, 'tavi2l', h.x, h.y, { r: 190 }); for (const e of enemiesIn(h.team, h.x, h.y, 190)) dmg(h, e, L(lv, 135, 88) + 0.5 * h.ad, 'phys', { skill: true }); });
          skfx(h, 'tavi2', x0, y0, { x1: h.leap.x1, y1: h.leap.y1 });
          h.cds[0] = h.cds[1] = 0;
          const r1 = h.re[1]; if (r1 && r1.pts && r1.until > G.t) { r1.more = true; r1.until = G.t + 5; for (const q of r1.pts) if (q.prop) q.prop.t = q.prop.dur = 5; }       // blades still out: they wait, and the next cast throws five more before they come home
          h.re[2] = { until: G.t + 5, ready: G.t + 0.2 };
        },
        two: { ai: { t: 'gap2' },
          desc: lv => `Dash once more, striking nearby enemies for ${L(lv, 135, 88)} (+50% Attack) damage.`,
          fn(h, lv, tx, ty) {
            const x0 = h.x, y0 = h.y;
            leapTo(h, tx, ty, 0.18, () => { skfx(h, 'tavi2l', h.x, h.y, { r: 190 }); for (const e of enemiesIn(h.team, h.x, h.y, 190)) dmg(h, e, L(lv, 135, 88) + 0.5 * h.ad, 'phys', { skill: true }); });
            skfx(h, 'tavi2', x0, y0, { x1: h.leap.x1, y1: h.leap.y1, again: 1 });
          } } },
    ],
  },
  kiri: {
    /* Two forms. Heron (0): a ranged caster who sets wards and looses one long arrow. Tiger (1): hand to hand, a leap and a dash.
       The ultimate swaps form, is known from level 1 (freeUlt) and makes the new form's two skills ready at once. */
    name: 'Kiri', title: 'Eclipse Weaver', cls: 'Mage', cls2: 'Assassin', spell: 'flicker', rate: [3, 9, 8, 10], freeUlt: true,
    forms: { names: ['Heron', 'Tiger'], range: 165, as: 25, tough: 16 },       // the Tiger: hand to hand, quicker hands, a thicker hide
    base: Object.assign({}, CLASS_BASE.Mage, { hp: 2480, hpG: 165, ad: 108, armor: 18, armorG: 2.9, as: 0.86, range: 520, ms: 256 }),
    look: { body: '#4b2f78', trim: '#d8b15c', skin: '#f2dccf', hair: '#e6e1f0', weapon: 'eclipse', cape: '#4b2f78', glow: '#c79bff', heron: '#b48cff', tiger: '#e052ff', boot: '#2b1c3f', shawl: '#c7b2f2', crystal: '#cdb0ff',       // the Mystic Mage (heron: her colour),
      plate: '#1b1a24', under1: '#3f1a2c', skin1: '#6f6384', hair1: '#17121f', hair1b: '#35264f', horn: '#3a2c38', blade: '#c35cff' },       // and the Abyssal Assassin (tiger: hers)
    skills: [
      { name: 'Paper Ward', ic: 'ward', c: '#b48cff', max: 6, cd: [9, 7], cost: [60, 85], range: 680, cast: 'point',
        ind: { t: 'circle', r: 160 }, ai: { t: 'point', r: 200, delay: 0.8, wave: true },
        desc: lv => `Heron: set a ward on the ground (three at most, 40s). The first enemy to come near is caught, heroes before anything else: slowed 70% for 1s, then it bursts for ${L(lv, 250, 58)} (+80% Magic) damage around them and marks everyone hit.`,
        fn(h, lv, tx, ty) {
          const p = nearestWalkable(tx, ty), W0 = h.wards || (h.wards = []);
          while (W0.length >= 3) { const o = W0.shift(); o.gone = null; o.t = 0; }
          const a = trap(h, p.x, p.y, { r: 150, arm: 0.6, dur: 40, look: 'ward', ci: 0, spring(e) { wardBurst(h, lv, e); }, gone(a) { const i = W0.indexOf(a); if (i >= 0) W0.splice(i, 1); } });
          W0.push(a); skfx(h, 'kiri0', p.x, p.y, { x0: h.x, y0: h.y });
        },
        alt: { name: 'Pounce', ic: 'pounce', c: '#e052ff', cd: [7, 5.5], cost: [40, 60], range: 430, noRoot: true,
          ind: { t: 'circle', r: 180 }, ai: { t: 'gap', wave: true },
          desc: lv => `Tiger: leap to a spot, striking for ${L(lv, 240, 54)} (+90% Magic) damage, and gain a shield of ${L(lv, 170, 48)} (+60% Magic) for 3s. Each enemy hit spends one of its marks.`,
          fn(h, lv, tx, ty) {
            const x0 = h.x, y0 = h.y; shield(h, L(lv, 170, 48) + 0.6 * h.ap, 3);
            leapTo(h, tx, ty, 0.24, () => { skfx(h, 'kiri0t', h.x, h.y, { r: 180 }); for (const e of enemiesIn(h.team, h.x, h.y, 180)) { dmg(h, e, L(lv, 240, 54) + 0.9 * h.ap, 'magic', { skill: true }); useMark(h, e); } });
            skfx(h, 'kiri0j', x0, y0, { x1: h.leap.x1, y1: h.leap.y1 });
          } } },
      { name: 'Far Flight', ic: 'longshot', c: '#cdb0ff', max: 6, cd: [12, 9], cost: [80, 110], range: 1500, cast: 'dir',
        ind: { t: 'line', w: 70 }, ai: { t: 'line', speed: 1500, far: true },
        desc: lv => `Heron: loose a spirit arrow a very long way. The first enemy hit is marked, takes ${L(lv, 230, 52)} (+60% Magic) damage and is stunned 0.5s; the further it flew, the more of both, up to double damage and a 2.5s stun. An arrow that passes over one of your wards carries its burst along. A long hit quickens you for 2s.`,
        fn(h, lv, tx, ty, ang) {
          const ox = h.x, oy = h.y; skfx(h, 'kiri1', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1500, range: 1500, w: 70, look: 'vlance', c: '#cdb0ff', ci: 1,
            step(p) { p.k = clamp(hyp(p.x - ox, p.y - oy) / 1350, 0, 1); if (!p.ward && h.wards) for (const a of h.wards) if (a.t > 0 && hyp(a.x - p.x, a.y - p.y) < 90) { p.ward = true; a.t = 0; skfx(h, 'kiri1w', a.x, a.y, { ang }); break; } },
            hit(e, p) {
              const k = p.k || 0; dmg(h, e, (L(lv, 230, 52) + 0.6 * h.ap) * (1 + k), 'magic', { skill: true }); stun(e, 0.5 + 2 * k); mark(h, e);
              skfx(h, 'kiri1h', e.x, e.y, { k, ang: p.ang, tid: e.id, dur: 0.5 + 2 * k });
              if (p.ward && !e.dead) wardBurst(h, lv, e);
              if (k > 0.45 && !h.dead) addBuff(h, { k: 'farflight', t: 2, msMul: 1.25 });
            } });
        },
        alt: { name: 'Rake', ic: 'claws', c: '#f07cff', cd: [10, 8], cost: [50, 70], range: 480, noRoot: true,
          ind: { t: 'line', w: 100 }, ai: { t: 'gap', esc: true, wave: true },
          desc: lv => `Tiger: rush through enemies for ${L(lv, 240, 54)} (+100% Magic) damage. Each enemy hit spends one of its marks, and spending a mark makes Rake ready again at once.`,
          fn(h, lv, tx, ty, ang) {
            skfx(h, 'kiri1t', h.x, h.y, { ang });
            startDash(h, ang, 480, 1500, { w: 95, hit(e) { dmg(h, e, L(lv, 240, 54) + 1.0 * h.ap, 'magic', { skill: true }); skfx(h, 'kiri1c', e.x, e.y, { ang }); if (useMark(h, e)) { h.cds[1] = 0; h.pv.rakeT = G.t; } } });
          } } },
      { name: 'Tiger Mask', keep: true, ic: 'mask', c: '#e052ff', max: 4, cd: [5, 3.8], cost: [20, 20], cast: 'self', noRoot: true, ult: true, swap: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'form' },
        desc: lv => `Turn the mask: become the Tiger. You fight hand to hand with 16 more armor and magic resist, your attacks hit for ${L(lv, 22, 14)} (+35% Magic) extra magic damage and spend marks, Pounce and Rake are ready at once, and you run 30% faster for 1s. Known from level 1; each level shortens the wait and sharpens the claws.`,
        fn(h, lv) { setForm(h, 1); addBuff(h, { k: 'maskturn', t: 1, msMul: 1.3 }); skfx(h, 'kiri2', h.x, h.y, { f: 1 }); },
        alt: { name: 'Heron Mask', ic: 'mask', c: '#b48cff',
          desc: lv => `Turn the mask back: become the Heron. Paper Ward and Far Flight are ready at once, and you run 30% faster for 1s.`,
          fn(h, lv) { setForm(h, 0); addBuff(h, { k: 'maskturn', t: 1, msMul: 1.3 }); skfx(h, 'kiri2', h.x, h.y, { f: 0 }); } } },
    ],
  },
  lyra: {
    name: 'Lyra', title: 'Frostborn Sovereign', cls: 'Mage', spell: 'flicker', melee: false, rate: [3, 9, 6, 4],
    look: { body: '#3d6cc4', trim: '#b9c9df', skin: '#f3d8c8', hair: '#e4e9f2', hat: 'crown', weapon: 'icestaff', cape: '#1f2d63', glow: '#8fe0ff', fur: '#f4f6fa', pants: '#242c55', boot: '#cdeeff', eye: '#7fe8ff' },
    skills: [
      { name: 'Arc Bolt', ic: 'orb', c: '#6fc8ff', max: 6, cd: [6, 4.5], cost: [65, 90], range: 820, cast: 'dir',
        ind: { t: 'line', w: 80 }, ai: { t: 'line', speed: 1250, wave: true },
        desc: lv => `Launch a bolt that bursts on the first enemy hit, dealing ${L(lv, 300, 70)} (+100% Magic) damage in a small area.`,
        fn(h, lv, tx, ty, ang) {
          const boom = p => {
            skfx(h, 'lyra0', p.x, p.y, { r: 190 });
            for (const e of enemiesIn(h.team, p.x, p.y, 190)) dmg(h, e, L(lv, 300, 70) + 1.0 * h.ap, 'magic', { skill: true });
          };
          skfx(h, 'lyra0c', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1250, range: 820, w: 80, look: 'frostbolt', c: '#6fc8ff', ci: 0, quiet: true, hit(e, p) { boom(p); }, end: boom });
        } },
      { name: 'Frost Ring', ic: 'frost', c: '#b0f2ff', max: 6, cd: [11, 9], cost: [80, 105], range: 700, cast: 'point',
        ind: { t: 'circle', r: 210 }, ai: { t: 'point', r: 210, delay: 0.7 },
        desc: lv => `After 0.7s a ring of frost erupts: ${L(lv, 220, 50)} (+70% Magic) damage and enemies are rooted for ${L(lv, 1.2, 0.1).toFixed(1)}s.`,
        fn(h, lv, tx, ty) {
          delayAoE(h, tx, ty, { delay: 0.7, r: 210, c: '#b0f2ff', look: 'frost', ci: 1, n: 'lyra1', hit(e) { dmg(h, e, L(lv, 220, 50) + 0.7 * h.ap, 'magic', { skill: true }); root(e, L(lv, 1.2, 0.1)); if (e.kind === 'hero') skfx(h, 'lyra1r', e.x, e.y, { tid: e.id, dur: L(lv, 1.2, 0.1) }); } });
        } },
      { name: 'Starfall', ic: 'star', c: '#9ff5ec', max: 3, cd: [45, 35], cost: [140, 180], range: 800, cast: 'point', ult: true,
        ind: { t: 'circle', r: 330 }, ai: { t: 'point', r: 330, delay: 0.3, ult: true },
        desc: lv => `Call down stars of ice for ${STARFALL_T}s. Enemies inside take ${L(lv, 110, 50)} (+30% Magic) damage every 0.5s and are slowed 30%, and whoever stays under them for ${STARFALL_STAY}s is rooted for ${STARFALL_ROOT}s (once for each Starfall).`,
        fn(h, lv, tx, ty) {
          skfx(h, 'lyra2c', h.x, h.y, { tx, ty }); const late = G.kit >= 21;       // (before KIT_V 21 the stars fell for three seconds and held nobody)
          zone(h, tx, ty, { dur: late ? STARFALL_T : 3, r: 330, tick: 0.5, look: 'icefall', c: '#9ff5ec', ci: 2, hold: late ? { stay: STARFALL_STAY, root: STARFALL_ROOT, fx: 'lyra2r' } : null, hit(e) { dmg(h, e, L(lv, 110, 50) + 0.3 * h.ap, 'magic', { skill: true }); slow(e, 0.3, 0.7); } });
        } },
    ],
  },
  zephyr: {
    name: 'Zephyr', title: 'Stormcaller', cls: 'Mage', spell: 'aegis', melee: false, rate: [4, 8, 8, 3],
    look: { body: '#2f8f8a', trim: '#e8f6f2', skin: '#d6ae8c', hair: '#e8f6f2', hat: 'crown', weapon: 'orb', cape: '#1c5a58', glow: '#8ff0e0' },
    skills: [
      { name: 'Gale Lance', ic: 'wind', c: '#8ff0e0', max: 6, cd: [6.5, 5], cost: [60, 85], range: 950, cast: 'dir',
        ind: { t: 'line', w: 70 }, ai: { t: 'line', speed: 1700, wave: true },
        desc: lv => `Fire a lance of wind that pierces every enemy in a line for ${L(lv, 250, 60)} (+85% Magic) damage.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'zephyr0', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1700, range: 950, w: 70, pierce: true, look: 'lance', c: '#8ff0e0', ci: 0, hit(e) { dmg(h, e, L(lv, 250, 60) + 0.85 * h.ap, 'magic', { skill: true }); } });
        } },
      { name: 'Cyclone', ic: 'vortex', c: '#6fd0ff', max: 6, cd: [12, 10], cost: [85, 110], range: 650, cast: 'point',
        ind: { t: 'circle', r: 230 }, ai: { t: 'point', r: 230, delay: 0.2 },
        desc: lv => `Summon a cyclone for 3s. Enemies inside take ${L(lv, 60, 16)} (+18% Magic) damage every 0.5s and are slowed 45%.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'zephyr1', tx, ty, { r: 230 });
          zone(h, tx, ty, { dur: 3, r: 230, tick: 0.5, look: 'cyclone', c: '#6fd0ff', ci: 1, hit(e) { dmg(h, e, L(lv, 60, 16) + 0.18 * h.ap, 'magic', { skill: true }); slow(e, 0.45, 0.7); } });
        } },
      { name: 'Tempest Beam', ic: 'beam', c: '#c8fff4', max: 3, cd: [48, 38], cost: [150, 190], range: 1300, cast: 'dir', ult: true,
        ind: { t: 'line', w: 180 }, ai: { t: 'line', speed: 2600, ult: true, r: 1150 },
        desc: lv => `Channel for 0.6s, then unleash a huge beam: ${L(lv, 480, 240)} (+130% Magic) damage and a ${beamStun(lv).toFixed(1)}s stun to everything in its path. The Ironwill Totem does not turn this stun away.`,
        fn(h, lv, tx, ty, ang) {
          h.castLock = 0.6;
          skfx(h, 'zephyr2c', h.x, h.y, { ang });
          beam(h, ang, { delay: 0.6, len: 1300, w: 180, c: '#c8fff4', ci: 2, hit(e) { dmg(h, e, L(lv, 480, 240) + 1.3 * h.ap, 'magic', { skill: true }); stun(e, beamStun(lv, G.kit), G.kit >= 23); } });
        } },
    ],
  },
  orin: {
    /* a warden of the thornwood who throws leaves of iron: what he throws skips from one enemy to the next (weapon 'leaf') */
    name: 'Orin', title: 'Ironleaf Warden', cls: 'Marksman', spell: 'flicker', melee: false, rate: [5, 8, 6, 2],
    look: { body: '#3b2f27', trim: '#d08a3e', skin: '#e2b792', hair: '#4f3320', hat: 'wreath', weapon: 'leaf', cape: '#2e5a3d', glow: '#b8f06a', blade: '#93a69d', pants: '#27352e', boot: '#2e241d' },
    skills: [
      { name: "Hunter's Poise", ic: 'poise', c: '#8be0c0', max: 6, cd: [15, 12], cost: [60, 85], cast: 'self',
        ind: { t: 'self', r: 0 }, ai: { t: 'shield', r: 640, esc: true },
        desc: lv => `Steady yourself behind a shield of ${L(lv, 260, 60)} (+60% Attack) for 5s. While it holds you move 20% faster, attack ${L(lv, 20, 6)}% faster and cannot be stunned, rooted or pulled, and 25% of the damage you deal is added to it (10% against anything but a hero), up to half your max HP.`,
        fn(h, lv) {
          h.shields = h.shields.filter(q => q.k !== 'poise');
          const sh = { v: L(lv, 260, 60) + 0.6 * h.ad, t: 5, k: 'poise' }; h.shields.push(sh);
          addBuff(h, { k: 'poise', t: 5, msMul: 1.2, as: L(lv, 20, 6), steady: true, sh, aura: '#8be0c0', ci: 0 });
          skfx(h, 'orin0', h.x, h.y, {});
        } },
      { name: 'Barbed Throw', ic: 'cripple', c: '#b8f06a', max: 6, cd: [8, 6], cost: [55, 80], range: 900, cast: 'dir',
        ind: { t: 'line', w: 70 }, ai: { t: 'line', speed: 1700, wave: true },
        desc: lv => `Hurl a heavy barbed leaf through every enemy in a line for ${L(lv, 220, 50)} (+90% Attack) damage and a 60% slow for 1s. Whatever it hits is marked for 4s: your next basic attack on a marked enemy spends the mark, and its skips do not weaken.`,
        fn(h, lv, tx, ty, ang) {
          let first = true; skfx(h, 'orin1', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1700, range: 900, w: 70, pierce: true, look: 'leaf', big: 1, c: '#b8f06a', ci: 1, hit(e) {
            const a = L(lv, 220, 50) + 0.9 * h.ad; dmg(h, e, a, 'phys', { skill: true }); slow(e, 0.6, 1); orinMark(h, e);
            if (first) { first = false; ricochet(h, e, a * 0.6, { n: 4, k: 0.8, r: 340, f: { skill: true }, c: '#b8f06a', ci: 1 }); }
          } });
        } },
      { name: 'Bramble Snare', ic: 'bramble', c: '#ffcf5c', max: 3, cd: [44, 36], cost: [110, 150], range: 950, cast: 'dir', ult: true, heroTarget: true,
        ind: { t: 'line', w: 90 }, ai: { t: 'line', speed: 1500, ult: true, r: 900, hero: true },
        desc: lv => `Throw a seed pod that flies past minions and creeps and catches the first enemy hero in its path, rooting them for 1.4s. After 0.9s it bursts into thorns for ${L(lv, 300, 150)} (+90% Attack) damage around them, and seeds leap to every other enemy hero close by, to root them and burst in turn. A second burst on the same enemy deals 40%. It does nothing unless it finds a hero.`,
        fn(h, lv, tx, ty, ang) {
          const S = { got: {}, hm: {}, n: 0 }; let live = true; skfx(h, 'orin2', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1500, range: 950, w: 90, pierce: true, quiet: true, look: 'pod', c: '#ffcf5c', ci: 2, hit(e, p) {
            if (!live || e.kind !== 'hero') return; live = false; p.left = 0; S.got[e.id] = 1; orinSnare(h, lv, e, S);
          } });
        } },
    ],
  },
  mira: {
    name: 'Mira', title: 'Wildwood Trapper', cls: 'Marksman', spell: 'sprint', melee: false, rate: [3, 8, 6, 5],
    look: { body: '#8a5a2b', trim: '#8be0c0', skin: '#c99a78', hair: '#2f2a25', hat: 'feather', weapon: 'bow', cape: '#5a3a1c' },
    skills: [
      { name: 'Triple Shot', ic: 'arrows', c: '#8be0c0', max: 6, cd: [6.5, 5], cost: [50, 75], range: 760, cast: 'dir',
        ind: { t: 'cone', a: 0.22 }, ai: { t: 'line', speed: 1600, wave: true },
        desc: lv => `Fire three arrows. Each deals ${L(lv, 180, 45)} (+75% Attack) damage; extra hits on the same target deal 35%.`,
        fn(h, lv, tx, ty, ang) {
          const hm = {}; skfx(h, 'mira0', h.x, h.y, { ang });
          for (let i = -1; i <= 1; i++) lineProj(h, ang + i * 0.2, { speed: 1600, range: 760, w: 55, look: 'arrow', c: '#8be0c0', ci: 0, hit(e) {
            const m = hm[e.id] ? 0.35 : 1; hm[e.id] = 1; dmg(h, e, (L(lv, 180, 45) + 0.75 * h.ad) * m, 'phys', { skill: true });
          } });
        } },
      { name: 'Snare Trap', ic: 'trap', c: '#ffb35c', max: 6, cd: [12, 9.5], cost: [60, 85], range: 620, cast: 'point',
        ind: { t: 'circle', r: 180 }, ai: { t: 'point', r: 180, delay: 0.9 },
        desc: lv => `Toss a trap that springs after 0.9s: ${L(lv, 150, 40)} (+50% Attack) damage and a 1.3s root.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'mira1c', tx, ty, { x0: h.x, y0: h.y });
          delayAoE(h, tx, ty, { delay: 0.9, r: 180, c: '#ffb35c', look: 'trap', ci: 1, n: 'mira1', hit(e) { dmg(h, e, L(lv, 150, 40) + 0.5 * h.ad, 'phys', { skill: true }); root(e, 1.3); } });
        } },
      { name: 'Eagle Eye', ic: 'eye', c: '#ffd76a', max: 3, cd: [46, 30], cost: [100, 140], cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'buff', ult: true },
        desc: lv => `For ${L(lv, 8, 2)}s gain +${L(lv, 150, 50)} attack range, +${L(lv, 50, 25)} Attack and 25% Attack Speed. Each level makes it last 2s longer and come back 8s sooner.`,
        fn(h, lv) { addBuff(h, { k: 'eagle', t: L(lv, 8, 2), range: L(lv, 150, 50), ad: L(lv, 50, 25), as: 25, aura: '#ffd76a', ci: 2 }); skfx(h, 'mira2', h.x, h.y, {}); } },
    ],
  },
  sera: {
    name: 'Sera', title: 'Dawn Chorister', cls: 'Support', spell: 'aegis', melee: false, rate: [5, 4, 8, 3],
    look: { body: '#e6dcc4', trim: '#f2c14e', skin: '#f0cdb0', hair: '#c9773a', hat: 'halo', weapon: 'wand', cape: '#b89a5a', glow: '#fff1b8' },
    skills: [
      { name: 'Mending Light', ic: 'heal', c: '#8ff0a8', max: 6, cd: [8, 6.5], cost: [70, 95], range: 650, cast: 'point',
        ind: { t: 'circle', r: 260 }, ai: { t: 'heal', r: 260 },
        desc: lv => `Bless an area: allies are healed for ${L(lv, 220, 54)} (+60% Magic) and enemies take ${L(lv, 120, 30)} (+40% Magic) damage. You are always healed for half.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'sera0', tx, ty, { r: 260 });
          const amt = L(lv, 220, 54) + 0.6 * h.ap; let self = false;
          for (const a of alliesIn(h.team, tx, ty, 260)) { heal(h, a, amt); if (a === h) self = true; }
          if (!self) heal(h, h, amt * 0.5);
          for (const e of enemiesIn(h.team, tx, ty, 260)) dmg(h, e, L(lv, 120, 30) + 0.4 * h.ap, 'magic', { skill: true });
        } },
      { name: 'Binding Chain', ic: 'chain', c: '#ffe08a', max: 6, cd: [11, 9], cost: [70, 95], range: 800, cast: 'dir',
        ind: { t: 'line', w: 80 }, ai: { t: 'line', speed: 1400 },
        desc: lv => `Cast a chain of light. The first enemy hit takes ${L(lv, 180, 45)} (+60% Magic) damage and is rooted for 1.4s.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'sera1', h.x, h.y, { ang });
          lineProj(h, ang, { speed: 1400, range: 800, w: 80, look: 'chain', c: '#ffe08a', ci: 1, hit(e) { dmg(h, e, L(lv, 180, 45) + 0.6 * h.ap, 'magic', { skill: true }); root(e, 1.4); if (!e.dead && e.rootT > 0) skfx(h, 'sera1h', e.x, e.y, { dur: e.rootT }); } });
        } },
      { name: 'Sanctuary', ic: 'halo', c: '#fff1b8', max: 3, cd: [55, 45], cost: [140, 180], cast: 'self', ult: true,
        ind: { t: 'self', r: 520 }, ai: { t: 'allyAoE', r: 520, ult: true },
        desc: lv => `Allies around you are healed for ${L(lv, 180, 110)} (+50% Magic), shielded for ${L(lv, 440, 210)} (+100% Magic) for 4s and gain 25% Move Speed.`,
        fn(h, lv) {
          const pts = [];
          for (const a of alliesIn(h.team, h.x, h.y, 520)) {
            if (a.kind === 'hero') pts.push(a.x, a.y);
            heal(h, a, L(lv, 180, 110) + 0.5 * h.ap); shield(a, L(lv, 440, 210) + 1.0 * h.ap, 4);
            addBuff(a, { k: 'sanct', t: 3, msMul: 1.25 });
          }
          skfx(h, 'sera2', h.x, h.y, { r: 520, pts });
        } },
    ],
  },
  /* Two roles. roles[i]: a class and a place on the map; the one she is played in decides which lane her side leaves to her, what she
     is advised to buy and how careful a bot is with her. What she can do is the same in both: every skill has something for friends
     and something for foes, and her passive leans one way or the other with the company she is in.
     Heroes are only ever added after the last one: a recording made before one existed is played with the heroes there were then. */
  miel: {
    name: 'Miel', title: 'Amber Hivekeeper', cls: 'Support', cls2: 'Mage', spell: 'flicker', melee: false, rate: [4, 7, 5, 3],
    roles: [{ cls: 'Support', pos: 'roam', does: 'Keeps the carry alive in the bottom lane and follows the fights.' }, { cls: 'Mage', pos: 'mid', does: 'Holds the middle lane alone and stings whoever comes into reach.' }],
    base: { hp: 2460, hpG: 160, mp: 520, mpG: 45, ad: 104, adG: 5.0, armor: 17, armorG: 2.7, mr: 11, mrG: 1.6, as: 0.80, asG: 1.0, range: 530, ms: 250, hpRegen: 6.5, mpRegen: 4.3 },
    look: { body: '#f1e6c8', trim: '#e9a21f', skin: '#edc9a4', hair: '#4a2f1c', hat: 'veil', weapon: 'skep', cape: '#8a5a1c', glow: '#ffc94a', band: '#3a2a1a', straw: '#d9a441', pants: '#6a4a26', boot: '#3a2a1a', tend: '#fff0b0', sting: '#ff6a2a', bee: ['#ffc233', '#2a1a0e'] },       // (bee: the colours of her bees, body and bands)
    skills: [
      { name: 'Stinger Flight', ic: 'sting', c: '#ffb52e', max: 6, cd: [7.5, 5.5], cost: [65, 90], range: 880, cast: 'dir',
        ind: { t: 'line', w: 100 }, ai: { t: 'line', speed: 1500, wave: true },
        desc: lv => `Send the swarm out in a line. It goes through every enemy in its way for ${L(lv, 210, 46)} (+70% Magic) damage and slows them 30% for 1.5s. Each one keeps a sting for ${STING_T}s: ${+L(lv, 5, 1.8).toFixed(1)} (+2.5% Magic) damage a second and ${Math.round(STING_SLOW * 100)}% slower. Stings add up, ${STING_MAX} at most, and each new one starts their time again. It leaves honey on each allied hero it passes: ${L(lv, 90, 22)} (+25% Magic) health.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'miel0', h.x, h.y, { ang });
          const fed = {};
          lineProj(h, ang, { speed: 1500, range: 880, w: 100, look: 'swarm', c: '#ffb52e', ci: 0, pierce: true,
            hit(e) { dmg(h, e, L(lv, 210, 46) + 0.7 * h.ap, 'magic', { skill: true }); slow(e, 0.3, 1.5); if (G.kit >= 20) sting(h, e, lv); },
            step(p) { for (const a of G.heroes) if (a !== h && a.team === h.team && !a.dead && !fed[a.id] && hyp(a.x - p.x, a.y - p.y) <= p.w / 2 + a.r) { fed[a.id] = 1; heal(h, a, L(lv, 90, 22) + 0.25 * h.ap); skfx(h, 'miel0a', a.x, a.y, { tid: a.id }); } } });
        } },
      { name: 'Honeycomb', ic: 'comb', c: '#ffd76a', max: 6, cd: [13, 10.5], cost: [80, 105], range: 650, cast: 'point',
        ind: { t: 'circle', r: COMB_R }, ai: { t: 'comb', r: COMB_R },
        desc: lv => `Raise a comb of honey on the ground for ${COMB_T}s. Allied heroes standing on it as it rises, you among them, are shielded for ${L(lv, 170, 45)} (+45% Magic). While it stands, allies on it regain ${L(lv, 22, 6)} (+6% Magic) health every 0.5s, and enemies on it are slowed 35% and take ${L(lv, 24, 7)} (+8% Magic) damage every 0.5s.`,
        fn(h, lv, tx, ty) {
          const k = tending(h) ? TEND_K : 1;
          for (const a of alliesIn(h.team, tx, ty, COMB_R)) shield(a, (L(lv, 170, 45) + 0.45 * h.ap) * k, COMB_T);
          skfx(h, 'miel1', tx, ty, { r: COMB_R, dur: COMB_T });
          zone(h, tx, ty, { dur: COMB_T, r: COMB_R, tick: 0.5, look: 'comb', c: '#ffd76a', ci: 1,
            hit(e) { dmg(h, e, L(lv, 24, 7) + 0.08 * h.ap, 'magic', { skill: true }); slow(e, 0.35, 0.7); },
            each(a) { for (const p of alliesIn(h.team, a.x, a.y, a.r)) heal(h, p, L(lv, 22, 6) + 0.06 * h.ap); } });
        } },
      { name: "Queen's Flight", ic: 'crown', c: '#ff9a2e', max: 3, cd: [50, 40], cost: [140, 180], cast: 'self', ult: true,
        ind: { t: 'self', r: HIVE_R }, ai: { t: 'self', r: HIVE_R, ult: true, mend: true },
        desc: lv => `The queen leads the whole hive out around you for ${HIVE_T2}s and you move 25% faster. As it bursts out, enemies within reach take ${L(lv, 100, 55)} (+30% Magic) damage, are slowed 40% for 1.5s and keep a sting, and allied heroes within reach, you among them, regain ${L(lv, 50, 30)} (+12% Magic) health. Then every 0.5s enemies within reach take ${L(lv, 50, 26)} (+15% Magic) damage and are slowed 25%, and allies regain ${L(lv, 32, 15)} (+8% Magic) health.`,
        fn(h, lv) {
          if (G.kit < 22) {       // as it was: five seconds of the hive about her, and no more
            addBuff(h, { k: 'hive', t: HIVE_T, msMul: 1.2 });
            skfx(h, 'miel2', h.x, h.y, { r: HIVE_R, dur: HIVE_T });
            zone(h, h.x, h.y, { dur: HIVE_T, r: HIVE_R, tick: 0.5, follow: h, look: 'hive', c: '#ff9a2e', ci: 2,
              hit(e) { dmg(h, e, L(lv, 50, 26) + 0.15 * h.ap, 'magic', { skill: true }); slow(e, 0.2, 0.7); },
              each(a) { for (const p of alliesIn(h.team, a.x, a.y, a.r)) heal(h, p, L(lv, 32, 15) + 0.08 * h.ap); } });
            return;
          }
          addBuff(h, { k: 'hive', t: HIVE_T2, msMul: 1.25 });
          skfx(h, 'miel2', h.x, h.y, { r: HIVE_R, dur: HIVE_T2, q: 1 });
          for (const e of enemiesIn(h.team, h.x, h.y, HIVE_R)) {       // the burst: a blow, a slow and a sting for everyone in reach
            dmg(h, e, L(lv, 100, 55) + 0.3 * h.ap, 'magic', { skill: true });
            if (!e.dead) { slow(e, 0.4, 1.5); sting(h, e, Math.max(1, h.sk[0])); skfx(h, 'miel2h', e.x, e.y, { tid: e.id }); }
          }
          for (const p of alliesIn(h.team, h.x, h.y, HIVE_R)) { heal(h, p, L(lv, 50, 30) + 0.12 * h.ap); if (p !== h) skfx(h, 'miel0a', p.x, p.y, { tid: p.id }); }
          zone(h, h.x, h.y, { dur: HIVE_T2, r: HIVE_R, tick: 0.5, follow: h, look: 'hive', c: '#ff9a2e', ci: 2,
            hit(e) { dmg(h, e, L(lv, 50, 26) + 0.15 * h.ap, 'magic', { skill: true }); slow(e, 0.25, 0.7); },
            each(a) { for (const p of alliesIn(h.team, a.x, a.y, a.r)) heal(h, p, L(lv, 32, 15) + 0.08 * h.ap); } }).q = 1;       // (q: the queen is out, for the eye)
        } },
    ],
  },
  /* A tank who makes herself the target. Her gong is her shield and her voice: struck, it calls out everyone near her, and whoever is
     called out can do nothing but come at her; raised, it puts one shield over her whole side, which they all share. */
  hesta: {
    name: 'Hesta', title: 'Brazen Herald', cls: 'Tank', spell: 'aegis', melee: true, rate: [9, 3, 9, 5],
    look: { body: '#2f6f6a', trim: '#d99a4a', skin: '#c9906c', hair: '#2a1a16', hat: 'crest', weapon: 'gong', cape: '#9a3d24', glow: '#ffcf7a', metal: '#c98a3c', pants: '#3a2c26', boot: '#4a3626', plume: '#c9482a' },
    skills: [
      { name: 'Onrush', ic: 'dash', c: '#e8a04c', max: 6, cd: [10, 8], cost: [55, 80], range: 460, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: 135 }, ai: { t: 'gap', esc: true, thru: true },
        desc: lv => `Run forward behind the gong, through whatever stands in the way. Every enemy she runs through takes ${L(lv, 150, 36)} (+50% Attack) damage and is slowed 40% for 1.5s.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'hesta0', h.x, h.y, { ang });
          startDash(h, ang, 460, 1150, { w: 85, hit(e) { dmg(h, e, L(lv, 150, 36) + 0.5 * h.ad, 'phys', { skill: true }); slow(e, 0.4, 1.5); skfx(h, 'hesta0h', e.x, e.y, { ang }); } });
        } },
      { name: 'Brazen Call', ic: 'gong', c: '#ffcf7a', max: 6, cd: [14, 11], cost: [70, 95], cast: 'self',
        ind: { t: 'self', r: CALL_R }, ai: { t: 'self', r: CALL_R },
        desc: lv => `Strike the gong. Enemies within reach take ${L(lv, 100, 28)} (+40% Attack) magic damage and are taunted for ${callT(lv).toFixed(1)}s: they can do nothing but come at her and hit her with basic attacks. The Ironwill Totem does not turn this taunt away. She gains ${L(lv, 24, 6)} Armor and Magic Resist for 3s.`,
        fn(h, lv) {
          const pts = [];
          addBuff(h, { k: 'brazen', t: 3, armor: L(lv, 24, 6), mr: L(lv, 24, 6) });
          for (const e of enemiesIn(h.team, h.x, h.y, CALL_R)) {
            dmg(h, e, L(lv, 100, 28) + 0.4 * h.ad, 'magic', { skill: true });
            if (!e.dead && taunt(e, h, callT(lv, G.kit), G.kit >= 23) && e.kind === 'hero') { ringAdd(h); if (pts.length < 16) pts.push(e.x, e.y); }
          }
          skfx(h, 'hesta1', h.x, h.y, { r: CALL_R, pts });
        } },
      { name: 'Stand as One', ic: 'linked', c: '#ffe2a8', max: 3, cd: [55, 45], cost: [130, 170], cast: 'self', ult: true,
        ind: { t: 'self', r: POOL_R }, ai: { t: 'allyAoE', r: POOL_R, ult: true, rally: true },
        desc: lv => `Raise the gong. For ${POOL_T}s she and every allied hero within reach of her stand under one shield of ${L(lv, 700, 450)} (+20% of her max HP) that they all share: whatever would hurt any of them comes off it first. An ally who steps out of reach leaves it, and one who steps in joins it.`,
        fn(h, lv) {
          /* one shield object in the list of everyone it covers: what any of them is hit for comes off the same number. It keeps its own
             time (until) and goes with her; sync puts it on whoever of her side is in reach and takes it off whoever is not. */
          const pool = { v: L(lv, 700, 450) + 0.2 * h.maxHp, t: POOL_T, until: G.t + POOL_T, pool: true, by: h }; pool.v0 = pool.v;
          const sync = a => {
            const on = pool.v > 0.5;
            for (const p of G.heroes) {
              if (p.team !== h.team || p.dead) continue;
              const i = p.shields.indexOf(pool), inR = on && hyp(p.x - h.x, p.y - h.y) <= POOL_R + p.r * 0.6;
              if (inR && i < 0) { p.shields.push(pool); if (p !== h) skfx(h, 'hesta2a', p.x, p.y, { tid: p.id }); } else if (!inR && i >= 0) p.shields.splice(i, 1);
            }
            if (a && !on) { a.t = 0; skfx(h, 'hesta2x', h.x, h.y, { r: POOL_R }); }       // worn through: it is over
          };
          sync(null);
          skfx(h, 'hesta2', h.x, h.y, { r: POOL_R, dur: POOL_T });
          zone(h, h.x, h.y, { dur: POOL_T, r: POOL_R, tick: 0.2, follow: h, look: 'bronze', c: '#ffe2a8', ci: 2, hit() {}, each: sync }).pool = pool;
        } },
    ],
  },
  sorrel: {
    /* a gamekeeper of the high moor with a shardlock long gun. She has Focus where others have mana (energy), a first shot that
       counts (lethal: the Long Shot), a cloak to vanish under, a charge for whoever comes too close, and four rounds for one
       enemy a long way off. */
    name: 'Sorrel', title: 'Shardlock Sniper', cls: 'Marksman', spell: 'inspire', melee: false, rate: [2, 9, 4, 6], energy: true, lethal: true,
    base: { hp: 2300, hpG: 150, mp: ENERGY_MAX, mpG: 0, ad: 118, adG: 10.5, armor: 15, armorG: 2.5, mr: 10, mrG: 1.5, as: 0.95, asG: 2.4, range: 590, ms: 245, hpRegen: 6, mpRegen: 0 },
    look: { body: '#55624a', trim: '#c9a24a', skin: '#e0b08c', hair: '#a4502c', hat: 'cap', weapon: 'rifle', cape: '#a8452e', glow: '#7fd8ff', metal: '#8a8f98', wood: '#4a3222', pants: '#3a3530', boot: '#2e2620' },
    skills: [
      { name: 'Fade Out', ic: 'fade', c: '#9fe0c8', max: 6, cd: [5, 2.5], cost: [20, 20], cast: 'self', hush: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'camo', esc: true },
        desc: lv => `Vanish under the cloak for ${CAMO_T}s. Enemies cannot see you or single you out unless they stand right beside you, though whatever covers the ground still catches you. While it lasts you move 30% faster, have +${L(lv, 30, 12)} Attack and regain Focus twice as fast. It ends when you attack, cast or are hurt, and its cooldown only starts when it ends. Under it you hold your fire until you press attack. Cast during Four Rounds, it breaks off the count and looses one round at once.`,
        fn(h, lv) { camoOn(h, lv); recalc(h); if (h.snipe) snipeBreak(h); skfx(h, 'sorrel0', h.x, h.y, {}); } },
      { name: 'Blast Charge', ic: 'charge', c: '#ffb35c', max: 6, cd: [12, 9], cost: [30, 30], range: NADE_R, cast: 'dir',
        ind: { t: 'cone', a: NADE_A }, ai: { t: 'near', r: NADE_R - 100, esc: true, back: true, peel: (h, lv) => L(lv, 150, 40) + 0.5 * h.ad },
        desc: lv => `Throw a charge that bursts in front of you: enemies in the blast take ${L(lv, 150, 40)} (+50% Attack) damage and are knocked back, and you spring back from it yourself. Cast during Four Rounds, it breaks off the count and looses one round at once.`,
        fn(h, lv, tx, ty, ang) {
          if (h.snipe) snipeBreak(h); camoOff(h);
          const c = fcos(ang), s = fsin(ang); skfx(h, 'sorrel1', h.x, h.y, { ang, r: NADE_R });
          for (const e of enemiesInCone(h.team, h.x, h.y, NADE_R, ang, NADE_A)) {
            dmg(h, e, L(lv, 150, 40) + 0.5 * h.ad, 'phys', { skill: true });
            if (!e.dead && !e.epic) { const dx = e.x - h.x, dy = e.y - h.y, d = hyp(dx, dy) || 1; pullTo(e, e.x + dx / d * NADE_PUSH, e.y + dy / d * NADE_PUSH, 0.24); skfx(h, 'sorrel1h', e.x, e.y, {}); }
          }
          if (h.rootT <= 0) { leapTo(h, h.x - c * NADE_HOP, h.y - s * NADE_HOP, 0.3, () => {}); h.leap.h = 70; }       // (held fast, she throws it all the same and stays where she is)
        } },
      { name: 'Four Rounds', ic: 'rounds', c: '#7fd8ff', max: 3, cd: [44, 36], cost: [40, 40], range: SNIPE_R, cast: 'point', ult: true, heroTarget: true,
        ind: { t: 'circle', r: 150 }, ai: { t: 'snipe', ult: true },
        desc: lv => `Take aim at one enemy hero, who is shown to your side for as long as you do, and count out ${SNIPE_N} rounds at them, one every ${SNIPE_GAP}s. You stand still for it. Each round follows its mark and deals ${L(lv, 150, 60)} (+45% Attack) damage plus 5% of the health its mark has lost, and gives you back ${SNIPE_FOCUS} Focus. A round stops in the first enemy hero it meets, so another hero can stand in its way. If the count is cut short, each round not fired takes ${Math.round(SNIPE_REFUND * 100)}% off the cooldown. Learned, it also makes every basic attack of yours ${Math.round(SNIPE_CRIT * 100 * lv)}% likelier to strike critically.`,
        fn(h, lv, tx, ty) {
          const t = nearestEnemyHero(h, tx, ty, 330, SNIPE_R + 80); if (!t) return false;
          camoOff(h);
          h.snipe = { tgt: t, n: SNIPE_N, acc: SNIPE_AIM, lv }; h.castLock = SNIPE_AIM + 0.1; h.atkTarget = null;
          for (const e of G.heroes) if (e.team !== h.team && !e.dead && hyp(e.x - h.x, e.y - h.y) <= SNIPE_R) e.revealT = Math.max(e.revealT, G.t + 2);       // through the glass she sees whoever is out there
          skfx(h, 'sorrel2', h.x, h.y, { tid: t.id }); skfx(h, 'sorrel2t', t.x, t.y, { tid: t.id });       // (one where she stands, one where her mark does: each is drawn only for whoever is looking there)
        } },
    ],
  },
  halvar: {
    /* the Lantern-Heart (KIT_V 42: all of him made over. The drover he was is HEROES_WAS.halvar, and a match of an older kit is
       played by that: heroDef). A wanderer who fights with his hands, with a spirit-beast shut in the jade lantern set in his
       breastbone. The smoke that bleeds from it stands up as Lantern Echoes: units of their own (kind 'clone' with `lan`:
       lanSpawn, tickEcho) that count blows and not damage (lanStruck) and feed him as they go out (lanEnd: Returning Sparks).
       His four techniques are on three buttons, each with a second press: Solar Gyre, then Aether Palm (two); Incense Echoes,
       then Spark Vault (two); Unchained Sovereign (a form on a clock: sovOn, sovOff), then Sovereign Collapse (two), which ends
       it. In the form Solar Gyre is the Searing Star-Disc (alt), which keeps the Palm for its second press. */
    name: 'Halvar', title: 'Lantern-Heart', cls: 'Fighter', spell: 'sprint', melee: true, rate: [6, 7, 7, 8],
    forms: { names: ['Wanderer', 'Sovereign'], range: SOV_RANGE, as: 0, tough: 0, sov: true },
    base: Object.assign({}, CLASS_BASE.Fighter, { hp: 2560, mp: 420, ms: 264, range: 160 }),
    look: { body: '#e08a2a', trim: '#c9923c', skin: '#c98f66', hair: '#3a2a22', hat: 'none', weapon: 'fists', cape: null, glow: '#ffb84a', pants: '#34312f', boot: '#2a2422', wrap: '#5a4030', rope: '#b89a6a', jade: '#3fae8a', cloth2: '#3d3936', bead: '#4fb88f', ember: '#ff8a2a', core: '#a070ff' },
    skills: [
      { name: 'Solar Gyre', one: true, ic: 'gyre', c: '#ffb84a', max: 6, cd: [7, 5], cost: [45, 60], range: GYRE_D, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: GYRE_W + 10 }, ai: { t: 'line', speed: GYRE_SPEED, r: GYRE_D + 80, ok: gyreOk },
        desc: lv => `Lunge ${GYRE_D} with a turning fist. The first enemy he meets takes ${L(lv, 150, 36)} (+70% Attack) damage, is knocked back a little and has ${Math.round(GYRE_SHRED * 100)}% less Armor for ${GYRE_SHRED_T}s. Twin Gyre: if a Lantern Echo is within ${GYRE_ECHO_R} of him it goes into the blow with him, which then deals ${Math.round((GYRE_TWIN - 1) * 100)}% more, to every enemy within ${GYRE_AOE} of the one struck, and stuns that one for ${GYRE_STUN}s. For ${PALM_T}s after, press again for Aether Palm.`,
        fn(h, lv, tx, ty, ang) { solarGyre(h, lv, ang); },
        two: AETHER_PALM,
        alt: { name: 'Searing Star-Disc', ic: 'stardisc', c: '#ffd76a', range: DISC_RANGE, cast: 'dir', noRoot: false,
          ind: { t: 'line', w: DISC_W }, ai: { t: 'line', speed: DISC_SPEED, wave: true },
          desc: lv => `Sovereign: throw the gyre as a disc of sunfire, ${DISC_RANGE} far. It goes through minions and creeps and bursts on the first enemy hero it meets, or where its flight ends, into a vortex ${DISC_R} wide: over ${DISC_T}s enemies in it take ${L(lv, 230, 54)} (+90% Attack) damage and ${Math.round(DISC_HP * 100)}% of their max health, and are slowed by ${Math.round(DISC_SLOW * 100)}%. For ${PALM_T}s after, press again for Aether Palm.`,
          fn(h, lv, tx, ty, ang) { starDisc(h, lv, ang); },
          two: AETHER_PALM } },
      { name: 'Incense Echoes', ic: 'incense', c: '#ffc96a', max: 6, cd: [14, 10], cost: [60, 80], range: INC_D, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: 90 }, ai: { t: 'echoes', esc: true },
        desc: lv => `Dash ${INC_D} through incense smoke, and ${LAN_N} Lantern Echoes (${LAN_N2} while he is the Sovereign) stand up out of it for ${LAN_T}s. They go for whatever he is fighting and strike for ${Math.round(lanAd(lv) * 100)}% of his Attack. They can be struck in his place, and one goes out at the second blow from an enemy hero, or the first from a turret. For ${VAULT_T}s, press again for Spark Vault.`,
        fn(h, lv, tx, ty, ang) { incenseEchoes(h, lv, ang); },
        two: { name: 'Spark Vault', ic: 'vault', c: '#ffe08a', cast: 'point', range: VAULT_REACH, card: true,
          ind: { t: 'circle', r: VAULT_R }, ai: { t: 'vault' }, needs: h => !!vaultPick(h, h.x, h.y), needsHint: 'No echo near enough to kick off',
          desc: lv => `Kick off one of his echoes and vault to a spot within ${VAULT_D} of where it stood, over walls. Enemies within ${VAULT_R} of where he lands take ${L(lv, 110, 26)} (+45% Attack) damage. The echo goes out at once, which is a Returning Spark.`,
          fn(h, lv, tx, ty) { return sparkVault(h, lv, tx, ty); } } },
      { name: 'Unchained Sovereign', keep: true, ic: 'sovereign', c: '#ffcf5a', max: 3, cd: [80, 60], cost: [100, 100], range: 0, cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'sov', ult: true },
        desc: lv => `Open the lantern: for ${SOV_T}s he wears the golden flame of the spirit-beast shut in it. A shield of ${L(lv, 350, 250)} (+10% of his max health), ${Math.round(sovMs(lv) * 100)}% Move Speed and ${sovAs(lv)}% Attack Speed. His blows reach ${SOV_RANGE} as claws of flame and cut everyone else in a narrow arc in front of him for ${Math.round(SOV_CLEAVE * 100)}% of the blow. Solar Gyre is the Searing Star-Disc, and Incense Echoes calls a third echo. After ${SOV_ARM}s, press again for Sovereign Collapse. The cooldown starts when the flame goes out.`,
        fn(h, lv) { sovOn(h, lv); },
        two: { name: 'Sovereign Collapse', ic: 'collapse', c: '#c9a0ff', cast: 'dir', range: COL_LEN, card: true,
          ind: { t: 'line', w: COL_W }, ai: { t: 'collapse' },
          desc: lv => `Draw the flame into one core of dark violet and gold for ${COL_T}s, then let it go as a beam ${COL_LEN} long and ${COL_W} wide: every enemy in it takes ${L(lv, 520, 280)} (+110% Attack) magic damage and ${Math.round(COL_HP * 100)}% of the health it is missing. Letting it go ends Unchained Sovereign.`,
          fn(h, lv, tx, ty, ang) { collapse(h, lv, ang); } } },
    ],
  },
  odile: {
    /* a duellist out of the glassworks, with a blade of rose glass and a looking glass slung on her back. Glasswalk takes her into
       the glass (h.gw: gwStart, gwTick, gwEnd), where nothing can reach her while she cuts whoever stands near the one she went
       for. Anneal is a kneel (h.med: anStart, anTick, anEnd) that mends her and turns blows, and whenever it ends her edge is keen
       for a while (the buff 'keen': true damage on her basic attacks). Quicksilver (the buff 'quick') is speed of foot and of
       hand that a takedown lengthens. Her passive counts her basic attacks: every fourth, her reflection strikes with her
       (h.twin: twinStrike), and each one takes a second off Glasswalk. */
    name: 'Odile', title: 'Silverglass Duelist', cls: 'Assassin', spell: 'retribution', melee: true, rate: [4, 9, 2, 8], kneel: true,
    build: ['swift', 'quickblade', 'galebow', 'totem', 'reaver', 'fang'],
    base: Object.assign({}, CLASS_BASE.Assassin, { as: 1.0, asG: 2.2 }),
    look: { body: '#4a5a7c', trim: '#dbe3f0', skin: '#e3b99a', hair: '#4b2654', hat: 'none', weapon: 'glassblade', cape: null, glow: '#ff8fc0', blade: '#ffd9ea', mirror: '#dfe8f5', pants: '#2c3548', boot: '#1f2533', acc: '#ff8fc0', sash: '#e0679c' },
    skills: [
      { name: 'Glasswalk', ic: 'facets', c: '#ff8fc0', max: 6, cd: [14, 11], cost: [55, 80], range: GW_RANGE, cast: 'point', noRoot: true,
        ind: { t: 'circle', r: 130 }, ai: { t: 'target', any: true, wave: true },
        desc: lv => `Step into the glass at an enemy (the one nearest where it is aimed, or nearest her). For most of a second nothing can touch her while she cuts up to ${GW_N} enemies standing near one another, one after the other, for ${gwBase(lv)} (+${Math.round(GW_AD * 100)}% Attack) each, half as much again to minions and monsters. With nobody new in reach the cut goes to the first of them again, for a quarter of that. She steps out beside the first, or, if the skill is pressed again while she is in the glass, back where she went in. Each of her basic attacks takes 1s off its cooldown.`,
        needs(h, tx, ty) { return !!gwPick(h, tx, ty, 80); },       // (asked before a press is sent, in a networked match: a little more reach than the cast will have, for the steps she takes meanwhile)
        fn(h, lv, tx, ty) { const t = gwPick(h, tx, ty); if (!t) return false; gwStart(h, t, lv); },
        two: { name: 'Turn Back', ic: 'back', c: '#ff8fc0', cast: 'self', quiet: true, hush: true, ind: { t: 'self', r: 0 }, ai: { t: 'none' },       // (quiet: a choice made, not a cast)
          desc: lv => `Pressed while she is in the glass: she will step out where she went in, not beside the enemy. Pressed once more: beside the enemy after all.`,
          fn(h) { return gwTurn(h); } } },
      { name: 'Anneal', ic: 'kneel', c: '#e9f0ff', max: 6, cd: [20, 15], cost: [60, 85], range: 0, cast: 'self',
        ind: { t: 'self', r: 0 }, ai: { t: 'kneel' },
        desc: lv => `Kneel for up to ${AN_T}s. She mends ${anHeal(lv)} health a second, more the worse she is hurt (twice that at death's door), and takes ${Math.round(AN_DR * 100)}% less damage (${Math.round(AN_DR_T * 100)}% less from turrets). Moving, attacking, casting or pressing it again ends it. When it ends her edge is keen for ${KEEN_T}s: her basic attacks deal ${keenBase(lv)} (+${Math.round(KEEN_AD * 100)}% of her bonus Attack) true damage on top. While she kneels, Quicksilver and a keen edge do not run down, and each second counts as an attack for Second Image.`,
        fn(h, lv) { anStart(h, lv); },
        two: { name: 'Rise', ic: 'rise', cast: 'self', ind: { t: 'self', r: 0 }, ai: { t: 'none' },
          desc: lv => `Stand up at once, her edge keen for ${KEEN_T}s.`,
          fn(h) { if (!h.med) { h.re[reIx(h, 1)] = null; return false; } anEnd(h); } } },
      { name: 'Quicksilver', ic: 'quick', c: '#ffd0e4', max: 3, cd: [60, 48], cost: [100, 140], range: 0, cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'buff', ult: true },
        desc: lv => `For ${QS_T}s she moves ${Math.round(qsMs(lv) * 100)}% faster, attacks ${qsAs(lv)}% faster and cannot be slowed. A kill or an assist while it lasts adds ${QS_MORE}s. Once it is learned, every kill or assist also takes ${Math.round(QS_CUT * 100)}% off what is left of Glasswalk's and Anneal's cooldowns.`,
        fn(h, lv) { qsStart(h, lv); } },
    ],
  },
  senka: {
    /* a tailor of the unlit hours, as much a moth as a man (a seamstress until Version 36), with a bodkin as long as his forearm.
       Needlework throws the needles he has gathered, as a fan (h.pv.nd: needleVolley). Silk Tether is a leap that ties the first
       hero he comes down on to the spot, and he keeps two of them ready (h.pv.jump while he is in the air: tetherSeek; the thread:
       u.tie, tether, tieStep; the two: charges, h.chg). Snuff the Lamps is night for the other side (G.night: nightFall,
       tickVision, nightFar) and speed for him. His passive is two things: unseen he mends, is quick and gathers needles
       (h.pv.dusk: senkaTick), and his blows take a hero's quickness for his own (sapHit).
       Two roles, both an assassin's: the jungle, or the bottom lane beside the carry (player: the second is a player's to choose;
       a side of bots does not put him there, having no tank or support to spare for it). */
    name: 'Senka', title: 'Nightsilk Moth', cls: 'Assassin', spell: 'execute', melee: true, rate: [2, 9, 6, 7], needle: true,
    roles: [{ cls: 'Assassin', pos: 'jungle', as: 'Jungler', does: 'Clears the camps unseen, then comes out of the dark at whoever is alone.' }, { cls: 'Assassin', pos: 'roam', as: 'Roamer', player: true, does: 'Goes down the bottom lane with the carry, ties down whoever steps forward and follows the fights.' }],
    base: Object.assign({}, CLASS_BASE.Assassin, { hp: 2300, hpG: 158, armor: 17, armorG: 2.8, ms: 272 }),
    look: { body: '#3b3350', trim: '#cfc3a0', skin: '#dcbba2', hair: '#ebe5d6', hat: 'none', weapon: 'bodkin', cape: null, glow: '#c9b6ff', wing: '#6a5a86', wing2: '#d6c79a', spot: '#ffb347', thread: '#f4ecd6', needle: '#e6e9f2', pants: '#2a2438', boot: '#1c1826', acc: '#ffb347', sash: '#8f7fe0' },
    skills: [
      { name: 'Needlework', ic: 'needles', c: '#d9c8ff', stolen(h) { h.pv.nd = NEEDLE_MAX; }, max: 6, cd: [5, 3.5], cost: [35, 55], range: NEEDLE_RANGE, cast: 'dir',
        ind: { t: 'cone', a: NEEDLE_FAN * 2 + 0.06 }, ai: { t: 'line', speed: NEEDLE_SPEED, wave: true, ok: (h, t) => needleOk(h, t) },
        desc: lv => `He carries up to ${NEEDLE_MAX} needles: one for every basic attack that lands, and one every ${NEEDLE_REST}s while he is unseen. Throw all he has at once, spread like a fan (the first where he aims, the rest to either side of it), each straight through everything in its way: ${needleBase(lv)} (+${Math.round(needleAd() * 100)}% Attack) damage a needle, ${Math.round(NEEDLE_PVE * 100)}% of that to minions and monsters. Up close every needle goes through the same enemy; from far off only one does. It cannot be cast with none: the number on its button is how many he has.`,
        needs(h) { return (h.pv.nd | 0) > 0; }, needsHint: 'No needles yet',
        fn(h, lv, tx, ty, ang) { return needleVolley(h, lv, ang); } },
      { name: 'Silk Tether', ic: 'tether', c: '#f4ecd6', max: 6, cd: [14, 10], cost: [60, 85], range: TETHER_RANGE, cast: 'dir', noRoot: true, charges: TETHER_N, chKit: 29, gap: TETHER_GAP,       // (charges: how many casts it keeps ready, as of the kit chKit; gap: seconds from one to the next)
        ind: { t: 'line', w: 110 }, ai: { t: 'gap', esc: true, pin: true },
        desc: lv => `Leap up to ${TETHER_RANGE} that way, walls or no walls. The first enemy hero he comes down on takes ${tetherBase(lv)} (+${Math.round(TETHER_AD * 100)}% Attack) damage and is stitched to the spot for ${tetherT(lv).toFixed(2)}s: that hero can still fight and move, but no step, dash, leap, flicker or pull takes them further than ${TETHER_R} from it. He keeps ${TETHER_N} leaps ready: each one spent comes back by itself after the cooldown, and one can follow another after ${TETHER_GAP}s; a hero who is on his thread already does not stop the next leap. The number on its button is how many he has.`,
        fn(h, lv, tx, ty, ang) { tetherLeap(h, lv, ang); } },
      { name: 'Snuff the Lamps', ic: 'snuff', c: '#8f7fe0', max: 3, cd: [60, 48], cost: [100, 140], range: 0, cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'buff', ult: true },
        desc: lv => `Night falls on the other side for ${NIGHT_T}s, wherever they are. Each enemy hero sees only what is within ${NIGHT_R} of himself, his own side included, and what he cannot see he cannot aim at. Their minions and turrets fight on. For as long Senka moves ${Math.round(nightMs(lv) * 100)}% faster and attacks ${nightAs(lv)}% faster, and his needles are filled at once.`,
        fn(h, lv) { nightFall(h, lv); } },
    ],
  },
  zephyrus: {
    /* a warrior of the high eyries (KIT_V 30): eagle-headed and winged, in white storm-plate, with a glaive that has a blade at
       either end. Aero-Charge: h.pv.n, one for each basic attack that lands and one for each cast of a skill of his that hurts
       anybody (aeroHit); full, his next blow sends a gale out in front of him (aeroGale). Skyward Dash leaves quick air where he
       went (an area that is a line: skyway, skyTick). Gale Burst leaves the wind round him for a moment, and a shot of the other
       side's that is in it is turned aside (the area's `turn`: turned, in tickProjs). Cyclone Crash is a leap, a landing that
       draws in and throws up, and a whirlwind with lightning in it. */
    name: 'Zephyrus', title: 'Tempest Vanguard', cls: 'Fighter', spell: 'execute', melee: true, rate: [6, 7, 7, 8], aero: true,
    base: Object.assign({}, CLASS_BASE.Fighter, { range: 175 }),
    look: { body: '#eef1f3', trim: '#e2b247', skin: '#f4f2ec', hair: '#1f9f96', hat: 'none', weapon: 'glaive', cape: null, glow: '#8ff4ff', teal: '#1c8f88', cloth: '#176e6a', wing: '#eceef1', wing2: '#78848f', beak: '#f0b93a', eye: '#ffd76a', blade: '#d3f7f2', shaft: '#2b4850', pants: '#1d3a44', boot: '#dfe4e8', acc: '#e2b247' },
    skills: [
      { name: 'Skyward Dash', ic: 'skydash', c: '#9ff3e6', max: 6, cd: [10, 7.5], cost: [50, 70], range: ZD_D, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: 120 }, ai: { t: 'gap', thru: true, esc: true },
        desc: lv => `Dash ${ZD_D} with a cut of the glaive: every enemy in the way takes ${L(lv, 150, 36)} (+60% Attack) damage. The air he went through stays quick for ${ZD_T}s: he and the heroes of his side move ${skyMs(lv)}% faster while they are on that line, and for ${ZD_STAY}s after they leave it.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'zephyrus0', h.x, h.y, { ang, d: ZD_D });
          const o = { w: 80, hit(e) { dmg(h, e, zdDmg(h, lv), 'phys', { skill: true }); skfx(h, 'zephyrus0h', e.x, e.y, { ang }); }, end() { skyEnd(h); } };
          const z = zone(h, h.x, h.y, { dur: ZD_T, r: 0, tick: 0.2, look: 'skyway', c: '#9ff3e6', ci: 0, hit() {}, each(a) { skyway(a, lv); } });
          z.x0 = z.x1 = h.x; z.y0 = z.y1 = h.y; z.w = ZD_W; z.o = o; z.bc = skinColor(h.key, h.skin, 0); h.pv.sky = z;
          startDash(h, ang, ZD_D, ZD_SPEED, o);
        } },
      { name: 'Gale Burst', ic: 'galeburst', c: '#c9fff4', max: 6, cd: [12, 9.5], cost: [60, 85], range: 0, cast: 'self',
        ind: { t: 'self', r: ZG_R }, ai: { t: 'near', r: ZG_R - 30, wave: true },
        desc: lv => `Swing the glaive in a full circle: enemies within ${ZG_R} take ${L(lv, 170, 40)} (+70% Attack) damage, and for ${ZG_T}s the wind stays round him and goes where he goes. Any shot of the other side's that comes into it is thrown back for ${L(lv, 60, 14)} (+30% Attack) damage: one that was after somebody goes after whoever threw it, and one thrown along a line goes back the way it came and strikes the first enemy in its way. Arrows, bolts and skills thrown through the air alike; a turret's or a crystal's shot is not.`,
        fn(h, lv) {
          skfx(h, 'zephyrus1', h.x, h.y, { r: ZG_R });
          for (const e of enemiesIn(h.team, h.x, h.y, ZG_R)) dmg(h, e, zgDmg(h, lv), 'phys', { skill: true });
          const a = zone(h, h.x, h.y, { dur: G.kit >= 32 ? ZG_T : ZG_T0, r: ZG_R, tick: 0.25, follow: h, look: 'gale', c: '#c9fff4', ci: 1, hit() {} }); a.turn = 1;
          if (G.kit >= 32) a.back = zgBack(h, lv);       // (what a shot it throws back does, as of now)
        } },
      { name: 'Cyclone Crash', ic: 'cyclone', c: '#4fd0ff', max: 3, cd: [55, 45], cost: [110, 150], range: ZC_RANGE, cast: 'point', noRoot: true, ult: true,
        ind: { t: 'circle', r: ZC_R }, ai: { t: 'point', r: ZC_R, delay: ZC_FLY, ult: true, ok: crashOk },
        desc: lv => `Leap high and come down up to ${ZC_RANGE} away. Enemies within ${ZC_R} of where he lands take ${L(lv, 260, 120)} (+80% Attack) damage, are pulled in to the middle and thrown into the air for ${ZC_AIR}s. A whirlwind stands there for ${ZC_T}s: its lightning strikes everyone in it for ${L(lv, 30, 14)} (+10% Attack) magic damage every ${ZC_TICK}s.`,
        fn(h, lv, tx, ty) {
          const x0 = h.x, y0 = h.y;
          leapTo(h, tx, ty, ZC_FLY, () => {
            const x = h.x, y = h.y; skfx(h, 'zephyrus2', x, y, { r: ZC_R, dur: ZC_T }); sfx('boom', x, y);
            for (const e of enemiesIn(h.team, x, y, ZC_R)) {
              dmg(h, e, zcDmg(h, lv), 'phys', { skill: true }); if (e.dead) continue;
              if (!e.epic) { const dx = e.x - x, dy = e.y - y, d = hyp(dx, dy); if (d > ZC_IN) pullTo(e, x + dx / d * ZC_IN, y + dy / d * ZC_IN, 0.24); }
              knockUp(e, ZC_AIR, 190);
            }
            zone(h, x, y, { dur: ZC_T, r: ZC_R, tick: ZC_TICK, look: 'tornado', c: '#4fd0ff', ci: 2, hit(e) { dmg(h, e, zcShock(h, lv), 'magic', { skill: true }); skfx(h, 'zephyrus2z', e.x, e.y, { tid: e.id }); } });
          });
          h.leap.h = ZC_HIGH; skfx(h, 'zephyrus2a', h.leap.x1, h.leap.y1, { r: ZC_R, x0, y0, t: ZC_FLY });
        } },
    ],
  },
  caelen: {
    /* a weaver of glass (KIT_V 31): silver-haired, in a long green coat edged with gold, his left forearm and hand of clear
       crystal, a slender lance tipped with it in his right. His basic attacks and Prism Spike leave a Mirror Mark (u.mm: mmSet)
       that his skills spend for more damage and a shield (mmUse), and he leaves glass lying about: a shard by the target of each
       basic attack, three behind whoever Prism Spike strikes, and the spikes in that enemy (u.gs) (h.pv.gl: glassAdd, glassNodes).
       Shattering Reflection is a row of mirrors that every piece of his glass near it throws a beam to (mirrorTick). Crystal
       Storm bursts every piece of it in its circle, and is the stronger for each (glassBurst). */
    name: 'Caelen', title: 'Glass Weaver', cls: 'Mage', spell: 'flicker', melee: false, rate: [4, 9, 7, 5], glass: true, base: Object.assign({}, CLASS_BASE.Mage, { hp: 2450, ms: 254 }),       // (a little sturdier and quicker on his feet than the other mages: he fights nearer than they do)
    look: { body: '#1f4a3c', trim: '#d9b45a', skin: '#e6c3a6', hair: '#b9bfc8', hat: 'none', weapon: 'lance', cape: null, glow: '#bfe9ff', under: '#232a4a', crystal: '#cfeeff', boot: '#161a26', acc: '#d9b45a', sash: '#2b3460' },
    skills: [
      { name: 'Prism Spike', ic: 'prismspike', c: '#bfe9ff', max: 6, cd: [6.5, 4.5], cost: [55, 80], range: PS_RANGE, cast: 'dir',
        ind: { t: 'line', w: PS_W }, ai: { t: 'line', speed: PS_SPEED, wave: true, r: 800, ok: spikeOk },
        desc: lv => `Throw a cascade of glass spikes from his crystal arm. The first enemy in their way takes ${L(lv, 230, 46)} (+85% Magic) damage, is given a Mirror Mark, and has spikes of glass left in it for ${SPIKED_T}s; three shards fall on the ground behind it, and the rest of the cascade goes on ${PS_PAST} further: ${Math.round(PS_REST * 100)}% of the damage, and a Mirror Mark, for whoever is there. The spikes in an enemy count as a piece of his glass, where that enemy stands.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'caelen0', h.x, h.y, { ang });
          lineProj(h, ang, { speed: PS_SPEED, range: PS_RANGE, w: PS_W, pierce: true, look: 'spikes', c: '#bfe9ff', ci: 0, hit(e, p) {
            if (p.first) { mmUse(h, e); dmg(h, e, psDmg(h, lv) * PS_REST, 'magic', { skill: true }); if (!e.dead) mmSet(h, e); return; }       // (the rest of the cascade, going on past the first: it marks whoever it strikes)
            p.first = 1; p.left = Math.min(p.left, PS_PAST);
            mmUse(h, e); dmg(h, e, psDmg(h, lv), 'magic', { skill: true }); skfx(h, 'caelen0h', e.x, e.y, { ang, tid: e.id });
            const c = fcos(ang), s = fsin(ang); PS_DROP.forEach((d, i) => glassAdd(h, e.x, e.y, e.x + c * d - s * (i - 1) * PS_SIDE, e.y + s * d + c * (i - 1) * PS_SIDE));
            if (e.dead) return; mmSet(h, e); if (mmOn(h, e)) e.gs = { by: h.id, until: G.t + SPIKED_T };
          } });
        } },
      { name: 'Shattering Reflection', ic: 'mirrors', c: '#ffd9f4', max: 6, cd: [12, 9.5], cost: [75, 100], range: SR_RANGE, cast: 'point',
        ind: { t: 'circle', r: SR_LEN / 2 }, ai: { t: 'point', r: 200, delay: 0.2, wave: true, ok: mirrorOk },
        desc: lv => `Raise a row of stained-glass mirrors at a place for ${SR_T}s. Every piece of his glass within ${SR_LINK} of them, shards on the ground and spikes in an enemy alike, throws a beam of light to the mirrors, and goes on doing so. Enemies caught on a beam, or standing at the mirrors, take ${L(lv, 30, 7)} (+9% Magic) damage every ${SR_TICK}s and are slowed ${Math.round(SR_SLOW * 100)}%.`,
        fn(h, lv, tx, ty, ang) {
          const px = -fsin(ang) * SR_LEN / 2, py = fcos(ang) * SR_LEN / 2, S = {};
          const a = zone(h, tx, ty, { dur: SR_T, r: 0, tick: SR_TICK, look: 'mirrors', c: '#ffd9f4', ci: 1, hit() {}, each(z) { mirrorTick(h, z, lv, S); } });
          a.x0 = tx - px; a.y0 = ty - py; a.x1 = tx + px; a.y1 = ty + py; a.ang = ang; a.beams = [];
          skfx(h, 'caelen1', tx, ty, { ang, x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1 });
        } },
      { name: 'Crystal Storm', ic: 'crystalstorm', c: '#c9b6ff', max: 3, cd: [50, 40], cost: [120, 160], range: CS_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: CS_R }, ai: { t: 'point', r: CS_R, delay: CS_DELAY, ult: true, ok: stormOk },
        desc: lv => `Drive the lance into the ground. After ${CS_DELAY}s every piece of his glass within ${CS_R} of a place up to ${CS_RANGE} away bursts: shards, the spikes in an enemy, and his mirrors. Enemies there are pulled in to the middle, stunned for ${CS_STUN}s and take ${L(lv, 340, 150)} (+100% Magic) damage, and ${L(lv, 40, 16)} (+10% Magic) more for each piece that burst, up to ${CS_MAX} (spikes and mirrors count as two). It leaves a Mirror Mark on those it strikes.`,
        fn(h, lv, tx, ty) {
          let n = -1; const burst = () => { if (n < 0) n = glassBurst(h, tx, ty); return n; };
          h.castLock = 0.35; skfx(h, 'caelen2a', tx, ty, { r: CS_R, t: CS_DELAY });
          delayAoE(h, tx, ty, { delay: CS_DELAY, r: CS_R, c: '#c9b6ff', ci: 2, n: 'caelen2', look: 'storm',
            hit(e) {
              const k = burst(); mmUse(h, e); dmg(h, e, csDmg(h, lv) + k * csPiece(h, lv), 'magic', { skill: true }); if (e.dead) return;
              if (!e.epic) { const dx = e.x - tx, dy = e.y - ty, d = hyp(dx, dy); if (d > CS_IN) pullTo(e, tx + dx / d * CS_IN, ty + dy / d * CS_IN, 0.22); }
              stun(e, CS_STUN); mmSet(h, e);       // (and whoever lives through it is marked anew)
            }, done() { burst(); } });
        } },
    ],
  },
  sari: {
    /* a nomad of the time-worn desert (KIT_V 33): goggles pushed up into her hair, a teal tunic and cowl, a brass gauntlet, a great
       hourglass on her back and a staff headed with cogs. She plays in the middle lane as a mage or beside the carry as a support
       (roles). Her casts leave sand on the ground that gives her mana and speed back (sandDrop, sandTick). Chrono-Shards slows
       hands as well as feet (chronoSlow). Recall Rift marks a hero of either side and brings them back to that spot three seconds
       later (riftMark, riftBack). Hourglass Stasis is a dome in which their side all but stands still, their shots too, and
       her side's skills come back faster (stasisDome; the sim: atkK, cdRate, and tickProjs for the shots). */
    name: 'Sari', title: 'Temporal Nomad', cls: 'Mage', cls2: 'Support', spell: 'flicker', melee: false, rate: [4, 6, 9, 4], sand: true,
    roles: [{ cls: 'Mage', pos: 'mid', does: 'Holds the middle lane, wears them down with gears and pulls them back out of their own retreat.' }, { cls: 'Support', pos: 'roam', does: 'Stays by the carry: undoes a mistake with Recall Rift, and stops a fight in its tracks with the hourglass.' }],
    base: Object.assign({}, CLASS_BASE.Mage, { hp: 2420, ms: 252, range: 530 }),
    look: { body: '#3f8f8a', trim: '#c9963a', skin: '#b98058', hair: '#4a2c1c', hat: 'none', weapon: 'cogstaff', cape: null, glow: '#ffd76a', scarf: '#2f7f7c', pants: '#5a452f', boot: '#4a3423', leather: '#6b4a2c', lens: '#6fe0d8', sand: '#ffd76a', star: '#b79cff' },
    skills: [
      { name: 'Chrono-Shards', ic: 'chronoshards', c: '#ffcf5a', max: 6, cd: [7, 5], cost: [60, 85], range: CG_RANGE, cast: 'dir',
        ind: { t: 'cone', a: CG_FAN * 2 + 0.08 }, ai: { t: 'line', speed: CG_SPEED, wave: true },
        desc: lv => `Throw a volley of ${CG_N} golden gears in a narrow fan, through everything in their way. An enemy struck by one takes ${L(lv, 210, 44)} (+70% Magic) damage, and loses ${Math.round(CG_SLOW * 100)}% of its move speed and its attack speed for ${CG_T}s. A second or third gear into the same enemy does ${Math.round(CG_MORE * 100)}% of the damage.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'sari0', h.x, h.y, { ang }); const S = {};
          for (let k = 0; k < CG_N; k++) {
            const p = lineProj(h, ang + (k - (CG_N - 1) / 2) * CG_FAN, { speed: CG_SPEED, range: CG_RANGE, w: CG_W, pierce: true, look: 'gear', c: '#ffcf5a', ci: 0, hit(e) {
              const n = S[e.id] = (S[e.id] | 0) + 1; dmg(h, e, cgDmg(h, lv) * (n > 1 ? CG_MORE : 1), 'magic', { skill: true }); if (e.dead) return;
              chronoSlow(e, CG_SLOW, CG_T); skfx(h, 'sari0h', e.x, e.y, { tid: e.id });
            } });
            p.gk = k;
          }
        } },
      { name: 'Recall Rift', ic: 'recallrift', c: '#ffd76a', max: 6, cd: [14, 10], cost: [70, 95], range: RR_RANGE, cast: 'point',
        ind: { t: 'circle', r: RR_PICK }, ai: { t: 'rift' },
        desc: lv => `Mark the hero nearest a place, friend or foe (with no hero there, an enemy unit; with nothing there, herself). After ${RR_T}s they are brought back to exactly where they stood when they were marked. An ally is given ${L(lv, 90, 28)} (+35% Magic) health and ${Math.round(RR_LOST * 100)}% of the health lost since the mark; an enemy takes ${L(lv, 230, 52)} (+80% Magic) damage. The Ironwill Totem keeps the mark off; an enemy who cannot be moved is hurt where it stands.`,
        fn(h, lv, tx, ty) { riftMark(h, riftPick(h, tx, ty), lv); } },
      { name: 'Hourglass Stasis', ic: 'stasis', c: '#ffd76a', max: 3, cd: [60, 48], cost: [130, 170], range: HS_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: HS_R }, ai: { t: 'comb', r: HS_R, ult: true },
        desc: lv => `Throw the great hourglass. Where it lands enemies take ${L(lv, 200, 100)} (+50% Magic) damage, and a dome of slowed time ${HS_R} wide stands for ${HS_T}s: enemies in it move and attack ${Math.round(HS_SLOW * 100)}% slower, their turrets fire that much slower, and their shots crawl through it at ${Math.round(HS_SHOT * 100)}% of their speed. The skills of her own side in it come back ${HS_CD} times as fast.`,
        fn(h, lv, tx, ty) {
          h.castLock = 0.3; skfx(h, 'sari2a', tx, ty, { r: HS_R, t: HS_FLY });
          delayAoE(h, tx, ty, { delay: HS_FLY, r: HS_R, c: '#ffd76a', ci: 2, n: 'sari2', look: 'hourglass', hit(e) { dmg(h, e, hsDmg(h, lv), 'magic', { skill: true }); }, done() { stasisDome(h, tx, ty); } });
        } },
    ],
  },
  hana: {
    /* the last agent of a clan of paper-weavers (KIT_V 35): robes of crimson over black, folded and pleated like paper and edged with
       gold, a porcelain mask pushed to the side of her head, a great folding blade in one hand and shears in the other, and paper
       cranes that keep about her. An assassin of the jungle. Her blows and her skills lay Paper Marks, and the third sets them alight
       (paperMark). Crane Dart is thrown first and followed after (craneStep); Paper Storm goes where she goes, takes their shots out
       of the air and blinds whoever is in it (the sim: blindT); Thousand Fold is a leap at somebody marked that kills him outright
       if it leaves him with little enough (foldPick, foldLand). */
    name: 'Hana', title: 'Origami Phantom', cls: 'Assassin', spell: 'retribution', melee: true, rate: [3, 9, 5, 9], paper: true,
    base: Object.assign({}, CLASS_BASE.Assassin, { ms: 270 }),
    look: { body: '#8e1f2b', trim: '#d9a441', skin: '#f1cfb4', hair: '#17131b', hat: 'none', weapon: 'shears', cape: null, glow: '#ff6a5a', robe: '#1d1519', obi: '#2b1a20', mask: '#f4efe6', lip: '#b3262e', blade: '#c7303a', steel: '#e9d9b0', crane: '#ff5a4a', crane2: '#ffcf5a', boot: '#1c1416', pants: '#1d1519' },
    skills: [
      { name: 'Crane Dart', ic: 'cranedart', c: '#ff5a4a', max: 6, cd: [10, 7.5], cost: [50, 75], range: CRN_RANGE, cast: 'dir',
        ind: { t: 'cone', a: CRN_FAN * 2 + 0.08 }, ai: { t: 'line', speed: CRN_SPEED, wave: true, esc: true },
        desc: lv => `Throw ${CRN_N} paper cranes in a narrow fan, through everything in their way. An enemy struck takes ${L(lv, 150, 36)} (+55% Attack) damage and a Paper Mark; a second or third crane into the same enemy does ${Math.round(CRN_MORE * 100)}% of the damage. For ${CRN_AGAIN}s, cast again to flash to wherever the furthest crane is, cutting everybody on the way for ${L(lv, 110, 28)} (+50% Attack) and marking them.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'hana0', h.x, h.y, { ang }); const S = {}, C = { x0: h.x, y0: h.y, pts: [], a: prop(h, h.x, h.y, { dur: CRN_AGAIN, look: 'cranemark', ci: 0 }) };       // (a: the sign on the ground of where the second cast would take her)
          for (let k = 0; k < CRN_N; k++) {
            const q = { x: h.x, y: h.y }; C.pts.push(q);
            const p = lineProj(h, ang + (k - (CRN_N - 1) / 2) * CRN_FAN, { speed: CRN_SPEED, range: CRN_RANGE, w: CRN_W, pierce: true, look: 'crane', c: '#ff5a4a', ci: 0,
              step(p) { q.x = p.x; q.y = p.y; const m = craneFar(C); C.a.x = m.x; C.a.y = m.y; },
              hit(e) { const n = S[e.id] = (S[e.id] | 0) + 1; dmg(h, e, crnDmg(h, lv) * (n > 1 ? CRN_MORE : 1), 'phys', { skill: true }); if (!e.dead) paperOnce(h, e); } });
            p.gk = k;
          }
          h.re[reIx(h, 0)] = { until: G.t + CRN_AGAIN, ready: G.t + CRN_ARM, cr: C };
        },
        two: { name: 'Fold Step', ic: 'foldstep', cast: 'self', noRoot: true, ind: { t: 'self', r: 0 }, ai: { t: 'crane' },
          desc: lv => `Flash to wherever the furthest crane is, cutting everybody on the way for ${L(lv, 110, 28)} (+50% Attack) damage and marking them.`,
          fn(h, lv, tx, ty, ang, re) { if (!craneStep(h, lv, re)) { h.re[reIx(h, 0)] = null; return false; } } } },
      { name: 'Paper Storm', ic: 'paperstorm', c: '#ffcf5a', max: 6, cd: [13, 10], cost: [60, 85], range: 0, cast: 'self',
        ind: { t: 'self', r: PST_R }, ai: { t: 'near', r: PST_R - 50, wave: true },
        desc: lv => `Spin in a gale of paper for ${PST_T}s. It goes where she goes: enemies within ${PST_R} take ${L(lv, 230, 52)} (+90% Attack) damage over its length and a Paper Mark, any shot of the other side's that comes into it is cut out of the air (a turret's or a crystal's is not), and an enemy hero in it is blinded: until ${PST_BLIND}s after he is out of it he makes out nothing further off than ${NIGHT_R}.`,
        fn(h, lv) {
          skfx(h, 'hana1', h.x, h.y, { r: PST_R, dur: PST_T }); const S = {};
          const a = zone(h, h.x, h.y, { dur: PST_T, r: PST_R, tick: PST_TICK, follow: h, look: 'pstorm', c: '#ffcf5a', ci: 1,
            hit(e) {
              dmg(h, e, pstDmg(h, lv), 'phys', { skill: true }); if (e.dead) return; paperOnce(h, e);
              if (e.kind !== 'hero' && e.kind !== 'clone') return;
              const im = immuneOf(e); if (im) { if (!S[e.id]) { S[e.id] = 1; blocked(e, im); } return; }
              if (!S[e.id]) { S[e.id] = 1; logHold(e, 'dark', Math.max(0.3, a.t) + PST_BLIND); skfx(h, 'hana1h', e.x, e.y, { tid: e.id }); }
              e.blindT = G.t + PST_BLIND;
            } });
          a.turn = 1; addBuff(h, { k: 'pstorm', t: PST_T });
        } },
      { name: 'Thousand Fold', ic: 'thousandfold', c: '#ff5a4a', max: 3, cd: [48, 38], cost: [140, 200], costWas: { kit: 39, v: [100, 140] }, killReset: 39, range: TFD_RANGE, cast: 'point', ult: true, noRoot: true,
        ind: { t: 'circle', r: 150 }, ai: { t: 'fold', ult: true, hero: true },
        desc: lv => `Leap at an enemy hero who wears her Paper Mark or has worn one in the last ${PMK_T}s (the one nearest where she aims, up to ${TFD_RANGE} away) and cut him with both blades for ${L(lv, 240, 110)} (+85% Attack) damage. If that leaves him under ${Math.round(TFD_EXEC * 100)}% of his health he dies of it. Every other enemy within ${TFD_R} takes ${Math.round(TFD_SIDE * 100)}% of the blow, a Paper Mark, and is slowed by ${Math.round(TFD_SLOW * 100)}% for ${TFD_SLOW_T}s. Whenever this kills an enemy hero (the one she leapt at, or one beside him) it is ready again at once. It is cast on heroes only: with no hero marked in reach it is not cast.`,
        fn(h, lv, tx, ty) {
          const t = foldPick(h, tx, ty); if (!t) return false;
          const a = fatan2(h.y - t.y, h.x - t.x);
          h.castLock = TFD_FLY + 0.1; skfx(h, 'hana2a', t.x, t.y, { tid: t.id, t: TFD_FLY, x0: h.x, y0: h.y });
          leapTo(h, t.x + fcos(a) * (t.r + 44), t.y + fsin(a) * (t.r + 44), TFD_FLY, () => foldLand(h, t, lv));
        } },
    ],
  },
  vance: {
    /* an alchemist with a gun (KIT_V 37): a singed leather trench coat, a wide hat with brass goggles on its band, a bandolier of
       vials, a brass gauntlet, a boiler on his back that smokes, and a twin-barrelled cannon fed from it. A marksman who lays
       siege. What he does builds Pressure (prAdd), and a full gauge is spent on the next thing: an Overpressure Round (the sim's
       fireBasic, overRound) or a Siege Blast that reaches further (siegeBlast). Cinder Canister burns the ground, and what a
       full gauge fires through it sets it off (cinderBoom); cast again it is his Recoil Vent, the one way he has of getting
       away (recoilVent). Siege Barrage anchors him where he stands and makes shells of his shots (siegeOn, siegeShell). */
    name: 'Vance', title: 'Cinder-Shot', cls: 'Marksman', spell: 'flicker', melee: false, rate: [4, 9, 6, 7], cannon: true,
    base: Object.assign({}, CLASS_BASE.Marksman, { hp: 2350, hpG: 152, mp: 420, mpG: 32, ad: 114, adG: 10.5, armor: 17, armorG: 2.7, as: 0.9, asG: 2.2, range: 560, ms: 240 }),
    look: { body: '#40302a', trim: '#c9923c', skin: '#d8a580', hair: '#3a302b', hat: 'brim', weapon: 'cannon', cape: null, glow: '#ff8a2a', coat2: '#271c17', hatc: '#33251e', scarf: '#6e3b27', brass: '#c9923c', steel: '#5c6067', dark: '#1f1a18', vial: '#ff9a3c', lens: '#ffb347', strap: '#5a3d28', pants: '#2c2622', boot: '#251c17', smoke: '#8a8580' },
    skills: [
      { name: 'Overpressure Siege Blast', ic: 'siegeblast', c: '#ff8a2a', max: 6, cd: [9, 5], cost: [50, 70], range: SB_RANGE, cast: 'dir', reach: h => prFull(h) ? SB_FAR : SB_RANGE,
        ind: { t: 'line', w: SB_W }, ai: { t: 'line', speed: SB_SPEED, wave: true },
        desc: lv => `Fire a molten blast in a line ${SB_RANGE} long, through everything in its way: ${L(lv, 190, 44)} (+85% Attack) damage, ${Math.round(SB_LESS * 100)}% less for each enemy it has already gone through (never under ${Math.round(SB_MIN * 100)}%). On full Pressure it spends it all: the blast reaches ${SB_FAR}, goes through ${Math.round(SB_PEN * 100)}% of their armour, sets off a Cinder Zone in its way, and leaves a scorched path for ${SB_PATH_T}s that burns whoever stands on it for ${L(lv, 16, 5)} (+6% Attack) every ${SB_PATH_TICK}s and shows them for ${SB_SEE}s.`,
        fn(h, lv, tx, ty, ang) { siegeBlast(h, lv, ang); } },
      { name: 'Cinder Canister', ic: 'canister', c: '#ffb347', max: 6, cd: [14, 10], cost: [65, 85], range: CZ_RANGE, cast: 'point',
        ind: { t: 'circle', r: CZ_R }, ai: { t: 'point', r: CZ_R, delay: CZ_FLY, keep: true },       // (keep: not thrown for a poke: it is the way to his Recoil Vent)
        desc: lv => `Throw a canister. Where it lands the ground burns for ${CZ_T}s, ${CZ_R} wide: enemies on it take ${L(lv, 200, 48)} (+100% Magic) damage over its length and are slowed by ${Math.round(czSlow(lv) * 100)}%. An Overpressure Round or a Siege Blast on full Pressure fired through it sets it off: ${L(lv, 130, 36)} (+50% Attack) damage to everybody on it, and they are rooted for ${CZ_ROOT}s. For ${RV_T}s, cast again for Recoil Vent: a blast in front of him that throws him back the other way.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'vance1c', tx, ty, { x0: h.x, y0: h.y, t: CZ_FLY, id: h.id });
          delayAoE(h, tx, ty, { delay: CZ_FLY, r: CZ_R, c: '#ffb347', ci: 1, n: 'vance1', look: 'canister', hit() {}, done() { cinderZone(h, tx, ty, lv); } });
          h.re[reIx(h, 1)] = { until: G.t + RV_T, ready: G.t + RV_ARM };
        },
        two: { name: 'Recoil Vent', ic: 'recoilvent', cast: 'dir', range: RV_R, hush: true, ind: { t: 'cone', a: RV_A }, ai: { t: 'vent' },
          desc: lv => `Vent the boiler through the barrels: a blast in a cone ${RV_R} long for ${L(lv, 140, 36)} (+50% Attack) damage that throws enemies back a little and slows them by ${Math.round(RV_SLOW * 100)}% for ${RV_SLOW_T}s, while the recoil throws him ${RV_HOP} the other way. On full Pressure he is thrown ${RV_HOP2} and the smoke hides him for ${RV_HIDE}s, until he shoots, casts or is struck (the Pressure is kept).`,
          fn(h, lv, tx, ty, ang) { recoilVent(h, lv, ang); } } },
      { name: 'Siege Barrage', keep: true, ic: 'siegebarrage', c: '#ff8a2a', max: 3, cd: [100, 70], cost: [100, 100], range: 0, cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'siege', ult: true },
        desc: lv => `Drive the braces in and stand anchored for up to ${SG_T}s: ${sgRange(lv)} more reach, ${SG_AS}% attack speed and ${Math.round(SG_DR * 100)}% less damage taken, but he cannot walk. His basic attacks are shells that come down after ${SG_DELAY}s where the target stood: ${L(lv, 110, 60)} (+100% Attack) damage to every enemy within ${SG_R}, a crater ${SG_PIT_R} wide that burns for ${SG_PIT_T}s, and ${PR_SHELL} Pressure. A turret or a crystal he shells takes the whole of it. The stick points his guns: while it is held he shells the enemy nearest the way it points, or with nobody that way the ground as far as he reaches. Moving himself (Flicker, Recoil Vent) does not end it: the braces go in again where he lands. Being stunned, knocked up, pushed or pulled, or taunted by an enemy ends it, as does a second cast.`,
        fn(h, lv) { siegeOn(h, lv); },
        two: { name: 'Stand Down', ic: 'standdown', quiet: true, ind: { t: 'self', r: 0 }, ai: { t: 'stand' },
          desc: () => `Lift the braces and walk again.`,
          fn(h) { siegeEnd(h); } } },
    ],
  },
  golgoth: {
    /* the Rot-Behemoth (KIT_V 45): a hunched hulk of root and bark under a coat of moss, with long arms that end in claws of root, eyes
       like lamps over a fanged maw, and fungus all over him: glowing caps on his back and shoulders, orange shelves on his shoulders,
       purple caps at his wrists, and spores rising off him. A tank who holds his ground among his pods (DC_*, OG_*, SPB_*, MO_*). */
    name: 'Golgoth', title: 'Rot-Behemoth', cls: 'Tank', spell: 'flicker', melee: true, rate: [10, 4, 8, 2],
    base: Object.assign({}, CLASS_BASE.Tank, { hp: 3000, hpG: 240, ms: 250, range: 170, as: 0.78, asG: 1.1, armor: 26, armorG: 4.0 }),
    look: { body: '#5c4a35', trim: '#767c3a', skin: '#6a543c', hair: '#4c5226', hat: null, weapon: null, cape: null, glow: '#5ff2e0',
      bark: '#5c4a35', bark2: '#33281c', moss: '#767c3a', moss2: '#4c5226', cap: '#5ff2e0', shelf: '#c08c5e', wrist: '#a35cd8', eye: '#ffd23a', maw: '#1c0f08', fang: '#e6dab4', spore: '#9dff5a', twig: '#4e3c2a' },
    skills: [
      { name: 'Overgrowth', ic: 'overgrowth', c: '#9be05a', max: 6, cd: [10, 6], cost: [55, 75], range: OG_RANGE, cast: 'dir',
        ind: { t: 'line', w: OG_W }, ai: { t: 'line', speed: OG_SPEED },
        desc: lv => `Drive his claws into the ground: roots tear along it in a line ${OG_RANGE} long, through everything in their way, for ${L(lv, 80, 32)} (+80% bonus Attack, +4% of his max health) physical damage. The first enemy they reach is rooted for ${+ogRoot(lv).toFixed(2)}s.`,
        fn(h, lv, tx, ty, ang) {
          let first = true; skfx(h, 'golgoth0', h.x, h.y, { ang, len: OG_RANGE });
          lineProj(h, ang, { speed: OG_SPEED, range: OG_RANGE, w: OG_W, pierce: true, look: 'roots', c: '#9be05a', ci: 0,
            hit(e) {
              dmg(h, e, ogDmg(h, lv), 'phys', { skill: true });
              if (!first) return; first = false; if (e.dead) return;
              root(e, ogRoot(lv)); if (e.rootT > 0) skfx(h, 'golgoth0h', e.x, e.y, { tid: e.id, dur: e.rootT });
            } });
        } },
      { name: 'Spore Burst', ic: 'sporeburst', c: '#7dff6a', max: 6, cd: [13, 9], cost: [60, 80], range: 0, cast: 'self',
        ind: { t: 'self', r: SPB_R }, ai: { t: 'self', r: SPB_R },
        desc: lv => `Burst the pods on his back: a cloud of spores ${SPB_R} round him. Enemies in it take ${L(lv, 65, 28)} (+50% Magic, +5% bonus health) magic damage, and enemy heroes in it are blinded for ${SPB_BLIND}s: they make out nothing further off than ${NIGHT_R}. He mends ${Math.round(SPB_HEAL * 100)}% of the damage it does to heroes, ${Math.round(SPB_PVE * 100)}% of what it does to minions and monsters.`,
        fn(h, lv) {
          skfx(h, 'golgoth1', h.x, h.y, { r: SPB_R, id: h.id }); let mend = 0;
          for (const e of enemiesIn(h.team, h.x, h.y, SPB_R)) {
            mend += dmg(h, e, spbDmg(h, lv), 'magic', { skill: true }) * (e.kind === 'hero' ? SPB_HEAL : SPB_PVE);
            if (!e.dead) sporeHit(h, e);
          }
          if (mend > 0) heal(h, h, mend);
        } },
      { name: 'Mycelial Onslaught', ic: 'mycelial', c: '#ff9a3c', max: 3, cd: [100, 70], cost: [100, 100], range: MO_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: MO_R }, ai: { t: 'point', r: MO_R, delay: MO_DELAY, ult: true },
        desc: lv => `Sink his roots and send the rot through the ground to where he points, up to ${MO_RANGE} away: ${MO_DELAY}s later it erupts ${MO_R} round. Enemies there take ${L(lv, 180, 100)} (+70% Magic, +8% bonus health) magic damage and are knocked into the air for ${MO_AIR}s, and the rot stays in them for ${MO_ROT_T}s: ${moRot(lv)} (+${Math.round(MO_ROT_HP * 100)}% of their max health) magic damage a second, and they are slowed by ${Math.round(moSlow(lv) * 100)}%.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'golgoth2', tx, ty, { x0: h.x, y0: h.y, r: MO_R, t: MO_DELAY, id: h.id });
          delayAoE(h, tx, ty, { delay: MO_DELAY, r: MO_R, c: '#ff9a3c', ci: 2, n: 'golgoth2x', look: 'mycelium',
            hit(e) { dmg(h, e, moDmg(h, lv), 'magic', { skill: true }); if (e.dead) return; knockUp(e, MO_AIR, MO_LIFT); rotOn(h, e, lv); } });
        } },
    ],
  },  zarek: {
    /* the Fulgurite Conduit (KIT_V 48): a young man with spiky black hair that crackles and eyes that glow, in a navy greatcoat with a
       high collar and long tails over a teal vest, brass on his shoulders, throat and wrists, leather straps and a belt of glowing
       vials, two spears of lightning-glass crossed on his back, and darts of the same he calls into his hands. A mage of four skills (IC_*, ZQ_*, ZW_*, ZE_*,
       ZR_*). In his list the fourth (skills[3]) is Grounding Spire, on W; comb: the order a bot fights with them (Tether, Spire,
       Discharge, Cataclysm). */
    name: 'Zarek', title: 'Fulgurite Conduit', cls: 'Mage', spell: 'flicker', melee: false, rate: [3, 9, 8, 8], comb: [1, 4, 0, 2],
    look: { body: '#1f2f5a', trim: '#a87a3a', skin: '#e6c2a4', hair: '#14161d', hat: null, weapon: 'fulgspear', cape: '#192649', glow: '#6fe8ff',
      vest: '#1d7468', brass: '#8f6224', brass2: '#553614', leather: '#6b4528', gem: '#3fa8ff', vial: '#5fe8ff', crys: '#c4f6ff', core: '#ffd25a',
      eye: '#8ff0ff', hair2: '#26314d', glove: '#2c221c', pants: '#18203c', boot: '#6b4528', bolt: '#7fe6ff', bolt2: '#ffd25a' },
    skills: [
      { name: 'Arcing Discharge', ic: 'arcdischarge', c: '#7fe6ff', max: 4, cd: [6.5, 4.5], cost: [50, 70], range: ZQ_RANGE, cast: 'dir',
        ind: { t: 'line', w: ZQ_W }, ai: { t: 'line', speed: ZQ_SPEED, wave: true },
        desc: lv => `Thrust out his palm and loose a fast bolt of jagged lightning: ${L(lv, 230, 90)} (+65% Magic) magic damage to the first enemy it hits. If it passes one of his spires or rods it ricochets off it at the nearest enemy hero within ${ZQ_RIC_R}, flying on further and dealing ${Math.round((ZQ_RIC_K - 1) * 100)}% more.`,
        fn(h, lv, tx, ty, ang) { skfx(h, 'zarek0', h.x, h.y, { ang }); zBolt(h, lv, h.x, h.y, ang, ZQ_RANGE, false); } },
      { name: 'Voltage Tether', ic: 'voltether', c: '#ffc94a', max: 4, cd: [14, 11], cost: [65, 85], range: ZE_RANGE, cast: 'point',
        ind: { t: 'wall', w: ZE_W }, ai: { t: 'point', r: 90, delay: 0.1, keep: true },
        desc: lv => `Plant two brass grounding rods ${ZE_W} apart, across where he points (square to the way he faces), linked by three beams of lightning for ${ZE_T}s. Enemies who cross the beams, or stand on them as they go up, take ${L(lv, 210, 80)} (+60% Magic) magic damage, are rooted for ${ZE_ROOT}s and are charged. The rods are nodes for Arcing Discharge.`,
        fn(h, lv, tx, ty, ang) {
          const ux = -fsin(ang), uy = fcos(ang), x1 = tx - ux * ZE_W / 2, y1 = ty - uy * ZE_W / 2, x2 = tx + ux * ZE_W / 2, y2 = ty + uy * ZE_W / 2;
          const a = zone(h, tx, ty, { dur: ZE_T, r: ZE_W / 2 + 90, tick: 0, look: 'ztether', c: '#ffc94a', ci: 1, hit(e) { zTetherHit(h, lv, a, e); } });
          Object.assign(a, { x1, y1, x2, y2, ux, uy, ang, hitIds: {}, side: {} });
          for (const [x, y] of [[x1, y1], [x2, y2]]) zNode(h, x, y, a, 'rod');
          skfx(h, 'zarek1', tx, ty, { x1, y1, x2, y2, x0: h.x, y0: h.y });
        } },
      { name: 'Fulgurite Cataclysm', ic: 'cataclysm', c: '#ffe08a', max: 3, cd: [100, 70], cost: [100, 100], range: ZR_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: ZR_R }, ai: { t: 'point', r: ZR_R, delay: ZR_DELAY, ult: true },
        desc: lv => `Raise four energized grounding spires in a diamond round where he points, up to ${ZR_RANGE} away. After ${ZR_DELAY}s of lightning surging inward a colossal thunderbolt strikes the middle: ${L(lv, 480, 240)} (+85% Magic) magic damage to every enemy within ${ZR_R}, and the ground shatters into molten glass. Enemies already in his Ionic Circuit there are stunned for ${ZR_STUN}s and take ${Math.round((ZR_K - 1) * 100)}% more.`,
        fn(h, lv, tx, ty, ang) {
          for (let k = 0; k < 4; k++) { const q = ang + k * Math.PI / 2; zSpire(h, tx + fcos(q) * ZR_R, ty + fsin(q) * ZR_R, ZR_DELAY + 0.6, false); }
          skfx(h, 'zarek2c', tx, ty, { r: ZR_R, t: ZR_DELAY, ang, x0: h.x, y0: h.y });
          delayAoE(h, tx, ty, { delay: ZR_DELAY, r: ZR_R, c: '#ffe08a', ci: 2, n: 'zarek2x', look: 'zcata',
            hit(e) { const lk = e.kind !== 'turret' && zLinked(h, e); dmg(h, e, zrDmg(h, lv) * (lk ? ZR_K : 1), 'magic', { skill: true }); if (lk && !e.dead) { stun(e, ZR_STUN); if (e.stunT > 0) skfx(h, 'zarek2s', e.x, e.y, { tid: e.id, dur: e.stunT }); } } });
        } },
      { name: 'Grounding Spire', ic: 'gspire', c: '#6ff0e0', max: 4, cd: [12, 9], cost: [70, 70], range: ZW_RANGE, cast: 'point',
        ind: { t: 'circle', r: ZW_R }, ai: { t: 'point', r: ZW_R, delay: ZW_DELAY, wave: true },
        desc: lv => `Drive a spire of lightning-glass into the ground where he points: ${ZW_DELAY}s later it lands in a blast ${ZW_R} round, ${L(lv, 200, 85)} (+55% Magic) magic damage, and enemies are slowed ${Math.round(ZW_SLOW * 100)}% for ${ZW_SLOW_T}s. The spire stands ${ZW_T}s (${ZW_MAX} at most): his Ionic Circuit burns ${Math.round(ZW_AMP * 100)}% harder within ${ZW_AMP_R} of it, and Arcing Discharge ricochets off it.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'zarek3c', tx, ty, { r: ZW_R, t: ZW_DELAY, x0: h.x, y0: h.y });
          delayAoE(h, tx, ty, { delay: ZW_DELAY, r: ZW_R, c: '#6ff0e0', ci: 3, n: 'zarek3', look: 'zspireland',
            hit(e) { dmg(h, e, zwDmg(h, lv), 'magic', { skill: true }); if (!e.dead) slow(e, ZW_SLOW, ZW_SLOW_T); },
            done(a) { zSpire(h, a.x, a.y, ZW_T, true); } });
        } },
    ],
  },
  nerith: {
    /* the Tidebell (KIT_V 51): a pale, blue-skinned witch of the deep with a great glowing jellyfish bell for a hat, a frilled mantle,
       a string of pearls and, where legs would be, a skirt of ribbons and tendrils that trail under her as she drifts, a hand's breadth
       off the ground. A Support who can take the middle lane (NT_*, NQ_*, NB_*, NR_*). */
    name: 'Nerith', title: 'Tidebell', cls: 'Support', cls2: 'Mage', spell: 'flicker', melee: false, rate: [5, 5, 10, 6], comb: [1, 2, 0],
    roles: [{ cls: 'Support', pos: 'roam', does: 'Floats beside the carry: bubbles whoever comes for them and drags the runaways back.' }, { cls: 'Mage', pos: 'mid', does: 'Holds the middle lane with her wave, which strikes going out and coming home.' }],
    look: { body: '#3b2f78', trim: '#8ff0ff', skin: '#a9c6ea', hair: '#5a4fb0', hat: null, weapon: 'tendril', cape: null, glow: '#7fe9ff',
      bell: '#8f7cff', bell2: '#ff8fd8', rim: '#c9f4ff', frill: '#d9b8ff', ribbon: '#6f5fe0', tent: '#7fe9ff', pearl: '#fff4e2', eye: '#e2fdff', core: '#ffc2ee' },
    skills: [
      { name: 'Ebb and Flow', ic: 'ebbflow', c: '#5fe0ff', max: 6, cd: [9, 7], cost: [60, 85], range: NQ_RANGE, cast: 'dir',
        ind: { t: 'line', w: NQ_W }, ai: { t: 'line', speed: NQ_SPEED, wave: true },
        desc: lv => `Send out a wave ${NQ_RANGE} long, through everything in its way: ${L(lv, 150, 40)} (+50% Magic) magic damage and a 25% slow for 1s, and each allied hero it passes regains ${L(lv, 80, 22)} (+25% Magic) health. At its end it turns and flows back to wherever she is by then: enemies it meets take ${Math.round(NQ_K * 100)}% of that damage and are dragged up to ${NQ_DRAG} towards her.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'nerith0', h.x, h.y, { ang }); const fed = {};
          lineProj(h, ang, { speed: NQ_SPEED, range: NQ_RANGE, w: NQ_W, pierce: true, look: 'tide', c: '#5fe0ff', ci: 0,
            hit(e) { dmg(h, e, nqDmg(h, lv), 'magic', { skill: true }); if (!e.dead) slow(e, 0.25, 1); },
            step(p) { for (const a of G.heroes) if (a !== h && a.team === h.team && !a.dead && !fed[a.id] && hyp(a.x - p.x, a.y - p.y) <= p.w / 2 + a.r) { fed[a.id] = 1; heal(h, a, nqMend(h, lv)); skfx(h, 'nerith0a', a.x, a.y, { tid: a.id }); } },
            end(p) { nEbb(h, lv, p.x, p.y); } });
        } },
      { name: 'Drift Bubble', ic: 'driftbubble', c: '#b9a4ff', max: 6, cd: [14, 11], cost: [75, 100], range: NB_RANGE, cast: 'dir',
        ind: { t: 'line', w: NB_W }, ai: { t: 'line', speed: NB_SPEED, hero: true },
        desc: lv => `Blow a great bubble that drifts slowly ahead. Allied heroes it passes over are shielded for ${L(lv, 150, 42)} (+45% Magic) for ${NB_SH_T}s (she has half of that at once). It drifts over minions and monsters for half its damage, and the first enemy hero it reaches is caught inside: lifted off the ground, carried ${NB_CARRY} further along for ${NB_HOLD}s, and then it bursts for ${L(lv, 190, 48)} (+60% Magic) magic damage to everyone within ${NB_POP} and slows them 30% for 1s.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'nerith1', h.x, h.y, { ang }); shield(h, nbShield(h, lv) * 0.5, NB_SH_T); const got = {};
          lineProj(h, ang, { speed: NB_SPEED, range: NB_RANGE, w: NB_W, pierce: true, quiet: true, look: 'bubble', c: '#b9a4ff', ci: 1,
            hit(e, p) { if (p.got) return; if (e.kind !== 'hero') { dmg(h, e, nbDmg(h, lv) * 0.5, 'magic', { skill: true }); return; } p.got = 1; p.left = 0; p.end = null; nCatch(h, lv, e, ang); },
            step(p) { for (const a of G.heroes) if (a !== h && a.team === h.team && !a.dead && !got[a.id] && hyp(a.x - p.x, a.y - p.y) <= p.w / 2 + a.r) { got[a.id] = 1; shield(a, nbShield(h, lv), NB_SH_T); skfx(h, 'nerith1a', a.x, a.y, { tid: a.id, dur: NB_SH_T }); } },
            end(p) { skfx(h, 'nerith1x', p.x, p.y, { r: 90 }); } });
        } },
      { name: 'Drowned Hour', ic: 'drownedhour', c: '#ff8fd8', max: 3, cd: [80, 62], cost: [120, 160], range: NR_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: NR_R }, ai: { t: 'point', r: NR_R, delay: 0.25, ult: true },
        desc: lv => `Flood the ground where she points, up to ${NR_RANGE} away and ${NR_R} round, for ${NR_T}s. Every ${NR_TICK}s enemies in the water take ${L(lv, 42, 20)} (+10% Magic) magic damage and are slowed 30%, and allied heroes in it regain ${L(lv, 26, 12)} (+6% Magic) health and move ${Math.round((NR_MS - 1) * 100)}% faster. Then the tide goes out: every enemy still in the water takes ${L(lv, 200, 110)} (+50% Magic) magic damage, is pulled into the middle and is stunned for ${NR_STUN}s.`,
        fn(h, lv, tx, ty) {
          skfx(h, 'nerith2', tx, ty, { r: NR_R, dur: NR_T, x0: h.x, y0: h.y });
          zone(h, tx, ty, { dur: NR_T, r: NR_R, tick: NR_TICK, look: 'flood', c: '#ff8fd8', ci: 2,
            hit(e) { dmg(h, e, nrDmg(h, lv), 'magic', { skill: true }); if (!e.dead) slow(e, 0.3, NR_TICK + 0.2); },
            each(a) { for (const p of alliesIn(h.team, a.x, a.y, a.r)) { heal(h, p, nrMend(h, lv)); addBuff(p, { k: 'swim', t: NR_TICK + 0.2, msMul: NR_MS }); } } });
          delayAoE(h, tx, ty, { delay: NR_T, r: NR_R, c: '#ff8fd8', ci: 2, n: 'nerith2x', look: 'floodend',
            hit(e) { dmg(h, e, nrEnd(h, lv), 'magic', { skill: true }); if (e.dead) return; const d = hyp(e.x - tx, e.y - ty); if (!e.epic && d > 70) pullTo(e, tx + (e.x - tx) / d * 60, ty + (e.y - ty) / d * 60, 0.35); stun(e, NR_STUN); } });
        } },
    ],
  },
  sable: {
    /* the Clockwork Falconer (KIT_V 52): an aristocrat of the clockmakers' guild turned bounty hunter: a navy frock coat edged in gold, fringed
       epaulettes, a brocade waistcoat and a white cravat, her dark hair pinned up, a glass over her left eye; on her left arm the great
       brass gauntlet her hawks fly from, and in her right hand a rifle with an ivory stock. A marksman of four skills with a flock to place
       (HK_*, AL_*, RF_*, SKP_*, AW_*, SRK_*); in her list the fourth (skills[3]) is Skyward Patrol, on W. */
    name: 'Sable', title: 'Clockwork Falconer', cls: 'Marksman', spell: 'inspire', melee: false, rate: [3, 9, 6, 9], falcon: true, comb: [4, 0, 2, 1],
    base: Object.assign({}, CLASS_BASE.Marksman, { hp: 2300, hpG: 154, mp: 410, mpG: 34, ad: 117, adG: 10.4, armor: 16, armorG: 2.7, as: 0.95, asG: 3.0, range: 550, ms: 246 }),
    build: ['swift', 'quickblade', 'galebow', 'reaver', 'giantslayer', 'fang'],
    look: { body: '#24365f', trim: '#d9a94c', skin: '#edc6aa', hair: '#2c211e', hat: null, weapon: 'falcon', cape: null, glow: '#5fe2e8', vest: '#c2943a', brass: '#b98a3c', leather: '#6b4530', cravat: '#f3efe7', stock: '#ece4d4', lens: '#6fe6ec', metal: '#4a5160', pants: '#262a36', boot: '#5c3b29' },
    skills: [
      { name: 'Razor-Feather Volley', ic: 'razorvolley', c: '#ffcf5c', max: 4, cd: [8, 5], cost: [45, 65], range: RF_RANGE, cast: 'dir',
        ind: { t: 'line', w: RF_W }, ai: { t: 'line', speed: RF_SPEED, wave: true },
        desc: lv => `Fire a golden flare ${RF_RANGE} long through everything in its way: ${L(lv, 130, 80)} (+65% bonus Attack) damage, and it puts Aether Lock on whoever it strikes for ${RF_LOCK}s. As it reaches the first enemy hero (or, with none in its way, its end) every hawk of hers looses ${RF_N} razor-feathers there from wherever that hawk is: ${L(lv, 44, 24)} (+25% bonus Attack) damage for the first to hit an enemy, ${Math.round(RF_MORE * 100)}% of that for each one after it. A feather stops at the first thing it hits, so a hawk posted to one side shoots past whoever stands in front.`,
        fn(h, lv, tx, ty, ang) { razorVolley(h, lv, ang); } },
      { name: 'Aegis Wing', ic: 'aegiswing', c: '#ffcf5c', max: 4, cd: [16, 10], cost: [60, 60], range: 450, cast: 'dir',
        ind: { t: 'cone', a: AW_A }, ai: { t: 'near', r: 400, peel: (h, lv) => awDmg(h, lv), esc: true, back: true, hero: true },
        desc: lv => `Fire a blank ahead that throws her ${AW_HOP} back, while up to 2 hawks near her lock wings where she stood: a screen ${AW_HALF * 2} wide (half that with one hawk) for ${AW_T}s that stops the first shot of an enemy hero or monster. When it stops one, or an enemy hero walks into it, the wings snap open: ${L(lv, 140, 75)} (+50% bonus Attack) damage in a cone in front of it, and enemies there are knocked back ${AW_PUSH}. Hawks in the screen cannot dive until it is over. Turret shots go through it, and it swallows the shots of minions without being spent.`,
        fn(h, lv, tx, ty, ang) { aegisWing(h, lv, ang); } },
      { name: "Sovereign's Reckoning", ic: 'reckoning', c: '#ffd76a', max: 3, cd: [100, 70], cost: [100, 100], range: SRK_RANGE, cast: 'point', ult: true,
        ind: { t: 'circle', r: SRK_R }, ai: { t: 'quarry', ult: true },
        desc: lv => `Send a flare over the ground ${SRK_R} round where she points. It marks the enemy hero she points at, or else the one there with the least health, who is in plain sight for ${SRK_SEE}s, and ${HK_ROYAL} Royal Hawks join her flock. All six climb into a spiral over the marked hero for ${SRK_T}s: every ${SRK_TICK}s their feathers deal ${L(lv, 60, 30)} (+20% Attack) damage to enemies close round him and slow them ${Math.round(SRK_SLOW * 100)}%. Then (or when she casts again) all of them fall on him at once: ${L(lv, 340, 190)} (+95% bonus Attack) damage, up to ${Math.round(SRK_MORE * 100)}% more the less health he has (the most at ${Math.round(SRK_AT * 100)}%). If he dies before ${SRK_AFTER}s have passed since, the Royal Hawks stay ${SRK_BLOOD}s more and two hawks dive with each of her basic attacks.`,
        fn(h, lv, tx, ty) { return reckoning(h, lv, tx, ty); },
        two: { name: 'The Convergence', ic: 'convergence', cast: 'self', range: 0, ind: { t: 'self', r: 0 }, ai: { t: 'converge' },
          desc: lv => `All six hawks fold their wings and fall on the marked hero now: ${L(lv, 340, 190)} (+95% bonus Attack) damage, up to ${Math.round(SRK_MORE * 100)}% more the less health he has.`,
          fn(h) { srkDrop(h); } } },
      { name: 'Skyward Patrol', one: true, ic: 'skypatrol', c: '#5fe2e8', max: 4, cd: [12, 8], cost: [35, 35], range: SKP_RANGE, cast: 'point', charges: 2, chKit: 52, gap: SKP_GAP,
        ind: { t: 'circle', r: SKP_R }, ai: { t: 'point', r: 150, delay: 0.4, keep: true, ok: (h, t) => patrolOk(h, t) },
        desc: lv => `Send a hawk to circle over a place for ${SKP_T}s (2 kept ready). It sees everything within ${SKP_R} of it, into the grass and over walls, and enemies who come in are slowed ${Math.round(SKP_SLOW * 100)}% for 1s. It still dives for her at whatever she shoots within ${SKP_DIVE} of its post. Press twice, or once with no other patrol ready to send, and all of her hawks fly home at once: enemies in their way take ${L(lv, 95, 55)} (+35% bonus Attack) damage from each and are locked for ${SKP_LOCK}s.`,
        fn(h, lv, tx, ty) { return patrolSend(h, lv, tx, ty); },
        two: { name: 'Recall the Flock', ic: 'recallflock', cast: 'self', range: 0, ind: { t: 'self', r: 0 }, ai: { t: 'recall' },
          desc: lv => `Call every hawk on patrol back to her gauntlet. Each cuts through whoever is in its way for ${L(lv, 95, 55)} (+35% bonus Attack) damage and puts Aether Lock on them for ${SKP_LOCK}s.`,
          fn(h, lv) { return hawksHome(h, lv) > 0; } } },
    ],
  },
  ravel: {
    /* the Spellthief (KIT_V 53): nobody has seen his face. A tall, narrow conjurer in a long coat of bottle green over ivory, a high collar, a
       smooth porcelain mask with one seam of gold down it, white gloves, and a cane with an empty ring at its head, in which whatever he
       has stolen hangs as a light. From every finger a thread of light. A Mage who can go with the carry as a Support. Three skills, and the
       third is whatever his enemies did last (steal: h.st; MR_*, FB_*, ST_*, LT_*). */
    name: 'Ravel', title: 'Spellthief', cls: 'Mage', cls2: 'Support', spell: 'flicker', melee: false, rate: [3, 7, 9, 5], steal: true, comb: [2, 0, 1],
    roles: [{ cls: 'Mage', pos: 'mid', does: 'Holds the middle lane, hangs up whoever steps too far and answers them with their own skills.' }, { cls: 'Support', pos: 'roam', does: 'Stays by the carry: throws whoever comes for them back the way they came, and frays the strength of the rest.' }],
    base: Object.assign({}, CLASS_BASE.Mage, { hp: 2480, hpG: 160, armor: 17, armorG: 2.7, ms: 252, range: 540 }),
    look: { body: '#1c5a3e', trim: '#e6c063', skin: '#efe6d6', hair: '#1c1a22', hat: null, weapon: 'cane', cape: '#12382a', glow: '#7dffb0', shirt: '#f1ead8', mask: '#f6f1e6', seam: '#e0b04a', glove: '#f7f3ea', pants: '#2a2632', boot: '#1d1a20', cane: '#2b2028', ring: '#e6c063', thread: '#8dffb8' },
    skills: [
      { name: 'Marionette', ic: 'marionette', c: '#7dffb0', max: 6, cd: [13, 10], cost: [75, 100], range: MR_RANGE, cast: 'point', keep: true,
        ind: { t: 'circle', r: MR_PICK }, ai: { t: 'target', any: true, hero: true },
        needs(h, tx, ty) { return !!threadPick(h, tx, ty, MR_RANGE + 60, MR_PICK); }, needsHint: 'Nobody near enough to take hold of',
        desc: lv => `Hang up an enemy (the hero nearest where he aims, or nearest him) by threads of light: they are helpless in the air for ${MR_T}s. While they hang, press again to swing them up to ${MR_THROW} any way he likes. Where they come down, enemies within ${MR_R} take ${L(lv, 180, 44)} (+60% Magic) damage; everybody they come down on is stunned for ${MR_STUN}s, and they themselves are slowed ${Math.round(MR_SLOW * 100)}% for ${MR_SLOW_T}s.`,
        fn(h, lv, tx, ty) { return marionette(h, lv, tx, ty); },
        two: { name: 'Swing', ic: 'swing', cast: 'point', range: MR_RANGE + MR_THROW, ind: { t: 'circle', r: MR_R }, ai: { t: 'fling' }, needs: null,
          desc: lv => `Swing whoever hangs from his threads up to ${MR_THROW} towards where he points. They come down there: ${L(lv, 180, 44)} (+60% Magic) damage to enemies within ${MR_R}, and everybody they come down on is stunned for ${MR_STUN}s.`,
          fn(h, lv, tx, ty, ang, re) { return mrThrow(h, re, tx, ty); } } },
      { name: 'Fraying Bolt', ic: 'frayingbolt', c: '#b6ff8a', max: 6, cd: [9, 6.5], cost: [65, 90], range: FB_RANGE, cast: 'point', keep: true,
        ind: { t: 'circle', r: FB_PICK }, ai: { t: 'target', any: true, wave: true },
        needs(h, tx, ty) { return !!threadPick(h, tx, ty, FB_RANGE + 60, FB_PICK, true); }, needsHint: 'Nobody in reach',
        desc: lv => `Loose a bolt of raw thread at an enemy, which leaps on to up to ${FB_N} more, heroes first: ${L(lv, 190, 44)} (+60% Magic) damage, ${Math.round((1 - FB_K) * 100)}% less with every leap. Enemy heroes it strikes deal ${Math.round(fbLess(lv) * 100)}% less damage for ${FB_T}s, and for each of them the most hurt allied hero within ${FB_NEAR} of him (he counts too) is shielded for ${L(lv, 85, 22)} (+25% Magic) for ${FB_SH_T}s.`,
        fn(h, lv, tx, ty) { return frayBolt(h, lv, tx, ty); } },
      { name: 'Spell Theft', ic: 'spelltheft', c: '#ffe08a', max: 3, cd: [14, 8], cost: [40, 20], range: ST_RANGE, cast: 'point', ult: true, heroTarget: true, keep: true, cdNow: 0.4, theft: true,
        ind: { t: 'circle', r: 150 }, ai: { t: 'theft' },
        needs(h, tx, ty) { return !!theftPick(h, tx, ty, 60); }, needsHint: 'Nobody in reach has cast a skill yet',
        desc: lv => `Steal the last skill an enemy hero cast (its sign is over their head; an ultimate stays there for ${ST_KEEP}s, whatever they cast after it). It takes the place of this one: within ${ST_T}s, press again to cast it yourself, once, with any further press it has. Ultimates are stolen at level ${lv}, other skills at ${Math.round(ST_BASIC[lv - 1] * 100)}% of their levels. After it he waits as long as the skill's own cooldown, and at least ${ST_MIN[lv - 1]}s. Skills taken from tanks, fighters, assassins and marksmen deal ${+(ST_AMP * 1e4).toFixed(1)}% more damage for every 100 Magic he has. Changes of form, and Siege Barrage, cannot be stolen.`,
        fn(h, lv, tx, ty) { return spellTheft(h, lv, tx, ty); } },
    ],
  },
};
/* Heroes as they were before they were made over. A match of an older kit than `kit` is played by `def` (heroDef), with the passive
   and the sounds it had then: the old skills, the old numbers, and what the bots made of them. */
const HEROES_WAS = {
  halvar: { kit: 42, def: {
    /* a drover of the high passes with a storm-ram's spirit in the shard on his breastbone. As a man (0) he calls up echoes of
       himself, who fight beside him as units of their own (kind 'clone': echoSpawn, tickEcho), and drives a fist of thunder into
       whoever he reaches. As the Stormhorn (1) he is the ram itself for a while: bigger, harder to kill, with three skills of its
       own (alt) and blows that take in whoever else stands in front of him. Unlike Kiri's masks the second form is on a clock
       (forms.beast): beastOn and beastOff, not setForm. His own two skills go on cooling in the meantime, and the ultimate's
       cooldown only starts once he is a man again (cdNow: what a cast leaves on the button instead of the skill's cooldown). */
    name: 'Halvar', title: 'Stormhorn Drover', cls: 'Fighter', spell: 'sprint', melee: true, rate: [7, 7, 6, 6],
    forms: { names: ['Man', 'Stormhorn'], range: BEAST_RANGE, as: 0, tough: BEAST_TOUGH, beast: true, hp: h => beastHp(h.sk[2]) },
    base: Object.assign({}, CLASS_BASE.Fighter, { hp: 2600, ms: 262 }),
    look: { body: '#4a5a72', trim: '#c98a4a', skin: '#d9a47c', hair: '#6e2f22', hat: 'none', weapon: 'fists', cape: null, glow: '#b9a8ff', fur: '#e9e2d0', fleece: '#a9a4bc', horn: '#d8cfe8', hide: '#3a4256', pants: '#3b3440', boot: '#2a2228' },
    skills: [
      { name: 'Echoes', ic: 'echo', c: '#b9a8ff', max: 6, cd: [15, 12], cost: [60, 85], cast: 'self',
        ind: { t: 'self', r: 0 }, ai: { t: 'buff' },
        desc: lv => `Call up ${ECHO_N} echoes of yourself for ${ECHO_T}s. Each has ${Math.round(ECHO_HP * 100)}% of your health, is as hurt as you are, and strikes whatever you are fighting for ${Math.round(echoAd(lv) * 100)}% of your Attack. As they appear the three of you change places, so nobody can be sure which is you. They can be hit and killed, and they go when their time is up, when you fall or when you become the Stormhorn.`,
        fn(h, lv) {
          for (const u of echoesOf(h)) echoEnd(u);
          const a = h.face + Math.PI / 2, x0 = h.x, y0 = h.y, spots = [1, 0, -1].map(k => nearestWalkable(x0 + fcos(a) * ECHO_GAP * k, y0 + fsin(a) * ECHO_GAP * k));
          const me = (rnd() * 3) | 0; let n = 0;
          for (let i = 0; i < 3; i++) if (i !== me) echoSpawn(h, spots[i].x, spots[i].y, lv, n++);
          if (me !== 1) { h.x = spots[me].x; h.y = spots[me].y; if (h.ai) h.ai.path = null; }       // (he is one of the three, and which of them is drawn afresh every time)
          skfx(h, 'halvar0', x0, y0, { ang: h.face });
        },
        alt: { name: 'Headlong', ic: 'ramcharge', c: '#d8cfe8', cd: [6.5, 5], cost: [30, 40], cast: 'dir', range: CHARGE_D, noRoot: true,
          ind: { t: 'line', w: CHARGE_W + 10 }, ai: { t: 'line', speed: 1300, esc: true, wave: true },
          desc: lv => `Stormhorn: charge ${CHARGE_D} with your head down. Everyone in the way takes ${L(lv, 170, 38)} (+70% Attack) damage and is thrown into the air for ${CHARGE_UP}s.`,
          fn(h, lv, tx, ty, ang) {
            skfx(h, 'halvar0b', h.x, h.y, { ang });
            startDash(h, ang, CHARGE_D, 1300, { w: CHARGE_W, hit(e) { dmg(h, e, L(lv, 170, 38) + 0.7 * h.ad, 'phys', { skill: true }); if (!e.dead) knockUp(e, CHARGE_UP, 120); skfx(h, 'halvar0h', e.x, e.y, { ang }); } });
          } } },
      { name: 'Stormknuckle', ic: 'fist', c: '#e6dcff', max: 6, cd: [9, 6.5], cost: [50, 75], range: FIST_D, cast: 'dir', noRoot: true,
        ind: { t: 'line', w: FIST_W + 10 }, ai: { t: 'line', speed: 1500, r: FIST_D + 90 },
        desc: lv => `Lunge ${FIST_D} with a fist full of thunder. The first enemy you meet takes ${L(lv, 200, 46)} (+90% Attack) damage and is knocked back. Each of your echoes that is near enough follows with a blow of its own at the same enemy, for ${Math.round(FIST_ECHO * 100)}% of that.`,
        fn(h, lv, tx, ty, ang) {
          skfx(h, 'halvar1', h.x, h.y, { ang });
          startDash(h, ang, FIST_D, 1500, { w: FIST_W, stopOn: () => true, hit(e) {
            const a = L(lv, 200, 46) + 0.9 * h.ad; dmg(h, e, a, 'phys', { skill: true });
            if (!e.dead && !e.epic) pullTo(e, e.x + fcos(ang) * FIST_PUSH, e.y + fsin(ang) * FIST_PUSH, 0.22);
            skfx(h, 'halvar1h', e.x, e.y, { ang, tid: e.id });
            for (const u of echoesOf(h)) echoFist(u, e, a * FIST_ECHO);
          } });
        },
        alt: { name: 'Thunderbleat', ic: 'bellow', c: '#b9a8ff', cd: [7, 5.5], cost: [35, 45], cast: 'dir', range: BELLOW_R, noRoot: false,
          ind: { t: 'cone', a: BELLOW_A }, ai: { t: 'near', r: BELLOW_R - 110, wave: true },
          desc: lv => `Stormhorn: a bellow with the storm in it. Everyone in front of you takes ${L(lv, 190, 42)} (+60% Attack) damage and is slowed 45% for 2s.`,
          fn(h, lv, tx, ty, ang) {
            skfx(h, 'halvar1b', h.x, h.y, { ang, r: BELLOW_R, a: BELLOW_A });
            for (const e of enemiesInCone(h.team, h.x, h.y, BELLOW_R, ang, BELLOW_A)) { dmg(h, e, L(lv, 190, 42) + 0.6 * h.ad, 'phys', { skill: true }); slow(e, 0.45, 2); }
          } } },
      { name: 'Stormhorn', ic: 'ram', c: '#b9a8ff', max: 3, cd: [60, 48], cdNow: 0.6, cost: [100, 140], cast: 'self', ult: true,
        ind: { t: 'self', r: 0 }, ai: { t: 'beast', ult: true },
        desc: lv => `Let the ram out: for ${BEAST_T}s you are the Stormhorn. You gain ${beastHp(lv)} health, ${BEAST_TOUGH} Armor and Magic Resist and ${Math.round((BEAST_MS - 1) * 100)}% Move Speed, your blows reach further and strike everyone in front of you (the others for ${Math.round(BEAST_CLEAVE * 100)}%), and your three skills become the ram's own, ready at once. Your echoes go. The cooldown starts when you are a man again.`,
        fn(h, lv) { beastOn(h, lv); skfx(h, 'halvar2', h.x, h.y, { dur: BEAST_T }); },
        alt: { name: 'Skybreaker', ic: 'skyfall', c: '#e6dcff', cd: [30, 30], cdNow: null, cost: [0, 0], cast: 'point', range: SKY_R, noRoot: true,
          ind: { t: 'circle', r: SKY_AOE }, ai: { t: 'point', r: SKY_AOE, delay: 0.5, ult: true },
          desc: lv => `Stormhorn, once each time you take the form: leap up to ${SKY_R} away and come down horns first. Everyone within ${SKY_AOE} takes ${L(lv, 320, 130)} (+100% Attack) damage and is stunned for ${SKY_STUN}s.`,
          fn(h, lv, tx, ty) {
            if (h.pv.sky) return false; h.pv.sky = true; const x0 = h.x, y0 = h.y;
            leapTo(h, tx, ty, 0.55, () => { skfx(h, 'halvar2l', h.x, h.y, { r: SKY_AOE }); for (const e of enemiesIn(h.team, h.x, h.y, SKY_AOE)) { dmg(h, e, L(lv, 320, 130) + 1.0 * h.ad, 'phys', { skill: true }); stun(e, SKY_STUN); } });
            h.leap.h = 240; skfx(h, 'halvar2j', x0, y0, { x1: h.leap.x1, y1: h.leap.y1 });
          } } },
    ],
  }, snd: ['holy', 'slam', 'roar', 0, 0, 0, 'whoosh', 'roar', 'slam'],
    passive: { name: 'Ramsblood', ic: 'ram', c: '#b9a8ff',
    desc: `Every second he mends ${RAM_REGEN * 100}% of the health he is missing, twice that as the Stormhorn. As the Stormhorn his basic attacks also strike everyone else in front of him, for ${Math.round(BEAST_CLEAVE * 100)}% of the blow.`,
    tick(h, dt) { if (h.form && G.t >= h.pv.bt) beastOff(h); h.hp = Math.min(h.maxHp, h.hp + (h.maxHp - h.hp) * RAM_REGEN * (h.form ? 2 : 1) * dt * (hasBuff(h, 'wither') ? WITHER_K : 1)); },       // (withered: it mends him the less, as everything does)
    basic(h, t, ctx) { if (h.form) ctx.after = (tgt, amt) => { for (const e of enemiesInCone(h.team, h.x, h.y, h.range + 110, h.face, BEAST_ARC)) if (e !== tgt) dmg(h, e, amt * BEAST_CLEAVE, 'phys', { n: 'Stormhorn', ic: 'ram' }); fx('cleave', h.x, h.y, { id: h.id, ang: h.face }); }; } } },
};
/* passives: small hooks the sim calls (basic, cast, hit, hurt, dmgMul, takedown, healMul, healed; tick: every step he is alive) */
const PASSIVES = {
  bram: { name: 'Oathguard', ic: 'shield', c: '#e0b04a',
    desc: 'After casting a skill, his next basic attack within 5s deals bonus magic damage equal to 4% of his max HP and heals him for the same amount.',
    cast(h) { h.pv.charge = G.t + 5; },
    basic(h, t, ctx) { if (h.pv.charge > G.t) { h.pv.charge = 0; ctx.magic += 0.04 * h.maxHp; ctx.heal += 0.04 * h.maxHp; ctx.big = true; } } },
  thorn: { name: 'Ironhide', ic: 'armor', c: '#b9c2c8',
    desc: 'Each time an enemy hero damages him he gains 4 Armor and Magic Resist for 4s, stacking up to 6 times.',
    hurt(h) { if (G.t - (h.pv.t || -9) < 0.45) return; h.pv.t = G.t; const b = hasBuff(h, 'ironhide'), n = Math.min(6, (b ? b.n : 0) + 1); addBuff(h, { k: 'ironhide', t: 4, n, armor: 4 * n, mr: 4 * n }); } },
  kaela: { name: 'Blade Dance', ic: 'slash', c: '#ff6a1f',
    desc: 'Every third basic attack strikes for 60% more damage and heals her for 5% of her missing HP.',
    basic(h, t, ctx) { h.pv.n = (h.pv.n || 0) + 1; if (h.pv.n % 3 === 0) { ctx.amt *= 1.6; ctx.heal += 0.05 * (h.maxHp - h.hp); ctx.big = true; } const rg = G.kit >= 46 && hasBuff(h, 'rage'); if (rg) ctx.after = (tgt, amt) => rageCleaveHit(h, tgt, amt, rg.lv || 1); } },
  rook: { name: "Mountain's Weight", ic: 'quake', c: '#ffb35c',
    desc: 'His basic attacks deal bonus physical damage equal to 2.5% of his max HP.',
    basic(h, t, ctx) { ctx.amt += 0.025 * h.maxHp; } },
  vex: { name: 'Opportunist', ic: 'skull', c: '#b98cff',
    desc: 'Deals 15% more damage to enemies below 40% HP. A kill or assist refunds half of his skill cooldowns.',
    dmgMul(h, t) { return t.hp < t.maxHp * 0.4 ? 1.15 : 1; },
    takedown(h) { for (let i = 0; i < 3; i++) h.cds[i] *= 0.5; } },
  kiri: { name: 'Two Faces', ic: 'mask', c: '#b48cff',
    desc: 'She wears two masks. Heron skills leave a spirit mark on what they hit (two at most, 8s). In Tiger form her attacks and skills each spend one mark for bonus magic damage of 100 (+14 per level, +40% Magic).',
    basic(h, t, ctx) { if (h.form) { ctx.magic += L(h.sk[2], 22, 14) + 0.35 * h.ap; ctx.claw = true; if (markOf(t) > 0) ctx.mark = true; } } },
  tavi: { name: 'Tempo', ic: 'slash', c: '#ffd76a', stacks: 4,
    desc: 'Every skill he casts, second casts included, adds Tempo, up to 4. At 4 his next basic attack spends it: it deals bonus damage equal to 14% of the target\'s missing HP and heals him for 60% of that bonus.',
    cast(h) { h.pv.n = Math.min(4, (h.pv.n || 0) + 1); },
    basic(h, t, ctx) { if ((h.pv.n || 0) < 4) return; h.pv.n = 0; const b = Math.min(0.14 * (t.maxHp - t.hp), t.kind === 'hero' ? 1e9 : 450); ctx.amt += b; ctx.heal += b * 0.6; ctx.big = true; skfx(h, 'taviP', t.x, t.y, {}); } },
  lyra: { name: 'Overcharge', ic: 'star', c: '#9fe8ff',
    desc: 'Every third skill she casts is overcharged and deals 20% more damage.',
    cast(h) { h.pv.n = (h.pv.n || 0) + 1; if (h.pv.n % 3 === 0) addBuff(h, { k: 'overcharge', t: 3.4, aura: '#9fe8ff' }); },
    dmgMul(h, t, f) { return f.skill && hasBuff(h, 'overcharge') ? 1.2 : 1; } },
  zephyr: { name: 'Tailwind', ic: 'wind', c: '#8ff0e0',
    desc: 'Hitting an enemy hero with a skill grants him 25% Move Speed for 2s and restores 2% of his max mana.',
    hit(h, t) { if (t.kind === 'hero') { addBuff(h, { k: 'tailwind', t: 2, msMul: 1.25 }); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.02); } } },
  orin: { name: 'Leafskip', ic: 'ricochet', c: '#d08a3e',
    desc: "The iron leaves he throws skip. A basic attack or a skill that hits jumps on to up to 4 more enemies close by, one after another: the first skip deals 50% of an attack's damage (60% of a skill's) and each skip after it 20% less. Nothing skips off a turret.",
    basic(h, t, ctx) { ctx.after = (e, amt) => { const flat = orinMarked(h, e); if (flat) { e.om.until = 0; skfx(h, 'orin1x', e.x, e.y, {}); } ricochet(h, e, amt * 0.5, { n: 4, k: 0.8, r: 340, flat, f: { basic: true }, c: h.look.glow || h.look.trim }); }; },
    dealt(h, t, a) { const b = hasBuff(h, 'poise'); if (b && a > 0) b.sh.v = Math.min(h.maxHp * 0.5, b.sh.v + a * (t.kind === 'hero' ? 0.25 : 0.1)); } },
  mira: { name: 'Barbed Arrows', ic: 'arrow', c: '#8be0c0',
    desc: 'Her basic attacks slow by 15% for 1s and deal 20% more damage to slowed or rooted enemies.',
    basic(h, t, ctx) { if (t.rootT > 0 || t.buffs.some(b => b.msMul && b.msMul < 1)) ctx.amt *= 1.2; ctx.slow = [0.15, 1]; } },
  sera: { name: 'Grace', ic: 'heal', c: '#8ff0a8',
    desc: 'Her heals are 25% stronger on allies below 40% HP, and allies she heals gain 15% Move Speed for 2s.',
    healMul(h, t) { return t.hp < t.maxHp * 0.4 ? 1.25 : 1; },
    healed(h, t) { if (t !== h) addBuff(t, { k: 'grace', t: 2, msMul: 1.15 }); } },
  miel: { name: 'Tend and Sting', ic: 'bee', c: '#ffc94a', toggle: true,       // (toggle: the temper is changed by a press of its own, see toggleMood)
    desc: 'The hive has two tempers, and which it is in is yours to choose. Tending: her heals and shields are 20% stronger. Stinging: her skills deal 20% more damage. Change it with the temper button at any time; it then keeps for a second before it can change again.',
    moods: [{ name: 'Tending', ic: 'heart', look: 'tend' }, { name: 'Stinging', ic: 'sting', look: 'sting' }], mood(h) { return tending(h) ? 0 : 1; },       // (which of the two she is in: for the view to show)
    healMul(h) { return tending(h) ? TEND_K : 1; },
    dmgMul(h, t, f) { return f.skill && !tending(h) ? STING_K : 1; } },
  hesta: { name: 'Resound', ic: 'gong', c: '#ffcf7a', stacks: RING_MAX,
    anyHurt: 41,
    desc: `Blows ring in her gong. Each time an enemy damages her (a hero, a minion, a creep or a turret; once every half second at most), and each enemy hero she taunts, adds a Ring, up to ${RING_MAX}. At ${RING_MAX} her next basic attack strikes the gong and spends them: enemies within reach of her take 40 (+5% of her max HP) magic damage and are slowed 30% for 1s, and she is shielded for the same amount for 3s.`,
    hurt(h, src, a, f) { if ((f && f.dot) || G.t - (h.pv.t || -9) < 0.5) return; h.pv.t = G.t; ringAdd(h); },
    basic(h, t, ctx) { if ((h.pv.n || 0) < RING_MAX) return; h.pv.n = 0; ctx.big = true; peal(h); } },
  sorrel: { name: 'Still Hand', ic: 'scope', c: '#7fd8ff', stacks: 1, quiet: true,       // (quiet: full, it shows on her gun and her attack button, not as a ring on the ground under her)
    desc: `She has Focus where others have mana: ${ENERGY_MAX} at most, quick to come back, and a basic attack that hits returns ${ENERGY_HIT}. When she has gone ${LETHAL_T}s without being hurt, her next basic attack is a Long Shot: it reaches ${LETHAL_RANGE} further, is ${Math.round(LETHAL_CRIT * 100)}% likelier to strike critically, deals ${Math.round(LETHAL_K * 100)}% of an attack's damage as true damage (${Math.round((LETHAL_PVE - 1) * 100)}% more again to minions and creeps) and returns twice the Focus. Casting any skill readies a Long Shot at once.`,
    cast(h) { h.pv.arm = true; },
    basic(h, t, ctx) { if (h.camo) camoOff(h); if (ctx.ls) { h.pv.arm = false; h.pv.shot = G.t; ctx.type = 'true'; ctx.amt *= LETHAL_K; if (t.kind !== 'hero') ctx.amt *= LETHAL_PVE; ctx.big = true; ctx.focus = ENERGY_HIT * 2; } else ctx.focus = ENERGY_HIT; } },
  halvar: { name: 'Undying Wick', ic: 'wick', c: '#ffb84a',
    desc: `Stoked Flame: he mends ${WICK_LO * 100}% of his max health and of his mana every second, and more the worse he is hurt: ${WICK_HI * 100}% a second at ${WICK_AT * 100}% health or less. Returning Sparks: every time one of his Lantern Echoes goes out (its time is up, it is broken, or he spends it on a Twin Gyre or a Spark Vault), Solar Gyre and Incense Echoes are ready ${SPARK_CD}s sooner and he gains Kindled Momentum for ${KIN_T}s: ${KIN_AS}% Attack Speed and ${KIN_MS * 100}% Move Speed, up to ${KIN_MAX} times over.`,
    tick(h, dt) { wickTick(h, dt); },
    basic(h, t, ctx) { wickBasic(h, t, ctx); } },
  odile: { name: 'Second Image', ic: 'twin', c: '#ff8fc0', stacks: 3,
    desc: `Every fourth basic attack her reflection strikes with her: a second blow a moment later for ${Math.round(TWIN_K * 100)}% of the damage, with whatever rides on her blows. The count is lost ${TWIN_HOLD}s after her last attack. Each basic attack also takes 1s off Glasswalk's cooldown.`,
    basic(h, t, ctx) {
      if (h.cds[0] > 0) h.cds[0] = Math.max(0, h.cds[0] - 1);
      const n = G.t > (h.pv.tu || 0) ? 0 : (h.pv.n || 0); h.pv.tu = G.t + TWIN_HOLD;
      const kb = hasBuff(h, 'keen'); if (kb) ctx.tru = keenDmg(h, kb.lv);
      if (n >= TWIN_N - 1) { h.pv.n = 0; ctx.twin = true; } else h.pv.n = n + 1;
    },
    tick(h, dt) { if (h.pv.n && G.t > h.pv.tu) h.pv.n = 0; if (h.twin && G.t >= h.twin.at) twinStrike(h); },
    takedown(h) {
      if (h.sk[2] < 1) return;
      for (let i = 0; i < 2; i++) h.cds[i] *= 1 - QS_CUT;
      const b = hasBuff(h, 'quick'); if (b) { b.t += QS_MORE; fx('quickMore', h.x, h.y, { id: h.id, v: QS_MORE }); }
    } },
  senka: { name: 'Dusk Thief', ic: 'moth', c: '#c9b6ff', dusk: true,       // (dusk: h.pv.dusk is shown, as a badge on his portrait)
    desc: `Unseen: while no enemy sees him and nothing has hurt him for ${DUSK_AFTER}s, he mends ${DUSK_REGEN * 100}% of his max health a second and moves ${Math.round((DUSK_MS - 1) * 100)}% faster. Thief: each of his basic attacks on an enemy hero takes ${SAP_AS}% attack speed from that hero for ${SAP_T}s and gives it to him, up to ${SAP_AS * SAP_MAX}%. A kill or an assist while he holds any: ${SAP_KEEP}% is his for the rest of the match, up to ${SAP_KEEP * SAP_KEEP_MAX}%.`,
    basic(h, t, ctx) { if (h.sk[0] > 0 && (h.pv.nd | 0) < NEEDLE_MAX) h.pv.nd = (h.pv.nd | 0) + 1; if (t.kind === 'hero') ctx.after = tgt => sapHit(h, tgt); },
    tick(h, dt) { senkaTick(h, dt); },
    takedown(h) { if (hasBuff(h, 'sap') && (h.pv.kept | 0) < SAP_KEEP_MAX) { h.pv.kept = (h.pv.kept | 0) + 1; fx('sapKeep', h.x, h.y, { id: h.id, n: h.pv.kept }); } } },
  zephyrus: { name: 'Aero-Charge', ic: 'aero', c: '#9ff3e6', stacks: AERO_MAX,
    desc: `Each of his basic attacks that lands on an enemy, and each cast of a skill of his that hurts one, adds an Aero-Charge, up to ${AERO_MAX}. At ${AERO_MAX} his next basic attack spends them on a gale: every enemy in front of him takes 40 (+10 per level, +40% Attack) damage and is pushed back a little.`,
    basic(h, t, ctx) { const full = (h.pv.n | 0) >= AERO_MAX; if (full) ctx.big = true; ctx.after = tgt => { if (full) { h.pv.n = 0; aeroGale(h, tgt); } else aeroAdd(h); }; },
    hit(h) { aeroHit(h); },
    tick(h) { skyTick(h); } },
  caelen: { name: 'Mirror Mark', ic: 'mirrormark', c: '#ffd9f4',
    desc: `His basic attacks, Prism Spike and Crystal Storm leave a Mirror Mark on what they strike for ${MARK_T}s, and each basic attack drops a shard of glass by its target: he keeps up to ${GLASS_MAX} shards on the ground, ${GLASS_T}s each. When one of his skills strikes a marked enemy the mark is spent: 40 (+10 per level, +25% Magic) bonus magic damage, and he is shielded for 80 (+16 per level, +30% Magic) for ${MARK_SH_T}s (one shield a cast).`,
    basic(h, t, ctx) { ctx.after = tgt => { mmSet(h, tgt); glassDrop(h, tgt); }; } },
  sari: { name: 'Time Anchor', ic: 'timeanchor', c: '#ffd76a',
    desc: `Once every ${TA_CD}s, a skill she casts leaves a sand remnant on the ground a few steps in front of her (up to ${TA_MAX}, ${TA_T}s each). Walking through one gives her ${TA_MP0} (+${Math.round(TA_MP * 100)}% of her mana) back and ${Math.round(TA_HASTE * 100)}% more move speed for ${TA_HASTE_T}s.`,
    cast(h) { if (G.kit >= 33) sandDrop(h); },
    tick(h) { sandTick(h); } },
  hana: { name: 'Paper Mark', ic: 'papermark', c: '#ff5a4a',
    desc: `Her basic attacks, and each of her skills once for every enemy it strikes, lay a Paper Mark (${PMK_T}s). The third mark sets them alight: the paper bleeds him for 58 (+15 a level, +50% Attack) damage over ${PMK_TICKS * PMK_GAP}s (${Math.round(PMK_PVE * 100)}% to minions and monsters), and the count starts over. Thousand Fold can only be cast at somebody marked.`,
    basic(h, t, ctx) { ctx.after = tgt => { paperMark(h, tgt); }; } },
  vance: { name: 'Overpressure Rounds', ic: 'pressure', c: '#ff8a2a', gauge: PR_MAX,       // (gauge: it shows as a bar of its own under his mana, and on his boiler)
    desc: `His boiler holds Pressure, up to ${PR_MAX}: a basic attack adds ${PR_HIT} (${PR_CRIT} if it strikes critically), a skill ${PR_CAST}, a shell of his barrage ${PR_SHELL}. On a full gauge his next basic attack spends it all on an Overpressure Round, a blast ${OVP_LEN} long through everything in its way: each enemy takes the attack and 62 (+12 a level, +25% Attack) more, and burns for ${OVP_BURN * 100}% of its max health over ${OVP_BURN_T}s. After ${PR_IDLE}s without a shot or a cast the boiler vents: Pressure falls by ${PR_DECAY} a second, and he is ${Math.round(PR_MS * 100)}% quicker while it does.`,
    cast(h) { prAdd(h, PR_CAST); },
    basic(h, t, ctx) {
      if (h.camo) camoOff(h); h.pv.act = G.t;
      if (prFull(h)) { h.pv.pr = 0; ctx.shot = apply => overRound(h, t, apply); } else prAdd(h, ctx.crit ? PR_CRIT : PR_HIT);       // (shot: the round is his own to fire, in place of the attack's shot: fireBasic)
    },
    tick(h, dt) {
      if (h.camo && !hasBuff(h, 'camo')) camoOff(h);       // the smoke of a Recoil Vent has thinned
      const S = h.siege; if (S && (G.t >= S.until || hyp(h.x - S.x, h.y - S.y) > SG_SLIP || (G.kit >= 44 && (h.stunT > 0 || h.tauntT > 0 || h.disp || h.air)))) siegeEnd(h);       // (KIT_V 44: held by an enemy, the braces give)
      const p = h.pv.pr || 0; if (p > 0 && G.t - (h.pv.act || 0) >= PR_IDLE) { h.pv.pr = Math.max(0, p - PR_DECAY * dt); addBuff(h, { k: 'vent', t: 0.25, msMul: 1 + PR_MS }); }
    } },
  golgoth: { name: 'Decomposition', ic: 'decomposition', c: '#8dff8a',
    desc: `Every ${DC_CD}s a spore pod sprouts beside him (up to ${DC_MAX} at once, ${DC_T}s each). While he stands within ${DC_R} of one of his pods he restores ${+(DC_HEAL[0] * 100).toFixed(1)}% of his max health a second and has ${DC_DEF[0]} more armor and magic resist; from level ${DC_LV[1]} ${+(DC_HEAL[1] * 100).toFixed(1)}% and ${DC_DEF[1]}, from level ${DC_LV[2]} ${+(DC_HEAL[2] * 100).toFixed(1)}% and ${DC_DEF[2]}.`,
    tick(h, dt) { decompTick(h, dt); } },  zarek: { name: 'Ionic Circuit', ic: 'ioniccircuit', c: '#9ff4ff',
    desc: `What his skills hit is charged for ${IC_T}s. Every ${IC_GAP}s each charged enemy within ${IC_R} of him, or of another charged enemy, is linked into his circuit and golden-cyan current arcs to it: 30 (+8 a level, +20% Magic) magic damage a second, ${Math.round(ZW_AMP * 100)}% more near one of his spires. Whenever a link closes he restores ${Math.round(IC_MP * 100)}% of his missing mana (once a second at most).`,
    hit(h, t) { ionOn(h, t); },
    tick(h) { circuitTick(h); } },
  nerith: { name: 'Nettle', ic: 'nettle', c: '#7fe9ff',
    desc: `Her basic attacks, and every strike of her skills, leave a nettle on heroes and monsters (${NT_T}s). The ${NT_MAX}th numbs them for ${NUMB_T}s: 45 (+10 per level, +25% Magic) magic damage, slowed ${Math.round(NUMB_SLOW * 100)}%, and they deal ${Math.round(NUMB_K * 100)}% less damage. Each time she numbs somebody, the worst hurt allied hero within ${NT_MEND_R} of her (she counts too) regains 50 (+9 per level, +25% Magic) health.`,
    basic(h, t, ctx) { ctx.after = tgt => { nettle(h, tgt); }; },
    hit(h, t) { nettle(h, t); } },
  sable: { name: 'Aether Lock & Gilded Flock', ic: 'aetherlock', c: '#5fe2e8',
    desc: `She commands ${HK_N} Clockwork Hawks. Her basic attacks deal ${Math.round(HK_SHOT * 100)}% of her Attack and put Aether Lock on their target for ${AL_T}s (one target at a time), and with each a hawk that is ready dives at it: ${Math.round(HK_K * 100)}% of her Attack + 25 (+6 per level) damage. If what she shoots is no hero, the hawk goes for an enemy hero who is locked and within ${HK_CMD} of her instead. A hawk needs ${HK_REST}s after a dive, less with more attack speed. A dive strikes critically when the shot it went with does, and always on enemies under ${Math.round(HK_LOW * 100)}% health: for ${Math.round(HK_CRIT * 100)}%, and more with items that add to critical damage. Turrets take the whole of her Attack from her shots, and no dives.`,
    basic(h, t, ctx) { ctx.amt *= HK_SHOT; ctx.after = tgt => { alSet(h, tgt, AL_T, true); }; hawkDive(h, t, ctx.crit); },
    tick(h) { sableTick(h); } },
  ravel: { name: 'Loose Threads', ic: 'loosethreads', c: '#7dffb0',
    desc: `He learns from whatever is done in front of him. When an enemy hero casts a skill within ${LT_R} of him, Marionette and Fraying Bolt are ready ${LT_CUT}s sooner and he regains ${Math.round(LT_MP * 100)}% of his mana. And he keeps notes: each different skill he steals and casts gives him ${LT_PAGE} Magic for the rest of the match, up to ${LT_PAGE * LT_MAX}.`,
    basic(h) { if (h.camo) camoOff(h); },
    tick(h, dt) { ravelTick(h, dt); } },
};
/* a sprung ward (or an arrow that carried one): it clings to its catch for a second, then bursts around them */
function wardBurst(h, lv, e) {
  slow(e, 0.7, 1); skfx(h, 'kiri0l', e.x, e.y, { tid: e.id, dur: 1 });
  delayAoE(h, e.x, e.y, { r: 210, delay: 1, follow: e, look: 'ward', ci: 0, n: 'kiri0x', hit(u) { dmg(h, u, L(lv, 250, 58) + 0.8 * h.ap, 'magic', { skill: true }); mark(h, u); } });
}
/* Orin's mark, left by Crippling Shot for 4s: his next basic attack on a marked enemy spends it and its skips keep their full strength */
function orinMark(h, e) {
  if (e.dead || e.kind === 'turret' || e.kind === 'crystal') return;
  const im = immuneOf(e); if (im) { blocked(e, im); return; }
  e.om = { until: G.t + 4, by: h.id }; skfx(h, 'orin1m', e.x, e.y, { tid: e.id, dur: 4, until: e.om.until });
}
function orinMarked(h, e) { return !!(e.om && e.om.until > G.t && e.om.by === h.id); }
/* Bramble Snare on a hero: the pod clings and roots; 0.9s later it bursts around them and throws a seed at every other enemy hero
   within reach, which does the same there. S belongs to the whole cast: who has been caught, who has been hurt, how many bursts. */
function orinSnare(h, lv, e, S) {
  if (e.dead) return;
  root(e, 1.4); skfx(h, 'orin2h', e.x, e.y, { tid: e.id, dur: 0.9, held: e.rootT > 0 }); sfx('chain', e.x, e.y);
  const base = () => L(lv, 300, 150) + 0.9 * h.ad;
  delayAoE(h, e.x, e.y, { r: 250, delay: 0.9, follow: e, look: 'bramble', c: '#ffcf5c', ci: 2, n: 'orin2x',
    hit(u) { const m = S.hm[u.id] ? 0.4 : 1; S.hm[u.id] = 1; dmg(h, u, base() * m, 'phys', { skill: true }); },
    done(a) {
      if (!S.n++) ricochet(h, e, base() * 0.6, { n: 4, k: 0.8, r: 340, f: { skill: true }, c: '#ffcf5c', ci: 2 });
      for (const u of G.heroes) {
        if (u.team === h.team || u.dead || u.locked || S.got[u.id] || hyp(u.x - a.x, u.y - a.y) > 430) continue;
        S.got[u.id] = 1;
        G.projs.push({ homing: true, x: a.x, y: a.y, tgt: u, speed: 1150, team: h.team, src: h, look: 'seed', c: '#ffcf5c', ci: 2, cx: G.cx, ang: fatan2(u.y - a.y, u.x - a.x), quiet: true, onHit(t) { orinSnare(h, lv, t, S); } });
      }
    } });
}
const HERO_KEYS = Object.keys(HEROES);
/* ---------------- skins ----------------
   Index 0 is the hero's own look. A skin overrides parts of the palette (look), recolours the three skills (sk),
   bolts extra pieces onto the model (parts) and may leave a faint trail of motes (aura). Purely cosmetic. */
const SKINS = {
  bram: [
    { name: 'Oathbound' },
    { name: 'Emberforged', look: { body: '#4f3d3a', trim: '#ff9a3c', cape: '#8a2414', acc: '#ffb35c', metal: '#4a4040', pants: '#2e2422', boot: '#3a2c28', wglow: '#ff8a2e', glow: '#ffb35c' },
      sk: ['#ff9a3c', '#ffc46a', '#ff5a2e'], parts: ['pauldrons', 'plume'], aura: '#ff7a2e' },
    { name: 'Glacier Sentinel', look: { body: '#c4dcec', trim: '#4fc3f7', cape: '#2a6f9a', acc: '#bff0ff', metal: '#e8f4fb', pants: '#587890', boot: '#7fa2ba', wglow: '#8fe6ff', glow: '#bff0ff' },
      sk: ['#8fe6ff', '#bff0ff', '#4fb8ff'], parts: ['shards', 'spines'], aura: '#bff0ff' },
  ],
  thorn: [
    { name: 'Chainbreaker' },
    { name: 'Abyssal Reaver', look: { body: '#1f4a5c', trim: '#6fe6d6', cape: '#12303c', metal: '#2f6074', beard: '#12303c', pants: '#16323c', boot: '#1c3a44', wglow: '#6fe6d6', glow: '#6fe6d6' },
      sk: ['#6fe6d6', '#4fc3f7', '#3f8fff'], parts: ['visor', 'spines'], aura: '#6fe6d6' },
    { name: 'Sunforged', look: { body: '#b8862e', trim: '#fff1b8', cape: '#8a2a1c', metal: '#e8c868', beard: '#f4ead2', pants: '#6a4a1c', boot: '#8a6424', wglow: '#ffd76a', glow: '#ffe08a' },
      sk: ['#ffd76a', '#ffb35c', '#fff1b8'], parts: ['banner', 'gem'], aura: '#ffd76a' },
  ],
  kaela: [
    { name: 'Crimson Duelist' },
    { name: 'Moonblade', look: { body: '#2b3a6b', trim: '#cfe0ff', hair: '#dfe9ff', cape: '#18203f', blade: '#bfe0ff', acc: '#7ab8ff', wglow: '#7ab8ff', glow: '#9fc8ff', pants: '#1c2238', boot: '#232a45', eye: '#4f9dff' },
      sk: ['#7ab8ff', '#cfe0ff', '#5f8fff'], parts: ['scarf', 'gem'], aura: '#9fc8ff', wing: 'mote' },
    { name: 'Blossom Ronin', look: { body: '#f4eee8', trim: '#ff8fb0', hair: '#3a2a3a', cape: '#d9567f', blade: '#ffe9f1', acc: '#ff8fb0', wglow: '#ff9ac0', glow: '#ffb3cc', pants: '#5a3a4a', boot: '#3a2a32', eye: '#d9567f' },
      sk: ['#ff9ac0', '#ffc8dc', '#ff5d8f'], parts: ['banner', 'scarf'], aura: '#ffb3cc', wing: 'petal' },
  ],
  rook: [
    { name: 'Mountain Breaker' },
    { name: 'Magma Breaker', look: { body: '#3a2a26', trim: '#ff7a2e', hair: '#ff9a3c', skin: '#8f6e5c', metal: '#3a302c', wglow: '#ff5a1e', glow: '#ff9a3c', pants: '#2a2020', boot: '#1f1818' },
      sk: ['#ff7a2e', '#ffb35c', '#ff4a1e'], parts: ['pauldrons', 'gem'], aura: '#ff7a2e' },
    { name: 'Stormforged', look: { body: '#3f5f8a', trim: '#ffe36a', hair: '#e8f0ff', metal: '#9fb4d0', wglow: '#8fd0ff', glow: '#bfe4ff', pants: '#2c4263', boot: '#22324c' },
      sk: ['#8fd0ff', '#ffe36a', '#5fb0ff'], parts: ['pauldrons', 'shards'], aura: '#bfe4ff' },
  ],
  vex: [
    { name: 'Dusk Stalker' },
    { name: 'Crimson Phantom', look: { body: '#2a1418', trim: '#ff4a5a', cape: '#1a0c10', blade: '#ffd0d4', wglow: '#ff3a4a', glow: '#ff6a78' },
      sk: ['#ff4a5a', '#ff8a94', '#ff2a3a'], parts: ['scarf'], aura: '#ff4a5a' },
    { name: 'Neon Circuit', look: { body: '#10262b', trim: '#3dffd0', cape: '#0b1a1e', blade: '#d8fff6', wglow: '#3dffd0', glow: '#7dffe0' },
      sk: ['#3dffd0', '#7df9ff', '#b6ff5c'], parts: ['visor', 'spines'], aura: '#3dffd0' },
    /* Epic: nothing here is a recolour. fx: its own effect for every skill, hit, death and recall; clips and style: its own moves;
       proj: its own missile; hover: it never touches the ground. */
    { name: 'Eclipse Herald', epic: true, look: { body: '#15101f', trim: '#ffc45a', cape: '#0a0712', blade: '#fff3d0', wglow: '#ffb238', glow: '#ffd98a', pants: '#0f0b18', boot: '#1a1326', acc: '#ff7a2e', belt: '#8a5a1e', fore: '#231a33', crescent: 1 },
      sk: ['#ffc45a', '#ff8a3c', '#fff1c4'], parts: ['corona', 'wingblades', 'eclipsed'], aura: '#ffc45a',
      fx: 'E', clips: ['hurlE', 'riftE', 'eclipseE'], style: 'reap', hover: 0.2, stride: 0.2, proj: { dart: 'eclipse' } },
  ],
  kiri: [
    { name: 'Eclipse Weaver' },
    { name: 'Midnight Festival', look: { body: '#232a52', trim: '#ffd27a', hair: '#f6eeff', boot: '#141832', glow: '#ff9ad2', heron: '#ff9ad2', tiger: '#b48cff', shawl: '#ffc4e6', crystal: '#ffc4e6', bfly: '#ffc4e6', bfly2: '#ffd27a',
      plate: '#1a1d38', under1: '#3a2466', skin1: '#7a6c9c', hair1: '#f1e9ff', hair1b: '#c9b8ff', horn: '#e8d9ff', blade: '#b48cff' },
      sk: ['#ff9ad2', '#ffc4e6', '#b48cff'], aura: '#ff9ad2' },
    { name: 'Winter Eclipse', look: { body: '#e9eef6', trim: '#9fc4e8', skin: '#f6e6de', hair: '#ffffff', boot: '#3a4a66', glow: '#9fe0ff', heron: '#9fe0ff', tiger: '#58b8ff', shawl: '#d6efff', crystal: '#d6f4ff', bfly: '#d6f4ff', bfly2: '#ffffff',
      plate: '#243048', under1: '#1d3a5c', skin1: '#8a9cb8', hair1: '#e9f4ff', hair1b: '#9fc4e8', horn: '#c8d8ea', blade: '#7fd0ff' },
      sk: ['#9fe0ff', '#e6f7ff', '#58b8ff'], aura: '#9fe0ff' },
  ],
  tavi: [
    { name: 'Dune Strider' },
    { name: 'Night Caravan', look: { body: '#1b1f3d', trim: '#c9d2ff', cape: '#12152b', wrap: '#2c3166', sash: '#6b4fd6', blade: '#dfe4ff', glow: '#a99bff', wglow: '#a99bff', pants: '#141832', boot: '#0f1226' },
      sk: ['#c9d2ff', '#9a8cff', '#ff9ae0'], parts: ['gem', 'scarf'], aura: '#a99bff' },
    { name: 'Oasis Sentinel', look: { body: '#f1ece0', trim: '#ffd23c', cape: '#157a5e', wrap: '#1f8a6b', sash: '#0f5f4a', blade: '#f4fff6', glow: '#6dffc0', wglow: '#6dffc0', pants: '#cfc6ae', boot: '#6a5a3a' },
      sk: ['#ffd23c', '#6dffc0', '#ffe9a0'], parts: ['pauldrons', 'gem'], aura: '#6dffc0' },
    /* epic: a runner between the stars. Its own head and blades (look.comet), a halo and streamers, and its own effects for every
       skill, attack, cast, recall and death (fx 'C'); what he throws flies as comets and hangs as stars joined in a constellation. */
    { name: 'Starfall Courier', epic: true, look: { body: '#141a3c', trim: '#6fe9ff', cape: '#3b2f8f', wrap: '#1c2350', sash: '#6a4fd6', blade: '#f4fbff', glow: '#6fe9ff', wglow: '#8ff0ff', pants: '#0e1230', boot: '#0a0d24', acc: '#ff7ad9', hair: '#0b0e22', comet: 1 },
      sk: ['#6fe9ff', '#b9a8ff', '#ff9ae6'], parts: ['starhalo', 'cometcape', 'constellation'], aura: '#6fe9ff', fx: 'C', hover: 0.12, stride: 0.55, proj: { ring: 'comet' } },
  ],
  lyra: [
    { name: 'Frostborn Sovereign' },
    { name: 'Solstice Oracle', look: { body: '#f2ead8', trim: '#ffb347', hair: '#7a3f1e', cape: '#c9642a', glow: '#ffd76a', pants: '#c9b890', boot: '#ffe0a8', crys: '#ffe6b0', crys2: '#e0a050', fur: '#fff3e0', eye: '#ffcf6a', mantle: '#fff0c8', mantle2: '#ff9a5a', mantle3: '#ffd76a', pup: '#d08f55', shaft: '#5a3a22' },
      sk: ['#ffb347', '#ffe08a', '#ff8a3c'], parts: ['halo'], aura: '#ffd76a' },
    { name: 'Void Scholar', look: { body: '#2a1f45', trim: '#d07aff', hair: '#e8e0ff', cape: '#150f26', glow: '#ff6ad5', pants: '#1c1530', boot: '#e0c8ff', crys: '#e6d2ff', crys2: '#9a5cff', fur: '#3a2d5a', eye: '#ff8ae0', mantle: '#f0d8ff', mantle2: '#ff6ad5', mantle3: '#7a5cff', pup: '#4a3d6e', shaft: '#150f26' },
      sk: ['#d07aff', '#ff6ad5', '#9a5cff'], parts: ['shards'], aura: '#d07aff' },
  ],
  zephyr: [
    { name: 'Stormcaller' },
    { name: 'Thunder Sovereign', look: { body: '#2c2f6b', trim: '#ffd76a', hair: '#fff3c0', cape: '#191b45', glow: '#ffe36a', pants: '#1c1e4a', boot: '#ffe9a0' },
      sk: ['#ffe36a', '#fff3c0', '#ffc23c'], parts: ['pauldrons', 'halo'], aura: '#ffe36a' },
    { name: 'Aurora Drifter', look: { body: '#12324a', trim: '#7dffb5', hair: '#c9ffe4', cape: '#3a1f5c', glow: '#7dffb5', pants: '#0e2638', boot: '#c9ffe4' },
      sk: ['#7dffb5', '#c58aff', '#5ce0ff'], parts: ['scarf', 'shards'], aura: '#7dffb5' },
  ],
  orin: [
    { name: 'Ironleaf Warden' },
    { name: 'Petalfall', look: { body: '#efe2e7', trim: '#e3b057', hair: '#f6eef0', cape: '#a13d62', blade: '#fff3f8', wglow: '#ff8fc4', glow: '#ffb3d6', pants: '#5a3848', boot: '#3d2632' },
      sk: ['#ff9ac8', '#ffd0e6', '#ffe08a'], parts: ['scarf', 'gem'], aura: '#ffc2dd' },
    { name: 'Cinderleaf', look: { body: '#2a2224', trim: '#ff6a2e', hair: '#1a1416', cape: '#6a1810', acc: '#ffb35c', blade: '#4a3530', wglow: '#ff7a2e', glow: '#ff9a3c', pants: '#1f1a1c', boot: '#1a1416' },
      sk: ['#ff7a2e', '#ffb35c', '#ff4a1e'], parts: ['shards', 'scarf'], aura: '#ff7a2e' },
  ],
  mira: [
    { name: 'Wildwood Trapper' },
    { name: 'Jade Huntress', look: { body: '#1f6a55', trim: '#f2d27a', hair: '#1c1c1c', cape: '#0f3f33', wood: '#2a5a48', wglow: '#7dffb5', glow: '#a8ffd0', pants: '#143f33', boot: '#0f2f26' },
      sk: ['#7dffb5', '#f2d27a', '#3de0a0'], parts: ['crown', 'gem'], aura: '#7dffb5' },
    { name: 'Starlight Scout', look: { body: '#232a5c', trim: '#cfe0ff', hair: '#e6ecff', cape: '#141838', wood: '#3a4380', wglow: '#cfe0ff', glow: '#cfe0ff', pants: '#181d42', boot: '#10142e' },
      sk: ['#cfe0ff', '#9fb8ff', '#fff3c0'], parts: ['shards', 'scarf'], aura: '#cfe0ff' },
  ],
  sera: [
    { name: 'Dawn Chorister' },
    { name: 'Twilight Seraph', look: { body: '#2c2440', trim: '#b98cff', hair: '#e0d6ff', cape: '#1a1430', glow: '#d6a8ff', wing: '#4a3d73', halo: '#b98cff', wingN: 5, pants: '#1f1930', boot: '#3a2f5c' },
      sk: ['#b98cff', '#ff9ae0', '#8f6aff'], parts: ['gem'], aura: '#b98cff' },
    { name: 'Verdant Dryad', look: { body: '#eef2e2', trim: '#6fc45a', hair: '#3f8a4a', cape: '#3f7a3a', glow: '#b8ff8a', wing: '#a8d98a', halo: '#b8ff8a', pants: '#b9c9a0', boot: '#5a7a3a' },
      sk: ['#8fe07a', '#d8ffa0', '#5fc45a'], parts: ['antlers', 'scarf'], aura: '#b8ff8a' },
  ],
  miel: [
    { name: 'Amber Hivekeeper' },
    { name: 'Royal Jelly', look: { body: '#3a2456', trim: '#ffd76a', hair: '#f1e4ff', hat: 'tiara', cape: '#241238', glow: '#d59bff', band: '#ffd76a', straw: '#8a5fd0', veil: '#d9c2f5', glove: '#5a3f86', wood: '#4a3470', pants: '#2a1a40', boot: '#1c1030', tend: '#f1e4ff', sting: '#ff6ad0', bee: ['#ffd76a', '#4a2a7a'] },
      sk: ['#c98cff', '#ffd76a', '#ff8fe0'], aura: '#d59bff' },
    { name: 'Frost Apiary', look: { body: '#e6f3fa', trim: '#6fc3e8', hair: '#dfeaf2', cape: '#2f6f96', glow: '#aee9ff', band: '#2f6f96', straw: '#cfe9f5', veil: '#f4fbff', glove: '#7fa9c0', wood: '#5c7f96', pants: '#5c8298', boot: '#35586c', tend: '#e8fbff', sting: '#4fa8ff', bee: ['#e6f6ff', '#2f6f96'] },
      sk: ['#8fe0ff', '#dff6ff', '#6fb8ff'], aura: '#aee9ff' },
  ],
  hesta: [
    { name: 'Brazen Herald' },
    { name: 'Storm Drum', look: { body: '#27305e', trim: '#cfd8ff', hair: '#e8ecff', cape: '#141a3c', metal: '#8fa3e6', glow: '#9fd0ff', plume: '#6f9bff', pants: '#161b3a', boot: '#20264a', wglow: '#9fd0ff' },
      sk: ['#9fd0ff', '#dfe9ff', '#7fa8ff'], parts: ['pauldrons', 'gem'], aura: '#9fd0ff' },
    { name: 'Lantern Festival', look: { body: '#a3241f', trim: '#ffd76a', hair: '#1a1210', cape: '#f2a23a', metal: '#f2c14e', glow: '#ffe08a', plume: '#ffd76a', pants: '#5a1814', boot: '#3a1210', wglow: '#ffb347' },
      sk: ['#ffb347', '#ffe08a', '#ff7a4a'], parts: ['banner', 'scarf'], aura: '#ffd76a' },
  ],
  sorrel: [
    { name: 'Shardlock Sniper' },
    { name: 'Snowline Scout', look: { body: '#e4ecf2', trim: '#7fb0d8', hair: '#f1f4f7', cape: '#3d6f9c', glow: '#bfeaff', metal: '#c9d6e2', wood: '#8a97a6', pants: '#8ea2b4', boot: '#566a7c', wglow: '#bfeaff' },
      sk: ['#bfeaff', '#8fc8ff', '#e8f8ff'], parts: ['gem'], aura: '#bfeaff' },
    { name: 'Ember Poacher', look: { body: '#2b2424', trim: '#ff8a3c', hair: '#161212', cape: '#7a1f14', glow: '#ffb35c', metal: '#4a4040', wood: '#2a1c18', pants: '#1c1717', boot: '#141010', wglow: '#ff7a2e' },
      sk: ['#ff9a4a', '#ffc46a', '#ff5a2e'], parts: ['visor'], aura: '#ff7a2e' },
  ],
  halvar: [
    { name: 'Lantern-Heart' },
    { name: 'Frostwick', look: { body: '#cfdfe9', trim: '#9fb4c8', hair: '#e8eef2', glow: '#8fe0ff', pants: '#3a4a5c', boot: '#28323e', wrap: '#5c6f84', rope: '#c9d6e0', jade: '#5fa8e0', cloth2: '#4a5c70', bead: '#bfe0f2', ember: '#bfeaff', core: '#6f8cff' },
      sk: ['#8fe0ff', '#dff6ff', '#6fc0ff'], aura: '#8fe0ff' },
    { name: 'Jadefire', look: { body: '#2f6a4a', trim: '#d9b45a', hair: '#1c1a16', glow: '#7dffb0', pants: '#26221e', boot: '#1a1714', wrap: '#4a3a26', rope: '#b9a878', jade: '#e8d9a0', cloth2: '#1f3a2c', bead: '#e8c96a', ember: '#b8ffd0', core: '#3fd0c0' },
      sk: ['#7dffb0', '#d0ffe0', '#4fe090'], aura: '#7dffb0' },
    /* epic: a wanderer of the night road. His wraps are the dark between the stars with stars caught in them (look.stars), and the
       lantern in his chest burns the pale gold of one. */
    { name: 'Starlit Wanderer', epic: true, look: { body: '#232a66', trim: '#f2d27a', hair: '#e9eeff', glow: '#ffe9a8', pants: '#12163a', boot: '#0b0e26', wrap: '#2b3478', rope: '#9fb4ff', jade: '#9fb4ff', cloth2: '#161b48', bead: '#f2d27a', ember: '#fff3c4', core: '#9fb4ff', acc: '#9fb4ff', stars: 1 },
      sk: ['#ffe9a8', '#fff6d8', '#ffe9a8'], aura: '#ffe9a8', fx: 'S' },
  ],
  odile: [
    { name: 'Silverglass Duelist' },
    { name: 'Smokeglass Duelist', look: { body: '#4a3a32', trim: '#d9a55a', hair: '#e8e0d0', glow: '#ffb45a', blade: '#ffe2b8', mirror: '#8a7a6c', pants: '#2e2522', boot: '#1c1614', acc: '#ffb45a', sash: '#c9782e' },
      sk: ['#ffb45a', '#ffe8c8', '#ffd08a'], parts: ['scarf'], aura: '#ffb45a' },
    { name: 'Seaglass Duelist', look: { body: '#2a6068', trim: '#e6f4ef', hair: '#f0f4f2', glow: '#7ff0d0', blade: '#d9fff2', mirror: '#bfe8de', pants: '#1c4046', boot: '#102528', acc: '#7ff0d0', sash: '#3fb89c' },
      sk: ['#7ff0d0', '#effff9', '#b8ffe8'], parts: ['gem'], aura: '#7ff0d0' },
    /* epic: a duellist of the night orchard. Her hair is let down in one long tail, her sleeves are wide, her blade is a broad
       crescent (look.bloom); and where the other three break glass, this one sheds petals: its own effect for every skill, for her
       blows and her death, lights that rise while she kneels and petals that fall about her (fx 'B'). */
    { name: 'Nightbloom Duelist', epic: true, look: { body: '#5b2170', trim: '#eadcf7', hair: '#2b1742', glow: '#c46bff', blade: '#f0dcff', mirror: '#c9aef0', pants: '#2c1b47', boot: '#1b1030', acc: '#5fe3c8', sash: '#c23aa2', bloom: 1 },
      sk: ['#b855ff', '#5fe8d0', '#ff6fd0'], parts: ['bloomtail', 'bloomrobe'], aura: '#e9b0ff', fx: 'B' },
  ],
  senka: [
    { name: 'Nightsilk Moth' },
    { name: 'Emberwing Moth', look: { body: '#4a2a26', trim: '#f0c27a', hair: '#7a3f2a', face: '#160c0a', glow: '#ff9a5a', wing: '#8a3a26', wing2: '#f2c078', spot: '#ffe9a0', thread: '#ffe0b0', needle: '#ffd9a0', pants: '#2e1c1a', boot: '#1c1110', acc: '#ffe9a0', sash: '#d9602e' },
      sk: ['#ffb070', '#ffe6c0', '#ff7a4a'], aura: '#ff9a5a' },
    { name: 'Lunar Moth', look: { body: '#2f4a46', trim: '#e8f4d8', hair: '#f4f8ee', glow: '#b6f0a8', wing: '#8fcf9a', wing2: '#e9f7c9', spot: '#f5c6e0', thread: '#f0ffe8', needle: '#e9fff2', pants: '#1f3331', boot: '#13201f', acc: '#f5c6e0', sash: '#5fb08a' },
      sk: ['#b6f0a8', '#f0fff0', '#8fe0c0'], parts: ['gem'], aura: '#b6f0a8' },
  ],
  zephyrus: [
    { name: 'Tempest Vanguard' },
    { name: 'Sirocco Vanguard', look: { body: '#4a3529', trim: '#e9a23b', skin: '#e9d3a8', hair: '#d9482b', glow: '#ffb45a', teal: '#b5482a', cloth: '#8a2f1c', wing: '#cfa066', wing2: '#5a3320', beak: '#2b2420', eye: '#ffe08a', blade: '#ffdfae', shaft: '#3a241c', pants: '#2a1c18', boot: '#5a4234', acc: '#e9a23b' },
      sk: ['#ffc070', '#ffe2b0', '#ff8a3a'], aura: '#ffb45a' },
    { name: 'Nightgale Vanguard', look: { body: '#2c3458', trim: '#c9d2e6', skin: '#414a78', hair: '#b08cff', glow: '#b9a6ff', teal: '#5a4aa8', cloth: '#3a2f78', wing: '#4d5890', wing2: '#1c2140', beak: '#c9d2e6', eye: '#e6deff', blade: '#e4dcff', shaft: '#1a1e36', pants: '#171a30', boot: '#3b4468', acc: '#c9d2e6' },
      sk: ['#c4b4ff', '#e6deff', '#8f7bff'], aura: '#b9a6ff' },
  ],
  caelen: [
    { name: 'Glass Weaver' },
    { name: 'Rosewindow Weaver', look: { body: '#5a1f2e', trim: '#e8c06a', hair: '#f0e6d8', glow: '#ffc9dc', under: '#2a1420', crystal: '#ffdbe8', boot: '#1a0d12', acc: '#e8c06a', sash: '#7a2a40' },
      sk: ['#ffc9dc', '#ffe9b8', '#ff8fb0'], aura: '#ffc9dc' },
    { name: 'Frostpane Weaver', look: { body: '#dfe8f0', trim: '#8fb4d8', hair: '#2a3348', glow: '#9fd8ff', under: '#3a5878', crystal: '#e8f8ff', boot: '#22344a', acc: '#8fb4d8', sash: '#5f86ad' },
      sk: ['#9fd8ff', '#e8f8ff', '#6fb4ff'], aura: '#9fd8ff' },
  ],
  sari: [
    { name: 'Temporal Nomad' },
    { name: 'Moonwell Nomad', look: { body: '#3a3f7a', trim: '#c8ccd8', hair: '#e9e4f2', glow: '#a9c4ff', scarf: '#2a2f62', pants: '#2c2a44', boot: '#22203a', leather: '#4a4868', lens: '#c9b6ff', sand: '#a9c4ff', star: '#ffffff' },
      sk: ['#a9c4ff', '#dfe8ff', '#a9c4ff'], aura: '#a9c4ff' },
    { name: 'Emberglass Nomad', look: { body: '#8a3a2a', trim: '#e0a04a', hair: '#1c1512', glow: '#ff9a4a', scarf: '#6a2a20', pants: '#3a2a26', boot: '#2a1c18', leather: '#5a3424', lens: '#ffd76a', sand: '#ff9a4a', star: '#ffe08a' },
      sk: ['#ff9a4a', '#ffd7a8', '#ff9a4a'], aura: '#ff9a4a' },
  ],
  hana: [
    { name: 'Origami Phantom' },
    { name: 'Frostfold Crane', look: { body: '#dfe8f2', trim: '#aebccc', hair: '#e8edf4', glow: '#9fd8ff', robe: '#27344e', obi: '#1f2a40', mask: '#ffffff', lip: '#7fa6d8', blade: '#8fc4ee', steel: '#f2f6fa', crane: '#9fd8ff', crane2: '#ffffff', boot: '#1c2436', pants: '#27344e' },
      sk: ['#9fd8ff', '#e8f8ff', '#9fd8ff'], aura: '#9fd8ff' },
    { name: 'Jade Lantern', look: { body: '#1f6b4f', trim: '#e8c15a', hair: '#141a16', glow: '#6fe0a8', robe: '#10231c', obi: '#0c1a15', mask: '#f1ead8', lip: '#2f8f6a', blade: '#2fa878', steel: '#ffe9a8', crane: '#6fe0a8', crane2: '#ffe08a', boot: '#0f1a15', pants: '#10231c' },
      sk: ['#6fe0a8', '#ffe08a', '#6fe0a8'], aura: '#6fe0a8' },
  ],
  vance: [
    { name: 'Cinder-Shot' },
    { name: 'Frostline Engineer', look: { body: '#e4e9ee', trim: '#9aa7b6', hair: '#d8dde4', glow: '#7fd8ff', coat2: '#aab6c4', hatc: '#3a4658', scarf: '#3f6f9a', brass: '#aeb9c6', steel: '#46505e', dark: '#243040', vial: '#9fe4ff', lens: '#bfeeff', strap: '#5f6f84', pants: '#33405a', boot: '#232c3c', smoke: '#cfe6f2' },
      sk: ['#7fd8ff', '#bfeeff', '#7fd8ff'], aura: '#7fd8ff' },
    { name: 'Verdigris Alchemist', look: { body: '#243a30', trim: '#b7a04a', hair: '#1a1f1a', glow: '#7dff9a', coat2: '#16261f', hatc: '#1b2a24', scarf: '#6a5a2a', brass: '#b7a04a', steel: '#4f5a55', dark: '#121c18', vial: '#8dffa8', lens: '#c8ff9a', strap: '#4a4028', pants: '#1f2a25', boot: '#161f1b', smoke: '#9fb8a4' },
      sk: ['#7dff9a', '#c8ff9a', '#7dff9a'], aura: '#7dff9a' },
  ],
  golgoth: [
    { name: 'Rot-Behemoth' },
    { name: 'Ashen Rot', look: { body: '#2f2b29', trim: '#8a8279', skin: '#3a3431', hair: '#5e5953', glow: '#ff7a3a', bark: '#4a4541', bark2: '#26221f', moss: '#807a72', moss2: '#56514b', cap: '#ff7a3a', shelf: '#b9b1a5', wrist: '#ff5a2a', eye: '#ffb347', maw: '#120a06', fang: '#d8d0c4', spore: '#ffa060', twig: '#3a3532' },
      sk: ['#ff9a5a', '#ffb070', '#ff6a2a'], aura: '#ff7a3a' },
    { name: 'Frostbloom', look: { body: '#3e4e66', trim: '#b8dcef', skin: '#4a5b74', hair: '#8fb4cc', glow: '#9fe8ff', bark: '#41526b', bark2: '#27334a', moss: '#a9d2ea', moss2: '#7aa2c0', cap: '#9fe8ff', shelf: '#e2f6ff', wrist: '#7fb4ff', eye: '#e8fbff', maw: '#0e1626', fang: '#f2fbff', spore: '#cff4ff', twig: '#56667e' },
      sk: ['#9fe8ff', '#dff8ff', '#7fb4ff'], aura: '#bff0ff' },
  ],  zarek: [
    { name: 'Fulgurite Conduit' },
    { name: 'Storm Regent', look: { body: '#e9e4d8', trim: '#d9b45a', skin: '#e6c2a4', hair: '#e8ecf4', cape: '#d4cdbd', glow: '#c48cff', vest: '#4a2f7a', brass: '#e2bf62', brass2: '#8f6c2a', leather: '#4a3424', gem: '#b07aff', vial: '#c890ff',
      crys: '#efe0ff', core: '#ffe9a0', eye: '#d8b4ff', pants: '#2c2340', boot: '#4a3424', bolt: '#c890ff', bolt2: '#ffe08a' },
      sk: ['#c890ff', '#ffe08a', '#f2e4ff', '#b48cff'], aura: '#c48cff' },
    { name: 'Crimson Dynamo', look: { body: '#1b1a20', trim: '#b8b0a6', skin: '#d8b090', hair: '#2a1012', cape: '#141318', glow: '#ff5a46', vest: '#6e1820', brass: '#9a948c', brass2: '#5a5550', leather: '#3a2a24', gem: '#ff3a2a', vial: '#ff6a50',
      crys: '#ffc8b8', core: '#ff9a3a', eye: '#ff7a5a', pants: '#121116', boot: '#3a2a24', bolt: '#ff6a50', bolt2: '#ffc070' },
      sk: ['#ff6a50', '#ffb070', '#ffd0a0', '#ff8a6a'], aura: '#ff5a46' },
  ],
  nerith: [
    { name: 'Tidebell' },
    { name: 'Coral Sovereign', look: { body: '#7a2440', trim: '#ffd98a', skin: '#f2c3b0', hair: '#c23b52', glow: '#ffb36a', bell: '#ff6f61', bell2: '#ffd166', rim: '#fff0c9', frill: '#ffc2b0', ribbon: '#e04f5f', tent: '#ffc27a', pearl: '#fffaf0', eye: '#fff3d0', core: '#ffe9a8' },
      sk: ['#ffc27a', '#ff9d8a', '#ff6f61'], aura: '#ffb36a' },
    { name: 'Midnight Angler', look: { body: '#0f1c22', trim: '#8dffb0', skin: '#7f9a9c', hair: '#14252b', glow: '#6dff9e', bell: '#16323a', bell2: '#3fd88a', rim: '#9dffc4', frill: '#2b5a58', ribbon: '#1d4247', tent: '#6dff9e', pearl: '#d8ffe6', eye: '#caffdc', core: '#e8ff8a' },
      sk: ['#6dff9e', '#9dffc4', '#c8ff5a'], aura: '#6dff9e' },
  ],
  sable: [
    { name: 'Clockwork Falconer' },
    { name: 'Snowowl Regent', look: { body: '#dfe5ee', trim: '#9fb2cc', skin: '#f0d2be', hair: '#d9dbe4', glow: '#8fd0ff', vest: '#6f86b0', brass: '#b9c4d4', leather: '#4a5870', cravat: '#ffffff', stock: '#2f3a52', lens: '#a8dcff', metal: '#8a98ae', pants: '#3a4560', boot: '#46546e' },
      sk: ['#a8dcff', '#dff0ff', '#8fc4ff', '#8fd0ff'], aura: '#a8dcff' },
    { name: 'Nightjar Assassin', look: { body: '#241a26', trim: '#c2583a', skin: '#e2b498', hair: '#7a2a22', glow: '#ff7a4a', vest: '#5c1f24', brass: '#6a4a44', leather: '#33221e', cravat: '#2f2630', stock: '#3a2620', lens: '#ff9a5a', metal: '#2c2a30', pants: '#17141a', boot: '#2a1c1a' },
      sk: ['#ff8a4a', '#ffb070', '#ff6a3a', '#ff7a4a'], aura: '#ff7a4a' },
  ],
  ravel: [
    { name: 'Spellthief' },
    { name: 'Harlequin', look: { body: '#6d1f4f', trim: '#f0c860', hair: '#f2ead8', cape: '#221436', glow: '#ff8fd0', shirt: '#efe4f2', mask: '#fbf4ee', seam: '#c43c7a', glove: '#f3e7f0', pants: '#1f1830', boot: '#181220', cane: '#33203a', ring: '#f0c860', thread: '#ff9fd8' },
      sk: ['#ff9fd8', '#ffc08a', '#ffe08a'], aura: '#ff8fd0' },
    { name: 'Hollow Archivist', look: { body: '#272b38', trim: '#a9b6cc', hair: '#cfd6e4', cape: '#14161f', glow: '#7fc4ff', shirt: '#c9cfdb', mask: '#2b2f3c', seam: '#8fd4ff', glove: '#d8deea', pants: '#191b25', boot: '#101219', cane: '#1c1e28', ring: '#b9c6dc', thread: '#8fd4ff' },
      sk: ['#8fd4ff', '#b9a4ff', '#dfeeff'], aura: '#7fc4ff' },
  ],
};
const _looks = {};
function heroLook(key, skin) { const k = key + (skin | 0); return _looks[k] || (_looks[k] = Object.assign({}, HEROES[key].look, (SKINS[key][skin | 0] || {}).look)); }
function skinColor(key, skin, i) { if (i === 4) i = 3; const s = SKINS[key][skin | 0]; const q = HEROES[key].skills; return (s && s.sk && s.sk[i]) || (q[i] || q[0]).c; }       // (a colour he has none for, of a skill Ravel has from a hero with four: his first)  (4: the slot of a fourth skill, the fourth in the list)
/* distinct cast sounds per skill (0 = default) */
const SKILL_SND = { bram: ['whoosh', 'guard', 0, 'slam'], thorn: ['chain', 'slam', 0], kaela: ['slash', 'whoosh', 'roar', 'slash', 0, 0, 0, 0, 0, 'slash'], rook: ['whoosh', 'roar', 'wind'], vex: ['dark', 'dark', 0], kiri: ['holy', 'arrow', 'wind', 0, 0, 0, 'whoosh', 'slash', 'roar'], tavi: ['arrow', 'slash', 'whoosh', 'whoosh', 'chain', 'whoosh'],
  zarek: ['zbolt', 'ztether', 'zcata', 'zspire'], nerith: ['tide', 'bubble', 'flood'], sable: ['flare', 'boom', 'hawkcry', 'hawk', 0, 'hawkcry', 'hawk'], ravel: ['strings', 'fray', 'theft', 'whoosh'],   lyra: ['bolt', 'ice', 0], zephyr: ['wind', 'wind', 'thunder'], orin: ['guard', 'slash', 'whoosh'], mira: ['arrow', 0, 'holy'], sera: ['holy', 'chain', 'holy'], miel: ['buzz', 'holy', 'buzz'], hesta: ['whoosh', 'gong', 'gong'], sorrel: ['wind', 'boom', 'cock'], halvar: ['slam', 'wind', 'roar', 'whoosh', 'whoosh', 'eclipse', 'whoosh'], odile: ['slash', 'holy', 'wind'], senka: ['arrow', 'whoosh', 'dark'], zephyrus: ['whoosh', 'wind', 'thunder'], caelen: ['ice', 'holy', 'boom'], sari: ['chain', 'holy', 'boom'], hana: ['arrow', 'wind', 'slash', 0, 'whoosh'], vance: ['cannon', 'whoosh', 'cock', 0, 'hiss'], golgoth: ['roots', 'spore', 'erupt'] };
for (const k of HERO_KEYS) HEROES[k].passive = PASSIVES[k];
for (const k in HEROES_WAS) HEROES_WAS[k].def.passive = HEROES_WAS[k].passive;
/* a hero as written, made ready: its key, what its class gives it, and each skill's later stages filled out from the skill itself
   (two, three: its second and third press; alt: what the slot casts in the second form, which may have a second press of its own) */
function heroSetup(k, d, S) {
  d.key = k; d.base = d.base || CLASS_BASE[d.cls]; d.build = d.build || BUILDS[d.cls]; d.pos = POS_OF[d.cls];       // (build: a hero's own, where the class's would not suit: Odile's is all speed of hand)
  if (d.roles) for (const r of d.roles) r.build = BUILDS[r.cls];       // (the first role is the hero's own class: its lane and build are the hero's)
  d.skills.forEach((s, i) => {
    s.snd = S[i] || null; const a2 = s.alt && s.alt.two;
    if (s.three) s.three = Object.assign({}, s, s.three, { two: null, three: null, stage: 3, snd: S[i + 9] || s.snd });
    if (s.two) s.two = Object.assign({}, s, s.two, { two: null, three: null, stage: 2, snd: S[i + 3] || s.snd });
    if (s.alt) { s.alt = Object.assign({}, s, s.alt, { alt: null, two: null, form: 1, snd: S[i + 6] || s.snd }); if (a2) s.alt.two = Object.assign({}, s.alt, a2, { two: null, three: null, stage: 2, snd: S[i + 3] || s.alt.snd }); }
  });
}
for (const k of HERO_KEYS) heroSetup(k, HEROES[k], SKILL_SND[k]);
for (const k in HEROES_WAS) heroSetup(k, HEROES_WAS[k].def, HEROES_WAS[k].snd);
/* the hero a match of this kit is played with: as it is now, or as it was before it was made over */
function heroDef(key) { const w = HEROES_WAS[key]; return w && G.kit < w.kit ? w.def : HEROES[key]; }

/* These two numbers as they stood for every hero up to KIT_V 21. They are read off the skills as written, so rewriting a skill moves
   them; a match of an older kit is played by the numbers its bots went by then (defMagic, defCc). */
const DEF_21 = { bram: [0.2222222222222222, 2], thorn: [0.6666666666666666, 2], kaela: [0, 3], rook: [0, 0], vex: [0, 0], tavi: [0, 0], kiri: [1, 1], lyra: [1, 2], zephyr: [1, 1], orin: [0, 2], mira: [0, 1], sera: [1, 1], miel: [1, 0], hesta: [0.2857142857142857, 1] };
/* What each hero is to play against, worked out from its own skills: magic is the share of its damage that is magic (0..1), ccN how
   many of its skills stun, root, pull or throw. The bots read these when they choose what to buy. */
for (const d of HERO_KEYS.map(k => HEROES[k]).concat(Object.keys(HEROES_WAS).map(k => HEROES_WAS[k].def))) {
  const k = d.key, caster = d.cls === 'Mage' || d.cls === 'Support'; let m = 0, p = caster ? 0 : 1.5, cc = 0;
  for (const s of d.skills) for (const q of [s, s.two, s.three, s.alt]) { if (!q) continue; const src = String(q.fn); m += (src.match(/'magic'/g) || []).length; p += (src.match(/'phys'/g) || []).length; if (/stun|root|pull|into the air|knock|taunt/i.test(q.desc(1))) cc++; }
  d.magic = m + p > 0 ? m / (m + p) : caster ? 1 : 0; if (caster && d.magic < 0.6) d.magic = 0.6; d.ccN = cc;
  { const q = DEF_21[k]; d.magic21 = q ? q[0] : d.magic; d.ccN21 = q ? q[1] : d.ccN; }
}
/* difficulty presets for bots */
const DIFFS = [
  { name: 'Easy',   think: 0.55, aim: 0.45, skill: 0.45, aggro: 0.75, dive: false, farm: 0.6,  org: 1 },       // org: how much the bots play as a team (see teamPlan)
  { name: 'Normal', think: 0.32, aim: 0.22, skill: 0.75, aggro: 1.0,  dive: false, farm: 0.85, org: 2 },
  { name: 'Hard',   think: 0.18, aim: 0.08, skill: 0.95, aggro: 1.2,  dive: true,  farm: 1.0,  org: 3 },
];
