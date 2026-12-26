import type { Point } from '../../components/pad.ts';
import { Run, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { sound } from '../../feel/sound.ts';
import { rng } from '../../lib/rng.ts';
import { Bot } from './bot.ts';
import { extraFingers } from './fingers.ts';
import { icon, info } from './info.ts';
import { piano } from './piano.ts';
import { World, type Hit } from './rules.ts';
import { View } from './view.ts';

const MAIN = -1;
const KEY_FINGER = -10;
const PAUSED_AFTER = 0.15;

function tiles(run: () => Run): RunGame {
  let world = new World(rng(1));
  let bot = new Bot(world);
  let view: View | null = null;
  let still = PAUSED_AFTER;
  let listening = false;

  const seen = (): View => (view ??= new View(run().stage));

  const crashed = (): void => {
    const { crash } = world;
    if (crash) run().end(crash.kind === 'missed' ? 'One got away' : 'Wrong note');
  };

  const scored = ({ tile, points }: Hit): void => {
    run().add(points);
    if (tile.title !== null) seen().announce(tile.title);
  };

  const celebrate = ({ tile, late }: Hit): void => {
    seen().spark(tile.lane, world.bottom(tile) - tile.length / 2, run().sparks, late || tile.closes);
  };

  const tap = (at: Point, finger: number): void => {
    if (run().over) return;
    const spot = seen().spot(at.x, at.y);
    if (!spot) return;
    played(spot.lane, world.tap(spot.lane, spot.y, finger));
  };

  const played = (lane: number, hit: Hit | null): void => {
    seen().press(lane);
    if (!hit) {
      crashed();
      return;
    }
    piano(hit.tile.freq);
    if (hit.tile.closes) sound.cork(5);
    else if (hit.late) sound.pick();
    buzz(hit.late ? 20 : 8);
    scored(hit);
    celebrate(hit);
  };

  const listen = (): void => {
    const pad = document.getElementById('pad');
    if (listening || !pad) return;
    listening = true;
    extraFingers(pad, {
      down: (at, finger) => {
        if (still < PAUSED_AFTER || !world.started) tap(at, finger);
      },
      up: (finger) => {
        world.lift(finger);
      },
    });
  };

  return {
    info,
    lesson: {
      title: 'Play the tune',
      text: 'Tap each tile before it leaves, lowest first. Never tap an empty place.',
      art: `<svg viewBox="0 0 100 90" width="120" aria-hidden="true">${icon()}</svg>`,
    },
    firstTouchPlays: true,
    touch: {
      down: (at) => {
        tap(at, MAIN);
      },
      up: () => {
        world.lift(MAIN);
      },
      lane: (lane, held) => {
        const finger = KEY_FINGER - lane;
        if (held) played(lane, world.strike(lane, finger));
        else world.lift(finger);
      },
    },
    begin: (random) => {
      world = new World(random);
      bot = new Bot(world);
      view?.reset();
      run().say('Tap the lowest tile');
    },
    step: (dt) => {
      still = 0;
      const points = world.step(dt);
      if (points) run().add(points);
      crashed();
    },
    draw: (dt) => {
      still += dt;
      seen().draw(world, dt);
    },
    resize: (room) => {
      seen().resize(room);
      listen();
    },
    bot: (skill) => {
      const hit = bot.play(world, skill);
      if (hit) scored(hit);
      else crashed();
    },
  };
}

void Run.open(tiles);
