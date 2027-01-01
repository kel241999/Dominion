//@ solids
 /* 2030: surfaces of houses that can be entered. vNl is the wall's own direction, vN the same wall in the world */
 else if(m==26){/* painted wall */t=tri(5.,vL,nl,.040,nn);b*=.82+t.a*.36;nn*=.22;ro=.88;}
 else if(m==27){/* floor boards */float z=vL.z/1.05,i=floor(z),fz=z-i,x=vL.x/8.5+h11(vec2(i,3.))*9.,j=floor(x),v=h11(vec2(i,j)+.5);b*=.66+.62*v;float w=fwidth(z),g=smoothstep(0.,.05+w,fz)*smoothstep(0.,.05+w,1.-fz)*smoothstep(0.,.006+fwidth(x),x-j);b*=mix(1.,mix(.40,1.,g),smoothstep(1.2,.2,w));t=texture(uAlb,vec3(vL.xz*vec2(.022,.13)+v,8.));b*=.62+t.a*.76;ro=.46;sp=.045;}
 else if(m==28){/* tiles */vec2 q=(abs(nl.y)>.5?vL.xz:abs(nl.x)>.5?vL.zy:vL.xy)/2.1,i=floor(q),f=q-i,w=fwidth(q);vec2 g=smoothstep(vec2(0.),.035+w,f)*smoothstep(vec2(0.),.035+w,1.-f);b*=(.84+.26*h11(i+.5))*mix(1.,mix(.55,1.,g.x*g.y),smoothstep(.9,.2,max(w.x,w.y)));ro=.30;sp=.06;}
 else if(m==29){/* cloth and carpet */t=texture(uAlb,vec3((abs(nl.y)>.5?vL.xz:abs(nl.x)>.5?vL.zy:vL.xy)*.21,1.));b*=.68+t.a*.64;ro=1.;sp=0.;}
 else if(m==30){/* a broken edge: brick, mortar, dust */t=tri(6.,vL,nl,.090,nn);vec4 t2=tri(2.,vL,nl,.13,nn);b*=(.35+t.rgb*1.1)*(.5+t2.a);ro=.97;}
 else if(m==31){/* a pane you can look through: every second dot is left out */if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;b=vec3(.012,.020,.024);ro=.05;sp=.55;}
 else if(m==32){/* solar cells */vec2 q=vec2(vL.x,length(vL.yz-vec2(0.)))/vec2(.80,.80),f=fract(q),w=fwidth(q);float g=smoothstep(0.,.05+w.x,f.x)*smoothstep(0.,.05+w.y,f.y);b=mix(vec3(.10,.12,.15),vec3(.008,.018,.055)*(.8+.5*h11(floor(q))),mix(.6,g,smoothstep(1.,.2,max(w.x,w.y))));ro=.16;sp=.20;}
 else if(m==33){/* a screen that is still on */float k=h11(floor(vL.xy*2.3+vL.zy*1.7)+floor(uCam.w*2.+vD.z*9.));e=b*(.35+.75*k)*(.55+uGndC.w*2.2)*(1.-vD.x);b*=.05;ro=.2;sp=.1;}
 else if(m==36){/* a window: the room behind it is worked out from where you stand */
  vec3 wn=normalize(vN),lv=vW-uCam.xyz;float c=nl.x*wn.x+nl.z*wn.z,s=nl.x*wn.z-nl.z*wn.x;vec3 v=normalize(vec3(c*lv.x+s*lv.z,lv.y,-s*lv.x+c*lv.z));bool sx=abs(nl.x)>.5;
  float H=vC.a*16.,tu=sx?vL.z:vL.x,W=7.5,id=floor(tu/W),fl=floor((vL.y-.7)/H),rs=h11(vec2(id*3.+(sx?17.:0.)+(nl.x+nl.z>0.?5.:0.),fl*7.)+fract(vD.z*13.)*31.);
  vec3 r0=vec3(tu-id*W,vL.y-.7-fl*H,0.),d=vec3(sx?v.z:v.x,v.y,max(-(sx?v.x*sign(nl.x):v.z*sign(nl.z)),.02));
  vec3 tt=vec3((d.x>0.?W-r0.x:-r0.x)/(abs(d.x)<1e-4?1e-4:d.x),(d.y>0.?H-r0.y:-r0.y)/(abs(d.y)<1e-4?1e-4:d.y),7./d.z);float q=min(tt.x,min(tt.y,tt.z));vec3 h=r0+d*q;
  vec3 wall=mix(vec3(.42,.36,.28),vec3(.30,.36,.38),step(.5,rs))*(.8+.4*fract(rs*7.)),k3=wall;
  if(q==tt.y)k3=d.y<0.?vec3(.17,.105,.06)*(.8+.4*step(.5,fract(h.x*.5))):vec3(.55);else if(q==tt.z){/* a picture, a door or shelves on the far wall */vec2 u=vec2(h.x/W,h.y/H);float a=fract(rs*13.);if(a<.4)k3=mix(k3,vec3(.10,.16,.20)*(1.+3.*fract(rs*31.)),step(abs(u.x-.45),.16)*step(abs(u.y-.58),.12));else if(a<.75)k3=mix(k3,vec3(.13,.08,.05),step(abs(u.x-.6),.13)*step(u.y,.74));else k3=mix(k3,mix(vec3(.30,.10,.07),vec3(.09,.16,.24),step(.5,h11(floor(u*vec2(26.,1.)+vec2(0.,floor(u.y*7.)))))),step(abs(u.x-.5),.34)*step(u.y,.80)*step(.16,fract(u.y*7.)));}
  /* half the rooms have a curtain */float cu=fract(rs*5.3);if(cu<.45){float z=smoothstep(.0,.02,abs(fract(tu/W*2.)-.5)-(.24+.1*cu));k3=mix(k3,b*(.75+.35*sin(tu*9.)),z);}
  float day=exp(-q*.13)*.85;vec3 sd=(uSunC.rgb*.16+uSkyC.rgb*.42)*day;float on=step(uGndC.w>.5?.42:.86,fract(rs*3.7));vec3 la=vec3(1.,.70,.38)*on*(uGndC.w>.5?1.5:.22)*(1.-vD.x)*(.55+.45*exp(-length(h-vec3(W*.5,H,3.))*.22));
  e=k3*(sd+la);e*=1.-vD.x*.9;b=vec3(.006,.010,.012);ro=.05;sp=.24;t=texture(uNrm,vec3((sx?vL.zy:vL.xy)*.018,10.));nn=vec3(t.x-.5,t.y-.5,t.x-.5)*.10;}
 else if(m==38){/* a blade of grass */b*=vT.rgb*2.;th=.16;ro=.92;sp=0.;float k=clamp(vL.y*.30,0.,1.);ao=mix(.62,1.,k);b*=mix(vec3(.72,.80,.62),vec3(1.02,1.02,.90),k);}
//@ armor
 /* plates, seams and bolts, and paint worn thin along the edges: only where you are close enough to see them */
 if((m==1||m==20||m==16)&&dst<760.){vec2 pu=abs(nl.y)>.5?vL.xz:abs(nl.x)>.5?vL.zy:vL.xy,ce=pu/vec2(5.4,3.3);ce.x+=floor(ce.y)*.37;vec2 id=floor(ce),f=ce-id,w=fwidth(ce);float near=smoothstep(.34,.08,max(w.x,w.y)),h=h11(id+floor(vD.z*17.));vec2 ed=min(f,1.-f)*vec2(5.4,3.3);float ln=smoothstep(.02,.10+max(w.x*5.4,w.y*3.3),min(ed.x,ed.y)),bolt=1.-smoothstep(.09,.17,length(fract(pu/1.35)-.5)*1.35);bolt*=step(min(ed.x,ed.y),.52)*step(.30,h);
  float n5=texture(uAlb,vec3(pu*.13+h,5.)).a;b*=mix(1.,(.90+.20*h)*mix(.52,1.,ln)*(1.+bolt*.42)*(.84+n5*.32),near);float chip=smoothstep(.60,.72,n5+(1.-ln)*.16)*step(.45,h);if(m==1)b=mix(b,vec3(.19,.18,.165),chip*near*.55);nn+=vec3(1.-ln)*vec3(sign(f.x-.5),sign(f.y-.5),0.)*.20*near;if(m==16)b*=mix(1.,.80+.20*step(.42,fract((pu.x+pu.y)*.42)),near);}
//@ mapV
    attribute vec3 pos;
    attribute vec4 tint;
    uniform vec4 pan, view;
    uniform vec3 angle, paper;
    varying vec4 vColor;
    varying vec2 uv;
    varying vec3 wp;
    void main(){
      vec2 v=pos.xy-pan.xy;
      vec2 p=vec2(dot(view.xy,v),dot(view.zw,v)*angle.x-pos.z*angle.y)+pan.zw;
      gl_Position=vec4(p.x*paper.x-1.,1.-p.y*paper.y,-pos.z/128.,1.);
      uv=(pos.xy+angle.zz)*vec2(paper.z, paper.z);
      vColor=tint;wp=pos;
    }
//@ mapF
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec4 vColor;
    varying vec2 uv;
    varying vec3 wp;
    uniform sampler2D sheet, ink, kind, town, grain;
    uniform vec4 opt;
    float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float ns(vec2 p){return texture2D(grain,p/64.).r;}
    float fb(vec2 p){return texture2D(grain,p/32.).g;}
    vec4 tri(vec3 p,vec3 w){return texture2D(grain,p.yz/32.)*w.x+texture2D(grain,p.xz/32.+.22)*w.y+texture2D(grain,p.xy/32.+.41)*w.z;}
    /* one where d is inside w, softened over a pixel */
    float ins(float d,float w,float a){return 1.-smoothstep(w-a,w+a,d);}
    void main(){
      float k=vColor.a;vec3 dx=dFdx(wp),dy=dFdy(wp),N=normalize(cross(dx,dy)+vec3(0.,0.,1e-7));if(N.z<0.)N=-N;
      float px=max(length(dx.xy),length(dy.xy)),near=(1.-smoothstep(.10,.50,px))*opt.w,mid=(1.-smoothstep(.32,1.0,px))*opt.w,aa=px*.62+.015;vec3 c=vColor.rgb;
      if(k>.02){vec3 b=texture2D(sheet,uv).rgb;float on=opt.x,line=0.;
        if(on>.5){vec3 I=texture2D(ink,uv).rgb,K=texture2D(kind,uv).rgb,W=texture2D(town,uv).rgb;float city=W.r;vec2 p=wp.xy;
          float road=(1.-I.r)*6.,nat=(1.-I.g)*6.,wat=(1.-I.b)*6.,reg=(1.-K.b)*4.,g1=.5,g2=ns(p*.23+7.),lum=dot(b,vec3(.3,.59,.11));vec4 q1=vec4(.5);if(mid>.003){q1=texture2D(grain,p*.0656);g1=q1.g;}
          /* grain and small rises in the light */float hard=mix(.40,1.,near),d=(q1.b-.5)*.77;if(near>.003)d+=(texture2D(grain,p*.1094).a-.5)*.17*near;b*=1.+((g1-.5)*.24+d)*mid*hard*(.65+.35*opt.y)+(g2-.5)*.16;
          if(mid>.003)b=mix(b,b*vec3(1.10,1.03,.82),smoothstep(.55,.78,fb(p*.62+3.))*.55*mid*opt.y*(1.-W.b));
          /* fields: every farm its own direction, every plot its own crop */
          float fm=W.g*opt.y*mid;if(fm>.05){vec2 h0=floor(p/46.+.37*vec2(ns(p*.05),ns(p*.05+3.)));float a=hs(h0)*3.1;vec2 q=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);q.x+=floor(q.y/6.1)*3.3;vec2 s=vec2(9.2,6.1),id=floor(q/s),f=fract(q/s)*s;float h=hs(id+h0*7.),e=min(min(f.x,s.x-f.x),min(f.y,s.y-f.y)),has=step(h,W.g*.98)*smoothstep(1.6,3.0,road)*smoothstep(1.7,3.2,wat)*(1.-smoothstep(.02,.35,city))*smoothstep(.9,1.6,nat);
            vec3 crop=h<.2?vec3(.80,.68,.36):h<.38?vec3(.52,.60,.27):h<.55?vec3(.66,.64,.32):h<.7?vec3(.44,.52,.25):h<.84?vec3(.60,.47,.30):vec3(.74,.70,.44);float rows=.95+.085*smoothstep(-.6,.6,sin((h>.5?f.x:f.y)*(h>.5?5.2:6.6)))*near+.05*g1;
            crop*=rows;b=mix(b,mix(b,crop*(.72+.5*lum),.74),has*fm*ins(-e,-.22,aa));b*=1.-.32*has*fm*(1.-ins(-e,-.34,aa));}
          /* paving, with streets */
          if(city>.02){vec2 q=abs(fract(p/4.4+.5)-.5)*4.4;float st=max(ins(-q.x,-1.86,aa),0.)*0.+ins(2.2-q.x,.34,aa)+ins(2.2-q.y,.34,aa);vec3 pv=mix(vec3(.50,.52,.52),vec3(.66,.65,.61),ns(floor(p/4.4)*3.1))*(.90+.2*g1);pv=mix(pv,vec3(.30,.33,.36),clamp(st,0.,1.)*mid);b=mix(b,pv,smoothstep(.10,.62,city)*.86);}
          float l3=.30*ins(reg,.22+px*.35,aa);b=mix(b,opt.y>.5&&opt.y<.7?vec3(1.):vec3(.10,.14,.17),l3);
          /* water: a pale bank, clear shallows, deep middle */
          float ww=max(1.15,px*.75),bank=ins(wat,ww+.95,aa+.25)-ins(wat,ww,aa);b=mix(b,mix(vec3(.80,.73,.54),vec3(.36,.42,.28),g1),bank*.62);float wm=ins(wat,ww,aa);if(wm>.001){vec3 w=mix(vec3(.30,.60,.66),vec3(.10,.33,.46),max(smoothstep(.0,.75,K.g),(1.-smoothstep(0.,ww,wat))*.35));float rp=ns(p*vec2(1.6,4.6)+ns(p*1.1)*2.);w*=1.+(rp-.5)*.22*mid;w+=vec3(.55,.62,.62)*smoothstep(.80,.94,rp)*.30*near;w=mix(w,vec3(.72,.84,.86),(1.-smoothstep(.0,.42,abs(wat-ww+.28)))*.32*mid);b=mix(b,w,wm);line=wm;}
          /* the border: a dark bed and a pale line */
          float nw=max(mix(1.05,.52,opt.w),px*.78);b=mix(b,vec3(.07,.12,.20),ins(nat,nw+1.15,aa+.35)*.62);float nl=ins(nat,nw,aa);b=mix(b,opt.y>.5&&opt.y<.7?vec3(1.,.98,.89):vec3(1.,.955,.85),nl);line=max(line,nl);
          /* roads: shoulder, asphalt, painted lines */
          float fl=smoothstep(.08,.62,k);
          // Filter thin paint separately from the road. At a distance a lane
          // becomes a single neutral line instead of switching gold and grey.
          float pix=clamp(px,.025,3.2),rw=max(.98*mix(.62,1.,fl),pix*.70);
          float coverage=ins(road,rw,pix*.7+.08);
          float rd=coverage*mix(.60,1.,fl),sh=ins(road,rw+.48,pix*.7+.18);
          b=mix(b,vec3(.43,.40,.36),max(0.,sh-coverage)*.72*fl);
          float paint=(1.-smoothstep(.18,.88,pix))*fl,grainRoad=(g1-.5)*.1;
          vec3 as=mix(vec3(.43,.46,.46),vec3(.245,.265,.28)+grainRoad,mid);
          float edge=ins(abs(road-rw+.19),.09,pix*.65+.04);
          float ctr=ins(road,.24,pix*.6+.11);
          as=mix(as,vec3(.85,.86,.82),edge*.70*paint);
          as=mix(as,vec3(.96,.81,.47),ctr*.84*paint);
          if(opt.z>.5)as=mix(as,vec3(.80,1.,1.),.45+.35*ctr*paint);
          b=mix(b,as,rd);line=max(line,rd);}
        c*=mix(vec3(1.),b,max(k,line*.92));
        /* rock: ledges, cracks and snow that lies in patches */
        float bare=(1.-smoothstep(.45,.95,k))*(1.-line);if(bare>.01&&mid>.01){vec3 w=N*N;w/=w.x+w.y+w.z;vec3 q=wp*vec3(.62,.62,.80);vec4 t=tri(q,w);float a=t.g,e=(.5-t.b)*.62,f=near>.003?tri(q*3.1+5.,w).g:.5,L=dot(c,vec3(.3,.59,.11));
          c*=1.+(e*1.9*(.6+.4*near)+(f-.5)*.30*near+(a-.5)*.22)*mid*bare;
          float z=smoothstep(.50,.36,a+(f-.5)*.3)*smoothstep(.46,.80,L);c=mix(c,c*vec3(.70,.67,.66),z*.5*mid*bare);c+=vec3(.10,.11,.13)*smoothstep(.50,.72,L)*(1.-z)*mid*bare;
          c*=1.-.13*mid*bare*smoothstep(.35,.0,abs(fract(wp.z*.30+a*1.7)-.5))*(1.-smoothstep(.5,.85,L));}
      }else{/* towns, trees and machines */
        float gr=vColor.g-max(vColor.r,vColor.b),br=vColor.r-vColor.b;
        if(gr>.11*vColor.g+.004){float t=ns(wp.xy*7.+wp.z*5.)-.5;c*=1.+t*.55*mid;c*=mix(.74,1.10,clamp(wp.z*.16,0.,1.));}
        else{float up=smoothstep(.55,.85,N.z);if(up<.5&&near>.01){float t=abs(N.x)>abs(N.y)?wp.y:wp.x;vec2 g=vec2(t*1.72,wp.z*1.36),f=fract(g),id=floor(g);float w=step(.20,f.x)*step(f.x,.82)*step(.26,f.y)*step(f.y,.84),h=hs(id+floor(wp.xy*.31)),soft=1.-smoothstep(.10,.34,px);float L=dot(vColor.rgb,vec3(.3,.59,.11));vec3 gl3=mix(vec3(.13,.21,.29),vec3(.62,.80,.90),h*h*h)*(.55+L*.7);if(h>.86)gl3=vec3(1.,.83,.52)*.92;c=mix(c,gl3,w*soft*.82*step(br,.16));c*=1.-.16*step(f.y,.10)*soft;}
          else if(up>.5){vec2 g=wp.xy*.92+.3,f=abs(fract(g)-.5),id=floor(g);float h=hs(id+3.),so=1.-smoothstep(.12,.42,px),bx=ins(max(f.x*mix(1.,1.7,step(.5,fract(h*7.))),f.y),.24,aa*.9)*step(.52,h);c*=.95+(ns(wp.xy*2.)-.5)*.14*near;c=mix(c,h>.8?vec3(.33,.38,.42):c*.70,bx*so*.75);c*=1.-.22*ins(max(abs(f.x-.03),f.y),.29,aa)*step(.52,h)*so*(1.-bx);}
          c*=mix(.70,1.,smoothstep(-.1,1.5,wp.z));}}
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.16);
      gl_FragColor=vec4(c,1.);
    }
