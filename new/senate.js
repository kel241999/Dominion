/* ==== senate.js ==== The Senate. Every state, or region, sends two senators for six years. A third of the seats is up every two years.
   A law needs the House and the Senate. Senators have a party, a home, a temper, a price, and sometimes a billionaire. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,sum=D.sum;
const RACE=720,SEATS=2;
const h01=k=>D.hash(k)/4294967296;
const has=n=>!!n?.alive&&!!D.GOV[n.gov].demo;
D.congress=n=>n.gov==='pres'?'Congress':D.GOV[n.gov].demo?'Parliament':null;
D.lowerHouse=n=>n.gov==='pres'?'House':'Chamber';

/* ================= who sits there ================= */
/* which party a seat goes to, from how the state leans and how the parties poll */
M.senateDraw=function(n,r,lean,rg){
 const P=n.parties;
 if(n.gov==='pres'){
  const d=P.findIndex(p=>p.id==='dem'),g=P.findIndex(p=>p.id==='rep');
  if(d>=0&&g>=0)return rg.chance(C(.5+(lean?.[r]||0)*.4+(P[g].sup-P[d].sup)*.9,.07,.93))?g:d;
 }
 const w=P.map(p=>Math.pow(Math.max(.002,p.sup),1.25)*Math.exp((h01(this.S.seed+'/hold/'+r+'/'+p.id)-.5)*1.9)*(p.minor?.12:1));
 return rg.weighted(P.map((_,i)=>i),i=>w[i]);
};
const leans=(s,n)=>n.gov==='pres'?Object.fromEntries(s.states(n).map(q=>[q.r,q.lean])):null;
M.senator=function(n,r,seat,lean,used,p){
 const S=this.S,H=n.sen,rg=new D.Rng([S.seed,'senate',n.i,r,seat,H.n=(H.n||0)+1].join('/'));
 const x=this.recruitFor(n,'sen'+r+'.'+seat,H.n,used);
 return {id:H.n,nm:x.nm,born:x.born,k:x.k,sk:x.sk,r,p:p??this.senateDraw(n,r,lean,rg),c:(r*SEATS+seat)%3,s:seat,d:S.day,rel:0};
};
M.senate=function(n){
 if(!has(n)){if(n?.sen)delete n.sen;return null}
 const S=this.S;let H=n.sen;
 if(H&&H.day===S.day&&H.own===n.i)return H;
 const own=S.R.filter(x=>x.owner===n.i);if(!own.length)return null;
 if(!H)H=n.sen={list:[],n:0,next:(Math.floor(S.day/RACE)+1)*RACE,cls:Math.floor(S.day/RACE)%3};
 // Land that leaves takes its senators along. New land sends its own.
 const ids=new Set(own.map(x=>x.id));if(H.list.some(x=>!ids.has(x.r)))H.list=H.list.filter(x=>ids.has(x.r));
 if(H.list.length<own.length*SEATS){
  const sat=new Set(H.list.map(x=>x.r*SEATS+x.s)),used=new Set([n.leader?.nm,...n.parties.map(p=>p.ld),...H.list.map(x=>x.nm)]),lean=leans(this,n);
  for(const x of own)for(let i=0;i<SEATS;i++)if(!sat.has(x.id*SEATS+i))H.list.push(this.senator(n,x.id,i,lean,used));
  H.list.sort((a,b)=>a.r-b.r||a.s-b.s);
 }
 H.day=S.day;H.own=n.i;return H;
};
M.senateSeats=function(n){const H=this.senate(n);return n.parties.map(p=>H?H.list.filter(x=>x.p===p.i).length:0)};
M.senateHeld=function(n){const a=this.senateSeats(n);return sum(a.filter((_,i)=>this.inGov(n,i)))};

/* ================= how they vote ================= */
/* money talks on the laws that cost its owner money */
M.moneyLean=function(n,b,x){
 if(!x.don)return 0;
 const z=this.S.street?.rich.find(z=>z.id===x.don);if(!z)return 0;
 const w=D.tycoonWants[b.k];let v=w?.5*w*Math.sign(b.t-b.f):0;
 if(this.isMe(n.i)&&b.gov){const f=this.favor(z,n.i);v+=f<=-25?-.3:f>=40?.2:0}
 return v;
};
M.senatorLean=function(n,b,x,base){
 const rural=(r=>r.farm>r.fac*1.6)(this.S.R[x.r]),d=Math.sign(b.t-b.f);
 let v=(base??this.lean(n,b,n.parties[x.p]))*.9+(h01(x.nm+'/'+b.k+'/'+d)-.5)*1.05;
 if(b.k==='green')v+=rural?-.12*d:.05*d;else if(b.k==='trade')v+=rural?.14*d:0;else if(b.k==='housing'||b.k==='welfare')v+=rural?-.1*d:.08*d;
 if(this.isMe(n.i)){const mineBill=b.by===this.S.me.party||b.gov&&this.S.me.office==='head';v+=x.rel/100*.55*(mineBill?1:-.3)}
 return v+this.moneyLean(n,b,x)+(b.sd?.[x.id]||0);
};
const chance=v=>1/(1+Math.exp(-v*4.6));
M.senateWhip=function(n,b){
 const H=this.senate(n);if(!H)return null;
 const base=n.parties.map(p=>this.lean(n,b,p)),L=H.list.map(x=>{const v=this.senatorLean(n,b,x,base[x.p]);return {x,v,q:chance(v)}});
 const yes=sum(L.map(o=>o.q)),need=Math.floor(L.length/2)+1,sd=Math.sqrt(sum(L.map(o=>o.q*(1-o.q))))+.35;
 return {L,yes:Math.round(yes),need,odds:C(1/(1+Math.exp(-(yes-L.length/2)/sd*1.7)),.01,.99)};
};
/* 60% of the lower house can overrule the Senate where there are no states */
D.overruled=(n,b)=>n.gov!=='pres'&&b.y*5>=n.chamber*3;
M.senateVote=function(n,b){
 const H=this.senate(n);if(!H||!H.list.length)return;
 const q=new D.Rng(this.S.seed+':sv'+b.id),base=n.parties.map(p=>this.lean(n,b,p));let y=0,no=0,a=0;
 const v=H.list.map(x=>{const z=this.senatorLean(n,b,x,base[x.p])+q.gauss(0,.22),k=z>.03?1:z<-.03?-1:0;if(k>0)y++;else if(k<0)no++;else a++;return {id:x.id,r:x.r,p:x.p,v:k}});
 // A tie goes to whoever leads the country.
 const tie=y===no,lead=tie&&base[n.pm]>0;
 b.sen={y,n:no,a,ok:y>no||lead,v};if(tie)b.sen.tie=lead?1:-1;
 if(!b.sen.ok&&D.overruled(n,b))b.sen.over=1;
 b.ok=b.sen.ok||!!b.sen.over;
 // Senators remember who asked for their vote.
 if(this.isMe(n.i)&&b.sd)for(const x of H.list)if(b.sd[x.id]&&v.find(o=>o.id===x.id)?.v>0)x.rel=C(x.rel+3,-100,100);
};
const override=D.override;
D.override=(n,b)=>override(n,b)&&(!b.sen||n.gov!=='pres'||b.sen.y*3>=(b.sen.y+b.sen.n+(b.sen.a||0))*2);

/* ================= winning a vote ================= */
M.pork=n=>Math.max(.05,n.ec.gdp*.0006);
M.senatorChips=function(b,x){
 const n=this.me,m=this.S.me,u=b.su?.[x.id]||{},o=[];
 if(!u.favor)o.push({k:'favor',t:'Call in a favor',s:'5 influence',ok:m.pc>=5});
 if(!u.road)o.push({k:'road',t:'Fund roads back home',s:D.money(this.pork(n)),ok:n.ec.tre>=this.pork(n)});
 const z=x.don&&this.S.street?.rich.find(z=>z.id===x.don);
 if(z&&!u.don)o.push({k:'don',t:'Ask '+z.nm,s:this.favor(z,n.i)>=20?'Uses up their goodwill':'Needs a friendship of 20',ok:this.favor(z,n.i)>=20});
 return o;
};
M.senatorChip=function(b,id,k){
 const n=this.me,m=this.S.me,x=this.senate(n)?.list.find(x=>x.id===id);if(!x)return false;
 const c=this.senatorChips(b,x).find(c=>c.k===k);if(!c?.ok)return false;
 ((b.su??={})[id]??={})[k]=1;b.sd??={};
 if(k==='favor'){m.pc-=5;b.sd[id]=(b.sd[id]||0)+.5}
 if(k==='road'){D.payOnce(n,'campaign',this.pork(n));const r=this.S.R[x.r];r.inf=C(r.inf+.12,1,10);n.corr=C(n.corr+.003,0,1);x.rel=C(x.rel+4,-100,100);b.sd[id]=(b.sd[id]||0)+.6}
 if(k==='don'){const z=this.S.street.rich.find(z=>z.id===x.don);this.please(z,n.i,-9);b.sd[id]=(b.sd[id]||0)+.75}
 return true;
};
/* between votes: a coffee, or a complaint about where the money comes from */
M.senatorLock=function(x,k){
 const m=this.S.me,day=this.S.day;
 if(m.office==='strat')return 'Out of office';
 if(k==='meet')return x.met>day?'Again '+this.date(x.met):m.pc<3?'Needs 3 influence':'';
 if(k==='probe')return !x.don?'Takes no big money':x.hit>day?'Again '+this.date(x.hit):m.pc<6?'Needs 6 influence':'';
 return 'Not possible';
};
M.senatorAct=function(id,k){
 const n=this.me,m=this.S.me,x=this.senate(n)?.list.find(x=>x.id===id);if(!x||this.senatorLock(x,k))return false;
 if(k==='meet'){m.pc-=3;x.met=this.S.day+180;x.rel=C(x.rel+12+x.sk,-100,100);return 'Senator '+x.nm+' will remember the coffee'}
 m.pc-=6;x.hit=this.S.day+360;x.rel=C(x.rel-18,-100,100);
 if(this.r.chance(.62)){const z=this.S.street?.rich.find(z=>z.id===x.don);delete x.don;n.corr=C(n.corr-.012,.02,.95);if(z)this.please(z,n.i,-8);
  this.news('scandal',n.i,'Senator '+x.nm+' Returns the Money',['An ethics panel published the bank records'+(z?' of payments from '+z.nm:'')+'. The senator called it an oversight.'],{i:1,r:x.r,hist:false});return 'The money goes back'}
 return 'The panel found nothing it could prove';
};
/* billionaires at home put money behind senators. Called from the market month */
M.fundSenators=function(r){
 const T=this.S.street;
 for(const n of this.live()){
  const H=n.sen;if(!H)continue;
  for(const x of H.list)if(x.don){const z=T.rich.find(z=>z.id===x.don);if(!z||z.home!==n.i&&r.chance(.2)||r.chance(.012))delete x.don;else z.cash=Math.max(0,z.cash-.004)}
  if(!r.chance(.22))continue;
  const Z=T.rich.filter(z=>z.home===n.i&&z.cash>.8);if(!Z.length||H.list.filter(x=>x.don).length>=H.list.length*.4)continue;
  const pool=H.list.filter(x=>!x.don);if(!pool.length)continue;
  // Money goes where it is welcome: parties that like low taxes, and people who like money.
  const x=r.weighted(pool,x=>.25+Math.max(0,n.parties[x.p].p.econ)+(6-x.sk)*.05);x.don=r.pick(Z).id;
 }
};

/* ================= elections and the month ================= */
M.senateRace=function(n){
 const S=this.S,H=this.senate(n);if(!H)return;
 const before=this.senateSeats(n),lean=leans(this,n),used=new Set([n.leader?.nm,...n.parties.map(p=>p.ld),...H.list.map(x=>x.nm)]);let up=0,out=0;
 H.list=H.list.map(x=>{
  if(x.c!==H.cls)return x;
  up++;
  const rg=new D.Rng([S.seed,'race',n.i,x.r,x.s,S.day].join('/')),p=n.parties[x.p],fit=n.gov==='pres'?(lean[x.r]||0)*(p.id==='rep'?1:-1)*.22:(p.sup-1/Math.max(2,n.parties.length))*.5;
  const age=(S.day-x.born)/360;
  if(rg.chance(C(.68+fit+(x.sk-3)*.04+(p.mom||0)*.4+(x.don?.05:0)-(this.inGov(n,x.p)?(50-n.appr)*.005:0)-Math.max(0,age-74)*.05,.12,.95))){x.d=S.day;return x}
  out++;return this.senator(n,x.r,x.s,lean,used);
 });
 H.cls=(H.cls+1)%3;H.next+=RACE;while(H.next<=S.day)H.next+=RACE;
 const after=this.senateSeats(n),move=n.parties.map((p,i)=>({p,v:after[i]-before[i]})).filter(o=>o.v).sort((a,b)=>b.v-a.v),me=this.isMe(n.i);
 H.last={d:S.day,up,out,move:move.map(o=>[o.p.i,o.v])};
 if(up)this.news('elect',n.i,move.length?move[0].p.nm+' Gains '+move[0].v+' Senate Seat'+(move[0].v>1?'s':'')+' in '+n.name:n.name+' Returns Its Senators',[up+' seats were up. '+(out?out+' senator'+(out>1?'s':'')+' lost or retired.':'Every senator held on.')+' '+n.parties.filter((p,i)=>after[i]).sort((a,b)=>after[b.i]-after[a.i]).map(p=>p.nm+' '+after[p.i]).join(', ')+'.'],{i:me?2:1,r:n.cap,hist:me});
 if(me)this.emit('toast','Senate races: '+(move.length?move.map(o=>D.short(o.p)+' '+(o.v>0?'+':'−')+Math.abs(o.v)).join(', '):'no seats changed hands'));
};
M.senateMonth=function(){
 const S=this.S;
 for(const n of this.live()){
  const H=this.senate(n);if(!H)continue;
  if(S.day>=H.next)this.senateRace(n);
  if(!this.isMe(n.i))continue;
  for(const x of H.list)x.rel*=.992;
  // An opposition Senate looks for something to investigate.
  const total=H.list.length,mine=this.senateHeld(n);
  if(S.me.office==='head'&&mine<total/2&&n.corr>.26&&S.day>(H.hear||540)&&S.dec.length<2&&h01(S.seed+'/hearing/'+S.mo)<.05+n.corr*.09){H.hear=S.day+1080;S.dec.push({k:'hearing'});this.emit('decision')}
 }
};
const month=M.month;
M.month=function(){month.call(this);this.senateMonth()};
/* a country that starts a war asks the Senate what it thinks. It cannot stop you, but people listen */
const declare=M.declare;
M.declare=function(a,b,why,goal){
 const fresh=!this.war(a,b),v=declare.apply(this,arguments),n=this.n(a);
 if(!fresh||!this.isMe(a)||this.S.me.office!=='head'||!this.war(a,b))return v;
 const H=this.senate(n);if(!H)return v;
 const cl=this.claims(a,b).length,o=this.O(a,b);let y=0,no=0;
 for(const x of H.list){const p=n.parties[x.p],z=p.p.hawk*1.1+(this.inGov(n,x.p)?.45:-.2)+(cl?.3:-.12)+(o<-30?.22:0)+x.rel/200-(n.wear/160)+(h01(x.nm+'war'+this.S.day)-.5)*.8;if(z>0)y++;else no++}
 const ok=y>no;H.war={d:this.S.day,y,n:no,ok};
 if(ok){n.pride=C(n.pride+4,-80,80);n.appr=C(n.appr+2,0,100)}else{n.appr=C(n.appr-4,0,100);n.wear=C(n.wear+5,0,100)}
 this.news('war',a,'Senate '+(ok?'Backs':'Opposes')+' the War, '+y+' to '+no,[ok?'Senators stood to applaud. '+n.leader.nm+' goes to war with the country behind the flag.':'The vote does not stop the armies. It does mean every bad day at the front will be blamed on '+n.leader.nm+'.'],{i:2,r:n.cap,hist:true});
 return v;
};
D.DEC.hearing={
 t:()=>'The Senate wants you under oath',
 x:(s,n)=>{const H=s.senate(n),x=H?.list.filter(x=>!s.inGov(n,x.p)).sort((a,b)=>b.sk-a.sk)[0];return (x?'Senator '+x.nm+' of '+s.S.R[x.r].nm:'A Senate committee')+' has opened hearings into deals made under your government. Corruption stands at '+Math.round(n.corr*100)+'%. The cameras are already in the room.'},
 o:[
  ['Testify','12 influence. Clean it up in public',(s,n)=>{s.S.me.pc-=12;n.corr=C(n.corr-.05,.02,.95);n.appr=C(n.appr+1.5,0,100)},s=>s.S.me.pc>=12],
  ['Blame the money','A billionaire takes the fall and never forgives you',(s,n)=>{const z=s.street().rich.filter(z=>z.home===n.i).sort((a,b)=>s.favor(a,n.i)-s.favor(b,n.i))[0];n.corr=C(n.corr-.03,.02,.95);if(!z){n.appr=C(n.appr-2,0,100);return}s.please(z,n.i,-70);const k=Object.keys(z.own).sort((a,b)=>s.capOf(b)-s.capOf(a))[0];if(k){s.nudge(k,-.18);s.tape(z,s.S.board[k].name+' sinks as '+z.nm+' is called to testify',-1,k)}}],
  ['Refuse to appear','Voters notice',(s,n)=>{n.appr=C(n.appr-5,0,100);n.coh=C(n.coh-6,0,100);n.parties[n.pm].mom-=.05}]
 ]};
/* old campaigns, and every nation in a new one, get their Senate at once */
const init=M.initializeHorizons;
M.initializeHorizons=function(){init.call(this);for(const n of this.live())this.senate(n)};
})(globalThis.D);
