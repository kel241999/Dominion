"""Hooks that airview2030.js needs in the older drawing code: a place to draw single units its own way, a pass of its own for
big clouds, the cloth of a parachute, and foot units the flat view did not know yet. Every hook adds text next to an old
line and leaves the line itself alone, so other patches still find it."""

def install(js):
    def put(old, new, n=1):
        nonlocal js
        if js.count(old) != n:
            raise ValueError('air view hook changed: ' + old[:90])
        js = js.replace(old, new)
    # a unit that is drawn by airview2030: squads still on a rope or under a canopy, the cars of a motorcade
    put("if(r.men){this.squad(r,dt,tc);continue}",
        "if(this.own30&&this.own30(r,dt,tc,hurt))continue;if(r.men){this.squad(r,dt,tc);continue}")
    # big boiling clouds go between the rings on the ground and the small particles. The grass before them left back faces
    # switched off, which made every ring on the ground disappear in close views: they are flat quads seen from behind
    put("use(P.disc);fx.discs.draw();", "gl.disable(gl.CULL_FACE);use(P.disc);fx.discs.draw();if(this.boil30)this.boil30(use);")
    # 50 and 51: parachute cloth, plain and in the color of the side. It flutters, lets the sun through and can dissolve
    put(" if(vM==22){float k=p.x*.11;",
        " if(vM==50||vM==51){float t=uCam.w*7.+iD.z*37.;p+=normalize(p+vec3(0.,3.,0.))*(sin(t+p.x*.9+p.z*.6)+.6*sin(t*1.7-p.z*1.3))*aC.a*.40;}\n"
        " if(vM==22){float k=p.x*.11;")
    put(" else if(m==22){b=vT.rgb*vT.rgb*1.7;",
        " else if(m==50||m==51){if(vD.y>0.&&h11(floor(gl_FragCoord.xy))<vD.y)discard;t=texture(uAlb,vec3(vL.xz*.10+vL.y*.05,1.));if(m==51)b=mix(b,vT.rgb*vT.rgb*1.55,.80);"
        "b*=.80+t.a*.40;th=.34;ro=.95;sp=0.;e=b*(.010+uGndC.w*.070);}\n"
        " else if(m==22){b=vT.rgb*vT.rgb*1.7;")
    # shots from the top of a tower
    put("y:y()+(e.roof?16:6)", "y:y()+(e.hi||(e.roof?16:6))")
    # the flat view: these are people, not machines that blow up
    put("case'die':if(e.t==='inf'||e.t==='marine'", "case'die':if(e.t==='para'||e.t==='civ'||e.t==='inf'||e.t==='marine'")
    put("foot=u.t==='inf'||u.t==='marine'", "foot=u.t==='para'||u.t==='civ'||u.t==='inf'||u.t==='marine'")
    put("fr=(u.t==='walker'||u.t==='inf'", "fr=(u.t==='para'||u.t==='civ'||u.t==='walker'||u.t==='inf'")
    return js
