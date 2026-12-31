import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},g2=new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='measureText'?()=>({width:40}):/create.*Gradient/.test(String(k))?()=>({addColorStop:noop}):t[k]??noop,set:(t,k,v)=>{t[k]=v;return true}});
const el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>g2,toDataURL:()=>'data:,',style:{},dataset:{},querySelector:()=>el};
const load=path=>{const source=fs.readFileSync(new URL(path,import.meta.url),'utf8'),data=new Map();const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>({...el}),addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);return{D:x.D,source}};
const {D,source}=load('../index.html'),K=D.K3,U=D.ui;D.audio.play=noop;
const tris=f=>{const b=new D.G3.MB();f(b);assert(b.i.length>0,'empty mesh');for(const v of b.v)for(let i=0;i<7;i++)assert(Number.isFinite(v[i]),'bad vertex');return b.i.length/3};
for(const gov of ['pres','parl']){
const s=U.sim=D.newGame({seed:'Career',me:0,mode:'lead',shape:6,sb:{gov:[gov]}}),n=s.me,m=s.S.me;
U.vn=0;m.pc=100;n.ec.tre=100;
console.log(n.gov,n.tid,n.nomination,Object.keys(n.blocs));
const list=s.caucusList(n);
const get=k=>list.find(q=>q.kind===k);
const rich=get('wealth'),sen=get('senate'),rep=get('lower');
assert(s.caucusAct('work','pact'));assert(!s.caucusAct('work','pact'));
assert(s.caucusAct(rich.id,'endorse'));assert(s.caucusAct(rich.id,'boost'));assert(s.caucusAct(rich.id,'run'));
assert.equal(n.parties[m.party].ld,rich.x.nm);
assert(s.caucusAct(rep.id,'no'));assert(s.caucusAct(sen.id,'no'));
const b=s.mkBill(n,'tax',n.laws.tax.l>0?0:1,m.party,true);
for(const p of n.parties)b.deals[p.i]=100;
s.vote(n,b);assert.equal(b.seats.filter(v=>v.p===rep.party)[rep.slot].v,-1);
assert.equal(b.sen.v.find(v=>v.id===sen.x.id).v,-1);
assert(!sen.o.deal&&!rep.o.deal);
U.open=f=>assert.match(f().b,/Billionaires/);U.ACT.politics();
s.speakerRace(n,list);assert(n.caucus.result);
const copy=D.revive(JSON.stringify(s.save()));assert.equal(copy.me.caucus.result,n.caucus.result);
console.log(n.caucus.result)
}
const s=U.sim=D.newGame({seed:'Monthly',me:0,mode:'lead',shape:6,sb:{gov:['parl']}});
for(let i=0;i<125;i++){s.step();s.drain()}
assert(s.me.caucus.result);assert(s.S.pulse.posts.some(x=>x.kind==='official'));
assert.match(U.PN.gov_chamber(),/Political careers/);
console.log('Monthly Pulse posts and Speaker election passed');
