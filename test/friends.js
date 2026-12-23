/* Nobody is at war with you and devoted to you. node test/friends.js */
const D=require('./eng')('new');globalThis.window=globalThis.window||{};require('../new/store');let bad=0;const ok=(q,s)=>{if(!q)bad++;console.log((q?'ok   ':'FAIL ')+s)};
const world=seed=>{const s=D.newGame({seed,me:0,shape:7});s.drain();s.S.compacts=[];s.S.wars=[];for(const k in s.S.P)Object.assign(s.S.P[k],{al:0,na:0,tu:0,cr:null,sa:0,t:10});for(const n of s.S.N)n.neu=0;return s};
const like=(s,a,b,v)=>{s.S.O[a][b]=v};
/* 1. you attack a country that adores you */
{const s=world('f1'),i=1;like(s,i,0,99);like(s,0,i,80);s.declare(0,i,['ambition']);ok(s.S.O[i][0]<=-45,`the country you attack turns on you the same day (${s.S.O[i][0].toFixed(0)})`);ok(s.S.O[0][i]<=-36,'and your people do not like them either');
 for(let d=0;d<240;d++){s.step();s.drain();s.S.dec.length=0;if(!s.war(0,i))break}ok(!s.war(0,i)||s.S.O[i][0]<=-36,'nobody warms up while the war lasts')}
/* 2. a friend of yours is allied with your enemy, or in a bloc with it */
for(const how of['alliance','bloc','called in later']){let fought=0,out=0;for(let k=0;k<12;k++){const s=world('f2'+how+k),foe=1,fr=2;like(s,fr,0,80);like(s,fr,foe,75);like(s,foe,0,-60);
  if(how==='bloc')s.S.compacts=[{ids:[foe,fr,3],name:'Test Accord'}];else{const p=s.P(fr,foe);p.al=1;p.drillUntil=s.S.day+900}
  if(how==='called in later'){s.P(fr,foe).al=0;s.declare(0,foe,['ambition']);s.P(fr,foe).al=1;const w=s.war(0,foe);for(let q=0;q<8;q++){w.days=90;s.warDiplomacy(w)}}else s.declare(0,foe,['ambition']);
  if(s.war(0,fr))fought++;if(how==='bloc'&&!s.partners(foe).includes(fr))out++}
 ok(!fought,`a country devoted to you stays out when your enemy calls (${how}): ${12-fought} of 12`);if(how==='bloc')ok(out===12,'and leaves the bloc')}
/* 3. a country that only half likes you still stands by its best friend, and stops liking you */
{const s=world('f3'),foe=1,fr=2;like(s,fr,0,35);like(s,fr,foe,95);s.S.compacts=[{ids:[foe,fr,3],name:'Test Accord'}];s.declare(0,foe,['ambition']);ok(!!s.war(0,fr)&&s.S.O[fr][0]<=-36,`a loyal ally does come, and is no friend of yours after that (${s.S.O[fr][0].toFixed(0)})`)}
/* 4. rulers do not plan wars against somebody they like */
{const s=world('f4');like(s,1,0,-10);const a=s.casus(1,0).v;like(s,1,0,85);ok(s.casus(1,0).v<a-.9,'liking you keeps a ruler from attacking you')}
/* 5. a game saved before this rule */
{const s=world('f5'),foe=1,fr=2;like(s,fr,0,80);like(s,fr,foe,60);like(s,foe,0,70);s.S.wars.push({id:s.S.uid++,nm:'the Test War',A:[0],B:[foe,fr],why:['x'],goal:s.S.N[foe].cap,d:s.S.day,days:40,pt:0,ws:0,cas:{},bt:0});for(const f of[foe,fr])s.P(0,f).t=100;
 const t=D.revive(JSON.stringify(s.save()));t.modernize();const L=t.drain();ok(!t.war(0,fr)&&t.P(0,fr).tu>t.S.day,'the friend that was dragged in goes home, with a truce');ok(!!t.war(0,foe)&&t.S.O[foe][0]<=-36,`the one who really fights you is no longer called devoted (${t.S.O[foe][0].toFixed(0)})`);
 ok(L.some(e=>/Pulls Out/.test(JSON.stringify(e)))||t.S.news?.some(n=>/Pulls Out/.test(JSON.stringify(n))),'and the news says so');for(let d=0;d<720;d++){t.step();t.drain();t.S.dec.length=0}ok(true,'the world runs on for two years');
 const u=D.revive(JSON.stringify(t.save()));ok(u.S.day===t.S.day,'and saves and loads')}
/* 6. a whole world left alone: no friends at war, and still some wars */
{let wars=0,odd=0,n=0;for(let w=0;w<2;w++){const s=D.newGame({seed:'f6'+w,me:-1});s.drain();for(let d=0;d<25*360;d++){s.step();s.drain();if(d%30===0)for(const q of s.S.wars){n++;for(const i of q.A)for(const j of q.B)if(!q.civil&&(s.S.O[i][j]>8||s.S.O[j][i]>8))odd++}}wars+=Object.values(s.S.wn||{}).reduce((a,b)=>a+b,0)}ok(!odd,`no two enemies like each other in 50 years of history (${n} months of war looked at)`);ok(wars>=3,`there are still wars (${wars})`)}
if(bad){console.log(bad+' problems');process.exitCode=1}else console.log('friends passed');
