//@ common
// Shared by the orthographic atlas and the perspective battle camera.
// GGX distribution, height-correlated Smith visibility and Schlick Fresnel.
float fifth2030(float x){float q=x*x;return q*q*x;}
vec3 fresnel2030(vec3 f0,float cosine){
 return f0+(1.-f0)*fifth2030(1.-clamp(cosine,0.,1.));
}
vec3 sun2030(vec3 N,vec3 V,vec3 L,vec3 f0,float rough){
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),.035);
 vec3 h=V+L;h*=inversesqrt(max(dot(h,h),.00001));
 float nh=clamp(dot(N,h),0.,1.);
 float a=clamp(rough,.16,1.);a*=a;
 float a2=a*a,d=nh*nh*(a2-1.)+1.;
 float D=a2/(3.14159265*d*d);
 float G=.5/max(.0001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
 return min(vec3(4.),fresnel2030(f0,dot(V,h))*(D*G*nl));
}
//@ lit
vec3 lit(vec3 b,vec3 N,vec3 w,float ro,float sp,float ao,float th,float metal){
 vec3 ray=uCam.xyz-w;
 vec3 V=ray*inversesqrt(max(.0001,dot(ray,ray))),L=uSun.xyz;
 float nl=dot(N,L),k=(nl>-.2||th>0.)?shade(w,N)*cloud(w):0.;
 float wrap=th>0.?max(nl*.62+.38,0.):max(nl,0.);
 vec3 am=mix(uGndC.rgb,uSkyC.rgb,N.y*.5+.5);
 vec3 c=b*(uSunC.rgb*wrap*k+am*ao+lamp(w,N));
 if(th>0.)c+=b*vec3(1.05,1.2,.55)*uSunC.rgb*pow(max(dot(-V,L),0.),3.)*th*k;
 // Keep the broad, cheap lobe for distant geometry and battery-saving mode.
 float detail=uX1.w*(1.-smoothstep(540.,1040.,length(ray)));
 if(detail<=0.||th>0.||sp<.001){
  vec3 h=V+L;
  float nh=clamp(dot(N,h)*inversesqrt(max(.0001,dot(h,h))),0.,1.);
  return c+uSunC.rgb*k*max(nl,0.)*sp*(1.-ro)*pow(nh,20.);
 }
 // Suppress subpixel sparkle on distant highlights. The lobe broadens
 // with distance instead of appearing and disappearing between pixels.
 float r=sqrt(clamp(ro*ro+.055*smoothstep(180.,780.,length(ray)),.0256,1.));
 vec3 f0=mix(vec3(clamp(sp,.018,.09)),clamp(b*1.28+.16,.22,.94),metal);
 vec3 F=fresnel2030(f0,dot(N,V));
 vec3 R=reflect(-V,N);
 vec3 env=mix(uGndC.rgb,sky(R),smoothstep(-.24,.22,R.y));
 // Warm ground bounce on the shaded side and a soft reflected horizon.
 am+=uGndC.rgb*.19*max(0.,1.-N.y);
 c+=b*am*ao*.14*(1.-max(0.,nl)*k);
 env+=uHz.rgb*(1.-smoothstep(.0,.19,abs(R.y)))*.18;
 env=mix(env,am,r*r);
 vec3 diffuse=c*(1.-metal)*(1.-mix(f0,F,(1.-r)*.65));
 vec3 spec=uSunC.rgb*k*sun2030(N,V,L,f0,r);
 spec+=env*mix(F,f0,r*r)*ao*(1.-.75*r);
 return mix(c,diffuse+spec,detail);
}
//@ finish
 // Painted panels are dielectric. Only scratches through the coating expose metal.
 if(uX1.w>.5&&dst<1040.){
  if(m==1||m==16||m==20||m==9){
   float film=clamp(vD.x+max(0.,uSkyC.w*N.y),0.,1.);
   float grain=clamp(dot(abs(nn),vec3(.75)),0.,1.);
   metal=(m==20?.86:m==9?.47:worn)*(1.-film);
   ro=clamp(ro+.14*grain-.14*metal,.2,1.);
   // A fine, matte dirt layer accumulates on lower hulls. The coat
   // breaks up in rain and leaves metallic edges visible higher up.
   float dust=1.-smoothstep(.12,3.8,vL.y);
   float grit=texture(uAlb,vec3(vL.xz*.15+vL.y*.046,2.)).a;
   dust*=smoothstep(.16,.79,grit)*(.58-.32*wet)*(1.-smoothstep(300.,720.,dst));
   b=mix(b,uX1.rgb,dust);
   ro=mix(ro,.88,dust);metal*=1.-dust;
   sp=.042;
  }else if(m==3||m==18||m==31||m==36||m==32){
   sp=m==32?.055:.044;ro=max(.17,ro);
  }else if(m==14||m==21||m==29){
   // Soft fiber sheen on clothing and canvas, strongest at grazing angles.
   float rim=1.-abs(dot(N,normalize(uCam.xyz-vW)));
   b+=vec3(.032,.034,.032)*rim*rim*(1.-wet*.5);
   ro=.89;sp=.022;
  }else if(m==8||m==26||m==13||m==30){
   vec2 face=abs(nl.y)>.5?vL.xz:abs(nl.x)>.5?vL.zy:vL.xy;
   vec2 pores=texture(uAlb,vec3(face*vec2(.064,.014)+vD.z,5.)).ra;
   float runoff=smoothstep(.47,.72,pores.y)*(1.-abs(N.y));
   b*=1.+(pores.x-.5)*.18-runoff*(.13+.17*wet);
   ao*=1.-.17*(1.-smoothstep(-.1,1.8,vL.y))*runoff;

   ro=clamp(ro+.09*(abs(nn.x)+abs(nn.z)),.38,1.);sp=.036;
  }
 }
//@ atlas
uniform vec4 eye2030;
vec3 atlas2030(vec3 c,vec3 n,float surface,float water,float road,float snow,vec3 pos){
 if(eye2030.w<.001)return c;
 bool glass=surface<-.5&&surface>-1.5&&abs(n.z)<.8;
 bool steel=surface<-1.5&&surface>-2.5;
 float amount=max(max(water,road),snow);
 if(surface< -2.5){
  // Leaf transmission and canopy shade stay attached to the trees.
  float rim=pow(clamp(1.-abs(dot(n,eye2030.xyz)),0.,1.),2.);
  vec3 tint=c*mix(vec3(.84,.90,.91),vec3(1.11,1.09,.97),smoothstep(.4,5.,pos.z));
  return mix(c,tint+vec3(.05,.064,.024)*rim,eye2030.w);
 }
 if(!glass&&!steel&&amount<.02)return c;
 vec3 V=eye2030.xyz,N=dot(n,V)<0.?-n:n;
 vec3 L=normalize(vec3(-.59,-.39,.71));
 float rough=glass?.19:steel?.35:mix(.78,.21,water);
 vec3 f0=steel?clamp(c*.85+.18,.24,.92):vec3(glass?.052:mix(.038,.022,water));
 vec3 R=reflect(-V,N);
 vec3 env=mix(vec3(.075,.105,.115),vec3(.58,.76,.91),smoothstep(-.42,.08,R.z));
 env=mix(env,vec3(.12,.32,.56),smoothstep(.06,.86,R.z));
 if(glass){
  // A distant skyline with a cool upper sky. World position keeps the reflected
  // bands attached to the facade during pans while camera rotation shifts them.
  float sweep=dot(R.xy,vec2(.63,-.78));
  float z=pos.z*.095+R.z*.35;
  float block=floor(dot(pos.xy,vec2(.32,.29))+sweep*12.);
  float roof=.18+.34*fract(block*.618034);
  float skyline=smoothstep(roof-.045,roof+.045,z);
  vec3 horizon=mix(vec3(.68,.83,.99),vec3(.07,.27,.51),smoothstep(.32,1.46,z));
  float stripe=abs(fract(z*1.6+sweep*.41)-.5);
  horizon+=vec3(.11,.10,.08)*(1.-smoothstep(.015,.18,stripe));
  env=mix(vec3(.045,.096,.145),horizon,skyline);
  f0=vec3(.076,.092,.112);
 }
 vec3 F=fresnel2030(f0,dot(N,V));
 vec3 linear=c*c;
 vec3 base=linear*(1.-F)*(steel?.14:glass?.71:1.-road*.12);
 vec3 spec=env*F*(1.-.78*rough)+sun2030(N,V,L,f0,rough)*vec3(1.,.91,.76);
 vec3 shaded=sqrt(max(vec3(0.),base+spec/(1.+spec)));
 return mix(c,shaded,eye2030.w*(steel||glass?.87:amount*.66));
}

//@ particles
 // The baked blue channel stores optical thickness. Light scatters through
 // the thinner edges of smoke while dense centers shadow themselves.
 float tile=floor(vD.x*255.+.5);
 if(uX1.w>.5&&tile<8.){
  float density=clamp(t.b,0.,1.);
  if(tile<4.){
   float forward=pow(clamp(dot(normalize(vW-uCam.xyz),uSun.xyz),0.,1.),5.);
   float rim=(1.-density)*smoothstep(.02,.38,density);
   c*=1.06-.31*density;
   c+=uSunC.rgb*rim*(.075+.18*forward)*cloud(vW);
   a*=.82+.23*density;
  }else{
   // A hot, nearly white heart, orange turbulent middle and cooling soot.
   float heat=smoothstep(.13,.94,density)*smoothstep(.08,.78,vC.a);
   vec3 ember=vec3(1.,.19,.028),core=vec3(1.,.83,.54);
   c=mix(ember,core,heat)*mix(.8,6.2,heat)*(.38+.62*vC.g);
   a*=.78+.22*density;
  }
 }
 o=vec4(fin(c)*a,a*(1.-vD.y));
