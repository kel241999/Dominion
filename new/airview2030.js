/* ==== airview2030.js ==== Everything in a 2030 battle that flies, falls, slides down a rope or blows up, seen and heard:
   transport planes and parachutes, the rope and the rescue helicopter, the gunship, the big bomb and its cloud, towers, flares,
   decoys, paratroopers, civilians and bomb trucks. Reads the battle, never changes it, and has its own dice. */
(function(D){'use strict';
const G3=D.G3,K=D.K3,Sc=D.Scene3,N=D.din;if(!G3||!K||!Sc||!D.JUMP)return;
const S=Sc.prototype,V=K.V,C=D.clamp,TAU=Math.PI*2,hyp=Math.hypot,mix=D.lerp,{sm}=D.L3,R=Math.random,rr=(a,b)=>a+(b-a)*R(),MS=4.7,W=520,H=820;
const wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI},ease=(a,b,k)=>a+(b-a)*k,both=f=>{f(-1);f(1)};
const A=1,TR=2,GL=3,CON=8,CLO=14,TEAM=16,LAM=17,BAG=19,MET=20,CHU=50,CHT=51;
const GREY=G3.rgb('#c8c8c8'),WHITE=G3.rgb('#ffffff');
/* ================= tools ================= */
/* a tube along x through rings [x, middle height, half height, half width]. q below 1 squares it off */
const loft=(m,L,n=12,q=1,caps=3)=>{const P=[],Q=n+1,b=m.v.length;for(const[x,y,h,w]of L)for(let i=0;i<=n;i++){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a),u=Math.sign(c)*Math.abs(c)**q,v=Math.sign(s)*Math.abs(s)**q;P.push([x,y+u*h,v*w,c/Math.max(h,.05),s/Math.max(w,.05)])}
  L.forEach((_,j)=>{for(let i=0;i<=n;i++){const p=P[j*Q+i],o=P[Math.max(0,j-1)*Q+i],k=P[Math.min(L.length-1,j+1)*Q+i],l=hyp(p[3],p[4])||1,u=p[3]/l,v=p[4]/l,dx=k[0]-o[0]||1e-3;m.put(m.pt(p),m.dir([-((k[1]-o[1])*u+(k[2]-o[2])*v)/dx,u,v]))}});
  for(let j=0;j<L.length-1;j++)for(let i=0;i<n;i++){const a=b+j*Q+i;m.ring4(a,a+1,a+Q+1,a+Q)}
  const end=(j,d)=>{const r=P.slice(j*Q,j*Q+n).map(p=>[p[0],p[1],p[2]]);if(hyp(r[0][1]-r[n>>1][1],r[0][2]-r[n>>1][2])>.1)m.face(r,[r[0][0]+d,L[j][1],0])},fw=L[0][0]>L[L.length-1][0]?-9:9;if(caps&1)end(0,fw);if(caps&2)end(L.length-1,-fw);return m};
/* turns of a body: three directions as columns. Heading, then nose up, then right side down */
const turn3=(a,p,r)=>{const ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r);return[ca*cp,-ca*sp*cr-sa*sr,ca*sp*sr-sa*cr,sp,cp*cr,-cp*sr,sa*cp,-sa*sp*cr+ca*sr,sa*sp*sr+ca*cr]};
const mul3=(a,b)=>[a[0]*b[0]+a[1]*b[3]+a[2]*b[6],a[0]*b[1]+a[1]*b[4]+a[2]*b[7],a[0]*b[2]+a[1]*b[5]+a[2]*b[8],a[3]*b[0]+a[4]*b[3]+a[5]*b[6],a[3]*b[1]+a[4]*b[4]+a[5]*b[7],a[3]*b[2]+a[4]*b[5]+a[5]*b[8],a[6]*b[0]+a[7]*b[3]+a[8]*b[6],a[6]*b[1]+a[7]*b[4]+a[8]*b[7],a[6]*b[2]+a[7]*b[5]+a[8]*b[8]];
/* a body in the air: where it is, how it lies, how big. W gives a point of it in the world */
class Body{constructor(x,y,z,a=0,p=0,r=0,s=1){this.set(x,y,z,a,p,r,s)}
  set(x,y,z,a=0,p=0,r=0,s=1){this.x=x;this.y=y;this.z=z;this.a=a;this.p=p;this.r=r;this.s=s;this.M=turn3(a,p,r);return this}
  W(x,y,z){const M=this.M,s=this.s;return[this.x+(M[0]*x+M[1]*y+M[2]*z)*s,this.y+(M[3]*x+M[4]*y+M[5]*z)*s,this.z+(M[6]*x+M[7]*y+M[8]*z)*s]}}
/* one copy of a mesh with any turn at all */
const addM=(D2,m,M,x,y,z,s,c,w=0,g=0,sd=0,d=.2)=>{const l=D2.list(m),o=l.n++*17,Q=l.a;let a=s,b=s,e=s;if(s.length){a=s[0];b=s[1];e=s[2]}Q[o]=M[0]*a;Q[o+1]=M[1]*b;Q[o+2]=M[2]*e;Q[o+3]=x;Q[o+4]=M[3]*a;Q[o+5]=M[4]*b;Q[o+6]=M[5]*e;Q[o+7]=y;Q[o+8]=M[6]*a;Q[o+9]=M[7]*b;Q[o+10]=M[8]*e;Q[o+11]=z;Q[o+12]=c;Q[o+13]=w;Q[o+14]=g;Q[o+15]=sd;Q[o+16]=d;D2.dirty=true};
/* a part of a body: at a place of its own, turned by its own amount */
const part=(D2,m,B,x,y,z,T,c,w,sd,d)=>{const p=B.W(x,y,z);addM(D2,m,T?mul3(B.M,T):B.M,p[0],p[1],p[2],B.s,c,w,1,sd,d)};
/* a straight piece of rope, cable or laser */
const SEG=m=>m.set(0xffffff,0).cyl('x',0,0,0,1,1,1,5,0);
const strand=(D2,a,b,r,c,k='seg30')=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],q=hyp(x,z),l=hyp(q,y);if(l<1e-3)return;D2.add(G3.mesh(k,SEG),a[0],a[1],a[2],Math.atan2(z,x),Math.atan2(y,q),0,[l,r,r],c,0,0,0,0)};
/* a spot of light that lives for one picture. Paused pictures keep the last one */
S.spr30=function(x,y,z,s,c,tex=8,glow=1,o){const dt=this.dt30;if(dt>0)this.fx.put(x,y,z,o?.v?.[0]||0,o?.v?.[1]||0,o?.v?.[2]||0,s,s,dt*1.5,c,c,tex,glow,o)};
/* navigation lights: the night helper's set, or a plain one of our own */
const RED=[255,60,40,1],GRN=[70,255,130,1],WHT=[255,250,235,1];
S.nav30=function(B,span,len,seed=0){const N3=D.N3;if(N3?.nav){N3.nav(this,B.x,B.y,B.z,B.a,B.p,B.r,B.s,span,len,seed);return}const t=this.time+seed*3.7,n=this.mood.night?1:.45,still=D.display.reduced;
  const dot=(x,y,z,c,s)=>{const p=B.W(x,y,z);this.spr30(p[0],p[1],p[2],s*n+.5,[c[0],c[1],c[2],.9]);if(this.mood.night)this.spr30(p[0],p[1],p[2],s*3.4,[c[0],c[1],c[2],.16])};dot(0,1,span/2,GRN,1.3);dot(0,1,-span/2,RED,1.3);dot(-len/2,2,0,WHT,1);
  if(still||t%1.3<.09||t%1.3>.19&&t%1.3<.26){dot(0,2,span/2,WHT,2);dot(0,2,-span/2,WHT,2)}if(still||t%1.1<.16)dot(-len*.1,len*.12,0,RED,2.1)};
/* ================= models: everything faces +x, one unit is one battle unit ================= */
/* a four-engine plane with a high wing and two tail fins. g: the armed one, guns on its right side */
const plane4=(m,g)=>{const c=g?0x565d63:0xa4acb0,d=g?0x474d53:0x8d969b,e=g?0x33383d:0x6b747a;
  m.set(c,MET);loft(m,[[41,-1.6,1.2,1.5],[39,-1.2,3,3.4],[35,-.3,4.9,5],[29,.2,6.1,6.1],[20,.4,6.5,6.5],[-14,.4,6.5,6.5],[-24,1.3,5.7,6],[-36,3.4,3.7,4.1],[-45,5,1.9,2.2]],14,.82);
  /* glass all around the nose */m.set(0x16232b,GL).prof([[37.6,1.9],[33.6,5.15],[30.4,6.35],[30.2,5.4],[33.4,3.5],[37.4,1.1]],-3.3,3.3);both(s=>m.face([[36.6,1.4,s*3.95],[31,2.2,s*5.75],[31,4.1,s*5.3],[35,3.4,s*4]],[30,2,0]));
  /* wheels in their bulges, a stripe of the side's color around the tail */both(s=>{m.set(d,MET);m.at(-2,-4.6,s*5.6,m=>loft(m,[[11,0,.4,.4],[7,0,1.9,1.7],[-7,0,2,1.8],[-12,.6,.5,.5]],8))});
  m.set(0xffffff,TEAM).cyl('x',-30.5,2.62,0,4.86,4.3,3.4,14,0);
  /* wing, one half at a time */const wing=m=>{m.set(c,MET).slab([[9.5,0],[8.2,18],[4.4,51],[-.6,52],[-4.2,50],[-8.4,18],[-9.4,0]],0,1.5,.97);m.set(d,MET);m.box(-9.9,.1,7,-6.6,.9,26);m.box(-7.2,.1,28,-4.2,.8,46);m.set(0xffffff,TEAM).box(-3.4,1.42,43.4,4.1,1.62,49.4);
    for(const[z,x]of[[16.5,7.6],[33.5,5.4]]){m.at(x,-.4,z,m=>{m.set(d,MET);loft(m,[[11.4,0,1.5,1.5],[10,0,2.1,2.1],[4,.1,2.5,2.3],[-6,.5,1.9,1.7],[-11,1,.7,.7]],10);m.set(0x15181a).cyl('x',11.42,0,0,1.35,1.3,.05,10,2);m.set(e,MET);loft(m,[[14.4,0,.1,.1],[13.4,0,.75,.75],[11.4,0,1.2,1.2]],8);m.set(0x1b1d1f).cyl('x',-7.4,-.9,1.6,.7,.8,2.6,7)})}};
  m.at(1,6.1,0,wing,{rx:-.045});m.at(1,6.1,0,wing,{rx:.045,mz:1});
  /* tail */m.set(c,MET).slab([[-37,15.6],[-44.4,17],[-46.6,17],[-46.4,0],[-46.6,-17],[-44.4,-17],[-37,-15.6],[-35,0]],6,7.1,.96);both(s=>{m.set(d,MET).prof([[-36.6,3.6],[-41.4,17],[-46.8,17.6],[-48.2,4.6],[-45,2]],s*16.6-.55,s*16.6+.55);m.set(0xffffff,TEAM).prof([[-39.4,11.6],[-41.3,16.9],[-46.7,17.5],[-47.3,11.9]],s*16.6+(s>0?.5:-.72),s*16.6+(s>0?.72:-.5))});
  if(!g){/* the ramp is down and the hold is dark */m.set(0x101316).face([[-25.4,-4.2,-4.5],[-25.4,-4.2,4.5],[-40.6,2.4,2.5],[-40.6,2.4,-2.5]],[-32,6,0]);m.set(d,MET).at(-25.6,-4.4,0,m=>m.box(-11.5,-.3,-4.1,0,.3,4.1),{rz:.20});m.set(0xffe7b0,LAM).bx(-26.5,-3.6,3.6,.5,.5,.5).bx(-26.5,-3.6,-3.6,.5,.5,.5);both(s=>m.set(0x14181b).box(-19.6,-3.2,s>0?6.3:-6.55,-15.6,2.6,s>0?6.55:-6.3))}
  else{/* ports with the guns, sights and a row of decoy tubes */m.set(0x14171a);for(const[x,w,y,h]of[[17,5,-2,4.4],[3.4,4,-1.6,3.4],[-10,7.4,-2.4,5]])m.box(x-w/2,y,6.1,x+w/2,y+h,6.66);
    m.set(0x24282b,MET);for(let i=0;i<6;i++){const u=i*1.047;m.rod([17+Math.cos(u)*.55,.3+Math.sin(u)*.55,5.4],[17+Math.cos(u)*.55,-.9+Math.sin(u)*.55,14],.24,4)}m.cyl('z',17,-.35,10.2,1,1,.7,8);m.rod([3.4,.2,5.4],[3.4,-1,14.6],.5,6).rod([3.4,-.85,13.2],[3.4,-1.1,15],.72,6);
    m.set(0x2e3337,MET).rod([-10,.1,5.4],[-10,-1.5,15.6],1.02,8,.86);m.set(0x1c1f21,MET).rod([-10,-1.4,14.9],[-10,-1.75,17],1.45,8);m.set(d,MET).ball(31,-5.2,0,1.9,1.9,1.9,10,7);m.set(0x274a57,GL).ball(31.4,-5.4,1.1,1,1.1,1,8,6);m.set(d,MET).ball(-2,7.4,0,5.4,1.6,1.9,10,5);
    m.set(0x1b1e20);both(s=>{for(let i=0;i<5;i++)m.bx(-21-i*1.5,-2.6,s*5.7,1,1.6,1.2)});m.set(0xff5a3a,LAM).bx(-10,2.9,6.5,1.6,.3,.3)}};
V.lifter={b:m=>plane4(m,0),fly:1,props:[[20.4,5.1,17.5],[18.2,4.3,34.5]]};V.orca={b:m=>plane4(m,1),fly:1,props:V.lifter.props};
const PROP=m=>{for(let i=0;i<6;i++)m.at(0,0,0,m=>m.set(0x1d2022).box(-.14,.9,-.5,.14,7.1,.5,{z:.12}).set(0xd8b23c).box(-.15,6.5,-.4,.15,7.3,.4),{rx:i*TAU/6})};
/* ---------- the rope and rescue helicopter: twin engines, open doors, a ring around its tail rotor ---------- */
V.raven={b:m=>{const c=0x6d767a,d=0x555d62,e=0x3c4347;
  m.set(c,MET);loft(m,[[20,5.6,.9,1.2],[18.6,5.9,2.3,2.7],[15,6.6,3.9,4.2],[10.4,7.3,4.8,4.9],[7,7.6,5,5]],12,.74);loft(m,[[-5.6,7.6,5,5],[-11,7.9,4.6,4.5],[-16,8.8,3.2,2.9],[-20,9.5,2,1.7],[-34,10.7,1.15,.95]],12,.74);
  /* between the doors: floor, roof and a dark hold with benches */m.box(-6,2.5,-5,7.4,3.7,5).box(-6,11.2,-4.9,7.4,12.7,4.9,{z:.9});m.set(0x12161a).box(-6,3.7,-.5,7.4,11.3,.5);m.set(0x5a4c34,CLO);both(s=>m.box(-5.4,4.9,s*1.8-.9,6.8,5.5,s*1.8+.9));
  both(s=>{m.set(d,MET).box(-5.9,4,s>0?5:-5.45,-11.4,11,s>0?5.45:-5);m.set(0x1b2a32,GL).box(-10.6,7.2,s>0?5.4:-5.56,-7,10,s>0?5.56:-5.4);m.set(0xffffff,TEAM).box(-5.9,10.9,s>0?4.9:-5.3,7.3,11.5,s>0?5.3:-4.9);/* the arm the rope hangs from */m.set(e,MET).rod([.8,12.4,s*3.4],[.8,12.9,s*7.5],.32,5).bx(.8,12.3,s*7.5,.9,1.2,.9);
    /* engines, intakes, exhausts */m.at(-1,14.2,s*2.9,m=>{m.set(d,MET);loft(m,[[6.4,0,1.2,1.2],[4.6,0,1.65,1.6],[-4,0,1.6,1.5],[-7.4,.2,1,1]],9);m.set(0x101214).cyl('x',6.42,0,0,1.05,1,.05,9,2);m.set(0x26221e,MET).at(-7,.2,0,m=>m.cyl('x',-2.4,0,0,1.05,.9,2.6,8),{ry:s*-.5})});
    /* wheels on stubs */m.set(d,MET);m.at(-2.4,3.1,s*6,m=>loft(m,[[6.4,0,.3,.4],[4,0,1.1,1.3],[-4,0,1.1,1.3],[-7,.3,.3,.4]],8));m.set(0x1e2022,TR).cyl('z',-3.4,1.25,s*6.3-.55,1.25,1.25,1.1,10)});
  m.set(0x1e2022,TR).cyl('z',13.4,1.05,-.7,1.05,1.05,1.4,10);m.set(e,MET).rod([13.4,1,0],[13,4.4,0],.34,5);
  /* windshield, sensor ball and a lamp under the nose */m.set(0x14222a,GL).prof([[19.4,6.6],[15.6,10.3],[11.2,12],[11,11.1],[14.9,8.9],[18.7,6]],-2.9,2.9);both(s=>m.face([[18.2,6.5,s*2.75],[11.2,7.6,s*4.8],[11.2,10.3,s*4.2],[15.2,9.5,s*3.3]],[10,7,0]));m.set(e,MET).ball(18,3.5,1.2,1.2,1.2,1.2,8,6);m.set(0x24505f,GL).ball(18.6,3.4,1.2,.85,.8,.8,8,5);m.set(0xfff4d0,LAM).bx(16.6,2.5,-1.3,1.3,.9,1.3);
  /* mast, cowling, tail with the fan inside a ring */m.set(d,MET).box(-6,12.5,-1.9,6.4,14.9,1.9,{x:1.4,z:.5});m.set(e,MET).cyl('y',.8,14.8,0,1.15,.75,2.4,9);
  m.set(d,MET).prof([[-31,10],[-36.4,20.6],[-41,20.6],[-40.6,9.8]],-.45,.45).slab([[-30,7],[-33.4,7.4],[-33.6,-7.4],[-30,-7]],11.4,11.9,.96);m.set(0xffffff,TEAM).prof([[-35.1,18],[-36.4,20.7],[-41,20.7],[-40.95,18]],-.62,.62);
  m.set(e,MET);{const n=14,r0=4.3,r1=5.2;for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(r,t)=>[-38.6+Math.cos(t)*r,10.6+Math.sin(t)*r];const[ax,ay]=p(r1,a),[bx,by]=p(r1,b),[cx,cy]=p(r0,b),[dx,dy]=p(r0,a);both(s=>m.face([[ax,ay,s],[bx,by,s],[cx,cy,s],[dx,dy,s]],[-38.6,10.6,0]));m.face([[ax,ay,-1],[bx,by,-1],[bx,by,1],[ax,ay,1]],[-38.6,10.6,0]);m.face([[dx,dy,-1],[cx,cy,-1],[cx,cy,1],[dx,dy,1]],[-38.6+Math.cos((a+b)/2)*9,10.6+Math.sin((a+b)/2)*9,0])}}
  m.set(0x1c1c1c).rod([-22,10.6,0],[-22,14.4,0],.1,3,.05)},
 rotor:m=>{m.set(0x25282b,MET).cyl('y',0,-.2,0,1.5,1.2,1.1,9);for(let i=0;i<5;i++)m.at(0,.5,0,m=>{m.set(0x3a3f42,MET).box(.8,-.22,-.3,4.4,.22,.3);m.set(0x1e2123).box(4,-.09,-.95,24.4,.09,.75);m.set(0xd8b23c).box(23.2,-.1,-.95,25.6,.1,.75)},{ry:i*TAU/5})},rx:.8,ry:17.3,tail:[-38.6,10.6,0],mz:16,my:5,fly:1};
const FAN=m=>{m.set(0x3c4347,MET).cyl('z',0,0,-.7,1,1,1.4,8);for(let i=0;i<8;i++)m.at(0,0,0,m=>m.set(0x202326).box(-.36,.8,-.1,.36,4.1,.1),{rz:i*TAU/8})};
/* ---------- parachutes: a round canopy of twelve panels with its lines. The middle of the dome is the origin, the harness hangs at LINE below it ---------- */
const LINE=12.6,GORE=(m,R0,Hh,cols,lo,lines=1,flat=null)=>{const n=12,rows=lo?3:5,th=t=>.05+t*1.40,pt=(t,a,f)=>{const q=th(t),g=1+.055*Math.sin(f*Math.PI)*t,r=R0*Math.sin(q)/Math.sin(1.45)*g*(t>.96?.965:1),y=Hh*Math.cos(q)-Hh*.22+.3*Math.sin(f*Math.PI)*t;return flat?flat(t,a,r):[Math.cos(a)*r,y,Math.sin(a)*r]},sub=lo?[0,1]:[0,.5,1];
  const sheet=(k,dir)=>{for(let g=0;g<n;g++){const[c,mt]=cols[g%cols.length],b=m.v.length,w=sub.length,rgb=[c>>16&255,c>>8&255,c&255].map(v=>v*k);m.m=mt;for(let j=0;j<=rows;j++)for(const f of sub){const t=j/rows,a=(g+f)/n*TAU,p=pt(t,a,f),e=pt(Math.min(1,t+.04),a,f),o=pt(Math.max(0,t-.04),a,f),u=[e[0]-o[0],e[1]-o[1],e[2]-o[2]],v=[-Math.sin(a),0,Math.cos(a)];let N=G3.norm(G3.cross(v,u));if(N[1]<0&&!flat||flat&&N[1]<0)N=N.map(q=>-q);/* the panels bulge between their seams */const s=(f-.5)*.55;N=G3.norm([N[0]-Math.sin(a)*s,N[1],N[2]+Math.cos(a)*s].map(q=>q*dir));m.put(m.pt(dir>0?p:[p[0]*.985,p[1]-.12,p[2]*.985]),m.dir(N),rgb,Math.round(20+t*t*170))}
      for(let j=0;j<rows;j++)for(let i=0;i<w-1;i++){const a=b+j*w+i;m.ring4(a,a+1,a+w+1,a+w)}}};sheet(1,1);if(!lo&&!flat)sheet(.5,-1);
  if(lines&&!lo&&!flat){m.set(0xd8d4c4,0);for(let g=0;g<n;g++){const a=g/n*TAU,p=pt(1,a,0);m.rod(p,[0,-LINE,Math.sin(a)*.55],.075,3)}}};
/* lying on the ground: a crumpled sheet with its folds */
const HEAP=k=>{const Q=D.noise('heap'+k);return(t,a,r)=>{const x=Math.cos(a),z=Math.sin(a),q=.72+.55*(Q.n2(x*1.3+k*5,z*1.3)*.5+.5);return[x*r*q,.35+(1-t*.8)*.9*(Q.n2(x*r*.45+9,z*r*.45)*.5+.9)+.55*(Q.n2(x*r*1.1,z*r*1.1+k)*.5+.5),z*r*q*1.15]}};
const SAND=[0xd6cdb0,CHU],OLIV=[0x8f9670,CHU],SIDE=[0xffffff,CHT],SILK=[SAND,SIDE,SAND,OLIV],LOAD=[[0xe4ded0,CHU],[0xe4ded0,CHU],SIDE,[0xe4ded0,CHU],[0xe4ded0,CHU],OLIV],DROG=[[0xe8e2d4,CHU],[0xd2502c,CHU]];
const CHUTE={silk:(m,lo)=>GORE(m,9.4,6.6,SILK,lo),load:(m,lo)=>GORE(m,15.5,9.6,LOAD,lo),drogue:(m,lo)=>GORE(m,6.6,5,DROG,lo),heap0:m=>GORE(m,9.6,1,SILK,0,0,HEAP(0)),heap1:m=>GORE(m,9.6,1,SILK,0,0,HEAP(1)),pile:m=>GORE(m,15.5,1,LOAD,0,0,HEAP(2))};
S.cloth30=function(k){const lo=this.low||this.lite&&this.cam.z<1.6||this.cam.z<1.25&&this.v.w<1000;return G3.mesh('C30'+k+(lo?'~':''),m=>CHUTE[k](m,lo))};
/* ---------- people. In metres, both hands on the weapon, the last byte names the moving part like everybody else's ---------- */
const figure=(m,lo,o)=>{const n=lo?4:6,put=(c,b,mt=0)=>m.set(c,mt,b);
  both(s=>{const b=s<0?2:4,z=s*.095;put(o.legs,b).rod([0,.95,z],[.01,.50,z*1.1],o.slim?.082:.094,n,.072);put(o.legs,b+1).rod([.01,.52,z*1.1],[-.01,.12,z*1.15],.068,n,.052);put(o.shoe,b+1).box(-.10,0,z*1.15-.052,.175,.115,z*1.15+.052,{x:.03,d:-.01});if(o.skirt)put(o.skirt,b).rod([0,.98,z*.9],[.02,.56,z*1.25],.13,n,.155)});
  put(o.hip||o.legs,0).box(-.115,.86,-.15,.115,1.06,.15,{x:-.01,z:-.02});put(o.body,0).box(-.12,1.02,-.17,.125,1.46,.17,{x:.02,z:-.03});
  put(o.skin,1,0).cyl('y',0,1.44,0,.055,.05,.12,n);m.ball(.015,1.635,0,.098,.115,.088,lo?6:8,lo?4:6)};
const gun=(m,lo,g=0x26282a)=>{m.set(g,0,6).box(-.02,1.345,.012,.52,1.415,.062).box(-.24,1.30,.018,.0,1.40,.056);m.cyl('x',.5,1.385,.037,.016,.014,.40,5);if(!lo)m.set(g,0,6).box(.16,1.20,.02,.235,1.35,.054,{d:.03}).bx(.12,1.415,.037,.14,.055,.03)};
/* a paratrooper: sand smock, harness, the big pack on his back and the small one in front, a helmet cover in the color of his side */
const PARA={legs:0x5d5a41,body:0xa08a5a,shoe:0x3a2618,skin:0xb98563,hip:0x5d5a41};
const paraMan=(m,lo)=>{const n=lo?4:6;figure(m,lo,PARA);m.set(0x2f3a2c,0,0);both(s=>{m.box(-.14,1.0,s*.105-.03,.145,1.47,s*.105+.03,{x:.012});m.set(0x2f3a2c,0,s<0?2:4).cyl('y',0,.80,s*.095,.103,.105,.05,n,0);m.set(0x2f3a2c,0,0)});
  /* main pack and reserve */m.set(0x53603f,0,0).box(-.42,.98,-.19,-.14,1.50,.19,{x:.05,z:.03}).box(.13,.94,-.15,.27,1.14,.15,{x:.02,z:.02});m.set(0xc8b88a,0,0).box(-.435,1.30,-.10,-.40,1.38,.10);if(!lo)m.set(0xb8382a,0,0).bx(.28,1.02,.11,.03,.07,.05);
  m.set(0xffffff,TEAM,0);both(s=>m.box(-.05,1.29,s>0?.195:-.225,.07,1.40,s>0?.225:-.195));
  m.set(0xa6a6a6,TEAM,1).ball(0,1.665,0,.148,.136,.136,lo?6:10,lo?2:4,0,1);m.set(0x3c3a2c,0,1).cyl('y',.012,1.640,0,.155,.149,.035,lo?6:10,3);if(!lo)m.set(0x15181a,0,1).box(.10,1.665,-.075,.155,1.715,.075);
  both(s=>{const h=s<0?.62:.36;m.set(PARA.body,0,6).rod([0,1.41,s*.205],[.15,1.22,s*.235],.062,n,.054).rod([.15,1.22,s*.235],[h-.05,1.355,s*.06],.052,n,.042);m.set(0x4a3b26,0,6).bx(h,1.325,s*.03,.09,.075,.06)});gun(m,lo)};
/* people without a weapon: six ways to be dressed for an ordinary day. Arms hang down when the shared poses leave them alone and go up over the head */
const WEAR=[{body:0xc43c30,legs:0x33415c,shoe:0xe6e2d8,hair:0x2a1c14,skin:0xc48f6a,arm:0xc43c30},{body:0xe7ddc8,legs:0x6a5238,shoe:0x3a2a1c,hair:0x6b4526,skin:0xd9a783,arm:0xe7ddc8,long:1},{body:0x3f78b0,legs:0x2c2f36,shoe:0x1c1d20,hair:0x14100e,skin:0x7a4c33,arm:0x3f78b0},
  {body:0xe2b33c,legs:0x4a5a6a,shoe:0x6a4a30,hair:0xb9b4aa,skin:0xcf9d78,arm:0xe2b33c},{body:0x8a4f8e,legs:0xc9a07c,shoe:0x5a2f3a,hair:0x3a2418,skin:0xa9714e,arm:0x8a4f8e,skirt:0x8a4f8e,long:1,slim:1},{body:0x4f8a5c,legs:0x8a7a5c,shoe:0x2a2420,hair:0x8a5a2c,skin:0xe0b090,arm:0xe0b090,cap:0xd8d2c0}];
const SWAY=.62,civMan=i=>(m,lo)=>{const o=WEAR[i%6],n=lo?4:6;figure(m,lo,o);m.set(o.hair,0,1).ball(-.012,1.665,0,.118,.112,.108,lo?6:9,lo?2:3,0,1);if(o.long)m.set(o.hair,0,1).box(-.135,1.44,-.085,-.06,1.70,.085);if(o.cap)m.set(o.cap,0,1).ball(0,1.69,0,.128,.095,.118,8,3,0,1).box(.07,1.69,-.07,.22,1.715,.07);if(i%3===2)m.set(0x3a4a3c,0,0).box(-.30,1.08,-.13,-.12,1.44,.13,{x:.03,z:.02});
  const c=Math.cos(SWAY),s0=Math.sin(SWAY),P=(l,out)=>[s0*l,1.41-c*l,out];both(s=>{m.set(o.arm,0,6).rod(P(0,s*.20),P(.30,s*.235),.056,n,.048);m.set(o.arm===o.skin?o.skin:o.arm,0,6).rod(P(.29,s*.235),[P(.55,0)[0]+.05,P(.55,0)[1],s*.215],.046,n,.036);m.set(o.skin,0,6).bx(P(.58,0)[0]+.05,P(.60,0)[1],s*.21,.07,.10,.06)})};
/* the same soldier with both hands over his head and the weapon tied to his side: under a canopy, or on a rope */
const hang=(base,k)=>(m,lo)=>{const t=new G3.MB(),to=new Map(),n=lo?4:6;base(t,lo);for(let i=0;i<t.i.length;i+=3){if(t.v[t.i[i]][10]===6)continue;for(let j=0;j<3;j++){const q=t.i[i+j];if(!to.has(q)){to.set(q,m.v.length);m.v.push(t.v[q])}m.i.push(to.get(q))}}
  const dark=k==='special'||k==='sniper'||k==='fbi'||k==='cia',cl=k==='para'?[PARA.body,0]:k==='fbi'?[0x2b3a5c,0]:k==='cia'?[0x2d3136,0]:[0x767676,CLO];both(s=>{m.set(cl[0],cl[1],6).rod([0,1.41,s*.185],[.12,1.66,s*.17],.060,n,.052).rod([.12,1.66,s*.17],[.13,1.94,s*.07],.050,n,.040);m.set(dark?0x1b1c1d:0x5c5240,0,6).bx(.13,1.92,s*.05,.09,.11,.08)});m.set(0x1f2123,0,0).rod([-.05,.72,.25],[.02,1.38,.23],.032,4).bx(-.02,1.0,.255,.10,.16,.05)};
const man0=K.man,base30=k=>k==='para'?paraMan:k.startsWith('civ')?civMan(+k[3]||0):(m,lo)=>man0(k,lo)(m);
K.man=(kind,lo)=>{kind=kind||'rifle';const x=kind.endsWith('X'),k=x?kind.slice(0,-1):kind;if(!x&&k!=='para'&&!k.startsWith('civ'))return man0(kind,lo);const f=x?hang(base30(k),k):base30(k);return m=>f(m,lo)};
/* no two people in a group wear the same */
const mesh0=S.manMesh;S.manMesh=function(k){return mesh0.call(this,k==='civ'?'civ'+((this.who30=(this.who30||0)+1)+(this.grp30||0))%6:k)};
/* ================= the clock of the picture: battle time, smooth between two steps, and it keeps running when the battle is over ================= */
const frame0=S.frame;S.frame=function(dt,al,gdt){const b=this.b;this.dt30=gdt;if(b.phase==='fight')this.T30=b.t-(1-C(al,0,1))/30;else if(b.phase==='end')this.T30=Math.max(this.T30||0,b.t-1/30)+gdt*.78;else this.T30=b.t;this.who30=0;return frame0.call(this,dt,al,gdt)};
/* what this file remembers about one battle */
S.sky=function(){return this.sky30||(this.sky30={passes:[],jumps:new Map(),drops:new Map(),cloth:[],heli:[],late:[],hot:[],cars:null})};
const over=S.free;S.free=function(){this.sky30=null;this.cloud30?.free?.();this.cloud30=null;return over.call(this)};
/* how high roofs and big solid blocks reach, so nobody flies through a tower */
const TALL=new Map(),tall=k=>{if(TALL.has(k))return TALL.get(k);let y=14;const B=K.B[k];if(B)try{if(B.h)y=B.h;else{const m=new G3.MB();B.f(m);y=0;for(const v of m.v)y=Math.max(y,v[1])}}catch(e){}TALL.set(k,y);return y};
S.tops30=function(){if(this.tp30)return this.tp30;const L=this.tp30=[];for(const e of this.st.houses)L.push({x:e.x,z:e.z,r:Math.max(e.h[2],e.h[3])*.72,y:e.y+e.tall,e});for(const q of this.b.terra.blocks||[])L.push({x:q.x,z:q.y,r:Math.max(q.w,q.h)*.62,y:this.at(q.x,q.y)+tall(q.k)*(q.s||1)});return L};
S.above30=function(x,z,m=0){let y=this.at(C(x,-190,700),C(z,-290,890));for(const q of this.tops30())if(!(q.e&&q.e.gone)&&Math.abs(q.x-x)<q.r+m&&Math.abs(q.z-z)<q.r+m)y=Math.max(y,q.y);return y};
/* the roof of a house somebody lands on: height of its top, and where its hatch is */
S.roof30=function(i){const e=this.st.houses[i];if(!e||e.gone)return null;if(!this.hs&&this.housing)this.housing();const o=this.hs?.[i];if(o){const P=o.P,h=e.h,fl=C(h.fl||1,1,P.n),gb=P.roof.k==='gable'&&!h.sh;return{y:e.y+(P.F[fl]+(gb?P.roof.h*.86:.15))*e.s[1],o,e,rx:P.a*e.s[0]*(gb?.55:.7),rz:P.b*e.s[2]*(gb?.10:.66),a:e.a,fl}}return{y:e.y+(e.top||e.tall),o:null,e,rx:5,rz:4,a:e.a,fl:1}};
/* ================= planes on their way across ================= */
/* t: when it is over the spot x,z. It comes in fast from outside the picture, slows down for the drop and climbs away */
class Pass{constructor(o){Object.assign(this,{k:'lifter',h:132,v:165,turn:R()<.5?-1:1,seed:R(),spin:R()*6,B:new Body(0,0,0)},o);const c=Math.cos(this.a),s=Math.sin(this.a),out=(x,z,dx,dz)=>{const u=dx<-1e-3?(x+110)/-dx:dx>1e-3?(W+110-x)/dx:1e9,v=dz<-1e-3?(z+130)/-dz:dz>1e-3?(H+120-z)/dz:1e9;return Math.min(u,v)};const L=Math.max(.5,this.t-this.t0),d=C(out(this.x,this.z,-c,-s),this.v*L,1000);this.k0=(d-this.v*L)/(L*L);this.c=c;this.s=s}
  at(T){const q=T-this.t,d=q<0?-(this.v*-q+this.k0*q*q):this.v*q+46*q*q,o=q>.7?(q-.7)**2.2*13*this.turn:0;return[this.x+this.c*d-this.s*o,this.h+(q>.9?(q-.9)**2*9:0)-(q<0?0:0),this.z+this.s*d+this.c*o,q]}
  gone(T){if(T<this.t+.5)return false;const p=this.at(T);return p[0]<-170||p[0]>W+170||p[2]<-230||p[2]>H+190||T>this.t+9}
  draw(S,T,dt){const p=this.at(T),e=this.at(T+.06),q=p[3],a=Math.atan2(e[2]-p[2],e[0]-p[0]),bank=q>.7?this.turn*C((q-.7)*.55,0,.62):Math.sin(T*.9+this.seed*6)*.03,g=Math.max(0,S.at(C(p[0],-190,700),C(p[2],-290,890)));this.g=ease(this.g??g,g,1-Math.exp(-dt*1.2));
    const B=this.B.set(p[0],p[1]+this.g,p[2],a,q>.9?C((q-.9)*.12,0,.24):C(-.02+q*-.02,-.03,.10),bank,.92);S.craft30(this.k,B,S.tc30(this.side),0,this.seed,this.spin+=dt*38);S.nav30(B,104,84,this.seed);this.p=p;return B}}
S.tc30=function(s){return this['rgb30'+s]||(this['rgb30'+s]=G3.rgb(this.v.col[s][0]))};
/* too close to the eye it would only be a wall of metal */
S.near30=function(x,y,z,m){const e=this.cam.e;return e&&hyp(x-e[0],y-e[1],z-e[2])<m};
/* any of our aircraft with everything on it that turns */
S.craft30=function(k,B,tc,w=0,seed=.3,spin=0){if(this.near30(B.x,B.y,B.z,70))return;const D2=this.dyn,M=V[k];addM(D2,G3.mesh('V'+k,M.b),B.M,B.x,B.y,B.z,B.s,tc,w,1,seed,.05);if(this.v.still)spin=seed;
  if(M.props){const P=G3.mesh('R30prop',PROP);M.props.forEach(([x,y,z],i)=>{for(const s of[-1,1])part(D2,P,B,x,y,z*s,turn3(0,0,spin*s*(1+i*.03)+i),tc,w)})}
  if(M.rotor){part(D2,G3.mesh('R'+k,M.rotor),B,M.rx,M.ry,0,turn3(spin,0,0),tc,w*.5);part(D2,G3.mesh('Rfan30',FAN),B,...M.tail,mul3([1,0,0,0,1,0,0,0,1],[Math.cos(spin*2.3),-Math.sin(spin*2.3),0,Math.sin(spin*2.3),Math.cos(spin*2.3),0,0,0,1]),tc,w*.5)}};
/* ================= parachutes ================= */
const{FLY,FALL}=D.JUMP,HIGH=132,VEH=t=>t&&!(D.BU[t]?.ar===0);
/* squads that go at about the same moment along about the same line share a plane */
S.pass30=function(o){const Y=this.sky(),T=this.T30??this.b.t;let best=null,m=105;for(const p of Y.passes){if(p.side!==o.side||p.k!=='lifter'||p.moab||Math.abs(wrap(p.a-o.a))>1.3||p.n>5)continue;const q=p.at(o.t),d=hyp(q[0]-o.x,q[2]-o.z);if(d<m){m=d;best=p}}
  if(!best){/* more than four in the sky looks like a raid: the nearest one takes them along */const L=Y.passes.filter(p=>p.side===o.side&&!p.moab&&p.t>T);if(L.length>3){let m2=1e9;for(const p of L){const q=p.at(o.t),d=hyp(q[0]-o.x,q[2]-o.z);if(d<m2){m2=d;best=p}}}}
  if(!best){best=new Pass({...o,t0:T,n:0,h:HIGH+(Y.passes.length%3)*13});Y.passes.push(best);this.fly30?.(best)}best.n++;return best};
/* where a squad stands when it has landed, man by man */
S.slots30=function(r,x,z,s,n){const a=s?Math.PI/2:-Math.PI/2,ca=Math.cos(a),sa=Math.sin(a),k=1.12*(1+((this.big||1)-1)*.55),L=[],SL=[[5,-3],[1,7],[-3,-10],[-7,3],[-11,-5],[-10,10]];for(let i=0;i<n;i++){const m=r?.men?.[i],f=m?m.f:SL[i%6][0],l=m?m.l:SL[i%6][1];L.push([x+(ca*f-sa*l)*k,z+(sa*f+ca*l)*k])}return L};
/* one load on its way down: a squad, or a vehicle */
S.drop30=function(key,o){const Y=this.sky(),n=o.veh?1:o.n,p=this.pass30({x:o.x,z:o.z,a:o.a,t:o.t,side:o.s}),L=o.veh?[[o.x,o.z]]:this.slots30(o.r,o.x,o.z,o.s,n),J={...o,p,men:L.map(([x,z],i)=>({i,x,z,te:o.t+(i-(n-1)/2)*.15+(o.veh?.1:0),land:o.due+(o.veh?0:(i*.37%1-.35)*.42),ph:R()*6,amp:rr(.16,.34),w:rr(2.1,2.9),turn:rr(-.9,.9),seed:R(),open:0}))};
  if(o.r?.men)o.r.men.forEach((m,i)=>{const q=J.men[i];if(q){q.m=m;m.up30=q}});Y.jumps.set(key,J);return J};
S.jumps30=function(T,dt){const b=this.b,Y=this.sky(),fx=this.fx;
  for(const u of b.units)if(u.jump&&!Y.jumps.has(u.id)){const r=this.units.get(u.id),j=u.jump,veh=VEH(u.t);this.drop30(u.id,{u,r,t0:j.t0,t:j.t0+FLY,due:j.due,x:j.x,z:j.y,a:j.a,s:u.s,veh:veh?u.t:0,n:r?.n||6,tc:this.tc30(u.s),kind:'para'})}
  /* the older drop: two teams and a robot, all within two seconds, so the plane comes across the short way */
  for(const q of b.airDrops||[])if(!q.seen30){q.seen30=1;const t=b.t+.95,side=q.x<W/2?0:Math.PI;this.drop30('a'+(this.an30=(this.an30||0)+1),{row:q,t0:b.t,t:Math.min(t,q.due-1.35),due:q.due,x:q.x,z:q.y,a:side+(q.s?.25:-.25),s:q.s,veh:VEH(q.t)?q.t:0,n:5,tc:this.tc30(q.s),kind:'para'})}
  for(const[k,J]of Y.jumps){let busy=0;const big=this.big||1,now=T;
    /* the spot they are coming down on */if(T<J.due){const f=C((J.due-T)/(J.due-J.t0),0,1),c=this.tint(J.s),R2=J.veh?24:21;fx.discs.put(J.x,J.z,R2,2,c[0],c[1],c[2],.75*C((T-J.t0)*3,0,1));fx.discs.put(J.x,J.z,4+(R2-4)*f,1,c[0],c[1],c[2],.55)}
    for(const q of J.men){if(q.done)continue;busy=1;if(now<q.te)continue;if(!q.from){const P=J.p.at(q.te),s=J.veh?0:q.i%2?-1:1;q.from=[P[0]-J.p.s*s*5-J.p.c*(J.veh?30:14),P[1]+(J.p.g||0)-5,P[2]+J.p.c*s*5-J.p.s*(J.veh?30:14)];q.v=[J.p.c*J.p.v,J.p.s*J.p.v]}
      const g=this.ground(q.x,q.z),t=now-q.te,Tm=Math.max(.6,q.land-q.te),f=C(t/Tm,0,1),op=J.veh?.42:.34,o=C((t-op)/.30,0,1);
      if(f>=1){q.done=1;this.down30(J,q,g);continue}
      /* out of the door with the speed of the plane, a short fall, then the canopy takes hold and he steers for his spot */
      const e=1-Math.exp(-t*2.6),X0=q.from[0]+q.v[0]*.30*e,Z0=q.from[2]+q.v[1]*.30*e,w=f*f*(3-2*f),x=mix(X0,q.x,w),z=mix(Z0,q.z,w),h0=q.from[1]-g,fall=Math.min(1,f+.10*Math.sin(Math.min(1,f*1.6)*Math.PI)),y=g+h0*(1-fall),dx=(q.x-X0)*6*f*(1-f)/Tm,dz=(q.z-Z0)*6*f*(1-f)/Tm;
      if(o>0&&!q.open){q.open=1;N?.play?.(J.veh?'chute1':'chute0',x,z,J.veh?.5:.30,rr(.9,1.12));for(let i=0;i<(this.low?1:3);i++)fx.put(x,y+14*big,z,rr(-6,6),rr(-2,6),rr(-6,6),3,8,.35,[240,238,228,.34],[240,238,228,0],10,0,{drag:2})}
      const sw=q.amp*(1-f*.55)*(o<1?1.2:1),p1=C(Math.sin(now*q.w+q.ph)*sw+dx*.0042*Math.cos(q.turn)*0,-.5,.5),r1=Math.cos(now*q.w*.83+q.ph*1.7)*sw*.8,ya=(J.s?Math.PI/2:-Math.PI/2)+q.turn*(1-f);
      J.veh?this.cargo30(J,q,x,y,z,ya,p1*.35,r1*.35,o,now,f):this.rider30(J,q,x,y,z,ya,p1,r1,o,now,t,big)}
    if(!busy&&(T>J.due+.6)){Y.jumps.delete(k);if(J.r?.men)for(const m of J.r.men)m.up30=null}}};
/* how far a canopy is open: a ribbon, then it snaps wide, a little too wide, and breathes */
const puff=(o,t,ph)=>{const k=o<=0?0:o<1?o*o*(3-2*o)*1.16:1+.16*Math.exp(-(t)*5)*Math.cos(t*13)+.025*Math.sin(t*4+ph);return[Math.max(.10,k),o<1?1.5-.55*o:1+.10*Math.exp(-t*5)*-Math.cos(t*13),Math.max(.10,k)]};
const HANGQ=[.30,-.45,.12,-.30,.03,0,0],FREEQ=[.55,-.9,.35,-.8,.12,-.35,0];
S.rider30=function(J,q,x,y,z,a,p,ro,o,now,t,big){const s=big*.98,B=(q.B||(q.B=new Body(0,0,0))).set(x,y+(LINE+6.6)*s,z,a,p,ro,s),h=B.W(0,-LINE,0),Q=q.Q||(q.Q=[...FREEQ]),to=o>.3?HANGQ:FREEQ;for(let i=0;i<7;i++)Q[i]=ease(Q[i],to[i]+(i<4?Math.sin(now*2.2+q.ph+i)*.10:0),.16);
  const S0=MS*(q.m?.k||1)*big,mesh=this.manMesh((J.row&&J.kind==='para'?'para':J.r?.kind||'para')+'X');this.men.man(mesh,h[0]+Math.cos(a)*-.12*S0,h[1]-1.9*S0,h[2]+Math.sin(a)*-.12*S0,a,Q,S0,J.tc);
  if(o>0||t>.12){const k=puff(o,Math.max(0,t-.64),q.ph),M=B.M;if(o<=0){/* still a ribbon that trails behind him */const b2=B.W(0,-LINE+1,0);addM(this.dyn,this.cloth30('silk'),turn3(a,.5,0),b2[0],b2[1]+6*s,b2[2],[.10*s,1.2*s,.10*s],J.tc,0,0,q.seed,0)}else{const lift=LINE*(k[1]-1)*s*.0;addM(this.dyn,this.cloth30('silk'),M,B.x,B.y+lift,B.z,[k[0]*s,k[1]*s,k[2]*s],J.tc,0,0,q.seed,0)}}};
/* a vehicle on its pallet under three big ones that lean away from each other */
S.cargo30=function(J,q,x,y,z,a,p,ro,o,now,f){const t=J.veh,M=V[t],D2=this.dyn,s=1.04*(this.big||1),B=(q.B||(q.B=new Body(0,0,0))).set(x,y+1.5,z,a,p,ro,s);if(t==='walker'){part(D2,G3.mesh('Vwalker',M.b),B,0,0,0,null,J.tc,0,q.seed);part(D2,G3.mesh('Hwalker',M.h),B,M.hx,M.hy,0,null,J.tc,0,q.seed);for(let i=0;i<4;i++)part(D2,G3.mesh('Lwalker'+(i%2),m=>i%2?M.leg(m):m.at(0,0,0,M.leg,{mz:1})),B,i<2?6:-6.4,10.4,i%2?4.6:-4.6,turn3(0,.25,0),J.tc)}
  else{part(D2,G3.mesh('V'+t,M.b),B,0,0,0,null,J.tc,0,q.seed);if(M.h)part(D2,G3.mesh('H'+t,M.h),B,M.hx,M.hy,0,null,J.tc,0,q.seed)}part(D2,G3.mesh('Ppallet30',m=>{m.set(0x8a7a58,7).box(-18,-1.6,-9.4,18,-.4,9.4);m.set(0xb9a25a,CLO);for(const x of[-10,0,10])m.box(x-.7,-1.7,-9.8,x+.7,-.2,9.8)}),B,0,0,0,null,GREY);
  if(o<=0)return;const top=B.W(0,20,0),n=3;for(let i=0;i<n;i++){const k=puff(C(o*1.15-i*.08,0,1),Math.max(0,now-q.te-.75),q.ph+i*2),w=i/n*TAU+.5+Math.sin(now*.8+q.ph)*.2,lean=.34*Math.min(1,o*1.3)+Math.sin(now*1.5+i*2)*.05,s2=.92*s,q2=this.fly31||(this.fly31=new Body(0,0,0)),h=(LINE+14)*s2*1.25,cx=top[0]+Math.cos(w)*Math.sin(lean)*h,cz=top[2]+Math.sin(w)*Math.sin(lean)*h,cy=top[1]+Math.cos(lean)*h;
    addM(D2,this.cloth30('load'),mul3(turn3(w,0,0),turn3(0,-lean,0)),cx,cy,cz,[k[0]*s2,k[1]*s2,k[2]*s2],J.tc,0,0,q.seed+i*.3,0);const e=[mix(top[0],cx,.52),mix(top[1],cy,.52),mix(top[2],cz,.52)];strand(D2,top,e,.16,GREY);if(!i)for(const[u,v]of[[12,6],[12,-6],[-12,6],[-12,-6]])strand(D2,B.W(u,2,v),top,.11,GREY)}};
/* feet on the ground. The cloth goes on a little with the wind and falls in a heap */
S.down30=function(J,q,g){const Y=this.sky(),fx=this.fx,big=this.big||1,a=R()*TAU;if(J.veh){for(let i=0;i<(this.low?8:20);i++){const w=i/20*TAU;fx.put(q.x+Math.cos(w)*10,g+1.4,q.z+Math.sin(w)*10,Math.cos(w)*rr(30,58),rr(1,5),Math.sin(w)*rr(30,58),4,rr(10,16),rr(.9,1.6),[...this.soil,.5],[...this.soil,0],10,0,{drag:2.4})}fx.chunk(q.x,g,q.z,5,26,0,.7);this.shake(q.x,q.z,2.4);N?.play?.('thud',q.x,q.z,.7,.7);for(let i=0;i<3;i++)Y.cloth.push({k:'load',h:'pile',x:q.x,z:q.z,wa:i/3*TAU+a,d:rr(20,28),t:0,a:a+i*2,tc:J.tc,s:.86*big,seed:R(),y0:g+34,T:rr(6,8)})}
  else{for(let i=0;i<3;i++)fx.put(q.x+rr(-2,2),g+.8,q.z+rr(-2,2),rr(-9,9),rr(2,5),rr(-9,9),1.2,rr(3,5),.7,[...this.soil,.4],[...this.soil,0],10,0,{drag:2});Y.cloth.push({k:'silk',h:'heap'+(q.i%2),x:q.x,z:q.z,wa:Math.atan2(this.wz,this.wx)+rr(-.7,.7),d:rr(8,13),t:0,a,tc:J.tc,s:big*.98,seed:q.seed,y0:g+(LINE+6)*big,T:rr(4.5,7)});if(q.i===0)N?.play?.('thud',q.x,q.z,.2,1.2);
    const m=q.m;if(m){m.up30=null;m.x=q.x;m.z=q.z;m.y=g;m.a=J.s?Math.PI/2:-Math.PI/2;m.run=0}}if(Y.cloth.length>90)Y.cloth.splice(0,Y.cloth.length-90)};
S.cloths30=function(dt){const Y=this.sky30;if(!Y)return;const D2=this.dyn;let k=0;for(const c of Y.cloth){c.t+=dt;const t=c.t,f=C(t/.75,0,1),e=f*f*(3-2*f),x=c.x+Math.cos(c.wa)*c.d*e,z=c.z+Math.sin(c.wa)*c.d*e,g=this.ground(x,z),out=C((t-c.T)/1.5,0,1);if(out>=1)continue;
    if(f<1)addM(D2,this.cloth30(c.k),mul3(turn3(c.wa,0,0),turn3(0,-e*1.15,0)),x,mix(c.y0,g+1.5,f*f),z,[c.s*(1+.15*e),c.s*(1-.72*e),c.s*(1-.1*e)],c.tc,0,0,c.seed,0);else D2.add(this.cloth30(c.h),x,g+.15+.25*Math.max(0,Math.sin(t*3+c.seed*9))*this.b_wind30(),z,c.a,0,0,[c.s,c.s*(1-.3*out),c.s],c.tc,0,out,c.seed,0);Y.cloth[k++]=c}Y.cloth.length=k};
S.b_wind30=function(){return this.b.sky==='dust'||this.b.c.storm?1.6:.6};
/* ================= helicopters that hang over a street, and the ones that land ================= */
S.beam30=function(a,b,r0,r1,rgb,i){if(D.N3?.beam){D.N3.beam(this,a[0],a[1],a[2],b[0],b[1],b[2],r0,r1,rgb,i);return}const l=hyp(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l],c=rgb.map(v=>C(v*255,0,255));
  for(const[w,k]of[[.55,.10],[.95,.06]])this.spr30((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r1*w,[...c,k*i],15,1,{v:d,len:l/2});this.spr30(a[0],a[1],a[2],r0*2.2,[...c,.9]);if(this.dt30>0)this.fx.light(b[0],b[2],r1*2.1,rgb,i*1.1,this.dt30*1.5)};
/* dust, leaves and spray that the rotor drives outward over the ground. k: how close it is */
S.wash30=function(x,z,y,k,dt,F){if(!(dt>0)||k<.06||this.v.still)return;const fx=this.fx,b=this.b,low=this.low||this.lite,wet=b.terra.wet(x,z)>-3,g=wet?-2:y,soil=F?.roof?[168,162,150]:this.soil,d9=F?.roof?.5:C(this.dusty||.8,.25,1.2);
  F.ring=(F.ring||0)-dt;if(F.ring<=0){F.ring=low?.42:.24;const n=low?9:18,o=R()*TAU;for(let i=0;i<n;i++){const a=o+i/n*TAU,c=Math.cos(a),s=Math.sin(a),v=rr(54,70);if(wet)fx.put(x+c*9,g+1,z+s*9,c*v,rr(4,9),s*v,2.6,rr(9,13),.9,[222,234,238,.5*k],[222,234,238,0],10,0,{drag:1.5});else fx.put(x+c*8,g+1.3,z+s*8,c*v,rr(1,3.5),s*v,2.6,rr(9,14),rr(.95,1.35),[...soil,.40*k*d9],[...soil,0],10,0,{drag:1.7,soft:1.6})}}
  let n=dt*(low?8:26)*k;while(n>0){if(R()<n){const a=R()*TAU,d=rr(5,24),c=Math.cos(a),s=Math.sin(a),v=rr(26,58);if(wet)fx.put(x+c*d,g+.6,z+s*d,c*v,rr(10,26),s*v,.7,rr(1.6,3),rr(.5,.9),[232,242,246,.75],[226,238,244,0],13,0,{g:46,len:rr(2,4)});else if(F?.leaf&&R()<.30)fx.put(x+c*d,g+rr(1,9),z+s*d,c*v*.9,rr(5,17),s*v*.9,.9,.6,rr(.9,1.8),[112,124,60,1],[98,98,52,0],11,0,{g:17,drag:.8,vr:rr(-9,9)});else fx.put(x+c*d,g+1,z+s*d,c*v,rr(2,10),s*v,1.6,rr(5,9),rr(.5,1),[...soil,.34*k*d9],[...soil,0],R()*4|0,0,{drag:1.6,vr:rr(-2,2)})}n-=1}};
const SWP=(T,k)=>Math.sin(T*1.13+k)*.6+Math.sin(T*.47+k*2)*.4;
S.plan30=function(r){const L=r.u.lift,rf=L.k==='rope'&&L.i>=0?this.roof30(L.i):null,y0=rf?rf.y:Math.max(this.ground(L.x,L.y),-2),[hx,hz]=L.home,n=24,P=[],ds=hyp(L.x-hx,L.y-hz)/n;for(let i=0;i<=n;i++){const x=mix(hx,L.x,i/n),z=mix(hz,L.y,i/n);P.push(Math.max(this.at(C(x,-190,700),C(z,-290,890))+36,this.above30(x,z,22)+11))}for(let i=1;i<=n;i++)P[i]=Math.max(P[i],P[i-1]-.95*ds);for(let i=n-1;i>=0;i--)P[i]=Math.max(P[i],P[i+1]-.95*ds);
  let leaf=0;for(const t of this.st.trees)if(Math.abs(t.x-L.x)<80&&Math.abs(t.z-L.y)<80&&++leaf>2)break;return{P,n,ds,len:hyp(L.x-hx,L.y-hz)||1,roof:rf,y0,hang:y0+(L.k==='evac'?19:rf?14:30),leaf:leaf>2,rope:0,st:'in',run:[],B:new Body(0,0,0),seed:r.seed}};
S.cruise30=function(F,x,z,L){const q=C(1-hyp(L.x-x,L.y-z)/F.len,0,1)*F.n,i=Math.min(F.n-1,q|0),f=q-i;return F.P[i]*(1-f)+F.P[i+1]*f};
S.lift30=function(r,dt,tc,hurt){const u=r.u,L=u.lift,b=this.b,T=this.T30,F=r.lf||(r.lf=this.plan30(r)),s=this.big*1.04;r.fly=1;r.vt='raven';const d=hyp(L.x-r.X,L.y-r.Z),rope=L.k==='rope',off=u.offline>b.t;if(F.st!==L.st){F.st=L.st;F.t=0}F.t=(F.t||0)+dt;
  let to;const cr=this.cruise30(F,r.X,r.Z,L);if(L.st==='in')to=mix(cr,F.hang,sm(74,12,d));else if(L.st==='hang')to=F.hang;else if(L.st==='down')to=mix(F.hang,F.y0,sm(0,1.5,F.t));else if(L.st==='load')to=F.y0;else if(L.st==='up')to=mix(F.y0,F.hang+5,sm(.1,1.4,F.t));else to=mix(F.hang+4,cr+10,sm(4,70,d));
  if(off)to-=5;const land=L.st==='load'||L.st==='down';r.Y=r.Y===undefined?cr+6:ease(r.Y,to+(land?0:Math.sin(T*1.7+r.seed*9)*.7),1-Math.exp(-dt*(L.st==='in'||L.st==='out'?3.4:6)));
  /* it leans into its speed, sits back to brake, and banks into a turn */
  const v=r.sp||0,ac=dt>0?(v-(F.v??v))/dt:0;F.v=v;F.ac=ease(F.ac||0,C(ac,-170,120),1-Math.exp(-dt*5));const tr=dt>0?wrap(r.A-(F.A??r.A))/dt:0;F.A=r.A;F.tr=ease(F.tr||0,C(tr,-3,3),1-Math.exp(-dt*5));const k=1-Math.exp(-dt*5);
  r.p=ease(r.p,land?0:C(-v*.0017-F.ac*.0030,-.30,.42)+Math.sin(T*1.1+r.seed)*.012,k);r.r=ease(r.r,land?0:C(F.tr*.24*C(v/50,.25,1),-.62,.62)+Math.sin(T*1.43+r.seed*4)*.018,k);r.spin+=dt*(off?16:29);r.H=r.H===undefined?r.A:r.H+wrap(r.A-r.H)*(1-Math.exp(-dt*6));
  const B=F.B.set(r.X,r.Y,r.Z,r.H,r.p,r.r,s);r.B30=B;this.fx.discs.put(r.X,r.Z,u.r+4,1,...this.tint(u.s),this.v.sel===u?0:.5);this.craft30('raven',B,tc,C((hurt-.4)*.9,0,.6),r.seed,r.spin);this.nav30(B,13,58,r.seed);
  this.wash30(r.X,r.Z,F.y0,C(1-(r.Y-(d<30?F.y0:this.at(r.X,r.Z)))/56,0,1)*(off?.4:1),dt,d<30?F:(F.far||(F.far={leaf:F.leaf})));
  /* at night a light from its nose looks over the place */
  if(this.mood.night&&!off){const n=B.W(16.6,2.2,-1.3),near=d<150,tx=near?L.x+SWP(T,1)*20:r.X+Math.cos(r.H)*74+SWP(T,1)*16,tz=near?L.y+SWP(T,4)*16:r.Z+Math.sin(r.H)*74+SWP(T,4)*16;F.bx=ease(F.bx??tx,tx,1-Math.exp(-dt*4));F.bz=ease(F.bz??tz,tz,1-Math.exp(-dt*4));this.beam30(n,[F.bx,near&&F.roof?F.y0:this.at(C(F.bx,-190,700),C(F.bz,-290,890)),F.bz],1.1,17,[1,.95,.82],1)}
  /* the crew chief leans out of the door */
  const near=this.cam.z>1.35&&!this.low;if(near&&(L.st==='hang'||land||L.st==='up')){const p=B.W(5.2,3.9,-4.6);this.men.man(this.manMesh('special'),p[0],p[1]-.40*MS*s,p[2],r.H-1.57,CHIEF,MS*this.big,tc)}
  if(rope)this.ropes30(r,F,L,dt,T,tc);else this.board30(r,F,L,dt,T,tc);
  if(hurt>.5&&R()<dt*9)this.fx.smoke(...B.W(-5,15,0),8,hurt>.75?[34,32,30]:[96,92,88],.5,6,1.5);if(hurt>.78&&dt)this.fx.burn(...B.W(-6,14.6,2),5,.55,dt)};
const CHIEF=[1.42,-1.52,-.06,-1.50,-.30,0,.02];
/* two ropes, one on each side */
const RT=[[.8,12.2,7.5],[.8,12.2,-7.5]];
S.line30=function(F,i,top,len,T,loose){/* seven pieces, hanging in the wash */const P=F['L'+i]||(F['L'+i]=Array.from({length:8},()=>[0,0,0])),w=loose*2.6+.9,ph=i*2.1;for(let j=0;j<8;j++){const q=j/7,a=q*q;P[j][0]=top[0]+Math.sin(T*2.3+ph+q*2.2)*w*a+Math.sin(T*9+q*7+ph)*loose*2.4*q;P[j][1]=top[1]-len*q;P[j][2]=top[2]+Math.cos(T*1.9+ph+q*1.8)*w*a+Math.cos(T*8+q*6+ph)*loose*2.4*q}return P};
S.ropes30=function(r,F,L,dt,T,tc){const B=F.B,D2=this.dyn,on=L.st==='hang';if(on){F.rope=Math.min(1,F.rope+dt/.42);if(!F.thrown&&F.rope>.05){F.thrown=1;N?.play?.('zip',r.X,r.Z,.35,.8)}}
  if(F.rope<=0)return;const c=this.rpc||(this.rpc=G3.rgb('#5f6b45'));if(on||F.men30>T){F.cut=0;for(let i=0;i<2;i++){const top=B.W(...RT[i]),len=(top[1]-F.y0-.2)*F.rope,P=this.line30(F,i,top,len,T,1-F.rope);for(let j=0;j<7;j++)strand(D2,P[j],P[j+1],.34,c);if(F.rope>=1&&!F['coil'+i]){F['coil'+i]=1;for(let q=0;q<3;q++)this.fx.put(P[7][0],F.y0+.6,P[7][2],rr(-10,10),rr(2,5),rr(-10,10),1,3,.5,[...this.soil,.4],[...this.soil,0],10,0,{drag:2})}}}
  else if(!F.cut){/* cut loose: they fall where they hang */F.cut=1;const Y=this.sky();for(let i=0;i<2;i++){const P=F['L'+i];if(P)Y.late.push({k:'rope',P:P.map(p=>p.slice()),v:0,t:0,y:F.y0,c})}F.rope=0}};
/* one squad after the other leaves the door, man by man, left and right */
const SLIDE=[.92,-1.30,.74,-1.18,.10,0,0];
S.roped30=function(e){const r=this.units.get(e.id),h=this.units.get(e.by),F=h?.lf,T=this.T30;if(!r?.men||!F)return;r.men.forEach((m,i)=>{m.rp30={F,i,side:i%2,t0:T+.04+i*.17,D:.30+Math.max(6,F.hang-F.y0)*.014,q:[...SLIDE],roof:e.roof?F.roof:null,st:0,house:e.roof?this.units.get(e.id).u.shelterHouse:-1};m.loc=m.path=m.sp=null});F.men30=T+r.men.length*.17+.9;N?.play?.('zip',r.X||e.x,e.y,.5,rr(.9,1.1))};
S.slide30=function(r,m,dt,tc){const q=m.rp30,F=q.F,T=this.T30,big=this.big,S0=MS*m.k*big,mesh=this.manMesh((r.kind||'rifle')+'X');if(T<q.t0)return;const P=F['L'+q.side],f=C((T-q.t0)/q.D,0,1);
  if(q.st===0){if(!P){m.rp30=null;return}if(!q.zip){q.zip=1;if(q.i%2===0)N?.play?.('zip',r.X,r.Z,.22,rr(.95,1.25))}const w=f*(.55+.45*f),top=P[0][1]-2.02*S0,y=mix(top,F.y0,w),at=C((P[0][1]-(y+1.9*S0))/Math.max(1,P[0][1]-P[7][1]),0,1)*7,j=Math.min(6,at|0),g=at-j,x=mix(P[j][0],P[j+1][0],g),z=mix(P[j][2],P[j+1][2],g),a=F.B.a+(q.side?1.571:-1.571);m.x=x-Math.cos(a)*.13*S0;m.z=z-Math.sin(a)*.13*S0;m.y=y;m.a=a;this.men.man(mesh,m.x,y,m.z,a,q.q,S0,tc);
    if(f>=1){q.st=1;q.t1=T;for(let i=0;i<2;i++)this.fx.put(m.x,F.y0+.5,m.z,rr(-8,8),rr(1,4),rr(-8,8),.9,2.6,.45,[...this.soil,.4],[...this.soil,0],10,0,{drag:2});if(!q.roof){m.rp30=null;m.run=1}}return}
  /* across the roof to the hatch and down through it */
  const rf=q.roof,h=this.hatch30(rf),dx=h[0]-m.x,dz=h[2]-m.z,d=hyp(dx,dz),v=Math.min(d,23*dt);m.a+=wrap(Math.atan2(dz,dx)-m.a)*(1-Math.exp(-dt*12));m.x+=dx/(d||1)*v;m.z+=dz/(d||1)*v;this.stance(m,'run',23,dt,0,0);this.men.man(this.manMesh(r.kind),m.x,F.y0+m.dr*S0,m.z,m.a,m.q,S0,tc);
  if(d<1.6||T-q.t1>1.6){m.rp30=null;const o=rf.o;if(o&&!o.gone){o.open();const f2=Math.max(0,Math.min(rf.fl,o.P.n)-1),p=o.toL(m.x,F.y0,m.z);m.loc={o,f:f2,x:C(p[0],-o.P.a+2,o.P.a-2),y:o.P.F[f2+1]??p[1],z:C(p[2],-o.P.b+2,o.P.b-2),fall:1,vy:0};m.path=null;m.to=null;m.sp=null}}};
S.hatch30=function(rf){const e=rf.e,x=-rf.rx*.25,z=rf.rz*.2;if(!rf.hat){rf.hat=[e.x+Math.cos(rf.a)*x-Math.sin(rf.a)*z,rf.y,e.z+Math.sin(rf.a)*x+Math.cos(rf.a)*z];this.sky().late.push({k:'hatch',p:rf.hat,a:rf.a,e,fl:e.h.fl,t:0})}return rf.hat};
/* people run to the open door and climb in */
S.aboard30=function(e){const r=this.units.get(e.id),h=this.units.get(e.by),F=h?.lf;if(!r?.men||!F)return;this.grp30=r.id;let n=0;for(const m of r.men)if(!m.gone){F.run.push({x:m.x,z:m.z,y:m.y||0,a:m.a,q:[...m.q],ph:m.ph,k:m.k,i:m.i,mesh:r.kind==='civ'?'civ'+((n+1)+r.id)%6:r.kind,tc:r.c||this.tc30(r.u.s),wait:n*.07,up:0});n++}};
S.board30=function(r,F,L,dt,T,tc){if(!F.run.length)return;const B=F.B,big=this.big,sd=F.run.sd||(F.run.sd=(()=>{const a=B.W(.8,0,7),q=F.run[0],c=B.W(.8,0,-7);return hyp(a[0]-q.x,a[2]-q.z)<hyp(c[0]-q.x,c[2]-q.z)?1:-1})());let k=0;const keep=F.run.sd;for(const q of F.run){q.wait-=dt;const S0=MS*q.k*big,t=B.W(.8+(q.i%3-1)*2.6,3.7,6.6*sd),dx=t[0]-q.x,dz=t[2]-q.z,d=hyp(dx,dz);
    if(q.wait<=0){if(!q.v)q.v=Math.max(34,d/.62);if(d>1.4){const v=Math.min(d,q.v*dt);q.x+=dx/d*v;q.z+=dz/d*v;q.a+=wrap(Math.atan2(dz,dx)-q.a)*(1-Math.exp(-dt*13));q.y=this.ground(q.x,q.z)}else{q.up+=dt*4;const c=B.W(.8,0,2);q.x=ease(q.x,c[0],.2);q.z=ease(q.z,c[2],.2)}}
    if(q.up>=1)continue;q.fl=0;this.stance(q,'run',34,dt,0,1);this.men.man(this.manMesh(q.mesh),q.x,q.y+q.dr*S0+q.up*3.7*B.s,q.z,q.a,q.q,S0,q.tc);F.run[k++]=q}F.run.length=k;F.run.sd=k?keep:0};
/* ---------- shot down: the tail goes first ---------- */
S.crash30=function(r,e){const Y=this.sky(),F=r.lf||this.plan30(r),B=new Body(r.X,r.Y??this.at(r.X,r.Z)+30,r.Z,r.H??r.A,r.p||0,r.r||0,this.big*1.04);Y.heli.push({B,vx:C(r.vx||0,-90,90)*.8,vz:C(r.vz||0,-90,90)*.8,vy:5,w:0,dir:R()<.5?-1:1,t:0,spin:r.spin,seed:r.seed,tc:r.c||this.tc30(e.s),F,top:F.roof&&hyp(r.X-r.u.lift.x,r.Z-r.u.lift.y)<26?F.roof:null});F.men30=0;if(F.rope>0)this.ropes30(r,F,{st:'out'},0,this.T30);this.fx.boom(B.x,B.z,15,'air',B.y+9*B.s)};
S.wreck30=function(dt){const Y=this.sky30;if(!Y)return;const fx=this.fx,D2=this.dyn;let k=0;for(const q of Y.heli){const B=q.B;q.t+=dt;if(!q.down){q.w=C(q.w+q.dir*9*dt,-9,9);q.vy-=(q.t<.25?8:34)*dt;q.vx=q.vx*Math.exp(-dt*.7)+Math.cos(B.a)*20*dt;q.vz=q.vz*Math.exp(-dt*.7)+Math.sin(B.a)*20*dt;B.set(B.x+q.vx*dt,B.y+q.vy*dt,B.z+q.vz*dt,B.a+q.w*dt,Math.sin(q.t*4.1)*.22-.06,q.dir*(.18+.30*Math.min(1,q.t))+Math.sin(q.t*5.3)*.10,B.s);q.spin+=dt*26*Math.max(.3,1-q.t*.3);this.craft30('raven',B,q.tc,.45,q.seed,q.spin);
      if(dt){const p=B.W(-7,14,0),tl=B.W(-38,11,0);for(let i=0;i<2;i++)fx.put(p[0]+rr(-2,2),p[1],p[2]+rr(-2,2),rr(-5,5),rr(3,11),rr(-5,5),3.4,rr(10,16),rr(1.5,2.8),[36,34,32,.72],[92,90,88,0],i,0,{drag:.5,vr:rr(-1,1)});fx.put(p[0],p[1],p[2],rr(-6,6),rr(4,12),rr(-6,6),5,1.4,.36,[255,186,90,1],[214,70,20,0],4+(R()*4|0),.88);fx.put(tl[0],tl[1],tl[2],rr(-9,9),rr(-6,9),rr(-9,9),2,5,.9,[60,58,55,.6],[110,108,104,0],R()*4|0,0,{drag:.8});if(R()<.5)fx.put(tl[0],tl[1],tl[2],rr(-40,40),rr(-10,34),rr(-40,40),.5,.2,.4,[255,214,130,1],[255,110,40,0],15,1,{len:3,g:70});if(R()<.4)fx.light(p[0],p[2],80,[1,.56,.22],1.1,.08)}
      let g=this.at(C(B.x,-190,700),C(B.z,-290,890));const rf=q.top;if(rf&&!rf.e.gone&&Math.abs(B.x-rf.e.x)<rf.rx+12&&Math.abs(B.z-rf.e.z)<rf.rz+12)g=Math.max(g,rf.y);g=Math.max(g,-2.4);
      if(B.y<=g+1){q.down=1;q.t=0;q.g=g;B.set(B.x,g-.8,B.z,B.a,C(B.p,-.16,.1),q.dir*.42,B.s);const roof=rf&&g===rf.y;fx.boom(B.x,B.z,34,'bomb',roof?g:undefined);this.clap30?.(B.x,g,B.z,26);this.shake(B.x,B.z,5);N?.play?.('blast',B.x,B.z,.9,1.05);fx.chunk(B.x,g+4,B.z,10,64,.9,1.2);for(let i=0;i<5;i++){const a=B.a+i*1.257,v=rr(50,110);Y.late.push({k:'blade',x:B.x+Math.cos(a)*9,y:g+12,z:B.z+Math.sin(a)*9,vx:Math.cos(a+1.4)*v,vy:rr(24,70),vz:Math.sin(a+1.4)*v,a,p:0,r:0,wa:rr(-16,16),wp:rr(-9,9),t:0,s:B.s})}if(!roof)this.scorch(B.x,B.z,26,1)}Y.heli[k++]=q;continue}
    const end=22,out=C((q.t-end)/2.5,0,1);if(out>=1)continue;const sink=out*9,M=B.M;addM(D2,G3.mesh('Vraven',V.raven.b),M,B.x,B.y-sink,B.z,B.s,G3.rgb('#3a3632'),1,0,q.seed,0);const e=sm(18,0,q.t);if(e>.02){const p=B.W(R()<.5?-5:5,8,0);fx.burn(p[0],q.g+3,p[2],13,e,dt);if(R()<.35)fx.light(B.x,B.z,92,[1,.52,.2],e*(.8+R()*.5),.09)}else if(R()<dt*1.6)fx.smoke(B.x,q.g+8,B.z,11,[60,58,55],.35,10,2.4);Y.heli[k++]=q}Y.heli.length=k};
/* loose things: ropes that were cut, blades, hatches */
const BLADE=m=>m.set(0x1e2123).box(0,-.12,-.9,21,.12,.8).set(0xd8b23c).box(19,-.13,-.9,21.4,.13,.8),HATCH=m=>{m.set(0x5c5f60,MET).box(-2.6,0,-2.6,2.6,.7,2.6);m.set(0x08090a,0).box(-2.1,.7,-2.1,2.1,.74,2.1);m.set(0x6d7274,MET).at(-2.6,.7,0,m=>m.box(-.25,0,-2.4,.05,4.4,2.4),{rz:.35})};
S.late30=function(dt){const Y=this.sky30;if(!Y)return;const D2=this.dyn;let k=0;for(const q of Y.late){q.t+=dt;if(q.k==='rope'){if(q.t>7)continue;q.v+=95*dt;let n=0;q.P.forEach((p,j)=>{const g=q.y+.35;if(p[1]>g){p[1]=Math.max(g,p[1]-q.v*dt);p[0]+=Math.sin(j*2.3+q.P[7][2])*dt*9;p[2]+=Math.cos(j*1.9)*dt*9;n++}});const s=.34*(1-sm(5.5,7,q.t));for(let j=0;j<7;j++)strand(D2,q.P[j],q.P[j+1],s,q.c)}
    else if(q.k==='blade'){if(q.t>11)continue;if(!q.rest){q.vy-=120*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.a+=q.wa*dt;q.p+=q.wp*dt;const g=this.at(C(q.x,-190,700),C(q.z,-290,890))+.5;if(q.y<g){q.y=g;if(q.vy<-26){q.vy*=-.3;q.vx*=.5;q.vz*=.5;q.wp*=.4;q.wa*=.4;this.fx.put(q.x,g,q.z,0,4,0,1.5,5,.6,[...this.soil,.5],[...this.soil,0],10,0)}else{q.rest=1;q.p=rr(-.06,.06)}}}D2.add(G3.mesh('blade30',BLADE),q.x,q.y-sm(9,11,q.t)*2,q.z,q.a,q.p,0,q.s,GREY,.5,0,.2,0)}
    else if(q.k==='hatch'){if(q.e.gone||q.e.h.fl<q.fl)continue;D2.add(G3.mesh('hatch30',HATCH),q.p[0],q.p[1],q.p[2],q.a,0,0,1,GREY,0,0,.3,0)}Y.late[k++]=q}Y.late.length=k};
/* ================= hooks into the older scene ================= */
const plane0=S.plane;S.plane=function(r,dt,tc,hurt){return r.u.lift?this.lift30(r,dt,tc,hurt):plane0.call(this,r,dt,tc,hurt)};
/* a squad that is not all on the ground yet: those who are behave as always, the others are drawn where they are */
S.own30=function(r,dt,tc,hurt){const u=r.u;if(!r.men)return false;this.who30=0;this.grp30=u.id;let n=0;for(const m of r.men)if(m.up30||m.rp30)n++;if(!n)return false;const L=r.men;r.men=L.filter(m=>!m.up30&&!m.rp30);try{this.squad(r,dt,tc)}finally{r.men=L}for(const m of L)if(m.rp30&&!m.gone)this.slide30(r,m,dt,tc);return true};
const perish0=S.perish;S.perish=function(e){if(e.t==='helo')for(const r of this.units.values())if(r.u.lift&&!r.over&&r.u.hp<=0&&r.X!==undefined&&hyp(r.u.x-e.x,r.u.y-e.y)<30){r.over=1;this.crash30(r,e);return}return perish0.call(this,e)};
const flights0=S.flights;S.flights=function(dt){flights0.call(this,dt);const T=this.T30,Y=this.sky();this.jumps30(T,dt);this.cloths30(dt);this.wreck30(dt);this.late30(dt);let k=0;for(const p of Y.passes){if(p.gone(T))continue;p.draw(this,T,dt);Y.passes[k++]=p}Y.passes.length=k};
const events0=S.events;S.events=function(L){events0.call(this,L);for(const e of L)switch(e.k){case'roped':this.roped30(e);break;case'aboard':this.aboard30(e);break}};
})(globalThis.D=globalThis.D||{});
