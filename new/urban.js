/* ==== urban.js ==== Buildings, carriers, grenades and rockets on the tactical field.
   Runs on the fixed battle clock and the battle's own random numbers, so 2D,
   3D and headless runs of the same seed agree. Extra buildings use a separate
   stream so the rest of a battle draws the same numbers it always did. */
(function(D){
'use strict';
const C=D.clamp,W=520,H=820,G=20,GX=W/G,GY=H/G,hyp=Math.hypot,B=D.Battle.prototype,T=D.BU;
const foot=u=>u.ar===0&&(u.k==='foot'||u.k==='swim');
const throwers=['inf','marine',...D.special,'fbi'];
/* ---------------- buildings ---------------- */
function build(b){
 if(b.c.endless||b.c.drill||b.terra&&b.terra.k!=='country')return;
 const r=new D.Rng('urban:'+b.c.seed),tr=b.c.terr||'plains',thin=['mount','tundra','marsh'].includes(tr)?.6:1,mine=b.urbanCells=[];
 const town=(cx,cy,n,rad)=>{
  n=Math.max(1,Math.round(n*thin));
  for(let i=0;i<n*5&&b.houses.length<90&&n>0;i++){
   const a=r.r(0,6.28),d=Math.sqrt(r.f())*rad,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.8;
   if(x<20||x>W-20||y<20||y>H-8)continue;
   const z=b.cell(x,y);if([3,4,5,6,7].includes(z))continue;
   if(b.houses.some(h=>hyp(h[0]-x,h[1]-y)<27))continue;
   b.houses.push([x,y,r.i(13,21),r.i(12,19),r.i(0,3),r.r(-.3,.3)]);b.set(x,y,4);mine.push([x,y]);n--;
  }
 };
 if(b.ty==='field'){town(r.r(130,390),r.r(340,480),6,72);town(r.r(60,460),r.r(200,300),2,30);town(r.r(60,460),r.r(560,660),2,30)}
 else if(b.ty==='skir'){for(const p of b.posts)town(p.x+(r.chance(.5)?-1:1)*r.r(62,92),p.y+r.r(-40,40),2,24)}
 else if(b.ty==='conq'){if(!b.c.city)for(const p of b.posts.slice(1))town(C(p.x+r.r(-90,90),60,W-60),p.y+r.r(40,80),3,48)}
 else if(b.ty==='city')town(r.r(130,390),r.r(400,560),4,80);
 else if(b.ty==='fort')town(260+(r.chance(.5)?-1:1)*r.r(140,200),r.r(560,700),3,40);
 else if(b.ty==='conv'){const L=b.lanes[0];for(const f of [.3,.62]){const p=D.along(L,L.L*f);town(p[0]+(r.chance(.5)?-1:1)*44,p[1],2,24)}}
}
function init(b){
 b.hmap=new Int16Array(GX*GY).fill(-1);
 const at=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1);
 b.houses.forEach((h,i)=>{h[6]=h[7]=Math.round(60+h[2]*h[3]*.32);b.hmap[at(h[0],h[1])]=i});
 /* a building cleared away for a base leaves open ground, not invisible walls */
 for(const [x,y] of b.urbanCells||[])if(b.hmap[at(x,y)]<0&&b.cell(x,y)===4)b.set(x,y,0);
 for(let i=0;i<b.g.length;i++)if(b.g[i]===4&&b.hmap[i]<0)b.g[i]=0;
 for(const f of b.stats)Object.assign(f,{grenades:0,rockets:0,downed:0,collapsed:0,dismounts:0});
}
const cellOf=(x,y)=>C(Math.floor(y/G),0,GY-1)*GX+C(Math.floor(x/G),0,GX-1);
function houseAt(b,x,y){
 if(!b.hmap)return -1;
 const i=b.hmap[cellOf(x,y)];
 return i>=0&&b.houses[i]?.[6]>0?i:-1;
}
const light=u=>u.t==='rec'||u.t==='ifv'||u.t==='patrol';
const heavy=u=>u.t==='rpg'||u.t==='arm'||u.t==='jug';
const shelter=u=>foot(u)||light(u);
function nearestHouse(b,x,y,r=24){
 let best=-1,m=r*r;
 for(let i=0;i<b.houses.length;i++){
  const h=b.houses[i],d=(h[0]-x)**2+(h[1]-y)**2;
  if(h[6]>0&&d<m){best=i;m=d}
 }
 return best;
}
function orderHouse(b,u,i){
 const h=b.houses[i];
 if(b.phase!=='fight'||!h||h[6]<=0||u.hp<=0||u.offline>b.t||u.down)return 'Order unavailable';
 if(heavy(u)){
  if(hyp(h[0]-u.x,h[1]-u.y)>u.rg)return 'Out of range · drag closer';
  if(b.units.some(v=>v.s===u.s&&v.hp>0&&v.k!=='air'&&hyp(v.x-h[0],v.y-h[1])<20))return 'Friendly troops in the blast area';
  D.squads.order(b,u);u.breachHouse=i;u.mode='hold';u.px=u.x;u.py=u.y;u.way=null;
  return 'Firing on building';
 }
 if(!shelter(u))return 'Select infantry or light vehicles';
 if(b.units.some(v=>v!==u&&v.k!=='air'&&v.hp>0&&houseAt(b,v.x,v.y)===i))return 'Building occupied';
 // Cell center keeps the final movement tolerance inside the protected tile.
 const x=Math.floor(h[0]/G)*G+10,y=Math.floor(h[1]/G)*G+10;
 b.move(u,x,y);u.shelterHouse=i;
 return 'Moving to cover';
}
function breach(b,u,dt){
 const h=b.houses[u.breachHouse];
 if(!h||h[6]<=0||hyp(h[0]-u.x,h[1]-u.y)>u.rg+2||
   b.units.some(v=>v.s===u.s&&v.hp>0&&v.k!=='air'&&hyp(v.x-h[0],v.y-h[1])<20)){
  u.breachHouse=null;u.think=0;return false;
 }
 if(u.offline>b.t||u.down||u.assist)return true;
 u.cd-=dt;u.ta=D.turn(u.ta,Math.atan2(h[1]-u.y,h[0]-u.x),dt*7);
 if(u.cd<=0){
  const t=hyp(h[0]-u.x,h[1]-u.y)/u.sh;
  u.fl=b.t;u.cd=1/(u.rt*D.fieldRate(b,u)*(1+(u.fb||0)+(b.buff[u.s]>0?.3:0)));
  b.proj.push({x:u.x,y:u.y,tx:h[0],ty:h[1],dm:u.dm,spl:u.spl||10,s:u.s,u,t,T:t,vs:D.shellVs(u),rk:u.t==='rpg',breach:true});
  if(u.t==='rpg')b.stats[u.s].rockets++;
  b.emit(u.t==='rpg'?'rpg':'cannon',{x:u.x,y:u.y,a:u.ta,r:u.r,s:u.s});
 }
 return true;
}
function collapse(b,i,s){
 const h=b.houses[i];if(!h||!(h[6]>0))return;
 h[6]=0;b.set(h[0],h[1],8);b.flow={};
 b.stats[s]&&(b.stats[s].collapsed++);
 b.emit('collapse',{x:h[0],y:h[1],w:h[2],h:h[3],a:h[5],i});
 for(const u of b.units)if(u.hp>0&&u.k!=='air'&&hyp(u.x-h[0],u.y-h[1])<18)b.hurt(u,u.mx*(foot(u)?.22:.08),s,null);
}
function damageHouse(b,i,v,s){
 const h=b.houses[i];if(!h||!(h[6]>0)||!(v>0))return;
 if(h[6]-v>0){h[6]-=v;return}
 collapse(b,i,s);
}
/* explosions and heavy shells wear buildings down */
function hitHouses(b,p){
 if(!b.hmap||!b.houses.length)return;
 const reach=p.spl+14,mult=p.breach?(p.rk?2.25:1.55):p.bomb?1.3:p.arc?1:p.lob?.6:p.rk?1.6:p.u&&heavy(p.u)?1.15:.5;
 for(let i=0;i<b.houses.length;i++){
  const h=b.houses[i];if(!(h[6]>0))continue;
  const dx=h[0]-p.tx,dy=h[1]-p.ty;if(dx*dx+dy*dy>reach*reach)continue;
  const d=Math.sqrt(dx*dx+dy*dy);
  damageHouse(b,i,p.dm*mult*C(1.1-d/reach,.2,1),p.s);
 }
}
/* ---------------- grenades ---------------- */
function grenade(b,u,dt){
 u.gcd=(u.gcd??b.r.r(1.5,4.5))-dt;
 if(u.gcd>0)return;
 let best=null,m=1e9;
 for(const v of b.units){
  if(v.s===u.s||v.hp<=0||v.k==='air'||v.ar>=3||v.ls<0||v.down)continue;
  const d2=(v.x-u.x)**2+(v.y-u.y)**2;if(d2>5476||d2<196)continue;
  const d=Math.sqrt(d2);
  const z=d-(b.cell(v.x,v.y)===4||D.squads.cover(b,v)==='Trench'?30:0);
  if(z<m){m=z;best=v}
 }
 if(!best){u.gcd=.6;return}
 const ai=!!b.c.sides[u.s].ai,sp=ai?4:10,t=.7,q=u.dm/(T[u.t]?.dm||T.inf.dm);
 b.proj.push({x:u.x,y:u.y,tx:best.x+b.r.r(-sp,sp),ty:best.y+b.r.r(-sp,sp),t,T:t,dm:24*q*(ai?1.2:1),spl:22,s:u.s,vs:[1,.7,.25,0],lob:1,u});
 u.gcd=(ai?5.6:6.8)+b.r.r(0,2.4);
 b.stats[u.s].grenades++;
 b.emit('toss',{x:u.x,y:u.y,s:u.s});
}
/* ---------------- carriers ---------------- */
function dismount(b,u,force=false){
 const near=b.units.some(v=>v.s!==u.s&&v.hp>0&&v.k!=='air'&&!(v.ls<0)&&hyp(v.x-u.x,v.y-u.y)<165);
 if(!force&&!near&&u.hp>u.mx*.45)return;
 u.dropped=1;
 const ai=!!b.c.sides[u.s].ai,n=u.carry||1;
 for(let i=0;i<n;i++){
  const a=u.a+Math.PI+(i-(n-1)/2)*.9,x=C(u.x+Math.cos(a)*24,14,W-14),y=C(u.y+Math.sin(a)*24,14,H-12);
  const e=b.mk('inf',u.s,x,y,{i:-1,x:u.x0,h:1},.62*(u.f||1)*(ai?1.1:1));
  e.dismount=1;e.gren=1;e.pay=Math.round(T.inf.c*.2);e.sw=u.sw;
  if(u.mode==='lane'){e.mode='lane';e.lane=u.lane;e.ls=Math.max(0,u.ls-18);e.lo=C((u.lo||0)+(i?-14:14),-24,24)}
  else if(u.mode==='hunt')e.mode='hunt';
  else if(u.mode==='adv'||b.stance[u.s]==='adv')e.mode='adv';
  else{e.mode='hold';e.px=x;e.py=y}
  b.stats[u.s].dismounts++;
  b.emit('dismount',{x,y,s:u.s});
 }
}
/* ---------------- rockets ---------------- */
function rocket(b,u,g,d){
 const r=b.r;
 u.cd=1/(u.rt*D.fieldRate(b,u)*(1+(u.fb||0)+(b.buff[u.s]>0?.3:0)))*r.r(.9,1.1);u.fl=b.t;
 const ai=!!b.c.sides[u.s].ai,air=g.k==='air',far=d/u.sh;
 /* against aircraft the rocket follows the heat of the engine, unless it loses it on the way */
 const lead=g.mv===b.t?far:0;
 let tx=g.x+Math.cos(g.a)*g.sp*lead,ty=g.y+Math.sin(g.a)*g.sp*lead,miss=air?(ai?.12:.25):.1,seek=ai||air;
 for(const z of b.zones)if(z.k==='smoke'&&z.s!==u.s&&hyp(z.x-g.x,z.y-g.y)<z.r)miss+=.3;
 if(r.chance(miss)){tx+=r.r(-24,24);ty+=r.r(-24,24);if(air)seek=false}
 b.proj.push({x:u.x,y:u.y,tx,ty,t:far,T:far,dm:u.dm,spl:u.spl||8,s:u.s,vs:u.vs,u,g,rk:1,seek:seek?1:0,slow:u.slow});
 b.stats[u.s].rockets++;
 b.emit('rpg',{x:u.x,y:u.y,a:u.ta,r:u.r,s:u.s,air});
}
/* rocket teams under an air raid shoot at the jets */
function intercept(b,k,x,y,s,n0){
 const foe=1-s,ai=!!b.c.sides[foe].ai,heavy=k==='bomber';
 const teams=b.units.filter(u=>u.s===foe&&u.t==='rpg'&&u.hp>0&&!(u.offline>b.t)&&hyp(u.x-x,u.y-y)<175);
 if(!teams.length)return 0;
 const bombs=b.proj.slice(n0).filter(p=>p.bomb&&p.s===s);
 let downed=0;
 for(const u of teams.slice(0,3))if(b.r.chance((ai?.3:.18)*(heavy?.5:1)))downed++;
 if(!downed)return 0;
 const cut=Math.min(bombs.length,Math.round(bombs.length*(heavy?.6:.45)*downed));
 const drop=new Set(bombs.slice(bombs.length-cut));
 b.proj=b.proj.filter(p=>!drop.has(p));
 b.stats[foe].downed+=heavy?1:Math.min(2,downed);
 b.emit('downed',{x,y,s,n:heavy?1:Math.min(2,downed),by:foe,heavy});
 return downed;
}
/* ---------------- hooks into the engine ---------------- */
const equip=D.equip;
D.equip=(b,u)=>{
 equip(b,u);
 const side=b.c.sides[u.s]||{};
 if(throwers.includes(u.t))u.gren=1;
 if(T[u.t]?.carry&&u.carry===undefined)u.carry=T[u.t].carry;
 if(side.ai){
  if(u.t==='ifv'){u.rt*=1.15;u.vs=u.vs.slice();u.vs[3]*=1.35}
  if(u.t==='rpg')u.rg*=1.1;
 }
 if(side.orbit>0)u.dm*=1+side.orbit;
};
const unit_=B.unit_;
B.unit_=function(u,dt){
 if(u.breachHouse!=null&&breach(this,u,dt))return;
 if(u.shelterHouse!=null&&!(this.houses[u.shelterHouse]?.[6]>0)){
  u.shelterHouse=null;u.nextCover=0;
  if(u.mode==='move'){u.mode='hold';u.px=u.x;u.py=u.y;u.way=null}
 }
 unit_.call(this,u,dt);
 if(u.hp<=0||u.offline>this.t||u.assist||u.down||this.phase!=='fight')return;
 if(u.gren&&u.mode!=='ret')grenade(this,u,dt);
 if(u.carry&&!u.dropped)dismount(this,u);
};
const fire=B.fire;
B.fire=function(u,g,d){return u.t==='rpg'?rocket(this,u,g,d):fire.call(this,u,g,d)};
const step=B.step;
B.step=function(dt){
 if(this.phase==='fight')for(const p of this.proj)if(p.seek&&p.g?.hp>0){p.tx=p.g.x;p.ty=p.g.y}
 return step.call(this,dt);
};
const land=B.land;
B.land=function(p){
 const f=this.stats[1-p.s],before=f?.intercepts;
 this.bust=!!p.lob;
 land.call(this,p);
 this.bust=false;
 if(f&&f.intercepts!==before)return;
 if(p.slow&&p.g?.hp>0)p.g.slw=Math.max(p.g.slw||0,this.t+1);
 hitHouses(this,p);
};
const hurt=B.hurt;
B.hurt=function(v,d,s,u){
 if(v.hp>0&&!this.bust&&foot(v)){const i=houseAt(this,v.x,v.y);if(i>=0)damageHouse(this,i,d*.3,s)}
 return hurt.call(this,v,d,s,u);
};
const ability=B.ability;
B.ability=function(k,x,y,s=0){
 const n0=this.proj.length,ok=ability.call(this,k,x,y,s);
 if(ok&&(k==='strike'||k==='bomber'))intercept(this,k,x,y,s,n0);
 return ok;
};
const report=D.fieldReport;
D.fieldReport=b=>{
 const lines=report(b),f=b.stats[0],e=b.stats[1],pair=k=>(f[k]||0)+' / '+(e[k]||0),any=k=>(f[k]||0)+(e[k]||0);
 if(any('grenades'))lines.push('Grenades thrown '+pair('grenades'));
 if(any('rockets'))lines.push('Rockets fired '+pair('rockets')+(any('downed')?' · Jets downed '+pair('downed'):''));
 if(any('escaped'))lines.push('Crew who escaped '+pair('escaped'));
 if(any('dismounts'))lines.push('Squads dismounted from carriers '+pair('dismounts'));
 if(any('collapsed'))lines.push('Buildings destroyed '+pair('collapsed'));
 const s=b.c.sides;
 if(s[0].ai||s[1].ai)lines.push('AI-assisted weapons · '+(s[0].ai?'Yes':'No')+' / '+(s[1].ai?'Yes':'No'));
 if(s[0].orbit||s[1].orbit)lines.push('Orbital support · +'+Math.round((s[0].orbit||0)*100)+'% / +'+Math.round((s[1].orbit||0)*100)+'%');
 return lines;
};
D.urban={light,heavy,shelter,nearestHouse,orderHouse,build,init,houseAt,collapse,damageHouse,hitHouses,foot};
D.urban.unload=(b,u)=>dismount(b,u,true);
})(globalThis.D);
