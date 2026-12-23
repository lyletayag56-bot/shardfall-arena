"""painter.py <queue folder>: keeps the painting model loaded and paints what is asked of it.
A job is a json file in the folder (taken in the order of their names): out, prompt, w, h, seed, steps;
 refs: [pictures shown to it as reference]; init + strength: starts from that picture; mask: white where it may paint (init needed);
 tile: seams closed on all sides. Runs until the folder holds a file called STOP (or has been idle for `idle` seconds)."""
import sys, json, time, os, glob, hashlib, numpy as np, openvino as ov
from PIL import Image
from tokenizers import Tokenizer
M=os.environ.get('MODEL','m/klein8'); C=ov.Core()       # (its cache of compiled models gives a transformer that has lost its sense of place)
cfgv=json.load(open(M+'/vae_decoder/config.json')); BM=np.array(cfgv['bn_running_mean_data'],np.float32); VK=[k for k in cfgv if 'bn_running' in k and k!='bn_running_mean_data'][0]
BV=np.array(cfgv[VK],np.float32); BS=np.sqrt(BV+cfgv['batch_norm_eps']) if 'var' in VK else BV
TK=Tokenizer.from_file(M+'/tokenizer/tokenizer.json'); PAD=TK.token_to_id('<|endoftext|>')
_m={}
def model(n):
    if n not in _m:
        t=time.time(); m=C.read_model(f'{M}/{n}/openvino_model.xml')
        if n=='text_encoder': m=ov.Model([m.output(f'hidden_states.{i}') for i in (9,18,27)],m.get_parameters(),'te')
        _m[n]=C.compile_model(m,'CPU',{'PERFORMANCE_HINT':'LATENCY'}); print('  loaded',n,round(time.time()-t,1),flush=True)
    return _m[n]
def text(p,L=512):
    f='m/txt/'+hashlib.sha1((M+p).encode()).hexdigest()+'.npy'
    if os.path.exists(f): return np.load(f).astype(np.float32)
    ids=TK.encode('<|im_start|>user\n'+p+'<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n',add_special_tokens=False).ids[:L]; n=len(ids)
    a=np.full((1,L),PAD,np.int64); a[0,:n]=ids; k=np.zeros((1,L),np.int64); k[0,:n]=1
    if not os.environ.get('TEXT'): raise RuntimeError('not read yet')
    r=model('text_encoder')([a,k]); e=np.concatenate([r[i] for i in range(3)],-1); os.makedirs('m/txt',exist_ok=True); np.save(f,e.astype(np.float16)); return e
def enc(im):       # picture (h,w,3 in 0..1) -> latents [128,h/16,w/16]
    x=(np.asarray(im,np.float32)*2-1).transpose(2,0,1)[None]; z=model('vae_encoder')([np.ascontiguousarray(x)])[0][:,:32]; b,c,h,w=z.shape
    z=z.reshape(b,c,h//2,2,w//2,2).transpose(0,1,3,5,2,4).reshape(b,c*4,h//2,w//2)[0]; return (z-BM[:,None,None])/BS[:,None,None]
def dec(z,wrap=0):
    if wrap: z=np.pad(z,((0,0),(wrap,wrap),(wrap,wrap)),mode='wrap')
    z=z*BS[:,None,None]+BM[:,None,None]; c,h,w=z.shape; z=z.reshape(c//4,2,2,h,w).transpose(0,3,1,4,2).reshape(1,c//4,h*2,w*2)
    x=model('vae_decoder')([np.ascontiguousarray(z,np.float32)])[0][0].transpose(1,2,0)*.5+.5
    if wrap: k=wrap*16; x=x[k:-k,k:-k]
    return np.clip(x,0,1)
def ids(h,w,t): g=np.zeros((h*w,4),np.float32); g[:,0]=t; g[:,1]=np.repeat(np.arange(h),w); g[:,2]=np.tile(np.arange(w),h); return g
def sig(n,seq):
    a1,b1,a2,b2=8.73809524e-05,1.89833333,.00016927,.45666666
    if seq>4300: mu=a2*seq+b2
    else: m2=a2*seq+b2; m1=a1*seq+b1; a=(m2-m1)/190; mu=a*n+m2-200*a
    s=np.linspace(1,1/n,n); s=np.exp(mu)/(np.exp(mu)+1/s-1); return np.append(s,0)
def load(p,w,h):
    im=Image.open(p); im=im.convert('RGB')
    if im.size!=(w,h): im=im.resize((w,h),Image.LANCZOS)
    return np.asarray(im,np.float32)/255
def paint(j):
    w,h=j.get('w',768)//16*16,j.get('h',768)//16*16; n=j.get('steps',4); rg=np.random.default_rng(j.get('seed',1)); e=text(j['prompt']); H,W=h//16,w//16
    x=rg.standard_normal((128,H,W)).astype(np.float32); s=sig(n,H*W); i0=0; z0=mk=None; nz=x.copy()
    if j.get('init'):
        z0=enc(load(j['init'],w,h)); st=j.get('strength',.7)
        if st<1: s=sig(max(n,int(round(n/max(st,.05)))),H*W); s=s[-(n+1):] if not j.get('sigma') else np.append(np.linspace(j['sigma'],j['sigma']/n,n),0); x=s[0]*nz+(1-s[0])*z0
    if j.get('mask'): mk=np.asarray(Image.open(j['mask']).convert('L').resize((W,H),Image.BOX),np.float32)[None]/255; mk=(mk>.02).astype(np.float32)
    R=[];RI=[]
    for k,p in enumerate(j.get('refs',[])):
        im=Image.open(p); rw,rh=(im.width//16*16,im.height//16*16) if not j.get('refsize') else j['refsize']; z=enc(load(p,rw,rh)); R.append(z.reshape(128,-1).T); RI.append(ids(rh//16,rw//16,10+10*k))
    if j.get('small'): im=Image.open(j['small']); rw,rh=int(im.width*.625)//16*16,int(im.height*.625)//16*16; z=enc(load(j['small'],rw,rh)); R.append(z.reshape(128,-1).T); RI.append(ids(rh//16,rw//16,20))
    ti=np.zeros((1,e.shape[1],4),np.float32); ti[0,:,3]=np.arange(e.shape[1]); T=model('transformer')
    for i in range(n):
        oy,ox=(0,0) if not j.get('tile') else [(0,0),(H//2,W//2),(H//4,W*3//4),(H*3//4,W//4)][i%4]; y=np.roll(x,(oy,ox),(1,2)); t=y.reshape(128,-1).T
        hs=np.ascontiguousarray(np.concatenate([t]+R)[None],np.float32); im_=np.ascontiguousarray(np.concatenate([ids(H,W,0)]+RI)[None],np.float32)
        v=T({'hidden_states':hs,'encoder_hidden_states':np.ascontiguousarray(e,np.float32),'timestep':np.array([s[i]],np.float32),'img_ids':im_,'txt_ids':ti})[0][0,:H*W].T.reshape(128,H,W)
        x=x+(s[i+1]-s[i])*np.roll(v,(-oy,-ox),(1,2))
        if mk is not None: x=mk*x+(1-mk)*(s[i+1]*nz+(1-s[i+1])*z0)
    im=dec(x,4 if j.get('tile') else 0); os.makedirs(os.path.dirname(j['out']) or '.',exist_ok=True); Image.fromarray((im*255+.5).astype(np.uint8)).save(j['out'])
def read_all(q):       # the prompts of all that waits are read by a helper that then goes (it is half of the memory)
    import subprocess, gc
    _m.clear(); gc.collect()       # (and what is loaded makes room for it: it is back in three seconds)
    subprocess.run([sys.executable,'-u',os.path.abspath(__file__),'--read']+sorted(glob.glob(q+'/*.json')),env=dict(os.environ,TEXT='1'),check=False)
def known(p): return os.path.exists('m/txt/'+hashlib.sha1((M+p).encode()).hexdigest()+'.npy')
if __name__=='__main__':
    if sys.argv[1]=='--read':
        for f in sys.argv[2:]:
            try: text(json.load(open(f))['prompt'])
            except Exception as x_: print('cannot read',f,x_)
        sys.exit()
    q=sys.argv[1]; idle=float(sys.argv[2]) if len(sys.argv)>2 else 3600; os.makedirs(q+'/done',exist_ok=True); last=time.time(); print('ready',flush=True)
    while True:
        if os.path.exists(q+'/STOP'): os.remove(q+'/STOP'); print('stopped'); break
        fs=sorted(glob.glob(q+'/*.json'))
        if not fs:
            if time.time()-last>idle: print('idle, leaving'); break
            time.sleep(.5); continue
        f=fs[0]; t=time.time()
        try:
            j=json.load(open(f))
            if not known(j['prompt']): read_all(q)
            paint(j); print(j['out'],round(time.time()-t,1),'s',flush=True)
        except Exception as x_: print('FAILED',f,repr(x_)[:400],flush=True)
        if os.path.exists(f): os.replace(f,q+'/done/'+os.path.basename(f))
        last=time.time()
