"""Hooks that new/seaview2030.js needs in the older drawing code. Every hook keeps the old text and only adds to it,
so other helpers can still anchor theirs on the same lines."""

def install(js):
    def put(old,new,n=1):
        nonlocal js
        if js.count(old)!=n: raise ValueError('2030 sea hook changed: '+old[:90])
        js=js.replace(old,new)
    # the hulls of the fleet battle lie on the horizon of a landing too
    put("class Sea3{","D.fleetHulls=SHIP;\nclass Sea3{")
    # ship's paint (material 46): plates and seams, rust that runs down from the edges, a dark line where the water stands
    put(" else if(m==22){b=vT.rgb*vT.rgb*1.7;",""" else if(m==46){vec2 pu=abs(nl.y)>.6?vL.xz:abs(nl.x)>.7?vL.zy:vL.xy,ce=pu/vec2(6.2,2.9);ce.x+=mod(floor(ce.y),2.)*.5;vec2 f=fract(ce),w=fwidth(ce);float nr=smoothstep(.42,.10,max(w.x,w.y));vec2 ed=min(f,1.-f)*vec2(6.2,2.9);float ln=smoothstep(.02,.11+max(w.x*6.2,w.y*2.9),min(ed.x,ed.y));
  vec4 a=texture(uAlb,vec3(pu*.043+vD.z,5.)),r=texture(uAlb,vec3(pu.x*.21+vD.z*3.,pu.y*.020,2.));b*=.78+a.a*.44;b*=mix(1.,mix(.66,1.,ln)*(.94+.12*h11(floor(ce)+floor(vD.z*19.))),nr);
  float run=smoothstep(.60,.80,r.a)*(1.-smoothstep(.25,.7,abs(nl.y)))*vC.a*3.;b=mix(b,vec3(.155,.066,.028),clamp(run,0.,.55));ro=.56;sp=.045;nn=vec3((1.-ln)*.16*nr);}
 else if(m==22){b=vT.rgb*vT.rgb*1.7;""")
    # whatever floats is drawn by the sea: hull, people and load
    put("const y=this.ground(r.X,r.Z),L=Math.max(8,u.r*.8)","if(b.sea&&this.afloat?.(r,dt,tc,hurt))continue;const y=this.ground(r.X,r.Z),L=Math.max(8,u.r*.8)")
    # and the sea of a landing has its own water: swell, surf, wakes and lights on it
    put("if(this.water.on){gl.blendFunc(","if(this.tide)this.tide.draw(use);else if(this.water.on){gl.blendFunc(")
    return js
