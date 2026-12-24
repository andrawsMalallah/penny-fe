import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { clearResetStep, readResetStep, rememberCodeAccepted, rememberCodeSent } from './resetStep';

const TEN_MINUTES = 10 * 60 * 1000;
let stored: Map<string, string>;

function useStorage(storage: unknown) {
  Object.defineProperty(globalThis, 'sessionStorage', { value: storage, configurable: true });
}

beforeEach(() => {
  stored = new Map();
  useStorage({
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  });
});

test('a refresh while waiting for the code returns to the code screen', () => {
  assert.equal(readResetStep(0), null);
  rememberCodeSent(0);
  assert.equal(readResetStep(TEN_MINUTES - 1), 'forgot-verify');
});

test('a refresh after the code was accepted returns to the new password screen', () => {
  rememberCodeSent(0);
  rememberCodeAccepted(60_000);
  assert.equal(readResetStep(60_000), 'forgot-complete');
});

test('accepting the code does not extend its ten minutes', () => {
  rememberCodeSent(0);
  rememberCodeAccepted(TEN_MINUTES - 1);
  assert.equal(readResetStep(TEN_MINUTES), null);
});

test('leaving the reset forgets the step', () => {
  rememberCodeSent(0);
  clearResetStep();
  assert.equal(readResetStep(0), null);
  assert.equal(stored.size, 0);
});

test('damaged or blocked storage falls back to sign-in', () => {
  rememberCodeSent(0);
  for (const key of stored.keys()) stored.set(key, '{"step":"unknown"');
  assert.equal(readResetStep(0), null);

  const blocked = () => {
    throw new Error('Storage is blocked');
  };
  useStorage({ getItem: blocked, setItem: blocked, removeItem: blocked });
  rememberCodeSent(0);
  rememberCodeAccepted(0);
  clearResetStep();
  assert.equal(readResetStep(0), null);
});
