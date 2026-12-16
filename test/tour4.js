/* the new screens, one by one */
(async()=>{const t=await require('./shot')('index.html',{dir:'new',d:1.5});const full=async(nm,ms=480)=>{await t.wait(ms);await t.shot(nm)};
await full('a01-title');
await t.act('mode:lead');await t.wait(300);await t.ev(()=>{D.ui.ngo.seed='amber-harbor-12';D.ui.build()});await t.act('pick:1');await full('a02-nation',900);
console.log('mine',await t.act('mine'));await full('a03-mine',600);
await t.ev(()=>{const set=(k,v)=>{const e=document.querySelector('#mk-'+k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};set('leader','Markel Everette');set('nation','New Haven');set('city','Hargett');set('party','The Long Road');document.querySelector('#sh .shb').scrollTop=430});await full('a04-mine2');
await t.act('mkr');await t.ev(()=>{const e=[...document.querySelectorAll('[data-a^="mkf:"]')][3];e.click()});await t.ev(()=>document.querySelector('#sh .shb').scrollTop=430);await full('a05-mine3');
console.log('ok',await t.act('mkok'));await full('a06-nation2',700);
await t.act('begin');await full('a07-brief',1200);await t.act('brief');await full('a08-amb',700);
await t.ev(()=>document.querySelector('[data-a^="ambset:"]').click());await full('a09-map',900);
console.log(t.errs);await t.close()})()
