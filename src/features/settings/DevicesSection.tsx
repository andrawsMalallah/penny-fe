import { useState } from 'react';
import { clearCsrfToken, refreshCsrfToken } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { Button } from '../../components/ui/Button';
import { ConfirmAction } from '../../components/ui/ConfirmAction';
import { ListRow } from '../../components/ui/ListRow';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import { formatDisplayDateTime } from '../../utils/date';
import { loadAllPages } from '../../utils/loadPages';
import { useLoaded } from '../../utils/useLoaded';

/** Where this account is signed in. */
export function DevicesSection() {
  const { t, language } = useI18n();
  const { refreshSession } = useAuth();
  const [signingOutAll, setSigningOutAll] = useState(false);
  const sessions = useLoaded(() => loadAllPages(authApi.listSessions), '');

  return (
    <>
      <LoadedContent source={sessions}>
        {(loaded) => (
          <ul className="penny-rows">
            {loaded.map((session, index) => (
              <ListRow
                key={session.id ?? index}
                title={`${session.browser} · ${session.device}`}
                detail={
                  <>
                    {t.settings.lastActiveAt}: {formatDisplayDateTime(session.last_active_at, language)}
                    <br />
                    {t.settings.signedInAt}: {formatDisplayDateTime(session.signed_in_at, language)}
                  </>
                }
                end={session.is_current && <span className="penny-tag">{t.settings.currentSession}</span>}
              />
            ))}
          </ul>
        )}
      </LoadedContent>
      <Button variant="danger-outline" onClick={() => setSigningOutAll(true)}>
        {t.settings.signOutEverywhere}
      </Button>
      {signingOutAll && (
        <ConfirmAction
          title={t.settings.signOutEverywhereTitle}
          body={t.settings.signOutEverywhereBody}
          confirmLabel={t.settings.signOutEverywhere}
          destructive
          action={async () => {
            await authApi.logoutAll();
            clearCsrfToken();
            await refreshCsrfToken();
            await refreshSession();
          }}
          onClose={() => setSigningOutAll(false)}
        />
      )}
    </>
  );
}
