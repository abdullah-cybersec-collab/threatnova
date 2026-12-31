import { useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  ExternalLink,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  RefreshCw,
} from 'lucide-react';
import type {
  CategoryId,
  ColorMode,
  LangCode,
  NewsResponse,
  SeverityLevel,
  ThemePaletteId,
  ThreatArticle,
} from '../types';
import { formatRelativeTime, getCopy } from '../lib/i18n';
import { downloadCsv } from '../lib/exportCsv';
import { ThreatCanvasThumb } from './ThreatCanvasThumb';

interface ThreatFeedSectionProps {
  lang: LangCode;
  palette: ThemePaletteId;
  mode: ColorMode;
  news: NewsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  searchQuery: string;
  onClearSearch: () => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onAskAi: (article: ThreatArticle) => void;
  onReadText: (text: string, label: string) => void;
}

const CATEGORIES: CategoryId[] = [
  'all',
  'ransomware',
  'zerodays',
  'breaches',
  'apt',
  'malware',
  'phishing',
  'ai',
  'saved',
];

function severityColor(sev: SeverityLevel): string {
  if (sev === 'CRITICAL') return 'var(--sev-critical)';
  if (sev === 'HIGH') return 'var(--sev-high)';
  if (sev === 'ELEVATED') return 'var(--sev-elevated)';
  if (sev === 'MODERATE') return 'var(--sev-moderate)';
  return 'var(--sev-watch)';
}

export function ThreatFeedSection({
  lang,
  palette,
  mode,
  news,
  loading,
  error,
  onRetry,
  searchQuery,
  onClearSearch,
  savedIds,
  onToggleSave,
  onAskAi,
  onReadText,
}: ThreatFeedSectionProps) {
  const copy = getCopy(lang);
  const [category, setCategory] = useState<CategoryId>('all');
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [disabledSources, setDisabledSources] = useState<string[]>([]);
  const [showSources, setShowSources] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const filtered = useMemo(() => {
    const articles = news?.articles ?? [];
    const q = searchQuery.trim().toLowerCase();
    const disabled = new Set(disabledSources);

    return articles.filter((a) => {
      if (disabled.has(a.sourceId)) return false;
      if (category === 'saved' && !savedSet.has(a.id)) return false;
      if (category !== 'all' && category !== 'saved' && a.category !== category) return false;
      if (selectedTopic && !a.tags.some((t) => t.toLowerCase() === selectedTopic.toLowerCase())) {
        if (!`${a.title} ${a.summary}`.toLowerCase().includes(selectedTopic.toLowerCase())) {
          return false;
        }
      }
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.sourceName} ${a.cves.join(' ')} ${a.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [news, searchQuery, disabledSources, category, savedSet, selectedTopic]);

  const rankedTop3 = useMemo(() => {
    return [...filtered]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [filtered]);

  const visibleArticles = filtered.slice(0, visibleCount);

  const handleToggleSource = (sourceId: string) => {
    setDisabledSources((prev) =>
      prev.includes(sourceId) ? prev.filter((id) => id !== sourceId) : [...prev, sourceId]
    );
    setVisibleCount(20);
  };

  const handleReset = () => {
    setCategory('all');
    setSelectedTopic(null);
    setDisabledSources([]);
    onClearSearch();
    setVisibleCount(20);
  };

  const handleExport = () => {
    downloadCsv(
      `threatnova-threat-feed-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Severity', 'Score', 'Category', 'Source', 'Published', 'Title', 'CVEs', 'Link'],
      filtered.map((a) => [
        a.severity,
        a.score,
        a.category,
        a.sourceName,
        a.publishedAt,
        a.title,
        a.cves.join(' '),
        a.link,
      ])
    );
  };

  return (
    <section id="feed" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {copy.feed.sectionTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{copy.feed.sectionSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              showSources || disabledSources.length > 0
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {copy.feed.sourcesTitle}
            {disabledSources.length > 0 && ` (${(news?.sources.length ?? 0) - disabledSources.length})`}
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            {copy.feed.exportCsv}
          </button>
          {(category !== 'all' || selectedTopic || disabledSources.length > 0 || searchQuery) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.feed.resetFilters}
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          const label = copy.feed.categories[cat];
          const count = cat === 'saved' ? savedIds.length : undefined;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setVisibleCount(20);
              }}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              {label}
              {count !== undefined && <span className="ms-1.5 font-mono opacity-80">{count}</span>}
            </button>
          );
        })}
      </div>

      {/* Collapsible Source Manager */}
      {showSources && news && (
        <div className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {copy.feed.sourcesTitle} ({news.activeSources}/{news.totalSources})
            </h3>
            <button
              type="button"
              onClick={() => setDisabledSources([])}
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              {copy.feed.allSources}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {news.sources.map((src) => {
              const checked = !disabledSources.includes(src.id);
              return (
                <label
                  key={src.id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs transition hover:border-[var(--border-strong)]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleSource(src.id)}
                      className="accent-[var(--accent)]"
                    />
                    <span className="truncate text-[var(--text)]">{src.name}</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] ${
                      src.status === 'ok' ? 'text-[var(--text-subtle)]' : 'text-[var(--sev-critical)]'
                    }`}
                  >
                    {src.status === 'ok' ? src.count : 'err'}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Topic Cloud */}
      {news && news.topicCloud.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-y border-[var(--border)] py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-subtle)]">
            {copy.feed.topicsTitle}:
          </span>
          {news.topicCloud.slice(0, 14).map((t) => {
            const active = selectedTopic === t.tag;
            return (
              <button
                key={t.tag}
                type="button"
                onClick={() => {
                  setSelectedTopic((prev) => (prev === t.tag ? null : t.tag));
                  setVisibleCount(20);
                }}
                className={`text-xs transition ${
                  active
                    ? 'font-semibold text-[var(--accent)] underline underline-offset-4'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {t.tag}
                <span className="ms-1 font-mono text-[10px] text-[var(--text-subtle)]">{t.count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Loading / Error States */}
      {loading && !news && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">{copy.feed.loadingText}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              />
            ))}
          </div>
        </div>
      )}

      {error && !news && (
        <div className="rounded-2xl border border-[var(--sev-critical)]/40 bg-[var(--surface)] p-8 text-center">
          <p className="font-display text-2xl font-bold uppercase text-[var(--sev-critical)]">
            {copy.feed.errorTitle}
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <RefreshCw className="h-4 w-4" />
            {copy.feed.retry}
          </button>
        </div>
      )}

      {/* Ranked Top 3 Priority Board */}
      {!loading && rankedTop3.length > 0 && category !== 'saved' && (
        <div className="mb-8">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
            {copy.feed.rankedTitle}
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {rankedTop3.map((item, idx) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-start gap-3">
                  <span className="font-display text-3xl font-bold leading-none text-[var(--accent)]">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-[var(--text-subtle)]">
                      <span className="font-semibold" style={{ color: severityColor(item.severity) }}>
                        {item.severity}
                      </span>
                      <span>·</span>
                      <span>{item.sourceName}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(item.publishedAt, lang)}</span>
                    </div>
                    <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--text)]">
                      {item.title}
                    </h4>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                  <span className="font-mono text-[var(--text-subtle)]">
                    Score {item.score}
                    {item.cves[0] ? ` · ${item.cves[0]}` : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onAskAi(item)}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      {copy.feed.askAi}
                    </button>
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                    >
                      {copy.feed.openSource}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Main Threat Card Grid */}
      {news && filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-lg font-semibold text-[var(--text)]">{copy.feed.emptyTitle}</p>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">{copy.feed.emptyBody}</p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-2 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.feed.resetFilters}
          </button>
        </div>
      ) : (
        news && (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visibleArticles.map((article) => {
                const isSaved = savedSet.has(article.id);
                return (
                  <article
                    key={article.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition hover:border-[var(--border-strong)]"
                  >
                    <ThreatCanvasThumb
                      seed={article.id}
                      severity={article.severity}
                      palette={palette}
                      mode={mode}
                      category={article.category}
                    />
                    <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-[var(--text-subtle)]">
                          <span
                            className="font-semibold"
                            style={{ color: severityColor(article.severity) }}
                          >
                            {article.severity}
                          </span>
                          <span>·</span>
                          <span className="truncate text-[var(--text-muted)]">{article.sourceName}</span>
                          <span>·</span>
                          <span>{formatRelativeTime(article.publishedAt, lang)}</span>
                        </div>

                        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[var(--text)]">
                          <a
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition hover:text-[var(--accent)]"
                          >
                            {article.title}
                          </a>
                        </h3>

                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-muted)]">
                          {article.summary}
                        </p>

                        {article.cves.length > 0 && (
                          <p className="mt-3 font-mono text-[11px] text-[var(--accent)]">
                            {article.cves.slice(0, 3).join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleSave(article.id)}
                            aria-label={isSaved ? copy.feed.saved : copy.feed.save}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition ${
                              isSaved
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                            <span className="hidden sm:inline">
                              {isSaved ? copy.feed.saved : copy.feed.save}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onReadText(`${article.title}. ${article.summary}`, article.sourceName)
                            }
                            aria-label={copy.feed.readStory}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">{copy.feed.readStory}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onAskAi(article)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {copy.feed.askAi}
                          </button>
                        </div>

                        <a
                          href={article.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination Footer */}
            <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-5 sm:flex-row">
              <p className="font-mono text-xs text-[var(--text-muted)]">
                {copy.feed.showing} {visibleArticles.length} {copy.feed.of} {filtered.length}
              </p>
              {visibleArticles.length < filtered.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + 20)}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {copy.feed.loadMore}
                </button>
              )}
            </div>
          </>
        )
      )}
    </section>
  );
}
