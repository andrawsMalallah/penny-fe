import React, { useState } from 'react';
import { Ellipsis } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { IconButton } from './Button';
import { Modal } from './Modal';

export interface RowAction {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
}

/** What can be done to one row: buttons on wide screens, one button with a list on phones. */
export function RowActions({ name, actions }: { name: string; actions: RowAction[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (actions.length === 0) return null;
  const buttons = actions.map(({ label, icon, onSelect }) => (
    <IconButton key={label} icon={icon} label={`${label}: ${name}`} onClick={onSelect} />
  ));
  if (actions.length === 1) return <>{buttons}</>;

  return (
    <>
      <div className="hidden sm:flex">{buttons}</div>
      <IconButton
        icon={Ellipsis}
        label={`${t.common.actions}: ${name}`}
        className="sm:hidden"
        onClick={() => setOpen(true)}
      />
      <Modal open={open} onClose={() => setOpen(false)} title={name} size="sm">
        <ul className="penny-rows">
          {actions.map(({ label, icon: Icon, onSelect }) => (
            <li key={label}>
              <button
                type="button"
                className="penny-row font-semibold"
                onClick={() => { setOpen(false); onSelect(); }}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
