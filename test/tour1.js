(async()=>{const t=await require('./shot')('orig.html',{dir:'orig'});
await t.wait(800);await t.shot('01-title');
console.log(await t.act('mode:lead'));await t.wait(900);await t.shot('02-setup');
console.log(await t.act('pick:0'));await t.wait(900);await t.shot('03-nation');
console.log(await t.act('begin'));await t.wait(1300);await t.shot('04-brief');
console.log(await t.act('brief'));await t.wait(600);await t.shot('05-map');
console.log(t.errs);await t.close()})()
