import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const focus = String(body?.focus || "All Market Catalysts").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid work or trading email." },
        { status: 400 }
      );
    }

    const dataDir = path.join(process.cwd(), "data");
    const filePath = path.join(dataDir, "subscribers.json");
    await fs.mkdir(dataDir, { recursive: true });

    let subscribers: Array<{
      email: string;
      focus: string;
      subscribedAt: string;
    }> = [];
    try {
      const raw = await fs.readFile(filePath, "utf8");
      subscribers = JSON.parse(raw);
    } catch {
      subscribers = [];
    }

    if (!subscribers.some((s) => s.email === email)) {
      subscribers.push({
        email,
        focus,
        subscribedAt: new Date().toISOString(),
      });
      await fs.writeFile(
        filePath,
        JSON.stringify(subscribers, null, 2),
        "utf8"
      );
    }

    return NextResponse.json({
      ok: true,
      totalSubscribers: 4_820 + subscribers.length,
      message:
        "Registered for the 6:30 a.m. ET Opening Bell Briefing.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Subscription failed. Please try again." },
      { status: 500 }
    );
  }
}
