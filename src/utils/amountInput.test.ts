import test from 'node:test';
import assert from 'node:assert/strict';
import {
  caretAfterDigits,
  groupedAmount,
  pastedAmount,
  typedAmount,
  withoutEmptyDecimals,
} from './amountInput';

test('typing keeps exact digits and drops only the separators Penny added', () => {
  assert.equal(typedAmount('25000'), '25000');
  assert.equal(typedAmount('1,234,5'), '12345');
  assert.equal(typedAmount('1,23'), '123');
  assert.equal(typedAmount('0012.50'), '12.50');
  assert.equal(typedAmount('.5'), '0.5');
  assert.equal(typedAmount(''), '');
});

test('Arabic digits and separators are accepted', () => {
  assert.equal(typedAmount('٢٥٬٠٠٠'), '25000');
  assert.equal(typedAmount('١٢٫٥'), '12.5');
  assert.equal(typedAmount('۱۲'), '12');
});

test('a comma typed at the end starts the decimals', () => {
  assert.equal(typedAmount('12,'), '12.');
  assert.equal(typedAmount('1,234,'), '1234.');
});

test('anything that would change the amount is refused', () => {
  assert.equal(typedAmount('12.345'), null);
  assert.equal(typedAmount('-5'), null);
  assert.equal(typedAmount('12a'), null);
  assert.equal(typedAmount('1.2.3'), null);
  assert.equal(typedAmount('12345678901234567'), null);
  assert.equal(typedAmount('1.123456', 6), '1.123456');
});

test('a pasted amount is taken exactly or not at all', () => {
  assert.equal(pastedAmount(' 1,250,000.50 '), '1250000.50');
  assert.equal(pastedAmount('١٬٢٥٠'), '1250');
  assert.equal(pastedAmount('12,50'), null);
  assert.equal(pastedAmount('1.250,00'), null);
  assert.equal(pastedAmount('25000 IQD'), null);
});

test('separators appear for reading and the caret stays after the same digit', () => {
  assert.equal(groupedAmount('1250000.5'), '1,250,000.5');
  assert.equal(groupedAmount('12.'), '12.');
  assert.equal(groupedAmount(''), '');
  assert.equal(caretAfterDigits('1,250,000', 4), 5);
  assert.equal(caretAfterDigits('1,250', 0), 0);
});

test('a saved rate is shown without its empty decimals', () => {
  assert.equal(withoutEmptyDecimals('1310.000000'), '1310');
  assert.equal(withoutEmptyDecimals('1310.500000'), '1310.5');
  assert.equal(withoutEmptyDecimals('1300'), '1300');
  assert.equal(withoutEmptyDecimals(''), '');
});
