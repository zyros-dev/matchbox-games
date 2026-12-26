// node tools/icons.js: draw icon-*.png from src/icon.svg. Needs Playwright.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..');
(async () => {
  const svg = fs.readFileSync(path.join(root, 'src/icon.svg'), 'utf8'),
    browser = await chromium.launch();
  for (const size of [180, 192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
    await page.screenshot({ path: path.join(root, `icon-${size}.png`) });
    await page.close();
  }
  await browser.close();
})();
