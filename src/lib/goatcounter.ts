export interface GcHit {
  path: string;
  count: number;
  count_unique: number;
}

export interface GcHitsResponse {
  hits: GcHit[];
  total: number;
  total_unique: number;
}

export interface GcRef {
  name: string;
  count: number;
  count_unique: number;
}

export interface GcRefsResponse {
  refs: GcRef[];
  total: number;
  total_unique: number;
}

export interface GcBrowser {
  name: string;
  count: number;
  count_unique: number;
}

export interface GcBrowsersResponse {
  browsers: GcBrowser[];
  total: number;
  total_unique: number;
}

export async function gcFetch<T>(path: string): Promise<T | null> {
  const site = process.env.GOATCOUNTER_SITE;
  const token = process.env.GOATCOUNTER_API_TOKEN;
  if (!site || !token) return null;
  try {
    const res = await fetch(`https://${site}.goatcounter.com/api/v0${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 3600 },
    });
    return res.ok ? (res.json() as Promise<T>) : null;
  } catch {
    return null;
  }
}
