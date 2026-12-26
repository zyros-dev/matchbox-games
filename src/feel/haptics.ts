const FOLLOWS_AFTER = 230;
const APART = 45;
const SLOW = 0.3;
const PASSED = 44;
const BESIDE = 1500;
const FURTHER = 60;

interface Hold {
  readonly input: HTMLInputElement;
  readonly since: number;
  on: boolean;
  moves: number;
  wanted: boolean;
  last: number;
  landing: readonly [x: number, y: number] | null;
  at: readonly [x: number, y: number, time: number];
}
let hold: Hold | null = null;

export function hapticSwitch(): string {
  return '<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />';
}

export function buzz(ms: number): void {
  if ('vibrate' in navigator) navigator.vibrate(ms);
  if (hold) hold.wanted = true;
}

export function landing(): void {
  if (hold) hold.landing = [hold.at[0], hold.at[1]];
}

function follow(h: Hold, x: number, y: number): void {
  const now = performance.now();
  h.moves++;
  const [x0, y0, before] = h.at;
  const speed = Math.hypot(x - x0, y - y0) / Math.max(1, now - before);
  h.at = [x, y, now];
  if (h.landing) {
    const [a, b] = h.landing;
    if (Math.hypot(x - a, y - b) > PASSED) h.landing = null;
    else if (speed < SLOW) {
      h.landing = null;
      h.wanted = true;
    }
  }
  if (h.wanted && now - h.since > FOLLOWS_AFTER && now - h.last > APART) {
    h.wanted = false;
    h.last = now;
    h.on = !h.on;
  }
  const beside = BESIDE + FURTHER * Math.min(h.moves, 300);
  const { style } = h.input;
  style.translate = '';
  const box = h.input.getBoundingClientRect();
  style.translate = `${x - (box.x + box.width / 2) + (h.on ? -beside : beside)}px`;
  style.pointerEvents = 'none';
}

const watch = new MutationObserver(() => {
  if (!hold || hold.input.isConnected) return;
  hold.input.classList.add('kept');
  document.body.append(hold.input);
});

function release(): void {
  watch.disconnect();
  if (!hold) return;
  const { input } = hold;
  hold = null;
  input.style.translate = input.style.pointerEvents = '';
  if (input.classList.contains('kept')) input.remove();
}

function listen(): void {
  const press = (e: PointerEvent): void => {
    if (!e.isPrimary) return;
    release();
    const input = e.target;
    if (!(input instanceof HTMLInputElement) || !input.matches('.tick')) return;
    buzz(8);
    hold = {
      input,
      since: performance.now(),
      on: input.checked,
      moves: 0,
      wanted: true,
      last: 0,
      landing: null,
      at: [e.clientX, e.clientY, performance.now()],
    };
    watch.observe(document.body, { childList: true, subtree: true });
  };
  const lift = (): void => {
    if (hold && hold.moves > 0) hold.input.checked = !hold.input.checked;
  };
  const slide = (e: TouchEvent): void => {
    const touch = e.targetTouches[0];
    if (hold?.input === e.target && touch) follow(hold, touch.clientX, touch.clientY);
  };
  const leave = (e: TouchEvent): void => {
    if (e.target === hold?.input) window.setTimeout(release, 0);
  };
  document.addEventListener('pointerdown', press, true);
  document.addEventListener('pointerup', lift, true);
  document.addEventListener('touchmove', slide, { capture: true, passive: true });
  document.addEventListener('touchend', leave, true);
  document.addEventListener('touchcancel', leave, true);
}
listen();
