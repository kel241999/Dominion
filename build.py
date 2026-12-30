"""puts the modules back into one page. usage: python3 build.py [outfile]"""
import re,sys
ORDER=['core','data','geo','sim','landmarks','continents','econ','pol','dip','war','me','more','action','systems','programs','forum','squads','battle','urban','ground','conduct','tactics','stand','life','folk','sport','coin','civil','frontier','cyber','horizons','art','face','audio','din','orbit','camera','landscape','atlas','forces3d','combatfx','mapview','motion','squadview','battleview','gl3','kit3','land3','field3','arsenal3','icon3','view3','store','ui','ui2','groundview','ui3','ui4','programview','forumview','strategicview','intelligence','camps','backchannel','orbital','bourse','congress','aftermath','homefront','statecraftview','conferenceview','landmarkview','officeview','folkview','gameday','sportview','coinview','frontierview','cyberview','horizonview','statehouse','statehouseview','accounts','cameraview','homeview','command','resume','civicsecurity','sovereignty','character','tourism','maritime','navy','seazones','seaview','sea3','navyview','spycraft','spyview','agents','foundry','street','senate','foundryview','streetview','senateview','continentview','seazoneview','seapower','fullscreen','districts','justices','airgroup','house','operations','future']
s=open('orig.html').read()
i=s.index('<script>\n/* ==== core.js');j=s.index('</script>',i)
import os
css=open('new/extra.css').read() if os.path.exists('new/extra.css') else ''
# Near-Earth tracking belongs only to the modern release.
css+='\n'+open('new/tracking.css').read()
head=s[:i].replace('</style>',css+'</style>',1)
if os.path.exists('new/meta.txt'): head=re.sub(r'<meta name="claude:search" content="[^"]*">',lambda m:'<meta name="claude:search" content="'+open('new/meta.txt').read().strip()+'">',head)
head=head.replace('<title>Dominion</title>','<title>Dominion 2030</title>',1)
js='\n'.join(open(f'new/{f}.js').read().rstrip('\n')+'\n' for f in ORDER if os.path.exists(f'new/{f}.js'))
import json
kit=json.load(open('blender/kit.json'))
field=open('blender/field.js').read().replace('FIELD_DATA',json.dumps(kit,separators=(',',':')))
js+= '\n'+field+'\n'+open('new/tracking.js').read()
out=head+'<script>\n'+js+'\nD.ui.boot();\n'+s[j:]
open(sys.argv[1] if len(sys.argv)>1 else 'index.html','w').write(out);print(len(out))
