// Projected with the ocean texture, below shipping lanes and province names.
(function(D){
'use strict';
const C=D.clamp;
D.packIce=function(sheet,G){
 const K=.5,cv=document.createElement('canvas');cv.width=Math.round((G.W+560)*K);cv.height=Math.round((D.iceLine(G)+420)*K);const g=cv.getContext('2d');g.scale(K,K);g.translate(280,280);
 const north=D.iceLine(G),r=new D.Rng('floes/'+G.seed),noise=D.noise('shelf/'+G.seed);
 g.save();
 const base=g.createLinearGradient(0,-70,0,north+20);
 base.addColorStop(0,'#dbfaff00');base.addColorStop(.30,'#e0fdffdb');base.addColorStop(.47,'#69cbec72');base.addColorStop(1,'#397ee000');
 g.fillStyle=base;g.fillRect(-250,-70,G.W+500,north+95);
 for(const c of G.cells){
  if(c.land||!c.poly?.length||c.y>north+70)continue;
  const cover=C(1-c.y/(north+1)+noise.n2(c.x*.006,c.y*.008)*.55,0,1);
  if(cover<.08)continue;
  const shelf=c.y<north*(.51+.23*Math.sin(c.x*.012))&&cover>.42;
  const f=shelf?1:r.r(.20,.75)*(.7+.42*cover);
  const p=c.poly.map(([x,y])=>{
   const a=shelf?.985:f*(.86+.22*noise.n2(x*.08,y*.08));
   return [c.x+(x-c.x)*a,c.y+(y-c.y)*a]
  });
  function fill(dx,dy,col){
   g.beginPath();for(const [x,y] of p)g.lineTo(x+dx,y+dy);
   g.closePath();g.fillStyle=col;g.fill()
  }
  for(let i=0;i<(shelf?0:11);i++){
   const v=r.pick(p),b=r.r(1.12,1.53),x=c.x+(v[0]-c.x)*b,y=c.y+(v[1]-c.y)*b;
   const k=r.r(.8,3.3);g.fillStyle='#b6e9efac';g.beginPath();g.moveTo(x-k,y);g.lineTo(x,y-k*.6);g.lineTo(x+k,y);g.lineTo(x+k*.6,y+k*.73);g.fill()
  }
  g.globalAlpha=shelf?.97:.35+.62*cover;
  fill(2,6,'#063254a8');fill(0,3,'#4fb0cb');
  const tint=g.createLinearGradient(c.x-14,c.y-27,c.x+12,c.y+30);
  tint.addColorStop(0,'#ffffff');tint.addColorStop(.64,'#bce7f6');tint.addColorStop(1,'#7bbbdc');
  fill(0,0,tint);g.strokeStyle='#f1ffff';g.lineWidth=.95;g.stroke();
  g.save();g.clip();
  for(let j=0;j<4;j++){
   let [x,y]=r.pick(p);g.beginPath();g.moveTo(x,y);
   for(let l=0;l<4;l++){x+=(c.x-x)*.25+r.r(-4,4);y+=(c.y-y)*.25+r.r(-4,4);g.lineTo(x,y)}
   g.strokeStyle='#478bb578';g.lineWidth=r.r(.5,1.6);g.stroke()
  }
  g.restore()
 }
 g.restore();
 g.globalCompositeOperation='destination-in';for(const[x0,y0,x1,y1]of[[-30,0,G.W+30,0],[0,-20,0,D.iceLine(G)+140]]){const k=g.createLinearGradient(x0,y0,x1,y1),v=y1!==y0;k.addColorStop(0,'#0000');k.addColorStop(v?.38:.16,'#000');k.addColorStop(v?1:.84,'#000');if(!v)k.addColorStop(1,'#0000');g.fillStyle=k;g.fillRect(-280,-280,G.W+560,D.iceLine(G)+420)}
 sheet.drawImage(cv,-280,-280,G.W+560,D.iceLine(G)+420)
};
D.snowfield=function(g,G){
 const north=D.iceLine(G),rng=new D.Rng('drift'+G.seed);
 g.save();
 const frost=g.createLinearGradient(0,0,0,north+50);
 frost.addColorStop(0,'#f6ffffea');frost.addColorStop(.72,'#c8e9f099');frost.addColorStop(1,'#f7ffff00');
 for(const c of G.land){
  if(c.y>north+38)continue;
  g.save();g.beginPath();for(const p of c.poly)g.lineTo(...p);g.closePath();g.clip();
  g.fillStyle=frost;g.fill();g.globalAlpha=C((north+40-c.y)/140,0,.67);
  for(let i=0;i<14;i++){
   const x=c.x+rng.r(-48,48),y=c.y+rng.r(-45,45);
   g.beginPath();g.moveTo(x-22,y+7);g.quadraticCurveTo(x,y-6,x+19,y-5);
   g.strokeStyle=i%3?'#ffffff61':'#6c9bba44';g.lineWidth=rng.r(.6,2);g.stroke()
  }
  g.restore()
 }
 g.restore()
}
})(globalThis.D);
