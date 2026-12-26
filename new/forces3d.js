/* Phase 2 · Solid models for strategic and tactical views. Meshes and poses are
   local presentation data, never members of a campaign, unit or projectile. */
(function(D){
'use strict';
const black=0x182433,track=0x293545,steel=0x8696a1,white=0xf3f5ed,glass=0x86e7f5,amber=0xffb546;
const tau=2*Math.PI,clamp=D.clamp;
const troops=['inf','rifle',...D.special,'marine','med','patrol','rpg','fbi','cia'];
const mounts=['mortar','battery','arm','jug','art','def','walker','rec','ifv'];
const number=s=>parseInt(s.slice(1),16);
const models=new Map(),poses=new Map(),icons=new Map();
const cache=(map,k,v,limit)=>{while(map.size>=limit)map.delete(map.keys().next().value);map.set(k,v);return v};
/* more shapes, and how much room each one needs: seapower.js */
const extra={},size={};
function model(t,colors,step=0,kick=0,twin=false){
  const key=[t,...colors,step,kick,twin].join('/');
  if(models.has(key))return models.get(key);
  const base=new D.Mesh(),head=new D.Mesh();
  const paint=number(colors[0]),dark=number(colors[1]),pale=number(D.mix(colors[0],'#ffffff',.38));
  const box=(...args)=>base.box(...args),gun=(...args)=>head.box(...args);
  const signs=[-1,1];
  if(extra[t]){extra[t](base,head,{paint,dark,pale});return cache(models,key,{base:base.finish(),head:head.finish()},170)}

  if (t==='inf' || t==='arm' && !twin || t==='jet' || t==='ship') {
    if (t==='inf') {
      for (const [x,y,phase] of [[2,0,step],[-5,-7.5,step?1+(step+1)%4:0],[-5,7.5,step]])
        D.fieldMesh(base,t,paint,dark,x,y,0,1,1,1,phase,kick);
    } else {
      D.fieldMesh(base,t,paint,dark);
      if (t==='arm') D.fieldMesh(head,'turret',paint,dark,0,0,0,1,1,1,0,kick);
    }
    return cache(models,key,{base:base.finish(),head:head.finish()},170);
  }
  if(t==='wounded'||t==='carry'){
    const carry=t==='carry',z=carry?6:1;
    if(carry){
      for(const side of signs){
        box(0,side*4,5,15,.6,1,steel,steel);
        const x=side*13,m=Math.sin(step*Math.PI/2)*1.4;
        for(const leg of signs){
          box(x+m*leg,leg*1.6,0,1,1.1,5,dark,track);
          box(x,leg*3.4,5,1.3,1,3.4,paint,pale);
        }
        box(x,0,4,2.4,3,6,dark,paint);
        base.round(x,0,10,[[3,0],[2.6,2.5]],white,7);
        box(x,0,12.5,2,.65,.35,paint,paint);box(x,0,12.5,.65,2,.35,paint,paint);
      }
      box(0,0,5,10.5,3.8,1,0xaab498,white);
    }
    for(const side of signs)box(-5,side*1.6,z,4,1.2,2,black,track);
    box(1,0,z,3.7,3,3,dark,paint);box(1,0,z+3,1.1,3,.4,white,white);
    base.round(7,0,z,[[2.65,0],[2.4,3.5]],paint,8);
  }else if(troops.includes(t)){
    const elite=D.special.includes(t)||t==='patrol'||t==='fbi'||t==='cia',support=t==='med',launcher=t==='rpg',helmet=t==='patrol'?amber:(t==='marine'||t==='rifle')?0x426959:t==='fbi'?0x1f3a66:t==='cia'?black:elite?track:paint;
    const soldier=(x,y,i)=>{
      const stride=step?Math.sin(step*Math.PI/2+i*Math.PI)*1.52:0;
      for(const s of signs){
        box(x+s*stride,y+s*1.48,0,1.15,1.1,5,track,dark);
        box(x+s*stride+.48,y+s*1.48,0,1.6,1.15,1,black,black);
      }
      box(x,y,4.4,2.1,3,5,elite?black:dark,paint,.9);
      box(x-2.5,y,5,1.05,2.9,4.2,dark,paint);
      for(const s of signs)box(x+1,y+s*3,6,2.3,1,2.3,paint,pale);
      box(x+.3,y,9,1.48,1.8,2.5,0xa47555,black);
      base.round(x,y,10.6,[[2.9,0],[2.75,1.85],[1.45,2.75]],helmet,7);
      box(x+2.42,y,11,.47,2,1.1,black,glass);
      if(support){box(x,y,13.4,1.6,.6,.3,white,white);box(x,y,13.4,.6,1.6,.3,white,white)}
      else if(launcher){
        box(x+1.5-kick*.4,y+2.2,10.2,9.5,1.5,1.5,0x3c4a3c,0x55664a);
        box(x+7.2-kick*.4,y+2.2,9.8,2.4,2.3,2.3,0x8c9a6a,0xa8b67a);
      }
      else{
        box(x+5.1-kick*.45,y+2.35,7.5,4.7,.72,1.3,black,steel);
        box(x+10-kick*.45,y+2.35,7.8,1.1,.4,.72,track,track);
      }
    };
    soldier(2,0,1);soldier(-5,-7.5,0);if(!elite)soldier(-5,7.5,0);
    if(support){box(5,7,0,3,3,3,white,white);box(5,7,3,2,.6,.4,0xe04343,0xe04343);box(5,7,3,.6,2,.4,0xe04343,0xe04343)}
  }else if(t==='mortar'){
    base.round(0,0,0,[[8,0],[6,2.5]],dark,9);
    for(const s of signs){
      box(-3,s*7,0,2.6,2.2,6,dark,paint);
      base.round(-3,s*7,6,[[2.6,0],[2.2,2.4]],steel,7);
    }
    for(let i=0;i<5;i++)gun(i-kick*.3,0,2+2*i,1.7,1.7,2.25,track,i===4?black:steel);
  }else if(t==='battery'){
    for(const s of signs)box(0,s*7,0,14,2.5,5,black,track);
    box(0,0,3,13,7,3,dark,paint,.93);
    gun(-2,0,6,8,7,3,steel,track);
    for(const y of [-4.8,0,4.8]){
      gun(-1-kick,y,9,10,1.9,3,dark,paint);
      gun(8-kick,y,9,.8,2,3.2,white,amber);
    }
  }else if(t==='arm'||t==='jug'||t==='art'){
    const artillery=t==='art',heavy=t==='jug';
    for(const s of signs){
      box(0,s*8.7,0,14.5,2.45,5,black,track,.93);
      for(let i=-12;i<=12;i+=4)box(i+step*.5,s*8.7,4.9,.57,2.3,.42,steel,steel);
    }
    box(0,0,2.5,14,7.8,5,dark,paint,.84);
    box(-8.8,0,7.5,2.6,5,.65,track,black);
    for(const s of signs){
      box(0,s*7.7,5,13.4,1.65,2,dark,paint,.91);
      box(11,s*5,6.1,1.4,1,.72,white,amber);
      if(heavy)for(let j=-9;j<=9;j+=6)box(j,s*9,6,2.5,1.4,2.8,steel,dark);
    }
    head.round(0,0,7,[[7,0],[6.5,2]],track,10);
    gun(-.4,0,8,6.6,6.2,5,dark,paint,.77);
    gun(-1,-2,13,2.65,2.05,.85,track,pale);
    gun(3,2.8,13,.8,1.6,.72,black,glass);
    const len=artillery?12:8.2;
    for(const y of twin||heavy?[-2,2]:[0]){
      gun(6+len-kick,y,10,len+.7,1,1.9,track,steel);
      gun(5+len*2-kick,y,9.6,2,1.45,2.55,black,dark);
      gun(7-kick,y,9.5,3,1.55,2.8,dark,paint);
    }
  }else if(t==='def'){
    base.round(0,0,0,[[16,0],[13,5],[11,7]],steel,8);
    for(const y of signs)box(0,10*y,5,8,2,3,track,paint);
    head.round(0,0,6,[[9,0],[7,6]],paint,8);
    for(const y of [-3,3])gun(9-kick,y,10,8,.9,2.2,black,steel);
    gun(-3,0,12,1,5,2,black,glass);
  }else if(t==='walker'){
    const stride=step?Math.sin(step*Math.PI/2)*3:0;
    for(const s of signs){
      box(s*stride,s*4.9,0,4.1,2.1,2.3,black,steel);
      box(s*stride,s*4.9,2,2.1,1.8,6,steel,black);
      box(s*stride*.55,s*4.9,6,2.6,2,5,dark,paint);
    }
    gun(0,0,10,5,6.5,6,dark,paint,.76);gun(1,0,16,3,4,3,black,paint);
    gun(3.8,0,17,.5,3,.9,glass,glass);
    for(const s of signs){gun(1,8*s,11,4,2,4,track,paint);gun(7-kick,8*s,12,4,1,2,black,steel)}
  }else if(t==='ifv'){
    for(const s of signs)for(const a of [-9,-3,3,9])box(a,s*7.6,0,2.6,1.8,5,black,track);
    box(0,0,2.4,15,7.4,5,dark,paint,.86);
    box(12,0,4.2,3,6.8,3.4,track,paint,.8);
    box(-14.5,0,3,1,6,4,track,black);
    for(const s of signs)box(-4,s*5.8,7.6,7,1.2,.5,track,steel);
    head.round(1,0,7.4,[[4.2,0],[3.6,2.8]],track,8);
    gun(1,0,8.2,5.6,4.6,3.2,dark,paint,.8);
    gun(9-kick,0,9.6,8.4,.7,.9,black,steel);
    gun(-1,1.6,11.6,1.2,1,.9,black,glass);
  }else if(['sup','rec','trk'].includes(t)){
    const small=t==='rec',w=small?10:14;
    for(const s of signs)for(const a of small?[-6,6]:[-9,-3,9])box(a,s*7,0,2.5,1.75,5,black,track);
    box(0,0,2,w,7,4,dark,paint);
    box(w-4,0,5.5,4,6.8,4.5,track,paint,.83);box(w-1,0,8,.8,5.35,.92,black,glass);
    if(small){gun(-2,0,7,3.3,4.6,3,dark,pale);gun(6-kick,0,8,6,.7,1.4,black,steel)}
    else{
      box(-4.7,0,6,8.8,6.8,6,track,t==='sup'?paint:0xb0a582,.94);
      for(const a of [-11,-6,-1,3])box(a,0,12,.6,6.45,.52,dark,steel);
      if(t==='sup'){box(-4,0,12.52,3,.9,.35,white,white);box(-4,0,12.52,.9,3,.35,white,white)}
    }
  }else if((t==='air'||t==='helo')){
    box(-12,0,4,10,1.6,3,track,paint);
    box(-21,0,4,2,.8,6,dark,paint,.56);
    box(1,0,1,10,5.6,7,dark,paint,.73);
    box(9,0,2,5,4.6,5,track,glass,.58);
    box(1,0,7,2,2,4,black,steel);
    for(const s of signs){box(0,s*7,3,1.6,4,1.35,dark,pale);box(1,s*10,2.5,4,1.7,2.2,track,paint)}
    for(const s of signs){gun(s*9.4,0,11.4,9.8,.75,.52,black,steel);gun(0,s*9.4,11.4,.75,9.8,.52,black,steel)}
    gun(0,0,11.9,1.7,1.7,.7,black,amber);
  }else if(t==='scout'||t==='swarm'){
    for(const [x,y,k] of t==='swarm'?[[5,0,.73],[-6,8,.61],[-6,-8,.61]]:[[0,0,1]]){
      box(x,y,2,4*k,3.25*k,3,track,paint,.75);box(x+3*k,y,3,k,k,.5,glass,glass);
      for(const a of signs)for(const b of signs){
        box(x+2.5*k*a,y+b*4.5*k,3,1.12*k,3.2*k,1,black,dark);
        base.round(x+a*3.5*k,y+b*7*k,4,[[3.6*k,0],[3.35*k,1]],track,7);
        box(x+a*3.5*k,y+b*7*k,5,1*k,1*k,.52,white,glass);
      }
    }
  }else if(t==='jet'||t==='bomber'){
    const wide=t==='bomber';
    for(const s of signs){
      const tip=[wide?16:25,0,3],edge=[-14,s*(wide?31:18),1.3],ridge=[-2,s*3,6.2],aft=[-15,0,2];
      base.face(tip,edge,ridge,wide?0x3d556e:paint);base.face(edge,aft,ridge,wide?track:steel);
      base.face(aft,ridge,tip,steel);base.face(aft,edge,tip,dark);
      if(!wide){
        base.face([-19,2*s,2],[-7,3*s,2],[-21,9*s,6],paint);
        box(-13,s*2.65,1,6,1.75,3,black,dark);
      }
      box(-18,s*2.65,1.2,1.8,1.2,2,amber,amber);
    }
    box(6,0,4,4,1.9,1.9,black,glass,.6);
  }else if(t==='ship'||t==='cargo'){
    const hull=(z,w)=>[[23,0,z],[12,6*w,z],[-18,6*w,z],[-21,4*w,z],[-21,-4*w,z],[-18,-6*w,z],[12,-6*w,z]];
    const deck=hull(5,1);
    base.band(hull(0,.7),deck,t==='cargo'?0x92312f:track);base.roof(deck,steel);
    box(-7,0,5,4,4.7,6,white,paint,.85);box(-6,0,11,3.8,4.4,1.6,track,white);
    box(-6,0,12,.62,.6,6,black,white);box(-6,0,17,.6,3,.7,steel,steel);
    if(t==='ship'){
      box(0,0,5,3.4,3,4,steel,track,.65);box(9,0,5,3.5,3,3,black,paint,.82);
      box(14,0,7,3.7,.6,.8,track,steel);box(-15,0,5,3.5,3.8,.4,track,paint);
    }else for(const i of [-1,4,9])for(const s of signs)box(i,s*2.35,5,2.25,1.9,3,track,s===1?paint:amber);
  }else if(t==='missile'){
    box(0,0,0,8,1.65,3.2,steel,white);
    for(const s of signs){
      base.face([8,s*1.7,0],[12,0,1],[8,0,3.2],paint);
      base.face([-9,s*4,1.2],[-2,0,1],[-7,0,2],paint);
    }
    box(-8,0,.3,1.23,1.6,2.5,amber,amber);
  }else throw Error('No 3D model for '+t);
  return cache(models,key,{base:base.finish(),head:head.finish()},170);
}
// Render a pose at high resolution once. Articulated parts rotate independently
// in a shared depth buffer. A bounded cache avoids frame-by-frame mesh uploads.
let raster;
function pose(t,colors,a,ta,tilt,step,kick,twin){
  const low=D.display.quality==='Low',segments=low?32:64;
  const snap=r=>(Math.round((r||0)*segments/tau)%segments+segments)%segments;
  const yaw=snap(a),bearing=mounts.includes(t)||(t==='air'||t==='helo')?snap(ta):0,pitch=Math.round(tilt/3)*3;
  const key=[t,...colors,yaw,bearing,pitch,step,kick,twin,low].join('/');
  if(poses.has(key)){
    const hit=poses.get(key);poses.delete(key);poses.set(key,hit);return hit;
  }
  const parts=model(t,colors,step,kick,twin),limit=size[t]||(t==='bomber'?72:64);
  if(!raster)raster=new D.Raster();
  const scale=low?1.25:2,w=limit*scale,angle=pitch*tau/360;
  raster.clear(w,w);
  const draw=(part,b)=>{
    if(!part.data.length)return;
    const theta=b*tau/segments;
    raster.draw(part.data,{x:0,y:0,cx:w/2,cy:w/2,a:scale*Math.cos(theta),b:scale*Math.sin(theta),up:Math.cos(angle),rise:scale*Math.sin(angle)});
  };
  draw(parts.base,yaw);draw(parts.head,bearing);
  const img=document.createElement('canvas');img.width=img.height=w;
  img.getContext('2d').putImageData(raster.pixels,0,0);
  return cache(poses,key,{img,limit},low?110:300);
}
function draw(g,t,colors,x,y,k,a,ta=a,tilt=37,step=0,kick=0,twin=false){
  const {img,limit}=pose(t,colors,a,ta,tilt,step,kick,twin),w=limit*k;
  g.drawImage(img,x-w/2,y-w/2,w,w);
}
// Use the deployed models on the unit cards as well. Cache a small portrait
// separately so aiming a turret never triggers a new card image.
function icon(t,colors){
  const key=[t,...colors].join('/');
  if(icons.has(key))return icons.get(key);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const g=canvas.getContext('2d'),s=troops.includes(t)||t==='scout'||t==='walker'?4:t==='art'||(t==='air'||t==='helo')?2.7:3.1;
  shadow(g,64,79,45,24);
  draw(g,t,colors,t==='art'?49:61,74,s,-.54,(t==='air'||t==='helo')?.14:-.54,42);
  return cache(icons,key,canvas.toDataURL(),80);
}
function local(v,g,x,y){
  // Undo the ground transform at one point so verticals stay upright.
  g.translate(x,y);
  if(v.land)g.rotate(-Math.PI/2);
  g.scale(1,1/v.flatten);
}
function shadow(g,x,y,w,h){
  g.fillStyle='rgba(8,18,26,.34)';g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
}
function unit(v,u,moving){
  const g=v.g,colors=v.col[u.s],ts=v.still?0:v.b.t;
  const lift=u.k==='air'?10+Math.sin(ts*3+u.id)*1.5:0;
  const body=u.flight?'jet':u.modules?.includes('veil')&&u.t==='air'?'bomber':u.t;
  const a=(troops.includes(u.t)&&u.tg?u.ta:u.a)+(v.land?Math.PI/2:0);
  const ta=(body==='air'||body==='helo')?ts*24:u.ta+(v.land?Math.PI/2:0);
  const k=(u.f<1?.86:1)*(body==='jug'?1.89:body==='bomber'?.76:body==='scout'?1.28:1.04);
  const step=moving&&!v.still&&(troops.includes(body)||['walker','jug','art','arm'].includes(body))?1+Math.floor(u.wk/4)%4:0;
  const recoil=!v.still&&v.b.t-u.fl<.15?Math.round(3*(1-(v.b.t-u.fl)/.15)):0;
  g.save();local(v,g,u.x,u.y);
  if(lift){
    g.strokeStyle='rgba(242,251,255,.6)';g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.lineTo(0,-lift);g.stroke();
  }
  // Color band marks allegiance even on small screens or for a dark uniform.
  g.beginPath();g.ellipse(0,1,u.r*1.07,u.r*.76,0,0,tau);g.strokeStyle='#0d1c29ba';g.lineWidth=3.5;g.stroke();
  g.strokeStyle=colors[0];g.lineWidth=2.25;g.stroke();
  draw(g,body,colors,0,-lift,k,a,ta,v.tilt,step,recoil,u.t==='arm'&&u.up?.[1]>=2);
  if((body==='air'||body==='helo')&&!v.still){
    g.fillStyle='#d3f2fb28';g.beginPath();g.ellipse(0,-lift-7,20,15,0,0,tau);g.fill();
  }
  g.restore();
}
function preview(v,t,x,y){
  const g=v.g;g.save();local(v,g,x,y);const a=v.land?0:-Math.PI/2;
  draw(g,t,v.col[0],0,0,1,a,a,v.tilt);g.restore();
}
// Map units retain selection rings, orders, relative strength and fog rules.
function mapUnit(m,g,n,a,p,X,Y,cs,moving){
  const step=moving&&!D.display.reduced?1+Math.floor(m.t*7)%4:0;
  const types=a.u.map(u=>u.t);
  const type=p[3]?'ship':['arm','walker','art','battery','mortar','patrol','air','swarm','ifv','helo','rifle','marine',...D.special,'rpg','rec','sup','def','scout','inf','med'].find(k=>types.includes(k))||'inf';
  let angle=-.54;
  if(moving&&a.mv.p.length){
    const dest=m.G.land[a.mv.p[0]];angle=Math.atan2(dest.y-p[1],dest.x-p[0]);
  }else if(a.f){
    const c=m.G.land[a.r],[x,y]=m.screen(c.x,c.y);
    angle=Math.atan2(y-Y,x-X)-m.yaw*tau/360;
  }
  angle+=m.yaw*tau/360;
  const ta=(type==='air'||type==='helo')&&!D.display.reduced?m.t*17:angle;
  const s=type==='ship'?.83:troops.includes(type)?1.1:.96;
  /* field paint with a hint of the national color. The ring underneath says whose they are */
  const c=n.field?.[0]===n.col?n.field:Object.defineProperty(n,'field',{value:[n.col,[D.mix(n.col,'#6d7358',.66),D.mix(n.col2,'#3a4034',.7)]],enumerable:false,configurable:true,writable:true}).field;
  draw(g,type,c[1],X,Y+1.5*cs,cs*s,angle,ta,m.tilt,step);
}
function boat(m,g,x,y,angle,t,n,scale,patrol=false){
  if(x<-50||y<-50||x>m.w+50||y>m.h+50)return;
  const drift=D.display.reduced?0:Math.sin(t*2+x*.01)*.65;
  g.save();g.translate(x,y+drift);g.scale(scale,scale);
  g.save();g.scale(1,m.up);g.rotate(angle);
  g.strokeStyle='#aeeafa99';g.lineWidth=1.3;
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(19,2*s);g.quadraticCurveTo(10,8*s,-19,8*s);g.lineTo(-32,12*s);g.stroke();
  }
  g.restore();
  draw(g,patrol?'ship':'cargo',[n.col,n.col2],0,0,1,angle,angle,m.tilt);
  g.restore();
}
function fleets(m,g,t){
  if(m.c.z<.6)return;
  /* the ships that hold a closed strait are drawn in seapower.js */
  if(!D.passage)for(const q of D.straitsOf(m.G,m.S)){
    const lane=m.G.lanes[q.l],a=m.G.land[lane.a],b=m.G.land[lane.b],by=m.S.st?.[q.l]?.by;
    if(by==null||!m.S.N[by]?.alive)continue;
    const angle=Math.atan2(b.y-a.y,b.x-a.x)+m.yaw*tau/360;
    for(const i of [-1,1]){
      const u=.5+.17*i+(D.display.reduced?0:Math.sin(t*.55)*.035),v=1-u;
      const [x,y]=m.screen(v*v*a.x+2*u*v*lane.cx+u*u*b.x,v*v*a.y+2*u*v*lane.cy+u*u*b.y,-8);
      boat(m,g,x,y,angle+(i<0?Math.PI:0),t,m.S.N[by],clamp(m.c.z*.56,.55,1.15),true);
    }
  }
  if(!m.engagement)return;
  const event=m.engagement,age=m.t-event.start;
  if(age>3.4){m.engagement=null;return}
  const [x,y]=m.screen(event.x,event.y,-8);
  for(const side of [0,1]){
    const dir=side?1:-1,retreat=event.win===!!side&&age>1.5;
    const d=dir*(52+(retreat?(age-1.5)*40:0)),h=dir*20;
    boat(m,g,x+d,y+h,side?Math.PI:0,t,m.S.N[side?event.b:event.a],1.2,true);
    const q=(age+side*.25)%1;
    if(age<1.6){
      g.strokeStyle='#ffe09a';g.lineWidth=2;
      g.beginPath();g.moveTo(x+d*(1-2*q),y+h*(1-2*q)-q*(1-q)*106);g.lineTo(x+d*(1-2*q+.17),y+h*(1-2*q+.17)-q*(1-q)*100);g.stroke();
    }
    if(retreat&&age<2.3){
      const r=age-1.5;g.fillStyle='rgba(255,157,64,'+(.8-r)+')';g.beginPath();g.arc(x+d,y+h-12,r*28+4,0,tau);g.fill();
    }
  }
}
D.forces={extra,size,model,draw,icon,unit,preview,mapUnit,boat,fleets,local,shadow};
})(globalThis.D);
