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
  // Shapes stay on the card when they leave the view, so moving the map does not send them again. A new world clears them.
  let last,home,bytes=0,uploaded=new Map();
  const forget=m=>{gl.deleteBuffer(uploaded.get(m));uploaded.delete(m);bytes-=m.data.byteLength};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(D.ui?.map)D.ui.map.dirty=true});
  return (w,h,v,tex,meshes,scene)=>{
    if(gl.isContextLost())return null;
    if(home!==scene){for(const m of [...uploaded.keys()])forget(m);home=scene}
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(pan,v.x,v.y,v.cx,v.cy);gl.uniform4f(view,v.a,-v.b,v.b,v.a);
    gl.uniform3f(angle,v.up,v.rise,tex.off);gl.uniform3f(paper,2/w,2/h,tex.scale/tex.w);
    if(last!==tex){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);last=tex;
    }
    for(const mesh of meshes){
      if(!mesh.data.length)continue;
      let b=uploaded.get(mesh);
      if(!b){
        b=gl.createBuffer();uploaded.set(mesh,b);bytes+=mesh.data.byteLength;gl.bindBuffer(gl.ARRAY_BUFFER,b);
        gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
      }else gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,4*stride,0);
      gl.vertexAttribPointer(tint,4,gl.FLOAT,false,4*stride,12);
      gl.drawArrays(gl.TRIANGLES,0,mesh.data.length/stride);
    }
    // Towns that were rebuilt leave their old shape behind. The map keeps insertion order, so the oldest go first.
    if(bytes>36e6){const live=new Set(meshes);for(const m of [...uploaded.keys()]){if(bytes<=26e6)break;if(!live.has(m))forget(m)}}
    return canvas;
  };
}
let gpu,soft,picker,asked=0,askAt=0;
/* A phone takes the graphics card away when the game goes to the background. Ask for it again, right away and then now and then,
   instead of drawing by hand for the rest of the session. */
function card(m){
  if(gpu||asked>6||performance.now()<askAt)return gpu;
  try{gpu=hardware()}catch(e){console.warn('Using CPU terrain',e);gpu=null}
  if(gpu)asked=0;else{askAt=performance.now()+1500*2**asked++;clearTimeout(m.asking);m.asking=setTimeout(()=>{m.dirty=true},askAt-performance.now()+20)}
  return gpu;
}
function render(m,s){
  card(m);
  const moving=m.an||m.vel||performance.now()-(m.tt||0)<100;
  const d=Math.min(m.d,gpu?2:motionResolution(moving),Math.sqrt(2800000/(m.w*m.h)));
  const w=Math.max(1,Math.round(m.w*d)),h=Math.max(1,Math.round(m.h*d)),v=camera(m,d),t=s.tex;
  if(gpu){
    try{const c=gpu(w,h,v,t,s.visible,s);if(c)return c}catch(e){console.warn('Using CPU terrain',e)}
    gpu=null;askAt=performance.now()+400;clearTimeout(m.asking);m.asking=setTimeout(()=>{m.dirty=true},450);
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
const biomes={forest:'#4c6a42',plains:'#8b9a5a',farm:'#a69d60',hills:'#8f8a60',desert:'#cfae7c',mount:'#8c8678',marsh:'#5f7a5c',tundra:'#c6d0cc'};
function stroke(g,p,color,w){g.strokeStyle=color;g.lineWidth=w;g.stroke(p)}
// Lakes: a pale bank, clear shallows, deep middle. Both maps show the same ones, and a battle there is fought around it.
D.paintLakes=function(g,G){
  for(const c of G.land){
    const k=D.lakeOf(G,c);if(!k)continue;
    const ring=f=>{const p=new Path2D(),n=k.w.length,q=i=>{const a=i/n*Math.PI*2,w=k.w[(i+n)%n]*f,x=Math.cos(a)*k.rx*w,y=Math.sin(a)*k.ry*w;return [k.x+x*Math.cos(k.a)-y*Math.sin(k.a),k.y+x*Math.sin(k.a)+y*Math.cos(k.a)]};
      for(let i=0;i<n;i++){const a=q(i),b=q(i+1),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)p.moveTo(...m);const d=q(i+2),e=[(b[0]+d[0])/2,(b[1]+d[1])/2];p.quadraticCurveTo(b[0],b[1],e[0],e[1])}p.closePath();return p};
    const icy=c.terr==='tundra',swamp=c.terr==='marsh',full=ring(1);
    stroke(g,full,swamp?'#2f5a4d88':'#e9dcb48c',3);g.fillStyle=icy?'#8fc3d6':swamp?'#4b7d70':'#4a92a8';g.fill(full);
    g.fillStyle=icy?'#6aa6c2':swamp?'#355f58':'#245f7c';g.fill(ring(.72));g.save();g.clip(full);g.strokeStyle='#d9f7ff70';g.lineWidth=.9;for(let i=0;i<3;i++){const y=k.y+(i-1)*k.ry*.52,w=k.rx*(.5-.12*Math.abs(i-1)),x=k.x-k.rx*.12+i*1.3;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.3,y-1,x+w*.5,y);g.stroke()}g.restore();
    stroke(g,full,'#0f3d5266',.8);
  }
};
// The snow line moves in four steps a year. It used to creep a little every month, and every time the whole ground was painted again.
// The steps fall on the same days as the quarterly look at towns and scars, so one repaint serves both.
const winter=S=>Math.round((.5+.5*Math.cos(Math.floor(S.day%360/90)*Math.PI/2))*3)/3;
// Soft patches and scattered scrub, drawn once and stamped, because a phone feels every gradient.
const blots={};
function blot(col){if(blots[col])return blots[col];const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),k=g.createRadialGradient(32,32,0,32,32,32);k.addColorStop(0,D.rgba(col,.8));k.addColorStop(1,D.rgba(col,0));g.fillStyle=k;g.fillRect(0,0,64,64);return blots[col]=c}
let scrubs;
function scrub(){if(scrubs)return scrubs;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=new D.Rng('scrub');for(let i=0;i<150;i++){g.fillStyle=r.chance(.6)?'#1d2a1840':'#e6dcb030';g.beginPath();g.arc(r.r(3,253),r.r(3,253),r.r(1,3),0,Math.PI*2);g.fill()}return scrubs=c}
// A browser saves up strokes and paints them all at once, which freezes the map for a moment. Reading one dot makes it paint what it has.
const flush=g=>{g.getImageData(0,0,1,1)};
// Paints the ground. It stops after every few strokes, so that a change of season or owner can be painted between frames (see D.atlasWork).
function* plate(m,s,detail,close){
  const {S,G,lens}=m,natural=lens==='sat',political=lens==='pol';let k9=0;
  const w=D.display.quality==='Low'?1024:2048,off=80,scale=w/(Math.max(G.W,G.H)+off*2);
  const canvas=s.tex?.canvas||document.createElement('canvas');
  canvas.width=canvas.height=w;
  const g=canvas.getContext('2d',{alpha:false});g.scale(scale,scale);g.translate(off,off);
  g.lineCap=g.lineJoin='round';g.fillStyle='#7ac9c8';g.fillRect(-off,-off,G.W+2*off,G.H+2*off);
  const cold=winter(S);
  const roads=new Path2D(),r=new D.Rng('fields'+G.seed);
  for(const c of G.land){
    if(++k9%12===0)yield flush(g);
    const i=c.r,x=S.R[i],p=m.p2[i];
    let col=natural?biomes[c.terr]:political?D.mix(m.tint(i),biomes[c.terr],.66):m.tint(i);
    if(natural||political)col=D.mix(col,'#edf7f7',C((.15+cold*.4-c.temp)*1.5,0,natural?.76:.38));
    g.fillStyle=col;g.fill(p);stroke(g,p,col,1.7);
    if((c.terr==='farm'||c.terr==='plains')&&(political||natural||lens==='infra')){
      g.save();g.clip(p);g.translate(c.x,c.y);g.rotate(r.r(-.6,.6));
      for(let a=-4;a<4;a++)for(let b=-3;b<3;b++){
        g.fillStyle=r.pick(['#d9c98230','#c3c98a26','#2b45262e','#7d623032','#3f5e3330','#b79a5a2c']);
        const w=r.r(5.5,9.6),h=r.r(7,13.4);g.fillRect(a*10+r.r(0,1),b*14+r.r(0,1),w,h);if(r.chance(.5)){g.fillStyle='#2a321c18';for(let q=1;q<h;q+=2.1)g.fillRect(a*10,b*14+q,w,.6)}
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
  yield flush(g);
  if(w>1024){
    g.save();g.globalCompositeOperation='overlay';g.globalAlpha=natural?.85:political?.72:.37;
    g.fillStyle=g.createPattern(D.relief(),'repeat');for(let k=0,h=(G.H+160)/5;k<5;k++){g.fillRect(-off,-off+k*h,G.W+160,h);yield flush(g)}g.restore();
  }
  yield flush(g);
  /* soil, scrub and dry ground, so that no two valleys are the same color */
  if(natural||political){const q=new D.Rng('soil'+G.seed),TONE={forest:['#22381f','#5b7440'],plains:['#5e6f36','#c2b878'],farm:['#76723a','#d2c07c'],hills:['#5c5736','#b0a274'],desert:['#a47c4a','#ecd6a4'],mount:['#5c574c','#a8a294'],marsh:['#33523f','#7d9268'],tundra:['#8f9c97','#f4f8f6']};
    for(const c of G.land){if(++k9%12===0)yield flush(g);g.save();const t=TONE[c.terr]||TONE.plains;for(let i=0;i<5;i++){const R=q.r(13,27);g.globalAlpha=.42;g.drawImage(blot(t[i%2]),c.x+q.r(-28,28)-R,c.y+q.r(-28,28)-R*.8,R*2,R*1.6)}g.restore()}
    if(!natural){yield flush(g);g.save();g.fillStyle=g.createPattern(scrub(),'repeat');g.scale(.5,.5);g.fillRect(-2*off,-2*off,2*G.W+4*off,2*G.H+4*off);g.restore()}}
  /* each country's color runs along the inside of its border, the way an atlas shows it */
  if(political){const by={};for(const e of m.ed){const a=e.a<0?-1:S.R[e.a].owner,b=e.b<0?-1:S.R[e.b].owner;if(a===b)continue;if(a>=0&&b>=0){(by[a]??=new Path2D()).addPath(e.p);(by[b]??=new Path2D()).addPath(e.p)}}
    for(const n of S.N){if(!by[n.i]||!n.alive)continue;yield flush(g);g.save();const cp=new Path2D();for(const x of S.R)if(x.owner===n.i)cp.addPath(m.p2[x.id]);g.clip(cp);for(const[w,a]of[[17,.52]])stroke(g,by[n.i],D.rgba(n.col,a),w);g.restore()}}
  yield flush(g);
  D.paintLakes(g,G);
  const national=new Path2D(),regions=new Path2D();
  for(const e of m.ed){
    if(e.a<0||e.b<0)continue;
    const border=S.R[e.a].owner!==S.R[e.b].owner;
    (border?national:regions).addPath(e.p);
    if(border&&political)stroke(g,e.p,'#0e213d38',6);
  }
  yield flush(g);
  stroke(g,regions,natural?'#ffffff26':'#1a241c4a',close?.6:1.1);yield flush(g);
  stroke(g,national,'#1727399c',close?2.2:4.2);yield flush(g);
  stroke(g,national,natural?'#fff9e2ad':'#fff5dc',close?1.2:2.7);yield flush(g);
  for(const v of m.riv){
    stroke(g,v.p,'#3b553299',7);stroke(g,v.p,'#1f4a5c',4);stroke(g,v.p,'#3f7f97',2.6);stroke(g,v.p,'#86b7c266',.9);if(++k9%4===0)yield flush(g);
  }
  yield flush(g);
  stroke(g,roads,'#242e38be',3.4);stroke(g,roads,'#94a6ae',2);g.setLineDash([3,2]);yield flush(g);stroke(g,roads,lens==='infra'?'#e1ffff':'#ffe4a2ee',.65);g.setLineDash([]);yield flush(g);
  for(const[c,w]of[['#c9b27e55',9],['#dcc793a8',5],['#f1e4bfe0',2]]){stroke(g,m.coast,c,w);yield flush(g)}
  // Mountains and hills throw their shadow to the south-east.
  for(const c of G.land){
    const T=s.cells[c.r]?.land.tops;if(!T)continue;if(++k9%12===0)yield flush(g);
    for(const p of T){
      const dx=p.h*.74,dy=p.h*.49,R=p.R*.62,k=g.createRadialGradient(p.x+dx*.45,p.y+dy*.45,R*.2,p.x+dx*.45,p.y+dy*.45,R+p.h*.5);
      k.addColorStop(0,c.terr==='mount'?'#07182a6e':'#0a1c2538');k.addColorStop(1,'#07182a00');
      g.fillStyle=k;g.beginPath();g.ellipse(p.x+dx*.45,p.y+dy*.45,R+p.h*.5,R*.8+p.h*.3,.58,0,Math.PI*2);g.fill();
    }
  }
  if(detail){
    for(const c of G.land){
      const t=s.cells[c.r],a=S.R[c.r];if(++k9%20===0)yield flush(g);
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
  const n=low?16:30;for(let i=0;i<n;i++){const t=i/(n-1),w=210*Math.pow(1-t,1.65)+5;g.strokeStyle=D.rgba(D.mix('#1c5f83','#5fb9b4',Math.pow(t,1.6)),(.034+.10*t*t)*30/n);g.lineWidth=w;g.stroke(m.coast)}
  // The wash along the shore is soft, so it is part of this picture. Only the bright line where it breaks is drawn with every move.
  stroke(g,m.coast,'#8ff0e02e',17);stroke(g,m.coast,'#c9fff24d',8.5);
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
// The part of the chart on the screen: left, top, right, bottom, with some room.
function ground4(m){
  const P=[[0,0],[m.w,0],[0,m.h],[m.w,m.h]].map(p=>m.ground(...p)),X=P.map(p=>p[0]),Y=P.map(p=>p[1]);
  return [Math.min(...X)-20,Math.min(...Y)-40,Math.max(...X)+20,Math.max(...Y)+20];
}
// The coastline near the screen. Edges are sorted into squares once per world, and the path is kept while the same squares are in view.
function coastIn(m,box){
  const s=m.scene;
  if(!s.shore){
    s.shore=new Map();
    for(const e of m.ed){
      if(e.a>=0&&e.b>=0)continue;
      const [x,y]=e.pts[0],k=Math.floor(x/160)+'/'+Math.floor(y/160);
      let q=s.shore.get(k);if(!q)s.shore.set(k,q={p:new Path2D(),b:[1e9,1e9,-1e9,-1e9]});
      q.p.addPath(e.p);
      for(const [u,v] of e.pts){q.b[0]=Math.min(q.b[0],u);q.b[1]=Math.min(q.b[1],v);q.b[2]=Math.max(q.b[2],u);q.b[3]=Math.max(q.b[3],v)}
    }
  }
  const near=[...s.shore].filter(([,q])=>q.b[2]>box[0]&&q.b[0]<box[2]&&q.b[3]>box[1]&&q.b[1]<box[3]);
  if(near.length===s.shore.size)return m.coast;
  const key=near.map(q=>q[0]).join();
  if(s.nearKey!==key){s.nearKey=key;s.near=new Path2D();for(const [,q] of near)s.near.addPath(q.p)}
  return s.near;
}
// Sea cliffs are vertical walls between the waterline and the rim of each island. They change only when the map is turned or tilted.
function cliffs(m){
  const s=m.scene,key=m.yaw+'/'+m.tilt;
  if(s.wallKey===key)return s.wall;
  const X=5.6*m.rise/m.up*m.si,Y=5.6*m.rise/m.up*m.co,wall={'#a39276':new Path2D(),'#75695a':new Path2D(),'#4a473f':new Path2D()};
  for(const e of m.ed){
    if(e.a>=0&&e.b>=0)continue;
    const pts=e.pts,side=(e.a<0?-1:1);
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
      if((dx*m.co-dy*m.si)*side>0)continue;
      const l=(dy*-.7+dx*.4)*side/(Math.hypot(dx,dy)||1),p=wall[l>.35?'#a39276':l>-.3?'#75695a':'#4a473f'];
      p.moveTo(...a);p.lineTo(...b);p.lineTo(b[0]-X,b[1]-Y);p.lineTo(a[0]-X,a[1]-Y);p.closePath();
    }
  }
  s.wallKey=key;return s.wall=wall;
}
function ocean(m,g){
  const s=m.scene;if(!s.sea)seabed(m,s);
  const {w,h,d,G}=m;
  g.setTransform(d,0,0,d,0,0);
  const sea=g.createRadialGradient(.48*w,.38*h,0,.48*w,.44*h,Math.max(w,h)*.84);
  sea.addColorStop(0,'#154a69');sea.addColorStop(.56,'#0b314f');sea.addColorStop(1,'#051527');
  g.fillStyle=sea;g.fillRect(0,0,w,h);
  m.plane(g,-8);g.lineJoin=g.lineCap='round';
  const grid=new Path2D(),box=ground4(m),snap=v=>Math.floor(v/100)*100;
  for(let i=snap(box[0]);i<=box[2];i+=100){grid.moveTo(i,box[1]);grid.lineTo(i,box[3])}
  for(let i=snap(box[1]);i<=box[3];i+=100){grid.moveTo(box[0],i);grid.lineTo(box[2],i)}
  stroke(g,grid,'#95cbea0b',.6/m.c.z);
  g.imageSmoothingQuality='medium';g.drawImage(s.sea.c,-s.sea.off,-s.sea.off,s.sea.size,s.sea.size);
  if(m.c.z>.62&&D.display.quality!=='Low'){g.save();g.globalAlpha=C((m.c.z-.62)*2.4,0,1);g.fillStyle=ocean.crests||(ocean.crests=g.createPattern(waves(),'repeat'));g.scale(.62,.62);g.fillRect(-900,-900,G.W/.62+1800,G.H/.62+1800);g.restore()}
  const shore=coastIn(m,box);
  stroke(g,shore,'#ecfffa9c',4);
  const wall=cliffs(m);for(const c in wall){g.fillStyle=c;g.fill(wall[c])}
  stroke(g,shore,'#d7fdf3a3',1.2);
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
  // Chip foundries carry a marker at every distance, and names keep clear of it.
  const fabs=live?(S.foundry?.lands||[]).map(l=>{const [x,y]=m.screen(G.land[l.r].x,G.land[l.r].y);return [x-Math.max(13,13*z),y-Math.max(9,9*z)]}):[];
  for(const [x,y] of fabs)rects.push({x,y,r:11,size:19});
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
      if(D.ui.live&&z>2.22)D.cityLabel(m,x,label,X,Y,dy);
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
  for(const [X,Y] of fabs)if(X>-20&&Y>-20&&X<w+20&&Y<h+20)m.chip(g,X,Y,'chip','#0b3b40','#7df3e6',C(8+3*z,9,13));
  D.continentNames(m,g,rects);
  const oceans=G.shape===5?[{x:500,y:699,nm:'Meridian Ocean'}]:G.oceans;
  for(const o of oceans){
    const [x,y]=m.screen(o.x,o.y,-8);
    label(o.nm,x,y,Math.round(C(z*24,13,22)),'#addded','italic');
  }
}
// What the still layer shows, as text. ground: what is painted on the land. all: towns and names. rest: armies that names keep clear of.
function look(m,s){
  const {G,S}=m,z=m.c.z,low=D.display.quality==='Low';
  // A little slack at both steps, so a pinch around them does not paint the ground again and again.
  const detail=m.lens==='infra'||z>(s.detail?.47:.51),close=z>(s.close?1.3:1.4);
  const ground=[detail,close,winter(S)],hard=[winter(S)],all=[D.ui.live],rest=z>.98?'':S.armies.filter(a=>a.u.length&&!a.mv&&m.sim.spotsArmy(a)).map(a=>a.r+'.'+a.n).join();
  s.visible=[];s.detail=detail;s.close=close;s.has=D.assets&&m.sim?D.assets(S,G,m.sim):null;
  for(const c of G.land){
    const x=S.R[c.r],cap=S.N[x.owner].cap===c.r,t=s.region(c,x,cap,S);
    ground.push(x.owner,x.ctrl,x.fallout>S.day?1:0,Math.floor(x.dev*8),m.tint(c.r));
    hard.push(x.owner,x.ctrl,x.fallout>S.day?1:0,x.dev>.35?1:0);
    if(!visible(m,c,100))continue;
    all.push(c.r,t.sig,x.pop>=4?1:0,t.own||'');
    s.visible.push(t.land);
    if(detail&&(!low||close))s.visible.push(t.trees);
    if(detail||cap||x.seat||x.temple)s.visible.push(t.city);
    if(close&&D.ui.live){
      const key=D.districtKey(S,x,cap)+t.sig;
      if(t.dKey!==key){t.district=D.districtMesh(c,x,t,S,cap);t.dKey=key}
      s.visible.push(t.district);all.push(key);
    }
    if(t.base&&z>.5)s.visible.push(t.base);
  }
  return {ground:ground.join('|'),hard:hard.join('|'),names:S.N.map(n=>n.alive?n.name+n.cap:'').join(),all:all.join('|')+S.N.map(n=>n.alive?n.name:'').join(),rest,now:[m.lens,low].join()};
}
D.atlas=function(m){
  const s=m.scene||(m.scene=new D.Landscape(m.G)),g=m.bg,v=look(m,s);
  // A new world or another map view is painted at once. Seasons, borders and scars follow a few frames later, while the old ground stays up.
  if(!s.tex||s.now!==v.now||!D.ui.live){
    if(!s.tex||s.now!==v.now||s.key!==v.ground){for(const _ of plate(m,s,s.detail,s.close));s.key=v.ground}
    s.now=v.now;s.hard=v.hard;s.job=null;
  }else if(!s.job&&s.key!==v.ground){s.job=plate(m,s,s.detail,s.close);s.next=v.ground;s.hard=v.hard}
  s.all=v.all;s.rest=v.rest;s.names=v.names;
  ocean(m,g);
  const frame=render(m,s);
  g.setTransform(m.d,0,0,m.d,0,0);
  g.drawImage(frame,0,0,m.w,m.h);
  labels(m,g);
};
// Called with every frame: a few more strokes of the ground that comes next.
D.atlasWork=function(m){
  const s=m.scene;if(!s?.job)return;
  const t=performance.now();
  do if(s.job.next().done){s.job=null;s.key=s.next;m.dirty=true;return}
  while(performance.now()-t<2.5);
};
// Something may have changed. Is there anything new to see? Borders, capitals, seasons and heavy damage are painted between frames and
// shown as soon as they are ready. Healing scars, growing towns and resting armies can wait: they are looked at once a quarter, and
// whenever the map moves. A treaty signed at the other end of the world is no reason to draw everything again.
D.atlasNews=function(m){
  const s=m.scene;if(!s?.tex)return true;
  const v=look(m,s),q=Math.floor(m.S.day/90);
  if(v.now!==s.now)return true;
  if(!s.job&&(v.hard!==s.hard||v.ground!==s.key&&q!==s.scars)){s.job=plate(m,s,s.detail,s.close);s.next=v.ground;s.hard=v.hard;s.scars=s.quarter=q}
  // New ground is on its way and the map is drawn once when it is ready. Drawing it now as well would be the same work twice.
  if(s.job)return false;
  if(v.names!==s.names)return true;
  if(q===s.quarter)return false;
  s.quarter=q;return v.all!==s.all||v.rest!==s.rest;
};
})(globalThis.D);
