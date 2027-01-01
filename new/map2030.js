/* ==== map2030.js ==== The world map from close by (2030). Roads, borders, rivers and lakes are kept as distances instead of
   paint, so their edges stay sharp however far you zoom in, and the ground, fields and towns get their grain on the card.
   Three extra sheets go to the card:
   ink   red: roads, green: borders between countries, blue: rivers and lakes. Bright means close, 6 units away is black.
   kind  green: how deep a lake is, blue: borders between regions.
   town  red: paving under towns, green: fields, blue: snow.
   Without a card, or with one that can not run the new shader, the old sheet with painted lines is used (D.mapPlain). */
(function(D){'use strict';
const REACH=6,NEAR=4,PAD=80;
/* strokes from wide and dim to narrow and bright: how bright a dot is says how far the line is */
function* far(g,p,ch,reach,n){for(let i=0;i<n;i++){const v=Math.round((i+1)/n*255);g.strokeStyle=`rgb(${ch===0?v:0},${ch===1?v:0},${ch===2?v:0})`;g.lineWidth=Math.max(.35,2*reach*(1-(i+.5)/n));g.stroke(p);yield g.getImageData(0,0,1,1)}}
const ring=(k,f)=>{const p=new Path2D(),n=k.w.length,q=i=>{const a=i/n*Math.PI*2,w=k.w[(i+n)%n]*f,x=Math.cos(a)*k.rx*w,y=Math.sin(a)*k.ry*w;return[k.x+x*Math.cos(k.a)-y*Math.sin(k.a),k.y+x*Math.sin(k.a)+y*Math.cos(k.a)]};for(let i=0;i<n;i++){const a=q(i),b=q(i+1),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)p.moveTo(...m);const d=q(i+2),e=[(b[0]+d[0])/2,(b[1]+d[1])/2];p.quadraticCurveTo(b[0],b[1],e[0],e[1])}p.closePath();return p};
/* a sheet that starts black, or the same one again with some of its colors wiped */
function sheet(c,N,G,wipe){const k=N/(Math.max(G.W,G.H)+PAD*2);if(!c||c.width!==N){c=c||document.createElement('canvas');c.width=c.height=N;wipe='#000'}const g=c.getContext('2d',{alpha:false});g.setTransform(1,0,0,1,0,0);
  if(wipe){g.globalCompositeOperation=wipe==='#000'?'source-over':'multiply';g.fillStyle=wipe;g.fillRect(0,0,N,N)}g.setTransform(k,0,0,k,PAD*k,PAD*k);g.lineCap=g.lineJoin='round';g.globalCompositeOperation='lighten';return[c,g]}
// Snapshot infrastructure once. Painting a long path can span several
// simulation days, but its cache key and its geometry must agree.
function roadsOf(m,detail){
 const {S,G}=m,path=new Path2D(),way=[];
 if(detail||m.lens==='infra')for(const c of G.land)for(const e of G.adj[c.r]){
  if(e.sea||e.r<=c.r||S.R[c.r].inf+S.R[e.r].inf<3)continue;
  const b=G.land[e.r];way.push(c.r+'.'+e.r);path.moveTo(c.x,c.y);
  path.lineTo(.64*c.x+.36*b.x,.46*c.y+.54*b.y);path.lineTo(b.x,b.y)
 }
 return {path,key:way.join()}
}
function keys(m,roads){
 const low=D.display.quality==='Low'?'L':'H';
 return [low+roads.key,low+m.S.R.map(x=>x.owner).join(),low+m.G.seed+m.G.shape]
}
D.inkReady=(m,s,detail,quick)=>!D.mapPlain&&(!quick||
 !!s.ink&&keys(m,roadsOf(m,detail)).join('|')===s.ink.key);
D.inkMap=function*(m,s,o){
 const {S,G}=m,low=D.display.quality==='Low',old=s.ink||{k:[]};
 const roads=roadsOf(m,o.detail),K=keys(m,roads),key=K.join('|');
 let ink=old;
 if(old.key!==key){
  const N=low?1024:2048,n=low?7:12;
  const all=K[2]!==old.k[2]||old.c?.width!==N;
  const paintRoad=all||K[0]!==old.k[0],border=all||K[1]!==old.k[1];
  // Never wipe the sheet sampled by the current frame. A cancelled job can
  // be discarded at any yield without changing the active map.
  const [c,g]=sheet(null,N,G,'#000');
  if(!all){
   g.save();g.resetTransform();g.globalCompositeOperation='copy';g.drawImage(old.c,0,0);
   g.globalCompositeOperation='multiply';g.fillStyle=`rgb(${paintRoad?0:255},${border?0:255},255)`;
   g.fillRect(0,0,N,N);g.restore()
  }
  if(paintRoad)yield* far(g,roads.path,0,REACH,n);
  if(border)yield* far(g,o.national,1,REACH,n);
  if(all){
   const w=new Path2D();
   for(const v of m.riv)w.addPath(v.p);
   for(const q of G.land){const l=D.lakeOf(G,q);if(l)w.addPath(ring(l,.96))}
   yield* far(g,w,2,REACH,n);g.fillStyle='#0000ff';
   for(const q of G.land){const l=D.lakeOf(G,q);if(l)g.fill(ring(l,.96))}
   yield g.getImageData(0,0,1,1)
  }
  let c2=old.c2;
  if(border){
   const [b,h]=sheet(null,low?512:1024,G,'#000');c2=b;
   yield* far(h,o.regions,2,NEAR,6);
   for(const q of G.land){
    const l=D.lakeOf(G,q);if(!l)continue;
    for(let i=0;i<7;i++){
     h.fillStyle=`rgb(0,${Math.round(255*(i+1)/7)},0)`;h.fill(ring(l,.94-i*.12))
    }
   }
   yield h.getImageData(0,0,1,1)
  }
  ink={k:K,key,c,c2}
 }
  /* paving, fields and snow follow the season and the towns */
  const[c3,h]=sheet(s.spareTown2030,512,G,'#000');for(const q of G.land){const x=S.R[q.r],white=D.clamp((.15+o.cold*.4-q.temp)*1.5,0,1),f=q.terr==='farm'?.82:q.terr==='plains'?.38:0;h.fillStyle=h.strokeStyle=`rgb(0,${Math.round(255*f*(1-white))},${Math.round(255*white)})`;h.lineWidth=1.5;h.fill(m.p2[q.r]);h.stroke(m.p2[q.r]);
    if(o.detail){const d=Math.min(13,6+x.inf*.72);for(let i=0;i<4;i++){h.fillStyle=`rgb(${64*(i+1)-1},0,0)`;const e=d+1.6-i*1.1;h.fillRect(q.x-e,q.y-e,e*2,e*2)}}}
  s.spareTown2030=old.c3;return s.ink={...ink,c3}};
/* the sheet with its lines painted on, for when the card is gone and the processor has to draw */
D.flatSheet=function(t){const c=document.createElement('canvas');c.width=c.height=t.w;const g=c.getContext('2d',{alpha:false});g.drawImage(t.canvas,0,0);const o=t.lines;if(o){g.scale(t.scale,t.scale);g.translate(t.off,t.off);g.lineCap=g.lineJoin='round';const st=(p,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.stroke(p)};D.paintLakes(g,o.G);st(o.regions,'#1a241c4a',1.1);st(o.national,'#1727399c',4.2);st(o.national,'#fff5dc',2.7);for(const v of o.riv){st(v.p,'#1f4a5c',4);st(v.p,'#3f7f97',2.6)}st(o.roads,'#242e38be',3.4);st(o.roads,'#94a6ae',2)}return g.getImageData(0,0,t.w,t.w).data};
/* grain that repeats without a seam: red one size of lump, green three sizes together, blue and alpha how the sun falls on each. One look at it is cheaper for a phone than working it out dot by dot */
let made;function grain(){if(made)return made;const N=256,r=new D.Rng('grain'),A=new Uint8Array(N*N*4),lay=n=>{const L=Float32Array.from({length:n*n},()=>r.f()),k=N/n;return(x,y)=>{const u=x/k,v=y/k,i=Math.floor(u),j=Math.floor(v);let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const g=(p,q)=>L[(q%n)*n+p%n];return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b}},one=lay(64),f=[lay(32),lay(64),lay(128)];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4,all=(x,y)=>f[0](x,y)*.55+f[1](x,y)*.29+f[2](x,y)*.16,u=one(x,y),v=all(x,y),sun=k=>D.clamp(127.5+k*382,0,255);A[o]=u*255;A[o+1]=v*255;A[o+2]=sun(all(x+1.6,y+1.04)-v);A[o+3]=sun(one(x+.88,y+.6)-u)}return made=A}
/* A phone that can not keep up gets a coarser picture while the map moves, and the full one as soon as it rests */
let at=0,late=0,step=0,tried=0;
D.mapPace=(m,moving)=>{const t=performance.now(),dt=t-at;at=t;if(moving&&dt<1200){late=dt>30?late+1:Math.max(0,late-1);if(late>4&&step<2){step++;late=0;tried=t}else if(step&&t-tried>25e3){step--;late=0;tried=t}}if(!moving||!step)return 1;clearTimeout(m.settle);m.settle=setTimeout(()=>{m.dirty=true},260);return step===1?.72:.55};
/* the card's side: the sheets are sent when they change */
D.mapInk=function(gl,uniform){const P=(k,v)=>{gl.texParameteri(gl.TEXTURE_2D,k,v)},opt=uniform('opt'),tex=i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);return t},T=[1,2,3].map(i=>{const t=tex(i);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));P(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);P(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);P(gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t}),sent=['','',''];
  tex(4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,grain());P(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);['ink','kind','town','grain'].forEach((n,i)=>gl.uniform1i(uniform(n),i+1));gl.activeTexture(gl.TEXTURE0);
  // Publish exactly once at draw time, without yielding between layers.
  function send(i,c){
   if(!c||sent[i]===c)return;
   gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);
   P(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
   gl.generateMipmap(gl.TEXTURE_2D);sent[i]=c;gl.activeTexture(gl.TEXTURE0)
  }
  return t=>{const k=t.ink;if(k){send(0,k.c);send(1,k.c2);send(2,k.c3)}
    gl.uniform4f(opt,k?1:0,t.lens==='pol'?1:t.lens==='sat'?.6:t.lens==='infra'?.4:.15,t.lens==='infra'?1:0,D.display.quality==='Low'?0:1)}};
})(globalThis.D=globalThis.D||{});
