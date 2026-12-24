interface SegmentsProps<Value extends string> {
  /** Names the group for screen readers. */
  label: string;
  options: Array<{ value: Value; label: string }>;
  value: Value | null;
  onChange: (value: Value) => void;
  /** For switching a whole page: compact on computers. */
  forPage?: boolean;
  disabled?: boolean;
}

/** A few choices side by side, of which one is on. */
export function Segments<Value extends string>({
  label, options, value, onChange, forPage = false, disabled = false,
}: SegmentsProps<Value>) {
  return (
    <div role="group" aria-label={label} className={forPage ? 'penny-page-tabs' : 'penny-segments'}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
