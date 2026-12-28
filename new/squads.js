/* Squad decisions run on the fixed battle clock. The renderer never chooses
   a destination, spends supply, or resolves a casualty. */
(function(D){
'use strict';
const {hypot}=Math,C=D.clamp,W=520,H=820,cost=20,limit=6,ENG=90;
/* engineer points only pay for building, and they go first */
const purse=(b,s)=>b.supply[s]+(b.eng?.[s]||0);
const pay=(b,s,c)=>{const f=Math.min(b.eng?.[s]||0,c);if(f)b.eng[s]-=f;b.supply[s]-=c-f;b.spent[s]+=c-f;return f};
const repay=(b,s,c,f=0)=>{if(f)b.eng[s]+=f;b.supply[s]+=c-f;b.spent[s]-=c-f};

const foot=u=>u.ar===0&&(u.k==='foot'||u.k==='swim');
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const alive=u=>u&&u.hp>0&&!u.gone;
const lerp=(a,b,t)=>({x:D.lerp(a.x,b.x,t),y:D.lerp(a.y,b.y,t)});
const inside=p=>p.x>=7&&p.x<W-7&&p.y>=7&&p.y<H-7;
function init(b){b.eng=b.c.endless||b.c.drill?[0,0]:[ENG,ENG];
  b.trenches=[];b.casualties=[];b.wrecks=[];
  for(const f of b.stats)Object.assign(f,{shelter:0,evade:0,dug:0,losses:0,rescued:0,rope:0,carry:0,drag:0});
}
function nearest(p,t){
  const a=t.a,z=t.z,dx=z.x-a.x,dy=z.y-a.y;
  return lerp(a,z,C(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1));
}
function plan(b,s,start,end=start){
  let a={x:start.x,y:start.y},z={x:end.x,y:end.y};
  if(dist(a,z)<12){a.x-=40;z.x+=40}
  for(const p of [a,z])for(const t of b.trenches)for(const e of [t.a,t.z])
    if(dist(p,e)<13)Object.assign(p,e);
  if(dist(a,z)>140)z=lerp(a,z,140/dist(a,z));
  const t={a,z,s,hp:100},bad=reason=>({...t,reason});
  const live=b.phase!=='deploy';if(live&&!D.works)return bad('Build before the battle');
  if(b.stats[s].dug>=limit)return bad('Six trenches built');
  if(purse(b,s)<cost)return bad('Need 20 supply');
  const len=dist(a,z);
  if(!(len>=22))return bad('Drag a longer line');
  const n=Math.ceil(len/5);
  let overlap=0;
  for(let i=0;i<=n;i++){
    const p=lerp(a,z,i/n),{x,y}=p;
    if(live){const e=D.works.may(b,s,p);if(e)return bad(e)}else if(!inside(p)||!(s===0?b.zone(x,y):b.ty==='conq'?y<640:y<230))return bad('Stay in your deployment zone');
    if([3,4,6,7,8].includes(b.cell(x,y))||b.bridges.some(([bx,by,h])=>Math.abs(x-bx)<17&&y>=by-10&&y<by+h))
      return bad('Avoid buildings, water, marsh and rocks');
    if((b.core&&dist(p,b.core)<40)||b.hq?.some(h=>dist(p,h)<38))return bad('Keep the base clear');
    if(b.trenches.some(q=>dist(nearest(p,q),p)<12))overlap++;
  }
  if(overlap>Math.max(4,n*.55))return bad('Trenches already cover this line');
  return t;
}
function dig(b,s,a,z){
  const t=plan(b,s,a,z);
  if(t.reason)return t.reason;
  t.free=pay(b,s,cost);b.stats[s].dug++;if(b.phase==='fight')t.wait=t.T=6;b.trenches.push(t);
  return '';
}
function undo(b){
  if(b.phase!=='deploy')return false;
  for(let i=b.trenches.length-1;i>=0;i--)if(b.trenches[i].s===0){
    const [t]=b.trenches.splice(i,1);b.stats[0].dug--;repay(b,0,cost,t.free);return true;
  }
  return false;
}
function start(b){
  // A defending commander can invest the same supply as the player.
  if(b.ty==='conq'){
    for(const u of b.units)if(u.s===1&&foot(u)&&b.stats[1].dug<2){
      if(dig(b,1,u))dig(b,1,{x:u.x-22,y:u.y-8},{x:u.x+22,y:u.y+8});
    }
  }
}
function blast(b,p){
  if(!(p.arc||p.bomb||p.weapon))return;
  const pos={x:p.tx,y:p.ty};
  for(const t of b.trenches)if(t.hp>0&&dist(pos,nearest(pos,t))<=p.spl*.72){
    t.hp=Math.max(0,t.hp-(p.bomb?55:35));
    if(!t.hp&&b.stats[t.s]){b.stats[t.s].losses++;b.emit('say',{x:p.tx,y:p.ty,x2:'Trench lost',s:t.s})}
  }
}
function wreck(b,u){
  if(u.k==='air'||u.ar<1||!inside(u))return;
  b.wrecks.push({x:u.x,y:u.y,a:u.a,until:b.t+22});
  if(b.wrecks.length>24)b.wrecks.shift();
}
function cover(b,p){
  for(const t of b.trenches)if(t.hp>0&&!(t.wait>0)&&dist(p,nearest(p,t))<15)return 'Trench';
  if(D.works?.cover(b,p))return 'Gun nest';
  const v=b.cell(p.x,p.y);
  if(v===4)return 'Buildings';
  if(v===8)return 'Rubble';
  if(v===1)return 'Trees';
  if(b.wrecks.some(r=>r.until>b.t&&dist(p,r)<24))return 'Wreck';
  if(b.cell(p.x+16,p.y)===7||b.cell(p.x-16,p.y)===7||b.cell(p.x,p.y+16)===7||b.cell(p.x,p.y-16)===7)return 'Rocks';
  return '';
}
function protection(b,u,k){
  if(D.urban?.light(u)&&D.urban.houseAt(b,u.x,u.y)>=0)return Math.min(.64,k);
  if(!foot(u))return k;
  const c=cover(b,u);
  return c==='Trench'||c==='Gun nest'?Math.min(b.bust?.82:.59,k):c==='Wreck'||c==='Rocks'?Math.min(.78,k):k;
}
function clear(b,a,z,k){
  const n=Math.ceil(dist(a,z)/5);
  for(let i=1;i<=n;i++){const p=lerp(a,z,i/n);if(!b.ok(p.x,p.y,k))return false}
  return true;
}
const danger=(b,p)=>b.fires.some(f=>dist(p,f)<f.r+6)||b.warn.some(f=>dist(p,f)<55);
const weight={Trench:64,'Gun nest':60,Buildings:50,Rubble:46,Trees:44,Wreck:41,Rocks:37};
function shelter(b,u,r,avoid,evac=false){
  let best=null,score=-Infinity;
  function consider(p){
    const d=dist(u,p);
    if(d>r||d<5||!inside(p)||danger(b,p)||!b.ok(p.x,p.y,u.k))return;
    if(avoid&&dist(p,avoid)<dist(u,avoid)+10)return;
    const kind=cover(b,{x:p.x,y:p.y,s:u.s});
    if(!kind&&!avoid&&!evac)return;
    if(u.mode==='hold'&&!evac&&!avoid&&hypot(p.x-u.px,p.y-u.py)>45)return;
    const back=(p.y-u.y)*(u.s?-1:1);
    const scoreHere=(weight[kind]||0)-d*.5+(avoid?dist(p,avoid)*.65:0)+(evac?back*.55:u.mode==='adv'?-back*.55:0);
    if(scoreHere<=score||!clear(b,u,p,u.k))return;
    if(b.units.some(a=>a!==u&&alive(a)&&a.k!=='air'&&(a.x-p.x)**2+(a.y-p.y)**2<324))return;
    score=scoreHere;best={x:p.x,y:p.y,kind};
  }
  for(const t of b.trenches)if(t.hp>0)consider(nearest(u,t));
  for(const w of b.wrecks)if(w.until>b.t)consider(w);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    for(const d of [r*.52,r])consider({x:u.x+d*Math.cos(a),y:u.y+d*Math.sin(a)});
  }
  return best;
}
function cancel(u){
  u.take=null;
  if(u.assist){u.assist.helper=null;u.assist.failed=true;u.assist=null}
}
function order(b,u){
  u.routeStops=null;u.manualHold=false;
  u.breachHouse=u.shelterHouse=null;cancel(u);u.autonomy=b.t+1.1;
}
function free(b,u){
  return alive(u)&&u.breachHouse==null&&foot(u)&&u.mode!=='ret'&&u.mode!=='move'&&!(u.autonomy>b.t)&&!(u.offline>b.t)&&!u.assist&&!u.rout;
}
function decide(b,u){
  if(!inside(u)||u.take||u.nextCover>b.t||u.breachHouse!=null)return;
  const vehicle=D.urban?.light(u);
  if(vehicle){
   if(u.hp<=0||u.mode==='move'||u.mode==='ret'||u.autonomy>b.t||u.offline>b.t||
    !(u.tg||u.hit>0&&b.t-u.hit<2.4)||D.urban.houseAt(b,u.x,u.y)>=0)return;
   const i=D.urban.nearestHouse(b,u.x,u.y,56),h=b.houses[i];u.nextCover=b.t+1;
   if(!h||h[6]<h[7]*.28)return;
   const p={x:Math.floor(h[0]/20)*20+10,y:Math.floor(h[1]/20)*20+10};
   if(danger(b,p)||!clear(b,u,p,u.k)||b.units.some(v=>v!==u&&alive(v)&&v.k!=='air'&&(v.x-p.x)**2+(v.y-p.y)**2<324))return;
   u.take={...p,kind:'Buildings',until:b.t+3.6};u.nextCover=b.t+6;
   return;
  }
  if(!free(b,u))return;
  const avoid=b.warn.find(w=>dist(w,u)<55)||b.fires.find(f=>dist(f,u)<f.r+6)||
    b.proj.find(p=>p.s!==u.s&&(p.bomb||p.arc||p.weapon)&&p.t<1.8&&p.t>.35&&hypot(p.tx-u.x,p.ty-u.y)<p.spl*.84);
  const threatened=u.tg||(u.hit>0&&b.t-u.hit<2.4);
  if(!avoid&&(!threatened||cover(b,u)))return;
  u.nextCover=b.t+.55;
  const target=shelter(b,u,avoid?42:u.mode==='hold'?38:48,avoid?.tx!=null?{x:avoid.tx,y:avoid.ty}:avoid);
  if(!target)return;
  u.take={...target,evade:!!avoid,until:b.t+(avoid?1.9:2.9)};
  u.nextCover=b.t+(avoid?2.6:5.5);
  if(avoid)b.stats[u.s].evade++;
}
function steer(b,u,dt){
  const p=u.take;if(!p)return false;
  if(p.kind==='Buildings'&&b.cell(p.x,p.y)!==4){u.take=null;u.nextCover=0;return false}
  if(b.t>=p.until||u.mode==='move'||u.mode==='ret'||(!p.evade&&danger(b,p))){u.take=null;return false}
  if(dist(u,p)>3)b.go(u,p.x,p.y,dt*(p.evade?1.43:1));
  else if(!p.set){
    p.set=true;
    if(cover(b,u))b.stats[u.s].shelter++;
    if(u.mode==='hold'){u.px=u.x;u.py=u.y;u.take=null}
  }
  return true;
}
function helper(b,patient){
  let best=null,value=Infinity;
  for(const u of b.units){
    if(u===patient||u.s!==patient.s||!free(b,u)||u.hp<u.mx*.22||!inside(u))continue;
    const d=dist(u,patient),med=u.t==='med';
    if(d>(med?150:76)||d-(med?85:0)>=value||!clear(b,u,patient,u.k))continue;
    best=u;value=d-(med?85:0);
  }
  return best;
}
function assign(b,c,h){
  c.helper=h;h.assist=c;h.take=null;h.tg=null;c.progress=0;
  const d=dist(h,c.unit),med=h.t==='med';
  c.method=(c.failed||!med)&&d>=28&&d<=76?'rope':med&&h.hp>h.mx*.5?'carry':'drag';
  c.stage=c.method==='rope'?'pull':'reach';
  c.from={x:c.unit.x,y:c.unit.y};
}
function fall(b,v,s,source){
  cancel(v);
  if(!foot(v)||v.aided||v.rv||!inside(v)||b.phase!=='fight'||v.mode==='ret')return false;
  const h=helper(b,v);
  const c={unit:v,s,source,until:b.t+13,helper:null,failed:false};
  v.aided=true;v.tg=null;v.down=true;
  b.casualties.push(c);if(h)assign(b,c,h);
  return true;
}
function resolve(b,c,saved){
  const h=c.helper,u=c.unit;u.down=false;
  if(h)h.assist=null;
  b.casualties.splice(b.casualties.indexOf(c),1);
  if(!saved){b.die(u,c.s,c.source);return}
  const f=b.stats[u.s];f.rescued++;f[c.method]++;
  u.hp=u.mx*(h.t==='med'?.38:.24);u.nv=Math.max(u.nv??80,50);u.rout=null;u.hit=b.t;u.cd=.9;u.brk=0;u.think=0;u.hold=0;
  u.px=u.x;u.py=u.y;u.way=null;u.dead=0;
  if(u.mode!=='lane'&&u.mode!=='hunt')u.mode=b.stance[u.s]==='adv'?'adv':'hold';
  if(!b.units.includes(u))b.units.push(u);
  b.emit('say',{x:u.x,y:u.y,x2:'Rescued',s:u.s});
}
function tick(b,dt){
  if(b.tk%15===0)b.wrecks=b.wrecks.filter(r=>r.until>b.t);
  for(const c of b.casualties.slice()){
    if(b.t>=c.until){resolve(b,c,false);continue}
    let h=c.helper;
    const u=c.unit;
    if(!alive(h)||h.mode==='ret'||h.mode==='move'||h.offline>b.t){
      if(h)cancel(h);
      h=helper(b,u);if(!h)continue;
      assign(b,c,h);
    }
    const d=dist(h,u);
    if(c.stage==='reach'){
      if(d>13){b.go(h,u.x,u.y,dt);continue}
      c.dest=shelter(b,h,42,null,true)||{x:h.x,y:h.y};
      c.stage='pull';c.from={x:u.x,y:u.y};
    }
    if(c.stage==='pull'){
      if(c.method==='carry'&&h.hp<=h.mx*.5)c.method='drag';
      if(c.method==='rope'){
        c.progress=Math.min(1,c.progress+dt/2.45);
        const p=lerp(c.from,h,c.progress*.88);
        if(!clear(b,u,p,u.k))continue;
        u.x=p.x;u.y=p.y;
        if(c.progress<1)continue;
      }else{
        if(!clear(b,h,c.dest,u.k))c.dest={x:h.x,y:h.y};
        const x=h.x,y=h.y;b.go(h,c.dest.x,c.dest.y,dt*(c.method==='carry'?.76:.55));
        u.x+=h.x-x;u.y+=h.y-y;
        if(dist(h,c.dest)>3)continue;
      }
      c.stage='treat';c.progress=0;
    }
    if(c.stage==='treat'){
      c.progress+=dt/(h.t==='med'?1.1:1.7);
      if(c.progress>=1)resolve(b,c,true);
    }
  }
  // Nearby infantry can patch up a buddy between engagements.
  if(b.tk%30===0){
    const available=b.units.filter(u=>foot(u)&&alive(u)&&!u.down&&!u.assist&&!u.tg&&u.mode!=='ret'&&!(u.hit>b.t-4));
    const busy=new Set();
    for(const patient of available){
      if(busy.has(patient)||patient.hp>=patient.mx*.65)continue;
      const buddy=available.find(u=>u!==patient&&u.s===patient.s&&!busy.has(u)&&dist(u,patient)<28&&clear(b,u,patient,u.k));
      if(!buddy)continue;
      busy.add(patient);busy.add(buddy);
      patient.hp=Math.min(patient.mx*.65,patient.hp+patient.mx*.03);
      patient.bandaged=b.t+1.1;
    }
  }
  for(const u of b.units)if((b.tk+u.id)%9===0&&(foot(u)||D.urban?.light(u)))decide(b,u);
}
function finish(b){
  for(const c of b.casualties.slice())resolve(b,c,false);
}
function report(b,lines){
  const pair=k=>b.stats.map(f=>f[k]).join(' / ');
  lines.splice(3,0,'Squads rescued '+pair('rescued'),'Reached cover '+pair('shelter')+' · Dodges '+pair('evade'),
    'Trenches built '+pair('dug')+' · Destroyed '+pair('losses'));
  if(b.stats.some(f=>f.rescued))lines.push('Stretcher '+pair('carry')+' · Drag '+pair('drag')+' · Rope '+pair('rope'));
}
// A short, repeatable opening for Quick battle. Casualties use the same
// damage, availability, movement and time limits as any other engagement.
function drill(){
  const side=(name,i)=>({name,col:D.NCOL[i][0],col2:D.NCOL[i][1],res:3,
    units:D.standArmy().map((u,j)=>({...u,i:name+j}))});
  const b=new D.Battle({seed:'rescue',type:'city',terr:'plains',river:false,me:0,drill:true,
    sides:[side('Harbor',3),side('Ridge',0)]});
  for(const [t,x,y,wound] of [['inf',135,360,1],['med',140,470],['inf',395,380,1],['inf',415,445]]){
    const u=b.deploy(t,x,y);
    if(wound)u.drill=true;
  }
  dig(b,0,{x:80,y:415},{x:205,y:415});dig(b,0,{x:352,y:445},{x:468,y:445});
  return b;
}
D.squads={pay,repay,purse,drill,init,start,plan,dig,undo,cost,cover,protection,blast,wreck,steer,order,fall,tick,finish,report,foot};
})(globalThis.D);
