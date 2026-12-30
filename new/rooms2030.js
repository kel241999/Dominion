/* ==== rooms2030.js ==== Fighting in houses (2030). Squads go inside, take a floor, shoot from the windows, and houses the
   enemy holds are stormed room by room. A house that is shot up shelters less, then loses its top, then comes down.
   Rules only: runs on the battle clock and has its own dice, so the rest of a battle draws the numbers it always did. */
(function(D){'use strict';
const U=D.urban,S=D.squads,M=D.Battle.prototype,C=D.clamp,W=520,H=820,G=20,hyp=Math.hypot;
/* who can go in, and how good they are indoors */
const MEN={inf:1,rifle:1,marine:1.25,ranger:1.35,pathfinder:1.05,seal:1.5,delta:1.55,rpg:.6,med:.45,patrol:.95,fbi:1.3,cia:1.1};
/* what cannot be entered: containers, tanks, silos, wrecks, guard towers */
const SHUT=['box','fuel','silo','plane','tower','ruin'];
const CLIMB=1.05,WORN=.62;
/* storeys left, by how much of its strength a house has: the top goes first, long before the rest */
const stands=h=>{const q=h[6]/h[7],n=h.n;return n<2?(q<.5?0:1):n<3?(q<.46?1:2):q<.34?Math.max(1,n-2):q<.62?n-1:n};
const up=u=>u.hp>0&&!u.gone&&!u.down,can=u=>MEN[u.t]!==undefined&&u.k!=='air',opens=h=>!!h&&h[6]>0&&!SHUT.includes(h.st);
const floors=h=>h.st==='block'?C(h.tall||1,1,4):1,room4=h=>h.st==='block'?Math.min(3,h.fl||1):h.st==='barn'?2:1;
const mid=h=>({x:Math.floor(h[0]/G)*G+10,y:Math.floor(h[1]/G)*G+10});
const lists=b=>b.inn||(b.inn=new Map()),who=(b,i,s)=>(lists(b).get(i)||[]).filter(u=>s===undefined||u.s===s);
const init=U.init;U.init=b=>{init(b);b.inn=new Map();b.duels=[];b.rr=new D.Rng('rooms:'+b.c.seed);for(const h of b.houses){h.n=h.fl=floors(h);h.sh=0;/* a tall building takes more to bring down */if(!SHUT.includes(h.st))h[6]=h[7]=Math.round(h[7]*(h.n>1?1+.3*(h.n-1):1.12))}for(const f of b.stats)Object.assign(f,{stormed:0,thrown:0})};
/* ---------- going in, going up, coming out ---------- */
/* the best floor that nobody of yours holds: snipers high up, everyone else one flight up if there is one */
function pickFloor(b,u,i){const h=b.houses[i],n=h.fl||1,used=new Set(b.units.filter(v=>v!==u&&v.s===u.s&&v.room?.i===i).map(v=>v.room.go)),want=n<2?0:['pathfinder','rpg','cia'].includes(u.t)?n-1:Math.min(1,n-1);for(let k=0;k<n;k++)for(const f of[want+k,want-k])if(f>=0&&f<n&&!used.has(f))return f;return Math.min(want,n-1)}
function enter(b,u,i){const f=pickFloor(b,u,i);u.room={i,fl:0,go:f,p:0,t0:b.t};if(u.shelterHouse===i&&u.s===0&&b.c.me===0&&u.mode!=='adv'){u.manualHold=true}if(f)u.room.p=-.6;b.emit('room',{x:u.x,y:u.y,s:u.s,i,id:u.id})}
function leave(b,u){if(!u.room)return;const i=u.room.i;u.room=null;b.emit('roomout',{x:u.x,y:u.y,s:u.s,i,id:u.id})}
function climb(b,u,dt){const r=u.room,h=b.houses[r.i],top=(h.fl||1)-1;if(r.go>top)r.go=top;if(r.fl>top){r.fl=top;r.p=0}if(r.fl===r.go&&r.p<=0){r.p=Math.min(0,r.p+dt);return}r.p+=dt/(u.rout?CLIMB*.5:CLIMB)*(D.pinned(u)?.5:1);if(r.p>=1){r.p=0;r.fl+=r.go>r.fl?1:-1}}
/* an order from the card: one floor up or down, or out of the door */
function floorTo(b,u,d){const r=u.room;if(!r||u.duel)return'';const h=b.houses[r.i],f=C(r.go+d,0,(h.fl||1)-1);if(f===r.go)return d>0?'This is the top floor':'This is the ground floor';if(who(b,r.i,u.s).some(v=>v!==u&&v.room?.go===f))return'That floor is taken';r.go=f;return f?'Going to floor '+(f+1):'Going to the ground floor'}
function goOut(b,u){const r=u.room;if(!r||u.duel)return'';const h=b.houses[r.i],f=u.s?-1:1;let best=null,m=1e9;for(const[dx,dy]of[[0,f*24],[24,f*8],[-24,f*8],[24,-f*8],[-24,-f*8],[0,-f*24]]){const x=C(h[0]+dx,14,W-14),y=C(h[1]+dy,14,H-14),v=b.cell(x,y);if(!b.ok(x,y,u.k)||v===4||v===3)continue;const z=(dy*f<0?20:0)+(v===1||v===8?-6:0)+(b.units.some(o=>o!==u&&up(o)&&o.k!=='air'&&hyp(o.x-x,o.y-y)<14)?30:0);if(z<m){m=z;best={x,y}}}if(!best)return'Order unavailable';b.move(u,best.x,best.y);return'Leaving the building'}
/* ---------- orders ---------- */
const sOrder=S.order;S.order=(b,u)=>{u.storm=null;return sOrder(b,u)};
const oh=U.orderHouse;U.orderHouse=(b,u,i)=>{const h=b.houses[i];if(!can(u)||U.heavy(u)&&!who(b,i,u.s).length||!opens(h))return oh(b,u,i);
  if(b.phase!=='fight'||u.hp<=0||u.offline>b.t||u.down)return'Order unavailable';if(u.duel)return'Fighting room to room';
  if(u.room?.i===i)return'Already inside';const foes=who(b,i,1-u.s),mates=who(b,i,u.s);if(!foes.length&&mates.length>=room4(h))return'Building full';
  const p=mid(h);b.move(u,p.x,p.y);u.shelterHouse=i;u.storm=i;return foes.length?'Storming the building':'Going in'};
/* is this tap an order to go into that house, rather than a mark on the enemy in it */
const wants=(b,u,i)=>!!(u&&u.hp>0&&can(u)&&!U.heavy(u)&&i>=0&&opens(b.houses[i])&&u.room?.i!==i&&who(b,i,1).length);
/* ---------- what a floor is worth ---------- */
const pick=M.pick;M.pick=function(u){/* nobody shoots into rooms their own people are fighting in */const L=this.duels;if(L?.length&&!u.duel)for(const d of L)for(const v of d.d[0].s===u.s?d.a:d.d)if(!v.down)v.down=v.hush=true;
  const f=u.room&&!u.arc?u.room.fl:0,rg=u.rg;if(f)u.rg=rg*(1+.05*f);const g=pick.call(this,u);u.rg=rg;if(L?.length)for(const d of L)for(const v of[...d.a,...d.d])if(v.hush)v.down=v.hush=false;return g};
/* from upstairs you see over the roofs in between, and are seen */
const high=(b,x,y)=>{const i=U.houseAt(b,x,y);if(i<0)return 0;let f=0;for(const u of who(b,i))if(u.room&&u.room.fl>f)f=u.room.fl;return f};
const sight=D.sight;D.sight=function(b,x0,y0,x1,y1){if(sight(b,x0,y0,x1,y1))return true;if(!b.inn?.size)return false;const f=Math.max(high(b,x0,y0),high(b,x1,y1));if(!f)return false;
  const dx=x1-x0,dy=y1-y0,d=hyp(dx,dy),n=Math.ceil(d/10);let wood=0,roofs=0,last=-1;for(let i=1;i<n;i++){const s=i/n*d;if(s<17||d-s<19)continue;const x=x0+dx*i/n,y=y0+dy*i/n,c=C(Math.floor(y/G),0,40)*26+C(Math.floor(x/G),0,25);if(b.tall?.[c])return false;const v=b.g[c];if(v===4&&c!==last){last=c;const h=b.houses[b.hmap[c]];if(!h||(h.fl||1)>f){if(++roofs>0)return false}else if(++roofs>f)return false}if(v===1&&(wood+=.5)>2.6+f*1.6)return false}return true};
const hurt=M.hurt;M.hurt=function(v,d,s,u){const r=v.room;if(r&&v.hp>0){const h=this.houses[r.i],q=h?h[6]/h[7]:1;/* walls full of holes stop less */if(q<WORN)d*=1+(WORN-q)*.55;if(h?.sh&&h.n===1)d*=1.12}return hurt.call(this,v,d,s,u)};
const near=M.nearFoe;M.nearFoe=function(u){return u.room?null:near.call(this,u)};
/* first down the stairs, then out of the door */
const go=M.go;M.go=function(u,x,y,dt){const r=u.room;if(r&&!u.duel){if(r.fl>0||r.p>0&&r.go>0){if(hyp(x-u.x,y-u.y)<9)return true;r.go=0;return false}}return go.call(this,u,x,y,dt)};
/* ---------- storming ---------- */
const power=u=>Math.sqrt(C(u.hp/u.mx,0,1))*MEN[u.t]*Math.sqrt(u.f||1)*(D.pinned(u)?.6:D.pressed(u)?.82:1)*(.7+.3*C((u.nv??80)/80,0,1.1))*(u.mx/135)**.35,sum=(L,f)=>L.reduce((a,u)=>a+f(u),0);
function fight(b,u,i){const h=b.houses[i],d=b.duels.find(d=>d.i===i);if(d){if(d.a[0].s===u.s&&!d.a.includes(u)){d.a.push(u);u.duel=d}return}const D0=who(b,i,1-u.s).filter(up);if(!D0.length)return;const n={i,t:0,q:.35,a:[u],d:D0,x:h[0],y:h[1]};b.duels.push(n);for(const v of[...n.a,...n.d]){v.duel=n;v.take=null;v.tg=null}n.hp=[sum(n.a,v=>v.hp/v.mx),sum(n.d,v=>v.hp/v.mx)];b.emit('storm',{x:h[0],y:h[1],s:u.s,i})}
function flee(b,u,h){const f=u.s?-1:1,x=C(u.x+(u.x-h[0])*.6+b.rr.r(-14,14),16,W-16),y=C(h[1]+f*b.rr.r(50,66),14,H-14);u.duel=null;u.storm=null;leave(b,u);u.shelterHouse=null;u.way=null;u.routeStops=null;u.manualHold=false;u.job=null;if(u.mode==='job')u.mode='adv';u.rout={x,y,ord:0,t0:b.t,until:b.t+4.2};u.stormT=b.t+20;u.nv=Math.min(u.nv??80,34)}
function duels(b,dt){for(let k=b.duels.length-1;k>=0;k--){const d=b.duels[k],h=b.houses[d.i];d.t+=dt;d.q-=dt;d.a=d.a.filter(u=>up(u)&&u.duel===d);d.d=d.d.filter(u=>up(u)&&u.duel===d);
    const end=w=>{b.duels.splice(k,1);const win=w?d.d:d.a,out=w?d.a:d.d;for(const u of win){u.duel=null;u.cd=.5;u.nv=Math.min(100,(u.nv??80)+10)}return[win,out]};
    if(!(h[6]>0)||!d.a.length||!d.d.length){end(d.a.length?0:1);for(const u of[...d.a,...d.d])u.duel=null;continue}
    for(const u of[...d.a,...d.d]){u.calm=b.t+1;u.autonomy=b.t+.6;u.nextCover=b.t+1;u.hit=b.t;u.fl=b.t;u.tg=u.s===d.a[0].s?d.d[0]:d.a[0]}
    if(d.q>0)continue;d.q=.4;const r=b.rr;/* whoever is inside knows the rooms. The grenade through the door evens it out for a moment */const A=sum(d.a,power),B=sum(d.d,power)*(d.t<1.3?.86:1.2)*(h[6]<h[7]*WORN?.94:1),lose=(L,k)=>{for(const u of L){const v=u.mx*.072*C(k,.35,2.6)*r.r(.6,1.4);u.hp=Math.max(1,u.hp-v);u.sup=Math.min(60,(u.sup||0)+4);const foe=u.tg;if(foe)foe.dd+=v}};
    lose(d.a,(B/A)**.85/d.a.length**.4);lose(d.d,(A/B)**.85/d.d.length**.4);b.emit('room2',{x:h[0],y:h[1],i:d.i,s:d.a[0].s,t:d.t});
    const qa=sum(d.a,u=>u.hp/u.mx)/d.hp[0],qd=sum(d.d,u=>u.hp/u.mx)/d.hp[1],bad=(q,m)=>q<.16||d.t>2.3&&q<.62&&q<m&&r.chance(C((.66-q)*1.15,.05,.7));let w=-1;if(bad(qd,qa+.12))w=0;else if(bad(qa,qd+.12))w=1;if(w<0&&d.t>9)w=qa>qd?0:1;if(w<0)continue;
    const[win,out]=end(w),s=win[0].s;for(const u of out){if(w===0&&(u.hp<u.mx*.2||r.chance(.24))&&!u.guard){/* nowhere left to go */u.duel=null;leave(b,u);b.stats[u.s].taken=(b.stats[u.s].taken||0)+1;u.taken=1;if(u.ro)u.ro.taken=1;const n=b.ev.length;b.die(u,s,win[0]);u.hp=0;u.gone=1;for(let j=b.ev.length-1;j>=n;j--)if(b.ev[j].k==='die')b.ev.splice(j,1);b.emit('say',{x:u.x,y:u.y,x2:'Surrendered',s:u.s})}else{flee(b,u,h);b.stats[u.s].broke=(b.stats[u.s].broke||0)+1}}
    if(w===0){b.stats[s].stormed++;const p=mid(h);for(const u of win){u.storm=null;if(u.mode!=='move'){u.take={...p,kind:'Buildings',until:b.t+8,keep:1};if(u.mode==='lane')u.calm=b.t+12}}b.emit('say',{x:h[0],y:h[1]-14,x2:'Building taken',s})}else{b.stats[s].thrown++;b.emit('say',{x:h[0],y:h[1]-14,x2:'Thrown back',s:1-s})}}}
/* squads that attack on their own go for a held house when they are clearly stronger, or together */
function plan(b){for(const[i,L]of lists(b)){const h=b.houses[i];if(!opens(h)||b.duels.some(d=>d.i===i))continue;for(const s of[0,1]){const F=L.filter(u=>u.s!==s&&up(u)&&!u.duel);if(!F.length||L.some(u=>u.s===s))continue;
      const N=b.units.filter(u=>u.s===s&&can(u)&&!['med','rpg'].includes(u.t)&&up(u)&&u.hp>u.mx*.42&&['adv','hunt','lane'].includes(u.mode)&&!u.rout&&!u.assist&&(!u.take||u.take.set&&!u.take.evade)&&!u.duel&&!u.room&&!(u.offline>b.t)&&!(u.autonomy>b.t)&&!(u.stormT>b.t)&&!(u.sup>64)&&!(u.ls<0)&&hyp(u.x-h[0],u.y-h[1])<90).sort((p,q)=>hyp(p.x-h[0],p.y-h[1])-hyp(q.x-h[0],q.y-h[1])).slice(0,2);
      if(!N.length)continue;const k=sum(N,power)/(sum(F,power)*1.2);if(k<1||!b.rr.chance(C((k-.7)*.7,.15,.75)))continue;const p=mid(h);for(const u of N){u.take={...p,kind:'Storm',until:b.t+7};u.storm=i;u.stormT=b.t+16}}}}
/* ---------- the clock ---------- */
const unit_=M.unit_;M.unit_=function(u,dt){if(u.duel){u.cd=Math.max(u.cd,.3);return}const r=u.room;if(r)climb(this,u,dt);unit_.call(this,u,dt);
  /* a squad that found cover in a house stays while there is something to shoot at */
  const t=u.take;if(t?.set&&t.kind==='Buildings'&&!t.ext&&u.room&&u.tg){t.ext=1;t.until=Math.max(t.until,this.t+(u.mode==='lane'?4:6.5))}};
function crack(b,i,h,to){h.sh++;const was=h.fl;h.fl=Math.max(1,to);for(const u of who(b,i))if(u.room){if(u.room.fl>=h.fl||h.n===1){const k=h.n===1?.05:.12;u.hp=Math.max(1,u.hp-u.mx*k);u.sup=Math.min(100,(u.sup||0)+30);u.hit=b.t}u.room.fl=Math.min(u.room.fl,h.fl-1);u.room.go=Math.min(u.room.go,h.fl-1);u.room.p=0}b.emit('shear',{x:h[0],y:h[1],i,from:was,to:h.fl})}
const step=M.step;M.step=function(dt){step.call(this,dt);if(this.phase!=='fight'||!this.inn||!this.houses.length)return;const L=this.inn;L.clear();
  for(const u of this.units){if(!can(u))continue;if(!up(u)||u.assist||u.ls<0){if(u.room&&!u.duel)leave(this,u);continue}const i=U.houseAt(this,u.x,u.y);
    if(u.room&&u.room.i!==i&&!u.duel)leave(this,u);if(u.duel||i<0||!opens(this.houses[i])){if(i>=0&&u.room){const l=L.get(i);l?l.push(u):L.set(i,[u])}else if(u.room&&!u.duel)leave(this,u);continue}
    if(!u.room&&!u.rout&&u.mode!=='ret'){/* it has to stop there to be inside: passing through is not enough */if(!(u.mv>=this.t-.16)||u.take?.set||u.shelterHouse===i&&hyp(u.x-mid(this.houses[i]).x,u.y-mid(this.houses[i]).y)<5){const F=this.units.some(v=>v.room?.i===i&&v.s!==u.s&&up(v));if(!F)enter(this,u,i)}}
    if(u.room){const l=L.get(i);l?l.push(u):L.set(i,[u])}}
  /* at the door of a house the enemy holds */
  for(const u of this.units)if(u.storm!=null&&!u.duel&&up(u)&&!u.rout){const h=this.houses[u.storm];if(!h||!(h[6]>0)){u.storm=null;if(u.take?.kind==='Storm')u.take=null;continue}const p=mid(h),d=hyp(u.x-p.x,u.y-p.y);/* two squads never stand closer than their own size: this is the doorstep */if(d<27){if(who(this,u.storm,1-u.s).some(up))fight(this,u,u.storm);else if(u.take?.kind==='Storm'){u.take.kind='Buildings';u.take.until=this.t+6}else if(u.room?.i===u.storm)u.storm=null}else if(u.take?.kind!=='Storm'&&u.mode!=='move')u.storm=null}
  if(this.duels.length)duels(this,dt);
  if(this.tk%6===0)for(let i=0;i<this.houses.length;i++){const h=this.houses[i];if(h[6]>0&&!SHUT.includes(h.st)&&h.fl){const to=stands(h);if(to<h.fl&&!(h.n<2&&h.sh))crack(this,i,h,to)}if(!(h[6]>0)&&h.fl){h.fl=0;for(const u of this.units)if(u.room?.i===i){u.duel=null;leave(this,u)}}}
  if(this.tk%24===0)plan(this)};
/* defenders use the houses around them from the first minute */
const start=M.start;M.start=function(){const deploy=this.phase==='deploy',out=start.call(this);if(!deploy||!this.houses.length||!this.rr||this.c.endless||this.c.drill)return out;
  for(const s of[0,1]){if(s===0&&this.c.me===0&&!this.c.auto0)continue;if(!(this.ty==='conq'&&s===1||this.ty==='field'||(this.ty==='city'||this.ty==='fort')&&s===0))continue;let n=0,most=this.ty==='conq'?3:2;for(const u of this.units){if(n>=most)break;if(u.s!==s||!can(u)||U.heavy(u)||u.t==='med'||u.mode!=='hold'||u.guard||S.cover(this,u)==='Trench'&&this.rr.chance(.6))continue;let best=-1,m=64;this.houses.forEach((h,i)=>{if(!opens(h)||this.units.some(v=>v!==u&&v.hp>0&&v.k!=='air'&&U.houseAt(this,v.x,v.y)===i))return;const d=hyp(h[0]-u.x,h[1]-u.y);if(d<m){m=d;best=i}});if(best<0)continue;const p=mid(this.houses[best]);u.x=u.px=p.x;u.y=u.py=p.y;enter(this,u,best);n++}}
  return out};
/* ---------- words ---------- */
const NTH=['ground floor','second floor','third floor','top floor'],floorName=(h,f)=>h.fl<2?'':f===0?'ground floor':f===h.fl-1&&h.fl>2?'top floor':NTH[f];
function says(b,u){if(u.duel)return'Fighting room to room';if(u.storm!=null&&who(b,u.storm,1-u.s).length)return'Storming a building';const r=u.room;if(!r)return'';const h=b.houses[r.i],n=floorName(h,r.fl);return'Inside'+(r.fl!==r.go?', '+(r.go>r.fl?'going up':'coming down'):n?', '+n:'')+(h[6]<h[7]*WORN?' · Walls breaking':'')}
const report=D.fieldReport;D.fieldReport=b=>{const L=report(b),f=b.stats[0],e=b.stats[1];if(f&&e&&(f.stormed||e.stormed||f.thrown||e.thrown))L.push('Buildings stormed '+(f.stormed||0)+' / '+(e.stormed||0));return L};
D.rooms={who,opens,can,floorTo,goOut,wants,says,floors,mid,room4,MEN,SHUT,CLIMB};
})(globalThis.D=globalThis.D||{});
