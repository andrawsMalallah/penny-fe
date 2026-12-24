import { Pencil } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';

interface SettingRowProps {
  label: string;
  value: string | undefined;
  /** Something about this value that still waits on the user. */
  note?: string | null;
  /** Names the button, which is a pencil unless `showsAction` is set. */
  action: string;
  /** Writes the action on the button, for one that does not start a change. */
  showsAction?: boolean;
  onOpen: () => void;
}

/** One saved value with the button that changes it. Put it inside a `<dl>`. */
export function SettingRow({ label, value, note, action, showsAction = false, onOpen }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="font-semibold break-words"><bdi>{value}</bdi></dd>
        {note && <dd className="mt-0.5 text-sm text-warn break-words">{note}</dd>}
      </div>
      {showsAction ? (
        <Button variant="outline" className="shrink-0" onClick={onOpen}>{action}</Button>
      ) : (
        <IconButton icon={Pencil} label={action} onClick={onOpen} />
      )}
    </div>
  );
}
