import { Plus } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { Button } from '../ui/Button';

/** The main action of Overview and Activity on computers. Phones have it in the bottom bar. */
export function NewEntryButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <Button icon={Plus} onClick={onClick} className="hidden lg:inline-flex">{t.nav.newEntry}</Button>
  );
}
