interface MeterProps {
  /** Share used, which may pass 100. */
  percent: number;
  label: string;
  tone?: 'normal' | 'warn' | 'danger';
}

/** Made of spans, because it also sits inside rows that are buttons. */
export function Meter({ percent, label, tone = 'normal' }: MeterProps) {
  const shown = Math.max(0, Math.min(100, percent));
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      aria-valuetext={`${percent}%`}
      className="penny-meter"
      data-tone={tone}
    >
      <span style={{ width: `${shown}%` }} />
    </span>
  );
}
