const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

// ── Types ──────────────────────────────────────────────────────────────────

export type RankChange = "UP" | "DOWN" | "SAME" | "NEW";

export interface Drama {
  id: number;
  title: string;
  ott_platform: string;
  ott_display_name: string;
  poster_url: string | null;
  avg_rating: number;
  rating_count: number;
  rank: number;
  rank_change: RankChange;
  is_active: boolean;
  user_rating?: number; // 0 = not rated; 1-5 = submitted rating (only when voter param sent)
}

export interface DramaListResponse {
  data: Drama[];
  pagination: { page: number; per_page: number; total: number };
}

export interface RankingDrama {
  rank: number;
  drama_id: number;
  title: string;
  ott_platform: string;
  ott_display_name: string;
  poster_url: string | null;
  avg_rating: number;
  rating_count: number;
  rank_change: RankChange;
}

export interface RankingsResponse {
  data: RankingDrama[];
  updated_at: string;
}

export interface OttRanking {
  ott_platform: string;
  ott_display_name: string;
  avg_rating: number;
  total_rating_count: number;
  drama_count: number;
  rank: number;
  rank_change: RankChange;
}

export interface OttRankingsResponse {
  data: OttRanking[];
  total_rating_count_all: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function buildUrl(path: string, params: Record<string, string | number | null | undefined>): string {
  const url = new URL(path, API_BASE);
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== "" && v !== 0) {
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`API error ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

// ── API functions ──────────────────────────────────────────────────────────

export interface FetchDramasOptions {
  ott?: string | null;
  sort?: "popular" | "recent";
  page?: number;
  per_page?: number;
  voter?: string | null;
}

export async function fetchDramas(opts: FetchDramasOptions = {}): Promise<DramaListResponse> {
  const url = buildUrl("/api/dramas", {
    ott: opts.ott,
    sort: opts.sort ?? "popular",
    page: opts.page ?? 1,
    per_page: opts.per_page ?? 20,
    voter: opts.voter,
  });
  return fetchJson<DramaListResponse>(url);
}

export async function fetchOttRankings(): Promise<OttRankingsResponse> {
  return fetchJson<OttRankingsResponse>(`${API_BASE}/api/ott/rankings`);
}

// ── Drama Detail ───────────────────────────────────────────────────────────

export interface DramaDetail {
  id: number;
  title: string;
  ott_platform: string;
  ott_display_name: string;
  poster_url: string | null;
  poster_ipfs_cid: string | null;
  avg_rating: number;
  rating_count: number;
  rating_distribution: Record<string, number>;
  rank: number | null;
  rank_change: RankChange;
  is_active: boolean;
  recent_voters: { address: string; rating: number }[];
  contract_address: string;
  etherscan_url: string;
}

export async function fetchDramaDetail(id: number | string): Promise<DramaDetail> {
  return fetchJson<DramaDetail>(`${API_BASE}/api/dramas/${id}`);
}

// ── Admin API ──────────────────────────────────────────────────────────────

export interface AdminDrama {
  id: number;
  title: string;
  ott_platform: string;
  ott_display_name: string;
  poster_url: string | null;
  avg_rating: number;
  rating_count: number;
  is_active: boolean;
  blockchain_status: "pending" | "confirmed" | "failed";
  created_at: string;
}

export interface AdminDramaListResponse {
  data: AdminDrama[];
  pagination: { page: number; per_page: number; total: number };
}

async function fetchJsonAdmin<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Admin API error ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

export interface FetchAdminDramasOptions {
  search?: string;
  ott?: string;
  status?: "active" | "inactive" | "";
  page?: number;
  per_page?: number;
}

export async function fetchAdminDramas(
  token: string,
  opts: FetchAdminDramasOptions = {}
): Promise<AdminDramaListResponse> {
  const url = buildUrl("/api/admin/dramas", {
    search: opts.search,
    ott: opts.ott,
    status: opts.status,
    page: opts.page ?? 1,
    per_page: opts.per_page ?? 20,
  });
  return fetchJsonAdmin<AdminDramaListResponse>(url, token);
}

export async function fetchAdminNonce(address: string): Promise<{ nonce: string; timestamp: number }> {
  const res = await fetch(`${API_BASE}/api/admin/auth-nonce?address=${address}`);
  if (!res.ok) throw new Error("Failed to get nonce");
  return res.json() as Promise<{ nonce: string; timestamp: number }>;
}
