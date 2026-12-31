import { Github, Globe, Linkedin, Mail, Phone, Shield } from 'lucide-react';
import type { LangCode } from '../types';
import { getCopy } from '../lib/i18n';

interface FooterProps {
  lang: LangCode;
  onOpenShortcuts: () => void;
}

export function Footer({ lang, onOpenShortcuts }: FooterProps) {
  const copy = getCopy(lang);
  const year = new Date().getFullYear();

  const navItems = [
    { href: '#overview', title: copy.nav.overview, desc: copy.footer.navDesc.overview },
    { href: '#feed', title: copy.nav.feed, desc: copy.footer.navDesc.feed },
    { href: '#kev', title: copy.nav.kev, desc: copy.footer.navDesc.kev },
    { href: '#analyzer', title: copy.nav.analyzer, desc: copy.footer.navDesc.analyzer },
    { href: '#creator', title: copy.nav.creator, desc: copy.footer.navDesc.creator },
  ];

  const connectItems = [
    {
      label: 'GitHub',
      value: 'abdullah-cybersec-collab',
      href: 'https://github.com/abdullah-cybersec-collab',
      icon: Github,
      external: true,
    },
    {
      label: 'LinkedIn',
      value: 'in/abdullah-ansar-91485037a',
      href: 'https://www.linkedin.com/in/abdullah-ansar-91485037a/',
      icon: Linkedin,
      external: true,
    },
    {
      label: 'Portfolio',
      value: 'abdullahansar-portfolio.ai.studio',
      href: 'https://abdullahansar-portfolio.ai.studio/',
      icon: Globe,
      external: true,
    },
    {
      label: 'Email',
      value: 'abdullahansar483@gmail.com',
      href: 'mailto:abdullahansar483@gmail.com',
      icon: Mail,
      external: false,
    },
    {
      label: 'University Email',
      value: '2603669@students.au.edu.pk',
      href: 'mailto:2603669@students.au.edu.pk',
      icon: Mail,
      external: false,
    },
    {
      label: 'Phone',
      value: '03475939769',
      href: 'tel:03475939769',
      icon: Phone,
      external: false,
    },
  ];

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-xl font-bold uppercase leading-none tracking-wide text-[var(--text)]">
                  {copy.brand}
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-subtle)]">
                  THREAT INTEL ENGINE
                </p>
              </div>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
              {copy.footer.blurb}
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {copy.footer.builtBy}{' '}
              <a
                href="#creator"
                className="font-semibold text-[var(--accent)] hover:underline"
              >
                Abdullah Ansar
              </a>
              , Air University.
            </p>
          </div>

          {/* Navigate Column */}
          <div className="md:col-span-3">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--text-subtle)]">
              {copy.footer.navigate}
            </h3>
            <ul className="space-y-3">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="group block">
                    <p className="text-xs font-semibold text-[var(--text)] transition group-hover:text-[var(--accent)]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-subtle)]">{item.desc}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect Column */}
          <div className="md:col-span-4">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--text-subtle)]">
              {copy.footer.connect}
            </h3>
            <ul className="space-y-2.5">
              {connectItems.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.value}>
                    <a
                      href={item.href}
                      target={item.external ? '_blank' : undefined}
                      rel={item.external ? 'noopener noreferrer' : undefined}
                      className="group flex items-center gap-3 rounded-lg py-1 transition hover:text-[var(--accent)]"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] transition group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text)]">{item.label}</p>
                        <p className="truncate font-mono text-[10px] text-[var(--text-subtle)]">
                          {item.value}
                        </p>
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-[11px] text-[var(--text-subtle)] sm:flex-row">
          <p>
            © {year} Abdullah Ansar · {copy.footer.rights}
          </p>
          <button
            type="button"
            onClick={onOpenShortcuts}
            className="font-mono text-[11px] text-[var(--text-muted)] transition hover:text-[var(--accent)]"
          >
            {copy.footer.shortcutsHint}
          </button>
        </div>
      </div>
    </footer>
  );
}
