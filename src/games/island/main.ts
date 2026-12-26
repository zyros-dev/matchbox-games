import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, pop } from '../../feel/motion.ts';
import { sound } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { onTap, tickIfItFits } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { badge, flag, FOOT, HW, ROW, SIDES, signed, tile, tileIcon } from './art.ts';
import { LESSONS } from './lessons.ts';
import { fit, sea, type View } from './sea.ts';
import { LEVELS, type Level } from './levels.ts';
import { allowed, boardOf, earn, kindsOf, parts, readMap, scoreOf, stuck, TILES } from './rules.ts';
import type { Island, Kind, Part, Space } from './rules.ts';
import { read } from './save.ts';
import { reach } from './solver.ts';
import './island.css';

const count = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
const center = (e: Element): { x: number; y: number } => {
  const b = e.getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

function island(frame: () => Frame): Rules {
  let level: Level = at(LEVELS, 0);
  let m: Island = readMap(level.map);
  let tiles: Kind[] = [];
  let placed: number[] = [];
  let plan: readonly number[] = [];
  /** A tile being read about, not placed. `k` is its place in the queue, or null for one on the island. */
  let peek: { kind: Kind; k: number | null } | null = null;
  let flagged: number | null = null;
  let view: View = { s: 1, x: 0, y: 0 };
  let turn = 0; // changes with every move, so a slow answer or a late effect never lands on a newer board
  let listening = false;

  const board = (): Space[] => boardOf(m, tiles, placed);
  const score = (): number => scoreOf(m, tiles, placed);
  const spot = (i: number): [number, number] => {
    const p = at(m.cells, i);
    return [HW * 2 * (p.c + (p.r & 1) / 2), ROW * p.r];
  };
  const find = <T extends Element>(selector: string, type: new () => T): T => {
    const e = frame().stage.querySelector(selector);
    if (!(e instanceof type)) throw new Error(`Missing ${selector}`);
    return e;
  };
  const body = (i: number): SVGGElement => find(`[data-body="${i}"]`, SVGGElement);
  const later = (ms: number, act: () => void): void => {
    const then = turn;
    setTimeout(
      () => {
        if (then === turn) act();
      },
      calmMotion() ? 0 : ms,
    );
  };

  const showScore = (): void => {
    frame().sub(`${score()} of ${level.target} points`);
    frame().progress(score() / level.target);
  };

  const paintMarks = (): void => {
    const b = board();
    const now = tiles[placed.length];
    const shown = peek?.kind ?? now;
    const faint = peek !== null && peek.kind !== now;
    find('.marks', SVGElement).innerHTML = m.cells
      .map((_, i) => {
        const [x, y] = spot(i);
        const mine = flagged === i ? flag : '';
        const can = shown !== undefined && shown !== '^' && allowed(m, b, i, shown);
        const n = can ? badge(earn(m, b, i, shown)) : '';
        if (!mine && !n) return '';
        return `<g transform="translate(${x} ${y})" data-mark="${i}">${mine}<g opacity="${faint ? 0.6 : 1}" transform="translate(0 ${mine ? 24 : 0})">${n}</g></g>`;
      })
      .join('');
  };

  const paintCell = (i: number): void => {
    body(i).innerHTML = tile(at(board(), i));
    const p = at(m.cells, i);
    const b = at(board(), i);
    find(`.spot[data-i="${i}"]`, HTMLElement).setAttribute(
      'aria-label',
      `${b ? TILES[b].name : 'Empty space'}, row ${p.r + 1}, place ${p.c + 1}`,
    );
  };

  const card = (): string => {
    const now = tiles[placed.length];
    const short = level.target - score();
    const words = (name: string, rule: string): string => `<b>${name}</b><p>${rule}</p>`;
    let shown = peek?.kind ?? now;
    let text = shown ? words(TILES[shown].name, TILES[shown].rule) : '';
    if (!peek && stuck(m, tiles, placed))
      text = words('No shore left', 'The harbor needs a space by the sea. Undo to free one.');
    else if (!peek && !now) {
      shown = tiles[tiles.length - 1];
      text = words(
        short > 0 ? `${count(short, 'point')} short` : 'Island finished',
        short > 0 ? 'Undo some tiles and try other spaces, or ask for a hint.' : 'You reached the target.',
      );
    }
    const mine = !peek && now !== undefined;
    return `<span class="now${mine ? ' ready' : ''}">${shown ? tileIcon(shown) : ''}</span><div class="words">${text}</div>`;
  };

  const paintTray = (): void => {
    find('.card-row', HTMLElement).innerHTML = card();
    find('.queue', HTMLElement).innerHTML = tiles
      .slice(placed.length + 1)
      .map((t, k) =>
        piece({
          look: `coming${peek?.k === k ? ' read' : ''}`,
          label: `Coming up: ${TILES[t].name}`,
          data: { k, t },
          art: tileIcon(t),
        }),
      )
      .join('');
    tickIfItFits(find('.queue', HTMLElement));
    frame().tool('undo').disabled = !placed.length;
  };

  const refresh = (): void => {
    paintTray();
    paintMarks();
  };

  /** Draw the sea and the island to fit the room there is. */
  const layout = (): void => {
    const root = find('.island', HTMLElement);
    const stage = frame().stage;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const wide = w > h * 1.35 && w > 480;
    root.classList.toggle('wide', wide);
    root.classList.toggle('low', h < (wide ? 260 : 340));
    // Room for every row of coming tiles, so the sea does not grow while playing.
    const queue = find('.queue', HTMLElement);
    queue.style.minHeight = '';
    paintTray();
    const water = find('.sea', HTMLElement);
    const W = water.clientWidth;
    const H = water.clientHeight;
    const spots = m.cells.map((_, i) => spot(i));
    view = fit(spots, W, H);
    const { s } = view;
    const b = board();
    const svg = find('.map', SVGSVGElement);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = sea(spots, b, view, W, H);
    const bw = Math.max(28, HW * 2 * s - 2);
    const bh = Math.max(28, ROW * s);
    find('.spots', HTMLElement).innerHTML = m.cells
      .map((p, i) => {
        const [x, y] = spot(i);
        const k = b[i] ?? '';
        return piece({
          look: 'spot',
          label: `${k !== '' ? TILES[k].name : 'Empty space'}, row ${p.r + 1}, place ${p.c + 1}`,
          data: { i },
          style: `left:${view.x + x * s - bw / 2}px;top:${view.y + y * s - bh / 2}px;width:${bw}px;height:${bh}px`,
        });
      })
      .join('');
    paintMarks();
  };

  /** Numbers leave where they were earned and fly to the score. */
  const fly = (i: number, found: readonly Part[]): void => {
    const [x, y] = spot(i);
    const box = find('.map', SVGElement).getBoundingClientRect();
    const target = document.getElementById('sub');
    if (calmMotion() || !target) return;
    const end = center(target);
    found.forEach((p, k) => {
      const [dx, dy] = at(SIDES, p.side);
      const from = {
        x: box.x + view.x + (x + dx * 0.6) * view.s,
        y: box.y + view.y + (y + dy * 0.6) * view.s,
      };
      const chip = document.createElement('span');
      chip.className = `island-fly${p.n < 0 ? ' minus' : ''}`;
      chip.textContent = signed(p.n);
      chip.style.left = `${from.x}px`;
      chip.style.top = `${from.y}px`;
      document.body.append(chip);
      const move = chip.animate(
        [
          { translate: '0 0', scale: 0.3, opacity: 0 },
          { translate: '0 -14px', scale: 1.2, opacity: 1, offset: 0.25 },
          { translate: '0 -18px', scale: 1, opacity: 1, offset: 0.55 },
          { translate: `${end.x - from.x}px ${end.y - from.y}px`, scale: 0.7, opacity: 0.9 },
        ],
        { duration: 700, delay: k * 70, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' },
      );
      move.onfinish = () => {
        chip.remove();
        if (p.n > 0) sound.note(k + 1);
        showScore();
        const sub = document.getElementById('sub');
        if (sub) pop(sub, 1.25);
      };
    });
  };

  /** The neighbors that gave points hop, those that took some shake. */
  const answer = (i: number, found: readonly Part[]): void => {
    found.forEach((p, k) => {
      const j = at(m.cells, i).around[p.side];
      if (j === undefined) {
        ripple(i, p.side);
        return;
      }
      const e = body(j);
      if (calmMotion()) return;
      const frames =
        p.n > 0
          ? [
              { translate: '0 0' },
              { translate: '0 -13px', offset: 0.4 },
              { translate: '0 0', offset: 0.75 },
              { translate: '0 -3px', offset: 0.88 },
              { translate: '0 0' },
            ]
          : [0, -6, 5, -3, 0].map((x) => ({ translate: `${x}px 0` }));
      e.animate(frames, { duration: 420, delay: k * 70 });
    });
  };

  /** A splash on a side of sea. */
  const ripple = (i: number, side: number): void => {
    if (calmMotion()) return;
    const [x, y] = spot(i);
    const [dx, dy] = at(SIDES, side);
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    ring.setAttribute('cx', String(x + dx * 0.62));
    ring.setAttribute('cy', String(y + dy * 0.62 + FOOT));
    ring.setAttribute('rx', '20');
    ring.setAttribute('ry', '12');
    ring.setAttribute('class', 'ripple');
    find('.air', SVGElement).append(ring);
    ring.addEventListener('animationend', () => {
      ring.remove();
    });
  };

  const drop = (i: number): void => {
    const e = body(i);
    if (!calmMotion())
      e.animate([{ translate: '0 -90px', opacity: 0 }, { opacity: 1, offset: 0.35 }, { translate: '0 0' }], {
        duration: 190,
        easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)',
      });
  };

  const say = (text: string): void => {
    frame().say(text);
  };

  const look = (next: typeof peek): void => {
    peek = next;
    say('');
    refresh();
  };

  /** The one move of the game. Taps and solve() both come here. */
  const tap = (i: number): void => {
    if (frame().over) return;
    const b = board();
    const there = at(b, i);
    const t = tiles[placed.length];
    if (there) {
      feel.pick(body(i));
      flagged = null;
      look(peek?.kind === there && peek.k === null ? null : { kind: there, k: null });
      return;
    }
    if (peek) {
      sound.drop();
      look(null);
      if (t) say(`Tap again to place the ${TILES[t].name.toLowerCase()}.`);
      return;
    }
    if (!t || !allowed(m, b, i, t)) {
      feel.refuse(body(i));
      say(t ? `A ${TILES[t].name.toLowerCase()} has to touch the sea.` : 'No tiles left. Undo to move one.');
      return;
    }
    const found = parts(m, b, i, t);
    const n = found.reduce((sum, p) => sum + p.n, 0);
    const before = score();
    turn++;
    placed.push(i);
    flagged = null;
    frame().save({ placed });
    say('');
    const total = score();
    const last = placed.length === tiles.length;
    const won = last && total >= level.target;

    paintCell(i);
    drop(i);
    refresh();
    pop(find('.now', HTMLElement), 1.14);
    later(190, () => {
      feel.place(body(i));
      answer(i, found);
      fly(i, found);
      if (!found.length) showScore();
      const here = find(`.spot[data-i="${i}"]`, HTMLElement);
      const c = center(here);
      frame().sparks.burst({
        x: c.x,
        y: c.y + 12 * view.s,
        count: 9,
        colors: ['#e9d3b8', '#8fd8d0'],
        speed: 150,
        life: 0.5,
        size: 6,
      });
      if (!won && before < level.target && total >= level.target) {
        feel.finish(body(i), 3, frame().sparks, EMBERS);
        frame().praise(here, 'Target!');
      } else if (!won && n >= 5) frame().praise(here, n >= 8 ? 'Brilliant!' : 'Great spot!');
    });
    if (calmMotion()) showScore();

    if (won) {
      showScore();
      const words =
        total > level.best
          ? `A new best: ${total} points.`
          : total === level.best
            ? `${total} points, the best known.`
            : `${total} points. The best known is ${level.best}.`;
      frame().win(words);
      // A wave of hops over the whole island.
      later(520, () => {
        m.cells.forEach((p, j) => {
          if (at(board(), j))
            body(j).animate([{ translate: '0 0' }, { translate: '0 -16px', offset: 0.4 }, { translate: '0 0' }], {
              duration: 420,
              delay: (p.c + p.r) * 55,
              easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)',
            });
        });
      });
    }
    // Running short, or no shore left, is told on the tray.
  };

  const undo = (): void => {
    const i = placed[placed.length - 1];
    if (i === undefined) return;
    turn++;
    const kind = at(board(), i);
    placed.pop();
    peek = flagged = null;
    frame().save({ placed });
    say('');
    paintCell(i);
    refresh();
    showScore();
    sound.drop();
    pop(find('.now', HTMLElement), 1.18);
    if (calmMotion()) return;
    // The tile lifts off and fades.
    const [x, y] = spot(i);
    const ghost = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    ghost.setAttribute('transform', `translate(${x} ${y})`);
    ghost.innerHTML = `<g>${tile(kind)}</g>`;
    find('.air', SVGElement).append(ghost);
    const move = ghost.firstElementChild?.animate(
      [
        { translate: '0 0', opacity: 1 },
        { translate: '0 -70px', opacity: 0 },
      ],
      { duration: 280, easing: 'ease-in', fill: 'forwards' },
    );
    if (move)
      move.onfinish = () => {
        ghost.remove();
      };
  };

  const breath = (): Promise<unknown> => new Promise((r) => setTimeout(r, 25));

  const hint = async (): Promise<void> => {
    if (peek) look(null);
    const me = ++turn;
    showScore();
    say('Looking for a good space...');
    await breath();
    if (me !== turn) return;
    const p = plan.length && placed.every((c, k) => plan[k] === c) ? plan : reach(m, tiles, level.target, placed);
    const t = tiles[placed.length];
    if (p && t) {
      plan = p;
      flagged = at(p, placed.length);
      paintMarks();
      feel.pick(find(`[data-mark="${flagged}"]`, SVGElement));
      say(`Try the ${TILES[t].name.toLowerCase()} by the flag.`);
      return;
    }
    // The longest start of this game that still leads to the target.
    let lo = 0;
    let hi = placed.length;
    let way: readonly number[] = level.solution;
    while (hi - lo > 1) {
      await breath();
      if (me !== turn) return;
      const mid = (lo + hi) >> 1;
      const q = reach(m, tiles, level.target, placed.slice(0, mid));
      if (q) {
        lo = mid;
        way = q;
      } else hi = mid;
    }
    plan = way;
    feel.refuse(frame().tool('undo'));
    say(`Undo ${count(placed.length - lo, 'tile')} to reach ${level.target}.`);
  };

  return {
    id: 'island',
    title: 'Island builder',
    levels: new FixedLevels(LEVELS),
    lessons: LESSONS,
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      {
        id: 'hint',
        label: 'Hint',
        icon: 'hint',
        main: true,
        act: () => {
          void hint();
        },
      },
    ],
    start: (n, state) => {
      level = at(LEVELS, n - 1);
      m = readMap(level.map);
      tiles = kindsOf(level.tiles);
      placed = read(state, n)?.placed ?? [];
      plan = level.solution;
      peek = flagged = null;
      turn++;
      for (const e of document.querySelectorAll('.island-fly')) e.remove();
      const { stage } = frame();
      stage.innerHTML = `<div class="island"><div class="sea"><svg class="map" aria-hidden="true"></svg><div class="spots"></div></div><div class="tray"><div class="card-row"></div><div class="queue scroll"></div></div></div>`;
      if (!listening) {
        onTap(stage, '.spot', (e) => {
          tap(Number(e.dataset['i']));
        });
        stage.addEventListener('click', (e) => {
          const c = e.target instanceof Element ? e.target.closest<HTMLElement>('.coming') : null;
          const t = kindsOf(c?.dataset['t'] ?? '')[0];
          if (!c || !t || frame().over) return;
          const k = Number(c.dataset['k']);
          flagged = null;
          sound.pick();
          look(peek?.k === k ? null : { kind: t, k });
          pop(find('.now', HTMLElement), 1.14);
        });
        listening = true;
      }
      layout();
      showScore();
      arrive(
        m.cells.map((_, i) => body(i)),
        44,
      );
      pop(find('.now', HTMLElement), 1.2);
    },
    resize: layout,
    solve: () => {
      let way = reach(m, tiles, level.target, placed);
      while (!way && placed.length) {
        undo();
        way = level.solution.slice(0, placed.length).every((c, k) => placed[k] === c)
          ? [...level.solution]
          : reach(m, tiles, level.target, placed);
      }
      peek = null;
      for (const i of (way ?? level.solution).slice(placed.length)) tap(i);
    },
  };
}

void Frame.open(island);
