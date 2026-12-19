const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const game=()=>{
 const s=D.newGame({seed:'civic',shape:5,me:0});
 s.S.compacts=[];for(const p of Object.values(s.S.P))p.al=0;
 s.me.ec.tre=200;return s;
};
{
 const s=game(),n=s.me,q=s.stores(n);
 const g=s.live().map(b=>b.ec.gdp);
 s.live().forEach(b=>b.ec.gdp=.1);
 n.ec.gdp=.5;assert(s.aiEconomy(n));
 for(let i=1;i<=4;i++)s.n(i).ec.gdp=1;
 assert(!s.aiEconomy(n));n.ec.gdp=.75;assert(s.aiEconomy(n));assert(!s.rich(n));
 s.live().forEach((b,i)=>b.ec.gdp=g[i]);
 q.parts=0;assert(!s.startRefit(n,'arm',1));assert.equal(n.ec.tre,200);
 const {b,cost}=s.offerImport(n,'parts'),before=s.stores(b).parts;
 assert(s.buyInput(n,'parts',b.i,cost));assert.equal(s.stores(b).parts,before-3);
 assert(s.startRefit(n,'arm',1));assert.equal(q.parts,2);
 n.revenge={deadline:360,foes:[1],name:'Example'};
 assert(!s.startRearm(n));q.parts=4;assert(s.startRearm(n));assert.equal(q.parts,0);
 n.tech.fo='mil';n.tech.p=500;let l=n.tech.mil;s.research(n);assert.equal(n.tech.mil,l);
 q.parts=5;s.research(n);assert.equal(n.tech.mil,l+1);
 for(const k of Object.keys(D.services)){
  const t=D.formations.find(t=>D.service(t)===k),id='aa_'+k;
  const u={s:0,t,vs:D.BU[t].vs},b={c:{sides:[{kit:[id]}]},stats:[{},{}],units:[u],t:1,emit(){}};
  D.equip(b,u);u.hp=1;assert(u.modules.includes(id));assert(D.screen(b,{s:1,bomb:true}));assert(!D.screen(b,{s:1,bomb:true}));
 }
 const saved=D.revive(JSON.stringify(s.save()));assert.equal(saved.me.hz.stock.parts,q.parts);
}
{
 const s=game(),n=s.me,x=s.S.R[n.cap],c=s.civicProfile(n);
 assert(s.decideGuns(n,'court'));assert(!s.decideGuns(n,'vote'));
 c.base=95;c.open=true;assert(s.militia(x));c.open=false;assert(!s.militia(x));
 s.declare(1,0,['test'],x.id);const old=n.leader.nm;s.capture(x,1);
 assert.equal(s.S.me.pass.how,'captured');assert.notEqual(n.leader.nm,old);assert.equal(s.S.captives[0].name,old);
 s.S.wars=[];s.resolveCustody();assert.equal(s.S.captives.length,0);
}
for(const close of [true,false]){
 const s=game(),n=s.me,x=s.S.R[n.cap],old=n.leader.nm;s.declare(1,0,['test'],x.id);
 s.P(0,2).al=1;s.tie(0,2,true).bond=close?70:69;
 const fee=close?0:Math.max(5,n.ec.gdp*.05),cash=s.n(2).ec.tre;
 assert(s.evacuate(n,2,fee));assert.equal(s.n(2).ec.tre,cash+fee);
 s.capture(x,1);assert.equal(n.leader.nm,old);assert(!s.S.me.pass);
 s.S.wars=[];s.resolveCustody();assert(!n.exile);
}
for(const trained of [true,false]){
 const s=game(),n=s.me,x=s.S.R[n.cap],next=s.G.adj[x.id].find(e=>!e.sea).r;
 s.S.O[0][2]=s.S.O[2][0]=trained?20:60;s.P(0,2).al=1;
 if(trained){assert(!s.jointReady(0,2));assert(s.exercise(0,2));assert(!s.exercise(0,2))}
 assert(s.jointReady(0,2));s.declare(1,0,['test'],x.id);const w=s.war(0,1);
 assert(w.B.includes(2));s.S.armies=[];
 const ally=s.newArmy(2,next,[s.unit('inf')]),a=s.newArmy(1,x.id,[s.unit('arm')]);
 s.program(s.n(2)).kit=['aa_army'];const g=s.officer(ally);g.xp=30;
 Object.assign(s.civicProfile(n),{open:true,base:95});
 s.fight(a,[],x,[],next);const f=s.S.fights[0];assert(f.volunteers);assert(f.B.includes(ally.id));
 const battle=D.battleFrom(s,f,'B');assert(battle.ros[0].some(u=>u.i===ally.u[0].i));
 assert(battle.c.sides[0].alliedGear[ally.u[0].i].kit.includes('aa_army'));
 if(!trained){s.auto(f);assert.equal(ally.f,0);continue}
 const rep=s.settle(f,{win:true,hp:{[ally.u[0].i]:0},xp:{}});
 assert(w.cas[2]>0);assert.equal(w.cas[0],0);assert.equal(s.S.captives[0].rank,'General');assert(rep.report.some(x=>x.includes('Joint forces')));
}
console.log('Home front, stores, air defense, asylum, succession and joint operations passed');
