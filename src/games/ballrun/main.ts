import { Run, type Room, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { World } from './rules.ts';
import { noise } from './sounds.ts';
import { ROW } from './track.ts';
import { View } from './view.ts';

const NEWS = [
  { row: 12, text: 'Steer around the holes' },
  { row: 30, text: 'Glowing strips: faster, more points' },
  { row: 50, text: 'Blue boxes slide' },
] as const;
const NEWS_ROWS = 14;
const SIGHT = 14;
const CARRY = 1.2;
const BELOW_BALL = 0.72;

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

  const cheer = (text: string): void => {
    run().praise(text, innerWidth / 2, innerHeight * BELOW_BALL);
  };

  const say = (text: string): void => {
    if (text === said) return;
    said = text;
    run().say(text);
  };

  const rampAhead = (row: number): boolean => {
    for (let index = row; index < row + SIGHT; index++)
      if ((world.track.row(index)?.ramp ?? null) !== null) return true;
    return false;
  };

  const news = (): string => {
    const row = Math.floor(world.distance / ROW);
    if (!world.leaps && rampAhead(row)) return 'Full gap: take the ramp';
    return NEWS.find((item) => row >= item.row && row < item.row + NEWS_ROWS)?.text ?? '';
  };

  const hear = (): void => {
    if (world.leaps > heard.leaps) noise.leap();
    if (world.nears > heard.nears) {
      noise.near(world.streak);
      screen().near(world);
      buzz(14);
      if (world.streak === 4) cheer('Close shave!');
    }
    if (world.boosts > heard.boosts) {
      noise.boost();
      screen().boost(world);
      buzz(40);
      cheer(`x${world.boosts + 1} points!`);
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

  return {
    info,
    firstTouchPlays: true,
    steers: true,
    lesson: {
      title: 'Ball run',
      text: 'Drag sideways to steer. Each glowing strip makes you faster, and every metre worth more.',
    },
    touch: {
      move: (_, by) => {
        drag(by.x);
      },
      glide: (way) => {
        world.glide = way;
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
