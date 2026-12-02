"use client";

import React, { useState } from "react";
import { PlanTier } from "@/lib/types";

const IS_STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_HOST === "1";
const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "";

interface PaywallModalProps {
  currentPlan: PlanTier;
  onSelectPlan: (plan: PlanTier, billing: "monthly" | "annual") => Promise<void>;
  onLeadCaptured?: () => void;
  paywallReason?: string | null;
  modalOpen?: boolean;
  onCloseModal?: () => void;
}

export function PaywallModal({
  currentPlan,
  onSelectPlan,
  onLeadCaptured,
  paywallReason,
  modalOpen,
  onCloseModal,
}: PaywallModalProps) {
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [trialEmail, setTrialEmail] = useState<string>("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [activatingPlan, setActivatingPlan] = useState<PlanTier | null>(null);

  if (!modalOpen) return null;

  const handleChoose = async (plan: PlanTier) => {
    const cleanEmail = trialEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError(
        "Enter your email address above to activate your Elite trial & alerts."
      );
      return;
    }

    setEmailError(null);
    setActivatingPlan(plan);
    try {
      // Capture high-intent trial lead on backend first!
      if (IS_STATIC_HOST && !API_BASE) {
        const list = JSON.parse(
          localStorage.getItem("lombard_subscribers") || "[]"
        );
        if (!list.includes(cleanEmail)) {
          list.push(cleanEmail);
          localStorage.setItem("lombard_subscribers", JSON.stringify(list));
        }
      } else {
        await fetch(`${API_BASE}/api/subscribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            focus: plan === "desk" ? "Institutional Desk" : "FinScope Elite",
            source: "elite_trial_modal",
          }),
        }).catch(() => null);
      }
      onLeadCaptured?.();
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
      aria-labelledby="elite-upgrade-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/65 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl border border-slate-300 bg-white shadow-2xl my-auto">
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-900 text-white px-6 py-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              FinScope Elite Membership
            </div>
            <h2 id="elite-upgrade-title" className="text-lg font-bold mt-0.5">
              Unlock Real-Time Quant Ratings, Full Wire &amp; Ad-Free Terminal
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {paywallReason ||
                "Remove all Free tier caps, unlock 25–50 live APITube wire rows, and export Quant Screener CSVs."}
            </p>
          </div>
          <button
            onClick={onCloseModal}
            aria-label="Close upgrade modal"
            className="text-xs font-mono text-slate-300 hover:text-white cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mandatory Trial Email Capture Box */}
          <div className="bg-slate-50 border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="elite-trial-email"
                className="text-xs font-bold text-slate-900"
              >
                Step 1: Enter your work or trading email to unlock instant
                access
              </label>
              <div className="inline-flex border border-slate-300 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setBilling("monthly")}
                  className={`px-3 py-1 font-semibold cursor-pointer ${
                    billing === "monthly"
                      ? "bg-slate-900 text-white"
                      : "text-slate-700"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBilling("annual")}
                  className={`px-3 py-1 font-semibold cursor-pointer ${
                    billing === "annual"
                      ? "bg-blue-700 text-white"
                      : "text-slate-700"
                  }`}
                >
                  Annual (-34%)
                </button>
              </div>
            </div>

            <input
              id="elite-trial-email"
              type="email"
              value={trialEmail}
              onChange={(e) => {
                setTrialEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="trader@desk-or-firm.com"
              className="w-full border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-700 focus:outline-none"
            />
            {emailError && (
              <p className="text-xs font-semibold text-red-700">{emailError}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border-2 border-blue-700 bg-blue-50/20 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">
                    FinScope Elite
                  </h3>
                  <span className="bg-blue-700 text-white px-2 py-0.5 text-[10px] font-bold uppercase">
                    Most Popular
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-slate-900">
                    ${billing === "annual" ? 19 : 29}
                  </span>
                  <span className="text-xs text-slate-500">/ month</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 mb-5">
                  <li>✓ All 24+ Seeking Alpha-style Quant Ratings unlocked</li>
                  <li>✓ 25 live APITube wire dispatches per search</li>
                  <li>✓ Bull vs. Bear thesis on every story reader</li>
                  <li>✓ 100% Ad-Free + CSV Screener &amp; Wire exports</li>
                </ul>
              </div>
              <button
                disabled={currentPlan === "pro" || activatingPlan !== null}
                onClick={() => handleChoose("pro")}
                className="w-full bg-blue-700 hover:bg-blue-800 text-white py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {activatingPlan === "pro"
                  ? "Activating..."
                  : currentPlan === "pro"
                  ? "Current Plan"
                  : "Start 7-Day Elite Trial →"}
              </button>
            </div>

            <div className="border border-slate-200 bg-white p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                  <h3 className="text-base font-bold text-slate-900">
                    Institutional Desk
                  </h3>
                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-bold uppercase">
                    5 Seats + API
                  </span>
                </div>
                <div className="my-3 flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-slate-900">
                    ${billing === "annual" ? 79 : 99}
                  </span>
                  <span className="text-xs text-slate-500">/ month</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 mb-5">
                  <li>✓ Everything in FinScope Elite + 50-row deep sweeps</li>
                  <li>✓ 5 team seats &amp; shared watchlists</li>
                  <li>✓ Real-time webhook &amp; Slack bearish-velocity alerts</li>
                  <li>✓ White-label CSV &amp; JSON client exports</li>
                </ul>
              </div>
              <button
                disabled={currentPlan === "desk" || activatingPlan !== null}
                onClick={() => handleChoose("desk")}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2.5 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {activatingPlan === "desk"
                  ? "Activating..."
                  : currentPlan === "desk"
                  ? "Current Plan"
                  : "Activate Desk Trial →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
