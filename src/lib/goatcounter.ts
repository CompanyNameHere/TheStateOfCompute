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

/** Accept either a GoatCounter site code or its full *.goatcounter.com host. */
export function getGoatCounterSite(): string {
  let site = (process.env.GOATCOUNTER_SITE ?? "").trim();
  if (/^https?:\/\//i.test(site)) {
    try {
      site = new URL(site).hostname;
    } catch {
      // Keep the raw value so the resulting request fails closed below.
    }
  }
  site = site.split("/")[0];
  return site.replace(/\.goatcounter\.com$/i, "");
}

export async function gcFetch<T>(path: string): Promise<T | null> {
  const site = getGoatCounterSite();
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
