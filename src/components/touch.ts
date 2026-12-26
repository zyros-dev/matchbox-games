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
