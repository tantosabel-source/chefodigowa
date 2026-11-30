import { promises as fs } from "node:fs";
import path from "node:path";

import { get, put } from "@vercel/blob";

export type AnalyticsData = {
  visits: number;
  pageViews: Record<string, number>;
  postViews: Record<string, number>;
  daily: Record<string, number>;
  updatedAt: string;
};

type StoredAnalytics = { data: AnalyticsData; etag?: string };
type VisitInput = { path: string; slug?: string; countVisit?: boolean };

const LOCAL_REL = "src/data/analytics.json";
const BLOB_PATHNAME = "studio/analytics.json";
const EPOCH = "1970-01-01T00:00:00.000Z";

function emptyAnalytics(): AnalyticsData {
  return { visits: 0, pageViews: {}, postViews: {}, daily: {}, updatedAt: EPOCH };
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function isCountMap(value: unknown): value is Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value).every(
    (entry) => typeof entry === "number" && Number.isFinite(entry) && entry >= 0,
  );
}

function normalize(raw: unknown): AnalyticsData {
  const value = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const visits = typeof value.visits === "number" && Number.isFinite(value.visits) ? value.visits : 0;
  const updatedAt = typeof value.updatedAt === "string" ? value.updatedAt : EPOCH;

  return {
    visits: Math.max(0, Math.floor(visits)),
    pageViews: isCountMap(value.pageViews) ? value.pageViews : {},
    postViews: isCountMap(value.postViews) ? value.postViews : {},
    daily: isCountMap(value.daily) ? value.daily : {},
    updatedAt,
  };
}

function applyVisit(data: AnalyticsData, input: VisitInput): void {
  const page = input.path.slice(0, 200);
  data.pageViews[page] = (data.pageViews[page] ?? 0) + 1;

  if (input.slug) {
    const slug = input.slug.slice(0, 200);
    data.postViews[slug] = (data.postViews[slug] ?? 0) + 1;
  }

  if (input.countVisit) {
    const day = today();
    data.visits += 1;
    data.daily[day] = (data.daily[day] ?? 0) + 1;
  }

  data.updatedAt = new Date().toISOString();
}

function blobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_OIDC_TOKEN);
}

async function readBlob(): Promise<StoredAnalytics | null> {
  try {
    const result = await get(BLOB_PATHNAME, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) return null;
    const raw = await new Response(result.stream).text();
    return { data: normalize(JSON.parse(raw)), etag: result.blob.etag };
  } catch {
    return null;
  }
}

async function writeBlob(data: AnalyticsData, etag?: string): Promise<void> {
  await put(BLOB_PATHNAME, JSON.stringify(data), {
    access: "private",
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
    ...(etag ? { ifMatch: etag } : {}),
  });
}

async function readLocal(): Promise<StoredAnalytics> {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), LOCAL_REL), "utf8");
    return { data: normalize(JSON.parse(raw)) };
  } catch {
    return { data: emptyAnalytics() };
  }
}

async function writeLocal(data: AnalyticsData): Promise<void> {
  const full = path.join(/* turbopackIgnore: true */ process.cwd(), LOCAL_REL);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, `${JSON.stringify(data, null, 2)}\n`);
}

/** Reads analytics from Vercel Blob on Vercel, or from disk in cPanel mode. */
export async function getAnalytics(): Promise<AnalyticsData> {
  if (process.env.CONTENT_STORAGE !== "local" && blobEnabled()) {
    const stored = await readBlob();
    if (stored) return stored.data;
  }
  return (await readLocal()).data;
}

/** Records one page view, and optionally one daily visit. Failures never break a page. */
export async function recordVisit(input: VisitInput): Promise<void> {
  if (process.env.CONTENT_STORAGE === "local" || !blobEnabled()) {
    const stored = await readLocal();
    applyVisit(stored.data, input);
    await writeLocal(stored.data);
    return;
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const stored = (await readBlob()) ?? { data: emptyAnalytics() };
    const next = structuredClone(stored.data);
    applyVisit(next, input);

    try {
      await writeBlob(next, stored.etag);
      return;
    } catch {
      if (attempt === 2) throw new Error("Could not record the visit right now.");
    }
  }
}
