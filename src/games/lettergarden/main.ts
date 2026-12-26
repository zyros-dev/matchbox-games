import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { rng } from '../../lib/rng.ts';
import * as art from './art.ts';
import { bedArt, squareAt, squareUnder } from './bed.ts';
import { flyBee, flyLetters, GAP, LANDS, move, showSwipe, swell } from './flights.ts';
import { gestures, hits } from './gestures.ts';
import { fit, type Layout } from './layout.ts';
import { LEVELS } from './levels.ts';
import { LESSONS } from './lessons.ts';
import { begin, hint, isWon, puzzle, shown, spell, type Puzzle, type State } from './rules.ts';
import { read } from './save.ts';
import './lettergarden.css';

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;

function letterGarden(frame: () => Frame): Rules {
  let p: Puzzle = puzzle(1);
  let s: State = begin(p);
  let box: Layout = fit(375, 500, 3, 3);
  /** Places on the flower chosen now, and the square chosen for the next hint. */
  let picked: number[] = [];
  let target: string | null = null;
  let finishing = 0;
  let later: number[] = [];
  /** Where the finger is while it swipes. */
  let finger: readonly [number, number] | null = null;
  let listening = false;

  const busy = (): boolean => frame().over || finishing !== 0;
  const find = (q: string): SVGElement => {
    const e = frame().stage.querySelector<SVGElement>(q);
    if (!e) throw new Error(`Missing ${q}`);
    return e;
  };
  const all = (q: string): SVGElement[] => [...frame().stage.querySelectorAll<SVGElement>(q)];
  const letter = (place: number): string => p.letters[at(s.order, place)] ?? '';
  const spelled = (): string => picked.map(letter).join('');
  const wait = (ms: number, act: () => void): void => {
    later.push(window.setTimeout(act, calmMotion() ? 0 : ms));
  };
  const spot = (place: number): [number, number] => {
    const [x, y] = art.petalAt(box.S, s.order.length, place);
    return [box.cx + x, box.cy + y];
  };

  // ---------- drawing ----------

  const count = (): void => {
    frame().sub(`${s.found.length} of ${p.words.length} words`);
    frame().progress(s.found.length / p.words.length);
  };

  const bed = (): void => {
    find('#bed').innerHTML = bedArt(p, s, box, target, frame().level);
    count();
  };

  const wheel = (): void => {
    const letters = s.order.map((_, i) => letter(i));
    const w = find('#wheel');
    w.setAttribute('transform', `translate(${box.cx} ${box.cy})`);
    w.innerHTML = `<g class="flower">${art.flower(box.S, letters, art.flowerFor(frame().level))}</g>`;
    find('.hits').innerHTML = hits(box, letters);
  };

  const chosen = (): void => {
    for (const e of all('.petal, .name')) e.classList.toggle('on', picked.includes(Number(e.dataset['i'])));
    const points = picked.map((i) => art.petalAt(box.S, s.order.length, i));
    if (finger && picked.length) points.push([finger[0] - box.cx, finger[1] - box.cy]);
    find('#vine').innerHTML = art.vine(points, art.wheelSize(box.S, s.order.length).r * 0.36);
    find('#ready').classList.toggle('on', !finger && picked.length >= 3);
    frame().tool('undo').disabled = !picked.length;
  };

  /** The word so far on a paper label. */
  const label = (word = spelled()): void => {
    const tag = find('#tag');
    if (!word) {
      tag.innerHTML = '';
      return;
    }
    tag.innerHTML = art.label(word, box.tagX, box.tagY);
  };

  const comb = (bees = s.bees): void => {
    const e = find('#comb');
    e.setAttribute('transform', `translate(${box.combX} ${box.combY})`);
    // Popped on the inner group: scaling the placed one would move it.
    e.innerHTML = `<g class="cells">${art.comb(box.hex, bees)}</g>`;
  };

  const draw = (): void => {
    const { stage } = frame();
    let cols = 0;
    let rows = 0;
    for (const k of p.cells.keys()) {
      const [r = 0, c = 0] = k.split(',').map(Number);
      rows = Math.max(rows, r + 1);
      cols = Math.max(cols, c + 1);
    }
    box = fit(stage.clientWidth, stage.clientHeight, cols, rows);
    find('.garden').setAttribute('viewBox', `0 0 ${box.W} ${box.H}`);
    find('#air').innerHTML = '';
    bed();
    wheel();
    chosen();
    label();
    comb();
  };

  /** Level 1: a fingertip traces the first word until the player touches the screen. */
  const swipeDemo = (): void => {
    if (frame().level !== 1) return;
    const path = Array.from(at(p.words, 0).w, (ch) => spot(s.order.findIndex((l) => p.letters[l] === ch)));
    showSwipe(find('#air'), path);
  };

  // ---------- reactions ----------

  const sprung = (key: string, delay: number): void => {
    swell(grownAt(key), delay);
  };

  const grownAt = (key: string): SVGElement => find(`[data-k="${key}"] .grown`);

  /** Letters leave the petals one after another and land in their squares. */
  const fly = (keys: readonly string[], from: readonly number[]): number =>
    flyLetters(
      find('#air'),
      keys.map((key, i) => {
        const [x, y] = squareAt(box, key);
        sprung(key, i * GAP + LANDS);
        return { from: spot(at(from, i)), to: [x, y], art: art.tile(box.c, p.cells.get(key) ?? '') };
      }),
      (art.wheelSize(box.S, s.order.length).r * 1.3) / box.c,
    );

  const finishWord = (n: number, after: number): void => {
    wait(after, () => {
      const word = at(p.words, n);
      const keys = word.keys.filter((k) => frame().stage.querySelector(`[data-k="${k}"]`));
      keys.forEach((k, i) => {
        move(grownAt(k), [{ scale: 1 }, { scale: 1.22, offset: 0.35 }, { scale: 1 }], 360, { delay: i * 45 });
      });
      const middle = keys[keys.length >> 1];
      if (middle === undefined) return;
      const f = art.flowerFor(frame().level);
      feel.finish(grownAt(middle), s.found.indexOf(n), frame().sparks, [f.light, f.deep, '#ffd257', '#fff3cf']);
      if (word.w.length >= 5 || (s.found.length === p.words.length - 1 && p.words.length > 3)) {
        // Above the flower, where it hides no letters.
        frame().praise(find('#wheel .flower'), word.w.length >= 6 ? 'Full bloom!' : 'Lovely!');
      }
    });
  };

  const winIfDone = (after: number): void => {
    if (!isWon(p, s) || finishing) return;
    finishing = 1;
    const extra = s.bonus.length;
    wait(after, () => {
      for (const [i, k] of [...p.cells.keys()].entries()) {
        move(grownAt(k), [{ scale: 1 }, { scale: 1.2, offset: 0.4 }, { scale: 1 }], 380, { delay: i * 25 });
      }
      frame().win(
        plural(p.words.length, 'word') +
          (extra ? `, ${plural(extra, 'extra word')}` : '') +
          (s.hints ? `, ${plural(s.hints, 'hint')}` : ''),
      );
    });
  };

  // ---------- play ----------

  const keep = (next: State): void => {
    s = next;
    frame().save(s);
  };

  const refresh = (): void => {
    chosen();
    label();
  };

  const pick = (i: number): void => {
    if (busy() || picked.includes(i)) return;
    picked.push(i);
    refresh();
    sound.note(picked.length - 1);
    buzz(8);
    pop(find(`.petal[data-i="${i}"]`), 1.1);
    pop(find(`.name[data-i="${i}"] .move`), 1.22);
    const paper = frame().stage.querySelector<SVGElement>('#tag .paper');
    if (paper) pop(paper, 1.1);
  };

  const trim = (n: number): void => {
    if (n < picked.length) sound.drop();
    picked.length = n;
    refresh();
  };

  const bloom = (words: readonly number[], from: readonly number[] | null, start = 0): number => {
    let after = start;
    for (const [i, n] of words.entries()) {
      const { keys } = at(p.words, n);
      if (target !== null && keys.includes(target)) target = null;
      bed();
      // Only the word that was spelled flies in from the flower. Others that it completes grow where they are.
      if (i === 0 && from) after += fly(keys, from);
      else {
        keys.forEach((k, j) => {
          sprung(k, after + j * 60);
        });
        after += 250;
      }
      finishWord(n, after);
    }
    return after;
  };

  /** Not a word: the flower shakes its head and the label shows what was tried before it goes. */
  const refuse = (word: string): void => {
    const flower = find('#wheel .flower');
    feel.refuse(flower);
    move(
      flower,
      [{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '7deg' }, { rotate: '-4deg' }, { rotate: '0deg' }],
      420,
    );
    if (calmMotion()) return;
    label(word);
    shake(find('#tag .paper'), 12);
    wait(520, () => {
      label();
    });
  };

  /** Try the spelled word. */
  const plant = (): void => {
    const word = spelled();
    if (busy() || !word) return;
    const from = picked;
    picked = [];
    refresh();
    const out = spell(p, s, word, target);
    switch (out.kind) {
      case 'short':
        refuse(word);
        frame().say('Words need at least 3 letters.');
        return;
      case 'unknown':
        refuse(word);
        frame().say(`${word} is not in the word list.`);
        return;
      case 'oldExtra':
        refuse(word);
        frame().say(`You already found ${word}.`);
        return;
      case 'again':
        sound.drop();
        for (const k of at(p.words, out.word).keys) pop(grownAt(k), 1.2);
        frame().say(`${word} is already in the bed.`);
        return;
      case 'bloom':
        keep(out.state);
        frame().say(`${word} is in bloom.`);
        winIfDone(bloom(out.words, from) + 450);
        return;
      case 'extra': {
        keep(out.state);
        {
          const [ox, oy] = art.combPlace(out.slot, box.hex);
          flyBee(find('#air'), box, [box.combX + ox, box.combY + oy]);
        }
        sound.pick();
        buzz(12);
        const opened = out.opened;
        if (opened === null) {
          comb(out.slot); // the bee fills its cell when it gets there
          wait(600, () => {
            comb();
            pop(find('#comb .cells'), 1.25);
          });
          frame().say(`${word} is extra. A bee joins the comb.`);
        } else {
          comb(2);
          wait(600, () => {
            comb(3);
            pop(find('#comb .cells'), 1.3);
            sound.unlock();
          });
          wait(1100, () => {
            comb();
          });
          if (target === opened) target = null;
          bed();
          sprung(opened, 950);
          frame().say(`${word} is extra. Three bees opened a letter.`);
        }
        const done = bloom(out.words, null, opened === null ? 0 : 1100);
        winIfDone(done + 700);
      }
    }
  };

  const useHint = (): void => {
    if (busy()) return;
    const out = hint(p, s, target);
    if (!out) return;
    keep(out.state);
    if (target === out.key) target = null;
    bed();
    sprung(out.key, 0);
    sound.unlock();
    frame().say(`The hint opened ${p.cells.get(out.key) ?? 'a letter'}.`);
    winIfDone(bloom(out.words, null, 250) + 500);
  };

  const shuffle = (): void => {
    if (busy()) return;
    const old = s.order.map((l) => p.letters[l]).join('');
    let order = s.order;
    for (let t = 0; t < 20 && order.map((l) => p.letters[l]).join('') === old; t++) {
      order = rng(Date.now() + t).shuffle(order);
    }
    const before = s.order.map((l, i) => [l, spot(i)] as const);
    picked = [];
    keep({ ...s, order });
    wheel();
    refresh();
    frame().say('');
    sound.slide(0.2);
    all('.name .move').forEach((e, i) => {
      const was = before.find(([l]) => l === at(order, i));
      if (!was) return;
      const [x, y] = spot(i);
      move(e, [{ translate: `${was[1][0] - x}px ${was[1][1] - y}px` }, { translate: '0 0' }], 340, {
        easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)',
      });
    });
    all('.petal').forEach((e, i) => {
      move(e, [{ scale: 1 }, { scale: 0.9, offset: 0.35 }, { scale: 1 }], 340, { delay: i * 20 });
    });
  };

  const chooseSquare = (key: string): void => {
    if (!p.cells.has(key) || shown(p, s, key)) return;
    target = target === key ? null : key;
    bed();
    if (target !== null) {
      feel.pick(find(`[data-k="${key}"] .chosen`));
      frame().say('Hint will open this square.');
    } else {
      feel.drop();
      frame().say('');
    }
  };

  // ---------- touch ----------

  const listen = (): void => {
    gestures(frame().stage, {
      size: () => box,
      letters: () => s.order.length,
      spot,
      picked: () => picked,
      busy,
      start: () => {
        if (frame().level === 1) find('#air').replaceChildren();
        frame().say('');
      },
      pick,
      trim,
      plant,
      letter,
      square: (x, y) => {
        chooseSquare(squareUnder(box, x, y));
      },
      finger: (point) => {
        finger = point;
        chosen();
      },
    });
  };

  return {
    id: 'lettergarden',
    title: 'Letter garden',
    levels: new FixedLevels(LEVELS),
    lessons: LESSONS,
    tools: [
      {
        id: 'undo',
        label: 'Erase a letter',
        icon: 'undo',
        act: () => {
          if (!busy() && picked.length) trim(picked.length - 1);
        },
      },
      { id: 'shuffle', label: 'Shuffle', icon: 'rotate', act: shuffle },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: useHint },
    ],
    start: (level, saved) => {
      later.forEach((t) => {
        window.clearTimeout(t);
      });
      later = [];
      p = puzzle(level);
      s = read(saved, p) ?? begin(p);
      picked = [];
      target = null;
      finger = null;
      finishing = 0;
      frame().stage.innerHTML =
        '<svg class="garden" role="img" aria-label="Letter flower and garden bed"><g id="bed"></g><g id="tag"></g><g id="wheel"></g><g id="comb"></g><g id="air"></g></svg><div class="hits"></div>';
      if (!listening) {
        listen();
        listening = true;
      }
      count(); // first: the line under the title changes the height of the stage
      draw();
      arrive(all('.petal'), 24);
      if (!s.found.length) swipeDemo();
      winIfDone(600);
    },
    resize: () => {
      finger = null;
      picked = [];
      draw();
      if (!s.found.length) swipeDemo();
    },
    solve: () => {
      p.words.forEach((o, n) => {
        if (s.found.includes(n)) return;
        picked = [];
        for (const ch of Array.from(o.w)) {
          pick(s.order.findIndex((l, i) => p.letters[l] === ch && !picked.includes(i)));
        }
        plant();
      });
    },
  };
}

void Frame.open(letterGarden);
