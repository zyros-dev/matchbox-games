import { shake } from '../../feel/motion.ts';
import { hapticSwitch } from '../../feel/haptics.ts';
import { at } from '../../lib/util.ts';
import { boardArt, matchesArt, sightArt } from './art.ts';
import { CELL, gridOf, PAD, type Grid, type Point } from './geometry.ts';
import { MATCHES } from './save.ts';
import { Slides } from './slide.ts';
import type { Board } from './rules.ts';

const LARGEST = 72;
const EDGE = 6;
const BESIDE = 40;
const ABOVE = 32;

export interface Shown {
  readonly gone: ReadonlySet<number>;
  readonly marked: ReadonlySet<number>;
  readonly matches: number;
}

interface Fit {
  readonly turned: boolean;
  readonly side: boolean;
  readonly cell: number;
}

function fitting(board: Board, width: number, height: number): Fit {
  const all: Fit[] = [false, true].flatMap((turned) =>
    [false, true].map((side) => {
      const cols = (turned ? board.h : board.w) + (PAD * 2) / CELL;
      const rows = (turned ? board.w : board.h) + (PAD * 2 + 8) / CELL;
      const wide = width - EDGE - (side ? BESIDE * 2 : 0);
      const tall = height - EDGE - (side ? 0 : ABOVE);
      return { turned, side, cell: Math.min(LARGEST, wide / cols, tall / rows) };
    }),
  );
  return all.reduce((best, fit) => (fit.cell > best.cell + 0.5 ? fit : best));
}

export class View {
  grid: Grid = { cols: 0, rows: 0, lines: [] };
  private readonly stage: HTMLElement;
  private readonly slides = new Slides();
  private readonly busy = new Set<number>();

  constructor(stage: HTMLElement) {
    this.stage = stage;
  }

  build(board: Board, shown: Shown): void {
    this.slides.stop();
    this.busy.clear();
    const { clientWidth: width, clientHeight: height } = this.stage;
    const fit = fitting(board, width, height);
    this.grid = gridOf(board, fit.turned);
    this.stage.innerHTML =
      `<div class="arrows-room${fit.side ? ' side' : ''}"><div class="arrows-matches" role="img"></div>` +
      `<div class="arrows-board">${boardArt(this.grid, shown.gone)}</div></div>${hapticSwitch()}`;
    const svg = this.svg();
    if (svg) svg.style.width = `${fit.cell * (this.grid.cols + (PAD * 2) / CELL)}px`;
    this.matches(shown.matches);
    for (const id of shown.marked) this.arrow(id)?.classList.add('marked');
  }

  matches(left: number): void {
    const row = this.stage.querySelector('.arrows-matches');
    if (!row) return;
    row.innerHTML = matchesArt(left, MATCHES);
    row.setAttribute('aria-label', `${left} of ${MATCHES} matches left`);
  }

  spot(x: number, y: number): Point {
    const box = this.svg()?.getBoundingClientRect();
    if (!box) return [-1000, -1000];
    const scale = (this.grid.cols * CELL + PAD * 2) / box.width;
    return [(x - box.x) * scale - PAD, (y - box.y) * scale - PAD];
  }

  arrow(id: number): SVGGElement | null {
    return this.stage.querySelector<SVGGElement>(`.arrow[data-a="${id}"]`);
  }

  isBusy(id: number): boolean {
    return this.busy.has(id);
  }

  hold(id: number | null, line: boolean): void {
    for (const e of this.stage.querySelectorAll('.arrow.held')) e.classList.remove('held');
    this.stage.querySelector('.ahead.held')?.remove();
    if (id === null) return;
    this.arrow(id)?.classList.add('held');
    if (line) this.sight(id, 'held');
  }

  hint(id: number): void {
    this.arrow(id)?.classList.add('hinted');
    this.sight(id, 'hint');
  }

  calm(): void {
    for (const e of this.stage.querySelectorAll('.arrow.hinted')) e.classList.remove('hinted');
    this.stage.querySelector('.ahead.hint')?.remove();
  }

  leave(id: number): void {
    const arrow = this.arrow(id);
    if (!arrow) return;
    arrow.classList.remove('held', 'marked', 'hinted');
    arrow.classList.add('leaving');
    this.slides.leave(arrow, at(this.grid.lines, id));
  }

  bump(id: number, by: number, gap: number): void {
    const arrow = this.arrow(id);
    if (!arrow) return;
    this.busy.add(id);
    this.slides.bump(
      arrow,
      at(this.grid.lines, id),
      gap,
      () => {
        arrow.classList.add('marked');
        for (const hit of [arrow, this.arrow(by)]) {
          const body = hit?.querySelector<SVGGElement>('.body');
          if (body) shake(body, 9);
        }
      },
      () => {
        this.busy.delete(id);
      },
    );
  }

  private sight(id: number, kind: 'held' | 'hint'): void {
    this.stage.querySelector('.sight')?.insertAdjacentHTML('beforeend', sightArt(at(this.grid.lines, id), kind));
  }

  private svg(): SVGSVGElement | null {
    return this.stage.querySelector<SVGSVGElement>('.arrows-board svg');
  }
}
