/** Night train: connects the rules, the save and the picture. */
import { Frame, type Rules } from '../../components/frame.ts';
import { feel } from '../../feel/feel.ts';
import { glideFrom, pop } from '../../feel/motion.ts';
import { rush, sound, tone } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { tickIfItFits } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { NAMES } from './cast.ts';
import { nightOf, NIGHTS } from './levels.ts';
import { speaker, type Key, type Person } from './night.ts';
import { falseLines, gaps, isFull, placesOf, put, thingAt, without, type Held } from './rules.ts';
import { fresh, read, type State } from './save.ts';
import { advise } from './hint.ts';
import { listen, type Input } from './input.ts';
import { LESSONS } from './lessons.ts';
import { answer, falseOne } from './solver.ts';
import { carriage, sizes, slipLines, trolley } from './view.ts';
import './nighttrain.css';

const KIND = { cab: 'window', time: 'window', stop: 'stop', job: 'window' } as const;

function nighttrain(frame: () => Frame): Rules {
  let night = at(NIGHTS, 0);
  let s: State = fresh();
  let held: Key | null = null;
  let marks: number[] = [];
  let hinted = '';
  let reading = false;
  let tight = false;
  let leaving = false;
  let timers: number[] = [];
  let input: Input | null = null;

  const stage = (): HTMLElement => frame().stage;
  const find = (sel: string): HTMLElement => {
    const e = stage().querySelector<HTMLElement>(sel);
    if (!e) throw new Error(`Missing ${sel}`);
    return e;
  };
  const busy = (): boolean => leaving || frame().over;
  const later = (ms: number, act: () => void): void => {
    timers.push(window.setTimeout(act, ms));
  };
  /** Where a name is drawn now: in a window, or on the trolley. */
  const shown = (k: Key): HTMLElement | null =>
    stage().querySelector<HTMLElement>(s.a[k] === undefined ? `.tok[data-k="${k}"] .art` : `.slot [data-k="${k}"]`);
  const store = (): void => {
    frame().save({ a: s.a, h: s.h.slice(-40), r: s.r, u: s.u, f: s.f });
  };

  const draw = (): void => {
    const root = find('.nt');
    const w = stage().clientWidth;
    const h = stage().clientHeight;
    const z = sizes(night, w, h, tight);
    root.className = `nt${z.wide ? ' wide' : ''}${reading && !z.wide ? (h < 360 || tight ? ' read all' : ' read') : ''}`;
    const scene = find('.scene');
    scene.style.height = `${z.scene}px`;
    scene.innerHTML = carriage(night, s.a, z, held);
    const cart = find('.cart');
    cart.style.height = `${z.cart}px`;
    cart.style.setProperty('--token', `${z.token}px`);
    cart.innerHTML = trolley(night, s.a, z, held, isFull(night, s.a));
    frame().tool('undo').disabled = !s.h.length;
    const all = placesOf(night) * night.rows.length;
    frame().progress((all - gaps(night, s.a)) / all);
  };

  const paint = (scroll = false): void => {
    const words = find('.slip-words');
    words.querySelectorAll<HTMLElement>('.line').forEach((line, i) => {
      const used = s.u.includes(i);
      line.classList.toggle('used', used);
      line.setAttribute('aria-pressed', String(used));
      line.classList.toggle('mark', marks.includes(i));
      line.classList.toggle('lie', s.f && i === falseOne(night));
    });
    if (scroll) {
      const m = words.querySelector<HTMLElement>('.mark, .lie');
      if (m) words.scrollTop = m.offsetTop - words.clientHeight * 0.2;
    }
    tickIfItFits(words);
    find('.slip').classList.toggle('below', words.scrollTop + words.clientHeight < words.scrollHeight - 4);
  };

  /** The biggest words that show every line. Never under 16 px: the slip scrolls instead. */
  const fit = (): void => {
    const words = find('.slip-words');
    const fits = (): boolean => words.scrollHeight <= words.clientHeight;
    const shrink = (): boolean => {
      for (let f = 18; f >= 16; f -= 0.5) {
        words.style.fontSize = `${f}px`;
        if (fits()) return true;
      }
      return false;
    };
    tight = false;
    draw();
    if (!shrink()) {
      tight = true;
      draw();
      shrink();
    }
    frame().tool('read').setAttribute('aria-pressed', String(reading));
    paint();
  };

  /** Redraw after a change and let everything that moved travel from where it was. */
  const travel = (before: Held, from?: DOMRect, dragged?: Key): void => {
    const names = night.rows.flat().filter((k) => before[k] !== s.a[k]);
    const boxes = names.map((k) => {
      const e = stage().querySelector<HTMLElement>(
        before[k] === undefined ? `.tok[data-k="${k}"] .art` : `.slot [data-k="${k}"]`,
      );
      return k === dragged && from ? from : e?.getBoundingClientRect();
    });
    draw();
    names.forEach((k, i) => {
      const e = shown(k);
      const box = boxes[i];
      if (!e || !box) return;
      find(s.a[k] === undefined ? '.cart' : '.scene').style.zIndex = '3';
      glideFrom(e, box);
      if (s.a[k] !== undefined) feel.place(e);
    });
  };

  const change = (next: Held, from?: DOMRect, dragged?: Key): void => {
    const before = s.a;
    s.h = [...s.h, before];
    s.a = next;
    marks = [];
    hinted = '';
    held = null;
    store();
    travel(before, from, dragged);
    paint();
  };

  /** A window with everything it needs gives one rising note. A full train lights the bell. */
  const react = (before: Held): void => {
    const places = [...Array<unknown>(placesOf(night)).keys()];
    const whole = (a: Held): number[] => places.filter((p) => night.rows.every((_, r) => thingAt(night, a, r, p)));
    const had = whole(before);
    const has = whole(s.a);
    const added = has.find((p) => !had.includes(p));
    if (added !== undefined && night.rows.length + (night.on ? 1 : 0) > 1) {
      const pane = find(`.slot[data-s="${added}"] .pane`);
      later(200, () => {
        sound.note(has.length - 1);
        pop(pane, 1.08);
      });
    }
    if (isFull(night, s.a)) {
      frame().say('All filled. Ring the bell.');
      if (!isFull(night, before)) pop(find('.bell'), 1.2);
    } else frame().say('');
  };

  const place = (k: Key, p: number, from?: DOMRect): void => {
    if (s.a[k] === p) {
      takeBack(k);
      return;
    }
    const before = s.a;
    change(put(night, s.a, k, p), from, k);
    react(before);
  };

  const takeBack = (k: Key, from?: DOMRect): void => {
    change(without(s.a, k), from, k);
    sound.drop();
    frame().say('');
  };

  const hold = (k: Key): void => {
    held = held === k ? null : k;
    frame().say(held ? `Now tap a ${night.on ? 'passenger' : KIND[night.at]}.` : '');
    draw();
    const e = shown(k);
    if (held && e) feel.pick(e);
    else feel.drop();
  };

  const showWords = (who: Person, pane: HTMLElement): void => {
    marks = night.say.map((q, i) => (speaker(q[0]) === who ? i : -1)).filter((i) => i >= 0);
    frame().say(marks.length ? `${NAMES[who]}'s words are marked.` : `${NAMES[who]} said nothing tonight.`);
    if (marks.length) feel.pick(pane);
    else feel.refuse(pane);
    paint(true);
  };

  /** A tap on a passenger, a thing or a place. `k` is what was under the finger. */
  const tap = (el: HTMLElement, k: Key | null): void => {
    if (busy()) return;
    if (el.classList.contains('slot')) {
      const p = Number(el.dataset['s']);
      if (held) {
        place(held, p);
        return;
      }
      const pick =
        k ??
        night.rows
          .map((_, r) => thingAt(night, s.a, r, p))
          .reverse()
          .find((x) => x !== undefined);
      if (pick) hold(pick);
      else if (night.on) showWords(at(night.on, p), find(`.slot[data-s="${p}"] .pane`));
      else {
        if (reading) {
          reading = false;
          fit();
        }
        feel.refuse(find(`.slot[data-s="${p}"] .pane`));
        frame().say('Pick from the trolley first.');
      }
      return;
    }
    if (el.classList.contains('tok') && k) {
      if (held && held !== k && s.a[held] !== undefined) takeBack(held);
      else hold(k);
      return;
    }
    if (el.classList.contains('cart') && held) {
      if (s.a[held] !== undefined) takeBack(held);
      else hold(held);
    }
  };

  const swing = (bell: HTMLElement): void => {
    tone({ from: 1760, length: 0.5, loud: 0.07 });
    tone({ from: 2637, length: 0.35, loud: 0.03 });
    if (calmMotion()) return;
    bell.animate(
      [0, -18, 15, -10, 6, 0].map((d) => ({ rotate: `${d}deg` })),
      { duration: 500 },
    );
  };

  /** Lights on one after another, then the train rolls off. */
  const leave = (): void => {
    leaving = true;
    const first = s.r === 1;
    if (first) frame().praise(find('.bell'), 'First ring!');
    const panes = [...stage().querySelectorAll<HTMLElement>('.slot .pane')];
    const gap = calmMotion() ? 0 : Math.min(110, 500 / panes.length);
    panes.forEach((pane, i) => {
      later(150 + i * gap, () => {
        pane.classList.add('lit');
        pane.parentElement?.classList.add('glad');
        pop(pane, 1.14);
        sound.note(i);
        buzz(10);
        const b = pane.getBoundingClientRect();
        frame().sparks.burst({ x: b.x + b.width / 2, y: b.y + 4, count: 7, colors: EMBERS, speed: 120, size: 6 });
      });
    });
    const lit = calmMotion() ? 0 : 150 + panes.length * gap + 150;
    later(lit, () => {
      find('.scene').classList.add('go');
      rush(0.9, 220, 420, 0.22);
    });
    later(calmMotion() ? 0 : lit + 350, () => {
      leaving = false;
      const last = frame().level >= NIGHTS.length;
      frame().win(night.win);
      // The frame swaps the last night's story for its own line.
      const moves = document.getElementById('moves');
      if (last && moves) moves.textContent = night.win;
    });
  };

  const ring = (): void => {
    if (busy()) return;
    const bell = find('.bell');
    if (!isFull(night, s.a)) {
      const left = gaps(night, s.a);
      feel.refuse(bell);
      frame().say(left === 1 ? 'One place is still empty.' : `${left} places are still empty.`);
      return;
    }
    s.r++;
    held = null;
    const bad = falseLines(night, s.a);
    store();
    if (bad.length === (night.wrong ? 1 : 0)) {
      marks = [];
      draw();
      paint();
      frame().say('');
      swing(find('.bell'));
      leave();
      return;
    }
    marks = !night.wrong && frame().level <= 6 ? bad : [];
    paint(true);
    swing(bell);
    feel.refuse(bell);
    frame().say(
      night.wrong
        ? bad.length
          ? `Now ${bad.length} are false. Only one should be.`
          : 'Now all are true. One should be false.'
        : bad.length === 1
          ? 'One statement does not fit yet.'
          : `${bad.length} statements do not fit yet.`,
    );
  };

  const undo = (): void => {
    if (busy()) return;
    const before = s.a;
    const last = s.h.at(-1);
    if (!last) return;
    s.h = s.h.slice(0, -1);
    s.a = last;
    held = null;
    marks = [];
    hinted = '';
    store();
    frame().say('');
    travel(before);
    paint();
    sound.slide();
  };

  /** Show marked lines. Opens the slip when they cannot be seen together. */
  const showMarks = (): void => {
    draw();
    const words = find('.slip-words');
    const found = [...words.querySelectorAll<HTMLElement>('.line')].filter((_, i) => marks.includes(i));
    paint(true);
    const seen = found.every(
      (m) => m.offsetTop >= words.scrollTop && m.offsetTop + m.offsetHeight <= words.scrollTop + words.clientHeight,
    );
    if (!seen && !reading && !find('.nt').classList.contains('wide')) {
      reading = true;
      fit();
      paint(true);
    }
    found.forEach((m) => {
      pop(m, 1.04);
    });
    sound.pick();
  };

  /** The first press marks the words that matter, the second acts on them. */
  const hint = (): void => {
    if (busy()) return;
    const now = JSON.stringify(s.a);
    const again = hinted === now;
    hinted = now;
    held = null;
    if (again && reading) {
      reading = false;
      fit();
    }
    const tip = advise(night, s.a, s.f, again);
    switch (tip.kind) {
      case 'mark':
        marks = tip.lines;
        showMarks();
        frame().say(tip.say);
        break;
      case 'false':
        s.f = true;
        marks = [];
        hinted = '';
        store();
        frame().say(tip.say);
        draw();
        paint(true);
        sound.no();
        break;
      case 'back':
        change(without(s.a, tip.k));
        sound.drop();
        frame().say(tip.say);
        break;
      case 'place':
        place(tip.k, tip.place);
        frame().say(tip.say);
        break;
      case 'ring':
        frame().say(tip.say);
        pop(find('.bell'), 1.2);
        break;
    }
    if (tip.kind === 'mark' && tip.about) {
      const e = shown(tip.about);
      if (e && s.a[tip.about] !== undefined) feel.refuse(e);
      else if (e) pop(e, 1.2);
    }
  };

  const cross = (i: number): void => {
    s.u = s.u.includes(i) ? s.u.filter((x) => x !== i) : [...s.u, i];
    store();
    paint();
    rush(0.14, 2600, 1400, 0.12);
    buzz(8);
  };

  return {
    id: 'nighttrain',
    title: 'Night train',
    levels: NIGHTS.length,
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
      {
        id: 'read',
        label: 'Read the whole slip',
        icon: 'menu',
        act: () => {
          if (busy()) return;
          reading = !reading;
          held = null;
          frame().say(reading ? 'Tap the slip button again to close.' : '');
          fit();
          rush(0.18, reading ? 900 : 2200, reading ? 2200 : 900, 0.12);
        },
      },
    ],
    start: (level, saved) => {
      timers.forEach((t) => {
        window.clearTimeout(t);
      });
      timers = [];
      input?.cancel();
      night = nightOf(level);
      s = read(saved, night) ?? fresh();
      held = null;
      marks = [];
      hinted = '';
      reading = false;
      leaving = false;
      stage().innerHTML =
        '<div class="nt"><div class="scene"></div><div class="slip"><div class="slip-words scroll"></div></div><div class="cart"></div></div>';
      find('.slip-words').innerHTML = slipLines(night);
      find('.slip-words').addEventListener(
        'scroll',
        () => {
          paint();
        },
        { passive: true },
      );
      input ??= listen(stage(), {
        busy,
        ring,
        tap,
        cross,
        lift: (k) => {
          held = k;
          draw();
          frame().say('');
        },
        letGo: (k, p, from) => {
          held = null;
          if (p !== null && s.a[k] !== p) place(k, p, from);
          else if (p === null && s.a[k] !== undefined) takeBack(k, from);
          else {
            draw();
            const home = shown(k);
            if (home) glideFrom(home, from);
            sound.drop();
          }
        },
      });
      // There is no slip among the shared icons.
      frame()
        .tool('read')
        .querySelector('path')
        ?.setAttribute('d', 'M-7 -10H7V10L3.500 8L0 10L-3.500 8L-7 10ZM-3 -5H3M-3 0H3');
      frame().sub(night.t);
      fit();
      if (isFull(night, s.a)) frame().say('All filled. Ring the bell.');
      if (!calmMotion())
        find('.train').animate(
          [
            { translate: '40px 0', opacity: 0 },
            { translate: '0 0', opacity: 1 },
          ],
          {
            duration: 420,
            easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)',
          },
        );
    },
    resize: () => {
      if (!leaving) fit();
    },
    solve: () => {
      const goal = answer(night);
      for (const k of night.rows.flat())
        if (s.a[k] === undefined || s.a[k] !== goal[k]) {
          const p = goal[k];
          if (p !== undefined) place(k, p);
          else if (s.a[k] !== undefined) takeBack(k);
        }
      ring();
    },
  };
}

void Frame.open(nighttrain);
