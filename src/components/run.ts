import { buzz, hapticSwitch } from '../feel/haptics.ts';
import { setQuiet, sound } from '../feel/sound.ts';
import { Sparks } from '../feel/sparks.ts';
import { animatePresses } from '../feel/touch.ts';
import { rng, type Rng } from '../lib/rng.ts';
import { byId, readJson, writeText } from '../lib/util.ts';
import { button, setToggle, slider, toggle } from './button.ts';
import type { GameInfo } from './game.ts';
import { freeMouse, Pad, type Touch } from './pad.ts';
import { hasMouse } from '../lib/util.ts';
import { floatWord, fontsReady, onPress, press, showCard } from './page.ts';
import { dayOf, readRunSave, seedOfDay, type RunSave } from './run-save.ts';
import './frame.css';
import './run.css';

export interface Room {
  readonly width: number;
  readonly height: number;
  readonly top: number;
}

export interface RunGame {
  readonly info: GameInfo;
  readonly lesson: { readonly title: string; readonly text: string; readonly art?: string };
  readonly firstTouchPlays?: boolean;
  readonly steers?: boolean;
  readonly touch: Touch;
  readonly begin: (random: Rng, kept: unknown) => void;
  readonly step: (dt: number) => void;
  readonly draw: (dt: number) => void;
  readonly resize: (room: Room) => void;
  readonly bot: (skill: number) => void;
}

type Phase = 'ready' | 'going' | 'paused' | 'over';

export const STEP = 1 / 120;
const SLOWEST = 0.1;
const PULLS = 5;
const CARD_WAIT = 650;
const inside = window.parent !== window;

const page = ({ info, lesson, steers }: RunGame): string => `
  <main class="run">
    <div id="stage"></div>
    <div id="pad">${hapticSwitch()}</div>
    <header>
      ${button({ id: 'home', label: 'All games', icon: 'home', look: 'bare' })}
      <h1 id="score">0</h1>
      <div id="sub"></div>
      ${button({ id: 'more', label: 'Pause', icon: 'menu', look: 'bare' })}
    </header>
    <p id="msg" role="status"></p>
  </main>
  <canvas id="sparks" aria-hidden="true"></canvas>
  <div id="options" class="veil" role="dialog" aria-label="Options" hidden><div class="card" tabindex="-1">
    <h2>${info.name}</h2>
    ${toggle('daily', "Today's run")}
    ${toggle('snd', 'Sound')}
    ${steers ? slider('pull', 'Sensitivity', PULLS) : ''}
    <div class="pair">
      ${button({ id: 'restart', label: 'Restart' })}
      ${button({ id: 'help', label: 'Rules' })}
    </div>
    <div class="pair one">${button({ id: 'close', label: 'Play', look: 'main' })}</div>
  </div></div>
  <div id="learn" class="veil" role="dialog" aria-label="Rules" hidden><div class="card" tabindex="-1">
    <div id="lesson-art">${lesson.art ?? ''}</div>
    <section class="lesson"><h2>${lesson.title}</h2><p>${lesson.text}</p></section>
    ${button({ id: 'got', label: 'Got it', look: 'main' })}
  </div></div>
  <div id="end" class="veil" role="dialog" aria-label="Run finished" hidden><div class="card" tabindex="-1">
    <h2 id="cheer"></h2>
    <p id="total"></p>
    <p id="record"></p>
    ${button({ id: 'again', label: 'Play again', look: 'main' })}
  </div></div>`;

export class Run {
  readonly stage: HTMLElement;
  readonly sparks: Sparks;
  private readonly game: RunGame;
  private readonly data: RunSave;
  private phase: Phase = 'ready';
  private points = 0;
  private before = 0;
  private owed = 0;
  private last = 0;
  private card = 0;
  private testing = false;

  private constructor(game: RunGame) {
    this.game = game;
    document.documentElement.classList.toggle('inside', inside);
    document.body.innerHTML = page(game);
    this.stage = byId('stage', HTMLElement);
    this.sparks = new Sparks(byId('sparks', HTMLCanvasElement));
    this.data = readRunSave(readJson(this.key), dayOf(new Date()));
    setQuiet(this.data.quiet);
    this.connect();
  }

  static async open(make: (run: () => Run) => RunGame): Promise<Run> {
    let run: Run | null = null;
    const game = make(() => {
      if (!run) throw new Error('The run is not ready yet');
      return run;
    });
    run = new Run(game);
    await fontsReady();
    run.start();
    return run;
  }

  get score(): number {
    return this.points;
  }

  get best(): number {
    return this.before;
  }

  get over(): boolean {
    return this.phase === 'over';
  }

  add(points: number): void {
    if (this.over) return;
    this.points += points;
    byId('score', HTMLElement).textContent = String(this.points);
    if (this.before > 0 && this.points > this.before && this.points - points <= this.before) this.praise('New best!');
  }

  praise(text: string, x = innerWidth / 2, y = innerHeight * 0.3): void {
    if (!this.testing) floatWord(text, x, y);
  }

  say(text: string): void {
    byId('msg', HTMLElement).textContent = text;
  }

  keep(state: unknown): void {
    if (this.over) return;
    this.data.kept = { score: this.points, state };
    this.store();
  }

  end(title: string): void {
    if (this.over) return;
    this.phase = 'over';
    freeMouse();
    const { data, points } = this;
    const best = points > this.before;
    data.runs++;
    data.kept = null;
    data.best = Math.max(data.best, points);
    if (data.daily) data.dayBest = Math.max(data.dayBest, points);
    this.store();
    byId('cheer', HTMLElement).textContent = best ? 'New best!' : title;
    byId('total', HTMLElement).textContent = String(points);
    byId('record', HTMLElement).textContent = `${data.daily ? "Today's best" : 'Best'} ${this.record}`;
    if (this.testing) return;
    buzz(35);
    if (best) {
      sound.win();
      this.sparks.celebrate();
    } else sound.lose();
    this.card = window.setTimeout(() => {
      showCard('end', true);
    }, CARD_WAIT);
  }

  private get key(): string {
    return `arcade-${this.game.info.id}`;
  }

  private get record(): number {
    return this.data.daily ? this.data.dayBest : this.data.best;
  }

  private store(): void {
    writeText(this.key, JSON.stringify(this.data));
    if (inside) window.parent.postMessage({ arcade: 'progress', id: this.game.info.id, save: this.data }, '*');
  }

  private seed(): number {
    return this.data.daily ? seedOfDay(this.data.day) : Math.floor(Math.random() * 1e9);
  }

  private begin(seed = this.seed(), kept: unknown = null): void {
    window.clearTimeout(this.card);
    showCard(null);
    const old = kept as { readonly score?: unknown; readonly state?: unknown } | null;
    this.phase = 'ready';
    this.owed = 0;
    this.before = this.record;
    this.points = typeof old?.score === 'number' ? old.score : 0;
    byId('score', HTMLElement).textContent = String(this.points);
    byId('sub', HTMLElement).textContent = `${this.data.daily ? "Today's best" : 'Best'} ${this.before}`;
    this.say(this.game.firstTouchPlays ? '' : hasMouse() ? 'Click to start' : 'Tap to start');
    this.game.begin(rng(seed), old?.state ?? null);
  }

  private start(): void {
    const { data, game } = this;
    const measure = (): void => {
      const { clientWidth: width, clientHeight: height } = this.stage;
      if (width > 50 && height > 50)
        game.resize({ width, height, top: byId('sub', HTMLElement).getBoundingClientRect().bottom });
    };
    this.begin(this.seed(), data.kept);
    measure();
    new ResizeObserver(measure).observe(this.stage);
    if (!data.seen) showCard('learn', true);
    requestAnimationFrame((now) => {
      this.last = now;
      this.frame(now);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    Object.assign(window, {
      matchbox: {
        run: true,
        over: () => this.over,
        score: () => this.points,
        begin: (seed: number) => {
          this.begin(seed);
        },
        auto: (seconds: number, skill = 1) => this.auto(seconds, skill),
      },
    });
    document.documentElement.classList.add('ready');
  }

  private auto(seconds: number, skill: number): { score: number; seconds: number; over: boolean } {
    this.testing = true;
    if (!this.over) this.phase = 'going';
    let steps = 0;
    for (; steps < seconds / STEP && !this.over; steps++) {
      this.game.bot(skill);
      this.game.step(STEP);
    }
    this.testing = false;
    return { score: this.points, seconds: steps * STEP, over: this.over };
  }

  private pause(): void {
    if (this.phase !== 'going') return;
    this.phase = 'paused';
    this.say(hasMouse() ? 'Click to go on' : 'Tap to go on');
  }

  private readonly frame = (now: number): void => {
    const dt = Math.min(SLOWEST, (now - this.last) / 1000);
    this.last = now;
    if (this.phase === 'going') {
      this.owed += dt;
      for (; this.owed >= STEP; this.owed -= STEP) this.advance();
    }
    this.game.draw(dt);
    requestAnimationFrame(this.frame);
  };

  private advance(): void {
    if (this.phase === 'going') this.game.step(STEP);
  }

  private wake(): boolean {
    if (this.phase === 'going') return true;
    if (this.phase === 'over') return false;
    const plays = this.phase === 'ready' && this.game.firstTouchPlays === true;
    this.phase = 'going';
    this.say('');
    return plays;
  }

  private sensitivity(): void {
    const { data } = this;
    const knob = byId('pull', HTMLInputElement);
    knob.valueAsNumber = Math.round(Math.log2(data.pull) * PULLS);
    knob.addEventListener('input', () => {
      data.pull = 2 ** (knob.valueAsNumber / PULLS);
      buzz(6);
      this.store();
    });
  }

  private connect(): void {
    const { data, game } = this;
    const { touch } = game;
    const going = (): boolean => this.phase === 'going';
    new Pad(
      byId('pad', HTMLElement),
      {
        down: (at) => {
          if (this.wake()) touch.down?.(at);
        },
        move: (at, by) => {
          const { pull } = data;
          if (going()) touch.move?.(at, game.steers ? { x: by.x * pull, y: by.y * pull } : by);
        },
        hover: (at) => {
          if (going() || this.phase === 'ready') touch.hover?.(at);
        },
        up: (at) => {
          if (going()) touch.up?.(at);
        },
        swipe: (way) => {
          this.wake();
          if (going()) touch.swipe?.(way);
        },
        glide: (way) => {
          if (way && touch.glide) this.wake();
          touch.glide?.(way * data.pull);
        },
        lane: (lane, held) => {
          if (!touch.lane || (held && !this.wake())) return;
          if (going()) touch.lane(lane, held);
        },
        freed: () => {
          this.pause();
        },
        ...(touch.drop && {
          drop: () => {
            if (this.wake()) touch.drop?.();
          },
        }),
      },
      game.steers,
    );
    if (game.steers) this.sensitivity();
    animatePresses('.btn');
    onPress('home', () => {
      this.store();
      if (inside) window.parent.postMessage({ arcade: 'home' }, '*');
      else location.href = '../index.html';
    });
    onPress('more', () => {
      this.pause();
      setToggle(press('daily'), data.daily);
      setToggle(press('snd'), !data.quiet);
      showCard('options', true);
    });
    onPress('close', () => {
      showCard(null);
      if (this.over) this.begin();
    });
    onPress('restart', () => {
      this.begin();
    });
    onPress('again', () => {
      this.begin();
    });
    onPress('help', () => {
      showCard('learn', true);
    });
    onPress('got', () => {
      data.seen = true;
      this.store();
      showCard(null);
      if (this.over) this.begin();
    });
    onPress('snd', () => {
      data.quiet = !data.quiet;
      setQuiet(data.quiet);
      setToggle(press('snd'), !data.quiet);
      this.store();
    });
    onPress('daily', () => {
      data.daily = !data.daily;
      data.kept = null;
      this.store();
      this.begin();
    });
  }
}
