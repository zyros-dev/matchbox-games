/**
 * Every touch is felt, on every phone. `button()` and `piece()` include it, so a game has nothing to do or decide.
 * Anything else that can be tapped gets `hapticSwitch()` inside it. The differences between phones stay in this file:
 *
 * - Android vibrates.
 * - iPhone browsers can't vibrate, but flipping a real switch gives a small tick. An unseen one lies over each control,
 *   so the finger flips it.
 *
 * Pressing also adds the class `pressed` for a moment. Safari often skips `:active` on quick taps, so a tap looked dead.
 */
import { buzz } from './sound.ts';

const SHORTEST = 130;

export function hapticSwitch(): string {
  return '<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />';
}

/**
 * True for a click from a keyboard or a screen reader. The unseen switch sends its own click after every touch, and that
 * one must not count: the touch was already answered.
 */
export function isKeyPress(e: MouseEvent): boolean {
  return e.detail === 0 && !(e.target instanceof HTMLInputElement);
}

/**
 * The switch ticks when the finger lifts, also after a drag, but only while it is still in the page. Games redraw a
 * piece while it is being touched, so the touched switch is kept until the finger has left.
 */
function keepTicking(): void {
  let held: HTMLInputElement | null = null;
  const watch = new MutationObserver(() => {
    if (!held || held.isConnected) return;
    held.classList.add('kept');
    document.body.append(held);
  });
  const release = (): void => {
    watch.disconnect();
    if (held?.classList.contains('kept')) held.remove();
    held = null;
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return;
      release();
      if (!(e.target instanceof HTMLInputElement) || !e.target.matches('.tick')) return;
      buzz(8); // Android. A stronger answer from the game replaces it.
      held = e.target;
      watch.observe(document.body, { childList: true, subtree: true });
    },
    true,
  );
  // Without this Safari slides the switch along with the finger, and a drag ticks at the start and not at the drop.
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.cancelable && e.target instanceof Element && e.target.matches('#stage .tick') && !e.target.closest('.long'))
        e.preventDefault();
    },
    { passive: false },
  );
}
keepTicking();

/** A switch blocks scrolling, so the pieces in a list only have one while the whole list fits. */
export function tickIfItFits(list: HTMLElement): void {
  list.classList.toggle('long', list.scrollHeight > list.clientHeight + 1 || list.scrollWidth > list.clientWidth + 1);
}

/**
 * Answer to a touch at once, not when the finger lifts. Keyboards and screen readers still work.
 * Use it for pieces that are only tapped. Pieces that are also dragged need their own pointer handling, with `isKeyPress`.
 */
export function onTap(area: HTMLElement, selector: string, act: (target: HTMLElement) => void): void {
  const run = (e: Event): void => {
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>(selector) : null;
    if (target && area.contains(target) && !target.matches(':disabled')) act(target);
  };
  area.addEventListener('pointerdown', (e) => {
    if (e.button === 0) run(e);
  });
  area.addEventListener('click', (e) => {
    if (isKeyPress(e)) run(e);
  });
}

/** Animate presses on everything that matches, now and later. */
export function animatePresses(selector: string): void {
  let release: (() => void) | null = null;
  document.addEventListener('pointerdown', (e) => {
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>(selector) : null;
    if (!target || target.matches(':disabled')) return;
    release?.();
    const start = performance.now();
    target.classList.add('pressed');
    release = () => {
      release = null;
      setTimeout(
        () => {
          target.classList.remove('pressed');
        },
        Math.max(0, SHORTEST - (performance.now() - start)),
      );
    };
  });
  for (const end of ['pointerup', 'pointercancel'] as const) document.addEventListener(end, () => release?.());
}
