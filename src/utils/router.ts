import type { CurrencyCode } from './money';

export type AppRouteName =
  | 'overview'
  | 'activity'
  | 'accounts'
  | 'groups'
  | 'debts'
  | 'debt-detail'
  | 'budgets'
  | 'recurring'
  | 'analytics'
  | 'monthly'
  | 'categories'
  | 'more'
  | 'settings';

/** The pages inside Settings; without one, its list is shown. */
export const SETTINGS_SECTIONS = [
  'profile',
  'preferences',
  'security',
  'devices',
  'about',
  'delete-account',
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

export interface ActivityFilters {
  account: string;
  category: string;
  kind: string;
  currency: '' | CurrencyCode;
  start: string;
  end: string;
}

export interface ParsedRoute {
  name: AppRouteName;
  debtId?: number;
  /** Shows only this group's accounts on Accounts. */
  groupId?: number;
  /** Opens Recurring on every plan of this account or category. */
  accountId?: number;
  categoryId?: number;
  month?: string;
  settingsSection?: SettingsSection;
  activity: ActivityFilters;
}

export const DEFAULT_ACTIVITY_FILTERS: ActivityFilters = {
  account: '',
  category: '',
  kind: '',
  currency: '',
  start: '',
  end: '',
};

function readId(params: URLSearchParams, name: string): number | undefined {
  const value = params.get(name) ?? '';
  return /^\d+$/.test(value) ? Number(value) : undefined;
}

export function parseHashRoute(hash: string): ParsedRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { name: 'overview', activity: { ...DEFAULT_ACTIVITY_FILTERS } };
  }

  const [rawPath, rawQuery = ''] = cleaned.split('?');
  const path = rawPath.replace(/\/+$/, '').toLowerCase();
  const params = new URLSearchParams(rawQuery);

  const debtMatch = /^debts\/(\d+)$/.exec(path);
  if (debtMatch) {
    return {
      name: 'debt-detail',
      debtId: Number(debtMatch[1]),
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  if (path === 'activity') {
    const currencyRaw = params.get('currency') || '';
    const currency = currencyRaw === 'IQD' || currencyRaw === 'USD' ? currencyRaw : '';
    return {
      name: 'activity',
      activity: {
        account: params.get('account') || '',
        category: params.get('category') || '',
        kind: params.get('kind') || '',
        currency,
        start: params.get('start') || '',
        end: params.get('end') || '',
      },
    };
  }

  if (path.startsWith('settings/')) {
    return {
      name: 'settings',
      settingsSection: SETTINGS_SECTIONS.find((section) => path === `settings/${section}`),
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  if (path === 'accounts') {
    return {
      name: 'accounts',
      groupId: readId(params, 'group'),
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  if (path === 'recurring') {
    return {
      name: 'recurring',
      accountId: readId(params, 'account'),
      categoryId: readId(params, 'category'),
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  if (path === 'budgets') {
    return {
      name: 'budgets',
      month: params.get('month') || undefined,
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  if (path === 'monthly') {
    return {
      name: 'monthly',
      month: params.get('month') || undefined,
      activity: { ...DEFAULT_ACTIVITY_FILTERS },
    };
  }

  const simpleRoutes: AppRouteName[] = [
    'overview',
    'groups',
    'categories',
    'debts',
    'analytics',
    'more',
    'settings',
  ];
  const matched = simpleRoutes.find((r) => r === path);
  return {
    name: matched ?? 'overview',
    activity: { ...DEFAULT_ACTIVITY_FILTERS },
  };
}

export function buildHashRoute(route: Partial<ParsedRoute> & { name: AppRouteName }): string {
  if (route.name === 'debt-detail' && route.debtId) {
    return `#debts/${route.debtId}`;
  }

  if (route.name === 'activity') {
    const f = route.activity ?? DEFAULT_ACTIVITY_FILTERS;
    const params = new URLSearchParams();
    if (f.account) params.set('account', f.account);
    if (f.category) params.set('category', f.category);
    if (f.kind) params.set('kind', f.kind);
    if (f.currency) params.set('currency', f.currency);
    if (f.start) params.set('start', f.start);
    if (f.end) params.set('end', f.end);
    const qs = params.toString();
    return qs ? `#activity?${qs}` : '#activity';
  }

  if (route.name === 'accounts' && route.groupId) {
    return `#accounts?group=${route.groupId}`;
  }

  if (route.name === 'recurring' && route.accountId) {
    return `#recurring?account=${route.accountId}`;
  }

  if (route.name === 'recurring' && route.categoryId) {
    return `#recurring?category=${route.categoryId}`;
  }

  if ((route.name === 'budgets' || route.name === 'monthly') && route.month) {
    return `#${route.name}?month=${encodeURIComponent(route.month)}`;
  }

  if (route.name === 'settings' && route.settingsSection) {
    return `#settings/${route.settingsSection}`;
  }

  return `#${route.name}`;
}
