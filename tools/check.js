// node tools/check.js <id> [outdir]: fits every screen, every level can be won, old saves carry on, every piece answers a touch. Exit 1 on failure.
const { chromium } = require('playwright'),
  { open, finish, oldStates } = require('./play.js'),
  { touches } = require('./touch.js');
const SIZES = [
  [320, 418],
  [375, 560],
  [393, 852],
  [280, 653],
  [852, 340],
  [1200, 760],
];
const fit = () => {
  const R = (e) => e.getBoundingClientRect(),
    r = [],
    S = R(document.getElementById('stage')),
    d = document.documentElement;
  if (d.scrollWidth > innerWidth + 1 || d.scrollHeight > innerHeight + 1) r.push('page overflows');
  if (S.height < innerHeight * 0.4) r.push('stage too short ' + S.height.toFixed());
  if (/NaN|undefined/.test(document.getElementById('stage').innerHTML)) r.push('NaN or undefined in the drawing');
  document.querySelectorAll('#stage button').forEach((e) => {
    const b = R(e),
      name = e.id || e.className || e.textContent;
    if (!b.width) return;
    if (b.width < 27.5 || b.height < 27.5) r.push(`tiny button ${name} ${b.width.toFixed()}x${b.height.toFixed()}`);
    if (
      !e.closest('.scroll') &&
      (b.left < S.left - 2 || b.right > S.right + 2 || b.top < S.top - 2 || b.bottom > S.bottom + 2)
    )
      r.push('button outside the stage: ' + name);
  });
  return [...new Set(r)].slice(0, 6);
};
const win = async ([level, state]) => {
  const m = window.matchbox,
    made = !m.ready(level),
    start = performance.now();
  try {
    await m.go(level, state);
    const ms = performance.now() - start;
    if (m.over()) return { ms, made, e: 'over at the start' };
    await m.solve();
    for (let k = 0; k < 120 && !m.over(); k++) await new Promise((r) => setTimeout(r, 50));
    const key = Object.keys(localStorage).find((k) => k.startsWith('arcade-'));
    const kept = m.over() && JSON.parse(localStorage[key]).won.includes(level);
    return { ms, made, e: kept ? '' : 'solve() did not win' };
  } catch (e) {
    return { ms: 0, e: e.message };
  }
};
/** Endless games are played this far, and at a few levels beyond. */
const MADE = 2000;

(async () => {
  const [, , id, out] = process.argv,
    bad = [],
    browser = await chromium.launch();
  let levels = 0,
    played = 0,
    carried = 0;
  const jobs = [
    async () => bad.push(...(await touches(id, browser))),
    async () => {
      for (const [w, h] of SIZES) {
        const g = await open(id, { w, h, browser }),
          n = Math.min(MADE, await g.page.evaluate(() => window.matchbox.levels));
        for (const level of [1, Math.ceil(n / 2), n, ...(n < MADE ? [] : [3456])]) {
          await g.page.evaluate((l) => window.matchbox.go(l), level);
          await g.page.waitForTimeout(900);
          const r = await g.page.evaluate(fit);
          if (r.length) bad.push(`${w}x${h} level ${level}: ${r}`);
          if (out) await g.shot(`${out}/${id}-${w}x${h}-L${level}.png`);
        }
        if (g.errors.length) bad.push(`${w}x${h} errors: ${g.errors.slice(0, 3)}`);
        await g.close();
      }
    },
    async () => {
      const g = await open(id, { browser });
      levels = await g.page.evaluate(() => window.matchbox.levels);
      // Of the levels made on the phone every 40th is played.
      const list = Array.from({ length: Math.min(MADE, levels) }, (_, i) => i + 1).filter(
        (i) => i <= 60 || levels < 200 || i % 40 === 0,
      );
      if (levels > MADE) list.push(MADE + 1, 3456, 5678, 12345); // they never end
      for (const i of list) {
        const r = await g.page.evaluate(win, [i, null]);
        played++;
        if (r.e) bad.push(`level ${i}: ${r.e}`);
        if (r.ms > (r.made ? 6000 : 600)) bad.push(`level ${i}: slow to start, ${r.ms | 0} ms`);
      }
      if (g.errors.length) bad.push(`errors: ${g.errors.slice(0, 3)}`);
      await g.close();
    },
    async () => {
      const states = await oldStates(id, browser),
        g = await open(id, { browser });
      for (const [i, state] of Object.entries(states)) {
        if (!state) continue;
        const r = await g.page.evaluate(win, [+i, state]);
        if (r.e) bad.push(`level ${i} from an old half-played save: ${r.e}`);
        else carried++;
      }
      if (g.errors.length) bad.push(`errors with old saves: ${g.errors.slice(0, 3)}`);
      await g.close();
    },
  ];
  await Promise.all(jobs.map((j) => j().catch((e) => bad.push(e.message.slice(0, 300)))));
  await browser.close();
  await finish();
  console.log(
    id,
    bad.length
      ? 'FAIL\n  ' + bad.slice(0, 25).join('\n  ')
      : `OK: ${levels} levels, ${played} played and won, ${carried} old saves carried on, fits every screen, all touches answered`,
  );
  process.exit(bad.length ? 1 : 0);
})();
