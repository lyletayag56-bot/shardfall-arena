"""the faces faces.js has taken, laid into one sheet (ten to a row, 144 across, in the order of the heroes and their skins) -> art/faces.webp"""
import json, os
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); W = H + '/../../work/faces/'; O = os.environ.get('OUT', H + '/../../..') + '/art/faces.webp'; L = json.load(open(W + 'list.json')); N, Z = 10, 144; n = sum(b for _, b in L); o = Image.new('RGB', (N * Z, -(-n // N) * Z), (16, 26, 50)); i = 0
if os.path.exists(O) and Image.open(O).width == o.width: o.paste(Image.open(O).convert('RGB'))       # (whoever was not taken this time keeps the face they had; a new hero's come after all the rest)
for k, m in L:
    for s in range(m):
        if os.path.exists(f'{W}{k}{s}.png'): o.paste(Image.open(f'{W}{k}{s}.png').convert('RGB'), (i % N * Z, i // N * Z))
        i += 1
o.save(O, quality=84, method=6); print(o.size, os.path.getsize(O) // 1024, 'K')
