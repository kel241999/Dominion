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
def module(name):
    s=read('new/'+name+'.js')
    if name=='mapview':
        s=s.replace('    /* front lines */','    D.auroraMap(this,g,t);\n    /* front lines */')
    if name=='battle':
        s=s.replace('sky:D.skyFor(c.terr,', "sky:c.y<=D.iceLine(sim.G)?'snow':D.skyFor(c.terr,").replace('terr:c.terr,river:!!c.river', "terr:c.y<=D.iceLine(sim.G)?'tundra':c.terr,river:!!c.river")
    if name=='land3':
        s=s.replace('  /* reeds round the ponds', '''  if(t==='tundra'||b.sky==='snow'){
    const ice=M('glacier2100',K.glacier);
    for(let i=0;i<(low?14:38);i++){
      const x=i%2?-22-(i*19%32):W+22+(i*17%32),z=(i*73)%H;
      solid.add(ice,x,at(x,z)-5,z,i*.93,0,0,.75+(i%7)*.13,rgb([190,226,255]))
    }
  }
  /* reeds round the ponds''')
    if name=='landscape':
        s=s.replace('terrain(c,this.noise,lake)', 'terrain(c,this.noise,lake,c.y<=D.iceLine(this.G))')
        s=s.replace('function terrain(c,noise,lake){','function terrain(c,noise,lake,polar){')
        s=s.replace("mt=c.terr==='mount',hill=c.terr==='hills'", "mt=c.terr==='mount'||(polar&&c.id%4===0),hill=c.terr==='hills'||(polar&&!mt&&c.id%3===0)")
        s=s.replace('snow=mt?high*C','snow=polar?2:mt?high*C')
        s=s.replace('    return [x,y,z,R*s,','    if(polar){const frost=C((z+n*2)/6,0,1);R=D.lerp(R,.73+.23*nz,frost);G=D.lerp(G,.89+.1*nz,frost);B=D.lerp(B,1.06,frost);tex*=1-frost}\n    return [x,y,z,R*s,')
    if name=='atlas':
        s=s.replace('  s.sea={c,off,size:N/scale};','  D.packIce(g,G);s.sea={c,off,size:N/scale};')
        s=s.replace('  /* each country', '  if(natural||political)D.snowfield(g,G);\n  /* each country',1)
        s=s.replace('    g.fillStyle=col;g.fill(p);', "    if(c.y<=D.iceLine(G)&&(natural||political))col=D.mix(col,'#ecfaff',natural?.94:.71);\n    g.fillStyle=col;g.fill(p);")
        for before,after in {'#154a69':'#09577f','#0b314f':'#062b57','#051527':'#030c28','#1c5f83':'#095783','#5fb9b4':'#37e4d6','#fff5dc':'#eafaff','#e1ffff':'#5ffff5','#ffe4a2ee':'#ffdf8aff','#22381f':'#12372c','#5b7440':'#478558','#5e6f36':'#527442','#ffe7a3':'#ffe291'}.items():
            s=s.replace(before,after)
    if name=='gl3':
        s=s.replace('c+=texture(uBl,vU).rgb*uGr.w','c+=texture(uBl,vU).rgb*uGr.w*1.16')
        s=s.replace('c=mix(vec3(l),c,uGr.x);','c=mix(vec3(l),c,min(1.38,uGr.x*1.16));c+=vec3(.004,.018,.032)*(1.-l)*(1.-l)+vec3(.045,.015,.0)*l*l;')
        s=s.replace('c,c*c*(3.-2.*c),uGr.y','c,c*c*(3.-2.*c),min(.85,uGr.y+.09)').replace(')*.014;o=vec4',')*.008;o=vec4')
    if name=='view3':
        s=s.replace("Math.min(d,q==='Low'?1:q==='High'?2.5:2)", "q==='High'?Math.min(3,Math.max(1.25,d*1.12)):Math.min(d,q==='Low'?1:2)")
    if name=='field3':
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
        s=s.replace("news:'wire'","news:'pulse'").replace("news:[['wire'", "news:[['pulse','Pulse'],['councilAI','AI mandates'],['wire'")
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
    if name=='dip':
        s=s.replace('1972,2024','2042,2094').replace('(y-1970)','(y-2040)').replace('1995,2028','2065,2098')
    if name=='store':
        s=s.replace("dominion-v1","dominion-2100-v1").replace("data/users/","data/dominion2100/users/").replace('name=`dominion-','name=`dominion-2100-')
        s=s.replace('if(!S||S.v!==1','if(!S||S.y0!==2100||!S.orbit2100||S.v!==1').replace('Not a Dominion save','This slot requires a Dominion 2100 save')
    if name=='orbit': s=s.replace('dominion.display','dominion2100.display')
    return s
js='\n'.join(module(n) for n in order if n!='future' and (modern/'new'/(n+'.js')).exists())
field=read('blender/field.js').replace('FIELD_DATA',json.dumps(json.loads(read('blender/kit.json')),separators=(',',':')))
js+='\n'+field+'\n'+(root/'crisis.js').read_text()+'\n'+(root/'bridge.js').read_text()+'\n'+(root/'polar.js').read_text()+'\n'+(root/'nova.js').read_text()+'\n'+(root/'aurora.js').read_text()+'\n'+'\n'.join((root/f).read_text() for f in ['ice.js','pulse.js','cosmos.js'])
js=js.replace('SELENE_ASSET',base64.b64encode((root/'selene.webp').read_bytes()).decode())
assert 'orbit2100' in module('ui') and 'U.bridge()' in js and 'y0:2100' in js
(root/'index.html').write_text(head+'<script>\n'+js+'\nD.ui.boot();\n</script>\n</body>\n</html>\n')
