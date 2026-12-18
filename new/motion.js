/* ==== motion.js ==== Visual events never consume simulation randomness. */
(function(D){
'use strict';
const tau=Math.PI*2,clamp=D.clamp;
function line(g,x,y,X,Y,c,w){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
}
function disc(g,x,y,r,c){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
}
function drone(g,x,y,a,c,t){
  g.save();g.translate(x,y);g.rotate(a);
  for(const i of [-1,1])for(const j of [-1,1]){
    line(g,0,0,i*5,j*5,'#132539',2);
    disc(g,i*5,j*5,3,'#c6fbff99');
    line(g,i*5,j*5,i*5+Math.cos(t*31)*3,j*5+Math.sin(t*31)*3,'#122536',1);
  }
  g.fillStyle=c;g.fillRect(-3,-2,7,4);disc(g,4,0,1,'#fff');g.restore();
}
function smoke(g,x,y,t,r,level){
  if(level>.69)return;
  disc(g,x,y,r*.44,'#271f1cbc');
  if(level<.33)disc(g,x,y,3+Math.sin(18*t),'#ff9d3a');
  if(D.display.reduced)return;
  for(let i=0;i<4;i++){
    const u=(t*.76+i*.25)%1;
    disc(g,x+u*10+Math.sin(t*3+i)*2,y-u*31,3+u*8,'rgba(33,37,42,'+(1-u)*.52+')');
  }
}
D.damage=smoke;
D.motion=(v,u,moving)=>{
  const g=v.g,t=D.display.reduced?0:v.b.t,c=v.col[u.s][0],a=u.a,kit=u.modules;
  g.save();g.translate(u.x,u.y);
  if(u.mode==='ret'||(u.mode==='hold'&&u.hold>3)){
    const ret=u.mode==='ret';
    g.strokeStyle=ret?'#ffbe79':'#e1fbffab';g.lineWidth=2;
    g.beginPath();g.arc(0,0,u.r+3+(ret?Math.sin(t*7)*2:0),a-1,a+1);g.stroke();
  }
  if(moving&&!D.display.reduced&&u.ar>0&&u.ar<3){
    for(let j=0;j<3;j++){
      const z=(t*1.9+j/3)%1,d=u.r+z*18;
      disc(g,-Math.cos(a)*d,-Math.sin(a)*d,2+z*6,'rgba(233,222,181,'+(.37*(1-z))+')');
    }
  }
  if(u.ar>0)smoke(g,-4,4,t+u.id,u.r,u.hp/u.mx);
  if(kit.length){
    const flight=kit.includes('flock')?4:kit.some(k=>['eye','wing'].includes(k))?1:0;
    const spread=D.display.reduced?1:clamp((t-u.born)*2,0,1);
    for(let i=0;i<flight;i++){
      const q=t*1.6+u.id+tau*i/flight;
      const x=Math.cos(q)*25*spread,y=Math.sin(q)*19*spread-9;
      if(v.solid){
        g.save();D.forces.local(v,g,x,y);D.forces.draw(g,'scout',v.col[u.s],0,-5,.68,u.ta+(v.land?Math.PI/2:0),0,v.tilt);g.restore();
      }else drone(g,x,y,u.ta,c,t);
    }
    if(kit.includes('rover')||kit.includes('mech')||kit.includes('lift')){
      const k=kit.includes('lift')?'air':kit.includes('mech')?'arm':'rec',s=v.col[u.s];
      if(v.solid){
        g.save();D.forces.local(v,g,-15,12);
        const angle=a+(v.land?Math.PI/2:0);
        D.forces.draw(g,k,s,0,0,.67,angle,k==='air'?t*24:angle,v.tilt);g.restore();
      }else{g.save();g.translate(-15,12);g.rotate(a);g.drawImage(D.sprite(k,...s),-14,-14,28,28);
      if(k==='air'){g.rotate(t*25);g.drawImage(D.sprite('rotor','#000000','#000000'),-17,-17,34,34)}
      g.restore()}
    }
    if(kit.includes('ew')||kit.includes('beam')||kit.includes('dome')){
      const f=t%1;g.strokeStyle='rgba(127,245,255,'+(.7-f*.64)+')';g.lineWidth=1.6;
      g.beginPath();g.arc(0,0,19+f*20,0,tau);g.stroke();
    }
    if(kit.includes('veil')&&!v.solid){
      g.save();g.rotate(u.ta);g.fillStyle='#13283e';g.beginPath();g.moveTo(28,0);g.lineTo(-14,-20);g.lineTo(-6,0);g.lineTo(-14,20);g.closePath();g.fill();line(g,4,0,16,0,'#64efff',2);g.restore();
    }
    g.font='bold 12px sans-serif';g.textAlign='center';g.textBaseline='middle';
    disc(g,13,12,8,'#071422');g.fillStyle='#b5faff';g.fillText(D.systems[kit[0]].symbol,13,12);
  }
  g.restore();
};
D.trail=(g,p,x,y)=>{
  if(!p.arc&&!p.bomb)return;
  const c=p.weapon?D.ARSENAL[p.weapon].color:p.u?.modules.includes('arc')?'#a5faff':'#ffe2af';
  const a=Math.atan2(p.ty-p.y,p.tx-p.x),d=Math.min(60,Math.hypot(x-p.x,y-p.y));
  for(let j=0;j<(D.display.reduced?1:6);j++){
    g.globalAlpha=(6-j)/7;
    line(g,x-Math.cos(a)*d*j/6,y-Math.sin(a)*d*j/6,x-Math.cos(a)*d*(j+1)/6,y-Math.sin(a)*d*(j+1)/6,c,2+j*.48);
  }
  g.globalAlpha=1;
};
D.burst=(g,f,q)=>{
  g.save();g.globalAlpha=1-q;
  if(f.k==='screen'){
    line(g,f.x,f.y,f.tx,f.ty,f.laser?'#87faff':'#fff7bd',3);
    disc(g,f.tx,f.ty,3+18*q,'#a0faff');
  }else{
    const r=f.r*(.3+q);
    g.strokeStyle='#ffdb9c';g.lineWidth=2;g.beginPath();g.arc(f.x,f.y,r,0,tau);g.stroke();
    for(let i=0;i<10;i++){
      const a=i*2.4+f.x,d=r*(.9+.4*Math.sin(i*6));
      line(g,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,f.x+Math.cos(a)*(d+6),f.y+Math.sin(a)*(d+6),'#fff5bf',1.5);
    }
  }
  g.restore();
};
})(globalThis.D);
