import { useEffect, useRef, useState } from 'react';
import type { PaginatedResponse } from '../../api/types';
import { loadAllPages } from '../../utils/loadPages';

export type LoadChoicePage<T> = (page: number) => Promise<PaginatedResponse<T>>;

export interface ChoiceList<T> {
  rows: T[];
  loading: boolean;
  failed: boolean;
  retry: () => void;
}

/** Every record to choose from, kept only while the form or filter is on screen. */
export function useAllChoices<T>(loadPage: LoadChoicePage<T>): ChoiceList<T> {
  const loadPageRef = useRef(loadPage);
  loadPageRef.current = loadPage;
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    loadAllPages((page) => loadPageRef.current(page))
      .then((loaded) => { if (active) setRows(loaded); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  return { rows, loading, failed, retry: () => setAttempt((count) => count + 1) };
}

/**
 * The chosen record, looked up on its own when the list leaves it out, such as an archived
 * category on an old entry. It is put first in the choices so that it stays selectable.
 */
export function useSelectedChoice<T extends { id: number }>(
  list: ChoiceList<T>,
  value: string,
  getById?: (id: number) => Promise<T>
): { selected: T | null; choices: T[] } {
  const getByIdRef = useRef(getById);
  getByIdRef.current = getById;
  const [unlisted, setUnlisted] = useState<T | null>(null);
  const listed = list.rows.find((option) => String(option.id) === value) ?? null;
  const isMissing = Boolean(value) && !listed && !list.loading;

  useEffect(() => {
    if (!isMissing || !getByIdRef.current) return;
    let active = true;
    getByIdRef.current(Number(value))
      .then((option) => { if (active) setUnlisted(option); })
      .catch(() => { if (active) setUnlisted(null); });
    return () => { active = false; };
  }, [value, isMissing]);

  const found = unlisted && String(unlisted.id) === value ? unlisted : null;
  return {
    selected: listed ?? found,
    choices: !listed && found ? [found, ...list.rows] : list.rows,
  };
}
