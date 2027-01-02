"""Compile actual DOMINION shader pairs in a headless EGL/GLES context.
Run from the build directory. Requires Mesa EGL and GLES, no Python packages.
"""
import ctypes as ct
import os
from pathlib import Path
import re
import sys

os.environ.setdefault("EGL_PLATFORM", "surfaceless")
I, P, F = ct.c_int, ct.c_void_p, ct.c_float
egl = ct.CDLL("libEGL.so.1")
gl = ct.CDLL("libGLESv2.so.2")
for name in ["eglGetDisplay", "eglCreateContext", "eglCreatePbufferSurface"]:
    getattr(egl, name).restype = P
d = P(egl.eglGetDisplay(0))
assert egl.eglInitialize(d, None, None)
config, count = P(), I()
attrs = (I*13)(0x3033, 1, 0x3040, 64, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3025, 16, 0x3038)
assert egl.eglChooseConfig(d, attrs, ct.byref(config), 1, ct.byref(count)) and count.value
surface = P(egl.eglCreatePbufferSurface(d,config,(I*5)(0x3057,768,0x3056,512,0x3038)))
context = P(egl.eglCreateContext(d,config,None,(I*3)(0x3098,3,0x3038)))
assert egl.eglMakeCurrent(d,surface,surface,context)
gl.glGetString.restype = ct.c_char_p
print(gl.glGetString(0x1F01).decode(),gl.glGetString(0x1F02).decode())


def program(vs, fs, name):
    p=gl.glCreateProgram()
    for stage,src in [(0x8B31,vs),(0x8B30,fs)]:
        obj=gl.glCreateShader(stage)
        gl.glShaderSource(obj,1,ct.byref(ct.c_char_p(src.encode())),None)
        gl.glCompileShader(obj)
        status=I()
        gl.glGetShaderiv(obj,0x8B81,ct.byref(status))
        if not status.value:
            log=ct.create_string_buffer(8192)
            gl.glGetShaderInfoLog(obj,8192,None,log)
            raise ValueError(name+' '+log.value.decode())
        gl.glAttachShader(p,obj)
        gl.glDeleteShader(obj)
    gl.glLinkProgram(p)
    gl.glGetProgramiv(p,0x8B82,ct.byref(status))
    if not status.value:
        log=ct.create_string_buffer(8192)
        gl.glGetProgramInfoLog(p,8192,None,log)
        raise ValueError(name+' '+log.value.decode())
    return p


source=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html').read_text()
def chunk(key):
    part=source.split('const '+key+'=`',1)[1].split('`',1)[0]
    return part.replace(r'\n','\n').replace('${SL.toFixed(1)}','-2.2')


def atlas():
    part=source.split('shader(gl.VERTEX_SHADER,',1)[1].split('gl.linkProgram(program)',1)[0]
    vs,fs=part.split('shader(gl.FRAGMENT_SHADER,')
    return [re.findall(r'`([^`]*)`',x) for x in [vs,fs]]


def compile_all():
    vs,fs=atlas()
    tide=dict(re.findall(r'(\w+):`([^`]*)`',source.split('G3.TIDE={',1)[1].split('const FS_LAND=',1)[0]))
    for i,f in enumerate(fs):
        gl.glDeleteProgram(program(vs[min(i,len(vs)-1)],f,'map '+str(i)))
    for mode in ['', '#define LDR\n']:
        for v,f in [('RIGID','RIGID'),('MAN','RIGID'),('CARD','RIGID'),('LAND','LAND'),('WATER','WATER'),('SEA','SEA'),('DOT','DOT')]:
            header='#version 300 es\nprecision highp float;\n'+mode
            if v=='CARD':
                header+='#define CARD\n'
                v='RIGID'
            header+=chunk('FRAME')+chunk('COMMON')
            gl.glDeleteProgram(program(header+chunk('VS_'+v),header+chunk('LIT')+chunk('FS_'+f),v+' '+mode))
        header='#version 300 es\nprecision highp float;\n'+mode+chunk('FRAME')+chunk('COMMON')
        gl.glDeleteProgram(program(header+chunk('VS_LAST'),header+chunk('FS_LAST'),'tone map '+mode))
        # Landings have their own surf shader. The lighting code is prepended
        # directly, so a missing newline can break only the variants with defines.
        for lite in ['', '#define LITE\n']:
            for night in ['', '#define NIGHT3\n']:
                v=tide['surf']+tide['vsea']
                f=chunk('LIT')+lite+night+tide['surf']+tide['fsea']
                gl.glDeleteProgram(program(header+v,header+f,'surf '+mode+lite+night))
    header='#version 300 es\nprecision highp float;\n'+chunk('FRAME')+chunk('COMMON')
    gl.glDeleteProgram(program(header+tide['vwake'],header+tide['fwake'],'wake'))
    print(len(fs)+25,'shader pairs linked')


if __name__=='__main__':
    compile_all()


def lighting_probe():
    # Run the actual lighting code at fixed sun angles, using a black light map.
    # The same scene should reflect differently when only material inputs change.
    vs = """#version 300 es
    void main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(v,0.,1.);}"""
    fs = '#version 300 es\nprecision highp float;\n'+chunk('FRAME')+chunk('COMMON')+chunk('LIT')+"""
    uniform vec3 probe;
    void main(){
      vec2 xy=gl_FragCoord.xy/32.-1.;
      if(dot(xy,xy)>.97){o=vec4(0.);return;}
      vec3 n=vec3(xy,sqrt(1.-dot(xy,xy)));
      vec3 c=lit(vec3(.19,.29,.40),n,vec3(0.),probe.x,probe.y,1.,0.,probe.z);
      if(any(isnan(c))||any(isinf(c)))o=vec4(1.,0.,1.,1.);
      else o=vec4(sqrt(c/(1.+c)),1.);
    }"""
    p=program(vs,fs,'lighting probe')
    gl.glUseProgram(p)
    for i,tex in enumerate(['uAlb','uNrm','uSh0','uSh1','uGlow','uShF']):
        gl.glUniform1i(gl.glGetUniformLocation(p,tex.encode()),i)
    # Match the renderer's separate night block, with all local lights off.
    gl.glUniformBlockBinding(p,gl.glGetUniformBlockIndex(p,b'Nt'),1)
    night=I()
    gl.glGenBuffers(1,ct.byref(night))
    gl.glBindBuffer(0x8A11,night)
    neutral=(F*112)()
    neutral[92:95]=[1,.5,1.6]
    gl.glBufferData(0x8A11,ct.sizeof(neutral),neutral,0x88E8)
    gl.glBindBufferBase(0x8A11,1,night)
    buf=I()
    gl.glGenBuffers(1,ct.byref(buf))
    gl.glBindBuffer(0x8A11,buf)
    gl.glBindBufferBase(0x8A11,0,buf)
    gl.glViewport(0,0,64,64)
    def draw(roughness,reflectance,metal,detail=1):
        data=(F*120)()
        data[48:52]=[0,0,12,0]
        data[52:56]=[.36,.48,.8,0]
        data[56:60]=[1,.94,.85,0]
        data[60:64]=[.33,.46,.61,0]
        data[64:68]=[.14,.10,.08,0]
        data[72:76]=[.4,.52,.61,0]
        data[99]=detail
        gl.glBufferData(0x8A11,ct.sizeof(data),data,0x88E8)
        gl.glUniform3f(gl.glGetUniformLocation(p,b'probe'),F(roughness),F(reflectance),F(metal))
        gl.glDrawArrays(4,0,3)
        pixels=ct.create_string_buffer(64*64*4)
        gl.glReadPixels(0,0,64,64,6408,5121,pixels)
        assert gl.glGetError()==0
        assert bytes([255,0,255,255]) not in pixels.raw
        assert max(pixels.raw[2::4])>100
        return pixels.raw
    glass=draw(.17,.044,0)
    concrete=draw(.94,.036,0)
    steel=draw(.32,.04,.86)
    paint=draw(.32,.04,0)
    low=draw(.32,.04,.86,0)
    assert len(set([glass,concrete,steel,paint,low]))==5
    assert max(glass[0::4])>max(concrete[0::4])
    gl.glDeleteProgram(p)
    print('Glass, concrete, metal, paint and low-detail readbacks passed')


if __name__=='__main__':
    lighting_probe()
