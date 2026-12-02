"use client";

import React, { useCallback, useEffect, useState } from "react";
import { fetchTerminalIntelligence } from "@/lib/apitube";
import {
  BROKER_PARTNERS,
  INITIAL_MARKET_INDICES,
  STOCK_UNIVERSE,
} from "@/lib/marketData";
import {
  FeedApiResponse,
  MarketIndexQuote,
  NormalizedArticle,
  PlanTier,
  StockUniverseItem,
} from "@/lib/types";
import { ApiVaultModal } from "./ApiVaultModal";
import { FinvizHeatmap } from "./FinvizHeatmap";
import { PaywallModal } from "./PricingModalAndSection";
import {
  BlindspotsView,
  BrokersAndEliteView,
  QuantScreenerView,
} from "./QuantScreenerAndBrokers";
import { Sparkline } from "./Sparkline";
import { StoryReaderDrawer } from "./StoryReaderDrawer";

const IS_STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_HOST === "1";
const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "";

type MainViewTab = "wire" | "heatmap" | "screener" | "blindspots" | "brokers";

const SECTOR_PILLS = [
  { id: "all", label: "All Markets" },
  { id: "ai_semi", label: "Semis & Compute" },
  { id: "megacap", label: "Big Tech" },
  { id: "macro_rates", label: "Fed & Macro" },
  { id: "ma_deals", label: "M&A Deals" },
  { id: "crypto", label: "Crypto & ETFs" },
  { id: "biotech_energy", label: "Biotech & Power" },
];

function formatClockOrRelative(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function TerminalDashboard() {
  const [activeView, setActiveView] = useState<MainViewTab>("wire");
  const [sector, setSector] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [polarityFilter, setPolarityFilter] = useState<
    "all" | "positive" | "negative"
  >("all");
  const [tier1Only, setTier1Only] = useState<boolean>(false);
  const [planTier, setPlanTier] = useState<PlanTier>("free");

  // Live market quotes + stock universe
  const [indices, setIndices] = useState<MarketIndexQuote[]>(
    INITIAL_MARKET_INDICES
  );
  const [stocks, setStocks] = useState<StockUniverseItem[]>(STOCK_UNIVERSE);

  // Partner affiliate links (customizable by site owner)
  const [partnerLinks, setPartnerLinks] = useState<Record<string, string>>(() =>
    Object.fromEntries(BROKER_PARTNERS.map((b) => [b.id, b.defaultUrl]))
  );

  // Feed, active story reader & modals
  const [feed, setFeed] = useState<FeedApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedArticle, setSelectedArticle] =
    useState<NormalizedArticle | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [keySource, setKeySource] = useState<string>("none");
  const [leadCount, setLeadCount] = useState<number>(0);
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);
  const [paywallOpen, setPaywallOpen] = useState<boolean>(false);
  const [paywallReason, setPaywallReason] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Newsletter bar
  const [email, setEmail] = useState<string>("");
  const [subStatus, setSubStatus] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [submittingEmail, setSubmittingEmail] = useState<boolean>(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 260);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Restore saved affiliate links + fetch live CoinGecko BTC/ETH/SOL prices
  useEffect(() => {
    try {
      const rawAff = localStorage.getItem("finscope_partner_links");
      if (rawAff) {
        setPartnerLinks((prev) => ({ ...prev, ...JSON.parse(rawAff) }));
      }
    } catch {
      // ignore
    }

    const fetchLiveCrypto = async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(
          "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true",
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok) return;
        const data = await res.json();

        setIndices((prev) =>
          prev.map((idx) => {
            if (idx.symbol === "BTC" && data?.bitcoin?.usd) {
              return {
                ...idx,
                value: Math.round(data.bitcoin.usd),
                changePct: Number(
                  (data.bitcoin.usd_24h_change ?? idx.changePct).toFixed(2)
                ),
              };
            }
            if (idx.symbol === "ETH" && data?.ethereum?.usd) {
              return {
                ...idx,
                value: Math.round(data.ethereum.usd),
                changePct: Number(
                  (data.ethereum.usd_24h_change ?? idx.changePct).toFixed(2)
                ),
              };
            }
            if (idx.symbol === "SOL" && data?.solana?.usd) {
              return {
                ...idx,
                value: Number(data.solana.usd.toFixed(2)),
                changePct: Number(
                  (data.solana.usd_24h_change ?? idx.changePct).toFixed(2)
                ),
              };
            }
            return idx;
          })
        );

        if (data?.bitcoin?.usd) {
          setStocks((prev) =>
            prev.map((s) =>
              s.ticker === "BTC"
                ? {
                    ...s,
                    price: Math.round(data.bitcoin.usd),
                    changePct: Number(
                      (data.bitcoin.usd_24h_change ?? s.changePct).toFixed(2)
                    ),
                  }
                : s
            )
          );
        }
      } catch {
        // graceful offline fallback
      }
    };

    fetchLiveCrypto();
  }, []);

  const refreshConfig = useCallback(async () => {
    if (IS_STATIC_HOST && !API_BASE) {
      const savedKey = localStorage.getItem("lombard_apitube_key")?.trim();
      const valid = Boolean(savedKey && savedKey !== "YOUR_API_KEY");
      setHasApiKey(valid);
      setKeySource(valid ? "browser_vault" : "none");
      const localSubs: string[] = JSON.parse(
        localStorage.getItem("lombard_subscribers") || "[]"
      );
      setLeadCount(localSubs.length);
      const savedPlan = localStorage.getItem("lombard_plan") as PlanTier | null;
      if (savedPlan === "pro" || savedPlan === "desk") {
        setPlanTier(savedPlan);
      }
      return;
    }
    try {
      const [cfgRes, affRes] = await Promise.all([
        fetch(`${API_BASE}/api/config`),
        fetch(`${API_BASE}/api/affiliates`),
      ]);
      if (cfgRes.ok) {
        const data = await cfgRes.json();
        setHasApiKey(Boolean(data.hasApiKey));
        setKeySource(data.keySource || "none");
        setLeadCount(Number(data.subscriberCount || 0));
      }
      if (affRes.ok) {
        const affData = await affRes.json();
        if (Array.isArray(affData.affiliates)) {
          const mapped: Record<string, string> = {};
          for (const item of affData.affiliates) {
            mapped[item.id] = item.targetUrl;
          }
          setPartnerLinks((prev) => ({ ...prev, ...mapped }));
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      if (IS_STATIC_HOST) {
        const savedKey = localStorage.getItem("lombard_apitube_key")?.trim();
        const data = await fetchTerminalIntelligence({
          apiKey:
            savedKey && savedKey !== "YOUR_API_KEY" ? savedKey : undefined,
          query: debouncedQuery,
          sector,
          polarityFilter,
          tier1Only: tier1Only && planTier !== "free",
          planTier,
        });
        setFeed(data);
        return;
      }

      const params = new URLSearchParams();
      if (debouncedQuery) params.set("query", debouncedQuery);
      if (sector !== "all") params.set("sector", sector);
      if (polarityFilter !== "all") params.set("polarity", polarityFilter);
      if (tier1Only && planTier !== "free") params.set("tier1", "1");
      params.set("tier", planTier);

      const res = await fetch(`/api/news?${params.toString()}`);
      if (res.ok) {
        const data: FeedApiResponse = await res.json();
        setFeed(data);
      }
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, sector, polarityFilter, tier1Only, planTier]);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const openPaywall = (reason: string) => {
    setPaywallReason(reason);
    setPaywallOpen(true);
  };

  const handleSelectPlan = async (
    targetPlan: PlanTier,
    billing: "monthly" | "annual"
  ) => {
    if (IS_STATIC_HOST) {
      localStorage.setItem("lombard_plan", targetPlan);
      setPlanTier(targetPlan);
      if (targetPlan === "free") {
        setTier1Only(false);
        setBannerNotice("Switched back to Basic Free view (Ad-supported).");
      } else {
        setBannerNotice(
          `Activated ${
            targetPlan === "desk"
              ? "Institutional Desk ($99/mo)"
              : "FinScope Elite ($29/mo)"
          } — ads removed, Quant scores & full wire unlocked.`
        );
      }
      return;
    }

    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: targetPlan, billing }),
    });
    const data = await res.json();
    if (data.mode === "stripe_redirect" && data.checkoutUrl) {
      window.location.href = data.checkoutUrl;
      return;
    }
    setPlanTier(targetPlan);
    if (targetPlan === "free") {
      setTier1Only(false);
      setBannerNotice("Switched back to Basic Free view.");
    } else {
      setBannerNotice(
        `Activated ${
          targetPlan === "desk" ? "Institutional Desk" : "FinScope Elite"
        } — ads removed, Quant scores & full wire unlocked.`
      );
    }
  };

  const handleSavePartnerLinks = (links: Record<string, string>) => {
    setPartnerLinks(links);
    try {
      localStorage.setItem("finscope_partner_links", JSON.stringify(links));
    } catch {
      // ignore
    }
  };

  const handleFilterWireByTicker = (ticker: string) => {
    setActiveView("wire");
    setSector("all");
    setSearchInput(ticker);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportWireCsv = () => {
    if (planTier === "free") {
      openPaywall(
        "Exporting real-time News Wire CSV files requires FinScope Elite ($29/mo)."
      );
      return;
    }
    if (!feed?.articles.length) return;
    const headers = [
      "published_at",
      "source",
      "pagerank",
      "sentiment_score",
      "signal",
      "tickers",
      "headline",
      "url",
    ];
    const rows = feed.articles.map((a) => [
      a.publishedAt,
      `"${a.source.name.replace(/"/g, '""')}"`,
      a.source.oprScore,
      a.sentiment.score,
      a.sentiment.marketSignal,
      `"${a.entities.map((e) => e.ticker || e.name).join("; ")}"`,
      `"${a.title.replace(/"/g, '""')}"`,
      a.url,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `finscope-wire-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEmail(true);
    setSubStatus(null);
    if (IS_STATIC_HOST) {
      const clean = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        setSubStatus({ ok: false, msg: "Enter a valid email address." });
        setSubmittingEmail(false);
        return;
      }
      const list = JSON.parse(
        localStorage.getItem("lombard_subscribers") || "[]"
      );
      if (!list.includes(clean)) {
        list.push(clean);
        localStorage.setItem("lombard_subscribers", JSON.stringify(list));
      }
      setEmail("");
      setSubStatus({
        ok: true,
        msg: "Subscribed to the 6:30 AM Pre-Market Brief.",
      });
      setSubmittingEmail(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          focus: sector,
          source: "premarket_brief_rail",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubStatus({ ok: false, msg: data.error || "Invalid email." });
      } else {
        setEmail("");
        setSubStatus({ ok: true, msg: data.message });
        refreshConfig();
      }
    } catch {
      setSubStatus({ ok: false, msg: "Network error." });
    } finally {
      setSubmittingEmail(false);
    }
  };

  const buildAffiliateHref = useCallback(
    (partnerId: string, source: string, ticker?: string): string => {
      if (!IS_STATIC_HOST || API_BASE) {
        const qs = new URLSearchParams({ id: partnerId, source });
        if (ticker) qs.set("ticker", ticker);
        return `${API_BASE}/api/affiliates/go?${qs.toString()}`;
      }
      const fallback =
        BROKER_PARTNERS.find((b) => b.id === partnerId)?.defaultUrl ||
        BROKER_PARTNERS[0].defaultUrl;
      return partnerLinks[partnerId] || fallback;
    },
    [partnerLinks]
  );

  const primaryBrokerUrl = buildAffiliateHref("ibkr", "portal_cta");
  const articles = feed?.articles || [];
  const heroArticle = articles[0] || null;
  const secondaryGridArticles = articles.slice(1, 5);
  const topQuantMovers = [...stocks]
    .sort((a, b) => b.quantScore - a.quantScore)
    .slice(0, 7);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* 1. LIVE MARKET INDICES & CRYPTO TICKER BAR (Bloomberg / Finviz Dark Navy Strip) */}
      <div className="bg-[#0B1220] text-slate-200 border-b border-slate-800 px-3 sm:px-6 py-1.5 overflow-x-auto">
        <div className="mx-auto max-w-[1400px] flex items-center justify-between gap-6 min-w-max font-mono text-[11px] tabular-nums">
          <div className="flex items-center gap-4">
            {indices.map((q) => (
              <button
                key={q.symbol}
                onClick={() =>
                  handleFilterWireByTicker(
                    q.symbol === "BTC" || q.symbol === "ETH" || q.symbol === "SOL"
                      ? q.label
                      : q.symbol === "US10Y"
                      ? "Treasury"
                      : ""
                  )
                }
                className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
              >
                <span className="font-bold text-slate-300">{q.label}</span>
                <span className="text-white">
                  {q.prefix || ""}
                  {q.value.toLocaleString()}
                  {q.suffix || ""}
                </span>
                <span
                  className={
                    q.changePct >= 0
                      ? "text-emerald-400 font-semibold"
                      : "text-rose-400 font-semibold"
                  }
                >
                  {q.changePct >= 0 ? `+${q.changePct}%` : `${q.changePct}%`}
                </span>
              </button>
            ))}
          </div>

          <button
            onClick={() => setVaultOpen(true)}
            className="text-[11px] text-sky-300 hover:text-white underline cursor-pointer shrink-0"
          >
            {hasApiKey
              ? "Feed: APITube Live Connected"
              : "Feed: Live Market Stream · Connect APITube Key"}
          </button>
        </div>
      </div>

      {/* 2. PRIMARY PORTAL HEADER & 5-VIEW NAVIGATION */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-300 shadow-sm">
        <div className="mx-auto max-w-[1400px] px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Global Ticker Search */}
          <div className="flex items-center gap-5 flex-1 min-w-[260px]">
            <button
              onClick={() => {
                setActiveView("wire");
                setSearchInput("");
                setSector("all");
              }}
              className="text-left cursor-pointer shrink-0"
            >
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                  FinScope
                </span>
                <span className="bg-blue-700 text-white px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                  MARKETS
                </span>
              </div>
            </button>

            <div className="relative flex-1 max-w-md">
              <label htmlFor="global-portal-search" className="sr-only">
                Search ticker, company, or news catalyst
              </label>
              <input
                id="global-portal-search"
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (activeView !== "wire") setActiveView("wire");
                }}
                placeholder="Search quote, company, or news (NVDA, LLY, Fed, M&A)..."
                className="w-full border border-slate-300 bg-slate-50 focus:bg-white px-3 py-1.5 text-xs text-slate-900 placeholder-slate-500 focus:border-blue-700 focus:outline-none"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Right Header Monetization & Owner Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setVaultOpen(true)}
              className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Backend Admin{leadCount > 0 ? ` (${leadCount})` : ""}
            </button>

            <button
              onClick={handleExportWireCsv}
              className="hidden sm:inline-block border border-slate-300 bg-white hover:border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              Export CSV{planTier === "free" ? " (Elite)" : ""}
            </button>

            {planTier === "free" ? (
              <button
                onClick={() =>
                  openPaywall(
                    "Upgrade to FinScope Elite ($29/mo) for ad-free browsing, 25-row live APITube wire sweeps, and full Quant Ratings."
                  )
                }
                className="bg-blue-700 hover:bg-blue-800 text-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Go Elite · $29/mo
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 border-2 border-blue-700 bg-blue-50 px-2.5 py-1 text-xs">
                <span className="font-bold text-blue-900 uppercase">
                  {planTier === "desk" ? "Desk Plan" : "Elite Active"}
                </span>
                <button
                  onClick={() => handleSelectPlan("free", "monthly")}
                  className="text-[11px] text-slate-600 underline hover:text-slate-900 cursor-pointer"
                >
                  Free view
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Finviz / Seeking Alpha Primary Navigation Tabs */}
        <nav
          aria-label="Primary sections"
          className="bg-slate-900 text-slate-200 px-3 sm:px-6 overflow-x-auto"
        >
          <div className="mx-auto max-w-[1400px] flex items-center justify-between min-w-max">
            <div className="flex items-center">
              {(
                [
                  { id: "wire", label: "News & Live Wire" },
                  { id: "heatmap", label: "Market Heatmap" },
                  { id: "screener", label: "Quant Screener (24)" },
                  { id: "blindspots", label: "Media Blindspots" },
                  { id: "brokers", label: "Brokers & Elite Pricing" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveView(tab.id)}
                  className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition cursor-pointer ${
                    activeView === tab.id
                      ? "border-amber-400 bg-slate-800 text-white"
                      : "border-transparent text-slate-300 hover:text-white hover:bg-slate-800/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="hidden lg:flex items-center gap-3 text-[11px] font-mono text-slate-400">
              <span>
                Net Market Sentiment:{" "}
                <strong
                  className={
                    (feed?.metrics.netSentiment ?? 0) >= 0.1
                      ? "text-emerald-400"
                      : (feed?.metrics.netSentiment ?? 0) <= -0.1
                      ? "text-rose-400"
                      : "text-slate-200"
                  }
                >
                  {(feed?.metrics.netSentiment ?? 0) >= 0 ? "+" : ""}
                  {(feed?.metrics.netSentiment ?? 0).toFixed(2)} (
                  {feed?.metrics.regimeLabel || "Balanced"})
                </strong>
              </span>
              <button
                onClick={() => loadFeed()}
                className="text-sky-400 hover:text-white cursor-pointer"
              >
                {loading ? "Syncing..." : "↻ Refresh"}
              </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Finviz-Style Top Sponsor Strip (Hidden automatically for Paid Elite Subscribers!) */}
      {planTier === "free" && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-6 py-2">
          <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="bg-amber-200 text-amber-950 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                Partner Offer
              </span>
              <a
                href={primaryBrokerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-900 hover:text-blue-700 underline decoration-amber-400"
              >
                Interactive Brokers IBKR Pro: Earn 4.33% USD Cash Yield + Up to
                $1,000 in IBKR Stock on Qualified Accounts →
              </a>
            </div>
            <button
              onClick={() =>
                openPaywall(
                  "Go 100% Ad-Free and unlock full 25-row APITube wire sweeps with FinScope Elite."
                )
              }
              className="font-bold text-blue-800 hover:underline cursor-pointer text-[11px]"
            >
              Remove Ads · Go Elite
            </button>
          </div>
        </div>
      )}

      {/* Status Notice */}
      {bannerNotice && (
        <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-6 pt-3">
          <div className="flex items-center justify-between bg-blue-900 text-white px-4 py-2 text-xs font-medium">
            <span>{bannerNotice}</span>
            <button
              onClick={() => setBannerNotice(null)}
              className="font-mono text-blue-200 hover:text-white cursor-pointer"
            >
              Dismiss ✕
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT CONTAINER */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-3 sm:px-6 py-5">
        {activeView === "heatmap" && (
          <FinvizHeatmap
            stocks={stocks}
            articles={articles}
            planTier={planTier}
            partnerUrl={primaryBrokerUrl}
            onOpenStory={(art) => setSelectedArticle(art)}
            onFilterWireByTicker={handleFilterWireByTicker}
            onOpenPaywall={openPaywall}
          />
        )}

        {activeView === "screener" && (
          <QuantScreenerView
            stocks={stocks}
            planTier={planTier}
            partnerUrl={primaryBrokerUrl}
            onFilterWireByTicker={handleFilterWireByTicker}
            onOpenPaywall={openPaywall}
          />
        )}

        {activeView === "blindspots" && (
          <BlindspotsView
            articles={articles}
            onOpenStory={(art) => setSelectedArticle(art)}
          />
        )}

        {activeView === "brokers" && (
          <BrokersAndEliteView
            currentPlan={planTier}
            partnerLinks={partnerLinks}
            buildAffiliateHref={buildAffiliateHref}
            onSelectPlan={handleSelectPlan}
            onOpenPaywall={openPaywall}
            onOpenSettings={() => setVaultOpen(true)}
          />
        )}

        {/* TAB 1: HOME NEWS PORTAL & DENSE FINVIZ LIVE WIRE */}
        {activeView === "wire" && (
          <div className="space-y-5">
            {/* Desk Filter Strip */}
            <div className="bg-white border border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {SECTOR_PILLS.map((s) => {
                  const active = sector === s.id && !searchInput;
                  return (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSearchInput("");
                        setSector(s.id);
                      }}
                      className={`px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <div className="inline-flex border border-slate-300 bg-slate-50">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "positive", label: "Bullish" },
                      { id: "negative", label: "Bearish" },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPolarityFilter(p.id)}
                      className={`px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        polarityFilter === p.id
                          ? "bg-blue-700 text-white"
                          : "text-slate-700 hover:text-slate-900"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    if (planTier === "free") {
                      openPaywall(
                        "Filtering exclusively to Tier-1 Publications (OPR ≥ 8.0) is a FinScope Elite feature."
                      );
                      return;
                    }
                    setTier1Only((v) => !v);
                  }}
                  className={`border px-2.5 py-1 font-semibold cursor-pointer ${
                    tier1Only && planTier !== "free"
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:border-slate-800"
                  }`}
                >
                  Tier-1 Only{planTier === "free" ? " (Elite)" : ""}
                </button>
              </div>
            </div>

            {/* MAIN 12-COL PORTAL GRID (8-COL NEWS & WIRE + 4-COL MARKET SIDEBAR) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT 8 COLS: Visual Hero + 2x2 Sub-Grid + Dense Finviz Wire Table */}
              <div className="lg:col-span-8 space-y-5">
                {/* Featured Lead Story + Secondary Grid */}
                {heroArticle && (
                  <div className="bg-white border border-slate-200 overflow-hidden">
                    <div
                      onClick={() => setSelectedArticle(heroArticle)}
                      className="grid grid-cols-1 md:grid-cols-12 cursor-pointer group"
                    >
                      <div className="md:col-span-6 relative min-h-[220px] bg-slate-900 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={heroArticle.imageUrl}
                          alt={heroArticle.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                        />
                        <span
                          className={`absolute top-3 left-3 px-2 py-0.5 font-mono text-[11px] font-bold text-white ${
                            heroArticle.sentiment.score >= 0.2
                              ? "bg-green-700"
                              : heroArticle.sentiment.score <= -0.2
                              ? "bg-red-700"
                              : "bg-slate-800"
                          }`}
                        >
                          {heroArticle.sentiment.score >= 0 ? "+" : ""}
                          {heroArticle.sentiment.score.toFixed(2)}{" "}
                          {heroArticle.sentiment.marketSignal}
                        </span>
                      </div>

                      <div className="md:col-span-6 p-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold uppercase tracking-wider text-blue-700">
                              {heroArticle.catalystType}
                            </span>
                            <span className="font-mono text-slate-500">
                              {heroArticle.source.name} ·{" "}
                              {formatClockOrRelative(heroArticle.publishedAt)}
                            </span>
                          </div>

                          <h1 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 leading-snug group-hover:text-blue-700 transition">
                            {heroArticle.title}
                          </h1>

                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {heroArticle.snippet}
                          </p>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-slate-100">
                          {/* Linked Tickers */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {heroArticle.entities.slice(0, 4).map((e) => (
                              <span
                                key={e.name}
                                className="bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800"
                              >
                                {e.ticker ? `$${e.ticker}` : e.name}
                              </span>
                            ))}
                          </div>

                          {/* Ground News Coverage Mini-Bar */}
                          <div className="space-y-1">
                            <div className="h-1.5 w-full flex bg-slate-200 overflow-hidden">
                              <div
                                style={{
                                  width: `${heroArticle.coverage.bullishPct}%`,
                                }}
                                className="bg-green-700"
                              />
                              <div
                                style={{
                                  width: `${heroArticle.coverage.neutralPct}%`,
                                }}
                                className="bg-slate-400"
                              />
                              <div
                                style={{
                                  width: `${heroArticle.coverage.bearishPct}%`,
                                }}
                                className="bg-red-700"
                              />
                            </div>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500">
                              <span>
                                {heroArticle.coverage.outletCount} sources (
                                {heroArticle.coverage.bullishPct}% Bull /{" "}
                                {heroArticle.coverage.bearishPct}% Bear)
                              </span>
                              <span className="font-sans font-bold text-blue-700">
                                Open Story Dossier →
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2x2 Visual Sub-Features */}
                    {secondaryGridArticles.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-slate-200 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                        {secondaryGridArticles.slice(0, 2).map((sub) => (
                          <div
                            key={sub.id}
                            onClick={() => setSelectedArticle(sub)}
                            className="p-4 flex gap-3.5 hover:bg-slate-50 cursor-pointer group transition"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sub.imageUrl}
                              alt={sub.title}
                              className="h-20 w-24 object-cover shrink-0 border border-slate-200"
                            />
                            <div className="min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                                  <span
                                    className={`font-bold ${
                                      sub.sentiment.score >= 0.2
                                        ? "text-green-700"
                                        : sub.sentiment.score <= -0.2
                                        ? "text-red-700"
                                        : "text-slate-600"
                                    }`}
                                  >
                                    {sub.sentiment.score >= 0 ? "+" : ""}
                                    {sub.sentiment.score.toFixed(2)}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span className="text-slate-500 truncate">
                                    {sub.source.name}
                                  </span>
                                </div>
                                <h2 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-700 mt-0.5">
                                  {sub.title}
                                </h2>
                              </div>
                              <div className="text-[10px] font-mono text-slate-500 mt-1">
                                {formatClockOrRelative(sub.publishedAt)} ·{" "}
                                {sub.coverage.outletCount} outlets
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* DENSE FINVIZ-STYLE CHRONOLOGICAL BREAKING NEWS WIRE TABLE */}
                <div className="bg-white border border-slate-200">
                  <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 text-white px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <h2 className="text-xs font-bold uppercase tracking-wider">
                        Real-Time Chronological Market Wire
                      </h2>
                    </div>
                    <span className="font-mono text-[11px] text-slate-300">
                      Click any headline to open Bull/Bear Dossier ·{" "}
                      per_page={feed?.requestedPerPage ?? 5}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-600 text-left">
                          <th className="py-2 px-3 font-bold w-20">Time</th>
                          <th className="py-2 px-3 font-bold w-28">Source</th>
                          <th className="py-2 px-3 font-bold">Headline</th>
                          <th className="py-2 px-3 font-bold w-24">Ticker</th>
                          <th className="py-2 px-3 font-bold text-right w-20">
                            Sent
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {articles.map((art) => {
                          const leadTicker =
                            art.entities.find((e) => e.ticker)?.ticker ||
                            art.entities[0]?.name.slice(0, 6).toUpperCase() ||
                            "MKT";
                          return (
                            <tr
                              key={art.id}
                              onClick={() => setSelectedArticle(art)}
                              className="hover:bg-blue-50/50 cursor-pointer transition"
                            >
                              <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                {formatClockOrRelative(art.publishedAt)}
                              </td>
                              <td className="py-2.5 px-3 text-[11px] font-medium text-slate-700 truncate max-w-[115px]">
                                {art.source.name}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-900 hover:text-blue-700 leading-snug">
                                {art.title}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-blue-700">
                                {leadTicker}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-mono text-[11px] font-bold tabular-nums ${
                                  art.sentiment.score >= 0.2
                                    ? "text-green-700 bg-green-50/60"
                                    : art.sentiment.score <= -0.2
                                    ? "text-red-700 bg-red-50/60"
                                    : "text-slate-600"
                                }`}
                              >
                                {art.sentiment.score >= 0 ? "+" : ""}
                                {art.sentiment.score.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Freemium Wire Gate Below Free Rows */}
                  {planTier === "free" && feed && (
                    <div className="border-t-2 border-blue-700 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-blue-800">
                          +{feed.lockedPreviewCount + 16} Real-Time Wire
                          Dispatches Held on Free Plan
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          FinScope Elite unlocks 25–50 live APITube wire rows per
                          query, full Quant Screener scores, Bull/Bear theses,
                          and ad-free trading views.
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          openPaywall(
                            "Unlock all 25+ live APITube dispatches and Quant Ratings with FinScope Elite."
                          )
                        }
                        className="shrink-0 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Unlock Full Wire · $29/mo
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT 4 COLS: Mini Finviz Map + Top Quant Movers + Daily Pre-Market Newsletter */}
              <aside className="lg:col-span-4 space-y-5">
                {/* 1. Mini Finviz Sector Heatmap Preview */}
                <div className="bg-white border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      S&amp;P &amp; Crypto Heatmap
                    </h2>
                    <button
                      onClick={() => setActiveView("heatmap")}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      Expand Full Map →
                    </button>
                  </div>

                  <div
                    onClick={() => setActiveView("heatmap")}
                    className="grid grid-cols-4 gap-1 bg-slate-950 p-1.5 cursor-pointer"
                  >
                    {stocks.slice(0, 12).map((st) => (
                      <div
                        key={st.ticker}
                        className={`py-2.5 px-1 text-center font-mono text-white ${
                          st.changePct >= 2
                            ? "bg-[#14532D]"
                            : st.changePct >= 0.2
                            ? "bg-[#15803D]"
                            : st.changePct <= -1.5
                            ? "bg-[#7F1D1D]"
                            : st.changePct <= -0.2
                            ? "bg-[#B91C1C]"
                            : "bg-slate-700"
                        }`}
                      >
                        <div className="text-[11px] font-bold leading-none">
                          {st.ticker}
                        </div>
                        <div className="text-[10px] tabular-nums mt-0.5">
                          {st.changePct >= 0 ? "+" : ""}
                          {st.changePct.toFixed(1)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Seeking Alpha-Style Top Quant Ratings & Sparklines */}
                <div className="bg-white border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Top Quant Sentiment Leaders
                    </h2>
                    <button
                      onClick={() => setActiveView("screener")}
                      className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      All 24 Stocks →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {topQuantMovers.map((st, idx) => {
                      const unlocked = planTier !== "free" || idx < 4;
                      return (
                        <div
                          key={st.ticker}
                          onClick={() => handleFilterWireByTicker(st.ticker)}
                          className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer px-1"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-blue-700">
                                {st.ticker}
                              </span>
                              <span
                                className={`font-mono text-[11px] font-semibold tabular-nums ${
                                  st.changePct >= 0
                                    ? "text-green-700"
                                    : "text-red-700"
                                }`}
                              >
                                {st.changePct >= 0 ? "+" : ""}
                                {st.changePct.toFixed(2)}%
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {st.name}
                            </div>
                          </div>

                          <Sparkline
                            data={st.sparkline}
                            positive={st.changePct >= 0}
                            width={56}
                            height={18}
                          />

                          <div className="text-right shrink-0">
                            {unlocked ? (
                              <span className="bg-green-700 text-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                {st.quantScore.toFixed(2)} Buy
                              </span>
                            ) : (
                              <span className="border border-amber-400 bg-amber-50 text-amber-900 px-1.5 py-0.5 text-[10px] font-bold">
                                Elite
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Pre-Market Daily Newsletter Lead Funnel */}
                <div className="bg-slate-900 text-white p-5 space-y-3 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Free Daily Pre-Market Dispatch
                  </div>
                  <h2 className="text-base font-bold leading-snug">
                    Get the 6:30 AM Wall Street Catalyst &amp; Quant Sheet
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Top overnight upgrades, APITube sentiment surges, and S&amp;P
                    heatmap movers in a 3-minute read before the bell.
                  </p>

                  <form onSubmit={handleSubscribe} className="space-y-2">
                    <label htmlFor="rail-email-input" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="rail-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your work or trading email..."
                      className="w-full bg-white text-slate-900 px-3 py-2 text-xs placeholder-slate-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingEmail}
                      className="w-full bg-blue-600 hover:bg-blue-500 py-2 text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                    >
                      {submittingEmail
                        ? "Joining..."
                        : "Join 14,200+ Daily Readers"}
                    </button>
                  </form>

                  {subStatus && (
                    <p
                      className={`text-xs ${
                        subStatus.ok ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {subStatus.msg}
                    </p>
                  )}
                </div>

                {/* 4. Featured Broker Affiliate Card (CPA Monetization) */}
                <div className="bg-white border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <span>Featured Trading Partner</span>
                    <button
                      onClick={() => setActiveView("brokers")}
                      className="text-blue-700 hover:underline cursor-pointer"
                    >
                      Compare All 4 →
                    </button>
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    TradingView Plus — 30-Day Trial + $15 Credit
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Chart multi-timeframe volume profiles, custom alerts, and
                    direct brokerage execution alongside FinScope news catalysts.
                  </p>
                  <a
                    href={buildAffiliateHref("tradingview", "sidebar_card")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full border border-slate-900 bg-slate-900 hover:bg-blue-700 hover:border-blue-700 text-white text-center py-2 text-xs font-bold transition"
                  >
                    Claim 30-Day Free Trial →
                  </a>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      {/* Portal Footer */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 py-8 px-3 sm:px-6 mt-10">
        <div className="mx-auto max-w-[1400px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-black text-white text-sm">
              FinScope Markets
            </span>{" "}
            · Real-Time News Wire, Heatmaps, Quant Ratings &amp; Broker
            Comparisons. Powered by APITube News API.
          </div>
          <div className="text-[11px] text-slate-500">
            Advertiser Disclosure: Partner brokerage links may earn referral
            compensation at zero cost to you. Market data for research only.
          </div>
        </div>
      </footer>

      {/* On-Site Story Intelligence Reader Drawer */}
      <StoryReaderDrawer
        article={selectedArticle}
        stocks={stocks}
        planTier={planTier}
        partnerUrl={primaryBrokerUrl}
        onClose={() => setSelectedArticle(null)}
        onSelectTicker={handleFilterWireByTicker}
        onOpenPaywall={openPaywall}
      />

      {/* Owner API & Affiliate Control Center */}
      <ApiVaultModal
        open={vaultOpen}
        onClose={() => setVaultOpen(false)}
        hasApiKey={hasApiKey}
        keySource={keySource}
        curlPreview={
          feed?.curlPreview ||
          `curl -G "https://api.apitube.io/v1/news/everything" \\\n  -d "api_key=YOUR_API_KEY" \\\n  -d "per_page=5"`
        }
        cacheStatus={feed?.cacheStatus || "PUBLIC_LIVE"}
        partnerLinks={partnerLinks}
        onSavePartnerLinks={handleSavePartnerLinks}
        onKeyUpdated={() => {
          refreshConfig();
          loadFeed();
        }}
      />

      {/* FinScope Elite Paywall Modal */}
      <PaywallModal
        currentPlan={planTier}
        onSelectPlan={handleSelectPlan}
        onLeadCaptured={refreshConfig}
        paywallReason={paywallReason}
        modalOpen={paywallOpen}
        onCloseModal={() => setPaywallOpen(false)}
      />
    </div>
  );
}
