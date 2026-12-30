/* ==== battle.js ==== */
/* battle: the tactical engine. Fixed steps, seeded, no DOM, so it can run headless for tests and AI-against-AI fights */
(function(D){'use strict';
const C=D.clamp,W=520,H=820,G=20,GX=W/G,GY=H/G,hyp=Math.hypot;
D.BW=W;D.BH=H;D.BG=G;
/* ar: 0 soft 1 light 2 heavy 3 air. vs: damage against each */
const T=D.BU={
 walker:{c:195,hp:360,sp:40,rg:132,dm:13,rt:2.5,ar:1,vs:[1,1,.78,.5],r:16,k:'trk',capture:2},
 marine:{c:115,hp:225,sp:31,rg:118,dm:8,rt:2.55,ar:0,vs:[1,.86,.44,.5],r:14,k:'swim',ward:55},
 scout:{c:85,hp:125,sp:76,rg:148,dm:3.5,rt:1.7,ar:3,vs:[1,.65,.2,.4],r:11,k:'air',spot:158,mark:.16},
 swarm:{c:145,hp:205,sp:72,rg:120,dm:10,rt:2.45,ar:3,vs:[1,1,.68,.25],r:15,k:'air',spl:27},
 ranger:{c:135,hp:205,sp:49,rg:115,dm:8,rt:2.85,ar:0,vs:[1,.86,.38,.45],r:13,k:'foot',capture:2,close:55},
 pathfinder:{c:95,hp:155,sp:44,rg:155,dm:10,rt:1.45,ar:0,vs:[1,.7,.25,.4],r:12,k:'foot',spot:190,mark:.22},
 seal:{c:125,hp:195,sp:42,rg:136,dm:8,rt:2.65,ar:0,vs:[1,.85,.36,.55],r:13,k:'swim',spot:128,mark:.18},
 delta:{c:145,hp:245,sp:37,rg:106,dm:9,rt:3.1,ar:0,vs:[1,.95,.52,.5],r:14,k:'foot',capture:2,close:68},
 inf:{c:60,hp:135,sp:25,rg:112,dm:5.6,rt:2.6,ar:0,vs:[1,.7,.22,.75],r:13,k:'foot'},
 /* roof: the main gun cannot point at aircraft, the machine gun on the roof can. dm each time it fires, rt times a second, rg reach */
 arm:{c:170,hp:540,sp:30,rg:142,dm:54,rt:.55,ar:2,vs:[.75,1.1,1,.5],spl:15,r:18,k:'trk',sh:340,roof:{dm:7,rt:2.8,rg:134}},
 def:{c:105,hp:430,sp:9,rg:134,dm:6.4,rt:5.4,ar:1,vs:[1,.8,.3,.8],r:17,k:'foot',ward:78},
 rec:{c:60,hp:150,sp:64,rg:152,dm:7,rt:2.4,ar:1,vs:[1,.85,.25,.6],r:14,k:'whl',spot:125},
 sup:{c:100,hp:230,sp:30,rg:92,dm:4,rt:2,ar:1,vs:[1,.7,.2,.4],r:16,k:'whl',feed:122},
 art:{c:170,hp:160,sp:14,rg:390,mn:95,dm:64,rt:.27,ar:1,vs:[1,1.05,.72,0],spl:46,r:17,k:'trk',sh:240,arc:1},
 air:{c:210,hp:300,sp:90,rg:128,dm:9.6,rt:3.5,ar:3,vs:[1,1.1,.75,.9],r:18,k:'air'},
 med:{c:80,hp:160,sp:35,rg:80,dm:3,rt:1.4,ar:0,vs:[1,.5,.1,.1],r:13,k:'foot',heal:108},
 trk:{c:0,hp:420,sp:14,rg:0,dm:0,rt:0,ar:1,vs:[0,0,0,0],r:17,k:'whl'},
 jug:{c:0,hp:3000,sp:12,rg:165,dm:46,rt:.8,ar:2,vs:[1,1.1,1,.15],spl:26,r:34,k:'trk',sh:300},
 /* armored carrier: drops a rifle squad at first contact, then covers it with an autocannon */
 ifv:{c:125,hp:340,sp:44,rg:124,dm:8.5,rt:2.4,ar:1,vs:[1,.95,.42,.8],r:16,k:'whl',carry:1},
 /* shoulder-fired rockets: punch through armor and bring down aircraft */
 rpg:{c:80,hp:125,sp:25,rg:150,dm:30,rt:.52,ar:0,vs:[.3,1.2,1.3,1.55],r:13,k:'foot',sh:330,spl:8}
};
/* two upgrade branches per unit, three steps each. Battle only */
D.UPG={
 inf:[[['Rocket teams','Hits armor and aircraft hard',70,u=>{u.vs=[1,1.2,1.15,1.2]}],['Tank hunters','More range, double damage to armor',130,u=>{u.vs=[1,1.5,2.3,1.5];u.rg*=1.15}]],[['Field drills','Fires 35% faster',60,u=>{u.rt*=1.35}],['Dug in','Takes 40% less damage while holding',110,u=>{u.dig=.6}]]],
 arm:[[['Reactive plating','+45% health',110,u=>{u.mx*=1.45;u.hp*=1.45}],['Spearhead','Faster, and hits 50% harder',190,u=>{u.sp*=1.4;u.dm*=1.5}]],[['Long gun','+25% range and damage',120,u=>{u.rg*=1.25;u.dm*=1.25}],['Twin cannon','Fires twice as fast',210,u=>{u.rt*=2}]]],
 def:[[['Flak mount','Shreds aircraft, longer reach',80,u=>{u.vs=[1,.9,.35,2.6];u.rg*=1.18}],['Storm battery','Slows everything it hits',150,u=>{u.slow=.5;u.dm*=1.25}]],[['Reinforced walls','+55% health, wider shield',85,u=>{u.mx*=1.55;u.hp*=1.55;u.ward*=1.25}],['Autocannon','Bites through armor',160,u=>{u.vs=[1.1,1.2,.95,u.vs[3]]}]]],
 rec:[[['Drone sweep','Wider spotting',50,u=>{u.spot*=1.5}],['Painted targets','Marked enemies take 35% more',110,u=>{u.mark=.35}]],[['Raider kit','Damage doubled',60,u=>{u.dm*=2}],['Ghost crew','Heals when not under fire',100,u=>{u.regen=9}]]],
 sup:[[['Ammo feed','Allies nearby fire even faster',90,u=>{u.fb=.42}],['Wide net','Bigger circle, faster orders',140,u=>{u.feed*=1.4;u.cdr=1}]],[['Engineers','Repairs twice as fast',80,u=>{u.fix=2}],['Field works','Allies nearby take 22% less',150,u=>{u.ward=u.feed;u.wv=.22}]]],
 art:[[['Airburst shells','Blast 40% wider',120,u=>{u.spl*=1.4}],['Firestorm','Leaves the ground burning',200,u=>{u.burn=1}]],[['Rapid breech','Fires 40% faster',110,u=>{u.rt*=1.4}],['Siege rounds','Double damage to armor',190,u=>{u.vs=[1,1.5,1.6,0]}]]],
 air:[[['Gun pods','Fires 25% faster',130,u=>{u.rt*=1.25}],['Loiter','+30% health, slowly repairs itself',190,u=>{u.mx*=1.3;u.hp*=1.3;u.regen=4}]],[['Rocket racks','Splash damage, bites into armor',140,u=>{u.spl=20;u.vs=[1,1.2,1.25,u.vs[3]]}],['Bombing run','Hits 40% harder',220,u=>{u.dm*=1.4}]]],
 med:[[['Triage tent','Heals 60% faster',70,u=>{u.hm=1.6}],['Second wind','Fallen infantry get up once',140,u=>{u.rev=1}]],[['Wide rounds','Bigger circle',60,u=>{u.heal*=1.4}],['Steady hands','Infantry nearby fire 20% faster',110,u=>{u.fb=.2;u.feed=u.heal;u.soft=1}]]]
};
const endurance=(u,f)=>{u.mx*=f;u.hp*=f};
D.UPG.walker=[
 [['Servo drive','+30% speed',80,u=>u.sp*=1.3],['Target tracking','+25% reach',145,u=>u.rg*=1.25],['Overclock','+45% fire rate',220,u=>u.rt*=1.45]],
 [['Insulation','Immune to signal jamming',90,u=>u.secure=1],['Self repair','Recover 8 HP/s when safe',150,u=>u.regen=8],['Anchor','+40% health and triple capture weight',215,u=>{endurance(u,1.4);u.capture=3}]]
];
D.UPG.ifv=[
 [['Run-flat tires','+30% speed',65,u=>u.sp*=1.3],['Slat armor','+40% health',125,u=>endurance(u,1.4)],['Twin autocannon','+40% fire rate',190,u=>u.rt*=1.4]],
 [['Smoke launchers','Takes 20% less fire',70,u=>u.dig=.8],['Second squad','Drops two squads',140,u=>u.carry=2],['Sky gunner','Triple damage to aircraft',185,u=>{u.vs=u.vs.slice();u.vs[3]*=3}]]
];
D.UPG.rpg=[
 [['Tandem warheads','+35% damage to armor',75,u=>{u.vs=u.vs.slice();u.vs[1]*=1.35;u.vs[2]*=1.35}],['Thermal sights','+20% reach',120,u=>u.rg*=1.2],['Top attack','+40% damage',190,u=>u.dm*=1.4]],
 [['Rapid reload','+35% fire rate',70,u=>u.rt*=1.35],['Air defense team','+60% damage to aircraft',130,u=>{u.vs=u.vs.slice();u.vs[3]*=1.6}],['Hunter-killer','+45% health, hits slow',185,u=>{endurance(u,1.45);u.slow=1}]]
];
D.UPG.marine=[
 [['Landing party','+30% speed',65,u=>u.sp*=1.3],['Push inland','+25% damage',120,u=>u.dm*=1.25],['Shock troops','Double capture weight',175,u=>u.capture=2]],
 [['Beach guard','+50% shield radius',65,u=>u.ward*=1.5],['Barricade','+40% health',125,u=>endurance(u,1.4)],['Strongpoint','35% shield and repairs',185,u=>{u.wv=.35;u.regen=6}]]
];
D.UPG.scout=[
 [['Wide lens','+30% scan radius',55,u=>u.spot*=1.3],['Live link','Marks add 29% damage',105,u=>u.mark=.29],['All seeing','Marks add 40%, +20% scan',170,u=>{u.mark=.4;u.spot*=1.2}]],
 [['Agility','+35% speed',55,u=>u.sp*=1.35],['Hardened','Immune to signal jamming',100,u=>u.secure=1],['Decoy','Shields allies nearby by 25%',175,u=>{u.ward=90;u.wv=.25}]]
];
D.UPG.swarm=[
 [['Cluster','+35% blast radius',90,u=>u.spl*=1.35],['Overload','Hits slow targets for 1s',145,u=>u.slow=1],['Cloudburst','+45% fire rate',205,u=>u.rt*=1.45]],
 [['Redundancy','+35% health',80,u=>endurance(u,1.35)],['Mesh link','Ignores jamming, +15% reach',150,u=>{u.secure=1;u.rg*=1.15}],['Raptor','Double damage to armor',215,u=>{u.vs=u.vs.slice();u.vs[2]*=2}]]
];
D.UPG.seal=[
 [['Sonar','+40% scan radius',75,u=>u.spot*=1.4],['Designator','Marks add 32% damage',135,u=>u.mark=.32],['Deep watch','+25% range, marks add 42%',190,u=>{u.rg*=1.25;u.mark=.42}]],
 [['Swimmer','+25% speed',65,u=>u.sp*=1.25],['Ghost tide','Recovers 8 HP/s after 3s safe',120,u=>u.regen=8],['Nightfall','+35% fire rate and health',195,u=>{u.rt*=1.35;endurance(u,1.35)}]]
];
D.UPG.delta=[
 [['Breach','Close bonus reaches 95',85,u=>u.close=95],['Shock team','Hits slow targets for 1s',150,u=>u.slow=1],['Blackout','+40% damage, +15% speed',215,u=>{u.dm*=1.4;u.sp*=1.15}]],
 [['Escort','Shields nearby allies by 20%',80,u=>u.ward=65],['Holdout','+45% health',140,u=>endurance(u,1.45)],['Sovereign','Triple capture weight, 30% shield',200,u=>{u.capture=3;u.wv=.3}]]
];
D.UPG.ranger=D.UPG.delta;
D.UPG.pathfinder=D.UPG.seal;
const finals={
 inf:[['Standoff','+25% range and damage',165,u=>{u.rg*=1.25;u.dm*=1.25}],['Last line','+45% health, heals when safe',155,u=>{endurance(u,1.45);u.regen=5}]],
 arm:[['Breakthrough','+35% damage, wider blast',240,u=>{u.dm*=1.35;u.spl*=1.8}],['Railgun','Double shot speed, +20% reach',255,u=>{u.sh*=2;u.rg*=1.2}]],
 def:[['Skywall','+30% reach and fire rate',205,u=>{u.rg*=1.3;u.rt*=1.3}],['Fortress','35% shield, repairs itself',205,u=>{u.wv=.35;u.regen=10}]],
 rec:[['Watchtower','+40% scan, +20% reach',155,u=>{u.spot*=1.4;u.rg*=1.2}],['Interceptor','Hits slow, +30% fire rate',165,u=>{u.slow=1;u.rt*=1.3}]],
 sup:[['Overdrive','Nearby fire rate +60%',195,u=>u.boost=.6],['Workshop','Double repairs, 32% shield',190,u=>{u.repair=(u.repair||1)*2;u.wv=.32}]],
 art:[['Shockwave','Blast slows for 3s, +20% radius',235,u=>{u.shock=3;u.spl*=1.2}],['Deadeye','Tighter aim, +35% damage',245,u=>{u.scatter=4;u.dm*=1.35}]],
 air:[['Air ace','+25% range, +30% speed',230,u=>{u.rg*=1.25;u.sp*=1.3}],['Tempest','Double blast, +20% damage',255,u=>{u.spl*=2;u.dm*=1.2}]],
 med:[['Field hospital','Double healing speed',180,u=>u.care=(u.care||1)*2],['Safe haven','20% shield in healing area',165,u=>u.ward=u.heal]]
};
for(const [t,paths] of Object.entries(finals))paths.forEach((x,i)=>D.UPG[t][i].push(x));
/* One strike slot. A commander trades coverage for specialization, retaining
   separate smoke and rally timers. Targeting never consumes combat RNG. */
D.ARSENAL={
  bomber:{n:'Stealth bomber',s:'Flying wing · wide saturation run.',cd:64,r:108,icon:'strike',color:'#9edbff'},
  strike:{n:'Airstrike',s:'Bomb a line across the field.',cd:42,r:62,icon:'strike',color:'#ffc978'},
  salvo:{n:'Guided rockets',s:'Scatter nine rockets over a wide area.',cd:45,r:90,icon:'salvo',color:'#ff936a'},
  lance:{n:'Lance missile',s:'Track one ground vehicle. Strong against heavy armor.',cd:34,r:70,icon:'lance',color:'#ffc978',miss:'Aim near an enemy vehicle'},
  cruise:{n:'Cruise missile',s:'Skims the ground and destroys one point. The heaviest single hit.',cd:46,r:58,icon:'cruise',color:'#ffd9a0'},
  fpv:{n:'Attack drones',s:'Six drones hunt six different targets on the ground.',cd:38,r:120,icon:'fpv',color:'#a8f0c0',miss:'Aim near enemy troops or vehicles'},
  pulse:{n:'EMP pulse',s:'Disable vehicles and aircraft for 6 seconds.',cd:30,r:112,icon:'bolt',color:'#78eaff',miss:'Aim near enemy vehicles or aircraft'},
  sky:{n:'Skyguard',s:'Launch interceptors at up to three aircraft.',cd:36,r:145,icon:'sky',color:'#b0acff',miss:'Aim near enemy aircraft'}
};
D.ABIL={...D.ARSENAL,smoke:{n:'Smoke',s:'Protect nearby units from incoming fire.',cd:32,r:78},rally:{n:'Rally',s:'Heal and boost your units.',cd:48,r:0}};
/* the sky changes how far you see and how fast you move. Same rules for both sides */
D.SKY={clear:{n:'Clear',s:''},rain:{n:'Heavy rain',s:'Vehicles bog down, gunships fly slower'},snow:{n:'Snowfall',s:'Men on foot move slower'},fog:{n:'Thick fog',s:'Nobody shoots as far. Recon still finds targets'},night:{n:'Night',s:'Shorter range for all but recon and artillery'},dust:{n:'Dust storm',s:'Gunships struggle and nobody shoots far'}};
D.skyFor=(terr,q,m)=>{/* m: month of the year, or undefined */const cold=m===undefined?.4:.5+.5*Math.cos(m/12*6.283),W={clear:5,rain:{plains:1.4,farm:1.4,forest:1.6,hills:1.2,marsh:1.8,mount:.5}[terr]||0,snow:({tundra:3,mount:2.2,hills:1,forest:.7,plains:.5,farm:.5}[terr]||0)*cold*1.6,fog:{marsh:1.4,hills:.9,forest:.7,plains:.4,farm:.4}[terr]||0,night:1.5,dust:terr==='desert'?2.4:0};return q.weighted(Object.keys(W),k=>W[k])};
T.mortar={...T.art,c:115,hp:145,sp:26,rg:248,mn:48,dm:32,rt:.55,spl:32,k:'swim',r:13};
T.battery={...T.art,c:195,hp:200,sp:16,rg:430,mn:110,dm:88,rt:.24,sh:320};
T.patrol={...T.seal,c:95,hp:180,sp:46,rg:128,dm:6,spot:155,mark:.12};
D.UPG.mortar=D.UPG.battery=D.UPG.art;D.UPG.patrol=D.UPG.seal;
T.rifle={...T.inf,k:'swim',hp:155,sp:32,dm:6,c:80,capture:2};
T.helo={...T.air,hp:215,sp:77,rg:136,dm:8.8,rt:2.95,c:165,vs:[1,1.1,1,.35]};
D.UPG.rifle=D.UPG.inf;D.UPG.helo=D.UPG.air;
/* An attack on you is made of the army on the card and its reserves. An infantry formation storms a city or a fort as three
   squads, riflemen, marines and rocket teams as two, anything else comes as one. Nobody appears from nowhere, and when the
   last of them is down the attack is over. */
const SQUADS=(t,ty)=>ty==='conv'?1:{inf:3,rifle:2,marine:2,rpg:2}[t]||1;D.squadsOf=SQUADS;
/* how strong one of their squads is next to one of yours, per battle type, before the odds are set. The last stand keeps its own tide */
const TIDE=D.TIDE={city:1,fort:1,conv:1,conq:1,last:1.26};
/* How strong each enemy squad is next to yours, so that the odds on the card are the odds on the field. Fitted on 4,286 battles
   with test/fairsample.js and test/fairfit.py. "you" is a relaxed player giving the orders, "gen" the generals on their own.
   Power counts the armies, their reserves and any column on the way. Taking command yourself is worth a little more than the card. */
const FAIR={you:{city:[12.97,-5.47,2.04,-5.78,0.39],fort:[15.61,-7.35,2.26,-6.57,-0.02],conq:[3.69,-4.89,3.3,-4.56,0.34],field:[0.61,-4.14,1.6,-1.56,0.24],skir:[-1.96,-6.11,1.07,0.05,0.85],conv:[5.92,-5.62,1.32,-3.61,0.14]},gen:{city:[10.41,-5.83,2.67,-5.74,0.92],fort:[14.99,-7.24,1.66,-5.71,-0.34],conq:[1.65,-3.72,2.24,-2.71,0.16],field:[-0.94,-4.12,1.78,-1.21,-0.14],skir:[-0.55,-6.02,0.61,0.07,0.3],conv:[2.92,-5.78,2.53,-3.9,-0.04]}};
/* the lie of the land: how much each battleground helps (+) or hurts (-) your side, in the order of D.GROUND */
const LIE={city:[0.02,0.0,0.16,0.26,-0.17,0.25,-0.02,-0.34,-0.06,0.01,0.17,0.06,-0.07],fort:[0.0,0.12,0.05,0.14,0.13,-0.29,-0.23,0.12,-0.02,0.13,0.33,-0.11,-0.24],conq:[-0.16,-0.07,0.28,-0.43,0.45,-0.25,0.31,0.09,-0.04,-0.19,-0.01,0.04,-0.13],field:[-0.18,0.06,0.15,-0.15,-0.07,-0.29,0.41,0.13,0.15,0.2,-0.05,-0.23,-0.01],skir:[0.07,-0.03,-0.11,-0.02,0.21,0.09,0.08,0.16,0.02,0.14,0.09,-0.49,-0.08],conv:[0.11,0.01,-0.13,-0.04,0.09,0.15,-0.06,-0.18,0.37,-0.0,-0.37,0.13,-0.02]};
/* checked on fresh battles, these two came out easier than the card, so they are stiffened */
const EASE={conq:-.6,skir:-.25};
D.fair=(ty,o,p0,p1,big,k,gen)=>{const f=FAIR[gen?'gen':'you'][ty],i=k&&D.GROUND?Object.keys(D.GROUND).indexOf(k):-1;o=C(o,.04,.96);if(!gen)o=1-Math.pow(1-o,1.35);
  return C(Math.exp((f[0]+(LIE[ty][i]||0)+f[2]*Math.log(Math.max(.5,p0))+f[3]*Math.log(Math.max(.5,p1))+f[4]*(big?1:0)-Math.log(o/(1-o))-(gen?0:EASE[ty]||0))/-f[1]),gen?.4:.55,gen?2.2:1.5)};
// Layout coordinates are normalized so the same terrain and orders work in both renderers.
// One old unit length now occupies 75% of its former map distance.
D.fieldScale=.75;
D.combatPlayback=.78;
class Battle{
  constructor(c){
    this.c=c;this.r=new D.Rng('b:'+c.seed);this.ty=c.type;this.t=0;this.phase='deploy';this.units=[];this.proj=[];this.ev=[];this.zones=[];this.fires=[];this.id=1;this.sel=null;this.stance=['def','adv'];this.kills=[0,0];this.lostN=[0,0];this.spent=[0,0];this.out=null;this.tk=0;
    const P=s=>D.sum(c.sides[s].units.map(u=>D.UNIT[u.t].pw*u.h*(1+u.x/190)))*(1+.055*(c.sides[s].tech||0))*(c.sides[s].ready||1)*(.6+.4*(c.sides[s].mor??1));
    this.pw=[P(0),P(1)];const q=C(Math.pow(Math.max(.5,this.pw[1])/Math.max(.5,this.pw[0]),.55),.62,1.6);this.ratio=q;/* when the odds are known, the other side is made as strong as they say */const more=s=>1.7*(c.sides[s].res||0)+(c.rein?.[s]?.7*D.sum(c.rein[s].units.map(u=>D.UNIT[u.t].pw*u.h)):0);const ro=Math.pow(Math.max(.5,this.pw[0])/Math.max(.5,this.pw[1]),1.75);this.hard=(c.hard||1)*(c.odds===undefined?q:D.fair(this.ty,c.odds==='pw'?C(ro/(1+ro)+.06,.35,.85):c.odds,(c.p0||this.pw[0])+more(0),this.pw[1]+more(1),c.big,D.groundFor?.(c,this.ty),c.me!==0));/* a fixed strength, for tests */if(c.hq)this.hard=c.hq;
    this.supply=[0,0];this.inc=[5,5];this.cd={strike:8,smoke:5,rally:10};this.cd1={strike:28,rally:30};this.warn=[];this.buff=[0,0];
    this.ros=[0,1].map(s=>c.sides[s].units.map(u=>({i:u.i,airBattery:u.airBattery,command:u.command,garrison:u.garrison,t:u.t,x:u.x,h:u.h,s:0,res:0})));
    this.resv=[c.sides[0].res||0,c.sides[1].res||0];
    this.sky=c.sky&&D.SKY[c.sky]?c.sky:'clear';this.map();this['init_'+this.ty]();if(c.endless)this.init_last();if(D.urban)D.urban.build(this);D.fieldInit(this);this.scenery();D.squads.init(this);if(D.urban)D.urban.init(this);this.flow={};this.ai=[0,1].map(s=>({t:.5+s*.4,n:0}));
    if(c.me!==0)this.autoDeploy(0);
  }
  emit(k,o){this.ev.push(Object.assign({k},o))}
  drain(){const e=this.ev;this.ev=[];return e}
  /* ---- ground ---- */
  cell(x,y){const a=C(Math.floor(x/G),0,GX-1),b=C(Math.floor(y/G),0,GY-1);return this.g[b*GX+a]}
  set(x,y,v){const a=Math.floor(x/G),b=Math.floor(y/G);if(a>=0&&b>=0&&a<GX&&b<GY)this.g[b*GX+a]=v}
  map(){
    const r=this.r,c=this.c,N=D.noise('bm'+c.seed),tr=c.terr||'plains',g=this.g=new Uint8Array(GX*GY),
      F={plains:.36,farm:.4,forest:.08,hills:.28,mount:.3,desert:.6,tundra:.4,marsh:.3}[tr],Hh={plains:.5,farm:.6,forest:.45,hills:.1,mount:.02,desert:.34,tundra:.4,marsh:.6}[tr],Rk={mount:.4,hills:.5,desert:.5}[tr]||.64;
    for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){const a=N.fbm(x*.13,y*.13,3),b=N.fbm(x*.1+40,y*.1,3),d=N.n2(x*.33+9,y*.33+9);g[y*GX+x]=b>Hh*.62?2:a>F*.62?1:d>Rk?7:tr==='marsh'&&N.n2(x*.2+70,y*.2)>.16?6:0}
    const L=this.ty==='field'||this.ty==='skir'||this.ty==='conq'?3:this.ty==='conv'?1:c.lanes||r.i(2,3);
    const end=this.ty==='city'?[260,762]:this.ty==='fort'?[260,600]:null;this.lanes=[];
    for(let k=0;k<L;k++){const x0=L===1?260+r.r(-60,60):60+(400/(L-1))*k+r.r(-26,26),P=[[x0,-30]],n=7;for(let j=1;j<n;j++){const t=j/n,y=-30+t*((end?end[1]:H+30)+30);let x=x0+Math.sin(t*5+k*2.1+r.f()*.8)*44+r.r(-20,20);if(end){const z=C((t-.55)/.45,0,1);x=D.lerp(x,end[0],z*.9)}P.push([C(x,36,W-36),y])}P.push(end?end.slice():[C(x0+r.r(-50,50),50,W-50),H+30]);this.lanes.push(spline(P))}
    this.river=null;const rv=c.river??r.chance(.3);if(rv&&this.ty!=='fort'){const y0=r.r(300,420),R=[];for(let x=-20;x<=W+20;x+=20)R.push([x,y0+N.fbm(x*.006,7,2)*150]);this.river=R;for(const[x,y]of R)for(let d=-18;d<=18;d+=9){this.set(x,y+d,3);this.set(x+10,y+d,3)}}
    this.bridges=[];for(const P of this.lanes){const w=P.pts.filter(([x,y])=>y>0&&y<H&&this.cell(x,y)===3);if(w.length){const a=w[0],b=w[w.length-1];this.bridges.push([(a[0]+b[0])/2,a[1],C(b[1]-a[1]+14,44,96),Math.atan2(b[0]-a[0],Math.max(30,b[1]-a[1]))])}}for(const P of this.lanes)for(const[x,y]of P.pts)for(const dx of[-9,0,9])if(y>0&&y<H)this.set(x+dx,y,5);
    this.houses=[];const town=(cx,cy,n,rad)=>{for(let i=0;i<n*4&&this.houses.length<90&&n>0;i++){const a=r.r(0,6.28),d=Math.sqrt(r.f())*rad,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d*.8;if(x<20||x>W-20||y<20||y>H-8)continue;const z=this.cell(x,y);if(z===5||z===3)continue;if(this.houses.some(h=>hyp(h[0]-x,h[1]-y)<27))continue;this.houses.push([x,y,r.i(13,21),r.i(12,19),r.i(0,3),r.r(-.3,.3)]);this.set(x,y,4);n--}};this.town=town;
    if(this.ty==='city')town(260,735,26,190);else if(this.ty==='conq'&&c.city){town(260,130,18,180);town(260,360,7,160)}else if(tr==='farm'||tr==='plains')town(r.r(90,430),r.r(330,520),5,60);
  }
  scenery(){const keep=[];if(this.core)keep.push([this.core.x,this.core.y,this.core.fort?98:52]);if(this.hq)for(const h of this.hq)keep.push([h.x,h.y,44]);if(this.posts)for(const p of this.posts)keep.push([p.x,p.y,36]);const r=this.r,c=this.c,tr=c.terr||'plains',g=this.g;
    for(const[kx,ky,R]of keep)for(let y=0;y<GY;y++)for(let x=0;x<GX;x++)if(hyp(x*G+10-kx,y*G+10-ky)<R&&[1,2,7,6].includes(g[y*GX+x]))g[y*GX+x]=0;this.houses=this.houses.filter(h=>!keep.some(k=>hyp(h[0]-k[0],h[1]-k[1])<k[2]));
    this.deco=[];const q=new D.Rng('dec'+c.seed);for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){const v=g[y*GX+x],cx=x*G+10,cy=y*G+10;if(v===1)for(let k=0;k<2;k++)this.deco.push(['t',cx+q.r(-9,9),cy+q.r(-9,9),q.r(8,13),q.i(0,2)]);else if(v===7)this.deco.push(['r',cx,cy,q.r(8,11),q.i(0,2)]);else if(v===6&&q.chance(.5))this.deco.push(['m',cx,cy,q.r(6,10),0]);else if(v===0&&q.chance(.035))this.deco.push(['b',cx,cy,q.r(4,7),q.i(0,2)])}
  }
  ok(x,y,k){const v=this.cell(x,y);return (v!==3||k==='swim'||k==='foot')&&v!==7}
  /* ---- objectives ---- */
  init_city(){this.core={x:260,y:762,hp:100,mx:100};this.supply=[470,0];this.wv=this.waves(this.c.big?6:5);this.zone=(x,y)=>y>250&&y<H-14;this.tmax=330;this.stance=['def','adv']}
  init_fort(){this.core={x:260,y:600,hp:100,mx:100,fort:1};this.supply=[520,0];this.left=this.c.len||155;this.wv=this.waves(5);this.zone=(x,y)=>hyp(x-260,y-600)<255&&y<H-14;this.tmax=400;for(const[x,y]of[[200,545],[320,545],[190,640],[330,640]])this.set(x,y,0)}
  init_conv(){this.supply=[430,0];this.trucks=6;this.arr=0;this.lostT=0;this.need=3;this.wv=this.waves(4);this.zone=(x,y)=>y>70&&y<H-14;this.tmax=260;const P=this.lanes[0];for(let i=0;i<6;i++){const u=this.mk('trk',0,P.pts[P.pts.length-1][0],H+10,{i:-1,x:0,h:1});u.lane=0;u.ls=-i*44;u.up=1;u.mode='truck'}}
  init_skir(){this.supply=[430,430];this.tix=[100,100];this.stance=['adv','adv'];const B=this.river&&this.bridges.length>2?this.bridges.slice().sort((a,b)=>a[0]-b[0]).slice(0,3).map(b=>[b[0],b[1]+b[2]/2-8]):null;this.posts=(B||[[112,415],[260,400],[408,415]]).map(([x,y])=>({x,y,v:0,o:-1}));this.fixPosts();this.zone=(x,y)=>y>540&&y<H-14;this.tmax=230}
  init_conq(){const b=this.c.big;this.supply=[560,260];this.inc=[6.5,4.5];this.posts=[[260+this.r.r(-70,70),572],[260+this.r.r(-90,90),345],[260,118]].map(([x,y])=>{if(this.river){const ry=this.river.reduce((b,p)=>Math.abs(p[0]-x)<Math.abs(b[0]-x)?p:b)[1];if(Math.abs(y-ry)<66)y=ry+(y>=ry?68:-68)}return{x,y,v:-1,o:1}});this.fixPosts();this.sec=0;this.left=b?325:290;this.zone=(x,y)=>y>660&&y<H-10;this.tmax=400;this.stance=['adv','def'];this.dug()}
  init_field(){this.supply=[640,640];this.mor=[100,100];this.hq=[{x:260,y:782},{x:260,y:38}];for(const h of this.hq)this.set(h.x,h.y,0);this.zone=(x,y)=>y>520&&y<H-10;this.tmax=375;/* a meeting in the open: both sides come on until somebody orders otherwise */this.stance=['adv','adv'];}
  fixPosts(){for(const p of this.posts){for(let dx=-20;dx<=20;dx+=20)for(let dy=-20;dy<=20;dy+=20){const z=this.cell(p.x+dx,p.y+dy);if(z===7||(z===3&&!this.river))this.set(p.x+dx,p.y+dy,0)}}}
  /* ---- units ---- */
  mk(t,s,x,y,u,f=1){/* a strong enemy sends better aircraft, but not one that takes on a whole army by itself: few things can reach it, so extra strength counts double up there */const B=T[t],S=this.c.sides[s],F=B.ar===3&&f>1?Math.sqrt(f):f,q=(1+(u.x||0)/190)*(1+.055*(S.alliedGear?.[u.i]?.tech??S.tech??0)),e={id:this.id++,t,s,x,y,px:x,py:y,a:s?Math.PI/2:-Math.PI/2,ta:s?Math.PI/2:-Math.PI/2,mx:B.hp*q*F,hp:B.hp*q*F*(u.h??1),sp:B.sp,rg:B.rg,dm:B.dm*q*F*C(.7+.3*(S.ready||1),.7,1.1),rt:B.rt,vs:B.vs,ar:B.ar,spl:B.spl||0,r:B.r*(f<1?.86:1),cd:this.r.f(),tg:null,mode:'hold',hold:0,up:[0,0],u:u.i??-1,rk:D.rank(u.x||0),x0:u.x||0,dd:0,k:B.k,ward:B.ward,feed:B.feed,spot:B.spot,heal:B.heal,mn:B.mn,arc:B.arc,sh:B.sh,wait:0,go:this.r.r(1,3),f,hit:0,fl:0,wk:this.r.f()*6};e.born=this.t;e.dm*=u.command||1;
    if(S.homeBase)e.dm*=1.15;if(u.airBattery){e.airBattery=true;e.vs=[...e.vs];e.vs[3]=2;e.rg*=1.4}e.jointEligible=S.services&&u.i>=0&&!u.res&&!u.garrison;if(e.jointEligible)e.dm*=D.joint(S.services,t);e.mark=B.mark;e.capture=B.capture;e.close=B.close;e.roof=B.roof;D.equip(this,e);
    if(!this.c.drill){
      for(const stat of ['sp','rg','r','mn','spl','ward','feed','spot','heal'])if(e[stat])e[stat]*=D.fieldScale;
      e.dm*=.82;
    }
    this.units.push(e);return e}
  waves(n){/* the enemy's own formations, light ones first, with its reserves in the later waves */
    const r=this.r,S=this.c.sides[1],L=S.units.slice(),out=[];
    L.sort((a,b)=>T[a.t].c-T[b.t].c+r.r(-60,60));const A=L.flatMap(u=>Array(SQUADS(u.t,this.ty)).fill(0).map(()=>[u,1]));
    for(let i=0;i<this.resv[1];i++)A.splice(r.i(A.length>>1,A.length),0,[{i:-1,t:r.weighted(['inf','rec','arm'],t=>({inf:5,rec:2,arm:1})[t]),x:0,h:1},1]);this.resv[1]=0;/* a handful of militia fills out a tiny raid */while(A.length<5)A.push([{i:-1,t:'inf',x:0,h:.8},1]);
    n=Math.min(n,Math.max(2,A.length>>1));const w=[...Array(n)].map((_,i)=>.7+i*.15),tot=D.sum(w);let k=0;
    for(let i=0;i<n;i++){const m=i===n-1?A.length-k:Math.max(1,Math.round(A.length*w[i]/tot));out.push(r.shuffle(A.slice(k,k+m)));k+=m}
    /* a rich or well-armed enemy sends its juggernaut last, in place of two squads */const z=out[n-1];if(((S.tech||0)>=3||this.c.big)&&z.length>3)z.splice(z.length>>1,2,[{i:-1,t:'jug',x:0,h:1},.8]);
    this.wi=-1;this.gapW=this.ty==='conv'?16:this.ty==='fort'?14:15;this.next=2.5;this.q=[];this.qt=0;return out}
  spawnWave(){this.wi++;const w=this.wv[this.wi];this.q=w.slice();this.qt=0;this.next=this.gapW+w.length*.35;this.emit('wave',{n:this.wi+1,of:this.wv.length,big:w.some(z=>z[0].t==='jug')});if(this.wi>0){this.supply[0]+=30+this.wi*9}}
  spawnOne([u,f]){const r=this.r;let e;const m=this.c.endless?TIDE.last*this.hard*(1+this.wi*.05):TIDE[this.ty]*this.hard*(1+this.wi*.03);
    if(this.ty==='conv'){const s=r.chance(.5)?-14:W+14,y=r.r(120,640);e=this.mk(u.t,1,s,y,u,f*m);e.mode='hunt'}
    else{const l=r.i(0,this.lanes.length-1),P=this.lanes[l].pts[0];e=this.mk(u.t,1,P[0],P[1]-10,u,f*m);e.lane=l;e.ls=0;e.lo=r.r(-17,17);e.mode=e.k==='air'?'hunt':'lane'}
    e.sw=1;e.sp*=u.t==='def'?2.1:e.k==='air'?1:1.35;e.pay=Math.round(C(T[u.t].c*f*.24,3,60)+(u.t==='jug'?90:0));return e}
  dug(){/* the defenders of a conquest map: the army on the card, dug in around three sectors, the heavy ones deepest */
    const r=this.r,L=this.ros[1].filter(u=>!u.s),per=[.28,.34];while(L.length<5)L.push({i:-1,t:'inf',x:0,h:.8});L.sort((a,b)=>T[a.t].c-T[b.t].c+r.r(-90,90));let k=0;
    this.posts.forEach((p,i)=>{const n=i===2?L.length-k:Math.max(1,Math.round(L.length*per[i]));for(let z=0;z<n;z++){const u=L[k++];if(u.s!==undefined)u.s=1;for(let q=0;q<60;q++){const a=r.r(0,6.28),d=r.r(16,(u.t==='art'?95:78)+Math.max(0,q-30)*2),x=C(p.x+Math.cos(a)*d*1.35,24,W-24),y=C(p.y+Math.sin(a)*d*.8,18,H);if(!this.ok(x,y)||this.units.some(o=>hyp(o.x-x,o.y-y)<25))continue;const e=this.mk(u.t,1,x,y,u,this.hard*TIDE.conq);e.sec=i;e.pay=Math.round(T[u.t].c*.3);break}}})}
  /* enemy squads still to beat: on the field, on the way and in reserve */
  foes(){let n=Math.max(0,this.resv[1])+(this.q?this.q.length:0);for(const u of this.units)if(u.s===1&&u.hp>0)n++;if(this.wv)for(let i=this.wi+1;i<this.wv.length;i++)n+=this.wv[i].length;if(this.ty==='field'||this.ty==='skir')n+=this.ros[1].filter(u=>!u.s).length;return n}
  canPlace(t,x,y,s=0){if(s===0&&!this.zone(x,y))return'Outside your zone';if(T[t].k!=='air'&&!this.ok(x,y,T[t].k))return this.cell(x,y)===3?'Too deep':'Too rocky';if(this.units.some(o=>o.s===s&&o.hp>0&&hyp(o.x-x,o.y-y)<(T[t].r+o.r)*.82))return'Too close to another unit';return''}
  roster(s=0){const o={};for(const u of this.ros[s]){const z=o[u.t]||(o[u.t]={n:0,best:0});if(!u.s){z.n++;z.best=Math.max(z.best,D.rank(u.x))}}return o}
  deploy(t,x,y,s=0){const c=T[t].c;let u=this.ros[s].filter(u=>u.t===t&&!u.s).sort((a,b)=>b.x*b.h-a.x*a.h)[0];const res=!u&&D.reserveUnit(t)&&this.resv[s]>0;const cost=res?Math.round(c*1.3):c;if(!u&&!res)return'None left';if(this.supply[s]<cost)return'Not enough supply';const e=this.canPlace(t,x,y,s);if(e)return e;
    if(res){this.resv[s]--;u={i:'r'+this.id,t,x:this.gift&&s===0?this.gift.vx:0,h:1,s:0,res:1};this.ros[s].push(u)}u.s=1;this.supply[s]-=cost;this.spent[s]+=cost;const z=this.mk(t,s,x,y,u,s===1&&(this.ty==='field'||this.ty==='skir')?this.hard:1);z.f=1;z.ro=u;z.pay=Math.round(c*.32);if(this.stance[s]==='adv')z.mode='adv';this.emit('drop',{x,y,s,t});return z}
  cost(t,s=0){const h=this.ros[s].some(u=>u.t===t&&!u.s);return h?T[t].c:D.reserveUnit(t)&&this.resv[s]>0?Math.round(T[t].c*1.3):0}
  upg(u){return D.UPG[u.t]?D.UPG[u.t].map((p,i)=>u.up[i]<p.length?{i,tier:u.up[i]+1,n:p[u.up[i]][0],s:p[u.up[i]][1],c:p[u.up[i]][2],lock:u.up[1-i]>=2&&u.up[i]>=1}:null):[]}
  buyUp(u,i){if(!u||u.hp<=0||this.phase==='end'||!this.units.includes(u))return false;const o=this.upg(u)[i];if(!o||o.lock||this.supply[u.s]<o.c)return false;this.supply[u.s]-=o.c;this.spent[u.s]+=o.c;u.up[i]++;const k=u.hp/u.mx;D.UPG[u.t][i][u.up[i]-1][3](u);u.hp=Math.max(u.hp,u.mx*k);this.emit('up',{x:u.x,y:u.y});return true}
  direct(u,key,points){
    D.squads.order(this,u);u.job=null;u.routeStops=null;u.way=null;u.manualHold=key==='hold';
    u.hold=0;u.px=u.x;u.py=u.y;
    if(key!=='route'){
      u.mode=u.manualHold?'hold':({adv:'adv',def:'hold',ret:'ret'}[this.stance[u.s]]||'hold');
      return;
    }
    u.mode='move';u.routeStops=points.slice();u.way=[];
    for(const [x,y] of points){
      u.way.push(...(u.k==='air'?[[x,y]]:this.find(u.px,u.py,x,y,u.k)));
      u.px=x;u.py=y;
    }
  }
  move(u,x,y){D.squads.order(this,u);x=C(x,14,W-14);y=C(y,14,H-12);if(u.k!=='air'&&!this.ok(x,y,u.k)){let b=null,m=1e9;for(let i=0;i<GX*GY;i++){const v=this.g[i];if(v===3||v===7)continue;const cx=(i%GX)*G+10,cy=Math.floor(i/GX)*G+10,d=hyp(cx-x,cy-y);if(d<m){m=d;b=[cx,cy]}}[x,y]=b}u.px=x;u.py=y;u.way=u.k==='air'?[[x,y]]:this.find(u.x,u.y,x,y,u.k);u.mode='move';u.hold=0}
  order(s,m){this.stance[s]=m;for(const u of this.units)if(u.s===s&&u.hp>0&&u.mode!=='truck'&&u.mode!=='gone'){D.squads.order(this,u);if(m==='def'){u.mode='hold';u.px=u.x;u.py=u.y;u.way=null}else if(m==='adv'){u.mode='adv';u.way=null}else{u.mode='ret';u.way=null}}}
  targets(k,x,y,s=0){
    const a=D.ARSENAL[k];if(!a?.miss)return [];
    const dist=u=>hyp(u.x-x,u.y-y);
    const list=this.units.filter(u=>u.s!==s&&u.hp>0&&u.y>=0&&u.y<=H&&!(u.ls<0)&&(u.ar>0||k==='fpv')&&
      (k==='pulse'||(k==='sky')===(u.ar===3))&&dist(u)<=a.r);
    return list.sort((a,b)=>dist(a)-dist(b)).slice(0,k==='lance'?1:k==='sky'?3:k==='fpv'?6:list.length);
  }
  ability(k,x,y,s=0){
    const a=D.ABIL[k],strike=D.ARSENAL[k],slot=strike?'strike':k;
    if(k==='bomber'&&!this.c.sides[s].bomber)return false;
    if(this.phase!=='fight'||!a||!Number.isFinite(x+y)||x<0||x>W||y<0||y>H)return false;
    if(s===0&&this.cd[slot]>0)return false;
    if(k==='paraDrop'&&!D.dropSites(this,x,y))return false;
    const targets=this.targets(k,x,y,s);
    if(a.miss&&!targets.length)return false;
    if(s===0){
      this.cd[slot]=a.cd*(this.units.some(u=>u.s===0&&u.cdr&&u.hp>0)?.75:1)*(this.gift?this.gift.cd:1);
      if(strike)this.strikeTimer=this.cd[slot];
    }
    if(strike){
      const count=this.stats[s].weapons??={};count[k]=(count[k]||0)+1;
    }
    if(["salvo","lance","cruise"].includes(k)&&this.cover?.[1-s]&&this.r.chance(this.cover[1-s])){this.emit("intercept",x,y);this.blockedAt=this.t;return true}
    if(strike&&D.launchSupport?.(this,k,x,y,s))return true;
    if(k==='bomber'){
      for(let i=-5;i<=5;i++){
        const t=.5+(i+5)*.08;
        this.proj.push({x:x+i*23-150,y:y-390,tx:x+i*21,ty:y+i*9+(i%2)*20,t,T:t,dm:139,spl:52,s,vs:[1,1.16,1,0],bomb:1})
      }
      this.emit('wing',{x,y,s});
    }else if(k==='strike'){
      for(let i=-3;i<=3;i++)this.proj.push({x:x+i*24-200,y:y-420,tx:x+i*22+this.r.r(-6,6),ty:y+i*8+this.r.r(-6,6),t:.55+(i+3)*.09,T:.55+(i+3)*.09,dm:105*(s===0&&this.gift?this.gift.bomb:1),spl:42,s,vs:[1,1.1,.9,0],bomb:1});
      this.emit('jet',{x,y,s});
    }else if(k==='smoke'){
      this.zones.push({k,x,y,r:a.r,t:9,s});this.emit(k,{x,y});
    }else if(k==='rally'){
      this.buff[s]=9;
      for(const u of this.units)if(u.s===s&&u.hp>0&&u.t!=='trk')u.hp=Math.min(u.mx,u.hp+u.mx*.14);
      this.emit(k,{s});
    }else if(k==='pulse'){
      for(const u of targets)u.offline=this.t+6;
      this.emit(k,{x,y,r:a.r,count:targets.length});
    }else{
      const rocket=(tx,ty,i,dm,spl,vs,g)=>{
        const T=.55+i*.12;
        this.proj.push({x:C(x+(i%2?1:-1)*(85+i*11),0,W),y:s?-20:H+20,
          tx,ty,t:T,T,dm,spl,s,vs,bomb:1,weapon:k,g});
      };
      if(k==='cruise'){
        this.proj.push({x:C(x+(x<W/2?170:-170),0,W),y:s?-30:H+30,tx:x,ty:y,t:1.7,T:1.7,dm:400,spl:58,s,vs:[1,1.1,.95,0],bomb:1,weapon:k});
      }else if(k==='fpv')targets.forEach((u,i)=>{
        this.proj.push({x:C(x+(i-2.5)*46,0,W),y:s?-24-i*9:H+24+i*9,tx:u.x,ty:u.y,t:1.5+i*.16,T:1.5+i*.16,dm:118,spl:17,s,vs:[1,1.2,1.05,0],bomb:1,weapon:k,g:u});
      });else if(k==='salvo'){
        for(let i=0;i<9;i++){
          const d=i?56:0,theta=i*Math.PI*.75;
          rocket(x+d*Math.cos(theta),y+d*Math.sin(theta),i,72,39,[1.25,1,.5,0]);
        }
      }else targets.forEach((u,i)=>rocket(u.x,u.y,i,k==='sky'?205:325,18,k==='sky'?[0,0,0,1]:[.15,.82,1.25,0],u));
      this.emit('launch',{x,y,r:a.r,weapon:k});
    }
    return true;
  }
  /* ---- pathing on the grid ---- */
  wt(v,k){return v===3&&k==='foot'?2.8:k==='swim'&&(v===3||v===6)?1:v===3||v===7?99:k==='trk'?[1,2.2,1.5,0,/* round a house, not through it */5,.8,2,99,1.9][v]:k==='whl'?[1,2,1.5,0,4.4,.65,2.2,99,2.1][v]:[1,1.15,1.2,0,1.05,.85,1.5,99,1.25][v]}
  field(x,y,k){const key=Math.floor(x/G)+','+Math.floor(y/G)+k;if(this.flow[key])return this.flow[key];const d=new Float32Array(GX*GY).fill(1e9),q=[Math.floor(C(y,0,H-1)/G)*GX+Math.floor(C(x,0,W-1)/G)];d[q[0]]=0;for(let h=0;h<q.length;h++){const u=q[h],ux=u%GX,uy=(u-ux)/GX;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const vx=ux+a,vy=uy+b;if(vx<0||vy<0||vx>=GX||vy>=GY)continue;const v=vy*GX+vx,w=this.wt(this.g[v],k);if(w>50)continue;const c=d[u]+w*(a&&b?1.41:1);if(c<d[v]-1e-4){d[v]=c;q.push(v)}}}if(Object.keys(this.flow).length>96)this.flow={};return this.flow[key]=d}
  find(ax,ay,bx,by,k){const f=this.field(bx,by,k),P=[];let x=Math.floor(ax/G),y=Math.floor(ay/G);for(let i=0;i<90;i++){let b=f[y*GX+x],nx=x,ny=y;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const vx=x+a,vy=y+c;if(vx<0||vy<0||vx>=GX||vy>=GY)continue;const v=f[vy*GX+vx];if(v<b){b=v;nx=vx;ny=vy}}if(nx===x&&ny===y)break;x=nx;y=ny;P.push([x*G+10,y*G+10])}if(P.length)P[P.length-1]=[bx,by];else P.push([bx,by]);return P.filter((p,i)=>i%2||i===P.length-1)}
  start(){if(this.phase!=='deploy')return;D.squads.start(this);this.phase='fight';this.emit('start');if(this.c.me!==0||this.c.auto0)this.order(0,this.stance[0]);if(this.c.drill)for(const u of this.units.filter(u=>u.drill))this.hurt(u,u.mx*4,1,null)}
  goal(s){/* where an advancing side heads */
    if(this.ty==='conq')return s===0?this.posts[Math.min(this.sec,2)]:this.posts[Math.min(this.sec,2)];
    if(this.ty==='field')return this.hq[1-s];
    if(this.ty==='skir'){return null}
    return s?this.core:null}
}
function spline(P){const pts=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let k=0;k<10;k++){const t=k/10,t2=t*t,t3=t2*t,f=q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3);pts.push([f(0),f(1)])}}pts.push(P[P.length-1].slice());let L=0;const len=[0];for(let i=1;i<pts.length;i++){L+=hyp(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);len.push(L)}return{pts,len,L}}
D.spline=spline;
D.along=(P,s)=>{if(s<=0)return[P.pts[0][0],P.pts[0][1],Math.PI/2];let i=1;while(i<P.len.length-1&&P.len[i]<s)i++;const a=P.pts[i-1],b=P.pts[i],t=(s-P.len[i-1])/Math.max(.01,P.len[i]-P.len[i-1]);return[a[0]+(b[0]-a[0])*Math.min(1,t),a[1]+(b[1]-a[1])*Math.min(1,t),Math.atan2(b[1]-a[1],b[0]-a[0])]};
const M=Battle.prototype;
/* ---- one fixed tick ---- */
M.step=function(dt){
  if(this.phase!=='fight')return;this.t+=dt;this.tk++;if(this.tk%15===0)D.fieldTick(this);const U=this.units;if(this.tk%60===0&&this.t>8&&this.oops)this.oops();
  for(const k in this.cd)if(this.cd[k]>0)this.cd[k]=Math.max(0,this.cd[k]-dt);for(const k in this.cd1)this.cd1[k]-=dt;for(const w of this.warn){w.t-=dt;if(w.t<=0)this.ability(this.c.sides[1].bomber?'bomber':'strike',w.x,w.y,1)}this.warn=this.warn.filter(w=>w.t>0);
  for(let s=0;s<2;s++){this.supply[s]+=this.inc[s]*dt;if(this.buff[s]>0)this.buff[s]-=dt}
  const rf=this.c.rein;if(rf)for(let s=0;s<2;s++){const q=rf[s];if(q&&!q.in&&this.t>=q.t){q.in=1;
   const services=this.c.sides[s].services;
   if(services){
    const prev=new Set(services);for(const u of q.units)services.add(D.service(u.t));
    for(const e of this.units)if(e.s===s&&e.jointEligible)e.dm*=D.joint(services,e.t)/D.joint(prev,e.t);
   }
   this.supply[s]+=110;if(s===0)for(const u of q.units)this.ros[0].push({i:u.i,t:u.t,x:u.x,h:u.h,command:u.command,s:0,res:0,re:1});else if(this.wv){for(const u of q.units.slice(0,3))this.q.push([{i:-1,t:u.t,x:u.x,h:u.h},1])}else this.resv[1]+=Math.min(3,q.units.length);this.emit('relief',{s,nm:q.nm,n:q.units.length})}}
  this.zones=this.zones.filter(z=>(z.t-=dt)>0);
  for(const f of this.fires){f.t-=dt;f.q=(f.q||0)-dt;if(f.q<=0){f.q=.5;for(const u of U)if(u.s!==f.s&&u.hp>0&&u.ar<3&&hyp(u.x-f.x,u.y-f.y)<f.r)this.hurt(u,7*(u.ar===2?.4:1),f.s,null)}}this.fires=this.fires.filter(f=>f.t>0);
  if(this.wv){if(this.q.length){this.qt-=dt;if(this.qt<=0){this.spawnOne(this.q.shift());this.qt=this.c.endless?C(.5-this.wi*.03,.22,.6):.8}}else if(this.wi<this.wv.length-1){this.next-=dt;const clear=!U.some(u=>u.s===1&&u.hp>0);if(clear&&this.next>6)this.next=6;if(this.next<=0)this.spawnWave()}}
  if(this.wv)this.rush=this.wi>=this.wv.length-1&&!this.q.length&&U.filter(u=>u.s===1&&u.hp>0).length<7;
  D.squads.tick(this,dt);
  /* auras */
  if(this.tk%6===0){for(const u of U){u.fb=0;u.wd=0;u.mk=0}
    for(const a of U){if(a.hp<=0||a.offline>this.t||a.assist)continue;if(a.feed)for(const u of U)if(u.s===a.s&&u!==a&&u.hp>0&&(!a.soft||u.ar===0)&&(u.x-a.x)**2+(u.y-a.y)**2<a.feed**2){u.fb=Math.max(u.fb,a.boost||(a.t==='sup'?(a.up[0]?.42:.25):.2));if(a.t==='sup'&&u.ar&&u.ar<3&&u.hp<u.mx)u.hp=Math.min(u.mx,u.hp+1.3*(a.repair||1)*(a.up[1]?2:1))}
      if(a.ward)for(const u of U)if(u.s===a.s&&u!==a&&(u.x-a.x)**2+(u.y-a.y)**2<a.ward**2)u.wd=Math.max(u.wd,a.wv||.2);
      if(a.heal)for(const u of U)if(u.s===a.s&&u.ar===0&&u.hp>0&&u.hp<u.mx&&(u.x-a.x)**2+(u.y-a.y)**2<a.heal**2){u.hp=Math.min(u.mx,u.hp+1.7*(a.care||1)*(a.up[0]?1.6:1));if(this.tk%30===0)this.emit('heal',{x:u.x,y:u.y})}
      if(a.spot&&!D.jammedDrone(this,a))for(const u of U)if(u.s!==a.s&&u.hp>0&&(u.x-a.x)**2+(u.y-a.y)**2<a.spot**2)u.mk=Math.max(u.mk,a.mark||.12)}}
  for(const u of U)if(u.hp>0){if(u.roof)this.roofGun(u,dt);this.unit_(u,dt)}
  this.separate(U);
  for(const p of this.proj){if(p.weapon&&p.g?.hp>0){p.tx=p.g.x;p.ty=p.g.y}p.t-=dt;if(p.t<=0)this.land(p)}this.proj=this.proj.filter(p=>p.t>0);
  this.units=U.filter(u=>u.hp>0||u.dead<.01);for(const u of this.units)if(u.hp<=0)u.dead=1;
  if(this.c.me!==0||this.c.auto0)this.brain(0,dt);this.brain(1,dt);this.rules(dt);
};
// At most 53px overlap even for two juggernauts. Reuse 64px bins for
// crowded battles and retain the simple pass on small fields.
function repel(field,a,b){
 if((a.k==='air')!==(b.k==='air'))return;
 const dx=b.x-a.x,dy=b.y-a.y,m=(a.r+b.r)*.78,d2=dx*dx+dy*dy;
 if(d2>=m*m)return;
 const d=Math.sqrt(d2)||.1,p=(m-d)*.5*(a.s===b.s?.35:.16)/d,ax=dx*p,ay=dy*p;
 const ma=a.mode==='hold'?.15:1,mb=b.mode==='hold'?.15:1;
 if(a.k==='air'||field.ok(a.x-ax*ma,a.y-ay*ma)){a.x-=ax*ma;a.y-=ay*ma}
 if(b.k==='air'||field.ok(b.x+ax*mb,b.y+ay*mb)){b.x+=ax*mb;b.y+=ay*mb}
}
M.separate=function(U){
 if(U.length<36){
  for(let i=0;i<U.length;i++){
   const a=U[i];if(a.hp<=0||a.t==='trk')continue;
   for(let j=i+1;j<U.length;j++)if(U[j].hp>0)repel(this,a,U[j]);
  }
  return;
 }
 const bins=this.bins??=Array.from({length:11*15},()=>[]);
 for(const bin of bins)bin.length=0;
 for(let i=U.length-1;i>=0;i--){
  const u=U[i];if(u.hp<=0)continue;
  const k=12+C(Math.floor(u.x/64),0,8)+11*C(Math.floor(u.y/64),0,12);
  if(u.t!=='trk')for(let y=k-11;y<=k+11;y+=11)for(let j=y-1;j<=y+1;j++){
   const bin=bins[j];for(let p=0;p<bin.length;p++)repel(this,u,bin[p]);
  }
  bins[k].push(u);
 }
};
M.spd=function(u){const K=this.sky;if(u.k==='air')return u.sp*(K==='rain'?.8:K==='dust'?.62:1);const v=this.cell(u.x,u.y),w=v===4?1.6:this.wt(v,u.k);return u.sp*(K==='rain'&&u.k!=='foot'?.86:K==='snow'&&u.k==='foot'?.84:1)*(w>50?.5:1/w)*(u.slw>this.t?.5:1)*(this.buff[u.s]>0?1.15:1)};
M.go=function(u,x,y,dt){const dx=x-u.x,dy=y-u.y,d=hyp(dx,dy);if(d<1)return true;const v=this.spd(u)*dt;u.a=turn(u.a,Math.atan2(dy,dx),dt*(u.k==='foot'?9:4.5));const k=Math.min(1,v/d),nx=u.x+dx*k,ny=u.y+dy*k;if(u.k==='air'||this.ok(nx,ny,u.k)||!this.ok(u.x,u.y,u.k)){u.x=nx;u.y=ny}else if(this.ok(nx,u.y,u.k))u.x=nx;else if(this.ok(u.x,ny,u.k))u.y=ny;u.wk+=v;u.mv=this.t;return d<=v+1};
const turn=(a,b,m)=>{let d=(b-a+Math.PI*3)%(Math.PI*2)-Math.PI;return a+C(d,-m,m)};D.turn=turn;
/* An aircraft circles what it shoots at, but inside the field: beyond the edge nothing could aim at it. Where the circle would leave the field it turns back. */
M.orbit=function(u,g,r,da,dt){
  const a=Math.atan2(u.y-g.y,u.x-g.x),at=s=>[g.x+Math.cos(a+da*s)*r,g.y+Math.sin(a+da*s)*r],ok=p=>p[0]>=16&&p[0]<=W-16&&p[1]>=16&&p[1]<=H-16;
  let s=u.orb||1,p=at(s);
  if(!ok(p)){const q=at(-s);if(ok(q)){s=-s;p=q}else{s=Math.sin(Math.atan2(H/2-g.y,W/2-g.x)-a)<0?-1:1;p=at(s);p=[C(p[0],16,W-16),C(p[1],16,H-16)]}u.orb=s}
  this.go(u,p[0],p[1],dt);
};
M.unit_=function(u,dt){
  if(u.offline>this.t||u.assist)return;
  if(u.t==='trk')return this.truck(u,dt);
  if(u.t==='battery')this.batteryGuard(u,dt);
  u.cd-=dt;u.think=(u.think||0)-dt;if(u.regen&&this.t-u.hit>3)u.hp=Math.min(u.mx,u.hp+u.regen*dt);
  if(u.think<=0||(u.tg&&u.tg.hp<=0)){u.think=.28+this.r.f()*.12;u.tg=this.pick(u)}
  const g=u.tg;let mv=true;
  if(g){const d=hyp(g.x-u.x,g.y-u.y);u.ta=turn(u.ta,Math.atan2(g.y-u.y,g.x-u.x),dt*(u.arc?3:7));/* nobody shoots from beyond the edge, where nothing could shoot back */if(u.cd<=0&&u.y>=-4&&u.y<=H+4)this.fire(u,g,d)}else u.ta=turn(u.ta,u.a,dt*3);
  if(D.squads.steer(this,u,dt))return;
  const hurtOut=!u.routeStops&&!u.manualHold&&u.hp<u.mx*.2&&!u.sw&&!u.dig&&u.mode!=='ret'&&this.phase==='fight';
  if(hurtOut&&!u.brk){u.brk=1;if(this.r.chance(.5)){u.mode='ret';this.emit('say',{x:u.x,y:u.y,x2:'Falling back',s:u.s})}}
  switch(u.mode){
    case'hold':{u.hold+=dt;const v=!u.manualHold&&!g&&(this.hq||this.ty==='conq'&&u.s===1&&!u.guard)&&this.nearFoe(u);if(v)this.drift(u,v.x,v.y,dt);else if(hyp(u.px-u.x,u.py-u.y)>26&&u.k!=='air')this.go(u,u.px,u.py,dt);if(u.k==='air'&&!g){const a=this.t*.7+u.id;this.go(u,u.px+Math.cos(a)*16,u.py+Math.sin(a)*16,dt)}break}
    case'move':if(!u.way||!u.way.length){u.mode='hold';u.px=u.x;u.py=u.y;break}if(this.go(u,u.way[0][0],u.way[0][1],dt)||hyp(u.way[0][0]-u.x,u.way[0][1]-u.y)<9){
      const stop=u.way.shift();
      if(u.routeStops?.length&&stop[0]===u.routeStops[0][0]&&stop[1]===u.routeStops[0][1]){
        u.routeStops.shift();if(!u.routeStops.length){u.routeStops=null;u.manualHold=true}
      }
    }break;
    case'lane':{const L=this.lanes[u.lane];if(g){if(u.wait>0){u.wait-=dt;mv=false;if(u.wait<=0)u.go=this.r.r(2,4)}else{u.go-=dt;if(u.go<=0&&u.t!=='jug')u.wait=u.ar===2?this.r.r(.4,1):this.r.r(.8,2)}}
      if(!this.rush){if(u.t==='art'&&u.ls>L.L*.36&&(u.park=(u.park||0)+dt)<16)mv=false;if((u.t==='sup'||u.t==='med')&&u.ls>L.L*.6&&(u.park=(u.park||0)+dt)<9)mv=false}
      if(mv){u.ls+=this.spd(u)*dt*(g&&u.ar===2?.7:1);const[x,y,a]=D.along(L,u.ls),ox=Math.cos(a+1.571)*u.lo,oy=Math.sin(a+1.571)*u.lo;u.a=turn(u.a,a,dt*5);u.x+=(x+ox-u.x)*Math.min(1,dt*5);u.y+=(y+oy-u.y)*Math.min(1,dt*5);u.wk+=this.spd(u)*dt;u.mv=this.t}
      if(this.core&&hyp(u.x-this.core.x,u.y-this.core.y)<(this.core.fort?52:40)){this.breach(u)}break}
    case'hunt':{const c=this.quarry(u);if(!c){break}const d=hyp(c.x-u.x,c.y-u.y);if(c===this.core&&d<42){this.breach(u);break}if(c===this.core&&u.k!=='air'||d>u.rg*(u.k==='air'?.62:.7)){if(u.k==='air')this.go(u,c.x,c.y,dt);else this.drift(u,c.x,c.y,dt)}else if(u.k==='air')this.orbit(u,c,u.rg*.6,.2+dt*.55,dt);break}
    case'adv':{const o=this.ty==='skir'?this.post(u):this.goal(u.s);if(!o)break;const d=hyp(o.x-u.x,o.y-u.y),stop=u.arc?u.rg*.72:(u.t==='sup'||u.t==='med')?70:26+(u.id%4)*9;
      if(u.k==='air'){if(g)this.orbit(u,g,u.rg*.65,.3,dt);else if(d>40)this.go(u,o.x,o.y,dt);break}
      if(g&&!u.arc){if(u.wait>0){u.wait-=dt;if(u.wait<=0)u.go=this.r.r(1,2.4)}else{u.go-=dt;if(u.go<=0)u.wait=u.ar===2?this.r.r(.8,1.6):this.r.r(1.6,3.4);else if(d>stop)this.drift(u,o.x,o.y,dt)}}else if(d>stop&&!(u.arc&&g))this.drift(u,o.x,o.y,dt);break}
    case'ret':{const y=u.s?-24:H+24;if(u.k==='air')this.go(u,u.x,y,dt);else this.drift(u,C(u.x,40,W-40),u.s?8:H-8,dt);if(u.s?u.y<14:u.y>H-16){u.hpOut=u.hp/u.mx;this.leave(u)}break}
  }
};
/* in the open field, holding troops go to a fight close to their post or at their command post, then come back */
M.nearFoe=function(u){if(u.k==='air'||u.arc||u.t==='med'||u.t==='sup')return null;const q=this.hq?.[u.s];let b=null,m=150;for(const v of this.units)if(v.s!==u.s&&v.hp>0&&v.k!=='air'&&v.y>0&&v.y<H){const d=Math.min(hyp(v.x-u.px,v.y-u.py),q?hyp(v.x-q.x,v.y-q.y)+50:1e9);if(d<m){m=d;b=v}}return b};
M.leave=function(u){if(u.ro){u.ro.end=u.hp/u.mx;u.ro.out=1;u.ro.dd=(u.ro.dd||0)+u.dd}u.hp=0;u.dead=1;u.gone=1};
M.drift=function(u,x,y,dt){const f=this.field(x,y,u.k),cx=C(Math.floor(u.x/G),0,GX-1),cy=C(Math.floor(u.y/G),0,GY-1);let b=1e9,bx=x,by=y;if(hyp(x-u.x,y-u.y)>34){for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){if(!a&&!c)continue;const vx=cx+a,vy=cy+c;if(vx<0||vy<0||vx>=GX||vy>=GY)continue;const v=f[vy*GX+vx]+(a&&c?.2:0);if(v<b){b=v;bx=vx*G+10;by=vy*G+10}}}this.go(u,bx,by,dt)};
M.quarry=function(u){if(this.ty==='conv'){let b=null,m=1e9;for(const v of this.units)if(v.s!==u.s&&v.hp>0){const d=hyp(v.x-u.x,v.y-u.y)-(v.t==='trk'&&v.ls>0?150:0)-(v.ls<0?-999:0);if(d<m){m=d;b=v}}return b}let b=null,m=u.k==='air'?260:0;for(const v of this.units)if(v.s!==u.s&&v.hp>0){const d=hyp(v.x-u.x,v.y-u.y);if(d<m){m=d;b=v}}return b||this.core};
M.post=function(u){const P=this.posts;if(u.po===undefined||this.tk%90===u.id%90){const n=P.map((p,i)=>this.units.filter(v=>v.s===u.s&&v.hp>0&&v.po===i).length);let b=0,m=1e9;P.forEach((p,i)=>{const d=hyp(p.x-u.x,p.y-u.y)*.4+n[i]*38+(p.o===u.s?70:0);if(d<m){m=d;b=i}});u.po=b}return P[u.po]};
M.truck=function(u,dt){const L=this.lanes[0];const bl=this.units.find(v=>v.t==='trk'&&v!==u&&v.hp>0&&v.ls>u.ls&&v.ls-u.ls<36);const near=this.units.some(v=>v.s===1&&v.hp>0&&v.k!=='air'&&hyp(v.x-u.x,v.y-u.y)<34);if(!bl)u.ls+=u.sp*dt*(near?.45:1);const p=D.along(L,L.L-u.ls);if(u.ls>0){u.a=turn(u.a,p[2]+Math.PI,dt*6);u.x=p[0];u.y=p[1]}else{u.x=p[0];u.y=H+20}if(u.ls>=L.L-34){this.arr++;this.emit('safe',{x:u.x,y:24});u.hp=0;u.dead=1;u.gone=1;this.supply[0]+=25}};
M.breach=function(u){const k=this.core,d=u.t==='jug'?34:C(T[u.t].c*u.f*.16+1.5,2,14);k.hp=Math.max(0,k.hp-d);this.emit('breach',{x:u.x,y:u.y,d:Math.round(d)});u.br=1;u.hp=0;u.dead=1;u.gone=1};
/* ---- shooting ---- */
// Independent gun keeps covering the missile dead zone during reloads.
M.batteryGuard=function(u,dt){
  u.gunCD=(u.gunCD||0)-dt;
  if(u.gunCD>0)return;
  let target,range=110;
  for(const v of this.units){
    if(v.s===u.s||v.hp<=0||v.ar>=3||v.x<=0||v.y<=0||v.y>=H)continue;
    const d=hyp(v.x-u.x,v.y-u.y);
    if(d<=range){target=v;range=d}
  }
  u.gunCD=target?.5:.2;
  if(!target)return;
  this.emit('shot',{x:u.x,y:u.y,tx:target.x,ty:target.y,t:'inf',s:u.s,a:Math.atan2(target.y-u.y,target.x-u.x),r:u.r});
  this.hurt(target,u.dm*.09*[1,.65,.2][target.ar],u.s,u);
};
/* The machine gun on the roof of a tank: all it has against aircraft, and it works by itself while the main gun does something else. */
M.roofGun=function(u,dt){
  u.roofCD=(u.roofCD||0)-dt;if(u.roofCD>0||u.offline>this.t)return;
  const r=this.r,F=D.focusOf?.(this,u.s);let g=null,m=u.roof.rg;
  for(const v of this.units){if(v.s===u.s||v.hp<=0||v.ar!==3||v.y<-4||v.y>H+4)continue;const d=hyp(v.x-u.x,v.y-u.y);if(d>u.roof.rg)continue;const z=d-(v===F?200:0);if(z<m){m=z;g=v}}
  if(!g){u.roofCD=.2;return}
  const d=hyp(g.x-u.x,g.y-u.y);u.roofCD=1/(u.roof.rt*D.fieldRate(this,u)*(1+(u.fb||0)+(this.buff[u.s]>0?.3:0)))*r.r(.9,1.1);
  let miss=.06+.12*(d/u.roof.rg)**2;for(const z of this.zones)if(z.k==='smoke'&&z.s!==u.s&&hyp(z.x-g.x,z.y-g.y)<z.r)miss=.58;
  const hit=!r.chance(miss);this.emit('shot',{x:u.x,y:u.y,tx:g.x+(hit?0:r.r(-15,15)),ty:g.y+(hit?0:r.r(-15,15)),t:'rec',s:u.s,a:Math.atan2(g.y-u.y,g.x-u.x),r:u.r,g:g.id,hit,air:true,roof:1});
  if(hit)this.hurt(g,u.roof.dm*u.vs[3]*(u.dm/T[u.t].dm),u.s,u);
};
/* what the main gun does to each kind of target. A tank's shells do nothing to what flies over it */
D.shellVs=u=>u.roof?[u.vs[0],u.vs[1],u.vs[2],0]:u.vs;
M.pick=function(u){let b=null,m=1e9;const K=this.sky,rg=u.rg*(this.cell(u.x,u.y)===2&&u.k!=='air'?1.14:this.cell(u.x,u.y)===4&&u.ar===0&&u.k!=='air'?1.1:1)*(u.t==='rec'||u.t==='seal'||u.t==='pathfinder'||u.t==='scout'||u.arc?1:K==='night'||K==='fog'?.88:K==='dust'?.9:1);
  if(u.arc){let s=-1;const L=[];for(const v of this.units)if(v.s!==u.s&&v.hp>0&&v.ar<3&&v.x>0&&v.y>0&&v.y<H){const d=(v.x-u.x)**2+(v.y-u.y)**2;if(d<rg*rg&&d>(u.mn||0)**2)L.push(v)}for(let i=0;i<Math.min(9,L.length);i++){const v=L[Math.floor(i*L.length/Math.min(9,L.length))];let n=0;for(const w of L)if((w.x-v.x)**2+(w.y-v.y)**2<(u.spl*1.1)**2)n+=u.vs[w.ar]*(w.t==='jug'?3:1);if(n>s){s=n;b=v}}return b}
  for(const v of this.units){if(v.s===u.s||v.hp<=0||v.ls<0)continue;const e=u.roof&&v.ar===3?0:u.vs[v.ar];if(!e)continue;if(v.y<-4||v.y>H+4)continue;const dx=v.x-u.x,dy=v.y-u.y,d2=dx*dx+dy*dy;if(d2>rg*rg)continue;
    const inCover=v.ar!==3&&this.cell(v.x,v.y)===4;
    const siege=inCover&&D.urban?.heavy(u)&&D.urban.houseAt(this,u.x,u.y)!==D.urban.houseAt(this,v.x,v.y);
    const z=Math.sqrt(d2)-e*46+(inCover?(siege?-58:15):0)-(v.t==='rpg'&&u.ar===2?22:0)-(v.hp<v.mx*.35?14:0)+(v.t==='trk'?-30:0);if(z<m){m=z;b=v}}return b};
M.fire=function(u,g,d){const r=this.r;u.cd=1/(u.rt*D.fieldRate(this,u)*(1+(u.fb||0)+(this.buff[u.s]>0?.3:0)))*r.r(.9,1.1);u.fl=this.t;let miss=.1;for(const z of this.zones)if(z.k==='smoke'&&(hyp(z.x-g.x,z.y-g.y)<z.r&&z.s!==u.s))miss=.58;
  const far=u.sh?d/u.sh*(u.arc?2.1:1):0;u.dd+=0;
  if(u.sh){const sp=u.arc?(u.scatter||16):5;this.proj.push({x:u.x,y:u.y,tx:g.x+(g.mv===this.t&&u.arc?Math.cos(g.a)*g.sp*far*.6:0)+r.r(-sp,sp),ty:g.y+(g.mv===this.t&&u.arc?Math.sin(g.a)*g.sp*far*.6:0)+r.r(-sp,sp),t:far,T:far,dm:u.dm,spl:u.spl||10,s:u.s,vs:D.shellVs(u),arc:u.arc,u,g:u.arc?null:g,burn:u.burn,shock:u.shock});this.emit(u.arc?'boomout':'cannon',{x:u.x,y:u.y,a:u.ta,r:u.r})}
  else{const hit=!r.chance(miss);this.emit('shot',{x:u.x,y:u.y,tx:g.x+(hit?0:r.r(-16,16)),ty:g.y+(hit?0:r.r(-16,16)),t:u.t,s:u.s,a:u.ta,r:u.r});if(hit){const q=u.dm*u.vs[g.ar]*(d<=u.close?1.3:1);this.hurt(g,q,u.s,u);if(u.slow)g.slw=Math.max(g.slw||0,this.t+1);if(u.spl)for(const v of this.units)if(v!==g&&v.s!==u.s&&v.hp>0&&v.ar<3&&hyp(v.x-g.x,v.y-g.y)<u.spl)this.hurt(v,q*.6,u.s,u)}}};
M.land=function(p){if(D.screen(this,p))return;D.squads.blast(this,p);this.emit('boom',{x:p.tx,y:p.ty,r:p.spl,big:p.bomb||p.arc});if(p.burn){this.fires.push({x:p.tx,y:p.ty,r:p.spl*.8,t:4.5,s:p.s})}
  const exposed=this.units.length;
  if(p.g&&p.g.hp>0&&hyp(p.g.x-p.tx,p.g.y-p.ty)<26)this.hurt(p.g,p.dm*p.vs[p.g.ar],p.s,p.u);
  for(let i=0;i<exposed;i++){const v=this.units[i];if(v===p.g||v.s===p.s||v.hp<=0||(p.weapon&&!p.vs[v.ar]))continue;const d=hyp(v.x-p.tx,v.y-p.ty);if(p.shock&&v.ar<3&&d<p.spl+v.r*.4)v.slw=Math.max(v.slw||0,this.t+p.shock);if(d<p.spl+v.r*.4)this.hurt(v,p.dm*p.vs[v.ar]*(p.g?.55:C(1.15-d/p.spl*.6,.4,1)),p.s,p.u)}};
M.hurt=function(v,d,s,u){if(v.hp<=0)return;const z=v.k==='air'?0:this.cell(v.x,v.y);let k=1;if(v.k!=='air'){if(z===1)k*=v.ar===0?.7:.92;else if(z===4)k*=v.ar===0?(this.bust?.84:.62):.85;else if(z===8)k*=v.ar===0?(this.bust?.9:.76):.92;else if(z===2)k*=.86;k=D.squads.protection(this,v,k);if(v.mode==='hold'&&v.hold>4)k*=v.dig||.88;if(this.core&&this.core.fort&&v.s===0&&hyp(v.x-260,v.y-600)<92)k*=.78}k*=1-(v.wd||0);k*=1+(v.mk||0);for(const q of this.zones)if(q.k==='smoke'&&q.s===v.s&&hyp(q.x-v.x,q.y-v.y)<q.r)k*=.6;
  this.stats[v.s].saved+=Math.max(0,d*(1-k/(1+(v.mk||0))));
  this.stats[s].recon+=d*k*(v.mk||0)/(1+(v.mk||0));
  d*=k;v.hp-=d;v.hit=this.t;if(u)u.dd+=d;if(v.hp<=0){v.hp=0;if(v.ar===0&&!v.rv&&!v.sw&&this.units.some(m=>m.rev&&m.hp>0&&m.s===v.s&&hyp(m.x-v.x,m.y-v.y)<m.heal)){v.rv=1;v.hp=v.mx*.4;this.emit('say',{x:v.x,y:v.y,x2:'Back up',s:v.s});return}if(!D.squads.fall(this,v,s,u))this.die(v,s,u)}};
M.die=function(v,s,u){D.squads.wreck(this,v);v.dead=1;if(v.pay&&s===0&&this.gift)v.pay=Math.round(v.pay*this.gift.pay);this.kills[s]++;this.lostN[v.s]++;if(u&&u.hp>0)u.kl=(u.kl||0)+1;this.emit('die',{blast:v.abandoned?12:v.ar===2?42:v.ar===1?21:0,x:v.x,y:v.y,t:v.t,s:v.s,a:v.a,r:v.r,pay:s===0&&v.pay?v.pay:0});if(v.pay)this.supply[s]+=v.pay;if(v.ro){v.ro.end=0;v.ro.out=1;v.ro.dd=(v.ro.dd||0)+v.dd}if(v.t==='trk')this.lostT++;
  if(this.mor){const c=T[v.t].c*(v.f||1);this.mor[v.s]=Math.max(0,this.mor[v.s]-c/Math.max(900,D.sum(this.ros[v.s].map(q=>T[q.t].c)))*56)}if(this.tix)this.tix[v.s]=Math.max(0,this.tix[v.s]-4.5)};
/* ---- winning and losing ---- */
M.rules=function(dt){const U=this.units,al=s=>U.some(u=>u.s===s&&u.hp>0&&u.t!=='trk');
  if(this.posts)for(const p of this.posts){let a=0,b=0;for(const u of U)if(u.hp>0&&u.k!=='air'&&u.y>0&&!(u.rout&&!u.rout.ord)&&hyp(u.x-p.x,u.y-p.y)<60){if(u.s)b+=u.capture||1;else a+=u.capture||1}const n=C(a,0,4)-C(b,0,4);if(n&&!(this.ty==='conq'&&this.posts.indexOf(p)!==this.sec)){p.v=C(p.v+n*dt*.052,-1,1);const o=p.v>=1?0:p.v<=-1?1:p.o;if(o!==p.o){p.o=o;this.emit('flag',{x:p.x,y:p.y,s:o});this.supply[o]+=50}}}
  let w=null,why='';
  if(this.ty==='city'){if(this.core.hp<=0){w=1;why='The city fell'}else if(this.wi>=this.wv.length-1&&!this.q.length&&!al(1)){w=0;why='Every wave was stopped'}}
  if(this.ty==='fort'){this.left-=dt;if(this.core.hp<=0){w=1;why='The fort was overrun'}else if(this.left<=0){w=0;why='Relief has arrived'}else if(this.wi>=this.wv.length-1&&!this.q.length&&!al(1)){w=0;why='The attack is broken'}}
  if(this.ty==='conv'){if(this.arr+this.lostT>=this.trucks){w=this.arr>=this.need?0:1;why=`${this.arr} of ${this.trucks} trucks got through`}}
  if(this.ty==='skir'){const d=this.posts.filter(p=>p.o===0).length-this.posts.filter(p=>p.o===1).length;if(d)this.tix[d>0?1:0]=Math.max(0,this.tix[d>0?1:0]-Math.abs(d)*dt*1.05);if(this.tix[1]<=0){w=0;why='They gave up the posts'}else if(this.tix[0]<=0){w=1;why='You were pushed off the posts'}else if(this.t>this.tmax){w=this.tix[0]>=this.tix[1]?0:1;why='Dawn ended the fight'}}
  if(this.ty==='conq'){this.left-=dt;if(this.sec<3&&this.posts[this.sec].o===0){this.sec++;if(this.sec<3){this.left+=45;this.emit('sector',{n:this.sec});this.fallBack()}}if(this.sec>=3){w=0;why='Every sector is yours'}else if(this.left<=0){w=1;why='The attack ran out of time'}else if(this.t>6&&!al(0)&&!this.ros[0].some(u=>!u.s)&&this.resv[0]<=0){w=1;why='The attacking force is spent'}else if(this.t>6&&!al(1)&&this.resv[1]<=0&&!(this.c.rein?.[1]&&!this.c.rein[1].in)){w=0;why='Nobody is left to defend it'}}
  if(this.ty==='field'){/* a command post is only lost to a force that outnumbers its guard: one jeep slipping past is not a defeat */for(let s=0;s<2;s++){let n=0;for(const u of U)if(u.hp>0&&u.k!=='air'){const d=hyp(u.x-this.hq[s].x,u.y-this.hq[s].y);if(u.s!==s){if(d<56)n++}else if(d<120)n--}if(n>0)this.mor[s]=Math.max(0,this.mor[s]-dt*.72*(1+Math.min(3,n)))}if(this.mor[1]<=0){w=0;why='Their line broke'}else if(this.mor[0]<=0){w=1;why='Your line broke'}else if(this.t>this.tmax){w=this.mor[0]>=this.mor[1]?0:1;why='Night fell on the field'}
    for(let s=0;s<2;s++)if(w===null&&this.t>8&&!al(s)&&(!this.ros[s].some(u=>!u.s)&&this.resv[s]<=0)){w=1-s;why=s?'Nobody is left to fight you':'You have nobody left'}}
  /* aircraft alone cannot take a town */if(w===null&&(this.ty==='city'||this.ty==='fort')&&!this.c.endless&&!this.c.drill&&this.tk%15===0){let air=0;for(const u of U)if(u.s===1&&u.hp>0){if(u.k==='air')air++;else{air=-1e9;break}}this.lone=air>0&&air===this.foes()?(this.lone||0)+15/30:0;if(this.lone>15){w=0;why='Their aircraft turned back'}}
  if(w===null&&this.ty==='city'&&this.t>this.tmax){w=0;why='The attackers withdrew'}
  if(w!==null)this.finish(w,why)};
M.finish=function(w,why){if(this.phase==='end')return;D.squads.finish(this);this.phase='end';this.win=w;this.why=why;const r=this.r,hp={},xp={},lost=[];
  for(const s of[0,1]){const med=this.units.some(u=>u.s===s&&u.t==='med'&&u.hp>0);for(const q of this.ros[s]){if(q.out)continue;const e=this.units.find(u=>u.ro===q&&u.hp>0);if(e){q.end=e.hp/e.mx;q.dd=e.dd}}
    if(s===0||this.ty==='field'||this.ty==='skir')for(const q of this.ros[s]){if(!q.s){hp[q.i]=s===w?q.h:C(q.h-r.r(.06,.2),.12,1);xp[q.i]=2;continue}let h=q.end??0;/* captured is captured */if(h<=0)h=q.taken?0:r.chance(med?.42:.6)?0:r.r(.14,.3);hp[q.i]=C(h,0,1);xp[q.i]=Math.round(C(5+(q.dd||0)/55,5,30)+(s===w?4:0));if(h<=0)lost.push([s,q.t,q.res])}}
  if(!(this.ty==='field'||this.ty==='skir')){/* enemy formations: judged by how many of their squads made it */
    const tot={},dead={};if(this.wv){for(const k of this.wv)for(const[u]of k)if(u.i!==-1)tot[u.i]=(tot[u.i]||0)+1;for(const i in this.dk||{})dead[i]=this.dk[i]}
    for(const u of this.c.sides[1].units){const t=tot[u.i]||1,k=this.ty==='conq'?(this.units.some(e=>e.u===u.i&&e.s===1&&e.hp>0)?0:1):C((dead[u.i]||0)/t,0,1);let h=u.h-k*(w===0?.95:.8)*r.r(.75,1);if(w===0)h-=.08;if(h<.12&&r.chance(.3))h=.16;hp[u.i]=C(h,0,1);xp[u.i]=w===1?10:6;if(hp[u.i]<=.1)lost.push([1,u.t,0])}}
  this.out={report:D.fieldReport(this),w,why,hp,xp,lost,spent:this.spent.slice(),kills:this.kills.slice(),t:this.t,res:this.ros[0].filter(q=>q.res).map(q=>({t:q.t,h:hp[q.i],x:xp[q.i]})),rein:this.c.rein&&this.c.rein[0]&&this.c.rein[0].in?this.c.rein[0].id:0};D.squads.report(this,this.out.report);this.emit('end',{w})};
const die0=M.die;M.die=function(v,s,u){if(v.s===1&&v.sw&&v.u!==-1){this.dk=this.dk||{};this.dk[v.u]=(this.dk[v.u]||0)+1}die0.call(this,v,s,u)};
/* ================= the AI commander ================= */
M.autoDeploy=function(s){const keep=this.ty==='conq'?60:40;for(let k=0;k<14;k++)if(!this.aiPlace(s,keep))break};
M.aiPlace=function(s,keep=0){const r=this.r,av=this.ros[s].filter(u=>!u.s),have={};for(const u of this.units)if(u.s===s&&u.hp>0)have[u.t]=(have[u.t]||0)+1;let pool=[...new Set(av.map(u=>u.t))];if(!pool.length&&this.resv[s]>0)pool=['inf','def','rec','arm'];if(!pool.length)return false;
  const def=this.stance[s]==='def',w={rifle:1.6,helo:1.4,ifv:1.5,rpg:1.3,walker:2.3,mortar:1.4,battery:1.6,patrol:1.1,inf:2.2,def:def?2.4:.8,arm:2,art:1.5,rec:1,sup:.9,air:1.3,med:.9,marine:1.6,ranger:1.5,pathfinder:1.2,seal:1.6,delta:1.8,fbi:1.5,cia:1.2,scout:1.1,swarm:1.5};pool=pool.filter(t=>this.cost(t,s)+keep<=this.supply[s]);if(!pool.length)return false;
  const t=r.weighted(pool,t=>w[t]*(D.counter?D.counter(this,s,t):1)/(1+(have[t]||0)*(t==='inf'||t==='arm'||t==='def'?.35:1.3)));
  for(let q=0;q<26;q++){let x,y;if(s===0){if(this.ty==='city'||this.ty==='fort'){const L=r.pick(this.lanes),f=t==='art'||t==='sup'||t==='med'?r.r(.82,.95):r.r(.5,.86),p=D.along(L,L.L*f);x=p[0]+r.r(-46,46);y=p[1]+r.r(-26,26)}else if(this.ty==='conv'){const L=this.lanes[0],p=D.along(L,L.L*r.r(.12,.8));x=p[0]+r.r(-60,60);y=p[1]}else{x=r.r(50,W-50);y=t==='art'?H-50:r.r(this.ty==='conq'?670:560,H-40)}}
    else{x=r.r(50,W-50);y=this.ty==='conq'?r.r(14,60):r.r(30,180)}
    if(T[t].k!=='air'&&(s===1&&!this.ok(x,y,T[t].k)||this.cell(x,y)===3))continue;/* nobody is told to wait in deep water */const e=this.deploy(t,x,y,s);if(typeof e==='object')return true}return false};
M.foeStrike=function(){if(this.cd1.strike>0||!this.ros[1].some(u=>u.t==='air'||u.t==='art'))return;const E=this.units.filter(u=>u.s===0&&u.hp>0&&u.ar<3);let b=null,m=1;for(const e of E){const n=E.filter(z=>hyp(z.x-e.x,z.y-e.y)<52).length;if(n>m){m=n;b=e}}if(b){this.cd1.strike=46;this.warn.push({x:b.x,y:b.y,t:2,T:2})}};
/* a sector is lost: whoever is left there pulls back to the next line, and the badly hurt leave the field */
M.fallBack=function(){const p=this.posts[this.sec],r=this.r;for(const u of this.units)if(u.s===1&&u.hp>0&&u.sec===this.sec-1&&!u.guard){u.sec=this.sec;if(u.hp<u.mx*.3)u.mode='ret';else{this.move(u,C(p.x+r.r(-90,90),24,W-24),C(p.y+r.r(-40,50),20,H-20))}}};
/* the defenders' reserves in a conquest: a handful of squads, bought at the price you pay for yours. They come up one or two at a time, and when they are gone nobody else comes */
M.callUp=function(){const r=this.r,m=Math.min(this.resv[1],r.i(1,2));if(m<=0||this.t<(this.up1??26))return;let k=0;for(;k<m;k++){const t=r.weighted(['inf','rec','rpg','arm'],t=>({inf:4,rec:1,rpg:1,arm:this.t>60?1:.2})[t]),c=Math.round(T[t].c*1.3);if(this.supply[1]<c)break;this.supply[1]-=c;this.spent[1]+=c;this.resv[1]--;const e=this.mk(t,1,C(260+r.r(-190,190),30,W-30),-12,{i:-1,x:0,h:1},this.hard*TIDE.conq);e.sw=1;e.mode='adv';e.pay=Math.round(T[t].c*.3)}if(k){this.up1=this.t+r.r(20,28);this.emit('reserve',{n:k,left:this.resv[1]})}};
M.brain=function(s,dt){const a=this.ai[s];a.t-=dt;if(a.t>0)return;a.t=1.1+this.r.f()*.9;a.n++;const r=this.r;
  /* supply they would never spend buys a barrage, with the same warning as anywhere else */
  if(s===1&&this.wv){if(!this.c.endless&&!this.c.drill&&this.t>25&&this.supply[1]>=160){const n=this.warn.length;this.foeStrike();if(this.warn.length>n)this.supply[1]-=160}return}
  if(s===1&&this.ty==='conq'){this.foeStrike();this.callUp();/* what is left over makes the best squads better */if(this.supply[1]>240&&r.chance(.35)){const L=this.units.filter(u=>u.s===1&&u.hp>u.mx*.4&&D.UPG[u.t]&&u.k!=='air'&&u.up[0]+u.up[1]<2);if(L.length){const u=r.weighted(L,u=>1+u.dd/300),i=r.i(0,1);if(!this.buyUp(u,i))this.buyUp(u,1-i)}}return}
  if(this.aiPlace(s,0)&&this.supply[s]>160)this.aiPlace(s,0);
  /* the unit that does the most damage gets the upgrades, except that a helicopter gets one at most: few things can reach it, and a stack of them made one machine unbeatable */
  if(this.supply[s]>130&&r.chance(.6)){const L=this.units.filter(u=>u.s===s&&u.hp>u.mx*.4&&D.UPG[u.t]&&u.ro&&!(u.k==='air'&&u.up[0]+u.up[1]));if(L.length){const u=r.weighted(L,u=>(1+u.dd/300)*(u.k==='air'?.4:1)),i=r.i(0,1);if(!this.buyUp(u,i))this.buyUp(u,1-i)}}
  if(s===1&&this.ty==='field')this.foeStrike();
  if(s===1&&this.ty==='field'&&this.cd1.rally<=0&&this.units.some(u=>u.s===1&&u.hp>0&&u.hp<u.mx*.5)){this.cd1.rally=55;this.ability('rally',0,0,1)}
  if(s===0){const E=this.units.filter(u=>u.s===1&&u.hp>0&&u.y>20&&u.ar<3);if(this.cd.strike<=0&&E.length>4){let b=null,m=0;for(const e of E){let n=0;for(const z of E)if(hyp(z.x-e.x,z.y-e.y)<55)n+=z.t==='jug'?5:1;if(n>m){m=n;b=e}}if(m>=3)this.ability('strike',b.x,b.y,0)}const A=this.units.filter(u=>u.s===0&&u.hp>0&&u.t!=='trk');if(this.cd.rally<=0&&A.some(u=>u.hp<u.mx*.5)&&E.length>3)this.ability('rally',0,0,0);if(this.cd.smoke<=0&&E.length>5){const u=A.filter(u=>this.t-u.hit<1).sort((a,b)=>a.hp/a.mx-b.hp/b.mx)[0];if(u)this.ability('smoke',u.x,u.y,0)}}
};
D.Battle=Battle;
/* a rested army one road away will march to the guns */
D.nearBy=function(sim,f,side){const S=sim.S,n=side==='A'?f.an:f.bn,nb=sim.G.adj[f.r].filter(e=>!e.sea).map(e=>e.r);return S.armies.filter(a=>a.n===n&&sim.canDeploy(a,f.r,side==='A'?f.bn:f.an)&&!a.f&&!a.mv&&a.cd<=4&&a.u.filter(u=>u.h>.4).length>=2&&nb.includes(a.r)&&!f[side].includes(a.id)).sort((a,b)=>b.u.length-a.u.length)[0]||null};
/* build a battle from a strategic fight */
D.battleFrom=function(sim,f,meSide,watch){const S=sim.S,x=S.R[f.r],c=sim.G.land[f.r],A=sim.sideU(f,'A').map(z=>z[0]),B=sim.sideU(f,'B').map(z=>z[0]),nA=sim.n(f.an),nB=sim.n(f.bn),mk=(n,u,id)=>{const ar=f[id].map(i=>sim.army(i)).filter(Boolean);return{homeBase:sim.baseOwner?.(f.r)===n.i,services:new Set(ar.flatMap(a=>a.u.map(u=>D.service(u.t)))),bomber:!!n.bomber,refits:n.refits,kit:n.program?.kit||[],alliedGear:Object.fromEntries(ar.filter(a=>a.n!==n.i).flatMap(a=>{
    const ally=sim.n(a.n);return a.u.map(v=>[v.i,{kit:ally.program?.kit||[],refits:ally.refits,tech:ally.tech.mil}])
  })),sea:sim.frontSupply(f,n.i),logistics:D.clamp(.72+x.inf*.03+n.ec.sat.n*.12,.65,1.1),name:n.name,adj:n.adj,col:n.col,col2:n.col2,flag:n.flag,tech:n.tech.mil,ready:sim.fieldReady(n)*(f.command?.[id]?1.12:1),mor:ar.length?D.sum(ar.map(a=>a.mor))/ar.length:.9,units:u.map(q=>({i:q.i,t:q.t,x:q.x,h:q.h,airBattery:q.attachment==='battery',garrison:!ar.some(a=>a.u.includes(q)),command:sim.commandFactor(ar.find(a=>a.u.includes(q)),q.t)})),res:watch?1:C(Math.floor(Math.min(n.mil.arms/4,n.mil.man/6)),0,6),
   ai:!!n.nationalAI,orbit:sim.orbitNet?+sim.orbitNet(n,id==='A'?nB:nA,f.r).toFixed(3):0}};
  const atk=meSide==='A',big=sim.big(x),s0=atk?mk(nA,A,'A'):mk(nB,B,'B'),s1=atk?mk(nB,B,'B'):mk(nA,A,'A');
  const near=watch?null:[0,1].map(s=>D.nearBy(sim,f,(s===0)===atk?'A':'B')).map((a,s)=>a?{t:s?66:40,id:a.id,nm:a.nm,units:a.u.filter(u=>u.h>.4).slice(0,5).map(u=>({i:u.i,t:u.t,x:u.x,h:u.h,command:sim.commandFactor(a,u.t)}))}:null);
  return new D.Battle({rein:near,sky:D.skyFor(c.terr,new D.Rng('sky'+S.seed+f.id),Math.floor(S.day%360/30)),seed:S.seed+f.id,type:atk?(f.ty==='field'?'field':'conq'):f.ty,terr:c.terr,river:!!c.river||c.terr==='marsh',coast:!!c.coast,lake:D.lakeOf?!!D.lakeOf(sim.G,c):undefined,place:x.nm,city:f.ty==='city',big,me:watch?-1:0,hard:1,odds:atk?sim.winOdds(f):1-sim.winOdds(f),sides:[s0,s1]})};
})(globalThis.D=globalThis.D||{});
