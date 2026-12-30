//@ helpers
vec2 facing2(vec3 p,vec3 n){vec3 a=abs(n);return a.y>a.x&&a.y>a.z?p.xz:a.x>a.z?p.zy:p.xy;}
float hexEdge(vec2 p){vec2 r=vec2(1.,1.732),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h;vec2 g=abs(dot(a,a)<dot(b,b)?a:b);return .5-max(dot(g,vec2(.5,.866)),g.x);}
float seams(vec2 u,vec2 s,out float cell){vec2 q=u/s;q.x+=floor(q.y)*.37;vec2 g=abs(fract(q)-.5),w=fwidth(u/s);cell=h11(floor(q)+.5);vec2 k=.09/s;return max(smoothstep(.5-k.x-w.x*.9,.5-k.x*.4,g.x),smoothstep(.5-k.y-w.y*.9,.5-k.y*.4,g.y))*smoothstep(.34,.03,max(w.x,w.y));}
//@ armor
 if(m==1){/* ceramic composite: a quiet digital pattern, fitted panels, a satin face */
  vec2 u=facing2(vL,nl);float cell,sm=seams(u,vec2(6.4,3.6),cell);vec2 dq=floor((vL.xz+vL.y*vec2(.4,.7))*.8)*.031+vD.z;vec3 cm=texture(uAlb,vec3(dq,11.)).rgb;
  vec3 k=mix(mix(uCa.rgb,uCb.rgb,step(.5,cm.r)),uCc.rgb,step(.5,cm.g));float lu=dot(k,vec3(.3,.6,.1));k=mix(k,vec3(lu)*vec3(.90,1.,1.12)+.012,.62);k=mix(k,vT.rgb*vT.rgb*.55,.17-uCa.w*.3);
  b=k*vC.rgb*2.6*mix(.93,1.07,cell);b*=1.-sm*.40;t=tri(5.,vL,nl,.05,nn);b*=.86+t.a*.28;
  float d=smoothstep(7.,0.,vL.y)*.34*vD.w;b=mix(b,uX1.rgb,d);ro=mix(.30+.16*cell,.86,d);sp=.15*(1.-d)*(1.-sm);nn*=.10;b*=mix(.86,1.12,vC.a);
  /* an edge of light in the color of its side, so a machine stands out from the ground at any hour */
  float rm=pow(1.-max(dot(normalize(uCam.xyz-vW),N),0.),2.6);e+=(vT.rgb*vT.rgb*1.1+vec3(.05,.09,.13))*rm*(.16+uGndC.w*.62)*(1.-vD.x);}
//@ matter
 else if(m==26){/* white shell: large cast panels */float cell,sm=seams(facing2(vL,nl),vec2(6.2,4.4),cell);b*=mix(.95,1.03,cell)*(1.-sm*.26);t=tri(10.,vL,nl,.03,nn);b*=.88+t.a*.24;b*=mix(.72,1.,smoothstep(0.,7.,vL.y));ro=.38;sp=.07*(1.-sm);nn*=.08;}
 else if(m==27){/* carbon weave */vec2 u=facing2(vL,nl)*2.6;float w=fwidth(u.x),k=step(.5,fract((floor(u.x)+floor(u.y))*.5+.25));b*=mix(1.,mix(.72,1.25,k),smoothstep(.7,.2,w));ro=.30;sp=.20;}
 else if(m==28){/* brushed alloy */t=tri(9.,vL.yxz*vec3(.12,1.,1.),nl,.05,nn);b*=.74+t.a*.5;ro=.20+.12*t.a;sp=.58;nn*=.06;}
 else if(m==29){float f=1.-vC.a*(.45-.45*sin(uCam.w*4.+vD.z*40.+vL.x*.3));e=b*(3.4-uGndC.w*1.7)*f*(1.-vD.x);b*=.2;ro=.4;}
 else if(m==35){e=(vT.rgb*vT.rgb+.015)*(4.2-uGndC.w*1.8)*(1.-vD.x);b=vT.rgb*vT.rgb*.2;ro=.4;}
 else if(m==36){/* the color of the side, worn as armor */float cell,sm=seams(facing2(vL,nl),vec2(4.6,2.8),cell);b=mix(vec3(.05,.055,.06),vT.rgb*vT.rgb,.70)*vC.rgb*1.25*mix(.92,1.08,cell)*(1.-sm*.3);ro=.34;sp=.14;}
 else if(m==30){/* curtain wall: floors, mullions, somebody still at work */
  vec2 u=facing2(vL,nl)/vec2(2.5,2.8),f=fract(u),id=floor(u),w=fwidth(u);float far2=smoothstep(.75,.22,max(w.x,w.y)),fr=max(step(f.x,.09),step(f.y,.20))*far2;
  float on=step(.56,h11(id+vD.z*91.)),cool=step(.60,h11(id.yx+vD.z*17.));vec3 wc=mix(vec3(1.,.70,.40),vec3(.42,.84,1.),cool);
  vec3 gb=vec3(.008,.018,.028)+b*.22*(.5+.5*h11(id*1.7+3.))+uSkyC.rgb*.085*smoothstep(-.4,.9,nl.y+vL.y*.006+.35*h11(id+2.));float an=abs(nl.y);if(an>.6){fr=1.;}b=mix(gb,vec3(.16,.18,.20)*mix(.5,1.,step(f.y,.20)),fr);ro=mix(.09,.42,fr);sp=mix(.34,.08,fr);e=wc*mix(.44,on,far2)*(1.-fr)*(uGndC.w*.34+.055)*(1.-vD.x);}
 else if(m==31){/* light-drinking hexagons */vec2 u=facing2(vL,nl)*.62;float d=hexEdge(u),w=fwidth(u.x),k=smoothstep(.035+w,.035,d)*smoothstep(.6,.15,w);b=mix(vec3(.010,.030,.075)*(1.+.8*h11(floor(u*1.3))),vec3(.20,.30,.36),k*.7);ro=mix(.12,.5,k);sp=.34;e=vec3(.02,.30,.55)*k*uGndC.w*.22*(1.-vD.x);}
 else if(m==32){/* projected light */if(fract(vL.y*1.15-uCam.w*.5)>.60||vD.x>.5)discard;e=b*(2.6-uGndC.w*1.3)*(.72+.28*sin(uCam.w*2.3+vL.y*.6+vD.z*9.));b*=0.;}
 else if(m==33){/* plasma in a channel */e=b*(5.-uGndC.w*2.2)*(.62+.38*sin(vL.x*2.2+vL.y*2.8-uCam.w*17.))*(1.-vD.x);b*=0.;}
 else if(m==34){/* planted roof */t=tri(0.,vL,nl,.16,nn);b*=t.rgb*2.2;ro=.95;}
//@ road
 float lane=0.;
//@ lane
 lane=smoothstep(.10,.30,c.b-c.r)*p.a;
//@ plaza
 if(k.b>.3){vec2 pq=vW.xz/vec2(13.,13.);float ce,se=seams(vW.xz,vec2(13.,13.),ce);b*=mix(.86,1.12,ce);b*=1.-se*.30*k.b;ro=mix(ro,.52,k.b);sp=mix(sp,.05,k.b);lane=max(lane,se*step(.80,h11(floor(pq)+7.5))*k.b*.12);}
//@ light
 +vec3(.06,.62,.95)*lane*(.42-uGndC.w*.12)
//@ last
/* the 2100 stock: clean glass, a cool shadow, a warm highlight, streaks off anything bright */
const FS_LAST=`precision highp float;uniform sampler2D uTex,uBl;uniform vec4 uGr,uLf,uGn;in vec2 vU;layout(location=0)out vec4 o;
void main(){vec2 px=1./vec2(textureSize(uTex,0)),q=vU-.5;float r2=dot(q,q);vec3 c=texture(uTex,vU).rgb;
 vec3 n=(min(texture(uTex,vU+vec2(px.x,0)).rgb,8.)+min(texture(uTex,vU-vec2(px.x,0)).rgb,8.)+min(texture(uTex,vU+vec2(0,px.y)).rgb,8.)+min(texture(uTex,vU-vec2(0,px.y)).rgb,8.))*.25;c=max(c+clamp((min(c,8.)-n)*.42,-.10,.10),0.);
 float ca=smoothstep(.10,.5,r2)*.006;if(ca>.0002){c.r=texture(uTex,vU+q*ca).r;c.b=texture(uTex,vU-q*ca).b;}

 /* a blast may be bright, but it may not hide the field: glow and highlights are let off gently and keep their color */
 vec3 glo=texture(uBl,vU).rgb*uGr.w*1.25;glo/=1.+max(dot(glo,vec3(.34,.46,.20))-.12,0.)*4.2;float hi=max(c.r,max(c.g,c.b));c*=1./(1.+max(hi-1.1,0.)*.62);c+=glo;vec3 st=vec3(0.);for(int i=1;i<8;i++){float d=float(i*i)*.0042+.004;st+=max(texture(uBl,vU+vec2(d,0)).rgb+texture(uBl,vU-vec2(d,0)).rgb-1.6,0.)/float(i+1);}c+=min(st,6.)*vec3(.05,.16,.28)*.16;
 c*=uX0.x;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,min(1.30,uGr.x*1.10));float gs=smoothstep(.02,.22,c.g-max(c.r*.96,c.b));c=mix(c,vec3(l)*vec3(.78,1.03,.90),gs*.36);
 c=mix(c,c*c*(3.-2.*c),min(.8,uGr.y+.12));c=c*mix(vec3(1.),mix(vec3(.80,1.0,1.16),vec3(1.055,1.0,.93),smoothstep(.04,.55,l)),.62);
 c=c*uGn.rgb+uLf.rgb*(1.-c);c=pow(clamp(c,0.,1.),vec3(1./2.2));c*=1.-r2*uGr.z;c+=(h11(gl_FragCoord.xy+fract(uCam.w)*61.)-.5)*.010;o=vec4(c+uGn.w*vec3(1.,.93,.82),1.);}`;
//@ atlasV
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
//@ atlasF
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec4 vColor;
    varying vec2 uv;
    varying vec3 wp;
    uniform sampler2D sheet;
    uniform float halo;
    float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}
    void main(){
      float k=vColor.a;vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));if(N.z<0.)N=-N;
      float px=max(length(dFdx(wp)),length(dFdy(wp))),near=smoothstep(.62,.10,px);vec3 c=vColor.rgb,e=vec3(0.);
      if(k>2.5&&k<3.5){e=c;c*=1.12;}
      else if(k>1.5){/* glass: floors, a few lit rooms, the sky toward the top */
        float t=abs(N.x)>abs(N.y)?wp.y:wp.x;vec2 g=vec2(t*2.1,wp.z*1.7),f=fract(g),id=floor(g);float ln=max(step(f.y,.24),step(f.x,.10))*near;
        float on=step(.62,hs(id+3.7)),warm=step(.45,hs(id.yx+9.1));vec3 room=mix(vec3(.55,.86,1.),vec3(1.,.80,.50),warm);
        vec3 gl2=c*(.62+.05*wp.z)+vec3(.05,.12,.17)*smoothstep(0.,14.,wp.z);if(k>3.5){vec2 q=fract(wp.xy*2.2);float s=max(step(q.x,.10),step(q.y,.10))*near;c=mix(vec3(.08,.21,.42)*(.8+.5*hs(floor(wp.xy*2.2))),vec3(.55,.70,.80),s*.7);}
        else{c=mix(mix(gl2,room*.95,on*.55*near+.08),vec3(.80,.86,.89)*(.55+.45*vColor.g/max(max(c.r,c.g),.2)),ln*.55);e=room*on*.42*near*(1.-ln);}}
      else{vec3 base=texture2D(sheet,uv).rgb;c*=mix(vec3(1.),base,k);
        if(k>.02){float a=ns(wp.xy*2.3)*.5+ns(wp.xy*6.1)*.3+ns(wp.xy*15.)*.2,b=ns(wp.xy*.31+7.),d=ns(wp.xy*4.7+vec2(.16,.11))-ns(wp.xy*4.7);
          c*=1.+((a-.5)*.46+d*.95)*near*k;c*=1.+(b-.5)*.20*k;float steep=smoothstep(.86,.60,N.z);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.03,1.,.95)*(.84+.4*a),steep*.45*k);}
        else{float r=ns(vec2(wp.x+wp.y,wp.z*3.)*1.9);c*=1.+(r-.5)*.34*near;if(N.z>.93)c*=1.03;else{float fl=step(fract(wp.z*.85),.10)*near;c*=1.-.20*fl;}}}
      /* a cool shadow, a warm light, a little more color */
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c*=mix(vec3(.84,.98,1.14),vec3(1.05,1.005,.95),smoothstep(.10,.66,l));c=mix(c,c*c*(3.-2.*c),.30);
      gl_FragColor=vec4(halo>.5?e:c,1.);
    }
