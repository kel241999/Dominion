/* Every mission starts, can be lost by doing nothing, tells the screen what to show, and gives its stars. Run: node tests/missions2030.mjs [page.html] */
import assert from 'node:assert/strict';
import {load,run} from './page2030.mjs';
const D=load(),K=D.MISSION_ORDER;
assert.equal(K.length,10);assert.deepEqual([...K].sort(),Object.keys(D.MISSIONS).sort());
const place=b=>{let n=0;for(const u of b.ros[0])for(let i=0;i<500;i++){const x=16+(i*97)%488,y=b.ms.air?60+(i*53)%600:806-(i*31)%520;if(typeof b.deploy(u.t,x,y,0)==='object'){n++;break}}return n};
for(const k of K){const m=D.MISSIONS[k];for(const f of['n','tag','icon','s','place','foe','tip','first'])assert(typeof m[f]==='string'&&m[f].length>2,k+'.'+f);assert(D.ICONS[m.icon],k+' icon '+m.icon);assert(m.brief.length>=2&&m.stars.length===3&&m.hq.length===3);for(const t of[m.s,m.tip,m.first,...m.brief,...m.stars.map(s=>s.n)])assert(!/[—–]/.test(t),k+' dash in: '+t);
  for(const l of[0,1,2]){const c=D.missionConfig(k,l,'test'+l),b=new D.Battle(c);assert.equal(b.ms.k,k);assert.equal(b.ms.lvl,l);assert(b.ms.line&&b.ms.sub,k+' says what to do');assert(Math.abs(b.hard-m.hq[l])<1e-9);assert.equal(b.orders.length,2);const n=place(b);assert(n>=3,k+' has room for squads: '+n);b.start();
    for(let i=0;i<30*25&&b.phase==='fight';i++){b.step(1/30);for(const q of b.ms.bars)assert(q.v>=0&&q.v<=1&&q.n,k+' bar');if(b.ms.clock!==null)assert(b.ms.clock>=0);for(const q of b.ms.marks)assert(Number.isFinite(q.x+q.y+q.r+q.v))}assert(b.drain().length>0)}
  {/* the same seed gives the same mission */const go=()=>{const b=new D.Battle(D.missionConfig(k,1,'same'));place(b);b.start();run(b,30);return b.units.map(u=>u.t+u.x.toFixed(2)+u.hp.toFixed(2)).join()+b.ms.line};assert.equal(go(),go(),k+' is repeatable')}
  {/* nobody lifts a finger */const b=new D.Battle(D.missionConfig(k,1,'idle'));for(const u of b.ros[0].slice(0,2))for(let i=0;i<300;i++)if(typeof b.deploy(u.t,20+i*37%480,b.ms.air?560:700+i*13%100,0)==='object')break;b.start();for(let i=0;i<30*700&&b.phase==='fight';i++)b.step(1/30);assert.equal(b.phase,'end',k+' comes to an end');assert.equal(b.win,1,k+' is lost without a player');assert.deepEqual([...D.missionStars(b)],[false,false,false])}
  {const b=new D.Battle(D.missionConfig(k,0,'won'));place(b);b.start();run(b,3);b.finish(0,'test');const s=D.missionStars(b);assert.equal(s[0],true);assert(s.every(x=>typeof x==='boolean'))}
}
{/* civilians: not a target, follow, can be taken, and get on the helicopter */
  const b=new D.Battle(D.missionConfig('last',0,'civ'));place(b);b.start();const c=b.units.filter(u=>u.t==='civ');assert.equal(c.length,5);b.hurt(c[0],500,1,null);assert(c[0].hp>100,'nobody gets hurt');for(let i=0;i<30*90&&b.phase==='fight'&&!(b.ms.saved>0);i++)b.step(1/30);assert(b.ms.saved>0,'the first flight takes people out')}
{/* a bomb truck that is stopped early hurts who stands next to it */
  const b=new D.Battle(D.missionConfig('line',1,'truck'));place(b);b.start();run(b,1);const t=b.mk('bomb',1,260,300,{i:-1,x:0,h:1},1),v=b.mk('inf',1,275,300,{i:-1,x:0,h:1},1),hp=v.hp;b.hurt(t,1e4,0,null);run(b,.3);assert(v.hp<hp,'its own people too')}
console.log('missions: ten start at three levels, end, and keep their promises');
