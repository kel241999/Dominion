/* Campaign stores, civil defense and wartime command. Stocks are saved with industry. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
M.aiEconomy=function(n){
 return n.alive&&(n.ec.gdp>=.75||this.live().sort((a,b)=>b.ec.gdp-a.ec.gdp).slice(0,4).includes(n));
};
D.orders={
 rearm:{parts:4,metal:4,oil:3,copper:2},bomber:{parts:3,metal:3,oil:2,chips:1},
 corvette:{parts:2,metal:3,oil:1},production:{parts:1,metal:1}
};
D.armsOrder=level=>({parts:1+Math.floor(level/3),metal:2,copper:1,...(level>=4?{chips:1}:{})});
D.unitOrder=(t,l=1)=>{
 const heavy=['arm','ifv','air','helo','walker','battery'].includes(t);
 return {parts:l,metal:heavy?l+1:l,...(heavy||D.service(t)==='air'?{oil:1}: {copper:1}),
  ...(D.drones.includes(t)||t==='walker'?{chips:1}:{}),...(l>=2?{silicon:l-1}:{})};
};
D.systemOrder=z=>({parts:z.level,metal:z.level,copper:1,...(z.field==='aero'?{oil:2}:{}),
 ...(['ai','robot','cyber','space','auto'].includes(z.field)||z.aa?{chips:1}:{})});
M.stores=function(n){const q=this.horizon(n).stock;q.parts??=10;return q};
M.shortage=function(n,bill){
 const q=this.stores(n),k=Object.keys(bill).find(k=>q[k]<bill[k]);
 return k?'Need '+(bill[k]-q[k])+' more '+k+' · Economy / Resources':'';
};
M.issue=function(n,bill){
 if(this.shortage(n,bill))return false;
 const q=this.stores(n);for(const k in bill)q[k]-=bill[k];return true;
};
const prices={parts:.26,chips:.48,oil:.28,metal:.20,silicon:.17,copper:.16,water:.12};
M.offerImport=function(n,k){
 if(!Object.hasOwn(prices,k)||this.stores(n)[k]>21)return;
 // Chips come from the foundry countries only, see foundry.js.
 if(k==='chips'&&this.chipOffer)return this.chipOffer(n);
 const b=this.live().filter(b=>b!==n&&!this.war(n.i,b.i)&&!this.P(n.i,b.i).sa&&this.stores(b)[k]>=(k==='chips'?5:7))
 .sort((a,b)=>this.stores(b)[k]-this.stores(a)[k])[0];
 if(b)return {b,cost:3*prices[k]*(this.P(n.i,b.i).al?.8:1)};
};
M.buyInput=function(n,k,id,cost){
 if(this.isMe(n.i)&&!this.authorizeTreasury(n))return false;
 const o=this.offerImport(n,k);
 if(!o||o.b.i!==id||o.cost!==cost||n.ec.tre<cost)return false;
 D.payOnce(n,k==='chips'?'chips':'supplies',cost);D.payIn(o.b,k==='chips'?'chipSales':'exports',cost);
 this.stores(o.b)[k]-=3;this.stores(n)[k]+=3;return true;
};
M.partsOutput=function(n){
 return Math.min(5,Math.floor(D.sum(this.regs(n.i).map(x=>x.fac*(1-x.dev)))/3+n.mil.plants));
};
M.supplyMonth=function(n){
 const fronts=this.warsOf(n.i).filter(w=>!w.civil).map(w=>this.seaSupply(w,n.i));
 n.rationRate=fronts.length?C(1+2*(D.sum(fronts.map(f=>f.food))/fronts.length-1),.2,1.48):1;
 const q=this.stores(n);q.parts=Math.min(24,q.parts+this.partsOutput(n));
 if(this.isMe(n.i)||n.ec.tre<3)return;
 for(const k of ['parts','metal','copper','oil','chips','silicon']){
  if(q[k]>=(k==='chips'?this.chipWant?.(n)??1:3))continue;
  const o=this.offerImport(n,k);if(o&&n.ec.tre>o.cost+2)this.buyInput(n,k,o.b.i,o.cost);
 }
};
// A small number of countries start with strong local defense traditions.
M.civicProfile=function(n){
 const h=this.horizon(n);
 if(!h.civic){
  const key=i=>D.hash(this.S.seed+'/civil-defense/'+i);
  const strong=this.S.N.filter(b=>key(b.i)<key(n.i)).length<Math.max(1,Math.round(this.S.N.length/7));
  h.civic={base:strong?71:26+key(n.i)%31,next:0};
  this.decideGuns(n,'vote',true);
 }
 return h.civic;
};
M.resilience=function(n){
 return C(Math.round(this.civicProfile(n).base+n.stab*.26+n.pride*.25-n.wear*.22+(this.horizon(n).relations-60)*.10),0,100);
};
M.gunVote=function(n){
 const base=this.civicProfile(n).base;
 return Math.round(D.sum(Object.entries(n.blocs).map(([k,b])=>b.w*C(34+(base-45)*.76+
  22*D.BLOC[k].p.hawk+(b.s-50)*.16+this.L(n,'lib')*2+(this.atWar(n.i)?8:0),3,97))));
};
M.decideGuns=function(n,via,initial=false){
 const c=this.civicProfile(n);
 if(!['vote','court'].includes(via)||!initial&&(c.next>this.S.day||this.isMe(n.i)&&!this.authorizeTreasury(n)))return false;
 if(via==='vote'){
  const yes=this.gunVote(n);c.open=yes>50;c.reason='Referendum · '+yes+'% for open carry';
 }else{
  const yes=D.bench(this,n).filter(j=>D.hash(j.nm+'/carry')%100<28+j.lean*12+this.L(n,'lib')*3).length;
  c.open=yes>=4;c.reason='Supreme Court · '+yes+'–'+(7-yes)+' on open carry';
 }
 c.next=initial?0:this.S.day+1440;
 if(!initial)this.news('law',n.i,n.name+(c.open?' permits':' restricts')+' open carry',[c.reason],{i:2});
 return true;
};
M.militia=function(x){
 if(x.ctrl!==x.owner||x.gd)return false;
 const n=this.n(x.owner);return this.resilience(n)>=85&&this.civicProfile(n).open;
};
M.detain=function(n,by,name,rank,x){
 (this.S.captives??=[]).push({from:n.i,by,name,rank,day:this.S.day,place:x.nm});
 this.news('war',[n.i,by],rank+' '+name+' captured at '+x.nm,[this.n(by).name+' holds the prisoner until peace.'],{i:3,hist:true,r:x.id});
};
M.takeOfficers=function(f,win){
 const by=win?f.an:f.bn,x=this.S.R[f.r];
 for(const id of f[win?'B':'A']){
  const a=this.army(id);if(!a||!this.war(by,a.n)||a.u.length&&!this.r.chance(.16))continue;
  const g=this.officer(a);this.detain(this.n(a.n),by,g.nm,D.grades[D.grade(g)],x);
  a.rotation=(a.rotation||0)+1;delete a.officer;
  if(a.u.length){this.officer(a);a.mor=Math.max(.2,a.mor-.12)}
 }
};
M.asylumOptions=function(n){
 return this.allies(n.i).map(i=>this.n(i)).filter(b=>this.S.R[b.cap].ctrl===b.i&&!this.war(n.i,b.i))
 .map(b=>({b,cost:this.bond(n.i,b.i)>=70?0:Math.max(5,n.ec.gdp*.05)})).sort((a,b)=>a.cost-b.cost);
};
M.evacuate=function(n,id,price){
 const x=this.S.R[n.cap],o=this.asylumOptions(n).find(o=>o.b.i===id);
 if(!o||o.cost!==price||price>Math.max(0,n.ec.tre)||n.exile||!this.atWar(n.i)||x.ctrl!==n.i||
   this.isMe(n.i)&&!this.authorizeTreasury(n))return false;
 if(price){D.payOnce(n,'asylumFee',price);D.payIn(o.b,'asylumFee',price)}
 n.exile={host:id,name:n.leader.nm};
 for(const f of this.S.fights)for(const side of ['A','B'])if(f[side==='A'?'an':'bn']===n.i)f.command[side]=null;
 this.news('lead',[n.i,id],n.leader.nm+' relocates to '+o.b.name,[price?'Safe passage cost '+D.money(price)+'.':'A close personal friend waived the fee.'],{i:3,hist:true});
 return true;
};
M.capitalTaken=function(n,x){
 if(n.exile?.name===n.leader.nm)return;
 this.detain(n,x.ctrl,n.leader.nm,D.GOV[n.gov].head,x);this.leaderGone(n,'captured',x);
};
M.resolveCustody=function(){
 const S=this.S;
 if(S.captives?.length)S.captives=S.captives.filter(p=>{
  if(this.n(p.by).alive&&this.n(p.from).alive&&this.war(p.by,p.from))return true;
  this.news('peace',[p.from,p.by],p.name+' released',['Wartime detention ended.']);return false;
 });
 for(const n of S.N)if(n.exile){
  const {host,name}=n.exile;
  if(n.leader.nm!==name||!this.atWar(n.i)||!this.n(host)?.alive||!this.P(n.i,host).al||S.R[this.n(host).cap].ctrl!==host){
   delete n.exile;if(n.leader.nm===name)this.news('lead',n.i,name+' leaves exile',['The government has returned home.']);
  }
 }
};
// Joint exercises certify the two armed forces for two campaign years.
M.jointReady=function(a,b){
 if(a===b)return false;
 const p=this.P(a,b);
 return !!p.al&&!this.war(a,b)&&(p.drillUntil>this.S.day||Math.min(this.O(a,b),this.O(b,a))>=60);
};
M.exercise=function(a,b){
 if(a===b||!this.n(b)?.alive||!this.n(a)?.alive||!this.P(a,b).al||this.war(a,b)||
  this.isMe(a)&&!this.authorizeTreasury(this.n(a)))return false;
 const p=this.P(a,b),n=this.n(a);
 if(p.drillUntil>this.S.day||n.ec.tre<.5||![a,b].every(i=>this.S.armies.some(q=>q.n===i&&!q.f&&!q.mv&&q.u.length)))return false;
 D.payOnce(n,'exercises',.5);p.drillUntil=this.S.day+720;
 this.news('war',[a,b],n.name+' and '+this.n(b).name+' complete joint exercises',['Neighboring armies can reinforce each other until '+this.date(p.drillUntil)+'.']);
 return true;
};
M.jointSupport=function(group,lead,foe,x,w){
 if(!w||w.cf||w.unEnd)return;
 const side=w.A.includes(lead)?w.A:w.B;
 if(side.length<2)return;
 const near=this.G.adj[x.id].filter(e=>!e.sea).map(e=>e.r);
 const choices=this.S.armies.filter(a=>a.n!==lead&&side.includes(a.n)&&!a.f&&!a.mv&&!a.cd&&a.u.length&&
  this.canDeploy(a,x.id,foe)&&near.includes(a.r)&&!this.S.R[a.r].sg&&this.jointReady(lead,a.n)&&this.war(a.n,foe)===w&&
  this.canEnter(a.n,x.id,a.r)&&!this.foes(a.n,a.r).length&&(!this.isMe(a.n)||a.au));
 const best=choices.sort((a,b)=>this.aPow(b)-this.aPow(a))[0];
 if(best){best.r=x.id;group.push(best);return best}
};
})(globalThis.D);
