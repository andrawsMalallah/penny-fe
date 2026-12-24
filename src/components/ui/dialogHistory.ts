/**
 * Lets the browser's Back button close an open dialog instead of leaving the page behind it.
 * Every open dialog has one extra history entry for the same address; Back removes that entry
 * and the dialog on top is asked to close.
 */

interface HistoryHost {
  history: Pick<History, 'state' | 'pushState' | 'replaceState' | 'go'>;
  /** Runs after the current event, when one dialog has finished replacing another. */
  schedule: (run: () => void) => void;
  /** Runs late enough to notice that the browser had no entry to go back to. */
  scheduleCheck: (run: () => void) => void;
}

const DEPTH_KEY = 'pennyDialogs';

export function createDialogHistory(host: HistoryHost) {
  const openDialogs: Array<{ onBack: () => void }> = [];
  const waitingForClose: Array<() => void> = [];
  let goingBack = false;
  let matchScheduled = false;

  const entryDepth = () => Number(host.history.state?.[DEPTH_KEY] ?? 0);
  const stateWithDepth = (depth: number) => ({ ...host.history.state, [DEPTH_KEY]: depth });

  const scheduleMatch = () => {
    if (matchScheduled) return;
    matchScheduled = true;
    host.schedule(() => {
      matchScheduled = false;
      matchEntriesToDialogs();
    });
  };

  /** Adds or removes history entries until there is one for each open dialog. */
  function matchEntriesToDialogs() {
    if (goingBack) return;
    const missing = openDialogs.length - entryDepth();
    for (let added = 0; added < missing; added += 1) {
      host.history.pushState(stateWithDepth(entryDepth() + 1), '');
    }
    if (missing < 0) {
      goingBack = true;
      host.history.go(missing);
      host.scheduleCheck(() => {
        if (!goingBack) return;
        goingBack = false;
        host.history.replaceState(stateWithDepth(openDialogs.length), '');
        scheduleMatch();
      });
      return;
    }
    if (openDialogs.length === 0) waitingForClose.splice(0).forEach((run) => run());
  }

  return {
    /** Call when a dialog opens. The result must be called once when it closes. */
    opened(onBack: () => void): () => void {
      const dialog = { onBack };
      openDialogs.push(dialog);
      scheduleMatch();
      return () => {
        const index = openDialogs.indexOf(dialog);
        if (index === -1) return;
        openDialogs.splice(index, 1);
        scheduleMatch();
      };
    },

    /** Runs now, or once no dialog entry is left that a changed address could be lost with. */
    whenClosed(run: () => void) {
      if (openDialogs.length === 0 && entryDepth() === 0 && !goingBack) {
        run();
        return;
      }
      waitingForClose.push(run);
      scheduleMatch();
    },

    handlePopState() {
      if (goingBack) {
        goingBack = false;
      } else if (entryDepth() < openDialogs.length) {
        openDialogs[openDialogs.length - 1].onBack();
      }
      // A dialog that stayed open gets its entry back; a leftover entry is skipped.
      scheduleMatch();
    },
  };
}

export const dialogHistory = createDialogHistory({
  history: typeof window === 'undefined' ? ({ state: null } as History) : window.history,
  schedule: (run) => window.setTimeout(run, 0),
  scheduleCheck: (run) => window.setTimeout(run, 500),
});

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', dialogHistory.handlePopState);
}
