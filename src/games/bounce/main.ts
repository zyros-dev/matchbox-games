import { Run, STEP, type RunGame } from '../../components/run.ts';
import { rng } from '../../lib/rng.ts';
import { lessonArt } from './art.ts';
import { Bot } from './bot.ts';
import { Hud } from './hud.ts';
import { info } from './info.ts';
import { play } from './noises.ts';
import { Tower, type Happening, type Kind } from './rules.ts';
import { View } from './view.ts';

const CARRY = 0.35;
const FASTEST_CARRY = 3;
const STILL_AFTER = 80;
const NOISES = 12;
const KEY_TURN = 3.4;
const NEWS_FOR = 1.4;
const NEWS: Readonly<Partial<Record<Kind, (amount: number) => string>>> = {
  lose: (amount) => `Bounced twice. ${amount} lost`,
  boost: (amount) => `All points x${amount}`,
  ignite: (amount) => `Ignited! This fall x${amount}`,
  hot: () => 'Floor is heating. Drop!',
};

function ember(run: () => Run): RunGame {
  let tower = new Tower(rng(1));
  let view: View | null = null;
  let hud: Hud | null = null;
  let speed = 0;
  let moved = 0;
  let glide = 0;
  let news = 0;
  const bot = new Bot();
  const noises: Happening[] = [];
  const shown = (): View => (view ??= new View(run().stage));
  const chips = (): Hud => (hud ??= new Hud());

  const tell = ({ kind, amount }: Happening): void => {
    const words = NEWS[kind];
    if (words) {
      news = NEWS_FOR;
      run().say(words(amount));
    }
    if (kind === 'lose') chips().lost(amount);
    if (kind === 'bank') chips().banked(amount);
  };

  const handle = (happening: Happening): void => {
    const { kind, points } = happening;
    if (points) run().add(points);
    if (kind === 'spike') run().end('Spiked!');
    if (kind === 'burn') run().end('Burnt!');
    tell(happening);
    shown().hit(tower, happening);
    noises.push(happening);
    if (noises.length > NOISES) noises.shift();
  };

  const hush = (dt: number): void => {
    if (news <= 0) return;
    news -= dt;
    if (news <= 0) run().say('');
  };

  return {
    info,
    lesson: {
      title: 'Ember drop',
      text: 'Slide sideways to drop through gaps and miss spikes. Bounce twice on one floor and your held points are lost.',
      art: lessonArt,
    },
    firstTouchPlays: true,
    steers: true,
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
      news = 0;
      shown().reset();
      chips().reset();
    },
    step: (dt) => {
      if (glide) tower.turn(glide * KEY_TURN * dt);
      tower.step(dt);
      for (const happening of tower.happenings) handle(happening);
      tower.happenings.length = 0;
      hush(dt);
    },
    draw: (dt) => {
      for (const noise of noises) play(noise);
      noises.length = 0;
      chips().draw(tower, dt);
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
