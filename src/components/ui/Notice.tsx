import React from 'react';
import { Check } from 'lucide-react';

/** A short word that something was saved. */
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2.5 rounded-xl bg-soft px-4 py-3 text-sm font-medium">
      <Check className="w-[18px] h-[18px] mt-px shrink-0 text-accent" aria-hidden="true" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
