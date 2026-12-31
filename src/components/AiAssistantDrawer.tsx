import { useEffect, useRef, useState } from 'react';
import { Copy, Loader2, Send, Sparkles, Trash2, Volume2, X, Check } from 'lucide-react';
import type { ChatMessage, CisaResponse, LangCode, NewsResponse } from '../types';
import { getCopy } from '../lib/i18n';

interface AiAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: LangCode;
  news: NewsResponse | null;
  cisa: CisaResponse | null;
  initialPrompt: string | null;
  onConsumePrompt: () => void;
  onReadText: (text: string, label: string) => void;
}

export function AiAssistantDrawer({
  open,
  onClose,
  lang,
  news,
  cisa,
  initialPrompt,
  onConsumePrompt,
  onReadText,
}: AiAssistantDrawerProps) {
  const copy = getCopy(lang);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const buildContext = () => {
    const topNews = (news?.articles ?? [])
      .slice(0, 8)
      .map((a) => `- [${a.severity}] ${a.title} (${a.sourceName})${a.cves.length ? ` CVEs: ${a.cves.join(', ')}` : ''}`)
      .join('\n');
    const topKev = (cisa?.entries ?? [])
      .slice(0, 6)
      .map((e) => `- ${e.cveID} (${e.vendorProject} ${e.product}) Ransomware=${e.knownRansomwareCampaignUse} Due=${e.dueDate}`)
      .join('\n');
    return `Active Streams: ${news?.activeSources ?? 0}/${news?.totalSources ?? 19} | Total KEV: ${cisa?.totalCount ?? 0}\nTop Headlines:\n${topNews}\nRecent CISA KEV:\n${topKev}`;
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          context: buildContext(),
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assistant request failed.');

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-send prefilled prompt when triggered from a card or KEV row
  useEffect(() => {
    if (open && initialPrompt) {
      onConsumePrompt();
      void sendMessage(initialPrompt);
    }
  }, [open, initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!open) return null;

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.content).catch(() => undefined);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-md flex-col border-s border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={copy.assistant.title}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text)]">{copy.assistant.title}</h2>
              <p className="font-mono text-[10px] text-[var(--text-subtle)]">
                {copy.assistant.subtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                aria-label={copy.assistant.clear}
                title={copy.assistant.clear}
                className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant"
              className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.length === 0 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-xs leading-relaxed text-[var(--text-muted)]">
                {copy.assistant.welcome}
              </div>
              <div className="space-y-2">
                {copy.assistant.quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="block w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-start text-xs text-[var(--text)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                  msg.role === 'user'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]'
                }`}
              >
                {msg.content}
              </div>
              {msg.role === 'assistant' && (
                <div className="mt-1.5 flex items-center gap-3 px-1">
                  <button
                    type="button"
                    onClick={() => handleCopy(msg)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)] hover:text-[var(--text)]"
                  >
                    {copiedId === msg.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedId === msg.id ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onReadText(msg.content, copy.assistant.title)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-subtle)] hover:text-[var(--accent)]"
                  >
                    <Volume2 className="h-3 w-3" />
                    {copy.feed.readStory}
                  </button>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              {copy.assistant.thinking}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[var(--sev-critical)]/40 bg-[var(--sev-critical)]/10 p-3 text-xs text-[var(--sev-critical)]">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(draft);
          }}
          className="border-t border-[var(--border)] p-4"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(draft);
                }
              }}
              placeholder={copy.assistant.placeholder}
              className="flex-1 resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              aria-label={copy.assistant.send}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
