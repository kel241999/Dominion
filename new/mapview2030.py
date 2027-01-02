"""Hooks for the look of the new battlegrounds (mapview2030.js): six materials in the shader of solid things, and a way to
leave out the woods, farmhouses and wooden power poles that a city, a port or a power station does not want."""
from pathlib import Path

def install(js):
    def put(old,new,n=1):
        nonlocal js
        if js.count(old)!=n: raise ValueError('mapview hook changed: '+old[:90])
        js=js.replace(old,new)
    part=dict(p.split('\n',1) for p in Path(__file__).with_suffix('.glsl').read_text().split('//@ ')[1:])
    # materials 41 to 46, and the small functions they share
    put("/* vD: burnt, glow, seed, use */\n","/* vD: burnt, glow, seed, use */\n"+part['funcs'])
    line=" else if(m==24){b=vT.rgb*vT.rgb*(.25+.75*vC.r);e=b*vD.y;}"
    put(line,line+"\n"+part['solids'].rstrip('\n'))
    # L.bare: nothing of the open country beyond the edge, mapview2030.js puts something better there
    put("for(let i=0;i<(low?240:L.k==='timber'?430:600);i++)","for(let i=0;i<(L.bare?0:low?240:L.k==='timber'?430:600);i++)")
    put("for(let i=0;i<(low?30:70);i++)","for(let i=0;i<(L.bare?0:low?30:70);i++)")
    put("for(let i=0;i<14;i++){const x=r.chance(.5)?r.r(-150,-30)","for(let i=0;i<(L.bare?0:14);i++){const x=r.chance(.5)?r.r(-150,-30)")
    put("if(Q&&!L.sea&&L.k!=='pass'","if(Q&&!L.sea&&!L.bare&&L.k!=='pass'")
    return js
