import React, { useState } from 'react';
import { settingsApi } from '../../api/endpoints';
import type { LanguageCode, UserSettings } from '../../api/types';
import { AmountField } from '../../components/ui/AmountField';
import { Button } from '../../components/ui/Button';
import { ErrorAlert } from '../../components/ui/ErrorAlert';
import { LoadedContent } from '../../components/ui/LoadedContent';
import { Notice } from '../../components/ui/Notice';
import { Segments } from '../../components/ui/Segments';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useI18n } from '../../i18n/useI18n';
import { withoutEmptyDecimals } from '../../utils/amountInput';
import { useLoaded } from '../../utils/useLoaded';
import { useSaving } from '../../utils/useSaving';
import { AccountField } from '../accounts/AccountPicker';

/** Appearance and language change at once; what fills new entries is saved together. */
export function PreferencesSection() {
  const { t } = useI18n();
  const { appearance, setAppearance } = useTheme();
  const { setSettings } = useAuth();
  const saved = useLoaded(async () => {
    const loaded = await settingsApi.get();
    setSettings(loaded);
    return loaded;
  }, '');

  return (
    <>
      <div>
        <p className="penny-label" aria-hidden="true">{t.common.appearance}</p>
        <Segments
          label={t.common.appearance}
          options={(['system', 'light', 'dark'] as const).map((option) => ({
            value: option, label: t.common[option],
          }))}
          value={appearance}
          onChange={setAppearance}
        />
      </div>
      <LoadedContent source={saved} rows={3}>
        {(loaded) => <SavedPreferences loaded={loaded} />}
      </LoadedContent>
    </>
  );
}

function SavedPreferences({ loaded }: { loaded: UserSettings }) {
  const { t, language, setLanguage } = useI18n();
  const { setSettings } = useAuth();
  // The server takes all settings together, so each save starts from the last saved ones.
  const [current, setCurrent] = useState(loaded);
  const [account, setAccount] = useState(String(loaded.default_account ?? ''));
  const [currency, setCurrency] = useState(loaded.default_currency);
  const [rate, setRate] = useState(withoutEmptyDecimals(loaded.exchange_rate ?? ''));
  const [hasSaved, setHasSaved] = useState(false);
  const { busy, error, fieldErrors, save } = useSaving();

  const store = async (changes: Partial<UserSettings>) => {
    const updated = await settingsApi.update({ ...current, ...changes });
    setCurrent(updated);
    setSettings(updated);
  };
  const changeLanguage = (next: LanguageCode) => {
    setHasSaved(false);
    setLanguage(next);
    void save(() => store({ language: next }));
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setHasSaved(false);
    void save(async () => {
      await store({
        language,
        default_account: account ? Number(account) : null,
        default_currency: currency,
        exchange_rate: rate || null,
      });
      setHasSaved(true);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <p className="penny-label" aria-hidden="true">{t.common.language}</p>
        <Segments
          label={t.common.language}
          options={[{ value: 'en', label: t.common.en }, { value: 'ar', label: t.common.ar }]}
          value={language}
          onChange={changeLanguage}
          disabled={busy}
        />
      </div>
      <h2 className="penny-section-title pt-2">{t.settings.newEntryTitle}</h2>
      <AccountField
        id="preferences-account" label={t.settings.defaultAccount} emptyChoice="none"
        value={account} onChange={setAccount} error={fieldErrors.default_account?.[0]}
      />
      <div>
        <p className="penny-label" aria-hidden="true">{t.settings.defaultCurrency}</p>
        <Segments
          label={t.settings.defaultCurrency}
          options={[
            { value: '', label: t.common.none },
            { value: 'IQD', label: 'IQD' },
            { value: 'USD', label: 'USD' },
          ]}
          value={currency}
          onChange={setCurrency}
        />
      </div>
      <AmountField
        id="preferences-rate" label={t.settings.preferredRate} hint={t.settings.preferredRateHint}
        maxDecimals={6} placeholder="1,310" value={rate} onValueChange={setRate}
        error={fieldErrors.exchange_rate?.[0]}
      />
      <ErrorAlert error={error} />
      {hasSaved && <Notice>{t.settings.preferencesSaved}</Notice>}
      <Button type="submit" busy={busy}>{t.common.save}</Button>
    </form>
  );
}
