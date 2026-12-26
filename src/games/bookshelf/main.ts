/** Bookshelf: page and input. Swap books until every shelf does what its brass tag says. */
import { Frame, type Rules as Game } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, land, pop } from '../../feel/motion.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { isKeyPress, onTap } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { arrangeShelves, PLANK, type Layout, type Spot } from './layout.ts';
import { lessons } from './lessons.ts';
import { LEVELS, level as readLevel } from './levels.ts';
import { click, FLIGHT, flutter, fly, rock } from './moves.ts';
import { booksOn, isLit, replay, swapped, type Level, type Swap } from './rules.ts';
import { read } from './save.ts';
import { best } from './solver.ts';
import { fit, scene } from './view.ts';
import './bookshelf.css';

/** A line for levels that bring no rule card of their own. */
const NEWS: Readonly<Record<number, string>> = {
  1: 'Tap two books to swap them.',
  2: 'Each swap counts, so plan them.',
  5: 'Books can trade between the two shelves.',
  7: 'Read the lower tag from left to right.',
  19: 'Three shelves, and every lamp must be on.',
};

const swaps = (n: number): string => `${n} ${n === 1 ? 'swap' : 'swaps'}`;
interface Drag {
  readonly p: number;
  readonly book: HTMLElement;
  readonly id: number;
  readonly x: number;
  readonly y: number;
  on: boolean;
}

function bookshelf(frame: () => Frame): Game {
  let lv: Level = readLevel(1);
  let past: Swap[] = [];
  let order: number[] = [];
  let sel = -1;
  let geo: Layout;
  let books: HTMLElement[] = [];
  let tags: HTMLElement[][] = [];
  /** The lamp, the shine over the books and the plank of each shelf. */
  let lights: HTMLElement[][] = [];
  let drag: Drag | null = null;
  let listening = false;

  const left = (): number => lv.swaps - past.length;
  const bookAt = (p: number): HTMLElement => at(books, at(order, p));
  const spot = (p: number): Spot => at(geo.places, p);
  const litShelves = (): boolean[] => lv.shelves.map((s) => isLit(lv, order, s));
  const q = (selector: string): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>(selector)];

  const clearMarks = (): void => {
    for (const e of books) e.classList.remove('hint', 'bad', 'aim');
  };

  /** Lamps, tags and the flame. */
  const light = (): void => {
    lv.shelves.forEach((s, i) => {
      const here = booksOn(lv, order, s);
      let all = true;
      at(tags, i).forEach((tag, j) => {
        const rule = at(s.rules, j);
        const ok = rule.test(here) < 0;
        all &&= ok;
        tag.classList.toggle('ok', ok);
        tag.setAttribute('aria-label', `${rule.name}, ${ok ? 'done' : 'not done'}`);
      });
      for (const e of at(lights, i)) e.classList.toggle('lit', all);
    });
    const lit = litShelves().filter(Boolean).length;
    frame().progress(lit / lv.shelves.length);
    frame()
      .stage.querySelector('.cat')
      ?.classList.toggle('up', lit === lv.shelves.length);
  };

  /** The line under the title. It takes room from the stage, so it is written before the stage is measured. */
  const count = (): void => {
    frame().sub(left() ? `${swaps(left())} left` : 'No swaps left');
  };

  /** Books and counters where the current order says. */
  const show = (): void => {
    order.forEach((id, p) => {
      const e = at(books, id);
      const { x, y } = spot(p);
      e.style.left = `${x}px`;
      e.style.top = `${y}px`;
      e.classList.toggle('sel', p === sel);
      e.setAttribute('aria-pressed', String(p === sel));
    });
    count();
    frame().tool('undo').disabled = !past.length;
    if (left()) frame().tool('undo').classList.remove('call');
  };

  const stuck = (): void => {
    frame().say('No swaps left. Undo one.');
    const undoButton = frame().tool('undo');
    undoButton.classList.add('call');
    pop(undoButton);
  };

  const build = (): void => {
    const { stage } = frame();
    geo = arrangeShelves(lv, stage.clientWidth, stage.clientHeight);
    stage.innerHTML = scene(lv, order, geo);
    books = q('.bk').sort((a, b) => Number(a.dataset['b']) - Number(b.dataset['b']));
    tags = lv.shelves.map((_, i) => q(`.tag[data-s="${i}"]`));
    const shines = q('.shine');
    const planks = q('.shelf');
    lights = q('.bay').map((e, i) => [e, at(shines, i), at(planks, i)]);
    for (const row of q('.tags')) fit(row);
    show();
    light();
  };

  /**
   * Trade the books in two places. The position is saved at once, then the books fly. `from` is where the first one
   * is when it was dragged there.
   */
  const trade = ([a, b]: Swap, from?: Spot): void => {
    const was = litShelves();
    const first = bookAt(a);
    const second = bookAt(b);
    order = swapped(order, [a, b]);
    sel = -1;
    clearMarks();
    frame().save({ past });
    show();
    const now = litShelves();
    const high = Math.min(geo.room * 0.34, 54);
    const side = Math.sign(spot(b).x - spot(a).x) || 1;
    fly(first, from ?? spot(a), spot(b), from ? 6 : high, side * 10, true);
    fly(second, spot(b), spot(a), high * 0.35 + 4, -side * 7, false);
    flutter();

    const done = (): void => {
      if (!first.isConnected) return;
      feel.place(first);
      land(second);
      for (const p of [a, b])
        for (const step of [-1, 1]) {
          const next = p + step;
          const shelf = lv.shelves.find((s) => p >= s.at && p < s.at + s.size);
          if (!shelf || next < shelf.at || next >= shelf.at + shelf.size || next === a || next === b) continue;
          rock(bookAt(next), step);
        }
      light();
      let nth = litShelves().filter(Boolean).length;
      now.forEach((on, i) => {
        if (!on || was[i] || !isLit(lv, order, at(lv.shelves, i))) return;
        nth -= 1;
        click();
        for (const tag of at(tags, i)) feel.finish(tag, Math.max(0, nth), frame().sparks, EMBERS);
        if (!frame().over) frame().praise(at(at(lights, i), 2), at(['Lovely', 'Bright', 'Glowing'], past.length % 3));
      });
    };
    if (calmMotion()) done();
    else window.setTimeout(done, FLIGHT - 20);

    if (now.every(Boolean)) {
      const n = past.length;
      frame().say('');
      frame().win(n <= lv.min ? `${swaps(n)}, the fewest possible.` : `${swaps(n)}. It can be done in ${lv.min}.`);
    } else if (!left()) stuck();
  };

  const swap = (a: number, b: number, from?: Spot): void => {
    past = [...past, [a, b]];
    frame().say('');
    trade([a, b], from);
  };

  /** Say why a book cannot move, if it can't. */
  const locked = (p: number): boolean => {
    if (at(lv.books, at(order, p)).fixed) {
      feel.refuse(bookAt(p));
      frame().say('That book is chained and stays there.');
      return true;
    }
    if (!left()) {
      feel.refuse(bookAt(p));
      stuck();
      return true;
    }
    return false;
  };

  const tap = (p: number): void => {
    if (frame().over) return;
    if (sel === p) {
      sel = -1;
      clearMarks();
      feel.drop();
      show();
      return;
    }
    if (locked(p)) return;
    if (sel < 0) {
      clearMarks();
      sel = p;
      frame().say('');
      show();
      feel.pick(bookAt(p));
      return;
    }
    swap(sel, p);
  };

  const explain = (s: number, r: number): void => {
    if (frame().over) return;
    const shelf = at(lv.shelves, s);
    const rule = at(shelf.rules, r);
    const wrong = rule.test(booksOn(lv, order, shelf));
    clearMarks();
    if (wrong < 0) {
      frame().say(rule.full);
      feel.pick(at(at(tags, s), r));
      return;
    }
    const book = bookAt(shelf.at + wrong);
    book.classList.add('bad');
    feel.refuse(book);
    frame().say(rule.id === 'only' ? rule.full : rule.why);
  };

  /** The place under a point of the screen, or -1. */
  const placeAt = (cx: number, cy: number): number => {
    const r = frame().stage.getBoundingClientRect();
    const x = cx - r.x;
    const y = cy - r.y;
    return geo.places.findIndex((s) => x >= s.x && x < s.x + geo.w && y >= s.y && y < s.y + geo.room + PLANK);
  };

  const listen = (stage: HTMLElement): void => {
    onTap(stage, '.tag', (e) => {
      explain(Number(e.dataset['s']), Number(e.dataset['r']));
    });
    stage.addEventListener('pointerdown', (e) => {
      const book = e.target instanceof Element ? e.target.closest<HTMLElement>('.bk') : null;
      if (!book || drag || e.button !== 0 || frame().over) return;
      const p = order.indexOf(Number(book.dataset['b']));
      drag = { p, book, id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
      book.setPointerCapture(e.pointerId);
      book.classList.add('held');
    });
    stage.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.hypot(dx, dy) < 9 || at(lv.books, at(order, drag.p)).fixed || !left()) return;
        drag.on = true;
        sel = -1;
        clearMarks();
        show();
        drag.book.classList.add('drag', 'sel');
        feel.pick(drag.book);
      }
      drag.book.style.translate = `${dx}px ${dy}px`;
      const over = placeAt(e.clientX, e.clientY);
      const aimed = books.find((b) => b.classList.contains('aim'));
      aimed?.classList.remove('aim');
      if (over >= 0 && over !== drag.p && !at(lv.books, at(order, over)).fixed) {
        const book = bookAt(over);
        book.classList.add('aim');
        if (book !== aimed) feel.over();
      }
    });
    const release = (e: PointerEvent): void => {
      if (drag?.id !== e.pointerId) return;
      const d = drag;
      drag = null;
      d.book.classList.remove('held');
      const up = e.type === 'pointerup';
      if (!d.on) {
        if (up) tap(d.p);
        return;
      }
      clearMarks();
      d.book.classList.remove('drag', 'sel');
      d.book.style.translate = '';
      const here = spot(d.p);
      const from = { x: here.x + e.clientX - d.x, y: here.y + e.clientY - d.y };
      const to = up ? placeAt(e.clientX, e.clientY) : -1;
      if (to >= 0 && to !== d.p && !locked(to)) {
        swap(d.p, to, from);
        return;
      }
      fly(d.book, from, here, 8, 0, true);
      feel.drop();
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    // Keyboards and screen readers.
    stage.addEventListener('click', (e) => {
      const book = e.target instanceof Element ? e.target.closest<HTMLElement>('.bk') : null;
      if (book && isKeyPress(e)) tap(order.indexOf(Number(book.dataset['b'])));
    });
  };

  const undo = (): void => {
    const last = past.at(-1);
    if (!last) return;
    past = past.slice(0, -1);
    frame().say('');
    trade(last);
  };

  const hint = (): void => {
    clearMarks();
    sel = -1;
    show();
    if (!left()) {
      stuck();
      return;
    }
    const found = best(lv, order, left());
    if (!found?.swap) {
      frame().say(
        left() === 1 ? 'One swap cannot finish this. Undo one.' : `${left()} swaps cannot finish this. Undo one.`,
      );
      const undoButton = frame().tool('undo');
      undoButton.classList.add('call');
      pop(undoButton);
      return;
    }
    for (const p of found.swap) {
      const book = bookAt(p);
      book.classList.add('hint');
      feel.pick(book);
    }
    frame().say('Swap the two marked books.');
  };

  return {
    id: 'bookshelf',
    title: 'Bookshelf',
    levels: new FixedLevels(LEVELS),
    lessons: lessons(),
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (n, saved) => {
      lv = readLevel(n);
      past = read(saved, lv)?.past ?? [];
      order = replay(lv, past);
      sel = -1;
      drag = null;
      const { stage } = frame();
      if (!listening) {
        listen(stage);
        listening = true;
      }
      frame().tool('undo').classList.remove('call');
      count();
      build();
      arrive(books, 24);
      const news = NEWS[n];
      if (!past.length && news !== undefined) frame().say(news);
      if (!left()) stuck();
    },
    resize: () => {
      drag = null;
      build();
    },
    solve: () => {
      for (let k = 0; k < 30 && !frame().over; k++) {
        const found = best(lv, order, left());
        if (!found?.swap) throw new Error('No solution from here');
        tap(found.swap[0]);
        tap(found.swap[1]);
      }
    },
  };
}

void Frame.open(bookshelf);
