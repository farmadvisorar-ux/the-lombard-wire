import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { clearFeedCache } from "@/lib/apitube";
import {
  CORS_HEADERS,
  getBackendApitubeKey,
  isAuthorizedAdmin,
  readBackendDb,
  writeBackendDb,
} from "@/lib/backendStore";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  const cookieStore = await cookies();
  const sessionKey = cookieStore.get("pulsealpha_apitube_key")?.value;
  const resolved = await getBackendApitubeKey(sessionKey);
  const db = await readBackendDb();

  const totalClicks = db.affiliates.reduce((acc, a) => acc + (a.clicks || 0), 0);

  return NextResponse.json(
    {
      hasApiKey: Boolean(resolved.key),
      keySource: resolved.source,
      subscriberCount: db.subscribers.length,
      totalAffiliateClicks: totalClicks,
      adminPasskeyRequired: Boolean(process.env.ADMIN_PASSKEY?.trim()),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedAdmin(req.headers)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: valid Admin Passkey required." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  try {
    const body = await req.json();
    const action = String(body?.action || "save");
    const cookieStore = await cookies();
    const db = await readBackendDb();

    if (action === "clear") {
      db.apitubeApiKey = undefined;
      await writeBackendDb(db);
      cookieStore.delete("pulsealpha_apitube_key");
      clearFeedCache();
      return NextResponse.json(
        { ok: true, hasApiKey: false },
        { headers: CORS_HEADERS }
      );
    }

    const rawKey = String(body?.apiKey || "").trim();
    if (!rawKey || rawKey === "YOUR_API_KEY" || rawKey.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          error: "Enter a valid APITube API key (at least 8 characters).",
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    let verifiedLive = false;
    let verifyMessage =
      "Saved APITube API key to backend database (never exposed to clients).";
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
          "Verified live against api.apitube.io/v1/news/everything! Backend is now serving live APITube data to all visitors.";
      } else {
        verifyMessage = `Saved to backend store, though APITube returned HTTP ${ping.status} on verification ping.`;
      }
    } catch {
      verifyMessage = "Saved APITube key to backend store.";
    }

    db.apitubeApiKey = rawKey;
    await writeBackendDb(db);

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
        // ignore read-only fs
      }
    }

    clearFeedCache();

    return NextResponse.json(
      {
        ok: true,
        hasApiKey: true,
        verifiedLive,
        message: verifyMessage,
      },
      { headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
