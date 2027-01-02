/* ==== night2030.js ==== Light and color (2030): the look of every hour, a dark night with a real moon, flares that swing their
   shadows over the field, blasts that light the walls around them, blinking aircraft, lamps in wet streets, lightning, and an
   eye that gets used to the dark. Reads the battle, never changes it. Shader text and hooks: night2030.glsl, night2030.py. */
(function(D){'use strict';
const G3=D.G3,L3=D.L3,K=D.K3,C=D.clamp,TAU=Math.PI*2,hyp=Math.hypot,mix=D.lerp,R=Math.random,nil=()=>{};
/* what the other views may call while they draw. Without a graphics card nothing happens */
const N3=D.N3={glow:nil,beam:nil,light:nil,nav:nil,flash:nil,hour:nil,veil:nil,pools:nil,draw:nil,fall:nil};
const Sc=D.Scene3;if(!G3||!L3||!Sc)return;
const P=Sc.prototype,M=L3.MOOD,still=S=>D.display.reduced||S.v?.still;
/* ================= the look of the hour ================= */
/* gr: color, contrast, dark corners, bloom. g: what shadows lean to (sh) and lights lean to (hi, from brightness mid up), black point,
   vibrance, how much hue a bright light keeps, how strictly grass is kept from turning neon, and how bright the hour is to the eye */
const look=(gr,sh,hi,o)=>{gr.g={sh,hi,bp:.003,mid:.30,vib:.30,hue:.38,guard:.85,eye:.2,...o};return gr},hour=(k,o)=>Object.assign(M[k],{lift:[0,0,0],gain:[1,1,1]},o);
hour('morning',{sc:[2.95,2.22,1.46],sky:[.34,.47,.74],gnd:[.19,.155,.105],cl:.75,ex:1.02,gr:look([1.02,.20,.34,.20],[.90,.98,1.13],[1.07,1.0,.92])});
hour('noon',{sc:[3.0,2.72,2.30],sky:[.37,.51,.80],gnd:[.20,.175,.13],cl:.80,ex:.88,gr:look([1.0,.22,.30,.16],[.93,.99,1.10],[1.03,1.005,.965])});
hour('golden',{sun:[-.80,.36,-.36],sc:[3.5,2.08,1.04],sky:[.31,.41,.70],gnd:[.20,.15,.10],cl:.62,ex:1.06,gr:look([1.03,.22,.36,.26],[.84,.94,1.20],[1.10,1.0,.86])});
hour('overcast',{sc:[1.34,1.32,1.30],sky:[.62,.70,.83],gnd:[.27,.25,.225],ex:1.02,gr:look([1.04,.28,.38,.14],[.92,.99,1.09],[1.02,1.0,.97],{vib:.38})});
hour('rain',{sc:[.74,.80,.90],sky:[.42,.51,.66],gnd:[.19,.195,.20],fog:[.30,.36,.43],ex:1.08,gr:look([1.02,.34,.46,.24],[.85,.99,1.15],[1.04,1.0,.95],{vib:.42,bp:.004})});
hour('snow',{sc:[1.34,1.22,1.08],sky:[.40,.51,.76],gnd:[.30,.34,.42],ex:.76,gr:look([1.04,.30,.32,.14],[.90,.98,1.12],[1.03,1.0,.96],{vib:.34,mid:.5})});
hour('fog',{sc:[1.10,1.02,.90],sky:[.58,.64,.70],gnd:[.30,.29,.275],ex:.94,gr:look([1.0,.26,.34,.16],[.92,.99,1.07],[1.04,1.0,.95],{vib:.40})});
hour('dust',{sc:[2.45,1.46,.74],sky:[.46,.38,.31],gnd:[.27,.19,.12],ex:.96,gr:look([.93,.27,.44,.20],[.95,.95,1.06],[1.07,1.0,.90],{vib:.22})});
/* the moon stands low behind the enemy: long shadows toward you, and an edge of light on everything that stands up */
hour('night',{sun:[-.60,.52,-.60],sc:[.205,.310,.560],sky:[.016,.028,.064],gnd:[.005,.007,.012],fog:[.007,.012,.028],den:.00055,hz:[.012,.022,.050],hg:.02,cl:.9,ex:2.0,gr:look([1.0,.18,.42,.46],[.88,.98,1.14],[1.05,1.0,.94],{bp:.0012,mid:.25,vib:.34,hue:.58,eye:.02}),night:1});
N3.MOOD=M;N3.PLAIN=look([],[1,1,1],[1,1,1],{bp:0,vib:0});
/* ================= what belongs to the current graphics context ================= */
/* the numbers of the second block: flare matrix 0, flares 16 and 28, near lights 40 and 64, then uNa 88, uNb 92, uNc 96, generators 100 */
const SIZE=112,DEF=new Float32Array(SIZE);DEF.set([0,0,0,0,1,.5,1.6,0],88);
/* points of light, cones of light, and what both leave on wet ground. One draw call for all of them */
const VS_SPARK=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;out vec2 vU;out vec3 vW;flat out vec4 vC;flat out float vB;uniform vec4 uSp;uniform vec3 uR,uU;
/* iA place, size.  iB where a cone ends, how wide it is there. For a point, x tells how hot its middle is.  iC color, kind: 0 point, 1 point with rays, 2 cone, 3 image in wet ground.  uSp smallest size at distance one */
void main(){vec3 p=iA.xyz;vU=aP;vC=iC;vB=iB.x;if(iC.w<1.5){vec3 v=uCam.xyz-p;float d=length(v),s=max(iA.w,d*uSp.x);p+=v/d*min(s*.6,d*.1)+(uR*aP.x+uU*aP.y)*s;}
 else if(iC.w<2.5){vec3 d=iB.xyz-p,s=cross(d,uCam.xyz-(p+d*.5));s*=inversesqrt(max(dot(s,s),1e-6));float t=aP.y*.5+.5;p+=d*t+s*aP.x*mix(iA.w,iB.w,t);}
 else{vec2 e=normalize(uCam.xz-p.xz+1e-4);p.xz+=vec2(-e.y,e.x)*aP.x*iA.w+e*aP.y*iB.w;}
 vW=p;gl_Position=uVP*vec4(p,1.);}`;
const FS_SPARK=`in vec2 vU;in vec3 vW;flat in vec4 vC;flat in float vB;layout(location=0)out vec4 o;uniform vec4 uSp;uniform sampler2D uHt,uKind,uPaint;
void main(){float a,k=vC.w;
 if(k<1.5){float r=length(vU);if(r>1.)discard;float h=1.-r;a=4.2*vB*smoothstep(.19,.05,r)+.62*h*h*h*h*h+.10*h*h;if(k>.5){vec2 q=abs(vU);a+=h*h*1.5*(max(0.,1.-q.y*(12.+40.*q.x))+max(0.,1.-q.x*(12.+40.*q.y)));}}
 else if(k<2.5){float t=vU.y*.5+.5,x=1.-vU.x*vU.x;a=x*x*(1.-t)*(.10+.90/(1.+9.*t*t))*smoothstep(0.,.03,t);}
 else{/* paved ground or open water, broken up by ripples */vec2 pu=(vW.xz-uPR.xy)*uPR.zw;vec4 g=texture(uKind,pu);float w=texture(uHt,(vW.xz-uHR.xy)*uHR.zw).r<-2.6?1.5:(g.r+g.b*.6)*texture(uPaint,pu).a*uSp.y;if(w<.02)discard;
  float y=abs(vU.y),x=vU.x*(1.+y);a=w*exp(-x*x*7.)*(1.-y)*(1.-y)*(.5+.5*sin(vW.z*2.1+sin(vW.x*1.9+uCam.w*.7)*2.)*sin(vW.x*1.7-vW.z*1.3));}
 vec3 c=vC.rgb*a;
#ifdef LDR
 c*=uX0.x;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
#endif
 o=vec4(c,0.);}`;
/* the eye: how bright the picture is on average, and how wide the pupil opens for that. It closes fast and opens slowly */
const FS_EYE=`uniform sampler2D uTex;uniform highp sampler2D uEye;uniform vec4 uEk;in vec2 vU;layout(location=0)out vec4 o;
void main(){float s=0.;for(int j=0;j<6;j++)for(int i=0;i<6;i++)s+=log(texture(uTex,(vec2(i,j)+.5)/6.).a+.0015);float w=clamp(pow(uEk.z/exp(s/36.),.34),uEk.w,1.03),p=texelFetch(uEye,ivec2(0),0).r;o=vec4(vec3(mix(p,w,w<p?uEk.x:uEk.y)),1.);}`;
let own=null;
/* afterwards unit 15, which nobody reads, is the active one: whoever makes a texture next must not push ours out */
const unit=(i,t)=>{const gl=G3.gl;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.activeTexture(gl.TEXTURE15)};
function mine(){const gl=G3.gl;if(own&&own.gl===gl)return own;const ldr=G3.hdr?'':'\n#define LDR\n';/* on a line of its own, or it does not count */own={gl,ubo:gl.createBuffer(),wide:false,veil:null,spark:null,sp:G3.prog(VS_SPARK,ldr+FS_SPARK),ep:G3.hdr?G3.prog(G3.VS_FULL,FS_EYE):null};
  gl.useProgram(own.sp.p);for(const[k,i]of[['uHt',8],['uKind',6],['uPaint',5]])if(own.sp.u[k])gl.uniform1i(own.sp.u[k],i);own.spark=new G3.Flock(12,['f','f','f']);
  gl.bindBuffer(gl.UNIFORM_BUFFER,own.ubo);gl.bufferData(gl.UNIFORM_BUFFER,DEF.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,1,own.ubo);
  /* something to sample while no flare burns, and two dots that remember the exposure */own.none=depth(1);own.eye=G3.hdr?[dot1(),dot1()]:null;
  /* a phone with a wide color screen gets to use it */try{if(G3.hdr&&'drawingBufferColorSpace'in gl&&matchMedia('(color-gamut: p3)').matches){gl.drawingBufferColorSpace='display-p3';own.wide=gl.drawingBufferColorSpace==='display-p3'}}catch(e){}
  unit(14,own.none.t);return own}
function depth(s){const gl=G3.gl,t=gl.createTexture();gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE15);return{t,fb,s}}
function dot1(){const o=G3.target(1,1),gl=G3.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.viewport(0,0,1,1);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return o}
const begin=G3.begin;G3.begin=function(F){const o=mine(),gl=G3.gl;begin.call(this,F);gl.bindBuffer(gl.UNIFORM_BUFFER,o.ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,F.nt||DEF)};
let veiled=null;/* the flare's shadow picture of this frame */
const bindAll=G3.bindAll;G3.bindAll=function(T){bindAll.call(this,T);unit(14,(veiled||mine().none).t)};
/* ================= the last step: color ================= */
let now=null,step=1/30,snap=0;const fin=G3.finish;G3.finish=function(g){now=g;fin.call(this,g);now=null;/* portraits are drawn between two pictures and expect a shadow here */unit(14,mine().none.t);veiled=null};
const more=G3.lastMore;G3.lastMore=function(u,Q){const gl=G3.gl,o=mine(),g=now?.gr?.g||N3.PLAIN.g;
  if(o.ep&&Q.bl?.[4]){const[a,b]=o.eye;gl.useProgram(o.ep.p);gl.bindFramebuffer(gl.FRAMEBUFFER,b.fb);gl.viewport(0,0,1,1);unit(10,Q.bl[4].t);unit(14,a.t);gl.uniform4f(o.ep.u.uEk,snap>0?1:1-Math.exp(-step*5),snap>0?1:1-Math.exp(-step*1.1),g.eye,.60);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);o.eye=[b,a];gl.useProgram(G3.P.last.p)}
  more.call(this,u,Q);if(o.eye)unit(14,o.eye[0].t);
  if(u.uGa){gl.uniform4f(u.uGa,...g.sh,g.bp);gl.uniform4f(u.uGb,...g.hi,g.mid);gl.uniform4f(u.uGc,g.vib,g.hue,o.wide?1:0,g.guard)}};
/* ================= what a scene remembers ================= */
const state=S=>S.n3||(S.n3={nt:new Float32Array(DEF),L:new Float32Array(64*8),src:[],nL:0,G:new Float32Array(200*8),nG:0,fl:[],lamps:null,bolt:null,next:3+R()*5,veilOf:0,T:0});
const ready=()=>G3.ok();
/* ================= what anybody may light ================= */
/* a mirrored point of light lies between the light and the eye, where the ray bounces off the ground */
function image(S,x,y,z,c,k,size){const n=S.n3,e=S.cam?.e;if(!e||!(n.damp>0))return;const wt=S.b.terra?.wet?S.b.terra.wet(x,z):-99,w=wt>-3,g=w?-2.2:S.at(x,z),h=y-g;if(h<.5||h>(w?150:44))return;const t=(e[1]-g)/(e[1]-g+h),X=e[0]+(x-e[0])*t,Z=e[2]+(z-e[2])*t,a=k*(w?1:n.damp)*C(1.25-h/(w?160:50),.1,1);
  own.spark.put(X,(w?-2.2:S.at(X,Z))+.35,Z,C(size*.34,.8,3.6),0,0,0,C(size*1.5+h*.35,4,20),c[0]*a,c[1]*a,c[2]*a,3)}
N3.glow=function(S,x,y,z,c,size=5,rays=0){if(!ready())return;mine();state(S);own.spark.put(x,y,z,size,1,0,0,0,c[0],c[1],c[2],rays?1:0);if(S.mood?.night)image(S,x,y,z,c,1.5,size)};
/* light on the ground only */
const pool=(S,x,z,r,c,i,core=0)=>{const n=state(S);if(n.nG>=200)return;const o=n.nG++*8,G=n.G;G[o]=x;G[o+1]=z;G[o+2]=r;G[o+3]=core;G[o+4]=c[0];G[o+5]=c[1];G[o+6]=c[2];G[o+7]=i};N3.pool=(S,...a)=>{if(ready())pool(S,...a)};
N3.beam=function(S,x,y,z,tx,ty,tz,r0,r1,c,i=1){if(!ready())return;mine();const k=i*(S.b?.c?.storm||S.b?.sky==='rain'?.42:.26)*(S.mood?.night?1:.35);own.spark.put(x,y,z,r0,tx,ty,tz,r1,c[0]*k,c[1]*k,c[2]*k,2);if(i>0)pool(S,tx,tz,r1*1.7,c,i*.9,2)};
N3.light=function(S,x,y,z,r,c,i=1){if(!ready())return;const n=state(S);if(n.nL>=40)return;const o=n.nL*8,L=n.L;L[o]=x;L[o+1]=y;L[o+2]=z;L[o+3]=r;L[o+4]=c[0]*i;L[o+5]=c[1]*i;L[o+6]=c[2]*i;n.src[n.nL++]=null};
N3.flash=function(S,x,y,z,r,c,i=1,T=.4){if(!ready())return;const f=state(S).fl;if(f.length>24)f.shift();f.push({x,y,z,r,c,i,t:0,T})};
/* ================= lights every aircraft carries ================= */
/* red on the left, green on the right, white at the tail, a red beacon that swells once a second and a white strobe that fires twice */
const RED=[1,.06,.03],GRN=[.04,1,.28],WHT=[1,1,1],c3=[0,0,0],tint=(c,k)=>{c3[0]=c[0]*k;c3[1]=c[1]*k;c3[2]=c[2]*k;return c3};
const pulse=(t,sd,S)=>{const q=(t+sd*3.7)%1.05,b=still(S)?.5:Math.max(0,Math.sin(Math.min(1,q/.42)*Math.PI)),s=(t*.97+sd*5.3)%1.25,f=still(S)?0:s<.05||s>.13&&s<.18?1:0;return[b*b,f]};
N3.nav=function(S,x,y,z,a,p,r,s=1,span=28,len=36,sd=0){if(!ready())return;const night=S.mood?.night?1:S.b?.sky==='fog'||S.b?.sky==='rain'||S.b?.sky==='dust'?.55:.30,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r),W=span*.5*s,L=len*.5*s,k=night;
  /* the same turn as Crowd.add: x ahead, y up, z to the right */const zx=(ca*sp*sr-sa*cr),zy=-cp*sr,zz=(sa*sp*sr+ca*cr),yx=(-ca*sp*cr-sa*sr),yy=cp*cr,yz=(-sa*sp*cr+ca*sr),z1=C(2.9*s,1.8,5),[b,f]=pulse(S.time,sd,S);
  N3.glow(S,x-zx*W,y-zy*W,z-zz*W,tint(RED,1.5*k),z1*1.5);N3.glow(S,x+zx*W,y+zy*W,z+zz*W,tint(GRN,1.3*k),z1*1.5);N3.glow(S,x-ca*cp*L,y-sp*L+.6*s,z-sa*cp*L,tint(WHT,.8*k),z1*1.15);
  const u=2.6*s,bx=x+yx*u,by=y+yy*u,bz=z+yz*u;if(b>.02){N3.glow(S,bx,by,bz,tint(RED,2.6*b*k),z1*(1.5+1.1*b));if(S.mood?.night&&!S.low)N3.light(S,bx,by+3*s,bz,30*s,RED,1.3*b)}
  if(f){N3.glow(S,x-ca*L*.55+yx*u,y+yy*u*1.2,z-sa*L*.55+yz*u,tint(WHT,5*k),z1*3.2,1);if(S.mood?.night&&!S.low){const g=y-S.at(x,z);if(g<70)N3.light(S,x,y+5*s,z,46*s+g*.6,WHT,1.5)}}};
/* small things only blink */
const blink=(S,x,y,z,s,c,sd)=>{const night=S.mood.night?1:.3,[b,f]=pulse(S.time*1.3,sd,S);N3.glow(S,x,y+1.5*s,z,tint(c,1.1*night),2.6*s+1);if(f)N3.glow(S,x-1*s,y+2*s,z,tint(WHT,3.4*night),5.4*s,0)};
const plane=P.plane;P.plane=function(r,dt,tc,hurt){plane.call(this,r,dt,tc,hurt);const u=r.u,s=this.big;if(r.Y===undefined)return;
  if(u.t==='swarm'||u.t==='scout')return;const dark=this.mood.night;
  if(u.flight){N3.nav(this,r.X,r.Y+.5*s,r.Z,r.H,r.p,r.r,s,28,36,r.seed);if(dark)burner(this,r.X,r.Y,r.Z,r.H,17*s,s);return}
  if(r.vt==='jet'){N3.nav(this,r.X,r.Y+.6,r.Z,r.H,r.p,r.r,.72*s,54,26,r.seed);return}
  N3.nav(this,r.X,r.Y+5*s,r.Z,r.H,r.p,r.r,s,u.t==='helo'?12:18.8,u.t==='helo'?47:52,r.seed);
  /* a searchlight hangs under the nose and follows what the crew is looking at */
  if(dark&&!(u.offline>this.b.t)&&!this.low){const c=Math.cos(r.H),q=Math.sin(r.H),t=this.time*.6+r.seed*9,g=u.tg&&u.tg.hp>0&&!(u.tg.ls<0)?u.tg:null,d=g?0:38+8*Math.sin(t),w=g?0:11*Math.sin(t*.7);let X=r.X+c*d-q*w,Z=r.Z+q*d+c*w;if(g){const gx=g.x-r.X,gz=g.y-r.Z,l=hyp(gx,gz)||1,m=Math.min(l,105);X=r.X+gx/l*m;Z=r.Z+gz/l*m}
   r.sx=r.sx===undefined?X:r.sx+(X-r.sx)*(1-Math.exp(-dt*3));r.sz=r.sz===undefined?Z:r.sz+(Z-r.sz)*(1-Math.exp(-dt*3));N3.beam(this,r.X+c*11*s,r.Y+3*s,r.Z+q*11*s,r.sx,this.at(r.sx,r.sz),r.sz,.9,17,SEEK,.95)}};
const SEEK=[.80,.91,1],FIRE=[1,.56,.22];
/* an engine's fire, and what it does to the roofs below */
const burner=(S,x,y,z,a,l,s)=>{const X=x-Math.cos(a)*l,Z=z-Math.sin(a)*l;N3.glow(S,X,y,Z,tint(FIRE,1.5),6*s);const g=y-S.at(x,z);if(g<130)N3.light(S,X,y-g*.35,Z,70*s+g*.5,FIRE,.8)};
const drone=P.drone;P.drone=function(V,x,y,z,a,r,tc,w,s){drone.call(this,V,x,y,z,a,r,tc,w,s);blink(this,x-Math.cos(a)*3.4*s,y,z-Math.sin(a)*3.4*s,s,r.u.s?RED:GRN,(r.seed+x*.013+z*.007)%1)};
const flights=P.flights;P.flights=function(dt){flights.call(this,dt);for(const f of this.air){if(f.crash||!(f.t>0)||f.t>f.T||f.x0===undefined)continue;const d=f.sp*f.t,x=f.x0+Math.cos(f.A)*d,z=f.z0+Math.sin(f.A)*d,big=f.k==='bomber';N3.nav(this,x,f.y+(big?1:.6),z,f.A,0,Math.sin(f.t*2)*.12,big?1.5:1.35,big?54:28,big?28:36,.3);if(this.mood.night)burner(this,x,f.y,z,f.A,big?16:23,big?1.7:1.5)}};
/* ================= rockets and shells on their way ================= */
const projectiles=P.projectiles;P.projectiles=function(dt,al){projectiles.call(this,dt,al);if(!this.mood.night&&this.low)return;const b=this.b,dark=this.mood.night?1:.45;let n=0;for(const p of b.proj){if(p.ly===undefined||++n>26)continue;const q=C(1-(p.t-(b.phase==='fight'?al/30:0))/p.T,0,1),x=mix(p.x,p.tx,q),z=mix(p.y,p.ty,q),a=Math.atan2(p.ty-p.y,p.tx-p.x);
   if(p.weapon||p.rk){const k=p.weapon?1.7:1;N3.glow(this,x-Math.cos(a)*6*k,p.ly,z-Math.sin(a)*6*k,tint(FIRE,2.1*dark),6.5*k);if(this.mood.night)N3.light(this,x,p.ly,z,58*k,FIRE,1.5)}
   else if(p.arc||p.bomb)N3.glow(this,x,p.ly,z,tint(FIRE,.7*dark),3)}};
/* ================= flares ================= */
/* The star swings under its parachute, so every shadow on the ground swings with it. Everybody who draws it asks here */
const star=D.flareAt;if(star)D.flareAt=f=>{const p=star(f);if(D.display.reduced)return p;const t=f.t*1.25+(f.id||0)*2.1,w=7*C(f.t,0,1);p.x+=Math.sin(t)*w;p.z+=Math.cos(t*.83)*w*.8;p.y+=Math.sin(t*1.7)*1.2;return p};
const OWN=[1,.79,.46],FOE=[1,.335,.10],seen=new WeakMap();
/* how strongly it burns right now */
const burn=(f,S)=>{if(!(f.t>0))return 0;const k=C(f.t/.5,0,1)*C((f.T-f.t)/.9,0,1),n=still(S)?1:1+.05*Math.sin(f.t*21+f.id)+.045*Math.sin(f.t*33.7)+.05*(R()-.5);return k*k*(3-2*k)*n};
function flares(S,n,a){const L=S.b.flares,best=n.best||(n.best=[]);best.length=0;if(!L||!L.length||!D.flareAt)return 0;const c=S.cam;
  for(const f of L){const k=burn(f,S);if(k<=.002)continue;const p=D.flareAt(f),d=hyp(f.x-c.x,f.y-c.y)*Math.sqrt(c.zz||1);seen.set(f,{k,x:p.x,y:p.y,z:p.z,w:k*(f.id===n.veilOf?1.5:1)/(1+(d/260)**2)});best.push(f)}
  best.sort((p,q)=>seen.get(q).w-seen.get(p).w);if(best.length>3)best.length=3;
  best.forEach((f,i)=>{const q=seen.get(f),c=f.s?FOE:OWN,g=S.at(C(q.x,-190,700),C(q.z,-290,890)),y=g+44+Math.max(0,q.y-g-44)*.55,H=y-g,far=f.r*2.3,w=Math.max(.2,1-H*H/(far*far)),I=q.k*(S.mood.night?1.15:.5)*(1+H*H/6400)/(w*w)*(f.s?1.1:1);
   a.set([q.x,y,q.z,1/(far*far)],16+i*4);a.set([c[0]*I,c[1]*I,c[2]*I,1/6400],28+i*4);
   /* the star itself */if(!S.low||i<2){const s=q.k*(still(S)?1:1+.12*(R()-.5));own.spark.put(q.x,q.y,q.z,15,1,0,0,0,c[0]*6*s+s,c[1]*6*s+s,c[2]*6*s+s,1);own.spark.put(q.x,q.y,q.z,74,0,0,0,0,c[0]*.8*s,c[1]*.8*s,c[2]*.8*s,0)}});
  return best.length}
/* Everything near the first flare, seen from the flare. Only what stands close is drawn, copied out once and kept while it lasts */
N3.veil=function(S){const n=S.n3,f=n?.best?.[0];if(!f||S.low||!(n.nt[89]>0)||!n.M)return;const o=mine(),P3=G3.P,gl=G3.gl,size=S.lite?512:S.res<.8?768:1024;if(!o.veil)o.veil=depth(size);
  const q=seen.get(f),rad=f.r*1.45;if(n.veilOf!==f.id||!n.near||n.fresh||hyp(q.x-n.nx,q.z-n.nz)>16){n.fresh=0;n.nx=q.x;n.nz=q.z;n.near=n.near||[new G3.Crowd(0),new G3.Crowd(0)];[S.st.solid,S.st.leaf].forEach((from,i)=>{const to=n.near[i];to.clear();for(const l of from.L.values()){if(!l.n)continue;const A=l.a;let t=null;for(let k=0;k<l.n;k++){const h=k*17,dx=A[h+3]-q.x,dz=A[h+11]-q.z;if(dx*dx+dz*dz>(rad+40)*(rad+40)||A[h+7]<-300)continue;t=t||to.list(l.m);const j=t.n++*17;for(let m=0;m<17;m++)t.a[j+m]=A[h+m]}}to.dirty=true})}
  n.veilOf=f.id;if(!n.redraw){veiled=o.veil;return}
  unit(14,null);const keep=G3.X.sh1;G3.X.sh1=o.veil;G3.shadow(1,size,n.M,use=>{use(P3.sRigid);n.near[0].draw();S.dyn.draw();if(S.halls){S.halls(0);S.halls(1)}if(S.b.terra.rock?.length){use(P3.sLand);gl.bindVertexArray(S.land.va[0]);gl.drawElements(gl.TRIANGLES,S.land.n,gl.UNSIGNED_INT,0);gl.bindVertexArray(null)}use(P3.sCard);n.near[1].draw();use(P3.sMan);S.men.draw()});G3.X.sh1=keep;veiled=o.veil};
/* from the star straight down, wide enough for its circle */
function lens(n,x,y,z,g,rad){const H=y-g,k=rad/H,N=3,far=H+14,V=G3.view([1,0,0],[0,0,-1],[0,-1,0],[x,y,z]);n.M=G3.mul(G3.frustum(-k*N,k*N,-k*N,k*N,N,far),V,n.M||undefined)}
/* ================= flashes and fires close by ================= */
const view=(S,x,y,z,r)=>{const p=S.P3(x,y,z),q=r*p[2],v=S.v;return p[0]>-q&&p[0]<v.w+q&&p[1]>-q&&p[1]<v.h+q};
function near(S,n,a,night){const max=S.low?0:S.lite?2:D.display.quality==='High'?6:S.res<.8?3:4;if(!max||!S.cam.vp)return 0;const L=n.L,fx=S.fx,b=S.b,T=S.time;let k=n.nL;
  const add=(x,y,z,r,c0,c1,c2,s)=>{if(k>=64)return;const o=k*8;L[o]=x;L[o+1]=y;L[o+2]=z;L[o+3]=r;L[o+4]=c0;L[o+5]=c1;L[o+6]=c2;n.src[k++]=s},day=night?1:.55;
  for(const l of fx.lights){l.in=0;if(!(l.t>=0))continue;const i=l.i*(l.T?1-l.t/l.T:1)*(night?1.5:.9);if(i*l.r<26)continue;add(l.x,S.at(l.x,l.z)+C(l.r*.10,5,24),l.z,l.r*1.15,l.c[0]*i,l.c[1]*i,l.c[2]*i,l)}
  for(const f of n.fl){const q=1-f.t/f.T,i=f.i*q*q*day*1.5;add(f.x,f.y,f.z,f.r,f.c[0]*i,f.c[1]*i,f.c[2]*i,null)}
  /* fires burn on, and their light flickers softly */const fire=(x,y,z,r,i,sd)=>{const q=i*(still(S)?1:.86+.16*Math.sin(T*8.3+sd*7)+.13*Math.sin(T*13.7+sd*3))*day;add(x,y,z,r,1.15*q,.47*q,.13*q,null)};
  for(const w of S.wrecks){const e=C(1-w.age/17,0,1);if(e>.05)fire(w.x,w.y+9,w.z,78,1.5*e,w.seed*9)}for(const f of S.fires)fire(f.x,f.y+4,f.z,40+f.r*3,.95*C(f.t/3,0,1),f.x);for(const f of b.fires||[])fire(f.x,S.at(f.x,f.y)+8,f.y,f.r*2.6,1.3,f.x);
  /* the few that matter most: strong, wide, and on the screen */const S2=n.S2||(n.S2=new Float32Array(64));for(let i=0;i<k;i++){const o=i*8;S2[i]=view(S,L[o],L[o+1],L[o+2],L[o+3])?(L[o+4]*.35+L[o+5]*.5+L[o+6]*.15)*Math.pow(L[o+3],1.2):0}
  let m=0;while(m<max){let j=-1,v=.6;for(let i=0;i<k;i++)if(S2[i]>v){v=S2[i];j=i}if(j<0)break;S2[j]=0;const o=j*8,r=L[o+3],c=r*.24;a[40+m*4]=L[o];a[41+m*4]=L[o+1];a[42+m*4]=L[o+2];a[43+m*4]=1/(r*r);a[64+m*4]=L[o+4];a[65+m*4]=L[o+5];a[66+m*4]=L[o+6];a[67+m*4]=1/(c*c);if(n.src[j])n.src[j].in=1;m++}
  return m}
/* ================= lamps, headlights, tracers: what lies on the ground ================= */
const SODIUM=[1,.56,.21],COOL=[.78,.90,1],HOME=[1,.62,.28],BEAM=[1,.90,.70],CAMP=[1,.66,.34];
/* each lamp finds its color, the house it hangs on and the generator that feeds it */
function lamps(S,n){const st=S.st,G=S.b.ms?.gen;n.lamps=st.lamps.map(l=>{const h=Math.abs(Math.sin(l[0]*12.9898+l[1]*78.233)*43758.5453)%1,e=l[4]?null:st.houses.find(e=>Math.abs(e.x-l[0])<1&&Math.abs(e.z-l[1])<1);let g=-1,m=1e9;if(Array.isArray(G))G.forEach((q,i)=>{const d=hyp(q.x-l[0],q.y-l[1]);if(d<m){m=d;g=i}});
   return{x:l[0],z:l[1],r:l[2],i:l[3],h:l[4]||0,c:l[5]||(l[4]?(h<.72?SODIUM:COOL):e?HOME:CAMP),e,g,sd:h,sick:h>.93&&l[4]}});n.from=st.lamps.length}
const HEAD={arm:[14,6.8,7.6],jug:[26,12.6,14],art:[13.6,6.4,5],ifv:[14.8,6.4,5.6],rec:[12.8,5.4,3.9],trk:[14.7,5.6,3.9],sup:[14.3,5.6,3.9],battery:[15.5,5.6,3.9],bomb:[14.7,5.6,3.9]};
N3.pools=function(S){const G=G3,gl=G.gl,n=state(S),fx=S.fx,night=S.mood.night?1:0,b=S.b,c=S.cam;if(!n.lamps||n.from!==S.st.lamps.length)lamps(S,n);
  G.into(S.glow,use=>{gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE);use(G.P.pool);const L=fx.pools,gen=Array.isArray(b.ms?.gen)?b.ms.gen:null;
   if(night){const cone=!S.low&&!S.lite&&c.zz>1.15;
    for(const l of n.lamps){if(l.e?.gone||gen&&l.g>=0&&gen[l.g].st===-1)continue;let k=1;if(l.sick&&!still(S)){const q=(S.time*.7+l.sd*40)%5;k=q<.5?.25+.75*Math.abs(Math.sin(q*40)):1}
     if(l.h){L.put(l.x,l.z+1,l.r*.74,3,l.c[0],l.c[1],l.c[2],l.i*1.75*k);const y=S.at(l.x,l.z);N3.glow(S,l.x,y+l.h,l.z,tint(l.c,.62*k),5.6);if(cone&&view(S,l.x,y,l.z,20)){const q=.085*k*(n.wet?1.8:1);own.spark.put(l.x,y+l.h-.2,l.z,1.1,l.x,y+.2,l.z,9.5,l.c[0]*q,l.c[1]*q,l.c[2]*q,2)}}
     else L.put(l.x,l.z+3,l.r*(l.e?.98:.92),l.e?.8:1.5,l.c[0],l.c[1],l.c[2],l.i*(l.e?.95:1.05))}
    /* headlights: three pools that grow as they reach ahead, and real cones on the machines closest to the eye */let few=S.low?0:S.lite?3:8;
    for(const r of S.units.values()){const u=r.u,H=HEAD[u.t];if(!H||u.hp<=0||u.ls<0||u.boat||r.X===undefined||u.offline>b.t)continue;const k=(S.big||1)*1.02,ca=Math.cos(r.A),sa=Math.sin(r.A),f=H[0]*k;L.put(r.X+ca*(f+13),r.Z+sa*(f+13),17,1,1,.90,.70,.62);L.put(r.X+ca*(f+31),r.Z+sa*(f+31),27,1,1,.90,.70,.50);L.put(r.X+ca*(f+56),r.Z+sa*(f+56),36,1,1,.90,.70,.26);
     if(few>0&&view(S,r.X,r.Y||0,r.Z,40)){few--;const y=(r.Y||0)+H[1]*k,w=H[2]*k;for(const s of[-1,1]){const x=r.X+ca*f-sa*s*w,z=r.Z+sa*f+ca*s*w,X=x+ca*52-sa*s*3,Z=z+sa*52+ca*s*3;N3.glow(S,x,y,z,tint(BEAM,.9),3.6*k);own.spark.put(x,y,z,.8*k,X,S.at(X,Z)+1,Z,9*k,.17,.15,.115,2);N3.glow(S,r.X-ca*(f+2)-sa*s*w,y+.6*k,r.Z-sa*(f+2)+ca*s*w,tint(RED,.55),2.6*k)}}}
    /* a stream of bullets runs over the ground as light */let t=0;for(const p of fx.L)if(p.tex===15&&p.len>1.5&&p.glow===1&&p.t>=0&&p.vx*p.vx+p.vz*p.vz>9e4){if(++t>36)break;L.put(p.x,p.z,15,1,p.c0[0]/255,p.c0[1]/300,p.c0[2]/420,.42)}}
   if(S.low&&b.flares&&D.flareAt)for(const f of b.flares){const k=burn(f,S);if(k<=.002)continue;const p=D.flareAt(f),q=f.s?FOE:OWN;L.put(p.x,p.z,f.r*1.35,1.5,q[0],q[1],q[2],(night?2.1:.7)*k);N3.glow(S,p.x,p.y,p.z,tint(q,5*k),15,1)}
   for(const l of fx.lights)if(l.t>=0){const k=l.T?1-l.t/l.T:1;L.put(l.x,l.z,l.r,1,l.c[0],l.c[1],l.c[2],l.i*k*(night?1.0:.45)*(l.in?.32:1))}
   for(let i=0,A=n.G;i<n.nG;i++){const o=i*8;L.put(A[o],A[o+1],A[o+2],A[o+3],A[o+4],A[o+5],A[o+6],A[o+7]*(night?1:.4))}L.draw()})};
/* ================= storms ================= */
/* far lightning: two or three strokes in a third of a second, the thunder follows */
function storm(S,n,F,dt){if(still(S)||S.b.phase==='deploy'&&!n.bolt)return 0;if(!n.bolt){n.next-=dt;if(n.next<=0){n.next=5+R()*9;const L=[[0,1],[.07+R()*.04,.55]];if(R()<.6)L.push([.2+R()*.12,.9]);n.bolt={t:0,L,far:R(),hit:0}}return 0}
  const q=n.bolt;q.t+=dt;let k=0;for(const[t,i]of q.L)if(q.t>=t)k=Math.max(k,i*Math.exp(-(q.t-t)*13));const wait=.35+q.far*1.9;if(!q.hit&&q.t>wait){q.hit=1;D.din?.play('far',260+(R()-.5)*300,-60,.95-.35*q.far,.62+.2*R());if(q.far<.45)D.din?.play('blast',260,-120,.35,.5)}if(q.t>wait+.2&&k<.01)n.bolt=null;return k}
/* ================= the numbers of one picture ================= */
N3.hour=function(S,F){const o=mine(),n=state(S),a=n.nt,night=S.mood.night?1:0,b=S.b,dt=n.dt||0,wet=b.c?.storm&&night||b.sky==='rain';step=C(n.dr||1/30,0,.1);snap=3-(n.age=(n.age||0)+1);F.nt=a;F.sun[3]=1;n.wet=wet;n.damp=night?wet?1:.16:0;n.T+=dt;
  if(night){F.wind[3]=.58;/* clouds drift over the moon */if(wet){const k=.62;F.sunC[0]*=k;F.sunC[1]*=k;F.sunC[2]*=k;F.sunC[3]=.85;F.wind[2]=1;F.fog[3]*=1.5;F.sky[0]*=1.25;F.sky[1]*=1.25;F.sky[2]*=1.2}}
  const bolt=b.c?.storm?storm(S,n,F,dt):0;if(bolt>0){const k=bolt;F.sunC[0]+=2.1*k;F.sunC[1]+=2.5*k;F.sunC[2]+=3.3*k;F.sky[0]+=.16*k;F.sky[1]+=.20*k;F.sky[2]+=.30*k;F.fog[0]+=.10*k;F.fog[1]+=.13*k;F.fog[2]+=.20*k;F.hz[0]+=.3*k;F.hz[1]+=.36*k;F.hz[2]+=.5*k;F.wind[3]*=1-k}
  if(S.stale)n.fresh=1;const nf=S.low?0:flares(S,n,a),f=n.best?.[0];if(nf&&f){const q=seen.get(f),g=S.at(C(q.x,-190,700),C(q.z,-290,890));/* a phone that is short of time draws its shadows every other picture */n.odd=!n.odd;n.redraw=!((S.lite||S.res<.8)&&n.odd&&n.M&&n.veilOf===f.id);if(n.redraw)lens(n,a[16],a[17],a[18],g-4,f.r*1.45);a.set(n.M,0)}else if(!nf){n.M=null;if(n.near){for(const c of n.near)c.free();n.near=null}n.veilOf=0}
  a[88]=near(S,n,a,night);a[89]=nf;a[90]=nf?1.5/(S.lite?512:S.res<.8?768:1024):0;a[91]=n.damp*(wet?1:1);a[92]=1;a[93]=.55;a[94]=1.7;a[95]=bolt;if(wet)S.dusty=.15;
  const G=b.ms?.gen;for(let i=0;i<3;i++){const q=Array.isArray(G)?G[i]:null,h=100+i*4;a[h+3]=q?1:0;if(q){a[h]=q.x;a[h+1]=q.y;a[h+2]=q.st===-1?0:1}}};
N3.fall=S=>S.n3?.wet?'rain':S.b.sky;
/* lights push themselves into lists while the scene is put together. The lists start empty every picture */
/* over open water the moon stands straight ahead of the eye, whichever way the phone is held: that is where it glitters on the waves */
const AHEAD=[-.27,.54,-.80],ASIDE=[-.80,.54,-.27];
const frame=P.frame;P.frame=function(dt,al,g){if(ready()){if(this.mood.night&&this.b.terra.sea){const m=this.v.land?ASIDE:AHEAD;if(this.mood.sun!==m){this.mood.sun=m;this.F.s0=null;this.stale=true}}
  const n=state(this);mine().spark.n=0;n.nL=n.nG=0;n.dt=g;n.dr=dt;let k=0;for(const f of n.fl){f.t+=g;if(f.t<f.T)n.fl[k++]=f}n.fl.length=k}return frame.call(this,dt,al,g)};
N3.draw=function(S,use){const gl=G3.gl,o=mine();if(!o.spark.n)return;const c=S.cam;use(o.sp);const u=o.sp.u;gl.uniform4f(u.uSp,3.4/c.F,S.n3?.damp||0,0,0);gl.uniform3fv(u.uR,c.r);gl.uniform3fv(u.uU,c.u);gl.disable(gl.CULL_FACE);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);o.spark.draw()};
const free=P.free;P.free=function(){if(ready()&&this.n3?.near)for(const c of this.n3.near)c.free();this.n3=null;return free.call(this)};
})(globalThis.D=globalThis.D||{});
