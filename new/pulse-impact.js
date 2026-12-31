/* Shared simulation for public statements. Call on publication only, never on
   rendering, replies or restoration. No dependency on an era's UI or feed. */
(function(D){
'use strict';
const C=D.clamp;
// Public support, allied trust, rival trust, equities %, Orbit %.
const topics={
 peace:['Peace talks',1.3,1.5,3,1.2,.8,/\b(peace|talks|truce|ceasefire|cease fire|diplomacy|end the war)\b/i],
 force:['Show of force',-.7,1,-4,-1.6,-2.7,/\b(attack|strike|invasion|invade|war|retaliate|threat|destroy|sanctions)\b/i],
 risk:['Market warning',-1.2,-1,-1,-2.1,-4,/\b(crash|panic|ban|fraud|recession|collapse|default|sell)\b/i],
 orbit:['Digital currency',-.3,-.5,-1,-.4,3.6,/\b(orbit|crypto|bitcoin|blockchain|coins?|tokens?)\b/i],
 trade:['Trade pact',.6,2,-1,1.7,1.2,/\b(trade|investment|growth|business|stocks?|markets?|economy|invest)\b/i],
 care:['Community',1.6,1,.5,-.5,.5,/\b(health|schools?|food|aid|families|care|homes?|housing|jobs|community)\b/i],
 unity:['National address',.7,.6,-.5,.4,.6,/.*/]
};
D.pulseTopics=topics;
D.pulseImpact=function(s,text,topic,reach=1){
 const n=s.me;if(!n)return null;
 const id=Object.hasOwn(topics,topic)?topic:Object.keys(topics).find(k=>topics[k][6].test(text));
 const [label,p,a,r,e,c]=topics[id],day=s.S.day;
 const state=n.pulseImpact??={};
 if(state.next>day)return {label,quiet:true,summary:`${label} · Conversation only. Next public reaction in ${state.next-day} days.`};
 const weight=C(reach,.3,1.2)*(state.last===id&&day-state.day<30?.4:1);
 Object.assign(state,{last:id,day,next:day+6});
 const result={label,allies:[],rivals:[]};
 const signed=x=>(x>0?'+':'')+Number(x.toFixed(2));
 const before=n.appr;
 n.appr=C(before+p*weight,0,100);
 result.approval=n.appr-before;
 for(const [key,b] of Object.entries(n.blocs||{})){
  const effect=id==='force'&&key==='vet'?3:id==='trade'&&key==='biz'?2:id==='orbit'&&key==='youth'?2:p;
  b.s=C(b.s+effect*weight,0,100)
 }
 const others=s.live().filter(b=>b!==n);
 const allies=others.filter(b=>s.P(n.i,b.i)?.al&&!s.war(n.i,b.i));
 const rest=others.filter(b=>!allies.includes(b)).sort((x,y)=>s.O(x.i,n.i)-s.O(y.i,n.i));
 const rivals=rest.filter(b=>s.war(n.i,b.i)||s.O(b.i,n.i)<-15);
 if(!rivals.length&&rest.length)rivals.push(rest[0]);
 const board=s.listings();
 function move(b,delta){
  const x=s.exchangeIndex(b),old=x.price;
  x.price=C(old*(1+delta),1,1e8);
  const actual=x.price/old-1;
  x.move=(1+x.move)*(1+actual)-1;
  x.why=[[`Pulse · ${label}`,actual],...x.why].slice(0,3);
  for(const [key,stock] of Object.entries(board))if(stock.issuer===b.i&&!stock.closed)s.nudge(key,actual);
  return actual*100
 }
 for(const [list,change,key] of [[allies,a,'allies'],[rivals,r,'rivals']]){
  for(const b of list){
   const old=s.O(b.i,n.i);
   s.op(b.i,n.i,change*weight);
   result[key].push({name:b.name,delta:s.O(b.i,n.i)-old});
   move(b,change*weight*.002)
  }
 }
 result.stocks=move(n,e*weight/100);
 const coin=board.coin.price;
 s.nudge('coin',c*weight/100);
 result.crypto=(board.coin.price/coin-1)*100;
 for(const b of s.live())if(Number.isFinite(b.hz?.wallet))b.hz.cryptoValue=b.hz.wallet*board.coin.price;
 const group=(name,rows)=>rows.length?name+' '+rows.map(v=>v.name+' '+signed(v.delta)).join(', '):'';
 result.summary=[label,'Approval '+signed(result.approval),'Stocks '+signed(result.stocks)+'%','Orbit '+signed(result.crypto)+'%',group('Allies',result.allies),group('Rivals',result.rivals)].filter(Boolean).join(' · ');
 return result
};
})(globalThis.D);
