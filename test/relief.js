// The region shows on the field: mountains, hills, brooks, fords, lakes. Focus fire, high ground and wading. node test/relief.js
const assert=require('node:assert/strict'),D=require('./eng')('new'),TT=Object.keys(D.TERR);
const side=(p,L,name)=>({units:L.map((t,i)=>({i:p+i,t,x:12,h:1})),res:2,name,col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1});
const make=(terr,seed,o={})=>new D.Battle({seed,type:'field',terr,me:0,hard:1,hq:1,sides:[side('a',['inf','inf','arm','rec','art','med'],'A'),side('b',['inf','inf','arm','rec','air','arm'],'B')],...o});
const share=(b,v)=>[...b.g].filter(q=>q===v).length/b.g.length,mean=(terr,v,o)=>{let s=0;for(let i=0;i<40;i++)s+=share(make(terr,'m'+i,o),v)/40;return s};
/* each terrain looks like itself */
const bare={relief:false},wet={},was={};for(const t of TT){wet[t]=mean(t,3);was[t]=mean(t,3,bare)}
for(const t of ['plains','farm','forest','hills','mount','tundra'])assert(wet[t]>was[t]+.012,t+' has more water');
assert(mean('mount',7)>mean('mount',7,bare)+.05,'mountains take up room');assert(mean('hills',2)>mean('hills',2,bare)+.04,'hill country rolls');
let brooks=0,fords=0,lakes=0;
for(let i=0;i<120;i++){const t=TT[i%8],b=make(t,'r'+i),L=b.terra;if(t==='mount')assert(L.rock.some(q=>q.p)&&L.snow,'peaks and a snow line');else assert(!L.rock.some(q=>q.p));if(L.lake)lakes++;
  if(L.brook){brooks++;assert(b.bridges.length>=1,'a road crosses it');for(const f of L.fords){fords++;assert.equal(b.cell(f.x,f.y),6);assert(b.ok(f.x,f.y,'trk'),'tracks can ford it')}}
  /* the two command posts can always reach each other on wheels */const f=b.field(260,782,'trk');assert(f[1*26+13]<1e8,'cut in half '+i)}
assert(brooks>12&&fords>16&&lakes>8,[brooks,fords,lakes].join());
/* same seed, same ground. The drill stays as it was */
{const a=make('mount','same'),b=make('mount','same');assert.deepEqual([...a.g],[...b.g]);assert.deepEqual(a.terra.rock,b.terra.rock);const d=D.squads.drill();assert.equal(d.terra.fords.length,0);assert(!d.terra.water.some(q=>q.pond))}
/* a lake on the map is a lake in the battle, and it lies inside its region */
{const s=D.newGame({seed:'orbital',me:0,shape:7}),G=s.G,L=G.land.filter(c=>D.lakeOf(G,c));assert(L.length>20&&L.length<G.land.length*.6,'lakes '+L.length);
 for(const c of L){const k=D.lakeOf(G,c);for(let i=0;i<12;i++){const a=i*.5236;assert(D.inPoly(c.poly,k.x+Math.cos(a)*k.ry*.8,k.y+Math.sin(a)*k.ry*.8))}}
 const again=D.newGame({seed:'orbital',me:0,shape:7}).G;assert.deepEqual(L.map(c=>c.id),again.land.filter(c=>D.lakeOf(again,c)).map(c=>c.id));
 let n=0;for(let i=0;i<30;i++)if(make('plains','lk'+i,{lake:true}).terra.lake)n++;assert(n>=20,'room for a lake '+n);for(let i=0;i<30;i++)assert(!make('plains','lk'+i,{lake:false}).terra.lake)}
/* rules: put two squads somewhere and see what a hit does */
const lab=(a,c)=>{const b=make('plains','lab',bare);b.start();b.brain=()=>{};for(const u of b.units)u.hp=0;b.g.fill(0);b.trenches=[];b.wrecks=[];b.zones=[];const u=b.mk('inf',0,100,300,{i:-1,x:0,h:1}),v=b.mk('inf',1,180,300,{i:-1,x:0,h:1});b.set(100,300,a);b.set(180,300,c);v.hp=v.mx=1e5;const h=v.hp;b.hurt(v,100,0,u);return h-v.hp};
const flat=lab(0,0);assert(Math.abs(lab(2,0)/flat-1.1)<.01,'a shot from a hill');assert(Math.abs(lab(0,3)/flat-1.15)<.01,'wading');assert(lab(0,2)<flat,'a hill still protects');
/* focus fire: everyone in reach turns on the marked one, a second tap lets go, a dead one is forgotten */
{const b=make('plains','focus',bare);b.start();b.brain=()=>{};for(const u of b.units)u.hp=0;b.g.fill(0);const us=[0,1,2].map(i=>b.mk('inf',0,200+i*20,400,{i:-1,x:0,h:1})),near=b.mk('inf',1,220,350,{i:-1,x:0,h:1}),far=b.mk('inf',1,240,310,{i:-1,x:0,h:1});
 for(const u of us)assert.equal(b.pick(u),near);assert(b.focusOn(far));for(const u of us)assert.equal(b.pick(u),far);assert(!b.focusOn(us[0]),'not your own');assert(!b.focusOn(far),'let go');for(const u of us)assert.equal(b.pick(u),near);b.focusOn(far);far.hp=0;assert.equal(D.focusOf(b),null);for(const u of us)assert.equal(b.pick(u),near)}
console.log('Water by terrain '+TT.map(t=>`${t} ${(was[t]*100).toFixed(1)}->${(wet[t]*100).toFixed(1)}%`).join(', '));console.log(`${brooks} brooks, ${fords} fords, ${lakes} lakes. Relief, lakes on the map, high ground, wading and focus fire passed.`);
