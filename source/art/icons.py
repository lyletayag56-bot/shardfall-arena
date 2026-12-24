"""The painted signs of the skills, the battle spells and the items.
icons.py ask <out.jsonl>            what the painter is to be asked for (four skills to a sheet, nine items to a sheet)
icons.py cut <pictures> <out dir>   the sheets cut up and laid into one picture, icons.webp, and where each is in it, icons.json: {name: [n, k]} (n: its place, twelve to a
row; k: its number). A skill's name is <hero>.<slot> as the kits have it: p the passive, 0 1 2 (3) the skills, 0.2 0.3 what a second and third press does, 0.a the other form's."""
import sys, os, json
S = dict(
 bram=("a golden armoured gauntlet raised in an oath inside a glowing golden halo", "a golden tower shield charging forward with streaks of golden light", "a huge steel blue shield inside a shining protective dome of light", "a spiked mace smashing the ground, cracked earth erupting with orange light"),
 thorn=("a broad iron breastplate covered in thick gleaming steel scales", "a heavy barbed iron hook on a chain flying forward", "a giant stone fist slamming the ground with a green shockwave and flying rocks", "a swirling green whirlpool vortex of iron chains pulling inward"),
 kaela=("a crimson longsword blade wreathed in spinning orange fire", "one glowing orange crescent sword slash", "a red armoured swordswoman lunging forward sword first with streaks of golden light", "a burning red heart of rage with spread wings of flame"),
 rook=("a snow capped mountain resting on a mighty stone fist", "a giant stone hammer smashing cracked ground with orange light", "a roaring bald bearded warrior's face with golden sound waves", "a spinning war hammer leaving a fiery circular whirlwind"),
 vex=("a grinning violet skull in shadow with one cracked glowing eye", "a violet throwing dagger trailing shadow smoke", "a hooded assassin silhouette dissolving into violet smoke", "a glowing red skull sigil pierced by a dagger"),
 tavi=("a golden crescent ring blade with four glowing sparks around it", "a golden round chakram blade spinning with a sunny glow", "five teal glowing ring blades spread out in a fan", "a sprinting desert fighter leaving a trail of golden sand"),
 kiri=("a mask split in two halves, one calm silver moon face, one fierce horned magenta demon face", "a floating glowing violet paper talisman with a crescent moon on it", "a long glowing violet spirit arrow streaking across the night sky", "a fierce horned demon mask with glowing magenta eyes"),
 lyra=("a radiant ice blue star shaped gem crackling with energy", "a glowing blue magic orb with a comet tail of frost", "a ring of sharp ice crystals erupting from the ground", "shining ice stars falling from a dark night sky"),
 zephyr=("a teal feather carried on swirling wind", "a long piercing lance of teal wind", "a tall blue tornado", "a huge white and teal beam of storm light"),
 orin=("three sharp iron leaves flying with orange glowing trails", "a glowing green shield made of leaves", "a heavy barbed iron leaf spinning with green light", "a thorny bramble vine snare curling around a glowing golden seed"),
 mira=("a barbed green glowing arrowhead", "three glowing green arrows flying side by side", "an iron toothed bear trap with orange glow", "a fierce golden eagle eye glowing"),
 sera=("two cupped hands holding a soft green healing light", "a glowing green healing cross of light with leaves", "a golden chain of light with a shining clasp", "a radiant golden halo with white feathered wings"),
 miel=("a golden honey bee with glowing wings", "a swarm of angry bees flying forward with sharp stingers", "glowing golden honeycomb cells dripping honey", "a queen bee with a golden crown and shining wings"),
 hesta=("a bronze gong ringing with golden sound waves", "a bronze armoured warrior charging behind a big round bronze shield", "a big red mallet striking a bronze gong with bursting golden waves", "a shining golden round shield with rings of light linked around it"),
 sorrel=("a brass rifle scope with blue glowing glass and a crosshair", "a hooded ranger fading into green mist", "a round bomb with a lit fuse bursting in orange", "four glowing blue rifle bullets in a row"),
 halvar=("a small lantern with a bright golden flame", "a spinning fist wreathed in golden solar fire", "a ghostly golden figure rising from curling incense smoke", "a golden flaming lion spirit roaring"),
 odile=("an ornate silver hand mirror with a pink rapier reflected in it", "shards of broken pink glass flying apart around a silhouette", "a kneeling silver knight with a glowing white blade", "a flowing drop of liquid silver with pink glow"),
 senka=("a pale moth with glowing violet wings", "five long silver needles fanned out with violet glow", "a silk thread spool with a glowing taut thread", "an old street lamp going dark in violet smoke"),
 zephyrus=("three white feathers spinning in a teal ring of wind", "a winged warrior dashing upward with a teal trail", "a curved glaive swinging a full circle of teal wind", "a blue cyclone crashing down into the ground"),
 caelen=("a stained glass diamond glowing pink and blue", "a spray of sharp prismatic glass spikes", "a row of tall stained glass mirrors reflecting light", "a storm of violet crystal shards bursting around a lance"),
 sari=("a golden clock face with swirling glowing sand", "three golden clockwork gears flying with glowing teeth", "a golden swirling time portal with clock hands", "a large golden hourglass inside a dome of light"),
 hana=("a red paper seal tag with a burning edge", "three red origami paper cranes flying", "a whirlwind of red and gold paper sheets", "a giant folded crimson paper fan blade slashing"),
 vance=("a brass pressure gauge with its needle in the red and steam", "a double barrelled brass cannon firing a molten orange blast", "a burning fuel canister exploding in flames", "a heavy mortar cannon braced on the ground firing shells"),
 golgoth=("glowing green mushrooms growing on rotten wood", "giant twisted roots bursting out of the ground", "a bursting cloud of green spores", "a giant wooden claw hand erupting from the ground with orange glow"),
 zarek=("three glowing cyan orbs linked by lightning", "an open palm shooting a cyan lightning bolt", "two brass rods linked by golden electric beams", "a huge golden lightning strike hitting four crystal spires"),
 nerith=("a glowing blue jellyfish with trailing tendrils", "a curling blue ocean wave", "a big shining violet bubble", "a sunken glowing bell in swirling pink water"),
 sable=("a brass clockwork hawk diving at a glowing teal targeting reticle", "three razor sharp golden metal feathers flying with golden light trails", "two golden mechanical hawk wings crossed as a shining shield blocking a violet bolt", "a swirling golden vortex of brass hawks with a golden crown of light"),
 ravel=("an open white gloved hand with glowing green threads of light running from every fingertip", "a helpless dark puppet silhouette hanging in the air from glowing green strings", "a jagged bolt of frayed bright yellow green thread lightning splitting into many ends", "a smooth white porcelain mask with a golden crack holding a stolen glowing golden spell orb"),
)
# what a second press does, the other form's, the spells: four to a sheet
M = [
 [("bram.0.2", "a golden shield heaving upward with a burst of golden light"), ("kaela.0.2", "two crossed glowing orange crescent sword slashes"), ("kaela.0.3", "a crimson sword plunging down into the ground with a burst of orange fire"), ("tavi.0.2", "a shimmering golden mirage of a dashing fighter")],
 [("tavi.1.2", "teal ring blades flying back together in a spiral"), ("kiri.0.a", "a horned shadow demoness leaping with magenta claws"), ("kiri.1.a", "three parallel magenta claw slashes"), ("kiri.2.a", "a serene silver moon mask with violet feathers")],
 [("halvar.0.2", "two open palms releasing a golden shockwave"), ("halvar.0.a", "a spinning golden disc of sunfire"), ("halvar.1.2", "a leaping fighter silhouette with golden sparks"), ("halvar.2.2", "a dark violet and gold imploding core of energy firing a beam")],
 [("odile.0.2", "a curved arrow made of pink broken glass turning back"), ("odile.1.2", "a silver rapier raised up with a burst of white light"), ("hana.0.2", "a red origami crane in a bright flash of red light"), ("zarek.3", "a tall spire of teal lightning glass standing in the ground")],
 [("vance.1.2", "a brass vent blasting out a cone of orange steam"), ("vance.2.2", "a heavy brass cannon lifted on folding legs with steam"), ("miel.m0", "a golden honey bee carrying a drop of glowing honey"), ("miel.m1", "an angry red bee with a long sharp glowing stinger")],
 [("spell.flicker", "a golden flash of light with a blurred figure vanishing"), ("spell.sprint", "a winged boot with a green wind trail"), ("spell.aegis", "a shining steel blue guardian shield"), ("spell.execute", "a red skull over two crossed blades")],
 [("spell.inspire", "a flaming orange sword raised high with sparks"), ("spell.petrify", "a clenched stone hand of grey cracked rock"), ("spell.retribution", "a golden lightning bolt hitting a beast's claw mark"), ("spell.teleport", "a violet glowing magic portal gate")],
 [("_", "a brass clockwork hawk circling in the sky above a glowing teal ring on the ground"), ("sable.3.2", "a brass clockwork hawk landing on an armoured brass gauntlet"), ("sable.2.2", "six golden hawks diving together into one point with a bright golden explosion"), ("sable.3", "a brass clockwork hawk circling in the sky above a glowing teal ring on the ground")],       # (_: painted, but not of use)
 [("ravel.0.2", "a dark puppet silhouette on glowing green strings being swung and hurled down with a curved green trail"), ("_", "a white gloved hand snatching a glowing golden orb of magic out of the air"), ("_", "a crackling chain of green lightning thread leaping between three glowing points"), ("_", "a dark marionette lifted up by a glowing green hand of light")],
]
I = [
 [("edge", "a simple iron shortsword"), ("greatblade", "a broad steel greatsword"), ("lightdagger", "a slim dagger with green glow"), ("hawkcharm", "a golden hawk feather charm"), ("bloodvial", "a glass vial of red blood"), ("barbtip", "a barbed iron spear head"), ("tome", "an old blue spell book"), ("wand", "a small wand with a blue crystal"), ("manashard", "a blue crystal shard")],
 [("hexcharm", "a violet orb charm in gold"), ("hourglass", "a small golden hourglass"), ("vest", "a brown leather vest"), ("chainmail", "a steel chain mail shirt"), ("wovencloak", "a teal woven cloak"), ("runemantle", "a violet cloak with glowing runes"), ("vitalstone", "a red heart shaped gemstone"), ("giantbelt", "a broad leather belt with a big gold buckle"), ("wornboots", "a pair of worn brown leather boots")],
 [("warblade", "a large sword glowing orange"), ("reaver", "a golden curved sword"), ("galebow", "a teal longbow with wind around it"), ("fang", "a blood red fang amulet"), ("sunder", "a heavy battle axe with orange glow"), ("giantslayer", "a long ivory and gold lance"), ("quickblade", "two curved green daggers"), ("scepter", "a blue arcane scepter"), ("stormorb", "a violet orb with lightning inside")],
 [("voidcrystal", "a dark magenta crystal cluster"), ("soultome", "a pink glowing spell book"), ("frostdiadem", "an ice blue crown"), ("zenith", "a golden staff with a sun on top"), ("ironbark", "a breastplate made of brown bark plates"), ("spellward", "a teal hooded magic cloak"), ("titan", "a big red heart held in gold armour"), ("bastion", "a steel blue tower shield"), ("totem", "a carved violet iron totem")],
 [("swift", "a pair of golden winged boots"), ("greaves", "a pair of heavy bronze armoured boots"), ("treads", "a pair of violet glowing boots"), ("wardboots", "a pair of teal glowing boots"), ("victorglass", "an ornate golden hourglass shining brightly"), ("squallsong", "a teal folding fan with wind"), ("dawnshard", "a pink crystal sword like a comet"), ("ruinblade", "a dark red jagged broken sword"), ("wellspring", "a teal water drop amulet")],
 [("bulwark", "a violet iron shield with a hollow heart"), ("glaive", "a red glaive with saw teeth"), ("cinderbrand", "a burning orange sword"), ("hauberk", "a heavy grey lead armour coat"), ("lane.top", "a blue star medal"), ("lane.jungle", "a green tree"), ("lane.mid", "a violet crystal"), ("lane.carry", "a pile of gold coins"), ("lane.roam", "an orange compass")],
]
NAMES = [([f"{h}.{s}" for s in ('p', '0', '1', '2')], list(v), f"ic_{h}") for h, v in S.items()] + [([a for a, _ in m], [b for _, b in m], f"ic_m{i}") for i, m in enumerate(M)]
ITEMS = [([a if a.startswith('lane') else 'item.' + a for a, _ in m], [b for _, b in m], f"ic_i{i}") for i, m in enumerate(I)]
four = lambda v: "A 2x2 grid of four square skill icons for a mobile fantasy battle arena game, hand-painted digital art, one bold simple readable subject centred in each, strong glowing magical light, rich saturated colour, dark moody background, no text, no letters. Top left: %s. Top right: %s. Bottom left: %s. Bottom right: %s." % tuple(v)
nine = lambda v: "A 3x3 grid of nine square item icons for a mobile fantasy battle arena game, hand-painted digital art, one bold simple object centred in each, bright rim light, rich colour, dark navy background, no text, no letters. Top row: %s; %s; %s. Middle row: %s; %s; %s. Bottom row: %s; %s; %s." % tuple(v)
if __name__ == '__main__' and sys.argv[1] == 'ask':
    with open(sys.argv[2], 'w') as f:
        for (n, v, o), q in [(x, four) for x in NAMES] + [(x, nine) for x in ITEMS]: f.write(json.dumps(dict(p='B~', out=f'o/{o}.png', w=512, h=512, seed=3, prompt=q(v))) + '\n')
if __name__ == '__main__' and sys.argv[1] == 'cut':
    import numpy as np
    from PIL import Image
    A, O = sys.argv[2:4]; T = 112; at = {}; tiles = []
    for L, n in ((NAMES, 2), (ITEMS, 3)):
        for names, _, o in L:
            p = next((q for q in (f'{A}/{o}.webp', f'{A}/{o}.png') if os.path.exists(q)), None)
            if not p: print('missing', o); continue
            im = Image.open(p).convert('RGB'); w = im.width / n
            for i, k in enumerate(names):       # (the painter sets nine a little closer together than thirds, each in a thin frame of its own: only what is within it is taken)
                if k == '_': continue
                cx, cy = ((i % n + .5) * w, (i // n + .5) * w) if n == 2 else (im.width * (.5 + (i % 3 - 1) * .3235), im.width * (.504 + (i // 3 - 1) * .3235)); h = w * .385 if n == 2 else im.width * .121; at[k] = len(tiles); tiles.append(im.crop((int(cx - h), int(cy - h), int(cx + h), int(cy + h))).resize((T, T), Image.LANCZOS))
    c = 12; r = -(-len(tiles) // c); s = Image.new('RGB', (c * T, r * T))
    for i, t in enumerate(tiles): s.paste(t, ((i % c) * T, (i // c) * T))
    s.save(f'{O}/icons.webp', quality=80, method=6); json.dump(dict(c=c, r=r, at=at), open(f'{O}/icons.json', 'w'), separators=(',', ':')); print(len(tiles), 'icons', s.size, os.path.getsize(f'{O}/icons.webp') // 1024, 'K')
