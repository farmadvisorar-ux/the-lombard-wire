import { createClientFromRequest } from "npm:@base44/sdk";

const FALLBACK_URLS: Record<string, string> = {
  ibkr: "https://www.interactivebrokers.com",
  tradingview: "https://www.tradingview.com",
  public: "https://public.com",
  coinbase: "https://www.coinbase.com/advanced-trade",
};

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();

    const partnerId = String(body?.partnerId || "ibkr").trim().toLowerCase();
    const ticker = body?.ticker ? String(body.ticker).trim().toUpperCase() : undefined;
    const source = String(body?.source || "portal").trim();

    await base44.asServiceRole.entities.AffiliateClick.create({
      partner_id: partnerId,
      ticker,
      source,
    });

    const matches = await base44.asServiceRole.entities.AffiliatePartner.filter({
      partner_id: partnerId,
    });

    let redirectUrl = FALLBACK_URLS[partnerId] || FALLBACK_URLS.ibkr;
    if (Array.isArray(matches) && matches[0]) {
      const record = matches[0];
      redirectUrl = record.target_url || redirectUrl;
      await base44.asServiceRole.entities.AffiliatePartner.update(record.id, {
        clicks: Number(record.clicks || 0) + 1,
      });
    }

    return Response.json({
      ok: true,
      partnerId,
      redirectUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Tracking error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
