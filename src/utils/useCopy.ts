import { useState } from 'react';

/** The older way to copy, for pages opened over plain HTTP, where browsers offer no clipboard. */
function copyThroughSelection(text: string): boolean {
  const previousFocus = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.className = 'sr-only';
  document.body.append(field);
  field.select();
  // iPhones ignore select() on a read-only field.
  field.setSelectionRange(0, text.length);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }
}

/** Copies text and remembers that it worked, so the button can say so. */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        return;
      }
    } catch {
      // The browser refused; the older way may still work.
    }
    setCopied(copyThroughSelection(text));
  };
  return { copied, copy };
}
