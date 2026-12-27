import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bot } from '../src/games/bounce/bot.ts';
import { deal, firstFloor } from '../src/games/bounce/deal.ts';
import {
  BOOST,
  CYCLE,
  FRAGILE,
  GAP,
  HIDER,
  PART_ANGLE,
  PARTS,
  SOLID,
  SPIKE,
  harmful,
  liftOf,
  opening,
  underOpening,
  type Blueprint,
  type Floor,
} from '../src/games/bounce/floor.ts';
import { PATTERNS } from '../src/games/bounce/patterns.ts';
import { oriented, type Pattern } from '../src/games/bounce/shapes.ts';
import { BURNS_AT, DROP, Tower, partAt, touchedAt, type Happening, type Kind } from '../src/games/bounce/rules.ts';
import { rng } from '../src/lib/rng.ts';

const STEP = 1 / 120;

function floors(seed: number, count: number): Floor[] {
  const random = rng(seed);
  const list = [firstFloor()];
  for (let i = 1; i < count; i++) list.push(deal(random, list[i - 1] ?? firstFloor()));
  return list;
}

function run(tower: Tower, seconds: number): Happening[] {
  const seen: Happening[] = [];
  for (let i = 0; i < seconds / STEP; i++) {
    tower.step(STEP);
    seen.push(...tower.happenings.splice(0));
  }
  return seen;
}

function until(tower: Tower, kind: Kind): Happening {
  for (let i = 0; i < 5 / STEP; i++) {
    tower.step(STEP);
    const found = tower.happenings.splice(0).find((h) => h.kind === kind);
    if (found) return found;
  }
  assert.fail(`no ${kind}`);
}

const aim = (tower: Tower, floor: Floor, local: number): void => {
  tower.spin = -local - floor.angle;
};

function paint(tower: Tower, part: number, level = tower.level): Floor {
  const floor = tower.floor(level);
  floor.parts.fill(part);
  return floor;
}

const gapCentre = (floor: Blueprint): number => (floor.gapAt + floor.wide / 2) * PART_ANGLE;

const wideOpening = (parts: readonly number[]): boolean =>
  parts.some((p, k) => opening(p) && opening(parts[(k + 1) % PARTS]));

function assertSafeBelow(above: Blueprint, floor: Blueprint, where: string): void {
  assert.ok(wideOpening(floor.parts), `${where} has no way down`);
  if (above.turn || floor.turn) assert.ok(!floor.parts.some(harmful), `${where} turns with harm`);
  for (let p = 0; p < PARTS; p++)
    if (underOpening(above.parts, p)) assert.ok(!harmful(floor.parts[p]), `${where} harms under an opening`);
}

void test('every floor has a wide way down, and nothing harmful waits under it', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const list = floors(seed, 150);
    for (const [i, floor] of list.entries()) {
      const above = list[i - 1];
      if (above) assertSafeBelow(above, floor, `seed ${seed} floor ${i}`);
    }
  }
});

void test('a ball that follows the gaps gets down every tower', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const tower = new Tower(rng(seed));
    for (let i = 0; i < 60 / STEP && tower.level < 80; i++) {
      const floor = tower.floor(tower.level);
      aim(tower, floor, gapCentre(floor));
      tower.step(STEP);
      tower.happenings.length = 0;
    }
    assert.ok(!tower.dead, `seed ${seed}`);
    assert.ok(tower.level >= 80, `seed ${seed}`);
  }
});

void test('all the new things are met early', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const list = floors(seed, 80);
    const first = (wanted: (floor: Floor) => boolean): number => list.findIndex(wanted);
    assert.equal(
      first((f) => f.parts.includes(BOOST)),
      3,
    );
    const met = [SPIKE, FRAGILE, HIDER].map((kind) => first((f) => f.parts.includes(kind)));
    met.push(first((f) => f.turn !== 0));
    for (const at of met) assert.ok(at > 0 && at <= 42, `seed ${seed} waits until ${met.join(' ')}`);
  }
});

void test('hiding spikes rest, warn and then rise', () => {
  const floor = { ...firstFloor(), phase: 0 };
  assert.deepEqual(
    [0, 1.2, 2, CYCLE].map((time) => liftOf(floor, time)),
    ['down', 'warn', 'up', 'down'],
  );
});

void test('spikes are forgiving at their edges and deadly in the middle', () => {
  const floor = firstFloor();
  floor.parts[8] = SPIKE;
  assert.equal(partAt(floor, touchedAt(floor, 8.5 * PART_ANGLE, 0)), SPIKE);
  assert.equal(partAt(floor, touchedAt(floor, 8 * PART_ANGLE + 0.02, 0)), SOLID);
});

void test('a floor that is bounced on too long burns the ball', () => {
  const tower = new Tower(rng(1));
  tower.level = 1;
  tower.y = -2;
  paint(tower, SOLID);
  const seen = run(tower, 6);
  assert.equal(seen.filter((h) => h.kind === 'land').length, BURNS_AT - 1);
  assert.equal(seen.at(-1)?.kind, 'burn');
  assert.ok(tower.dead);
});

void test('held points stay over the first bounce and are lost on the second', () => {
  const tower = new Tower(rng(1));
  tower.held = 20;
  paint(tower, SOLID);
  until(tower, 'land');
  assert.equal(tower.held, 20);
  assert.equal(until(tower, 'lose').amount, 20);
  assert.equal(tower.held, 0);
});

void test('leaving a floor through a gap after one bounce banks the held points', () => {
  const tower = new Tower(rng(1));
  tower.held = 20;
  paint(tower, SOLID);
  until(tower, 'land');
  paint(tower, GAP);
  assert.equal(until(tower, 'bank').points, 20);
  assert.equal(tower.held, 2);
});

void test('a fall without landing keeps adding to the held points', () => {
  const tower = new Tower(rng(1));
  paint(tower, GAP);
  paint(tower, GAP, 1);
  paint(tower, SOLID, 2);
  const seen = run(tower, 0.7);
  assert.equal(
    seen.filter((h) => h.kind === 'pass').reduce((sum, h) => sum + h.points, 0),
    2,
  );
  assert.equal(tower.held, 6);
  assert.ok(seen.every((h) => h.kind !== 'bank'));
});

void test('a multiplier part doubles the held points and the points after it', () => {
  const tower = new Tower(rng(1));
  tower.held = 10;
  paint(tower, BOOST);
  until(tower, 'boost');
  assert.equal(tower.held, 20);
  assert.equal(tower.boost, 2);
  paint(tower, GAP);
  const passed = until(tower, 'pass');
  assert.equal(passed.points, 2);
  paint(tower, SOLID);
  for (let i = 0; i < 7 / STEP; i++) {
    tower.bounces = 0;
    tower.step(STEP);
  }
  assert.equal(tower.boost, 1);
});

void test('a fragile part breaks on the first landing', () => {
  const tower = new Tower(rng(1));
  paint(tower, FRAGILE);
  until(tower, 'crack');
  until(tower, 'pass');
  assert.equal(tower.level, 1);
});

void test('three floors in one fall ignite the ball and burn through spikes', () => {
  const tower = new Tower(rng(1));
  for (let level = 0; level < 3; level++) paint(tower, GAP, level);
  paint(tower, SPIKE, 3);
  paint(tower, SPIKE, 4);
  assert.equal(until(tower, 'ignite').amount, 2);
  const held = 2 + 4 + 6;
  until(tower, 'smash');
  assert.equal(tower.held, held * 2 + 8);
  assert.equal(tower.level, 4);
  until(tower, 'land');
  assert.ok(!tower.dead);
});

void test('longer falls multiply more', () => {
  const tower = new Tower(rng(1));
  const power = [3, 4, 5, 6, 7].map((streak) => {
    tower.streak = streak;
    return tower.power;
  });
  assert.deepEqual(power, [2, 2, 3, 3, 4]);
});

const THUMB = 3.4;

function toward(tower: Tower, floor: Floor): number {
  const spin = -gapCentre(floor) - floor.angle;
  return Math.atan2(Math.sin(spin - tower.spin), Math.cos(spin - tower.spin));
}

function follows(tower: Tower, start: number): boolean {
  tower.level = start;
  tower.y = -start * DROP + 1.2;
  tower.vy = tower.streak = tower.bounces = 0;
  tower.turn(toward(tower, tower.floor(start)));
  for (let i = 0; i < 4 / STEP && !tower.dead; i++) {
    const need = toward(tower, tower.floor(tower.level));
    if (tower.streak > 0) tower.turn(Math.max(-THUMB * STEP, Math.min(THUMB * STEP, need)));
    else tower.turn(need);
    tower.step(STEP);
    const seen = tower.happenings.splice(0);
    if (seen.some((h) => h.kind === 'ignite')) return true;
    if (tower.level > start && seen.some((h) => h.kind === 'land')) return false;
  }
  return false;
}

const RUNNING = new Set(PATTERNS.filter((p) => p.run).map((p) => p.name));

const starts = (list: readonly Floor[]): number[] =>
  list.flatMap((floor, level) => (level && floor.pattern !== list[level - 1]?.pattern ? [level] : []));

void test('a pattern that a thumb can fall along comes early and keeps coming', () => {
  const APART = 30;
  for (let seed = 1; seed <= 200; seed++) {
    const tower = new Tower(rng(seed));
    const list = floors(seed, 200);
    let last = 0;
    for (const level of starts(list)) {
      if (!RUNNING.has(list[level]?.pattern ?? '')) continue;
      assert.ok(level - last <= (last ? APART : 2), `seed ${seed} has none before floor ${level}`);
      assert.ok(follows(tower, level), `seed ${seed} cannot follow ${list[level]?.pattern} at floor ${level}`);
      last = level;
    }
    assert.ok(200 - last <= APART, `seed ${seed} runs out after floor ${last}`);
  }
});

const HARDNESS = [0, 1, 2, 3] as const;

function built(pattern: Pattern, seed: number, hard: number): Blueprint[] {
  const start = seed % PARTS;
  return pattern.build(rng(seed), hard).map((floor) => oriented(floor, start, seed % 3 ? 1 : -1));
}

function each(check: (pattern: Pattern, list: Blueprint[], hard: number, where: string) => void): void {
  for (const pattern of PATTERNS)
    for (const hard of HARDNESS)
      for (let seed = 1; seed <= 40; seed++)
        check(pattern, built(pattern, seed, hard), hard, `${pattern.name} ${hard} seed ${seed}`);
}

void test('every pattern at every difficulty is a group with a safe way down', () => {
  each((_, list, __, where) => {
    assert.ok(list.length >= 4 && list.length <= 10, where);
    for (const [i, floor] of list.entries()) {
      const above = list[i - 1];
      if (above) assertSafeBelow(above, floor, `${where} floor ${i}`);
      else assert.ok(wideOpening(floor.parts), where);
    }
  });
});

void test('every falling pattern at every difficulty ignites at thumb speed', () => {
  each((pattern, list, _, where) => {
    if (!pattern.run) return;
    const tower = new Tower(rng(1));
    list.forEach((plan, i) => {
      const floor = tower.floor(i + 1);
      floor.parts.splice(0, PARTS, ...plan.parts);
      Object.assign(floor, { gapAt: plan.gapAt, wide: plan.wide });
    });
    assert.ok(follows(tower, 1), where);
  });
});

const turned = (parts: readonly number[], by: number): number[] =>
  parts.map((_, i) => parts[(((i - by) % PARTS) + PARTS) % PARTS] ?? GAP);

const steps = (list: readonly Blueprint[]): number[] =>
  list.slice(1).map((floor, i) => (floor.gapAt - (list[i]?.gapAt ?? 0) + PARTS) % PARTS);

const tally = (parts: readonly number[], kind: number): number => parts.filter((p) => p === kind).length;

function promised(name: string, check: (list: Blueprint[], hard: number) => void): void {
  each((pattern, list, hard) => {
    if (pattern.name === name) check(list, hard);
  });
}

function sameShapeTurning(list: readonly Blueprint[]): void {
  const [step = 0] = steps(list);
  assert.notEqual(step, 0);
  for (const [i, floor] of list.entries()) assert.deepEqual(floor.parts, turned(list[0]?.parts ?? [], i * step));
}

void test('stairs are one mostly filled shape turned by one step', () => {
  for (const name of ['staircase', 'spike stairs'])
    promised(name, (list) => {
      sameShapeTurning(list);
      const open = tally(list[0]?.parts ?? [], GAP);
      assert.ok(open >= 3 && open <= 5);
    });
  promised('staircase', (list) => {
    assert.ok(list.every((f) => f.parts.every((p) => p === GAP || p === SOLID)));
  });
  promised('spike stairs', (list) => {
    assert.ok(list.every((f) => tally(f.parts, SPIKE) >= 3));
  });
});

void test('shafts, zigzags and half moons keep their places', () => {
  promised('shaft', (list) => {
    assert.ok(steps(list).every((step) => step === 0));
    assert.ok(list.every((f) => tally(f.parts, SPIKE) >= 4));
  });
  promised('zigzag', (list) => {
    assert.ok(list.every((f, i) => f.gapAt === list[i % 2]?.gapAt));
    assert.notEqual(list[0]?.gapAt, list[1]?.gapAt);
  });
  promised('half moons', (list) => {
    assert.ok(steps(list).every((step) => step === PARTS / 2));
    assert.ok(list.every((f) => f.wide >= 6));
  });
});

void test('windows, carousels and blinkers move in step', () => {
  promised('windows', (list) => {
    sameShapeTurning(list);
    const edges = list[0]?.parts.filter((p, i, all) => p === GAP && all[(i + PARTS - 1) % PARTS] !== GAP).length;
    assert.equal(edges, 3);
  });
  promised('carousel', (list) => {
    assert.ok(list.every((f) => f.turn !== 0));
  });
  promised('blinkers', (list) => {
    assert.ok(list.every((f) => tally(f.parts, HIDER) >= 4));
    assert.equal(new Set(list.map((f) => f.phase.toFixed(2))).size, list.length);
  });
});

void test('glass stacks, funnels and forks do what they say', () => {
  promised('glass stack', (list) => {
    assert.ok(list.every((f) => tally(f.parts, FRAGILE) === 5 && tally(f.parts, GAP) === 0));
    assert.ok(list.every((f) => f.gapAt === list[0]?.gapAt));
  });
  promised('funnel', (list) => {
    const widths = list.slice(0, -1).map((f) => f.wide);
    assert.deepEqual(
      widths,
      [...widths].sort((a, b) => b - a),
    );
    assert.ok(list.at(-1)?.parts.includes(BOOST));
  });
  promised('fork', (list) => {
    assert.ok(list.slice(0, -1).every((f) => tally(f.parts, GAP) === 5 && f.parts.includes(SPIKE)));
    assert.ok(list.at(-1)?.parts.includes(BOOST));
  });
});

void test('patterns vary, never twice in a row, and the same seed builds the same tower', () => {
  const met = new Set<string>();
  for (let seed = 1; seed <= 100; seed++) {
    const list = floors(seed, 200);
    assert.deepEqual(list, floors(seed, 200));
    const names = starts(list)
      .map((level) => list[level]?.pattern ?? '')
      .filter((name) => name !== 'calm');
    for (const [i, name] of names.entries()) assert.notEqual(name, names[i - 1], `seed ${seed}`);
    for (const name of names) met.add(name);
    assert.equal(names[0], 'staircase');
  }
  assert.equal(met.size, PATTERNS.length);
});

function botRun(seed: number, skill: number, seconds: number): [score: number, time: number, floors: number] {
  const tower = new Tower(rng(seed));
  const bot = new Bot();
  bot.begin(seed * 7);
  let score = 0;
  for (let i = 0; i < seconds / STEP && !tower.dead; i++) {
    bot.act(tower, skill, STEP);
    tower.step(STEP);
    for (const h of tower.happenings.splice(0)) score += h.points;
  }
  return [score, tower.time, tower.level];
}

void test('the same seed gives the same run, and better players last and score more', () => {
  assert.deepEqual(botRun(5, 1, 120), botRun(5, 1, 120));
  const middle = (skill: number, pick: 0 | 1): number => {
    const runs = Array.from({ length: 41 }, (_, i) => botRun(i + 1, skill, 300)[pick]);
    return runs.sort((a, b) => a - b)[20] ?? 0;
  };
  assert.ok(middle(0, 1) < 15);
  assert.ok(middle(0.5, 1) > 22 && middle(0.5, 1) < 45);
  assert.ok(middle(1, 1) > 100);
  assert.ok(middle(1, 0) > middle(0.5, 0) * 5);
});

void test('multiplier tiles come at least every eighth floor on average', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const list = floors(seed, 200);
    const count = list.filter((f) => f.parts.includes(BOOST)).length;
    assert.ok(count >= 25, `seed ${seed} has ${count} in 200 floors`);
  }
});
