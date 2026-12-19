/* ==== action.js ==== */
/* action: straits and blockades, naval clashes, covert ops, riots, battlefield mistakes */
(function(D){'use strict';
const C=D.clamp,M=D.Sim.prototype;
/* ---- straits: the narrowest sea crossings. Same world, same straits ---- */
D.straitsOf=function(G,S){if(G._st)return G._st;const suf=['Strait','Narrows','Sound','Passage'];let L=G.lanes.slice(0,G.originalLanes).map((l,i)=>[l,i]).sort((a,b)=>a[0].d-b[0].d);const near=L.filter(z=>z[0].d<270);L=(near.length?near:L.filter(z=>z[0].d<400).slice(0,1)).slice(0,G.shape>=6?5:3);
  return G._st=L.map(([l,i])=>{const a=G.land[l.a],b=G.land[l.b];return{l:i,a:l.a,b:l.b,x:.25*a.x+.5*l.cx+.25*b.x,y:.25*a.y+.5*l.cy+.25*b.y,nm:`${S.R[l.a].nm} ${suf[D.hash(S.seed+':st'+i)%4]}`}})};
M.straits=function(){return D.straitsOf(this.G,this.S)};
M.stOf=function(l){return this.straits().find(q=>q.l===l)};
M.closed=function(l){const z=this.S.st&&this.S.st[l];return z&&this.n(z.by).alive?z:null};
M.shores=function(q){return[...new Set([this.S.R[q.a].ctrl,this.S.R[q.b].ctrl])]};
M.coastal=function(i){return this.S.R.some(x=>x.owner===i&&this.G.land[x.id].coast)};
M.navy=function(n){if(n.navy==null){const c=this.S.R.filter(x=>x.owner===n.i&&this.G.land[x.id].coast).length;n.navy=Math.max(2,Math.round(c*1.1+n.ec.gdp/90))}return n.navy};
const The=q=>'the '+q.nm;
M.closeStrait=function(i,l,why){const S=this.S,q=this.stOf(l);if(!q||this.closed(l))return;S.st=S.st||{};S.st[l]={by:i,d:S.day};const n=this.n(i),sh=this.shores(q);
  for(const b of this.live()){if(b.i===i||this.pal(b.i,i))continue;this.op(b.i,i,-9);if(sh.includes(b.i)||this.coastal(b.i)){const p=this.P(i,b.i);p.t=C(p.t+(sh.includes(b.i)?22:12),0,100)}this.mem(b.i,i,'strait',-10,`${n.name} closing the ${q.nm}`,90)}
  n.rep=C(n.rep-6,0,100);
  this.news('crisis',[i,...sh.filter(x=>x!==i)],this.r.pick([`${n.name} Closes ${The(q)}`,`Warships Seal ${The(q)}`,`${n.adj} Gunboats Block ${The(q)}`]),[`${n.adj} patrol boats and a line of mines now stretch across the ${q.nm}. ${why||'Ships of every flag are being turned back.'}`,`Tankers are already waiting at anchor. Fuel and goods will cost more until it reopens, and someone will try to force it.`],{i:3,r:q.a});this.emit('map')};
M.openStrait=function(l,how){const S=this.S,q=this.stOf(l),z=this.closed(l);if(!z){if(S.st)delete S.st[l];return}delete S.st[l];
  if(how!=='quiet')this.news('crisis',[z.by],`${D.cap(The(q))} Reopens`,[how||`${this.n(z.by).name} has lifted its blockade. The first convoys are moving through.`,'Shipping firms expect prices to settle within a few months.'],{i:2,r:q.a});this.emit('map')};
/* a blockade chokes trade for everyone outside the closer's circle */
const acc0=M.access;M.access=function(a,b){let v=acc0.call(this,a,b);if(!v||!this.S.st)return v;for(const k in this.S.st){const z=this.closed(+k);if(z&&!this.pal(a,z.by)&&!this.pal(b,z.by))v*=.8}return v};
/* and armies cannot cross a closed strait unless the closer is a friend */
M.path=function(a,to){if(!this.canDeploy(a,to))return null;return D.route(this.G,a.r,to,(u,v,e)=>{if(!this.canMoveThrough(a,v))return Infinity;if(e.sea){const z=this.closed(e.lane);if(z&&!this.pal(a.n,z.by))return Infinity}const c=this.S.R[v].ctrl;if(c===a.n)return this.stepDays(a,u,e);if(this.war(a.n,c))return this.cfire(a.n,c)?Infinity:this.stepDays(a,u,e)*1.6+(v===to?0:9);if(this.P(a.n,c).al||this.silkPass(a.n,u,v))return this.stepDays(a,u,e)*1.1;return Infinity})};
/* a closed strait is a reason for war */
const cas0=M.casus;M.casus=function(a,b){const c=cas0.call(this,a,b);for(const q of this.straits()){const z=this.closed(q.l);if(!z||z.by!==b||!this.coastal(a))continue;const sh=[q.a,q.b].map(k=>this.S.R[k]).find(x=>x.ctrl===b&&x.owner===b&&x.id!==this.n(b).cap);const w=.42+(this.n(a).ec.sat.n<.95?.12:0);c.W.push(['need',w,`the closing of the ${q.nm}`,sh?sh.id:this.S.R.find(x=>x.owner===b&&x.id!==this.n(b).cap)?.id]);c.v+=w*this.S.set.aggr}c.W.sort((x,y)=>y[1]-x[1]);return c};
const dec0=M.declare;M.declare=function(a,b,why,goal){const had=this.war(a,b);const r=dec0.call(this,a,b,why,goal);const w=this.war(a,b);if(w&&!had){const q=this.straits().find(q=>(why||[]).some(t=>String(t).includes('closing of the '+q.nm)));if(q){w.nm=`the ${q.nm} War`;w.st=q.l}}return r};
M.escortLock=function(n){
 if(!n.branches?.marines||!n.branches?.navy)return 'Establish Marines and Navy';
 if(n.nq?.some(o=>o.escort))return 'Escorts under construction';
 if(n.ec.tre<n.ec.gdp*.003)return 'Insufficient funds';
 return this.shortage(n,D.orders.corvette);
};
M.escorts=function(n){
 if(this.escortLock(n)||!this.issue(n,D.orders.corvette))return false;
 n.ec.tre-=n.ec.gdp*.003;
 (n.nq??=[]).push({d:this.S.day+90,k:2,escort:true});return true;
};
M.fleetPower=function(n){
 const ships=this.navy(n),escorts=n.escorts||0;
 return (ships+escorts)*D.seaBonus(n)*(1+.05*n.tech.mil)*(ships&&escorts?1.15:1);
};
M.naval=function(a,b,q){const r=this.r,A=this.n(a),B=this.n(b),fa=this.navy(A)+(A.escorts||0),fb=this.navy(B)+(B.escorts||0);if(fa<1)return null;
  let pa=Math.pow(this.fleetPower(A),1.4),pb=Math.pow(this.fleetPower(B)*1.15,1.4),p=pa/(pa+pb),bl=null;
  if(r.chance(.25)){bl=r.chance(.5)?a:b;p=C(p+(bl===a?-.12:.12),.04,.96)}
  const win=r.chance(p),la=Math.min(fa,Math.max(win?0:1,Math.round(fa*(win?r.r(.05,.2):r.r(.25,.45))))),lb=Math.min(fb,Math.max(win?1:0,Math.round(fb*(win?r.r(.25,.45):r.r(.05,.2)))));
  const losses=(n,total,lost)=>{
   const share=total?Math.round(lost*(n.escorts||0)/total):0;
   n.escorts=(n.escorts||0)-share;n.navy-=lost-share;
  };
  losses(A,fa,la);losses(B,fb,lb);const men=(la+lb)*r.i(180,320);
  const w=this.war(a,b);if(w){w.cas[a]=(w.cas[a]||0)+la*250;w.cas[b]=(w.cas[b]||0)+lb*250;const sg=w.A.includes(a)?1:-1;w.pt=C((w.pt||0)+sg*(win?4:-3),-45,45)}
  A.pride=C(A.pride+(win?this.glory(A,5):-4),-80,80);B.pride=C(B.pride+(win?-5:this.glory(B,4)),-80,80);
  const X=bl!==null&&this.n(bl).adj,BL=bl===null?'':r.pick([`A garbled signal sent half the ${X} squadron to the wrong side of the channel.`,`A ${X} destroyer strayed into its own minefield.`,`${X} gunners fired on one of their own supply ships in the smoke.`]);
  if(win)this.openStrait(q.l,'quiet');
  this.news('battle',[a,b],win?r.pick([`${A.adj} Fleet Breaks the Blockade of ${The(q)}`,`Battle of ${The(q)}: ${A.name} Forces the Passage`]):r.pick([`${B.adj} Navy Holds ${The(q)}`,`${A.name} Fails to Force ${The(q)}`]),[`${A.adj} warships tried to force the ${q.nm}. ${win?`${B.name} lost ${D.num(lb)} ship${lb===1?'':'s'} and its gunboats pulled back. The strait is open again.`:`${A.name} lost ${D.num(la)} ship${la===1?'':'s'} before turning back. The blockade stands.`}`,BL||`About ${men.toLocaleString('en-US')} sailors were killed or wounded.`],{i:this.isMe(a)||this.isMe(b)?3:2,r:win?q.a:q.b});
  return{win,la,lb,bl}};
M.straitMonth=function(){const S=this.S,r=this.r;S.st=S.st||{};
  for(const q of this.straits()){const z=this.closed(q.l);
    if(z){const c=this.n(z.by);
      if(!this.shores(q).includes(z.by)){this.openStrait(q.l,`With ${c.name} pushed off both shores, the blockade has collapsed. Ships are moving again.`);continue}
      for(const b of this.live()){if(b.i===z.by||this.pal(b.i,z.by)||!this.coastal(b.i))continue;this.mod(b,'inf',.35,1,'strait closed');this.mod(b,'conf',-.006,1,'strait closed');this.op(b.i,z.by,-1.5);const p=this.P(b.i,z.by);p.t=C(p.t+2.5,0,100)}
      for(const b of this.live()){if(b.i===z.by||!this.war(b.i,z.by)||this.cfire(b.i,z.by)||!this.coastal(b.i)||this.fleetPower(b)<1)continue;if(this.isMe(b.i)&&!S.me.auto)continue;if(r.chance(.3)){this.naval(b.i,z.by,q);break}}
      if(this.closed(q.l)&&!this.isMe(z.by)&&!this.atWar(z.by)&&S.day-z.d>240&&r.chance(.05+c.leader.t.cau*.05))this.openStrait(q.l)}
    else for(const i of this.shores(q)){const n=this.n(i);if(this.isMe(i)||!n.alive)continue;const t=n.leader.t;
      const foes=this.live().filter(b=>b.i!==i&&!this.pal(i,b.i)&&this.coastal(b.i)&&(this.war(i,b.i)||this.P(i,b.i).t>58||S.O[i][b.i]<-45));if(!foes.length)continue;
      const war=foes.filter(b=>this.war(i,b.i));if(r.chance((war.length?.14:.02)*(.5+t.agg)*(S.set.aggr||1))){this.closeStrait(i,q.l,war.length?`${n.name} says no ship bound for ${D.list(war.map(b=>b.name))} will pass.`:`${n.leader.nm} calls it a security measure aimed at ${foes[0].name}.`);break}}}
  for(const n of this.live()){if(n.nq&&n.nq.length)n.nq=n.nq.filter(o=>{if(S.day>=o.d){if(o.escort)n.escorts=(n.escorts||0)+o.k;else n.navy=this.navy(n)+o.k;if(this.isMe(n.i))this.emit('toast',`${D.cap(D.num(o.k))} new ${o.escort?"Marine escorts":"warships"} join the fleet`);return false}return true});
    if(!this.isMe(n.i)&&this.straits().some(q=>{const z=this.closed(q.l);return z&&(z.by===n.i||this.war(n.i,z.by))})&&r.chance(.15)&&n.ec.tre>n.ec.gdp/12*.3){if(!n.escorts&&this.escorts(n))continue;n.ec.tre-=n.ec.gdp*.004;n.navy=this.navy(n)+1}}};
/* ---- covert work in one region, no war needed ---- */
M.sabT=function(x){const nm=x.res?D.RES[x.res].toLowerCase():null;return x.mine>=x.nrg&&x.mine>=x.fac*.6?['mine',x.res==='ore'||x.res==='rare'?nm:'mines']:x.nrg>=x.fac*.6?['nrg',['oil','gas','uran'].includes(x.res)?nm:'power station']:['fac','factories']};
M.flipOdds=function(x){return C(.15+x.unr*.6-.06*x.fort,.08,.7)};
M.covRisk=function(a,b){const A=this.n(a),B=this.n(b);return C(.16+.05*B.tech.sig-.04*A.tech.sig+(B.laws.surv.e-2)*.06,.06,.6)};
M.covOps=function(a,rid){const S=this.S,x=S.R[rid],A=this.n(a),G=A.ec.gdp,o=[],t=this.sabT(x);
  o.push({k:'riot',n:'Stir up protests',s:'Pay organizers and print leaflets. Unrest rises fast',pc:8,m:0});
  o.push({k:'strike',n:'Fund a strike',s:'Work stops there for a few months',pc:10,m:G*.002});
  o.push({k:'sab',n:`Sabotage the ${t[1]}`,s:'Lasting damage to what this place makes',pc:14,m:G*.004});
  o.push({k:'prop',n:'Pirate radio',s:x.core===a?`Remind them they were once ${A.adj}`:'Feed them stories about their own government',pc:5,m:G*.001});
  if(x.core===a&&x.id!==this.n(x.owner).cap&&this.G.adj[rid].some(e=>S.R[e.r].owner===a))o.push({k:'flip',n:'Back a breakaway',s:`Arm local leaders who want to rejoin ${A.name}. Odds about ${Math.round(this.flipOdds(x)*100)}%`,pc:25,m:G*.006});
  return o};
M.covert=function(a,rid,k){const S=this.S,r=this.r,x=S.R[rid],A=this.n(a),b=x.owner,B=this.n(b),o=this.covOps(a,rid).find(z=>z.k===k);if(!o||b===a)return{ok:0,msg:'Not possible here'};
  A.cov=A.cov||{};if(A.cov[rid]>S.day)return{ok:0,msg:'Your people there are lying low'};const me=this.isMe(a);
  if(me&&S.me.pc<o.pc)return{ok:0,msg:'Not enough influence'};if(A.ec.tre<o.m)return{ok:0,msg:'Not enough money'};
  if(me)S.me.pc-=o.pc;A.ec.tre-=o.m;A.cov[rid]=S.day+60;let caught=r.chance(this.covRisk(a,b)+(k==='flip'?.12:0)),msg='';
  if(k==='riot'){x.unr=C(x.unr+.24,0,1);msg=`Leaflets are out in ${x.nm}. Unrest is rising`;if(x.unr>.55&&r.chance(.6)){this.riot(B,x);msg=`Crowds are in the streets of ${x.nm}`}}
  else if(k==='strike'){x.dev=C(x.dev+.14,0,1);x.unr=C(x.unr+.08,0,1);msg=`${x.nm} has stopped working`;this.news('unrest',b,`Strike Shuts Down ${x.nm}`,[`Workers across ${x.nm} walked out this week. Nobody can say who is paying the strike fund.`,'Factories and mines there will produce little until it ends.'],{i:2,r:rid})}
  else if(k==='sab'){const t=this.sabT(x);x[t[0]]*=.78;x.dev=C(x.dev+.08,0,1);msg=`The ${t[1]} in ${x.nm} ${/s$/.test(t[1])?"are":"is"} burning`;this.news('inc',b,r.pick([`Explosion at the ${D.title(t[1])} in ${x.nm}`,`Fire Guts the ${D.title(t[1])} Near ${x.nm}`]),[`Investigators say the blast in ${x.nm} was no accident.`,`Repairs will take years. ${B.name} has promised to find whoever did it.`],{i:2,r:rid})}
  else if(k==='prop'){x.unr=C(x.unr+(x.core===a?.16:.1),0,1);B.stab=C(B.stab-1,0,100);msg=`Your broadcasts are reaching ${x.nm}`}
  else if(k==='flip'){if(!caught&&r.chance(this.flipOdds(x))){x.owner=x.ctrl=a;x.yr=0;x.ig=0;x.unr*=.5;x.sg=null;const p=this.P(a,b);p.t=C(p.t+25,0,100);this.mem(b,a,'loss',-30,`${x.nm} broke away to ${A.name}`,200);B.pride-=12;A.pride+=10;S.armies.filter(z=>z.r===rid&&z.n===b).forEach(z=>this.goHome(z));
      this.news('terr',[b,a],`${x.nm} Breaks Away to Join ${A.name}`,[`Local leaders in ${x.nm} declared for ${A.name} overnight. ${B.adj} police withdrew without a fight.`,`${B.name} says the uprising was paid for from abroad. It cannot prove it yet.`],{i:3,r:rid});this.emit('map');msg=`${x.nm} is yours`}
    else{x.unr=C(x.unr+.1,0,1);caught=true;msg='The breakaway failed'}}
  if(caught){const p=this.P(a,b);p.t=C(p.t+18,0,100);this.op(b,a,-18);this.mem(b,a,'spy',-16,`${A.adj} agents caught in ${x.nm}`,120);A.rep=C(A.rep-4,0,100);for(const c of this.live())if(c.i!==a&&c.i!==b)this.op(c.i,a,-3);
    this.news('inc',[b,a],r.pick([`${B.name} Catches ${A.adj} Agents in ${x.nm}`,`${A.adj} Spy Ring Exposed in ${x.nm}`]),[`Police in ${x.nm} arrested ${D.num(r.i(2,6))} people they say were paid by ${A.name}.`,`${A.name} denies it. ${B.leader.nm} has called in the ambassador.`],{i:2,r:rid});msg+='. Your agents were caught'}
  return{ok:1,msg,caught}};
M.covertAI=function(){const S=this.S,r=this.r;for(const n of this.live()){if(this.isMe(n.i)||!r.chance(.035*(.4+n.leader.t.agg)*(S.set.aggr||1)))continue;
  const F=this.live().filter(b=>b!==n&&!this.pal(n.i,b.i)&&(S.O[n.i][b.i]<-30||this.P(n.i,b.i).t>50||this.war(n.i,b.i)));if(!F.length)continue;const b=r.pick(F);
  const R=S.R.filter(x=>x.owner===b.i&&x.id!==b.cap);if(!R.length)continue;const x=r.weighted(R,x=>(x.core===n.i?3:1)*(this.G.adj[x.id].some(e=>S.R[e.r].owner===n.i)?2:.5));
  const L=this.covOps(n.i,x.id).filter(o=>n.ec.tre>o.m*3);if(!L.length)continue;const o=r.weighted(L,o=>({riot:1,strike:.6,sab:.7,prop:.8,flip:x.unr>.5?1:0})[o.k]);
  const res=this.covert(n.i,x.id,o.k);if(res.ok&&this.isMe(b.i)&&!res.caught&&(o.k==='riot'||o.k==='prop'))this.emit('toast',`Something is stirring in ${x.nm}. Nobody has claimed it`)}};
/* ---- riots: people in the streets, and sometimes a police mistake ---- */
M.riot=function(n,x){const r=this.r,S=this.S,e=n.ec;x.dev=C(x.dev+.05,0,1);x.unr=C(x.unr*.92,0,1);n.stab=C(n.stab-1.5,0,100);const war=this.atWar(n.i);
  const who=e.sat.f<.9?'bread':war&&this.L(n,'draft')>2.4?'draft':war&&n.wear>25?'war':e.un>9?'jobs':n.hou<1.6?'rent':r.pick(['students','dock','farm']);
  const T={bread:[`Bread Riots in ${x.nm}`,`Crowds broke into grain stores in ${x.nm} after food prices jumped again.`],war:[`Anti-War March Fills ${x.nm}`,`Tens of thousands marched through ${x.nm} carrying the names of the dead on bedsheets.`],draft:[`Draft Office Burned in ${x.nm}`,`Young people in ${x.nm} tore up call-up papers outside the recruiting office, then set it alight.`],jobs:[`Jobless Workers Block Roads Into ${x.nm}`,`Laid-off workers parked trucks across every highway into ${x.nm}.`],rent:[`Tenants Occupy City Hall in ${x.nm}`,`Families facing eviction in ${x.nm} have moved into the city hall lobby with mattresses.`],students:[`Students Seize the Campus in ${x.nm}`,`Students in ${x.nm} have barricaded the university and are broadcasting their demands.`],dock:[`Dockworkers Shut Down ${x.nm}`,`Cranes in ${x.nm} stood idle as dockworkers walked out and blocked the gates.`],farm:[`Farmers Dump Crops in the Streets of ${x.nm}`,`Tractors rolled into ${x.nm} and left a season of crops on the courthouse steps.`]}[who];
  let b2='Police kept their distance. Organizers promise to come back every week until something changes.';
  if(r.chance(.22)){b2=r.pick(['A police unit fired into the crowd. Several people were killed, and the anger has spread to other cities.','An officer drove a truck into the barricade. Footage of the crash is everywhere.','Police arrested the wrong man as the ringleader, a bus driver on his way home, and the crowds doubled.']);for(const y of S.R)if(y.ctrl===n.i)y.unr=C(y.unr+.04,0,1);x.unr=C(x.unr+.12,0,1);n.stab-=2}
  this.news('unrest',n.i,T[0],[T[1],b2],{i:2,r:x.id})};
/* ---- battlefield mistakes in battles nobody commands by hand ---- */
const BLK={ff:a=>`${a} artillery dropped a barrage on its own forward trenches.`,road:a=>`A ${a} column took the wrong road and arrived a day late.`,early:a=>`A ${a} commander attacked before the guns were in place.`,intel:a=>`${a} scouts badly misjudged the enemy's numbers.`,ammo:a=>`A ${a} supply convoy delivered the wrong ammunition.`};
const sp0=M.sidePow;M.sidePow=function(f,s){const p=sp0.call(this,f,s);return f.bl&&f.bl.s===s?p*.78:p};
const auto0=M.auto;M.auto=function(f){if(!f.bl&&this.r.chance(.2))f.bl={s:this.r.chance(.5)?'A':'B',k:this.r.pick(Object.keys(BLK))};return auto0.call(this,f)};
const set0=M.settle;M.settle=function(f,o){if(f.bl&&f.bl.k==='ff'){const L=this.sideU(f,f.bl.s).filter(z=>z[0].t==='inf'||z[0].t==='def');if(L.length){const u=this.r.pick(L)[0];o.hp[u.i]=Math.max(0,(o.hp[u.i]??u.h)-.2)}}
  const n0=this.S.news[0],rep=set0.call(this,f,o),nw=this.S.news[0];if(f.bl&&nw&&nw!==n0&&nw.t==='battle'){const i=f.bl.s==='A'?f.an:f.bn;nw.b.push('One mistake shaped the day. '+BLK[f.bl.k](this.n(i).adj));if(this.isMe(i))nw.i=Math.max(nw.i,2)}return rep};
/* ---- choices that put people in the streets ---- */
const pct=(n,x)=>n.ec.gdp*x/100,bl=(n,k,v)=>{if(n.blocs[k])n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
Object.assign(D.EV,{
 riotpol:{w:(s,n)=>s.regs(n.i).some(x=>x.owner===n.i&&x.unr>.38)?1.6:0,set:(s,n)=>({r:s.regs(n.i).filter(x=>x.owner===n.i).sort((a,b)=>b.unr-a.unr)[0].id}),t:(s,n,d)=>`Crowds hold the main square in ${s.S.R[d.r].nm}`,x:(s,n,d)=>`It started over ${s.gripe(n)}. Now there are tents, a stage and a police line facing them. The chief of police wants orders tonight.`,o:[
  ['Clear the square','Quick, but someone may get hurt',(s,n,d)=>{const x=s.S.R[d.r];if(s.r.chance(.35)){x.unr=C(x.unr+.15,0,1);n.stab-=4;bl(n,'youth',-10);s.news('unrest',n.i,`Deaths as Police Clear the Square in ${x.nm}`,['Officers moved in before dawn. At least nine people died in the crush.','The government calls it a tragic accident. Crowds are now gathering in other cities.'],{i:3,r:x.id})}else{x.unr*=.5;bl(n,'retire',4);bl(n,'youth',-5)}}],
  ['Meet the organizers','10 influence, they want something real',(s,n,d)=>{s.S.me.pc-=10;const x=s.S.R[d.r];x.unr*=.45;bl(n,'work',5);n.ec.tre-=pct(n,.08)},s=>s.S.me.pc>=10],
  ['Let them march','Freedoms respected, but it may grow',(s,n,d)=>{const x=s.S.R[d.r];x.unr=C(x.unr+.04,0,1);bl(n,'youth',5);bl(n,'mid',-2);n.rep+=1}]]},
 antiwar:{w:(s,n)=>s.atWar(n.i)&&n.wear>18?1.2+n.wear/40:0,t:(s,n)=>`Families of soldiers march on ${s.S.R[n.cap].nm}`,x:()=>`They carry photos of sons and daughters at the front. The march is peaceful, the cameras are rolling, and your own deputies are watching how you answer.`,o:[
  ['Meet them on the steps','You listened. Hawks call it weak',(s,n)=>{n.wear=C(n.wear-6,0,100);n.parties.forEach(p=>{if(p.id==='mil'||p.id==='nat')p.mom-=.08})}],
  ['Give long-serving troops leave','Calmer at home, thinner at the front',(s,n)=>{n.wear=C(n.wear-10,0,100);for(const a of s.S.armies)if(a.n===n.i)a.mor=Math.max(.3,a.mor-.12)}],
  ['Ban the march','Quiet streets, angry families',(s,n)=>{n.stab-=3;bl(n,'youth',-8);bl(n,'retire',-6);for(const x of s.regs(n.i))x.unr=C(x.unr+.05,0,1)}]]},
 volunteers:{w:(s,n)=>s.atWar(n.i)&&n.pride>5?1:0,t:(s,n)=>`Volunteers queue around the block in ${s.S.R[n.cap].nm}`,x:()=>'Factory hands, farmers and students want to fight. The army can train them, but they would leave their jobs behind.',o:[
  ['Take them','Two free infantry units next month',(s,n)=>{for(let k=0;k<2;k++)(n.tq=n.tq||[]).push({t:'inf',a:0,left:1,tot:2});n.ec.shock+=.01}],
  ['Send them back to work','The economy keeps its hands',(s,n)=>{bl(n,'biz',3)}]]},
 friendly:{w:(s,n)=>s.atWar(n.i)?.9:0,t:()=>'Our own gunship hit our own troops',x:(s,n)=>`A crew misread a grid reference and fired on a ${n.adj} position. Reporters have the story. So do the families.`,o:[
  ['Tell the truth','Hurts now, trust survives',(s,n)=>{n.wear=C(n.wear+3,0,100);n.corr=Math.max(.02,n.corr-.01);n.rep+=2}],
  ['Blame enemy fire','Quiet, unless it leaks',(s,n)=>{if(s.r.chance(.4)){n.stab-=6;n.corr+=.03;s.news('scandal',n.i,`Cover-Up: ${n.adj} Army Hid Friendly-Fire Deaths`,['Leaked radio logs show the army knew within the hour that its own gunship fired the shots.','The defense minister is under pressure to resign.'],{i:3})}}]]}
});
})(globalThis.D=globalThis.D||{});
