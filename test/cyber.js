/* node test/cyber.js [a pre-cyber campaign in unpacked JSON] */
const assert=require('node:assert/strict'),fs=require('node:fs'),D=require('./eng')('new');
require('../new/store');
const game=()=>D.newGame({seed:'steel',me:0,shape:6});
const reload=s=>D.revive(JSON.stringify(s.save()));
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b);
const step=(s,j)=>{for(let i=0;i<j;i++){s.step();s.drain()}};
const forced=(s,outcomes,fn)=>{
 const chance=s.r.chance;
 s.r.chance=()=>{assert(outcomes.length);return outcomes.shift()};
 try{fn();assert.equal(outcomes.length,0)}finally{s.r.chance=chance}
};
function settled(k,hit=true,trace=false){
 const s=game(),a=s.me,b=s.n(1);
 a.cia=1;b.ec.tre=6;
 assert(s.launchCyber(a,b,k));s.S.day=a.cyber.order.due-1;
 s.cyberDay();assert(a.cyber.order);assert(!b.cyber?.hit);
 s.S.day++;forced(s,[hit,trace],()=>s.cyberDay());
 assert(!a.cyber.order);assert.equal(s.cyberActive(b,k),hit);
 return s;
}
if(process.argv[2]){
 const s=D.revive(fs.readFileSync(process.argv[2],'utf8'));
 s.modernize();
 assert(!s.me.cyber);const before=s.me.ec.tre;
 assert(s.cyberShield(s.me));near(s.me.ec.tre,before-.5);
 step(s,60);assert(reload(s).me.cyber.shield>s.S.day);
 console.log('Pre-cyber campaign advances and reloads with shield active');
}
{
 const s=game(),a=s.me,b=s.n(1),p=s.P(0,1);a.ec.tre=10;
 assert(!s.launchCyber(a,b,'labs'));a.cia=true;
 for(const t of [a,undefined,{...b}])assert(!s.launchCyber(a,t,'market'));
 assert(!s.launchCyber(a,b,'constructor'));assert(!s.launchCyber(b,a,'army'));
 s.S.me.office='partner';assert(!s.launchCyber(a,b,'market'));assert(!s.cyberShield(a));s.S.me.office='head';
 for(const k of ['al','na','tu']){p[k]=90;assert(!s.launchCyber(a,b,'labs'));p[k]=0}
 b.neu=100;assert(!s.launchCyber(a,b,'market'));b.neu=0;
 s.S.wars.push({A:[0],B:[1],cf:180});assert(!s.launchCyber(a,b,'army'));s.S.wars=[];
 s.S.compacts=[{ids:[0,1,2]}];assert(!s.launchCyber(a,b,'labs'));s.S.compacts=[];
 b.alive=false;assert(!s.launchCyber(a,b,'labs'));b.alive=true;
 assert.equal(a.ec.tre,10);a.ec.tre=.1;
 assert(!s.launchCyber(a,b,'market'));assert(!s.cyberShield(a));
 a.ec.tre=10;delete a.cia;s.program(a).kit=['net'];a.nationalAI=true;
 assert(s.launchCyber(a,b,'labs'));assert.equal(a.cyber.order.due,15);
 assert(!s.launchCyber(a,b,'labs'));near(a.ec.tre,8.5);near(a.ec.oq.cyberOps,1.5);
 assert(s.cyberIncoming(b));assert.equal(s.cyberTargetLock(a,b),'Already targeted');
 p.al=1;s.cyberDay();assert(!a.cyber.order);assert(!b.cyber?.hit);assert.match(a.cyber.log[0].title,/Aborted/);
 near(a.ec.tre,8.5);p.al=0;assert(!s.launchCyber(a,b,'labs'));s.S.day=120;
 assert(s.launchCyber(a,b,'labs'));b.rebel={d:121};s.S.day=135;s.cyberDay();assert(!b.cyber?.hit);
 console.log('Authority, unlocks, AI speed, cash, treaties, duplicate orders and replacement nations passed');
}
{
 const s=settled('market'),b=s.n(1);
 const x=reload(s);delete x.n(1).cyber;
 assert(!s.S.news.some(r=>r.h.includes('cyberattack')));assert.match(s.me.cyber.log[0].info,/Untraced/);
 s.S.day=x.S.day=60;s.closeExchanges();x.closeExchanges();
 near(b.bourse.move,x.n(1).bourse.move-.08);
 assert(b.bourse.why.some(([k])=>k==='Cyber disruption'));s.cyberDay();assert(!b.cyber.hit);
 s.S.day=x.S.day=90;s.closeExchanges();x.closeExchanges();
 // The attack itself lasts one month. After that the index drifts back toward what the economy is worth.
 {const back=b.bourse.move-x.n(1).bourse.move;assert(back>=0&&back<.01,'recovers slowly: '+back)}
 assert(s.cyberTargetLock(s.me,b));s.S.day=150;assert(!s.cyberTargetLock(s.me,b));
 const t=settled('market',false,true),orig=game();
 near(t.P(0,1).t,orig.P(0,1).t+18);near(t.O(1,0),orig.O(1,0)-15);
 assert(!t.war(0,1));assert.deepEqual(t.S.news[0].n,[1,0]);assert(!t.n(1).cyber.hit);
 console.log('Single market close, recovery, anonymous hit and exposed failure passed');
}
{
 const s=settled('labs'),b=s.n(1),p=b.tech.p;
 const work=JSON.stringify(s.program(b).work);
 step(s,60);near(b.tech.p,p);assert.equal(JSON.stringify(b.program.work),work);assert(!b.cyber.hit);
 step(s,30);assert(b.tech.p>p);assert.notEqual(JSON.stringify(b.program.work),work);
 const t=settled('army'),foe=t.n(1),ready=foe.mil.ready;
 const f={id:4,an:0,bn:1,ty:'field',A:[1],B:[11],r:foe.cap,fr:-1};
 const under=t.sidePow(f,'B');near(D.battleFrom(t,f,'B',false).c.sides[0].ready,ready*.85);
 t.S.day=90;t.cyberDay();near(under,t.sidePow(f,'B')*.85);near(t.fieldReady(foe),ready);
 console.log('Two missed research ticks, recovery, tactical and automatic battle readiness passed');
}
{
 const s=game(),a=s.n(1),b=s.me;
 s.S.day=180;a.ec.tre=20;a.cia=1;s.P(0,1).t=80;
 for(const m of s.live())if(m.i!==a.i&&m.i!==b.i)s.P(1,m.i).t=0;
 forced(s,[true],()=>s.cyberMonth());
 const d=s.S.dec[0],op=a.cyber.order;
 assert.equal(d.k,'cyberAlert');assert.equal(op.id,0);
 assert(!Object.hasOwn(d,'a'));assert(!D.DEC.cyberAlert.x(s,b,d).includes(a.name));
 const before=s.cyberOdds(a,b,op.k),cash=b.ec.tre;
 s.decide(0);assert(!s.cyberShield(b));near(cash-b.ec.tre,.5);near(b.ec.oq.cyberOps,.5);
 const after=s.cyberOdds(a,b,op.k);
 assert.equal(after.success,before.success-30);assert.equal(after.trace,before.trace+18);
 b.fbi=true;b.sweep=250;s.program(b).kit=['guard'];assert(s.cyberOdds(a,b,op.k).success<after.success);
 s.S.day=op.due;forced(s,[false,false],()=>s.cyberDay());
 assert.match(b.cyber.log[0].info,/Source unknown/);assert(!JSON.stringify(b.cyber.log).includes(a.name));
 console.log('Rival orders, anonymous alerts, shield response, FBI, equipment and attribution passed');
}
{
 const s=game(),a=s.me,b=s.n(1);a.cia=1;assert(s.launchCyber(a,b,'market'));
 step(s,12);const t=reload(s);assert.deepEqual(t.me.cyber,a.cyber);
 step(s,30);step(t,30);assert.deepEqual(t.me.cyber,a.cyber);assert.deepEqual(t.n(1).cyber,b.cyber);
 assert.equal(t.me.ec.ob.cyberOps,1);assert(!t.me.ec.oq?.cyberOps);
 console.log('Mid-order save/reload produces identical results and books the fee once');
}
{
 const s=game(),n=s.me,U=D.ui,A=U.ACT;
 let sheet,modal,saves=0;
 const noop=()=>{};
 Object.assign(U.PN,{mil_lab:()=>'<labs>',mil_force:()=>'<army>',econ_budget:()=>'<books>',mil_intel:()=>'<intel>'});
 Object.assign(U,{INP:{},sim:s,vn:0,mine:()=>true,fl:b=>b.name,open(f,opts){U.sheet={f,...opts};U.reSheet()},
  reSheet(){sheet=U.sheet.f().b},modalOpen(h){modal=h},close(){modal=''},hud:noop,events:noop,panel:noop,toast:noop,autosave(){saves++}});
 require('../new/cyberview');
 assert.match(U.PN.mil_intel(),/Cyberattacks & defense/);
 A.cyberOpen();assert.match(sheet,/Establish CIA/);n.cia=true;
 U.INP.cyberTarget('1');assert.match(sheet,/Exchange shock/);assert.match(sheet,/Research blackout/);
 const cash=n.ec.tre;A.cyberReview(['1','army']);assert.match(modal,/Launch/);near(n.ec.tre,cash);
 A.cyberLaunch(['1','army']);near(n.ec.tre,cash-2);assert.match(sheet,/Report due/);assert(!modal);
 A.cyberTab('1');assert.match(sheet,/Raise shield/);A.cyberShieldReview();assert.match(modal,/Raise national shield/);
 A.cyberShield();near(n.ec.tre,cash-2.5);assert.match(sheet,/Active until/);assert.equal(saves,2);
 n.cyber.hit={k:'labs',until:60};assert.match(U.PN.mil_lab(),/Research paused/);
 assert.equal(U.PN.mil_force(),'<army>');assert.equal(U.PN.econ_budget(),'<books>');
 A.cyberReports();assert.match(sheet,/No reports yet/);
 console.log('Target picker, reviews, orders, autosave, reports and campaign notices passed');
}
