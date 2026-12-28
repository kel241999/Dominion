/* Fleet command shares the battle clock, pause gate and save boundary. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,colors=['#65f4d9','#ff876c'],labels={ship:'Destroyer',deck:'Carrier',guard:'Coast Guard',seal:'SEAL boat',jet:'Fighter',strike:'Strike jet',sub:'Submarine'};
const flying=u=>u.k==='jet'||u.k==='strike',shown=u=>u.k!=='sub'||!u.s||u.vis;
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
 const color=colors[u.s],jet=flying(u),deck=u.k==='deck';
 if(u.k==='sub'){
  /* below the surface: a shadow with a bright edge. Up, or found: the hull and its sail */
  g.save();g.translate(u.x,u.y);g.rotate(u.a);g.globalAlpha=u.vis?1:.62;
  g.beginPath();g.ellipse(0,0,19,4.6,0,0,Math.PI*2);g.fillStyle=u.vis?'#1b2c3a':'#05202e';g.fill();
  if(!u.vis)g.setLineDash([3,3]);g.strokeStyle=color;g.lineWidth=1.6;g.stroke();g.setLineDash([]);
  g.fillStyle=u.vis?'#7d95a3':'#2a5164';g.fillRect(-1,-1.8,8,3.6);line(g,-17,-5,-17,5,color,2);g.restore();
  const y=u.y-15;g.fillStyle='#001825';g.fillRect(u.x-12,y,24,4);g.fillStyle=color;g.fillRect(u.x-11,y+1,22*u.hp/u.mx,2);return;
 }
 const scale=deck?1.37:u.k==='seal'?.57:u.k==='guard'?.82:1;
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
    <header><div><small>${drill?'EXERCISE':patrol?'CONVOY RAID':'FLEET ACTION'}${b.form[0]>1.1?' · SHARP CREWS':b.form[0]<.91?' · TIRED CREWS':''}</small><b>${E(b.sides[0].name)} vs ${E(b.sides[1].name)}</b></div><button data-sea="pause">Start</button></header>
    <div class="waters"><canvas width="840" height="1240" aria-label="Fleet battle. Tap an enemy vessel to focus fire."></canvas></div>
    <footer><div class="seaInfo"></div>
    <div class="maneuver"><button data-sea="line">Line</button><button data-sea="push">Press</button><button data-sea="screen">Air defense</button></div>
    <div class="maneuver"><button data-sea="scan">UAV</button><button data-sea="strike">Air strike</button><button data-sea="stores" style="color:#9df7ef">Arsenal</button><button data-sea="auto">${drill?'Leave':'Auto finish'}</button></div></footer><div class="navWeapons" hidden style="position:absolute;inset:6% 4%;z-index:9;max-width:520px;margin:auto;overflow:auto;touch-action:pan-y;background:#081f30f7;border:1px solid #79ddcd88;border-radius:16px;padding:15px"></div></div>`;
  this.root=host.firstElementChild;this.cv=host.querySelector('canvas');this.g=this.cv.getContext('2d');this.bg=water();
  this.buttons=Object.fromEntries([...host.querySelectorAll('button')].map(el=>[el.dataset.sea,el]));
  this.info=host.querySelector('.seaInfo');
  this.sel=null;
  this.root.onclick=e=>{
   const k=e.target.closest('button')?.dataset.sea;
   if(b.out){if(k==='pause')end();return}
   if(D.fleetMenu(this,k))return;
   if(k==='auto'){
    if(drill)return end();
    b.auto=true;b.recall(0);b.run();this.finish();return;
   }
   if(k==='pause'){this.pause=!this.pause;this.started=true}
   else if(k){if(b.command(0,k)){D.audio.play(k==='strike'?'jet':'tap');if(['line','push','screen'].includes(k))this.sel=null}}
   else if(e.target===this.cv)this.tap(this.pick(e));
   this.draw();this.hud();
  };
  this.draw();this.hud();
 }
 /* What a tap means. An enemy: everyone fires on it, or only the ship you picked. Your own ship: pick it.
    Open water with a ship picked: go there. */
 tap(hit){
  if(!hit)return;
  const b=this.b,u=hit.u,own=this.sel?.hp>0?this.sel:null;
  if(u?.s===1){
   if(own&&b.command(0,'aim',{u:own,v:u})){this.sel=null;this.say=[labels[own.k]+' takes its own target',b.time+3]}
   else if(!b.command(0,'focus',u))return;
  }else if(u&&!flying(u))this.sel=own===u?null:u;
  else if(own&&b.command(0,'go',{u:own,x:hit.x,y:hit.y})){this.sel=null;this.say=[labels[own.k]+' under way',b.time+3]}
  else return;
  D.audio.play('tap');
 }
 // The hull nearest to a tap on the drawn chart, and the place on the water.
 pick(e){
  const box=this.cv.getBoundingClientRect(),x=(e.clientX-box.left)*420/box.width,y=(e.clientY-box.top)*620/box.height;
  let u=null,d=36;
  for(const v of this.b.units)if(v.hp>0&&!flying(v)&&shown(v)){
   const q=Math.hypot(x-v.x,y-v.y)+(v.s?0:this.sel&&this.sel!==v?14:5);if(q<d){d=q;u=v}
  }
  return {u,x,y};
 }
 finish(){
  this.pause=true;const b=this.b,o=b.out;
  const result=this.end(o,true);
  this.draw();D.audio.play(o.win?'win':'lose');
  this.buttons.pause.textContent='Done';
  this.root.querySelector('header b').textContent=o.win?'Sea victory':'Fleet repelled';
  /* what went down. A campaign battle knows the names, an exercise only the hulls */
  const words=k=>{const q=[];if(k.dd)q.push(k.dd+' ship'+(k.dd>1?'s':''));if(k.ss)q.push(k.ss+' submarine'+(k.ss>1?'s':''));for(const c of k.cv)q.push('the carrier '+c);return q.length?D.list(q):'nothing'};
  const ka=o.ka||{dd:o.la,ss:o.subs?.[0]||0,cv:[]},kb=o.kb||{dd:o.lb,ss:o.subs?.[1]||0,cv:[]},hurt=o.decks[0]&&!ka.cv.length&&!this.drill;
  this.root.querySelector('footer').innerHTML=`<b>${this.patrol?'Convoy disrupted · '+E(b.sides[o.win?1:0].name):'You lost '+E(words(ka))+' · They lost '+E(words(kb))}</b><p>Aircraft downed · you ${o.air[0]}, they ${o.air[1]}</p>${hurt?'<p>Your carrier limps home. 90 days in the yard</p>':''}<p>${E(result||'Exercise complete')}</p>`;
 }
 frame(dt){
  const b=this.b;if(this.pause||b.out)return;
  this.acc+=Math.min(.2,dt)*D.combatPlayback;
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
  const order={line:'Balanced fire',push:'Close in · +15% vs ships',screen:'Screen · +35% vs aircraft, better sonar'}[o.stance];
  const contact=b.units.some(u=>u.s&&u.k==='sub'&&u.hp>0&&u.vis),mine=b.units.some(u=>!u.s&&u.k==='sub'&&u.hp>0);
  const note=this.sel?.hp>0?labels[this.sel.k]+' picked · tap the sea to send it, a red ship to attack':this.say&&this.say[1]>t?this.say[0]:contact?'Submarine contact! Destroyers and cutters can hit it':'';
  const totals=[0,0];
  for(const u of b.units)if(!flying(u))totals[u.s]+=u.hp;
  const hazards=b.hazards||[],sweeper=b.units.find(u=>u.s===0&&u.hp>0&&u.sweepUntil>t);
  const mineChart=hazards.length||sweeper?'<svg aria-label="Mine chart" viewBox="0 0 84 80" style="width:60px;height:55px;background:#14394a">'+hazards.map(m=>'<circle cx="'+m.x/5+'" cy="'+m.y/8+'" r="2.5" fill="'+(m.s?'#ff946f':'#ffe194')+'"/>').join('')+b.units.filter(u=>u.hp>0&&(u.k==='ship'||u.k==='guard')).map(u=>'<rect x="'+(u.x/5-1.5)+'" y="'+(u.y/8-2)+'" width="3" height="4" fill="'+(u.s?'#e89587':'#8bdfda')+'"/>').join('')+'</svg>':'';
  const share=100*totals[0]/Math.max(1,totals[0]+totals[1]);
  this.info.innerHTML=`${mineChart}<div class="seaHealth"><i style="width:${share}%"></i></div><b>${D.fleetTimeLimit-Math.floor(t)}s · ${sweeper?'Sweeper active · ':''}${v&&shown(v)?labels[v.k]+' '+(v.id+1):'Clear'}${route}</b><span>${note?note:!this.started?'Tap a red ship to focus fire. Tap your own, then the sea, to send it.':scan?'UAV tracking · '+Math.ceil(o.uav-t)+'s left':order+(deck?'':' · Carrier required for UAV & strikes')}</span>`;
 }
 draw(){
  const b=this.b,g=this.g,t=b.time,o=b.orders[0],focus=b.target(0),still=D.display.reduced;
  g.setTransform(2,0,0,2,0,0);g.drawImage(this.bg,0,0,420,620);
  if(o.uav>t&&b.deck(0)){
   g.setLineDash([6,4]);
   for(const u of b.units)if(u.s&&u.hp>0&&u.to&&shown(u)){
    const c=u===focus?'#ffda78':'#c0faff9c';
    line(g,u.x,u.y,u.to.x,u.to.y,c,2);ring(g,u.to.x,u.to.y,7,c,2);
   }
   g.setLineDash([]);
  }
  for(const u of b.units)if(!u.s&&u.hp>0&&u.go){g.setLineDash([4,5]);line(g,u.x,u.y,u.go.x,u.go.y,'#65f4d9aa',1.5);g.setLineDash([]);ring(g,u.go.x,u.go.y,5,'#65f4d9',1.5)}
  for(const layer of [false,true])for(const u of b.units)if(u.hp>0&&flying(u)===layer&&shown(u))icon(g,u,t,still);
  if(this.sel?.hp>0)ring(g,this.sel.x,this.sel.y,29,'#ffffff',2);
  if(focus&&shown(focus))ring(g,focus.x,focus.y,focus.k==='deck'?34:26,'#ffdf8a',2);
  for(const f of b.fx){
   const age=t-f.t;
   if(f.ping){if(age<.8){g.globalAlpha=1-age/.8;ring(g,f.X,f.Y,8+age*46,'#7dfbe0',2);g.globalAlpha=1}continue}
   if(f.torp){if(age<.7){g.globalAlpha=.8*(1-age/.7);line(g,f.x,f.y,f.x+(f.X-f.x)*Math.min(1,age*2.6),f.y+(f.Y-f.y)*Math.min(1,age*2.6),'#e8ffff',2.4);g.globalAlpha=1}}
   else if(f.deep){if(age<.5)for(const[a,c]of[[-9,4],[8,-6],[2,9]])ring(g,f.X+a,f.Y+c,3+age*30,'#d9fbff',2);continue}
   else if(age<.18)line(g,f.x,f.y,f.X,f.Y,colors[f.s],f.bomb?4:1.7);
   if(!f.hit||age>.36&&!f.down)continue;
   g.globalAlpha=1-age/.8;
   ring(g,f.X,f.Y,3+age*(f.down?44:28),f.down?'#ff9556':'#ffdf92',f.down?5:2);
   g.globalAlpha=1;
  }
 }
}
D.SeaView=SeaView;
/* id: who to fight. q: the strait they hold shut. call: a battle the war at sea brought about, see navyview.js */
U.startFleet=(id,q=null,patrol=false,call=null)=>{
 if(U.bv)return;
 const drill=id===undefined,s=U.sim,n=drill?null:s.me,rival=drill?null:s.n(id);
 if(!drill){
  if(!n||!s.hostile(n,rival)||(!q&&!patrol&&!s.fleetGroup(rival).ships&&!s.subs(rival))||(!q&&!call&&(!U.mine()||s.S.me.office!=='head'||!s.coastal(n.i)||!s.coastal(id))))return;
  if(patrol?(!n.corvette||n.patrolDue>s.S.day):(!s.fleetGroup(n).ships||!q&&!call&&n.fleetDue>s.S.day))return U.toast('Fleet unavailable');
 }
 const template={ships:4,power:5,deck:true,wings:2,guard:true,seal:true,subs:3,subPower:4};
 const b=drill?new D.FleetBattle(Date.now(),[{...template,name:'Azure'},{...template,name:'Ember'}]):s.seaFight(n.i,id,false,patrol);
 const host=document.querySelector('#bt');host.classList.add('on');D.audio.mood('battle');
 U.bv=new D.SeaView(host,b,(result,settle)=>{
  if(settle){
   if(drill)return;
   if(patrol)s.skirmish(n,rival,result);else if(call)s.seaResolve(call,'cmd',result);else s.naval(n.i,id,q,result,{cmd:true});
   const bt=s.S.me.bt;if(bt&&!patrol)bt[result.win?'w':'l']++;
   const supply=s.seaSupply(s.war(n.i,id),n.i);
   return (q?(result.win?'Blockade lifted · ':'Blockade held · '):'')+D.convoyText(supply);
  }
  U.endBattle();
  if(!drill){U.events(s.drain());U.hud();if(U.tab!=='world')U.panel();U.autosave(1)}
 },drill,patrol);
};
A.seaDrill=()=>U.startFleet();
A.fleetFight=id=>U.startFleet(+id);
})(globalThis.D);
