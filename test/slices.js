/* a day played in pieces, or cut short by a tap, gives the same campaign as a day played whole */
const assert=require('node:assert/strict'),D=require('./eng')('new');
const run=(seed,mode)=>{const s=D.newGame({seed,shape:-2,me:0});s.S.me.auto=1;for(let i=0;i<1100;i++){if(mode==='whole')s.step();else{let k=0;while(!s.slice(0))if(mode==='taps'&&++k%9===i%9){s.finish();break}}s.drain();while(s.S.dec.length)s.decide(0);if(s.S.me?.side)s.pickSide(false)}return JSON.stringify(s.save())};
for(const seed of ['cut-a','cut-b']){const a=run(seed,'whole');assert.equal(run(seed,'pieces'),a);assert.equal(run(seed,'taps'),a)}
/* a save in the middle of a month holds the whole month */
const s=D.newGame({seed:'mid',shape:6,me:0});for(let i=0;i<29;i++)s.step();for(let i=0;i<6;i++)s.slice(0);assert(s.parts);const S=s.save();assert(!s.parts);assert.equal(S.day,30);assert.equal(S.N[0].h.gdp.length>0,true);
console.log('Days in pieces, taps and saves in mid-month match whole days');
