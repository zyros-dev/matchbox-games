// Choose a seed for each level: node tools/make-levels.mjs [levels]
// Many random boards can be won by pouring without thinking. This plays each candidate that way, counts the wins, and
// keeps the board whose count is closest to the plan. Changing a published seed changes that level for players.
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { lay, planOf } from '../src/games/liquid/levels.ts';
import { isWon, pour, solve, usefulMoves } from '../src/games/liquid/rules.ts';

const GAMES = 60;

/** Wins out of GAMES for a player who makes any pour that isn't pointless, matching colors when there is a match. */
function luck({ setup, board }, random) {
  let wins = 0;
  for (let g = 0; g < GAMES; g++) {
    let b = board;
    const seen = new Set();
    for (let k = 0; k < 160; k++) {
      if (isWon(setup, b)) {
        wins++;
        break;
      }
      const moves = usefulMoves(setup, b).filter((m) => !seen.has(JSON.stringify(pour(setup, b, m))));
      if (!moves.length) break;
      const match = moves.filter(([i, j]) => b[j].length && b[i].at(-1) === b[j].at(-1));
      const from = match.length && random() < 0.8 ? match : moves;
      b = pour(setup, b, from[Math.floor(random() * from.length)]);
      seen.add(JSON.stringify(b));
    }
  }
  return wins / GAMES;
}

function choose(level) {
  const plan = planOf(level);
  let s = level;
  const random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  let best = null;
  for (let k = 0; k < 160; k++) {
    const seed = level * 7919 + k * 104729;
    const made = lay(plan, seed);
    const found = made && solve(made.setup, made.board, 20000);
    if (found?.kind !== 'solved') continue;
    const l = luck(made, random);
    const off = Math.abs(Math.sqrt(l) - Math.sqrt(plan.luck));
    if (!best || off < best.off) best = { off, seed, luck: l, pours: found.moves.length };
    if (off < 0.03) break;
  }
  return best;
}

if (isMainThread) {
  const count = Number(process.argv[2] ?? 120);
  const levels = Array.from({ length: count }, (_, i) => i + 1);
  const results = [];
  await Promise.all(
    cpus().map(
      () =>
        new Promise((done, fail) => {
          const w = new Worker(new URL(import.meta.url), { workerData: 1 });
          const next = () => {
            const level = levels.shift();
            if (level === undefined) void w.terminate().then(done);
            else w.postMessage(level);
          };
          w.on('message', ([level, best]) => {
            results[level - 1] = best;
            next();
          });
          w.on('error', fail);
          next();
        }),
    ),
  );
  results.forEach((r, i) => {
    const p = planOf(i + 1);
    console.log(
      i + 1,
      p.twists.join('+') || 'plain',
      p.colors,
      `wanted ${p.luck}`,
      r ? `luck ${r.luck.toFixed(2)} pours ${r.pours}` : 'NONE',
    );
  });
  if (results.some((r) => !r)) process.exit(1);
  const list = results.map((r) => r.seed).join(', ');
  writeFileSync(
    'src/games/liquid/seeds.ts',
    `/** Chosen by tools/make-levels.mjs. Changing one changes that level for players. */\nexport const SEEDS: readonly number[] = [${list}];\n`,
  );
} else if (workerData) {
  parentPort.on('message', (level) => parentPort.postMessage([level, choose(level)]));
}
