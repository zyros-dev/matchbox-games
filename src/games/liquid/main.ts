/** Liquid sort: connects the rules, the save and the picture. */
import { button, setToggle, toggle } from '../../components/button.ts';
import { buzz, setQuiet, sound } from '../../components/feedback.ts';
import { matchProgress, setMatch } from '../../components/match-progress.ts';
import { animatePresses, hapticSwitch } from '../../components/touch.ts';
import { LIQUIDS, time } from '../../theme.ts';
import { at, byId, calmMotion, readJson, writeText } from '../../util.ts';
import { amount, isDone, isStuck, isWon, pour, run, solve, uncover, type Move } from './rules.ts';
import { fresh, KEY, parse, type Save } from './save.ts';
import { Stage } from './stage.ts';
import './liquid.css';

const PRAISE = ['Nice', 'Smooth', 'Sweet', 'Lovely', 'Clean', 'On fire'] as const;
const WIN = ['Sorted!', 'Lovely!', 'Well poured!', 'Bright!', 'Perfect!'] as const;

const inside = window.parent !== window;
document.documentElement.classList.toggle('inside', inside);

document.body.innerHTML = `
  <main>
    <header>
      ${button({ id: 'home', label: 'All games', icon: 'home', look: 'ghost' })}
      ${matchProgress('match')}
      <h1 id="lvl"></h1>
    </header>
    <div id="board"><div id="shelves"></div><div id="tubes"></div></div>
    <p id="msg" role="status"></p>
    <footer>
      ${button({ id: 'undo', label: 'Undo', icon: 'undo' })}
      ${button({ id: 'hint', label: 'Hint', icon: 'hint', look: 'main' })}
      ${button({ id: 'add', label: 'Add an empty bottle', icon: 'plus' })}
      ${button({ id: 'more', label: 'Options', icon: 'menu' })}
    </footer>
  </main>
  <canvas id="sky" aria-hidden="true"></canvas>
  <div id="options" class="veil" role="dialog" aria-label="Options" hidden>
    <div class="card">
      <h2>Options</h2>
      <div class="levels">
        ${button({ id: 'prev', label: 'Previous level', icon: 'back' })}
        <span id="which"></span>
        ${button({ id: 'fwd', label: 'Next level', icon: 'next' })}
      </div>
      ${toggle('snd', 'Sound')}
      ${toggle('sym', 'Shapes on colors')}
      <div class="pair">
        ${button({ id: 'restart', label: 'Restart' })}
        ${button({ id: 'close', label: 'Play', look: 'main' })}
      </div>
    </div>
  </div>
  <div id="win" class="veil" role="dialog" aria-label="Level finished" hidden>
    <div class="card">
      <h2 id="cheer"></h2>
      <p id="moves"></p>
      ${button({ id: 'next', label: 'Next level', look: 'main' })}
    </div>
  </div>`;

const press = (id: string): HTMLButtonElement => byId(id, HTMLButtonElement);
const ui = {
  level: byId('lvl', HTMLElement),
  which: byId('which', HTMLElement),
  message: byId('msg', HTMLElement),
  match: byId('match', HTMLElement),
  tubes: byId('tubes', HTMLElement),
  shelves: byId('shelves', HTMLElement),
  options: byId('options', HTMLElement),
  win: byId('win', HTMLElement),
  cheer: byId('cheer', HTMLElement),
  moves: byId('moves', HTMLElement),
  undo: press('undo'),
  add: press('add'),
  prev: press('prev'),
  fwd: press('fwd'),
  snd: press('snd'),
  sym: press('sym'),
};

class Game {
  private save: Save;
  private picked: number | null = null;
  private plan: readonly Move[] | null = null;
  private tip: Move | null = null;
  private tubes: HTMLButtonElement[] = [];
  private winTimer = 0;
  private readonly stage: Stage;

  constructor(stage: Stage) {
    this.stage = stage;
    this.save = parse(readJson(KEY));
    this.begin(this.save, false);
  }

  private store(): void {
    writeText(KEY, JSON.stringify(this.save));
    if (inside) window.parent.postMessage({ arcade: 'progress', id: 'liquid', save: this.save }, '*');
  }

  private begin(save: Save, arrive = true): void {
    this.stage.hurry();
    window.clearTimeout(this.winTimer);
    this.save = save;
    this.picked = null;
    this.plan = this.tip = null;
    this.say(save.level === 1 && !save.hist.length ? 'Tap a bottle, then tap where to pour it.' : '');
    setQuiet(save.quiet);
    this.stage.pick(null);
    this.show();
    this.layout();
    if (arrive) this.stage.arrive();
    ui.win.hidden = !isWon(save.T);
    this.words();
    this.store();
  }

  goTo(level: number): void {
    const { sym, quiet, max } = this.save;
    this.begin({ ...fresh(level, max), sym, quiet, snd: !quiet });
  }

  step(by: number): void {
    const level = this.save.level + by;
    if (level >= 1 && level <= this.save.max) this.goTo(level);
  }

  next(): void {
    this.goTo(this.save.level + 1);
  }

  private say(text: string): void {
    ui.message.textContent = text;
  }

  /** Bring the picture in line with the save. */
  private show(): void {
    const { T, hid, sym } = this.save;
    this.stage.show(T, hid, sym);
    this.stage.setCorks(T.map(isDone));
    this.stage.hint(this.tip ? this.tip[1] : null);
    if (this.tubes.length !== T.length) this.layout();
    this.words();
  }

  layout(): void {
    const { boxes, shelves } = this.stage.layout();
    if (this.tubes.length !== boxes.length) {
      ui.tubes.innerHTML = boxes
        .map((_, i) => `<button type="button" class="tube" data-i="${i}">${hapticSwitch()}</button>`)
        .join('');
      this.tubes = [...ui.tubes.querySelectorAll('button')];
    }
    boxes.forEach((box, i) => {
      const s = at(this.tubes, i).style;
      s.left = `${box.x - box.width * 0.05}px`;
      s.top = `${box.y - 12}px`;
      s.width = `${box.width * 1.1}px`;
      s.height = `${box.height + 26}px`;
    });
    ui.shelves.innerHTML = shelves.map((y) => `<div class="shelf" style="top:${y}px"></div>`).join('');
  }

  private words(): void {
    const { T, hid, hist, level, max } = this.save;
    const bottles = T.filter(isDone).length;
    ui.level.textContent = ui.which.textContent = `Level ${level}`;
    ui.moves.textContent = `${hist.length} ${hist.length === 1 ? 'pour' : 'pours'}`;
    ui.undo.disabled = !hist.length;
    ui.add.disabled = this.save.extra;
    ui.prev.disabled = level < 2;
    ui.fwd.disabled = level >= max;
    setToggle(ui.snd, !this.save.quiet);
    setToggle(ui.sym, this.save.sym);
    setMatch(ui.match, 0.04 + (0.96 * bottles) / new Set(T.flat()).size);
    T.forEach((tube, i) => {
      const e = at(this.tubes, i);
      const covered = hid[i] ?? 0;
      const names = tube.map((c, k) => (k < covered ? 'hidden' : at(LIQUIDS, c).name)).reverse();
      const what = names.length ? `${names.join(', ')} from the top` : 'empty';
      e.setAttribute('aria-label', `Bottle ${i + 1}: ${what}${i === this.picked ? ', picked' : ''}`);
      e.classList.toggle('picked', i === this.picked);
      e.classList.toggle('to', this.tip?.[1] === i);
    });
  }

  private pick(index: number | null): void {
    this.picked = index;
    this.stage.pick(index);
  }

  tap(i: number): void {
    const { T } = this.save;
    if (isWon(T)) return;
    this.stage.hurry(i);
    const canPick = at(T, i).length > 0 && !isDone(at(T, i));
    const from = this.picked;
    if (from === null) {
      if (canPick) {
        this.pick(i);
        sound.pick();
        buzz(8);
        this.say('');
      } else this.refuse(i);
    } else if (from === i) {
      this.clearTip();
      this.pick(null);
      sound.drop();
    } else if (amount(at(T, from), at(T, i))) {
      this.pour([from, i]);
      return;
    } else {
      this.clearTip();
      this.refuse(i);
      this.pick(canPick ? i : null);
    }
    this.words();
  }

  private refuse(i: number): void {
    this.stage.refuse(i);
    sound.no();
    buzz(20);
  }

  private clearTip(): void {
    this.tip = null;
    this.stage.hint(null);
  }

  private pour(move: Move): void {
    const [from, to] = move;
    const before = this.save.T;
    const source = at(before, from);
    const n = amount(source, at(before, to));
    const after = pour(before, move);
    const { save } = this;
    save.hist.push(before);
    save.T = after;
    save.hid = uncover(after, save.hid);
    const planned = this.plan?.[0];
    this.plan = planned?.[0] === from && planned[1] === to ? (this.plan?.slice(1) ?? null) : null;
    this.picked = null;
    this.clearTip();
    this.say('');
    const finished = isDone(at(after, to));
    if (isWon(after)) save.max = Math.max(save.max, save.level + 1);
    this.store();
    ui.undo.disabled = false;
    if (!calmMotion()) sound.pour(0.09 + (n * time.perUnit) / 1000, at(before, to).length);
    this.stage.pour({
      from,
      to,
      amount: n,
      color: at(source, source.length - run(source)),
      done: () => {
        this.landed(from, to, finished);
      },
    });
  }

  /** A pour has finished on screen. Others may still be running. */
  private landed(from: number, to: number, finished: boolean): void {
    const { T, hid, sym, extra } = this.save;
    this.stage.settle(from, at(T, from), hid[from] ?? 0, sym);
    this.stage.settle(to, at(T, to), hid[to] ?? 0, sym);
    this.words();
    if (finished && isDone(at(T, to))) {
      const count = T.filter(isDone).length;
      this.stage.complete(to);
      sound.cork(count - 1);
      buzz(30);
      if (!isWon(T)) this.praise(to, at(PRAISE, (count + this.save.level) % PRAISE.length));
    }
    if (isWon(T)) {
      if (!this.stage.pouring) this.finish();
    } else if (isStuck(T))
      this.say(extra ? 'No pours left. Undo or restart.' : 'No pours left. Undo, or add a bottle.');
  }

  private praise(index: number, text: string): void {
    if (calmMotion()) return;
    const box = at(this.tubes, index).getBoundingClientRect();
    const word = document.createElement('span');
    word.className = 'word';
    word.textContent = text;
    word.style.left = `${Math.min(Math.max(box.x + box.width / 2, 64), innerWidth - 64)}px`;
    word.style.top = `${Math.max(box.y - 34, 8)}px`;
    word.addEventListener('animationend', () => {
      word.remove();
    });
    document.body.append(word);
  }

  private finish(): void {
    ui.cheer.textContent = at(WIN, this.save.level % WIN.length);
    sound.win();
    this.stage.celebrate();
    this.winTimer = window.setTimeout(
      () => {
        ui.win.hidden = false;
        press('next').focus({ preventScroll: true });
      },
      calmMotion() ? 0 : time.winCard,
    );
  }

  undo(): void {
    this.stage.hurry();
    if (!ui.win.hasAttribute('hidden')) return;
    const last = this.save.hist.pop();
    if (!last) return;
    window.clearTimeout(this.winTimer);
    this.save.T = last;
    this.save.hid = uncover(last, this.save.hid);
    this.plan = this.tip = null;
    this.pick(null);
    this.say('');
    this.show();
    this.store();
  }

  add(): void {
    this.stage.hurry();
    const { save } = this;
    if (save.extra || isWon(save.T)) return;
    save.extra = true;
    save.T = [...save.T, []];
    save.hist = save.hist.map((b) => [...b, []]);
    save.hid = [...save.hid, 0];
    this.plan = this.tip = null;
    this.pick(null);
    this.show();
    this.store();
    this.say('One empty bottle added.');
  }

  hint(): void {
    this.stage.hurry();
    if (isWon(this.save.T)) return;
    if (!this.plan) {
      const found = solve(this.save.T);
      if (found.kind !== 'solved') {
        this.clearTip();
        this.pick(null);
        this.words();
        this.say(found.kind === 'impossible' ? 'Can’t be won from here. Undo a pour.' : 'No hint found. Undo a pour.');
        return;
      }
      this.plan = found.moves;
    }
    this.tip = this.plan[0] ?? null;
    if (!this.tip) return;
    this.pick(this.tip[0]);
    this.stage.hint(this.tip[1]);
    this.say('Pour into the glowing bottle.');
    this.words();
  }

  toggleSound(): void {
    this.save.quiet = !this.save.quiet;
    this.save.snd = !this.save.quiet;
    setQuiet(this.save.quiet);
    this.store();
    this.words();
  }

  toggleShapes(): void {
    this.stage.hurry();
    this.save.sym = !this.save.sym;
    this.store();
    this.show();
  }
}

function on(id: string, act: () => void): void {
  press(id).addEventListener('click', () => {
    sound.tick();
    buzz(6);
    act();
  });
}

async function start(): Promise<void> {
  animatePresses('.btn');
  await Promise.race([
    Promise.all([document.fonts.load('900 20px Nunito'), document.fonts.load('800 20px Nunito')]),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);
  const board = byId('board', HTMLElement);
  const game = new Game(await Stage.open(board, byId('sky', HTMLCanvasElement)));

  // Bottles answer to the touch itself, not to its release. Keyboards still send a click.
  const tapped = (e: Event): void => {
    const tube = e.target instanceof Element ? e.target.closest<HTMLElement>('.tube') : null;
    if (tube) game.tap(Number(tube.dataset['i']));
  };
  ui.tubes.addEventListener('pointerdown', (e) => {
    if (e.button === 0) tapped(e);
  });
  ui.tubes.addEventListener('click', (e) => {
    // The unseen switch sends its own click after the touch.
    if (e.detail === 0 && !(e.target instanceof HTMLInputElement)) tapped(e);
  });

  const showOptions = (open: boolean): void => {
    ui.options.hidden = !open;
    press(open ? 'close' : 'more').focus({ preventScroll: true });
  };
  on('undo', () => {
    game.undo();
  });
  on('hint', () => {
    game.hint();
  });
  on('add', () => {
    game.add();
  });
  on('more', () => {
    showOptions(true);
  });
  on('close', () => {
    showOptions(false);
  });
  on('prev', () => {
    game.step(-1);
  });
  on('fwd', () => {
    game.step(1);
  });
  on('restart', () => {
    showOptions(false);
    game.step(0);
  });
  on('snd', () => {
    game.toggleSound();
  });
  on('sym', () => {
    game.toggleShapes();
  });
  on('next', () => {
    game.next();
  });
  on('home', () => {
    if (inside) window.parent.postMessage({ arcade: 'home' }, '*');
    else location.href = '../index.html';
  });
  ui.options.addEventListener('click', (e) => {
    if (e.target === ui.options) showOptions(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !ui.options.hasAttribute('hidden')) showOptions(false);
  });
  new ResizeObserver(() => {
    game.layout();
  }).observe(board);
  document.documentElement.classList.add('ready');
}

start().catch((error: unknown) => {
  console.error(error);
  ui.message.textContent = 'The game could not start. Close other tabs and reload.';
});
