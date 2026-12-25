/* ==== seazones.js ==== The oceans can be held. Every world's water is cut into named sea zones. Warships go out on patrol,
   the strongest patrol holds the zone, and the holder earns from the trade that sails through and can blockade the enemies it is at war with.
   The zones themselves come from the map, so only patrols and holders are saved, under the name of the sea. Old campaigns start with every sea unclaimed. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.SEA={cut:.02,cap:.01,run:.01,home:1.15,take:1.25,close:.8,min:1};
const NAMES=['Boreal Ocean','Sunset Ocean','Tempest Ocean','Coral Ocean','Austral Ocean','Lantern Sea','Jade Sea','Sea of Glass','Amber Sea','Windward Sea','Silver Sea'];
/* ---------------- the zones ---------------- */
function build(G){
 const cells=G.cells,wet=cells.filter(c=>!c.land),list=(G.shape===5?[{nm:'Meridian Ocean',x:500,y:699}]:G.oceans).map(o=>({nm:o.nm,x:o.x,y:o.y,named:true}));
 /* the smaller worlds have no names on their water, or only one: find the widest open places for them */
 if(list.length<5){
  const inner=wet.filter(c=>c.x>70&&c.x<G.W-70&&c.y>50&&c.y<G.H-50);
  for(const nm of new D.Rng('zones:'+G.seed).shuffle(NAMES.slice())){
   if(list.length>=5)break;
   let best=null,score=0;
   for(const c of inner){
    const sep=Math.min(700,...list.map(o=>D.dist(c.x,c.y,o.x,o.y)));if(sep<330)continue;
    const gap=Math.min(170,...G.land.map(z=>D.dist(z.x,z.y,c.x,c.y))),v=gap+sep*.12;if(v>score){score=v;best=c}
   }
   if(!best)break;list.push({nm,x:best.x,y:best.y});
  }
 }
 /* water spreads from each name until the zones meet, never across land */
 const of=new Array(cells.length).fill(-1),far=new Array(cells.length).fill(Infinity),open=[];
 list.forEach((z,i)=>{let best=null,m=1e9;for(const c of wet){const d=D.dist(c.x,c.y,z.x,z.y);if(d<m&&of[c.id]<0){m=d;best=c}}if(best){of[best.id]=i;far[best.id]=0;open.push(best.id)}});
 while(open.length){
  let k=0;for(let j=1;j<open.length;j++)if(far[open[j]]<far[open[k]])k=j;
  const id=open.splice(k,1)[0],c=cells[id];
  for(const q of c.nb){const v=cells[q];if(!v||v.land)continue;const d=far[id]+D.dist(c.x,c.y,v.x,v.y);if(d<far[q]-1e-6){if(far[q]===Infinity)open.push(q);else if(!open.includes(q))open.push(q);far[q]=d;of[q]=of[id]}}
 }
 for(const z of list){z.cells=[];z.shore=[];z.next=[]}
 for(const c of wet)if(of[c.id]>=0)list[of[c.id]].cells.push(c.id);
 const touch=G.land.map(c=>[...new Set(c.nb.filter(q=>cells[q]&&!cells[q].land&&of[q]>=0).map(q=>of[q]))]);
 touch.forEach((L,r)=>L.forEach(i=>list[i].shore.push(r)));
 for(const c of wet)for(const q of c.nb){const a=of[c.id],b=of[q];if(a>=0&&b>=0&&a!==b&&!list[a].next.includes(b))list[a].next.push(b)}
 list.forEach((z,i)=>z.i=i);
 return {list:list,of,touch,size:G.land.length};
}
D.seaZones=G=>G._sz&&G._sz.size===G.land.length?G._sz:(G._sz=build(G));
/* the zone at a place on the map, or null on land and on closed-in water */
D.zoneAt=function(G,x,y){
 let best=null,m=1e9;for(const c of G.cells){const d=(c.x-x)**2+(c.y-y)**2;if(d<m){m=d;best=c}}
 if(!best||best.land)return null;const Z=D.seaZones(G),i=Z.of[best.id];return i>=0?Z.list[i]:null;
};
M.seas=function(){return D.seaZones(this.G).list};
M.seaNamed=function(nm){return this.seas().find(z=>z.nm===nm)||null};
/* ---------------- patrols ---------------- */
M.patrolAt=function(n,z){return n.seaPat?.[z.nm]||0};
M.patrolled=function(n){return n.seaPat?D.sum(Object.values(n.seaPat)):0};
M.patrolFree=function(n){return Math.max(0,this.navy(n)-this.patrolled(n))};
M.onShore=function(i,z){return z.shore.some(r=>this.S.R[r].ctrl===i)};
/* a fleet reaches the seas off its own coast, and the ones beside a sea it already holds */
M.seaReach=function(n,z){return this.onShore(n.i,z)||z.next.some(j=>this.zoneHeld(this.seas()[j])?.by===n.i)};
M.setPatrol=function(n,z,k){
 k=Math.max(0,Math.round(k));const had=this.patrolAt(n,z);
 if(k>had&&(!this.seaReach(n,z)||k-had>this.patrolFree(n)))return false;
 const p=n.seaPat??={};if(k)p[z.nm]=k;else delete p[z.nm];this._sea=null;return true;
};
/* ships that were sunk cannot patrol, and a coast that was lost cannot supply them */
M.trimPatrols=function(n){
 const p=n.seaPat;if(!p)return;
 for(const nm in p){const z=this.seaNamed(nm);if(!z||!this.coastal(n.i)||!this.seaReach(n,z))delete p[nm]}
 let over=this.patrolled(n)-this.navy(n);
 while(over-->0){const nm=Object.keys(p).sort((a,b)=>p[b]-p[a])[0];if(!nm)break;if(--p[nm]<=0)delete p[nm]}
};
M.zoneForce=function(n,z){const k=this.patrolAt(n,z);return k?k*D.seaBonus(n)*(1+.05*n.tech.mil)*(this.onShore(n.i,z)?D.SEA.home:1):0};
M.zonePower=function(z){return this.live().map(n=>({n:n.i,k:this.patrolAt(n,z),f:this.zoneForce(n,z)})).filter(q=>q.f>0).sort((a,b)=>b.f-a.f||a.n-b.n)};
M.zoneHeld=function(z){const h=this.S.seaZ?.[z.nm];return h&&this.n(h.by)?.alive?h:null};
/* ---------------- what a zone is worth ---------------- */
/* each nation's trade, in billions a month, sails through the seas its coast lies on */
M.seaTable=function(){
 const S=this.S,Z=D.seaZones(this.G);if(this._sea?.day===S.day)return this._sea;
 const share=S.N.map(()=>new Array(Z.list.length).fill(0));
 for(let r=0;r<Z.touch.length;r++)for(const i of Z.touch[r])share[S.R[r].ctrl][i]+=1/Z.touch[r].length;
 const trade=S.N.map((n,i)=>{let v=0;if(n.alive)for(let j=0;j<S.N.length;j++)v+=(S.flow[i]?.[j]||0)+(S.flow[j]?.[i]||0);return v/12});
 const value=Z.list.map(()=>0);
 share.forEach((L,i)=>{const t=D.sum(L);L.forEach((v,j)=>{L[j]=t?v/t:0;value[j]+=L[j]*trade[i]})});
 return this._sea={day:S.day,share,value};
};
M.zoneTrade=function(z){return this.seaTable().value[z.i]};
/* one sea never brings in more than 1% of the holder's economy, so a small nation cannot live off a patrol alone */
M.zoneIncome=function(z,i){const h=this.zoneHeld(z),n=this.n(i??h?.by),v=this.zoneTrade(z)*D.SEA.cut;return (n?Math.min(v,n.ec.gdp/12*D.SEA.cap):v)*(h?.con!=null?.5:1)};
/* the holder's enemies in war with a coast here: the ports a blockade would shut */
M.zoneFoes=function(z,by){return this.live().filter(b=>b.i!==by&&this.war(by,b.i)&&!this.war(by,b.i).civil&&!this.cfire(by,b.i)&&this.onShore(b.i,z))};
/* how much of a nation's coast lies behind blockades, from 0 to 1 */
M.seaChoke=function(i){
 const H=this.S.seaZ;if(!H)return 0;let v=0;
 for(const nm in H)if(H[nm].blk){const z=this.seaNamed(nm),h=z&&this.zoneHeld(z);if(h&&this.zoneFoes(z,h.by).some(b=>b.i===i))v+=this.seaTable().share[i][z.i]}
 return C(v,0,1);
};
M.canBlockade=function(n,z){const h=this.zoneHeld(z);return !!(h&&h.by===n.i&&this.zoneFoes(z,n.i).length)};
M.blockade=function(n,z,on){
 const h=this.zoneHeld(z);if(!h||h.by!==n.i||on&&!this.canBlockade(n,z))return false;
 if(!!h.blk===!!on)return false;
 if(on){h.blk=this.S.day||1;const L=this.zoneFoes(z,n.i),me=[n.i,...L.map(b=>b.i)].some(i=>this.isMe(i));
  this.news('war',[n.i,...L.map(b=>b.i)],`${n.adj} Warships Blockade the ${z.nm}`,[`Freighters bound for ${D.list(L.map(b=>b.name))} are being turned back.`,'The blockade lasts as long as the patrols hold the sea.'],{i:me?3:1,r:L[0].cap,hist:me});
 }else delete h.blk;
 return true;
};
/* ---------------- money ---------------- */
const books=M.books;
M.books=function(n,L){
 const o=books.call(this,n,L),k=this.patrolled(n);
 if(this.S.seaZ){let v=0;for(const z of this.seas())if(this.zoneHeld(z)?.by===n.i)v+=this.zoneIncome(z);if(v)o.rb['Sea zones']=v}
 if(k)o.xb.patrols=k*D.SEA.run;
 return o;
};
const access=M.access;
M.access=function(a,b){
 const v=access.call(this,a,b);if(!v||!this.S.seaZ)return v;
 /* read for every pair in the world, so once a day is enough */
 if(this._choke?.day!==this.S.day)this._choke={day:this.S.day,v:this.S.N.map((n,i)=>n.alive?this.seaChoke(i):0)};
 return v*(1-.4*Math.max(this._choke.v[a]||0,this._choke.v[b]||0));
};
/* ---------------- who holds what ---------------- */
M.settleZone=function(z){
 const S=this.S,H=S.seaZ??={},P=this.zonePower(z),old=this.zoneHeld(z);if(H[z.nm]&&!old)delete H[z.nm];
 const mine=old&&P.find(q=>q.n===old.by),rivals=i=>P.filter(q=>q.n!==i&&!this.pal(q.n,i));
 let by=null;
 if(P.length&&P[0].k>=D.SEA.min){
  const top=mine&&mine.f>=P[0].f/D.SEA.take?mine:P[0],r=rivals(top.n)[0];
  /* a holder stays until someone is clearly stronger. An empty sea needs a clear lead too */
  if(top===mine||!r||top.f>=r.f*D.SEA.take)by=top.n;
 }
 if(by==null){
  if(old){delete H[z.nm];this.zoneNews(z,null,old.by)}
 }else{
  if(!old||old.by!==by){H[z.nm]={by,d:S.day};this.zoneNews(z,by,old?old.by:null)}
  const h=H[z.nm],me=P.find(q=>q.n===by),r=rivals(by)[0];
  if(r&&r.f>=me.f*D.SEA.close)h.con=r.n;else delete h.con;
  if(h.blk&&!this.zoneFoes(z,by).length)delete h.blk;
 }
 this._sea=this._choke=null;
};
M.zoneNews=function(z,by,was){
 if(this.isMe(by)||this.isMe(was))this.emit('toast',by==null?`You lost the ${z.nm}`:this.isMe(by)?`You hold the ${z.nm}`:`${this.n(by).name} took the ${z.nm}`);
 if(by==null||was==null)return;
 const n=this.n(by),o=this.n(was);
 this.news('war',[by,was],`${n.name} Takes Control of the ${z.nm}`,[`${n.adj} patrols now outnumber the ${o.adj} ships there. The trade that sails through pays ${n.name} instead.`],{i:this.isMe(by)||this.isMe(was)?2:1,r:n.cap,hist:this.isMe(by)||this.isMe(was)});
};
/* ---------------- each month ---------------- */
M.zoneMonth=function(){
 const S=this.S,r=new D.Rng(S.seed+'/seas/'+S.day);S.seaZ??={};this._sea=this._choke=null;
 for(const n of S.N){if(!n.alive){delete n.seaPat;continue}this.trimPatrols(n)}
 for(const n of this.live())if(!this.isMe(n.i)||S.me.office!=='head')this.patrolAI(n,r);
 for(const z of this.seas()){
  this.settleZone(z);
  const h=this.zoneHeld(z);if(!h)continue;const n=this.n(h.by);
  /* two navies in the same water get on each other's nerves */
  if(h.con!=null&&!this.war(h.by,h.con)){const p=this.P(h.by,h.con);p.t=C(p.t+1.5,0,100);this.op(h.by,h.con,-.6);this.op(h.con,h.by,-.6)}
  if(!h.blk&&(!this.isMe(n.i)||S.me.office!=='head')&&this.canBlockade(n,z)&&r.chance(.3+.4*n.leader.t.agg))this.blockade(n,z,true);
  if(h.blk){
   const T=this.seaTable();
   for(const b of this.zoneFoes(z,h.by)){const k=T.share[b.i][z.i];b.ec.shock+=.002*k;this.mod(b,'inf',.3*k,1,'sea blockade')}
   /* everyone else who ships through here is stopped and searched */
   for(const b of this.live())if(b.i!==h.by&&!this.pal(b.i,h.by)&&!this.war(b.i,h.by)&&this.onShore(b.i,z))this.op(b.i,h.by,-.4);
  }
 }
};
M.patrolAI=function(n,r){
 if(!this.coastal(n.i)||this.navy(n)<2)return;
 const war=this.atWar(n.i),t=n.leader.t,had=this.patrolled(n);
 if(!r.chance(war?.3:had?.05:.16))return;
 let left=Math.floor(this.navy(n)*(.25+.35*t.agg)*(war?1.25:1));if(left<1)return;
 const T=this.seaTable();n.seaPat={};this._sea=T;
 const L=this.seas().filter(z=>this.onShore(n.i,z)).map(z=>{
  const h=this.zoneHeld(z),foe=h&&h.by!==n.i&&this.war(n.i,h.by),best=this.zonePower(z).find(q=>q.n!==n.i&&!this.pal(q.n,n.i))?.f||0;
  let v=T.value[z.i]*(.3+T.share[n.i][z.i]);
  if(h?.by===n.i)v*=1.6;else if(h&&this.pal(h.by,n.i))v*=.15;else if(h&&!foe)v*=.25+.6*t.agg;
  if(foe||this.zoneFoes(z,n.i).length)v*=1.8;
  return {z,v,need:Math.max(2,Math.ceil(best*D.SEA.take/(D.seaBonus(n)*(1+.05*n.tech.mil)*D.SEA.home)))};
 }).filter(q=>q.need<=left||q.v>0&&war).sort((a,b)=>b.v-a.v);
 for(const q of L){if(left<Math.min(2,q.need))break;const k=Math.min(left,q.need+(war?1:0));this.setPatrol(n,q.z,k);left-=this.patrolAt(n,q.z)}
};
const month=M.navyMonth;
M.navyMonth=function(){month.call(this);this.zoneMonth()};
/* ---------------- battles decide zones ---------------- */
/* why the nation cannot fight for this sea right now, or '' */
M.zoneFightLock=function(n,z,j){
 const b=this.n(j);
 if(!b?.alive||!this.war(n.i,j))return 'You are not at war';
 if(this.cfire(n.i,j))return 'Ceasefire in effect';
 if(!this.patrolAt(b,z))return `${b.name} has no patrol here`;
 if(!this.seaReach(n,z))return 'Out of your fleet’s reach';
 if(!this.fleetGroup(n).ships)return 'You need warships';
 if((n.fleetDue||0)>this.S.day)return `Fleet regrouping · ${n.fleetDue-this.S.day} days`;
 return '';
};
/* a shore to fight off: theirs if they have one here, then yours */
M.zoneSpot=function(z,a,b){const on=i=>z.shore.find(r=>this.S.R[r].ctrl===i);return on(b)??on(a)??z.shore[0]??this.n(b).cap};
const naval=M.naval;
M.naval=function(a,b,q,result,o={}){
 const goal=this.zoneGoal;this.zoneGoal=null;
 const aim=goal&&!q&&goal.d===this.S.day&&goal.a===a&&goal.b===b?this.seaNamed(goal.nm):null;
 if(aim)o={...o,r:this.zoneSpot(aim,a,b)};
 const f=naval.call(this,a,b,q,result,o);if(!f)return f;
 const win=this.n(f.win?a:b),lose=this.n(f.win?b:a);
 for(const n of [win,lose])this.trimPatrols(n);
 /* the loser is driven off the water where it was fought */
 if(!q){const Z=D.seaZones(this.G),L=aim?[aim]:(Z.touch[f.r]||[]).map(i=>Z.list[i]);
  for(const z of L)if(this.patrolAt(lose,z)){
   delete lose.seaPat[z.nm];
   if(aim&&!this.patrolAt(win,z)&&this.patrolFree(win))this.setPatrol(win,z,Math.min(2,this.patrolFree(win)));
   this.settleZone(z);
  }
 }
 return f;
};
})(globalThis.D);
