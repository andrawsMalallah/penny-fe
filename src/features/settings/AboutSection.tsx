import { useI18n } from '../../i18n/useI18n';
import { currentYear } from '../../utils/date';

const OWNER_NAME = 'Andraws Malallah';

/** What Penny is and what it can do. */
export function AboutSection() {
  const { t } = useI18n();
  return (
    <>
      <div className="flex items-center gap-4">
        <img src="/penny-mark.svg" alt="" className="w-16 h-16 rounded-2xl shrink-0" />
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight">{t.appName}</p>
          <p className="text-muted">{t.about.tagline}</p>
        </div>
      </div>
      <p className="leading-relaxed">{t.about.introduction}</p>

      <section aria-labelledby="about-features">
        <h2 id="about-features" className="penny-section-title">{t.about.featuresTitle}</h2>
        <dl className="penny-rows mt-2">
          {t.about.features.map((feature) => (
            <div key={feature.name} className="py-3.5">
              <dt className="font-semibold">{feature.name}</dt>
              <dd className="mt-0.5 text-muted leading-relaxed">{feature.description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="about-privacy">
        <h2 id="about-privacy" className="penny-section-title">{t.about.privacyTitle}</h2>
        <p className="mt-2 leading-relaxed">{t.about.privacy}</p>
      </section>

      {/* Isolated, because Arabic text would otherwise reorder the sign, the year and the name. */}
      <p className="pt-2 text-center text-sm text-muted">
        <bdi dir="ltr">© {currentYear()} {OWNER_NAME}</bdi>
      </p>
    </>
  );
}
