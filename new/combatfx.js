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
        ctx.strokeStyle='#e2f0e27a';ctx.lineWidth=.8;ctx.strokeRect(-w/2+1,-h/2+1,w-2,h-2);
        for(let i=0;i<3;i++){
          ctx.fillStyle=i===k?'#ffdc91':'#213944';
          ctx.fillRect(w*(i*.26-.36),h*.25,w*.16,2);
        }
        ctx.fillStyle='#324457';ctx.fillRect(-w*.28,-h*.24,w*.38,h*.36);
        ctx.fillStyle='#cfd7d4';ctx.fillRect(-w*.28,-h*.24-1.7,w*.38,h*.36);
      }
      ctx.restore();
    }
    v.blocks={land,ruins:v.ruins.size,canvas};
  }
  g.drawImage(v.blocks.canvas,0,0,520,820);
}
function structures(v,u){
 const {b,g}=v,heavy=u&&D.urban.heavy(u),show=u&&b.phase==='fight'&&(heavy||D.urban.shelter(u));
 g.save();
 for(const h of b.houses){
  if(h[6]<=0)continue;
  const x=h[0],y=h[1],f=h[6]/h[7];
  if(f<1){
   g.fillStyle='#182327';g.fillRect(x-12,y-23,24,4);
   g.fillStyle=f<.4?'#ff7c51':'#ffc775';g.fillRect(x-11,y-22,22*f,2);
   if(f<.6){
    g.strokeStyle='#352b29';g.lineWidth=2;g.beginPath();g.moveTo(x-5,y-10);g.lineTo(x,y-5);g.lineTo(x-2,y);g.lineTo(x+5,y+5);g.stroke();
    if(!v.still)for(let j=0;j<3;j++){const p=(v.t*.7+j/3+x)%1;disc(g,x+7*p,y-9-21*p,3+p*5,'rgba(32,30,29,'+(.53*(1-p))+')')}
   }
  }
  if(!show||heavy&&Math.hypot(x-u.x,y-u.y)>u.rg)continue;
  const marked=b.houses[u.breachHouse]===h||b.houses[u.shelterHouse]===h;
  g.strokeStyle=marked?'#fff':heavy?'#ffcc69':'#77ffdc';g.lineWidth=marked?3:2;
  for(const a of [-1,1])for(const d of [-1,1]){
   g.beginPath();g.moveTo(x+8*a,y+15*d);g.lineTo(x+15*a,y+15*d);g.lineTo(x+15*a,y+8*d);g.stroke();
  }
  if(marked){g.setLineDash([6,4]);g.beginPath();g.moveTo(u.x,u.y);g.lineTo(x,y);g.stroke();g.setLineDash([])}
 }
 g.restore();
}
D.combatFX={structures,arc,projectile,flight,explosion,buildings};
})(globalThis.D);
