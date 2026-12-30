"""Build inside 2100/ from the same pinned Modern source as the first release."""
from pathlib import Path
import ast, re, json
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
    if name=='ui2':
        i=s.index('const M=D.store.meta,a=D.store.continuation()',s.index('U.title=function'))
        s=s[:i]+"""U.bridge()};\n"""+s[s.index('U.setup=function',i):]
        s=s.replace("t:'Dominion',s:", "t:'Dominion 2100',s:")
    if name=='ui':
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
js+='\n'+field+'\n'+(root/'crisis.js').read_text()+'\n'+(root/'bridge.js').read_text()+'\n'+(root/'polar.js').read_text()
assert 'orbit2100' in module('ui') and 'U.bridge()' in js and 'y0:2100' in js
(root/'index.html').write_text(head+'<script>\n'+js+'\nD.ui.boot();\n</script>\n</body>\n</html>\n')
