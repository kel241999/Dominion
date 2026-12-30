/* ==== gl3.js ==== The 3D battlefield's graphics core (WebGL2): one shared context, a mesh builder, painted
   surfaces, sun shadows, a light map for fire and lamps, smoke and sparks, and the final picture.
   Knows nothing about battles. field3.js decides what is drawn. */
(function(D){'use strict';
const C=D.clamp,TAU=Math.PI*2,G3=D.G3={};
let gl=null,cv=null,dead=false,hdr=false,maxS=0,aniso=0;
/* ---------- numbers ---------- */
const mul=(a,b,o=new Float32Array(16))=>{for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
/* r right, u up, f forward, e eye */
const view=(r,u,f,e)=>new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e),-dot(u,e),dot(f,e),1]);
const frustum=(l,r,b,t,n,f)=>new Float32Array([2*n/(r-l),0,0,0,0,2*n/(t-b),0,0,(r+l)/(r-l),(t+b)/(t-b),-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0]);
const ortho=(l,r,b,t,n,f)=>new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1]);
Object.assign(G3,{mul,cross,dot,norm,view,frustum,ortho});
/* ---------- the mesh builder: solids that always face outward ---------- */
class MB{
  constructor(){this.v=[];this.i=[];this.T=[1,0,0,0,0,1,0,0,0,0,1,0];this.S=[];this.k=[128,128,128];this.m=0;this.a=0}
  /* color (0xRRGGBB), surface, and an extra byte (glow, bone or sway) */
  set(c,m=0,a=0){this.k=[c>>16&255,c>>8&255,c&255];this.m=m;this.a=a;return this}
  at(x,y,z,f,o={}){this.S.push(this.T);const T=this.T,s=o.s??1,cy=Math.cos(o.ry||0),sy=Math.sin(o.ry||0),cx=Math.cos(o.rx||0),sx=Math.sin(o.rx||0),cz=Math.cos(o.rz||0),sz=Math.sin(o.rz||0),mz=o.mz?-1:1;
    /* Y(heading) * Z(pitch) * X(roll). Heading turns +x toward +z, like the battle's own angles */
    const R=[cy*cz,-cy*sz*cx-sy*sx,cy*sz*sx-sy*cx, sz,cz*cx,-cz*sx, sy*cz,-sy*sz*cx+cy*sx,sy*sz*sx+cy*cx],M=[R[0]*s,R[1]*s,R[2]*s*mz,x,R[3]*s,R[4]*s,R[5]*s*mz,y,R[6]*s,R[7]*s,R[8]*s*mz,z];
    const O=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)O[r*4+c]=T[r*4]*M[c]+T[r*4+1]*M[4+c]+T[r*4+2]*M[8+c]+(c===3?T[r*4+3]:0);this.T=O;f(this);this.T=this.S.pop();return this}
  pt(p){const T=this.T;return[T[0]*p[0]+T[1]*p[1]+T[2]*p[2]+T[3],T[4]*p[0]+T[5]*p[1]+T[6]*p[2]+T[7],T[8]*p[0]+T[9]*p[1]+T[10]*p[2]+T[11]]}
  dir(n){const T=this.T;return norm([T[0]*n[0]+T[1]*n[1]+T[2]*n[2],T[4]*n[0]+T[5]*n[1]+T[6]*n[2],T[8]*n[0]+T[9]*n[1]+T[10]*n[2]])}
  put(p,n,k=this.k,a=this.a){this.v.push([p[0],p[1],p[2],n[0],n[1],n[2],this.m,k[0],k[1],k[2],a]);return this.v.length-1}
  /* a flat face seen from the side away from c */
  face(L,c){const P=L.map(p=>this.pt(p)),q=this.pt(c);let n=[0,0,0];for(let i=1;i<P.length-1;i++){const e=cross([P[i][0]-P[0][0],P[i][1]-P[0][1],P[i][2]-P[0][2]],[P[i+1][0]-P[0][0],P[i+1][1]-P[0][1],P[i+1][2]-P[0][2]]);n=[n[0]+e[0],n[1]+e[1],n[2]+e[2]]}
    if(Math.hypot(n[0],n[1],n[2])<1e-9)return this;n=norm(n);const m=P.reduce((s,p)=>[s[0]+p[0]/P.length,s[1]+p[1]/P.length,s[2]+p[2]/P.length],[0,0,0]);if(dot(n,[m[0]-q[0],m[1]-q[1],m[2]-q[2]])<0){n=[-n[0],-n[1],-n[2]];P.reverse()}
    const j=P.map(p=>this.put(p,n));for(let i=1;i<j.length-1;i++)this.i.push(j[0],j[i],j[i+1]);return this}
  /* corners x0..x1, y0..y1, z0..z1; t shrinks the top (tx, tz) and slides it (dx) */
  box(x0,y0,z0,x1,y1,z1,t){const a=t?.x||0,b=t?.z||0,d=t?.d||0,c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],q=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0+a+d,y1,z0+b],[x1-a+d,y1,z0+b],[x1-a+d,y1,z1-b],[x0+a+d,y1,z1-b]];
    for(const f of[[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])this.face(f.map(i=>q[i]),c);if(t?.b)this.face([0,1,2,3].map(i=>q[i]),c);return this}
  /* centered box */
  bx(x,y,z,l,h,w,t){return this.box(x-l/2,y,z-w/2,x+l/2,y+h,z+w/2,t)}
  /* an outline in x,z standing from y0 to y1, its top scaled by k */
  slab(L,y0,y1,k=1,dx=0,bot){const n=L.length,cx=L.reduce((s,p)=>s+p[0],0)/n,cz=L.reduce((s,p)=>s+p[1],0)/n,c=[cx,(y0+y1)/2,cz],A=L.map(p=>[p[0],y0,p[1]]),B=L.map(p=>[cx+(p[0]-cx)*k+dx,y1,cz+(p[1]-cz)*k]);this.face(B,c);if(bot)this.face(A,c);for(let i=0;i<n;i++){const j=(i+1)%n;this.face([A[i],A[j],B[j],B[i]],c)}return this}
  /* a side profile in x,y pushed out from z0 to z1, k narrows the far edge */
  prof(L,z0,z1,caps=true){const n=L.length,cx=L.reduce((s,p)=>s+p[0],0)/n,cy=L.reduce((s,p)=>s+p[1],0)/n,c=[cx,cy,(z0+z1)/2],A=L.map(p=>[p[0],p[1],z0]),B=L.map(p=>[p[0],p[1],z1]);if(caps){this.face(A,c);this.face(B,c)}for(let i=0;i<n;i++){const j=(i+1)%n;this.face([A[i],A[j],B[j],B[i]],c)}return this}
  /* round things. ax: which way the length runs */
  cyl(ax,x,y,z,r0,r1,l,n=8,caps=3){const P=(r,t,a)=>{const u=Math.cos(a)*r,v=Math.sin(a)*r;return ax==='y'?[x+u,y+t,z+v]:ax==='x'?[x+t,y+u,z+v]:[x+u,y+v,z+t]},N=a=>{const u=Math.cos(a),v=Math.sin(a),s=(r0-r1)/l;return ax==='y'?[u,s,v]:ax==='x'?[s,u,v]:[u,v,s]},b=this.v.length;
    for(let i=0;i<=n;i++){const a=i/n*TAU,nn=this.dir(N(a));this.put(this.pt(P(r0,0,a)),nn);this.put(this.pt(P(r1,l,a)),nn)}
    for(let i=0;i<n;i++)this.ring4(b+i*2,b+i*2+2,b+i*2+3,b+i*2+1);const c=ax==='y'?[x,y+l/2,z]:ax==='x'?[x+l/2,y,z]:[x,y,z+l/2];if(caps&1&&r0>.01)this.face([...Array(n)].map((_,i)=>P(r0,0,i/n*TAU)),c);if(caps&2&&r1>.01)this.face([...Array(n)].map((_,i)=>P(r1,l,i/n*TAU)),c);return this}
  /* two triangles, wound to agree with their own normals */
  ring4(a,b,c,d){const V=this.v,q=(i,j,k)=>{const A=V[i],B=V[j],E=V[k],n=cross([B[0]-A[0],B[1]-A[1],B[2]-A[2]],[E[0]-A[0],E[1]-A[1],E[2]-A[2]]);if(n[0]*(A[3]+B[3]+E[3])+n[1]*(A[4]+B[4]+E[4])+n[2]*(A[5]+B[5]+E[5])<0)this.i.push(i,k,j);else this.i.push(i,j,k)};q(a,b,c);q(a,c,d)}
  /* a profile [r,y] turned around the upright axis */
  turn(L,n=10,x=0,z=0,sx=1,sz=1){for(let j=0;j<L.length-1;j++){const[r0,y0]=L[j],[r1,y1]=L[j+1],b=this.v.length,dy=y1-y0,dr=r0-r1;for(let i=0;i<=n;i++){const a=i/n*TAU,u=Math.cos(a),v=Math.sin(a),nn=this.dir([u*dy/sx,dr,v*dy/sz]);this.put(this.pt([x+u*r0*sx,y0,z+v*r0*sz]),nn);this.put(this.pt([x+u*r1*sx,y1,z+v*r1*sz]),nn)}for(let i=0;i<n;i++)this.ring4(b+i*2,b+i*2+2,b+i*2+3,b+i*2+1)}return this}
  /* f bends the surface: a lumpy ball for rocks and treetops */
  ball(x,y,z,rx,ry=rx,rz=rx,n=8,m=6,f,top){const b=this.v.length,P=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const t=j/m*Math.PI*(top?.5:1),a=(i%n)/n*TAU,u=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)],k=f?f(u):1;P.push([x+u[0]*rx*k,y+u[1]*ry*k,z+u[2]*rz*k]);this.put(this.pt(P[P.length-1]),this.dir([u[0]/rx,u[1]/ry,u[2]/rz]))}
    if(f){/* true normals once it is bent */const V=this.v,w=n+1,ac=Array.from({length:P.length},()=>[0,0,0]);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*w+i,q=a+1,c=a+w+1,d=a+w;for(const[s,t,u]of[[a,q,c],[a,c,d]]){const A=V[b+s],B=V[b+t],E=V[b+u],nn=cross([B[0]-A[0],B[1]-A[1],B[2]-A[2]],[E[0]-A[0],E[1]-A[1],E[2]-A[2]]);for(const k of[s,t,u])for(let h=0;h<3;h++)ac[k][h]+=nn[h]}}
      for(let j=0;j<=m;j++){const a=j*w,z=a+n;for(let h=0;h<3;h++)ac[a][h]=ac[z][h]=ac[a][h]+ac[z][h]}for(let k=0;k<P.length;k++){let nn=norm(ac[k]);const o=V[b+k];if(nn[0]*o[3]+nn[1]*o[4]+nn[2]*o[5]<0)nn=[-nn[0],-nn[1],-nn[2]];if(ac[k][0]||ac[k][1]||ac[k][2]){o[3]=nn[0];o[4]=nn[1];o[5]=nn[2]}}}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i;this.ring4(a,a+1,a+n+2,a+n+1)}return this}
  /* a rod between two points */
  rod(p,q,r=.3,n=5,r1=r){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d),f=norm(d),u=norm(cross(f,Math.abs(f[1])>.9?[1,0,0]:[0,1,0])),w=cross(f,u),b=this.v.length;for(let i=0;i<=n;i++){const a=i/n*TAU,e=[u[0]*Math.cos(a)+w[0]*Math.sin(a),u[1]*Math.cos(a)+w[1]*Math.sin(a),u[2]*Math.cos(a)+w[2]*Math.sin(a)],nn=this.dir(e);this.put(this.pt([p[0]+e[0]*r,p[1]+e[1]*r,p[2]+e[2]*r]),nn);this.put(this.pt([q[0]+e[0]*r1,q[1]+e[1]*r1,q[2]+e[2]*r1]),nn)}for(let i=0;i<n;i++)this.ring4(b+i*2,b+i*2+2,b+i*2+3,b+i*2+1);return this}
  /* a picture card: four corners in order, light taken from n. Drawn from both sides */
  card(p,u,v,n,a=this.a){while(this.v.length%4)this.put([0,0,0],[0,1,0]);const b=this.v.length,nn=this.dir(n);for(const[s,t]of[[-1,0],[1,0],[1,1],[-1,1]])this.put(this.pt([p[0]+u[0]*s+v[0]*t,p[1]+u[1]*s+v[1]*t,p[2]+u[2]*s+v[2]*t]),nn,this.k,a);this.i.push(b,b+1,b+2,b,b+2,b+3);return this}
  /* packed for the card: 12 bytes place, 4 normal and surface, 4 color */
  pack(){const n=this.v.length,B=new ArrayBuffer(n*20),f=new Float32Array(B),s=new Int8Array(B),u=new Uint8Array(B);let R=0;this.v.forEach((v,i)=>{f[i*5]=v[0];f[i*5+1]=v[1];f[i*5+2]=v[2];const o=i*20+12;for(let h=0;h<3;h++)s[o+h]=Math.round(C(v[3+h],-1,1)*127);s[o+3]=v[6];u[o+4]=v[7];u[o+5]=v[8];u[o+6]=v[9];u[o+7]=v[10];R=Math.max(R,Math.hypot(v[0],v[1],v[2]))});return{vb:B,ib:n>65535?new Uint32Array(this.i):new Uint16Array(this.i),n:this.i.length,R}}
}
G3.MB=MB;
/* ---------- shaders ---------- */
const FRAME=`layout(std140)uniform Fr{mat4 uVP,uS0,uS1;vec4 uCam,uSun,uSunC,uSkyC,uGndC,uFogC,uHz,uPR,uGR,uHR,uWind,uX0,uX1,uTm0,uTm1,uCa,uCb,uCc;};\n`;
/* uCam.w time, uSun.w shadow strength, uSunC.w wet, uSkyC.w snow, uGndC.w night, uFogC.w density, uHz.w glow toward the sun
   uPR the painted sheet, uGR the light map, uHR the height sheet: x0, z0, 1/w, 1/h.  uWind dir xz, strength, cloud cover
   uX0 exposure, haze start, sharpness of shadows 0 and 1.  uX1 dust on armor rgb, detail scale.  uTm team colors.  uCa..c camouflage */
const COMMON=`
float h11(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lin(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}`;
const LIT=`
precision highp float;precision highp int;precision highp sampler2DShadow;precision mediump sampler2DArray;
uniform sampler2DArray uAlb,uNrm;uniform sampler2DShadow uSh0,uSh1;uniform sampler2D uGlow;layout(location=0)out vec4 o;
float tap(sampler2DShadow s,vec3 p,float r){float a=h11(gl_FragCoord.xy)*6.2832;vec2 c=vec2(cos(a),sin(a))*r,d=vec2(-c.y,c.x);return(texture(s,p+vec3(c,0))+texture(s,p-vec3(c,0))+texture(s,p+vec3(d*.55,0))+texture(s,p-vec3(d*.55,0)))*.25;}
float shade(vec3 w,vec3 N){if(uSun.w<.01)return 1.;vec3 p=w+N*.9;vec3 a=(uS0*vec4(p,1.)).xyz*.5+.5,b=(uS1*vec4(p,1.)).xyz*.5+.5;float k=1.;
 if(all(lessThan(abs(a.xy-.5),vec2(.497))))k=tap(uSh0,a,uX0.z);if(k>0.&&all(lessThan(abs(b.xy-.5),vec2(.497))))k=min(k,tap(uSh1,b,uX0.w));return mix(1.,k,uSun.w);}
float cloud(vec3 w){if(uWind.w<.01)return 1.;vec2 u=w.xz*.00115+uWind.xy*uCam.w*.0042;float n=texture(uAlb,vec3(u,10.)).a*.6+texture(uAlb,vec3(u*2.3+.37,10.)).a*.4;return mix(1.,smoothstep(.40,.60,n)*.55+.45,uWind.w);}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHz.rgb,uSkyC.rgb*1.5,sqrt(y));return c+uSunC.rgb*pow(max(dot(d,uSun.xyz),0.),64.)*.4*(1.-uGndC.w);}
vec3 haze(vec3 c,vec3 w){vec3 v=w-uCam.xyz;float d=length(v),f=1.-exp(-max(d-uX0.y,0.)*uFogC.w);f*=mix(1.,exp(-max(w.y,0.)*.011),.6);vec3 q=v/d;float s=max(dot(q,uSun.xyz),0.);return mix(c,uFogC.rgb+uSunC.rgb*s*s*s*uHz.w,clamp(f,0.,1.));}
vec3 lamp(vec3 w,vec3 N){vec4 g=texture(uGlow,(w.xz-uGR.xy)*uGR.zw);return g.rgb*g.rgb*9.*(.55+.45*N.y)*exp(-max(w.y,0.)*.016);}
/* base color, normal, roughness, mirror strength, corner shade, light passing through */
vec3 lit(vec3 b,vec3 N,vec3 w,float ro,float sp,float ao,float th){
 vec3 V=normalize(uCam.xyz-w),L=uSun.xyz,H=normalize(V+L);float nl=dot(N,L),k=(nl>-.2||th>0.)?shade(w,N)*cloud(w):0.;
 float wrap=th>0.?max(nl*.62+.38,0.):max(nl,0.);vec3 c=b*uSunC.rgb*wrap*k;if(th>0.)c+=b*vec3(1.05,1.2,.55)*uSunC.rgb*pow(max(dot(-V,L),0.),3.)*th*k;
 vec3 am=mix(uGndC.rgb,uSkyC.rgb,N.y*.5+.5);c+=b*am*ao;c+=b*lamp(w,N);
 float a=ro*ro,nh=max(dot(N,H),0.),q=nh*nh*(a*a-1.)+1.,dd=a*a/(3.1416*q*q),fr=pow(clamp(1.-dot(N,V),0.,1.),5.);c+=uSunC.rgb*max(nl,0.)*k*min(dd*.25,14.)*(sp+(1.-sp)*fr*(1.-ro)*.6);
 if(sp>.05){vec3 r=reflect(-V,N);c+=sky(r)*(sp+(1.-sp)*fr)*(1.-ro)*ao*.8;}return c;}
/* a tiled surface seen along its three axes */
vec4 tri(float l,vec3 p,vec3 n,float s,out vec3 nn){vec3 a=abs(n);vec2 u=a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;vec4 t=texture(uAlb,vec3(u*s,l));vec2 q=texture(uNrm,vec3(u*s,l)).xy*2.-1.;nn=a.y>a.x&&a.y>a.z?vec3(q.x,0.,q.y):a.x>a.z?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.);return t;}
vec3 fin(vec3 c){
#ifdef LDR
 c*=uX0.x;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
#endif
 return c;}`;
/* solids: every copy has its own place, team color, wear and glow */
const VS_RIGID=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iE;layout(location=6)in vec4 iC;layout(location=7)in vec4 iD;
out vec3 vW,vN,vL;out vec4 vC;flat out vec4 vT,vD;flat out vec3 vNl;flat out int vM;
#ifdef CARD
out vec2 vU;
#endif
uniform mat4 uPV;
void main(){vM=int(aN.w*127.+.5);vec3 p=aP;vL=p;vC=aC;vT=iC;vD=iD;vNl=aN.xyz;
 if(vM==22){float k=p.x*.11;p.z+=sin(uCam.w*5.2-p.x*.42+iD.z*9.)*k*1.6;p.y+=sin(uCam.w*3.1-p.x*.3)*k*.4;}
 vec4 q=vec4(p,1.);vec3 w=vec3(dot(iA,q),dot(iB,q),dot(iE,q));vN=vec3(dot(iA.xyz,aN.xyz),dot(iB.xyz,aN.xyz),dot(iE.xyz,aN.xyz));
#ifdef CARD
 int c=gl_VertexID&3;vU=vec2(c==1||c==2?1.:0.,c>1?1.:0.);
#endif
 if(vM==10||vM==11||vM==23||vM==25){float s=aC.a*uWind.z,t=uCam.w*1.7+w.x*.021+w.z*.017;w.xz+=vec2(sin(t)+.4*sin(t*2.7+aP.x),cos(t*.83)*.7)*s*2.4;}
 vW=w;gl_Position=uPV*vec4(w,1.);}`;
const FS_RIGID=`
in vec3 vW,vN,vL;in vec4 vC;flat in vec4 vT,vD;flat in vec3 vNl;flat in int vM;
#ifdef CARD
in vec2 vU;
#endif
/* vD: burnt, glow, seed, use */
void main(){
 vec3 N=normalize(vN),b=lin(vC.rgb),nn=vec3(0.),e=vec3(0.),nl=normalize(vNl);float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;vec4 t;
#ifdef CARD
 if(!gl_FrontFacing)N=-N;t=texture(uAlb,vec3(vU,vM==10?12.:vM==23?13.:15.));float al=t.a;if(vD.x>.5&&vM!=23)al*=step(h11(floor(vW.xy*.7)+floor(vW.zy*.7)),.16);
 if(al<.42)discard;b*=t.rgb*2.;th=vM==23?.10:.55;if(vM==23)b*=.60;ro=.72;sp=.02;N=normalize(vN);ao=vC.a*0.+mix(.42,1.,smoothstep(-.3,.9,N.y));if(vM==23)ao=mix(.4,1.,vU.y);b*=vT.rgb*2.;b=mix(b,vec3(.02,.016,.012),vD.x*.85);if(uSkyC.w>.02&&vM!=23)b=mix(b,vec3(.72,.77,.83),smoothstep(.25,.85,N.y+t.a*.3-.3)*uSkyC.w);
#else
 int m=vM;float dst=length(vW-uCam.xyz);
 if(m==1){vec3 cm=texture(uAlb,vec3(vL.xz*.021+vL.y*vec2(.013,.017)+vD.z,11.)).rgb;vec3 k=mix(mix(mix(uCa.rgb,uCb.rgb,smoothstep(.4,.6,cm.r)),uCc.rgb,smoothstep(.4,.6,cm.g)),vT.rgb*vT.rgb*.55,.10-uCa.w*.3);b=k*vC.rgb*2.;t=tri(5.,vL,nl,.035,nn);b*=.72+t.a*.56;float d=smoothstep(8.,0.,vL.y)*.55+smoothstep(.35,.75,t.a)*.18;b=mix(b,uX1.rgb,d*vD.w);ro=mix(.52,.9,d);sp=.10*(1.-d);nn*=.25;b*=mix(.86,1.12,vC.a);}
 else if(m==2){b*=.8+.4*step(.5,fract(vL.x*.62+vD.y));b=mix(b,uX1.rgb*.8,.42*vD.w);ro=.92;}
 else if(m==3){b=b*.25+.004;ro=.08;sp=.35;}
 else if(m==4){t=tri(10.,vL,nl,.034,nn);b*=.5+t.a;b*=mix(.62,1.,smoothstep(0.,5.,vL.y));ro=.93;}
 else if(m==5){t=tri(6.,vL,nl,.052,nn);b*=t.rgb*2.;ro=.9;}
 else if(m==6){t=tri(7.,vL,nl,.058,nn);b*=t.rgb*2.;ro=.82;}
 else if(m==7){t=tri(8.,vL,nl,.052,nn);b*=t.rgb*2.;ro=.86;}
 else if(m==8){t=tri(5.,vL,nl,.028,nn);b*=t.rgb*2.;b*=mix(.7,1.,smoothstep(0.,6.,vL.y));ro=.88;}
 else if(m==9){t=tri(9.,vL,nl,.06,nn);if(vC.r>.99)b*=vT.rgb*vT.rgb;b*=t.rgb*2.;ro=.55;sp=.12;}
 else if(m==11){b*=vT.rgb*2.;t=tri(0.,vW,nl,.05,nn);b*=.5+t.a;th=.2;ao=mix(.35,1.,smoothstep(-.6,.9,N.y));b=mix(b,vec3(.018,.014,.011),vD.x*.9);if(uSkyC.w>.02)b=mix(b,vec3(.72,.77,.83),smoothstep(.2,.8,N.y)*uSkyC.w);}
 else if(m==12){t=tri(8.,vL,nl,.09,nn);b*=t.rgb*2.;b=mix(b,vec3(.02),vD.x*.7);}
 else if(m==13){t=tri(2.,vW,normalize(vN),.028,nn);vec4 t2=tri(2.,vW,normalize(vN),.09,nn);b*=(t.a+t2.a)*vT.rgb*vT.rgb;ro=.88;if(uSkyC.w>.02)b=mix(b,vec3(.72,.77,.83),smoothstep(.55,.85,N.y+t.a*.3-.15)*uSkyC.w);}
 else if(m==14){vec3 cm=texture(uAlb,vec3(vL.xy*.33+vL.z*vec2(.21,.13)+vD.z,11.)).rgb;b=mix(mix(uCa.rgb,uCb.rgb,smoothstep(.4,.6,cm.r)),uCc.rgb,smoothstep(.4,.6,cm.g))*vC.rgb*3.1;b=mix(b,vT.rgb*vT.rgb*.62,.10);ro=.95;}
 else if(m==16){b=vT.rgb*vT.rgb*b*1.9;ro=.6;sp=.06;}
 else if(m==17){float f=.7+.3*sin(uCam.w*9.+vD.z*40.);e=b*(.9+uGndC.w*5.)*mix(1.,f,vC.a)*(1.-vD.x);}
 else if(m==18){float k=step(.45,h11(floor(vL.xy*.13+vL.zy*.17)+vD.z*77.));e=vec3(1.,.66,.32)*k*uGndC.w*1.6*(1.-vD.x);b=vec3(.012,.018,.024);ro=.1;sp=.25;}
 else if(m==19){float f=abs(fract(vL.x*.34+vL.z*.31+floor(vL.y*.55)*.5)-.5);b*=.72+.5*smoothstep(0.,.28,f)*(.6+.4*sin(vL.y*3.4));ro=.97;}
 else if(m==20){t=tri(9.,vL,nl,.03,nn);b*=.7+t.a*.6;ro=.42;sp=.30;nn*=.3;}
 else if(m==21){t=tri(1.,vL,nl,.12,nn);b*=t.rgb*2.;ro=.97;}
 else if(m==22){b=vT.rgb*vT.rgb*1.7;b*=.75+.35*sin(vL.x*.42-uCam.w*5.2+1.);th=.4;if(!gl_FrontFacing)N=-N;}
 else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}
 if(m!=17&&m!=11&&m!=12&&vD.x>.01){float n=texture(uAlb,vec3(vL.xz*.031+vL.y*.027+vD.z,2.)).a;float k=smoothstep(1.02-vD.x*1.15,1.25-vD.x*1.15,n+.12);b=mix(b,mix(vec3(.026,.023,.021),vec3(.085,.048,.028),smoothstep(.45,.7,n)),k*.92);ro=mix(ro,.95,k);sp*=1.-k;e*=1.-k;}
 N=normalize(N+nn*.55);
 if(uSkyC.w>.02&&m>=4&&m<=9||uSkyC.w>.02&&m==20)b=mix(b,vec3(.74,.79,.85),smoothstep(.45,.8,N.y)*uSkyC.w);
 if(wet>.01){b*=1.-.38*wet*step(.05,ro);ro=mix(ro,ro*.45,wet);sp=max(sp,.05*wet);}
#endif
 o=vec4(fin(haze(lit(b,N,vW,ro,sp,ao,th)+e,vW)),1.);}`;
/* people: nine stiff parts, bent at the hip, knee and shoulder by the numbers each one carries */
const VS_MAN=`
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iE;layout(location=6)in vec4 iC;
out vec3 vW,vN,vL;out vec4 vC;flat out vec4 vT,vD;flat out vec3 vNl;flat out int vM;uniform mat4 uPV;
void rz(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);vec2 q=p.xy-c;p.xy=vec2(k*q.x-s*q.y,s*q.x+k*q.y)+c;n.xy=vec2(k*n.x-s*n.y,s*n.x+k*n.y);}
/* iA place and heading, iB left hip, left knee, right hip, right knee, iE lean, whole body, arms, size */
void main(){int B=int(aC.a*255.+.5);vM=int(aN.w*127.+.5);vec3 p=aP,n=aN.xyz;vL=p;vC=vec4(aC.rgb,0.);vT=iC;vD=vec4(0.,0.,fract(iC.a*7.31),0.);vNl=n;
 if(B==3)rz(p,n,vec2(.01,.50),iB.y);if(B==5)rz(p,n,vec2(.01,.50),iB.w);if(B==2||B==3)rz(p,n,vec2(0.,.94),iB.x);else if(B==4||B==5)rz(p,n,vec2(0.,.94),iB.z);
 else{if(B==6)rz(p,n,vec2(.02,1.42),iE.z);if(B==1)rz(p,n,vec2(.0,1.50),-iE.x*.75-iE.y*.7);rz(p,n,vec2(0.,.94),iE.x);}
 rz(p,n,vec2(0.,.94),iE.y);p*=iE.w;float c=cos(iA.w),s=sin(iA.w);
 vW=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)+iA.xyz;vN=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);gl_Position=uPV*vec4(vW,1.);}`;
const FS_NONE=`precision mediump float;void main(){}`;
const FS_CUT=`precision mediump float;precision mediump sampler2DArray;in vec2 vU;flat in int vM;flat in vec4 vD;uniform sampler2DArray uAlb;void main(){if(texture(uAlb,vec3(vU,vM==10?12.:vM==23?13.:15.)).a*(1.-vD.x*.8)<.42)discard;}`;
/* the ground: a tiled skin chosen by what lies there, under one painted sheet of roads, fields and scars */
const VS_LAND=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;out vec3 vW,vN;uniform mat4 uPV;void main(){vW=aP;vN=aN.xyz;gl_Position=uPV*vec4(aP,1.);}`;
const FS_LAND=`
in vec3 vW,vN;uniform sampler2D uPaint,uKind,uMask;uniform vec3 uG[5];uniform vec4 uGk;
/* uG: grass, dry grass, soil, rock, sand.  uGk: how grassy, snow on the ground, height of the snow line (0 for none), desert */
void main(){vec2 pu=(vW.xz-uPR.xy)*uPR.zw,hu=(vW.xz-uHR.xy)*uHR.zw;vec4 p=texture(uPaint,pu),k=texture(uKind,pu),m=texture(uMask,hu);if(any(greaterThan(abs(pu-.5),vec2(.5))))p=k=vec4(0.);
 /* slopes are lit a little steeper than they are: from this high up a hill would not show otherwise */vec3 N=normalize(vN),nn=vec3(0.);float up=N.y;N=normalize(N*vec3(1.7,1.,1.7));vec2 u=vW.xz*.0245;
 vec4 gr=texture(uAlb,vec3(u,0.)),so=texture(uAlb,vec3(u*.8,1.)),far=texture(uAlb,vec3(vW.xz*.0031,10.)),mid=texture(uAlb,vec3(vW.xz*.0117+.3,10.));
 vec3 b;vec2 q=vec2(0.);float br=far.a*.65+mid.a*.35+clamp(vW.y*.011,-.05,.24),ro=.95,sp=.015;/* tops dry out, hollows stay green */
 vec3 g=mix(uG[0],uG[1],smoothstep(.34,.66,br))*gr.rgb*2.;vec3 s=uG[2]*so.rgb*2.;float d=clamp(m.g+(1.-uGk.x)*.6+smoothstep(.62,.8,mid.a)*.45,0.,1.);d=smoothstep(.0,.34,d-(gr.a*.62));
 b=mix(g,s,d);q=mix(texture(uNrm,vec3(u,0.)).xy,texture(uNrm,vec3(u*.8,1.)).xy,d)*2.-1.;b*=1.-m.a*.42;
 if(uGk.w>.5||m.b>.01){vec4 a=texture(uAlb,vec3(u*.9,3.));float f=max(uGk.w,smoothstep(.15,.5,m.b+a.a*.2-.1));b=mix(b,uG[4]*a.rgb*2.*(.86+.28*br),f);q=mix(q,texture(uNrm,vec3(u*.9,3.)).xy*2.-1.,f);}
 float cr=max(m.r,smoothstep(.86,.70,up));if(cr>.01){vec3 r3;vec4 r=tri(2.,vW,N,.0165,r3),r2=tri(2.,vW,N,.061,nn);float f=smoothstep(.25,.60,cr+r.a*.4-.2);b=mix(b,uG[3]*(r.rgb+r2.rgb)*(.55+.45*smoothstep(-.2,.7,up)),f);nn=(r3+nn*.7)*f;q*=1.-f;}
 if(uGk.z>.5){/* snow lies above the line, less on steep faces */float f=smoothstep(uGk.z-7.,uGk.z+8.,vW.y+(far.a-.5)*30.+(so.a-.5)*12.)*smoothstep(.36,.66,up+(gr.a-.5)*.22);b=mix(b,vec3(.70,.755,.83),f);ro=mix(ro,.62,f);}
 if(p.a>.004){vec3 c=lin(p.rgb/max(p.a,.004));vec4 a=texture(uAlb,vec3(u*1.3,4.)),pv=texture(uAlb,vec3(u*2.1,14.));vec3 det=so.rgb*2.;det=mix(det,a.rgb*2.,k.r);det=mix(det,pv.rgb*2.,k.b);float e=clamp(p.a*(1.+k.r)+(so.a-.5)*.7*p.a*(1.-p.a)*4.,0.,1.);b=mix(b,c*det,e);
  vec2 q2=mix(texture(uNrm,vec3(u*.8,1.)).xy,texture(uNrm,vec3(u*1.3,4.)).xy,k.r)*2.-1.;q=mix(q,q2*.8,e);ro=mix(ro,.86,k.r*e);}
 if(uGk.y>.01){float f=smoothstep(.62,.86,up+(gr.a-.5)*.25)*uGk.y;f*=1.-smoothstep(.25,.8,p.a)*mix(.45,.82,k.r);f*=1.-m.a*.35;f=smoothstep(.18,.62,f+(so.a-.5)*.5);vec4 a=texture(uAlb,vec3(u*.7,3.));b=mix(b,vec3(.70,.75,.82)*(.8+.4*a.a),f);q=mix(q,(texture(uNrm,vec3(u*.7,3.)).xy*2.-1.)*.55,f);ro=mix(ro,.7,f);sp=mix(sp,.05,f);}
 float wd=m.b*2.;N=normalize(N+vec3(q.x,0.,q.y)*.62+nn*.8);
 float wt=uSunC.w;if(wt>.01){float pl=smoothstep(.55,.72,mid.a*.6+so.a*.5)*smoothstep(.93,.985,up)*(1.-smoothstep(.0,.4,cr));b*=mix(1.,.56,wt*.85);ro=mix(mix(ro,.55,wt),.06,pl*wt);sp=mix(.04,.05,pl);N=normalize(mix(N,vec3(sin(vW.x*.9+uCam.w*6.)*.02,1.,cos(vW.z*.8+uCam.w*5.)*.02),pl*wt));}
 o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.),vW)),1.);}`;
/* water: color by depth, small waves, foam at the edge */
const VS_WATER=`layout(location=0)in vec2 aP;out vec3 vW;uniform float uLv;void main(){vW=vec3(aP.x,uLv,aP.y);gl_Position=uVP*vec4(vW,1.);}`;
const FS_WATER=`
in vec3 vW;uniform sampler2D uHt;uniform vec4 uWc,uWd;uniform float uLv;uniform vec2 uFlow;
float hgt(vec2 p){return texture(uHt,(p-uHR.xy)*uHR.zw).r;}
void main(){float h=hgt(vW.xz),dp=uLv-h;if(dp<-.6)discard;float t=uCam.w;vec2 a=vW.xz*.021+uFlow*t,b=vW.xz*.047-uFlow.yx*t*.8;
 vec2 n=(texture(uNrm,vec3(a,3.)).xy+texture(uNrm,vec3(b+.3,3.)).xy+texture(uNrm,vec3(a*3.1+t*.02,10.)).xy*.7-1.35);float ch=uWc.w;vec3 N=normalize(vec3(n.x*ch,1.,n.y*ch));
 vec3 V=normalize(uCam.xyz-vW);float fr=.03+.97*pow(clamp(1.-dot(N,V),0.,1.),5.);vec3 c=mix(uWd.rgb,uWc.rgb,exp(-max(dp,0.)*uWd.w));
 float k=shade(vW,vec3(0.,1.,0.))*cloud(vW);vec3 q=c*(uSkyC.rgb*.9+uSunC.rgb*max(uSun.y,0.)*k*.75)+c*lamp(vW,vec3(0.,1.,0.));
 /* slow swells of light and dark, so still water is never one flat color */q*=1.+(texture(uAlb,vec3(vW.xz*.013+uFlow*t*.45,10.)).a+texture(uAlb,vec3(vW.zx*.031-uFlow*t*.7,10.)).a-1.)*.42;
 vec3 r=reflect(-V,N);r.y=abs(r.y);q=mix(q,sky(r),fr*.9);vec3 H=normalize(V+uSun.xyz);q+=uSunC.rgb*k*pow(max(dot(N,H),0.),240.)*3.;
 float calm=1.-smoothstep(.22,.30,uWc.w),fo=smoothstep(mix(2.2,1.2,calm),.1,dp+sin(dp*3.4-t*1.7+n.x*4.)*.5)*texture(uAlb,vec3(vW.xz*.05+n*.05,1.)).a*1.3;q=mix(q,(uSkyC.rgb+uSunC.rgb*k*.7)*.62,clamp(fo,0.,mix(.75,.40,calm)));
 o=vec4(fin(haze(q,vW)),smoothstep(-.6,.5,dp)*mix(mix(.86,.58,calm),1.,smoothstep(0.,3.,dp)));}`;
/* marks burned and pressed into the painted sheet */
const VS_MARK=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;out vec2 vU;flat out vec4 vB;void main(){vU=aP;vB=iB;float c=cos(iA.w),s=sin(iA.w);vec2 q=aP*vec2(iA.z,iB.y>0.?iB.y:iA.z);vec2 w=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+iA.xy;gl_Position=vec4((w-uPR.xy)*uPR.zw*2.-1.,0.,1.);}`;
const FS_MARK=`precision highp float;in vec2 vU;flat in vec4 vB;layout(location=0)out vec4 o;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h11(i),h11(i+vec2(1,0)),f.x),mix(h11(i+vec2(0,1)),h11(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vU),a=atan(vU.y,vU.x),n=vn(vec2(a*3.+vB.z*9.,r*2.))*.5+vn(vU*5.+vB.z*7.)*.5;vec3 c=vec3(.10,.085,.07);float k=0.;
 if(vB.x<.5){float e=r+(n-.5)*.30;float in_=smoothstep(.40,.20,e),rim=smoothstep(.24,.36,e)*smoothstep(.56,.40,e),ray=smoothstep(1.,.25,r+(vn(vec2(a*9.,vB.z*30.))-.4)*.6);k=max(max(in_*.82,rim*.70),ray*.42);c=mix(vec3(.17,.13,.10),vec3(.115,.088,.068),in_);c=mix(c,vec3(.42,.335,.245),rim*(.35+.65*smoothstep(-.1,.25,vU.x*.5-vU.y*.7)));}
 else if(vB.x<1.5){k=smoothstep(1.,.15,r+(n-.5)*.7)*.72;c=vec3(.055,.048,.043);}
 else if(vB.x<2.5){float y=abs(abs(vU.y)-.72);k=smoothstep(.26,.12,y)*smoothstep(1.,.8,abs(vU.x))*(.24+.2*n);c=vec3(.12,.095,.07);}
 else{k=smoothstep(1.,.2,r+(n-.5)*.5)*.5;c=vec3(.28,.23,.17);}
 k*=vB.w;o=vec4(c*k,k);}`;
/* smoke, fire, sparks and tracers */
const VS_DOT=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;layout(location=3)in vec4 iC;layout(location=4)in vec4 iD;
out vec2 vU;out vec3 vW;out vec4 vC;flat out vec4 vD;out vec3 vR;uniform vec3 uR,uU;
/* iA place, size.  iB velocity (stretched when iB.w>0) or roll.  iD picture, glow, softness, light */
void main(){vec3 p=iA.xyz;vec3 r,u;if(iB.w>0.){vec3 d=normalize(iB.xyz+vec3(1e-5)),v=normalize(uCam.xyz-p),s=normalize(cross(d,v));r=d*iB.w;u=s*iA.w;}else{float c=cos(iB.x),s=sin(iB.x);r=(uR*c+uU*s)*iA.w;u=(uU*c-uR*s)*iA.w;/* pulled toward the eye so the ground does not slice it */p+=normalize(uCam.xyz-p)*iA.w*mix(.55,.95,iD.y);}
 vW=p+r*aP.x+u*aP.y;float k=floor(iD.x*255.+.5);vU=(vec2(mod(k,4.),floor(k/4.))+aP*.485+.5)*.25;vC=iC;vD=iD;vR=vec3(iB.w>0.?0.:iB.x,aP);gl_Position=uVP*vec4(vW,1.);}`;
const FS_DOT=`
in vec2 vU;in vec3 vW;in vec4 vC;flat in vec4 vD;in vec3 vR;uniform sampler2D uDots,uHt;uniform vec3 uR,uU;
void main(){vec4 t=texture(uDots,vU);float a=t.a*vC.a;if(a<.004)discard;float h=texture(uHt,(vW.xz-uHR.xy)*uHR.zw).r;if(vD.z>0.)a*=clamp((vW.y-h)*.16/vD.z+.12,0.,1.);
 vec3 c;if(vD.w>.5){float s=sin(vR.x),k=cos(vR.x);vec2 n=t.rg*2.-1.;n=vec2(k*n.x-s*n.y,s*n.x+k*n.y);vec3 N=normalize(uR*n.x+uU*n.y+normalize(uCam.xyz-vW)*.75);float l=clamp(dot(N,uSun.xyz)*.6+.45,0.,1.);
  c=lin(vC.rgb)*(uSunC.rgb*l*.62*cloud(vW)+mix(uGndC.rgb,uSkyC.rgb,N.y*.5+.5)*.95+lamp(vec3(vW.x,min(vW.y,20.),vW.z),vec3(0.,1.,0.)));c=haze(c,vW);}
 else c=lin(vC.rgb)*mix(t.b*1.2,1.,.4)*(1.+vD.y*9.);
 o=vec4(fin(c)*a,a*(1.-vD.y));}`;
/* soft pools of light on the ground */
const VS_POOL=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;out vec2 vU;flat out vec4 vC;void main(){vU=aP;vC=iB;gl_Position=vec4((iA.xy+aP*iA.z-uGR.xy)*uGR.zw*2.-1.,0.,1.);}`;
const FS_POOL=`precision highp float;in vec2 vU;flat in vec4 vC;layout(location=0)out vec4 o;void main(){float r=dot(vU,vU);if(r>1.)discard;float k=(1.-r)*(1.-r);o=vec4(sqrt(max(vC.rgb*k*vC.a,0.)/9.),1.);}`;
/* flat rings and shades lying on the ground under units */
const VS_DISC=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;out vec2 vU;out vec3 vW;flat out vec4 vC;flat out float vK;uniform sampler2D uHt;void main(){vU=aP;vC=iB;vK=iA.w;vec2 w=iA.xy+aP*iA.z;float h=max(textureLod(uHt,(w-uHR.xy)*uHR.zw,0.).r,-1.2);vW=vec3(w.x,h+.5,w.y);gl_Position=uVP*vec4(vW,1.);gl_Position.z-=gl_Position.w*.0006;}`;
const FS_DISC=`in vec2 vU;in vec3 vW;flat in vec4 vC;flat in float vK;void main(){float r=length(vU),w=fwidth(r)*1.1,a;if(vK<.5)a=smoothstep(1.,.25,r);else{float b=vK>2.5?.945:.86,e=smoothstep(1.,1.-w,r),i=smoothstep(b-w,b,r);a=e*i+e*(vK>2.5?.06:.16)*smoothstep(.2,.9,r);if(vK>1.5&&vK<2.5)a=e*i*step(.35,fract(atan(vU.y,vU.x)*1.9099+uCam.w*.35))+e*.10;}
 vec3 c=vC.rgb*vC.rgb;a*=vC.a;if(vK>.5)c*=1.25/uX0.x;o=vec4(fin(c)*a,a);}`;
/* rain and snow that fall through the scene */
const VS_FALL=`uniform vec4 uBox;uniform vec4 uKf;uniform vec3 uR;out vec2 vQ;out float vA;
vec3 h(float p){vec3 a=fract(vec3(p)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xxy+a.yzz)*a.zyx);}
const vec2 q[6]=vec2[6](vec2(-1,-1),vec2(1,-1),vec2(1,1),vec2(-1,-1),vec2(1,1),vec2(-1,1));
/* uBox center xz, spread, height.  uKf kind, fall speed, length, width */
void main(){vec2 k=q[gl_VertexID];vQ=k;vec3 r=h(float(gl_InstanceID)+1.);float t=uCam.w;vec3 B=vec3(uBox.z,uBox.w,uBox.z),v=vec3(uWind.x*uKf.y*(uKf.x>1.5?9.:.16),-uKf.y*(.8+.4*r.x),uWind.y*uKf.y*(uKf.x>1.5?9.:.16));vec3 p=r*B+v*t;if(uKf.x>.5&&uKf.x<1.5)p.xz+=vec2(sin(t*1.3+r.x*40.),cos(t*1.1+r.z*40.))*7.;p=mod(p,B)+vec3(uBox.x-B.x*.5,0.,uBox.y-B.z*.5);
 if(uKf.x>.5&&uKf.x<1.5){vec3 u=normalize(cross(uR,normalize(uCam.xyz-p)));p+=(uR*k.x-u*k.y)*uKf.w*(.6+.8*r.y);vA=.9;}else{vec3 d=normalize(v),s=normalize(cross(d,uCam.xyz-p));p+=d*k.y*uKf.z*(.6+.8*r.y)+s*k.x*uKf.w;vA=.5+.5*r.y;}gl_Position=uVP*vec4(p,1.);}`;
const FS_FALL=`precision highp float;in vec2 vQ;in float vA;uniform vec4 uKf,uKc;layout(location=0)out vec4 o;void main(){float a=uKf.x>.5&&uKf.x<1.5?smoothstep(1.,.3,length(vQ)):(1.-abs(vQ.x))*(1.-vQ.y*vQ.y);a*=vA*uKc.a;o=vec4(uKc.rgb*a,a*.6);}`;
/* full-screen steps */
const VS_FULL=`out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS_DOWN=`precision highp float;uniform sampler2D uTex;uniform vec2 uT;uniform float uThr;in vec2 vU;layout(location=0)out vec4 o;
void main(){vec3 a=texture(uTex,vU-uT).rgb,b=texture(uTex,vU+vec2(uT.x,-uT.y)).rgb,c=texture(uTex,vU+vec2(-uT.x,uT.y)).rgb,d=texture(uTex,vU+uT).rgb,r;if(uThr>0.){r=min((a+b+c+d)*.25,vec3(30.));float l=max(r.r,max(r.g,r.b));r*=max(l-uThr,0.)/max(l,1e-4);}else r=(a+b+c+d)*.25;o=vec4(r,1.);}`;
const FS_UP=`precision highp float;uniform sampler2D uTex;uniform vec2 uT;in vec2 vU;layout(location=0)out vec4 o;void main(){vec3 c=texture(uTex,vU).rgb*4.;c+=(texture(uTex,vU+vec2(uT.x,0)).rgb+texture(uTex,vU-vec2(uT.x,0)).rgb+texture(uTex,vU+vec2(0,uT.y)).rgb+texture(uTex,vU-vec2(0,uT.y)).rgb)*2.;c+=texture(uTex,vU+uT).rgb+texture(uTex,vU-uT).rgb+texture(uTex,vU+vec2(uT.x,-uT.y)).rgb+texture(uTex,vU+vec2(-uT.x,uT.y)).rgb;o=vec4(c/16.,1.);}`;
/* exposure, film curve, color of the hour, dark corners, a hint of grain */
const FS_LAST=`precision highp float;uniform sampler2D uTex,uBl;uniform vec4 uGr,uLf,uGn;in vec2 vU;layout(location=0)out vec4 o;
void main(){vec3 c=texture(uTex,vU).rgb;c+=texture(uBl,vU).rgb*uGr.w;c*=uX0.x;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uGr.x);c=mix(c,c*c*(3.-2.*c),uGr.y);c=c*uGn.rgb+uLf.rgb*(1.-c);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 vec2 q=vU-.5;c*=1.-dot(q,q)*uGr.z;c+=(h11(gl_FragCoord.xy+fract(uCam.w)*61.)-.5)*.014;o=vec4(c+uGn.w*vec3(1.,.93,.82),1.);}`;
/* ---------- the shared context ---------- */
const P={},X={};let ubo,U=new Float32Array(16*3+4*18),empty,off=false,lost=[];
function prog(vs,fs,def=''){const mk=(t,s)=>{const q=gl.createShader(t);gl.shaderSource(q,'#version 300 es\nprecision highp float;\n'+def+FRAME+COMMON+s);gl.compileShader(q);return q},p=gl.createProgram(),a=mk(gl.VERTEX_SHADER,vs),b=mk(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('shader: '+(gl.getShaderInfoLog(a)||gl.getShaderInfoLog(b)||gl.getProgramInfoLog(p)));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const f=gl.getActiveUniform(p,i);if(f)u[f.name.replace('[0]','')]=gl.getUniformLocation(p,f.name)}const k=gl.getUniformBlockIndex(p,'Fr');if(k!==gl.INVALID_INDEX&&k<99)gl.uniformBlockBinding(p,k,0);
  gl.useProgram(p);const S={uAlb:0,uNrm:1,uSh0:2,uSh1:3,uGlow:4,uPaint:5,uKind:6,uMask:7,uHt:8,uDots:9,uTex:10,uBl:11};for(const s in S)if(u[s])gl.uniform1i(u[s],S[s]);return{p,u}}
const LITS=(vs,fs,def)=>prog(vs,LIT+fs,def);
/* shaders that only one kind of battle needs are built the first time it is fought */
G3.prog=(vs,fs)=>prog(vs,fs);G3.lit=(vs,fs)=>LITS(vs,fs,hdr?'':'#define LDR\n');
let ready=false,making=null,warming=false;
function* make(){
    ready=false;cv=document.createElement('canvas');cv.className='b3';cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(e.target!==cv)return;dead=true;lost.push(performance.now());G3.onlost?.()});
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)return;dead=false;
    hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))&&!G3.plain;if(hdr){/* some phones promise it and cannot do it */const t=target(4,4);gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);hdr=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.t)}gl.getExtension('OES_texture_float_linear');const an=gl.getExtension('EXT_texture_filter_anisotropic');aniso=an?Math.min(4,gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):0;
    G3.gl=gl;G3.canvas=cv;G3.hdr=hdr;P.sea=P.foam=null;/* nothing made in the old one is any good in the new one */Object.assign(R,{w:0,h:0,s:-1,ms:null,one:null,bl:[]});maxS=gl.getParameter(gl.MAX_SAMPLES);ubo=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,U.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo);empty=gl.createVertexArray();
    const L=hdr?'':'#define LDR\n';P.rigid=LITS(VS_RIGID,FS_RIGID,L);P.card=LITS(VS_RIGID,FS_RIGID,L+'#define CARD\n');P.man=LITS(VS_MAN,FS_RIGID,L);P.land=LITS(VS_LAND,FS_LAND,L);P.water=LITS(VS_WATER,FS_WATER,L);
    yield;P.sRigid=prog(VS_RIGID,FS_NONE);P.sCard=prog(VS_RIGID,FS_CUT,'#define CARD\n');P.sMan=prog(VS_MAN,FS_NONE);P.sLand=prog(VS_LAND,FS_NONE);
    yield;P.mark=prog(VS_MARK,FS_MARK);P.dot=LITS(VS_DOT,FS_DOT,L);P.pool=prog(VS_POOL,FS_POOL);P.disc=LITS(VS_DISC,FS_DISC,L);P.fall=prog(VS_FALL,FS_FALL);P.down=prog(VS_FULL,FS_DOWN);P.up=prog(VS_FULL,FS_UP);P.last=prog(VS_FULL,FS_LAST);
    X.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,X.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
    yield;yield* paint();yield;X.black=G3.tex(new Uint8Array(4),{w:1,h:1});X.sh0=depth(1);X.sh1=depth(1);X.gl0=null;X.mesh=new Map();ready=true;
}
/* Shaders and surfaces are made in small steps: all of them at once when a battle needs them, or one at a time beforehand (see warm) */
G3.init=function(steps=1e9){
  /* a phone takes the graphics card away whenever the game goes to the background. That is no reason to give up on 3D, three times within two minutes is */
  if(ready&&gl&&!dead)return true;lost=lost.filter(t=>performance.now()-t<120000);if(off||lost.length>2)return false;
  try{if(dead||!making)making=make();while(steps-->0)if(making.next().done){making=null;break}return ready}
  catch(e){making=null;ready=false;console.warn('3D battles are off:',e.message||e);G3.err=String(e.message||e);dead=true;off=true;gl=null;return false}
};
G3.ok=()=>!!gl&&!dead&&ready;
/* while the player is still reading the card before a battle, get ready a little at a time. The battle then opens without a long wait */
G3.warm=function(){
  if(ready&&!dead||warming||!D.display.combat3d)return;warming=true;
  const go=()=>{if(D.display.combat3d&&!document.hidden)G3.init(1);if(making)setTimeout(go,30);else warming=false};setTimeout(go,450)};
const bind=(k,t,x)=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(t,x)};
function depth(s){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,fb,s}}
function fitDepth(o,s){if(o.s===s)return;gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);o.s=s}
/* a plain picture texture from a canvas or numbers */
G3.tex=function(src,o={}){const t=o.t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pre);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  if(src instanceof Float32Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,o.w,o.h,0,gl.RED,gl.FLOAT,src);else if(ArrayBuffer.isView(src))gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,o.w,o.h,0,gl.RGBA,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const w=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);if(o.mip&&aniso)gl.texParameterf(gl.TEXTURE_2D,0x84FE,aniso);return t};
G3.drop=L=>{if(!gl)return;for(const o of L){if(!o)continue;if(o.t)gl.deleteTexture(o.t);if(o.fb)gl.deleteFramebuffer(o.fb);if(o.b)gl.deleteBuffer(o.b);if(o.ib)gl.deleteBuffer(o.ib);if(o.va)for(const v of o.va)gl.deleteVertexArray(v)}};
/* ---------- surfaces: sixteen small tiles painted with a brush, then turned into bumps ---------- */
function* paint(){
  const S=256,N=16,r=new D.Rng('surfaces'),alb=gl.createTexture(),nrm=gl.createTexture(),lv=9;for(const t of[alb,nrm]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,lv,gl.RGBA8,S,S,N)}
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true}),gray=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`;
  /* draw f so that it wraps around the edges */
  const tile=(x,y,R,f)=>{for(const a of[0,-S,S])for(const b of[0,-S,S])if(x+a+R>0&&x+a-R<S&&y+b+R>0&&y+b-R<S){g.save();g.translate(x+a,y+b);f();g.restore()}};
  const line=(x,y,l,a,w,s)=>tile(x,y,l,()=>{g.strokeStyle=s;g.lineWidth=w;g.beginPath();g.moveTo(-Math.cos(a)*l/2,-Math.sin(a)*l/2);g.lineTo(Math.cos(a)*l/2,Math.sin(a)*l/2);g.stroke()});
  const spot=(x,y,R,s,soft)=>tile(x,y,R,()=>{if(soft){const k=g.createRadialGradient(0,0,0,0,0,R);k.addColorStop(0,s);k.addColorStop(1,s.replace(/[\d.]+\)$/,'0)'));g.fillStyle=k}else g.fillStyle=s;g.beginPath();g.arc(0,0,R,0,TAU);g.fill()});
  const crack=(x,y,n,l,s,w)=>{let a=r.r(0,TAU);const P=[[0,0]];let X=0,Y=0;for(let i=0;i<n;i++){a+=r.r(-.7,.7);X+=Math.cos(a)*l;Y+=Math.sin(a)*l;P.push([X,Y])}tile(x,y,n*l,()=>{g.strokeStyle=s;g.lineWidth=w;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()})};
  const blot=(n,R0,R1,v0,v1,a)=>{for(let i=0;i<n;i++)spot(r.r(0,S),r.r(0,S),r.r(R0,R1),gray(r.r(v0,v1),a),1)};
  const LAY=[
   ()=>{/* grass */blot(60,16,46,90,165,.35);for(let i=0;i<5200;i++){const v=r.r(70,196),h=r.r(-16,16);line(r.r(0,S),r.r(0,S),r.r(3,9),r.r(-2.2,-.9),r.r(.6,1.4),`rgba(${v+h|0},${v+4|0},${v-h*1.4|0},.55)`)}},
   ()=>{/* soil */blot(90,8,34,84,170,.4);for(let i=0;i<900;i++)spot(r.r(0,S),r.r(0,S),r.r(.6,2.2),gray(r.r(60,200),.5));for(let i=0;i<110;i++){const x=r.r(0,S),y=r.r(0,S),R=r.r(1.6,4.4);spot(x+1,y+1.4,R,gray(48,.6));spot(x,y,R*.92,gray(r.r(140,190),.9));spot(x-R*.3,y-R*.3,R*.4,gray(220,.5))}},
   ()=>{/* rock */blot(50,14,52,80,176,.45);for(let i=0;i<46;i++){const y=r.r(0,S),v=r.r(60,190);for(let k=0;k<10;k++)line(k*26+r.r(-6,6),y+Math.sin(k*.628)*6,34,r.r(-.12,.12),r.r(1,5),gray(v,.3))}for(let i=0;i<30;i++)crack(r.r(0,S),r.r(0,S),r.i(4,9),r.r(6,14),gray(34,.6),r.r(.8,2));for(let i=0;i<30;i++)crack(r.r(0,S),r.r(0,S),r.i(3,7),r.r(6,12),gray(214,.35),1.2)},
   ()=>{/* sand */blot(40,18,50,108,150,.4);for(let y=0;y<S;y+=8)for(let x=0;x<S;x+=5)line(x+2,y+4+Math.sin(x/S*TAU*2+y*.05)*3+Math.sin(x/S*TAU*5)*1.3,6,Math.cos(x/S*TAU*2+y*.05)*.3,2.6,gray(150+30*Math.sin(y/S*TAU*3+x*.02),.4));for(let i=0;i<1500;i++)spot(r.r(0,S),r.r(0,S),r.r(.4,1),gray(r.r(90,190),.45))},
   ()=>{/* asphalt */blot(40,14,44,104,150,.35);for(let i=0;i<4200;i++)spot(r.r(0,S),r.r(0,S),r.r(.4,1.2),gray(r.r(70,196),.45));for(let i=0;i<9;i++)crack(r.r(0,S),r.r(0,S),r.i(6,14),r.r(5,11),gray(46,.75),1.1);for(let i=0;i<3;i++){const x=r.r(0,S),y=r.r(0,S),w=r.r(22,56),h=r.r(16,34);tile(x,y,60,()=>{g.fillStyle=gray(96,.5);g.fillRect(-w/2,-h/2,w,h)})}},
   ()=>{/* concrete */blot(50,14,60,104,158,.4);for(let i=0;i<900;i++)spot(r.r(0,S),r.r(0,S),r.r(.4,1.2),gray(r.r(90,170),.4));g.strokeStyle=gray(52,.8);g.lineWidth=2;for(const p of[0,128]){g.strokeRect(p,-2,S,S+4);g.beginPath();g.moveTo(-2,p+1);g.lineTo(S+2,p+1);g.stroke()}for(let i=0;i<9;i++){const x=r.r(0,S),y=r.r(0,S);for(let k=0;k<8;k++)line(x+k*r.r(0,2),y+14,r.r(14,44),1.571,1.6,gray(74,.14))}for(let i=0;i<5;i++)crack(r.r(0,S),r.r(0,S),8,8,gray(60,.6),.9)},
   ()=>{/* brick */g.fillStyle=gray(168);g.fillRect(0,0,S,S);for(let y=0;y<16;y++)for(let x=-1;x<8;x++){const v=r.r(96,150),h=r.r(-10,14);const X=x*32+(y%2)*16,Y=y*16;tile(X+16,Y+8,20,()=>{g.fillStyle=`rgb(${v+h|0},${v-h*.4|0},${v-h*.6|0})`;g.fillRect(-15,-7,30,13.6);g.fillStyle=gray(255,.12);g.fillRect(-15,-7,30,2);g.fillStyle=gray(0,.2);g.fillRect(-15,4.6,30,2)})}blot(24,14,40,60,140,.18)},
   ()=>{/* roof tiles */for(let y=0;y<12;y++)for(let x=-1;x<13;x++){const v=r.r(98,150),h=r.r(-8,12),X=x*21.333+(y%2)*10.667,Y=y*21.333;tile(X+10.6,Y+10.6,18,()=>{const k=g.createLinearGradient(0,-10,0,11);k.addColorStop(0,gray(v*.5));k.addColorStop(.25,`rgb(${v+h|0},${v|0},${v-h|0})`);k.addColorStop(.86,`rgb(${v+h+22|0},${v+20|0},${v-h+18|0})`);k.addColorStop(1,gray(44));g.fillStyle=k;g.beginPath();g.moveTo(-10.2,-10.6);g.lineTo(10.2,-10.6);g.lineTo(10.2,6);g.quadraticCurveTo(0,14,-10.2,6);g.fill()})}blot(20,14,44,70,150,.2)},
   ()=>{/* planks */for(let x=0;x<8;x++){const v=r.r(104,148),X=x*32;g.fillStyle=gray(v);g.fillRect(X,0,32,S);for(let i=0;i<34;i++){g.strokeStyle=gray(r.r(60,190),.28);g.lineWidth=r.r(.6,1.6);const q=X+r.r(2,30);g.beginPath();g.moveTo(q,0);g.bezierCurveTo(q+r.r(-3,3),90,q+r.r(-3,3),170,q,S);g.stroke()}g.fillStyle=gray(30,.9);g.fillRect(X,0,1.8,S);const y=r.r(20,230);g.fillRect(X,y,32,1.8)}},
   ()=>{/* corrugated */for(let x=0;x<S;x++){const v=128+Math.sin(x/16*TAU)*44;g.fillStyle=gray(v);g.fillRect(x,0,1,S)}for(let i=0;i<26;i++){const x=r.r(0,S),y=r.r(0,S);for(let k=0;k<6;k++)line(x+r.r(-4,4),y+r.r(0,24),r.r(12,40),1.571,2.4,`rgba(150,92,52,.16)`)}g.fillStyle=gray(40,.5);for(const y of[0,128])g.fillRect(0,y,S,2)},
   ()=>{/* plaster, clouds */for(const[n,a,b]of[[14,60,110],[40,26,56],[110,10,26],[260,4,10]])for(let i=0;i<n;i++)spot(r.r(0,S),r.r(0,S),r.r(a,b),gray(r.chance(.5)?r.r(0,70):r.r(186,255),n<20?.42:n<60?.3:.2),1)},
   ()=>{/* camouflage: red and green mark where the second and third colors go */g.fillStyle='#000';g.fillRect(0,0,S,S);const bl=(s,n,R)=>{for(let i=0;i<n;i++){const x=r.r(0,S),y=r.r(0,S),k=[...Array(9)].map(()=>r.r(.45,1.2)),q=r.r(.6,1.5);tile(x,y,R*2,()=>{g.fillStyle=s;g.beginPath();for(let a=0;a<=36;a++){const t=a/36*TAU,i0=Math.floor(a/4)%9,f=(a%4)/4,d=R*D.lerp(k[i0],k[(i0+1)%9],f*f*(3-2*f));g.lineTo(Math.cos(t)*d*q,Math.sin(t)*d/q)}g.fill()})}};bl('#f00',13,30);bl('#0f0',10,25);bl('#000',5,14)},
   ()=>{/* a spray of leaves */g.clearRect(0,0,S,S);for(let i=0;i<250;i++){const a=r.r(0,TAU),d=Math.sqrt(r.f())*104,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d*.92,v=r.r(74,178),L=r.r(12,22);g.save();g.translate(x,y);g.rotate(r.r(0,TAU));g.fillStyle=`rgb(${v+r.r(-10,14)|0},${v+6|0},${v-18|0})`;g.beginPath();g.moveTo(-L,0);g.quadraticCurveTo(0,-L*.62,L,0);g.quadraticCurveTo(0,L*.62,-L,0);g.fill();g.strokeStyle=gray(40,.3);g.lineWidth=1;g.beginPath();g.moveTo(-L,0);g.lineTo(L,0);g.stroke();g.restore()}},
   ()=>{/* a tuft of grass, roots at the top of the sheet */g.clearRect(0,0,S,S);for(let i=0;i<34;i++){const x=128+r.r(-52,52),h=r.r(110,240),b=r.r(-64,64),v=r.r(90,180),w=r.r(5,10);g.fillStyle=`rgb(${v|0},${v+6|0},${v-30|0})`;g.beginPath();g.moveTo(x-w,0);g.quadraticCurveTo(x+b*.2,h*.55,x+b,h);g.quadraticCurveTo(x+b*.2+w,h*.5,x+w,0);g.fill()}},
   ()=>{/* paving */g.fillStyle=gray(70);g.fillRect(0,0,S,S);for(let y=0;y<8;y++)for(let x=-1;x<6;x++){const v=r.r(116,150);tile(x*51.2+(y%2)*25.6+25.6,y*32+16,34,()=>{g.fillStyle=gray(v);g.fillRect(-24.4,-14.8,48.8,29.6);g.fillStyle=gray(255,.10);g.fillRect(-24.4,-14.8,48.8,1.6)})}blot(30,14,44,70,170,.2);for(let i=0;i<500;i++)spot(r.r(0,S),r.r(0,S),r.r(.4,1.2),gray(r.r(70,170),.4))},
   ()=>{/* a fir branch */g.clearRect(0,0,S,S);g.lineCap='round';for(let i=0;i<30;i++){const y=6+i*8,w=(1-y/262)*112+8;for(const s of[-1,1])for(let k=0;k<7;k++){const v=r.r(66,160);g.strokeStyle=`rgb(${v-8|0},${v+4|0},${v-10|0})`;g.lineWidth=r.r(3.4,6);const x=w*(k+.4)/7*s;g.beginPath();g.moveTo(128+x*.7,y);g.lineTo(128+x*1.1,y+r.r(10,24));g.stroke()}}g.strokeStyle=gray(60);g.lineWidth=5;g.beginPath();g.moveTo(128,0);g.lineTo(128,246);g.stroke()}
  ];
  const soft=[.9,1.3,1.6,.5,.8,.7,1.1,1.5,.8,1.3,.5,0,.5,.5,1,.5];
  for(const[k,f]of LAY.entries()){yield;g.globalAlpha=1;g.fillStyle=gray(128);g.fillRect(0,0,S,S);f();yield;const im=g.getImageData(0,0,S,S),d=im.data,cut=k===12||k===13||k===15,hg=new Float32Array(S*S);let sr=0,sg=0,sb=0,n=0;
    for(let i=0;i<S*S;i++){const j=i*4;if(cut){if(d[j+3]>127){sr+=d[j];sg+=d[j+1];sb+=d[j+2];n++}}hg[i]=(d[j]*.3+d[j+1]*.59+d[j+2]*.11)/255}
    if(cut){const a=[sr/n,sg/n,sb/n];for(let i=0;i<S*S;i++){const j=i*4;if(d[j+3]<40){d[j]=a[0];d[j+1]=a[1];d[j+2]=a[2]}}}else for(let i=0;i<S*S;i++)d[i*4+3]=hg[i]*255;
    const nm=new Uint8Array(S*S*4),q=soft[k]*3.4;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,dx=hg[y*S+(x+1)%S]-hg[y*S+(x+S-1)%S],dy=hg[(y+1)%S*S+x]-hg[(y+S-1)%S*S+x];nm[i*4]=C(128-dx*q*127,0,255);nm[i*4+1]=C(128-dy*q*127,0,255);nm[i*4+2]=255;nm[i*4+3]=255}
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,alb);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,k,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer));gl.bindTexture(gl.TEXTURE_2D_ARRAY,nrm);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,k,S,S,1,gl.RGBA,gl.UNSIGNED_BYTE,nm)}
  yield;
  for(const t of[alb,nrm]){gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,0x84FE,aniso)}
  X.alb=alb;X.nrm=nrm;dots();
}
/* sixteen puffs, flames and flares */
function dots(){
  const S=128,A=new Uint8Array(S*4*S*4*4),r=new D.Rng('dots'),NN=D.noise('puff'),put=(k,f)=>{const ox=(k%4)*S,oy=(k>>2)*S,H=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++)H[y*S+x]=f((x+.5)/S*2-1,(y+.5)/S*2-1,x,y);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const h=H[y*S+x],dx=(H[y*S+Math.min(S-1,x+2)]-H[y*S+Math.max(0,x-2)])*2.6,dy=(H[Math.min(S-1,y+2)*S+x]-H[Math.max(0,y-2)*S+x])*2.6,i=((oy+y)*S*4+ox+x)*4;A[i]=C(128-dx*127,0,255);A[i+1]=C(128-dy*127,0,255);A[i+2]=C(h*255,0,255);A[i+3]=C(h*1.35*255,0,255)}};
  for(let k=0;k<4;k++){const L=[...Array(9)].map(()=>{const a=r.r(0,TAU),d=r.r(.05,.46);return[Math.cos(a)*d,Math.sin(a)*d,r.r(.26,.44)]});put(k,(x,y)=>{let v=0;for(const[a,b,R]of L){const q=1-((x-a)**2+(y-b)**2)/(R*R);if(q>0)v=Math.max(v,Math.sqrt(q))}const n=NN.fbm(x*3+k*9,y*3,4)*.5+.5,e=C((1-Math.hypot(x,y))*3,0,1);return C(v*(.5+n*.75)*e-.05,0,1)*.9})}
  for(let k=4;k<8;k++)put(k,(x,y)=>{const R=Math.hypot(x,y),n=NN.fbm(x*2.6+k*7,y*2.6+k*3,5),q=1-R*1.12+n*.8;return C(q*1.25,0,1)*C((1-R)*4,0,1)});
  put(8,(x,y)=>{const R=Math.hypot(x,y);return C(1-R,0,1)**2.2});put(9,(x,y)=>{const R=Math.hypot(x,y);return C(1-Math.abs(R-.82)*7,0,1)*C(1.2-R,0,1)*.8});
  put(10,(x,y)=>{const R=Math.hypot(x,y),n=NN.fbm(x*2+3,y*2+8,4)*.5+.5;return C(1-R,0,1)**1.2*n*.8});put(11,(x,y)=>{const a=Math.atan2(y,x),R=Math.hypot(x,y);return R<.52+.2*Math.sin(a*3+1)+.1*Math.sin(a*5)?.95:0});
  put(12,(x,y)=>{const a=Math.atan2(y,x),R=Math.hypot(x,y),s=Math.abs(Math.cos(a*3))**14*.8+Math.abs(Math.cos(a*2+.5))**20*.5;return C((1-R)*(.25+s)*1.5,0,1)});put(13,(x,y)=>{const n=NN.fbm(x*5,y*1.4+3,4)*.5+.5;return C((1-Math.abs(x)*(1.25-y*.55))*(1-Math.abs(y))*n*2.1,0,1)});
  put(14,(x,y)=>{const R=Math.hypot(x,y);return C(1-R,0,1)**1.1*.75});put(15,(x,y)=>C(1-Math.abs(y)*1.02,0,1)**1.4*C((1-Math.abs(x))*3,0,1));
  X.dots=G3.tex(A,{w:S*4,h:S*4,mip:1})}
/* ---------- meshes and the crowds of copies drawn from them ---------- */
const attr=()=>{gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16)};
G3.mesh=function(k,f){let m=X.mesh.get(k);if(m)return m;const b=new MB();f(b);const q=b.pack();m={n:q.n,big:q.ib instanceof Uint32Array,R:q.R,b:gl.createBuffer(),ib:gl.createBuffer()};gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.bufferData(gl.ARRAY_BUFFER,q.vb,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,q.ib,gl.STATIC_DRAW);X.mesh.set(k,m);return m};
/* one copy: twelve numbers for place and turn, four color bytes, four for wear, glow, seed and dirt */
G3.IS=17;
class Crowd{
  constructor(stat){this.stat=stat;this.L=new Map();this.buf=gl.createBuffer();this.cap=0;this.n=0;this.dirty=true}
  list(m){let l=this.L.get(m);if(!l)this.L.set(m,l={m,a:[],n:0,va:gl.createVertexArray(),at:-1});return l}
  clear(){for(const l of this.L.values())l.n=0}
  /* place, heading, pitch, roll, size (one number or three), color, wear/glow/seed/dirt. Returns its number */
  add(m,x,y,z,a,p,r,s,c,w=0,g=0,sd=0,d=1){const l=this.list(m),i=l.n++,A=l.a,o=i*17,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p),cr=Math.cos(r),sr=Math.sin(r);let sx=s,sy=s,sz=s;if(s.length){sx=s[0];sy=s[1];sz=s[2]}
    A[o]=ca*cp*sx;A[o+1]=(-ca*sp*cr-sa*sr)*sy;A[o+2]=(ca*sp*sr-sa*cr)*sz;A[o+3]=x;A[o+4]=sp*sx;A[o+5]=cp*cr*sy;A[o+6]=-cp*sr*sz;A[o+7]=y;A[o+8]=sa*cp*sx;A[o+9]=(-sa*sp*cr+ca*sr)*sy;A[o+10]=(sa*sp*sr+ca*cr)*sz;A[o+11]=z;A[o+12]=c;A[o+13]=w;A[o+14]=g;A[o+15]=sd;A[o+16]=d;this.dirty=true;return i}
  /* people: place, heading, eight joint numbers, size, color, kind */
  man(m,x,y,z,a,q,s,c){const l=this.list(m),o=l.n++*17,A=l.a;A[o]=x;A[o+1]=y;A[o+2]=z;A[o+3]=a;A[o+4]=q[0];A[o+5]=q[1];A[o+6]=q[2];A[o+7]=q[3];A[o+8]=q[4];A[o+9]=q[5];A[o+10]=q[6];A[o+11]=s;A[o+12]=c;A[o+13]=0;A[o+14]=0;A[o+15]=0;A[o+16]=0;this.dirty=true}
  up(){if(!this.dirty)return;this.dirty=false;let n=0;for(const l of this.L.values()){l.off=n;n+=l.n}this.n=n;if(!n)return;const need=n*17;if(!this.f||this.f.length<need){const k=Math.ceil(need*(this.stat?1:1.5)/17)*17;this.f=new Float32Array(k);this.u=new Uint32Array(this.f.buffer)}
    for(const l of this.L.values()){const o=l.off*17,A=l.a,e=l.n*17,F=this.f,U2=this.u;for(let i=0;i<e;i++)F[o+i]=A[i];for(let i=12;i<e;i+=17)U2[o+i]=A[i]}
    gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);if(this.f.byteLength>this.cap){this.cap=this.f.byteLength;gl.bufferData(gl.ARRAY_BUFFER,this.f,this.stat?gl.STATIC_DRAW:gl.DYNAMIC_DRAW)}else gl.bufferSubData(gl.ARRAY_BUFFER,0,this.f,0,need)}
  /* change one copy in place: burnt trees, broken houses */
  poke(m,i,k,v){const l=this.L.get(m);if(!l)return;l.a[i*17+k]=v;this.dirty=true}
  draw(only){this.up();for(const l of this.L.values()){if(!l.n||(only&&!only(l.m)))continue;gl.bindVertexArray(l.va);if(l.at!==l.off){l.at=l.off;gl.bindBuffer(gl.ARRAY_BUFFER,l.m.b);attr();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,l.m.ib);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);const o=l.off*68;for(let i=0;i<3;i++){gl.enableVertexAttribArray(3+i);gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,68,o+i*16);gl.vertexAttribDivisor(3+i,1)}gl.enableVertexAttribArray(6);gl.vertexAttribPointer(6,4,gl.UNSIGNED_BYTE,true,68,o+48);gl.vertexAttribDivisor(6,1);gl.enableVertexAttribArray(7);gl.vertexAttribPointer(7,4,gl.FLOAT,false,68,o+52);gl.vertexAttribDivisor(7,1)}
      gl.drawElementsInstanced(gl.TRIANGLES,l.m.n,l.m.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0,l.n);G3.calls++;G3.tris+=l.m.n/3*l.n}gl.bindVertexArray(null)}
  free(){gl.deleteBuffer(this.buf);for(const l of this.L.values())gl.deleteVertexArray(l.va);this.L.clear()}
}
G3.Crowd=Crowd;G3.rgb=(h,a=255)=>typeof h==='string'?(parseInt(h.slice(1,3),16)|parseInt(h.slice(3,5),16)<<8|parseInt(h.slice(5,7),16)<<16|a<<24)>>>0:((h>>16&255)|(h>>8&255)<<8|(h&255)<<16|a<<24)>>>0;
/* small flat copies: marks, pools of light, puffs, rings. sz numbers per copy */
class Flock{
  constructor(sz,layout){this.sz=sz;this.f=new Float32Array(sz*256);this.u=new Uint8Array(this.f.buffer);this.n=0;this.b=gl.createBuffer();this.cap=0;this.va=gl.createVertexArray();gl.bindVertexArray(this.va);gl.bindBuffer(gl.ARRAY_BUFFER,X.quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);let o=0;layout.forEach((k,i)=>{gl.enableVertexAttribArray(i+1);if(k==='f')gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,sz*4,o),o+=16;else gl.vertexAttribPointer(i+1,4,gl.UNSIGNED_BYTE,true,sz*4,o),o+=4;gl.vertexAttribDivisor(i+1,1)});gl.bindVertexArray(null)}
  grow(){if((this.n+1)*this.sz>this.f.length){const f=new Float32Array(this.f.length*2);f.set(this.f);this.f=f;this.u=new Uint8Array(f.buffer)}return this.n++*this.sz}
  put(){const o=this.grow();for(let i=0;i<arguments.length;i++)this.f[o+i]=arguments[i]}
  draw(){if(!this.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.b);if(this.f.byteLength>this.cap){this.cap=this.f.byteLength;gl.bufferData(gl.ARRAY_BUFFER,this.f,gl.DYNAMIC_DRAW)}else gl.bufferSubData(gl.ARRAY_BUFFER,0,this.f,0,this.n*this.sz);gl.bindVertexArray(this.va);gl.drawArraysInstanced(gl.TRIANGLES,0,6,this.n);gl.bindVertexArray(null);G3.calls++;this.n=0}
  free(){gl.deleteBuffer(this.b);gl.deleteVertexArray(this.va)}
}
G3.Flock=Flock;
/* ---------- picture targets ---------- */
const R={w:0,h:0,s:-1};
function target(w,h,fmt){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt||gl.RGBA16F,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,fb,w,h}}
G3.target=target;
function wipe(){for(const k of['ms','one'])if(R[k]){gl.deleteFramebuffer(R[k].fb);if(R[k].t)gl.deleteTexture(R[k].t);for(const b of R[k].rb||[])gl.deleteRenderbuffer(b);R[k]=null}for(const b of R.bl||[]){gl.deleteFramebuffer(b.fb);gl.deleteTexture(b.t)}R.bl=[]}
function targets(w,h,want){if(R.w===w&&R.h===h&&R.s===want)return;wipe();R.w=w;R.h=h;R.s=want;if(!hdr)return;const rb=(f,s)=>{const b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);if(s)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,f,w,h);return b};
  R.one=target(w,h);const s=Math.min(want,maxS);if(s>1){const a=rb(gl.RGBA16F,s),b=rb(gl.DEPTH_COMPONENT24,s),fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,a);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,b);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)R.ms={fb,rb:[a,b]};else{gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(a);gl.deleteRenderbuffer(b)}gl.getError()}
  if(!R.ms){const b=rb(gl.DEPTH_COMPONENT24,0);gl.bindFramebuffer(gl.FRAMEBUFFER,R.one.fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,b);R.one.rb=[b]}
  let x=w,y=h;R.bl=[];for(let i=0;i<5;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);R.bl.push(target(x,y))}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
/* ---------- one frame, step by step ---------- */
const use=p=>{gl.useProgram(p.p);return p.u};
G3.P=P;G3.X=X;G3.calls=0;G3.tris=0;
/* F: the numbers every shader reads */
G3.begin=function(F){U.set(F.vp,0);U.set(F.s0,16);U.set(F.s1,32);['cam','sun','sunC','sky','gnd','fog','hz','pr','gr','hr','wind','x0','x1','t0','t1','ca','cb','cc'].forEach((k,i)=>U.set(F[k],48+i*4));gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,U);G3.calls=G3.tris=0;gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW)};
G3.shadow=function(k,size,m,f){const o=k?X.sh1:X.sh0;bind(2+k,gl.TEXTURE_2D,null);fitDepth(o,size);gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.viewport(0,0,size,size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2.5);gl.disable(gl.CULL_FACE);bind(0,gl.TEXTURE_2D_ARRAY,X.alb);f(p=>{const u=use(p);gl.uniformMatrix4fv(u.uPV,false,m);return u});gl.enable(gl.CULL_FACE);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
G3.bindAll=function(T){bind(0,gl.TEXTURE_2D_ARRAY,X.alb);bind(1,gl.TEXTURE_2D_ARRAY,X.nrm);bind(2,gl.TEXTURE_2D,X.sh0.t);bind(3,gl.TEXTURE_2D,X.sh1.t);bind(4,gl.TEXTURE_2D,T.glow);bind(5,gl.TEXTURE_2D,T.paint);bind(6,gl.TEXTURE_2D,T.kind);bind(7,gl.TEXTURE_2D,T.mask);bind(8,gl.TEXTURE_2D,T.ht);bind(9,gl.TEXTURE_2D,X.dots)};
G3.scene=function(w,h,samples,clear){targets(w,h,samples);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const fb=hdr?(R.ms||R.one).fb:null;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.clearColor(clear[0],clear[1],clear[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return p=>{const u=use(p);if(u.uPV)gl.uniformMatrix4fv(u.uPV,false,U.subarray(0,16));return u}};
G3.into=function(o,f){gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.viewport(0,0,o.w,o.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);f(use);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
G3.finish=function(g){const{w,h}=R;if(!hdr)return;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(R.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.ms.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.one.fb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)}
  gl.bindVertexArray(empty);const go=(o,src,u,tw,th)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.fb:null);gl.viewport(0,0,o?o.w:w,o?o.h:h);bind(10,gl.TEXTURE_2D,src);if(u.uT)gl.uniform2f(u.uT,1/tw,1/th);gl.drawArrays(gl.TRIANGLES,0,3)};
  let u=use(P.down);R.bl.forEach((o,i)=>{const s=i?R.bl[i-1]:R.one;gl.uniform1f(u.uThr,i?0:g.thr);go(o,s.t,u,s.w,s.h)});
  u=use(P.up);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=R.bl.length-1;i>0;i--)go(R.bl[i-1],R.bl[i].t,u,R.bl[i].w,R.bl[i].h);gl.disable(gl.BLEND);
  u=use(P.last);gl.uniform4fv(u.uGr,g.gr);gl.uniform4fv(u.uLf,g.lift);gl.uniform4fv(u.uGn,g.gain);bind(11,gl.TEXTURE_2D,R.bl[0].t);go(null,R.one.t,u);gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE)};
G3.full=()=>{gl.bindVertexArray(empty)};
/* small pictures of single models for cards: true brightness, read back as numbers */
G3.shotF=function(w,h,f){const o=target(w,h),b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,o.fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,b);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);bind(0,gl.TEXTURE_2D_ARRAY,X.alb);bind(1,gl.TEXTURE_2D_ARRAY,X.nrm);bind(2,gl.TEXTURE_2D,X.sh0.t);bind(3,gl.TEXTURE_2D,X.sh1.t);bind(4,gl.TEXTURE_2D,X.black);gl.getError();
  f(p=>{const u=use(p);if(u.uPV)gl.uniformMatrix4fv(u.uPV,false,U.subarray(0,16));return u});const A=new Float32Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,A);const bad=gl.getError();gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(o.fb);gl.deleteTexture(o.t);gl.deleteRenderbuffer(b);return bad?null:A};
})(globalThis.D=globalThis.D||{});
