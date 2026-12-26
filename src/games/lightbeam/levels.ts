/** The levels of the first version, unchanged. Players are half way through them. */
/** Least turns, simulated turns, map rows, chained pairs of cells. */
export type Level = readonly [number, number, readonly string[], (readonly (readonly [number, number])[])?];

// Map letters: ^>v< lamp, Z mirror leaning /, N mirror leaning \, z n the same for splitting cubes,
// r a b colored glass, C crystal for any light, R A B crystals for one color, # rock, w bat.
// Built offline by growing a solved cave, then scrambling it. Ordered by measured difficulty: the average number of
// turns a simulated player needs who only turns mirrors in the light and mostly follows progress.
// [least turns, simulated turns, map rows, chained pairs of cells]
export const LEVELS: readonly Level[] = [
  [1, 1, ['C.Z', '...', '...', '..^']],
  [1, 1.4, ['N..N', '....', 'C...', '...^']],
  [2, 2, ['....', '....', 'N..<', '....', 'ZC.C']],
  [2, 2, ['.ZCZ', '....', '....', '>..N', '.C..']],
  [2, 2.1, ['Z.NN', '>.NC', '....', '..#.', '...C']],
  [2, 2.3, ['....', '....', '>CZ#', '.NZN', '...C']],
  [2, 2.7, ['.....', '#Z#NC', '.Z..<', '...C.', '.NCN.']],
  [3, 3.1, ['#....', 'NCZ#.', 'CZ...', 'ZN...', '.C^..']],
  [1, 1.4, ['....', '..nC', '....', '>CZ.', '....']],
  [3, 3.1, ['>..Z.', '.....', 'CnCNZ', '....#', '.C...']],
  [3, 4.2, ['.v...', '.C...', 'Cn..N', 'NN..#', 'C....']],
  [3, 4.6, ['.C.v.', '#....', '.....', 'NC.ZZ', '.n.C.', '#N..Z']],
  [3, 5.5, ['...C#', '..#..', '...C.', '>.Z..', 'Z..zC', 'Z.N.N']],
  [4, 6, ['.N..<', '#nCzC', 'CNC.#', '..NN.', '.....', '..Z..']],
  [2, 2, ['....', '....', '>CZ.', '..r.', '..ZR']],
  [3, 5, ['.N..Z', '.C...', '.....', '>b..Z', '....#', 'NzB.B']],
  [4, 7.8, ['...#.', '>..Z.', 'B....', 'b....', 'nC..C', 'Z..NN']],
  [3, 8.8, ['.#.v.', 'Z.B.B', '.N.ZZ', 'C....', 'Cb...', 'Zn#..']],
  [5, 9.2, ['..C#.', 'AZ.Z.', 'NNC..', 'A....', 'a#...', 'Z.z.<']],
  [5, 10.5, ['....B', '...#B', 'N.NNN', '...b.', '>CzN.', 'AaN.#']],
  [5, 12, ['NC..#', 'Zna.Z', 'C.AAN', 'bZ..Z', '.#...', '....^']],
  [2, 3.3, ['.C..', '.ZZN', '..C.', '.w..', '..^.']],
  [5, 9.5, ['.N...', '.N..<', '#..C.', 'NNw..', 'ZC.nC', '.....']],
  [4, 14.1, ['.#CN.', '>..N.', '..C..', '.Nn.C', '.Z.Nw', '.....']],
  [4, 16.3, ['ZN.Z.', 'N.wnC', '.ZZC.', '.#.C.', '...r.', '..^R.']],
  [5, 17.2, ['..v..', '....#', 'AZ.w.', '.AC..', '.Z.aZ', 'NZZCn']],
  [5, 19.1, ['#.NNZ.', '......', 'N.N.n#', 'w.B.B.', 'BCN..w', '...Nb<']],
  [4, 20.2, ['B.....', 'B#....', 'bNZN..', 'ZZ.Z.#', 'wwnC.C', '>.Z...']],
  [3, 4.3, ['.#NZ.', '.....', '...C.', '>.NN.', '..C..'], [[3, 18]]],
  [5, 18, ['.....', '..N.C', '.N.Z.', '.ZzCZ', '.#Z.<', '..wC.'], [[11, 16]]],
  [5, 27.7, ['....v', '.....', '.Nw#.', '.NCnZ', '.ZZZC', '..C..'], [[11, 19]]],
  [6, 29.5, ['..wnCZ', '......', '#ZNN..', '.N.BbN', '.BZ..<', '.B#...'], [[5, 15]]],
  [6, 31.1, ['...w..', 'NbNN..', '..Z..<', '.NB.BZ', 'zN...B', '..##.B'], [[9, 25]]],
  [5, 33.6, ['......', 'CzZ...', '.rZ.Zw', 'N.N.N.', '#R.#N.', '.R....', 'RN^...'], [[14, 16]]],
  [6, 37.6, ['...v..', '.wN..R', '.Nr.Z.', '.R....', '.RZ.z#', '..ZZZ.', '.RN#..'], [[32, 34]]],
  [3, 12.5, ['.ZC..', 'C...<', '.Z..Z', '..C..', '#ZN..', '....^']],
  [5, 29.6, ['..#v..', '..Z.Z#', '.wC.nC', '..NZ..', '...C..', '.NaN..', '.AN.^.']],
  [6, 34.4, ['N.#v#.', 'N..NZ.', '..NN..', '..C.C.', 'Z.C.nC', '..a.w.', 'Z.A^..'], [[9, 15]]],
  [5, 47.8, ['.vBZ..', '...B..', '..NB.Z', '#NB.bz', '#ZZN..', '...w..', '.....^']],
  [4, 49.6, ['......', '......', '......', 'ZNaAZ<', 'NCw#NA', '>N.CCn', '#Z...N'], [[24, 28]]],
  [
    7,
    59.4,
    ['#Zn...Z', '..w.w..', '.......', 'C.RZ.#.', 'Zr.RN.n', '>.aNN.Z', '....R.C', '.^N.ZRN'],
    [
      [51, 53],
      [41, 55],
    ],
  ],
  [
    7,
    63.4,
    ['v..R...', '.wN.zZ.', 'N.NrN.#', 'n.N.#..', 'R..C..Z', '...N.NN', 'NC.CRbw', '^......'],
    [
      [9, 12],
      [38, 42],
    ],
  ],
  [8, 68.4, ['...NB#', '.w..B.', 'ZN..n<', 'NNbZ.#', '.B....', 'ZN.B..', '..CzZ.'], [[3, 13]]],
  [8, 70.4, ['Zv.N.Z', 'NZ...N', '.#...w', '......', '...B..', '#NbnBZ', 'CzBN.B'], [[31, 39]]],
  [5, 73.6, ['..#...', '>..rN<', '..N.NR', '.#..RZ', '.N.RzZ', '.RZ.N.', '.R..w.'], [[16, 25]]],
  [7, 75.7, ['>.zzv.', 'Z.....', '..r...', '.ZN.N#', '.w#ZZ.', 'N.R.NA', '....A.', 'ZaAAN.'], [[28, 46]]],
  [8, 78.2, ['.v...Z', '#.N.AZ', 'NZ....', '.a.#.A', '.ZNNb.', '..w..A', 'Z..nAn', 'Z..^.C'], [[25, 36]]],
  [
    7,
    120.6,
    ['vN....N', 'azNw...', 'ZZ.Z...', '>.N.RN.', '..R..r.', '..C#.Zn', 'NRN.#..', 'Rw....C'],
    [
      [1, 15],
      [17, 44],
    ],
  ],
];
