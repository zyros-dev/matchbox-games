export interface Note {
  readonly freq: number;
  readonly beats: number;
}

export interface Tune {
  readonly name: string;
  readonly notes: readonly Note[];
}

const STEPS: Readonly<Record<string, number>> = {
  C: -9,
  'C#': -8,
  D: -7,
  'D#': -6,
  E: -5,
  F: -4,
  'F#': -3,
  G: -2,
  'G#': -1,
  A: 0,
  'A#': 1,
  B: 2,
};

export function freqOf(name: string): number {
  const step = STEPS[name.slice(0, -1)];
  const octave = Number(name.slice(-1));
  if (step === undefined || !Number.isFinite(octave)) throw new Error(`Not a note: ${name}`);
  return 440 * 2 ** ((step + (octave - 4) * 12) / 12);
}

function tune(name: string, beat: number, score: string): Tune {
  const notes = score
    .trim()
    .split(/\s+/)
    .map((token) => {
      const [pitch = '', length = '1'] = token.split(':');
      return { freq: freqOf(pitch), beats: Number(length) / beat };
    });
  return { name, notes };
}

export const TUNES: readonly Tune[] = [
  tune(
    'Ode to Joy',
    1,
    `E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2
     E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2
     D4 D4 E4 C4 D4 E4:0.5 F4:0.5 E4 C4 D4 E4:0.5 F4:0.5 E4 D4 C4 D4 G3:2
     E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2`,
  ),
  tune(
    'Twinkle variations',
    1,
    `C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2
     G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2
     C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2`,
  ),
  tune(
    'Für Elise',
    1,
    `E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 C4 E4 A4 B4:2 E4 G#4 B4 C5:2
     E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 C4 E4 A4 B4:2 E4 C5 B4 A4:3`,
  ),
  tune(
    'Minuet in G',
    1,
    `D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4
     E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4
     C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5
     F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3
     D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4
     E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4
     C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5
     A4 B4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:3`,
  ),
  tune(
    'Greensleeves',
    1,
    `A4 C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4
     C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:2 A4
     C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4
     C5:1.5 B4:0.5 A4 G#4:1.5 F#4:0.5 G#4 A4:3 A4:3`,
  ),
  tune(
    'Canon in D',
    2,
    `F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2
     D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2
     D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 A4 G4 B4 A4 G4`,
  ),
  tune(
    "Brahms' Lullaby",
    1,
    `E4:0.5 E4:0.5 G4:1.5 E4:0.5 E4 G4:2 E4:0.5 G4:0.5
     C5 B4:1.5 A4:0.5 A4 G4:2 D4:0.5 E4:0.5
     F4 D4 D4:0.5 E4:0.5 F4:2 D4:0.5 F4:0.5
     B4:0.5 A4:0.5 G4 B4 C5:2`,
  ),
  tune(
    'A Little Night Music',
    1,
    `G4:2 D4 G4:2 D4 G4 D4 G4 B4 D5:2
     C5:2 A4 C5:2 A4 C5 A4 F#4 A4 D4:2`,
  ),
];
