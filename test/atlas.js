// node test/atlas.js — rendering, picking, camera geometry and save isolation.
const assert=require('node:assert/strict'),D=require('./eng')('new');
require('../new/store');
// Match the field mesh injection in build.py before generating cities.
const field=require('node:fs').readFileSync(require.resolve('../blender/field.js'),'utf8');
require('node:vm').runInNewContext(field,{D,FIELD_DATA:require('../blender/kit.json')});
D.display={terrain:true,reduced:true,quality:'Auto'};
for(const name of ['camera','landscape','atlas','mapview'])require('../new/'+name);
global.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const close=(p,q)=>assert(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-5);
const m=new D.WorldCamera();
m.w=393;m.h=852;m.pads={t:148,b:140,l:0,r:0};
for(let shape=0;shape<D.SHAPES.length;shape++){
  const G=D.genGeo('atlas',shape);
  m.G=G;m.bb=[0,0,G.W,G.H];
  for(const [a,b] of [[-10,39],[137,58],[90,0],[0,62],[-179,12]]){
    m.angles(a,b);m.fit(true);
    for(const c of G.land){
      const p=m.screen(c.x,c.y);
      assert(p[0]>=0&&p[0]<m.w&&p[1]>=m.pads.t&&p[1]<m.h-m.pads.b);
      close(m.ground(...p),[c.x,c.y]);
    }
    const center=m.ground(145,462);
    m.orbit(a+50,b,1.7,[145,462],[170,450]);close(center,m.ground(170,450));
    m.zoom(1.7,170,450);close(center,m.ground(170,450));
    m.pan(15,-32);close(center,m.ground(185,418));
  }
}
const s=D.newGame({me:0,shape:10,seed:'highland'}),snap=JSON.stringify(s.save()),before=s.r.s.slice();
const scene=m.scene=new D.Landscape(s.G);
m.G=s.G;m.S=s.S;m.bb=[0,0,1360,1900];m.angles(-35,43);m.fit(true);
let tallest=0;scene.visible=[];
for(const c of s.G.land){
  const x=s.S.R[c.r],tile=scene.region(c,x,s.S.N[x.owner].cap===c.r);
  for(const name of ['land','city','trees']){
    const buf=tile[name].data;
    assert.equal(buf.length%21,0);assert(buf.every(Number.isFinite));
    if(name==='land')for(let i=2;i<buf.length;i+=7)tallest=Math.max(tallest,buf[i]);
    scene.visible.push(tile[name]);
  }
}
assert(tallest>20);
for(const n of s.S.N){
  const c=s.G.land[n.cap];m.go(c.x,c.y,3,true);
  assert.equal(D.atlasPick(m,...m.screen(c.x,c.y)),c.r);
  const terrain=scene.cells[c.r].land.data;
  const copy=new D.Landscape(s.G).region(c,s.S.R[c.r],true);
  assert.deepEqual(copy.land.data,terrain);
  const ruined=scene.region(c,{...s.S.R[c.r],seat:{...s.S.R[c.r].seat,level:2}},true);
  assert.notDeepEqual(ruined.city.data,copy.city.data);
}
assert.deepEqual(before,s.r.s);assert.equal(JSON.stringify(s.save()),snap);
assert.deepEqual(D.revive(snap).S.R.map(x=>x.owner),s.S.R.map(x=>x.owner));
const r=new D.Raster(),v={x:0,y:0,cx:32,cy:32,a:2,b:0,up:.8,rise:1.2};
r.clear(64,64);const box=new D.Mesh();box.box(0,0,0,7,5,12,0xcc9955);
r.draw(box.data,v);assert(r.pixels.data.some(x=>x));r.clear(64,64);assert(!r.pixels.data.some(x=>x));
const handlers={},e={addEventListener:(k,f)=>handlers[k]=f,getBoundingClientRect:()=>({left:0,top:0})};
m.f=e;m.input();let taps=0;m.tap=()=>taps++;
const fire=(type,pointerId,clientX,clientY)=>handlers[type]({type,pointerId,clientX,clientY});
const old=m.yaw;fire('pointerdown',1,120,345);fire('pointerdown',2,220,345);
fire('pointermove',2,220,430);fire('pointerup',1,120,345);fire('pointerup',2,220,430);
assert.notEqual(m.yaw,old);assert.equal(taps,0);
fire('pointerdown',1,150,390);fire('pointerup',1,150,390);assert.equal(taps,1);
console.log('Atlas passed all '+D.SHAPES.length+' layouts, camera, pinch/twist, projection, mesh, picking, landmarks and campaign isolation.');
