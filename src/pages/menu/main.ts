import { FAR, share } from '../../levels/difficulty.ts';
import { matchbox } from '../../components/matchbox.ts';
import { glideFrom } from '../../feel/motion.ts';
import { animatePresses } from '../../feel/touch.ts';
import { setQuiet, sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { byId, calmMotion, isRecord, readJson, writeText } from '../../lib/util.ts';
import type { Game, GameInfo } from '../../components/game.ts';
import { ALL, SHELVES } from './catalog.ts';
import { favorites, toggleFavorite } from './favorites.ts';
import { installLink, offerAfterWin, showInstall } from './install.ts';
import './menu.css';

const LAST = 'matchbox-last';

interface Progress {
  readonly level: number;
  readonly won: number;
}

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

const count = (v: unknown): number => (typeof v === 'number' ? v : 0);

function note({ id, kind }: GameInfo): string {
  if (kind !== 'run') return `${progress(id)?.won ?? 0} solved`;
  const s = saved(id);
  return `Best ${isRecord(s) ? count(s['best']) : 0}`;
}

function strip({ id, kind }: GameInfo): number {
  const s = saved(id);
  const done = kind === 'run' ? (isRecord(s) ? count(s['runs']) : 0) : (progress(id)?.won ?? 0);
  return share(done, FAR);
}

function lastPlayed(): string | null {
  try {
    return localStorage.getItem(LAST) ?? lastHeard;
  } catch {
    return lastHeard;
  }
}

const drawing = ({ info, icon }: Game): string =>
  matchbox({
    sleeve: info.sleeve,
    art: icon(),
    part: strip(info),
  });

const STAR =
  '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-8.500L2.600-3.300L8.300-2.500L4.200 1.500L5.100 7.200L0 4.500L-5.100 7.200L-4.200 1.500L-8.300-2.500L-2.600-3.300Z"/></svg>';

function box(game: Game, last: string | null, starred: boolean): string {
  const { id, name } = game.info;
  const mark = `<button class="star" type="button" data-id="${id}" aria-pressed="${starred}" aria-label="${name} is a favorite">${STAR}</button>`;
  return `<div class="cell"><a class="box${last === id ? ' last' : ''}" href="#${id}">${drawing(game)}<span class="name">${name}</span><span class="note">${note(game.info)}</span></a>${mark}</div>`;
}

const main = byId('menu', HTMLElement);
const frame = byId('play', HTMLIFrameElement);

const IDS = ALL.map((g) => g.info.id);
const totalWon = (): number => ALL.reduce((sum, g) => sum + (progress(g.info.id)?.won ?? 0), 0);

function draw(): void {
  const last = lastPlayed();
  const total = totalWon();
  const stars = favorites(IDS);
  const trios = (games: readonly Game[]): string => {
    const rows: string[] = [];
    for (let i = 0; i < games.length; i += 3)
      rows.push(
        `<div class="trio">${games
          .slice(i, i + 3)
          .map((g) => box(g, last, stars.includes(g.info.id)))
          .join('')}<div class="shelf"></div></div>`,
      );
    return rows.join('');
  };
  const section = (title: string, games: readonly Game[]): string =>
    games.length ? `<section><h2>${title}</h2>${trios(games)}</section>` : '';
  main.innerHTML = `<h1>Matchbox</h1><p id="sum">${
    total ? `${total} ${total === 1 ? 'level' : 'levels'} solved` : `${ALL.length} games`
  }</p>${section(
    'Favorites',
    stars.flatMap((id) => ALL.filter((g) => g.info.id === id)),
  )}${SHELVES.map((g) =>
    section(
      g.title,
      g.games.filter((x) => !stars.includes(x.info.id)),
    ),
  ).join('')}${installLink()}`;
  placeShelves();
}

function placeShelves(): void {
  for (const trio of main.querySelectorAll<HTMLElement>('.trio')) {
    const picture = trio.querySelector<HTMLElement>('.matchbox');
    const shelf = trio.querySelector<HTMLElement>('.shelf');
    if (picture && shelf) shelf.style.top = `${picture.offsetHeight - 1}px`;
  }
}

function star(id: string): void {
  const cells = (): [string, HTMLElement][] =>
    [...main.querySelectorAll<HTMLElement>('.cell')].map((c) => [c.querySelector('a')?.hash ?? '', c]);
  const before = new Map(cells().map(([key, c]) => [key, c.getBoundingClientRect()]));
  toggleFavorite(id, IDS);
  draw();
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
  const game = ALL.find((g) => g.info.id === id);
  if (game) {
    if (open === id) return;
    if (!open) scrolled = scrollY;
    open = id;
    lastHeard = id;
    writeText(LAST, id);
    frame.title = game.info.name;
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

function useSound(): void {
  const liquid = saved('liquid');
  setQuiet(isRecord(liquid) && liquid['quiet'] === true);
}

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
  if (d['arcade'] === 'progress' && ALL.some((g) => g.info.id === id)) heard.set(id, d['save']);
  if (d['arcade'] === 'hello') frame.contentWindow?.postMessage({ arcade: 'load', save: saved(id) }, '*');
});

frame.addEventListener('load', () => {
  const root = frame.contentDocument?.documentElement;
  const page = frame.contentDocument?.body;
  if (open && page && !root?.classList.contains('inside'))
    frame.style.background = getComputedStyle(page).backgroundColor;
});

route();

const isTestPage = location.pathname.includes('/try/');

async function loadAhead(): Promise<void> {
  for (const { info } of ALL) {
    const page = await fetch(`games/${info.id}.html`).then((r) => r.text());
    const files = [...page.matchAll(/"\.\.\/(assets\/[^"]+)"/g)].flatMap(([, file]) => file ?? []);
    await Promise.all(files.map((file) => fetch(file).then((r) => r.arrayBuffer())));
  }
}

if (isTestPage) window.setTimeout(() => void loadAhead().catch(() => undefined), 800);

if ('storage' in navigator) void navigator.storage.persist().catch(() => false);

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !isTestPage) {
  const workers = navigator.serviceWorker;
  setTimeout(() => {
    void workers.register('sw.js', { updateViaCache: 'none' }).catch(() => undefined);
  }, 1500);
  if (workers.controller)
    workers.addEventListener('controllerchange', () => {
      if (open) reloadOnReturn = true;
      else location.reload();
    });
}
