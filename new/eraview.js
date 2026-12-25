/* ==== eraview.js ==== The court uses a different map, calendar and save key. */
(function(D){
'use strict';
const U=D.ui,esc=U.esc,$=s=>document.querySelector(s);
let world,selected,root,t0=0,tab='lands',warning='',confirm=false;
const saveKey='dominion-crowns-v1';
const buttons={lands:['farm','castle','market','treaty','siege'],army:['pike','horse','shot','sail'],ideas:['press','powder','chart','colony'],chronicle:[]};
function path(g,p,fill,stroke,w=1){
  g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function castle(g,x,y,h){
  g.save();g.translate(x,y);g.scale(1+h*.16,1+h*.16);
  g.fillStyle='#674632';g.fillRect(-13,-9,26,17);g.fillStyle='#f5dbaa';
  for(const i of [-10,0,10]){g.fillRect(i-3,-12,6,17);path(g,[[i-5,-11],[i,-20],[i+5,-11]],'#7f3232')}
  g.fillStyle='#392921';g.fillRect(-2,-1,4,7);g.restore();
}
function ship(g,x,y,t){
  g.save();g.translate(x,y);g.rotate(.08*Math.sin(t*2));
  path(g,[[-21,0],[18,0],[11,9],[-12,9]],'#60382c','#331f17',2);
  g.fillStyle='#4a342c';g.fillRect(-2,-31,3,33);
  path(g,[[1,-30],[16,-5],[1,-4]],'#fff0c6','#69503f',1.8);
  path(g,[[-3,-26],[-16,-6],[-3,-6]],'#e4c797','#69503f',1.8);g.restore();
}
function soldier(g,k,x,y,d,c,t){
  g.save();g.translate(x,y);g.scale(d,1);
  const horse=k==='horse',shot=k==='shot';
  if(horse){
    g.fillStyle='#552d23';g.fillRect(-13,-10,26,10);g.fillRect(8,-18,9,12);
    for(const i of [-9,8])g.fillRect(i+Math.sin(t*9)*3,-2,3,9);
    g.translate(-3,-9);
  }
  g.translate(0,Math.sin(t*9)*1.6);g.fillStyle=c;g.fillRect(-5,-13,10,12);
  g.fillStyle='#34302a';g.fillRect(-4,-1,3,6);g.fillRect(2,-1,3,6);
  g.fillStyle='#d3d6cc';g.fillRect(-4,-20,8,7);g.fillStyle='#473227';g.fillRect(0,-18,5,2);
  g.rotate(shot?0:-.3+Math.sin(t*4)*.12);g.fillRect(1,-10,shot?14:23,2);
  if(shot&&Math.sin(t*5)>.85){g.fillStyle='#fff5a4';g.fillRect(16,-12,5,6)}
  g.restore();
}
D.paintCourt=(w,cv,sel,t,battle)=>{
  const g=cv.getContext('2d'),s=w.s,col=w.era.colors;
  const z=Math.min(cv.width/1050,cv.height/1440),x0=(cv.width-1000*z)/2,y0=(cv.height-1400*z)/2;
  g.resetTransform();g.fillStyle='#24434b';g.fillRect(0,0,cv.width,cv.height);g.setTransform(z,0,0,z,x0,y0);
  g.strokeStyle='#eed8a52e';g.lineWidth=2;
  for(let i=-1600;i<2600;i+=150){g.beginPath();g.moveTo(i,-500);g.lineTo(i,1900);g.moveTo(-1800,i);g.lineTo(2800,i);g.stroke()}
  for(const p of s.provinces){
    const c=w.g.land[p.i];path(g,c.poly,D.mix(col[p.owner],'#f7dfac',.23+p.farm*.045),'#503d28',2);
    if(p.wall)castle(g,c.x,c.y,p.wall);
    else if(p.farm>2){g.fillStyle='#6c502ca0';for(let i=-1;i<=1;i++)g.fillRect(c.x-10,c.y+i*6,20,3)}
  }
  for(const l of w.g.lanes){
    const a=w.g.land[l.a],b=w.g.land[l.b],u=(t*.08+l.a*.12)%1,v=1-u;
    g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(l.cx,l.cy,b.x,b.y);
    g.setLineDash([7,10]);g.strokeStyle='#ffe8b0a3';g.lineWidth=3;g.stroke();g.setLineDash([]);
    ship(g,v*v*a.x+2*u*v*l.cx+u*u*b.x,v*v*a.y+2*u*v*l.cy+u*u*b.y,t);
  }
  for(const a of s.realms){
    const p=w.land(a.i).sort((a,b)=>b.wall-a.wall)[0];if(!p)continue;
    const c=w.g.land[p.i];g.textAlign='center';g.font='bold 39px Georgia,serif';g.lineWidth=8;g.strokeStyle='#39261f';g.strokeText(a.house,c.x,c.y+42);g.fillStyle='#fff0cf';g.fillText(a.house,c.x,c.y+42);
  }
  for(const v of s.wars){const a=w.g.land[v.target];g.beginPath();g.arc(a.x,a.y,44+Math.sin(t*4)*6,0,Math.PI*2);g.strokeStyle='#ffdd85';g.lineWidth=8;g.stroke()}
  path(g,w.g.land[sel].poly,'#ffea8b40','#fff8c5',8);
  if(battle){
    g.resetTransform();const z=Math.min(cv.width/340,cv.height/128);
    g.setTransform(z,0,0,z,(cv.width-340*z)/2,(cv.height-128*z)/2);
    const f=s.battle;
    g.fillStyle='#241f1bf5';g.fillRect(0,0,340,128);
    g.font='bold 16px Georgia,serif';g.fillStyle='#ffdfa1';g.fillText(f.nm,170,22);
    g.fillStyle=f.sea?'#436778':'#807141';g.fillRect(6,31,328,64);
    for(const i of [0,1]){
      const a=s.realms[i?f.b:f.a],d=i?-1:1,X=(i?310:30)+d*(Math.min(1,t/1.3)*70-(i===Number(f.won)?Math.max(0,t-1.5)*34:0));
      if(f.sea)ship(g,X,75,t);
      else ['pike','horse','shot'].forEach((k,j)=>{if(a[k])soldier(g,k,X+(j-1)*32,78,d,col[a.i],t)});
    }
    g.fillStyle='#fff0d2';g.fillText(s.realms[f.won?f.a:f.b].house+(f.won?' takes the province':' holds the province'),170,116);
  }
  return {z,x0,y0};
};
function persist(){
  try{localStorage.setItem(saveKey,JSON.stringify(world.save()));warning=''}
  catch{warning='Storage unavailable. This campaign lasts until you close the page.'}
}
function mount(){
  root=document.createElement('section');root.id='crowns';document.body.append(root);
  root.innerHTML='<header></header><canvas aria-label="Select a province"></canvas><article></article><footer></footer>';
  const cv=root.querySelector('canvas');
  cv.onclick=e=>{
    const b=cv.getBoundingClientRect(),{z,x0,y0}=cv.camera||{};
    const c=world.g.land.find(p=>D.inPoly(p.poly,((e.clientX-b.left)*cv.width/b.width-x0)/z,((e.clientY-b.top)*cv.height/b.height-y0)/z));
    if(c){selected=c.r;tab='lands';t0=0;draw()}
  };
}
function draw(){
  const w=world,s=w.s,a=s.realms[s.player],p=s.provinces[selected],b=s.realms[p.owner];
  const own=a===b,near=w.front(a.i,p),ally=w.peace(a.i,b.i);
  root.querySelector('header').innerHTML=`<button data-a="leaveEra">‹ Menu</button><b>${w.date()}</b><button data-a="resetEra">${confirm?'Confirm restart':'Restart'}</button>`;
  const body=root.querySelector('article');
  body.innerHTML=`<h2>${esc(a.name)} of House ${a.house}</h2>
  <p>Age ${a.age} · Heir ${a.heir} · Legitimacy ${a.leg}% · ${w.land(a.i).length} provinces</p>
  <p>${a.pike} pike · ${a.horse} knights · ${a.shot} muskets · ${a.sail} ships · ${a.colony} colonies</p>
  <p>${a.market} markets · ${w.partners(a.i).length} pacts · ${a.learn} learning</p>
  <h3>${esc(p.nm)} · ${b.house}</h3><p>Farms ${p.farm} · Walls ${p.wall} · ${own?'Your province':ally?'Under truce':near?'On your frontier':'Beyond your frontier'}</p>
  <select aria-label="Province" data-c="province">${s.provinces.map(v=>`<option value="${v.i}" ${v===p?'selected':''}>${esc(v.nm)} · ${s.realms[v.owner].house}${!w.peace(a.i,v.owner)&&v.owner!==a.i&&w.front(a.i,v)?' · Frontier':''}</option>`).join('')}</select>
  <nav>${Object.keys(buttons).map(k=>`<button class="${tab===k?'chosen':''}" data-a="courtTab:${k}">${D.cap(k)}</button>`).join('')}</nav>
  ${s.end?`<h3>${s.end}</h3>`:''}
  ${s.wars.filter(v=>v.by===a.i||s.provinces[v.target].owner===a.i).map(v=>`<p>Siege of ${esc(s.provinces[v.target].nm)} · ${v.left} seasons left</p>`).join('')}
  ${tab==='chronicle'?`<p>By 1640, each province scores 10, each colony 6, each market 2 and every five legitimacy points 1. Unite the kingdoms for an earlier victory. Grain shortages erode legitimacy and cost pikemen. A new heir takes power when a monarch dies.</p>${s.log.map(v=>'<p>'+esc(v)+'</p>').join('')}`:
  buttons[tab].map(k=>{
    const [name,cost,desc]=D.eraOrders[k],reason=w.needs(a.i,k,p.i);
    return `<button class="decree" data-a="decree:${k}" ${reason?'disabled':''}><b>${name} · ${cost} gold</b><small>${desc}${reason?' · '+reason:''}</small></button>`
  }).join('')}
  <p>${warning||'One decree per season. Select a province on the chart or from the list. Saves separately on this device.'}</p>`;
  body.scrollTop=0;
  root.querySelector('footer').innerHTML=`<div><b>${a.gold} gold · ${a.grain} grain</b><small>${esc(s.log[0]||'A new dynasty takes the throne.')}</small></div><button data-a="season" ${s.end?'disabled':''}>Next season ›</button>`;
}
U.courtFrame=()=>{
  if(!root)return;
  const cv=root.querySelector('canvas'),now=performance.now(),elapsed=(now-t0)/1000;
  const battle=t0&&world.s.battle&&elapsed<3&&!D.display.reduced;
  if(now-(cv.last||0)<(battle?35:80))return;
  cv.last=now;
  const d=Math.min(2,D.res.q),W=Math.round(cv.clientWidth*d),H=Math.round(cv.clientHeight*d);
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  cv.camera=D.paintCourt(world,cv,selected,D.display.reduced?0:battle?elapsed:now/1000,battle);
};
U.INP.province=id=>{selected=+id;tab='lands';t0=0;draw()};
Object.assign(U.ACT,{
  crowns(){
    let state;try{state=JSON.parse(localStorage.getItem(saveKey))}catch{}
    if(!world)world=state?.v===1&&D.eras[state.era]?new D.Realm(state):D.Realm.create(1600,String(Date.now()));
    selected=(world.land(world.s.player)[0]||world.s.provinces[0]).i;confirm=false;U.court=true;
    mount();draw();persist();
  },
  leaveEra(){persist();root.remove();root=null;U.court=false;t0=0;U.title()},
  courtTab(k){tab=k;confirm=false;draw()},
  resetEra(){if(!confirm){confirm=true;draw();return}world=D.Realm.create(1600,String(Date.now()));selected=world.land(0)[0].i;confirm=false;tab='lands';t0=0;persist();draw()},
  season(){confirm=false;world.next();t0=performance.now();persist();draw()},
  decree(k){confirm=false;if(world.order(world.s.player,k,selected)){D.audio.play('gavel');persist();draw()}}
});
})(globalThis.D);
