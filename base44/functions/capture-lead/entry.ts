import { createClientFromRequest } from "npm:@base44/sdk";

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();

    const email = String(body?.email || "").trim().toLowerCase();
    const focus = String(body?.focus || "All Markets").trim();
    const source = String(body?.source || "premarket_brief").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // Deduplicate and persist via Service Role so subscriber list stays private to admin
    const existing = await base44.asServiceRole.entities.Subscriber.filter({
      email,
    });

    if (!Array.isArray(existing) || existing.length === 0) {
      await base44.asServiceRole.entities.Subscriber.create({
        email,
        focus,
        source,
      });
    }

    return Response.json({
      ok: true,
      alreadySubscribed: Array.isArray(existing) && existing.length > 0,
      message: "Subscribed to the 6:30 AM Pre-Market Catalyst Sheet.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save email";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
