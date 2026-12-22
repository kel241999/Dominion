/* Governors run their own states, and every state sends a House delegation. Both wings buy them with pacts. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,PACT=720,WINGS=['dem','rep'];
const wingName=w=>w==='dem'?'Left wing':'Right wing';
D.wingOf=w=>wingName(w);
const partyOf=(n,w)=>n.parties.find(p=>p.id===w);
/* a governor or representative answers to the wing that holds a live pact, otherwise to their own party */
M.answersTo=function(x){return x.pact&&x.pact.until>this.S.day?x.pact.w:x.w};
const sideFor=lean=>lean>0?'rep':'dem';
const rawStates=M.states;

/* ================= keep the statehouses filled ================= */
M.statehouse=function(n){
 if(n.gov!=='pres'||!n.alive||!partyOf(n,'dem')||!partyOf(n,'rep'))return null;
 const L=rawStates.call(this,n);if(!L.length)return null;
 const H=n.sh||(n.sh={gov:{},house:{},tid:-1,defy:null});
 const used=new Set([n.leader?.nm,...n.parties.map(p=>p.ld),...Object.values(n.line?.posts||{}).map(p=>p.nm),...Object.values(H.gov).map(g=>g.nm),...Object.values(H.house).map(g=>g.nm)]);
 const term=H.tid!==n.tid;
 for(const s of L){
  let g=H.gov[s.r];
  /* a new term brings governor races: a governor from the side the state leans against can lose */
  if(g&&term&&H.tid>=0){
   const r=new D.Rng([this.S.seed,'govrace',n.i,s.r,n.tid].join('/')),fit=(g.w===sideFor(s.lean)?.72:.38)+(g.sk-3)*.05+(this.answersTo(g)!==g.w?-.05:0);
   if(!r.chance(C(fit,.15,.92))){g=null;delete H.gov[s.r]}
  }
  if(!g){const x=this.recruitFor(n,'gov'+s.r,n.tid,used);const r=new D.Rng([this.S.seed,'govside',n.i,s.r,n.tid].join('/'));
   g=H.gov[s.r]={...x,r:s.r,w:r.chance(C(.5+s.lean*.45,.12,.88))?'rep':'dem',since:this.S.day}}
  let h=H.house[s.r];
  if(!h||term){const x=this.recruitFor(n,'rep'+s.r,n.tid,used);const r=new D.Rng([this.S.seed,'repside',n.i,s.r,n.tid].join('/'));
   h=H.house[s.r]={...x,r:s.r,w:r.chance(C(.5+s.lean*.5,.1,.9))?'rep':'dem',pact:null}}
  h.seats=s.h;
 }
 /* states lost to war or a breakaway take their people with them */
 for(const k in H.gov)if(!L.some(s=>s.r===+k))delete H.gov[k];
 for(const k in H.house)if(!L.some(s=>s.r===+k))delete H.house[k];
 if(term)H.tid=n.tid;
 return H;
};
M.officials=function(n){const H=this.statehouse(n);if(!H)return[];const R=this.S.R;
 return [...Object.values(H.gov).map(x=>({x,kind:'gov',st:R[x.r].nm})),...Object.values(H.house).map(x=>({x,kind:'house',st:R[x.r].nm}))]};

/* what it costs to buy someone, in influence */
M.pactPrice=function(n,x,kind,w){
 const held=x.pact&&x.pact.until>this.S.day;if(held&&x.pact.w===w)return 0;
 const maxh=Math.max(1,...Object.values(n.sh.house).map(h=>h.seats||1));
 let c=kind==='gov'?8+x.sk*2:4+Math.round(10*(x.seats||1)/maxh);
 if(x.w===w)c*=.6;if(held)c*=1.8;
 return Math.max(3,Math.round(c));
};
M.signPact=function(n,x,kind,w,by){
 const S=this.S,P=partyOf(n,w),st=S.R[x.r].nm,title=kind==='gov'?'Governor':'Representative',was=x.pact&&x.pact.until>S.day?x.pact.w:null;
 x.pact={w,until:S.day+PACT,d:S.day,me:!!by};
 n.corr=C((n.corr||0)+.004,0,1);
 if(this.isMe(n.i)||by)this.news('elect',n.i,`${wingName(w)} ${was&&was!==w?'Buys Out':'Signs Pact with'} ${title} ${x.nm}`,[`${x.nm} of ${st} will ${kind==='gov'?'run the state':'lead the state delegation'} the way the ${P.nm} wants for the next two years.${was&&was!==w?` The ${wingName(was).toLowerCase()} deal is dead.`:''}`],{r:x.r,i:by?2:1,hist:false});
};

/* the player buys for their own wing */
M.buyOfficial=function(kind,r){
 const n=this.me,m=this.S.me;if(!n||!m||!n.sh)return false;
 const P=n.parties[m.party];if(!P||!WINGS.includes(P.id))return false;
 const x=(kind==='gov'?n.sh.gov:n.sh.house)[r];if(!x)return false;
 const c=this.pactPrice(n,x,kind,P.id);if(!c||m.pc<c)return false;
 m.pc-=c;this.signPact(n,x,kind,P.id,true);
 /* a deal can leak */
 if(this.r.chance(.1)){P.mom-=.03;this.news('scandal',n.i,`Leaked Papers Show ${P.nm} Paid Off ${x.nm}`,[`Reporters in ${this.S.R[x.r].nm} found the terms of the deal. Opponents call it a purchase.`],{r:x.r,i:2});return 'leak'}
 return true;
};

/* ================= governors pull their states, and can defy the capital ================= */
M.states=function(n){
 const L=rawStates.call(this,n);
 if(n.gov!=='pres'||!n.sh)return L;
 for(const s of L){const g=n.sh.gov[s.r];if(g)s.lean=C(s.lean+(this.answersTo(g)==='rep'?1:-1)*(.06+g.sk*.02),-1.5,1.5)}
 return L;
};

/* bought representatives take their state's seats over to the wing that paid for them */
const lean0=M.lean;
M.lean=function(n,b,p){
 let z=lean0.call(this,n,b,p);
 if(n.gov!=='pres'||!n.sh||!p.seats)return z;
 const day=this.S.day;let over=0,firm=0,toward=null;
 for(const h of Object.values(n.sh.house)){
  if(!(h.pact&&h.pact.until>day))continue;
  const mine=partyOf(n,h.w);if(!mine||mine.i!==p.i)continue;
  const share=Math.min(1,(h.seats||1)/p.seats);
  if(h.pact.w===h.w)firm+=share;else{over+=share;toward=partyOf(n,h.pact.w)}
 }
 if(firm)z+=Math.sign(z||1)*.35*Math.min(1,firm);
 if(over&&toward)z+=(lean0.call(this,n,b,toward)-z)*Math.min(1,over)*.85;
 return z;
};

const vote=M.vote;
M.vote=function(n,b){
 const out=vote.apply(this,arguments);
 if(n.gov==='pres'&&n.sh&&b.ok){
  const L=Object.values(n.sh.gov).filter(g=>{const P=partyOf(n,this.answersTo(g));return P&&lean0.call(this,n,b,P)<-.35});
  if(L.length){
   n.sh.defy={k:b.k,t:b.t,ids:L.map(g=>g.r),until:this.S.day+360};
   this.news('law',n.i,`${L.length} Governor${L.length>1?'s':''} Refuse${L.length>1?'':'s'} to Enforce ${D.title(D.LAWS[b.k].n)} Law`,[`${L.slice(0,3).map(g=>g.nm+' of '+this.S.R[g.r].nm).join(', ')}${L.length>3?' and others':''} say the new rule will not be applied in their state${L.length>1?'s':''}.`],{r:L[0].r,i:this.isMe(n.i)?2:1,hist:false});
  }
 }
 return out;
};
/* a federal order makes the governors comply, at a cost */
M.federalOrder=function(){
 const n=this.me,m=this.S.me;if(!n?.sh?.defy||m.office!=='head'||m.pc<10)return false;
 m.pc-=10;n.appr=C(n.appr-1.5,0,100);
 this.news('law',n.i,`${n.leader.nm} Orders Governors to Comply`,[`The ${D.LAWS[n.sh.defy.k].n.toLowerCase()} law will be applied in every state. The governors called it an attack on their powers.`],{r:n.cap,i:2,hist:false});
 n.sh.defy=null;return true;
};

/* ================= the monthly round ================= */
const month=M.month;
M.month=function(){
 month.call(this);
 const day=this.S.day,me=this.S.me;
 for(const n of this.live()){
  const H=this.statehouse(n);if(!H)continue;
  /* each wing works the statehouses for deals. The player's wing is bought by the player */
  for(const w of WINGS){
   const P=partyOf(n,w);if(!P)continue;
   if(me&&me.n===n.i&&me.party===P.i)continue;
   if(!this.r.chance(.32+C(P.mom,-.2,.3)))continue;
   const all=this.officials(n),held=all.filter(o=>this.answersTo(o.x)===w&&o.x.pact?.until>day).length;
   if(held>all.length*.4)continue;
   const pool=all.filter(o=>!(o.x.pact&&o.x.pact.until>day&&o.x.pact.w===w));if(!pool.length)continue;
   const o=this.r.weighted(pool,o=>(o.kind==='gov'?o.x.sk:o.x.seats/2+1)*(o.x.w===w?.6:1.2)*(o.x.pact&&o.x.pact.until>day?.35:1));
   this.signPact(n,o.x,o.kind,w,false);
  }
  /* defiant states drag on the country, governors who side with the government steady it */
  if(H.defy&&H.defy.until<=day)H.defy=null;
  const G=Object.values(H.gov),pm=n.parties[n.pm]?.id;
  if(G.length&&WINGS.includes(pm)){const side=G.filter(g=>this.answersTo(g)===pm).length/G.length;n.stab=C(n.stab+(side-.5)*.5,0,100)}
  if(H.defy)n.stab=C(n.stab-.06*H.defy.ids.length,0,100);
  for(const x of [...G,...Object.values(H.house)])if(x.pact&&x.pact.until<=day)x.pact=null;
 }
};
})(globalThis.D);
