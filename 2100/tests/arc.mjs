import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const noop=()=>{},el={addEventListener:noop,classList:{remove:noop,add:noop,toggle:noop,contains:()=>true},getContext:()=>({}),style:{},dataset:{},querySelector:()=>el};
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=source.slice(source.indexOf('/* ==== core.js'),source.lastIndexOf('D.ui.boot();'));
const data=new Map(),x={console,crypto,fetch:noop,navigator:{userAgent:''},document:{querySelector:()=>el,createElement:()=>el,addEventListener:noop,documentElement:el,body:el},matchMedia:()=>({matches:false,addEventListener:noop}),requestAnimationFrame:noop,addEventListener:noop,setTimeout:noop,innerWidth:390,innerHeight:844,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},Image:class{},devicePixelRatio:2};
vm.runInNewContext(script,x);
const {D}=x,U=D.ui;U.open=noop;U.reSheet=noop;U.shut=noop;U.toast=noop;D.audio.play=noop;
const answer=(s,pick)=>{for(let j=0;j<10&&s.S.dec.length;j++){const d=s.S.dec[0],rule=D.DEC[d.k]||D.EV[d.k];if(rule.t)assert.ok(rule.t(s,s.me,d));const t=rule.x(s,s.me,d);assert.ok(typeof t==='string'&&!/undefined|NaN/.test(t),d.k+': '+t);let i=pick?.(d);if(i===undefined||rule.o[i]?.[3]&&!rule.o[i][3](s,s.me,d))i=rule.o.findIndex(o=>!o[3]||o[3](s,s.me,d));s.decide(Math.max(0,i))}};
/* every choice of every call works */
{const s=U.sim=D.newGame({me:0,seed:'arc-all',mode:'lead',shape:-2});U.vn=0;s.S.dec=[];s.me.ec.tre=200;
 for(const k of Object.keys(D.DEC).filter(k=>/^ax/.test(k)))for(let i=0;i<D.DEC[k].o.length;i++){if(k==='axFileEnd')s.S.orbit2100.file={ways:['open','open','open','shared']};s.S.dec=[{k,a:1,r:s.me.cap}];const t=D.DEC[k].x(s,s.me,s.S.dec[0]);assert.ok(!/undefined|NaN/.test(t),k);s.decide(i);s.drain();assert.ok(Number.isFinite(s.me.ec.tre)&&Number.isFinite(s.me.stab)&&Number.isFinite(s.S.me.pc),k+i)}}
/* the file opens only by expeditions, and it ends */
for(const [w,end] of [[0,'open'],[2,'closed']]){const s=U.sim=D.newGame({me:1,seed:'arc-'+w,mode:'sandbox',shape:-2});U.vn=1;
 for(let k=0;k<200;k++){s.step();s.drain();answer(s)}
 assert.equal(s.S.orbit2100.file,undefined,'no expedition, no file');
 s.me.deepSpace={stage:4};s.S.orbit2100.quiet=true;
 for(let k=0;k<400&&!s.S.orbit2100.file?.end;k++){s.me.ec.tre=Math.max(50,s.me.ec.tre);s.step();s.drain();answer(s,d=>/^axFile\d/.test(d.k)?w:0)}
 assert.equal(s.S.orbit2100.file?.end,end);
 assert.match(U.PN.mil_orbit2100(),/The Meridian file/);
 const day=s.S.day;for(let k=0;k<60;k++){s.step();s.drain();answer(s)}assert.ok(s.S.day>day,'the game goes on after the file');
 const c=D.revive(JSON.stringify(s.save()));assert.equal(c.S.orbit2100.file.end,end)}
/* variety, and silence has a price */
{const s=U.sim=D.newGame({me:2,seed:'arc-long',mode:'sandbox',shape:-2});U.vn=2;const seen=[];for(let k=0;k<1500;k++){s.step();s.drain();for(const d of s.S.dec)if(/^ax/.test(d.k)&&!d.seen){d.seen=1;seen.push(d.k)}answer(s)}
 assert.ok(new Set(seen).size>=9,'calls vary: '+seen);console.log(seen.length,'calls in 1500 days,',new Set(seen).size,'different')}
{const s=U.sim=D.newGame({me:3,seed:'arc-quiet',mode:'lead',shape:-2});U.vn=3;U.modal=0;const st=s.S.orbit2100.journal.length;let hit=false;for(let k=0;k<90;k++){s.step();s.drain();if(s.S.orbit2100.journal.some(j=>j.title==='Nobody picked up')){hit=true;break}}assert.ok(hit&&!s.S.dec.some(d=>d.k==='axImpact'),'an unanswered call closes')}
console.log('Calls, the Meridian file, its endings and silence passed');
