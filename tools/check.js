// node check.js <id> [outdir]  : fit at many sizes, every level solvable, saving works. Exit 1 on failure.
const { chromium } = require('playwright'),
  { open } = require('./play.js');
(async () => {
  const id = process.argv[2],
    out = process.argv[3],
    bad = [];
  const browser = await chromium.launch();
  const sizes = [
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
    if (S.height < innerHeight * 0.45) r.push('stage too short ' + S.height);
    document.querySelectorAll('button').forEach((e) => {
      const b = R(e);
      if (!b.width || e.closest('.k-veil')) return;
      if (b.width < 27.5 || b.height < 27.5)
        r.push(
          'tiny button ' + (e.id || e.className || e.textContent) + ' ' + b.width.toFixed() + 'x' + b.height.toFixed(),
        );
      if (
        e.closest('#stage') &&
        !e.closest('.scroll') &&
        (b.left < S.left - 2 || b.right > S.right + 2 || b.top < S.top - 2 || b.bottom > S.bottom + 2)
      )
        r.push('button outside stage ' + (e.id || e.className || e.textContent));
    });
    return [...new Set(r)].slice(0, 6);
  };
  let levels = 0;
  await Promise.all([
    (async () => {
      for (const [w, h] of sizes) {
        const g = await open(id, { w, h, browser });
        levels = await g.page.evaluate(() => Kit.levels);
        for (const n of [1, Math.ceil(levels / 2), levels]) {
          await g.page.evaluate((n) => Kit.test.go(n), n);
          await g.page.waitForTimeout(250);
          const r = await g.page.evaluate(fit);
          if (r.length) bad.push(`${w}x${h} level ${n}: ${r}`);
          if (out) await g.shot(`${out}/${id}-${w}x${h}-L${n}.png`);
        }
        if (g.errors.length) bad.push(`${w}x${h} errors: ` + g.errors.slice(0, 3));
        await g.close();
      }
    })(),
    (async () => {
      const g = await open(id, { browser }),
        n = await g.page.evaluate(() => Kit.levels);
      if (n < 30) bad.push('only ' + n + ' levels');
      for (let i = 1; i <= n; i++) {
        const r = await g.page.evaluate(async (i) => {
          const t = performance.now();
          try {
            Kit.test.go(i);
            const ms = performance.now() - t;
            if (Kit.over) return { e: 'already over at start' };
            await Kit.test.solve();
            for (let k = 0; k < 80 && !Kit.over; k++) await new Promise((r) => setTimeout(r, 50));
            return {
              ms,
              e: Kit.over && JSON.parse(localStorage['arcade-' + ID()]).won.includes(i) ? '' : 'solve() did not win',
            };
          } catch (e) {
            return { e: e.message };
          }
          function ID() {
            return Object.keys(localStorage)
              .find((k) => k.startsWith('arcade-'))
              .slice(7);
          }
        }, i);
        if (r.e) bad.push(`level ${i}: ${r.e}`);
        if (r.ms > 600) bad.push(`level ${i}: slow to start ${r.ms | 0}ms`);
      }
      await g.page.evaluate(() => Kit.test.go(2));
      const a = await g.page.evaluate(() => Kit.stage.textContent);
      await g.page.reload();
      await g.page.waitForFunction(() => window.kitReady);
      if ((await g.page.evaluate(() => Kit.level)) !== 2) bad.push('level not kept after reload');
      if ((await g.page.evaluate(() => Kit.stage.textContent)) !== a)
        bad.push('level 2 differs after reload (levels must be deterministic)');
      if (g.errors.length) bad.push('errors: ' + g.errors.slice(0, 3));
      await g.close();
    })(),
  ]);
  await browser.close();
  console.log(
    id,
    bad.length ? 'FAIL\n  ' + bad.slice(0, 25).join('\n  ') : `OK, ${levels} levels solved, fits all sizes`,
  );
  process.exit(bad.length ? 1 : 0);
})();
