/* ==== sea2030.js ==== Invasions from the sea (2030). Whoever attacks a country across water starts on the water: squads in assault
   boats and landing craft, tanks on hovercraft, warships behind them, or in the air. The other side waits on the beach with
   coastal guns. Rules only. Used by every attack over a sea lane in the campaign, by quick battles and by two missions. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,G=20,GX=26,GY=41,hyp=Math.hypot,M=D.Battle.prototype,T=D.BU,S=D.squads,LAY=D.GROUND;
Object.assign(D.ICONS,{
 ship:'M2 15h20l-3 5H5zM6 15v-4h10v4M9 11V7h4v4M11 7V3M16 11l4-2',
 gunboat:'M2 15h20l-4 5H5zM7 15l2-4h5l2 4M14 11l6-2M10 11V7',
 landcraft:'M3 10h15l3 7H5zM3 10v7M7 10V7M11 10V7M15 10V7M2 21c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0',
 coastgun:'M4 20h16M6 20l2-6h8l2 6M9 14l-1-4 12-5 1 3-9 6',
 naval:'M3 19c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M5 15h14l-2 3H7zM9 15V9l9-5M15 3l3 1-1 3'});
/* ================= things that float ================= */
T.gunboat={c:120,hp:330,sp:58,rg:172,dm:9.5,rt:2.5,ar:1,vs:[1,1,.5,.95],r:17,k:'ship'};
T.destroyer={c:230,hp:1250,sp:15,rg:440,mn:80,dm:64,rt:.34,ar:2,vs:[1,1.05,.8,0],spl:42,r:30,k:'deep',sh:330,arc:1,roof:{dm:8,rt:3,rg:190}};
Object.assign(D.UNIT,{
 gunboat:{n:'Gunboat',s:'Fast and well armed, but only on the water. Keeps landing craft alive',pw:2,money:3,man:1,arms:2,mo:6},
 destroyer:{n:'Destroyer',s:'Stays in deep water and shells the shore far inland',pw:4.5,money:9,man:2,arms:4,mo:14}});
D.UPG.gunboat=[[['Twin autocannon','+40% fire rate',90,u=>u.rt*=1.4],['Missile racks','Bites into armor and ships',160,u=>{u.vs=[1,1.25,1.3,1.3]}]],[['Armored hull','+45% health',80,u=>{u.mx*=1.45;u.hp*=1.45}],['Sharp eyes','+20% range',120,u=>u.rg*=1.2]]];
D.UPG.destroyer=[[['Autoloader','Fires 35% faster',150,u=>u.rt*=1.35],['Heavy shells','+30% damage, wider blast',230,u=>{u.dm*=1.3;u.spl*=1.25}]],[['Damage control','Repairs itself',120,u=>u.regen=9],['Fire control','Tighter aim',170,u=>u.scatter=7]]];
const SHIPS=['gunboat','destroyer'];D.ships2030=SHIPS;const isShip=u=>SHIPS.includes(u.t||u);
const spare=D.reserveUnit;D.reserveUnit=t=>!isShip(t)&&spare(t);
/* what carries whom, until it reaches the beach. hp: the hull, over the heads of the people in it */
const BOAT={rib:{n:'Assault boat',hp:125,sp:37,r:13},craft:{n:'Landing craft',hp:265,sp:25,r:16},hover:{n:'Hovercraft',hp:350,sp:31,r:19},amtrac:{n:'Amphibious carrier',hp:300,sp:22.5,r:16}};
D.BOATS=BOAT;
const RIDE=t=>['seal','patrol','ranger','pathfinder','delta','fbi','cia','para','med'].includes(t)?'rib':t==='marine'||t==='rifle'||t==='ifv'?'amtrac':T[t].ar===0?'craft':'hover';D.rideOf=RIDE;
D.WORKS.coast={n:'Coastal gun',c:70,hp:400,icon:'coastgun',s:'Long gun against ships and landing craft. Cannot hit what is already ashore',hide:1};
const NAVAL={naval:{n:'Naval guns',icon:'naval',s:'Every destroyer you have out there puts three heavy shells on the spot.',cd:30,r:72,color:'#9fd0ff'}};
Object.assign(D.ARSENAL,NAVAL);Object.assign(D.ABIL,NAVAL);
/* ================= the shore ================= */
LAY.landing={n:['Beach Red','Cape Farrow','Saltwind Shore','Longreach Bay','Anvil Point','Gannet Cove'],s:'Open water, a beach, and guns behind it',sea:1,still:1,hidden:1,build(o){
  const b=o.b,r=o.r,L=b.sea||{s:o.end?1:0},E=o.end,t=o.tr,N=D.noise('shore'+b.c.seed),dry=t==='desert',cold=t==='tundra'||t==='mount',home=dry?'adobe':cold?'cabin':'home',town=!!L.town;
  const mid=L.s===0?300:o.fort?262:286,at=x=>mid+N.fbm(x*.008+4,2,2)*58+N.n2(x*.031,7)*7;o.L.sea={side:L.s===0?'s':'n',at,edge:mid};
  const edge=x=>L.s===0?H-at(x):at(x),f=L.s===0?-1:1;/* inland */
  o.L.sand.push({x:260,y:edge(260)+f*26,rx:470,ry:66});
  const xs=E?[104,262,420]:[108,262,412];xs.forEach((x0,i)=>{const x=o.X(o.J(x0,14)),y=edge(x);
    if(L.s===0){const P=[[x,y+f*16],[x+r.r(-14,14),y+f*90],[D.lerp(x,260,.12),330],[x+r.r(-20,20),180],[x+r.r(-16,16),-30]];o.road(P,i===1?20:15,i===1?'road':'dirt');b.lanes.push(D.spline(P.slice().reverse()))}
    else{const P=[[x+r.r(-8,8),y+14],[x+r.r(-14,14),y+92],[D.lerp(x,260,.3),D.lerp(y+92,E[1],.5)],E.slice()],q=[[x+r.r(-26,26),-40],[x,y*.5],...P];o.road(P,i===1?20:15,i===1?'road':'dirt');b.lanes.push(D.spline(q))}});
  /* dunes, and the guns' old places in them */for(let i=0;i<7;i++){const x=40+i*74+r.r(-14,14);if(b.lanes.some(l=>l.pts.some(p=>Math.abs(p[0]-x)<22&&Math.abs(p[1]-edge(x)-f*66)<30)))continue;o.L.hills.push({x,y:edge(x)+f*r.r(58,74),rx:r.r(32,46),ry:r.r(15,22),h:r.r(8,13),a:r.r(-.2,.2)})}
  for(const x0 of[70,186,334,452]){const x=o.X(o.J(x0,12));o.house(x,edge(x)+f*r.r(70,86),19,16,0,'bunker',{raw:1})}
  for(let i=0;i<18;i++){const x=r.r(24,496);o.prop('hog',o.flip?W-x:x,edge(x)+f*r.r(-4,26),r.r(0,3))}for(let i=0;i<7;i++){const x=r.r(50,470);o.prop('wire',o.flip?W-x:x,edge(x)+f*r.r(36,48),r.r(-.2,.2))}
  /* what they came for */const y1=L.s===0?[318,118]:E?[edge(260)+210]:[520];
  if(town){for(const y of y1)o.road([[-30,y],[130,y],[390,y],[W+30,y]],18);o.pad(260,(y1[0]+(L.s===0?60:E[1]))/2,W+80,L.s===0?420:300,0,'paving');for(let i=0;i<46;i++){const x=r.r(26,494),y=L.s===0?r.r(40,edge(x)-112):r.r(edge(x)+118,H-60);o.house(x,y,r.i(24,29),r.i(23,27),0,'block',{raw:1,gap:31,tall:r.weighted([1,2,3,4],v=>[0,4,4,2,1][v])})}for(let i=0;i<14;i++)o.prop('car',r.r(40,480),r.pick(y1)+r.pick([-6,6]),0)}
  else{for(const y of y1)for(let i=0;i<9;i++)o.house(r.r(60,460),y+r.r(-58,58),r.i(15,20),r.i(13,17),r.r(-.3,.3),home,{raw:1});const n={forest:9,hills:5,plains:5,farm:4,marsh:6,mount:5,tundra:4,desert:2}[t]||4;for(let i=0;i<n;i++){const x=r.r(20,500),y=L.s===0?r.r(40,edge(x)-120):r.r(edge(x)+120,H-60);o.wood(o.flip?W-x:x,y,r.r(26,54),r.r(20,40),dry?.3:.72,r.r(0,3))}for(let i=0;i<4;i++)o.field(r.r(60,460),L.s===0?r.r(60,330):r.r(edge(260)+150,700),r.r(56,90),r.r(40,60),r.r(-.3,.3));if(L.s===0)for(let i=0;i<4;i++)o.hill(r.r(40,480),r.r(60,360),r.r(40,76),r.r(28,46),r.r(8,14),r.r(-.5,.5))}
  o.prop('pier',L.s===0?r.r(60,120):r.r(400,460),edge(90)-f*14,1.571);o.L.stones=(o.L.stones||0)+{mount:10,desert:8,tundra:6}[t]||2}};
D.lieOf('landing',{city:-.95,fort:-2.3,conq:-1.65});
/* an attack over the sea always gets a shore. D.landNext is set by battleFrom for the battle it is about to make */
const ground=D.groundFor;D.groundFor=(c,ty)=>c.landing?'landing':ground(c,ty);
const map=M.map;M.map=function(){const q=this.c.landing||(this.c.landing=D.landNext||undefined);if(q)this.sea={s:q.s,town:q.town,dd:q.dd||[0,0],gb:q.gb||[0,0],lost:[{},{}]};const out=map.call(this);if(this.sea)chart(this);return out};
/* how many cells each bit of water lies from land. Destroyers need three */
function chart(b){const g=b.g,d=b.sea.far=new Uint8Array(GX*GY),q=[];for(let i=0;i<g.length;i++)if(g[i]!==3){d[i]=0;q.push(i)}else d[i]=99;for(let h=0;h<q.length;h++){const i=q[h],x=i%GX,y=(i-x)/GX;for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+c,j=v*GX+u;if(u<0||v<0||u>=GX||v>=GY||d[j]<=d[i]+1)continue;d[j]=d[i]+1;q.push(j)}}b.sea.shore=x=>b.terra.sea.side==='s'?H-b.terra.sea.at(x):b.terra.sea.at(x)}
const idx=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1),wet=(b,x,y)=>b.g[idx(x,y)]===3;
const depth=(b,x,y)=>b.sea?b.sea.far[idx(x,y)]:wet(b,x,y)?1:0;
/* ================= who may be where ================= */
const ok=M.ok;M.ok=function(x,y,k){if(k==='ship')return wet(this,x,y);if(k==='deep')return wet(this,x,y)&&(!this.sea||depth(this,x,y)>2);if(this.sea&&k==='foot'&&wet(this,x,y))return false;return ok.call(this,x,y,k)};
const cell=M.cell;M.cell=function(x,y){const v=cell.call(this,x,y);return v===3&&this.sea?.blind?0:v};
const wt=M.wt;M.wt=function(v,k){if(k==='ship'||k==='deep')return v===3?1:99;if(this.sea&&v===3&&k==='foot')return 99;return wt.call(this,v,k)};
const fixed=M.init_conq;M.init_conq=function(){if(!this.sea)return fixed.call(this);/* three lines: the beach, the town, the headquarters */
  const r=this.r,sh=this.sea.shore;this.supply=[620,280];this.inc=[7,4.6];this.posts=[[260+r.r(-80,80),0],[260+r.r(-100,100),312],[260,112]].map(([x,y],i)=>({x,y:i?y:sh(x)-52,v:-1,o:1}));this.fixPosts();this.sec=0;this.left=(this.c.big?345:310)+55;/* they start far enough out that the crossing counts */this.zone=(x,y)=>y>sh(x)+118&&y<H-10;this.tmax=500;this.stance=['adv','def'];this.dug()};
for(const k of['init_city','init_fort']){const f=M[k];M[k]=function(){f.call(this);if(!this.sea)return;const sh=this.sea.shore,z=this.zone;this.zone=(x,y)=>(this.ty==='fort'?z(x,y)||y>sh(x)+24&&y<600:y>sh(x)+22)&&y<H-14&&y>sh(x)+22;this.supply[0]+=90;this.tmax+=40}}
const end0=M.end0;M.end0=function(){return this.sea&&this.posts?[this.posts[0].x,this.posts[0].y-20]:end0.call(this)};
/* ---------- getting into a boat and out of it ---------- */
const own=(b,u)=>b.sea&&u.s===b.sea.s;
function board(b,u){if(u.boat||u.k==='air'||isShip(u)||u.t==='trk'||u.t==='civ')return;const k=RIDE(u.t),q=BOAT[k],hp=q.hp*(u.f||1);u.boat={k,hp,mx:hp,t0:b.t,f:q.sp*D.fieldScale/Math.max(4,u.sp),r:u.r};u.k0=u.k0||u.k;u.k='swim';u.sp*=u.boat.f;u.r=Math.max(u.r,q.r*D.fieldScale);u.jam=u.snag=0;u.swim=0}
function dry(b,u){const q=u.boat;u.k=u.k0==='swim'?'foot':u.k0;if(q){u.sp/=q.f;u.r=q.r}else if(u.swim){u.sp/=.5}u.swim=0;u.boat=null;u.ramp=b.t+(q?.k==='amtrac'?.2:.8);u.ashore=b.t;u.px=u.mode==='hold'&&!u.manualHold?u.x:u.px;u.py=u.mode==='hold'&&!u.manualHold?u.y:u.py;
  if(u.mode==='move'&&u.way?.length){const e=u.way[u.way.length-1];u.way=b.find(u.x,u.y,e[0],e[1],u.k)}b.stats[u.s].landed=(b.stats[u.s].landed||0)+1;if(q)b.emit('ashore',{x:u.x,y:u.y,a:u.a,s:u.s,id:u.id,boat:q.k})}
/* the boat goes down. People swim for it, tanks do not */
function sink(b,u,s,by){const q=u.boat;b.emit('boatsunk',{x:u.x,y:u.y,a:u.a,s:u.s,id:u.id,boat:q.k});b.stats[u.s].boats=(b.stats[u.s].boats||0)+1;if(u.ar>0){u.crew=0;u.hp=0;b.die(u,s,by);return}u.sp/=q.f;u.sp*=.5;u.r=q.r;u.boat=null;u.swim=1;u.hp=Math.max(1,u.hp*.58);b.emit('say',{x:u.x,y:u.y,x2:'In the water',s:u.s})}
const mk=M.mk;M.mk=function(t,s,x,y,...z){const u=mk.call(this,t,s,x,y,...z);if(!this.sea)return u;if(isShip(u)){u.crew=0;u.a=u.ta=s?Math.PI/2:-Math.PI/2;return u}if(u.k==='air')return u;if(u.k==='swim'&&!own(this,u))u.k='foot';if(own(this,u)&&wet(this,x,C(y,0,H-1)))board(this,u);return u};
const hurt=M.hurt;M.hurt=function(v,d,s,u){const q=v.boat;if(!q||v.hp<=0)return hurt.call(this,v,d,s,u);/* most of it hits the boat */q.hp-=d*(v.ar?1.1:.8);v.hit=this.t;if(u)u.dd+=d*.6;hurt.call(this,v,d*(v.ar?.12:.2),s,u);if(q.hp<=0&&v.hp>0&&v.boat)sink(this,v,s,u)};
const wr=S.wreck;S.wreck=(b,v)=>{if(v.boat||isShip(v)||b.sea&&wet(b,v.x,v.y))return;return wr(b,v)};
const die=M.die;M.die=function(v,s,u){if(this.sea){if(v.boat||isShip(v))v.crew=0;if(isShip(v)){const L=this.sea.lost[v.s];L[v.t]=(L[v.t]||0)+1;this.emit('shipsunk',{x:v.x,y:v.y,a:v.a,s:v.s,id:v.id,t:v.t})}}return die.call(this,v,s,u)};
/* from a boat there is one machine gun, and it shakes */
const pick=M.pick;M.pick=function(u){if(u.boat||u.swim)return null;return pick.call(this,u)};
function rattle(b,u,dt){const q=u.boat;q.cd=(q.cd||b.ar.r(0,.5))-dt;if(q.cd>0)return;let g=null,m=118;for(const v of b.units){if(v.s===u.s||v.hp<=0||v.down||v.ls<0||v.y<-4||v.y>H+4)continue;const d=hyp(v.x-u.x,v.y-u.y)+(v.ar===2?40:0);if(d<m&&D.sight(b,u.x,u.y,v.x,v.y)){m=d;g=v}}if(!g){q.cd=.4;return}q.cd=q.k==='rib'?.55:.42;const hit=!b.ar.chance(.3+.22*(m/118)**2),f=u.s?C(b.hard||1,.7,1.3):1;u.ta=Math.atan2(g.y-u.y,g.x-u.x);b.emit('shot',{x:u.x,y:u.y,tx:g.x+(hit?0:b.ar.r(-15,15)),ty:g.y+(hit?0:b.ar.r(-15,15)),t:'rec',s:u.s,a:u.ta,r:u.r,g:g.id,hit,air:g.k==='air'});if(hit)b.hurt(g,4.4*f*[1,.7,.2,.5][g.ar],u.s,u)}
/* warships keep their distance: gunboats go in to the breakers, destroyers stay out */
function steer(b,u,dt){if(u.mode!=='adv'&&u.mode!=='hunt'&&u.mode!=='lane')return;u.nav=(u.nav??b.ar.r(0,1))-dt;if(u.nav>0)return;u.nav=2.2;const z=b.sea,out=b.terra.sea.side==='s'?1:-1,g=b.posts?.[Math.min(b.sec??0,2)]||b.core||{x:260,y:z.shore(260)};let x=C(D.lerp(g.x,u.x,.5)+b.ar.r(-46,46),30,W-30),d=u.t==='gunboat'?b.ar.r(34,64):b.ar.r(112,170),y=C(z.shore(x)+out*d,18,H-18);if(!b.ok(x,y,u.k))return;u.px=x;u.py=y;u.way=[[x,y]];u.auto=1}
const unit_=M.unit_;M.unit_=function(u,dt){
  if(!this.sea||u.k==='air'||u.jump)return unit_.call(this,u,dt);
  if(isShip(u)){const m=u.mode;steer(this,u,dt);if((m==='adv'||m==='hunt'||m==='lane')&&!(u.offline>this.t)){u.mode='hold';if(hyp(u.px-u.x,u.py-u.y)<26){/* hold where you are */}unit_.call(this,u,dt);if(u.mode==='hold')u.mode=m;return}return unit_.call(this,u,dt)}
  if(!own(this,u))return unit_.call(this,u,dt);
  const w=u.y>H-1||u.y<1||wet(this,u.x,u.y);
  if(w&&!u.boat&&!u.swim){if(u.ramp>this.t)u.ramp=0;board(this,u)}
  if(!w&&(u.boat||u.swim))dry(this,u);
  if(u.ramp>this.t){u.cd=Math.max(u.cd,.2);u.ta=u.a;return}
  if(u.boat||u.swim){/* nobody looks for cover out here */u.calm=u.autonomy=u.nextCover=this.t+1;u.take=null;u.escape=null;u.tg=null;if(u.rout)u.rout=null;if(u.boat&&!(u.offline>this.t))rattle(this,u,dt)}
  else if(u.mode==='ret'&&depth(this,u.x,u.y)===0){/* back to the boats: the nearest water */const y=this.sea.shore(u.x),o=this.terra.sea.side==='s'?1:-1;if(Math.abs(u.y-y)<30){u.x=C(u.x,20,W-20);u.y=y+o*16;board(this,u)}else{this.drift(u,C(u.x,30,W-30),y-o*10,dt);return}}
  return unit_.call(this,u,dt)};
/* orders on the water: ships take the nearest water they can float in */
const move=M.move;M.move=function(u,x,y){if(!isShip(u))return move.call(this,u,x,y);S.order(this,u);x=C(x,18,W-18);y=C(y,18,H-18);if(!this.ok(x,y,u.k)){let b=null,m=1e9;for(let i=0;i<GX*GY;i++){const cx=i%GX*G+10,cy=Math.floor(i/GX)*G+10;if(!this.ok(cx,cy,u.k))continue;const d=hyp(cx-x,cy-y);if(d<m){m=d;b=[cx,cy]}}if(!b)return;[x,y]=b}u.px=x;u.py=y;u.way=this.find(u.x,u.y,x,y,u.k);u.mode='move';u.hold=0;u.auto=0};
/* ---------- placing ---------- */
const can=M.canPlace;M.canPlace=function(t,x,y,s=0){if(!this.sea||T[t].k==='air'||D.jumps(this,t)&&!wet(this,x,y))return can.call(this,t,x,y,s);
  const w=this.g[idx(x,y)]===3,inv=s===this.sea.s,near=()=>this.units.some(o=>o.s===s&&o.hp>0&&o.k!=='air'&&!(o.ls<0)&&hyp(o.x-x,o.y-y)<(Math.max(T[t].r,inv?BOAT[RIDE(t)]?.r||0:0)+o.r)*.8)?'Too close to another unit':'';
  if(isShip(t)){if(!w)return'Ships only float on water';if(t==='destroyer'&&depth(this,x,y)<3)return'Destroyers need deep water';if(s===0&&(inv?!this.zone(x,y):Math.abs(y-this.sea.shore(x))>150))return'Outside your zone';return near()}
  if(!inv)return can.call(this,t,x,y,s);if(s===0&&!this.zone(x,y))return this.terra.sea.side==='s'&&!w?'Start on the water':'Outside your zone';if(!w&&[3,7].includes(this.g[idx(x,y)]))return'Too rocky';return near()};
/* generals who attack from the sea put everybody on the water */
const place=M.aiPlace;M.aiPlace=function(s,keep){if(!this.sea||s!==this.sea.s)return place.call(this,s,keep);const z=this.sea;z.blind=1;try{return place.call(this,s,keep)}finally{z.blind=0}};
/* ================= coastal guns and naval fire ================= */
D.towers.coast=(b,w,dt)=>{for(const u of b.units)if(u.s!==w.s&&u.hp>0&&!u.down&&u.ar===0&&u.k==='foot'&&hyp(u.x-w.a.x,u.y-w.a.y)<26)D.works.harm(b,w,55*dt,u.s);if(w.hp<=0)return;w.cd=(w.cd??b.ar.r(.5,2))-dt;if(w.cd>0)return;let g=null,m=1e9;for(const v of b.units){if(v.s===w.s||v.hp<=0||!(v.boat||isShip(v)||v.swim))continue;const d=hyp(v.x-w.a.x,v.y-w.a.y);if(d>345)continue;const z=d-(v.t==='destroyer'?-60:v.boat?.k==='hover'?70:0);if(z<m){m=z;g=v}}if(!g){w.cd=.4;return}
  const d=hyp(g.x-w.a.x,g.y-w.a.y),t=d/330,f=w.s?C(b.hard||1,.75,1.3):1,mv=g.mv===b.t?g.sp*t*.8:0;w.cd=3.5;w.aim=Math.atan2(g.y-w.a.y,g.x-w.a.x);w.on=1;const j=5+d*.045;b.proj.push({x:w.a.x,y:w.a.y,tx:g.x+Math.cos(g.a)*mv+b.ar.r(-j,j),ty:g.y+Math.sin(g.a)*mv+b.ar.r(-j,j),t,T:t,dm:118*f,spl:19,s:w.s,vs:[1,1,1.15,0],g:null,rk:0,shell:1});b.emit('cannon',{x:w.a.x,y:w.a.y,a:w.aim,r:15,coast:1,s:w.s})};
const support=D.launchSupport;D.launchSupport=function(b,k,x,y,s){if(k!=='naval')return support(b,k,x,y,s);const L=b.units.filter(u=>u.s===s&&u.hp>0&&u.t==='destroyer').slice(0,3);if(!L.length)return false;let n=0;for(const u of L)for(let i=0;i<3;i++){const a=n*2.4,d=n?14+n*5:0,t=1.5+n*.24;n++;b.proj.push({x:u.x,y:u.y,tx:C(x+Math.cos(a)*d,5,W-5),ty:C(y+Math.sin(a)*d,5,H-5),t,T:t,dm:112,spl:40,s,vs:[1,1.1,1,0],arc:1,naval:1});if(!i){u.ta=Math.atan2(y-u.y,x-u.x);b.emit('boomout',{x:u.x,y:u.y,a:u.ta,r:u.r,naval:1})}}return true};
const lock=D.weaponLock;D.weaponLock=(b,k,s=0)=>{if(k==='naval'){if(!b.sea)return'Not on this field';if(!b.units.some(u=>u.s===s&&u.hp>0&&u.t==='destroyer'))return'No destroyer out there';if(b.ms&&s===0&&!b.ms.arms.includes(k))return'Not on this mission';return''}return lock(b,k,s)};
const ability=M.ability;M.ability=function(k,x,y,s=0){if(k==='naval'&&D.weaponLock(this,k,s))return false;return ability.call(this,k,x,y,s)};
/* ================= both sides get ready ================= */
const build=(b,k,s,x,y,hp)=>{const K=D.WORKS[k];b.works.push({k,s,a:{x,y},hp:hp||K.hp,mx:hp||K.hp,id:b.wid=(b.wid||0)+1,free:0})};
const ready=D.urban.init;D.urban.init=b=>{ready(b);D.WORKS.coast.hide=!b.sea||b.sea.s===0;const z=b.sea;if(!z)return;
  /* a fleet is not part of the army on the card: it comes with the country */for(const s of[0,1]){const L=b.ros[s];for(const[t,n]of[['destroyer',z.dd[s]],['gunboat',z.gb[s]]])for(let i=0;i<n;i++){if(s===1&&z.s===1||s===1&&z.s===0){continue}L.push({i:'sea'+s+t+i,t,x:16,h:1,s:0,res:0,fleet:1})}}
  /* ships are already there and cost nothing to call */b.supply[0]+=z.dd[0]*T.destroyer.c+z.gb[0]*T.gunboat.c;
  const r=b.ar,sh=z.shore,f=b.hard||1;if(z.s===0){/* guns in the dunes, wire on the beach */const n=b.c.big?3:2;for(let i=0;i<n;i++){const x=[120,400,262][i]+r.r(-30,30);let y=sh(x)-r.r(74,96);for(let q=0;q<20&&([3,4,7].includes(b.g[idx(x,y)])||b.works.some(w=>hyp(w.a.x-x,w.a.y-y)<36));q++)y-=6;build(b,'coast',1,x,y,Math.round(330*C(f,.7,1.25)))}for(let i=0;i<3;i++){const x=90+i*170+r.r(-24,24),y=sh(x)-r.r(24,34);b.works.push({k:r.chance(.5)?'wire':'hog',s:1,a:{x:x-36,y},z:{x:x+36,y:y+r.r(-5,5)},hp:D.WORKS.wire.hp,mx:D.WORKS.wire.hp,id:b.wid=(b.wid||0)+1,free:0})}for(let i=0;i<z.gb[1];i++){const x=130+i*240+r.r(-40,40),u=b.mk('gunboat',1,x,sh(x)+r.r(34,56),{i:-1,x:10,h:1},f);u.mode='hold';u.px=u.x;u.py=u.y;u.pay=45}}
  else{for(let i=0;i<z.dd[1];i++){const x=150+i*220+r.r(-30,30),u=b.mk('destroyer',1,x,r.r(38,64),{i:-1,x:10,h:1},Math.sqrt(f)*.8);u.mode='hold';u.px=u.x;u.py=u.y;u.pay=120;u.hp=u.mx=u.mx*.8;u.cd=r.r(7,12)}for(let i=0;i<z.gb[1];i++){const x=110+i*150+r.r(-30,30),u=b.mk('gunboat',1,x,r.r(90,130),{i:-1,x:10,h:1},f);u.mode='hunt';u.px=u.x;u.py=u.y;u.pay=45}}};
/* generals use their destroyers */
const brain=M.brain;M.brain=function(s,dt){brain.call(this,s,dt);const z=this.sea;if(!z||s===0&&this.c.me===0&&!this.c.auto0)return;const a=this.ai[s];a.nv=(a.nv??this.ar.r(16,24))-dt;if(a.nv>0)return;a.nv=this.ar.r(26,36);if(!this.units.some(u=>u.s===s&&u.hp>0&&u.t==='destroyer'))return;let m=1,p=null;const E=this.units.filter(u=>u.s!==s&&u.hp>0&&u.k!=='air'&&!(u.ls<0)&&u.y>0&&u.y<H);for(const e of E){let n=0;for(const q of E)if(hyp(q.x-e.x,q.y-e.y)<60)n++;if(n>m){m=n;p=e}}if(p)this.ability('naval',p.x,p.y,s)};
/* ---------- the end of it ---------- */
const rules=M.rules;M.rules=function(dt){rules.call(this,dt);const z=this.sea;if(!z||this.phase!=='fight'||this.tk%15)return;
  if(z.s===1&&this.wv&&this.wi>=this.wv.length-1&&!this.q.length&&!this.units.some(u=>u.s===1&&u.hp>0&&!isShip(u)))return this.finish(0,'The landing failed. Their ships turned back');
  if(z.s===0&&this.ty==='conq'&&this.t>8&&!this.units.some(u=>u.s===0&&u.hp>0&&!isShip(u)&&!u.lift&&!u.flight)&&!this.ros[0].some(u=>!u.s&&!u.fleet)&&!(this.resv[0]>0))return this.finish(1,'Nobody is left to go ashore')};
const finish=M.finish;M.finish=function(w,why){if(this.phase==='end')return;finish.call(this,w,why);if(this.sea&&this.out)this.out.fleet=this.sea.lost.map(q=>({...q}))};
const report=D.fieldReport;D.fieldReport=b=>{const L=report(b);if(!b.sea)return L;const f=b.stats[0],e=b.stats[1],pair=k=>(f[k]||0)+' / '+(e[k]||0),sunk=s=>Object.values(b.sea.lost[s]).reduce((a,n)=>a+n,0);if(f.landed||e.landed)L.push('Squads put ashore '+pair('landed'));if(f.boats||e.boats)L.push('Boats sunk '+pair('boats'));if(sunk(0)||sunk(1))L.push('Warships lost '+sunk(0)+' / '+sunk(1));return L};
/* words on the screen for a battle like this */
D.btOf=(b,ty=b.ty)=>{const q=b.sea||b.c?.landing;return!q?D.BT[ty]:q.s===0?{n:'Sea invasion',o:'Get ashore, then take every line in order'}:{n:'Beach defense',o:ty==='fort'?'Hold the fort against the landing':'Stop them on the water and on the beach'}};
/* ================= the campaign ================= */
const P=D.Sim?.prototype;if(!P)return;
/* did this army come over water */
D.overSea=(sim,f)=>{if(f.sea)return true;const e=f.fr>=0&&sim.G.adj[f.fr]?.find(z=>z.r===f.r);return!!(e&&e.sea&&sim.war(f.an,sim.S.R[f.r].ctrl))};
/* ships that come along: a third of the navy at most, more for whoever rules the sea */
D.fleetFor=(sim,i,f,inv)=>{const n=sim.n(i),w=sim.war(f.an,f.bn),have=sim.coastal(i)?sim.navy(n):0,edge=w&&!w.civil&&sim.coastal(i)?sim.seaEdge?.(w,i)||0:0;if(inv)return{dd:C(Math.round(have/6*(1+edge*.6)),have>0?1:0,2),gb:C(Math.round(have/5*(1+edge*.5)),1,3)};return{dd:0,gb:have>2&&edge>-.5?C(Math.round(have/9*(1+edge*.6)),0,2):0}};
const from=D.battleFrom;D.battleFrom=function(sim,f,side,watch){if(!D.overSea(sim,f))return from.apply(this,arguments);const atk=side==='A',s=atk?0:1,A=D.fleetFor(sim,f.an,f,true),B=D.fleetFor(sim,f.bn,f,false),town=f.ty==='city',q={...f,ty:atk?(town?'city':'fort'):f.ty==='field'?'city':f.ty};
  D.landNext={s,town,dd:atk?[A.dd,B.dd]:[B.dd,A.dd],gb:atk?[A.gb,B.gb]:[B.gb,A.gb]};try{return from.call(this,sim,q,side,watch)}finally{D.landNext=undefined}};
/* ships lost there are lost */
P.fleetLost=function(f,side,out){const q=out?.fleet;if(!q)return;const L=side==='A'?[f.an,f.bn]:[f.bn,f.an];q.forEach((z,s)=>{const k=z.destroyer||0,n=this.n(L[s]);if(k&&n&&n.navy!=null)n.navy=Math.max(0,n.navy-k)})};
const U=D.ui;if(U?.applyBattle){const ap=U.applyBattle;U.applyBattle=function(f,s,o){U.sim.fleetLost(f,s,o);return ap.call(this,f,s,o)}}
})(globalThis.D=globalThis.D||{});
