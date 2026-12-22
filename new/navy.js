/* Fleets: warships, submarines and aircraft carriers, the yards that build them, and the monthly war at sea.
   The battles themselves are fought in maritime.js. A carrier needs a big economy: the first unlocks at $1T of GDP,
   a second at $2T. Whoever holds the sea supplies its front, lands its troops and blockades the other side. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp;
D.CV={cost:35,months:18,run:.3,gdp:[1000,2000],pw:7};
D.SHIPYARD={
 dd:{n:'warships',one:'warship',k:2,days:90,cost:n=>n.ec.gdp*.003},
 ss:{n:'submarines',one:'submarine',k:2,days:120,cost:n=>n.ec.gdp*.0036}
};
const CVN=['Resolute','Sovereign','Vigilant','Dauntless','Endeavour','Meridian','Tempest','Unity','Steadfast','Horizon'];
/* ---------------- the fleet ---------------- */
M.subs=function(n){if(n.subs==null)n.subs=this.coastal(n.i)?Math.max(0,Math.round(this.navy(n)*.2)):0;return n.subs};
M.carriers=function(n){
 const p=n.projectsAI;
 /* campaigns saved before carriers had names: the one flagship becomes a ship of its own */
 if(p?.[0]){
  p[0]=0;
  if(!n.cv?.length)this.addCarrier(n,this.cvName(n),n.deckRepair>this.S.day?{hp:.45,fix:n.deckRepair}:{});
  delete n.deckRepair;
 }
 return n.cv??=[];
};
/* once, when a saved campaign opens, so the map shows them at sea right away */
const modern=M.modernize;if(modern)M.modernize=function(){modern.call(this);for(const n of this.S.N)if(n.alive)this.carriers(n)};
M.addCarrier=function(n,nm,o={}){n.cvN=(n.cvN||0)+1;const c={id:n.cvN,nm,hp:1,air:1,d:this.S.day,...o};(n.cv??=[]).push(c);return c};
/* fit to sail: not in dry dock, not ordered to stay in port */
M.cvUp=function(n,c){return !c.stay&&(c.fix?c.fix<=this.S.day:c.hp>.1)};
M.cvReady=function(n){return this.navy(n)+(n.escorts||0)>0?Math.min(2,this.carriers(n).filter(c=>this.cvUp(n,c)).length):0};
/* Carrier orders live in the normal movement record. A halted or destroyed
   squad releases its space without maintaining a second roster in saves. */
M.cvPassengers=function(n,c){
 return this.S.armies.filter(a=>a.n===n.i&&a.mv?.cv===c.id&&a.u.length);
};
M.transportDeck=function(n){
 if(!this.carrierReady(n))return null;
 return this.carriers(n).find(c=>this.cvUp(n,c)&&!this.cvPassengers(n,c).length);
};
M.landingAllowed=function(a,to){
 const x=this.S.R[to];
 if(!x||a.r===to||!this.canDeploy(a,to)||this.cfire(a.n,x.ctrl))return false;
 if(!this.pal(a.n,x.ctrl)&&!this.war(a.n,x.ctrl))return false;
 const f=this.S.fights.find(f=>f.r===to);
 if(!f)return true;
 const [lead,foe]=this.war(a.n,f.an)?[f.bn,f.an]:[f.an,f.bn];
 return this.canDeploy(a,to,foe)&&!this.cfire(a.n,foe)&&
  (a.n===lead||(this.jointReady(lead,a.n)&&this.war(a.n,foe)===this.war(lead,foe)));
};
M.transportReady=function(a,to){
 return !!(a&&this.isMe(a.n)&&a.u.length&&!a.f&&!a.mv&&this.landingAllowed(a,to));
};
M.transportDays=function(a,to){
 const p=this.G.land[a.r],q=this.G.land[to];
 return 3+Math.ceil(D.dist(p.x,p.y,q.x,q.y)/100);
};
M.sendCarrier=function(ids,to,deckId){
 if(!Array.isArray(ids)||ids.length<1||ids.length>2||new Set(ids).size!==ids.length)return false;
 const group=ids.map(id=>this.army(id));
 if(!group.every(a=>this.transportReady(a,to))||group.every(a=>this.path(a,to)))return false;
 const c=this.transportDeck(this.me);
 if(!c||c.id!==deckId)return false;
 const days=Math.max(...group.map(a=>this.transportDays(a,to)));
 for(const a of group){
  a.au=0;
  a.mv={cv:c.id,p:[to],left:days,tot:days};
 }
 return true;
};
M.checkTransport=function(a){
 const n=this.n(a.n),c=this.carriers(n).find(c=>c.id===a.mv.cv);
 if(c&&this.cvUp(n,c)&&this.navy(n)+(n.escorts||0)>0&&this.landingAllowed(a,a.mv.p[0]))return;
 a.mv=null;
 if(this.isMe(a.n))this.emit('toast',a.nm+' returned · carrier or landing unavailable');
};
M.cvSlots=function(n){return D.CV.gdp.filter(g=>n.ec.gdp>=g).length};
/* what the fleet is worth, counted in warships */
M.fleetPower=function(n,vs){
 const ships=this.navy(n),escorts=n.escorts||0;
 let p=(ships+escorts)*(ships&&escorts?1.15:1)+1.35*this.subs(n);
 if(ships+escorts)for(const c of this.carriers(n))if(this.cvUp(n,c))p+=D.CV.pw*(.4+.6*c.hp)*(.6+.4*(c.air??1));
 return p*D.seaBonus(n)*(1+.05*n.tech.mil)*(vs&&n.trk?.[vs.i]>this.S.day?1.15:1);
};
M.seaRank=function(n){return this.live().filter(b=>this.coastal(b.i)).sort((a,b)=>this.fleetPower(b)-this.fleetPower(a)).indexOf(n)+1};
/* ---------------- shipyards ---------------- */
M.shipLock=function(n,t){
 const y=D.SHIPYARD[t];if(!y||!n?.alive)return 'Unavailable';
 if(!this.coastal(n.i))return 'Coast required';
 if(t==='ss'&&!n.branches?.navy)return 'Establish the Navy in Branches';
 if(this.isMe(n.i)&&!this.authorizeTreasury(n))return 'Only the head of government can order ships';
 if((n.nq||[]).filter(o=>!o.escort&&(o.t||'dd')===t).length>=3)return 'Shipyards are full';
 if(n.ec.tre<y.cost(n))return 'Not enough money';
 return '';
};
M.orderShips=function(n,t){
 if(this.shipLock(n,t))return false;
 const y=D.SHIPYARD[t];D.payOnce(n,'shipyard',y.cost(n));
 (n.nq??=[]).push({d:this.S.day+y.days,k:y.k,t});return true;
};
M.cvLock=function(n){
 if(!n?.alive)return 'Unavailable';
 if(!this.coastal(n.i))return 'Coast required';
 const have=this.carriers(n).length+(n.cvq||[]).length,slots=this.cvSlots(n);
 if(have>=D.CV.gdp.length)return 'Both carrier slots are filled';
 if(have>=slots)return slots===0?'Unlocks at $1T GDP':'Second carrier unlocks at $2T GDP';
 if(!n.branches?.navy)return 'Establish the Navy in Branches';
 if(this.isMe(n.i)&&!this.authorizeTreasury(n))return 'Only the head of government can order one';
 if(n.ec.tre<D.CV.cost)return 'Needs $'+D.CV.cost+'B in cash';
 return '';
};
M.cvName=function(n){
 const used=new Set([...(n.cv||[]),...(n.cvq||[])].map(c=>c.nm).concat(n.cvLost||[]));
 const pool=[...this.own(n.i).sort((a,b)=>b.pop-a.pop).map(x=>x.nm),...CVN];
 return pool.find(x=>!used.has(x))||CVN[used.size%CVN.length]+' '+(used.size+1);
};
M.orderCarrier=function(n){
 if(this.cvLock(n))return false;
 D.payOnce(n,'carrier',D.CV.cost);
 const nm=this.cvName(n);(n.cvq??=[]).push({nm,d:this.S.day,due:this.S.day+D.CV.months*30});
 this.news('war',n.i,`${n.name} Lays Down an Aircraft Carrier`,[`The keel of the ${nm} was laid this week. The ship will take a year and a half to finish.`,'Rival navies are already asking what it is for.'],{i:this.isMe(n.i)?2:1,r:n.cap});
 for(const b of this.live())if(b!==n&&this.coastal(b.i)&&this.neigh(b.i).includes(n.i)){const p=this.P(n.i,b.i);if(p&&!p.al)p.t=C(p.t+4,0,100)}
 return true;
};
M.launchCarrier=function(n,q){
 this.carriers(n);this.addCarrier(n,q.nm);
 this.news('war',n.i,`Aircraft Carrier ${q.nm} Joins the ${n.adj} Fleet`,[`Jets landed on the deck of the ${q.nm} for the first time this week. ${n.name} can now put an airfield anywhere on the sea.`,`Battles near the shore will feel it first. Carrier jets lend air cover wherever ${n.adj} troops fight on a coast.`],{i:this.isMe(n.i)?3:2,r:n.cap,hist:true});
 if(this.isMe(n.i))this.emit('toast',`Carrier ${q.nm} is in service`);
 this.emit('map');
};
/* carriers cost money to run */
const books=M.books;
M.books=function(n,L){
 const o=books.call(this,n,L),k=this.carriers(n).length;
 if(k)o.xb.carriers=k*D.CV.run;
 return o;
};
/* ---------------- who holds the sea ---------------- */
M.seaSide=function(w,s){return w[s].filter(i=>this.n(i).alive&&this.coastal(i))};
M.seaEdge=function(w,i){return this.seaSupply(w,i).edge};
/* What the admirals' odds are made of. Every part of a fleet is worth so many warship squadrons, and the bigger sum wins
   more often. The numbers were fitted to 6,500 battles between random fleets (test/seasample.js), and test/navy.js checks
   that a fleet given 70% really does win about 70% of the time. */
const squadrons=(a,o)=>{
 const g=Math.min(a.ships,6),u=Math.min(3,a.subs||0),t=Math.pow(a.tech||1,.54),n=Math.min(2,a.decks??(a.deck?1:0)),hulls=Array.from({length:n},(_,i)=>.4+.6*(a.hulls?.[i]??1));
 const top=(g?g*Math.pow(a.power/g,.54):0)+t*((a.guard?.66:0)+(a.seal?.5:0)+D.sum(hulls)*1.51+(a.wings||0)*.82);
 const low=u?u*Math.pow((a.subPower||1.35*a.subs)/u,.54)*.58*(1-.07*Math.min(2,o.decks||0)):0;
 return top+low*(g||a.guard||a.seal?1:2.3)+.05;
};
D.seaOdds=(A,B)=>C(1/(1+Math.pow(squadrons(B,A)/squadrons(A,B),10.3)),.01,.99);
M.seaOdds=function(a,b){const f=this.seaFight(a,b,true).sides;return D.seaOdds(f[0],f[1])};
/* whose fleet speaks for a side: the player's if it has one, otherwise the strongest */
M.flagship=function(L){
 const up=L.filter(i=>this.navy(this.n(i))+(this.n(i).escorts||0)>0),me=up.find(i=>this.isMe(i));if(me!==undefined)return me;
 return up.sort((a,b)=>this.fleetPower(this.n(b))-this.fleetPower(this.n(a)))[0]??null;
};
/* where two fleets meet: off the defender's coast, nearest the attacker's capital */
M.seaSpot=function(a,b){
 const G=this.G,c=G.land[this.n(a).cap],on=i=>this.S.R.filter(x=>x.ctrl===i&&G.land[x.id].coast),L=on(b).length?on(b):on(a);
 const d=x=>D.dist(G.land[x.id].x,G.land[x.id].y,c.x,c.y);
 return L.length?L.sort((x,y)=>d(x)-d(y))[0].id:this.n(b).cap;
};
/* every battle at sea goes in both navies' logs */
M.seaReport=function(A,B,win,ka,kb,where,cmd,r){
 const n0=k=>({dd:k.dd,ss:k.ss,cv:k.cv.length}),c=this.G.land[r];
 for(const[n,k,them,q]of[[A,ka,B,kb],[B,kb,A,ka]]){
  const log=n.navLog??=[];log.unshift({d:this.S.day,vs:them.i,win:(n===A)===win,where,lost:n0(k),sank:n0(q),cmd:cmd&&this.isMe(n.i)});
  if(log.length>8)log.length=8;
 }
 this.emit('seaDone',{a:A.i,b:B.i,r,win,x:c.x,y:c.y});this.emit('map');
};
/* ---------------- a month of war at sea ---------------- */
M.seaWar=function(w){
 const S=this.S,r=this.r,A=this.seaSide(w,'A'),B=this.seaSide(w,'B');
 if(w.civil||w.cartel||!A.length||!B.length){delete w.blk;return}
 /* submarines raid merchant shipping, and destroyers hunt them */
 for(const[mine,theirs]of[[A,B],[B,A]])for(const i of mine){
  const n=this.n(i),k=Math.min(10,this.subs(n));if(!k)continue;
  for(const j of theirs){const b=this.n(j);b.ec.shock+=.0006*k/theirs.length*(b.branches?.guard?.5:1);
   if(n.subs>0&&r.chance(.04*Math.min(3,this.navy(b)/8)))n.subs--}
 }
 /* whoever rules the sea strangles the other side's ports */
 const edge=this.seaEdge(w,A[0]),by=edge>0?'A':'B';
 if(Math.abs(edge)>.55){
  const lose=by==='A'?B:A,win=by==='A'?A:B;
  for(const j of lose){const b=this.n(j);b.ec.shock+=.0025;this.mod(b,'inf',.3,1,'naval blockade')}
  if(w.blk?.by!==by){w.blk={by,d:S.day};const W=this.n(win[0]),L=this.n(lose[0]);
   this.news('war',[...win,...lose],`${W.adj} Navy Blockades ${L.name}`,[`Warships now stop every freighter bound for ${L.adj} ports. Fuel and food will cost more there every month the blockade holds.`,'Only a victory at sea can lift it.'],{i:lose.some(i=>this.isMe(i))||win.some(i=>this.isMe(i))?3:2,r:L.cap})}
 }else if(w.blk&&Math.abs(edge)<.35){const L=this.n((w.blk.by==='A'?B:A)[0]);delete w.blk;
  if(L)this.news('war',L.i,`Blockade of ${L.name} Breaks`,[`Merchant ships are reaching ${L.adj} ports again.`],{i:2,r:L.cap})}
 /* fleets meet */
 const a=this.flagship(A),b=this.flagship(B);if(a==null||b==null||this.cfire(a,b))return;
 const cvs=this.carriers(this.n(a)).length+this.carriers(this.n(b)).length;
 if(r.chance(.12+.05*cvs+(S.set.aggr>1?.03:0)))this.seaClash(w,a,b);
};
/* the player is asked first, unless battles are left to the generals */
M.seaCommand=function(){const m=this.S.me;return !!m&&!m.killed&&!m.auto&&m.office==='head'&&!this.me?.exile};
M.seaClash=function(w,a,b){
 const S=this.S,spot=this.seaSpot(a,b);
 if((this.isMe(a)||this.isMe(b))&&this.seaCommand()){
  if(this.seaPending())return null;
  const q={id:S.uid++,w:w.id,a,b,r:spot,d:S.day};(S.navalQ??=[]).push(q);this.emit('naval',q);return q;
 }
 return this.naval(a,b,null,null,{r:spot,seek:false});
};
M.seaPending=function(){
 const S=this.S;if(!S.navalQ?.length)return null;
 S.navalQ=S.navalQ.filter(q=>{const w=S.wars.find(z=>z.id===q.w);return w&&!w.cf&&S.R[q.r]&&this.n(q.a)?.alive&&this.n(q.b)?.alive&&this.war(q.a,q.b)&&(this.isMe(q.a)||this.isMe(q.b))&&[q.a,q.b].every(i=>this.navy(this.n(i))+(this.n(i).escorts||0)>0)});
 return this.seaCommand()?S.navalQ[0]||null:null;
};
/* how: 'avoid' keeps the fleet in port and gives up some of the sea, 'auto' leaves it to the admirals, 'cmd' books a battle the player fought */
M.seaResolve=function(q,how,res){
 const S=this.S;S.navalQ=(S.navalQ||[]).filter(z=>z.id!==q.id);
 const w=S.wars.find(z=>z.id===q.w);if(!w||!this.war(q.a,q.b))return null;
 if(how==='avoid'){const n=this.me,sg=w.A.includes(n.i)?-1:1;w.sea=C(this.seaLead(w)+sg*.2,-.8,.8);w.seaDay=S.day;n.pride=C(n.pride-2,-80,80);return {avoid:1}}
 /* a battle the player fought is told from the player's side, whoever sailed first */
 const mine=this.isMe(q.b)?[q.b,q.a]:[q.a,q.b];
 return this.naval(...mine,null,how==='cmd'?res:null,{r:q.r,cmd:how==='cmd',seek:false});
};
/* ---------------- each month ---------------- */
M.navyMonth=function(){
 const S=this.S;
 for(const n of this.live()){
  if(n.cvq?.length)n.cvq=n.cvq.filter(q=>{if(S.day<q.due)return true;this.launchCarrier(n,q);return false});
  const war=this.atWar(n.i);
  for(const c of this.carriers(n)){
   if(c.fix){if(c.fix<=S.day){delete c.fix;c.hp=Math.max(c.hp,.75);if(this.isMe(n.i))this.emit('toast',`Carrier ${c.nm} is back from the yard`)}}
   else c.hp=Math.min(1,c.hp+(war?.02:.06));
   c.air=Math.min(1,(c.air??1)+.12);
  }
 }
 for(const w of S.wars.slice())if(!w.cf)this.seaWar(w);
 /* a battle that waits too long is fought by the admirals */
 this.seaPending();const q=S.navalQ?.[0];if(q&&(S.day-q.d>20||!this.seaCommand()))this.seaResolve(q,'auto');
 for(const n of this.live())if(!this.isMe(n.i))this.navyAI(n);
};
M.navyAI=function(n){
 if(!this.coastal(n.i))return;
 const r=this.r,e=n.ec,G=e.gdp/12,war=this.atWar(n.i),t=n.leader.t;
 const coast=this.S.R.filter(x=>x.owner===n.i&&this.G.land[x.id].coast).length;
 const want=Math.round((coast*1.1+e.gdp/90)*(war?1.3:1)*(.8+.4*t.agg));
 const queued=t=>D.sum((n.nq||[]).filter(o=>!o.escort&&(o.t||'dd')===t).map(o=>o.k)),have=this.navy(n)+queued('dd');
 if(have<want&&e.tre>G*(war?.12:.22)&&r.chance(war?.35:have<want*.6?.14:.06))this.orderShips(n,'dd');
 if(n.branches?.navy&&this.subs(n)+queued('ss')<Math.ceil(want*(war?.3:.2))&&e.tre>G*.2&&r.chance(war?.15:.03))this.orderShips(n,'ss');
 if(!this.cvLock(n)&&e.tre>D.CV.cost*1.25&&r.chance((war?.12:.06)*(.6+t.agg)))this.orderCarrier(n);
};
const wm=M.warMonth;
M.warMonth=function(){wm.call(this);this.navyMonth()};
/* ---------------- what the sea does to battles on land ---------------- */
const sp=M.sidePow;
M.sidePow=function(f,s){
 let p=sp.call(this,f,s);
 const i=s==='A'?f.an:f.bn,n=this.n(i),w=this.war(f.an,f.bn);if(!n)return p;
 const sea=w&&!w.civil&&this.coastal(i)?this.seaEdge(w,i):0;
 /* carrier jets over the coast */
 if(this.G.land[f.r]?.coast){const k=this.cvReady(n);if(k)p*=1+.07*k*(sea<-.4?.4:1)}
 /* landings from the sea go better for whoever rules it */
 if(s==='A'&&w&&f.fr>=0){const e=this.G.adj[f.fr]?.find(z=>z.r===f.r);if(e&&e.sea)p*=1+.16*C(sea,-1,1)}
 return p;
};
/* carrier jets also shorten the airstrike cooldown in battles you command near the shore */
const bf=D.battleFrom;
if(bf)D.battleFrom=function(sim,f,meSide,watch){
 const b=bf.call(this,sim,f,meSide,watch);
 if(sim.G.land[f.r]?.coast){const atk=meSide==='A';b.c.sides[0].cv=sim.cvReady(sim.n(atk?f.an:f.bn));b.c.sides[1].cv=sim.cvReady(sim.n(atk?f.bn:f.an))}
 return b;
};
const ab=D.Battle?.prototype.ability;
if(ab)D.Battle.prototype.ability=function(k,x,y,s=0){
 const ok=ab.call(this,k,x,y,s),cv=this.c.sides[0]?.cv;
 if(ok&&s===0&&cv&&D.ARSENAL[k]&&this.cd.strike>0){this.cd.strike/=1+.25*cv;if(this.strikeTimer)this.strikeTimer=this.cd.strike}
 return ok;
};
})(globalThis.D);
