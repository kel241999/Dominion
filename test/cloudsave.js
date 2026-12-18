/* node test/cloudsave.js · account saves survive a page that closes mid-save, read old-format saves, and fall back to a backup */
const assert=require('node:assert/strict'),path=require('path');
const D=require('./eng')('new');
const docs=new Map();let failAfter=Infinity,writes=0;
const db={collection:p=>({get:async()=>({docs:[...docs].filter(([k])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(([,v])=>({data:()=>v}))})}),
 doc:p=>({get:async()=>({data:()=>docs.get(p)}),set:async v=>{if(++writes>failAfter)throw new Error('page closed');docs.set(p,JSON.parse(JSON.stringify(v)))},delete:async()=>{if(++writes>failAfter)throw new Error('page closed');docs.delete(p)}})};
globalThis.window={claude:{use:async k=>k==='db'?db:k==='user'?{id:async()=>'u1'}:null}};
const fresh=()=>{delete require.cache[require.resolve('../new/store')];require('../new/store');return D.store};
const base='data/users/u1';
const settle=()=>new Promise(r=>setTimeout(r,50));
(async()=>{
 const sim=D.newGame({seed:'cloud',me:0,shape:14});
 /* 1. an account save in the old format, as the previous version wrote it */
 let X=fresh();await X.init();await X.link();X.base=base;X.cloud=db;
 const p=await X.pack(JSON.stringify(sim.save())),z=90000,c=Math.ceil(p.length/z),at=1000;
 for(let i=0;i<c;i++)docs.set(base+'/3-'+i,{kind:'part',slot:'3',i,at,d:p.slice(i*z,i*z+z)});
 docs.set(base+'/3',{kind:'meta',slot:'3',parts:c,m:{at,day:sim.S.day,y0:2030,seed:sim.S.seed,nm:'Test'}});
 X=fresh();await X.init();await X.link();assert(X.meta['3']?.far);assert.equal((await X.load('3')).S.day,sim.S.day);
 /* 2. the new version saves in its own pieces, switches the label, then tidies the old ones */
 for(let i=0;i<40;i++){sim.step();sim.drain()}
 await X.put('3',sim,true);await settle();
 const meta=docs.get(base+'/3');assert(meta.key);assert(!docs.has(base+'/3-0'),'old pieces tidied');
 /* 3. the page closes after the first piece of the next save */
 for(let i=0;i<40;i++){sim.step();sim.drain()}
 writes=0;failAfter=1;await X.put('3',sim,true);await settle();failAfter=Infinity;
 assert.equal(docs.get(base+'/3').key,meta.key,'label still points at the last complete save');
 X=fresh();await X.init();await X.link();assert.equal((await X.load('3')).S.day,meta.m.day);
 /* 4. a damaged save in the old format falls back to a backup of the same campaign */
 const bp=await X.pack(JSON.stringify(sim.save())),bc=Math.ceil(bp.length/z),bat=2000;
 for(let i=0;i<bc;i++)docs.set(base+'/3-bk-'+i,{kind:'part',slot:'3',i,at:bat,key:'bk',d:bp.slice(i*z,i*z+z)});
 docs.set(base+'/3~b',{kind:'backup',slot:'3',parts:bc,key:'bk',m:{at:bat,day:sim.S.day,y0:2030,seed:sim.S.seed}});
 const label=docs.get(base+'/3');docs.set(base+'/'+'3-'+label.key+'-0',{...docs.get(base+'/3-'+label.key+'-0'),at:1});
 X=fresh();await X.init();await X.link();assert.equal((await X.load('3')).S.day,sim.S.day);
 console.log('Account saves: old format read, new pieces written, interrupted save harmless, backup fallback passed');
})().catch(e=>{console.error(e);process.exitCode=1});
