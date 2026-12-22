/* Field engineering, cover and evacuation overlays in the battle coordinate system. */
(function(D){
'use strict';
const S=D.squads,F=D.forces,tau=2*Math.PI;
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
  if(u.breachHouse!=null)return ' · Demolishing';
  if(D.urban.light(u))return D.urban.houseAt(b,u.x,u.y)>=0?' · Sheltered':'';
  if(!S.foot(u))return '';
  const c=S.cover(b,u);
  return u.assist?' · Rescuing':u.take?.evade?' · Dodging':u.take&&!u.take.set?' · Seeking cover':c?' · '+c:' · Exposed';
}
function controls(v){
  const b=v.b;
  return '<div class="dig-tools"><button class="dig-btn" data-b="dig" aria-pressed="'+!!v.digging+'">'+
    (v.digging?'Done':'Trench <small>· '+S.cost+'</small>')+'</button>'+
    (b.stats[0].dug?'<button class="dig-btn undo" data-b="undo" aria-label="Undo last trench">Undo</button>':'')+
    '<button class="go" data-b="start">'+(b.ty==='conq'?'Attack':'Start battle')+'</button></div>';
}
function toggle(v,on){
  v.digging=on;v.drawing=v.pen=v.hov=v.drag=v.arm=v.sel=v.abil=null;v.plc=0;v.hn=0;
  v.hint(on?'Drag a trench or tap for a short one. Each costs 30 supply.':'',true);
}
function handle(v,type,e,pt){
  if(!v.digging||v.b.phase!=='deploy'||v.pause)return false;
  if(type==='down'&&e.target!==v.cv)return false;
  const [x,y]=v.Q(...pt(e));
  if(type==='down'&&!v.pen){
    v.pen={id:e.pointerId,start:{x,y}};
    try{v.cv.setPointerCapture(e.pointerId)}catch{}
  }
  if(!v.pen||v.pen.id!==e.pointerId)return false;
  v.drawing=S.plan(v.b,0,v.pen.start,{x,y});
  if(type==='up'){
    if(e.type==='pointerup'){
      const err=S.dig(v.b,0,v.pen.start,{x,y});
      if(err){v.say(err);D.audio.play('no')}
      else{
        D.audio.play('build');v.hint('Trench built · Drag from an end to extend it',true);
        if(v.b.supply[0]<S.cost||v.b.stats[0].dug>=6)toggle(v,false);
      }
    }
    v.pen=v.drawing=null;v.hn=0;
  }
  return true;
}
D.squadView={controls,toggle,handle,info,status,ground,path,aid,carrying};
})(globalThis.D);
