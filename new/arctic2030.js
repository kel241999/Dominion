// Modern Arctic. Terrain and pack ice adapted from the engine's ice and aurora modules.
// The ice limit follows this world's land distribution, including older worlds.
(function(D){
'use strict';
const C=D.clamp;
const limits=new WeakMap(),sheets=new WeakMap();
D.iceLine=G=>{
 if(!limits.has(G)){
  const north=G.land.map(c=>c.y).sort((a,b)=>a-b);
  limits.set(G,north[Math.floor(north.length*.18)])
 }
 return limits.get(G)
};
D.arcticOpen=day=>day%360>=180&&day%360<270;
D.packIce=function(sheet,G,day){
 const thaw=D.arcticOpen(day);
 let ice=sheets.get(G);
 if(!ice||ice.thaw!==thaw){
  ice={thaw,canvas:makeIce(G,thaw)};
  sheets.set(G,ice)
 }
 sheet.drawImage(ice.canvas,-280,-280,G.W+560,D.iceLine(G)+420)
};
// The chart and the globe share the same fractured shelves and seasonal edge.
D.iceFloes=function*(G,thaw){
 const north=D.iceLine(G)*(thaw?.63:1),r=new D.Rng('floes/'+G.seed),noise=D.noise('shelf/'+G.seed);
 for(const c of G.cells){
  if(c.land||!c.poly?.length||c.y>north+70)continue;
  const cover=C(1-c.y/(north+1)+noise.n2(c.x*.006,c.y*.008)*.55,0,1);
  if(cover<.08)continue;
  const shelf=c.y<north*(.51+.23*Math.sin(c.x*.012))&&cover>.42;
  const f=shelf?1:r.r(.26,.74)*(.7+.42*cover);
  const p=c.poly.map(([x,y])=>{
   const a=shelf?.945:f*(.86+.22*noise.n2(x*.08,y*.08));
   return [c.x+(x-c.x)*a,c.y+(y-c.y)*a]
  });
  // Fractured edges and a vertical ice face on the southern shore of each floe.
  const edge=[];
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dy=b[1]-a[1];
   edge.push(a);
   if(dx*dx+dy*dy>90){
    const q=r.r(.32,.68),cut=r.r(-.12,.12);
    edge.push([a[0]+dx*q+dy*cut,a[1]+dy*q-dx*cut])
   }
  }
  yield {c,shelf,cover,p,edge}
 }
};
function makeIce(G,thaw){
 const K=D.display.quality==='Low' ? .55 : Math.min(1.45,3072/(G.W+560)),cv=document.createElement('canvas');cv.width=Math.round((G.W+560)*K);cv.height=Math.round((D.iceLine(G)+420)*K);const g=cv.getContext('2d');g.scale(K,K);g.translate(280,280);
 const north=D.iceLine(G)*(thaw?.63:1),r=new D.Rng('cracks/'+G.seed);
 g.save();
 const base=g.createLinearGradient(0,-70,0,north+20);
 base.addColorStop(0,'#dbfaff00');base.addColorStop(.30,'#e0fdffdb');base.addColorStop(.47,'#69cbec72');base.addColorStop(1,'#397ee000');
 g.fillStyle=base;g.fillRect(-250,-70,G.W+500,north+95);
 for(const {c,shelf,cover,p,edge} of D.iceFloes(G,thaw)){
  function fill(dx,dy,col){
   g.beginPath();for(const [x,y] of edge)g.lineTo(x+dx,y+dy);
   g.closePath();g.fillStyle=col;g.fill()
  }
  for(let i=0;i<(shelf?0:11);i++){
   const v=r.pick(p),b=r.r(1.12,1.53),x=c.x+(v[0]-c.x)*b,y=c.y+(v[1]-c.y)*b;
   const k=r.r(.8,3.3);g.fillStyle='#b6e9efac';g.beginPath();g.moveTo(x-k,y);g.lineTo(x,y-k*.6);g.lineTo(x+k,y);g.lineTo(x+k*.6,y+k*.73);g.fill()
  }
  g.globalAlpha=shelf?1:.55+.45*cover;
  fill(2,8,'#063254af');fill(0,5,'#227595');fill(0,3,'#59bdd0');
  for(let i=0;i<edge.length;i++){
   const [x,y]=edge[i],[u,v]=edge[(i+1)%edge.length];
   g.fillStyle=x<u?'#7bd6df':'#418eac';
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineTo(u,v+4);g.lineTo(x,y+4);g.fill()
  }
  const tint=g.createLinearGradient(c.x-14,c.y-27,c.x+12,c.y+30);
  tint.addColorStop(0,'#ffffff');tint.addColorStop(.64,'#bce7f6');tint.addColorStop(1,'#7bbbdc');
  fill(0,0,tint);g.strokeStyle='#f1ffff';g.lineWidth=.95;g.stroke();
  g.save();g.clip();
  for(let j=0;j<4;j++){
   let [x,y]=r.pick(p);g.beginPath();g.moveTo(x,y);
   for(let l=0;l<4;l++){x+=(c.x-x)*.25+r.r(-4,4);y+=(c.y-y)*.25+r.r(-4,4);g.lineTo(x,y)}
   g.strokeStyle='#478bb578';g.lineWidth=r.r(.5,1.6);g.stroke()
  }
  g.restore()
 }
 g.restore();
 g.globalCompositeOperation='destination-in';
 for(const[x0,y0,x1,y1]of[[-100,0,G.W+100,0],[0,-46,0,north+145]]){const k=g.createLinearGradient(x0,y0,x1,y1),v=y1!==y0;k.addColorStop(0,'#0000');k.addColorStop(v?.27:.13,'#000');k.addColorStop(v?.8:.87,'#000');k.addColorStop(1,'#0000');g.fillStyle=k;g.fillRect(-280,-280,G.W+560,D.iceLine(G)+420)}
 return cv
};
D.snowfield=function(g,G,day,lens){
 const north=D.iceLine(G),rng=new D.Rng('drift'+G.seed);
 const amount=(D.arcticOpen(day)?.7:1)*(lens==='pol'?.62:1);
 g.save();
 const frost=g.createLinearGradient(0,0,0,north+50);
 frost.addColorStop(0,'#f6ffffea');frost.addColorStop(.72,'#c8e9f099');frost.addColorStop(1,'#f7ffff00');
 for(const c of G.land){
  if(c.y>north+38)continue;
  g.save();g.beginPath();for(const p of c.poly)g.lineTo(...p);g.closePath();g.clip();
  g.globalAlpha=amount;g.fillStyle=frost;g.fill();g.globalAlpha=amount*C((north+40-c.y)/140,0,.67);
  for(let i=0;i<(D.display.quality==='Low'?5:14);i++){
   const x=c.x+rng.r(-48,48),y=c.y+rng.r(-45,45);
   g.beginPath();g.moveTo(x-22,y+7);g.quadraticCurveTo(x,y-6,x+19,y-5);
   g.strokeStyle=i%3?'#ffffff61':'#6c9bba44';g.lineWidth=rng.r(.6,2);g.stroke()
  }
  g.restore()
 }
 g.restore()
}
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
  if(!this.c.arctic||this.sky!=='snow'||u.k==='air'||u.t==='walker')return speed;
  return speed*(this.t%40>=30?.78:1)
 };
 D.SKY.snow.s='Snow slows infantry. In the Arctic, a 10-second whiteout every 40 seconds slows ground troops further. Walkers keep traction.';
 const V=D.BattleView.prototype,draw=V.drawRoute;
 V.drawRoute=function(){
  draw.apply(this,arguments);
  const b=this.b;if(!b.c.arctic||b.sky!=='snow'||b.phase!=='fight')return;
  const g=this.g,w=this.w,h=this.h,t=b.t,storm=t%40>=30;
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

// Freight rides on existing sea control. Never generate a second set of patrols or save geometry.
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc,charts=new WeakMap();
M.polarRoutes=function(){
 const G=this.G;
 if(!charts.has(G)){
  const north=D.iceLine(G),routes=[];
  for(const z of this.seas()){
   const ice=z.cells.map(i=>G.cells[i]).filter(c=>c.y<=north&&c.x>=0&&c.x<=G.W&&c.y>=0);
   if(!ice.length||!z.shore.length)continue;
   // Place the chart marker on real navigable water near the summer ice margin.
   const cx=ice.reduce((sum,c)=>sum+c.x,0)/ice.length;
   const anchor=ice.sort((a,b)=>D.dist(a.x,a.y,cx,north*.78)-D.dist(b.x,b.y,cx,north*.78))[0];
   routes.push({z,anchor,area:ice.length})
  }
  const lanes=routes.sort((a,b)=>b.area-a.area||a.z.i-b.z.i).slice(0,3).sort((a,b)=>a.anchor.x-b.anchor.x);
  lanes.forEach((r,i)=>{r.resource=['oil','metal','silicon'][i];r.number=i+1});
  charts.set(G,lanes)
 }
 return charts.get(G)
};
M.arcticRoute=function(z){return this.polarRoutes().find(r=>r.z===z)};
M.arcticFreight=function(){
 const S=this.S;
 if(!D.arcticOpen(S.day)||S.day%30||S.arcticPaid===S.day)return;
 S.arcticPaid=S.day;
 const routes=this.polarRoutes();
 if(routes.length&&S.day%360===180&&this.me)this.news('econ',this.me.i,'Summer shipping opens in the Arctic',
  ['Freight runs through September. Open Military › Arctic to review the northern patrols.'],{i:2});
 for(const {z,resource} of routes){
  const h=this.zoneHeld(z);
  if(!h||h.con!=null)continue;
  const n=this.n(h.by);
  n.hz.stock[resource]+=1;n.ec.tre+=.5;
  if(this.isMe(n.i))this.news('econ',n.i,'Arctic freight arrives from the '+z.nm,
   ['Your patrol secured $500M in shipping fees and 1 unit of '+resource+'.'],{i:1})
 }
};
const zones=M.zoneMonth;
M.zoneMonth=function(){
 zones.call(this);
 this.arcticFreight()
};
function status(s,r){
 const h=s.zoneHeld(r.z);
 if(!h)return s.zonePower(r.z).length?'Patrols pending or contested':'Unclaimed';
 return E(s.n(h.by).name)+(h.con!=null?' · Contested':' · In control')
}
function season(day){
 const now=day%360;
 return D.arcticOpen(day)?'Open through September':now<180?'Opens in July':'Reopens next July'
}
D.arcticLabel=function(s,q,g,x,y){
 const r=s.arcticRoute(q);if(!r)return;
 const open=D.arcticOpen(s.S.day);
 g.save();g.textAlign='center';g.lineWidth=3.5;g.strokeStyle='#041b31';
 g.fillStyle=open?'#acf8d2':'#bfeaff';
 const label=open?'Arctic · '+r.resource:'Ice · freight closed';
 g.strokeText(label,x,y);g.fillText(label,x,y);g.restore()
};
D.arcticSummary=function(s,z){
 const r=s.arcticRoute(z);
 return r?'<div class="console"><b>Arctic freight · '+r.resource+'</b><small>'+season(s.S.day)+' · Uncontested control earns $500M and 1 unit monthly during the summer season.</small></div>':''
};
U.ACT.locateSea=id=>{
 const s=U.sim,m=U.map,z=s.seas()[+id];
 if(z&&s.arcticRoute(z))return U.ACT.northView(id);
 U.go('world');m.sel=-1;m.lens='sea';m.dirty=true;
 if(z)m.go(z.x,z.y,Math.max(m.zf*1.6,Math.min(1.5,m.vw()/335)));
 else m.fit();
 U.hud()
};
U.ACT.northView=id=>{
 const s=U.sim,m=U.map,r=s.polarRoutes().find(r=>r.z.i===+id);
 const north=D.iceLine(s.G),center=s.G.W/2;
 const target=r?.anchor||s.G.land.filter(c=>c.y<=north).sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center))[0];
 U.go('world');m.sel=-1;m.lens=r?'sea':'sat';
 m.angles(0,D.display.terrain?42:0);m.zf=m.fitZ();
 m.go(target.x,target.y,Math.max(m.zf*1.6,Math.min(1.5,m.vw()/335)));
 m.syncCompass?.();U.hud()
};
const chartsSVG=new WeakMap();
function overview(s){
 const G=s.G,h=D.iceLine(G)+70;
 if(!chartsSVG.has(G)){
  const cells=G.land.filter(c=>c.y<=h+65).map(c=>{
   const pts=c.poly.map(([x,y])=>Math.round(x)+','+Math.round(y)).join(' ');
   return '<polygon points="'+pts+'" fill="'+(c.y<h-70?'#b5e5f5':'#417c99')+'" stroke="#193856" stroke-width="2"/>'
  }).join('');
  const pins=s.polarRoutes().map(({anchor:a,number:i})=>{
   const r=G.W*.032;
   return '<circle cx="'+a.x+'" cy="'+a.y+'" r="'+r+'" fill="#081c33" stroke="#6fe9d9" stroke-width="4"/><text x="'+a.x+'" y="'+(a.y+r*.33)+'" fill="white" text-anchor="middle" font-size="'+r+'">0'+i+'</text>'
  }).join('');
  chartsSVG.set(G,'<svg aria-hidden="true" style="display:block;width:100%;max-height:146px;border-radius:12px;background:linear-gradient(#164364,#0b2037)" viewBox="0 -45 '+G.W+' '+(h+45)+'" preserveAspectRatio="xMidYMid meet">'+cells+pins+'</svg>')
 }
 return chartsSVG.get(G)
}
U.PN.mil_arctic=()=>{
 const s=U.sim,day=s.S.day,lanes=s.polarRoutes(),me=s.me,open=D.arcticOpen(day);
 const months=D.MON.map((name,i)=>'<span style="flex:1;text-align:center;border-radius:3px;background:'+(i>=6&&i<9?'#216159':'#203e59')+';color:'+(i===Math.floor(day%360/30)?'#ffdf93':'#d5efff')+';padding:5px 0;border-bottom:2px solid '+(i===Math.floor(day%360/30)?'#ffdf93':'transparent')+'">'+name[0]+'</span>').join('');
 const rows=lanes.map(route=>{
  const {z,resource,number}=route;
  const assigned=me?s.patrolAt(me,z):0;
  return '<div class="console"><div class="signal">0'+number+'　/　'+resource.toUpperCase()+'</div><b>'+E(z.nm)+'</b><div>'+status(s,route)+'</div>'+
    (me?'<small>'+assigned+' assigned · '+(s.seaReach(me,z)?s.patrolFree(me)+' ships free':'Requires a coast here or control of an adjacent sea')+'</small>':'')+
    '<div class="row"><button class="btn" data-a="northView:'+z.i+'">View route</button><button class="btn pri" data-a="seaZone:'+z.i+'">Patrols</button></div></div>'
 }).join('');
 return '<section class="ops"><div class="signal">ARCTIC　/　'+E(s.date())+'</div><h3>'+(open?'Summer passage':'Pack ice')+'</h3>'+
  overview(s)+'<div class="row"><button class="btn pri" data-a="northView:-1">Explore the Arctic ↗</button><button class="btn" data-a="orbitDesk:arctic">Orbit ↗</button></div>'+
  '<p>Glaciers mark the northern provinces. Snow slows infantry. During a whiteout, ground troops lose another 22% of their speed for 10 seconds. Walkers and aircraft are exempt.</p>'+
  '<h3>Freight · '+season(day)+'</h3><div style="display:flex;gap:3px" aria-label="Shipping season July through September">'+months+'</div>'+
  '<p>Assign navy patrols year-round. At the start of July, August and September, each uncontested route delivers $500M and one unit of its resource to the controlling nation. Patrol costs and ordinary sea trade continue all year.</p>'+
  (rows||'<p>This world has no accessible sea zone in the ice belt.</p>')+
  '<button class="btn" data-a="tab:mil:navy">Navy headquarters</button></section>'
};
})(globalThis.D);

// The marker sits over the polar portion of the sea, even if its name is farther south.
(function(D){
 const U=D.ui,tap=U.tap;
 U.tap=function(k,id,x,y){
  const m=U.map;
  if((k==='sea'||k==='region')&&U.live&&U.tab==='world'&&!U.sheet&&!U.gp&&!m.arm&&m.lens==='sea'){
   for(const hit of m.iceHits||[]){
    if(hit.world!==U.sim.G)continue;
    const dx=x-hit.x,dy=y-hit.y;
    if(Math.hypot(dx,dy)<17||(hit.width&&Math.abs(dx)<hit.width/2+3&&Math.abs(dy-25)<10)){
     U.settle?.();return U.ACT.seaZone(hit.zone)
    }
   }
  }
  return tap.apply(this,arguments)
 };
 D.drawArcticRoutes=(m,g)=>{
  const s=m.sim,open=D.arcticOpen(s.S.day);
  m.iceHits=[];
  g.save();g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';
  for(const {z,anchor,number} of s.polarRoutes()){
   const [x,y]=m.screen(anchor.x,anchor.y);
   if(x<-50||y<-30||x>m.w+50||y>m.h+30)continue;
   const [a,b]=m.screen(z.x,z.y,-8);
   if(Math.abs(x-a)<84&&y-b>-18&&y-b<65)continue;
   g.fillStyle='#062136ee';g.strokeStyle=open?'#85f5c7':'#cef3ff';g.lineWidth=1.5;
   g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.fill();g.stroke();
   g.fillStyle=g.strokeStyle;g.fillText('0'+number,x,y);
   const hit={world:s.G,x,y,zone:z.i};
   m.iceHits.push(hit);
   if(m.c.z>.75&&Math.hypot(x-a,y-b)>104){
    const name=z.nm+' · '+(open?'Open':'Ice');
    hit.width=g.measureText(name).width;
    g.lineWidth=4;g.strokeStyle='#06162add';
    g.strokeText(name,x,y+25);g.fillText(name,x,y+25)
   }
  }
  g.restore()
 }
})(globalThis.D);
