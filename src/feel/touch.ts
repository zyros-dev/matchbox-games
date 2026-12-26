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
 * Lets a swipe that starts on a touch switch scroll the list around it. The browser does not do that by itself. The list
 * keeps moving a little after the finger lifts, like any other.
 */
export function swipe(area: HTMLElement, selector: string): void {
  let run = 0;
  const stop = (): void => {
    cancelAnimationFrame(run);
  };
  area.addEventListener(
    'touchstart',
    (e) => {
      stop();
      const [finger] = e.touches;
      const from = e.target;
      if (!finger || e.touches.length > 1 || !(from instanceof HTMLInputElement)) return;
      const list = from.closest<HTMLElement>(selector);
      if (!list || list.scrollHeight <= list.clientHeight + 1) return;
      const startX = finger.clientX;
      const startY = finger.clientY;
      const top = list.scrollTop;
      let y = startY;
      let time = e.timeStamp;
      let speed = 0;
      let scrolls: boolean | null = null;
      const move = (m: TouchEvent): void => {
        const [now] = m.touches;
        if (!now) return;
        const dx = Math.abs(now.clientX - startX);
        const dy = Math.abs(now.clientY - startY);
        if (scrolls === null && Math.max(dx, dy) > 8) scrolls = dy * 1.5 > dx;
        if (scrolls !== true) return;
        const step = Math.max(1, m.timeStamp - time);
        speed = 0.6 * speed + (0.4 * (y - now.clientY)) / step;
        y = now.clientY;
        time = m.timeStamp;
        list.scrollTop = top + startY - y;
      };
      const end = (u: TouchEvent): void => {
        from.removeEventListener('touchmove', move);
        from.removeEventListener('touchend', end);
        from.removeEventListener('touchcancel', end);
        if (scrolls !== true || u.timeStamp - time > 60) return;
        let last = performance.now();
        let at = list.scrollTop;
        const glide = (t: number): void => {
          const step = Math.min(40, Math.max(0, t - last));
          last = t;
          at += speed * step;
          speed *= 0.997 ** step;
          list.scrollTop = at;
          if (Math.abs(speed) > 0.03) run = requestAnimationFrame(glide);
        };
        run = requestAnimationFrame(glide);
      };
      from.addEventListener('touchmove', move, { passive: true });
      from.addEventListener('touchend', end);
      from.addEventListener('touchcancel', end);
    },
    { passive: true },
  );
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
