// Every battleground, for every kind of battle, must be playable. node test/battlegrounds.js
const assert=require('node:assert/strict'),D=require('./eng')('new');
const side=(p,L,name)=>({units:L.map((t,i)=>({i:p+i,t,x:12,h:1})),res:2,name,col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1});
const make=(ground,type,terr,seed,o={})=>new D.Battle({seed,type,terr,ground,me:0,city:type==='city',big:false,hard:1,sides:[side('a',['inf','inf','arm','rec','art','med'],'A'),side('b',['inf','inf','arm','rec','air','arm'],'B')],...o});
const step=(b,s)=>{for(let i=0;i<s*30;i++)b.step(1/30)};
const grounds=Object.keys(D.GROUND),types=Object.keys(D.BT),terr=Object.keys(D.TERR);
assert.equal(grounds.length,13);
/* no lane, strongpoint, post or command post may be walled in or under water */
let n=0;
for(const k of grounds)for(const ty of types)for(let s=0;s<4;s++){
  const at=`${k} ${ty} ${s}`,b=make(k,ty,terr[(s*3+n)%8],'g'+at);n++;
  const goal=b.core?[b.core.x,b.core.y]:b.hq?[b.hq[0].x,b.hq[0].y]:[260,790],f=b.field(goal[0],goal[1],'trk');
  const reach=(x,y)=>f[Math.floor(y/20)*26+Math.floor(x/20)]<1e8;
  assert.equal(b.terra.k,k);assert(b.terra.n&&b.terra.s,at);assert(b.lanes.length,at+' lanes');
  for(const l of b.lanes)for(const[x,y]of l.pts)if(x>10&&x<510&&y>10&&y<810)assert(reach(x,y),at+' lane blocked');
  for(const z of b.sites){assert(reach(z.x,z.y),at+' strongpoint cut off');assert(![3,4,7].includes(b.cell(z.x,z.y)),at+' strongpoint on bad ground')}
  for(const p of b.posts||[])assert(reach(p.x,p.y),at+' post cut off');for(const h of b.hq||[])assert(reach(h.x,h.y),at+' command post cut off');
  assert.equal(b.sites.length,ty==='skir'?b.posts.length:2,at);assert.equal(b.orders.length,2,at+' orders');assert.notEqual(b.orders[0].k,b.orders[1].k);
  let room=0;for(let i=0;i<300;i++)if(!b.canPlace('arm',20+i*37%480,540+i*53%260))room++;assert(room>=60,at+' no room to deploy');
}
/* the card before the fight shows the ground you get: same battle, same map */
for(const ty of types){const c=()=>make(undefined,ty,'farm','twice'+ty),a=c(),b=c();assert.deepEqual([...a.g],[...b.g]);assert.deepEqual(a.sites,b.sites);assert.deepEqual(a.orders,b.orders);assert.equal(D.groundFor(a.c,ty),a.terra.k);assert.equal(D.groundName(a.c,ty).n,a.terra.n)}
/* terrain decides what you see: deserts have canyons, marshes deltas, and a seed is not stuck on one map */
const seen=(t,o)=>new Set([...Array(60)].map((_,i)=>D.groundFor({seed:'s'+i,terr:t,...o},'field')));
assert(seen('desert').has('canyon')&&!seen('desert').has('delta'));assert(seen('marsh').has('delta'));assert(seen('plains').size>=5);assert(!seen('plains',{river:false}).has('river'));
/* the drill keeps its own field */
const drill=D.squads.drill();assert.equal(drill.terra.k,'country');assert.equal(drill.sites.length,0);assert.equal(drill.orders.length,0);
/* strongpoints: stand in the ring and it changes hands; each kind earns its keep */
const hold=(k,ground='country')=>{for(let i=0;i<80;i++){const b=make(ground,'field','plains','hold'+k+i),z=b.sites.find(z=>z.k===k);if(!z)continue;b.start();b.brain=()=>{};/* nobody comes to contest it */for(const u of b.units)u.hp=0;const u=b.mk('inf',0,z.x,z.y,{i:-1,x:12,h:1},1);u.mode='hold';u.px=z.x;u.py=z.y;return{b,z,u}}assert.fail('no '+k)};
{const{b,z}=hold('depot');assert.equal(z.o,-1);step(b,14);assert.equal(z.o,0);assert(b.capd.has('depot'));const plain=make('country','field','plains','x');plain.start();plain.brain=()=>{};const a=b.supply[0],p=plain.supply[0];step(b,10);step(plain,10);assert(b.supply[0]-a>plain.supply[0]-p+9,'a depot adds supply')}
{const{b,z}=hold('radio');step(b,14);assert.equal(z.o,0);b.cd.smoke=30;step(b,10);assert(b.cd.smoke<17.5&&b.cd.smoke>15.5,'a mast speeds up orders by a third')}
{const{b,z,u}=hold('aid');step(b,14);u.hp=u.mx*.4;step(b,8);assert(u.hp>u.mx*.5,'a field hospital heals')}
{const{b,z}=hold('guns');step(b,14);const e=b.mk('def',1,z.x,Math.max(60,z.y-150),{i:-1,x:4,h:1},4);e.mode='hold';const h=e.hp;step(b,16);assert(e.hp<h,'a battery shells the enemy')}
/* side orders are judged at the end, and only a win pays */
const pay=win=>{for(let i=0;i<60;i++){const b=make('country','field','plains','pay'+i);if(!b.orders.some(o=>o.k==='few'))continue;const us=b.c.sides[0].units;for(const u of us)u.h=.5;b.start();b.t=30;b.finish(win?0:1,'test');return b}};
const won=pay(true),lost=pay(false);assert.equal(won.out.orders.find(o=>/three squads/.test(o.n)).ok,true);assert(lost.out.orders.every(o=>!o.ok));
assert(won.out.report.some(s=>/^Order complete/.test(s)));
/* the odds formula knows every battleground, and a harder ask means a weaker enemy */
for(const ty of types)for(const k of grounds){const L=[.2,.4,.6,.8].map(o=>D.fair(ty,o,14,14,false,2,k));for(const v of L)assert(v>=.3&&v<=3.4);for(let i=1;i<4;i++)assert(L[i]<=L[i-1],ty+k)}
console.log(n+' maps reachable, repeatable grounds, strongpoints, side orders and odds passed.');
