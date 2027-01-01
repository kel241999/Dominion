/* ==== inside2030.js ==== The battlefield's houses, seen (2030). Every house that somebody is in, or that has been hit, gets
   its own open copy: soldiers go through the door, up the stairs and to the windows, the roof lifts off where your
   squad is, and walls, floors and roofs come down where shells land. Reads the battle, never changes it. */
(function(D){'use strict';
const G3=D.G3,K=D.K3,H=D.H2030,L3=D.L3,C=D.clamp,Sc=D.Scene3;if(!G3||!H||!L3||!Sc)return;
const S=Sc.prototype,TAU=Math.PI*2,hyp=Math.hypot,R=Math.random,rr=(a,b)=>a+(b-a)*R(),mix=D.lerp,{sm}=L3,MS=4.7,hsh=H.hsh,GR=34;
const wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI},ease=(a,b,k)=>a+(b-a)*k,rgb=c=>[c>>16&255,c>>8&255,c&255];
const pen=new H.Pen(30000);
/* ---------- one mesh of our own on the graphics card ---------- */
function kit(){const gl=G3.gl,o={b:gl.createBuffer(),ib:gl.createBuffer(),va:gl.createVertexArray(),n:0};gl.bindVertexArray(o.va);gl.bindBuffer(gl.ARRAY_BUFFER,o.b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);gl.bindVertexArray(null);return o}
function load(o,u,i,ni,nv,dyn){const gl=G3.gl;gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,o.b);gl.bufferData(gl.ARRAY_BUFFER,u.subarray(0,nv*20),dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);o.big=nv>65535;gl.bindVertexArray(o.va);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,o.ib);const q=i.subarray(0,ni);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,o.big?q:Uint16Array.from(q),gl.STATIC_DRAW);gl.bindVertexArray(null);o.n=ni;return o}
function toss(o){if(!o||!G3.ok())return;const gl=G3.gl;gl.deleteBuffer(o.b);gl.deleteBuffer(o.ib);gl.deleteVertexArray(o.va)}
/* a: 1 stands in the light of the field, .996 is seen with its roof off. top and low: only what lies between them is drawn */
function put(o,h,a,burnt,top,low){if(!o||!o.n)return;const gl=G3.gl,e=h.e,[sx,sy,sz]=e.s,ca=h.ca,sa=h.sa;gl.bindVertexArray(o.va);gl.vertexAttrib4f(3,ca*sx,0,-sa*sz,e.x);gl.vertexAttrib4f(4,0,sy,0,e.y);gl.vertexAttrib4f(5,sa*sx,0,ca*sz,e.z);gl.vertexAttrib4f(6,.784,.784,.784,a);gl.vertexAttrib4f(7,burnt,top,h.seed,low);gl.drawElements(gl.TRIANGLES,o.n,o.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);G3.calls++;G3.tris+=o.n/3}
const glue=(p,q)=>{p.need(q.nv,q.ni);p.u.set(q.u,p.nv*20);const o=p.nv,I=p.i;for(let k=0;k<q.ni;k++)I[p.ni+k]=q.i[k]+o;p.nv+=q.nv;p.ni+=q.ni};
/* ================= pieces on their way down ================= */
class Fall{
  constructor(o,src,mode,hit){const P=o.P,p=src.pen,n=p.nv;this.o=o;this.t=0;this.nv=n;this.ni=p.ni;this.L=src.L;this.src=new Float32Array(p.b.slice(0,n*20));this.sn=new Int8Array(this.src.buffer);this.u=new Uint8Array(this.src.buffer.slice(0));this.f=new Float32Array(this.u.buffer);this.nn=new Int8Array(this.u.buffer);this.i=p.i.slice(0,p.ni);this.thud=0;this.cascade=mode!=='hit'&&!o.sc.low&&!o.sc.lite&&!o.sc.v.still&&!D.display.reduced;const all=mode==='all',max=all?1e9:mode==='top'?90:o.sc.low?20:44,keep=max/src.L.length,RR=Math.hypot(P.a,P.b),mh=all?1.5+P.n*1.05:0;
    for(const q of this.L){q.hide=!all&&R()>keep;const up=q.kind==='wall',nx=q.nx||0,nz=q.nz||0;let vx,vz,vy,y1;
      const under=y=>{/* the floor it would land on, if it stays inside */let f=Math.floor((y-P.F[0]-.6)/P.H);f=C(f,0,P.n-1);return P.F[f]+rr(.2,.7)};
      if(mode==='hit'){const out=up&&R()<.68,v=out?rr(8,24):-rr(3,9);vx=up?nx*v+rr(-6,6):rr(-5,5);vz=up?nz*v+rr(-6,6):rr(-5,5);vy=rr(-1,out?15:5);if(hit&&!out){vx+=(q.x-hit[0])*1.1;vz+=(q.z-hit[2])*1.1}y1=out?rr(-.5,.1):under(q.y)}
      else{const k=all?1:.8;vx=up?nx*rr(.6,8)*k+rr(-2,2):rr(-2.4,2.4);vz=up?nz*rr(.6,8)*k+rr(-2,2):rr(-2.4,2.4);vy=rr(-3,2.5);if(hit){vx+=(q.x-hit[0])*.12;vz+=(q.z-hit[2])*.12}y1=0}
      // Let structural failure travel out from the damaged bay. Floors
      // release in sequence and roof panels trail the walls underneath.
      const floor=C(Math.floor((q.y-P.F[0]+.3)/P.H),0,P.n);
      const dist=hit?Math.hypot(q.x-hit[0],q.z-hit[2]):Math.hypot(q.x,q.z);
      q.g=GR;q.t0=mode==='hit'?rr(0,.05):this.cascade?
       Math.min(.48,dist*.013)+floor*.105+(q.kind==='roof'?.13:up?0:.055)+rr(0,.055):rr(0,.15);
      if(this.cascade&&up&&hit){
       const push=Math.max(0,1-dist/RR)*5;
       vx+=nx*push;vz+=nz*push
      }
      const land=y=>(vy+Math.sqrt(Math.max(0,vy*vy+2*GR*Math.max(.01,q.y-y))))/GR;if(all||mode==='top'){const T=land(1),X=q.x+vx*T,Z=q.z+vz*T,in_=Math.abs(X)<P.a-.5&&Math.abs(Z)<P.b-.5;y1=all?Math.max(.1,P.y0+mh*(1-Math.hypot(X,Z)/RR*1.15)*rr(.3,1)):in_?(o.e.h.fl>0&&P.n>1&&q.y>P.F[o.e.h.fl]?P.F[Math.min(o.e.h.fl,P.n)]+rr(.2,1.2):under(q.y)):rr(-.4,.2)}
      q.T=Math.max(.05,land(y1));q.vx=vx;q.vz=vz;q.vy=vy;
      q.impact=Math.max(0,GR*q.T-vy);
      // One low restitution bounce followed by a short friction-limited slide.
      q.settle=this.cascade?Math.min(.31,q.impact*(up?.009:.005)):0;
      /* walls go over outward, floors and roofs come down nearly flat */let ax,az,ang;if(up){const s=mode==='hit'?(R()<.5?-1:1):1;ax=nz*s;az=-nx*s;ang=mode==='hit'?rr(.8,4.4):rr(1.05,1.9)}else{const a=R()*TAU;ax=Math.cos(a);az=Math.sin(a);ang=q.kind==='roof'?rr(-.8,.8):rr(-.42,.42);if(mode==='hit')ang*=3}q.ax=ax;q.az=az;q.ay=mode==='hit'?rr(-.6,.6):rr(-.12,.12);const l=Math.hypot(q.ax,q.ay,q.az)||1;q.ax/=l;q.ay/=l;q.az/=l;q.ang=ang}
    this.m=load(kit(),this.u,this.i,this.ni,n,1)}
  step(dt){this.t+=dt;const t=this.t,A=this.src,F=this.f,N0=this.sn,N1=this.nn,o=this.o;let live=0,moved=0;for(const q of this.L){
      if(q.done)continue;
      const age=t-q.t0;
      if(age<0&&!q.hide){live++;continue}
      const s=q.hide?1:C(age/q.T,0,1),tt=s*q.T;
      const after=q.hide?0:C(age-q.T,0,q.settle);
      const slide=q.settle?after*(1-.5*after/q.settle)*.44:0;
      const rebound=.5*q.g*after*(q.settle-after);
      moved=1;
      if(!q.hide&&age<q.T+q.settle)live++;else q.done=1;
      const x=q.x+q.vx*(tt+slide),z=q.z+q.vz*(tt+slide),
        y=q.hide?-900:q.y+q.vy*tt-.5*q.g*tt*tt+rebound,
        a=q.ang*(Math.pow(s,1.3)+.08*rebound),c=Math.cos(a),d=Math.sin(a),k=1-c,X=q.ax,Y=q.ay,Z=q.az,
        a0=c+X*X*k,a1=X*Y*k-Z*d,a2=X*Z*k+Y*d,b0=Y*X*k+Z*d,b1=c+Y*Y*k,b2=Y*Z*k-X*d,c0=Z*X*k-Y*d,c1=Z*Y*k+X*d,c2=c+Z*Z*k;
      for(let v=q.v0;v<q.v1;v++){const i=v*5,j=v*20+12,p=A[i]-q.x,r=A[i+1]-q.y,w=A[i+2]-q.z;F[i]=a0*p+a1*r+a2*w+x;F[i+1]=b0*p+b1*r+b2*w+y;F[i+2]=c0*p+c1*r+c2*w+z;const n=N0[j],m=N0[j+1],l=N0[j+2];N1[j]=a0*n+a1*m+a2*l;N1[j+1]=b0*n+b1*m+b2*l;N1[j+2]=c0*n+c1*m+c2*l}
      if(s>=1&&!q.hide&&!q.landed){
       q.landed=true;
       if(this.thud<14&&q.impact>8){
        this.thud++;
        const [X,Y,Z]=o.toW(x,y,z);
        o.puff(X,Y+.5,Z,rr(3,6),rr(2,7),.4);
        if(this.cascade&&this.thud<=8){
         const dir=o.face(q.nx??q.vx,q.nz??q.vz);
         o.sc.fx.slabImpact(X,Y,Z,Math.cos(dir),Math.sin(dir),q.impact,o.dust,q.kind==='wall')
        }
       }
      }
    }
    if(moved){const gl=G3.gl;gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,this.m.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.u)}return live>0}
}
/* ================= one house ================= */
class House{
  constructor(sc,e,i){this.sc=sc;this.e=e;this.i=i;this.P=e.plan;this.W=null;this.rooms=null;this.m=this.c=null;this.cut=-1;this.k=0;this.hp=e.h[6];this.nick=0;this.falls=[];this.rub=[];this.old=1;this.used=new Map();this.sp=[];this.ca=Math.cos(e.a);this.sa=Math.sin(e.a);const l=sc.st.solid.L.get(e.ms[0]);this.seed=l?l.a[e.idx[0]*17+15]:.3;const w=rgb(this.P.wall[0]),q=rgb(this.P.core[0]);this.dust=w.map((v,j)=>C((v+q[j])/2*.86+22,0,235)|0)}
  toW(x,y,z){const e=this.e,s=e.s;return[e.x+this.ca*x*s[0]-this.sa*z*s[2],e.y+y*s[1],e.z+this.sa*x*s[0]+this.ca*z*s[2]]}
  toL(X,Y,Z){const e=this.e,s=e.s,dx=X-e.x,dz=Z-e.z;return[(this.ca*dx+this.sa*dz)/s[0],(Y-e.y)/s[1],(this.ca*dz-this.sa*dx)/s[2]]}
  face(nx,nz){return Math.atan2(this.sa*nx+this.ca*nz,this.ca*nx-this.sa*nz)}
  open(){if(this.W)return;this.rooms=H.rooms(this.P,this.i);this.W=new H.Wear(this.P,this.rooms);this.W.seed=this.i*7+3;this.sc.live.add(this);this.dirty=1}
  puff(x,y,z,r,up,al=.6,wait=0){const c=this.dust,f=this.sc.fx;f.put(x,y,z,rr(-7,7),up,rr(-7,7),r*.45,r*rr(.9,1.5),rr(1.1,2.6),[...c,al],[Math.min(255,c[0]+16),Math.min(255,c[1]+16),Math.min(255,c[2]+16),0],R()*4|0,0,{drag:1.7,soft:3,vr:rr(-.5,.5),in:.06,wait})}
  /* the shared copy steps aside once this one is ready */
  build(){const P=this.P,W=this.W;pen.nv=pen.ni=0;pen.T=null;if(this.dirty){this.dirty=0;H.draw(pen,P,W,{rooms:this.rooms,ruin:this.gone?1:0});for(const q of this.rub)glue(pen,q);this.m=load(this.m||kit(),pen.u,pen.i,pen.ni,pen.nv);if(this.old){this.old=0;const st=this.sc.st;this.e.idx.forEach((i,j)=>st.solid.poke(this.e.ms[j],i,7,-4000))}this.sc.stale=true;this.falls=this.falls.filter(f=>{if(f.over)toss(f.m);return!f.over});return}
    if(this.cdirty){this.cdirty=0;this.cz=this.cut;H.draw(pen,P,W,{rooms:this.rooms,cut:this.cut});const top=P.F[this.cut]+5;for(const q of this.rub)if(q.y<top)glue(pen,q);this.c=load(this.c||kit(),pen.u,pen.i,pen.ni,pen.nv)}}
  touch(){this.dirty=1;if(this.cut>=0)this.cdirty=1}
  /* what fell stays where it fell */
  keep(f){let y=-1e9;for(const q of f.L)if(!q.hide){const s=q.T,v=q.y+q.vy*s-.5*q.g*s*s;y=Math.max(y,v)}for(const q of f.L){const s=q.T;q.yy=q.hide?-900:q.y+q.vy*s-.5*q.g*s*s}this.rub.push({u:f.u,i:f.i,nv:f.nv,ni:f.ni,y,L:f.L});let n=0;for(let k=this.rub.length-1;k>=0;k--){n+=this.rub[k].nv;if(n>11000&&k<this.rub.length-1){this.rub.splice(0,k+1);break}}}
  /* rubble that lay on a storey goes down with it */
  sweep(y){for(const q of this.rub){let top=-900;const F=new Float32Array(q.u.buffer);for(const p of q.L){if(p.yy>y){for(let v=p.v0;v<p.v1;v++)F[v*5+1]=-900;p.yy=-900}top=Math.max(top,p.yy)}q.y=top}this.rub=this.rub.filter(q=>q.y>-800)}
  loose(A,mode,hit){const p=H.pieces(this.P,A,this.W,mode==='hit');if(p.L.length)this.falls.push(new Fall(this,p,mode,hit));this.touch()}
  /* a shell, a rocket, a grenade or a bomb: ev where it went off, dq how much of the house it cost */
  blast(ev,dq,p){const P=this.P,e=this.e,h=e.h,sc=this.sc,fx=sc.fx;this.open();const W=this.W,fl=C(h.fl||1,1,P.n),hi=P.F[fl];let[lx,,lz]=this.toL(ev.x,0,ev.y),x,y,z,n=null;const over=!p||p.arc||p.bomb||p.weapon||p.lob;
    if(p&&!over){/* where the line of fire meets the wall */const[ox,,oz]=this.toL(p.x,0,p.y),dx=lx-ox||1e-3,dz=lz-oz||1e-3;lx=C(lx,-P.a*.6,P.a*.6);lz=C(lz,-P.b*.6,P.b*.6);const tx=((dx>0?-P.a:P.a)-ox)/(lx-ox||1e-3),tz=((dz>0?-P.b:P.b)-oz)/(lz-oz||1e-3),side=tx>tz&&tx>0&&tx<1,t=side?tx:tz;x=C(ox+(lx-ox)*t,-P.a,P.a);z=C(oz+(lz-oz)*t,-P.b,P.b);n=side?[dx>0?-1:1,0]:[0,dz>0?-1:1];const f=p.g?.room?.i===this.i?p.g.room.fl:Math.floor(R()*R()*fl);y=P.F[Math.min(f,P.n-1)]+rr(2.4,P.H*.72)}
    else if(Math.abs(lx)<P.a&&Math.abs(lz)<P.b){x=lx;z=lz;y=hi+(P.roof.k==='gable'&&!h.sh?P.roof.h*(1-Math.abs(z)/P.b)*.8:0)}
    else{x=C(lx,-P.a,P.a);z=C(lz,-P.b,P.b);y=P.F[0]+rr(1,4);const u=Math.abs(lx)/P.a>Math.abs(lz)/P.b;n=u?[Math.sign(lx),0]:[0,Math.sign(lz)]}
    let r=C(1.5+Math.sqrt(dq)*9.5,2,P.n>1?8:7);if(W.share>(1-h[6]/h[7])*.72+.05)r*=.62;const A=W.snap();W.hit(x,y,z,r,{seed:(sc.sd=(sc.sd||0)+1)*17+this.i,slab:over?1:.72});this.loose(A,'hit',[x,y,z]);
    const w=this.toW(x,y,z),q=n?this.face(n[0],n[1]):0,m=sc.low?5:11;for(let i=0;i<m;i++){const a=q+rr(-.9,.9),v=n?rr(6,34):rr(2,12);const c=this.dust;fx.put(w[0]+rr(-3,3),w[1]+rr(-3,3),w[2]+rr(-3,3),Math.cos(a)*v,n?rr(-2,14):rr(6,30),Math.sin(a)*v,3,rr(8,15),rr(1.2,2.8),[...c,.66],[c[0]+12,c[1]+12,c[2]+12,0],i&3,0,{drag:2,soft:3,vr:rr(-.5,.5),in:.05})}
    if(!over){fx.put(w[0],w[1],w[2],0,0,0,r*1.5,r*2.6,.12,[255,214,140,.95],[255,120,50,0],12,1);fx.light(w[0]+Math.cos(q)*6,w[2]+Math.sin(q)*6,70,[1,.64,.3],1.5,.22)}
    this.glass(x,y,z,r*2.4);if(R()<dq*2.4&&!this.fire)this.fire={x:C(x,-P.a+2,P.a-2),y:Math.max(P.F[0]+.4,P.F[C(Math.floor((y-P.F[0])/P.H),0,P.n-1)]+.4),z:C(z,-P.b+2,P.b-2),t:rr(8,18)}}
  glass(x,y,z,r){const fx=this.sc.fx;let n=0;for(const o of this.P.ops){if(o.t==='door'||o.t==='gate'||n>5)continue;const c=this.P.pt(o.s,o.u,(o.y0+o.y1)/2,-.3);if(hyp(c[0]-x,c[1]-y,c[2]-z)>r||o.shard===this.sc.time)continue;n++;const w=this.toW(...c);for(let k=0;k<4;k++)fx.put(w[0],w[1]+rr(-1,2),w[2],rr(-16,16),rr(2,18),rr(-16,16),.5,.35,rr(.4,.9),[210,234,240,.95],[200,226,236,0],15,.25,{g:90,len:1.1})}}
  /* bullets: marks around the window they were meant for, and now and then the glass */
  shot(X,Y,Z){if(this.gone||this.tapT>this.sc.time)return;this.tapT=this.sc.time+.12;this.open();const P=this.P,W=this.W,[x,y,z]=this.toL(X,Y,Z),q=[P.b-z,P.a-x,P.b+z,P.a+x],s=q.indexOf(Math.min(...q)),u=(s&1?z:x)+rr(-4,4),v=C(y+rr(-2.4,3.4),P.F[0]+.5,P.F[P.n]-.6);W.pock.push([s,u,v,rr(.16,.34)]);if(W.pock.length>70)W.pock.shift();const w=this.toW(...P.pt(s,u,v,-.4)),c=this.dust;this.sc.fx.put(w[0],w[1],w[2],rr(-6,6),rr(1,8),rr(-6,6),.6,rr(1.8,3.4),rr(.4,.8),[...c,.6],[...c,0],10,0,{drag:2.4});this.pk=(this.pk||0)+1;
    let hit=0;for(const o of P.ops)if(o.s===s&&!W.gl[o.i]&&o.t!=='door'&&o.t!=='gate'&&Math.abs(o.u-u)<o.w*.8&&v>o.y0-1&&v<o.y1+1&&R()<.35){W.gl[o.i]=1;const g=this.toW(...P.pt(s,o.u,(o.y0+o.y1)/2,-.4));for(let k=0;k<7;k++)this.sc.fx.put(g[0]+rr(-1,1),g[1]+rr(-1,2),g[2]+rr(-1,1),rr(-14,14),rr(-2,14),rr(-14,14),.5,.35,rr(.4,.9),[214,236,242,1],[200,226,236,0],15,.3,{g:90,len:1.2});hit=1}
    if(hit||this.pk>6){this.pk=0;this.touch()}}
  /* the top gives way */
  shear(to){this.open();const P=this.P,W=this.W,A=W.snap();W.shear(P.n<2?3.8:to*P.rn+1.3,this.i*13+to);this.sweep(P.F[to]-.3);for(const f of this.falls)f.low=P.F[to]-.3;W.pile=W.pile.filter(q=>q[1]<P.F[to]-.3);this.loose(A,'top',null);const e=this.e;for(let j=0;j<(this.sc.low?8:18);j++){const w=this.toW(rr(-P.a,P.a),P.F[to]+rr(-2,6),rr(-P.b,P.b));this.puff(w[0],w[1],w[2],rr(8,15),rr(0,10),.62,rr(0,.4))}this.sc.shake(e.x,e.z,2.6)}
  /* and at last all of it */
  down(){if(this.gone)return;this.open();const P=this.P,W=this.W,e=this.e,A=W.snap(),fx=this.sc.fx;this.gone=1;e.gone=1;this.cut=-1;this.k=0;W.raze(this.i*31+5);this.sweep(3);for(const f of this.falls)f.low=3;this.loose(A,'all',this.last||null);
    const n=this.sc.v.still||D.display.reduced?4:this.sc.low||this.sc.lite?14:24;for(let j=0;j<n;j++){const a=R()*TAU,d=rr(.2,1.1),w=this.toW(Math.cos(a)*P.a*d,rr(0,P.F[P.n]*(1-d*.4)),Math.sin(a)*P.b*d),c=this.dust,v=rr(10,38),q=this.face(Math.cos(a),Math.sin(a));fx.put(w[0],w[1],w[2],Math.cos(q)*v,rr(0,9),Math.sin(q)*v,e.R*.4,e.R*rr(1,1.7),rr(1.8,4),[...c,.74],[c[0]+14,c[1]+14,c[2]+14,0],j&3,0,{drag:1.5,soft:3,vr:rr(-.4,.4),in:.06,wait:rr(0,.8)*(j%3?1:0)})}
    if(!this.sc.v.still&&!D.display.reduced)this.sc.shake(e.x,e.z,3+P.n);if(R()<.55)this.sc.fires.push({x:e.x+rr(-5,5),z:e.z+rr(-5,5),y:e.y+3,r:e.R*.6,t:rr(8,18)})}
  tick(dt){const sc=this.sc,b=sc.b,e=this.e,h=e.h,fx=sc.fx,P=this.P,W=this.W;for(const f of this.falls)if(!f.over&&!f.step(dt)){f.over=1;this.keep(f);if(f.low!==undefined)this.sweep(f.low);this.dirty=1;if(this.cut>=0)this.cdirty=1}
    if(this.gone)return;const q=1-h[6]/h[7];
    /* small arms wear it down too */if(h[6]<this.hp){this.hp=h[6]}
    /* whose house is it, and is the roof off */
    const L=b.inn?.get(this.i),du=b.duels?.find(d=>d.i===this.i),me=sc.v.watch?-1:0;let cut=-1;
    if(L&&L.length||du){if(!W)this.open();if(sc.v.sel||sc.cam.z>1.42||sc.v.land){let on=0;if(L)for(const u of L)if(u.room&&(u.s===0||me<0&&sc.cam.z>1.9)){if(sc.v.sel===u){cut=u.room.fl;on=1;break}if(sc.cam.z>1.42)cut=Math.max(cut,u.room.fl)}if(du&&!on&&(me<0||du.a[0].s===0||du.d[0].s===0)&&(sc.cam.z>1.42||du.a.includes(sc.v.sel)||du.d.includes(sc.v.sel)))cut=du.d[0].room?.fl||0}this.held=sc.time}
    if(this.W){if(cut>=0&&cut!==this.cut){this.cut=cut;this.cdirty=1}const on=cut>=0&&this.c&&!this.old&&!(this.cdirty&&this.cz===undefined);this.k=C(this.k+(on?dt/.42:cut<0?-dt/.34:0),0,1);if(cut<0&&this.k<=0)this.cut=-1}
    if(q>.22&&R()<dt*(q>.6?2.6:1)){const w=this.toW(rr(-P.a,P.a)*.7,P.F[C(h.fl||1,1,P.n)]+1,rr(-P.b,P.b)*.7);if(!(this.k>.4&&sc.v.sel))fx.smoke(w[0],w[1],w[2],11,q>.6?[36,34,32]:[96,92,88],.42,11,2.6)}
    const f=this.fire;if(f){f.t-=dt;const w=this.toW(f.x,f.y,f.z);fx.burn(w[0],w[1],w[2],7,C(f.t/4,.2,.75),dt);if(R()<.25)fx.light(w[0],w[2],44,[1,.5,.2],.5+R()*.3,.1);if(f.t<=0)this.fire=null}}
  /* ---------- where people stand and how they get there ---------- */
  door(X,Z){const P=this.P,[x,,z]=this.toL(X,0,Z);let best=null,m=1e9;for(const o of P.ops){if(o.t!=='door'&&o.t!=='gate')continue;const a=P.pt(o.s,o.u,P.F[0],o.t==='gate'?-3:-2.6),c=P.pt(o.s,o.u,P.F[0],P.t+1.4),n=H.SIDE[o.s],d=hyp(a[0]-x,a[2]-z)+((x-a[0])*n[0]+(z-a[2])*n[1]<-1?9:0);if(d<m){m=d;best={o,out:a,in:c}}}return best||{out:P.pt(0,0,P.F[0],-2.6),in:P.pt(0,0,P.F[0],P.t+1.4)}}
  spots(f){if(this.sp[f])return this.sp[f];const P=this.P,L=[],r=new D.Rng('spots'+this.i+'/'+f),R0=this.rooms[f];for(const o of P.ops){if(o.f!==f||o.t==='gate'&&0)continue;const n=H.SIDE[o.s],k=o.w>5?[-.27,.27]:o.t==='door'?[.95]:[0];for(const q of k){const c=P.pt(o.s,o.u+q*o.w,0,P.t+(o.t==='door'?1.6:1.35));if(o.t==='door'&&o.back)continue;L.push({x:c[0],z:c[2],nx:n[0],nz:n[1],w:o.t==='door'?0:1,id:L.length,f})}}
    for(let k=0;k<60&&L.length<26;k++){const x=r.r(-P.a+3,P.a-3),z=r.r(-P.b+3,P.b-3),s=R0.stair;if(s&&x>s.x0-1&&x<s.x1+2.4&&z<s.z1+1.4)continue;if(R0.items.some(t=>hyp(t.cx-x,t.cz-z)<t.r+.9)||R0.part.some(q=>Math.abs((q.ax==='x'?x:z)-q.at)<1.2)||L.some(q=>hyp(q.x-x,q.z-z)<2.6))continue;L.push({x,z,nx:0,nz:0,w:0,mid:1,id:L.length,f})}return this.sp[f]=L}
  /* is the straight line on this floor free of inner walls and of the stairwell */
  clear(f,ax,az,bx,bz){const R0=this.rooms[f];if(!R0)return true;for(const q of R0.part){const v=q.ax==='x',u0=v?ax:az,u1=v?bx:bz,w0=v?az:ax,w1=v?bz:bx;if((u0-q.at)*(u1-q.at)<0){const t=(q.at-u0)/(u1-u0),w=w0+(w1-w0)*t;if(w>q.p0-.2&&w<q.p1+.2&&!(w>q.d0+.4&&w<q.d1-.4))return false}}
    for(const s of[R0.stair?.up?R0.stair:null,f>0?this.rooms[f-1].stair:null])if(s&&cross(ax,az,bx,bz,s.x0-1,s.z0-1,s.x1+.6,s.z1+.35))return false;return true}
  walk(L,f,x,z,tx,tz,y){if(!this.clear(f,x,z,tx,tz)){const R0=this.rooms[f],N=[[x,z],[tx,tz]],P=this.P;for(const q of R0.part){const m=(q.d0+q.d1)/2;for(const k of[-1.15,1.15])N.push(q.ax==='x'?[q.at+k,m]:[m,q.at+k])}const s=R0.stair;if(s){N.push([s.x1+1.5,s.z1+1.3],[s.x0+.7,s.z1+1.3],[s.x1+1.5,(s.z0+s.z1)/2])}
      const n=N.length,d=Array(n).fill(1e9),p=Array(n).fill(-1),done=Array(n).fill(0);d[0]=0;for(let k=0;k<n;k++){let i=-1;for(let j=0;j<n;j++)if(!done[j]&&(i<0||d[j]<d[i]))i=j;if(i<0||d[i]>1e8||i===1)break;done[i]=1;for(let j=0;j<n;j++){if(done[j])continue;const w=hyp(N[i][0]-N[j][0],N[i][1]-N[j][1]);if(d[i]+w<d[j]&&this.clear(f,N[i][0],N[i][1],N[j][0],N[j][1])){d[j]=d[i]+w;p[j]=i}}}
      if(p[1]>0){const T=[];for(let j=p[1];j>0;j=p[j])T.push(N[j]);for(const q of T.reverse())L.push({x:q[0],y,z:q[1],f})}}L.push({x:tx,y,z:tz,f})}
  way(a,t){const L=[],F=this.P.F;let f=a.f,x=a.x,z=a.z,g=0;while(f!==t.f&&g++<6){const up=t.f>f,s=this.rooms[up?f:f-1]?.stair;if(!s)break;const zm=(s.z0+s.z1)/2,lo=s.dir>0?[[s.x0+.7,s.z1+1.3],[s.x0+.7,zm]]:[[s.x1+1.5,zm],[s.x1,zm]],hi=s.dir>0?[[s.x1,zm],[s.x1+1.5,zm]]:[[s.x0+.7,zm],[s.x0+.7,s.z1+1.3]],A=up?lo:[hi[1],hi[0]],B=up?hi:[lo[1],lo[0]],n=up?f+1:f-1;this.walk(L,f,x,z,A[0][0],A[0][1],F[f]);L.push({x:A[1][0],y:F[f],z:A[1][1],f},{x:B[0][0],y:F[n],z:B[0][1],f:n,st:1},{x:B[1][0],y:F[n],z:B[1][1],f:n});f=n;x=B[1][0];z=B[1][1]}this.walk(L,f,x,z,t.x,t.z,F[f]);return L}
  /* the best place for this man: a window toward the enemy, one man to a window, the rest a step behind */
  place(r,m,i,alive,face,T){const u=r.u,h=this.e.h,du=u.duel,f=C(du?(du.d[0].room?.fl||0):(u.room?.go??0),0,Math.max(0,(h.fl||1)-1)),key=f+(du?'d':'w'),old=m.sp;if(old&&old.o===this&&old.key===key&&m.spT>T)return old.q;
    const L=this.spots(f),a=u.tg&&u.tg.hp>0?face:face+(i-(alive-1)/2)*TAU/alive,near=du?(u===du.d[0]||du.d.includes(u)):0,st=this.rooms[f].stair;let best=null,s=-1e9;for(const q of L){const id=f*100+q.id,w=this.used.get(id);if(w&&w!==m&&!w.gone&&w.sp?.o===this&&w.sp.q===q&&w.loc)continue;let v;if(du){if(!q.mid)v=-2;else v=2;const d=st?hyp(q.x-st.x1,q.z-st.z1):hyp(q.x,q.z-this.P.b);v+=(near?d:-d)*.3+hsh(q.id,m.i,u.id)*2}else{if(q.mid)v=-6+hsh(q.id,m.i,u.id)*2;else{const n=this.face(q.nx,q.nz);v=Math.cos(wrap(n-a))*8+(q.w?0:-7)+(i>1?hsh(q.id,m.i,u.id):0)}}if(old?.q===q)v+=2.2;if(v>s){s=v;best=q}}
    if(!best)best=L[(m.i*5)%L.length]||{x:0,z:0,nx:0,nz:1,f};if(old?.o===this&&old.q!==best)this.used.delete(old.q.f*100+old.q.id);this.used.set(f*100+best.id,m);m.sp={o:this,key,q:best};m.spT=T+rr(2.4,4.6);return best}
}
/* does the line from a to b cut the box */
function cross(ax,az,bx,bz,x0,z0,x1,z1){let t0=0,t1=1;const dx=bx-ax,dz=bz-az;for(const[p,q]of[[-dx,ax-x0],[dx,x1-ax],[-dz,az-z0],[dz,z1-az]]){if(Math.abs(p)<1e-9){if(q<0)return false;continue}const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r}else{if(r<t0)return false;if(r<t1)t1=r}}return t1-t0>1e-6}
/* ================= the scene ================= */
S.housing=function(){this.live=new Set();this.shots3=[];this.hs=this.st.houses.map((e,i)=>e.plan&&e.idx.length?new House(this,e,i):null);const B=this.hb=new Map();for(const o of this.hs)if(o){const r=hyp(o.P.a*o.e.s[0],o.P.b*o.e.s[2])+4;for(let x=Math.floor((o.e.x-r)/40);x<=Math.floor((o.e.x+r)/40);x++)for(let z=Math.floor((o.e.z-r)/40);z<=Math.floor((o.e.z+r)/40);z++){const k=x+z*100;B.get(k)?.push(o)||B.set(k,[o])}}};
S.homes=function(dt){if(!this.hs)this.housing();const b=this.b,st=this.st,fx=this.fx;
  for(let i=0;i<st.houses.length;i++){const e=st.houses[i],o=this.hs[i];if(o){if(o.W||b.inn?.has(i)||b.duels?.length||o.e.h[6]<o.hp)o.tick(dt);continue}
    /* containers, tanks and wrecks keep the old way */const h=e.h;if(e.gone)continue;const q=1-h[6]/h[7];if(q>.22&&R()<dt*(q>.6?3.2:1.2))fx.smoke(e.x+rr(-6,6),e.y+e.tall*.9,e.z+rr(-5,5),11,q>.6?[36,34,32]:[96,92,88],.45,11,2.6);const d=q>.12?C(Math.round(q*5)/5*.85,0,.85):0;if(d!==(e.dam||0)){e.dam=d;e.idx.forEach((k,j)=>st.solid.poke(e.ms[j],k,13,d))}}
  /* one house is rebuilt in a frame: first the ones that changed, then the ones you look into */
  let next=null,m=-1;for(const o of this.live){if(!o.dirty&&!o.cdirty)continue;const v=(o.dirty?2:1)+(o.old?2:0)+(o.gone?1:0)+(o.wait=(o.wait||0)+.3);if(v>m){m=v;next=o}}if(next){next.wait=0;next.build()}};
S.halls=function(pass){const L=this.live;if(!L||!L.size)return;for(const o of L){const w=o.gone?.18:C((1-o.e.h[6]/o.e.h[7]-.2)*.45,0,.3),cut=o.c&&o.cut>=0&&o.k>0&&o.cz!==undefined;
    if(pass===0){if(!o.old)put(o.m,o,1,0,0,0)}
    else if(pass===1){if(cut)put(o.c,o,1,0,0,0);for(const f of o.falls)put(f.m,o,1,0,0,0)}
    else{if(!o.old){if(!cut)put(o.m,o,1,w,0,0);else{const P=o.P,yc=P.F[o.cz]+5.1,top=P.F[P.n]+(P.roof.k==='gable'?P.roof.h+5:14);put(o.c,o,.996,w,0,0);if(o.k<1)put(o.m,o,.996,w,mix(top,yc,sm(0,1,o.k)),yc)}}for(const f of o.falls)put(f.m,o,1,.05,0,0)}}G3.gl.bindVertexArray(null)};
S.lean=function(dt){let to=0;const c=this.cam;if(this.live&&c.z>2.2)for(const o of this.live)if(o.cut>=0&&o.k>.2){const d=hyp(o.e.x-c.x,o.e.z-c.y);if(d<190/c.z)to=Math.max(to,.34*sm(190/c.z,90/c.z,d)*sm(2.2,3.6,c.z))}return this.ln=ease(this.ln||0,to,1-Math.exp(-dt*3))};
const free=S.free;S.free=function(){if(this.live&&G3.ok())for(const o of this.live){toss(o.m);toss(o.c);for(const f of o.falls)toss(f.m)}this.live=null;this.hs=null;return free.call(this)};
/* which house is under this point of the screen: the walls count, not only the ground they stand on */
S.houseUnder=function(X,Y){const c=this.cam;if(!c.f||!this.hs)return-1;const a=(X-c.cx)/c.F,b=(c.cy-Y)/c.F,d=[0,1,2].map(i=>c.f[i]+c.r[i]*a+c.u[i]*b);let best=-1,m=1e9;this.st.houses.forEach((e,i)=>{if(e.gone||!(e.h[6]>0))return;const o=this.hs[i],s=e.s,ca=Math.cos(e.a),sa=Math.sin(e.a),L=(x,z)=>[ca*x+sa*z,ca*z-sa*x],P=o?.P,A=(P?P.a:Math.max(8,e.h[2]*.62))*(P?s[0]:1)+1.5,B=(P?P.b:Math.max(7,e.h[3]*.62))*(P?s[2]:1)+1.5,h=o&&o.cut>=0&&o.k>.6?(P.F[o.cut]+5)*s[1]:P?(P.F[C(e.h.fl||1,1,P.n)]+(P.roof.k==='gable'&&!e.h.sh?P.roof.h*.6:2))*s[1]:e.tall;
    const[ox,oz]=L(c.e[0]-e.x,c.e[2]-e.z),[dx,dz]=L(d[0],d[2]);let t0=0,t1=1e9;for(const[p,v,lo,hi]of[[ox,dx,-A,A],[c.e[1]-e.y,d[1],-1,h],[oz,dz,-B,B]]){if(Math.abs(v)<1e-9){if(p<lo||p>hi)return;continue}let u=(lo-p)/v,w=(hi-p)/v;if(u>w)[u,w]=[w,u];t0=Math.max(t0,u);t1=Math.min(t1,w);if(t0>t1)return}if(t0<m){m=t0;best=i}});return best};
/* ---------- what happened ---------- */
const proj=S.projectiles;S.projectiles=function(dt,al){const L=this.shots3||(this.shots3=[]);for(const p of this.b.proj)if(!p.seen3){p.seen3=1;L.push(p);if(L.length>60)L.shift()}return proj.call(this,dt,al)};
const events=S.events;S.events=function(L){if(!this.hs)this.housing();
  // Capture the final hit before the shared handler starts the collapse.
  for(const e of L)if(e.k==='collapse'){
   const o=this.hs[e.i];if(!o)continue;
   let best=Infinity;
   for(const hit of L)if(hit.k==='boom'){
    const distance=hyp(hit.x-e.x,hit.y-e.y);
    if(distance>hit.r+14||distance>=best)continue;
    best=distance;o.last=o.toL(hit.x,o.e.y,hit.y)
   }
  }
  events.call(this,L);const b=this.b,fx=this.fx;for(const e of L)switch(e.k){
    case'boom':{const key=(this.hb.get(Math.floor(e.x/40)+Math.floor(e.y/40)*100)||[]).slice();for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const o of this.hb.get(Math.floor(e.x/40)+a+(Math.floor(e.y/40)+c)*100)||[])if(!key.includes(o))key.push(o);const p=this.shots3.find(p=>Math.abs(p.tx-e.x)<.02&&Math.abs(p.ty-e.y)<.02);for(const o of key){if(o.gone)continue;const h=o.e.h,dq=(o.hp-Math.max(0,h[6]))/h[7];if(dq<=.004)continue;o.hp=h[6];o.last=o.toL(e.x,0,e.y);if(dq>.018)o.blast(e,dq,p);else o.nick+=dq}break}
    case'shear':this.hs[e.i]?.shear(e.to);break;
    case'shot':{const g=e.g!==undefined?this.units.get(e.g):null;if(g?.u.room&&R()<.5){const o=this.hs[g.u.room.i],p=this.spot(e.g);if(o&&p)o.shot(p.x,p.y,p.z)}break}
    case'storm':{const o=this.hs[e.i];if(o){const d=o.door(e.x,e.y),w=o.toW(d.in[0],o.P.F[0]+2,d.in[2]);fx.put(w[0],w[1]+2,w[2],0,0,0,8,12,.12,[255,230,170,1],[255,150,60,0],12,1);fx.light(w[0],w[2],60,[1,.75,.4],1.6,.2);for(let i=0;i<8;i++)o.puff(w[0]+rr(-3,3),w[1]+rr(0,3),w[2]+rr(-3,3),rr(5,9),rr(2,8),.55)}break}
    case'room2':{const d=b.duels?.find(d=>d.i===e.i),o=this.hs[e.i];if(!d||!o)break;for(const u of[...d.a,...d.d]){const r=this.units.get(u.id);if(!r?.men)continue;const M=r.men.filter(m=>!m.gone&&m.loc?.o===o);for(let k=0;k<Math.min(2,M.length);k++){const m=M[(R()*M.length)|0];m.fl=.08;m.aim=1.4;const k2=Math.min(this.big||1,.8);fx.flash(m.x+Math.cos(m.a)*5.2*k2,m.y+6.3*k2,m.z+Math.sin(m.a)*5.2*k2,m.a,0);fx.light(m.x,m.z,34,[1,.75,.42],.8,.07)}}if(R()<.4){const w=o.toW(rr(-6,6),o.P.F[0]+4,rr(-6,6));o.puff(w[0],w[1],w[2],6,4,.35)}break}}};
const collapse=S.collapse;S.collapse=function(i){const o=this.hs?.[i];return o?o.down():collapse.call(this,i)};
const hear=S.hear;S.hear=function(e,N){hear.call(this,e,N);const p=(k,v,r)=>N.play(k,e.x,e.y,v,r);if(e.k==='storm')p('grenade',.45);else if(e.k==='room2')p(R()<.5?'burst':'rifle',.34,.92);else if(e.k==='shear')p('fall',.62,1.2);else if(e.k==='room')p('thud',.14)};
/* ---------- soldiers ---------- */
const POSE={idle:[.10,-.12,-.08,-.10,-.05,0,-.62,0],aim:[.32,-.24,-.26,-.16,-.12,0,.02,-.03],kneel:[1.42,-1.52,-.06,-1.50,-.14,0,.02,-.43],prone:[.10,-.10,-.16,-.12,.16,-1.50,1.34,-.79],crouch:[.9,-1.15,.2,-1.0,-.55,0,-.35,-.20],carry:[.1,-.1,-.1,-.1,-.06,0,-1.15,0],throw:[.5,-.3,-.45,-.2,.10,0,1.1,-.02]};
const SLOT=[[5,-3],[1,7],[-3,-10],[-7,3],[-11,-5],[-10,10]],KIND={fbi:'fbi',cia:'cia',ranger:'special',delta:'special',seal:'special',pathfinder:'sniper',patrol:'special',rpg:'rocket',med:'medic'},SV=D.squadView;
S.spot=function(id,kind){const r=this.units.get(id);if(!r)return null;if(r.men){const L=r.men,k0=this.big||1;for(let i=0;i<L.length;i++){const m=L[(this.pick=(this.pick||0)+1)%L.length],k=m.loc?Math.min(k0,.8):k0;if(!m.gone)return kind==='gun'?{x:m.x+Math.cos(m.a)*5.2*k,y:(m.y||0)+(m.pose==='prone'?1.5:m.pose==='kneel'?4.4:6.4)*k,z:m.z+Math.sin(m.a)*5.2*k,m}:{x:m.x,y:(m.y||0)+(m.pose==='prone'?1.4:4.6)*k,z:m.z}}}return{x:r.X,y:(r.Y||0)+(r.fly?0:5),z:r.Z,r}};
/* the house this squad is in, or on its way into */
S.into=function(u){if(!this.hs)this.housing();if(u.down||u.assist||this.b.phase==='deploy')return null;let i=-1;if(u.room)i=u.room.i;else if(u.duel)i=u.duel.i;else if(!u.rout){i=u.shelterHouse!=null?u.shelterHouse:u.take&&u.take.kind==='Buildings'?D.urban.houseAt(this.b,u.take.x,u.take.y):-1;if(i>=0){const h=this.b.houses[i];const q=h&&D.rooms.mid(h);if(!h||hyp(q.x-u.x,q.y-u.y)>20||D.rooms.who(this.b,i,1-u.s).length)i=-1}}const o=i>=0?this.hs[i]:null;return o&&!o.gone&&D.rooms.opens(o.e.h)?o:null};
/* one step around a house instead of through it */
S.round=function(x,z,tx,tz){const L=this.hb?.get(Math.floor(x/40)+Math.floor(z/40)*100);if(!L)return null;for(const o of L){if(o.gone)continue;const P=o.P,s=o.e.s,A=P.a+1.3/s[0],B=P.b+1.3/s[2],p=o.toL(x,0,z),q=o.toL(tx,0,tz);let px=p[0],pz=p[2],qx=q[0],qz=q[2],mv=0;const fix=(x,z)=>{if(Math.abs(x)>=A||Math.abs(z)>=B)return[x,z,0];return A-Math.abs(x)<B-Math.abs(z)?[x<0?-A:A,z,1]:[x,z<0?-B:B,1]};const a=fix(px,pz),b=fix(qx,qz);px=a[0];pz=a[1];qx=b[0];qz=b[1];mv=a[2]||b[2];
    if(cross(px,pz,qx,qz,-A+.02,-B+.02,A-.02,B-.02)){let best=null,m=1e9;for(const u of[-A-.15,A+.15])for(const v of[-B-.15,B+.15]){if(cross(px,pz,u,v,-A+.02,-B+.02,A-.02,B-.02))continue;const d=hyp(u-px,v-pz)+hyp(qx-u,qz-v);if(d<m&&hyp(u-px,v-pz)>.3){m=d;best=[u,v]}}if(best){qx=best[0];qz=best[1];mv=1}}
    if(mv){const w=o.toW(qx,0,qz),f=a[2]?o.toW(px,0,pz):null;return{x:w[0],z:w[2],from:f}}}return null};
S.stance=function(m,P,go,dt,pin,press){const run=P==='run',q=m.q,e=1-Math.exp(-dt*(run?22:9));let drop=0;m.pose=P;if(run||P==='carry'&&go>3){m.ph+=go*dt*(go>24?.36:.44);const s=Math.sin(m.ph),c=Math.cos(m.ph),k=C(go/26,.45,1),low=press||pin?1:0,t=[s*.82*k+.12+low*.35,-.28-.95*Math.max(0,c)*k-low*.5,-s*.82*k+.12+low*.35,-.28-.95*Math.max(0,-c)*k-low*.5,-.20-.16*k-low*.42,0,(P==='carry'?-1.15:-.52)+.05*s];for(let z=0;z<7;z++)q[z]=ease(q[z],t[z],e);drop=Math.abs(c)*.045-.03-low*.18}
  else{const t=POSE[P]||POSE.idle;for(let z=0;z<7;z++)q[z]=ease(q[z],t[z],e);drop=t[7];if(P==='idle')q[4]=ease(q[4],-.05+Math.sin(this.time*1.3+m.i)*.025,e);if(m.fl>0)q[6]+=.035}m.dr=ease(m.dr??0,drop,run?e:1-Math.exp(-dt*8))};
/* inside, on the way in and on the way out. False: he is an ordinary man in the field again */
S.indoor=function(r,m,i,alive,G,dt,tc,face,pin,press){const u=r.u,T=this.time;let o=m.loc?.o,go=0,P='idle';if(o&&o.gone){m.loc=null;m.path=null;m.sp=null;return false}
  m.aim=Math.max(0,m.aim-dt);m.fl=Math.max(0,m.fl-dt);m.toss=Math.max(0,(m.toss||0)-dt);
  if(!m.loc){const d=G.door(m.x,m.z),w=G.toW(d.out[0],0,d.out[2]),l=hyp(w[0]-m.x,w[2]-m.z);if(l<2.4||r.jump){G.open();if(!G.W.open){G.W.open=1;G.touch()}m.loc={o:o=G,f:0,x:d.out[0],y:C(G.toL(0,this.ground(m.x,m.z),0)[1],-3,G.P.F[0]),z:d.out[2]};m.path=[{x:d.in[0],y:G.P.F[0],z:d.in[2],f:0}];m.sp=null;m.to=null;m.run=true}
    else{const a=this.round(m.x,m.z,w[0],w[2]);let tx=w[0],tz=w[2];if(a){tx=a.x;tz=a.z;if(a.from){m.x=ease(m.x,a.from[0],.4);m.z=ease(m.z,a.from[2],.4)}}const dx=tx-m.x,dz=tz-m.z,l2=hyp(dx,dz)||1,v=32,q=Math.min(1,v*dt/l2);m.x+=dx*q;m.z+=dz*q;m.a+=wrap(Math.atan2(dz,dx)-m.a)*(1-Math.exp(-dt*11));const gy=this.ground(m.x,m.z);m.y=m.y===undefined?gy:ease(m.y,gy,1-Math.exp(-dt*16));this.stance(m,'run',v,dt,pin,press);const sz=MS*m.k*this.big;this.men.man(this.manMesh(r.kind),m.x,m.y+m.dr*sz,m.z,m.a,m.q,sz,tc);return true}}
  const l=m.loc,Pn=o.P;/* a floor that is gone drops whoever stood on it */const top=Math.max(0,(o.e.h.fl||1)-1);if(l.f>top){l.f=top;m.path=null;m.sp=null;l.fall=1}
  /* where to */
  if(G===o){const sp=o.place(r,m,i,alive,face,T);if(m.to!==sp){m.to=sp;const at=m.path?.length&&l.f===0&&Math.abs(l.x)>Pn.a-1||m.path?.length&&l.f===0&&Math.abs(l.z)>Pn.b-1?m.path[0]:null;m.path=(at?[at]:[]).concat(o.way(at?{f:0,x:at.x,z:at.z}:l,sp))}}
  else if(m.to!=='out'){m.to='out';if(m.sp){o.used.delete(m.sp.q.f*100+m.sp.q.id);m.sp=null}const d=o.door(r.X,r.Z);m.path=o.way(l,{f:0,x:d.in[0],z:d.in[2]}).concat([{x:d.out[0],y:Math.max(-1,o.toL(0,this.ground(...((w=>[w[0],w[2]])(o.toW(d.out[0],0,d.out[2])))),0)[1]),z:d.out[2],f:0,out:1}])}
  let left=(u.duel||u.rout?25:20)*dt,dir=null;if(l.fall){l.vy=(l.vy||0)-GR*2*dt;l.y+=l.vy*dt;const y=Pn.F[l.f];if(l.y<=y){l.y=y;l.fall=0;l.vy=0;m.to=null}left=0;P='crouch'}
  while(left>0&&m.path?.length){const w=m.path[0],dx=w.x-l.x,dy=w.y-l.y,dz=w.z-l.z,d=hyp(dx,dz),k=w.st?.66:1,D3=hyp(d,dy*.6)||1e-6,q=Math.min(1,left*k/D3);l.x+=dx*q;l.y+=dy*q;l.z+=dz*q;if(d>.05)dir=[dx,dz];go=20;if(q>=1){left-=D3/k;l.f=w.f;m.path.shift();if(w.out){const p=o.toW(l.x,l.y,l.z);m.x=p[0];m.y=p[1];m.z=p[2];m.loc=null;m.path=null;m.to=null;return false}}else left=0}
  const p=o.toW(l.x,l.y,l.z);m.x=p[0];m.y=p[1];m.z=p[2];const fight=!!u.tg&&u.tg.hp>0||m.aim>0,sp=G===o?m.to:null;
  if(go){P='run';if(dir)m.a+=wrap(o.face(dir[0],dir[1])-m.a)*(1-Math.exp(-dt*13))}
  else if(sp&&P!=='crouch'){let a;const du=u.duel;if(du){const F=(du.a.includes(u)?du.d:du.a)[0],f=this.units.get(F?.id),q=f?.men?.find(v=>!v.gone&&v.loc?.o===o);a=q?Math.atan2(q.z-m.z,q.x-m.x):face;P=m.i%2?'kneel':'aim'}
    else if(sp.mid){a=face+(m.look||0)*.7;P=pin?'crouch':fight?'kneel':m.i%2?'idle':'kneel'}
    else{const n=o.face(sp.nx,sp.nz),g=u.tg&&u.tg.hp>0?Math.atan2(u.tg.y-m.z,u.tg.x-m.x):null,off=g===null?9:Math.abs(wrap(g-n));a=off<1.25?g:n+(m.look||0)*.5*Math.sin(T*.3+m.i);P=pin?'crouch':press&&m.i%2?'kneel':off<1.25||m.aim>0?'aim':fight?'aim':'idle'}
    m.a+=wrap(a-m.a)*(1-Math.exp(-dt*8))}
  if(m.toss>0)P='throw';m.run=go>0;this.stance(m,P,go,dt,pin,press);
  /* under a lifted roof he stands in the sun. Whoever is above the cut is not drawn */
  const cut=o.cut>=0&&o.k>.02;if(cut&&o.k>.35&&(l.f>o.cz||l.y>Pn.F[o.cz]+3.4))return true;const sz=MS*m.k*Math.min(this.big,.8);this.men.man(this.manMesh(r.kind),m.x,m.y+m.dr*sz,m.z,m.a,m.q,sz,cut?((tc&0xffffff)|0xfe000000)>>>0:tc);return true};
S.squad=function(r,dt,tc){const u=r.u,b=this.b,n=r.n,alive=Math.max(1,Math.ceil(n*u.hp/u.mx-.001)),ca=Math.cos(r.A),sa=Math.sin(r.A);r.kind=KIND[u.t];let L=0;for(const m of r.men)if(!m.gone)L++;while(L>alive){const m=r.men.filter(q=>!q.gone).pop();if(!m)break;this.drop(m,r);L--}
  while(L<alive){const m=r.men.find(q=>q.gone);if(!m)break;m.gone=0;m.x=r.X;m.z=r.Z;m.loc=m.path=m.sp=null;L++}
  const G=this.into(u),moving=r.sp>5,pin=D.pinned(u),press=D.pressed(u),hi=b.houses.length?D.urban.houseAt(b,u.x,u.y):-1,house=hi>=0&&!this.hs[hi]?this.st.houses[hi]:null,ship=u.assist&&SV.carrying(u)?u.assist.unit:null;let tr=null;if(!G&&(!moving||r.sp<14))for(const t of b.trenches)if(t.hp>0){const dx=t.z.x-t.a.x,dz=t.z.y-t.a.y,q=C(((u.x-t.a.x)*dx+(u.y-t.a.y)*dz)/(dx*dx+dz*dz||1),0,1);if(hyp(t.a.x+dx*q-u.x,t.a.y+dz*q-u.y)<15){tr={t,q,l:hyp(dx,dz),dx,dz};break}}
  const face=u.tg&&u.tg.hp>0?r.Q:r.A,sw=b.terra.wet(r.X,r.Z)>2&&!this.S.spans.some(s=>hyp(s.x-r.X,s.y-r.Z)<s.l*.6);let j=0,inn=0;r.Y=this.ground(r.X,r.Z);
  for(const m of r.men){if(m.gone)continue;const i=j++;if((G||m.loc)&&this.indoor(r,m,i,alive,G,dt,tc,face,pin,press)){if(m.loc)inn++;continue}
    let tx,tz,ty=null,kn=i%3!==0,edge=0;
    if(ship&&i<2){const q=i?-10.5:10.5;tx=r.X+ca*q;tz=r.Z+sa*q}
    else if(house&&!house.gone&&!moving){if(house.top&&house.h.st!=='fuel'){const a=face+(i-(alive-1)/2)*.62,q=house.R*.50;tx=house.x+Math.cos(a)*q;tz=house.z+Math.sin(a)*q;ty=house.y+house.top;kn=true}else{const a=face+(i-(alive-1)/2)*.55,q=house.R*1.12;tx=house.x+Math.cos(a)*q;tz=house.z+Math.sin(a)*q;kn=true}}
    else if(tr){const o=(i-(alive-1)/2)*6.2/tr.l,q=C(tr.q+o,.03,.97);tx=tr.t.a.x+tr.dx*q;tz=tr.t.a.y+tr.dz*q;edge=1}
    else{const s=(moving?1:1.12)*(1+(this.big-1)*.55);tx=r.X+(ca*m.f-sa*m.l)*s;tz=r.Z+(sa*m.f+ca*m.l)*s}
    if(ty===null&&!r.jump){const a=this.round(m.x,m.z,tx,tz);if(a){tx=a.x;tz=a.z;if(a.from){m.x=ease(m.x,a.from[0],1-Math.exp(-dt*18));m.z=ease(m.z,a.from[2],1-Math.exp(-dt*18))}}}
    const dx=tx-m.x,dz=tz-m.z,d=hyp(dx,dz);let go=0;if(d>70||r.jump){m.x=tx;m.z=tz}else if(d>(moving?.6:2.2)||m.run){const v=Math.min(d/Math.max(dt,.001),Math.max(r.sp*1.18,d>16?46:d*2.6,moving?0:15));go=v;const q=Math.min(1,v*dt/Math.max(d,.001));m.x+=dx*q;m.z+=dz*q;m.run=d>1.2;if(v>3)m.a=m.a+wrap(Math.atan2(dz,dx)-m.a)*(1-Math.exp(-dt*11))}
    if(go<4){m.run=0;const w=u.tg?face:face+m.look*(.6+.4*Math.sin(this.time*.23+m.i*2));m.a+=wrap(w-m.a)*(1-Math.exp(-dt*8))}
    const gy=ty!==null&&d<9?ty:this.ground(m.x,m.z);m.y=m.y===undefined||r.jump?gy:ease(m.y,gy,1-Math.exp(-dt*(ty!==null?6:16)));
    let P;const run=go>6;m.aim=Math.max(0,m.aim-dt);m.fl=Math.max(0,m.fl-dt);m.toss=Math.max(0,(m.toss||0)-dt);const fight=!!u.tg||m.aim>0;
    if(ship&&i<2)P='carry';else if(m.toss>0)P='throw';else if(run)P='run';else if(edge)P=pin?'crouch':'aim';else if(pin)P='prone';else if(press)P=m.i%3?'prone':'kneel';else if(fight)P=u.mode==='hold'&&u.hold>3&&m.i%2?'prone':kn?'kneel':'aim';else P=kn&&u.mode==='hold'&&u.hold>2?'kneel':'idle';
    this.stance(m,P,go,dt,pin,press);const wade=sw&&this.S.at(m.x,m.z)<-4?C(-2.4-m.y-5.4,-3.2,3.6):0,sz=MS*m.k*this.big,Y=m.y+m.dr*sz-(edge&&!run?2.3:0)+Math.max(0,wade);
    this.men.man(this.manMesh(r.kind),m.x,Y,m.z,m.a,m.q,sz,tc);if(run&&this.dusty>.5&&R()<dt*1.6)this.fx.put(m.x,m.y+.6,m.z,rr(-2,2),rr(1,3),rr(-2,2),.7,2.4,.7,[...this.soil,.26],[...this.soil,0],10,0,{drag:1})}
  /* the bar and the ring belong to the house while they are in it */
  if(G&&inn>j*.4){const P=G.P,e=G.e;r.in=G;r.hr=Math.hypot(P.a*e.s[0],P.b*e.s[2])*.98;r.Y=e.y+(G.cut>=0&&G.k>.5?P.F[Math.min(G.cut,u.room?.fl??0)]*e.s[1]:(P.F[C(e.h.fl||1,1,P.n)]+(P.roof.k==='gable'&&!e.h.sh?P.roof.h*.8:0))*e.s[1]-4);r.X=e.x;r.Z=e.z}else{r.in=null;r.hr=0}
  if(house&&!house.gone){house.held=this.time;house.side=u.s}};
D.House3=House;
})(globalThis.D=globalThis.D||{});
