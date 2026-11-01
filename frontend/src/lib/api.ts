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

export async function triggerSync(): Promise<void> {
  await fetch(`${API_BASE}/api/sync`, { method: "POST" }).catch(() => {});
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

export interface AdminDramaDetail extends AdminDrama {
  poster_ipfs_cid: string | null;
  updated_at: string;
}

export async function fetchAdminDramaDetail(
  token: string,
  id: number | string
): Promise<AdminDramaDetail> {
  return fetchJsonAdmin<AdminDramaDetail>(`${API_BASE}/api/admin/dramas/${id}`, token);
}

export async function uploadPoster(
  token: string,
  file: File
): Promise<{ cid: string; url: string }> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}/api/admin/upload/poster`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Upload failed (${res.status})`);
  }
  return res.json() as Promise<{ cid: string; url: string }>;
}

export async function createDrama(
  token: string,
  payload: { title: string; ott_platform: string; poster_ipfs_cid: string | null }
): Promise<{ id: number }> {
  const res = await fetch(`${API_BASE}/api/admin/dramas`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Create failed (${res.status})`);
  }
  return res.json() as Promise<{ id: number }>;
}

export async function updateDramaBlockchainStatus(
  token: string,
  id: number,
  blockchain_status: "confirmed" | "failed"
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/dramas/${id}/blockchain-status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ blockchain_status }),
  });
  if (!res.ok) throw new Error(`Status update failed (${res.status})`);
}

export async function updateDrama(
  token: string,
  id: number,
  payload: { title?: string; ott_platform?: string; poster_ipfs_cid?: string | null }
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/dramas/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Update failed (${res.status})`);
  }
}
