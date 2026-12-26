// node tools/side.js <id> <outdir> [levels]: the same half-played level before and after, to compare by eye.
const { chromium } = require('playwright'),
  { open, finish, oldStates } = require('./play.js');
(async () => {
  const [, , id, out, list] = process.argv,
    browser = await chromium.launch(),
    states = await oldStates(id, browser);
  const levels = list ? list.split(',') : Object.keys(states).filter((_, i, a) => i === 3 || i === a.length - 2);
  for (const level of levels)
    for (const old of [true, false]) {
      const save = { level: +level, max: +level, won: [], state: states[level], snd: false, seen: true };
      const g = await open(id, { browser, old, save, w: 390, h: 700 });
      await g.page.waitForTimeout(900);
      await g.shot(`${out}/${id}-L${level}-${old ? 'before' : 'after'}.png`);
      if (g.errors.length) console.log(level, old ? 'before' : 'after', g.errors.slice(0, 3));
      await g.close();
    }
  await browser.close();
  await finish();
  console.log(`Compare ${id}-L*-before.png and -after.png in ${out}`);
})();
