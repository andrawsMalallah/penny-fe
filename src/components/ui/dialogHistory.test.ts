import test from 'node:test';
import assert from 'node:assert/strict';
import { createDialogHistory } from './dialogHistory';

/** A browser history with real entries, whose Back only takes effect later, as in a browser. */
function fakeBrowser() {
  const entries: Array<{ state: unknown }> = [{ state: null }];
  let position = 0;
  let queue: Array<() => void> = [];
  let onPop = () => {};
  const history = {
    get state() {
      return entries[position].state;
    },
    pushState(state: unknown) {
      entries.splice(position + 1);
      entries.push({ state });
      position += 1;
    },
    replaceState(state: unknown) {
      entries[position] = { state };
    },
    go(delta: number) {
      queue.push(() => {
        position = Math.max(0, position + delta);
        onPop();
      });
    },
  };
  const settle = () => {
    while (queue.length) {
      const run = queue.shift()!;
      run();
    }
  };
  const dialogs = createDialogHistory({
    history,
    schedule: (run) => queue.push(run),
    scheduleCheck: () => {},
  });
  onPop = dialogs.handlePopState;
  return {
    dialogs,
    settle,
    history,
    back: () => {
      history.go(-1);
      settle();
    },
    position: () => position,
  };
}

test('Back closes only the dialog on top', () => {
  const browser = fakeBrowser();
  const closed: string[] = [];
  const closeForm = browser.dialogs.opened(() => { closed.push('form'); closeForm(); });
  const closePicker = browser.dialogs.opened(() => { closed.push('picker'); closePicker(); });
  browser.settle();
  assert.equal(browser.position(), 2);
  browser.back();
  assert.deepEqual(closed, ['picker']);
  browser.back();
  assert.deepEqual(closed, ['picker', 'form']);
  assert.equal(browser.position(), 0);
});

test('closing with a button removes the added history entry', () => {
  const browser = fakeBrowser();
  const close = browser.dialogs.opened(() => assert.fail('nobody pressed Back'));
  browser.settle();
  close();
  browser.settle();
  assert.equal(browser.position(), 0);
});

test('a dialog that refuses to close stays protected from the next Back', () => {
  const browser = fakeBrowser();
  let presses = 0;
  browser.dialogs.opened(() => { presses += 1; });
  browser.settle();
  browser.back();
  browser.back();
  assert.equal(presses, 2);
  assert.equal(browser.position(), 1);
});

test('one dialog replacing another keeps a single entry and leaves the new one open', () => {
  const browser = fakeBrowser();
  const closeFirst = browser.dialogs.opened(() => {});
  browser.settle();
  let secondClosed = false;
  closeFirst();
  browser.dialogs.opened(() => { secondClosed = true; });
  browser.settle();
  assert.equal(secondClosed, false);
  assert.equal(browser.position(), 1);
});

test('an entry left behind by a page change is skipped on the way back', () => {
  const browser = fakeBrowser();
  const close = browser.dialogs.opened(() => {});
  browser.settle();
  // A link inside the dialog opens another page, which adds its own entry.
  close();
  browser.history.pushState(null);
  browser.settle();
  assert.equal(browser.position(), 2);
  browser.back();
  assert.equal(browser.position(), 0);
});

test('work that changes the address waits until the dialog entry is gone', () => {
  const browser = fakeBrowser();
  const close = browser.dialogs.opened(() => {});
  browser.settle();
  let changedAt = -1;
  close();
  browser.dialogs.whenClosed(() => { changedAt = browser.position(); });
  assert.equal(changedAt, -1);
  browser.settle();
  assert.equal(changedAt, 0);
  let ranAtOnce = false;
  browser.dialogs.whenClosed(() => { ranAtOnce = true; });
  assert.equal(ranAtOnce, true);
});
