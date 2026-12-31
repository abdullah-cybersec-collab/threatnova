import { Pause, Play, Square, Volume2 } from 'lucide-react';
import type { LangCode } from '../types';
import { getCopy } from '../lib/i18n';

interface ReadPageBarProps {
  lang: LangCode;
  active: boolean;
  paused: boolean;
  supported: boolean;
  label: string;
  rate: number;
  onPauseToggle: () => void;
  onStop: () => void;
  onRateChange: (rate: number) => void;
}

const SPEEDS = [0.85, 1, 1.25, 1.5];

export function ReadPageBar({
  lang,
  active,
  paused,
  supported,
  label,
  rate,
  onPauseToggle,
  onStop,
  onRateChange,
}: ReadPageBarProps) {
  const copy = getCopy(lang);
  if (!active && supported) return null;
  if (!active) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/95 px-4 py-3 shadow-2xl backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
          <Volume2 className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
            {copy.readBar.label}
          </p>
          <p className="truncate text-xs font-medium text-[var(--text)]">
            {supported ? label : copy.readBar.unsupported}
          </p>
        </div>
      </div>

      {supported && (
        <div className="flex shrink-0 items-center gap-2">
          <select
            aria-label={copy.readBar.speed}
            value={rate}
            onChange={(e) => onRateChange(Number(e.target.value))}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onPauseToggle}
            aria-label={paused ? copy.readBar.resume : copy.readBar.pause}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label={copy.readBar.stop}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-strong)]"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
