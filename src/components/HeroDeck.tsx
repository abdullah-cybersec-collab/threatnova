import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Search, Sparkles, ShieldAlert, Volume2, X } from 'lucide-react';
import type {
  CisaResponse,
  ColorMode,
  LangCode,
  NewsResponse,
  SeverityLevel,
  ThemePaletteId,
} from '../types';
import { getCopy } from '../lib/i18n';
import { getCanvasColors } from '../lib/themes';

interface HeroDeckProps {
  lang: LangCode;
  palette: ThemePaletteId;
  mode: ColorMode;
  news: NewsResponse | null;
  cisa: CisaResponse | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onJumpBrief: () => void;
  onJumpAnalyzer: () => void;
  onReadPage: () => void;
  isReading: boolean;
}

export function HeroDeck({
  lang,
  palette,
  mode,
  news,
  cisa,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onJumpBrief,
  onJumpAnalyzer,
  onReadPage,
  isReading,
}: HeroDeckProps) {
  const copy = getCopy(lang);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const metrics = useMemo(() => {
    const activeStreams = news?.activeSources ?? 0;
    const totalStreams = news?.totalSources ?? 19;
    const liveSignals = news?.articles.length ?? 0;
    const kevTotal = cisa?.totalCount ?? 0;
    const criticalAlerts = news
      ? news.articles.filter((a) => a.severity === 'CRITICAL').length
      : 0;

    const critShare = liveSignals > 0 ? Math.min(100, Math.round((criticalAlerts / liveSignals) * 100)) : 0;
    const kev30 = cisa?.stats.last30Days ?? 0;
    const kevPressure = Math.min(100, Math.round((kev30 / 25) * 100));
    const ransomCount = cisa?.stats.ransomwareCount ?? 0;
    const ransomShare = kevTotal > 0 ? Math.round((ransomCount / kevTotal) * 100) : 0;

    // Composite live condition index (0-100)
    const composite =
      news || cisa
        ? Math.min(99, Math.max(18, Math.round(critShare * 0.42 + kevPressure * 0.36 + ransomShare * 0.22)))
        : 0;

    let conditionLevel: SeverityLevel = 'WATCH';
    if (composite >= 72) conditionLevel = 'CRITICAL';
    else if (composite >= 55) conditionLevel = 'HIGH';
    else if (composite >= 40) conditionLevel = 'ELEVATED';
    else if (composite >= 25) conditionLevel = 'MODERATE';

    return {
      activeStreams,
      totalStreams,
      liveSignals,
      kevTotal,
      criticalAlerts,
      critShare,
      kev30,
      kevPressure,
      ransomShare,
      composite,
      conditionLevel,
    };
  }, [news, cisa]);

  // Subtle animated radar canvas inside the right threat condition card
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let angle = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const { accent, muted } = getCanvasColors(palette, mode);

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.42;
      const maxR = Math.min(w, h) * 0.46;

      // Concentric range rings
      ctx.strokeStyle = muted;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR / 3) * i, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.stroke();

      // Rotating radar sweep sector
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, angle - 0.55, angle);
      ctx.closePath();
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
      grad.addColorStop(0, `${accent}00`);
      grad.addColorStop(1, `${accent}26`);
      ctx.fillStyle = grad;
      ctx.fill();

      // Leading edge
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
      ctx.strokeStyle = `${accent}55`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.restore();

      // Signal blips positioned deterministically
      for (let i = 0; i < 5; i++) {
        const ba = i * 1.28 + 0.4;
        const br = maxR * (0.28 + (i % 3) * 0.24);
        const bx = cx + Math.cos(ba) * br;
        const by = cy + Math.sin(ba) * br;
        const diff = Math.abs(Math.atan2(Math.sin(angle - ba), Math.cos(angle - ba)));
        const pulse = diff < 0.7 ? 1 : 0.3;
        ctx.beginPath();
        ctx.arc(bx, by, diff < 0.5 ? 3.2 : 2, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.globalAlpha = pulse * 0.85;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!prefersReduced) {
        angle += 0.012;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [palette, mode]);

  // SVG semicircular threat gauge math
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - metrics.composite / 100);
  const levelColor =
    metrics.conditionLevel === 'CRITICAL'
      ? 'var(--sev-critical)'
      : metrics.conditionLevel === 'HIGH'
        ? 'var(--sev-high)'
        : metrics.conditionLevel === 'ELEVATED'
          ? 'var(--sev-elevated)'
          : 'var(--accent)';

  return (
    <section
      id="overview"
      className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8 lg:pt-12"
    >
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Hero Command Column */}
        <div className="flex flex-col justify-between gap-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-6 shadow-[var(--shadow-card)] backdrop-blur-sm sm:p-8 lg:col-span-7">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">
              {copy.hero.kicker}
            </p>
            <h1 className="font-display text-4xl font-bold uppercase leading-[0.98] tracking-tight text-[var(--text)] [text-wrap:balance] sm:text-6xl">
              {copy.hero.titleLine1}
              <br />
              <span className="text-[var(--accent)]">{copy.hero.titleLine2}</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              {copy.hero.subtitle}
            </p>
          </div>

          <div className="space-y-4">
            {/* Global Live Search */}
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={copy.hero.searchPlaceholder}
                aria-label={copy.hero.searchPlaceholder}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] py-3 ps-10 pe-16 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] transition focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute end-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-subtle)] sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onJumpBrief}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-strong)]"
              >
                <Sparkles className="h-4 w-4" />
                {copy.hero.ctaBrief}
              </button>
              <button
                type="button"
                onClick={onJumpAnalyzer}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <ShieldAlert className="h-4 w-4" />
                {copy.hero.ctaAnalyze}
              </button>
              <button
                type="button"
                onClick={onReadPage}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                  isReading
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                {isReading ? copy.toolbar.reading : copy.toolbar.readPage}
              </button>
            </div>
          </div>

          {/* 4-Metric KPI Strip */}
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">
                {metrics.activeStreams}/{metrics.totalStreams}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{copy.hero.statStreams}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">
                {metrics.liveSignals}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{copy.hero.statSignals}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[var(--text)]">
                {metrics.kevTotal.toLocaleString()}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{copy.hero.statKev}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[var(--sev-critical)]">
                {metrics.criticalAlerts}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{copy.hero.statCritical}</p>
            </div>
          </div>
        </div>

        {/* Right Threat Condition Arc Gauge Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-6 shadow-[var(--shadow-card)] backdrop-blur-sm sm:p-7 lg:col-span-5">
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
              {copy.hero.gaugeTitle}
            </h2>
            <span
              className="font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: levelColor }}
            >
              {news || cisa ? copy.hero.conditionLevels[metrics.conditionLevel] : '—'}
            </span>
          </div>

          <div className="relative z-10 my-4 flex flex-col items-center">
            <svg viewBox="0 0 220 130" className="w-full max-w-[260px]" aria-hidden="true">
              <path
                d="M 26 112 A 84 84 0 0 1 194 112"
                fill="none"
                stroke="var(--surface-3)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 26 112 A 84 84 0 0 1 194 112"
                fill="none"
                stroke={levelColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="-mt-12 text-center">
              <p className="font-mono text-5xl font-bold tracking-tight text-[var(--text)]">
                {news || cisa ? metrics.composite : '--'}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-subtle)]">
                / 100 Index
              </p>
            </div>
          </div>

          <div className="relative z-10 space-y-3.5 border-t border-[var(--border)] pt-5">
            {[
              {
                label: copy.hero.gaugeKevPressure,
                value: `${metrics.kev30}`,
                pct: metrics.kevPressure,
              },
              {
                label: copy.hero.gaugeCritShare,
                value: `${metrics.critShare}%`,
                pct: metrics.critShare,
              },
              {
                label: copy.hero.gaugeRansomShare,
                value: `${metrics.ransomShare}%`,
                pct: metrics.ransomShare,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">{row.label}</span>
                  <span className="font-mono font-semibold text-[var(--text)]">{row.value}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.min(100, Math.max(0, row.pct))}%`,
                      backgroundColor: 'var(--accent)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
