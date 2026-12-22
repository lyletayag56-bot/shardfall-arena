/* Who speaks for each hero, and what his sounds are: what tools/eleven_make.js asks ElevenLabs for.

   voice: names of ElevenLabs voices, the first of them the account has · stab: how steady the reading is (0 lively, 0.5, 1 even) ·
   tag: how he speaks, always; and by the kind of line, instead (a model that takes no such directions is not sent them) ·
   sfx: a sound (named as in SFX_MAP, src/06s_sfx.js): what it is, and how many seconds of it. What a voice is given besides
   (pitch, warm, air) stands with the hero's lines (SAY_LINES, src/06v_voice.js). */
const LOUD = { atk: '[shouting]', again: '[shouting]', ult: '[shouting]', death: '[weakly]', low: '[strained]' };
const HUSH = { death: '[weakly]', low: '[strained]' };
const END = ', video game sound effect, clean, dry, no music, no voice';
module.exports = { END, HEROES: {
  bram: { voice: ['Daniel', 'George'], stab: 0.5, tag: LOUD, sfx: {
    atk0: ['Heavy iron shield bash, one short metal thud', 0.5], atk1: ['Heavy steel shield swung into armor, one dull clang', 0.5],
    rush: ['Armored knight charging behind a big shield, heavy rushing footsteps and metal rattle, fast', 1], heave: ['Big shield heaved upward, heavy whoosh and metal scrape with impact', 0.9],
    bulwark: ['Magical shield barrier rising, deep bronze hum and solid metal lock', 1.2], leap: ['Heavy armored warrior leaping into the air, big whoosh', 0.8], quake: ['Huge ground slam, earth splitting, stones cracking and falling', 1.6] } },
  thorn: { voice: ['Bill', 'Brian'], stab: 0.5, tag: LOUD, sfx: {
    atk0: ['Iron chain whipped into a body, short heavy hit', 0.5], atk1: ['Chained iron fist punch, short thud with chain rattle', 0.5],
    grapple: ['Long iron chain with hook hurled through the air, fast rattle and whoosh', 1], hooked: ['Iron hook biting into armor, chain snapping taut', 0.6],
    tremor: ['Fists slamming the ground, deep rumble and chains jumping', 1], maelstrom: ['Many heavy chains whirling round and dragging inward, roaring vortex ending in one heavy crash', 1.8] } },
  kaela: { voice: ['Laura', 'Jessica'], stab: 0, tag: LOUD, sfx: {
    atk0: ['Fast sword slash, sharp steel swish and cut', 0.5], atk1: ['Quick saber cut, bright steel ring', 0.5],
    cut: ['Stepping sword cut with a flicker of flame, sharp and fast', 0.6], crash: ['Leaping sword strike crashing into the ground, fiery burst', 1],
    lunge: ['Swordswoman dashing forward, fast whoosh and a long blade slice', 0.7], rage: ['Eruption of crimson fire energy, roaring flame burst', 1.5] } },
  rook: { voice: ['Brian', 'Bill'], stab: 0.5, tag: LOUD, sfx: {
    atk0: ['Giant stone hammer hit, short crushing thud', 0.5], atk1: ['Heavy maul swing and rock crunch', 0.5],
    slam: ['Giant hammer smashing the ground, rock cracking', 1], warcry: ['Deep war horn blast with a shockwave of air', 1.3],
    whirl_loop: ['Huge hammer spinning round and round, steady heavy rhythmic whooshes', 3] } },
  vex: { voice: ['Callum', 'River'], stab: 0.5, tag: Object.assign({}, HUSH, { all: '[whispers]' }), sfx: {
    atk0: ['Quick dagger stab, quiet and wet', 0.5], atk1: ['Fast twin dagger slash, soft swish', 0.5],
    dart: ['Shadow throwing blade, dark whispering swish', 0.6], blink: ['Dark teleport, air sucked in then a dagger slash', 0.8], deathmark: ['Assassin leaps from shadow, dark whoosh, heavy blade stab, low ghostly boom', 1.4] } },
  tavi: { voice: ['Charlie', 'Liam'], stab: 0, tag: Object.assign({}, LOUD, { all: '[playfully]' }), sfx: {
    atk0: ['Light ring blade slash, bright thin metal swish', 0.5], atk1: ['Chakram quick cut, short metallic zing', 0.5],
    glint: ['Chakram thrown, spinning metal whirr flying away', 0.7], mirage: ['Quick sandy teleport flash and a blade slice', 0.6],
    scatter: ['Five ring blades thrown at once in a fan, metallic whirring', 0.9], gather: ['Several spinning ring blades flying back and caught, metal clinks', 0.9], stride: ['Fast dash over desert sand, gust of sand and swish', 0.8] } },
  kiri: { voice: ['Jessica', 'Laura'], stab: 0.5, tag: Object.assign({}, LOUD, { atk: '', one: '[whispers]' }), sfx: {
    atk0: ['Small spirit arrow shot, airy magical flick', 0.5], claw0: ['Tiger claw swipe, tearing slash', 0.5], claw1: ['Fierce big cat claw strike, short', 0.5],
    ward: ['Paper talisman placed, paper flutter and soft spirit chime', 0.8], ward_burst: ['Paper talisman bursting with violet spirit energy', 0.9],
    flight: ['Great spirit arrow loosed from a bow, long airy rushing with bird wing flutter', 1], flight_hit: ['Spirit arrow impact, sharp thump with ghostly chime', 0.7],
    pounce: ['Tiger pouncing, growl and heavy leap', 0.9], rake: ['Tiger rushing and raking with claws, tearing slashes', 0.9], mask: ['Mystical mask transformation, wooden click, swirl of spirit energy', 1] } },
  lyra: { voice: ['Alice', 'Lily'], stab: 0.5, tag: Object.assign({}, HUSH, { all: '[coldly]' }), sfx: {
    atk0: ['Small icicle shot, crisp icy flick', 0.5], atk1: ['Ice shard thrown, glassy zing', 0.5],
    arcbolt: ['Frost magic bolt launched, icy whoosh', 0.7], arcbolt_burst: ['Ice orb bursting, crackling frost explosion', 0.8],
    frostring: ['Ring of ice spikes erupting from the ground, freezing crackle', 1.1], starfall: ['Shower of ice stars falling from the sky, shimmering and shattering', 2.5] } },
  zephyr: { voice: ['Roger', 'Chris'], stab: 0, tag: LOUD, sfx: {
    atk0: ['Small gust of wind magic shot, short puff', 0.5], atk1: ['Quick air blast, short whoosh', 0.5],
    lance: ['Piercing lance of wind, sharp fast howl', 0.9], cyclone: ['Cyclone spinning in place, howling wind', 3], beam: ['Storm energy charging up for half a second then a huge roaring beam of wind and thunder', 2] } },
  orin: { voice: ['Eric', 'Chris'], stab: 0.5, tag: HUSH, sfx: {
    atk0: ['Thin iron leaf blade thrown, light metallic flutter', 0.5], atk1: ['Small metal throwing blade, quick whisk', 0.5],
    poise: ['Bark and iron leaves closing round a body like armor, wooden creak and metal rustle', 1.1], barb: ['Heavy barbed metal leaf hurled, deep spinning whoosh', 0.8],
    pod: ['Seed pod tossed, soft whoosh with a rattle of seeds', 0.6], thorns: ['Thorny brambles bursting from the ground, wood cracking and sharp stabs', 1.3] } },
  mira: { voice: ['Sarah', 'Jessica'], stab: 0.5, tag: { death: '[weakly]' }, sfx: {
    atk0: ['Bow shot, string twang and arrow whoosh', 0.5], atk1: ['Hunting bow released, short snap', 0.5],
    triple: ['Three arrows shot at once from a bow, strong twang and whooshes', 0.8], trap: ['Steel bear trap snapping shut, hard metal clank', 0.7], eagle: ['Eagle screech overhead with a rising magical shimmer', 1.5] } },
  sera: { voice: ['Matilda', 'Sarah'], stab: 0.5, tag: { death: '[weakly]', all: '[warmly]' }, sfx: {
    atk0: ['Small light magic shot, gentle bright chime', 0.5], atk1: ['Holy spark, short soft bell ping', 0.5],
    mend: ['Healing light spell, warm glowing shimmer with soft bells', 1.3], bind: ['Chain of light cast out, bright magical chain rattle', 0.9], sanctuary: ['Great holy sanctuary opening, warm choir like glow and radiant bells swelling', 2.4] } },
  miel: { voice: ['Bella', 'Matilda', 'Sarah'], stab: 0.5, tag: { death: '[weakly]', all: '[cheerfully]' }, sfx: {
    atk0: ['Single bee zipping past fast, short buzz', 0.5], atk1: ['Small bee darting and stinging, tiny buzz', 0.5],
    swarm: ['Swarm of angry bees flying past quickly, loud buzz', 1.3], comb: ['Thick honey bubbling up and wax cells forming, sticky and warm', 1.2], queen: ['Huge bee hive bursting out, massive swarm of bees swirling around', 2.4] } },
  hesta: { voice: ['Matilda', 'Alice'], stab: 0, tag: LOUD, sfx: {
    atk0: ['Bronze gong shield hitting armor, short muted clang', 0.5], atk1: ['Heavy bronze mallet strike, short ringing hit', 0.5],
    onrush: ['Heavy warrior running with a bronze shield, clanking charge', 1], call: ['Huge bronze gong struck hard, loud and deep', 2], standas: ['Giant temple gong struck, then a warm protective hum spreading wide', 2.4] } },
  sorrel: { voice: ['Sarah', 'Alice'], stab: 0.5, tag: { all: '[calm]', death: '[weakly]' }, sfx: {
    atk0: ['Single rifle shot, flat dry crack', 0.6], longshot: ['Powerful sniper rifle shot with distant echo', 1.2],
    fade: ['Cloak swept over, cloth flutter fading into silence', 0.9], charge: ['Grenade blast, sharp close explosion', 1.1], aim: ['Rifle bolt worked and scope clicked into place', 0.8] } },
  halvar: { sfx: {
    atk0: ['Heavy open palm martial strike, deep thump', 0.5], atk1: ['Powerful fist blow with a small flame flicker', 0.5],
    gyre: ['Spinning fist lunge with a wheel of golden fire, whoosh and impact', 0.9], disc: ['Burning disc of sunfire thrown, roaring spinning flame', 1.2], palm: ['Double palm strike releasing a shockwave of air, deep boom', 0.9],
    echoes: ['Rush through incense smoke, ghostly whispers of flame rising', 1.1], vault: ['Kick off and leap over, whoosh with sparks', 0.7],
    sovereign: ['Ancient lantern opening, great spirit beast roars out in golden flame', 2.2], collapse: ['Dark energy gathering inward for almost a second then a huge violet golden beam fires', 2.4] } },
  senka: { voice: ['Will', 'River', 'Callum'], stab: 0.5, tag: Object.assign({}, HUSH, { all: '[whispers]' }), sfx: {
    atk0: ['Long needle stab, thin quick pierce', 0.5], atk1: ['Thin blade slicing silk cloth, short', 0.5],
    needles: ['Fan of steel needles thrown, many thin whistles', 0.7], silk: ['Leap on moth wings and a silk thread pulled tight', 1], lamps: ['All lamps snuffed out at once, deep dark whoosh and soft moth wings', 2] } },
  zephyrus: { voice: ['Harry', 'Adam', 'Liam'], stab: 0, tag: LOUD, sfx: {
    atk0: ['Double bladed glaive swing, sharp airy slash', 0.5], atk1: ['Polearm slash with gust of wind', 0.5],
    skydash: ['Winged warrior dashing through the air, wings beat and blade cut', 0.9], galeburst: ['Full circle glaive spin with a burst of wind swirling round', 1.3],
    ascend: ['Great wings beating upward, powerful leap into the sky', 0.9], skycrash: ['Warrior crashing down from the sky with thunder, whirlwind and lightning crackle', 2.3] } },
  caelen: { voice: ['George', 'Daniel'], stab: 0.5, tag: { death: '[weakly]' }, sfx: {
    atk0: ['Small glass shard shot, delicate clink', 0.5], atk1: ['Crystal splinter flick, light glassy ping', 0.5],
    spike: ['Cascade of glass spikes thrown, glittering rush and stab', 0.9], mirrors: ['Tall stained glass mirrors rising, resonant crystal ringing', 1.4], glassburst: ['Many glass panes shattering at once, huge glittering explosion', 1.5] } },
  sari: { voice: ['Laura', 'Jessica'], stab: 0.5, tag: { death: '[weakly]' }, sfx: {
    atk0: ['Small brass cog shot, quick clockwork click and whirr', 0.5], atk1: ['Brass gear flicked, short metallic tick', 0.5],
    gears: ['Three golden gears thrown spinning, clockwork whirr', 0.9], rift: ['Time rewinding, reversed whoosh with ticking clock', 1.4], stasis: ['Giant hourglass landing, time slowing down, deep bending boom and slow ticking', 2] } },
  hana: { voice: ['Jessica', 'Lily'], stab: 0.5, tag: Object.assign({}, HUSH, { all: '[softly]', two: '', ult: '[shouting]' }), sfx: {
    atk0: ['Paper sharp blade cut, crisp paper slice', 0.5], atk1: ['Shears snipping fast, steel and paper', 0.5],
    cranes: ['Paper cranes thrown, quick flutter of folded paper wings', 0.8], foldstep: ['Paper folding in an instant, snap and slash', 0.5],
    paperstorm: ['Whirling storm of paper sheets, rustling and slicing', 2.5], thousand: ['Leap and double blade strike, paper bursting into flame', 1.4] } },
  golgoth: { voice: ['Brian', 'Bill'], stab: 0.5, tag: { all: '[slowly]', death: '[weakly]' }, sfx: {
    atk0: ['Giant wooden claw strike, heavy bark crunch', 0.6], atk1: ['Huge root arm slam, dull woody thud', 0.6],
    overgrowth: ['Thick roots tearing along through the ground, wood creaking and earth ripping', 1.2], spores: ['Mushroom pods bursting, wet puff and cloud of spores', 1.1],
    sink: ['Huge claws sinking into wet soil, deep rumble going down', 0.8], onslaught: ['Massive eruption of roots and rot from the ground, wet earth explosion', 1.7] } },
  zarek: { voice: ['Liam', 'Will'], stab: 0, tag: LOUD, sfx: {
    atk0: ['Small electric dart shot, quick zap', 0.5], atk1: ['Short electric spark snap', 0.5],
    discharge: ['Bolt of lightning fired from a hand, sharp crack', 0.8], rods: ['Two metal rods slammed into the ground, electric beams humming between them', 1.4],
    surge: ['Electric energy surging inward, rising crackling hum', 1], cataclysm: ['Colossal thunderbolt strike, enormous thunder crack', 2], spire: ['Crystal spire driven into the ground with an electric blast', 0.9] } },
  nerith: { voice: ['Lily', 'Alice'], stab: 0.5, tag: { all: '[softly]', death: '[weakly]' }, sfx: {
    atk0: ['Small water magic shot, quick wet blip', 0.5], atk1: ['Jellyfish sting, soft watery zap', 0.5],
    wave: ['Ocean wave rushing forward', 1.4], blow: ['Big water bubble blown, round wobbling bloop', 0.9], pop: ['Large bubble popping, wet', 0.5],
    drown: ['Deep underwater bell tolling as water floods in', 2.4], toll: ['Water surging upward with a deep bell strike', 1.2] } },
  odile: {}, vance: {},       // (theirs were recorded before)
} };
