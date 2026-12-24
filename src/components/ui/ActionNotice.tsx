import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, RotateCcw, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';

/** Long enough to read a few words. */
const SHOWN_FOR_MS = 4000;

interface ActionNoticeProps {
  message: string;
  undo?: () => Promise<unknown>;
  /** An open dialog that would otherwise cover the notice. It looks the same there. */
  dialog?: HTMLElement;
  onUndone: () => void;
  onDismiss: () => void;
}

/**
 * Says what was just done. With Undo it stays until it is used or closed, because this is the
 * only place where a deletion can be undone; without it, it leaves by itself.
 */
export function ActionNotice({ message, undo, dialog, onUndone, onDismiss }: ActionNoticeProps) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [undone, setUndone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canUndo = Boolean(undo) && !undone;

  useEffect(() => {
    if (canUndo) return;
    const timer = window.setTimeout(onDismiss, SHOWN_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [canUndo, onDismiss]);

  const handleUndo = async () => {
    setBusy(true);
    setError(null);
    try {
      await undo?.();
      setUndone(true);
      onUndone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  // Page animations would otherwise tie a fixed element to the page instead of the screen.
  return createPortal(
    <div role="status" className="penny-action-notice">
      {!canUndo && <Check className="w-[18px] h-[18px] shrink-0 me-1.5" aria-hidden="true" />}
      <div className="flex-1 min-w-0 text-sm font-medium">
        <p className="break-words">{undone ? t.notices.undone : message}</p>
        {error && <p role="alert" className="mt-1 font-semibold">{error}</p>}
      </div>
      {canUndo && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleUndo()}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl text-sm font-bold hover:underline disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{busy ? t.common.loading : t.common.undo}</span>
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        aria-label={t.common.close}
        onClick={onDismiss}
        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl disabled:opacity-50 shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>,
    dialog ?? document.body
  );
}
