# What happened after such moments? One year, one event per name and four hours at most, so one crash is not counted a hundred times.
import numpy as np, json, sys
from fit import load,day,S,W
N=560160; group,parts=sys.argv[1],int(sys.argv[2])
A=load(group,parts); f=lambda n:A[:,'one v60 v240 v1440 v2 z1 z5 z15 z60 z240 a5 a60 far4 far24 place rsi busy buy15 buy60'.split().index(n)]
i=A[:,S+5].astype(int); s=A[:,S+6].astype(int); names=json.load(open('chosen.json'))[group]
names=[x for x in names if x!='ANTBUSDT'] if group=='coin' else names+['ANTBUSDT']*('ANTBUSDT' not in names)
C={k:np.fromfile(f'raw/{names[k]}.f32','<f4').reshape(5,N)[2] for k in np.unique(s)}
def later(m):
    r=np.full(len(A),np.nan,np.float32)
    for k,c in C.items():
        q=s==k; j=i[q]; ok=j+m<N; v=np.full(q.sum(),np.nan,np.float32); v[ok]=c[j[ok]+m]/c[j[ok]]-1; r[q]=v
    return r
L={m:later(m) for m in (15,60,240,1440)}
def first(mask,gap=240):
    k=np.flatnonzero(mask); o=k[np.lexsort((i[k],s[k]))]; keep=[]; last=(-1,-10**9)
    for r in o:
        if s[r]!=last[0] or i[r]-last[1]>=gap: keep.append(r); last=(s[r],i[r])
    return np.array(keep,int)
V=f('v1440'); usual=np.exp(V)*.01-2e-4; r5=np.zeros(len(A)); 
rules={
 'all':np.ones(len(A),bool),
 'drop5_3':f('z5')<=-3,'drop5_4':f('z5')<=-4,'drop5_5.9':f('z5')<=-5.9,'jump5_3':f('z5')>=3,'jump5_4':f('z5')>=4,'jump5_5.9':f('z5')>=5.9,
 'drop60_2':f('z60')<=-2,'drop60_3':f('z60')<=-3,'drop60_4':f('z60')<=-4,'jump60_2':f('z60')>=2,'jump60_3':f('z60')>=3,'jump60_4':f('z60')>=4,
 'high1':f('far24')>=1,'high1.5':f('far24')>=1.5,'high2':f('far24')>=2,'low1':f('far24')<=-1,'low1.5':f('far24')<=-1.5,'low2':f('far24')<=-2,
 'top':f('place')>=.499,'bottom':f('place')<=-.499,'rsi80':f('rsi')>=.3,'rsi20':f('rsi')<=-.3,'busy4':f('busy')>=np.log(4),'busy8':f('busy')>=np.log(8)}
out={}
for n,m in rules.items():
    k=first(m); d={'n':len(k)}
    for h,r in L.items():
        v=r[k]; v=v[~np.isnan(v)]; d[h]=(round(float((v>0).mean()*100),1),round(float((v<0).mean()*100),1),round(float(np.median(v)*100),2))
    lo=A[k,S+3]; hi=A[k,S+4]; d['fell1']=round(float((A[k,S]<=60).mean()*100),1); d['rose1']=round(float((A[k,S+1]<=60).mean()*100),1); out[n]=d
    print(f"{n:10s} n={d['n']:6d} "+' '.join(f'{h}m up {d[h][0]} down {d[h][1]} ({d[h][2]:+})' for h in L)+f" | 1h fell1% {d['fell1']} rose {d['rose1']}")
json.dump(out,open(f'past_{group}.json','w'))
