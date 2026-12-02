import { promises as fs } from "fs";
import path from "path";
import { BROKER_PARTNERS } from "./marketData";

export interface StoredSubscriber {
  id: string;
  email: string;
  focus: string;
  source: string;
  createdAt: string;
}

export interface StoredAffiliate {
  id: string;
  name: string;
  category: string;
  cpaPayoutEstimate: string;
  bonusHeadline: string;
  targetUrl: string;
  clicks: number;
  lastClickedAt?: string;
}

export interface StoredAffiliateClick {
  id: string;
  partnerId: string;
  ticker?: string;
  source?: string;
  createdAt: string;
}

export interface BackendDatabase {
  apitubeApiKey?: string;
  affiliates: StoredAffiliate[];
  affiliateClicks: StoredAffiliateClick[];
  subscribers: StoredSubscriber[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "finscope-db.json");

function createInitialDb(): BackendDatabase {
  return {
    apitubeApiKey: undefined,
    affiliates: BROKER_PARTNERS.map((bp) => ({
      id: bp.id,
      name: bp.name,
      category: bp.category,
      cpaPayoutEstimate: bp.cpaPayoutEstimate,
      bonusHeadline: bp.bonusHeadline,
      targetUrl: bp.defaultUrl,
      clicks: 0,
    })),
    affiliateClicks: [],
    subscribers: [],
  };
}

export async function readBackendDb(): Promise<BackendDatabase> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<BackendDatabase>;
    const defaults = createInitialDb();
    return {
      apitubeApiKey: parsed.apitubeApiKey,
      affiliates:
        Array.isArray(parsed.affiliates) && parsed.affiliates.length > 0
          ? parsed.affiliates
          : defaults.affiliates,
      affiliateClicks: Array.isArray(parsed.affiliateClicks)
        ? parsed.affiliateClicks
        : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    };
  } catch {
    const initial = createInitialDb();
    await writeBackendDb(initial);
    return initial;
  }
}

export async function writeBackendDb(db: BackendDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export async function getBackendApitubeKey(cookieKey?: string): Promise<{
  key: string | undefined;
  source: "backend_db" | "env" | "session" | "none";
}> {
  const db = await readBackendDb();
  if (db.apitubeApiKey && db.apitubeApiKey !== "YOUR_API_KEY") {
    return { key: db.apitubeApiKey, source: "backend_db" };
  }
  const envKey = process.env.APITUBE_API_KEY?.trim();
  if (envKey && envKey !== "YOUR_API_KEY") {
    return { key: envKey, source: "env" };
  }
  const cleanCookie = cookieKey?.trim();
  if (cleanCookie && cleanCookie !== "YOUR_API_KEY") {
    return { key: cleanCookie, source: "session" };
  }
  return { key: undefined, source: "none" };
}

export function isAuthorizedAdmin(reqHeaders: Headers): boolean {
  const configuredPasskey = process.env.ADMIN_PASSKEY?.trim();
  // If ADMIN_PASSKEY is set in env, enforce header match; otherwise allow local owner console access
  if (!configuredPasskey) return true;
  const provided = reqHeaders.get("x-admin-key")?.trim();
  return provided === configuredPasskey;
}

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-admin-key",
};
