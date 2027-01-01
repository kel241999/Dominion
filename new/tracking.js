/* ==== tracking.js ==== 2030 flight desk. Reuse the globe projection from Meridian. */
(function(D){
'use strict';
const U=D.ui,A=U.ACT,T=Math.PI*2,C=D.clamp;
function panel(g,x,y,a,color){
 g.save();g.translate(x,y);g.rotate(a);g.scale(1.22,1.22);
 g.fillStyle='#cfecff';g.fillRect(-14,-1,28,2);
 for(const l of [-18,6]){
  g.fillStyle='#2862ca';g.strokeStyle='#89deff';g.lineWidth=.85;g.fillRect(l,-5,12,10);g.strokeRect(l,-5,12,10);
  g.fillStyle='#a6cae6';for(let i=1;i<=2;i++)g.fillRect(l+i*4,-5,.6,10);
  g.fillStyle='#b3dfff';g.fillRect(l,0,12,.5)
 }
 g.fillStyle=color;g.fillRect(-4,-6,8,12);g.fillStyle='#fff';g.beginPath();g.arc(0,-6,5,0,Math.PI);g.fill();g.restore()
}
function globe(canvas,s,polar){
 const g=canvas.getContext('2d'),G=s.G,W=600,R=195,X=300,Y=265;
 const sphere=(x,y)=>{
  const a=T*x/G.W,b=Math.PI*(.5-y/G.H),v=Math.cos(b);
  return [v*Math.sin(a),Math.sin(b),v*Math.cos(a)]
 };

 const land=G.land.map(c=>({center:sphere(c.x,c.y),color:c.y<=D.iceLine(G)?D.mix(s.S.N[s.S.R[c.r].owner].col,'#e5faff',.81):D.mix(s.S.N[s.S.R[c.r].owner].col,'#87ba90',.34),
  pts:c.poly.filter((_,i)=>i%Math.max(1,Math.ceil(c.poly.length/24))===0).map(([x,y])=>sphere(x,y))}));
 // Bake vertices once per sheet. Only rotate and project them during a drag.
 const thaw=D.arcticOpen(s.S.day),north=D.iceLine(G),edge=north*(thaw?.63:1);
 const ice=[],rng=new D.Rng('polar/'+G.seed);
 const pole=sphere(0,0),ring=[];
 for(let i=0;i<96;i++){
  const x=G.W*i/96,y=edge*(.44+.055*Math.sin(i*.4)+rng.r(-.04,.04));
  ring.push(sphere(x,y))
 }
 const core={pts:ring,color:'#a5dfef'};
 const fan=ring.map((pt,i)=>({pts:[pole,pt,ring[(i+1)%ring.length]],color:core.color,rim:core.color}));
 for(const f of D.iceFloes(G,thaw)){
  if(f.c.x<0||f.c.x>=G.W||f.c.y<0)continue;
  const pts=f.edge.map(([x,y])=>sphere(x,Math.max(0,y)));
  const color=D.mix('#77bcd8','#f3fdff',C(f.cover*.9+rng.r(.08,.32),0,1));
  ice.push({pts,color,rim:f.shelf?'#8cc6dd':'#c0f4ff'});
  if(D.display.quality!=='Low'){
   const mid=sphere(f.c.x,f.c.y);
   ice.push({pts:[pts[0],pts[1],pts[2],mid],color:'#ffffff55'})
  }
 }
 const home=G.land[s.me?.cap]||G.land[0],lat=Math.PI*(.5-home.y/G.H);
 let yaw=T*home.x/G.W,pitch=polar?Math.PI/2:Math.min(C(lat,.32,.65),lat+1.23),hits=[],down=null;
 function draw(){
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  function project(a,b,r=R){
   const u=a-yaw,v=Math.cos(b),z=v*Math.cos(u),y=Math.sin(b);
   return [X+r*v*Math.sin(u),Y-r*(y*cp-z*sp),y*sp+z*cp]
  }
  g.lineWidth=1;g.clearRect(0,0,W,530);hits=[];
  for(let i=1;i<100;i++){g.fillStyle=i%3?'#b5e8ff99':'#ffffff';g.fillRect(i*137%W,i*i*29%530,2,2)}
  const glow=g.createRadialGradient(X,Y,R,X,Y,R+42);
  glow.addColorStop(0,'#64e5f35e');glow.addColorStop(.36,'#64e5f31d');glow.addColorStop(1,'#64e5f300');
  g.fillStyle=glow;g.fillRect(0,0,W,530);
  const sea=g.createRadialGradient(218,159,5,X,Y,R);sea.addColorStop(0,'#237379');sea.addColorStop(.68,'#104454');sea.addColorStop(1,'#031533');
  g.save();g.beginPath();g.arc(X,Y,R,0,T);g.fillStyle=sea;g.fill();
  function line(arr,col){
   g.beginPath();let go=false;for(const [x,y,z] of arr){if(z>0){if(go)g.lineTo(x,y);else g.moveTo(x,y)}go=z>0}
   g.strokeStyle=col;g.stroke()
  }
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  function surface({center,pts,color,rim}){
   if(center&&center[1]*sp+(center[2]*cy+center[0]*sy)*cp<-.12)return;
   // Clip edges crossing the horizon so the far side never folds onto the near side.
   let last=pts[pts.length-1],z0=last[2]*cy+last[0]*sy;
   let d0=last[1]*sp+z0*cp,x0=last[0]*cy-last[2]*sy,y0=last[1]*cp-z0*sp;
   g.beginPath();let n=0;
   for(const pt of pts){
    const z=pt[2]*cy+pt[0]*sy,d=pt[1]*sp+z*cp,x=pt[0]*cy-pt[2]*sy,y=pt[1]*cp-z*sp;
    if((d0>=0)!==(d>=0)){
     const f=d0/(d0-d),u=x0+(x-x0)*f,v=y0+(y-y0)*f,k=R/(Math.hypot(u,v)||1);
     g.lineTo(X+u*k,Y-v*k);n++
    }
    if(d>=0){g.lineTo(X+R*x,Y-R*y);n++}
    x0=x;y0=y;d0=d
   }
   if(n<3)return;
   g.closePath();g.fillStyle=color;g.fill();
   if(rim||center){g.strokeStyle=rim||'#0c325bbb';g.stroke()}
  }
  const extent=Math.PI*edge/G.H;
  if(pitch>extent*.55)surface(core);
  else if(pitch>-extent*.55)fan.forEach(surface);
  if(pitch>-extent-.35)ice.forEach(surface);
  land.forEach(surface);
  for(let i=-6;i<=6;i++)line(Array.from({length:81},(_,j)=>project(j*T/80,i*.23)),'#bdedff33');
  for(let i=0;i<24;i++)line(Array.from({length:45},(_,j)=>project(i*T/24,Math.PI*(j/44-.5))),'#bdedff33');
  // Cloud streaks stay on the globe as the player turns it.
  if(!D.display.reduced&&D.display.quality!=='Low'){
   g.save();g.lineCap='round';
   for(let i=0;i<24;i++){
    const a=i*2.39996,b=Math.sin(i*28.17)*1.08;
    g.lineWidth=2+i%4;
    const band=[];
    for(let j=0;j<16;j++)band.push(project(a+j*.022,b+.034*Math.sin(j*.31+i)));
    line(band,'#e8fbff37')
   }
   g.restore()
  }
  g.beginPath();g.arc(X,Y,R,0,T);g.clip();
  const rim=g.createRadialGradient(X,Y,0,X,Y,R);
  rim.addColorStop(0,'#64ccff00');rim.addColorStop(.82,'#66caff08');
  rim.addColorStop(.97,'#76ddff44');rim.addColorStop(1,'#a2eeffaa');
  g.fillStyle=rim;g.fillRect(0,0,W,530);
  const shade=g.createLinearGradient(200,105,445,400);shade.addColorStop(0,'#80efff08');shade.addColorStop(.53,'#11274014');shade.addColorStop(.85,'#06122ba8');shade.addColorStop(1,'#010823ed');g.fillStyle=shade;g.fillRect(0,0,W,530);
  if(!polar)for(const n of s.live()){
   const c=G.land[n.cap],[x,y,z]=project(T*c.x/G.W,Math.PI*(.5-c.y/G.H));
   if(z<.07)continue;
   hits.push({x,y,n});g.beginPath();g.arc(x,y,n===s.me?9:5,0,T);g.fillStyle=n===s.me?'#ffe58c':'white';g.fill();g.strokeStyle='#13294b';g.stroke()
  }
  g.restore();g.strokeStyle='#91edff';g.lineWidth=2;g.beginPath();g.arc(X,Y,R,0,T);g.stroke();
  if(polar){
   const ink=thaw?'#8bf6c6':'#c0f2ff';
   g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold 21px system-ui';
   g.lineWidth=5;g.strokeStyle='#03162b';g.fillStyle=ink;
   const title=thaw?'ARCTIC  /  SUMMER PASSAGE':'ARCTIC  /  PACK ICE';
   g.strokeText(title,X,34);g.fillText(title,X,34);
   g.lineWidth=2;g.setLineDash([5,5]);
   line(Array.from({length:121},(_,i)=>project(T*i/120,Math.PI*(.5-north/G.H))),'#ccfaffbc');
   g.setLineDash([]);g.font='bold 18px monospace';
   if(sp>.08){
    const y=Y-R*cp;
    g.strokeStyle='#16527e';g.fillStyle='#f2fcff';g.beginPath();g.arc(X,y,7,0,T);g.fill();g.stroke();
    g.beginPath();g.moveTo(X-12,y);g.lineTo(X+12,y);g.moveTo(X,y-12);g.lineTo(X,y+12);g.stroke()
   }
   for(const {anchor,number,z} of s.polarRoutes()){
    const [x,y,d]=project(T*anchor.x/G.W,Math.PI*(.5-anchor.y/G.H));
    if(d<.07)continue;
    hits.push({x,y,zone:z.i});g.beginPath();g.arc(x,y,18,0,T);
    g.fillStyle='#032238';g.fill();g.strokeStyle=ink;g.stroke();
    g.fillStyle=ink;g.fillText('0'+number,x,y)
   }
   g.restore()
  }
  // Positions are illustrative, derived from campaign time rather than real trajectories.
  const n=s.me;
  if(!n)return;
  const placed=[];
  const tracks=[['surv',-.39,265,121,'#94e8cf'],['war',.48,266,146,'#ffb16d']];
  for(const [kind,tilt,rx,ry,color] of tracks){
   const count=n.space?.[kind]||0;if(!count)continue;
   const online=s.sats(n,kind)>0;
   g.globalAlpha=online?1:.45;
   g.beginPath();g.ellipse(X,Y,rx,ry,tilt,0,T);g.strokeStyle=color+'99';g.setLineDash([5,7]);g.stroke();g.setLineDash([]);
   for(let i=0;i<count;i++){
    // Slide overlapping markers around the schematic track, keeping capitals tappable.
    const phase=tilt*3+s.S.day*(kind==='war'?.041:.069)+i*T/count;
    let x,y;
    for(let j=0;j<32;j++){
     const a=phase+j*.15,u=rx*Math.cos(a),v=ry*Math.sin(a);
     x=X+u*Math.cos(tilt)-v*Math.sin(tilt);y=Y+v*Math.cos(tilt)+u*Math.sin(tilt);
     if(placed.every(p=>Math.hypot(x-p.x,y-p.y)>72)&&hits.every(p=>Math.hypot(x-p.x,y-p.y)>39))break
    }
    placed.push({x,y});
    panel(g,x,y,tilt,online?color:'#b9c1c3');
    g.fillStyle=online?color:'#b9c1c3';g.font='bold 18px monospace';g.textAlign='center';
    const id=(kind==='war'?'W':'S')+(i+1);
    g.strokeStyle='#091426';g.lineWidth=5;g.strokeText(id,x,y-19);g.fillText(id,x,y-19);g.lineWidth=2
   }
   g.globalAlpha=1
  }
  // One selectable formation per unit class. Its position follows the
  // campaign day, so a reload or paused clock never advances it.
  const fleet=n.space?.fleet;
  if(!polar&&fleet){
   const online=n.nationalAI&&n.branches?.space;
   for(const [j,k] of ['drone','bot','craft'].entries()){
    if(!fleet[k])continue;
    let a,x,y;
    for(let i=0;i<48;i++){
     a=s.S.day*.028+j*T/3+i*.14;x=X+236*Math.cos(a);y=Y+222*Math.sin(a);
     if(placed.every(p=>Math.hypot(x-p.x,y-p.y)>62)&&hits.every(p=>Math.hypot(x-p.x,y-p.y)>50))break
    }
    placed.push({x,y});hits.push({x,y,fleet:true});
    g.save();g.translate(x,y);g.fillStyle='#081c30';g.strokeStyle=online?'#68eee3':'#9eafb6';
    g.lineWidth=2;g.beginPath();g.arc(0,0,22,0,T);g.fill();g.stroke();
    g.fillStyle=g.strokeStyle;g.rotate(a+Math.PI/2);
    if(k==='bot'){
     g.fillRect(-6,-6,12,12);g.fillRect(-13,-10,5,20);g.fillRect(8,-10,5,20)
    }else{
     g.beginPath();g.moveTo(15,0);g.lineTo(-10,-12);
     if(k==='craft'){g.lineTo(-7,-4);g.lineTo(-15,-4);g.lineTo(-15,4);g.lineTo(-7,4)}
     else g.lineTo(-4,0);
     g.lineTo(-10,12);g.closePath();g.fill()
    }
    g.restore()
   }
  }
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);down=[e.clientX,e.clientY,yaw,pitch]};
 let pending=false;
 canvas.onpointermove=e=>{
  if(!down)return;
  yaw=down[2]-(e.clientX-down[0])*.012;
  pitch=C(down[3]+(e.clientY-down[1])*.012,-Math.PI/2,Math.PI/2);
  if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw()})}
 };
 canvas.onpointercancel=()=>down=null;
 canvas.onpointerup=e=>{
  const start=down;down=null;if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*530/r.height;
  const dist=h=>Math.hypot(h.x-x,h.y-y),v=hits.sort((a,b)=>dist(a)-dist(b))[0];
  if(v&&dist(v)<32)return v.fleet?A.orbitFleet():v.zone!=null?A.seaZone(v.zone):A.where(v.n.cap);
  const u=(x-X)/R,w=(Y-y)/R,depth=1-u*u-w*w;
  if(!polar&&depth>=0&&w*Math.cos(pitch)+Math.sqrt(depth)*Math.sin(pitch)>=Math.cos(Math.PI*north/G.H))A.orbitDesk('arctic')
 };
 canvas.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();yaw+=e.key==='ArrowLeft'?.25:e.key==='ArrowRight'?-.25:0;pitch=C(pitch+(e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0),-Math.PI/2,Math.PI/2);draw()};
 draw()
}
// A single Earth-to-Moon mission diagram, with no extra exploration tree.
function lunar(canvas,s){
 const g=canvas.getContext('2d'),z=s.me.operations,r=new D.Rng('lunar-2030');
 const dot=(x,y,d,c)=>{g.beginPath();g.arc(x,y,d,0,T);g.fillStyle=c;g.fill()};
 const text=(str,x,y,c='#c9e4df')=>{g.fillStyle=c;g.fillText(str,x,y)};
 for(let i=0;i<150;i++)dot(r.r(0,600),r.r(0,530),r.r(.4,1.6),'#bbd4e198');
 g.save();
 const f=g.createRadialGradient(284,109,12,366,210,180);
 f.addColorStop(0,'#faf4e1');f.addColorStop(.62,'#a3adaf');f.addColorStop(1,'#293946');
 dot(366,210,176,f);g.clip();
 for(let i=0;i<80;i++){
  const x=r.r(194,542),y=r.r(34,386),d=r.r(11,63);
  const basin=g.createRadialGradient(x,y,0,x,y,d);
  basin.addColorStop(0,'#09244241');basin.addColorStop(1,'#26395000');dot(x,y,d,basin)
 }
 for(let i=0;i<480;i++){
  const x=r.r(194,542),y=r.r(34,386),d=1.4+r.f()**6*14;
  dot(x+1,y+1,d,'#ffffff26');dot(x,y,d,'#25384a28');
  g.beginPath();g.arc(x,y,d*.88,3.2,4.8);g.strokeStyle='#19283431';g.lineWidth=Math.max(.5,d*.1);g.stroke()
 }
 g.strokeStyle='#fbffff47';g.lineWidth=1;
 for(const d of [60,125,172]){
  g.beginPath();g.ellipse(366,210,d,176,0,0,T);g.stroke();
  g.beginPath();g.ellipse(366,210,176,d,0,0,T);g.stroke()
 }
 g.restore();
 dot(25,544,123,'#7dd9cd');dot(25,544,119,'#195977');
 g.strokeStyle='#ffce86';g.lineWidth=3;g.setLineDash([8,8]);g.beginPath();
 g.moveTo(92,439);g.quadraticCurveTo(140,180,359,360);g.stroke();g.setLineDash([]);
 if(z.flight?.kind==='mine'){
  const p=C(1-(z.flight.due-s.S.day)/90,0,1),a=1-p;
  const x=a*a*92+2*a*p*140+p*p*359,y=a*a*439+2*a*p*180+p*p*360;
  dot(x,y,12,'#ffcb8055');dot(x,y,6,'#fffbd8')
 }
 dot(359,360,15,'#06191dcc');dot(359,360,8,z.mine?'#8affcb':'#ffcd80');
 g.font='bold 20px monospace';text('EARTH',22,491);
 text('LUNAR SOUTH POLE',316,426);text(z.mine?'MINE ONLINE':z.flight?.kind==='mine'?'IN TRANSIT':'PLANNED SITE',316,456,z.mine?'#8affcb':'#ffcd80')
}
const row=(label,value)=>'<div class="trackRow"><span>'+label+'</span><b>'+value+'</b></div>';
function sheet(s,moon,polar){
 const n=s.me,z=n?.operations||{},sp=n?.space||{},flight=z.flight;
 const kinds=['surv','war'];
 const content=polar?s.polarRoutes().map(({z,resource,number})=>
  '<button class="trackRow" data-a="seaZone:'+z.i+'"><span>0'+number+'　'+U.esc(z.nm)+'</span><b>'+resource+' ↗</b></button>'
 ).join(''):moon?
  row('Lunar mine',z.mine?'Active · +2 metal/month':flight?.kind==='mine'?'In transit':flight?'Waiting for launcher':'Ready for launch'):
  (n?kinds.map(k=>row(k==='surv'?'S · Surveillance':'W · Warfare',s.sats(n,k)+' active / '+(sp[k]||0)+' in orbit')).join('')+
    row('Orbital data center',z.data?'Active · +1 chip/month':flight?.kind==='data'?'In transit':'Not deployed'):'');
 const upcoming=(sp.q||[]).map(q=>row(D.SATS[q.k].n,s.date(q.due))).join('')+
   (flight?row(flight.kind==='mine'?'Lunar mining rocket':'Data center flight',s.date(flight.due)):'');
 const ai=n&&!n.nationalAI?'<p>National AI is '+(n.aiDue?'training':n.hz?.offline?'offline':'required for satellites')+'.</p>':'';
 return {t:'Orbit',s:(n?U.esc(n.name):'World view')+' · '+s.date(),b:
  '<section class="tracking"><div class="trackTabs"><button data-a="orbitDesk:earth" aria-pressed="'+(!moon&&!polar)+'">Earth</button>'+
  '<button data-a="orbitDesk:arctic" aria-pressed="'+polar+'">Arctic</button>'+
  (n?'<button data-a="orbitDesk:moon" aria-pressed="'+moon+'" '+(!z.rocket?'disabled':'')+'>Moon'+(!z.rocket?' · Locked':'')+'</button>':'')+'</div>'+
  '<canvas width="600" height="530" data-track="'+(moon?'moon':polar?'arctic':'earth')+'" tabindex="0" aria-label="'+(moon?'Lunar mining mission':polar?'Arctic routes. Drag or use arrow keys to rotate. Select a route below for patrols.':'Drag or use the arrow keys to rotate. Tap a capital or the Arctic.')+'"></canvas>'+
  '<small>'+(moon?'Mission diagram · Not to scale':polar?'Drag to rotate · Tap a number for patrols':'Drag to rotate · Tap a capital or the polar ice')+'</small>'+
  (n&&!polar&&!moon?'<button class="trackAction" data-a="orbitFleet">Orbital fleet · '+(sp.fleet?Object.values(sp.fleet).reduce((a,b)=>a+b,0)+' units':'Combat orders')+' ↗</button>':'')+
  (polar?content:n?'<button class="trackAction" data-a="tab:mil:space">Space Force · '+U.spaceStatus(s,n)+' ↗</button>':'')+
  (moon?'':'<button class="trackAction" data-a="tab:mil:arctic">Arctic · '+(D.arcticOpen(s.S.day)?'Summer passage':'Pack ice')+' ↗</button>')+
  (polar?'':content+(moon?'':U.crewSchedule(s)+ai)+(n&&!z.rocket?'<p>Establish the $12B rocket program to unlock the Moon chart.</p>':'')+
  (upcoming?'<h3>Flight schedule</h3>'+upcoming:''))+'</section>'}
}
A.orbitDesk=mode=>{
 const s=U.sim;
 U.open(()=>sheet(s,mode==='moon'&&!!s.me?.operations?.rocket,mode==='arctic'))
};
const refresh=U.reSheet;
U.reSheet=function(){
 refresh.apply(this,arguments);
 if(!U.sheet)return;
 const canvas=document.querySelector('#sh canvas[data-track]');
 if(canvas?.dataset?.track)(canvas.dataset.track==='moon'?lunar:globe)(canvas,U.sim,canvas.dataset.track==='arctic')
};
D.ICONS.tracker='M18 12a6 6 0 1 1-12 0a6 6 0 1 1 12 0 M6 12Q-4 22 13 15Q28 8 18 7 M20 6a1 1 0 1 1-2 0a1 1 0 1 1 2 0';
const hud=U.hud;
U.hud=function(){
 hud.apply(this,arguments);
 const nav=document.querySelector('#nav');
 if(nav?.insertAdjacentHTML&&!nav.querySelector('[data-a="orbitDesk:earth"]')){
  nav.insertAdjacentHTML('beforeend','<button data-a="orbitDesk:earth">'+D.ic('tracker')+'Orbit</button>');
  nav.classList.add('withOrbit')
 }
};
const space=U.PN.mil_space;
U.PN.mil_space=()=>'<button class="btn trackEntry" data-a="orbitDesk:earth">'+D.ic('tracker')+'Orbit · View tracking map</button>'+space();
})(globalThis.D);
