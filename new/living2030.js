/* Modern world map. All decoration is derived from visible geography, never simulation RNG. */
(function(D){
'use strict';
const C=D.clamp, tau=Math.PI*2;
const moving=m=>!!(m.vel||m.an||performance.now()-(m.tt||0)<100);

D.panSlack2030=m=>D.ui.live&&moving(m)&&!m.an?106/m.c.z:0;

// Orthographic translation is exact at any height. Keep one padded image of the
// terrain during a drag. Text, unit positions and hit targets stay at device resolution.
D.travel2030=function(m,s,ocean,render){
 const g=m.bg,{d,w,h,c}=m;
 function paint(view,ctx){
  ocean(view,ctx);
  const frame=render(view,s);
  ctx.setTransform(view.d,0,0,view.d,0,0);
  ctx.drawImage(frame,0,0,view.w,view.h);
 }
 const prior=s.pose2030;
 s.pose2030={x:c.x,y:c.y,z:c.z,yaw:m.yaw,tilt:m.tilt};
 if(!D.ui.live||!moving(m)||m.an||!prior||prior.z!==c.z||prior.yaw!==m.yaw||prior.tilt!==m.tilt){
  s.travel=null;
  return paint(m,g)
 }
 const pad=64,W=w+2*pad,H=h+2*pad;
 const scale=Math.min(d,1.5,Math.sqrt(1800000/(W*H)));
 const key=[w,h,d,m.yaw,m.tilt,c.z,m.lens,D.display.quality,s.revision,D.arcticOpen(m.S.day)].join('/');
 let p=s.travel,X,Y;
 if(p&&p.key===key&&p.tex===s.tex){
  const [x,y]=m.screen(p.x,p.y);
  X=x-p.cx;Y=y-p.cy;
  if(X>0||Y>0||X+W<w||Y+H<h)p=null
 }else p=null;
 if(!p){
  const cv=s.buffer2030??=document.createElement('canvas');
  const cw=Math.ceil(W*scale),ch=Math.ceil(H*scale);
  if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
  const ctx=cv.getContext('2d',{alpha:false});
  const view=Object.assign(Object.create(m),{w:W,h:H,d:scale,bg:ctx});
  // Spend more of the margin ahead of the drag, with 22px left for a reversal.
  const [px,py]=m.screen(prior.x,prior.y);
  const dx=px-m.cx(),dy=py-m.cy(),gain=42/Math.max(2,Math.hypot(dx,dy));
  const cx=m.cx()+pad+dx*gain,cy=m.cy()+pad+dy*gain;
  view.cx=()=>cx;view.cy=()=>cy;
  // Retry and resolution timers must wake the actual map, including after a context loss.
  for(const prop of ['dirty','asking','settle'])Object.defineProperty(view,prop,{get:()=>m[prop],set:v=>{m[prop]=v}});
  paint(view,ctx);
  s.travel={x:c.x,y:c.y,cx,cy,key,tex:s.tex};
  X=m.cx()-cx;Y=m.cy()-cy
 }
 clearTimeout(m.settle);
 m.settle=setTimeout(()=>{m.dirty=true},165);
 g.setTransform(d,0,0,d,0,0);
 g.drawImage(s.buffer2030,0,0,W*scale,H*scale,X,Y,W,H)
};

// Vary silhouettes without touching the campaign or the placement RNG.
D.canopy2030=function(m,c,x,y,w,h,col){
 const k=Math.abs(Math.floor(x*17+y*29))%9;
 // Stagger each crown within the existing triangle budget. Retain the
 // simpler profile for the low detail path.
 if(D.display.quality!=='Low'){
  const pine=c.temp<.4||k<3,phase=x*3.1+y*2.3;
  const radius=w*(pine?1.09:k===5?1.45:1.27);
  const ring=(r,z,j)=>Array.from({length:5},(_,i)=>{
   const a=phase+i*tau/5+j*.16,v=Math.sin(a*3+j*2.13);
   const t=radius*r*(.99+.15*v);
   return [x+t*Math.cos(a),y+t*Math.sin(a),h*(z+v*.057)]
  });
  const skirt=ring(.53,.12,0),base=ring(1,pine?.29:.41,1);
  const top=ring(pine?.53:.81,pine?.62:.73,2);
  const tip=[x+w*.21*Math.sin(phase),y+w*.15*Math.cos(phase),h*(pine?1:.89)];
  m.band(skirt,base,col);m.band(base,top,col);
  for(let i=0;i<5;i++)m.face(top[i],top[(i+1)%5],tip,col,0,1.07);
  return
 }
 if(c.temp<.4||k<3){
  m.round(x,y,0,[[w*.38,0],[w,h*.23],[w*.53,h*.51],[w*.72,h*.48],[0,h]],col,4)
 }else{
  const r=w*(k===5?1.43:1.18),z=h*(k%2?.78:.9);
  m.round(x,y,0,[[r*.32,0],[r,z*.34],[r*.84,z*.78],[r*.31,z]],k===6?0x768841:k===8?0x406942:col,5)
 }
};
// The forest floor and the occasional crop strip belong to the static ground texture.
D.ground2030=function(g,c,t,a,G){
 if(D.display.quality==='Low'||c.y<=D.iceLine(G)||a.dev>.45)return;
 const forest=c.terr==='forest';
 if(!forest&&c.terr!=='plains'&&c.terr!=='farm')return;
 g.save();
 if(forest){
  g.fillStyle='#102f283d';
  for(const [x,y,w] of t.trees.shadows){
   g.beginPath();g.ellipse(x,y,w*1.75,w*1.42,.44,0,tau);g.fill()
  }
 }else{
  const rng=new D.Rng('hedges/'+c.id);
  for(let n=0;n<(c.terr==='farm'?7:3);n++){
   const b=rng.r(0,tau),x=c.x+Math.cos(b)*27,y=c.y+Math.sin(b)*27;
   if(![-7,7].every(i=>[-6,6].every(j=>D.inPoly(c.poly,x+i,y+j)))||t.lake&&Math.hypot(x-t.lake.x,y-t.lake.y)<Math.max(t.lake.rx,t.lake.ry)+9)continue;
   g.save();g.translate(x,y);g.rotate((c.id%7-3)*.21);
   g.fillStyle=rng.pick(['#eec06a50','#425c253e','#ad733d50','#bcc65651']);
   g.fillRect(-6,-4,12,8);g.fillStyle='#243b3054';g.fillRect(-6,-4,12,.75);
   g.fillStyle='#fff1bf3a';for(let i=-5;i<6;i+=2)g.fillRect(i,-3.5,.62,7);
   g.restore()
  }
 }
 g.restore()
};

// Residential streets fringe larger, intact towns. Test each lot against water,
// the region outline and real connecting roads before laying its foundations.
D.suburbs2030=function(m,c,t,x,S,G){
 if(D.display.quality==='Low'||x.dev>.26||x.fallout>S.day||t.land.tops?.length||x.inf<1)return;
 const rng=new D.Rng('street/'+c.id),roads=[];
 for(const e of G.adj[c.r]){
  if(e.sea||x.inf+S.R[e.r].inf<3)continue;
  const b=G.land[e.r],dx=(b.x-c.x)*(e.r>c.r?.36:.64),dy=(b.y-c.y)*(e.r>c.r?.54:.46);
  roads.push([dx,dy,Math.hypot(dx,dy)])
 }
 const roofs=[0xb46140,0x80584b,0x536876,0x6d7978,0x924634];
 const count=C(Math.round(x.pop*.9+x.inf),2,8);
 for(let j=0;j<count;j++){
  const side=j%4,swap=side<2,a=(side%2?1:-1)*23,b=(j<4?-1:1)*rng.r(4,11);
  const X=c.x+(swap?a:b),Y=c.y+(swap?b:a);
  if(roads.some(([u,v,l])=>Math.abs((X-c.x)*v-(Y-c.y)*u)<l*5))continue;
  if(![-4,4].every(i=>[-4,4].every(k=>D.inPoly(c.poly,X+i,Y+k))))continue;
  if(t.lake&&Math.hypot(X-t.lake.x,Y-t.lake.y)<Math.max(t.lake.rx,t.lake.ry)+6)continue;
  if(t.trees.shadows.some(([u,v])=>Math.abs(u-X)<5&&Math.abs(v-Y)<5))continue;
  const z=(t.land.height?.(X,Y)||0)+.28;
  m.box(X,Y,z-1.3,swap?2.15:4.1,swap?4.1:2.15,1.3,0x596344,0x82915a);
  const offset=Math.sign(a)*-1.72;
  m.box(X+(swap?offset:0),Y+(swap?0:offset),z,swap?.38:4,swap?4:.38,.05,0x7a7a72,0x666969);
  for(let i=-1;i<=1;i++){
   const u=X+(swap?0:i*2.65),v=Y+(swap?i*2.65:0),h=rng.r(1.25,2.05),r=rng.pick(roofs);
   m.box(u,v,z,1.12,.94,h,0xedddba,r);
   const q=z+h,A=[u-1.26,v-1.04,q],B=[u+1.26,v-1.04,q],E=[u-1.26,v,q+.85],F=[u+1.26,v,q+.85],L=[u-1.26,v+1.04,q],R=[u+1.26,v+1.04,q];
   m.roof([A,B,F,E],r);m.roof([E,F,R,L],r);m.face(A,E,L,0xe7d4b0);m.face(B,R,F,0xe7d4b0)
  }
 }
};

const inside=(m,x,y,r)=>x>=-r&&x<=m.w+r&&y>=-r&&y<=m.h+r;
let vapor;
function plume(g,x,y,z,t,seed){
 if(!vapor){
  vapor=document.createElement('canvas');vapor.width=vapor.height=48;
  const h=vapor.getContext('2d'),a=h.createRadialGradient(24,24,0,24,24,24);
  a.addColorStop(0,'#f9faf0cf');a.addColorStop(.58,'#dde5e389');a.addColorStop(1,'#bfcdd600');
  h.fillStyle=a;h.fillRect(0,0,48,48)
 }
 for(let i=0;i<6;i++){
  const p=(t*.21+seed*.17+i/6)%1,r=(.8+2.55*p)*z;
  g.globalAlpha=.65*(1-p);
  g.drawImage(vapor,x+z*(p*p*8+Math.sin(t*1.7+p*6)*p)-r,y-z*9*p-r,r*2,r*2)
 }
 g.globalAlpha=1
}

// Road bends match the two-segment polylines in the atlas. Cache only the
// geometry. Capacity, damage and active fighting affect today's traffic.
function roads(m){
 const list=[];
 for(const a of m.G.land)for(const e of m.G.adj[a.r]){
  if(e.sea||e.r<=a.r)continue;
  const b=m.G.land[e.r],x=.64*a.x+.36*b.x,y=.46*a.y+.54*b.y;
  const p=Math.hypot(x-a.x,y-a.y),l=p+Math.hypot(b.x-x,b.y-y);
  if(l<41||p<1||l-p<1)continue;
  list.push({a,b,x,y,p,l,seed:(a.r*73+b.r*127)%101})
 }
 return list
}
const paint=['#eaf4fc','#ca5347','#9cbbb9','#344758','#f8dfa3'];
function traffic(m,g,z,t){
 const s=m.scene;
 if(!s.roads2030)s.roads2030=roads(m);
 const light=m.lens==='infra'?0:Math.sin(t/24-1.45)*.9+.5;
 let budget=32;
 for(const r of s.roads2030){
  const {a,b,x,y,l,p,seed}=r,A=m.S.R[a.r],B=m.S.R[b.r];
  const inf=A.inf+B.inf;
  if(inf<3||A.sg||B.sg||A.dev+B.dev>.65||a.terr==='mount'||b.terr==='mount')continue;
  const [mx,my]=m.screen(x,y);
  if(!inside(m,mx,my,z*l*.75))continue;
  const n=inf>5?2:1;
  for(let i=0;i<n;i++){
   const back=(i+seed)%2,q=(t*(4+seed%5)+seed*.317+i*l*.52)%l,d=back?l-q:q;
   if(d<15||d>l-15)continue;
   const first=d<p,u=first?a.x:x,v=first?a.y:y,dx=(first?x:b.x)-u,dy=(first?y:b.y)-v;
   const len=first?p:l-p,f=(first?d:d-p)/len,lane=(back?-.45:.45)/len;
   const X=u+dx*f-dy*lane,Y=v+dy*f+dx*lane;
   const tile=s.cells[(d<l*.5?a:b).r];
   if(!tile)continue;
   const h=tile.land.height?.(X,Y)||0,[sx,sy]=m.screen(X,Y,h+.2);
   if(!inside(m,sx,sy,10))continue;
   const angle=Math.atan2(dy,dx)+m.yaw*Math.PI/180+back*Math.PI,k=C(z*.42,.86,2.6);
   g.save();g.translate(sx,sy);g.scale(k,k*m.up);g.rotate(angle);
   g.globalAlpha=C((Math.min(d,l-d)-15)/5,0,1);
   g.fillStyle='#0a182cab';g.fillRect(-2,-.72,4.4,2.16);
   g.fillStyle=paint[(seed+i)%5];g.fillRect(-2,-.94,4,1.88);
   g.fillStyle='#263e51';g.fillRect(.37,-.8,.78,1.6);
   g.fillStyle='#ef5344';g.fillRect(-2,-.85,.43,1.7);
   if(sx<m.w*light){g.fillStyle='#ffedaf55';g.beginPath();g.moveTo(2,-.6);g.lineTo(6,-1.6);g.lineTo(6,1.6);g.lineTo(2,.6);g.fill()}
   g.fillStyle='#fffbd4';g.fillRect(1.65,-.8,.55,1.6);
   g.restore();
   if(!--budget)return
  }
 }
}

// Strata in exposed rock, clipped by the existing coast geometry.
let stone;
D.cliff2030=function(m,g,wall){
 if(m.c.z<1.6||D.display.quality==='Low')return;
 if(!stone){
  const c=document.createElement('canvas');c.width=c.height=64;
  const h=c.getContext('2d'),rng=new D.Rng('coastal rock');
  for(let i=0;i<460;i++){
   h.fillStyle=rng.pick(['#100e1357','#d7c59e4f','#d8cfa343','#13252b7a']);
   h.fillRect(rng.r(-2,64),rng.r(-1,64),rng.r(1,7),rng.r(.45,1.7))
  }
  stone=c
 }
 g.save();
 const ink=g.createPattern(stone,'repeat');
 if(ink.setTransform&&typeof DOMMatrix!=='undefined')ink.setTransform(new DOMMatrix().scale(.39,.34));
 g.fillStyle=ink;
 for(const col in wall)g.fill(wall[col]);
 g.restore()
};

// A shallow breaking wave runs toward the real shore. Skip the far side of
// the island, where the water plane would otherwise show through the land.
function breakers(m,g,z,t){
 const s=m.scene;
 if(!s.surf2030){
  const list=s.surf2030=[];
  for(const e of m.ed){
   if(e.a>=0&&e.b>=0)continue;
   const c=m.G.land[Math.max(e.a,e.b)];
   if(!c||c.y<=D.iceLine(m.G))continue;
   for(let i=1;i<e.pts.length;i+=2){
    const [x,y]=e.pts[i-1],[u,v]=e.pts[Math.min(i+1,e.pts.length-1)];
    const dx=u-x,dy=v-y,l=Math.hypot(dx,dy);
    if(l<2)continue;
    const k=((x-c.x)*dy-(y-c.y)*dx>0?1:-1)/l;
    list.push({x,y,u,v,nx:dy*k,ny:-dx*k,p:(x+y)*.045})
   }
  }
 }
 g.save();m.plane(g,-8);g.lineCap='round';
 let budget=64;
 for(const r of s.surf2030){
  if(r.nx*m.si+r.ny*m.co<-.08)continue;
  const {x,y,u,v,nx,ny}=r,[X,Y]=m.screen(x,y,-8);
  if(!inside(m,X,Y,30*z))continue;
  const a=.5+.5*Math.sin(t*1.18+r.p),k=2.1+3.2*a;
  g.beginPath();g.moveTo(x+k*nx,y+k*ny);
  g.quadraticCurveTo((x+u)*.5+(k+1.15)*nx,(y+v)*.5+(k+1.15)*ny,u+k*nx,v+k*ny);
  g.globalAlpha=.38*(1-a);g.strokeStyle='#defffb';g.lineWidth=.43+.75*a;g.stroke();
  g.globalAlpha=.18*(1-a);g.lineWidth=2.2;g.stroke();
  if(!--budget)break
 }
 g.restore()
}

// A few passenger flights follow the biggest active trade connections.
function flights(m,g,z,t){
 for(let i=0;i<Math.min(4,m.routes.length);i++){
  const r=m.routes[i],a=r.pts[0],b=r.pts[r.pts.length-1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);
  if(L<115||m.sim.war(r.a,r.b))continue;
  const p=(t*14/L+i*.247+.07)%1,q=Math.sin(p*Math.PI);
  const [x,y]=m.screen(a[0]+p*dx,a[1]+p*dy,34*q);
  if(!inside(m,x,y,80)||q<.15)continue;
  const k=C(z*.68,.62,1.6);
  g.save();g.translate(x,y);g.scale(k,k);
  g.rotate(Math.atan2((m.si*dx+m.co*dy)*m.up-34*Math.PI*Math.cos(p*Math.PI)*m.rise,m.co*dx-m.si*dy));
  g.globalAlpha=C((q-.15)*2,0,.95);
  const trail=g.createLinearGradient(-51,0,-6,0);
  trail.addColorStop(0,'#ffffff00');trail.addColorStop(1,'#e5fdffb0');
  g.strokeStyle=trail;g.lineWidth=1.1;
  for(const j of [-1,1]){
   g.beginPath();g.moveTo(-4,j*2);g.lineTo(-51,j*3.7);g.stroke()
  }
  g.beginPath();
  for(const [u,v] of [[8,0],[5,1],[1,1],[-3,7],[-4.5,7],[-2,1],[-6,.8],[-7,3],[-8,3],[-7,0],[-8,-3],[-7,-3],[-6,-.8],[-2,-1],[-4.5,-7],[-3,-7],[1,-1],[5,-1]])g.lineTo(u,v);
  g.closePath();g.lineWidth=1.4;g.strokeStyle='#1a354881';g.stroke();g.fillStyle='#fafffe';g.fill();
  g.fillStyle='#307c9a';g.fillRect(-7,-.8,2,1.6);g.restore()
 }
}

// Anchor lit windows to the upper floors facing the camera. Only the most
// prominent towers need individual panes at phone resolution.
function windows(m,g,z,t){
 const edge=m.w*(Math.sin(t/24-1.45)*.9+.5);
 if(z<2.7||edge<0||m.rise<.35||m.lens==='infra')return;
 const alongX=Math.abs(m.co)>Math.abs(m.si);
 const side=Math.sign(alongX?m.co:m.si);
 let budget=200;
 g.save();
 for(const c of m.G.land){
  const city=m.scene.cells[c.r]?.city,region=m.S.R[c.r];
  if(!city||region.dev>.3||region.fallout>m.S.day)continue;
  const [X,Y]=m.screen(c.x,c.y);
  if(!inside(m,X,Y,27*z)||X>edge+12*z)continue;
  let left=5;
  for(const [a,b,w,d,h] of city.shadows){
   if(h<7)continue;
   const u=alongX?a:a+side*w,v=alongX?b+side*d:b;
   const [x,y]=m.screen(u,v,h);
   if(x>edge||!inside(m,x,y,14*z))continue;
   g.globalAlpha=C((edge-x)/85,0,.92);
   const seed=Math.floor(a*23+b*19);
   for(let i=1;i<=4;i++)for(let j=-1;j<=1;j++){
    if((i*11+j*3+seed)%5<2)continue;
    const dx=j*.69*z;
    g.fillStyle=(seed+i)%3?'#ffe3a3':'#bfeaff';
    g.fillRect(x+(alongX?m.co:-m.si)*dx-z*.2,y+(alongX?m.si:m.co)*m.up*dx+i*z*m.rise*1.16,z*.4,z*.24);
    if(!--budget){g.restore();return}
   }
   if(!--left)break
  }
 }
 g.restore()
}

D.life2030=function(m,g,t){
 if(!D.display.terrain||!m.scene||D.display.reduced||D.display.quality==='Low'||!D.ui.live||!['pol','sat','infra'].includes(m.lens))return;
 const z=m.c.z;
 if(z<.32||moving(m))return;
 if(z<3.6)flights(m,g,z,t);
 if(z<1.12)return;
 if(m.lens!=='infra')breakers(m,g,z,t);
 traffic(m,g,z,t);
 windows(m,g,z,t);
 if(z<1.55)return;
 for(const c of m.G.land){
  const x=m.S.R[c.r];
  if(x.fac<1||x.dev>.35||x.sg||x.fallout>m.S.day)continue;
  const [X,Y]=m.screen(c.x+11,c.y-5,7.6);
  if(!inside(m,X,Y,z*12))continue;
  plume(g,X,Y,z,t,c.r)
 }
};
})(globalThis.D);
