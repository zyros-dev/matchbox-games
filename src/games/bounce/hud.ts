import { BOOST_LASTS, type Tower } from './rules.ts';
import './hud.css';

const SHOWS_FOR = { lost: 0.9, saved: 0.45 } as const;

const chip = (name: string, inner: string): HTMLSpanElement => {
  const element = document.createElement('span');
  element.className = name;
  element.innerHTML = inner;
  return element;
};

export class Hud {
  private readonly box = document.createElement('div');
  private readonly pot = chip('held', '<small>Held</small><b>0</b>');
  private readonly boost = chip('times', '<b>x2</b><i></i>');
  private readonly fire = chip('blaze', '<b>x2</b>');
  private readonly shown = new Map<HTMLElement, string>();
  private flash = 0;

  constructor() {
    this.box.className = 'ember-hud';
    this.box.append(this.pot, this.boost, this.fire);
    document.querySelector('.run header')?.append(this.box);
  }

  reset(): void {
    this.flash = 0;
    this.pot.classList.remove('lost', 'saved');
  }

  lost(amount: number): void {
    this.show('lost', `Lost ${amount}`);
  }

  banked(amount: number): void {
    this.show('saved', `Saved ${amount}`);
  }

  draw(tower: Tower, dt: number): void {
    this.flash = Math.max(0, this.flash - dt);
    if (!this.flash) this.holding(tower.held);
    this.boost.hidden = tower.boostLeft <= 0;
    this.write(this.boost, 'b', `x${tower.factor}`);
    this.boost.style.setProperty('--left', (tower.boostLeft / BOOST_LASTS).toFixed(2));
    this.fire.hidden = !tower.burning || tower.dead;
    this.write(this.fire, 'b', `x${tower.power}`);
  }

  private holding(held: number): void {
    this.pot.classList.remove('lost', 'saved');
    this.pot.hidden = !held;
    this.write(this.pot, 'small', 'Held');
    this.write(this.pot, 'b', String(held));
  }

  private show(kind: 'lost' | 'saved', text: string): void {
    this.flash = SHOWS_FOR[kind];
    this.pot.hidden = false;
    this.pot.classList.remove('lost', 'saved');
    this.pot.getBoundingClientRect();
    this.pot.classList.add(kind);
    const [word = '', number = ''] = text.split(' ');
    this.write(this.pot, 'small', word);
    this.write(this.pot, 'b', number);
  }

  private write(holder: HTMLElement, tag: 'b' | 'small', text: string): void {
    const element = holder.querySelector(tag);
    if (!element || this.shown.get(element) === text) return;
    this.shown.set(element, text);
    element.textContent = text;
  }
}
