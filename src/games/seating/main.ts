/** Seating plan: tap a guest and then a chair, or drag them there. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, pop, shake } from '../../feel/motion.ts';
import { rush } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { tickIfItFits } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { CANDLE, CUSHION, HALO, chair, face, mark } from './art.ts';
import { lessons } from './lessons.ts';
import { COUNT, level as levelOf } from './levels.ts';
import { GUEST, SHARED } from './notes.ts';
import { RULE, fresh, isWon, mood, rulesOf, sit, status, words, type Level, type Mood } from './rules.ts';
import { listen, type Input } from './input.ts';
import { read } from './save.ts';
import { drawCards, fill, q } from './cards.ts';
import { HOP, cheer, fly, ignite } from './moves.ts';
import { target } from './solver.ts';
import { TAG, measure, roomFor, scenery, type Geo } from './table.ts';
import './seating.css';

function seating(frame: () => Frame): Rules {
  let n = 1;
  let L: Level = levelOf(1);
  let chairs: number[] = [];
  let hist: number[][] = [];
  let sel = -1;
  let geo: Geo | null = null;
  let seats: HTMLElement[] = [];
  let cards: HTMLElement[] = [];
  let candles: HTMLElement[] = [];
  let input: Input | null = null;
  const timers = new Set<number>();

  const later = (ms: number, act: () => void): void => {
    const t = window.setTimeout(
      () => {
        timers.delete(t);
        act();
      },
      calmMotion() ? 0 : ms,
    );
    timers.add(t);
  };

  const name = (g: number): string => at(L.g, g);
  const moodOf = (g: number): Mood => mood(L, g, chairs);
  const happy = (): number => L.g.filter((_, g) => moodOf(g) === 'good').length;
  /** Where a guest is drawn: in a chair, or on their card while standing. */
  const spot = (g: number): HTMLElement => {
    const s = at(chairs, g);
    return s >= 0 ? q(at(seats, s), '.face') : q(at(cards, g), '.face');
  };
  const spots = (): DOMRect[] => L.g.map((_, g) => spot(g).getBoundingClientRect());

  const note = (g: number): string => {
    if (g < L.fix) return at(SHARED.fix, g % 2);
    const all = rulesOf(L, g);
    const is = (want: string) => all.find((r) => status(L, r, chairs) === want);
    const r = is('bad') ?? is('wait') ?? all[0];
    if (!r)
      return name(g) === 'Pip'
        ? 'Pip would like to sit anywhere, or lie down.'
        : at(SHARED.any, (g + n) % SHARED.any.length);
    let text = GUEST[name(g)]?.[r.k];
    if (text === undefined && (r.k === 'b' || r.k === 'e' || r.k === 'v'))
      text = at(SHARED[r.k], (g + n) % SHARED[r.k].length);
    return words(L, text ?? words(L, RULE[r.k], r), r);
  };

  const message = (): string => {
    if (sel >= 0) return note(sel);
    const standing = chairs.filter((s) => s < 0).length;
    if (standing === L.g.length - L.fix) return 'Tap a guest, then a chair.';
    if (standing) return `${standing} ${standing === 1 ? 'guest is' : 'guests are'} still standing.`;
    const sad = L.g.map((_, g) => g).filter((g) => moodOf(g) === 'bad');
    const [first] = sad;
    if (first === undefined) return '';
    return sad.length === 1 ? `${name(first)} is not happy yet.` : `${sad.length} guests are not happy yet.`;
  };

  const drawSeats = (named: Set<number>): void => {
    seats.forEach((b, s) => {
      const g = chairs.indexOf(s);
      const m = g < 0 ? 'calm' : moodOf(g);
      const col = s % L.c;
      b.className = `piece seat ${s < L.c ? 'far' : 'near'} ${g < 0 ? 'empty' : m}${g >= 0 && g === sel ? ' sel' : ''}${g >= 0 && named.has(g) ? ' named' : ''}${g >= 0 && g < L.fix ? ' fixed' : ''}`;
      fill(q(b, '.face'), g < 0 ? '' : face(name(g), m));
      fill(q(b, '.tag'), g < 0 ? '' : `${g < L.fix ? mark('lock') : ''}${name(g)}`);
      const where = `${s < L.c ? 'shade' : 'sun'} side, chair ${col + 1}${col === 0 ? ', by the cake' : col === L.c - 1 ? ', by the punch' : ''}`;
      const who = g < 0 ? 'Empty chair' : name(g) + (m === 'good' ? ', happy' : m === 'bad' ? ', unhappy' : '');
      b.setAttribute('aria-label', `${who}, ${where}`);
      at(candles, s).classList.toggle('lit', g >= 0 && m === 'good');
    });
  };

  const show = (): void => {
    const named = new Set(sel >= 0 ? rulesOf(L, sel).flatMap((r) => [r.x, r.y]) : []);
    frame().stage.classList.toggle('picking', sel >= 0 && sel >= L.fix);
    drawSeats(named);
    drawCards(L, chairs, cards, sel, named);
    fades();
    frame().say(message());
    frame().sub(`${happy()} of ${L.g.length} happy`);
    frame().tool('undo').disabled = !hist.length;
    frame().progress(happy() / L.g.length);
  };

  /** Scroll the list so this guest's card can be read. */
  const reveal = (g: number): void => {
    const list = q(frame().stage, '.list');
    tickIfItFits(list);
    const b = at(cards, g);
    const top = b.offsetTop;
    const to =
      top < list.scrollTop
        ? top - 3
        : top + b.offsetHeight > list.scrollTop + list.clientHeight
          ? top + b.offsetHeight - list.clientHeight + 6
          : null;
    if (to !== null) list.scrollTo({ top: to, behavior: calmMotion() ? 'auto' : 'smooth' });
  };

  const fades = (): void => {
    const list = q(frame().stage, '.list');
    list.classList.toggle('more', list.scrollHeight - list.scrollTop - list.clientHeight > 4);
    list.classList.toggle('above', list.scrollTop > 4);
  };

  const layout = (): void => {
    const { stage } = frame();
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const wide = W > H * 1.5;
    const side = wide ? Math.min(W * (W < 500 ? 0.42 : 0.46), 420) : Math.min(W, 620);
    const tw = wide ? W - side - 6 : W;
    const list = q(stage, '.list');
    const cols = side < 330 && (wide || side < 300) ? 1 : Math.max(2, Math.min(3, Math.floor(side / 185)));
    // Narrow cards put the guest above the rules.
    stage.classList.toggle('slim', side / cols < 168);
    list.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
    list.style.width = `${side}px`;
    list.style.height = 'auto';
    const need = list.scrollHeight;
    const rest = wide ? 4 : roomFor(need, H);
    geo = measure(tw, H, L.c, rest, wide);
    const { A, cell, x0, far, near, table, tableH } = geo;
    seats.forEach((b, s) => {
      b.style.cssText = `left:${x0 + (s % L.c) * cell}px;top:${s < L.c ? far : near}px;width:${cell}px;height:${A + TAG}px;--a:${A}px`;
    });
    const ch = Math.min(40, tableH / 2 - 1);
    const cw = ch * 0.6;
    candles.forEach((e, s) => {
      const col = s % L.c;
      // In the end columns the candles stand aside for the cake and the punch.
      const off = col === 0 ? cell / 2 - cw / 2 - 1 : col === L.c - 1 ? -(cell / 2 - cw / 2 - 1) : 0;
      e.style.cssText = `left:${x0 + col * cell + cell / 2 - cw / 2 + off}px;top:${s < L.c ? table + 2 : table + tableH - ch - 3}px;width:${cw}px;height:${ch}px`;
    });
    q(stage, '.scene').innerHTML = scenery(geo, L.c);
    const ly = wide ? 0 : geo.top + geo.height + 6;
    const room = H - ly;
    list.style.left = `${wide ? W - side : (W - side) / 2}px`;
    list.style.top = `${wide ? Math.max(0, (H - need) / 2) : ly}px`;
    list.style.height = `${Math.min(need, room)}px`;
    const pans = need > room + 2;
    for (const c of cards) c.classList.toggle('pan', pans);
    fades();
  };

  /** Light a candle once the guest has landed. */
  const kindle = (s: number, nth: number): void => {
    const candle = at(candles, s);
    ignite(candle);
    later(HOP + nth * 110, () => {
      rush(0.14, 1600, 4200, 0.09);
      feel.finish(candle, happy() - 1, frame().sparks, EMBERS);
    });
  };

  /** Show a new seating: travel, land, and let everybody react. */
  const play = (from: DOMRect[], before: Mood[], placed: number): void => {
    show();
    const moved = L.g.map((_, g) => g).filter((g) => fly(spot(g), at(from, g)));
    let lit = 0;
    for (const g of L.g.keys()) {
      const s = at(chairs, g);
      const m = moodOf(g);
      if (m === 'good' && s >= 0 && (at(before, g) !== 'good' || moved.includes(g))) kindle(s, lit++);
      else if (m === 'bad' && (at(before, g) !== 'bad' || moved.includes(g)))
        later(HOP + 90, () => {
          shake(spot(g), 5);
          shake(at(cards, g), 4);
        });
      // The rule marks that just changed give a little jump.
      at(cards, g)
        .querySelectorAll('.rule-line.ok, .rule-line.bad')
        .forEach((line) => {
          if (m !== at(before, g) || g === placed) {
            const icon = line.querySelector('svg');
            if (icon) pop(icon, 1.5);
          }
        });
    }
    for (const g of moved)
      later(HOP, () => {
        if (at(chairs, g) < 0) {
          feel.drop();
          return;
        }
        const e = spot(g);
        feel.place(e);
        pop(q(at(seats, at(chairs, g)), '.chair'), 1.12);
        for (const t of [at(chairs, g) - 1, at(chairs, g) + 1]) {
          const other = chairs.indexOf(t);
          if (other >= 0 && t < L.c === at(chairs, g) < L.c && !moved.includes(other)) shake(spot(other), 2.5);
        }
        if (moodOf(g) === 'bad')
          later(100, () => {
            feel.refuse(e);
          });
      });
    const newly = L.g.filter((_, g) => moodOf(g) === 'good' && at(before, g) !== 'good').length;
    if (newly > 1 && !isWon(L, chairs))
      later(HOP, () => {
        frame().praise(at(candles, Math.floor(L.c / 2)), newly === 2 ? 'Two happy!' : `${newly} happy!`);
      });
  };

  const finish = (): void => {
    if (!isWon(L, chairs)) return;
    const who = at(L.g, n % L.g.length);
    const story = GUEST[who]?.end[n % 2] ?? 'Everyone is happy.';
    L.g.forEach((_, g) => {
      const e = spot(g);
      later(HOP + 80 + at(chairs, g) * 60, () => {
        cheer(e);
      });
    });
    frame().win(story);
  };

  const commit = (next: number[], placed: number, from = spots()): void => {
    const before = L.g.map((_, g) => moodOf(g));
    hist.push(chairs);
    if (hist.length > 80) hist.shift();
    chairs = next;
    sel = -1;
    frame().save({ at: chairs, hist }); // the state first, then the show
    play(from, before, placed);
    finish();
  };

  const stuck = (g: number): void => {
    sel = -1;
    show();
    feel.refuse(spot(g));
    frame().say(`${name(g)} has to stay in that chair.`);
  };

  const seat = (g: number, s: number, from?: DOMRect[]): void => {
    if (frame().over) return;
    if (at(chairs, g) === s) {
      sel = -1;
      show();
      return;
    }
    const next = sit(L, chairs, g, s);
    if (next) commit(next, g, from);
    else stuck(g < L.fix ? g : chairs.indexOf(s));
  };

  const tapGuest = (g: number): void => {
    if (frame().over) return;
    sel = sel === g ? -1 : g;
    show();
    if (sel < 0) {
      feel.drop();
      return;
    }
    reveal(sel);
    feel.pick(spot(sel));
  };

  const tapSeat = (s: number): void => {
    if (frame().over) return;
    const g = chairs.indexOf(s);
    if (sel >= 0 && sel >= L.fix && sel !== g) seat(sel, s);
    else if (g >= 0) tapGuest(g);
    else if (sel >= 0) stuck(sel);
    else {
      feel.refuse(q(at(seats, s), '.chair'));
      frame().say('Tap a guest first, then a chair.');
    }
  };

  /** A guest is picked up by dragging. Null if they may not move. */
  const lift = (g: number): string | null => {
    if (g < L.fix) {
      stuck(g);
      return null;
    }
    sel = g;
    show();
    return face(name(g));
  };

  const drop = (g: number, s: number, ghost: DOMRect): void => {
    const from = spots();
    from[g] = ghost;
    if (s >= 0 && s !== at(chairs, g)) seat(g, s, from);
    else if (s < 0 && at(chairs, g) >= 0) {
      // Dropped away from the table: the guest stands up again.
      const next = [...chairs];
      next[g] = -1;
      commit(next, g, from);
    } else {
      // Nowhere to go: glide home.
      sel = -1;
      show();
      fly(spot(g), ghost);
      feel.drop();
    }
  };

  const undo = (): void => {
    const last = hist.pop();
    if (!last) return;
    const from = spots();
    const before = L.g.map((_, g) => moodOf(g));
    chairs = last;
    sel = -1;
    frame().save({ at: chairs, hist });
    play(from, before, -1);
  };

  const hint = (): void => {
    const want = target(L, chairs);
    const wrong = L.g.map((_, g) => g).filter((g) => at(chairs, g) !== at(want, g));
    const rank = (g: number): number =>
      (at(chairs, g) >= 0 ? 0 : chairs.includes(at(want, g)) ? 30 : 20) +
      (moodOf(g) === 'bad' ? 0 : 5) -
      rulesOf(L, g).length;
    const [g] = wrong.sort((a, b) => rank(a) - rank(b));
    if (g === undefined) return;
    const moved = at(chairs, g) >= 0;
    const s = at(want, g);
    seat(g, s);
    if (frame().over) return;
    frame().say(moved ? `${name(g)} was in the wrong chair and has moved.` : `${name(g)} belongs in this chair.`);
    const e = at(seats, s);
    e.classList.add('hinted');
    later(1400, () => {
      e.classList.remove('hinted');
    });
  };

  return {
    id: 'seating',
    title: 'Seating plan',
    levels: new FixedLevels(Array.from({ length: COUNT }, (_, i) => i + 1)),
    lessons: lessons(),
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      input?.cancel();
      for (const t of timers) window.clearTimeout(t);
      timers.clear();
      n = level;
      L = levelOf(level);
      sel = -1;
      const state = read(saved, L);
      chairs = state ? [...state.at] : fresh(L);
      hist = state ? [...state.hist] : [];
      const { stage } = frame();
      stage.innerHTML =
        `${HALO}<svg class="scene" aria-hidden="true"></svg>` +
        Array.from({ length: 2 * L.c }, () => `<span class="candle">${CANDLE}</span>`).join('') +
        Array.from({ length: 2 * L.c }, (_, s) =>
          piece({
            look: 'seat',
            label: 'Chair',
            data: { s },
            art: `<span class="chair">${chair(s % L.c === 0 ? CUSHION.cake : s % L.c === L.c - 1 ? CUSHION.punch : CUSHION.plain, s < L.c)}</span><span class="face"></span><span class="tag"></span>`,
          }),
        ).join('') +
        `<div class="list scroll">${L.g.map((_, g) => piece({ look: 'place', label: name(g), data: { g } })).join('')}</div>`;
      seats = [...stage.querySelectorAll<HTMLElement>('.seat')];
      cards = [...stage.querySelectorAll<HTMLElement>('.place')];
      candles = [...stage.querySelectorAll<HTMLElement>('.candle')];
      q(stage, '.list').addEventListener('scroll', fades, { passive: true });
      input ??= listen(stage, {
        over: () => frame().over,
        seats: () => seats,
        size: () => geo?.A ?? 0,
        guestOf: (b) =>
          b.dataset['g'] !== undefined ? Number(b.dataset['g']) : chairs.indexOf(Number(b.dataset['s'])),
        tapGuest,
        tapSeat,
        lift,
        drop,
        cancel: () => {
          sel = -1;
          show();
        },
      });
      show();
      layout();
      arrive(cards, 18);
      arrive(
        seats.map((b) => q(b, '.face')).filter((e) => e.firstChild),
        24,
      );
    },
    resize: () => {
      input?.cancel();
      layout();
    },
    solve: () => {
      L.sol.forEach((s, g) => {
        if (g >= L.fix) seat(g, s);
      });
    },
  };
}

void Frame.open(seating);
