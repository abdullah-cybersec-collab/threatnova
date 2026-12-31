import { Keyboard, X } from 'lucide-react';
import type { LangCode } from '../types';
import { getCopy } from '../lib/i18n';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
  lang: LangCode;
}

export function ShortcutsModal({ open, onClose, lang }: ShortcutsModalProps) {
  const copy = getCopy(lang);
  if (!open) return null;

  const items = [
    { key: '/', label: copy.shortcuts.search },
    { key: 'A', label: copy.shortcuts.assistant },
    { key: 'R', label: copy.shortcuts.read },
    { key: 'T', label: copy.shortcuts.theme },
    { key: 'L', label: copy.shortcuts.lang },
    { key: 'Esc', label: copy.shortcuts.close },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={copy.shortcuts.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
            <Keyboard className="h-4 w-4 text-[var(--accent)]" />
            {copy.shortcuts.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-4 space-y-2.5">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs"
            >
              <span className="text-[var(--text)]">{item.label}</span>
              <kbd className="rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                {item.key}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
