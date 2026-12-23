/* ==== forum.js ==== One campaign, three exchanges, one public record. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const backgrounds=[
 ['City mayor','Municipal council','mid'],['Union negotiator','Trade federation','work'],
 ['Hospital director','Medical college','retire'],['School principal','Teachers’ guild','youth'],
 ['Port administrator','Commerce chamber','biz'],['Regional governor','Farm cooperative','rural'],
 ['Veterans advocate','Service association','vet'],['Legal aid director','Civil rights council','new']
];
M.candidate=function(n,p){
  const vet=n.veterans?.find(g=>g.id===p.veteran&&g.nm===p.ld);
  if(vet)return {name:vet.nm,job:'Retired '+D.grades[D.grade(vet)],ally:'Veterans council',group:'vet',
    years:Math.max(1,vet.age-22),reputation:C(50+D.grade(vet)*6+2*vet.w-3*vet.l,10,96),
    charm:Math.round(55+p.cha*42),skill:50+8*D.grade(vet),style:D.specialties[vet.skill][0],
    platform:p.pri.slice(0,3).map(([k])=>D.LAWS[k].n+' · '+D.LAWS[k].lv[Math.round(D.lawPref(p.p,k))])};
  const r=new D.Rng([this.S.seed,n.i,p.ld].join('/')), [job,ally,group]=r.pick(backgrounds);
  const base=r.i(37,79),reputation=C(Math.round(base+20*p.mom+10*D.sum(p.pen.map(x=>x.w))),5,98);
  return {name:p.ld,job,ally,group,years:r.i(2,25),reputation,
    charm:Math.round(55+p.cha*42),skill:r.i(36,92),
    style:r.pick(['Challenger','Consensus builder','Policy specialist']),
    platform:p.pri.slice(0,3).map(([k])=>D.LAWS[k].n+' · '+D.LAWS[k].lv[Math.round(D.lawPref(p.p,k))])};
};
M.agendaTonight=function(n){
  const e=n.ec,w=n.iss,war=this.atWar(n.i),allies=this.allies(n.i).length;
  const live=(t,k,weight,q)=>({t,k,q,weight:weight+(D.hash(this.S.seed+n.nextEl+k)%100)/260});
  return [
    live('Growth','tax',C(-e.grow/5,0,1),'Growth stands at '+e.grow.toFixed(1)+'%. How much should households pay in tax?'),
    live('Jobs','corp',w.jobs,'Unemployment is '+e.un.toFixed(1)+'%. Should companies pay less to encourage hiring?'),
    live('Cost of living','wage',w.prices,'Inflation is '+e.inf.toFixed(1)+'%. Should the wage floor change?'),
    live('Foreign policy','trade',allies?0:.24,'We have '+allies+' formal allies. How open should our markets be?'),
    live('Military spending','budget',war?.67:n.mil.bud/10,'Defense takes '+n.mil.bud.toFixed(1)+'% of GDP. What share would you commit?'),
    live('War and peace','draft',war?1+w.fatigue:w.fatigue,war?'We are at war. Would you widen the call to serve?':'In peacetime, how should we recruit?'),
    live('Healthcare','health',w.services+Math.max(0,2-n.hea)*.25,'How far should care extend beyond our current system?'),
    live('Education','edu',w.services+Math.max(0,2-n.edu)*.25,'Which education standard should the next budget fund?'),
    live('Immigration','immig',n.blocs.new.w*2,'Newcomers account for '+Math.round(n.blocs.new.w*100)+'% of the electorate. What entry policy do you support?'),
    live('Corruption','lib',n.corr*1.6,'The corruption index is '+Math.round(n.corr*100)+'/100. How much freedom should investigators and the press have?'),
    live('National security','surv',w.security,'Public safety stands at '+Math.round(n.safe)+'/100. How much surveillance would you authorize?')
  ].sort((a,b)=>b.weight-a.weight);
};
const current=(n,k)=>k==='budget'?n.mil.bud:n.laws[k].l;
const position=(p,k)=>k==='budget'?2.5+p.p.hawk*1.5:D.lawPref(p.p,k);
const label=(k,v)=>k==='budget'?v.toFixed(1)+'% of GDP':D.LAWS[k].lv[v];
M.forum=function(n){
  if(!n.camp||!D.GOV[n.gov].demo)return null;
  if(n.forum?.vote!==n.nextEl)n.forum={vote:n.nextEl,rounds:[]};
  return n.forum;
};
M.question=function(n){
  const f=this.forum(n);if(!f||f.rounds.length>=3)return null;
  const item=this.agendaTonight(n).find(z=>!f.rounds.some(a=>a.k===z.k));
  const k=item.k,v=current(n,k),step=k==='budget'?.5:1;
  const choices=[-1,0,1].map(d=>({d,value:+(v+step*d).toFixed(2)}))
    .filter(z=>z.value>=(k==='budget'?.5:0)&&z.value<=(k==='budget'?10:4));
  return {...item,now:label(k,v),choices:choices.map(z=>({...z,label:label(k,z.value)}))};
};
M.exchange=function(n,opponent,dir){
  const f=this.forum(n),item=this.question(n),player=this.isMe(n.i)?this.S.me.party:n.pm;
  const a=n.parties[player],b=n.parties[opponent],choice=item?.choices.find(z=>z.d===dir);
  if(!choice||!a||!b||a===b)return null;
  const k=item.k,A=this.candidate(n,a),B=this.candidate(n,b),v=choice.value;
  const rival=item.choices.slice().sort((x,y)=>Math.abs(x.value-position(b,k))-Math.abs(y.value-position(b,k)))[0];
  const agree=rival.value===v;
  const reply=agree?['We agree on the target. Who can deliver it?','I will work across the aisle to get this done.','Then let us put the same target in writing.']:
    ['That choice ignores the people paying for it.','Our coalition can offer a different path.','The numbers favor a different commitment.'];
  // A retired officer is known by a branch of the army, not by one of the three styles: he takes them in turn.
  const manner=['Challenger','Consensus builder','Policy specialist'].indexOf(B.style);
  const answer=reply[manner<0?f.rounds.length%3:manner]+' My position is '+rival.label.toLowerCase().replace('gdp','GDP')+'.';
  const appeal=(p,c,target)=>{
    const fit=1-Math.min(1,Math.abs(position(p,k)-target)/2);
    const tie=D.BLOC[c.group],pref=k==='budget'?2.5+tie.p.hawk*1.5:D.lawPref(tie.p,k);
    return fit*.38+(c.skill+c.charm+c.reputation)/480+.14*(1-Math.min(1,Math.abs(pref-target)/2))+
      (c.style==='Consensus builder'&&agree||c.style==='Challenger'&&!agree?.08:0)+c.years*.003;
  };
  const delta=C((appeal(a,A,v)-appeal(b,B,rival.value))*.24+(dir?.012:-.006),-.105,.105);
  const before=a.sup;
  a.mom+=delta;b.mom-=delta;
  const bloc=n.blocs[delta>=0?A.group:B.group];bloc.energy=Math.min(.16,(bloc.energy||0)+.07);
  this.mod(n,'hap',(player===n.pm?delta:-delta)*14,4,'televised debate');
  this.polls(n);
  const r={k,t:item.t,player,opponent,choice:v,dir,label:choice.label,answer,name:b.ld,
    winning:delta>=0?a.ld:b.ld,swing:(a.sup-before)*100,group:D.BLOC[delta>=0?A.group:B.group].n};
  f.rounds.push(r);
  this.news('elect',n.i,r.winning+' edges the '+item.t.toLowerCase()+' debate',
    [a.ld+' backed '+choice.label+'. '+b.ld+' replied, “'+answer+'”',r.group+' showed increased interest in voting.'],{r:n.cap});
  return r;
};
M.closeForum=function(n){
  const f=n.forum;
  if(f&&f.rounds.length){
    n.record=f.rounds.filter(r=>r.player===n.pm).map(r=>({...r,due:this.S.day+Math.min(360,n.term-30)}));
  }
  delete n.forum;
  for(const b of Object.values(n.blocs))delete b.energy;
};
M.auditForum=function(n){
  for(const r of n.record||[]){
    if(r.status)continue;
    if(n.pm!==r.player){r.status='Out of office';continue}
    if(this.S.day<r.due)continue;
    const diff=current(n,r.k)-r.choice,ok=r.dir?diff*r.dir>=-.001:Math.abs(diff)<.01;
    r.status=ok?'Kept':'Broken';
    const p=n.parties[r.player];p.pen.push({d:this.S.day,h:25,w:ok?.11:-.24,x:r.t.toLowerCase()+' debate pledge'});
    this.mod(n,'hap',ok?1:-2,6,'campaign record');
    this.news('elect',n.i,p.ld+' '+(ok?'keeps':'breaks')+' a debate promise',
      r.t+' · pledged '+r.label+', delivered '+label(r.k,current(n,r.k))+'.',{i:2,r:n.cap});
  }
};
})(globalThis.D);
