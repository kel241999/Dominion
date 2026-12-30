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
import json
kit=json.load(open('blender/kit.json'))
field=open('blender/field.js').read().replace('FIELD_DATA',json.dumps(kit,separators=(',',':')))
js+= '\n'+field+'\n'+open('new/tracking.js').read()
js+='\n'+open('new/modern2030.js').read()+'\n'+open('new/social2030.js').read()
out=head+'<script>\n'+js+'\nD.ui.boot();\n'+s[j:]
open(sys.argv[1] if len(sys.argv)>1 else 'index.html','w').write(out);print(len(out))
