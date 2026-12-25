/* plays whole penalty shootouts through the real controls, the way a person would. node test/shootout.js [file] [games] */
const assert=require('node:assert/strict');
(async()=>{
 const t=await require('./shot')(process.argv[2]||'index.html',{dir:'shootout'}),N=+process.argv[3]||300;
 const out=await t.ev(N=>{
  const U=D.ui,R=(a,b)=>a+Math.random()*(b-a),res={};window.requestAnimationFrame=()=>0;
  const noop=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:noop,apply:()=>noop,set:()=>true});
  const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=()=>noop;
  for(const [gap,luck,tag] of [[0,.65,''],[-12,.65,' weaker side'],[0,0,' just guessing']])for(const lv of D.LVS){let win=0,mine=0,mn=0,his=0,hn=0,off=0;
   for(let g=0;g<N;g++){
    U.gameDay({k:'sc',lv,us:{nm:'A',c:['#111','#eee'],s:50+gap},them:{nm:'B',c:['#222','#ddd'],s:50},done(){},quit(){}});
    const cv=document.querySelector('#gd canvas'),b=cv.getBoundingClientRect(),fire=(k,x,y)=>{const e=new Event('pointer'+k,{cancelable:true});e.clientX=x+b.left;e.clientY=y+b.top;e.pointerId=1;cv.dispatchEvent(e)};
    let phase='',plan=null;
    for(let i=0;i<20000;i++){U.gd.frame(1/30);const s=U.gd.see();if(s.over){win+=s.result.win;mine+=s.us.filter(Boolean).length;mn+=s.us.length;his+=s.them.filter(Boolean).length;hn+=s.them.length;break}
     const q=s.box,key=s.st+s.us.length+'/'+s.them.length,pt=(x,y)=>[q.x+x*q.w/2,q.y-y*q.h];
     if(key!==phase&&s.st!=='fly'){phase=key;plan=null}
     if(s.st==='aim'){if(!plan){plan={x:(Math.random()<.5?-1:1)*R(.3,.85),y:R(.12,.75),t:R(.5,1.1)};const p=pt(plan.x,plan.y);fire('down',p[0],p[1]+34)}else if(s.hold>plan.t){const p=pt(plan.x,plan.y);fire('up',p[0],p[1]+34);plan.t=1e9}}
     if(s.st==='save'||(s.st==='fly'&&!s.ball.us)){if(!plan){const wait=Math.random()<luck,lean=s.kick.show??.55;plan={wait,t:wait?.35+(lean+.12)*(s.kick.s-.35)+R(.22,.4):R(.5,1),y:R(.2,.6),x:R(.4,.85)}}
      if(!plan.did&&s.T+(s.st==='fly'&&s.T<s.kick.s?s.kick.s:0)>=plan.t){plan.did=1;const side=plan.wait?s.kick.lean:Math.random()<.5?-1:1;fire('down',...pt(side*plan.x,plan.y))}}
    }
    U.ACT.gdquit();
   }
   res[lv+tag]={win:Math.round(100*win/N),youScore:Math.round(100*mine/mn),theyScore:Math.round(100*his/hn)};
  }
  HTMLCanvasElement.prototype.getContext=real;return res;
 },N);
 console.table(out);assert.deepEqual(t.errs,[]);await t.close();
 if(!process.argv[2]){const o=k=>out[k].win;assert(o('hs')>=70&&o('hs')<=95,'easiest level');assert(o('col')>=60&&o('col')<=90);assert(o('pro')>=45&&o('pro')<=78);assert(o('hs just guessing')>=55);assert(o('hs')>o('pro'),'levels out of order');console.log('shootout ok')}
})().catch(e=>{console.error(e);process.exit(1)});
