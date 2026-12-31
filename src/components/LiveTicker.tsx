import type { LangCode, ThreatArticle } from '../types';
import { getCopy } from '../lib/i18n';

interface Props {
  articles: ThreatArticle[];
  lang: LangCode;
  onSelect: (article: ThreatArticle) => void;
}

export function LiveTicker({ articles, lang, onSelect }: Props) {
  const t = getCopy(lang);
  const items = articles.filter((a) => a.severity === 'CRITICAL' || a.severity === 'HIGH').slice(0, 12);
  if (items.length === 0) return null;

  const doubled = [...items, ...items];

  return (
    <div className="ticker-wrap relative flex items-center overflow-hidden border-b border-[var(--border)] bg-[var(--surface)]/90 text-xs">
      <div className="z-10 shrink-0 bg-[var(--accent)] px-3.5 py-2 font-mono text-[11px] font-semibold tracking-wider text-[var(--accent-fg)] whitespace-nowrap">
        {t.tickerLabel}
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="ticker-track items-center py-2">
          {doubled.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => onSelect(item)}
              className="mx-5 inline-flex items-center gap-2 text-start text-[var(--text-muted)] transition-colors hover:text-[var(--text)] whitespace-nowrap"
            >
              <span
                className="font-mono text-[10px] font-semibold"
                style={{
                  color: item.severity === 'CRITICAL' ? 'var(--sev-critical)' : 'var(--sev-high)',
                }}
              >
                {item.severity}
              </span>
              <span aria-hidden="true" className="text-[var(--text-subtle)]">
                ·
              </span>
              <span className="max-w-[340px] truncate text-[var(--text)]">{item.title}</span>
              <span aria-hidden="true" className="text-[var(--text-subtle)]">
                —
              </span>
              <span className="font-mono text-[11px] text-[var(--text-subtle)]">{item.sourceName}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
