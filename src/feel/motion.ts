import { calmMotion } from '../lib/util.ts';

type Piece = HTMLElement | SVGElement;
const SPRING = 'cubic-bezier(0.3, 1.7, 0.5, 1)';

function play(piece: Piece, frames: Keyframe[], duration: number, more: KeyframeAnimationOptions = {}): void {
  if (calmMotion()) return;
  if (piece instanceof SVGElement && !(piece instanceof SVGSVGElement)) {
    piece.style.transformBox = 'fill-box';
    piece.style.transformOrigin = '50% 50%';
  }
  piece.animate(frames, { duration, ...more });
}

export function pop(piece: Piece, size = 1.18): void {
  play(piece, [{ scale: 1 }, { scale: size, offset: 0.3, easing: SPRING }, { scale: 1 }], 420);
}

export function shake(piece: Piece, by = 6): void {
  const at = [0, -by, by * 0.8, -by * 0.5, by * 0.25, 0];
  play(
    piece,
    at.map((x) => ({ translate: `${x}px 0` })),
    300,
  );
}

export function land(piece: Piece): void {
  play(piece, [{ scale: '1.1 0.86' }, { scale: '0.95 1.07', offset: 0.4 }, { scale: '1 1' }], 340);
}

export function arrive(pieces: Iterable<Piece>, drop = 36): void {
  const list = [...pieces];
  const gap = Math.min(45, 320 / Math.max(list.length, 1));
  list.forEach((piece, i) => {
    play(
      piece,
      [
        { translate: `0 ${-drop}px`, scale: 0.8, opacity: 0 },
        { opacity: 1, offset: 0.4 },
        { translate: '0 0', scale: 1, opacity: 1 },
      ],
      380,
      { delay: i * gap, fill: 'backwards', easing: SPRING },
    );
  });
}

export function glideFrom(piece: Piece, before: DOMRectReadOnly, duration = 260): void {
  const now = piece.getBoundingClientRect();
  const dx = before.x + before.width / 2 - now.x - now.width / 2;
  const dy = before.y + before.height / 2 - now.y - now.height / 2;
  play(piece, [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], duration, {
    easing: 'cubic-bezier(0.3, 1.35, 0.5, 1)',
  });
}
