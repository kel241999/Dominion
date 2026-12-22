/* Random fleets fought out by the two admirals, for fitting the odds in new/navy.js. usage: node test/seasample.js [count] [seed] > file */
const D=require('./eng')('new'),r=new D.Rng('seasample'+(process.argv[3]||'')),N=+process.argv[2]||4000;
const side=()=>{
 const ships=r.weighted([0,1,2,3,4,5,6,8,10,13,17],x=>x===0?.35:1),tech=r.r(1,1.9),mix=ships>2&&r.chance(.25)?1.15:1,decks=ships&&r.chance(.3)?(r.chance(.25)?2:1):0,air=r.chance(.35)?r.i(1,2):0,subs=r.chance(.62)?r.i(1,9):ships?0:2;
 return {ships,tech,power:ships*tech*mix,subs,subPower:1.35*subs*tech,guard:r.chance(.3),seal:r.chance(.2),deck:decks>0,decks,hulls:Array.from({length:decks},()=>r.chance(.7)?1:r.r(.2,1)),wings:Math.min(decks>1?3:2,air+decks),tracked:r.chance(.12)};
};
const f=s=>{const g=Math.min(s.ships,6),u=Math.min(3,s.subs);const t=Math.pow(s.tech,.54);return [g?g*Math.pow(s.power/g,.54):0,s.guard?t:0,s.seal?t:0,s.hulls.reduce((a,h)=>a+.4+.6*h,0)*t,s.wings*t,u?u*Math.pow(s.subPower/u,.54):0,u&&s.tracked?u*Math.pow(s.subPower/u,.54):0,s.ships?1:0]};
console.log('win,'+['a','b'].flatMap(k=>['ship','guard','seal','deck','wing','sub','trk','surf'].map(x=>x+k)).join());
for(let i=0;i<N;i++){const A=side(),B=side();/* half the time an even match, so the fit sees the close ones */if(r.chance(.6)&&A.ships){B.ships=A.ships;B.power=A.power*r.r(.72,1.4)}
 const o=new D.FleetBattle('s'+(process.argv[3]||'')+i,[A,B],true).run();console.log([+o.win,...f(A),...f(B)].map(x=>typeof x==='number'?+x.toFixed(3):x).join())}
