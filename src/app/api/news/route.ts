import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { fetchTerminalIntelligence } from "@/lib/apitube";
import { CORS_HEADERS, getBackendApitubeKey } from "@/lib/backendStore";
import { PlanTier } from "@/lib/types";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const cookieStore = await cookies();
  const sessionKey = cookieStore.get("pulsealpha_apitube_key")?.value;
  const planCookie = cookieStore.get("pulsealpha_plan")?.value as
    | PlanTier
    | undefined;

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("query") || "";
  const sector = searchParams.get("sector") || "all";
  const polarityParam = searchParams.get("polarity") || "all";
  const tier1Only = searchParams.get("tier1") === "1";
  const requestedTier = (searchParams.get("tier") ||
    planCookie ||
    "free") as PlanTier;

  const validTier: PlanTier =
    requestedTier === "pro" || requestedTier === "desk"
      ? requestedTier
      : "free";

  const polarityFilter =
    polarityParam === "positive" || polarityParam === "negative"
      ? polarityParam
      : "all";

  const { key } = await getBackendApitubeKey(sessionKey);

  const responsePayload = await fetchTerminalIntelligence({
    apiKey: key,
    query,
    sector,
    polarityFilter,
    tier1Only,
    planTier: validTier,
  });

  return NextResponse.json(responsePayload, {
    headers: {
      ...CORS_HEADERS,
      "Cache-Control": "private, max-age=15",
    },
  });
}
