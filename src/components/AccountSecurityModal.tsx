import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { sendEmailVerification, type User } from 'firebase/auth';
import type { LangCode } from '../types';
import { requestPasswordReset, type CloudUserProfile } from '../lib/authService';

interface AccountSecurityModalProps {
  open: boolean;
  onClose: () => void;
  lang: LangCode;
  user: User | null;
  profile: CloudUserProfile | null;
  notes: string;
  savedCount: number;
  lastSyncedAt: string | null;
  onSaveNotes: (notes: string, rotateSalt?: boolean) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountSecurityModal({
  open,
  onClose,
  lang,
  user,
  profile,
  notes,
  savedCount,
  lastSyncedAt,
  onSaveNotes,
  onSignOut,
}: AccountSecurityModalProps) {
  const isUr = lang === 'ur';
  const [draftNotes, setDraftNotes] = useState(notes);
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraftNotes(notes);
  }, [notes, open]);

  if (!open || !user || !profile) return null;

  const handleSave = async (rotateSalt = false) => {
    setError(null);
    setNotice(null);
    if (rotateSalt) setRotating(true);
    else setSaving(true);
    try {
      await onSaveNotes(draftNotes, rotateSalt);
      setNotice(
        rotateSalt
          ? isUr
            ? 'نئی AES-256-GCM کلید کے ساتھ والٹ دوبارہ انکرپٹ اور محفوظ ہو گیا۔'
            : 'Vault salt rotated and re-encrypted with AES-256-GCM in Firestore.'
          : isUr
            ? 'محفوظ نوٹس کلاؤڈ والٹ میں انکرپٹ ہو کر محفوظ ہو گئے۔'
            : 'Analyst notes encrypted and synced to your cloud vault.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync encrypted vault.');
    } finally {
      setSaving(false);
      setRotating(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setNotice(null);
    try {
      await sendEmailVerification(user);
      setNotice(isUr ? 'تصدیقی ای میل دوبارہ بھیج دی گئی۔' : 'Verification email sent. Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send verification email.');
    }
  };

  const handleResetPassword = async () => {
    setError(null);
    setNotice(null);
    if (!user.email) {
      setError('No email attached to this account.');
      return;
    }
    try {
      await requestPasswordReset(user.email);
      setNotice(`Password reset link sent to ${user.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset link.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Account & Security Vault"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent)]/60 bg-[var(--accent-soft)] font-mono text-lg font-bold text-[var(--accent)]">
              @
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">{profile.displayName}</h2>
              <p className="font-mono text-xs text-[var(--accent)]">
                @{profile.handle} · {user.email || 'OAuth User'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
              Vault Sealed
            </div>
            <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
              HKDF + AES-256-GCM
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
              {user.emailVerified ? (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5 text-[var(--sev-elevated)]" />
              )}
              {user.emailVerified ? 'Email Verified' : 'Unverified Email'}
            </div>
            {!user.emailVerified && (
              <button
                type="button"
                onClick={handleResendVerification}
                className="mt-1 text-[11px] font-medium text-[var(--accent)] hover:underline"
              >
                Resend verification
              </button>
            )}
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
            <p className="text-xs font-semibold text-[var(--text)]">
              {savedCount} Synced Alerts
            </p>
            <p className="mt-1 font-mono text-[10px] text-[var(--text-subtle)]">
              {lastSyncedAt ? new Date(lastSyncedAt).toISOString().slice(11, 19) + 'Z' : 'Synced'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[var(--sev-critical)]/45 bg-[var(--sev-critical)]/10 px-4 py-2.5 text-xs text-[var(--sev-critical)]">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Encrypted Analyst Notes inside AES-256-GCM Vault */}
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="tn-vault-notes" className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {isUr ? 'انکرپٹڈ اینالسٹ نوٹس (کلاؤڈ والٹ)' : 'Encrypted Analyst Notes (Cloud Vault)'}
            </label>
            <span className="font-mono text-[10px] text-[var(--text-subtle)]">
              Zero-plaintext in DB
            </span>
          </div>
          <textarea
            id="tn-vault-notes"
            rows={4}
            maxLength={12000}
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
            placeholder={
              isUr
                ? 'نجی CVE نوٹس، IOCs یا تحقیقات یہاں محفوظ کریں۔'
                : 'Store private incident notes, IOCs, or remediation checklists encrypted across devices...'
            }
            className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] p-3.5 text-xs leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void handleSave(true)}
              disabled={rotating || saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text)] disabled:opacity-50"
            >
              {rotating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Rotate Key & Re-Encrypt
            </button>
            <button
              type="button"
              onClick={() => void handleSave(false)}
              disabled={saving || rotating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-strong)] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
              Save Encrypted Vault
            </button>
          </div>
        </div>

        {/* Account Security Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetPassword}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
              Send Password Reset
            </button>
            {user.emailVerified && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <MailCheck className="h-3.5 w-3.5" />
                Recovery ready
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={async () => {
              await onSignOut();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--sev-critical)]/40 bg-[var(--sev-critical)]/10 px-4 py-2 text-xs font-semibold text-[var(--sev-critical)] hover:bg-[var(--sev-critical)]/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            {isUr ? 'سائن آؤٹ' : 'Sign out'}
          </button>
        </div>
      </div>
    </div>
  );
}
