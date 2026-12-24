import test from 'node:test';
import assert from 'node:assert/strict';
import { joinDetails } from './joinDetails';

test('details keep their own direction and empty ones are left out', () => {
  assert.equal(
    joinDetails(['Cash wallet', null, '', false, undefined, '24 كانون الأول']),
    '\u2068Cash wallet\u2069 · \u206824 كانون الأول\u2069'
  );
  assert.equal(joinDetails([null, '']), '');
});
