import { Run, type Room, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import type { Point, Way } from '../../components/pad.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { World } from './rules.ts';
import { noise } from './sounds.ts';
import { BOOSTS_FROM, GAPS_FROM, ROW, SLIDERS_FROM } from './track.ts';
import { View } from './view.ts';

const NEWS = [
  { row: GAPS_FROM - 8, text: 'Gaps! Swipe up to jump' },
  { row: BOOSTS_FROM - 6, text: 'Glowing strips: fast, double points' },
  { row: SLIDERS_FROM - 6, text: 'Some boxes slide' },
] as const;
const NEWS_ROWS = 14;

function ballRun(run: () => Run): RunGame {
  const world = new World();
  const bot = new Bot();
  const heard = { nears: 0, boosts: 0, jumps: 0, dead: false };
  let view: View | null = null;
  let width = 0;
  let shown = 0;
  let said = '';
  let used = true;

  const screen = (): View => (view ??= new View(run().stage));

  const steer = (by: number): void => {
    if (!world.steer(by)) return;
    noise.lane(by);
    buzz(6);
  };

  const swipe = (way: Way): void => {
    if (used) return;
    used = true;
    if (way === 'left') steer(-1);
    if (way === 'right') steer(1);
    if (way === 'up') world.jump();
  };

  const tap = ({ x }: Point): void => {
    if (used) return;
    used = true;
    if (x < width / 3) steer(-1);
    else if (x > (width * 2) / 3) steer(1);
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
    if (world.jumps > heard.jumps) noise.jump();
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
    heard.jumps = world.jumps;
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
    lesson: {
      title: 'Ball run',
      text: 'Swipe or tap the sides to change lane. Swipe up to jump. Roll as far as you can.',
    },
    touch: {
      down: () => {
        used = false;
      },
      swipe: (way) => {
        swipe(way);
      },
      up: tap,
    },
    begin: (random) => {
      world.begin(random);
      bot.reset(world.track);
      heard.nears = heard.boosts = heard.jumps = shown = 0;
      heard.dead = false;
      used = true;
      said = '';
      view?.reset();
      run().say('Swipe to start');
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
      width = room.width;
      screen().fit(room);
    },
    bot: (skill) => {
      bot.act(world, skill);
    },
  };
}

void Run.open(ballRun);
