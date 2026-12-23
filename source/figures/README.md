# The painted figures

Every hero, soldier, beast and tower is made ahead of time by the scripts in this folder and comes to the page as a file of its own
(`models/*.fig`, `art/*.prop`). Each is made in three steps:

1. **The shape.** `heroes/<name>.py` says in a few dozen lines what a hero looks like: the body (`body.py`, from MakeHuman's base mesh), the face
   (`anime.py`), and clothes, armour and hair cut from the body or laid on it (`kit.py`, `wear.py`). `arms.py` has what the heroes carry, `things.py`
   the soldiers and beasts, `props/` the towers and the rocks. `figure.py` ties all of it to the bones the game moves, leaves out what no eye can
   see, and unfolds the rest onto one sheet.
2. **The paint.** `python3 make.py guide hero <name>` draws the plain figure from the front and from behind and writes down what is to be painted
   (`SAY`, `BACK`). The painter (`../art/painter.py`) paints over those pictures without moving an edge.
3. **The laying on.** `python3 make.py lay hero <name>` lays the pictures back onto the sheet (`art.py`). Where neither picture sees, the nearest paint
   of the same stuff goes on; where the painter changed a part's colour or let the background through, the paint is refused there. With the sheet goes
   a plan of it: which of the hero's colours each spot is in. By that plan the page paints the sheet over for the other skins
   (`figSheet`, `../src/05ab_fig.js`), so a skin is only a set of colours, as it always was.

The painted pictures are kept in `../art/painted/`, so step 3 can be done again at any time without the painter.

    python3 make.py lay hero                  # all of them again; or: lay hero kaela bram
    python3 make.py lay thing                 # soldiers and beasts (first: node ../tools/art/beasts.js)
    python3 make.py lay keep                  # towers and crystals (art/keep0.prop, keep1.webp)
    python3 make.py lay rocks
    python3 ../art/make.py ../art/painted ../../art         # ground, leaves, sky, rune stones
    python3 ../art/icons.py cut ../art/painted ../../art    # the signs of skills and items
    node ../tools/art/faces.js && python3 ../tools/art/faces.py    # the portraits, taken from the finished figures

The tall grass is painted over `../art/blades.py`'s two clumps of blades. What the skills' effects are drawn with (slashes, waves, flames, a circle for each hero): `../art/fx_say.json` says what to paint, `../art/fx.py ask` and `cut` as for the signs.

A new skill sign: add its line to `../art/icons.py`, `icons.py ask jobs.jsonl`, paint, cut. A new hero: a file in `heroes/`, its colours in `looks.json`
(the first skin's `look` from `01_data.js`), its name in `FIG_KEYS` (`05c_models.js`).

## What it needs

- Python 3 with numpy, scipy, numba, pillow, trimesh, xatlas and meshoptimizer; Node with Playwright for the two tools that look into the game.
- MakeHuman's data folder (`MH_DATA`, from github.com/makehumancommunity/makehuman, `makehuman/data`).
- For painting only: the model `OpenVINO/FLUX.2-klein-4B-int8-ov` in `m/klein8`, with openvino and tokenizers. It runs on a plain processor, about a
  minute a picture: `python3 painter.py <queue folder> 240`, and `python3 ask.py <queue folder> <jobs.jsonl>` puts jobs in the queue.

## Credits

- Base body: MakeHuman's base mesh and targets, released as CC0.
- Paint: FLUX.2 [klein] 4B by Black Forest Labs (Apache License 2.0), run on this project's own guide pictures.
