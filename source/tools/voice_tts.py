"""The lines of tools/voice_build.js, spoken: one WAV for each.

  python3 voice_tts.py jobs.json outdir

jobs.json is a list of { id, text, voice, speed } (a voice is one of Kokoro's by name, or several of them blended:
'af_nicole*0.6+af_sky*0.4') and, where a hero has them, lang (how the text is read: en-gb for a
voice whose name begins with b, en-us for the others, unless given) and ph (pairs of sounds, the first of each put right
as the second once the text has been turned into sounds). The voices are Kokoro's (kokoro-onnx: pip install kokoro-onnx
soundfile), and KOKORO_DIR names the folder that holds its two files, kokoro-v1.0.onnx and voices-v1.0.bin (from the
releases of github.com/thewh1teagle/kokoro-onnx)."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

jobs = json.load(open(sys.argv[1])); out = sys.argv[2]; d = os.environ.get('KOKORO_DIR', '.')
k = Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))
def voice(spec):       # one voice by its name, or a blend of several by their weights
    if '+' not in spec and '*' not in spec: return spec
    v = 0; tot = 0
    for part in spec.split('+'):
        n, w = (part.split('*') + ['1'])[:2]; v = v + k.get_voice_style(n) * float(w); tot += float(w)
    return v / tot
for j in jobs:
    lang = j.get('lang') or ('en-gb' if j['voice'].startswith('b') else 'en-us'); text = j['text']; ph = j.get('ph')
    if ph:
        text = k.tokenizer.phonemize(text, lang)
        for a, b in ph: text = text.replace(a, b)
    s, sr = k.create(text, voice=voice(j['voice']), speed=j.get('speed', 1), lang=lang, is_phonemes=bool(ph))
    sf.write(os.path.join(out, j['id'] + '.wav'), s, sr)
