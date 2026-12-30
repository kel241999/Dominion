// Meridian observatory. Game charts are schematic, with no land claims or income.
(function(D){
'use strict';
const U=D.ui,A=U.ACT,E=U.esc,C=D.clamp,T=Math.PI*2;
const bodies=[
 ['Sol',358,312,32,'#ffc466','The inner beacon. All distances on this chart are compressed.'],
 ['Mercury',305,281,8,'#e3bd95','A small sunlit disc inside the Venus route.'],
 ['Venus',396,239,13,'#f9b680','Cloud layers hide the surface from Meridian.'],
 ['Earth',477,344,19,'#46d5ff','Return to your campaign globe.'],
 ['Moon',531,298,10,'#c5ddff','Open the lunar surface atlas.'],
 ['Mars',237,407,15,'#f47d52','Destination of the Ares expedition.'],
 ['Jupiter',192,207,34,'#f8bd89','The gas giant anchors the Jovian survey.'],
 ['Europa',124,275,9,'#ebe4d8','The final destination of the research program.'],
 ['Saturn',505,120,24,'#ffe4a6','An outer navigation reference beyond Jupiter.'],
 ['Uranus',591,448,19,'#87eaff','The cyan ice giant marks the eastern arc.'],
 ['Neptune',274,551,18,'#6186ff','The farthest planetary marker on this chart.']
];
const sectors=[
 ['Sol system',493,398,7,'The home system. Enter to explore the Moon and the outer planets.'],
 ['Galactic core',360,310,9,'A bright central bar surrounded by dense stellar clouds.'],
 ['Pearl Nebula',192,217,8,'Blue emission clouds trace the inner arm.'],
 ['Sable Rift',538,127,7,'Dust obscures the stars along this dark lane.'],
 ['Lumen Reach',310,488,8,'A dense field of young blue stars.'],
 ['Outer Spur',129,395,7,'A sparse arc on the edge of the chart.']
];
const sites=[
 ['Shackleton',349,543,10,'South pole • Site of the Meridian base program.'],
 ['Selene Ridge',445,456,22,'Bright ridgeline along the southern survey corridor.'],
 ['Glass Basin',468,216,45,'A dark basalt plain enclosed by a fractured rim.'],
 ['Echo Crater',267,332,36,'Overlapping terraces descend to the central peak.'],
 ['Nightfall',189,241,23,'A field of small craters near the western limb.'],
 ['Crown Range',333,124,19,'The northern uplands catch the first light.'],
 ['Far Lantern',553,345,17,'An isolated crater at the edge of the visible disc.'],
 ['Morrow',247,469,14,'A fan of bright ejecta crosses the southern highlands.']
];
function disc(g,x,y,r,color){
 g.beginPath();g.arc(x,y,r,0,T);g.fillStyle=color;g.fill()
}
function glow(g,x,y,r,color){
 const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00');disc(g,x,y,r,f)
}
function texture(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
let moon,stars;
function starfield(){
 if(stars)return stars;
 const c=texture(960,840),g=c.getContext('2d'),r=new D.Rng('meridian/night');
 g.fillStyle='#030817';g.fillRect(0,0,960,840);
 for(let i=0;i<44;i++){
  const x=r.r(-50,1000),y=650-x*.52+r.r(-130,130);
  glow(g,x,y,r.r(80,280),r.pick(['#4842b324','#087cbe27','#bb4e871a']))
 }
 for(let i=0;i<1350;i++){
  const x=r.r(0,960),y=i%3?r.r(0,840):640-x*.52+r.gauss(0,71);
  disc(g,x,y,r.r(.35,1.6),r.pick(['#a4c8ffaa','#ffffffbb','#8e9ccd88']));
  if(i%55===0){glow(g,x,y,12,'#8abfff99');disc(g,x,y,1.65,'white')}
 }
 return stars=c
}
function lunar(){
 if(!moon){moon=new Image();moon.src='data:image/webp;base64,SELENE_ASSET'}
 return moon
}
let spiral;
function galaxy(){
 if(spiral)return spiral;
 const c=texture(1080,930),g=c.getContext('2d'),r=new D.Rng('stellar/ribbon');
 g.scale(1.5,1.5);g.translate(360,310);g.rotate(-.48);g.scale(1,.72);
 g.globalCompositeOperation='lighter';
 glow(g,0,0,300,'#473cae8a');
 for(let i=0;i<9300;i++){
  const d=r.f()**.8*329,a=(i%4)*T/4+Math.log(1+d/60)*3+r.gauss(0,.12);
  const x=Math.cos(a)*d+r.gauss(0,13),y=Math.sin(a)*d+r.gauss(0,13);
  if(i%43===0)glow(g,x,y,36,r.pick(['#77adff41','#b841762a','#4144a943']));
  g.fillStyle=r.pick(['#79abff8c','#fff8cb8c','#9cceff91','#f6c9d877']);
  g.fillRect(x,y,r.r(.4,2.3),r.r(.4,2))
 }
 glow(g,0,0,115,'#ffbb8af0');glow(g,0,0,55,'#fff8cefa');
 return spiral=c
}
function scenery(g,mode){
 if(mode==='galaxy'){g.drawImage(galaxy(),0,0,720,620);return}
 if(mode==='moon'){
  glow(g,360,310,310,'#508acd99');if(lunar().width)g.drawImage(moon,110,60,500,500);
  else disc(g,360,310,250,'#50627d');
  g.strokeStyle='#c8edff60';g.lineWidth=1;g.beginPath();g.arc(360,310,250,0,T);g.stroke();
  g.save();g.clip();g.setLineDash([2,6]);
  for(const k of [.34,.68,1]){
   g.beginPath();g.ellipse(360,310,250*k,250,0,0,T);g.stroke();
   g.beginPath();g.ellipse(360,310,250,250*k,0,0,T);g.stroke()
  }g.restore();return
 }
 for(const [name,x,y] of bodies.slice(1)){
  if(name==='Moon'||name==='Europa')continue;
  const a=Math.hypot(x-358,(y-312)/.79);
  g.beginPath();g.ellipse(358,312,a,a*.79,0,0,T);
  g.strokeStyle='#84caff47';g.lineWidth=1.35;g.stroke()
 }
 g.save();g.setLineDash([5,5]);g.strokeStyle='#a1edff99';
 for(const [a,b] of [[3,4],[6,7]]){g.beginPath();g.moveTo(bodies[a][1],bodies[a][2]);g.lineTo(bodies[b][1],bodies[b][2]);g.stroke()}
 g.restore();
 for(const [name,x,y,r,c] of bodies){
  glow(g,x,y,r*(name==='Sol'?3.6:1.9),c+(name==='Sol'?'bb':'73'));
  const f=g.createRadialGradient(x-.34*r,y-.4*r,0,x,y,r);
  f.addColorStop(0,'#fff9ed');f.addColorStop(.46,c);f.addColorStop(1,name==='Sol'?'#fc6727':'#0c1735');
  disc(g,x,y,r,f);
  if(name==='Saturn'){g.beginPath();g.ellipse(x,y,44,10,-.35,0,T);g.strokeStyle='#ffe3b5c9';g.lineWidth=5;g.stroke()}
  if(name==='Jupiter'||name==='Earth'){
   g.save();g.beginPath();g.arc(x,y,r,0,T);g.clip();g.translate(x,y);g.rotate(-.13);
   if(name==='Jupiter'){
    for(let i=-3;i<4;i++){g.fillStyle=i%2?'#bc633877':'#fff1b755';g.fillRect(-r,i*9,2*r,4)}
    disc(g,12,9,5,'#bb512caa')
   }else{disc(g,1,-6,8,'#62ceab');disc(g,-6,6,5,'#62ceab')}
   g.restore()
  }
 }
}
const labels={earth:'Earth',moon:'Moon',cosmos:'Solar',galaxy:'Galaxy'};
const rail=k=>'<div class="astroRail">'+Object.entries(labels).map(([i,l])=>'<button data-a="skyMap:'+i+'" class="'+(i===k?'active':'')+'">'+l+'</button>').join('')+'</div>';
D.skyRail=rail;
const cards=mode=>mode==='moon'?sites:mode==='galaxy'?sectors:bodies;
function render(canvas,mode,s){
 const g=canvas.getContext('2d'),list=cards(mode),root=canvas.parentNode;
 let x=0,y=0,z=1,selected=mode==='cosmos'?3:0,grab=null;
 function draw(){
  x=C(x,-360*(z-1),360*(z-1));y=C(y,-310*(z-1),310*(z-1));
  g.setTransform(1,0,0,1,0,0);g.drawImage(starfield(),-120,-110);
  g.save();g.translate(360+x,310+y);g.scale(z,z);g.translate(-360,-310);
  scenery(g,mode);g.restore();
  for(const [i,[n,a,b,r]] of list.entries()){
   const X=(a-360)*z+360+x,Y=(b-310)*z+310+y;
   const size=mode!=='cosmos'?9:r*z+6;
   if(mode!=='cosmos')disc(g,X,Y,6,i===selected?'#ffd291':'#8dffff');
   if(i===selected){g.beginPath();g.arc(X,Y,size+6,0,T);g.strokeStyle='#ffce82';g.lineWidth=2.5;g.stroke()}
   g.font='600 21px system-ui';g.lineWidth=5;g.textAlign='center';g.strokeStyle='#030b17';
   const t=Y+(i===1&&mode!=='moon'?-(size+10):size+27);
   g.strokeText(n,X,t);g.fillStyle=i===selected?'#ffe399':'#ebf9ff';g.fillText(n,X,t)
  }
  const p=list[selected],m=s.me?.deepSpace;
  const link=p[0]==='Earth'?'earth':p[0]==='Moon'?'moon':p[0]==='Sol system'?'cosmos':'';
  const base=mode==='moon'&&selected===0?(m?.stage>=2?' • Base online':' • No base yet'):'';
  if(root.querySelector('.skyReadout').dataset.site!==p[0]){root.querySelector('.skyReadout').dataset.site=p[0];root.querySelector('.skyReadout').innerHTML='<b>'+p[0]+base+'</b><p>'+p.at(-1)+'</p>'+(link?'<button data-a="skyMap:'+link+'">Open '+p[0]+' ↗</button>':'');
  }root.querySelector('.skyZoom').textContent=z.toFixed(1)+'×'
 }
 const point=e=>{const a=canvas.getBoundingClientRect();return [(e.clientX-a.left)*720/a.width,(e.clientY-a.top)*620/a.height]};
 function zoom(f){const old=z;z=C(z*f,1,3.5);x*=z/old;y*=z/old;draw()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);grab=[...point(e),x,y]};
 canvas.onpointermove=e=>{if(!grab)return;const [i,j]=point(e);x=grab[2]+i-grab[0];y=grab[3]+j-grab[1];draw()};
 canvas.onpointercancel=()=>grab=null;
 canvas.onpointerup=e=>{
  if(!grab)return;const [i,j]=point(e),moved=Math.hypot(i-grab[0],j-grab[1]);grab=null;if(moved>14)return;
  let best=60;
  list.forEach((p,k)=>{const d=Math.hypot((p[1]-360)*z+360+x-i,(p[2]-310)*z+310+y-j);if(d<best){selected=k;best=d}});
  draw()
 };
 root.querySelector('[data-scale="up"]').onclick=()=>zoom(1.4);
 root.querySelector('[data-scale="down"]').onclick=()=>zoom(1/1.4);
 root.querySelector('[data-scale="reset"]').onclick=()=>{x=y=0;z=1;draw()};
 root.querySelector('select').onchange=e=>{
  selected=+e.target.value;
  x=(360-list[selected][1])*z;y=(310-list[selected][2])*z;draw()
 };
 const picker=root.querySelector('select');
 const sync=()=>picker.value=String(selected);canvas.addEventListener('pointerup',sync);
 if(mode==='moon'&&!lunar().width)moon.onload=()=>{if(canvas.isConnected)draw();moon.onload=null};
 draw();sync()
}
D.renderSurvey=render;
A.skyMap=mode=>{
 if(mode==='earth')return U.menu();
 if(!['moon','cosmos','galaxy'].includes(mode))return;
 U.open(()=>({t:mode==='moon'?'Lunar atlas':mode==='galaxy'?'Galaxy':'Solar system',s:mode==='moon'?'SELENE　 /　 SURFACE SURVEY':mode==='galaxy'?'MERIDIAN　 /　 FICTIONAL STAR CHART':'MERIDIAN　 /　 SCHEMATIC ORBITS',b:rail(mode)+
 '<div class="survey"><canvas width="720" height="620" data-survey="'+mode+'" aria-label="'+labels[mode]+' map"></canvas><div class="skyTools"><select aria-label="Select a destination">'+cards(mode).map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select><button data-scale="down" aria-label="Zoom out">−</button><button class="skyZoom" data-scale="reset"></button><button data-scale="up" aria-label="Zoom in">+</button></div><small>Tap a marker · Zoom and drag to explore</small><div class="skyReadout"></div></div>'+
 '<button class="btn" data-a="tab:mil:orbit2100">Expedition control ↗</button>'}))
};
const repaint=U.reSheet;
U.reSheet=function(){
 repaint.apply(this,arguments);
 if(!U.sheet)return;
 const canvas=document.querySelector('#sh canvas[data-survey]');
 if(canvas?.dataset?.survey)render(canvas,canvas.dataset.survey,U.sim)
};
const orbit=U.PN.mil_orbit2100;
U.PN.mil_orbit2100=()=>rail('')+(U.mine()?'<button class="btn" data-a="tab:mil:space">Space Force · '+U.spaceStatus(U.sim,U.sim.me)+' ↗</button>':'')+orbit();
})(globalThis.D);
