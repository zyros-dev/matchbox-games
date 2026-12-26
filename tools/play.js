// const {open}=require('./play.js')
// const {page,shot,close}=await open('knots',{w:375,h:560,level:3}); await page.mouse/touchscreen/tap...; await shot('/abs/file.png'); await close()
const { chromium } = require('playwright');
exports.open = async (id, { w = 375, h = 560, level = 1, browser } = {}) => {
  const b = browser || (await chromium.launch()),
    c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }),
    page = await c.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on(
    'console',
    (m) => /error|warning/.test(m.type()) && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()),
  );
  await page.goto('file://' + require('path').resolve(__dirname, '../games', id + '.html'), {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction(() => window.kitReady, null, { timeout: 8000 });
  await page.evaluate((n) => {
    document.getElementById('k-help').hidden = true;
    if (n > 1) Kit.test.go(n);
  }, level);
  return { page, errors, shot: (p) => page.screenshot({ path: p }), close: () => (browser ? c.close() : b.close()) };
};
