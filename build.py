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
head=s[:i].replace('</style>',css+'</style>',1)
if os.path.exists('new/meta.txt'): head=re.sub(r'<meta name="claude:search" content="[^"]*">',lambda m:'<meta name="claude:search" content="'+open('new/meta.txt').read().strip()+'">',head)
head=head.replace('<title>Dominion</title>','<title>Dominion 2030</title>',1)
js='\n'.join(open(f'new/{f}.js').read().rstrip('\n')+'\n' for f in ORDER if os.path.exists(f'new/{f}.js'))
# Modern-only hooks. The 2100 builder reads ORDER but owns its renderer and network.
def modern(old,new):
    global js
    if js.count(old)!=1: raise ValueError('2030 source hook changed: '+old)
    js=js.replace(old,new)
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
import json
kit=json.load(open('blender/kit.json'))
field=open('blender/field.js').read().replace('FIELD_DATA',json.dumps(kit,separators=(',',':')))
js+= '\n'+field+'\n'+open('new/tracking.js').read()
js+='\n'+open('new/modern2030.js').read()+'\n'+open('new/social2030.js').read()
js+='\n'+open('new/arctic2030.js').read()+'\n'+open('new/medicine2030.js').read()
js+='\n'+open('new/houses2030.js').read()+'\n'+open('new/rooms2030.js').read()+'\n'+open('new/inside2030.js').read()+'\n'+open('new/roomsview2030.js').read()
out=head+'<script>\n'+js+'\nD.ui.boot();\n'+s[j:]
open(sys.argv[1] if len(sys.argv)>1 else 'index.html','w').write(out);print(len(out))
