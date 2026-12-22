/* ==== coin.js ==== Every nation has its own money, and some share one.
   A currency is worth what the economy behind it is worth. Trade routes, treaties and a shared coin make trade cheaper. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.code=nm=>({solari:'SLR',kestrel:'KTL'})[nm]||nm.slice(0,3).toUpperCase();
const ZONE=['aurel','meridian','concord','unit'];

/* ================= unions ================= */
/* S.fx.u: [{id, nm, lead, ids, d}]. Members share one currency and one interest rate */
M.zones=function(){return (this.S.fx??={u:[]}).u};
M.zoneOf=function(i){return this.S.fx?.u.find(z=>z.ids.includes(i))||null};
M.coinName=function(n){return this.zoneOf(n.i)?.nm||n.cur};
/* the biggest economy in a union sets the tone */
M.zoneLead=function(z){return z.ids.map(i=>this.n(i)).sort((a,b)=>b.ec.gdp-a.ec.gdp)[0]};

/* ================= what a currency is worth ================= */
/* each line is in points of value, so the screen can show exactly why */
M.coinMean=function(){
  const c=this.cache;
  if(c.fxd!==this.S.day){const L=this.live(),k=L.length;c.fxd=this.S.day;c.fxm=[D.sum(L.map(b=>Math.log(Math.max(1,b.ec.gdp))))/k,D.sum(L.map(b=>Math.log(Math.max(.5,b.ec.gdp/Math.max(.5,this.pop(b.i))))))/k,L.reduce((a,b)=>b.ec.gdp>a.ec.gdp?b:a,L[0]).i]}
  return c.fxm;
};
M.coinWhy=function(n){
  const e=n.ec,[avg,apc,top]=this.coinMean(),pc=b=>b.ec.gdp/Math.max(.5,this.pop(b.i));
  return [
    /* size comes first, so the biggest economy has the strongest money and a small one has weak money */
    ['Size of the economy',.62*(Math.log(Math.max(1,e.gdp))-avg)],
    ['The biggest economy in the world',n.i===top?.14:0],
    ['Income per person',.1*(Math.log(Math.max(.5,pc(n)))-apc)],
    ['Inflation',-C((e.inf-2.5)*.016,-.04,.24)],
    ['Interest rates',C((e.rate-e.inf-1)*.012,-.08,.1)],
    ['Debt',-C((e.debt/Math.max(1,e.gdp)-.6)*.1,-.04,.16)],
    ['Stability',C((n.stab-56)*.004,-.14,.1)],
    ['Trade balance',C(e.bal/Math.max(1,e.gdp)*.8,-.07,.07)],
    ['War',this.atWar(n.i)?-.07:0],
    ['Default',e.ban>this.S.day?-.28:0]
  ];
};
M.coinFair=function(n){return Math.exp(D.sum(this.coinWhy(n).map(x=>x[1])))};
/* a union is worth its members, the big ones most of all, and a little more because so many people use it */
M.zoneFair=function(ids){
  const L=ids.map(i=>this.n(i)),w=L.map(n=>Math.pow(Math.max(1,n.ec.gdp),1.6)),all=D.sum(L.map(n=>n.ec.gdp)),big=Math.max(...L.map(n=>n.ec.gdp));
  return Math.exp(D.sum(L.map((n,i)=>w[i]*Math.log(this.coinFair(n))))/D.sum(w)+.2*Math.log(all/Math.max(1,big)));
};
M.coin=function(n){return n.fx??={v:+this.coinFair(n).toFixed(4),own:0,h:[],push:0}};
M.coinValue=function(n){const z=this.zoneOf(n.i);return z?z.v:this.coin(n).v};
/* how many units of b's money one unit of a's buys */
M.exchange$=function(a,b){return this.coinValue(a)/Math.max(.02,this.coinValue(b))};
/* above zero: the money is dearer than the economy behind it deserves */
M.coinGap=function(n){return n.fx?C(Math.log(this.coinValue(n)/Math.max(.02,n.fx.own||this.coinFair(n))),-.8,.8):0};
/* strong money keeps prices down and makes exports hard to sell. Weak money does the reverse */
const mget=M.mget;
M.mget=function(n,k){
  const s=mget.call(this,n,k);
  if(k==='dem')return s-.026*this.coinGap(n);
  if(k==='inf')return s-(this.zoneOf(n.i)?1.1:1.9)*this.coinGap(n);
  return s;
};

/* ================= trade between different monies ================= */
/* how easily a buys from b: shared money is easiest, a strong buyer pays less, and friends and sea lanes soften everything */
M.coinTrade=function(a,b,say){
  if(this.S.fx===undefined)return [];
  const A=this.n(a),B=this.n(b),p=this.P(a,b),z=this.zoneOf(a),L=[];
  if(z&&z===this.zoneOf(b))L.push(['Same currency',.08]);
  else{
    const gap=Math.log(this.coinValue(A)/Math.max(.02,this.coinValue(B))),soft=p.al?.35:p.tr?.6:1;
    L.push(['Changing money',p.tr||p.al?-.015:-.03]);
    L.push([gap>=0?'Your money goes far there':'Their money is dearer than yours',C(gap*.075,-.11,.07)*(gap<0?soft:1)]);
  }
  if((this.cache.nb??=this.nbTable())[a]?.has(b))L.push([say&&this.sea(a,b)?'Direct sea lane':'Shared border',.02]);
  return L;
};
M.nbTable=function(){return this.S.N.map(n=>new Set(n.alive?this.neigh(n.i):[]))};
M.sea=function(a,b){
  for(const r of this.S.R)if(r.owner===a)for(const e of this.G.adj[r.id])if(e.sea&&this.S.R[e.r].owner===b)return true;
  return false;
};
const access=M.access;
M.access=function(a,b){
  const v=access.call(this,a,b);if(!v||this.S.fx===undefined)return v;
  const t=this.cache.edge??=new Map(),k=a*64+b;let e=t.get(k);
  if(e===undefined)t.set(k,e=D.sum(this.coinTrade(a,b).map(x=>x[1])));
  return C(v+e,.02,1);
};

/* ================= joining, leaving, starting one ================= */
const ok=(s,a,b)=>a!==b&&a.alive&&b.alive&&!s.war(a.i,b.i)&&!s.P(a.i,b.i).sa;
M.zoneFit=function(n,z){
  /* what the members think of a newcomer, with reasons */
  const L=[],e=n.ec,ids=z.ids.filter(i=>i!==n.i),op=D.sum(ids.map(i=>this.O(i,n.i)))/Math.max(1,ids.length);
  L.push([op>=12?'Members like you':'Members are not sure about you',(op-12)/60]);
  L.push([e.inf<=5?'Prices are under control':'Inflation is too high',e.inf<=5?.12:-(e.inf-5)*.09]);
  const d=e.debt/Math.max(1,e.gdp);L.push([d<=.9?'Debt is manageable':'Too much debt',d<=.9?.1:-(d-.9)*.5]);
  L.push([n.stab>=50?'A stable government':'Too unstable',n.stab>=50?.08:-(50-n.stab)*.012]);
  const link=ids.filter(i=>this.P(n.i,i).tr||this.P(n.i,i).al).length;L.push([link?'Treaties with members':'No treaties with members',link?Math.min(.3,.12*link):-.15]);
  /* a shared currency is a neighborhood thing, and nobody wants to carry a partner who is far behind */
  const near=ids.some(i=>(this.cache.nb??=this.nbTable())[n.i]?.has(i));L.push([near?'Next door to a member':'Far from every member',near?.06:-.3]);
  const gap=Math.log(this.coinFair(n)/Math.max(.05,z.v));if(gap<-.15)L.push(['Your economy is far behind theirs',Math.max(-.6,(gap+.15)*.75)]);
  if(ids.some(i=>this.war(n.i,i)))L.push(['At war with a member',-3]);
  return {R:L.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),p:C(1/(1+Math.exp(-(D.sum(L.map(x=>x[1]))-.3)*4.2)),.02,.97)};
};
M.joinZone=function(n,z){
  if(this.zoneOf(n.i)||!z)return false;
  this.coin(n);z.ids.push(n.i);delete n.ec.policy;
  for(const i of z.ids)if(i!==n.i){this.op(i,n.i,5);this.op(n.i,i,5)}
  n.pride=C(n.pride-4,-80,80);n.ec.shock+=.008;
  this.news('econ',[n.i,this.zoneLead(z).i],`${n.name} Adopts the ${D.cap(z.nm)}`,[`Cash machines switched over at midnight. Old ${n.cur} notes can be exchanged until the end of the year.`,`${z.ids.length} nations now share one currency and one interest rate.`],{i:2,r:n.cap,hist:true});
  this.cache.fx=0;return true;
};
M.leaveZone=function(n,why){
  const z=this.zoneOf(n.i);if(!z)return false;
  z.ids=z.ids.filter(i=>i!==n.i);const fair=this.coinFair(n);
  n.fx.v=+(z.v*.55+fair*.45).toFixed(4);n.ec.shock+=.026;n.pride=C(n.pride+9,-80,80);n.fx.left=this.S.day;
  this.mod(n,'conf',-.05,12,'leaving the '+z.nm);
  for(const i of z.ids){this.op(i,n.i,-10);this.mem(i,n.i,'betray',-8,`${n.name} leaving the ${z.nm}`,90)}
  this.news('econ',[n.i,...z.ids.slice(0,2)],`${n.name} Leaves the ${D.cap(z.nm)}`,[`${why||'The government wants its own interest rates back.'} The ${n.cur} returns to wallets this week, and nobody is quite sure what it is worth.`,'Trade with the old partners continues, with more paperwork.'],{i:this.isMe(n.i)?3:2,r:n.cap,hist:true});
  if(z.ids.length<2)this.endZone(z);
  return true;
};
M.endZone=function(z){
  for(const i of z.ids){const n=this.n(i);if(n.alive)n.fx.v=z.v}
  this.S.fx.u=this.zones().filter(q=>q!==z);
  this.news('econ',z.ids.length?z.ids:[z.lead],`The ${D.cap(z.nm)} Is Retired`,['With nobody left to share it, the currency passes into the hands of collectors.'],{i:1});
};
M.startZone=function(lead,ids,quiet){
  const used=new Set([...this.zones().map(z=>z.nm),...(this.S.fx.old||[])]),nm=ZONE.find(x=>!used.has(x));if(!nm||ids.length<2)return null;
  const z={id:this.S.uid++,nm,lead,ids:ids.slice(),d:this.S.day,v:1};
  for(const i of ids){const n=this.n(i);this.coin(n);delete n.ec.policy}
  z.v=+this.zoneFair(ids).toFixed(4);z.h=[];this.zones().push(z);(this.S.fx.old??=[]).push(nm);
  if(!quiet)this.news('econ',ids,`A New Shared Currency: The ${D.cap(nm)}`,[`${D.list(ids.map(i=>this.n(i).name))} will pay each other with the same money.`,`${this.n(lead).name} has the largest economy of the group, so its voice counts most when rates are set.`],{i:3,r:this.n(lead).cap,hist:true});
  return z;
};
/* neighbors on good terms, as candidates for a shared coin */
M.zonePartners=function(n){
  return this.live().filter(b=>ok(this,n,b)&&!this.zoneOf(b.i)&&(this.P(n.i,b.i).tr||this.P(n.i,b.i).al)&&(this.O(b.i,n.i)+this.O(n.i,b.i))/2>6).sort((a,b)=>this.O(b.i,n.i)-this.O(a.i,n.i));
};
/* two regional currencies on day one, with neighbors who prefer their own. The biggest economy of all keeps its own money */
M.firstZones=function(){
  this.S.fx??={u:[]};
  const L=this.live(),free=new Set(L.filter(n=>n.i!==this.coinMean()[2]).map(n=>n.i)),r=new D.Rng(this.S.seed+'/coins'),want=L.length>=18?2:L.length>=8?1:0;
  for(const a of L.slice().sort((x,y)=>y.ec.gdp-x.ec.gdp)){
    if(this.zones().length>=want)break;
    if(!free.has(a.i)||!D.GOV[a.gov].demo)continue;
    const G=this.G.land,c=G[a.cap],near=L.filter(b=>b!==a&&free.has(b.i)&&D.GOV[b.gov].demo&&ok(this,a,b)&&this.O(a.i,b.i)>-12&&D.dist(G[b.cap].x,G[b.cap].y,c.x,c.y)<640)
      .sort((x,y)=>D.dist(G[x.cap].x,G[x.cap].y,c.x,c.y)-this.O(a.i,x.i)*4-D.dist(G[y.cap].x,G[y.cap].y,c.x,c.y)+this.O(a.i,y.i)*4).slice(0,r.i(2,3));
    if(near.length<2)continue;
    const ids=[a.i,...near.map(b=>b.i)];this.startZone(a.i,ids,true);ids.forEach(i=>free.delete(i));
  }
};

/* ================= the player's tools ================= */
D.COIN_MOVES={
  defend:{t:'Defend it',s:'Buy your own currency with reserves. Worth 8% more within weeks',c:n=>n.ec.gdp*.004},
  slide:{t:'Let it slide',s:'Worth 8% less. Exports sell better, prices at home climb',c:()=>0}
};
M.coinMove=function(k){
  const m=this.S.me,n=this.me,o=D.COIN_MOVES[k];
  if(!o||m.office!=='head'||this.zoneOf(n.i)||(n.fx.wait||0)>this.S.day||n.ec.tre<o.c(n))return false;
  D.payOnce(n,'currency',o.c(n));n.fx.wait=this.S.day+180;n.fx.push=C((n.fx.push||0)+(k==='defend'?.16:-.16),-.4,.4);
  n.fx.v=+(n.fx.v*(k==='defend'?1.03:.97)).toFixed(4);
  if(k==='slide')for(const b of this.live())if(b!==n&&this.P(n.i,b.i).tr)this.op(b.i,n.i,-1.5);
  this.news('econ',n.i,k==='defend'?`Central Bank Steps In to Defend the ${D.cap(n.cur)}`:`${n.name} Lets the ${D.cap(n.cur)} Fall`,[k==='defend'?'Traders who bet against it had a very bad morning.':'Exporters are cheering. Anyone booking a holiday abroad is not.'],{r:n.cap});
  return true;
};
M.askZone=function(z){
  const m=this.S.me,n=this.me;
  if(m.office!=='head'||this.zoneOf(n.i)||m.pc<15||(n.fx.ask||0)>this.S.day)return null;
  m.pc-=15;n.fx.ask=this.S.day+240;
  const yes=this.r.chance(this.zoneFit(n,z).p);
  if(yes)this.joinZone(n,z);
  return yes;
};
M.quitZone=function(){
  const m=this.S.me,n=this.me;if(m.office!=='head'||!this.zoneOf(n.i)||m.pc<15)return false;
  m.pc-=15;return this.leaveZone(n);
};
M.foundZone=function(ids){
  const m=this.S.me,n=this.me,P=this.zonePartners(n).map(b=>b.i),L=ids.filter(i=>P.includes(i));
  if(m.office!=='head'||this.zoneOf(n.i)||m.pc<25||!L.length)return null;
  m.pc-=25;n.fx.ask=this.S.day+240;
  const yes=L.filter(i=>this.r.chance(C(.42+(this.O(i,n.i)-10)/90+(this.P(n.i,i).al?.15:0),.08,.95)));
  if(!yes.length)return [];
  this.startZone(n.i,[n.i,...yes]);m.leg+=6;
  return yes;
};

/* ================= the months ================= */
M.coinMonth=function(){
  const S=this.S;if(!S.fx)this.firstZones();
  this.cache.nb=null;this.cache.edge=null;
  const r=new D.Rng([S.seed,'fx',S.day].join('/'));
  for(const n of this.live()){
    const f=this.coin(n),fair=this.coinFair(n);
    f.own=+(f.own?f.own+(fair-f.own)*.25:fair).toFixed(4);
    f.push=Math.abs(f.push||0)<.004?0:+((f.push||0)*.9).toFixed(4);
    if(!this.zoneOf(n.i)){const to=fair*Math.exp(f.push);f.v=+C(f.v+(to-f.v)*.14+f.v*r.gauss(0,.006),.02,40).toFixed(4)}
  }
  for(const z of this.zones()){
    z.ids=z.ids.filter(i=>this.n(i).alive);if(z.ids.length<2){this.endZone(z);continue}
    const L=z.ids.map(i=>this.n(i)),w=D.sum(L.map(n=>n.ec.gdp)),to=this.zoneFair(z.ids);
    z.v=+C(z.v+(to-z.v)*.12+z.v*r.gauss(0,.005),.02,40).toFixed(4);z.lead=this.zoneLead(z).i;
    /* one rate for everybody, set by the group and weighted by size */
    const boss=this.n(z.lead),own=boss.ec.policy;
    z.rate=own??D.sum(L.map(n=>n.ec.gdp*D.ownRate(n.ec)))/w;
    for(const n of L)n.ec.zone=+z.rate.toFixed(3);
    (z.h??=[]).push(z.v);if(z.h.length>72)z.h.shift();
  }
  for(const n of this.live()){if(!this.zoneOf(n.i))delete n.ec.zone;n.fx.h.push(+this.coinValue(n).toFixed(3));if(n.fx.h.length>72)n.fx.h.shift()}
  if(S.day%90===0)this.coinPolitics();
};
/* governments change their minds about sharing money */
M.coinPolitics=function(){
  const r=this.r,room=()=>D.sum(this.zones().map(z=>z.ids.length))<this.live().length*.45;/* most nations like their own money */
  for(const n of this.live()){
    if(this.isMe(n.i)&&this.S.me.office==='head')continue;
    const z=this.zoneOf(n.i),f=n.fx;
    if(z){
      const at=z.ids.some(i=>i!==n.i&&this.war(n.i,i)),cold=D.sum(z.ids.filter(i=>i!==n.i).map(i=>this.O(n.i,i)))/Math.max(1,z.ids.length-1),gap=Math.abs(this.coinGap(n));
      const p=(at?.6:0)+C((-cold-12)*.004,0,.1)+C((gap-.4)*.06,0,.03)+(['firebrand','hawk'].includes(n.leader.k)&&n.pride>8?.012:0)+(n.ec.ban>this.S.day?.05:0);
      if(p>0&&r.chance(p))this.leaveZone(n,at?'You cannot share a currency with a country you are fighting.':gap>.4?'The shared currency never fit an economy like this one.':null);
    }else if(this.S.day-(f.left||-9999)>1800&&D.GOV[n.gov].demo&&n.i!==this.coinMean()[2]&&room()&&r.chance(.015)){
      const q=this.zones().filter(z=>z.ids.length<5&&z.ids.some(i=>(this.cache.nb??=this.nbTable())[n.i]?.has(i))).sort((a,b)=>this.zoneFit(n,b).p-this.zoneFit(n,a).p)[0];
      if(q&&!(this.S.me&&q.lead===this.S.me.n)&&r.chance(this.zoneFit(n,q).p))this.joinZone(n,q);
      else if(!q&&this.zones().length<3){const P=this.zonePartners(n).slice(0,3).filter(b=>!this.isMe(b.i)&&D.GOV[b.gov].demo);if(P.length>=2)this.startZone(n.i,[n.i,...P.map(b=>b.i)])}
    }
  }
};
const step=M.month;
M.month=function(){step.call(this);this.coinMonth()};
/* a union sets one interest rate for all its members */
D.ownRate=e=>e.policy??D.autoRate(e);
D.policyRate=e=>e.zone??D.ownRate(e);
const bank=M.bankOrder;
M.bankOrder=function(n,k,v){
  const z=n&&this.zoneOf(n.i);
  if(z&&k!=='reserve'&&z.lead!==n.i)return false;
  const r=bank.call(this,n,k,v);
  if(r&&z)for(const i of z.ids)this.n(i).ec.zone=D.ownRate(n.ec);
  return r;
};
})(globalThis.D);
