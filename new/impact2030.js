/* Modern particle effects share the scene's instance buffers, weather, terrain
   and simulation clock. No additional frame loop or changes to battle RNG. */
(function(D){
'use strict';
const F=D.Fx3.prototype,boom=F.boom,random=Math.random;
const range=(lo,hi)=>lo+random()*(hi-lo);
const cheap=s=>s.low||s.lite||s.v.still||D.display.reduced;
F.boom=function(x,z,r,kind='shell',up){
 const s=this.s;
 if(s.v.still||D.display.reduced){
  const y=up??s.at(x,z);
  this.put(x,y+3,z,0,0,0,r*.36,r*.4,.48,[188,118,69,.63],[105,97,83,0],10,0);
  if(up==null&&s.b.terra.wet(x,z)<=-1)this.mark(0,x,z,r,0,.76);
  return
 }
 boom.call(this,x,z,r,kind,up);
 if(cheap(s)||r<14||this.L.length>this.max*.78||this.hot>3.4)return;
 const surface=up==null,wet=surface&&s.b.terra.wet(x,z)>-1;
 const y=up??(wet?-2.4:Math.max(-9,s.at(x,z)));
 const windX=(s.wx||0)*8,windZ=(s.wz||0)*8;
 if(wet){
  // The spray falls back into a drifting cloud of fine mist.
  for(let i=0;i<6;i++){
   const a=i*2.4;
   this.put(x,y+1,z,windX+Math.cos(a)*r,range(6,15),windZ+Math.sin(a)*r,
    r*.23,r*.87,1.7,[208,229,234,.54],[193,213,226,0],i%4,0,{drag:1.5,in:.15,wait:.27,vr:.28})
  }
  return
 }
 const dim=1/(1+this.hot*.52),dust=s.soil;
 this.light(x,z,r*2.1,[1,.33,.09],.86*dim,.67,.12);
 for(let i=0;i<(kind==='grenade'?3:7);i++){
  // Separate lobes rise at different rates. The same offset carries into
  // each soot plume so that the fire does not detach from its smoke.
  const a=i*2.39996+z,u=Math.cos(a),v=Math.sin(a);
  const h=range(.06,.24)*r,k=range(.11,.31)*r,start=range(.04,.19);
  const X=x+u*k,Z=z+v*k;
  this.put(X,y+h,Z,u*r*.44+windX*.3,r*range(.56,1.26),v*r*.44+windZ*.3,
   r*.12,r*range(.28,.53),range(.36,.7),[255,178,82,.83*dim],[143,36,8,0],4+i%4,.79,
   {drag:1.4,vr:range(-1.4,1.4),wait:start,in:.06});
  this.put(X,y+h+r*.14,Z,u*r*.31+windX,r*range(.43,.81),v*r*.31+windZ,
   r*.21,r*range(.65,.95),range(2.3,4.1),[47,42,38,.62],[119,117,112,0],i%4,0,
   {drag:.54,vr:range(-.42,.42),wait:start+.16,in:.12,soft:4});
  if(!surface||kind==='air')continue;
  const dx=x+u*r*.52,dz=z+v*r*.52;
  if(s.b.terra.wet(dx,dz)>-1)continue;
  this.put(dx,s.at(dx,dz)+1,dz,u*r*2.7,range(2,7),v*r*2.7,r*.17,r*.75,1.48,
   [...dust,.46],[...dust,0],10,0,{drag:2.9,soft:2,wait:.06,vr:.3})
 }
};
// At the foot of a wall the rolling ground cloud is delayed until impact.
F.slabImpact=function(x,y,z,dx,dz,speed,dust,wall){
 const s=this.s;
 if(cheap(s)||this.L.length>this.max*.82)return;
 const k=D.clamp(speed/28,.28,1.5);
 const windX=s.wx*5,windZ=s.wz*5;
 for(const side of [-1,1]){
  const flow=range(9,18)*k,spread=side*range(4,10);
  this.put(x,y+.6,z,dx*flow-dz*spread+windX,range(3,9),dz*flow+dx*spread+windZ,
   2.2,range(9,15)*k,range(1.45,2.7),[...dust,.46],[...dust,0],side>0?1:3,0,
   {drag:1.18,vr:side*.45,soft:2,in:.06})
 }
 if(wall&&speed>18)this.chunk(x,y,z,3,range(12,24),0,.73)
};
})(globalThis.D);
