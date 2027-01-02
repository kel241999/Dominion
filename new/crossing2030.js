/* ==== crossing2030.js ==== Crossing the water in the campaign (2030). Any army in a port can be put ashore on any hostile coast if
   there are warships to carry it, hostile fleets do the same to you, and nobody walks ashore without a fight.
   The battle itself is in sea2030.js. */
(function(D){'use strict';
const P=D.Sim?.prototype;if(!P)return;
const C=D.clamp,coast=(s,r)=>!!s.G.land[r]?.coast;
/* ---------- ships that carry armies ---------- */
/* one army for every six warships, and at least one for anybody with a navy worth the name */
P.seaLift=function(n){if(!n||!this.coastal(n.i))return 0;const k=this.navy(n)+(n.escorts||0);return k>=2?Math.min(3,1+Math.floor(k/6)):0};
P.atSea=function(n){return this.S.armies.filter(a=>a.n===n.i&&a.mv?.cv==='sea'&&a.u.length)};
P.landDays=function(a,to){const p=this.G.land[a.r],q=this.G.land[to];return 4+Math.ceil(D.dist(p.x,p.y,q.x,q.y)/85)};
/* why this army cannot be landed there, or '' */
P.landLock=function(a,to){const n=a&&this.n(a.n),x=this.S.R[to],here=a&&this.S.R[a.r];if(!n||!x||!a.u.length||a.r===to)return'Not possible';if(a.f)return'In battle';if(a.mv)return'On the move';
  if(!coast(this,to))return x.nm+' has no coast';if(!coast(this,a.r)||!this.pal(a.n,here.ctrl)||here.sg)return'Not in a friendly port';
  if(!this.canDeploy(a,to))return'Coast Guard · capital defense only';if(!this.landingAllowed(a,to))return this.cfire(a.n,x.ctrl)?'A ceasefire holds there':'You are at peace with them';
  const k=this.seaLift(n);if(!k)return'You need at least 2 warships to carry troops';if(this.atSea(n).length>=k)return k>1?'All '+k+' convoys are at sea':'Your convoy is already at sea';
  const w=this.war(a.n,x.ctrl);if(w&&this.seaEdge(w,a.n)<-.72)return'Their navy rules these waters';return''};
P.sendSea=function(ids,to){if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)return false;const L=ids.map(i=>this.army(i));if(!L.every(a=>a&&!this.landLock(a,to)))return false;const n=this.n(L[0].n);if(L.some(a=>a.n!==n.i)||this.atSea(n).length+L.length>this.seaLift(n))return false;
  const d=Math.max(...L.map(a=>this.landDays(a,to)));for(const a of L){if(this.isMe(a.n))a.au=0;a.mv={cv:'sea',p:[to],left:d,tot:d}}return true};
/* a convoy turns around when the ships are gone or peace has come */
const check=P.checkTransport;P.checkTransport=function(a){if(a.mv?.cv!=='sea')return check.call(this,a);const n=this.n(a.n);if(this.seaLift(n)&&this.landingAllowed(a,a.mv.p[0]))return;a.mv=null;if(this.isMe(a.n))this.emit('toast',a.nm+' is back in port. The landing was called off')};
/* ---------- coming ashore ---------- */
/* the coast guard, and whoever can hold a rifle. Only where your country is part of it: wars between others run as they always did */
function watch(s,x){const g=[s.unit('def',6,.8),s.unit('inf',4,.75),s.unit('inf',4,.7)];if(x.pop>5)g.push(s.unit('rpg',4,.75));if(x.pop>12)g.push(s.unit('inf',4,.7));return g}
const arrive=P.arrive;P.arrive=function(a,from){const S=this.S,x=S.R[a.r],e=this.G.adj[from]?.find(z=>z.r===a.r),cv=a.mv?.cv,sea=!!e?.sea||!!cv&&coast(this,a.r);if(!sea)return arrive.call(this,a,from);
  const had=new Set(S.fights),foe=this.war(a.n,x.ctrl)&&!this.cfire(a.n,x.ctrl),w=foe&&this.war(a.n,x.ctrl);if(cv)a.sf=from;
  /* whoever rules the sea hits the convoy on its way */if(cv==='sea'&&w){const k=-this.seaEdge(w,a.n)-.1;if(k>0){const r=new D.Rng('convoy'+S.seed+S.day+a.id);for(const u of a.u)u.h=Math.max(.2,u.h-k*r.r(.08,.3));if(this.isMe(a.n))this.emit('toast','Their navy hit the convoy on its way to '+x.nm)}}
  const mine=this.isMe(a.n)||this.isMe(x.ctrl),bare=foe&&mine&&!x.gd&&!S.fights.some(f=>f.r===x.id)&&this.canDeploy(a,x.id,x.ctrl)&&!this.foes(a.n,x.id).some(b=>!b.f)&&!(this.militia(x)&&x.fort<1&&!this.big(x))&&!(x.fort>=1||this.big(x));
  if(bare){a.mv=null;this.fight(a,[],x,watch(this,x),from)}else arrive.call(this,a,from);
  for(const f of S.fights)if(!had.has(f)&&f.r===x.id&&f.A.includes(a.id)&&this.war(f.an,x.ctrl))f.sea=1};
/* an opposed landing is hard, unless Marines go first or the navy owns the water. Convoys count like a sea lane does */
const pow=P.sidePow;P.sidePow=function(f,s){let p=pow.call(this,f,s);if(s!=='A'||!f.sea||this.G.adj[f.fr]?.find(z=>z.r===f.r)?.sea)return p;const w=this.war(f.an,f.bn),L=this.sideU(f,s);return p*(L.some(([u])=>D.service(u.t)==='marines')?.95:.8)*(1+.16*(w?C(this.seaEdge(w,f.an),-1,1):0))};
/* beaten on the beach, they go back to the ships that brought them */
const retreat=P.retreat;P.retreat=function(a,x){const r=a.sf;if(r!=null){delete a.sf;if(this.S.R[r]&&this.pal(a.n,this.S.R[r].ctrl)&&!this.foes(a.n,r).length){a.r=r;a.mv=null;return}}return retreat.call(this,a,x)};
const leave=P.canLeave;P.canLeave=function(f,s){const a=this.army(f[s][0]);return a?.sf!=null||leave.call(this,f,s)};
const settle=P.settle;P.settle=function(f,o){const L=[...f.A,...f.B],out=settle.call(this,f,o);for(const i of L){const a=this.army(i);if(a&&a.sf!=null)delete a.sf}return out};
/* ---------- hostile fleets off your coast ---------- */
/* once a month. They need a port, ships, a healthy army with nothing better to do, and a stretch of your coast where they like the odds */
P.seaMonth=function(){const S=this.S,me=this.me;if(!me||!this.coastal(me.i))return;const r=new D.Rng('fleet'+S.seed+'/'+S.day);
  for(const w of this.warsOf(me.i)){if(w.cf||w.civil||w.cartel)continue;for(const i of w.A.includes(me.i)?w.B:w.A){const n=this.n(i);if(!n?.alive||(n.ls||-999)+150>S.day||!this.seaLift(n)||this.atSea(n).length)continue;const edge=this.seaEdge(w,i);if(edge<-.4)continue;
    const L=S.armies.filter(a=>a.n===i&&a.au&&!a.f&&!a.mv&&!(a.cd>0)&&a.u.length>2&&a.mor>.6&&D.corps(a)!=='guard'&&coast(this,a.r)&&S.R[a.r].ctrl===i&&!S.R[a.r].sg&&D.sum(a.u.map(u=>u.h))/a.u.length>.62);if(!L.length)continue;
    const T=S.R.filter(x=>x.ctrl===me.i&&coast(this,x.id)&&!S.fights.some(f=>f.r===x.id)&&!x.sg);if(!T.length)continue;
    /* no road to you: the sea is the only way */const road=L.some(a=>T.some(x=>this.path(a,x.id)));if(!r.chance(C(.13+(road?0:.2)+edge*.08+((n.leader?.t.agg??.5)-.5)*.14,.04,.45)))continue;
    L.sort((p,q)=>this.aPow(q)-this.aPow(p));const a=L[0],mp=this.aPow(a);let best=null,m=0;for(const x of T){const d=D.sum(S.armies.filter(b=>b.r===x.id&&b.n===me.i&&b.u.length).map(b=>this.aPow(b)))+((x.fort>=1||this.big(x))?2.2+x.fort*2.2:2.4),q=mp/Math.max(.5,d*1.15),p=q**1.7/(1+q**1.7);if(p<.3)continue;const v=p*2+this.rval(x)*.12-(x.id===me.cap?.5:0)+r.f()*.7;if(v>m){m=v;best=x}}if(!best)continue;
    n.ls=S.day;const d=this.landDays(a,best.id)+4;a.mv={cv:'sea',p:[best.id],left:d,tot:d};
    this.news('war',[i,me.i],`${n.adj} Fleet Heads for ${best.nm}`,[`Transport ships and their escort left port with ${D.num(a.u.length)} formations aboard. They could be off ${best.nm} in about ${D.num(d)} days.`,'Troops on that coast would have to stop them on the beach.'],{i:2,r:best.id,hist:true});this.emit('toast',`A ${n.adj} landing force is heading for ${best.nm}`);return}}};
const month=P.navyMonth;if(month)P.navyMonth=function(){month.call(this);this.seaMonth()};
/* ================= the map and the sheet ================= */
const V=D.MapView?.prototype;if(V?.apos){const pos=V.apos;V.apos=function(a,fr){const p=pos.call(this,a,fr);if(a.mv?.cv&&!a.f&&p){p[3]=1}return p}}
const U=D.ui,ACT=U?.ACT;if(!ACT)return;const esc=U.esc,ic=D.ic;
const mine=s=>s.S.armies.filter(a=>s.isMe(a.n)&&a.u.length);
/* in the sheet of a place: shown when a landing makes sense there */
U.landButton=to=>{const s=U.sim,x=s?.S.R[to];if(!s?.me||!x||!coast(s,to)||!s.war(s.me.i,x.ctrl)||s.cfire(s.me.i,x.ctrl))return'';const L=mine(s).map(a=>s.landLock(a,to));if(L.some(q=>!q))return`<button class="btn" style="margin-top:12px" data-a="seaLand:${to}">${ic('landcraft')}Land from the sea</button>`;
  const why=L.find(q=>/warships|convoy|waters/.test(q))||(L.length?'No squad of yours is ready in a port':'');return why?`<p class="say" style="margin-top:12px">${ic('landcraft')} Sea landing: ${esc(why)}.</p>`:''};
U.landSheet=(to,first=[])=>{const s=U.sim,n=s.me,x=s.S.R[to],L=mine(s).filter(a=>!s.landLock(a,to));if(!L.length)return false;const room=s.seaLift(n)-s.atSea(n).length,on=new Set(first.filter(a=>L.includes(a)).slice(0,room)),w=s.war(n.i,x.ctrl),edge=w?s.seaEdge(w,n.i):0;
  U.open(()=>{const k=on.size,d=k?Math.max(...Array.from(on,a=>s.landDays(a,to))):0,f=D.fleetFor?.(s,n.i,{an:n.i,bn:x.ctrl},true);
    return{t:'Land at '+esc(x.nm),s:edge>.25?'Your navy rules these waters':edge<-.25?'Their navy is stronger here. Expect losses on the way':'The sea is contested',
     b:`<p class="say">Your squads start on the water, in boats and landing craft, and have to take the beach first.${f?` ${f.dd?D.num(f.dd)+' destroyer'+(f.dd>1?'s':'')+' and ':''}${D.num(f.gb)} gunboat${f.gb>1?'s':''} go with them.`:''}</p><h3>${k} of ${room} ${room>1?'convoys':'convoy'} loaded${k?' · '+d+' days to the beach':''}</h3><div class="card">${L.map(a=>{const sel=on.has(a);return`<button class="li manifest" aria-pressed="${sel}" data-a="seaPick:${a.id}" ${!sel&&k>=room?'disabled':''}><div class="g"><b>${esc(a.nm)}</b><span>${D.services[D.corps(a)]} · ${a.u.length} unit${a.u.length===1?'':'s'} · ${esc(s.S.R[a.r].nm)}</span></div>${ic(sel?'check':'plus')}</button>`}).join('')}</div>`,
     f:`<button class="btn pri" data-a="seaGo:${to}:${Array.from(on,a=>a.id).join(',')}" ${k?'':'disabled'}>${ic('landcraft')}${k?'Send '+k+' squad'+(k===1?'':'s'):'Choose squads'}</button>`}});
  U.sheet.pick=id=>{const a=L.find(v=>v.id===id);if(on.has(a))on.delete(a);else if(a&&on.size<room)on.add(a);U.reSheet()};return true};
ACT.seaLand=id=>{U.landSheet(+(Array.isArray(id)?id[0]:id))};ACT.seaPick=id=>U.sheet?.pick?.(+(Array.isArray(id)?id[0]:id));
ACT.seaGo=([to,ids])=>{if(!ids||!U.sim.sendSea(ids.split(',').map(Number),+to))return U.toast('Check the ships, the squads and the beach');U.shut(true);U.step?.('army');U.hud();U.panel();U.map.dirty=true;U.autosave(1);D.audio?.play('drop');U.toast('Landing force on its way to '+U.sim.S.R[+to].nm)};
})(globalThis.D=globalThis.D||{});
