"""Hooks that new/seaview2030.js needs in the older drawing code. Every hook keeps the old text and only adds to it,
so other helpers can still anchor theirs on the same lines. The shader text is in seaview2030.glsl."""
from pathlib import Path


def install(js):
    def put(old,new,n=1):
        nonlocal js
        if js.count(old)!=n: raise ValueError('2030 sea hook changed: '+old[:90])
        js=js.replace(old,new)
    part={k:v.rstrip('\n') for k,v in (p.split('\n',1) for p in Path(__file__).with_suffix('.glsl').read_text().split('//@ ')[1:])}
    # LITS concatenates fragment code directly after LIT. The optional LITE
    # and NIGHT3 directives must start on their own line, including on WebGL.
    end = js.index('`;', js.index('const LIT=`'))
    js = js[:end].rstrip('\n') + '\n' + js[end:]
    # the water's shaders, for seaview2030.js, and the surf that the ground shares with them
    put("const FS_LAND=`","G3.TIDE={surf:`"+part['surf']+"`,vsea:`"+part['vsea']+"`,fsea:`"+part['fsea']+"`,vwake:`"+part['vwake']+"`,fwake:`"+part['fwake']+"`};\nconst FS_LAND=`")
    # a beach: wet sand, the mirror of the last wave. uTide is zero on every other map
    put("uniform vec3 uG[5];uniform vec4 uGk;","uniform vec3 uG[5];uniform vec4 uGk;uniform sampler2D uHt;uniform vec4 uTide;\n"+part['surf'])
    line=" float wd=m.b*2.;N=normalize(N+vec3(q.x,0.,q.y)*.62+nn*.8);"
    put(line,part['land']+"\n"+line)
    put("lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)","lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)+shore")
    put("u=use(P.land);const e=this.earth;","u=use(P.land);if(u.uTide)gl.uniform4f(u.uTide,...(this.tide?this.tide.sand:[0,0,0,0]));const e=this.earth;")
    # ship's paint and wet rubber (materials 47 and 48). A glow below zero dissolves a solid: boats that are gone for good
    put(" else if(m==22){b=vT.rgb*vT.rgb*1.7;",part['paint'].lstrip('\n')+"\n else if(m==22){b=vT.rgb*vT.rgb*1.7;")
    put("int m=vM;float dst=length(vW-uCam.xyz);","int m=vM;float dst=length(vW-uCam.xyz);if(vD.y<0.&&h11(floor(gl_FragCoord.xy))<-vD.y)discard;")
    # whatever floats is drawn by the sea: hull, people and load
    put("const y=this.ground(r.X,r.Z),L=Math.max(8,u.r*.8)","if(b.sea&&this.afloat?.(r,dt,tc,hurt))continue;const y=this.ground(r.X,r.Z),L=Math.max(8,u.r*.8)")
    # and the sea of a landing has its own water: swell, surf, wakes and lights on it
    put("if(this.water.on){gl.blendFunc(","if(this.tide)this.tide.draw(use);else if(this.water.on){gl.blendFunc(")
    # room in the frame of a unit card for the two ships
    put("scout:[10,1.5],swarm:[17,3]};","scout:[10,1.5],swarm:[17,3],gunboat:[24,8],destroyer:[50,15]};")
    return js
