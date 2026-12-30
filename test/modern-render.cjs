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
// Wall-clock milliseconds. No browser compositing, refresh rate or WebGL.
console.log('CPU canvas 393x760 · median / p95 ms');
function bench(name,n,fn){let a=[];for(let i=0;i<n+3;i++){let st=performance.now();fn(i);if(i>=3)a.push(performance.now()-st)}a.sort((a,b)=>a-b);console.log(name,a[Math.floor(n*.5)].toFixed(2),a[Math.floor(n*.95)].toFixed(2))}
D.ui.live=true;D.ui.sim=sim;D.ui.vn=0;m.frame(.03,0);assert(D.display.terrain);bench('maps',22,i=>{m.tt=performance.now();m.c.x+=1;m.dirty=true;m.frame(.03,0)});bench('overlay',90,i=>m.frame(.03,0));
const type='combined',kit=Object.values(D.trials)[0];
 const sides=[0,1].map(s=>({kit,units:D.formations.concat(D.UK).map((t,i)=>({i:i+s*30,t,h:1,x:10})),res:3,tech:2,mor:1,ready:1}));
 const b=new D.Battle({type:'field',me:-1,terr:'plains',sky:'clear',seed:'sky'+type,sides});
 b.start();
 const cv=canvas(),v=Object.assign(Object.create(Object.getPrototypeOf(D.BattleView.prototype)),{b,cv,g:cv.getContext('2d'),d:1,s:.75,h:760,w:393,ox:1,oy:40,fx:[],t:0,col:[['#67cde3','#123364'],['#f59267','#9a3638']],hint(){},say(){}});
 v.paint();
bench('fight',400,()=>{b.step(1/30);b.drain()});bench('draw',55,()=>v.draw());if(D.ui.PN.news_pulse){D.ui.sim=sim;D.ui.vn=0;bench('feed',20,()=>D.ui.PN.news_pulse())}
