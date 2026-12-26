import type { Lesson } from '../../components/frame.ts';
import { lessonArt } from './art.ts';
import { ARROW_FROM, TURN_FROM } from './generate.ts';

export const lessons: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Maze paint',
    text: 'Swipe to roll the ball to the wall. Paint every square.',
    art: lessonArt('roll'),
    from: 1,
  },
  {
    id: 'turn',
    title: 'Bumpers',
    text: 'A curved bumper bends the ball round the corner.',
    art: lessonArt('turn'),
    from: TURN_FROM,
  },
  {
    id: 'arrow',
    title: 'Arrows',
    text: 'The ball rolls into an arrow only the way it points.',
    art: lessonArt('arrow'),
    from: ARROW_FROM,
  },
];
