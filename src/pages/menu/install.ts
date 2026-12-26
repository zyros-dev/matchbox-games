/**
 * Offers to put Matchbox on the home screen. Shown once by itself, on the way back to the menu after a first win.
 * Early on purpose: on iPhone the home screen copy keeps its own progress. A link at the end of the menu opens it again.
 */
import { button } from '../../components/button.ts';
import { sound } from '../../feel/sound.ts';
import { byId, writeText } from '../../lib/util.ts';

const SHOWN = 'matchbox-install';
/** With more levels than this behind them, players would lose too much by starting again. */
const FEW = 8;

/** Android browsers offer this. TypeScript does not know it yet. */
interface InstallEvent extends Event {
  prompt: () => Promise<unknown>;
}
const canPrompt = (e: Event): e is InstallEvent => 'prompt' in e && typeof e.prompt === 'function';

const apple =
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
const android = navigator.userAgent.includes('Android');
const installed =
  matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true);

const agent = navigator.userAgent;
/**
 * Other iPhone browsers, and pages opened inside apps like Instagram, can't be trusted to add a full-screen icon. Brave
 * calls itself Safari, but gives itself away.
 */
const safari =
  agent.includes('Safari/') &&
  !/CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|GSA\/|FBAN|FBAV|Instagram|Line\//.test(agent);
const wrongPlace = apple ? !safari || 'brave' in navigator : android && /; wv\)|FBAN|FBAV|Instagram/.test(agent);
const browser = apple ? 'Safari' : 'Chrome';

const step = (picture: string, text: string): string => `<li>${picture}<span>${text}</span></li>`;
const GLOBE =
  '<svg class="icon small" viewBox="-14 -14 28 28" aria-hidden="true"><path d="M0 -11a11 11 0 100 22a11 11 0 000 -22zM5 -5L2 2L-5 5L-2 -2z"/></svg>';
const SHARE =
  '<svg class="icon small" viewBox="-14 -14 28 28" aria-hidden="true"><path d="M0 4V-10M-5 -6L0 -11L5 -6M-4 -2H-8V11H8V-2H4"/></svg>';
const MORE =
  '<svg class="icon small" viewBox="-14 -14 28 28" aria-hidden="true"><path stroke-width="5" d="M0 -9v.01M0 0v.01M0 9v.01"/></svg>';
const ADD =
  '<svg class="icon small" viewBox="-14 -14 28 28" aria-hidden="true"><path d="M-5 -10H5a5 5 0 015 5V5a5 5 0 01-5 5H-5a5 5 0 01-5-5V-5a5 5 0 015-5zM0 -5V5M-5 0H5"/></svg>';

let offer: InstallEvent | null = null;
addEventListener('beforeinstallprompt', (e) => {
  if (!canPrompt(e)) return;
  e.preventDefault();
  offer = e;
});

/** A link for the end of the menu, or nothing where it makes no sense. */
export function installLink(): string {
  return !installed && (apple || android)
    ? '<button id="install" type="button" class="quiet">Add to home screen</button>'
    : '';
}

function wasShown(): boolean {
  try {
    return localStorage.getItem(SHOWN) !== null;
  } catch {
    return true;
  }
}

export function offerAfterWin(won: number): void {
  if (!installed && (apple || android) && won > 0 && won <= FEW && !wasShown()) showInstall();
}

export function showInstall(): void {
  writeText(SHOWN, '1');
  document.getElementById('adding')?.remove();
  const share = [
    step(SHARE, 'Tap Share. It may be behind the three dots.'),
    step(ADD, 'Tap Add to Home Screen. You may need to scroll or tap View More.'),
  ];
  const menu = [
    step(MORE, 'Open the browser menu: three dots or three lines.'),
    step(ADD, 'Tap Add to Home screen or Install. If it asks, choose Install.'),
  ];
  const move = wrongPlace ? [step(GLOBE, `Open this page in ${browser}. It does not work from here.`)] : [];
  const steps = `<ol>${[...move, ...(apple ? share : menu)].join('')}</ol>${
    apple ? '<p class="note">The new icon starts at level 1.</p>' : ''
  }${wrongPlace ? button({ id: 'copy', label: 'Copy the link', look: 'main' }) : ''}`;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="adding" class="veil" role="dialog" aria-label="Add to home screen"><div class="card" tabindex="-1">
      <div class="app"><img src="icon-192.png" alt="" width="68" height="68" /><div><h2>Keep Matchbox handy</h2><p>Full screen, and it works offline.</p></div></div>
      ${offer ? button({ id: 'add-now', label: 'Add to home screen', look: 'main' }) : steps}
      ${button({ id: 'later', label: offer ? 'Not now' : 'Close', look: offer || wrongPlace ? 'plain' : 'main' })}
    </div></div>`,
  );
  const card = byId('adding', HTMLElement);
  const close = (): void => {
    sound.tick();
    card.remove();
  };
  card.addEventListener('click', (e) => {
    if (e.target === card) close();
  });
  byId('later', HTMLButtonElement).addEventListener('click', close);
  const copy = document.getElementById('copy');
  copy?.addEventListener('click', () => {
    const link = location.href.replace(/#.*/, '');
    navigator.clipboard.writeText(link).then(
      () => copy.firstChild?.replaceWith(`Copied. Paste it in ${browser}`),
      () => copy.firstChild?.replaceWith(link.replace('https://', '')),
    );
  });
  document.getElementById('add-now')?.addEventListener('click', () => {
    void offer?.prompt().catch(() => undefined);
    offer = null;
    close();
  });
  card.querySelector<HTMLElement>('.card')?.focus({ preventScroll: true });
}
