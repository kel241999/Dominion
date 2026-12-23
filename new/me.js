/* ==== me.js ==== */
/* think: what AI cabinets do each month. me: the player's office, influence, agenda and choices */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype;
// Five leading foreign economies compete with a visible military buildup.
M.armsRace=function(n){
 const p=this.me;
 if(!p?.alive||p===n||!this.live().filter(b=>b!==p).sort((a,b)=>b.ec.gdp-a.ec.gdp).slice(0,5).includes(n))return null;
 const count=this.cnt(p.i),rel=this.P(n.i,p.i);
 const pressure=rel.al?0:C((count-14)/30,0,1)*(.75+.25*C(rel.t/70,0,1));
 return {pressure,count,ally:rel.al};
};
M.think=function(n){
  const race=this.armsRace(n);
  const S=this.S,r=this.r,mine=this.isMe(n.i),head=mine&&S.me.office==='head';
  if(!mine||!head){
    if(S.day>=(n.cd.law||0)&&r.chance(.42)){this.govLaw(n);n.cd.law=S.day+r.i(2,5)*30}
    this.milBudget(n,race);
    if(!mine||S.me.office==='strat')if(r.chance(.45))this.foreign(n);
    this.treasury(n,mine);
  }
  if(!mine&&r.chance(.05)){const b=this.oppLaw(n);if(b)this.vote(n,b)}
  if(!mine||S.me.auRec)this.recruitAI(n,race);
  if(!this.atWar(n.i)&&r.chance(.3))this.garrison(n);
  if(!mine&&S.day-n.since>1500&&r.chance(.02))this.pickGoal(n);
};
M.milBudget=function(n,race){const t=n.leader.t,war=this.atWar(n.i);let th=0;this.peek(()=>{for(const b of this.live())if(b!==n)th=Math.max(th,this.P(n.i,b.i).t/100*C(this.threat(n.i,b.i),.3,2))});
  let g=.9+2.2*th+1.1*Math.max(-.4,(n._cab||this.cabinet(n)).hawk)+t.agg*.5+(war?2.6:0)+(n.goal.k==='arms'?.7:0);if(race&&n.ec.debt<n.ec.gdp)g+=.45+1.55*race.pressure;
  if(n.ec.debt>n.ec.gdp)g-=.5;g=C(g,.5,8);n.mil.bud+=C(g-n.mil.bud,-.18,war?.5:.18)};
M.recruitAI=function(n,race=this.armsRace(n)){const r=this.r,war=this.atWar(n.i),base=C(Math.round(Math.sqrt(n.ec.gdp)*.4*Math.pow(n.mil.bud/2.2,.7)*(war?1.3:1)*(this.mobilizing(n)?1.5:1)),4,36),have=this.cnt(n.i);if(n.cap_>this.S.day&&!war)return;
  let want=base,pace=war?3:this.mobilizing(n)?2:1;
  if(race){
    const limit=C(Math.round(Math.sqrt(n.ec.gdp)*2.6),base,90);
    const match=race.ally?0:race.count*(.72+.36*race.pressure);
    want=Math.min(limit,Math.max(Math.ceil(base*1.45),Math.round(match)));
    if(race.pressure>.35&&have<want*.8){
      pace=war?4:3;
      if(n.mil.plants<Math.min(5,Math.ceil(want/14))&&n.queue.length<5&&
         !n.queue.some(q=>q.k==='arms')&&n.ec.debt<n.ec.gdp&&
         n.ec.tre>this.bcost(n,'arms')+D.cashFloor(n.ec)+2)this.startBuild(n,'arms');
    }
    else pace=Math.max(2,pace);
  }
  for(let k=0;k<pace&&have+k<want;k++){const mix={helo:.045,rifle:n.branches?.marines?.05:0,walker:n.nationalAI?.13:0,ifv:.05,rpg:.045,inf:.34,arm:.14,def:.14,rec:.07,art:.12,sup:.06,air:.07,med:.06,battery:n.branches?.navy?.055:0,patrol:n.branches?.guard?.025:0,mortar:n.branches?.marines?.035:0,marine:n.branches?.marines?.04:0,ranger:n.branches?.special?.025:0,pathfinder:n.branches?.special?.025:0,seal:n.branches?.special?.035:0,delta:n.branches?.special?.035:0,scout:.045,swarm:.06},t=r.weighted(D.formations,x=>mix[x]*(D.UNIT[x].money>n.ec.gdp/12*.12?.2:1));if(!race){if(!this.recruitOk(n,t))this.recruit(n,t);continue}
    // Try an affordable alternative when a branch or strategic input is missing.
    const unit=[t,'inf','def','art','rec','arm'].find(u=>!this.recruitOk(n,u)&&
      (war||n.ec.tre-this.uCost(n,u)>=D.cashFloor(n.ec)));
    if(!unit)break;
    this.recruit(n,unit);
    if(!k&&race.pressure>.35&&have<want*.8&&this.S.day>=(n.cd.race||0)){
      n.cd.race=this.S.day+360;
      this.news('war',n.i,n.name+' expands its forces',[this.me.name+' has '+race.count+' units including trainees. '+n.name+' aims to grow from '+have+' to '+want+'.'],{i:2});
    }
  }
  if(have>want*1.35&&!war){const a=this.S.armies.filter(a=>a.n===n.i&&!a.f).sort((p,q)=>p.u.length-q.u.length)[0];if(a&&a.u.length){a.u.sort((x,y)=>x.x-y.x);a.u.shift()}}};
/* where a project does the most good, and why */
M.best=function(n,k,top=3){const S=this.S,R=S.R.filter(r=>r.ctrl===n.i&&r.owner===n.i&&r.dev<.5),f={inf:r=>[(9-r.inf)*r.pop*.2,`${r.pop.toFixed(1)}M people, roads at ${r.inf.toFixed(0)} of 10`],fac:r=>[r.pop*(.5+.1*r.inf)-r.fac*.5-r.unr*2,`${r.pop.toFixed(1)}M workers nearby`],farm:r=>[r.farm*3,r.res==='grain'?'Grain belt soil':`${D.TERR[this.G.land[r.id].terr].n}, good soil`],nrg:r=>[r.nrg*2+(['oil','gas','uran'].includes(r.res)?2:0)-r.pop*.1,r.res&&['oil','gas','uran'].includes(r.res)?D.RES[r.res]:'Grid connection ready'],mine:r=>[r.mine*2+(['ore','rare'].includes(r.res)?2:0),['ore','rare'].includes(r.res)?D.RES[r.res]:D.TERR[this.G.land[r.id].terr].n],
  fort:r=>{let v=r.id===n.cap?1.2:0,w='Guards the capital';for(const e of this.G.adj[r.id]){const o=S.R[e.r].owner;if(o!==n.i){const t=this.P(n.i,o).t/18+(r.core!==n.i?1:0);if(t>v){v=t;w=`Faces ${this.n(o).name}`}}}return[v-r.fort*1.6,w]}}[k];
  return R.filter(r=>k!=='fort'||r.fort<4).map(r=>{const[v,w]=f(r);return{r,v:v-n.queue.filter(q=>q.r===r.id&&q.k===k).length*3,w}}).sort((a,b)=>b.v-a.v).slice(0,top)};
M.treasury=function(n,mine){const e=n.ec,r=this.r,G=e.gdp/12,t=n.leader.t;if(n.queue.length>=5)return;
  for(let g=0;g<2&&e.tre>G*(mine?.95:.5)&&n.queue.length<5;g++){const th=n.iss.security||0,w={farm:(1-e.sat.f)*8+Math.max(0,this.S.px.f-.95)*.9,nrg:(1-e.sat.n)*8+Math.max(0,this.S.px.n-1.05)*1.1+.15+(n.goal.k==='energy'?.5:0),mine:(1-e.sat.m)*5+Math.max(0,this.S.px.m-1.1)*.7+.1,fac:.42+Math.max(0,e.un-6)*.08,inf:.4,school:Math.max(0,2.6-n.edu)*.35+.05,homes:Math.max(0,2.2-n.hou)*.5,lab:n.tech.lab<4?.16+t.amb*.2+(n.goal.k==='tech'?.4:0):0,arms:n.mil.plants<5?th*.35+t.agg*.12+(this.atWar(n.i)?.4:0):0,fort:th*.3*t.cau,clean:Math.max(0,n.pol-1.9)*.6+(n.goal.k==='green'?.5:0)};
    const k=r.weighted(Object.keys(w),x=>w[x]);if(this.bcost(n,k)>e.tre)return;let R=-1;if(D.BUILD[k].reg){const b=this.best(n,k);if(!b.length)return;R=r.pick(b).r.id}this.startBuild(n,k,R)}};
/* ================= the player ================= */
D.OFF={head:['Head of government','You set the agenda, declare war and sign treaties'],partner:['Coalition partner','You share power: bills need the prime minister\'s party'],strat:['National strategist','You serve the new government: armies, advice and what it allows']};
/* what the history books would call you */
D.LEG=[[0,'Newcomer'],[20,'Promising'],[50,'Respected'],[90,'Formidable'],[140,'Maker of an era'],[220,'Legend']];
D.legacy=v=>{let i=0;while(i<D.LEG.length-1&&D.LEG[i+1][0]<=v)i++;return{n:D.LEG[i][1],next:D.LEG[i+1]||null,i}};
M.meElection=function(res){const me=this.S.me,n=this.me,o=me.office;this.term();me.terms++;const k=n.pm===me.party?'head':n.co.includes(me.party)?'partner':'strat';if(k==='head'){me.won++;me.leg+=10}else if(o==='head')me.lost++;me.office=k;res.off=[o,k];me.pl=[];for(const g of me.goals)if(!g.dn)g.miss=1;this.newAgenda()};
/* the record of one term, kept for the screen and the last page */
/* a promise kept: rewarded now, and remembered by voters for years */
M.keep=function(g){const S=this.S,me=S.me,n=this.me;const scale=me.goals.length===5?.6:1;g.dn=S.day;me.leg+=Math.round(8*scale);me.pc=C(me.pc+Math.round(18*scale),0,150);const P=n.parties[me.party];P.mom+=.06*scale;P.pen.push({w:.14*scale,d:S.day,h:48,x:`keeping its word: ${g.x.charAt(0).toLowerCase()+g.x.slice(1)}`});n.stab=C(n.stab+2*scale,0,100);this.emit('goal',g);this.hist('me',n.i,`Promise kept: ${g.x}`,{k:1})};
M.term=function(){const me=this.S.me;if(!me.goals||!me.goals.length)return;/* a promise met in the last weeks of a term still counts */for(const g of me.goals)if(!g.dn&&this.S.day-me.gd>60&&this.goalP(g)>=1)this.keep(g);(me.rec=me.rec||[]).push({d:this.S.day,k:me.goals.filter(g=>g.dn).map(g=>g.x),m:me.goals.filter(g=>!g.dn).map(g=>g.x)});if(me.rec.length>8)me.rec.shift()};
/* signed trade pacts, which ordinary trade is not */
M.pacts=function(n){return this.live().filter(b=>b!==n&&this.P(n.i,b.i).tr).length};
/* the economy measured on the land held when a promise was made: conquests do not count as growth */
M.baseGdp=function(n,R){if(!R)return n.ec.gdp;const set=new Set(R);let a=0,b=0,ka=0,kb=0;for(const x of this.S.R)if(x.ctrl===n.i){const k=(x.fac*3+x.farm*1.1+x.mine*1.3+x.nrg*1.6+x.inf*.8)*(1-x.dev)*(x.owner===n.i?1:.45);b+=x.pop;kb+=k;if(set.has(x.id)&&x.owner===n.i){a+=x.pop;ka+=k}}return n.ec.gdp*(b?.65*a/b+.35*(kb?ka/kb:1):1)};
M.meOffice=function(k,why){this.S.me.office=k;this.emit('office',{k,why})};
const BOK={dem:['homes','school','clean','inf','lab','farm'],rep:['fac','inf','nrg','mine','arms','fort','farm'],mil:['arms','fort','inf','nrg','mine'],nat:['arms','farm','fac','fort','inf'],env:['clean','farm','school','homes','lab'],mark:['inf','fac','lab','nrg','mine'],prog:['homes','school','farm','inf','clean'],trad:['farm','homes','inf','fort','school'],civ:['inf','school','homes','farm','clean','lab','fac']};
/* what the current office lets the player do. Returns '' when allowed, or the reason it is not */
M.may=function(k,x){const me=this.S.me,n=this.me;if(!me)return'';if(k==='build'&&x==='compute')return me.office!=='head'?'Head of government required':this.computeState(n);if(k==='build'&&x==='reactor'&&this.reactorState(n))return this.reactorState(n);if(me.office==='head')return'';const pm=n.parties[n.pm],nm=pm.nm,cab=this.cabinet(n);
  if(k==='build'){const ok=BOK[pm.id].concat(me.office==='partner'?BOK[n.parties[me.party].id]:[]);return ok.includes(x)?'':`${nm} will not fund this`}
  if(k==='budget')return me.office==='partner'&&cab.hawk>-.2?'':`${nm} controls the military budget`;
  if(k==='recruit')return this.atWar(n.i)||cab.hawk>-.35?'':`${nm} has frozen recruiting in peacetime`;
  if(k==='war')return this.casus(n.i,x).v>.1&&cab.hawk>0?'':`${n.leader.nm} will not back a war`;
  if(k==='ally'||k==='sanc')return this.want(n.i,x,k==='ally'?'ally':'end').v>(k==='ally'?0:9)||(k==='sanc'&&this.O(n.i,x)<-20)?'':`${n.leader.nm} does not agree`;
  if(k==='emerg')return`Only the head of government can ask for this`;
  if(k==='peace')return this.warsOf(n.i).some(w=>this.endWish(w,n.i)>.42)?'':`${n.leader.nm} wants to fight on`;
  if(k==='research')return'';return''};
M.powers=function(){const me=this.S.me,n=this.me,A=[];const add=(t,w)=>A.push([t,w]);
  add('Command every battle','');add('Move and merge armies','');add('Propose bills',me.office==='head'?'':'Cheaper when the government agrees with you');add('Build '+(me.office==='head'?'anything':D.list(Object.keys(D.BUILD).filter(k=>!this.may('build',k)).map(k=>D.BUILD[k].n.toLowerCase()))),'');add('Set the military budget',this.may('budget'));add('Recruit in peacetime',me.office==='head'?'':this.may('recruit'));add('Declare war',me.office==='head'?'':'Needs the government behind you');add('Sign alliances',me.office==='head'?'':'Needs the government behind you');add('Emergency powers',this.may('emerg'));return A};
M.billCost=function(k,to){const me=this.S.me,n=this.me;if(me.office==='head')return 8;const g=n.parties[n.pm],pr=D.lawPref(g.p,k)+this.circ(n,k)*.5,f=n.laws[k].l;return Math.abs(to-pr)<Math.abs(f-pr)?10:22};
M.myBill=function(k,to){const me=this.S.me,n=this.me,c=this.billCost(k,to),gov=me.office==='head'||c===10||(me.office==='partner');return this.mkBill(n,k,to,me.party,gov)};
M.tick_=function(){const S=this.S;S.me.pc=C(S.me.pc,0,200)};
/* bargaining chips for one party on one bill */
M.chips=function(b,p){const n=this.me,me=this.S.me,o=[];const c=this.bcost(n,'inf')*.55;b.used=b.used||{};const u=b.used[p.i]||(b.used[p.i]={});
  if(!u.lean)o.push({k:'lean',t:'Call in favors',s:`12 influence`,ok:me.pc>=12});if(!u.fund)o.push({k:'fund',t:'Fund their districts',s:D.money(c),ok:n.ec.tre>=c,c});
  const q=p.pri.find(([k,d])=>k!==b.k&&C(n.laws[k].l+d,0,4)!==n.laws[k].l&&!(me.pl||[]).some(z=>z.k===k));if(q&&!u.pledge)o.push({k:'pledge',t:`Promise to ${D.lawSay(q[0],q[1])}`,s:'Within 18 months, or they remember',ok:true,q});return o};
M.chip=function(b,p,c){const me=this.S.me,n=this.me;b.used[p.i][c.k]=1;if(c.k==='lean'){me.pc-=12;b.deals[p.i]=(b.deals[p.i]||0)+.42}if(c.k==='fund'){D.payOnce(n,'campaign',c.c);n.corr=C(n.corr+.012,0,1);b.deals[p.i]=(b.deals[p.i]||0)+.6;p.rel+=6}if(c.k==='pledge'){b.deals[p.i]=(b.deals[p.i]||0)+.75;(me.pl=me.pl||[]).push({p:p.i,k:c.q[0],d:c.q[1],f:n.laws[c.q[0]].l,u:this.S.day+540})}};
/* ---- agenda: five distinct goals per new term ---- */
M.newAgenda=function(){const S=this.S,me=S.me,n=this.me,e=n.ec,r=this.r,o=[],p=n.parties[me.party];
  const A=(k,w,x,v,b,ex)=>o.push([w,{k,x,v,b,...ex}]);
  if(e.un>3.5)A('un',Math.max(.2,(e.un-4)*.5),`Bring unemployment under ${Math.max(3.5,Math.round((e.un-1.8)*2)/2)}%`,Math.max(3.5,Math.round((e.un-1.8)*2)/2),e.un);
  if(e.inf>3.4)A('inf',(e.inf-2)*.5,`Bring inflation under ${Math.max(2.5,Math.round(e.inf*.55*2)/2)}%`,Math.max(2.5,Math.round(e.inf*.55*2)/2),e.inf);
  A('gdp',1,'Grow the economy by 9%',e.gdp*1.09,e.gdp,{R:S.R.filter(x=>x.ctrl===n.i&&x.owner===n.i).map(x=>x.id)});if(n.hap<80)A('hap',1.1,`Lift happiness to ${Math.min(80,Math.round(n.hap+6))}`,Math.min(80,Math.round(n.hap+6)),n.hap);
  if(e.debt/e.gdp>.55)A('debt',e.debt/e.gdp,`Cut debt to ${Math.round(e.debt/e.gdp*85)}% of the economy`,e.debt/e.gdp*.85,e.debt/e.gdp);
  const cl=S.R.filter(x=>x.core===n.i&&x.owner!==n.i);if(cl.length){const x=r.pick(cl);A('land',1.1,`Win back ${x.nm}, by treaty or by force`,1,0,{r:x.id})}
  const tr=this.live().filter(b=>b!==n&&this.P(n.i,b.i).tr).length;if(tr<Math.min(4,this.live().length-1))A('trade',.9,tr?`Hold trade pacts with ${tr+1} nations`:'Sign a trade pact',tr+1,tr);
  const al=this.allies(n.i).length;if(!this.isNeu(n.i)&&al<Math.min(2,this.live().length-1))A('ally',.7,al?'Sign a second alliance':'Sign an alliance',al+1,al);
  const T=n.tech.ind+n.tech.soc+n.tech.mil+n.tech.sig;if(T<=30)A('tech',.8,'Make two breakthroughs',T+2,T);if(n.edu<3.7)A('edu',.5,'Raise the education level by half a point',Math.min(4.2,n.edu+.5),n.edu);
  const q=p.pri.filter(([k,d])=>C(n.laws[k].l+d,0,4)!==n.laws[k].l);if(q.length){const[k,d]=r.pick(q);A('law',1.5,`Get the chamber to ${D.lawSay(k,d)}`,n.laws[k].l+d,n.laws[k].l,{l:k,s:d})}
  if(this.atWar(n.i))A('peace',2,'End the war without losing land',1,0,{c:this.own(n.i).length});
  if(e.prod.n<e.need.n)A('self',.8,'Make as much energy as we use',1,e.prod.n/e.need.n);
  // Draw at least two from the wider policy pool. Only count completed work.
  const classic=o.length,head=me.office==='head';
  if(n.hea<3.45)A('health',.85,'Raise health care by 0.3 points',n.hea+.3,n.hea);
  if(n.hou<3.8)A('homes',.85,'Improve housing by 0.4 points',n.hou+.4,n.hou);
  if(n.safe<68)A('safety',.8,'Raise public safety by 4 points',n.safe+4,n.safe);
  if(n.pol>.6)A('clean',.9,'Cut pollution by 15%',n.pol*.85,n.pol);
  if(e.need.f>0&&e.prod.f<e.need.f*.99)A('food',1,'Grow enough food to meet domestic demand',1,e.prod.f/e.need.f);
  if(n.stab<68)A('stable',.9,'Raise stability by 5 points',n.stab+5,n.stab);
  if(head&&n.appr<72)A('support',.8,'Gain 5 points of public approval',n.appr+5,n.appr);
  if(head){
    const done=n.completed||0,owned=n.program?.owned.length||0;
    A('projects',1.2,'Finish two construction projects',done+2,done);
    if(owned<Object.keys(D.systems).length&&Object.values(D.systems).some(z=>
      !n.program?.owned.includes(z.id)&&(z.host!=='sea'||this.coastal(n.i))&&
      (n.program?.level[z.field]||0)>=z.level-1))
      A('equip',.8,'Acquire a new military system',owned+1,owned);
    const cash=e.tre/Math.max(1,e.gdp);
    if(cash<.08)A('reserve',.85,'Add 1% of current GDP to the treasury',e.tre+e.gdp*.01,e.tre);
  }
  const extra=o.splice(classic),last=new Set((me.goals||[]).map(g=>g.k)),g=[];
  const draw=pool=>{
    const x=r.weighted(pool,z=>z[0]*(last.has(z[1].k)?.4:1));
    pool.splice(pool.indexOf(x),1);g.push(x[1]);
  };
  while(g.length<3&&o.length)draw(o);
  while(g.length<5&&extra.length)draw(extra);
  while(g.length<5&&o.length)draw(o);
  me.goals=g;me.gd=S.day;
};
D.goalHints={
  health:'Increase health spending through the chamber.',
  homes:'Build housing or expand housing policy.',
  safety:'Lower unemployment and unrest to improve safety.',
  clean:'Fund a cleanup or strengthen environmental laws.',
  food:'Expand farms. Imports and stockpiles do not count.',
  stable:'Ease unrest and improve living standards.',
  support:'Address the concerns of your largest voting blocs.',
  projects:'Only finished projects count. Lost construction sites do not.',
  equip:'Buy new equipment under Military · Research.',
  reserve:'Keep a surplus after construction and recruitment.'
};
M.goalP=function(g){const n=this.me,e=n.ec,S=this.S,up=(v)=>C((v-g.b)/(g.v-g.b||1),0,1),dn=v=>C((g.b-v)/(g.b-g.v||1),0,1);switch(g.k){
  case'health':return up(n.hea);
  case'homes':return up(n.hou);
  case'safety':return up(n.safe);
  case'clean':return dn(n.pol);
  case'food':return up(e.prod.f/Math.max(.0001,e.need.f));
  case'stable':return up(n.stab);
  case'support':return up(n.appr);
  case'projects':return up(n.completed||0);
  case'equip':return up(n.program?.owned.length||0);
  case'reserve':return up(e.tre);
  case'un':return dn(e.un);case'inf':return dn(e.inf);case'gdp':return up(this.baseGdp(n,g.R));case'hap':return up(n.hap);case'debt':return dn(e.debt/e.gdp);case'land':return S.R[g.r].owner===n.i?1:0;case'trade':return C(this.pacts(n)/(g.v||1),0,1);case'ally':return C(this.allies(n.i).length/(g.v||1),0,1);case'tech':return up(n.tech.ind+n.tech.soc+n.tech.mil+n.tech.sig);case'edu':return up(n.edu);case'law':return n.laws[g.l].l*g.s>=g.v*g.s?1:0;case'peace':return this.atWar(n.i)?0:this.own(n.i).length>=g.c?1:0;case'self':return C((e.prod.n/e.need.n-g.b)/(1-g.b||1),0,1)}return 0};
M.meMonth=function(){
  const S=this.S,me=S.me,n=this.me,r=this.r,demo=D.GOV[n.gov].demo;if(!n.alive)return;
  {const L=D.legacy(me.leg);if(L.i>(me.lv||0)){me.lv=L.i;this.hist('me',n.i,`The papers call you ${L.n.toLowerCase()}`,{k:1});this.emit('legacy',L.n)}}
  me.pc=C(me.pc+(me.office==='head'?4.2:me.office==='partner'?3.2:2.6)+(n.appr-42)/22+this.allies(n.i).length*.3+(this.L(n,'emerg')>1?1.2:0),0,150);
  for(const g of me.goals)if(!g.dn&&S.day-me.gd>60&&this.goalP(g)>=1)this.keep(g);
  /* campaign season: what is still undone is held against those in power */
  if(demo&&n.camp&&me.cc!==n.nextEl&&me.office!=='strat'){me.cc=n.nextEl;const P=n.parties[me.party];for(const g of me.goals)if(!g.dn)P.pen.push({w:me.goals.length===5?-.036:-.06,d:S.day,h:24,x:`not delivering: ${g.x.charAt(0).toLowerCase()+g.x.slice(1)}`})}
  /* no elections here, but the years still come in terms */
  if(!demo&&S.day-me.gd>=n.term){this.term();this.newAgenda()}
  /* peace pays: each full year without war buys influence and standing */
  if(!this.atWar(n.i)){me.pz=(me.pz||0)+1;if(me.pz%12===0){const l=n.hap>=55?2:1;me.pc=C(me.pc+8,0,150);me.leg+=l;this.emit('toast',`A year at peace: +8 influence, +${l} legacy`)}}else me.pz=0;
  for(const q of(me.pl||[]).slice()){const ok=n.laws[q.k].l*q.d>=(q.f+q.d)*q.d;if(ok||S.day>q.u){me.pl=me.pl.filter(z=>z!==q);const p=n.parties[q.p];if(p){p.rel=C(p.rel+(ok?14:-38),-100,100);if(!ok){n.coh-=12;this.emit('toast',`${p.nm} will remember your broken promise`);this.hist('betray',n.i,`Promise to ${p.nm} broken: ${D.lawSay(q.k,q.d)}`)}else this.emit('toast',`${p.nm}: promise kept`)}}}
  if(me.office==='head'&&demo&&r.chance(.055)&&S.dec.length<2){const b=this.oppLaw(n);if(b){S.dec.push({k:'motion',b});this.emit('decision')}}
  if(S.day>(me.ev||150)&&S.dec.length<1){const L=Object.keys(D.EV).map(k=>[k,D.EV[k].w(this,n)]).filter(x=>x[1]>0&&!((me.seen||{})[x[0]]>S.day));const T=D.sum(L.map(x=>x[1]));if(L.length&&r.chance(C(T*.06,.05,.3))){const k=r.weighted(L,x=>x[1])[0],d={k};if(D.EV[k].set)Object.assign(d,D.EV[k].set(this,n));(me.seen=me.seen||{})[k]=S.day+1300;me.ev=S.day+r.i(3,6)*30;S.dec.push(d);this.emit('decision')}}
  if(this.atWar(n.i)&&S.dec.length<2&&S.day>(me.cv||0)&&r.chance(.1)){const R=S.R.filter(x=>x.ctrl===n.i&&x.owner===n.i&&x.id!==n.cap);if(R.length){me.cv=S.day+300;S.dec.push({k:'convoy',r:r.pick(R).id});this.emit('decision')}}
};
/* ---- choices. w = weight from real conditions, o = options ---- */
const pct=(n,x)=>n.ec.gdp*x/100,bl=(n,k,v)=>{n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
D.EV={
 strike:{w:(s,n)=>C((3-s.L(n,'wage'))*.3+(n.ec.inf-3)*.12+(50-n.blocs.work.s)/30,0,2),t:(s,n,d)=>`Rail workers walk out in ${s.S.R[n.cap].nm}`,x:(s,n)=>`Freight has stopped. ${n.ec.inf>4?`The union wants pay to match prices rising ${n.ec.inf.toFixed(1)}% a year.`:'The union says wages have not moved in three years while company profits have.'} Factories have about a week of parts left.`,o:[
  ['Meet their demands','Workers cheer, costs money, prices creep up',(s,n)=>{n.ec.tre-=pct(n,.25);bl(n,'work',12);bl(n,'biz',-7);s.mod(n,'inf',.5,10,'rail deal')}],
  ['Stand firm','Business approves, output suffers',(s,n)=>{n.ec.shock+=.03;bl(n,'work',-13);bl(n,'biz',8);for(const x of s.regs(n.i))x.unr=C(x.unr+.07,0,1)}],
  ['Send in a mediator','15 influence, a little for everyone',(s,n)=>{s.S.me.pc-=15;n.ec.tre-=pct(n,.1);bl(n,'work',4)},s=>s.S.me.pc>=15]]},
 refugees:{w:(s,n)=>s.S.wars.length&&!s.atWar(n.i)&&s.neigh(n.i).some(b=>s.atWar(b))?1.4:0,set:(s,n)=>({a:s.r.pick(s.neigh(n.i).filter(b=>s.atWar(b)))}),t:(s,n,d)=>`Families from ${s.n(d.a).name} reach the border`,x:(s,n,d)=>`The war in ${s.n(d.a).name} has sent tens of thousands walking toward ${n.name}. Border towns are out of beds and the cameras have arrived.`,o:[
  ['Open the border','New workers later, strain now',(s,n,d)=>{for(const x of s.regs(n.i))x.pop*=1.006;n.hou-=.12;bl(n,'new',14);bl(n,'rural',-7);n.parties.forEach(p=>{if(p.id==='nat')p.mom+=.18});s.mem(d.a,n.i,'aid',14,`${n.name} took in our refugees`,140);n.rep+=5}],
  ['Take a fixed number','Costs some money, few complaints',(s,n,d)=>{n.ec.tre-=pct(n,.12);for(const x of s.regs(n.i))x.pop*=1.002;n.rep+=2;s.mem(d.a,n.i,'aid',5,`${n.name} took some of our refugees`,80)}],
  ['Close the gates','Calms nationalists, remembered abroad',(s,n,d)=>{n.rep-=7;bl(n,'rural',4);bl(n,'youth',-8);s.mem(d.a,n.i,'snub',-14,`${n.name} closed its border to our families`,160)}]]},
 scandal:{w:(s,n)=>n.corr*1.6,t:(s,n)=>`A minister's house was paid for by ${s.r.pick(D.LAST)} Mining`,x:(s,n)=>`The story will run tomorrow. The minister says it was a loan. Nobody in the room believes it.`,o:[
  ['Fire the minister','12 influence, clean hands',(s,n)=>{s.S.me.pc-=12;n.corr-=.04;bl(n,'mid',5)},s=>s.S.me.pc>=12],
  ['Order a full inquiry','Slow and painful, corruption falls',(s,n)=>{n.corr-=.09;n.parties[s.S.me.party].mom-=.14;n.stab-=2}],
  ['Defend the minister','Might blow over. Might not.',(s,n)=>{n.corr+=.04;if(s.r.chance(.5+.1*(s.L(n,'lib')-2))){n.parties[s.S.me.party].mom-=.4;bl(n,'mid',-8);s.emit('toast','The story exploded. Your party is bleeding support.')}else s.emit('toast','The story died by the weekend.')}]]},
 tycoon:{w:(s,n)=>.5+s.L(n,'fdi')*.12,t:(s,n)=>`An investor wants to build in ${s.best(n,'fac')[0]?.r.nm||'the capital'}`,x:(s,n)=>`Three factories and eleven thousand jobs, if the state waives pollution rules at the site and looks away on taxes for a few years.`,o:[
  ['Take the deal','Factories now, dirtier air',(s,n)=>{const b=s.best(n,'fac')[0];if(b)b.r.fac+=1.3;s.mod(n,'pol',.2,96,'the factory deal');n.corr+=.025;bl(n,'work',6);bl(n,'youth',-5)}],
  ['Only if they follow the law','They build smaller',(s,n)=>{const b=s.best(n,'fac')[0];if(b)b.r.fac+=.5;bl(n,'work',2)}],
  ['Turn them away','Greens cheer, jobs go elsewhere',(s,n)=>{bl(n,'youth',6);bl(n,'biz',-8);n.parties.forEach(p=>{if(p.id==='env')p.rel+=10})}]]},
 general:{w:(s,n)=>(n.iss.security||0)*1.4,t:(s,n)=>`The chief of staff asks for a private word`,x:(s,n)=>{const b=s.live().filter(b=>b!==n).sort((a,b)=>s.P(n.i,b.i).t-s.P(n.i,a.i).t)[0];return`"If ${b.name} comes across the border this year, we hold for two weeks." The folder on your desk asks for an emergency rearmament.`},o:[
  ['Approve it','Arms now, a hole in the budget',(s,n)=>{n.ec.tre-=pct(n,.5);n.mil.arms+=9;n.mil.man+=8;bl(n,'vet',12);for(const b of s.neigh(n.i))s.P(n.i,b).t+=5}],
  ['Drill what we have','Cheaper, sharper units',(s,n)=>{n.ec.tre-=pct(n,.12);for(const a of s.S.armies)if(a.n===n.i)a.u.forEach(u=>u.x+=6);bl(n,'vet',5)}],
  ['Send envoys instead','10 influence, lowers tension',(s,n)=>{s.S.me.pc-=10;for(const b of s.neigh(n.i))s.P(n.i,b).t*=.82;bl(n,'vet',-6)},s=>s.S.me.pc>=10]]},
 students:{w:(s,n)=>C((2.6-s.L(n,'edu'))*.3+(48-n.blocs.youth.s)/25+(n.iss.freedom||0),0,2),t:(s,n)=>`Students fill the square in ${s.S.R[n.cap].nm}`,x:(s,n)=>`They are singing, for now. Their list of demands is long: ${s.gripe(n)} is at the top. Police chiefs want orders by nightfall.`,o:[
  ['Go and talk to them','8 influence, youth listen',(s,n)=>{s.S.me.pc-=8;bl(n,'youth',13);bl(n,'retire',-3)},s=>s.S.me.pc>=8],
  ['Let them march','Tires itself out, probably',(s,n)=>{bl(n,'youth',3);if(s.r.chance(.3)){n.stab-=3;s.emit('toast','The march turned into a week of sit-ins.')}}],
  ['Clear the square','Order tonight, anger for years',(s,n)=>{bl(n,'youth',-17);bl(n,'new',-8);bl(n,'retire',6);n.stab+=2;n.parties[s.S.me.party].pen.push({w:-.3,d:s.S.day,h:40,x:'clearing the square'})}]]},
 harvest:{w:(s,n)=>n.ec.prod.f>n.ec.need.f*1.15?.8:0,set:(s,n)=>({a:s.live().filter(b=>b!==n).sort((a,b)=>a.ec.sat.f-b.ec.sat.f)[0].i}),t:()=>'Barns are overflowing',x:(s,n,d)=>`The best harvest in a decade has crashed the price farmers get. Meanwhile ${s.n(d.a).name} is ${s.n(d.a).ec.sat.f<.97?'running short':'buying at a premium'}.`,o:[
  ['Store it','Safe against the next drought',(s,n)=>{n.ec.st.f=5;n.ec.tre-=pct(n,.06)}],['Sell it abroad','Money now',(s,n)=>{n.ec.tre+=pct(n,.22);bl(n,'rural',5)}],
  ['Give it to them','They will remember',(s,n,d)=>{s.mem(d.a,n.i,'aid',20,`${n.adj} grain in ${s.year()}`,150);s.op(d.a,n.i,12);s.n(d.a).ec.st.f+=1.5;n.rep+=4;bl(n,'rural',-4)}]]},
 press:{w:(s,n)=>s.L(n,'lib')*.16+(50-n.appr)/60,t:(s,n)=>`"${n.leader.nm}: Asleep at the Wheel"`,x:(s,n)=>`The country's biggest paper has given its front page to ${s.gripe(n)}. Your staff wants to hit back.`,o:[
  ['Sit for an open interview','Risky, honest',(s,n)=>{if(s.r.chance(C(.35+n.appr/130,.2,.85))){n.parties[s.S.me.party].mom+=.2;s.emit('toast','You were sharp, and people noticed.')}else{n.parties[s.S.me.party].mom-=.16;s.emit('toast','One bad answer is now on every screen.')}}],
  ['Ignore it','It fades',(s,n)=>{bl(n,'mid',-2)}],['Lean on the owners','Quiet, and corrosive',(s,n)=>{n.corr+=.04;n.parties[s.S.me.party].mom+=.06;if(s.L(n,'lib')>2&&s.r.chance(.5)){bl(n,'mid',-9);bl(n,'youth',-9);s.emit('toast','The pressure leaked. Press groups are furious.')}}]]},
 brain:{w:(s,n)=>n.tech.lab>1?.7:.25,t:(s,n)=>`A famous lab is looking for a new home`,x:(s,n)=>`Its founders fell out with their own government. They need money, quiet and a promise not to ask what they built before.`,o:[
  ['Give them a campus','Costs money, research leaps',(s,n)=>{n.ec.tre-=pct(n,.4);n.tech.p+=9;n.tech.lab+=1}],['Offer visas only','Some will come',(s,n)=>{n.tech.p+=3}],['Pass','Save the money',()=>{}]]},
 river:{w:(s,n)=>s.neigh(n.i).some(b=>s.P(n.i,b).t>22&&s.P(n.i,b).t<70)?.7:0,set:(s,n)=>({a:s.r.pick(s.neigh(n.i).filter(b=>s.P(n.i,b).t>22&&s.P(n.i,b).t<70))}),t:(s,n,d)=>`${s.n(d.a).name} starts a dam upstream`,x:(s,n,d)=>`It will light a million ${s.n(d.a).adj} homes and cut the river that feeds your farms by a fifth.`,o:[
  ['Propose to build it together','Costs money, warms relations',(s,n,d)=>{n.ec.tre-=pct(n,.3);s.op(d.a,n.i,14);s.P(n.i,d.a).t*=.7;const b=s.best(n,'nrg')[0];if(b)b.r.nrg+=.4}],
  ['File a complaint at the Council','Slow, proper',(s,n,d)=>{s.op(d.a,n.i,-5);n.rep+=2;for(const x of s.best(n,'farm',2))x.r.farm*=.96}],
  ['Threaten to bomb it','They may stop. They will not forget.',(s,n,d)=>{s.P(n.i,d.a).t+=24;s.mem(d.a,n.i,'threat',-20,`${n.name} threatened our dam`,180);n.pride+=8;bl(n,'vet',6)}]]},
 bank:{w:(s,n)=>(n.ec.bub||0)*1.8,t:()=>'Bankers say this boom will never end',x:(s,n)=>`Lending is at a record. The central bank is nervous and wants cover to step on the brakes before something breaks.`,o:[
  ['Let them brake','Slower growth, no crash',(s,n)=>{n.ec.bub=0;n.ec.shock+=.02;bl(n,'biz',-7)}],['Let it run','More jobs now, more risk',(s,n)=>{n.ec.bub+=.3;s.mod(n,'conf',.05,8,'boom');bl(n,'biz',5)}]]}
};
D.DEC={
 offer:{t:(s,n,d)=>`${s.n(d.a).name} offers ${{trade:'a trade pact',ally:'a defense alliance',nap:'a pact not to attack'}[d.d]}`,x:(s,n,d)=>{const b=s.n(d.a);return`${b.leader.nm} (${D.TRAIT[b.leader.k].n.replace('The ','the ').toLowerCase()}) has sent an envoy. ${{trade:'Cheaper goods and new buyers. Your protected firms will complain.',ally:`If either of you is attacked, the other must fight. ${b.name} is ${s.atWar(b.i)?'already at war':'at peace today'}.`,nap:'Five years in which neither side may strike first without a heavy price in trust.'}[d.d]}`},o:[
  ['Accept','Relations warm',(s,n,d)=>{s.sign(n.i,d.a,d.d);s.op(d.a,n.i,5)}],['Decline politely','They take it badly, a little',(s,n,d)=>s.op(d.a,n.i,-4)]]},
 ultim:{t:(s,n,d)=>`${s.n(d.a).name} demands ${s.S.R[d.r].nm}`,x:(s,n,d)=>{const p=s.P(n.i,d.a).cr,q=s.threat(n.i,d.a);return`You have sixty days. Behind it: ${D.list((p&&p.why)||['old ambitions'])}. Your staff believes their army is ${q>1.5?'much stronger than':q>1.1?'stronger than':q>.85?'about equal to':'weaker than'} yours.`},o:[
  ['Refuse','They may attack',(s,n,d)=>{const c=s.P(n.i,d.a).cr;if(c)c.ans='no';n.pride+=8;n.parties[s.S.me.party].mom+=.08}],
  ['Ask the Council to mediate','10 influence, buys a chance',(s,n,d)=>{s.S.me.pc-=10;const c=s.P(n.i,d.a).cr;if(c)c.ans=s.r.chance(C(.35+n.rep/220,.2,.8))?'med':'no'},s=>s.S.me.pc>=10],
  ['Hand it over','Peace, and a bitter country',(s,n,d)=>{const c=s.P(n.i,d.a).cr;if(c){c.ans='yield';c.end=s.S.day}}]]},
 arms:{t:(s,n,d)=>`${s.n(d.a).name} calls on your alliance`,x:(s,n,d)=>`${s.n(d.foe).name} has attacked. The treaty is clear: you fight beside them, or your signature means nothing.`,o:[
  ['Honor the alliance','You enter the war',(s,n,d)=>{const w=s.S.wars.find(w=>w.id===d.w);if(w)s.join(w,n.i,w.A.includes(d.a)?'A':'B')}],['Break your word','Trust collapses everywhere',(s,n,d)=>{s.breakDeal(n.i,d.a,'ally');for(const b of s.live())if(b!==n)s.op(b.i,n.i,-9)}]]},
 peace:{t:(s,n,d)=>`${s.n(d.a).name} offers terms`,x:(s,n,d)=>{const w=s.S.wars.find(w=>w.id===d.w);if(!w)return'The war is already over.';if(w.world)return 'Sign to end the world war. Every state stays with its current controller. To negotiate returns, decline and open Peace terms.';const sd=w.A.includes(n.i)?'A':'B',c=d.t.cede||[];const mine=c.filter(x=>s.S.R[x[0]].owner===n.i),th=c.filter(x=>s.S.R[x[0]].owner!==n.i);return`${mine.length?`They demand ${D.list(mine.map(x=>s.S.R[x[0]].nm))}${d.t.rep&&d.t.win!==sd?` and ${D.money(d.t.rep)}`:''}.`:th.length?`They will give up ${D.list(th.map(x=>s.S.R[x[0]].nm))}${d.t.rep&&d.t.win===sd?` and pay ${D.money(d.t.rep)}`:''}.`:'Borders go back to where they were before the war.'} The war has lasted ${D.mos(Math.max(1,Math.round(w.days/30)))}. The balance stands ${Math.abs(Math.round(w.ws))} points ${(sd==='A'?w.ws:-w.ws)>=0?'in your favor':'against you'}.`},o:[
  ['Sign','The war ends today',(s,n,d)=>{const w=s.S.wars.find(w=>w.id===d.w);if(w)s.endWar(w,{...d.t,signed:true})}],['Fight on','They may not ask again soon',(s,n,d)=>{n.wear=C(n.wear+3,0,100)}]]},
 motion:{t:(s,n,d)=>`${n.parties[d.b.by].nm} brings a bill`,x:(s,n,d)=>{const b=d.b,L=D.LAWS[b.k],w=s.whip(n,b);return`They want to ${D.lawSay(b.k,b.t-b.f)}: from "${L.lv[b.f]}" to "${L.lv[b.t]}". Your whips count about ${w.yes} in favor. It needs ${w.need}.`},o:[
  ['Whip against it','8 influence',(s,n,d)=>{s.S.me.pc-=8;for(const p of n.parties)if(s.inGov(n,p.i))d.b.deals[p.i]=-.7;s.emit('vote',s.vote(n,d.b))},s=>s.S.me.pc>=8],['Allow a free vote','See what happens',(s,n,d)=>s.emit('vote',s.vote(n,d.b))],
  ['Support it','They owe you one',(s,n,d)=>{for(const p of n.parties)if(s.inGov(n,p.i))d.b.deals[p.i]=.9;n.parties[d.b.by].rel+=16;s.emit('vote',s.vote(n,d.b))}]]},
 skir:{t:(s,n,d)=>`Shots at the border near ${s.S.R[d.r].nm}`,x:(s,n,d)=>`A ${s.n(d.a).adj} patrol is holding two of your posts and digging in. Your local commander can take them back tonight if you give the word.`,o:[
  ['Take command','A short fight for the posts',(s,n,d)=>s.emit('skirmish',d)],['Pull back and protest','Nobody dies, pride hurts',(s,n,d)=>{n.pride-=10;bl(n,'vet',-7);s.P(n.i,d.a).t-=6;n.rep+=2}]]},
 convoy:{t:(s,n,d)=>`A supply convoy is being hunted near ${s.S.R[d.r].nm}`,x:(s,n,d)=>`Twelve trucks of fuel and ammunition are crossing open country. Enemy raiders are closing in from both sides.`,o:[
  ['Escort it yourself','Defend the trucks',(s,n,d)=>s.emit('convoy',d)],['Turn it back','Safe, but the front runs dry',(s,n,d)=>{n.mil.arms=Math.max(0,n.mil.arms-2);for(const a of s.S.armies)if(a.n===n.i)a.mor=C(a.mor-.1,.2,1)}]]}
};
M.decide=function(i){const S=this.S,d=S.dec[0];if(!d)return;S.dec.shift();const E=D.DEC[d.k]||D.EV[d.k],o=E.o[i];if(S.me&&this.me&&!(d.k==='peace'&&!S.wars.some(w=>w.id===d.w))){if(D.EV[d.k])this.hist('me',S.me.n,`${d.tt||E.t(this,this.me,d)}: ${o[0].charAt(0).toLowerCase()+o[0].slice(1)}`);o[2](this,this.me,d)}S.me.pc=C(S.me.pc,0,150)};
/* result of the two small battle types */
M.smallBattle=function(d,win,k){const n=this.me,S=this.S;if(k==='skir'){const p=this.P(n.i,d.a);if(win){n.pride=C(n.pride+12,-80,80);bl(n,'vet',9);p.t=C(p.t+7,0,100);this.mem(d.a,n.i,'inc',-9,`the night at ${S.R[d.r].nm}`,80)}else{n.pride-=14;bl(n,'vet',-8);p.t=C(p.t+4,0,100);this.mem(n.i,d.a,'inc',-10,`the night at ${S.R[d.r].nm}`,80)}
    this.news('inc',[n.i,d.a],win?`${n.adj} Troops Retake Border Posts`:`Border Posts Lost Near ${S.R[d.r].nm}`,[win?`The skirmish near ${S.R[d.r].nm} lasted one night. ${this.n(d.a).name} says its patrol was lost, not routed.`:`A night raid to recover the posts near ${S.R[d.r].nm} failed. Opposition parties want answers.`],{i:2,r:d.r})}
  else{if(win){n.mil.arms+=6;for(const a of S.armies)if(a.n===n.i)a.mor=C(a.mor+.1,.2,1);n.pride+=4}else{n.mil.arms=Math.max(0,n.mil.arms-4);for(const a of S.armies)if(a.n===n.i)a.mor=C(a.mor-.14,.2,1);n.pride-=4}
    this.news('battle',n.i,win?`Convoy Breaks Through Near ${S.R[d.r].nm}`:`Supply Convoy Destroyed Near ${S.R[d.r].nm}`,[win?`Fuel and shells reached the front by morning.`:`The front will run short of shells this month.`],{i:1,r:d.r})}};
/* ---- campaign moves ---- */
M.camp={rally:{t:'Hold a rally',s:'9 influence. Fires up one group of voters',c:9},ads:{t:'Buy airtime',s:'Party funds from donors. Broad, shallow lift',c:5},debate:{t:'Debate the rivals',s:'12 influence. Big swing either way',c:12},attack:{t:'Attack the leader',s:'8 influence. Hurts them, can backfire',c:8}};
M.campaign=function(k,x){const me=this.S.me,n=this.me,p=n.parties[me.party],r=this.r;me.pc-=this.camp[k].c;me.cdn=me.cdn||{};me.cdn[k]=this.S.day+30;
  if(k==='rally'){const b=n.blocs[x];b.v=b.v.map((v,i)=>i===p.i?v+.07*(1-v):v*(1-.07));return`${D.BLOC[x].n} turned out in the thousands.`}
  if(k==='ads'){p.mom+=.07;n.corr+=.006;return'Your face is on every bus.'}
  if(k==='debate'){const q=r.gauss(.12+p.cha*.22,.24);p.mom+=C(q,-.4,.55);return q>.2?'You owned the stage.':q>0?'A solid night.':'You were rattled. Clips are everywhere.'}
  if(k==='attack'){const o=n.parties.filter(z=>z!==p).sort((a,b)=>b.sup-a.sup)[0];if(r.chance(.68)){o.mom-=.2;return`${o.nm} is on the defensive.`}p.mom-=.13;return'It looked petty, and it cost you.'}};
/* ---- things worth your attention ---- */
M.advise=function(){const n=this.me,e=n.ec,S=this.S,o=[],G=e.gdp/12,L=k=>n.laws[k].l;const A=(w,t,s,go)=>o.push({w,t,s,go});
  if(e.sat.f<.96)A(9*(1-e.sat.f)+2,'Food is running short',e.imp.f<.1?'Nobody is selling to you. Sign trade pacts or build farms.':'Build farms or buy more abroad.','build:farm');
  if(e.sat.n<.96)A(7*(1-e.sat.n)+1.8,'Blackouts are slowing factories','Build a power plant or find a seller.','build:nrg');
  if(e.un>7.5)A((e.un-6)*.35,`Unemployment is ${e.un.toFixed(1)}%`,L('corp')>2?'High company taxes are holding hiring back.':'Factories, roads and lower interest rates help.','build:fac');
  if(e.inf>5)A((e.inf-4)*.35,`Prices are rising ${e.inf.toFixed(1)}% a year`,e.sat.f<.97||e.sat.n<.97?'Shortages are driving it.':'The economy is running hot. Spend less or raise taxes.','econ');
  {const rw=this.runway(n);if(!rw.ok&&(e.debt/e.gdp>.6||rw.mo<6)&&-rw.net>e.gdp/12*.01)A(C(-rw.net/(e.gdp/12)*30,1,6),'The budget is in the red',rw.mo<1?`You are short ${D.money(-rw.net)} a month and the treasury is borrowing to cover it.`:`You are short ${D.money(-rw.net)} a month. Cash lasts about ${D.mos(Math.max(1,Math.round(rw.mo)))}.`,'econ:budget')}
  if(!this.atWar(n.i)&&n.pq&&S.day-n.pq<900&&n.mil.bud>3.4)A(1.5,'The war is over. The war budget is not',`The army still gets ${n.mil.bud.toFixed(1)}% of the economy. At 2.5% you would save about ${D.money((n.mil.bud-2.5)/100*G)} a month.`,'army');
  if(e.tre>G*1.2)A(1.3,'Money is sitting idle',`${D.money(e.tre)} in the treasury. Put it to work.`,'build');
  if(n.stab<42)A((45-n.stab)*.14,'The country is fraying',`Stability is ${Math.round(n.stab)}. The cause: ${this.gripe(n)}.`,'gov');
  if(this.division&&!n.civ){const q=this.division(n),risk=this.civilRisk(n);if(q.v>=48)A(1.8+(q.v-48)*.12,risk?'Civil war is possible':'The country is dividing',`${D.cap((q.why[0]?.[0]||'old grudges').toLowerCase())} is the biggest cause. Happier people and a steadier government bring it down.`,'gov:people')}
  if(n.civ)A(5,'The country is at war with itself','Take back the land, or hold on until they offer to talk.','army');
  if(n.sport?.lg&&S.me.office==='head'){const k=D.LVS.find(k=>{const f=n.sport.lg[k]?.fin;return f&&!f.s});if(k)A(1.05,`The ${D.LV[k].title} is this month`,'Play it yourself, or be seen in the stands.','gov:sports')}
  if(n.pol>2.6)A(.9,'The air is getting worse','Stricter rules or a cleanup program would help.','build:clean');
  const w=this.live().filter(b=>b!==n).sort((a,b)=>this.P(n.i,b.i).t-this.P(n.i,a.i).t)[0];if(w&&!this.war(n.i,w.i)&&this.P(n.i,w.i).t>50)A(this.P(n.i,w.i).t/34,`Tension with ${w.name} is high`,this.threat(n.i,w.i)>1.1?'Their army looks stronger than yours.':'Talk to them, or prepare.','nation:'+w.i);
  if(n.nextEl&&n.nextEl-S.day<210){const p=n.parties[S.me.party],rk=n.parties.filter(q=>q.sup>p.sup).length;A(2.6,`Election in ${D.mos(Math.max(1,Math.round((n.nextEl-S.day)/30)))}`,rk?`You are polling ${D.ord(rk+1)} at ${Math.round(p.sup*100)}%.`:`You lead with ${Math.round(p.sup*100)}%.`,'elect')}
  if(S.me.pc>70)A(1.1,`${Math.round(S.me.pc)} influence to spend`,'A bill, a deal or a favor abroad.','laws');
  if(n.coh<38&&n.co.length)A(1.7,'Your coalition is shaky',`${n.parties[n.co[0]].nm} wants to ${D.lawSay(...n.parties[n.co[0]].pri[0])}.`,'laws');
  const tr=this.live().filter(b=>b!==n&&!this.P(n.i,b.i).tr&&!this.war(n.i,b.i)&&this.want(b.i,n.i,'trade').v>.12);if(tr.length)A(1,`${tr[0].name} would sign a trade pact`,'More buyers, cheaper goods.','nation:'+tr[0].i);
  return o.sort((a,b)=>b.w-a.w).slice(0,4)};
/* ---- god mode ---- */
D.GODP={rain:['Good rains','Best harvest in years'],drought:['Drought','Fields crack and prices rise'],quake:['Earthquake','Ruins one region'],storm:['Great storm','Batters a coast'],plague:['Epidemic','Tests every hospital'],riches:['Buried riches','A new deposit appears'],calm:['Calm hearts','Tension and unrest fade'],rage:['Old grudges','Neighbors remember everything'],spark:['Genius','A breakthrough arrives']};
M.god=function(k,r){const S=this.S,x=S.R[r],n=this.n(x.owner);if(k==='rain'){x.wx=1.35;for(const e of this.G.adj[r])S.R[e.r].wx=1.25;n.ec.st.f=5}else if(k==='drought')this.drought(x);else if(k==='quake')this.quake(x);else if(k==='storm')this.storm(x);else if(k==='plague')this.plague(n);else if(k==='riches')this.find_(x);else if(k==='calm'){for(const b of this.live())if(b!==n){const p=this.P(n.i,b.i);p.t*=.5;p.cr=null;this.op(b.i,n.i,14);this.op(n.i,b.i,14)}for(const y of this.own(n.i))y.unr*=.3;n.stab=C(n.stab+10,0,100)}else if(k==='rage'){for(const b of this.neigh(n.i)){const p=this.P(n.i,b);p.t=C(p.t+30,0,100);this.op(b,n.i,-26);this.op(n.i,b,-26)}}else if(k==='spark'){n.tech.p=999;this.research(n)}this.emit('map')};
M.rank=function(){return this.live().map(n=>[n.i,this.score(n.i)]).sort((a,b)=>b[1]-a[1])};
M.newYear=function(){const S=this.S;S.rk={};this.rank().forEach(([i],k)=>S.rk[i]=k+1);for(const n of S.N){n.dis=0;if(n.alive)n.yr=[n.ec.gdp,n.hap]}const L=this.live().slice().sort((a,b)=>b.ec.gdp-a.ec.gdp),pop=D.sum(S.R.map(r=>r.pop));S.yrs=(S.yrs||0)+1;
  const ev=S.hist.filter(h=>h.d>S.day-360&&h.k&&['war','peace','coup','terr','elect','econ'].includes(h.t)).slice(-3);this.news('year',L.map(n=>n.i),`The World in ${this.year(S.day-1)}`,[`${pop.toFixed(0)} million people live under ${L.length} flags. ${L[0].name} has the largest economy, ahead of ${L[1]?L[1].name:'nobody'}.`,ev.length?`The year will be remembered for this: ${ev.map(h=>h.h).join('; ')}.`:'It was a quiet year, and quiet years are underrated.'],{i:1,hist:false});this.emit('year',S.yrs)};
M.score=function(i){const n=this.n(i),L=this.live(),mx=f=>Math.max(...L.map(f));return Math.round(30*n.ec.gdp/mx(b=>b.ec.gdp)+25*n.hap/100+15*this.pow(i)/mx(b=>this.pow(b.i))+15*(n.tech.ind+n.tech.soc+n.tech.mil+n.tech.sig)/Math.max(1,mx(b=>b.tech.ind+b.tech.soc+b.tech.mil+b.tech.sig))+15*n.rep/100)};
})(globalThis.D=globalThis.D||{});
