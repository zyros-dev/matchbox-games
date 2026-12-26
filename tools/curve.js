// Draws the difficulty of every level: node tools/curve.js <game> <out.png> [ratings of the first levels, with commas]
// Reads tools/ratings/<game>.txt and prints how far the levels are from what was wanted.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const [id, out, before = ''] = process.argv.slice(2);
const rows = fs
  .readFileSync(path.join(__dirname, `ratings/${id}.txt`), 'utf8')
  .trimEnd()
  .split('\n')
  .map((l) => l.split(' ').map(Number));
const first = before ? before.split(',').map(Number) : [];
const all = [...first, ...rows.map((r) => r[0])];
const off = rows.map(([a, b]) => Math.abs(a - b));
console.log(
  `${id}: ${rows.length} levels, mean off ${(off.reduce((a, b) => a + b, 0) / off.length).toFixed(2)}, worst ${Math.max(...off).toFixed(2)}, more than 0.5 off: ${off.filter((o) => o > 0.5).length}, from ${Math.min(...rows.map((r) => r[0]))} to ${Math.max(...rows.map((r) => r[0]))}`,
);
const top = Math.ceil(Math.max(8, ...all));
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
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 900, height: 640 } });
  await p.setContent(
    `<style>body{margin:0;background:#1d0b22}text{fill:#fff0e2;font:14px sans-serif}</style>${chart(`${id}: the first ${Math.min(120, all.length)} levels`, all.slice(0, 120), false)}${chart('All levels', all, true)}`,
  );
  await p.screenshot({ path: out });
  await b.close();
})();
