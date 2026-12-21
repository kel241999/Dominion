const assert=require('node:assert/strict'),fs=require('fs')
const D={Sim:class{},clamp:(x,a,b)=>Math.max(a,Math.min(b,x))};globalThis.D=D
require('../new/maritime.js')
const s=new D.Sim(),w={A:[0],B:[1],world:true}
s.S={N:[0,1,2].map(i=>({i,alive:true,ec:{sat:{f:1}}})),day:10,wars:[w]}
Object.assign(s,{n:i=>s.S.N[i],fleetPower:n=>n.i?100:0,coastal:()=>true,neigh:()=>[],warsOf:i=>s.S.wars.filter(v=>v.A.includes(i)||v.B.includes(i))})
assert(Math.abs(s.shipping()(0,2)-.68)<1e-6)
assert.equal(s.shipping()(1,2),1)
w.sea=.42;w.seaDay=10
assert(s.shipping()(0,2)>.8)
s.neigh=()=>[2];assert.equal(s.shipping()(0,2),1)
s.neigh=()=>[];w.civil=true;assert.equal(s.shipping()(0,2),1)
s.S.wars=[];assert.equal(s.shipping()(0,2),1)
const src=fs.readFileSync('new/battle.js','utf8')
const b=Function('return ({cell(){return 3},'+src.match(/  ok\(x,y,k\).*$/m)[0]+','+src.match(/  wt\(v,k\).*$/m)[0]+'})')()
assert(b.ok(1,1,'foot'));assert(!b.ok(1,1,'trk'));assert(b.wt(3,'foot')>b.wt(5,'foot'));assert.equal(b.wt(3,'swim'),1)
console.log('Shipping and crossing checks passed')

