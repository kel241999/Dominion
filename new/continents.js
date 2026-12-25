/* ==== continents.js ==== Every world has continents. They are worked out from the land itself, so nothing is saved and old campaigns have them too. */
(function(D){
'use strict';
const NAMES=['Avaloria','Kaldara','Ostara','Zephyra','Tethyra','Luminara','Pangora','Orithia','Sylvara','Austera','Umbriel','Borealia'];
const COLS=['#d98a5b','#5fae86','#8f7fd0','#d9b850','#4f9fc6','#cf6f8c','#8fb04e','#b79a7c'];
const MOST=7;
function build(G){
  const land=G.land,near=c=>c.nb.map(id=>G.cells[id]).filter(n=>n.land),by=new Map();
  // Land added later by an expansion belongs to whatever it grew next to, so names never move.
  const old=land.filter(c=>c.comp>=0);
  for(const c of old)(by.get(c.comp)||by.set(c.comp,[]).get(c.comp)).push(c);
  let parts=[];
  for(const g of by.values()){
    const k=g.length>old.length*.31?Math.max(2,Math.min(5,Math.round(g.length/old.length*5.2))):1;
    parts.push(...(k>1?split(g,k,near):[g]));
  }
  const gap=(a,b)=>{let m=1e9;for(const p of a)for(const q of b)m=Math.min(m,(p.x-q.x)**2+(p.y-q.y)**2);return m};
  // Small islands count with the nearest big land.
  for(;;){
    parts.sort((a,b)=>b.length-a.length||a[0].r-b[0].r);
    const s=parts[parts.length-1];
    if(parts.length<2||s.length>=old.length*.075&&parts.length<=MOST)break;
    parts.pop();
    let best=parts[0],m=1e9;for(const p of parts){const d=gap(s,p);if(d<m){m=d;best=p}}
    best.push(...s);
  }
  const of=new Array(land.length).fill(0);
  parts.forEach((g,i)=>g.forEach(c=>of[c.r]=i));
  for(const c of land)if(!(c.comp>=0)){
    let best=null,m=1e9;for(const o of old){const d=(o.x-c.x)**2+(o.y-c.y)**2;if(d<m){m=d;best=o}}
    of[c.r]=best?of[best.r]:0;
  }
  const names=new D.Rng('continents:'+G.seed).shuffle(NAMES.slice());
  const list=parts.map((g,i)=>{
    const L=land.filter(c=>of[c.r]===i),x=D.sum(L.map(c=>c.x))/L.length,y=D.sum(L.map(c=>c.y))/L.length,top=Math.min(...L.map(c=>c.y));
    // Where the name may stand: on the land, or on the water right beside it.
    const seen=new Set(),spots=[];
    for(const c of L)for(const n of [c,...c.nb.map(id=>G.cells[id])])if(!seen.has(n.id)&&(n===c||!n.land)){seen.add(n.id);spots.push([n.x,n.y])}
    return {i,nm:names[i],col:COLS[i%COLS.length],r:L.map(c=>c.r),x,y,top,spots};
  });
  return {list,of};
}
/* cut one big landmass into k lands that each hang together */
function split(g,k,near){
  const cx=D.sum(g.map(c=>c.x))/g.length,cy=D.sum(g.map(c=>c.y))/g.length,d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  let seeds=[g.reduce((a,b)=>d2(b,{x:cx,y:cy})>d2(a,{x:cx,y:cy})?b:a)];
  while(seeds.length<k)seeds.push(g.reduce((a,b)=>Math.min(...seeds.map(s=>d2(s,b)))>Math.min(...seeds.map(s=>d2(s,a)))?b:a));
  let who;
  for(let t=0;t<6;t++){
    // All lands grow at once, smallest first, one region at a time.
    who=new Map(seeds.map((s,i)=>[s,i]));
    const size=seeds.map(()=>1),edge=seeds.map(s=>[s]),open=seeds.map(()=>true);
    while(open.some(Boolean)){
      let i=-1;for(let j=0;j<k;j++)if(open[j]&&(i<0||size[j]<size[i]))i=j;
      let best=null,m=1e9;
      for(const c of edge[i])for(const n of near(c))if(!who.has(n)){const d=d2(n,seeds[i]);if(d<m){m=d;best=n}}
      if(!best){open[i]=false;continue}
      who.set(best,i);size[i]++;edge[i].push(best);
    }
    const next=seeds.map((s,i)=>{const L=g.filter(c=>who.get(c)===i),x=D.sum(L.map(c=>c.x))/L.length,y=D.sum(L.map(c=>c.y))/L.length;return L.reduce((a,b)=>d2(b,{x,y})<d2(a,{x,y})?b:a)});
    if(next.every((s,i)=>s===seeds[i]))break;
    if(t<5)seeds=next;
  }
  return seeds.map((_,i)=>g.filter(c=>who.get(c)===i));
}
D.continents=G=>G.conts&&G.conts.of.length===G.land.length?G.conts:(G.conts=build(G));
D.continentOf=(G,r)=>{const c=D.continents(G);return c.list[c.of[r]]};
/* who holds a continent: nations with land there, biggest share first */
D.Sim.prototype.holders=function(i){
  const c=D.continents(this.G).list[i],m=new Map();
  for(const r of c.r){const x=this.S.R[r],h=m.get(x.owner)||{n:x.owner,regions:0,pop:0};h.regions++;h.pop+=x.pop;m.set(x.owner,h)}
  return [...m.values()].sort((a,b)=>b.regions-a.regions||b.pop-a.pop||a.n-b.n);
};
/* names in spaced capitals, clear of every other name */
D.continentNames=function(m,g,rects){
  const z=m.c.z;if(z>.8)return;
  const size=Math.round(D.clamp(z*34,13,20));
  g.font='700 '+size+'px "Barlow Condensed","Liberation Sans Narrow",sans-serif';
  for(const c of D.continents(m.G).list){
    const text=c.nm.toUpperCase().split('').join('\u2009'),r=g.measureText(text).width/2+5,[cx,cy]=m.screen(c.x,c.y);
    let best=null,score=1e9;
    for(const [wx,wy] of c.spots){
      const [x,y]=m.screen(wx,wy),d=(x-cx)**2+((y-cy)*1.3)**2;
      if(d>=score||rects.some(q=>Math.abs(q.x-x)<q.r+r&&Math.abs(q.y-y)<(q.size+size)*.55+2))continue;
      score=d;best=[x,y];
    }
    if(!best)continue;
    const [x,y]=best;if(x<-r||x>m.w+r||y<0||y>m.h)continue;
    rects.push({x,y,r,size});
    g.lineWidth=4;g.strokeStyle='#071e30d9';g.strokeText(text,x,y);g.fillStyle='#ffd98a';g.fillText(text,x,y);
  }
};
})(D);
