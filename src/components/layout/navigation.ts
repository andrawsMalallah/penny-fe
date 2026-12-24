import {
  ArrowLeftRight,
  ChartColumn,
  ChartPie,
  Ellipsis,
  Folders,
  HandCoins,
  House,
  Repeat,
  Settings,
  Shapes,
  Wallet,
} from 'lucide-react';
import type { AppRouteName } from '../../utils/router';

/** The four places beside New entry in the phone's bottom bar. */
export const MOBILE_PRIMARY_TABS = ['overview', 'activity', 'debts', 'more'] as const satisfies AppRouteName[];

/** What the More page opens on phones. */
export const MORE_PAGES = [
  'accounts',
  'groups',
  'categories',
  'budgets',
  'recurring',
  'analytics',
  'settings',
] as const satisfies AppRouteName[];

/** The computer's side menu: daily records, plans, then reports and settings. */
export const SIDE_MENU_GROUPS = [
  ['overview', 'activity', 'accounts', 'groups', 'categories'],
  ['debts', 'budgets', 'recurring'],
  ['analytics', 'settings'],
] as const satisfies AppRouteName[][];

export type NavigationKey = (typeof MOBILE_PRIMARY_TABS)[number] | (typeof MORE_PAGES)[number];

export const NAVIGATION_ICONS: Record<NavigationKey, typeof House> = {
  overview: House,
  activity: ArrowLeftRight,
  debts: HandCoins,
  more: Ellipsis,
  accounts: Wallet,
  groups: Folders,
  categories: Shapes,
  budgets: ChartPie,
  recurring: Repeat,
  analytics: ChartColumn,
  settings: Settings,
};

export function isRouteActive(currentRoute: AppRouteName, key: NavigationKey): boolean {
  if (key === 'more') {
    return currentRoute === 'more' || MORE_PAGES.some((page) => isRouteActive(currentRoute, page));
  }
  if (key === 'debts' && currentRoute === 'debt-detail') return true;
  if (key === 'analytics' && currentRoute === 'monthly') return true;
  return currentRoute === key;
}
