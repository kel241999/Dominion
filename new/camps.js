/* ==== camps.js ==== Concentration camps and work camps.
   Only a dictatorship, or a prime minister ruling by decree, can open one.
   Every camp buys order or output today and charges for it later: at home,
   abroad and in the history books. A camp stays secret until someone finds it. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.CAMPS={
 work:{n:'Work camp',plural:'work camps',build:1,run:.05,max:4,per:9,
  s:'Forced labor on roads, mines and factories. Output rises and the jobless vanish from the figures. Happiness falls and the world turns away if it finds out.',
  on:['Productivity +0.05% a month','Unemployment −0.1 pts a month','+1 metal every 2 months','Stability +1'],
  off:['Happiness −1.2','Corruption rises','Opposition silenced']},
 conc:{n:'Concentration camp',plural:'concentration camps',build:1.5,run:.08,max:3,per:6,
  s:'Mass detention of opponents and minorities without trial. Protest and coup plots collapse. If it is found, allies leave, sanctions follow and the regime is remembered for it.',
  on:['Stability +2.2','Unrest −10% a month','Opposition crushed'],
  off:['Happiness −2.4','People flee abroad','Exposure brings sanctions and a Council vote']}
};
const pm=n=>D.GOV[n.gov].demo&&n.gov!=='pres';
/* who may give the order, and why not */
M.campRule=function(n){
 if(!n?.alive)return 'No government';
 if(n.civ)return 'Not during a civil war';
 if(!D.GOV[n.gov].demo)return '';
 if(n.gov==='pres')return 'Only a dictatorship or a prime minister ruling by decree can do this';
 if(this.L(n,'emerg')<3)return 'Needs emergency powers at Broad decrees or higher to rule by decree';
 return '';
};
/* A prime minister who keeps camps open by decree has gone rogue. */
M.rogue=function(n){return pm(n)&&!!n.camps?.length};
M.camps=function(n){return n.camps??=[]};
M.campSites=function(n){
 const used=new Set(this.camps(n).map(c=>c.r));
 return this.own(n.i).filter(x=>x.ctrl===n.i&&!used.has(x.id)&&!(x.fallout>this.S.day)).sort((a,b)=>(a.id===n.cap)-(b.id===n.cap)||b.pop-a.pop);
};
M.campLock=function(n,k,r){
 const z=D.CAMPS[k];if(!z)return 'Unknown order';
 const rule=this.campRule(n);if(rule)return rule;
 if(this.camps(n).filter(c=>c.k===k).length>=z.max)return 'At most '+z.max+' '+z.plural;
 if(r!==undefined){const x=this.S.R[r];if(!x||x.owner!==n.i||x.ctrl!==n.i)return 'Choose a state you control';if(this.camps(n).some(c=>c.r===r))return 'This state already has a camp'}
 else if(!this.campSites(n).length)return 'No state available';
 if(n.ec.tre<z.build)return 'Needs $'+D.money(z.build)+' in cash';
 if(this.isMe(n.i)&&this.S.me.office!=='head')return 'Only the head of government can give this order';
 return '';
};
M.held=function(c){return Math.round(c.held||0)};
M.openCamp=function(n,k,r){
 if(r===undefined)r=this.campSites(n)[0]?.id;
 if(this.campLock(n,k,r))return false;
 const z=D.CAMPS[k],x=this.S.R[r],S=this.S;
 D.payOnce(n,'campBuild',z.build);
 const c={id:(S.uid++),k,r,d:S.day,held:x.pop*z.per*.3,exposed:0,seen:{}};
 this.camps(n).push(c);
 if(pm(n)){
  /* ruling by decree: courts, coalition partners and the party all push back */
  n.coh=C(n.coh-15,0,100);n.ero=(n.ero||0)+4;
  this.parPen(n,-.3,'camps by decree',24);
  c.court=S.day+90;
  if(this.isMe(n.i))this.news('law',n.i,'Decree establishes a '+z.n.toLowerCase(),[x.nm+' · The decree bypassed parliament. Lawyers have filed a challenge in the high court.'],{i:2,r:r,hist:false});
 }
 if(this.isMe(n.i))this.emit('toast',z.n+' opened in '+x.nm);
 return c;
};
M.closeCamp=function(n,id,why){
 const list=this.camps(n),c=list.find(c=>c.id===id);if(!c)return false;
 n.camps=list.filter(z=>z!==c);
 const x=this.S.R[c.r];
 if(why!=='liberated'){
  n.stab=C(n.stab-(c.k==='conc'?4:2),0,100);this.mod(n,'hap',c.k==='conc'?2:1,6,'camp closed');
  if(c.exposed){n.rep=C(n.rep+3,0,100);for(const b of this.live())if(b!==n&&D.GOV[b.gov].demo)this.op(b.i,n.i,4)}
 }
 if(this.isMe(n.i)&&why!=='liberated')this.emit('toast',D.CAMPS[c.k].n+' in '+(x?.nm||'the state')+' closed');
 return true;
};
/* what a camp costs every month, shown on the Budget */
const books=M.books;
M.books=function(n,L){
 const o=books.call(this,n,L),list=n.camps;
 if(list?.length)o.xb.camps=D.sum(list.map(c=>D.CAMPS[c.k].run));
 return o;
};
/* how divided the country is grows with every camp */
const division=M.division;
M.division=function(n){
 const o=division.call(this,n),list=n.camps;
 if(!list?.length)return o;
 const w=list.filter(c=>c.k==='work').length,k=list.length-w,v=Math.min(26,4*w+9*k);
 o.why.push(['Camps and detentions',v]);o.why.sort((a,b)=>b[1]-a[1]);o.v=C(o.v+v,0,100);
 return o;
};
/* The world learns. The reaction depends on what was found and by whom. */
M.exposeCamp=function(n,c,how,by=-1){
 if(!c||c.exposed)return false;
 const S=this.S,z=D.CAMPS[c.k],x=S.R[c.r],conc=c.k==='conc',finder=by>=0?this.n(by):null;
 c.exposed=S.day;c.by=by;c.how=how;
 for(const b of this.live())if(b!==n){
  const demo=D.GOV[b.gov].demo,hit=conc?(demo?-26:-9):(demo?-14:-5);
  this.op(b.i,n.i,hit);this.mem(b.i,n.i,'camps',hit*.5,'the '+n.adj+' '+z.plural,200);
  const p=this.P(b.i,n.i);
  if(demo&&!this.war(b.i,n.i)&&!p.sa&&!this.isMe(b.i)&&this.r.chance(conc?.42:.16))this.sanction(b.i,n.i,1);
  if(demo&&p.al&&conc&&!this.isMe(b.i)&&this.r.chance(.3)){
   p.al=0;this.mem(n.i,b.i,'deal',-8,b.name+' left our alliance over the camps',90);
   this.news('treaty',[b.i,n.i],b.name+' ends its alliance with '+n.name,['"We will not defend camps," '+b.leader.nm+' said.'],{i:2,r:n.cap});
  }
 }
 n.rep=C(n.rep-(conc?20:9),0,100);
 this.scarred(n,conc?16:8,'The camps');
 (S.rights??=[]).unshift({d:S.day,n:n.i,k:c.k,r:c.r,by,how});S.rights.length=Math.min(S.rights.length,24);
 S.condemn=n.i;
 const source={leak:'Survivors and smuggled photographs reached the press.',sat:(finder?finder.name:'A foreign government')+' released satellite images of the site.',spy:(finder?finder.name:'A foreign intelligence service')+' published what its agents found.',liberated:(finder?finder.name:'Foreign')+' troops opened the gates.',fall:'The new government opened the gates.'}[how]||'The site is now public.';
 this.news('scandal',[n.i].concat(finder?[finder.i]:[]),(conc?'Concentration camp':'Forced labor camp')+' exposed in '+n.name,[x.nm+' · '+source+' About '+(this.held(c)*1000).toLocaleString('en-US')+' people were held there.',conc?'Democracies are recalling ambassadors. A Council vote on human rights is expected.':'Trading partners are reviewing contracts. Rights groups are calling for sanctions.'],{i:3,r:c.r});
 if(this.isMe(n.i)){
  const m=S.me;m.pc=Math.max(0,m.pc-(pm(n)?14:6));
  if(pm(n))this.parPen(n,-.6,'the camp scandal',30);
  n.stab=C(n.stab-(conc?5:3),0,100);
 }
 return true;
};
/* intelligence services that find a camp decide whether to publish */
M.campSeen=function(a,n,how){
 const list=n.camps;if(!list?.length||a===n)return 0;
 let found=0;
 for(const c of list){
  if(c.exposed||c.seen[a.i])continue;
  c.seen[a.i]=this.S.day;found++;
  const rival=this.S.O[a.i][n.i]<15&&!this.P(a.i,n.i).al;
  if(!this.isMe(a.i)&&rival&&this.r.chance(D.GOV[a.gov].demo?.55:.25))this.exposeCamp(n,c,how,a.i);
 }
 if(found&&this.isMe(a.i))this.emit('toast',n.name+' · '+found+' hidden camp'+(found>1?'s':'')+' found');
 return found;
};
/* the files record camps once a mission or a satellite has seen them */
M.knownCamps=function(a,n){return (n.camps||[]).filter(c=>c.exposed||c.seen?.[a.i]||a===n)};
const survey=M.survey;
M.survey=function(a,b){
 const r=survey.call(this,a,b);
 if(b?.camps?.length){
  this.campSeen(a,b,'spy');
  const f=a.files?.[b.i];if(f)f.camps=this.knownCamps(a,b).length;
 }
 return r;
};
/* Courts can strike a decree down while the country still has free courts. */
M.campCourt=function(n,c){
 const S=this.S;
 if(!c.court||S.day<c.court)return;
 delete c.court;
 if(!pm(n))return;
 const free=this.L(n,'lib')>=1,odds=free?C(.62-n.corr*.4,.25,.8):.12;
 if(!this.r.chance(odds)){if(this.isMe(n.i))this.emit('toast','The high court upheld the decree');return}
 this.closeCamp(n,c.id,'court');n.stab=C(n.stab-4,0,100);
 if(this.isMe(n.i))this.S.me.pc=Math.max(0,this.S.me.pc-8);
 this.parPen(n,-.25,'a decree struck down',12);
 this.news('law',n.i,'High court strikes down camp decree',['Judges ruled that '+n.leader.nm+' had no power to detain people without trial. The '+D.CAMPS[c.k].n.toLowerCase()+' in '+S.R[c.r].nm+' must close.'],{i:2,r:c.r});
};
M.campMonth=function(){
 const S=this.S;
 for(const n of this.live()){
  const list=n.camps;
  if(!this.isMe(n.i))this.campAI(n);
  if(!list?.length)continue;
  /* a lawful government closes what a decree opened */
  if(this.campRule(n)&&D.GOV[n.gov].demo){
   for(const c of list.slice())this.closeCamp(n,c.id,'law');
   if(this.isMe(n.i))this.emit('toast','Without decree powers the camps had to close');
   continue;
  }
  for(const c of list.slice()){
   const x=S.R[c.r],z=D.CAMPS[c.k];
   if(!x||x.owner!==n.i||x.ctrl!==n.i){this.closeCamp(n,c.id,'lost');continue}
   c.held=Math.min(x.pop*z.per,(c.held||0)+x.pop*z.per*.08);
   this.campCourt(n,c);
  }
  const L=n.camps,w=L.filter(c=>c.k==='work').length,k=L.length-w;
  if(!L.length)continue;
  if(w){
   n.ec.tfp*=1+.0005*w;n.ec.un=Math.max(0,n.ec.un-.1*w);
   if(n.hz&&S.mo%2===0)n.hz.stock.metal=Math.min(24,n.hz.stock.metal+w);
  }
  if(k)for(const x of this.own(n.i))x.unr*=1-.1*Math.min(1,k);
  /* two-month modifiers: this runs after the month's politics, so each lands in the next one */
  this.mod(n,'stab',w*1+k*2.2,2,'fear of the camps');
  this.mod(n,'hap',-(w*1.2+k*2.4),2,'the camps');
  this.mod(n,'corr',.03*(w+k),2,'the camps');
  for(const p of n.parties)if(p.i!==n.pm)p.mom-=.02*w+.06*k;
  if(k){
   const safe=this.live().filter(b=>b!==n&&D.GOV[b.gov].demo&&!this.atWar(b.i)&&b.hz?.asylum!==false);
   if(safe.length){
    const b=safe[(S.mo+n.i)%safe.length];
    this.resettle(n,b,this.pop(n.i)*.0004*k,true);
   }
  }
  /* secrets leak: survivors, guards, refugees and a free press */
  for(const c of L){
   if(c.exposed){
    if(S.mo%3===0)for(const b of this.live())if(b!==n&&D.GOV[b.gov].demo)this.op(b.i,n.i,c.k==='conc'?-2:-1);
    continue;
   }
   const p=(c.k==='work'?.012:.009)+.006*Math.max(0,this.L(n,'lib')-1)+(n.hz?.fled>.01?.008:0)+(S.day-c.d>720?.006:0);
   if(this.r.chance(p))this.exposeCamp(n,c,'leak');
  }
 }
};
/* Hard-line regimes reach for camps when order slips. Rare by design. */
M.campAI=function(n){
 const S=this.S,list=this.camps(n),t=n.leader.t;
 if(S.day<540||this.campRule(n))return;
 if(list.some(c=>c.exposed)&&n.stab>55&&this.r.chance(.08)){this.closeCamp(n,list.find(c=>c.exposed).id,'ai');return}
 const strain=(55-n.stab)/40+(this.division(n).v-40)/60+(n.hz?.cartel||0)/140+(t.agg-.5)-(t.hon-.5)*1.2-(n.rep-50)/120;
 if(strain<.35||list.length>=3||n.ec.tre<3)return;
 if(!this.r.chance(C(strain*.035,0,.05)*(D.GOV[n.gov].demo?.6:1)))return;
 const k=n.stab<38&&t.hon<.5&&!list.some(c=>c.k==='conc')?'conc':'work';
 if(!this.campLock(n,k))this.openCamp(n,k);
};
/* Liberation: armies, revolutions and new governments open the gates. */
const capture=M.capture;
M.capture=function(x,i){
 const owner=x.owner>=0?this.n(x.owner):null,c=owner?.camps?.find(c=>c.r===x.id);
 const out=capture.apply(this,arguments);
 if(c&&x.ctrl!==owner.i&&owner.camps.includes(c)){
  this.exposeCamp(owner,c,'liberated',i);this.closeCamp(owner,c.id,'liberated');
 }
 return out;
};
const cede=M.cede;
M.cede=function(x,to,from){
 const n=this.n(from),c=n?.camps?.find(c=>c.r===x.id);
 const out=cede.apply(this,arguments);
 if(c){this.exposeCamp(n,c,'liberated',to);this.closeCamp(n,c.id,'liberated')}
 return out;
};
const toDemo=M.toDemo;
M.toDemo=function(n,how,why){
 const list=(n.camps||[]).slice(),leader=n.leader?.nm;
 const out=toDemo.apply(this,arguments);
 if(list.length){
  for(const c of list){this.exposeCamp(n,c,'fall');this.closeCamp(n,c.id,'liberated')}
  this.news('scandal',n.i,'Tribunal for '+leader,['The new government of '+n.name+' will put the former leadership on trial for the camps. '+list.length+' site'+(list.length>1?'s are':' is')+' being turned into memorials.'],{i:2,r:n.cap});
 }
 return out;
};
/* The Council takes up exposed camps before anything else. */
const council=M.council;
M.council=function(){
 const S=this.S,target=S.condemn!=null?this.n(S.condemn):null;
 if(target?.alive&&S.day%240===0&&this.live().length>=3&&target.camps?.some(c=>c.exposed)){
  if(S.council.cur)this.councilEnd();
  delete S.condemn;
  const pick={k:'rights',on:target.i};
  const vs=this.live().map(n=>[n,this.cVote(n,pick)]).sort((a,b)=>b[1]-a[1]).filter(x=>!this.isMe(x[0].i)&&x[0].i!==pick.on);
  if(vs.length&&vs[0][1]>=.05){
   pick.by=vs[0][0].i;pick.end=S.day+(S.me?45:1);pick.lob={};pick.me=null;S.council.cur=pick;
   if(S.me)this.emit('council',pick);else this.councilEnd();
   return;
  }
 }
 return council.apply(this,arguments);
};
const month=M.month;
M.month=function(){month.call(this);this.campMonth()};
})(globalThis.D);
