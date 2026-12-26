/* ==== tactics.js ==== Nerve, fire and movement, field works, and generals who work to a plan.
   Runs on the battle clock with its own dice, no drawing. Sits on top of battle, squads, urban, ground and conduct. */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,hyp=Math.hypot,M=D.Battle.prototype,T=D.BU,S=D.squads;
const foot=u=>u.ar===0&&u.k!=='air',veh=u=>(u.k==='trk'||u.k==='whl')&&u.t!=='trk',up=u=>u.hp>0&&!u.gone&&!u.down,seen=u=>u.y>0&&u.y<H&&u.x>0&&u.x<W&&!(u.ls<0);
const off=b=>!!(b.c.endless||b.c.drill),home=s=>s?-1:1;/* which way is back */
/* ================= field works ================= */
D.WORKS={
 wire:{n:'Wire',c:10,hp:90,line:110,icon:'wire',s:'Troops crawl through it. Tanks flatten it'},
 hog:{n:'Tank traps',c:20,hp:300,line:90,icon:'hog',s:'Vehicles have to push their way through'},
 mine:{n:'Mines',c:30,hp:40,icon:'mine',s:'Four mines. The first four to step on them pay'},
 nest:{n:'Gun nest',c:45,hp:320,icon:'nest',s:'Fires by itself while infantry stands near'},
 aid:{n:'Aid tent',c:40,hp:170,icon:'aid',s:'Heals troops nearby and steadies them'},
 base:{n:'Forward base',c:80,hp:430,icon:'base',s:'Bring squads in here and get more supply. Blows up when hit hard, so keep it back'}
};
const CAP=10,SIZE={mine:22,nest:15,aid:13,base:18};
const seg=(p,w)=>{if(!w.z)return hyp(p.x-w.a.x,p.y-w.a.y);const dx=w.z.x-w.a.x,dy=w.z.y-w.a.y,t=C(((p.x-w.a.x)*dx+(p.y-w.a.y)*dy)/(dx*dx+dy*dy||1),0,1);return hyp(p.x-w.a.x-dx*t,p.y-w.a.y-dy*t)};
const done=w=>w.hp>0&&!(w.wait>0);
/* where a side may build: its own zone before the fight. Once it runs also around what it holds, with somebody there to do the work and no enemy close by */
function may(b,s,p){
  if(!(p.x>=10&&p.x<=W-10&&p.y>=10&&p.y<=H-10))return'Stay on the field';
  const z=s===0?b.zone(p.x,p.y):b.ty==='conq'?p.y<640:p.y<250;
  if(b.phase==='deploy')return z?'':'Stay in your deployment zone';
  if(b.phase!=='fight')return'The fight is over';
  const held=[...(b.posts||[]),...(b.sites||[])].some(q=>q.o===s&&hyp(q.x-p.x,q.y-p.y)<95)||b.works.some(w=>w.k==='base'&&w.s===s&&done(w)&&seg(p,w)<110);
  if(!z&&!held)return'Build in your zone or around ground you hold';
  let help=false;for(const u of b.units){if(!up(u)||u.k==='air'||!seen(u))continue;const d=hyp(u.x-p.x,u.y-p.y);if(u.s!==s&&d<105)return'The enemy is too close';if(u.s===s&&u.t!=='trk'&&d<150)help=true}
  return help?'':'Nobody near enough to build it';
}
function plan(b,s,k,start,end){
  const K=D.WORKS[k],w={k,s,a:{x:start.x,y:start.y},hp:K.hp,mx:K.hp},bad=reason=>({...w,reason});
  if(K.line){let z={x:end?.x??start.x,y:end?.y??start.y},d=hyp(z.x-w.a.x,z.y-w.a.y);if(d<16){w.a.x-=30;z.x+=30;d=60}if(d>K.line){z.x=w.a.x+(z.x-w.a.x)*K.line/d;z.y=w.a.y+(z.y-w.a.y)*K.line/d}w.z=z}else if(end)w.a={x:end.x,y:end.y};
  if(b.works.filter(q=>q.s===s&&q.hp>0).length>=CAP)return bad(CAP+' works is the limit');
  if(k==='base'&&b.works.some(q=>q.s===s&&q.k==='base'&&q.hp>0))return bad('One forward base at a time');
  if(S.purse(b,s)<K.c)return bad('Need '+K.c+' supply');
  const n=w.z?Math.ceil(hyp(w.z.x-w.a.x,w.z.y-w.a.y)/8):0;
  for(let i=0;i<=n;i++){const p=n?{x:D.lerp(w.a.x,w.z.x,i/n),y:D.lerp(w.a.y,w.z.y,i/n)}:w.a,e=may(b,s,p);if(e)return bad(e);if([3,4,7].includes(b.cell(p.x,p.y)))return bad('Not on water, rocks or buildings')}
  const near=(h,r)=>seg(h,w)<r;
  if(b.core&&near(b.core,46)||b.hq?.some(h=>near(h,34))||b.posts?.some(h=>near(h,26))||b.sites?.some(h=>near(h,20)))return bad('Keep the flag clear');
  if(!w.z&&b.works.some(q=>q.hp>0&&!q.z&&seg(w.a,q)<SIZE[k]+SIZE[q.k]))return bad('Too close to another work');
  return w;
}
function raise(b,s,k,start,end){
  const w=plan(b,s,k,start,end);if(w.reason)return w.reason;const K=D.WORKS[k];
  w.free=S.pay(b,s,K.c);b.stats[s].works=(b.stats[s].works||0)+1;w.id=b.wid=(b.wid||0)+1;
  if(b.phase==='fight')w.wait=w.T=k==='base'?12:k==='nest'||k==='aid'?8:5;
  if(k==='mine')w.pts=[[-13,-6],[1,7],[13,-8],[-3,-17]].map(([x,y])=>({x:w.a.x+x,y:w.a.y+y}));
  b.works.push(w);return'';
}
function undo(b){if(b.phase!=='deploy')return'';for(let i=b.works.length-1;i>=0;i--)if(b.works[i].s===0){const w=b.works.splice(i,1)[0],c=D.WORKS[w.k].c;if(w.k==='base'&&b.units.some(u=>u.s===0&&u.hp>0&&u.k!=='air'&&u.t!=='trk'&&!b.zone(u.x,u.y))){b.works.splice(i,0,w);return'Move the squads around the base back first'}S.repay(b,0,c,w.free);b.stats[0].works--;return D.WORKS[w.k].n+' removed'}return''}
function harm(b,w,d,s){
  if(w.hp<=0||!(d>0))return;w.hp-=d;if(w.hp>0)return;w.hp=0;w.dead=b.t;const c=w.z?{x:(w.a.x+w.z.x)/2,y:(w.a.y+w.z.y)/2}:w.a;
  if(b.stats[w.s])b.stats[w.s].worksLost=(b.stats[w.s].worksLost||0)+1;
  if(w.k!=='wire'&&w.k!=='mine')b.emit('say',{x:c.x,y:c.y,x2:D.WORKS[w.k].n+(D.WORKS[w.k].n.endsWith('s')?' down':' lost'),s:w.s});
  /* fuel and shells in one place: everybody near a forward base finds out */
  if(w.k==='base')for(const s of[0,1])b.proj.push({x:c.x,y:c.y-6,tx:c.x,ty:c.y,t:.02,T:.02,dm:120,spl:52,s,vs:[1,1,.7,0],lob:1});
}
const wcover=(b,p)=>{for(const w of b.works||[])if(w.k==='nest'&&done(w)&&(p.s===undefined||p.s===w.s)&&seg(p,w)<17)return true;return false};
function works(b,dt){
  for(const w of b.works){
    if(w.hp<=0)continue;
    if(w.wait>0){w.wait=Math.max(0,w.wait-dt);if(!w.wait)b.emit('say',{x:w.a.x,y:w.a.y,x2:D.WORKS[w.k].n+' ready',s:w.s});continue}
    if(w.k==='wire'||w.k==='hog'){for(const u of b.units)if(u.s!==w.s&&up(u)&&u.k!=='air'&&seen(u)&&u.t!=='trk'){const d=seg(u,w);if(d>12)continue;if(w.k==='wire'){if(foot(u)){u.snag=b.t+.25;if(b.t-u.hit<3)u.sup=Math.min(100,(u.sup||0)+16*dt)}else if(u.k==='trk')harm(b,w,70*dt,u.s)}else if(veh(u)){u.jam=b.t+.25;harm(b,w,30*dt*(u.ar===2?1.5:1),u.s)}}}
    else if(w.k==='mine'){for(const u of b.units)if(u.s!==w.s&&up(u)&&u.k!=='air'&&u.t!=='trk'&&seen(u)){const i=w.pts.findIndex(p=>hyp(p.x-u.x,p.y-u.y)<10);if(i<0)continue;const p=w.pts.splice(i,1)[0];b.proj.push({x:p.x,y:p.y-4,tx:p.x,ty:p.y,t:.02,T:.02,dm:170,spl:21,s:w.s,vs:[.72,1.25,1.05,0],lob:1});if(!w.pts.length){w.hp=0;break}}}
    else if(w.k==='nest')nest(b,w,dt);
    else{
      let foe=false;for(const u of b.units)if(u.s!==w.s&&up(u)&&u.k!=='air'&&seen(u)){const d=seg(u,w);if(d<100)foe=true;if(d<20&&(foot(u)||veh(u)))harm(b,w,45*dt,u.s)}
      if(w.k==='base'){if(!foe)b.supply[w.s]+=1.5*dt}
      else if(!foe)for(const u of b.units)if(u.s===w.s&&foot(u)&&up(u)&&seg(u,w)<78){u.hp=Math.min(u.mx,u.hp+u.mx*.042*dt);u.nv=Math.min(100,(u.nv??80)+7*dt)}
    }
    siege(b,w,dt);
  }
  b.works=b.works.filter(w=>w.hp>0||b.t-(w.dead||b.t)<20&&w.k!=='mine');
}
/* troops with nothing better to shoot at take a work apart */
function siege(b,w,dt){if(w.k==='wire'||w.k==='mine'||w.k==='hog'||w.hp<=0)return;for(const u of b.units)if(u.s!==w.s&&up(u)&&!u.tg&&!u.arc&&!(u.offline>b.t)&&!u.rout&&seen(u)&&seg(u,w)<Math.min(u.rg*.85,125))harm(b,w,u.dm*u.rt*.42*u.vs[1]*dt,u.s)}
function nest(b,w,dt){
  const hand=b.units.find(u=>u.s===w.s&&foot(u)&&up(u)&&!D.pinned(u)&&!u.rout&&seg(u,w)<50&&!(u.mans&&u.mans!==w&&b.t-u.mansT<.3)),crew=!!hand;if(hand){hand.mans=w;hand.mansT=b.t}w.on=crew;
  for(const u of b.units)if(u.s!==w.s&&foot(u)&&up(u)&&seg(u,w)<18&&!crew){harm(b,w,90*dt,u.s);if(w.hp<=0)return}
  w.cd=(w.cd||0)-dt;if(!crew||w.cd>0)return;let g=null,m=140;
  for(const v of b.units)if(v.s!==w.s&&up(v)&&v.y>-4&&v.y<H+4&&!(v.ls<0)){const d=seg(v,w)+(v.ar===2?60:0);if(d<m&&(v.ar===3||D.sight(b,w.a.x,w.a.y,v.x,v.y))){m=d;g=v}}
  if(!g){w.cd=.25;return}
  w.cd=.34;w.aim=Math.atan2(g.y-w.a.y,g.x-w.a.x);const smoke=b.zones.some(z=>z.k==='smoke'&&z.s===g.s&&z.t>0&&hyp(z.x-g.x,z.y-g.y)<z.r),hit=!b.tr.chance(Math.max(smoke?.58:0,.16+.2*(m/140)**2)),f=w.s?C(b.hard||1,.7,1.4):1;
  b.emit('shot',{x:w.a.x,y:w.a.y,tx:g.x+(hit?0:b.tr.r(-14,14)),ty:g.y+(hit?0:b.tr.r(-14,14)),t:'inf',s:w.s,a:w.aim,r:12,g:g.id,hit,air:g.k==='air'});
  if(foot(g))g.sup=Math.min(100,(g.sup||0)+3.4);if(hit)b.hurt(g,4.3*f*[1,.62,.15,.5][g.ar],w.s,null);
}
/* works in depth, the way a line is meant to be built: wire and traps in front, trench behind them, the gun behind the trench, the tent at the back */
function fortify(b,s,c,budget,list){
  const f=-home(s),L=b.lanes?.length?b.lanes.flatMap(l=>l.pts).filter(p=>Math.abs(p[1]-(c.y+f*56))<14).sort((p,q)=>Math.abs(p[0]-c.x)-Math.abs(q[0]-c.x))[0]:null,rx=L&&Math.abs(L[0]-c.x)<120?L[0]:c.x,r=b.tr;let n=0;
  for(const k of list){if(k!=='trench'&&(budget<D.WORKS[k].c)||k==='trench'&&budget<S.cost)continue;
    for(let i=0;i<7;i++){const j=i?r.r(-34,34):0,v=i?r.r(-12,12):0;let e;
      if(k==='trench'){const y=c.y+f*(30+v);e=S.dig(b,s,{x:c.x+j-34,y},{x:c.x+j+34,y});if(!e)budget-=S.cost}
      else if(k==='wire'){const y=c.y+f*(64+v);e=raise(b,s,k,{x:c.x+j-50,y},{x:c.x+j+50,y})}
      else if(k==='hog'){const y=c.y+f*(52+v);e=raise(b,s,k,{x:rx+j*.4-34,y},{x:rx+j*.4+34,y})}
      else e=raise(b,s,k,{x:(k==='mine'?rx:c.x+(k==='nest'?26:-30))+j,y:c.y+f*({mine:84,nest:12,aid:-34}[k]+v)});
      if(!e){if(k!=='trench')budget-=D.WORKS[k].c;n++;break}}}
  return n;
}
D.works={may,plan,raise,undo,harm,cover:wcover,done,fortify,seg,cap:CAP};
/* ---------- hooks into the squads ---------- */
const init=S.init;S.init=b=>{init(b);b.works=[];b.plan=[null,null];b.tr=new D.Rng('tac:'+b.c.seed);if(b.zone){const z=b.zone;b.zone=(x,y)=>z(x,y)||b.works.some(w=>w.k==='base'&&w.s===0&&done(w)&&hyp(x-w.a.x,y-w.a.y)<85&&y<H-10)}};
const blast=S.blast;S.blast=(b,p)=>{blast(b,p);if(p.spl>5)for(const w of b.works){if(w.hp<=0||w.s===p.s)continue;const d=seg({x:p.tx,y:p.ty},w);if(d<p.spl+(w.z?6:12))harm(b,w,p.dm*(w.k==='wire'?.5:w.k==='hog'?.55:.95)*C(1.1-d/(p.spl+12),.25,1),p.s)}};
const sOrder=S.order;S.order=(b,u)=>{if(u.rout?.ord)u.rout=null;u.form=0;return sOrder(b,u)};
const report=S.report;S.report=(b,L)=>{report(b,L);/* no lines about nothing */for(let i=L.length-1;i>=0;i--)if(typeof L[i]==='string'&&/ 0 \/ 0/.test(L[i])){L[i]=L[i].split(' · ').filter(x=>!/ 0 \/ 0$/.test(x)).join(' · ');if(!L[i])L.splice(i,1)}const p=k=>b.stats.map(f=>f[k]||0).join(' / '),any=k=>b.stats.some(f=>f[k]);if(any('works'))L.push('Field works built '+p('works')+' · Destroyed '+p('worksLost'));if(any('broke'))L.push('Squads that broke '+p('broke')+' · Rallied '+p('rallied'));if(any('taken'))L.push('Squads captured '+[1,0].map(s=>b.stats[s].taken||0).join(' / '));if(b.plan?.[1]&&PLAN[b.plan[1].k])L.push('Their plan · '+PLAN[b.plan[1].k])};
/* ================= nerve ================= */
const mk=M.mk;M.mk=function(t,s,...z){const u=mk.call(this,t,s,...z);u.nv=C(74+u.rk*7+(this.c.sides[s].mor!==undefined?(this.c.sides[s].mor-.8)*30:0),55,100);const p=this.plan?.[s];if(p&&u.k!=='air'){u.wing=p.k==='left'?-1:p.k==='right'?1:p.k==='pincer'?(p.n=(p.n||0)+1)%2?-1:1:0;/* somebody always keeps the middle busy */if(p.k!=='center'&&this.tr.chance(.22))u.wing=0}return u};
const hurt=M.hurt;M.hurt=function(v,d,s,u){const h=v.hp;hurt.call(this,v,d,s,u);if(!off(this)&&v.hp>0&&foot(v)&&h>v.hp){let k=(h-v.hp)/v.mx*50;/* fire from behind is worse than fire */if(u&&v.tg&&v.tg!==u&&!(v.flk>this.t)){const a=Math.abs((Math.atan2(u.y-v.y,u.x-v.x)-v.ta+Math.PI*3)%(Math.PI*2)-Math.PI);if(a>2){v.flk=this.t+3;k+=7}}v.nv=(v.nv??80)-k}};
const die=M.die;M.die=function(v,s,u){if(!off(this)&&this.phase==='fight'&&v.y>0&&v.y<H)for(const o of this.units)if(o!==v&&o.s===v.s&&o.hp>0&&foot(o)&&hyp(o.x-v.x,o.y-v.y)<85)o.nv=(o.nv??80)-(v.ar===2?11:8);return die.call(this,v,s,u)};
const ability=M.ability;M.ability=function(k,x,y,s=0){const ok=ability.call(this,k,x,y,s);if(ok&&k==='rally')for(const u of this.units)if(u.s===s){u.nv=Math.max(u.nv??80,85);if(u.rout&&!u.rout.ord)calm(this,u)}return ok};
/* a place to run to: a trench or cover behind you, or simply back */
function rear(b,u,far){
  const f=home(u.s);let best=null,m=-1e9;u.near=140;for(const o of b.units)if(o.s!==u.s&&up(o)&&seen(o))u.near=Math.min(u.near,hyp(o.x-u.x,o.y-u.y));
  const at=(x,y,k)=>{x=C(x,18,W-18);y=C(y,16,H-18);if(!b.ok(x,y,u.k)||b.cell(x,y)===3||b.units.some(o=>o!==u&&up(o)&&o.k!=='air'&&hyp(o.x-x,o.y-y)<16))return;const back=(y-u.y)*f;if(back<24)return;let foe=140;for(const o of b.units)if(o.s!==u.s&&up(o)&&seen(o))foe=Math.min(foe,hyp(o.x-x,o.y-y));if(foe<70&&foe<u.near-6)return;const z=k-Math.abs(back-far)*.5-Math.abs(x-u.x)*.3+foe*.4;if(z>m){m=z;best={x,y}}};
  for(const t of b.trenches)if(t.hp>0&&!(t.wait>0))at((t.a.x+t.z.x)/2,(t.a.y+t.z.y)/2,60);for(const w of b.works)if(w.s===u.s&&done(w)&&(w.k==='aid'||w.k==='nest'))at(w.a.x+12,w.a.y+f*14,56);
  for(let i=-3;i<=3;i++)for(const d of [far,far*.65]){const x=u.x+i*24,y=u.y+f*d;at(x,y,foot(u)&&S.cover(b,{x,y,s:u.s})?34:0)}
  return best||{x:u.x,y:C(u.y+f*far*.5,16,H-18)};
}
function run(b,u,ord){const p=rear(b,u,ord?115:90);u.rout={...p,ord,t0:b.t,until:b.t+(ord?7:5.5)};u.take=null;u.job=null;u.way=null;u.routeStops=null;if(u.mode==='job')u.mode='adv'}
function calm(b,u){const r=u.rout;u.rout=null;u.nv=Math.max(u.nv??80,r?.ord?u.nv??80:52);u.calm=b.t+9;if(!r)return;if(!r.ord)b.stats[u.s].rallied=(b.stats[u.s].rallied||0)+1;/* an order that came while it was running still stands */if(u.mode==='move'&&u.way?.length)return;/* a defender goes back to a sector that is still theirs */if(b.ty==='conq'&&u.s===1&&u.mode==='hold'&&b.posts.some((p,i)=>i>=b.sec&&p.o===1&&hyp(p.x-u.px,p.y-u.py)<150))return;if(u.mode==='hold'||u.mode==='move'||r.ord&&u.s===0&&b.c.me===0&&!b.c.auto0){u.mode='hold';u.px=u.x;u.py=u.y;u.hold=0;if(r.ord)u.manualHold=u.s===0&&b.c.me===0}}
/* an orderly withdrawal: smoke first, then back to the next cover while still shooting */
M.withdraw=function(u){if(!u||u.hp<=0||this.phase!=='fight'||u.k==='air'||u.t==='trk'||u.assist||u.down||u.offline>this.t)return'Order unavailable';if(u.wdCD>this.t)return'Smoke is being reloaded';if((u.s?u.y:H-u.y)<60)return'Already at the back';u.wdCD=this.t+22;S.order(this,u);this.zones.push({k:'smoke',x:u.x,y:u.y,r:44,t:5,s:u.s});this.emit('smoke',{x:u.x,y:u.y});run(this,u,1);return''};
function nerve(b,dt){
  for(const u of b.units){
    if(!up(u)||!foot(u)||!seen(u))continue;let n=u.nv??80;
    if(D.pinned(u))n-=2.6*dt;else if(D.pressed(u))n-=.7*dt;else if(b.t-u.hit>3)n+=3.2*dt;
    if(S.cover(b,u))n+=1.3*dt;
    if(u.t!=='rpg'&&b.units.some(v=>v.s!==u.s&&v.ar===2&&v.hp>0&&hyp(v.x-u.x,v.y-u.y)<70)&&!b.units.some(v=>v.s===u.s&&v.hp>0&&(v.t==='rpg'||v.ar===2)&&hyp(v.x-u.x,v.y-u.y)<90))n-=2.2*dt;
    if(b.buff[u.s]>0)n+=5*dt;u.nv=n=C(n,0,100);
    if(n>12||u.rout||u.calm>b.t||u.assist||u.t==='delta'||u.guard&&n>4)continue;
    /* it has had enough. Cut off, with the enemy all around, it gives up instead */
    let foes=0,mates=0;for(const v of b.units)if(v!==u&&up(v)&&v.k!=='air'&&seen(v)){const d=hyp(v.x-u.x,v.y-u.y);if(v.s===u.s){if(d<110)mates++}else if(d<125)foes++}
    if(!mates&&foes>0&&u.hp<u.mx*(foes>1?.7:.45)){yieldTo(b,u);continue}
    if(u.sw&&u.mode==='hunt'){u.nv=40;continue}
    b.stats[u.s].broke=(b.stats[u.s].broke||0)+1;b.emit('say',{x:u.x,y:u.y,x2:'Breaking',s:u.s});b.emit('broke',{s:u.s,t:u.t,x:u.x,y:u.y,why:b.units.some(v=>v.s!==u.s&&v.ar===2&&v.hp>0&&hyp(v.x-u.x,v.y-u.y)<80)?'a tank was on top of them':u.flk>b.t-4?'they were shot from behind':!S.cover(b,u)?'under fire with no cover':'too many losses'});run(b,u,0);
  }
}
function yieldTo(b,u){const s=1-u.s,n=b.ev.length;b.stats[u.s].taken=(b.stats[u.s].taken||0)+1;u.taken=1;if(u.ro)u.ro.taken=1;b.die(u,s,null);u.hp=0;u.gone=1;for(let i=b.ev.length-1;i>=n;i--)if(b.ev[i].k==='die')b.ev.splice(i,1);b.supply[s]+=15;b.emit('say',{x:u.x,y:u.y,x2:'Surrendered',s:u.s})}
const spd=M.spd;M.spd=function(u){return spd.call(this,u)*(u.snag>this.t?.24:1)*(u.jam>this.t?.2:1)*(u.rout&&!(u.sup>70)?1.2:1)};
/* ================= one fires, one moves ================= */
const unit_=M.unit_;M.unit_=function(u,dt){
  const r=u.rout;
  if(r&&u.hp>0&&!u.assist&&!u.down&&!(u.offline>this.t)){
    if(this.t>=r.until||hyp(r.x-u.x,r.y-u.y)<12)calm(this,u);
    else{u.sup=Math.max(0,(u.sup||0)-dt*16);u.cd-=dt;if(r.ord&&foot(u)&&u.cd<=0){const g=this.pick(u);if(g){u.tg=g;u.ta=Math.atan2(g.y-u.y,g.x-u.x);this.fire(u,g,hyp(g.x-u.x,g.y-u.y));u.cd*=1.8}}
      const m=u.mode;u.mode='rout';this.drift(u,r.x,r.y,dt);u.mode=m;if(m==='lane')u.ls=Math.max(8,u.ls-this.spd(u)*dt);return}}
  const q=u.bud;
  if(q&&u.tg&&(u.mode==='adv'||u.mode==='lane')&&foot(u)&&q.hp>0&&q.tg&&!q.rout&&!this.rush){if((Math.floor(this.t/2.2)+(u.id<q.id?0:1))%2){u.wait=0;u.go=Math.max(u.go,.5);u.covering=0}else{u.wait=Math.max(u.wait,.2);u.covering=this.t}}else u.covering=0;
  if(u.mode!=='lane'||!(u.calm>this.t))return unit_.call(this,u,dt);
  /* back to the road on foot, not in one leap */
  const x=u.x,y=u.y,z=unit_.call(this,u,dt),d=hyp(u.x-x,u.y-y),m=this.spd(u)*dt*1.6;if(d>m&&u.hp>0&&u.mode==='lane'){u.x=x+(u.x-x)*m/d;u.y=y+(u.y-y)*m/d}return z};
/* the half that stays keeps heads down for the half that goes */
const fire=M.fire;M.fire=function(u,g,d){const c=u.cd;fire.call(this,u,g,d);if(u.covering&&foot(g)&&u.cd>c)g.sup=Math.min(100,(g.sup||0)+2)};
function pairs(b){for(const u of b.units){if(u.bud&&(u.bud.hp<=0||u.bud.bud!==u||hyp(u.x-u.bud.x,u.y-u.bud.y)>120))u.bud=null}for(const u of b.units){if(u.bud||!foot(u)||!up(u)||u.t==='med')continue;let m=85,k=null;for(const v of b.units)if(v!==u&&v.s===u.s&&!v.bud&&foot(v)&&up(v)&&v.t!=='med'&&v.mode===u.mode){const d=hyp(u.x-v.x,u.y-v.y);if(d<m){m=d;k=v}}if(k){u.bud=k;k.bud=u}}}
/* ================= generals ================= */
const PLAN={center:'Straight up the middle',left:'A hook around one side',right:'A hook around one side',pincer:'Both sides at once',wait:'Dig in, then strike back'};D.PLANS=PLAN;
function choose(b,s){const U=b.c.sides[s].units,n=U.length||1,sh=L=>U.filter(u=>L.includes(u.t)).length/n,fast=sh(['rec','ifv','air','helo','scout','swarm','patrol','delta','ranger']),slow=sh(['def','art','battery','mortar','rpg']),r=b.tr;
  return{k:r.weighted(['center','left','right','pincer','wait'],k=>({center:1+sh(['arm','walker'])*3,left:.9+fast*2,right:.9+fast*2,pincer:n>7?.9+fast*2:.2,wait:b.ty==='field'&&s===1&&b.c.me===0?.5+slow*3:0})[k]),n:0}}
/* what beats what they have on the field */
D.counter=(b,s,t)=>{if(off(b))return 1;let a=0,f=0,m=0,n=0;for(const u of b.units)if(u.s!==s&&u.hp>0&&u.t!=='trk'){n++;if(u.ar===2)a++;else if(u.k==='air')f++;else if(u.ar===0)m++}if(n<2)return 1;a/=n;f/=n;m/=n;return t==='rpg'?1+a*3.4+f*2.4:t==='arm'?1+a*.8-f*.6:t==='def'?1+f*2.6+m*.5:t==='art'||t==='mortar'||t==='battery'?1+m*1.1:t==='air'||t==='helo'?1+a*1.2-f*.5:t==='swarm'?1+m:1};
const start=M.start;M.start=function(){
  if(this.phase==='deploy'&&!off(this)){
    const gen=s=>s===1||this.c.me!==0||this.c.auto0;
    if(this.ty==='field')for(const s of [0,1])if(gen(s))this.plan[s]=choose(this,s);
    if(this.ty==='conq'){this.plan[1]={k:'wait',n:0};const deep=this.hard>=1.499&&this.c.me===0&&!this.c.hq?2.1:1;/* badly outgunned defenders have dug in deeper */this.posts.forEach((p,i)=>fortify(this,1,p,[60,80,65][i]*deep,[['wire','nest'],['hog','nest','wire'],['nest','mine','wire']][i].concat(deep>1?['trench','nest','hog']:[])))}
    else if(this.plan[1]?.k==='wait')fortify(this,1,{x:260,y:150},130,['trench','nest','wire','trench','hog']);
    if(this.c.me!==0||this.c.auto0){if(this.ty==='city'||this.ty==='fort'){const g=this.ty==='fort'?500:560;for(const l of this.lanes.slice(0,2)){const p=l.pts.find(p=>p[1]>g)||l.pts[l.pts.length>>1];fortify(this,0,{x:p[0],y:p[1]},60,['nest','wire'])}}}
  }
  const n=this.units.length;start.call(this);
  if(this.plan?.[1]?.k==='wait'&&this.ty==='field'){this.stance[1]='def';this.back=this.tr.r(28,42)}
  return n;
};
/* squads go forward together, not one by one */
const place=M.aiPlace;M.aiPlace=function(s,keep){
  const n=this.units.length,ok=place.call(this,s,keep);if(!ok||off(this)||this.units.length<=n)return ok;const u=this.units[this.units.length-1],p=this.plan?.[s];
  if(s===1&&p&&u.k!=='air'){const back=u.arc||u.t==='sup'||u.t==='med',r=this.tr;for(let i=0;i<8;i++){const x=C(260+(u.wing||0)*165+r.r(-62,62),24,W-24),y=back?r.r(26,64):r.r(112,176);if(!this.ok(x,y,u.k)||this.cell(x,y)===3||this.units.some(o=>o!==u&&o.hp>0&&hyp(o.x-x,o.y-y)<(u.r+o.r)*.82))continue;u.x=u.px=x;u.y=u.py=y;const e=this.ev[this.ev.length-1];if(e?.k==='drop'){e.x=x;e.y=y}break}}
  if(this.ty==='field'&&this.phase==='fight'&&u.mode==='adv'&&!u.arc&&u.k!=='air'){u.mode='hold';u.px=u.x;u.py=u.y;u.form=this.t+1e-3}
  return ok};
const brain=M.brain;M.brain=function(s,dt){
  brain.call(this,s,dt);const a=this.ai[s];if(off(this)||(a.tc=(a.tc??1.5)-dt)>0)return;a.tc=1.4;const r=this.tr,mine=this.units.filter(u=>u.s===s&&up(u)&&u.t!=='trk');
  const L=mine.filter(u=>u.form);if(L.length&&(L.length>2||L.some(u=>this.t-u.form>7)))for(const u of L){u.form=0;if(this.stance[s]==='adv'&&u.mode==='hold')u.mode='adv'}
  /* the blow after the wait */
  if(s===1&&this.back&&this.t>this.back){this.back=0;const p=this.plan[1];p.k=r.pick(['center','left','right']);p.n=0;for(const u of mine)u.wing=p.k==='left'?-1:p.k==='right'?1:0;this.order(1,'adv');this.told=0;this.emit('plan',{p:p.k,back:1})}
  /* the badly hurt go back once, if there is somebody back there to help them */
  if(mine.some(u=>u.t==='med')||this.works.some(w=>w.s===s&&w.k==='aid'&&done(w)))for(const u of mine)if(foot(u)&&!u.wdone&&u.hp<u.mx*.34&&u.tg&&u.mode==='adv'){u.wdone=1;this.withdraw(u);break}
  /* smoke for a push that has stopped */
  if(s===1&&!this.wv&&!((a.smk||0)>this.t)){const P=mine.filter(u=>u.mode==='adv'&&D.pressed(u));for(const u of P){const n=P.filter(v=>hyp(v.x-u.x,v.y-u.y)<70);if(n.length>1){a.smk=this.t+34;this.ability('smoke',D.sum(n.map(v=>v.x))/n.length,D.sum(n.map(v=>v.y))/n.length,1);break}}}
  /* a sector that is about to fall gets help from the one behind it, once */
  if(s===1&&this.ty==='conq'&&this.sec<2&&this.posts[this.sec].v>-.55&&!(this.help>this.sec)){this.help=this.sec+1;const p=this.posts[this.sec],Q=mine.filter(u=>u.sec===this.sec+1&&!u.guard&&!u.arc&&u.k!=='air'&&u.t!=='def').sort((x,y)=>hyp(x.x-p.x,x.y-p.y)-hyp(y.x-p.x,y.y-p.y)).slice(0,2);for(const u of Q){this.move(u,C(p.x+r.r(-60,60),24,W-24),C(p.y-r.r(10,46),20,H-20));u.sec=this.sec}if(Q.length)this.emit('plan',{p:'help'})}
};
/* attackers pick a road for every wave: most of it goes where you are thinnest, the rest keeps you guessing. Armor first, guns and trucks last */
const FRONT={jug:0,arm:1,walker:1,ifv:2,def:2,rec:3,art:6,battery:6,mortar:5,sup:7,med:7};
const wave=M.spawnWave;M.spawnWave=function(){wave.call(this);if(off(this)||this.ty==='conv'||this.lanes.length<2)return;
  const r=this.tr,D0=this.lanes.map(l=>{let n=1;for(const u of this.units)if(u.s===0&&up(u)&&u.k!=='air'){let m=1e9;for(let i=0;i<l.pts.length;i+=4)m=Math.min(m,hyp(l.pts[i][0]-u.x,l.pts[i][1]-u.y));if(m<95)n+=T[u.t].c/60*u.hp/u.mx}for(const w of this.works)if(w.s===0&&done(w)){let m=1e9;for(let i=0;i<l.pts.length;i+=4)m=Math.min(m,seg({x:l.pts[i][0],y:l.pts[i][1]},w));if(m<60)n+=.8}return n});
  this.main=r.chance(.62)?D0.indexOf(Math.min(...D0)):r.i(0,this.lanes.length-1);this.q.sort((a,b)=>(FRONT[a[0].t]??4)-(FRONT[b[0].t]??4));
  if(this.units.some(u=>u.s===0&&u.hp>0&&u.spot)){const x=this.lanes[this.main].pts[Math.floor(this.lanes[this.main].pts.length*.35)][0];this.emit('plan',{p:x<200?'left':x>320?'right':'center',wave:1})}};
const spawn=M.spawnOne;M.spawnOne=function(q){const e=spawn.call(this,q);if(!off(this)&&this.main!==undefined&&e.mode==='lane'&&this.tr.chance(.7)&&e.lane!==this.main){const p=this.lanes[this.main].pts[0];e.lane=this.main;e.x=e.px=p[0];e.y=e.py=p[1]-10}return e};
/* ---------- the clock ---------- */
const step=M.step;M.step=function(dt){step.call(this,dt);if(this.phase!=='fight'||!this.works)return;
  for(const t of this.trenches)if(t.wait>0)t.wait=Math.max(0,t.wait-dt);
  if(this.tk%3===0)works(this,dt*3);if(off(this))return;if(this.tk%15===0)nerve(this,dt*15);if(this.tk%45===0)pairs(this);
  /* what your scouts make of it. Without scouts you see it when it is under way */
  const p=this.plan[1];if(p&&!this.told&&this.ty==='field'&&this.t>(this.units.some(u=>u.s===0&&u.hp>0&&u.spot)?5:22)){this.told=1;this.emit('plan',{p:p.k})}};
const mood=D.mood;D.mood=(b,u)=>u.rout?(u.rout.ord?'Withdrawing':'Broken'):mood(b,u)||(foot(u)&&(u.nv??80)<34?'Shaken':'');
})(globalThis.D=globalThis.D||{});
