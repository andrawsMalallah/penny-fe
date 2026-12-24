import React, { Fragment } from 'react';
import { LogOut, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import type { AppRouteName } from '../../utils/router';
import { IconButton } from '../ui/Button';
import { ErrorAlert } from '../ui/ErrorAlert';
import {
  MOBILE_PRIMARY_TABS,
  NAVIGATION_ICONS,
  SIDE_MENU_GROUPS,
  isRouteActive,
  type NavigationKey,
} from './navigation';
import { useSigningOut } from './useSigningOut';

interface AppShellProps {
  currentRoute: AppRouteName;
  onNavigate: (route: AppRouteName) => void;
  onNewEntry: () => void;
  children: React.ReactNode;
}

export function AppShell({ currentRoute, onNavigate, onNewEntry, children }: AppShellProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { signingOut, signOutError, signOutHere } = useSigningOut();

  const navigationProps = (key: NavigationKey) => ({
    type: 'button' as const,
    onClick: () => onNavigate(key),
    'aria-current': isRouteActive(currentRoute, key) ? ('page' as const) : undefined,
  });

  return (
    <div className="min-h-dvh lg:flex">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-0 h-dvh px-3 py-5 border-e border-line">
        <div className="px-3 pb-5 flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <img src="/penny-mark.svg" alt="" className="w-8 h-8 rounded-lg" />
          {t.appName}
        </div>
        <nav className="flex-1 overflow-y-auto -mx-1 px-1" aria-label={t.nav.mainNavigation}>
          {SIDE_MENU_GROUPS.map((group, index) => (
            <Fragment key={group[0]}>
              {index > 0 && <hr className="my-2 mx-3 border-line" />}
              {group.map((key) => {
                const Icon = NAVIGATION_ICONS[key];
                return (
                  <button key={key} {...navigationProps(key)} className="penny-side-link">
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 break-words">{t.nav[key]}</span>
                  </button>
                );
              })}
            </Fragment>
          ))}
        </nav>

        <div className="pt-3 border-t border-line flex items-center gap-1">
          <div className="min-w-0 flex-1 ps-3">
            <p className="text-sm font-semibold break-words">{user?.display_name || user?.email}</p>
            <p className="text-xs text-muted truncate" dir="ltr" title={user?.email}>{user?.email}</p>
          </div>
          <IconButton icon={LogOut} label={t.nav.signOut} disabled={signingOut} onClick={signOutHere} />
        </div>
      </aside>

      <main className="flex-1 min-w-0 pb-28 lg:pb-12">
        <div
          key={currentRoute}
          className="penny-page max-w-5xl mx-auto px-5 sm:px-8 pt-3 sm:pt-6 space-y-6"
        >
          <ErrorAlert error={signOutError} />
          {children}
        </div>
      </main>

      <nav
        aria-label={t.nav.mobileNavigation}
        className="penny-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-30"
      >
        {MOBILE_PRIMARY_TABS.map((key, index) => {
          const Icon = NAVIGATION_ICONS[key];
          return (
            <Fragment key={key}>
              {index === 2 && (
                <button type="button" onClick={onNewEntry} aria-label={t.nav.newEntry}>
                  <span className="penny-new-entry-button">
                    <Plus className="w-6 h-6" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                </button>
              )}
              <button {...navigationProps(key)}>
                <Icon className="w-[22px] h-[22px]" aria-hidden="true" />
                <span className="max-w-full truncate">{t.nav[key]}</span>
              </button>
            </Fragment>
          );
        })}
      </nav>
    </div>
  );
}
