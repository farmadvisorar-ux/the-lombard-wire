import { NextRequest, NextResponse } from "next/server";
import { readBackendDb, writeBackendDb } from "@/lib/backendStore";

/**
 * Server-side Affiliate Click Tracker & 302 Redirector:
 * Logs every outbound broker click on the backend before redirecting to the owner's referral URL.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const partnerId = (searchParams.get("id") || "ibkr").toLowerCase();
  const ticker = searchParams.get("ticker") || undefined;
  const source = searchParams.get("source") || "portal";

  const db = await readBackendDb();
  const partner =
    db.affiliates.find((a) => a.id === partnerId) || db.affiliates[0];

  const now = new Date().toISOString();
  if (partner) {
    partner.clicks = (partner.clicks || 0) + 1;
    partner.lastClickedAt = now;
  }

  db.affiliateClicks.push({
    id: `clk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    partnerId: partner?.id || partnerId,
    ticker,
    source,
    createdAt: now,
  });

  // Keep click history bounded to latest 1,000 events
  if (db.affiliateClicks.length > 1000) {
    db.affiliateClicks = db.affiliateClicks.slice(-1000);
  }

  await writeBackendDb(db);

  const destination = partner?.targetUrl || "https://www.interactivebrokers.com";
  return NextResponse.redirect(destination, 302);
}
