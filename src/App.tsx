import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  CisaEntry,
  CisaResponse,
  ColorMode,
  LangCode,
  NewsResponse,
  ThemePaletteId,
  ThreatArticle,
} from './types';
import { THEMES } from './lib/themes';
import { playUiTone } from './lib/audio';
import { auth, testConnection } from './lib/firebase';
import {
  loadUserProfile,
  logoutUser,
  provisionNewUserProfile,
  syncCloudVault,
  type CloudUserProfile,
} from './lib/authService';
import type { VaultPayload } from './lib/cryptoVault';
import { CustomCursor } from './components/CustomCursor';
import { Header } from './components/Header';
import { LiveTicker } from './components/LiveTicker';
import { HeroDeck } from './components/HeroDeck';
import { AnalyticsSection } from './components/AnalyticsSection';
import { ThreatFeedSection } from './components/ThreatFeedSection';
import { KevMatrixSection } from './components/KevMatrixSection';
import { ThreatAnalyzerSection } from './components/ThreatAnalyzerSection';
import { CreatorSection } from './components/CreatorSection';
import { Footer } from './components/Footer';
import { AiAssistantDrawer } from './components/AiAssistantDrawer';
import { ReadPageBar } from './components/ReadPageBar';
import { ShortcutsModal } from './components/ShortcutsModal';
import { AuthPortalModal } from './components/AuthPortalModal';
import { AccountSecurityModal } from './components/AccountSecurityModal';

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Persisted UI preferences
  const [palette, setPalette] = useState<ThemePaletteId>(() =>
    readStored<ThemePaletteId>('cs_palette', 'crimson')
  );
  const [mode, setMode] = useState<ColorMode>(() => readStored<ColorMode>('cs_mode', 'dark'));
  const [lang, setLang] = useState<LangCode>(() => readStored<LangCode>('cs_lang', 'en'));
  const [cursorFx, setCursorFx] = useState<boolean>(() => readStored<boolean>('cs_cursor_fx', true));
  const [soundOn, setSoundOn] = useState<boolean>(() => readStored<boolean>('cs_sound', false));
  const [savedIds, setSavedIds] = useState<string[]>(() => readStored<string[]>('cs_saved_ids', []));

  // Live Intelligence Data
  const [news, setNews] = useState<NewsResponse | null>(null);
  const [cisa, setCisa] = useState<CisaResponse | null>(null);
  const [newsLoading, setNewsLoading] = useState(true);
  const [cisaLoading, setCisaLoading] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  // Firebase Auth & Encrypted Cloud Vault state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [vaultNotes, setVaultNotes] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const skipNextSyncRef = useRef(true);

  // Web Speech API (Read Page) state
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const [speechActive, setSpeechActive] = useState(false);
  const [speechPaused, setSpeechPaused] = useState(false);
  const [speechLabel, setSpeechLabel] = useState('');
  const [speechRate, setSpeechRate] = useState(1);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Sync theme, polarity, language & RTL onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.setAttribute('data-palette', palette);
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem('cs_palette', JSON.stringify(palette));
      localStorage.setItem('cs_mode', JSON.stringify(mode));
      localStorage.setItem('cs_lang', JSON.stringify(lang));
      localStorage.setItem('cs_cursor_fx', JSON.stringify(cursorFx));
      localStorage.setItem('cs_sound', JSON.stringify(soundOn));
      localStorage.setItem('cs_saved_ids', JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [palette, mode, lang, cursorFx, soundOn, savedIds]);

  // Startup Firestore connectivity probe + Auth state listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          let loaded = await loadUserProfile(user.uid);
          if (!loaded) {
            loaded = await provisionNewUserProfile(user, {
              savedIds,
              themePalette: palette,
              colorMode: mode,
              lang,
            });
          }
          skipNextSyncRef.current = true;
          setCloudProfile(loaded.profile);
          setSavedIds(loaded.vault.savedIds);
          setVaultNotes(loaded.vault.notes);
          setPalette(loaded.profile.themePalette);
          setMode(loaded.profile.colorMode);
          setLang(loaded.profile.lang);
          setLastSyncedAt(loaded.vault.updatedAtIso);
        } catch {
          // Keep local state usable if Firestore read fails during first-time setup
        }
      } else {
        setCloudProfile(null);
        setVaultNotes('');
        setLastSyncedAt(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced encrypted cloud vault sync for signed-in users
  useEffect(() => {
    if (!authReady || !authUser || !cloudProfile) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      syncCloudVault(
        authUser,
        cloudProfile,
        { savedIds, notes: vaultNotes, updatedAtIso: new Date().toISOString() },
        { themePalette: palette, colorMode: mode, lang }
      )
        .then((enc) => {
          setCloudProfile((prev) => (prev ? { ...prev, ...enc, themePalette: palette, colorMode: mode, lang } : prev));
          setLastSyncedAt(new Date().toISOString());
        })
        .catch(() => undefined);
    }, 1400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedIds, palette, mode, lang, authReady, authUser?.uid]);

  const fetchAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true);
    setNewsError(null);
    const qs = isRefresh ? '?refresh=1' : '';

    const newsTask = fetch(`/api/news${qs}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to sync threat feeds.');
        setNews(data as NewsResponse);
      })
      .catch((err) => {
        setNewsError(err instanceof Error ? err.message : 'Unable to reach live threat feeds.');
      })
      .finally(() => setNewsLoading(false));

    const cisaTask = fetch(`/api/cisa${qs}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to sync CISA KEV catalog.');
        setCisa(data as CisaResponse);
      })
      .catch(() => {
        // Keep previous CISA state if available
      })
      .finally(() => setCisaLoading(false));

    await Promise.allSettled([newsTask, cisaTask]);
    setSyncing(false);
  }, []);

  useEffect(() => {
    void fetchAllData(false);
    // Automatically refresh all 19 news streams & CISA KEV every 10 minutes
    const interval = window.setInterval(() => {
      void fetchAllData(true);
    }, 10 * 60_000);
    return () => window.clearInterval(interval);
  }, [fetchAllData]);

  // Stop speech cleanly
  const stopSpeech = useCallback(() => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    currentUtteranceRef.current = null;
    setSpeechActive(false);
    setSpeechPaused(false);
  }, [speechSupported]);

  useEffect(() => {
    return () => {
      if (speechSupported) window.speechSynthesis.cancel();
    };
  }, [speechSupported]);

  const speakText = useCallback(
    (text: string, label: string) => {
      if (!speechSupported) {
        setSpeechLabel(label);
        setSpeechActive(true);
        return;
      }
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = speechRate;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        lang === 'ur'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('ur')) ||
            voices.find((v) => v.lang.toLowerCase().includes('hi'))
          : voices.find((v) => v.lang.toLowerCase().startsWith('en-'));
      if (preferred) utt.voice = preferred;
      utt.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
      utt.onend = () => {
        setSpeechActive(false);
        setSpeechPaused(false);
      };
      utt.onerror = () => {
        setSpeechActive(false);
        setSpeechPaused(false);
      };
      currentUtteranceRef.current = utt;
      setSpeechLabel(label);
      setSpeechPaused(false);
      setSpeechActive(true);
      window.speechSynthesis.speak(utt);
    },
    [lang, speechRate, speechSupported]
  );

  const toggleReadPage = useCallback(() => {
    if (speechActive) {
      stopSpeech();
      playUiTone('toggle', soundOn);
      return;
    }
    const topTitles = (news?.articles ?? []).slice(0, 5).map((a) => a.title);
    const critCount = news ? news.articles.filter((a) => a.severity === 'CRITICAL').length : 0;
    const summary =
      lang === 'ur'
        ? `تھریٹ نووا۔ اس وقت ${news?.activeSources ?? 0} ذرائع فعال ہیں اور ${news?.articles.length ?? 0} لائیو سگنلز موجود ہیں۔ انتہائی خطرناک الرٹس کی تعداد ${critCount} ہے اور CISA KEV کیٹلاگ میں کل ${cisa?.totalCount ?? 0} کمزوریاں درج ہیں۔ اہم خبریں: ${topTitles.join('۔ ')}`
        : `ThreatNova live briefing. ${news?.activeSources ?? 0} research streams are active with ${news?.articles.length ?? 0} live signals, ${critCount} critical alerts, and ${cisa?.totalCount ?? 0} entries in the official CISA Known Exploited Vulnerabilities catalog. Top stories: ${topTitles.join('. ')}`;
    speakText(summary, lang === 'ur' ? 'لائیو صفحہ خلاصہ' : 'Live Page Summary');
    playUiTone('ping', soundOn);
  }, [speechActive, stopSpeech, news, cisa, lang, speakText, soundOn]);

  const handlePauseToggle = () => {
    if (!speechSupported) return;
    if (speechPaused) {
      window.speechSynthesis.resume();
      setSpeechPaused(false);
    } else {
      window.speechSynthesis.pause();
      setSpeechPaused(true);
    }
  };

  const handleRateChange = (nextRate: number) => {
    setSpeechRate(nextRate);
    if (speechActive && currentUtteranceRef.current && speechSupported) {
      const text = currentUtteranceRef.current.text;
      const label = speechLabel;
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.rate = nextRate;
      utt.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
      utt.onend = () => {
        setSpeechActive(false);
        setSpeechPaused(false);
      };
      currentUtteranceRef.current = utt;
      setSpeechLabel(label);
      setSpeechPaused(false);
      window.speechSynthesis.speak(utt);
    }
  };

  const cyclePalette = useCallback(() => {
    setPalette((prev) => {
      const idx = THEMES.findIndex((t) => t.id === prev);
      const next = THEMES[(idx + 1) % THEMES.length];
      return next.id;
    });
    playUiTone('toggle', soundOn);
  }, [soundOn]);

  const toggleSaveArticle = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]));
    playUiTone('click', soundOn);
  };

  const askAiAboutArticle = (article: ThreatArticle) => {
    const prompt =
      lang === 'ur'
        ? `اس سائبر سیکیورٹی خبر کا خلاصہ اور دفاعی اقدامات بتائیں: "${article.title}" (${article.sourceName}${article.cves.length ? `, ${article.cves.join(', ')}` : ''})`
        : `Explain this threat alert, its likely impact, and recommended defensive steps: "${article.title}" (${article.sourceName}${article.cves.length ? `, ${article.cves.join(', ')}` : ''})`;
    setAssistantPrompt(prompt);
    setAssistantOpen(true);
    playUiTone('ping', soundOn);
  };

  const askAiAboutCve = (entry: CisaEntry) => {
    const prompt =
      lang === 'ur'
        ? `${entry.cveID} (${entry.vendorProject} ${entry.product}) کی وضاحت کریں اور اس سے بچاؤ کے اقدامات بتائیں۔`
        : `Explain ${entry.cveID} (${entry.vendorProject} ${entry.product} — ${entry.vulnerabilityName}), its exploitation risk (Ransomware: ${entry.knownRansomwareCampaignUse}), and step-by-step remediation.`;
    setAssistantPrompt(prompt);
    setAssistantOpen(true);
    playUiTone('ping', soundOn);
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        setAssistantOpen(false);
        setShortcutsOpen(false);
        setAuthModalOpen(false);
        setAccountModalOpen(false);
        return;
      }

      if (inEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (e.key.toLowerCase() === 'a') {
        setAssistantOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'r') {
        toggleReadPage();
      } else if (e.key.toLowerCase() === 't') {
        cyclePalette();
      } else if (e.key.toLowerCase() === 'l') {
        setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
      } else if (e.key === '?') {
        setShortcutsOpen((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cyclePalette, toggleReadPage]);

  const scrollToEl = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Animated Custom Cursor (replaces default pointer/arrow on desktop) */}
      <CustomCursor enabled={cursorFx} palette={palette} mode={mode} />

      <Header
        lang={lang}
        onToggleLang={() => {
          setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
          playUiTone('toggle', soundOn);
        }}
        mode={mode}
        onToggleMode={() => {
          setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
          playUiTone('toggle', soundOn);
        }}
        palette={palette}
        onSelectPalette={(id) => {
          setPalette(id);
          playUiTone('click', soundOn);
        }}
        isReading={speechActive}
        onToggleReadPage={toggleReadPage}
        cursorFx={cursorFx}
        onToggleCursorFx={() => {
          setCursorFx((v) => !v);
          playUiTone('toggle', soundOn);
        }}
        soundOn={soundOn}
        onToggleSound={() => {
          setSoundOn((prev) => {
            const next = !prev;
            playUiTone('toggle', next);
            return next;
          });
        }}
        onOpenAssistant={() => {
          setAssistantOpen(true);
          playUiTone('ping', soundOn);
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onRefresh={() => {
          void fetchAllData(true);
          playUiTone('click', soundOn);
        }}
        syncing={syncing}
        syncedAt={news?.syncedAt ?? cisa?.syncedAt ?? null}
        accountHandle={cloudProfile?.handle ?? null}
        onOpenAuth={() => {
          if (authUser && cloudProfile) setAccountModalOpen(true);
          else setAuthModalOpen(true);
          playUiTone('click', soundOn);
        }}
      />

      {news && news.articles.length > 0 && (
        <LiveTicker
          articles={news.articles}
          lang={lang}
          onSelect={(article) => askAiAboutArticle(article)}
        />
      )}

      <main>
        <HeroDeck
          lang={lang}
          palette={palette}
          mode={mode}
          news={news}
          cisa={cisa}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchInputRef={searchInputRef}
          onJumpBrief={() => scrollToEl('brief-panel')}
          onJumpAnalyzer={() => scrollToEl('triage-panel')}
          onReadPage={toggleReadPage}
          isReading={speechActive}
        />

        <AnalyticsSection lang={lang} cisa={cisa} loading={cisaLoading} />

        <ThreatFeedSection
          lang={lang}
          palette={palette}
          mode={mode}
          news={news}
          loading={newsLoading}
          error={newsError}
          onRetry={() => void fetchAllData(true)}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          savedIds={savedIds}
          onToggleSave={toggleSaveArticle}
          onAskAi={askAiAboutArticle}
          onReadText={(text, label) => speakText(text, label)}
        />

        <KevMatrixSection
          lang={lang}
          cisa={cisa}
          loading={cisaLoading}
          onAskAiCve={askAiAboutCve}
        />

        <ThreatAnalyzerSection
          lang={lang}
          news={news}
          cisa={cisa}
          onReadText={(text, label) => speakText(text, label)}
        />

        <CreatorSection lang={lang} />
      </main>

      <Footer lang={lang} onOpenShortcuts={() => setShortcutsOpen(true)} />

      <AiAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        lang={lang}
        news={news}
        cisa={cisa}
        initialPrompt={assistantPrompt}
        onConsumePrompt={() => setAssistantPrompt(null)}
        onReadText={(text, label) => speakText(text, label)}
      />

      <ReadPageBar
        lang={lang}
        active={speechActive}
        paused={speechPaused}
        supported={speechSupported}
        label={speechLabel}
        rate={speechRate}
        onPauseToggle={handlePauseToggle}
        onStop={stopSpeech}
        onRateChange={handleRateChange}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        lang={lang}
      />

      <AuthPortalModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        lang={lang}
        savedIds={savedIds}
        palette={palette}
        mode={mode}
        onAuthSuccess={(user, profile, vault) => {
          skipNextSyncRef.current = true;
          setAuthUser(user);
          setCloudProfile(profile);
          setSavedIds(vault.savedIds);
          setVaultNotes(vault.notes);
          setPalette(profile.themePalette);
          setMode(profile.colorMode);
          setLang(profile.lang);
          setLastSyncedAt(vault.updatedAtIso);
          playUiTone('ping', soundOn);
        }}
      />

      <AccountSecurityModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        lang={lang}
        user={authUser}
        profile={cloudProfile}
        notes={vaultNotes}
        savedCount={savedIds.length}
        lastSyncedAt={lastSyncedAt}
        onSaveNotes={async (notes, rotateSalt) => {
          if (!authUser || !cloudProfile) return;
          const payload: VaultPayload = {
            savedIds,
            notes,
            updatedAtIso: new Date().toISOString(),
          };
          const enc = await syncCloudVault(authUser, cloudProfile, payload, {
            themePalette: palette,
            colorMode: mode,
            lang,
            rotateSalt,
          });
          setVaultNotes(notes);
          setCloudProfile((prev) => (prev ? { ...prev, ...enc } : prev));
          setLastSyncedAt(payload.updatedAtIso);
        }}
        onSignOut={async () => {
          await logoutUser();
          setAuthUser(null);
          setCloudProfile(null);
          setVaultNotes('');
          setLastSyncedAt(null);
        }}
      />
    </div>
  );
}
