"use client";

import React, { useState } from "react";
import { NormalizedArticle, PlanTier, StockUniverseItem } from "@/lib/types";
import { Sparkline } from "./Sparkline";

interface StoryReaderDrawerProps {
  article: NormalizedArticle | null;
  stocks: StockUniverseItem[];
  planTier: PlanTier;
  partnerUrl: string;
  onClose: () => void;
  onSelectTicker: (ticker: string) => void;
  onOpenPaywall: (reason: string) => void;
}

export function StoryReaderDrawer({
  article,
  stocks,
  planTier,
  partnerUrl,
  onClose,
  onSelectTicker,
  onOpenPaywall,
}: StoryReaderDrawerProps) {
  const [votes, setVotes] = useState<
    Record<string, "bull" | "bear" | undefined>
  >({});

  if (!article) return null;

  const userVote = votes[article.id];
  const baseBullVotes = Math.max(
    18,
    Math.round(article.coverage.bullishPct * 1.4)
  );
  const baseBearVotes = Math.max(
    9,
    Math.round(article.coverage.bearishPct * 1.3)
  );
  const totalBull = baseBullVotes + (userVote === "bull" ? 1 : 0);
  const totalBear = baseBearVotes + (userVote === "bear" ? 1 : 0);
  const bullVotePct = Math.round((totalBull / (totalBull + totalBear)) * 100);

  const matchedStocks = stocks.filter((s) =>
    article.entities.some(
      (e) =>
        e.ticker?.toUpperCase() === s.ticker ||
        s.name.toLowerCase().includes(e.name.toLowerCase())
    )
  );

  const signedScore =
    article.sentiment.score > 0
      ? `+${article.sentiment.score.toFixed(2)}`
      : article.sentiment.score.toFixed(2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-headline"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl border-l border-slate-300 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Action Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-blue-700">
              {article.catalystType}
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-medium text-slate-700">
              {article.source.name}
            </span>
            <span className="font-mono text-slate-400">
              OPR {article.source.oprScore}
            </span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close story reader"
            className="border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Hero Visual */}
          <div className="relative h-52 w-full overflow-hidden border border-slate-200 bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.imageUrl}
              alt={article.title}
              className="h-full w-full object-cover opacity-90"
            />
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <span
                className={`px-2.5 py-1 font-mono text-xs font-bold text-white ${
                  article.sentiment.score >= 0.2
                    ? "bg-green-700"
                    : article.sentiment.score <= -0.2
                    ? "bg-red-700"
                    : "bg-slate-700"
                }`}
              >
                Sentiment {signedScore} ({article.sentiment.marketSignal})
              </span>
              <span className="bg-slate-900/85 px-2.5 py-1 text-[11px] font-mono text-slate-200">
                {article.readTimeMin} min read
              </span>
            </div>
          </div>

          {/* Headline & Lead Summary */}
          <div>
            <h2
              id="dossier-headline"
              className="font-serif text-2xl sm:text-[28px] font-bold text-slate-900 leading-tight"
            >
              {article.title}
            </h2>
            <p className="mt-3 text-sm text-slate-700 leading-relaxed">
              {article.snippet}
            </p>
          </div>

          {/* Ground News-Style Multi-Outlet Coverage & Bias Spectrum */}
          <div className="border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-700">
                Multi-Source Sentiment Distribution ({article.coverage.outletCount}{" "}
                Outlets)
              </span>
              {article.coverage.blindspotLabel && (
                <span className="border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  {article.coverage.blindspotLabel}
                </span>
              )}
            </div>

            <div className="h-3 w-full flex overflow-hidden border border-slate-300">
              <div
                style={{ width: `${article.coverage.bullishPct}%` }}
                className="bg-green-700"
                title={`Bullish: ${article.coverage.bullishPct}%`}
              />
              <div
                style={{ width: `${article.coverage.neutralPct}%` }}
                className="bg-slate-400"
                title={`Neutral: ${article.coverage.neutralPct}%`}
              />
              <div
                style={{ width: `${article.coverage.bearishPct}%` }}
                className="bg-red-700"
                title={`Bearish: ${article.coverage.bearishPct}%`}
              />
            </div>

            <div className="flex justify-between font-mono text-[11px] tabular-nums">
              <span className="font-semibold text-green-800">
                {article.coverage.bullishPct}% Bullish Framing
              </span>
              <span className="text-slate-600">
                {article.coverage.neutralPct}% Neutral
              </span>
              <span className="font-semibold text-red-800">
                {article.coverage.bearishPct}% Bearish Framing
              </span>
            </div>

            <div className="pt-1 text-[11px] text-slate-500">
              Tracked wires: {article.coverage.outlets.join(" · ")}
            </div>
          </div>

          {/* Affected Equities & Live Sparklines */}
          {matchedStocks.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Impacted Securities
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matchedStocks.map((st) => (
                  <div
                    key={st.ticker}
                    onClick={() => {
                      onSelectTicker(st.ticker);
                      onClose();
                    }}
                    className="flex items-center justify-between border border-slate-200 bg-white hover:border-blue-600 p-3 cursor-pointer transition"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-sm font-bold text-blue-700">
                          {st.ticker}
                        </span>
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-700">
                          {st.quantLabel}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-slate-800 tabular-nums mt-0.5">
                        ${st.price.toLocaleString()}{" "}
                        <span
                          className={
                            st.changePct >= 0
                              ? "text-green-700 font-semibold"
                              : "text-red-700 font-semibold"
                          }
                        >
                          {st.changePct >= 0
                            ? `+${st.changePct.toFixed(2)}%`
                            : `${st.changePct.toFixed(2)}%`}
                        </span>
                      </div>
                    </div>
                    <Sparkline
                      data={st.sparkline}
                      positive={st.changePct >= 0}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seeking Alpha-Style Bull vs. Bear Thesis */}
          <div className="space-y-3">
            <div className="border-l-4 border-blue-700 bg-blue-50/60 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-900 mb-1">
                Analyst Desk Takeaway
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {article.alphaTakeaway}
              </p>
            </div>

            {planTier !== "free" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-green-200 bg-green-50/50 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-green-800 mb-1">
                    Bull Thesis
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {article.bullCase}
                  </p>
                </div>
                <div className="border border-red-200 bg-red-50/50 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-red-800 mb-1">
                    Bear Risk
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {article.bearCase}
                  </p>
                </div>
              </div>
            ) : (
              <div className="border border-slate-300 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Unlock Full Bull vs. Bear Institutional Thesis
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    FinScope Elite subscribers get bull/bear scenario modeling,
                    Quant scores, and ad-free wire sweeps.
                  </p>
                </div>
                <button
                  onClick={() =>
                    onOpenPaywall(
                      "Upgrade to FinScope Elite ($29/mo) for full Bull vs. Bear scenario breakdowns on every dispatch."
                    )
                  }
                  className="shrink-0 bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Unlock Elite
                </button>
              </div>
            )}
          </div>

          {/* Interactive Trader Sentiment Poll */}
          <div className="border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Trader Positioning Poll: How are you trading this catalyst?
              </span>
              <span className="font-mono text-slate-500 tabular-nums">
                {totalBull + totalBear} votes
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() =>
                  setVotes((prev) => ({ ...prev, [article.id]: "bull" }))
                }
                className={`py-2 px-3 text-xs font-bold border transition cursor-pointer ${
                  userVote === "bull"
                    ? "border-green-700 bg-green-700 text-white"
                    : "border-slate-300 bg-white hover:border-green-700 text-green-800"
                }`}
              >
                ▲ Bullish ({bullVotePct}%)
              </button>
              <button
                onClick={() =>
                  setVotes((prev) => ({ ...prev, [article.id]: "bear" }))
                }
                className={`py-2 px-3 text-xs font-bold border transition cursor-pointer ${
                  userVote === "bear"
                    ? "border-red-700 bg-red-700 text-white"
                    : "border-slate-300 bg-white hover:border-red-700 text-red-800"
                }`}
              >
                ▼ Bearish ({100 - bullVotePct}%)
              </button>
            </div>
          </div>

          {/* High-CPA Affiliate Execution Action + Original Source Link */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <a
              href={partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 text-xs font-bold text-center"
            >
              Trade {matchedStocks[0]?.ticker || "Markets"} via Interactive
              Brokers (Partner) →
            </a>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-slate-300 hover:border-slate-900 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 text-center"
            >
              Read Full Source at {article.source.name} ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
