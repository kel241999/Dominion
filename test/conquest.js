const assert=require('node:assert/strict'),D=require('./eng')('new');
for(const mode of ['regional','world','defender']){
 const s=D.newGame({seed:'annex',me:0,shape:6}),S=s.S;
 const b=1,lands=s.own(b),army=S.armies.find(a=>a.n===b);
 assert(lands.length>3);army.r=S.N[2].cap;
 s.declare(mode==='defender'?1:0,mode==='defender'?0:1,['border']);
 const w=s.war(0,1);
 if(mode==='world'){w.world=true;w.B.push(2)}
 for(const x of lands.slice(1))s.capture(x,0);
 assert(!s.annex(w,b));lands[0].ctrl=3;assert(!s.annex(w,b));
 s.capture(lands[0],0);w.cf=100;assert(!s.annex(w,b));w.cf=0;
 w.civil={};assert(!s.annex(w,b));delete w.civil;
 assert(s.annex(w,b));assert(!s.annex(w,b));assert(!S.N[b].alive);
 assert(lands.every(x=>x.owner===0&&x.ctrl===0));assert(!S.armies.some(a=>a.n===b));
 assert(!s.war(0,b));assert.equal(!!s.war(0,2),mode==='world');
 for(let j=0;j<40;j++){s.step();s.drain();while(S.dec.length)s.decide(0)}
 console.log(mode,'passed');
}
{
 const s=D.newGame({seed:'annex',me:0,shape:6}),U=D.ui;
 s.declare(0,1,['border']);const w=s.war(0,1);
 let modal='',saved=false;
 Object.assign(U,{sim:s,vn:0,mine:()=>true,modalOpen:x=>modal=x,events(){},hud(){},panel(){},autosave(){saved=true},toast(){}});
 U.PN.mil_wars=()=>'';
 require('../new/horizonview');
 for(const x of s.own(1))x.ctrl=0;
 const args=['annex',String(w.id),'1'];
 assert(U.PN.mil_wars().includes('hz:'+args.join(':')));
 U.ACT.hz(args);assert(modal.includes('hz:'+args.join(':')+':yes'));
 const cap=s.S.R[s.n(1).cap];cap.ctrl=1;
 U.ACT.hz([...args,'yes']);assert(s.n(1).alive);
 cap.ctrl=0;saved=false;U.ACT.hz([...args,'yes']);assert(saved&&!s.n(1).alive);
 const restored=new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
 assert(!restored.n(1).alive&&restored.own(1).length===0);
 console.log('War panel, revalidation and save passed');
}
{
 const s=D.newGame({seed:'annex',me:0,shape:6});
 s.declare(0,1,['border']);const w=s.war(0,1);
 for(const x of s.own(1))x.ctrl=0;
 w.world=true;assert(!s.annex(w,1));w.world=false;
 const office=s.S.me.office;s.S.me.office='strat';assert(!s.annex(w,1));s.S.me.office=office;
 s.declare(2,1,['border']);assert(!s.annex(w,1));
 console.log('World treaty, office and simultaneous war safeguards passed');
}
