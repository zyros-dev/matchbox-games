/** Light beam: turn the mirrors until the light reaches every crystal. */
import { Frame, type Rules } from '../../components/frame.ts';
import { FixedLevels } from '../../levels/supply.ts';
import { piece } from '../../components/piece.ts';
import { feel } from '../../feel/feel.ts';
import { arrive, land, pop } from '../../feel/motion.ts';
import { sound, tone } from '../../feel/sound.ts';
import { buzz } from '../../feel/haptics.ts';
import { onTap } from '../../feel/touch.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { bar, BEAMS, chainPath, defs, mount, pictures, shell, thing, tray } from './art.ts';
import { Beam } from './beam.ts';
import { LEVELS } from './levels.ts';
import { nextTurn, parse, solutions, trace, type Board, type Cell, type Trace, type Turns } from './rules.ts';
import { read } from './save.ts';
import './lightbeam.css';

/** Milliseconds for the light to cross one cell. Long paths go faster, so it never takes much over half a second. */
const STEP = 45;
/** Room around the drawing of the light, in board units. */
const MARGIN = 30;

/** One sentence for a cell that does not turn. */
function about(cell: Cell): string {
  switch (cell.t) {
    case 'lamp':
      return 'The match stays where it is.';
    case 'rock':
      return 'Rock stops the light.';
    case 'bat':
      return 'Keep the light off this bat.';
    case 'glass':
      return `Only ${BEAMS[cell.c].name} light leaves this glass.`;
    case 'crystal':
      return cell.c ? `This crystal needs ${BEAMS[cell.c].name} light.` : 'Any light works on this crystal.';
    case 'mirror':
    case 'cube':
    case 'empty':
      return '';
  }
}

/** The click of a glass bar snapping round in its brass mount. */
function click(): void {
  tone({ from: 1700, to: 900, length: 0.035, loud: 0.09, wave: 'triangle' });
  tone({ from: 420, to: 190, length: 0.08, loud: 0.14 });
  tone({ from: 2600, length: 0.05, loud: 0.03, wait: 0.07 });
}

function lightbeam(frame: () => Frame): Rules {
  let board: Board = parse(['^']);
  let found: Turns[] | null = null;
  let turned: number[] = [];
  let past: number[] = [];
  /** How far each group has been turned, in quarter turns, so the bar goes the right way round. */
  let angle: number[] = [];
  let lit = new Set<number>();
  let awake = new Set<number>();
  let timers: number[] = [];
  let ring = -1;
  let solved = false;
  let listening = false;
  let beam: Beam | null = null;

  const el = (selector: string): SVGElement | null => frame().stage.querySelector<SVGElement>(selector);
  const each = (selector: string): SVGElement[] => [...frame().stage.querySelectorAll<SVGElement>(selector)];
  const tappable = (selector: string): HTMLElement[] => [...frame().stage.querySelectorAll<HTMLElement>(selector)];
  const art = (i: number): SVGElement | null => el(`.obj[data-c="${i}"]`);
  const cellOf = (i: number): Cell => at(board.cells, i);
  const centre = (i: number): [number, number] => [(i % board.w) * 100 + 50, Math.floor(i / board.w) * 100 + 50];

  const later = (wait: number, act: () => void): void => {
    if (wait <= 0) act();
    else timers.push(window.setTimeout(act, wait));
  };
  const stop = (): void => {
    for (const t of timers) window.clearTimeout(t);
    timers = [];
  };

  const win = (): void => {
    const n = past.length;
    const least = at(LEVELS, frame().level - 1)[0];
    const turns = `${n} ${n === 1 ? 'turn' : 'turns'}`;
    frame().win(n <= least ? `${turns}, the fewest possible` : `${turns}. It can be done in ${least}.`);
  };

  /** A crystal that the light has just reached shines and chimes. */
  const shine = (i: number, nth: number): void => {
    const e = art(i);
    if (!e) return;
    e.classList.add('lit');
    const cell = cellOf(i);
    const c = cell.t === 'crystal' ? cell.c : 0;
    feel.finish(e, nth, frame().sparks, [BEAMS[c].core, BEAMS[c].body, '#ffffff']);
    frame().progress(each('.gem.lit').length / board.crystals.length);
  };

  /**
   * Bring the picture in line with the state. `how` is `quiet` when nothing should ring, such as after a resize or at
   * the start of a level. Returns how long the light needs to arrive.
   */
  const show = (how: 'move' | 'quiet'): { readonly wait: number; readonly won: boolean } => {
    stop();
    const result: Trace = trace(board, turned);
    for (const e of each('.turn')) {
      const cell = cellOf(Number(e.dataset['i']));
      if (!('g' in cell)) continue;
      e.style.transform = `rotate(${(cell.o ? 45 : -45) + 90 * at(angle, cell.g)}deg)`;
    }
    each('.chain').forEach((e, k) => {
      const link = at(board.links, k);
      const cell = cellOf(link[0]);
      if ('g' in cell) e.style.strokeDashoffset = `${at(angle, cell.g) * 22}`;
    });
    for (const e of tappable('.piece[data-turn]')) {
      const i = Number(e.dataset['i']);
      const cell = cellOf(i);
      if (!('g' in cell)) continue;
      e.setAttribute(
        'aria-label',
        `${cell.t === 'cube' ? 'Splitting cube' : 'Mirror'}, row ${Math.floor(i / board.w) + 1}, column ${(i % board.w) + 1}, leaning ${cell.o ^ at(turned, cell.g) ? 'left' : 'right'}`,
      );
    }
    const rings = el('#rings');
    if (rings)
      rings.innerHTML = board.cells
        .map((cell, i) => {
          if (!('g' in cell) || cell.g !== ring) return '';
          const [x, y] = centre(i);
          return `<circle class="ring" cx="${x}" cy="${y}" r="52"/>`;
        })
        .join('');
    const reach = beam?.show(result, board.w, calmMotion() ? 0 : STEP) ?? new Map<number, number>();
    const gained = [...result.lit].filter((i) => !lit.has(i)).sort((a, b) => (reach.get(a) ?? 0) - (reach.get(b) ?? 0));
    const kept = result.lit.size - gained.length;
    // A crystal that was already reached shines at once, even if a new tap cut its arrival short.
    for (const i of board.crystals) art(i)?.classList.toggle('lit', result.lit.has(i) && lit.has(i));
    frame().progress(kept / board.crystals.length);
    gained.forEach((i, k) => {
      later(reach.get(i) ?? 0, () => {
        shine(i, kept + k);
        const e = art(i);
        if (k === 1 && how === 'move' && e && gained.length > 1) frame().praise(e, 'Two at once!');
      });
    });
    for (const e of each('.batty')) {
      const i = Number(e.dataset['c']);
      e.classList.toggle('awake', result.bats.has(i) && awake.has(i));
      if (result.bats.has(i) && !awake.has(i))
        later(reach.get(i) ?? 0, () => {
          e.classList.add('awake');
          if (how === 'move') feel.refuse(e);
          else pop(e);
          if (!result.won)
            frame().say(
              result.lit.size === board.crystals.length
                ? 'Every crystal is lit, but a bat is awake.'
                : 'The light woke a bat.',
            );
        });
    }
    lit = new Set(result.lit);
    awake = new Set(result.bats);
    solved = result.won;
    frame().tool('undo').disabled = !past.length || solved;
    return { wait: Math.max(0, ...[...result.lit].map((i) => reach.get(i) ?? 0)), won: result.won };
  };

  const react = (g: number): void => {
    click();
    buzz(12);
    board.cells.forEach((cell, i) => {
      if ('g' in cell && cell.g === g) {
        const e = art(i);
        if (e) land(e);
      }
    });
  };

  const turn = (g: number, by: 1 | -1): void => {
    turned[g] = at(turned, g) ^ 1;
    angle[g] = at(angle, g) + by;
    ring = -1;
    frame().say('');
    frame().save({ turned, past });
    react(g);
    const { wait, won } = show('move');
    // The crystals ring first, then the matches fly.
    if (won) later(wait + (calmMotion() ? 0 : 160), win);
  };

  const tap = (i: number): void => {
    if (frame().over || solved) return;
    const cell = cellOf(i);
    if (!('g' in cell)) {
      const e = art(i);
      if (e) feel.refuse(e);
      frame().say(about(cell));
      return;
    }
    past.push(cell.g);
    turn(cell.g, 1);
  };

  const undo = (): void => {
    if (solved) return;
    const g = past.pop();
    if (g === undefined) return;
    sound.drop();
    turn(g, -1);
  };

  /** The first mirror in the light that differs from the nearest way to win. */
  const next = (): number | undefined => {
    found ??= solutions(board);
    return nextTurn(board, found, turned);
  };

  const hint = (): void => {
    if (solved) return;
    const g = next();
    if (g === undefined) return;
    ring = g;
    show('quiet');
    const cells = board.cells.flatMap((cell, i) => ('g' in cell && cell.g === g ? [{ cell, i }] : []));
    for (const { i } of cells) {
      const e = art(i);
      if (e) feel.pick(e);
    }
    frame().say(
      cells.length > 1
        ? 'Turn the ringed pair.'
        : `Turn the ringed ${cells[0]?.cell.t === 'cube' ? 'cube' : 'mirror'}.`,
    );
  };

  /** Size the board for the stage. */
  const layout = (): void => {
    const { stage } = frame();
    const box = frame().stage.querySelector<HTMLElement>('#board');
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    if (!box || !W || !H) return;
    const pad = H < 320 || W < 300 ? 4 : 10;
    const size = Math.min(88, (W - 8 - pad * 2) / board.w, (H - pad * 2 - 6) / board.h);
    box.style.width = `${size * board.w}px`;
    box.style.height = `${size * board.h}px`;
    box.style.left = `${(W - size * board.w) / 2}px`;
    box.style.top = `${(H - size * board.h - 6) / 2}px`;
    const floor = el('#floor');
    if (floor) floor.innerHTML = floorArt((pad / size) * 100 - 4);
    for (const e of tappable('.piece')) {
      const i = Number(e.dataset['i']);
      e.style.left = `${(i % board.w) * size}px`;
      e.style.top = `${Math.floor(i / board.w) * size}px`;
      e.style.width = e.style.height = `${size}px`;
    }
    const canvas = frame().stage.querySelector('canvas');
    if (!canvas) return;
    const around = (MARGIN / 100) * size;
    canvas.style.left = canvas.style.top = `${-around}px`;
    canvas.style.width = `${size * board.w + around * 2}px`;
    canvas.style.height = `${size * board.h + around * 2}px`;
    beam?.size(board.w * 100, board.h * 100, size / 100, MARGIN);
  };

  /** Everything under the light: the tray, the chains and the mounts. */
  const floorArt = (pad: number): string => {
    const chains = board.links.map(([a, b], k) => chainPath(centre(a), centre(b), k)).join('');
    const mounts = board.cells
      .map((cell, i) => {
        if (!('g' in cell)) return '';
        const [x, y] = centre(i);
        const chain = board.links.findIndex((l) => l.includes(i));
        return `<g transform="translate(${x - 50} ${y - 50})">${mount(cell, chain)}</g>`;
      })
      .join('');
    return tray(board, Math.max(0, pad)) + chains + mounts;
  };

  const build = (): void => {
    const view = `viewBox="0 0 ${board.w * 100} ${board.h * 100}" aria-hidden="true"`;
    let tops = '';
    let buttons = '';
    board.cells.forEach((cell, i) => {
      if (cell.t === 'empty') return;
      const [x, y] = centre(i);
      const turns = 'g' in cell;
      const extra = cell.t === 'crystal' ? ' gem' : cell.t === 'bat' ? ' batty' : '';
      const inside = turns ? `<g class="turn" data-i="${i}">${bar(cell)}</g>${shell(cell)}` : thing(cell, i);
      tops += `<g transform="translate(${x - 50} ${y - 50})"><g class="obj${extra}" data-c="${i}">${inside}</g></g>`;
      buttons += piece({ label: about(cell) || 'Mirror', data: turns ? { i, turn: 1 } : { i } });
    });
    frame().stage.innerHTML = `<div id="board"><svg ${view}>${defs()}<g id="floor"></g></svg><canvas aria-hidden="true"></canvas><svg ${view}>${tops}<g id="rings"></g></svg>${buttons}</div>`;
    const canvas = frame().stage.querySelector('canvas');
    beam = canvas ? new Beam(canvas) : null;
  };

  const lesson = (id: keyof typeof pictures, from: number, title: string, text: string) => ({
    id,
    from,
    title,
    text,
    art: pictures[id](),
  });

  return {
    id: 'lightbeam',
    title: 'Light beam',
    levels: new FixedLevels(LEVELS),
    lessons: [
      lesson('basics', 1, 'Light the crystals', 'Tap a mirror to turn it. Send the light into every crystal.'),
      lesson('rock', 5, 'Rock', 'Rock stops the light.'),
      lesson('cube', 9, 'Glass cube', 'It splits the light in two. Tap it to change which way one half turns.'),
      lesson(
        'glass',
        15,
        'Colored glass',
        'Light takes the color of the glass. A colored crystal needs its own color.',
      ),
      lesson('bat', 22, 'Sleeping bat', 'Keep the light off it. You cannot win while it is awake.'),
      lesson('chain', 29, 'Chained mirrors', 'Mirrors on one chain turn together.'),
      lesson('lamps', 36, 'Two matches', 'Some boards have two. Light from both counts.'),
    ],
    tools: [
      { id: 'undo', label: 'Undo', icon: 'undo', act: undo },
      { id: 'hint', label: 'Hint', icon: 'hint', main: true, act: hint },
    ],
    start: (level, saved) => {
      stop();
      const [, , rows, links] = at(LEVELS, level - 1);
      board = parse(rows, links);
      found = null;
      ring = -1;
      const state = read(saved, board);
      turned = state?.turned ?? Array.from({ length: board.groups }, () => 0);
      past = state?.past ?? [];
      angle = [...turned];
      lit = new Set();
      awake = new Set();
      solved = false;
      build();
      layout();
      if (!listening) {
        onTap(frame().stage, '.piece', (e) => {
          tap(Number(e.dataset['i']));
        });
        listening = true;
      }
      if (level === 1) frame().say('Tap the mirror to turn it.');
      if (level === 3) frame().say('Light passes through crystals.');
      const { wait, won } = show('quiet');
      // A position saved in the instant between the last turn and the win.
      if (won) later(wait + 200, win);
      arrive(each('.obj'), 24);
    },
    resize: layout,
    solve: async () => {
      // No level needs anywhere near this many turns.
      for (let k = 0; k < 60; k++) {
        const g = solved || frame().over ? undefined : next();
        if (g === undefined) return;
        tap(board.cells.findIndex((cell) => 'g' in cell && cell.g === g));
        await new Promise((r) => setTimeout(r, 5));
      }
    },
  };
}

void Frame.open(lightbeam);
