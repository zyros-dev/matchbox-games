import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, BLUE, DARK, GREEN, RED, TEAL, VIOLET, flat, line, shape } from '../../components/label.ts';

export const info: GameInfo = { id: 'liquid', name: 'Liquid sort', sleeve: SLEEVE.red };

function flask(x: number, colors: readonly string[]): string {
  const high = 52 / 4;
  const layers = colors
    .map((c, i) => {
      const y = 74 - (i + 1) * high;
      const foot = i === 0 ? `V68q0 6-6 6h-8q-6 0-6-6z` : `v${high + 1}h-20z`;
      return shape(`M${x + 2} ${y}h20${foot}`, c) + flat(x + 2, y, 20, 1.6, 'rgba(255,255,255,.35)', 0);
    })
    .join('');
  return (
    shape(`M${x + 7} 11v7q0 4-4 6-3 2-3 7v37q0 8 8 8h8q8 0 8-8V31q0-5-3-7-4-2-4-6v-7z`, 'rgba(255,255,255,.75)') +
    layers +
    line(`M${x + 7} 11v7q0 4-4 6-3 2-3 7v37q0 8 8 8h8q8 0 8-8V31q0-5-3-7-4-2-4-6v-7`, DARK, 2.6) +
    flat(x + 4, 8, 16, 5, DARK, 2.5) +
    line(`M${x + 5.5} 34v26`, 'rgba(255,255,255,.7)', 2.6)
  );
}

export const icon = (): string =>
  flask(9, [BLUE, RED, AMBER]) + flask(38, [TEAL, TEAL, VIOLET, RED]) + flask(67, [AMBER, GREEN]);
