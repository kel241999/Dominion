import numpy as np,glob,json
rows=[l.strip().split(',') for f in ['test/sampa.csv','test/sampb.csv','test/sampqa.csv','test/sampqb.csv'] for l in open(f) if l.strip()]
def fit(X,y,l2=1e-2,it=60):
    w=np.zeros(X.shape[1])
    for _ in range(it):
        p=1/(1+np.exp(-X@w));g=X.T@(p-y)+l2*w;H=(X*(p*(1-p))[:,None]).T@X+l2*np.eye(len(w));w-=np.linalg.solve(H,g)
    return w
out={}
for ty in ['city','fort','conq','field','skir','conv']:
    A=np.array([[float(x) for x in r[1:]] for r in rows if r[0]==ty]);o,m,rt,n0,n1,p0,p1,res,tech,big,win,t,c0,c1=A.T
    X=np.c_[np.ones(len(o)),np.log(m),np.log(np.maximum(p0,.5)),np.log(np.maximum(p1,.5)),big,res];w=fit(X,win);p=1/(1+np.exp(-X@w))
    out[ty]=[round(float(x),2) for x in w];print(ty,len(o),out[ty],'ll %.3f'%(-(win*np.log(p+1e-9)+(1-win)*np.log(1-p+1e-9)).mean()))
print(json.dumps(out).replace('"','').replace(' ',''))
