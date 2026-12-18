/* Tactical effects are sampled from engine time and position. Never resolve
   damage or change the projectile's target in this layer. */
(function(D){
'use strict';
const F=D.forces,tau=Math.PI*2;
function disc(g,x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
}
function glow(g,x,y,r,alpha){
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,'#fffbd7');fill.addColorStop(.18,'#ffdc6c');
  fill.addColorStop(.48,'#ff802bb3');fill.addColorStop(1,'#ff401400');
  g.save();g.globalAlpha=alpha;disc(g,x,y,r,fill);g.restore();
}
// Project height along screen vertical in both portrait and landscape.
function arc(p,q){
  const loft=p.weapon?75:p.arc?58:p.lob?24:p.bomb?0:3;
  const h=(p.bomb&&!p.weapon?64:p.lob?6:9)*(1-q)+4*loft*q*(1-q);
  return [D.lerp(p.x,p.tx,q),D.lerp(p.y,p.ty,q),h];
}
function projectile(v,p,q){
  const g=v.g,[x,y,h]=arc(p,q),rise=Math.sin(v.tilt*Math.PI/180),z=h*rise;
  const at=t=>{
    const [a,b,c]=arc(p,Math.max(0,t));
    return v.land?[(y-b),(a-x)*v.flatten-c*rise]:[a-x,(b-y)*v.flatten-c*rise];
  };
  g.save();F.local(v,g,x,y);
  F.shadow(g,h*.37,h*.12,p.weapon?6:3,p.weapon?3:1.9);
  const color=p.weapon?D.ARSENAL[p.weapon].color:p.rk?'#ffd59a':p.lob?'#c9d6a4':p.u?.modules?.includes('arc')?'#baf7ff':'#ffe7a1';
  if(!v.still&&!p.lob){
    const count=D.display.quality==='Low'?3:8;
    for(let i=0;i<count;i++){
      const p0=at(q-i*.15/count),p1=at(q-(i+1)*.15/count);
      g.globalAlpha=.85*(1-i/count);g.strokeStyle=i<2?color:'#e7e8e1';g.lineWidth=1.7+3*i/count;
      g.beginPath();g.moveTo(...p0);g.lineTo(...p1);g.stroke();
    }
    g.globalAlpha=1;
  }
  if(p.lob){
    disc(g,0,-z,2.4,'#25301f');disc(g,-.5,-z-.5,1,color);
  }else if(p.rk){
    const [a,b]=at(q-.004),theta=Math.atan2(-z-b,-a);
    F.draw(g,'missile',['#6d7f5a','#3c4a3c'],0,-z,.5,theta,theta,25);
    if(!v.still)glow(g,-4*Math.cos(theta),-z-4*Math.sin(theta),4,.9);
  }else if(p.weapon||p.u?.t==='battery'){
    const [a,b]=at(q-.004),theta=Math.atan2(-z-b,-a);
    F.draw(g,'missile',[color,'#526475'],0,-z,.93,theta,theta,25);
    if(!v.still)glow(g,-8*Math.cos(theta),-z-8*Math.sin(theta),7,.94);
  }else{
    disc(g,0,-z,p.bomb?4.5:3.5,'#202836');disc(g,-.7,-z-.7,1.9,color);
  }
  g.restore();
}
function flight(v,f,q){
  const g=v.g,bomber=f.k==='wing',dx=bomber?860:760,dy=bomber?365:1020;
  const a=Math.atan2(dy,dx)+(v.land?Math.PI/2:0);
  for(const off of bomber?[0]:[-35,35]){
    const u=q-.49,x=f.x+u*dx+off,y=f.y+u*dy-off*.42;
    g.save();F.local(v,g,x,y);F.shadow(g,26,15,bomber?34:22,10);
    const lift=v.still?0:25+18*Math.pow(2*u,2);
    g.translate(0,-lift);
    if(!v.still){
      g.save();g.rotate(a);
      for(const side of [-1,1]){
        const plume=g.createLinearGradient(-76,0,-14,0);
        plume.addColorStop(0,'#ffffff00');plume.addColorStop(.8,'#ecebee69');plume.addColorStop(1,'#ffd482');
        g.fillStyle=plume;g.fillRect(-76,side*4,60,2.4);
      }
      g.restore();
    }
    F.draw(g,bomber?'bomber':'jet',v.col[f.s]||v.col[0],0,0,bomber?1.85:1.34,a,a,34);
    g.restore();
  }
}
function explosion(v,f,q){
  const g=v.g,r=Math.max(7,f.r),particles=D.display.quality==='Low'?6:14;
  g.save();F.local(v,g,f.x,f.y);
  const radius=r*(.15+Math.sqrt(q)*1.1);
  g.beginPath();g.ellipse(0,0,radius,radius*v.flatten,0,0,tau);
  g.strokeStyle='rgba(255,227,176,'+(.92*(1-q))+')';g.lineWidth=1+3*(1-q);g.stroke();
  if(v.still){disc(g,0,0,r*.34,'rgba(237,145,66,'+(1-q)+')');g.restore();return}
  for(let i=0;i<particles;i++){
    const a=f.x+i*2.39996,F0=.45+.46*Math.cos(i*1.38+f.y);
    const dist=r*(.21+.56*F0)*q,dx=dist*Math.cos(a),dy=dist*Math.sin(a)*v.flatten;
    const h=q*r*(.38+.5*F0);
    const shade=q<.22?'235,161,90':i%2?'76,73,69':'45,47,53';
    disc(g,dx+q*q*r*.16,dy-h,r*(.14+.14*q+.12*F0),'rgba('+shade+','+.72*(1-q)+')');
    if(q>.74)continue;
    const phase=q/.74,alt=4*phase*(1-phase)*r*(.28+F0);
    const x=dx*2.6,y=dy*2.6-alt;
    g.strokeStyle=i%3?'#ffd67e':'#66392b';g.lineWidth=1+1.3*F0;
    g.beginPath();g.moveTo(x,y);g.lineTo(x-dx*.33,y-dy*.33+(1-2*phase)*6);g.stroke();
  }
  if(q<.62)glow(g,0,-q*r*.5,r*(.48+q*1.5),1-q/.62);
  g.restore();
}
// A city hit changes its skyline even when camera orientation changes.
function buildings(v){
  const {b,g,land}=v;
  if(!b.houses.length)return;
  if(!v.blocks||v.blocks.land!==land||v.blocks.ruins!==v.ruins.size){
    const canvas=document.createElement('canvas'),scale=D.display.quality==='Low'?1:2;
    canvas.width=520*scale;canvas.height=820*scale;
    const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
    const ordered=b.houses.slice().sort((a,b)=>a[land?0:1]-b[land?0:1]);
    for(const [x,y,w,h,k,angle] of ordered){
      const ruined=v.ruins.has(x+'/'+y),height=ruined?2:7+k*3;
      ctx.save();ctx.translate(x,y);if(land)ctx.rotate(-Math.PI/2);
      ctx.rotate(angle+(land?Math.PI/2:0));
      const color=ruined?'#463f3a':['#95b3c2','#c4c5bf','#799eaf','#c4a38a'][k];
      const turn=angle+(land?Math.PI/2:0);
      for(let j=0;j<height;j++){
        ctx.fillStyle=j===height-1?color:j%4===2?'#304456':D.mix(color,'#162330',.45);
        ctx.fillRect(-w/2-j*Math.sin(turn),-h/2-j*Math.cos(turn),w,h);
      }
      if(!ruined){
        ctx.translate(-height*Math.sin(turn),-height*Math.cos(turn));
        ctx.fillStyle='#324457';ctx.fillRect(-w*.28,-h*.24,w*.38,h*.36);
        ctx.fillStyle='#cfd7d4';ctx.fillRect(-w*.28,-h*.24-1.7,w*.38,h*.36);
      }
      ctx.restore();
    }
    v.blocks={land,ruins:v.ruins.size,canvas};
  }
  g.drawImage(v.blocks.canvas,0,0,520,820);
}
D.combatFX={arc,projectile,flight,explosion,buildings};
})(globalThis.D);
