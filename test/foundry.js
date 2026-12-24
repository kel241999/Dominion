/* chips come from a few places: trade for them, contract for them, or take the ground and sell them */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
const outsider=(seed)=>{for(let k=0;k<40;k++){for(const me of [0,1,2,3]){const s=D.newGame({seed:seed+k,shape:6,me});if(!s.chipLands(me).length&&s.chipSellers(me).length)return s}}throw Error('no outsider')};
{ /* few countries, one foundry each, the same every time */
 for(const [shape,want] of [[6,4],[3,3]])for(let i=0;i<8;i++){
  const a=D.newGame({seed:'fab'+i,shape,me:0}),b=D.newGame({seed:'fab'+i,shape,me:0});
  assert.deepEqual(a.S.foundry,b.S.foundry);assert.equal(a.S.foundry.lands.length,want);
  assert.equal(new Set(a.S.foundry.lands.map(l=>l.who)).size,want);
  for(const l of a.S.foundry.lands)assert.equal(a.S.R[l.r].ctrl,l.who);
 }
}
{ /* nobody else can make them, and a trade pact opens the door */
 const s=outsider('door'),n=s.me,q=s.stores(n),o=s.chipSellers(n.i)[0].b,p=s.P(n.i,o.i);
 for(const b of s.live())if(b!==n){const p=s.P(n.i,b.i);p.tr=p.al=p.sa=0;s.S.O[b.i][n.i]=0}
 n.ec.tre=100;q.chips=0;assert(!s.chipOffer(n));assert.equal(s.buyChips(n,o.i),false);assert(!s.offerImport(n,'chips'));
 for(let m=0;m<6;m++){s.S.mo++;s.industryMonth()}assert.equal(q.chips,0,'no chips without a seller');assert(n.hz.dark);
 p.tr=1;s.stores(o).chips=12;const t=n.ec.tre,u=o.ec.tre;assert(s.buyChips(n,o.i));assert.equal(q.chips,3);assert(n.ec.tre<t&&o.ec.tre>u);
 assert(Math.abs((t-n.ec.tre)-(o.ec.tre-u))<1e-9,'the seller gets what the buyer pays');
 p.sa=1;assert.equal(s.buyChips(n,o.i),false);p.sa=0;
 /* a contract delivers every month until something breaks it */
 s.S.me.pc=50;assert(s.chipDeal(o.i));assert.equal(s.S.me.pc,44);assert.equal(s.chipDeal(o.i),false);q.chips=0;s.stores(o).chips=20;s.foundryMonth();assert.equal(q.chips,2);
 const again=reload(s);assert.deepEqual(again.S.foundry,s.S.foundry);
 p.tr=0;s.foundryMonth();assert.equal(s.S.foundry.deals.filter(d=>d.a===n.i).length,0);
}
{ /* take the land: the lines stop, restart for you, and other countries pay */
 const s=outsider('march'),n=s.me,l=s.S.foundry.lands[0],x=s.S.R[l.r],was=s.n(l.who),px=s.S.foundry.px;
 s.declare(n.i,was.i,['chips'],x.id);x.ctrl=n.i;s.foundryDay();
 assert.equal(l.who,n.i);assert(s.S.foundry.px>px);assert.match(s.chipStop(l),/Restarting/);assert.equal(s.lines(n.i),0);
 s.S.day=l.hit;x.dev=0;s.S.fights=[];x.sg=null;assert.equal(s.lines(n.i),l.lv);
 const b=s.live().find(b=>b!==n&&b!==was&&!s.war(n.i,b.i));s.P(n.i,b.i).tr=1;s.P(n.i,b.i).sa=0;
 const t=n.ec.tre;s.foundryMonth();assert(n.ec.tre>t,'foreign firms pay the new owner');assert(s.stores(n).chips>=l.lv*D.chipLines);
 assert.equal(s.toggleChipBan(b.i),'ban');assert.match(s.chipAccess(b.i,n.i),/banned/);assert.equal(s.toggleChipBan(b.i),'open');
 n.ec.tre=100;const lv=l.lv;if(lv<D.chipMax){assert(s.expandFoundry(n,l.r));s.S.day+=181;s.foundryMonth();assert.equal(l.lv,lv+1)}
 assert(s.setChipAsk(2));assert(s.chipPrice(b.i,n.i)>D.chipBase*s.S.foundry.px*1.2);
 assert.equal(s.S.board['c'+l.r].issuer,n.i);assert(Number.isFinite(s.chipPrice(n.i,n.i)));
}
{ /* AI goes dark without chips and comes back with them */
 const s=outsider('dark'),n=s.me,h=n.hz,q=h.stock;for(const b of s.live())if(b!==n){s.P(n.i,b.i).tr=s.P(n.i,b.i).al=0}
 n.ec.gdp=5000;n.compute=n.nationalAI=true;h.science=3;h.cyber=2;q.water=24;q.chips=2;
 for(let m=0;m<4;m++){s.S.day+=30;s.S.mo++;q.water=24;s.industryMonth()}assert(!n.nationalAI&&h.offline);assert(s.advise().some(a=>a.go==='econ:chips'));
 q.chips=5;s.S.day+=30;q.water=24;s.industryMonth();assert(n.nationalAI);
}
{ /* a campaign from before the foundries gets them on its first month */
 const s=D.newGame({seed:'old',shape:6,me:0}),raw=JSON.parse(JSON.stringify(s.save()));delete raw.foundry;delete raw.street;for(const k in raw.board)if(raw.board[k].chip)delete raw.board[k];for(const n of raw.N){delete n.sen;n.hz.factory=true}
 raw.day=720;raw.mo=24;const t=new D.Sim(raw,s.G);for(let i=0;i<65;i++){t.step();t.drain();while(t.S.dec.length)t.decide(0)}
 assert.equal(t.S.foundry.lands.length,4);assert(t.S.street.rich.length>=4);assert(t.live().filter(n=>D.GOV[n.gov].demo).every(n=>n.sen?.list.length));
}
console.log('Foundry countries, trade, contracts, conquest, bans, AI supply and old campaigns passed');
