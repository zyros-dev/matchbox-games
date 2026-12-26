/** [map, tiles in order, target, best score found, a solution (cell numbers in base 36), share of simple greedy games that win] */
type Row = readonly [string, string, number, number, string, number];

const ROWS: readonly Row[] = [
  ['..oo/.ooo/oo..', 'GGGG', 3, 5, '0132', 0.92],
  ['.ooo/ooo./.oo.', 'FFVFV', 9, 12, '04163', 0.73],
  ['.oo/ooo/ooo', 'FGFVFV', 10, 13, '043162', 0.61],
  ['oo./ooo/ooo', 'FFFVVF', 11, 14, '126035', 0.5],
  ['...../oo.o./.oooo/.oo..', 'GFFVVFF', 10, 13, '0341758', 0.41],
  ['..../o.oo/oooo/.ooo', 'VGFGMFM', 5, 8, '0142357', 0.51],
  ['..o./ooo./oooo/o...', 'FVVFVFF', 10, 13, '2016537', 0.31],
  ['ooo/oo./.oo/.oo', 'FFMFVMF', 14, 17, '1425630', 0.22],
  ['..o./oo../oooo/oooo', 'MFFFGFVG', 11, 13, '01235746', 0.17],
  ['..o./oo../oooo/ooo.', 'MFFVHGMH', 13, 15, '02456718', 0.25],
  ['..oo/ooo./.ooo/.oo.', 'FFVHFFVV', 20, 22, '34015762', 0.12],
  ['..../oooo/oooo/.ooo', 'FGVVVMFM', 13, 15, '60152789', 0.07],
  ['ooo./oo../oooo/.oo.', 'GMVVFFFVF', 11, 13, '150236749', 0.076],
  ['ooo./ooo./oooo/..o.', 'FGVFMVGHH', 20, 23, '795364a28', 0.064],
  ['...o./.ooo./.oooo/oooo^', 'HVFVQGHQF', 13, 15, '0125734b6', 0.087],
  ['.ooo/oooo/.ooo/.o^.', 'VMVVFFHMG', 12, 14, '014725368', 0.05],
  ['..^o./oooo./ooooo/o....', 'FGQVQMMVH', 19, 21, '794816b23', 0.032],
  ['..o../.o^../.ooo./ooooo/..ooo', 'QVVVMMFHQH', 19, 21, '058c34691b', 0.028],
  ['...../.ooo./ooooo/^oooo', 'MVQFVQHHMV', 22, 24, '023564179a', 0.025],
  ['.ooo/ooo./o^oo/ooo.', 'PFPFMFQVVM', 24, 28, '15384c6b92', 0.032],
  ['..oo/oooo/oooo/o^o./.o..', 'QPMFHFVPVH', 24, 26, 'd4061a2873', 0.013],
  ['.oooo/ooooo/.o^../oo...', 'FQFPHVHFQV', 24, 26, '2c75038196', 0.017],
  ['.ooo/oooo/.o^o/ooo.', 'PVMFHFFPVH', 22, 24, '5290637b41', 0.011],
  ['.ooo./ooooo/oooo./^oo..', 'VMQFQFVHHGF', 23, 25, '02859a4136b', 0.0071],
  ['..o./oo../oo^o/oooo/ooo^', 'VMMGQQFHPPV', 20, 21, '06ab9dc2437', 0.0057],
  ['.ooo./oooo./o^ooo/..oo.', 'QHVHFLLVVPG', 25, 26, '432150769ab', 0.0072],
  ['.oooo/oo^o./.oooo/.o^o./..o..', 'FFQHMVVFHPP', 27, 28, '45ae0981c72', 0.0062],
  ['.ooo/ooo./.^o./oo.o/.ooo', 'HQLVHFPQLPG', 29, 30, 'd8a9b243c10', 0.0031],
  ['..o^o/oooo./ooooo/^oo..', 'PFQMHGFVQVM', 25, 26, '960234a57be', 0.0028],
  ['..oo/o^oo/oooo/oooo/.oo.', 'QHHMQFFVGVPP', 21, 22, '016d249578be', 0.0028],
  ['..../o^oo/oooo/oo^o/oooo', 'GGQVHFLLFQVV', 34, 35, '9d6ef4b35280', 0.0025],
  ['oooo/oo^o/ooo./ooo./.o..', 'FFLMPHFVPLHQ', 35, 36, 'bcde438917a2', 0.0011],
  ['.ooo/oooo/oooo/oo^./.o^o', 'FLQMVVQKKVLG', 43, 44, '42c580g91367', 0.0015],
  ['..o./oooo/oooo/ooo./^oo.', 'MLPKPVQFGVKQ', 39, 40, '1072a498eb3d', 0.0013],
  ['..../^o^o/oooo/oooo/oooo', 'KMLHHFQGVLKF', 35, 36, '4638d917ac5e', 0.0012],
  ['.o.../oo.o./.oooo/oooo^/.oooo', 'VFHKVFPGGPGVF', 31, 32, '3b67gf40192ae', 0.00067],
  ['.oooo/ooooo/.oooo/o^.../o^...', 'VPLLVPHGKQFQF', 43, 44, '863fb5c27d091', 0.00063],
  ['...oo/..oo./..ooo/o^ooo/.oooo', 'VGQFQHFMKVLFK', 45, 47, 'db457e3296f0a', 0.00063],
  ['.ooo./oooo./oooo^/oooo^/....o', 'LFFQHKKLPVPFQ', 45, 46, '6e9f1a528d34h', 0.00073],
  ['..o../ooo../.oooo/ooo^./oooo.', 'VLPPQVQHVFKKG', 46, 47, 'fc926d7e05a31', 0.00037],
  ['.ooo/ooo./oooo/^ooo/oooo', 'HLQVKKQFPFPVLH', 49, 50, '36f87bec1h5d09', 0.00025],
  ['.^^oo/ooooo/ooooo/.ooo./..oo.', 'HKLGFFHPQKMVLG', 47, 48, '3287cg4b56fd9a', 0.00037],
  ['.oo^o/ooooo/oo^o./.oo../..oo.', 'VHVHGQPLFQKFV', 42, 43, 'dfce935g46a10', 0.00026],
  ['o..oo/oooo./.oooo/.oooo/.o^..', 'KFPLVQFVHKFQHL', 52, 53, 'c9705ba648df12', 0.00016],
  ['.ooo./ooo../oooo./oo^../o^ooo', 'HQFLPLPFKMGKVV', 55, 57, 'gb0h5d67a49831', 0.00013],
  ['oooo/ooo./o^oo/ooo./ooo.', 'QVHLPKPVHKGLGF', 53, 53, '7cfe5b6ad90g12', 0.00016],
  ['..^o^/oooo./ooooo/.oooo/...oo', 'FPPKLFVGLQKQMF', 52, 52, '4ae5c78df1963b', 0.00007],
  ['.o^../oooo./.oooo/ooooo/..ooo', 'VQKQPVVFPGLMHL', 42, 43, '6034c7f5d2e8ba', 0.000057],
];

export interface Level {
  readonly map: string;
  readonly tiles: string;
  readonly target: number;
  readonly best: number;
  readonly solution: readonly number[];
}

export const LEVELS: readonly Level[] = ROWS.map(([map, tiles, target, best, solution]) => ({
  map,
  tiles,
  target,
  best,
  solution: Array.from(solution, (c) => parseInt(c, 36)),
}));
