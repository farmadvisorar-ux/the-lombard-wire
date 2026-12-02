export type SentimentPolarity = "positive" | "negative" | "neutral";

export type PlanTier = "free" | "pro" | "desk";

export interface EntityTag {
  name: string;
  ticker?: string;
  type: "organization" | "person" | "brand" | "location";
  count: number;
}

export interface NormalizedArticle {
  id: string;
  title: string;
  snippet: string;
  url: string;
  publishedAt: string;
  source: {
    name: string;
    domain: string;
    oprScore: number;
    countryCode: string;
    tier: "Tier-1 Institutional" | "Tier-2 Verified" | "Syndicated";
  };
  sentiment: {
    polarity: SentimentPolarity;
    score: number; // Signed score from -0.99 to +0.99
    confidence: number; // 0 to 100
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
  mode: "live" | "demo";
  cacheStatus: "HIT" | "MISS" | "DEMO";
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
