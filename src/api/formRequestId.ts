import { generateRequestId } from './client';

/**
 * Holds one request ID for as long as a create form stays open.
 *
 * A save can succeed even when its response is lost. Sending the same ID again lets the
 * backend return the saved record, or report a conflict if the entry was edited, instead
 * of recording the money twice.
 */
export function createFormRequestId(generate: () => Promise<string> = generateRequestId) {
  let current: string | null = null;
  return {
    get: async (): Promise<string> => (current ??= await generate()),
    /** Call when the form opens, so a deliberate repeat is saved as its own record. */
    startNewEntry: (): void => {
      current = null;
    },
  };
}
