import { useI18n } from '../../i18n/useI18n';

/** Enough to reach past the edge, as the loaded row usually does. */
const TILE_COUNT = 12;
const PILL_WIDTHS = ['w-24', 'w-32', 'w-28', 'w-36'];
/** Each one starts a little after the one before it, so the light travels along the row. */
const DELAY_STEP_MS = 90;

/** Holds the place of a row of choices, in their shape and height, so nothing jumps after. */
export function LoadingChoices({ shape }: { shape: 'tiles' | 'pills' }) {
  const { t } = useI18n();
  const startsLater = (index: number) => ({ animationDelay: `${index * DELAY_STEP_MS}ms` });
  return (
    <div role="status" aria-label={t.common.loading} aria-busy="true">
      {shape === 'tiles' ? (
        <div inert className="penny-choice-row">
          {Array.from({ length: TILE_COUNT }, (_, index) => (
            <div key={index} className="penny-choice-tile">
              <div className="penny-skeleton penny-skeleton-mark" style={startsLater(index)} />
              <div
                className={`penny-skeleton mt-1 h-2.5 ${index % 2 === 0 ? 'w-14' : 'w-10'}`}
                style={startsLater(index)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div inert className="penny-choice-row penny-choice-row-pills">
          {PILL_WIDTHS.map((width, index) => (
            <div key={width} className={`penny-skeleton penny-skeleton-pill ${width}`} style={startsLater(index)} />
          ))}
        </div>
      )}
    </div>
  );
}
