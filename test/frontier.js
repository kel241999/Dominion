/* Run with node test/frontier.js [optional unpacked pre-update save]. */
const assert=require('node:assert/strict'),fs=require('node:fs'),D=require('./eng')('new');
require('../new/store');
const game=(seed='finance')=>D.newGame({me:0,seed,shape:6});
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b);
const reload=s=>D.revive(JSON.stringify(s.save()));
const step=(s,n)=>{for(let j=0;j<n;j++){s.step();s.drain()}};
if(process.argv[2]){
 const raw=fs.readFileSync(process.argv[2],'utf8'),s=D.revive(raw),old=JSON.parse(raw);
 s.modernize();
 assert.deepEqual(s.S.R.map(x=>x.owner),old.R.map(x=>x.owner));
 assert.equal(s.me.ec.tre,old.N[old.me.n].ec.tre);
 assert.equal(s.me.bourse.price,1000);
 assert(!s.me.nationalAI);step(s,60);assert.equal(reload(s).S.day,old.day+60);
 old.R.pop();assert.throws(()=>D.revive(JSON.stringify(old)),err=>err.code==='MAP_SIZE');
 console.log('Pre-update save loaded, advanced and reloaded, nations:',old.N.length);
}
{
 const s=game(),n=s.me,e=n.ec;
 n.hz.science=3;n.hz.cyber=2;n.hz.stock.chips=6;e.gdp=3000;e.tre=e.openCash=100;n.ec.sat.m=1;n.mil.arms=100;
 assert(!s.fundAI(n));assert(!s.recruit(n,'walker'));assert(!s.startRefit(n,'walker',1));
 s.S.me.office='strat';assert(!s.startBuild(n,'compute'));s.S.me.office='head';
 assert.equal(s.startBuild(n,'compute'),10);assert(!s.startBuild(n,'compute'));
 for(let i=0;i<17;i++)s.build(n);assert(!n.compute);s.build(n);assert(n.compute);
 assert(!s.startBuild(n,'compute'));assert.equal(e.tre,90);
 e.gdp=.749;assert(!s.fundAI(n));e.gdp=.75;assert.equal(s.aiLock(n),"");e.gdp=3000;
 s.n(1).ec.gdp=3500;s.n(2).ec.gdp=3400;assert.equal(s.aiLock(n),"");e.gdp=4000;
 s.S.me.office='partner';assert(!s.fundAI(n));s.S.me.office='head';
 assert(s.fundAI(n));assert(!s.fundAI(n));assert.equal(e.tre,40);
 assert.equal(e.oq.aiProgram,50);assert.equal(e.oq.aiSite,10);
 assert.equal(reload(s).me.aiDue,900);s.S.day=899;s.aiClock();assert(!n.nationalAI);
 n.cia=true;assert(s.mission(n,s.n(1)));assert.equal(n.mission.due,959);
 e.gdp=.74;s.S.day=900;s.aiClock();assert(!n.nationalAI);
 n.edu=2;e.gdp=4000;s.aiClock();assert(n.nationalAI);assert(!n.aiDue);
 assert.equal(n.mission.due,930);s.aiClock();close(n.edu,3.35);
 close(s.books(n,k=>s.L(n,k)).xb.aiOps,.4);
 assert(reload(s).me.nationalAI);assert(!s.fundAI(n));
 s.S.day=930;s.resolveIntel();assert(!n.mission);
 s.S.day=933;assert(s.mission(n,s.n(1)));assert.equal(n.mission.due,963);
 s.S.day=962;s.resolveIntel();assert(n.mission);s.S.day++;s.resolveIntel();assert(!n.mission);
 s.survey(s.n(1),n);assert.equal(s.n(1).files[0].ai,'National AI operational');
 const normal=reload(s),z=normal.me;z.nationalAI=false;
 for(const [sim,a] of [[s,n],[normal,z]]){
  a.tech.p=0;a.tech.fo='ind';a.tech.ind=0;sim.study(a,'robot');sim.research(a);sim.specialize(a);
 }
 close(n.tech.p,z.tech.p*1.5);close(n.program.work.robot,z.program.work.robot*1.5);
 const recruits=n.mil.man;assert(!s.recruitOk(n,'walker'));s.recruit(n,'walker');
 assert.equal(n.mil.man,recruits);assert.equal(n.tq[0].t,'walker');
 for(let i=0;i<5;i++)s.warMonth();
 assert(s.S.armies.some(a=>a.n===0&&a.u.some(u=>u.t==='walker')));
 assert(s.startRefit(n,'walker',1));
 console.log('Passed data center, funding, rank, activation, research, intelligence, recruits and refits');
}
{
 const s=game(),n=s.me,b=s.n(1),e=n.ec;
 e.gdp=1000;e.debt=500;e.tre=e.openCash=105;
 assert(!s.tradeShares(n,b,100));assert(!s.bondOrder(n,NaN));
 s.S.me.office='partner';assert(!s.tradeShares(n,b,10));assert(!s.bondOrder(n,.5));s.S.me.office='head';
 s.P(0,1).sa=1;assert(!s.tradeShares(n,b,25));s.P(0,1).sa=0;
 const rng=s.r.s.slice();assert(s.tradeShares(n,b,25));close(e.tre,80);close(s.portfolio(n).value,25);
 assert(!s.portfolio(n).dividend);s.closeExchanges();assert.deepEqual(rng,s.r.s);
 assert(s.portfolio(n).dividend>0);close(e.tre,80);
 const x=s.exchangeIndex(b);x.price=1200;
 close(s.portfolio(n).value,30);assert(s.tradeShares(n,b,-50));
 close(e.tre,95);close(s.portfolio(n).cost,12.5);close(s.portfolio(n).realized,2.5);
 const other=reload(s);assert.deepEqual(other.me.equities,n.equities);
 s.closeExchanges();other.closeExchanges();assert.deepEqual(b.bourse,other.n(1).bourse);
 x.price=800;assert(s.tradeShares(n,b,-100));assert(!s.tradeShares(n,b,-25));
 close(e.tre,105);close(s.portfolio(n).value,0);close(s.portfolio(n).realized,0);
 s.crash(b);s.closeExchanges();assert(x.move<-.10);
 s.defaults(b);s.closeExchanges();assert(x.move<-.08);assert.equal(x.yield,0);
 assert(s.tradeShares(n,b,10));b.alive=false;s.closeExchanges();assert(!n.equities.lots[1]);close(s.portfolio(n).realized,-10);
 b.alive=true;
 assert(s.bondOrder(n,.5));close(e.debt-500,e.tre-95);
 e.ban=300;assert(!s.bondOrder(n,.25));assert(s.bondOrder(n,-.5));close(e.tre,95);
 e.ban=0;e.debt=2099;assert(!s.bondOrder(n,1));
 e.tre=8;assert(s.bondOrder(n,-1));close(e.tre,5);
 assert(!s.bondOrder(n,-1));assert(!s.tradeShares(n,n,5));
 console.log('Passed stock prices, trading restrictions, gains, losses, delisting, lender limits and cash floor');
}
{
 const s=game('payout'),n=s.me,e=n.ec;
 e.tre=e.openCash=100;
 assert(s.tradeShares(n,n,10));assert(s.bondOrder(n,.25));
 assert(s.startBuild(n,'compute'));assert(s.acquire(n,'bomber'));
 const ordered=e.oq.aiSite+e.oq.procurement;
 step(s,30);assert.equal(e.rb['Stock dividends'],0);
 close(e.lastCash.rows['Orders paid'],-ordered);
 close(e.lastCash.rows['Other transfers'],0);
 const payout=s.portfolio(n).dividend;
 step(s,30);close(e.rb['Stock dividends'],payout);close(n.equities.paid,payout);
 close(e.lastCash.opened+e.rev-e.exp+e.lastCash.rows['Finance minister']+e.lastCash.rows['One-time income'],e.lastCash.closed);
 close(e.lastCash.rows['Other transfers'],0);
 const copy=reload(s);step(s,90);step(copy,90);assert.deepEqual(s.me.bourse,copy.me.bourse);
 close(s.me.ec.tre,copy.me.ec.tre);
 step(s,720);assert.equal(n.bourse.h.length,25);
 console.log('Passed actual monthly cash reconciliation, dividends and deterministic replay');
}
{
 const army=[{i:1,t:'walker',x:0,h:1},{i:2,t:'inf',x:0,h:1}];
 for(const type of Object.keys(D.BT)){
  const b=new D.Battle({seed:'bots',type,terr:'plains',me:0,auto0:1,sides:[{units:army,res:3,kit:[]},{units:army,res:3,kit:['ew']}]});
  b.supply[0]=2000;b.set(240,720,0);
  const w=b.deploy('walker',240,720);assert(w.id);
  assert.equal(b.cost('walker'),0);assert.equal(b.deploy('walker',280,700),'None left');
  b.stats[0].jam=true;assert.equal(D.fieldRate(b,w),.55);assert(b.buyUp(w,1));assert(!D.jammedDrone(b,w));
  assert(b.buyUp(w,1));assert(b.buyUp(w,1));assert.equal(w.capture,3);
  b.autoDeploy(0);b.start();
  for(let i=0;i<30*510&&b.phase==='fight';i++){b.step(1/30);if(i%30===0)b.drain()}
  assert.equal(b.phase,'end',type);assert(b.out.spent.every(Number.isFinite));
 }
 console.log('Passed robot deployment, reserve limits, jamming and upgrades across all six battles');
}

{
 const s=game('race'),n=s.n(1);
 // A wealthy computer rival can build, train, and activate the program.
 n.ec.gdp=5000;n.ec.tre=150;n.ec.tfp*=10;s.S.day=30;s.month();
 assert(n.queue.some(q=>q.k==='compute'));
 n.ec.sat.m=1;for(let i=0;i<18;i++)s.build(n);
 n.ec.gdp=5000;n.ec.tre=150;s.S.day=600;s.month();
 assert.equal(n.aiDue,1500);
 s.S.day=1500;s.aiClock();assert(n.nationalAI);
 console.log('Passed rival AI development');
}
