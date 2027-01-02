//@ funcs
#ifndef CARD
/* cities of 2030: pictures made of colored dots, tower fronts, neon. uTm0.w is 0 when the player wants things to keep still */
const int DIG3[10]=int[10](31599,29850,29671,31207,18925,31183,31695,9383,31727,31215);
float dig3(int n,vec2 p){if(any(lessThan(p,vec2(0.)))||any(greaterThanEqual(p,vec2(1.))))return 0.;return float((DIG3[n]>>((4-int(p.y*5.))*3+int(p.x*3.)))&1);}
vec3 hue3(float h){vec3 c=clamp(abs(fract(h+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.);return c*c;}
/* picture k at c (0..1). s: how wide and tall the wall is, h: its color, sd: its own number */
vec3 led3(int k,vec2 c,vec2 s,float h,float t,float sd){vec3 A=hue3(h),B=hue3(h+.42),r=vec3(0.);float a=s.x/s.y;vec2 p=(c-.5)*vec2(a,1.);
 if(k==0){/* equalizer */float n=max(4.,floor(s.x/1.7)),i=floor(c.x*n),g=.16+.80*abs(sin(t*(1.7+2.9*h11(vec2(i,sd)))+i*2.1))*(.55+.45*sin(t*.7+i*.35));r=mix(A,B,c.y)*step(floor(c.y*9.)/9.,g)*step(.2,fract(c.x*n))*step(.22,fract(c.y*9.))*1.3+A*.03;}
 else if(k==1){/* two colors sweep by */float x=c.x*a*.5+c.y*.35-t*.20;r=mix(A,B,.5+.5*sin(x*6.28))*(.28+.72*smoothstep(.2,1.,.5+.5*sin(x*12.56+.8)));}
 else if(k==2){/* arrows */float q=fract(c.x*a*1.1-abs(c.y-.5)*1.05-t*.7);r=A*smoothstep(0.,.05,q)*smoothstep(.54,.47,q)*1.3+B*.07;}
 else if(k==3){/* color bars and a line that wanders */float i=floor(c.x*7.);r=hue3(i/7.+h)*(c.y<.24?.25+.75*step(.5,fract(i*.5+floor(t*1.5)*.5)):1.);r=mix(r,vec3(1.),.8*smoothstep(.05,0.,abs(fract(c.y-t*.15)-.5)));}
 else if(k==4){/* rings */float d=length(p);r=mix(A,B,.5+.5*sin(d*7.-t*1.3))*smoothstep(-.25,.6,sin(d*19.-t*4.));}
 else if(k==5){/* a countdown */float hh=min(.72,.62*a),dw=hh*.6;vec2 q=vec2(p.x/dw+1.08,p.y/hh+.5);int n=int(mod(99.-floor(t)+floor(sd*60.),100.));float i=floor(q.x/1.08);q.x-=i*1.08;r=A*1.35*(i<0.||i>1.?0.:dig3(i<.5?n/10:n%10,q))+B*(.05+.75*step(c.y,.08)*step(c.x,fract(-t)));}
 else if(k==6){/* numbers run past */float n=max(1.,floor(s.y/4.4)),j=floor(c.y*n),y=fract(c.y*n),g=s.y/n*.42*1.34,x=(c.x*s.x+t*(3.5+2.*h11(vec2(j,3.)))*(mod(j,2.)<.5?1.:-1.))/g,i=floor(x),q=h11(vec2(i,j+sd*9.));r=mix(A,B,step(.62,q))*1.3*(q<.16?0.:dig3(int(q*9.99),vec2((x-i)*1.34,(y-.16)/.7)))+A*.02;}
 else if(k==7){/* the sun goes down over a shining plain */float d=length(p-vec2(0.,.03)),sun=smoothstep(.285,.270,d)*(c.y>.62?1.:step(.30+(.62-c.y)*1.5,fract(c.y*12.+t*.3)));r=mix(mix(vec3(1.,.20,.03),vec3(.22,.0,.36),smoothstep(.36,.95,c.y)),mix(vec3(1.,.03,.20),vec3(1.,.66,.05),smoothstep(.30,.78,c.y)),sun);if(c.y<.34){float z=.13/(.37-c.y),g=min(abs(fract(p.x*z*2.2)-.5),abs(fract(z*1.4+t*.5)-.5));r=mix(vec3(.03,0.,.07),vec3(.05,.65,1.),smoothstep(.05+.05*z,0.,g));}}
 else if(k==8){/* a star turns in front of rays */float d=length(p),an=atan(p.y,p.x),q=.27+.105*cos(an*5.-t*3.);r=B*(.10+.45*step(.5,fract(an*1.9099+t*.12)));r=mix(r,A*.25,smoothstep(q+.06,q+.03,d));r=mix(r,vec3(1.,.72,.10)*1.3,smoothstep(q,q-.025,d));}
 else if(k==9){/* the wheel of fortune */float d=length(p),i=floor(atan(p.y,p.x)*1.9099+t*.55);r=(mod(i,3.)<.5?A:mod(i,3.)<1.5?B:vec3(.9))*step(.08,d)*smoothstep(.47,.44,d)+vec3(1.,.7,.1)*smoothstep(.08,.06,d)+A*.10;}
 else if(k==10){/* stripes climb */float q=fract((c.y*s.y+c.x*s.x)*.13-t*.45);r=q<.34?A:q<.67?B:vec3(.85);}
 else{/* colors that flow into each other */float v=sin(p.x*5.+t*.8)+sin(p.y*6.-t*.6)+sin((p.x+p.y)*4.+t*.5);r=hue3(h+v*.10)*(.55+.45*sin(v*3.));}
 return r;}
#endif
//@ solids
#ifndef CARD
 else if(m==41){/* a wall of LEDs: the color says where on the picture we are (r, g), which picture and which color (b) */
  vec2 u=vC.rg,ux=dFdx(u),uy=dFdy(u);vec3 px=dFdx(vL),py=dFdy(vL);float dt=ux.x*uy.y-ux.y*uy.x;dt=max(abs(dt),1e-9);
  vec2 sz=clamp(vec2(length(px*uy.y-py*ux.y),length(py*ux.x-px*uy.x))/dt,vec2(.5),vec2(200.)),q=u*sz/.62,w=fwidth(q);float near=smoothstep(.74,.30,max(w.x,w.y)),t2=uCam.w*uTm0.w+vC.a*40.+vD.z*23.,sd=fract(vD.z*7.13+vC.a*3.7);
  vec2 c=mix(u,(floor(q)+.5)*.62/sz,near);int sl=int(vC.b*255.+.5),k=sl>>4;float hu=(sl&15)==15?fract(vD.z*5.31):float(sl&15)/15.,wipe=1.;
  /* a screen that was hit loses its lines one after another */if(vD.x>.03)c.x+=(h11(vec2(floor(c.y*14.),floor(t2*7.)))-.5)*vD.x*1.4;
  if(k>=12){/* one picture after another */float T=t2*.13+sd*13.;k=int(mod(floor(T)*5.+floor(sd*12.),12.));hu=fract(hu+floor(T)*.23);wipe=step(c.x,fract(T)*26.);}
  vec3 pc=led3(k,clamp(c,0.,.9999),sz,hu,t2,sd);vec2 bd=min(u,1.-u)*sz;
  e=pc*wipe*mix(1.,smoothstep(.50,.20,length(fract(q)-.5))*2.,near*.88)*smoothstep(.10,.36,min(bd.x,bd.y))*(1.-smoothstep(.14,.42,vD.x))*mix(1.15,1.65,uGndC.w);b=vec3(.012,.013,.016);ro=.34;sp=.03;}
 else if(m==42){/* the front of a tower. a: what kind (3 bits), how many are still awake (2 bits), color of its light bands (3 bits) */
  int st=int(vC.a*255.+.5),ty=st&7,ac=st>>5;float nt=uGndC.w;
  if(abs(nl.y)>.62){t=tri(5.,vL,nl,.05,nn);b*=.45+t.a*.55;nn*=.3;ro=.93;}
  else{vec2 hn=normalize(nl.xz);float s=dot(vL.xz,vec2(-hn.y,hn.x)),ws=floor(dot(vL.xz,hn)*.29+hn.x*5.+hn.y*11.+vD.z*91.);
   vec2 cs=ty==6?vec2(4.8,9.2):ty==7?vec2(4.,9.2):ty==4?vec2(4.8,4.6):vec2(3.2,4.6);
   vec4 wn=ty==0?vec4(.035,.20,.965,.98):ty==1?vec4(.02,.30,.98,.86):ty==2?vec4(.24,.24,.76,.82):ty==3?vec4(.20,.05,.80,.95):ty==4?vec4(.12,.16,.88,.86):ty==5?vec4(.03,.08,.97,.99):ty==6?vec4(.05,.10,.95,.84):vec4(.10,.06,.90,.94);
   vec2 q=vec2(s,vL.y*(vD.y>.01?vD.y:1.))/cs,id=floor(q),f=q-id,w=fwidth(q),a0=smoothstep(wn.xy-w*.5,wn.xy+w*.5,f),a1=smoothstep(wn.zw+w*.5,wn.zw-w*.5,f);float mw=max(w.x,w.y),k=smoothstep(.95,.42,mw),cl=smoothstep(.20,.08,mw),win=a0.x*a0.y*a1.x*a1.y,cov=(wn.z-wn.x)*(wn.w-wn.y);win=mix(cov,win,k);
   float sh=(st&24)==0?.05:(st&24)==8?.13:(st&24)==16?.26:.70;if(ty==6)sh=.93;
   vec2 rm=vec2(ty==2||ty==4||ty==6?id.x:floor(id.x*.5),id.y)+ws*vec2(3.7,1.9);float h1=h11(rm),h2=h11(rm+17.3);sh+=(1.-sh)*.5*step(.94,h11(vec2(id.y+ws*5.,3.1)));
   /* now and then somebody comes home or goes to bed */h1=fract(h1+floor(uCam.w*uTm0.w/(22.+50.*h2)+h2*37.)*.381);float on=step(1.-sh*mix(ty==6?.8:.10,1.,nt),h1);
   vec3 lc=h2<.58?vec3(1.,.47,.14):h2<.82?vec3(1.,.70,.38):h2<.95?vec3(.50,.74,1.):vec3(.25,.45,1.)*(.55+.45*h11(vec2(floor(uCam.w*5.*uTm0.w),rm.x+rm.y)));if(ty==6)lc=h1>.62?hue3(h2)*.9+.12:vec3(1.,.66,.34);
   float gl=(.46+.54*f.y)*(.62+.62*fract(h2*9.));gl*=mix(1.,(.70+.55*smoothstep(.70,.76,f.y))*(f.y<wn.y+.05+.22*h11(rm*3.+floor(f.x*5.))?.45:1.),cl);
   if(ty==7){vec2 g=abs(fract(f*vec2(2.,4.))-.5),gw=w*vec2(2.,4.);win*=mix(1.,smoothstep(.5,.5-.06-gw.x,g.x)*smoothstep(.5,.5-.05-gw.y,g.y),k);}
   if(ty==4)win*=mix(1.,.55+.45*step(.34,f.y),k);
   vec3 li=mix(vec3(1.,.58,.27)*sh*cov*(.5+h11(floor(q*.25)+ws)),lc*on*gl*win*1.15,k)*mix(ty==6?.85:.30,ty==6?1.15:.86,nt);
   vec3 V=normalize(uCam.xyz-vW),R=reflect(-V,N);R.y=abs(R.y);float fz=1.-abs(dot(N,V)),cd=smoothstep(.43,.66,texture(uAlb,vec3(vec2(s*.0052+ws*.37,vW.y*.0046)+R.xz*.35+uCam.w*.0016,10.)).a);
   vec3 rf=mix(mix(uSkyC.rgb*vec3(.98,1.20,1.42),uHz.rgb*.9,.20+.25*R.y),uHz.rgb*1.15+uSunC.rgb*.10,cd*.72)*mix(1.,.74+.52*h11(id+ws),k*.8);rf+=uSunC.rgb*pow(max(dot(R,uSun.xyz),0.),22.)*.55;
   vec3 wall=b*(.88+.20*h11(vec2(ws,id.y)));if(ty==5)wall=vec3(.010,.013,.018);if(ty==4)wall*=mix(1.,f.y<.14?1.25:.80,k);
   e=li*(1.-vD.x)+rf*win*(ty==5?.13:.58)*(.55+.60*fz*fz)*mix(1.,.55,nt)+wall*vec3(1.,.60,.34)*exp(-max(vW.y,0.)*.045)*.20*nt*(1.-win);
   if(ty==5)e+=b*smoothstep(.085+w.y,.03,f.y)*mix(.12,.85,nt);
   if(ac>0){float y=mod(id.y,5.);e+=hue3(float(ac)/8.)*(1.-step(.5,y))*mix(.3,smoothstep(.30+w.y,.20,f.y)*smoothstep(.02,.06+w.y,f.y),k)*mix(.15,1.25,nt);}
   b=mix(wall,vec3(.010,.016,.022)+b*.05,win);ro=mix(.82,.17,win);sp=mix(.02,.05,win);}}
 else if(m==43){/* a glass tube full of light. White ones take the color of their copy. a: 0 burns steady, up to 249 a place in a running chain, 250 and more blinks slowly */
  if(min(vC.r,min(vC.g,vC.b))>.99)b=vT.rgb*vT.rgb;float p=vC.a*255.,on=1.,t2=uCam.w*uTm0.w;
  if(p>249.5)on=uTm0.w<.5?.8:smoothstep(-.1,.25,sin(t2*2.5+vD.z*44.+(p-250.)*1.1));else if(p>.02){float q=p*.25-t2*1.5,w=fwidth(p)*.25;on=mix(.58,.14+.86*smoothstep(.0,.12,fract(q))*smoothstep(.64,.50,fract(q)),smoothstep(.55,.2,w));on*=mix(1.,smoothstep(.0,.16,fract(p*.5))*smoothstep(1.,.84,fract(p*.5)),smoothstep(.5,.2,w*2.));}
  else if(vD.w>1.5)on=uTm0.w<.5?1.:step(.22,h11(vec2(floor(t2*11.),vD.z*50.)))*.75+.25*step(.5,sin(t2*.9+vD.z*30.));
  float r=clamp(dot(N,normalize(uCam.xyz-vW)),0.,1.);b*=b/max(.001,max(b.r,max(b.g,b.b)))*.30+.70;e=(b*(.46+.72*r)+max(b.r,max(b.g,b.b))*vec3(.10)*r*r*r*r)*on*mix(.80,1.75,uGndC.w)*(1.-vD.x);b=b*.30+.012;ro=.25;sp=.04;}
 else if(m==44){/* a strip whose colors run. r: color, g: how much it changes along the strip, b: how it moves, a: how far along */
  float p=vC.a,t2=uCam.w*uTm0.w+vD.z*19.,h,k;int md=int(vC.b*3.99);
  if(md==1){/* around an axle: the big wheel and round crowns */float an=atan(vL.y,vL.x)*.15915,ra=length(vL.xy)/26.,sw=smoothstep(-.3,.3,sin(t2*.21));h=vC.r+an*vC.g*2.+ra*.30-t2*.05;k=mix(.35+.65*smoothstep(.1,.9,.5+.5*sin(ra*10.-t2*2.4)),.25+.75*smoothstep(.15,.8,.5+.5*sin(an*37.7-t2*2.)),sw);}
  else if(md==0){h=vC.r+p*vC.g+(vC.g>.40?-t2*.06:sin(t2*.6+p*9.)*vC.g*.4);k=.62+.38*sin(p*50.-t2*2.6);}
  else if(md==2){h=vC.r+p*vC.g;float q=fract(p*2.-t2*.30);k=.08+.92*q*q*q;}
  else{h=vC.r+floor(p*24.)*vC.g*.37;k=.18+.82*smoothstep(.55,.95,.5+.5*sin(t2*(2.+3.*h11(vec2(floor(p*24.),3.)))+floor(p*24.)*2.1));}
  e=hue3(h)*k*mix(.8,1.9,uGndC.w)*(1.-vD.x);b=vec3(.015);ro=.3;sp=.03;}
 else if(m==45){/* a pool lit from below */vec2 q=vW.xz*.052;vec2 n=texture(uNrm,vec3(q+uCam.w*.021,3.)).xy-.5;float c1=texture(uAlb,vec3(q*.9+n*.16+uCam.w*.012,10.)).a,c2=texture(uAlb,vec3(q*1.3-n*.13-uCam.w*.010,10.)).a,ca=smoothstep(.16,.0,abs(c1-c2));
  e=b*b*mix(.16,1.05,uGndC.w)*(.62+1.5*ca*ca);b=b*(.55+.75*ca*ca);N=normalize(N+vec3(n.x,0.,n.y)*.5);ro=.17;sp=.05;}
 else if(m==46){/* a net over poles: holes, and rags woven into it */vec2 q=vL.xz*.95+vL.y*.35,w=fwidth(q);float n=texture(uAlb,vec3(q*.085+vD.z,2.)).a,mw=max(w.x,w.y);vec2 g=abs(fract(q)-.5);float cord=step(.36,max(g.x,g.y)),rag=step(.50-.10*h11(floor(q*.5)),n);
  if(max(cord*step(mw,.5),rag)<.5)discard;b*=.62+.76*n;b=mix(b,b*vec3(1.25,1.05,.7),step(.6,h11(floor(q*.33))));ro=.96;th=.12;}
#endif
