import { hasMouse } from '../../components/pad.ts';
import { Run, STEP, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { sound, tone } from '../../feel/sound.ts';
import { at } from '../../lib/util.ts';
import { Bot } from './bot.ts';
import { JUICE, PAINT } from './art.ts';
import { info } from './info.ts';
import { Crate, LAST, RADII, type Happening } from './rules.ts';
import { View } from './view.ts';

type Merge = Extract<Happening, { type: 'merge' }>;

const CHEERS: Readonly<Record<number, string>> = { 8: 'Coconut!', 9: 'Melon!', 10: 'Watermelon!' };

const KEY_AIM = 330;

function fruit(run: () => Run): RunGame {
  const crate = new Crate();
  const bot = new Bot();
  let view: View | null = null;
  let queued = false;
  let thud = 0;
  let worry = 0;
  let aiming = false;
  let glide = 0;

  const board = (): View => (view ??= new View(run().stage));

  const merged = ({ x, y, kind, chain, points }: Merge): void => {
    const made = Math.min(kind, LAST);
    const r = RADII[made] ?? 0;
    board().ring(x, y, made, r, `+${points}`);
    const spot = board().pageAt(x, y);
    const juice = at(JUICE, made);
    run().sparks.burst({ ...spot, count: 6 + made * 2, colors: [juice, PAINT.white], speed: 150 + made * 22, size: 8 });
    tone({ from: 240 + made * 12, to: 620 - made * 28, length: 0.08, loud: 0.14 });
    sound.note(chain - 1 + Math.floor(made / 3));
    buzz(8 + made * 2);
    if (kind > LAST) {
      run().praise('Juicy bonus!', spot.x, spot.y);
      sound.win();
      run().sparks.celebrate();
      return;
    }
    const cheer = CHEERS[kind] ?? (chain === 3 ? 'Chain!' : null);
    if (cheer !== null) run().praise(cheer, spot.x, spot.y);
  };

  const hear = (news: Happening): void => {
    if (news.type === 'merge') merged(news);
    else if (news.type === 'drop') sound.tick();
    else if (thud <= 0) {
      thud = 0.09;
      const loud = Math.min(0.09, news.speed / 9000);
      tone({ from: 210 - news.kind * 13, to: 70, length: 0.07, loud });
    }
  };

  const alarm = (dt: number): void => {
    worry -= dt;
    if (crate.danger < 0.2 || crate.lost || worry > 0) return;
    worry = 0.5 - crate.danger * 0.3;
    tone({ from: 520 + crate.danger * 380, length: 0.09, loud: 0.07, wave: 'triangle' });
    buzz(6);
  };

  const release = (): void => {
    aiming = false;
    if (crate.drop()) run().keep(crate.keep());
    else queued = true;
  };

  return {
    info,
    firstTouchPlays: true,
    lesson: {
      title: 'Fruit merge',
      text: hasMouse()
        ? 'Move to aim, click to drop. Two of the same fruit make a bigger one. Keep the pile under the line.'
        : 'Slide to aim, let go to drop. Two of the same fruit make a bigger one. Keep the pile under the line.',
    },
    touch: {
      down: ({ x }) => {
        aiming = true;
        queued = false;
        crate.point(board().worldX(x));
      },
      move: ({ x }) => {
        if (aiming) crate.point(board().worldX(x));
      },
      hover: ({ x }) => {
        crate.point(board().worldX(x));
      },
      up: ({ x }) => {
        crate.point(board().worldX(x));
        release();
      },
      glide: (way) => {
        glide = way;
      },
      drop: release,
    },
    begin: (random, kept) => {
      crate.begin(random, kept);
      bot.begin(crate.drops + 1);
      board().reset();
      queued = false;
      thud = worry = 0;
      aiming = false;
    },
    step: (dt) => {
      if (queued && crate.ready) {
        queued = false;
        if (crate.drop()) run().keep(crate.keep());
      }
      if (glide) crate.point(crate.aim + glide * KEY_AIM * dt);
      crate.step(dt);
      if (crate.gained) run().add(crate.gained);
      crate.gained = 0;
      if (crate.lost) run().end('The crate is full');
    },
    draw: (dt) => {
      thud -= dt;
      for (const news of crate.news) hear(news);
      crate.news.length = 0;
      alarm(dt);
      board().draw(crate, dt);
    },
    resize: (room) => {
      board().resize(room);
    },
    bot: (skill) => {
      if (bot.act(crate, skill, STEP)) run().keep(crate.keep());
    },
  };
}

void Run.open(fruit);
