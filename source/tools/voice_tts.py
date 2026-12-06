"""The lines of tools/voice_build.js, spoken: one WAV for each.

  python3 voice_tts.py jobs.json outdir

jobs.json is a list of { id, text, voice, speed }. The voices are Kokoro's (kokoro-onnx: pip install kokoro-onnx soundfile),
and KOKORO_DIR names the folder that holds its two files, kokoro-v1.0.onnx and voices-v1.0.bin (from the releases of
github.com/thewh1teagle/kokoro-onnx)."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

jobs = json.load(open(sys.argv[1])); out = sys.argv[2]; d = os.environ.get('KOKORO_DIR', '.')
k = Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))
for j in jobs:
    s, sr = k.create(j['text'], voice=j['voice'], speed=j.get('speed', 1), lang='en-gb' if j['voice'].startswith('b') else 'en-us')
    sf.write(os.path.join(out, j['id'] + '.wav'), s, sr)
