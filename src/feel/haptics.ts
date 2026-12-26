/**
 * What the hand feels. `buzz(ms)` is the only call a game needs, and `button()` and `piece()` answer a touch by
 * themselves. How each phone does it stays in this file:
 *
 * - Android vibrates.
 * - iPhone browsers can't vibrate, but a real switch ticks when it flips. An unseen one lies over every control.
 *   A tap flips it when the finger lifts. During a drag Safari flips it whenever the finger crosses its middle, so
 *   `buzz` moves the unseen switch to the other side of the finger, and that is a tick at any moment we like.
 *   (Safari's source: CheckboxSwitch.cpp)
 */

/** Safari starts to follow a finger after 200 ms. Ticks asked for earlier wait until then. */
const FOLLOWS_AFTER = 230;
/** Closer together they blur into one. */
const APART = 45;
/** Slower than this, in pixels per millisecond, a finger is about to let go. */
const SLOW = 0.3;
/** A landing place this far behind was only passed. */
const PASSED = 44;
/** How far the switch stands beside the finger. A little more on every move, so a flip that came too early still counts. */
const BESIDE = 1500;
const FURTHER = 60;

interface Hold {
  readonly input: HTMLInputElement;
  readonly since: number;
  /** The switch looks on when the finger is right of its middle. */
  on: boolean;
  /** Moves so far. */
  moves: number;
  /** A tick is due. True from the start, so a drag begins with one. */
  wanted: boolean;
  last: number;
  /** Where the finger was when the piece came over a landing place that has not ticked yet. */
  landing: readonly [x: number, y: number] | null;
  /** The finger at the last move. */
  at: readonly [x: number, y: number, time: number];
}
let hold: Hold | null = null;

export function hapticSwitch(): string {
  return '<input class="tick" type="checkbox" switch tabindex="-1" aria-hidden="true" autocomplete="off" />';
}

/** A short pulse. Longer is stronger on Android. An iPhone has one kind of tick, and only while a finger is down. */
export function buzz(ms: number): void {
  if ('vibrate' in navigator) navigator.vibrate(ms);
  if (hold) hold.wanted = true;
}

/**
 * A dragged piece came over a place where it can land. Android buzzes at the drop itself. An iPhone can't tick once the
 * finger has left, so it ticks here, when the finger slows down to let go.
 */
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
  style.pointerEvents = 'none'; // so it is never found under the finger
}

const watch = new MutationObserver(() => {
  // Games redraw a piece while it is being touched. Its switch has to stay in the page until the finger has left.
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
    buzz(8); // a stronger answer from the game replaces it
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
    // Setting it by hand makes Safari forget the drag, so the end of a drag ticks like a tap.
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
