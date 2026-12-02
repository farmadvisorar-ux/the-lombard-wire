"use client";

import React, { useState } from "react";
import { clearFeedCache } from "@/lib/apitube";
import { BROKER_PARTNERS } from "@/lib/marketData";

const IS_STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_HOST === "1";

interface ApiVaultModalProps {
  open: boolean;
  onClose: () => void;
  hasApiKey: boolean;
  keySource: "env" | "session" | "none";
  curlPreview: string;
  cacheStatus: string;
  partnerLinks: Record<string, string>;
  onSavePartnerLinks: (links: Record<string, string>) => void;
  onKeyUpdated: () => void;
}

export function ApiVaultModal({
  open,
  onClose,
  hasApiKey,
  keySource,
  curlPreview,
  cacheStatus,
  partnerLinks,
  onSavePartnerLinks,
  onKeyUpdated,
}: ApiVaultModalProps) {
  const [activeTab, setActiveTab] = useState<"api" | "affiliates">("api");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [persistLocal, setPersistLocal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftLinks, setDraftLinks] = useState<Record<string, string>>(partnerLinks);
  const [affiliateSaved, setAffiliateSaved] = useState(false);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawKey = apiKeyInput.trim();
    if (!rawKey || rawKey === "YOUR_API_KEY" || rawKey.length < 8) {
      setFeedback({
        ok: false,
        text: "Enter a valid APITube API key (at least 8 characters).",
      });
      return;
    }

    setLoading(true);
    setFeedback(null);

    if (IS_STATIC_HOST) {
      try {
        localStorage.setItem("lombard_apitube_key", rawKey);
        clearFeedCache();
        let msg = "Saved APITube key. Switching primary feed to APITube v1.";
        try {
          const testUrl = new URL("https://api.apitube.io/v1/news/everything");
          testUrl.searchParams.set("api_key", rawKey);
          testUrl.searchParams.set("per_page", "1");
          const ping = await fetch(testUrl.toString(), {
            headers: { Accept: "application/json" },
          });
          if (ping.ok) {
            msg =
              "Verified live against api.apitube.io/v1/news/everything. Primary APITube stream is active.";
          }
        } catch {
          // fallback handled
        }
        setApiKeyInput("");
        setFeedback({ ok: true, text: msg });
        onKeyUpdated();
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          apiKey: rawKey,
          persistLocal,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setFeedback({
          ok: false,
          text: data.error || "Could not save API key.",
        });
      } else {
        setApiKeyInput("");
        setFeedback({
          ok: true,
          text: data.message || "Live APITube wire connected.",
        });
        onKeyUpdated();
      }
    } catch {
      setFeedback({ ok: false, text: "Network error while saving key." });
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    try {
      if (IS_STATIC_HOST) {
        localStorage.removeItem("lombard_apitube_key");
        clearFeedCache();
      } else {
        await fetch("/api/config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "clear" }),
        });
      }
      setFeedback({
        ok: true,
        text: "Cleared private key. Serving live public market feed.",
      });
      onKeyUpdated();
    } finally {
      setLoading(false);
    }
  };

  const handleAffiliateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePartnerLinks(draftLinks);
    setAffiliateSaved(true);
    setTimeout(() => setAffiliateSaved(false), 2500);
  };

  const copyCurl = () => {
    navigator.clipboard.writeText(curlPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-settings-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl my-auto border border-slate-300 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 text-white px-5 py-3.5">
          <div>
            <h2 id="owner-settings-title" className="text-sm font-bold">
              Site Owner Control Center — API Feed &amp; Affiliate Monetization
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings dialog"
            className="text-xs font-mono text-slate-300 hover:text-white cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            onClick={() => setActiveTab("api")}
            className={`px-5 py-2.5 border-b-2 cursor-pointer ${
              activeTab === "api"
                ? "border-blue-700 text-blue-700 bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            1. APITube News Feed Key
          </button>
          <button
            onClick={() => setActiveTab("affiliates")}
            className={`px-5 py-2.5 border-b-2 cursor-pointer ${
              activeTab === "affiliates"
                ? "border-blue-700 text-blue-700 bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            2. Broker Affiliate Links (CPA)
          </button>
        </div>

        {activeTab === "api" ? (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-slate-900">
                  Feed Status:{" "}
                  {hasApiKey
                    ? "Primary APITube v1 Stream"
                    : "Live Public Market Feed (Add Key for APITube)"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-blue-700 font-semibold">
                Cache: {cacheStatus}
              </span>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <label
                htmlFor="apitube-key-input"
                className="block text-xs font-semibold text-slate-700"
              >
                APITube API Key (replaces{" "}
                <code className="font-mono text-blue-700">YOUR_API_KEY</code>)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="apitube-key-input"
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste your APITube API key..."
                  className="flex-1 border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  disabled={loading || !apiKeyInput.trim()}
                  className="bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Verifying..." : "Save & Connect"}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                {!IS_STATIC_HOST ? (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={persistLocal}
                      onChange={(e) => setPersistLocal(e.target.checked)}
                      className="accent-blue-700"
                    />
                    Also write to local{" "}
                    <code className="font-mono text-slate-800">.env.local</code>
                  </label>
                ) : (
                  <span className="text-xs text-slate-500">
                    Saved in browser storage for live static site.
                  </span>
                )}

                {keySource === "session" && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="text-xs text-red-700 font-semibold underline cursor-pointer"
                  >
                    Clear Key
                  </button>
                )}
              </div>
            </form>

            {feedback && (
              <div
                className={`border px-3.5 py-2.5 text-xs font-medium ${
                  feedback.ok
                    ? "border-green-300 bg-green-50 text-green-900"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Upstream Request (
                  <code className="font-mono">
                    api.apitube.io/v1/news/everything
                  </code>
                  )
                </span>
                <button
                  type="button"
                  onClick={copyCurl}
                  className="font-mono text-[11px] text-blue-700 font-semibold underline cursor-pointer"
                >
                  {copied ? "Copied!" : "Copy cURL"}
                </button>
              </div>
              <pre className="overflow-x-auto border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300">
                {curlPreview}
              </pre>
            </div>
          </div>
        ) : (
          <form onSubmit={handleAffiliateSubmit} className="p-5 space-y-4">
            <p className="text-xs text-slate-600">
              Paste your partner tracking links below. Every &ldquo;Trade&rdquo;
              button in the Screener, Heatmap, Story Reader, and Broker tab
              routes traffic to your referral URLs.
            </p>

            <div className="space-y-3">
              {BROKER_PARTNERS.map((bp) => (
                <div key={bp.id}>
                  <label
                    htmlFor={`aff-${bp.id}`}
                    className="flex justify-between text-xs font-semibold text-slate-800 mb-1"
                  >
                    <span>{bp.name}</span>
                    <span className="text-green-700 font-mono text-[11px]">
                      {bp.cpaPayoutEstimate}
                    </span>
                  </label>
                  <input
                    id={`aff-${bp.id}`}
                    type="url"
                    value={draftLinks[bp.id] || bp.defaultUrl}
                    onChange={(e) =>
                      setDraftLinks((prev) => ({
                        ...prev,
                        [bp.id]: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              {affiliateSaved ? (
                <span className="text-xs font-bold text-green-700">
                  ✓ Partner referral URLs updated across all site buttons!
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Stored locally; update defaults in src/lib/marketData.ts for
                  permanent deploy.
                </span>
              )}
              <button
                type="submit"
                className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Save Affiliate URLs
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
