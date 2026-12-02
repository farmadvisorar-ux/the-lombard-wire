import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { clearFeedCache, resolveConfiguredApiKey } from "@/lib/apitube";

export async function GET() {
  const cookieStore = await cookies();
  const sessionKey = cookieStore.get("pulsealpha_apitube_key")?.value;
  const resolved = resolveConfiguredApiKey(sessionKey);

  const stripeConfigured = Boolean(
    process.env.STRIPE_SECRET_KEY &&
      (process.env.STRIPE_PRO_MONTHLY_PRICE_ID ||
        process.env.STRIPE_DESK_MONTHLY_PRICE_ID)
  );

  return NextResponse.json({
    hasApiKey: Boolean(resolved.key),
    keySource: resolved.source,
    stripeConfigured,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body?.action || "save");
    const cookieStore = await cookies();

    if (action === "clear") {
      cookieStore.delete("pulsealpha_apitube_key");
      clearFeedCache();
      return NextResponse.json({ ok: true, hasApiKey: false });
    }

    const rawKey = String(body?.apiKey || "").trim();
    if (!rawKey || rawKey === "YOUR_API_KEY" || rawKey.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please enter a valid APITube API key (at least 8 characters).",
        },
        { status: 400 }
      );
    }

    // Optional live ping against APITube v1 to verify key right away
    let verifiedLive = false;
    let verifyMessage = "Saved key to secure server session.";
    try {
      const testUrl = new URL("https://api.apitube.io/v1/news/everything");
      testUrl.searchParams.set("api_key", rawKey);
      testUrl.searchParams.set("per_page", "1");
      const ping = await fetch(testUrl.toString(), {
        headers: { Accept: "application/json", "X-API-Key": rawKey },
        cache: "no-store",
      });
      if (ping.ok) {
        verifiedLive = true;
        verifyMessage =
          "Verified live against api.apitube.io/v1/news/everything! Feed switched to LIVE mode.";
      } else {
        verifyMessage = `Key saved, though APITube returned HTTP ${ping.status} on verification ping. Please double-check key permissions/quota.`;
      }
    } catch {
      verifyMessage =
        "Key saved to server session (network verification skipped).";
    }

    cookieStore.set("pulsealpha_apitube_key", rawKey, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    // In local development, optionally persist to .env.local if requested
    if (body?.persistLocal && process.env.NODE_ENV !== "production") {
      try {
        const envPath = path.join(process.cwd(), ".env.local");
        let existing = "";
        try {
          existing = await fs.readFile(envPath, "utf8");
        } catch {
          existing = "";
        }
        const lines = existing
          .split(/\r?\n/)
          .filter((l) => !l.startsWith("APITUBE_API_KEY=") && l.trim() !== "");
        lines.unshift(`APITUBE_API_KEY=${rawKey}`);
        await fs.writeFile(envPath, lines.join("\n") + "\n", "utf8");
        process.env.APITUBE_API_KEY = rawKey;
      } catch {
        // Ignore filesystem errors in read-only environments
      }
    }

    clearFeedCache();

    return NextResponse.json({
      ok: true,
      hasApiKey: true,
      verifiedLive,
      message: verifyMessage,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
