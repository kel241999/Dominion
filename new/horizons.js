/* ==== horizons.js ==== Industry, migration, government and coalition wars. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const peoples=D.peoples=['Arven','Solari','Neran','Talvi','Marai','Oren','Veyri','Calan'];
const faiths=D.faiths=['Dawn Fellowship','Order of the Star','River Covenant','Path of Light'];
const inputs=D.inputs=['water','metal','oil','silicon','copper'];
const cost={water:.12,metal:.2,oil:.28,silicon:.17,copper:.16};
const firms=D.sectors=['Works','Logistics','Power','Networks','Robotics','Finance'];
const mix=(seed,k)=>D.hash(seed+'/'+k)/4294967296;
const sum=D.sum;
const zones=(s,n)=>s.S.R.filter(x=>x.ctrl===n.i);
const canLead=(s,n)=>!s.isMe(n.i)||s.authorizeTreasury(n);
const cash=(n,key,v)=>D.payOnce(n,key,v);
const size=n=>C(Math.floor(n.ec.gdp/160),0,6);
const keyOf=(n,i)=>'f'+n.i+'_'+(n.rebel?.d||0)+'_'+i;
M.horizon=function(n){
 if(n.hz)return n.hz;
 const seed=this.S.seed+'/horizon/'+n.i;
 const p=new D.Rng(seed),single=!D.GOV[n.gov].demo||p.chance(n.gov==='pres'?.16:.44);
 const ids=p.shuffle(peoples.map((_,i)=>i)),shares=peoples.map(()=>.015);
 shares[ids[0]]=single?.81:.51;shares[ids[1]]=single?.10:.40;
 const gdp=n.ec.gdp,high=gdp>=900||!!(n.nationalAI||n.aiDue||n.nuclearDue||n.deterrent),initial=high?4:2;
 const c=p.chance(.15)?p.i(66,91):p.i(8,43);
 const adoption=p.i(1,7),cryptoValue=this.pop(n.i)*.4*adoption/100*.5;
 return n.hz={shares,relations:p.i(61,82),peak:this.pop(n.i),inflow:[],asylum:true,
  pressure:0,arrivals:0,fled:0,cartel:c,dirty:c*.35,gang:p.pick(['Copper','Night','Jade','Silver','Delta','Eastern','Red','Black'])+' '+p.pick(['Circle','Syndicate','Union','Gulf','Network']),
  faith:p.i(0,3),reach:p.i(22,61),stock:{water:10,oil:8,metal:8,silicon:4,copper:4,chips:initial},
  science:high?3:1,cyber:high?2:1,loans:[],factory:high,auto:false,holdings:{},adoption,cryptoValue,wallet:cryptoValue/(this.S.board?.coin?.price||50),firms:size(n),tested:!!n.deterrent,
  protected:0,next:0};
};
M.initializeHorizons=function(){
 const S=this.S;
 for(const n of this.S.N)this.horizon(n);
 S.faiths??=faiths.map((name,i)=>{
  const r=new D.Rng(S.seed+'/faith/'+i);
  return {name,leader:r.pick(D.FIRST)+' '+r.pick(D.LAST),hosts:[]};
 });
 this.faithSeats();this.listings();
 for(const w of S.wars)this.classifyWar(w);
};
M.faithSeats=function(){
 const big=this.live().sort((a,b)=>this.pop(b.i)-this.pop(a.i)).slice(0,6);
 this.S.faiths.forEach((f,i)=>{f.hosts=[...big.slice(i),...big.slice(0,i)].slice(0,2+i%2).map(n=>n.i)});
};
M.yields=function(n){
 const y={water:0,metal:0,oil:0,silicon:0,copper:0};
 for(const x of zones(this,n)){
  if(x.fallout>this.S.day||x.dev>.65)continue;
  const c=this.G.land[x.id],r=mix(this.S.seed,'seam'+x.id);
  if(c.river||c.wet>.69)y.water+=2;
  if(x.res==='ore'||r<.19)y.metal+=2;
  if(x.res==='oil'||r>.90)y.oil+=3;
  if(x.res==='rare'||r>=.2&&r<.36)y.silicon++;
  if(x.res==='rare'||r>=.45&&r<.61)y.copper++;
 }
 return y;
};
M.supplier=function(n,k){
 if(!inputs.includes(k))return;
 return this.live().filter(b=>b!==n&&!this.war(n.i,b.i)&&!this.P(n.i,b.i).sa&&this.horizon(b).stock[k]>=8)
 .sort((a,b)=>(this.P(n.i,b.i).al-this.P(n.i,a.i).al)||b.hz.stock[k]-a.hz.stock[k])[0];
};
M.borrowInput=function(n,k){
 const h=this.horizon(n);
 if(!canLead(this,n)||h.loans.filter(l=>l.k===k).length>=6||h.stock[k]>18)return false;
 const b=this.supplier(n,k);if(!b)return false;
 b.hz.stock[k]-=6;h.stock[k]+=6;
 h.loans.push({k,from:b.i,due:this.S.day+360,cost:cost[k]*(this.P(n.i,b.i).al?.8:1)});
 return true;
};
M.projectGap=function(n,ai){
 const h=this.horizon(n),q=h.stock;
 if(h.science<3||h.cyber<2)return 'Need 3 scientist teams and 2 cyber teams';
 if(ai&&q.water<3&&h.supplied!==this.S.day)return 'Reserve 3 water for AI';
 if(ai&&q.chips<(n.nationalAI||h.offline?1:2))return 'Need 2 chips';
 if(!ai&&q.metal<2)return 'Need 2 metal';
 return '';
};
M.fab=function(n){
 const h=this.horizon(n),q=h.stock;
 if(!canLead(this,n)||!h.factory||!q.copper||!q.silicon||q.water<2||q.chips>21)return false;
 q.copper--;q.silicon--;q.water--;q.chips+=3;return true;
};
M.investIndustry=function(n,k){
 const h=this.horizon(n),v={science:.8,cyber:.65,factory:2}[k];
 if(!Number.isFinite(v)||!canLead(this,n)||n.ec.tre<v||h[k]>=(k==='science'?3:k==='cyber'?2:1))return false;
 cash(n,'industry',v);h[k]++;return true;
};
M.industryMonth=function(){
 const S=this.S,L=this.live();
 for(const n of L){
  const h=this.horizon(n),q=h.stock,y=this.yields(n);
  for(const k of inputs)q[k]=Math.min(24,q[k]+y[k]);
  h.loans=h.loans.filter(l=>{
   if(l.due>S.day)return true;
   const b=this.n(l.from),qty=Math.min(q[l.k],6),bill=(6-qty)*l.cost;
   if(b?.alive){q[l.k]-=qty;b.hz.stock[l.k]=Math.min(24,b.hz.stock[l.k]+qty);cash(n,'supplies',bill);D.payIn(b,'supplyLoans',bill)}
   return false;
  });
 }
 for(const n of L){
  const h=n.hz,q=h.stock,bot=!this.isMe(n.i),active=n.nationalAI||h.offline||n.aiDue;
  this.supplyMonth(n);
  if(bot&&n.ec.tre>6&&this.aiEconomy(n))for(const k of ['science','cyber','factory'])this.investIndustry(n,k);
  const demand={oil:this.atWar(n.i)?2:1,water:active?3:1,metal:1,silicon:h.factory?1:0,copper:h.factory?1:0};
  if((bot&&n.ec.tre>1)||h.auto)for(const k of inputs)if(q[k]<demand[k]+(k==='water'&&h.factory?1:0)&&demand[k])this.borrowInput(n,k);
  h.dry=q.oil<demand.oil;q.oil=Math.max(0,q.oil-demand.oil);
  if(h.dry){n.ec.shock+=.002;this.mod(n,'inf',.6,1,'oil shortage')}
  if(h.factory&&q.chips<6&&q.water>demand.water)this.fab(n);
  const gap=this.projectGap(n,true);
  if(n.nationalAI||h.offline){
   if(!!h.offline!==!!gap&&this.isMe(n.i))this.news('tech',n.i,gap?'AI network suspended':'AI network restored',gap||'All national services are back online.',{i:2});
   h.offline=!!gap;n.nationalAI=!gap;
  }
  if(active&&!gap){q.water-=2;if(S.mo%3===0&&n.nationalAI)q.chips--}
  h.supplied=active&&!gap?S.day:-1;
  if(q.water)q.water--;else this.mod(n,'hap',-2,1,'water shortage');
  if(n.aiDue&&gap)n.aiDue+=30;
  if(n.nuclearDue&&this.projectGap(n,false))n.nuclearDue+=30;
  if(bot&&this.stock(n)&&!h.tested)this.testArsenal(n,n);
 }
};
M.testGround=function(n,b){
 if(!b?.alive||b!==n&&(!this.allies(n.i).includes(b.i)||this.war(n.i,b.i)||this.O(b.i,n.i)<20))return null;
 return this.own(b.i).filter(x=>x.ctrl===b.i&&!(x.fallout>this.S.day)).sort((a,z)=>(a.id===b.cap)-(z.id===b.cap)||a.pop-z.pop)[0];
};
M.testArsenal=function(n,b){
 const x=this.testGround(n,b),h=this.horizon(n);
 if(!x||!canLead(this,n)||!this.stock(n)||h.tested)return false;
 n.deterrent=this.stock(n)-1;h.tested=true;n.declared=true;h.testSite=x.id;
 x.fallout=this.S.day+1800;x.dev=Math.max(x.dev,.65);
 b.pol=C(b.pol+.9,0,4);b.pride=C(b.pride-8,-80,80);this.mod(b,'pol',.75,60,'test contamination');
 if(n!==b)this.op(b.i,n.i,-18);
 this.news('war',[n.i,b.i],n.name+' confirms a nuclear test',x.nm+' faces five years of contamination. One weapon was consumed. The arsenal is now certified.',{i:3,r:x.id});
 this.nuclearRelations();this.emit('map');return true;
};

/* Business listings are keyed by issuer and founding date so a new rebel
   government never inherits the shares of a defunct one. */
M.listings=function(){
 const board=this.S.board??={gold:{name:'Gold',price:100},diamond:{name:'Diamonds',price:75},coin:{name:'Orbit · crypto',price:50}};
 for(const n of this.live()){
  const h=this.horizon(n);
  for(let i=0;i<h.firms;i++)board[keyOf(n,i)]??={name:n.name+' '+firms[i],price:50+10*i,issuer:n.i,sector:i};
 }
 return board;
};
/* a listing survives while its issuer still has that business */
M.listed=function(b,x,k){return !!b?.alive&&x.sector<b.hz.firms&&keyOf(b,x.sector)===k};
M.tradeAsset=function(n,k,buy){
 const h=this.horizon(n),item=this.S.board?.[k];
 if(!this.authorizeTreasury(n)||!item?.price||item.closed)return false;
 const qty=h.holdings[k]||0;
 if(buy){
  if(n.ec.tre<.1)return false;
  cash(n,'assets',.1);h.holdings[k]=qty+.1/item.price;
 }else{
  if(!qty)return false;
  cash(n,'assets',-qty*item.price*.995);delete h.holdings[k];
 }
 return true;
};
M.partnerFirm=function(n){
 return this.allies(n.i).map(i=>this.n(i)).filter(b=>b.hz?.firms&&!this.war(n.i,b.i)&&!this.P(n.i,b.i).sa).sort((a,b)=>b.hz.firms-a.hz.firms)[0];
};
M.commerce=function(n){
 const h=this.horizon(n),b=h.firms?n:this.partnerFirm(n);
 if(!b||!canLead(this,n)||h.contract>this.S.day||n.ec.tre<.2)return false;
 cash(n,'industry',.2);if(b!==n)D.payIn(b,'contracts',.2);
 h.contract=this.S.day+360;h.provider=b.i;return true;
};
M.businessMonth=function(){
 const S=this.S,L=this.live();
 for(const n of L){
  const h=n.hz;
  if(S.mo%6===0)h.firms+=Math.sign(size(n)-h.firms);
  if(h.contract>S.day){
   const b=this.n(h.provider);
   if(!b?.alive||!b.hz.firms||b!==n&&(!this.P(n.i,b.i).al||this.war(n.i,b.i)||this.P(n.i,b.i).sa))h.contract=0;
   else{n.ec.tfp*=1.0006;n.ec.un=Math.max(0,n.ec.un-.08)}
  }
 }
 const board=this.listings();
 for(const [k,x] of Object.entries(board)){
  const b=this.n(x.issuer),noise=mix(S.seed,k+'/'+S.mo)-.5;
  x.closed=x.issuer!=null&&!this.listed(b,x,k);
  if(x.closed){for(const n of L)delete n.hz.holdings[k];delete board[k];continue}
  const old=x.price;
  const delta=b?(b.bourse?.move||0)+noise*.09:k==='coin'?noise*.5:noise*.075+(S.wars.length?.006:-.002);
  x.price=C(old*(1+delta),.1,1e6);x.change=x.price/old-1;
 }
 for(const n of L){
  const h=n.hz,v=board.coin.change;
  const units=h.wallet||0;
  const households=this.pop(n.i)*.4;
  h.adoption=C(h.adoption+.07+v*2+(mix(S.seed,S.mo+'wallet'+n.i)-.5),.5,65);
  // A participating household holds about $500 in the fictional currency.
  const target=households*h.adoption/100*.5/board.coin.price;
  h.wallet=units?units*.88+target*.12:target;
  h.cryptoValue=h.wallet*board.coin.price;
  n.ec.conf=C(n.ec.conf+v*h.adoption*.001,0,1);
 }
};


/* Displacement and actual settlement. Population is measured in millions.
   Residents keep their identity when they move, with no group traits. */
M.recovery=function(n){
 const h=this.horizon(n);
 return this.pop(n.i)<h.peak*.90?'Population down over 10%':
  n.ec.exp>n.ec.rev&&n.ec.un>=10?'Deficit and unemployment at 10% or above':'';
};
M.resettle=function(a,b,wanted,asylum){
 if(!a||!b||a===b||!Number.isFinite(wanted)||wanted<=0)return 0;
 const src=zones(this,a),dest=zones(this,b).filter(x=>x.dev<.65),pop=sum(src.map(x=>x.pop)),base=sum(dest.map(x=>x.pop));
 if(!base||!pop)return 0;
 const qty=Math.min(pop*.015,wanted),h=this.horizon(b),total=sum(zones(this,b).map(x=>x.pop));
 for(const x of src)x.pop*=1-qty/pop;
 for(const x of dest)x.pop*=1+qty/base;
 const from=this.horizon(a);
 h.shares=h.shares.map((v,i)=>(v*total+qty*from.shares[i])/(total+qty));
 h.arrivals+=qty;from.fled+=qty;
 if(asylum){h.protected+=qty;h.origin=a.i;from.destination=b.i;a.ref=(a.ref||0)+qty}
 return qty;
};
M.migrate=function(){
 const L=this.live(),day=this.S.day;
 for(const n of L){
  const h=this.horizon(n);
  h.arrivals=h.fled=h.protected=0;delete h.origin;delete h.destination;
  h.peak=Math.max(h.peak,this.pop(n.i));
  const recovery=this.recovery(n);
  if(recovery&&!h.mandate){
   h.mandate=day+180;
   if(this.isMe(n.i))this.news('law',n.i,'Emergency work visas begin',recovery+'. Six months of mandatory admissions and lower-cost public works. Housing demand will rise.',{i:2});
  }else if(h.mandate<=day)h.mandate=0;
 }
 const attraction=n=>C(n.ec.gdp/this.pop(n.i)/21,.2,3)*.6+n.hap/62+C((6-n.ec.un)*.03,-.3,.1)+n.safe/120-(1-n.ec.sat.f)*2;
 const safe=L.filter(n=>!this.atWar(n.i)&&zones(this,n).some(x=>x.dev<.65));
 const avg=sum(L.map(attraction))/L.length;
 for(const a of L){
  const war=this.atWar(a.i),damage=sum(zones(this,a).map(x=>x.dev*x.pop))/this.pop(a.i);
  const options=safe.filter(b=>a!==b&&(b.hz.mandate>day||(war?b.hz.asylum:this.L(b,'immig')>.1)));
  if(!options.length)continue;
  const weight=b=>Math.max(.01,attraction(b)-avg*.72)*(.12+this.L(b,'immig')*.34+(b.hz.mandate>day?4:0))*(this.P(a.i,b.i).al?2:1);
  const pick=new D.Rng(this.S.seed+'/resettle/'+a.i+'/'+day).weighted(options,weight);
  this.resettle(a,pick,this.pop(a.i)*(war?.0018+damage*.009:Math.max(0,avg-attraction(a))*.00055+damage*.001),war);
 }
 for(const n of safe){
  const h=n.hz,mode=h.mandate>day;
  if(mode||this.L(n,'immig')>=3){
   const a=L.filter(b=>b!==n&&!this.atWar(b.i)&&!(b.hz.mandate>day)&&this.pop(b.i)>1&&this.L(b,'immig')<3).sort((a,b)=>attraction(a)-attraction(b))[0];
   if(a)this.resettle(a,n,this.pop(n.i)*(mode?.0035:.002*(this.L(n,'immig')-2)),false);
   if(mode&&h.arrivals){n.ec.un=Math.max(0,n.ec.un-.22);n.ec.tfp*=1.0008;
    cash(n,'publicWorks',-Math.min(n.ec.gdp*.00009,h.arrivals*.9));this.mod(n,'hou',-.2,1,'emergency recruitment')}
  }
 }
};
M.borderParty=function(n,p){return D.wing(p)>.08&&mix(this.S.seed+n.i,p.id+'border')<.94};
M.communityMonth=function(n){
 const h=this.horizon(n),S=this.S;
 n.mig=(n.mig||0)*.9+h.arrivals;
 const bloc=n.blocs.new;if(bloc)bloc.w=C(bloc.w+h.arrivals/this.pop(n.i)*.7-.00002,.01,.2);
 h.inflow.push(100*h.arrivals/this.pop(n.i));if(h.inflow.length>12)h.inflow.shift();
 const rate=sum(h.inflow),tight=this.L(n,'immig')>2.6;
 const load=C((rate-1)*10+(tight?4:0)+Math.max(0,2-n.hou)*3+Math.max(0,n.ec.un-7)*1.4,0,90);
 h.relations=C(h.relations+(75-h.relations)*.023-load*.018+(h.outreach>S.day?.9:0),0,100);
 const seats=sum(n.parties.filter(p=>this.borderParty(n,p)).map(p=>p.seats))/Math.max(1,n.chamber);
 h.pressure=C((rate-1.5)*17+(tight?6:0)+(55-h.relations)*.38,0,65)*C(.55+seats,.55,1.35);
 if(h.pressure>25)this.mod(n,'hap',-2,1,'anti-immigration protests');
 if(h.pressure>=38&&!h.warned){h.warned=true;this.news('unrest',n.i,'Mass rallies in '+n.name,'Right-wing organizers threaten a breakaway over immigration. Community talks can reduce tensions.',{i:2})}
 if(h.pressure<20)h.warned=false;
 if(h.protected>.001&&this.isMe(n.i)&&S.mo%3===0)this.news('inc',n.i,'Asylum arrivals in '+n.name,Math.round(h.protected*1e6).toLocaleString('en-US')+' people reached safety this month.');
 const temples=this.own(n.i).filter(x=>x.temple?.style===h.faith&&x.temple.level===0).length;
 const host=S.faiths[h.faith].hosts.includes(n.i);
 h.reach=C(h.reach+((host?54:29)+temples*5-h.reach)*.015+(h.visiting>S.day?1.1:0),0,96);
 n.pride=C(n.pride+h.reach*.003,-80,80);
 this.mod(n,'hap',h.reach*.035,1,'faith communities');
 const force=h.cartel;
 h.cartel=C(force+.015*(n.ec.un-6)+.012*(48-n.safe)+.7*(n.corr-.25)+(mix(S.seed+'crime'+n.i,S.mo)-.5)*1.5,0,100);
 h.dirty=C(h.dirty+(Math.max(0,h.cartel-22)-h.dirty)*.065,0,100);
 if(h.dirty>20){
  n.corr=C(n.corr+.00003*h.dirty,.02,.95);
  n.coh=C(n.coh-.005*h.dirty,0,100);
  if(h.cartel>n.appr){D.payOnce(n,'cartel',n.ec.gdp*h.dirty*.0000009);n.stab=C(n.stab-.13,0,100)}
 }
 if(!this.isMe(n.i)&&h.cartel>55&&S.mo%6===0)this.cartelOrder(n,this.allies(n.i).length?'aid':'audit');
};
M.outreach=function(n,kind){
 const h=this.horizon(n);
 if(!['outreach','visiting'].includes(kind)||!canLead(this,n)||n.ec.tre<.25||h[kind]>this.S.day)return false;
 cash(n,'community',.25);h[kind]=this.S.day+180;
 if(kind==='outreach')h.relations=C(h.relations+8,0,100);
 return true;
};
M.cartelOrder=function(n,kind){
 const h=this.horizon(n),price={audit:.25,aid:.45,war:1}[kind],S=this.S;
 if(!canLead(this,n)||!Number.isFinite(price)||n.ec.tre<price||h.next>S.day||n.civ||!h.cartel)return false;
 const ally=this.allies(n.i).map(i=>this.n(i)).find(b=>!this.atWar(b.i));
 if(kind==='aid'&&!ally)return false;
 if(kind==='war'){
  const d=this.civilWar(n,h.gang+' trafficking networks','cartel');
  if(!d)return false;
  const w=this.war(n.i,d.i);w.cartel=true;w.nm='the '+h.gang+' War';d.hz.cartel=95;
  h.result='Fighting in '+S.R[d.cap].nm+'. Command the campaign under Military.';
 }else{
  const ok=this.r.chance(C((kind==='aid'?.83:.72)-h.dirty*.005+(n.fbi?.1:0),.12,.94));
  if(ok){h.cartel=Math.max(0,h.cartel-(ally&&kind==='aid'?24:11));h.dirty*=.65}
  else{h.cartel=C(h.cartel+4,0,100);n.stab=C(n.stab-2,0,100)}
  h.result=(kind==='aid'?ally.name+' task force':'Independent audit')+(ok?' broke a trafficking ring.':' was compromised by a paid official.');
 }
 cash(n,'community',price);h.next=S.day+90;
 this.news('inc',n.i,h.gang+' · '+n.name,h.result,{i:2});return true;
};

/* Succession follows the party into an election. The endorsement changes
   relative vote weight once, before the regular state and coalition rules. */
M.family=function(n){
 const h=this.horizon(n),l=this.vital(n);
 if(h.parent!==l.nm||h.child?.nm===l.nm){
  const r=new D.Rng(this.S.seed+'/family/'+l.nm);
  const last=l.nm.split(' ').at(-1);
  const first=r.pick(D.FIRST.filter(f=>f+' '+last!==l.nm&&!n.parties.some(p=>p.ld===f+' '+last)));
  h.parent=l.nm;h.child={nm:first+' '+last,born:l.born+Math.min(r.i(20,29),Math.max(18,this.age(l)-18))*360,k:r.pick(Object.keys(D.TRAIT)),sk:r.i(2,5)};
  h.child.sex=D.sexOf(h.child.nm)||'f';
 }
 return h.child;
};
M.successor=function(n,kind){
 if(kind==='deputy')return this.holder(n,'deputy');
 if(kind==='royal'&&n.gov==='mon'){
  const p=this.executive(n).next;
  return {...p,sex:D.sexOf(p.nm)||'m',born:this.S.day-p.age*360,sk:3};
 }
 if(kind==='child'&&this.age(this.vital(n))>=36)return this.family(n);
};
M.endorse=function(n,kind){
 if(!this.authorizeTreasury(n))return false;
 const h=this.horizon(n),x=this.successor(n,kind),S=this.S;
 if(!x||n.nomination===n.tid||h.ballot||h.retry>S.day)return false;
 if(!D.GOV[n.gov].demo){
  if(kind!=='child')return false;
  this.line(n).posts.deputy={...x};this.leaderGone(n,'quit');return true;
 }
 if(kind!=='deputy'){
  const vote=n.parties.reduce((v,p)=>v+Math.round(p.seats*C((p.i===n.pm?.84:n.co.includes(p.i)?.64:.18)+(n.appr-50)*.006+(n.coh-50)*.002,0,1)),0);
  h.vote=vote+' of '+n.chamber+' council seats in favor';
  if(vote<=n.chamber/2){h.retry=S.day+180;return h.vote+' · nomination failed'}
 }
 this.floorCandidate(n,{...x,party:n.pm});n.nomination=n.tid;
 h.ballot={nm:x.nm,p:n.pm,kind,leader:n.leader.nm};
 this.news('elect',n.i,n.leader.nm+' will stand down',x.nm+' has the endorsement. Voters will decide who governs next.',{i:2});
 return true;
};
M.voteFactor=function(n,p){
 const b=n.hz?.ballot;
 return b&&b.p===p.i&&p.ld===b.nm&&n.leader.nm===b.leader?1.42:1;
};
const election=M.election;
M.election=function(n,why){
 const b=n.hz?.ballot,result=election.call(this,n,why);
 if(b){
  delete n.hz.ballot;
  if(this.isMe(n.i)&&n.leader.nm===b.nm){
   const m=this.S.me;delete m.fc;m.gen=(m.gen||1)+1;
   this.news('lead',n.i,b.nm+' takes office','You continue as the new leader. Treaties, debts and armed forces carry over.',{i:3});
  }
  if(b.kind==='deputy'&&this.holder(n,'deputy').nm===b.nm)this.refill(n,'deputy');
 }
 return result;
};


/* War scale is permanent. Occupation controls production immediately.
   Settlement records the final controller unless a signed clause overrides it. */
M.classifyWar=function(w){
 if(!w||w.civil||w.world)return;
 const count=w.A.length+w.B.length;
 if(count>=6){
  w.world=true;w.nm='World War '+(this.S.worldCount=(this.S.worldCount||0)+1);
  w.cf=0;
  this.news('war',[...w.A,...w.B],w.nm+' begins','Six nations have entered the conflict. Occupied states will pass to their holders unless returned by treaty.',{i:3,r:w.goal});
 }else if(count>=3&&!w.regional){w.regional=true;w.nm='Regional war · '+this.S.R[w.goal].nm}
};
M.worldLands=function(w){
 return this.S.R.filter(x=>x.owner!==x.ctrl&&((w.A.includes(x.owner)&&w.B.includes(x.ctrl))||(w.B.includes(x.owner)&&w.A.includes(x.ctrl))));
};
M.isolated=function(w,n){
 return !(w.A.includes(n.i)?w.A:w.B).some(i=>i!==n.i&&this.n(i).alive)&&
  ![...this.allies(n.i),...this.partners(n.i)].some(i=>i!==n.i&&this.n(i).alive&&!this.war(n.i,i));
};
M.requestCouncil=function(w){
 const S=this.S;
 if(!this.authorizeTreasury(this.me)||!w?.world||w.unEnd||!S.wars.includes(w)||S.council.cur||w.petition>S.day)return false;
 w.petition=S.day+180;
 const q=S.council.cur={k:'peace',w:w.id,on:w.A[0],by:this.me.i,me:1,lob:{},end:S.day+45};
 this.emit('council',q);return true;
};
M.enterConflict=function(w,side,i){
 const n=this.n(i);
 if(!n?.alive||!this.S.wars.includes(w)||w.civil||w.cf||!['A','B'].includes(side)||this.isNeu(i)||w.A.includes(i)||w.B.includes(i))return false;
 const foes=w[side==='A'?'B':'A'];
 if(foes.some(j=>this.P(i,j).al||this.P(i,j).tu>this.S.day||this.war(i,j)||this.partners(i).includes(j)))return false;
 if(this.isMe(i)?!this.authorizeTreasury(n):!this.willFight(i,foes,w[side]))return false;
 this.join(w,i,side);return true;
};
M.callCoalition=function(w,i){
 const n=this.me;
 if(!this.authorizeTreasury(n)||!w||w.cf||w.civil||!this.allies(n.i).includes(i)||this.atWar(i))return false;
 const side=w.A.includes(n.i)?'A':w.B.includes(n.i)?'B':null;
 if(!side||this.S.me.pc<5||!this.enterConflict(w,side,i))return false;
 this.S.me.pc-=5;return true;
};
M.warDiplomacy=function(w){
 const S=this.S,m=S.me;
 if(!w.world){
  if(!w.civil&&!w.cf&&w.days%90===0){
   for(const side of ['A','B']){
    const a=w[side].flatMap(i=>this.allies(i)).find(i=>!this.isMe(i)&&!this.atWar(i)&&!w[side].includes(i));
    if(a!=null&&this.r.chance(.65))this.enterConflict(w,side,a);
   }
  }
  if(!w.world)return false;
 }
 if(w.unEnd||w.days<180||w.ask>S.day)return true;
 const weary=side=>sum(w[side].map(i=>this.n(i).wear))/w[side].length;
 if(weary('A')+weary('B')<100&&Math.abs(w.ws)<75)return true;
 if(m&&[...w.A,...w.B].includes(m.n)){
  if(!S.dec.some(d=>d.k==='peace'&&d.w===w.id)){
   w.ask=S.day+180;S.dec.push({k:'peace',w:w.id,a:w.A.includes(m.n)?w.B[0]:w.A[0],t:{signed:true}});this.emit('decision');
  }
 }else if(weary('A')+weary('B')>130&&this.r.chance(.2))this.endWar(w,{signed:true});
 return true;
};
M.worldTick=function(){
 for(const w of this.S.wars.slice())if(w.world){
  if(w.unEnd&&this.S.day>=w.unEnd)this.endWar(w,{un:true});
  else if(w.struck?.some(i=>this.isolated(w,this.n(i))))this.endWar(w,{isolation:true});
 }
};
M.horizonMonth=function(){
 if(!this.S.faiths)this.initializeHorizons();
 this.faithSeats();
 for(const n of this.live())this.communityMonth(n);
 this.businessMonth();
};
})(globalThis.D);
