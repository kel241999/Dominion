/* ==== justices.js ==== Fictional high court, staggered 18-year terms. */
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,E=U.esc;
const schools=[...D.judges,
 ['Proceduralist','Insists on hearings and equal treatment',15,'Order'],
 ['Security advocate','Gives elected leaders discretion in wartime',-16,'World']];
const temper=[
 ['Consensus builder','Follows an established majority',17],
 ['Dissenter','Will revisit even settled decisions',-4],
 ['Incrementalist','Prefers a narrow remedy to a sweeping ruling',8],
 ['Independent','Decides each case on its own facts',0],
 ['Traditionalist','Defends the last ruling on the same question',23]];
function make(s,n,i,term,index=0){
 const key=[s.S.seed,'justice',n.i,i,term,index].join('/'),r=new D.Rng(key);
 const style=(D.hash(s.S.seed+'/school/'+n.i)+i+term*2+index*4)%9;
 return {nm:r.pick(D.FIRST)+' '+r.pick(D.LAST),i,term,style,lean:index?index-1:r.i(0,2),temper:r.i(0,4),age:r.i(43,60),rigor:r.i(-13,13)}
}
const phase=(s,i)=>(s.S.mo||0)+i*24+12;
D.bench=(s,n)=>{
 const seen=new Set();
 return Array.from({length:9},(_,i)=>{
  const clock=phase(s,i),term=Math.floor(clock/216),named=n.confirmed?.[i+'/'+term];
  const j=named?.term===term?named:make(s,n,i,term);
  const nm=seen.has(j.nm)?j.nm+' '+(i+1):j.nm;seen.add(nm);
  return {...j,nm,months:216-clock%216,style:schools[j.style],mood:temper[j.temper],age:j.age+Math.floor((clock%216)/12)}
 })
};
D.verdict=(s,n,b)=>{
 const issue=D.challenge(s,n,b);if(!issue)return null;
 const [risk,why,remedy]=issue,bench=D.bench(s,n);
 const binding=n.gov==='pres'&&(b.k==='lib'||b.k==='emerg'&&!s.atWar(n.i));
 const prior=n.docket?.find(v=>v.k===b.k&&v.t===b.t&&v.wartime===!!s.atWar(n.i));
 const votes=bench.map(j=>{
  const style=!j.style[3]||j.style[3]===D.LAWS[b.k].g?j.style[2]:0;
  const respect=prior?(prior.block?1:-1)*j.mood[2]:0;
  const narrow=j.temper===2&&Math.abs(b.t-remedy)>1?-9:0;
  const score=risk+style+respect+narrow+(1-j.lean)*21+j.rigor+(D.GOV[n.gov].demo?0:-24);
  const no=binding||score>27+D.hash(j.nm+'/'+b.k+'court')%47;
  const reason=binding?'Binding constitutional limit':respect&&no===prior.block&&respect*(no?1:-1)>0?'Follows precedent from '+s.year(prior.day):style&&no===(style>0)?j.style[1]:no?'Government has not justified this restriction':'Defers to the elected branches';
  return {nm:j.nm,no,reason,school:j.style[0]}
 });
 const against=votes.filter(j=>j.no).length,block=against>=5;
 const majority=votes.find(j=>j.no===block),dissent=votes.find(j=>j.no!==block);
 return {k:b.k,t:b.t,why,remedy,against,block,votes,wartime:!!s.atWar(n.i),author:majority.nm,dissent:dissent?.nm,precedent:prior?.day}
};
M.hearing=function(n){
 if(n.gov!=='pres')return;
 const j=D.bench(this,n).find(x=>x.months<=12);if(!j)return;
 const term=j.term+1,H=this.senate(n);
 if(!H)return;
 const rec=n.confirmed?.[j.i+'/'+term],approved=rec?.term===term;
 const choices=[1,2,3].map(index=>{
  const c=make(this,n,j.i,term,index);
  const roll=H.list.map(x=>{
   const dist=Math.abs(D.wing(n.parties[x.p])-(c.lean-1)*.62);
   const rate=.96-.88*dist+(this.inGov(n,x.p)?.07:0)+D.clamp((x.rel||0)*.015,-.1,.1);
   return {nm:x.nm,r:x.r,yes:D.hash(c.nm+'/'+x.id+'confirm')/4294967296<rate}
  });
  return {c,index,roll,yes:roll.filter(x=>x.yes).length}
 });
 return {j,approved,choices,need:Math.floor(H.list.length/2)+1}
};
M.nominateJustice=function(n,index){
 if(!this.isMe(n.i)||this.S.me.office!=='head')return false;
 const h=this.hearing(n),q=h?.choices.find(x=>x.index===index);
 if(!q||h.approved||this.S.me.pc<6||n.courtWait>this.S.day)return false;
 this.S.me.pc-=6;
 const pass=q.yes>=h.need;
 if(pass)(n.confirmed??={})[h.j.i+'/'+q.c.term]={...q.c,by:n.leader.nm};
 n.courtWait=this.S.day+60;
 n.judicialVote={name:q.c.nm,pass,day:this.S.day,yes:q.yes,total:q.roll.length,roll:q.roll};
 this.news('law',n.i,'Senate '+(pass?'confirms ':'rejects ')+q.c.nm,[q.yes+' of '+q.roll.length+' senators backed the nominee.'],{r:n.cap,i:2});
 return pass?'Confirmed':'Rejected'
};
const month=M.courtMonth;
M.courtMonth=function(n){
 month.call(this,n);
 if(!this.isMe(n.i)||n.gov!=='pres'||this.S.me.office!=='head')return;
 if((this.S.mo||0)%24===1)this.emit('toast','Supreme Court opening · nominate a successor in Government');
 if((this.S.mo||0)%24===12){
  const j=D.bench(this,n).find(x=>x.months===216);
  this.news('law',n.i,j.nm+' joins the Supreme Court',[j.style[0]+'. '+(j.by?'Nominated by '+j.by:'Appointed through the default judicial commission')+'.'],{r:n.cap,i:2})
 }
};
const lean=['Rights','Center','Executive'];
U.ACT.nomJustice=index=>{
 const s=U.sim;if(!U.mine())return;
 const result=s.nominateJustice(s.me,+index);if(!result)return;
 U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast(result)
};
U.justices=(s,n)=>{
 const bench=D.bench(s,n),h=s.hearing(n),v=n.judicialVote,ready=U.mine()&&s.S.me.office==='head';
 let html='<div class="console"><div class="signal">SUPREME COURT · NINE JUSTICES</div><p>Five votes decide a case. Justices serve staggered 18-year terms. Prior rulings can influence later votes on the same law.</p>'+
 bench.map(j=>'<details><summary><b>'+E(j.nm)+'</b> · '+(j.i===0?'Chief · ':'')+j.style[0]+'</summary><div class="row"><div class="face">'+D.face(j.nm,n.col,false)+'</div><div class="g">'+j.age+' years old · '+lean[j.lean]+' · '+j.months+' months left</div></div><p>'+j.style[1]+'. '+j.mood[0]+' · '+j.mood[1]+'.</p>'+(j.by?'<p>Nominated by '+E(j.by)+'</p>':'')+'</details>').join('')+'</div>';
 if(n.gov==='pres'){
  if(!h)html+='<p>Next nomination window in '+(Math.min(...bench.map(j=>j.months))-12)+' months.</p>';
  else if(h.approved)html+='<p class="ok">'+E(n.confirmed[h.j.i+'/'+(h.j.term+1)].nm)+' succeeds '+E(h.j.nm)+' in '+h.j.months+' months.</p>';
  else html+='<h3>Choose a successor</h3><p>'+E(h.j.nm)+' leaves in '+h.j.months+' months. '+h.need+' Senate votes required. A commission fills the seat if no one is confirmed. Each nomination costs 6 influence. Rejection delays a new vote for 60 days.</p>'+
  h.choices.map(q=>'<div class="console"><b>'+E(q.c.nm)+' · '+lean[q.c.lean]+'</b><p>'+schools[q.c.style][0]+' · '+temper[q.c.temper][0]+' · '+q.yes+' likely votes</p>'+(ready?'<button class="btn" data-a="nomJustice:'+q.index+'" '+(s.S.me.pc<6||n.courtWait>s.S.day?'disabled':'')+'>Nominate · 6 influence</button>':'')+'</div>').join('');
  if(v)html+='<details class="console"><summary>'+E(v.name)+' · '+(v.pass?'Confirmed':'Rejected')+' '+v.yes+'–'+(v.total-v.yes)+'</summary>'+v.roll.map(x=>'<p>'+E(x.nm)+' · '+E(s.S.R[x.r]?.nm||'')+' · '+(x.yes?'Yes':'No')+'</p>').join('')+'</details>';
 }
 return html
};
})(globalThis.D);
