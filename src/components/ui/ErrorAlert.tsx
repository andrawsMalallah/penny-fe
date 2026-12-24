import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ApiError } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { Button } from './Button';

interface ErrorAlertProps {
  error: unknown;
  onRefreshConflict?: () => void;
  onRetry?: () => void;
}

export function ErrorAlert({ error, onRefreshConflict, onRetry }: ErrorAlertProps) {
  const { t } = useI18n();
  if (!error) return null;

  const isConflict = error instanceof ApiError && error.isConflict;
  const isUnavailable = error instanceof ApiError && error.isServiceUnavailable;
  const message = isUnavailable
    ? t.common.serviceUnavailable
    : error instanceof Error
      ? error.message
      : String(error);
  const onTryAgain = isConflict ? onRefreshConflict : onRetry;

  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-3 text-sm flex items-start gap-3 ${
        isConflict
          ? 'border-warn-line bg-warn-soft text-warn'
          : 'border-danger-line bg-danger-soft text-danger'
      }`}
    >
      <AlertTriangle className="w-[18px] h-[18px] mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {isConflict && <p className="font-semibold">{t.common.conflictTitle}</p>}
        <p className="break-words">{isConflict ? t.common.conflictMessage : message}</p>
        {onTryAgain && (
          <Button variant="outline" icon={RefreshCw} onClick={onTryAgain} className="mt-2.5 bg-surface">
            {isConflict ? t.common.refreshRecord : t.common.retry}
          </Button>
        )}
      </div>
    </div>
  );
}
