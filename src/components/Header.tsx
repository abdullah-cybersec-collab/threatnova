import { useEffect, useState } from 'react';
import {
  Bot,
  Keyboard,
  Languages,
  LogIn,
  Menu,
  Moon,
  MousePointer2,
  RefreshCw,
  Shield,
  Sun,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ColorMode, LangCode, ThemePaletteId } from '../types';
import { getCopy } from '../lib/i18n';
import { THEMES } from '../lib/themes';

interface HeaderProps {
  lang: LangCode;
  onToggleLang: () => void;
  mode: ColorMode;
  onToggleMode: () => void;
  palette: ThemePaletteId;
  onSelectPalette: (id: ThemePaletteId) => void;
  isReading: boolean;
  onToggleReadPage: () => void;
  cursorFx: boolean;
  onToggleCursorFx: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenAssistant: () => void;
  onOpenShortcuts: () => void;
  onRefresh: () => void;
  syncing: boolean;
  syncedAt: string | null;
  accountHandle: string | null;
  onOpenAuth: () => void;
}

export function Header({
  lang,
  onToggleLang,
  mode,
  onToggleMode,
  palette,
  onSelectPalette,
  isReading,
  onToggleReadPage,
  cursorFx,
  onToggleCursorFx,
  soundOn,
  onToggleSound,
  onOpenAssistant,
  onOpenShortcuts,
  onRefresh,
  syncing,
  syncedAt,
  accountHandle,
  onOpenAuth,
}: HeaderProps) {
  const t = getCopy(lang);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setUtcTime(now.toISOString().slice(11, 19) + ' UTC');
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const navItems = [
    { href: '#overview', label: t.nav.overview },
    { href: '#feed', label: t.nav.feed },
    { href: '#kev', label: t.nav.kev },
    { href: '#analyzer', label: t.nav.analyzer },
    { href: '#creator', label: t.nav.creator },
  ];

  const syncLabel = syncedAt
    ? new Date(syncedAt).toISOString().slice(11, 16) + 'Z'
    : '--:--';

  return (
    <div className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
      {/* Primary Top Bar Contract: 3 clean single-line zones */}
      <header className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#overview"
          className="flex shrink-0 items-center gap-2.5 font-display text-2xl font-bold tracking-wider text-[var(--text)] whitespace-nowrap"
        >
          <Shield className="h-5 w-5 text-[var(--accent)]" strokeWidth={2.2} />
          <span>{t.brand}</span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--text-muted)] md:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-1 transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenAuth}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              accountHandle
                ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]'
            }`}
          >
            {accountHandle ? <UserCheck className="h-3.5 w-3.5" /> : <LogIn className="h-3.5 w-3.5" />}
            <span>{accountHandle ? `@${accountHandle}` : lang === 'ur' ? 'لاگ ان' : 'Sign in'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-transform duration-150 hover:bg-[var(--accent-strong)] active:scale-95 whitespace-nowrap"
          >
            <Bot className="h-4 w-4" />
            <span>{t.aiAssistant}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text)] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Workspace Control Strip (6 Themes, Light/Dark, EN/UR, Read Page, Cursor FX, Sound, Sync) */}
      <div className="hidden border-t border-[var(--border)] bg-[var(--surface)]/75 md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6 lg:px-8">
          {/* 6 Theme Swatches */}
          <div className="flex items-center gap-2.5">
            <span className="text-[var(--text-subtle)] whitespace-nowrap">{t.toolbar.theme}:</span>
            <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1">
              {THEMES.map((th) => {
                const active = palette === th.id;
                const swatch = mode === 'dark' ? th.darkSwatch : th.lightSwatch;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onSelectPalette(th.id)}
                    title={lang === 'ur' ? th.labelUr : th.labelEn}
                    className={`flex items-center gap-1.5 rounded-md px-2 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--text)] ring-1 ring-[var(--border-strong)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="hidden lg:inline">{lang === 'ur' ? th.labelUr : th.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Utility Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMode}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
            >
              {mode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{mode === 'dark' ? t.toolbar.light : t.toolbar.dark}</span>
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleReadPage}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
                isReading
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{isReading ? t.toolbar.reading : t.toolbar.readPage}</span>
            </button>

            <button
              type="button"
              onClick={onToggleCursorFx}
              title={t.toolbar.cursorFx}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
                cursorFx
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{t.toolbar.cursorFx}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title={t.toolbar.sound}
              aria-label={t.toolbar.sound}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5 text-[var(--accent)]" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onOpenShortcuts}
              title={t.toolbar.shortcuts}
              aria-label={t.toolbar.shortcuts}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin text-[var(--accent)]' : ''}`} />
              <span>{utcTime || syncLabel}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden">
          <nav className="mb-4 flex flex-col gap-2 text-sm font-medium">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {THEMES.map((th) => {
              const active = palette === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => onSelectPalette(th.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: mode === 'dark' ? th.darkSwatch : th.lightSwatch }}
                  />
                  <span>{lang === 'ur' ? th.labelUr : th.labelEn}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={onToggleMode}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] py-2 font-medium text-[var(--text)]"
            >
              {mode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {mode === 'dark' ? t.toolbar.light : t.toolbar.dark}
            </button>
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] py-2 font-medium text-[var(--text)]"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent)]" />
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleReadPage();
                setMobileOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] py-2 font-medium text-[var(--text)]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              {t.toolbar.readPage}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
