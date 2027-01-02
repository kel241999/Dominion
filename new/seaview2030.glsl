Shader text for invasions from the sea. seaview2030.py puts "land" and "paint" into the shared shaders and hands the rest to
seaview2030.js as G3.TIDE. Everything above the first section is only a note.

//@ surf
/* The surf, the same numbers for the water, the sand and (in seaview2030.js) the boats. d: how far out at sea, below zero up the
   beach. a: place along the beach. One breaker after another walks in, falls over, and its last water runs up the sand */
const float SLAM=46.,SPER=5.4;
float swob(float a){return sin(a*.0131+1.3)*.40+sin(a*.0307+4.)*.19+sin(a*.071)*.06;}
float sbig(float n,float a){return clamp(.58+.30*sin(a*.0173+n*2.4)+.28*sin(a*.0412+n*4.1+1.),.05,1.);}
/* how far the water of breaker n runs up, and how far it is now. v: time since it arrived, in periods */
float srun(float n,float a){return 6.+14.*sbig(n,a)+1.5*sin(a*.19+n*1.7)+.8*sin(a*.43+n*3.1);}
float sedge(float v){return v<.34?sin(v*4.62):1.-pow((v-.34)/.66,1.7);}
//@ land
 /* the beach: sand that the sea has wetted, a film of water that mirrors the sky, lace left behind by the last wave.
    uTide side of the sea, 1 while there is one, damp and dark, time */
 vec3 shore=vec3(0.);if(uTide.y>.5){vec2 h3=texture(uHt,hu).rg;float s=-h3.g;if(s<62.){
  float j=(so.a-.5)*2.6+(mid.a-.5)*3.,q0=uTide.w/SPER+swob(vW.x),n0=floor(q0),v=q0-n0,a0=srun(n0,vW.x),a1=srun(n0-1.,vW.x),cur=a0*(v<.34?sedge(v):1.);
  vec3 sand=uG[4]*(so.rgb*.5+.75)*mix(1.,.62,step(.5,uGk.y));float damp=smoothstep(33.,22.,s+j*2.2),under=smoothstep(-1.,6.,-s);
  float m1=smoothstep(cur+.4,cur-3.5,s+j*.5)*(1.-.34*v),m2=smoothstep(a1+.4,a1-5.,s+j*.5)*(.62-.48*v),mir=max(m1,m2)*(1.-under);
  /* snow does not last where the waves reach */b=mix(b,sand,max(damp,under)*max(uGk.y,smoothstep(.0,.3,1.-m.b)));
  b*=mix(1.,.56,damp*(1.-.25*uTide.z));b*=mix(1.,.80,mir);b=mix(b,b*vec3(.62,.86,.86),under);ro=mix(mix(ro,.50,damp),.14,mir);sp=mix(sp,.05,mir);q*=1.-.88*max(mir,under*.6);nn*=1.-mir;cr=0.;
  float la=texture(uAlb,vec3(vW.xz*.041+.2,10.)).a,lb=texture(uAlb,vec3(vW.xz*.067-.1,10.)).a,lace=(1.-smoothstep(0.,.11,abs(la-lb)))*(.35+.65*so.a);
  float line=exp(-(s+j*.4-a1)*(s+j*.4-a1)*.7)*(1.-v)*.55+exp(-(s+j*.4-a0)*(s+j*.4-a0)*.9)*smoothstep(.34,.5,v)*.75,left=lace*m1*smoothstep(.34,.55,v)*(1.-v)*1.1;
  b=mix(b,vec3(.62,.66,.68),clamp(line*(.35+.65*gr.a)+left*.55,0.,.8)*(1.-under));
  vec3 V=normalize(uCam.xyz-vW),M=normalize(vec3((la-.5)*.07+q.x*.05,1.,(lb-.5)*.07+q.y*.05)),R2=reflect(-V,M);float f=.07+.93*pow(1.-max(dot(M,V),0.),4.),cl=texture(uAlb,vec3((vW.xz+R2.xz/max(R2.y,.3)*260.)*.0021+uWind.xy*uCam.w*.0042,10.)).a;
  shore=(sky(R2)*mix(.72,1.22,smoothstep(.35,.66,cl))+uSunC.rgb*pow(max(dot(R2,uSun.xyz),0.),90.)*2.2*shade(vW,M))*f*mir*1.5;}}
//@ paint
 else if(m==47){/* ship's paint: plates and seams, rust that runs down from the edges, a dark line where the water stands */
  vec2 pu=abs(nl.y)>.6?vL.xz:abs(nl.x)>.7?vL.zy:vL.xy,ce=pu/vec2(6.2,2.9);ce.x+=mod(floor(ce.y),2.)*.5;vec2 f=fract(ce),w=fwidth(ce);float nr=smoothstep(.42,.10,max(w.x,w.y));vec2 ed=min(f,1.-f)*vec2(6.2,2.9);float ln=smoothstep(.02,.11+max(w.x*6.2,w.y*2.9),min(ed.x,ed.y));
  vec4 a=texture(uAlb,vec3(pu*.043+vD.z,5.)),r=texture(uAlb,vec3(pu.x*.21+vD.z*3.,pu.y*.020,2.));b*=.78+a.a*.44;b*=mix(1.,mix(.66,1.,ln)*(.94+.12*h11(floor(ce)+floor(vD.z*19.))),nr);
  float run=smoothstep(.60,.80,r.a)*(1.-smoothstep(.25,.7,abs(nl.y)))*vC.a*3.;b=mix(b,vec3(.155,.066,.028),clamp(run,0.,.55));ro=.56;sp=.045;nn=vec3((1.-ln)*.16*nr);}
 else if(m==48){/* black rubber with water on it */b*=.75+.5*texture(uAlb,vec3(vL.xy*.12+vL.z*.07,2.)).a;ro=.38;sp=.05;}
//@ vsea
layout(location=0)in vec2 aP;uniform sampler2D uHt;uniform vec4 uSea;out vec3 vW;out vec4 vS;
/* uSea side of the sea (+1 toward +z), height of the swell, strength of the surf, time. vS slope x and z, height, how far out */
const vec4 SA=vec4(.58,.40,.25,.15),SK=vec4(.0654,.1030,.1610,.2510);const vec2 SD[4]=vec2[4](vec2(.10,-.995),vec2(-.52,-.854),vec2(.78,-.626),vec2(-.95,-.312));
void main(){vec2 p=aP,g=vec2(0.);vec4 q=textureLod(uHt,(p-uHR.xy)*uHR.zw,0.);float d=q.g,t=uSea.w,h=0.;
 float e=1.-smoothstep(0.,170.,max(max(-180.-p.x,p.x-700.),max(-280.-p.y,p.y-880.))),a=smoothstep(4.,110.,d)*uSea.y*e;
 for(int i=0;i<4;i++){vec2 w=SD[i]*vec2(1.,uSea.x);float f=dot(w,p)*SK[i]-sqrt(SK[i]*7.3)*t+float(i)*1.9;h+=SA[i]*sin(f);g+=w*(SA[i]*SK[i]*cos(f));}h*=a;g*=a;
 float P=d/SLAM+t/SPER+swob(p.x),n=floor(P),u=P-n,b0=u*SLAM,b1=SLAM-b0,en=smoothstep(140.,64.,d)*smoothstep(-5.,18.,d)*uSea.z*2.3,c0=en*sbig(n,p.x)*exp(-b0*b0/130.),c1=en*sbig(n+1.,p.x)*exp(-b1*b1/40.);
 h+=c0+c1;g.y+=uSea.x*(b1/20.*c1-b0/65.*c0);float y=-2.2+h;if(d<10.)y=max(y,q.r+.34);
 vW=vec3(p.x,y,p.y);vS=vec4(g,h,d);gl_Position=uVP*vec4(vW,1.);if(d<10.)gl_Position.z-=gl_Position.w*.00025;}
//@ fsea
in vec3 vW;in vec4 vS;uniform sampler2D uHt,uWake;uniform vec4 uC0,uC1,uC2,uSea,uWr,uWk;
/* uC0 shallow water and how bright foam is, uC1 open water and glitter, uC2 the deep and how many white caps
   uWr the sheet of wakes: x0, z0, 1/w, 1/h.  uWk wind x and z, rain, how clear the shallows are */
void main(){vec2 p=vW.xz;float t=uSea.w;vec2 hq=texture(uHt,(p-uHR.xy)*uHR.zw).rg;float d=hq.g,dp=vW.y-hq.r;vec2 w=uWk.xy*t;
 vec4 m1=texture(uNrm,vec3(p*.019-w*.010,3.)),m2=texture(uNrm,vec3(p.yx*.043+w*.013+.3,10.));vec2 n=m1.xy+m2.xy-1.;
 float f1=texture(uAlb,vec3(p*.031+n*.05-w*.0012,10.)).a,f3=texture(uAlb,vec3(p*.15+n*.03,1.)).a;
#ifndef LITE
 vec2 n2=texture(uNrm,vec3(p*.105-w*.034,3.)).xy+texture(uNrm,vec3(p.yx*.23+w*.05+.7,3.)).xy-1.;float f2=texture(uAlb,vec3(p*.047-n*.04+vec2(.37,.11)+w*.002,10.)).a;
#else
 vec2 n2=n.yx;float f2=f3;
#endif
 float vein=1.-smoothstep(0.,.10,abs(f1-f2)),j=(f1-.5)*8.+(f3-.5)*4.;
 /* the edge of the water on the sand */float q0=t/SPER+swob(p.x),n0=floor(q0),v=q0-n0,film=srun(n0,p.x)*sedge(v)+d+(f3-.5)*2.4;if(d<0.&&film<0.)discard;
 vec4 wk=texture(uWake,(p-uWr.xy)*uWr.zw);if(any(greaterThan(abs((p-uWr.xy)*uWr.zw-.5),vec2(.497))))wk=vec4(0.);
 float open=smoothstep(4.,80.,d),ch=mix(.07,.30,open)*(1.-.35*wk.g),pool=smoothstep(0.,1.2,dp);
 vec3 N=normalize(vec3(-vS.x+n.x*ch+n2.x*ch*.45,1.,-vS.y+n.y*ch+n2.y*ch*.45)),V=normalize(uCam.xyz-vW);float fr=.02+.98*pow(clamp(1.-dot(N,V),0.,1.),5.),k=shade(vW,vec3(0.,1.,0.))*cloud(vW);
 /* color by depth, lighter in the crests */float cr=clamp(vS.z*.22+.10+(f1-.5)*.30,0.,1.);
 vec3 c=mix(uC0.rgb,uC1.rgb,1.-exp(-max(dp-.4,0.)*.27));c=mix(c,uC2.rgb,1.-exp(-max(dp-1.5,0.)*.090));c=mix(c,uC1.rgb*1.5,cr*.55*open);
 /* breakers: light shines through the steep face, then it falls over */
 float P=(d+j*.34)/SLAM+q0,n1=floor(P),u=P-n1,b0=u*SLAM,b1=SLAM-b0,s0=sbig(n1,p.x),s1=sbig(n1+1.,p.x),B0=28.+46.*s0,B1=28.+46.*s1,in0=smoothstep(-4.,4.,d),k0=smoothstep(B0+12.,B0-8.,d+j)*in0*uSea.z,k1=smoothstep(135.,70.,d)*in0*uSea.z*s1;
 c=mix(c,uC0.rgb*1.35+.012,smoothstep(14.,1.,b1)*k1*mix(.34,.78,smoothstep(B1+22.,B1-6.,d+j)));c=mix(c,uC0.rgb*1.25+.010,exp(-b0*.20)*smoothstep(135.,70.,d)*in0*uSea.z*s0*.34);c*=1.-.30*smoothstep(9.,0.,b1)*smoothstep(B1+12.,B1-8.,d+j)*in0;
 float roll=k0*exp(-b0*.105)*(.55+.75*f3)*(.55+.60*s0),tail=k0*exp(-b0*.030)*(vein*.62+.10);
 vec3 q=c*(uSkyC.rgb*.9+uSunC.rgb*max(uSun.y,0.)*k*.78);
#ifndef LITE
 /* nets of light on the bottom */{float a=texture(uAlb,vec3(p*.060+n*.05+w*.006,10.)).a,b=texture(uAlb,vec3(p*.071-n*.05-w*.007+.5,10.)).a;q+=uSunC.rgb*k*vec3(.55,.80,.66)*(1.-smoothstep(0.,.09,abs(a-b)))*smoothstep(.15,1.,dp)*exp(-dp*.55)*.16;}
#endif
 q*=1.+clamp(-(vS.x*uSun.x+vS.y*uSun.z)*5.+(n.x*uSun.x+n.y*uSun.z)*.55*open+(f1-.5)*.34*open,-.34,.60);
 q+=(c+.008)*lamp(vW,vec3(0.,1.,0.))*mix(1.,.4,uGndC.w);
 vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 sk=sky(r);q=mix(q,sk,fr*(.95-.5*wk.r));
 /* glitter */vec3 N2=normalize(vec3(-vS.x+n.x*ch*1.1+n2.x*mix(.18,.52,open),1.,-vS.y+n.y*ch*1.1+n2.y*mix(.18,.52,open)));q+=uSunC.rgb*k*min(sun2030(N2,V,uSun.xyz,vec3(.021),.19+.1*wk.r)*uC1.w,vec3(2.2));
#ifdef NIGHT3
 {vec3 hw=hot2030(vW,vec3(0.,1.,0.),0.);q+=(c+.01)*hw*.55;if(gHot.r+gHot.g+gHot.b>.004)q+=gHot*sun2030(N2,V,normalize(gDir+vec3(0.,1e-4,0.)),vec3(.03),.24)*1.6;
  if(uGndC.w>.5)q+=mirror(vW,normalize(vec3(N.x*.55,1.,N.z*.55)),V)*.5;}
#endif
 /* foam is lace, not paint. It closes up only where the water has just been churned */
 vec3 wh=(uSkyC.rgb+uSunC.rgb*k*.74+lamp(vW,vec3(0.,1.,0.))*.8)*uC0.w*(.66+.60*f3);
#ifdef NIGHT3
 wh+=hot2030(vW,vec3(0.,1.,0.),0.)*uC0.w*.7;
#endif
 float pa=f1*.5+f2*.3+f3*.28,wake=smoothstep(0.,.42,wk.r*1.05-pa*.92)*.86+wk.r*wk.r*.25,cap=smoothstep(.55,1.15,vS.z/max(uSea.y,.3)+(f2-.5)*1.3)*smoothstep(.42,.78,f3*.55+vein*.5)*uC2.w*open;
 float up=v<.34?1.:1.-(v-.34)/.66,rim=d<9.?(smoothstep(3.6,.3,film)*mix(.35,1.,up)+vein*smoothstep(15.,1.,film)*.55*up)*smoothstep(9.,2.,d):0.;
 float fo=clamp(roll+tail+wake+cap+rim*.9,0.,.94);c=mix(c,uC0.rgb*1.2,0.);q=mix(q,mix(q,uC0.rgb*(uSkyC.rgb+uSunC.rgb*k*.6)*1.2,.8),clamp(wk.g*.55,0.,.5)*(1.-fo));q=mix(q,wh,fo);
 /* oil lies flat and dark, with a shimmer */q=mix(q,q*.30+sk*.07*(.6+.8*vec3(f1,f2,1.-f1)),clamp(wk.b*1.5,0.,.82)*(1.-fo));
 /* rain */if(uWk.z>0.){float z=smoothstep(.70,.80,texture(uAlb,vec3(p*.34+vec2(t*.9,-t*.7),1.)).a)*uWk.z;q+=(uSkyC.rgb+uSunC.rgb*.3)*z*.20;}
 float a=1.-exp(-max(dp,0.)*uWk.w);a=mix(a,1.,smoothstep(7.,15.,dp));if(d<7.)a=mix(a,max(a,.20+.18*up)*smoothstep(0.,1.6,film),smoothstep(7.,1.,d));a=max(a,fo);
 o=vec4(fin(mix(q,haze(q,vW),mix(.42,1.,smoothstep(900.,2400.,length(vW-uCam.xyz))))),clamp(a,0.,1.));}
//@ vwake
layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;uniform vec4 uWr;out vec2 vU;flat out vec4 vB;
void main(){vU=aP;vB=iB;if(iB.x<0.){gl_Position=vec4(aP,0.,1.);return;}float c=cos(iA.w),s=sin(iA.w);vec2 q=aP*vec2(iA.z,iB.x),w=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+iA.xy;gl_Position=vec4((w-uWr.xy)*uWr.zw*2.-1.,0.,1.);}
//@ fwake
in vec2 vU;flat in vec4 vB;layout(location=0)out vec4 o;void main(){float r=dot(vU,vU);if(vB.x<0.){o=vec4(vB.yzw,0.);return;}if(r>1.)discard;o=vec4(vB.yzw*(1.-r)*(1.-r*.4),0.);}
