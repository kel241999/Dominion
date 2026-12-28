/* Field engineering, cover and evacuation overlays in the battle coordinate system. */
(function(D){
'use strict';
const S=D.squads,F=D.forces,tau=2*Math.PI;
D.ICONS.build='M3 20h18M4 20v-5h7v5M13 20v-5h7v5M8.500 15v-5h7v5M12 10V4M9 7l3-3 3 3';
function line(g,x,y,X,Y,w,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function trench(v,t,preview){
  const g=v.g,a=t.a,z=t.z,l=Math.hypot(z.x-a.x,z.y-a.y),ruin=t.hp===0;
  g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(z.y-a.y,z.x-a.x));
  g.lineCap='round';
  if(preview){
    const col=t.reason?'#ff886a':'#72ffe3';
    line(g,0,0,l,0,28,t.reason?'#e9483e59':'#50dfc856');
    g.setLineDash([6,4]);line(g,0,0,l,0,3,col);
    g.setLineDash([]);g.fillStyle=col;
    for(const x of [0,l]){g.beginPath();g.arc(x,0,5,0,tau);g.fill()}
  }else{
    line(g,0,3,l,3,24,'#342b2077');line(g,0,0,l,0,23,'#73583a');
    line(g,0,0,l,0,17,'#c09a64');line(g,0,0,l,0,12,'#3d2c22');
    line(g,0,2,l,2,7,'#664a33');
    for(let x=2;x<l;x+=8){
      line(g,x,-2,x,4,2,'#936e48');
      for(const side of [-1,1]){
        const y=side*9,j=x+side;
        if(ruin||t.hp<70&&x%3===0){
          g.fillStyle='#503d2f';g.fillRect(x-4,side*3-4,7,7);continue;
        }
        line(g,j-2.5,y,j+2.5,y,4.8,'#896d49');
        line(g,j-2.4,y-1,j+2.1,y-1,3,x%3?'#d6b47a':'#b99767');
      }
    }
    if(ruin)line(g,0,0,l,0,22,'#2b302bd4');
    else {line(g,0,-11,l,-11,1.4,v.col[t.s]?.[0]||'#c9bd9c');
      if(t.hp<100)line(g,0,0,l*t.hp/100,0,2.1,t.hp<40?'#ff855b':'#ffce76')}
  }
  g.restore();
}
function ground(v){
  const g=v.g;
  for(const w of v.b.wrecks){
    g.save();g.translate(w.x,w.y);g.rotate(w.a);
    g.fillStyle='#2c2723';g.fillRect(-13,-8,26,16);g.fillStyle='#565453';g.fillRect(-9,-5,14,10);
    line(g,0,0,12,5,3,'#161d20');g.restore();
  }
  for(const t of v.b.trenches)trench(v,t,false);
}
function path(v){
  if(v.drawing)trench(v,v.drawing,true);
  const g=v.g;
  for(const u of v.b.units){
    if(u.hp<=0||u.s!==0||!D.urban.shelter(u))continue;
    if(u.take&&!u.take.set){
      const p=u.take;
      g.save();g.setLineDash([4,5]);line(g,u.x,u.y,p.x,p.y,2,p.evade?'#fff1ad':'#bcffe9');g.restore();
    }else if(S.foot(u)?S.cover(v.b,u):D.urban.houseAt(v.b,u.x,u.y)>=0){
      g.save();F.local(v,g,u.x,u.y);
      g.beginPath();g.moveTo(-7,12);g.lineTo(0,15);g.lineTo(7,12);
      g.strokeStyle='#043446';g.lineWidth=6;g.stroke();g.strokeStyle='#83ffe1';g.lineWidth=3;g.stroke();g.restore();
    }
  }
}
function carrying(u){
  const c=u.assist;
  return c&&c.method==='carry'&&c.stage!=='reach';
}
function aid(v){
  const {b,g}=v;
  for(const c of b.casualties){
    const u=c.unit,h=c.helper,p=h&&carrying(h)?h:u;
    if(h&&c.stage!=='treat'){
      g.save();
      if(c.method==='rope'){
        line(g,u.x,u.y,h.x,h.y,4,'#3a2713');line(g,u.x,u.y,h.x,h.y,2,'#ffe59c');
      }else if(c.stage==='reach'){
        g.setLineDash([5,5]);line(g,u.x,u.y,h.x,h.y,2.5,'#e7fff1');
      }else if(c.method==='drag')line(g,u.x,u.y,h.x,h.y,3,'#ffeacc');
      g.restore();
    }
    g.save();F.local(v,g,p.x,p.y);
    const turn=(h?Math.atan2(h.y-u.y,h.x-u.x):u.a)+(v.land?Math.PI/2:0);
    if(v.solid){
      const carry=h&&carrying(h),a=carry?h.a+(v.land?Math.PI/2:0):turn;
      F.draw(g,carry?'carry':'wounded',v.col[u.s],0,0,1.24,a,a,v.tilt,v.still||c.stage==='treat'?0:1+Math.floor(b.t*8)%4);
    }else{
      g.save();g.rotate(turn);g.fillStyle='#e5e3cd';g.fillRect(-12,-6,24,12);
      g.fillStyle=v.col[u.s][1];g.fillRect(-9,-4,18,8);g.restore();
    }
    // Countdown until recovery is no longer possible. Cross stays upright
    // when the player turns the phone, even at a low rendering resolution.
    g.scale(Math.max(1,.82/v.s),Math.max(1,.82/v.s));g.translate(0,-25);
    g.fillStyle='#142736';g.beginPath();g.arc(0,0,11,0,tau);g.fill();
    g.strokeStyle=c.stage==='treat'?'#7effd5':'#ffc979';g.lineWidth=2.5;
    g.beginPath();g.arc(0,0,10,-tau/4,tau*((c.stage==='treat'?c.progress:(c.until-b.t)/13)-.25));g.stroke();
    g.fillStyle=u.s?'#ff937c':'#a1ffe2';g.fillRect(-2,-6,4,12);g.fillRect(-6,-2,12,4);
    g.restore();
  }
}
const action=c=>c.stage==='treat'?'Treating':c.stage==='reach'?'Medic en route':({rope:'Rope rescue',carry:'Stretcher',drag:'Dragging'})[c.method];
function status(v){
  const b=v.b,f=b.stats[0],active=b.casualties.filter(c=>c.unit.s===0),e=v.E('.squad-status');
  const bits=[];
  if(b.c.drill&&b.phase==='deploy')bits.push('Rescue drill · Start to help two wounded squads');
  else if(b.phase==='fight'){
    if(active.length)bits.push(...[...new Set(active.map(c=>c.helper?c.stage==='reach'&&c.helper.t!=='med'?'Help en route':action(c):'Awaiting help'))].slice(0,2));
    if(f.rescued)bits.push(f.rescued+' rescued');
    const count=b.units.filter(u=>u.hp>0&&u.s===0&&(S.foot(u)?S.cover(b,u):D.urban.light(u)&&D.urban.houseAt(b,u.x,u.y)>=0)).length;
    if(count&&!active.length)bits.push(count+' in cover');
  }
  const value=bits.join(' · ');if(e.textContent!==value)e.textContent=value;
}
function info(b,u){
  if(u.bandaged>b.t)return ' · Receiving buddy aid';
  const posture=D.fieldCover?.(b,u);if(posture)return ' · '+posture;
  if(u.breachHouse!=null)return ' · Demolishing';
  if(D.urban.light(u))return D.urban.houseAt(b,u.x,u.y)>=0?' · Sheltered':'';
  if(!S.foot(u))return '';
  const c=S.cover(b,u);
  return u.assist?' · Rescuing':u.take?.evade?' · Dodging':u.take&&!u.take.set?' · Seeking cover':c?' · '+c:' · Exposed';
}
/* everything you can build, cheapest first. The trench comes from squads.js, the rest from tactics.js */
const KINDS=()=>[['trench',{n:'Trench',c:S.cost,s:'Drag a line. The best cover there is'}],...Object.entries(D.WORKS)];
const kindOf=k=>k==='trench'?{n:'Trench',c:S.cost,line:140,s:'Drag a line. The best cover there is'}:D.WORKS[k];
function controls(v){
  const b=v.b,k=v.digging,live=b.phase==='fight',sup=S.purse(b,0),eng=Math.floor(b.eng?.[0]||0),back=b.phase==='deploy'&&(b.stats[0].dug||b.stats[0].works);
  return (k?'<div class="works-bar">'+KINDS().map(([id,w])=>'<button data-b="work" data-k="'+id+'" class="'+(k===id?'on':'')+(sup<w.c?' off':'')+'"><b>'+w.n+'</b><em>'+w.c+'</em></button>').join('')+'</div>':'')+
    '<div class="dig-tools"><button class="dig-btn" data-b="dig" aria-pressed="'+!!k+'">'+(k?'Done':'Build')+'</button>'+
    (back?'<button class="dig-btn undo" data-b="undo" aria-label="Undo the last thing you built">Undo</button>':'')+
    (k&&eng?'<span class="eng"><b>'+eng+'</b> engineer points left</span>':'')+(live?'':'<button class="go" data-b="start">'+(b.ty==='conq'?'Attack':'Start battle')+'</button>')+'</div>';
}
function tell(v){const w=kindOf(v.digging);v.hint(v.digging==='trench'?'Drag a trench. Start near a gold endpoint to connect another segment.':w.n+'. '+w.s,true)}
function toggle(v,on,kind){
  v.digging=on?kind||v.lastWork||'trench':null;if(on)v.lastWork=v.digging;v.drawing=v.pen=v.hov=v.drag=v.arm=v.sel=v.abil=null;v.plc=0;v.hn=0;
  if(on)tell(v);else v.hint('',true);
}
function undo(v){
  const b=v.b,k=v.built?.pop();let t='';
  if(k==='trench'){if(S.undo(b))t='Trench removed'}else t=D.works.undo(b);
  if(!t&&S.undo(b))t='Trench removed';return t;
}
function handle(v,type,e,pt){
  const b=v.b,k=v.digging;
  if(!k||b.phase!=='deploy'&&b.phase!=='fight'||v.pause)return false;
  if(type==='down'&&e.target!==v.cv)return false;
  const [x,y]=v.Q(...pt(e));
  if(type==='down'&&!v.pen){
    v.pen={id:e.pointerId,start:{x,y}};
    try{v.cv.setPointerCapture(e.pointerId)}catch{}
  }
  if(!v.pen||v.pen.id!==e.pointerId)return false;
  const a=v.pen.start,z={x,y};
  v.drawing=k==='trench'?S.plan(b,0,a,z):D.works.plan(b,0,k,a,z);
  if(type==='up'){
    if(e.type==='pointerup'){
      const err=k==='trench'?S.dig(b,0,a,z):D.works.raise(b,0,k,a,z);
      if(err){v.say(err);D.audio.play('no')}
      else{
        const w=kindOf(k);(v.built=v.built||[]).push(k);
        D.audio.play('build');v.hint(b.phase==='fight'?w.n+' under construction':w.n+' built',true);
        if((b.phase==='fight'&&k!=='trench')||S.purse(b,0)<w.c)toggle(v,false);
      }
    }
    v.pen=v.drawing=null;v.hn=0;
  }
  return true;
}
/* the flat view: simple shapes, the same colors as the sides */
function work(v,w,ghost){
  const g=v.g,K=kindOf(w.k),col=ghost?(w.reason?'#ff886a':'#72ffe3'):v.col[w.s]?.[0]||'#c9bd9c',dead=w.hp<=0,a=w.a,z=w.z;
  g.save();g.globalAlpha=dead?.35:w.wait>0?.55:1;g.lineCap='round';
  if(z){const l=Math.hypot(z.x-a.x,z.y-a.y),n=Math.max(1,Math.round(l/(w.k==='hog'?15:9)));line(g,a.x,a.y,z.x,z.y,w.k==='hog'?3:9,ghost?col+'55':w.k==='hog'?'#0003':'#8a867c44');
    for(let i=0;i<=n;i++){const x=a.x+(z.x-a.x)*i/n,y=a.y+(z.y-a.y)*i/n;if(w.k==='hog'){line(g,x-5,y-5,x+5,y+5,3,'#4d4038');line(g,x-5,y+5,x+5,y-5,3,'#6a5a4c')}else{g.strokeStyle='#d8d4c8';g.lineWidth=1.2;g.beginPath();g.arc(x,y,4.5,0,tau);g.stroke()}}
    line(g,a.x,a.y,z.x,z.y,1.2,col)}
  else if(w.k==='mine'){for(const p of w.pts||[a]){g.fillStyle='#33382c';g.beginPath();g.arc(p.x,p.y,4,0,tau);g.fill();g.strokeStyle=col;g.lineWidth=1.4;g.stroke()}}
  else{const r=w.k==='base'?17:13;g.fillStyle=w.k==='aid'?'#e6e2d0':w.k==='base'?'#6d6f52':'#a88c5e';g.beginPath();if(w.k==='nest')g.arc(a.x,a.y,r,0,tau);else g.rect(a.x-r,a.y-r*.7,r*2,r*1.4);g.fill();g.strokeStyle=col;g.lineWidth=2.4;g.stroke();
    if(w.k==='aid'){g.fillStyle='#c8382c';g.fillRect(a.x-2,a.y-7,4,14);g.fillRect(a.x-7,a.y-2,14,4)}else if(w.k==='nest'&&!ghost){const q=w.aim??(w.s?Math.PI/2:-Math.PI/2);line(g,a.x,a.y,a.x+Math.cos(q)*15,a.y+Math.sin(q)*15,3,'#25282a')}}
  if(!ghost&&!dead&&w.wait>0){const x=z?(a.x+z.x)/2:a.x,y=z?(a.y+z.y)/2:a.y;g.strokeStyle='#ffd98a';g.lineWidth=3;g.beginPath();g.arc(x,y,19,-tau/4,tau*(1-w.wait/w.T-.25));g.stroke()}
  g.restore();
}
/* enemy mines stay out of sight until a scout is close */
const shows=(b,w)=>w.k!=='mine'||w.s===0||b.units.some(u=>u.s===0&&u.hp>0&&u.spot&&Math.hypot(u.x-w.a.x,u.y-w.a.y)<u.spot);
const ground0=ground;ground=v=>{ground0(v);for(const w of v.b.works||[])if(shows(v.b,w))work(v,w)};
const path0=path;path=v=>{const d=v.drawing;if(d?.k){v.drawing=null;work(v,d,true);path0(v);v.drawing=d}else path0(v)};
/* what the enemy general is up to, in words that fit how the phone is held */
function plans(v,ev){
  const e={...ev,k:ev.p};
  const side=k=>v.land?{left:'the top',right:'the bottom'}[k]:{left:'the left',right:'the right'}[k];
  if(e.k==='help')return'Their second line is moving up to help';
  if(e.wave)return e.k==='center'?'Scouts: most of this wave takes the middle road':'Scouts: most of this wave comes down '+side(e.k);
  if(e.back)return e.k==='center'?'Counterattack, straight at you':'Counterattack around '+side(e.k);
  return{center:'They are coming straight up the middle',pincer:'They are coming around both sides',wait:'They are digging in. Expect a counterattack'}[e.k]||'They are hooking around '+side(e.k);
}
D.apart=(a,b)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),[x,y]=[p(a),p(b)];return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
D.squadView={controls,toggle,undo,tell,handle,info,status,ground:v=>ground(v),path:v=>path(v),aid,carrying,shows,plans};
})(globalThis.D);
