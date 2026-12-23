/* The same triangles are used for WebGL, CPU rendering and picking.
   Height orders samples on each orthographic ray, including vertical faces. */
(function(D){
'use strict';
const C=D.clamp,stride=7,triangle=21;
function visible(m,c,pad=85){
  const [x,y]=m.screen(c.x,c.y),r=m.c.z*pad;
  return x>=-r&&y>=-r&&x<=m.w+r&&y<=m.h+r;
}
function camera(m,d){
  const z=m.c.z*d;
  return {x:m.c.x,y:m.c.y,cx:m.cx()*d,cy:m.cy()*d,a:z*m.co,b:z*m.si,up:m.up,rise:z*m.rise};
}
// Clip to the viewport, or to a single sample for object selection. No readback
// from the GPU is needed for a tap. Reuse the depth and color buffers on pans.
class Raster{
  constructor(){this.canvas=document.createElement('canvas');this.g=this.canvas.getContext('2d')}
  clear(w,h){
    if(w!==this.w||h!==this.h){
      this.canvas.width=this.w=w;this.canvas.height=this.h=h;
      this.depth=new Float32Array(w*h);this.pixels=this.g.createImageData(w,h);
    }
    this.pixels.data.fill(0);this.depth.fill(-100);this.pick=-1;
  }
  draw(buf,v,tex,id){
    const w=this.w,h=this.h,px=this.pixels.data,zbuf=this.depth,sample=id!==undefined;
    const {x,y,cx,cy,a,b,up,rise}=v;
    const step=tex?.scale||0,off=tex?.off||0;
    for(let i=0;i<buf.length;i+=triangle){
      const x0=buf[i]-x,y0=buf[i+1]-y,h0=buf[i+2],X=cx+a*x0-b*y0,Y=cy+(b*x0+a*y0)*up-h0*rise;
      const dx=buf[i+7]-buf[i],dy=buf[i+8]-buf[i+1],dz=buf[i+9]-h0,
            ex=buf[i+14]-buf[i],ey=buf[i+15]-buf[i+1],ez=buf[i+16]-h0;
      const u=a*dx-b*dy,t=(b*dx+a*dy)*up-dz*rise,p=a*ex-b*ey,q=(b*ex+a*ey)*up-ez*rise;
      const det=u*q-t*p;if(Math.abs(det)<1e-8)continue;
      const l=Math.max(0,Math.ceil(X+Math.min(0,u,p)-.5)),r=Math.min(w-1,Math.floor(X+Math.max(0,u,p)-.5));
      if(l>r)continue;
      const top=Math.max(0,Math.ceil(Y+Math.min(0,t,q)-.5)),bot=Math.min(h-1,Math.floor(Y+Math.max(0,t,q)-.5));
      if(top>bot)continue;
      const k=buf[i+6],flat=255*(1-k);
      for(let j=top;j<=bot;j++){
        let f=((l+.5-X)*q-(j+.5-Y)*p)/det,g=((j+.5-Y)*u-(l+.5-X)*t)/det;
        for(let col=l;col<=r;col++,f+=q/det,g-=t/det){
          if(f<-.00001||g<-.00001||f+g>1.00001)continue;
          const z=h0+dz*f+ez*g,idx=j*w+col;
          if(z<zbuf[idx])continue;
          zbuf[idx]=z;
          if(sample){this.pick=id;continue}
          let R=flat,G=flat,B=flat;
          if(k&&tex){
            const ix=Math.floor((buf[i]+dx*f+ex*g+off)*step),iy=Math.floor((buf[i+1]+dy*f+ey*g+off)*step);
            const ix4=(iy*tex.w+ix)*4,data=tex.data;
            R+=data[ix4]*k;G+=data[ix4+1]*k;B+=data[ix4+2]*k;
          }
          const o=idx*4;
          px[o]=R*buf[i+3];px[o+1]=G*buf[i+4];px[o+2]=B*buf[i+5];px[o+3]=255;
        }
      }
    }
  }
  image(){this.g.putImageData(this.pixels,0,0);return this.canvas}
}
D.Raster=Raster;
function hardware(){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  function shader(type,src){
    const s=gl.createShader(type);
    gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 pos;
    attribute vec4 tint;
    uniform vec4 pan, view;
    uniform vec3 angle, paper;
    varying vec4 vColor;
    varying vec2 uv;
    void main(){
      vec2 v=pos.xy-pan.xy;
      vec2 p=vec2(dot(view.xy,v),dot(view.zw,v)*angle.x-pos.z*angle.y)+pan.zw;
      gl_Position=vec4(p.x*paper.x-1.,1.-p.y*paper.y,-pos.z/128.,1.);
      uv=(pos.xy+angle.zz)*vec2(paper.z, paper.z);
      vColor=tint;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec4 vColor;
    varying vec2 uv;
    uniform sampler2D sheet;
    void main(){
      vec3 base=texture2D(sheet,uv).rgb;
      gl_FragColor=vec4(vColor.rgb*mix(vec3(1.),base,vColor.a),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=n=>gl.getUniformLocation(program,n),pan=uniform('pan'),view=uniform('view'),angle=uniform('angle'),paper=uniform('paper');
  const pos=gl.getAttribLocation(program,'pos'),tint=gl.getAttribLocation(program,'tint');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(tint);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  let last,uploaded=new Map();
  return (w,h,v,tex,meshes)=>{
    if(gl.isContextLost())return null;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(pan,v.x,v.y,v.cx,v.cy);gl.uniform4f(view,v.a,-v.b,v.b,v.a);
    gl.uniform3f(angle,v.up,v.rise,tex.off);gl.uniform3f(paper,2/w,2/h,tex.scale/tex.w);
    if(last!==tex){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);last=tex;
    }
    const live=new Set(meshes);
    for(const [m,b] of uploaded)if(!live.has(m)){gl.deleteBuffer(b);uploaded.delete(m)}
    for(const mesh of meshes){
      if(!mesh.data.length)continue;
      let b=uploaded.get(mesh);
      if(!b){
        b=gl.createBuffer();uploaded.set(mesh,b);gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
      }else gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,4*stride,0);
      gl.vertexAttribPointer(tint,4,gl.FLOAT,false,4*stride,12);
      gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/stride);
    }
    return canvas;
  };
}
let gpu,soft,picker;
function render(m,s){
  if(gpu===undefined){try{gpu=hardware()}catch(e){console.warn('Using CPU terrain',e);gpu=null}}
  const moving=m.an||m.vel||performance.now()-(m.tt||0)<100;
  const d=Math.min(m.d,gpu?2:motionResolution(moving),Math.sqrt(2800000/(m.w*m.h)));
  const w=Math.max(1,Math.round(m.w*d)),h=Math.max(1,Math.round(m.h*d)),v=camera(m,d),t=s.tex;
  if(gpu){
    try{const c=gpu(w,h,v,t,s.visible);if(c)return c}catch(e){console.warn('Using CPU terrain',e)}
    gpu=null;
  }
  if(!soft)soft=new Raster();
  if(!t.data)t.data=t.canvas.getContext('2d').getImageData(0,0,t.w,t.w).data;
  soft.clear(w,h);
  for(const mesh of s.visible)soft.draw(mesh.data,v,t);
  if(moving){
    clearTimeout(m.settle);
    m.settle=setTimeout(()=>{m.dirty=true},160);
  }
  return soft.image();
}
function motionResolution(moving){return moving?.85:1.75}
function pick(m,x,y){
  if(!m.scene?.visible)return -1;
  const v=camera(m,1);v.cx+=.5-x;v.cy+=.5-y;
  if(!picker)picker=new Raster();
  picker.clear(1,1);
  for(const mesh of m.scene.visible){
    const c=mesh.c,[X,Y]=m.screen(c.x,c.y);
    if(Math.abs(X-x)<85*m.c.z&&Math.abs(Y-y)<100*m.c.z)picker.draw(mesh.data,v,null,c.r);
  }
  return picker.pick;
}
D.atlasPick=pick;
const biomes={forest:'#367557',plains:'#83a459',farm:'#b1ad62',hills:'#93a275',desert:'#e0b479',mount:'#82917e',marsh:'#488876',tundra:'#cddedc'};
function stroke(g,p,color,w){g.strokeStyle=color;g.lineWidth=w;g.stroke(p)}
// Lakes: a pale bank, clear shallows, deep middle. Both maps show the same ones, and a battle there is fought around it.
D.paintLakes=function(g,G){
  for(const c of G.land){
    const k=D.lakeOf(G,c);if(!k)continue;
    const ring=f=>{const p=new Path2D(),n=k.w.length,q=i=>{const a=i/n*Math.PI*2,w=k.w[(i+n)%n]*f,x=Math.cos(a)*k.rx*w,y=Math.sin(a)*k.ry*w;return [k.x+x*Math.cos(k.a)-y*Math.sin(k.a),k.y+x*Math.sin(k.a)+y*Math.cos(k.a)]};
      for(let i=0;i<n;i++){const a=q(i),b=q(i+1),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)p.moveTo(...m);const d=q(i+2),e=[(b[0]+d[0])/2,(b[1]+d[1])/2];p.quadraticCurveTo(b[0],b[1],e[0],e[1])}p.closePath();return p};
    const icy=c.terr==='tundra',swamp=c.terr==='marsh',full=ring(1);
    stroke(g,full,swamp?'#2f5a4d88':'#e9dcb48c',3);g.fillStyle=icy?'#8fc3d6':swamp?'#3f8f88':'#3fb0c9';g.fill(full);
    g.fillStyle=icy?'#6aa6c2':swamp?'#2f7a78':'#2489ad';g.fill(ring(.72));g.save();g.clip(full);g.strokeStyle='#d9f7ff70';g.lineWidth=.9;for(let i=0;i<3;i++){const y=k.y+(i-1)*k.ry*.52,w=k.rx*(.5-.12*Math.abs(i-1)),x=k.x-k.rx*.12+i*1.3;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.3,y-1,x+w*.5,y);g.stroke()}g.restore();
    stroke(g,full,'#0f3d5266',.8);
  }
};
function plate(m,s,detail,close){
  const {S,G,lens}=m,natural=lens==='sat',political=lens==='pol';
  const w=D.display.quality==='Low'?1024:2048,off=80,scale=w/(Math.max(G.W,G.H)+off*2);
  const canvas=s.tex?.canvas||document.createElement('canvas');
  canvas.width=canvas.height=w;
  const g=canvas.getContext('2d',{alpha:false});g.scale(scale,scale);g.translate(off,off);
  g.lineCap=g.lineJoin='round';g.fillStyle='#7ac9c8';g.fillRect(-off,-off,G.W+2*off,G.H+2*off);
  const cold=.5+.5*Math.cos(S.day%360*Math.PI/180);
  const roads=new Path2D(),r=new D.Rng('fields'+G.seed);
  for(const c of G.land){
    const i=c.r,x=S.R[i],p=m.p2[i];
    let col=natural?biomes[c.terr]:political?D.mix(m.tint(i),biomes[c.terr],.26):m.tint(i);
    if(natural||political)col=D.mix(col,'#edf7f7',C((.15+cold*.4-c.temp)*1.5,0,natural?.76:.38));
    g.fillStyle=col;g.fill(p);stroke(g,p,col,1.7);
    if((c.terr==='farm'||c.terr==='plains')&&(political||natural||lens==='infra')){
      g.save();g.clip(p);g.translate(c.x,c.y);g.rotate(r.r(-.6,.6));
      for(let a=-4;a<4;a++)for(let b=-3;b<3;b++){
        g.fillStyle=r.pick(['#ffee962b','#eefab01b','#18392425','#95702a32','#256e4b27']);
        g.fillRect(a*10,b*14,9.3,13.5);
      }
      g.restore();
    }
    if(x.fallout>S.day){g.fillStyle='#f07c28aa';g.fill(p)}
    if(x.dev>.1){g.fillStyle=D.rgba('#211613',x.dev*.62);g.fill(p)}
    if(x.ctrl!==x.owner){
      g.save();g.clip(p);g.strokeStyle=S.N[x.ctrl].col;g.lineWidth=6;g.beginPath();
      for(let k=-140;k<140;k+=14){g.moveTo(c.x+k-70,c.y+70);g.lineTo(c.x+k+70,c.y-70)}
      g.stroke();g.restore();
    }
    if(detail||lens==='infra')for(const e of G.adj[i]){
      if(e.sea||e.r<i||x.inf+S.R[e.r].inf<3)continue;
      const b=G.land[e.r];roads.moveTo(c.x,c.y);
      roads.lineTo(.64*c.x+.36*b.x,.46*c.y+.54*b.y);roads.lineTo(b.x,b.y);
    }
  }
  if(w>1024){
    g.save();g.globalCompositeOperation='overlay';g.globalAlpha=natural?.75:.37;
    g.fillStyle=g.createPattern(D.relief(),'repeat');g.fillRect(-off,-off,G.W+160,G.H+160);g.restore();
  }
  D.paintLakes(g,G);
  const national=new Path2D(),regions=new Path2D();
  for(const e of m.ed){
    if(e.a<0||e.b<0)continue;
    const border=S.R[e.a].owner!==S.R[e.b].owner;
    (border?national:regions).addPath(e.p);
    if(border&&political)stroke(g,e.p,'#0e213d38',6);
  }
  stroke(g,regions,natural?'#ffffff26':'#17333f68',close?.7:1.4);
  stroke(g,national,'#1727399c',close?2.2:4.2);
  stroke(g,national,natural?'#fff9e2ad':'#fff5dc',close?1.2:2.7);
  for(const v of m.riv){
    stroke(g,v.p,'#14475396',5.6);stroke(g,v.p,'#36aacf',3.6);stroke(g,v.p,'#8de8eb',1.45);
  }
  stroke(g,roads,'#3c393e99',2.1);stroke(g,roads,lens==='infra'?'#e1ffff':'#ffe4a2aa',1);
  stroke(g,m.coast,'#fae7b9d6',2.4);
  // Mountains and hills throw their shadow to the south-east.
  for(const c of G.land){
    const T=s.cells[c.r]?.land.tops;if(!T)continue;
    for(const p of T){
      const dx=p.h*.74,dy=p.h*.49,R=p.R*.62,k=g.createRadialGradient(p.x+dx*.45,p.y+dy*.45,R*.2,p.x+dx*.45,p.y+dy*.45,R+p.h*.5);
      k.addColorStop(0,c.terr==='mount'?'#07182a6e':'#0a1c2538');k.addColorStop(1,'#07182a00');
      g.fillStyle=k;g.beginPath();g.ellipse(p.x+dx*.45,p.y+dy*.45,R+p.h*.5,R*.8+p.h*.3,.58,0,Math.PI*2);g.fill();
    }
  }
  if(detail){
    for(const c of G.land){
      const t=s.cells[c.r],a=S.R[c.r];
      const d=Math.min(13,6+a.inf*.72);
      g.fillStyle='#3e515973';g.fillRect(c.x-d,c.y-d,d*2,d*2);
      g.fillStyle='#f7ebe370';
      for(let k=-11;k<=11;k+=4.4)if(Math.abs(k)<d){
        g.fillRect(c.x+k,c.y-d,.55,2*d);g.fillRect(c.x-d,c.y+k,2*d,.55);
      }
      for(const mesh of D.display.quality==='Low'&&!close?[t.city]:[t.trees,t.city])for(const [x,y,w,b,h] of mesh.shadows){
        const dx=h*.77,dy=h*.49;g.fillStyle='#051b2d56';
        g.beginPath();g.moveTo(x-w,y-b);g.lineTo(x+w,y-b);g.lineTo(x+w+dx,y-b+dy);g.lineTo(x+w+dx,y+b+dy);
        g.lineTo(x-w+dx,y+b+dy);g.lineTo(x-w,y+b);g.closePath();g.fill();
      }
    }
  }
  s.tex={w,off,scale,canvas};
}
// The sea floor, painted once per world: shelves fade out from every coast without steps, with long swells on top.
function seabed(m,s){
  const {G}=m,low=D.display.quality==='Low',N=low?768:1280,off=300,scale=N/(Math.max(G.W,G.H)+off*2),c=document.createElement('canvas');c.width=c.height=N;
  const g=c.getContext('2d');g.scale(scale,scale);g.translate(off,off);g.lineJoin=g.lineCap='round';
  const n=low?16:30;for(let i=0;i<n;i++){const t=i/(n-1),w=210*Math.pow(1-t,1.65)+5;g.strokeStyle=D.rgba(D.mix('#1d6f95','#62e0d6',Math.pow(t,1.5)),(.034+.10*t*t)*30/n);g.lineWidth=w;g.stroke(m.coast)}
  // Broad darker and lighter patches keep the open water from being one flat color.
  const r=new D.Rng('seabed'+G.seed);for(let i=0;i<90;i++){const x=r.r(-off,G.W+off),y=r.r(-off,G.H+off),R=r.r(60,210),k=g.createRadialGradient(x,y,0,x,y,R),q=r.chance(.5)?'#02101f':'#2f86ad';k.addColorStop(0,D.rgba(q,.13));k.addColorStop(1,D.rgba(q,0));g.fillStyle=k;g.fillRect(x-R,y-R,R*2,R*2)}
  s.sea={c,off,size:N/scale};
}
let swell;
function waves(){// a tile of short crests
  if(swell)return swell;const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=new D.Rng('swell');g.lineCap='round';
  for(let i=0;i<150;i++){const x=r.r(0,S),y=r.r(0,S),l=r.r(5,15),k=r.chance(.62);g.strokeStyle=k?`rgba(190,240,250,${r.r(.05,.17)})`:`rgba(2,20,40,${r.r(.05,.15)})`;g.lineWidth=r.r(.7,1.5);
    for(const a of [-S,0,S])for(const b of [-S,0,S])if(x+a>-20&&x+a<S+20&&y+b>-8&&y+b<S+8){g.beginPath();g.moveTo(x+a-l,y+b);g.quadraticCurveTo(x+a-l*.4,y+b-2.4,x+a,y+b);g.quadraticCurveTo(x+a+l*.4,y+b-2.4,x+a+l,y+b);g.stroke()}}
  return swell=c;
}
function ocean(m,g){
  const s=m.scene;if(!s.sea)seabed(m,s);
  const {w,h,d,G}=m;
  g.setTransform(d,0,0,d,0,0);
  const sea=g.createRadialGradient(.48*w,.38*h,0,.48*w,.44*h,Math.max(w,h)*.84);
  sea.addColorStop(0,'#17597c');sea.addColorStop(.56,'#0b3a5e');sea.addColorStop(1,'#05182d');
  g.fillStyle=sea;g.fillRect(0,0,w,h);
  m.plane(g,-8);g.lineJoin=g.lineCap='round';
  const grid=new Path2D();
  for(let i=-3000;i<5000;i+=100){grid.moveTo(i,-3000);grid.lineTo(i,5000);grid.moveTo(-3000,i);grid.lineTo(5000,i)}
  stroke(g,grid,'#95cbea15',.7/m.c.z);
  g.imageSmoothingQuality='high';g.drawImage(s.sea.c,-s.sea.off,-s.sea.off,s.sea.size,s.sea.size);
  if(m.c.z>.62&&D.display.quality!=='Low'){g.save();g.globalAlpha=C((m.c.z-.62)*2.4,0,1);g.fillStyle=g.createPattern(waves(),'repeat');g.scale(.62,.62);g.fillRect(-900,-900,G.W/.62+1800,G.H/.62+1800);g.restore()}
  // Surf: a soft wash, then the bright line where it breaks.
  stroke(g,m.coast,'#8ff0e02e',17);stroke(g,m.coast,'#c9fff24d',8.5);stroke(g,m.coast,'#ecfffa9c',4);
  // Sea cliffs are vertical walls between the waterline and the rim of each island.
  for(const e of m.ed){
    if(e.a>=0&&e.b>=0)continue;
    const pts=e.pts;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const side=(e.a<0?-1:1);
      if((dx*m.co-dy*m.si)*side>0)continue;
      const l=(dy*-.7+dx*.4)*side/(Math.hypot(dx,dy)||1);
      g.fillStyle=l>.35?'#aa9781':l>-.3?'#766b60':'#484952';
      const X=8*m.rise/m.up*m.si,Y=8*m.rise/m.up*m.co;
      g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(b[0]-X,b[1]-Y);g.lineTo(a[0]-X,a[1]-Y);g.closePath();g.fill();
    }
  }
  stroke(g,m.coast,'#d7fdf3a3',1.2);
  m.plane(g);g.setLineDash([4,6]);g.lineWidth=1.35;g.strokeStyle='#e7fff957';
  for(const l of G.lanes){const a=G.land[l.a],b=G.land[l.b];g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo(l.cx,l.cy,b.x,b.y);g.stroke()}
  g.setLineDash([]);
}
function labels(m,g){
  const {S,G,w,h}=m,z=m.c.z,k=z/.4,live=D.ui.live,rects=[];
  if(!live&&!D.ui.ngo)return;
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  function label(text,x,y,size,color,style='700',force=false){
    if(x<-60||x>w+60||y<0||y>h)return;
    g.font=style+' '+size+'px '+(style==='italic'?'Georgia,serif':'"Barlow Condensed","Liberation Sans Narrow",sans-serif');
    const r=g.measureText(text).width/2+4;
    if(!force&&rects.some(q=>Math.abs(q.x-x)<q.r+r&&Math.abs(q.y-y)<(q.size+size)*.53+2))return;
    rects.push({x,y,r,size});g.lineWidth=3.5;g.strokeStyle='#071e30c4';g.strokeText(text,x,y);g.fillStyle=color;g.fillText(text,x,y);return true;
  }
  const armyPos=S.armies.filter(a=>a.u.length&&!a.mv&&!m.quiet(a,k));
  if(live&&z<.98)for(const a of armyPos){const [x,y]=m.screen(G.land[a.r].x,G.land[a.r].y);rects.push({x:x-15,y,r:14,size:28})}
  for(const n of S.N){
    if(!n.alive)continue;
    const c=G.land[n.cap],[x,y]=m.screen(c.x,c.y);
    if(z<1.25){
      g.beginPath();g.arc(x,y,3.2,0,Math.PI*2);g.fillStyle='#ffe9aa';g.fill();
      g.lineWidth=1.5;g.strokeStyle='#16283f';g.stroke();
    }
    if(z<.96){
      const p=m.lab(n.i);if(!p)continue;
      const [u,v]=m.screen(p.x,p.y);
      for(const dy of [-11,8,-28,25])if(label(n.name,u,v+dy,Math.round(C(p.w*z*.14,12,23)),'#ffffff'))break;
    }
  }
  if(z>.72)for(const x of S.R){
    const c=G.land[x.id],cap=S.N[x.owner].cap===x.id,[X,Y]=m.screen(c.x,c.y);
    if(X<-80||Y<-110||X>w+80||Y>h+80)continue;
    if(cap||z>1.36||x.pop>=4){
      const dy=14+Math.min(58,13*z*m.up);
      label((cap?'★  ':'')+x.nm,X,Y+dy,cap?16:14,cap?'#ffe7a3':'#f9fcff',cap?'700':'600',cap&&z>1.3);
      if(z>2.75&&D.sites(x).length){
        const b=D.sites(x)[0];label(D.siteName(x,b).slice(x.nm.length+1)+(b.level?' · '+D.siteState(b):''),X,Y+dy+19,13,b.level?'#ffab82':'#e0f4ff','600');
      }
    }
  }
  if(m.lens==='res'||live&&z>1.05)for(const x of S.R){
    if(!x.res)continue;
    const c=G.land[x.id],[X,Y]=m.screen(c.x,c.y);
    m.chip(g,X+Math.max(18,16*z),Y-8,{oil:'n',gas:'n',uran:'n',ore:'m',rare:'m',grain:'f',port:'trade'}[x.res],
      m.lens==='res'?'#f4efe2':'#09243bdd',m.lens==='res'?'#12292d':'#fff5de',m.lens==='res'?11:9);
  }
  const oceans=G.shape===5?[{x:500,y:699,nm:'Meridian Ocean'}]:G.oceans;
  for(const o of oceans){
    const [x,y]=m.screen(o.x,o.y,-8);
    label(o.nm,x,y,Math.round(C(z*24,13,22)),'#addded','italic');
  }
}
D.atlas=function(m){
  const s=m.scene||(m.scene=new D.Landscape(m.G)),g=m.bg,z=m.c.z,{G,S}=m;
  const detail=z>.51||m.lens==='infra',close=z>1.4,low=D.display.quality==='Low';
  const key=[m.lens,detail,close,low,Math.floor(S.day/30),S.me?.n];
  s.visible=[];
  for(const c of G.land){
    const x=S.R[c.r],cap=S.N[x.owner].cap===c.r,t=s.region(c,x,cap);
    key.push(x.owner,x.ctrl,x.fallout>S.day,t.sig,m.tint(c.r));
    if(!visible(m,c,100))continue;
    s.visible.push(t.land);
    if(detail&&(!low||close))s.visible.push(t.trees);
    if(detail||cap||x.seat||x.temple)s.visible.push(t.city);
  }
  const stamp=key.join('|');
  if(stamp!==s.key){plate(m,s,detail,close);s.key=stamp}
  ocean(m,g);
  const frame=render(m,s);
  g.setTransform(m.d,0,0,m.d,0,0);
  g.drawImage(frame,0,0,m.w,m.h);
  labels(m,g);
};
})(globalThis.D);
