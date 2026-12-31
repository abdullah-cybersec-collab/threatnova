import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search, Sparkles, X } from 'lucide-react';
import type { CisaEntry, CisaResponse, LangCode } from '../types';
import { getCopy } from '../lib/i18n';
import { downloadCsv } from '../lib/exportCsv';

interface KevMatrixSectionProps {
  lang: LangCode;
  cisa: CisaResponse | null;
  loading: boolean;
  onAskAiCve: (entry: CisaEntry) => void;
}

type SortKey = 'dateAdded' | 'dueDate' | 'vendorProject' | 'severity';

const SEV_RANK: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 3,
  ELEVATED: 2,
  MODERATE: 1,
  WATCH: 0,
};

export function KevMatrixSection({ lang, cisa, loading, onAskAiCve }: KevMatrixSectionProps) {
  const copy = getCopy(lang);
  const [query, setQuery] = useState('');
  const [ransomOnly, setRansomOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('dateAdded');
  const [sortAsc, setSortAsc] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const [inspected, setInspected] = useState<CisaEntry | null>(null);

  const filtered = useMemo(() => {
    const entries = cisa?.entries ?? [];
    const q = query.trim().toLowerCase();

    const list = entries.filter((e) => {
      if (ransomOnly && e.knownRansomwareCampaignUse.toLowerCase() !== 'known') return false;
      if (q) {
        const hay = `${e.cveID} ${e.vendorProject} ${e.product} ${e.vulnerabilityName} ${e.cwes.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'severity') {
        cmp = (SEV_RANK[a.severity] ?? 0) - (SEV_RANK[b.severity] ?? 0);
      } else {
        cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [cisa, query, ransomOnly, sortKey, sortAsc]);

  const rows = filtered.slice(0, visibleCount);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleExport = () => {
    downloadCsv(
      `cisa-kev-matrix-${new Date().toISOString().slice(0, 10)}.csv`,
      ['CVE ID', 'Vendor', 'Product', 'Vulnerability', 'Severity', 'Added', 'Due Date', 'Ransomware', 'Required Action'],
      filtered.map((e) => [
        e.cveID,
        e.vendorProject,
        e.product,
        e.vulnerabilityName,
        e.severity,
        e.dateAdded,
        e.dueDate,
        e.knownRansomwareCampaignUse,
        e.requiredAction,
      ])
    );
  };

  return (
    <section id="kev" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {copy.kev.sectionTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{copy.kev.sectionSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(20);
              }}
              placeholder={copy.kev.searchPlaceholder}
              className="w-60 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] py-1.5 ps-8 pe-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setRansomOnly((v) => !v);
              setVisibleCount(20);
            }}
            className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              ransomOnly
                ? 'border-[var(--sev-critical)] bg-[var(--sev-critical)]/15 text-[var(--sev-critical)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
            }`}
          >
            {copy.kev.ransomOnly}
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            {copy.kev.exportCsv}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                <th className="px-4 py-3 text-start">{copy.kev.colCve}</th>
                <th className="px-4 py-3 text-start">
                  <button
                    type="button"
                    onClick={() => toggleSort('vendorProject')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                  >
                    {copy.kev.colVendor}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-start">{copy.kev.colTitle}</th>
                <th className="px-4 py-3 text-start">
                  <button
                    type="button"
                    onClick={() => toggleSort('severity')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                  >
                    {copy.kev.colSeverity}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-start">
                  <button
                    type="button"
                    onClick={() => toggleSort('dateAdded')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                  >
                    {copy.kev.colAdded}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-start">
                  <button
                    type="button"
                    onClick={() => toggleSort('dueDate')}
                    className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                  >
                    {copy.kev.colDue}
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-start">{copy.kev.colRansom}</th>
                <th className="px-4 py-3 text-end" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-xs text-[var(--text-muted)]">
                    Loading CISA KEV catalog...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-xs text-[var(--text-muted)]">
                    No matching vulnerabilities found.
                  </td>
                </tr>
              ) : (
                rows.map((entry) => {
                  const knownRansom = entry.knownRansomwareCampaignUse.toLowerCase() === 'known';
                  return (
                    <tr
                      key={entry.cveID}
                      className="transition hover:bg-[var(--surface-2)]/70"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[var(--accent)]">
                        {entry.cveID}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-[var(--text)]">{entry.vendorProject}</p>
                        <p className="text-[var(--text-subtle)]">{entry.product}</p>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-[var(--text-muted)]">
                        {entry.vulnerabilityName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] font-semibold">
                        <span
                          style={{
                            color:
                              entry.severity === 'CRITICAL'
                                ? 'var(--sev-critical)'
                                : entry.severity === 'HIGH'
                                  ? 'var(--sev-high)'
                                  : 'var(--sev-watch)',
                          }}
                        >
                          {entry.severity}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                        {entry.dateAdded}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[var(--text-muted)]">
                        {entry.dueDate}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                        <span
                          className={
                            knownRansom ? 'font-semibold text-[var(--sev-critical)]' : 'text-[var(--text-subtle)]'
                          }
                        >
                          {knownRansom ? copy.kev.yes : copy.kev.no}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-end">
                        <button
                          type="button"
                          onClick={() => setInspected(entry)}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          {copy.kev.inspect}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {rows.length < filtered.length && (
          <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3">
            <span className="font-mono text-xs text-[var(--text-subtle)]">
              {copy.feed.showing} {rows.length} {copy.feed.of} {filtered.length}
            </span>
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 20)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-2)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              {copy.feed.loadMore}
            </button>
          </div>
        )}
      </div>

      {/* Inspect CVE Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={inspected.cveID}
          onClick={() => setInspected(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-[var(--accent)]">
                  {inspected.cveID} · {inspected.severity}
                </p>
                <h3 className="mt-1 text-xl font-bold text-[var(--text)]">
                  {inspected.vulnerabilityName}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {inspected.vendorProject} — {inspected.product}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspected(null)}
                aria-label={copy.kev.close}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <p className="leading-relaxed text-[var(--text-muted)]">
                {inspected.shortDescription}
              </p>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">
                    {copy.kev.colAdded}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--text)]">{inspected.dateAdded}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">
                    {copy.kev.colDue}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--text)]">{inspected.dueDate}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">
                    {copy.kev.colRansom}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[var(--text)]">
                    {inspected.knownRansomwareCampaignUse}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {copy.kev.requiredAction}
                </h4>
                <p className="mt-1 text-sm text-[var(--text)]">{inspected.requiredAction}</p>
              </div>

              {inspected.cwes.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {copy.kev.cwes}
                  </h4>
                  <p className="mt-1 font-mono text-xs text-[var(--accent)]">
                    {inspected.cwes.join(' · ')}
                  </p>
                </div>
              )}

              {inspected.notes && (
                <p className="break-all font-mono text-[11px] text-[var(--text-subtle)]">
                  {inspected.notes}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={() => setInspected(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                {copy.kev.close}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspected;
                  setInspected(null);
                  onAskAiCve(target);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-strong)]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {copy.kev.askAiCve}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
