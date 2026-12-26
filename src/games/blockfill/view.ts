import { piece } from '../../components/piece.ts';
import { at, calmMotion } from '../../lib/util.ts';
import { candle, glowDefs, heatOf, spark } from './art.ts';
import { candleOf, isOpen, squares, startOf, type Level } from './rules.ts';

const MARGIN = 12;
const LARGEST = 76;
const CENTRAL = 0.4;

export interface Spot {
  readonly cell: number;
  readonly central: boolean;
}

export class View {
  private readonly level: Level;
  private readonly stage: HTMLElement;
  private readonly cell: number;
  private readonly turned: boolean;
  private readonly left: number;
  private readonly top: number;
  private readonly tiles = new Map<number, SVGRectElement>();
  private readonly buttons = new Map<number, HTMLElement>();
  private drawn = new Set<number>();

  constructor(stage: HTMLElement, level: Level) {
    this.stage = stage;
    this.level = level;
    const width = stage.clientWidth - MARGIN * 2;
    const height = stage.clientHeight - MARGIN;
    const fit = (cols: number, rows: number): number => Math.min(width / cols, height / rows, LARGEST);
    this.turned = fit(level.h, level.w) > fit(level.w, level.h) + 1;
    const cols = this.turned ? level.h : level.w;
    const rows = this.turned ? level.w : level.h;
    this.cell = Math.floor(fit(cols, rows));
    this.left = Math.round((stage.clientWidth - cols * this.cell) / 2);
    this.top = Math.round((stage.clientHeight - rows * this.cell) / 2);
    this.build();
  }

  centre(i: number): readonly [number, number] {
    const x = i % this.level.w;
    const y = Math.floor(i / this.level.w);
    const [col, row] = this.turned ? [y, x] : [x, y];
    return [this.left + (col + 0.5) * this.cell, this.top + (row + 0.5) * this.cell];
  }

  under(clientX: number, clientY: number): Spot | null {
    const box = this.stage.getBoundingClientRect();
    const col = (clientX - box.x - this.left) / this.cell;
    const row = (clientY - box.y - this.top) / this.cell;
    const [x, y] = this.turned ? [row, col] : [col, row];
    const { w, h } = this.level;
    if (x < 0 || y < 0 || x >= w || y >= h) return null;
    const cell = Math.floor(y) * w + Math.floor(x);
    if (!isOpen(this.level, cell)) return null;
    const off = Math.max(Math.abs((x % 1) - 0.5), Math.abs((y % 1) - 0.5));
    return { cell, central: off <= CENTRAL };
  }

  get size(): number {
    return this.cell;
  }

  sideways(dx: number, dy: number): boolean {
    return Math.abs(dx) > Math.abs(dy) !== this.turned;
  }

  square(i: number): HTMLElement {
    const found = this.buttons.get(i);
    if (!found) throw new Error(`No square ${i}`);
    return found;
  }

  onScreen(i: number): { x: number; y: number } {
    const box = this.stage.getBoundingClientRect();
    const [x, y] = this.centre(i);
    return { x: box.x + x, y: box.y + y };
  }

  draw(line: readonly number[]): void {
    const total = squares(this.level);
    const order = new Map(line.map((cell, k) => [cell, k]));
    for (const [cell, tile] of this.tiles) {
      const k = order.get(cell);
      tile.style.fill = k === undefined ? '' : heatOf((k + 1) / line.length);
      tile.classList.toggle('lit', k !== undefined);
      tile.classList.toggle('new', k !== undefined && !this.drawn.has(cell));
    }
    this.drawn = new Set(line);
    const points = line.map((i) => this.centre(i).join(' '));
    const d = `M${points[0]}h0.01${points.length > 1 ? 'L' + points.slice(1).join('L') : ''}`;
    for (const path of this.stage.querySelectorAll('.bf-trail path')) path.setAttribute('d', d);
    const end = at(line, line.length - 1);
    const [x, y] = this.centre(end);
    this.find('.bf-spark').style.translate = `${x}px ${y}px`;
    this.stage.querySelector('.bf-candle')?.classList.toggle('lit', line.length === total);
    this.buttons.forEach((button, cell) => {
      const state = cell === end ? 'the flame' : order.has(cell) ? 'lit' : 'dark';
      button.setAttribute('aria-label', `${this.named(cell)}, ${state}`);
    });
  }

  show(next: readonly number[], from: number): void {
    const marks = next.map((i, k) => {
      const [x, y] = this.centre(i);
      return `<circle class="bf-next" style="animation-delay:${k * 0.14}s" cx="${x}" cy="${y}" r="${this.cell * 0.15}"/>`;
    });
    const way = [from, ...next].map((i) => this.centre(i).join(' ')).join('L');
    this.find('.bf-hint').innerHTML = next.length ? `<path d="M${way}"/>${marks.join('')}` : '';
  }

  celebrate(line: readonly number[]): void {
    if (calmMotion()) return;
    this.find('.bf-trail').classList.add('done');
    line.forEach((cell, k) => {
      this.tiles.get(cell)?.animate([{ scale: 1 }, { scale: 1.14, filter: 'brightness(1.7)' }, { scale: 1 }], {
        duration: 360,
        delay: (k / line.length) * 550,
      });
    });
  }

  private find(selector: string): SVGElement {
    const found = this.stage.querySelector<SVGElement>(selector);
    if (!found) throw new Error(`Missing ${selector}`);
    return found;
  }

  private named(i: number): string {
    const row = Math.floor(i / this.level.w) + 1;
    const extra = i === candleOf(this.level) ? ', candle' : i === startOf(this.level) ? ', start' : '';
    return `Row ${row}, column ${(i % this.level.w) + 1}${extra}`;
  }

  private pits(): number[] {
    const { w, h, b } = this.level;
    return Array.from(b, (_, i) => i).filter((i) => {
      const x = i % w;
      const y = Math.floor(i / w);
      return !isOpen(this.level, i) && x > 0 && x < w - 1 && y > 0 && y < h - 1;
    });
  }

  private backing(open: readonly number[], drop: number, look: string): string {
    const size = this.cell + 10;
    const joins = open.flatMap((i) => {
      const [x, y] = this.centre(i);
      return [i % this.level.w < this.level.w - 1 ? i + 1 : -1, i + this.level.w]
        .filter((n) => n >= 0 && isOpen(this.level, n))
        .map((n) => {
          const [x2, y2] = this.centre(n);
          return `<rect class="${look}" x="${Math.min(x, x2) - (y === y2 ? 0 : size / 2)}" y="${Math.min(y, y2) - (x === x2 ? 0 : size / 2) + drop}" width="${Math.abs(x2 - x) || size}" height="${Math.abs(y2 - y) || size}"/>`;
        });
    });
    return this.rects(open, 5, drop, look) + joins.join('');
  }

  private rects(cells: readonly number[], grow: number, drop: number, look: string): string {
    const size = this.cell + grow * 2;
    return cells
      .map((i) => {
        const [x, y] = this.centre(i);
        return `<rect class="${look}" data-i="${i}" x="${x - size / 2}" y="${y - size / 2 + drop}" width="${size}" height="${size}" rx="${Math.min(this.cell * 0.24, 16)}"/>`;
      })
      .join('');
  }

  private build(): void {
    const { level, stage, cell: c } = this;
    const open = Array.from(level.b, (_, i) => i).filter((i) => isOpen(level, i));
    const at0 = this.centre(startOf(level));
    const end = candleOf(level);
    const marks = open
      .map((i) => {
        const [x, y] = this.centre(i);
        return `<circle class="bf-dot" cx="${x}" cy="${y}" r="${Math.max(2.5, c * 0.07)}"/>`;
      })
      .join('');
    const art =
      this.backing(open, 6, 'bf-edge') +
      this.backing(open, 0, 'bf-board') +
      this.rects(open, -2, 0, 'bf-tile') +
      this.rects(this.pits(), -4, 0, 'bf-pit') +
      this.rects(this.pits(), -6, 3, 'bf-floor') +
      marks +
      `<circle class="bf-start" cx="${at0[0]}" cy="${at0[1]}" r="${c * 0.27}"/>` +
      `<g class="bf-trail" style="--c:${c}px"><path class="bf-a"/><path class="bf-b"/><path class="bf-c"/><path class="bf-d"/><path class="bf-run" pathLength="100"/></g>` +
      (end === null
        ? ''
        : `<g transform="translate(${this.centre(end).join(' ')})"><g class="bf-candle">${candle(c)}</g></g>`) +
      `<g class="bf-hint" style="--c:${c}px"></g><g class="bf-spark">${spark(c)}</g>`;
    const buttons = open
      .map((i) => {
        const [x, y] = this.centre(i);
        return piece({
          look: 'bf-cell dragged',
          label: this.named(i),
          data: { i },
          style: `left:${x - c / 2}px;top:${y - c / 2}px;width:${c}px;height:${c}px`,
        });
      })
      .join('');
    stage.innerHTML = `<svg width="${stage.clientWidth}" height="${stage.clientHeight}" aria-hidden="true">${glowDefs()}${art}</svg>${buttons}`;
    for (const tile of stage.querySelectorAll<SVGRectElement>('.bf-tile'))
      this.tiles.set(Number(tile.dataset['i']), tile);
    for (const button of stage.querySelectorAll<HTMLElement>('.bf-cell'))
      this.buttons.set(Number(button.dataset['i']), button);
  }
}
