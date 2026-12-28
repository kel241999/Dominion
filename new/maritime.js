/* Combined fleet combat. Fixed 20 Hz clock. Each hull represents one group. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,range=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);
const types={
 // endurance, speed, reach, damage, reload
 ship:[240,23,230,26,2.3],guard:[135,33,180,13,1.55],seal:[86,56,126,61,2.9],
 deck:[340,15,138,12,2],jet:[90,86,144,13,.77],strike:[70,90,55,135,1],
 sub:[112,25,122,72,8]
};
/* A submarine is out of sight until a warship's sonar is on top of it or it has just fired.
   Only warships and cutters can hit one, and only from close by. */
const SONAR={ship:84,guard:104},LOUD=3.2,DEPTH=94;
const air=u=>u.k==='jet'||u.k==='strike',hunter=u=>u.k==='ship'||u.k==='guard',under=u=>u.k==='sub'&&!u.vis;
D.SUB={sonar:SONAR,loud:LOUD,depth:DEPTH};
D.fleetTimeLimit=125;
class FleetBattle{
 constructor(seed,sides,auto=false){
  this.sides=sides;this.seed=seed;this.r=new D.Rng('fleet/'+seed);this.auto=auto;
  this.units=[];this.fx=[];this.time=0;this.tick=0;this.out=null;
  this.orders=sides.map(()=>({focus:null,uav:0,scan:0,strike:0,stance:'line',kills:0,air:0}));
  sides.forEach((f,s)=>{
   const groups=Math.min(f.ships,6),y=v=>s?v:620-v,tech=Math.pow(f.tech||1,.54);
   for(let i=0;i<groups;i++)this.add(s,'ship',210+((i%3)-(Math.min(groups,3)-1)/2)*95,y(i<3?135:87),Math.pow(f.power/groups,.54));
   if(f.guard)this.add(s,'guard',s?367:53,y(107),tech);
   if(f.seal)this.add(s,'seal',s?38:382,y(165),tech);
   const decks=Math.min(2,f.decks??(f.deck?1:0));
   for(let i=0;i<decks;i++){const u=this.add(s,'deck',decks>1?(i?292:128):210,y(39),tech);u.cv=i;
    /* a carrier that sails damaged starts damaged */if(f.hulls)u.hp=u.mx*(.4+.6*C(f.hulls[i]??1,0,1))}
   for(let i=0;i<f.wings;i++)this.add(s,'jet',i>1?210:i?288:130,y(i>1?214:188),tech);
   const subs=Math.min(3,f.subs||0);
   for(let i=0;i<subs;i++)this.add(s,'sub',210+(i-(subs-1)/2)*(subs>2?160:220),y(208),Math.pow((f.subPower||1.35*f.subs)/subs,.54));
  });
  for(const u of this.units){u.h0=u.hp;if(u.k==='sub'){u.vis=!!sides[u.s].tracked;u.loud=u.held=-9}}
  /* some days a crew is sharp and some days it is not */
  const luck=new D.Rng('crews/'+seed);this.form=sides.map(()=>Math.exp(C(luck.gauss(0,.18),-.4,.4)));
  this.surf=sides.map((f,s)=>this.units.some(u=>u.s===s&&!air(u)&&u.k!=='sub'));
 }
 add(s,k,x,y,scale=1){
  const [hp,sp,rg,dmg,reload]=types[k],u={id:this.units.length,s,k,x,y,sp:sp*D.fieldScale,rg:rg*D.fieldScale,dmg:dmg*scale*.82,reload,
   hp:hp*scale,mx:hp*scale,cd:this.r.r(.25,1.4),a:s?Math.PI/2:-Math.PI/2};
  this.units.push(u);return u;
 }
 deck(s){return this.units.find(u=>u.s===s&&u.k==='deck'&&u.hp>0)}
 target(s){
  const v=this.orders[s].focus;if(v?.hp>0&&!under(v))return v;
  return this.units.find(u=>u.s!==s&&!air(u)&&u.k!=='sub'&&u.hp>0)||this.units.find(u=>u.s!==s&&u.k==='sub'&&u.hp>0);
 }
 /* sonar and torpedo tracks give a submarine away, and it takes a moment to lose it again */
 listen(){
  for(const v of this.units)if(v.k==='sub'&&v.hp>0){
   let heard=!!this.sides[v.s].tracked||v.loud+LOUD>this.time;
   if(!heard){const k=this.orders[1-v.s].stance==='screen'?1.25:1;for(const u of this.units)if(u.s!==v.s&&u.hp>0&&hunter(u)&&range(u,v)<SONAR[u.k]*k){heard=true;break}}
   if(heard)v.held=Math.max(v.held,this.time+1.6);
   /* the nearest warship turns on it, unless it has orders of its own */
   if(heard){let best=null,m=175;for(const u of this.units)if(u.s!==v.s&&u.hp>0&&hunter(u)&&!u.go&&!u.aim){const d=range(u,v);if(d<m){m=d;best=u}}
    if(best){if(!(best.hunt?.until>this.time))best.to=null;best.hunt={x:v.x,y:v.y,until:this.time+5}}}
   const vis=v.held>this.time;if(vis&&!v.vis&&!this.auto)this.fx.push({x:v.x,y:v.y,X:v.x,Y:v.y,s:v.s,t:this.time,ping:true});v.vis=vis;
  }
 }
 /* everyone back under the fleet's orders */
 recall(s){for(const u of this.units)if(u.s===s){u.go=null;u.aim=null}}
 command(s,k,v){
  if(this.out)return false;
  const o=this.orders[s];
  if(k==='focus'&&v?.hp>0&&!air(v)&&!under(v)&&v.s!==s&&this.units.includes(v)){o.focus=v;return true}
  /* one ship on its own orders: a place to go or a target of its own. A fleet order calls everyone back */
  if(k==='go'){
   const u=v?.u;if(!u||u.s!==s||u.hp<=0||air(u)||!this.units.includes(u)||!Number.isFinite(v.x+v.y))return false;
   u.go={x:C(v.x,25,395),y:C(v.y,30,590)};u.to=null;return true;
  }
  if(k==='aim'){
   const u=v?.u,q=v?.v;if(!u||u.s!==s||u.hp<=0||air(u)||!q||q.s===s||q.hp<=0||air(q)||under(q))return false;
   if(q.k==='sub'&&!hunter(u)||u.k==='sub'&&q.k==='sub')return false;
   u.aim=q;u.go=null;u.to=null;return true;
  }
  if(['line','push','screen'].includes(k)){o.stance=k;this.recall(s);return true}
  const deck=this.deck(s);if(!deck)return false;
  if(k==='scan'&&this.time>=o.scan){o.uav=this.time+12;o.scan=this.time+22;return true}
  if(k==='strike'&&this.time>=o.strike&&this.target(s)){
   const mark=this.target(s);if(mark.k==='sub')return false;
   const p=this.add(s,'strike',deck.x,deck.y,Math.pow(this.sides[s].tech||1,.54));p.mark=mark;p.h0=p.hp;o.strike=this.time+(this.units.filter(u=>u.s===s&&u.k==='deck'&&u.hp>0).length>1?12:18);return true;
  }
  return false;
 }
 // A vessel commits to a leg. The UAV reads that same endpoint and arrival tick.
 plot(u){
  const hold=x=>{u.to={x:u.x,y:u.y,at:this.tick+x}};
  if(u.go){
   const d=Math.hypot(u.go.x-u.x,u.go.y-u.y);if(d<4)return hold(10);
   const f=Math.min(1,u.sp*3/d);u.to={x:u.x+(u.go.x-u.x)*f,y:u.y+(u.go.y-u.y)*f,at:this.tick+Math.max(1,Math.ceil(d*f/u.sp*20))};return;
  }
  if(u.k==='sub')return this.stalk(u)||hold(20);
  if(u.hunt?.until>this.time){
   const d=Math.hypot(u.hunt.x-u.x,u.hunt.y-u.y);if(d<34)return hold(12);
   const f=Math.min(1,u.sp*2/d);u.to={x:u.x+(u.hunt.x-u.x)*f,y:u.y+(u.hunt.y-u.y)*f,at:this.tick+Math.max(1,Math.ceil(d*f/u.sp*20))};return;
  }
  const o=this.orders[u.s],v=u.aim?.hp>0&&!under(u.aim)?u.aim:this.target(u.s);if(!v)return;
  const dir=u.s?1:-1,flank=u.k==='seal',stand=u.k==='deck'?265:flank?68:o.stance==='push'?90:o.stance==='screen'?186:153;
  let x=v.x+this.r.r(-100,100),y=v.y-dir*stand+this.r.r(-36,36);
  if(flank)x=v.x+(v.x<210?65:-65);
  if(u.k==='deck'){x=this.r.r(95,325);y=u.s?70:550}
  if(u.k==='guard'&&o.stance==='screen'&&this.deck(u.s)){x=this.deck(u.s).x+40;y=this.deck(u.s).y+dir*80}
  x=C(x,25,395);y=C(y,30,590);
  const d=Math.hypot(x-u.x,y-u.y),f=Math.min(1,u.sp*6/(d||1));
  u.to={x:u.x+(x-u.x)*f,y:u.y+(y-u.y)*f,at:this.tick+Math.max(1,Math.ceil(d*f/u.sp*20))};
 }
 /* A submarine goes for the carrier first, then the weakest hull. It slips around the edge of the
    battle and comes in from the side the escorts are not on. */
 prey(u){
  if(u.aim?.hp>0&&u.aim.k!=='sub')return u.aim;
  const f=this.orders[u.s].focus;let best=null,score=-Infinity;
  for(const v of this.units)if(v.s!==u.s&&v.hp>0&&!air(v)&&v.k!=='sub'&&v.k!=='seal'){
   const q=(v.k==='deck'?1.5:v.k==='guard'?.2:.7)-v.hp/v.mx-range(u,v)/900+(v===f?.9:0);
   if(q>score){score=q;best=v}
  }
  return best;
 }
 stalk(u){
  const v=this.prey(u);if(!v)return false;
  let hx=0,hy=0,n=0;for(const w of this.units)if(w.s===v.s&&w.hp>0&&hunter(w)&&w!==v){hx+=w.x;hy+=w.y;n++}
  const d=range(u,v);let x,y;
  if(d>205&&n&&Math.abs(v.y-u.y)>120){/* the long way round */x=(u.x<210?30:390)+this.r.r(-8,8);y=Math.abs(u.x-x)>60?u.y+(v.y-u.y)*.25:v.y}
  else{const a=n?Math.atan2(v.y-hy/n,v.x-hx/n):this.r.r(-3,3),q=a+this.r.r(-.8,.8),keep=u.rg*.82;x=v.x+Math.cos(q)*keep;y=v.y+Math.sin(q)*keep;
   /* no room behind them: take the flank instead */if(y<30||y>590)y=v.y+(y<30?1:-1)*22,x=v.x+(v.x>210?-1:1)*keep}
  x=C(x,22,398);y=C(y,24,596);
  const L=Math.hypot(x-u.x,y-u.y),f=Math.min(1,u.sp*5/(L||1));if(L<4)return false;
  u.to={x:u.x+(x-u.x)*f,y:u.y+(y-u.y)*f,at:this.tick+Math.max(1,Math.ceil(L*f/u.sp*20))};return true;
 }
 move(u){
  if(!u.to||u.to.at<=this.tick)this.plot(u);
  if(!u.to)return;
  const t=u.to,dx=t.x-u.x,dy=t.y-u.y,steps=t.at-this.tick;
  if(dx||dy)u.a=Math.atan2(dy,dx);u.x+=dx/steps;u.y+=dy/steps;
 }
 choose(u){
  if(u.k==='strike')return u.mark.hp>0?u.mark:this.target(u.s);
  let best=null,score=Infinity;
  const o=this.orders[u.s],sub=u.k==='sub',mark=u.aim?.hp>0?u.aim:o.focus;
  for(const v of this.units){
   if(v.s===u.s||v.hp<=0)continue;
   const flying=air(v),d=range(u,v),deep=v.k==='sub';
   if(deep&&(!v.vis||!hunter(u)||d>DEPTH)||sub&&flying)continue;
   if(u.k!=='jet'&&(d>u.rg||flying&&u.k==='seal'))continue;
   const value=d+v.hp/v.mx*28-(v===mark?80:0)-
     (flying?(u.k==='jet'?440:u.k==='guard'||o.stance==='screen'?180:0):0)-
     (v.k==='strike'?200:0)-(u.k==='seal'&&v.k==='deck'?100:0)-(deep?210:0)-(sub&&v.k==='deck'?150:0)+(sub&&v.k==='seal'?160:0);
   if(value<score){best=v;score=value}
  }
  return best;
 }
 fly(u,v){
  const d=range(u,v),angle=Math.atan2(v.y-u.y,v.x-u.x);
  const heading=D.turn(u.a,angle+(u.k==='jet'&&d<80?1.5:0),.24);
  u.a=Math.atan2(Math.sin(heading),Math.cos(heading));
  u.x=C(u.x+Math.cos(u.a)*u.sp/20,8,412);u.y=C(u.y+Math.sin(u.a)*u.sp/20,8,612);
 }
 fire(u,v){
  if(u.cd>0||range(u,v)>u.rg)return;
  const o=this.orders[u.s],aa=air(v),jet=u.k==='jet',bomb=u.k==='strike',torp=u.k==='sub',deep=v.k==='sub';
  if(deep&&range(u,v)>DEPTH)return;
  u.cd=u.reload;if(torp)u.loud=this.time;
  const hit=bomb||this.r.chance((aa?.79:deep?.60:torp?(v.k==='seal'?.35:.80):v.k==='seal'?.62:.86)+(!torp&&!deep&&o.uav>this.time&&this.deck(u.s)?.12:0));
  const factor=aa?(jet?1:u.k==='guard'?.94:.35)*(o.stance==='screen'?1.35:1):deep?(u.k==='guard'?2:1.1):
   (jet?.55:1)*(o.stance==='push'?1.15:1);
  if(hit)v.hp=Math.max(0,v.hp-u.dmg*factor*this.form[u.s]*(torp&&v.k==='deck'?.85:1));
  if(torp&&hit&&hunter(v)|| torp&&v.k==='deck')o.struck=this.time;
  if(!this.auto)this.fx.push({x:u.x,y:u.y,X:v.x,Y:v.y,s:u.s,t:this.time,hit,bomb,torp,deep,down:!v.hp});
  if(!v.hp){if(aa)o.air++;else o.kills++}
  if(bomb){u.hp=0;u.returned=true}
 }
 admiral(s){
  const o=this.orders[s];let best,score=-Infinity,raid=false;
  for(const v of this.units)if(v.hp>0&&v.s!==s){
   if(air(v)){if(v.k==='strike')raid=true;continue}
   if(v.k==='sub')continue;
   const q=(v.k==='deck'?1.3:v.k==='seal'?.85:.55)-v.hp/v.mx;
   if(q>score){score=q;best=v}
  }
  o.focus=best;o.stance=raid||this.orders[1-s].struck+7>this.time?'screen':this.time>30?'push':'line';
  if(this.time>2)this.command(s,'scan');
  if(this.time>4)this.command(s,'strike');
 }
 step(){
  if(this.out)return;
  this.time=this.tick/20;
  if(this.tick%20===0){this.admiral(1);if(this.auto)this.admiral(0)}
  let keep=0;
  for(const e of this.fx)if(this.time-e.t<.8)this.fx[keep++]=e;
  this.fx.length=keep;
  if(this.tick%4===0)this.listen();
  const n=this.units.length;
  for(let i=0;i<n;i++){
   const u=this.units[this.tick%2?i:n-1-i];if(u.hp<=0)continue;
   u.cd-=.05;
   if(!air(u))this.move(u);
   const v=this.choose(u);
   if(v){if(air(u))this.fly(u,v);this.fire(u,v)}
  }
  this.tick++;
  /* hull above the water, and the boats below it */
  const hull=[0,0],max=[0,0],sub=[0,0],deep=[0,0];
  for(const u of this.units)if(!air(u)){if(u.k==='sub'){sub[u.s]+=u.hp;deep[u.s]+=u.h0}else{hull[u.s]+=u.hp;max[u.s]+=u.h0}}
  /* submarines alone cannot hold the sea: when the last ship above water is gone they slip away */
  const held=s=>this.surf[s]?hull[s]>0:sub[s]>0;
  if(!held(0)||!held(1)||this.tick>=D.fleetTimeLimit*20){
   const total=s=>held(s)?hull[s]+sub[s]:0,win=total(0)>total(1);
   const losses=this.sides.map((f,s)=>Math.min(f.ships,Math.max(win===!!s?1:0,Math.round(f.ships*(1-hull[s]/(max[s]||1))*.5))));
   this.out={win,la:losses[0],lb:losses[1],air:this.orders.map(o=>o.air),decks:this.sides.map((f,s)=>!!(f.decks??(f.deck?1:0))&&this.units.some(u=>u.s===s&&u.k==='deck'&&!(u.hp>0))),
    subs:this.sides.map((f,s)=>deep[s]?Math.min(f.subs,Math.round(f.subs*(1-sub[s]/deep[s])*.6)):0),
    /* what is left of each carrier, as a share of what sailed */
    cv:this.sides.map((f,s)=>this.units.filter(u=>u.s===s&&u.k==='deck').map(u=>({id:f.ids?.[u.cv],left:u.hp/u.h0}))),
    wings:this.sides.map((f,s)=>this.units.filter(u=>u.s===s&&u.k==='jet'&&!u.extra&&!(u.hp>0)).length)};
  }
 }
 run(){while(!this.out)this.step();return this.out}
}
D.FleetBattle=FleetBattle;
M.fleetGroup=function(n){
 const ships=this.navy(n)+(n.escorts||0),tech=D.seaBonus(n)*(1+.05*n.tech.mil);
 let wings=0,seal=false;
 for(const a of this.S.armies)if(a.n===n.i&&!a.f&&!a.mv&&!(a.cd>0))for(const u of a.u)if(u.h>.25){
  if(u.t==='air')wings++;
  if(u.t==='seal')seal=true;
 }
 const cv=ships?this.carriers(n).filter(c=>this.cvUp(n,c)).slice(0,2):[],decks=cv.length,subs=this.subs(n);
 return {name:n.name,ships,tech,power:ships*(n.navy&&n.escorts?1.15:1)*tech,guard:!!n.branches?.guard,seal:!!n.branches?.special&&seal,
  wings:Math.min(decks>1?3:2,wings+cv.filter(c=>(c.air??1)>.35).length),deck:decks>0,decks,hulls:cv.map(c=>c.hp),ids:cv.map(c=>c.id),
  subs,subPower:1.35*subs*tech};
};
M.carrierReady=function(n){return !!(this.navy(n)+(n.escorts||0)&&this.carriers(n).some(c=>this.cvUp(n,c)))};
M.seaFight=function(a,b,auto=false,patrol=false){
 const A=this.n(a),B=this.n(b),groups=[this.fleetGroup(A),this.fleetGroup(B)];
 /* agents who follow a fleet leave its submarines nowhere to hide */
 groups[0].tracked=B.trk?.[a]>this.S.day;groups[1].tracked=A.trk?.[b]>this.S.day;
 for(const[g,q]of[[groups[0],groups[1]],[groups[1],groups[0]]])if(q.tracked){g.power*=1.15;g.subPower*=1.15}
 if(patrol&&this.n(a).branches?.navy)groups[0].power*=1.08;
 // The dedicated patrol corvette remains available if the main fleet is lost.
 if(patrol)for(let i=0;i<2;i++)if(this.n(i?b:a).corvette&&!groups[i].ships){
  groups[i].ships=1;groups[i].power=1;
 }
 return new FleetBattle(this.S.seed+'/'+this.S.day+'/'+a+'/'+b,groups,auto);
};
/* Ships, submarines and carriers that a battle cost one navy. Returns what went down, for the reports. */
M.fleetToll=function(n,k,fight){
 const ships=this.navy(n)+(n.escorts||0),lost=Math.min(ships,k?fight.lb:fight.la),share=ships?Math.round(lost*(n.escorts||0)/ships):0;
 n.escorts=(n.escorts||0)-share;n.navy-=lost-share;
 const ss=Math.min(this.subs(n),fight.subs?.[k]||0),sunk=[];n.subs-=ss;
 const hit=fight.cv?.[k]?.filter(z=>z.id!=null)||[];
 if(!hit.length&&fight.decks?.[k]){const c=this.carriers(n).find(c=>this.cvUp(n,c));if(c)hit.push({id:c.id,left:0})}
 for(const z of hit){
  const c=this.carriers(n).find(c=>c.id===z.id);if(!c)continue;
  c.hp=C(c.hp-(1-z.left)*.55,0,1);c.air=C((c.air??1)-.3*((fight.wings?.[k]||0)>0),.1,1);
  /* one that is knocked out limps home for three months. A second beating before it is whole again sinks it */
  if(z.left<=0){if(c.hp<.1){n.cv=n.cv.filter(q=>q!==c);(n.cvLost??=[]).push(c.nm);sunk.push(c.nm)}else c.fix=this.S.day+90}
 }
 return {dd:lost,ss,cv:sunk};
};
const tally=(n,k)=>{const q=[];if(k.dd)q.push(D.num(k.dd)+' ship'+(k.dd===1?'':'s'));if(k.ss)q.push(D.num(k.ss)+' submarine'+(k.ss===1?'':'s'));for(const c of k.cv)q.push('the carrier '+c);return n.name+' lost '+(q.length?D.list(q):'no ships')};
// Resolve blockades and open-water engagements with the same fleet engine.
// Keep the base campaign's casualty, war score and pride accounting.
M.naval=function(a,b,q,result,o={}){
  const r=this.r,A=this.n(a),B=this.n(b);
  if(this.navy(A)+(A.escorts||0)<1||this.cfire(a,b))return null;
  const fight=result||this.seaFight(a,b,true).run(),{win}=fight;
  this.seaResult(a,b,fight);
  const ka=this.fleetToll(A,0,fight),kb=this.fleetToll(B,1,fight),count=k=>k.dd+k.ss,men=k=>count(k)*r.i(180,320)+k.cv.length*r.i(2600,4200);
  const ma=men(ka),mb=men(kb),w=this.war(a,b),W=win?A:B,L=win?B:A,kw=win?ka:kb,kl=win?kb:ka;
  if(w){w.cas[a]=(w.cas[a]||0)+ma;w.cas[b]=(w.cas[b]||0)+mb;const sg=w.A.includes(a)?1:-1;w.pt=C((w.pt||0)+sg*(win?4+kb.cv.length*3:-3-ka.cv.length*3),-45,45)}
  A.pride=C(A.pride+(win?this.glory(A,5):-4)-ka.cv.length*5,-80,80);B.pride=C(B.pride+(win?-5:this.glory(B,4))-kb.cv.length*5,-80,80);
  for(const[n,k]of[[A,ka],[B,kb]])if(k.cv.length)this.mod(n,'hap',-2,6,'a carrier lost at sea');
  const at=q?(win?q.a:q.b):o.r??this.seaSpot?.(a,b)??A.cap,x=this.S.R[at],mine=this.isMe(a)||this.isMe(b),gone=[...ka.cv,...kb.cv];
  this.seaReport?.(A,B,win,ka,kb,q?'the '+q.nm:x.nm,!!o.cmd,at);
  if(!q&&o.seek!==false)A.fleetDue=this.S.day+60;
  if(q&&win)this.openStrait(q.l,'quiet');
  const lead=o.cmd?(this.isMe(a)?A:B).leader.nm+' directed the fleet in person. ':'';
  const head=q?(win?r.pick([`${A.adj} Fleet Breaks the Blockade of the ${q.nm}`,`Battle of the ${q.nm}: ${A.name} Forces the Passage`]):r.pick([`${B.adj} Navy Holds the ${q.nm}`,`${A.name} Fails to Force the ${q.nm}`])):
   gone.length?`Carrier ${gone[0]} Sunk off ${x.nm}`:r.pick([`${W.adj} Navy Wins the Battle off ${x.nm}`,`${L.name} Loses Ships off ${x.nm}`,`Sea Battle off ${x.nm}: ${W.name} Holds the Water`]);
  this.news('battle',q?[a,b]:[W.i,L.i],head,[`${lead}${tally(W,kw)}. ${tally(L,kl)}.${q?(win?' The strait is open again.':' The blockade stands.'):' The convoy advantage fades over six months.'}`,`About ${(ma+mb).toLocaleString('en-US')} sailors were killed or wounded.`],{i:mine||gone.length?3:2,r:at});
  /* what the caller shows to the player */
  return Object.assign(fight,{ka,kb,men:[ma,mb],r:at})};
M.seaResult=function(a,b,result){
 const w=this.war(a,b);if(!w||w.civil)return;
 const sg=w.A.includes(a)?1:-1;
 w.sea=C(this.seaLead(w)+sg*(result.win?.42:-.42),-.8,.8);w.seaDay=this.S.day;
};
/* campaigns from the version with its own navy screen counted this from -100 to 100 */
M.seaLead=function(w){const v=w.sea||0;return (Math.abs(v)>1?C(v/125,-.8,.8):v)*C(1-(this.S.day-(w.seaDay||0))/180,0,1)};
M.seaSupply=function(w,i){
 const power=ids=>ids.reduce((v,id)=>{const n=this.n(id);return v+(n.alive&&this.coastal(id)?this.fleetPower(n):0)},0);
 const a=power(w.A),b=power(w.B),sum=a+b;
 const edge=sum?C((a-b)/sum+this.seaLead(w),-1,1)*(w.A.includes(i)?1:-1):0;
 const scale=w.world?1:w.regional?.85:.4;
 const cargo=1+.32*scale*edge,food=C(this.n(i).ec.sat.f*(1+.24*scale*edge),.5,1.24);
 return {edge,cargo,food,factor:1+(cargo-1)*.38+(food-1)*.28};
};
// Use the worst active sea lane once per nation, even in multiple wars.
M.shipping=function(){
 const risk=this.S.N.map(n=>{
   const wars=this.warsOf(n.i).filter(w=>!w.civil);
   if(!wars.length||!this.coastal(n.i))return 1;
   return Math.min(...wars.map(w=>this.seaSupply(w,n.i).cargo));
 });
 const ports=this.S.N.map(n=>this.coastal(n.i)),neighbors=this.S.N.map(n=>new Set(this.neigh(n.i)));
 return (a,b)=>!ports[a]||!ports[b]||neighbors[a].has(b)?1:Math.min(1,risk[a],risk[b])*(this.S.N[a].civicSec?.straitCrisis?.until>this.S.day||this.S.N[b].civicSec?.straitCrisis?.until>this.S.day?.8:1);
};
D.convoyText=q=>'Front supply '+Math.round(q.cargo*100)+'% · Overseas delivery up to '+Math.round(Math.min(1,q.cargo)*100)+'% · Rations '+Math.round(q.food*100)+'%';
M.frontSupply=function(f,i){
 const w=this.war(f.an,f.bn);return w&&!w.civil?this.seaSupply(w,i):null;
};
})(globalThis.D);
