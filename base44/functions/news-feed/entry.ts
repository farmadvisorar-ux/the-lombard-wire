import { secrets } from "base44:runtime";

const APITUBE_ENDPOINT = "https://api.apitube.io/v1/news/everything";

export default async function (req: Request): Promise<Response> {
  try {
    const apiKey = secrets.get("APITUBE_API_KEY");
    if (!apiKey || apiKey === "YOUR_API_KEY") {
      return Response.json({
        status: "ok",
        mode: "unconfigured",
        message:
          "Set APITUBE_API_KEY via `npx base44 secrets set APITUBE_API_KEY=...` to enable live APITube server streaming.",
        results: [],
      });
    }

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const perPage = Number(body?.perPage) || 10;
    const query = String(body?.query || "").trim();
    const polarity = String(body?.polarity || "").trim();

    const upstream = new URL(APITUBE_ENDPOINT);
    upstream.searchParams.set("api_key", apiKey);
    upstream.searchParams.set("per_page", String(Math.min(50, Math.max(1, perPage))));
    upstream.searchParams.set("language.code", "en");
    if (query) upstream.searchParams.set("query", query);
    if (polarity === "positive" || polarity === "negative") {
      upstream.searchParams.set("sentiment.overall.polarity", polarity);
    }

    const res = await fetch(upstream.toString(), {
      headers: { Accept: "application/json", "X-API-Key": apiKey },
    });

    if (!res.ok) {
      return Response.json(
        { status: "error", upstreamStatus: res.status },
        { status: 502 }
      );
    }

    const data = await res.json();
    return Response.json({
      status: "ok",
      mode: "live",
      results: data?.results || [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return Response.json({ error: message }, { status: 500 });
  }
}
