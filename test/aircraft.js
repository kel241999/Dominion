/* One helicopter must never take on a whole army again: everything a player sends at it can hurt it, it cannot hide beyond the
   edge of the field, and the enemy commander does not pour every upgrade into it.
   node test/aircraft.js */
const D=require('./eng')('new'),T=D.BU,G=(m,n)=>Array(n).fill(m);let bad=0;
const ok=(q,s)=>{if(!q)bad++;console.log((q?'ok   ':'FAIL ')+s)};
const side=(L,p)=>({units:L.map((t,i)=>({i:p+i,t,x:12,h:1})),res:0,name:p,col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1});
/* an empty field with only the units named here, and nobody else giving orders */
function stage(seed,quiet=true){
  const b=new D.Battle({seed,type:'field',terr:'plains',ground:'country',me:0,hard:1,hq:1,sides:[side(['inf'],'a'),side(['inf'],'e')]});b.start();
  b.units=[];for(const s of b.ros)for(const u of s)u.s=1;b.resv=[0,0];b.cd1.strike=1e9;if(quiet){b.supply=[0,0];b.inc=[0,0];b.brain=()=>{}}
  b.put=(t,s,x,y,mode='hold',f=1)=>{const u=b.mk(t,s,x,y,{i:-1,x:12,h:1},f);u.mode=mode;u.px=x;u.py=y;return u};
  b.run=(sec,f)=>{for(let k=0;k<sec*30;k++){b.phase='fight';b.win=null;b.mor=[100,100];b.step(1/30);b.drain();if(f&&f(k)===false)return k/30}return sec};
  return b}

/* 1. a tank: the gun on the roof hits aircraft, the shells of the main gun never do */
{const b=stage('roof'),t=b.put('arm',0,260,500),h=b.put('helo',1,260,420);h.dm=0;h.sp=0;const h0=h.hp;let aimed=0;b.run(6,()=>{if(t.tg===h)aimed++});
 ok(h.hp<h0*.85&&t.dd>0,`a tank wears a helicopter down: ${(100*(1-Math.max(0,h.hp)/h0)).toFixed(0)}% in 6 seconds`);
 ok(!aimed&&D.shellVs(t)[3]===0,'its main gun does not waste shells on aircraft');
 const c=stage('roof2'),u=c.put('arm',0,260,500),e=c.put('inf',1,260,410),k=c.put('helo',1,220,430);e.mx=e.hp=k.mx=k.hp=1e6;e.dm=k.dm=0;e.sp=k.sp=0;c.run(8);ok(e.hp<1e6-100&&k.hp<1e6-40,'it fires at the ground and at the sky at the same time');
 for(const [i,p] of D.UPG.arm.entries())for(const [j,x] of p.entries()){const q=c.put('arm',0,100,700);x[3](q);if(!(q.vs[3]>0))ok(false,'upgrade '+x[0]+' switches the roof gun off')}}

/* 2. everything with a gun does something to aircraft, and rockets find them */
{const no=['art','mortar','battery','med','trk','jug'],weak=Object.keys(T).filter(t=>!no.includes(t)&&!(T[t].vs[3]*T[t].dm*T[t].rt>=1.5||T[t].roof));ok(!weak.length,'every fighting unit can hurt aircraft'+(weak.length?': not '+weak:''));
 let hit=0,n=0;for(let i=0;i<6;i++){const b=stage('rocket'+i),r=b.put('rpg',0,260,520),h=b.put('helo',1,260,440,'adv');h.dm=0;h.mx=h.hp=1e6;const hurt=b.hurt;b.hurt=function(v,q,s,u){if(v===h&&u===r)hit++;return hurt.apply(this,arguments)};b.run(30);n+=b.stats[0].rockets}
 ok(n>20&&hit/n>.6,`rockets hit a circling helicopter: ${hit} of ${n}`)}

/* 3. the case from the bug report: one helicopter against a squad that is sent after it, up to the strongest the enemy can field */
const ARMY={tanks:['arm','arm','arm','inf','inf','rec'],infantry:['inf','inf','inf','inf','rifle','rifle'],mixed:['inf','inf','inf','arm','arm','rpg','def','rec','art']};
for(const kind of ['helo','air'])for(const [nm,L] of Object.entries(ARMY))for(const [k,up] of [[1.2,0],[1.5,1]]){let down=0,lost=0,wiped=0,time=0;const N=8;
 for(let i=0;i<N;i++){const b=stage('hunt'+i);L.forEach((t,j)=>b.put(t,0,90+(j%5)*85,600+Math.floor(j/5)*60,'adv'));const h=b.put(kind,1,200,60,'adv',k);if(up)D.UPG[kind][0][0][3](h);
  time+=b.run(150,q=>{if(q%45===0)for(const u of b.units)if(u.s===0&&u.hp>0)b.move(u,h.x,h.y);return h.hp>0&&b.units.some(u=>u.s===0&&u.hp>0)});const left=b.units.filter(u=>u.s===0&&u.hp>0&&!u.survivors).length;down+=h.hp<=0;lost+=L.length-left;wiped+=!left}
 const worst=kind==='air'&&up&&nm==='infantry',most=worst?.6:.34;/* foot soldiers alone against the strongest gunship may still have a hard time */ok(down>=(worst?N*.7:N-1)&&wiped<=(worst?1:0)&&lost/N<=L.length*most,`${T[kind].c===T.air.c?'gunship':'helicopter'} x${k}${up?' with an upgrade':''} against ${nm}: shot down ${down} of ${N} in ${(time/N).toFixed(0)}s, ${(lost/N).toFixed(1)} of ${L.length} lost`)}

/* 4. aircraft stay where they can be shot at, and nobody fires from beyond the edge */
{let out=0,far=0;for(const kind of ['helo','air','scout','swarm'])for(const mode of ['adv','hunt'])for(const [x,y] of [[260,40],[260,785],[30,410],[490,410],[30,40],[490,785]]){const b=stage('edge'+x+y),u=b.put('inf',0,x,y);u.mx=u.hp=1e6;u.dm=0;const h=b.put(kind,1,260,y<200?-12:y-120,mode);h.mx=h.hp=1e6;let was=false;const fire=b.fire;b.fire=function(a){if(a===h&&(a.y<-4||a.y>824))far++;return fire.apply(this,arguments)};
  b.run(25,()=>{const q=h.x>=0&&h.x<=520&&h.y>=0&&h.y<=820;if(q)was=true;else if(was)out++})}
 ok(!out&&!far,'aircraft fight inside the field'+(out||far?`: ${out} ticks outside, ${far} shots from there`:''))}

/* 5. the enemy commander spreads its upgrades */
{let most=0,others=0;for(let i=0;i<6;i++){const b=stage('upg'+i,false);b.supply=[0,9000];b.inc=[0,0];const L=[b.put('air',1,200,300),b.put('helo',1,320,300),b.put('arm',1,260,280),b.put('inf',1,220,260),b.put('def',1,300,260)];for(const u of L){u.dd=u.k==='air'?4000:0;u.ro=u.ro||{}}b.foeStrike=()=>{};b.aiPlace=()=>false;
  b.run(60);for(const u of L)if(u.k==='air')most=Math.max(most,u.up[0]+u.up[1]);else others+=u.up[0]+u.up[1]}
 ok(most<=1,`no enemy helicopter gets more than one upgrade (most seen ${most})`);ok(others>=12,`its other units still get theirs (${others})`)}
if(bad){console.log(bad+' problems');process.exitCode=1}else console.log('aircraft passed');
