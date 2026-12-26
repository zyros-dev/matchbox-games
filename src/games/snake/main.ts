import type { Way } from '../../components/pad.ts';
import { Run, type RunGame } from '../../components/run.ts';
import { buzz } from '../../feel/haptics.ts';
import { rush, sound, tone } from '../../feel/sound.ts';
import { EMBERS } from '../../feel/sparks.ts';
import { rng } from '../../lib/rng.ts';
import { Bot } from './bot.ts';
import { icon, info } from './info.ts';
import { World, type News } from './rules.ts';
import { View } from './view.ts';

const NEWS = { gold: 'A golden match. Be quick!', stones: 'Stones are growing.', holes: 'Two holes, one tunnel.' };
const SAY_TIME = 2.6;

function snake(run: () => Run): RunGame {
  let view: View | null = null;
  let world = new World(rng(1));
  let bot = new Bot();
  let saying = 0;

  const screen = (): View => (view ??= new View(run().stage));

  const sparks = (at: number, count: number, colors: readonly string[], speed: number): void => {
    const { x, y } = screen().spot(at);
    run().sparks.burst({ x, y, count, colors, speed, life: 0.6, size: 7 });
  };

  const eat = (news: Extract<News, { kind: 'eat' | 'gold' }>): void => {
    const { at, points, streak, kind } = news;
    run().add(points);
    screen().swallow();
    tone({ from: 240, to: 90, length: 0.08, loud: 0.14, wave: 'triangle' });
    if (kind === 'gold') {
      sound.cork(streak);
      buzz(20);
      screen().say(`+${points}`, at);
      sparks(at, 22, EMBERS, 300);
      return;
    }
    sound.note(streak);
    buzz(10);
    sparks(at, 9 + Math.min(streak, 6), ['#f0453f', ...EMBERS], 190);
    if (streak === 4) run().praise('On fire!');
  };

  const react = (news: News): void => {
    if (news.kind === 'eat' || news.kind === 'gold') eat(news);
    else if (news.kind === 'new') {
      run().say(NEWS[news.what]);
      saying = SAY_TIME;
    } else if (news.kind === 'stone') {
      screen().grew(news.at);
      sound.place();
      sparks(news.at, 8, ['#b59db0', '#8b7189'], 120);
    } else if (news.kind === 'saved') {
      screen().say('Close!', world.head);
      tone({ from: 660, to: 1320, length: 0.16, loud: 0.09 });
      buzz(18);
      sparks(world.head, 14, EMBERS, 240);
    } else if (news.kind === 'tunnel') rush(0.22, 300, 1200, 0.2);
    else {
      rush(0.5, 1600, 200, 0.3);
      sparks(world.head, 30, EMBERS, 320);
      run().end('Snuffed out');
    }
  };

  const steer = (way: Way): void => {
    if (!world.turn(screen().worldWay(way))) return;
    tone({ from: 520, to: 380, length: 0.05, loud: 0.05, wave: 'triangle' });
  };

  return {
    info,
    lesson: {
      title: 'Snake',
      text: 'Swipe to steer the burning fuse. Eat the match heads. Do not hit the walls or yourself.',
      art: `<svg viewBox="0 0 100 80" width="150" height="120" aria-hidden="true">${icon()}</svg>`,
    },
    touch: { swipe: steer },
    begin: (random) => {
      world = new World(random);
      bot = new Bot();
      saying = 0;
      screen().reset();
    },
    step: (dt) => {
      world.step(dt);
      if (saying > 0 && (saying -= dt) <= 0) run().say('');
      if (!world.news.length) return;
      const news = world.news;
      world.news = [];
      news.forEach(react);
    },
    draw: (dt) => {
      screen().draw(world, dt);
    },
    resize: (room) => {
      screen().fit(room);
    },
    bot: (skill) => {
      bot.play(world, skill);
    },
  };
}

void Run.open(snake);
