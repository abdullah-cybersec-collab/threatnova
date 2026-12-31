import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Loader2,
  ShieldAlert,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  CisaResponse,
  ExtractedIndicators,
  IndicatorAnalysis,
  LangCode,
  NewsResponse,
  ThreatBrief,
} from '../types';
import { getCopy } from '../lib/i18n';

interface ThreatAnalyzerSectionProps {
  lang: LangCode;
  news: NewsResponse | null;
  cisa: CisaResponse | null;
  onReadText: (text: string, label: string) => void;
  onBriefReady?: (brief: ThreatBrief) => void;
}

const SAMPLE_EN =
  'URGENT SECURITY ALERT: Your Microsoft 365 password expires in 2 hours. Verify immediately at http://secure-ms365-verify-login.xyz/reset or contact 185.220.101.4. Patch CVE-2024-3400 urgently.';
const SAMPLE_UR =
  'فوری انتباہ: آپ کا بینک اکاؤنٹ بند ہونے والا ہے۔ ابھی تصدیق کریں http://secure-bank-verify.xyz یا CVE-2024-3400 کی جانچ کریں۔';

export function ThreatAnalyzerSection({
  lang,
  news,
  cisa,
  onReadText,
  onBriefReady,
}: ThreatAnalyzerSectionProps) {
  const copy = getCopy(lang);

  // Daily Executive Brief state
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [brief, setBrief] = useState<ThreatBrief | null>(null);
  const [briefTime, setBriefTime] = useState<string | null>(null);

  // Indicator Triage state
  const [input, setInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<IndicatorAnalysis | null>(null);
  const [indicators, setIndicators] = useState<ExtractedIndicators | null>(null);
  const [kevHits, setKevHits] = useState<string[]>([]);

  const handleGenerateBrief = async () => {
    setBriefLoading(true);
    setBriefError(null);
    try {
      const headlines = (news?.articles ?? []).slice(0, 14).map((a) => `[${a.severity}] ${a.title} (${a.sourceName})`);
      const cisaTop = (cisa?.entries ?? [])
        .slice(0, 8)
        .map((e) => `${e.cveID} ${e.vendorProject} ${e.product}: ${e.vulnerabilityName}`);
      const metricsSummary = `Active streams: ${news?.activeSources ?? 0}/${news?.totalSources ?? 19}, Signals: ${news?.articles.length ?? 0}, CISA KEV total: ${cisa?.totalCount ?? 0}, Ransomware-linked KEV: ${cisa?.stats.ransomwareCount ?? 0}, Added last 30d: ${cisa?.stats.last30Days ?? 0}`;

      const res = await fetch('/api/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, headlines, cisaTop, metricsSummary }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate brief.');
      setBrief(data.brief);
      setBriefTime(data.generatedAt);
      onBriefReady?.(data.brief);
    } catch (err) {
      setBriefError(err instanceof Error ? err.message : 'Unable to generate brief.');
    } finally {
      setBriefLoading(false);
    }
  };

  const handleAnalyze = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed, lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setAnalysis(data.analysis);
      setIndicators(data.indicators);
      setKevHits(data.kevHits || []);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : 'Unable to analyze indicator.');
    } finally {
      setAnalyzing(false);
    }
  };

  const riskColor = (level: IndicatorAnalysis['riskLevel']) => {
    if (level === 'CRITICAL') return 'var(--sev-critical)';
    if (level === 'HIGH') return 'var(--sev-high)';
    if (level === 'MEDIUM') return 'var(--sev-elevated)';
    return 'var(--sev-watch)';
  };

  const extractedGroups = indicators
    ? [
        { label: 'URLs', items: indicators.urls },
        { label: 'Domains', items: indicators.domains },
        { label: 'IPs', items: indicators.ips },
        { label: 'CVEs', items: indicators.cves },
        { label: 'Emails', items: indicators.emails },
        { label: 'Hashes', items: indicators.hashes },
      ].filter((g) => g.items.length > 0)
    : [];

  return (
    <section id="analyzer" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--text)] sm:text-4xl">
          {copy.analyzer.sectionTitle}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{copy.analyzer.sectionSub}</p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        {/* Card A: Executive Daily Brief */}
        <div
          id="brief-panel"
          className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-[var(--text)]">
                <FileText className="h-5 w-5 text-[var(--accent)]" />
                {copy.analyzer.briefCardTitle}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{copy.analyzer.briefCardSub}</p>
            </div>
            <div className="flex items-center gap-2">
              {brief && (
                <button
                  type="button"
                  onClick={() =>
                    onReadText(
                      `${brief.headline}. ${brief.summary}. ${brief.topPriorities.join('. ')}`,
                      copy.analyzer.briefCardTitle
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {copy.analyzer.readBrief}
                </button>
              )}
              <button
                type="button"
                onClick={handleGenerateBrief}
                disabled={briefLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-strong)] disabled:opacity-60"
              >
                {briefLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {briefLoading ? copy.analyzer.generating : copy.analyzer.generateBrief}
              </button>
            </div>
          </div>

          <div className="mt-5 flex-1">
            {briefError && (
              <div className="rounded-xl border border-[var(--sev-critical)]/40 bg-[var(--sev-critical)]/10 p-4 text-xs text-[var(--sev-critical)]">
                {briefError}
              </div>
            )}

            {!brief && !briefLoading && !briefError && (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)]/50 p-6 text-center">
                <Sparkles className="h-7 w-7 text-[var(--accent)] opacity-75" />
                <p className="mt-3 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                  {copy.analyzer.emptyBrief}
                </p>
              </div>
            )}

            {briefLoading && (
              <div className="space-y-3 py-6">
                <div className="h-5 w-3/4 animate-pulse rounded bg-[var(--surface-3)]" />
                <div className="h-4 w-full animate-pulse rounded bg-[var(--surface-2)]" />
                <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--surface-2)]" />
                <div className="h-24 w-full animate-pulse rounded-xl bg-[var(--surface-2)]" />
              </div>
            )}

            {brief && !briefLoading && (
              <div className="space-y-5">
                <div>
                  {briefTime && (
                    <p className="font-mono text-[11px] text-[var(--text-subtle)]">
                      {new Date(briefTime).toUTCString()}
                    </p>
                  )}
                  <h4 className="mt-1 text-lg font-bold text-[var(--text)]">{brief.headline}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    {brief.summary}
                  </p>
                </div>

                {brief.postureNote && (
                  <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-xs font-medium text-[var(--text)]">
                    {brief.postureNote}
                  </p>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h5 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      {copy.analyzer.priorities}
                    </h5>
                    <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                      {brief.topPriorities.map((p, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-[var(--accent)]">0{i + 1}</span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h5 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text)]">
                      {copy.analyzer.actions}
                    </h5>
                    <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                      {brief.defensiveActions.map((act, i) => (
                        <li key={i} className="flex gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sev-watch)]" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card B: Suspicious Indicator Triage */}
        <div
          id="triage-panel"
          className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <div className="border-b border-[var(--border)] pb-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-[var(--text)]">
              <ShieldAlert className="h-5 w-5 text-[var(--accent)]" />
              {copy.analyzer.triageTitle}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{copy.analyzer.triageSub}</p>
          </div>

          <div className="mt-4 space-y-3">
            <textarea
              rows={4}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.analyzer.inputPlaceholder}
              className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)] sm:text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInput(lang === 'ur' ? SAMPLE_UR : SAMPLE_EN)}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                >
                  {copy.analyzer.sampleBtn}
                </button>
                {input && (
                  <button
                    type="button"
                    onClick={() => {
                      setInput('');
                      setAnalysis(null);
                      setIndicators(null);
                      setKevHits([]);
                      setAnalyzeError(null);
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-subtle)] hover:text-[var(--text)]"
                  >
                    {copy.analyzer.clearBtn}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing || !input.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
              >
                {analyzing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {analyzing ? copy.analyzer.analyzing : copy.analyzer.analyzeBtn}
              </button>
            </div>
          </div>

          {analyzeError && (
            <div className="mt-4 rounded-xl border border-[var(--sev-critical)]/40 bg-[var(--sev-critical)]/10 p-3 text-xs text-[var(--sev-critical)]">
              {analyzeError}
            </div>
          )}

          {analysis && (
            <div className="mt-5 space-y-4 border-t border-[var(--border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {analysis.categoryLabel}
                </span>
                <span
                  className="font-mono text-sm font-bold uppercase tracking-wider"
                  style={{ color: riskColor(analysis.riskLevel) }}
                >
                  {analysis.riskLevel}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text)]">
                {analysis.verdictSummary}
              </p>

              {kevHits.length > 0 && (
                <div className="rounded-xl border border-[var(--sev-critical)]/40 bg-[var(--sev-critical)]/10 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-[var(--sev-critical)]">
                    {copy.analyzer.kevMatchLabel}:
                  </span>{' '}
                  <span className="font-mono text-[var(--text)]">{kevHits.join(', ')}</span>
                </div>
              )}

              {extractedGroups.length > 0 && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    {copy.analyzer.extractedLabel}
                  </p>
                  <div className="space-y-1.5 text-xs">
                    {extractedGroups.map((g) => (
                      <p key={g.label} className="break-all">
                        <span className="font-semibold text-[var(--text-muted)]">{g.label}:</span>{' '}
                        <span className="font-mono text-[var(--accent)]">{g.items.join(', ')}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h5 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sev-high)]">
                    {copy.analyzer.redFlagsLabel}
                  </h5>
                  <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                    {analysis.redFlags.map((flag, i) => (
                      <li key={i} className="flex gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sev-high)]" />
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--sev-watch)]">
                    {copy.analyzer.recLabel}
                  </h5>
                  <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                    {analysis.recommendations.map((rec, i) => (
                      <li key={i} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sev-watch)]" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
