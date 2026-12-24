import type { LanguageCode } from '../api/types';

/** The language on screen, for code outside React such as the API client. */
export function pageLanguage(): LanguageCode {
  return globalThis.document?.documentElement.lang === 'ar' ? 'ar' : 'en';
}
