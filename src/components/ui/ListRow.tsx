import React from 'react';

interface ListRowProps {
  /** Decorative mark at the start of the row. */
  mark?: React.ReactNode;
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** Usually the amount. */
  end?: React.ReactNode;
  /** Makes the whole row open something. */
  onOpen?: () => void;
  /** Buttons beside the row; a row that opens cannot hold them inside. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  /** The row the user came for, such as one pressed on another page. */
  highlighted?: boolean;
  ref?: React.Ref<HTMLLIElement>;
}

/** One line of a list. Put it inside `<ul className="penny-rows">`. */
export function ListRow({
  mark, title, detail, end, onOpen, actions, children, highlighted = false, ref,
}: ListRowProps) {
  const content = (
    <>
      {mark}
      <span className="flex-1 min-w-0">
        <span className="penny-row-title">{title}</span>
        {detail && <span className="penny-row-detail">{detail}</span>}
        {children}
      </span>
      {end && <span className="penny-row-end">{end}</span>}
    </>
  );
  return (
    <li
      ref={ref}
      aria-current={highlighted || undefined}
      className={`flex items-center gap-1 ${highlighted ? 'penny-row-highlighted' : ''}`}
    >
      {onOpen ? (
        <button type="button" onClick={onOpen} className="penny-row flex-1 min-w-0">{content}</button>
      ) : (
        <div className="penny-row flex-1 min-w-0">{content}</div>
      )}
      {actions && <div className="flex items-center shrink-0">{actions}</div>}
    </li>
  );
}
