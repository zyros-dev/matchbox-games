const { chromium } = require('playwright'),
  { open, finish } = require('./play.js');
const SIZES = [
  [320, 568],
  [375, 560],
  [393, 852],
  [280, 653],
  [852, 340],
  [1200, 760],
];
const [, , id, out] = process.argv;
const bad = [];

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

async function sizes(browser) {
  for (const [w, h] of SIZES) {
    const g = await open(id, { w, h, browser });
    const shot = async (name) => out && (await g.shot(`${out}/${id}-${w}x${h}-${name}.png`));
    await g.page.waitForTimeout(300);
    await shot('start');
    await g.page.evaluate(() => (window.matchbox.begin(7), window.matchbox.auto(12, 1)));
    await g.page.waitForTimeout(120);
    await shot('later');
    const wide = await g.page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    if (wide) bad.push(`${w}x${h}: page overflows`);
    if (g.errors.length) bad.push(`${w}x${h} errors: ${g.errors.slice(0, 3)}`);
    await g.close();
  }
}

async function bots(browser) {
  const g = await open(id, { browser });
  const play = (skill, seconds, seeds) =>
    g.page.evaluate(
      ([k, s, list]) =>
        list.map((seed) => {
          window.matchbox.begin(seed);
          return window.matchbox.auto(s, k);
        }),
      [skill, seconds, seeds],
    );
  const seeds = [1, 2, 3, 4, 5, 6, 7];
  const report = [];
  for (const skill of [0, 0.5, 1]) {
    const runs = await play(skill, 300, seeds);
    report.push(
      `skill ${skill}: score ${middle(runs.map((r) => r.score))}, ${middle(runs.map((r) => r.seconds)).toFixed(0)} s, ended ${runs.filter((r) => r.over).length}/7`,
    );
    if (skill === 0 && runs.some((r) => !r.over)) bad.push('a careless player never loses');
    if (skill === 1 && runs.some((r) => r.score === 0)) bad.push('a good player scores nothing');
  }
  const [a, b] = await play(1, 60, [42, 42]);
  if (JSON.stringify(a) !== JSON.stringify(b))
    bad.push(`the same seed gives another run: ${JSON.stringify(a)} and ${JSON.stringify(b)}`);
  if (g.errors.length) bad.push(`bot errors: ${g.errors.slice(0, 3)}`);
  await g.close();
  return report;
}

async function restart(browser) {
  const g = await open(id, { browser });
  const { page } = g;
  await page.touchscreen.tap(187, 330);
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.matchbox.begin(3);
    for (let k = 0; k < 20 && !window.matchbox.over(); k++) window.matchbox.auto(60, 0);
  });
  if (!(await page.evaluate(() => window.matchbox.over()))) bad.push('the run did not end');
  await page.evaluate(() => (document.getElementById('end').hidden = false));
  await page.locator('#again').tap();
  if (await page.evaluate(() => window.matchbox.over())) bad.push('Play again does not start a run');
  const saved = await page.evaluate((k) => JSON.parse(localStorage[k]), `arcade-${id}`);
  if (!(saved.runs >= 1)) bad.push('the run was not saved');
  const slow = await page.evaluate(
    () =>
      new Promise((done) => {
        const gaps = [];
        let last = performance.now();
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (gaps.length < 90) requestAnimationFrame(tick);
          else done(gaps.sort((a, b) => a - b)[45]);
        };
        requestAnimationFrame(tick);
      }),
  );
  if (g.errors.length) bad.push(`errors: ${g.errors.slice(0, 3)}`);
  await g.close();
  return `a frame takes ${slow.toFixed(0)} ms here`;
}

(async () => {
  const browser = await chromium.launch();
  const jobs = [sizes, bots, restart].map((job) => job(browser).catch((e) => void bad.push(e.message.slice(0, 300))));
  const [, report, frames] = await Promise.all(jobs);
  await browser.close();
  await finish();
  console.log(id, bad.length ? `FAIL\n  ${bad.join('\n  ')}` : 'OK');
  console.log(`  ${[...(report ?? []), frames].join('\n  ')}`);
  process.exit(bad.length ? 1 : 0);
})();
