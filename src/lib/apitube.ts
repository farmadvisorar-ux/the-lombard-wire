import { getInstitutionalDemoArticles } from "./mockFeed";
import {
  CoverageBreakdown,
  EntityTag,
  FeedAggregateMetrics,
  FeedApiResponse,
  LockedSignalTeaser,
  NormalizedArticle,
  PlanTier,
  SentimentPolarity,
} from "./types";

const APITUBE_ENDPOINT = "https://api.apitube.io/v1/news/everything";
const CACHE_TTL_MS = 3 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  cachedAt: string;
  mode: "live" | "live_public";
  articles: NormalizedArticle[];
}

const feedCache = new Map<string, CacheEntry>();

const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
];

const KNOWN_TICKERS: Record<string, string> = {
  nvidia: "NVDA",
  microsoft: "MSFT",
  apple: "AAPL",
  alphabet: "GOOGL",
  google: "GOOGL",
  amazon: "AMZN",
  meta: "META",
  tesla: "TSLA",
  tsmc: "TSM",
  "taiwan semiconductor": "TSM",
  broadcom: "AVGO",
  amd: "AMD",
  micron: "MU",
  oracle: "ORCL",
  palantir: "PLTR",
  coinbase: "COIN",
  bitcoin: "BTC",
  ethereum: "ETH",
  solana: "SOL",
  blackrock: "BLK",
  jpmorgan: "JPM",
  "goldman sachs": "GS",
  "eli lilly": "LLY",
  "novo nordisk": "NVO",
  crowdstrike: "CRWD",
  "palo alto": "PANW",
  constellation: "CEG",
  exxon: "XOM",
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
  if (/(etf|inflow|buyback|dividend|allocat|fund|capital|bitcoin|crypto)/.test(hay)) {
    return "Capital Allocation";
  }
  return "Corporate Catalyst";
}

function scoreHeadlineTone(text: string): {
  polarity: SentimentPolarity;
  score: number;
} {
  const lower = text.toLowerCase();
  const posMatches = (
    lower.match(
      /\b(surge|surges|jump|jumps|beat|beats|raise|raises|raised|record|inflow|inflows|growth|rally|rallies|gain|gains|bullish|approve|approves|clears|expand|expands|upgrade|breakthrough|soar|soars)\b/g
    ) || []
  ).length;
  const negMatches = (
    lower.match(
      /\b(fall|falls|drop|drops|miss|misses|cut|cuts|warn|warns|probe|lawsuit|antitrust|tariff|tariffs|decline|declines|bearish|plunge|plunges|squeeze|risk|risks|outflow|outflows|downgrade|delay)\b/g
    ) || []
  ).length;

  if (posMatches > negMatches) {
    const sc = Math.min(0.89, 0.36 + posMatches * 0.18);
    return { polarity: "positive", score: Number(sc.toFixed(2)) };
  }
  if (negMatches > posMatches) {
    const sc = -Math.min(0.86, 0.36 + negMatches * 0.18);
    return { polarity: "negative", score: Number(sc.toFixed(2)) };
  }
  return { polarity: "neutral", score: 0.12 };
}

function buildCoverageFromScore(
  signedScore: number,
  sourceName: string
): CoverageBreakdown {
  const bullishPct =
    signedScore >= 0.25
      ? Math.min(82, Math.round(52 + signedScore * 30))
      : signedScore <= -0.25
      ? Math.max(12, Math.round(32 + signedScore * 20))
      : 36;
  const bearishPct =
    signedScore <= -0.25
      ? Math.min(78, Math.round(50 + Math.abs(signedScore) * 28))
      : signedScore >= 0.25
      ? Math.max(8, Math.round(22 - signedScore * 12))
      : 28;
  const neutralPct = Math.max(0, 100 - bullishPct - bearishPct);
  return {
    outletCount: 6 + Math.floor(Math.abs(signedScore) * 14),
    bullishPct,
    neutralPct,
    bearishPct,
    blindspotLabel:
      Math.abs(signedScore) > 0.68
        ? "Institutional Blindspot"
        : signedScore < -0.35
        ? "Retail Divergence"
        : "Consensus",
    outlets: [sourceName, "Reuters", "Bloomberg", "MarketWatch"],
  };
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
export function normalizeApitubeArticle(raw: any, idx: number): NormalizedArticle {
  const title = String(raw?.title || "Market Intelligence Dispatch").trim();
  const rawSnippet =
    raw?.description ||
    raw?.snippet ||
    (typeof raw?.body === "string" ? raw.body.slice(0, 260) : "") ||
    "Live market wire dispatch ingested via APITube News API.";
  const snippet = String(rawSnippet).replace(/\s+/g, " ").trim().slice(0, 300);
  const url = String(raw?.href || raw?.url || "https://apitube.io");
  const imageUrl = String(
    raw?.image ||
      raw?.image_url ||
      raw?.media?.[0]?.url ||
      FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]
  );
  const publishedAt = raw?.published_at
    ? new Date(raw.published_at).toISOString()
    : new Date().toISOString();

  const domain = String(
    raw?.source?.domain ||
      (() => {
        try {
          return new URL(url).hostname.replace(/^www\./, "");
        } catch {
          return "financialwire.io";
        }
      })()
  );
  const sourceName = String(raw?.source?.name || domain);
  let oprScore = 7.4;
  const rawRank = raw?.source?.rank;
  if (typeof rawRank === "object" && rawRank !== null && typeof rawRank.opr === "number") {
    oprScore = Math.min(10, Math.max(1, Number(rawRank.opr)));
  } else if (typeof rawRank === "number") {
    oprScore = rawRank <= 10 && rawRank > 0 ? rawRank : rawRank <= 500 ? 9.1 : 7.8;
  }
  const sourceTier: NormalizedArticle["source"]["tier"] =
    oprScore >= 8.0
      ? "Tier-1 Institutional"
      : oprScore >= 6.5
      ? "Tier-2 Verified"
      : "Syndicated";

  const overall = raw?.sentiment?.overall ?? raw?.sentiment?.title ?? raw?.sentiment ?? {};
  let polarity: SentimentPolarity = "neutral";
  const rawPol = String(overall?.polarity || overall?.label || "").toLowerCase();
  if (rawPol.includes("pos")) polarity = "positive";
  else if (rawPol.includes("neg")) polarity = "negative";

  let rawScore =
    typeof overall?.score === "number"
      ? overall.score
      : scoreHeadlineTone(`${title} ${snippet}`).score;

  if (polarity === "negative" && rawScore > 0) rawScore = -Math.abs(rawScore);
  else if (polarity === "neutral" && Math.abs(rawScore) > 0.25 && typeof overall?.score === "number") {
    rawScore = 0.08;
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

  const entities: EntityTag[] = [];
  const seen = new Set<string>();
  const pushEntity = (name: unknown, type: EntityTag["type"], count = 1) => {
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
      pushEntity(ent?.name || ent?.text, "organization", ent?.frequency || ent?.count || 1);
    }
  } else if (raw?.entities && typeof raw.entities === "object") {
    for (const org of raw.entities.organizations || []) pushEntity(org?.name, "organization", org?.count || 1);
    for (const brand of raw.entities.brands || []) pushEntity(brand?.name, "brand", brand?.count || 1);
  }

  if (entities.length === 0) {
    const lowerText = `${title} ${snippet}`.toLowerCase();
    for (const [kw, ticker] of Object.entries(KNOWN_TICKERS)) {
      if (lowerText.includes(kw)) {
        pushEntity(kw.toUpperCase(), "organization", 1);
        entities[entities.length - 1].ticker = ticker;
        if (entities.length >= 4) break;
      }
    }
  }

  const categories: string[] = Array.isArray(raw?.categories)
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      raw.categories.map((c: any) => String(c?.name || c || "").trim()).filter(Boolean).slice(0, 3)
    : ["Markets"];

  const catalystType = classifyCatalyst(title, categories);
  const lead = entities[0]?.ticker || entities[0]?.name || "linked equities";

  return {
    id: String(raw?.id || `apitube_${idx}_${Date.now()}`),
    title,
    snippet,
    url,
    imageUrl,
    publishedAt,
    readTimeMin: 3 + (idx % 3),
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
      confidence: Math.min(98, Math.round(70 + Math.abs(signedScore) * 26)),
      marketSignal,
    },
    entities: entities.slice(0, 5),
    categories: categories.length > 0 ? categories : ["Global Markets"],
    catalystType,
    alphaTakeaway:
      signedScore >= 0.2
        ? `Positive ${catalystType.toLowerCase()} read-through for ${lead}; institutional flow favors upside estimate revisions.`
        : signedScore <= -0.2
        ? `Negative ${catalystType.toLowerCase()} headline velocity around ${lead}; watch near-term support and implied volatility.`
        : `Balanced ${catalystType.toLowerCase()} dispatch for ${lead}; await volume confirmation.`,
    bullCase: `Follow-through institutional buying around ${lead} if guidance and volume confirm headline momentum.`,
    bearCase: `Headline fade risk if macro yields or sector positioning cap near-term multiple expansion.`,
    coverage: buildCoverageFromScore(signedScore, sourceName),
  };
}

/**
 * Fetches live real-world breaking news from fast public CORS-open feeds
 * whenever the user hasn't entered their private APITube API key yet,
 * blending with our curated institutional equity coverage so the site is 100% alive out-of-the-box.
 */
async function fetchLivePublicBlendedFeed(): Promise<NormalizedArticle[]> {
  const curated = getInstitutionalDemoArticles();
  const liveAdditions: NormalizedArticle[] = [];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(
      "https://hn.algolia.com/api/v1/search_by_date?query=%22NVIDIA%22%20OR%20%22OpenAI%22%20OR%20%22Apple%22%20OR%20%22Microsoft%22%20OR%20%22Bitcoin%22%20OR%20%22Wall%20Street%22&tags=story&hitsPerPage=8",
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const json = await res.json();
      const items = Array.isArray(json?.hits) ? json.hits.slice(0, 8) : [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      items.forEach((item: any, i: number) => {
        const title = String(item?.title || "").trim();
        const urlStr = String(item?.url || "").trim();
        if (!title || !urlStr) return;
        const tone = scoreHeadlineTone(title);
        const pubIso = item?.created_at
          ? new Date(item.created_at).toISOString()
          : new Date().toISOString();
        let domain = "techwire.io";
        try {
          domain = new URL(urlStr).hostname.replace(/^www\./, "");
        } catch {
          domain = "techwire.io";
        }
        const sourceName = domain
          .split(".")[0]
          .replace(/^\w/, (c) => c.toUpperCase());

        const entities: EntityTag[] = [];
        for (const [kw, ticker] of Object.entries(KNOWN_TICKERS)) {
          if (title.toLowerCase().includes(kw)) {
            entities.push({
              name: kw.toUpperCase(),
              ticker,
              type: "organization",
              count: 1,
            });
            if (entities.length >= 3) break;
          }
        }
        if (entities.length === 0) {
          entities.push({
            name: "Tech & Compute",
            ticker: "QQQ",
            type: "organization",
            count: 1,
          });
        }

        liveAdditions.push({
          id: `live_hn_${item?.objectID || i}`,
          title,
          snippet: `Live breaking technology & market dispatch sourced via ${domain} (${
            item?.points || 12
          } desk signals tracked).`,
          url: urlStr,
          imageUrl: FALLBACK_IMAGES[i % FALLBACK_IMAGES.length],
          publishedAt: pubIso,
          readTimeMin: 3,
          source: {
            name: sourceName,
            domain,
            oprScore: 8.0,
            countryCode: "US",
            tier: "Tier-2 Verified",
          },
          sentiment: {
            polarity: tone.polarity,
            score: tone.score,
            confidence: 85,
            marketSignal:
              tone.score >= 0.65
                ? "STRONG BULLISH"
                : tone.score >= 0.2
                ? "BULLISH"
                : tone.score <= -0.2
                ? "BEARISH"
                : "NEUTRAL",
          },
          entities,
          categories: ["Tech & Markets", "Live Wire"],
          catalystType: classifyCatalyst(title, ["Tech & Markets"]),
          alphaTakeaway:
            tone.score >= 0.2
              ? `Live breaking dispatch from ${domain} registers positive momentum for ${
                  entities[0]?.ticker || "sector peers"
                }.`
              : `Monitor intraday volatility across ${
                  entities[0]?.ticker || "linked tech equities"
                } as coverage develops on ${domain}.`,
          bullCase:
            "Accelerating enterprise adoption and developer traction reinforce top-line revenue estimates.",
          bearCase:
            "Valuation multiples leave narrow margin for execution delays or competitive pricing shifts.",
          coverage: buildCoverageFromScore(tone.score, sourceName),
        });
      });
    }
  } catch {
    // Graceful fallback if offline or rate-limited
  }

  // Interleave curated multi-sector equity dispatches with live breaking wire items
  const combined: NormalizedArticle[] = [];
  const maxLen = Math.max(curated.length, liveAdditions.length);
  for (let i = 0; i < maxLen; i++) {
    if (curated[i]) combined.push(curated[i]);
    if (liveAdditions[i]) combined.push(liveAdditions[i]);
  }

  return combined.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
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
      regimeLabel: "Neutral Flow",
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
    netSentiment >= 0.35
      ? "Risk-On Accumulation"
      : netSentiment >= 0.12
      ? "Constructive Bullish"
      : netSentiment <= -0.35
      ? "Risk-Off Defensive"
      : netSentiment <= -0.12
      ? "Cautious Distribution"
      : "Balanced Two-Way";

  const topEntities = Array.from(entityMap.values())
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 8)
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
        crypto: /(btc|bitcoin|crypto|etf|coin|blackrock|eth|solana)/i,
        biotech_energy: /(glp-1|biotech|lly|nvo|energy|nuclear|grid|ceg|pharma)/i,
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

  const buildEnvelope = (
    allMatching: NormalizedArticle[],
    mode: "live" | "live_public" | "demo",
    cacheStatus: "HIT" | "MISS" | "PUBLIC_LIVE",
    cachedAt: string,
    upstreamWarning?: string
  ): FeedApiResponse => {
    const metrics = computeAggregateMetrics(allMatching);
    // Free tier shows 5 headline cards + full lead hero; Elite unlocks full 25-50 wire
    const visibleLimit = opts.planTier === "free" ? 8 : perPage;
    const visibleArticles = allMatching.slice(0, visibleLimit);
    const hiddenArticles =
      opts.planTier === "free" ? allMatching.slice(visibleLimit, visibleLimit + 5) : [];

    const lockedTeasers: LockedSignalTeaser[] = hiddenArticles.map((h) => ({
      id: h.id,
      catalystType: h.catalystType,
      marketSignal: h.sentiment.marketSignal,
      sentimentScore: h.sentiment.score,
      sourceTier: h.source.tier,
      entityHint: h.entities[0]?.ticker || h.entities[0]?.name || "Market Alert",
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
        opts.planTier === "free" ? Math.max(hiddenArticles.length, 4) : 0,
      lockedTeasers,
      metrics,
      upstreamWarning,
    };
  };

  const now = Date.now();

  // When APITube key is not set yet, serve cached Live Public Blended Feed
  if (!opts.apiKey) {
    const pubHit = feedCache.get("__public_blended__");
    if (pubHit && pubHit.expiresAt > now) {
      return buildEnvelope(
        applyLocalFilters(pubHit.articles),
        "live_public",
        "PUBLIC_LIVE",
        pubHit.cachedAt
      );
    }
    const blended = await fetchLivePublicBlendedFeed();
    const cachedAt = new Date().toISOString();
    feedCache.set("__public_blended__", {
      expiresAt: now + CACHE_TTL_MS,
      cachedAt,
      mode: "live_public",
      articles: blended,
    });
    return buildEnvelope(
      applyLocalFilters(blended),
      "live_public",
      "PUBLIC_LIVE",
      cachedAt
    );
  }

  // Primary APITube /v1/news/everything Live Stream
  const upstreamFetchCount = opts.planTier === "free" ? 12 : perPage;
  const cacheKey = JSON.stringify({
    q: effectiveQuery,
    pol: opts.polarityFilter || "all",
    t1: opts.tier1Only && opts.planTier !== "free",
    n: upstreamFetchCount,
  });

  const hit = feedCache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return buildEnvelope(hit.articles, "live", "HIT", hit.cachedAt);
  }

  try {
    const url = new URL(APITUBE_ENDPOINT);
    url.searchParams.set("api_key", opts.apiKey);
    url.searchParams.set("per_page", String(upstreamFetchCount));
    url.searchParams.set("language.code", "en");
    if (effectiveQuery) url.searchParams.set("query", effectiveQuery);
    if (opts.polarityFilter && opts.polarityFilter !== "all") {
      url.searchParams.set("sentiment.overall.polarity", opts.polarityFilter);
    }
    if (opts.tier1Only && opts.planTier !== "free") {
      url.searchParams.set("source.rank.opr.min", "7");
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json", "X-API-Key": opts.apiKey },
      cache: "no-store",
    });

    if (!res.ok) {
      const blended = await fetchLivePublicBlendedFeed();
      return buildEnvelope(
        applyLocalFilters(blended),
        "live_public",
        "PUBLIC_LIVE",
        new Date().toISOString(),
        `APITube returned HTTP ${res.status}. Serving live public backup wire until key is verified.`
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
      mode: "live",
      articles: normalized,
    });

    return buildEnvelope(normalized, "live", "MISS", cachedAt);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    const blended = await fetchLivePublicBlendedFeed();
    return buildEnvelope(
      applyLocalFilters(blended),
      "live_public",
      "PUBLIC_LIVE",
      new Date().toISOString(),
      `APITube unreachable (${msg}). Serving live public backup wire.`
    );
  }
}

export function clearFeedCache(): void {
  feedCache.clear();
}
