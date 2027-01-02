/* The six new battlegrounds and the shore: everybody can get everywhere that matters. Run: node tests/maps2030.mjs [page.html] */
import assert from 'node:assert/strict';
import {load,side,play} from './page2030.mjs';
const D=load(),types=['city','fort','field','conq','skir','conv'],terr=Object.keys(D.TERR);
const make=(ground,type,t,seed,o={})=>new D.Battle({seed,type,terr:t,ground,me:0,city:type==='city',hard:1,sides:[side('a',['inf','inf','arm','rec','art','med']),side('b',['inf','inf','arm','rec','air','arm'])],...o});
assert.deepEqual([...D.NEW2030],['skyline','strip','port','plant','compound','caves']);
let n=0;
for(const k of D.NEW2030)for(const ty of types)for(let s=0;s<6;s++){
  const at=`${k} ${ty} ${s}`,b=make(k,ty,terr[(s*3+n)%8],'g'+at);n++;
  const g=b.core?[b.core.x,b.core.y]:b.hq?[b.hq[0].x,b.hq[0].y]:[260,790],f=b.field(g[0],g[1],'trk'),ok=(x,y)=>f[Math.floor(y/20)*26+Math.floor(x/20)]<1e8;
  for(const l of b.lanes)for(const[x,y]of l.pts)if(x>10&&x<510&&y>10&&y<810)assert(ok(x,y),at+' lane blocked at '+x+','+y);
  for(const z of[...b.sites,...b.posts||[],...b.hq||[]])assert(ok(z.x,z.y),at+' a place is cut off');
  let room=0;for(let i=0;i<300;i++)if(!b.canPlace('arm',20+i*37%480,540+i*53%260))room++;assert(room>=60,at+' has room for armor: '+room);assert(b.houses.length<=90,at+' houses '+b.houses.length);
}
/* the shore: water where the attacker starts, a way off the beach everywhere */
for(const[ty,s]of[['conq',0],['city',1],['fort',1]])for(let i=0;i<10;i++){
  const at=`landing ${ty} ${i}`,b=make(undefined,ty,terr[i%8],'shore'+at,{landing:{s,town:i%3===0,dd:[1,1],gb:[1,1]}});n++;assert.equal(b.terra.k,'landing');const wet=b.g.reduce((a,v)=>a+(v===3),0);assert(wet>260&&wet<720,at+' water '+wet);
  const g=b.core?[b.core.x,b.core.y]:[b.posts[2].x,b.posts[2].y],f=b.field(g[0],g[1],'trk'),sh=b.sea.shore,o=s?1:-1;let way=0;for(let x=30;x<500;x+=20){const y=sh(x)+o*26;if(f[Math.floor(y/20)*26+Math.floor(x/20)]<1e8)way++}assert(way>=16,at+' ways inland '+way);
  for(const p of b.posts||[])assert(f[Math.floor(p.y/20)*26+Math.floor(p.x/20)]<1e8,at+' line cut off');
}
/* the campaign uses them, and a place keeps its ground */
const seen=new Set();for(let i=0;i<900;i++){const c={seed:'c'+i,terr:terr[i%8],coast:i%3===0,city:i%5===0,sides:[{units:[]},{units:[]}]},k=D.groundFor(c,types[i%6]);assert.equal(k,D.groundFor(c,types[i%6]));seen.add(k)}for(const k of D.NEW2030)assert(seen.has(k),k+' never comes up');assert(!seen.has('landing'),'the shore is only for landings');
/* one battle of every kind on every map ends */
for(const k of D.NEW2030)for(const ty of types){const b=make(k,ty,'plains','end'+k+ty,{me:-1,odds:.5,p0:15});play(b,460);assert.equal(b.phase,'end',k+' '+ty)}
console.log('maps:',n,'built and walked, battles on all of them end');
