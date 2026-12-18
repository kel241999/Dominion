/* ==== orbit.js ====  Cached topography and display preferences. */
(function(D){
'use strict';
const pref=D.display={quality:'Auto',terrain:true,combat3d:true,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,cinema:true,volume:50};
try{const o=JSON.parse(localStorage.getItem('dominion.display')||'{}');
  if(['Auto','High','Low'].includes(o.quality))pref.quality=o.quality;
  for(const k of ['reduced','cinema','terrain','combat3d'])if(typeof o[k]==='boolean')pref[k]=o[k];
  if(Number.isFinite(o.volume))pref.volume=D.clamp(o.volume,0,100);
}catch{}
D.applyDisplay=()=>{
  D.res.q=Math.min(devicePixelRatio||1,{Auto:2,Low:1,High:2.5}[pref.quality]);
  document.documentElement.classList.toggle('still',pref.reduced);
  D.audio.volume(pref.volume);
  try{localStorage.setItem('dominion.display',JSON.stringify(pref))}catch{}
};
// Tile is mirrored to avoid seams. Relief is fixed to world coordinates across zoom levels.
let relief;
function texture(){
  if(relief)return relief;
  const w=256,c=document.createElement('canvas');c.width=c.height=w*2;
  const g=c.getContext('2d'),im=g.createImageData(w,w),n=D.noise('andes'),r=new D.Rng('grain');
  const row=new Float32Array(w);
  for(let y=0;y<w;y++){
    let prev=0;
    for(let x=0;x<w;x++){
      const a=Math.abs(n.fbm(x/47,y/47,6)),z=123+(a-prev*.62-row[x]*.38)*1100+r.r(-26,26);
      prev=row[x]=a;
      im.data.set([z,z,z,255],4*(x+y*w));
    }
  }
  g.putImageData(im,0,0);g.translate(w*2,0);g.scale(-1,1);g.drawImage(c,0,0,w,w,0,0,w,w);
  g.setTransform(1,0,0,-1,0,w*2);g.drawImage(c,0,0,w*2,w,0,0,w*2,w);
  return relief=c;
}
D.relief=texture;
const biome={forest:'#194a3c',plains:'#64784b',farm:'#8f9056',hills:'#76694d',desert:'#c69d69',mount:'#8c8381',marsh:'#2a6962',tundra:'#acbabc'};
D.orbit=function(m,g,k){
  const {S,G,lens}=m,detail=k>1.48||lens==='infra',natural=lens==='sat';
  g.save();
  if(!m.continent){m.continent=new Path2D();for(const p of m.p2)m.continent.addPath(p)}
  g.clip(m.continent);
  if(natural||lens==='pol'){
    g.globalAlpha=natural?.94:.34;
    G.land.forEach((c,i)=>{g.fillStyle=biome[c.terr];g.fill(m.p2[i])});
  }
  if(pref.quality!=='Low'){
    g.globalCompositeOperation='overlay';g.globalAlpha=natural?.94:lens==='pol'?.68:.25;
    g.fillStyle=g.createPattern(texture(),'repeat');g.fillRect(-100,-100,G.W+200,G.H+200);
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  if(detail){
    const roads=new Path2D();
    for(const x of S.R)for(const e of G.adj[x.id]){
      if(e.sea||e.r<=x.id||x.inf+S.R[e.r].inf<3)continue;
      const a=G.land[x.id],b=G.land[e.r];
      roads.moveTo(a.x,a.y);roads.lineTo(.64*a.x+.36*b.x,.46*a.y+.54*b.y);roads.lineTo(b.x,b.y);
    }
    g.strokeStyle='#091e32ab';g.lineWidth=3;g.stroke(roads);
    g.strokeStyle=lens==='infra'?'#e6ffe5':'#f7d894aa';g.lineWidth=1.1;g.stroke(roads);
  }
  g.restore();
};
D.metro=function(g,X,Y,x,c,k,cap,color,lens){
  const detail=k>1.55||lens==='infra';
  if(!detail&&!cap&&x.pop<3)return;
  g.save();g.translate(X,Y);
  if(detail){
    const s=Math.min(1.55,.44*k+.25);g.scale(s,s);
    g.rotate(.25*(x.id%5));
    for(let i=0;i<Math.min(34,5+x.pop*3);i++){
      const a=Math.cos(i*2.4)*Math.sqrt(i)*2,b=Math.sin(i*2.4)*Math.sqrt(i)*1.5;
      g.fillStyle='#0d2132a6';g.fillRect(a,b,2,3);
      g.fillStyle=i%3?'#c0ccce':'#fff0bd';g.fillRect(a-.6,b-1,1.6,2.5);
    }
    if(x.fac>=1){g.fillStyle='#353f4d';g.fillRect(6,-9,8,6);g.fillStyle='#e2be84';for(let i=0;i<3;i++)g.fillRect(7+i*2.4,-8,1.4,4)}
    if(x.res==='port'||c.coast&&x.inf>=4){g.fillStyle='#93efff';g.fillRect(-12,5,9,1.5);for(let i=0;i<3;i++)g.fillRect(-12+i*3,5,1.5,5)}
    if(x.fort>=1){g.strokeStyle='#e2ffce';g.lineWidth=1;g.strokeRect(7,6,7,5);g.fillStyle='#0b2634';g.fillRect(7.5,6.5,6,4);g.fillStyle='#ffdaa4';g.fillRect(8,8,5,1)}
  }
  g.restore();
  if(detail&&(x.seat||x.temple)){D.siteMarker(g,x,X,Y,k);return}
  if(cap||!detail){
    g.beginPath();g.arc(X,Y,cap?4:1.7,0,Math.PI*2);g.fillStyle='#ffecbb';g.fill();
    g.lineWidth=1.5;g.strokeStyle='#082031';g.stroke();
    if(cap){g.beginPath();g.arc(X,Y,7,0,Math.PI*2);g.strokeStyle='#fff4d4';g.stroke()}
  }
};
D.twilight=(m,g)=>{
  if(D.display.reduced||!['pol','sat'].includes(m.lens))return;
  const h=m.h,w=m.w,x=(Math.sin(m.t/24-1.45)*.9+.5)*w;
  const gr=g.createLinearGradient(x-w*.4,0,x+w*.4,h*.18);
  gr.addColorStop(0,'#04102c87');gr.addColorStop(1,'#04102c00');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(const c of m.G.land){
    const [X,Y]=m.screen(c.x,c.y);
    if(X>x||X<0||X>w||Y<0||Y>h)continue;
    g.globalAlpha=D.clamp((x-X)/100,0,1);g.fillStyle='#ffdc90';
    for(let i=0;i<Math.min(m.S.R[c.r].pop*2,12);i++)g.fillRect(X+Math.sin(i*4)*i,Y+Math.cos(i*3)*i*.6,1.5,1.5);
  }
  g.globalAlpha=1;
};
})(globalThis.D);
