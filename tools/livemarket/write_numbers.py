import numpy as np, json, names
from fit import *
w=json.load(open('w_coin.json')); c=json.load(open('chosen.json')); D=np.array(w['down']); U=np.array(w['up']); cutoff=day(2026,11,1); out={}
def test(A,who):
    te=A[A[:,S+5]>=cutoff]; X=te[:,:S].astype(np.float64); d=te[:,S]<=60; u=te[:,S+1]<=60; p=prob(X,D); q=prob(X,U); print(who,'AUC fall',round(auc(d,p),4),'rise',round(auc(u,q),4),'said',round(p.mean(),4),'was',round(d.mean(),4),'rows',len(te),'names',len(np.unique(te[:,S+6]))); return te,p,d,q,u
A=load('coin',3); T=load('token',2); E=load('extra',2)
a=test(A,'60 coins, later months'); t=test(T,'share tokens, never seen'); e=test(E,'30 coins, never seen')
P=np.concatenate([a[1],t[1],e[1]]); Y=np.concatenate([a[2],t[2],e[2]]); print('all together AUC',round(auc(Y,P),4),len(P))
tab=[[int(k),int(k+10),int(m.sum()),round(float(P[m].mean()*100),1),round(float(Y[m].mean()*100),1)] for k in range(0,100,10) for m in [(P>=k/100)&(P<(k+10)/100)] if m.sum()]
print(*tab,sep='\n')
# the ten highest and the ten lowest of all coins, every quarter of an hour
X=np.concatenate([a[0],e[0]]); PP=np.concatenate([a[1],e[1]]); YY=np.concatenate([a[2],e[2]]); it=X[:,S+5].astype(int); o=np.lexsort((-PP,it)); it=it[o]; Z=YY[o]; st=np.flatnonzero(np.r_[True,it[1:]!=it[:-1]]); en=np.r_[st[1:],len(it)]; ok=(en-st)>=60
ten=dict(high=round(float(np.mean([Z[x:x+10].mean() for x in st[ok]])*100),1),low=round(float(np.mean([Z[y-10:y].mean() for y in en[ok]])*100),1),all=round(float(Z.mean()*100),1),times=int(ok.sum())); print(ten)
side=w['side_test']; mean=[round(float(v),4) for v in A[A[:,S+5]<cutoff-60][:,:S].mean(0)]
past=json.load(open('past_coin.json')); keep={'any':'all','dip':'drop5_3','hop':'jump5_3','fall':'drop5_4','bigfall':'drop5_5.9','jump':'jump5_4','bigjump':'jump5_5.9','high':'high1','low':'low1','top':'top','bottom':'bottom','busy':'busy8'}
pk={k:[past[v]['n'],past[v]['60'][0],past[v]['60'][1],past[v]['1440'][0],past[v]['1440'][1],past[v]['fell1'],past[v]['rose1']] for k,v in keep.items()}
r=lambda x:json.dumps(x,separators=(',',':'),ensure_ascii=False)
j=f'''// Made by tools/livemarket/write_numbers.py. Weights learnt from one-minute prices of December 2025 to October 2026, tested on
// 1 November to 24 December 2026, which the formula had never seen. Source of the past prices: Binance Vision
// (https://data.binance.vision, CC BY-NC-SA 4.0); these numbers are shared under the same licence.
export const DOWN = {r(w['down'])};
export const UP = {r(w['up'])};
export const SIDE = {r(w['side'])};
export const USUAL = {r(mean)};
// from %, to %, how often, what the formula said on average, how often the price really fell 1% or more within the hour
export const CHECK = {r(tab)};
export const TEST = {r(dict(moments=len(P),names=int(len(np.unique(a[0][:,S+6]))+len(np.unique(t[0][:,S+6]))+len(np.unique(e[0][:,S+6]))),unseen=int(len(np.unique(t[0][:,S+6]))+len(np.unique(e[0][:,S+6]))),auc=round(auc(Y,P),3),ten=ten,side=side['right'],sidesure=side['surest'],sides=side['n']))};
// what came after such moments in a year of 63 coins: how many moments, then of 100: higher and lower an hour later, higher and lower a day later, fell 1% within the hour, rose 1% within the hour
export const AFTER = {r(pk)};
export const COINS = {r([[a,b] for a,b in names.coin])};
export const GOLD = {r([[a,b] for a,b in names.gold])};
export const SHARES = {r([[a,b] for a,b in names.share])};
'''
open('../../js/livemarket/numbers.js','w').write(j); print(len(j),'bytes')
