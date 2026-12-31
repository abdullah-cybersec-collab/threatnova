export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'ELEVATED' | 'MODERATE' | 'WATCH';

export type CategoryId =
  | 'all'
  | 'ransomware'
  | 'zerodays'
  | 'breaches'
  | 'apt'
  | 'malware'
  | 'phishing'
  | 'ai'
  | 'saved';

export type ThemePaletteId = 'crimson' | 'emerald' | 'cobalt' | 'amber' | 'violet' | 'arctic';
export type ColorMode = 'dark' | 'light';
export type LangCode = 'en' | 'ur';

export interface ThreatArticle {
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
  category: Exclude<CategoryId, 'all' | 'saved'>;
  cves: string[];
  tags: string[];
}

export interface FeedSourceStat {
  id: string;
  name: string;
  color: string;
  count: number;
  status: 'ok' | 'error';
}

export interface NewsResponse {
  syncedAt: string;
  articles: ThreatArticle[];
  sources: FeedSourceStat[];
  activeSources: number;
  totalSources: number;
  topicCloud: Array<{ tag: string; count: number }>;
}

export interface CisaEntry {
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

export interface CisaStats {
  ransomwareCount: number;
  over30Days: number;
  over100Days: number;
  last30Days: number;
  severityDist: Record<'CRITICAL' | 'HIGH' | 'WATCH', number>;
  topVendors: Array<{ vendor: string; count: number }>;
  monthlyTrend: Array<{ month: string; count: number; ransomware: number }>;
}

export interface CisaResponse {
  title: string;
  catalogVersion: string;
  dateReleased: string;
  totalCount: number;
  syncedAt: string;
  entries: CisaEntry[];
  stats: CisaStats;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ThreatBrief {
  headline: string;
  summary: string;
  postureNote: string;
  topPriorities: string[];
  defensiveActions: string[];
}

export interface IndicatorAnalysis {
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  categoryLabel: string;
  verdictSummary: string;
  redFlags: string[];
  recommendations: string[];
}

export interface ExtractedIndicators {
  urls: string[];
  ips: string[];
  emails: string[];
  cves: string[];
  hashes: string[];
  domains: string[];
}
