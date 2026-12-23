# twelve short tracks of our own, made only with maths. Every track has its hits on the beats where the picture changes (4, 10, 16, 22)
import numpy as np,json,sys,wave,re,subprocess as sp
SR=44100;f=lambda m:440*2**((m-69)/12);T=lambda d:np.arange(int(d*SR))/SR
def fade(x,a=.003,r=.02):
    x=x.copy();n=max(1,int(a*SR));x[:n]*=np.linspace(0,1,n);k=min(len(x),int(r*SR));x[-k:]*=np.linspace(1,0,k);return x
def lp(x,fc,o=6):F=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(F/np.sqrt(1+(w/fc)**o),len(x))
def hp(x,fc,o=6):F=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR)+1e-9;return np.fft.irfft(F/np.sqrt(1+(fc/w)**o),len(x))
def saw(m,d,det=(.994,1,1.006),h=16):t=T(d);return sum(np.sin(2*np.pi*f(m)*c*k*t+k*c)/k for c in det for k in range(1,h) if f(m)*k<11000)
def sq(m,d,h=15):t=T(d);return sum(np.sin(2*np.pi*f(m)*k*t)/k for k in range(1,h,2) if f(m)*k<12000)
_n={}
def inst(k,m,d):
    q=(k,m,round(d,3))
    if q in _n:return _n[q]
    t=T(d);w=2*np.pi*f(m)*t
    if k=='pad':x=fade(lp(saw(m,d),1400),.15,.25)*.05
    elif k=='air':x=fade((np.sin(w)+.4*np.sin(2*w+1)+.2*np.sin(3.01*w))*(.8+.2*np.sin(2*np.pi*3*t)),.3,.5)*.09
    elif k=='stab':x=fade(lp(saw(m,d),3800)*np.exp(-t*5),.003,.05)*.13
    elif k=='piano':x=fade(sum(np.sin(w*h*(1+.0004*h*h))*np.exp(-t*(2.2+1.1*h))/h**1.25 for h in range(1,9)),.002,.06)*.26
    elif k=='bass':x=fade(np.tanh(1.6*(np.sin(w)+.35*np.sin(2*w)))*np.exp(-t*2.2),.004,.04)*.42
    elif k=='sub':x=fade(np.tanh(2.2*np.sin(w))*np.exp(-t*1.1),.006,.06)*.42
    elif k=='reese':x=fade(lp(saw(m,d,(.985,1.0,1.013)),900)*(.8+.2*np.sin(2*np.pi*2*t)),.01,.05)*.16
    elif k=='slap':x=fade(np.tanh(2.4*(np.sin(w)+.5*np.sin(2*w)*np.exp(-t*14)+.4*np.sin(5*w)*np.exp(-t*40)))*np.exp(-t*5.5),.001,.03)*.4
    elif k=='san':x=fade(sum(np.sin(w*h*(1+.0003*h*h)+h)*np.exp(-t*(3.2+1.5*h))/h**.9 for h in range(1,10)),.001,.05)*.26
    elif k=='tumbi':x=fade(sum(np.sin(w*h+h*h)*np.exp(-t*(6+1.2*h))/h**.55 for h in range(1,14) if f(m)*h<12000),.001,.03)*.2
    elif k=='pluck':x=fade(lp(saw(m,d),5200)*np.exp(-t*9),.001,.03)*.17
    elif k=='mar':x=fade((np.sin(w)*np.exp(-t*7)+.5*np.sin(3.93*w)*np.exp(-t*22)+.15*np.sin(9.2*w)*np.exp(-t*50)),.001,.04)*.36
    elif k=='chip':x=fade(sq(m,d)*np.exp(-t*3.2),.002,.02)*.13
    elif k=='bell':x=fade(sum(a*np.sin(w*r)*np.exp(-t*c) for r,a,c in((1,1,2.2),(2.76,.45,4),(5.4,.22,7),(8.9,.1,11))),.001,.1)*.18
    elif k=='lead':
        v=1+.004*np.sin(2*np.pi*5.4*t)*np.minimum(1,t*4);p=2*np.pi*np.cumsum(f(m)*v)/SR;x=fade((np.sin(p)+.3*np.sin(2*p)+.14*np.sin(3*p))*np.exp(-t*.9),.02,.08)*.19
    _n[q]=x;return x
_d={}
def drum(k):
    if k in _d:return _d[k]
    r=np.random.default_rng(3);g=lambda n:r.standard_normal(n)
    if k=='K':t=T(.36);x=np.tanh(1.5*np.sin(2*np.pi*(47*t+8.5*(1-np.exp(-t*30))))*np.exp(-t*9.5))*.95
    if k=='8':t=T(.9);x=np.tanh(1.9*np.sin(2*np.pi*(43*t+6*(1-np.exp(-t*26))))*np.exp(-t*3.6))*.85
    if k=='C':t=T(.26);e=sum(np.exp(-np.maximum(0,t-o)*(60 if o<.02 else 18))*(t>=o) for o in(0,.011,.022));x=hp(g(len(t)),900)*e*.17+np.sin(2*np.pi*205*t)*np.exp(-t*34)*.16
    if k=='S':t=T(.24);x=(np.sin(2*np.pi*188*t)+.6*np.sin(2*np.pi*331*t))*np.exp(-t*26)*.3+hp(g(len(t)),1500)*np.exp(-t*19)*.22
    if k=='R':t=T(.06);x=(np.sin(2*np.pi*1720*t)+.5*np.sin(2*np.pi*2310*t))*np.exp(-t*90)*.3
    if k=='H':t=T(.055);x=hp(g(len(t)),7000)*np.exp(-t*80)*.28
    if k=='O':t=T(.24);x=hp(g(len(t)),6500)*np.exp(-t*15)*.17
    if k=='P':t=T(.09);x=hp(g(len(t)),4200)*np.sin(np.pi*np.minimum(1,t/.09))**2*.13
    if k=='N':t=T(.3);x=(np.sin(2*np.pi*392*t)+.45*np.sin(2*np.pi*790*t)+.25*np.sin(2*np.pi*1190*t))*np.exp(-t*17)*.26+hp(g(len(t)),2000)*np.exp(-t*160)*.12
    if k=='G':t=T(.42);x=np.sin(2*np.pi*(86*t+5*(1-np.exp(-t*8))))*np.exp(-t*7)*.5
    if k=='D':t=T(.4);x=np.tanh(1.6*np.sin(2*np.pi*(70*t+7*(1-np.exp(-t*22))))*np.exp(-t*8))*.7+hp(g(len(t)),1200)*np.exp(-t*90)*.12
    if k=='T':t=T(.16);x=(np.sin(2*np.pi*318*t)+.6*np.sin(2*np.pi*512*t)+.3*np.sin(2*np.pi*905*t))*np.exp(-t*30)*.36+hp(g(len(t)),2500)*np.exp(-t*110)*.14
    if k=='X':t=T(2.4);x=hp(g(len(t)),3000)*np.exp(-t*2.1)*.2
    if k=='B':t=T(1.5);x=np.tanh(1.4*np.sin(2*np.pi*(34*t+9*(1-np.exp(-t*12))))*np.exp(-t*2.6))*.95+lp(g(len(t)),420)*np.exp(-t*7)*.5
    _d[k]=fade(x,.0005,.02);return _d[k]
MIN,MAJ=(0,3,7),(0,4,7)
c=lambda r,q=MIN:(r,tuple(r+i for i in q))
# name, bpm, chords (one per 4 beats), drums (16 steps a bar), bass steps, chord sound + steps, riff sound + (step in 2 bars, note), extra
TR=[
 dict(bpm=124,ch=[c(57),c(53,MAJ),c(60,MAJ),c(55,MAJ)],dr=dict(K='x...x...x...x...',C='....x.......x...',H='x.xxx.xxx.xxx.xx',O='..x...x...x...x.'),bass=('bass',[0,3,6,8,11,14]),st=('stab',[0,3,6,10,13]),riff=('pluck',[(0,76),(3,74),(6,72),(8,74),(11,76),(14,79),(16,77),(19,76),(22,72),(24,69),(28,72)])),
 dict(bpm=112,ch=[c(50),c(50),c(48,MAJ),c(50)],dr=dict(N='x..x..x...x.x.x.',G='x.....x...x...x.',C='....x.......x...',K='x.......x.x.....',H='..x...x...x...x.'),bass=('sub',[0,6,10]),st=('pad',[0]),riff=('san',[(0,74),(2,75),(4,78),(6,79),(8,81),(12,79),(14,78),(16,75),(18,74),(20,75),(22,78),(24,74),(28,69)])),
 dict(bpm=132,ch=[c(52),c(48,MAJ),c(45),c(47)],dr={'8':'x......x..x.....','S':'........x.......','H':'x.x.x.x.x.xxx.x.','R':'...x......x....x'},bass=('sub',[0,7,10]),st=('stab',[0,8]),riff=('bell',[(0,76),(3,79),(6,83),(12,81),(16,79),(19,78),(22,76),(28,71)])),
 dict(bpm=110,ch=[c(53,(0,4,7,11)),c(52,(0,3,7,10)),c(50,(0,3,7,10)),c(48,(0,4,7,11))],dr=dict(K='x.....x...x.....',S='....x.......x...',H='x.x.x.x.x.x.x.x.',P='..x...x...x...x.'),bass=('bass',[0,6,10]),st=('piano',[0,7,10]),riff=('mar',[(4,76),(6,79),(10,77),(14,76),(20,74),(22,76),(26,72),(30,71)])),
 dict(bpm=118,ch=[c(57),c(60,MAJ),c(55,MAJ),c(53,MAJ)],dr=dict(K='x...x...x...x...',S='....x.......x...',H='..x...x...x...x.'),bass=('bass',list(range(0,16,2))),st=('pad',[0]),riff=('lead',[(0,76),(6,79),(8,81),(14,79),(16,76),(22,74),(24,72),(28,74)]),arp='pluck'),
 dict(bpm=122,ch=[c(48,MAJ),c(55,MAJ),c(57),c(53,MAJ)],dr=dict(K='x...x...x...x...',C='....x.......x...',O='..x...x...x...x.',P='x.xxx.xxx.xxx.xx'),bass=('slap',[2,5,8,10,14]),st=('piano',[0,3,6,10,12]),riff=('pluck',[(0,79),(2,79),(6,76),(8,74),(12,76),(16,79),(18,81),(22,79),(24,76),(28,72)])),
 dict(bpm=128,ch=[c(48,MAJ),c(57),c(53,MAJ),c(55,MAJ)],dr=dict(K='x...x...x...x...',S='....x.......x..x',H='x.x.x.x.x.x.x.x.'),bass=('chip',[0,2,4,6,8,10,12,14]),st=('stab',[0,6,12]),riff=('chip',[(0,84),(2,79),(4,76),(6,79),(8,84),(10,88),(12,86),(16,84),(18,81),(20,77),(22,81),(24,83),(26,86),(28,91)])),
 dict(bpm=116,ch=[c(50),c(50),c(55),c(57,MAJ)],dr=dict(D='x..x..x.x..x..x.',T='..x..x..x.x..x.x',C='....x.......x...',H='x.x.x.x.x.x.x.x.'),bass=('sub',[0,6,8,14]),st=('stab',[0,8]),riff=('tumbi',[(0,74),(1,74),(3,77),(4,76),(6,74),(8,72),(10,74),(12,69),(14,72),(16,74),(17,74),(19,77),(20,79),(22,77),(24,76),(26,74),(28,72),(30,69)])),
 dict(bpm=110,ch=[c(50,(0,7,12,15)),c(46,(0,7,12,16)),c(53,(0,7,12,16)),c(48,(0,7,12,16))],dr=dict(K='x.......x.......',P='....x.......x...',H='......x.......x.'),bass=('sub',[0,8]),st=('air',[0]),riff=('bell',[(0,74),(6,81),(12,77),(16,76),(22,82),(28,79)]),arp='mar'),
 dict(bpm=128,ch=[c(52),c(52),c(48,MAJ),c(50,MAJ)],dr=dict(K='x.....x...x.....',S='....x..x.x..x...',H='x.xxx.x.x.xxx.x.',O='......x.......x.'),bass=('reese',[0,6,10]),st=('stab',[3,11]),riff=('pluck',[(0,76),(2,79),(5,81),(8,83),(12,81),(16,79),(18,76),(21,74),(24,76),(28,71)])),
 dict(bpm=114,ch=[c(52,(0,3,7,10)),c(57,(0,4,7,10)),c(52,(0,3,7,10)),c(50,(0,4,7,10))],dr=dict(K='x..x....x.x.....',S='....x.......x...',H='x.x.x.xxx.x.x.x.',C='............x...'),bass=('slap',[0,2,3,6,8,11,13,14]),st=('stab',[2,5,10,13]),riff=('piano',[(0,76),(3,79),(5,78),(8,76),(12,74),(16,76),(19,79),(22,83),(24,81),(28,79)])),
 dict(bpm=112,ch=[c(57),c(53,MAJ),c(48,MAJ),c(55,MAJ)],dr=dict(K='x...x...x...x...',S='...x..x....x..x.',H='x.x.x.x.x.x.x.x.',R='..x...x...x...x.'),bass=('sub',[0,3,8,11]),st=('pluck',[0,3,6,10]),riff=('mar',[(0,81),(3,79),(6,76),(8,79),(11,81),(14,84),(16,81),(19,77),(22,76),(24,72),(28,76)])),
]
def make(n):
    q=TR[n];B=60/q['bpm'];L=int(25*B*SR);rng=np.random.default_rng(100+n);bus={k:np.zeros((L+4*SR,2)) for k in('drum','bass','chord','mel','fx')}
    def put(b,x,at,v=1.,pan=0.):
        i=int(round(at*SR));m=min(len(x),L+4*SR-i)
        if m>0 and i>=0:bus[b][i:i+m,0]+=x[:m]*v*(1-max(0,pan));bus[b][i:i+m,1]+=x[:m]*v*(1+min(0,pan))
    pan={'H':-.25,'O':.2,'N':.3,'G':-.2,'T':.25,'R':.35,'P':-.35}
    for s in range(22*4):
        b=s/4;t=b*B;bar=int(b//4);i=s%16;intro=b<4;root,ch=q['ch'][bar%4];sw=B/4*.12 if n in(3,10) and s%2 else 0
        for k,p in q['dr'].items():
            if p[i]=='x' and not(intro and k in'CSO' and b<2):put('drum',drum(k),t+sw,(1. if i%4==0 else .82)*(.85 if intro else 1),pan.get(k,0))
        if b>=1 and i in q['bass'][1]:
            r=root-24 if root>=52 else root-12;r=r+12 if r<28 else r;put('bass',inst(q['bass'][0],r+(12 if i%8==6 and n in(0,4,6) else 0),B*(1.6 if q['bass'][0] in('sub','reese') else .6)),t+sw,1.)
        if i in q['st'][1]:
            k=q['st'][0];d=4*B if k in('pad','air') else .5 if k!='piano' else 1.2
            for j,m in enumerate(ch):put('chord',inst(k,m+(12 if m<55 else 0),d),t+sw,(1.7 if k=='pad' else 1.2 if k=='air' else .85)*(1. if not intro else .8),(j-1)*.25)
        if q.get('arp') and not intro:m=ch[(0,1,2,1)[s%4]%len(ch)]+(24 if s%8>=4 else 12);put('mel',inst(q['arp'],m,.3),t,.32,.45*(-1)**s)
        for st,m in q['riff'][1]:
            if s%32==st and (not intro or st<16):put('mel',inst(q['riff'][0],m,B*1.1 if q['riff'][0]!='lead' else B*1.4),t+sw,1.,.12);put('mel',inst(q['riff'][0],m,B),t+sw+B*.75,.22,-.5)
    for cut in(4,10,16):
        put('drum',drum('B'),cut*B,.55);put('drum',drum('X'),cut*B,.62,.1)
        for i in range(4):put('drum',drum('S' if n!=1 else 'N'),(cut-1)*B+i*B/4,.18+.11*i)
    root,ch=q['ch'][0];t=22*B;put('drum',drum('B'),t,.9);put('drum',drum('X'),t,.95)
    for j,m in enumerate(ch):put('chord',inst('stab',m+12,2.5*B),t,1.,(j-1)*.3);put('chord',inst('pad',m+12,2.9*B),t,1.6,(1-j)*.3)
    put('bass',inst('sub',root-24 if root>=52 else root-12,2.5*B),t,.9)
    for i,m in enumerate((ch[0]+24,ch[1]+24,ch[2]+24,ch[0]+36)):put('mel',inst(q['riff'][0] if q['riff'][0]!='lead' else 'san',m,1.4),t+i*B/4,.9,(-1)**i*.3)
    def riser(t1,d,v):
        u=T(d)/d;x=rng.standard_normal(len(u));y=np.zeros_like(x);N=1024;w=np.hanning(N)
        for i in range(0,len(x)-N,N//2):F=np.fft.rfft(x[i:i+N]*w);fr=np.fft.rfftfreq(N,1/SR);cc=500*(14**(i/len(x)));y[i:i+N]+=np.fft.irfft(F*np.exp(-(np.log((fr+1)/cc)/.45)**2),N)
        put('fx',fade(y*u**2,.01,.012)*v,t1-d)
    for cut in(4,10,16,22):riser(cut*B,1.5*B,.5)
    kick=np.zeros(L+4*SR)
    if n!=1:
        for i in range(22):k=int(i*B*SR);m=int(.3*SR);kick[k:k+m]=np.maximum(kick[k:k+m],np.exp(-np.arange(m)/SR*11))
    s=(1-.45*kick)[:,None];m=bus['drum']*.85+bus['bass']*s*.8+bus['chord']*s*1.05+bus['mel']*(1-.2*kick)[:,None]*1.+bus['fx'];w=bus['mel']*.5+bus['chord']*.25
    for d,g in((.0271,.2),(.0433,.16),(.0797,.13),(.1213,.1),(B*.75,.12)):z=int(d*SR);m[z:]+=w[:-z,::-1]*g
    m=m[:L];m=np.tanh(m/np.percentile(abs(m),99.7)*1.05)*.8;k=int(.45*SR);m[-k:]*=np.linspace(1,0,k)[:,None]**1.4
    raw=f'music/r{n}.wav';h=wave.open(raw,'wb');h.setnchannels(2);h.setsampwidth(2);h.setframerate(SR);h.writeframes((m*32767).astype('<i2').tobytes());h.close()
    j=json.loads(re.search(r'\{[^{}]*\}',sp.run(['ffmpeg','-hide_banner','-i',raw,'-af','loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr).group())
    gain=-15-float(j['input_i']);sp.run(['ffmpeg','-v','error','-y','-i',raw,'-af',f'volume={gain}dB,alimiter=limit=0.82:level=false','-ar','44100',f'music/m{n}.wav'],check=True);print(n,q['bpm'],'loudness in',j['input_i'],'gain %.1f'%gain,'%.2fs'%(25*B))
a=int(sys.argv[1]);b=int(sys.argv[2])
for n in range(a,b):make(n)
if a==0:json.dump({f'm{i}':{'bpm':q['bpm']} for i,q in enumerate(TR)},open('music/meta.json','w'))
