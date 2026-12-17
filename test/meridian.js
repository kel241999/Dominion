/* Run with node test/meridian.js from the repository root. */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const world=(seed,extra={})=>D.newGame({seed,me:0,shape:5,...extra});
const reload=s=>D.revive(JSON.stringify(s.save()));
const step=(s,n)=>{for(let i=0;i<n;i++){s.step();s.drain()}};
const s=world('ocean',{sb:{gov:['pres','mon']}}),n=s.me;
assert.equal(s.S.N.length,14);
assert.equal(new Set(s.S.N.map(z=>s.S.R[z.cap].seat.style)).size,14);
assert(s.G.lanes.length>=3);
for(const c of s.G.land)assert(c.r===0||D.route(s.G,0,c.r));
assert.deepEqual(D.timeline(s).at(-1).o,s.S.R.map(x=>x.owner));
const before=JSON.stringify(s.r.s);
for(const z of s.live()){s.delegates(z);D.bench(s,z);s.fieldReport(n.i,z.i)}
assert.equal(JSON.stringify(s.r.s),before);
const m=s.n(1),e=s.executive(m);e.main.age=79;
const heir=e.next.nm;s.executiveMonth(m);assert.equal(s.executive(m).main.nm,heir);
assert(s.replaceVP(n));assert(!s.replaceVP(n));const vp=s.executive(n).main;s.succeed(n);
assert.equal(n.leader.nm,vp.nm);assert.equal(n.leader.k,vp.k);
const bill={k:'lib',f:n.laws.lib.l,t:0,status:'Pending',y:n.chamber};
assert.equal(s.assent(n,bill,true),'Struck down');assert.equal(n.laws.lib.l,bill.f);
n.laws.emerg.l=4;assert(s.petition(n,'emerg').block);assert.equal(n.laws.emerg.l,2);
const a=s.S.armies.find(a=>a.n===0);for(let i=0;i<3;i++)s.citation(a,true);
assert.equal(D.grade(a.officer),2);
const g=s.retireOfficer(a);assert(g);assert(s.civilOffice(n,g.id,'nominee'));
assert.match(s.candidate(n,n.parties[s.S.me.party]).job,/Major General/);
assert(!s.civilOffice(n,g.id,'minister'));
n.ec.gdp=100;n.ec.tre=60;n.tech.mil=0;assert(!s.foundBranch(n,'special'));
n.ec.gdp=600;assert(s.foundBranch(n,'special'));assert(!s.foundBranch(n,'special'));
n.mil.arms=100;n.mil.man=100;for(let i=0;i<2;i++)s.recruit(n,'seal');
assert(s.recruitOk(n,'seal'));assert.equal(s.teamCount(n,'seal'),2);
n.tech.mil=3;
for(let l=1;l<=3;l++){
 assert(s.startRefit(n,'art',2));assert(!s.startRefit(n,'inf',1));
 assert.equal(reload(s).me.refitJob.left,l*2);
 for(let i=0;i<l*2;i++)s.workshop(n);
 assert.equal(n.refits.art.level,l);
}
assert(s.switchRefit(n,'art',1));assert.equal(reload(s).me.refits.art.path,1);
const j=1,officer=s.delegates(n).at(-1);
assert(s.address(n,j,'assembly',officer.id,'cool','Opening'));
assert(!s.address(n,j,'assembly','leader','cool'));
assert(s.address(n,j,'economic','second','cool'));
assert(s.checkReport(n,j));assert.equal(s.est(0,j,90,'pow').mid,90);assert(!s.checkReport(n,j));
step(s,180);assert(!s.fieldReport(0,j).verified);
assert(s.address(n,j,'assembly','leader','cool'));assert(reload(s).S.addresses.length>=5);
const army=(prefix)=>D.formations.map((t,i)=>({i:prefix+i,t,x:10,h:1}));
const battle=type=>new D.Battle({seed:type,type,terr:'plains',me:0,auto0:1,river:true,
 sides:[{units:army('a'),res:3,kit:[],refits:n.refits},{units:army('b'),res:3,kit:['ew']}]});
const b=battle('field');b.supply[0]=50000;
for(const t of D.formations)for(const i of [0,1]){
 const u=b.mk(t,0,120,660,{x:0,h:.7});
 assert(Number.isFinite(u.hp));assert.equal(b.upg(u)[i].tier,1);
 for(let k=0;k<3;k++)assert(b.buyUp(u,i));
 assert(!b.buyUp(u,i));assert(b.buyUp(u,1-i));assert(!b.buyUp(u,1-i));
 assert(Math.abs(u.hp/u.mx-.7)<.0001);
 assert(Number.isFinite(u.dm+u.rg+u.rt+u.hp));
}
b.set(270,700,3);assert.equal(b.canPlace('inf',270,700),'Too deep');
assert.equal(b.canPlace('seal',270,700),'');assert.equal(b.canPlace('marine',270,700),'');
assert.equal(b.canPlace('scout',270,700),'');
assert(b.deploy('seal',270,700).id);assert.equal(b.cost('seal'),0);
const spy=b.mk('scout',0,200,200,{});b.mk('sup',1,230,200,{});D.fieldTick(b);
assert(D.jammedDrone(b,spy));assert.equal(D.fieldRate(b,spy),.55);
for(const ty of Object.keys(D.BT)){
 const fight=battle(ty);fight.autoDeploy(0);fight.start();
 for(let i=0;i<30*500&&fight.phase==='fight';i++){fight.step(1/30);if(i%30===0)fight.drain()}
 assert.equal(fight.phase,'end',ty);assert(fight.out.spent.every(Number.isFinite));
}
console.log('Passed 13 formations, 26 paths, six battles, branches, promotions, court, succession, summits and save reloads');
for(let i=0;i<5;i++){
 let old=world('legacy'+i,{shape:i,eightNations:true});
 const owned=old.S.R.map(x=>x.owner);
 while(old.S.N.length<14){
   const larger=D.expandWorld(old);assert(larger);
   old=reload(larger);assert.deepEqual(old.S.R.slice(0,owned.length).map(x=>x.owner),owned);
   assert.equal(old.S.R.length,old.G.land.length);
   assert(D.timeline(old).every(f=>f.o.length===old.S.R.length));
 }
 step(old,180);
}
console.log('Passed expansion across five legacy map types');
