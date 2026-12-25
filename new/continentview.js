/* ==== continentview.js ==== A page for every continent, and the Continents map view. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc;
const tint=D.MapView.prototype.tint;
D.MapView.prototype.tint=function(r){return this.lens==='cont'?D.continentOf(this.G,r).col:tint.call(this,r)};
const dot=c=>`<i class="cdot" style="background:${c.col}"></i>`;
A.continents=()=>{
  D.audio.play('tap');
  U.open(()=>{const s=U.sim,L=D.continents(s.G).list;return{t:'Continents',s:`${L.length} on this world`,b:`<div class="card">${L.map(c=>{const h=s.holders(c.i);
    return `<button class="li" data-a="continent:${c.i}">${dot(c)}<div class="g"><b>${E(c.nm)}</b><span>${h.length===1?'All held by':h.length+' nations, led by'} ${E(s.n(h[0].n).name)}</span></div><span>${c.r.length} regions</span></button>`}).join('')}</div>
    <button class="btn" style="margin-top:12px" data-a="lense:cont">Color the map by continent</button>`}});
};
A.continent=i=>{
  D.audio.play('tap');
  U.open(()=>{const s=U.sim,c=D.continents(s.G).list[+i],h=s.holders(+i),me=s.S.me?h.find(x=>x.n===s.S.me.n):null,pop=D.sum(h.map(x=>x.pop));
    return{pre:dot(c),t:E(c.nm),s:`Continent. ${c.r.length} regions, ${Math.round(pop)}M people`,b:`${s.S.me?`<p style="margin-bottom:12px">${me?me.regions===c.r.length?'You hold the whole continent.':`You hold ${me.regions} of its ${c.r.length} regions.`:'You hold no land here.'}</p>`:''}
    <div class="card">${h.map(x=>{const n=s.n(x.n),p=Math.round(x.regions/c.r.length*100);return `<button class="li" data-a="nation:${x.n}">${U.fl(n)}<div class="g"><b>${E(n.name)}</b><span>${x.regions} ${x.regions===1?'region':'regions'}, ${x.pop.toFixed(1)}M people</span></div><b>${p}%</b></button>`}).join('')}</div>
    <div class="paths" style="margin-top:12px"><button class="btn" data-a="lense:cont">Show on the map</button><button class="btn" data-a="continents">All continents</button></div>`}});
};
/* region and nation pages say where they are */
const add=(open,where)=>function(id){
  open.apply(this,arguments);const f=U.sheet?.f;if(!f)return;
  U.sheet.f=()=>{const v=f(),r=where(id);if(v&&r!=null){const c=D.continentOf(U.sim.G,r);v.b=`<button class="contlink" data-a="continent:${c.i}">${dot(c)}${E(c.nm)}</button>`+v.b}return v};
  U.reSheet(true);
};
U.region=add(U.region,r=>r);
U.nation=add(U.nation,i=>{const n=U.sim.n(i);return n.alive?n.cap:null});
})(D);
