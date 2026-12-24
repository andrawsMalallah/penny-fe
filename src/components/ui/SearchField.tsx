import { Search } from 'lucide-react';

interface SearchFieldProps {
  id: string;
  /** Shown inside the empty field and read by screen readers. */
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchField({ id, label, value, onChange }: SearchFieldProps) {
  return (
    <div className="relative flex-1 min-w-0">
      <Search
        className="w-[18px] h-[18px] absolute start-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
        aria-hidden="true"
      />
      <input
        id={id} type="search" aria-label={label} placeholder={label} maxLength={100}
        value={value} onChange={(event) => onChange(event.target.value)}
        className="penny-field ps-10"
      />
    </div>
  );
}
