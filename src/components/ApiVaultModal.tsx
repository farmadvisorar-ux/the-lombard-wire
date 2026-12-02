"use client";

import React, { useState } from "react";

interface ApiVaultModalProps {
  open: boolean;
  onClose: () => void;
  hasApiKey: boolean;
  keySource: "env" | "session" | "none";
  curlPreview: string;
  cacheStatus: string;
  onKeyUpdated: () => void;
}

export function ApiVaultModal({
  open,
  onClose,
  hasApiKey,
  keySource,
  curlPreview,
  cacheStatus,
  onKeyUpdated,
}: ApiVaultModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [persistLocal, setPersistLocal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          apiKey: apiKeyInput,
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
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });
      setFeedback({
        ok: true,
        text: "Session key cleared. Showing sample wire dispatches.",
      });
      onKeyUpdated();
    } finally {
      setLoading(false);
    }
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
      aria-labelledby="wire-credentials-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-ink/50 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl my-auto border border-ink bg-paper-light shadow-xl">
        <div className="flex items-center justify-between border-b border-paper-rule px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-claret">
              Data Feed Configuration
            </p>
            <h2
              id="wire-credentials-title"
              className="font-serif text-xl font-semibold text-ink mt-0.5"
            >
              APITube Wire Credentials
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="px-2.5 py-1 text-sm font-mono text-ink-muted hover:text-ink border border-transparent hover:border-paper-rule cursor-pointer"
          >
            Close [ESC]
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Feed Connection Ledger Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-paper-rule py-2.5 text-xs">
            <div>
              <span className="font-semibold text-ink">
                Status:{" "}
                {hasApiKey ? "Connected to Live APITube Wire" : "Sample Editorial Feed"}
              </span>
              <span className="ml-2 text-ink-muted">
                (
                {keySource === "env"
                  ? ".env.local"
                  : keySource === "session"
                  ? "Server Session"
                  : "No key set"}
                )
              </span>
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              Server Cache: {cacheStatus} (3-min TTL)
            </span>
          </div>

          <form onSubmit={handleSave} className="space-y-3">
            <label
              htmlFor="apitube-key-input"
              className="block text-xs font-medium text-ink-body"
            >
              APITube API Key (stored server-side, replaces{" "}
              <code className="font-mono text-claret">YOUR_API_KEY</code>)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="apitube-key-input"
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Paste your APITube API key..."
                className="flex-1 border border-ink/40 bg-white px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ink focus:outline-none font-mono"
              />
              <button
                type="submit"
                disabled={loading || !apiKeyInput.trim()}
                className="bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-wider text-paper-light hover:bg-claret disabled:opacity-45 transition cursor-pointer"
              >
                {loading ? "Checking..." : "Save & Connect"}
              </button>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-ink-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={persistLocal}
                  onChange={(e) => setPersistLocal(e.target.checked)}
                  className="accent-claret"
                />
                Write key to local <code className="font-mono text-ink">.env.local</code>
              </label>

              {keySource === "session" && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="text-xs text-ledger-down underline hover:no-underline cursor-pointer"
                >
                  Clear saved session key
                </button>
              )}
            </div>
          </form>

          {feedback && (
            <div
              className={`border px-3.5 py-2.5 text-xs ${
                feedback.ok
                  ? "border-ledger-up/40 bg-ledger-upBg text-ledger-up"
                  : "border-ledger-down/40 bg-ledger-downBg text-ledger-down"
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* cURL Request Block */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-body">
                Upstream Query (<code className="font-mono">api.apitube.io/v1/news/everything</code>)
              </span>
              <button
                type="button"
                onClick={copyCurl}
                className="font-mono text-[11px] text-claret underline hover:no-underline cursor-pointer"
              >
                {copied ? "Copied" : "Copy cURL"}
              </button>
            </div>
            <pre className="overflow-x-auto border border-paper-rule bg-paper p-3 font-mono text-[11px] leading-relaxed text-ink">
              {curlPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
