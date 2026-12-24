import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import { MORE_PAGES, NAVIGATION_ICONS } from '../../components/layout/navigation';
import { useSigningOut } from '../../components/layout/useSigningOut';
import { Button } from '../../components/ui/Button';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { ListRow } from '../../components/ui/ListRow';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import type { AppRouteName } from '../../utils/router';

/** The pages that do not fit in the phone's bottom bar. */
export function MorePage({ onNavigate }: { onNavigate: (route: AppRouteName) => void }) {
  const { t, dir } = useI18n();
  const { user } = useAuth();
  const { signingOut, signOutError, signOutHere } = useSigningOut();
  const OpenIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <>
      <PageHeader title={t.nav.more} />
      <ul className="penny-rows">
        {MORE_PAGES.map((page) => {
          const Icon = NAVIGATION_ICONS[page];
          return (
            <ListRow
              key={page}
              mark={<Icon className="w-5 h-5 shrink-0 text-accent" aria-hidden="true" />}
              title={t.nav[page]}
              end={<OpenIcon className="w-4 h-4 text-muted" aria-hidden="true" />}
              onOpen={() => onNavigate(page)}
            />
          );
        })}
      </ul>
      <ErrorAlert error={signOutError} />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
        <div className="min-w-0">
          <p className="font-semibold break-words">{user?.display_name || user?.email}</p>
          <p className="text-sm text-muted break-all" dir="ltr">{user?.email}</p>
        </div>
        <Button variant="outline" icon={LogOut} busy={signingOut} onClick={signOutHere}>
          {t.nav.signOut}
        </Button>
      </div>
    </>
  );
}
