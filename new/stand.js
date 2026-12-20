/* ==== stand.js ==== */
/* stand: the last stand. A city defense where the tide never stops, and every third wave you choose a gift */
(function(D){'use strict';
const B=D.Battle.prototype,C=D.clamp;
D.GIFT={
 supply:['Full depots','Supply now, and more the later it is','m',b=>{b.supply[0]+=130+b.wi*12}],
 income:['Second rail line','Supply arrives a third faster from now on','trade',b=>{b.inc[0]+=1.7}],
 res:['Volunteers','Four more reserve units of any kind','people',b=>{b.resv[0]+=4}],
 wall:['Stonemasons','The city recovers 35','home',b=>{b.core.hp=Math.min(b.core.mx,b.core.hp+35)}],
 steel:['Better shells','Everything you own hits 15% harder','arm_',b=>{b.gift.dm*=1.15;for(const u of b.units)if(u.s===0)u.dm*=1.15}],
 plate:['Thicker armor','Everything you own gets 18% more health','def',b=>{b.gift.hp*=1.18;for(const u of b.units)if(u.s===0){u.mx*=1.18;u.hp*=1.18}}],
 eyes:['Long eyes','Everyone sees and shoots 10% farther','eye',b=>{b.gift.rg*=1.1;for(const u of b.units)if(u.s===0)u.rg*=1.1}],
 bomb:['Heavier bombs','Airstrikes hit twice as hard','strike',b=>{b.gift.bomb*=2}],
 clock:['Quick hands','Strikes, smoke and rally return 30% sooner','clock',b=>{b.gift.cd*=.7}],
 pay:['Scrap dealers','Wrecks pay 40% more supply','coin',b=>{b.gift.pay*=1.4}],
 heal:['Field hospital','Every unit on the field is fully repaired','health',b=>{for(const u of b.units)if(u.s===0&&u.hp>0)u.hp=u.mx}],
 vets:['The old guard','Units you place from now on arrive as veterans','star',b=>{b.gift.vx=Math.max(b.gift.vx,70);for(const u of b.ros[0])if(!u.s)u.x=Math.max(u.x,70)}]
};
const ONCE=['vets'];
B.init_last=function(){this.gift={dm:1,hp:1,rg:1,bomb:1,cd:1,pay:1,vx:0,got:[]};this.wv=[this.grow(0),this.grow(1)];this.wi=-1;this.gapW=11;this.next=2.5;this.q=[];this.qt=0;this.tmax=1e9};
/* what comes next: more of them, better trained, and heavier company as the evening goes on */
B.grow=function(i){const r=this.r,q=[],n=Math.round(6+i*1.9+Math.max(0,i-9)*1.3),W={inf:5,rec:i>0?1.5:.4,def:i>2?.8:0,arm:i>2?.7+i*.12:0,sup:i>3?.35:0,med:i>3?.4:0,art:i>5?.4+i*.02:0,air:i>6?.5+i*.04:0},F={inf:.3,rec:.36,def:.46,arm:.48,sup:.6,med:.6,art:.7,air:.5};
  for(let k=0;k<n;k++){const t=r.weighted(D.UK,k=>W[k]||0);q.push([{i:-1,t,x:Math.min(120,i*5),h:1},F[t]])}if(i%5===4)q.splice(q.length>>1,0,[{i:-1,t:'jug',x:0,h:1},.4+i*.03]);return q};
const sw0=B.spawnWave;B.spawnWave=function(){if(!this.c.endless)return sw0.call(this);
  if(this.wi>=0&&(this.wi+1)%3===0&&this.gw!==this.wi){this.gw=this.wi;const L=Object.keys(D.GIFT).filter(k=>!(ONCE.includes(k)&&this.gift.got.includes(k))&&!(k==='wall'&&this.core.hp>88)&&!(k==='heal'&&this.units.filter(u=>u.s===0&&u.hp>0).length<3));this.offer=this.r.shuffle(L).slice(0,3);if(this.c.auto0||this.c.me!==0)this.take(this.r.pick(this.offer));else{this.phase='pick';this.emit('gift',{});return}}
  this.wv.push(this.grow(this.wi+3));sw0.call(this);if(this.wi>0)this.resv[0]++;
  if(this.wi>0&&this.wi%4===0){const k=this.wi%8===0&&this.sky!=='night'?'night':D.skyFor(this.c.terr,this.r);if(k!==this.sky){this.sky=k;this.emit('sky',{n:k,t:{clear:'The sky clears',rain:'It starts to rain',snow:'Snow begins to fall',fog:'Fog rolls in',night:'Night falls',dust:'A dust storm rises'}[k]})}}};
B.take=function(k){if(!D.GIFT[k])return;D.GIFT[k][3](this);this.gift.got.push(k);this.offer=null;if(this.phase==='pick'){this.phase='fight';this.next=.5}this.emit('got',{n:D.GIFT[k][0]})};
const mk0=B.mk;B.mk=function(t,s,x,y,u,f){const e=mk0.call(this,t,s,x,y,u,f),g=this.gift;if(g&&s===0){e.dm*=g.dm;e.mx*=g.hp;e.hp*=g.hp;e.rg*=g.rg}return e};
const fin0=B.finish;B.finish=function(w,why){fin0.call(this,w,this.c.endless?'The city fell at last':why);if(this.c.endless&&this.out)this.out.wave=Math.max(0,this.wi)};
/* the same thirteen formations for everyone, so records can be compared */
D.standArmy=()=>['inf','inf','inf','inf','arm','arm','def','def','rec','art','sup','air','med'].map((t,i)=>({i:'q'+i,t,x:12,h:1}));
D.standBattle=(seed,terr,a,b,A,Bn,o)=>new D.Battle(Object.assign({seed,type:'city',endless:1,terr,me:0,hard:1,big:0,sides:[{name:A,col:a[0],col2:a[1],tech:1,ready:1,mor:1,units:D.standArmy(),res:4},{name:Bn,col:b[0],col2:b[1],tech:1,ready:1,mor:1,units:[],res:0}]},o));
})(globalThis.D=globalThis.D||{});

/* ==== constitutional review and strategic forces ==== */
(function(D){
const M=D.Sim.prototype,C=D.clamp;
D.institution=n=>({parl:'Parliament',mon:'Royal Parliament',pres:'Congress & Supreme Court',junta:'Military Council',one:'Party Assembly'})[n.gov];
D.override=(n,b)=>D.GOV[n.gov].demo&&b.y*3>=n.chamber*2;
/* Seven staggered seats. Reading the bench never advances simulation RNG.
   Decisions are stable while a case is pending on the same bench. */
D.judges=[
 ['Civil libertarian','Protects personal freedom',18,'Order'],
 ['Federalist','Guards state authority',20,'Services'],
 ['Institutionalist','Defers to Congress',-14,''],
 ['Skeptic','Questions sweeping powers',12,''],
 ['Pragmatist','Favors economic flexibility',-18,'Money'],
 ['Diplomat','Defers on foreign policy',-16,'World'],
 ['Originalist','Limits federal taxation',19,'Money']
];
D.bench=(s,n)=>Array.from({length:7},(_,i)=>{
 const term=Math.floor(((s.S.mo||0)+i*24)/168),r=new D.Rng(s.S.seed+'/court/'+n.i+'/'+i+'/'+term);
 const lean=r.i(0,2);
 return {nm:r.pick(D.FIRST)+' '+r.pick(D.LAST),lean,style:D.judges[(D.hash(s.S.seed+'styles'+n.i)+i+term*3)%7],months:168-(((s.S.mo||0)+i*24)%168)};
});
D.challenge=(s,n,b)=>{
 const war=s.atWar(n.i),k=b.k,t=b.t;
 if(n.gov==='pres'){
  if(['tax','corp'].includes(k)&&t===4)return [46,'The highest federal rate faces a property rights challenge.',3];
  if(['health','edu','housing','welfare'].includes(k)&&t===4)return [43,'States dispute federal control of public services.',3];
  if(k==='trade'&&t===4)return [51,'States challenge barriers to commerce.',3];
  if(k==='fdi'&&t===0)return [47,'A blanket ban may deny investors equal treatment.',1];
  if(k==='green'&&t===4)return [41,'States dispute federal environmental mandates.',3];
  if(k==='wage'&&t===4)return [44,'States challenge federal authority over minimum pay.',3];
 }
 if(k==='lib'&&t===0)return [98,'Basic civil liberties must remain protected.',1];
 if(k==='emerg'&&t>=3&&!war)return [95,'Broad emergency rule requires a state of war.',2];
 if(k==='emerg'&&t===4)return [53,'Martial law must be proportionate even in wartime.',3];
 if(k==='surv'&&t>=3)return [t===4?82:42,'Mass surveillance may violate privacy protections.',2];
 if(k==='draft'&&t===4&&!war)return [78,'Total mobilization needs a wartime justification.',3];
 if(k==='immig'&&t===0&&!war)return [48,'A blanket closure may deny due process.',1];
 return null;
};
D.verdict=(s,n,b)=>{
 const issue=D.challenge(s,n,b);
 if(!issue)return null;
 const [risk,why,remedy]=issue,bench=D.bench(s,n);
 const binding=n.gov==='pres'&&(b.k==='lib'||b.k==='emerg'&&!s.atWar(n.i));
 const votes=bench.map(j=>binding||D.hash(j.nm+n.i+b.k+b.t)%100<risk+(!j.style[3]||j.style[3]===D.LAWS[b.k].g?j.style[2]:0)+(1-j.lean)*21-(D.GOV[n.gov].demo?0:24));
 const against=votes.filter(Boolean).length;
 return {k:b.k,t:b.t,why,remedy,against,block:against>=4,votes:bench.map((j,i)=>({nm:j.nm,no:votes[i]}))};
};
D.unconstitutional=(s,n,b)=>!!D.verdict(s,n,b)?.block;
M.rule=function(n,b,standing=false){
 const v=D.verdict(this,n,b);
 if(!v)return null;
 v.day=this.S.day;v.standing=standing;v.leader=n.leader.nm;
 const docket=n.docket??=[];
 docket.unshift(v);if(docket.length>16)docket.pop();
 if(v.block){
   n.coh=C(n.coh-3,0,100);
   if(standing)this.setLaw(n,b.k,v.remedy);
 }
 if(standing)this.news('law',n.i,n.name+' Supreme Court '+(v.block?'overturns ':'upholds ')+D.LAWS[b.k].lv[b.t],
   [v.why,v.against+' of seven justices voted to overturn the law. '+(v.block?'The new standard is '+D.LAWS[b.k].lv[v.remedy]+'.':'The law stands.')],{i:this.isMe(n.i)?2:1,r:n.cap});
 return v;
};
D.reviewKeys=D.LAWK;
M.petition=function(n,k){
 if(!D.reviewKeys.includes(k))return false;
 const b={k,t:n.laws[k].l};
 if(!D.challenge(this,n,b)||n.docket?.some(v=>v.k===k&&v.t===b.t&&this.S.day-v.day<360))return false;
 return this.rule(n,b,true);
};
M.courtMonth=function(n){
 const war=this.atWar(n.i);
 if(n.courtWar&&!war){
   for(const k of ['emerg','draft'])if(D.challenge(this,n,{k,t:n.laws[k].l}))this.rule(n,{k,t:n.laws[k].l},true);
 }
 n.courtWar=war;
};
M.assent=function(n,b,veto){
 if(b.status!=='Pending')return;
 const L=D.LAWS[b.k],over=veto&&D.override(n,b);
 if(veto)n.coh=C(n.coh-4,0,100);
 if(n.laws[b.k].l!==b.f)b.status='Superseded';
 else if(veto&&!over)b.status='Vetoed';
 else if((b.ruling=this.rule(n,b))?.block)b.status='Struck down';
 else {this.setLaw(n,b.k,b.t,b);b.status=over?'Overridden':'Signed'}
 b.ok=['Signed','Overridden'].includes(b.status);
 const reason=b.ruling?b.ruling.against+' of 7 justices voted against the measure. '+b.ruling.why:b.status==='Overridden'?'Two thirds of the chamber backed the bill despite the veto.':'';
 this.news('law',n.i,n.name+' · '+L.n+' · '+b.status,[L.lv[b.f]+' → '+L.lv[b.t]+'. '+(b.ok?'The change takes effect.':'The law is unchanged.')+' '+reason],{i:this.isMe(n.i)?2:1,r:n.cap});
 return b.status
};
M.reviewBill=function(n,b){
 b.status='Pending';
 if(this.isMe(n.i)&&this.S.me.office==='head')return;
 const ideal=D.lawPref(n.parties[n.pm].p,b.k);
 this.assent(n,b,!b.gov&&!D.override(n,b)&&Math.abs(ideal-b.t)>Math.abs(ideal-b.f)+.4);
};
M.pactOf=function(i){return (this.S.compacts||[]).find(p=>p.ids.includes(i))};
M.partners=function(i){return this.pactOf(i)?.ids.filter(j=>j!==i&&this.n(j).alive)||[]};
M.formPacts=function(){
 const ns=this.live(),avg=f=>D.sum(ns.map(f))/ns.length,g=avg(n=>n.ec.gdp),m=avg(n=>this.pow(n.i));
 const pool=ns.filter(n=>!this.isNeu(n.i)&&n.ec.gdp/g+this.pow(n.i)/m>=1.65).map(n=>n.i);
 const dist=(i,j)=>{const a=this.G.land[this.n(i).cap],b=this.G.land[this.n(j).cap];return Math.hypot(a.x-b.x,a.y-b.y)};
 const groups=[];
 for(const a of pool)for(const b of pool)if(b>a)for(const c of pool)if(c>b){
  const pairs=[[a,b],[a,c],[b,c]];
  if(pairs.some(([i,j])=>this.war(i,j)||dist(i,j)>660||this.P(i,j).cr))continue;
  if(pairs.filter(([i,j])=>this.neigh(i).includes(j)).length<2)continue;
  groups.push({ids:[a,b,c],score:D.sum(pairs.map(([i,j])=>dist(i,j)-this.O(i,j)-this.O(j,i)))})
 }
 this.S.compacts=[];
 for(const p of groups.sort((a,b)=>a.score-b.score)){
  if(p.ids.some(i=>this.pactOf(i)))continue;
  p.name=this.S.R[this.n(p.ids[0]).cap].nm+' Accord';
  this.S.compacts.push(p)
 }
};
M.rich=function(n){return n.alive&&n.ec.gdp>=1000&&this.live().sort((a,b)=>b.ec.gdp-a.ec.gdp).slice(0,2).includes(n)};
M.armed=function(n){return !!n.deterrent&&n.hz?.tested&&this.rich(n)};
/* Federal Reserve policy and bank lending */
D.autoRate=e=>D.clamp(2.3+1.35*(e.inf-2)+38*(e.D-1),.4,28);
D.policyRate=e=>e.policy??D.autoRate(e);
D.loanRate=e=>Math.max(0,e.rate+((e.reserve??10)-10)*.15);
M.bankOrder=function(n,k,value){
 if(!n||!this.isMe(n.i)||this.S.me.office!=='head')return false;
 const e=n.ec;
 if(k==='auto')delete e.policy;
 else if(k==='rate'&&[-1,-.25,.25,1].includes(value)){
  e.policy=C(Math.round((D.policyRate(e)+value)*100)/100,0,28);
 }else if(k==='reserve'&&[5,10,20].includes(value))e.reserve=value;
 else return false;
 return true
};
D.programDays=900;
M.acquire=function(n,k){
 const cost={bomber:12,corvette:2,deterrent:50}[k];
 if(!Number.isFinite(cost)||!n.alive||(k==='deterrent'?this.stock(n)>=12||!!this.projectGap(n,false):n[k])||n.ec.tre<cost||k==='corvette'&&!this.coastal(n.i)||k==='deterrent'&&(!n.reactor||n.nuclearDue||!this.rich(n)))return false;
 if(k!=='deterrent'&&!this.issue(n,D.orders[k]))return false;
 D.payOnce(n,k==='deterrent'?'nuclearProgram':'procurement',cost);
 if(k==='deterrent'){
  n.nuclearDue=this.S.day+(n.hz.tested?360:D.programDays);

 }else n[k]=true;
 return true
};
M.nuclearClock=function(){
 // A program funded before reactors existed includes its original facility.
 for(const n of this.S.N)if(n.reactor==null&&(n.nuclearDue||n.deterrent))n.reactor=true;
 for(const n of this.S.N)if(n.nuclearDue&&this.S.day>=n.nuclearDue&&n.alive){
  if(this.projectGap(n,false))continue;n.hz.stock.metal-=2;delete n.nuclearDue;n.deterrent=Math.min(12,this.stock(n)+1);


  if(this.isMe(n.i))this.emit('toast','Nuclear program complete');
  this.emit('map')
 }
 for(const w of this.S.wars)for(const [key,z] of Object.entries(w.warnings||{})){
   const [i,j]=key.split('_').map(Number);
   if(w.cf||z.expires<=this.S.day||!this.armed(this.n(i))){delete w.warnings[key];continue}
   if(!z.counter&&this.armed(this.n(j))){
    this.n(j).declared=true;z.counter=true;z.ready=this.S.day+7;z.expires=Math.max(z.expires,z.ready+30);
    this.news('war',[i,j],this.n(j).name+' issues a nuclear counter-threat',['Automatic retaliation is now active. Review resumes in seven days.'],{i:3,r:this.n(j).cap})
   }
  }
 this.nuclearRelations()
};
// Keep ordinary relations underneath the active deterrent, including during save/load.
M.nuclearRelations=function(){
 const S=this.S,active=S.N.filter(n=>this.armed(n)).map(n=>n.i);
 if(!active.length&&!S.nuclearLinks)return;
 S.nuclearLinks=!!active.length;
 for(const a of S.N)for(const b of S.N){
  const i=a.i,j=b.i;if(i>=j)continue;
  const p=this.P(i,j);if(!p)continue;
  const ai=active.includes(i)&&this.knows(b,a),bj=active.includes(j)&&this.knows(a,b),on=a.alive&&b.alive&&(ai||bj);
  const ally=on&&!this.war(i,j)&&(p.al||this.partners(i).includes(j));
  const threatened=on&&((ai&&this.partners(j).length<2)||(bj&&this.partners(i).length<2));
  const mode=ally?'trust':threatened?'tension':null;
  if(p.nuclear){
   const old=p.nuclear;
   old.t=C(old.t+p.t-(old.mode==='trust'?0:100),0,100);
   if(old.mode==='trust'){
    S.O[i][j]=C(old.ij+S.O[i][j]-100,-100,100);
    S.O[j][i]=C(old.ji+S.O[j][i]-100,-100,100)
   }
   p.t=this.war(i,j)?100:old.t;
   delete p.nuclear
  }
  if(!mode)continue;
  p.nuclear={mode,t:p.t,ij:S.O[i][j],ji:S.O[j][i]};
  p.t=ally?0:100;
  if(ally)S.O[i][j]=S.O[j][i]=100
 }
};
M.hostile=function(a,b){return a.alive&&b?.alive&&!!this.war(a.i,b.i)&&!this.cfire(a.i,b.i)};
M.stock=function(n){return C(Math.floor(Number(n.deterrent)||0),0,12)};
M.nearPower=function(a,b){return this.armed(a)&&b.alive&&this.neigh(a.i).includes(b.i)};
M.coercion=function(a,b){
 const protection=this.partners(b.i).length>=2?.32:this.allies(b.i).length?.16:0;
 return C(.25+.12*this.stock(a)+.23*b.leader.t.cau-.17*b.leader.t.agg+
   .12*Math.tanh(this.pow(a.i)/Math.max(1,this.pow(b.i))-1)-protection-(this.knows(a,b)&&this.armed(b)?.45:0)+b.wear/270,.04,.9)
};
M.canPressure=function(a,b){
 if(!b||a===b||!this.nearPower(a,b)||this.war(a.i,b.i))return false;
 const p=this.P(a.i,b.i);
 return !p.al&&!this.partners(a.i).includes(b.i)&&!p.tr&&!p.sa&&!p.cr&&!(p.tu>this.S.day)&&!(p.pressureDue>this.S.day)
};
M.rallyAgainst=function(a,b){
 const allies=this.live().filter(n=>n!==a&&n!==b&&!this.isNeu(n.i)&&!this.war(b.i,n.i)&&!this.war(a.i,n.i)&&!this.P(n.i,a.i).al&&!this.partners(a.i).includes(n.i)&&this.neigh(b.i).includes(n.i)&&!this.P(n.i,b.i).al&&!this.isMe(n.i));
 const friend=allies.sort((x,y)=>this.O(y.i,b.i)-this.O(x.i,b.i))[0];
 if(friend&&!this.isNeu(b.i)&&this.O(friend.i,b.i)>-30){
  this.sign(b.i,friend.i,'ally');
  return friend.name+' signed a defense pact with '+b.name+'.'
 }
 this.mod(b,'hap',4,6,'rally against intimidation');
 return 'Public support for the opposing government rises for six months.'
};
M.regionalDemand=function(a,b){
 if(!this.canPressure(a,b))return false;
 const p=this.P(a.i,b.i);p.pressureDue=this.S.day+360;a.declared=true;
 const yes=this.r.chance(this.coercion(a,b));
 a.rep=Math.max(0,a.rep-6);this.mem(b.i,a.i,'betray',-18,'a nuclear trade ultimatum',120);
 let result;
 if(yes){this.sign(a.i,b.i,'trade');result=b.name+' accepted a trade pact under pressure.'}
 else result=b.name+' refused. '+this.rallyAgainst(a,b);
 this.news('treaty',[a.i,b.i],a.name+' threatens '+b.name,[result],{i:3,r:b.cap,hist:true});
 return result
};
M.warningFor=function(a,b){
 if(!this.armed(a)||!this.hostile(a,b))return null;
 const w=this.war(a.i,b.i),z=w.warnings?.[a.i+'_'+b.i];
 return z&&z.expires>this.S.day?z:null
};
M.cityTargets=function(n){return this.own(n.i).filter(x=>x.ctrl===n.i&&this.big(x)&&!(x.fallout>this.S.day))};
M.nuclearWarning=function(a,b){
 if(!this.armed(a)||!this.hostile(a,b)||this.warningFor(a,b)||!this.cityTargets(b).length)return false;
 const w=this.war(a.i,b.i),p=this.P(a.i,b.i),day=this.S.day;
 if(p.nextWarning>day)return false;
 p.nextWarning=day+7;a.declared=true;
 const history=w.nuclearHistory??={};
 history[a.i+'_'+b.i]??={from:a.i,to:b.i,strike:false};
 a.rep=Math.max(0,a.rep-8);this.mem(b.i,a.i,'war',-25,'a nuclear ultimatum',180);
 const chance=C(this.coercion(a,b)*.55+this.endWish(w,b.i)*.23,.03,.75);
 let result;
 if(!w.world&&this.r.chance(chance)){
  this.endWar(w,{});
  result=b.name+' accepted peace. All sides withdraw to their borders. No weapon fired.'
 }else{
  const counter=this.armed(b);if(counter)b.declared=true;
  (w.warnings??={})[a.i+'_'+b.i]={ready:day+7,expires:day+90,counter};
  result=b.name+' refused. '+(counter?'It issued a counter-threat and will retaliate if still armed.':this.r.chance(.45)?this.rallyAgainst(a,b):'Its government is standing firm.')+' Review the crisis on '+this.date(day+7)+'.';
 }
 this.news('war',[a.i,b.i],a.name+' demands peace under nuclear threat',[result],{i:3,r:b.cap,hist:true});
 return result
};
M.reconcile=function(a,b){
 const p=this.P(a.i,b.i),q=p.recovery;
 if(!q||q.from!==a.i||this.S.day<q.after||this.war(a.i,b.i)||p.al||a.ec.tre<5||this.isNeu(a.i)||this.isNeu(b.i))return false;
 delete p.recovery;
 this.aid(a.i,b.i,5);
 for(const x of this.own(b.i))if(x.fallout>this.S.day){x.dev=Math.max(0,x.dev-.25);x.fallout=Math.max(this.S.day,x.fallout-360)}
 const yes=this.r.chance(C(.3+.35*b.leader.t.opn+this.O(b.i,a.i)/240+a.rep/500-(q.strike?.17:0),.06,.82));
 if(yes){p.sa=0;this.sign(a.i,b.i,'ally')}
 const result=b.name+(yes?' accepted the reconstruction agreement and a defense alliance.':' accepted the aid but rejected a defense alliance.');
 this.news('treaty',[a.i,b.i],'Former enemies meet for talks',[result],{i:3,r:b.cap,hist:true});
 return result
};
M.nuclearExchange=function(a,b,id){
 const S=this.S,z=this.warningFor(a,b),city=this.cityTargets(b).find(x=>x.id===id);
 if(!z||S.day<z.ready||!city)return false;
 const w=this.war(a.i,b.i),p=this.P(a.i,b.i);
 // A newly armed opponent must first issue its own warning.
 if(this.armed(b)&&!z.counter)return false;
 const response=z.counter&&this.armed(b);
 const hit=(from,to,x)=>{
  from.deterrent=this.stock(from)-1;from.rep=Math.max(0,from.rep-35);from.stab=Math.max(0,from.stab-10);
  const lost=x.pop*.32;x.pop-=lost;x.dev=1;x.fac*=.5;x.farm*=.6;x.inf=Math.max(1,x.inf*.4);x.nrg*=.55;
  this.hitSites(x,true);
  x.fallout=S.day+1800;x.blastLoss=(x.blastLoss||0)+lost;
  to.ec.shock+=.16;to.stab=Math.max(0,to.stab-16);to.wear=C(to.wear+24,0,100);
  to.pol=C(to.pol+.85,0,4);this.mod(to,'pol',.7,60,'radioactive contamination');
  this.mem(to.i,from.i,'war',-80,'destruction of '+x.nm,360);
  for(const n of this.live())if(n!==from)this.op(n.i,from.i,-30);
  return {id:x.id,name:x.nm,lost:Math.round(lost*1e6)}
 };
 (w.nuclearHistory??={})[a.i+'_'+b.i]={from:a.i,to:b.i,strike:true};
 const hits=[hit(a,b,city)];
 if(response)hits.push(hit(b,a,S.R[a.cap].owner===a.i?S.R[a.cap]:this.own(a.i)[0]));
 delete w.warnings[a.i+'_'+b.i];
 if(w.world)w.struck=[...new Set([...(w.struck||[]),b.i,...(response?[a.i]:[])])];
 const peace=w.world?w.struck.some(i=>this.isolated(w,this.n(i))):this.r.chance(C(.32+this.endWish(w,b.i)*.4+b.leader.t.cau*.18-b.leader.t.agg*.2-(response?.16:0),.08,.88));
 let result;
 if(peace){
  this.endWar(w,{isolation:true});
  result=w.world?'An isolated country was struck. The world war ends.':'The belligerents accept peace. Reconstruction talks can begin in a year.'
 }else{
  w.pt=C(w.pt+(w.A.includes(a.i)?1:-1)*(response?0:14),-100,100);
  this.mod(b,'hap',6,12,'wartime solidarity');result='The war continues. '+this.rallyAgainst(a,b)
 }
 const report={hits,result,day:S.day,response};
 a.lastCrisis=report;
 this.news('war',[a.i,b.i],response?'Nuclear exchange shakes the world':city.nm+' devastated',[...hits.map(h=>h.name+' lost '+h.lost.toLocaleString('en-US')+' residents. Fallout disrupts production for five years.'),result],{i:3,r:id,hist:true});
 this.emit('map');return report
};
for(const key of ['sign','breakDeal','neutral','declare','join','formPacts','nuclearExchange','dipMonth','save']){
 const original=M[key];
 M[key]=function(...args){
  if(key==='save')this.nuclearRelations();
  const result=original.apply(this,args);
  if(key!=='save')this.nuclearRelations();
  return result
 }
}
M.skirmish=function(a,b,fight){
 if(!a.corvette||!this.hostile(a,b)||!this.coastal(a.i)||!this.coastal(b.i)||(a.patrolDue||0)>this.S.day)return false;
 a.patrolDue=this.S.day+90;
 const resultAtSea=fight||this.seaFight(a.i,b.i,true,true).run();
 this.seaResult(a.i,b.i,resultAtSea);
 const win=resultAtSea.win,loser=win?b:a;
 loser.ec.shock+=.008;loser.wear=Math.min(100,loser.wear+2);
 const result=(win?a:b).name+' controls the shipping lane';
 this.news('war',[a.i,b.i],result,[loser.name+' lost a supply convoy. War weariness rose by 2 and trade was disrupted.'],{i:2,r:b.cap});
 return result
};
const month=M.month;
M.month=function(){
 month.call(this);
 this.S.compacts=(this.S.compacts||[]).filter(p=>p.ids.every(i=>this.n(i).alive&&!this.isNeu(i)));
 if(this.S.mo%12===0)this.formVacant();
 for(const n of this.live()){
  if(this.isMe(n.i))continue;
  if(this.aiEconomy(n)){
   if(!this.computeState(n)&&n.ec.tre>=20&&n.queue.length<5)this.startBuild(n,'compute');
   if(n.compute&&n.ec.tre>=56&&(n.deterrent||n.nuclearDue||!this.atWar(n.i)))this.fundAI(n);
  }
  if(this.rich(n)){
   if(!this.reactorState(n)&&n.ec.tre>=16&&n.queue.length<5)this.startBuild(n,'reactor');
   if(n.reactor&&n.ec.tre>=56)this.acquire(n,'deterrent');
  }
  if(n.ec.tre>=22&&this.atWar(n.i))this.acquire(n,'bomber');
  if(this.atWar(n.i)&&n.ec.tre>=6)this.acquire(n,'corvette');
 }
};
M.formVacant=function(){if(!this.S.compacts?.length)this.formPacts()};
const power=M.sidePow;
M.sidePow=function(f,k){return power.call(this,f,k)*(f.command?.[k]?1.12:1)*(this.n(k==='A'?f.an:f.bn)?.bomber?1.09:1)};
})(globalThis.D);
