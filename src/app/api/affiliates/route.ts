import { NextRequest, NextResponse } from "next/server";
import {
  CORS_HEADERS,
  isAuthorizedAdmin,
  readBackendDb,
  writeBackendDb,
} from "@/lib/backendStore";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  const db = await readBackendDb();
  const totalClicks = db.affiliates.reduce((sum, a) => sum + (a.clicks || 0), 0);
  return NextResponse.json(
    {
      ok: true,
      totalClicks,
      affiliates: db.affiliates,
      recentClicks: db.affiliateClicks.slice(-20).reverse(),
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
    const links = body?.links as Record<string, string> | undefined;
    if (!links || typeof links !== "object") {
      return NextResponse.json(
        { ok: false, error: "Expected { links: { [partnerId]: url } }." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const db = await readBackendDb();
    db.affiliates = db.affiliates.map((aff) => {
      const updatedUrl = links[aff.id]?.trim();
      if (updatedUrl && /^https?:\/\//i.test(updatedUrl)) {
        return { ...aff, targetUrl: updatedUrl };
      }
      return aff;
    });

    await writeBackendDb(db);

    return NextResponse.json(
      {
        ok: true,
        affiliates: db.affiliates,
        message: "Affiliate referral URLs saved on backend for all visitors.",
      },
      { headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid affiliate update payload." },
      { status: 400, headers: CORS_HEADERS }
    );
  }
}
