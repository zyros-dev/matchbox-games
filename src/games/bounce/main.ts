import { Run, STEP, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { rush, sound, tone } from '../../feel/sound.ts';
import { rng } from '../../lib/rng.ts';
import { Bot } from './bot.ts';
import { info } from './info.ts';
import { lessonArt } from './art.ts';
import { FIRE_AFTER, Tower, type Happening } from './rules.ts';
import { View } from './view.ts';

const CARRY = 0.35;
const FASTEST_CARRY = 3;
const STILL_AFTER = 80;
const NOISES = 6;
const KEY_TURN = 3.4;

function play({ kind, points }: Happening): void {
  if (kind === 'pass') {
    sound.note(points);
    if (points > 1) buzz(10);
  } else if (kind === 'land') tone({ from: 230, to: 90, length: 0.09, loud: 0.13 });
  else if (kind === 'close') {
    sound.pick();
    buzz(12);
  } else if (kind === 'smash') {
    rush(0.3, 1600, 180, 0.45);
    sound.cork(5);
    buzz(30);
  } else tone({ from: 520, to: 60, length: 0.35, loud: 0.14, wave: 'sawtooth' });
}

function ember(run: () => Run): RunGame {
  let tower = new Tower(rng(1));
  let view: View | null = null;
  let speed = 0;
  let moved = 0;
  let glide = 0;
  const bot = new Bot();
  const noises: Happening[] = [];
  const shown = (): View => (view ??= new View(run().stage));

  const handle = (happening: Happening): void => {
    const { kind, points } = happening;
    if (points) run().add(points);
    if (kind === 'pass' && points === FIRE_AFTER) run().praise('On fire!');
    if (kind === 'spike') run().end('Spiked!');
    shown().hit(tower, happening);
    noises.push(happening);
    if (noises.length > NOISES) noises.shift();
  };

  return {
    info,
    lesson: {
      title: 'Ember drop',
      text: 'Drag sideways to turn the tower and drop through the gaps. Never land on spikes.',
      art: lessonArt,
    },
    firstTouchPlays: true,
    touch: {
      down: () => {
        speed = 0;
        tower.fling(0);
      },
      move: (_, by) => {
        const turn = by.x * shown().turnPerPixel;
        const now = performance.now();
        speed = turn / Math.max(0.008, (now - moved) / 1000);
        moved = now;
        tower.turn(turn);
      },
      up: () => {
        if (performance.now() - moved > STILL_AFTER) return;
        tower.fling(Math.max(-FASTEST_CARRY, Math.min(FASTEST_CARRY, speed * CARRY)));
      },
      glide: (way) => {
        glide = way;
        tower.fling(0);
      },
    },
    begin: (random) => {
      tower = new Tower(random);
      bot.begin(Math.floor(random() * 1e9));
      noises.length = 0;
      shown().reset();
    },
    step: (dt) => {
      if (glide) tower.turn(glide * KEY_TURN * dt);
      tower.step(dt);
      for (const happening of tower.happenings) handle(happening);
      tower.happenings.length = 0;
    },
    draw: (dt) => {
      for (const noise of noises) play(noise);
      noises.length = 0;
      shown().draw(tower, dt);
    },
    resize: (room) => {
      shown().resize(room);
    },
    bot: (skill) => {
      bot.act(tower, skill, STEP);
    },
  };
}

void Run.open(ember);
