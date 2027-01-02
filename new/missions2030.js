/* ==== missions2030.js ==== Missions (2030): eight battles with a job to do, from holding a neon street with gun towers to marking
   a mountain for one very big bomb. Rules only. They run on the battle clock, use the dice of airborne2030.js, and tell the
   screen what to show through b.ms: line, sub, clock, bars and marks. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,hyp=Math.hypot,M=D.Battle.prototype,T=D.BU,S=D.squads;
Object.assign(D.ICONS,{energy:D.ICONS.bolt,
 car:'M3 16v-4l2-5h12l3 5v4zM5 12h14M7 16a2 2 0 1 0 .01 0M17 16a2 2 0 1 0 .01 0',
 helo:'M3 5h16M11 5v3M6 8h7l5 4v3H8l-2-3zM18 12h4M22 9v6M8 15v3M15 15v3M5 18h13',
 target:'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 .01 0',
 bomb:'M10 9a6 6 0 1 0 .01 0M14 9l3-3M17 6l2-2M20 7l1 1M15 3l1 1'});
/* ================= small helpers ================= */
const live=u=>u.hp>0&&!u.gone&&!u.down&&!(u.ls<0),foot=u=>u.ar===0&&u.k!=='air',soldier=u=>u.t!=='civ'&&u.t!=='trk'&&!u.lift&&!u.flight;
const fx=(b,x)=>b.terra.flip?W-x:x,say=(b,t,tone='')=>b.emit('radio',{x2:t,tone});
const ours=(b,f)=>b.units.filter(u=>u.s===0&&live(u)&&soldier(u)&&(!f||f(u))),foes=(b,f)=>b.units.filter(u=>u.s===1&&live(u)&&(!f||f(u)));
const count=(b,x,y,r,s,f)=>{let n=0;for(const u of b.units)if(u.s===s&&live(u)&&soldier(u)&&u.k!=='air'&&!(u.rout&&!u.rout.ord)&&hyp(u.x-x,u.y-y)<r&&(!f||f(u)))n++;return n};
/* the nearest place where somebody can stand */
function stand(b,x,y,k='foot'){for(let i=0;i<70;i++){const a=i*2.4,d=i*2.7,X=C(x+Math.cos(a)*d,14,W-14),Y=C(y+Math.sin(a)*d,10,H-12),v=b.cell(X,Y);if(k==='air'||b.ok(X,Y,k)&&v!==3&&!(k!=='foot'&&v===4)&&!b.units.some(o=>live(o)&&o.k!=='air'&&hyp(o.x-X,o.y-Y)<19))return[X,Y]}return[x,y]}
function put(b,t,x,y,o={}){const[X,Y]=o.raw?[x,y]:stand(b,x,y,T[t].k),u=b.mk(t,1,X,Y,{i:-1,x:o.x??10,h:1},b.hard*(o.f||1));u.mode=o.mode||'hold';u.px=X;u.py=Y;u.pay=Math.round(Math.max(12,T[t].c*.26));u.a=u.ta=Math.PI/2;if(o.guard)u.guard=1;if(o.prey)u.prey=o.prey;if(o.set)Object.assign(u,o.set);return u}
/* where roads come onto the field, per side */
function gates(b){const g={n:[],s:[],w:[],e:[]};for(const q of b.terra.roads){if(q.k==='rail')continue;for(const p of[q.pts[0],q.pts[q.pts.length-1]]){const[x,y]=p;if(y<=4)g.n.push([C(x,20,W-20),-12]);else if(y>=H-4)g.s.push([C(x,20,W-20),H+12]);else if(x<=4)g.w.push([-12,C(y,20,H-20)]);else if(x>=W-4)g.e.push([W+12,C(y,20,H-20)])}}
  for(const k in g)g[k]=g[k].filter(([x,y])=>b.cell(C(x,8,W-8),C(y,8,H-8))!==3);if(!g.n.length)g.n.push([260,-12]);if(!g.s.length)g.s.push([260,H+12]);if(!g.w.length)g.w=g.n;if(!g.e.length)g.e=g.n;return g}
/* a group on its way: one after another, from one side of the field */
function send(b,list,from,o={}){const s=b.ms,G=s.gates??=gates(b),L=list.flatMap(([t,n=1])=>Array(n).fill(t)),p=Array.isArray(from)?from:b.ar.pick(G[from]||G.n);L.forEach((t,i)=>s.q.push({at:b.t+(o.wait||0)+i*(o.gap||.8),t,p:T[t].k==='air'?[C(p[0]+b.ar.r(-60,60),20,W-20),p[1]<400?-14:H+14]:[p[0]+b.ar.r(-9,9),p[1]],o:{mode:'hunt',raw:1,f:o.f,prey:o.prey,set:{sw:1,...(o.set||{})}}}))}
/* people who need help. They follow the nearest soldier, and go to a helicopter that is ready for them */
function civ(b,x,y,o={}){const[X,Y]=stand(b,x,y),u=b.mk('civ',0,X,Y,{i:-1,x:0,h:1},1);u.px=X;u.py=Y;u.mode='hold';Object.assign(u,o);return u}
const civs=(b,f)=>b.units.filter(u=>u.t==='civ'&&live(u)&&(!f||f(u)));
function follow(b,u,dt){u.cd=9;u.tg=null;if(u.held!==undefined)return;const s=b.ms,ride=b.units.find(v=>v.lift?.k==='evac'&&v.s===0&&v.hp>0&&v.lift.st!=='out'&&v.lift.st!=='up'&&v.lift.take(u)&&hyp(v.lift.x-u.x,v.lift.y-u.y)<210),z=s?.lz;let to=null,stop=20;
  if(ride){to=ride.lift;stop=ride.lift.st==='load'?10:34}else if(u.mode==='move'&&u.way?.length){const p=u.way[0];if(b.go(u,p[0],p[1],dt)||hyp(p[0]-u.x,p[1]-u.y)<9)u.way.shift();if(!u.way.length){u.mode='hold';u.px=u.x;u.py=u.y;u.stay=b.t+25}return}
  else if(z&&hyp(z.x-u.x,z.y-u.y)<(u.near?60:120)){to=z;stop=24;u.near=1}else if(!(u.stay>b.t)){let m=190;for(const v of b.units)if(v.s===0&&live(v)&&soldier(v)&&v.k!=='air'&&!v.room){const d=hyp(v.x-u.x,v.y-u.y);if(d<m){m=d;to=v}}stop=27}
  if(to&&hyp(to.x-u.x,to.y-u.y)>stop)b.drift(u,to.x,to.y,dt);else if(u.mode!=='move'){u.px=u.x;u.py=u.y}
  /* left alone with the enemy they are taken away again */if(b.tk%5)return;const foe=b.units.some(v=>v.s===1&&live(v)&&foot(v)&&hyp(v.x-u.x,v.y-u.y)<36),help=foe&&b.units.some(v=>v.s===0&&live(v)&&soldier(v)&&hyp(v.x-u.x,v.y-u.y)<78);u.grab=C((u.grab||0)+(foe&&!help?5/30:-5/40),0,6);if(u.grab>=5.5){b.leave(u);u.taken=1;if(s)s.taken=(s.taken||0)+1;b.emit('say',{x:u.x,y:u.y,s:0,x2:'Taken again'});say(b,'A group was taken. Keep a squad next to them.','bad')}}
/* ---------- a helicopter that lands, fills up and leaves ---------- */
D.evacIn=function(b,x,y,o={}){const from=o.from||[C(x+b.ar.r(-130,130),30,W-30),H+34],hp=o.hp||540,h=b.mk('helo',0,from[0],from[1],{i:-1,x:20,h:1},1);
  Object.assign(h,{lift:{k:'evac',x,y,i:-1,st:'in',t:0,home:from,cap:o.cap||2,stay:o.stay||16,take:o.take||(u=>u.t==='civ'&&u.held===undefined),got:0,who:[],n:0,team:[],done:o.done},hp,mx:hp,rg:0,dm:0,vs:[0,0,0,0],r:17,sp:150,spl:0,pay:0,ward:0,modules:[],mode:'lift',tg:null});b.emit('chopper',{x,y,s:0,id:h.id,evac:1});return h};
D.evac=function(b,u,dt,off){const L=u.lift,[tx,ty]=L.st==='out'?L.home:[L.x,L.y],d=hyp(tx-u.x,ty-u.y);u.mv=b.t;
  if(L.st==='in'||L.st==='out'){const v=u.sp*(off?.4:1)*(L.st==='out'?C(.2+L.t*.5,0,1.15):C(d/90,.16,1)),k=Math.min(1,v*dt/Math.max(d,.01));if(d>3)u.a=u.ta=D.turn(u.a,Math.atan2(ty-u.y,tx-u.x),dt*2.6);u.x+=(tx-u.x)*k;u.y+=(ty-u.y)*k;
    if(L.st==='in'&&d<6){L.st='down';L.t=0}if(L.st==='out'&&(d<14||u.y>H+22||u.y<-22)){L.done?.(b,L,u);b.leave(u)}return}
  if(L.st==='down'){if(L.t>1.7){L.st='load';L.t=0;b.emit('touch',{x:L.x,y:L.y,s:u.s,id:u.id})}return}
  if(L.st==='load'){L.cd=(L.cd||0)-dt;if(L.cd<=0&&L.got<L.cap){const v=b.units.find(v=>v.s===u.s&&v!==u&&live(v)&&!v.lift&&L.take(v)&&hyp(v.x-u.x,v.y-u.y)<37);if(v){L.got++;L.cd=.8;L.who.push(v);b.emit('aboard',{x:v.x,y:v.y,s:u.s,id:v.id,by:u.id,t:v.t});b.leave(v);v.aboard=1}}
    if(L.got>=L.cap&&L.cd<.1||L.t>L.stay){L.st='up';L.t=0}return}
  if(L.st==='up'&&L.t>1.4){L.st='out';L.t=0}};
/* ================= the frame every mission stands in ================= */
D.MSLEVELS=[{n:'Recruit',s:'Weaker enemy, more time'},{n:'Veteran',s:'An even fight'},{n:'Elite',s:'Stronger enemy, less time'}];
D.WORKS.gen={n:'Generator',c:0,hp:620,icon:'energy',s:'Keeps the lights on',hide:1};
const MS=D.MISSIONS={};D.TIDE.ms=1;
const mark=(b,o)=>{const m={r:40,v:0,st:0,on:true,c:'#8fe9ff',...o};b.ms.marks.push(m);return m};
const bar=(n,v,c='#8fe9ff')=>({n,v:C(v,0,1),c});
const stage=(b,n,t,tone)=>{b.ms.stage=n;b.ms.st0=b.t;b.emit('stage',{n});if(t)say(b,t,tone)};
/* hold a ring: fills while only your soldiers are in it, drains when only theirs are */
function hold(b,m,T0,dt,o={}){const a=count(b,m.x,m.y,m.r,0,o.who),e=count(b,m.x,m.y,o.er||m.r,1);m.busy=a>0&&e>0;m.men=a;const k=a?(e?(a>e?.4:0):1)*(o.rate?o.rate(a):1):e&&o.drain?-o.drain:o.slip?-o.slip:0;m.v=C(m.v+k*dt/T0,0,1);return m.v>=1}
const men=(L,x=12)=>L.flatMap(([t,n])=>Array(n).fill(0).map((_,i)=>({i:'m'+t+i,t,x,h:1})));
/* the battle that goes with a mission */
D.missionConfig=function(k,lvl=1,seed='m'+Date.now(),o={}){const m=MS[k];return{seed:String(seed),type:m.type||'ms',terr:m.terr||'plains',ground:m.ground,sky:m.sky||'clear',storm:!!m.storm,hour:m.hour,place:o.place||m.place,me:0,hard:1,hq:m.hq[lvl],big:false,river:false,lake:false,landing:m.landing?{...m.landing}:undefined,ms:{k,lvl,from:o.from},
  sides:[{name:o.me?.name||'Task Force',col:o.me?.col||'#3f86d8',col2:o.me?.col2||'#e8f0f8',kit:o.me?.kit||[],refits:o.me?.refits,tech:o.me?.tech??1,ready:1,mor:1,bomber:false,res:0,units:men(m.team,o.xp??14)},{name:o.foe||m.foe,col:'#c8452f',col2:'#2a1a16',kit:[],tech:1,ready:1,mor:1,res:m.res?.[lvl]||0,units:m.enemy?men(m.enemy[lvl],8).map(u=>({...u,i:'e'+u.i})):[]}]}};
const map=M.map;M.map=function(){const q=this.c.ms;if(q&&MS[q.k]){const m=MS[q.k];this.ms={k:q.k,lvl:q.lvl??1,def:m,stage:0,st0:0,q:[],marks:[],bars:[],line:'',sub:'',clock:null,cap:m.cap,handy:m.handy,air:m.air,flare:m.flare||1,arms:m.arms||[],left:{...(m.left||{})}}}return map.call(this)};
M.init_ms=function(){const m=this.ms.def;this.supply=[m.supply||420,0];this.inc=[m.inc??4,0];this.zone=m.zone?(x,y)=>m.zone(this,x,y):(x,y)=>y>610&&y<H-12;this.tmax=900;this.stance=['def','adv'];this.spots=m.spots?m.spots(this):[]};
const mine=D.urban.init;D.urban.init=b=>{mine(b);if(!b.ms)return;const s=b.ms,m=s.def;if(m.supply)b.supply[0]=m.supply+(b.sea?b.sea.dd[0]*T.destroyer.c+b.sea.gb[0]*T.gunboat.c:0);if(m.eng!==undefined)b.eng[0]=Array.isArray(m.eng)?m.eng[s.lvl]:m.eng;b.tmax=Math.max(b.tmax,900);s.par=m.par;m.setup?.(b);b.orders=m.stars.slice(1).map((q,i)=>({k:'star'+(i+2),n:q.n,st:0}));tell(b,0)};
for(const i of[1,2])D.ORDERS['star'+(i+1)]={n:b=>b.ms.def.stars[i].n,ok:()=>false,done:b=>!!b.ms?.def.stars[i].done(b),fail:b=>!!b.ms?.def.stars[i].fail?.(b),now:b=>!!b.ms?.def.stars[i].now?.(b)};
/* stars for a battle that is over: one for the job, one for each thing done well */
D.missionStars=b=>!b.ms||b.phase!=='end'||b.win!==0?[false,false,false]:[true,...b.ms.def.stars.slice(1).map(q=>!!q.done(b))];
const tell=(b,dt)=>b.ms.def.show?.(b,dt);
const rules=M.rules;M.rules=function(dt){const s=this.ms;if(!s)return rules.call(this,dt);if(this.ty!=='ms'&&!s.def.own)rules.call(this,dt);if(this.phase!=='fight')return;
  if(s.q.length){let n=0;for(const e of s.q){if(this.t>=e.at)put(this,e.t,e.p[0],e.p[1],e.o);else s.q[n++]=e}s.q.length=n}
  s.def.tick?.(this,dt);if(this.phase!=='fight')return;tell(this,dt);
  /* nobody left who could do it */if(this.ty==='ms'&&this.tk%15===0&&this.t>6&&!ours(this).length&&!this.units.some(u=>u.s===0&&u.hp>0&&(u.jump||u.lift?.k==='rope'))&&!this.ros[0].some(u=>!u.s)){this.finish(1,s.def.out||'You have nobody left')}};
const start=M.start;M.start=function(){const go=this.phase==='deploy',out=start.call(this);if(go&&this.ms){this.ms.def.begin?.(this);if(this.ms.def.first)say(this,this.ms.def.first)}return out};
const wave=M.spawnWave;M.spawnWave=function(){wave.call(this);if(this.ms&&this.ms.def.dig&&this.wi>0)this.eng[0]+=this.ms.def.dig};
/* whom the enemy goes for, and where your own people head when told to advance */
const quarry=M.quarry;M.quarry=function(u){if(!this.ms||u.s===0)return quarry.call(this,u);const p=typeof u.prey==='function'?u.prey(this,u):u.prey;if(p&&(p.hp===undefined||p.hp>0))return p;const d=this.ms.def.prey?.(this,u);if(d)return d;if(this.ty!=='ms')return quarry.call(this,u);let b=null,m=1e9;for(const v of this.units)if(v.s===0&&live(v)&&v.t!=='civ'&&!v.lift&&(u.vs[v.ar]||0)>.1){const z=hyp(v.x-u.x,v.y-u.y);if(z<m){m=z;b=v}}return b};
const goal=M.goal;M.goal=function(s,u){if(!this.ms||this.ty!=='ms'||s)return goal.call(this,s);let b=null,m=1e9;for(const q of this.ms.marks)if(q.on&&q.st===0&&q.k!=='lz'&&q.k!=='ring'){const d=u?hyp(q.x-u.x,q.y-u.y):0;if(d<m){m=d;b=q}}return b||this.ms.lz||null};
/* nobody aims at people without weapons */
const pick=M.pick;M.pick=function(u){if(!this.ms||u.s===0)return pick.call(this,u);const L=[];for(const v of this.units)if(v.t==='civ'&&!v.down){v.down=true;L.push(v)}try{return pick.call(this,u)}finally{for(const v of L)v.down=false}};
const hurt=M.hurt;M.hurt=function(v,d,s,u){if(v.t==='civ')return;return hurt.call(this,v,d,s,u)};
/* ---------- a truck full of explosives ---------- */
function burst(b,x,y,big=1){for(const s of[0,1])b.proj.push({x,y:y-6,tx:x,ty:y,t:.02,T:.02,dm:175*big,spl:50*Math.sqrt(big),s,vs:[1.1,1,.8,0],lob:1,bomb:1});b.emit('truckbomb',{x,y})}
const breach=M.breach;M.breach=function(u){if(u.t!=='bomb')return breach.call(this,u);const k=this.core,d=[15,19,23][this.ms?.lvl??1];k.hp=Math.max(0,k.hp-d);this.emit('breach',{x:u.x,y:u.y,d});if(this.ms)this.ms.boomed=(this.ms.boomed||0)+1;u.br=1;u.hp=0;u.dead=1;u.gone=1;burst(this,u.x,u.y)};
const die=M.die;M.die=function(v,s,u){const out=die.call(this,v,s,u);if(v.t==='bomb'&&!v.burst&&this.phase==='fight'){v.burst=1;burst(this,v.x,v.y,.85)}return out};
function drive(b,u,dt){if(u.offline>b.t||u.slw>b.t&&b.tk%2)return;const p=b.quarry(u);if(!p)return;const d=hyp(p.x-u.x,p.y-u.y);if(d<30){u.burst=1;if(b.ms)b.ms.boomed=(b.ms.boomed||0)+1;b.leave(u);burst(b,u.x,u.y);if(p.w&&p.w.a)D.works.harm(b,p.w,150,1);return}b.drift(u,p.x,p.y,dt)}
const unit_=M.unit_;M.unit_=function(u,dt){if(u.t==='civ')return follow(this,u,dt);if(u.t==='bomb'&&u.mode==='hunt')return drive(this,u,dt);return unit_.call(this,u,dt)};
/* some missions allow only some weapons, and not for ever */
const lock=D.weaponLock;D.weaponLock=(b,k,s=0)=>{if(s===0&&b.ms){if(!b.ms.arms.includes(k))return'Not on this mission';if(k in b.ms.left&&b.ms.left[k]<=0)return'None left'}return lock(b,k,s)};
const ability=M.ability;M.ability=function(k,x,y,s=0){const q=this.ms;if(!q||s!==0||!D.ARSENAL[k])return ability.call(this,k,x,y,s);if(D.weaponLock(this,k))return false;const ok=ability.call(this,k,x,y,s);if(ok){if(k in q.left)q.left[k]--;const r=q.def.reload?.[k];if(r!==undefined){this.cd.strike=this.strikeTimer=r}}return ok};
/* ================= generators ================= */
D.towers.gen=(b,w,dt)=>{/* engineers next to it put it right again */for(const u of b.units)if(u.s===w.s&&live(u)&&(u.t==='sup'||foot(u)&&!u.tg)&&hyp(u.x-w.a.x,u.y-w.a.y)<52){w.hp=Math.min(w.mx,w.hp+(u.t==='sup'?15:3.5)*dt);if(u.t==='sup')break}};
/* soldiers who reach a tower or a generator put a charge on it */
const tw=D.towers.tower,sm=D.towers.sam,charge=(b,w,dt)=>{for(const u of b.units)if(u.s!==w.s&&live(u)&&foot(u)&&!u.rout&&hyp(u.x-w.a.x,u.y-w.a.y)<27)D.works.harm(b,w,48*dt,u.s)};
D.towers.tower=(b,w,dt)=>{charge(b,w,dt);if(w.hp>0)tw(b,w,dt)};D.towers.sam=(b,w,dt)=>{charge(b,w,dt);if(w.hp>0)sm(b,w,dt)};
const gn=D.towers.gen;D.towers.gen=(b,w,dt)=>{charge(b,w,dt);if(w.hp>0)gn(b,w,dt)};
const build=(b,k,s,x,y,hp)=>{const K=D.WORKS[k],w={k,s,a:{x,y},hp:hp||K.hp,mx:hp||K.hp,id:b.wid=(b.wid||0)+1,free:0};b.works.push(w);return w};
/* ================= the missions ================= */
const ring=(b,m)=>count(b,m.x,m.y,m.r,0)>0;
Object.assign(MS,{
/* ---------- hold a street with towers ---------- */
line:{n:'Tower Line',tag:'Tower defense',icon:'tower',s:'Build gun and missile towers and stop a truck column on the Neon Mile.',place:'the Neon Mile',foe:'Cinder League',
 brief:['The Cinder League is driving up the Neon Mile. Some of the trucks are bombs.','Build towers, then hold the hotel until the last wave is gone.'],tip:'Stop bomb trucks far from your own line. The blast hurts everyone near it.',first:'Trucks on the boulevard. Hold the line.',
 type:'city',ground:'strip',sky:'night',terr:'desert',hq:[.85,.84,.82],supply:330,eng:[340,290,250],dig:42,cap:18,handy:1,par:300,arms:['strike','gunship','rope','barrage'],left:{gunship:1,rope:2},team:[['inf',3],['rpg',2],['def',1],['sup',1],['med',1]],
 stars:[{n:'Stop every wave'},{n:'Keep the hotel above 60',done:b=>b.core.hp>60,fail:b=>b.core.hp<=60},{n:'Let no bomb truck through',done:b=>!b.ms.boomed,fail:b=>b.ms.boomed>0}],
 setup(b){const l=b.ms.lvl,L=[[['inf',3]],[['rec',2],['inf',2+l]],[['bomb',2],['inf',3]],[['scout',2],['swarm',1],['rec',1],['inf',2]],[['ifv',1+(l>0)],['rpg',2],['bomb',1+l],['inf',2]],[['bomb',3],['helo',1],['inf',3+l]],[['arm',1+(l>1)],['ifv',1],['bomb',2],['rpg',1],['inf',4]]];if(l>1)L.push([['jug',1],['bomb',2],['swarm',2],['inf',3]]);
  b.wv=L.map((w,i)=>w.flatMap(([t,n])=>Array(n).fill(0).map(()=>[{i:-1,t,x:i*3,h:1},t==='jug'?.5:1])));b.wi=-1;b.next=6;b.gapW=14;b.ms.lz=null},
 show(b){const s=b.ms,n=b.wv.length;s.line=b.phase==='deploy'?'Build your towers, then start':'Hold the boulevard';s.sub=b.phase==='deploy'?n+' waves are coming':`Wave ${Math.max(1,b.wi+1)} of ${n} · ${b.foes()} enemy squads left`;s.bars=[bar('Hotel',b.core.hp/b.core.mx,b.core.hp>60?'#7be0a4':b.core.hp>30?'#ffce6b':'#ff7a5c')]}},
/* ---------- bring people out of two towers ---------- */
roof:{n:'Rooftop Rescue',tag:'Hostage rescue',icon:'rope',s:'Rope onto three high-rises, free the people inside and fly them out.',place:'Crown Plaza',foe:'Grey Banner',
 brief:['Grey Banner holds people in three high-rises at Crown Plaza.','Go in by rope or through the door, clear the buildings and bring everyone to the landing zone.'],tip:'Aim a rope drop at the building itself. The squad goes in from the roof.',first:'Three buildings, six groups of people. Clock is running.',
 ground:'skyline',sky:'night',hq:[.95,1.45,1.6],supply:640,inc:5,par:230,arms:['rope','gunship'],left:{rope:4,gunship:0},reload:{rope:13},cap:8,eng:40,team:[['delta',1],['ranger',1],['fbi',1],['inf',2],['med',1],['rec',1]],
 stars:[{n:'Fly at least four groups out'},{n:'Bring all six groups home',done:b=>b.ms.saved>=6,fail:b=>(b.ms.taken||0)+(b.ms.dead||0)>0,now:b=>b.ms.saved>=6},{n:'Be gone in three minutes',done:b=>b.t<=180,fail:b=>b.t>180}],
 spots:b=>[[262,548,46]],
 setup(b){const s=b.ms,r=b.ar,L=b.houses.map((h,i)=>({h,i})).filter(({h})=>h.st==='block'&&D.rooms.opens(h)&&h[1]>70&&h[1]<430&&h[0]>70&&h[0]<450),best=f=>L.filter(f).sort((p,q)=>(q.h.tall||1)-(p.h.tall||1)||Math.abs(p.h[1]-260)-Math.abs(q.h[1]-260))[0];
  const far=(q,...z)=>z.every(p=>p&&hyp(p.h[0]-q.h[0],p.h[1]-q.h[1])>110),A=best(({h})=>h[0]<235&&h[1]>200)||L[0],B=best(q=>q.h[0]>285&&q.h[1]>200&&far(q,A))||L.find(q=>q.i!==A.i),Z=L.filter(q=>q.h[1]<215&&far(q,A,B)).sort((p,q)=>(q.h.tall||1)-(p.h.tall||1))[0]||L.find(q=>q.i!==A.i&&q.i!==B.i);s.saved=0;s.limit=[270,240,210][s.lvl];s.hosts=[A,B,Z].filter(Boolean).map(({h,i},k)=>{h[6]=h[7]=h[7]*3.2;const p=D.rooms.mid(h);put(b,'inf',p.x,p.y,{raw:1,guard:1,f:.95,set:{shelterHouse:i}});put(b,k===1?'rpg':'inf',h[0]+30,h[1]+34,{guard:1});if(k<2||s.lvl)put(b,'inf',h[0]-34,h[1]-20,{f:.9});for(let g=0;g<2;g++){const u=b.mk('civ',0,p.x,p.y,{i:-1,x:0,h:1},1);u.ls=-1;u.y=-70;u.held=i;u.mode='hold'}return mark(b,{k:'host',i,x:h[0],y:h[1],r:25,n:'People inside',icon:'people',c:'#ffd27a'})});
  s.lz=mark(b,{k:'lz',x:262,y:548,r:42,n:'Landing zone',icon:'helo',c:'#7be0a4'});put(b,'rec',262,120);if(s.lvl)put(b,'rec',432,300);put(b,'inf',262,330);if(s.lvl>1)put(b,'def',262,250)},
 tick(b,dt){const s=b.ms,r=b.ar;if(!s.loud&&(b.t>34||foes(b).some(u=>b.t-u.hit<1))){s.loud=b.t;say(b,'They know we are here. Trucks on the way.','bad');s.wave=b.t+16}
  for(const m of s.hosts){if(m.st)continue;const h=b.houses[m.i],free=()=>b.units.filter(u=>u.t==='civ'&&u.held===m.i);if(!(h[6]>0)){m.st=-1;m.on=false;for(const u of free()){u.held=undefined;b.leave(u);s.dead=(s.dead||0)+1}say(b,'The building is down. We lost them.','bad');continue}
    const us=D.rooms.who(b,m.i,0).filter(live),them=D.rooms.who(b,m.i,1).filter(live);m.v=C(m.v+(us.length&&!them.length&&!us[0].duel?dt/5:0),0,1);if(m.v>=1){m.st=1;m.on=false;let k=0;for(const u of free()){const[x,y]=stand(b,h[0]+(k++?16:-16),h[1]+32);u.held=undefined;delete u.ls;u.x=u.px=x;u.y=u.py=y;b.emit('freed',{x,y,id:u.id})}say(b,'Building clear. Bring them to the landing zone.','ok')}}
  const left=s.limit-b.t;if(left<=0&&!s.over){s.over=1;for(const u of b.units)if(u.t==='civ'&&u.held!==undefined&&u.hp>0){b.leave(u);s.dead=(s.dead||0)+1}for(const m of s.hosts)if(!m.st){m.st=-1;m.on=false}if(s.dead)say(b,'Out of time. They were moved.','bad')}
  const out=civs(b,u=>u.held===undefined),held=b.units.filter(u=>u.t==='civ'&&u.hp>0&&u.held!==undefined).length;
  if(s.ride&&(s.ride.hp<=0||s.ride.gone)){if(!s.ride.gone){s.dead=(s.dead||0)+s.ride.lift.got;say(b,'We lost the helicopter. Another one is on its way.','bad')}s.ride=null;s.rideAt=b.t+7}
  if(!s.ride&&out.length&&b.t>(s.rideAt||0)&&out.some(u=>hyp(u.x-s.lz.x,u.y-s.lz.y)<170)){s.ride=D.evacIn(b,s.lz.x,s.lz.y,{cap:2,stay:18,done:(b,L)=>{s.saved+=L.got;if(L.got)say(b,L.got>1?'Two groups are in the air.':'One group is in the air.','ok')}});say(b,'Helicopter inbound to the landing zone.')}
  if(s.loud&&b.t>s.wave){s.wave=b.t+[27,23,19][s.lvl];s.n=(s.n||0)+1;const near=()=>{const L=civs(b,u=>u.held===undefined);return L[0]||s.lz};send(b,s.n%3===2?[['rec',1],['rpg',1],['inf',1]]:[['rec',1],['inf',1+(s.n>3)]],r.pick(['n','w','e']),{prey:near})}
  const gone=(s.dead||0)+(s.taken||0);if(gone>2)return b.finish(1,'Too few of them made it out');if(!held&&!out.length&&!s.ride)return b.finish(0,s.saved>5?'Everybody is home':D.cap(D.num(s.saved))+' groups are home')},
 show(b){const s=b.ms,h=s.hosts.filter(m=>!m.st).length,o=civs(b,u=>u.held===undefined).length;s.line=b.phase==='deploy'?'Place your squads':h?h>1?'Clear the '+D.num(h)+' buildings':'Clear the last building':o?'Bring them to the landing zone':'Wait for the helicopter';s.sub=`${s.saved||0} of 6 groups out`;s.clock=h?Math.max(0,s.limit-b.t):null;s.bars=s.hosts.filter(m=>m.v>0&&!m.st).map(m=>bar('Freeing them',m.v,'#ffd27a'))}},
/* ---------- take an airfield from above ---------- */
jump:{n:'Night Jump',tag:'Airborne assault',icon:'chute',s:'Jump onto an enemy airfield, knock out its missiles and hold the tower.',place:'Kestrel Airfield',foe:'Covenant forces',
 brief:['Your paratroopers are already in the air. There is no front line, only the airfield.','Blow up both missile towers, take the control tower, then hold it until the heavy drop is down.'],tip:'Place squads anywhere before the jump. Stay clear of the missile towers until they are gone.',first:'Green light. Go, go, go.',
 ground:'airfield',sky:'night',hq:[.95,1.4,1.65],supply:640,inc:6,air:1,par:270,arms:['rope','gunship','capJet'],left:{rope:2,gunship:1},eng:60,cap:8,team:[['para',8],['med',1]],zone:()=>false,
 stars:[{n:'Hold the control tower'},{n:'Lose no more than two squads',done:b=>b.lostN[0]<=2,fail:b=>b.lostN[0]>2},{n:'Done in four minutes',done:b=>b.t<=240,fail:b=>b.t>240}],
 spots:b=>[[fx(b,104),300,30],[fx(b,430),236,30]],
 setup(b){const s=b.ms,r=b.ar,tw=b.houses.find(h=>h.st==='tower')||[300,430],near=(x,y,d)=>[C(x+r.r(-d,d),24,W-24),C(y+r.r(-d,d),24,H-24)];
  s.sam=b.spots.map(([x,y])=>{const w=build(b,'sam',1,x,y,210);put(b,'inf',x+26,y+14,{guard:1});put(b,s.lvl>1?'rpg':'inf',x-24,y-22,{guard:1,f:.9});return mark(b,{k:'kill',x,y,r:30,n:'Missile tower',icon:'sam',c:'#ff8a6b',w})});
  s.twr=mark(b,{k:'hold',x:C(tw[0],50,W-50),y:C(tw[1],60,H-90),r:52,n:'Control tower',icon:'flag',on:false});for(let i=0;i<3+(s.lvl>1);i++)put(b,i===2?'def':'inf',...near(s.twr.x,s.twr.y,44),{guard:1});put(b,'rec',262,180);put(b,'rec',262,600);if(s.lvl)put(b,'rpg',...near(s.twr.x,s.twr.y-60,30),{guard:1})},
 tick(b,dt){const s=b.ms,r=b.ar;
  if(s.stage===0){for(const m of s.sam)if(!m.st&&!(m.w.hp>0)){m.st=1;m.on=false;say(b,s.sam.every(q=>q.st)?'Both missile towers are down.':'One missile tower down. One to go.','ok')}if(s.sam.every(m=>m.st)){s.twr.on=true;stage(b,1,'Skies are clear. Take the control tower.','ok')}}
  if(s.stage<2&&s.twr.on&&hold(b,s.twr,11,dt,{slip:.25})){s.twr.v=0;s.held=0;s.next=b.t+6;s.heavy=b.t+12;stage(b,2,'The tower is ours. Heavy drop in one minute. Hold it.','ok')}
  if(s.stage===2){const T0=[66,78,90][s.lvl],a=count(b,s.twr.x,s.twr.y,s.twr.r+14,0),e=count(b,s.twr.x,s.twr.y,s.twr.r,1);s.held=C(s.held+(a?dt:e?-dt*1.6:0),0,T0);s.twr.v=s.held/T0;s.twr.busy=a&&e;
    if(b.t>s.next){s.next=b.t+[16,14,12.5][s.lvl];s.n=(s.n||0)+1;send(b,s.n%3===0?[['ifv',1],['inf',2]]:s.n%3===1?[['rec',1],['inf',2]]:[['inf',2],['rpg',1],['arm',+(s.n>4)]],r.pick(['n','n','w','e']),{prey:s.twr})}
    if(b.t>s.heavy&&(s.hd||0)<3){s.heavy=b.t+19;s.hd=(s.hd||0)+1;const t=['ifv','walker','arm'][s.hd-1],[x,y]=stand(b,s.twr.x+r.r(-50,50),s.twr.y+r.r(50,92),T[t].k),u=b.mk(t,0,x,y,{i:-1,x:20,h:1},1);D.jumpIn(b,u,x,y);b.supply[0]+=70;say(b,s.hd>2?'A tank is under the canopy.':'Vehicle under the canopy.','ok')}
    if(s.held>=T0)return b.finish(0,'The airfield is yours')}
  if(b.t>480)return b.finish(1,'Their column reached the airfield first')},
 prey:(b,u)=>b.ms.stage===2?b.ms.twr:null,
 show(b){const s=b.ms,k=s.sam.filter(m=>!m.st).length,T0=[66,78,90][s.lvl];s.line=b.phase==='deploy'?'Tap where each squad should land':s.stage===0?'Blow up the missile towers':s.stage===1?'Take the control tower':'Hold the control tower';s.sub=b.phase==='deploy'?'You can land anywhere that is not guarded':s.stage===0?k+(k>1?' towers left':' tower left'):s.stage===1?'Clear the ring and stay in it':'Heavy drop: '+(s.hd||0)+' of 3 vehicles down';s.clock=s.stage===2?Math.max(0,T0-s.held):null;s.bars=s.stage===0?s.sam.filter(m=>!m.st).map(m=>bar('Missile tower',m.w.hp/m.w.mx,'#ff8a6b')):s.stage===1?[bar('Control tower',s.twr.v)]:[bar('Held',s.twr.v,'#7be0a4')]}},
/* ---------- mark a mountain ---------- */
moab:{n:'Mother of All Bombs',tag:'Strike',icon:'moab',s:'Keep a laser on the gate of a mountain base until the big one comes down.',place:'Karak Stronghold',foe:'Hollow Crown',
 brief:['Hollow Crown sits under the mountain, and more of them come out of the gate every minute.','Get a squad into the marker ring, keep the laser on the gate, then get out of the blast.'],tip:'Any soldier in the ring holds the laser. Enemies in the ring slow it down.',first:'Eyes on the gate. Get a squad to the marker.',
 ground:'caves',sky:'clear',hour:'golden',terr:'desert',hq:[.75,1.05,1.12],supply:760,inc:5,par:260,arms:['strike','barrage','lance'],eng:60,cap:8,team:[['ranger',2],['inf',3],['para',1],['rpg',1],['arm',1],['rec',1],['med',1]],
 stars:[{n:'Destroy the gate'},{n:'Nobody of yours in the blast',done:b=>!b.ms.caught,fail:b=>b.ms.caught>0},{n:'Done in three and a half minutes',done:b=>b.t<=210,fail:b=>b.t>210}],
 spots:b=>[[fx(b,350),326,38],[262,196,30]],
 setup(b){const s=b.ms,r=b.ar,X=x=>fx(b,x);s.gate={x:262,y:150};s.pt=mark(b,{k:'laser',x:X(350),y:326,r:42,n:'Hold the laser here',icon:'target'});s.zone=mark(b,{k:'ring',x:262,y:150,r:D.MOAB,n:'Blast radius',c:'#ff6a3c',on:false});s.end=mark(b,{k:'hold',x:262,y:204,r:44,n:'The gate',icon:'flag',on:false});
  for(const[x,y,t]of[[150,262,'inf'],[376,262,'inf'],[262,306,'inf'],[300,232,'def'],[344,372,'inf'],[182,388,'rec']])put(b,t,X(x),y,{guard:t!=='rec'});if(s.lvl)put(b,'rpg',X(330),280,{guard:1});if(s.lvl>1)put(b,'arm',X(200),240);for(const[x,y]of[[300,286],[214,290]].slice(0,1+s.lvl)){const[a,c]=stand(b,X(x),y);build(b,'nest',1,a,c);put(b,'inf',a,c-14,{guard:1,f:.85})}},
 tick(b,dt){const s=b.ms,r=b.ar,X=x=>fx(b,x);
  if(s.stage===0){if(b.t>(s.next??12)){s.next=b.t+[18,15,13][s.lvl];s.n=(s.n||0)+1;send(b,s.n%4===3?[['rec',1],['inf',1]]:[['inf',1+(s.n%2)]],[262+r.r(-10,10),158]);if(s.n%2===0)send(b,[['inf',1]],[X(r.chance(.5)?122:404),176])}
    if(hold(b,s.pt,[26,32,38][s.lvl],dt,{slip:.1})){s.pt.st=1;s.pt.on=false;s.zone.on=true;D.dropMoab(b,s.gate.x,s.gate.y,0,{rel:b.t+8.3,due:b.t+12,done(){s.caught=s.near||0;s.zone.on=false;s.end.on=true;s.next=b.t+7;s.late=0;for(const u of foes(b))if(u.mode==='hold'&&!u.guard)u.mode='hunt';stage(b,2,'Direct hit. Move up and confirm.','ok')}});stage(b,1,'Target locked. Bomb away. Get out of the ring!','bad')}}
  if(s.stage===1){s.near=ours(b,u=>hyp(u.x-s.gate.x,u.y-s.gate.y)<D.MOAB).length;s.zone.v=C((b.t-s.st0)/12,0,1)}
  if(s.stage===2){if(b.t>s.next&&s.late<[2,3,4][s.lvl]){s.late++;s.next=b.t+13;send(b,s.late===2?[['ifv',1],['inf',1]]:[['inf',2],['rpg',1]],[X(s.late%2?112:412),182])}if(hold(b,s.end,9,dt,{slip:.2}))return b.finish(0,'The mountain is closed for good')}
  if(b.t>460)return b.finish(1,'They got away through the tunnels')},
 show(b){const s=b.ms,T0=12;s.line=b.phase==='deploy'?'Place your squads':['Keep the laser on the gate','Get out of the blast','Confirm the hit at the gate'][s.stage];s.sub=b.phase==='deploy'?'The gate is at the far end':s.stage===0?(s.pt.busy?'The ring is contested':s.pt.men?'Laser on target':'Get a squad into the ring'):s.stage===1?(s.near?s.near+(s.near>1?' squads are':' squad is')+' still too close':'Everybody is clear'):'Clear the ring and stay in it';s.clock=s.stage===1?Math.max(0,s.st0+T0-b.t):null;s.bars=s.stage===0?[bar('Target lock',s.pt.v)]:s.stage===2?[bar('The gate',s.end.v,'#7be0a4')]:[]}},
/* ---------- one of these containers is not full of shoes ---------- */
harbor:{n:'Harbor 9',tag:'Bomb hunt',icon:'search',s:'Five containers, one bomb, and the clock is running. Find it and disarm it.',place:'Harbor 9',foe:'Hollow Crown',
 brief:['A bomb came in with the evening ship. It is in one of five containers, and the clock is running.','Search them, hold the ground around the right one, and disarm it.'],tip:'Agents and special forces search twice as fast. Some containers are traps.',first:'Five containers. Start searching.',
 ground:'port',sky:'night',storm:1,hq:[.9,1.3,1.42],supply:700,inc:5,par:200,arms:['rope','gunship'],left:{rope:2,gunship:1},eng:40,cap:8,team:[['fbi',2],['seal',1],['inf',3],['rec',1],['med',1],['ifv',1]],
 stars:[{n:'Disarm the bomb'},{n:'Find it with a minute to spare',done:b=>b.ms.spare>=60,fail:b=>!b.ms.spare&&b.ms.limit-b.t<60,now:b=>b.ms.spare>=60},{n:'Lose no more than one squad',done:b=>b.lostN[0]<=1,fail:b=>b.lostN[0]>1}],
 spots:b=>[[186,118],[262,226],[392,250],[346,372],[186,392]].map(([x,y])=>[fx(b,x),y,30]),
 setup(b){const s=b.ms,r=b.ar;s.limit=[250,220,190][s.lvl];s.real=r.i(0,3);const what=r.shuffle(['trap','trap','intel','empty']);s.box=b.spots.map(([x,y],i)=>mark(b,{k:'find',x,y,r:33,n:'Container '+(i+1),icon:'search',c:'#ffd27a',real:i===s.real,what:i===s.real?'bomb':what.pop()}));
  s.box.forEach((m,i)=>{put(b,i%2?'inf':r.pick(['inf','rpg']),m.x+26,m.y-16,{guard:1,f:.92});if(i%2===0&&s.lvl)put(b,'inf',m.x-28,m.y+6,{guard:1,f:.85})});put(b,'rec',fx(b,300),150);put(b,'rec',fx(b,452),420);if(s.lvl>1)put(b,'ifv',fx(b,300),300)},
 tick(b,dt){const s=b.ms,r=b.ar,quick=new Set(['fbi','cia','seal','delta','ranger','pathfinder','para']);
  if(s.stage===0){for(const m of s.box){if(m.st)continue;const L=b.units.filter(u=>u.s===0&&live(u)&&soldier(u)&&foot(u)&&!u.rout&&hyp(u.x-m.x,u.y-m.y)<m.r);if(L.length){const e=count(b,m.x,m.y,m.r,1);m.v=C(m.v+(e?0:dt/10*(L.some(u=>quick.has(u.t))?2:1)),0,1)}if(m.v<1)continue;m.st=m.real?0:1;
      if(m.real){s.hit=m;m.n='The bomb';m.icon='bomb';m.c='#ff6a3c';m.v=0;m.k='disarm';s.spare=s.limit-b.t;for(const q of s.box)if(q!==m){q.on=false;q.st=q.st||1}for(const u of foes(b)){u.guard=0;u.mode='hunt'}s.next=b.t+4;stage(b,1,'This is it. Keep them off while we disarm it.','bad');break}
      m.on=false;if(m.what==='trap'){say(b,'Trap! They were waiting.','bad');send(b,[['inf',2]],stand(b,m.x+r.pick([-52,52]),m.y+r.r(-30,30)),{gap:.3});b.emit('trap',{x:m.x,y:m.y})}
      else if(m.what==='intel'){const q=r.shuffle(s.box.filter(z=>!z.st&&!z.real))[0];if(q){q.st=1;q.on=false;say(b,`Papers. They rule out ${q.n.toLowerCase()}.`,'ok')}else say(b,'Papers, but nothing we did not know.')}else say(b,'Nothing here. Next one.')}}
  if(s.stage===1){const m=s.hit,ok=hold(b,m,[24,28,32][s.lvl],dt,{slip:.1,er:56,who:foot});if(b.t>s.next){s.next=b.t+[16,14,12][s.lvl];s.n=(s.n||0)+1;send(b,s.n%2?[['inf',2],['rec',1]]:[['inf',1],['rpg',1],['ifv',+(s.lvl>0)]],r.pick(['n','e','w','s']),{prey:m})}if(ok){m.st=1;return b.finish(0,'The bomb is cold')}}
  if(b.t>=s.limit){const m=s.hit||s.box[s.real];b.emit('bigboom',{x:m.x,y:m.y});for(const u of b.units.slice())if(u.hp>0&&!(u.ls<0)&&hyp(u.x-m.x,u.y-m.y)<170)b.hurt(u,600,1,null);return b.finish(1,'The bomb went off')}
  const left=s.limit-b.t;for(const q of[60,30,10])if(left<=q&&!(s.told<=q)){s.told=q;say(b,q+' seconds.','bad')}},
 prey:(b,u)=>b.ms.hit||null,
 show(b){const s=b.ms,n=s.box.filter(m=>!m.st).length;s.line=b.phase==='deploy'?'Place your squads':s.stage?'Hold the ring and disarm the bomb':'Find the bomb';s.sub=b.phase==='deploy'?'Five containers to search':s.stage?(s.hit.busy?'They are too close to work':s.hit.men?'Disarming':'Get a squad into the ring'):n+(n>1?' containers left':' container left');s.clock=Math.max(0,s.limit-b.t);s.bars=s.stage?[bar('Disarmed',s.hit.v,'#7be0a4')]:s.box.filter(m=>m.v>0&&!m.st).map(m=>bar(m.n,m.v,'#ffd27a'))}},
/* ---------- keep the lights on ---------- */
blackout:{n:'Blackout',tag:'Terror defense',icon:'energy',s:'Keep three generators running while they come from every side in the dark.',place:'Northgate Power',foe:'Grey Banner',
 brief:['Grey Banner wants the whole region dark. Three emergency generators keep the grid alive.','Build towers, use flares, and keep at least one generator running until dawn.'],tip:'Every generator you lose puts out part of the lights. Support trucks repair them.',first:'They are in the dark out there. Light it up.',
 ground:'plant',sky:'night',hq:[1.2,1.4,1.4],supply:420,inc:5.5,eng:[250,210,180],dig:0,cap:15,handy:1,flare:.55,par:260,arms:['gunship','strike','barrage'],left:{gunship:1},team:[['inf',3],['def',1],['sup',1],['rpg',1],['marine',1],['med',1],['rec',1]],zone:(b,x,y)=>y>330&&y<H-12,
 stars:[{n:'Keep a generator running'},{n:'Save two generators',done:b=>b.ms.gen.filter(m=>m.w.hp>0).length>=2,fail:b=>b.ms.gen.filter(m=>m.w.hp>0).length<2},{n:'Save all three',done:b=>b.ms.gen.every(m=>m.w.hp>0),fail:b=>b.ms.gen.some(m=>!(m.w.hp>0))}],
 spots:b=>[[fx(b,88),474,32],[fx(b,318),600,32],[fx(b,456),494,32]],
 setup(b){const s=b.ms;s.gen=b.spots.map(([x,y],i)=>mark(b,{k:'gen',x,y,r:34,n:'Generator '+'ABC'[i],icon:'energy',c:'#ffe08a',w:build(b,'gen',0,x,y,[760,640,560][s.lvl])}));s.dark=0;s.wn=0;s.of=[6,7,8][s.lvl];s.next=7},
 tick(b,dt){const s=b.ms,r=b.ar,G=s.gen.filter(m=>m.w.hp>0);for(const m of s.gen)if(!m.st&&!(m.w.hp>0)){m.st=-1;m.on=false;s.dark++;b.emit('blackout',{x:m.x,y:m.y,n:s.dark});say(b,`${m.n} is down.${G.length?' '+G.length+(G.length>1?' are':' is')+' still running.':''}`,'bad')}
  if(!G.length)return b.finish(1,'The whole region went dark');
  if(s.wn<s.of&&b.t>s.next){s.wn++;s.next=b.t+[31,29,27][s.lvl];const w=s.wn,l=s.lvl,side=w%2?['n',r.pick(['w','e'])]:[r.pick(['w','e']),'n'];b.emit('wave',{n:w,of:s.of,big:w===s.of});
    const A=[[['inf',2]],[['inf',2],['rec',1]],[['inf',2],['rpg',1]],[['bomb',1],['inf',2]],[['ifv',1],['inf',2]],[['inf',3],['bomb',1+(l>0)]],[['arm',1],['inf',2]],[['ifv',2],['inf',3]]][Math.min(7,w-1)],B=w<2?[]:w<4?[['inf',1+(w>2)]]:w<6?[['inf',1],['scout',2]]:[['inf',2],['swarm',1]];send(b,A,side[0]);if(B.length)send(b,B,side[1],{wait:3})}
  if(s.wn>=s.of&&!s.q.length&&!foes(b).length)return b.finish(0,G.length>2?'All three generators are running':'The lights stay on')},
 prey(b,u){if(u.aim?.w.hp>0)return u.aim;let best=null,m=1e9;for(const q of b.ms.gen)if(q.w.hp>0){const d=hyp(q.x-u.x,q.y-u.y)+(u.id*37%3===b.ms.gen.indexOf(q)?-90:0);if(d<m){m=d;best=q}}return u.aim=best},
 show(b){const s=b.ms,G=s.gen.filter(m=>m.w.hp>0).length;s.line=b.phase==='deploy'?'Build towers around the generators':'Keep the generators running';s.sub=b.phase==='deploy'?'They will come from three sides':`Wave ${Math.max(1,s.wn)} of ${s.of} · ${foes(b).length+s.q.length} enemy squads`;s.bars=s.gen.map((m,i)=>bar('ABC'[i],m.w.hp/m.w.mx,m.w.hp>m.w.mx*.5?'#ffe08a':'#ff8a5c'));s.clock=null}},
/* ---------- one car matters ---------- */
motorcade:{n:'Motorcade',tag:'Convoy escort',icon:'car',s:'Bring a guest through the high-rise district alive. They know the route.',place:'Meridian Heights',foe:'Cinder League',
 brief:['A peace envoy has to cross Meridian Heights, and somebody sold the route.','Escort four cars up the avenue. The second one carries the envoy.'],tip:'Rocket squads wait on the roofs along the avenue. Clear them before the cars get there.',first:'Motorcade is rolling. Eyes up.',
 type:'conv',own:1,ground:'skyline',sky:'clear',hour:'golden',hq:[.7,.8,.65],supply:640,inc:5,eng:60,cap:8,par:150,arms:['rope','strike','gunship'],left:{rope:3,gunship:1},reload:{rope:20},team:[['rec',2],['inf',2],['ifv',1],['rpg',1],['helo',1],['def',1],['ranger',1]],
 stars:[{n:'Bring the envoy through'},{n:'Lose no car',done:b=>!b.lostT,fail:b=>b.lostT>0},{n:'Let no bomb truck reach the cars',done:b=>!b.ms.boomed,fail:b=>b.ms.boomed>0}],
 setup(b){const s=b.ms,l=s.lvl,K=b.units.filter(u=>u.t==='trk').sort((p,q)=>q.ls-p.ls);b.units=b.units.filter(u=>!K.slice(4).includes(u));b.trucks=4;b.need=1;s.vip=K[1];s.vip.vip=1;K.slice(0,4).forEach((u,i)=>{u.ls=-20-i*40;u.car=1;u.mx=u.hp=u.hp*(i===1?[1.5,1.25,1.05][l]:.9);u.sp*=.96});
  const L=b.houses.map((h,i)=>({h,i})).filter(({h})=>h.st==='block'&&D.rooms.opens(h)&&Math.abs(h[0]-262)<70&&h[1]>110&&h[1]<640),N=3+l,P=[];for(let k=0;k<N;k++){const y=150+k*(430/Math.max(1,N-1)),q=L.filter(z=>!P.includes(z)).sort((p,z)=>Math.abs(p.h[1]-y)-Math.abs(z.h[1]-y))[0];if(q)P.push(q)}for(const{h,i}of P){const p=D.rooms.mid(h);put(b,b.ar.chance(.6)?'rpg':'inf',p.x,p.y,{raw:1,guard:1,f:.85,set:{shelterHouse:i}})}
  b.wv=[[['inf',2],['rec',1]],[['bomb',1],['inf',2]],[['rec',2],['rpg',1]],[['bomb',1+(l>0)],['ifv',+(l>0)],['inf',2]],[['inf',2],['bomb',1]]].map(w=>w.flatMap(([t,n])=>Array(n).fill(0).map(()=>[{i:-1,t,x:8,h:1},1])));b.wi=-1;b.next=5;b.gapW=12},
 tick(b,dt){const s=b.ms,v=s.vip;if(v.gone)return b.finish(0,b.lostT?'The envoy made it':'The whole motorcade made it');if(v.hp<=0)return b.finish(1,'The envoy is dead');if(v.hp<v.mx*.4&&!s.told){s.told=1;say(b,'The envoy\'s car is taking hits!','bad')}},
 prey:(b,u)=>u.t==='bomb'?(b.ms.vip.hp>0&&b.ms.vip.ls>20?b.ms.vip:b.units.find(v=>v.t==='trk'&&v.hp>0&&v.ls>20)||b.ms.vip):null,
 show(b){const s=b.ms,v=s.vip,L=b.lanes[0].L;s.line=b.phase==='deploy'?'Cover the avenue':'Protect the envoy\'s car';s.sub=b.phase==='deploy'?'The cars drive up from the bottom':`${b.arr} through · ${b.lostT} lost`;s.bars=[bar('Envoy',v.hp/v.mx,v.hp>v.mx*.5?'#7be0a4':'#ff8a5c'),bar('Route',Math.max(0,v.ls)/L,'#8fe9ff')]}},
/* ---------- everybody out ---------- */
last:{n:'Last Helicopter',tag:'Evacuation',icon:'helo',s:'Hold a walled base while the last flights take everyone out.',place:'Camp Ironwood',foe:'Hollow Crown',
 brief:['Camp Ironwood is surrounded and will not last the night. Five groups of people are still inside.','Keep the landing pad open. When the people are out, get your own squads on the last flight.'],tip:'Helicopters are hit hard when enemies stand near the pad. Keep the ring clear.',first:'First helicopter in fifteen seconds. Hold the gates.',
 ground:'compound',sky:'dust',terr:'desert',hq:[.85,1.6,1.7],supply:600,inc:5,eng:[220,180,150],cap:14,handy:1,par:230,arms:['strike','gunship','barrage'],left:{gunship:1},team:[['inf',4],['def',1],['rpg',1],['marine',1],['sup',1],['med',1],['ranger',1]],zone:(b,x,y)=>x>96&&x<424&&y>290&&y<556,out:'The base was overrun',
 stars:[{n:'Fly out three groups and get on the last flight'},{n:'Fly out all five groups',done:b=>b.ms.saved>=5,fail:b=>(b.ms.dead||0)+(b.ms.taken||0)>0,now:b=>b.ms.saved>=5},{n:'Three squads on the last flight',done:b=>b.ms.boarded>=3}],
 spots:b=>[[fx(b,338),424,44]],
 setup(b){const s=b.ms,[x,y]=b.spots[0];s.saved=0;s.pad=s.lz=mark(b,{k:'lz',x,y,r:44,n:'Landing pad',icon:'helo',c:'#7be0a4'});for(let i=0;i<5;i++)civ(b,fx(b,168+i*13),404+(i%2)*26,{stay:1e9});s.rideAt=15;s.next=9;s.gap=[21,18,15.5][s.lvl]},
 tick(b,dt){const s=b.ms,r=b.ar,P=s.pad,L=civs(b);
  if(s.ride&&(s.ride.hp<=0||s.ride.gone)){if(!s.ride.gone){const k=s.ride.lift.got;if(!s.final)s.dead=(s.dead||0)+k;say(b,'Helicopter down. Another one is turning around.','bad');s.lostH=(s.lostH||0)+1}s.ride=null;s.rideAt=b.t+(s.final?10:s.lvl>1?19:17)}
  if(!s.ride&&b.t>s.rideAt){if(L.length){s.ride=D.evacIn(b,P.x,P.y,{cap:s.lvl>1?1:L.length>3?2:1,stay:15,hp:[720,600,520][s.lvl],done:(b,z)=>{s.saved+=z.got}});say(b,'Helicopter coming in.')}
    else{if(!s.final){s.final=1;s.fin=b.t;stage(b,1,'Everyone is out. Get your squads to the pad.','ok')}s.ride=D.evacIn(b,P.x,P.y,{cap:4,stay:20,hp:[820,700,600][s.lvl],take:u=>soldier(u)&&foot(u)&&!u.rout,done:(b,z)=>{s.boarded=z.got;if(z.got)b.finish(0,s.saved>4?'Nobody was left behind':'The last helicopter is away');else{s.ride=null;s.rideAt=b.t+8}}})}}
  if(b.t>s.next){s.n=(s.n||0)+1;s.next=b.t+s.gap*(s.final?.7:1);const A=[[['inf',2]],[['rec',1],['inf',1]],[['inf',2],['rpg',1]],[['ifv',1],['inf',1]],[['inf',3]],[['bomb',1],['inf',2]],[['arm',+(s.lvl>0)],['rec',1],['inf',2]]][Math.min(6,(s.n-1)%8)],k=r.pick(['n','w','e','s','n']);send(b,A,k,{prey:P});if(s.n>3&&s.n%2)send(b,[['inf',1+(s.n>7)]],r.pick(['n','w','e','s']),{prey:P,wait:2})}
  const gone=(s.dead||0)+(s.taken||0);if(gone>2)return b.finish(1,'Too many were left behind');if(!ours(b).length&&b.t>8&&!s.ride?.lift.got)return b.finish(1,'The base was overrun')},
 show(b){const s=b.ms,h=s.ride?.lift,w={in:'Helicopter on approach',down:'Helicopter landing',load:'Loading',up:'Lifting off',out:'On its way home'};s.line=b.phase==='deploy'?'Guard the gates and the pad':s.final?'Get your squads to the pad':'Hold the base and the landing pad';s.sub=b.phase==='deploy'?'Five groups of people are waiting':`${s.saved||0} of 5 groups out`+(h?' · '+w[h.st]:'');s.clock=b.phase==='fight'&&!s.ride?Math.max(0,s.rideAt-b.t):null;s.bars=h?[bar('Helicopter',s.ride.hp/s.ride.mx,'#7be0a4')]:[]}}
,
/* ---------- over the water, under fire ---------- */
tide:{n:'First Wave',tag:'Sea invasion',icon:'landcraft',s:'Cross open water at night, take the beach and fight your way to the headquarters.',place:'Anvil Point',foe:'Covenant forces',
 brief:['Everyone starts on the water. The beach is wired, and two coastal guns cover it.','Put smoke and naval guns on the beach, get ashore, then take all three lines.'],tip:'Hit the coastal guns first. They sink boats but cannot touch anyone on land.',first:'First wave, go. Keep the boats moving.',
 type:'conq',landing:{s:0,dd:[1,0],gb:[2,1]},ground:'landing',sky:'night',hq:[.6,.74,.46],supply:0,eng:60,par:280,arms:['naval','strike','rope','gunship'],left:{rope:2,gunship:1,strike:3},team:[['inf',2],['marine',2],['seal',1],['ranger',1],['arm',1],['rpg',1],['med',1],['helo',1]],
 enemy:[[['inf',6],['def',1],['rpg',1],['rec',1]],[['inf',7],['def',2],['rpg',2],['arm',1],['rec',1]],[['inf',8],['def',2],['rpg',2],['arm',2],['art',1]]],
 res:[3,5,7],pace:.03,
 stars:[{n:'Take all three lines'},{n:'Lose no more than two boats',done:b=>(b.stats[0].boats||0)<=2,fail:b=>(b.stats[0].boats||0)>2},{n:'Keep the destroyer afloat',done:b=>!b.sea.lost[0].destroyer,fail:b=>!!b.sea.lost[0].destroyer}],
 setup(b){b.ms.pts=b.posts.map((p,i)=>mark(b,{k:'hold',x:p.x,y:p.y,r:60,n:['The beach','The town','Headquarters'][i],icon:'flag',on:i===0}))},
 tick(b){const s=b.ms;s.pts.forEach((m,i)=>{m.v=C((b.posts[i].v+1)/2,0,1);if(!m.st&&b.sec>i){m.st=1;m.on=false;if(s.pts[i+1]){s.pts[i+1].on=true;stage(b,i+1,['The beach is ours. Push into the town.','Town taken. The headquarters is next.'][i],'ok')}}});const n=b.works.filter(w=>w.k==='coast'&&w.s===1&&w.hp>0).length;if(s.guns&&n<s.guns)say(b,n?'One coastal gun is out.':'The coastal guns are silent.','ok');s.guns=n},
 show(b){const s=b.ms,i=Math.min(b.sec,2),n=b.works.filter(w=>w.k==='coast'&&w.s===1&&w.hp>0).length;s.line=b.phase==='deploy'?'Put your squads in the boats':['Take the beach','Take the town','Take the headquarters'][i];s.sub=b.phase==='deploy'?'Place everyone on the water':i===0?(n?n+(n>1?' coastal guns':' coastal gun')+' still firing':'The guns are silent')+` · ${b.units.filter(u=>u.boat&&u.hp>0&&u.s===0).length} boats on the way`:`${foes(b).length} enemy squads left`;s.clock=b.phase==='fight'?Math.max(0,b.left):null;s.bars=[bar(s.pts[i].n,s.pts[i].v,'#8fe9ff')]}},
/* ---------- and the other way round ---------- */
shore:{n:'Hold the Shore',tag:'Beach defense',icon:'coastgun',s:'Coastal guns, towers and wire against wave after wave of landing craft.',place:'Gannet Cove',foe:'Covenant forces',
 brief:['A landing force is coming in with the morning tide, with a destroyer behind it.','Build coastal guns and towers, sink what you can on the water and stop the rest on the beach.'],tip:'Coastal guns only hit what is afloat. Put gun towers behind them for the ones who get ashore.',first:'Landing craft on the horizon. Guns ready.',
 type:'city',landing:{s:1,dd:[0,1],gb:[1,2]},ground:'landing',sky:'clear',hour:'morning',hq:[.85,1.35,1.3],supply:360,eng:[330,280,240],dig:40,cap:18,handy:1,par:300,arms:['strike','sweepJet','barrage','gunship'],left:{gunship:1},team:[['inf',3],['rpg',2],['marine',1],['def',1],['sup',1],['med',1]],
 stars:[{n:'Stop the landing'},{n:'Keep the town above 60',done:b=>b.core.hp>60,fail:b=>b.core.hp<=60},{n:'Sink six boats',done:b=>(b.stats[1].boats||0)>=6,now:b=>(b.stats[1].boats||0)>=6}],
 setup(b){const l=b.ms.lvl,L=[[['inf',3]],[['marine',2],['inf',2+(l>0)]],[['rec',1],['inf',2],['rpg',1]],[['ifv',1],['marine',2],['helo',1]],[['arm',1],['inf',3],['swarm',1]],[['marine',3],['ifv',1+(l>0)],['rpg',1]],[['arm',1+(l>1)],['inf',3+l],['marine',2]]];if(l>1)L.push([['arm',2],['ifv',2],['inf',4]]);b.wv=L.map((w,i)=>w.flatMap(([t,n])=>Array(n).fill(0).map(()=>[{i:-1,t,x:i*3,h:1},1])));b.wi=-1;b.next=7;b.gapW=16},
 show(b){const s=b.ms,n=b.wv.length;s.line=b.phase==='deploy'?'Build your guns, then start':'Stop the landing';s.sub=b.phase==='deploy'?n+' waves are coming over the water':`Wave ${Math.max(1,b.wi+1)} of ${n} · ${b.units.filter(u=>u.s===1&&u.boat&&u.hp>0).length} boats on the water`;s.bars=[bar('Town',b.core.hp/b.core.mx,b.core.hp>60?'#7be0a4':b.core.hp>30?'#ffce6b':'#ff7a5c')]}}
});
D.MISSION_ORDER=['line','roof','jump','tide','harbor','blackout','moab','shore','motorcade','last'];
})(globalThis.D=globalThis.D||{});
