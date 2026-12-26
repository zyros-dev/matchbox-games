// Makes levels as the phone does, prints how long they took and how far they are from the wanted difficulty, and draws it.
// node tools/curve.js <game> <out.png> [last level]
const { chromium } = require('playwright');

const [id, out, last = '200'] = process.argv.slice(2);
const first = [];
let all = [];
let top = 8;

async function measure() {
  const { generator } = await import(`../src/games/${id}/generate.ts`);
  const from = generator.recipe.first + 1;
  const rows = [];
  for (let n = from; n <= Number(last); n++) {
    const start = performance.now();
    const { rating } = generator.best(n);
    rows.push({ rating, ms: performance.now() - start, off: Math.abs(rating - generator.wanted(n)) });
  }
  const sorted = (key) => rows.map((r) => r[key]).sort((a, b) => a - b);
  const part = (list, p) => list[Math.min(list.length - 1, Math.floor(list.length * p))];
  const ms = sorted('ms');
  const off = sorted('off');
  console.log(
    `${id}: levels ${from} to ${last}, ms: half under ${part(ms, 0.5).toFixed()}, 9 of 10 under ${part(ms, 0.9).toFixed()}, worst ${part(ms, 1).toFixed()}; off by ${(off.reduce((a, b) => a + b, 0) / off.length).toFixed(2)} on average, worst ${part(off, 1).toFixed(2)}`,
  );
  all = rows.map((r) => r.rating);
  top = Math.ceil(Math.max(8, ...all));
}

const chart = (title, list, dots) => {
  const x = (i) => 40 + (i / Math.max(1, list.length - 1)) * 840;
  const y = (v) => 290 - (v / top) * 240;
  const grid = Array.from(
    { length: top + 1 },
    (_, v) => `<path d="M40 ${y(v)}H880" stroke="#4a2850"/><text x="14" y="${y(v) + 5}">${v}</text>`,
  );
  const line = (from, to, c) =>
    `<polyline fill="none" stroke="${c}" stroke-width="2" points="${list
      .slice(from, to)
      .map((v, i) => `${x(i + from)},${y(v)}`)
      .join(' ')}"/>`;
  const marks = list.map(
    (v, i) =>
      `<circle cx="${x(i)}" cy="${y(v)}" r="${dots ? 1.6 : 3}" fill="${i < first.length ? '#ffb648' : '#5fd0ff'}"/>`,
  );
  return `<svg width="900" height="310"><text x="40" y="28" font-weight="700" font-size="20">${title}</text>${grid.join('')}${dots ? '' : line(0, first.length, '#ffb648') + line(Math.max(0, first.length - 1), list.length, '#5fd0ff')}${marks.join('')}</svg>`;
};
(async () => {
  await measure();
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 900, height: 640 } });
  await p.setContent(
    `<style>body{margin:0;background:#1d0b22}text{fill:#fff0e2;font:14px sans-serif}</style>${chart(`${id}: the first ${Math.min(120, all.length)} made levels`, all.slice(0, 120), false)}${chart('All levels', all, true)}`,
  );
  await p.screenshot({ path: out });
  await b.close();
})();
