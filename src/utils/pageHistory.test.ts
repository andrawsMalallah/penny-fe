import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { goBackOrOpen, openPage } from './pageHistory';

/** Only what a browser window does with addresses and history entries. */
function openWindowAt(hash: string) {
  const entries: Array<{ hash: string; state: unknown }> = [{ hash, state: null }];
  let position = 0;
  const fakeWindow = {
    location: {
      get hash() { return entries[position].hash; },
      set hash(next: string) {
        entries.splice(position + 1);
        entries.push({ hash: next, state: null });
        position += 1;
      },
    },
    history: {
      get state() { return entries[position].state; },
      replaceState: (state: unknown) => { entries[position].state = state; },
      back: () => { position -= 1; },
    },
  };
  Object.assign(globalThis, { window: fakeWindow });
  return fakeWindow;
}

afterEach(() => { Reflect.deleteProperty(globalThis, 'window'); });

test('the back button returns to wherever the page was opened from', () => {
  const browser = openWindowAt('#overview');
  openPage('#debts/4');
  goBackOrOpen('#debts');
  assert.equal(browser.location.hash, '#overview');
});

test('it goes back one page at a time', () => {
  const browser = openWindowAt('#overview');
  openPage('#activity?kind=debt_in');
  openPage('#debts/4');
  goBackOrOpen('#debts');
  assert.equal(browser.location.hash, '#activity?kind=debt_in');
});

test('a page opened from a link goes to its usual page instead of leaving the app', () => {
  const browser = openWindowAt('#debts/4');
  goBackOrOpen('#debts');
  assert.equal(browser.location.hash, '#debts');
});
