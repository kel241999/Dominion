/* ==== civil.js ==== When a country turns on itself.
   The nation splits in two, each half with its own land, army and leader, and fights until one side wins or both give up. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;

/* ================= how divided is a country ================= */
/* every line is in points out of a hundred, so the screen can say why */
M.division=function(n){
  const L=[],add=(t,v)=>{if(v>=.5)L.push([t,v])},demo=D.GOV[n.gov].demo;
  add('Right-wing opposition to immigration',n.hz?.pressure||0);
  add('An unstable government',C((58-n.stab)*.95,0,46));
  add('Unhappy people',C((51-n.hap)*.7,0,26));
  add('Unrest in the streets',C((n.unr||0)*72,0,30));
  if(demo){
    const a=this.bySex(n,'f'),b=this.bySex(n,'m'),gap=Math.abs((a.left-a.right+b.left-b.right)/2);
    add('Left and right evenly matched',C(11-gap*90,0,11));
  }
  add('Tired of war',C(n.wear*.13,0,13));
  if(n.laws.lib.e<1.2)add('Freedoms taken away',C((1.2-n.laws.lib.e)*9,0,10));
  if(n.scar?.v>.5)add(n.scar.x,C(n.scar.v,0,30));
  return {v:C(D.sum(L.map(x=>x[1])),0,100),why:L.sort((a,b)=>b[1]-a[1])};
};
D.divisionWord=v=>v>=72?'Close to civil war':v>=55?'Dangerously divided':v>=38?'Divided':v>=20?'Some tension':'United';
/* a wound the country remembers for a while */
M.scarred=function(n,v,x){if(!n.scar||n.scar.v<v)n.scar={v,x};else n.scar.v=Math.min(30,n.scar.v+v*.4)};
M.civilRisk=function(n){
  if(n.civ||this.S.day<720||this.S.day-(n.lastCiv??-9999)<3600||this.own(n.i).length<5)return 0;
  const v=this.division(n).v;return v<55?0:Math.pow((v-55)/45,1.25)*.09;
};

/* ================= the split ================= */
const compass=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx>0?'East':'West'):(dy>0?'South':'North');
M.civilWar=function(n,cause,kind){
  const S=this.S,G=this.G,r=this.r,R=this.own(n.i),land=R.filter(x=>x.id!==n.cap&&x.ctrl===n.i);
  if(land.length<3||n.civ||S.N.filter(z=>!z.rebel||z.alive).length>=34)return null;
  /* who walks out: the places that lean away from the government, far from the capital, and already angry */
  const side=kind==="border"?-1:Math.sign(Math.round(D.wing(n.parties[n.pm])*5))||(r.chance(.5)?1:-1),lean=Object.fromEntries(this.states(n).map(s=>[s.r,s.lean])),c=G.land[n.cap];
  const pull=x=>-side*(lean[x.id]||0)+x.unr*1.6+D.dist(G.land[x.id].x,G.land[x.id].y,c.x,c.y)*.0016+(x.core!==n.i?.8:0);
  const total=D.sum(R.map(x=>x.pop)),want=r.r(.32,.46),first=land.slice().sort((a,b)=>pull(b)-pull(a))[0],out=[first];
  /* both halves should hang together on the map: count what would be cut off from the capital */
  const cut=o=>{const keep=new Set(R.filter(x=>!o.includes(x)).map(x=>x.id)),seen=new Set([n.cap]),q=[n.cap];while(q.length)for(const e of G.adj[q.pop()])if(keep.has(e.r)&&!seen.has(e.r)){seen.add(e.r);q.push(e.r)}return keep.size-seen.size};
  while(D.sum(out.map(x=>x.pop))/total<want&&out.length<R.length-2){
    const was=cut(out),near=x=>G.adj[x.id].filter(e=>out.some(o=>o.id===e.r)).length,free=land.filter(x=>!out.includes(x)),val=new Map(free.map(x=>[x,pull(x)+.4*near(x)-1.6*(cut([...out,x])-was)]));
    const by=L=>L.sort((a,b)=>val.get(b)-val.get(a))[0],next=by(free.filter(near))||by(free);
    if(!next)break;out.push(next);
  }
  if(out.length<2)return null;
  const share=D.sum(out.map(x=>x.pop))/total,rest=R.filter(x=>!out.includes(x));
  const mid=L=>[D.sum(L.map(x=>G.land[x.id].x))/L.length,D.sum(L.map(x=>G.land[x.id].y))/L.length],A=mid(out),B=mid(rest);

  /* a rebel country needs a seat at the table. Old rebel seats are used again */
  const spare=S.N.find(z=>!z.alive&&z.rebel),i=spare?spare.i:S.N.length,d=JSON.parse(JSON.stringify(n)),used=new Set(S.N.map(z=>z.name));
  let nm=(r.chance(.72)?compass(A[0]-B[0],A[1]-B[1]):'Free')+' '+n.name;if(used.has(nm))nm='New '+n.name;
  const tone=D.NCOL.find(q=>!S.N.some(z=>z.alive&&z.col===q[0]))||['#e8e2d0','#6b6455'];
  const op=(kind==="border"&&n.parties.filter(p=>this.borderParty(n,p)).sort((a,b)=>b.sup-a.sup)[0])||n.parties.filter(p=>p.i!==n.pm).sort((a,b)=>(D.wing(b)*-side)-(D.wing(a)*-side)||b.sup-a.sup).sort((a,b)=>(b.sup*(D.wing(b)*side<0?1:.3))-(a.sup*(D.wing(a)*side<0?1:.3)))[0]||n.parties[n.pm];
  for(const k of ['projectsAI','revenge','patron','hz','floorTag','benchmates','line','executive','roll','veterans','defenseMinister','tq','nq','files','mission','inquiry','docket','forum','record','cia','fbi','compute','aiDue','nationalAI','cyber','bourse','equities','reactor','deterrent','nuclearDue','bomber','corvette','declared','spoken','lastCrisis','refitJob','_cab','civ','scar','nomination','cov','cv','cvq','cvN','cvLost','deckRepair','navLog','fleetDue','net','moles','trk','turned','turnedBy','dbl','dblCharge','spyOps','fbiOps','spyLog','spyCd','fbiCd','caught','warned','fbiDown','ciaDown','sh'])delete d[k];
  /* the fleet splits the way the land does; carriers stay with the government */
  if(n.navy!=null){const k=Math.round(n.navy*share);d.navy=k;n.navy-=k}if(n.subs!=null){const k=Math.round(n.subs*share);d.subs=k;n.subs-=k}if(n.escorts){const k=Math.round(n.escorts*share);d.escorts=k;n.escorts-=k}
  Object.assign(d,{i,name:nm,adj:nm,alive:true,col:tone[0],col2:tone[1],flag:D.mkFlag(r,tone),cur:D.CUR.find(x=>!S.N.some(z=>z.alive&&z.cur===x))||n.cur,rebel:{of:n.i,d:S.day},
    gov:D.GOV[n.gov].demo?(r.chance(.4)?'junta':n.gov):'parl',pm:op.i,co:[],maj:true,coh:75,tid:0,since:S.day,ten:S.day,camp:0,elog:[],bills:[],suns:[],mods:[],queue:[],cd:{},dis:0,ero:0,ref_:0,neu:0,
    past:[`Broke away from ${n.name} in ${this.year()}.`],mem:[],wear:6,pride:26,stab:54,hap:C(n.hap+9,0,70),appr:58,founded:this.year(),intel:{...n.intel,[n.i]:82},completed:0,ac:0});
  d.long=D.GOV[d.gov].f.replace('%',nm);d.nextEl=D.GOV[d.gov].demo?S.day+720:0;delete d.fx;
  if(spare){this.delist(i);S.N[i]=d;}else S.N.push(d);
  this._pc=null;
  if(d.gov==='junta'){d.laws.emerg.l=Math.max(2,d.laws.emerg.l)}else d.laws.lib.l=Math.max(2,d.laws.lib.l);
  /* relations with everybody */
  S.O[i]=[];S.flow[i]=[];
  for(const b of S.N){
    if(b===d)continue;const a=Math.min(i,b.i),z=Math.max(i,b.i),o=S.O[b.i][n.i]??0;
    S.P[a+'_'+z]={t:b===n?100:12,tr:0,al:0,na:0,tu:0,sa:0,cr:null};
    S.O[b.i][i]=b===n?-70:C(-o*.35,-40,30);S.O[i][b.i]=b===n?-70:C((S.O[n.i][b.i]??0)*.4,-40,40);
    (S.flow[b.i]??=[])[i]=0;S.flow[i][b.i]=0;b.intel[i]=b===n?82:Math.round((b.intel[n.i]||22)*.8);
  }
  S.O[i][i]=100;S.flow[i][i]=0;
  /* land, money and people */
  for(const x of out){x.owner=x.ctrl=x.core=i;x.sg=null;x.gd=0;x.unr*=.3;x.yr=0;x.ig=0}
  n.queue=n.queue.filter(q=>q.r<0||S.R[q.r].owner===n.i);
  d.cap=out.slice().sort((a,b)=>b.pop-a.pop)[0].id;S.R[d.cap].fort=Math.max(S.R[d.cap].fort,1.5);delete S.R[d.cap].seat;
  const g=n.ec.gdp,b=n.ec.debt,t=n.ec.tre;
  Object.assign(d.ec,{gdp:g*share,debt:b*share,tre:Math.max(g*share*.02,t*share),pl:(d.ec.pl||total)*share,shock:.07,ban:0,bh:[]});
  for(const k of ['oq','ob','oa','iq','ib','trades','bonds','lastCash','bor','autoPaid','cabinetCash'])delete d.ec[k];
  d.ec.openCash=d.ec.tre;
  Object.assign(n.ec,{gdp:g*(1-share),debt:b*(1-share),tre:t*(1-share),pl:(n.ec.pl||total)*(1-share)});n.ec.shock+=.07;
  if(t*share>0){const q=n.ec.oq??={};q.civilwar=(q.civilwar||0)+t*share}
  d.h.gdp=d.h.gdp.map(v=>+(v*share).toFixed(2));n.h.gdp=n.h.gdp.map(v=>+(v*(1-share)).toFixed(2));
  const m=n.mil,m0={man:m.man,arms:m.arms};d.mil={...m,man:m0.man*share,arms:m0.arms*share+4,plants:Math.max(1,Math.round(m.plants*share))};m.man*=1-share;m.arms*=1-share;m.plants=Math.max(1,m.plants-d.mil.plants+1);
  /* neighbors sort themselves out: each side keeps more of its own kind */
  if(d.folk)for(const s of ['f','m'])for(const k of D.FOLKS){const w=D.FOLK[k].w;d.folk.mix[s][k]*=1-.3*w*side;n.folk.mix[s][k]*=1+.14*w*side}
  if(d.sport)delete d.sport.lg;
  /* soldiers choose too */
  for(const a of S.armies.filter(a=>a.n===n.i)){
    const inside=out.some(x=>x.id===a.r);if(a.f)continue;
    if(r.chance(inside?.86:.2)){a.n=i;a.mv=null;a.au=true;delete a.officer;if(!inside)a.r=r.pick(out).id}else if(inside){a.mv=null;a.r=r.pick(rest.filter(x=>x.ctrl===n.i).length?rest.filter(x=>x.ctrl===n.i):rest).id}
  }
  if(!S.armies.some(a=>a.n===i&&a.u.length))this.newArmy(i,d.cap,[]);
  const mine=()=>S.armies.filter(a=>a.n===i);
  for(let k=0;k<14&&this.pow(i)<this.pow(n.i)*.72;k++){const a=mine().filter(a=>D.corps(a)==="army").sort((p,q)=>p.u.length-q.u.length)[0];if(!a||a.u.length>=11){this.newArmy(i,r.pick(out).id,[this.unit('inf',12)]);continue}a.u.push(this.unit(r.pick(['inf','inf','arm','def','art','rec']),14))}
  /* leaders */
  const boss=d.parties[op.i];
  if(kind==='cartel'||op.i===n.pm){
    boss.ld=this.person();delete boss.bn;
    if(kind==='cartel'){boss.nm=n.hz.gang;boss.sh='SYN'}
  }else{n.parties[op.i].ld=this.person();delete n.parties[op.i].bn}
  this.newLeader(d);this.vital(d);
  this.placeSites(d);this.placeSites(n);this.pickGoal(d);
  const h=this.horizon(d);h.shares=this.horizon(n).shares.slice();h.relations=n.hz.relations;
  if(kind==='border'){d.laws.immig.l=d.laws.immig.e=0;d.hz.asylum=false}
  /* the war itself */
  const p=this.P(i,n.i);p.t=100;
  const w={id:S.uid++,nm:`the ${n.adj} Civil War`,A:[i],B:[n.i],why:[cause||this.gripe(n)],goal:n.cap,d:S.day,days:0,pt:0,ws:0,cas:{},bt:0,civil:{n:n.i,d:i,share:+share.toFixed(3)}};
  if(kind==='border')w.borderRevolt=true;
  S.wars.push(w);n.civ={w:w.id,d:i};d.civ={w:w.id,d:n.i};n.lastCiv=d.lastCiv=S.day;n.stab=Math.min(n.stab,34);n.scar={v:22,x:'The civil war'};
  this.cache.nb=this.cache.edge=null;
  this.news('coup',[n.i,i],`Civil War in ${n.name}`,[`${D.list(out.slice(0,3).map(x=>x.nm))}${out.length>3?` and ${out.length-3} more`:''} no longer answer to ${S.R[n.cap].nm}. ${d.leader.nm} of the ${boss.nm} has formed a rival government in ${S.R[d.cap].nm}.`,`It comes after months of anger over ${cause||this.gripe(n)}. Whole units are changing uniforms, and families are finding out which side they live on.`],{i:3,r:d.cap,hist:true});
  this.mark();this.emit('war',w);this.emit('map');
  if(this.isMe(n.i)){S.me.side={d:i,n:n.i};this.emit('civil',{n:n.i,d:i})}
  return d;
};
/* the player decides which half to lead */
M.pickSide=function(rebel){
  const S=this.S,m=S.me,q=m.side;if(!q)return false;delete m.side;
  const n=this.n(q.n),d=this.n(q.d);if(!rebel||!d.alive)return true;
  const own=n.parties[m.party],head=m.office==='head',nm=own.ld,b=this.bio(n,own),self=head?{k:n.leader.k,t:{...n.leader.t}}:{};
  /* your character changes sides, and whoever was next in line runs the old government */
  if(head){this.remember(n,'out');this.handOver(n,'deputy')}else{own.ld=this.person();delete own.bn}
  const P=d.parties[d.pm];P.ld=P.bn=nm;P.sex=b.sex;P.born=b.born;this.newLeader(d);Object.assign(d.leader,{born:b.born,sex:b.sex,d:S.day},self);delete d.line;delete d.executive;
  m.n=d.i;m.party=d.pm;m.office='head';m.pl=[];m.pc=Math.max(40,m.pc);d.rebel.me=1;
  for(const a of S.armies)if(a.n===d.i||a.n===n.i)a.au=a.n===n.i;
  S.dec=[];this.newAgenda();this.placeSites(d);this.emit('map');
  return true;
};

/* ================= the endings ================= */
const quiet=function(s,w){
  const S=s.S;S.wars=S.wars.filter(z=>z!==w);
  for(const f of S.fights.slice())if([w.civil.n,w.civil.d].includes(f.an)&&[w.civil.n,w.civil.d].includes(f.bn)){for(const k of ['A','B'])for(const id of f[k]){const a=s.army(id);if(a)a.f=0}S.fights=S.fights.filter(z=>z!==f)}
};
const absorb=function(s,n,d){
  /* the two halves become one country again, under the old name */
  const S=s.S,before=Math.max(.1,s.pop(n.i));
  for(const x of S.R){
    if(x.owner===d.i||x.core===d.i){if(x.owner===d.i){x.owner=x.ctrl=n.i}if(x.core===d.i)x.core=n.i;x.unr=C(x.unr+.1,0,.6);x.yr=0;x.sg=null;if(x.id===d.cap)delete x.seat}
    if(x.ctrl===d.i)x.ctrl=x.owner;if(x.owner===n.i&&x.ctrl===d.i)x.ctrl=n.i;
  }
  const k=s.pop(n.i)/before;n.ec.gdp+=d.ec.gdp;n.ec.debt+=d.ec.debt;D.payIn(n,'reunion',Math.max(0,d.ec.tre)*.6);if(d.navy)n.navy=s.navy(n)+d.navy;if(d.subs)n.subs=s.subs(n)+d.subs;if(d.escorts)n.escorts=(n.escorts||0)+d.escorts;n.ec.pl=(n.ec.pl||before)*k;n.h.gdp=n.h.gdp.map(v=>+(v*k).toFixed(2));n.mil.man+=d.mil.man*.5;n.mil.arms=Math.min(60,n.mil.arms+d.mil.arms*.4);
  d.alive=false;d.fell=S.day;delete d.civ;
  for(const key in S.P)if(key.split('_').includes(String(d.i)))Object.assign(S.P[key],{tr:0,al:0,na:0,sa:0,cr:null,t:0});
  const z=s.zoneOf?.(d.i);if(z)z.ids=z.ids.filter(i=>i!==d.i);
  s.cache.nb=s.cache.edge=null;s.placeSites(n);
};
M.civilEnd=function(w,how){
  const S=this.S,n=this.n(w.civil.n),d=this.n(w.civil.d),m=S.me,meN=m&&m.n===n.i,meD=m&&m.n===d.i,yrs=Math.max(1,Math.round(w.days/30)),cas=D.sum(Object.values(w.cas)),cost=`It lasted ${D.mos(yrs)} and cost about ${cas.toLocaleString('en-US')} lives.`;
  /* a side with nowhere left to stand cannot become a country */
  if(how==='split'){const stands=z=>S.R.some(x=>(x.owner===n.i||x.owner===d.i)&&x.ctrl===z.i);if(!stands(d))how='loyal';else if(!stands(n))how='rebels'}
  if(w.borderRevolt&&how==='rebels'){n.laws.immig.l=n.laws.immig.e=0;n.hz.asylum=false}
  if(w.cartel){n.hz.cartel=how==='loyal'?4:how==='split'?45:99;n.hz.dirty=n.hz.cartel*.75;n.hz.result='Campaign ended · '+(how==='loyal'?'state victory':how==='split'?'partition':'cartel victory')}
  quiet(this,w);delete n.civ;delete d.civ;n.scar={v:12,x:'Wounds of the civil war'};
  if(how==='split'){
    for(const x of S.R){if((x.owner===n.i||x.owner===d.i)&&x.ctrl!==x.owner&&!this.war(x.ctrl,x.owner))x.owner=x.core=x.ctrl;if(x.sg&&!this.war(x.sg.n,x.ctrl))x.sg=null}
    for(const z of [n,d])if(S.R[z.cap].owner!==z.i)this.newCap(z);
    const p=this.P(n.i,d.i);p.tu=S.day+1800;p.t=62;this.mem(n.i,d.i,'loss',-30,`${d.name} tore the country in two`,240);
    for(const z of [n,d])if(z.alive){z.stab=C(z.stab+9,0,100);this.placeSites(z)}d.rebel.free=1;
    for(const a of S.armies)if((a.n===n.i||a.n===d.i)&&!a.f&&!this.pal(a.n,S.R[a.r].ctrl)&&!this.war(a.n,S.R[a.r].ctrl))this.goHome(a);
    this.news('peace',[n.i,d.i],`${n.name} Is Now Two Countries`,[`${n.leader.nm} and ${d.leader.nm} signed the papers without shaking hands. ${d.name} takes its own seat at the Council.`,cost],{i:3,r:d.cap,hist:true});
  }else{
    const win=how==='rebels';
    for(const a of S.armies)if(a.n===d.i){if(win||this.r.chance(.35)){a.n=n.i;a.mv=null;a.au=!meN||win;delete a.officer}else a.u=[]}
    S.armies=S.armies.filter(a=>a.n!==d.i);
    if(win){
      /* the rebel government becomes the government */
      const P=n.parties[d.pm]||n.parties[n.pm],l=d.leader;if(n.leader.nm!==l.nm&&!n.roll?.some(x=>x.b===S.day))this.remember(n,'out');
      n.gov=d.gov;n.long=D.GOV[n.gov].f.replace('%',n.name);n.pm=P.i;n.co=[];n.maj=true;n.coh=76;n.tid++;n.since=n.ten=S.day;n.camp=0;n.nextEl=D.GOV[n.gov].demo?S.day+900:0;P.ld=P.bn=l.nm;P.sex=l.sex;P.born=l.born;n.leader={...l,p:P.i};delete n.line;delete n.executive;
      for(const k of ['lib','emerg','surv','draft'])n.laws[k]={...d.laws[k]};
    }
    absorb(this,n,d);
    /* the old capital may be in somebody else's hands by now */
    if(S.R[n.cap].owner!==n.i){if(S.R[d.cap].owner===n.i)n.cap=d.cap;else this.newCap(n)}
    for(const a of S.armies)if(a.n===n.i&&!a.f&&!this.pal(n.i,S.R[a.r].ctrl)&&!this.war(n.i,S.R[a.r].ctrl))this.goHome(a);
    n.stab=win?46:52;n.pride=C(n.pride+(win?6:16),-80,80);this.mod(n,'hap',3,12,'the end of the war');this.vital(n);
    this.news('peace',n.i,win?`Rebels Take Power in ${n.name}`:`${n.name} Is Whole Again`,[win?`${n.leader.nm} walked into the capital with the same people who had been called traitors a month before.`:`The last rebel units laid down their arms. ${n.leader.nm} asked both sides to bury their dead before they buried each other in court.`,cost],{i:3,r:n.cap,hist:true});
    if(meD){
      m.n=n.i;
      if(win){m.party=n.pm;m.office='head';m.leg+=25;m.pc=C(m.pc+25,0,150)}
      else{m.office='strat';m.party=Math.min(m.party,n.parties.length-1);m.leg=Math.max(0,m.leg-8);n.parties[m.party].ld=n.parties[m.party].bn=d.leader.nm;n.parties[m.party].sex=d.leader.sex;n.parties[m.party].born=d.leader.born;this.emit('office',{k:'strat',why:'amnesty'})}
      this.newAgenda();
    }else if(meN){
      if(win){m.office=m.party===n.pm?'head':'strat';if(m.office==='strat')this.emit('office',{k:'strat',why:'rebels'})}
      else{m.leg+=20;m.pc=C(m.pc+20,0,150)}
    }
  }
  this.mark();this.emit('peace',{w,win:null,names:[]});this.emit('map');
};
/* the war ends its own way: a capital falls, one side runs out of land, or both run out of will */
const talks=M.talks;
M.talks=function(w){
  if(!w.civil){talks.call(this,w);return}
  const S=this.S,n=this.n(w.civil.n),d=this.n(w.civil.d);
  if(!n.alive||!d.alive){if(d.alive&&!n.alive){n.alive=true;n.cap=d.cap}this.civilEnd(w,d.alive?'rebels':'loyal');return}
  const held=(a,b)=>this.own(a).filter(x=>x.ctrl===a).length/Math.max(1,this.own(a).length),capN=S.R[n.cap].ctrl!==n.i,capD=S.R[d.cap].ctrl!==d.i,hn=held(n.i),hd=held(d.i);
  if(capD&&hd<.5||hd<.2){this.civilEnd(w,'loyal');return}
  if(capN&&hn<.5||hn<.2){this.civilEnd(w,'rebels');return}
  if(w.days<300)return;
  const me=S.me&&(S.me.n===n.i||S.me.n===d.i)&&S.me.office==='head',a=this.endWish(w,d.i),b=this.endWish(w,n.i);
  if(me){if((w.ask||0)<=S.day&&(S.me.n===n.i?a:b)>.5){w.ask=S.day+240;S.dec.push({k:'partition',w:w.id,a:S.me.n===n.i?d.i:n.i});this.emit('decision')}return}
  if(a+b>.95&&Math.min(a,b)>.3&&this.r.chance(.28)||w.days>1080&&this.r.chance(.2))this.civilEnd(w,'split');
};
D.DEC.partition={
  t:(s,n,d)=>`${s.n(d.a).name} offers to end it`,
  x:(s,n,d)=>{const w=s.S.wars.find(w=>w.id===d.w);return w?`Both sides keep the land their soldiers stand on today, and the country becomes two. The war has lasted ${D.mos(Math.round(w.days/30))}. Nobody remembers what the first argument was about.`:'The war is already over.'},
  o:[['Accept the split','Two countries, one border, and peace',(s,n,d)=>{const w=s.S.wars.find(w=>w.id===d.w);if(w)s.civilEnd(w,'split')}],
     ['Fight for the whole country','They may not offer again soon',(s,n)=>{n.wear=C(n.wear+4,0,100)}]]
};
/* any other treaty that ends a civil war is a split as well */
const endWar=M.endWar;
M.endWar=function(w,t,cap){if(w.civil){this.civilEnd(w,'split');return}return endWar.call(this,w,t,cap)};
/* losing your last region in a civil war ends the war, not the country */
const fall=M.fall;
M.fall=function(n){
  const w=n.civ&&this.S.wars.find(w=>w.id===n.civ.w);
  if(w?.civil){this.civilEnd(w,n.i===w.civil.n?'rebels':'loyal');return}
  return fall.call(this,n);
};

/* A country can fall in one war while it still fights in another. It leaves those as well, and a war with nobody left on one side is over.
   Before this, the living stayed at war with a name on a list, and grew tired of it for years. */
M.buryWars=function(){
  const S=this.S,up=i=>this.n(i).alive;let hit=false;
  for(const w of S.wars.slice()){
    if(w.civil)continue;
    const A=w.A.filter(up),B=w.B.filter(up);if(A.length===w.A.length&&B.length===w.B.length)continue;
    hit=true;
    if(A.length&&B.length){w.A=A;w.B=B}
    else if(A.length||B.length)this.endWar(w,{win:A.length?'A':'B',signed:true,cede:[]});
    else S.wars=S.wars.filter(z=>z!==w);
  }
  if(!hit)return;
  /* the treaties above can end another country */
  if(S.wars.some(w=>!w.civil&&[...w.A,...w.B].some(i=>!up(i))))return this.buryWars();
  for(const f of S.fights.slice())if(!up(f.an)||!up(f.bn)||!this.war(f.an,f.bn)){for(const k of['A','B'])for(const id of f[k]){const q=this.army(id);if(q)q.f=0}S.fights=S.fights.filter(z=>z!==f)}
};

/* god mode can start one too */
D.GODP.split=['Civil war','A country turns on itself','split','Power'];
const god=M.god;
M.god=function(k,r){
  if(k!=='split')return god.call(this,k,r);
  const n=this.n(this.S.R[r].owner);if(n.civ)return `${n.name} is already at war with itself`;
  const d=this.own(n.i).length>3&&this.civilWar(n,'an argument older than anyone in it');if(!d)return `${n.name} is too small to split in two`;
  return '';
};

/* ================= what leaves a scar ================= */
const election=M.election;
M.election=function(n,why){
  const r=election.call(this,n,why);
  if(r?.us&&(r.us.split||r.us.house))this.scarred(n,15,'An election half the country rejects');
  else if(r){const v=r.v.slice().sort((a,b)=>b-a);if(v[0]-v[1]<.008)this.scarred(n,8,'A vote too close to call')}
  return r;
};
const coup=M.coup;M.coup=function(n){coup.call(this,n);this.scarred(n,20,'The army seizing power')};
const gone=M.leaderGone;M.leaderGone=function(n,how,x){const g=gone.call(this,n,how,x);if(how==='plot')this.scarred(n,10,'The killing of '+g.nm);return g};
const pol=M.politics;
M.politics=function(n){
  pol.call(this,n);
  if(n.alive&&this.S.R[n.cap].owner!==n.i){this.newCap(n);if(!n.alive)return}
  if(n.scar){n.scar.v*=.94;if(n.scar.v<.6)delete n.scar}
  const p=n.alive?this.civilRisk(n):0;if(p&&this.r.chance(p)){
    if(n.hz?.pressure>30)this.civilWar(n,'a right-wing revolt over immigration','border');
    else this.civilWar(n,this.division(n).why[0]?.[0]==='Unhappy people'?null:this.gripe(n));}
};
})(globalThis.D);
