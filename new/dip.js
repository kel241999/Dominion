/* ==== dip.js ==== */
/* dip: opinions, treaties, ultimatums, the council, fog of war */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype;
const key=(a,b)=>Math.min(a,b)+'_'+Math.max(a,b);
/* ---- the years before the game ---- */
M.genPast=function(r,person){
  const S=this.S,G=this.G,yd=(y,q)=>(y-S.y0)*360+(q??r.i(5,350));
  for(const n of S.N){n.past=[];const how=r.pick(['after a long rebellion','when three river provinces signed a common charter','at the close of a civil war','when its last king gave up the crown','after merchants and farmers forced a constitution']);n.past.push(`Founded in ${n.founded} ${how}.`);this.hist('lead',n.i,`${n.name} is founded ${how}`,{k:1,r:n.cap});this.S.hist[this.S.hist.length-1].d=yd(n.founded)}
  const bord=[];for(const x of S.R)for(const e of G.adj[x.id]){const o=S.R[e.r].owner;if(o!==x.owner&&x.id!==S.N[x.owner].cap)bord.push([x.id,o])}
  const done=new Set(),wars=r.i(3,5);
  for(const[id,l]of r.shuffle(bord)){if(done.size>=wars)break;const x=S.R[id],w=x.owner,k=w+'>'+l;if(done.has(k)||done.has(l+'>'+w)&&r.chance(.6)||x.core!==w)continue;done.add(k);x.core=l;x.yr=0;
    const y=r.i(1972,2024),len=r.i(1,4),nm=r.pick([`the ${x.nm} War`,`the War of ${y-len}`,`the Border War`]),pw=20+(y-1970)*.55;
    const A=S.N[w],B=S.N[l];this.S.hist.push({d:yd(y-len),t:'war',n:[w,l],h:`${D.cap(nm)} begins between ${A.name} and ${B.name}`,r:id,k:1},{d:yd(y),t:'terr',n:[w,l],h:`${A.name} takes ${x.nm} from ${B.name} as ${nm} ends`,r:id,k:1});
    B.mem.push({d:yd(y),a:w,k:'land',w:-pw,x:`${A.name} took ${x.nm} in ${y}`,h:420});A.mem.push({d:yd(y),a:l,k:'war',w:-9,x:`${nm} of ${y-len}`,h:200});
    A.past.push(`Won ${x.nm} from ${B.name} in ${y}.`);B.past.push(`Lost ${x.nm} to ${A.name} in ${y}, and still maps it as its own.`)}
  for(let k=0;k<2;k++){const a=r.i(0,S.N.length-1),b=(a+r.i(1,S.N.length-1))%S.N.length,y=r.i(1995,2028),A=S.N[a],B=S.N[b];if(k){B.mem.push({d:yd(y),a,k:'betray',w:-22,x:`${A.name} broke its pact in ${y}`,h:260});S.hist.push({d:yd(y),t:'betray',n:[a,b],h:`${A.name} walks away from its pact with ${B.name}`,r:-1,k:1});B.past.push(`Left alone in ${y} when ${A.name} broke a pact.`)}
    else{B.mem.push({d:yd(y),a,k:'aid',w:24,x:`${A.name} sent aid after the flood of ${y}`,h:240});S.hist.push({d:yd(y),t:'aid',n:[a,b],h:`${A.name} sends relief to ${B.name} after the great flood`,r:-1,k:1});B.past.push(`Has not forgotten the relief ships ${A.name} sent in ${y}.`)}}
  S.hist.sort((a,b)=>a.d-b.d);
};
M.claims=function(a,b){return this.S.R.filter(x=>x.core===a&&x.owner===b)};
// Only valid within the read-only opinion pass. Crises and battles see fresh values.
function opinionPass(sim,live){
 const claims=sim.S.N.map(()=>new Uint32Array(sim.S.N.length));
 for(const x of sim.S.R)if(claims[x.core]&&x.owner>=0)claims[x.core][x.owner]++;
 const power=[],neighbors=[];
 return {live,claims,pow:i=>power[i]??(power[i]=sim.pow(i)),
   adjacent:(a,b)=>(neighbors[a]??=sim.neigh(a)).includes(b)};
}
M.opT=function(a,b,pass){
  const S=this.S,A=this.n(a),B=this.n(b),p=this.P(a,b),ca=A._cab||(A._cab=this.cabinet(A)),cb=B._cab||(B._cab=this.cabinet(B)),da=D.GOV[A.gov].demo,db=D.GOV[B.gov].demo;
  let v=26-D.pdist(ca,cb)*52+(da&&db?7:da!==db?-9:2);v+=p.tr?12:0;v+=p.al?28:0;v+=p.na>S.day?6:0;v-=Math.min(40,(pass?pass.claims[a][b]:this.claims(a,b).length)*17);v-=(pass?pass.claims[b][a]:this.claims(b,a).length)*5;v-=p.t*.22;
  if(p.sa)v-=34;if(this.war(a,b))v-=95;if(this.isNeu(b))v+=3;v+=this.memOf(a,b)+this.memoryShift(a,b);
  for(const c of pass?.live||this.live())if(c!==A&&c!==B){const x=S.O[a][c.i],y=S.O[b][c.i];if(x<-45&&y<-45)v+=7;else if((x<-45&&this.P(b,c.i).al)||(this.P(a,c.i).al&&y<-55))v-=9}
  const r=pass?pass.pow(b)/Math.max(1,pass.pow(a)):this.pow(b)/Math.max(1,this.pow(a));if(r>1.35&&(pass?pass.adjacent(a,b):this.neigh(a).includes(b)))v-=Math.min(14,(r-1.35)*13);v+=(B.rep-60)*.2;return C(v,-100,100)};
M.genRel=function(r){const S=this.S,pass=opinionPass(this,this.live());
  for(const a of S.N)for(const b of S.N)if(a!==b)S.O[a.i][b.i]=C(this.opT(a.i,b.i,pass)+r.gauss(0,6),-85,85);
  const L=[];for(const a of S.N)for(const b of S.N)if(a.i<b.i){const p=this.P(a.i,b.i),o=(S.O[a.i][b.i]+S.O[b.i][a.i])/2,adj=this.neigh(a.i).includes(b.i);p.t=C((this.claims(a.i,b.i).length+this.claims(b.i,a.i).length)*18+(adj?8:0)-o*.35+r.r(-4,8),2,62);L.push([o,a.i,b.i,adj])}
  L.sort((x,y)=>y[0]-x[0]);L.forEach(([o,a,b,adj],i)=>{const p=this.P(a,b);if(o>4&&(i<5||adj))p.tr=1;if(i<2&&o>18&&p.t<30){p.al=1;S.hist.push({d:-r.i(400,6000),t:'treaty',n:[a,b],h:`${S.N[a].name} and ${S.N[b].name} sign a defense alliance`,r:-1,k:1})}});S.hist.sort((a,b)=>a.d-b.d)};
M.genGoals=function(r){for(const n of this.S.N)this.pickGoal(n,r)};
M.pickGoal=function(n,r){r=r||this.r;const cl=this.S.R.filter(x=>x.core===n.i&&x.owner!==n.i),t=n.leader.t,id=n.parties[n.pm].id,o=[];
  if(cl.length)o.push(['reclaim',.5+t.agg*1.3+(id==='nat'||id==='mil'?.7:0)]);o.push(['wealth',.6+t.opn*.7+(id==='mark'?.9:0)],['bloc',.3+t.hon*.6+t.amb*.4],['arms',.1+t.agg*.9+(id==='mil'?.9:0)],['green',id==='env'?1.8:.1],['order',.3+t.cau*.6+(id==='trad'?.6:0)],['tech',.4+t.amb*.4]);if(n.ec.prod.n<n.ec.need.n)o.push(['energy',.7+t.cau*.4]);
  const k=r.weighted(o,x=>x[1])[0];n.goal={k,r:k==='reclaim'?r.pick(cl).id:-1}};
M.goalText=function(n){const g=n.goal;return g.k==='reclaim'?`Win back ${this.S.R[g.r].nm} from ${this.n(this.S.R[g.r].owner).name}`:D.GOAL[g.k]};
/* ---- fog of war ---- */
/* A field desk issues the same assessment for 90 days. Its source may be
   inexperienced, depleted or shaken. Verification is shared with diplomacy. */
M.fieldReport=function(i,j){
 const n=this.n(i),period=Math.floor(this.S.day/90),check=n.checked?.[j];
 if(check?.period===period)return {...check,risk:0,error:1,verified:true};
 const L=this.looking,forces=L?.forces[i]||this.S.armies.filter(a=>a.n===i&&a.u.length);if(L)L.forces[i]=forces;
 const a=forces[D.hash(this.S.seed+'desk'+i+'/'+j+'/'+period)%forces.length],g=a&&this.officer(a);
 const readiness=a?C(n.mil.ready*a.mor*D.sum(a.u.map(u=>u.h))/a.u.length,0,1):0;
 const risk=C((n.hz?.dirty||0)*.004+.13+.065*(4-(g?D.grade(g):0))+.33*(1-readiness)+
   (g?C((g.l-g.w)*.04,0,.18):.14)-.003*this.sure(i,j)-.04*(n.spy||0)-(n.cia?.08:0),.01,.8);
 const roll=D.hash([this.S.seed,'report',period,i,j].join('/'))/4294967296;
 const error=roll<risk?(roll<risk/2?.56:1.52):1;
 return {period,risk,error,source:g?D.grades[D.grade(g)]+' '+g.nm:'Reserve desk'};
};
M.checkReport=function(n,j){
 if(!this.n(j)?.alive||j===n.i||n.ec.tre<.25)return false;
 const f=this.fieldReport(n.i,j);if(f.verified)return false;
 D.payOnce(n,'intelOps',.25);
 (n.checked??={})[j]={period:f.period,source:f.source,corrected:f.error!==1};
 return true;
};
M.sure=function(i,b){return i===b?100:Math.min(100,(this.n(i).intel[b]||0)+(D.hasSystem(this.n(i),"orbit")?12:0))};
M.est=function(i,b,v,k){
 const field=(k==='pow'||String(k).startsWith('bf'))&&i!==b?this.fieldReport(i,b):null;
 if(field?.verified)return{lo:v,hi:v,mid:v,ok:1};
 if(field)v*=field.error;
 const s=this.sure(i,b);if(s>=92&&(!field||field.error===1))return{lo:v,hi:v,mid:v,ok:1};const e=(1-s/100)*.6,q=D.hash(this.S.seed+k+b+Math.floor(this.S.day/180))/4294967296*2-1,m=v*(1+q*e*.75);return{lo:m*(1-e*.55),hi:m*(1+e*.55),mid:m,ok:0}};
M.threat=function(a,b){return this.est(a,b,this.pow(b),'pow').mid/Math.max(.5,this.pow(a))};
/* ---- one diplomatic month ---- */
M.payMilitaryAid=function(n,i,repeat){
  const b=this.n(i),a=n.i,book=n.militaryAid??={},month=Math.floor(this.S.day/30);
  const entry=book[i]??={},cost=entry.cost||n.ec.gdp*.0035;
  if(!n.alive||!b?.alive||a===i||this.war(a,i)||!(cost>0)||!(n.ec.tre>=cost)||entry.month===month)return false;
  D.payOnce(n,'foreignAid',cost);
  b.mil.arms+=C(cost/Math.max(1,b.ec.gdp)*1200,1,10)*(this.shipping?this.shipping()(a,i):1);
  this.op(i,a,4);
  const pair=this.P(a,i);
  pair.t=Math.max(0,pair.t-6);
  for(const k of ['youth','vet'])n.blocs[k].s=Math.max(0,n.blocs[k].s-3);
  book[i]={month,cost:repeat?cost:0};
  return true;
};
M.renewMilitaryAid=function(n){
  for(const [key,entry] of Object.entries(n.militaryAid||{})){
    if(!entry.cost||entry.month>=Math.floor(this.S.day/30))continue;
    if(!this.payMilitaryAid(n,+key,true)){
      entry.cost=0;
      if(n===this.me)this.emit('toast','Military aid to '+(this.n(+key)?.name||'a former nation')+' stopped');
    }
  }
};
M.dipMonth=function(){
  for(const donor of this.S.N)if(donor.militaryAid)this.renewMilitaryAid(donor);
  const S=this.S,L=this.live(),r=this.r;for(const n of L)n._cab=this.cabinet(n);
  const pass=opinionPass(this,L);
  for(const a of L)for(const b of L)if(a!==b){S.O[a.i][b.i]+=(this.opT(a.i,b.i,pass)-S.O[a.i][b.i])*.075;if(S.wars.length&&this.war(a.i,b.i))S.O[a.i][b.i]=Math.min(S.O[a.i][b.i],-36);
    const t=C(16+S.O[a.i][b.i]*.22+(this.P(a.i,b.i).al?34:0)+a.tech.sig*6.5+(a.spy||0)*9+(this.L(a,'surv')-2)*3-(this.L(b,'lib')<1?6:0),4,97);a.intel[b.i]=C((a.intel[b.i]||15)+(t-(a.intel[b.i]||15))*(a.nationalAI?.12:.06),2,98)}
  /* who borders whom, and who claims what. Only a crisis that ends with land changing hands makes this list stale */
  let near=opinionPass(this,L);
  for(let i=0;i<S.N.length;i++)for(let j=i+1;j<S.N.length;j++){const a=S.N[i],b=S.N[j];if(!a.alive||!b.alive)continue;const p=this.P(i,j);if(this.war(i,j)){p.t=100;continue}
    const adj=near.adjacent(i,j),cl=near.claims[i][j]+near.claims[j][i],o=(S.O[i][j]+S.O[j][i])/2,hw=Math.max(0,a._cab.hawk)+Math.max(0,b._cab.hawk);
    const tT=C(Math.min(34,cl*15)+(adj?7:0)+Math.max(0,-o)*.62+hw*9+(p.sa?14:0)-(p.tr?9:0)-(p.al?32:0)-(p.na>S.day?10:0)-(p.tu>S.day?26:0)-(this.isNeu(i)||this.isNeu(j)?11:0)+(this.mget(a,'tens')+this.mget(b,'tens')),0,96);p.t+=(tT-p.t)*.07;
    if(p.t>34&&adj&&!(p.tu>S.day)&&r.chance((p.t/100)**2*.16*S.set.aggr))this.incident(a,b,p);
    if(p.cr){this.crisisMonth(p,a,b);near=opinionPass(this,L)}}
  for(const n of L){if(n.neu&&n.neu<=S.day){n.neu=0;this.news('treaty',n.i,`${n.name} Ends Its Years of Neutrality`,[`The five-year pledge has run out. Every foreign ministry is asking what ${n.leader.nm} will do with a free hand.`],{i:1,r:n.cap})}n.rep=C(n.rep+(60-n.rep)*.012,0,100);n.ref=(n.ref||0)*.9}
};
M.incident=function(a,b,p){if(this.r.chance(.5))[a,b]=[b,a];const S=this.S,r=this.r,bd=S.R.filter(x=>x.owner===b.i&&this.G.adj[x.id].some(e=>S.R[e.r].owner===a.i)),x=bd.length?r.pick(bd):S.R[b.cap];
  const k=r.pick(['shots','spies','boats','planes','maps']),cool=(a.leader.t.cau+b.leader.t.cau)/2;p.t=C(p.t+(p.t>70?8:6)-cool*4,0,100);this.mem(b.i,a.i,'inc',-6,`the ${S.y0+Math.floor(S.day/360)} incident at ${x.nm}`,40);
  if(this.isMe(b.i)&&p.t>46&&S.dec.length<2&&!(S.me.skir>S.day)){S.me.skir=S.day+420;S.dec.push({k:'skir',a:a.i,r:x.id});this.emit('decision');return}
  const T={shots:[`Shots Fired Near ${x.nm}`,`Patrols from ${a.name} and ${b.name} traded fire for an hour outside ${x.nm}. Each side says the other crossed first.`],spies:[`${b.name} Expels ${a.adj} Diplomats`,`Police in ${S.R[b.cap].nm} say the group photographed rail yards and fuel depots. ${a.name} calls the charge invented.`],boats:[`Fishing Fleets Clash off ${x.nm}`,`Crews from both countries cut nets and rammed hulls over shared waters.`],planes:[`${a.adj} Jets Enter ${b.adj} Airspace`,`Radar crews near ${x.nm} tracked the aircraft for eleven minutes before they turned home.`],maps:[`New ${a.adj} Schoolbook Map Angers ${b.name}`,`The map paints ${x.nm} in ${a.adj} colors. Crowds burned copies outside the embassy.`]}[k];
  this.news('inc',[a.i,b.i],T[0],[T[1],p.t>60?`Relations are close to breaking. ${this.claims(a.i,b.i)[0]||this.claims(b.i,a.i)[0]?'The old dispute over '+(this.claims(a.i,b.i)[0]||this.claims(b.i,a.i)[0]).nm+' hangs over everything.':'Both armies have cancelled leave.'}`:`Diplomats are trying to keep it from growing.`],{i:p.t>60?2:1,r:x.id})};
/* ---- would a nation go to war, and why ---- */
M.reach=function(a,b){const S=this.S,ok=new Set([a,b,...this.allies(a)]);const A=S.R.filter(x=>x.ctrl===a),q=A.map(x=>x.id),seen=new Set(q);while(q.length){const u=q.pop();for(const e of this.G.adj[u]){if(seen.has(e.r)||!ok.has(S.R[e.r].ctrl))continue;if(S.R[e.r].ctrl===b)return true;seen.add(e.r);q.push(e.r)}}return false};
M.casus=function(a,b){
  const S=this.S,A=this.n(a),B=this.n(b),p=this.P(a,b),t=A.leader.t,cab=A._cab||this.cabinet(A),cl=this.claims(a,b),W=[],X=[];
  if(cl.length)W.push(['claim',Math.min(.6,.24+cl.length*.07+(A.goal.k==='reclaim'?.18:0)),`its claim to ${cl[0].nm}`]);
  for(const[c,w,nm]of[['n',['oil','gas','uran'],'energy'],['m',['ore','rare'],'materials'],['f',['grain'],'food']]){const s=1-A.ec.sat[c];if(s>.04){const x=S.R.find(x=>x.owner===b&&w.includes(x.res));if(x)W.push(['need',Math.min(.5,s*3.4),`a shortage of ${nm} that ${x.nm} could end`,x.id])}}
  const o=S.O[a][b];if(o<-25)W.push(['grudge',Math.min(.45,(-o-25)/130),this.grudge(a,b)]);
  const hk=cab.hawk*.28+(t.agg-.45)*.5;if(hk>.02)W.push(['hawk',hk,`${A.leader.nm}'s hard line`]);
  if(A.appr<40)W.push(['home',(40-A.appr)/100*(.4+t.agg),`a government in trouble at home`]);
  if(A.goal.k==='arms'&&t.agg>.5)W.push(['pride',.1,'a new army looking for a purpose']);
  const win=this.odds(a,b),tr=((S.flow[a]||[])[b]||0)/Math.max(1,A.ec.gdp);
  X.push(.1,tr*3.4,(1-win)*(.66+t.cau*.75),A.wear/90,A.ec.debt>A.ec.gdp*1.1?.16:0,D.GOV[A.gov].demo?(D.GOV[B.gov].demo?.3:.13):0,p.na>S.day?.22+t.hon*.45:0,p.tu>S.day?1.3:0,p.al?2:0,this.warsOf(a).length*.45,A.stab<35?.14:0,A.rep<35?-.05:.04,this.isNeu(b)?.22:0,this.isNeu(a)?.8:0,Math.max(0,o-15)/60);
  W.sort((x,y)=>y[1]-x[1]);return{v:(D.sum(W.map(x=>x[1]))*S.set.aggr)-D.sum(X),W,win}};
M.grudge=function(a,b){const m=this.n(a).mem.filter(e=>e.a===b&&e.w<0).sort((x,y)=>this.memW(x)-this.memW(y))[0];if(!m)return'years of bad blood';const q=this.S.N.find(n=>m.x.startsWith(n.name+' '));return(q&&!/^(sanctions|aid|grain)\b/.test(m.x.slice(q.name.length+1))?'anger that ':'anger over ')+m.x};
M.odds=function(a,b){const f=(i,vs)=>this.pow(i)+D.sum(this.allies(i).filter(k=>k!==vs&&!this.war(k,i)).map(k=>this.pow(k)*.42));const x=f(a,b),y=this.est(a,b,(f(b,a)+D.sum(this.partners(b).filter(j=>j!==a&&!this.P(b,j).al).map(j=>this.pow(j)*.75)))*(this.armed(this.n(b))?1.65:1),'odds').mid*1.12,q=Math.pow(x/Math.max(.5,y),1.7);return q/(1+q)};
M.startCrisis=function(a,b,cs){const S=this.S,p=this.P(a,b),A=this.n(a),B=this.n(b);const cl=this.claims(a,b).filter(x=>x.ctrl===b);let x=cl.sort((u,v)=>v.pop-u.pop)[0];if(!x){const z=cs.W.find(w=>w[0]==='need'&&S.R[w[3]]);if(z&&S.R[z[3]].id!==B.cap&&S.R[z[3]].owner===b)x=S.R[z[3]]}
  if(!x){const bd=S.R.filter(x=>x.owner===b&&x.id!==B.cap&&this.G.adj[x.id].some(e=>S.R[e.r].owner===a));x=bd.length?this.r.pick(bd):S.R.find(x=>x.owner===b&&x.id!==B.cap)}if(!x)return;
  p.cr={by:a,on:b,r:x.id,end:S.day+60,why:cs.W.slice(0,3).map(w=>w[2]),ans:null};p.t=C(p.t+18,0,100);
  this.news('crisis',[a,b],this.r.pick([`${A.name} Issues Ultimatum to ${B.name}`,`"Give Back ${x.nm}": ${A.name} Sets a Deadline`]),[`${A.leader.nm} has given ${B.name} sixty days to hand over ${x.nm}. Behind the demand: ${D.list(p.cr.why)}.`,`${B.name} can yield, refuse, or ask the Council to step in. Both armies are moving toward the border.`],{i:3,r:x.id});
  this.garrison(A);if(!this.isMe(b))this.garrison(B);
  if(this.isMe(b)){S.dec.push({k:'ultim',a,r:x.id});this.emit('decision')}};
M.crisisMonth=function(p){const S=this.S,c=p.cr;if(S.day<c.end)return;const a=c.by,b=c.on,A=this.n(a),B=this.n(b),x=S.R[c.r];p.cr=null;if(!A.alive||!B.alive||x.owner!==b)return;
  let ans=c.ans;if(!ans&&!this.isMe(b)){const pw=this.threat(b,a),fear=C((pw-1)*.55,0,1.1)+(this.allies(b).length?-.25:.1);ans=fear*(.4+B.leader.t.cau)>.62+B.leader.t.hon*.3+x.pop/this.pop(b)?'yield':'no'}
  if(ans==='yield'){this.cede(x,a,b);A.pride=C(A.pride+this.glory(A,16),-80,80);B.pride-=30;B.stab-=5;this.mem(b,a,'land',-42,`${A.name} forced the handover of ${x.nm}`,300);this.parPen(B,-.35,`giving up ${x.nm}`,30);p.t=C(p.t-25,0,100);for(const n of this.live())if(n!==A&&n!==B)this.op(n.i,a,-9);A.rep-=12;
    this.news('terr',[a,b],`${B.name} Yields ${x.nm} Without a Fight`,[`Facing a stronger army and few friends, ${B.leader.nm} signed the handover. ${A.adj} troops entered ${x.nm} at noon.`,`The peace was kept, but ${B.adj} schools will teach this day for generations.`],{i:3,r:x.id});return}
  const cs=this.casus(a,b);if(ans!=='med'&&(this.isMe(a)?c.go:cs.v>.28+this.r.r(-.12,.12)))this.declare(a,b,cs.W.length?cs.W.slice(0,3).map(w=>w[2]):c.why,c.r);
  else{A.pride-=10;this.op(b,a,-6);p.t=C(p.t-20,0,100);this.news('crisis',[a,b],ans==='med'?`Council Mediation Cools ${x.nm} Crisis`:`${A.name} Backs Down Over ${x.nm}`,[ans==='med'?`Envoys from neutral capitals spent six weeks in shuttle talks. Troops are pulling back from the border.`:`The deadline passed and nothing happened. Aides say the generals were less sure than the speeches.`,`The claim itself has not gone away.`],{i:2,r:x.id})}};
M.cede=function(x,to,from){x.owner=to;x.ctrl=to;x.yr=0;x.ig=0;x.sg=null;if(x.core!==to)x.unr=C(x.unr+.35,0,1);else x.unr*=.5;this.S.armies.filter(a=>a.r===x.id&&a.n===from).forEach(a=>this.goHome(a));const F=this.n(from);F.queue=F.queue.filter(q=>q.r!==x.id);if(F.cap===x.id){delete x.seat;this.newCap(F)}this.placeSites(F);this.emit('map')};
M.newCap=function(n){const R=this.S.R.filter(r=>r.owner===n.i).sort((a,b)=>b.pop-a.pop);if(!R.length){this.fall(n);return}n.cap=R[0].id;this.hist('terr',n.i,`${n.name} moves its capital to ${R[0].nm}`,{r:n.cap,k:1})};
M.fall=function(n){const S=this.S;n.alive=false;n.fell=S.day;S.armies=S.armies.filter(a=>a.n!==n.i);for(const k in S.P)if(k.split('_').includes(String(n.i)))Object.assign(S.P[k],{tr:0,al:0,na:0,sa:0,cr:null,t:0});this.news('terr',n.i,`${n.name} Ceases to Exist`,[`The last ${n.adj} region has passed to foreign rule. Its flag came down in silence.`,`Exiles are already printing maps.`],{i:3});if(this.isMe(n.i))this.emit('over',{k:'fall'})};
M.parPen=function(n,w,x,h){for(const i of[n.pm,...n.co]){const p=n.parties[i];p.pen.push({w:w*(i===n.pm?1:.55),d:this.S.day,h,x})}};
/* ---- treaties: one scoring function serves both AI and the odds shown to the player ---- */
M.want=function(b,a,k){ /* how much b wants deal k with a, with reasons */
  const S=this.S,B=this.n(b),o=S.O[b][a],p=this.P(a,b),t=B.leader.t,R=[];const add=(v,x)=>{if(Math.abs(v)>.02)R.push([v,x])};
  if(['ally','trade','nap'].includes(k)){
    const profile=this.character(B);
    add((profile.Diplomacy-50)/550,'Diplomatic outlook');
    if(k==='ally')add((profile.Loyalty-50)/600,'Commitment to allies');
    add(this.memoryShift(b,a)/100,'Leadership and national memory');
    if(p.t>50&&k==='nap')add(profile.Judgment/1000,'Avoiding escalation');
  }
  if(k==='trade'){add(o/70,o>=0?'They like you':'They do not trust you');const c=['f','n','m','g'].reduce((s,q)=>s+Math.min(Math.max(0,B.ec.need[q]-B.ec.prod[q]),Math.max(0,this.n(a).ec.prod[q]-this.n(a).ec.need[q]))*D.VAL[q],0)/Math.max(1,B.ec.gdp);add(C(c*9,0,.45),'You sell what they lack');add((t.opn-.5)*.6,t.opn>.5?'Open-minded leader':'Suspicious leader');add(-(this.L(B,'trade')-2)*.18,this.L(B,'trade')>2?'Protectionist laws':'Free-trade laws');add(.06,'Trade pays');if(p.t>50)add(-.35,'Tension is high');if(this.isNeu(a))add(.1,'Neutral ports stay open')}
  if(k==='nap'){add((o+12)/85,o>-12?'Workable relations':'Bad blood');add(C((this.threat(b,a)-.9)*.4,-.2,.4),'Your army worries them');add((t.cau-.4)*.5,'Cautious leader');if(B.goal.k==='reclaim'&&S.R[B.goal.r].owner===a)add(-.55,`They want ${S.R[B.goal.r].nm}`)}
  if(k==='ally'){add((o-42)/55,o>42?'Warm relations':'Not close enough yet');const foe=this.live().filter(n=>n.i!==a&&n.i!==b&&S.O[b][n.i]<-35&&S.O[a][n.i]<-25);add(foe.length*.22,'Shared rivals');{const v=C(this.pow(a)/Math.max(1,this.pow(b))-.8,-.3,.35);add(v,v>0?'Your army would protect them':'Your army is too small to help them')}add((B.goal.k==='bloc'?.2:0),'They want allies');add(-this.allies(b).length*.14,'Already allied');if(this.atWar(a)&&!this.war(a,b))add(-.4,'You are at war');add((this.n(a).rep-60)/90,this.n(a).rep>=60?'You keep your word':'You have broken your word');if(this.isNeu(a)||this.isNeu(b))add(-1.5,this.isNeu(b)?'They are neutral':'You are neutral')}
  if((k==='trade'||k==='nap')&&this.knows(B,this.n(a))&&this.nearPower(this.n(a),B)&&!this.war(a,b))add((.3+.09*this.stock(this.n(a)))*(this.partners(b).length>=2?.35:1),'Regional nuclear influence');
  if(k==='end')add(.2+o/80,'Goodwill');
  return{v:D.sum(R.map(x=>x[0])),R:R.sort((x,y)=>Math.abs(y[0])-Math.abs(x[0])),p:C(1/(1+Math.exp(-D.sum(R.map(x=>x[0]))*5.5)),.02,.98)}};
M.sign=function(a,b,k){const S=this.S,p=this.P(a,b),A=this.n(a),B=this.n(b);
  if(k==='trade'){p.tr=1;this.mem(b,a,'deal',5,'a trade pact',60);this.mem(a,b,'deal',5,'a trade pact',60);this.news('treaty',[a,b],`${A.name} and ${B.name} Sign Trade Pact`,[`Tariffs on most goods between ${A.name} and ${B.name} fall this year. Shipping firms in both countries cheered.`,`The more they trade, the more a future quarrel would cost them.`],{i:this.isMe(a)||this.isMe(b)?2:1,r:B.cap})}
  if(k==='nap'){p.na=S.day+1800;p.t=C(p.t-14,0,100);this.news('treaty',[a,b],`${A.name} and ${B.name} Agree Not to Attack Each Other`,[`The five-year pact was signed in ${S.R[B.cap].nm}. Neither leader smiled for long.`],{i:1,r:B.cap})}
  if(k==='ally'){delete p.drillUntil;p.al=1;p.na=0;p.t=C(p.t-25,0,100);this.mem(b,a,'deal',10,'our alliance',120);this.mem(a,b,'deal',10,'our alliance',120);this.news('treaty',[a,b],`${A.name} and ${B.name} Form Defense Alliance`,[`An attack on one is now an attack on both. ${this.live().filter(n=>n.i!==a&&n.i!==b).sort((x,y)=>S.O[x.i][a]+S.O[x.i][b]-S.O[y.i][a]-S.O[y.i][b])[0]?.name||'Others'} will not be pleased.`],{i:2,r:B.cap})}
  this.emit('map')};
M.breakDeal=function(a,b,k){const p=this.P(a,b),A=this.n(a),B=this.n(b),w=k==='ally'?-34:k==='nap'?-22:-8;if(k==='ally')p.al=0;if(k==='nap')p.na=0;if(k==='trade')p.tr=0;A.rep-=k==='trade'?3:k==='nap'?10:15;this.mem(b,a,'betray',w,`${A.name} broke our ${k==='ally'?'alliance':k==='nap'?'non-aggression pact':'trade pact'} in ${this.year()}`,k==='trade'?40:200);p.t=C(p.t+(k==='trade'?4:12),0,100);
  this.news(k==='trade'?'treaty':'betray',[a,b],k==='trade'?`${A.name} Cancels Trade Pact with ${B.name}`:`${A.name} Breaks ${k==='ally'?'Alliance':'Pact'} with ${B.name}`,[`${B.leader.nm} called it ${k==='trade'?'shortsighted':'a betrayal'}. ${k==='trade'?'Exporters on both sides will feel it first.':'Others will remember it the next time '+A.name+' offers its signature.'}`],{i:k==='trade'?1:3,r:B.cap})};
M.sanction=function(a,b,on){const p=this.P(a,b),A=this.n(a),B=this.n(b);if(on){if(p.sa)return;p.sa=1;p.sb=a;p.tr=0;this.mem(b,a,'sanc',-16,`${A.adj} sanctions`,60);this.news('sanc',[a,b],`${A.name} Imposes Sanctions on ${B.name}`,[`All trade between the two stops this month. ${A.leader.nm} gave one reason: ${this.grudge(a,b).replace(/^anger (that|over) /,'')}.`,`${B.name} will have to find ${B.ec.sat.n<.97?'energy':'buyers'} elsewhere.`],{i:2,r:B.cap})}
  else{if(!p.sa)return;p.sa=0;this.mem(b,a,'deal',6,'sanctions lifted',40);this.news('sanc',[a,b],`Sanctions Lifted Between ${A.name} and ${B.name}`,[`Trucks were lined up at the border before the ink dried.`],{i:1,r:B.cap})}};
M.aid=function(a,b,v){const A=this.n(a),B=this.n(b);D.payOnce(A,'foreignAid',v);D.payIn(B,'aid',v);const k=C(v/B.ec.gdp*1600,4,22);this.mem(b,a,'aid',k,`${A.adj} aid in ${this.year()}`,110);this.op(b,a,k*.6);A.rep=C(A.rep+3,0,100);this.news('aid',[a,b],`${A.name} Sends Aid to ${B.name}`,[`The package is worth ${D.money(v)}. ${B.leader.nm} thanked ${A.name} by name.`],{i:1,r:B.cap})};
D.money=v=>{const a=Math.abs(v),s=v<0?'−':'';if(a<.0005)return'0';return s+(a>=1000?(a/1000).toFixed(a>=1e4?1:2)+'T':a>=100?Math.round(a)+'B':a>=1?a.toFixed(1)+'B':Math.round(a*1000)+'M')};
/* ---- AI foreign office ---- */
M.foreign=function(n){
  const S=this.S,r=this.r,i=n.i,t=n.leader.t,c=[];
  for(const b of this.live()){if(b===n)continue;const j=b.i,p=this.P(i,j),o=S.O[i][j],me=this.isMe(j);if(this.war(i,j))continue;
    const ask=k=>{const w=this.want(i,j,k),z=this.want(j,i,k);return me?w.v>.1?w.v:-1:Math.min(w.v,z.v)};
    if(!p.tr&&!p.sa&&!p.cr){const v=ask('trade');if(v>.08)c.push([.35+v,()=>me?this.offer(i,'trade'):this.sign(i,j,'trade')])}
    if(!p.al&&o>38&&this.allies(i).length<2){const v=ask('ally');if(v>.05)c.push([.3+v+(n.goal.k==='bloc'?.3:0),()=>me?this.offer(i,'ally'):this.sign(i,j,'ally')])}
    if(!p.al&&!(p.na>S.day)&&p.t>18&&p.t<62){const v=ask('nap');if(v>.1)c.push([.15+v*.8,()=>me?this.offer(i,'nap'):this.sign(i,j,'nap')])}
    if(p.al&&o<4)c.push([.5-o/60,()=>this.breakDeal(i,j,'ally')]);
    if(p.tr&&o<-38)c.push([.4-o/120,()=>this.breakDeal(i,j,'trade')]);
    const tr=((S.flow[i]||[])[j]||0)/Math.max(1,n.ec.gdp);
    if(!p.sa&&o<-46&&!(p.tu>S.day)){const v=(-o-40)/70-tr*4+(b.rep<40?.3:0);if(v>.1)c.push([v,()=>this.sanction(i,j,1)])}
    if(p.sa&&p.sb===i&&o>-20)c.push([.6,()=>this.sanction(i,j,0)]);
    if(o>22&&n.ec.tre>n.ec.gdp/12*.8&&(b.stab<38||b.ec.sat.f<.9||S.R.some(x=>x.owner===j&&x.dev>.35)))c.push([.3+t.hon*.4,()=>this.aid(i,j,n.ec.gdp*.0035)]);
    if(!this.partners(i).includes(j)&&p.t>56&&!p.cr&&!(S.me&&me&&S.day<420)&&this.reach(i,j)){const cs=this.casus(i,j);if(cs.v>.4)c.push([cs.v*1.4,()=>this.startCrisis(i,j,cs)])}
  }
  if(!this.isNeu(i)&&!this.atWar(i)&&!this.allies(i).length&&S.day>(n.cd.neu||0)&&t.agg<.55&&n.goal.k!=='reclaim'){const th=Math.max(0,...this.neigh(i).map(j=>this.threat(i,j)*this.P(i,j).t/100));if(th>.42)c.push([.25+th*.4+t.cau*.3,()=>{n.cd.neu=S.day+3600;this.neutral(n,1)}])}
  if(!c.length)return;c.sort((a,b)=>b[0]-a[0]);const x=c[0][0]>.8||r.chance(.6)?c[0]:r.pick(c);x[1]();
};
/* ---- neutrality: a promise to stay out. It buys safety and costs freedom ---- */
M.isNeu=function(i){return(this.n(i).neu||0)>this.S.day};
M.neutral=function(n,on){const S=this.S;if(on){S.compacts=S.compacts?.filter(p=>!p.ids.includes(n.i));n.neu=S.day+1800;for(const b of this.live())if(b!==n){const p=this.P(n.i,b.i);if(p.al){p.al=0;this.mem(b.i,n.i,'deal',-9,`${n.name} left our alliance to stay neutral`,70)}if(!this.war(n.i,b.i))p.t*=.8}n.rep=C(n.rep+4,0,100);this.news('treaty',n.i,`${n.name} Declares Neutrality`,[`${n.leader.nm} says ${n.name} will join no alliance and start no war for five years.`,`Anyone who attacks a neutral country loses the trust of all the others. But nobody has promised to come and help.`],{i:2,r:n.cap})}
  else{n.neu=0;n.rep=C(n.rep-9,0,100);for(const j of this.neigh(n.i)){const p=this.P(n.i,j);p.t=C(p.t+8,0,100)}this.news('betray',n.i,`${n.name} Gives Up Its Neutrality`,[`The pledge was meant to last five years. Neighbors are asking what ${n.leader.nm} is planning.`],{i:2,r:n.cap})}this.emit('map')};
M.offer=function(a,k){const S=this.S;if(S.dec.some(d=>d.k==='offer'&&d.a===a)||(S.me.off||{})[a+k]>S.day)return;(S.me.off=S.me.off||{})[a+k]=S.day+720;S.dec.push({k:'offer',a,d:k});this.emit('decision')};
/* ---- the International Council ---- */
/* A player gets one address at each forum per half-year. Invitations
   follow the calendar, including games saved before summits existed. */
D.venues={assembly:'World Assembly',economic:'Economic Forum'};
D.session=s=>Math.floor(s.S.day/180);
M.delegates=function(n){
 const list=[{id:'leader',nm:D.GOV[n.gov].head+' '+n.leader.nm,grade:0,k:n.leader.k}];
 const second=this.executive(n)?.main;
 if(second)list.push({id:'second',nm:second.title+' '+second.nm,grade:0,k:second.k});
 for(const a of this.S.armies)if(a.n===n.i&&a.u.length&&!a.f){
   const g=this.officer(a);
   list.push({id:g.id,nm:D.grades[D.grade(g)]+' '+g.nm,grade:D.grade(g)});
 }
 return list;
};
M.speechOptions=function(n,b,venue,who){
 if(!n||!b?.alive||b===n||!Object.hasOwn(D.venues,venue))return [];
 const a=n.i,j=b.i,p=this.P(a,j),w=this.war(a,j),out=[],leader=who.id==='leader';
 const add=(id,title,words,effect,odds)=>{
   const voice=D.voices[who.k];
   if(voice&&odds!==undefined&&voice[1]===id)odds=Math.min(.99,odds+.12);
   out.push({id,title,words:(voice?voice[0]:'I speak for those serving under my command.')+' '+words,effect,odds});
 };
 const readiness=(leader?.03:.04+.02*who.grade);
 if(venue==='assembly'){
  if(p.al)add('ally','Stand by an ally','Our word to '+b.name+' holds. We stand together in this chamber and beyond it.','Ally opinion +10, tension −8');
  if(!p.al)add('warn','Name a threat','We ask this assembly to watch the actions of '+b.name+'. Our delegation will brief our partners.','Tension +12, opinion −10. Your allies grow wary of them.');
  if(w&&!w.cf){
   const front=this.S.fights.find(f=>((f.an===a&&f.bn===j)||(f.bn===a&&f.an===j)));
   if(front)add('local','Halt the battle at '+this.S.R[front.r].nm,'Let both forces withdraw from the fighting at '+this.S.R[front.r].nm+' today.','Ends this engagement if accepted. The war continues.',C(.47+this.endWish(w,j)*.3+readiness,.12,.94));
   add('truce','Offer a ceasefire','Let the guns fall silent across every front of '+w.nm+' for six months.','All sides hold their lines if accepted.',C(.32+.5*this.endWish(w,j)+readiness,.08,.95));
  }
  if(w&&this.isMe(a)&&[w.A[0],w.B[0]].includes(a)&&[w.A[0],w.B[0]].includes(j))
   add('peace','Propose peace','We call for an end to '+w.nm+'. Let every delegation recognize the original borders.','Ends the war without concessions if accepted.',C(this.peaceOdds(w,{})+readiness,.03,.98));
  if(!w&&!p.al&&!this.isNeu(a)&&!this.isNeu(j))add('pact','Propose an alliance','We offer '+b.name+' a mutual defense agreement.','Forms a defense alliance if accepted.',C(this.want(j,a,'ally').p+readiness,.02,.97));
 }else{
  if(!w&&!p.tr&&!p.sa)add('trade','Open trade','We invite '+b.name+' to open our markets to one another.','Creates a trade pact if accepted.',C(this.want(j,a,'trade').p+(leader?.09:.02),.02,.98));
  if(!w&&p.tr)add('growth','Back a trading partner','The prosperity of '+b.name+' means jobs at home. We reaffirm our trading partnership.','Partner opinion +8, tension −6');
  if(w)add('pressure','Open peace talks','The cost of '+w.nm+' is rising. We ask the forum to bring both sides to the table.','Adds pressure for peace without stopping combat.');
 }
 add('cool','Ease tensions','Even when we disagree with '+b.name+', our delegations must keep talking.','Tension −7, opinion +5');
 return out;
};
M.address=function(n,j,venue,speaker,topic,line=''){
 const S=this.S,b=this.n(j),session=D.session(this);
 if(!n.alive||n.spoken?.[venue]===session)return false;
 const who=this.delegates(n).find(v=>v.id===speaker);
 if(!who)return false;
 const x=this.speechOptions(n,b,venue,who).find(v=>v.id===topic);
 if(!x)return false;
 const a=n.i,p=this.P(a,j),w=this.war(a,j);
 (n.spoken??={})[venue]=session;
 const accepted=x.odds===undefined||this.r.chance(x.odds);
 let result=x.effect;
 if(!accepted){
   result=b.name+' declined the proposal.';
   if(w)w.press=Math.min(.8,(w.press||0)+.03);
 }else if(topic==='local'){
   const f=S.fights.find(f=>((f.an===a&&f.bn===j)||(f.bn===a&&f.an===j)));
   for(const id of [...f.A,...f.B]){
     const army=this.army(id);if(!army)continue;
     army.f=0;army.mv=null;army.cd=20;
     if(S.R[army.r].ctrl!==army.n)this.goHome(army);
   }
   S.fights=S.fights.filter(z=>z!==f);S.R[f.r].sg=null;result='Both sides ended the engagement. The war continues.';
 }else if(topic==='peace'){this.endWar(w,{signed:true});result='Peace signed. The war is over.'}
 else if(topic==='truce'){if(w.unEnd)return 'Council ceasefire already binding';w.cf=S.day+180;this.holdLines(w);result='Ceasefire accepted through '+this.date(w.cf)+'.'}
 else if(topic==='pact'||topic==='trade'){this.sign(a,j,topic==='pact'?'ally':'trade');result=b.name+' signed the agreement.'}
 else if(topic==='pressure')w.press=Math.min(1,(w.press||0)+.22);
 else{
   const [op,dt]=({ally:[10,-8],warn:[-10,12],growth:[8,-6],cool:[5,-7]})[topic];
   this.op(j,a,op);p.t=C(p.t+dt,0,100);this.mem(j,a,'speech',op*.5,x.title,12);
   if(topic==='warn')for(const i of this.allies(a))if(i!==j)this.op(i,j,-4);
 }
 const words=(line.trim()?line.trim().slice(0,180)+' ':'')+x.words;
 const event={d:S.day,venue,who:who.nm,a,j,title:x.title,words,result};
 (S.addresses??=[]).unshift(event);S.addresses.length=Math.min(S.addresses.length,32);
 this.news('treaty',[a,j],D.venues[venue]+' · '+who.nm,[words,result],{r:b.cap,i:this.isMe(a)?2:1});
 return event;
};
M.summits=function(){
 const live=this.live();if(live.length<2)return;
 if(this.me)this.emit('toast','Summits open · Government › Summits');
 for(const [i,venue] of Object.keys(D.venues).entries()){
   const pool=live.filter(n=>!this.isMe(n.i));
   if(!pool.length)break;
   const n=pool[(D.session(this)+i)%pool.length];
   const b=live.find(b=>b!==n&&this.war(n.i,b.i))||live.find(b=>b!==n&&this.P(n.i,b.i).al)||live.find(b=>b!==n);
   const delegates=this.delegates(n),who=delegates[(D.session(this)+i)%delegates.length];
   const option=this.speechOptions(n,b,venue,who).find(v=>['ally','pressure','growth','cool'].includes(v.id));
   this.address(n,b.i,venue,who.id,option.id);
 }
};
M.council=function(){
  const S=this.S,r=this.r,L=this.live(),c=[];if(L.length<3)return;if(S.council.cur)this.councilEnd();if(S.day%240)return;
  for(const w of S.wars){const a=w.A[0];c.push([1.1+w.days/900,{k:'sanc',on:a,w:w.id}],[.9+w.days/700,{k:'peace',w:w.id,on:a}])}
  for(const k in S.P){const p=S.P[k];if(p.cr)c.push([1.6,{k:'talks',on:p.cr.by,p:k}])}
  const bad=L.filter(n=>n.ec.sat.f<.88||S.R.some(x=>x.owner===n.i&&x.dev>.4)||n.stab<30).sort((a,b)=>a.stab-b.stab)[0];if(bad)c.push([.9,{k:'relief',on:bad.i}]);
  c.push([.55,{k:'trade',on:-1}],[.35+Math.max(0,S.clim.heat)*1.4,{k:'green',on:-1}]);const big=L.slice().sort((a,b)=>this.pow(b.i)-this.pow(a.i))[0];c.push([.4+(this.pow(big.i)/(D.sum(L.map(n=>this.pow(n.i)))/L.length)-1.4)*.6,{k:'arms',on:big.i}]);
  const au=L.find(n=>!D.GOV[n.gov].demo&&this.L(n,'lib')<1);if(au)c.push([.4,{k:'rights',on:au.i}]);
  const pick=r.weighted(c,x=>Math.max(0,x[0])**2)[1],vs=L.map(n=>[n,this.cVote(n,pick)]).sort((a,b)=>b[1]-a[1]).filter(x=>!this.isMe(x[0].i)&&x[0].i!==pick.on);if(!vs.length||vs[0][1]<.05)return;
  pick.by=vs[0][0].i;pick.end=S.day+(S.me?45:1);pick.lob={};pick.me=null;S.council.cur=pick;if(S.me)this.emit('council',pick);else this.councilEnd()};
M.cText=function(q){const S=this.S,on=q.on>=0?this.n(q.on):null,w=q.w&&S.wars.find(x=>x.id===q.w);return{sanc:[`Sanction ${on&&on.name} over ${w?w.nm:'the war'}`,'Members stop trade with the aggressor'],peace:[`Demand a ceasefire in ${w?w.nm:'the war'}`,'Pressure on both sides to stop, peacekeepers on the line'],talks:[`Mediate the crisis started by ${on&&on.name}`,'A chance to stop a war before it starts'],relief:[`Relief fund for ${on&&on.name}`,'Every member pays a little'],trade:['Global trade accord','Two years of easier trade for all'],green:['Clean air compact','Members cut pollution, industry pays'],arms:[`Arms limits aimed at ${on&&on.name}`,'Caps on new divisions for two years'],rights:[`Condemn ${on&&on.name} over civil rights`,'A public rebuke that stings']}[q.k]};
/* the same motion as a headline noun, and what passing it means */
M.cNoun=function(q){const S=this.S,o=q.on>=0?this.n(q.on).name:'',w=q.w&&S.wars.find(x=>x.id===q.w),W=w?'the '+D.title(w.nm.replace(/^the /,'')):'the War';return{sanc:`Sanctions on ${o}`,peace:`Call for a Ceasefire in ${W}`,talks:`Mediation in the ${o} Crisis`,relief:`Relief Fund for ${o}`,trade:'Global Trade Accord',green:'Clean Air Compact',arms:`Arms Limits on ${o}`,rights:`Rebuke of ${o} over Civil Rights`}[q.k]};
M.cAfter=function(q){const o=q.on>=0?this.n(q.on).name:'';return{sanc:`Members who voted yes stop trading with ${o} at once.`,peace:this.S.wars.some(w=>w.id===q.w&&w.world)?'A binding Council ceasefire begins. Peace follows in 90 days.':'Peacekeepers are being readied, and both governments are under pressure to talk.',talks:'Envoys leave tonight and must beat the deadline.',relief:'Everyone who voted yes will share the cost.',trade:'Trade should pick up everywhere for the next two years.',green:'Those who signed will cut pollution, and their factories will grumble.',arms:`${o} may not grow its army beyond today's size for two years.`,rights:'The vote has no teeth, but it will be remembered.'}[q.k]};
M.cVote=function(n,q){const S=this.S,i=n.i,o=q.on>=0?(q.on===i?100:S.O[i][q.on]):0,c=n._cab||this.cabinet(n),L=k=>n.laws[k].e;if(q.on===i&&q.k!=='relief'&&q.k!=='peace')return-1;
  switch(q.k){case'sanc':{const w=S.wars.find(x=>x.id===q.w);if(!w)return 0;return w.B.includes(i)?1:w.A.includes(i)?-1:-o/70-((S.flow[i]||[])[q.on]||0)/Math.max(1,n.ec.gdp)*5+.08+(D.sum(w.B.map(b=>S.O[i][b]))/w.B.length)/120}case'peace':{const w=S.wars.find(x=>x.id===q.w);if(!w)return 0;const side=w.A.includes(i)?1:w.B.includes(i)?-1:0;return side?-(w.ws*side)/55+n.wear/90-.1:.4-c.hawk*.4}case'talks':return .35-c.hawk*.35-(o>40?.25:0);case'relief':return q.on===i?1:o/80+.2+c.econ*-.15;case'trade':return .15+(2-L('trade'))*.25+c.econ*.2-c.hawk*.15;case'green':return c.green*.7+(n.pol-1.6)*.15+(L('green')-2)*.2-.02;case'arms':return-o/90+.1-c.hawk*.4-(this.P(i,q.on).al?.5:0);case'rights':return(D.GOV[n.gov].demo?.25:-.6)-o/110-(this.P(i,q.on).al?.4:0)+(L('lib')-2)*.12}return 0};
M.councilEnd=function(){const S=this.S,q=S.council.cur;if(!q)return;S.council.cur=null;const V=[];for(const n of this.live()){let v=this.cVote(n,q)+(q.lob[n.i]||0);if(n.i===q.by)v=1;if(this.isMe(n.i))v=q.me===null?v:q.me;V.push([n.i,v>.06?1:v<-.06?-1:0])}
  for(const vote of V){
    const n=this.n(vote[0]),a=this.sponsor(n);
    if(a&&n.patron.order==='vote')vote[1]=V.find(v=>v[0]===a.i)[1];
  }
  const y=V.filter(v=>v[1]>0).length,no=V.filter(v=>v[1]<0).length,ok=y>no,T=this.cText(q),noun=this.cNoun(q),after=this.cAfter(q),on=q.on>=0?this.n(q.on):null;S.council.log.unshift({d:S.day,h:T[0],V,ok});if(S.council.log.length>16)S.council.log.length=16;
  if(ok){const w=S.wars.find(x=>x.id===q.w);
    if(q.k==='sanc')for(const[i,v]of V)if(v>0&&i!==q.on&&!this.war(i,q.on)){const p=this.P(i,q.on);if(!p.sa){p.sa=1;p.sb=i;p.tr=0}}
    if(q.k==='peace'&&w){if(w.world&&!w.unEnd){w.unEnd=w.cf=S.day+90;this.holdLines(w)}w.press=(w.press||0)+.35;for(const i of[...w.A,...w.B])this.n(i).wear=C(this.n(i).wear+9,0,100)}
    if(q.k==='talks'&&S.P[q.p].cr){S.P[q.p].cr.ans=this.r.chance(.62)?'med':S.P[q.p].cr.ans}
    if(q.k==='relief'){const v=on.ec.gdp*.011;D.payIn(on,'relief',v);for(const[i,x]of V)if(x>0&&i!==q.on){D.payOnce(this.n(i),'relief',v/Math.max(1,y));this.mem(q.on,i,'aid',7,'the relief vote of '+this.year(),70)}}
    if(q.k==='trade')for(const n of this.live()){this.mod(n,'dem',.012,24,'trade accord')}
    if(q.k==='green')for(const[i,v]of V)if(v>0)this.mod(this.n(i),'pol',-.22,48,'clean air compact');
    if(q.k==='arms')on.cap_=S.day+720;if(q.k==='rights'){on.rep-=10;on.pride-=6;for(const[i,v]of V)if(v>0)this.mem(q.on,i,'vote',-5,'the Council vote of '+this.year(),40)}}
  if(on&&['sanc','arms'].includes(q.k))for(const[i,v]of V)if(v&&i!==q.on)this.mem(q.on,i,'vote',v>0?-7:6,(v>0?'their vote against us in ':'their support in ')+this.year(),50);
  this.news('council',V.map(v=>v[0]),`${q.k==='sanc'&&ok?'International ':''}Council ${ok?'Approves':'Rejects'} ${noun}`,[`${this.n(q.by).name} brought the motion. It ${ok?'passed':'failed'}, ${y} to ${no}${V.length-y-no?` with ${V.length-y-no} abstaining`:''}.`,`In favor: ${D.list(V.filter(v=>v[1]>0).map(v=>this.n(v[0]).name))||'none'}. Against: ${D.list(V.filter(v=>v[1]<0).map(v=>this.n(v[0]).name))||'none'}.`,ok?after:'Nothing changes today, but everyone saw how everyone voted.'],{i:2,r:on?on.cap:-1});this.emit('councilDone',{V,ok,h:T[0]})};
})(globalThis.D=globalThis.D||{});
