import numpy as np, glob, os, sys
for f in sorted(glob.glob('raw/*USDT.npz')):
    o=f[:-4]+'.f32'
    if not os.path.exists(o):
        try: a=np.load(f)['a']
        except Exception: continue
        a.astype('<f4').tofile(o)
print(len(glob.glob('raw/*.f32')),'converted')
