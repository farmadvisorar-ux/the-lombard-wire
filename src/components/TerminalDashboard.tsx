"use client";

import React, { useCallback, useEffect, useState } from "react";
import { fetchTerminalIntelligence } from "@/lib/apitube";
import {
  FeedApiResponse,
  NormalizedArticle,
  PlanTier,
} from "@/lib/types";

const IS_STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_HOST === "1";
import { ApiVaultModal } from "./ApiVaultModal";
import {
  PaywallModal,
  PricingAndProfitabilitySection,
} from "./PricingModalAndSection";

const TAPE_TICKERS = [
  { symbol: "NVDA", name: "NVIDIA", score: "+0.86", up: true },
  { symbol: "LLY", name: "Eli Lilly", score: "+0.91", up: true },
  { symbol: "BTC", name: "Bitcoin", score: "+0.79", up: true },
  { symbol: "TSLA", name: "Tesla", score: "-0.76", up: false },
  { symbol: "PANW", name: "Palo Alto", score: "+0.74", up: true },
  { symbol: "RATES", name: "Federal Reserve", score: "-0.58", up: false },
  { symbol: "ORCL", name: "Oracle", score: "+0.69", up: true },
  { symbol: "AAPL", name: "Apple", score: "-0.44", up: false },
];

const DESK_SECTIONS = [
  { id: "all", label: "All Dispatches" },
  { id: "ai_semi", label: "Semiconductors & Compute" },
  { id: "megacap", label: "Large-Cap Tech" },
  { id: "macro_rates", label: "Rates & Economy" },
  { id: "ma_deals", label: "Deals & Filings" },
  { id: "crypto", label: "Digital Assets" },
  { id: "biotech_energy", label: "Health & Power" },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatToneLabel(score: number): {
  text: string;
  className: string;
} {
  const num = score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2);
  if (score >= 0.2) {
    return {
      text: `Tone ${num} Positive`,
      className: "text-ledger-up",
    };
  }
  if (score <= -0.2) {
    return {
      text: `Tone ${num} Negative`,
      className: "text-ledger-down",
    };
  }
  return {
    text: `Tone ${num} Neutral`,
    className: "text-ink-muted",
  };
}

export function TerminalDashboard() {
  const [sector, setSector] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [polarityFilter, setPolarityFilter] = useState<
    "all" | "positive" | "negative"
  >("all");
  const [tier1Only, setTier1Only] = useState<boolean>(false);
  const [planTier, setPlanTier] = useState<PlanTier>("free");

  const [watchlist, setWatchlist] = useState<string[]>(["NVDA", "TSLA"]);
  const [newTicker, setNewTicker] = useState<string>("");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const [feed, setFeed] = useState<FeedApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hasApiKey, setHasApiKey] = useState<boolean>(false);
  const [keySource, setKeySource] = useState<"env" | "session" | "none">(
    "none"
  );
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);
  const [paywallOpen, setPaywallOpen] = useState<boolean>(false);
  const [paywallReason, setPaywallReason] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [email, setEmail] = useState<string>("");
  const [subStatus, setSubStatus] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [submittingEmail, setSubmittingEmail] = useState<boolean>(false);

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const refreshConfig = useCallback(async () => {
    if (IS_STATIC_HOST) {
      const savedKey = localStorage.getItem("lombard_apitube_key")?.trim();
      const valid = Boolean(savedKey && savedKey !== "YOUR_API_KEY");
      setHasApiKey(valid);
      setKeySource(valid ? "session" : "none");
      const savedPlan = localStorage.getItem("lombard_plan") as PlanTier | null;
      if (savedPlan === "pro" || savedPlan === "desk") {
        setPlanTier(savedPlan);
      }
      return;
    }
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const data = await res.json();
        setHasApiKey(Boolean(data.hasApiKey));
        setKeySource(data.keySource || "none");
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
        setBannerNotice(
          "Switched to Reader edition (5-dispatch preview with subscriber gate)."
        );
      } else {
        setBannerNotice(
          `Activated ${
            targetPlan === "desk" ? "Trading Desk ($99/mo)" : "Professional ($29/mo)"
          } edition preview (${billing} schedule).`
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
      setBannerNotice(
        "Switched to Reader edition (5-dispatch preview with subscriber gate)."
      );
    } else {
      setBannerNotice(
        data.message ||
          `Active edition: ${
            targetPlan === "desk" ? "Trading Desk" : "Professional"
          }.`
      );
    }
  };

  const handleAddWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTicker.trim().toUpperCase().replace(/^\$/, "");
    if (!clean) return;
    if (watchlist.includes(clean)) {
      setNewTicker("");
      return;
    }
    if (planTier === "free" && watchlist.length >= 2) {
      openPaywall(
        "Reader accounts include two saved watchlist tickers. Subscribe to Professional for unlimited company tracking."
      );
      return;
    }
    setWatchlist((prev) => [...prev, clean]);
    setNewTicker("");
  };

  const handleToggleTier1 = () => {
    if (planTier === "free") {
      openPaywall(
        "Filtering dispatches exclusively to major global publications (PageRank 8.0+) requires a Professional subscription."
      );
      return;
    }
    setTier1Only((prev) => !prev);
  };

  const handleExportCsv = () => {
    if (planTier === "free") {
      openPaywall(
        "CSV ledger downloads are included with Professional ($29/mo) and Trading Desk subscriptions."
      );
      return;
    }
    if (!feed?.articles.length) return;
    const headers = [
      "published_at",
      "tone_polarity",
      "tone_score",
      "topic",
      "publication",
      "pagerank",
      "companies",
      "headline",
      "url",
    ];
    const rows = feed.articles.map((a) => [
      a.publishedAt,
      a.sentiment.polarity,
      a.sentiment.score,
      a.catalystType,
      `"${a.source.name.replace(/"/g, '""')}"`,
      a.source.oprScore,
      `"${a.entities.map((e) => e.ticker || e.name).join("; ")}"`,
      `"${a.title.replace(/"/g, '""')}"`,
      a.url,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `lombard-wire-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEmail(true);
    setSubStatus(null);
    if (IS_STATIC_HOST) {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setSubStatus({ ok: false, msg: "Enter a valid work email address." });
        setSubmittingEmail(false);
        return;
      }
      const existing = JSON.parse(
        localStorage.getItem("lombard_subscribers") || "[]"
      );
      if (!existing.includes(cleanEmail)) {
        existing.push(cleanEmail);
        localStorage.setItem("lombard_subscribers", JSON.stringify(existing));
      }
      setEmail("");
      setSubStatus({
        ok: true,
        msg: "Registered for the 6:30 a.m. ET Opening Bell Briefing.",
      });
      setSubmittingEmail(false);
      return;
    }
    try {
      const activeSection =
        DESK_SECTIONS.find((d) => d.id === sector)?.label || "All Dispatches";
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, focus: activeSection }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubStatus({
          ok: false,
          msg: data.error || "Enter a valid email address.",
        });
      } else {
        setEmail("");
        setSubStatus({ ok: true, msg: data.message });
      }
    } catch {
      setSubStatus({ ok: false, msg: "Connection error. Please try again." });
    } finally {
      setSubmittingEmail(false);
    }
  };

  const toggleSaveArticle = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const metrics = feed?.metrics;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Top Market Tone Tape */}
      <div className="border-b border-paper-rule bg-paper-warm px-4 sm:px-8 py-1.5 overflow-x-auto">
        <div className="mx-auto max-w-[1320px] flex items-center justify-between gap-6 min-w-max text-[11px] font-mono tabular-nums">
          <span className="uppercase tracking-[0.12em] font-sans font-semibold text-ink-muted">
            Desk Tone Index
          </span>
          <div className="flex items-center divide-x divide-paper-rule">
            {TAPE_TICKERS.map((item) => {
              const active =
                searchInput.toUpperCase() === item.symbol ||
                searchInput.toUpperCase() === item.name.toUpperCase();
              return (
                <button
                  key={item.symbol}
                  onClick={() => {
                    if (active) {
                      setSearchInput("");
                    } else {
                      setSector("all");
                      setSearchInput(item.name);
                    }
                  }}
                  className={`px-3 py-0.5 transition cursor-pointer ${
                    active
                      ? "bg-ink text-paper-light"
                      : "hover:bg-paper-light text-ink"
                  }`}
                >
                  <span className="font-semibold">{item.symbol}</span>{" "}
                  <span
                    className={
                      active
                        ? "text-paper-light"
                        : item.up
                        ? "text-ledger-up"
                        : "text-ledger-down"
                    }
                  >
                    {item.score}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Classic Broadsheet Masthead */}
      <header className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 pt-6 pb-4">
        <div className="grid grid-cols-1 md:grid-cols-12 items-end gap-4 pb-5 border-b-2 border-ink">
          {/* Left Dateline & Wire Status */}
          <div className="md:col-span-4 space-y-1 text-xs text-ink-muted">
            <div className="uppercase tracking-[0.1em] font-semibold text-ink text-[11px]">
              New York · London · Tokyo
            </div>
            <div>{todayFormatted}</div>
            <div className="pt-0.5">
              <button
                onClick={() => setVaultOpen(true)}
                className="font-mono text-[11px] text-claret underline hover:no-underline cursor-pointer"
              >
                {feed?.mode === "live"
                  ? "Wire: Live APITube Stream"
                  : "Wire: Sample Edition (Connect API Key)"}
              </button>
            </div>
          </div>

          {/* Center Editorial Flag */}
          <div className="md:col-span-4 text-left md:text-center">
            <h1 className="font-serif text-4xl sm:text-[44px] leading-none font-bold tracking-tight text-ink">
              The Lombard Wire
            </h1>
            <p className="font-serif italic text-sm text-ink-body mt-1.5">
              Global Market Dispatches, Corporate Filings &amp; Desk Ledger
            </p>
          </div>

          {/* Right Subscription & Export Actions */}
          <div className="md:col-span-4 flex items-center md:justify-end gap-3 flex-wrap">
            <button
              onClick={handleExportCsv}
              className="border border-paper-rule bg-paper-light px-3 py-2 text-xs font-medium text-ink hover:border-ink transition cursor-pointer"
            >
              Export CSV{planTier === "free" ? " (Pro)" : ""}
            </button>

            <a
              href="#pricing"
              className="text-xs font-medium text-ink-body hover:text-ink underline underline-offset-4 px-1"
            >
              Rates
            </a>

            {planTier === "free" ? (
              <button
                onClick={() =>
                  openPaywall(
                    "Subscribe to Professional ($29/mo) for 25-story wire sweeps, major-press filters, and CSV downloads."
                  )
                }
                className="bg-claret px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-claret-dark transition cursor-pointer"
              >
                Subscribe · $29/mo
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 border border-ink bg-paper-light px-3 py-1.5 text-xs">
                <span className="font-semibold uppercase tracking-wider text-claret">
                  {planTier === "desk" ? "Desk Edition" : "Professional"}
                </span>
                <button
                  onClick={() => handleSelectPlan("free", "monthly")}
                  className="text-[11px] text-ink-muted underline hover:text-ink cursor-pointer"
                >
                  Reader view
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Double-Ruled Section Navigation */}
        <nav
          aria-label="Editorial desks"
          className="flex items-center justify-between gap-4 border-b border-ink py-2.5 overflow-x-auto"
        >
          <div className="flex items-center gap-5 min-w-max">
            {DESK_SECTIONS.map((d) => {
              const active = sector === d.id && !searchInput;
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    setSearchInput("");
                    setSector(d.id);
                  }}
                  className={`text-xs tracking-wide transition cursor-pointer pb-0.5 ${
                    active
                      ? "font-bold text-claret border-b-2 border-claret"
                      : "font-medium text-ink-body hover:text-ink"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => loadFeed()}
            disabled={loading}
            className="text-[11px] font-mono text-ink-muted hover:text-ink shrink-0 cursor-pointer"
          >
            {loading ? "Updating..." : "Refresh Wire"}
          </button>
        </nav>
      </header>

      {/* Notice Banners */}
      {bannerNotice && (
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 mb-4">
          <div className="flex items-center justify-between gap-3 border border-ink bg-paper-light px-4 py-2.5 text-xs text-ink">
            <span>{bannerNotice}</span>
            <button
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notice"
              className="font-mono text-ink-muted hover:text-ink cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {feed?.upstreamWarning && (
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-8 mb-4">
          <div className="border border-claret/40 bg-claret-tint px-4 py-2.5 text-xs text-claret">
            {feed.upstreamWarning}
          </div>
        </div>
      )}

      {/* Main Broadsheet 2-Column Layout (8-Col Wire + Hairline Rule + 4-Col Market Diary) */}
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 sm:px-8 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* MAIN WIRE COLUMN (8 COLS) */}
          <section className="lg:col-span-8">
            {/* Search & Editorial Filter Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-paper-rule">
              <div className="relative flex-1">
                <label htmlFor="wire-search" className="sr-only">
                  Search companies, tickers, or wire topics
                </label>
                <input
                  id="wire-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search company, ticker, or keyword (e.g. NVIDIA, Federal Reserve, M&A)..."
                  className="w-full border border-paper-rule bg-paper-light px-3.5 py-2 text-xs text-ink placeholder-ink-muted focus:border-ink focus:outline-none"
                />
                {searchInput && (
                  <button
                    onClick={() => setSearchInput("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div
                  role="group"
                  aria-label="Filter by tone"
                  className="inline-flex border border-paper-rule bg-paper-light"
                >
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "positive", label: "Positive" },
                      { id: "negative", label: "Negative" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setPolarityFilter(tab.id)}
                      className={`px-2.5 py-1.5 text-xs cursor-pointer ${
                        polarityFilter === tab.id
                          ? "bg-ink text-paper-light font-medium"
                          : "text-ink-body hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleToggleTier1}
                  className={`border px-3 py-1.5 text-xs transition cursor-pointer ${
                    tier1Only && planTier !== "free"
                      ? "border-ink bg-ink text-paper-light font-medium"
                      : "border-paper-rule bg-paper-light text-ink-body hover:border-ink"
                  }`}
                >
                  Major Press Only{planTier === "free" ? " (Pro)" : ""}
                </button>
              </div>
            </div>

            {/* Dispatch Count Line */}
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.1em] text-ink-muted mb-5">
              <span>
                {DESK_SECTIONS.find((s) => s.id === sector)?.label || "Wire"} ·{" "}
                {feed?.articles.length ?? 0} Dispatches Shown
                {planTier === "free" ? " (Reader Limit: 5)" : ""}
              </span>
              <span className="font-mono normal-case tracking-normal">
                per_page={feed?.requestedPerPage ?? 5}
              </span>
            </div>

            {/* Dispatches List */}
            {loading && !feed ? (
              <div className="space-y-6 py-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-36 border-b border-paper-rule bg-paper-warm/50 animate-pulse"
                  />
                ))}
              </div>
            ) : feed && feed.articles.length === 0 ? (
              <div className="border border-paper-rule bg-paper-light p-8 text-center space-y-3">
                <h2 className="font-serif text-xl text-ink">
                  No dispatches matched your filter
                </h2>
                <p className="text-xs text-ink-body">
                  Clear the active search term or switch back to All Dispatches.
                </p>
                <button
                  onClick={() => {
                    setSearchInput("");
                    setPolarityFilter("all");
                    setSector("all");
                  }}
                  className="border border-ink bg-ink px-4 py-2 text-xs font-semibold text-paper-light cursor-pointer"
                >
                  Reset Wire Filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-paper-rule">
                {feed?.articles.map(
                  (article: NormalizedArticle, index: number) => {
                    const isLead = index === 0;
                    const noteUnlocked = planTier !== "free" || index === 0;
                    const tone = formatToneLabel(article.sentiment.score);
                    const isSaved = savedIds.has(article.id);

                    return (
                      <article
                        key={article.id}
                        className={isLead ? "pb-7" : "py-6"}
                      >
                        {/* Kicker & Dateline */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold uppercase tracking-[0.1em] text-claret">
                              {article.catalystType}
                            </span>
                            <span className="text-ink-faint">·</span>
                            <span className="font-medium text-ink-body">
                              {article.source.name}
                            </span>
                            <span className="font-mono text-ink-muted">
                              (OPR {article.source.oprScore})
                            </span>
                            <span className="text-ink-faint">·</span>
                            <span className="font-mono text-ink-muted">
                              {formatRelativeTime(article.publishedAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 font-mono tabular-nums">
                            <span className={`font-medium ${tone.className}`}>
                              {tone.text}
                            </span>
                            <button
                              onClick={() => toggleSaveArticle(article.id)}
                              className="text-ink-muted hover:text-ink underline cursor-pointer"
                            >
                              {isSaved ? "Saved" : "Save"}
                            </button>
                          </div>
                        </div>

                        {/* Serif Headline */}
                        <h2
                          className={`font-serif font-semibold text-ink leading-snug hover:text-claret transition ${
                            isLead
                              ? "text-2xl sm:text-[30px] leading-[1.2]"
                              : "text-xl sm:text-[22px]"
                          }`}
                        >
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {article.title}
                          </a>
                        </h2>

                        {/* Excerpt */}
                        <p className="mt-2.5 text-sm text-ink-body leading-relaxed">
                          {article.snippet}
                        </p>

                        {/* Referenced Companies Line */}
                        {article.entities.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="text-ink-muted">Referenced:</span>
                            {article.entities.map((ent) => (
                              <button
                                key={`${article.id}_${ent.name}`}
                                onClick={() => setSearchInput(ent.name)}
                                className="font-mono text-ink hover:text-claret underline decoration-paper-rule hover:decoration-claret underline-offset-2 cursor-pointer"
                              >
                                {ent.ticker
                                  ? `${ent.name} (${ent.ticker})`
                                  : ent.name}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Editorial Desk Note */}
                        <div className="mt-4 border-l-2 border-claret pl-3.5 py-0.5">
                          {noteUnlocked ? (
                            <p className="font-serif italic text-sm text-ink-body leading-relaxed">
                              <strong className="not-italic font-sans text-[11px] uppercase tracking-[0.08em] text-claret mr-2">
                                Desk Note:
                              </strong>
                              {article.alphaTakeaway}
                            </p>
                          ) : (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-ink-muted italic font-serif">
                                Desk Note reserved for Professional subscribers.
                              </span>
                              <button
                                onClick={() =>
                                  openPaywall(
                                    "Unlock Analyst Desk Notes across every wire story with a Professional subscription."
                                  )
                                }
                                className="text-xs font-semibold text-claret underline hover:no-underline cursor-pointer"
                              >
                                Read Desk Note →
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  }
                )}
              </div>
            )}

            {/* Classic Broadsheet Subscriber Gate Below Story #5 */}
            {planTier === "free" && feed && (
              <div className="mt-6 border-t-2 border-b border-ink bg-paper-light p-6 sm:p-8 space-y-5">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-claret">
                    Subscriber Dispatches ·{" "}
                    <code className="font-mono">per_page=5</code> Reader Limit
                    Reached
                  </p>
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    Continue reading today&apos;s wire
                  </h3>
                  <p className="text-xs text-ink-body max-w-xl leading-relaxed">
                    {feed.lockedPreviewCount + 17} additional dispatches are on
                    the desk wire in this window. Professional subscribers
                    receive 25-story live sweeps, major-publication filters, and
                    CSV ledger exports.
                  </p>
                </div>

                {/* Held Subscriber Wire Rows */}
                <div className="border-t border-paper-rule divide-y divide-paper-rule">
                  {feed.lockedTeasers.map((t) => {
                    const tone = formatToneLabel(t.sentimentScore);
                    return (
                      <div
                        key={t.id}
                        onClick={() =>
                          openPaywall(
                            "Subscribe to Professional ($29/mo) to read held subscriber dispatches."
                          )
                        }
                        className="py-2.5 flex items-center justify-between gap-4 text-xs cursor-pointer hover:bg-paper transition px-1"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-semibold uppercase tracking-wider text-[10px] text-claret shrink-0">
                            {t.catalystType}
                          </span>
                          <span className="font-mono text-ink font-medium shrink-0">
                            [{t.entityHint}]
                          </span>
                          <span className="text-ink-muted truncate font-serif italic">
                            Subscriber dispatch held — click to open edition
                            options
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono text-[11px] tabular-nums">
                          <span className={tone.className}>{tone.text}</span>
                          <span className="text-ink-muted">{t.publishedAgo}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() =>
                      openPaywall(
                        "Start a Professional subscription ($29/mo) to open full 25-dispatch sweeps."
                      )
                    }
                    className="bg-claret px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-claret-dark transition cursor-pointer"
                  >
                    Subscribe to Professional · $29/mo
                  </button>
                  <a
                    href="#pricing"
                    className="text-xs font-medium text-ink-body underline hover:text-ink"
                  >
                    Compare editions &amp; desk licensing
                  </a>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT SIDEBAR LEDGER (4 COLS WITH LEFT HAIRLINE DIVIDER) */}
          <aside className="lg:col-span-4 lg:border-l lg:border-paper-rule lg:pl-8 space-y-8">
            {/* 1. Market Tone Diary */}
            <section aria-labelledby="market-diary-heading" className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
                <h2
                  id="market-diary-heading"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-ink"
                >
                  Market Tone Diary
                </h2>
                <span className="font-serif italic text-xs text-ink-muted">
                  {metrics?.regimeLabel || "Balanced"}
                </span>
              </div>

              <table className="w-full text-xs font-mono tabular-nums">
                <tbody className="divide-y divide-paper-rule">
                  <tr>
                    <td className="py-2 font-sans text-ink-body">
                      Net Wire Tone (-1 to +1)
                    </td>
                    <td
                      className={`py-2 text-right font-semibold ${
                        (metrics?.netSentiment ?? 0) >= 0.15
                          ? "text-ledger-up"
                          : (metrics?.netSentiment ?? 0) <= -0.15
                          ? "text-ledger-down"
                          : "text-ink"
                      }`}
                    >
                      {(metrics?.netSentiment ?? 0) > 0
                        ? `+${metrics?.netSentiment.toFixed(2)}`
                        : (metrics?.netSentiment ?? 0).toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-ink-body">
                      Positive Dispatches
                    </td>
                    <td className="py-2 text-right text-ledger-up">
                      {metrics?.bullishPct ?? 0}%
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-ink-body">
                      Neutral Dispatches
                    </td>
                    <td className="py-2 text-right text-ink-muted">
                      {metrics?.neutralPct ?? 0}%
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-ink-body">
                      Negative Dispatches
                    </td>
                    <td className="py-2 text-right text-ledger-down">
                      {metrics?.bearishPct ?? 0}%
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-ink-body">
                      Major Publications (OPR 8+)
                    </td>
                    <td className="py-2 text-right text-ink">
                      {metrics?.tier1RatioPct ?? 0}%
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Restrained 4px Ink Proportion Bar */}
              <div className="h-1.5 w-full bg-paper-warm flex">
                <div
                  style={{ width: `${metrics?.bullishPct ?? 50}%` }}
                  className="bg-ledger-up"
                />
                <div
                  style={{ width: `${metrics?.neutralPct ?? 20}%` }}
                  className="bg-ink-faint"
                />
                <div
                  style={{ width: `${metrics?.bearishPct ?? 30}%` }}
                  className="bg-ledger-down"
                />
              </div>
            </section>

            {/* 2. Most Cited Companies Table */}
            <section aria-labelledby="most-cited-heading" className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
                <h2
                  id="most-cited-heading"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-ink"
                >
                  Most Cited Companies
                </h2>
                <span className="text-[11px] text-ink-muted">Active Window</span>
              </div>

              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-paper-rule text-[10px] uppercase tracking-wider text-ink-muted text-left">
                    <th className="pb-1.5 font-semibold">Entity</th>
                    <th className="pb-1.5 font-semibold text-right">Cites</th>
                    <th className="pb-1.5 font-semibold text-right">Tone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-rule">
                  {(metrics?.topEntities || []).map((ent) => (
                    <tr key={ent.name} className="hover:bg-paper-light">
                      <td className="py-2">
                        <button
                          onClick={() => setSearchInput(ent.name)}
                          className="text-left font-medium text-ink hover:text-claret cursor-pointer"
                        >
                          {ent.name}
                          {ent.ticker && (
                            <span className="ml-1.5 font-mono text-[11px] text-ink-muted">
                              {ent.ticker}
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-2 text-right font-mono text-ink-muted tabular-nums">
                        {ent.mentions}
                      </td>
                      <td
                        className={`py-2 text-right font-mono font-medium tabular-nums ${
                          ent.avgSentiment >= 0.15
                            ? "text-ledger-up"
                            : ent.avgSentiment <= -0.15
                            ? "text-ledger-down"
                            : "text-ink-muted"
                        }`}
                      >
                        {ent.avgSentiment > 0
                          ? `+${ent.avgSentiment.toFixed(2)}`
                          : ent.avgSentiment.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* 3. Personal Watchlist */}
            <section aria-labelledby="watchlist-heading" className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
                <h2
                  id="watchlist-heading"
                  className="text-xs font-bold uppercase tracking-[0.12em] text-ink"
                >
                  Tracked Tickers
                </h2>
                <span className="font-mono text-[11px] text-ink-muted">
                  {planTier === "free"
                    ? `${watchlist.length}/2 Reader`
                    : `${watchlist.length} Saved`}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {watchlist.map((sym) => {
                  const isSelected =
                    searchInput.toUpperCase() === sym.toUpperCase();
                  return (
                    <div
                      key={sym}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-mono ${
                        isSelected
                          ? "border-ink bg-ink text-paper-light"
                          : "border-paper-rule bg-paper-light text-ink"
                      }`}
                    >
                      <button
                        onClick={() => setSearchInput(isSelected ? "" : sym)}
                        className="font-medium cursor-pointer"
                      >
                        {sym}
                      </button>
                      <button
                        onClick={() =>
                          setWatchlist((prev) =>
                            prev.filter((item) => item !== sym)
                          )
                        }
                        aria-label={`Remove ${sym} from tracked tickers`}
                        className={`cursor-pointer ${
                          isSelected
                            ? "text-paper-light/70 hover:text-white"
                            : "text-ink-muted hover:text-ledger-down"
                        }`}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddWatchlist} className="flex gap-2">
                <label htmlFor="add-ticker-input" className="sr-only">
                  Add ticker symbol
                </label>
                <input
                  id="add-ticker-input"
                  type="text"
                  value={newTicker}
                  onChange={(e) => setNewTicker(e.target.value)}
                  placeholder={
                    planTier === "free" && watchlist.length >= 2
                      ? "Upgrade for 3+ symbols"
                      : "Add symbol (e.g. MSFT)"
                  }
                  className="flex-1 border border-paper-rule bg-paper-light px-2.5 py-1.5 text-xs text-ink placeholder-ink-muted focus:border-ink focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  className="border border-ink bg-paper-light px-3 py-1.5 text-xs font-semibold text-ink hover:bg-ink hover:text-paper-light transition cursor-pointer"
                >
                  Add
                </button>
              </form>
            </section>

            {/* 4. Opening Bell Dispatch (Newsletter Lead Funnel) */}
            <section
              aria-labelledby="briefing-heading"
              className="border border-ink bg-paper-light p-5 space-y-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-claret">
                Daily Morning Note
              </p>
              <h2
                id="briefing-heading"
                className="font-serif text-xl font-semibold text-ink leading-snug"
              >
                The 6:30 a.m. Opening Bell Briefing
              </h2>
              <p className="text-xs text-ink-body leading-relaxed">
                Overnight corporate filings, European session movers, and tone
                shifts sent before New York trading opens. Read by 4,820+
                analysts and portfolio managers.
              </p>

              <form onSubmit={handleSubscribe} className="space-y-2 pt-1">
                <label htmlFor="briefing-email" className="sr-only">
                  Work email address
                </label>
                <input
                  id="briefing-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@firm.com"
                  className="w-full border border-ink/35 bg-white px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ink focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingEmail}
                  className="w-full bg-ink py-2.5 text-xs font-semibold uppercase tracking-wider text-paper-light hover:bg-claret disabled:opacity-50 transition cursor-pointer"
                >
                  {submittingEmail ? "Registering..." : "Receive Morning Note"}
                </button>
              </form>

              {subStatus && (
                <p
                  className={`text-xs ${
                    subStatus.ok ? "text-ledger-up" : "text-ledger-down"
                  }`}
                >
                  {subStatus.msg}
                </p>
              )}
            </section>

            {/* 5. Underwriter Placement (Tasteful Editorial Sponsorship) */}
            <section
              aria-label="Issue underwriter"
              className="border-y border-paper-rule py-4 space-y-1.5"
            >
              <p className="text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                Underwritten By
              </p>
              <p className="font-serif text-base font-semibold text-ink">
                PrimeQuant Execution Services
              </p>
              <p className="text-xs text-ink-body leading-relaxed">
                Direct-market equity and options routing across 140 global
                venues with FIX execution reporting for institutional desks.
              </p>
              <a
                href="#pricing"
                className="inline-block pt-1 text-xs font-medium text-claret underline hover:no-underline"
              >
                Inquire about desk sponsorship →
              </a>
            </section>

            {/* 6. APITube Feed Technical Line */}
            <div className="text-[11px] text-ink-muted space-y-1">
              <div>
                Wire powered by{" "}
                <code className="font-mono text-ink">
                  api.apitube.io/v1/news/everything
                </code>{" "}
                (Cache: {feed?.cacheStatus || "DEMO"}).
              </div>
              <button
                onClick={() => setVaultOpen(true)}
                className="text-ink underline hover:text-claret cursor-pointer"
              >
                Configure API key &amp; view cURL request
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Rate Card & Publisher Operating Ledger */}
      <PricingAndProfitabilitySection
        currentPlan={planTier}
        onSelectPlan={handleSelectPlan}
      />

      {/* Broadsheet Colophon Footer */}
      <footer className="border-t border-ink bg-paper-warm py-8 px-4 sm:px-8 mt-8">
        <div className="mx-auto max-w-[1320px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <div>
            <span className="font-serif font-bold text-ink text-sm">
              The Lombard Wire
            </span>{" "}
            · Published with real-time dispatches from APITube News API.
          </div>
          <div>
            Market tone figures are for informational research only and do not
            constitute investment advice.
          </div>
        </div>
      </footer>

      <ApiVaultModal
        open={vaultOpen}
        onClose={() => setVaultOpen(false)}
        hasApiKey={hasApiKey}
        keySource={keySource}
        curlPreview={
          feed?.curlPreview ||
          `curl -G "https://api.apitube.io/v1/news/everything" \\\n  -d "api_key=YOUR_API_KEY" \\\n  -d "per_page=5"`
        }
        cacheStatus={feed?.cacheStatus || "DEMO"}
        onKeyUpdated={() => {
          refreshConfig();
          loadFeed();
        }}
      />

      <PaywallModal
        currentPlan={planTier}
        onSelectPlan={handleSelectPlan}
        paywallReason={paywallReason}
        modalOpen={paywallOpen}
        onCloseModal={() => setPaywallOpen(false)}
      />
    </div>
  );
}
