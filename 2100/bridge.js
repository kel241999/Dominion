/* Orbital bridge. Keep Modern's input routing and accessibility settings. */
(function(D){
'use strict';
const U=D.ui,E=U.esc,A=U.ACT;
const glyph={
 lead:'M12 2 2 20l10-5 10 5Z M12 7v8',
 quick:'M3 3l5 1 12 13-3 3L4 8z M15 21l6-6 M15 8l4-4 2-1-1 5-3 3 M3 15l6 6 M4 17l-2 4 4-2 4-5',
 saves:'M4 3h13l4 4v14H3V3z M7 3v6h9V3 M7 21v-8h10v8',
 more:'M5 3v8m0 4v6M12 3v3m0 4v11M19 3v12m0 4v2M3 11h4v4H3zm7-5h4v4h-4zm7 9h4v4h-4z',
 next:'M5 12h14m-6-6 6 6-6 6',
 play:'M7 4v16l13-8z'
};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyph[k]+'"/></svg>';
const key=(act,icon,txt,sub='')=>'<button class="glass" data-a="'+act+'">'+svg(icon)+'<span>'+txt+(sub?'<small>'+sub+'</small>':'')+'</span>'+svg('next')+'</button>';
U.bridge=function(){
 const t=document.querySelector('#ti'),a=D.store.continuation();
 t.classList.remove('off');
 t.innerHTML=`<div class="plat"></div>
 <section class="pad2100" aria-label="Orbital command">
 <div class="bridgeID"><svg width="32" height="26" viewBox="0 0 36 28" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="18" cy="14" r="11"/><ellipse cx="18" cy="14" rx="18" ry="4" transform="rotate(-28 18 14)"/><path d="m13 17 5-11 5 11-5-3Z" fill="currentColor"/></svg> OCV &nbsp; / &nbsp; MERIDIAN <i></i> <b>LINKED</b></div>
 <div class="crest2100"><h1>DOMINION</h1><div class="year2100">2100</div></div>
 <div class="keys2100">
 ${a?key('cont:'+a[0],'play','Continue',E(a[1].nm)+' &nbsp; / &nbsp; '+D.fdate(a[1].day,a[1].y0)):''}
 ${key('mode:lead','lead',a?'New campaign':'Lead a nation',a?'':'Campaign &nbsp; / &nbsp; 01 Jan 2100')}
 ${key('quick','quick','Quick battle')}
 ${key('slots','saves','Saved games')}
 ${key('flightModes','more','More modes')}
 </div>
 <footer><span>ORBIT 01</span><span class="pulse2100"></span><span>ALT &nbsp; 408 KM</span></footer>
 </section>`;
};
A.flightModes=()=>U.open(()=>({t:'More modes',s:'OCV Meridian',b:[['mode:sandbox','Sandbox'],['mode:god','God mode'],['gameday','Game day'],...(U.hall.length?[['hall','Hall of leaders']]:[])].map(([k,l])=>'<button style="width:100%;margin:5px 0" class="btn" data-a="flight:'+k+'">'+l+'</button>').join('')}));
A.flight=args=>{U.shut(true);if(Array.isArray(args))A[args[0]](args[1]);else A[args]()};
// Keep map state available to the drill preview without simulating a hidden world.
const frame=U.frame;
U.frame=function(dt){
 if(!U.live&&!U.ngo&&!U.bv&&!U.gd)return;
 return frame.call(this,dt)
};
const brief=U.mBrief;
U.mBrief=function(){
 if(!U.sim.S.orbit2100)return brief();
 const s=U.sim,n=s.me;
 U.modalOpen(`<div class="mt"><span>01 JAN 2100 &nbsp; / &nbsp; MERIDIAN</span><h2>We lost the midnight feed.</h2></div>
 <div class="mc"><p>${E(n.leader.nm)}, the lights below us are ${E(n.name)}. Seventy years ago the first national AIs went online. Now they run everything from crop deliveries to border patrols.</p><p>Two satellites just collided. Your government has three different accounts of who moved first. Your commander is on the line.</p><p>Time runs on the World map and stops for decisions. Open Military → Orbital command to direct the ship.</p></div>
 <div class="mf"><button class="btn pri" data-a="firstSignal">Answer the call</button></div>`,'#114355');
};
A.firstSignal=()=>{U.close(true);U.spd=U.last=1;U.hud();U.pump()};
})(globalThis.D);
