/* Combined fleet combat. Fixed 20 Hz clock. Each hull represents one group. */
(function(D){
'use strict';
const M=D.Sim.prototype,C=D.clamp,range=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y);
const types={
 // endurance, speed, reach, damage, reload
 ship:[240,23,230,26,2.3],guard:[135,33,180,13,1.55],seal:[86,56,126,61,2.9],
 deck:[340,15,138,12,2],jet:[90,86,144,13,.77],strike:[70,90,55,135,1]
};
const air=u=>u.k==='jet'||u.k==='strike';
class FleetBattle{
 constructor(seed,sides,auto=false){
  this.sides=sides;this.seed=seed;this.r=new D.Rng('fleet/'+seed);this.auto=auto;
  this.units=[];this.fx=[];this.time=0;this.tick=0;this.out=null;
  this.orders=sides.map(()=>({focus:null,uav:0,scan:0,strike:0,stance:'line',kills:0,air:0}));
  sides.forEach((f,s)=>{
   const groups=Math.min(f.ships,6),y=v=>s?v:620-v;
   for(let i=0;i<groups;i++)this.add(s,'ship',210+((i%3)-(Math.min(groups,3)-1)/2)*95,y(i<3?135:87),Math.pow(f.power/groups,.54));
   if(f.guard)this.add(s,'guard',s?367:53,y(107));
   if(f.seal)this.add(s,'seal',s?38:382,y(165));
   if(f.deck)this.add(s,'deck',210,y(39));
   for(let i=0;i<f.wings;i++)this.add(s,'jet',i?288:130,y(188));
  });
 }
 add(s,k,x,y,scale=1){
  const [hp,sp,rg,dmg,reload]=types[k],u={id:this.units.length,s,k,x,y,sp,rg,dmg:dmg*scale,reload,
   hp:hp*scale,mx:hp*scale,cd:this.r.r(.25,1.4),a:s?Math.PI/2:-Math.PI/2};
  this.units.push(u);return u;
 }
 deck(s){return this.units.find(u=>u.s===s&&u.k==='deck'&&u.hp>0)}
 target(s){const v=this.orders[s].focus;return v?.hp>0?v:this.units.find(u=>u.s!==s&&!air(u)&&u.hp>0)}
 command(s,k,v){
  if(this.out)return false;
  const o=this.orders[s];
  if(k==='focus'&&v?.hp>0&&!air(v)&&v.s!==s&&this.units.includes(v)){o.focus=v;return true}
  if(['line','push','screen'].includes(k)){o.stance=k;return true}
  const deck=this.deck(s);if(!deck)return false;
  if(k==='scan'&&this.time>=o.scan){o.uav=this.time+12;o.scan=this.time+22;return true}
  if(k==='strike'&&this.time>=o.strike&&this.target(s)){
   const p=this.add(s,'strike',deck.x,deck.y);p.mark=this.target(s);o.strike=this.time+18;return true;
  }
  return false;
 }
 // A vessel commits to a leg. The UAV reads that same endpoint and arrival tick.
 plot(u){
  const o=this.orders[u.s],v=this.target(u.s);if(!v)return;
  const dir=u.s?1:-1,flank=u.k==='seal',stand=u.k==='deck'?265:flank?68:o.stance==='push'?90:o.stance==='screen'?186:153;
  let x=v.x+this.r.r(-100,100),y=v.y-dir*stand+this.r.r(-36,36);
  if(flank)x=v.x+(v.x<210?65:-65);
  if(u.k==='deck'){x=this.r.r(95,325);y=u.s?70:550}
  if(u.k==='guard'&&o.stance==='screen'&&this.deck(u.s)){x=this.deck(u.s).x+40;y=this.deck(u.s).y+dir*80}
  x=C(x,25,395);y=C(y,30,590);
  const d=Math.hypot(x-u.x,y-u.y),f=Math.min(1,u.sp*6/(d||1));
  u.to={x:u.x+(x-u.x)*f,y:u.y+(y-u.y)*f,at:this.tick+Math.max(1,Math.ceil(d*f/u.sp*20))};
 }
 move(u){
  if(!u.to||u.to.at<=this.tick)this.plot(u);
  if(!u.to)return;
  const t=u.to,dx=t.x-u.x,dy=t.y-u.y,steps=t.at-this.tick;
  u.a=Math.atan2(dy,dx);u.x+=dx/steps;u.y+=dy/steps;
 }
 choose(u){
  if(u.k==='strike')return u.mark.hp>0?u.mark:this.target(u.s);
  let best=null,score=Infinity;
  const o=this.orders[u.s];
  for(const v of this.units){
   if(v.s===u.s||v.hp<=0)continue;
   const flying=air(v),d=range(u,v);
   if(u.k!=='jet'&&(d>u.rg||flying&&u.k==='seal'))continue;
   const value=d+v.hp/v.mx*28-(v===o.focus?80:0)-
     (flying?(u.k==='jet'?440:u.k==='guard'||o.stance==='screen'?180:0):0)-
     (v.k==='strike'?200:0)-(u.k==='seal'&&v.k==='deck'?100:0);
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
  const o=this.orders[u.s],aa=air(v),jet=u.k==='jet',bomb=u.k==='strike';
  u.cd=u.reload;
  const hit=bomb||this.r.chance((aa?.79:v.k==='seal'?.62:.86)+(o.uav>this.time&&this.deck(u.s)?.12:0));
  const factor=aa?(jet?1:u.k==='guard'?.94:.35)*(o.stance==='screen'?1.35:1):
   (jet?.55:1)*(o.stance==='push'?1.15:1);
  if(hit)v.hp=Math.max(0,v.hp-u.dmg*factor);
  if(!this.auto)this.fx.push({x:u.x,y:u.y,X:v.x,Y:v.y,s:u.s,t:this.time,hit,bomb,down:!v.hp});
  if(!v.hp){if(aa)o.air++;else o.kills++}
  if(bomb){u.hp=0;u.returned=true}
 }
 admiral(s){
  const o=this.orders[s];let best,score=-Infinity,raid=false;
  for(const v of this.units)if(v.hp>0&&v.s!==s){
   if(air(v)){if(v.k==='strike')raid=true;continue}
   const q=(v.k==='deck'?1.3:v.k==='seal'?.85:.55)-v.hp/v.mx;
   if(q>score){score=q;best=v}
  }
  o.focus=best;o.stance=raid?'screen':this.time>30?'push':'line';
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
  const n=this.units.length;
  for(let i=0;i<n;i++){
   const u=this.units[this.tick%2?i:n-1-i];if(u.hp<=0)continue;
   u.cd-=.05;
   if(!air(u))this.move(u);
   const v=this.choose(u);
   if(v){if(air(u))this.fly(u,v);this.fire(u,v)}
  }
  this.tick++;
  const hull=[0,0],max=[0,0];
  for(const u of this.units)if(!air(u)){hull[u.s]+=u.hp;max[u.s]+=u.mx}
  if(!hull[0]||!hull[1]||this.tick>=1800){
   const win=hull[0]>hull[1];
   const losses=this.sides.map((f,s)=>Math.min(f.ships,Math.max(win===!!s?1:0,Math.round(f.ships*(1-hull[s]/(max[s]||1))*.5))));
   this.out={win,la:losses[0],lb:losses[1],air:this.orders.map(o=>o.air),decks:this.sides.map((f,s)=>!!f.deck&&!this.deck(s))};
  }
 }
 run(){while(!this.out)this.step();return this.out}
}
D.FleetBattle=FleetBattle;
// A carrier under repair cannot supply the flagship bonus.
const campaignPower=M.fleetPower;
M.fleetPower=function(n){
 const strength=campaignPower.call(this,n);
 return n.deckRepair>this.S.day&&n.projectsAI?.[0]===1&&n.navy?strength/1.25:strength;
};
M.fleetGroup=function(n){
 const ships=this.navy(n)+(n.escorts||0);
 let wings=0,seal=false;
 for(const a of this.S.armies)if(a.n===n.i&&!a.f&&!a.mv&&!(a.cd>0))for(const u of a.u)if(u.h>.25){
  if(u.t==='air')wings++;
  if(u.t==='seal')seal=true;
 }
 const deck=this.carrierReady(n);
 return {name:n.name,ships,power:this.fleetPower(n),guard:!!n.branches?.guard,seal:!!n.branches?.special&&seal,
  wings:Math.min(2,wings+(deck?1:0)),deck};
};
M.carrierReady=function(n){return !!(n.projectsAI?.[0]===1&&n.navy&&(n.deckRepair||0)<=this.S.day)};
M.seaFight=function(a,b,auto=false,patrol=false){
 const groups=[this.fleetGroup(this.n(a)),this.fleetGroup(this.n(b))];
 if(patrol&&this.n(a).branches?.navy)groups[0].power*=1.08;
 // The dedicated patrol corvette remains available if the main fleet is lost.
 if(patrol)for(let i=0;i<2;i++)if(this.n(i?b:a).corvette&&!groups[i].ships){
  groups[i].ships=1;groups[i].power=1;
 }
 return new FleetBattle(this.S.seed+'/'+this.S.day+'/'+a+'/'+b,groups,auto);
};
// Resolve blockades and open-water engagements with the same fleet engine.
// Keep the base campaign's casualty, war score and pride accounting.
M.naval=function(a,b,q,result){
  const r=this.r,A=this.n(a),B=this.n(b),fa=this.navy(A)+(A.escorts||0),fb=this.navy(B)+(B.escorts||0);
  if(fa<1||this.cfire(a,b))return null;
  const fight=result||this.seaFight(a,b,true).run(),{win,la,lb}=fight;
  this.seaResult(a,b,fight);
  const losses=(n,total,lost)=>{
   const share=total?Math.round(lost*(n.escorts||0)/total):0;
   n.escorts=(n.escorts||0)-share;n.navy-=lost-share;
  };
  losses(A,fa,la);losses(B,fb,lb);const men=(la+lb)*r.i(180,320);
  const w=this.war(a,b);if(w){w.cas[a]=(w.cas[a]||0)+la*250;w.cas[b]=(w.cas[b]||0)+lb*250;const sg=w.A.includes(a)?1:-1;w.pt=C((w.pt||0)+sg*(win?4:-3),-45,45)}
  A.pride=C(A.pride+(win?this.glory(A,5):-4),-80,80);B.pride=C(B.pride+(win?-5:this.glory(B,4)),-80,80);
  if(!q){
    A.fleetDue=this.S.day+60;
    this.news('battle',[a,b],(win?A:B).name+' wins control of the shipping lanes',
     [A.name+' lost '+la+' ships and '+B.name+' lost '+lb+'. The convoy advantage fades over six months.'],{i:2,r:A.cap});
    return fight;
  }
  if(win)this.openStrait(q.l,'quiet');
  this.news('battle',[a,b],win?r.pick([`${A.adj} Fleet Breaks the Blockade of the ${q.nm}`,`Battle of the ${q.nm}: ${A.name} Forces the Passage`]):r.pick([`${B.adj} Navy Holds the ${q.nm}`,`${A.name} Fails to Force the ${q.nm}`]),[`${A.adj} warships tried to force the ${q.nm}. ${win?`${B.name} lost ${D.num(lb)} ship${lb===1?'':'s'} and its gunboats pulled back. The strait is open again.`:`${A.name} lost ${D.num(la)} ship${la===1?'':'s'} before turning back. The blockade stands.`}`,`About ${men.toLocaleString('en-US')} sailors were killed or wounded.`],{i:this.isMe(a)||this.isMe(b)?3:2,r:win?q.a:q.b});
  return fight};
M.seaResult=function(a,b,result){
 const w=this.war(a,b);if(!w||w.civil)return;
 const sg=w.A.includes(a)?1:-1;
 w.sea=C(this.seaLead(w)+sg*(result.win?.42:-.42),-.8,.8);w.seaDay=this.S.day;
 result.decks?.forEach((lost,i)=>{if(lost)this.n(i?b:a).deckRepair=this.S.day+90});
};
M.seaLead=function(w){return (w.sea||0)*C(1-(this.S.day-(w.seaDay||0))/180,0,1)};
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
 return (a,b)=>!ports[a]||!ports[b]||neighbors[a].has(b)?1:Math.min(1,risk[a],risk[b]);
};
D.convoyText=q=>'Front supply '+Math.round(q.cargo*100)+'% · Overseas delivery up to '+Math.round(Math.min(1,q.cargo)*100)+'% · Rations '+Math.round(q.food*100)+'%';
M.frontSupply=function(f,i){
 const w=this.war(f.an,f.bn);return w&&!w.civil?this.seaSupply(w,i):null;
};
})(globalThis.D);
