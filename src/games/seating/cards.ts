/** The place cards: who the guest is and what they ask for, with a tick or a cross. */
import { hapticSwitch } from '../../feel/haptics.ts';
import { at } from '../../lib/util.ts';
import { face, mark } from './art.ts';
import { RULE, mood, rulesOf, status, words, type Level, type Status } from './rules.ts';

export function q(root: Element, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

/** Change the inside only when it differs, so running animations and the touch switch survive. */
export function fill(e: HTMLElement, html: string): void {
  if (e.dataset['html'] === html) return;
  e.dataset['html'] = html;
  e.innerHTML = html;
}

const line = (st: Status, icon: string, text: string): string =>
  `<span class="rule-line ${st}">${icon}<span>${text}</span></span>`;

export function drawCards(
  l: Level,
  chairs: readonly number[],
  cards: readonly HTMLElement[],
  sel: number,
  named: ReadonlySet<number>,
): void {
  cards.forEach((b, g) => {
    const name = at(l.g, g);
    const all = rulesOf(l, g);
    const seated = at(chairs, g) >= 0;
    const m = mood(l, g, chairs);
    b.classList.toggle('seated', seated);
    b.classList.toggle('sel', g === sel);
    b.classList.toggle('named', named.has(g));
    b.classList.toggle('bad', m === 'bad');
    b.classList.toggle('good', m === 'good');
    let rules = all.map((r) => {
      const st = status(l, r, chairs);
      return line(st, mark(st), words(l, RULE[r.k], r));
    });
    if (!all.length) {
      const st = seated ? 'ok' : 'wait';
      rules = [g < l.fix ? line('ok', mark('lock'), 'Already seated') : line(st, mark(st), 'Happy anywhere')];
    }
    fill(
      b,
      `<span class="who"><span class="face">${face(name, m)}</span><b>${name}</b></span><span class="lines">${rules.join('')}</span>${hapticSwitch()}`,
    );
    const asks = all.map((r) => words(l, RULE[r.k], r)).join(', ') || 'Happy anywhere';
    b.setAttribute('aria-label', `${name}${seated ? '' : ', standing'}. ${asks}`);
  });
}
