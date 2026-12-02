export type SentimentPolarity = "positive" | "negative" | "neutral";

export type PlanTier = "free" | "pro" | "desk";

export interface EntityTag {
  name: string;
  ticker?: string;
  type: "organization" | "person" | "brand" | "location";
  count: number;
}

export interface CoverageBreakdown {
  outletCount: number;
  bullishPct: number;
  neutralPct: number;
  bearishPct: number;
  blindspotLabel?: "Institutional Blindspot" | "Retail Divergence" | "Consensus";
  outlets: string[];
}

export interface NormalizedArticle {
  id: string;
  title: string;
  snippet: string;
  url: string;
  imageUrl: string;
  publishedAt: string;
  readTimeMin: number;
  source: {
    name: string;
    domain: string;
    oprScore: number;
    countryCode: string;
    tier: "Tier-1 Institutional" | "Tier-2 Verified" | "Syndicated";
  };
  sentiment: {
    polarity: SentimentPolarity;
    score: number;
    confidence: number;
    marketSignal:
      | "STRONG BULLISH"
      | "BULLISH"
      | "NEUTRAL"
      | "BEARISH"
      | "HIGH-RISK BEARISH";
  };
  entities: EntityTag[];
  categories: string[];
  catalystType: string;
  alphaTakeaway: string;
  bullCase: string;
  bearCase: string;
  coverage: CoverageBreakdown;
}

export interface StockUniverseItem {
  ticker: string;
  name: string;
  sector:
    | "Semiconductors"
    | "Mega-Cap Tech"
    | "Software & Cyber"
    | "Financials"
    | "Healthcare"
    | "Energy & Power"
    | "Digital Assets";
  marketCapWeight: number; // Relative tile weight for Finviz treemap
  price: number;
  changePct: number;
  sentimentScore: number; // -1 to +1 from news feed
  newsCount24h: number;
  quantScore: number; // 1.00 to 5.00 Seeking Alpha style
  quantLabel: "Strong Buy" | "Buy" | "Hold" | "Sell";
  sparkline: number[];
}

export interface MarketIndexQuote {
  symbol: string;
  label: string;
  value: number;
  changePct: number;
  prefix?: string;
  suffix?: string;
}

export interface LockedSignalTeaser {
  id: string;
  catalystType: string;
  marketSignal: NormalizedArticle["sentiment"]["marketSignal"];
  sentimentScore: number;
  sourceTier: NormalizedArticle["source"]["tier"];
  entityHint: string;
  publishedAgo: string;
}

export interface FeedAggregateMetrics {
  totalArticles: number;
  netSentiment: number;
  bullishPct: number;
  neutralPct: number;
  bearishPct: number;
  tier1RatioPct: number;
  regimeLabel: string;
  topEntities: Array<{
    name: string;
    ticker?: string;
    mentions: number;
    avgSentiment: number;
  }>;
}

export interface FeedApiResponse {
  status: "ok" | "error";
  mode: "live" | "live_public" | "demo";
  cacheStatus: "HIT" | "MISS" | "PUBLIC_LIVE";
  cachedAt: string;
  tierApplied: PlanTier;
  requestedPerPage: number;
  curlPreview: string;
  articles: NormalizedArticle[];
  lockedPreviewCount: number;
  lockedTeasers: LockedSignalTeaser[];
  metrics: FeedAggregateMetrics;
  upstreamWarning?: string;
}
