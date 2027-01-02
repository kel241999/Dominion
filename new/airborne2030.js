/* ==== airborne2030.js ==== Troops and bombs from the sky (2030). Paratroopers who jump anywhere on the field, helicopters that
   hang over a street while squads slide down ropes, a gunship, flares that take the dark away, towers with guns and missiles,
   and one very big bomb. Rules only: it runs on the battle clock and has its own dice, so the rest of a battle draws the
   numbers it always did. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,hyp=Math.hypot,M=D.Battle.prototype,T=D.BU,S=D.squads,near=(a,b)=>hyp(a.x-b.x,a.y-b.y);
const up=u=>u.hp>0&&!u.gone&&!u.down,here=u=>up(u)&&!(u.ls<0)&&u.y>-4&&u.y<H+4;
Object.assign(D.ICONS,{
 rope:'M3 5h18M12 5v3M6 8h12l2 4H4zM9 12v9M15 12v9M9 16l-2 1.500M15 18l2 1.500',
 moab:'M8 3h8v3l-1.500 2v8a2.500 2.500 0 0 1-5 0V8L8 6zM4 21h16M12 18.500V21M5 17l-2 2M19 17l2 2',
 chute:'M3 10a9 7 0 0 1 18 0zM3 10l9 9M21 10l-9 9M9 10l3 9M15 10l-3 9M10.500 19h3v2.500h-3z',
 flare:'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
 gunship:'M2 11h20M12 4v16M8 20h8M12 4a2 2 0 0 1 2 2v9a2 2 0 0 1-4 0V6a2 2 0 0 1 2-2M6 11v3M18 11v3'});
/* ================= the units ================= */
T.para={c:125,hp:182,sp:34,rg:116,dm:7.4,rt:2.7,ar:0,vs:[1,.9,.5,.6],r:13,k:'foot',capture:2,close:58};
/* people who carry no weapon, and a truck that must not arrive. Only missions use them */
T.civ={c:0,hp:105,sp:30,rg:0,dm:0,rt:0,ar:0,vs:[0,0,0,0],r:11,k:'foot'};
T.bomb={c:70,hp:300,sp:38,rg:0,dm:0,rt:0,ar:1,vs:[0,0,0,0],r:16,k:'whl'};
Object.assign(D.UNIT,{
 para:{n:'Paratroopers',s:'Jump from a plane anywhere on the field once the fight is on, even behind the enemy. Count twice when they take ground',pw:1.75,money:1.6,man:4,arms:2,mo:4},
 civ:{n:'Civilians',s:'Get them out alive',pw:.2,money:0,man:0,arms:0,mo:1},
 bomb:{n:'Bomb truck',s:'Stop it before it gets there',pw:1,money:0,man:0,arms:0,mo:1}});
D.formations.splice(D.formations.indexOf('rpg')+1,0,'para');
D.UPG.para=[
 [['Rocket tubes','Hits armor hard',75,u=>{u.vs=[1,1.25,1.35,1]}],['Demolition kit','+30% damage and a small blast',130,u=>{u.dm*=1.3;u.spl=12}],['Night devils','+20% range, hits slow targets',190,u=>{u.rg*=1.2;u.slow=1}]],
 [['Light packs','+25% speed',60,u=>u.sp*=1.25],['Hold the drop zone','Takes 30% less damage while holding',115,u=>u.dig=.7],['Old hands','+45% health, recovers when safe',180,u=>{u.mx*=1.45;u.hp*=1.45;u.regen=5}]]
];
D.refits.para=[['Steerable chutes','sp',10],['Long sights','rg',14,'rt',10],['Assault vest','hp',15,'dm',12]];
const equip=D.equip;D.equip=(b,u)=>{equip(b,u);if(u.t==='para')u.gren=1};
/* the reserve is called up from the street. Nobody in it has ever jumped */
const spare=D.reserveUnit;D.reserveUnit=t=>t!=='para'&&spare(t);
/* ================= the weapons ================= */
const MOAB=158,ARMS={
 rope:{n:'Fast-rope assault',icon:'rope',s:'A helicopter hangs over the spot and two special squads slide down. Aim at a building and they go in from the roof. It can be shot down while it hangs there.',cd:58,r:42,color:'#8fe9ff'},
 gunship:{n:'Gunship',icon:'gunship',s:'A heavy gunship circles for 18 seconds and fires at everything it sees below. Missile towers drive it off.',cd:66,r:150,color:'#ffb07a'},
 moab:{n:'MOAB',icon:'moab',s:'One transport plane, one bomb, one time. Flattens everything in the ring, yours included.',cd:70,r:MOAB,color:'#ff7a4a'}
};
Object.assign(D.ARSENAL,ARMS);Object.assign(D.ABIL,ARMS);
D.ABIL.flare={n:'Flare',s:'Lights up the ground for 24 seconds. Your troops near it see and hit as if it were day.',cd:17,r:118,color:'#fff0b0'};
/* the order in the arsenal: what is new and what flies comes first */
const RANK=['moab','rope','gunship','paraDrop','capJet','sweepJet','jammer','bomber'];
D.arsenalRank=k=>{const i=RANK.indexOf(k);return i<0?RANK.length:i};
/* why a weapon is not to be had right now, in a few words */
D.weaponLock=(b,k,s=0)=>{if(k!=='moab')return b.ms?.ban?.includes(k)?'Not on this mission':'';const n=b.c.sides[s].moab??1;if(!n)return'Not on this mission';if((b.moabs?.[s]||0)>=n)return'Used. One per battle';return b.t<25?'The plane is still loading · '+Math.ceil(25-b.t)+'s':''};
D.MOAB=MOAB;
/* ---------- who can hurt something that hangs in the air ---------- */
const sams=(b,s)=>(b.works||[]).filter(w=>w.k==='sam'&&w.s===s&&D.works.done(w));
function flak(b,x,y,s){let n=0;for(const u of b.units)if(u.s!==s&&here(u)&&u.rg>0&&!(u.offline>b.t)&&(u.vs[3]||0)>=.55&&hyp(u.x-x,u.y-y)<165)n+=u.t==='def'?1:u.k==='air'?.7:.45;for(const w of sams(b,1-s))if(hyp(w.a.x-x,w.a.y-y)<225)n+=2.2;return n}
D.flakAt=flak;
/* ================= parachutes ================= */
const FLY=2.1,FALL=3.2;D.JUMP={FLY,FALL};
/* may this card be played anywhere, because it comes from above */
D.jumps=(b,t)=>t==='para'&&b.phase==='fight'||!!b.ms?.air&&(b.phase==='fight'||b.phase==='deploy')&&T[t].k==='foot';
function dry(b,x,y){const v=b.cell(x,y);return v===3?'They would land in the water':v===7?'Too rocky to land':v===4?'No room between the walls':''}
const can=M.canPlace;M.canPlace=function(t,x,y,s=0){if(!D.jumps(this,t))return can.call(this,t,x,y,s);
  if(!(x>14&&x<W-14&&y>12&&y<H-12))return'Stay on the field';const e=dry(this,x,y);if(e)return e;
  for(const u of this.units)if(u.s!==s&&here(u)&&u.k!=='air'&&hyp(u.x-x,u.y-y)<50)return'Too close to the enemy';
  if(this.core&&hyp(this.core.x-x,this.core.y-y)<(this.core.fort?60:46))return'Keep the landmark clear';
  const z=this.zone;this.zone=()=>true;try{return can.call(this,t,x,y,s)}finally{this.zone=z}};
/* where a general would like to see them: behind the other side, near something worth taking, not in the middle of a crowd */
function dropSpot(b,s){const r=b.ar,foe=b.units.filter(u=>u.s!==s&&here(u)&&u.k!=='air'),mid=foe.length?D.sum(foe.map(u=>u.y))/foe.length:s?560:220;let best=null,m=-1e9;
  for(let i=0;i<34;i++){const x=r.r(44,W-44),y=C(mid+(s?1:-1)*r.r(-30,170),30,H-40);if(b.canPlace('para',x,y,s))continue;let d=1e9;for(const u of foe)d=Math.min(d,hyp(u.x-x,u.y-y));const goal=[...(b.sites||[]),...(b.posts||[])].filter(q=>q.o!==s).reduce((a,q)=>Math.min(a,hyp(q.x-x,q.y-y)),300),z=-Math.abs(d-95)*.5-goal*.12-flak(b,x,y,s)*26+r.r(0,14);if(z>m){m=z;best=[x,y]}}return best}
function jump(b,u,x,y,wait=0){u.jump={x,y,t0:b.t+wait,due:b.t+wait+FLY+FALL,a:b.ar.r(-.5,.5)+(u.s?Math.PI/2:-Math.PI/2)};u.ls=-1;u.x=u.px=x;u.y=-60;u.py=y;u.tg=u.way=u.take=u.routeStops=null;b.emit('para',{x,y,s:u.s,id:u.id,wait,a:u.jump.a})}
/* anything can come down this way: squads under one canopy each man, vehicles under a few big ones */
D.jumpIn=jump;
function touch(b,u){const j=u.jump;let x=j.x,y=j.y;u.jump=null;delete u.ls;
  /* somebody may stand there by now */for(let i=0;i<14&&(dry(b,x,y)||b.units.some(o=>o!==u&&here(o)&&o.k!=='air'&&hyp(o.x-x,o.y-y)<20));i++){const a=i*2.4,d=12+i*4;x=C(j.x+Math.cos(a)*d,16,W-16);y=C(j.y+Math.sin(a)*d,16,H-16)}
  u.x=u.px=x;u.y=u.py=y;u.a=u.ta=u.s?Math.PI/2:-Math.PI/2;u.hold=0;u.nv=100;u.sup=0;u.mv=b.t;u.landed=b.t;u.mode=u.goal2?'hunt':b.stance[u.s]==='adv'?'adv':b.stance[u.s]==='ret'?'adv':'hold';
  const k=Math.min(.45,flak(b,x,y,u.s)*.085*(b.sky==='night'&&!lit(b,{x,y})?.5:1));if(k>.05){u.hp=Math.max(1,u.hp*(1-k));b.emit('say',{x,y,s:u.s,x2:'Hit on the way down'})}
  b.stats[u.s].jumps=(b.stats[u.s].jumps||0)+1;b.emit('landed',{x,y,s:u.s,id:u.id})}
const dep=M.deploy;M.deploy=function(t,x,y,s=0){
  if(!D.jumps(this,t)||!this.ar)return dep.call(this,t,x,y,s);
  if(this.phase==='fight'&&(s===1||this.c.me!==0||this.c.auto0)){const p=dropSpot(this,s);if(!p)return'No place to land';[x,y]=p}
  const n=this.ev.length,u=dep.call(this,t,x,y,s);if(typeof u!=='object')return u;for(let i=this.ev.length-1;i>=n;i--)if(this.ev[i].k==='drop')this.ev.splice(i,1);
  if(this.phase==='fight')jump(this,u,x,y);return u};
/* an attack that has them sends them over the top instead of down the road */
const spawn=M.spawnOne;M.spawnOne=function(q){if(q[0].t!=='para'||this.ty==='conv'||!this.ar)return spawn.call(this,q);const e=spawn.call(this,q),p=dropSpot(this,1);e.goal2=1;e.mode='hunt';if(p)jump(this,e,p[0],p[1]);return e};
/* everyone who was placed on the map before the fight is in the first planes */
const start=M.start;M.start=function(){const go=this.phase==='deploy',out=start.call(this);if(go&&this.ms?.air){let i=0;for(const u of this.units)if(u.s===0&&u.hp>0&&u.k==='foot'&&!u.jump&&!u.held)jump(this,u,u.x,u.y,.6+(i++)*.45)}
  if(go&&this.sky==='night'&&!this.c.drill){for(const s of[0,1])light(this,this.ar.r(150,370),s?C(560+this.ar.r(-50,50),60,760):C(250+this.ar.r(-50,50),60,760),s,1.2+s*1.6)}return out};
/* ================= ropes ================= */
/* a spot people can stand on, or a house with a roof to land on */
function ropeSpot(b,x,y){const i=D.urban.nearestHouse(b,x,y,20);if(i>=0&&D.rooms.opens(b.houses[i]))return{x:b.houses[i][0],y:b.houses[i][1],i};for(let k=0;k<26;k++){const a=k*2.4,d=k*3.1,X=C(x+Math.cos(a)*d,20,W-20),Y=C(y+Math.sin(a)*d,20,H-20);if(!dry(b,X,Y)&&b.ok(X,Y,'foot'))return{x:X,y:Y,i:-1}}return null}
/* o.team: who slides down. o.from: where it comes in, if not from its own side of the field */
D.ropeIn=function(b,x,y,s,o={}){const p=ropeSpot(b,x,y);if(!p)return null;const f=o.f||(s?C(b.hard||1,.8,1.3):1),from=o.from||[C(p.x+b.ar.r(-70,70),30,W-30),s?-30:H+30],h=b.mk('helo',s,from[0],from[1],{i:-1,x:20,h:1},1);
  Object.assign(h,{lift:{k:'rope',x:p.x,y:p.y,i:p.i,team:o.team||['delta','ranger'],n:0,st:'in',t:0,f,home:from,hunt:!!o.hunt},hp:o.hp||400,mx:o.hp||400,rg:0,dm:0,vs:[0,0,0,0],r:17,sp:150,spl:0,pay:s?40:0,ward:0,modules:[],mode:'lift',tg:null});
  b.emit('chopper',{x:p.x,y:p.y,s,id:h.id});return h};
const HANG=.9,EACH=1.35;
function slide(b,u,t){const L=u.lift,k=L.n++,s=u.s,roof=L.i>=0&&b.houses[L.i]?.[6]>0;let x=L.x,y=L.y;
  if(!roof){const a=k*2.6+.5;x=C(L.x+Math.cos(a)*16,16,W-16);y=C(L.y+Math.sin(a)*12,16,H-16);if(dry(b,x,y)||!b.ok(x,y,'foot')){x=L.x;y=L.y}}
  const e=b.mk(t,s,x,y,{i:-1,x:34,h:1},L.f);e.roped=1;e.nv=100;e.pay=s?Math.round(T[t].c*.25):0;e.a=e.ta=s?Math.PI/2:-Math.PI/2;
  if(roof){const m=D.rooms.mid(b.houses[L.i]);e.x=e.px=m.x;e.y=e.py=m.y;e.mode='hold';e.shelterHouse=L.i;e.storm=D.rooms.who(b,L.i,1-s).length?L.i:null;e.manualHold=s===0&&b.c.me===0;e.take={...m,kind:'Buildings',until:b.t+6,keep:1}}
  else e.mode=L.hunt?'hunt':b.stance[s]==='adv'?'adv':'hold';
  b.stats[s].roped=(b.stats[s].roped||0)+1;b.emit('roped',{x,y,s,id:e.id,by:u.id,roof:roof?1:0})}
/* in, hang, out. An aircraft that leans on the air cannot stop at once */
function lift(b,u,dt){const L=u.lift,off=u.offline>b.t;L.t+=dt;u.tg=null;
  if(L.k==='evac'){if(D.evac)return D.evac(b,u,dt,off)}
  const[tx,ty]=L.st==='out'?L.home:[L.x,L.y],d=hyp(tx-u.x,ty-u.y);
  if(L.st==='hang'){u.x+=(L.x-u.x)*Math.min(1,dt*1.6);u.y+=(L.y-u.y)*Math.min(1,dt*1.6);u.vel=0;u.mv=b.t;if(!off&&L.n<L.team.length&&L.t>=HANG+L.n*EACH)slide(b,u,L.team[L.n]);if(L.n>=L.team.length&&L.t>HANG+L.n*EACH+.2){L.st='out';L.t=0}return}
  const v=u.sp*(off?.4:1)*(L.st==='out'?C(.25+L.t*.5,0,1.15):C(d/90,.16,1)),k=Math.min(1,v*dt/Math.max(d,.01));if(d>3)u.a=u.ta=D.turn(u.a,Math.atan2(ty-u.y,tx-u.x),dt*2.6);u.x+=(tx-u.x)*k;u.y+=(ty-u.y)*k;u.mv=b.t;
  if(L.st==='in'&&d<7){L.st='hang';L.t=0;b.emit('hang',{x:L.x,y:L.y,s:u.s,id:u.id})}
  if(L.st==='out'&&(d<14||u.y<-22||u.y>H+22)){b.leave(u)}}
const unit_=M.unit_;M.unit_=function(u,dt){if(u.jump){if(this.t>=u.jump.due)touch(this,u);return}if(u.lift)return lift(this,u,dt);return unit_.call(this,u,dt)};
const die=M.die;M.die=function(v,s,u){if(v.lift&&this.phase==='fight')this.emit('say',{x:v.x,y:v.y,s:v.s,x2:v.lift.k==='evac'?'Helicopter lost':v.lift.n<(v.lift.team||[]).length?'Down with its team':'Helicopter down'});return die.call(this,v,s,u)};
/* ================= flares ================= */
/* s: whose flare it is. They see and hit by it as if it were day */
const BURN=24;
function light(b,x,y,s,wait=0){(b.flares??=[]).push({x:C(x,20,W-20),y:C(y,20,H-20),s,t:-wait,T:BURN,r:D.ABIL.flare.r*1.45,id:b.flid=(b.flid||0)+1});b.emit('flare',{x,y,s,wait})}
D.flareUp=light;
/* where the burning star hangs: it drifts down under its little parachute */
D.flareAt=f=>({x:f.x,z:f.y,y:22+136*(1-C(f.t/f.T,0,1))**.9});
function lit(b,u,s){if(b.flares)for(const f of b.flares)if((s===undefined||f.s===s)&&f.t>.5&&f.t<f.T-.6&&hyp(f.x-u.x,f.y-u.y)<f.r)return true;return false}
D.litBy=lit;
function burn(b,dt){const F=b.flares;let n=0;for(const f of F){f.t+=dt;if(f.t>0){const w=b.wind??=b.ar.r(0,6.28);f.x+=Math.cos(w)*1.5*dt;f.y+=Math.sin(w)*1.5*dt}if(f.t<f.T)F[n++]=f}F.length=n;
  /* whoever stands in the light is easy to hit. The marks were cleared at the start of this step */
  if(b.tk%6===0)for(const f of F)if(f.t>.5&&f.t<f.T-.6)for(const u of b.units)if(u.s!==f.s&&u.hp>0&&hyp(u.x-f.x,u.y-f.y)<f.r)u.mk=Math.max(u.mk||0,.12)}
/* night takes an eighth of everybody's reach. Near a flare of your own you get it back */
const pick=M.pick;M.pick=function(u){if(this.sky!=='night'||!this.flares?.length||u.arc||!lit(this,u,u.s))return pick.call(this,u);const r=u.rg;u.rg=r/.88;try{return pick.call(this,u)}finally{u.rg=r}};
/* generals use them too */
function shine(b,dt){for(const s of[0,1]){if(s===0&&b.c.me===0&&!b.c.auto0)continue;const a=b.ai[s];a.fl=(a.fl??b.ar.r(20,30))-dt;if(a.fl>0)continue;a.fl=b.ar.r(30,44);const E=b.units.filter(u=>u.s!==s&&here(u)&&u.k!=='air');let m=1,p=null;for(const e of E){let n=0;for(const z of E)if(near(z,e)<90)n++;if(n>m){m=n;p=e}}if(p)light(b,p.x+b.ar.r(-24,24),p.y+b.ar.r(-24,24),s)}}
/* ================= towers ================= */
Object.assign(D.WORKS,{
 tower:{n:'Gun tower',c:55,hp:290,icon:'tower',s:'Shoots by itself and sees over walls and trees. Its light marks targets at night'},
 sam:{n:'Missile tower',c:65,hp:250,icon:'sam',s:'Shoots down aircraft, drones and parachutes far around it'}});
Object.assign(D.ICONS,{tower:'M7 21 9 9h6l2 12M8 15h8M6 9h12V5H6zM12 5V3M10 7h4',sam:'M6 21h12M9 21l1.500-7h3L15 21M5 13l12-7 2 3-12 7zM17 6l3-1M19 9l2 1'});
/* rocks and big sheds stop a tower's view, roofs and trees do not */
const over=(b,x0,y0,x1,y1)=>{const d=hyp(x1-x0,y1-y0),n=Math.ceil(d/10);if(!b.tall)return true;for(let i=2;i<n-1;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(b.tall[C(Math.floor(y/20),0,40)*26+C(Math.floor(x/20),0,25)])return false}return true};
D.towers={
 tower(b,w,dt){w.cd=(w.cd||0)-dt;const R=178,night=b.sky==='night'||b.sky==='fog';if(b.tk%6===0&&night)for(const u of b.units)if(u.s!==w.s&&here(u)&&hyp(u.x-w.a.x,u.y-w.a.y)<R*.9)u.mk=Math.max(u.mk||0,.12);if(w.cd>0)return;
   const F=D.focusOf?.(b,w.s);let g=null,m=1e9;for(const v of b.units){if(v.s===w.s||!here(v))continue;const d=hyp(v.x-w.a.x,v.y-w.a.y);if(d>R)continue;const z=d+(v.ar===2?55:0)-(v===F?150:0)-(v.t==='bomb'?90:0);if(z<m&&(v.ar===3||over(b,w.a.x,w.a.y,v.x,v.y))){m=z;g=v}}
   if(!g){w.cd=.25;w.on=0;return}w.on=1;w.cd=.3;w.aim=Math.atan2(g.y-w.a.y,g.x-w.a.x);const d=hyp(g.x-w.a.x,g.y-w.a.y),smoke=b.zones.some(z=>z.k==='smoke'&&z.s===g.s&&hyp(z.x-g.x,z.y-g.y)<z.r),hit=!b.ar.chance(Math.max(smoke?.6:0,.12+.2*(d/R)**2)),f=w.s?C(b.hard||1,.7,1.3):1;
   b.emit('shot',{x:w.a.x,y:w.a.y,hi:33,tx:g.x+(hit?0:b.ar.r(-14,14)),ty:g.y+(hit?0:b.ar.r(-14,14)),t:'def',s:w.s,a:w.aim,r:12,g:g.id,hit,air:g.k==='air'});if(g.ar===0)g.sup=Math.min(100,(g.sup||0)+2.6);if(hit)b.hurt(g,5.6*f*[1,.78,.2,.7][g.ar],w.s,null)},
 sam(b,w,dt){w.cd=(w.cd??1)-dt;if(w.cd>0)return;let g=null,m=235;for(const v of b.units){if(v.s===w.s||v.hp<=0||v.k!=='air'||v.y<-20||v.y>H+20)continue;const d=hyp(v.x-w.a.x,v.y-w.a.y)-(v.lift?40:0);if(d<m){m=d;g=v}}if(!g){w.cd=.3;return}
   w.cd=3.1;w.aim=Math.atan2(g.y-w.a.y,g.x-w.a.x);const t=.55+m/420,miss=b.ar.chance(.2);b.proj.push({x:w.a.x,y:w.a.y,tx:g.x,ty:g.y,t,T:t,dm:miss?0:150*(w.s?C(b.hard||1,.8,1.25):1),spl:9,s:w.s,vs:[0,0,0,1],weapon:'sam',g});b.emit('samfire',{x:w.a.x,y:w.a.y,a:w.aim,s:w.s,hi:30})}
};
/* ================= the gunship and the bomb ================= */
function circle(b,o,dt){const s=o.s,left=o.until-b.t;if(left>1.5&&sams(b,1-s).some(w=>hyp(w.a.x-o.x,w.a.y-o.y)<215)){o.until=b.t+1.2;b.emit('say',{x:o.x,y:o.y,s,x2:'Gunship driven off'})}
  /* one turn of the circle takes twenty seconds. The guns look inward */const a=o.a0+(b.t-o.t0)*.33,gx=o.x+Math.cos(a)*215,gy=o.y+Math.sin(a)*215;if(b.t<o.t0+1.6||left<1)return;o.cd-=dt;if(o.cd>0)return;o.n=(o.n||0)+1;const big=o.n%6===0;o.cd=big?.5:.27;
  const E=b.units.filter(u=>u.s!==s&&here(u)&&u.ar<3&&hyp(u.x-o.x,u.y-o.y)<165);if(!E.length){o.cd=.4;return}let g=null,m=-1;for(let i=0;i<4;i++){const e=E[b.ar.i(0,E.length-1)];let n=0;for(const z of E)if(near(z,e)<34)n++;n+=e===o.g?.6:0;if(n>m){m=n;g=e}}o.g=g;
  const t=big?.62:.44,j=big?9:12;b.proj.push({x:gx,y:gy,tx:g.x+b.ar.r(-j,j),ty:g.y+b.ar.r(-j,j),t,T:t,dm:big?74:25,spl:big?36:21,s,vs:[1,1.05,big?.8:.5,0],weapon:'gunship',big});b.emit('gunfire',{x:gx,y:gy,s,big})}
/* it goes off above the ground and nobody in the ring is spared. Walls and trenches take some of it */
function moab(b,o){const{x,y,s}=o,R=MOAB;b.emit('moab',{x,y,s,r:R});b.top=true;
  for(const u of b.units.slice()){if(u.hp<=0||u.ls<0)continue;const d=hyp(u.x-x,u.y-y);if(u.k==='air'){if(d<92)b.hurt(u,420*(1-d/130),u.s===s?1-s:s,null);continue}
    if(d<R+u.r*.4){const q=C(1.16-d/R,.14,1);b.hurt(u,820*q*q**.35*[1.15,1.05,.78,.6][u.ar]*(u.s===s?.72:1),u.s===s?1-s:s,null)}
    if(u.hp>0&&u.ar===0&&d<R*2){u.sup=100;u.nv=Math.max(4,(u.nv??80)-(d<R*1.3?60:32))}}
  b.top=false;for(let i=0;i<b.houses.length;i++){const h=b.houses[i];if(!(h[6]>0))continue;const d=hyp(h[0]-x,h[1]-y);if(d<R*1.15)D.urban.damageHouse(b,i,d<R*.62?1e5:h[7]*C(1.25-d/R,.15,.9),s)}
  for(const t of b.trenches)if(t.hp>0&&hyp((t.a.x+t.z.x)/2-x,(t.a.y+t.z.y)/2-y)<R*.8)t.hp=0;for(const w of b.works)if(w.hp>0&&D.works.seg({x,y},w)<R*.85)D.works.harm(b,w,900,s);
  b.zones=b.zones.filter(z=>hyp(z.x-x,z.y-y)>R);b.stats[s].moab=(b.stats[s].moab||0)+1}
D.dropMoab=function(b,x,y,s,o={}){(b.sorts??=[]).push({k:'moab',x,y,s,t0:b.t,rel:b.t+3.3,due:b.t+7,...o});b.emit('inbound',{x,y,s,due:7})};
const support=D.launchSupport;D.launchSupport=function(b,k,x,y,s){
  if(k==='rope')return!!D.ropeIn(b,x,y,s,{team:b.ropeTeam?.[s]});
  if(k==='gunship'){(b.sorts??=[]).push({k,x,y,s,t0:b.t,until:b.t+18,a0:b.ar.r(0,6.28),cd:0});b.emit('orbit',{x,y,s});return true}
  if(k==='moab'){(b.moabs??=[0,0])[s]++;D.dropMoab(b,x,y,s);return true}
  return support(b,k,x,y,s)};
const ability=M.ability;M.ability=function(k,x,y,s=0){
  if(k==='flare'){if(this.phase!=='fight'||!(x>=0&&x<=W&&y>=0&&y<=H)||s===0&&this.cd.flare>0)return false;if(s===0)this.cd.flare=D.ABIL.flare.cd*(this.ms?.flare||1);light(this,x,y,s);return true}
  if(ARMS[k]){if(!this.ar||D.weaponLock(this,k,s))return false;if(k==='rope'&&!ropeSpot(this,x,y))return false}
  return ability.call(this,k,x,y,s)};
/* ---------- the clock ---------- */
const init=S.init;S.init=b=>{b.ar=new D.Rng('air:'+b.c.seed);init(b)};
const step=M.step;M.step=function(dt){step.call(this,dt);if(this.phase!=='fight'||!this.ar)return;
  if(this.sorts?.length){for(const o of this.sorts){if(o.k==='gunship')circle(this,o,dt);else if(o.k==='moab'&&this.t>=o.due&&!o.off){o.off=1;moab(this,o);o.done?.(this)}}this.sorts=this.sorts.filter(o=>o.k==='moab'?!o.off:this.t<o.until+1.6)}
  if(this.flares?.length)burn(this,dt);if(this.sky==='night'&&!this.c.endless&&!this.c.drill)shine(this,dt)};
const report=D.fieldReport;D.fieldReport=b=>{const L=report(b),f=b.stats[0],e=b.stats[1],pair=k=>(f[k]||0)+' / '+(e[k]||0);for(const[k,t]of[['jumps','Squads that jumped '],['roped','Squads down the ropes '],['moab','MOAB dropped ']])if(f[k]||e[k])L.push(t+pair(k));return L};
})(globalThis.D=globalThis.D||{});
