const assert=require('node:assert/strict'),D=require('./eng')('new');
const s=D.newGame({seed:'joint',shape:1,me:0}),n=s.n(0),c=n.cap;
s.S.armies=[];
const make=t=>s.newArmy(0,c,[s.unit(t),s.unit(t)]);
const army=make('helo'),air=make('air'),marine=make('rifle'),navy=make('battery'),spec=make('seal'),guard=make('patrol');
const dest=s.G.adj[c].find(e=>!e.sea).r;
s.S.R[dest].owner=s.S.R[dest].ctrl=0;
assert.equal(s.wings(spec).length,5);
for(const [a,b] of [[army,air],[marine,navy],[spec,guard]]){
 assert(s.jointOrder(a,dest,b.id));
 assert.deepEqual(a.mv,b.mv);assert(spec.mv);
 assert.notEqual(a.mv.p,b.mv.p);
 for(const v of s.S.armies)v.mv=null;
}
assert(!s.jointOrder(army,dest,navy.id));
const far=s.S.R.find(x=>x.ctrl===1&&!s.G.adj[c].some(e=>e.r===x.id));
s.S.wars.push({A:[0],B:[1]});
assert(!s.canDeploy(guard,far.id));assert(!s.order(guard,far.id));
assert(!s.jointOrder(spec,far.id,guard.id));assert(!spec.mv);
guard.r=s.G.adj[far.id].find(e=>!e.sea).r;
const f={an:0,bn:1,r:far.id,A:[],B:[]};
assert.notEqual(D.nearBy(s,f,'A'),guard);
s.S.wars[0].cartel=true;assert(s.canDeploy(guard,far.id));
assert(s.order(guard,far.id));s.S.wars=[];
n.branches={marines:true,navy:true};n.ec.tre=100;
Object.assign(s.stores(n),{metal:40,oil:40,parts:40});
n.navy=8;n.subs=0;const power=s.fleetPower(n);
n.subs=4;assert(Math.abs(s.fleetPower(n)-power*(8+4*1.35)/8)<1e-7);n.subs=0;
assert(s.escorts(n));assert(!s.escorts(n));s.S.day+=90;s.straitMonth();
assert.equal(n.escorts,2);assert(Math.abs(s.fleetPower(n)-power*1.25*1.15)<1e-7);
const loaded=new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
assert.equal(loaded.n(0).escorts,2);
const result=s.naval(0,1,{nm:'Test',l:100,a:c,b:dest});
assert.equal(n.navy+n.escorts,10-result.la);
for(const [t,k] of [['rifle','navy'],['helo','air'],['patrol','special'],['seal','guard']]){
 const services=new Set([D.service(t),k,'special']);
 assert.equal(D.joint(services,t),1.15);
 const side=i=>({units:[{t,i,x:0,h:1}],tech:0,ready:1,mor:1,res:0,services});
 const b=new D.Battle({seed:t,type:'field',me:0,terr:'plains',sky:'clear',hard:1,odds:.5,sides:[side(1),side(2)]});
 const u=b.mk(t,0,200,600,{i:1,x:0,h:1});
 assert(Number.isFinite(u.dm));assert(b.upg(u).length);
 if(t==='helo')assert.equal(u.k,'air');
 if(t==='rifle')assert.equal(u.k,'swim');
 b.start();for(let i=0;i<100;i++)b.step(.04);
}
console.log('Joint orders, guard limits, escorts, save reload and field battles passed');
