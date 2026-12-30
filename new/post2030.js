/* ==== post2030.js ==== The last steps of the 2030 battle picture: soft shade where things meet (worked out from the
   depth of the finished scene), and a touch of sharpness. Off on Low and on phones that cannot read depth. */
(function(D){'use strict';
const G3=D.G3;if(!G3)return;
const AO=`precision highp float;uniform highp sampler2D uDep;uniform vec4 uPj,uAk;uniform vec2 uT;in vec2 vU;layout(location=0)out vec4 o;
vec3 pos(vec2 u){float D=uAk.y/(texture(uDep,u).r*2.-1.+uAk.x);return vec3((u*2.-1.+uPj.zw)*D/uPj.xy,-D);}
void main(){/* from the middle of a pixel: on the edge between two the depth would jump back and forth */vec2 m=(floor(vU/uT+.01)+.5)*uT;float z=texture(uDep,m).r;if(z>=.99999){o=vec4(1.);return;}vec3 p=pos(m),r=pos(m+vec2(uT.x,0.))-p,l=p-pos(m-vec2(uT.x,0.)),u=pos(m+vec2(0.,uT.y))-p,d=p-pos(m-vec2(0.,uT.y)),N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
 float D=-p.z,R=clamp(D*.024,9.,26.),s=0.,ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 k=min(R*.5*uPj.xy/D,vec2(.10));
 for(int i=0;i<11;i++){float a=(float(i)+.6)/11.,g=a*16.3+ph;vec2 e=(floor((m+vec2(cos(g),sin(g))*k*a)/uT)+.5)*uT;if(any(greaterThan(abs(e-.5),vec2(.4985))))continue;vec3 v=pos(e)-p;float q=dot(v,v),f=max(1.-q/(R*R),0.);s+=f*f*max(dot(v,N)-.0030*D-.05,0.)/(sqrt(q)+.4);}
 float w=clamp(D/uAk.z,0.,1.)*255.;o=vec4(clamp(1.-s*uAk.w/11.,0.,1.),floor(w)/255.,fract(w),1.);}`;
const BLUR=`precision highp float;uniform sampler2D uAo;uniform vec2 uT;in vec2 vU;layout(location=0)out vec4 o;
void main(){vec4 c=texture(uAo,vU);float z=c.g+c.b/255.,s=c.r*.30,w=.30;for(int i=1;i<4;i++){float g=i==1?.24:i==2?.14:.07;for(int j=-1;j<2;j+=2){vec4 t=texture(uAo,vU+uT*float(i*j)*1.35);float k=g*max(0.,1.-abs(t.g+t.b/255.-z)*260.);s+=t.r*k;w+=k;}}o=vec4(s/w,c.gba);}`;
let own=null;/* what belongs to the current graphics context */
const mine=()=>{const gl=G3.gl;if(!own||own.gl!==gl)own={gl,ok:1,p:null,b:null};return own};
G3.shadeOn=true;G3.post=mine;
/* a depth picture we can read next to the color one */
G3.depthFor=function(R,w,h){R.dt=null;const m=mine(),gl=G3.gl;if(!G3.shadeOn||!m.ok||!G3.hdr)return;const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindFramebuffer(gl.FRAMEBUFFER,R.one.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,null,0);gl.deleteTexture(t);m.ok=0;return}
  R.dt=t;const x=Math.max(2,w>>1),y=Math.max(2,h>>1);R.ao=[G3.target(x,y,gl.RGBA8),G3.target(x,y,gl.RGBA8)];R.fresh=1};
G3.wipeMore=function(R){const gl=G3.gl;if(!gl)return;if(R.dt){gl.deleteTexture(R.dt);R.dt=null}for(const b of R.ao||[]){gl.deleteFramebuffer(b.fb);gl.deleteTexture(b.t)}R.ao=null};
const unit=(i,t)=>{const gl=G3.gl;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
/* runs once the scene is resolved: depth in, shade out */
G3.occlude=function(R,w,h){const gl=G3.gl,m=mine();m.R=R;R.shade=0;if(!R.dt)return;if(R.fresh){R.fresh=0;/* a phone that refuses to copy depth says so here, once */const e=gl.getError();if(e){m.ok=0;R.shade=0;G3.wipeMore(R);return}}
  const P=G3.pm;if(!P||G3.shadeOff)return;if(!m.p){try{m.p=G3.prog(G3.VS_FULL,AO);m.b=G3.prog(G3.VS_FULL,BLUR);for(const q of[m.p,m.b]){gl.useProgram(q.p);if(q.u.uDep)gl.uniform1i(q.u.uDep,13);if(q.u.uAo)gl.uniform1i(q.u.uAo,12)}}catch(e){m.ok=0;return}}
  const[a,b]=R.ao;G3.full();gl.viewport(0,0,a.w,a.h);gl.useProgram(m.p.p);unit(13,R.dt);unit(12,null);gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);gl.uniform4f(m.p.u.uPj,P[0],P[5],P[8],P[9]);gl.uniform4f(m.p.u.uAk,P[10],P[14],G3.far||4000,13);gl.uniform2f(m.p.u.uT,1/w,1/h);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.useProgram(m.b.p);gl.bindFramebuffer(gl.FRAMEBUFFER,b.fb);unit(12,a.t);gl.uniform2f(m.b.u.uT,1/a.w,0);gl.drawArrays(gl.TRIANGLES,0,3);unit(12,null);gl.bindFramebuffer(gl.FRAMEBUFFER,a.fb);unit(12,b.t);gl.uniform2f(m.b.u.uT,0,1/a.h);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);R.shade=1};
/* the final pass asks for its extra pictures */
G3.lastMore=function(u,R){const gl=G3.gl;unit(12,R.shade?R.ao[0].t:null);unit(13,R.shade?R.dt:null);const P=G3.pm;if(u.uFx)gl.uniform4f(u.uFx,R.shade?.92:0,G3.sharp??.34,1/R.w,1/R.h);if(u.uAq)gl.uniform4f(u.uAq,P?P[10]:0,P?P[14]:1,G3.far||4000,0);if(u.uAo)gl.uniform1i(u.uAo,12);if(u.uDep)gl.uniform1i(u.uDep,13)};
})(globalThis.D=globalThis.D||{});
