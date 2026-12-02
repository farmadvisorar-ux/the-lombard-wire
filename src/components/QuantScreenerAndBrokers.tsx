"use client";

import React, { useMemo, useState } from "react";
import { BROKER_PARTNERS } from "@/lib/marketData";
import { NormalizedArticle, PlanTier, StockUniverseItem } from "@/lib/types";
import { Sparkline } from "./Sparkline";

/* ==================== 1. QUANT SCREENER VIEW ==================== */

interface QuantScreenerProps {
  stocks: StockUniverseItem[];
  planTier: PlanTier;
  partnerUrl: string;
  onFilterWireByTicker: (ticker: string) => void;
  onOpenPaywall: (reason: string) => void;
}

export function QuantScreenerView({
  stocks,
  planTier,
  partnerUrl,
  onFilterWireByTicker,
  onOpenPaywall,
}: QuantScreenerProps) {
  const [sectorFilter, setSectorFilter] = useState<string>("All");
  const [ratingFilter, setRatingFilter] = useState<string>("All");
  const [query, setQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<
    "quantScore" | "changePct" | "newsCount24h" | "sentimentScore"
  >("quantScore");

  const sectors = ["All", ...Array.from(new Set(stocks.map((s) => s.sector)))];

  const filtered = useMemo(() => {
    return stocks
      .filter((s) => {
        if (sectorFilter !== "All" && s.sector !== sectorFilter) return false;
        if (ratingFilter === "Strong Buy" && s.quantLabel !== "Strong Buy")
          return false;
        if (ratingFilter === "Buy+" && !["Strong Buy", "Buy"].includes(s.quantLabel))
          return false;
        if (
          query.trim() &&
          !`${s.ticker} ${s.name}`.toLowerCase().includes(query.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b[sortBy] - a[sortBy]);
  }, [stocks, sectorFilter, ratingFilter, query, sortBy]);

  const exportScreenerCsv = () => {
    if (planTier === "free") {
      onOpenPaywall(
        "Exporting full Quant Screener CSV tables requires FinScope Elite ($29/mo)."
      );
      return;
    }
    const headers = [
      "ticker",
      "company",
      "sector",
      "price",
      "change_1d_pct",
      "news_24h",
      "net_sentiment",
      "quant_score",
      "quant_rating",
    ];
    const rows = filtered.map((s) => [
      s.ticker,
      `"${s.name}"`,
      `"${s.sector}"`,
      s.price,
      s.changePct,
      s.newsCount24h,
      s.sentimentScore,
      s.quantScore,
      s.quantLabel,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `finscope-quant-screener-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div className="space-y-4">
      {/* Screener Filter Bar */}
      <div className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label htmlFor="screener-search" className="sr-only">
              Filter by ticker or company
            </label>
            <input
              id="screener-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ticker (e.g. NVDA, LLY)..."
              className="border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:outline-none w-48"
            />
          </div>

          <div>
            <label htmlFor="screener-sector" className="sr-only">
              Sector filter
            </label>
            <select
              id="screener-sector"
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  Sector: {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="screener-rating" className="sr-only">
              Quant Rating filter
            </label>
            <select
              id="screener-rating"
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="All">Rating: All Signals</option>
              <option value="Strong Buy">Quant: Strong Buy Only</option>
              <option value="Buy+">Quant: Buy &amp; Strong Buy</option>
            </select>
          </div>

          <div>
            <label htmlFor="screener-sort" className="sr-only">
              Sort screener by
            </label>
            <select
              id="screener-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "quantScore"
                    | "changePct"
                    | "newsCount24h"
                    | "sentimentScore"
                )
              }
              className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="quantScore">Sort: Quant Score</option>
              <option value="sentimentScore">Sort: News Sentiment</option>
              <option value="newsCount24h">Sort: 24h News Volume</option>
              <option value="changePct">Sort: 1D Price %</option>
            </select>
          </div>
        </div>

        <button
          onClick={exportScreenerCsv}
          className="border border-slate-300 hover:border-slate-900 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
        >
          Export Screener CSV {planTier === "free" ? "(Elite)" : ""}
        </button>
      </div>

      {/* Dense Seeking Alpha / Finviz Quant Table */}
      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-900 text-slate-100 text-left uppercase tracking-wider text-[10px]">
              <th className="py-2.5 px-3 font-bold">Ticker</th>
              <th className="py-2.5 px-3 font-bold">Company</th>
              <th className="py-2.5 px-3 font-bold">Sector</th>
              <th className="py-2.5 px-3 font-bold text-right">Price</th>
              <th className="py-2.5 px-3 font-bold text-right">1D %</th>
              <th className="py-2.5 px-3 font-bold text-center">7D Trend</th>
              <th className="py-2.5 px-3 font-bold text-right">24h News</th>
              <th className="py-2.5 px-3 font-bold text-right">Sentiment</th>
              <th className="py-2.5 px-3 font-bold text-center">Quant Rating</th>
              <th className="py-2.5 px-3 font-bold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
            {filtered.map((st, idx) => {
              const quantUnlocked = planTier !== "free" || idx < 6;
              return (
                <tr key={st.ticker} className="hover:bg-blue-50/40 transition">
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => onFilterWireByTicker(st.ticker)}
                      className="font-bold text-blue-700 hover:underline cursor-pointer"
                    >
                      {st.ticker}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-900">
                    {st.name}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-slate-600">
                    {st.sector}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                    ${st.price.toLocaleString()}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-bold ${
                      st.changePct >= 0 ? "text-green-700" : "text-red-700"
                    }`}
                  >
                    {st.changePct >= 0 ? "+" : ""}
                    {st.changePct.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex justify-center">
                      <Sparkline
                        data={st.sparkline}
                        positive={st.changePct >= 0}
                        width={68}
                        height={20}
                      />
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-700">
                    {st.newsCount24h}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right font-bold ${
                      st.sentimentScore >= 0.15
                        ? "text-green-700"
                        : st.sentimentScore <= -0.15
                        ? "text-red-700"
                        : "text-slate-600"
                    }`}
                  >
                    {st.sentimentScore >= 0 ? "+" : ""}
                    {st.sentimentScore.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-sans">
                    {quantUnlocked ? (
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-bold ${
                          st.quantLabel === "Strong Buy"
                            ? "bg-green-700 text-white"
                            : st.quantLabel === "Buy"
                            ? "bg-green-100 text-green-800"
                            : st.quantLabel === "Sell"
                            ? "bg-red-700 text-white"
                            : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {st.quantLabel} · {st.quantScore.toFixed(2)}
                      </span>
                    ) : (
                      <button
                        onClick={() =>
                          onOpenPaywall(
                            "Unlock Quant Ratings across all 24+ equities with FinScope Elite ($29/mo)."
                          )
                        }
                        className="border border-amber-400 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        Unlock Score
                      </button>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-sans">
                    <a
                      href={partnerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-slate-700 hover:text-blue-700 underline"
                    >
                      Trade →
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ==================== 2. COVERAGE BLINDSPOTS VIEW ==================== */

interface BlindspotsViewProps {
  articles: NormalizedArticle[];
  onOpenStory: (article: NormalizedArticle) => void;
}

export function BlindspotsView({ articles, onOpenStory }: BlindspotsViewProps) {
  const [filterType, setFilterType] = useState<
    "all" | "Institutional Blindspot" | "Retail Divergence"
  >("all");

  const visible = articles.filter((a) =>
    filterType === "all" ? true : a.coverage.blindspotLabel === filterType
  );

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Media Framing &amp; Institutional Blindspot Radar (Ground News Model)
          </h2>
          <p className="text-xs text-slate-600">
            Compare how institutional financial desks vs. retail outlets frame
            each market-moving story before consensus prices it in.
          </p>
        </div>

        <div className="inline-flex border border-slate-300 bg-slate-100 p-0.5 text-xs">
          {(
            [
              { id: "all", label: "All Multi-Source Stories" },
              { id: "Institutional Blindspot", label: "Institutional Blindspots" },
              { id: "Retail Divergence", label: "Retail Divergence" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFilterType(t.id)}
              className={`px-3 py-1 font-semibold cursor-pointer ${
                filterType === t.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((art) => (
          <article
            key={art.id}
            onClick={() => onOpenStory(art)}
            className="bg-white border border-slate-200 hover:border-blue-600 transition cursor-pointer flex flex-col justify-between p-4 space-y-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-blue-700">
                  {art.catalystType}
                </span>
                {art.coverage.blindspotLabel && (
                  <span
                    className={`px-2 py-0.5 font-bold ${
                      art.coverage.blindspotLabel === "Institutional Blindspot"
                        ? "bg-amber-100 text-amber-900 border border-amber-300"
                        : art.coverage.blindspotLabel === "Retail Divergence"
                        ? "bg-red-50 text-red-800 border border-red-200"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {art.coverage.blindspotLabel}
                  </span>
                )}
              </div>

              <h3 className="font-serif text-lg font-bold text-slate-900 leading-snug hover:text-blue-700">
                {art.title}
              </h3>

              <p className="text-xs text-slate-600 line-clamp-2">
                {art.snippet}
              </p>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="font-semibold text-slate-700">
                  {art.coverage.outletCount} outlets reporting
                </span>
                <span className="text-slate-500">
                  Lead: {art.source.name} (OPR {art.source.oprScore})
                </span>
              </div>

              <div className="h-2.5 w-full flex overflow-hidden bg-slate-200">
                <div
                  style={{ width: `${art.coverage.bullishPct}%` }}
                  className="bg-green-700"
                />
                <div
                  style={{ width: `${art.coverage.neutralPct}%` }}
                  className="bg-slate-400"
                />
                <div
                  style={{ width: `${art.coverage.bearishPct}%` }}
                  className="bg-red-700"
                />
              </div>

              <div className="flex justify-between font-mono text-[10px] tabular-nums">
                <span className="font-bold text-green-800">
                  {art.coverage.bullishPct}% Bullish
                </span>
                <span className="text-slate-500">
                  {art.coverage.neutralPct}% Neutral
                </span>
                <span className="font-bold text-red-800">
                  {art.coverage.bearishPct}% Bearish
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ==================== 3. BROKERS, ELITE TIERS & PROFIT MODEL ==================== */

interface BrokersAndEliteProps {
  currentPlan: PlanTier;
  partnerLinks: Record<string, string>;
  buildAffiliateHref: (partnerId: string, source: string) => string;
  onSelectPlan: (plan: PlanTier, billing: "monthly" | "annual") => Promise<void>;
  onOpenPaywall: (reason: string) => void;
  onOpenSettings: () => void;
}

export function BrokersAndEliteView({
  currentPlan,
  buildAffiliateHref,
  onSelectPlan,
  onOpenPaywall,
  onOpenSettings,
}: BrokersAndEliteProps) {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [monthlyVisitors, setMonthlyVisitors] = useState(40000);
  const [subConvPct, setSubConvPct] = useState(1.8);
  const [brokerCtrPct, setBrokerCtrPct] = useState(0.45);
  const [activating, setActivating] = useState<PlanTier | null>(null);

  // 4-Stream Revenue Math (Finviz + Investopedia + Seeking Alpha hybrid model)
  const eliteSubs = Math.round(monthlyVisitors * (subConvPct / 100));
  const subMrr = Math.round(eliteSubs * 0.85 * 29 + eliteSubs * 0.15 * 99);
  const fundedBrokerAccounts = Math.round(
    monthlyVisitors * (brokerCtrPct / 100) * 0.18
  );
  const affiliateRevenue = fundedBrokerAccounts * 175; // Avg $175 CPA across IBKR / Public / TradingView
  const displaySponsorRev = Math.round((monthlyVisitors / 1000) * 28); // $28 financial B2B RPM
  const grossMonthlyRev = subMrr + affiliateRevenue + displaySponsorRev;
  const cachedApiCost = monthlyVisitors > 75000 ? 149 : 49;
  const netMonthlyProfit = grossMonthlyRev - cachedApiCost;

  const chooseTier = async (plan: PlanTier) => {
    if (plan !== "free") {
      onOpenPaywall(
        `Enter your email to activate your ${
          plan === "desk" ? "Institutional Desk" : "FinScope Elite"
        } access.`
      );
      return;
    }
    setActivating(plan);
    try {
      await onSelectPlan(plan, billing);
    } finally {
      setActivating(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* High-CPA Broker & Trading Platform Affiliate Marketplace */}
      <section className="bg-white border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Featured Execution &amp; Charting Partners
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Compare Institutional Brokerage &amp; Research Accounts
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              High-converting CPA partner directory (earns $125–$200 per funded
              account + recurring charting commissions).
            </p>
          </div>
          <button
            onClick={onOpenSettings}
            className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Customize Your Affiliate Links →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BROKER_PARTNERS.map((partner) => {
            const href = buildAffiliateHref(partner.id, "brokers_directory");
            return (
              <div
                key={partner.id}
                className="border border-slate-200 hover:border-blue-600 p-5 flex flex-col justify-between space-y-4 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                      {partner.category}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-green-800 bg-green-50 border border-green-200 px-2 py-0.5">
                      Owner Payout: {partner.cpaPayoutEstimate}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <h3 className="text-base font-bold text-slate-900">
                      {partner.name}
                    </h3>
                    <span className="font-mono text-xs font-bold text-amber-700">
                      ★ {partner.rating.toFixed(1)} / 5.0
                    </span>
                  </div>

                  <div className="bg-blue-50 border-l-4 border-blue-700 px-3 py-2 text-xs font-semibold text-blue-950">
                    {partner.bonusHeadline}
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                    {partner.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <span className="font-bold text-blue-700">✓</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full bg-slate-900 hover:bg-blue-700 text-white text-center py-2.5 text-xs font-bold uppercase tracking-wider transition"
                >
                  {partner.ctaLabel} →
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* FinScope Elite Subscription Plans (Finviz Elite / Seeking Alpha Model) */}
      <section id="pricing" className="bg-white border border-slate-200 p-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Recurring SaaS Subscriptions
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              FinScope Elite &amp; Trading Desk Plans
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Modeled directly on Finviz Elite &amp; Seeking Alpha Premium:
              ad-free browsing, real-time APITube sweeps, Quant scores, and CSV
              screener exports.
            </p>
          </div>

          <div className="inline-flex border border-slate-300 bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setBilling("monthly")}
              className={`px-3.5 py-1.5 font-semibold cursor-pointer ${
                billing === "monthly"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBilling("annual")}
              className={`px-3.5 py-1.5 font-semibold cursor-pointer ${
                billing === "annual"
                  ? "bg-blue-700 text-white"
                  : "text-slate-700"
              }`}
            >
              Annual (Save 34%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            {
              id: "free" as PlanTier,
              name: "Basic Registered",
              price: 0,
              spec: "per_page=5 headline feed · Ad-supported",
              features: [
                "Live breaking wire & top 5 APITube search results",
                "1D Price Change S&P & Crypto Heatmap",
                "Top 6 Quant Screener ratings unlocked",
                "Multi-source media framing bar",
                "Daily 6:30 AM Pre-Market Brief",
              ],
              cta: "Current Free Plan",
              highlight: false,
            },
            {
              id: "pro" as PlanTier,
              name: "FinScope Elite",
              price: billing === "annual" ? 19 : 29,
              spec: "per_page=25 live stream · 100% Ad-Free",
              features: [
                "25-story live APITube sweeps per query",
                "Full Quant Ratings unlocked on all 24+ equities",
                "Bull vs. Bear institutional thesis on every story",
                "Major Publications filter (PageRank ≥ 8.0)",
                "1-click CSV exports (Wire & Quant Screener)",
                "Zero display or sponsor banners",
              ],
              cta: "Start FinScope Elite",
              highlight: true,
            },
            {
              id: "desk" as PlanTier,
              name: "Institutional Desk",
              price: billing === "annual" ? 79 : 99,
              spec: "per_page=50 deep stream · 5 Team Seats",
              features: [
                "50-story deep APITube sweeps & API priority",
                "5 team seats with shared portfolio watchlists",
                "Slack & webhook bearish-velocity alerts",
                "Client-ready white-label CSV & JSON feeds",
                "Dedicated onboarding & custom entity tracking",
              ],
              cta: "Activate Desk License",
              highlight: false,
            },
          ].map((tier) => {
            const isCurrent = currentPlan === tier.id;
            return (
              <div
                key={tier.id}
                className={`border p-5 flex flex-col justify-between ${
                  tier.highlight
                    ? "border-2 border-blue-700 bg-blue-50/20"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="text-base font-bold text-slate-900">
                      {tier.name}
                    </h3>
                    {tier.highlight && (
                      <span className="bg-blue-700 text-white px-2 py-0.5 text-[10px] font-bold uppercase">
                        Highest Conversion
                      </span>
                    )}
                  </div>

                  <div className="my-4 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                      ${tier.price}
                    </span>
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>

                  <div className="mb-4 bg-slate-100 border border-slate-200 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                    {tier.spec}
                  </div>

                  <ul className="space-y-2 text-xs text-slate-700 mb-6">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <span className="font-bold text-green-700">✓</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  disabled={isCurrent || activating !== null}
                  onClick={() => chooseTier(tier.id)}
                  className={`w-full py-2.5 px-4 text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
                    isCurrent
                      ? "bg-slate-200 text-slate-500 cursor-default"
                      : tier.highlight
                      ? "bg-blue-700 hover:bg-blue-800 text-white"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  {activating === tier.id
                    ? "Activating..."
                    : isCurrent
                    ? "Active Plan"
                    : tier.cta}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Stream Financial Portal Profit Model */}
      <section className="bg-white border border-slate-200 p-6">
        <div className="border-b border-slate-200 pb-4 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Site Owner Revenue Projection
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              4-Stream Monetization Ledger (Elite SaaS + Broker CPA + Finance RPM)
            </h3>
          </div>
          <span className="bg-green-50 border border-green-300 px-3 py-1.5 font-mono text-xs font-bold text-green-800 tabular-nums">
            Projected Net: ${netMonthlyProfit.toLocaleString()}/mo ($
            {(netMonthlyProfit * 12).toLocaleString()}/yr)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label
                htmlFor="calc-visitors"
                className="flex justify-between text-xs font-semibold text-slate-700 mb-1"
              >
                <span>Monthly Portal Visitors</span>
                <span className="font-mono tabular-nums">
                  {monthlyVisitors.toLocaleString()} / mo
                </span>
              </label>
              <input
                id="calc-visitors"
                type="range"
                min={5000}
                max={150000}
                step={5000}
                value={monthlyVisitors}
                onChange={(e) => setMonthlyVisitors(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="calc-subs"
                className="flex justify-between text-xs font-semibold text-slate-700 mb-1"
              >
                <span>Elite Subscription Conversion (%)</span>
                <span className="font-mono tabular-nums">
                  {subConvPct.toFixed(1)}% ({eliteSubs} subscribers)
                </span>
              </label>
              <input
                id="calc-subs"
                type="range"
                min={0.5}
                max={5.0}
                step={0.1}
                value={subConvPct}
                onChange={(e) => setSubConvPct(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="calc-cpa"
                className="flex justify-between text-xs font-semibold text-slate-700 mb-1"
              >
                <span>Broker Affiliate Click Rate (%)</span>
                <span className="font-mono tabular-nums">
                  {brokerCtrPct.toFixed(2)}% ({fundedBrokerAccounts} funded accts)
                </span>
              </label>
              <input
                id="calc-cpa"
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={brokerCtrPct}
                onChange={(e) => setBrokerCtrPct(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3 font-mono tabular-nums">
            <div className="border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-sans text-slate-500">
                1. FinScope Elite SaaS MRR
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                ${subMrr.toLocaleString()}
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-sans text-slate-500">
                2. Broker Affiliate CPA ($175 avg)
              </div>
              <div className="text-xl font-bold text-blue-700 mt-1">
                ${affiliateRevenue.toLocaleString()}
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[11px] font-sans text-slate-500">
                3. Finance Display &amp; Newsletter RPM
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                ${displaySponsorRev.toLocaleString()}
              </div>
            </div>
            <div className="border-2 border-green-700 bg-green-50 p-3.5">
              <div className="text-[11px] font-sans font-bold text-green-900">
                Net Profit (After -${cachedApiCost} APITube)
              </div>
              <div className="text-xl font-bold text-green-800 mt-1">
                ${netMonthlyProfit.toLocaleString()}/mo
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
