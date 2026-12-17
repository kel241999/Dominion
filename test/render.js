// npm install --no-save @napi-rs/canvas
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas=()=>Object.assign(createCanvas(393,760),{clientWidth:393,clientHeight:760,addEventListener(){}});
Object.assign(globalThis,{addEventListener(){},Path2D,window:globalThis,document:{querySelector:()=>({classList:{contains:()=>true}}),addEventListener(){},createElement:canvas,documentElement:{classList:{toggle(){}}}},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:393,innerHeight:760});
const code=fs.readFileSync('index.html','utf8').split('<script>\n')[1].split('D.ui.boot();')[0];
vm.runInThisContext(code,{filename:'index.html'});
D.applyDisplay();
const sim=D.newGame({seed:'orbital',me:0}),bg=canvas(),fx=canvas(),m=new D.MapView(bg,fx);
assert.equal(sim.year(),2030);
m.size();m.set(sim);
fs.mkdirSync('shots',{recursive:true});
function output(name,c){fs.writeFileSync('shots/'+name+'.png',c.toBuffer('image/png'))}
for(const lens of ['pol','sat','mil','rel','eco','infra','pop','joy','res']){
 m.lens=lens;m.dirty=true;m.frame(.04,0);
 bg.getContext('2d').resetTransform();bg.getContext('2d').drawImage(fx,0,0);output(lens,bg);
 m.nation(0);m.frame(.5,0);
}
D.display.reduced=true;D.display.quality='Low';D.applyDisplay();m.dirty=true;m.frame(.03,0);
console.log('Rendered all lenses');
