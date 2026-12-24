import type { SessionResponse } from '../api/types';

/**
 * A refused request may only mean an old security token, so ask the server before
 * showing the sign-in page. Requests refused together share one check.
 */
export function createSessionEndCheck(
  fetchSession: () => Promise<SessionResponse>,
  onEnded: () => void
): () => Promise<void> {
  let runningCheck: Promise<void> | null = null;

  const check = async () => {
    try {
      const session = await fetchSession();
      if (!session.user) onEnded();
    } catch {
      // A failed check cannot prove that the session ended.
    } finally {
      runningCheck = null;
    }
  };

  return () => {
    runningCheck ??= check();
    return runningCheck;
  };
}
