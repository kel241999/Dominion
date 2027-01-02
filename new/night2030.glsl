//@ block
layout(std140)uniform Nt{mat4 uFM;vec4 uFp[3],uFc[3],uLp[6],uLc[6],uNa,uNb,uNc,uGe[3];};
//@ pools
/* light lying on the ground, in light units */
vec3 pool(vec2 p){vec3 g=texture(uGlow,(p-uGR.xy)*uGR.zw).rgb;
#ifdef LDR
 g*=g*8.;
#endif
 return g;}
/* A wall looks at the ground in front of it, so the side turned to a lamp is the bright one.
   The shoulder keeps detail where many lamps meet */
vec3 lamp(vec3 w,vec3 N){vec3 e=pool(w.xz+N.xz*7.);float peak=max(e.r,max(e.g,e.b));
 return e*(.47+.53*max(0.,N.y))*exp(-max(w.y,0.)*.035)/(1.+peak*.42);}
/* Colored lights in something wet. What shines up there is looked up along the mirrored ray at three heights,
   which draws every light out toward the eye, the way a wet street does */
vec3 mirror(vec3 w,vec3 N,vec3 V){vec3 R=reflect(-V,N);vec2 s=R.xz/max(R.y,.24);vec3 a=pool(w.xz+s*5.)*.48+pool(w.xz+s*13.)*.32+pool(w.xz+s*27.)*.20;float m=max(a.r,max(a.g,a.b));return a*(.10+.9*m/(.6+m));}
//@ hot
/* uNa near lights, flares, sharpness of the flare's shadow (0: none), damp streets.  uNb edge of moonlight, team glow, window gain, lightning
   uFp star xyz, 1/reach^2.  uFc color, 1/core^2.  uLp, uLc the same for flashes and fires
   Most of the light comes from gDir and adds up to gHot: that is what metal and wet ground shine with */
vec3 gDir=vec3(0.),gHot=vec3(0.);
float veil(vec3 w,vec3 N){if(uNa.z<=0.)return 1.;vec4 q=uFM*vec4(w+N*1.2,1.);if(q.w<=0.)return 1.;vec3 p=q.xyz/q.w;float e=max(abs(p.x),abs(p.y));
 if(e>.985||p.z>.9999)return 1.;return mix(tap(uShF,p*.5+.5,uNa.z),1.,smoothstep(.88,.985,e));}
vec3 hot2030(vec3 w,vec3 N,float th){vec3 c=vec3(0.);gDir=vec3(0.);gHot=vec3(0.);
 for(int i=0;i<3;i++){if(float(i)>=uNa.y)break;vec3 d=uFp[i].xyz-w;float q=dot(d,d),e=max(0.,1.-q*uFp[i].w);if(e<=0.)continue;
  float l=inversesqrt(q+.01),n=dot(N,d)*l;n=th>0.?max(n*.62+.38,0.):max(n,0.);float a=e*e/(1.+q*uFc[i].w);if(i==0&&a*n>.0005)a*=veil(w,N);
  vec3 g=uFc[i].rgb*a;c+=g*n;gHot+=g;gDir+=d*l*(g.r+g.g+g.b);}
 for(int i=0;i<6;i++){if(float(i)>=uNa.x)break;vec3 d=uLp[i].xyz-w;float q=dot(d,d),e=max(0.,1.-q*uLp[i].w);if(e<=0.)continue;
  float l=inversesqrt(q+.01),n=max((dot(N,d)*l+.28)/1.28,0.);vec3 g=uLc[i].rgb*(e*e/(1.+q*uLc[i].w));c+=g*n;gHot+=g;gDir+=d*l*(g.r+g.g+g.b);}
 return c;}
/* A thin cool edge, so that troops and machines stand out of the dark */
vec3 rim2030(vec3 N,vec3 w,float k){vec3 V=normalize(uCam.xyz-w);float f=1.-max(dot(N,V),0.);f*=f;return uSunC.rgb*(f*(.25+.75*max(dot(N,uSun.xyz)*.6+.4,0.))+.35*max(dot(N,uSun.xyz),0.)*shade(w,N))*k*uNb.x;}
/* uGe the generators of a mission: place, 1 while it runs, 1 when there is one. A street is fed by the nearest */
float feed2030(vec2 p){float m=1e9,k=1.;for(int i=0;i<3;i++){if(uGe[i].w<.5)break;vec2 d=uGe[i].xy-p;float q=dot(d,d);if(q<m){m=q;k=uGe[i].z;}}return k;}
//@ dark
 if(!(e.r+e.g+e.b<900.))e=vec3(0.);/* a look along the wall of a room can miss every wall there is */
 /* after dark: moonlight on the edges of troops and machines, their colors glow a little, windows and lamps burn brighter */
 if(uGndC.w>.5){
#ifdef MAN
  e+=rim2030(N,vW,1.25)*(b*3.+.05);if(m==16)e+=b*uNb.y*1.4;
#else
  if(m==1||m==2||m==16||m==14)e+=rim2030(N,vW,1.-vD.x)*(b*2.2+.035);if(m==16&&vD.w>0.&&vD.w<.999)e+=b*uNb.y*(1.-vD.x);
  if(m==36||m==18)e*=uNb.z;if(uGe[0].w>.5&&(m==17||m==18||m==36||m>=41&&m<=43))e*=feed2030(vW.xz);
#endif
 }
//@ wetland
 if(uX1.w>.5&&(wt>.01||uNa.w>0.)){
  /* paved ground is a little damp at night even when it is dry elsewhere, and a mirror in the rain */
  float hard=(k.r+k.b*.6)*p.a,wet=max(wt,uNa.w*(.75+.5*(mid.a-.5))),damp=clamp(wet*(.50+mid.a)*hard,0.,1.);
  ro=mix(ro,min(ro,.27),damp);sp=mix(sp,.044,k.r*p.a);b*=1.-(.16+.34*wt)*damp;ro=clamp(ro+.08*(gr.a-.5),.17,1.);
  if(uGndC.w>.5&&damp>.02){vec3 V=normalize(uCam.xyz-vW);float pud=smoothstep(.50,.60,mid.a*.62+so.a*.46);
   shine=mirror(vW,normalize(vec3((gr.a-.5)*.12+q.x*.06,1.,(so.a-.5)*.12+q.y*.06)),V)*damp*mix(.12,.10+.62*pud,wt)*(.6+.8*gr.a);}
 }else if(uX1.w>.5){float asphalt=k.r*p.a;sp=mix(sp,.044,asphalt);ro=clamp(ro+.08*(gr.a-.5),.17,1.);}
//@ air
/* what flares and flashes throw on something that floats: smoke, rain */
vec3 air2030(vec3 p){vec3 c=vec3(0.);
 for(int i=0;i<3;i++){if(float(i)>=uNa.y)break;vec3 d=uFp[i].xyz-p;float q=dot(d,d),e=max(0.,1.-q*uFp[i].w);c+=uFc[i].rgb*(e*e/(1.+q*uFc[i].w));}
 for(int i=0;i<6;i++){if(float(i)>=uNa.x)break;vec3 d=uLp[i].xyz-p;float q=dot(d,d),e=max(0.,1.-q*uLp[i].w);c+=uLc[i].rgb*(e*e/(1.+q*uLc[i].w));}
 return c;}
//@ sea
 /* Every light is broken by the waves: it shines where a wave happens to lean the right way. glint says how well it does */
#define glint(d,k) exp(-dot(d,d)*k)
 vec2 m1=texture(uNrm,vec3(vW.xz*.083+uFlow*t*2.6,10.)).xy+texture(uNrm,vec3(vW.zx*.137-uFlow*t*2.1,3.)).xy-1.,wv=N.xz/N.y,fw=wv*1.15+m1*(.95+ch);
 /* flashes and flares: a little goes into the water, most of it comes back from the surface */
 vec3 hw=hot2030(vW,vec3(0.,1.,0.),0.);q+=c*hw*.5;if(gHot.r+gHot.g+gHot.b>.004){vec3 H=normalize(V+normalize(gDir+vec3(0.,1e-4,0.)));vec2 d=H.xz/H.y;q+=gHot*(glint(fw-d,70.)*1.5+glint(wv*.6-d,16.)*.07);}
 if(uGndC.w>.5){/* the moon lies broken on the sea, and every light ashore draws a streak over it */
  vec3 H=normalize(V+uSun.xyz);vec2 d=H.xz/H.y;q*=vec3(.62,.60,.56);q+=uSunC.rgb*vec3(1.25,1.1,.9)*k*(glint(fw-d,130.)*5.*uX1.w+glint(fw-d,26.)*.10+glint(wv-d,10.)*.014);
  q+=mirror(vW,normalize(vec3(n.x*ch*.7,1.,n.y*ch*.7)),V)*.4;}
//@ poolv
layout(location=0)in vec2 aP;layout(location=1)in vec4 iA;layout(location=2)in vec4 iB;out vec2 vU;flat out vec4 vC;flat out float vK;void main(){vU=aP;vC=iB;vK=iA.w;gl_Position=vec4((iA.xy+aP*iA.z-uGR.xy)*uGR.zw*2.-1.,0.,1.);}
//@ poolf
precision highp float;in vec2 vU;flat in vec4 vC;flat in float vK;layout(location=0)out vec4 o;
/* vK: how much of the light stays close to the lamp */
void main(){float r=dot(vU,vU);if(r>1.)discard;float k=(1.-r)*(1.-r)/(1.+r*vK);vec3 e=max(vC.rgb*vC.a,0.)*k;
#ifdef LDR
 o=vec4(sqrt(e/9.),1.);
#else
 o=vec4(e*.889,1.);
#endif
}
//@ down
precision highp float;uniform sampler2D uTex;uniform vec2 uT;uniform float uThr;in vec2 vU;layout(location=0)out vec4 o;
float top(vec3 c){return max(c.r,max(c.g,c.b));}
/* The first step keeps what is brighter than the threshold, with a soft knee. Single hot dots weigh less there, or a far lamp would
   flicker. Alpha carries the plain brightness of the scene for the eye (see night2030.js) */
void main(){vec4 a=texture(uTex,vU-uT),b=texture(uTex,vU+vec2(uT.x,-uT.y)),c=texture(uTex,vU+vec2(-uT.x,uT.y)),d=texture(uTex,vU+uT);
 if(uThr<=0.){o=(a+b+c+d)*.25;return;}
 vec4 w=1./(1.+vec4(top(a.rgb),top(b.rgb),top(c.rgb),top(d.rgb))*.6);vec3 r=min((a.rgb*w.x+b.rgb*w.y+c.rgb*w.z+d.rgb*w.w)/dot(w,vec4(1.)),vec3(30.));
 float l=top(r),k=clamp(l-uThr*.5,0.,uThr);k=max(k*k/(2.*uThr),l-uThr)/max(l,1e-4);
 o=vec4(r*k,min(dot(a.rgb+b.rgb+c.rgb+d.rgb,vec3(.2126,.7152,.0722))*.25,6.));}
//@ lastv
uniform highp sampler2D uEye;out vec2 vU;flat out float vE;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;vE=texelFetch(uEye,ivec2(0),0).r;gl_Position=vec4(p,0.,1.);}
//@ last
precision highp float;uniform sampler2D uTex,uBl,uAo;uniform highp sampler2D uDep;uniform vec4 uGr,uLf,uGn,uFx,uAq,uGa,uGb,uGc;in vec2 vU;flat in float vE;layout(location=0)out vec4 o;
/* uGr color, contrast, dark corners, bloom.  uGa what shadows lean to, black point.  uGb what lights lean to, where they begin
   uGc vibrance, how much of its hue a bright light keeps, wide color screen, grass guard */
const vec3 Y=vec3(.2126,.7152,.0722);
vec3 film(vec3 c){return(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);}
void main(){vec4 c4=texture(uTex,vU);vec3 c=c4.rgb;
 /* sharper, but never beyond what its neighbors allow */if(uFx.y>0.){vec2 t=uFx.zw;vec3 a=texture(uTex,vU+vec2(t.x,0.)).rgb,b=texture(uTex,vU-vec2(t.x,0.)).rgb,d=texture(uTex,vU+vec2(0.,t.y)).rgb,e=texture(uTex,vU-vec2(0.,t.y)).rgb,lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*uFx.y*.25,lo*.86,hi*1.12);}
 /* the shade lies on solid things only: smoke and water in front of them (kept in alpha) stay as they are */if(uFx.x>0.){float z=uAq.y/(texture(uDep,vU).r*2.-1.+uAq.x)/uAq.z;vec2 s=vec2(textureSize(uAo,0)),q=vU*s-.5,f=fract(q);q=(floor(q)+.5)/s;float w=0.,v=0.;for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1);vec4 t=texture(uAo,q+k/s);vec2 g=mix(1.-f,f,k);float p=g.x*g.y*(.002+max(0.,1.-abs(t.g+t.b/255.-z)*300.));v+=t.r*p;w+=p;}v/=w;v=mix(1.,v,uFx.x*(1.-clamp(c4.a,0.,1.)));c*=mix(vec3(.16,.13,.17)*(1.-v)+v,vec3(v),.5);}
 vec3 bloom=texture(uBl,vU).rgb*uGr.w;c+=bloom/(1.+max(max(bloom.r,bloom.g),bloom.b)*1.1);c*=uX0.x*vE;
 /* The film curve, once for each color and once for the brightest of the three. The second way keeps a flame orange and a sign pink
    where the first would wash them out. Only the very hottest spots burn to white */
 float peak=max(c.r,max(c.g,c.b));c=mix(c,vec3(dot(c,Y)),smoothstep(3.,26.,peak)*.5);peak=max(c.r,max(c.g,c.b));
 c=clamp(mix(film(c),c*(film(vec3(peak)).r/max(peak,1e-4)),uGc.y),0.,1.);
 /* dull colors gain most, strong ones little, grass hardly at all */
 float l=dot(c,Y),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),s=(mx-mn)/max(mx,1e-3),g=clamp((c.g-max(c.r,c.b))/max(mx,1e-3)*3.2,0.,1.);
 c=max(mix(vec3(l),c,uGr.x*(1.+uGc.x*(1.-s)*(1.-uGc.w*g))),0.);
 c*=mix(uGa.rgb,uGb.rgb,smoothstep(0.,uGb.w,l));c=mix(c,c*c*(3.-2.*c),uGr.y);c=max(c-uGa.w,0.)/(1.-uGa.w);c=clamp(c*uGn.rgb+uLf.rgb*(1.-c),0.,1.);
 /* A wide color screen: greys and skin are converted exactly, only strong colors reach out to what the screen can show beyond sRGB */
 if(uGc.z>.5){mx=max(c.r,max(c.g,c.b));mn=min(c.r,min(c.g,c.b));s=(mx-mn)/max(mx,1e-3);vec3 q=vec3(dot(c,vec3(.8225,.1775,0.)),dot(c,vec3(.0332,.9668,0.)),dot(c,vec3(.0171,.0724,.9105)));c=mix(q,c,smoothstep(.5,.96,s)*.85);}
 c=pow(c,vec3(1./2.2));vec2 q=vU-.5;c*=1.-dot(q,q)*uGr.z;c+=(h11(gl_FragCoord.xy)-.5)*.006*smoothstep(0.,.03,mx);o=vec4(c+uGn.w*vec3(1.,.93,.82),1.);}
