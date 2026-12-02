"use client";

import React, { useState } from "react";
import { NormalizedArticle, PlanTier, StockUniverseItem } from "@/lib/types";
import { Sparkline } from "./Sparkline";

interface FinvizHeatmapProps {
  stocks: StockUniverseItem[];
  articles: NormalizedArticle[];
  planTier: PlanTier;
  partnerUrl: string;
  onOpenStory: (article: NormalizedArticle) => void;
  onFilterWireByTicker: (ticker: string) => void;
  onOpenPaywall: (reason: string) => void;
}

function getFinvizTileColor(val: number, isSentiment: boolean): string {
  const scaled = isSentiment ? val * 4 : val;
  if (scaled >= 2.8) return "bg-[#14532D] text-white";
  if (scaled >= 1.2) return "bg-[#15803D] text-white";
  if (scaled >= 0.25) return "bg-[#166534] text-emerald-50";
  if (scaled <= -2.5) return "bg-[#7F1D1D] text-white";
  if (scaled <= -1.0) return "bg-[#991B1B] text-white";
  if (scaled <= -0.25) return "bg-[#B91C1C] text-rose-50";
  return "bg-[#334155] text-slate-100";
}

export function FinvizHeatmap({
  stocks,
  articles,
  planTier,
  partnerUrl,
  onOpenStory,
  onFilterWireByTicker,
  onOpenPaywall,
}: FinvizHeatmapProps) {
  const [colorMode, setColorMode] = useState<"price" | "sentiment">("price");
  const [selectedStock, setSelectedStock] = useState<StockUniverseItem>(
    stocks[0]
  );

  const sectors = Array.from(new Set(stocks.map((s) => s.sector)));

  const relatedStories = articles.filter((a) =>
    a.entities.some(
      (e) =>
        e.ticker?.toUpperCase() === selectedStock.ticker ||
        a.title.toLowerCase().includes(selectedStock.name.split(" ")[0].toLowerCase())
    )
  );

  return (
    <div className="space-y-4">
      {/* Heatmap Control Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            S&amp;P &amp; Digital Asset Market Map (Finviz-Style Treemap)
          </h2>
          <p className="text-xs text-slate-500">
            Tile area reflects relative market cap weight. Click any security to
            inspect live wire catalysts and Quant score.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex border border-slate-300 bg-slate-100 p-0.5 text-xs">
            <button
              onClick={() => setColorMode("price")}
              className={`px-3 py-1 font-semibold cursor-pointer ${
                colorMode === "price"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              1D Price Change (%)
            </button>
            <button
              onClick={() => setColorMode("sentiment")}
              className={`px-3 py-1 font-semibold cursor-pointer ${
                colorMode === "sentiment"
                  ? "bg-blue-700 text-white"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              APITube News Sentiment
            </button>
          </div>

          {/* Color Scale Legend */}
          <div className="hidden xl:flex items-center gap-1 font-mono text-[10px] text-white">
            <span className="bg-[#7F1D1D] px-1.5 py-0.5">-3%</span>
            <span className="bg-[#B91C1C] px-1.5 py-0.5">-1%</span>
            <span className="bg-[#334155] px-1.5 py-0.5">0%</span>
            <span className="bg-[#15803D] px-1.5 py-0.5">+1%</span>
            <span className="bg-[#14532D] px-1.5 py-0.5">+3%</span>
          </div>
        </div>
      </div>

      {/* Map + Selected Ticker Dossier Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Treemap Canvas */}
        <div className="lg:col-span-8 bg-slate-900 p-2 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-2">
          {sectors.map((sectorName) => {
            const sectorStocks = stocks.filter((s) => s.sector === sectorName);
            return (
              <div
                key={sectorName}
                className="border border-slate-700 bg-slate-950 p-1.5"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300 px-1 pb-1 flex justify-between">
                  <span>{sectorName}</span>
                  <span className="font-mono text-slate-400">
                    {sectorStocks.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {sectorStocks.map((st) => {
                    const metric =
                      colorMode === "price" ? st.changePct : st.sentimentScore;
                    const colorClass = getFinvizTileColor(
                      metric,
                      colorMode === "sentiment"
                    );
                    const isSelected = selectedStock.ticker === st.ticker;
                    const flexBasisPct =
                      st.marketCapWeight >= 28
                        ? "48%"
                        : st.marketCapWeight >= 15
                        ? "31%"
                        : "23%";

                    return (
                      <button
                        key={st.ticker}
                        onClick={() => setSelectedStock(st)}
                        style={{ flex: `1 1 ${flexBasisPct}` }}
                        className={`min-h-[68px] p-2 flex flex-col items-center justify-center text-center transition cursor-pointer border ${
                          isSelected
                            ? "border-yellow-300 ring-2 ring-yellow-300"
                            : "border-black/30 hover:brightness-110"
                        } ${colorClass}`}
                      >
                        <span className="font-mono text-xs sm:text-sm font-bold leading-none">
                          {st.ticker}
                        </span>
                        <span className="font-mono text-[11px] font-semibold tabular-nums mt-1">
                          {colorMode === "price"
                            ? `${st.changePct >= 0 ? "+" : ""}${st.changePct.toFixed(2)}%`
                            : `Sent ${st.sentimentScore >= 0 ? "+" : ""}${st.sentimentScore.toFixed(2)}`}
                        </span>
                        <span className="text-[9px] opacity-80 font-mono mt-0.5">
                          ${st.price.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Ticker Inspector */}
        <div className="lg:col-span-4 bg-white border border-slate-200 p-4 space-y-4">
          <div className="flex items-start justify-between border-b border-slate-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xl font-bold text-slate-900">
                  {selectedStock.ticker}
                </span>
                <span className="bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  {selectedStock.sector}
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {selectedStock.name}
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-lg font-bold text-slate-900">
                ${selectedStock.price.toLocaleString()}
              </div>
              <div
                className={`text-xs font-bold ${
                  selectedStock.changePct >= 0
                    ? "text-green-700"
                    : "text-red-700"
                }`}
              >
                {selectedStock.changePct >= 0 ? "+" : ""}
                {selectedStock.changePct.toFixed(2)}%
              </div>
            </div>
          </div>

          {/* Sparkline + Seeking Alpha Quant Rating Row */}
          <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 p-3 items-center">
            <div>
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-500">
                7-Session Trend
              </div>
              <div className="mt-1.5">
                <Sparkline
                  data={selectedStock.sparkline}
                  positive={selectedStock.changePct >= 0}
                  width={110}
                  height={32}
                />
              </div>
            </div>

            <div className="border-l border-slate-200 pl-3">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-500">
                Quant Rating
              </div>
              {planTier !== "free" ||
              selectedStock.ticker === "NVDA" ||
              selectedStock.ticker === "LLY" ? (
                <div className="mt-1">
                  <span
                    className={`inline-block px-2 py-0.5 text-xs font-bold ${
                      selectedStock.quantLabel === "Strong Buy"
                        ? "bg-green-700 text-white"
                        : selectedStock.quantLabel === "Buy"
                        ? "bg-green-100 text-green-800"
                        : selectedStock.quantLabel === "Sell"
                        ? "bg-red-700 text-white"
                        : "bg-slate-200 text-slate-800"
                    }`}
                  >
                    {selectedStock.quantLabel} ({selectedStock.quantScore})
                  </span>
                </div>
              ) : (
                <button
                  onClick={() =>
                    onOpenPaywall(
                      `Unlock Seeking Alpha-style Quant Ratings for ${selectedStock.ticker} and all 24+ tracked equities with FinScope Elite.`
                    )
                  }
                  className="mt-1 text-xs font-bold text-blue-700 underline cursor-pointer"
                >
                  Unlock Score (Elite)
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="border border-slate-200 p-2.5">
              <div className="text-[10px] font-sans text-slate-500">
                24h Wire Mentions
              </div>
              <div className="font-bold text-slate-900 mt-0.5">
                {selectedStock.newsCount24h} articles
              </div>
            </div>
            <div className="border border-slate-200 p-2.5">
              <div className="text-[10px] font-sans text-slate-500">
                Net News Sentiment
              </div>
              <div
                className={`font-bold mt-0.5 ${
                  selectedStock.sentimentScore >= 0.15
                    ? "text-green-700"
                    : selectedStock.sentimentScore <= -0.15
                    ? "text-red-700"
                    : "text-slate-700"
                }`}
              >
                {selectedStock.sentimentScore >= 0 ? "+" : ""}
                {selectedStock.sentimentScore.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Matching Headlines for Selected Tile */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-600">
                Latest {selectedStock.ticker} Catalysts
              </span>
              <button
                onClick={() => onFilterWireByTicker(selectedStock.ticker)}
                className="text-blue-700 font-semibold hover:underline cursor-pointer"
              >
                Search Full Wire →
              </button>
            </div>

            {relatedStories.length > 0 ? (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {relatedStories.slice(0, 3).map((st) => (
                  <button
                    key={st.id}
                    onClick={() => onOpenStory(st)}
                    className="w-full py-2.5 text-left hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-slate-900 leading-snug hover:text-blue-700">
                      {st.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-1">
                      {st.source.name} · Sent{" "}
                      {st.sentiment.score >= 0
                        ? `+${st.sentiment.score.toFixed(2)}`
                        : st.sentiment.score.toFixed(2)}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 border-t border-slate-200 pt-2.5">
                Click &ldquo;Search Full Wire&rdquo; to query APITube live
                articles for {selectedStock.ticker}.
              </p>
            )}
          </div>

          <a
            href={partnerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full bg-blue-700 hover:bg-blue-800 text-white text-center py-2.5 text-xs font-bold"
          >
            Trade {selectedStock.ticker} on Interactive Brokers →
          </a>
        </div>
      </div>
    </div>
  );
}
