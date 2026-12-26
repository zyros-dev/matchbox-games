// How hard is a Knots level? A simulated player plays it many times: mostly moves that leave fewer crossings, sometimes
// any move. The rating is log2 of the average number of moves until the ropes are free. One more means twice the trouble.
import { rng } from '../src/lib/rng.ts';

const LIMIT = 150;

export function rate(board, games = 40) {
  const random = rng(42);
  let total = 0;
  for (let g = 0; g < games; g++) {
    let p = board.start;
    let last = -1;
    let n = 0;
    for (; n < LIMIT && board.measure(p).pairs > 0; n++) {
      const moves = board.moves(p).filter((m) => m[0] !== last);
      if (!moves.length) {
        last = -1;
        continue;
      }
      // Looks at a few moves, like a person, and takes the best one.
      const looks = random() < 0.8 ? Math.min(moves.length, 6) : 1;
      let best = null;
      for (let k = 0; k < looks; k++) {
        const move = random.pick(moves);
        const next = p.slice();
        next[move[0]] = move[1];
        const { pairs } = board.measure(next);
        if (!best || pairs < best.pairs) best = { pairs, next, end: move[0] };
      }
      p = best.next;
      last = best.end;
    }
    total += n;
  }
  return Math.log2(total / games);
}
