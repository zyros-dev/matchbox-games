/** The menu. Games open in a frame over it, by the part of the address after #. */
import { ENDLESS, share } from '../../lib/endless.ts';
import { matchbox } from '../../components/matchbox.ts';
import { animatePresses } from '../../feel/touch.ts';
import { setQuiet, sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { byId, calmMotion, isRecord, readJson, writeText } from '../../lib/util.ts';
import { ART } from './art.ts';
import { ALL, GROUPS, LIQUID, type Entry } from './catalog.ts';
import { installLink, offerAfterWin, showInstall } from './install.ts';
import './menu.css';

const LAST = 'matchbox-last';

interface Progress {
  readonly level: number;
  readonly won: number;
}

/** Progress sent by open games, for browsers that refuse storage. */
const heard = new Map<string, unknown>();
let lastHeard: string | null = null;

const saved = (id: string): unknown =>
  readJson(id === 'liquid' ? 'liquid-sort' : `arcade-${id}`) ?? heard.get(id) ?? null;

function progress(id: string): Progress | null {
  const s = saved(id);
  if (!isRecord(s)) return null;
  const level = typeof s['level'] === 'number' ? s['level'] : 1;
  if (id === 'liquid') return { level, won: typeof s['max'] === 'number' ? s['max'] - 1 : 0 };
  return { level, won: Array.isArray(s['won']) ? s['won'].length : 0 };
}

function lastPlayed(): string | null {
  try {
    return localStorage.getItem(LAST) ?? lastHeard;
  } catch {
    return lastHeard;
  }
}

function box(game: Entry, last: string | null): string {
  const won = progress(game.id)?.won ?? 0;
  // "12 of 2000" would only look far away.
  const all = game.levels >= ENDLESS;
  const note = won ? (all ? `${won} solved` : `${won} of ${game.levels}`) : `${game.levels} levels`;
  const picture = matchbox({ sleeve: game.sleeve, art: ART[game.id], part: share(won, game.levels) });
  return `<a class="box${last === game.id ? ' last' : ''}" href="#${game.id}">${picture}<span class="name">${game.name}</span><span class="note">${note}</span></a>`;
}

function hero(): string {
  const p = progress('liquid');
  const picture = matchbox({ sleeve: LIQUID.sleeve, art: ART.liquid, part: 0 });
  return `<a class="box hero" href="#liquid">${picture}<span><span class="name">${LIQUID.name}</span><span class="note">Level ${p?.level ?? 1}</span><span class="btn main">Play</span></span></a><div class="shelf"></div>`;
}

const main = byId('menu', HTMLElement);
const frame = byId('play', HTMLIFrameElement);

const totalWon = (): number => ALL.reduce((sum, g) => sum + (progress(g.id)?.won ?? 0), 0);

function draw(): void {
  const last = lastPlayed();
  const total = totalWon();
  const trios = (games: readonly Entry[]): string => {
    const rows: string[] = [];
    for (let i = 0; i < games.length; i += 3)
      rows.push(
        `<div class="trio">${games
          .slice(i, i + 3)
          .map((g) => box(g, last))
          .join('')}<div class="shelf"></div></div>`,
      );
    return rows.join('');
  };
  main.innerHTML = `<h1>Matchbox</h1><p id="sum">${
    total ? `${total} ${total === 1 ? 'level' : 'levels'} solved` : `${ALL.length} puzzle games`
  }</p>${hero()}${GROUPS.map((g) => `<section><h2>${g.title}</h2>${trios(g.games)}</section>`).join('')}${installLink()}`;
  placeShelves();
}

/** Each shelf sits right under its boxes, whatever the names below need. */
function placeShelves(): void {
  for (const trio of main.querySelectorAll<HTMLElement>('.trio')) {
    const picture = trio.querySelector<HTMLElement>('.matchbox');
    const shelf = trio.querySelector<HTMLElement>('.shelf');
    if (picture && shelf) shelf.style.top = `${picture.offsetHeight - 1}px`;
  }
}

animatePresses('.box');

let open = '';
let scrolled = 0;
let reloadOnReturn = false;

function route(): void {
  const id = location.hash.slice(1);
  const game = ALL.find((g) => g.id === id);
  if (game) {
    if (open === id) return;
    if (!open) scrolled = scrollY;
    open = id;
    lastHeard = id;
    writeText(LAST, id);
    frame.title = game.name;
    frame.style.background = '';
    frame.src = `games/${id}.html`;
    frame.hidden = false;
    document.body.classList.add('in');
    frame.focus();
    return;
  }
  if (reloadOnReturn) {
    location.reload();
    return;
  }
  const was = open;
  open = '';
  frame.hidden = true;
  frame.removeAttribute('src');
  document.body.classList.remove('in');
  draw();
  if (!was) return;
  scrollTo(0, scrolled);
  main.querySelector<HTMLElement>(`.box[href="#${was}"]`)?.focus({ preventScroll: true });
  offerAfterWin(totalWon());
}

// The box slides open first, then the game appears.
main.addEventListener('click', (e) => {
  if (e.target instanceof Element && e.target.closest('#install')) {
    sound.tick();
    showInstall();
    return;
  }
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.box') : null;
  if (!link || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  link.classList.add('open');
  const liquid = saved('liquid');
  setQuiet(isRecord(liquid) && liquid['quiet'] === true);
  sound.tick();
  buzz(8);
  setTimeout(
    () => {
      location.hash = link.hash;
    },
    calmMotion() ? 0 : 210,
  );
});

addEventListener('hashchange', route);
addEventListener('resize', placeShelves);
addEventListener('message', (e: MessageEvent<unknown>) => {
  const d = e.data;
  if (e.source !== frame.contentWindow || !isRecord(d)) return;
  const id = d['id'];
  if (d['arcade'] === 'home') location.hash = '';
  if (typeof id !== 'string') return;
  if (d['arcade'] === 'progress' && ALL.some((g) => g.id === id)) heard.set(id, d['save']);
  if (d['arcade'] === 'hello') frame.contentWindow?.postMessage({ arcade: 'load', save: saved(id) }, '*');
});

// Older games bring their own background. Match the strips around the notch to it.
frame.addEventListener('load', () => {
  const root = frame.contentDocument?.documentElement;
  const page = frame.contentDocument?.body;
  if (open && page && !root?.classList.contains('inside'))
    frame.style.background = getComputedStyle(page).backgroundColor;
});

route();

// Ask the browser not to clear saved progress when space runs low.
if ('storage' in navigator) void navigator.storage.persist().catch(() => false);

// Keep the whole site on the phone, so later visits open at once and work offline. See src/sw.js.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const workers = navigator.serviceWorker;
  // Wait a moment, so the first game to be opened gets the connection to itself.
  setTimeout(() => {
    void workers.register('sw.js', { updateViaCache: 'none' }).catch(() => undefined);
  }, 1500);
  // A new release has arrived. Show it now, or when the player comes back from a game.
  if (workers.controller)
    workers.addEventListener('controllerchange', () => {
      if (open) reloadOnReturn = true;
      else location.reload();
    });
}
