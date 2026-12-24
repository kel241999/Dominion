/* ==== sim.js ==== */
/* sim: the engine. Holds the state S, steps days and months, emits events. Never touches the page. */
(function(D){'use strict';
const C=D.clamp;
class Sim{
  constructor(S,G){this.S=S;this.G=G||D.genGeo(S.seed,S.shape,S.extension);this.r=new D.Rng(S.rng);this.ev=[];this.cache={};for(const n of this.live())this.placeSites(n)}
  /* ---- small lookups ---- */
  n(i){return this.S.N[i]}
  L(n,k){return n.laws[k].e}
  regs(i){return this.S.R.filter(r=>r.ctrl===i)}
  own(i){return this.S.R.filter(r=>r.owner===i)}
  live(){return this.S.N.filter(n=>n.alive)}
  get me(){return this.S.me?this.S.N[this.S.me.n]:null}
  isMe(i){return !!this.S.me&&this.S.me.n===i}
  // Pair records are created once and then changed in place, so a reference cache is exact.
  // A civil war that reuses a nation slot replaces records and clears the cache (civil.js).
  P(a,b){const T=this.S.P;if(a>b){const t=a;a=b;b=t}
    if(a<0||b>63)return T[a+'_'+b];
    let c=this._pc;if(!c||this._pcT!==T){c=this._pc=new Array(4096);this._pcT=T}
    const k=a*64+b;let v=c[k];if(v===undefined){v=T[a+'_'+b];if(v!==undefined)c[k]=v}return v}
  O(a,b){return this.S.O[a][b]}
  op(a,b,v){this.S.O[a][b]=C(this.S.O[a][b]+v,-100,100)}
  war(a,b){return this.S.wars.find(w=>(w.A.includes(a)&&w.B.includes(b))||(w.A.includes(b)&&w.B.includes(a)))}
  warsOf(i){return this.S.wars.filter(w=>w.A.includes(i)||w.B.includes(i))}
  atWar(i){return this.S.wars.some(w=>w.A.includes(i)||w.B.includes(i))}
  allies(i){return this.live().filter(n=>n.i!==i&&this.P(i,n.i).al).map(n=>n.i)}
  neigh(i){const s=new Set();for(const r of this.S.R)if(r.owner===i)for(const e of this.G.adj[r.id]){const o=this.S.R[e.r].owner;if(o!==i)s.add(o)}return[...s]}
  date(d){return D.fdate(d===undefined?this.S.day:d,this.S.y0)}
  year(d){return this.S.y0+Math.floor((d===undefined?this.S.day:d)/360)}
  emit(t,x){this.ev.push({t,x})}
  drain(){const e=this.ev;this.ev=[];return e}
  save(){this.finish();this.S.rng=this.r.s.slice();return this.S}
  /* ---- history and news ---- */
  hist(t,n,h,o={}){const e={d:this.S.day,t,n:[].concat(n),h,r:o.r??-1};if(o.s)e.s=o.s;if(o.k)e.k=1;this.S.hist.push(e);if(this.S.hist.length>2200){const i=this.S.hist.findIndex(x=>!x.k);this.S.hist.splice(i<0?0:i,1)}return e}
  news(t,n,h,b,o={}){const e={id:this.S.uid++,d:this.S.day,t,n:[].concat(n),h,b:[].concat(b).filter(Boolean),r:o.r??-1,i:o.i||1};this.S.news.unshift(e);if(this.S.news.length>140)this.S.news.length=140;if(o.hist!==false)this.hist(t,n,o.hh||h,{r:o.r,k:e.i>1,s:e.b[0]});this.emit('news',e);return e}
  mem(a,b,k,w,x,half=96){const M=this.S.N[a].mem;M.push({d:this.S.day,a:b,k,w,x,h:half,witness:this.S.N[a].leader?.nm});if(M.length>60){let j=0,m=1e9;M.forEach((e,i)=>{const v=Math.abs(this.memW(e));if(v<m){m=v;j=i}});M.splice(j,1)}}
  memW(e){return e.w*Math.pow(.5,(this.S.day-e.d)/30/e.h)}
  memOf(a,b){let s=0;for(const e of this.S.N[a].mem)if(e.a===b)s+=this.memW(e);return s}
  mod(n,k,v,mo,x){n.mods.push({k,v,u:this.S.day+mo*30,x})}
  mget(n,k){let s=0;for(const m of n.mods)if(m.k===k)s+=m.v;return s}
  /* ---- clock ---- */
  /* One day. The page plays it in pieces with slice(), so the first of a month never stops the picture.
     step() plays the same pieces in one go. Order and dice are the same either way. */
  step(){this.finish();for(const _ of this.dayParts());}
  slice(ms){
    const t=performance.now();
    this.parts??=this.dayParts();this.cutting=true;
    try{
      do if(this.parts.next().done){this.parts=null;return true}
      while(performance.now()-t<ms);
    }catch(e){this.parts=null;this.sliced=false;throw e}
    finally{this.cutting=false}
    return false;
  }
  /* saves, taps and pauses need a whole day, never half of one */
  finish(){
    if(!this.parts||this.cutting)return false;
    const p=this.parts;this.parts=null;for(const _ of p);
    return true;
  }
  *dayParts(){
    const S=this.S;if(S.me?.killed)return;S.day++;
    if(this.armiesParts)yield*this.armiesParts();if(S.me?.killed)return;if(this.me)for(const b of this.me.bills)if(b.status==='Pending'&&(S.day-b.d>=30||S.me.office!=='head'))this.assent(this.me,b,false);
    if(S.day%30===0){yield;yield*this.monthParts();this.sliced=true;this.month();yield}
    this.worldTick();this.nuclearClock();this.aiClock();this.resolveIntel();this.cyberDay();
    if(S.council.cur&&S.day>=S.council.cur.end)this.councilEnd();
    if(this.buryWars)this.buryWars();
  }
  /* Later modules add their own round after this one. When the pieces have been played already, only theirs are left. */
  month(){
    if(this.sliced){this.sliced=false;return}
    for(const _ of this.monthParts());
  }
  *monthParts(){
    const S=this.S;S.mo=(S.mo||0)+1;
    for(const n of S.N)n.mods=n.mods.filter(m=>m.u>S.day);
    for(const n of this.live()){
      const c=this.civicProfile(n);
      if(!this.isMe(n.i)&&S.mo%12===0&&n.ec.tre>5){
        const b=this.allies(n.i).find(j=>!this.isMe(j)&&!this.jointReady(n.i,j)&&this.O(n.i,j)>25);
        if(b!==undefined)this.exercise(n.i,b);
      }
      if(!this.isMe(n.i)&&S.mo%48===0&&S.day>=c.next)this.decideGuns(n,D.GOV[n.gov].demo?'vote':'court');
    }
    yield;
    this.industryMonth();this.restoreSites();this.weather();yield;this.market();yield;
    for(const n of this.live()){this.econ(n);this.build(n);this.people(n);yield}
    this.closeExchanges();yield;this.migrate();yield;this.horizonMonth();yield;
    for(const n of this.live()){this.politics(n);if(!this.cyberActive(n,'labs')){this.research(n);this.specialize(n)}this.workshop(n);this.staffMonth(n);this.courtMonth(n);this.executiveMonth(n);yield}
    this.dipMonth();yield;this.warMonth();yield;if(this.straitMonth){this.straitMonth();this.covertAI()}yield;
    for(const n of this.live()){this.think(n);yield}
    if(S.me)this.meMonth();
    if(S.day%120===0)this.council();
    if(S.day%180===0)this.summits();
    this.foreignPressure();this.conferenceDay();
    this.shocks();yield;
    for(const n of S.N){const h=n.h;const put=(k,v)=>{(h[k]=h[k]||[]).push(+v.toFixed(k==='pc'?4:2));if(h[k].length>144)h[k].shift()};put('pc',n.ec.gdp/(n.ec.pl||this.pop(n.i)));
      put('gdp',n.ec.gdp);put('un',n.ec.un);put('inf',n.ec.inf);put('hap',n.hap);put('debt',n.ec.debt/Math.max(1,n.ec.gdp)*100);put('appr',n.appr);put('mil',this.pow(n.i));put('stab',n.stab)}
    yield;
    if(S.day%360===0)this.newYear();
    this.exiles();this.mark();this.emit('month');
  }
}
D.Sim=Sim;
/* ================= a new world ================= */
D.newGame=function(cfg){
  const G=D.genGeo(cfg.seed,cfg.shape),r=new D.Rng('world:'+cfg.seed),sb=cfg.sb||{};
  const S={v:1,seed:String(cfg.seed),shape:G.shape,mode:cfg.mode||'lead',y0:2030,day:0,mo:0,uid:1,R:[],N:[],O:[],P:{},wars:[],armies:[],fights:[],news:[],hist:[],dec:[],px:{f:1,n:1,m:1,g:1},flow:[],clim:{heat:0,mood:0},council:{log:[],next:120},me:null,set:{aggr:sb.aggr??1,dis:sb.dis??1,rich:sb.rich??1,term:sb.term??4}};
  const K=G.land.length,count=cfg.classicMap?6:cfg.eightNations?8:G.shape>=6?20:14;
  /* ground: fertility, people, deposits */
  const fert={plains:1,farm:1.55,forest:.6,hills:.6,mount:.18,desert:.14,tundra:.22,marsh:.7},hab={plains:1.1,farm:1.35,forest:.8,hills:.8,mount:.32,desert:.34,tundra:.36,marsh:.6};
  G.land.forEach((c,i)=>{S.R.push({id:i,owner:-1,ctrl:-1,core:-1,pop:(hab[c.terr]+(c.coast?.3:0)+(c.river?.35:0))*r.r(.6,1.45),farm:fert[c.terr]*r.r(.7,1.3)*(c.river?1.2:1),mine:(c.terr==='mount'?1.6:c.terr==='hills'?1:.12)*r.r(.5,1.4),nrg:.25*r.r(.4,1.2)+(c.river?.35:0)+(c.terr==='desert'?.3:0),fac:0,inf:0,fort:0,dev:0,unr:0,wx:1,res:null,nm:'',sg:null})});
  const dep=(k,n,ok,f)=>{let z=r.shuffle(G.land.filter(c=>ok(c)&&!S.R[c.r].res));z.slice(0,n).forEach(c=>{const x=S.R[c.r];x.res=k;f(x)})},ab=sb.res??1;
  dep('oil',Math.round(4*ab),c=>c.terr==='desert'||c.terr==='marsh'||c.terr==='tundra'||c.coast,x=>x.nrg+=2.4);
  dep('gas',Math.round(3*ab),c=>c.terr!=='mount',x=>x.nrg+=1.7);
  dep('uran',Math.round(2*ab),c=>c.terr==='hills'||c.terr==='mount',x=>x.nrg+=2);
  dep('ore',Math.round(5*ab),c=>c.terr==='hills'||c.terr==='mount',x=>x.mine+=2);
  dep('rare',Math.round(3*ab),c=>c.terr!=='farm',x=>x.mine+=1.5);
  dep('grain',Math.round(4*ab),c=>c.terr==='farm'||c.terr==='plains',x=>x.farm+=1.3);
  dep('port',4,c=>c.coast,x=>x.pop*=1.35);
  /* Spaced capitals, then uneven growth */
  const fertile=G.land.filter(c=>hab[c.terr]>=.8);
  const ok=fertile.length>=count?fertile:G.land,cap=[r.pick(ok)];
  while(cap.length<count){let b=null,m=-1;for(const c of ok){const d=Math.min(...cap.map(k=>D.dist(k.x,k.y,c.x,c.y)))*r.r(.82,1.05);if(d>m){m=d;b=c}}cap.push(b)}
  const wt=r.shuffle([1.55,1.28,1.05,.95,.82,.66,1.12,.89,.92,1.03,1.16,.78,1,.92,1.22,.85,1.08,.74,.97,1.34].slice(0,count)).map(w=>w*r.r(.92,1.08)),own=cap.map(c=>[c.r]);cap.forEach((c,i)=>S.R[c.r].owner=i);
  for(let g=0;g<K*3;g++){
    const ord=own.map((o,i)=>[o.length/wt[i],i]).sort((a,b)=>a[0]-b[0]);let did=false;
    for(const[,i]of ord){let b=-1,m=-1e9;for(const k of own[i])for(const e of G.adj[k]){if(S.R[e.r].owner>=0)continue;const c=G.land[e.r],near=G.adj[e.r].filter(z=>S.R[z.r].owner===i).length;const v=near*1.5-D.dist(c.x,c.y,cap[i].x,cap[i].y)*.012-(c.terr==='mount'?.7:0)-(e.riv?.6:0)-(e.sea?3:0)+r.f()*.7;if(v>m){m=v;b=e.r}}
      if(b>=0){S.R[b].owner=i;own[i].push(b);did=true;break}}
    if(!did)break;
  }
  for(const x of S.R)if(x.owner<0){const c=G.land[x.id];let b=0,m=1e9;cap.forEach((k,i)=>{const d=D.dist(k.x,k.y,c.x,c.y);if(d<m){m=d;b=i}});x.owner=b;own[b].push(x.id)}
  /* nations */
  const nm=r.shuffle(D.NATIONS).slice(0,count),cul=(count>14?[...r.shuffle(D.CITY),...r.shuffle(D.CITY)]:r.shuffle(count===14?D.CITY:D.CITY.slice(0,8))).slice(0,count),cols=r.shuffle(D.NCOL.slice(0,count<14?8:count)).slice(0,count),cur=r.shuffle(D.CUR),used=new Set();
  let gov=r.shuffle(['parl','pres','mon','parl',r.chance(.5)?'pres':'one',r.pick(['one','junta']),'pres','parl','mon','pres','one','parl','mon','junta','pres','parl','pres','mon','parl','one'].slice(0,count));
  if(sb.gov)gov=gov.map((g,i)=>sb.gov[i]||g);
  const city=s=>{for(let k=0;k<60;k++){const z=r.pick(s[0])+r.pick(s[1]);if(!used.has(z)){used.add(z);return z}}return'Newtown '+used.size};
  const person=()=>r.pick(D.FIRST)+' '+r.pick(D.LAST);
  for(let i=0;i<count;i++){
    const demo=D.GOV[gov[i]].demo,rich=C(r.gauss(1,.34),.5,1.75)*(sb.rich||1);
    const N={i,name:nm[i][0],adj:nm[i][1],long:D.GOV[gov[i]].f.replace('%',nm[i][0]),col:cols[i][0],col2:cols[i][1],cur:cur[i],gov:gov[i],alive:true,founded:r.i(1640,1965),cap:cap[i].r,rich,flag:D.mkFlag(r,cols[i]),
      leader:null,goal:null,laws:{},blocs:{},parties:[],pm:0,co:[],coh:70,term:(sb.term||4)*360,nextEl:0,chamber:0,tid:0,
      ec:{gdp:0,un:r.r(4,8),inf:r.r(1.6,4.5),rate:3,conf:.5,D:1,tre:0,debt:0,rev:0,exp:0,rb:{},xb:{},tfp:1,sf:1,sat:{f:1,n:1,m:1,g:1},st:{f:2,n:1.5},prod:{},need:{},imp:{},exv:{},bal:0,grow:0,shock:0,ban:0,print:0,risk:0,bub:0},
      edu:r.r(1.5,2.6)*Math.sqrt(rich),hea:r.r(1.5,2.5),hou:r.r(1.6,2.4),pol:r.r(1.3,2.2),corr:demo?r.r(.12,.35):r.r(.35,.6),safe:r.r(50,68),
      hap:52,stab:demo?r.r(56,72):r.r(48,62),appr:50,wear:0,pride:0,iss:{},mil:{bud:r.r(1.6,2.8),man:0,arms:r.r(4,10),plants:1,ready:.9},tech:{ind:r.i(0,1),soc:r.i(0,1),mil:r.i(0,1),sig:r.i(0,1),p:0,fo:'ind',lab:1},
      intel:{},mem:[],mods:[],queue:[],h:{gdp:[],un:[],inf:[],hap:[],debt:[],appr:[],mil:[],stab:[],pc:[]},rep:60,bills:[],scan:0,elog:[],cd:{},style:i};
    S.N.push(N);
    own[i].forEach(k=>{const x=S.R[k];x.ctrl=x.core=i;x.nm=city(cul[i])});
  }
  /* people and industry: scale to believable totals */
  const tp=D.sum(S.R.map(x=>x.pop));for(const x of S.R)x.pop*=245*Math.max(1,count/14)/tp;
  for(const n of S.N){const x=S.R[n.cap];x.pop*=2.1;x.inf=7;x.fort=2;x.nm=x.nm;
    for(const y of S.R)if(y.owner===n.i){y.pop=+y.pop.toFixed(3);y.inf=C((y.inf||r.r(3.2,5.6))*Math.pow(n.rich,.3),2,9);y.fac=y.pop*r.r(.28,.62)*Math.pow(n.rich,.7)*(y.res==='ore'||y.res==='port'?1.4:1)}}
  for(const x of S.R)for(const k of['pop','farm','mine','nrg','fac','inf'])x[k]=+x[k].toFixed(3);
  const sim=new Sim(S,G);S.rng=new D.Rng('play:'+S.seed).s;sim.r=new D.Rng(S.rng);sim.r0=r;
  for(const a of S.N){S.O[a.i]=[];for(const b of S.N){S.O[a.i][b.i]=a===b?100:0;if(a.i<b.i)S.P[a.i+'_'+b.i]={t:0,tr:0,al:0,na:0,tu:0,sa:0,cr:null}}}
  sim.genPast(r,person);
  sim.genParties(r,person);
  /* balance world supply against demand once, then let it drift */
  S.k={f:1,n:1,m:1,g:1};sim.market(true);
  const P={},N={};for(const c of['f','n','m','g']){P[c]=D.sum(S.N.map(n=>n.ec.prod[c]));N[c]=D.sum(S.N.map(n=>n.ec.need[c]));S.k[c]=N[c]/P[c]*(c==='g'?1.04:c==='f'?1.12:1.1)}
  sim.market();
  for(const n of S.N){const e=n.ec,pop=sim.pop(n.i);const tgt=pop*21*n.rich;const K0=sim.cap_(n.i),Lb=pop*.5;e.tfp=tgt/(Math.pow(K0,.35)*Math.pow(Lb,.65));e.gdp=tgt;e.tre=tgt*.02*(sb.rich||1);e.debt=tgt*r.r(.25,.85);n.mil.man=pop*.5}
  sim.genArmies(r);sim.genRel(r);
  for(const n of S.N){sim.econ(n,true);sim.people(n,true);for(let k=0;k<3;k++)sim.polls(n,true);sim.setup(n,r)}
  for(const n of S.N)for(const b of S.N)if(a=>a,n!==b)n.intel[b.i]=Math.round(C(22+sim.O(n.i,b.i)*.25+(sim.P(n.i,b.i).al?25:0)+n.tech.sig*5,8,80));
  if(!cfg.classicMap){sim.formPacts();if(sim.firstZones)sim.firstZones()}sim.genGoals(r);
  if(sb.rel)for(const a of S.N)for(const b of S.N)if(a!==b)S.O[a.i][b.i]=C(S.O[a.i][b.i]+sb.rel,-90,90);
  if(sb.tens)for(const k in S.P)S.P[k].t=C(S.P[k].t+sb.tens,0,90);
  sim.drain();S.news=[];
  if(cfg.me>=0){const n=S.N[cfg.me];if(cfg.side)sim.takeLead(n,cfg.side);S.me={n:cfg.me,party:n.pm,office:'head',pc:60,goals:[],leg:0,terms:0,won:0,lost:0,bt:{w:0,l:0},fund:0,tips:{},start:0};
    if(D.GOV[n.gov].demo){n.nextEl=r.i(26,36)*30}sim.newAgenda();sim.firstDay()}
  S.news=[];sim.mark();
  sim.initializeHorizons();sim.save();return sim;
};
/* Older saves can opt into a wider map. Keep every old region, lane,
   army and treaty ID. Only the additional cells need to be stored. */
D.expandWorld=function(source){
  const count=source.S.N.length;if(![6,8,10,12].includes(count))return null;
  const S=JSON.parse(JSON.stringify(source.save())),r=new D.Rng('extend:'+S.seed);
  const template=D.newGame({seed:'frontier:'+S.seed,shape:S.shape,me:-1,sb:S.set});
  const newcomers=template.S.N.slice(count,count+2),names=new Set(S.R.map(x=>x.nm));
  const water=source.G.cells.filter(c=>!c.edge&&!c.land),used=new Set();
  const distance=(a,b)=>D.dist(a.x,a.y,b.x,b.y);
  const unused=(pool,test)=>r.pick(pool.filter(item=>!S.N.some(n=>test(n,item))));
  const groups=S.extension??=[];
  for(const n of newcomers){
    const own=template.own(n.i).sort((a,b)=>(b.id===n.cap)-(a.id===n.cap));
    // Prefer a compact group with space around the capital. Keep the old
    // map intact even on fragmented archipelagos with narrow channels.
    const available=water.filter(c=>!used.has(c.id));
    const prior=source.G.land.concat([...used].map(id=>source.G.cells[id]));
    const gap=c=>Math.min(...prior.map(p=>distance(c,p)));
    const root=available.sort((a,b)=>gap(b)-gap(a))[0];
    if(!root||available.length<own.length)return null;
    const group=[];groups.push(group);
    for(const x of own){
      const score=c=>distance(c,root)+(group.length&&!c.nb.some(i=>group.some(t=>t[0]===i))?2000:0);
      const cell=available.filter(c=>!used.has(c.id)).sort((a,b)=>score(a)-score(b))[0];
      used.add(cell.id);
      const terrain=template.G.land[x.id];
      group.push([cell.id,terrain.terr,terrain.el]);
      let nm=x.nm;while(names.has(nm))nm='New '+nm;names.add(nm);
      S.R.push({...x,id:S.R.length,core:n.i,nm});
    }
    n.cap=S.R.length-group.length;
    const seen=new Set(S.R.slice(0,n.cap).map(x=>x.seat?.style));
    S.R[n.cap].seat.style=Array.from({length:14},(_,k)=>k).find(k=>!seen.has(k))??n.i;
    [n.name,n.adj]=unused(D.NATIONS,(z,a)=>z.name===a[0]||z.adj===a[1]);
    n.long=D.GOV[n.gov].f.replace('%',n.name);
    const colors=unused(D.NCOL,(z,a)=>z.col===a[0]);
    [n.col,n.col2]=colors;n.flag=D.mkFlag(r,colors);
    n.cur=unused(D.CUR,(z,c)=>z.cur===c);
    n.mem=[];n.past=[n.name+' joined the International Council in '+(S.y0+Math.floor(S.day/360))+'.'];
    n.since+=S.day;n.leader.d=S.day;if(n.nextEl)n.nextEl+=S.day;
    n.ac=0;n.intel={};n.ec.X=n.ec.I=n.ec.bal=0;
    S.O.push([]);S.flow.push([]);
    for(const b of S.N){
      S.P[b.i+'_'+n.i]={t:8,tr:0,al:0,na:0,tu:0,sa:0,cr:null};
      S.O[b.i][n.i]=S.O[n.i][b.i]=0;
      S.flow[b.i][n.i]=S.flow[n.i][b.i]=0;
      b.intel[n.i]=n.intel[b.i]=22;
    }
    S.O[n.i][n.i]=100;S.flow[n.i][n.i]=0;S.N.push(n);
    for(const frame of S.bk||[])frame[1]+=n.i.toString(36).repeat(group.length);
  }
  const sim=new Sim(S);
  sim.genArmies(r,newcomers);
  for(const n of newcomers)sim.pickGoal(n,r);
  const [a,b]=newcomers;
  sim.news('treaty',[a.i,b.i],a.name+' and '+b.name+' Join the International Council',
    'Both nations have opened their borders to trade and diplomatic missions.',{i:2,r:a.cap});
  sim.initializeHorizons();sim.mark();sim.drain();return sim;
};
D.mkFlag=function(r,col){const alt=['#f4efe2','#14201f','#f2c14e','#c8473f','#2f5d9b','#2e7d5b','#7a3b8f','#e8843c','#9fc4d6'];const a=col[0],b=r.pick(['#f4efe2','#f4efe2','#14201f','#f2c14e']);let c=r.pick(alt.filter(x=>x!==b&&x!==a));return{t:r.pick(['h3','v3','h2','cross','salt','chev','cant','disc','bend','quart','bars','edge']),a,b,c,e:r.pick(['star','sun','ring','tower','leaf','wave','gear','dia','three','none']),f:r.chance(.5)?1:0}};
Sim.prototype.pop=function(i){let s=0;for(const r of this.S.R)if(r.ctrl===i)s+=r.pop;return Math.max(.2,s)};
Sim.prototype.cap_=function(i){let s=0;for(const r of this.S.R)if(r.ctrl===i)s+=(r.fac*3+r.farm*1.1+r.mine*1.3+r.nrg*1.6+r.inf*.8)*(1-r.dev)*(r.owner===i?1:.45);return Math.max(.5,s)};
Sim.prototype.person=function(){return this.r.pick(D.FIRST)+' '+this.r.pick(D.LAST)};
})(globalThis.D=globalThis.D||{});
