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

/**
 * Admin-protected GET endpoint to list or export all captured subscriber emails from the backend.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req.headers)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized: valid Admin Passkey required." },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  const db = await readBackendDb();
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format");

  if (format === "csv") {
    const header = "id,email,source,focus,created_at";
    const rows = db.subscribers.map((s) =>
      [
        s.id,
        `"${s.email.replace(/"/g, '""')}"`,
        `"${s.source.replace(/"/g, '""')}"`,
        `"${s.focus.replace(/"/g, '""')}"`,
        s.createdAt,
      ].join(",")
    );
    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="finscope-subscribers-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json(
    {
      ok: true,
      count: db.subscribers.length,
      subscribers: [...db.subscribers].reverse(),
    },
    { headers: CORS_HEADERS }
  );
}

/**
 * Public POST endpoint to capture visitor email addresses from any form, modal, or lead magnet.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const focus = String(body?.focus || "All Markets").trim();
    const source = String(body?.source || "premarket_brief").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const db = await readBackendDb();
    const existing = db.subscribers.find((s) => s.email === email);

    if (!existing) {
      db.subscribers.push({
        id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        email,
        focus,
        source,
        createdAt: new Date().toISOString(),
      });
      await writeBackendDb(db);
    }

    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed: Boolean(existing),
        totalCaptured: db.subscribers.length,
        message:
          "Subscribed! Your email is saved on the backend for the 6:30 AM Pre-Market Sheet.",
      },
      { headers: CORS_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to save email right now." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
