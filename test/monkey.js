/* random taps on everything that can be tapped, with the clock running, in all modes. reports every exception */
(async()=>{const file=process.argv[2]||'orig.html',rounds=+process.argv[3]||6,days=+process.argv[4]||1500,sd=process.argv[5]||'mk',only=process.argv[6];const t=await require('./shot')(file,{dir:'monkey',d:1});
await t.p.addStyleTag({content:'*,*::before,*::after{transition:none!important;animation:none!important}'});const seenAll={};let tot=0;
for(let r=0;r<rounds;r++){const mode=only||['lead','sandbox','god','lead','quick','lead'][r%6];
 const res=await t.ev(async([r,mode,days,sd])=>{const U=D.ui,R=new D.Rng(sd+r),E=[],seen={};const oe=console.error;console.error=(...a)=>{E.push('CE '+a.map(x=>x&&x.stack?x.stack.split('\n').slice(0,5).join(' | '):x).join(' '))};
  window.onerror=(m,s,l,c,e)=>{E.push('WE '+(e&&e.stack?e.stack.split('\n').slice(0,5).join(' | '):m))};window.onunhandledrejection=e=>E.push('UR '+(e.reason&&e.reason.stack?e.reason.stack.split('\n').slice(0,4).join(' | '):e.reason));
  const vis=e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  for(const k of['auto','1','2','3'])await D.store.drop(k);U.title();await sleep(60);const step=n=>{for(let i=0;i<n;i++)U.frame(1/30)};
  const D0=U.dive;U.dive=(r,f)=>f();
  if(mode==='quick')U.ACT.quick();else{U.setup(mode);U.ngo.seed=sd+r;U.build();if(mode!=='god')U.ACT.pick(R.i(0,5));U.begin()}
  const tap=e=>{const k=e.dataset.a||(e.dataset.b?'b-'+e.dataset.b:'x');const q=k.split(':')[0];seen[q]=(seen[q]||0)+1;e.click()};
  const btns=root=>[...root.querySelectorAll('[data-a],[data-b],[data-o],[data-p],[data-g]')].filter(e=>!e.disabled&&vis(e)&&!/^(title|lpt|mclose:end|end|drop:|load:|exp|imp|impgo|copy|beginat|save)/.test(e.dataset.a||''));
  let i=0,stuck=0,last=-1;const t0=performance.now();
  while(i++<6000&&performance.now()-t0<55000){if(i%40===0)await sleep(0);const S=U.sim&&U.sim.S;if(mode!=='quick'&&S&&S.day>days)break;
   try{
    if(U.bv){const bv=U.bv,b=bv.b;if(bv.done){step(2);await sleep(5);continue}if(b.phase==='deploy'){for(let k=0;k<6;k++)b.deploy(R.pick(D.UK),R.r(30,490),R.r(300,800));bv.frame(1/30);const g=document.querySelector('[data-b=start]');if(g)g.click();if(R.chance(.05))b.c.hard=1}if(b.phase==='pick'){const q=document.querySelector('[data-b=gift]');if(q)tap(q);else bv.frame(1/30)}
      step(R.i(10,90));if(b.phase==='fight'&&R.chance(.25)){const L=b.units.filter(u=>u.s===0&&u.hp>0&&u.t!=='trk');if(L.length){bv.sel=R.pick(L);bv.hn=0;bv.frame(1/30)}}const L=btns(document.querySelector('#bt')).filter(e=>!/menu|skip|quit/.test(e.dataset.b||''));if(L.length&&R.chance(.5))tap(R.pick(L));if(bv.abil){b.ability(bv.abil,R.r(0,520),R.r(0,820));bv.abil=null}if(R.chance(.1)){bv.menu();const sk=document.querySelector('[data-b=skip]');if(sk)tap(sk)}await sleep(0);continue}
    if(U.gd){const s=U.gd.see(),cv=document.querySelector('#gd canvas'),b=cv.getBoundingClientRect(),pt=(k,x,y)=>cv.dispatchEvent(new PointerEvent('pointer'+k,{clientX:b.left+x,clientY:b.top+y,pointerId:1,bubbles:true,cancelable:true}));
      if(s.over){const e=document.querySelector('#gd [data-a=gdend]');if(e)tap(e);continue}if(R.chance(.004)){tap(document.querySelector('#gd [data-a=gdquit]'));continue}if(s.st==='pick'){const L=[...document.querySelectorAll('#gd .plays button')];if(L.length)tap(R.pick(L))}else if(R.chance(.12)){const x=R.r(0,b.width),y=R.r(0,b.height);pt('down',x,y);pt('move',x+R.r(-40,40),y);if(R.chance(.8))pt(R.chance(.1)?'cancel':'up',x,y)}for(let k=0;k<12&&U.gd;k++)U.gd.frame(1/30);continue}
    if(U.sim&&U.live&&mode!=='quick'&&U.sim.S.me&&U.sim.me.alive&&!U.modal&&R.chance(.003)){const s=U.sim,k=R.i(0,2);seen['force'+k]=1;if(k===0)s.civilWar(s.me,'a test');else if(!s.S.me.pass&&s.S.me.office==='head')s.leaderGone(s.me,R.pick(['age','ill','plot']));U.events(s.drain())}
    if(U.modal){const L=btns(document.querySelector('#md'));if(L.length)tap(R.pick(L));else{await sleep(30)}continue}
    if(mode==='quick'){const L=btns(document.querySelector('#ng'));const go=L.find(e=>e.dataset.a==='qgo');tap(R.chance(.2)&&go?go:R.pick(L));if(Object.keys(seen).length>60||i>1200)break;continue}
    if(U.sheet){const L=btns(document.querySelector('#sh')).concat(U.sheet.peek?btns(document.querySelector('#gm')):[]);if(L.length&&R.chance(.75))tap(R.pick(L));else U.shut();}
    else if(U.tab!=='world'){const L=btns(document.querySelector('#pn')).concat(R.chance(.15)?btns(document.querySelector('#gm')):[]);if(L.length)tap(R.pick(L));if(R.chance(.1))U.go('world')}
    else if(R.chance(.5)){const L=btns(document.querySelector('#gm'));tap(R.pick(L))}
    else if(R.chance(.3)){U.map.frame(.03,0);U.map.tap(R.r(0,innerWidth),R.r(150,innerHeight-150))}
    if(U.tab==='world'&&!U.modal&&U.live){U.spd=10;if(R.chance(.55))step(R.i(3,14))}
   }catch(e){E.push('STEP '+e.stack.split('\n').slice(0,5).join(' | '))}}
  for(let k=0;k<30&&U.bv;k++){U.bv.menu?.();const sk=document.querySelector('[data-b=skip]');if(sk)sk.click();await sleep(60)}
  await sleep(1500);U.dive=D0;console.error=oe;return{E:[...new Set(E)].slice(0,12),n:E.length,seen,i,day:U.sim&&U.sim.S.day,off:U.sim&&U.sim.S.me&&U.sim.S.me.office}},[r,mode,days,sd]);
 tot+=res.n;for(const k in res.seen)seenAll[k]=(seenAll[k]||0)+res.seen[k];console.log(`round ${r} ${mode}: ${res.i} steps, day ${res.day}, office ${res.off||'-'}, errors ${res.n}, ${Object.keys(res.seen).length} kinds`);for(const e of res.E)console.log('   ',e.slice(0,700))}
console.log('tapped:',Object.entries(seenAll).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+v).join(', '));const ks=await t.ev(()=>Object.keys(D.ui.ACT));console.log('never tapped:',ks.filter(k=>!seenAll[k]).join(', '));console.log('total errors',tot);await t.close()})()
