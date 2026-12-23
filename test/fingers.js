/* One finger moves the map, two fingers zoom it, whatever happened to the touches before. node test/fingers.js */
const fs=require('fs'),path=require('path');let clock=0;globalThis.performance={now:()=>clock};
const D={clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),display:{terrain:true,reduced:true}};new Function('globalThis',fs.readFileSync(path.join(__dirname,'../new/camera.js'),'utf8'))({D});
let bad=0;const ok=(q,s)=>{if(!q)bad++;console.log((q?'ok   ':'FAIL ')+s)};
function map(){const h={},f={getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){},addEventListener:(k,fn)=>h[k]=fn};const m=new D.WorldCamera();Object.assign(m,{f,S:{},w:400,h:800,bb:[0,0,2000,2000],zf:.3,G:{land:[{x:0,y:0},{x:2000,y:2000}]},hit:()=>null,tap(){}});m.c={x:1000,y:1000,z:1};m.input();
  m.ev=(k,id,x,y,o={})=>h[k]({pointerId:id,pointerType:'touch',isPrimary:o.first??true,buttons:1,button:0,type:k,clientX:x,clientY:y,preventDefault(){},...o});
  m.drag=(id,o)=>{const a={...m.c},y=m.yaw;m.ev('pointerdown',id,200,400,o);for(let i=1;i<=8;i++){clock+=16;m.ev('pointermove',id,200-i*10,400-i*9,o)}m.ev('pointerup',id,120,328,o);clock+=300;m.vel=null;return{moved:Math.hypot(m.c.x-a.x,m.c.y-a.y)*a.z,zoom:m.c.z/a.z,turn:Math.abs(m.yaw-y)}};return m}
const moves=(r,s)=>ok(r.moved>60&&Math.abs(r.zoom-1)<.01&&r.turn<.5,`${s}: moved ${r.moved.toFixed(0)}, zoom ${r.zoom.toFixed(2)}, turned ${r.turn.toFixed(1)}`);
{const m=map();moves(m.drag(1),'one finger')}
{const m=map();m.ev('pointerdown',9,60,500);clock+=5000;moves(m.drag(10),'one finger after a touch whose end got lost');moves(m.drag(11),'and the one after that')}
{const m=map();m.ev('pointerdown',9,60,500);m.ev('pointerdown',10,90,500,{first:false});clock+=5000;moves(m.drag(11),'one finger after two lost ones')}
{const m=map();m.ev('pointerdown',9,60,500);clock+=5000;moves(m.drag(10,{first:false}),'one finger that the phone still calls the second one')}
{const m=map(),z=m.c.z;m.ev('pointerdown',1,160,400);clock+=40;m.ev('pointerdown',2,240,400,{first:false});for(let i=1;i<=8;i++){clock+=16;m.ev('pointermove',1,160-i*6,400);m.ev('pointermove',2,240+i*6,400,{first:false})}ok(m.c.z>z*1.8,`two fingers zoom: ${(m.c.z/z).toFixed(2)}x`);m.ev('pointerup',2,288,400,{first:false});m.ev('pointerup',1,112,400);clock+=400;moves(m.drag(3),'one finger after zooming')}
{const m=map(),z=m.c.z;m.ev('pointerdown',1,160,400);clock+=3000;m.ev('pointerdown',2,240,400,{first:false});for(let i=1;i<=8;i++){clock+=16;m.ev('pointermove',1,160-i*6,400);m.ev('pointermove',2,240+i*6,400,{first:false})}ok(m.c.z>z*1.6,`a finger that rested for three seconds before the second one came still zooms: ${(m.c.z/z).toFixed(2)}x`)}
if(bad){console.log(bad+' problems');process.exitCode=1}else console.log('fingers passed');
