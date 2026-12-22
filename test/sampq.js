/* the same for quick battles and the two small event battles: random armies, random strength */
const [,,tag,K0,K1]=process.argv;const D=require('./eng')(process.env.DIR||'new');const fs=require('fs');const out=[],GK=Object.keys(D.GROUND);const TT=Object.keys(D.TERR),ty6=['skir','conv','city','fort','conq','field'];
for(let k=+K0;k<+K1;k++){const ty=ty6[k%6],r=new D.Rng('qq'+tag+k),n0=r.i(4,16),a=[];for(let i=0;i<n0;i++)a.push(r.pick(['inf','inf','inf','arm','arm','def','def','rec','art','sup','air','med']));
 const us=a.map((t,i)=>({i:'q'+i,t,x:12,h:1})),n=Math.max(4,Math.round(n0*Math.exp(r.r(-.6,.6)))),th=[];for(let i=0;i<n;i++)th.push({i:'e'+i,t:r.weighted(D.UK,k=>({inf:.34,arm:.15,def:.13,rec:.09,art:.11,sup:.05,air:.08,med:.05})[k]),x:8,h:1});
 const m=Math.exp(r.r(-.9,.75)),big=r.chance(.4),res=3;const mk=h=>new D.Battle({seed:'s'+tag+k,type:ty,terr:TT[r.i(0,7)],me:0,city:k%2===0,big,hard:h,auto0:1,sides:[{name:'A',col:'#d9604f',col2:'#8c2f2b',tech:1,ready:1,mor:1,units:us.map(u=>({...u})),res},{name:'B',col:'#5f86d8',col2:'#2b4587',tech:1,ready:1,mor:1,units:th.map(u=>({...u})),res:3}]});
 const b0=mk(1),B=mk(m/b0.ratio);B.autoDeploy(0);B.start();let q=0;while(B.phase==='fight'&&q++<30*500){B.step(1/30);if(q%30===0)B.drain()}
 out.push([ty,.5,m.toFixed(3),B.ratio.toFixed(3),n0,n,B.pw[0].toFixed(1),B.pw[1].toFixed(1),res,1,big?1:0,B.win===0?1:0,B.t.toFixed(0),0,0,GK.indexOf(B.terra.k)].join(','))}
fs.writeFileSync(__dirname+'/sampq'+tag+'.csv',out.join('\n'));console.log(tag,out.length)
