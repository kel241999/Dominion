import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from './server.mjs';
const records=new Map(),env={BUCKET:{
 put:async (key,body,options)=>records.set(key,{key,body,uploaded:new Date(),...options}),
 get:async k=>records.get(k),delete:async k=>records.delete(k),
 list:async ({prefix})=>({objects:[...records.values()].filter(x=>x.key.startsWith(prefix))})
}};
const call=(user,url='/campaigns',opts={})=>worker.fetch(new Request('https://example.test'+url,{
 ...opts,headers:{...opts.headers,...user?{'oai-authenticated-user-id':user}:{}}
}),env);
assert.equal((await call(null)).status,401);
assert.equal((await call('a','/campaigns',{method:'POST',body:'r'})).status,403);
const noop=()=>{},el={addEventListener:noop,classList:{add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
const source=fs.readFileSync(fs.existsSync('game.html')?'game.html':'../index.html','utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();'))+fs.readFileSync('client.js','utf8');
let online=false;
function device(user){
 const data=new Map(),events={};
 let x={console,crypto,fetch:(url,opt)=>online?call(user,url,opt):Promise.reject(Error('offline')),
 navigator:{userAgent:''},document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:(k,f)=>events[k]=f,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};x.window=x;
 vm.runInNewContext(script,x);
 const U=x.D.ui;
 U.open=f=>{U.sheet={f}};U.reSheet=noop;U.shut=noop;U.toast=noop;U.play=(s,k)=>{U.sim=s;U.slot=k};
 return {D:x.D,U,X:x.D.store,events};
}
const a=device('one'),sim=a.D.newGame({me:0,seed:'phone',shape:5});
sim.S.day=26*360;await a.X.put('1',sim,true);
const settle=()=>new Promise(r=>setTimeout(r,40));
await settle();assert.equal(records.size,0);
online=true;await a.events.online();assert.equal(records.size,1);
const [key]=records.keys(),id=key.split('/').at(-1);
assert.equal((await call('two','/campaigns?id='+id)).status,404);
assert.equal((await (await call('two')).json()).saves.length,0);
const b=device('one');await settle();b.U.ACT.cloudDesk();await settle();
assert.match(b.U.sheet.f().b,/2056/);await b.U.ACT.cloudOpen(id);
assert.equal(b.U.sim.S.seed,'phone');assert.equal(b.U.sim.year(),2056);
assert.equal(records.size,1);
b.U.sim.S.day+=360;await b.X.put(b.U.slot,b.U.sim,true);await settle();
assert.equal(records.size,2);assert(records.has(key));
console.log('Offline retry, two-device recovery, account separation and dated history passed');
