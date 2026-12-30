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
def module(name):
    s=read('new/'+name+'.js')
    if name=='mapview':
        s=s.replace('    /* front lines */','    D.auroraMap(this,g,t);\n    /* front lines */')
    if name=='battle':
        s=s.replace('sky:D.skyFor(c.terr,', "sky:c.y<=D.iceLine(sim.G)?'snow':D.skyFor(c.terr,").replace('terr:c.terr,river:!!c.river', "terr:c.y<=D.iceLine(sim.G)?'tundra':c.terr,river:!!c.river")
    if name=='land3':
        s=swap(s,"paving:['#6e6a63'","paving:['#565d62'");s=swap(s,"plaza:['#8f8679'","plaza:['#8b9296'");s=swap(s,"concrete:['#918d84'","concrete:['#868d90'")
        i=s.index("    if(q2.k==='rail'){run(g,P,15,");j=s.index("    else if(q2.k==='dirt'",i)
        s=s[:i]+"    if(q2.k==='rail')D.rail2100(run,off,g,z,P);\n"+s[j:]
        i=s.index("    else{const a=dry?'#5b564e'");j=s.index("}}}\n",i)
        s=s[:i]+"    else D.road2100(run,off,g,z,P,w2,dry)}\n"+s[j+4:]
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
        i=s.index(" if(m==1){vec3 cm=");j=s.index(" else if(m==2){b*=.8",i)
        s=s[:i]+GLSL['armor']+"\n"+s[j:]
        s=swap(s," else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}"," else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}\n"+GLSL['matter'])
        s=swap(s,"br=far.a*.65+mid.a*.35+clamp(vW.y*.011,-.05,.24),ro=.95,sp=.015;","br=far.a*.65+mid.a*.35+clamp(vW.y*.011,-.05,.24),ro=.95,sp=.015;"+GLSL['road'].strip())
        s=swap(s,"ro=mix(ro,.86,k.r*e);}","ro=mix(ro,.62,k.r*e);sp=mix(sp,.05,k.r*e);"+GLSL['lane'].strip()+"}\n"+GLSL['plaza'])
        s=swap(s,"o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.),vW)),1.);}`;","o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.)"+GLSL['light'].strip()+",vW)),1.);}`;")
        i=s.index("const FS_LAST=`");j=s.index("`;",s.index("void main",i))+2
        s=s[:i]+GLSL['last'].split('*/\n',1)[1]+s[j:]
    if name=='view3':
        s=s.replace("Math.min(d,q==='Low'?1:q==='High'?2.5:2)", "q==='High'?Math.min(3,Math.max(1.25,d*1.12)):Math.min(d,q==='Low'?1:2)")
    if name=='field3':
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
        s=s.replace("mil:[['force'", "mil:[['orbit2100','Orbital command'],['polar','Polar command'],['force'")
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
    for a,b in FEED.get(name,[]): s=swap(s,a,b)
    if name=='dip':
        s=s.replace('1972,2024','2042,2094').replace('(y-1970)','(y-2040)').replace('1995,2028','2065,2098')
    if name=='store':
        s=s.replace("dominion-v1","dominion-2100-v1").replace("data/users/","data/dominion2100/users/").replace('name=`dominion-','name=`dominion-2100-')
        s=s.replace('if(!S||S.v!==1','if(!S||S.y0!==2100||!S.orbit2100||S.v!==1').replace('Not a Dominion save','This slot requires a Dominion 2100 save')
    if name=='orbit': s=s.replace('dominion.display','dominion2100.display')
    return s
js='\n'.join(module(n) for n in order if n!='future' and (modern/'new'/(n+'.js')).exists())
field=read('blender/field.js').replace('FIELD_DATA',json.dumps(json.loads(read('blender/kit.json')),separators=(',',':')))
js+='\n'+field+'\n'+(root/'crisis.js').read_text()+'\n'+(root/'bridge.js').read_text()+'\n'+(root/'polar.js').read_text()+'\n'+(root/'nova.js').read_text()+'\n'+(root/'aurora.js').read_text()+'\n'+'\n'.join((root/f).read_text() for f in ['ice.js','pulse.js','social.js','cosmos.js','forge.js','metropolis.js','storm.js','armada.js','meridian.js'])
js=js.replace('SELENE_ASSET',base64.b64encode((root/'selene.webp').read_bytes()).decode())
assert 'orbit2100' in module('ui') and 'U.bridge()' in js and 'y0:2100' in js
(root/'index.html').write_text(head+'<script>\n'+js+'\nD.ui.boot();\n</script>\n</body>\n</html>\n')
