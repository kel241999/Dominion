const {chromium} = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => r.request().url() === 'http://localhost/preview'
      ? r.fulfill({path:'preview.html',contentType:'text/html'}) : r.abort());
    await page.goto('http://localhost/preview');
    await page.evaluate(async () => {
      const original = D.fieldMesh;
      const seen = window.seen = {};
      D.fieldMesh = (mesh,name,...args) => {
        if (args[8]) seen.step = true;
        if (args[9]) seen.kick = true;
        seen[name] = true;
        original(mesh,name,...args);
      };
      const sim = D.newGame({seed:'kit2030',me:0});
      const landscape = new D.Landscape(sim.G);
      const state = JSON.stringify(sim.save());
      for (const region of sim.S.R) landscape.region(sim.G.land[region.id],region,true);
      const colors = ['#35c2ab','#174560'];
      for (const type of ['jet','ship','arm','inf']) D.forces.icon(type,colors);
      if (JSON.stringify(sim.save()) !== state || await D.store.unpack(await D.store.pack(state)) !== state)
        throw Error('Save round trip failed');
    });
    for (const name of ['peak','tower','inf','arm','turret','ship','jet'])
      assert(await page.evaluate(k => window.seen[k],name),name);
    await page.locator('[data-a=quick]').first().tap();
    await page.locator('[data-a=qgo]').first().tap();
    await page.locator('[data-u=arm]').tap();
    await page.touchscreen.tap(190,465);
    await page.locator('[data-u=inf]').tap();
    await page.touchscreen.tap(245,425);
    await page.getByText('Start battle',{exact:true}).tap();
    await page.waitForFunction(() => seen.step && seen.kick);
    await page.screenshot({path:'battle.png'});
    assert.deepEqual(errors,[]);
    console.log('Passed',await page.evaluate(() => seen));
  } finally {
    await browser.close();
  }
})();
