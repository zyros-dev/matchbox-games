import { hasMouse } from '../../components/pad.ts';
import { Run, type Room, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { World } from './rules.ts';
import { noise } from './sounds.ts';
import type { Group } from './platform.ts';
import { View } from './view.ts';

const NEWS: Partial<Record<Group, string>> = {
  strip: 'Strips: faster, more points',
  lean: 'Tilted: steer against it',
  stairs: 'No rails now. Stay on!',
  holes: 'Steer around the holes',
  sliders: 'Blue boxes slide',
  bridge: 'Bridge: hold the middle',
  split: 'The thin way pays a bonus',
  corkscrew: 'The tilt keeps growing',
};
const CARRY = 1.2;
const BELOW_BALL = { tall: 0.755, wide: 0.9 } as const;

function ballRun(run: () => Run): RunGame {
  const world = new World();
  const bot = new Bot();
  const heard = { lands: 0, nears: 0, boosts: 0, bonuses: 0, air: false, dead: false };
  const told = new Map<Group, number>();
  let view: View | null = null;
  let shown = 0;
  let said = '';

  const screen = (): View => (view ??= new View(run().stage));

  const drag = (pixels: number): void => {
    if (view) world.drag(pixels * view.perPixel * CARRY);
  };

  const cheer = (text: string): void => {
    const low = innerWidth > innerHeight ? BELOW_BALL.wide : BELOW_BALL.tall;
    run().praise(text, innerWidth / 2, innerHeight * low);
  };

  const say = (text: string): void => {
    if (text === said) return;
    said = text;
    run().say(text);
  };

  const news = (): string => {
    const platform = world.course.platform(world.air ? world.at + 1 : world.at);
    if (!platform) return '';
    const { group, index } = platform;
    if (!told.has(group)) told.set(group, index);
    return told.get(group) === index ? (NEWS[group] ?? '') : '';
  };

  const hear = (): void => {
    if (world.air && !heard.air) noise.leap();
    if (world.lands > heard.lands) {
      noise.land();
      buzz(12);
    }
    heard.lands = world.lands;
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
    if (world.bonuses > heard.bonuses) cheer('Risky way!');
    heard.bonuses = world.bonuses;
    heard.air = world.air;
    heard.nears = world.nears;
    heard.boosts = world.boosts;
    if (!world.dead || heard.dead) return;
    heard.dead = true;
    say('');
    screen().crash();
    if (world.dead === 'block') noise.crash();
    else noise.fall();
  };

  return {
    info,
    firstTouchPlays: true,
    steers: true,
    lesson: {
      title: 'Ball run',
      text: 'Slide to steer, also in the air. Tilted platforms pull you down. Glowing strips make you faster.',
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
      bot.reset(world);
      heard.lands = heard.nears = heard.boosts = heard.bonuses = shown = 0;
      heard.air = heard.dead = false;
      told.clear();
      said = '';
      view?.reset();
      run().say(hasMouse() ? 'Click, then just move the mouse' : 'Drag to start');
    },
    step: (dt) => {
      world.step(dt);
      if (world.score > shown) run().add(world.score - shown);
      shown = world.score;
      if (world.dead) run().end(world.dead === 'block' ? 'Crashed' : 'Fell off');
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
