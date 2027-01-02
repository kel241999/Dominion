"""puts the modules back into one page. usage: python3 build.py [outfile]"""
import re,sys
ORDER=['core','data','geo','sim','landmarks','continents','econ','pol','dip','war','me','more','action','systems','programs','forum','squads','battle','urban','ground','conduct','tactics','stand','life','folk','sport','coin','civil','frontier','cyber','horizons','art','face','audio','din','orbit','camera','landscape','atlas','forces3d','combatfx','mapview','motion','squadview','battleview','gl3','kit3','land3','field3','arsenal3','icon3','view3','store','ui','ui2','groundview','ui3','ui4','programview','forumview','strategicview','intelligence','camps','backchannel','orbital','bourse','congress','aftermath','homefront','statecraftview','conferenceview','landmarkview','officeview','folkview','gameday','sportview','coinview','frontierview','cyberview','horizonview','statehouse','statehouseview','accounts','cameraview','homeview','command','resume','civicsecurity','sovereignty','character','tourism','maritime','navy','seazones','seaview','sea3','navyview','spycraft','spyview','agents','foundry','street','senate','foundryview','streetview','senateview','continentview','seazoneview','seapower','fullscreen','districts','justices','airgroup','house','operations','future']
s=open('orig.html').read()
i=s.index('<script>\n/* ==== core.js');j=s.index('</script>',i)
import os
css=open('new/extra.css').read() if os.path.exists('new/extra.css') else ''
# Near-Earth tracking belongs only to the modern release.
css+='\n'+open('new/tracking.css').read()
css+='\n'+open('new/social2030.css').read()+'\n'+open('new/modern2030.css').read()
from new import assault2030
css+=assault2030.css()
head=s[:i].replace('</style>',css+'</style>',1)
if os.path.exists('new/meta.txt'): head=re.sub(r'<meta name="claude:search" content="[^"]*">',lambda m:'<meta name="claude:search" content="'+open('new/meta.txt').read().strip()+'">',head)
head=head.replace('<title>Dominion</title>','<title>Dominion 2030</title>',1)
js='\n'.join(open(f'new/{f}.js').read().rstrip('\n')+'\n' for f in ORDER if os.path.exists(f'new/{f}.js'))
# Modern-only hooks. The 2100 builder reads ORDER but owns its renderer and network.
def modern(old,new):
    global js
    if js.count(old)!=1: raise ValueError('2030 source hook changed: '+old)
    js=js.replace(old,new)
# The 2100 builder reads the common rules separately. Only modern wars
# require ten distinct countries. Existing world wars keep their treaty rules.
modern("const count=w.A.length+w.B.length;\n if(count>=6){",
       "const count=new Set([...w.A,...w.B]).size;\n if(count>=10){")
modern("'Six nations have entered the conflict.", "count+' countries have entered the conflict.")
modern("Six participants start a world war.", "10 or more countries in one conflict start a world war.")
modern("Three participants make a regional war. Six make a world war.",
       "3 countries start a regional war. 10 or more in the same conflict start a world war.")
modern("return card(E(w.nm),", "return card(E(w.nm)+' · '+new Set([...w.A,...w.B]).size+' countries',")
modern("news:'wire'", "news:'pulse'")
modern("['news','News']", "['news','Pulse']")
modern("news:[['wire','The Wire']", "news:[['pulse','Social'],['trends','Trending'],['wire','The Wire']")
modern("sites.forEach((s,i)=>monument", "D.rooftops2030(m,c,x,capital);\n  sites.forEach((s,i)=>monument")
modern("biomes[c.terr],.66","biomes[c.terr],.46")
modern("'#154a69'","'#13607b'")
modern("'#0b314f'","'#093754'")
modern("stroke(g,shore,'#ecfffa9c',4);","stroke(g,shore,'#36dfd634',10);stroke(g,shore,'#adffefa1',3);")
modern("0x427599,0x88b8cc,0x5286a2","0x27577e,0x68bace,0x386fa1")
modern("0xd1ecfa,0xd1ecfa","0x94c3d7,0xffde9e")
modern("if(detail||cap||x.seat||x.temple)s.visible.push(t.city);","if(detail||cap||x.seat||x.temple)s.visible.push(z<.42?D.skyline2030(t,c,x,cap):t.city);")
# Reduce software raster work during gestures. The settle timer restores full detail.
modern('return moving?.85:1.75','return moving?.74:1.75')
modern("if(detail&&(!low||close))s.visible.push(t.trees);","if(detail&&(!low||close)&&(gpu||close||!(m.an||m.vel||performance.now()-(m.tt||0)<100)))s.visible.push(t.trees);")
# Industrial health systems use the existing modern epidemic and economic cycle.
modern("['budget','Budget'],['biz'", "['budget','Budget'],['medicine','Medicine'],['biz'")
modern('this.industryMonth();this.restoreSites();','this.medicineMonth();this.industryMonth();this.restoreSites();')
modern('.0022*dis*C(2.6-n.hea', '.0022*dis*this.infectionRisk(n)*C(2.6-n.hea')
modern('const k=C(2.8-n.hea,.4,2.6);n.ec.shock', 'const k=C(2.8-n.hea,.4,2.6)*this.medicalGuard(n);n.ec.shock')
modern('n.epi=this.S.day+240;', 'this.medicalHit(n,k);')
modern('this.r.chance(.18*C(2.7-b.hea', 'this.r.chance(.18*this.infectionRisk(b)*C(2.7-b.hea')
modern('b.ec.shock+=.02*C(2.8-b.hea,.3,2.4);', 'const impact=C(2.8-b.hea,.3,2.4)*this.medicalGuard(b);b.ec.shock+=.02*impact;this.medicalHit(b,impact*.5);')
modern('p.g+=r.fac*q*','p.g+=r.fac*q*this.workforceHealth(n)*')
# Arctic terrain, sea zones and weather. The campaign's original geography stays intact.
modern("['navy','Navy'],['armory'", "['navy','Navy'],['arctic','Arctic'],['armory'")
modern('data-a="continents">Continents and who holds them</button>', 'data-a="continents">Continents and who holds them</button><button class="btn" style="margin-bottom:10px" data-a="tab:mil:arctic">Arctic · ice and shipping</button>')
modern("const box=`<h3>Sea zones</h3>", "const box=`<h3>Sea zones</h3><button class=\"btn\" data-a=\"tab:mil:arctic\">Arctic freight ↗</button>")
modern("btn('lense:sea','Show on the map')", "btn('locateSea:'+z.i,'Show on the map')")
modern('data-a="lense:sea">Show on the map', 'data-a="locateSea:-1">Show on the map')
modern("const orders=[];if(own){", "b+=D.arcticSummary(s,z);const orders=[];if(own){")
modern("/* the patrol itself,", "if(lens)D.arcticLabel(s,q,g,x,y+H);\n  /* the patrol itself,")
modern("/* who holds each sea, under its name */","if(lens)D.drawArcticRoutes(m,g);\n /* who holds each sea, under its name */")
modern("let v=T.value[z.i]*(.3+T.share[n.i][z.i]);","let v=T.value[z.i]*(.3+T.share[n.i][z.i]);if(D.arcticOpen(this.S.day)&&this.arcticRoute(z))v+=.5/D.SEA.cut;")
modern("terrain(c,this.noise,lake)", "terrain(c,this.noise,lake,c.y<=D.iceLine(this.G))")
modern("function terrain(c,noise,lake){","function terrain(c,noise,lake,polar){")
modern("mt=c.terr==='mount',hill=c.terr==='hills'", "mt=c.terr==='mount'||(polar&&c.id%4===0),hill=c.terr==='hills'||(polar&&!mt&&c.id%3===0)")
modern("snow=mt?high*C","snow=polar?2:mt?high*C")
modern("    return [x,y,z,R*s,", """    if(polar){
      const frost=C((z+n*2)/6,0,1);
      R=D.lerp(R,.73+.23*nz,frost);G=D.lerp(G,.89+.1*nz,frost);B=D.lerp(B,1.06,frost);tex*=1-frost
    }
    return [x,y,z,R*s,""")
modern("  /* each country's color", "  if(natural||political)D.snowfield(g,G,S.day,lens);\n  /* each country's color")
modern("    g.fillStyle=col;g.fill(p);stroke(g,p,col,1.7);", """    if(c.y<=D.iceLine(G)&&(natural||political))col=D.mix(col,'#ecfaff',natural?.85:.44);
    g.fillStyle=col;g.fill(p);stroke(g,p,col,1.7);""")
modern("  const shore=coastIn(m,box);","  if(box[1]<D.iceLine(G)+140)D.packIce(g,G,m.S.day);\n  const shore=coastIn(m,box);")
modern("    const R=S.R,TT=", "    D.packIce(g,G,S.day);\n    const R=S.R,TT=")
modern("    D.orbit(this,g,k);", "    D.orbit(this,g,k);if(this.lens==='pol'||this.lens==='sat')D.snowfield(g,G,S.day,this.lens);")
# Keep province economics and paths unchanged. Override only the battlefield.
modern("Object.entries(D.TERR).map(([k,b])", "Object.entries({...D.TERR,arctic:{n:'Arctic'}}).map(([k,b])")
modern("this.c=c;this.r=new D.Rng('b:'+c.seed)", "if(c.arctic||c.terr==='arctic')c={...c,arctic:true,terr:'tundra',sky:'snow'};this.c=c;this.r=new D.Rng('b:'+c.seed)")
modern("rein:near,sky:D.skyFor(c.terr,", "rein:near,arctic:c.y<=D.iceLine(sim.G),sky:D.skyFor(c.terr,")
modern("type:ty,terr:c.terr,coast:!!c.coast", "type:ty,arctic:c.y<=D.iceLine(s.G),terr:c.terr,coast:!!c.coast")
modern("D.TERR[s.G.land[f.r].terr].n.toLowerCase()", "s.G.land[f.r].y<=D.iceLine(s.G)?'Arctic snow':D.TERR[s.G.land[f.r].terr].n.toLowerCase()")
modern('alt="The battleground from above"><div><b>', '''alt="The battleground from above"><div>${b.c.arctic?'<small>ARCTIC · Snowfall and periodic whiteouts</small>':''}<b>''')
modern("  /* reeds round the ponds", """  if(b.c.arctic){
    const ice=M('glacier2030',K.glacier);
    for(let i=0;i<(low?14:38);i++){
      const x=i%2?-28-(i*19%32):W+28+(i*17%32),z=(i*73)%H;
      solid.add(ice,x,at(x,z)-5,z,i*.93,0,0,.75+(i%7)*.13,rgb([190,226,255]))
    }
  }
  /* reeds round the ponds""")
# Houses you can enter (houses2030.js, rooms2030.js, inside2030.js). The shared kit keeps its own, so 2100 is untouched.
def glsl(name):
    q=open('new/matter2030.glsl').read();i=q.index('//@ '+name+'\n')+len('//@ '+name+'\n');j=q.find('//@ ',i);return q[i:j if j>=0 else None].rstrip('\n')
modern("float shade(vec3 w,vec3 N){if(uSun.w<.01)return 1.;","bool gIn=false;/* under a roof that has been lifted off */\nfloat shade(vec3 w,vec3 N){if(uSun.w<.01)return 1.;")
modern(" if(all(lessThan(abs(a.xy-.5),vec2(.497))))k=tap(uSh0,a,uX0.z);"," if(!gIn&&all(lessThan(abs(a.xy-.5),vec2(.497))))k=tap(uSh0,a,uX0.z);")
modern("float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;vec4 t;","float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;vec4 t;gIn=vT.a<.9985;")
modern(" else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}"," else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}\n"+glsl('solids'))
modern(" if(wet>.01){b*=1.-.38*wet*step(.05,ro);"," if(wet>.01&&(m<26||m>30)&&!gIn){b*=1.-.38*wet*step(.05,ro);")
modern(" if(uSkyC.w>.02&&m>=4&&m<=9||uSkyC.w>.02&&m==20)"," if(!gIn&&(uSkyC.w>.02&&m>=4&&m<=9||uSkyC.w>.02&&(m==20||m==21||m==32)))")
modern("if(st==='block'){const f=C(h.tall||1,1,4);v=(f-1)*4+(h[4]%4)}","if(st==='block'){const f=C(h.tall||1,1,4),q=L2.length/4;v=(f-1)*q+((h[4]*5+i*3)%q)}")
modern("e={h,x:h[0],z:h[1],y,a:h[5]||0,st,m,","e={h,v,plan:o.plan,x:h[0],z:h[1],y,a:h[5]||0,st,m,")
modern("function repel(field,a,b){\n if((a.k==='air')!==(b.k==='air'))return;","function repel(field,a,b){\n if((a.k==='air')!==(b.k==='air')||a.room&&b.room&&a.room.i===b.room.i||a.duel&&a.duel===b.duel)return;")
# the scene draws those houses next to its own copies, and hands them their smoke, cracks and falls
modern("float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;vec4 t;gIn=vT.a<.9985;","float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;vec4 t;gIn=vT.a<.9985;if(gIn&&vD.y>0.&&(vL.y>vD.y||vL.y<vD.w))discard;")
modern("G.shadow(0,s0,F.s0,use=>{use(P.sRigid);st.solid.draw();","G.shadow(0,s0,F.s0,use=>{use(P.sRigid);st.solid.draw();this.halls(0);")
modern("G.shadow(1,s1,F.s1,use=>{use(P.sRigid);this.dyn.draw();","G.shadow(1,s1,F.s1,use=>{use(P.sRigid);this.dyn.draw();this.halls(1);")
modern("let u=use(P.rigid);st.solid.draw();this.dyn.draw();","let u=use(P.rigid);st.solid.draw();this.dyn.draw();this.halls(2);")
_a=js.index("    for(const e of st.houses){const h=e.h;if(e.gone)continue;const q=1-h[6]/h[7];if(q>.22");_b=js.index("\n",_a)
js=js[:_a]+"    this.homes(dt);"+js[_b:]
modern("fx.discs.put(r.X,r.Z,(u.r+(r.men?2:3.5))*(1+(big-1)*.7),1,","fx.discs.put(r.hr?r.in.e.x:r.X,r.hr?r.in.e.z:r.Z,r.hr||(u.r+(r.men?2:3.5))*(1+(big-1)*.7),1,")
# close enough to look into a room, and from a little higher up when there is one to look into
modern("c.tz=C(c.tz,1,4.6);const f=1-1/c.tz,","c.tz=C(c.tz,1,8);const f=1-1/c.tz,")
modern("z=C(p.z*d/p.d,1,4.6);","z=C(p.z*d/p.d,1,8);")
modern("z=C(c.tz*Math.exp(-e.deltaY*.0014),1,4.6)","z=C(c.tz*Math.exp(-e.deltaY*.0014),1,8)")
modern("phi=mix(h.phi,.54,sm(1,4,c.z)),x=c.x,y=c.y;","phi=mix(h.phi,.54,sm(1,4,c.z))+this.lean(dt),x=c.x,y=c.y;")
# fingers: a tap on a wall means the house, a tap on a house your squad is in means the squad, and dragging there moves the camera
modern("const u=own(x,y);this.drag={u,x,y,X,Y,on:false,id:e.pointerId}","let u=own(x,y);const into=this.unitUnder(e)||(u?.room?u:null);if(u?.room||into)u=null;this.drag={u,into,x,y,X,Y,on:false,id:e.pointerId}")
modern("      else if(e.type==='pointerup'){\n        const sel=this.sel;","      else if(e.type==='pointerup'){\n        const sel=this.sel;if(d.into)d.u=d.into;")
modern("if(b.phase==='fight'&&!this.pause&&b.focusOn){let v=null,","if(b.phase==='fight'&&!this.pause&&b.focusOn&&!d.into&&!this.stormTap(e,d)){let v=null,")
modern("const q=this.off(u,d.x,d.y)-u.r*.6;if(q<m){m=q;v=u}}\n","const q=this.off(u,d.x,d.y)-u.r*.6;if(q<m){m=q;v=u}}if(!v)v=this.foeUnder(e,d);\n")
modern("const i=D.urban.nearestHouse(b,d.x,d.y),h=b.houses[i];","const i=this.houseTap(e,d),h=b.houses[i];")
modern("if(h&&(!d.u||hyp(d.u.x-d.x,d.u.y-d.y)>hyp(h[0]-d.x,h[1]-d.y))){","if(h&&!d.into&&(!d.u||hyp(d.u.x-d.x,d.u.y-d.y)>hyp(h[0]-d.x,h[1]-d.y))){")
modern("'Tap a mint building to take cover'","(D.rooms.can(S)?'Tap a building to go inside':'Tap a mint building to take cover')")
modern("(D.urban.heavy(S)?'Tap a gold building to demolish · drag to move'","(S.room?'Tap the field to send them out':D.urban.heavy(S)?'Tap a gold building to demolish · drag to move'")
# post2030.js: depth next to color, shade worked out from it, and a sharper last pass
modern("G3.P=P;G3.X=X;G3.calls=0;","G3.VS_FULL=VS_FULL;G3.P=P;G3.X=X;G3.calls=0;")
modern("R.one=target(w,h);const s=Math.min(want,maxS);","R.one=target(w,h);G3.depthFor(R,w,h);const s=Math.min(want,maxS);")
modern("  if(!R.ms){const b=rb(gl.DEPTH_COMPONENT24,0);","  if(!R.ms&&!R.dt){const b=rb(gl.DEPTH_COMPONENT24,0);")
modern("function wipe(){","function wipe(){G3.wipeMore(R);")
modern("gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);","gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|(R.dt?gl.DEPTH_BUFFER_BIT:0),gl.NEAREST);")
modern("gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)}\n  gl.bindVertexArray(empty);","gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)}\n  G3.occlude(R,w,h);gl.bindVertexArray(empty);")
modern("u=use(P.last);gl.uniform4fv(u.uGr,g.gr);","u=use(P.last);G3.lastMore(u,R);gl.uniform4fv(u.uGr,g.gr);")
modern("gl.clearColor(clear[0],clear[1],clear[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return p=>","gl.clearColor(clear[0],clear[1],clear[2],hdr?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return p=>")
modern("const FS_LAST=`precision highp float;uniform sampler2D uTex,uBl;uniform vec4 uGr,uLf,uGn;in vec2 vU;layout(location=0)out vec4 o;\nvoid main(){vec3 c=texture(uTex,vU).rgb;c+=texture(uBl,vU).rgb*uGr.w;","""const FS_LAST=`precision highp float;uniform sampler2D uTex,uBl,uAo;uniform highp sampler2D uDep;uniform vec4 uGr,uLf,uGn,uFx,uAq;in vec2 vU;layout(location=0)out vec4 o;
void main(){vec4 c4=texture(uTex,vU);vec3 c=c4.rgb;
 /* sharper, but never beyond what its neighbors allow */if(uFx.y>0.){vec2 t=uFx.zw;vec3 a=texture(uTex,vU+vec2(t.x,0.)).rgb,b=texture(uTex,vU-vec2(t.x,0.)).rgb,d=texture(uTex,vU+vec2(0.,t.y)).rgb,e=texture(uTex,vU-vec2(0.,t.y)).rgb,lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*uFx.y*.25,lo*.86,hi*1.12);}
 /* the shade lies on solid things only: smoke and water in front of them (kept in alpha) stay as they are */if(uFx.x>0.){float z=uAq.y/(texture(uDep,vU).r*2.-1.+uAq.x)/uAq.z;vec2 s=vec2(textureSize(uAo,0)),q=vU*s-.5,f=fract(q);q=(floor(q)+.5)/s;float w=0.,v=0.;for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1);vec4 t=texture(uAo,q+k/s);vec2 g=mix(1.-f,f,k);float p=g.x*g.y*(.002+max(0.,1.-abs(t.g+t.b/255.-z)*300.));v+=t.r*p;w+=p;}v/=w;v=mix(1.,v,uFx.x*(1.-clamp(c4.a,0.,1.)));c*=mix(vec3(.16,.13,.17)*(1.-v)+v,vec3(v),.5);}
 c+=texture(uBl,vU).rgb*uGr.w;""")
modern("c.vp=G3.mul(P,V);c.e=e;","c.vp=G3.mul(P,V);G3.pm=P;G3.far=far;c.e=e;")
modern("let u=use(P.rigid);st.solid.draw();","G3.shadeOff=!!(this.low||this.lite);gl.colorMask(true,true,true,!G3.hdr);let u=use(P.rigid);st.solid.draw();")
modern("    gl.enable(gl.BLEND);gl.depthMask(false);\n    if(this.water.on)","    gl.colorMask(true,true,true,true);gl.enable(gl.BLEND);gl.depthMask(false);\n    if(this.water.on)")
# dress2030.js: pavements under the roads, marks on them, and grass with blades
modern("  /* rails first, then dirt, then paved roads on top */","  L3.streets(b,g,z,run,off,rect,smudge);\n  /* rails first, then dirt, then paved roads on top */")
modern("  /* oil, tyre marks and patches */","  L3.lanes(b,g,z,run,off);\n  /* oil, tyre marks and patches */")
modern("if(c.z>1.7&&!this.low)st.grass.draw();","if(c.z>1.7&&!this.low){if(st.meadow?.length){use(P.rigid);this.grass(x0,x1,z0,z1)}else st.grass.draw()}")
modern(" if(vM==10||vM==11||vM==23||vM==25){float s=aC.a*uWind.z,"," if(vM==38){float s=max(p.y,0.)*uWind.z*.17,t=uCam.w*2.1+w.x*.05+w.z*.037;w.xz+=vec2(sin(t)+.5*sin(t*2.3+iD.z*9.),cos(t*.8)*.6)*s;}\n if(vM==10||vM==11||vM==23||vM==25){float s=aC.a*uWind.z,")
# close to the ground its grain shows
modern(" float wd=m.b*2.;N=normalize(N+vec3(q.x,0.,q.y)*.62+nn*.8);",""" {float D2=length(vW-uCam.xyz),k9=smoothstep(620.,170.,D2);if(k9>.01){vec4 a9=texture(uAlb,vec3(u*5.3,0.)),b9=texture(uAlb,vec3(u*3.7+.3,1.)),c9=texture(uAlb,vec3(vW.xz*.155,5.));float w9=clamp(p.a*1.3,0.,1.),g9=mix(mix(a9.a,b9.a,d),c9.a,w9*max(k.r,k.b));b*=mix(1.,.52+g9*.98,k9*.62);vec2 n9=mix(texture(uNrm,vec3(u*5.3,0.)).xy,texture(uNrm,vec3(vW.xz*.155,5.)).xy,w9)*2.-1.;q+=n9*k9*.55;}}
 float wd=m.b*2.;N=normalize(N+vec3(q.x,0.,q.y)*.62+nn*.8);""")
# phones that struggle get the plainer copies of the houses
modern("M=(k,f)=>G3.mesh(k,f),solid=new G3.Crowd(1)","M=(k,f)=>(low||D.auto3?.lite)&&f.lite?G3.mesh(k+'~',f.lite):G3.mesh(k,f),solid=new G3.Crowd(1)")
modern(" if(m!=17&&m!=11&&m!=12&&vD.x>.01){float n=texture(uAlb,",glsl('armor')+"\n if(m!=17&&m!=11&&m!=12&&vD.x>.01){float n=texture(uAlb,")
# leaves in the sun were close to neon
modern("b*=vT.rgb*2.;b=mix(b,vec3(.02,.016,.012),vD.x*.85);","b*=vT.rgb*2.;if(vM!=23){b*=vec3(.80,.74,.86);b=mix(vec3(dot(b,vec3(.3,.59,.11))),b,.86);th*=.55;}b=mix(b,vec3(.02,.016,.012),vD.x*.85);")
modern("else if(m==11){b*=vT.rgb*2.;t=tri(0.,vW,nl,.05,nn);b*=.5+t.a;th=.2;","else if(m==11){b*=vT.rgb*2.*vec3(.88,.84,.92);t=tri(0.,vW,nl,.05,nn);b*=.5+t.a;th=.12;")
# map2030.js: the world map keeps its lines as distances and grows its grain on the card. The old shaders and painted lines stay for cards that can not run it
modern("  shader(gl.VERTEX_SHADER,`\n    attribute vec3 pos;\n    attribute vec4 tint;","  const fine=!D.mapPlain&&gl.getExtension('OES_standard_derivatives');if(!fine)D.mapPlain=1;\n  shader(gl.VERTEX_SHADER,fine?`"+glsl('mapV')+"`:`\n    attribute vec3 pos;\n    attribute vec4 tint;")
modern("  shader(gl.FRAGMENT_SHADER,`\n    precision mediump float;\n    varying vec4 vColor;","  shader(gl.FRAGMENT_SHADER,fine?`"+glsl('mapF')+"`:`\n    precision mediump float;\n    varying vec4 vColor;")
modern("  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);\n  // Shapes stay","  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);const ink=fine?D.mapInk(gl,uniform):()=>{};\n  // Shapes stay")
modern("gl.generateMipmap(gl.TEXTURE_2D);last=tex;\n    }","gl.generateMipmap(gl.TEXTURE_2D);last=tex;\n    }\n    ink(tex);")
modern("try{gpu=hardware()}catch(e){console.warn('Using CPU terrain',e);gpu=null}","try{gpu=hardware()}catch(e){gpu=null;if(!D.mapPlain){D.mapPlain=1;try{gpu=hardware()}catch(_){gpu=null}}if(!gpu)console.warn('Using CPU terrain',e)}")
modern("function render(m,s){\n  card(m);","function render(m,s){\n  card(m);if(D.mapPlain&&s.tex.ink)for(const _ of plate(m,s,s.detail,s.close));")
modern("  if(!t.data)t.data=t.canvas.getContext('2d').getImageData(0,0,t.w,t.w).data;","  if(!t.data)t.data=t.ink?D.flatSheet(t):t.canvas.getContext('2d').getImageData(0,0,t.w,t.w).data;")
# Keep the last complete terrain and distance sheets readable throughout
# background work, including camera changes and GPU fallback.
modern("const canvas=s.tex?.canvas||document.createElement('canvas');",
       "const canvas=s.spare2030||document.createElement('canvas');")
modern("  s.tex={w,off,scale,canvas};\n}","  const next={w,off,scale,canvas,lens,lines:{G,roads,national,regions,riv:m.riv},ink:ink?yield* D.inkMap(m,s,{national,regions,cold,detail:detail||lens==='infra'}):null};\n  s.spare2030=s.tex?.canvas;s.tex=next;\n}")
modern("ground.push(x.owner,x.ctrl,x.fallout", "ground.push(detail?x.inf:0,x.owner,x.ctrl,x.fallout")
modern("g.lineDashOffset=D.display.reduced?0:-t*8;g.stroke();","g.lineDashOffset=0;g.stroke();")
modern("function* plate(m,s,detail,close){","function* plate(m,s,detail,close,quick){")
modern("const {S,G,lens}=m,natural=lens==='sat',political=lens==='pol';let k9=0;","const {S,G,lens}=m,natural=lens==='sat',political=lens==='pol';let k9=0;const ink=!!card(m)&&D.inkReady(m,s,detail,quick);")
modern("if((c.terr==='farm'||c.terr==='plains')&&(political||natural||lens==='infra')){","if(!ink&&(c.terr==='farm'||c.terr==='plains')&&(political||natural||lens==='infra')){")
modern("  D.paintLakes(g,G);\n","  if(!ink)D.paintLakes(g,G);\n")
modern("  stroke(g,regions,natural?","  if(!ink){stroke(g,regions,natural?")
modern("'#ffe4a2ee',.65);g.setLineDash([]);yield flush(g);","'#ffe4a2ee',.65);g.setLineDash([]);yield flush(g)}")
modern("      const d=Math.min(13,6+a.inf*.72);\n      g.fillStyle='#3e515973';g.fillRect(c.x-d,c.y-d,d*2,d*2);\n      g.fillStyle='#f7ebe370';\n      for(let k=-11;k<=11;k+=4.4)if(Math.abs(k)<d){","      const d=Math.min(13,6+a.inf*.72);\n      if(!ink){g.fillStyle='#3e515973';g.fillRect(c.x-d,c.y-d,d*2,d*2)}\n      g.fillStyle='#f7ebe370';\n      for(let k=-11;k<=11&&!ink;k+=4.4)if(Math.abs(k)<d){")
modern("const d=Math.min(m.d,gpu?2:motionResolution(moving),","const d=Math.min(m.d,gpu?2*D.mapPace(m,moving):motionResolution(moving),")
# the first picture of a world is the quick one, and the sharp lines follow a few strokes at a time
modern("{for(const _ of plate(m,s,s.detail,s.close));s.key=v.ground}\n    s.now=v.now;s.hard=v.hard;s.job=null;","{for(const _ of plate(m,s,s.detail,s.close,1));s.key=v.ground;s.job=null}\n    s.now=v.now;s.hard=v.hard;if(!s.job&&!s.tex.ink&&!D.mapPlain&&gpu){s.job=plate(m,s,s.detail,s.close);s.next=v.ground}")
# bare rock and snow are still ground, not walls with windows
modern("return [x,y,z,R*s,G*(s+blue*.5),B*(s+blue),tex];","return [x,y,z,R*s,G*(s+blue*.5),B*(s+blue),Math.max(.03,tex)];")
# Yield between 2030 monthly extensions as well as between the core simulation phases.
# Keep the synchronous month() entry point for callers outside the frame loop.
modern('this.sliced=true;this.month();yield','yield;yield*this.monthExtras();yield')
modern('if(this.sliced){this.sliced=false;return}', 'for(const _ of this.monthParts());')
modern('    for(const _ of this.monthParts());\n  }\n  *monthParts(){',
       '    for(const _ of this.monthExtras());\n  }\n  *monthExtras(){}\n  *monthParts(){')
modern('this.parts=null;this.sliced=false;throw e','this.parts=null;throw e')
# Each module chains its predecessor before running its own work, in build order.
def monthly_extension(match):
    return 'M.monthExtras=function*(){yield*'+match[1]+'.call(this);yield;'
js,count=re.subn(r'M\.month=function\(\)\{\s*(month|step)\.call\(this\);',monthly_extension,js)
if count!=11 or js.count('=M.month;')!=count:
    raise ValueError('Review 2030 monthly extension order')
js=js.replace('=M.month;', '=M.monthExtras;')
modern('this.intelMonth();this.cyberMonth()', 'this.intelMonth();yield;this.cyberMonth()')
modern('this.medicineMonth();this.industryMonth();this.restoreSites();',
       'this.medicineMonth();yield;this.industryMonth();yield;this.restoreSites();')
modern('this.straitMonth();this.covertAI()', 'this.straitMonth();yield;this.covertAI()')
# Trade access is directional and unchanged across goods within a single market clearing.
modern('const F=N.map(()=>N.map(()=>0)),delivery=', '''const rates=N.map(()=>[]);
  const rate=(i,j)=>rates[i][j]??=this.access(i,j);
  const F=N.map(()=>N.map(()=>0)),delivery=''')
modern('const a=this.access(i,j);const v=', 'const a=rate(i,j);const v=')
modern('Math.min(this.access(i,j),this.access(j,i))','Math.min(rate(i,j),rate(j,i))')
# A timed save must not force the rest of a partial day through sim.save().
# Leave the timer due until a complete day. Lifecycle saves still run immediately.
modern('if(U.sv>20&&s.day!==U.svd)', 'if(U.sv>20&&!U.sim.parts&&s.day!==U.svd)')
modern('if(U.live&&S().day%360===0)U.autosave();',
       'if(U.live&&S().day%360===0){U.sv=0;U.svd=S().day;U.autosave()}')
# Leave time for drawing the map and handling input on busy frames.
modern('8-performance.now()+start','5-performance.now()+start')
modern('if(U.acc>=1&&performance.now()-start>=8)', 'if(U.acc>=1&&performance.now()-start>=5)')
# Use a drawn capital star so the atlas does not depend on the phone's symbol fonts.
modern("function label(text,x,y,size,color,style='700',force=false){","function label(text,x,y,size,color,style='700',force=false,capital=false){")
modern('const r=g.measureText(text).width/2+4;', 'const r=g.measureText(text).width/2+4+(capital?9:0);')
modern("rects.push({x,y,r,size});g.lineWidth=3.5;", """rects.push({x,y,r,size});
    if(capital){
      g.beginPath();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2,d=i%2?3.3:7;
        g.lineTo(x-r+11+Math.cos(a)*d,y+Math.sin(a)*d)
      }
      g.closePath();g.lineWidth=2.5;g.strokeStyle='#081932';g.stroke();g.fillStyle='#ffda79';g.fill();x+=9
    }
    g.lineWidth=3.5;""")
modern("label((cap?'★  ':'')+x.nm,X,Y+dy,","label(x.nm,X,Y+dy,")
modern("cap?'700':'600',cap&&z>1.3);","cap?'700':'600',cap&&z>1.3,cap);")

# Keep presentation hooks isolated from the 2100 renderer.
def section(start,end,replacement):
    left=js.index(start)
    right=js.index(end,left)
    modern(js[left:right],replacement)
section("g.strokeStyle='#aeeafa99';g.lineWidth=1.3;", "  g.restore();", "D.wake2030(g,t,x);\n")
section("g.strokeStyle='rgba(190,232,222,.28)';", "    this.plane(g);", "D.swell2030(this,g,t);\n")
section('for(let i=0;i<5;i++){const q=(t*1.3+i*.37+f.id*.1)%1','const p=1+.1*Math.sin(t*6);','D.battle2030(g,X,Y,cs,t,f.id);')
modern("g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=(9+p*4)", "g.fillStyle='#65f5eb1a';g.fill(this.p2[this.sel]);g.strokeStyle='#49f8eb65';g.lineWidth=(9+p*4)")
modern("g.strokeStyle='#fff';g.lineWidth=2.6/Math.max(.5,z)", "g.strokeStyle='#e6fffa';g.lineWidth=2.6/Math.max(.5,z)")
modern("if(v.still){disc(g,0,0,r*.34,",'''if(!v.still&&q<.32&&D.display.quality!=='Low'){
    const size=r*(.8+q),glow=D.blastGlow2030();
    g.save();g.globalAlpha=1-q/.32;g.drawImage(glow,-size,-size,size*2,size*2);g.restore()
  }
  if(v.still){disc(g,0,0,r*.34,''')
# Only the modern campaign uses the animated landscape and pan cache.
modern('  ocean(m,g);\n  const frame=render(m,s);\n  g.setTransform(m.d,0,0,m.d,0,0);\n  g.drawImage(frame,0,0,m.w,m.h);',
       '  D.travel2030(m,s,ocean,render);\n  g.setTransform(m.d,0,0,m.d,0,0);')
modern('s.visible=[];s.detail=detail;', 'const slack=D.panSlack2030(m);s.visible=[];s.detail=detail;')
modern('if(!visible(m,c,100))continue;', 'if(!visible(m,c,100+slack))continue;')
modern('if(sig!==tile.sig){tile.city=', 'if(sig!==tile.sig){this.revision=(this.revision||0)+1;tile.city=')
modern('if(own!==tile.own){tile.own=', 'if(own!==tile.own){this.revision=(this.revision||0)+1;tile.own=')
modern('if(t.dKey!==key){t.district=', 'if(t.dKey!==key){if(t.dKey)s.revision=(s.revision||0)+1;t.district=')
modern('const armyPos=S.armies.filter(', 'const armyPos=!live||z>=.98?[]:S.armies.filter(')
modern('m.chip(g,X+Math.max(18,16*z),Y-8,','if(X+Math.max(18,16*z)<-14||X>w+14||Y<-10||Y>h+24)continue;\n    m.chip(g,X+Math.max(18,16*z),Y-8,')
modern('if(this.news){const big=', 'if(this.news){if(this.scene)this.scene.travel=null;const big=')
modern('    D.twilight(this,g);this.plane(g,', '    D.twilight(this,g);D.life2030(this,g,t);this.plane(g,')
modern("g.save();g.translate(x,y);g.rotate(an);g.globalAlpha=on?1:.6;if(b[2])",
       "g.save();g.translate(x,y);g.rotate(an);if(!b[2]&&D.display.terrain){const size=C(1.45/z,.32,1);g.scale(size,size)}g.globalAlpha=on?1:.6;if(b[2])")
modern("m.round(x,y,0,[[w,.1],[w*.86,h*.45],[0,h]],color,5);",
       "D.canopy2030(m,c,x,y,w,h,color);")
modern("if(detail){\n    for(const c of G.land){\n      const t=s.cells[c.r],a=S.R[c.r];",
       "if(detail){\n    for(const c of G.land){\n      const t=s.cells[c.r],a=S.R[c.r];\n      if(natural||political)D.ground2030(g,c,t,a,G);")
modern('D.districtMesh(c,x,t,S,cap);','D.districtMesh(c,x,t,S,cap,G);')
modern('D.districtMesh=function(c,x,t,S,cap){','D.districtMesh=function(c,x,t,S,cap,G){')
modern(' return m.finish()\n};\nD.cityLabel=', ' if(G)D.suburbs2030(m,c,t,x,S,G);\n return m.finish()\n};\nD.cityLabel=')
modern('const key=D.districtKey(S,x,cap)+t.sig;', "const key=D.districtKey(S,x,cap)+t.sig+low;")
# Keep the CPU fallback sharp up close, skip texture filtering during gestures.
modern('  soft.clear(w,h);', "  v.filter=!moving&&m.c.z>1.8&&D.display.quality!=='Low';\n  soft.clear(w,h);")
modern('          if(k&&tex){\n            const ix=', '''          if(k&&tex&&v.filter){
            const u=(buf[i]+dx*f+ex*g+off)*step-.5,vv=(buf[i+1]+dy*f+ey*g+off)*step-.5;
            const x0=Math.floor(u),y0=Math.floor(vv),p=u-x0,q=vv-y0;
            const j=(y0*tex.w+x0)*4,l=j+tex.w*4,T=tex.data;
            const A=k*(1-p)*(1-q),B1=k*p*(1-q),E=k*(1-p)*q,F=k*p*q;
            R+=T[j]*A+T[j+4]*B1+T[l]*E+T[l+4]*F;
            G+=T[j+1]*A+T[j+5]*B1+T[l+1]*E+T[l+5]*F;
            B+=T[j+2]*A+T[j+6]*B1+T[l+2]*E+T[l+6]*F;
          }else if(k&&tex){
            const ix=''')
modern("stroke(g,roads,'#242e38be',3.4);stroke(g,roads,'#94a6ae',2);",
       "stroke(g,roads,'#b8b5a7d9',3.1);stroke(g,roads,'#414a50',2.2);")
modern("m.plane(g);g.setLineDash([4,6]);", "D.cliff2030(m,g,wall);\n  m.plane(g);g.setLineDash([4,6]);")
# 2030 conventional missile command. Preserve the old grid order and in-flight saves.
modern("['force','Forces'],['operations','Bases & operations']", "['force','Forces'],['missiles','Missiles'],['operations','Bases & operations']")
section(" if(k!=='fire'||!b?.alive", "\n};\nM.gridImpact=", " return k==='fire'&&this.launch2030(n,'icbm',id,b?.cap)")
modern("'ICBM report',[this.gridImpact(this.n(q.from),this.n(q.to),q.r)]",
       "D.missile2030(q).name+' report',[this.resolve2030(q)]")
section(" h+='<details><summary>Conventional ICBM", " h+=g.core?", """ h+='<button class="btn" data-a="tab:mil:missiles">Missiles · Conventional ICBM and long-range arsenal →</button><h3>Singularity · 2070</h3>';
""")
modern('D.life2030(this,g,t);this.plane(g,', 'D.life2030(this,g,t);D.tracks2030(this,g,fr);this.plane(g,')

modern('${U.cityBrief(s,n,x)}', """${me()&&!mine?`<button class="btn" data-a="target2030:${id}">Missile command →</button>`:''}${U.cityBrief(s,n,x)}""")
import json
kit=json.load(open('blender/kit.json'))
field=open('blender/field.js').read().replace('FIELD_DATA',json.dumps(kit,separators=(',',':')))
js+= '\n'+field+'\n'+open('new/tracking.js').read()
js+='\n'+open('new/modern2030.js').read()+'\n'+open('new/social2030.js').read()
js+='\n'+open('new/arctic2030.js').read()+'\n'+open('new/medicine2030.js').read()
js+='\n'+open('new/houses2030.js').read()+'\n'+open('new/rooms2030.js').read()+'\n'+open('new/inside2030.js').read()+'\n'+open('new/roomsview2030.js').read()+'\n'+open('new/post2030.js').read()+'\n'+open('new/dress2030.js').read()+'\n'+open('new/map2030.js').read()
js+='\n'+open('new/caucus.js').read()
js+='\n'+open('new/living2030.js').read()
js+='\n'+open('new/missiles2030.js').read()
from new.pbr2030 import install
js=install(js)
js+='\n'+open('new/impact2030.js').read()
js+='\n'+open('new/spacecombat2030.js').read()+'\n'+open('new/spaceview2030.js').read()
# Airborne troops, missions, the new battlegrounds and the night they are fought in.
js=assault2030.append(assault2030.views(assault2030.install(js)))
out=head+'<script>\n'+js+'\nD.ui.boot();\n'+s[j:]
open(sys.argv[1] if len(sys.argv)>1 else 'index.html','w').write(out);print(len(out))
