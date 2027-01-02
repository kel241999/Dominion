// The mission screens' own rules: earned stars, the outline of the deployment zone, what quick battle builds, and the reasons for a missed star.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{setProperty:noop},dataset:{},querySelector:()=>el,querySelectorAll:()=>[]};
const source=fs.readFileSync(process.argv[2]||new URL('../index.html',import.meta.url),'utf8'),data=new Map();
if(!source.includes('==== missionview2030.js ====')){console.log('The page has no mission screens yet. Build it first');process.exit(0)}
const x={console,crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,setInterval:noop,clearTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},Image:class{},devicePixelRatio:2};
vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),x);const D=x.D,U=D.ui,L=D.missionLog;D.audio.play=noop;
const same=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);
/* ---------- stars ---------- */
{const q=L.read();assert.equal(L.total(q),0);same(L.add(q,'roof',1,[true,false,true]),[0,2]);same(L.of(q,'roof',1),[true,false,true]);same(L.add(q,'roof',1,[true,true,false]),[1],'only the new one counts as new');assert.equal(L.count(q,'roof',1),3,'an earned star stays');assert.equal(L.count(q,'roof',0),0);same(L.add(q,'roof',1,[false,false,false]),[]);assert.equal(L.total(q),3);
 const r=L.read(JSON.parse(JSON.stringify(q)));assert.equal(L.total(r),3,'survives the store');for(const bad of[null,7,'x',{best:{nowhere:[7,7,7],roof:'x',line:[99,-1,null]},lvl:9}])assert(L.total(L.read(bad))<=6&&L.read(bad).lvl===0,'damaged records are harmless')}
/* ---------- where units may go: inside the outline the rules agree, outside they do not ---------- */
const inside=(Z,x,y)=>{let n=0;for(const l of Z.fill)for(let i=0,j=l.length-1;i<l.length;j=i++){const[a,b]=l[i],[c,d]=l[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)n++}return n%2===1};
let n=0;for(const k of D.MISSION_ORDER)for(const lvl of[0,2]){const b=new D.Battle(D.missionConfig(k,lvl,'z'+k+lvl)),Z=U.msZone(b);if(b.ms.air){assert.equal(Z,null,'a jump has no zone');continue}assert(Z.fill.length>0&&Z.edge.length>0,k+' has no outline');let off=0,all=0;for(let y=25;y<800;y+=17)for(let q=20;q<505;q+=19){all++;if(inside(Z,q,y)!==!!b.zone(q,y))off++}assert(off/all<.012,k+' outline is off in '+off+' of '+all);for(const l of Z.fill)for(const p of l)assert(Number.isFinite(p[0]+p[1]));n++}
/* ---------- quick battle on the shore, and under a chosen sky ---------- */
const army={inf:3,arm:1,med:1};for(const[ty,s]of[['sea0',0],['sea1',1]]){U.qk={ty,terr:'plains',d:1,a:army,seed:'quick'+ty,sky:'night',sea:{town:true,dd:2,gb:1}};const B=D.Battle,b=U.qBattle();assert.equal(D.Battle,B,'the battle class is put back');assert.equal(b.sea.s,s);assert.equal(b.sea.town,true);assert.equal(b.sea.dd[s],2);assert.equal(b.sky,'night');assert(D.BT[ty].n&&!Object.keys(D.BT).includes(ty));const Z=U.msZone(b);assert(Z.edge[0].length>12,'the shore is a curve');if(!s){const G=U.msZone(b,'gunboat');assert(G!==Z,'ships have waters of their own')}}
U.qk={ty:'field',terr:'plains',d:1,a:army,seed:'plain'};{const a=U.qBattle(),b=(U.qk.sky='fog',U.qBattle());assert.equal(b.sky,'fog');assert.equal(a.houses.length,b.houses.length,'the sky changes nothing else')}
/* ---------- why a star was missed ---------- */
for(const k of D.MISSION_ORDER){const b=new D.Battle(D.missionConfig(k,1,'w'+k));b.start();b.finish(0,'Test');const S=D.missionStars(b);for(let i=0;i<3;i++){const t=D.missionWhy(b,i,S);assert(t&&!/undefined|NaN/.test(t),k+' '+t)}for(let i=0;i<3;i++){const t=D.missionWhy(b,i,[true,false,false]);assert(!/undefined|NaN/.test(t),k+' '+t)}assert.equal(D.missionWhy(b,1,[false,false,false]),'Only counts when the mission is won')}
assert.equal(new Set(D.MISSION_ORDER).size,D.MISSION_ORDER.length);console.log(n+' outlines, star records, shore battles and star reasons passed');
// Replacing a forward base must move its reinforcement area even at the same count.
{
 const b=U.qBattle(),base=x=>({k:'base',s:0,hp:100,a:{x,y:100}});
 b.works.push(base(100));
 const first=U.msZone(b);
 assert(inside(first,100,100));
 b.works.pop();b.works.push(base(420));
 const second=U.msZone(b);
 assert(!inside(second,100,100)&&inside(second,420,100));
 assert.equal(U.msZone(b),second);
}
