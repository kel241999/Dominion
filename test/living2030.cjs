// npm install --no-save @napi-rs/canvas
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas=()=>{const cv=createCanvas(393,760),get=cv.getContext.bind(cv);
 cv.getContext=(k,...a)=>k==='2d'?get(k,...a):null;
 return Object.assign(cv,{clientWidth:393,clientHeight:760,addEventListener(){}})
};
Object.assign(globalThis,{addEventListener(){},Path2D,window:globalThis,document:{querySelector:()=>({classList:{contains:()=>true}}),addEventListener(){},createElement:canvas,documentElement:{classList:{toggle(){}}}},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:393,innerHeight:760});
const code=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>\n')[1].split('D.ui.boot();')[0];
const warn=console.warn;
console.warn=(msg,...args)=>{if(msg!=='Using CPU terrain')warn(msg,...args)};
vm.runInThisContext(code,{filename:'index.html'});
D.applyDisplay();
const sim=D.newGame({seed:'orbital',me:0,shape:5}),bg=canvas(),fx=canvas(),m=new D.MapView(bg,fx);
assert.equal(sim.year(),2030);
m.size();m.set(sim);
// @napi-rs/canvas software path. Include the first frame and buffer refills.
// Usage: node test/living2030.cjs [baseline.html]
D.ui.live=true;D.ui.sim=sim;D.ui.vn=0;D.ui.map=m;
const capital=m.G.land[sim.S.N[0].cap];
const here={...m.c};
function frame(){
 m.frame(1/30,0);
 assert(D.display.terrain,'unexpected classic fallback');
}
function settle(){
 m.tt=-Infinity;m.dirty=true;frame();
 for(let n=0;n<500&&(m.dirty||m.scene.job);n++)frame();
 assert(!m.scene.job);
 assert(!m.scene.travel);
}
function sample(name,n,fn){
 const ms=[];
 for(let i=0;i<n;i++){
  const start=performance.now();fn(i);
  ms.push(performance.now()-start)
 }
 ms.sort((a,b)=>a-b);
 const stats=[ms[Math.floor(n*.5)],ms[Math.ceil(n*.95)-1],ms[n-1],ms.reduce((a,b)=>a+b)/n];
 console.log(name,'median, p95, max, mean ms:',stats.map(x=>x.toFixed(2)).join(' / '))
}
for(const [name,c] of [['world',here],['city',{x:capital.x,y:capital.y,z:4}]]){
 m.c={...c};m.lens=name==='world'?'pol':'sat';settle();
 for(let i=0;i<6;i++)frame();
 sample(name+' idle',60,frame);
 sample(name+' drag',72,i=>{
  m.tt=performance.now();m.pan(3,1);frame();
  if(i===1&&D.travel2030)assert(m.scene.travel);
 });
 settle();
 for(const mesh of m.scene.visible)assert(mesh.data.every(Number.isFinite))
}
if(D.travel2030){
 m.tt=performance.now();m.pan(2,1);frame();
 const a=m.scene.travel;
 assert(a);
 m.tt=performance.now();m.pan(3,1);frame();assert.equal(m.scene.travel,a);
 const [X,Y]=m.screen(capital.x,capital.y);
 assert.equal(D.atlasPick(m,X,Y),capital.r);
 m.angles(39,48);frame();assert(!m.scene.travel);
 m.lens='infra';settle();assert.equal(m.scene.tex.lens,'infra');
 m.news=2;frame();
 const save=JSON.stringify(sim.save());
 const g=fx.getContext('2d');
 D.display.reduced=true;g.clearRect(0,0,m.w,m.h);D.life2030(m,g,1);
 assert(!g.getImageData(0,0,m.w,m.h).data.some(Boolean));
 D.display.reduced=false;D.display.quality='Low';D.life2030(m,g,1);
 assert(!g.getImageData(0,0,m.w,m.h).data.some(Boolean));
 D.display.quality='Auto';D.life2030(m,g,1);
 assert(g.getImageData(0,0,m.w,m.h).data.some(Boolean));
 assert.equal(JSON.stringify(sim.save()),save);
 console.log('Pan reuse, picking, rotation, lens, accessibility and save isolation passed')
}
clearTimeout(m.asking);clearTimeout(m.settle)
