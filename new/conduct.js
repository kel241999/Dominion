/* ==== conduct.js ==== How troops behave under fire: what they can see, how well they shoot, when they get pinned,
   where armor is thin, and how vehicles move. Runs on the battle clock and its own dice, no drawing. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,G=20,GX=26,GY=41,hyp=Math.hypot,M=D.Battle.prototype,TAU=Math.PI*2;
const foot=u=>u.ar===0&&u.k!=='air',veh=u=>(u.k==='trk'||u.k==='whl')&&u.t!=='trk',wrap=a=>Math.abs((a+Math.PI*3)%TAU-Math.PI);
/* suppression: above PRESS people keep their heads down, above PIN they are on the ground */
const PRESS=36,PIN=70;D.PRESS=PRESS;D.PIN=PIN;
D.pinned=u=>foot(u)&&(u.sup||0)>PIN;D.pressed=u=>foot(u)&&(u.sup||0)>PRESS;
/* ---------- line of sight ---------- */
function veil(b){const g=b.g,L=b.terra,t=b.tall=new Uint8Array(g.length);if(!L)return t;for(let i=0;i<g.length;i++)if(g[i]===7){const x=(i%GX)*G+10,y=Math.floor(i/GX)*G+10;if(L.rock.some(q=>D.groundOval(q,x,y)<1.3)||L.blocks.some(q=>Math.abs(q.x-x)<q.w/2+q.h/2&&Math.abs(q.y-y)<q.w/2+q.h/2))t[i]=1}return t}
D.sight=function(b,x0,y0,x1,y1){
  const dx=x1-x0,dy=y1-y0,d=hyp(dx,dy);if(d<36)return true;const g=b.g,t=b.tall||veil(b),n=Math.ceil(d/10),at=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1),high=g[at(x0,y0)]===2;let wood=0,roofs=0;
  for(let i=1;i<n;i++){const s=i/n*d;if(s<17||d-s<19)continue;const j=at(x0+dx*i/n,y0+dy*i/n),v=g[j];if(t[j])return false;if(v===4&&++roofs>(high?2:0))return false;if(v===1&&(wood+=.5)>(high?5:2.6))return false}
  return true};
/* a marked enemy: everyone who can see and hurt it shoots at it first */
M.focusOn=function(v,s=0){if(!v||v.hp<=0||v.s===s)return false;const F=this.focus=this.focus||[null,null];if(F[s]===v){F[s]=null;return false}F[s]=v;for(const u of this.units)if(u.s===s)u.think=0;return true};
D.focusOf=(b,s=0)=>{const v=b.focus?.[s];return v&&v.hp>0&&!v.gone&&!v.down?v:null};
// Cover is a tile state. Firing briefly reveals concealed formations.
D.fieldCover=function(b,u){
 if(u.k==='air'||u.down||u.mv>=b.t-.5)return '';
 const tile=b.cell(u.x,u.y);
 if(u.ar===2&&tile===2)return 'Hull-down';
 if(!foot(u))return '';
 if(tile===2)return 'Crest cover';
 if(tile===4||tile===8)return 'Tight cover';
 return '';
};
function concealed(b,u,v){
 if(u.arc||u.k==='air'||v.mk>0||Math.hypot(u.x-v.x,u.y-v.y)<78)return false;
 return D.fieldCover(b,v)==='Crest cover'&&!(v.fl>=b.t-2);
}
const pick=M.pick;M.pick=function(u){
  const F=this.focus&&D.focusOf(this,u.s);if(F&&!concealed(this,u,F)&&u.vs[F.ar]>.24&&!(u.roof&&F.ar===3)&&F.y>-4&&F.y<H+4&&!(F.ls<0)){const d=hyp(F.x-u.x,F.y-u.y);if(d<u.rg*(this.cell(u.x,u.y)===2&&u.k!=='air'?1.14:1)&&d>=(u.mn||0)&&(u.arc||u.k==='air'||F.ar===3||D.sight(this,u.x,u.y,F.x,F.y)))return F}
  if(u.arc||u.k==='air')return pick.call(this,u);
  let b=null,m=1e9;const K=this.sky,on=this.cell(u.x,u.y),rg=u.rg*(on===2?1.14:on===4&&u.ar===0?1.1:1)*(u.t==='rec'||u.t==='seal'||u.t==='pathfinder'?1:K==='night'||K==='fog'?.88:K==='dust'?.9:1);
  for(const v of this.units){if(v.s===u.s||v.hp<=0||v.ls<0||v.down)continue;const e=u.roof&&v.ar===3?0:u.vs[v.ar];if(!e||v.y<-4||v.y>H+4)continue;const dx=v.x-u.x,dy=v.y-u.y,d2=dx*dx+dy*dy;if(d2>rg*rg)continue;
    const inC=v.ar!==3&&this.cell(v.x,v.y)===4,siege=inC&&D.urban?.heavy(u)&&D.urban.houseAt(this,u.x,u.y)!==D.urban.houseAt(this,v.x,v.y);
    const z=Math.sqrt(d2)-e*46+(inC?(siege?-58:15):0)-(v.t==='rpg'&&u.ar===2?22:0)-(v.hp<v.mx*.35?14:0)+(v.t==='trk'?-30:0)-(v===u.tg?12:0);
    if(z<m&&!concealed(this,u,v)&&(v.ar===3||D.sight(this,u.x,u.y,v.x,v.y))){m=z;b=v}}
  return b};
/* ---------- shooting: distance, movement, cover and nerves decide what hits ---------- */
const fire=M.fire;M.fire=function(u,g,d){
  /* a gun has to point at something before it fires */
  if(veh(u)&&!u.arc&&wrap(Math.atan2(g.y-u.y,g.x-u.x)-u.ta)>.3){u.cd=.04;return}
  const men=foot(u)?.62+.38*C(u.hp/u.mx,0,1):1,dm=u.dm,rush=D.pinned(u)?1.75:D.pressed(u)?1.28:1;u.dm=dm*men;
  if(u.sh||u.k==='air'){fire.call(this,u,g,d);u.dm=dm;u.cd*=rush;return}
  const r=this.r;u.cd=1/(u.rt*D.fieldRate(this,u)*(1+(u.fb||0)+(this.buff[u.s]>0?.3:0)))*r.r(.88,1.12)*rush;u.fl=this.t;
  let miss=.03+.15*(d/u.rg)**2+(u.mv===this.t?.07:0)+(rush>1?.06:0);if(g.ar===0&&g.mv!==this.t&&[1,4,8].includes(this.cell(g.x,g.y)))miss+=.04;
  for(const z of this.zones)if(z.k==='smoke'&&z.s!==u.s&&hyp(z.x-g.x,z.y-g.y)<z.r)miss=Math.max(miss,.58);
  const hit=!r.chance(miss);this.emit('shot',{x:u.x,y:u.y,tx:g.x+(hit?0:r.r(-15,15)),ty:g.y+(hit?0:r.r(-15,15)),t:u.t,s:u.s,a:u.ta,r:u.r,i:u.id,g:g.id,hit,air:g.k==='air'});
  if(hit){this.hurt(g,u.dm*u.vs[g.ar]*(d<=u.close?1.3:1),u.s,u);if(u.slow)g.slw=Math.max(g.slw||0,this.t+1);if(u.spl)for(const v of this.units)if(v!==g&&v.s!==u.s&&v.hp>0&&v.ar<3&&hyp(v.x-g.x,v.y-g.y)<u.spl)this.hurt(v,u.dm*u.vs[g.ar]*.6,u.s,u)}
  else if(foot(g))g.sup=Math.min(100,(g.sup||0)+3.2);
  u.dm=dm};
/* ---------- taking fire ---------- */
const LOUD={def:1.6,ifv:1.5,jug:1.6,walker:1.4,helo:1.4,air:1.4,arm:1.3,art:1.5,mortar:1.5,battery:1.5};
const hurt=M.hurt;M.hurt=function(v,d,s,u){
  if(v.hp<=0)return hurt.call(this,v,d,s,u);let k=1;
  const wade=v.k!=='air'&&this.cell(v.x,v.y)===3;
  /* nowhere to lie down in a river, and a shot from a hilltop comes in clean */
  if(wade)k*=1.15;if(u&&u.k!=='air'&&v.k!=='air'&&!this.top&&!u.arc&&this.cell(u.x,u.y)===2&&this.cell(v.x,v.y)!==2)k*=1.1;
  if(foot(v)){if((v.sup||0)>PIN&&!this.top&&!this.bust&&!wade)k*=.84}
  else if(veh(v)&&u&&!this.top&&!this.bust&&v.t!=='def'){/* thick in front, thin behind */
    const o=this.shotFrom||u,q=wrap(Math.atan2(o.y-v.y,o.x-v.x)-v.a);k*=q<1.05?.85:q<2.25?1.1:1.42;if(q>=2.25&&d>30&&!(v.rh>this.t)){v.rh=this.t+4;this.emit('rear',{x:v.x,y:v.y,s})}}
  if(u&&!this.top&&!this.bust&&!u.arc&&u.k!=='air'){
    const posture=D.fieldCover(this,v);
    if(posture)k*=posture==='Hull-down'?.76:.88;
  }
  const h=v.hp;hurt.call(this,v,d*k,s,u);const lost=h-v.hp;
  if(lost>0&&v.hp>0)v.sup=Math.min(100,(v.sup||0)+lost/v.mx*(foot(v)?118:24)*(this.top?1.5:u?LOUD[u.t]||1:1))};
const land=M.land;M.land=function(p){/* water swallows part of a blast */if(p.spl>12&&!p.air&&this.cell(p.tx,p.ty)===3)p={...p,spl:p.spl*.85,dm:p.dm*.88};this.top=!!(p.arc||p.bomb||p.lob||p.weapon);this.shotFrom=this.top?null:{x:p.x,y:p.y};land.call(this,p);
  /* near misses still send people to the ground */
  const R=p.spl+26;if(p.spl>12)for(const v of this.units)if(v.s!==p.s&&v.hp>0&&foot(v)&&hyp(v.x-p.tx,v.y-p.ty)<R)v.sup=Math.min(100,(v.sup||0)+(p.bomb?34:p.arc?22:p.lob?10:12));this.top=false;this.shotFrom=null};
const ability=M.ability;M.ability=function(k,x,y,s=0){const ok=ability.call(this,k,x,y,s);if(ok&&k==='rally')for(const u of this.units)if(u.s===s)u.sup=0;return ok};
/* ---------- moving: vehicles turn before they go, and everything takes a moment to get up to speed ---------- */
const spd=M.spd;M.spd=function(u){let v=spd.call(this,u);if(foot(u))v*=D.pinned(u)?.16:D.pressed(u)?.64:1;else if(veh(u)&&u.hp<u.mx*.3)v*=.72;return v};
// Keep a continuous, reachable route to the order, even around a bend in a bridge.
const motor=k=>k==='whl'||k==='trk';
const tile=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1);
const center=i=>[(i%GX)*G+10,Math.floor(i/GX)*G+10];
const roads=new WeakMap();
function route(b,u,x,y){
  const start=tile(u.x,u.y),end=tile(x,y);
  let r=roads.get(u);
  if(!r||r.end!==end||r.grid!==b.flow||!r.steps.includes(start)){
    const prev=new Int16Array(GX*GY).fill(-1),q=[start];
    prev[start]=start;
    let best=start,min=Infinity;
    for(let h=0;h<q.length;h++){
      const i=q[h],[cx,cy]=center(i),d=(cx-x)**2+(cy-y)**2;
      if(d<min){best=i;min=d}
      if(i===end){best=i;break}
      for(const j of [i-GX,i+GX,i-1,i+1]){
        if(j<0||j>=prev.length||prev[j]>=0||Math.abs(j%GX-i%GX)>1)continue;
        if(b.g[j]===3||b.g[j]===7)continue;
        prev[j]=i;q.push(j);
      }
    }
    const steps=[];
    for(let j=best;j!==start;j=prev[j])steps.push(j);
    steps.push(start);steps.reverse();
    r={end,steps,grid:b.flow};roads.set(u,r);
  }
  const a=r.steps,i=a.indexOf(start);
  if(i===a.length-1)return start===end?[x,y]:center(start);
  // Aim along a straight run, keeping the turn inside its own cell.
  let j=i+1;
  while(j+1<a.length&&a[j+1]-a[j]===a[i+1]-a[i])j++;
  return center(a[j]);
}
const find=M.find;
M.find=function(ax,ay,x,y,k){return motor(k)?[[x,y]]:find.call(this,ax,ay,x,y,k)};
M.go=function(u,x,y,dt){
  const tx=x,ty=y;
  if(motor(u.k))[x,y]=route(this,u,x,y);
  const dx=x-u.x,dy=y-u.y,d=hyp(dx,dy);if(d<1)return hyp(tx-u.x,ty-u.y)<1;const want=Math.atan2(dy,dx),wheels=veh(u);u.a=D.turn(u.a,want,dt*(u.k==='air'?3.4:u.k==='whl'?3.6:u.k==='trk'?2.8:9));
  let top=this.spd(u);if(wheels){const off=wrap(want-u.a);top*=off>1.25?.14:off>.55?.55:1}
  const was=this.t-(u.mv||-9)<.09?u.vel||0:0;u.vel=was+(top-was)*Math.min(1,dt*(wheels?4.2:u.k==='air'?3:11));
  const v=u.vel*dt,k=Math.min(1,v/d),nx=u.x+dx*k,ny=u.y+dy*k;
  if(u.k==='air'||this.ok(nx,ny,u.k)||!this.ok(u.x,u.y,u.k)){u.x=nx;u.y=ny}else if(this.ok(nx,u.y,u.k))u.x=nx;else if(this.ok(u.x,ny,u.k))u.y=ny;
  u.wk+=v;u.mv=this.t;return motor(u.k)?hyp(tx-u.x,ty-u.y)<1:d<=v+1};
/* some of an advance goes round the side instead of down the middle */
const drift=M.drift;M.drift=function(u,x,y,dt){
  if(motor(u.k))return this.go(u,x,y,dt);
  if(u.mode==='adv'&&!u.arc&&u.job==null&&this.ty!=='skir'){const k=u.wing===undefined?u.id%4:u.wing<0?1:u.wing>0?2:0;if(k===1||k===2){const d=hyp(x-u.x,y-u.y);if(d>190){const side=k===1?70:W-70,ty=C(Math.round((u.y+C(y-u.y,-110,110))/80)*80+10,30,H-30);/* never by way of a rock or a lake */if(d>250&&this.ok(side,ty,u.k)&&![3,4,7].includes(this.cell(side,ty)))return drift.call(this,u,side,ty,dt)}}}
  return drift.call(this,u,x,y,dt)};
/* turrets take time to come round */
const TRAV={arm:3.4,jug:2.2,art:1.7,battery:1.8,def:3.6,ifv:5,rec:6,walker:4.4};
// The mounted crew is separate from an IFV's passenger squad.
const seats={arm:4,jug:5,rec:2,ifv:3,art:4,battery:4,sup:2,trk:2,def:3};
const mount=M.mk;
M.mk=function(t,...args){
  const u=mount.call(this,t,...args);
  if(seats[t])u.crew=seats[t];
  return u;
};
// Sample the whole impact pattern once per tick, including the advance warning.
function hazards(b){
  if(b.hazardTick===b.tk)return b.hazards;
  b.hazardTick=b.tk;
  const list=b.hazards=[];
  for(const w of b.warn)for(let i=-1;i<=1;i++)list.push({x:w.x+i*62,y:w.y+i*23,r:55,s:1,air:true});
  for(const p of b.proj)if(p.t>0&&p.t<1.6&&(p.bomb||p.arc||p.weapon&&p.spl>=20))
    list.push({x:p.tx,y:p.ty,r:p.spl+8,s:p.s,air:p.bomb});
  for(const f of b.fires)list.push(f);
  return list;
}
function exitPoint(b,u,risks,foot){
  let best=null,score=-Infinity;
  for(let i=0;i<12;i++){
    const a=i*TAU/12,dx=Math.cos(a),dy=Math.sin(a);
    for(let d=12;d<=72;d+=12){
      const x=u.x+dx*d,y=u.y+dy*d;
      if(x<12||x>W-12||y<12||y>H-12||!b.ok(x,y,foot?'foot':u.k)||b.cell(x,y)===3)break;
      let gap=36;
      for(const p of risks)if(p.s!==u.s)gap=Math.min(gap,hyp(x-p.x,y-p.y)-p.r);
      const v=gap-d*.14+(foot&&gap>0&&D.squads.cover(b,{x,y,s:u.s})?14:0)+Math.cos(a-u.a)*2;
      if(v>score){score=v;best={x,y}}
    }
  }
  return best;
}
function evacuate(b,u,n){
  u.crew=0;
  if(!n)return;
  const risks=[...hazards(b),{x:u.x,y:u.y,r:24,s:1-u.s}];
  const dest=exitPoint(b,u,risks,true);
  if(!dest)return;
  const e=b.mk('inf',u.s,u.x,u.y,{i:-1,x:u.x0,h:1},n/6);
  e.survivors=n;e.dismount=1;e.sw=u.sw;e.pay=0;e.cd=1;
  e.escape={...dest,until:b.t+1.65};
  e.mode=u.mode==='lane'||u.mode==='hunt'?'hunt':b.stance[u.s]==='adv'?'adv':'hold';
  e.px=dest.x;e.py=dest.y;
  const stats=b.stats[u.s];stats.escaped=(stats.escaped||0)+n;
  b.emit('dismount',{x:e.x,y:e.y,s:u.s});
  b.emit('say',{x:e.x,y:e.y,s:u.s,x2:n+' crew out'});
}
function evade(b,u,dt){
  if(b.phase!=='fight'||u.ls<0||u.assist||u.down||u.y<0||u.y>H)return false;
  if(u.crew&&u.t!=='trk'&&!(b.tk%3)){
    const risks=hazards(b);
    const threat=risks.find(p=>p.s!==u.s&&hyp(u.x-p.x,u.y-p.y)<p.r+4);
    const bail=u.hp/u.mx<.13&&u.hit>0||threat&&(u.hp/u.mx<(threat.air?.48:.27)||u.offline>b.t);
    if(bail){
      if(u.carry&&!u.dropped)D.urban.unload(b,u);
      evacuate(b,u,u.crew);u.hp=0;u.abandoned=true;b.die(u,1-u.s,null);return true;
    }
    if(threat&&(!u.escape||u.escape.until<=b.t)){
      const p=exitPoint(b,u,risks,false);
      if(p){u.escape={...p,until:b.t+.85};b.stats[u.s].evade++}
    }
  }
  const p=u.escape;
  if(!p)return false;
  if(p.until<=b.t||hyp(u.x-p.x,u.y-p.y)<5){u.escape=null;return false}
  b.go(u,p.x,p.y,dt*(u.survivors?2.1:1));return true;
}
const lost=M.die;
M.die=function(v,s,source){
  if(v.crew&&this.phase==='fight'&&v.y>0&&v.y<H){
    let n=0;
    for(let i=0;i<v.crew;i++)if(this.r.chance(.32))n++;
    evacuate(this,v,n);
  }
  return lost.call(this,v,s,source);
};
const unit_=M.unit_;M.unit_=function(u,dt){
  if(evade(this,u,dt))return;
  if(u.sup)u.sup=Math.max(0,u.sup-dt*(this.cell(u.x,u.y)===4||D.squads.cover(this,u)==='Trench'?15:9.5));
  const ta=u.ta,z=u.job!=null?this.sites?.[u.job]:null;
  if(u.job!=null&&(!z||z.o===u.s||this.t>u.jobT||u.mode==='ret'||u.mode==='move'))u.job=null;
  if(u.job!=null){/* on the way to take a strongpoint */const m=u.mode;u.mode='job';unit_.call(this,u,dt);if(u.mode==='job')u.mode=m;if(u.hp>0&&!u.assist&&!u.down&&!u.take&&!(u.offline>this.t)&&hyp(z.x-u.x,z.y-u.y)>18+u.id%3*7&&!(u.tg&&(this.tk+u.id*17)%120<46))this.drift(u,z.x,z.y,dt)}
  else unit_.call(this,u,dt);
  const tr=TRAV[u.t];if(tr)u.ta=D.turn(ta,u.ta,dt*tr);
  /* a crew that is standing still shows the enemy its front */
  if(veh(u)&&u.tg&&u.hp>0&&u.mv!==this.t&&u.mode!=='lane'&&!(u.offline>this.t))u.a=D.turn(u.a,Math.atan2(u.tg.y-u.y,u.tg.x-u.x),dt*(u.k==='trk'?1:1.5))};
/* ---------- commanders go after strongpoints too ---------- */
function send(b,s){if(!b.sites?.length||b.ty==='skir')return;const free=b.units.filter(u=>u.s===s&&u.hp>u.mx*.45&&u.job==null&&(foot(u)||u.t==='rec'||u.t==='ifv')&&u.k!=='air'&&u.t!=='med'&&(u.mode==='adv'||u.mode==='hunt')&&!u.assist&&!u.down);
  b.sites.forEach((z,i)=>{if(z.o===s||b.units.some(u=>u.s===s&&u.job===i&&u.hp>0))return;const L=free.filter(u=>u.job==null&&hyp(u.x-z.x,u.y-z.y)<300).sort((p,q)=>hyp(p.x-z.x,p.y-z.y)-hyp(q.x-z.x,q.y-z.y)).slice(0,2);if(free.length>=3)for(const u of L){u.job=i;u.jobT=b.t+34}})}
const brain=M.brain;M.brain=function(s,dt){brain.call(this,s,dt);const a=this.ai[s];a.st=(a.st??5+s)-dt;if(a.st<=0){a.st=6;send(this,s)}};
const spawn=M.spawnOne;M.spawnOne=function(q){const e=spawn.call(this,q);
  if(this.sites?.length&&foot(e)&&this.ty!=='conv'&&e.mode==='lane'&&this.r.chance(.13)){const i=this.r.i(0,this.sites.length-1);if(this.sites[i].o!==1){e.mode='hunt';e.job=i;e.jobT=this.t+70}}
  /* raiders come from dry land, on a side they could really come from */
  if(this.ty==='conv'&&e.k!=='air'&&this.terra){for(let i=0;i<8&&(this.cell(C(e.x,8,W-8),e.y)===3||this.cell(C(e.x,8,W-8),e.y)===7);i++){e.x=e.px=this.r.chance(.5)?-14:W+14;e.y=e.py=this.r.r(110,660)}}
  return e};
/* the other side posts a guard on what it owns: squads out of the army it has, never extra ones */
const start=M.start;M.start=function(){if(this.phase==='deploy'&&this.ty==='conq'&&this.sites){const n=this.units.filter(u=>u.s===1).length;for(const z of this.sites)for(const dx of n>=10?[-16,18]:n>=6?[0]:[]){const x=z.x+dx,y=z.y-8,u=this.units.filter(u=>u.s===1&&u.k!=='air'&&!u.arc&&!u.guard&&this.ok(x,y,u.k)).sort((a,b)=>hyp(a.x-x,a.y-y)-hyp(b.x-x,b.y-y))[0];if(u&&!this.units.some(o=>o!==u&&hyp(o.x-x,o.y-y)<18)){u.x=u.px=x;u.y=u.py=y;u.guard=1}}}veil(this);return start.call(this)};
/* what a unit is going through, in words */
D.mood=(b,u)=>D.pinned(u)?'Pinned':D.pressed(u)?'Under fire':'';
/* what the ground does for it right now */
D.footing=(b,u)=>{if(u.k==='air')return'';const v=b.cell(u.x,u.y);return v===2?'High ground':v===3?'Wading':v===6?(b.terra?.fords?.some(f=>hyp(f.x-u.x,f.y-u.y)<f.r)?'In the ford':'Soft ground'):v===1?'In the trees':''};
})(globalThis.D=globalThis.D||{});
