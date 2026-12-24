import type { useSaving } from '../../utils/useSaving';

/** Leaves out the general message when a field already shows it. */
export function withErrorsInFields(saving: ReturnType<typeof useSaving>, fields: string[]) {
  return fields.some((field) => saving.fieldErrors[field]) ? { ...saving, error: null } : saving;
}
