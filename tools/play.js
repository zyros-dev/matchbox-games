const { chromium } = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path'),
  { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'),
  OLD = 'e8c0111',
  TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

async function seat(server) {
  for (;;) {
    for (const port of [4601, 4602, 4603, 4604, 4605])
      if (
        await new Promise((r) => {
          server.once('error', () => r(false));
          server.listen(port, () => r(true));
        })
      )
        return port;
    await new Promise((r) => setTimeout(r, 400));
  }
}

let site;
async function serve(id) {
  const { bundle } = await import('./bundle.mjs');
  const built = fs.existsSync(path.join(ROOT, 'src/games', id)) ? await bundle([id]) : new Map();
  const read = (file) => {
    if (file.startsWith('old/')) {
      try {
        return execFileSync('git', ['-C', ROOT, 'show', `${OLD}:${file.slice(4)}`], {
          maxBuffer: 1e8,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
      } catch {
        return null;
      }
    }
    const f = path.join(ROOT, file);
    return built.get(file) ?? (fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f) : null);
  };
  const server = http.createServer((q, s) => {
    const file = decodeURIComponent(q.url.split('?')[0]).slice(1),
      body = read(file);
    s.writeHead(body ? 200 : 404, { 'content-type': TYPE[path.extname(file)] || 'application/octet-stream' });
    s.end(body);
  });
  const port = await seat(server);
  server.unref();
  return { url: `http://localhost:${port}/`, stop: () => (server.closeAllConnections(), server.close()) };
}

exports.open = async (id, o = {}) => {
  const { w = 375, h = 560, level = 1, state = null, save, old = false, sharp = 1, browser } = o;
  if (site && site.id !== id) await exports.finish();
  site ??= Object.assign(serve(id), { id });
  const { url, stop } = await site;
  const b = browser || (await chromium.launch()),
    c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: sharp }),
    page = await c.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (/error|warning/.test(m.type()) && !/Failed to load resource|ERR_|GPU stall/.test(m.text()))
      errors.push(m.text());
  });
  if (save) await page.addInitScript(([k, v]) => (localStorage[k] ??= v), ['arcade-' + id, JSON.stringify(save)]);
  await page.goto(`${url}${old ? 'old/' : ''}games/${id}.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((x) => (x ? window.kitReady : window.matchbox), old, { timeout: 20000 });
  if (old) {
    await page.evaluate(() => (document.getElementById('k-help').hidden = true));
    if (level > 1) await page.evaluate((n) => Kit.test.go(n), level);
  } else if (!save)
    await page.evaluate(
      ([n, s]) => (window.matchbox.run ? (document.getElementById('learn').hidden = true) : window.matchbox.go(n, s)),
      [level, state],
    );
  return {
    page,
    errors,
    shot: (p) => page.screenshot({ path: p }),
    close: async () => {
      if (browser) return c.close();
      await b.close();
      stop();
      site = undefined;
    },
  };
};

exports.finish = async () => {
  if (site) (await site).stop();
  site = undefined;
};

exports.oldStates = async (id, browser) => {
  try {
    execFileSync('git', ['-C', ROOT, 'cat-file', '-e', `${OLD}:games/${id}.html`], { stdio: 'ignore' });
  } catch {
    return {};
  }
  const dir = path.join(ROOT, 'node_modules/.cache'),
    file = path.join(dir, `old-${id}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const g = await exports.open(id, { browser, old: true });
  const out = await g.page.evaluate(async (key) => {
    const found = {},
      set = Storage.prototype.setItem;
    let seen = [];
    Storage.prototype.setItem = function (k, v) {
      if (k === key) seen.push(JSON.parse(v).state);
      set.call(this, k, v);
    };
    for (let i = 1; i <= Kit.levels; i++) {
      Kit.test.go(i);
      seen = [];
      await Kit.test.solve();
      for (let k = 0; k < 200 && !Kit.over; k++) await new Promise((r) => setTimeout(r, 50));
      const real = seen.filter(Boolean);
      found[i] = real[Math.floor((real.length - 1) / 2)] ?? null;
    }
    return found;
  }, 'arcade-' + id);
  await g.close();
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  return out;
};
