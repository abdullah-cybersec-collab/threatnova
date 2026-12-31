import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Shared Gemini client (server-side only, never exposed to client)
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// ================================================================
// 19 Allowlisted Real Cybersecurity Research Feeds
// ================================================================
interface FeedSource {
  id: string;
  name: string;
  url: string;
  color: string;
}

const FEEDS: FeedSource[] = [
  { id: 'bleepingcomputer', name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/', color: '#ef4444' },
  { id: 'thehackernews', name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', color: '#f97316' },
  { id: 'krebs', name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/', color: '#38bdf8' },
  { id: 'securityweek', name: 'SecurityWeek', url: 'https://feeds.feedburner.com/securityweek', color: '#eab308' },
  { id: 'therecord', name: 'The Record', url: 'https://therecord.media/feed', color: '#22c55e' },
  { id: 'darkreading', name: 'Dark Reading', url: 'https://www.darkreading.com/rss.xml', color: '#a855f7' },
  { id: 'cisa', name: 'CISA Advisories', url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml', color: '#06b6d4' },
  { id: 'schneier', name: 'Schneier on Security', url: 'https://www.schneier.com/feed/atom/', color: '#94a3b8' },
  { id: 'nakedsecurity', name: 'Sophos News', url: 'https://news.sophos.com/en-us/feed/', color: '#3b82f6' },
  { id: 'malwarebytes', name: 'Malwarebytes Labs', url: 'https://www.malwarebytes.com/blog/feed/index.xml', color: '#60a5fa' },
  { id: 'unit42', name: 'Unit 42', url: 'https://unit42.paloaltonetworks.com/feed/', color: '#f43f5e' },
  { id: 'talos', name: 'Cisco Talos', url: 'https://blog.talosintelligence.com/rss/', color: '#10b981' },
  { id: 'grahamcluley', name: 'Graham Cluley', url: 'https://grahamcluley.com/feed/', color: '#f59e0b' },
  { id: 'helpnet', name: 'Help Net Security', url: 'https://www.helpnetsecurity.com/feed/', color: '#ec4899' },
  { id: 'welivesecurity', name: 'WeLiveSecurity', url: 'https://www.welivesecurity.com/en/rss/feed/', color: '#14b8a6' },
  { id: 'sans', name: 'SANS ISC', url: 'https://isc.sans.edu/rssfeed.xml', color: '#fb923c' },
  { id: 'hackread', name: 'Hackread', url: 'https://hackread.com/feed/', color: '#e11d48' },
  { id: 'infosecmag', name: 'Infosecurity Mag', url: 'https://www.infosecurity-magazine.com/rss/news/', color: '#8b5cf6' },
  { id: 'wiredsec', name: 'Wired Security', url: 'https://www.wired.com/feed/category/security/latest/rss', color: '#cbd5e1' },
];

type SeverityLevel = 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'MODERATE' | 'WATCH';
type CategoryId =
  | 'all'
  | 'ransomware'
  | 'zerodays'
  | 'breaches'
  | 'apt'
  | 'malware'
  | 'phishing'
  | 'ai';

interface ThreatArticle {
  id: string;
  title: string;
  link: string;
  summary: string;
  sourceId: string;
  sourceName: string;
  sourceColor: string;
  publishedAt: string;
  severity: SeverityLevel;
  score: number;
  category: Exclude<CategoryId, 'all'>;
  cves: string[];
  tags: string[];
}

interface CisaEntry {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
  knownRansomwareCampaignUse: string;
  notes: string;
  cwes: string[];
  severity: SeverityLevel;
  ageDays: number;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function safeHttpUrl(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const u = new URL(raw.trim());
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

function asText(val: unknown): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    if (typeof rec['#text'] === 'string') return rec['#text'];
    if (typeof rec['@_href'] === 'string') return rec['@_href'];
  }
  return '';
}

function extractCves(text: string): string[] {
  const matches = text.match(/CVE-\d{4}-\d{4,7}/gi) ?? [];
  return Array.from(new Set(matches.map((m) => m.toUpperCase()))).slice(0, 6);
}

function classifyCategory(text: string): Exclude<CategoryId, 'all'> {
  const t = text.toLowerCase();
  if (/(ransomware|lockbit|akira|clop|blackcat|extortion|encrypts|qilin|ransomhub)/.test(t)) return 'ransomware';
  if (/(zero-day|0-day|cve-\d{4}|actively exploited|rce|remote code execution|flaw|patch tuesday|vulnerability|kev)/.test(t)) return 'zerodays';
  if (/(data breach|exposed|leaked|stolen records|compromised database|hack exposes|million users)/.test(t)) return 'breaches';
  if (/(apt\d+|nation-state|state-sponsored|lazarus|sandworm|volt typhoon|salt typhoon|espionage|cozy bear|fancy bear|china|russia|iran|north korea)/.test(t)) return 'apt';
  if (/(phishing|scam|smishing|vishing|social engineering|credential theft|impersonat| BEC |business email)/.test(t)) return 'phishing';
  if (/(ai |artificial intelligence|llm|chatgpt|deepfake|prompt injection|model poisoning|ai-powered|autonomous agent)/.test(t)) return 'ai';
  return 'malware';
}

function extractTags(text: string): string[] {
  const dictionary: Array<[string, RegExp]> = [
    ['Zero-Day', /zero-day|0-day/i],
    ['RCE', /\brce\b|remote code execution/i],
    ['Ransomware', /ransomware/i],
    ['Patch', /\bpatch(ed|es|ing)?\b|update/i],
    ['Exploit', /\bexploit(ed|ation|s)?\b/i],
    ['Phishing', /phish/i],
    ['Backdoor', /backdoor/i],
    ['Infostealer', /stealer|infostealer/i],
    ['Supply Chain', /supply[- ]chain/i],
    ['Cloud', /\b(aws|azure|gcp|cloud|kubernetes|k8s)\b/i],
    ['Linux', /\blinux\b/i],
    ['Windows', /\bwindows\b/i],
    ['macOS', /\bmacos\b/i],
    ['Android', /\bandroid\b/i],
    ['Chrome', /\bchrome\b/i],
    ['AI', /\b(ai|llm|gpt|deepfake|prompt injection)\b/i],
    ['Breach', /\bbreach|leak(ed)?\b/i],
    ['Botnet', /botnet|ddos/i],
    ['Malware', /malware|trojan|worm/i],
  ];
  const tags: string[] = [];
  for (const [label, rx] of dictionary) {
    if (rx.test(text)) tags.push(label);
    if (tags.length >= 4) break;
  }
  return tags;
}

function scoreSeverity(text: string, cves: string[], kevSet: Set<string>): { severity: SeverityLevel; score: number } {
  const t = text.toLowerCase();
  let score = 20;
  if (cves.some((c) => kevSet.has(c))) score += 48;
  if (/(zero-day|0-day|actively exploited|under active attack|emergency directive)/.test(t)) score += 32;
  if (/(critical|cvss 9|cvss 10|9\.\d|10\.0|unauthenticated rce|remote code execution)/.test(t)) score += 28;
  if (/(ransomware|supply[- ]chain|nation-state|apt\d+|mass exploit)/.test(t)) score += 22;
  if (/(breach|leaked|stolen|backdoor|authentication bypass|privilege escalation)/.test(t)) score += 16;
  if (/(phishing|malware|trojan|stealer|botnet|vulnerability|flaw|patch)/.test(t)) score += 10;
  if (cves.length > 0) score += 8;

  score = Math.min(100, score);
  if (score >= 76) return { severity: 'CRITICAL', score };
  if (score >= 56) return { severity: 'HIGH', score };
  if (score >= 42) return { severity: 'ELEVATED', score };
  if (score >= 30) return { severity: 'MODERATE', score };
  return { severity: 'WATCH', score };
}

async function fetchWithTimeout(url: string, timeoutMs = 8500): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ThreatNova/1.0 (+https://github.com/abdullah-cybersec-collab)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.8',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

// ================================================================
// CISA KEV Cache & Aggregation
// ================================================================
interface CisaPayload {
  title: string;
  catalogVersion: string;
  dateReleased: string;
  totalCount: number;
  syncedAt: string;
  entries: CisaEntry[];
  stats: {
    ransomwareCount: number;
    over30Days: number;
    over100Days: number;
    last30Days: number;
    severityDist: Record<'CRITICAL' | 'HIGH' | 'WATCH', number>;
    topVendors: Array<{ vendor: string; count: number }>;
    monthlyTrend: Array<{ month: string; count: number; ransomware: number }>;
  };
}

let cisaCache: { expires: number; data: CisaPayload } | null = null;
let kevIdSet: Set<string> = new Set();

function classifyKevSeverity(v: {
  knownRansomwareCampaignUse?: string;
  shortDescription?: string;
  vulnerabilityName?: string;
  ageDays: number;
}): SeverityLevel {
  const text = `${v.vulnerabilityName ?? ''} ${v.shortDescription ?? ''}`.toLowerCase();
  if (
    v.knownRansomwareCampaignUse === 'Known' ||
    /(remote code execution|unauthenticated|pre-auth|command injection|zero-day)/.test(text)
  ) {
    return 'CRITICAL';
  }
  if (/(privilege escalation|authentication bypass|sql injection|arbitrary file|deserialization|buffer overflow|ssrf)/.test(text)) {
    return 'HIGH';
  }
  return v.ageDays <= 45 ? 'HIGH' : 'WATCH';
}

async function loadCisaData(force = false): Promise<CisaPayload> {
  if (!force && cisaCache && cisaCache.expires > Date.now()) {
    return cisaCache.data;
  }
  const resp = await fetchWithTimeout(
    'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    12000
  );
  if (!resp.ok) {
    throw new Error(`CISA KEV upstream returned HTTP ${resp.status}`);
  }
  const json = (await resp.json()) as {
    title?: string;
    catalogVersion?: string;
    dateReleased?: string;
    vulnerabilities?: Array<{
      cveID: string;
      vendorProject: string;
      product: string;
      vulnerabilityName: string;
      dateAdded: string;
      shortDescription: string;
      requiredAction: string;
      dueDate: string;
      knownRansomwareCampaignUse?: string;
      notes?: string;
      cwes?: string[];
    }>;
  };
  const rawList = Array.isArray(json.vulnerabilities) ? json.vulnerabilities : [];
  const now = Date.now();

  kevIdSet = new Set(rawList.map((v) => (v.cveID ?? '').toUpperCase()));

  let ransomwareCount = 0;
  let over30Days = 0;
  let over100Days = 0;
  let last30Days = 0;
  const severityDist = { CRITICAL: 0, HIGH: 0, WATCH: 0 };
  const vendorMap = new Map<string, number>();
  const monthMap = new Map<string, { count: number; ransomware: number }>();

  const enriched: CisaEntry[] = rawList.map((v) => {
    const addedMs = Date.parse(v.dateAdded || '') || now;
    const ageDays = Math.max(0, Math.floor((now - addedMs) / 86_400_000));
    const isRansom = v.knownRansomwareCampaignUse === 'Known';
    if (isRansom) ransomwareCount += 1;
    if (ageDays >= 30) over30Days += 1;
    if (ageDays >= 100) over100Days += 1;
    if (ageDays <= 30) last30Days += 1;

    const severity = classifyKevSeverity({
      knownRansomwareCampaignUse: v.knownRansomwareCampaignUse,
      shortDescription: v.shortDescription,
      vulnerabilityName: v.vulnerabilityName,
      ageDays,
    });
    if (severity === 'CRITICAL') severityDist.CRITICAL += 1;
    else if (severity === 'HIGH') severityDist.HIGH += 1;
    else severityDist.WATCH += 1;

    const vendor = (v.vendorProject || 'Unknown').trim();
    vendorMap.set(vendor, (vendorMap.get(vendor) ?? 0) + 1);

    if (v.dateAdded && v.dateAdded.length >= 7) {
      const ym = v.dateAdded.slice(0, 7);
      const prev = monthMap.get(ym) ?? { count: 0, ransomware: 0 };
      prev.count += 1;
      if (isRansom) prev.ransomware += 1;
      monthMap.set(ym, prev);
    }

    return {
      cveID: v.cveID,
      vendorProject: vendor,
      product: v.product,
      vulnerabilityName: v.vulnerabilityName,
      dateAdded: v.dateAdded,
      shortDescription: v.shortDescription,
      requiredAction: v.requiredAction,
      dueDate: v.dueDate,
      knownRansomwareCampaignUse: v.knownRansomwareCampaignUse || 'Unknown',
      notes: v.notes || '',
      cwes: Array.isArray(v.cwes) ? v.cwes : [],
      severity,
      ageDays,
    };
  });

  enriched.sort((a, b) => (b.dateAdded || '').localeCompare(a.dateAdded || ''));

  const topVendors = Array.from(vendorMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([vendor, count]) => ({ vendor, count }));

  const monthlyTrend = Array.from(monthMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([month, vals]) => ({ month, count: vals.count, ransomware: vals.ransomware }));

  const data: CisaPayload = {
    title: json.title || 'CISA Known Exploited Vulnerabilities Catalog',
    catalogVersion: json.catalogVersion || 'Live',
    dateReleased: json.dateReleased || new Date().toISOString(),
    totalCount: enriched.length,
    syncedAt: new Date().toISOString(),
    entries: enriched.slice(0, 120),
    stats: {
      ransomwareCount,
      over30Days,
      over100Days,
      last30Days,
      severityDist,
      topVendors,
      monthlyTrend,
    },
  };
  cisaCache = { expires: Date.now() + 10 * 60_000, data };
  return data;
}

// ================================================================
// News Feeds Cache & Aggregation
// ================================================================
interface NewsPayload {
  syncedAt: string;
  articles: ThreatArticle[];
  sources: Array<{ id: string; name: string; color: string; count: number; status: 'ok' | 'error' }>;
  activeSources: number;
  totalSources: number;
  topicCloud: Array<{ tag: string; count: number }>;
}

let newsCache: { expires: number; data: NewsPayload } | null = null;

async function fetchSingleFeed(source: FeedSource): Promise<{ articles: ThreatArticle[]; status: 'ok' | 'error' }> {
  try {
    const resp = await fetchWithTimeout(source.url, 8000);
    if (!resp.ok) return { articles: [], status: 'error' };
    const xml = await resp.text();
    const parsed = xmlParser.parse(xml) as Record<string, unknown>;

    let rawItems: unknown[] = [];
    const rss = parsed.rss as Record<string, unknown> | undefined;
    const channel = rss?.channel as Record<string, unknown> | undefined;
    const feed = parsed.feed as Record<string, unknown> | undefined;
    const rdf = parsed['rdf:RDF'] as Record<string, unknown> | undefined;

    if (channel?.item) {
      rawItems = Array.isArray(channel.item) ? channel.item : [channel.item];
    } else if (feed?.entry) {
      rawItems = Array.isArray(feed.entry) ? feed.entry : [feed.entry];
    } else if (rdf?.item) {
      rawItems = Array.isArray(rdf.item) ? rdf.item : [rdf.item];
    }

    const articles: ThreatArticle[] = [];
    for (const item of rawItems.slice(0, 18)) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const title = stripHtml(asText(rec.title));
      if (!title || title.length < 8) continue;

      let linkRaw = '';
      if (typeof rec.link === 'string') linkRaw = rec.link;
      else if (Array.isArray(rec.link)) {
        const alt = rec.link.find((l) => typeof l === 'object' && l && (l as Record<string, unknown>)['@_rel'] === 'alternate');
        linkRaw = asText(alt ?? rec.link[0]);
      } else {
        linkRaw = asText(rec.link);
      }
      const link = safeHttpUrl(linkRaw);
      if (!link) continue;

      const summaryRaw = asText(rec.description) || asText(rec.summary) || asText(rec.content) || asText(rec['content:encoded']);
      const summary = stripHtml(summaryRaw).slice(0, 260);
      const dateStr = asText(rec.pubDate) || asText(rec.published) || asText(rec.updated) || asText(rec['dc:date']);
      const parsedDate = Date.parse(dateStr);
      const publishedAt = Number.isNaN(parsedDate) ? new Date().toISOString() : new Date(parsedDate).toISOString();

      const combinedText = `${title} ${summary}`;
      const cves = extractCves(combinedText);
      const category = classifyCategory(combinedText);
      const tags = extractTags(combinedText);
      const { severity, score } = scoreSeverity(combinedText, cves, kevIdSet);
      const id = crypto.createHash('sha1').update(`${source.id}:${link}`).digest('hex').slice(0, 14);

      articles.push({
        id,
        title,
        link,
        summary: summary || title,
        sourceId: source.id,
        sourceName: source.name,
        sourceColor: source.color,
        publishedAt,
        severity,
        score,
        category,
        cves,
        tags,
      });
    }
    return { articles, status: articles.length > 0 ? 'ok' : 'error' };
  } catch {
    return { articles: [], status: 'error' };
  }
}

async function loadNewsData(force = false): Promise<NewsPayload> {
  if (!force && newsCache && newsCache.expires > Date.now()) {
    return newsCache.data;
  }
  // Ensure CISA KEV set is warm for cross-matching (best-effort)
  if (kevIdSet.size === 0) {
    await loadCisaData(false).catch(() => undefined);
  }

  const results = await Promise.all(FEEDS.map((s) => fetchSingleFeed(s)));
  const seenTitles = new Set<string>();
  const merged: ThreatArticle[] = [];
  const sourceStats: NewsPayload['sources'] = [];
  const tagCounts = new Map<string, number>();

  results.forEach((res, idx) => {
    const src = FEEDS[idx];
    let kept = 0;
    for (const art of res.articles) {
      const norm = art.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
      if (seenTitles.has(norm)) continue;
      seenTitles.add(norm);
      merged.push(art);
      kept += 1;
      for (const tg of art.tags) {
        tagCounts.set(tg, (tagCounts.get(tg) ?? 0) + 1);
      }
    }
    sourceStats.push({
      id: src.id,
      name: src.name,
      color: src.color,
      count: kept,
      status: res.status,
    });
  });

  // Sort newest first, with mild bump for CRITICAL within same day
  merged.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

  const topicCloud = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([tag, count]) => ({ tag, count }));

  const data: NewsPayload = {
    syncedAt: new Date().toISOString(),
    articles: merged,
    sources: sourceStats,
    activeSources: sourceStats.filter((s) => s.status === 'ok').length,
    totalSources: FEEDS.length,
    topicCloud,
  };
  newsCache = { expires: Date.now() + 10 * 60_000, data };
  return data;
}

// ================================================================
// Local Deterministic IOC Extractor
// ================================================================
function extractIndicators(text: string) {
  const urls = Array.from(new Set(text.match(/https?:\/\/[^\s"'<>]+/gi) ?? [])).slice(0, 10);
  const ips = Array.from(new Set(text.match(/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g) ?? [])).slice(0, 10);
  const emails = Array.from(new Set(text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [])).slice(0, 10);
  const cves = extractCves(text);
  const hashes = Array.from(new Set(text.match(/\b[a-fA-F0-9]{32}\b|\b[a-fA-F0-9]{40}\b|\b[a-fA-F0-9]{64}\b/g) ?? [])).slice(0, 10);
  const domains = Array.from(
    new Set(
      (text.match(/\b(?:[a-zA-Z0-9-]+\.)+(?:com|net|org|io|xyz|top|ru|cn|info|biz|co|pk|edu|gov|click|link|site|online|zip|mov)\b/gi) ?? [])
        .map((d) => d.toLowerCase())
    )
  ).slice(0, 10);
  return { urls, ips, emails, cves, hashes, domains };
}

// ================================================================
// Validation Schemas
// ================================================================
const assistantBodySchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().min(1).max(3000),
    })
  ).min(1).max(20),
  lang: z.enum(['en', 'ur']).default('en'),
  context: z.string().max(4000).optional(),
});

const briefBodySchema = z.object({
  lang: z.enum(['en', 'ur']).default('en'),
  headlines: z.array(z.string().max(260)).max(20).default([]),
  cisaTop: z.array(z.string().max(260)).max(12).default([]),
  metricsSummary: z.string().max(600).default(''),
});

const analyzeBodySchema = z.object({
  input: z.string().min(3).max(4000),
  lang: z.enum(['en', 'ur']).default('en'),
});

// ================================================================
// Express App
// ================================================================
const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'threatnova', time: new Date().toISOString() });
});

app.get('/api/cisa', async (req: Request, res: Response) => {
  try {
    const force = req.query.refresh === '1';
    const data = await loadCisaData(force);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch CISA KEV catalog.';
    res.status(502).json({ error: message });
  }
});

app.get('/api/news', async (req: Request, res: Response) => {
  try {
    const force = req.query.refresh === '1';
    const data = await loadNewsData(force);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to aggregate cybersecurity feeds.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/assistant', async (req: Request, res: Response) => {
  const parsed = assistantBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid assistant request payload.' });
    return;
  }
  try {
    const ai = getGeminiClient();
    const { messages, lang, context } = parsed.data;
    const langInstruction =
      lang === 'ur'
        ? 'Respond strictly in clear, natural Urdu script (اردو). Keep technical identifiers like CVE IDs, URLs, product names, and CLI commands in English where appropriate.'
        : 'Respond strictly in clear, concise English.';

    const systemInstruction = `You are ThreatNova AI, an expert cybersecurity threat-intelligence and SOC analyst assistant inside the ThreatNova dashboard built by Abdullah Ansar.
Help users understand live cybersecurity news, CISA Known Exploited Vulnerabilities (KEV), CVEs, phishing indicators, incident response, and defensive best practices.
Never invent fake CVE numbers or fake breach facts. If uncertain, state what is known and what requires verification.
Keep answers structured, crisp, practical, and easy to scan (short paragraphs or bullet points).
${langInstruction}
${context ? `\nLive Dashboard Snapshot:\n${context}` : ''}`;

    const conversationText = messages
      .map((m) => `${m.role === 'user' ? 'USER' : 'ASSISTANT'}: ${m.content}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: conversationText,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'AI assistant returned an empty response.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI assistant request failed.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/brief', async (req: Request, res: Response) => {
  const parsed = briefBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid brief request payload.' });
    return;
  }
  try {
    const ai = getGeminiClient();
    const { lang, headlines, cisaTop, metricsSummary } = parsed.data;
    const langNote =
      lang === 'ur'
        ? 'Write every string value in clear, natural Urdu (اردو), preserving CVE IDs and vendor names in Latin script.'
        : 'Write every string value in crisp executive English.';

    const prompt = `Produce a real-time Executive Cyber Threat Briefing based strictly on these live dashboard inputs.
${metricsSummary ? `Metrics: ${metricsSummary}` : ''}
Top Live Headlines:
${headlines.map((h, i) => `${i + 1}. ${h}`).join('\n') || 'None available'}

Recent CISA KEV Additions:
${cisaTop.map((c, i) => `${i + 1}. ${c}`).join('\n') || 'None available'}

${langNote}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'You are a principal SOC threat intelligence lead. Be concise, factual, grounded only in the provided signals, and actionable.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            summary: { type: 'string' },
            postureNote: { type: 'string' },
            topPriorities: { type: 'array', items: { type: 'string' } },
            defensiveActions: { type: 'array', items: { type: 'string' } },
          },
          required: ['headline', 'summary', 'postureNote', 'topPriorities', 'defensiveActions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Brief generator returned empty output.' });
      return;
    }
    const brief = JSON.parse(raw);
    res.json({ brief, generatedAt: new Date().toISOString() });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate threat brief.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/analyze', async (req: Request, res: Response) => {
  const parsed = analyzeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide at least 3 characters to analyze.' });
    return;
  }
  try {
    const { input, lang } = parsed.data;
    const indicators = extractIndicators(input);
    const kevHits = indicators.cves.filter((c) => kevIdSet.has(c));

    const ai = getGeminiClient();
    const langNote =
      lang === 'ur'
        ? 'Write all text values (verdictSummary, redFlags, recommendations, categoryLabel) in clear Urdu (اردو). Keep riskLevel strictly one of LOW, MEDIUM, HIGH, CRITICAL.'
        : 'Write all text values in clear, direct English. Keep riskLevel strictly one of LOW, MEDIUM, HIGH, CRITICAL.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Analyze the following suspicious text, URL, domain, email, or CVE indicator for cybersecurity risk. Do not fabricate WHOIS or live DNS results—reason transparently from structure, phrasing, social engineering patterns, and known CISA KEV matches.

User Submission:
"""
${input}
"""

Locally Extracted Indicators:
${JSON.stringify(indicators)}
CISA KEV Matches: ${kevHits.length > 0 ? kevHits.join(', ') : 'None found in cached catalog'}

${langNote}`,
      system_instruction: 'You are a defensive cybersecurity triage analyst. Provide honest, evidence-grounded risk assessments with clear disclaimers when external live lookups are unavailable.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskLevel: { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
            categoryLabel: { type: 'string' },
            verdictSummary: { type: 'string' },
            redFlags: { type: 'array', items: { type: 'string' } },
            recommendations: { type: 'array', items: { type: 'string' } },
          },
          required: ['riskLevel', 'categoryLabel', 'verdictSummary', 'redFlags', 'recommendations'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Analyzer returned empty output.' });
      return;
    }
    const analysis = JSON.parse(raw);
    res.json({
      analysis,
      indicators,
      kevHits,
      analyzedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to analyze indicator.';
    res.status(502).json({ error: message });
  }
});

// ================================================================
// Mount Vite in dev, or serve dist/ in production
// ================================================================
async function start() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ThreatNova server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Server boot failed:', err);
  process.exit(1);
});
