import { Board } from '../../components/board.ts';
import { hasMouse } from '../../lib/util.ts';
import { Run, type Room, type RunGame } from '../../components/run.ts';
import { rng } from '../../lib/rng.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { react } from './reactions.ts';
import { World, type Happening } from './rules.ts';
import { View } from './view.ts';

const CARRY = { finger: 1.2, mouse: 0.9 } as const;
const HEARD = 8;

function jumper(run: () => Run): RunGame {
  let world = new World(rng(1));
  let view: View | null = null;
  let shown = 0;
  const bot = new Bot();
  const heard: Happening[] = [];
  const screen = (): View => (view ??= new View(new Board(run().stage)));

  return {
    info,
    firstTouchPlays: true,
    steers: true,
    lesson: {
      title: 'Ember hop',
      text: 'Slide to steer. Boxes wear out, so keep climbing. Grab what floats and dodge the cold drops.',
    },
    touch: {
      move: (_, by) => {
        world.drag((by.x / screen().scale) * (hasMouse() ? CARRY.mouse : CARRY.finger));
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
      if (heard.length > HEARD) heard.splice(0, heard.length - HEARD);
      if (world.score > shown) run().add(world.score - shown);
      shown = world.score;
      if (world.dead) run().end(world.dead === 'splash' ? 'Put out' : 'Fell');
    },
    draw: (dt) => {
      for (const happening of heard) react(screen(), world, happening);
      heard.length = 0;
      screen().draw(world, dt, run().best);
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
