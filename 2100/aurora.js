// Meridian • orbital navigation and Arctic atmosphere
(function(D){
'use strict';
const U=D.ui,A=U.ACT,T=2*Math.PI,C=D.clamp;
const latitudes=new WeakMap();
D.iceLine=G=>{
 if(!latitudes.has(G)){
  const list=G.land.map(c=>c.y).sort((a,b)=>a-b);
  latitudes.set(G,list[Math.floor(list.length*.18)])
 }
 return latitudes.get(G)
};
function panel(g,x,y,a,k=1){
 g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
 g.fillStyle='#cfecff';g.fillRect(-14,-1,28,2);
 for(const l of [-18,6]){
  g.fillStyle='#2862ca';g.strokeStyle='#89deff';g.lineWidth=.85;g.fillRect(l,-5,12,10);g.strokeRect(l,-5,12,10);
  for(let i=1;i<=2;i++)g.fillRect(l+i*4,-5,.6,10);
  g.fillStyle='#b3dfff';g.fillRect(l,0,12,.5)
 }
 g.fillStyle='#ffcb75';g.fillRect(-4,-6,8,12);g.fillStyle='#fff';g.beginPath();g.arc(0,-6,5,0,Math.PI);g.fill();g.restore()
}
function hull(g,points,color){
 g.fillStyle=color;g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill()
}
function iceberg(g,x,y,k){
 g.save();g.translate(x,y);g.scale(k,k);
 hull(g,[[-18,0],[-10,-11],[-4,-9],[2,-19],[12,-13],[18,2],[0,9]],'#d2f8ff');
 hull(g,[[2,-19],[4,0],[18,2],[12,-13]],'#89cfe9');
 hull(g,[[-18,0],[4,0],[18,2],[15,8],[-1,13],[-16,7]],'#4d9dcc');
 hull(g,[[-10,-11],[-4,-9],[4,0],[-9,-3]],'#fff');
 hull(g,[[-1,13],[4,0],[18,2],[15,8]],'#77e5ff');g.restore()
}
function spaceport(g,x,y,t,k,rocket){
 g.save();g.translate(x,y);g.scale(k,k);
 g.fillStyle='#041832a0';g.beginPath();g.ellipse(0,1,15,5,0,0,T);g.fill();
 g.strokeStyle='#93fcff';g.stroke();
 if(rocket){
  g.fillStyle='#3b6886';g.fillRect(-10,-22,3,23);g.fillRect(-10,-20,10,2);
  const lift=t%16;g.translate(0,lift<12?0:-Math.sin((lift-12)*Math.PI/4)*48);
  if(lift>=12)hull(g,[[-3,-1],[0,9+4*Math.sin(t*33)],[3,-1]],'#ffbc58');
  hull(g,[[-8,0],[-3,-12],[3,-12],[8,0],[0,-4]],'#4cc5ff');
  hull(g,[[-4,-3],[-4,-21],[0,-31],[4,-21],[4,-3]],'#f2faff');
  g.fillStyle='#223d63';g.fillRect(-4,-18,8,4);g.fillStyle='#ff8d52';g.fillRect(-4,-7,8,3)
 }else{
  const s=Math.sin(t*4)*2;
  g.fillStyle='#415673';g.fillRect(-6,-10,4,10+s);g.fillRect(2,-10,4,10-s);
  g.fillStyle='#c5edff';g.fillRect(-7,-17,14,10);g.fillRect(-11,-15+s,3,9);g.fillRect(8,-15-s,3,9);
  g.fillStyle='#1b385b';g.fillRect(-5,-23,10,7);g.fillStyle='#5cffff';g.fillRect(-4,-21,8,2)
 }
 g.restore()
}
function car(g,x,y,a,k){
 g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
 hull(g,[[-30,-1],[-6,-3],[-6,2]],'#5aeaff83');
 hull(g,[[-9,-4],[5,-3],[11,0],[4,4],[-9,4],[-5,0]],'#dffaff');
 g.fillStyle='#24557f';g.fillRect(-3,-2,7,4);g.fillStyle='#58fbff';g.fillRect(-9,-3,3,6);g.restore()
}
const set=D.MapView.prototype.set;
D.MapView.prototype.set=function(sim){
 set.call(this,sim);
 this.floes=this.G.cells.filter(c=>!c.land&&c.y<D.iceLine(this.G)).filter((_,i)=>i%3===0).slice(0,60)
};
D.auroraMap=function(m,g,t){
 const {G,S,sim,w,h}=m,k=C(m.c.z,.55,1.45),on=(x,y)=>x>-40&&x<w+40&&y>-40&&y<h+65;
 g.save();g.setTransform(m.d,0,0,m.d,0,0);
 for(const c of m.floes||[]){
  const [x,y]=m.screen(c.x,c.y);if(on(x,y))iceberg(g,x,y,k*(.5+c.id%6*.13))
 }
 if(m.c.z>.6){
  const line=D.iceLine(G);
  for(const c of G.land){
   if(c.y>line)continue;
   const [x,y]=m.screen(c.x,c.y);
   if(on(x,y))iceberg(g,x-22*k,y-22*k,.67*k)
  }
 }
 const low=D.display.quality==='Low';
 for(const n of S.N){
  const c=G.land[n.cap];if(!n.alive||!c)continue;
  const [x,y]=m.screen(c.x,c.y);if(!on(x,y))continue;
  const p=t*.62+n.i*3.7;
  if(m.c.z>.46){
   spaceport(g,x-29*k,y+17*k,t+n.i,k*.85,!!(n.space?.surv||n.operations?.rocket));
   if(n.nationalAI&&!low)spaceport(g,x+27*k,y+20*k,t,k*.76,false)
  }
  if(!low||n===sim.me)car(g,x+Math.cos(p)*54*k,y-34*k+Math.sin(p)*15*k,Math.atan2(15*Math.cos(p),-54*Math.sin(p)),k*.72)
 }
 const me=sim.me,total=me?sim.sats(me,'surv')+sim.sats(me,'war'):0;
 if(total){
  const [x,y]=m.screen(G.W*.5,G.H*.5),rx=G.W*m.c.z*.43,ry=G.H*m.c.z*.28;
  g.strokeStyle='#85eaff55';g.lineWidth=1;g.setLineDash([3,8]);g.beginPath();g.ellipse(x,y,rx,ry,-.25,0,T);g.stroke();g.setLineDash([]);
  for(let i=0;i<total;i++){
   const a=t*.16+i*T/total,u=rx*Math.cos(a),v=ry*Math.sin(a);
   panel(g,x+u*Math.cos(.25)+v*Math.sin(.25),y+v*Math.cos(.25)-u*Math.sin(.25),a*.5,.87)
  }
 }
 g.restore()
};
// Orthographic projection. Only redraw after the camera rotates.
function globe(canvas,s){
 const g=canvas.getContext('2d'),G=s.G,W=600,R=218,X=300,Y=265;
 const sphere=(x,y)=>{
  const a=T*x/G.W,b=Math.PI*(.5-y/G.H),v=Math.cos(b);
  return [v*Math.sin(a),Math.sin(b),v*Math.cos(a)]
 };
 const north=D.iceLine(G);
 const land=G.land.map(c=>({center:sphere(c.x,c.y),color:c.y<=north?'#d7f4ff':D.mix(s.S.N[s.S.R[c.r].owner].col,'#7eead5',.34),
  pts:c.poly.filter((_,i)=>i%Math.max(1,Math.ceil(c.poly.length/24))===0).map(([x,y])=>sphere(x,y))}));
 const home=G.land[s.me?.cap]||G.land[0];
 let yaw=T*home.x/G.W,pitch=C(Math.PI*(.5-home.y/G.H),-.65,.65),hits=[],down=null;
 function draw(){
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  function project(a,b,r=R){
   const u=a-yaw,v=Math.cos(b),z=v*Math.cos(u),y=Math.sin(b);
   return [X+r*v*Math.sin(u),Y-r*(y*cp-z*sp),y*sp+z*cp]
  }
  g.lineWidth=1;g.clearRect(0,0,W,530);hits=[];
  for(let i=1;i<100;i++){g.fillStyle=i%3?'#b5e8ff99':'#ffffff';g.fillRect(i*137%W,i*i*29%530,2,2)}
  const sea=g.createRadialGradient(218,159,5,X,Y,R);sea.addColorStop(0,'#258aba');sea.addColorStop(.68,'#0a4276');sea.addColorStop(1,'#031533');
  g.save();g.beginPath();g.arc(X,Y,R,0,T);g.fillStyle=sea;g.shadowColor='#41cfff';g.shadowBlur=28;g.fill();g.shadowBlur=0;g.clip();
  function line(arr,col){
   g.beginPath();let go=false;for(const [x,y,z] of arr){if(z>0){if(go)g.lineTo(x,y);else g.moveTo(x,y)}go=z>0}
   g.strokeStyle=col;g.stroke()
  }
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  for(const {center,pts,color} of land){
   if(center[1]*sp+(center[2]*cy+center[0]*sy)*cp<-.05)continue;
   g.beginPath();let n=0;
   for(const pt of pts){
    const z=pt[2]*cy+pt[0]*sy;
    if(pt[1]*sp+z*cp<0)continue;
    g.lineTo(X+R*(pt[0]*cy-pt[2]*sy),Y-R*(pt[1]*cp-z*sp));n++
   }
   if(n<3)continue;
   g.closePath();g.fillStyle=color;g.fill();g.strokeStyle='#0c325bbb';g.stroke()
  }
  for(let i=-6;i<=6;i++)line(Array.from({length:81},(_,j)=>project(j*T/80,i*.23)),'#bdedff33');
  for(let i=0;i<24;i++)line(Array.from({length:45},(_,j)=>project(i*T/24,Math.PI*(j/44-.5))),'#bdedff33');
  const shade=g.createLinearGradient(200,105,445,400);shade.addColorStop(0,'#80efff08');shade.addColorStop(1,'#010823cf');g.fillStyle=shade;g.fillRect(0,0,W,530);
  for(const n of s.live()){
   const c=G.land[n.cap],[x,y,z]=project(T*c.x/G.W,Math.PI*(.5-c.y/G.H));
   if(z<.07)continue;
   hits.push({x,y,n});g.beginPath();g.arc(x,y,n===s.me?9:5,0,T);g.fillStyle=n===s.me?'#ffe58c':'white';g.fill();g.strokeStyle='#13294b';g.stroke()
  }
  g.restore();g.strokeStyle='#91edff';g.lineWidth=2;g.beginPath();g.arc(X,Y,R,0,T);g.stroke();
  const count=s.me?s.sats(s.me,'surv')+s.sats(s.me,'war'):0;
  g.strokeStyle='#92eaff88';g.beginPath();g.ellipse(X,Y,291,94,-.36,0,T);g.stroke();
  for(let i=0;i<count;i++){
   const a=yaw+i*T/count,u=291*Math.cos(a),v=94*Math.sin(a);
   panel(g,X+u*.936+v*.352,Y+v*.936-u*.352,-.36,1.6)
  }
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);down=[e.clientX,e.clientY,yaw,pitch]};
 canvas.onpointermove=e=>{if(!down)return;yaw=down[2]-(e.clientX-down[0])*.012;pitch=C(down[3]+(e.clientY-down[1])*.012,-1.45,1.45);draw()};
 canvas.onpointercancel=()=>down=null;
 canvas.onpointerup=e=>{
  const start=down;down=null;if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*530/r.height;
  const dist=h=>Math.hypot(h.x-x,h.y-y),v=hits.sort((a,b)=>dist(a)-dist(b))[0];
  if(v&&dist(v)<32)A.where(v.n.cap)
 };
 canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();yaw+=e.key==='ArrowLeft'?.25:e.key==='ArrowRight'?-.25:0;pitch=C(pitch+(e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0),-1.45,1.45);draw()};
 draw()
}
const menu=U.menu,refresh=U.reSheet;
U.menu=function(){
 menu.apply(this,arguments);
 if(!U.sheet)return;
 const old=U.sheet.f;
 U.sheet.f=()=>{
  const r=old();if(!r)return r;
  r.t='Meridian';r.s='ORBITAL COMMAND   /   '+U.sim.date();
  r.b='<div class="orbHub"><canvas width="600" height="530" tabindex="0" aria-label="Rotate globe with arrow keys or drag. Tap a capital to visit."></canvas><small>Drag to rotate · Tap a capital to visit</small><div class="orbKeys">'+
   [['go:world','Atlas'],['tab:mil:orbit2100','Deep space'],['tab:mil:polar','Arctic'],['go:gov','Government'],['go:econ','Economy'],['go:mil','Military']].map(([k,t])=>'<button data-a="'+k+'">'+t+'</button>').join('')+'</div></div>'+r.b;return r
 };
 U.reSheet(true)
};
U.reSheet=function(){
 refresh.apply(this,arguments);
 if(!U.sheet)return;
 const canvas=document.querySelector('#sh .orbHub canvas');
 if(canvas?.getContext)globe(canvas,U.sim)
};
})(globalThis.D);
(function(D){
 D.K3.glacier=m=>{
  for(let i=0;i<4;i++){
   const x=(i%2)*13-7,z=(i>>1)*15-7,h=15+i*7;
   const p=[[x-9,z-6],[x+4,z-10],[x+10,z+4],[x+3,z+9],[x-8,z+5]];
   m.set(i%2?0x85cde7:0xa6d7ec,8).slab(p,0,h,.82);
   m.set(0xf2feff,8).slab(p,h-1,h+2,.77)
  }
 };
 const B=D.Battle.prototype,spd=B.spd;
 B.spd=function(u){
  const speed=spd.call(this,u);
  if(this.sky!=='snow'||u.k==='air'||u.t==='walker')return speed;
  return speed*(this.t%40>30?.78:1)
 };
 D.SKY.snow.s='Snow slows infantry. Every 40 seconds a 10-second whiteout slows ground units further. Walkers keep traction.';
 const V=D.BattleView.prototype,draw=V.drawRoute;
 V.drawRoute=function(){
  draw.apply(this,arguments);
  const b=this.b;if(b.sky!=='snow'||b.phase!=='fight')return;
  const g=this.g,w=this.w,h=this.h,t=b.t,storm=t%40>30;
  g.save();g.setTransform(this.d,0,0,this.d,0,0);
  if(storm){g.fillStyle='#daefff22';g.fillRect(0,0,w,h);g.fillStyle='#092340dc';g.fillRect(w/2-79,h*.16,158,25);g.fillStyle='#dcfbff';g.font='bold 12px system-ui';g.textAlign='center';g.fillText('WHITEOUT  /  '+Math.ceil(40-t%40)+'s',w/2,h*.16+17)}
  if(!D.display.reduced&&(!this.on3||storm)){
   g.strokeStyle='#ecfbff99';g.lineWidth=1.25;g.beginPath();
   for(let i=0;i<(storm?115:45);i++){
    const x=(i*173+t*(storm?215:34))%w,y=(i*83+t*(32+i%35))%h;
    g.moveTo(x,y);g.lineTo(x+(storm?9:1),y+3)
   }g.stroke()
  }g.restore()
 };
})(globalThis.D);
(function(D){
 const U=D.ui,labels={gov:'Government',econ:'Economy',mil:'Military',news:'News'};
 U.ACT.deckIndex=()=>{
  const buttons=[...document.querySelectorAll('#pt button[data-a]')];
  const body=buttons.map(b=>'<button data-a="deckPick:'+U.esc(b.dataset.a.split(':')[1])+'">'+U.esc(b.textContent)+'</button>').join('');
  U.open(()=>({t:labels[U.tab]||'Meridian',s:'DEPARTMENT DIRECTORY',b:'<div class="orbKeys directory">'+body+'</div>'}))
 };
 U.ACT.deckPick=k=>{U.shut();U.ACT.sub(k)};
 const render=U.panel;
 U.panel=function(){
  render.apply(this,arguments);
  if(U.tab==='world')return;
  const pn=document.querySelector('#pn'),tabs=document.querySelector('#pt');
  if(!pn?.insertBefore||!tabs)return;
  let bar=pn.querySelector('.deckHead');
  if(!bar){bar=document.createElement('div');bar.className='deckHead';pn.insertBefore(bar,tabs)}
  bar.innerHTML='<button data-a="menu" aria-label="Globe menu">'+D.ic('world')+'</button><b>'+U.esc(labels[U.tab]||'Meridian')+'</b><button data-a="deckIndex">All sections ▦</button><button data-a="go:world" aria-label="Return to map">'+D.ic('x')+'</button>';
  const sel=tabs.querySelector('.on');if(sel&&(sel.offsetLeft<tabs.scrollLeft||sel.offsetLeft+sel.offsetWidth>tabs.scrollLeft+tabs.clientWidth))tabs.scrollLeft=Math.max(0,sel.offsetLeft-26)
 };
})(globalThis.D);
