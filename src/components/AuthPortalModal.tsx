import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MailCheck,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ColorMode, LangCode, ThemePaletteId } from '../types';
import {
  evaluatePasswordStrength,
  formatAuthError,
  HANDLE_REGEX,
  isHandleAvailable,
  loginWithGoogle,
  loginWithIdentifier,
  normalizeHandle,
  requestPasswordReset,
  signUpWithEmail,
  type CloudUserProfile,
} from '../lib/authService';
import type { VaultPayload } from '../lib/cryptoVault';
import type { User } from 'firebase/auth';

type AuthMode = 'login' | 'signup' | 'reset';

interface AuthPortalModalProps {
  open: boolean;
  onClose: () => void;
  lang: LangCode;
  savedIds: string[];
  palette: ThemePaletteId;
  mode: ColorMode;
  onAuthSuccess: (user: User, profile: CloudUserProfile, vault: VaultPayload) => void;
}

export function AuthPortalModal({
  open,
  onClose,
  lang,
  savedIds,
  palette,
  mode,
  onAuthSuccess,
}: AuthPortalModalProps) {
  const isUr = lang === 'ur';
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [identifier, setIdentifier] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Live @username availability
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');

  // Client-side rate limit cooldown against repeated failed logins
  const [failCount, setFailCount] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [nowSec, setNowSec] = useState(Math.floor(Date.now() / 1000));

  useEffect(() => {
    if (lockUntil <= Math.floor(Date.now() / 1000)) return;
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 500);
    return () => clearInterval(t);
  }, [lockUntil]);

  useEffect(() => {
    if (authMode !== 'signup') {
      setHandleStatus('idle');
      return;
    }
    const clean = normalizeHandle(handle);
    if (!clean) {
      setHandleStatus('idle');
      return;
    }
    if (!HANDLE_REGEX.test(clean)) {
      setHandleStatus('invalid');
      return;
    }
    let cancelled = false;
    setHandleStatus('checking');
    const timer = setTimeout(() => {
      isHandleAvailable(clean)
        .then((ok) => {
          if (!cancelled) setHandleStatus(ok ? 'available' : 'taken');
        })
        .catch(() => {
          if (!cancelled) setHandleStatus('idle');
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [handle, authMode]);

  if (!open) return null;

  const remainingLock = Math.max(0, lockUntil - nowSec);
  const pwStrength = evaluatePasswordStrength(password);
  const previewHandle =
    authMode === 'signup' && normalizeHandle(handle)
      ? `@${normalizeHandle(handle)}`
      : identifier && !identifier.includes('@')
        ? `@${normalizeHandle(identifier)}`
        : '@alex_sec';

  const switchMode = (next: AuthMode) => {
    setAuthMode(next);
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPw('');
  };

  const registerFailure = () => {
    const nextFails = failCount + 1;
    setFailCount(nextFails);
    if (nextFails >= 4) {
      const waitSec = Math.min(60, 10 * Math.pow(2, nextFails - 4));
      setLockUntil(Math.floor(Date.now() / 1000) + waitSec);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingLock > 0) return;
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      if (authMode === 'login') {
        const res = await loginWithIdentifier(identifier, password);
        if (res.loaded) {
          setFailCount(0);
          onAuthSuccess(res.user, res.loaded.profile, res.loaded.vault);
          onClose();
        } else {
          // Rare fallback if Auth existed without Firestore profile
          const created = await loginWithGoogle({
            savedIds,
            themePalette: palette,
            colorMode: mode,
            lang,
          });
          onAuthSuccess(created.user, created.profile, created.vault);
          onClose();
        }
      } else if (authMode === 'signup') {
        if (password !== confirmPw) {
          throw new Error(isUr ? 'پاس ورڈ اور تصدیقی پاس ورڈ مختلف ہیں۔' : 'Passwords do not match.');
        }
        const res = await signUpWithEmail({
          handle,
          email,
          password,
          displayName,
          savedIds,
          themePalette: palette,
          colorMode: mode,
          lang,
        });
        setFailCount(0);
        onAuthSuccess(res.user, res.profile, res.vault);
        onClose();
      } else {
        const sentTo = await requestPasswordReset(identifier || email);
        setNotice(
          isUr
            ? `پاس ورڈ ری سیٹ لنک ${sentTo} پر بھیج دیا گیا ہے۔`
            : `Password reset link sent to ${sentTo}. Check your inbox and spam folder.`
        );
      }
    } catch (err) {
      if (authMode === 'login') registerFailure();
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await loginWithGoogle({
        savedIds,
        themePalette: palette,
        colorMode: mode,
        lang,
      });
      setFailCount(0);
      onAuthSuccess(res.user, res.profile, res.vault);
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const strengthColors = [
    'var(--sev-critical)',
    'var(--sev-high)',
    'var(--sev-elevated)',
    'var(--sev-moderate)',
    'var(--sev-watch)',
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="ThreatNova Authentication"
      onClick={onClose}
    >
      <div
        className="relative my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute -top-2 end-0 z-20 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--text)] lg:-top-10"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Security Architecture Showcase Card (matching user reference image) */}
        <div className="hidden rounded-[2rem] border border-[var(--border-strong)] bg-[var(--surface)]/85 p-5 shadow-2xl backdrop-blur-xl lg:col-span-5 lg:block">
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-2)]/95 p-6">
            {/* Top Brand Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-md">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="font-display text-xl font-bold tracking-wide text-[var(--text)]">
                  ThreatNova
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-400">AES-256</span>
            </div>

            {/* Live Handle Preview Tile */}
            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[var(--accent)] bg-[var(--accent-soft)] font-mono text-lg font-bold text-[var(--accent)]">
                @
              </div>
              <div className="min-w-0">
                <p className="truncate font-mono text-sm font-bold text-[var(--text)]">
                  {previewHandle}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {isUr ? 'زیرو پلین ٹیکسٹ شناخت' : 'Zero-plaintext DB identity'}
                </p>
              </div>
            </div>

            {/* Security Capability Tiles */}
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                <Lock className="h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {isUr ? 'والٹ محفوظ ہے' : 'Vault Sealed'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    HKDF + AES-256-GCM active
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <KeyRound className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {isUr ? 'منفرد ہینڈل انڈیکس' : 'Unique Handle Index'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isUr ? '@یوزرنام یا ای میل سے لاگ ان' : 'Sign in with @username or email'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <MailCheck className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {isUr ? 'ون کلک ریکوری' : 'One-Click Recovery'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isUr ? 'ای میل ری سیٹ اور گوگل لاگ ان' : 'Email reset & Google OAuth'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card (matching user reference image) */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-7 shadow-2xl sm:p-9">
            <div className="flex flex-col items-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-lg" style={{ boxShadow: '0 0 32px var(--accent-glow)' }}>
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h2 className="font-display text-4xl font-bold tracking-tight text-[var(--text)]">
                ThreatNova
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                {authMode === 'login'
                  ? isUr
                    ? 'اپنے یوزرنام، ای میل یا گوگل اکاؤنٹ سے لاگ ان کریں'
                    : 'Sign in with your username, email, or Google account'
                  : authMode === 'signup'
                    ? isUr
                      ? 'اپنا محفوظ تھریٹ نووا اکاؤنٹ بنائیں'
                      : 'Create your encrypted ThreatNova analyst identity'
                    : isUr
                      ? 'پاس ورڈ ری سیٹ لنک حاصل کرنے کے لیے ای میل درج کریں'
                      : 'Enter your registered email to receive a reset link'}
              </p>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-[var(--sev-critical)]/45 bg-[var(--sev-critical)]/10 px-4 py-3 text-xs leading-relaxed text-[var(--sev-critical)]">
                {error}
              </div>
            )}

            {notice && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            {remainingLock > 0 && (
              <div className="mt-4 rounded-xl border border-[var(--sev-high)]/45 bg-[var(--sev-high)]/10 px-4 py-2.5 text-center font-mono text-xs text-[var(--sev-high)]">
                Rate-limit cooldown active. Retry in {remainingLock}s.
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
              {authMode === 'signup' && (
                <>
                  <div>
                    <div className="relative">
                      <span className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[var(--text-subtle)]">
                        @
                      </span>
                      <input
                        type="text"
                        required
                        value={handle}
                        onChange={(e) => setHandle(e.target.value)}
                        placeholder={isUr ? 'منفرد یوزرنام (مثلاً ali_sec)' : 'Unique username (e.g. ali_sec)'}
                        autoComplete="username"
                        className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] py-3 ps-8 pe-24 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                      />
                      {handleStatus !== 'idle' && (
                        <span
                          className={`pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-mono text-[10px] font-semibold ${
                            handleStatus === 'available'
                              ? 'text-emerald-400'
                              : handleStatus === 'checking'
                                ? 'text-[var(--text-subtle)]'
                                : 'text-[var(--sev-critical)]'
                          }`}
                        >
                          {handleStatus === 'available'
                            ? 'Available'
                            : handleStatus === 'checking'
                              ? 'Checking...'
                              : handleStatus === 'taken'
                                ? 'Taken'
                                : '3-24 a-z0-9_'}
                        </span>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={isUr ? 'پورا نام (اختیاری)' : 'Display name (optional)'}
                    maxLength={60}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isUr ? 'ای میل ایڈریس' : 'Email address'}
                    autoComplete="email"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </>
              )}

              {(authMode === 'login' || authMode === 'reset') && (
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    authMode === 'reset'
                      ? isUr
                        ? 'رجسٹرڈ ای میل ایڈریس'
                        : 'Registered email address'
                      : isUr
                        ? 'یوزرنام یا ای میل'
                        : 'Username or email'
                  }
                  autoComplete="username"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              )}

              {authMode !== 'reset' && (
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isUr ? 'پاس ورڈ' : 'Password'}
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] py-3 ps-4 pe-11 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)]"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {authMode === 'signup' && password.length > 0 && (
                    <div className="space-y-1.5 px-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[var(--text-subtle)]">Password strength</span>
                        <span
                          className="font-mono font-semibold"
                          style={{ color: strengthColors[pwStrength.score] }}
                        >
                          {pwStrength.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[0, 1, 2, 3, 4].map((idx) => (
                          <div
                            key={idx}
                            className="h-1 rounded-full transition-all"
                            style={{
                              backgroundColor:
                                idx <= pwStrength.score
                                  ? strengthColors[pwStrength.score]
                                  : 'var(--surface-3)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {authMode === 'signup' && (
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder={isUr ? 'پاس ورڈ کی تصدیق کریں' : 'Confirm password'}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]"
                />
              )}

              <button
                type="submit"
                disabled={busy || remainingLock > 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {authMode === 'login'
                  ? isUr
                    ? 'لاگ ان'
                    : 'Log in'
                  : authMode === 'signup'
                    ? isUr
                      ? 'اکاؤنٹ بنائیں'
                      : 'Create Account'
                    : isUr
                      ? 'ری سیٹ لنک بھیجیں'
                      : 'Send Reset Link'}
              </button>
            </form>

            {authMode !== 'reset' && (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-subtle)]">
                  <div className="h-px flex-1 bg-[var(--border)]" />
                  <span className="font-mono uppercase">{isUr ? 'یا' : 'OR'}</span>
                  <div className="h-px flex-1 bg-[var(--border)]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] py-3 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:bg-[var(--surface-3)] disabled:opacity-50"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  {isUr ? 'گوگل کے ساتھ جاری رکھیں' : 'Continue with Google'}
                </button>
              </>
            )}

            <div className="mt-5 text-center">
              {authMode === 'login' ? (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  {isUr ? 'پاس ورڈ بھول گئے؟' : 'Forgot password?'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  {isUr ? 'واپس لاگ ان پر جائیں' : 'Back to Log in'}
                </button>
              )}
            </div>
          </div>

          {/* Bottom Switch Card (matching user reference image) */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-4 text-center text-sm text-[var(--text-muted)]">
            {authMode === 'signup' ? (
              <>
                {isUr ? 'پہلے سے اکاؤنٹ موجود ہے؟ ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  {isUr ? 'لاگ ان' : 'Log in'}
                </button>
              </>
            ) : (
              <>
                {isUr ? 'اکاؤنٹ نہیں ہے؟ ' : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  {isUr ? 'سائن اپ کریں' : 'Sign up'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
