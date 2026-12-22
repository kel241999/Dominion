/* Fleet command shares the battle clock, pause gate and save boundary. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,colors=['#65f4d9','#ff876c'],labels={ship:'Destroyer',deck:'Carrier',guard:'Coast Guard',seal:'SEAL boat',jet:'Fighter',strike:'Strike jet'};
const flying=u=>u.k==='jet'||u.k==='strike';
function line(g,x,y,X,Y,color,width=1){
 g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
}
function ring(g,x,y,r,color,width=1){
 g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
}
function shape(g,coords,color){
 g.beginPath();for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
 g.closePath();g.fillStyle=color;g.fill();
}
function water(){
 const cv=document.createElement('canvas');cv.width=840;cv.height=1240;
 const g=cv.getContext('2d'),r=new D.Rng('soundings');
 g.scale(2,2);
 const grad=g.createLinearGradient(0,0,420,620);
 ['#165567','#10394f','#08283f','#105061'].forEach((c,i)=>grad.addColorStop(i/3,c));
 g.fillStyle=grad;g.fillRect(0,0,420,620);
 for(let j=0;j<2100;j++){
  let x=r.f()*420,y=r.f()*620;
  line(g,x,y,x+r.f()*15,y-1,j%3?'#021f351f':'#a5f3f41a',r.f()*1.4);
 }
 for(let i=10;i<620;i+=50){line(g,0,i,420,i,'#a1edfb19');line(g,i,0,i,620,'#a1edfb19')}
 for(let i=1;i<=4;i++)ring(g,210,310,i*75,'#aeebf315');
 line(g,0,310,420,310,'#b6f0f949');
 return cv;
}
function icon(g,u,t,still){
 const color=colors[u.s],jet=flying(u),deck=u.k==='deck',scale=deck?1.37:u.k==='seal'?.57:u.k==='guard'?.82:1;
 g.save();g.translate(u.x,u.y);g.rotate(u.a);g.scale(scale,scale);
 if(jet){
  const a=[17,0,5,3,-5,13,-8,13,-6,3,-13,5,-10,0,-13,-5,-6,-3,-8,-13,-5,-13,5,-3];
  g.save();g.translate(12,8);shape(g,a,'#00132370');g.restore();
  line(g,-10,0,-25,0,'#ffe7ac80',2);
  shape(g,a,'#041e31');g.scale(.87,.87);shape(g,a,u.k==='strike'?'#ffcf70':'#ebf3ef');
  line(g,10,0,2,0,'#294361',3);line(g,-6,-10,-6,10,color,3);
 }else{
  const w=still?0:Math.sin(t*6+u.id)*4;
  for(const d of [-1,1]){
   shape(g,[10,3*d,-38+w,14*d,-17,8*d,-12,4*d],'#bffff627');
   line(g,-12,d*3,-30+w,d*5,'#c4faff75',2);
  }
  const hull=deck?[22,-8,22,8,-6,9,-20,6,-20,-8]:[22,0,10,7,-17,6,-19,0,-17,-6,10,-7];
  g.save();g.translate(-2,3);shape(g,hull,'#021423b5');g.restore();
  shape(g,hull,color);g.scale(.91,.84);shape(g,hull,u.k==='guard'?'#f5ebe2':'#95b0bc');
  if(deck){
   g.fillStyle='#41556a';g.fillRect(-19,-7,40,14);
   line(g,-19,4,20,-3,'#fff6ce',1);line(g,-19,0,21,0,'#f6d886',1);
   g.fillStyle='#d4dee4';g.fillRect(-6,-8,11,4);
   for(let x=-14;x<16;x+=6)line(g,x,5,x+2,5,'white',1);
  }else{
   g.fillStyle='#334b60';g.fillRect(-9,-4,15,8);g.fillStyle='#e0eced';g.fillRect(-3,-3,7,6);
   line(g,8,0,16,0,'#283d50',2);line(g,-11,-5,-11,5,u.k==='guard'?'#dc552b':color,3);
  }
 }
 g.restore();
 const y=u.y-(jet?18:deck?31:21);
 g.fillStyle='#001825';g.fillRect(u.x-14,y,28,4);g.fillStyle=color;g.fillRect(u.x-13,y+1,26*u.hp/u.mx,2);
}
class SeaView{
 constructor(host,b,end,drill,patrol){
  this.b=b;this.end=end;this.acc=0;this.pause=true;this.drill=drill;this.patrol=patrol;
  host.innerHTML=`<div class="ocean">
    <header><div><small>${drill?'EXERCISE':patrol?'CONVOY RAID':'FLEET ACTION'}</small><b>${E(b.sides[0].name)} vs ${E(b.sides[1].name)}</b></div><button data-sea="pause">Start</button></header>
    <div class="waters"><canvas width="840" height="1240" aria-label="Fleet battle. Tap an enemy vessel to focus fire."></canvas></div>
    <footer><div class="seaInfo"></div>
    <div class="maneuver"><button data-sea="line">Line</button><button data-sea="push">Press</button><button data-sea="screen">Air defense</button></div>
    <div class="maneuver"><button data-sea="scan">UAV</button><button data-sea="strike">Air strike</button><button data-sea="auto">${drill?'Leave':'Auto finish'}</button></div></footer></div>`;
  this.root=host.firstElementChild;this.cv=host.querySelector('canvas');this.g=this.cv.getContext('2d');this.bg=water();
  this.buttons=Object.fromEntries([...host.querySelectorAll('button')].map(el=>[el.dataset.sea,el]));
  this.info=host.querySelector('.seaInfo');
  this.root.onclick=e=>{
   const k=e.target.closest('button')?.dataset.sea;
   if(b.out){if(k==='pause')end();return}
   if(k==='auto'){
    if(drill)return end();
    b.auto=true;b.run();this.finish();return;
   }
   if(k==='pause'){this.pause=!this.pause;this.started=true}
   else if(k&&b.command(0,k))D.audio.play(k==='strike'?'jet':'tap');
   else if(e.target===this.cv){
    const best=this.pick(e);
    if(best&&b.command(0,'focus',best))D.audio.play('tap');
   }
   this.draw();this.hud();
  };
  this.draw();this.hud();
 }
 // The enemy hull nearest to a tap on the drawn chart.
 pick(e){
  const box=this.cv.getBoundingClientRect(),x=(e.clientX-box.left)*420/box.width,y=(e.clientY-box.top)*620/box.height;
  let best,d=36;
  for(const u of this.b.units)if(u.s&&u.hp>0&&!flying(u)){
   const q=Math.hypot(x-u.x,y-u.y);if(q<d){d=q;best=u}
  }
  return best;
 }
 finish(){
  this.pause=true;const b=this.b,o=b.out;
  const result=this.end(o,true);
  this.draw();D.audio.play(o.win?'win':'lose');
  this.buttons.pause.textContent='Done';
  this.root.querySelector('header b').textContent=o.win?'Sea victory':'Fleet repelled';
  this.root.querySelector('footer').innerHTML=`<b>${this.patrol?'Convoy disrupted · '+E(b.sides[o.win?1:0].name):'Ships lost · '+o.la+' friendly / '+o.lb+' enemy'}</b><p>Aircraft downed · ${o.air[0]} friendly kills / ${o.air[1]} enemy kills</p>${o.decks[0]&&!this.drill?'<p>Carrier under repair for 90 days</p>':''}<p>${E(result||'Exercise complete')}</p>`;
 }
 frame(dt){
  const b=this.b;if(this.pause||b.out)return;
  this.acc+=Math.min(.2,dt);
  if(this.acc<.05)return;
  while(this.acc>=.05&&!b.out){b.step();this.acc-=.05}
  if(b.out)return this.finish();
  this.draw();if(b.tick>=(this.nextHud||0)){this.hud();this.nextHud=b.tick+4}
 }
 hud(){
  const b=this.b,o=b.orders[0],v=b.target(0),t=b.time,btn=this.buttons,deck=b.deck(0),scan=o.uav>t&&deck;
  btn.pause.textContent=this.pause?(this.started?'Resume':'Start'):'Pause';
  for(const k of ['line','push','screen'])btn[k].classList.toggle('chosen',o.stance===k);
  for(const k of ['scan','strike']){
   const wait=Math.ceil(o[k]-t);
   btn[k].disabled=!deck||wait>0;
   btn[k].textContent=(k==='scan'?'UAV':'Air strike')+(!deck?' • off':wait>0?' '+wait+'s':'');
  }
  const route=scan&&v?.to?' · '+Math.round(v.to.x)+', '+Math.round(v.to.y)+' in '+Math.max(0,(v.to.at-b.tick)/20).toFixed(1)+'s':'';
  const order={line:'Balanced fire',push:'Close in · +15% vs ships',screen:'Screen · +35% vs aircraft'}[o.stance];
  const totals=[0,0];
  for(const u of b.units)if(!flying(u))totals[u.s]+=u.hp;
  const share=100*totals[0]/Math.max(1,totals[0]+totals[1]);
  this.info.innerHTML=`<div class="seaHealth"><i style="width:${share}%"></i></div><b>${90-Math.floor(t)}s · ${v?labels[v.k]+' '+(v.id+1):'Clear'}${route}</b><span>${!this.started?'Tap red to focus fire. Most hull HP wins.':scan?'UAV tracking · '+Math.ceil(o.uav-t)+'s left':order+(deck?'':' · Carrier required for UAV & strikes')}</span>`;
 }
 draw(){
  const b=this.b,g=this.g,t=b.time,o=b.orders[0],focus=b.target(0),still=D.display.reduced;
  g.setTransform(2,0,0,2,0,0);g.drawImage(this.bg,0,0,420,620);
  if(o.uav>t&&b.deck(0)){
   g.setLineDash([6,4]);
   for(const u of b.units)if(u.s&&u.hp>0&&u.to){
    const c=u===focus?'#ffda78':'#c0faff9c';
    line(g,u.x,u.y,u.to.x,u.to.y,c,2);ring(g,u.to.x,u.to.y,7,c,2);
   }
   g.setLineDash([]);
  }
  for(const layer of [false,true])for(const u of b.units)if(u.hp>0&&flying(u)===layer)icon(g,u,t,still);
  if(focus)ring(g,focus.x,focus.y,focus.k==='deck'?34:26,'#ffdf8a',2);
  for(const f of b.fx){
   const age=t-f.t;
   if(age<.18)line(g,f.x,f.y,f.X,f.Y,colors[f.s],f.bomb?4:1.7);
   if(!f.hit||age>.36&&!f.down)continue;
   g.globalAlpha=1-age/.8;
   ring(g,f.X,f.Y,3+age*(f.down?44:28),f.down?'#ff9556':'#ffdf92',f.down?5:2);
   g.globalAlpha=1;
  }
 }
}
D.SeaView=SeaView;
U.startFleet=(id,q=null,patrol=false)=>{
 if(U.bv)return;
 const drill=id===undefined,s=U.sim,n=drill?null:s.me,rival=drill?null:s.n(id);
 if(!drill){
  if(!n||!s.hostile(n,rival)||(!q&&!patrol&&!s.fleetGroup(rival).ships)||(!q&&(!U.mine()||s.S.me.office!=='head'||!s.coastal(n.i)||!s.coastal(id))))return;
  if(patrol?(!n.corvette||n.patrolDue>s.S.day):(!s.fleetGroup(n).ships||!q&&n.fleetDue>s.S.day))return U.toast('Fleet unavailable');
 }
 const template={ships:4,power:5,deck:true,wings:2,guard:true,seal:true};
 const b=drill?new D.FleetBattle(Date.now(),[{...template,name:'Azure'},{...template,name:'Ember'}]):s.seaFight(n.i,id,false,patrol);
 const host=document.querySelector('#bt');host.classList.add('on');D.audio.mood('battle');
 U.bv=new D.SeaView(host,b,(result,settle)=>{
  if(settle){
   if(drill)return;
   if(patrol)s.skirmish(n,rival,result);else s.naval(n.i,id,q,result);
   const supply=s.seaSupply(s.war(n.i,id),n.i);
   return (q?(result.win?'Blockade lifted · ':'Blockade held · '):'')+D.convoyText(supply);
  }
  U.endBattle();
  if(!drill){U.events(s.drain());U.hud();if(U.tab!=='world')U.panel();U.autosave(1)}
 },drill,patrol);
};
A.seaDrill=()=>U.startFleet();
A.fleetFight=id=>U.startFleet(+id);
// Temporarily dock damaged carriers without mutating the world map.
const drawFleet=D.drawCarriers;
D.drawCarriers=function(m,g,t){
 const S=m.S;
 if(!S.N.some(n=>n.deckRepair>S.day))return drawFleet(m,g,t);
 const view=Object.create(m);
 view.S={...S,N:S.N.filter(n=>!(n.deckRepair>S.day))};
 return drawFleet(view,g,t);
};
function command(){
 const s=U.sim,n=s.me,f=s.fleetGroup(n),wait=(n.fleetDue||0)-s.S.day;
 const wars=s.warsOf(n.i).filter(w=>!w.civil);
 if(!s.coastal(n.i)&&!wars.length)return '';
 return `<section class="ops"><div class="signal">SEA CONTROL</div>
 <div class="console"><b>${f.ships} ships · ${f.wings} fighter wings${f.guard?' · Coast Guard':''}${f.seal?' · SEAL boat':''}</b>
 <p>${f.deck?'Carrier ready · UAV and air strikes':n.deckRepair>s.S.day?'Carrier repairs · '+(n.deckRepair-s.S.day)+' days':'Ready Air Force gunships and SEAL teams join automatically. A carrier adds fighters, UAV and strikes.'}</p>
 ${wars.map(w=>{
  const supply=s.seaSupply(w,n.i),foes=w.A.includes(n.i)?w.B:w.A;
  return `<p><b>${E(w.nm)}</b> · ${supply.edge>.2?'Superior':supply.edge<-.2?'Outmatched':'Contested'}<br>${D.convoyText(supply)}</p>`+
   (s.S.me.office==='head'&&s.coastal(n.i)?foes.filter(i=>s.hostile(n,s.n(i))&&s.coastal(i)&&s.fleetGroup(s.n(i)).ships).map(i=>
    `<button class="btn" data-a="fleetFight:${i}" ${wait>0||!f.ships?'disabled':''}>${wait>0?'Regroup · '+wait+' days':f.ships?'Engage '+E(s.n(i).name):'Commission warships'}</button>`).join(''):'');
 }).join('')}
 <small>Win battles to protect cargo and rations. Cargo boosts battlefield supply. Food restores morale. Fleet actions take 60 days to regroup.</small></div></section>`;
}
for(const tab of ['mil_branches','mil_wars']){
 const prior=U.PN[tab];U.PN[tab]=function(...args){const html=prior.apply(this,args);
  if(!U.mine())return html;
  return command()+(tab==='mil_branches'?html.replace('One flagship on coastal patrol. +25% fleet strength with supporting ships.','+25% fleet strength, deck fighters, targeted air strikes and live UAV routes.'):html)};
}
})(globalThis.D);
