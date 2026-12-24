import assert from 'node:assert/strict';
import test from 'node:test';
import type { SessionResponse } from '../api/types';
import { createSessionEndCheck } from './sessionEnd';

const guest: SessionResponse = { user: null, two_factor_pending: false };
const signedIn: SessionResponse = {
  user: { id: 1, display_name: 'Penny user', email: 'user@example.test', language: 'en' },
  two_factor_pending: false,
};

async function countEnds(fetchSession: () => Promise<SessionResponse>): Promise<number> {
  let ends = 0;
  await createSessionEndCheck(fetchSession, () => {
    ends += 1;
  })();
  return ends;
}

test('a guest answer ends the session on the page', async () => {
  assert.equal(await countEnds(async () => guest), 1);
});

test('a refused request alone does not sign out someone who is still signed in', async () => {
  assert.equal(await countEnds(async () => signedIn), 0);
});

test('a failed check does not sign anyone out', async () => {
  assert.equal(await countEnds(async () => Promise.reject(new Error('offline'))), 0);
});

test('several refused requests share one check, and a later one checks again', async () => {
  let checks = 0;
  const check = createSessionEndCheck(async () => {
    checks += 1;
    return signedIn;
  }, () => {});
  await Promise.all([check(), check(), check()]);
  assert.equal(checks, 1);
  await check();
  assert.equal(checks, 2);
});
