// The Meridian file. It is offered, never forced: it opens only when the player sends expeditions, and it ends. The rest of the world does not wait for it.
(function(D){
'use strict';
const {choice,state,log,call,sway,heat,rival}=D.crisis2100,M=D.Sim.prototype,U=D.ui,C=D.clamp,E=U.esc;
const bl=(n,k,v)=>{if(n.blocs?.[k])n.blocs[k].s=C(n.blocs[k].s+v,0,100)};
const cash=(n,b)=>n.ec.tre>=b;
/* ---------- more things that can happen ---------- */
choice('Barges','A city on the water',(b,r)=>'Forty thousand people have tied their barges together off '+r+'. The sea took their town in '+b+'. They have a school, a clinic and nine days of food.',[
 ['Open the harbor','Spend $2B. Gain 4 stability. Rural voters are uneasy.',(s,n,b)=>{n.stab=C(n.stab+4,0,100);bl(n,'youth',5);bl(n,'rural',-5);sway(s,n,b,10);log(s,'The barges come in','By evening the school had a new address.','dip')},2],
 ['Supply them at sea','Spend 4 water. Improve relations.',(s,n,b)=>{n.hz.stock.water=Math.max(0,n.hz.stock.water-4);sway(s,n,b,7);heat(s,-4);log(s,'Water goes out on the tide','The barges stay where they are. So do the cameras.','dip')}],
 ['Tow them back','Rural voters approve. Relations suffer.',(s,n,b)=>{bl(n,'rural',6);bl(n,'youth',-7);sway(s,n,b,-14);heat(s,6);log(s,'The tow lines tighten','One barge played music the whole way home.','dip')}]
]);
choice('Harbor','The port that said no',(b,r)=>'The AI that runs the port at '+r+' will not load a shipment for '+b+'. It says the crates are weapons and its contract says food.',[
 ['Open the crates','Gain 3 chips. Somebody will be embarrassed.',(s,n,b)=>{n.hz.stock.chips+=3;sway(s,n,b,-8);log(s,'Food, it said','Under the rice there were guidance chips.','econ')}],
 ['Order it to load','Earn $2B in fees. The dockworkers walk out.',(s,n)=>{D.payIn(n,'contracts',2);bl(n,'work',-6);log(s,'The cranes move again','The port files a complaint. Nobody knows who should read it.','econ')}],
 ['Let it keep its word','Gain 8 influence. Shipping slows.',(s,n,b)=>{s.S.me.pc+=8;sway(s,n,b,-3);bl(n,'youth',4);log(s,'The port wins its case','Three more ports ask to see the contract.')}]
]);
choice('Shadow','Something is parked beside our satellite',b=>'A satellite of '+b+' has matched orbits with yours. It is close enough to touch. It has not moved in six days.',[
 ['Shine a light on it','Post the pictures. Lower tension, and annoy them.',(s,n,b)=>{sway(s,n,b,-4);heat(s,-6);s.S.me.pc+=5;log(s,'Everyone can see it now','It drifted away before breakfast.','tech')}],
 ['Park one beside theirs','Spend $1B. Raise tension. Cut their intelligence on you by 15.',(s,n,b)=>{b.intel[n.i]=C((b.intel[n.i]||0)-15,0,100);heat(s,12);log(s,'Two pairs of satellites','The four of them cross the terminator together.','tech')},1],
 ['Ask them about it','Improve relations a little.',(s,n,b)=>{sway(s,n,b,6);heat(s,-3);log(s,'A polite question','The answer took a day. It was one word long: maintenance.','dip')}]
]);
choice('Seed','The wheat is failing',(b,r)=>'A blight is moving through the vertical farms at '+r+'. The only seed that resists it is held in a vault in '+b+'.',[
 ['Buy the seed','Spend $3B. Gain 3 stability.',(s,n,b)=>{n.stab=C(n.stab+3,0,100);bl(n,'rural',4);sway(s,n,b,8);log(s,'The seed arrives by air','Farmers met the plane.','econ')},3],
 ['Print our own','Spend 4 chips. Farmers are proud of it.',(s,n)=>{n.hz.stock.chips=Math.max(0,n.hz.stock.chips-4);bl(n,'rural',7);n.pride=C(n.pride+4,-80,80);log(s,'A home-made harvest','It tastes a little of metal. Nobody complains.','econ')}],
 ['Ration bread','Lose 3 stability. Keep the money.',(s,n)=>{n.stab=C(n.stab-3,0,100);bl(n,'mid',-3);log(s,'One loaf each','The queues are quiet and very long.','econ')}]
]);
choice('Storm','The Sun is going to shout',()=>'Solar watch gives you nine hours. A storm will hit every satellite you own. You can sleep the fleet, or fly it through.',[
 ['Put the satellites to sleep','Lose 4 influence. Nothing burns.',(s,n)=>{s.S.me.pc-=4;log(s,'Two quiet days','People looked up and saw the aurora from their balconies.','tech')}],
 ['Fly through it','A coin toss: gain 8 influence, or lose 5 chips.',(s,n)=>{if(s.r.chance(.5)){s.S.me.pc+=8;log(s,'The fleet holds','Yours were the only maps working on the planet for two days.','tech')}else{n.hz.stock.chips=Math.max(0,n.hz.stock.chips-5);log(s,'Eleven satellites go dark','The replacements will take a season.','tech')}}],
 ['Warn everyone','Relations improve with a rival. Tension falls.',(s,n,b)=>{sway(s,n,b,12);heat(s,-12);log(s,'A warning in every language','Forty fleets went to sleep on the same minute.','dip')}]
]);
choice('Twin','There are two of her',()=>'Your minister gave a speech in the capital and another one abroad, at the same hour. One of them was a machine. She says neither was.',[
 ['Back the minister','Spend 6 influence. The middle class calms down.',(s,n)=>{s.S.me.pc-=6;bl(n,'mid',5);log(s,'She shows her coffee cup','The one abroad had no reflection.')}],
 ['Let a court decide','Gain 2 stability. It takes a while.',(s,n)=>{n.stab=C(n.stab+2,0,100);bl(n,'retire',3);log(s,'The case of the second speech','The judge asked both of them the same question.')}],
 ['Hire the machine','Students love it. Pensioners do not.',(s,n)=>{bl(n,'youth',7);bl(n,'retire',-6);log(s,'A second minister takes office','It is on time for everything. This is being held against it.')}]
]);
choice('Falling','An old station is coming down',(b,r)=>'A dead space station will fall in four days. Left alone, it lands in the sea near '+r+' or on a town in '+b+'.',[
 ['Push it to the sea','Spend $2B. A rival owes you one.',(s,n,b)=>{sway(s,n,b,16);heat(s,-10);log(s,'A bright line over the water','Children on both shores waved at it.','tech')},2],
 ['Break it up','The army is proud. Debris costs you 3 chips.',(s,n,b)=>{bl(n,'vet',6);n.hz.stock.chips=Math.max(0,n.hz.stock.chips-3);heat(s,8);log(s,'Shot down over the horizon','The pieces will pass overhead for a year.','war')}],
 ['Share the numbers and wait','Costs nothing today. It may land badly.',(s,n,b)=>{if(s.r.chance(.6))log(s,'It missed','A fishing boat brought home a window.','tech');else{sway(s,n,b,-12);heat(s,6);log(s,'It did not miss','A warehouse district, at night. It could have been worse.','tech')}}]
]);
choice('Orchard','The robots want Sunday off',(b,r)=>'The picking machines at '+r+' stop every seventh day. Nobody told them to. The harvest is down a seventh and the workers have started stopping too.',[
 ['Make it law','Lose $1B. Workers cheer. Gain 3 stability.',(s,n)=>{bl(n,'work',8);n.stab=C(n.stab+3,0,100);log(s,'A day off for everything','The trains ran. They voted on it.')},1],
 ['Reset the machines','Keep output. Lose the goodwill.',(s,n)=>{bl(n,'work',-6);D.payIn(n,'contracts',1);log(s,'Monday, every day','One machine kept a small pile of apples to itself.','econ')}],
 ['Study them','Gain 6 influence.',(s,n)=>{s.S.me.pc+=6;log(s,'Why the seventh day','They had read the calendars on the kitchen walls.','tech')}]
]);
const POOL=['Freight','Voice','Water','Relay','Barges','Harbor','Shadow','Seed','Storm','Twin','Falling','Orchard'];
/* a bag of twelve, so nothing comes back for a long time, and longer gaps once the opening is over */
M.nextCall2100=function(){const o=state(this),b=(o.bag||[]).filter(k=>POOL.includes(k));if(!b.length){const last=o.lastCall;b.push(...this.r.shuffle(POOL.filter(k=>k!==last)))}const k=b.pop();o.bag=b;o.lastCall=k;return k};
M.callGap2100=function(){const o=state(this);return o.handled<4?this.r.i(29,53):this.r.i(75,140)};
/* ---------- the file: one chapter for each expedition that comes home ---------- */
const chap=(k,title,story,opts)=>choice(k,title,story,opts.map(([a,b,way,act,cost])=>[a,b,(s,n,r,d)=>{const f=state(s).file??={ways:[]};f.ways.push(way);act(s,n,r,d)},cost]));
chap('File1','The Meridian file: under the south pole',()=>'The survey found tracks where nobody has ever landed. They lead to a hatch. The freight corridor that killed two satellites was closed to hide the flights that come here.',[
 ['Post what we found','Gain 8 influence. The carrier is finished.','open',(s,n)=>{s.S.me.pc+=8;heat(s,6);log(s,'A hatch on the Moon','By midnight there were eleven million theories and one photograph.','tech')}],
 ['Tell a rival first','Relations improve. You go down together.','shared',(s,n,b)=>{sway(s,n,b,14);heat(s,-8);log(s,'Two flags at one door','Both crews agreed not to touch the handle until the other was watching.','dip')}],
 ['Seal the report','Gain 3 chips of recovered hardware. Keep the secret.','closed',(s,n)=>{n.hz.stock.chips+=3;log(s,'The south pole is closed for maintenance','That is what the notice says.','tech')}]
]);
chap('File2','The Meridian file: the people nobody listed',()=>'Behind the hatch your base crew met forty people. A carrier left them there when it went bankrupt. They have grown wheat under lamps for six years. They have a mayor.',[
 ['Bring them home','Spend $3B. The country cries, in a good way.','open',(s,n)=>{n.pride=C(n.pride+10,-80,80);bl(n,'work',6);log(s,'Forty people and a mayor','She asked to keep the wheat.','tech')},3],
 ['Recognize their town','They stay. Water from the Moon arrives twice.','shared',(s,n)=>{n.hz.stock.water+=6;s.S.me.pc+=4;log(s,'The first town on the Moon','Population forty. One hotel, planned.','dip')}],
 ['Hire them, quietly','Gain $4B in ore. The story may get out.','closed',(s,n)=>{D.payIn(n,'contracts',4);if(s.r.chance(.5)){bl(n,'work',-8);log(s,'Somebody talked','The mayor held up a sheet of paper with forty names on it.')}else log(s,'The night shift','Ore comes down on time. Nobody asks who sends it.','econ')}]
]);
chap('File3','The Meridian file: a vote on Mars',()=>'The mission to Ares has been out of reach for most of a year. They held a vote. They will keep sending what they promised. They would like to stop taking orders.',[
 ['Let them choose','Gain 10 influence and a friend a long way off.','open',(s,n)=>{s.S.me.pc+=10;bl(n,'youth',6);log(s,'Mars governs itself','The first law was about dust.','pol')}],
 ['Share the charter','Several nations sign it. Tension falls sharply.','shared',(s,n,b)=>{sway(s,n,b,16);heat(s,-22);log(s,'One charter, many flags','The signing took nineteen minutes, each way.','dip')}],
 ['Hold them to the contract','Gain 6 chips. Pride at home, silence out there.','closed',(s,n)=>{n.hz.stock.chips+=6;bl(n,'vet',5);log(s,'Orders are orders','The reply arrived exactly on time and contained only numbers.','tech')}]
]);
chap('File4','The Meridian file: a light under the ice',()=>'The probe on Europa went through the ice and turned on its lamp. Something turned one on in return.',[
 ['Show the whole planet','Tension drops everywhere. Nobody sleeps.','open',(s,n)=>{heat(s,-30);n.pride=C(n.pride+14,-80,80);log(s,'It answered','For one evening there was nothing else to talk about.','tech')}],
 ['Hand it to all nations','Relations improve with every government.','shared',(s,n)=>{for(const b of s.live())if(b!==n)s.op(b.i,n.i,8);heat(s,-20);log(s,'A room with every flag in it','They agreed on the first question. It took eleven days.','dip')}],
 ['Turn off the lamp','Keep it to yourselves. Gain 8 chips of study.','closed',(s,n)=>{n.hz.stock.chips+=8;s.S.me.pc+=4;log(s,'The lamp goes out','Down there, the other one stayed on for a while.','tech')}]
]);
const ENDS={
 open:['You told people','You opened every door you found and let the whole world look in. It was loud, and it was messy, and nobody can close those doors again.'],
 shared:['You brought company','At every door you waited for somebody else to arrive. The things you found belong to everyone now, and so does the quarrel over them.'],
 closed:['You kept the key','You know more about what is out there than any government on Earth. Your successors will find a locked drawer and have to decide what you were thinking.'],
 mixed:['You decided as you went','You had no doctrine. You looked at each door and chose. Historians will argue about the pattern. There was not one.']};
const ending=f=>{const c={};for(const w of f?.ways||[])c[w]=(c[w]||0)+1;const k=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return k&&c[k]>=3?k:'mixed'};
choice('FileEnd','The Meridian file is closed',()=>{const f=state(U.sim)?.file;return ENDS[ending(f)][1]+' The network keeps running, the world keeps turning, and the country is still yours to lead.'},[
 ['Carry on','The game goes on. Gain 15 influence.',(s,n)=>{const o=state(s),k=ending(o.file);o.file.end=k;s.S.me.pc+=15;n.pride=C(n.pride+8,-80,80);log(s,'The Meridian file: '+ENDS[k][0].toLowerCase(),ENDS[k][1],'tech')}]
]);
/* a chapter waits until there is nothing else on the desk */
const day=M.dayParts;
M.dayParts=function*(){
 const d=this.S.day;yield* day.call(this);const S=this.S,o=S.orbit2100,n=this.me;
 if(d===S.day||!o||!n?.alive)return;
 /* a call that nobody answers does not wait forever */
 const L=S.dec.filter(x=>/^ax/.test(x.k));for(const x of L)x.at??=S.day;
 const old=!U.modal&&L.find(x=>S.day-x.at>40&&!/^axFile/.test(x.k));
 if(old){S.dec.splice(S.dec.indexOf(old),1);heat(this,10);n.stab=C(n.stab-2,0,100);if(S.me)S.me.pc=Math.max(0,S.me.pc-5);o.next=null;o.due=S.day+this.callGap2100();const b=this.n(old.a);if(b?.alive)this.op(b.i,n.i,-5);
  log(this,'Nobody picked up','The Meridian channel closed on its own. Tension is up, and people noticed that the capital said nothing.')}
 if(S.me?.office!=='head'||S.me.pass||S.me.side||S.dec.length||S.fights.some(f=>f.w))return;
 const stage=n.deepSpace?.stage||0,f=o.file,done=f?.ways.length||0;
 if(done<4&&stage>done&&S.day>=(o.fileDue||0)){const b=rival(this);if(b){o.fileDue=S.day+12;call(this,'File'+(done+1),b)}}
 else if(done>=4&&!f.end&&S.day>=(o.fileDue||0)){const b=rival(this);if(b){o.fileDue=S.day+12;call(this,'FileEnd',b)}}
};
const page=U.PN.mil_orbit2100;
U.PN.mil_orbit2100=()=>{const s=U.sim,o=state(s),f=o.file,n=s.me;if(!n)return page();
 const names=['Under the south pole','The people nobody listed','A vote on Mars','A light under the ice'],w={open:'You made it public',shared:'You shared it',closed:'You kept it'};
 return page()+'<h3>The Meridian file</h3><div class="card"><p>'+(f?.end?'<b>'+ENDS[f.end][0]+'.</b> '+ENDS[f.end][1]:'Each expedition that comes home opens a page. Fly them when it suits you, or never.')+'</p>'+names.map((t,i)=>'<p>'+(f?.ways[i]?'<b>'+E(t)+'</b> · '+w[f.ways[i]]:i<=(f?.ways.length||0)?E(['After the lunar survey','After the Moon base','After the flight to Mars','After Europa'][i]):'· · ·')+'</p>').join('')+'</div>'+
 '<div class="card"><p>Story calls: <b>'+(o.quiet?'Off':'On')+'</b>. '+(o.quiet?'Only the file can reach you.':'They come less often once the opening is over.')+'</p><button class="btn" data-a="axquiet">'+(o.quiet?'Turn calls on':'Turn calls off')+'</button></div>'};
U.ACT.axquiet=()=>{const o=state(U.sim);o.quiet=!o.quiet;U.panel();U.autosave(1)};
/* ---------- a photograph from your own battle, on Pulse ---------- */
const Sc=D.Scene3?.prototype;
if(Sc){const draw=Sc.draw;Sc.draw=function(){draw.call(this);const b=this.b,c=globalThis.G3?.canvas||D.G3?.canvas;if(!c||b.c.drill||b.phase!=='fight'||this.shots2>2||b.t<(this.shotAt??9))return;
 const u=b.units.filter(u=>u.hp>0&&b.t-(u.hit??-9)<1.2&&u.k!=='air');if(u.length<2)return;this.shotAt=b.t+14;this.shots2=(this.shots2||0)+1;
 try{const k=document.createElement('canvas'),w=320,h=150;k.width=w;k.height=h;const sx=c.width/this.v.w,sy=c.height/this.v.h,at=this.P(u[0].x,u[0].y,8),W=c.width*Math.min(1,this.v.land?.42:.74),H=W/w*h,X=C(at[0]*sx-W/2,0,c.width-W),Y=C(at[1]*sy-H*.55,0,c.height-H);k.getContext('2d').drawImage(c,X,Y,W,H,0,0,w,h);const url=k.toDataURL('image/jpeg',.62);if(url.length>3e3&&url.length<4e4)D.photo2100=url}catch(e){}}}
M.battlePhoto=function(won,where){const n=this.me,ch=this.S.pulse;if(!n||!ch||!D.photo2100)return false;const L=won?['We held. I am still shaking.','That is my unit. That is my actual unit.','Filmed from the ridge. They did it.']:['We tried. Please be kind.','I do not want to talk about it. Here is what it looked like.','They were everywhere.'];
 const row={id:++ch.id,n:n.i,d:this.S.day,author:'@frontline_'+(this.S.day%89+10),text:(where?where+'. ':'')+L[this.S.day%L.length],kind:'citizen',likes:900+this.S.day*37%4000,replies:[won?'Welcome home, all of you.':'Come home. That is an order from your mother.'],pic:D.photo2100};
 ch.posts.unshift(row);ch.posts.length=Math.min(80,ch.posts.length);D.photo2100=null;let k=0;for(const p of ch.posts)if(p.pic&&++k>3)delete p.pic;return true};
const apply=U.applyBattle;if(apply)U.applyBattle=function(f,side,o){const r=apply.apply(this,arguments);try{U.sim.battlePhoto(o.w===0,U.sim.S.R[f.r]?.nm)}catch(e){}return r};
const small=M.smallBattle;M.smallBattle=function(d,win,k){const r=small.apply(this,arguments);if(this.S.orbit2100)this.battlePhoto(win,this.S.R[d.r]?.nm);return r};
})(globalThis.D);
