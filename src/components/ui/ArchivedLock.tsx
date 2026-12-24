import { Lock } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';

/** Takes the place of Edit and Delete on records whose account is archived. */
export function ArchivedLock() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted whitespace-nowrap">
      <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {t.common.lockedRecord}
    </span>
  );
}
