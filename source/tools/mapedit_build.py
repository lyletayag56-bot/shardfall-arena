# The editor as it is shown in the chat: tools/mapedit.src.html with the wall shapes the game exports (tools/map_export.js) and
# the layout of the day filled in.   python3 tools/mapedit_build.py ed.json [layout] > tools/mapedit.html
import json, sys, os
d = json.load(open(sys.argv[1])); day = sys.argv[2] if len(sys.argv) > 2 else ''
here = os.path.dirname(os.path.abspath(__file__))
W = [[w['ix'], w['c'], sum(w['pts'], [])] for w in d['walls']]; rim = sum(d['rim'], [])
CAMP=[[1300,2560,330],[1090,1750,255],[1090,3370,255],[1850,2560,250]]
BUSH=[[455,2250,105],[1620,2260,100],[1605,2875,100],[850,3500,95],[850,1620,95],[1644,3264,95],[2150,2330,95],[560,1180,100],[2120,2560,80],[1575,2560,70]]
TUR=[[690,1620],[690,2620],[690,3530],[2115,3105],[1705,3515],[1294,3926]]
TOP=[[620,3900],[620,820],[820,620],[3900,620]]
def flat(x):
    for v in x:
        if isinstance(v, list): yield from flat(v)
        else: yield v
h = 7
for v in flat([W, rim, CAMP, BUSH, TUR, TOP]): h = (h * 31 + v) % 65521
j = lambda v: json.dumps(v, separators=(',', ':'))
s = open(os.path.join(here, 'mapedit.src.html')).read()
for a, b in (('@WALL@', ',\n'.join(j(w) for w in W)), ('@RIM@', j(rim)), ('@CK@', str(h)), ('@DAY@', day)):
    assert s.count(a) == 1, a
    s = s.replace(a, b)
sys.stdout.write(s)
