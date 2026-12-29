/* special teams ride with a regular squad and only go alone on a stealth mission */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const s=D.newGame({seed:'teams',shape:1,me:0}),c=s.n(0).cap;
const make=(...t)=>s.newArmy(0,c,t.map(k=>s.unit(k)));
const team=a=>a.u.filter(D.isTeam).map(u=>u.t);
s.S.armies=[];
const army=make('inf','arm'),air=make('air'),navy=make('battery'),guard=make('patrol');
const loose=[make('seal'),make('delta'),make('ranger'),make('pathfinder')];
s.attachTeams();
assert.deepEqual(team(navy),['seal']);assert.deepEqual(team(army),['delta','ranger']);assert.deepEqual(team(air),['pathfinder']);
assert.deepEqual(team(guard),[]);assert(loose.every(a=>!s.S.armies.includes(a)));
assert.equal(D.corps(navy),'navy');
/* a team listed first does not rename the squad */
army.u.reverse();assert.equal(D.corps(army),'army');
/* stealth mission: splits off, stays off, survives a save, then rejoins */
const solo=s.stealthSplit(army);
assert.equal(solo.u.length,2);assert.deepEqual(team(army),[]);
s.attachTeams();assert(s.S.armies.includes(solo));
assert.equal(new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G).army(solo.id).solo,true);
solo.solo=false;s.attachTeams();assert(!s.S.armies.includes(solo));assert.equal(team(army).length,2);
/* with no host a team waits, then joins when one exists */
s.S.armies=[];const lone=make('seal');make('patrol');s.attachTeams();assert.equal(lone.u.length,1);
const m=make('rifle');s.attachTeams();assert.deepEqual(team(m),['seal']);
/* full squads are skipped */
s.S.armies=[];const full=make(...Array(12).fill('inf')),spare=make('inf');make('delta');s.attachTeams();
assert.equal(full.u.length,12);assert.deepEqual(team(spare),['delta']);
/* old campaigns: mixed squads keep the team with a regular service */
s.S.armies=[];make('inf','air','seal','delta','patrol');s.divideServices(s.S.armies);
assert.equal(s.S.armies.length,3);assert.deepEqual(team(s.S.armies.find(a=>D.corps(a)==='army')).sort(),['delta','seal']);
/* transfers: a team may move into any regular squad but not the Coast Guard */
s.S.armies=[];const from=make('inf','seal'),to=make('air'),cg=make('patrol'),u=from.u[1];
assert.equal(s.transferLock(from,u,to),'');assert.notEqual(s.transferLock(from,u,cg),'');
/* days pass without breaking */
for(let i=0;i<400;i++)s.armiesDay();
console.log('Special teams attach, split for stealth, rejoin, save and transfer passed');
