import { SLEEVE, type GameInfo } from '../../components/game.ts';
import { AMBER, VIOLET, ball, line } from '../../components/label.ts';
import { mix } from '../../lib/util.ts';

export const info: GameInfo = { id: 'knots', name: 'Knots', sleeve: SLEEVE.blue };

export const icon = (): string =>
  line('M14 70C46 74 84 62 74 36S32 12 28 36s24 38 56 36', mix(VIOLET, '#2a0030', 0.3), 15) +
  line('M14 68C46 72 84 60 74 34S32 10 28 34s24 38 56 36', VIOLET, 13) +
  line('M27 41c1-8 5-14 12-17M55 20c8 2 14 7 16 14', 'rgba(255,255,255,.5)', 3) +
  line('M36 56c6 6 14 11 24 13', mix(VIOLET, '#2a0030', 0.3), 15) +
  line('M35 53c6 7 15 12 27 14', VIOLET, 13) +
  ball(12, 68, 8, AMBER) +
  ball(88, 70, 8, AMBER);
