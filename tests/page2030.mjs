/* Loads the built page in Node, without a screen, and returns the game's D. Used by the 2030 rule tests. */
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
export const page=process.argv[2]||fileURLToPath(new URL('../index.html',import.meta.url));
export function load(file=page){
  const noop=()=>{},data=new Map(),el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{setProperty:noop},dataset:{},querySelector:()=>el,querySelectorAll:()=>[]};
  const source=readFileSync(file,'utf8'),box={console,crypto:globalThis.crypto,performance,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,querySelectorAll:()=>[],createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,removeEventListener:noop,setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)},location:{search:'',hash:'',href:''},innerWidth:400,innerHeight:800,devicePixelRatio:2};
  box.window=box.globalThis=box.self=box;
  vm.runInNewContext(source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();')),box);
  box.D.audio.play=noop;return box.D;
}
export const side=(p,L,o={})=>({units:L.map((t,i)=>({i:p+i,t,x:12,h:1})),res:2,name:p,col:'#5f86d8',col2:'#2b4587',kit:[],tech:1,ready:1,mor:1,...o});
export const run=(b,s)=>{for(let i=0;i<s*30;i++)b.step(1/30)};
/* runs until the battle is over, and looks for broken numbers on the way */
export const play=(b,max=420)=>{if(b.phase==='deploy')b.start();for(let i=0;i<max*30&&b.phase==='fight';i++){b.step(1/30);if(i%30===0){b.drain();for(const u of b.units)if(!Number.isFinite(u.x+u.y+u.hp))throw Error('broken numbers for '+u.t+' at '+b.t)}}return b};
