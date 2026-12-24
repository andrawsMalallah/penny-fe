import { findCategoryIcon, firstVisibleCharacter } from './categoryIcons';

/** A category's icon, or its first letter in a circle. Decorative: its name is always beside it. */
export function CategoryMark({ icon, name }: { icon?: string | null; name: string }) {
  const Icon = findCategoryIcon(icon);
  return (
    <span className="penny-mark" data-letter={!Icon} aria-hidden="true">
      {Icon ? <Icon className="w-5 h-5" /> : firstVisibleCharacter(name)}
    </span>
  );
}
