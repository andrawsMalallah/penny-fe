const ISOLATE_START = '\u2068';
const ISOLATE_END = '\u2069';

/**
 * Joins short details with a dot, leaving out the empty ones.
 *
 * Each part keeps its own direction. Without that, an English account name pulls
 * the day of an Arabic date after it to the wrong side.
 */
export function joinDetails(parts: Array<string | null | undefined | false>): string {
  return parts
    .filter(Boolean)
    .map((part) => `${ISOLATE_START}${part}${ISOLATE_END}`)
    .join(' · ');
}
