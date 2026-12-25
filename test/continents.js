/* every world has continents, the same ones every time, and every region is on exactly one */
const assert=require('node:assert/strict'),D=require('./eng')('new');
for(let shape=0;shape<D.SHAPES.length;shape++){
 const counts=[];
 for(let k=0;k<4;k++){
  const s=D.newGame({seed:'cont'+k,shape,me:0}),C=D.continents(s.G),n=s.G.land.length;
  assert.equal(C.of.length,n);assert.equal(D.sum(C.list.map(c=>c.r.length)),n);
  assert(C.list.length>=2&&C.list.length<=7,shape+' has '+C.list.length);
  assert.equal(new Set(C.list.map(c=>c.nm)).size,C.list.length);
  for(const c of C.list){assert(c.nm&&c.col&&c.spots.length);assert(c.r.length>=n*.05,`${shape}: ${c.r.length} of ${n}`);assert(!D.NATIONS.some(a=>a[0]===c.nm));
   const h=s.holders(c.i);assert.equal(D.sum(h.map(x=>x.regions)),c.r.length)}
  const save=JSON.stringify(s.save());assert(!/"conts"/.test(save));
  const t=new D.Sim(JSON.parse(save),D.newGame({seed:'cont'+k,shape,me:0}).G);assert.deepEqual(D.continents(t.G).of,C.of);
  counts.push(C.list.map(c=>c.r.length).join('/'));
 }
 console.log(D.SHAPES[shape].padEnd(22),counts.join('  '));
}
console.log('continents ok');
