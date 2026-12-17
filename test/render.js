// npm install --no-save @napi-rs/canvas
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas=()=>Object.assign(createCanvas(393,760),{clientWidth:393,clientHeight:760,addEventListener(){}});
Object.assign(globalThis,{addEventListener(){},Path2D,window:globalThis,document:{querySelector:()=>({classList:{contains:()=>true}}),addEventListener(){},createElement:canvas,documentElement:{classList:{toggle(){}}}},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:393,innerHeight:760});
const code=fs.readFileSync('index.html','utf8').split('<script>\n')[1].split('D.ui.boot();')[0];
vm.runInThisContext(code,{filename:'index.html'});
D.applyDisplay();
const sim=D.newGame({seed:'orbital',me:0,shape:5}),bg=canvas(),fx=canvas(),m=new D.MapView(bg,fx);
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
D.display.reduced=false;
for(const [type,kit] of Object.entries(D.trials)){
 const sides=[0,1].map(s=>({kit,units:D.formations.concat(D.UK).map((t,i)=>({i:i+s*30,t,h:1,x:10})),res:3,tech:2,mor:1,ready:1}));
 const b=new D.Battle({type:'field',me:-1,terr:'plains',sky:'clear',seed:'sky'+type,sides});
 b.start();
 const cv=canvas(),v=Object.assign(Object.create(D.BattleView.prototype),{b,cv,g:cv.getContext('2d'),d:1,s:.75,h:760,w:393,ox:1,oy:40,fx:[],t:0,col:[['#67cde3','#123364'],['#f59267','#9a3638']],hint(){},say(){}});
 v.paint();
 for(let i=0;i<14000&&b.phase==='fight';i++){
   b.step(1/30);
   if(i<600){v.events();v.t=b.t;v.fx=v.fx.filter(f=>(f.t+=1/30)<f.T);if(i%90===0)v.draw();if(i===450)output(type,cv)}
   else b.drain();
 }
 assert(b.out?.report&&!JSON.stringify(b.out.report).includes('NaN'));
 console.log(type,b.out.why,b.out.report.join(' · '));
}
const s=D.newGame({seed:'a',me:0,sb:{gov:['pres']}});D.ui.sim=s;D.ui.vn=0;s.me.camp=1;
assert(D.ui.PN.gov_elect().includes('Join debate'));
for(const key of ['gov_summits','gov_bench','mil_armory','mil_staff','mil_branches','mil_intel']){
 const view=D.ui.PN[key]();assert(view&&!/undefined|NaN/.test(view.replace(/data:image[^"]+/g,"")),key);
}
assert(D.ui.PN.mil_lab().includes('Advanced programs'));
D.ui.open=f=>{const html=f().b;assert(!/undefined|NaN/.test(html));};
D.ui.ACT.studio();D.ui.panel=()=>{};D.ui.hud=()=>{};D.ui.events=()=>{};
D.ui.ACT.respond(['0','0']);assert.equal(s.me.forum.rounds.length,1);
console.log('Debate and research panels passed');
const kingdom=D.Realm.create(1600,'crown'),cv=canvas();
cv.height=360;D.paintCourt(kingdom,cv,0,1,false);output('court',cv);
kingdom.s.battle={a:0,b:2,won:true,nm:'Three Bridges',sea:false};
D.paintCourt(kingdom,cv,0,1.3,true);output('siege',cv);
D.ui.map=m;D.ui.ACT.lens();
D.ui.menu();assert(D.ui.graphics().includes('volume'));
D.ui.ACT.display(['quality','Low']);assert.equal(D.display.quality,'Low');
const prior=D.revive(JSON.stringify(s.save()));assert.equal(prior.me.forum.rounds.length,1);
