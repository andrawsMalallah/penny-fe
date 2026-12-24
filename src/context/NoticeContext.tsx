import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { ActionNotice } from '../components/ui/ActionNotice';

interface ShownNotice {
  id: number;
  message: string;
  undo?: () => Promise<unknown>;
}

interface NoticeActions {
  /** Says what was just done. Pass `undo` only for something the server can bring back. */
  showNotice: (message: string, undo?: () => Promise<unknown>) => void;
  /** Keeps the notice within reach of an open dialog. Call the result when the dialog closes. */
  showInDialog: (dialog: HTMLElement) => () => void;
}

// Dialogs are also used before signing in, where nothing shows a notice.
const NoticeContext = createContext<NoticeActions>({
  showNotice: () => {},
  showInDialog: () => () => {},
});

interface NoticeProviderProps {
  /** Leaving this page also leaves its notice behind. */
  page: string;
  /** Something came back, so the page has to load again. */
  onUndone: () => void;
  children: ReactNode;
}

/** Shows one notice at a time at the bottom of the screen; a newer one replaces it. */
export function NoticeProvider({ page, onUndone, children }: NoticeProviderProps) {
  const [notice, setNotice] = useState<ShownNotice | null>(null);
  const [dialogs, setDialogs] = useState<HTMLElement[]>([]);

  const showNotice = useCallback<NoticeActions['showNotice']>((message, undo) => {
    setNotice((current) => ({ id: (current?.id ?? 0) + 1, message, undo }));
  }, []);
  const showInDialog = useCallback<NoticeActions['showInDialog']>((dialog) => {
    setDialogs((open) => [...open, dialog]);
    return () => setDialogs((open) => open.filter((other) => other !== dialog));
  }, []);
  const dismiss = useCallback(() => setNotice(null), []);
  useEffect(() => dismiss, [page, dismiss]);

  const actions = useMemo(() => ({ showNotice, showInDialog }), [showNotice, showInDialog]);
  return (
    <NoticeContext.Provider value={actions}>
      {children}
      {notice && (
        <ActionNotice
          key={notice.id}
          message={notice.message}
          undo={notice.undo}
          dialog={dialogs.at(-1)}
          onUndone={onUndone}
          onDismiss={dismiss}
        />
      )}
    </NoticeContext.Provider>
  );
}

export function useNotice() {
  return useContext(NoticeContext);
}
