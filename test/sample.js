/* collect campaign fights with a random enemy strength and record who wins, to fit honest odds */
const [,,tag,W0,W1,Y]=process.argv;const D=require('./eng')(process.env.DIR||'new');const fs=require('fs');const out=[],GK=Object.keys(D.GROUND);const R=new D.Rng('samp'+tag);
for(let w=+W0;w<+W1;w++){const s=D.newGame({seed:'smp'+w,me:-1});s.drain();let k=0;
 for(let d=0;d<+Y*360;d++){s.step();for(const e of s.drain())if(e.t==='fight'){const f=e.x;if(!s.S.fights.includes(f))continue;for(const side of['A','B']){const p=s.winOdds(f),o=side==='A'?p:1-p;const b=D.battleFrom(s,f,side);const ty=b.ty;const rep=ty==='field'||ty==='conq'?1:3;/* defence fights are rarer, sample them more */
   for(let z=0;z<rep;z++){const m=Math.exp(R.r(-.9,.75));const b=D.battleFrom(s,{...f,id:f.id+z*1000},side);b.hard=m;b.c.hard=1;/* rebuild waves/defenders at the new strength */
    const c=b.c;c.odds=undefined;/* or the game sets the strength itself and m means nothing */c.hard=m/b.ratio;c.auto0=1;const B=new D.Battle(c);B.autoDeploy(0);B.start();let q=0;while(B.phase==='fight'&&q++<30*500){B.step(1/30);if(q%30===0)B.drain()}
    const C=S=>D.sum(S.units.map(u=>D.BU[u.t].c*u.h));out.push([B.ty,+o.toFixed(3),+m.toFixed(3),+B.ratio.toFixed(3),B.c.sides[0].units.length,B.c.sides[1].units.length,+B.pw[0].toFixed(1),+B.pw[1].toFixed(1),B.c.sides[0].res,B.c.sides[1].tech,B.c.big?1:0,B.win===0?1:0,+B.t.toFixed(0),C(B.c.sides[0]),C(B.c.sides[1]),GK.indexOf(B.terra.k)].join(','))}}}}}
fs.writeFileSync(__dirname+'/samp'+tag+'.csv',out.join('\n'));console.log(tag,out.length);
