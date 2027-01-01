"""2030-only materials. Both builders keep their original shared 2100 inputs."""
from pathlib import Path


def install(source):
    sections = Path(__file__).with_suffix('.glsl').read_text().split('//@ ')[1:]
    shader = dict(section.split('\n', 1) for section in sections)

    def patch(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('PBR source changed: ' + old[:90])
        source = source.replace(old, new)

    def region(start, end, new):
        a = source.index(start)
        patch(source[a:source.index(end, a)], new)

    # uX1.w is the existing detail scale in the Fr uniform block.
    patch('U.set(F[k],48+i*4));gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);',
          """U.set(F[k],48+i*4));
 if(D.display.quality==='Low'||(D.display.quality==='Auto'&&D.auto3?.lite))U[48+12*4+3]=0;
 gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);""")
    # Preserve facade detail under overlapping street lamps at night. Apply
    # the shoulder to luminance so orange blast light keeps its color.
    patch('return g.rgb*g.rgb*9.*(.55+.45*N.y)*exp(-max(w.y,0.)*.016);',
          '''vec3 energy=g.rgb*g.rgb*8.;
 float peak=max(energy.r,max(energy.g,energy.b));
 float falloff=(.47+.53*max(0.,N.y))*exp(-max(w.y,0.)*.035);
 return energy*falloff/(1.+peak*.42);''')
    region('vec3 lit(vec3 b,vec3 N,vec3 w,', '/* a tiled surface',
           shader['common'] + shader['lit'])
    patch('float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w;',
          'float ro=.85,sp=.02,ao=1.,th=0.,wet=uSunC.w,metal=0.,worn=0.;')
    if 'if(m==1)b=mix(b,vec3(.19,.18,.165)' in source:
        patch('if(m==1)b=mix(b,vec3(.19,.18,.165)',
              'worn=chip*near*.85;if(m==1)b=mix(b,vec3(.19,.18,.165)')
    else:
        patch(' N=normalize(N+nn*.55);',''' if((m==1||m==16)&&uX1.w>.5&&dst<760.){
  float wear=texture(uAlb,vec3(vL.xz*.13+vL.y*.04,5.)).a;
  worn=smoothstep(.71,.86,wear)*(1.-smoothstep(500.,760.,dst))*.85;
  b=mix(b,vec3(.19,.18,.165),worn*.55);
 }
 N=normalize(N+nn*.55);''')
    patch('#endif\n o=vec4(fin(haze(lit(b,N,vW,ro,sp,ao,th)+e',
          shader['finish'] + '#endif\n o=vec4(fin(haze(lit(b,N,vW,ro,sp,ao,th,metal)+e')
    patch(' o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.)',
          ''' if(uX1.w>.5){
  float asphalt=k.r*p.a;
  float damp=clamp(wt*(.50+mid.a)*asphalt,0.,1.);
  ro=mix(ro,min(ro,.27),damp);
  sp=mix(sp,.044,asphalt);
  b*=1.-.12*damp;
  ro=clamp(ro+.08*(gr.a-.5),.17,1.);
 }
 o=vec4(fin(haze(lit(b,N,vW,ro,sp,mix(1.,.62,m.a),0.,0.)''')
    region('vec3 H=normalize(V+uSun.xyz);q+=uSunC.rgb*k*pow(', ' float calm=',
           '''if(uX1.w>.5)q+=uSunC.rgb*k*sun2030(N,V,uSun.xyz,vec3(.021),.20+.12*ch);
 else q+=uSunC.rgb*k*pow(max(dot(N,normalize(V+uSun.xyz)),0.),96.);
''')
    patch('q+=uSunC.rgb*k*min(pow(max(dot(N2,h),0.),340.)*uWd.w,1.3);',
          '''if(uX1.w>.5)q+=uSunC.rgb*k*min(sun2030(N2,V,uSun.xyz,vec3(.021),.23+.12*f.r)*uWd.w,vec3(1.6));
 else q+=uSunC.rgb*k*min(pow(max(dot(N2,h),0.),128.)*uWd.w,1.);''')
    patch(' o=vec4(fin(c)*a,a*(1.-vD.y));', shader['particles'])
    # Roll off bright chroma toward white before film mapping and use fixed
    # dither. This avoids animated noise in a still or paused picture.
    patch('c+=texture(uBl,vU).rgb*uGr.w;c*=uX0.x;', """vec3 bloom=texture(uBl,vU).rgb*uGr.w;
 c+=bloom/(1.+max(max(bloom.r,bloom.g),bloom.b)*1.7);c*=uX0.x;
 float peak=max(c.r,max(c.g,c.b));
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),smoothstep(1.5,10.,peak)*.24);""")
    patch('h11(gl_FragCoord.xy+fract(uCam.w)*61.)-.5)*.014',
          'h11(gl_FragCoord.xy)-.5)*.006')
    # Negative texture weights tag solid faces. The CPU and plain WebGL paths
    # still see the original flat colors. No extra vertex attributes or draws.
    patch('r,g,bv,texture);', 'r,g,bv,texture||-(this.surface2030||0));')
    patch('const k=buf[i+6],flat=', 'const k=Math.max(0,buf[i+6]),flat=')
    patch('m.shadow(X,Y,w,d,h);', 'm.shadow(X,Y,w,d,h);m.surface2030=glass&&damage<.4?1:0;')
    patch("D.fieldMesh(m,'tower',col,0x254058,X,Y,0,w,d,h);", "D.fieldMesh(m,'tower',col,0x254058,X,Y,0,w,d,h);m.surface2030=0;")
    patch('for(let z=3;z<h-1;z+=3)m.box(X,Y,z,', 'm.surface2030=2;for(let z=3;z<h-1;z+=3)m.box(X,Y,z,')
    patch('  if(x.fac>=1){\n    m.box(c.x+11', '  m.surface2030=0;\n  if(x.fac>=1){\n    m.box(c.x+11')
    patch('m.box(c.x+a,c.y+9,0,2.8', 'm.surface2030=1;m.box(c.x+a,c.y+9,0,2.8')
    patch('for(let z=2;z<h;z+=2)m.box(c.x+a,c.y+9', 'm.surface2030=2;for(let z=2;z<h;z+=2)m.box(c.x+a,c.y+9')
    patch('m.box(c.x,c.y+9,5,6,1.6', 'm.surface2030=0;m.box(c.x,c.y+9,5,6,1.6')
    patch('mix(vec3(1.),base,vColor.a)', 'mix(vec3(1.),base,max(0.,vColor.a))')
    functions = shader['common'] + shader['atlas']
    if 'uniform sampler2D sheet, ink, kind, town, grain;' in source:
        patch('D.canopy2030(m,c,x,y,w,h,color);',
              'm.surface2030=3;D.canopy2030(m,c,x,y,w,h,color);m.surface2030=0;')
        patch('if(gr>.11*vColor.g+.004)', 'if(k< -2.5||gr>.11*vColor.g+.004)')
        patch('uniform sampler2D sheet, ink, kind, town, grain;',
              'uniform sampler2D sheet, ink, kind, town, grain;\n'+functions)
        patch('float k=vColor.a;vec3 dx=', 'float pWater=0.,pRoad=0.,pSnow=0.;float k=vColor.a;vec3 dx=')
        patch('float city=W.r;vec2 p=wp.xy;', 'pSnow=W.b;float city=W.r;vec2 p=wp.xy;')
        patch('line=max(line,rd);}', 'pWater=wm*(1.-rd);pRoad=rd;line=max(line,rd);}')
        patch('float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);',
              'c=atlas2030(c,N,k,pWater,pRoad,pSnow,wp);\n      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.07);')
    else:
        # The private engine also supports the earlier single-sheet atlas.
        patch('  shader(gl.VERTEX_SHADER,`\n    attribute vec3 pos;',
              """  const fine=!D.mapPlain&&gl.getExtension('OES_standard_derivatives');
  shader(gl.VERTEX_SHADER,`
    varying vec3 wp;
    attribute vec3 pos;""")
        patch('      vColor=tint;','      vColor=tint;wp=pos;')
        patch('  shader(gl.FRAGMENT_SHADER,`\n    precision mediump float;','''  shader(gl.FRAGMENT_SHADER,fine?`#extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec3 wp;
    varying vec4 vColor;
    varying vec2 uv;
    uniform sampler2D sheet;
''' + functions + '''
    void main(){
      vec3 c=vColor.rgb*mix(vec3(1.),texture2D(sheet,uv).rgb,max(0.,vColor.a));
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp))+vec3(0.,0.,1e-7));
      gl_FragColor=vec4(atlas2030(c,n,vColor.a,0.,0.,0.,wp),1.);
    }`:`
    precision mediump float;''')
        patch("try{gpu=hardware()}catch(e){console.warn('Using CPU terrain',e);gpu=null}",
              "try{gpu=hardware()}catch(e){gpu=null;if(!D.mapPlain){D.mapPlain=1;try{gpu=hardware()}catch(_){gpu=null}}if(!gpu)console.warn('Using CPU terrain',e)}")
    patch("paper=uniform('paper');", "paper=uniform('paper'),eye=uniform('eye2030');")
    patch('if(last!==tex){','''if(eye){
      const inv=1/Math.max(.00001,Math.hypot(v.a,v.b));
      // Camera height projection already contains the pixel scale.
      const rise=v.rise*inv;
      gl.uniform4f(eye,v.b*inv*rise,v.a*inv*rise,v.up,v.pbr2030);
    }
    if(last!==tex){''')
    patch('v=camera(m,d),t=s.tex;',"""v=camera(m,d),t=s.tex;
  v.pbr2030=D.display.quality==='Low'?0:Math.min(1,Math.max(0,(m.c.z-.65)*.84));
  if(moving&&gpu&&m.c.z>.65&&D.display.quality!=='Low'){
    clearTimeout(m.settle);m.settle=setTimeout(()=>{m.dirty=true},170);
  }""")
    return source
