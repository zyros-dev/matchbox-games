// Does every piece answer a touch with feedback? Taps and drags each kind of piece twice over: once with Safari's switch
// modelled on its source (CheckboxSwitch.cpp) and once as Android, where the phone must vibrate. Both must also leave the
// same saved position, or one touch was counted twice. Returns what is wrong.
const { open, oldStates } = require('./play.js');
const LEVEL = 12;

// When the finger lifts, the touched switch ticks if it is still in the page, and sends a click with detail 0.
const model = (safari) => {
  window.answers = 0;
  if (!safari) {
    navigator.vibrate = () => ++window.answers;
    return;
  }
  const start = (e) => {
    const target = e.target;
    if (!target.matches?.('.tick')) return;
    const end = (up) => {
      if (up.cancelable) up.preventDefault();
      if (!target.isConnected || !target.getClientRects().length) return;
      window.answers++;
      target.click();
    };
    target.addEventListener('touchend', end, { once: true });
  };
  addEventListener('touchstart', start, { capture: true, passive: true });
};
const kinds = () => {
  const name = (e) => [...e.classList].find((c) => c !== 'piece' && c !== 'dragged') ?? 'piece';
  const all = [...document.querySelectorAll('#stage button')].map(name);
  return document.querySelector('#stage > .tick') ? [...new Set(all), 'tick'] : [...new Set(all)];
};
// Pieces in a list that scrolls are left out: a switch would block the scrolling.
const spots = (kind) =>
  [...document.querySelectorAll(`#stage .${kind}`)]
    .filter((e) => e.getClientRects().length && !e.disabled && !e.closest('.long'))
    .map((e) => {
      const box = e.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2];
    });

async function play(id, browser, state, safari) {
  const g = await open(id, { browser, w: 390, h: 760, level: LEVEL, state }),
    { page } = g,
    phone = await page.context().newCDPSession(page),
    touch = (type, touchPoints) => phone.send('Input.dispatchTouchEvent', { type, touchPoints }),
    silent = [],
    saves = [];
  await page.waitForTimeout(500);
  await page.evaluate(model, safari);
  for (const kind of await page.evaluate(kinds))
    for (const drag of [false, true]) {
      await page.evaluate(([l, s]) => window.matchbox.go(l, s), [LEVEL, state]);
      await page.waitForTimeout(400);
      for (let i = 0; i < 4; i++) {
        const all = await page.evaluate(spots, kind);
        if (!all.length || (await page.evaluate(() => window.matchbox.over()))) break;
        const [x, y] = kind === 'tick' ? [80 + i * 60, 330 + i * 40] : all[(i * 3 + 1) % all.length];
        await page.evaluate(() => (window.answers = 0));
        await touch('touchStart', [{ x, y }]);
        for (let k = 1; k <= (drag ? 6 : 0); k++) {
          await touch('touchMove', [{ x: x + k * (i % 2 ? 11 : -11), y: y - k * 9 }]);
          await page.waitForTimeout(16);
        }
        await touch('touchEnd', []);
        await page.waitForTimeout(300);
        if (!(await page.evaluate(() => window.answers)))
          silent.push(`no feedback on ${safari ? 'iPhone' : 'Android'}: ${kind}, ${drag ? 'dragged' : 'tapped'}`);
      }
      saves.push(
        await page.evaluate((key) => JSON.stringify(JSON.parse(localStorage[key] ?? '{}').state), `arcade-${id}`),
      );
    }
  await g.close();
  return { silent, saves };
}

exports.touches = async (id, browser) => {
  const state = (await oldStates(id, browser))[LEVEL],
    [iphone, android] = await Promise.all([play(id, browser, state, true), play(id, browser, state, false)]);
  const bad = [...iphone.silent, ...android.silent];
  if (iphone.saves.join() !== android.saves.join()) bad.push('a touch does something else on iPhone than on Android');
  return [...new Set(bad)];
};
