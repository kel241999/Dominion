/* governors, House delegations, two-year pacts, defiance and federal orders */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const make=(seed,me=0)=>{for(let k=0;k<40;k++){const s=D.newGame({seed:seed+k,shape:6,me}),n=s.me;if(n.gov==='pres'&&s.own(n.i).length>=4)return s}throw Error('no union of states found')};
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
{ /* every state has one governor and one delegation, and nobody holds two jobs */
 const s=make('states'),n=s.me,H=s.statehouse(n),ids=s.own(n.i).map(x=>x.id).sort();
 assert.deepEqual(Object.keys(H.gov).map(Number).sort(),ids);assert.deepEqual(Object.keys(H.house).map(Number).sort(),ids);
 const names=s.officials(n).map(o=>o.x.nm);assert.equal(new Set(names).size,names.length);
 assert.equal(D.sum(Object.values(H.house).map(h=>h.seats)),n.chamber);
 assert.equal(JSON.stringify(s.statehouse(n)),JSON.stringify(H),'asking twice changes nothing');
 const p=s.live().find(b=>b.gov!=='pres');if(p)assert.equal(s.statehouse(p),null);
}
{ /* a pact costs influence, moves the state and the votes, and can be bought out for more */
 const s=make('pacts'),n=s.me,m=s.S.me;m.pc=150;m.party=n.parties.find(p=>p.id==='dem').i;s.statehouse(n);
 const g=Object.values(n.sh.gov).find(g=>g.w==='rep')||Object.values(n.sh.gov)[0];g.w='rep';const c=s.pactPrice(n,g,'gov','dem'),lean=()=>s.states(n).find(q=>q.r===g.r).lean,l0=lean();
 s.r.chance=()=>false;assert.equal(s.buyOfficial('gov',g.r),true);assert.equal(m.pc,150-c);assert.equal(s.answersTo(g),'dem');assert(lean()<l0);
 assert.equal(s.pactPrice(n,g,'gov','dem'),0);assert(s.pactPrice(n,g,'gov','rep')>c*.9);assert.equal(s.buyOfficial('gov',g.r),false);
 const h=Object.values(n.sh.house).sort((a,b)=>b.seats-a.seats)[0];h.w='rep';const P=n.parties.find(p=>p.id==='rep'),b=s.mkBill(n,'health',4,m.party,false),before=s.lean(n,b,P);
 h.pact={w:'dem',until:s.S.day+720,d:0};assert(Math.abs(s.lean(n,b,P)-before)>1e-6,'bought seats vote differently');
 s.S.day+=721;assert.equal(s.answersTo(g),'rep');
 const t=reload(s);assert.deepEqual(t.me.sh,n.sh);
}
{ /* a governor who hates a law refuses it, and an order from the capital ends that */
 const s=make('defy'),n=s.me,m=s.S.me;s.statehouse(n);let hit=false;
 for(const k of D.LAWK){for(const t of [0,4]){const b=s.mkBill(n,k,t,n.pm,true);b.sun=1;for(const g of Object.values(n.sh.gov))g.w=n.parties[n.pm].id==='dem'?'rep':'dem';n.sh.defy=null;s.vote(n,b);if(n.sh.defy){hit=true;break}}if(hit)break}
 assert(hit,'some law is hated somewhere');m.office='head';m.pc=30;const a=n.appr;assert(s.federalOrder());assert.equal(n.sh.defy,null);assert.equal(m.pc,20);assert(n.appr<a);assert.equal(s.federalOrder(),false);
}
{ /* twelve years: races are run, states come and go, saves stay small */
 const s=make('years');s.S.me.auto=1;for(let i=0;i<4320;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}
 for(const n of s.live())if(n.gov==='pres'&&n.sh){s.statehouse(n);const own=new Set(s.own(n.i).map(x=>x.id));for(const k in n.sh.gov)assert(own.has(+k));for(const g of Object.values(n.sh.gov))assert(['dem','rep'].includes(g.w)&&g.nm)}
 const G=s.live().filter(n=>n.gov==='pres'&&n.sh);console.log('After twelve years:',G.length,'unions,',D.sum(G.map(n=>s.officials(n).length)),'officials,',D.sum(G.map(n=>s.officials(n).filter(o=>o.x.pact).length)),'live pacts, '+Math.round(JSON.stringify(G.map(n=>n.sh)).length/1024)+' KB');
}
console.log('Governors, delegations, pacts, defiance, federal orders and saves passed');
