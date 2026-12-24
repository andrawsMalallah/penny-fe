import React from 'react';
import {
  ChevronLeft, ChevronRight, Info, MonitorSmartphone, ShieldCheck, SlidersHorizontal, Trash2, UserRound,
} from 'lucide-react';
import { ListRow } from '../../components/ui/ListRow';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';
import { SETTINGS_SECTIONS, type SettingsSection } from '../../utils/router';
import { AboutSection } from './AboutSection';
import { DeleteAccountSection } from './DeleteAccountSection';
import { DevicesSection } from './DevicesSection';
import { PreferencesSection } from './PreferencesSection';
import { ProfileSection } from './ProfileSection';
import { SecuritySection } from './SecuritySection';

const SECTIONS: Record<SettingsSection, { icon: typeof Info; content: React.ComponentType }> = {
  profile: { icon: UserRound, content: ProfileSection },
  preferences: { icon: SlidersHorizontal, content: PreferencesSection },
  security: { icon: ShieldCheck, content: SecuritySection },
  devices: { icon: MonitorSmartphone, content: DevicesSection },
  about: { icon: Info, content: AboutSection },
  'delete-account': { icon: Trash2, content: DeleteAccountSection },
};

interface SettingsPageProps {
  /** The open page inside Settings, or none for the list. */
  section?: SettingsSection;
  onOpenSection: (section: SettingsSection) => void;
  onBack: () => void;
}

export function SettingsPage({ section, onOpenSection, onBack }: SettingsPageProps) {
  const { t, dir } = useI18n();
  const { user } = useAuth();
  const OpenIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  if (section) {
    const Content = SECTIONS[section].content;
    return (
      <>
        <PageHeader
          title={t.settings.sections[section]}
          onBack={onBack}
        />
        <div className="max-w-2xl space-y-6"><Content /></div>
      </>
    );
  }

  return (
    <>
      <PageHeader title={t.settings.title} />
      <ul className="penny-rows max-w-2xl">
        {SETTINGS_SECTIONS.map((name) => {
          const Icon = SECTIONS[name].icon;
          const isDeletion = name === 'delete-account';
          return (
            <ListRow
              key={name}
              mark={
                <Icon
                  className={`w-5 h-5 shrink-0 ${isDeletion ? 'text-danger' : 'text-accent'}`}
                  aria-hidden="true"
                />
              }
              title={<span className={isDeletion ? 'text-danger' : ''}>{t.settings.sections[name]}</span>}
              detail={name === 'profile' ? <bdi>{user?.display_name}</bdi> : undefined}
              end={<OpenIcon className="w-4 h-4 text-muted" aria-hidden="true" />}
              onOpen={() => onOpenSection(name)}
            />
          );
        })}
      </ul>
    </>
  );
}
