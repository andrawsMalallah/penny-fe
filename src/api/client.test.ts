import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { ApiError, apiRequest, clearCsrfToken, onRejectedRequest } from './client';
import { authApi } from './endpoints';

const originalFetch = globalThis.fetch;
const page = globalThis as unknown as { document?: { documentElement: { lang: string } } };

interface SentRequest {
  path: string;
  headers: Headers;
}

/** Answer CSRF requests with numbered tokens and everything else with the given response. */
function fakeServer(status: number, body: unknown = {}): SentRequest[] {
  const sent: SentRequest[] = [];
  let tokens = 0;
  globalThis.fetch = async (input, init) => {
    const path = String(input);
    sent.push({ path, headers: new Headers(init?.headers) });
    if (path.endsWith('/csrf/')) return Response.json({ csrf_token: `token-${++tokens}` });
    return status === 204 ? new Response(null, { status }) : Response.json(body, { status });
  };
  return sent;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete page.document;
  clearCsrfToken();
});

test('requests ask for errors in the language of the page', async () => {
  const sent = fakeServer(200);
  page.document = { documentElement: { lang: 'ar' } };
  await apiRequest('/api/v1/settings/');
  page.document.documentElement.lang = 'en';
  await apiRequest('/api/v1/settings/');
  assert.deepEqual(sent.map((request) => request.headers.get('Accept-Language')), ['ar', 'en']);
});

test('an error without details is shown in the language of the page', async () => {
  fakeServer(400);
  page.document = { documentElement: { lang: 'ar' } };
  await assert.rejects(apiRequest('/api/v1/settings/'), (error: ApiError) =>
    /[\u0600-\u06ff]/.test(error.message)
  );
});

test('only a refused request reports that the session may have ended', async () => {
  let reports = 0;
  const stopListening = onRejectedRequest(() => {
    reports += 1;
  });
  for (const status of [400, 401, 409, 500]) {
    fakeServer(status);
    await assert.rejects(apiRequest('/api/v1/accounts/'));
  }
  assert.equal(reports, 0);
  fakeServer(403);
  await assert.rejects(apiRequest('/api/v1/accounts/'));
  assert.equal(reports, 1);
  stopListening();
  await assert.rejects(apiRequest('/api/v1/accounts/'));
  assert.equal(reports, 1);
});

test('the next save after a session renewal uses a fresh security token', async () => {
  const proof = { password: 'example', otp: '000000', recovery: false };
  const renewals: Array<[number, () => Promise<unknown>]> = [
    [200, () => authApi.enableTwoFactor('000000')],
    [204, () => authApi.disableTwoFactor(proof)],
    [200, () => authApi.regenerateRecoveryCodes(proof)],
    [204, () => authApi.changePassword({ current_password: 'old', new_password: 'new', otp: '', recovery: false })],
  ];
  for (const [status, renewSession] of renewals) {
    clearCsrfToken();
    const sent = fakeServer(status, { recovery_codes: [] });
    await renewSession();
    await apiRequest('/api/v1/settings/', { method: 'POST', body: {} });
    const saves = sent.filter((request) => !request.path.endsWith('/csrf/'));
    assert.deepEqual(
      saves.map((request) => request.headers.get('X-CSRFToken')),
      ['token-1', 'token-2']
    );
  }
});
