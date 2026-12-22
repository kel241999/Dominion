/* A relaxed player on a phone, for balance tests. Drops a card every few seconds, leaves the army on its first order,
   fires the arsenal when it is ready and there is a crowd to hit, rallies when people are hurt, and buys an upgrade only
   when the supply would otherwise sit there. No dodging, no focus fire, no perfect timing. */
module.exports=function(D){
 const hyp=Math.hypot;
 function crowd(b){const E=b.units.filter(u=>u.s===1&&u.hp>0&&u.y>10&&u.ar<3);let best=null,m=0;for(const e of E){let n=0;for(const z of E)if(hyp(z.x-e.x,z.y-e.y)<58)n+=z.t==='jug'?4:1;if(n>m){m=n;best=e}}return m>=2?best:null}
 return function play(b,o={}){
  const r=new D.Rng('casual:'+b.c.seed),slow=o.slow||1;b.autoDeploy(0);b.start();
  let q=0,card=2,shot=r.r(6,14),rally=r.r(14,26),up=20;
  while(b.phase==='fight'&&q++<30*500){
   b.step(1/30);if(q%30===0)b.drain();const t=q/30;
   if(t>=card){card=t+slow*r.r(2.4,4.6);b.aiPlace(0,0)}
   if(b.cd.strike<=0&&t>=shot){const e=crowd(b);if(e){b.ability(r.chance(.6)?'strike':'salvo',e.x+r.r(-14,14),e.y+r.r(-14,14),0)}shot=t+slow*r.r(3,8)}
   if(b.cd.rally<=0&&t>=rally){if(b.units.filter(u=>u.s===0&&u.hp>0&&u.hp<u.mx*.6).length>1)b.ability('rally',0,0,0);rally=t+slow*r.r(4,12)}
   if(t>=up){up=t+slow*r.r(9,16);if(b.supply[0]>170){const L=b.units.filter(u=>u.s===0&&u.hp>u.mx*.5&&D.UPG[u.t]&&u.ro);if(L.length){const u=r.pick(L);b.buyUp(u,r.i(0,1))}}}
  }
  if(b.phase!=='end')b.finish(0,'time');return b};
};
