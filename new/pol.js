/* ==== pol.js ==== */
/* pol: voters, parties, elections, coalitions, the chamber, coups and scandals */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype;
const ab=s=>s.split(' ').filter(w=>!/^(and|of|the)$/i.test(w)).map(w=>w[0]).join('').toUpperCase().slice(0,3);
M.genParties=function(r,person){
  for(const n of this.S.N){const demo=D.GOV[n.gov].demo;
    let ids=n.gov==='pres'?['dem','rep',...r.shuffle(['env','civ','mark']).slice(0,r.i(1,2))]:demo?['prog','mark',...r.shuffle(['nat','env','trad','mil','civ','civ']).filter((x,i,a)=>a.indexOf(x)===i).slice(0,3)]:n.gov==='junta'?['mil',r.pick(['trad','nat']),'civ']:[r.pick(['prog','trad','nat']),r.pick(['mark','civ','env'])];
    ids=[...new Set(ids)];
    n.parties=ids.map((id,i)=>this.mkParty(n,id,i,r,person));this.twoParty(n);
    n.pm=demo?r.weighted(n.parties,p=>p.minor?0:({dem:1,rep:1,prog:1.2,mark:1.2,civ:1,nat:.8,trad:.8,env:.6,mil:.3})[p.id]).i:0;
    const pos=n.parties[n.pm].p;for(const k of D.LAWK){let l=D.lawPref(pos,k)*.45+2*.55+r.gauss(0,.55);if(k==='emerg')l=demo?0:n.gov==='junta'?3:1;if(k==='draft')l-=.5;if(k==='surv'&&demo)l-=.5;if(k==='lib')l+=demo?.6:-1;l=C(Math.round(l),0,4);n.laws[k]={l,e:l,d:-999}}
    const own=this.S.R.filter(x=>x.owner===n.i),sh=f=>D.sum(own.map(f))/Math.max(.1,D.sum(own.map(x=>x.pop))),age=r.r(-.45,.45),mx={work:C(.55+sh(x=>x.fac)*1.1,.6,1.6),rural:C(.55+sh(x=>x.farm)*.6,.6,1.6),biz:C(.6+.45*(n.rich||1),.6,1.7),mid:C(.7+.3*(n.rich||1),.7,1.4),youth:1+age,retire:1-age};
    for(const k in D.BLOC){const b=D.BLOC[k];n.blocs[k]={w:b.w*r.r(.75,1.3)*(mx[k]||1),s:52,v:n.parties.map(()=>1/n.parties.length)}}
    this.norm(n)}
};
M.mkParty=function(n,id,i,r,person){const I=D.IDEO[id],used=n.parties.map(p=>p&&p.nm);let nm=r.pick(I.names);for(let k=0;k<9&&(used.includes(nm)||this.S.N.some(z=>z!==n&&z.parties.some(p=>p.nm===nm)));k++)nm=r.pick(I.names);
  const p={};for(const a of D.AX)p[a]=C(I.p[a]+r.gauss(0,.13),-1,1);
  const pri=D.LAWK.filter(k=>k!=='emerg').map(k=>[k,D.lawPref(p,k)-2]).sort((a,b)=>Math.abs(b[1])+r.f()*.9-Math.abs(a[1])-r.f()*.9).slice(0,3).map(x=>[x[0],x[1]>0?1:-1]);
  return{i,id,nm,sh:ab(nm),c:I.c,p,ld:person(),cha:r.r(-.6,.8),dis:r.r(.65,.95),sup:0,seats:0,mom:0,rel:0,pen:[],pri}};
/* where the laws in force sit on the political map, read back from the books */
M.lawPos=function(n){const o={};for(const a of D.AX){let s=0,w=0;for(const k of D.LAWK){if(k==='emerg')continue;const x=D.LAWS[k].ax[a];if(x){s+=x*(n.laws[k].e-2);w+=Math.abs(x)}}o[a]=C(s/w/2.2,-1,1)}return o};
M.norm=function(n){const t=D.sum(Object.values(n.blocs).map(b=>b.w));for(const k in n.blocs)n.blocs[k].w/=t};
M.inGov=(n,p)=>p===n.pm||n.co.includes(p);
M.conds=function(n){const e=n.ec,L=k=>n.laws[k].e,tr=D.lvl(D.LAWS.tax.rate,L('tax')),cr=D.lvl(D.LAWS.corp.rate,L('corp'));
  return{jobs:C((6.2-e.un)/5,-2.2,1),prices:C((3.6-e.inf)/4.5,-2.6,.5),income:C(((e.pcg??e.grow-.6)-.6)/3.5,-1.8,1.1),wage:(L('wage')-2)*.5,tax:-(tr-.26)*5.5,corp:-(cr-.22)*6,health:(n.hea-2)*.66,edu:(n.edu-2)*.6,house:(n.hou-2)*.68,welf:(L('welfare')-2)*.6,
    free:C((L('lib')-2)*.45-Math.max(0,L('surv')-2)*.4-Math.max(0,L('emerg')-1)*.35,-2.2,1),safe:(n.safe-58)/22,env:(1.9-n.pol)*.6,pride:n.pride<0?n.pride/40:1.25*Math.tanh(n.pride/45),war:-n.wear/38,food:-(1-e.sat.f)*9,power:-(1-e.sat.n)*6,trade:(2-L('trade'))*.3,draft:-Math.max(0,L('draft')-1.5)*.6,army:(n.mil.ready-.85)*1.5+(n.mil.bud-2.2)*.25,immig:(L('immig')-2)*.4}};
M.worries=function(n){const e=n.ec,L=k=>n.laws[k].e,war=this.atWar(n.i);let thr=0,def=0;for(const b of this.live())if(b!==n){const w=this.war(n.i,b.i),ag=w&&w.A[0]===n.i;if(w&&!ag)def=1;thr=Math.max(thr,ag?55:this.P(n.i,b.i).t)}
  return{jobs:C((e.un-5.5)/8,0,1),prices:C((e.inf-3.6)/8,0,1),security:C((thr-38)/70+(war?(def?.35:.12):0)+(52-n.safe)/70,0,1),fatigue:C(n.wear/80,0,1),freedom:C((L('surv')-2.2)/2+(1.6-L('lib'))/2+(L('emerg')-1)/3,0,1),climate:C((n.pol-1.8)/1.5+(n.dis||0)*.07,0,1),pride:C(Math.max(0,n.pride-12)/110+Math.max(0,-n.pride-8)/55,0,.7),services:C((2.1-(n.hea+n.edu+n.hou)/3)/1.3,0,1)}};
/* how each group of people would take a change in one law, once it has fully landed */
M.feel=function(n,k,t){const L=D.LAWS[k],f=n.laws[k].l,d=t-f,c={};if(!d)return[];const R=L.rate;
  if(k==='tax')c.tax=-(R[t]-R[f])*5.5;else if(k==='corp')c.corp=-(R[t]-R[f])*6;else if(k==='wage')c.wage=d*.5;else if(k==='health')c.health=d*.66;else if(k==='edu')c.edu=d*.6;else if(k==='housing')c.house=d*.42;else if(k==='welfare')c.welf=d*.6;else if(k==='trade')c.trade=-d*.3;else if(k==='immig')c.immig=d*.4;else if(k==='green')c.env=d*.16;else if(k==='lib')c.free=d*.45;else if(k==='surv'){c.free=-(Math.max(0,t-2)-Math.max(0,f-2))*.4;c.safe=d*.18}else if(k==='draft')c.draft=-(Math.max(0,t-1.5)-Math.max(0,f-1.5))*.6;else if(k==='emerg')c.free=-(Math.max(0,t-1)-Math.max(0,f-1))*.35;
  const w={};for(const a of D.AX){let z=0;for(const q of D.LAWK)if(q!=='emerg')z+=Math.abs(D.LAWS[q].ax[a]||0);w[a]=k==='emerg'?0:(L.ax[a]||0)*d/z/2.2}
  return Object.keys(n.blocs).map(b=>{const B=D.BLOC[b];let s=0;for(const a of D.AX)s+=15*B.p[a]*w[a];for(const q in c)s+=9.5*(B.c[q]||0)*c[q];return[b,s*.6]}).sort((x,y)=>y[1]-x[1])};
/* what each party is still blamed or thanked for today. The same for every group of voters */
M.pens=function(n){return new Map(n.parties.map(p=>[p,p.pen.map(x=>x.w*Math.pow(.5,(this.S.day-x.d)/30/x.h))]))};
/* every month each bloc looks at its life and leans somewhere */
M.polls=function(n,inst){
  const c=this.conds(n),w=n.iss=this.worries(n),lp=this.lawPos(n),mh=this.mget(n,'hap'),demo=D.GOV[n.gov].demo,tire=C((this.S.day-(n.ten??n.since??0))/360*.022,0,.18);
  const pens=this.pens(n);
  for(const k in n.blocs){const b=n.blocs[k],B=D.BLOC[k];let s=53+mh;for(const a of D.AX)s+=15*B.p[a]*lp[a];/* do these laws sound like us? */for(const q in B.c)s+=9.5*B.c[q]*c[q];s=C(s,3,97);if(inst||b.x===undefined)b.x=D.lerp(53,s,.35);b.x+=(s-b.x)*.014;s=C(52+(s-b.x)*.72+(s-53)*.38,3,97);b.s+=(s-b.s)*(inst?1:.13);
    if(inst||b.m===undefined||b.mp!==n.pm){b.m=b.m===undefined||inst?b.s:(b.s+50)/2;b.mp=n.pm}else b.m+=(b.s-b.m)*.04;const rs=.55*b.s+.45*b.m;
    const u=n.parties.map(p=>{const g=this.inGov(n,p.i);let v=-2.7*D.pdist(B.p,p.p)+p.mom+p.cha*.25-(p.i===n.pm&&demo?tire:0)-(n.gov==='pres'?D.EVEN(p):0);for(const q in w)v+=w[q]*(D.RIDE[q][p.id]||0)*1.35;v+=g?(rs-50)/50*(p.i===n.pm?1.6:.9):(50-rs)/50*.5;for(const x of pens.get(p))v+=x;return Math.exp(v*(n.gov==='pres'?.9:1.55))}),t=D.sum(u);
    u.forEach((x,i)=>{b.v[i]=(b.v[i]??0)+(x/t-(b.v[i]??0))*(inst?1:.16)})}
  let T=0;for(const p of n.parties)p.sup=0;for(const k in n.blocs){const b=n.blocs[k],t=b.w*C(.55+(b.energy||0)+Math.abs(b.s-50)/110+(k==='retire'?.15:k==='youth'?-.12:0),.3,.95);T+=t;b.v.forEach((x,i)=>{if(n.parties[i])n.parties[i].sup+=x*t})}
  for(const p of n.parties)p.sup/=T;n.turn=T;
  n.hap=D.sum(Object.values(n.blocs).map(b=>b.w*b.s));
  let a=0;for(const k in n.blocs){const b=n.blocs[k];let g=0;n.parties.forEach((p,i)=>{if(this.inGov(n,i))g+=b.v[i]});a+=b.w*C(50+(b.s-51)*1.35+20*(g-.42),2,98)}n.appr=Math.max(0,a-this.landmarkPenalty(n));
};
const deal=function(v,total,thr){const q=v.map(x=>x>=thr?x:0),s=v.map(()=>0);if(!D.sum(q))return v.map((x,i)=>i?0:total);for(let k=0;k<total;k++){let b=0,m=-1;for(let i=0;i<q.length;i++){const z=q[i]/(2*s[i]+1);if(z>m){m=z;b=i}}s[b]++}return s};
M.setup=function(n,r){
  n.chamber=C(Math.round(61+this.pop(n.i)*1.1),75,139)|1;const demo=D.GOV[n.gov].demo;
  if(demo){const s=deal(n.parties.map(p=>p.sup),n.chamber,.04);n.parties.forEach((p,i)=>p.seats=s[i]);this.formGov(n,true);n.nextEl=r.i(8,Math.round(n.term/30)-2)*30}
  else{n.parties.forEach((p,i)=>p.seats=0);const m=Math.round(n.chamber*.88);n.parties[0].seats=m;let l=n.chamber-m;n.parties.slice(1).forEach((p,i,a)=>{const z=i===a.length-1?l:Math.ceil(l/a.length);p.seats=z;l-=z});n.pm=0;n.co=[];n.nextEl=0}
  this.newLeader(n,true);n.since=-r.i(60,900);
};
/* Civil office follows the administration. The crown follows the family. */
D.voices={
 hawk:['I will not wait for another border town to fall.','pact','Defense alliances'],
 guardian:['Our promises must survive a change of government.','truce','Ceasefires'],
 merchant:['Every closed port puts another family out of work.','trade','Trade pacts'],
 idealist:['Let the next generation inherit a quieter world.','peace','Peace settlements'],
 planner:['We have counted the cost of every month of delay.','trade','Trade pacts'],
 gambler:['History rarely gives us a second opening.','local','Local withdrawals'],
 reformer:['The voters sent us here to break the deadlock.','peace','Peace settlements'],
 firebrand:['My country has heard enough empty pledges.','pact','Defense alliances']
};
M.executive=function(n){
 const royal=n.gov==='mon',pres=n.gov==='pres';
 if(!royal&&!pres)return null;
 const key=royal?'crown':'vp-'+n.tid+'-'+n.leader.nm;
 if(n.executive?.key===key)return n.executive;
 const r=new D.Rng(this.S.seed+'/'+n.i+'/'+key);
 const surname=r.pick(D.LAST);
 const person=(heir=false)=>({nm:r.pick(D.FIRST)+' '+(royal?surname:r.pick(D.LAST)),
   title:royal?(r.chance(.5)?'King':'Queen'):'Vice President',k:r.pick(Object.keys(D.voices)),
   age:heir?r.i(18,32):royal?r.i(52,74):r.i(39,65)});
 const main=person(),next=person(royal);
 while(next.nm===main.nm)next.nm=r.pick(D.FIRST)+' '+surname;
 if(!royal&&next.k===main.k)next.k=Object.keys(D.voices).find(k=>k!==main.k);
 return n.executive={key,main,next};
};
M.replaceVP=function(n){
 if(n.gov!=='pres'||!this.isMe(n.i)||this.S.me.office!=='head'||this.S.me.pc<10)return false;
 const e=this.executive(n);if(e.changed)return false;
 this.S.me.pc-=10;e.changed=true;[e.main,e.next]=[e.next,e.main];
 this.news('lead',n.i,e.main.nm+' sworn in as vice president',e.next.nm+' leaves the administration.',{r:n.cap});
 return true;
};
M.succeed=function(n){
 const vp=n.gov==='pres'?this.executive(n).main:null;
 n.parties[n.pm].ld=vp?vp.nm:this.person();this.newLeader(n);
 if(vp){
  const {agg,cau,hon,opn,amb}=D.TRAIT[vp.k];
  n.leader.k=vp.k;n.leader.t={agg,cau,hon,opn,amb};delete n.executive;
 }
};
M.executiveMonth=function(n){
 const e=this.executive(n);
 if(!e||this.S.mo%12)return;
 const v=e.main;v.age++;e.next.age++;
 if(n.gov==='mon'&&v.age>=80){
  e.main=e.next;
  const r=new D.Rng(this.S.seed+'inherit'+n.i+this.S.mo);
  e.next={nm:r.pick(D.FIRST)+' '+v.nm.split(' ').at(-1),title:r.chance(.5)?'Queen':'King',age:18,k:r.pick(Object.keys(D.voices))};
  this.news('lead',n.i,e.main.title+' '+e.main.nm+' takes the throne',v.title+' '+v.nm+' abdicates. The elected government remains in office.',{r:n.cap,i:2});
  return;
 }
 if(v.k==='hawk'||v.k==='firebrand')n.pride=C(n.pride+2,-80,80);
 else if(v.k==='merchant'||v.k==='planner')D.payIn(n,'office',n.ec.gdp*.0006);
 else if(v.k==='reformer'||v.k==='idealist')n.coh=C(n.coh+3,0,100);
 else n.stab=C(n.stab+2,0,100);
};
D.officeEffect=k=>['hawk','firebrand'].includes(k)?'+2 pride':['merchant','planner'].includes(k)?'+0.06% of GDP in treasury':['reformer','idealist'].includes(k)?'+3 cohesion':'+2 stability';
M.newLeader=function(n,quiet){const p=n.parties[n.pm],r=quiet?this.r0||this.r:this.r,m={dem:['reformer','idealist','planner','guardian'],rep:['merchant','guardian','hawk','planner'],mil:['hawk','hawk','firebrand','guardian'],nat:['firebrand','guardian','hawk','gambler'],mark:['merchant','planner','merchant','gambler'],prog:['reformer','idealist','firebrand','planner'],env:['idealist','reformer','planner'],trad:['guardian','planner','firebrand'],civ:['planner','reformer','merchant']}[p.id],k=p.fromFloor?.nm===p.ld?p.fromFloor.k:r.pick(m),T=D.TRAIT[k],t={};for(const q of['agg','cau','hon','opn','amb'])t[q]=C(T[q]+r.gauss(0,.08),.03,.97);
  t.agg=C(t.agg*this.S.set.aggr,0,1);n.leader={nm:p.ld,k,t,d:this.S.day,p:p.i}};
/* coalition talks: the two biggest parties each try, the better fit wins */
M.formGov=function(n,quiet){
  if(n.gov==='pres'){const P=n.parties;return this.formPres(n,n.won??P.map((_,i)=>i).sort((a,b)=>P[b].sup-P[a].sup)[0],quiet)}
  const P=n.parties,maj=Math.floor(n.chamber/2)+1,ord=P.slice().sort((a,b)=>b.seats-a.seats),opt=[];
  for(const f of ord.slice(0,2)){if(!f.seats)continue;let s=f.seats,co=[],cost=0;const pool=P.filter(p=>p!==f&&p.seats).sort((a,b)=>(D.pdist(f.p,a.p)-a.seats/n.chamber*.35)-(D.pdist(f.p,b.p)-b.seats/n.chamber*.35));
    for(const p of pool){if(s>=maj)break;const d=D.pdist(f.p,p.p);if(d>.92)continue;co.push(p.i);s+=p.seats;cost+=d}
    opt.push({f,co,s,ok:s>=maj,v:(s>=maj?2:0)-cost*1.1+(f===ord[0]?.75:0)+f.seats/n.chamber})}
  opt.sort((a,b)=>b.v-a.v);const g=opt[0];n.pm=g.f.i;n.co=g.co.slice(0,3);n.maj=g.ok;n.coh=72-n.co.length*5+(g.ok?0:-6);n.since=this.S.day;n.tid++;n.cd.law=this.S.day+60;
  if(!quiet){this.newLeader(n);n.nextEl=this.S.day+n.term}
  return g;
};
M.govName=function(n){const p=n.parties[n.pm];return n.co.length?`${p.nm} coalition`:`${p.nm} government`};
M.election=function(n,why){
  this.twoParty(n);
  const r=this.r,S=this.S,P=n.parties,old={pm:n.pm,co:n.co.slice(),seats:P.map(p=>p.seats),ld:n.leader.nm};
  const count=new D.Rng([S.seed,'parliament',n.i,n.nextEl,n.tid].join('/'));
  let v=P.map(p=>Math.max(.001,p.sup*this.voteFactor(n,p)*(1+C(count.gauss(0,.012),-.025,.025))));const t=D.sum(v);v=v.map(x=>x/t);
  const mine=this.isMe(n.i)?this.myBallot():null,ballot=mine&&mine.p>=0?mine:null;let s,us=null,story=null;
  if(n.gov==='pres'){us=this.tally(n,{ballot});v=us.pop;s=us.seats;n.won=us.win;story=mine&&(ballot?this.ballotStory(n,us,ballot):{p:-1})}
  else{
    if(ballot){const q=v[ballot.p]+.009,z=(1-q)/Math.max(.001,1-v[ballot.p]),before=deal(v,n.chamber,.04);v=v.map((x,i)=>i===ballot.p?q:x*z);story={p:ballot.p,seats:deal(v,n.chamber,.04)[ballot.p]-before[ballot.p]}}
    else if(mine)story={p:-1};
    s=deal(v,n.chamber,.04);
  }
  P.forEach((p,i)=>{p.last=v[i];p.seats=s[i];p.mom=p.mom*.3});
  const g=this.formGov(n),pm=P[n.pm],flip=n.pm!==old.pm,exit=this.exitPoll(n,v);delete n.won;const big=P.slice().sort((a,b)=>b.seats-a.seats)[0];
  if(flip)n.ten=S.day;n.stab+=flip?3:2;n.wear*=.85;n.elog.push({d:S.day,v:v.map(x=>+x.toFixed(3)),s:s.slice(),pm:n.pm,co:n.co.slice()});if(n.elog.length>12)n.elog.shift();
  const top=Object.entries(n.iss).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]>.22).slice(0,2).map(x=>D.ISSUE[x[0]]);
  if(flip){for(const b of this.live())if(b!==n)S.O[b.i][n.i]*=.86;this.mod(n,'conf',pm.id==='mark'?.05:pm.id==='prog'||pm.id==='env'?-.025:pm.id==='mil'?-.04:0,10,'new government')}
  const res={n:n.i,old,v,seats:s,pm:n.pm,co:n.co.slice(),maj:n.maj,flip,turn:C(n.turn*1.05+.08,.4,.93),why,top,us,story,exit};
  this.news('elect',n.i,flip?r.pick([`Opposition Party Wins Historic Election in ${n.name}`,`${pm.nm} Takes Power in ${n.name}`,`${n.name} Votes for Change`]):r.pick([`${pm.nm} Holds On in ${n.name}`,`${n.adj} Voters Return the Government`]),[
    us?`${n.leader.nm} of the ${pm.nm} wins ${us.ev[n.pm]} electoral votes, with ${us.need} needed.${us.house?' Nobody reached a majority, so the House chose.':us.split?' The other side won more votes nationwide but fewer states.':''} ${n.maj?'The same party holds Congress.':'Congress belongs to the other side.'}`:`${pm.nm} will lead ${n.name} after winning ${pm.seats} of ${n.chamber} seats.${big!==pm?` ${big.nm} won more seats but could not find partners.`:''} ${n.co.length?`It governs with ${D.list(n.co.map(i=>P[i].nm))}.`:n.maj?'It holds a majority alone.':'It lacks a majority and must bargain for every vote.'}`,
    top.length?`Voters named ${D.list(top)} as the deciding issue${top.length>1?'s':''}. Turnout was ${Math.round(res.turn*100)}%.`:`Turnout was ${Math.round(res.turn*100)}% in a calm campaign.`,
    flip?`${n.leader.nm} replaces ${old.ld} and is expected to ${this.promise(pm)}.`:`${n.leader.nm} promises to ${this.promise(pm)}.`],{i:flip?3:2,r:n.cap});
  if(flip)this.hist('lead',n.i,`${n.leader.nm} becomes ${D.GOV[n.gov].head.toLowerCase()} of ${n.name}`,{r:n.cap});
  this.closeForum(n);n.camp=0;n.dis=0;
  if(this.isMe(n.i))this.meElection(res);
  this.emit('election',res);return res;
};
M.promise=function(p){return D.list(p.pri.slice(0,2).map(([k,d])=>D.lawSay(k,d)))};
D.lawSay=(k,d)=>({tax:['cut income taxes','raise taxes on high earners'],corp:['cut taxes on firms','make firms pay more'],wage:['ease wage rules','raise the minimum wage'],health:['trim health spending','expand healthcare'],edu:['trim school budgets','invest in schools'],housing:['free up the housing market','build more homes'],welfare:['shrink welfare','strengthen welfare'],trade:['open up trade','protect home industry'],fdi:['keep foreign money out','court foreign investors'],immig:['tighten the border','welcome newcomers'],green:['cut green tape','toughen environmental rules'],lib:['put order first','protect civil liberties'],surv:['rein in surveillance','expand surveillance'],draft:['end the draft','expand the draft'],emerg:['give up emergency powers','take emergency powers']})[k][d>0?1:0];
/* ---- laws in the chamber ---- */
M.circ=function(n,k){const e=n.ec,war=this.atWar(n.i),def=(e.exp-e.rev)*12/Math.max(1,e.gdp),dr=e.debt/Math.max(1,e.gdp),w=n.iss||{},thr=w.security||0;
  switch(k){case'tax':return C(def*9+(dr>1?.35:0),-.6,1)-(e.grow<-1?.35:0);case'corp':return C(def*6,-.5,.8)-(e.un>8?.55:0);case'wage':return e.un>9?-.5:e.inf>6?.3:0;case'health':return n.epi>this.S.day?.9:n.hea<1.4?.4:def>.05?-.35:0;case'edu':return n.edu<1.6?.4:def>.06?-.4:0;case'housing':return n.hou<1.5?.5:0;case'welfare':return e.un>8?.65:def>.05?-.4:0;case'trade':return(e.sat.f<.95||e.sat.n<.95?-.7:0)+(e.bal<-e.gdp*.04?.3:0);case'fdi':return e.conf<.4?.4:0;case'immig':return e.un<3.8?.5:e.un>9?-.6:(n.mig||0)>this.pop(n.i)*.01?-.4:0;case'green':return n.pol>2.3||(n.dis||0)>2?.6:e.grow<-1?-.4:0;case'lib':return thr>.6?-.4:(w.freedom||0)>.4?.4:0;case'surv':return thr>.5?.5:0;case'draft':return war?1.15+(n.wear>55?-.6:0):thr>.5?.5:-.25;case'emerg':return war?1.3:n.epi>this.S.day?.5:-.8}return 0};
M.lean=function(n,b,p){const pr=C(D.lawPref(p.p,b.k)+this.circ(n,b.k)*.55,0,4),gain=Math.abs(b.f-pr)-Math.abs(b.t-pr),g=this.inGov(n,p.i);let s=gain*1.3-.12+(b.deals[p.i]||0)+(b.sun?.3:0)+(b.slow?.18:0);
  if(b.by===p.i)s+=2+(gain<0?gain*.3:0);else if(b.gov)s+=g?p.dis*(p.i===n.pm?1.05:.5*C(n.coh/70,.2,1.3)+(p.rel/100)*.3):-.3+(p.rel/100)*.5;else if(g)s-=.65*p.dis;
  if(b.gov)s+=(n.appr-50)/100*.9;if(!D.GOV[n.gov].demo)s+=b.gov?1.6:-2;return s};
M.whip=function(n,b){const Z=x=>1/(1+Math.exp(-x*4.1));let y=0;const P=n.parties.map(p=>{const s=this.lean(n,b,p),q=Z(s);y+=p.seats*q;return{i:p.i,s,q,yes:Math.round(p.seats*q)}});const sd=Math.sqrt(D.sum(n.parties.map((p,i)=>p.seats*P[i].q*(1-P[i].q))))+n.chamber*.012;const need=Math.floor(n.chamber/2)+1;return{P,yes:Math.round(y),need,odds:C(1/(1+Math.exp(-(y-need+.5)/sd*1.7)),.01,.99)}};
M.mkBill=function(n,k,to,by,gov){return{id:this.S.uid++,k,f:n.laws[k].l,t:to,by,gov:!!gov,deals:{},sun:0,slow:0,d:this.S.day}};
M.vote=function(n,b){
  const R=this.S.R.filter(r=>r.owner===n.i),q=new D.Rng(this.S.seed+':v'+b.id),seats=[];let y=0,no=0,ab=0;
  const ord=n.parties.slice().sort((a,c)=>a.p.econ-c.p.econ);
  for(const p of ord){const s=this.lean(n,b,p);for(let i=0;i<p.seats;i++){const r=R[(i*7+p.i*3)%R.length],rural=r.farm>r.fac*1.6;let x=s+q.gauss(0,.4);const d=Math.sign(b.t-b.f);if(b.k==='trade')x+=rural?.12*d:0;else if(b.k==='green')x-=(rural?.1:r.fac>2?.14:0)*d;else if(b.k==='housing'||b.k==='welfare')x+=(rural?-.08:.1+r.unr*.3)*d;else if(b.k==='draft')x-=r.unr*.3*d;
    const v=this.committedSeat?.(p.i,i)??(x>.05?1:x<-.05?-1:0);if(v>0)y++;else if(v<0)no++;else ab++;seats.push({p:p.i,v})}}
  b.y=y;b.n=no;b.a=ab;b.ok=y>no&&y>=Math.ceil((y+no)/2);b.seats=seats;b.d=this.S.day;
  /* what passes here goes to the Senate, see senate.js */
  const house=b.ok;if(house&&this.senateVote)this.senateVote(n,b);const stopped=house&&!b.ok;
  const done={id:b.id,k:b.k,f:b.f,t:b.t,by:b.by,gov:b.gov,y,n:no,a:ab,ok:b.ok,d:b.d,sun:b.sun,slow:b.slow};if(b.sen){const {v,...t}=b.sen;done.sen=t}if(stopped)b.status=done.status='Stopped in the Senate';n.bills.unshift(done);if(n.bills.length>24)n.bills.length=24;
  const by=n.parties[b.by],L=D.LAWS[b.k],dir=b.t>b.f?1:-1,me=this.isMe(n.i);
  if(b.ok){this.reviewBill(n,done);b.status=done.status;by.mom+=.03;for(const p of n.parties){const pr=D.lawPref(p.p,b.k);const g=Math.abs(b.f-pr)-Math.abs(b.t-pr);if(n.co.includes(p.i))n.coh+=g*5;if(p.i!==b.by)p.rel=C(p.rel+g*(b.gov?4:1),-100,100)}}
  else if(b.gov){n.coh-=stopped?1:3;n.stab-=stopped?.4:1;if(b.by===n.pm)by.mom-=stopped?.02:.05}
  const big=Math.abs(b.t-b.f)>1||['draft','emerg','lib','health','tax'].includes(b.k);
  if(b.ok||big||me)this.news('law',n.i,b.ok?this.r.pick([`${n.name} Votes to ${D.title(D.lawSay(b.k,dir))}`,`${D.title(L.n)} Bill Passes in ${n.name}`]):stopped?`${n.adj} Senate Stops the ${D.title(L.n)} Bill`:this.r.pick([`${D.title(L.n)} Bill Rejected by ${n.adj} Parliament`,`${n.adj} Chamber Blocks ${D.title(L.n)} Reform`]),[`The bill from ${by.nm} would move ${L.n.toLowerCase()} from "${L.lv[b.f]}" to "${L.lv[b.t]}". It ${house?'passed':'failed'}, ${y} to ${no}${ab?` with ${ab} abstaining`:''}.${b.sen?` The Senate voted ${b.sen.y} to ${b.sen.n}${b.sen.ok?'.':b.sen.over?', and was overruled.':' against it.'}`:''}`,b.ok?`Executive review: ${done.status}. Supporters expect this: ${(dir>0?L.up:L.dn)[0].toLowerCase()}. Critics warn: ${(dir>0?L.up:L.dn)[1].toLowerCase()}. It takes about ${D.mos(L.delay*Math.abs(b.t-b.f)*(b.slow?2:1))} to bite.`:`${n.leader.nm} must now decide whether to bargain, amend or drop it.`],{i:me?2:1,r:n.cap,hh:`${n.name}: ${L.n.toLowerCase()} ${b.ok?'moves to '+L.lv[b.t].toLowerCase():'bill fails '+y+' to '+no}`,hist:b.ok||big});
  return b;
};
M.setLaw=function(n,k,to,b){const l=n.laws[k],f=l.l;l.l=to;l.d=this.S.day;if(b&&b.slow)l.e=l.e;if(b&&b.sun)(n.suns=n.suns||[]).push({k,back:f,to,u:this.S.day+720});
  if(k==='draft'&&to>f)this.mod(n,'hap',-1.2*(to-f),8,'draft anger');if(k==='emerg'&&to>1&&!this.atWar(n.i))this.mod(n,'hap',-2,10,'emergency rule')};
/* ---- the political month ---- */
M.politics=function(n){
  this.auditForum(n);
  const S=this.S,r=this.r,e=n.ec,L=k=>n.laws[k].e,demo=D.GOV[n.gov].demo,war=this.atWar(n.i);
  for(const p of n.parties){p.mom*=.93;p.pen=p.pen.filter(x=>Math.abs(x.w*Math.pow(.5,(S.day-x.d)/30/x.h))>.04);p.rel*=.985}
  {const w0=n.iss||{},hard=C(Math.max(w0.jobs||0,w0.prices||0,w0.services||0),0,1);n.pride*=n.pride>0?(war?.975:.93-.03*hard):.965}n.wq=(n.wq||0)*.975;if(!war)n.wear=Math.max(0,n.wear*.94-.3);
  this.polls(n);this.norm(n);
  const st=C(31+.52*n.hap+(demo?2+(L('lib')-2)*1.2:7+L('surv')*2.2-n.corr*12)-n.wear*.14-Math.max(0,e.inf-7)*.9-(n.unr||0)*24-(demo&&!n.maj?3:0)-(L('emerg')>1&&!war?(L('emerg')-1)*2.5:0)+this.mget(n,'stab'),2,97);n.stab=C(n.stab+(st-n.stab)*.085,0,100);
  if(n.suns)n.suns=n.suns.filter(s=>{if(s.u>S.day)return true;if(n.laws[s.k].l===s.to){n.laws[s.k].l=s.back;this.news('law',n.i,`${n.adj} ${D.title(D.LAWS[s.k].n)} Law Expires`,[`The sunset clause ran out and ${D.LAWS[s.k].n.toLowerCase()} returns to "${D.LAWS[s.k].lv[s.back]}".`],{i:1,r:n.cap})}return false});
  /* scandal */
  if(r.chance(.016*n.corr*(.6+.35*L('lib'))*(L('surv')>2.5?1.4:1))){const p=r.weighted(n.parties,p=>this.inGov(n,p.i)?3:.8);p.mom-=.35;p.pen.push({w:-.35,d:S.day,h:20,x:'a scandal'});if(p.i===n.pm){n.stab-=2.5;this.mod(n,'hap',-1.5,5,'scandal')}
    this.news('scandal',n.i,r.pick([`Bribery Files Shake ${p.nm}`,`Secret Accounts Tied to ${p.nm} Leader`,`Leaked Recordings Stun ${n.name}`]),[`Documents published in ${S.R[n.cap].nm} tie senior figures in ${p.nm} to payments from ${r.pick(D.LAST)} ${r.pick(D.FIRM)}.`,`${p.ld} denies it. Rivals are calling for resignations, and polls are already moving.`],{i:2,r:n.cap})}
  if(demo){
    const left=n.nextEl-S.day;
    if(left<=150&&!n.camp){n.camp=1;n.cday=S.day;if(this.isMe(n.i)||r.chance(.5))this.news('elect',n.i,`Campaign Season Opens in ${n.name}`,[`${n.parties.slice().sort((a,b)=>b.sup-a.sup).slice(0,2).map(p=>`${p.nm} polls at ${Math.round(p.sup*100)}%`).join(', ')}. Voters go in ${D.mos(Math.max(1,Math.round(left/30)))}.`],{i:1,r:n.cap,hist:false})}
    if(n.camp&&left>0&&!this.isMe(n.i)){
      const q=this.question(n),op=n.parties.filter(p=>p.i!==n.pm).sort((a,b)=>b.sup-a.sup)[0];
      if(q&&op){
        const want=q.k==='budget'?2.5+n.parties[n.pm].p.hawk*1.5:D.lawPref(n.parties[n.pm].p,q.k);
        this.exchange(n,op.i,q.choices.sort((a,b)=>Math.abs(a.value-want)-Math.abs(b.value-want))[0].d);
      }
    }
    if(n.camp)for(const p of n.parties)p.mom+=r.gauss(0,.07)*(1+p.cha*.4);
    if(left<=0){if(this.isMe(n.i)&&!this.myBallot()&&left>-30){if(!S.dec.some(d=>d.k==='ballot')){S.dec.unshift({k:'ballot'});this.emit('decision')}}else{S.dec=S.dec.filter(d=>d.k!=='ballot'||!this.isMe(n.i));this.election(n)}}
    else if(n.gov!=='pres'&&(n.co.length||!n.maj)){let d=0;for(const i of n.co){const p=n.parties[i];for(const[k,s]of p.pri){const pr=D.lawPref(p.p,k);d+=Math.abs(n.laws[k].l-pr)*.5}}n.coh+=((66-d*3+(n.appr-50)*.25+(n.maj?0:-8))-n.coh)*.05;
      if(n.coh<24&&left>240&&r.chance(.22)){const q=n.co.length?n.parties[r.pick(n.co)]:n.parties[n.pm];this.news('elect',n.i,`Government Falls in ${n.name}`,[`${q.nm} ${n.co.length?'walked out of the coalition':'lost a confidence vote'} after months of quarrels over ${D.list(q.pri.slice(0,2).map(x=>D.LAWS[x[0]].n.toLowerCase()))}.`,`A snap election follows within weeks.`],{i:3,r:n.cap});n.stab-=5;n.nextEl=S.day+60;n.camp=1;n.coh=40}}
    if(n.stab<24&&n.hap<40&&r.chance(.05+(n.parties.some(p=>p.id==='mil')?.04:0)))this.coup(n);
    if(L('emerg')>=3&&L('lib')<1&&!war){n.ero=(n.ero||0)+1;if(n.ero>20){n.ero=0;n.gov='one';n.nextEl=0;n.long=D.GOV.one.f.replace('%',n.name);n.co=[];this.news('coup',n.i,`${n.name} Cancels Elections`,[`After nearly two years of emergency rule in peacetime, ${n.leader.nm} has suspended the vote "until order returns".`,`Democratic neighbors are recalling ambassadors.`],{i:3,r:n.cap});for(const b of this.live())if(b!==n&&D.GOV[b.gov].demo)this.op(b.i,n.i,-18)}}else n.ero=0;
  }else{
    if(n.stab<27&&n.hap<40&&r.chance(.07))this.revolt(n);
    if(L('lib')>2.6){n.ref_=(n.ref_||0)+1;if(n.ref_>22){n.ref_=0;this.toDemo(n,'reform')}}
  }
  if(r.chance(demo?.0022:.004+Math.max(0,-n.pride)*.0004+((S.day-n.leader.d)>3600?.02:0))&&!this.isMe(n.i)){const o=n.leader.nm;this.succeed(n);this.news('lead',n.i,`${o} Steps Down in ${n.name}`,[`${o} is leaving office for health reasons. ${n.leader.nm}, called ${D.TRAIT[n.leader.k].n.replace('The ','the ')} by colleagues, takes over.`,`Foreign ministries are reading old speeches tonight.`],{i:2,r:n.cap})}
};
M.coup=function(n){const S=this.S,o=n.leader.nm;n.gov='junta';n.long=D.GOV.junta.f.replace('%',n.name);let p=n.parties.find(p=>p.id==='mil');if(!p){p=this.mkParty(n,'mil',n.parties.length,this.r,()=>this.person());n.parties.push(p);for(const k in n.blocs)n.blocs[k].v.push(.02)}
  if(p.ld===o){do{p.ld=this.person()}while(p.ld===o);delete p.bn;delete p.fromFloor}
  delete n.patron;delete n.line;delete n.executive;delete n._cab;
  n.pm=p.i;n.co=[];n.parties.forEach(q=>q.seats=0);p.seats=n.chamber;n.maj=true;n.nextEl=0;n.camp=0;n.since=S.day;n.tid++;n.laws.emerg.l=3;n.laws.lib.l=0;n.laws.surv.l=3;n.laws.draft.l=Math.max(2,n.laws.draft.l);this.newLeader(n);n.stab=38;n.ec.shock+=.05;
  for(const b of this.live())if(b!==n&&D.GOV[b.gov].demo)this.op(b.i,n.i,-22);
  this.news('coup',n.i,`Army Seizes Power in ${n.name}`,[`Tanks rolled into ${S.R[n.cap].nm} before dawn. ${o} is under house arrest and ${n.leader.nm} speaks for a new military council.`,`Stability had been crumbling for months over ${this.gripe(n)}. The council has suspended elections and imposed emergency rule.`],{i:3,r:n.cap});if(this.isMe(n.i))this.meOffice('strat','coup')};
M.revolt=function(n){const why=this.gripe(n);n.stab=40;n.ec.shock+=.04;for(const r of this.S.R)if(r.owner===n.i)r.unr*=.5;this.toDemo(n,'revolt',why)};
M.toDemo=function(n,how,why){const S=this.S,o=n.leader.nm;n.gov=this.r.pick(['parl','pres']);n.long=D.GOV[n.gov].f.replace('%',n.name);const have=n.parties.map(p=>p.id);for(const id of this.r.shuffle(['prog','mark','civ','env','nat']).filter(x=>!have.includes(x)).slice(0,Math.max(0,5-have.length))){const p=this.mkParty(n,id,n.parties.length,this.r,()=>this.person());n.parties.push(p)}
  for(const k in n.blocs)n.blocs[k].v=n.parties.map(()=>1/n.parties.length);n.parties[n.pm].pen.push({w:-.9,d:S.day,h:60,x:'the old regime'});n.laws.lib.l=Math.max(2,n.laws.lib.l);n.laws.emerg.l=0;n.laws.surv.l=Math.min(2,n.laws.surv.l);for(let k=0;k<4;k++)this.polls(n,true);
  this.news('coup',n.i,how==='revolt'?`Revolution in ${n.name}`:`${n.name} Holds Its First Free Vote`,[how==='revolt'?`Crowds filled ${S.R[n.cap].nm} for eleven days until the guards put down their shields. ${o} has fled.`:`After years of slow opening, ${n.name} is letting its people choose.`,how==='revolt'?`Anger over ${why} broke a government that once looked permanent. Elections come next.`:`Parties that met in kitchens now have posters on every wall.`],{i:3,r:n.cap});
  this.election(n,how)};
/* ---- what a cabinet wants ---- */
M.cabinet=function(n){const L=[n.pm,...n.co].map(i=>n.parties[i]),t=D.sum(L.map(p=>p.seats+(p.i===n.pm?n.chamber*.2:0)))||1,o={};for(const a of D.AX)o[a]=D.sum(L.map(p=>p.p[a]*(p.seats+(p.i===n.pm?n.chamber*.2:0))))/t;return o};
M.govLaw=function(n){const S=this.S,pos=this.cabinet(n),pri=n.parties[n.pm].pri,c=[],bias=this.leaderPolicy(n);
  for(const k of D.LAWK){const l=n.laws[k];if(S.day-l.d<(k==='emerg'||k==='draft'?90:540))continue;const ideal=C(D.lawPref(pos,k)*.75+.5+this.circ(n,k)*1.1+(bias[k]||0),0,4),x=ideal-l.l;if(Math.abs(x)<.7)continue;const to=l.l+Math.sign(x);c.push([k,to,Math.abs(x)+(pri.some(p=>p[0]===k&&p[1]===Math.sign(x))?.8:0)])}
  if(!c.length)return null;const b=this.r.weighted(c,x=>x[2]**2.2),bill=this.mkBill(n,b[0],b[1],n.pm,true);for(const i of n.co)bill.deals[i]=.15;const w=this.whip(n,bill);if(w.odds<.35&&!this.r.chance(.3))return null;return this.vote(n,bill)};
M.oppLaw=function(n){const c=n.parties.filter(p=>!this.inGov(n,p.i)&&p.seats>n.chamber*.08);if(!c.length)return null;const p=this.r.pick(c),[k,d]=this.r.pick(p.pri),l=n.laws[k].l,to=C(l+d,0,4);if(to===l||this.S.day-n.laws[k].d<360)return null;return this.mkBill(n,k,to,p.i,false)};
})(globalThis.D=globalThis.D||{});
