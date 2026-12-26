import { Run, type Room, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { World } from './rules.ts';
import { noise } from './sounds.ts';
import { BOOSTS_FROM, GAPS_FROM, ROW, SLIDERS_FROM } from './track.ts';
import { View } from './view.ts';

const NEWS = [
  { row: GAPS_FROM - 8, text: 'Holes! Steer around them' },
  { row: BOOSTS_FROM - 6, text: 'Glowing strips: fast, double points' },
  { row: SLIDERS_FROM - 6, text: 'Some boxes slide' },
] as const;
const NEWS_ROWS = 14;
const CARRY = 1.2;
const KEYS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

function ballRun(run: () => Run): RunGame {
  const world = new World();
  const bot = new Bot();
  const heard = { nears: 0, boosts: 0, leaps: 0, dead: false };
  let view: View | null = null;
  let shown = 0;
  let said = '';

  const screen = (): View => (view ??= new View(run().stage));

  const drag = (pixels: number): void => {
    if (view) world.drag(pixels * view.perPixel * CARRY);
  };

  const listen = (): void => {
    addEventListener('keydown', (e) => {
      world.glide = KEYS[e.key] ?? world.glide;
    });
    addEventListener('keyup', (e) => {
      if (KEYS[e.key] === world.glide) world.glide = 0;
    });
    addEventListener('blur', () => {
      world.glide = 0;
    });
  };

  const say = (text: string): void => {
    if (text === said) return;
    said = text;
    run().say(text);
  };

  const news = (): string => {
    const row = world.distance / ROW;
    const fresh = NEWS.find((item) => row >= item.row && row < item.row + NEWS_ROWS);
    if (fresh) return fresh.text;
    return world.boost > 0 ? 'Double points!' : '';
  };

  const hear = (): void => {
    if (world.leaps > heard.leaps) noise.leap();
    if (world.nears > heard.nears) {
      noise.near(world.streak);
      screen().near(world);
      buzz(14);
      if (world.streak === 4) run().praise('Close shave!');
    }
    if (world.boosts > heard.boosts) {
      noise.boost();
      screen().boost(world);
      buzz(25);
    }
    heard.leaps = world.leaps;
    heard.nears = world.nears;
    heard.boosts = world.boosts;
    if (!world.dead || heard.dead) return;
    heard.dead = true;
    say('');
    screen().crash();
    if (world.dead === 'hole') noise.fall();
    else noise.crash();
  };

  listen();

  return {
    info,
    firstTouchPlays: true,
    lesson: {
      title: 'Ball run',
      text: 'Drag sideways to steer. The ball follows your finger.',
    },
    touch: {
      move: (_, by) => {
        drag(by.x);
      },
    },
    begin: (random) => {
      world.begin(random);
      bot.reset(world.track);
      heard.nears = heard.boosts = heard.leaps = shown = 0;
      heard.dead = false;
      said = '';
      view?.reset();
      run().say('Drag to start');
    },
    step: (dt) => {
      world.step(dt);
      if (world.score > shown) run().add(world.score - shown);
      shown = world.score;
      if (world.dead) run().end(world.dead === 'hole' ? 'Fell off' : 'Crashed');
    },
    draw: (dt) => {
      hear();
      if (!world.dead && world.distance > 0) say(news());
      screen().draw(world, dt);
    },
    resize: (room: Room) => {
      screen().fit(room);
    },
    bot: (skill) => {
      bot.act(world, skill);
    },
  };
}

void Run.open(ballRun);
