import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();'));

function device(user){
 const data=new Map(),events={};
 let x={console,crypto,fetch:noop,
 navigator:{userAgent:''},document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:(k,f)=>events[k]=f,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;
 vm.runInNewContext(script,x);
 const U=x.D.ui;
 U.open=f=>{U.sheet={f}};U.reSheet=noop;U.shut=noop;U.toast=noop;U.play=(s,k)=>{U.sim=s;U.slot=k};
 return {D:x.D,U,X:x.D.store,events};
}
const {D,U}=device('Odyssey');
D.audio.play=noop;
const s=U.sim=D.newGame({me:0,seed:'Aurora',mode:'lead',shape:-2}),G=s.G;
const line=D.iceLine(G);
assert(G.land.filter(c=>c.y<=line).length>=G.land.length*.18);
const mesh=new D.G3.MB();D.K3.glacier(mesh);assert(mesh.pack().n>0);
const paths=[];
const g=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),arc:(...a)=>paths.push(a)}, {get:(v,k)=>v[k]??noop});
const canvas={getContext:()=>g,setPointerCapture:noop,getBoundingClientRect:()=>({width:600,height:530,left:0,top:0})};
const test=script.replace('function globe(canvas,s){','D.testGlobe=globe;function globe(canvas,s){');
const box={console,crypto,document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},navigator:{userAgent:''},matchMedia:()=>({matches:false,addEventListener:noop}),addEventListener:noop,requestAnimationFrame:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:()=>null},Image:class{},setTimeout:noop};
box.window=box;vm.runInNewContext(test,box);
box.D.testGlobe(canvas,s);
const home=paths.find(p=>p[2]===9);assert(home);
let tap;box.D.ui.ACT.where=r=>tap=r;
const pt={clientX:home[0],clientY:home[1],pointerId:1};
canvas.onpointerdown(pt);canvas.onpointerup(pt);assert.equal(tap,s.me.cap);
const start=performance.now();
for(let i=0;i<60;i++){canvas.onpointerdown(pt);canvas.onpointermove({...pt,clientX:pt.clientX+12});canvas.onpointerup({...pt,clientX:pt.clientX+12})}
console.log('Projection, mock canvas ms per rotation',((performance.now()-start)/60).toFixed(2));
D.auroraMap({G,S:s.S,sim:s,c:{z:1},w:390,h:844,d:2,screen:()=>[150,300],floes:G.cells.slice(0,4)},g,1);
const side=(name,i)=>({name,col:D.NCOL[i][0],col2:D.NCOL[i][1],res:3,units:D.standArmy().map((u,j)=>({...u,i:j}))});
const b=new D.Battle({seed:'Ice',type:'field',terr:'tundra',sky:'snow',me:0,drill:true,sides:[side('Harbor',3),side('Ridge',0)]});
b.start();
const tank=b.mk('arm',0,155,550,{i:-1,x:0,h:1}),bot=b.mk('walker',0,195,580,{i:-1,x:0,h:1});
const v=b.spd(tank),w=b.spd(bot);b.t=33;assert(b.spd(tank)<v);assert.equal(b.spd(bot),w);
for(let i=0;i<300;i++)b.step(1/30);
console.log('Globe navigation, map overlay and Arctic battle passed');
