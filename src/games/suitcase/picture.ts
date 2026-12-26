/** Sizes and places one thing on the board, and lets it travel there. */
import { calmMotion } from '../../lib/util.ts';
import { art } from './art.ts';
import { shape } from './rules.ts';

/** The middle of a thing and the size of a square. */
export interface Spot {
  readonly cx: number;
  readonly cy: number;
  readonly cell: number;
}

export function draw(e: HTMLElement, id: string, r: number, { cx, cy, cell }: Spot, fly: number): void {
  const picture = e.firstElementChild;
  if (!(picture instanceof HTMLElement)) return;
  const was = picture.getBoundingClientRect();
  const { w, h, cells } = shape(id, r);
  if (picture.dataset['r'] !== String(r)) {
    picture.innerHTML = art(id, r);
    picture.dataset['r'] = String(r);
  }
  const pw = w * cell;
  const ph = h * cell;
  // a small thing still needs a box that is easy to hit
  const bw = Math.max(30, pw);
  const bh = Math.max(30, ph);
  picture.style.width = `${pw}px`;
  picture.style.height = `${ph}px`;
  e.style.width = `${bw}px`;
  e.style.height = `${bh}px`;
  e.style.transform = `translate(${cx - bw / 2}px, ${cy - bh / 2}px)`;
  e.style.setProperty('--high', `${Math.max(2.5, Math.min(5, cell * 0.09))}px`);
  const mark = e.querySelector<HTMLElement>('.sc-badge');
  if (mark) {
    const size = Math.max(15, Math.min(24, cell * 0.42));
    const [first] = cells.filter((q) => q[1] === 0).sort((a, b) => a[0] - b[0]);
    mark.style.width = mark.style.height = `${size}px`;
    mark.style.left = `${(bw - pw) / 2 + (first?.[0] ?? 0) * cell - 1}px`;
    mark.style.top = `${(bh - ph) / 2 - 2}px`;
  }
  if (!fly || calmMotion() || !was.width) return;
  const now = picture.getBoundingClientRect();
  const dx = was.x + was.width / 2 - now.x - now.width / 2;
  const dy = was.y + was.height / 2 - now.y - now.height / 2;
  const scale = was.width / now.width;
  if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(scale - 1) < 0.02) return;
  e.classList.add('flying');
  const timing = { duration: fly, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' };
  const move = e.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], timing);
  picture.animate([{ scale }, { scale: 1 }], timing);
  move.onfinish = () => {
    e.classList.remove('flying');
  };
}
