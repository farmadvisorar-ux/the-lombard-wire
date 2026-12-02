import { getInstitutionalDemoArticles } from "./mockFeed";
import {
  EntityTag,
  FeedAggregateMetrics,
  FeedApiResponse,
  LockedSignalTeaser,
  NormalizedArticle,
  PlanTier,
  SentimentPolarity,
} from "./types";

const APITUBE_ENDPOINT = "https://api.apitube.io/v1/news/everything";
const CACHE_TTL_MS = 3 * 60 * 1000; // 3-minute server cache protects API credits

interface CacheEntry {
  expiresAt: number;
  cachedAt: string;
  articles: NormalizedArticle[];
}

const feedCache = new Map<string, CacheEntry>();

const KNOWN_TICKERS: Record<string, string> = {
  nvidia: "NVDA",
  microsoft: "MSFT",
  apple: "AAPL",
  alphabet: "GOOGL",
  google: "GOOGL",
  amazon: "AMZN",
  meta: "META",
  facebook: "META",
  tesla: "TSLA",
  tsmc: "TSM",
  "taiwan semiconductor": "TSM",
  broadcom: "AVGO",
  amd: "AMD",
  "advanced micro devices": "AMD",
  micron: "MU",
  oracle: "ORCL",
  palantir: "PLTR",
  coinbase: "COIN",
  bitcoin: "BTC",
  ethereum: "ETH",
  blackrock: "BLK",
  jpmorgan: "JPM",
  "goldman sachs": "GS",
  "morgan stanley": "MS",
  "eli lilly": "LLY",
  "novo nordisk": "NVO",
  crowdstrike: "CRWD",
  "palo alto networks": "PANW",
  openai: "OPENAI",
  anthropic: "ANTH",
  netflix: "NFLX",
  salesforce: "CRM",
};

function inferTicker(name: string): string | undefined {
  const lower = name.trim().toLowerCase();
  if (KNOWN_TICKERS[lower]) return KNOWN_TICKERS[lower];
  for (const [key, ticker] of Object.entries(KNOWN_TICKERS)) {
    if (lower.includes(key)) return ticker;
  }
  return undefined;
}

function classifyCatalyst(title: string, categories: string[]): string {
  const hay = `${title} ${categories.join(" ")}`.toLowerCase();
  if (/(acqui|merger|buyout|deal|takeover|stake|ipo)/.test(hay)) {
    return "M&A / Deal Flow";
  }
  if (/(fed|inflation|cpi|yield|treasury|rate|central bank|gdp|tariff)/.test(hay)) {
    return "Macro & Rates";
  }
  if (/(earnings|revenue|eps|guidance|quarter|margin|outlook|forecast)/.test(hay)) {
    return "Earnings & Guidance";
  }
  if (/(antitrust|lawsuit|sec|regulator|probe|inquiry|court|compliance)/.test(hay)) {
    return "Regulatory / Legal";
  }
  if (/(gpu|ai|chip|semiconductor|datacenter|data center|cloud|hyperscal)/.test(hay)) {
    return "Capex & Supply Chain";
  }
  if (/(etf|inflow|buyback|dividend|allocat|fund|capital)/.test(hay)) {
    return "Capital Allocation";
  }
  return "Product Catalyst";
}

function synthesizeAlphaTakeaway(
  catalystType: string,
  marketSignal: NormalizedArticle["sentiment"]["marketSignal"],
  sourceTier: NormalizedArticle["source"]["tier"],
  entities: EntityTag[]
): string {
  const lead = entities[0]?.ticker || entities[0]?.name || "sector peers";
  if (marketSignal === "STRONG BULLISH" || marketSignal === "BULLISH") {
    return `${sourceTier} ${catalystType.toLowerCase()} signal registers positive institutional tone around ${lead}; watch relative volume and revision momentum across linked peers.`;
  }
  if (marketSignal === "HIGH-RISK BEARISH" || marketSignal === "BEARISH") {
    return `Negative ${catalystType.toLowerCase()} velocity flagged for ${lead}; monitor downside volatility skew and near-term guidance sensitivity.`;
  }
  return `Balanced ${catalystType.toLowerCase()} coverage around ${lead}; await confirmation from higher-conviction volume or management commentary.`;
}

function formatRelativeAgo(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeApitubeArticle(raw: any, idx: number): NormalizedArticle {
  const title = String(raw?.title || "Untitled Market Intelligence Alert").trim();
  const rawSnippet =
    raw?.description ||
    raw?.snippet ||
    (typeof raw?.body === "string" ? raw.body.slice(0, 260) : "") ||
    "Real-time article ingested via APITube News Intelligence stream.";
  const snippet = String(rawSnippet).replace(/\s+/g, " ").trim().slice(0, 300);
  const url = String(raw?.href || raw?.url || "https://apitube.io");
  const publishedAt = raw?.published_at
    ? new Date(raw.published_at).toISOString()
    : new Date().toISOString();

  // Normalize Source & Open PageRank
  const domain = String(
    raw?.source?.domain ||
      (() => {
        try {
          return new URL(url).hostname.replace(/^www\./, "");
        } catch {
          return "globalwire.io";
        }
      })()
  );
  const sourceName = String(raw?.source?.name || domain);
  let oprScore = 6.4;
  const rawRank = raw?.source?.rank;
  if (typeof rawRank === "object" && rawRank !== null && typeof rawRank.opr === "number") {
    oprScore = Math.min(10, Math.max(1, Number(rawRank.opr)));
  } else if (typeof rawRank === "number") {
    if (rawRank <= 10 && rawRank > 0) {
      oprScore = rawRank;
    } else if (rawRank <= 500) {
      oprScore = 9.1;
    } else if (rawRank <= 5000) {
      oprScore = 7.8;
    } else {
      oprScore = 6.1;
    }
  }
  const sourceTier: NormalizedArticle["source"]["tier"] =
    oprScore >= 8.0
      ? "Tier-1 Institutional"
      : oprScore >= 6.5
      ? "Tier-2 Verified"
      : "Syndicated";

  // Normalize Sentiment
  const overall = raw?.sentiment?.overall ?? raw?.sentiment?.title ?? raw?.sentiment ?? {};
  let polarity: SentimentPolarity = "neutral";
  const rawPol = String(overall?.polarity || overall?.label || "").toLowerCase();
  if (rawPol.includes("pos")) polarity = "positive";
  else if (rawPol.includes("neg")) polarity = "negative";

  let rawScore =
    typeof overall?.score === "number"
      ? overall.score
      : polarity === "positive"
      ? 0.62
      : polarity === "negative"
      ? -0.58
      : 0.04;

  // Convert unsigned confidence scores into signed [-0.99, +0.99] sentiment
  if (polarity === "negative" && rawScore > 0) {
    rawScore = -Math.abs(rawScore);
  } else if (polarity === "neutral" && Math.abs(rawScore) > 0.25) {
    rawScore = rawScore > 0 ? 0.08 : -0.08;
  }
  if (!rawPol && rawScore > 0.2) polarity = "positive";
  if (!rawPol && rawScore < -0.2) polarity = "negative";

  const signedScore = Number(Math.max(-0.99, Math.min(0.99, rawScore)).toFixed(2));
  const marketSignal: NormalizedArticle["sentiment"]["marketSignal"] =
    signedScore >= 0.75
      ? "STRONG BULLISH"
      : signedScore >= 0.22
      ? "BULLISH"
      : signedScore <= -0.7
      ? "HIGH-RISK BEARISH"
      : signedScore <= -0.22
      ? "BEARISH"
      : "NEUTRAL";

  // Normalize Entities
  const entities: EntityTag[] = [];
  const seen = new Set<string>();
  const pushEntity = (
    name: unknown,
    type: EntityTag["type"],
    count = 1
  ) => {
    const clean = String(name || "").trim();
    if (!clean || clean.length < 2 || seen.has(clean.toLowerCase())) return;
    seen.add(clean.toLowerCase());
    entities.push({
      name: clean,
      ticker: inferTicker(clean),
      type,
      count: Number(count) || 1,
    });
  };

  if (Array.isArray(raw?.entities)) {
    for (const ent of raw.entities.slice(0, 8)) {
      const t = String(ent?.type || "organization").toLowerCase();
      const mappedType: EntityTag["type"] = t.includes("per")
        ? "person"
        : t.includes("loc")
        ? "location"
        : t.includes("brand")
        ? "brand"
        : "organization";
      pushEntity(ent?.name || ent?.text, mappedType, ent?.frequency || ent?.count || 1);
    }
  } else if (raw?.entities && typeof raw.entities === "object") {
    for (const org of raw.entities.organizations || []) {
      pushEntity(org?.name, "organization", org?.count || 1);
    }
    for (const brand of raw.entities.brands || []) {
      pushEntity(brand?.name, "brand", brand?.count || 1);
    }
    for (const person of raw.entities.persons || []) {
      pushEntity(person?.name, "person", person?.count || 1);
    }
  }

  // Fallback keyword entity inference if upstream article had empty entities
  if (entities.length === 0) {
    const lowerTitle = `${title} ${snippet}`.toLowerCase();
    for (const [kw, ticker] of Object.entries(KNOWN_TICKERS)) {
      if (lowerTitle.includes(kw)) {
        pushEntity(kw.toUpperCase(), "organization", 1);
        entities[entities.length - 1].ticker = ticker;
        if (entities.length >= 4) break;
      }
    }
  }

  const categories: string[] = Array.isArray(raw?.categories)
    ? raw.categories
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((c: any) => String(c?.name || c || "").trim())
        .filter(Boolean)
        .slice(0, 3)
    : ["Market News"];

  const catalystType = classifyCatalyst(title, categories);
  const alphaTakeaway = synthesizeAlphaTakeaway(
    catalystType,
    marketSignal,
    sourceTier,
    entities
  );

  return {
    id: String(raw?.id || `apitube_${idx}_${Date.now()}`),
    title,
    snippet,
    url,
    publishedAt,
    source: {
      name: sourceName,
      domain,
      oprScore: Number(oprScore.toFixed(1)),
      countryCode: String(raw?.source?.country?.code || "US").toUpperCase(),
      tier: sourceTier,
    },
    sentiment: {
      polarity,
      score: signedScore,
      confidence: Math.min(98, Math.round(68 + Math.abs(signedScore) * 28)),
      marketSignal,
    },
    entities: entities.slice(0, 5),
    categories: categories.length > 0 ? categories : ["Global Markets"],
    catalystType,
    alphaTakeaway,
  };
}

export function computeAggregateMetrics(
  articles: NormalizedArticle[]
): FeedAggregateMetrics {
  if (articles.length === 0) {
    return {
      totalArticles: 0,
      netSentiment: 0,
      bullishPct: 0,
      neutralPct: 100,
      bearishPct: 0,
      tier1RatioPct: 0,
      regimeLabel: "Awaiting Catalyst Flow",
      topEntities: [],
    };
  }

  let sumScore = 0;
  let bullish = 0;
  let bearish = 0;
  let neutral = 0;
  let tier1 = 0;

  const entityMap = new Map<
    string,
    { name: string; ticker?: string; mentions: number; scoreSum: number }
  >();

  for (const art of articles) {
    sumScore += art.sentiment.score;
    if (art.sentiment.polarity === "positive") bullish++;
    else if (art.sentiment.polarity === "negative") bearish++;
    else neutral++;

    if (art.source.tier === "Tier-1 Institutional") tier1++;

    for (const ent of art.entities) {
      if (ent.type === "location") continue;
      const key = (ent.ticker || ent.name).toUpperCase();
      const existing = entityMap.get(key);
      if (existing) {
        existing.mentions += ent.count;
        existing.scoreSum += art.sentiment.score * ent.count;
      } else {
        entityMap.set(key, {
          name: ent.name,
          ticker: ent.ticker,
          mentions: ent.count,
          scoreSum: art.sentiment.score * ent.count,
        });
      }
    }
  }

  const total = articles.length;
  const netSentiment = Number((sumScore / total).toFixed(2));
  const bullishPct = Math.round((bullish / total) * 100);
  const bearishPct = Math.round((bearish / total) * 100);
  const neutralPct = Math.max(0, 100 - bullishPct - bearishPct);
  const tier1RatioPct = Math.round((tier1 / total) * 100);

  const regimeLabel =
    netSentiment >= 0.4
      ? "Risk-On Accumulation"
      : netSentiment >= 0.15
      ? "Constructive Bullish"
      : netSentiment <= -0.35
      ? "Risk-Off Defensive"
      : netSentiment <= -0.12
      ? "Cautious Distribution"
      : "Balanced Two-Way Flow";

  const topEntities = Array.from(entityMap.values())
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 7)
    .map((e) => ({
      name: e.name,
      ticker: e.ticker,
      mentions: e.mentions,
      avgSentiment: Number((e.scoreSum / Math.max(1, e.mentions)).toFixed(2)),
    }));

  return {
    totalArticles: total,
    netSentiment,
    bullishPct,
    neutralPct,
    bearishPct,
    tier1RatioPct,
    regimeLabel,
    topEntities,
  };
}

export interface FetchFeedOptions {
  apiKey?: string;
  query?: string;
  sector?: string;
  polarityFilter?: "all" | "positive" | "negative";
  tier1Only?: boolean;
  planTier: PlanTier;
}

const SECTOR_QUERIES: Record<string, string> = {
  all: "",
  ai_semi: "AI OR NVIDIA OR semiconductor OR chip OR datacenter",
  megacap: "Microsoft OR Apple OR Alphabet OR Amazon OR Meta OR Tesla",
  macro_rates: "Federal Reserve OR inflation OR Treasury OR interest rates OR tariff",
  ma_deals: "acquisition OR merger OR buyout OR IPO OR strategic stake",
  crypto: "Bitcoin OR ETF OR Coinbase OR BlackRock OR crypto",
  biotech_energy: "GLP-1 OR FDA OR clinical trial OR nuclear OR power grid",
};

export function resolveConfiguredApiKey(cookieKey?: string): {
  key: string | undefined;
  source: "session" | "env" | "none";
} {
  const cleanCookie = cookieKey?.trim();
  if (cleanCookie && cleanCookie !== "YOUR_API_KEY") {
    return { key: cleanCookie, source: "session" };
  }
  const envKey = process.env.APITUBE_API_KEY?.trim();
  if (envKey && envKey !== "YOUR_API_KEY") {
    return { key: envKey, source: "env" };
  }
  return { key: undefined, source: "none" };
}

export async function fetchTerminalIntelligence(
  opts: FetchFeedOptions
): Promise<FeedApiResponse> {
  const perPage = opts.planTier === "free" ? 5 : opts.planTier === "pro" ? 25 : 50;
  const effectiveQuery =
    opts.query?.trim() ||
    (opts.sector && SECTOR_QUERIES[opts.sector] ? SECTOR_QUERIES[opts.sector] : "");

  // Build transparent curl command matching the user's APITube endpoint spec
  const curlLines = [
    `curl -G "${APITUBE_ENDPOINT}" \\`,
    `  -d "api_key=${opts.apiKey ? "at_live_••••••••••••" : "YOUR_API_KEY"}" \\`,
    `  -d "per_page=${perPage}" \\`,
    `  -d "language.code=en"`,
  ];
  if (effectiveQuery) {
    curlLines[curlLines.length - 1] += " \\";
    curlLines.push(`  --data-urlencode "query=${effectiveQuery}"`);
  }
  if (opts.polarityFilter && opts.polarityFilter !== "all") {
    curlLines[curlLines.length - 1] += " \\";
    curlLines.push(`  -d "sentiment.overall.polarity=${opts.polarityFilter}"`);
  }
  if (opts.tier1Only && opts.planTier !== "free") {
    curlLines[curlLines.length - 1] += " \\";
    curlLines.push(`  -d "source.rank.opr.min=7"`);
  }
  const curlPreview = curlLines.join("\n");

  const applyLocalFilters = (items: NormalizedArticle[]) => {
    let filtered = [...items];
    if (opts.query?.trim()) {
      const q = opts.query.trim().toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.snippet.toLowerCase().includes(q) ||
          a.categories.some((c) => c.toLowerCase().includes(q)) ||
          a.entities.some(
            (e) =>
              e.name.toLowerCase().includes(q) ||
              (e.ticker && e.ticker.toLowerCase().includes(q))
          )
      );
    } else if (opts.sector && opts.sector !== "all") {
      const sectorMap: Record<string, RegExp> = {
        ai_semi: /(ai|gpu|semi|nvda|tsm|avgo|amd|mu|cloud|oracle)/i,
        megacap: /(msft|aapl|googl|amzn|meta|tsla|apple|microsoft|tesla|alphabet)/i,
        macro_rates: /(fed|treasury|inflation|rate|tariff|macro|jpm|gs)/i,
        ma_deals: /(m&a|acqui|deal|merger|panw|crwd|morgan stanley)/i,
        crypto: /(btc|bitcoin|crypto|etf|coin|blackrock)/i,
        biotech_energy: /(glp-1|biotech|lly|nvo|energy|nuclear|grid|ceg)/i,
      };
      const rx = sectorMap[opts.sector];
      if (rx) {
        filtered = filtered.filter((a) =>
          rx.test(
            `${a.title} ${a.snippet} ${a.categories.join(" ")} ${a.catalystType} ${a.entities
              .map((e) => `${e.name} ${e.ticker || ""}`)
              .join(" ")}`
          )
        );
      }
    }

    if (opts.polarityFilter && opts.polarityFilter !== "all") {
      filtered = filtered.filter((a) => a.sentiment.polarity === opts.polarityFilter);
    }
    if (opts.tier1Only && opts.planTier !== "free") {
      filtered = filtered.filter((a) => a.source.oprScore >= 8.0);
    }
    return filtered;
  };

  const buildPaywallEnvelope = (
    allMatching: NormalizedArticle[],
    mode: "live" | "demo",
    cacheStatus: "HIT" | "MISS" | "DEMO",
    cachedAt: string,
    upstreamWarning?: string
  ): FeedApiResponse => {
    const metrics = computeAggregateMetrics(allMatching);
    const visibleLimit = opts.planTier === "free" ? 5 : perPage;
    const visibleArticles = allMatching.slice(0, visibleLimit);
    const hiddenArticles =
      opts.planTier === "free" ? allMatching.slice(visibleLimit, visibleLimit + 4) : [];

    const lockedTeasers: LockedSignalTeaser[] = hiddenArticles.map((h) => ({
      id: h.id,
      catalystType: h.catalystType,
      marketSignal: h.sentiment.marketSignal,
      sentimentScore: h.sentiment.score,
      sourceTier: h.source.tier,
      entityHint: h.entities[0]?.ticker || h.entities[0]?.name || "Institutional Alert",
      publishedAgo: formatRelativeAgo(h.publishedAt),
    }));

    return {
      status: "ok",
      mode,
      cacheStatus,
      cachedAt,
      tierApplied: opts.planTier,
      requestedPerPage: perPage,
      curlPreview,
      articles: visibleArticles,
      lockedPreviewCount:
        opts.planTier === "free" ? Math.max(hiddenArticles.length, 3) : 0,
      lockedTeasers:
        opts.planTier === "free" && lockedTeasers.length === 0
          ? [
              {
                id: "locked_alpha_1",
                catalystType: "M&A / Deal Flow",
                marketSignal: "STRONG BULLISH",
                sentimentScore: 0.88,
                sourceTier: "Tier-1 Institutional",
                entityHint: "Large-Cap Semi",
                publishedAgo: "6m ago",
              },
              {
                id: "locked_alpha_2",
                catalystType: "Earnings & Guidance",
                marketSignal: "HIGH-RISK BEARISH",
                sentimentScore: -0.74,
                sourceTier: "Tier-1 Institutional",
                entityHint: "Consumer Discretionary",
                publishedAgo: "14m ago",
              },
            ]
          : lockedTeasers,
      metrics,
      upstreamWarning,
    };
  };

  // If no APITube key is configured yet, return enriched institutional demo stream
  if (!opts.apiKey) {
    const demoFiltered = applyLocalFilters(getInstitutionalDemoArticles());
    return buildPaywallEnvelope(
      demoFiltered,
      "demo",
      "DEMO",
      new Date().toISOString()
    );
  }

  // Live APITube fetch with 3-minute TTL server cache
  const upstreamFetchCount = opts.planTier === "free" ? 8 : perPage;
  const cacheKey = JSON.stringify({
    q: effectiveQuery,
    pol: opts.polarityFilter || "all",
    t1: opts.tier1Only && opts.planTier !== "free",
    n: upstreamFetchCount,
  });

  const now = Date.now();
  const hit = feedCache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return buildPaywallEnvelope(hit.articles, "live", "HIT", hit.cachedAt);
  }

  try {
    const url = new URL(APITUBE_ENDPOINT);
    url.searchParams.set("api_key", opts.apiKey);
    url.searchParams.set("per_page", String(upstreamFetchCount));
    url.searchParams.set("language.code", "en");
    if (effectiveQuery) {
      url.searchParams.set("query", effectiveQuery);
    }
    if (opts.polarityFilter && opts.polarityFilter !== "all") {
      url.searchParams.set("sentiment.overall.polarity", opts.polarityFilter);
    }
    if (opts.tier1Only && opts.planTier !== "free") {
      url.searchParams.set("source.rank.opr.min", "7");
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-API-Key": opts.apiKey,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      const demoFallback = applyLocalFilters(getInstitutionalDemoArticles());
      return buildPaywallEnvelope(
        demoFallback,
        "demo",
        "DEMO",
        new Date().toISOString(),
        `APITube returned HTTP ${res.status}${
          errText ? `: ${errText.slice(0, 120)}` : ""
        }. Showing backup institutional feed until key/quota is verified.`
      );
    }

    const payload = await res.json();
    const rawList = Array.isArray(payload?.results)
      ? payload.results
      : Array.isArray(payload?.data)
      ? payload.data
      : [];

    const normalized: NormalizedArticle[] = rawList.map(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (item: any, idx: number) => normalizeApitubeArticle(item, idx)
    );

    const cachedAt = new Date().toISOString();
    feedCache.set(cacheKey, {
      expiresAt: now + CACHE_TTL_MS,
      cachedAt,
      articles: normalized,
    });

    return buildPaywallEnvelope(normalized, "live", "MISS", cachedAt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    const demoFallback = applyLocalFilters(getInstitutionalDemoArticles());
    return buildPaywallEnvelope(
      demoFallback,
      "demo",
      "DEMO",
      new Date().toISOString(),
      `Unable to reach APITube (${msg}). Showing backup institutional feed.`
    );
  }
}

export function clearFeedCache(): void {
  feedCache.clear();
}
