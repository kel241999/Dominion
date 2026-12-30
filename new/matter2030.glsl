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
