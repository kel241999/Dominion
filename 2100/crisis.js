// Meridian timeline. All pending calls, deadlines and orbital orders live in S.
(function(D){
'use strict';
const M=D.Sim.prototype,U=D.ui,C=D.clamp;
const state=s=>s.S.orbit2100;
const log=(s,title,body,type='pol')=>{
 const o=state(s);
 o.journal.unshift({date:s.date(),title,body});o.journal.length=Math.min(18,o.journal.length);
 s.news(type,[s.me.i],title,[body],{i:2});
};
function rival(s){
 const n=s.me;
 return s.live().filter(b=>b!==n).sort((a,b)=>score(a)-score(b))[0];
 function score(b){
  return s.O(n.i,b.i)+(s.P(n.i,b.i).al?100:0)+(s.partners(n.i).includes(b.i)?100:0)-(s.neigh(n.i).includes(b.i)?55:0)
 }
}
function call(s,k,b){
 const n=s.me,a=b.i,x=s.own(n.i).find(r=>s.G.adj[r.id].some(e=>s.S.R[e.r].owner===a));
 s.S.dec.push({k:'ax'+k,a,r:x?.id??n.cap});s.emit('decision')
}
function sway(s,n,b,amount){
 s.op(b.i,n.i,amount);s.op(n.i,b.i,Math.round(amount/2));
 const p=s.P(n.i,b.i);p.t=C(p.t-amount,0,100);
 s.mem(b.i,n.i,'inc',amount,'the Meridian emergency',36);
}
function heat(s,d){const o=state(s);o.heat=C(o.heat+d,0,100)}
function choice(k,title,story,options){
 D.DEC['ax'+k]={t:()=>title,x:(s,n,d)=>story(s.n(d.a).name,s.S.R[d.r].nm,n.name),
 o:options.map(([name,desc,act,cost])=>[name,desc,(s,n,d)=>{
  const b=s.n(d.a),o=state(s);
  if(cost)D.payOnce(n,'space',cost);
  o.handled++;act(s,n,b,d);
  s.hist('me',n.i,title+' — '+name);
  o.due=s.S.day+(o.next?16:s.r.i(29,53));
 },cost?(s,n)=>n.ec.tre>=cost:undefined])}
}
choice('Impact','A voice on the debris channel',(b,r)=>'A pilot is calling from a broken cargo tug. Two satellites have gone dark. Below you, a patrol from '+b+' has occupied the relay at '+r+'. Your last clear channel can carry one order.',[
 ['Command the counterattack','Fight for the relay now. The tug will drift out of range.',(s,n,b,d)=>{
  state(s).next='Inquiry';heat(s,20);sway(s,n,b,-14);
  log(s,'The relay goes silent','Your ground team is moving. Flight control has lost the pilot.','war');
  s.emit('skirmish',d)
 }],
 ['Send the rescue tug','Spend $1B. Recover the pilot and leave the relay contested.',(s,n,b)=>{
  state(s).next='Witness';heat(s,-8);n.pride+=6;
  log(s,'A second voice in the capsule','The pilot is alive. The flight recorder contains a second set of instructions.')
 },1],
 ['Share the flight logs','Invite a joint investigation. Give a rival access to your tracking data.',(s,n,b)=>{
  state(s).next='Leak';sway(s,n,b,14);b.intel[n.i]=C((b.intel[n.i]||0)+20,0,100);heat(s,-15);
  log(s,'Radar feeds opened',b.name+' has ordered a pullback. Both capitals can now see the same sky.','dip')
 }]
]);
choice('Witness','The pilot asks for asylum',b=>'The pilot says a freight algorithm sent the tug through a closed corridor. '+b+' wants its citizen back before the hearing.',[
 ['Protect the witness','Lose diplomatic trust. Gain 12 influence and the recorder.',(s,n,b)=>{sway(s,n,b,-12);s.S.me.pc+=12;heat(s,8);log(s,'The witness names the operator','The carrier had sold the same flight window twice. Parliament calls for an audit.')}],
 ['Arrange a public handover','Restore relations. The carrier keeps its secret.',(s,n,b)=>{sway(s,n,b,18);heat(s,-12);log(s,'A pilot comes home','A live broadcast ends with a handshake between the two crews.','dip')}]
]);
choice('Inquiry','Six missing minutes',(b,r)=>'A recording of the fight at '+r+' ends before the first shot. Families want the uncut feed. '+b+' threatens to walk out of talks.',[
 ['Release the whole feed','Lose 6 influence. Reduce tension and rebuild public trust.',(s,n,b)=>{s.S.me.pc-=6;sway(s,n,b,10);heat(s,-18);n.stab=C(n.stab+4,0,100);log(s,'The archive opens','The missing frames show two patrols following contradictory orders.')}],
 ['Back the commander','Gain 10 influence. Risk a border war.',(s,n,b)=>{s.S.me.pc+=10;sway(s,n,b,-20);heat(s,24);log(s,'Reservists called up',b.name+' recalls its ambassador.','war')}]
]);
choice('Leak','The whole planet is watching',b=>'A private broadcaster has the shared flight logs. Citizens of '+b+' are using the feed to find stranded crews. Your admirals see their own positions on television.',[
 ['Keep the channel open','Gain mutual trust. Expose another 15 intelligence points.',(s,n,b)=>{sway(s,n,b,12);heat(s,-10);b.intel[n.i]=C(b.intel[n.i]+15,0,100);log(s,'Civilian crews join the search','Rescue beacons now cross both networks.')}],
 ['Replace the transponders','Spend $2B and cut foreign intelligence by 25.',(s,n,b)=>{b.intel[n.i]=C(b.intel[n.i]-25,0,100);heat(s,8);log(s,'Fleet returns to private channels','The open feed drops to static.')},2]
]);
choice('Water','The reservoirs are on strike',(b,r)=>'At '+r+', the desalination union has locked out its scheduling AI. Hospital tanks have a day left. A water convoy from '+b+' is waiting.',[
 ['Buy the convoy','Spend $2B. Gain 5 water and improve relations.',(s,n,b)=>{n.hz.stock.water+=5;sway(s,n,b,8);heat(s,-8);log(s,'Tankers roll through the night','The hospitals are taking patients again.','econ')},2],
 ['Divert factory reserves','Spend up to 3 chips. Stabilize the city.',(s,n)=>{n.hz.stock.chips=Math.max(0,n.hz.stock.chips-3);n.stab=C(n.stab+3,0,100);log(s,'Chip plants stand idle','Production stops while the cooling water goes to emergency wards.','econ')}],
 ['Break the walkout','Lose 5 stability. Preserve factory output.',(s,n)=>{n.stab=C(n.stab-5,0,100);heat(s,14);log(s,'A second union walks out','Dockworkers join the desalination crews.')}]
]);
choice('Voice','Your voice declared war',b=>'An imitation of your voice ordered a strike on '+b+'. The fleet refused it. Two governors say the refusal proves the generals run the country.',[
 ['Invite foreign observers','Reduce tension. Spend 8 influence.',(s,n,b)=>{s.S.me.pc-=8;sway(s,n,b,12);heat(s,-20);log(s,'The fleet opens its logs','Observers confirm no launch order was issued.','dip')}],
 ['Suspend the governors','Gain 6 influence. Lose 4 stability and increase tension.',(s,n,b)=>{s.S.me.pc+=6;n.stab=C(n.stab-4,0,100);sway(s,n,b,-9);heat(s,16);log(s,'The governors appeal','The capital wakes to a crowd outside the courthouse.')}]
]);
choice('Freight','A train with no driver',(b,r)=>'A maintenance crew found a stranded autonomous freight train at '+r+'. Its manifest lists food. Inside are military chips marked for '+b+'.',[
 ['Seize the cargo','Gain 4 chips. Trigger a diplomatic confrontation.',(s,n,b)=>{n.hz.stock.chips+=4;sway(s,n,b,-18);heat(s,18);log(s,'Cargo impounded',b.name+' orders inspections of every incoming shipment.','dip')}],
 ['Escort it across the line','Earn $1B in transit fees. Improve relations.',(s,n,b)=>{D.payIn(n,'contracts',1);sway(s,n,b,8);heat(s,-10);log(s,'The railway reopens','The cargo clears customs under a shared seal.','econ')}]
]);
choice('Relay','The border goes dark',(b,r)=>'An unmanned column flying the colors of '+b+' has crossed into '+r+'. A field officer is waiting for orders.',[
 ['Take field command','Play a tactical battle. Risk escalation.',(s,n,b,d)=>{sway(s,n,b,-10);heat(s,16);log(s,'Field crews mobilize','The command link shifts to the forward patrol.','war');s.emit('skirmish',d)}],
 ['Negotiate a withdrawal','Give up 6 national pride to lower tension.',(s,n,b)=>{n.pride-=6;sway(s,n,b,6);heat(s,-16);log(s,'A line in the dust','The patrols return to their posts.','dip')}]
]);
const create=D.newGame;
D.newGame=function(cfg){
 const s=create(cfg),S=s.S;
 const o=S.orbit2100={heat:46,handled:0,due:24,next:null,journal:[],cool:0,boost:0,flash:8,bag:[]};
 if(S.mode!=='sandbox'){S.set.aggr=1.65;S.set.dis=1.25}
 for(const n of S.N){
  for(const key of Object.keys(D.TECH))n.tech[key]=Math.min(6,n.tech[key]+4);
  n.compute=true;n.nationalAI=true;delete n.aiDue;
  n.hz.science=Math.max(4,n.hz.science);n.hz.cyber=Math.max(3,n.hz.cyber);
  Object.assign(n.hz.stock,{water:22,chips:12});n.hz.auto=true;
  Object.assign(s.space(n),{surv:1,war:n.rich>=1?1:0});
  for(const [branch,unit] of [['army','walker'],['air','swarm']]){
   const a=S.armies.find(a=>a.n===n.i&&a.u.length<12&&D.corps(a)===branch)||s.newArmy(n.i,n.cap);
   a.u.push(s.unit(unit,14));a.au=1;
  }
 }
 if(s.me){
  const b=rival(s);
  if(b){o.contact=b.i;call(s,'Impact',b)}
  log(s,'Collision over the night side','A service tug and two satellites have dropped off the Meridian network.','tech');
 }
 s.save();return s
};
const day=M.dayParts;
M.dayParts=function*(){
 yield* day.call(this);
 const S=this.S,o=state(this),n=this.me;if(!o||S.me?.killed)return;
 if(S.day>=o.flash){
  // Open a real regional conflict where two rival powers already share a border.
  const pairs=[];
  for(const a of this.live()){
   if(a===n||this.atWar(a.i)||this.isNeu(a.i))continue;
   for(const i of this.neigh(a.i)){
    const b=this.n(i);
    if(!b?.alive||b===n||this.isNeu(i)||this.atWar(i)||this.partners(a.i).includes(i))continue;
    const p=this.P(a.i,i);if(p.al||p.na>S.day||p.tu>S.day)continue;
    pairs.push({a,b,p,score:p.t-this.O(a.i,i)})
   }
  }
  const top=pairs.sort((a,b)=>b.score-a.score)[0];
  if(top&&S.wars.length<4&&S.set.aggr>0){
   const {a,b,p}=top;
   p.t=Math.max(68,p.t+8);p.t=Math.min(100,p.t);
   if(S.mode!=='sandbox'&&(S.day===8||o.heat>=72||top.score>68&&this.r.chance(.42))){
    this.declare(a.i,b.i,[this.r.pick(['the seizure of a launch terminal','a dispute over emergency water rights','a failed handover of autonomous patrols'])],b.cap);heat(this,-14)
   }else this.news('dip',[a.i,b.i],a.name+' calls up reserves','A dispute with '+b.name+' over orbital access has reached the border.',{i:2})
  }
  o.flash=S.day+this.r.i(58,103);
 }
 if(!n?.alive||S.me.office!=='head'||S.me.pass||S.me.side||S.day<o.due||S.dec.length||S.fights.some(f=>f.w))return;
 const b=(o.next&&this.n(o.contact)?.alive&&o.contact!==n.i?this.n(o.contact):rival(this));
 if(!b)return;
 if(!o.bag.length)o.bag=this.r.shuffle(['Freight','Voice','Water','Relay']);
 const k=o.next||o.bag.pop();o.next=null;o.contact=b.i;call(this,k,b);o.due=S.day+45
};
const actions=[
 ['Retask the constellation',2,'+12% orbital battle support for 30 days. Requires national AI.',(s,n,o)=>{o.boost=s.S.day+30;o.sponsor=n.i}],
 ['Drop emergency water',1,'Restore 6 water reserves and 2 stability.',(s,n)=>{n.hz.stock.water+=6;n.stab=C(n.stab+2,0,100)}],
 ['Open a crisis hotline',1,'Lower global tension by 15 and ease pressure from a rival.',(s,n)=>{const b=rival(s);if(b)sway(s,n,b,9);heat(s,-15)}]
];
function allowed(s,i){
 const a=actions[i],n=s.me;
 return a&&s.authorizeTreasury(n)&&state(s).cool<=s.S.day&&n.ec.tre>=a[1]&&(i!==0||n.nationalAI)
}
M.orbitalOrder=function(i){
 if(!allowed(this,i))return false;
 const o=state(this),n=this.me,[title,cost,desc,run]=actions[i];
 D.payOnce(n,'space',cost);run(this,n,o);o.cool=this.S.day+20;log(this,title,desc,'tech');return true
};
const net=M.orbitNet;
M.orbitNet=function(n,foe,r){
 const o=state(this);return net.call(this,n,foe,r)+(o&&n?.nationalAI&&o.sponsor===n.i&&o.boost>this.S.day?.12:0)
};
U.ACT.axorder=i=>{
 const s=U.sim;
 if(!s.orbitalOrder(+i))return U.toast('Order unavailable');
 U.events(s.drain());U.hud();U.panel();U.autosave(1);U.toast('Meridian confirms your order')
};
U.PN.mil_orbit2100=()=>{
 const s=U.sim,o=state(s),d=s.S.day;
 return '<div class="axdesk"><small>OCV MERIDIAN &nbsp; / &nbsp; '+s.date()+'</small><h2>Orbital command</h2><p>Global tension '+o.heat+'/100 · '+s.S.wars.length+' wars · '+o.handled+' calls answered</p>'+
 '<progress max="100" value="'+o.heat+'"></progress><p>'+(o.heat>=72?'High risk of regional war. ':'')+(o.cool>d?'Next order in '+(o.cool-d)+' days.':'One ship order every 20 days.')+(o.boost>d?' Battle link tasked for '+(o.boost-d)+' more days.':'')+'</p>'+
 (s.me?actions.map(([t,c,desc],i)=>'<button class="btn" data-a="axorder:'+i+'" '+(allowed(s,i)?'':'disabled')+'>'+t+' · $'+c+'B</button><p>'+desc+'</p>').join(''):'Observer mode')+'</div><h3>Mission log</h3>'+
 o.journal.map(e=>'<div class="card"><small>'+U.esc(e.date)+'</small><h3>'+U.esc(e.title)+'</h3><p>'+U.esc(e.body)+'</p></div>').join('')
};
const force=U.PN.mil_force;
U.PN.mil_force=()=>'<button class="btn" style="width:100%;margin-bottom:12px" data-a="sub:orbit2100">Orbital command · Tension '+state(U.sim).heat+'/100</button>'+force();
})(globalThis.D);
