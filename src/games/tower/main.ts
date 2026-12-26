import { Board } from '../../components/board.ts';
import { Run, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { sound, tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { rng } from '../../lib/rng.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { FOUR_SIDES_FROM, Tower, UNEVEN_FROM, type Drop } from './rules.ts';
import { TowerView } from './view.ts';

const PRAISED_STREAK = 6;
const NEWS: ReadonlyMap<number, string> = new Map([
  [FOUR_SIDES_FROM, 'All four sides!'],
  [UNEVEN_FROM, 'Watch the speed!'],
  [36, 'Up in the stars!'],
]);

function ring(streak: number): void {
  const note = 523 * 2 ** (Math.min(streak - 1, 14) / 7);
  tone({ from: note, length: 0.3, loud: 0.09 });
  tone({ from: note * 1.5, length: 0.2, loud: 0.035, wait: 0.05 });
}

function tower(run: () => Run): RunGame {
  let world = new Tower(rng(1));
  let bot = new Bot();
  let view: TowerView | null = null;

  const seen = (): TowerView => (view ??= new TowerView(new Board(run().stage)));

  const count = (drop: Drop): void => {
    if (drop.kind === 'miss') run().end('Missed');
    else run().add(1);
  };

  const cheer = (streak: number, grew: boolean): void => {
    seen().glow(world, Math.min(streak, 6));
    sound.place();
    ring(streak);
    buzz(grew ? 20 : 12);
    const { x, y } = seen().spot(world.top, world.count + 1);
    run().sparks.burst({ x, y, count: 6 + Math.min(streak, 8) * 2, colors: EMBERS, speed: 240 });
    if (grew) sound.cork(streak - 3);
    if (streak === PRAISED_STREAK) run().praise('Six in a row!', x, y - 60);
  };

  const react = (drop: Drop): void => {
    if (drop.kind === 'perfect') cheer(drop.streak, drop.grew);
    else {
      const whole = drop.kind === 'miss';
      seen().cut(drop.cut, world.count + (whole ? 1 : 0), drop.axis, drop.toward, whole);
      sound.place();
      tone({ from: 240, to: 90, length: 0.22, loud: 0.07, wait: 0.05, wave: 'triangle' });
      buzz(8);
    }
    const news = drop.kind === 'miss' ? undefined : NEWS.get(world.count);
    if (news !== undefined) run().praise(news);
  };

  const tap = (): void => {
    const drop = world.drop();
    if (!drop) return;
    react(drop);
    count(drop);
  };

  return {
    info,
    lesson: {
      title: 'Tower',
      text: 'Tap to drop the box. What hangs over is cut off. Drop it exactly to keep its size.',
    },
    touch: { down: tap },
    begin: (random) => {
      world = new Tower(random);
      bot = new Bot();
      view?.reset();
    },
    step: (dt) => {
      world.step(dt);
    },
    draw: (dt) => {
      seen().draw(dt, world);
    },
    resize: (room) => {
      seen().fit(room);
    },
    bot: (skill) => {
      if (!bot.wants(world, skill)) return;
      const drop = world.drop();
      if (drop) count(drop);
    },
  };
}

void Run.open(tower);
