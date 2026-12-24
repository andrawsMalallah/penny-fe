/** Marks browser history entries that were opened from another page of the app. */
const HAS_PREVIOUS_PAGE = 'pennyHasPreviousPage';

/** Opens a page and remembers, also after a refresh, that there is one to go back to. */
export function openPage(hash: string): void {
  window.location.hash = hash;
  window.history.replaceState({ [HAS_PREVIOUS_PAGE]: true }, '');
}

/** Returns to the page before this one. A page opened from a link has none and opens the other. */
export function goBackOrOpen(hash: string): void {
  if (window.history.state?.[HAS_PREVIOUS_PAGE]) window.history.back();
  else openPage(hash);
}
