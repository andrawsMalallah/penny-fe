import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_ICONS, firstVisibleCharacter } from './categoryIcons';

test('a category without an icon shows its first whole character', () => {
  assert.equal(firstVisibleCharacter('  groceries'), 'G');
  assert.equal(firstVisibleCharacter('طعام'), 'ط');
  assert.equal(firstVisibleCharacter('👨‍👩‍👧 Family'), '👨‍👩‍👧');
  assert.equal(firstVisibleCharacter(''), '');
});

test('every offered icon exists', () => {
  assert.equal(Object.keys(CATEGORY_ICONS).length, 24);
  for (const icon of Object.values(CATEGORY_ICONS)) assert.ok(icon);
});
