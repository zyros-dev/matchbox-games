/**
 * The page around a game: match progress, level title, tools, options, level picker, rule cards, win and lose cards,
 * and saving. A game only fills the stage. Saves keep the format of the first version: see wiki/concepts/saves.md.
 */
import { time } from '../theme.ts';
import { at, byId, calmMotion, isRecord, readJson, writeText } from '../lib/util.ts';
import { button, setToggle, toggle } from './button.ts';
import { setQuiet, sound } from '../feel/sound.ts';
import { buzz } from '../feel/haptics.ts';
import type { Icon } from './icons.ts';
import { matchProgress, setMatch } from './match-progress.ts';
import { Sparks } from '../feel/sparks.ts';
import { animatePresses } from '../feel/touch.ts';
import './frame.css';

export interface Lesson {
  /** Remembered in the save, so never rename it. */
  readonly id: string;
  readonly title: string;
  /** One or two short sentences. */
  readonly text: string;
  /** An <svg> that shows the rule. */
  readonly art?: string;
  /** The first level that needs it. */
  readonly from: number;
}

export interface Tool {
  readonly id: string;
  readonly label: string;
  readonly icon: Icon;
  /** Amber. One tool at most, normally the hint. */
  readonly main?: boolean;
  readonly act: () => void;
}

export interface Option {
  readonly id: string;
  readonly label: string;
  /** Also called once before the first `start`, so it must not need a level. */
  readonly change: (on: boolean) => void;
}

export interface Rules {
  /** The save key is `arcade-<id>`. */
  readonly id: string;
  readonly title: string;
  readonly levels: number;
  readonly lessons: readonly Lesson[];
  /** At most three. Options is the fourth button. Restart is in the options. */
  readonly tools: readonly Tool[];
  /** Extra switches in the options. */
  readonly options?: readonly Option[];
  /** Draw a level. `state` is what was last passed to `save`, possibly by an older version, or null. */
  readonly start: (level: number, state: unknown) => void;
  /** The stage changed size. Lay out again without losing the game. */
  readonly resize: () => void;
  /** Play the current level to a win from where it stands, through the functions a tap calls. For tests. */
  readonly solve: () => void | Promise<void>;
}

interface Save {
  level: number;
  max: number;
  won: number[];
  state: unknown;
  snd: boolean;
  seen: boolean;
  quiet: boolean;
  met: string[];
  opts: Record<string, boolean>;
  [older: string]: unknown;
}

const WIN = ['Solved!', 'Lovely!', 'Well done!', 'Bright!', 'Perfect!'] as const;
const inside = window.parent !== window;

const isLevel = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1;

export function readSave(v: unknown, levels: number): Save {
  const old = isRecord(v) ? v : {};
  const level = Math.min(isLevel(old['level']) ? old['level'] : 1, levels);
  const max = Math.min(Math.max(isLevel(old['max']) ? old['max'] : 1, level), levels);
  const won = Array.isArray(old['won']) ? old['won'].filter(isLevel) : [];
  const met = Array.isArray(old['met']) ? old['met'].filter((m) => typeof m === 'string') : [];
  const opts = isRecord(old['opts'])
    ? Object.fromEntries(Object.entries(old['opts']).map(([k, on]) => [k, on === true]))
    : {};
  const quiet = old['quiet'] === true;
  return {
    ...old,
    level,
    max,
    won,
    state: old['state'] ?? null,
    snd: !quiet,
    seen: old['seen'] === true,
    quiet,
    met,
    opts,
  };
}

function page(rules: Rules): string {
  const tools = rules.tools.map((t) =>
    button({ id: `t-${t.id}`, label: t.label, icon: t.icon, look: t.main ? 'main' : 'plain' }),
  );
  return `
  <main>
    <header>
      ${button({ id: 'home', label: 'All games', icon: 'home', look: 'bare' })}
      ${matchProgress('match')}
      <h1 id="lvl"></h1>
      <div id="sub"></div>
    </header>
    <div id="stage"></div>
    <p id="msg" role="status"></p>
    <footer>${tools.join('')}${button({ id: 'more', label: 'Options', icon: 'menu' })}</footer>
  </main>
  <canvas id="sparks" aria-hidden="true"></canvas>
  <div id="options" class="veil" role="dialog" aria-label="Options" hidden><div class="card" tabindex="-1">
    <h2>${rules.title}</h2>
    <div class="levels">
      ${button({ id: 'prev', label: 'Previous level', icon: 'back' })}
      <button id="pick" type="button" aria-label="Choose a level"></button>
      ${button({ id: 'fwd', label: 'Next level', icon: 'next' })}
    </div>
    ${toggle('snd', 'Sound')}
    ${(rules.options ?? []).map((o) => toggle(`o-${o.id}`, o.label)).join('')}
    <div class="pair">
      ${button({ id: 'restart', label: 'Restart' })}
      ${button({ id: 'help', label: 'Rules' })}
    </div>
    <div class="pair one">${button({ id: 'close', label: 'Play', look: 'main' })}</div>
  </div></div>
  <div id="levels" class="veil" role="dialog" aria-label="Levels" hidden><div class="card" tabindex="-1">
    <h2>Levels</h2>
    <div id="grid"></div>
    ${button({ id: 'back', label: 'Back', look: 'main' })}
    ${button({ id: 'skip', label: 'Skip this level' })}
  </div></div>
  <div id="learn" class="veil" role="dialog" aria-label="Rules" hidden><div class="card" tabindex="-1">
    <div id="lesson-art"></div>
    <section class="lesson"><h2 id="rule"></h2><p id="about"></p></section>
    ${button({ id: 'got', label: 'Got it', look: 'main' })}
  </div></div>
  <div id="win" class="veil" role="dialog" aria-label="Level finished" hidden><div class="card" tabindex="-1">
    <h2 id="cheer"></h2>
    <p id="moves"></p>
    ${button({ id: 'next', label: 'Next level', look: 'main' })}
  </div></div>
  <div id="lose" class="veil" role="dialog" aria-label="Try again" hidden><div class="card" tabindex="-1">
    <section class="lesson"><h2 id="lost"></h2><p id="reason"></p></section>
    ${button({ id: 'again', label: 'Try again', look: 'main' })}
  </div></div>`;
}

const press = (id: string): HTMLButtonElement => byId(id, HTMLButtonElement);

export class Frame {
  readonly stage: HTMLElement;
  readonly sparks: Sparks;
  private readonly rules: Rules;
  private readonly data: Save;
  private done = false;
  private card = 0;
  private lessons: readonly Lesson[] = [];

  private constructor(rules: Rules) {
    this.rules = rules;
    document.documentElement.classList.toggle('inside', inside);
    document.body.innerHTML = page(rules);
    this.stage = byId('stage', HTMLElement);
    this.sparks = new Sparks(byId('sparks', HTMLCanvasElement));
    this.data = readSave(readJson(`arcade-${rules.id}`), rules.levels);
    setQuiet(this.data.quiet);
    this.connect();
  }

  /**
   * Build the page and open the saved level. `make` gets the frame and returns the game. It must not draw anything:
   * drawing starts with the first `start`.
   */
  static async open(make: (frame: () => Frame) => Rules): Promise<Frame> {
    let frame: Frame | null = null;
    const rules = make(() => {
      if (!frame) throw new Error('The frame is not ready yet');
      return frame;
    });
    frame = new Frame(rules);
    await Promise.race([
      Promise.all([document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
    frame.begin();
    return frame;
  }

  get level(): number {
    return this.data.level;
  }

  /** True from the win or loss until the next start. Ignore input meanwhile. */
  get over(): boolean {
    return this.done;
  }

  option(id: string): boolean {
    return this.data.opts[id] === true;
  }

  /** Remember the position. Call it after every move, before the animation. */
  save(state: unknown): void {
    if (this.done) return;
    this.data.state = state;
    this.store();
  }

  /** One short line under the stage. */
  say(text: string): void {
    byId('msg', HTMLElement).textContent = text;
  }

  /** A small line under the level title, for things like moves left. */
  sub(text: string): void {
    byId('sub', HTMLElement).textContent = text;
  }

  tool(id: string): HTMLButtonElement {
    return press(`t-${id}`);
  }

  /** How much of the level is finished, from 0 to 1. The flame moves along and flares. */
  progress(part: number): void {
    setMatch(byId('match', HTMLElement), 0.04 + 0.96 * Math.min(1, Math.max(0, part)));
  }

  /** A word of praise over a piece. Use it for real steps forward, not for every tap. */
  praise(over: Element, text: string): void {
    if (calmMotion()) return;
    const box = over.getBoundingClientRect();
    const word = document.createElement('span');
    word.className = 'word';
    word.textContent = text;
    word.style.left = `${Math.min(Math.max(box.x + box.width / 2, 70), innerWidth - 70)}px`;
    word.style.top = `${Math.max(box.y - 34, 8)}px`;
    word.addEventListener('animationend', () => {
      word.remove();
    });
    document.body.append(word);
  }

  win(text = ''): void {
    if (this.done) return;
    const { data, rules } = this;
    this.done = true;
    if (!data.won.includes(data.level)) data.won.push(data.level);
    data.max = Math.min(rules.levels, Math.max(data.max, data.level + 1));
    data.state = null;
    this.store();
    this.progress(1);
    const last = data.level >= rules.levels;
    byId('cheer', HTMLElement).textContent = at(WIN, data.level % WIN.length);
    byId('moves', HTMLElement).textContent = last ? 'That was the last level.' : text;
    press('next').firstChild?.replaceWith(last ? 'Choose a level' : 'Next level');
    sound.win();
    buzz(40);
    this.sparks.celebrate();
    this.reveal('win', time.winCard);
  }

  lose(title: string, reason: string): void {
    if (this.done) return;
    this.done = true;
    this.data.state = null;
    this.store();
    byId('lost', HTMLElement).textContent = title;
    byId('reason', HTMLElement).textContent = reason;
    sound.lose();
    this.reveal('lose', 600);
  }

  private reveal(id: string, wait: number): void {
    this.card = window.setTimeout(
      () => {
        this.show(id, true);
      },
      calmMotion() ? 0 : wait,
    );
  }

  /** Show one card, or none. */
  private show(id: string | null, focus = false): void {
    for (const veil of document.querySelectorAll<HTMLElement>('.veil')) veil.hidden = veil.id !== id;
    // The card takes the focus, so no button wears a ring that nobody asked for.
    if (id !== null && focus) document.querySelector<HTMLElement>(`#${id} .card`)?.focus({ preventScroll: true });
  }

  private store(): void {
    writeText(`arcade-${this.rules.id}`, JSON.stringify(this.data));
    if (inside) window.parent.postMessage({ arcade: 'progress', id: this.rules.id, save: this.data }, '*');
  }

  private go(level: number, state: unknown = null): void {
    window.clearTimeout(this.card);
    this.done = false;
    this.show(null);
    this.data.level = level;
    this.data.state = state;
    byId('lvl', HTMLElement).textContent = press('pick').textContent = `Level ${level}`;
    this.say('');
    this.sub('');
    this.progress(0);
    this.rules.start(level, state);
    this.store();
    this.words();
    this.teach(this.rules.lessons.filter((l) => l.from <= level && !this.data.met.includes(l.id)));
  }

  private begin(): void {
    const { data, rules } = this;
    // Players from before this version know the rules up to their level.
    if (data.seen && !data.met.length) data.met = rules.lessons.filter((l) => l.from <= data.max).map((l) => l.id);
    for (const o of rules.options ?? []) o.change(this.option(o.id));
    try {
      this.go(data.level, data.state);
    } catch (error) {
      console.warn('saved game dropped', error);
      this.go(data.level);
    }
    new ResizeObserver(() => {
      // The stage shrinks to nothing while a game closes.
      if (this.stage.clientWidth > 50 && this.stage.clientHeight > 50) rules.resize();
    }).observe(this.stage);
    Object.assign(window, {
      matchbox: {
        levels: rules.levels,
        level: () => data.level,
        over: () => this.done,
        solve: () => rules.solve(),
        go: (level: number, state: unknown = null) => {
          data.max = Math.max(data.max, level);
          data.met = rules.lessons.map((l) => l.id);
          this.go(level, state);
        },
      },
    });
    document.documentElement.classList.add('ready');
  }

  /** Show rule cards one after another. */
  private teach(lessons: readonly Lesson[]): void {
    this.lessons = lessons;
    const [first] = lessons;
    if (!first) {
      this.show(null);
      return;
    }
    byId('lesson-art', HTMLElement).innerHTML = first.art ?? '';
    byId('rule', HTMLElement).textContent = first.title;
    byId('about', HTMLElement).textContent = first.text;
    this.show('learn', true);
  }

  private words(): void {
    const { data, rules } = this;
    press('prev').disabled = data.level < 2;
    press('fwd').disabled = data.level >= data.max;
    press('skip').hidden = data.max >= rules.levels;
    setToggle(press('snd'), !data.quiet);
    for (const o of rules.options ?? []) setToggle(press(`o-${o.id}`), this.option(o.id));
  }

  private grid(): void {
    const { data, rules } = this;
    byId('grid', HTMLElement).innerHTML = Array.from({ length: rules.levels }, (_, i) => {
      const n = i + 1;
      const won = data.won.includes(n) ? ' won' : '';
      const here = n === data.level ? ' aria-current="true"' : '';
      return `<button type="button" class="btn${won}" data-n="${n}"${n > data.max ? ' disabled' : ''}${here}>${n}</button>`;
    }).join('');
    this.show('levels', true);
    document.querySelector('#grid [aria-current]')?.scrollIntoView({ block: 'center' });
  }

  private connect(): void {
    const { data, rules } = this;
    const on = (id: string, act: () => void): void => {
      press(id).addEventListener('click', () => {
        sound.tick();
        buzz(6);
        act();
      });
    };
    const close = (): void => {
      this.show(null);
    };
    animatePresses('.btn');
    on('home', () => {
      this.store();
      if (inside) window.parent.postMessage({ arcade: 'home' }, '*');
      else location.href = '../index.html';
    });
    for (const t of rules.tools)
      on(`t-${t.id}`, () => {
        if (!this.done) t.act();
      });
    on('more', () => {
      this.words();
      this.show('options', true);
    });
    on('close', close);
    on('prev', () => {
      this.go(data.level - 1);
      this.show('options');
    });
    on('fwd', () => {
      this.go(data.level + 1);
      this.show('options');
    });
    on('restart', () => {
      this.go(data.level);
    });
    on('help', () => {
      this.teach(rules.lessons.filter((l) => l.from <= data.level));
    });
    on('pick', () => {
      this.grid();
    });
    on('back', close);
    on('skip', () => {
      data.max = Math.min(rules.levels, data.max + 1);
      this.go(data.max);
    });
    byId('grid', HTMLElement).addEventListener('click', (e) => {
      const n = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-n]')?.dataset['n'] : undefined;
      if (n !== undefined) this.go(Number(n));
    });
    on('got', () => {
      const [first, ...rest] = this.lessons;
      if (first && !data.met.includes(first.id)) data.met.push(first.id);
      data.seen = true;
      this.store();
      this.teach(rest);
    });
    on('next', () => {
      if (data.level >= rules.levels) this.grid();
      else this.go(data.level + 1);
    });
    on('again', () => {
      this.go(data.level);
    });
    on('snd', () => {
      data.quiet = !data.quiet;
      data.snd = !data.quiet;
      setQuiet(data.quiet);
      this.store();
      this.words();
    });
    for (const o of rules.options ?? [])
      on(`o-${o.id}`, () => {
        data.opts[o.id] = !this.option(o.id);
        this.store();
        this.words();
        o.change(this.option(o.id));
      });
    for (const id of ['options', 'levels'])
      byId(id, HTMLElement).addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.id === id) close();
      });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.querySelector('#options:not([hidden]), #levels:not([hidden])')) close();
    });
  }
}
