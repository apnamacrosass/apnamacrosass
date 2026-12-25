import numpy as np, json, sys, datetime as dt
from scipy.optimize import minimize
S=28; W=S+7
NAMES='one v60 v240 v1440 v2 z1 z5 z15 z60 z240 a5 a60 far4 far24 place rsi busy buy15 buy60 sin1 cos1 sin2 cos2 weekend btc5 btc60 btcv wide60'.split()
def load(g,parts): return np.concatenate([np.fromfile(f'table_{g}_{p}.f32','<f4').reshape(-1,W) for p in range(parts)])
def day(y,m,d): return int((dt.datetime(y,m,d,tzinfo=dt.timezone.utc)-dt.datetime(2025,12,1,tzinfo=dt.timezone.utc)).total_seconds()//60)
def auc(y,s):
    o=np.argsort(s,kind='mergesort'); r=np.empty(len(s)); r[o]=np.arange(1,len(s)+1); n1=y.sum(); n0=len(y)-n1; return float((r[y].sum()-n1*(n1+1)/2)/(n1*n0))
def fit(X,y,l2=1.0,w=None):
    mu,sd=X.mean(0),X.std(0); mu[0]=0; sd[0]=1; sd[sd<1e-9]=1; Z=(X-mu)/sd; y=y.astype(np.float64); n=len(y)
    def f(b):
        t=Z@b; p=1/(1+np.exp(-t)); L=np.logaddexp(0,t)-y*t; g=Z.T@(p-y); r=l2*b.copy(); r[0]=0
        return (L.sum()+0.5*l2*(b[1:]**2).sum())/n,(g+r)/n
    b=np.zeros(Z.shape[1]); b[0]=np.log(y.mean()/(1-y.mean())); s=minimize(f,b,jac=True,method='L-BFGS-B',options=dict(maxiter=200)); b=s.x/sd; b[0]=s.x[0]-(s.x[1:]/sd[1:]*mu[1:]).sum(); return b
prob=lambda X,b:1/(1+np.exp(-(X@b)))
def table(y,p,edges=(0,.05,.1,.2,.3,.4,.5,.6,.7,.8,.9,1.0001)):
    out=[]
    for a,z in zip(edges,edges[1:]):
        k=(p>=a)&(p<z)
        if k.sum(): out.append((round(a,2),round(min(z,1),2),int(k.sum()),round(float(p[k].mean()),4),round(float(y[k].mean()),4)))
    return out
if __name__=='__main__':
    A=load('coin',3); X=A[:,:S].astype(np.float64); i=A[:,S+5]; sym=A[:,S+6].astype(int); down=A[:,S]<=60; up=A[:,S+1]<=60; r=A[:,S+2]
    tr=i<day(2026,9,1)-60; va=(i>=day(2026,9,1))&(i<day(2026,11,1)-60); te=i>=day(2026,11,1); hold=sym%5==2; print('rows',len(A),'train',(tr&~hold).sum(),'val',va.sum(),'test',te.sum(),'share down train/val/test',down[tr].mean().round(4),down[va].mean().round(4),down[te].mean().round(4),'up',up[te].mean().round(4))
    for name,y in (('down',down),('up',up)):
        for l2 in (1.,):
            b=fit(X[tr&~hold],y[tr&~hold],l2)
            for nm,k in (('val',va),('test',te),('test, coins never seen',te&hold)):
                p=prob(X[k],b); yy=y[k]; base=yy.mean(); brier=((p-yy)**2).mean(); print(name,l2,nm,'AUC',round(auc(yy,p),4),'Brier',round(brier,4),'skill against the mean',round(1-brier/(base*(1-base)),4),'mean p',round(p.mean(),4),'really',round(base,4))
            vol=X[te][:,1]*.4+X[te][:,2]*.35+X[te][:,3]*.25; print('   only the usual movement: AUC',round(auc(y[te],vol),4))
            for t in table(y[te],prob(X[te],b)): print('   ',t)
            print('   ',' '.join(f'{n}={v:.3f}' for n,v in zip(NAMES,b)))
    # direction: which side is touched first, among hours with a one percent move
    d=A[:,S]; u=A[:,S+1]; any_=(d<=60)|(u<=60); first=d<u; k=any_&(d!=u)
    b=fit(X[tr&k&~hold],first[tr&k&~hold],50.)
    for nm,m in (('train',tr&k&~hold),('val',va&k),('test',te&k)):
        p=prob(X[m],b); y=first[m]; hit=((p>.5)==y).mean(); sure=np.abs(p-.5)>=np.quantile(np.abs(p-.5),.9); print('direction',nm,m.sum(),'AUC',round(auc(y,p),4),'right',round(hit,4),'surest tenth right',round(((p[sure]>.5)==y[sure]).mean(),4),'share that fell first',round(y.mean(),4))
    print('   ',' '.join(f'{n}={v:.3f}' for n,v in zip(NAMES,b)))
