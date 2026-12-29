/* ==== data.js ==== */
/* data: every table the simulation reads. No DOM, no state. */
(function(D){'use strict';
/* ---------- names (all invented) ---------- */
D.NATIONS=[['Aurelon','Aurelon'],['Veyra','Veyran'],['Kestria','Kestrian'],['Norvane','Norvan'],['Tavrena','Tavren'],['Ostmere','Ostmeri'],['Ilmara','Ilmaran'],['Drovia','Drovian'],['Sarduin','Sarduin'],['Calvessa','Calvessan'],['Brannoch','Brannic'],['Halcyra','Halcyran'],['Orvelle','Orvellian'],['Marrowen','Marrowen'],['Rhovar','Rhovari'],['Solenne','Solennese'],['Thalorn','Thalornic'],['Ulmaria','Ulmarian'],['Vastrel','Vastreli'],['Wyndor','Wyndoran'],['Zelmor','Zelmori'],['Arkessa','Arkessan'],['Belmora','Belmoran'],['Corvane','Corvan'],['Dunmarrow','Dunmarran'],['Eldrasse','Eldrassi'],['Galdera','Galderan'],['Hestmark','Hestmarker'],['Ivarra','Ivarran'],['Jorvala','Jorvalan'],['Korrin','Korrini'],['Lysmere','Lysmeri'],['Morrovale','Morrovan'],['Nareth','Narethi'],['Pelluria','Pellurian'],['Rasken','Raskeni'],['Tirmora','Tirmoran'],['Ustrana','Ustranan'],['Westrel','Westreli'],['Quillane','Quillan']];
D.CITY=[
 [['Hollow','Salt','Amber','Grey','Winter','High','Stone','Raven','Ash','Long','Bright','Elder','Marsh','Iron'],['mere','wick','haven','ford','moor','gate','holm','bridge','field','watch','reach','barrow']],
 [['Val','Cor','Mir','Tes','Lor','Ser','Cal','Ven','Pal','Ar','Bel','Os'],['andra','issa','entia','ona','averra','esto','ivara','ellon','uria','ancia','itera','oro']],
 [['Skar','Hol','Grim','Stor','Vest','Nor','Ulf','Bryn','Tor','Hald','Eik','Fjal'],['vik','heim','gard','stad','sund','holt','nes','dal','borg','foss']],
 [['Dra','Kol','Bre','Zor','Mor','Vol','Tar','Gor','Lub','Sto','Ples','Rad'],['vichy','novar','zhin','ostra','menka','ravitz','govar','linsk','denka','chova']],
 [['Qa','Zah','Ram','Sah','Haz','Tam','Naj','Bas','Sul','Kha','Mar','Is'],['reth','dira','moun','saleh','vira','quen','zarah','bayan','lune','tarim']],
 [['Ama','Oko','Iwa','Ndi','Lua','Keta','Zu','Obe','Tane','Wali','Eso','Baru'],['ruka','bolo','ndara','wezi','kana','shiro','lembe','tonga','mbari','dessa']],
 [['Tian','Hae','Sho','Kyo','Ren','Mi','Lan','Jun','Sen','Wei','Tae','Yun'],['shan','mori','hala','dong','zaki','reon','wan','jima','lin','hoku']],
 [['Cael','Dun','Glen','Bal','Aber','Kil','Inver','Pen','Tre','Loch','Car','Strath'],['morrow','arran','donagh','wyn','kerry','loran','nessa','mara','gowan','rhys']],
 [['Mar','Puerto','Faro','Alba','Luc','Ver','Cal','Monte','Costa','Vila'],['oro','verde','luna','rosa','alto','azul','clara','bela','mesa','vera']],
 [['Suri','Mala','Ban','Kota','Tara','Aru','Puri','Jaya','Batu','Nusa'],['pura','raya','kota','dara','sari','jati','naga','mana','wangi','baru']],
 [['Nar','Sar','Tal','Kar','Dur','Sel','Kaz','Tur','Or','Er'],['kent','bay','das','su','tar','mir','kan','zar','lan','bey']],
 [['Sol','Az','Lys','Ner','Ari','Via','Mari','Dell','Syl','Luc'],['eira','ella','ana','ova','etto','enia','ania','io','ese','ia']],
 [['Anu','Rai','Kali','Dev','Par','Jay','Ara','Dur','Kam','Raj'],['garh','nagar','giri','puri','abad','ganj','pur','bari','kot','tal']],
 [['Bel','Or','Ren','Mar','Vin','Roc','Clair','Vau','Ar','Mont'],['eux','elle','court','ais','eau','val','mont','ille','onne','aise']]
];
D.FIRST=['Ansel','Mira','Tovan','Ilse','Rourke','Selene','Davor','Anika','Corin','Yara','Emeric','Lena','Osric','Nadia','Teodor','Vesna','Kael','Imara','Joss','Maren','Silas','Odette','Bram','Talia','Rafe','Zora','Evander','Freya','Idris','Petra','Lucan','Amara','Soren','Dalia','Hollis','Ines','Marek','Noor','Oren','Sabine','Tamsin','Viktor','Wren','Xenia','Yusef','Adela','Cyrus','Elara','Gideon','Hana'];
D.LAST=['Varrow','Kestrane','Halloway','Dravik','Morant','Oskarri','Vellan','Tremaine','Sorrel','Okonde','Brightwater','Castellane','Dusk','Farrant','Galloran','Hartwyn','Ivanesh','Jarrow','Koval','Lindqvar','Marchetti','Nakamoro','Orlova','Penhallow','Quist','Rathmore','Sandoval','Thackery','Ulvane','Verhaegen','Whitlock','Yarrow','Zelenko','Abara','Belcourt','Caldwin','Denholm','Estrane','Falk','Grieve','Holt','Imani','Korda','Lazarev','Mbeki-Roe','Norwood','Osei','Pryce','Renard','Solberg'].filter(x=>x!=='Mbeki-Roe');
D.CUR=['talon','orin','vell','crown','soleil','drake','lumen','garrow','tessera','kessel','florn','ducal','marrow','sovran','quint','tarin','pellar','vesper','corvin','solari','lirren','brandt','kestrel','orrel'];
D.FIRM=['Steelworks','Shipyards','Power & Light','Motors','Foodstuffs','Chemicals','Rail','Mining','Textiles','Electronics','Aerospace','Timber'];
D.GOV={
 parl:{n:'Parliamentary republic',demo:1,f:'Republic of %',head:'Prime Minister'},
 pres:{n:'Union of states',demo:1,f:'United States of %',head:'President'},
 mon:{n:'Constitutional monarchy',demo:1,f:'Kingdom of %',head:'Prime Minister'},
 one:{n:'Single-party state',demo:0,f:'Unity State of %',head:'General Secretary'},
 junta:{n:'Military council',demo:0,f:'Directorate of %',head:'Marshal'}
};
/* ---------- ideologies: econ left- right+, auth open- strict+, hawk dove- hawk+, green industry- green+ ---------- */
D.AX=['econ','auth','hawk','green'];
D.IDEO={
 dem:{n:'Left wing',c:'#3f7fe6',p:{econ:-.45,auth:-.3,hawk:-.2,green:.34},good:'Wider healthcare, schools and voting rights',bad:'Higher taxes and bigger budgets',names:['Democratic Party']},
 rep:{n:'Right wing',c:'#e0473f',p:{econ:.46,auth:.26,hawk:.3,green:-.26},good:'Lower taxes, strong defense and secure borders',bad:'Thinner services and lighter environmental rules',names:['Republican Party']},
 prog:{n:'Economic progressives',c:'#e2574c',p:{econ:-.8,auth:-.25,hawk:-.3,green:.2},good:'Strong services, protects workers in a slump',bad:'Costly, and investors get nervous',
  names:['Fair Share Party','Commonweal Party','Hearth and Wage','Builders Compact','Open Hand Party','Shared Harvest']},
 mark:{n:'Market liberals',c:'#f0bd3a',p:{econ:.82,auth:-.45,hawk:-.05,green:-.3},good:'Growth, investment, low taxes',bad:'Services thin out and inequality bites',
  names:['Open Ledger','Enterprise League','Free Harbor Party','Merchant Assembly','Clear Market Party','Prosperity Compact']},
 nat:{n:'Nationalists',c:'#4a7be0',p:{econ:.05,auth:.6,hawk:.55,green:-.25},good:'Unity and pride, quick to rearm',bad:'Trade suffers and neighbors bristle',
  names:['Homeland Banner','First Flag Party','Sovereign Front','Borderstone Party','Our Soil','National Hearth']},
 env:{n:'Environmentalists',c:'#57bd6a',p:{econ:-.35,auth:-.6,hawk:-.6,green:.95},good:'Clean air, resilient land, healthy people',bad:'Industry pays more and grows slower',
  names:['Living Rivers','Evergreen Accord','Clean Sky Party','Root and Branch','Stewardship Alliance','Tall Grass Party']},
 trad:{n:'Traditionalists',c:'#a076d6',p:{econ:.35,auth:.75,hawk:.1,green:-.05},good:'Order, low crime, steady budgets',bad:'Youth leave and freedoms shrink',
  names:['Old Oath Party','Heritage Bench','Elder Bell','Cornerstone Union','Steady Hand','Hearthstone Party']},
 mil:{n:'Military hardliners',c:'#8fa0a8',p:{econ:.2,auth:.85,hawk:.95,green:-.5},good:'Strong army, decisive in a crisis',bad:'Expensive, feared abroad, feared at home',
  names:['Iron Shield','Vigilance Party','Bastion League','Standing Guard','Garrison Front','Watchtower Party']},
 civ:{n:'Civic centrists',c:'#48bccb',p:{econ:.08,auth:-.15,hawk:0,green:.1},good:'Finds deals, calms coalitions',bad:'Rarely bold when boldness is needed',
  names:['Common Ground','Middle Road','Civic Bridge','Round Table Party','Reform Compact','Even Keel']}
};
/* how each ideology rides each public worry */
D.RIDE={
 jobs:{prog:.5,mark:.25,nat:.12,civ:.1,dem:.32,rep:.28},prices:{mark:.45,trad:.2,civ:.15,prog:-.12,dem:.12,rep:.33},security:{mil:.6,nat:.5,trad:.2,env:-.3,prog:-.2,dem:-.02,rep:.4},
 fatigue:{env:.4,prog:.35,civ:.25,mark:.1,nat:-.4,mil:-.6,dem:.2,rep:.02},freedom:{civ:.4,mark:.3,env:.25,prog:.2,trad:-.25,nat:-.25,mil:-.45,dem:.25,rep:.12},
 climate:{env:.85,civ:.1,mark:-.15,dem:.36,rep:-.06},pride:{nat:.6,mil:.4,trad:.1,env:-.15,dem:.02,rep:.36},services:{prog:.5,civ:.12,env:.05,mark:-.25,dem:.38,rep:-.02}
};
D.ISSUE={jobs:'jobs',prices:'prices',security:'security',fatigue:'war weariness',freedom:'civil freedoms',climate:'the environment',pride:'national pride',services:'public services'};
/* ---------- voter blocs ---------- */
D.BLOC={
 work:{n:'Industrial workers',w:.2,p:{econ:-.45,auth:.12,hawk:.05,green:-.12},c:{jobs:1.3,prices:1,income:.9,wage:.6,health:.5,house:.5,welf:.6,tax:.5,food:1.2,power:.6,safe:.4,pride:.3,war:.5,free:.15,sport:.25}},
 mid:{n:'Middle class',w:.2,p:{econ:.1,auth:-.15,hawk:-.05,green:.15},c:{jobs:.7,prices:1,income:1,health:.6,edu:.7,house:.6,tax:.9,food:1,power:.8,safe:.6,free:.4,env:.3,pride:.2,war:.6,sport:.15}},
 biz:{n:'Business owners',w:.08,p:{econ:.75,auth:.05,hawk:0,green:-.35},c:{corp:1.3,income:1.3,tax:.6,prices:.8,power:.9,safe:.5,trade:.6,wage:-.5,war:.4,free:.2}},
 rural:{n:'Farm country',w:.15,p:{econ:.15,auth:.5,hawk:.15,green:-.1},c:{income:.9,jobs:.6,prices:.8,tax:.7,health:.4,safe:.6,pride:.5,food:.6,power:.5,env:.3,war:.4,free:.1,sport:.3}},
 youth:{n:'Students and youth',w:.14,p:{econ:-.35,auth:-.65,hawk:-.4,green:.55},c:{jobs:1.1,edu:.9,house:.8,free:.9,env:.7,prices:.5,draft:1,war:.8,food:.8,power:.5,sport:.9}},
 retire:{n:'Retirees',w:.13,p:{econ:-.1,auth:.4,hawk:.1,green:0},c:{health:1.2,welf:.9,prices:1.2,safe:.8,tax:.3,food:1,power:.6,pride:.3,war:.3}},
 vet:{n:'Service families',w:.05,p:{econ:.1,auth:.5,hawk:.6,green:-.1},c:{army:1.2,safe:.9,pride:1,jobs:.6,prices:.6,health:.5,food:.8}},
 new:{n:'Newcomers',w:.05,p:{econ:-.3,auth:-.5,hawk:-.2,green:.1},c:{free:1,immig:.9,jobs:1,house:.7,health:.5,prices:.6,food:.9,war:.5,sport:.35}}
};
/* ---------- laws: five levels, 2 is the middle ---------- */
D.LAWS={
 tax:{n:'Income tax',g:'Money',lv:['Minimal','Low','Moderate','High','Very high'],rate:[.10,.18,.26,.35,.45],ax:{econ:-1},delay:2,cost:[0,0,0,0,0],
  up:['More revenue','Households spend less, middle class sours'],dn:['Families keep more, spending rises','The treasury shrinks']},
 corp:{n:'Corporate tax',g:'Money',lv:['Token','Low','Moderate','High','Heavy'],rate:[.06,.14,.22,.31,.41],ax:{econ:-1},delay:4,cost:[0,0,0,0,0],
  up:['More revenue','Investment slows, factories leave over time'],dn:['Firms expand','Revenue drops now, growth comes later']},
 wage:{n:'Minimum wage',g:'Money',lv:['None','Low','Living','High','Very high'],ax:{econ:-1},delay:3,cost:[0,0,0,0,0],
  up:['Workers earn and spend more','Costs jobs if pay outruns productivity'],dn:['Cheaper hiring','Workers lose income and patience']},
 health:{n:'Healthcare',g:'Services',lv:['Private only','Basic cover','Mixed system','Universal','Universal plus'],ax:{econ:-1},delay:10,cost:[.2,.9,2,3.4,5.2],
  up:['Healthier, longer working lives','Expensive, and takes a year to show'],dn:['Saves money at once','Epidemics hit harder later']},
 edu:{n:'Education',g:'Services',lv:['Minimal','Basic','Standard','Strong','World class'],ax:{econ:-.5,auth:-.35},delay:24,cost:[.8,1.8,3.1,4.5,6.2],
  up:['Productivity and research, years from now','You pay long before it pays back'],dn:['Quick savings','A slower economy for a generation']},
 housing:{n:'Housing',g:'Services',lv:['Hands off','Tax credits','Rent limits','Public building','Homes guarantee'],ax:{econ:-1},delay:9,cost:[0,.3,.6,1.4,2.7],
  up:['Cheaper homes, happier youth','Rent limits scare off builders at first'],dn:['Private building picks up','Rents climb']},
 welfare:{n:'Social welfare',g:'Services',lv:['None','Safety net','Standard','Generous','Cradle to grave'],ax:{econ:-1},delay:3,cost:[0,.45,1,1.8,3],
  up:['Softens recessions and unrest','Costs explode when jobs vanish'],dn:['Leaner budget','Every downturn cuts deeper']},
 trade:{n:'Trade barriers',g:'World',lv:['Free trade','Low tariffs','Balanced','Protected','Closed'],rate:[0,.03,.08,.18,.36],ax:{econ:-.3,hawk:.6,auth:.15},delay:3,cost:[0,0,0,0,0],
  up:['Shields factories, earns tariffs','Prices rise and partners retaliate'],dn:['Cheap goods, faster growth','Weak industries lose jobs']},
 fdi:{n:'Foreign investment',g:'World',lv:['Banned','Screened','Partners only','Open','Wide open'],ax:{econ:.7,hawk:-.5},delay:5,cost:[0,.05,.05,0,0],
  up:['Capital pours in','Money flees fast in a crisis, rivals learn more'],dn:['Control over key industry','Slower growth']},
 immig:{n:'Immigration',g:'World',lv:['Closed','Strict','Managed','Open','Free movement'],ax:{auth:-.8,hawk:-.45},delay:5,cost:[.1,.1,.15,.2,.3],
  up:['More workers, younger nation','Strains housing, stirs nationalists'],dn:['Calms the border debate','Labor shortages, aging population']},
 green:{n:'Environmental rules',g:'World',lv:['None','Light','Standard','Strict','Net-zero drive'],ax:{green:1},delay:12,cost:[0,.1,.3,.8,1.6],
  up:['Cleaner, healthier, fewer disasters','Industry pays more for years']
  ,dn:['Cheaper production now','Pollution builds quietly']},
 lib:{n:'Civil liberties',g:'Order',lv:['Restricted','Limited','Standard','Strong','Absolute'],ax:{auth:-1},delay:3,cost:[0,0,0,0,0],
  up:['Trust, talent and less corruption','Protests and scandals reach the papers'],dn:['Quieter streets','Corruption grows in the dark']},
 surv:{n:'Government surveillance',g:'Order',lv:['None','Court-approved','Targeted','Broad','Total'],ax:{auth:.9,hawk:.3},delay:4,cost:[0,.15,.3,.7,1.2],
  up:['Less crime, better intelligence','Freedoms shrink, leaks cause scandal'],dn:['Citizens breathe easier','Blind spots abroad and at home']},
 draft:{n:'Conscription',g:'Order',lv:['No draft','Volunteer bonuses','Selective','Full draft','Total call-up'],ax:{hawk:1,auth:.3},delay:4,cost:[0,.2,.25,.5,.9],
  up:['Deep manpower reserves','Pulls workers off the line, youth resent it'],dn:['More workers, calmer campuses','Reserves dry up in a long war']},
 emerg:{n:'Emergency powers',g:'Order',lv:['None','Reserve powers','War cabinet','Broad decrees','Martial law'],ax:{auth:.7,hawk:.8},delay:1,cost:[0,0,.1,.3,.7],
  up:['Faster war production, more influence','Corrodes democracy if kept in peacetime'],dn:['Restores trust','Slower response in a crisis']}
};
D.LAWK=Object.keys(D.LAWS);
/* ---------- military ---------- */
D.UK=['inf','arm','def','rec','sup','art','air','med'];
D.special=['seal','delta','ranger','pathfinder'];
D.drones=['scout','swarm'];
D.formations=[...D.UK,'ifv','rpg',...D.special,...D.drones,'marine','mortar','battery','patrol','walker','rifle','helo'];
D.services={army:'Army',marines:'Marine Corps',navy:'Navy',air:'Air Force',guard:'Coast Guard',special:'Special Operations'};
D.service=t=>({rifle:'marines',marine:'marines',mortar:'marines',battery:'navy',patrol:'guard',air:'air',scout:'air',swarm:'air',seal:'special',delta:'special',ranger:'special',pathfinder:'special'})[t]||'army';
/* Special teams ride inside a regular squad, so the squad takes its name from the others in it.
   Each team lists the services it can ride with, favorite first. The Coast Guard never takes them. */
D.hosts={seal:['navy','marines','army','air'],delta:['army','marines','air','navy'],ranger:['army','marines','air','navy'],pathfinder:['air','army','marines','navy']};
D.isTeam=u=>D.special.includes(u.t);
D.corps=a=>D.service((a.u.find(u=>!D.isTeam(u))||a.u[0])?.t);
D.takes=(a,t)=>a.u.some(u=>!D.isTeam(u))&&D.hosts[t].includes(D.corps(a));
D.partner={army:'air',air:'army',marines:'navy',navy:'marines'};
D.reserveUnit=t=>t!=='walker'&&D.service(t)==='army';
D.UNIT={
 ifv:{n:'Armored carriers',s:'Fast wheeled vehicles. Each drops a rifle squad at first contact, then covers it with an autocannon',pw:1.9,money:1.2,man:4,arms:3,mo:4},
 rpg:{n:'RPG teams',s:'Shoulder-fired rockets. Bring down gunships, drones and strike jets, and punch through armor',pw:1.35,money:.7,man:4,arms:2,mo:3},
 walker:{n:'Combat robots',s:'Uncrewed walkers count twice when capturing ground. Jamming slows their fire.',pw:2.85,money:2.8,man:0,arms:5,mo:5},
 mortar:{n:'Marine mortar',s:'Amphibious team firing fast explosive rounds',pw:1.55,money:1.25,man:2,arms:2,mo:3},
 battery:{n:'Naval battery',s:'Land-based missiles plus an automatic defense gun within 110 range',pw:2.6,money:2.4,man:2,arms:4,mo:5},
 patrol:{n:'Shore patrol',s:'Capital defense and anti-cartel operations only',pw:1.15,money:1,man:2,arms:2,mo:3},
 rifle:{n:'Marine infantry',s:'Light rifle squads cross water and capture ground quickly',pw:1.25,money:.85,man:5,arms:2,mo:2},
 helo:{n:'Army helicopter',s:'Close air support against armor. Adds air control alongside the Air Force',pw:1.95,money:1.65,man:1,arms:3,mo:4},
 marine:{n:'Shield Marines',s:'Amphibious infantry with a mobile shield',pw:1.7,money:1.4,man:3,arms:3,mo:4},
 scout:{n:'Spy drone',s:'Airborne scan marks targets for +16% damage',pw:.95,money:.8,man:1,arms:1,mo:2},
 swarm:{n:'Drone swarm',s:'Flying area attacks, vulnerable to jamming and flak',pw:1.8,money:1.6,man:1,arms:3,mo:4},
 ranger:{n:'Rangers',s:'Fast assault teams with double capture weight and a close-range bonus',pw:1.9,money:2.1,man:1,arms:3,mo:5},
 pathfinder:{n:'Pathfinders',s:'Mark enemies within 190 for +22% damage, even in fog',pw:1.7,money:1.9,man:1,arms:3,mo:5},
 seal:{n:'SEAL Team',s:'Crosses rivers and marks enemies for +18% damage',pw:1.85,money:2,man:1,arms:3,mo:5},
 delta:{n:'Delta Force',s:'Double capture weight and +30% damage at close range',pw:2.05,money:2.4,man:1,arms:4,mo:6},
 inf:{n:'Infantry',s:'Holds ground, strong in cover',pw:1,money:.5,man:6,arms:1,mo:2},
 arm:{n:'Battle tanks',s:'Breaks lines, weak in forest and city. A roof gun shoots at aircraft',pw:2.6,money:1.7,man:3,arms:4,mo:5},
 def:{n:'Air defense guns',s:'Radar-guided guns behind blast walls. They shield their neighbors',pw:1.5,money:.8,man:4,arms:2,mo:3},
 rec:{n:'Recon',s:'Fast eyes, marks targets for others',pw:.9,money:.5,man:2,arms:1,mo:2},
 sup:{n:'Support',s:'Ammo and repairs, makes others better',pw:.8,money:.7,man:3,arms:1,mo:3},
 art:{n:'Artillery',s:'Huge range, helpless up close',pw:2.2,money:1.5,man:3,arms:3,mo:4},
 air:{n:'Attack helicopter',s:'Flies over anything. Rockets and dug-in guns bring it down fast',pw:2.5,money:2.2,man:1,arms:4,mo:6},
 med:{n:'Medics',s:'Keeps infantry in the fight',pw:.6,money:.5,man:2,arms:0,mo:2}
};
D.RANK=['Green','Trained','Seasoned','Veteran','Elite'];
D.rank=xp=>xp>=100?4:xp>=60?3:xp>=30?2:xp>=10?1:0;
D.BT={
 city:{n:'City defense',o:'Stop the waves before they reach the city'},
 fort:{n:'Stronghold defense',o:'Hold the fort until relief arrives'},
 conq:{n:'Territorial conquest',o:'Take every sector before time runs out'},
 skir:{n:'Border skirmish',o:'Hold more posts than they do'},
 conv:{n:'Convoy protection',o:'Get the trucks across'},
 field:{n:'Open-field battle',o:'Break their morale before yours breaks'}
};
/* ---------- research ---------- */
D.TECH={
 ind:{n:'Industry',s:'Output and energy',t:['Process control','Smart grids','Precision farming','Modular reactors','Robot foundries','Grid storage','Closed-loop plants','Fusion pilot']},
 soc:{n:'Society',s:'Health, schools, happiness',t:['Digital clinics','Open universities','Early screening','Transit planning','Vaccine platforms','Adaptive schools','Longevity care','Civic networks']},
 mil:{n:'Arms',s:'Unit strength in battle',t:['Composite armor','Guided shells','Battle networks','Active protection','Loitering drones','Hardened comms','Rail artillery','Directed energy']},
 sig:{n:'Signals',s:'Better intelligence on rivals',t:['Satellite imaging','Traffic analysis','Language models','Deep cover desks','Quantum ciphers','Market forensics','Stealth relays','Predictive desks']}
};
/* ---------- building ---------- */
D.BUILD={
 compute:{n:'AI data center',s:'Classified · Unlocks the national AI program in Command',c:10,m:18,trade:'One per nation · Program funded separately'},
 reactor:{n:'Nuclear reactor',s:'Classified · Supplies power and unlocks the nuclear program',c:10,m:18,trade:'One per nation · Program funded separately'},
 inf:{n:'Roads and rail',s:'Lifts everything in the region, moves armies faster',c:1,m:8,reg:1,trade:'Slow to pay back'},
 fac:{n:'Factories',s:'Jobs, goods and growth',c:1.3,m:10,reg:1,trade:'Eats power and materials, adds pollution'},
 farm:{n:'Farms',s:'More food, steadier prices',c:.8,m:6,reg:1,trade:'Little growth, weather can ruin it'},
 nrg:{n:'Power plant',s:'More energy',c:1.4,m:12,reg:1,trade:'Dirty unless environmental rules are strict'},
 mine:{n:'Mines',s:'Materials for factories and arms',c:1,m:9,reg:1,trade:'Scars the land'},
 fort:{n:'Fortress line',s:'Defenders fight far better here',c:.9,m:6,reg:1,trade:'Neighbors read it as a threat'},
 school:{n:'Universities',s:'Education stock, then productivity',c:1.4,m:16,trade:'Nothing to show for over a year'},
 homes:{n:'Housing blocks',s:'Cheaper homes, happier youth',c:1.1,m:9,trade:'Pulls workers from industry'},
 lab:{n:'Research campus',s:'Faster breakthroughs',c:1.5,m:12,trade:'Yearly running costs'},
 arms:{n:'Arms plant',s:'More weapons each month',c:1.2,m:8,trade:'Uses materials, alarms rivals'},
 clean:{n:'Cleanup program',s:'Cuts pollution and disaster risk',c:.8,m:8,trade:'No growth from it'}
};
/* ---------- leaders ---------- */
D.TRAIT={
 hawk:{n:'The Hawk',agg:.85,cau:.25,hon:.5,opn:.3,amb:.7},merchant:{n:'The Merchant',agg:.2,cau:.6,hon:.6,opn:.9,amb:.5},
 reformer:{n:'The Reformer',agg:.25,cau:.5,hon:.75,opn:.75,amb:.6},planner:{n:'The Planner',agg:.45,cau:.8,hon:.55,opn:.5,amb:.6},
 idealist:{n:'The Idealist',agg:.15,cau:.4,hon:.95,opn:.8,amb:.4},gambler:{n:'The Gambler',agg:.65,cau:.1,hon:.2,opn:.5,amb:.9},
 guardian:{n:'The Guardian',agg:.4,cau:.75,hon:.85,opn:.35,amb:.35},firebrand:{n:'The Firebrand',agg:.7,cau:.3,hon:.35,opn:.25,amb:.85}
};
D.GOAL={
 reclaim:'Win back lost land',wealth:'Become the richest economy',energy:'Secure its own energy',bloc:'Lead a circle of allies',
 arms:'Field the strongest army',green:'Clean up and lead on climate',order:'Keep the country stable',tech:'Win the research race'
};
D.NCOL=[['#d9604f','#8c2f2b'],['#e0a53c','#8a5a17'],['#5f86d8','#2b4587'],['#b06ac4','#5f2f74'],['#8fb545','#4c6a1c'],['#e08aa6','#8e3b5b'],['#cfc6ae','#7a6f55'],['#58a7a0','#1f5d5b'],['#c9ce54','#70772b'],['#71c6f0','#285a84'],['#ae765b','#592f28'],['#e985b3','#7a255e'],['#8087ca','#333b82'],['#4bc38c','#126249'],['#db7c35','#904912'],['#9aa3ad','#4b545e'],['#7a5bd0','#38247f'],['#3f8e63','#1b4a32'],['#c24a68','#6b1f36'],['#d9b48f','#8a6239']];
D.TERR={
 plains:{n:'Plains',c:0,mv:1,df:1},farm:{n:'Farmland',c:0,mv:1,df:1},forest:{n:'Forest',c:1,mv:1.4,df:1.2},hills:{n:'Hills',c:1,mv:1.5,df:1.25},
 mount:{n:'Mountains',c:2,mv:2.2,df:1.5},desert:{n:'Desert',c:0,mv:1.5,df:1},tundra:{n:'Tundra',c:0,mv:1.6,df:1.05},marsh:{n:'Wetlands',c:1,mv:1.8,df:1.15}
};
D.RES={oil:'Oil field',gas:'Gas basin',ore:'Iron range',rare:'Rare metals',grain:'Grain belt',port:'Deep-water port',uran:'Uranium seam'};
D.COMM={f:'Food',n:'Energy',m:'Materials',g:'Goods'};
D.lawPref=(pos,k)=>{const L=D.LAWS[k];let s=0,w=0;for(const a in L.ax){s+=L.ax[a]*pos[a];w+=Math.abs(L.ax[a])}return D.clamp(2+2.2*s/w,0,4)};
D.pdist=(a,b)=>{let s=0;for(const k of D.AX)s+=(a[k]-b[k])**2;return Math.sqrt(s)/2};
D.lvl=(arr,e)=>{const i=D.clamp(Math.floor(e),0,arr.length-2);return D.lerp(arr[i],arr[i+1],D.clamp(e-i,0,1))};
})(globalThis.D=globalThis.D||{});
