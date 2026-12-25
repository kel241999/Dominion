/* ==== street.js ==== Business, Wall Street and the billionaires.
   Every company on the exchange has a size. Founders own pieces of them, so a fortune is worth what the market says it is.
   Billionaires buy, sell, invest at home, pay for senators and leave when they are taxed too hard. You can start companies of your own. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,sum=D.sum;
const dice=(s,k)=>D.hash(s.S.seed+'/street/'+k)/4294967296;
const rng=(s,k)=>new D.Rng(s.S.seed+'/street/'+k);
/* the four who already make campaign deals, in the order civicsecurity.js lists them */
const FOUR=['Mira Sol','Ari Venn','Dev Orin','Lena Kade'];
const CLUB=14;
D.tycoonWants={corp:-1,tax:-1,wage:-1,fdi:1,green:-1,trade:-1};

/* ================= companies ================= */
/* what the whole company is worth, in billions */
M.capOf=function(k){
 const x=this.S.board?.[k];if(!x||x.issuer==null)return 0;
 if(x.sh==null){
  const n=this.n(x.issuer),share=x.chip?.05:x.ai?.045:.018;
  x.sh=Math.max(.02,n.ec.gdp*share*(.65+.7*dice(this,'size'+k)))/Math.max(.1,x.price);
 }
 return x.sh*x.price;
};
/* What it should be worth, judging by the economy it lives in. Prices wander off and come back, so a boom can end. */
M.fairCap=function(k){
 const x=this.S.board[k],n=this.n(x.issuer);x.f0??=this.capOf(k)/Math.max(1,n.ec.gdp);
 let v=n.ec.gdp*x.f0*(.62+.76*n.ec.conf);
 if(x.chip){const l=this.S.foundry?.lands.find(l=>'c'+l.r===k);if(l)v*=(this.chipStop(l)?.6:.75+.22*l.lv)*Math.sqrt(this.S.foundry.px)}
 return v;
};
M.companies=function(i){
 const B=this.S.board||{};
 return Object.keys(B).filter(k=>B[k].issuer!=null&&(i==null||B[k].issuer===i)).map(k=>({k,x:B[k],cap:this.capOf(k)})).sort((a,b)=>b.cap-a.cap);
};

/* ================= billionaires ================= */
M.worth=function(z){let v=z.cash;for(const k in z.own)v+=z.own[k]*this.capOf(k);return v};
M.street=function(){
 const S=this.S;
 if(S.street)return S.street;
 this.listings();
 const T=S.street={ix:1000,h:[1000],mood:52,move:0,rich:[],tape:[],id:1};
 const home=this.me?.alive?this.me.i:null;
 // Two of the four well-known donors live in your country, so you meet them early. The others live abroad.
 const big=this.live().sort((a,b)=>b.ec.gdp-a.ec.gdp).map(n=>n.i);
 FOUR.forEach((nm,i)=>this.tycoon(nm,home!=null&&(i===0||i===2)?home:big.filter(j=>j!==home)[Math.floor(dice(this,nm)*Math.min(6,big.length-1))]??big[0],i));
 this.foundersFor();
 for(const z of T.rich)z.h=[+this.worth(z).toFixed(2)];
 return T;
};
M.tycoon=function(nm,home,donor){
 const T=this.S.street,r=rng(this,'born'+T.id),used=new Set(T.rich.map(z=>z.nm));
 while(!nm||used.has(nm)&&donor==null)nm=r.pick(D.FIRST)+' '+r.pick(D.LAST);
 const z={id:T.id++,nm,home,born:this.S.day-r.i(34,71)*360-r.i(0,359),k:r.pick(['builder','shark','showman','recluse','heir']),cash:+(1.5+6*r.f()).toFixed(2),own:{},fr:{},h:[]};
 if(donor!=null)z.don=donor;
 T.rich.push(z);return z;
};
D.tycoonKind={builder:['The builder','Would rather open a factory than sell one'],shark:['The shark','Buys companies the way others buy shoes'],showman:['The showman','Never far from a camera'],recluse:['The recluse','Has not been photographed in years'],heir:['The heir','Was born on third base']};
/* every sizeable company gets somebody behind it, as long as the club has room */
M.foundersFor=function(){
 const T=this.S.street,held=new Set(T.rich.flatMap(z=>Object.keys(z.own)));
 for(const {k,x} of this.companies()){
  if(held.has(k)||x.wide)continue;
  const here=T.rich.filter(z=>z.home===x.issuer).sort((a,b)=>Object.keys(a.own).length-Object.keys(b.own).length)[0];
  const r=rng(this,'founder'+k),room=T.rich.length<CLUB;
  const z=here&&Object.keys(here.own).length<(room?2:3)?here:room&&!T.rich.some(z=>z.home===x.issuer&&!Object.keys(z.own).length)?this.tycoon(null,x.issuer):null;
  if(!z){x.wide=1;continue}
  z.own[k]=+(.22+.33*r.f()).toFixed(3);held.add(k);
 }
};
M.richList=function(){const T=this.street();return T.rich.map(z=>({z,v:this.worth(z)})).sort((a,b)=>b.v-a.v)};
M.founderOf=function(k){let b=null;for(const z of this.S.street?.rich||[])if(z.own[k]&&(!b||z.own[k]>b.own[k]))b=z;return b};
M.favor=function(z,i){return z.fr[i]||0};
M.please=function(z,i,v){z.fr[i]=C(Math.round((z.fr[i]||0)+v),-100,100)};
M.tape=function(z,x,up,k){
 const T=this.S.street,t={d:this.S.day,x,u:up};if(z)t.z=z.id;if(k)t.k=k;T.tape.unshift(t);if(T.tape.length>18)T.tape.pop();
};
/* a push on one share price, on top of the monthly move */
M.nudge=function(k,v){const x=this.S.board?.[k];if(!x)return;x.price=C(x.price*(1+v),.1,1e6);x.change=(1+(x.change||0))*(1+v)-1};

/* ================= the player and the billionaires ================= */
const YEAR=360;
M.tycoonLock=function(z,act){
 const n=this.me,m=this.S.me,day=this.S.day;
 if(!z||!n||!this.authorizeTreasury(n))return 'Head of government required';
 const f=this.favor(z,n.i),cd=z.cd?.[act]>day?'Again '+this.date(z.cd[act]):'';
 if(cd)return cd;
 if(act==='invest')return m.pc<8?'Needs 8 influence':z.cash<this.investSize(n)?'Not enough cash on hand':f<-30?'Will not take your calls':this.warWith(z,n)?'Your countries are at war':'';
 if(act==='dinner')return m.pc<4?'Needs 4 influence':this.warWith(z,n)?'Your countries are at war':'';
 if(act==='break')return z.home!==n.i?'Lives outside your courts':!Object.keys(z.own).some(k=>this.S.board[k]?.issuer===n.i)?'No company here to split':m.pc<12?'Needs 12 influence':'';
 if(act==='move')return z.home===n.i?'Lives here already':f<40?'Needs a friendship of 40':m.pc<15?'Needs 15 influence':this.warWith(z,n)?'Your countries are at war':'';
 return '';
};
M.warWith=function(z,n){return z.home!==n.i&&!!this.war(z.home,n.i)};
M.investSize=n=>Math.max(.6,n.ec.gdp*.0035);
M.investOdds=function(z,n){return C(.52+this.favor(z,n.i)/160+(n.ec.conf-.5)*.6-(this.L(n,'corp')-2)*.11+(z.home===n.i?.08:0)+(z.k==='builder'?.12:0)-(this.atWar(n.i)?.12:0),.08,.94)};
M.tycoonAct=function(id,act){
 const T=this.street(),z=T.rich.find(z=>z.id===id),n=this.me,m=this.S.me;
 if(this.tycoonLock(z,act))return false;
 (z.cd??={})[act]=this.S.day+(act==='dinner'?90:YEAR);
 if(act==='dinner'){m.pc-=4;this.please(z,n.i,14);n.corr=C(n.corr+.002,0,1);return z.nm+' enjoyed the evening'}
 if(act==='invest'){
  m.pc-=8;const v=this.investSize(n);
  if(!this.r.chance(this.investOdds(z,n))){this.please(z,n.i,-2);return z.nm+' said no'}
  const x=this.best(n,'fac',1)[0]?.r||this.S.R[n.cap];
  z.cash-=v;x.fac+=.7+x.fac*.08;x.inf=C(x.inf+.15,1,10);this.please(z,n.i,-6);this.mod(n,'un',-.35,18,z.nm+'\'s factories');this.mod(n,'conf',.02,10,'new investment');
  for(const k in z.own)if(this.S.board[k].issuer===n.i){this.nudge(k,.05);break}
  this.tape(z,z.nm+' puts '+D.money(v)+' into '+x.nm,1);
  this.news('econ',n.i,z.nm+' Builds in '+x.nm,['The '+D.money(v)+' plant will hire from three towns. '+n.leader.nm+' cut the ribbon. '+z.nm+' held the scissors.'],{i:2,r:x.id});
  return z.nm+' builds in '+x.nm;
 }
 if(act==='break'){
  m.pc-=12;const k=Object.keys(z.own).filter(k=>this.S.board[k]?.issuer===n.i).sort((a,b)=>this.capOf(b)-this.capOf(a))[0],nm=this.S.board[k].name;
  this.nudge(k,-.24);z.own[k]=+(z.own[k]*.5).toFixed(3);z.cash+=this.capOf(k)*z.own[k];this.please(z,n.i,-60);
  n.appr=C(n.appr+3,0,100);if(n.blocs.work)n.blocs.work.s=C(n.blocs.work.s+6,0,100);if(n.blocs.biz)n.blocs.biz.s=C(n.blocs.biz.s-8,0,100);
  this.tape(z,nm+' is split by court order',-1,k);
  this.news('law',n.i,n.name+' Breaks Up '+nm,[z.nm+' must sell half of the company within the year. Shares fell by a quarter before lunch.','Lawyers expect the money to show up in the next campaign, on the other side.'],{i:2,r:n.cap});
  return nm+' is split in two';
 }
 if(act==='move'){m.pc-=15;const old=this.n(z.home);z.home=n.i;this.mod(n,'conf',.03,12,z.nm+' moved in');if(old?.alive)this.op(old.i,n.i,-4);this.tape(z,z.nm+' moves to '+n.name,1);
  this.news('econ',[n.i,old.i],z.nm+' Moves to '+n.name,['Two planes, four dogs and '+D.money(this.worth(z))+' landed in '+this.S.R[n.cap].nm+' this morning.'],{i:2,r:n.cap});return z.nm+' lives in '+n.name+' now'}
 return false;
};
/* one levy on every fortune in the country, at most every two years */
M.levyLock=function(n){
 const T=this.street();
 return !this.authorizeTreasury(n)?'Head of government required':T.levy>this.S.day?'Again '+this.date(T.levy):!T.rich.some(z=>z.home===n.i)?'No billionaires live here':this.S.me.pc<10?'Needs 10 influence':'';
};
M.levyYield=function(n){return sum(this.street().rich.filter(z=>z.home===n.i).map(z=>this.worth(z)*.08))};
M.levy=function(){
 const n=this.me,T=this.street();if(this.levyLock(n))return false;
 this.S.me.pc-=10;T.levy=this.S.day+YEAR*2;let v=0,left=[];
 for(const z of T.rich.filter(z=>z.home===n.i)){
  const due=this.worth(z)*.08,cash=Math.min(z.cash,due);z.cash-=cash;
  // The rest is paid in shares, which are sold the same week.
  for(const k in z.own){const own=z.own[k]*this.capOf(k);if(own>0)this.nudge(k,-.02)}
  if(due>cash){const rest=(due-cash)/Math.max(.01,this.worth(z)-z.cash);for(const k in z.own)z.own[k]=+(z.own[k]*(1-C(rest,0,.6))).toFixed(3)}
  v+=due;this.please(z,n.i,-35);
  if(dice(this,'flee'+z.id+'/'+this.S.mo)<.3){const to=this.haven(z);if(to){this.leave(z,to);left.push(z.nm)}}
 }
 D.payIn(n,'levy',v);n.appr=C(n.appr+2.5,0,100);this.mod(n,'conf',-.03,8,'the wealth levy');
 this.news('econ',n.i,n.name+' Taxes Its Billionaires',['The one-time levy brought in '+D.money(v)+'.'+(left.length?' '+D.list(left)+' left the country before the ink dried.':'')],{i:2,r:n.cap});
 return v;
};
/* the friendliest place to keep a fortune */
M.haven=function(z){
 const cost=b=>this.L(b,'corp')+this.L(b,'tax')*.5-(b.stab-50)/40;
 const L=this.live().filter(b=>b.i!==z.home&&!this.war(b.i,z.home)).sort((a,b)=>cost(a)-cost(b)).slice(0,4);
 return L[Math.floor(dice(this,'haven'+z.id+'/'+this.S.mo)*L.length)];
};
M.leave=function(z,to){
 const a=this.n(z.home);z.home=to.i;this.mod(a,'conf',-.025,10,z.nm+' left');this.tape(z,z.nm+' leaves '+a.name+' for '+to.name,-1);
 this.news('econ',[a.i,to.i],z.nm+' Leaves '+a.name+' for '+to.name,['The reason given was the weather. Company tax in '+to.name+' is '+D.LAWS.corp.lv[to.laws.corp.l].toLowerCase()+'.'],{i:this.isMe(a.i)||this.isMe(to.i)?2:1,r:to.cap,hist:false});
};

/* ================= your own companies ================= */
D.trades=[
 {k:'Works',s:'Steel, cars and concrete',on:'Pays well when factories are supplied and people are buying'},
 {k:'Logistics',s:'Ships, trucks and ports',on:'Pays more with every trade pact, less in wartime'},
 {k:'Power',s:'Plants and the grid',on:'Pays best when energy is dear'},
 {k:'Networks',s:'Phones, clouds and cables',on:'Pays more with research in signals and good schools'},
 {k:'Robotics',s:'Machines that build machines',on:'Needs AI chips. Rich with them, idle without'},
 {k:'Finance',s:'Loans, funds and fees',on:'Follows the mood on Wall Street, up and down'}
];
M.tradeWinds=function(n,t){
 const e=n.ec,T=this.street();
 return C([
  .25+.55*e.sat.m+.5*(e.conf-.3)+2.2*(e.D-1),
  .35+.055*this.pacts(n)+(this.warsOf(n.i).length?-.45:0),
  .55+.75*(this.S.px.n-.8),
  .3+.075*n.tech.sig+.16*(n.edu-1),
  n.hz?.stock.chips>0&&!n.hz.dark?.75+(n.nationalAI?.7:0)+.04*n.tech.ind:.05,
  .15+.017*T.mood
 ][t],.05,2.1);
};
M.bizCost=n=>Math.max(1,n.ec.gdp*.006);
M.bizLock=function(n){return !this.authorizeTreasury(n)?'Head of government required':(n.biz||[]).length>=5?'Five companies is the limit':n.ec.tre<this.bizCost(n)?'Needs '+D.money(this.bizCost(n)):''};
M.foundBiz=function(t){
 const n=this.me;if(!D.trades[t]||this.bizLock(n)||(n.biz||[]).some(b=>b.t===t))return false;
 const v=this.bizCost(n),r=rng(this,'biz'+n.i+'/'+t+'/'+this.S.day);
 D.payOnce(n,'biz',v);
 const b={id:this.S.uid++,t,nm:r.pick(['National','Summit','Union','Harbor','First','Northern','Civic','Royal','Granite','Beacon'])+' '+D.trades[t].k,v:+v.toFixed(3),lv:1,d:this.S.day,own:1,p:0,sum:0};
 (n.biz??=[]).push(b);this.tape(null,b.nm+' opens its doors',1);
 this.news('econ',n.i,b.nm+' Opens in '+this.S.R[n.cap].nm,['The state put in '+D.money(v)+'. '+D.trades[t].on+'.'],{i:1,r:n.cap,hist:false});
 return b;
};
const mine=(s,id)=>(s.me?.biz||[]).find(b=>b.id===id);
M.growLock=function(b){const n=this.me;return !this.authorizeTreasury(n)?'Head of government required':b.lv>=5?'As big as it gets':b.up>this.S.day?'Building until '+this.date(b.up):n.ec.tre<b.v*.6?'Needs '+D.money(b.v*.6):''};
M.growBiz=function(id){
 const b=mine(this,id);if(!b||this.growLock(b))return false;
 const v=b.v*.6;D.payOnce(this.me,'biz',v);b.v=+(b.v*1.6).toFixed(3);b.lv++;const x=b.key&&this.S.board[b.key];if(x){x.f0=(x.f0??this.capOf(b.key)/this.me.ec.gdp)*1.5;this.nudge(b.key,.12)}b.up=this.S.day+180;return b;
};
/* what the market would pay today */
M.bizValue=function(n,b){return b.key&&this.S.board[b.key]?this.capOf(b.key):b.v*C((.55+.55*this.tradeWinds(n,b.t))*(.55+.009*this.street().mood),.3,1.6)};
M.sellLock=function(b){return !this.authorizeTreasury(this.me)?'Head of government required':this.S.day-b.d<360?'Needs a year of books':this.bizBuyer(this.me,b)?'':'No buyer with enough cash'};
M.ipoLock=function(b){return !this.authorizeTreasury(this.me)?'Head of government required':b.key?'Trading on Wall Street':b.lv<2?'Grow it once first':this.S.day-b.d<360?'Needs a year of books':this.S.street?.mood<18?'Nobody is buying in this market':''};
M.goPublic=function(id){
 const n=this.me,b=mine(this,id);if(!b||this.ipoLock(b))return false;
 const cap=this.bizValue(n,b),got=cap*.49;b.key='g'+n.i+'_'+b.id;b.own=.51;
 this.S.board[b.key]={name:b.nm,price:100,issuer:n.i,sector:b.t,own:b.id,sh:cap/100,change:0,wide:1};
 D.payIn(n,'ipo',got);this.tape(null,b.nm+' goes public at '+D.money(cap),1,b.key);
 this.news('econ',n.i,b.nm+' Rings the Opening Bell',['Investors paid '+D.money(got)+' for 49% of the company. The state keeps control and 51% of the profit.'],{i:2,r:n.cap});
 return got;
};
/* the billionaire most likely to buy, and what they would pay */
M.bizBuyer=function(n,b){
 const ask=this.bizValue(n,b)*b.own;
 const L=this.street().rich.filter(z=>z.cash>=ask*.95&&this.favor(z,n.i)>-30&&!this.warWith(z,n)).sort((a,c)=>this.favor(c,n.i)-this.favor(a,n.i)||c.cash-a.cash);
 return L[0]&&{z:L[0],v:ask*(1+C(this.favor(L[0],n.i),0,60)/300)*.97};
};
M.sellBiz=function(id){
 const n=this.me,b=mine(this,id);if(!b||this.sellLock(b))return false;
 const o=this.bizBuyer(n,b);
 o.z.cash-=o.v;D.payIn(n,'ipo',o.v);n.biz=n.biz.filter(x=>x!==b);
 const k=b.key||'g'+n.i+'_'+b.id,cap=this.bizValue(n,b);
 const x=this.S.board[k]??={name:b.nm,price:100,issuer:n.i,sector:b.t,sh:cap/100,change:0,wide:1};delete x.own;x.sold=1;
 o.z.own[k]=b.key?.51:1;this.please(o.z,n.i,8);this.tape(o.z,o.z.nm+' buys '+b.nm+' for '+D.money(o.v),1,k);
 this.news('econ',n.i,o.z.nm+' Buys '+b.nm,['The treasury received '+D.money(o.v)+'. The new owner has promised to keep the name.'],{i:2,r:n.cap,hist:false});
 return o;
};
/* buying and selling shares in lots of your choosing, in billions */
M.buyShares=function(k,v){
 const n=this.me;if(this.listingLock(n,k,true)||!(v>0)||n.ec.tre<v)return false;
 const x=this.S.board[k],cap=this.capOf(k);
 D.payOnce(n,'assets',v);n.hz.holdings[k]=(n.hz.holdings[k]||0)+v/x.price;this.nudge(k,C(v/Math.max(.1,cap)*.25,0,.15));
 return true;
};
M.stakeOf=function(n,k){const x=this.S.board?.[k];return x&&x.issuer!=null?(n.hz.holdings[k]||0)*x.price/Math.max(.01,this.capOf(k)):0};

/* ================= the market month ================= */
M.streetMonth=function(){
 const S=this.S,T=this.street(),B=S.board||{},r=rng(this,'m'+S.mo),L=this.live();
 // Fortunes follow the companies. One that disappears takes its owner's money with it.
 for(const z of T.rich){
  for(const k in z.own)if(!B[k]){z.cash+=(z.last?.[k]||0)*.3;this.tape(z,z.nm+' writes off a company',-1);delete z.own[k];if(z.last)delete z.last[k]}
  if(!this.n(z.home)?.alive){const to=this.haven(z);if(to){z.home=to.i;this.tape(z,z.nm+' settles in '+to.name,0)}}
 }
 // Companies you own work every month.
 for(const n of L)if(n.biz?.length){
  let got=0,jobs=0;
  for(const b of n.biz.slice()){
   if(b.key&&!B[b.key]){n.biz=n.biz.filter(x=>x!==b);continue}
   const p=b.v*.0125*(this.tradeWinds(n,b.t)-.18)*b.own;b.p=+p.toFixed(4);b.sum=+((b.sum||0)+p).toFixed(3);got+=p;jobs+=b.lv;
  }
  if(got>0)D.payIn(n,'bizProfit',got);else if(got<0)D.payOnce(n,'biz',-got);
  if(jobs)this.mod(n,'un',-.04*jobs,1,'your companies');
 }
 // Shares pay a little every month. Your own positions do too.
 for(const z of T.rich){z.cash+=sum(Object.keys(z.own).map(k=>z.own[k]*this.capOf(k)))*.0028;z.cash*=.999}
 for(const n of L){let v=0;const h=n.hz?.holdings;if(h)for(const k in h)if(B[k]?.issuer!=null)v+=h[k]*B[k].price*.0024;if(v>1e-4)D.payIn(n,'dividends',v)}
 // New companies look for founders.
 this.foundersFor();
 // Two moves a month from people who can afford them.
 for(let i=0;i<2;i++){const z=T.rich.length?r.pick(T.rich):null;if(z)this.richMove(z,r)}
 // Senators cost money too.
 if(this.fundSenators)this.fundSenators(r);
 // Dividends leave the price, and the price drifts back toward what the company earns.
 for(const {k,cap} of this.companies())if(cap>0)this.nudge(k,-.0024-C(Math.log(cap/Math.max(.001,this.fairCap(k))),-1.6,1.6)*.045);
 // The index weighs every company by its size.
 let cap=0,up=0;for(const {k,x,cap:c} of this.companies()){cap+=c;up+=c*(x.change||0)}
 const mv=cap?up/cap:0;T.move=mv;T.ix=C(T.ix*(1+mv),50,1e7);T.h.push(+T.ix.toFixed(1));if(T.h.length>49)T.h.shift();
 T.mood=C(T.mood+(50+mv*1100-T.mood)*.22+(S.wars.length>3?-1:0),2,98);
 // Greed has a price.
 if(T.mood>70&&S.day>(T.safe||1080)&&r.chance(.05+(T.mood-70)*.006))this.streetCrash(r);
 for(const z of T.rich){z.last={};for(const k in z.own)z.last[k]=z.own[k]*this.capOf(k);z.h.push(+this.worth(z).toFixed(2));if(z.h.length>25)z.h.shift()}
 // Somebody who has lost nearly everything leaves the list, unless they are one of the four.
 for(const z of T.rich.slice())if(z.don==null&&this.worth(z)<.4){T.rich=T.rich.filter(x=>x!==z);this.tape(z,z.nm+' files for bankruptcy',-1)}
};
M.richMove=function(z,r){
 const S=this.S,B=S.board,home=this.n(z.home),own=Object.keys(z.own);if(!home?.alive)return;
 const act=r.weighted(['buy','sell','build','move','give','quiet'],k=>({buy:z.cash>1?(z.k==='shark'?2.4:1.3):0,sell:own.length>1||z.cash<.4?(z.k==='heir'?1.1:.7):.15,build:z.cash>this.investSize(home)?(z.k==='builder'?1.2:.45):0,move:this.L(home,'corp')>=3||home.stab<34?.5:.03,give:z.cash>3?(z.k==='showman'?.5:.2):0,quiet:1.4}[k]));
 if(act==='buy'){
  const pool=this.companies().filter(q=>(z.own[q.k]||0)<.5&&!this.war(q.x.issuer,z.home)).slice(0,24);if(!pool.length)return;
  const q=r.weighted(pool,q=>(z.own[q.k]?2:own.length>5?.02:1)*(q.x.issuer===z.home?1.6:.8)*(1+(q.x.change||0)*3>.2?1+(q.x.change||0)*3:.2)),held=sum(this.S.street.rich.map(y=>y.own[q.k]||0)),f=Math.min(.2,.9-held,z.cash*.7/Math.max(.05,q.cap));if(f<.02)return;
  const old=this.founderOf(q.k);z.cash-=f*q.cap;z.own[q.k]=+((z.own[q.k]||0)+f).toFixed(3);this.nudge(q.k,C(f*.35,.01,.07));
  this.tape(z,z.nm+' buys '+Math.round(f*100)+'% of '+q.x.name,1,q.k);
  if(old&&old!==z&&z.own[q.k]>old.own[q.k])this.news('econ',q.x.issuer,z.nm+' Takes Control of '+q.x.name,[old.nm+' was outvoted at a meeting that lasted nine minutes.'],{i:this.isMe(q.x.issuer)?2:1,r:this.n(q.x.issuer).cap,hist:false});
 }else if(act==='sell'){
  const k=r.pick(own.length?own:['']),x=B[k];if(!x)return;const f=z.own[k]*r.r(.25,.7);z.cash+=f*this.capOf(k)*.97;z.own[k]=+(z.own[k]-f).toFixed(3);if(z.own[k]<.02)delete z.own[k];this.nudge(k,-C(f*.3,.01,.08));this.tape(z,z.nm+' sells shares in '+x.name,-1,k);
 }else if(act==='build'){
  const v=this.investSize(home),x=this.best(home,'fac',1)[0]?.r;if(!x)return;z.cash-=v;x.fac+=.35+x.fac*.03;this.tape(z,z.nm+' builds in '+x.nm,1);
 }else if(act==='move'){const to=this.haven(z);if(to&&to.i!==z.home)this.leave(z,to)}
 else if(act==='give'){const v=z.cash*.12;z.cash-=v;home.hea=Math.min(4.5,home.hea+.03);home.edu=Math.min(4.5,home.edu+.02);this.tape(z,z.nm+' gives '+D.money(v)+' to hospitals in '+home.name,0)}
};
M.streetCrash=function(r){
 const S=this.S,T=S.street;T.safe=S.day+1800;T.crash=S.day;T.mood=9;
 for(const {k} of this.companies())this.nudge(k,-r.r(.16,.36));
 for(const n of this.live()){n.ec.shock+=.018+.006*this.L(n,'fdi');this.mod(n,'conf',-.05,10,'the Wall Street crash');if(n.bourse){n.bourse.price*=.8}}
 this.tape(null,'Black Monday: Wall Street loses a quarter of its value',-1);
 this.news('econ',this.live().slice(0,3).map(n=>n.i),'Wall Street Crashes',['Prices that had climbed for years came down between breakfast and lunch. Traders stopped answering their phones.','Banks everywhere are counting what they are owed. Every economy will feel it for a year.'],{i:3});
 if(this.me?.alive&&S.me.office==='head'){S.dec.push({k:'crash'});this.emit('decision')}
};
D.DEC.crash={
 t:()=>'Wall Street has crashed',
 x:(s,n)=>'The biggest banks in '+n.name+' say they have days, not weeks. Their owners are on the phone. So are the people who keep their savings there.',
 o:[
  ['Rescue the banks','Costs 1.5% of the economy. Confidence comes back, voters fume',(s,n)=>{D.payOnce(n,'bailout',n.ec.gdp*.015);s.mod(n,'conf',.09,14,'the rescue');n.ec.shock=Math.max(0,n.ec.shock-.02);n.appr=C(n.appr-5,0,100);for(const z of s.street().rich)if(z.home===n.i)s.please(z,n.i,25)}],
  ['Protect the savers, let the owners fall','Costs 0.6%. Popular, but your billionaires will not forget',(s,n)=>{D.payOnce(n,'bailout',n.ec.gdp*.006);s.mod(n,'conf',.04,12,'the savings guarantee');n.appr=C(n.appr+3,0,100);for(const z of s.street().rich)if(z.home===n.i){s.please(z,n.i,-25);z.cash*=.7}}],
  ['Let the market clear itself','Free today. A longer slump',(s,n)=>{n.ec.shock+=.02}]
 ]};

/* ================= hooks ================= */
/* a company you listed, or sold, stays on the board */
const listed=M.listed;
M.listed=function(b,x,k){return x.own!=null?!!b?.alive&&!!b.biz?.some(q=>q.key===k):x.sold?!!b?.alive:listed.call(this,b,x,k)};
const month=M.month;
M.month=function(){month.call(this);this.streetMonth()};
/* campaign money comes out of a real fortune, and the market watches how the favor ends */
const order=M.civicOrder;
M.civicOrder=function(n,k,i){
 const T=this.isMe(n.i)?this.street():this.S.street,who=k==='pact'?i:n.civicSec?.debt?.i,z=T?.rich.find(z=>z.don===who),ok=order.call(this,n,k,i);
 if(!ok||!z||!['pact','honor','refuse'].includes(k))return ok;
 const top=Object.keys(z.own).filter(k=>this.S.board[k]).sort((a,b)=>this.capOf(b)-this.capOf(a))[0];/* a company may have left the market */
 if(k==='pact'){z.cash=Math.max(.2,z.cash-2);this.please(z,n.i,12)}
 else if(k==='honor'){z.cash+=2;this.please(z,n.i,30);if(top){this.nudge(top,.09);this.tape(z,this.S.board[top].name+' jumps after a deal with '+n.name,1,top)}}
 else{this.please(z,n.i,-45);if(top){this.nudge(top,-.05);this.tape(z,this.S.board[top].name+' slips as '+n.name+' refuses '+z.nm,-1,top)}}
 return ok;
};
Object.assign(D.ui.bookNames,{biz:'State companies',bailout:'Bank rescue'});
if(D.ui.incomeNames)Object.assign(D.ui.incomeNames,{bizProfit:'Profit from your companies',ipo:'Company shares sold',levy:'Wealth levy',dividends:'Company dividends'});
})(globalThis.D);
