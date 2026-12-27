import { Board } from '../../components/board.ts';
import { Run, type Room, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { rng } from '../../lib/rng.ts';
import { hop } from './art.ts';
import { Bot } from './bot.ts';
import type { Box } from './box.ts';
import { info } from './info.ts';
import { World, type Happening } from './rules.ts';
import { noise } from './sounds.ts';
import { View } from './view.ts';

const CARRY = 1.2;

function jumper(run: () => Run): RunGame {
  let world = new World(rng(1));
  let view: View | null = null;
  let shown = 0;
  const bot = new Bot();
  const heard: Happening[] = [];
  const screen = (): View => (view ??= new View(new Board(run().stage)));

  const sparks = (box: Box, streak: number): void => {
    const y = box.y;
    screen().puffs.spray({
      x: world.x,
      y,
      count: 7 + Math.min(streak, 8),
      color: hop.core,
      speed: 150,
      size: 3.5,
      fall: 500,
    });
  };

  const landed = (box: Box, streak: number): void => {
    screen().land(box);
    sparks(box, streak);
    noise.land(streak);
    buzz(10);
    if (box.kind === 'burn') noise.burn();
  };

  const hear = (happening: Happening): void => {
    if (happening.kind === 'land') landed(happening.box, happening.streak);
    else if (happening.kind === 'flare') {
      screen().jolt(1);
      screen().puffs.spray({
        x: world.x,
        y: happening.box.y,
        count: 26,
        color: hop.flame,
        speed: 340,
        size: 6,
        fall: 300,
      });
      noise.flare();
      buzz(40);
      run().praise(`Flare! x${happening.zone + 1} points`);
    } else if (happening.kind === 'mote') {
      noise.mote();
      buzz(16);
      const at = screen().spot(world, world.x, world.y + 30);
      run().praise(`+${happening.points}`, at.x, at.y);
    } else if (happening.kind === 'splash') {
      screen().jolt(0.8);
      screen().puffs.spray({
        x: world.x,
        y: world.y,
        count: 24,
        color: hop.coldLight,
        speed: 190,
        size: 7,
        fall: -120,
      });
      noise.splash();
    } else {
      screen().jolt(0.6);
      screen().puffs.spray({
        x: world.x,
        y: world.floor + 12,
        count: 20,
        color: hop.flame,
        speed: 220,
        size: 5,
        fall: 400,
      });
      noise.fell();
    }
  };

  return {
    info,
    firstTouchPlays: true,
    steers: true,
    lesson: {
      title: 'Ember hop',
      text: 'The ember hops by itself. Slide to steer it up the boxes. Cold drops put it out.',
    },
    touch: {
      move: (_, by) => {
        world.drag((by.x / screen().scale) * CARRY);
      },
      glide: (way) => {
        world.glide = way;
      },
    },
    begin: (random) => {
      world = new World(random);
      bot.begin(Math.floor(random() * 1e9));
      heard.length = 0;
      shown = 0;
      view?.reset();
    },
    step: (dt) => {
      world.step(dt);
      heard.push(...world.happenings);
      world.happenings.length = 0;
      if (heard.length > 8) heard.splice(0, heard.length - 8);
      if (world.score > shown) run().add(world.score - shown);
      shown = world.score;
      if (world.dead) run().end(world.dead === 'splash' ? 'Put out' : 'Fell');
    },
    draw: (dt) => {
      for (const happening of heard) hear(happening);
      heard.length = 0;
      screen().draw(world, dt);
    },
    resize: (room: Room) => {
      screen().resize(room);
    },
    bot: (skill) => {
      bot.act(world, skill);
    },
  };
}

void Run.open(jumper);
