import numpy as np,glob,json
rows=[l.strip().split(',') for f in ['test/sampa.csv','test/sampb.csv','test/sampqa.csv','test/sampqb.csv'] for l in open(f) if l.strip()]
GK='country crossroads river coast pass airfield yard downtown bocage delta canyon timber ridge'.split()
def fit(X,y,l2=1e-2,it=60):
    w=np.zeros(X.shape[1])
    for _ in range(it):
        p=1/(1+np.exp(-X@w));g=X.T@(p-y)+l2*w;H=(X*(p*(1-p))[:,None]).T@X+l2*np.eye(len(w));w-=np.linalg.solve(H,g)
    return w
out={};lie={}
for ty in ['city','fort','conq','field','skir','conv']:
    A=np.array([[float(x) for x in r[1:]] for r in rows if r[0]==ty]);o,m,rt,n0,n1,p0,p1,res,tech,big,win,t,c0,c1,gk=A.T
    X=np.c_[np.ones(len(o)),np.log(m),np.log(np.maximum(p0,.5)),np.log(np.maximum(p1,.5)),big,res];w=fit(X,win);p=1/(1+np.exp(-X@w))
    # how much easier (+) or harder (-) each battleground is than the formula says, pulled toward 0 when there are few fights
    g=[((win-p)[gk==k].sum()/((p*(1-p))[gk==k].sum()+4)) for k in range(len(GK))]
    print('      '+' '.join('%s %+.2f(%d)'%(GK[k],g[k],(gk==k).sum()) for k in range(len(GK)) if (gk==k).sum()))
    lie[ty]=[round(float(x),2) for x in g];out[ty]=[round(float(x),2) for x in w];print(ty,len(o),out[ty],'ll %.3f'%(-(win*np.log(p+1e-9)+(1-win)*np.log(1-p+1e-9)).mean()))
print('const FIT='+json.dumps(out).replace('"','').replace(' ','')+';')
print('const LIE='+json.dumps(lie).replace('"','').replace(' ','')+';')
