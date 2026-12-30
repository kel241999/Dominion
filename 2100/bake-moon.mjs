// Run from 2100 with @napi-rs/canvas installed, then rebuild the page.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
const {createCanvas:texture}=createRequire(import.meta.url)('@napi-rs/canvas');
const ctx={};vm.runInNewContext(fs.readFileSync('../new/core.js','utf8'),ctx);
const D=ctx.D,C=D.clamp;
const sites=JSON.parse(fs.readFileSync('cosmos.js','utf8').split('const sites=')[1].split(';')[0].replaceAll("'",'"'));
let moon;
// Seeded relief. Crater walls and basins are baked once, then lit by the surface normal.
function lunar(){
 if(moon)return moon;
 const N=880,r=new D.Rng('meridian/selene'),c=texture(N,N),g=c.getContext('2d');
 const h=new Float32Array(N*N),image=g.createImageData(N,N),p=image.data;
 for(let step=128;step>=2;step/=2){
  const stride=Math.ceil(N/step)+2,v=Float32Array.from({length:stride*stride},()=>r.r(-1,1));
  for(let y=0;y<N;y++){
   const fy=y%step/step,off=Math.floor(y/step)*stride;
   for(let x=0;x<N;x++){
    const i=off+Math.floor(x/step),fx=x%step/step;
    h[y*N+x]+=((v[i]*(1-fx)+v[i+1]*fx)*(1-fy)+(v[i+stride]*(1-fx)+v[i+stride+1]*fx)*fy)*step**.65*.55
   }
  }
 }
 function crater(x,y,radius){
  const d=radius*1.42;
  for(let j=Math.max(0,Math.floor(y-d));j<=Math.min(N-1,y+d);j++)
   for(let i=Math.max(0,Math.floor(x-d));i<=Math.min(N-1,x+d);i++){
    const a=Math.sqrt((x-i)**2+(y-j)**2)/radius;
    if(a>1.42)continue;
    const rim=Math.max(0,1-Math.abs(1-a)*4),peak=Math.max(0,1-a*4);
    h[j*N+i]+=radius*(rim*.14-.24*Math.min(1,Math.max(0,(1-a)*3))+peak*.12)
   }
 }
 for(let i=0;i<1950;i++)crater(r.r(0,N),r.r(0,N),1.5+r.f()**9*19);
 for(const [,x,y,d] of sites)crater((x-110)*N/500,(y-60)*N/500,d*N/500);
 for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
  const u=2*x/N-1,v=2*y/N-1,q=1-u*u-v*v;if(q<0)continue;
  const i=y*N+x,z=Math.sqrt(q),a=h[i-1]-h[i+1],b=h[i-N]-h[i+N];
  const light=C((.82*z-.39*u-.33*v)*.88-.175*a-.12*b,.035,1.14);
  const mare=Math.max(0,1-Math.hypot((u-.31)*2.1,(v+.36)*2.45)+h[i]*.042);
  const rock=C(159+h[i]*4.5+r.r(-12,12),79,225),t=rock*light*(1-.53*mare);
  p[4*i]=t+9;p[4*i+1]=t*1.04+15;p[4*i+2]=t*1.07+26;p[4*i+3]=255
 }
 g.putImageData(image,0,0);return moon=c
}
fs.writeFileSync('selene.webp',lunar().toBuffer('image/webp',88));
