"""Turns the battles from test/fairsample.js into the constants D.fair uses (new/battle.js).
   python3 test/fairfit.py            who wins = power, reserves, relief, strength, city size and battleground"""
import numpy as np, glob, json, sys
GK='country crossroads river coast pass airfield yard downtown bocage delta canyon timber ridge'.split()
rows=[l.strip().split(',') for f in sorted(glob.glob('test/fair-*.csv')) for l in open(f) if l.strip()]
RES,REL=1.7,.7                       # what one reserve squad and one marching unit of power are worth
def fit(X,y,l2=2e-2,it=80):
    w=np.zeros(X.shape[1])
    for _ in range(it):
        p=1/(1+np.exp(-X@w));g=X.T@(p-y)+l2*w;H=(X*(p*(1-p))[:,None]).T@X+l2*np.eye(len(w));w-=np.linalg.solve(H,g)
    return w
def load(ty,who):
    A=np.array([[float(x) for x in r[2:]] for r in rows if r[0]==ty and int(r[1])==who])
    m,p0,p1,r0,r1,l0,l1,big,gk,win,t,odds=A.T
    P0=p0+RES*r0+REL*l0;P1=p1+RES*r1+REL*l1
    return m,P0,P1,big,gk,win,t,odds
if __name__=='__main__':
    out={'you':{},'gen':{}};lie={}
    for ty in ['city','fort','conq','field','skir','conv']:
        g=np.zeros(len(GK));n=np.zeros(len(GK))
        for who,name in ((0,'you'),(1,'gen')):
            m,P0,P1,big,gk,win,t,odds=load(ty,who);X=np.c_[np.ones(len(m)),np.log(m),np.log(P0),np.log(P1),big];w=fit(X,win);p=1/(1+np.exp(-X@w))
            out[name][ty]=[round(float(x),2) for x in w]
            print(ty,name,len(m),out[name][ty],'ll %.3f'%(-(win*np.log(p+1e-9)+(1-win)*np.log(1-p+1e-9)).mean()),'won %.0f%%'%(win.mean()*100),'%.0fs'%t.mean())
            for k in range(len(GK)):q=gk==k;g[k]+=(win-p)[q].sum();n[k]+=(p*(1-p))[q].sum()
        lie[ty]=[round(float(a/(b+8)),2) for a,b in zip(g,n)];print('   ground',' '.join('%s %+.2f'%z for z in zip(GK,lie[ty])))
    f=lambda o:json.dumps(o).replace('"','').replace(' ','')
    print('const FAIR='+f(out)+';\nconst LIE='+f(lie)+';')
