/* two senators per state, both houses on every bill, favors, money, races and wars */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
const make=(seed,gov='pres')=>{for(let k=0;k<60;k++)for(const me of [0,1,2,3]){const s=D.newGame({seed:seed+k,shape:6,me});if(s.me.gov===gov&&s.own(me).length>=5){s.S.me.office='head';return s}}throw Error('none')};
{ /* every democracy has one, nobody else does, and looking changes nothing */
 const s=make('sit');for(const n of s.live()){const H=s.senate(n);if(!D.GOV[n.gov].demo){assert.equal(H,null);continue}
  assert.equal(H.list.length,s.own(n.i).length*2);assert.equal(new Set(H.list.map(x=>x.nm)).size,H.list.length);assert.equal(new Set(H.list.map(x=>x.id)).size,H.list.length);for(const x of H.list)assert(n.parties[x.p])}
 const a=JSON.stringify(s.me.sen);s.senate(s.me);s.senateWhip(s.me,s.mkBill(s.me,'corp',3,0,true));assert.equal(JSON.stringify(s.me.sen),a);assert.deepEqual(reload(s).me.sen,s.me.sen);
}
{ /* the House can pass a bill that the Senate stops, and the law stays as it was */
 const s=make('stop'),n=s.me;let stop=0,pass=0;
 for(let i=0;i<60&&!(stop&&pass);i++)for(const [k,t] of [['corp',4],['corp',0],['welfare',4],['health',4],['tax',0]]){
  if(n.laws[k].l===t)continue;const was=n.laws[k].l,b=s.mkBill(n,k,t,n.pm,true);b.deals=Object.fromEntries(n.parties.map(p=>[p.i,1.4]));b.sd=Object.fromEntries(n.sen.list.map(x=>[x.id,i%2?-6:3]));s.vote(n,b);
  if(!b.sen)continue;assert.equal(b.sen.y+b.sen.n+b.sen.a,n.sen.list.length);
  if(b.ok)pass++;else{stop++;assert.equal(b.status,'Stopped in the Senate');assert.equal(n.laws[k].l,was);assert.equal(n.bills[0].sen.y,b.sen.y);assert(!n.bills[0].sen.v,'the save keeps the count only')}
 }
 assert(stop&&pass);
}
{ /* where there are no states, sixty percent of the chamber wins the argument */
 const s=make('over','parl'),n=s.me,b=s.mkBill(n,'edu',n.laws.edu.l>2?1:3,n.pm,true);b.deals=Object.fromEntries(n.parties.map(p=>[p.i,6]));b.sd=Object.fromEntries(s.senate(n).list.map(x=>[x.id,-20]));s.vote(n,b);assert(b.sen&&!b.sen.ok&&b.sen.over&&b.ok);
}
{ /* favors, roads and friends move votes, each once per bill */
 const s=make('deal'),n=s.me,m=s.S.me;m.pc=100;n.ec.tre=100;const b=s.mkBill(n,'corp',n.laws.corp.l>2?1:3,m.party,true),x=s.senate(n).list[0],q=()=>s.senateWhip(n,b).L.find(o=>o.x.id===x.id).v,v=q();
 assert(s.senatorChip(b,x.id,'favor'));assert.equal(m.pc,95);assert(q()>v+.45);assert.equal(s.senatorChip(b,x.id,'favor'),false);const t=n.ec.tre,w=q();assert(s.senatorChip(b,x.id,'road'));assert(n.ec.tre<t);assert(q()>w+.5);
 /* money: a senator on a payroll votes against taxing it, and a friend can call them */
 const y=n.sen.list[1],z=s.street().rich[0];delete y.don;const up=s.mkBill(n,'corp',4,m.party,true);up.f=Math.min(3,up.f);const c=s.senatorLean(n,up,y);y.don=z.id;z.fr[n.i]=0;assert(s.senatorLean(n,up,y)<c-.3);
 assert.equal(s.senatorChip(up,y.id,'don'),false);z.fr[n.i]=30;assert(s.senatorChip(up,y.id,'don'));assert.equal(s.favor(z,n.i),21);
 s.r.chance=()=>true;assert(s.senatorAct(y.id,'probe'));assert(!y.don);assert(s.senatorAct(y.id,'meet'));assert(y.rel>-18);assert.equal(s.senatorAct(y.id,'meet'),false);
}
{ /* a third of the seats every two years, land takes its senators along */
 const s=make('race'),n=s.me,H=s.senate(n),c=H.cls,rest=H.list.filter(x=>x.c!==c).map(x=>x.id);s.S.day=H.next;s.senateRace(n);assert.notEqual(H.cls,c);for(const id of rest)assert(H.list.some(x=>x.id===id));assert.equal(H.next-s.S.day,720);
 const r=s.own(n.i).find(x=>x.id!==n.cap),to=s.live().find(b=>b!==n&&D.GOV[b.gov].demo);r.owner=r.ctrl=to.i;s.S.day++;assert(!s.senate(n).list.some(x=>x.r===r.id));assert.equal(s.senate(to).list.filter(x=>x.r===r.id).length,2);
 n.gov='junta';s.S.day++;assert.equal(s.senate(n),null);assert(!n.sen);
}
{ /* a war of choice gets a vote */
 const s=make('war'),n=s.me,b=s.live().find(b=>b!==n&&!s.P(n.i,b.i).al&&!s.war(n.i,b.i));s.declare(n.i,b.i,['ambition']);assert(n.sen.war);assert.equal(n.sen.war.y+n.sen.war.n,n.sen.list.length);
 s.S.dec=[{k:'hearing'}];s.S.me.pc=20;const c=n.corr=.4;s.decide(0);assert(n.corr<c);assert.equal(s.S.me.pc,8);
}
{ /* twelve years: laws still pass, senates stay full */
 const s=make('years');s.S.me.auto=1;let ok=0,no=0;for(let i=0;i<4320;i++){s.step();for(const e of s.drain())if(e.t==='news'&&e.x.t==='law'){if(/Senate Stops/.test(e.x.h))no++;else if(/Votes to|Bill Passes/.test(e.x.h))ok++}while(s.S.dec.length)s.decide(0);if(s.S.me?.side)s.pickSide(false)}
 assert(ok>60,'laws pass: '+ok);assert(no>0&&no<ok*.5,'the Senate stops some, not most: '+no);for(const n of s.live())if(D.GOV[n.gov].demo)assert.equal(s.senate(n).list.length,s.own(n.i).length*2);
 console.log('Twelve years:',ok,'laws passed,',no,'stopped in a Senate');
}
console.log('Seats, both houses, overrule, favors, money, races, land, war votes and hearings passed');
