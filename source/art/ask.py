"""ask.py <queue> <file.jsonl>: puts jobs (one json a line) in the painter's queue; each needs an id (its name there) or takes its out's name"""
import sys,json,os,time
q,f=sys.argv[1:3]; os.makedirs(q,exist_ok=True); n=0
for l in open(f):
    l=l.strip()
    if not l or l[0]=='#': continue
    j=json.loads(l)
    if os.path.exists(j["out"]) and not j.get("force"): continue
    n+=1; nm='%s_%04d_%s'%(j.get('p','5'),n,os.path.basename(j['out']).split('.')[0]); open(q+'/.'+nm,'w').write(json.dumps(j)); os.rename(q+'/.'+nm,q+'/'+time.strftime('%H%M%S')[:0]+nm+'.json')
print(n,'asked')
