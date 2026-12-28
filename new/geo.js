/* ==== geo.js ==== */
/* geo: the physical world. Same seed, same world. Never saved, always regrown. */
(function(D){'use strict';
const W0=1000,H0=1400;
D.SHAPES=['One great land','Twin continents','Three lands','The broken ring','Scattered isles','Meridian Ocean','World of oceans'];
/* the largest map is drawn on a bigger sheet, so regions keep their size and the extra room is water */
// IDs 0–6 must keep their original geometry, including RNG draw order.
D.SHAPES.push('Island chains','Inland sea','Great divide','Continental heartland','Polar strait','Crescent coast','Shattered shores','Sapphire archipelago','Windward islands','Peninsulas and outer islands');
D.worldShape=seed=>7+D.hash('atlas:'+seed)%9;
D.sheet=shape=>shape>=6?[1360,1900]:[W0,H0];
/* oceans: name, where its label would like to sit, and how wide the letters may spread */
const SEAS=[['Boreal Ocean',.56,.10,.5],['Meridian Ocean',.50,.345,1],['Sunset Ocean',.10,.335,.4],['Tempest Ocean',.92,.39,.4],['Coral Ocean',.52,.668,1],['Austral Ocean',.57,.90,.5]];
// Generate normalized relief peaks and water corridors from an independent seed.
function atlas(seed,shape,W,H){
 const r=new D.Rng('atlas-v1/'+seed),peaks=[];
 const peak=(x,y,a,b,t=0)=>peaks.push({x:W*(x+r.r(-.028,.028)),y:H*(y+r.r(-.022,.022)),a:a*W*r.r(.85,1.15),b:b*H*r.r(.85,1.15),t:t+r.r(-.25,.25)});
 const ring=(count,start,arc,ax,ay,size)=>{
  for(let i=0;i<count;i++){
   const t=start+arc*i/(count-1);
   peak(.5+ax*Math.cos(t),.5+ay*Math.sin(t),size,size*.65,t+Math.PI/2);
  }
 };
 let channel=()=>false;
 switch(shape){
  case 16:{
   peak(.28,.49,.23,.36);
   for(const y of [.30,.65])for(const x of [.42,.51,.60])peak(x,y,.12,.055);
   for(const y of [.15,.43,.76,.89])peak(.80,y,.09,.06);
   channel=x=>x>.69&&x<.74;
   break;
  }
  case 14:case 15:{
   for(let i=0;i<5;i++)for(let j=0;j<4;j++) {
    const x=.125+j*.25,y=.1+i*.2;
    peak(x+r.r(-.022,.022),y+r.r(-.018,.018),shape===14?.11:.13,.085,r.r(-1,1));
   }
   channel=(x,y)=>Math.abs(y*5-Math.round(y*5))<.09||Math.abs(x*4-Math.round(x*4))<(shape===14?.14:.085);
   break;
  }
  case 7:{
   const tilt=r.r(-.12,.12);
   for(let i=0;i<6;i++){
    const y=.105+i*.158;
    for(const x of [.23,.75])peak(x+tilt*Math.sin(y*6.28),y,.15,.074,r.r(-.8,.8));
   }
   channel=(x,y)=>Math.abs(x-.49-tilt*Math.sin(y*6.28))<.055||Math.abs((y-.028)*6.33-Math.round((y-.028)*6.33))<.105;
   break;
  }
  case 8:{
   const t=r.r(0,6.28);ring(10,t,Math.PI*1.8,.325,.345,.195);
   channel=(x,y)=>Math.hypot((x-.5)/.214,(y-.5)/.216)<1;
   break;
  }
  case 9:{
   const tilt=r.r(-.18,.18);
   for(const y of [.21,.51,.8])for(const x of [.235,.765])peak(x+tilt*(y-.5),y,.225,.168);
   channel=(x,y)=>Math.abs(x-.5-tilt*(y-.5))<.085;break;
  }
  case 10:
   peak(.5,.48,.39,.4);peak(.53,.54,.27,.32,r.r(-1.5,1.5));
   for(const x of [.14,.86])peak(x,r.pick([.12,.88]),.092,.063);
   break;
  case 11:{
   const gap=r.r(.4,.6);
   for(const x of [.25,.55,.76]){peak(x,gap*.48,.235,gap*.42);peak(x,(1+gap)*.5,.21,(1-gap)*.43)}
   channel=(x,y)=>Math.abs(y-gap)<.078;break;
  }
  case 12:{
   const t=r.r(0,6.28);ring(8,t,Math.PI*1.41,.30,.32,.21);
   peak(.5+.29*Math.cos(t-.9),.5+.30*Math.sin(t-.9),.105,.072);
   break;
  }
  case 13:{
   const phase=r.r(0,6.28);
   for(let i=0;i<5;i++){
    const a=phase+i*Math.PI*.4;
    peak(.5+.315*Math.cos(a),.5+.34*Math.sin(a),.224,.123,a);
   }
   peak(.5,.5,.125,.098);break;
  }
 }
 const flip=r.chance(.5),turn=r.chance(.5);
 const warp=(x,y,N)=>{
  x/=W;y/=H;
  if(turn)[x,y]=[y,x];if(flip)x=1-x;
  return [x+.068*N.n2(y*4,x*3),y+.059*N.n2(x*3+7,y*4)];
 };
 return {peaks,channel,warp};
}
function blobs(shape,r,W,H){
  const j=(x,y,a,b)=>({x:x*W+r.r(-40,40),y:y*H+r.r(-50,50),a:a*W*r.r(.92,1.08),b:b*H*r.r(.92,1.08),t:r.r(-.5,.5)});
  if(shape===5)return[j(.50,.23,.44,.185),j(.48,.78,.43,.18),j(.88,.55,.08,.085)];
  if(shape===6)return[j(.28,.165,.25,.115),j(.80,.19,.155,.125),j(.185,.505,.145,.105),j(.70,.505,.235,.095),j(.30,.835,.24,.105),j(.80,.825,.16,.12)];
  if(shape===0)return[j(.5,.5,.46,.38)];
  if(shape===1)return r.chance(.5)?[j(.42,.27,.4,.22),j(.58,.75,.4,.21)]:[j(.28,.48,.27,.4),j(.76,.5,.23,.38)];
  if(shape===2)return[j(.3,.22,.3,.17),j(.72,.45,.27,.2),j(.38,.78,.36,.18)];
  if(shape===3)return[j(.2,.45,.17,.3),j(.5,.16,.36,.12),j(.8,.48,.17,.3),j(.48,.83,.36,.13)];
  const o=[];for(let i=0;i<8;i++)o.push(j(.18+.64*((i*0.618)%1),.1+.8*(i+.5)/8,.17,.085));return o;
}
function clipCell(i,pts,box){
  let P=[[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]],L=[-1,-1,-1,-1];
  // Retain the same 34 nearest sites in stable order without sorting the whole map.
  const a=pts[i],near=[],dist=[];
  for(let k=0;k<pts.length;k++){
    if(k===i)continue;
    const p=pts[k],d=(p[0]-a[0])**2+(p[1]-a[1])**2;
    if(d>=dist[33])continue;
    let t=Math.min(33,near.length);
    while(t>0&&dist[t-1]>d){dist[t]=dist[t-1];near[t]=near[t-1];t--}
    dist[t]=d;near[t]=k;
  }
  for(const j of near){
    const b=pts[j],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,nx=b[0]-a[0],ny=b[1]-a[1];
    const S=P.map(p=>(p[0]-mx)*nx+(p[1]-my)*ny);
    if(!S.some(s=>s>1e-9))continue;
    const Q=[],M=[];
    for(let k=0;k<P.length;k++){
      const n=(k+1)%P.length,A=P[k],B=P[n],sa=S[k],sb=S[n],ia=sa<=0,ib=sb<=0,t=sa/(sa-sb);
      if(ia){Q.push(A);M.push(L[k]);if(!ib){Q.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);M.push(j)}}
      else if(ib){Q.push([A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]);M.push(L[k])}
    }
    P=Q;L=M;
  }
  return{P,L};
}
D.genGeo=function(seed,shapeIn,extension){
  const r=new D.Rng('geo:'+seed),N=D.noise(seed),q0=r.i(0,4),shape=shapeIn===-2?D.worldShape(seed):shapeIn>=0?shapeIn:q0,[W,H]=D.sheet(shape);/* always draw the number, so a reloaded world grows back exactly the same */
  /* sites */
  const sp=shape>=5?71:90,cols=Math.round(W/sp),rows=Math.round(H/sp);let pts=[];
  for(let y=-1;y<=rows;y++)for(let x=-1;x<=cols;x++)pts.push([(x+.5+(y%2?.25:-.25)+r.r(-.36,.36))*W/cols,(y+.5+r.r(-.36,.36))*H/rows]);
  const box=[-W/cols*1.2,-H/rows*1.2,W+W/cols*1.2,H+H/rows*1.2];
  for(let k=0;k<1;k++)pts=pts.map((p,i)=>{const c=clipCell(i,pts,box).P;let A=0,X=0,Y=0;for(let a=0;a<c.length;a++){const b=(a+1)%c.length,z=c[a][0]*c[b][1]-c[b][0]*c[a][1];A+=z;X+=(c[a][0]+c[b][0])*z;Y+=(c[a][1]+c[b][1])*z}return[p[0]*.4+X/(3*A)*.6,p[1]*.4+Y/(3*A)*.6]});
  const verts=[],vk=new Map();
  const vid=(x,y)=>{const a=Math.round(x*4),b=Math.round(y*4);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=vk.get((a+i)+','+(b+j));if(l!==undefined&&D.dist(verts[l].x,verts[l].y,x,y)<.2)return l}verts.push({x,y,nb:[],c:[]});vk.set(a+','+b,verts.length-1);return verts.length-1};
  const edges=[],ek=new Map(),cells=pts.map((p,i)=>({id:i,x:p[0],y:p[1],nb:[],ed:[],r:-1}));
  pts.forEach((p,i)=>{const{P,L}=clipCell(i,pts,box),c=cells[i],ids=P.map(q=>vid(q[0],q[1]));
    for(let k=0;k<P.length;k++){const n=(k+1)%P.length,j=L[k],a=ids[k],b=ids[n];if(a===b)continue;
      let e;if(j>=0){const key=Math.min(i,j)+'_'+Math.max(i,j);e=ek.get(key);if(e===undefined){e=edges.length;edges.push({a:i,b:j,v0:a,v1:b,len:D.dist(verts[a].x,verts[a].y,verts[b].x,verts[b].y),riv:0});ek.set(key,e);verts[a].nb.push([b,e]);verts[b].nb.push([a,e])}
        if(edges[e].len>7)c.nb.push(j)}
      else{e=edges.length;edges.push({a:i,b:-1,v0:a,v1:b,len:1,riv:0})}
      c.ed.push({e,rev:edges[e].v0!==a});
      if(!verts[a].c.includes(i))verts[a].c.push(i);if(!verts[b].c.includes(i))verts[b].c.push(i)}
  });
  for(const c of cells)c.nb=c.nb.filter(j=>cells[j].nb.includes(c.id));
  /* wobbly edges */
  edges.forEach((e,i)=>{const q=new D.Rng(seed+':e'+i),A=[verts[e.v0].x,verts[e.v0].y],B=[verts[e.v1].x,verts[e.v1].y];
    const sub=(p,s,lv,am)=>{if(!lv||D.dist(p[0],p[1],s[0],s[1])<5)return[s];const d=q.r(-am,am),m=[(p[0]+s[0])/2-(s[1]-p[1])*d,(p[1]+s[1])/2+(s[0]-p[0])*d];return sub(p,m,lv-1,am*.8).concat(sub(m,s,lv-1,am*.8))};
    e.pts=[A].concat(e.b<0?[B]:sub(A,B,4,.2))});
  for(const c of cells){c.poly=[];for(const{e,rev}of c.ed){const p=rev?edges[e].pts.slice().reverse():edges[e].pts;for(let k=0;k<p.length-1;k++)c.poly.push(p[k])}}
  /* land and height */
  const world=shape>=7?atlas(seed,shape,W,H):null,bl=world?world.peaks:blobs(shape,r,W,H),nf=shape===4||shape===13?.0042:.0032;
  for(const c of cells){
    const pos=world&&world.warp(c.x,c.y,N);
    const X=world?pos[0]*W:c.x,Y=world?pos[1]*H:c.y;
    let b=-1;for(const o of bl){const co=Math.cos(o.t),si=Math.sin(o.t),dx=X-o.x,dy=Y-o.y,u=(dx*co+dy*si)/o.a,v=(-dx*si+dy*co)/o.b;b=Math.max(b,1-Math.sqrt(u*u+v*v))}
    const ed=Math.min(c.x,W-c.x,c.y,H-c.y);
    c.h0=b+N.fbm(c.x*nf,c.y*nf,4)*1.05-Math.max(0,(70-ed)/70)*1.6;
    c.edge=ed<34;
    if(world&&world.channel(...pos))c.h0=-10;
    if(shape===5&&Math.abs(c.y-H*.5)<120)c.h0=-10;
    /* open water between the continents: two wide oceans across, three narrower ones down */
    if(shape===6){
      const wob=(k,o)=>N.n2(k*.0032+o,o*3.7)*W*.05,across=(y,a,o)=>Math.abs(c.y-H*y-wob(c.x,o))<a,down=(x,a,o)=>Math.abs(c.x-W*x-wob(c.y,o))<a;
      if(across(.345,74,3)||across(.668,74,7)||c.y<H*.345&&down(.565,62,11)||c.y>H*.345&&c.y<H*.668&&down(.395,62,17)||c.y>H*.668&&down(.575,62,23))c.h0=-10;
    }
  }
  const inner=cells.filter(c=>!c.edge),want=shape>=6?186:shape===5?132:shape===4?70:shape===0?80:76,cut=inner.map(c=>c.h0).sort((a,b)=>b-a)[Math.min(want,inner.length-1)];
  for(const c of cells)c.land=!c.edge&&c.h0>cut;
  const comps=()=>{const out=[];for(const c of cells)c.comp=-1;for(const c of cells){if(!c.land||c.comp>=0)continue;const q=[c],g=[];c.comp=out.length;while(q.length){const z=q.pop();g.push(z);for(const n of z.nb){const m=cells[n];if(m.land&&m.comp<0){m.comp=out.length;q.push(m)}}}out.push(g)}return out};
  let isl=0;for(const g of comps())if(g.length<2||(g.length<3&&isl++>2))g.forEach(c=>c.land=false);
  /* fill one-cell lakes, they read as noise */
  for(const c of cells)if(!c.land&&!c.edge&&c.nb.every(n=>cells[n].land)&&r.chance(.6))c.land=true;
  const cm=comps(),land=cells.filter(c=>c.land);
  land.forEach((c,i)=>c.r=i);
  for(const c of cells)c.coast=c.land&&c.nb.some(n=>!cells[n].land);
  const sea=new Map(),q=cells.filter(c=>!c.land);q.forEach(c=>sea.set(c.id,0));for(let i=0;i<q.length;i++)for(const n of q[i].nb)if(!sea.has(n)){sea.set(n,sea.get(q[i].id)+1);q.push(cells[n])}
  const ridge=D.noise(seed+':ridge');
  for(const c of land){c.sd=sea.get(c.id)||1;const rd=1-Math.abs(ridge.fbm(c.x*.0045,c.y*.0045,3))*2.6;c.el=D.clamp(.28*c.sd+.75*Math.max(0,rd)+.25*N.n2(c.x*.01,c.y*.01),0,2)}
  const hs=land.map(c=>c.el).sort((a,b)=>b-a),mt=hs[Math.floor(land.length*.13)],hl=hs[Math.floor(land.length*.32)];
  const mo=D.noise(seed+':moist'),flip=r.chance(.5);
  for(const c of land){
    const lat=Math.abs(c.y/H-.5)*2,pol=flip?1-c.y/H:c.y/H;
    c.temp=D.clamp(.95-pol*.85-c.el*.12+mo.n2(c.x*.004+9,c.y*.004)*.25,0,1);
    c.wet=D.clamp(.52+mo.fbm(c.x*.0048,c.y*.0048,3)*.95-.07*(c.sd-1),0,1);
    c.terr=c.el>=mt?'mount':c.el>=hl?'hills':c.temp<.2?'tundra':c.wet<.33&&c.temp>.42?'desert':c.wet>.8?'marsh':c.wet>.57?'forest':c.wet>.44?'farm':'plains';
  }
  /* rivers: walk vertices downhill to the sea */
  const vh=verts.map(v=>{const L=v.c.map(i=>cells[i]);return L.some(c=>!c.land)?-1:D.sum(L.map(c=>c.el))/L.length+.02});
  const dn=verts.map(()=>-1),cost=verts.map((v,i)=>vh[i]<0&&v.c.some(c=>cells[c].land)?0:Infinity),pq=[];cost.forEach((c,i)=>{if(c===0)pq.push(i)});
  while(pq.length){let b=0;for(let i=1;i<pq.length;i++)if(cost[pq[i]]<cost[pq[b]])b=i;const u=pq.splice(b,1)[0];for(const[v,e]of verts[u].nb){if(vh[v]<0)continue;const c=cost[u]+edges[e].len*.01+Math.max(0,vh[v])*1.2;if(c<cost[v]-1e-9){cost[v]=c;dn[v]=e;verts[v].to=u;pq.push(v)}}}
  const src=verts.map((v,i)=>i).filter(i=>vh[i]>=mt*.82&&dn[i]>=0).sort((a,b)=>cost[b]-cost[a]),rivers=[],used=[];
  for(const s of src){if(rivers.length>=8)break;if(used.some(u=>D.dist(verts[u].x,verts[u].y,verts[s].x,verts[s].y)<150))continue;
    const path=[];let v=s,g=0;while(dn[v]>=0&&vh[v]>=0&&g++<60){path.push({e:dn[v],rev:edges[dn[v]].v0!==v});v=verts[v].to}
    if(path.length<3)continue;used.push(s);const pts=[];let f=1;
    for(const p of path){const E=edges[p.e],z=p.rev?E.pts.slice().reverse():E.pts;pts.push(...(pts.length?z.slice(1):z));E.riv=Math.max(E.riv,f);f+=.5;for(const k of[E.a,E.b])if(k>=0)cells[k].river=true}
    rivers.push({pts,n:path.length})}
  /* sea lanes tie every coast into one graph */
  const lanes=[],coast=land.filter(c=>c.coast),lk=new Set();
  const addLane=(a,b)=>{const k=Math.min(a.r,b.r)+'_'+Math.max(a.r,b.r);if(lk.has(k))return;lk.add(k);const q=new D.Rng(seed+k),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,d=D.dist(a.x,a.y,b.x,b.y),s=q.chance(.5)?1:-1;lanes.push({a:a.r,b:b.r,cx:mx-(b.y-a.y)*.16*s,cy:my+(b.x-a.x)*.16*s,d})};
  const par=cm.map((_,i)=>i),find=i=>par[i]===i?i:par[i]=find(par[i]),cand=[];
  for(let i=0;i<coast.length;i++)for(let j=i+1;j<coast.length;j++){const a=coast[i],b=coast[j],d=D.dist(a.x,a.y,b.x,b.y);if(a.comp!==b.comp)cand.push([d,a,b])}
  cand.sort((x,y)=>x[0]-y[0]);
  for(const[d,a,b]of cand)if(find(a.comp)!==find(b.comp)){par[find(a.comp)]=find(b.comp);addLane(a,b)}
  const near=(a,b)=>lanes.some(l=>[l.a,l.b].some(k=>{const c=land[k];return Math.min(D.dist(c.x,c.y,a.x,a.y),D.dist(c.x,c.y,b.x,b.y))<130}));
  for(const[d,a,b]of cand){if(lanes.length>=(shape>=6?16:9)||d>420)break;if(!near(a,b))addLane(a,b)}
  // Connect the two shores of the ocean along independent shipping lanes.
  if(shape===5)for(const x of [W*.18,W*.52,W*.82]){
    const shore=sign=>coast.filter(c=>sign*(c.y-H*.5)>0)
      .sort((a,b)=>D.dist(a.x,a.y,x,H*.5)-D.dist(b.x,b.y,x,H*.5))[0];
    const a=shore(-1),b=shore(1);if(a&&b)addLane(a,b);
  }
  /* every ocean is crossed in at least two places */
  if(shape===6){
    const cross=(ok,side)=>{const A=coast.filter(c=>ok(c)&&side(c)<0),B=coast.filter(c=>ok(c)&&side(c)>0);let m=1e9,p=null;for(const a of A)for(const b of B){const d=D.dist(a.x,a.y,b.x,b.y);if(d<m&&a.comp!==b.comp){m=d;p=[a,b]}}if(p)addLane(...p)};
    for(const y of [.345,.668])for(const x of [.2,.5,.8])cross(c=>Math.abs(c.x-W*x)<W*.17,c=>c.y-H*y);
    for(const [x,a,b] of [[.565,0,.345],[.395,.345,.668],[.575,.668,1]])cross(c=>c.y>H*a&&c.y<H*b,c=>c.x-W*x);
  }
  /* a few long sea routes between far coasts of the same land */
  const isSea=(x,y)=>{let b=null,m=1e9;for(const c of cells){const d=(c.x-x)**2+(c.y-y)**2;if(d<m){m=d;b=c}}return !b.land};
  const adj0={land,adj:land.map(c=>c.nb.filter(n=>cells[n].land).map(n=>({r:cells[n].r})).concat(lanes.filter(l=>l.a===c.r||l.b===c.r).map(l=>({r:l.a===c.r?l.b:l.a}))))};
  const far=[];for(let i=0;i<coast.length;i++)for(let j=i+1;j<coast.length;j++){const a=coast[i],b=coast[j],d=D.dist(a.x,a.y,b.x,b.y);if(d>120&&d<430)far.push([d,a,b])}
  far.sort((x,y)=>x[0]-y[0]);let ex=0;
  for(const[d,a,b]of far){if(ex>=4||lanes.length>=(shape>=6?24:9))break;if(near(a,b))continue;let ok=0;for(let k=2;k<9;k++){const t=k/10;if(isSea(D.lerp(a.x,b.x,t),D.lerp(a.y,b.y,t)))ok++}if(ok<6)continue;const p=D.route(adj0,a.r,b.r);if(p&&p.length>=6){addLane(a,b);ex++}}
  const adj=land.map(c=>c.nb.filter(n=>cells[n].land).map(n=>({r:cells[n].r,sea:false,riv:edges[ek.get(Math.min(c.id,n)+'_'+Math.max(c.id,n))].riv>0})));
  lanes.forEach((l,i)=>{adj[l.a].push({r:l.b,sea:true,lane:i});adj[l.b].push({r:l.a,sea:true,lane:i})});
  const originalLanes=lanes.length;
  if(extension){
    // New territory is appended in save order. Old routes and straits keep
    // their indices, and every disconnected island gets a sea crossing.
    const first=land.length;
    for(const group of extension)for(const [id,terr,el] of group){
      const c=cells[id];
      if(!c||c.land||c.edge||!Object.hasOwn(D.TERR,terr))throw Error('Invalid expansion');
      Object.assign(c,{land:true,r:land.length,terr,el,sd:1,temp:.55,wet:.5});
      land.push(c);adj.push([]);
    }
    for(const c of land)c.coast=c.nb.some(id=>!cells[id].land);
    for(const c of land.slice(first)){
      for(const id of c.nb){
        const v=cells[id];if(!v.land||v.r>=c.r)continue;
        adj[c.r].push({r:v.r,sea:false,riv:false});adj[v.r].push({r:c.r,sea:false,riv:false});
      }
      if(!adj[c.r].length){
        const dist=v=>D.dist(c.x,c.y,v.x,v.y);
        const v=land.slice(0,c.r).filter(z=>z.coast).sort((a,b)=>dist(a)-dist(b))[0];
        const lane=lanes.length;addLane(c,v);
        adj[c.r].push({r:v.r,sea:true,lane});adj[v.r].push({r:c.r,sea:true,lane});
      }
    }
  }
  /* scenery marks */
  for(const c of land){const q=new D.Rng(seed+':d'+c.id),n=c.terr==='mount'?6:c.terr==='forest'?11:c.terr==='hills'?5:c.terr==='marsh'?6:c.terr==='desert'?4:c.terr==='tundra'?4:3;c.dec=[];
    for(let i=0;i<n*3&&c.dec.length<n;i++){const a=q.r(0,6.28),d=q.r(16,40),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d*.9;if(!inPoly(c.poly,x,y)||!inPoly(c.poly,x,y+5))continue;if(c.dec.some(o=>D.dist(o.x,o.y,x,y)<10))continue;c.dec.push({x,y,s:q.r(.8,1.25),v:q.i(0,2)})}
    c.dec.sort((a,b)=>a.y-b.y)}
  /* name the oceans where the water is widest */
  const oceans=shape!==6?[]:SEAS.map(([nm,x,y,w])=>{
    let best=null,m=-1e9;
    for(const c of cells){if(c.land||c.x<60||c.x>W-60||c.y<60||c.y>H-60)continue;const off=D.dist(c.x,c.y,x*W,y*H);if(off>W*.17)continue;const gap=Math.min(170,...land.map(z=>D.dist(z.x,z.y,c.x,c.y)))-off*.16;if(gap>m){m=gap;best=c}}
    return best&&{nm,x:best.x,y:best.y,w};
  }).filter(Boolean);
  if(world){
    // Place labels in actual open water. Separate them from land and each other.
    const water=cells.filter(c=>!c.land&&c.x>110&&c.x<W-110&&c.y>78&&c.y<H-78)
      .map(c=>({x:c.x,y:c.y,gap:Math.min(...land.map(z=>D.dist(z.x,z.y,c.x,c.y)))}));
    for(const [nm] of new D.Rng('seas:'+seed).shuffle(SEAS.concat(['Lantern Sea','Jade Sea','Sea of Glass','Amber Sea','Windward Sea','Silver Sea'].map(n=>[n])))){
      let best=null,score=-1;
      for(const c of water){
        const sep=Math.min(600,...oceans.map(o=>D.dist(c.x,c.y,o.x,o.y)));
        const value=Math.min(c.gap,sep*.53)+sep*.055;
        if(sep>235&&value>score){best=c;score=value}
      }
      if(best)oceans.push({nm,x:best.x,y:best.y,w:.5});
    }
  }
  return{seed,shape,W,H,cells,edges,verts,land,rivers,lanes,originalLanes,adj,ek,oceans};
};
/* some inland regions hold a lake. Worked out from the world's seed whenever it is asked for, so nothing is saved and old
   campaigns get theirs too. It keeps clear of the city, of roads to the neighbours and of rivers */
D.lakeOf=function(G,c){
  if(c.lakeAt!==undefined)return c.lakeAt;c.lakeAt=null;const p={marsh:.8,tundra:.42,hills:.34,mount:.34,forest:.36,farm:.26,plains:.26,desert:.05}[c.terr]||0,r=new D.Rng(G.seed+':lake'+c.id);if(!r.chance(c.coast?p*.55:p))return null;
  const line=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=D.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-ax-dx*t,y-ay-dy*t)};let best=null,m=7;
  for(let i=0;i<30;i++){const a=r.r(0,6.283),d=r.r(19,36),x=c.x+Math.cos(a)*d,y=c.y+Math.sin(a)*d;if(!inPoly(c.poly,x,y))continue;let g=Math.min(14,Math.hypot(x-c.x,y-c.y)-14,Math.hypot(x-c.x-11,y-c.y+5)-4,Math.hypot(x-c.x+11,y-c.y-5)-4);for(const q of c.poly)g=Math.min(g,Math.hypot(q[0]-x,q[1]-y)-3);for(const e of G.adj[c.r])if(!e.sea){const b=G.land[e.r],u=.64*c.x+.36*b.x,v=.46*c.y+.54*b.y;g=Math.min(g,line(x,y,c.x,c.y,u,v)-2.5,line(x,y,u,v,b.x,b.y)-2.5)}if(g>m){m=g;best={x,y}}}
  if(best){best.rx=m*1.08;best.ry=m*.78;best.a=r.r(-.6,.6);best.w=[...Array(10)].map(()=>r.r(.8,1.12))}return c.lakeAt=best};
const inPoly=D.inPoly=(P,x,y)=>{let k=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])k=!k}return k};
/* Dijkstra over regions; pass a cost function that returns Infinity for closed ground */
/* A binary heap ordered by distance, then region number, settles regions in the same order as a full scan. */
D.route=function(G,from,to,cost){
  const n=G.land.length,d=new Float64Array(n).fill(Infinity),p=new Int16Array(n).fill(-1),done=new Uint8Array(n);d[from]=0;
  const hd=[0],hi=[from],less=(a,b)=>hd[a]<hd[b]||(hd[a]===hd[b]&&hi[a]<hi[b]);
  const swap=(a,b)=>{let t=hd[a];hd[a]=hd[b];hd[b]=t;t=hi[a];hi[a]=hi[b];hi[b]=t};
  const push=(v,i)=>{let k=hd.length;hd.push(v);hi.push(i);while(k>0){const q=(k-1)>>1;if(!less(k,q))break;swap(k,q);k=q}};
  const pop=()=>{const i=hi[0],last=hd.length-1;swap(0,last);hd.pop();hi.pop();let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hd.length&&less(l,m))m=l;if(r<hd.length&&less(r,m))m=r;if(m===k)break;swap(k,m);k=m}return i};
  while(hd.length){const v=hd[0],u=pop();if(done[u]||v!==d[u])continue;if(u===to)break;done[u]=1;
    for(const e of G.adj[u]){const c=cost?cost(u,e.r,e):1;if(d[u]+c<d[e.r]){d[e.r]=d[u]+c;p[e.r]=u;push(d[e.r],e.r)}}}
  if(d[to]===Infinity)return null;const path=[];for(let v=to;v!==from;v=p[v])path.unshift(v);return path;
};
})(globalThis.D=globalThis.D||{});

