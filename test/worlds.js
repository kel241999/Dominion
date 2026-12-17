/* New game, preview, campaign and save file must all agree. */
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
const signature=g=>D.hash(JSON.stringify([g.shape,g.land.map(c=>[c.x,c.y,c.terr]),g.adj,g.rivers,g.lanes,g.oceans]));
const seen=new Set(),styles=new Set(),stats={};
for(let i=0;i<56;i++){
 const seed='world-'+i,preview=D.newGame({seed,shape:-2,me:-1}),g=preview.G,s=preview.S;
 assert.equal(g.shape,D.worldShape(seed));styles.add(g.shape);
 assert.equal(s.N.length,20);assert.equal(g.oceans.length,6);
 assert(s.N.every(n=>s.R[n.cap].owner===n.i));
 assert(s.R.every(x=>s.N[x.owner]));
 const reached=new Set([0]);for(const r of reached)for(const e of g.adj[r])reached.add(e.r);
 assert.equal(reached.size,s.R.length);
 const id=signature(g);assert(!seen.has(id));seen.add(id);
 const a=stats[g.shape]??=[];a.push([g.land.length,new Set(g.land.map(c=>c.comp)).size,g.lanes.length]);
 if(a.length===1){
  const play=D.newGame({seed,shape:-2,me:3});
  assert.equal(signature(play.G),id);assert.deepEqual(play.S.R.map(x=>x.owner),s.R.map(x=>x.owner));
  for(let j=0;j<35;j++){play.step();play.drain()}
  const loaded=D.revive(JSON.stringify(play.save()));loaded.modernize();
  assert.equal(signature(loaded.G),id);assert.equal(loaded.S.day,35);
 }
}
assert.equal(styles.size,7);
for(const [style,a] of Object.entries(stats))console.log(D.SHAPES[style],a.length,'worlds, mean regions / landmasses / lanes',a[0].map((_,i)=>Math.round(a.reduce((s,x)=>s+x[i],0)/a.length)));
console.log('ok •',seen.size,'distinct worlds, connected routes, capitals, preview and save compatibility');
