import numpy as np,sys,glob
rows=[l.strip().split(',') for f in (sys.argv[1:] or sorted(glob.glob('test/samp?.csv'))) for l in open(f) if l.strip()]
def fit(X,y,l2=1e-2,it=60):
    w=np.zeros(X.shape[1])
    for _ in range(it):
        p=1/(1+np.exp(-X@w));g=X.T@(p-y)+l2*w;H=(X*(p*(1-p))[:,None]).T@X+l2*np.eye(len(w));w-=np.linalg.solve(H,g)
    return w
for ty in ['city','fort','conq','field','skir','conv']:
    R=[r for r in rows if r[0]==ty]
    if len(R)<40: print(ty,len(R));continue
    A=np.array([[float(x) for x in r[1:]] for r in R]);o,m,rt,n0,n1,p0,p1,res,tech,big,win,t,c0,c1=A.T
    names=['1','ln m','ln n0','ln n1','ln p0','ln p1','big','res']
    X=np.c_[np.ones(len(o)),np.log(m),np.log(np.maximum(n0,1)),np.log(np.maximum(n1,1)),np.log(np.maximum(p0,.5)),np.log(np.maximum(p1,.5)),big,res]
    w=fit(X,win);p=1/(1+np.exp(-X@w));ll=-(win*np.log(p+1e-9)+(1-win)*np.log(1-p+1e-9)).mean();base=win.mean();b0=-(base*np.log(base)+(1-base)*np.log(1-base))
    print(ty,len(R),'win%.2f'%base,'ll %.3f vs %.3f'%(ll,b0),'acc %.2f'%(((p>.5)==(win>.5)).mean()));print('   ',' '.join(f'{n}:{v:.2f}' for n,v in zip(names,w)))
    # simple: only m, p0, p1
    X2=np.c_[np.ones(len(o)),np.log(m),np.log(np.maximum(p0,.5)),np.log(np.maximum(p1,.5))];w2=fit(X2,win);p=1/(1+np.exp(-X2@w2));ll=-(win*np.log(p+1e-9)+(1-win)*np.log(1-p+1e-9)).mean();print('    simple 1,m,p0,p1',np.round(w2,2),'ll %.3f acc %.2f'%(ll,((p>.5)==(win>.5)).mean()))
