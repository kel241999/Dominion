/* Paratroopers, rope drops, the gunship, flares, towers and the MOAB. Run: node tests/airborne2030.mjs [page.html] */
import assert from 'node:assert/strict';
import {load,side,run,play} from './page2030.mjs';
const D=load(),hyp=Math.hypot;
const mk=(seed,o={})=>new D.Battle({seed,type:'field',terr:'plains',ground:'crossroads',me:0,hard:1,odds:.5,p0:20,sky:'clear',sides:[side('a',o.a||['inf','inf','para','para','arm','med']),side('b',o.b||['inf','inf','arm','inf','def'])],...o});
const first=(b,t,x,y)=>{for(let i=0;i<200;i++){const a=i*2.4,d=i*1.4,u=b.deploy(t,x+Math.cos(a)*d,y+Math.sin(a)*d,0);if(typeof u==='object')return u}assert.fail('no room for '+t)};

{/* paratroopers: like infantry before the fight, anywhere afterwards */
  const b=mk('para');assert.match(b.canPlace('para',260,300,0),/zone/i,'nobody jumps before the fight');first(b,'inf',200,700);first(b,'arm',300,700);b.start();run(b,2);b.supply[0]=900;
  assert.equal(typeof b.deploy('inf',260,400,0),'string','infantry still has to walk');
  const foe=b.units.find(u=>u.s===1&&u.hp>0);assert.match(b.canPlace('para',foe.x+10,foe.y,0),/close|walls|rocky|water/i,'not on top of the enemy');
  const u=first(b,'para',250,430);assert(u.jump&&u.ls<0&&u.y<0,'in the plane first');const hp=u.hp;run(b,2);assert(u.jump,'still falling after two seconds');run(b,4);
  assert(!u.jump&&u.ls===undefined&&hyp(u.x-250,u.y-430)<60,'down where they were sent');assert(u.hp>0&&u.hp<=hp);assert.equal(b.stats[0].jumps,1);
  assert.equal(D.reserveUnit('para'),false,'the reserve cannot jump');
}
{/* missile towers make jumping costly, night makes it safer */
  const loss=sky=>{let n=0;for(let i=0;i<6;i++){const b=mk('flak'+i,{sky});b.start();if(b.flares)b.flares.length=0;b.works.push({k:'sam',s:1,a:{x:260,y:380},hp:250,mx:250,id:99,cd:1e9});b.works.push({k:'sam',s:1,a:{x:300,y:400},hp:250,mx:250,id:98,cd:1e9});b.supply[0]=900;const u=first(b,'para',250,460);run(b,5.5);n+=1-Math.max(0,u.hp)/u.mx}return n/6};const day=loss('clear'),night=loss('night');assert(day>.12,'missiles hurt a jump '+day);assert(night<day,'less so at night');
}
{/* ropes: two squads, a roof, a helicopter that can be lost */
  const b=mk('rope',{ground:'downtown'});b.start();run(b,2);const i=b.houses.findIndex(h=>h.st==='block'&&D.rooms.opens(h)&&h[1]>250&&h[1]<600);assert(i>=0);b.cd.strike=0;assert(b.ability('rope',b.houses[i][0],b.houses[i][1],0));const h=b.units.find(u=>u.lift);assert(h&&h.t==='helo');run(b,16);
  const L=b.units.filter(u=>u.roped);assert.equal(L.length,2,'two squads came down');assert(L.every(u=>['delta','ranger'].includes(u.t)));assert(L.some(u=>u.room?.i===i||u.storm===i||hyp(u.x-b.houses[i][0],u.y-b.houses[i][1])<60),'they are in or at the building');
  const c=mk('down');c.start();run(c,2);c.cd.strike=0;assert(c.ability('rope',260,420,0));const q=c.units.find(u=>u.lift);run(c,1);c.hurt(q,1e5,1,null);run(c,10);assert.equal(c.units.filter(u=>u.roped).length,0,'shot down before anybody got out');assert.equal(c.phase,'fight');
}
{/* the gunship leaves when it has to, and hurts who it finds */
  const b=mk('gun');first(b,'inf',200,700);b.start();run(b,3);b.cd.strike=0;const t=b.units.filter(u=>u.s===1&&u.hp>0)[0],them=b.units.filter(u=>u.s===1&&u.hp>0),sum=()=>them.reduce((a,u)=>a+Math.max(0,u.hp),0),before=sum();assert(b.ability('gunship',t.x,t.y,0));run(b,12);assert(sum()<before-60,'it hit somebody');run(b,10);assert.equal((b.sorts||[]).length,0,'and went home');
  const c=mk('gun2');c.start();c.works.push({k:'sam',s:1,a:{x:260,y:260},hp:250,mx:250,id:1});run(c,2);c.cd.strike=0;c.ability('gunship',260,260,0);run(c,5);assert.equal(c.sorts.length,0,'a missile tower drives it off');
}
{/* one MOAB, not at once, and it spares nobody in the ring */
  const b=mk('moab');first(b,'inf',220,700);b.start();assert.match(D.weaponLock(b,'moab'),/loading/);b.cd.strike=0;assert.equal(b.ability('moab',260,250,0),false);run(b,26);const T={x:260,y:260};for(const u of b.units)if(u.s===1)u.hp=Math.max(1,u.hp);
  const L=b.units.filter(u=>u.s===1&&u.hp>0&&u.k!=='air'&&hyp(u.x-T.x,u.y-T.y)<120);const mine=b.mk('inf',0,300,300,{i:-1,x:0,h:1},1);b.cd.strike=0;assert(b.ability('moab',T.x,T.y,0));run(b,7.3);assert(L.every(u=>u.hp<=0||u.hp<u.mx*.6),'everything near the middle is gone or broken');assert(mine.hp<mine.mx*.5,'yours too');assert.equal(b.stats[0].moab,1);
  b.cd.strike=0;assert.equal(b.ability('moab',260,300,0),false,'there was only one');assert.match(D.weaponLock(b,'moab'),/Used/);
}
{/* flares: light for whoever fired them */
  const b=mk('flare',{sky:'night'});first(b,'inf',200,700);b.start();assert(b.flares.length===2,'one for each side at the start');run(b,3);b.flares.length=0;b.cd.flare=0;assert(b.ability('flare',260,420,0));assert.equal(b.ability('flare',260,420,0),false,'it needs time');run(b,1);assert(D.litBy(b,{x:270,y:430},0));assert(!D.litBy(b,{x:270,y:430},1),'not for the other side');const e=b.mk('inf',1,280,400,{i:-1,x:0,h:1},1);run(b,.3);assert(e.mk>0,'who stands in it is easy to hit');const p=D.flareAt(b.flares.find(f=>f.s===0));assert(p.y>20&&p.y<170);run(b,26);assert(!b.flares.some(f=>f.s===0&&f.t>f.T),'burnt out');
  const c=mk('noflare');c.start();run(c,40);assert(!c.flares?.length,'nobody wastes one in daylight');
}
{/* towers shoot, see over houses, and can be blown up */
  const b=mk('tower',{b:['inf','inf','inf']});b.start();run(b,1);b.eng[0]=500;const t={k:'tower',s:0,a:{x:260,y:500},hp:290,mx:290,id:50};b.works.push(t);const e=b.mk('inf',1,260,420,{i:-1,x:0,h:1},1);e.mode='hold';const hp=e.hp;run(b,4);assert(e.hp<hp,'the tower fires');assert(t.on!==undefined);
  const s={k:'sam',s:0,a:{x:200,y:520},hp:250,mx:250,id:51};b.works.push(s);const a=b.mk('air',1,220,400,{i:-1,x:0,h:1},1),ah=a.hp;run(b,6);assert(a.hp<ah,'missiles hit aircraft');
  const k=b.mk('inf',1,262,508,{i:-1,x:0,h:1},3);k.mode='hold';t.cd=1e9;s.cd=1e9;const h0=t.hp;run(b,2);assert(t.hp<h0-20,'soldiers next to it put a charge on it');
  const q=mk('build');first(q,'inf',200,690);q.eng[0]=200;assert.equal(D.works.raise(q,0,'tower',{x:260,y:690}),'','a tower can be built before the fight');assert.match(D.works.raise(q,0,'tower',{x:262,y:692})||'',/./,'not on top of another');
}
{/* same seed, same battle, with everything in it */
  const go=()=>{const b=mk('same',{sky:'night',me:-1,a:['inf','para','para','arm','def'],b:['inf','para','arm','rec','para']});b.start();for(let i=0;i<30*80&&b.phase==='fight';i++){if(i===300)D.ropeIn(b,240,420,0);if(i===900)D.dropMoab(b,260,300,0);b.step(1/30)}return b.units.map(u=>[u.id,u.t,u.x.toFixed(2),u.y.toFixed(2),u.hp.toFixed(2)].join()).join('|')+b.t};assert.equal(go(),go());
}
{/* whole battles with paratroopers on both sides, on every map, in every type */
  let n=0,jumps=0;const G=Object.keys(D.GROUND).filter(k=>!D.GROUND[k].hidden);for(const ty of['field','city','fort','conq','skir','conv'])for(let i=0;i<3;i++){const b=mk('full'+ty+i,{type:ty,me:-1,ground:G[(n*5)%G.length],sky:i%2?'night':'clear',city:ty==='city',a:['inf','para','arm','def','rec','para'],b:['inf','para','para','arm','air','rpg']});play(b,460);assert.equal(b.phase,'end',ty+' '+b.terra.k+' ends');jumps+=(b.stats[0].jumps||0)+(b.stats[1].jumps||0);n++}assert(jumps>10,'computer generals use them: '+jumps);
}
console.log('airborne: jumps, ropes, gunship, MOAB, flares and towers pass');
