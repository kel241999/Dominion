"""Hooks that new/night2030.js needs in the shared renderer: a second block of numbers for flares and flashes, one more shadow
picture, a light map in real light units, the new color pass, and places in the scene's draw() where the night steps in.
The shader text itself is in night2030.glsl. 2030 only, the 2100 edition never sees it."""
from pathlib import Path


def install(js):
    parts = Path(__file__).with_suffix('.glsl').read_text().split('//@ ')[1:]
    glsl = {k: v.rstrip('\n') for k, v in (p.split('\n', 1) for p in parts)}

    def put(old, new, n=1):
        nonlocal js
        if js.count(old) != n:
            raise ValueError('2030 night hook changed (%d): %s' % (js.count(old), old[:90]))
        js = js.replace(old, new)

    def region(start, end, new):
        """everything from start up to (not including) the next end"""
        a = js.index(start)
        put(js[a:js.index(end, a)], new)

    # ---- numbers and samplers every shader may read
    put('uTm0,uTm1,uCa,uCb,uCc;};\\n`;', 'uTm0,uTm1,uCa,uCb,uCc;};' + glsl['block'] + '\\n`;')
    put("if(k!==gl.INVALID_INDEX&&k<99)gl.uniformBlockBinding(p,k,0);",
        "if(k!==gl.INVALID_INDEX&&k<99)gl.uniformBlockBinding(p,k,0);const k2=gl.getUniformBlockIndex(p,'Nt');if(k2!==gl.INVALID_INDEX&&k2<99)gl.uniformBlockBinding(p,k2,1);")
    put('uTex:10,uBl:11};', 'uTex:10,uBl:11,uShF:14,uEye:14};')
    put('uniform sampler2DShadow uSh0,uSh1;', 'uniform sampler2DShadow uSh0,uSh1,uShF;')
    # ---- light on surfaces
    region('vec3 lamp(vec3 w,vec3 N){', '/* base color, normal, roughness, mirror strength', glsl['pools'] + '\n')
    put('vec3 lit(vec3 b,vec3 N,vec3 w,float ro,', glsl['hot'] + '\nvec3 lit(vec3 b,vec3 N,vec3 w,float ro,')
    put('vec3 c=b*(uSunC.rgb*wrap*k+am*ao+lamp(w,N));', 'vec3 c=b*(uSunC.rgb*wrap*k+am*ao+lamp(w,N)+hot2030(w,N,th));')
    put(' spec+=env*mix(F,f0,r*r)*ao*(1.-.75*r);',
        ' spec+=env*mix(F,f0,r*r)*ao*(1.-.75*r);\n if(gHot.r+gHot.g+gHot.b>.004)spec+=gHot*sun2030(N,V,normalize(gDir+vec3(0.,1e-4,0.)),f0,max(r,.3));')
    put('#endif\n o=vec4(fin(haze(lit(b,N,vW,ro,sp,ao,th,metal)+e', glsl['dark'] + '\n#endif\n o=vec4(fin(haze(lit(b,N,vW,ro,sp,ao,th,metal)+e')
    put('P.man=LITS(VS_MAN,FS_RIGID,L);', "P.man=LITS(VS_MAN,FS_RIGID,L+'#define MAN\\n');")
    region(' if(uX1.w>.5){\n  float asphalt=k.r*p.a;', ' o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)', ' vec3 shine=vec3(0.);\n' + glsl['wetland'] + '\n')
    put('lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)', 'lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)+shine')
    # ---- the light map holds real light where the phone can do that, so that two pools add up the way light does
    region('const VS_POOL=`', '/* flat rings and shades', 'const VS_POOL=`' + glsl['poolv'] + '`;\nconst FS_POOL=`' + glsl['poolf'] + '`;\n')
    put('P.pool=prog(VS_POOL,FS_POOL);', 'P.pool=prog(VS_POOL,FS_POOL,L);')
    put('this.glow=G3.target(this.low?160:256,this.low?208:336,G3.gl.RGBA8)', 'this.glow=G3.target(this.low?160:256,this.low?208:336,G3.hdr?0:G3.gl.RGBA8)')
    put('this.glow=G3.target(this.low?128:192,this.low?172:258,gl.RGBA8)', 'this.glow=G3.target(this.low?128:192,this.low?172:258,G3.hdr?0:gl.RGBA8)')
    # ---- smoke, water and rain take part in it
    put(' float tile=floor(vD.x*255.+.5);', ' float tile=floor(vD.x*255.+.5);\n if(tile==8.)a*=t.a*1.5;/* a glow has no edge */')
    put('out vec2 vU;out vec3 vW;out vec4 vC;flat out vec4 vD;out vec3 vR;uniform vec3 uR,uU;', glsl['air'] + '\nout vec2 vU;out vec3 vW,vH;out vec4 vC;flat out vec4 vD;out vec3 vR;uniform vec3 uR,uU;')
    put('vW=p+r*aP.x+u*aP.y;float k=floor(iD.x*255.+.5);', 'vW=p+r*aP.x+u*aP.y;vH=iD.w>.5?air2030(vW)*.62:vec3(0.);float k=floor(iD.x*255.+.5);')
    put('in vec2 vU;in vec3 vW;in vec4 vC;flat in vec4 vD;in vec3 vR;uniform sampler2D uDots,uHt;', 'in vec2 vU;in vec3 vW,vH;in vec4 vC;flat in vec4 vD;in vec3 vR;uniform sampler2D uDots,uHt;')
    put('+lamp(vec3(vW.x,min(vW.y,20.),vW.z),vec3(0.,1.,0.)));', '+lamp(vec3(vW.x,min(vW.y,20.),vW.z),vec3(0.,1.,0.))+vH);')
    put('+c*lamp(vW,vec3(0.,1.,0.));', '+c*lamp(vW,vec3(0.,1.,0.))*mix(1.,.3,uGndC.w);')
    put(' float calm=1.-smoothstep(.22,.30,uWc.w),', glsl['sea'] + '\n float calm=1.-smoothstep(.22,.30,uWc.w),')
    put('uniform vec4 uBox;uniform vec4 uKf;uniform vec3 uR;out vec2 vQ;out float vA;', glsl['air'] + '\nuniform vec4 uBox;uniform vec4 uKf;uniform vec3 uR;uniform sampler2D uGlow;out vec2 vQ;out float vA;out vec3 vL;')
    put('vA=.5+.5*r.y;}gl_Position=uVP*vec4(p,1.);}', '''vA=.5+.5*r.y;}
 vec3 g=textureLod(uGlow,(p.xz-uGR.xy)*uGR.zw,0.).rgb;
#ifdef LDR
 g*=g*8.;
#endif
 vL=g*exp(-max(p.y,0.)*.03)*.8+air2030(p)*.7+uSunC.rgb*.14*uNb.w;gl_Position=uVP*vec4(p,1.);}''')
    put('in vec2 vQ;in float vA;uniform vec4 uKf,uKc;', 'in vec2 vQ;in float vA;in vec3 vL;uniform vec4 uKf,uKc;')
    put('a*=vA*uKc.a;o=vec4(uKc.rgb*a,a*.6);}', 'a*=vA*uKc.a;o=vec4((uKc.rgb*mix(1.,.10,uGndC.w)+vL)*a,a*mix(.6,.25,uGndC.w));}')
    put('P.fall=prog(VS_FALL,FS_FALL);', 'P.fall=prog(VS_FALL,FS_FALL,L);')
    # ---- the last steps of a picture
    region('const FS_DOWN=`', '`;', 'const FS_DOWN=`' + glsl['down'])
    region('const FS_LAST=`', '`;', 'const VS_LAST=`' + glsl['lastv'] + '`;\nconst FS_LAST=`' + glsl['last'])
    put('P.last=prog(VS_FULL,FS_LAST);', 'P.last=prog(VS_LAST,FS_LAST);')
    # ---- where the night steps into the scene
    put('G.begin(F);const P=G.P,st=this.st,cards=', 'D.N3.hour(this,F);G.begin(F);const P=G.P,st=this.st,cards=')
    region('G.into(this.glow,use=>{gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE);use(P.pool);const L=fx.pools;', '    if(fx.marked){fx.marked=0;G.into(this.paintFb', 'D.N3.veil(this);D.N3.pools(this);\n')
    put('    gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.CULL_FACE);\n    G.finish({thr:night?.75:1.15,', '    D.N3.draw(this,use);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.CULL_FACE);\n    G.finish({thr:night?.62:1.15,')
    # ---- a storm at night rains, and sounds like it
    put("if(b.sky==='rain'||b.sky==='snow'||b.sky==='dust'){u=use(P.fall);const k={rain:0,snow:1,dust:2}[b.sky],", "const fall=D.N3.fall(this);if(fall==='rain'||fall==='snow'||fall==='dust'){u=use(P.fall);const k={rain:0,snow:1,dust:2}[fall],")
    put("set('rain',S.b.sky==='rain'?.10:0)", "set('rain',S.b.sky==='rain'||S.b.c?.storm?.10:0)")
    put("({dust:.16,snow:.10,night:.035,", "({dust:.16,snow:.10,night:S.b.c?.storm?.10:.035,")
    # ---- street lamps tell how high they hang, so that they can have a halo and a cone
    put("out.lamps.push([X-Math.sin(a)*-s*4,Z+Math.cos(a)*-s*4,54,.62])", "out.lamps.push([X-Math.sin(a)*-s*4,Z+Math.cos(a)*-s*4,54,.62,15.7])")
    return js
