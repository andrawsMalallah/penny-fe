import React, { useId } from 'react';
import { Button } from './Button';

interface SectionProps {
  title: string;
  /** Opens the full page or list behind this section. */
  link?: { label: string; onOpen: () => void };
  children: React.ReactNode;
  className?: string;
}

export function Section({ title, link, children, className = '' }: SectionProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={`min-w-0 ${className}`}>
      <div className="flex items-center justify-between gap-3 min-h-[44px]">
        <h2 id={headingId} className="penny-section-title">{title}</h2>
        {link && (
          <Button variant="quiet" className="-me-2.5 shrink-0" onClick={link.onOpen}>{link.label}</Button>
        )}
      </div>
      {children}
    </section>
  );
}
