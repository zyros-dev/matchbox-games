const SHORTEST = 130;

export function isKeyPress(e: MouseEvent): boolean {
  return e.detail === 0 && !(e.target instanceof HTMLInputElement);
}

export function tickIfItFits(list: HTMLElement): void {
  list.classList.toggle('long', list.scrollHeight > list.clientHeight + 1 || list.scrollWidth > list.clientWidth + 1);
}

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
