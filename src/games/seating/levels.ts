/** The hand-made levels, carried over unchanged. Every one is built from a seating that works. */
import { at } from '../../lib/util.ts';
import type { Kind, Level } from './rules.ts';

/** c chairs on each side, g guests, sol their chairs, fix how many are already seated, r rules by guest number. */
interface Packed {
  readonly c: number;
  readonly g: string;
  readonly sol: string;
  readonly fix: number;
  readonly r: string;
}

const LEVELS: readonly Packed[] = [
  { c: 2, g: 'Wren Sven Dot', sol: '302', fix: 0, r: '0n2' },
  { c: 2, g: 'Theo Hugo Rosa Marge', sol: '0312', fix: 0, r: '2a1' },
  { c: 2, g: 'Nell Otto Wren Sven', sol: '1320', fix: 0, r: '1n2 2c' },
  { c: 3, g: 'Klaus Sven Theo Amos Vera', sol: '14025', fix: 0, r: '0n3 2c 4n1' },
  { c: 3, g: 'Hugo Wren Lulu Ines Dot', sol: '40152', fix: 0, r: '0N1 1c 1N3 2n1' },
  { c: 3, g: 'Otto Marge Bea Sven Lulu Theo', sol: '425130', fix: 0, r: '0n4 3N4 4a5 5s 5c' },
  { c: 3, g: 'Marge Nell Wren Dot Klaus Theo', sol: '230541', fix: 0, r: '1a2 2n5 2c 3u 5N3 5n0' },
  { c: 3, g: 'Otto Bea Hugo Nell Vera Sven', sol: '431052', fix: 0, r: '1a3 1c 2N4 2s 3n2 4p 5p' },
  { c: 3, g: 'Ines Pip Amos Hugo Otto Lulu', sol: '051423', fix: 0, r: '0c 1p 1n3 2s 3N2 4a1 5u' },
  { c: 3, g: 'Ines Theo Rosa Bea Marge Wren', sol: '012534', fix: 0, r: '0a4 0c 1a5 2s 4N3 4u 5n3' },
  { c: 3, g: 'Dot Theo Sven Klaus Ines Marge', sol: '513204', fix: 0, r: '0A4 0n5 1s 1a5 2u 3N4 4c' },
  { c: 3, g: 'Sven Amos Wren Otto Nell Rosa', sol: '410532', fix: 0, r: '0A5 1n5 2a4 3p 4u 5s' },
  {
    c: 4,
    g: 'Otto Dot Hugo Lulu Pip Vera Theo',
    sol: '0537246',
    fix: 0,
    r: '0s 1N3 2p 3a2 3u 4n2 4N1 5N6 5a0 6A1',
  },
  {
    c: 4,
    g: 'Klaus Vera Ines Theo Wren Marge Sven',
    sol: '2753160',
    fix: 0,
    r: '0a5 0N6 1p 1n5 2u 2a4 3s 4n6',
  },
  {
    c: 4,
    g: 'Sven Dot Otto Amos Vera Bea Hugo Pip',
    sol: '75614230',
    fix: 0,
    r: '0u 0p 1b42 3b75 4A5 5s 6a0 6N7',
  },
  {
    c: 4,
    g: 'Hugo Wren Lulu Amos Klaus Vera Theo Pip',
    sol: '70436215',
    fix: 0,
    r: '0a3 1c 2A5 2u 3N1 3s 5b36 5A7 7n4',
  },
  {
    c: 4,
    g: 'Ines Hugo Otto Rosa Dot Wren Marge Lulu',
    sol: '63754210',
    fix: 0,
    r: '0u 1s 1p 2N4 3C 4c 5a0 5N3 6C 7n6',
  },
  {
    c: 4,
    g: 'Otto Lulu Ines Theo Wren Klaus Sven Nell',
    sol: '26734510',
    fix: 0,
    r: '0C 1u 2a3 2p 3s 4c 5N0 5a6 6n7',
  },
  {
    c: 4,
    g: 'Sven Nell Bea Ines Dot Theo Marge Lulu',
    sol: '43607152',
    fix: 0,
    r: '0n6 1a4 3c 4o0 5n7 6u 6C 7a2',
  },
  {
    c: 4,
    g: 'Pip Bea Wren Lulu Hugo Vera Ines Marge',
    sol: '04721563',
    fix: 0,
    r: '0s 0N7 1c 4O1 5a4 6b52 7a2',
  },
  {
    c: 4,
    g: 'Bea Amos Vera Marge Theo Otto Ines Sven',
    sol: '34501276',
    fix: 0,
    r: '0o4 1e 2N6 2n1 3P 4s 5N3 6a0 7O0 7a5',
  },
  {
    c: 4,
    g: 'Otto Lulu Rosa Marge Pip Theo Wren Bea',
    sol: '47563201',
    fix: 0,
    r: '0n2 1o0 1C 2C 3a5 3u 4p 6c 7N3',
  },
  {
    c: 4,
    g: 'Theo Wren Bea Ines Sven Dot Pip Otto',
    sol: '04173256',
    fix: 1,
    r: '1e 2A1 2A7 4a3 5P 5o0 6n1 7n3',
  },
  { c: 4, g: 'Ines Dot Hugo Lulu Sven Rosa Nell Amos', sol: '34521076', fix: 1, r: '1P 2N0 3C 4A6 4b35 7b26' },
  { c: 4, g: 'Otto Wren Pip Sven Rosa Hugo Dot', sol: '7254106', fix: 0, r: '0p 1v 2o6 2C 3u 4a2 5a3 5O2 6a1' },
  { c: 4, g: 'Wren Pip Theo Rosa Amos Klaus Otto', sol: '7052643', fix: 0, r: '0u 1N3 1s 2b54 3C 4A1 6p 6a0' },
  {
    c: 5,
    g: 'Otto Marge Wren Amos Bea Sven Vera Lulu Nell Rosa',
    sol: '8941520376',
    fix: 0,
    r: '0b18 1u 2e 3a9 4o0 4P 5b37 7N6 8P',
  },
  {
    c: 5,
    g: 'Pip Marge Vera Amos Theo Nell Klaus Bea Dot Wren',
    sol: '8491763502',
    fix: 2,
    r: '2n0 3b89 4a9 5u 7c 8A0',
  },
  {
    c: 5,
    g: 'Marge Amos Hugo Klaus Rosa Theo Ines Pip Vera Wren',
    sol: '2138054967',
    fix: 2,
    r: '2N8 2n6 3C 5A9 5A8 7a6 7o5 8C 8N7 9b38',
  },
  {
    c: 5,
    g: 'Bea Marge Otto Sven Wren Rosa Amos Pip Klaus Dot',
    sol: '3720495618',
    fix: 1,
    r: '1n7 2n0 4a5 5N6 6a3 6P 8O6 9b15',
  },
  {
    c: 5,
    g: 'Klaus Sven Pip Hugo Bea Rosa Dot Otto Vera Amos',
    sol: '9048132657',
    fix: 0,
    r: '0n3 1a8 2C 2o6 4s 4A9 5a3 6b45 8n7 9A2',
  },
  {
    c: 5,
    g: 'Sven Ines Rosa Marge Bea Nell Dot Amos Vera Hugo',
    sol: '4956238017',
    fix: 0,
    r: '0C 1N2 3a8 4s 5n4 5A9 6n1 8N0 8O2 9b36',
  },
  {
    c: 5,
    g: 'Sven Vera Marge Lulu Rosa Theo Klaus Pip Hugo Bea',
    sol: '7216409583',
    fix: 0,
    r: '1A3 2n1 3b70 4s 5e 5s 6A5 6p 8N7 9a8 9o5',
  },
  {
    c: 5,
    g: 'Vera Amos Otto Klaus Dot Ines Nell Pip Wren Marge',
    sol: '2438760159',
    fix: 0,
    r: '0n2 0a4 2O8 3n9 4N9 6N1 7n0 7a5 8a6 8u 9C',
  },
  {
    c: 5,
    g: 'Rosa Hugo Ines Wren Amos Pip Lulu Sven Marge Dot',
    sol: '9786210435',
    fix: 0,
    r: '0e 1a4 2A6 3n9 3u 4N2 5N1 6e 7a0 8O1 8n7 9A5 9P',
  },
  {
    c: 5,
    g: 'Dot Klaus Nell Amos Pip Ines Wren Hugo Rosa',
    sol: '580946327',
    fix: 0,
    r: '1b38 2v 4p 5b08 6A5 7v 7s 8a7',
  },
  {
    c: 5,
    g: 'Otto Amos Ines Hugo Sven Pip Bea Theo Rosa Marge',
    sol: '4896317520',
    fix: 0,
    r: '0s 1b62 2A9 3O8 5n9 5n8 6a8 7N4 7c 8n4',
  },
  {
    c: 5,
    g: 'Vera Wren Hugo Klaus Amos Sven Otto Ines Marge',
    sol: '157423908',
    fix: 0,
    r: '0s 1P 1v 2a4 2v 3O6 5b43 7e 8a5',
  },
  {
    c: 5,
    g: 'Ines Pip Sven Vera Lulu Theo Otto Bea Klaus Marge',
    sol: '9067428531',
    fix: 0,
    r: '0o6 1s 3b26 4a0 4C 6A9 6C 7a1 8N9 9n1',
  },
  {
    c: 5,
    g: 'Ines Nell Bea Dot Pip Sven Rosa Otto Marge Theo',
    sol: '2568013794',
    fix: 0,
    r: '0A1 1P 1N3 4o0 5a2 6a3 7b23 7O9 8u 9N4 9a8',
  },
  {
    c: 5,
    g: 'Hugo Dot Bea Lulu Nell Rosa Wren Marge Pip Ines',
    sol: '8597641032',
    fix: 0,
    r: '0b32 1u 2A9 4a6 5C 6o5 7n6 9b68',
  },
  {
    c: 5,
    g: 'Dot Vera Nell Amos Sven Hugo Theo Klaus Pip Otto',
    sol: '8134257069',
    fix: 0,
    r: '0u 0A3 1s 3n2 4N0 4O9 5e 6a4 6N9 7a5 8n5 9N8 9C',
  },
];

export const COUNT = LEVELS.length;

export function level(n: number): Level {
  const l = at(LEVELS, n - 1);
  return {
    c: l.c,
    g: l.g.split(' '),
    sol: Array.from(l.sol, Number),
    fix: l.fix,
    r: l.r.split(' ').map((t) => ({
      g: Number(t[0]),
      k: t[1] as Kind,
      x: t[2] === undefined ? -1 : Number(t[2]),
      y: t[3] === undefined ? -1 : Number(t[3]),
    })),
  };
}
