import {
  ArrowUpRight,
  Compass,
  FolderSearch,
  Github,
  Globe,
  Linkedin,
  Mail,
  Phone,
  Radar,
  Search,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import type { LangCode } from '../types';
import { getCopy } from '../lib/i18n';

interface CreatorSectionProps {
  lang: LangCode;
}

const SKILL_ICONS = [ShieldCheck, Radar, Search, FolderSearch, Compass];

const CREATOR_LINKS = [
  {
    key: 'linkedin' as const,
    labelValue: 'in/abdullah-ansar',
    href: 'https://www.linkedin.com/in/abdullah-ansar-91485037a/',
    icon: Linkedin,
    external: true,
  },
  {
    key: 'portfolio' as const,
    labelValue: 'abdullahansar-portfolio.ai.studio',
    href: 'https://abdullahansar-portfolio.ai.studio/',
    icon: Globe,
    external: true,
  },
  {
    key: 'github' as const,
    labelValue: 'github.com/abdullah-cybersec-collab',
    href: 'https://github.com/abdullah-cybersec-collab',
    icon: Github,
    external: true,
  },
  {
    key: 'emailPrimary' as const,
    labelValue: 'abdullahansar483@gmail.com',
    href: 'mailto:abdullahansar483@gmail.com',
    icon: Mail,
    external: false,
  },
  {
    key: 'emailUni' as const,
    labelValue: '2603669@students.au.edu.pk',
    href: 'mailto:2603669@students.au.edu.pk',
    icon: Mail,
    external: false,
  },
  {
    key: 'phone' as const,
    labelValue: '03475939769',
    href: 'tel:03475939769',
    icon: Phone,
    external: false,
  },
];

export function CreatorSection({ lang }: CreatorSectionProps) {
  const copy = getCopy(lang);

  return (
    <section
      id="creator"
      className="relative mx-auto max-w-7xl border-t border-[var(--border)] px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      {/* Subtle atmospheric glow behind creator card */}
      <div
        className="pointer-events-none absolute inset-x-0 top-12 mx-auto h-96 max-w-4xl rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
        {/* Left Column — Narrative, Skill Tiles, Contact Cards (matches reference screenshot layout) */}
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
              {copy.creator.kicker}
            </div>

            <h2 className="font-display text-4xl font-bold leading-[1.02] tracking-tight text-[var(--text)] sm:text-6xl">
              {copy.creator.headingTop}
              <br />
              <span className="text-[var(--accent)]">{copy.creator.headingHighlight}</span>
            </h2>

            <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              {copy.creator.bioLead}{' '}
              <strong className="font-semibold text-[var(--text)]">{copy.creator.bioRole}</strong>{' '}
              {copy.creator.bioRest}
            </p>
          </div>

          {/* 5 Skill Cards Grid (2x2 + 1 matching reference) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {copy.creator.skills.map((skill, idx) => {
              const Icon = SKILL_ICONS[idx % SKILL_ICONS.length];
              return (
                <div
                  key={skill}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3.5 transition hover:border-[var(--accent)]/60"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <span className="text-sm font-medium text-[var(--text)]">{skill}</span>
                </div>
              );
            })}
          </div>

          {/* Social & Direct Contact Link Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {CREATOR_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.key}
                  href={item.href}
                  target={item.external ? '_blank' : undefined}
                  rel={item.external ? 'noopener noreferrer' : undefined}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 transition hover:border-[var(--accent)] hover:bg-[var(--surface-2)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:text-[var(--accent)]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text)]">
                        {copy.creator.links[item.key]}
                      </p>
                      <p className="truncate font-mono text-[10px] text-[var(--text-subtle)]">
                        {item.labelValue}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                </a>
              );
            })}
          </div>
        </div>

        {/* Right Column — Elevated Profile Card with Red-Dark Hooded Cyber Emblem */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-7 shadow-2xl sm:p-8">
            {/* Subtle top glow inside card */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
              style={{ background: 'var(--accent)' }}
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col items-center text-center">
              {/* Custom Inline SVG Hooded Cyber-Guardian Emblem (theme-aware, zero external image) */}
              <div className="relative mb-5 h-32 w-32 overflow-hidden rounded-2xl border border-[var(--accent)]/60 bg-[#0b0709] shadow-lg">
                <svg
                  viewBox="0 0 160 160"
                  className="h-full w-full"
                  role="img"
                  aria-label="Abdullah Ansar cyber emblem"
                >
                  <defs>
                    <radialGradient id="hoodGlow" cx="50%" cy="45%" r="55%">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.85" />
                      <stop offset="55%" stopColor="var(--accent-strong)" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#090608" stopOpacity="1" />
                    </radialGradient>
                    <linearGradient id="rimRed" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" />
                      <stop offset="100%" stopColor="#450a0a" />
                    </linearGradient>
                  </defs>
                  <rect width="160" height="160" fill="url(#hoodGlow)" />
                  {/* Subtle circuit grid */}
                  <g stroke="var(--accent)" strokeOpacity="0.16" strokeWidth="1">
                    <path d="M0 32H160M0 64H160M0 96H160M0 128H160" />
                    <path d="M32 0V160M64 0V160M96 0V160M128 0V160" />
                  </g>
                  {/* Shoulders / Cloak */}
                  <path
                    d="M24 160 C28 122, 52 104, 80 104 C108 104, 132 122, 136 160 Z"
                    fill="#0d090b"
                    stroke="url(#rimRed)"
                    strokeWidth="2.5"
                  />
                  {/* Hood Silhouette */}
                  <path
                    d="M80 20 C52 22, 36 52, 36 86 C36 106, 46 122, 58 128 L66 112 C56 104, 52 92, 52 78 C52 54, 64 38, 80 38 C96 38, 108 54, 108 78 C108 92, 104 104, 94 112 L102 128 C114 122, 124 106, 124 86 C124 52, 108 22, 80 20 Z"
                    fill="#0c080a"
                    stroke="var(--accent)"
                    strokeWidth="2.2"
                  />
                  {/* Dark face interior */}
                  <ellipse cx="80" cy="78" rx="28" ry="34" fill="#050406" />
                  {/* Glowing X eyes */}
                  <g stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round">
                    <path d="M62 68 L72 78 M72 68 L62 78" />
                    <path d="M88 68 L98 78 M98 68 L88 78" />
                  </g>
                  {/* Subtle visor arc */}
                  <path
                    d="M64 94 Q80 103 96 94"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  {/* Label bar at collar */}
                  <text
                    x="80"
                    y="148"
                    textAnchor="middle"
                    fill="var(--accent)"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    letterSpacing="2"
                  >
                    THE MAKER
                  </text>
                </svg>
              </div>

              <h3 className="text-2xl font-bold text-[var(--text)]">Abdullah Ansar</h3>
              <p className="mt-1 text-xs font-semibold text-[var(--accent)]">
                {copy.creator.cardRole}
              </p>

              {/* Metadata Key-Value Rows */}
              <div className="mt-6 w-full space-y-2.5 border-t border-[var(--border)] pt-5 text-xs">
                {[
                  { k: copy.creator.metaLocation, v: copy.creator.metaLocationVal },
                  { k: copy.creator.metaInstitution, v: copy.creator.metaInstitutionVal },
                  { k: copy.creator.metaFocus, v: copy.creator.metaFocusVal },
                  { k: copy.creator.metaProject, v: copy.creator.metaProjectVal },
                ].map((row) => (
                  <div key={row.k} className="flex items-center justify-between gap-4">
                    <span className="text-[var(--text-subtle)]">{row.k}</span>
                    <span className="text-end font-semibold text-[var(--text)]">{row.v}</span>
                  </div>
                ))}
              </div>

              {/* Quote Callout */}
              <div className="mt-6 w-full rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-4 text-start">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                  <p className="text-xs leading-relaxed text-[var(--text)]">
                    {copy.creator.quote}
                  </p>
                </div>
              </div>

              <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-subtle)]">
                {copy.creator.note}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
