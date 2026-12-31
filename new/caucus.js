/* Political careers and commitments. A purchased seat is part of the existing roll. */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc,C=D.clamp;
const office=n=>n.gov==='pres'?'House':'Parliament';
const state=n=>n.caucus??={profiles:{},pacts:{}};
const key=x=>'p'+D.hash(x.nm+'/'+x.born);
const profile=(n,x)=>state(n).profiles[key(x)]??={fans:10+D.hash(x.nm)%35,stance:'neutral'};
const valid=(s,n)=>n?.alive&&s.isMe(n.i)&&D.GOV[n.gov].demo&&n.parties[s.S.me.party];
const active=(s,o)=>o.deal?.until>s.S.day;
M.caucusList=function(n){
 if(!valid(this,n))return [];
 const list=[],seen=new Set(),slots=n.parties.map(()=>0);
 const add=(x,party,role,kind,source)=>{
  if(!x||seen.has(x.nm)||!n.parties[party])return;
  seen.add(x.nm);
  const o=profile(n,x);
  list.push({x,party,role,kind,source,o,id:key(x)})
 };
 for(const z of this.street().rich)if(z.home===n.i&&this.worth(z)>=1)
  add(z,this.S.me.party,'Billionaire','wealth',z);
 const posts=this.line(n).posts;
 for(const [k,x] of Object.entries(posts))if(k!=='speaker')add(x,n.pm,D.postName(n,k),'cabinet',k);
 for(const x of this.senate(n)?.list||[])add(x,x.p,'Senator','senate');
 for(const {x,kind,st} of this.officials(n))add(x,n.parties.findIndex(p=>p.id===x.w),(kind==='gov'?'Governor':office(n))+' · '+st,kind==='gov'?'state':'lower');
 for(const x of this.floor(n))add(x,x.party,office(n)+' member','lower');
 add(posts.speaker,n.pm,'Speaker','cabinet','speaker');
 for(const q of list)if(q.kind==='lower'&&slots[q.party]<n.parties[q.party].seats)q.slot=slots[q.party]++;
 return list
};
const cost={endorse:6,rival:3,friend:4,boost:3,run:12};
const price=q=>+(0.04+q.o.fans*.002).toFixed(3);
const score=(s,n,q)=>q.o.fans*.45+(q.x.sk||3)*5+30*n.parties[q.party].seats/Math.max(1,n.chamber)
 +({endorse:22,rival:-18,friend:8,neutral:0})[q.o.stance]+(q.kind==='wealth'?Math.min(12,s.worth(q.x)):0);
function publish(s,n,q,gain){
 const ch=s.S.pulse??={posts:[],id:0,follow:[]};
 q.o.fans=C(q.o.fans+gain,0,100);
 const msg=['I want a public hearing before the next budget vote.','My district needs better schools and faster permits.','We should publish every vote and every amendment.','What would you change about the next housing bill?'];
 ch.posts.unshift({id:++ch.id,n:n.i,d:s.S.day,author:q.x.nm,kind:'official',g:'pol',text:msg[D.hash(q.id+s.S.day)%msg.length],likes:q.o.fans*94,views:q.o.fans*4600,replies:[],out:'Political influence · '+q.o.fans+'/100',win:true});
 ch.posts.length=Math.min(80,ch.posts.length)
}
M.caucusAct=function(id,a){
 const n=this.me,m=this.S.me,d=this.S.day;
 if(!valid(this,n))return false;
 const h=state(n);
 if(a==='pact'){
  if(!Object.hasOwn(n.blocs,id)||h.pacts[id]?.end>d||m.pc<8)return false;
  m.pc-=8;h.pacts[id]={party:m.party,end:d+360};
  n.blocs[id].s=C(n.blocs[id].s+4,0,100);return true
 }
 const q=this.caucusList(n).find(v=>v.id===id);if(!q)return false;
 const {o,x}=q;
 if(a==='yes'||a==='no'){
  if((q.slot==null&&q.kind!=='senate')||active(this,o)||!this.authorizeTreasury(n)||n.ec.tre<price(q))return false;
  D.payOnce(n,'campaign',price(q));n.corr=C(n.corr+.012,0,1);
  o.deal={v:a==='yes'?1:-1,until:d+180};
  if(this.r.chance(.18)){n.appr=C(n.appr-5,0,100);this.news('scandal',n.i,'Vote payment exposed',[x.nm+' accepted government funds. Approval falls five points.'],{i:2,r:n.cap})}
  return true
 }
 if(!Object.hasOwn(cost,a)||m.pc<cost[a])return false;
 if(a==='run'){
  if(q.party!==m.party||n.nomination===n.tid||n.parties[m.party].ld===x.nm)return false;
  this.floorCandidate(n,{...x,party:q.party,sex:x.sex||D.sexOf(x.nm),k:q.kind==='wealth'?'merchant':x.k});n.nomination=n.tid;
  this.news('elect',n.i,x.nm+' wins the nomination',[n.parties[q.party].nm+' will field '+x.nm+' in the next national election.'],{i:2,r:n.cap})
 }else if(a==='boost'){
  if(o.next>d||o.fans>=100)return false;
  publish(this,n,q,8);o.next=d+30
 }else{
  if(o.stance===a||o.lock>d)return false;
  o.stance=a;o.lock=d+90;
  const rel=a==='rival'?-15:10;
  if(q.kind==='wealth')this.please(x,n.i,rel);
  if(q.kind==='senate')x.rel=C(x.rel+rel,-100,100)
 }
 m.pc-=cost[a];return true
};
const factor=M.voteFactor;
M.voteFactor=function(n,p){
 const base=factor.call(this,n,p),h=n.caucus;if(!h)return base;
 let lift=0;
 for(const [k,v] of Object.entries(h.pacts))if(v.end>this.S.day&&v.party===p.i)lift+=(n.blocs[k]?.w||0)*.4;
 const o=h.profiles[key({nm:p.ld,born:p.born})];
 if(o)lift+=o.fans*.001+({friend:.02,endorse:.07,rival:-.07,neutral:0})[o.stance];
 return base*(1+lift)
};
const senator=M.senatorLean;
M.senatorLean=function(n,b,x,base){
 const o=n.caucus?.profiles[key(x)];
 if(o&&active(this,o))return 100*o.deal.v;
 return senator.apply(this,arguments)+(o?.stance==='friend'&&b.by===this.S.me?.party?.25:0)
};
const vote=M.vote;
M.vote=function(n,b){
 if(!valid(this,n)||!n.caucus)return vote.apply(this,arguments);
 const list=this.caucusList(n).filter(q=>active(this,q.o));
 const seats=new Map(list.filter(q=>q.slot!=null).map(q=>[q.party+'/'+q.slot,q.o.deal.v]));
 this.committedSeat=(p,i)=>seats.get(p+'/'+i);
 try{
  const out=vote.apply(this,arguments);
  for(const q of list)if(q.slot!=null||q.kind==='senate'&&b.sen?.v.some(v=>v.id===q.x.id))delete q.o.deal;
  return out
 }finally{delete this.committedSeat}
};
M.speakerRace=function(n,list){
 const h=state(n),d=this.S.day;
 if(!list.length||h.next>d)return;
 const rank=list.map(q=>({q,total:score(this,n,q)+D.hash(this.S.seed+q.id+d)%24})).sort((a,b)=>b.total-a.total);
 const q=rank[0].q,x=q.x;
 if(q.kind==='cabinet'&&q.source!=='speaker')this.refill(n,q.source);
 this.line(n).posts.speaker={nm:x.nm,born:x.born,sex:x.sex||D.sexOf(x.nm),k:q.kind==='wealth'?'merchant':x.k,sk:x.sk||3};
 h.next=d+360;h.result=x.nm+' won with '+Math.round(rank[0].total)+' points. Runner-up · '+(rank[1]?.q.x.nm||'none');
 this.news('elect',n.i,x.nm+' elected Speaker of '+office(n),[h.result],{i:2,r:n.cap})
};
const month=M.monthParts;
M.monthParts=function*(){
 yield*month.call(this);
 const n=this.me;if(!valid(this,n))return;
 const h=state(n),list=this.caucusList(n);if(!list.length)return;
 const current=new Set(list.map(q=>q.id));
 for(const p of n.parties)current.add(key({nm:p.ld,born:p.born}));
 for(const id of Object.keys(h.profiles))if(!current.has(id))delete h.profiles[id];
 h.next??=this.S.day+90;
 const q=list[D.hash(this.S.seed+'/floor/'+this.S.day)%list.length];publish(this,n,q,3+D.hash(q.id+this.S.day)%6);
 if(this.S.day>=h.next)this.speakerRace(n,list)
};
const btn=(id,k,label,off=false)=>`<button class="btn" data-a="caucus:${id}:${k}" ${off?'disabled':''}>${label}</button>`;
U.ACT.caucus=([id,k])=>{
 if(!U.sim.caucusAct(id,k))return U.toast('Check influence, treasury or remaining term');
 const body=document.querySelector('#sh .shb'),scroll=body?.scrollTop||0;
 const expanded=Array.from(body?.querySelectorAll('details')||[],el=>el.open);
 U.events(U.sim.drain());U.hud();U.panel();U.reSheet();
 const fresh=document.querySelector('#sh .shb');
 if(fresh){fresh.querySelectorAll('details').forEach((el,i)=>el.open=!!expanded[i]);fresh.scrollTop=scroll}
 U.autosave(1)
};
U.ACT.politics=()=>{U.open(()=>({t:'Political careers',s:'Pacts and leadership',b:panel()}))};
function panel(){
 const s=U.sim,n=s.me,d=s.S.day,m=s.S.me;
 if(!valid(s,n))return '<p>Requires an elected legislature.</p>';
 const list=s.caucusList(n),h=state(n);
 const groups=['wealth','cabinet','state','lower','senate'];
 return `<section class="ops"><div class="console"><b>${office(n)} Speaker · ${E(s.holder(n,'speaker').nm)}</b>
 <p>${h.next?'Election on '+s.date(h.next):'First contest 90 days after the next monthly report.'} Then every year. Influence, experience, seats and your backing shape the result.</p>
 ${h.result?'<p>'+E(h.result)+'</p>':''}<p>${Math.floor(m.pc)} influence · ${D.money(n.ec.tre)} treasury</p>
 <p>Endorse (+22), befriend (+8) or rival (−18). Stances last at least 90 days. Pulse boosts add 8 influence monthly. Nominate one party candidate per term for national office.</p>
 <p>Buy one vote on the next bill reaching that chamber within 180 days. Each payment raises corruption and risks an 18% chance of exposure. Only the head of government can pay.</p></div>
 <details><summary>Voter pacts · 8 influence each</summary><p>Gain four support points and a year of extra electoral support proportional to the group’s size.</p>
 ${Object.keys(n.blocs).map(k=>btn(k,'pact',E(D.BLOC[k].n)+(h.pacts[k]?.end>d?' · through '+s.date(h.pacts[k].end):''),h.pacts[k]?.end>d||m.pc<8)).join('')}</details>
 ${groups.map((g,i)=>{
 const L=list.filter(q=>q.kind===g).sort((a,b)=>score(s,n,b)-score(s,n,a));if(!L.length)return '';
 return `<details><summary>${['Billionaires','Cabinet','Governors',office(n),'Senate'][i]} · ${L.length}</summary>${L.map(q=>{
 const {x,o,id}=q,paid=active(s,o);
 return `<div class="console"><b>${E(x.nm)}</b><p>${E(q.role)} · ${E(n.parties[q.party].nm)} · Pulse ${o.fans}/100 · ${o.stance}</p>
 ${['endorse','friend','rival','boost'].map((a,j)=>btn(id,a,['Endorse','Befriend','Rival','Boost on Pulse'][j]+' · '+cost[a],m.pc<cost[a]||(a==='boost'?o.next>d||o.fans>=100:o.lock>d||o.stance===a))).join('')}
 ${q.party===m.party?btn(id,'run','Nominate · 12',m.pc<12||n.nomination===n.tid||n.parties[m.party].ld===x.nm):''}
 ${q.slot==null&&g!=='senate'?'':paid?'<p>Committed '+(o.deal.v>0?'YES':'NO')+' through '+s.date(o.deal.until)+'</p>':['yes','no'].map(a=>btn(id,a,'Buy '+a+' · $'+Math.round(price(q)*1000)+'M',!s.authorizeTreasury(n)||n.ec.tre<price(q))).join('')}</div>`
 }).join('')}</details>`
 }).join('')}</section>`
}
for(const k of ['gov_leaders','gov_chamber','gov_senate']){
 const old=U.PN[k];U.PN[k]=()=> (valid(U.sim,U.sim.me)?'<button class="btn pri" data-a="politics">Political careers & voter pacts</button>':'')+old()
}
})(globalThis.D);
