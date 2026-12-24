/* National AI, treasury orders and share indexes. All cash values are billions. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.aiCost=50;
D.aiUpkeep=n=>n.ec.gdp*.0012/12;
M.computeState=function(n){
 return n.compute?'Data center online':n.queue.some(q=>q.k==='compute')?'Under construction':'';
};
M.aiLock=function(n){
 if(n.hz?.offline)return 'Restore water and chips';
 if(n.nationalAI)return 'Operational';
 if(n.aiDue)return 'Already funded';
 if(!n.compute)return this.computeState(n)||'Build an AI data center';
 if(!this.aiEconomy(n))return 'Needs $750M GDP or a top-four economy';
 if(this.projectGap(n,true))return this.projectGap(n,true);
 if(n.ec.tre<D.aiCost)return 'Needs $50B in cash';
 return '';
};
M.fundAI=function(n){
 if(!n?.alive||this.isMe(n.i)&&this.S.me.office!=='head'||this.aiLock(n))return false;
 D.payOnce(n,'aiProgram',D.aiCost);
 n.aiDue=this.S.day+D.programDays;
 return true;
};
M.aiClock=function(){
 for(const n of this.S.N){
  if(!n.alive||!n.aiDue||n.aiDue>this.S.day||!this.aiEconomy(n))continue;
  if(this.projectGap(n,true))continue;
  n.hz.stock.chips-=2;delete n.aiDue;n.nationalAI=true;
  n.edu=Math.min(4.5,n.edu+1.35);
  if(n.mission)n.mission.due=Math.min(n.mission.due,this.S.day+30);
  if(this.isMe(n.i)){
   this.news('tech',n.i,'National AI comes online',['Schools have adopted AI tutors. Research runs 50% faster and intelligence missions take 30 days. Combat robots are ready to recruit in the Army.'],{i:3,hist:true});
   this.emit('toast','National AI online · Combat robots unlocked');
  }
 }
};
/* Record cash purchases separately from monthly operating expenses. */
D.payOnce=(n,k,v)=>{
 const e=n.ec,q=e.oq??={};
 e.tre-=v;q[k]=(q[k]||0)+v;
};
/* Money that arrives once, outside taxes: aid, reparations, contracts. Shown on its own line. */
D.payIn=(n,k,v)=>{
 if(!(v>0))return;
 const e=n.ec,q=e.iq??={};
 e.tre+=v;q[k]=(q[k]||0)+v;
};
D.cashFloor=e=>e.gdp*.005;
D.bondRate=e=>Math.max(.5,e.rate*.62+1)/100;
D.bondInterest=e=>e.debt*D.bondRate(e)/12;
M.authorizeTreasury=function(n){return !!n?.alive&&this.n(n.i)===n&&this.isMe(n.i)&&this.S.me.office==='head'};
M.bondQuote=function(n,size){
 const e=n.ec,draw=size>0,face=e.gdp/12*Math.abs(size);
 let reason='';
 if(![.25,.5,1].includes(Math.abs(size)))return null;
 const amount=draw?face:Math.max(0,Math.min(face,e.debt,e.tre-D.cashFloor(e)));
 if(draw&&e.ban>this.S.day)reason='Lenders return '+this.date(e.ban);
 else if(draw&&e.debt+face>2.1*e.gdp)reason='Would exceed 210% debt to GDP';
 else if(!draw&&amount<.0005)reason=e.debt<.0005?'No debt outstanding':'Cash floor protected';
 return {amount,reason,interest:amount*D.bondRate(e)/12};
};
M.bondOrder=function(n,size){
 if(!this.authorizeTreasury(n))return false;
 const q=this.bondQuote(n,size);
 if(!q||q.reason)return false;
 const v=q.amount*Math.sign(size),e=n.ec;
 e.tre+=v;e.debt+=v;e.bonds=(e.bonds||0)+v;
 return true;
};
/* The ledger reconciles even unclassified transfers such as war reparations.
   Quotes and unrealized changes in share value never enter this ledger. */
M.cashLedger=function(n,settled=false){
 const e=n.ec,opened=e.openCash??e.tre,closed=e.tre,orders=settled?e.ob:e.oq;
 const rows={'Operating balance':settled?e.rev-e.exp:0,'Orders paid':-D.sum(Object.values(orders||{})),'One-time income':D.sum(Object.values((settled?e.ib:e.iq)||{})),
  'Finance minister':e.cabinetCash||0,'Stock trades':e.trades||0,'Bond orders':e.bonds||0,'Automatic loan':settled?Math.max(0,e.bor||0):0,
  'Money printed':settled?Math.max(0,-e.bor||0):0,'Automatic repayment':settled?-(e.autoPaid||0):0};
 rows['Other transfers']=closed-opened-D.sum(Object.values(rows));
 return {opened,closed,rows};
};
M.exchangeIndex=function(n){
 return n.bourse??={price:1000,h:[1000],move:0,why:[],yield:.045};
};
M.portfolio=function(n){
 const f=n.equities,positions=[];
 let value=0,cost=0,dividend=0;
 for(const [key,l] of Object.entries(f?.lots||{})){
  const b=this.S.N[+key];if(!b?.alive)continue;
  const x=this.exchangeIndex(b),v=l.qty*x.price;
  value+=v;cost+=l.basis;dividend+=l.eligible*x.price*x.yield/12;
  positions.push({b,v,basis:l.basis});
 }
 return {positions,value,cost,dividend,realized:f?.realized||0,paid:f?.paid||0};
};
M.shareQuote=function(n,b,pct){
 if(!b?.alive||this.n(b.i)!==b||![5,10,25,-25,-50,-100].includes(pct))return null;
 const e=n.ec,x=this.exchangeIndex(b),l=n.equities?.lots[b.i],buy=pct>0;
 const free=Math.max(0,e.tre-D.cashFloor(e)),v=(buy?free:(l?.qty||0)*x.price)*Math.abs(pct)/100;
 let reason='';
 if(buy&&n!==b&&(this.war(n.i,b.i)||this.P(n.i,b.i).sa))reason='War or sanctions block purchases';
 else if(buy&&v<.0005)reason='Cash floor protected';
 else if(!buy&&!l)reason='No shares held';
 return {v,reason,price:x.price};
};
M.tradeShares=function(n,b,pct){
 if(!this.authorizeTreasury(n))return false;
 const q=this.shareQuote(n,b,pct);if(!q||q.reason)return false;
 const f=n.equities??={lots:{},realized:0,paid:0},e=n.ec;
 const l=f.lots[b.i]??={qty:0,basis:0,eligible:0};
 if(pct>0){l.qty+=q.v/q.price;l.basis+=q.v}
 else{
  const part=-pct/100;
  f.realized+=q.v-l.basis*part;
  l.basis*=1-part;l.qty*=1-part;l.eligible=Math.min(l.eligible,l.qty);
  if(part===1)delete f.lots[b.i];
 }
 const cash=-Math.sign(pct)*q.v;
 e.tre+=cash;e.trades=(e.trades||0)+cash;
 return true;
};
M.delist=function(id){
 for(const n of this.S.N){
  const f=n.equities,l=f?.lots[id];if(!l)continue;
  f.realized-=l.basis;delete f.lots[id];
  if(this.isMe(n.i))this.emit('toast',this.n(id).name+' exchange closed · '+D.money(l.basis)+' written off');
 }
};
/* National indexes settle together, after the books. A separate deterministic
   stream keeps checking prices from changing political or battle outcomes. */
M.closeExchanges=function(){
 const S=this.S,noise=k=>D.hash(S.seed+'|shares|'+S.mo+'|'+k)/4294967296-.5;
 const global=noise('world')*.034;
 for(const n of S.N){
  if(!n.alive){if(n.bourse){this.delist(n.i);delete n.bourse}continue}
  const x=this.exchangeIndex(n),e=n.ec;
  const drivers=[
   ['Earnings',C(.002+e.grow*.0015,-.022,.018)],
   ['Confidence',(e.conf-.5)*.038],['Inflation',-C(e.inf-3,0,20)*.0013],
   ['Interest rates',C(4-D.loanRate(e),-12,4)*.0016],
   ['Conflict',this.atWar(n.i)?-.014:0],['National AI',n.nationalAI?.0025:0],
   ['Cyber disruption',this.cyberActive(n,'market')?-.08:0],
   ['Global markets',global],['Local trading',noise(n.i)*.052],
   // An index cannot leave its economy behind for good. The first look sets what one share of it is worth.
   ['Valuation',-C(Math.log(x.price/Math.max(1,(x.f0??=x.price/Math.max(1,e.gdp))*e.gdp*Math.pow(1.03,S.day/360-(x.d0??=S.day/360)))),-1.5,1.5)*.03],
   ['Debt default',e.defaultSlide?-.21:0],['Market crash',e.crashSlide?-.26:0]
  ];
  const shock=this.investorShock(n);
  if(shock){
   drivers.push(shock);
   if(this.isMe(n.i)||this.me?.equities?.lots[n.i])
    this.news('econ',n.i,shock[0],[n.name+' index pressure '+(shock[1]>0?'+':'')+(100*shock[1]).toFixed(1)+'%. Other market forces also affect the close.'],{i:2});
  }
  delete e.defaultSlide;delete e.crashSlide;
  const old=x.price;
  x.price=C(old*(1+C(D.sum(drivers.map(a=>a[1])),-.45,.24)),1,1e8);
  x.move=x.price/old-1;x.h.push(x.price);if(x.h.length>25)x.h.shift();
  x.why=drivers.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
  x.yield=e.ban>S.day?0:C(.045+.035*(e.conf-.5)-(this.atWar(n.i)?.022:0),.006,.075);
  for(const lot of Object.values(n.equities?.lots||{}))lot.eligible=lot.qty;
 }
};
})(globalThis.D);
