import { Frame, type Rules as Game } from '../../components/frame.ts';
import { LevelWorker } from '../../levels/background.ts';
import { EndlessLevels, type LevelSource } from '../../levels/supply.ts';
import { Drag, type Finger, type Release } from '../../feel/drag.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, land, pop } from '../../feel/motion.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { isKeyPress, onTap } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { info } from './info.ts';
import { generator } from './generate.ts';
import { arrangeShelves, PLANK, type Layout, type Spot } from './layout.ts';
import { lessons, NEWS } from './lessons.ts';
import { LEVELS, type Stored } from './levels.ts';
import { click, FLIGHT, flutter, fly, rock } from './moves.ts';
import { Play } from './play.ts';
import { booksOn, readLevel, type Swap } from './rules.ts';
import { fit, scene } from './view.ts';
import './bookshelf.css';

const swaps = (n: number): string => `${n} ${n === 1 ? 'swap' : 'swaps'}`;

function bookshelf(frame: () => Frame, levels: LevelSource<Stored>): Game {
  let play = new Play(readLevel(levels.get(1)), null);
  let sel = -1;
  let geo: Layout;
  let books: HTMLElement[] = [];
  let tags: HTMLElement[][] = [];
  let lights: HTMLElement[][] = [];
  let drag: Drag<number> | null = null;

  const bookAt = (p: number): HTMLElement => at(books, at(play.order, p));
  const spot = (p: number): Spot => at(geo.places, p);
  const q = (selector: string): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>(selector)];

  const clearMarks = (): void => {
    for (const e of books) e.classList.remove('hint', 'bad', 'aim');
  };

  const light = (): void => {
    const { level, order, lit } = play;
    level.shelves.forEach((s, i) => {
      const here = booksOn(level, order, s);
      at(tags, i).forEach((tag, j) => {
        const rule = at(s.rules, j);
        const ok = rule.test(here) < 0;
        tag.classList.toggle('ok', ok);
        tag.setAttribute('aria-label', `${rule.name}, ${ok ? 'done' : 'not done'}`);
      });
      for (const e of at(lights, i)) e.classList.toggle('lit', at(lit, i));
    });
    const done = lit.filter(Boolean).length;
    frame().progress(done / lit.length);
    frame()
      .stage.querySelector('.cat')
      ?.classList.toggle('up', done === lit.length);
  };

  const count = (): void => {
    frame().sub(play.left ? `${swaps(play.left)} left` : 'No swaps left');
  };

  const show = (): void => {
    play.order.forEach((id, p) => {
      const e = at(books, id);
      const { x, y } = spot(p);
      e.style.left = `${x}px`;
      e.style.top = `${y}px`;
      e.classList.toggle('sel', p === sel);
      e.setAttribute('aria-pressed', String(p === sel));
    });
    count();
    frame().tool('undo').disabled = !play.moves;
    if (play.left) frame().tool('undo').classList.remove('call');
  };

  const stuck = (): void => {
    frame().say('No swaps left. Undo one.');
    const undoButton = frame().tool('undo');
    undoButton.classList.add('call');
    pop(undoButton);
  };

  const build = (): void => {
    const { stage } = frame();
    geo = arrangeShelves(play.level, stage.clientWidth, stage.clientHeight);
    stage.innerHTML = scene(play.level, play.order, geo);
    books = q('.bk').sort((a, b) => Number(a.dataset['b']) - Number(b.dataset['b']));
    tags = play.level.shelves.map((_, i) => q(`.tag[data-s="${i}"]`));
    const shines = q('.shine');
    const planks = q('.shelf');
    lights = q('.bay').map((e, i) => [e, at(shines, i), at(planks, i)]);
    for (const row of q('.tags')) fit(row);
    show();
    light();
  };

  const trade = ([a, b]: Swap, was: readonly boolean[], from?: Spot): void => {
    const first = bookAt(b);
    const second = bookAt(a);
    sel = -1;
    clearMarks();
    frame().say('');
    frame().save(play.state);
    show();
    const now = play.lit;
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
          const shelf = play.level.shelves.find((s) => p >= s.at && p < s.at + s.size);
          if (!shelf || next < shelf.at || next >= shelf.at + shelf.size || next === a || next === b) continue;
          rock(bookAt(next), step);
        }
      light();
      const { lit } = play;
      let nth = lit.filter(Boolean).length;
      now.forEach((on, i) => {
        if (!on || was[i] || !lit[i]) return;
        nth -= 1;
        click();
        for (const tag of at(tags, i)) feel.finish(tag, Math.max(0, nth), frame().sparks, EMBERS);
        if (!frame().over) frame().praise(at(at(lights, i), 2), at(['Lovely', 'Bright', 'Glowing'], play.moves % 3));
      });
    };
    if (calmMotion()) done();
    else window.setTimeout(done, FLIGHT - 20);

    if (now.every(Boolean)) {
      const n = play.moves;
      const { min } = play.level;
      frame().say('');
      frame().win(n <= min ? `${swaps(n)}, the fewest possible.` : `${swaps(n)}. It can be done in ${min}.`);
    } else if (!play.left) stuck();
  };

  const swap = (a: number, b: number, from?: Spot): void => {
    const was = play.lit;
    play.swap([a, b]);
    trade([a, b], was, from);
  };

  const locked = (p: number): boolean => {
    if (play.isChained(p)) {
      feel.refuse(bookAt(p));
      frame().say('That book is chained and stays there.');
      return true;
    }
    if (!play.left) {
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
    const shelf = at(play.level.shelves, s);
    const rule = at(shelf.rules, r);
    const wrong = rule.test(booksOn(play.level, play.order, shelf));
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

  const placeAt = (cx: number, cy: number): number => {
    const r = frame().stage.getBoundingClientRect();
    const x = cx - r.x;
    const y = cy - r.y;
    return geo.places.findIndex((s) => x >= s.x && x < s.x + geo.w && y >= s.y && y < s.y + geo.room + PLANK);
  };

  const grab = (target: Element): number | null => {
    const book = target.closest<HTMLElement>('.bk');
    if (!book || frame().over) return null;
    book.classList.add('held');
    return play.order.indexOf(Number(book.dataset['b']));
  };

  const lift = (p: number): boolean => {
    if (play.isChained(p) || !play.left) return false;
    sel = -1;
    clearMarks();
    show();
    const book = bookAt(p);
    book.classList.add('drag', 'sel');
    feel.pick(book);
    return true;
  };

  const pull = (p: number, { x, y, dx, dy }: Finger): void => {
    bookAt(p).style.translate = `${dx}px ${dy}px`;
    const over = placeAt(x, y);
    const aimed = books.find((b) => b.classList.contains('aim'));
    aimed?.classList.remove('aim');
    if (over < 0 || over === p || play.isChained(over)) return;
    const book = bookAt(over);
    book.classList.add('aim');
    if (book !== aimed) feel.over();
  };

  const drop = (p: number, { x, y, dx, dy }: Finger, { moved, lifted }: Release): void => {
    const book = bookAt(p);
    book.classList.remove('held');
    if (!moved) {
      if (lifted) tap(p);
      return;
    }
    clearMarks();
    book.classList.remove('drag', 'sel');
    book.style.translate = '';
    const here = spot(p);
    const from = { x: here.x + dx, y: here.y + dy };
    const to = lifted ? placeAt(x, y) : -1;
    if (to >= 0 && to !== p && !locked(to)) {
      swap(p, to, from);
      return;
    }
    fly(book, from, here, 8, 0, true);
    feel.drop();
  };

  const listen = (stage: HTMLElement): Drag<number> => {
    onTap(stage, '.tag', (e) => {
      explain(Number(e.dataset['s']), Number(e.dataset['r']));
    });
    stage.addEventListener('click', (e) => {
      const book = e.target instanceof Element ? e.target.closest<HTMLElement>('.bk') : null;
      if (book && isKeyPress(e)) tap(play.order.indexOf(Number(book.dataset['b'])));
    });
    return new Drag(stage, { grab, lift, move: pull, drop });
  };

  const undo = (): void => {
    const was = play.lit;
    const last = play.undo();
    if (last) trade(last, was);
  };

  const hint = (): void => {
    clearMarks();
    sel = -1;
    show();
    if (!play.left) {
      stuck();
      return;
    }
    const wanted = play.next();
    if (!wanted) {
      frame().say(
        play.left === 1 ? 'One swap cannot finish this. Undo one.' : `${play.left} swaps cannot finish this. Undo one.`,
      );
      const undoButton = frame().tool('undo');
      undoButton.classList.add('call');
      pop(undoButton);
      return;
    }
    for (const p of wanted) {
      const book = bookAt(p);
      book.classList.add('hint');
      feel.pick(book);
    }
    frame().say('Swap the two marked books.');
  };

  return {
    info,
    levels,
    lessons: lessons(),
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (n, saved) => {
      play = new Play(readLevel(levels.get(n)), saved);
      sel = -1;
      drag ??= listen(frame().stage);
      drag.forget();
      frame().tool('undo').classList.remove('call');
      count();
      build();
      arrive(books, 24);
      const news = NEWS[n];
      if (!play.moves && news !== undefined) frame().say(news);
      if (!play.left) stuck();
    },
    resize: () => {
      drag?.forget();
      build();
    },
    solve: () => {
      for (let k = 0; k < 30 && !frame().over; k++) {
        const wanted = play.next();
        if (!wanted) throw new Error('No solution from here');
        tap(wanted[0]);
        tap(wanted[1]);
      }
    },
  };
}

const levels = new EndlessLevels(LEVELS, generator, new LevelWorker<Stored>('bookshelf'));
void Frame.open((frame) => bookshelf(frame, levels));
