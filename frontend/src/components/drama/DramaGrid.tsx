"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { fetchDramas, Drama, DramaListResponse } from "@/lib/api";
import { useWallet } from "@/contexts/WalletContext";
import { DramaCard } from "./DramaCard";
import { SkeletonGrid } from "./SkeletonCard";

const OTT_FILTERS = [
  { key: "", label: "전체" },
  { key: "netflix",     label: "Netflix" },
  { key: "wavve",       label: "Wavve" },
  { key: "disney_plus", label: "Disney+" },
  { key: "tving",       label: "Tving" },
];

const PER_PAGE = 20;

export function DramaGrid() {
  const router = useRouter();
  const params = useSearchParams();
  const { status, address } = useWallet();

  const ottFilter = params.get("ott") ?? "";
  const sortOrder = (params.get("sort") as "popular" | "recent") ?? "popular";

  const [dramas, setDramas] = useState<Drama[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const walletConnected = status === "connected";
  const voter = walletConnected && address ? address : null;

  const load = useCallback(
    async (pageNum: number, append: boolean) => {
      try {
        if (pageNum === 1) setLoading(true);
        else setLoadingMore(true);
        setError(null);

        const res: DramaListResponse = await fetchDramas({
          ott: ottFilter || null,
          sort: sortOrder,
          page: pageNum,
          per_page: PER_PAGE,
          voter,
        });

        // API가 user_rating을 못 돌려줬을 때 localStorage 캐시로 보완
        const enriched = voter
          ? res.data.map((drama) => {
              if ((drama.user_rating ?? 0) > 0) return drama;
              const cached = parseFloat(
                localStorage.getItem(`rated_${drama.id}_${voter.toLowerCase()}`) || "0"
              );
              return cached > 0 ? { ...drama, user_rating: cached } : drama;
            })
          : res.data;

        setDramas((prev) => (append ? [...prev, ...enriched] : enriched));
        setTotal(res.pagination.total);
      } catch {
        setError("드라마 목록을 불러오지 못했습니다. 백엔드 서버를 확인하세요.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [ottFilter, sortOrder, voter]
  );

  // Reset + reload when filter/sort/wallet changes
  useEffect(() => {
    setPage(1);
    setDramas([]);
    load(1, false);
  }, [load]);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/?${next.toString()}`, { scroll: false });
  }

  function handleLoadMore() {
    const nextPage = page + 1;
    setPage(nextPage);
    load(nextPage, true);
  }

  const hasMore = dramas.length < total;

  return (
    <>
      {/* ── OTT Filter + Sort ─────────────────────────────────────────────── */}
      <section className="px-4 md:px-20 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          {/* OTT Tabs */}
          <div className="flex flex-wrap gap-2">
            {OTT_FILTERS.map(({ key, label }) => {
              const active = ottFilter === key;
              return (
                <button
                  key={key}
                  onClick={() => setParam("ott", key)}
                  className={`px-5 py-2 rounded-full font-semibold text-label-lg transition-all ${
                    active
                      ? "bg-primary-container text-on-primary shadow-lg"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-4 text-label-lg shrink-0">
            <button
              onClick={() => setParam("sort", "popular")}
              className={sortOrder === "popular" ? "text-primary font-bold" : "text-on-surface-variant hover:text-on-surface transition-colors"}
            >
              인기순
            </button>
            <span className="w-px h-3 bg-outline-variant/30" />
            <button
              onClick={() => setParam("sort", "recent")}
              className={sortOrder === "recent" ? "text-primary font-bold" : "text-on-surface-variant hover:text-on-surface transition-colors"}
            >
              최신 등록순
            </button>
          </div>
        </div>
      </section>

      {/* ── Drama Grid ────────────────────────────────────────────────────── */}
      <section className="px-4 md:px-20 pb-20">
        {loading ? (
          <SkeletonGrid count={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => load(1, false)} />
        ) : dramas.length === 0 ? (
          <EmptyState ottFilter={ottFilter} />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {dramas.map((drama) => (
                <DramaCard
                  key={drama.id}
                  drama={drama}
                  walletConnected={walletConnected}
                  onRate={() => router.push(`/drama/${drama.id}`)}
                />
              ))}
            </div>

            {/* Load more */}
            {hasMore && (
              <div className="mt-16 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-16 py-4 bg-surface-container-highest hover:bg-surface-variant text-primary font-bold rounded-full border border-white/5 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loadingMore ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      불러오는 중...
                    </>
                  ) : (
                    <>더 보기 ({dramas.length} / {total})</>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function EmptyState({ ottFilter }: { ottFilter: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <span className="material-symbols-outlined text-5xl text-outline">movie_off</span>
      <p className="text-headline-md font-bold text-on-surface">등록된 드라마가 없습니다</p>
      {ottFilter && (
        <p className="text-body-md text-on-surface-variant">
          선택한 OTT 플랫폼({ottFilter})에 드라마가 없습니다.
        </p>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <span className="material-symbols-outlined text-5xl text-error">error</span>
      <p className="text-body-md text-on-surface-variant max-w-sm">{message}</p>
      <button
        onClick={onRetry}
        className="px-6 py-2 rounded-full bg-primary-container text-on-primary font-semibold hover:opacity-90 transition-opacity"
      >
        다시 시도
      </button>
    </div>
  );
}
