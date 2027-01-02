import type { Game } from '../../components/game.ts';
import * as ants from '../../games/ants/info.ts';
import * as arrows from '../../games/arrows/info.ts';
import * as ballrun from '../../games/ballrun/info.ts';
import * as blockfill from '../../games/blockfill/info.ts';
import * as bookshelf from '../../games/bookshelf/info.ts';
import * as bounce from '../../games/bounce/info.ts';
import * as busgo from '../../games/busgo/info.ts';
import * as jumper from '../../games/jumper/info.ts';
import * as colorconnect from '../../games/colorconnect/info.ts';
import * as dungeon from '../../games/dungeon/info.ts';
import * as fruit from '../../games/fruit/info.ts';
import * as island from '../../games/island/info.ts';
import * as knots from '../../games/knots/info.ts';
import * as lettergarden from '../../games/lettergarden/info.ts';
import * as lightbeam from '../../games/lightbeam/info.ts';
import * as liquid from '../../games/liquid/info.ts';
import * as mazepaint from '../../games/mazepaint/info.ts';
import * as nonogram from '../../games/nonogram/info.ts';
import * as numbermerge from '../../games/numbermerge/info.ts';
import * as parking from '../../games/parking/info.ts';
import * as seating from '../../games/seating/info.ts';
import * as snake from '../../games/snake/info.ts';
import * as suitcase from '../../games/suitcase/info.ts';
import * as terrarium from '../../games/terrarium/info.ts';
import * as tiles from '../../games/tiles/info.ts';
import * as tower from '../../games/tower/info.ts';
import * as trainyard from '../../games/trainyard/info.ts';
import * as wordladder from '../../games/wordladder/info.ts';

interface Shelf {
  readonly title: string;
  readonly games: readonly Game[];
}

export const SHELVES: readonly Shelf[] = [
  {
    title: 'Sorting and logic',
    games: [liquid, bookshelf, parking, busgo, knots, trainyard, lightbeam, arrows, mazepaint, blockfill, fruit],
  },
  { title: 'Clues and placing', games: [suitcase, terrarium, seating, nonogram, colorconnect] },
  { title: 'Words and numbers', games: [wordladder, lettergarden, numbermerge] },
  { title: 'Strategy', games: [dungeon, island, ants] },
  { title: 'Quick games', games: [tower, ballrun, bounce, jumper, snake, tiles] },
];

export const ALL: readonly Game[] = SHELVES.flatMap((s) => s.games);
