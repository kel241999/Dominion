/* fortunes, companies of your own, shares, favors, levies and crashes */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const reload=s=>new D.Sim(JSON.parse(JSON.stringify(s.save())),s.G);
const make=seed=>{const s=D.newGame({seed,shape:6,me:0});s.S.me.auto=1;for(let i=0;i<90;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}s.S.me.office='head';return s};
{ /* the four known donors are on the list, and every stake is in a real company */
 const s=make('club'),T=s.street();
 for(const nm of ['Mira Sol','Ari Venn','Dev Orin','Lena Kade'])assert(T.rich.some(z=>z.nm===nm&&z.don!=null),nm);
 assert(T.rich.length<=14);assert(T.rich.filter(z=>z.home===0).length>=1);
 const sum={};for(const z of T.rich){assert(s.worth(z)>0);for(const k in z.own){assert(s.S.board[k],k);sum[k]=(sum[k]||0)+z.own[k]}}
 for(const k in sum)assert(sum[k]<=1.0001,'nobody owns more than there is');
 /* worth follows the share price */
 const z=T.rich.find(z=>Object.keys(z.own).length),k=Object.keys(z.own)[0],w=s.worth(z);s.nudge(k,.5);assert(s.worth(z)>w);
 assert.deepEqual(reload(s).S.street,s.S.street);
}
{ /* a company of your own: start, profit, grow, list, sell */
 const s=make('firm'),n=s.me;n.ec.tre=200;const t=n.ec.tre,b=s.foundBiz(1);assert(b&&n.ec.tre<t);assert.equal(s.foundBiz(1),false,'one of each');
 assert.equal(s.goPublic(b.id),false);assert.match(s.sellLock(b),/year/);
 for(let i=0;i<360;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}s.S.me.office='head';n.ec.tre=200;
 assert(b.sum!==0);assert(s.growBiz(b.id));assert.equal(b.lv,2);assert.equal(s.growBiz(b.id),false,'one step at a time');
 s.street().mood=60;const u=n.ec.tre,got=s.goPublic(b.id);assert(got>0&&Math.abs(n.ec.tre-u-got)<1e-9);assert(s.S.board[b.key]);assert.equal(b.own,.51);
 for(let i=0;i<60;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}assert(s.S.board[b.key],'stays listed');
 s.S.me.office='head';const z=s.street().rich[0];z.cash=500;z.fr[0]=60;z.home=0;const o=s.sellBiz(b.id);assert(o);assert(!n.biz.length);assert(o.z.own[b.key]>=.5);
 for(let i=0;i<60;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}assert(s.S.board[b.key],'lives on under its new owner');
}
{ /* shares: what you pay is what you hold, and they pay dividends */
 const s=make('hold'),n=s.me;n.ec.tre=100;const k=s.companies().find(q=>!s.war(0,q.x.issuer)&&!(q.x.issuer!==0&&s.P(0,q.x.issuer).sa)).k;assert(s.buyShares(k,2));
 assert(Math.abs(n.hz.holdings[k]*s.S.board[k].price-2)<.35);assert(s.stakeOf(n,k)>0);s.streetMonth();assert(n.ec.iq.dividends>0);assert.equal(s.buyShares(k,1e6),false);
}
{ /* friends and enemies */
 const s=make('talk'),n=s.me,m=s.S.me,z=s.street().rich.find(z=>z.don===0);z.home=0;z.cash=30;m.pc=150;
 assert(s.tycoonAct(z.id,'dinner'));assert.equal(s.favor(z,0),14);assert.equal(s.tycoonAct(z.id,'dinner'),false,'not twice in a month');
 s.r.chance=()=>true;const c=z.cash;assert(s.tycoonAct(z.id,'invest'));assert(z.cash<c);
 const k=Object.keys(s.S.board).find(k=>s.S.board[k].issuer===0);z.own[k]=.5;const big=Object.keys(z.own).filter(k=>s.S.board[k].issuer===0).sort((a,b)=>s.capOf(b)-s.capOf(a))[0],cap=s.capOf(big);assert(s.tycoonAct(z.id,'break'));assert(s.capOf(big)<cap);assert(s.favor(z,0)<0);
 m.pc=50;const t=n.ec.tre,v=s.levy();assert(v>0&&Math.abs(n.ec.tre-t-v)<1e-9);assert.equal(s.levy(),false);for(const y of s.street().rich)assert(y.cash>=0);
 /* the old campaign deals now move their companies */
 const y=s.street().rich.find(z=>z.don===3);assert(s.civicOrder(n,'pact',3));n.ec.tre=100;const f=s.favor(y,0);assert(s.civicOrder(n,'honor',0));assert(s.favor(y,0)>f);
}
{ /* a crash hurts and passes */
 const s=make('crash'),a=D.sum(s.companies().map(q=>q.cap));s.streetCrash(new D.Rng('x'));assert(D.sum(s.companies().map(q=>q.cap))<a*.9);assert(s.S.dec.some(d=>d.k==='crash'));s.S.dec=s.S.dec.filter(d=>d.k==='crash');s.decide(1);
 for(let i=0;i<360;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0)}for(const z of s.S.street.rich)assert(Number.isFinite(s.worth(z)));
}
{ /* thirty years without a runaway */
 const s=make('long');for(let i=0;i<30*360;i++){s.step();s.drain();while(s.S.dec.length)s.decide(0);if(s.S.me?.side)s.pickSide(false);if(!s.me?.alive)break}
 const T=s.S.street,g=D.sum(s.live().map(n=>n.ec.gdp)),top=s.richList()[0].v;assert(T.ix>300&&T.ix<40000,'index '+T.ix);assert(top<g*.05,'the richest person is not a country: '+top);
 console.log('Thirty years:',Math.round(T.ix),'index, richest',top.toFixed(0)+'B of',g.toFixed(0)+'B,',T.rich.length,'billionaires,',Math.round(JSON.stringify(T).length/1024)+' KB');
}
console.log('Billionaires, companies, shares, favors, levy and crash passed');
