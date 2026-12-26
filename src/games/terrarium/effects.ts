/** Movement and sound that only this game has. */
import { feel } from '../../feel/feel.ts';
import { glideFrom } from '../../feel/motion.ts';
import { tone } from '../../feel/sound.ts';
import type { Sparks } from '../../feel/sparks.ts';
import { calmMotion } from '../../lib/util.ts';
import { thing } from './art.ts';

export type Later = (ms: number, act: () => void) => void;

const SOIL = ['#a0605a', '#7a4048', '#c98a6a'];
const DROPS = ['#58b4ff', '#bfe6ff', '#3566f5'];

export function sway(e: Element, delay = 0): void {
  if (calmMotion()) return;
  e.querySelector('.plant')?.animate(
    { rotate: ['0deg', '-11deg', '8deg', '-4deg', '2deg', '0deg'] },
    { duration: 700, delay, easing: 'ease-in-out' },
  );
}

/** A copy of a thing that flies from one place to another and is gone. */
export function fly(stage: HTMLElement, k: string, from: DOMRect, to: DOMRect): void {
  if (calmMotion()) return;
  const host = stage.getBoundingClientRect();
  const ghost = document.createElement('div');
  ghost.className = 'ghost';
  ghost.innerHTML = thing(k, false);
  ghost.style.cssText = `left:${to.x - host.x}px;top:${to.y - host.y}px;width:${to.width}px;height:${to.height}px`;
  stage.append(ghost);
  glideFrom(ghost, from, 300);
  setTimeout(() => {
    ghost.remove();
  }, 300);
}

/** Something was set down in the soil: a puff of earth, warm light from a lamp, a splash from a dish. */
export function landed(e: HTMLElement, c: string, sparks: Sparks): void {
  feel.place(e);
  const box = e.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const height = (part: number): number => box.y + box.height * part;
  sparks.burst({
    x,
    y: height(0.82),
    count: 8,
    colors: SOIL,
    speed: 140,
    life: 0.45,
    size: 6,
    gravity: 500,
    spread: 2.8,
  });
  if (c === 'L') {
    tone({ from: 660, to: 990, length: 0.25, loud: 0.08 });
    const colors = ['#ffd257', '#fff3cf', '#ff9a3c'];
    sparks.burst({ x, y: height(0.4), count: 14, colors, speed: 200, gravity: -40 });
  }
  if (c === 'W') {
    tone({ from: 700, to: 1500, length: 0.1, loud: 0.08, wait: 0.05 });
    tone({ from: 900, to: 1800, length: 0.09, loud: 0.05, wait: 0.17 });
    sparks.burst({ x, y: height(0.55), count: 12, colors: DROPS, look: 'drop', speed: 190, gravity: 700, spread: 2.4 });
  }
}

/** The jar closes, the moss spreads and everything sways. */
export function celebrate(stage: HTMLElement, w: number, spots: readonly HTMLElement[], later: Later): void {
  const wave = (i: number): number => (i % w) + Math.floor(i / w);
  stage.querySelector('.glass')?.classList.add('shut');
  later(330, () => {
    tone({ from: 520, to: 180, length: 0.1, loud: 0.2 });
    tone({ from: 2100, length: 0.4, loud: 0.04, wait: 0.05 });
  });
  stage.querySelectorAll<SVGElement>('.turf').forEach((t, i) => {
    t.style.transitionDelay = `${250 + wave(i) * 55}ms`;
    t.classList.add('on');
  });
  spots.forEach((e, i) => {
    sway(e, 500 + wave(i) * 70);
  });
}
