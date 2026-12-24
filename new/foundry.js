/* ==== foundry.js ==== AI chips come from a few places only. Whoever holds the ground makes the chips.
   Everybody else signs a trade pact and buys them, or comes and takes the land. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,sum=D.sum;
const BASE=D.chipBase=.48,SHELF=48,DEAL=720,RESTART=90;
D.chipLines=2;                       // chips a month from one production line
D.chipMax=3;                         // lines one foundry can grow to
D.chipAsk=[['Friendly',.75],['Fair',1],['Squeeze',1.6]];
const pick=(s,k)=>D.hash(s.S.seed+'/foundry/'+k)/4294967296;

/* ================= where the foundries stand ================= */
M.foundries=function(){
 const S=this.S;
 if(S.foundry)return S.foundry;
 const live=this.live(),want=live.length<=8?2:live.length<=15?3:4;
 // Industry matters a little and luck matters more, so it is not always the giants that hold the chips.
 const top=Math.max(1,...live.map(n=>n.ec.gdp)),score=n=>pick(this,n.i)+n.ec.gdp/top*.35;
 const order=live.slice().sort((a,b)=>score(b)-score(a)),got=[];
 for(const wide of [true,false])for(const n of order){
  if(got.length>=want)break;
  if(got.includes(n)||wide&&got.some(b=>this.neigh(b.i).includes(n.i)))continue;
  got.push(n);
 }
 S.foundry={px:1,was:1,deals:[],ask:{},ban:{},lands:got.map((n,i)=>{
  const own=this.own(n.i),pool=own.filter(x=>x.id!==n.cap&&x.ctrl===n.i);
  const x=(pool.length?pool:own).slice().sort((a,b)=>(b.fac+(this.G.land[b.id].coast?.6:0)+pick(this,'r'+b.id))-(a.fac+(this.G.land[a.id].coast?.6:0)+pick(this,'r'+a.id)))[0];
  return {r:x.id,lv:i<Math.ceil(want/2)?2:1,who:x.ctrl,hit:0};
 })};
 if(S.day)this.news('econ',got.map(n=>n.i),'The World Runs Out of Easy Chips',['The last small chip plants have closed. From now on every AI chip on Earth comes from '+D.list(S.foundry.lands.map(l=>S.R[l.r].nm+' in '+this.n(l.who).name))+'.','Countries without a foundry need a trade pact with one of them, or a reason to march.'],{i:3,r:S.foundry.lands[0]?.r});
 return S.foundry;
};
M.chipLand=function(r){return this.foundries().lands.find(l=>l.r===r)};
M.chipLands=function(i){return this.foundries().lands.filter(l=>this.S.R[l.r].ctrl===i)};
/* '' while the foundry runs, otherwise the reason it stands still */
M.chipStop=function(l){
 const x=this.S.R[l.r],day=this.S.day;
 if(x.fallout>day)return 'Closed by fallout';
 if(x.sg||this.S.fights.some(f=>f.r===l.r))return 'Fighting at the gates';
 if(x.dev>.55)return 'Too damaged to run';
 if(l.hit>day)return 'Restarting until '+this.date(l.hit);
 return '';
};
/* working lines a country controls */
M.lines=function(i){return sum(this.chipLands(i).map(l=>this.chipStop(l)?0:l.lv))};

/* ================= who may buy, and for how much ================= */
M.chipBan=function(seller,buyer){return !!this.foundries().ban[seller]?.includes(buyer)};
M.chipAccess=function(buyer,seller){
 if(buyer===seller)return 'Your own';
 const p=this.P(buyer,seller);
 if(this.war(buyer,seller))return 'You are at war';
 if(p.sa)return 'Sanctions stop the trade';
 if(this.chipBan(seller,buyer))return this.n(seller).name+' has banned chip sales to '+this.n(buyer).name;
 if(!p.tr&&!p.al)return 'Needs a trade pact';
 if(!this.isMe(seller)&&this.O(seller,buyer)<-35)return 'They refuse to sell to you';
 return '';
};
M.chipPrice=function(buyer,seller){
 const F=this.foundries(),ask=D.chipAsk[F.ask[seller]??1][1];
 return BASE*F.px*ask*(buyer!==seller&&this.P(buyer,seller).al?.8:1);
};
M.chipSellers=function(buyer){
 return this.live().filter(b=>b.i!==buyer&&this.lines(b.i)>0).map(b=>({b,why:this.chipAccess(buyer,b.i),price:this.chipPrice(buyer,b.i)})).sort((a,b)=>!!a.why-!!b.why||a.price-b.price);
};
/* the cheapest open door with chips on the shelf */
M.chipOffer=function(n){
 const o=this.chipSellers(n.i).find(o=>!o.why&&this.stores(o.b).chips>=3);
 return o&&{b:o.b,cost:3*o.price};
};
/* buying from one country by name */
M.buyChips=function(n,id){
 if(this.isMe(n.i)&&!this.authorizeTreasury(n))return false;
 const b=this.n(id),q=this.stores(n);
 if(!b?.alive||this.chipAccess(n.i,id)||q.chips>21||this.stores(b).chips<3)return false;
 const cost=3*this.chipPrice(n.i,id);if(n.ec.tre<cost)return false;
 D.payOnce(n,'chips',cost);D.payIn(b,'chipSales',cost);b.hz.stock.chips-=3;q.chips+=3;
 return true;
};
/* two years of deliveries at today's price */
M.chipDealLock=function(n,id){
 const F=this.foundries(),b=this.n(id);
 if(!this.authorizeTreasury(n))return 'Head of government required';
 if(!b?.alive||!this.lines(id))return 'No working foundry';
 const why=this.chipAccess(n.i,id);if(why)return why;
 if(F.deals.some(d=>d.a===n.i&&d.b===id))return 'Signed';
 return this.S.me.pc<6?'Needs 6 influence':'';
};
M.chipDeal=function(id){
 const n=this.me;if(!n||this.chipDealLock(n,id))return false;
 this.S.me.pc-=6;this.op(id,n.i,3);
 this.signChips(n.i,id,this.chipPrice(n.i,id));return true;
};
M.signChips=function(a,b,p){
 this.foundries().deals.push({a,b,q:2,p:+p.toFixed(4),until:this.S.day+DEAL});
 this.news('treaty',[a,b],this.n(b).name+' Will Supply '+this.n(a).name+' With AI Chips',['Two chips a month for two years at '+D.money(p)+' each. War, sanctions or an export ban would end it.'],{i:this.isMe(a)||this.isMe(b)?2:1,r:this.chipLands(b)[0]?.r??this.n(b).cap});
};
M.dropChips=function(d,why){
 const F=this.foundries();F.deals=F.deals.filter(x=>x!==d);
 if(this.isMe(d.a)||this.isMe(d.b))this.news('econ',[d.a,d.b],'Chip Contract Between '+this.n(d.b).name+' and '+this.n(d.a).name+' Ends',[why],{i:2,hist:false});
};

/* ================= running a foundry of your own ================= */
M.expandLock=function(n,l){
 if(!l||this.S.R[l.r].ctrl!==n.i)return 'Not yours';
 if(l.lv>=D.chipMax)return 'Fully built';
 if(l.grow)return 'Building until '+this.date(l.grow);
 return n.ec.tre<this.expandCost(l)?'Needs '+D.money(this.expandCost(l)):'';
};
M.expandCost=l=>4*l.lv;
M.expandFoundry=function(n,r){
 const l=this.chipLand(r);
 if(this.isMe(n.i)&&!this.authorizeTreasury(n)||this.expandLock(n,l))return false;
 D.payOnce(n,'industry',this.expandCost(l));l.grow=this.S.day+180;return true;
};
M.setChipAsk=function(k){
 const n=this.me;if(!this.authorizeTreasury(n)||!D.chipAsk[k])return false;
 this.foundries().ask[n.i]=k;return true;
};
M.toggleChipBan=function(id){
 const n=this.me,F=this.foundries();if(!this.authorizeTreasury(n)||id===n.i||!this.n(id)?.alive)return false;
 const L=F.ban[n.i]??=[];
 if(L.includes(id)){F.ban[n.i]=L.filter(i=>i!==id);this.op(id,n.i,4);return 'open'}
 L.push(id);this.op(id,n.i,-9);this.mem(id,n.i,'sanc',-9,n.name+'\'s chip ban',60);
 this.news('sanc',[n.i,id],n.name+' Bans Chip Sales to '+this.n(id).name,['No foundry under '+n.adj+' control may ship to '+this.n(id).name+'. Engineers there have a few months of stock.'],{i:2,r:n.cap});
 for(const d of F.deals.slice())if(d.b===n.i&&d.a===id)this.dropChips(d,'The export ban ends all deliveries.');
 return 'ban';
};

/* ================= the month ================= */
/* what a country wants on the shelf before it stops shopping */
M.chipWant=function(n){return 1+(n.nationalAI||n.hz?.offline||n.aiDue||n.compute?3:0)+(this.atWar(n.i)?1:0)};
M.foundryMonth=function(){
 const S=this.S,F=this.foundries(),L=this.live(),day=S.day;
 let full=0,make=0;
 for(const l of F.lands){
  const n=this.n(S.R[l.r].ctrl),stop=this.chipStop(l);
  if(l.grow&&l.grow<=day){delete l.grow;l.lv=Math.min(D.chipMax,l.lv+1);if(this.isMe(n.i))this.emit('toast','A new chip line opens in '+S.R[l.r].nm)}
  full+=l.lv;if(stop)continue;
  make+=l.lv;
  const q=this.stores(n);q.chips=Math.min(SHELF,q.chips+l.lv*D.chipLines);
  // Computer countries grow their foundry when they can afford to.
  if(!this.isMe(n.i)&&n.ec.tre>this.expandCost(l)*3&&!this.atWar(n.i)&&pick(this,'grow'+l.r+'/'+S.mo)<.04)this.expandFoundry(n,l.r);
 }
 // Every dark foundry makes the rest dearer.
 const ai=L.filter(n=>n.nationalAI).length;
 F.was=F.px;F.px+=(C(Math.pow(Math.max(1,full)/Math.max(.6,make),1.3)*(1+.03*ai),.7,3.4)-F.px)*.4;(F.h??=[]).push(+F.px.toFixed(2));if(F.h.length>37)F.h.shift();
 // Contracts come first.
 for(const d of F.deals.slice()){
  const a=this.n(d.a),b=this.n(d.b);
  if(!a.alive||!b.alive||d.until<=day){this.dropChips(d,'The two years are up.');continue}
  const why=this.chipAccess(d.a,d.b);
  if(why||!this.chipLands(d.b).length){this.dropChips(d,why||b.name+' has lost its foundry.');continue}
  const v=Math.min(d.q,this.stores(b).chips,24-this.stores(a).chips);
  if(v<=0||a.ec.tre<v*d.p)continue;
  b.hz.stock.chips-=v;a.hz.stock.chips+=v;D.payOnce(a,'chips',v*d.p);D.payIn(b,'chipSales',v*d.p);
 }
 // Phones, cars and factories need chips too. Private firms buy those, and the foundry's country takes its cut.
 const sellers=L.map(b=>[b,this.lines(b.i)]).filter(x=>x[1]);
 for(const n of L){
  const open=sellers.filter(([b])=>b===n||!this.chipAccess(n.i,b.i)),lines=sum(open.map(x=>x[1]));
  n.hz.dark=!lines;
  if(!lines){this.mod(n,'conf',-.02,1,'chip shortage');continue}
  for(const [b,k] of open){if(b===n)continue;D.payIn(b,'chipSales',n.ec.gdp/12*.0032*F.px*Math.sqrt(D.chipAsk[F.ask[b.i]??1][1])*k/lines);
   if(this.isMe(b.i)&&(F.ask[b.i]??1)!==1)this.op(n.i,b.i,F.ask[b.i]?-.5:.35)}
 }
 // Somebody without a foundry may ask yours for a contract.
 const me=this.me;
 if(me?.alive&&S.me.office==='head'&&this.lines(me.i)&&S.dec.length<2&&pick(this,'ask/'+S.mo)<.16){
  const pool=L.filter(b=>b!==me&&!this.lines(b.i)&&!this.chipAccess(b.i,me.i)&&!F.deals.some(d=>d.a===b.i));
  if(pool.length){const b=pool[Math.floor(pick(this,'who/'+S.mo)*pool.length)];S.dec.push({k:'chipAsk',a:b.i,p:+(this.chipPrice(b.i,me.i)*1.1).toFixed(3)});this.emit('decision')}
 }
};
/* checked every day: ground that changed hands takes its foundry along */
M.foundryDay=function(){
 const S=this.S,F=S.foundry;if(!F)return;
 for(const l of F.lands){
  const now=S.R[l.r].ctrl;if(now===l.who)continue;
  const was=l.who,war=this.war(was,now);l.who=now;delete l.grow;
  if(war)l.hit=S.day+RESTART;
  F.px=C(F.px+(war?.3:.05),.6,3.6);
  const a=this.n(now),b=this.n(was),x=S.R[l.r];
  this.news('econ',[now,was],a.name+' Takes the '+x.nm+' Chip Foundry',[war?'Engineers shut the lines down as the front reached them. '+a.name+' says they will run again within three months, for '+a.name+'.':'The foundry changes hands without a shot. Its customers now deal with '+a.name+'.','Whoever holds '+x.nm+' decides who gets '+l.lv*D.chipLines+' AI chips a month.'],{i:3,r:l.r});
  const y=S.board?.['c'+l.r];if(y){y.issuer=now;y.price=Math.max(.1,y.price*(war?.7:.95))}
  if(this.isMe(now))this.emit('toast','You hold the '+x.nm+' foundry. Economy → AI chips');
 }
};
D.DEC.chipAsk={
 t:(s,n,d)=>s.n(d.a).name+' wants your chips',
 x:(s,n,d)=>s.n(d.a).leader.nm+' offers '+D.money(d.p)+' a chip, two a month for two years. That is '+D.money(d.p*48)+' in all. You make '+s.lines(n.i)*D.chipLines+' a month and hold '+s.stores(n).chips+'.',
 o:[
  ['Sign the contract','Steady money, warmer relations',(s,n,d)=>{if(!s.chipAccess(d.a,n.i)){s.signChips(d.a,n.i,d.p);s.op(d.a,n.i,6)}}],
  ['Ask for a third more','They may walk away',(s,n,d)=>{if(s.chipAccess(d.a,n.i))return;if(s.r.chance(.5))s.signChips(d.a,n.i,d.p*1.33);else{s.op(d.a,n.i,-3);s.emit('toast',s.n(d.a).name+' walked away')}}],
  ['Turn them down','They will not like it',(s,n,d)=>s.op(d.a,n.i,-5)]
 ]};

/* ================= hooks ================= */
const init=M.initializeHorizons;
M.initializeHorizons=function(){init.call(this);this.foundries();this.listings()};
const industry=M.industryMonth;
M.industryMonth=function(){this.foundries();this.foundryMonth();return industry.call(this)};
const tick=M.worldTick;
M.worldTick=function(){const r=tick.apply(this,arguments);this.foundryDay();return r};
/* a country shut out of the chip trade starts to look at the ground they come from */
const casus=M.casus;
M.casus=function(a,b){
 const out=casus.call(this,a,b),F=this.S.foundry;if(!F)return out;
 const l=F.lands.find(l=>this.S.R[l.r].owner===b&&this.S.R[l.r].ctrl===b);
 if(!l||this.chipLands(a).length)return out;
 const v=this.n(a).hz?.dark||this.chipBan(b,a)?.2:.05;
 out.W.push(['need',v,'the chip foundry in '+this.S.R[l.r].nm,l.r]);out.W.sort((x,y)=>y[1]-x[1]);out.v+=v*this.S.set.aggr;
 return out;
};
/* the foundries are companies too */
const listings=M.listings,listed=M.listed,business=M.businessMonth;
M.listings=function(){
 const board=listings.call(this);
 if(this.S.foundry)for(const l of this.S.foundry.lands)board['c'+l.r]??={name:this.S.R[l.r].nm+' Semiconductor',price:140,issuer:this.S.R[l.r].ctrl,sector:'chip',chip:true};
 return board;
};
M.listed=function(b,x,k){return x.chip?!!b?.alive:listed.call(this,b,x,k)};
M.businessMonth=function(){
 business.call(this);
 const F=this.S.foundry;if(!F)return;const up=F.px/(F.was||F.px)-1;
 for(const [k,x] of Object.entries(this.S.board||{})){
  let extra=0;
  if(x.chip){const l=F.lands.find(l=>'c'+l.r===k);if(l)extra=C(up,-.2,.3)*.5+(this.chipStop(l)?-.05:.004)}
  else if(x.ai)extra=-C(up,-.2,.3)*.35-(this.n(x.issuer)?.hz?.dark?.03:0);
  if(!extra)continue;
  const old=x.price/(1+(x.change||0));x.price=C(x.price*(1+extra),.1,1e6);x.change=x.price/old-1;
 }
};
const advise=M.advise;
M.advise=function(){
 const L=advise.call(this),n=this.me,q=n.hz?.stock;if(!q)return L;
 const ai=n.nationalAI||n.hz.offline||n.aiDue||n.compute,makes=this.lines(n.i),deal=this.foundries().deals.some(d=>d.a===n.i);
 if(ai&&!makes&&!deal&&q.chips<4)L.push({w:q.chips<2?4.2:2,t:q.chips<2?'Your AI is about to run out of chips':'Chips are running low',s:n.hz.dark?'Nobody sells to you. Sign a trade pact with a chip country, or take a foundry.':'Sign a two-year supply deal.',go:'econ:chips'});
 return L.sort((a,b)=>b.w-a.w).slice(0,4);
};
Object.assign(D.ui.bookNames,{chips:'AI chips bought'});
if(D.ui.incomeNames)D.ui.incomeNames.chipSales='AI chips sold';
})(globalThis.D);
