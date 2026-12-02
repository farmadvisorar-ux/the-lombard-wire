"use client";

import React, { useCallback, useEffect, useState } from "react";
import { clearFeedCache } from "@/lib/apitube";
import { BROKER_PARTNERS } from "@/lib/marketData";

const IS_STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_HOST === "1";
const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "";

export interface AffiliateStatRow {
  id: string;
  name: string;
  category: string;
  cpaPayoutEstimate: string;
  targetUrl: string;
  clicks: number;
  lastClickedAt?: string;
}

export interface SubscriberRow {
  id: string;
  email: string;
  focus: string;
  source: string;
  createdAt: string;
}

interface ApiVaultModalProps {
  open: boolean;
  onClose: () => void;
  hasApiKey: boolean;
  keySource: string;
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
  const [activeTab, setActiveTab] = useState<"api" | "affiliates" | "emails">(
    "api"
  );
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [persistLocal, setPersistLocal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Backend Affiliates & Clicks state
  const [draftLinks, setDraftLinks] =
    useState<Record<string, string>>(partnerLinks);
  const [affiliateStats, setAffiliateStats] = useState<AffiliateStatRow[]>([]);
  const [totalClicks, setTotalClicks] = useState<number>(0);
  const [affiliateSaved, setAffiliateSaved] = useState(false);

  // Backend Captured Subscribers CRM state
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [loadingCrm, setLoadingCrm] = useState(false);

  useEffect(() => {
    setDraftLinks(partnerLinks);
  }, [partnerLinks]);

  const fetchBackendData = useCallback(async () => {
    if (IS_STATIC_HOST && !API_BASE) {
      const localSubs: string[] = JSON.parse(
        localStorage.getItem("lombard_subscribers") || "[]"
      );
      setSubscribers(
        localSubs.map((em, idx) => ({
          id: `local_${idx}`,
          email: em,
          focus: "All Markets",
          source: "browser_capture",
          createdAt: new Date().toISOString(),
        }))
      );
      setAffiliateStats(
        BROKER_PARTNERS.map((bp) => ({
          id: bp.id,
          name: bp.name,
          category: bp.category,
          cpaPayoutEstimate: bp.cpaPayoutEstimate,
          targetUrl: partnerLinks[bp.id] || bp.defaultUrl,
          clicks: Number(
            localStorage.getItem(`finscope_clicks_${bp.id}`) || "0"
          ),
        }))
      );
      return;
    }

    setLoadingCrm(true);
    try {
      const [affRes, subRes] = await Promise.all([
        fetch(`${API_BASE}/api/affiliates`),
        fetch(`${API_BASE}/api/subscribe`),
      ]);
      if (affRes.ok) {
        const affJson = await affRes.json();
        if (Array.isArray(affJson.affiliates)) {
          setAffiliateStats(affJson.affiliates);
          setTotalClicks(Number(affJson.totalClicks || 0));
          const mapped: Record<string, string> = {};
          for (const a of affJson.affiliates) {
            mapped[a.id] = a.targetUrl;
          }
          setDraftLinks((prev) => ({ ...prev, ...mapped }));
        }
      }
      if (subRes.ok) {
        const subJson = await subRes.json();
        if (Array.isArray(subJson.subscribers)) {
          setSubscribers(subJson.subscribers);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoadingCrm(false);
    }
  }, [partnerLinks]);

  useEffect(() => {
    if (open) {
      fetchBackendData();
    }
  }, [open, fetchBackendData]);

  if (!open) return null;

  const handleSaveApiKey = async (e: React.FormEvent) => {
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

    if (IS_STATIC_HOST && !API_BASE) {
      localStorage.setItem("lombard_apitube_key", rawKey);
      clearFeedCache();
      setApiKeyInput("");
      setFeedback({
        ok: true,
        text: "Saved key locally. Connect Base44 (`npx base44 login`) to move this key to cloud secrets.",
      });
      onKeyUpdated();
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/config`, {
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
          text: data.error || "Could not save API key on backend.",
        });
      } else {
        setApiKeyInput("");
        setFeedback({
          ok: true,
          text: data.message || "Saved APITube key on backend!",
        });
        onKeyUpdated();
      }
    } catch {
      setFeedback({ ok: false, text: "Network error reaching backend." });
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnectKey = async () => {
    setLoading(true);
    try {
      if (IS_STATIC_HOST && !API_BASE) {
        localStorage.removeItem("lombard_apitube_key");
        clearFeedCache();
      } else {
        await fetch(`${API_BASE}/api/config`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "clear" }),
        });
      }
      setFeedback({
        ok: true,
        text: "Cleared private APITube key from backend.",
      });
      onKeyUpdated();
    } finally {
      setLoading(false);
    }
  };

  const handleAffiliateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!IS_STATIC_HOST || API_BASE) {
      await fetch(`${API_BASE}/api/affiliates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ links: draftLinks }),
      });
      await fetchBackendData();
    }
    onSavePartnerLinks(draftLinks);
    setAffiliateSaved(true);
    setTimeout(() => setAffiliateSaved(false), 2500);
  };

  const handleExportEmailsCsv = () => {
    if (!IS_STATIC_HOST || API_BASE) {
      window.open(`${API_BASE}/api/subscribe?format=csv`, "_blank");
      return;
    }
    const header = "email,source,focus,created_at";
    const rows = subscribers.map(
      (s) => `"${s.email}","${s.source}","${s.focus}","${s.createdAt}"`
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "finscope-subscribers.csv";
    link.click();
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
      aria-labelledby="owner-backend-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-950/65 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl my-auto border border-slate-300 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 text-white px-5 py-3.5">
          <div>
            <h2 id="owner-backend-title" className="text-sm font-bold">
              Backend Admin Console — API Vault, Affiliate Routing &amp; Email CRM
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close backend admin console"
            className="text-xs font-mono text-slate-300 hover:text-white cursor-pointer"
          >
            Close ✕
          </button>
        </div>

        {/* 3 Backend Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab("api")}
            className={`px-4 py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "api"
                ? "border-blue-700 text-blue-700 bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            1. Backend API Key
          </button>
          <button
            onClick={() => setActiveTab("affiliates")}
            className={`px-4 py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "affiliates"
                ? "border-blue-700 text-blue-700 bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            2. Affiliates &amp; Clicks ({totalClicks})
          </button>
          <button
            onClick={() => setActiveTab("emails")}
            className={`px-4 py-2.5 border-b-2 whitespace-nowrap cursor-pointer ${
              activeTab === "emails"
                ? "border-blue-700 text-blue-700 bg-white"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            3. Captured Emails ({subscribers.length})
          </button>
        </div>

        {/* TAB 1: BACKEND APITUBE KEY */}
        {activeTab === "api" && (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-slate-900">
                  Backend Key:{" "}
                  {hasApiKey
                    ? `Active (${keySource})`
                    : "Not Set (Serving Live Public Market Feed)"}
                </span>
              </div>
              <span className="font-mono text-[11px] text-blue-700 font-semibold">
                Cache: {cacheStatus}
              </span>
            </div>

            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <label
                htmlFor="apitube-key-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Server-Side APITube API Key (never exposed in client HTML/JS)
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
                  {loading ? "Verifying..." : "Save to Backend"}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                {!IS_STATIC_HOST || API_BASE ? (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={persistLocal}
                      onChange={(e) => setPersistLocal(e.target.checked)}
                      className="accent-blue-700"
                    />
                    Sync to server <code className="font-mono">.env.local</code>{" "}
                    &amp; <code className="font-mono">data/finscope-db.json</code>
                  </label>
                ) : (
                  <span className="text-xs text-slate-500">
                    Static preview mode — run{" "}
                    <code className="font-mono">npx base44 login</code> to push
                    backend to cloud.
                  </span>
                )}

                {hasApiKey && (
                  <button
                    type="button"
                    onClick={handleDisconnectKey}
                    className="text-xs text-red-700 font-semibold underline cursor-pointer"
                  >
                    Remove Key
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
                  Backend Proxy Request (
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
        )}

        {/* TAB 2: BACKEND AFFILIATE LINKS & SERVER CLICK ANALYTICS */}
        {activeTab === "affiliates" && (
          <form onSubmit={handleAffiliateSubmit} className="p-5 space-y-4">
            <div className="bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-700">
                All outbound trade buttons route through{" "}
                <code className="font-mono font-semibold text-blue-700">
                  /api/affiliates/go?id=...
                </code>{" "}
                for server-side click logging &amp; 302 redirect.
              </span>
              <span className="font-mono font-bold text-slate-900 shrink-0 ml-2">
                Total Clicks: {totalClicks}
              </span>
            </div>

            <div className="space-y-3">
              {BROKER_PARTNERS.map((bp) => {
                const stat = affiliateStats.find((a) => a.id === bp.id);
                return (
                  <div
                    key={bp.id}
                    className="border border-slate-200 p-3 space-y-1.5"
                  >
                    <label
                      htmlFor={`aff-${bp.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-900"
                    >
                      <span>{bp.name}</span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="text-green-700">
                          {bp.cpaPayoutEstimate}
                        </span>
                        <span className="bg-slate-900 text-white px-2 py-0.5">
                          {stat?.clicks ?? 0} clicks
                        </span>
                      </div>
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
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              {affiliateSaved ? (
                <span className="text-xs font-bold text-green-700">
                  ✓ Saved affiliate URLs to backend database!
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Updates take effect immediately across all visitors.
                </span>
              )}
              <button
                type="submit"
                className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Save Backend Affiliates
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: CAPTURED SUBSCRIBER EMAILS CRM */}
        {activeTab === "emails" && (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
              <div>
                <span className="font-bold text-slate-900">
                  Total Captured Leads: {subscribers.length}
                </span>
                <span className="ml-2 text-slate-500">
                  (Pre-Market Brief + Elite Trial Modal)
                </span>
              </div>
              <button
                type="button"
                onClick={handleExportEmailsCsv}
                disabled={subscribers.length === 0}
                className="bg-slate-900 hover:bg-blue-700 disabled:opacity-40 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                Export All Emails (.CSV)
              </button>
            </div>

            {loadingCrm ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Loading subscriber database...
              </div>
            ) : subscribers.length === 0 ? (
              <div className="border border-slate-200 p-8 text-center text-xs text-slate-500">
                No emails captured yet. Submit an email in the 6:30 AM
                Pre-Market Brief form or Elite Trial modal to see it appear here
                instantly.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto border border-slate-200">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-left text-[10px] uppercase tracking-wider text-slate-600">
                      <th className="py-2 px-3 font-bold">Email Address</th>
                      <th className="py-2 px-3 font-bold">Source</th>
                      <th className="py-2 px-3 font-bold">Focus</th>
                      <th className="py-2 px-3 font-bold text-right">
                        Captured
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {subscribers.map((sub) => (
                      <tr key={sub.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {sub.email}
                        </td>
                        <td className="py-2 px-3 font-sans text-blue-700">
                          {sub.source}
                        </td>
                        <td className="py-2 px-3 font-sans text-slate-600">
                          {sub.focus}
                        </td>
                        <td className="py-2 px-3 text-right text-[11px] text-slate-500">
                          {new Date(sub.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
