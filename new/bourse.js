/* ==== bourse.js ==== Big companies trade on their home stock market. A country
   with a data center or a national AI also lists an AI company. Allies that
   share the same currency list each other's companies too. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
const brands=['Cortex','Lattice','Synapse','Axiom','Vector','Meridian','Helix','Quanta'];
const aiKey=n=>'a'+n.i+'_'+(n.rebel?.d||0);
const mix=(s,k)=>D.hash(s+'|'+k)/4294967296-.5;
/* a nation has an AI company once its data center is running */
M.aiFirm=function(n){return !!n?.alive&&!!(n.nationalAI||n.compute||n.hz?.offline)};
M.aiFirmName=function(n){return n.name+' '+brands[D.hash(this.S.seed+'/brand/'+n.i)%brands.length]+' AI'};
const listings=M.listings;
M.listings=function(){
 const board=listings.call(this);
 for(const n of this.live())if(this.aiFirm(n))board[aiKey(n)]??={name:this.aiFirmName(n),price:120,issuer:n.i,sector:'ai',ai:true};
 return board;
};
const listed=M.listed;
M.listed=function(b,x,k){return x.ai?this.aiFirm(b)&&aiKey(b)===k:listed.call(this,b,x,k)};
/* where a company trades: home, plus allies in the same currency union */
M.venues=function(k){
 const x=this.S.board?.[k];
 if(!x||x.issuer==null)return [];
 const a=this.n(x.issuer);if(!a?.alive)return [];
 const out=[a.i],z=this.zoneOf(a.i);
 if(z)for(const i of z.ids){
  if(i===a.i)continue;
  const b=this.n(i),p=this.P(a.i,i);
  if(b?.alive&&p.al&&!p.sa&&!this.war(a.i,i))out.push(i);
 }
 return out;
};
M.exchangeListings=function(n){
 const board=this.S.board||{},home=[],cross=[];
 for(const k of Object.keys(board)){
  const x=board[k];if(x.issuer==null)continue;
  if(x.issuer===n.i)home.push(k);else if(this.venues(k).includes(n.i))cross.push(k);
 }
 const order=(a,b)=>(board[b].ai?1:0)-(board[a].ai?1:0)||board[b].price-board[a].price;
 return {home:home.sort(order),cross:cross.sort(order)};
};
M.listingLock=function(n,k,buy){
 const x=this.S.board?.[k];
 if(!x)return 'Delisted';
 if(!this.authorizeTreasury(n))return 'Only the head of government can trade';
 if(buy){
  const b=this.n(x.issuer);
  if(b&&b!==n&&(this.war(n.i,b.i)||this.P(n.i,b.i).sa))return 'War or sanctions block purchases';
  if(n.ec.tre<.1)return 'Needs $100M';
 }else if(!n.hz?.holdings[k])return 'No shares held';
 return '';
};
M.tradeListing=function(n,k,buy){
 if(this.listingLock(n,k,buy))return false;
 return this.tradeAsset(n,k,buy);
};
/* AI companies ride the national program. Cross-listed companies reach
   more investors. Both apply after the regular monthly move. */
const businessMonth=M.businessMonth;
M.businessMonth=function(){
 businessMonth.call(this);
 const S=this.S,board=S.board||{};
 for(const [k,x] of Object.entries(board)){
  if(x.issuer==null)continue;
  const b=this.n(x.issuer);if(!b?.alive)continue;
  let extra=.003*(this.venues(k).length-1);
  if(x.ai)extra+=(b.nationalAI?.012:-.012)+(b.hz?.offline?-.05:0)+(this.cyberActive?.(b,'labs')?-.03:0)+mix(S.seed,k+'/ai/'+S.mo)*.06;
  if(!extra)continue;
  const old=x.price/(1+(x.change||0));
  x.price=C(x.price*(1+extra),.1,1e6);x.change=x.price/old-1;
 }
};
/* A market moves with the companies listed on it. */
const close=M.closeExchanges;
M.closeExchanges=function(){
 const S=this.S,board=S.board||{},pull={};
 for(const n of this.live()){
  const {home,cross}=this.exchangeListings(n),w=home.length+cross.length*.5;
  if(!w)continue;
  pull[n.i]=(D.sum(home.map(k=>board[k].change||0))+.5*D.sum(cross.map(k=>board[k].change||0)))/w*.3;
 }
 close.call(this);
 for(const n of this.live()){
  const v=pull[n.i],x=n.bourse;
  if(!x||!v||Math.abs(v)<1e-6)continue;
  const old=x.price/(1+x.move);
  x.price=C(x.price*(1+C(v,-.08,.08)),1,1e8);x.move=x.price/old-1;x.h[x.h.length-1]=x.price;
  x.why=[...x.why,['Listed companies',C(v,-.08,.08)]].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3);
 }
};
})(globalThis.D);
