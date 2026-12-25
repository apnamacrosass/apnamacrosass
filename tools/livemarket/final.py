import numpy as np, json, sys
from fit import *
which=sys.argv[1]
A=load(which,3 if which=='coin' else 2); X=A[:,:S].astype(np.float64); i=A[:,S+5]; sym=A[:,S+6].astype(int); d=A[:,S]; u=A[:,S+1]; down=d<=60; up=u<=60
cutoff=day(2026,11,1); tr=i<cutoff-60; te=i>=cutoff; print(which,'rows',len(A),'train',tr.sum(),'test',te.sum(),'fell 1% train/test',down[tr].mean().round(3),down[te].mean().round(3))
W0=json.load(open('w_coin.json')) if which!='coin' else None
def rep(y,p,nm):
    base=y.mean(); br=((p-y)**2).mean(); print(nm,'AUC',round(auc(y,p),4),'Brier',round(br,4),'skill',round(1-br/(base*(1-base)),4),'said',round(p.mean(),4),'was',round(base,4)); return dict(auc=round(auc(y,p),4),brier=round(float(br),4),base=round(float(base),4),said=round(float(p.mean()),4),n=int(len(y)))
out={}
if W0: # do the coin weights hold for share tokens?
    for n,y in (('down',down),('up',up)): p=prob(X[te],np.array(W0[n])); rep(y[te],p,'coin weights on tokens '+n); print(table(y[te],p))
for n,y in (('down',down),('up',up)):
    b=fit(X[tr],y[tr],1.); b=np.round(b,4); p=prob(X[te],b); out[n]=[float(v) for v in b]; out[n+'_test']=rep(y[te],p,n); t=table(y[te],p); out[n+'_table']=t; print(*t,sep='\n')
k=(d<=60)|(u<=60); k&=d!=u; first=d<u; b=np.round(fit(X[tr&k],first[tr&k],50.),4); m=te&k; p=prob(X[m],b); y=first[m]; out['side']=[float(v) for v in b]
sure=np.abs(p-.5)>=np.quantile(np.abs(p-.5),.9); q=(p>.5)==y; out['side_test']=dict(n=int(m.sum()),right=round(float(q.mean()*100),1),surest=round(float(q[sure].mean()*100),1),auc=round(auc(y,p),4)); print('side',out['side_test'],'sure from',np.quantile(np.abs(p-.5),.9).round(3))
# is the list of the ten highest risks any good? every quarter of an hour, ten names, how many fell
if which=='coin':
    P=prob(X[te],np.array(out['down'])); it=i[te].astype(int); Y=down[te]; o=np.lexsort((-P,it)); it=it[o]; Y=Y[o]; st=np.flatnonzero(np.r_[True,it[1:]!=it[:-1]]); en=np.r_[st[1:],len(it)]; ok=(en-st)>=40; top=np.mean([Y[a:a+10].mean() for a in st[ok]]); low=np.mean([Y[b-10:b].mean() for b in en[ok]]); print('ten highest fell 1%:',round(top,3),'ten lowest:',round(low,3),'all',round(Y.mean(),3)); out['ten']=dict(high=round(float(top*100),1),low=round(float(low*100),1),all=round(float(Y.mean()*100),1),times=int(ok.sum()))
json.dump(out,open(f'w_{which}.json','w')); 
