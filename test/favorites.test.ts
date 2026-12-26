import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFavorites } from '../src/pages/menu/favorites.ts';

void test('favorites keep the order they were starred in, and unknown games are left out', () => {
  const known = ['liquid', 'knots', 'ants'];
  assert.deepEqual(readFavorites(['ants', 'gone', 'liquid'], known), ['ants', 'liquid']);
  assert.deepEqual(readFavorites(['ants', 'ants'], known), ['ants']);
  for (const bad of [null, 3, 'ants', { a: 1 }, [4, null]]) assert.deepEqual(readFavorites(bad, known), []);
});
