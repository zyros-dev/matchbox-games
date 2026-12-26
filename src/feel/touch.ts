/**
 * Taps and presses. What the hand feels is in haptics.ts.
 *
 * Pressing adds the class `pressed` for a moment. Safari often skips `:active` on quick taps, so a tap looked dead.
 */
const SHORTEST = 130;

/**
 * True for a click from a keyboard or a screen reader. The unseen switch sends its own click after every touch, and that
 * one must not count: the touch was already answered.
 */
export function isKeyPress(e: MouseEvent): boolean {
  return e.detail === 0 && !(e.target instanceof HTMLInputElement);
}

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
