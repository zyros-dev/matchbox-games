export const SLEEVE = {
  red: '#c93347',
  amber: '#ee9420',
  teal: '#148f83',
  blue: '#3355c9',
  violet: '#7a3bc8',
  green: '#4f9a28',
} as const;

export interface GameInfo {
  readonly id: string;
  readonly name: string;
  readonly sleeve: string;
  readonly kind?: 'run';
}

export interface Game {
  readonly info: GameInfo;
  readonly icon: () => string;
}
