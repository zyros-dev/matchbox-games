/** The menu. Games open in a frame over it, by the part of the address after #. */
import { ENDLESS, share } from '../../lib/endless.ts';
import { matchbox } from '../../components/matchbox.ts';
import { glideFrom } from '../../feel/motion.ts';
import { animatePresses } from '../../feel/touch.ts';
import { setQuiet, sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { byId, calmMotion, isRecord, readJson, writeText } from '../../lib/util.ts';
import { ART } from './art.ts';
import { ALL, GROUPS, LIQUID, type Entry } from './catalog.ts';
import { favorites, toggleFavorite } from './favorites.ts';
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

function noteOf(game: Entry): string {
  const p = progress(game.id);
  const won = p?.won ?? 0;
  // "12 of 2000" would only look far away.
  if (game.levels === 0 || game.levels >= ENDLESS) return won ? `${won} solved` : 'Endless';
  return won ? `${won} of ${game.levels}` : `${game.levels} levels`;
}

const drawing = (game: Entry): string =>
  matchbox({
    sleeve: game.sleeve,
    art: ART[game.id],
    part: share(progress(game.id)?.won ?? 0, game.levels || ENDLESS),
  });

const STAR =
  '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-8.500L2.600-3.300L8.300-2.500L4.200 1.500L5.100 7.200L0 4.500L-5.100 7.200L-4.200 1.500L-8.300-2.500L-2.600-3.300Z"/></svg>';

function box(game: Entry, last: string | null, starred: boolean): string {
  const mark = `<button class="star" type="button" data-id="${game.id}" aria-pressed="${starred}" aria-label="${game.name} is a favorite">${STAR}</button>`;
  return `<div class="cell"><a class="box${last === game.id ? ' last' : ''}" href="#${game.id}">${drawing(game)}<span class="name">${game.name}</span><span class="note">${noteOf(game)}</span></a>${mark}</div>`;
}

/** The game to go on with. */
function hero(game: Entry): string {
  const p = progress(game.id);
  const word = p && (p.won > 0 || p.level > 1) ? 'Continue' : 'Play';
  return `<a class="box hero" href="#${game.id}">${drawing(game)}<span><span class="name">${game.name}</span><span class="note">Level ${p?.level ?? 1}</span><span class="btn main">${word}</span></span></a><div class="shelf"></div>`;
}

const main = byId('menu', HTMLElement);
const frame = byId('play', HTMLIFrameElement);

const IDS = ALL.map((g) => g.id);
const totalWon = (): number => ALL.reduce((sum, g) => sum + (progress(g.id)?.won ?? 0), 0);

function draw(): void {
  const last = lastPlayed();
  const total = totalWon();
  const stars = favorites(IDS);
  const trios = (games: readonly Entry[]): string => {
    const rows: string[] = [];
    for (let i = 0; i < games.length; i += 3)
      rows.push(
        `<div class="trio">${games
          .slice(i, i + 3)
          .map((g) => box(g, last, stars.includes(g.id)))
          .join('')}<div class="shelf"></div></div>`,
      );
    return rows.join('');
  };
  const section = (title: string, games: readonly Entry[]): string =>
    games.length ? `<section><h2>${title}</h2>${trios(games)}</section>` : '';
  main.innerHTML = `<h1>Matchbox</h1><p id="sum">${
    total ? `${total} ${total === 1 ? 'level' : 'levels'} solved` : `${ALL.length} puzzle games`
  }</p>${hero(ALL.find((g) => g.id === last) ?? LIQUID)}${section(
    'Favorites',
    stars.flatMap((id) => ALL.filter((g) => g.id === id)),
  )}${GROUPS.map((g) =>
    section(
      g.title,
      g.games.filter((x) => !stars.includes(x.id)),
    ),
  ).join('')}${installLink()}`;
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

/** Star a game: it moves to the top, or back to its own shelf. The boxes travel there. */
function star(id: string): void {
  const cells = (): [string, HTMLElement][] =>
    [...main.querySelectorAll<HTMLElement>('.cell')].map((c) => [c.querySelector('a')?.hash ?? '', c]);
  const before = new Map(cells().map(([key, c]) => [key, c.getBoundingClientRect()]));
  toggleFavorite(id, IDS);
  draw();
  // The other boxes stay where they are on the screen, and the finger stays on the same shelf.
  const drift = cells()
    .filter(([key]) => key !== `#${id}`)
    .map(([key, c]) => c.getBoundingClientRect().y - (before.get(key)?.y ?? 0))
    .sort((a, b) => a - b);
  scrollBy(0, drift[drift.length >> 1] ?? 0);
  for (const [key, c] of cells()) {
    const from = before.get(key);
    if (!from) continue;
    const now = c.getBoundingClientRect();
    if (Math.hypot(now.x - from.x, now.y - from.y) < 2) continue;
    const moved = key === `#${id}`;
    if (moved) c.classList.add('moving');
    glideFrom(c, from, moved ? 520 : 300);
  }
  main.querySelector<HTMLElement>(`.star[data-id="${id}"]`)?.focus({ preventScroll: true });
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
  main.querySelector<HTMLElement>(`.cell .box[href="#${was}"]`)?.focus({ preventScroll: true });
  offerAfterWin(totalWon());
}

function useSound(): void {
  const liquid = saved('liquid');
  setQuiet(isRecord(liquid) && liquid['quiet'] === true);
}

// The box slides open first, then the game appears.
main.addEventListener('click', (e) => {
  if (e.target instanceof Element && e.target.closest('#install')) {
    sound.tick();
    showInstall();
    return;
  }
  const mark = e.target instanceof Element ? e.target.closest<HTMLElement>('.star') : null;
  if (mark?.dataset['id'] !== undefined) {
    useSound();
    if (mark.getAttribute('aria-pressed') === 'true') sound.drop();
    else sound.place();
    buzz(12);
    star(mark.dataset['id']);
    return;
  }
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.box') : null;
  if (!link || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  link.classList.add('open');
  useSound();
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
