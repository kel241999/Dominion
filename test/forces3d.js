// node test/forces3d.js — geometry, raster output, touch projection and battle isolation.
const assert=require('node:assert/strict'),D=require('./eng')('new');
D.display={terrain:true,combat3d:true,quality:'Auto',reduced:false,cinema:true};
D.res={q:2};
for(const file of ['art','landscape','atlas','forces3d','combatfx','motion','squadview','battleview'])require('../new/'+file);

let images=0,last;
const gradient=()=>({addColorStop(){}});
function canvas(){
  const c={toDataURL:()=>'data:image/png;base64,test'};
  const g=new Proxy({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(im){c.pixels=Buffer.from(im.data)},
    createLinearGradient:gradient,createRadialGradient:gradient,
    drawImage(img,...args){assert(img);assert(args.every(Number.isFinite));last=img;images++}
  },{get:(o,k)=>o[k]||(()=>{})});
  c.getContext=()=>g;
  return c;
}
global.document={createElement:canvas};
const g=canvas().getContext('2d'),col=D.NCOL.slice(0,2);
const types=Object.keys(D.BU);
for(const t of [...types,'jet','bomber','wounded','carry','cargo','ship','missile']){
  const {base,head}=D.forces.model(t,col[0],1,1);
  assert(base.data.length>0,t);
  for(const mesh of [base,head]){
    assert.equal(mesh.data.length%21,0,t);
    assert(mesh.data.every(Number.isFinite),t);
  }
  for(const quality of ['Low','Auto']){
    D.display.quality=quality;
    D.forces.draw(g,t,col[0],0,0,1,.17,1.9);
    assert(last.pixels.some((v,i)=>(i%4===3)&&v>0),t);
  }
  if(D.BU[t])assert(D.forces.icon(t,col[0]).startsWith('data:image/'));
}
const tank=(a,ta,k=0)=>{D.forces.draw(g,'arm',col[0],0,0,1,a,ta,36,0,k);return last.pixels};
assert.notDeepEqual(tank(0,0),tank(0,1));
assert.notDeepEqual(tank(0,0),tank(1,0));
assert.notDeepEqual(tank(0,0),tank(0,0,3));
assert.deepEqual(tank(0,0),tank(2*Math.PI,0));

function view(w,h){
  const v=Object.create(D.BattleView.prototype),land=w>h;
  return Object.assign(v,{cv:{clientWidth:w,clientHeight:h},root:{getBoundingClientRect:()=>({top:0,left:0})},
    E:k=>({getBoundingClientRect:()=>k==='.bh'?{bottom:66}:{top:h-142,left:w-148,height:land?h:142}}),
    g,col,fx:[],t:1,shk:0,ruins:new Set(),gr:canvas()});
}
for(const [w,h] of [[393,852],[852,393],[320,568],[1366,768],[780,1050]]){
  const v=view(w,h);
  for(const mode of [true,false,true]){
    D.display.combat3d=mode;assert(v.layout());assert.equal(v.solid,mode);
    assert(v.s>0);assert.equal(v.flatten<1,mode);
    for(const [x,y] of [[0,0],[260,410],[520,820],[262,633],[14,280]]){
      const p=v.P(x,y),[a,b]=v.Q(...p);
      assert(p[0]>=-1e-6&&p[0]<=w+1e-6&&p[1]>=66-1e-6&&p[1]<=h+1e-6);
      assert(Math.hypot(a-x,b-y)<1e-6);
    }
    if(!mode)continue;
    for(const p of [{arc:true},{bomb:true},{weapon:'lance'},{weapon:'salvo'},{weapon:'sky'}]){
      Object.assign(p,{x:111,y:400,tx:311,ty:140});
      assert.deepEqual(D.combatFX.arc(p,1),[311,140,0]);
      assert(D.combatFX.arc(p,.5)[2]>0);
      for(const q of [0,.4,1])D.combatFX.projectile(v,p,q);
    }
    const fx={x:222,y:330,r:55,s:1};
    for(const still of [true,false]){
      v.still=still;
      for(const k of ['wing','jet'])D.combatFX.flight(v,{...fx,k},.4);
      D.combatFX.explosion(v,fx,.24);
    }
  }
}
const s=D.newGame({seed:'ocean',me:0,shape:5}),q=s.straits()[0];
assert(q);
s.S.st={[q.l]:{by:1,d:s.S.day}};
const map={G:s.G,S:s.S,w:393,h:852,up:.8,c:{z:1.3},yaw:15,tilt:40,t:1,screen:()=>[200,400]};
const before=JSON.stringify(s.S),calls=images;
D.forces.fleets(map,g,1);
assert.equal(images-calls,2);
map.engagement={x:q.x,y:q.y,a:0,b:1,win:true,start:0};
for(const t of [1,1.8,4]){map.t=t;D.forces.fleets(map,g,t)}
assert.equal(map.engagement,null);
const army=s.S.armies[0],nation=s.S.N[army.n];
for(const atSea of [false,true])D.forces.mapUnit(map,g,nation,army,[0,0,0,atSea],100,100,1,false);
assert.equal(JSON.stringify(s.S),before);

function run(solid){
  D.display.combat3d=solid;
  const b=new D.Battle({seed:'projection',type:'field',terr:'plains',me:0,auto0:1,river:true,
    sides:col.map(([c,d],side)=>({col:c,col2:d,res:3,kit:side?['ew']:[],
      units:D.formations.map((t,i)=>({i:side+'-'+i,t,x:10,h:1}))}))});
  const v=view(393,852);v.b=b;v.layout();
  b.autoDeploy(0);b.start();
  for(let i=0;i<30*500&&b.phase==='fight';i++){
    b.step(1/30);
    if(i%90===0){
      v.t=b.t;v.draw();b.drain();
    }
  }
  assert.equal(b.phase,'end');
  return {result:b.out,random:b.r.s,t:b.t};
}
assert.deepEqual(run(true),run(false));
console.log('Forces passed '+types.length+' tactical models, aviation, ships, missiles, two quality settings, taps, blockade and identical 2D/3D outcomes.');
