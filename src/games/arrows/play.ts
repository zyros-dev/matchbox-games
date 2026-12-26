import { bestArrow, blocker, type Block, type Board } from './rules.ts';
import type { State } from './save.ts';

export type Outcome =
  | { readonly kind: 'left'; readonly won: boolean }
  | { readonly kind: 'bumped'; readonly block: Block; readonly cost: boolean; readonly lost: boolean };

export class Play {
  readonly board: Board;
  readonly gone: Set<number>;
  readonly marked: Set<number>;
  matches: number;

  constructor(board: Board, state: State) {
    this.board = board;
    this.gone = new Set(state.gone);
    this.marked = new Set(state.marked);
    this.matches = state.matches;
  }

  get state(): State {
    return { gone: [...this.gone], marked: [...this.marked], matches: this.matches };
  }

  get part(): number {
    return this.gone.size / this.board.arrows.length;
  }

  fire(id: number): Outcome {
    const block = blocker(this.board, this.gone, id);
    if (!block) {
      this.gone.add(id);
      this.marked.delete(id);
      return { kind: 'left', won: this.gone.size === this.board.arrows.length };
    }
    const cost = !this.marked.has(id);
    if (cost) this.matches--;
    this.marked.add(id);
    return { kind: 'bumped', block, cost, lost: this.matches === 0 };
  }

  next(): number | undefined {
    return bestArrow(this.board, this.gone);
  }
}
