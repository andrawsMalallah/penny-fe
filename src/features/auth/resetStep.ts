/**
 * Reading the emailed code means leaving Penny, and phones often reload the page on return.
 * This remembers which reset screen to reopen in this tab, never the code or a password.
 */
export type ResetStep = 'forgot-verify' | 'forgot-complete';

const RESET_STEP_KEY = 'penny.reset-step';
// Matches the server's code lifetime, after which neither screen can succeed.
const RESET_LIFETIME_MS = 10 * 60 * 1000;

function write(step: ResetStep, expiresAt: number): void {
  try {
    sessionStorage.setItem(RESET_STEP_KEY, JSON.stringify({ step, expiresAt }));
  } catch {
    // Without storage the reset still works until the page reloads.
  }
}

function readSaved(now: number): { step: ResetStep; expiresAt: number } | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(RESET_STEP_KEY) ?? 'null');
    const known = saved?.step === 'forgot-verify' || saved?.step === 'forgot-complete';
    return known && saved.expiresAt > now ? saved : null;
  } catch {
    return null;
  }
}

export function rememberCodeSent(now = Date.now()): void {
  write('forgot-verify', now + RESET_LIFETIME_MS);
}

export function rememberCodeAccepted(now = Date.now()): void {
  write('forgot-complete', readSaved(now)?.expiresAt ?? now + RESET_LIFETIME_MS);
}

export function readResetStep(now = Date.now()): ResetStep | null {
  return readSaved(now)?.step ?? null;
}

export function clearResetStep(): void {
  try {
    sessionStorage.removeItem(RESET_STEP_KEY);
  } catch {
    // Ignore storage error
  }
}
