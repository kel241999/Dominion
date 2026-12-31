"""Build inside 2100/ from the same pinned Modern source as the first release."""
from pathlib import Path
import ast, re, json, base64
root = Path(__file__).resolve().parent
modern = root if (root/'orig.html').exists() else root.parent
def read(p): return (modern/p).read_text()
order = ast.literal_eval(next(x.split('=',1)[1] for x in read('build.py').splitlines() if x.startswith('ORDER=')))
head=read('orig.html').split('<script>\n/* ==== core.js')[0]
head=head.replace('<title>Dominion</title>','<title>Dominion 2100</title>\n<link rel="preload" href="bridge.webp" as="image">')
head=re.sub(r'<meta name="claude:search".*?>','<meta name="description" content="Dominion 2100. Command a nation from orbit in a world of autonomous armies and failing treaties.">',head)
head=head.replace('</style>',read('new/extra.css')+'\n'+(root/'bridge.css').read_text()+'</style>',1)
assert 'content="Dominion 2030"' in head
head=head.replace('content="Dominion 2030"','content="Dominion 2100"')
# The page shows itself before the letters arrive, and it can live on a home screen.
fonts=re.search(r'<link rel="stylesheet" href="(https://fonts\.googleapis[^"]+)">',head)
head=head.replace(fonts.group(0),'<link rel="stylesheet" href="'+fonts.group(1)+'" media="print" onload="this.media=\'all\'">')
head=head.replace('</title>','</title>\n<link rel="manifest" href="app.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png">',1)
assert '<div id="app"></div>' in head
head=head.replace('<div id="app"></div>','<div id="app"><div class="boot2100"><i></i><b>DOMINION 2100</b><span>Coming into orbit</span></div></div>')
GLSL=dict(re.findall(r'//@ (\w+)\n(.*?)(?=\n//@ |\Z)',(root/'matter.glsl').read_text(),re.S))
def swap(s,a,b,n=1):
    assert s.count(a)>=1,'2100 build: missing '+a[:70]
    return s.replace(a,b,n)
# In 2100 word travels by post, not by paper.
FEED={'ui':[('The papers call you ','Pulse calls you '),('Every year the Wire ranks the world','Every year Pulse ranks the world')],
 'me':[('The papers call you ','Pulse calls you '),("The country's biggest paper has given its front page to ","The most followed account in the country has pinned a thread about ")],
 'data':[('Protests and scandals reach the papers','Protests and scandals go viral')],
 'house':[(' in the papers',' trending')],
 'life':[(' was on television, sleeves rolled up',' was live on Pulse, sleeves rolled up')],
 'intelligence':[(' Reporters want an answer before tonight’s broadcast.',' It is the top trend on Pulse, and people want an answer tonight.')],
 'statehouse':[('Leaked Papers Show ','Leaked Files Show ')],
 'action':[('Reporters have the story. So do the families.','The clip is on Pulse. The families saw it there first.')],
 'camps':[('reached the press.','reached Pulse.')],
 'spycraft':[('Someone is feeding the press.','Someone is feeding it to Pulse.'),('spread forged papers about us','spread deepfakes about us')],
 'ui2':[('It is all over their papers.','It is all over their feeds.')],
 'ui3':[('Every headline will use these names','Every post will use these names')],
 'more':[('they have read the same newspaper you have','they follow the same accounts you do')]}
# The machines and the media of 2100. Every phrase has to exist in the shared source, so a change there stops the build here.
WORDS={
 'data':[("Fast wheeled vehicles. Each drops a rifle squad at first contact, then covers it with an autocannon","Fast hover carriers. Each sets down a rifle squad at first contact, then covers it with a rail cannon"),
  ("n:'RPG teams',s:'Shoulder-fired rockets. Bring down gunships, drones and strike jets, and punch through armor'","n:'Lancer teams',s:'Smart missiles from the shoulder. Bring down gunships, drones and strike jets, and burn through armor'"),
  ("Uncrewed walkers count twice when capturing ground. Jamming slows their fire.","Autonomous striders count twice when capturing ground. Jamming slows their fire."),
  ("n:'Marine mortar',s:'Amphibious team firing fast explosive rounds'","n:'Marine launcher',s:'Amphibious team firing fast seeker rounds'"),
  ("Land-based missiles plus an automatic defense gun within 110 range","Shore missiles plus a point-defense laser within 110 range"),
  ("Light rifle squads cross water and capture ground quickly","Powered light squads cross water and capture ground quickly"),
  ("n:'Army helicopter',s:'Close air support against armor. Adds air control alongside the Air Force'","n:'Army gunship',s:'Ducted-fan air support against armor. Adds air control alongside the Air Force'"),
  ("n:'Battle tanks',s:'Breaks lines, weak in forest and city. A roof gun shoots at aircraft'","n:'Rail tanks',s:'Hover armor with a rail gun. Breaks lines, weak in forest and city. A roof laser shoots at aircraft'"),
  ("n:'Air defense guns',s:'Radar-guided guns behind blast walls. They shield their neighbors'","n:'Flak lasers',s:'Tracking lasers behind blast walls. They shield their neighbors'"),
  ("Fast eyes, marks targets for others","Fast sensors on hover pads, marks targets for others"),
  ("Ammo and repairs, makes others better","Power cells and repair drones, makes others better"),
  ("n:'Artillery',s:'Huge range, helpless up close'","n:'Rail artillery',s:'Huge range, helpless up close'"),
  ("n:'Attack helicopter',s:'Flies over anything. Rockets and dug-in guns bring it down fast'","n:'Attack gunship',s:'Ducted fans and missile racks. Lancers and dug-in lasers bring it down fast'"),
  ("Keeps infantry in the fight","Field surgeons and care drones. Keep infantry in the fight"),
  ("Get the trucks across","Get the haulers across"),("oil:'Oil field'","oil:'Carbon field'")],
 'battle':[("['Rocket teams','Hits armor and aircraft hard'","['Lancer teams','Hits armor and aircraft hard'"),(" trucks got through"," haulers got through")],
 'ground':[("Bring five trucks through","Bring five haulers through")],
 'action':[("Your broadcasts are reaching ","Your posts are trending in "),("have barricaded the university and are broadcasting their demands","have barricaded the university and are streaming their demands"),
  ("Laid-off workers parked trucks across every highway into","Laid-off workers parked haulers across every highway into"),("An officer drove a truck into the barricade","An officer drove a carrier into the barricade")],
 'backchannel':[("An aide talked to reporters.","An aide posted about it.")],
 'camps':[("released satellite images of the site","released orbital scans of the site")],
 'dip':[("Trucks were lined up at the border before the ink dried.","Freight was lined up at the border before the ink dried.")],
 'folk':[("a leader's own vote is front-page news","a leader's own vote is the top post of the day")],
 'folkview':[("The photo made every front page.","The clip is on every feed.")],
 'forumview':[("The press checks it after one year.","Pulse checks it after one year.")],
 'horizons':[("'oil shortage'","'carbon shortage'")],
 'horizonview':[("'Oil demand'","'Carbon demand'")],
 'house':[],
 'life':[("The flags came down to half-mast before the morning news.","The flags came down to half-mast before sunrise.")],
 'me':[("Twelve trucks of fuel and ammunition are crossing open country","Twelve haulers of power cells and ammunition are crossing open country"),("Defend the trucks","Defend the haulers")],
 'more':[("He has been copying cables for three years","He has been copying sealed channels for three years")],
 'statehouse':[("`Reporters in ${","`Accounts in ${")],
 'statehouseview':[("but the papers leaked","but the files leaked")],
 'sportview':[("'Watch it on television'","'Watch it live on Pulse'")],
 'street':[("s:'Ships, trucks and ports'","s:'Ships, haulers and orbital ports'"),("s:'Phones, clouds and cables'","s:'Lenses, clouds and laser links'"),("Traders stopped answering their phones.","Traders stopped answering their calls.")],
 'ui':[("aria-label=\"Follow the news\"","aria-label=\"Follow events\"")],
 'ui3':[("the camera follows the news.'","the camera follows events.'"),("'The camera follows the news'","'The camera follows events'"),("an eye that follows the news","an eye that follows events")]}
def module(name):
    s=read('new/'+name+'.js')
    if name=='mapview':
        s=s.replace('    /* front lines */','    D.auroraMap(this,g,t);\n    /* front lines */')
    if name=='battle':
        s=swap(s,'t:u.t,s:u.s,a:u.ta,r:u.r});if(hit)', 't:u.t,s:u.s,a:u.ta,r:u.r,i:u.id,g:g.id,hit});if(hit)')
    if name=='navy':
        s=swap(s,'D.sum(hulls)*1.51','D.sum(hulls)*1.51+(a.cores?.filter(Boolean).length||0)*.55')
    if name=='battle':
        s=s.replace('sky:D.skyFor(c.terr,', "sky:c.y<=D.iceLine(sim.G)?'snow':D.skyFor(c.terr,").replace('terr:c.terr,river:!!c.river', "terr:c.y<=D.iceLine(sim.G)?'tundra':c.terr,river:!!c.river")
    if name=='land3':
        s=swap(s,"paving:['#6e6a63'","paving:['#565d62'");s=swap(s,"plaza:['#8f8679'","plaza:['#8b9296'");s=swap(s,"concrete:['#918d84'","concrete:['#868d90'")
        i=s.index("    if(q2.k==='rail'){run(g,P,15,");j=s.index("    else if(q2.k==='dirt'",i)
        s=s[:i]+"    if(q2.k==='rail')D.rail2100(run,off,g,z,P);\n"+s[j:]
        i=s.index("    else{const a=dry?'#5b564e'");j=s.index("}}}\n",i)
        s=s[:i]+"    else D.road2100(run,off,g,z,P,w2,dry)}\n"+s[j+4:]
        s=swap(s,"solid.add(M('B'+q.k,o.f),q.x,","const kd=o.kinds?Math.abs(Math.round(q.x*.31+q.y*.17))%o.kinds.length:0;solid.add(o.kinds?M('B'+q.k+kd,o.kinds[kd]):M('B'+q.k,o.f),q.x,")
        s=swap(s,"const st=L.k==='downtown'?'block':r.pick(['box','fuel','box'])","const st=L.k==='downtown'?(z<-20||r.chance(.4)?'mega':'block'):r.pick(['box','fuel','box'])")
        s=s.replace('  /* reeds round the ponds', '''  if(t==='tundra'||b.sky==='snow'){
    const ice=M('glacier2100',K.glacier);
    for(let i=0;i<(low?14:38);i++){
      const x=i%2?-22-(i*19%32):W+22+(i*17%32),z=(i*73)%H;
      solid.add(ice,x,at(x,z)-5,z,i*.93,0,0,.75+(i%7)*.13,rgb([190,226,255]))
    }
  }
  /* reeds round the ponds''')
    if name=='sea3':
        s=swap(s,"G3.mesh('Sgun',gun5)","G3.mesh('Sgun',K.navalGun||gun5)");s=swap(s,"G3.mesh('uav',uav)","G3.mesh('uav',K.patrolDrone||uav)")
    if name=='forces3d':
        s=swap(s,"D.mix(n.col,'#6d7358',.66),D.mix(n.col2,'#3a4034',.7)","D.mix(n.col,'#93a0a8',.30),D.mix(n.col2,'#39424a',.6)")
        s=swap(s,"const scale=low?1.25:2,","const scale=low?1.25:2.5,");s=swap(s,"{img,limit},low?110:300)","{img,limit},low?110:170)")
    if name=='landscape':
        s=swap(s,"tile.city=city(c,x,capital,rng('city'),base,radar)","tile.city=(D.city2100||city)(c,x,capital,rng('city'),base,radar,monument)")
        s=s.replace('terrain(c,this.noise,lake)', 'terrain(c,this.noise,lake,c.y<=D.iceLine(this.G))')
        s=s.replace('function terrain(c,noise,lake){','function terrain(c,noise,lake,polar){')
        s=s.replace("mt=c.terr==='mount',hill=c.terr==='hills'", "mt=c.terr==='mount'||(polar&&c.id%4===0),hill=c.terr==='hills'||(polar&&!mt&&c.id%3===0)")
        s=s.replace('snow=mt?high*C','snow=polar?2:mt?high*C')
        s=s.replace('    return [x,y,z,R*s,','    if(polar){const frost=C((z+n*2)/6,0,1);R=D.lerp(R,.73+.23*nz,frost);G=D.lerp(G,.89+.1*nz,frost);B=D.lerp(B,1.06,frost);tex*=1-frost}\n    return [x,y,z,R*s,')
    if name=='atlas':
        # The map keeps its solid ground and its picking. In 2100 the picture of it is lit per pixel, and light spills over.
        a=s.index("    attribute vec3 pos;");s=s[:a]+GLSL['atlasV'].strip('\n')+s[s.index("`);",a):]
        a=s.index("    precision mediump float;");s=s[:a]+GLSL['atlasF'].strip('\n')+s[s.index("`);",a):]
        s=swap(s,"const program=gl.createProgram();","gl.getExtension('OES_standard_derivatives');const program=gl.createProgram();")
        s=swap(s,"paper=uniform('paper');","paper=uniform('paper'),halo=uniform('halo');")
        s=swap(s,"return (w,h,v,tex,meshes,scene)=>{","return (w,h,v,tex,meshes,scene,part=0)=>{")
        s=swap(s,"if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}\n    gl.viewport(0,0,w,h);","if(!part&&(canvas.width!==w||canvas.height!==h)){canvas.width=w;canvas.height=h}\n    gl.viewport(0,0,part||w,part?Math.round(h*part/w):h);gl.uniform1f(halo,part?1:0);")
        s=swap(s,"const c=gpu(w,h,v,t,s.visible,s);if(c)return c","if(s.w3===w&&s.h3===h)D.halo2100?.(m,s,w,h,p=>gpu(w,h,v,t,s.visible,s,p));const c=gpu(w,h,v,t,s.visible,s);s.w3=w;s.h3=h;if(c)return c")
        s=swap(s,"g.drawImage(frame,0,0,m.w,m.h);","g.drawImage(frame,0,0,m.w,m.h);D.spill2100?.(m,s,g);")
        s=swap(s,"const k=buf[i+6],flat=255*(1-k);","const k=buf[i+6]>1?0:buf[i+6],flat=255*(1-k);")
        s=s.replace('  s.sea={c,off,size:N/scale};','  D.packIce(g,G);s.sea={c,off,size:N/scale};')
        s=s.replace('  /* each country', '  if(natural||political)D.snowfield(g,G);\n  /* each country',1)
        s=s.replace('    g.fillStyle=col;g.fill(p);', "    if(c.y<=D.iceLine(G)&&(natural||political))col=D.mix(col,'#ecfaff',natural?.94:.71);\n    g.fillStyle=col;g.fill(p);")
        for before,after in {'#154a69':'#09577f','#0b314f':'#062b57','#051527':'#030c28','#1c5f83':'#095783','#5fb9b4':'#37e4d6','#fff5dc':'#eafaff','#e1ffff':'#5ffff5','#ffe4a2ee':'#ffdf8aff','#22381f':'#12372c','#5b7440':'#478558','#5e6f36':'#527442','#ffe7a3':'#ffe291'}.items():
            s=s.replace(before,after)
    if name=='gl3':
        s=swap(s,"const LIT=`\n","const LIT=`\n")
        s=swap(s,"vec3 fin(vec3 c){",GLSL['helpers']+"\nvec3 fin(vec3 c){")
        s=swap(s,"return g.rgb*g.rgb*9.*(.55+.45*N.y)*exp(-max(w.y,0.)*.016);","vec3 l=g.rgb*g.rgb*9.*(.55+.45*N.y)*exp(-max(w.y,0.)*.016);return l/(1.+max(max(l.r,max(l.g,l.b))-.9,0.)*.75);")
        i=s.index(" if(m==1){vec3 cm=");j=s.index(" else if(m==2){b*=.8",i)
        s=s[:i]+GLSL['armor']+"\n"+s[j:]
        s=swap(s," else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}"," else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}\n"+GLSL['matter'])
        s=swap(s,"br=far.a*.65+mid.a*.35+clamp(vW.y*.011,-.05,.24),ro=.95,sp=.015;","br=far.a*.65+mid.a*.35+clamp(vW.y*.011,-.05,.24),ro=.95,sp=.015;"+GLSL['road'].strip())
        s=swap(s,"ro=mix(ro,.86,k.r*e);}","ro=mix(ro,.62,k.r*e);sp=mix(sp,.05,k.r*e);"+GLSL['lane'].strip()+"}\n"+GLSL['plaza'])
        s=swap(s,"o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.),vW)),1.);}`;","o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.)"+GLSL['light'].strip()+",vW)),1.);}`;")
        i=s.index("const FS_LAST=`");j=s.index("`;",s.index("void main",i))+2
        s=s[:i]+GLSL['last'].split('*/\n',1)[1]+s[j:]
    if name=='view3':
        s=swap(s,"this.root.insertBefore(z,this.E('.bpause'))}","this.root.insertBefore(z,this.E('.bpause'));D.eye2100?.(this)}")
        s=s.replace("Math.min(d,q==='Low'?1:q==='High'?2.5:2)", "q==='High'?Math.min(3,Math.max(1.25,d*1.12)):Math.min(d,q==='Low'?1:2)")
    if name=='battleview':
        s=swap(s,'Object.entries(D.ARSENAL).sort','Object.entries(D.ARSENAL).filter(([k])=>b.guardAvailable(k)).sort')
    if name=='forces3d':
        s=swap(s,"const body=u.flight?", "const body=u.frame|| (u.flight?")
        s=swap(s,"?'bomber':u.t;", "?'bomber':u.t);")
        s=swap(s,"0,-lift,k,a,ta", "0,body==='warden'?-22:-lift,k,a,ta")
    if name=='maritime':
        s=swap(s,"u.cv=i;", "u.cv=i;if(f.cores?.[i]){u.mx*=1.55;u.hp=u.mx;u.dmg*=1.35;u.reload*=.8;u.nuclear=true}")
    if name=='seapower':
        s=swap(s,"'carrier',x,y,h,n,z,{go:1", "'carrier',x,y,h,n,c.core>m.S.day?z*1.23:z,{go:1")
        s=swap(s,"m.c.z>.75?c.nm:''","m.c.z>.75?(c.core>m.S.day?'☢ ':'')+c.nm:''")
    if name=='field3':
        s=swap(s,"if(t==='swarm'){for(let i=0;i<4;i++)", """if(u.frame){
      D2.add(G3.mesh('frame-'+u.frame,K[u.frame]),r.X,r.Y,r.Z,r.H,r.p,r.r,this.big,tc,w,1,r.seed,.1);
      return
    }
    if(t==='swarm'){for(let i=0;i<4;i++)""")
        s=swap(s,"y=r.Y+bob;D2.add(G3.mesh('Vwalker'", """y=r.Y+bob;
    if(u.frame==='warden'){
      D2.add(G3.mesh('guard-torso',K.torso),r.X,y,r.Z,r.Q,0,0,s,tc,w,1,r.seed,this.dirt);
      for(const i of [-1,1]){
        const q=5*i,angle=go?i*Math.sin(ph)*.34:0;
        D2.add(G3.mesh('guard-leg',K.stride),r.X-sa*q*s,y+21*s,r.Z+ca*q*s,r.A,angle,0,s,tc,w,1,r.seed,this.dirt)
      }
      return
    }
    D2.add(G3.mesh('Vwalker'""")
        s=swap(s,"mix(1.36,1,sm(1,2.3,this.cam.z))","mix(1.58,1.05,sm(1,2.9,this.cam.z))")
        s=swap(s,"fx.put(x,y,z,Math.cos(a),0,Math.sin(a),.75,.5,.05,[255,232,170,1],[255,180,90,.4],15,1,{len:10});if(R()<.5)fx.light(x,z,34,[1,.7,.35],.5,.05);continue","D.storm.slug(this,p,x,y,z,a,dt);continue")
        s=swap(s,"if(r.tread>9){","if(r.tread>9&&!V.hover){")
        s=swap(s,"if(u.t==='walker'){this.walker(r,V,s,tc,w);}","const hv=V.hover?1.2+Math.sin(this.time*1.9+r.seed*9)*.3:0;if(u.t==='walker'){this.walker(r,V,s,tc,w);}")
        s=swap(s,"D2.add(G3.mesh('V'+u.t,V.b),r.X,r.Y,r.Z","D2.add(G3.mesh('V'+u.t,V.b),r.X,r.Y+hv,r.Z")
        s=swap(s,"Y=r.Y+hy*cx*Math.cos(ro)+hx*sx","Y=r.Y+hv+hy*cx*Math.cos(ro)+hx*sx")
        s=swap(s,"L.put(l[0],l[1]+4,l[2],0,1,.66,.34,l[3]*.75)","l[0]+l[1]&1?L.put(l[0],l[1]+4,l[2],0,.24,.62,1,l[3]*.30):L.put(l[0],l[1]+4,l[2],0,1,.60,.30,l[3]*.34)")
        s=swap(s,"l.i*k*(night?.85:.42)","l.i*k*(night?.40:.42)")
        s=swap(s,"L.put(r.X+Math.cos(a)*34,r.Z+Math.sin(a)*34,38,0,1,.86,.62,.42)","L.put(r.X+Math.cos(a)*34,r.Z+Math.sin(a)*34,40,0,.74,.90,1,.34);if(K.V[r.u.t]?.hover)L.put(r.X,r.Z,r.u.r*1.9,0,.20,.66,1,.34)")
        s=s.replace('[17,0,1.25]','[22,9,1.55]').replace('this.cold?.92','this.cold?.99')
        s=s.replace("G3.mesh('V'+k,V.b),r.X,r.Y,r.Z,r.H,r.p,r.r,k==='bomber'", "G3.mesh(u.hyper?'Vnova':'V'+k,u.hyper?K.nova:V.b),r.X,r.Y,r.Z,r.H,r.p,r.r,k==='bomber'")
        s=s.replace("G3.mesh('Vwalker',V.b),r.X,y", "G3.mesh(u.titan?'Vtitan':'Vwalker',u.titan?K.titan:V.b),r.X,y")
        s=s.replace('.38,1,2,[.65,.86,1,.67]', 'u.hyper?.58:.38,1,u.hyper?3:2,u.hyper?[.12,1.6,3.8,.98]:[.65,.86,1,.67]')
    if name=='ui2':
        s=s.replace('U.map.dirty=true;U.menu()', 'U.map.dirty=true;U.ACT.systems()')
        i=s.index('const M=D.store.meta,a=D.store.continuation()',s.index('U.title=function'))
        s=s[:i]+"""U.bridge()};\n"""+s[s.index('U.setup=function',i):]
        s=s.replace("t:'Dominion',s:", "t:'Dominion 2100',s:")
    if name=='life':
        s=s.replace('if(p.i===n.pm||p.veteran||','if(D.synthetic(p.ld)||p.i===n.pm||p.veteran||')
        s=s.replace('if(r.chance(hazard(this.age(l))','if(!D.synthetic(l.nm)&&r.chance(hazard(this.age(l))')
    if name=='ui':
        s=s.replace("['world','World'],['gov','Government'],['econ','Economy'],['mil','Military'],['news','News']", "['world','Atlas'],['gov','State'],['econ','Finance'],['hub','Orbit'],['mil','Forces'],['news','Pulse']")
        s=s.replace("map(([k,l])=>`<button data-a=\"go:$"+"{k}", "map(([k,l])=>k==='hub'?`<button class=\"orbitDock\" data-a=\"menu\"><span>◉</span>Orbit</button>`:`<button data-a=\"go:$"+"{k}")
        s=swap(s,"news:'wire'","news:'pulse'");s=swap(s,"news:[['wire','The Wire'],['rank','Standings'],['hist','History","news:[['pulse','Feed'],['trends','Trending'],['councilAI','AI leaders'],['rank','Standings'],['hist','Archive")
        s=swap(s,"${ic(D.PIN[h.t]||'news')}<span>${esc(h.h)}</span>","${D.tick2100(h)}")
        s=s.replace('data-a="menu" aria-label="Menu">${ic(\'menu\')}', 'data-a="menu" aria-label="Globe menu">${ic(\'world\')}')
        s=s.replace('1:5,2:10,5:25,10:60','1:8,2:16,5:40,10:80')
        s=s.replace('D.store.init().then(()=>U.title())',"D.store.init().then(()=>{if(!U.live&&!U.ngo)U.title()})")
        s=s.replace("mil:[['force'", "mil:[['orbit2100','Orbital command'],['watch','Sea Guard'],['polar','Polar command'],['force'")
        s=swap(s,"gov:[['over','Overview']", "gov:[['over','Overview'],['commons','Civic life']")
    if name=='airgroup': s=s.replace('dt*3.55','dt*(u.hyper?7.8:3.55)')
    if name=='seazoneview':
        s=s.replace('/* the patrol itself', """if(lens&&s.polarRoutes){
   const r=s.polarRoutes().find(v=>v.z===q);
   if(r){
    const open=m.S.day>=r.day;
    g.save();g.textAlign='center';g.fillStyle=open?'#98ffd6':'#c1e6ff';
    const label=open?'◆ Arctic freight · '+r.resource:'❄ Ice · '+s.date(r.day);
    g.lineWidth=4;g.strokeStyle='#061b30';g.strokeText(label,x,y+H);g.fillText(label,x,y+H);g.restore()
   }
  }
  /* the patrol itself""")
    if name=='sim': s=s.replace('y0:2030','y0:2100')
    for a,b in FEED.get(name,[])+WORDS.get(name,[]): s=swap(s,a,b,-1)
    if name=='dip':
        s=s.replace('1972,2024','2042,2094').replace('(y-1970)','(y-2040)').replace('1995,2028','2065,2098')
    if name=='ui': s=swap(s,"${(m.mx||0).toFixed(0)}k","${(m.mx||s.pop(n.i)*(.35+.62*s.L(n,'draft'))).toFixed(0)}k")
    if name=='ui':
        # A paused map rests: fewer pictures the longer nobody touches it.
        s=swap(s,"if(idle&&U.skip<1/31)return;","{const q=performance.now()-(U.stirred||0),still=U.live&&!R;if(idle&&U.skip<(still?q<5000?1/30:q<20000?1/12:q<60000?1/6:1/2:q<30000?1/31:1/20))return}")
    if name=='systems': s=swap(s,"D.TERR[b.c.terr]?.n||'Open ground'","b.terra?.k==='downtown'?'City blocks':D.TERR[b.c.terr]?.n||'Open ground'")
    if name=='store':
        # A save that only fitted in the small store is newer than the one in the database. Remember that, or Continue opens the old one.
        s=swap(s,"const raw={async get(k){if(db)","const raw={async get(k){try{if(localStorage.getItem(K+':newer:'+k)){const v=localStorage.getItem(K+':'+k);if(v!==null)return v}}catch(e){}if(db)")
        s=swap(s,"await tx('readwrite',o=>o.put(v,k));return true}catch(e){}try{localStorage.setItem(K+':'+k,v);return true}","await tx('readwrite',o=>o.put(v,k));try{localStorage.removeItem(K+':newer:'+k);localStorage.removeItem(K+':'+k)}catch(e){}return true}catch(e){}try{localStorage.setItem(K+':'+k,v);localStorage.setItem(K+':newer:'+k,'1');return true}")
        s=swap(s,"try{localStorage.removeItem(K+':'+k)}catch(e){}}};","try{localStorage.removeItem(K+':'+k);localStorage.removeItem(K+':newer:'+k)}catch(e){}}};")
        s=s.replace("dominion-v1","dominion-2100-v1").replace("data/users/","data/dominion2100/users/").replace('name=`dominion-','name=`dominion-2100-')
        s=s.replace('if(!S||S.v!==1','if(!S||S.y0!==2100||!S.orbit2100||S.v!==1').replace('Not a Dominion save','This slot requires a Dominion 2100 save')
    if name=='orbit': s=swap(s.replace('dominion.display','dominion2100.display'),"['reduced','cinema','terrain','combat3d']","['reduced','cinema','terrain','combat3d','chase2100']")
    return s
js='\n'.join(module(n) for n in order if n!='future' and (modern/'new'/(n+'.js')).exists())
field=read('blender/field.js').replace('FIELD_DATA',json.dumps(json.loads(read('blender/kit.json')),separators=(',',':')))
js+='\n'+read('new/pulse-impact.js')+'\n'+field+'\n'+(root/'crisis.js').read_text()+'\n'+(root/'bridge.js').read_text()+'\n'+(root/'polar.js').read_text()+'\n'+(root/'nova.js').read_text()+'\n'+(root/'aurora.js').read_text()+'\n'+'\n'.join((root/f).read_text() for f in ['ice.js','pulse.js','social.js','cosmos.js','forge.js','metropolis.js','storm.js','armada.js','meridian.js','arc.js','commons.js','watch.js','hulls.js'])
js=js.replace('SELENE_ASSET',base64.b64encode((root/'selene.webp').read_bytes()).decode())
assert 'orbit2100' in module('ui') and 'U.bridge()' in js and 'y0:2100' in js
(root/'index.html').write_text(head+'<script>\n'+js+"\nfor(const k of ['pointerdown','pointermove','wheel','keydown','resize'])addEventListener(k,()=>{D.ui.stirred=performance.now()},{passive:true});\nD.ui.boot();\nif('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});\n</script>\n</body>\n</html>\n")
