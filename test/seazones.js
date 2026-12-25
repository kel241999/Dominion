/* sea zones: every world has them, patrols take them, they pay, blockades bite, battles move them, old campaigns load. node test/seazones.js */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
for(let shape=0;shape<D.SHAPES.length;shape++){
 const out=[];
 for(let k=0;k<3;k++){
  const s=D.newGame({seed:'sea'+k,shape,me:0}),L=s.seas();assert(L.length>=2,D.SHAPES[shape]+' has '+L.length);
  assert.equal(new Set(L.map(z=>z.nm)).size,L.length);for(const z of L)assert(z.cells.length,'an empty zone');
  assert(L.some(z=>z.shore.length));const T=s.seaTable();
  for(const n of s.live()){const v=D.sum(T.share[n.i]);assert(Math.abs(v-1)<1e-9||v===0)}
  out.push(L.length+'/'+L.filter(z=>!z.shore.length).length);
 }
 console.log(D.SHAPES[shape].padEnd(22),'zones/without a shore',out.join('  '));
}
const world=()=>{const s=D.newGame({seed:'hold',shape:7,me:0}),me=s.me,z=s.seas().filter(z=>s.onShore(me.i,z)).sort((a,b)=>s.zoneTrade(b)-s.zoneTrade(a))[0];return {s,me,z}};
{ /* a patrol takes an empty sea and is paid for it */
 const {s,me,z}=world();me.navy=8;const L=k=>me.laws[k].e,before=s.books(me,L);assert(!before.rb['Sea zones']);
 assert(!s.setPatrol(me,z,9),'more ships than there are');assert(s.setPatrol(me,z,5));assert.equal(s.patrolFree(me),3);
 s.settleZone(z);assert.equal(s.zoneHeld(z).by,me.i);const o=s.books(me,L);assert(o.rb['Sea zones']>0);assert.equal(o.xb.patrols,5*D.SEA.run);
 console.log('one zone pays',o.rb['Sea zones'].toFixed(3),'costs',o.xb.patrols.toFixed(3),'of revenue',D.sum(Object.values(o.rb)).toFixed(1));
 const t=reload(s);assert.equal(t.zoneHeld(t.seaNamed(z.nm)).by,me.i);
 me.navy=2;s.trimPatrols(me);assert.equal(s.patrolAt(me,z),2);
 const far=s.seas().find(q=>!s.seaReach(me,q));if(far)assert(!s.setPatrol(me,far,1));
}
{ /* taking a held sea needs a quarter more, and an ally is no rival */
 const {s,me,z}=world(),b=s.live().find(n=>n!==me&&s.onShore(n.i,z)&&!s.pal(n.i,me.i));me.navy=b.navy=40;
 for(const n of [me,b]){n.branches={};n.tech.mil=1;n.corvette=0}D.hasSystem=()=>false;
 s.setPatrol(me,z,8);s.settleZone(z);s.setPatrol(b,z,9);s.settleZone(z);assert.equal(s.zoneHeld(z).by,me.i);assert.equal(s.zoneHeld(z).con,b.i);
 s.setPatrol(b,z,11);s.settleZone(z);assert.equal(s.zoneHeld(z).by,b.i);
 s.P(me.i,b.i).al=1;s.setPatrol(me,z,10);s.settleZone(z);assert.equal(s.zoneHeld(z).con,undefined);
}
{ /* a blockade needs a war, and it cuts trade. Losing a battle there loses the sea */
 const {s,me,z}=world(),b=s.live().find(n=>n!==me&&s.onShore(n.i,z)&&!s.pal(n.i,me.i));me.navy=30;b.navy=3;
 s.setPatrol(me,z,6);s.settleZone(z);assert(!s.blockade(me,z,true));const c=s.live().find(n=>n!==me&&n!==b&&s.access(n.i,b.i)>0),v=s.access(c.i,b.i);
 s.declare(me.i,b.i,[],null);assert(s.war(me.i,b.i));assert(s.blockade(me,z,true));s._choke=null;assert(s.access(c.i,b.i)<v);assert(s.seaChoke(b.i)>0&&!s.seaChoke(c.i));
 delete me.seaPat[z.nm];s.setPatrol(b,z,3);s.settleZone(z);assert.equal(s.zoneHeld(z).by,b.i);assert.equal(s.zoneFightLock(me,z,b.i),'');
 s.zoneGoal={a:me.i,b:b.i,nm:z.nm,d:s.S.day};const f=s.naval(me.i,b.i,null,null,{});assert(f.win);assert.equal(s.patrolAt(b,z),0);assert.equal(s.zoneHeld(z).by,me.i);
}
{ /* years go by: patrols never exceed the fleet, some seas are held, and an old save without any of this loads */
 for(const shape of [1,6,9]){
  const s=D.newGame({seed:'years'+shape,shape,me:0}),t0=Date.now();s.S.me.auto=1;let moves=0,last={},most=0,blk=0;
  for(let d=0;d<1440;d++){s.step?s.step():s.day();if(s.S.me.killed)break;if(s.S.day%30===0){for(const n of s.live())assert(s.patrolled(n)<=s.navy(n));
   for(const z of s.seas()){const h=s.zoneHeld(z),v=h?h.by:-1;if(last[z.nm]!==undefined&&last[z.nm]!==v)moves++;last[z.nm]=v;if(h?.blk)blk++;if(h)most=Math.max(most,s.zoneIncome(z)/(s.n(h.by).ec.gdp/12))}}
   if(s.S.day===360||s.S.day===720)console.log(D.SHAPES[shape],'year',s.S.day/360,'held',s.seas().filter(z=>s.zoneHeld(z)).length+'/'+s.seas().length)}
  console.log(D.SHAPES[shape],'day',s.S.day,'held',Object.values(last).filter(v=>v>=0).length,'changes',moves,'blockade months',blk,'best zone is',(most*100).toFixed(2)+'% of a month of GDP',Date.now()-t0,'ms');
  assert(Object.values(last).some(v=>v>=0));
  const o=JSON.parse(JSON.stringify(s.save()));const S=o.S||o;delete S.seaZ;for(const n of S.N||[])delete n.seaPat;const q=new D.Sim(o,s.G);assert.equal(q.seas().filter(z=>q.zoneHeld(z)).length,0);q.zoneMonth();
 }
}
console.log('sea zones ok');
