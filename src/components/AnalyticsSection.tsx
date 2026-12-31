import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { CisaResponse, LangCode } from '../types';
import { getCopy } from '../lib/i18n';

interface AnalyticsSectionProps {
  lang: LangCode;
  cisa: CisaResponse | null;
  loading: boolean;
}

export function AnalyticsSection({ lang, cisa, loading }: AnalyticsSectionProps) {
  const copy = getCopy(lang);
  const stats = cisa?.stats;
  const total = cisa?.totalCount || 1;

  const severityRows = [
    {
      label: 'CRITICAL',
      count: stats?.severityDist.CRITICAL ?? 0,
      color: 'var(--sev-critical)',
    },
    {
      label: 'HIGH',
      count: stats?.severityDist.HIGH ?? 0,
      color: 'var(--sev-high)',
    },
    {
      label: 'WATCH',
      count: stats?.severityDist.WATCH ?? 0,
      color: 'var(--sev-watch)',
    },
  ];

  const monthlyData = stats?.monthlyTrend ?? [];
  const vendorData = stats?.topVendors.slice(0, 7) ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {copy.analytics.sectionTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{copy.analytics.sectionSub}</p>
        </div>
        {cisa && (
          <p className="font-mono text-xs text-[var(--text-subtle)]">
            {copy.analytics.totalCatalog}: {cisa.totalCount.toLocaleString()} · v{cisa.catalogVersion}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Severity Distribution & Age Windows */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-5 sm:p-6 lg:col-span-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
              {copy.analytics.severityTitle}
            </h3>
            <div className="mt-5 space-y-4">
              {severityRows.map((row) => {
                const pct = Math.round((row.count / total) * 100);
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold" style={{ color: row.color }}>
                        {row.label}
                      </span>
                      <span className="font-mono text-[var(--text)]">
                        {row.count.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.max(row.count > 0 ? 3 : 0, pct)}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-5">
            <div>
              <p className="font-mono text-xl font-bold text-[var(--text)]">
                {stats ? stats.over30Days.toLocaleString() : '—'}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-[var(--text-muted)]">
                {copy.analytics.age30Label}
              </p>
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-[var(--text)]">
                {stats ? stats.over100Days.toLocaleString() : '—'}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-[var(--text-muted)]">
                {copy.analytics.age100Label}
              </p>
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-[var(--sev-critical)]">
                {stats ? stats.ransomwareCount.toLocaleString() : '—'}
              </p>
              <p className="mt-0.5 text-[11px] leading-tight text-[var(--text-muted)]">
                {copy.analytics.ransomwareLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Monthly Exploitation Additions Chart */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-5 sm:p-6 lg:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            {copy.analytics.trendTitle}
          </h3>
          <div className="mt-4 h-[230px] w-full">
            {loading && monthlyData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl bg-[var(--surface-2)] text-xs text-[var(--text-subtle)]">
                Loading telemetry...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: 'var(--text-subtle)', fontSize: 10 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--text-subtle)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--accent-soft)' }}
                    contentStyle={{
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '10px',
                      color: 'var(--text)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="KEV Added"
                    fill="var(--accent)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="ransomware"
                    name="Ransomware"
                    fill="var(--sev-high)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Most Targeted Vendors Chart */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/90 p-5 sm:p-6 lg:col-span-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            {copy.analytics.vendorTitle}
          </h3>
          <div className="mt-4 h-[230px] w-full">
            {loading && vendorData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl bg-[var(--surface-2)] text-xs text-[var(--text-subtle)]">
                Loading vendors...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={vendorData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 6, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: 'var(--text-subtle)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="vendor"
                    width={84}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--accent-soft)' }}
                    contentStyle={{
                      backgroundColor: 'var(--surface-2)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '10px',
                      color: 'var(--text)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="KEVs"
                    fill="var(--accent)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
