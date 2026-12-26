/**
 * Touch feedback that works on every phone.
 *
 * - Pressing adds the class `pressed` for a moment. Safari often skips `:active` on quick taps, so a tap looked dead.
 * - iPhone browsers can't vibrate, but flipping a real switch gives a small tick. `hapticSwitch` is an unseen one to
 *   lay over a control, so the finger flips it. Elsewhere it is an unseen checkbox that does nothing.
 */
const SHORTEST = 130;

export function hapticSwitch(): string {
  return '<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />';
}

/**
 * Answer to a touch at once, not when the finger lifts. Keyboards and screen readers still work.
 * Use it for pieces that are only tapped. Pieces that are also dragged need their own pointer handling.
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
    // The unseen switch sends its own click after the touch.
    if (e.detail === 0 && !(e.target instanceof HTMLInputElement)) run(e);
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
