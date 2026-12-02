"use client";

import React, { useState } from "react";
import { PlanTier } from "@/lib/types";

interface PricingProps {
  currentPlan: PlanTier;
  onSelectPlan: (plan: PlanTier, billing: "monthly" | "annual") => Promise<void>;
  paywallReason?: string | null;
  modalOpen?: boolean;
  onCloseModal?: () => void;
}

const TIERS = [
  {
    id: "free" as PlanTier,
    name: "Reader",
    subtitle: "Registered Access",
    monthlyPrice: 0,
    annualPrice: 0,
    summary: "Top five wire dispatches per desk with opening-bell email delivery.",
    feedSpec: "5 dispatches per query (per_page=5)",
    cta: "Current Access",
    featured: false,
    features: [
      "Latest 5 wire dispatches per search or desk",
      "Headline tone polarity & score",
      "2 saved watchlist companies",
      "6:30 a.m. ET Opening Bell briefing",
      "Lead-story Desk Note included",
    ],
  },
  {
    id: "pro" as PlanTier,
    name: "Professional",
    subtitle: "Individual Subscriber",
    monthlyPrice: 29,
    annualPrice: 23,
    summary:
      "Full wire depth, major-publication filtering, and CSV data downloads for individual investors.",
    feedSpec: "25 dispatches per query (per_page=25)",
    cta: "Subscribe to Professional",
    featured: true,
    features: [
      "25 live APITube dispatches per search or desk",
      "Unlimited company & ticker watchlist",
      "Major Publications filter (PageRank 8.0+)",
      "Desk Notes unlocked on every story",
      "Negative-tone alert flags",
      "One-click CSV ledger export",
    ],
  },
  {
    id: "desk" as PlanTier,
    name: "Trading Desk",
    subtitle: "Up to 5 Seats",
    monthlyPrice: 99,
    annualPrice: 79,
    summary:
      "Expanded 50-article sweeps, shared research lists, and webhook delivery for funds and PR agencies.",
    feedSpec: "50 dispatches per query (per_page=50)",
    cta: "Subscribe to Desk Edition",
    featured: false,
    features: [
      "50 live dispatches per query sweep",
      "5 team seats with shared watchlists",
      "Webhook & Slack alert forwarding",
      "Client-ready CSV & JSON data exports",
      "Company mention velocity tables",
      "Priority server cache refresh",
    ],
  },
];

export function PaywallModal({
  currentPlan,
  onSelectPlan,
  paywallReason,
  modalOpen,
  onCloseModal,
}: PricingProps) {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [activatingPlan, setActivatingPlan] = useState<PlanTier | null>(null);

  if (!modalOpen) return null;

  const handleChoose = async (plan: PlanTier) => {
    setActivatingPlan(plan);
    try {
      await onSelectPlan(plan, billing);
      onCloseModal?.();
    } finally {
      setActivatingPlan(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscriber-editions-title"
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/50 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl border border-ink bg-paper-light shadow-xl my-auto">
        <div className="flex items-start justify-between border-b border-paper-rule px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-claret">
              Subscriber Editions
            </p>
            <h2
              id="subscriber-editions-title"
              className="font-serif text-2xl font-semibold text-ink mt-0.5"
            >
              Read the full Lombard Wire
            </h2>
            <p className="text-xs text-ink-body mt-1 max-w-xl">
              {paywallReason ||
                "Professional subscribers receive full 25-story wire sweeps, major-press filtering, Desk Notes on every filing, and CSV exports."}
            </p>
          </div>
          <button
            onClick={onCloseModal}
            aria-label="Close subscription dialog"
            className="px-2.5 py-1 text-xs font-mono text-ink-muted hover:text-ink border border-transparent hover:border-paper-rule cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-paper-rule pb-4">
            <span className="text-xs text-ink-muted">
              Select billing schedule (cancel at any time):
            </span>
            <div className="inline-flex border border-ink/30 bg-paper">
              <button
                onClick={() => setBilling("monthly")}
                className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                  billing === "monthly"
                    ? "bg-ink text-paper-light"
                    : "text-ink-body hover:text-ink"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBilling("annual")}
                className={`px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                  billing === "annual"
                    ? "bg-ink text-paper-light"
                    : "text-ink-body hover:text-ink"
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TIERS.map((tier) => {
              const price =
                billing === "annual" ? tier.annualPrice : tier.monthlyPrice;
              const isCurrent = currentPlan === tier.id;
              return (
                <div
                  key={tier.id}
                  className={`flex flex-col justify-between border p-5 ${
                    tier.featured
                      ? "border-2 border-claret bg-white"
                      : "border-paper-rule bg-paper"
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 border-b border-paper-rule pb-2.5">
                      <h3 className="font-serif text-lg font-semibold text-ink">
                        {tier.name}
                      </h3>
                      <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                        {tier.subtitle}
                      </span>
                    </div>

                    <div className="my-4 flex items-baseline gap-1">
                      <span className="font-serif text-3xl font-bold text-ink tabular-nums">
                        ${price}
                      </span>
                      <span className="text-xs text-ink-muted">/ month</span>
                    </div>

                    <p className="text-xs text-ink-body leading-relaxed mb-3">
                      {tier.summary}
                    </p>

                    <div className="mb-4 border-y border-paper-rule py-1.5 font-mono text-[11px] text-ink-muted">
                      {tier.feedSpec}
                    </div>

                    <ul className="space-y-2 text-xs text-ink-body mb-6">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <span className="text-claret font-bold">·</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    disabled={isCurrent || activatingPlan !== null}
                    onClick={() => handleChoose(tier.id)}
                    className={`w-full py-2.5 px-4 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                      isCurrent
                        ? "border border-paper-rule bg-paper-warm text-ink-muted cursor-default"
                        : tier.featured
                        ? "bg-claret text-white hover:bg-claret-dark"
                        : "bg-ink text-paper-light hover:bg-ink/85"
                    }`}
                  >
                    {activatingPlan === tier.id
                      ? "Activating..."
                      : isCurrent
                      ? "Current Edition"
                      : tier.cta}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PricingAndProfitabilitySection({
  currentPlan,
  onSelectPlan,
}: PricingProps) {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [monthlyVisitors, setMonthlyVisitors] = useState(25000);
  const [conversionPct, setConversionPct] = useState(2.4);
  const [sponsorsPerMonth, setSponsorsPerMonth] = useState(2);
  const [activating, setActivating] = useState<PlanTier | null>(null);

  const paidSubscribers = Math.round(monthlyVisitors * (conversionPct / 100));
  const proSubscribers = Math.round(paidSubscribers * 0.82);
  const deskSubscribers = Math.max(0, paidSubscribers - proSubscribers);
  const subscriptionMrr = proSubscribers * 29 + deskSubscribers * 99;
  const sponsorRevenue = sponsorsPerMonth * 1500;
  const totalMonthlyRevenue = subscriptionMrr + sponsorRevenue;
  const estimatedApiCost = monthlyVisitors > 60000 ? 149 : 49;
  const netProfit = totalMonthlyRevenue - estimatedApiCost;
  const grossMarginPct =
    totalMonthlyRevenue > 0
      ? ((netProfit / totalMonthlyRevenue) * 100).toFixed(1)
      : "0.0";

  const handleSelect = async (plan: PlanTier) => {
    setActivating(plan);
    try {
      await onSelectPlan(plan, billing);
    } finally {
      setActivating(null);
    }
  };

  return (
    <section
      id="pricing"
      className="mx-auto max-w-[1320px] px-4 sm:px-8 py-14 border-t-2 border-ink space-y-14"
    >
      {/* Rate Card Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-paper-rule pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-claret">
            Subscription Rate Card
          </p>
          <h2 className="font-serif text-3xl font-semibold text-ink mt-1">
            Editions & Institutional Licensing
          </h2>
          <p className="text-sm text-ink-body mt-1 max-w-2xl">
            Reader accounts include five wire dispatches per search. Professional
            and Trading Desk editions open deeper APITube sweeps, major-press
            filters, and CSV ledger downloads.
          </p>
        </div>

        <div className="inline-flex border border-ink/35 bg-paper-light self-start">
          <button
            onClick={() => setBilling("monthly")}
            className={`px-4 py-2 text-xs font-medium cursor-pointer ${
              billing === "monthly"
                ? "bg-ink text-paper-light"
                : "text-ink-body hover:text-ink"
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBilling("annual")}
            className={`px-4 py-2 text-xs font-medium cursor-pointer ${
              billing === "annual"
                ? "bg-ink text-paper-light"
                : "text-ink-body hover:text-ink"
            }`}
          >
            Annual (20% Off)
          </button>
        </div>
      </div>

      {/* 3-Column Broadsheet Rate Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {TIERS.map((tier) => {
          const price =
            billing === "annual" ? tier.annualPrice : tier.monthlyPrice;
          const isCurrent = currentPlan === tier.id;
          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between border p-6 ${
                tier.featured
                  ? "border-2 border-ink bg-paper-light"
                  : "border-paper-rule bg-paper-light/60"
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between border-b border-paper-rule pb-3">
                  <h3 className="font-serif text-2xl font-semibold text-ink">
                    {tier.name}
                  </h3>
                  <span className="text-[11px] uppercase tracking-wider text-claret font-semibold">
                    {tier.subtitle}
                  </span>
                </div>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-serif text-4xl font-bold text-ink tabular-nums">
                    ${price}
                  </span>
                  <span className="text-xs text-ink-muted">
                    / month {billing === "annual" && price > 0 ? "(billed annually)" : ""}
                  </span>
                </div>

                <p className="mt-3 text-xs text-ink-body leading-relaxed">
                  {tier.summary}
                </p>

                <div className="my-4 border-y border-paper-rule py-2 font-mono text-xs text-ink">
                  {tier.feedSpec}
                </div>

                <ul className="space-y-2.5 text-xs text-ink-body mb-8">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <span className="font-bold text-claret">—</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                disabled={isCurrent || activating !== null}
                onClick={() => handleSelect(tier.id)}
                className={`w-full py-3 px-4 text-xs font-semibold uppercase tracking-wider transition cursor-pointer ${
                  isCurrent
                    ? "border border-paper-rule bg-paper-warm text-ink-muted cursor-default"
                    : tier.featured
                    ? "bg-claret text-white hover:bg-claret-dark"
                    : "bg-ink text-paper-light hover:bg-ink/85"
                }`}
              >
                {activating === tier.id
                  ? "Updating Edition..."
                  : isCurrent
                  ? "Active Edition"
                  : tier.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Publisher Operating Ledger (Unit Economics Calculator) */}
      <div className="border border-ink bg-paper-light p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-paper-rule">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Publisher Operating Model
            </p>
            <h3 className="font-serif text-2xl font-semibold text-ink mt-0.5">
              Subscription & Underwriting Revenue vs. Feed Cost
            </h3>
            <p className="text-xs text-ink-body mt-1">
              Three-minute server caching consolidates reader queries so upstream
              APITube usage stays fixed while circulation grows.
            </p>
          </div>
          <div className="font-mono text-xs text-ink border border-paper-rule bg-paper px-3.5 py-2 tabular-nums">
            Operating Margin: <strong>{grossMarginPct}%</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <label
                htmlFor="visitors-range"
                className="flex justify-between text-xs mb-1.5"
              >
                <span className="font-medium text-ink-body">
                  Monthly Readers
                </span>
                <span className="font-mono text-ink font-semibold tabular-nums">
                  {monthlyVisitors.toLocaleString()} readers
                </span>
              </label>
              <input
                id="visitors-range"
                type="range"
                min={2000}
                max={100000}
                step={1000}
                value={monthlyVisitors}
                onChange={(e) => setMonthlyVisitors(Number(e.target.value))}
                className="w-full accent-claret cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="conversion-range"
                className="flex justify-between text-xs mb-1.5"
              >
                <span className="font-medium text-ink-body">
                  Paid Subscriber Conversion (<code className="font-mono">per_page=5</code> gate)
                </span>
                <span className="font-mono text-ink font-semibold tabular-nums">
                  {conversionPct.toFixed(1)}% ({paidSubscribers.toLocaleString()} paid)
                </span>
              </label>
              <input
                id="conversion-range"
                type="range"
                min={0.5}
                max={6.0}
                step={0.1}
                value={conversionPct}
                onChange={(e) => setConversionPct(Number(e.target.value))}
                className="w-full accent-claret cursor-pointer"
              />
            </div>

            <div>
              <label
                htmlFor="sponsors-range"
                className="flex justify-between text-xs mb-1.5"
              >
                <span className="font-medium text-ink-body">
                  Monthly Issue Underwriters ($1,500 / partner)
                </span>
                <span className="font-mono text-ink font-semibold tabular-nums">
                  {sponsorsPerMonth} partners (${sponsorRevenue.toLocaleString()})
                </span>
              </label>
              <input
                id="sponsors-range"
                type="range"
                min={0}
                max={6}
                step={1}
                value={sponsorsPerMonth}
                onChange={(e) => setSponsorsPerMonth(Number(e.target.value))}
                className="w-full accent-claret cursor-pointer"
              />
            </div>
          </div>

          {/* Accounting Ledger Table */}
          <div className="lg:col-span-6 border border-paper-rule bg-paper p-5">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-ink text-left uppercase tracking-wider text-[10px] text-ink-muted">
                  <th className="pb-2 font-semibold">Ledger Line</th>
                  <th className="pb-2 font-semibold text-right">Monthly</th>
                  <th className="pb-2 font-semibold text-right">Annualized</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-rule font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 font-sans text-ink-body">
                    Subscriptions ({proSubscribers} Pro, {deskSubscribers} Desk)
                  </td>
                  <td className="py-2.5 text-right text-ink">
                    ${subscriptionMrr.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right text-ink-muted">
                    ${(subscriptionMrr * 12).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-ink-body">
                    Briefing Underwriting ({sponsorsPerMonth} slots)
                  </td>
                  <td className="py-2.5 text-right text-ink">
                    ${sponsorRevenue.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-right text-ink-muted">
                    ${(sponsorRevenue * 12).toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-ink-body">
                    APITube Feed Cost (cached)
                  </td>
                  <td className="py-2.5 text-right text-ledger-down">
                    -${estimatedApiCost}
                  </td>
                  <td className="py-2.5 text-right text-ledger-down">
                    -${(estimatedApiCost * 12).toLocaleString()}
                  </td>
                </tr>
                <tr className="border-t-2 border-ink font-semibold text-sm">
                  <td className="pt-3 font-serif text-ink">
                    Net Operating Income
                  </td>
                  <td className="pt-3 text-right text-ledger-up">
                    ${netProfit.toLocaleString()}
                  </td>
                  <td className="pt-3 text-right text-ledger-up">
                    ${(netProfit * 12).toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
