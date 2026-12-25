# one-minute bars of the chosen pairs, 1 Dec 2025 to 24 Dec 2026, from the official public archive, kept as small arrays
import io, json, os, sys, zipfile, urllib.request, concurrent.futures as cf, numpy as np, datetime as dt
B='https://s3-ap-northeast-1.amazonaws.com/data.binance.vision/data/spot/'
T0=int(dt.datetime(2025,12,1,tzinfo=dt.timezone.utc).timestamp()); T1=int(dt.datetime(2026,12,25,tzinfo=dt.timezone.utc).timestamp()); N=(T1-T0)//60
part,parts=int(sys.argv[1]),int(sys.argv[2])
syms=json.load(open('chosen.json')); syms=[s for g in ('coin','token','other','extra') for s in syms[g]][part::parts]
months=['2025-12']+[f'2026-{m:02d}' for m in range(1,12)]; days=[f'2026-12-{d:02d}' for d in range(1,25)]
def get(u):
    for k in range(3):
        try: return urllib.request.urlopen(u,timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code==404: return None
        except Exception: pass
    return None
def one(s):
    out=f'raw/{s}.npz'
    if os.path.exists(out): return s,'have'
    A=np.full((5,N),np.nan,np.float32); jobs=[('monthly',m) for m in months]+[('daily',d) for d in days]; got=0
    with cf.ThreadPoolExecutor(8) as ex:
        for (kind,m),z in zip(jobs,ex.map(lambda j:get(f'{B}{j[0]}/klines/{s}/1m/{s}-1m-{j[1]}.zip'),jobs)):
            if not z: continue
            zf=zipfile.ZipFile(io.BytesIO(z)); a=np.loadtxt(io.BytesIO(zf.read(zf.namelist()[0])),delimiter=',',usecols=(0,2,3,4,7,10),dtype=np.float64,ndmin=2)
            t=a[:,0]; t=np.where(t>1e14,t/1e6,t/1e3); i=((t-T0)//60).astype(np.int64); ok=(i>=0)&(i<N); A[:,i[ok]]=a[ok,1:].T; got+=ok.sum()
    np.savez(out,a=A); return s,int(got)
for s in syms: print(*one(s),flush=True)
print('done',flush=True)
