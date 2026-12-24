import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { IconButton } from './Button';

interface PageHeaderProps {
  title: string;
  /** Shows an arrow, for pages opened from another one. */
  onBack?: () => void;
  actions?: React.ReactNode;
}

export function PageHeader({ title, onBack, actions }: PageHeaderProps) {
  const { t, dir } = useI18n();
  return (
    // An opened record can have a long name, which wraps so that its button stays beside it.
    <div className={`flex items-center justify-between gap-x-4 gap-y-2 min-h-[48px] ${onBack ? '' : 'flex-wrap'}`}>
      <div className="flex items-center gap-1 min-w-0">
        {onBack && (
          <IconButton
            icon={dir === 'rtl' ? ArrowRight : ArrowLeft}
            label={t.common.back}
            onClick={onBack}
            className="-ms-3"
          />
        )}
        <h1 className="text-2xl lg:text-[1.75rem] font-bold tracking-tight leading-tight text-balance break-words min-w-0">
          {title}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, action }: EmptyStateProps) {
  return (
    <div className="py-5 text-center">
      <p className="font-semibold">{title}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Holds the place of a list that is loading, in the shape of its rows. */
export function LoadingRows({ rows = 4 }: { rows?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-label={t.common.loading} aria-busy="true">
      <div aria-hidden="true" className="penny-rows">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="penny-row">
            <div className="flex-1 space-y-2">
              <div className={`penny-skeleton h-3.5 ${index % 2 === 0 ? 'w-2/5' : 'w-3/5'}`} />
              <div className="penny-skeleton h-3 w-1/4" />
            </div>
            <div className="penny-skeleton h-3.5 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
