import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { useI18n } from '../../i18n/useI18n';
import { CATEGORY_ICONS, type CategoryIconName } from './categoryIcons';
import { CategoryMark } from './CategoryMark';

interface IconPickerProps {
  /** The category's name, whose first letter stands in for a missing icon. */
  name: string;
  value: string;
  onChange: (icon: string) => void;
}

/** An optional icon for a category; the choices stay closed until they are wanted. */
export function IconPicker({ name, value, onChange }: IconPickerProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <CategoryMark icon={value} name={name} />
        <Button
          variant="outline" aria-expanded={open} aria-controls="category-icons"
          onClick={() => setOpen(!open)}
        >
          {value ? t.accounts.changeIcon : t.accounts.chooseIcon}
        </Button>
        {value && <Button variant="quiet" onClick={() => onChange('')}>{t.accounts.removeIcon}</Button>}
      </div>
      <div id="category-icons" role="group" aria-label={t.accounts.chooseIcon} hidden={!open} className="penny-icon-grid">
        {(Object.keys(CATEGORY_ICONS) as CategoryIconName[]).map((icon) => {
          const Icon = CATEGORY_ICONS[icon];
          return (
            <button
              key={icon}
              type="button"
              aria-pressed={icon === value}
              aria-label={t.accounts.icons[icon]}
              title={t.accounts.icons[icon]}
              onClick={() => { onChange(icon); setOpen(false); }}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
