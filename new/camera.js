/* Orthographic map camera. All coordinates are in the simulation's chart units.
   The x/y plane is the settled ground. Height is positive towards the sky. */
(function(D){
'use strict';
const C=D.clamp,rad=Math.PI/180;
/* The fingers on a map, by number. A phone does not always say that a finger went up: the game was left in the middle of a touch, a call came in,
   the page around it took over. A finger like that stayed in the list for good, every single finger after it counted as the second one of a pinch,
   and the map only zoomed and turned instead of moving. So the first finger of a new touch clears what is left from before, and so does leaving
   the page. down: call it with every new finger, before it is added. It returns true if something was cleared. */
D.fingers=function(lost){
  const P=new Map();let last=-Infinity;const now=()=>performance.now(),set=P.set;
  P.set=function(k,v){last=now();return set.call(P,k,v)};
  const drop=()=>{if(!P.size)return false;P.clear();lost?.();return true};
  P.down=ev=>(P.has(ev.pointerId)||ev.isPrimary||ev.pointerType==='mouse'||now()-last>1400)&&drop();
  P.drop=drop;
  const hide=()=>{if(document.hidden)drop()},doc=typeof document!=='undefined'&&document.addEventListener,win=typeof addEventListener==='function'?['blur','pagehide']:[];
  if(doc)document.addEventListener('visibilitychange',hide);
  for(const k of win)addEventListener(k,drop);
  /* The page outlives a battle. What still listens to it keeps the whole battle in memory, so let go when the battle is over. */
  P.free=()=>{P.clear();lost=null;if(doc)document.removeEventListener('visibilitychange',hide);for(const k of win)removeEventListener(k,drop)};
  return P;
};
class WorldCamera{
  constructor(){
    this.c={x:500,y:700,z:.4};
    this.pads={t:0,b:0,l:0,r:0};
    this.angles(D.display.terrain?-10:0,D.display.terrain?39:0);
  }
  angles(yaw,tilt){
    this.yaw=((yaw%360)+540)%360-180;
    this.tilt=C(tilt,0,62);
    this.co=Math.cos(this.yaw*rad);this.si=Math.sin(this.yaw*rad);
    this.up=Math.cos(this.tilt*rad);this.rise=Math.sin(this.tilt*rad);
    this.dirty=true;
  }
  vw(){return Math.max(1,this.w-this.pads.l-this.pads.r)}
  vh(){return Math.max(1,this.h-this.pads.t-this.pads.b)}
  cx(){return (this.pads.l+this.w-this.pads.r)/2}
  cy(){return (this.pads.t+this.h-this.pads.b)/2}
  screen(x,y,h=0){
    const a=(x-this.c.x)*this.c.z,b=(y-this.c.y)*this.c.z;
    return [this.cx()+this.co*a-this.si*b,this.cy()+(this.si*a+this.co*b)*this.up-h*this.rise*this.c.z];
  }
  offset(x,y){
    const a=(x-this.cx())/this.c.z,b=(y-this.cy())/(this.c.z*this.up);
    return [a*this.co+b*this.si,b*this.co-a*this.si];
  }
  ground(x,y){
    const [a,b]=this.offset(x,y);
    return [this.c.x+a,this.c.y+b];
  }
  plane(g,h=0){
    const s=this.c.z*this.d,[x,y]=this.screen(0,0,h);
    g.setTransform(s*this.co,s*this.si*this.up,-s*this.si,s*this.co*this.up,x*this.d,y*this.d);
  }
  bounds(land){
    // Extrema of each cell, cached once per campaign. Include the tops of peaks.
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(const c of land){
      const a=c.x*this.co-c.y*this.si,v=c.x*this.si+c.y*this.co;
      l=Math.min(l,a-55);r=Math.max(r,a+55);t=Math.min(t,v-55-24*this.rise/this.up);b=Math.max(b,v+58);
    }
    const u=(l+r)*.5,v=(t+b)*.5;
    return {x:u*this.co+v*this.si,y:v*this.co-u*this.si,
            z:Math.min(this.vw()/(r-l),this.vh()/((b-t)*this.up))};
  }
  fitZ(){return this.bounds(this.G.land).z}
  fit(now){
    if(!this.w||!this.bb)return;
    const {x,y,z}=this.bounds(this.G.land);
    this.zf=z;this.go(x,y,z,now);
  }
  limit(z){return C(z,this.zf*.82,D.display.terrain?Math.max(6.5,this.zf*8):this.zf*6)}
  go(x,y,z,now){
    this.vel=null;z=this.limit(z||this.c.z);
    if(now||D.display.reduced){this.c={x,y,z};this.an=null}
    else this.an={x0:this.c.x,y0:this.c.y,z0:this.c.z,x,y,z,t:0};
    this.dirty=true;
  }
  focus(r,z,set){
    const c=this.G.land[r],k=this.zf*(z||2.3);
    this.go(c.x,c.y,set?k:Math.max(this.c.z,k));
  }
  nation(i){
    const R=this.G.land.filter(c=>this.S.R[c.r].owner===i);
    if(!R.length)return;
    const {x,y,z}=this.bounds(R);
    this.go(x,y,C(z*.96,this.zf,this.zf*3.5));
  }
  pan(dx,dy){
    this.c.x-=(dx*this.co+dy*this.si/this.up)/this.c.z;
    this.c.y-=(dy*this.co/this.up-dx*this.si)/this.c.z;
    this.clampc();this.dirty=true;
  }
  clampc(){
    const [a,b,x,y]=this.bb;
    this.c.x=C(this.c.x,a,x);this.c.y=C(this.c.y,b,y);
  }
  orbit(yaw,tilt,k=1,from=[this.cx(),this.cy()],to=from){
    if(!this.zf)return;
    const [x,y]=this.ground(...from);
    if(D.display.terrain){
      this.angles(yaw,tilt);
      this.zf=this.fitZ();
    }
    this.vel=this.an=null;this.tt=performance.now();
    this.c.z=this.limit(this.c.z*k);
    const [u,v]=this.offset(...to);
    this.c.x=x-u;this.c.y=y-v;this.clampc();this.dirty=true;
  }
  zoom(k,x=this.cx(),y=this.cy()){this.orbit(this.yaw,this.tilt,k,[x,y])}
  mode(on){
    D.display.terrain=on;D.applyDisplay();
    this.angles(on?-10:0,on?39:0);this.zf=this.fitZ();
    this.go(this.c.x,this.c.y,this.c.z,true);this.tt=performance.now();
  }
  input(){
    const e=this.f,P=D.fingers();
    let moved=0,multi=false,last=0,lt=-Infinity,vx=0,vy=0,spin=false;
    const at=ev=>{const r=e.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top]};
    const pair=()=>{
      const [a,b]=P.values(),dx=b[0]-a[0],dy=b[1]-a[1];
      return {len:Math.max(8,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx),mid:[(a[0]+b[0])/2,(a[1]+b[1])/2]};
    };
    e.addEventListener('pointerdown',ev=>{
      if(!this.S)return;
      P.down(ev);if(P.size>=2)return;
      this.tt=last=performance.now();this.an=this.vel=null;vx=vy=0;
      try{e.setPointerCapture(ev.pointerId)}catch{}
      if(!P.size){moved=0;multi=false;spin=D.display.terrain&&(ev.shiftKey||ev.button===2)}
      else multi=true;
      P.set(ev.pointerId,at(ev));
    });
    e.addEventListener('pointermove',ev=>{
      const q=P.get(ev.pointerId);
      if(!q){/* a finger that is still down after all: it rested for a while before the second one came */if(this.S&&ev.pointerType==='touch'&&ev.buttons&&P.size===1){P.set(ev.pointerId,at(ev));multi=true}return}
      const p=at(ev),prev=P.size===2?pair():null;
      P.set(ev.pointerId,p);
      if(prev){
        const next=pair();
        this.orbit(this.yaw+(next.angle-prev.angle)/rad,this.tilt,next.len/prev.len,prev.mid,next.mid);
        return;
      }
      const dx=p[0]-q[0],dy=p[1]-q[1];moved+=Math.abs(dx)+Math.abs(dy);
      if(moved<6&&!multi)return;
      if(spin){this.orbit(this.yaw+dx*.45,this.tilt+dy*.32);return}
      this.pan(dx,dy);this.tt=performance.now();
      const dt=Math.max(8,this.tt-last);last=this.tt;
      vx=vx*.6+dx/dt*.4;vy=vy*.6+dy/dt*.4;
    });
    const up=ev=>{
      if(!P.delete(ev.pointerId)||P.size||ev.type!=='pointerup'||multi||spin)return;
      const n=performance.now();
      if(moved<6){
        const p=at(ev);
        if(n-lt<280&&!this.hit(...p,true)){this.zoom(1.8,...p);lt=-Infinity}
        else{lt=n;this.tap(...p)}
      }else if(!D.display.reduced&&n-last<60&&Math.hypot(vx,vy)>.15)this.vel=[vx,vy];
    };
    for(const k of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(k,up);
    e.addEventListener('contextmenu',ev=>ev.preventDefault());
    e.addEventListener('wheel',ev=>{ev.preventDefault();this.zoom(Math.exp(-ev.deltaY*.0016),...at(ev))},{passive:false});
  }
}
D.WorldCamera=WorldCamera;
})(globalThis.D);
