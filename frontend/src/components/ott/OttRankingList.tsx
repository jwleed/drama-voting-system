"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchOttRankings, OttRanking, OttRankingsResponse } from "@/lib/api";
import { OTT_DOT_COLORS } from "@/components/drama/OttBadge";
import { RankChange } from "@/lib/api";

const MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

function RankChangeInline({ change }: { change: RankChange }) {
  if (change === "NEW") return <span className="text-primary text-label-sm font-bold">NEW</span>;
  if (change === "UP") return <span className="text-[#00c853] text-label-sm font-bold flex items-center gap-0.5">▲ <span className="text-[10px]">UP</span></span>;
  if (change === "DOWN") return <span className="text-[#FF5252] text-label-sm font-bold flex items-center gap-0.5">▼ <span className="text-[10px]">DOWN</span></span>;
  return <span className="text-on-surface-variant text-label-sm">─</span>;
}

export function OttRankingList() {
  const [data, setData] = useState<OttRankingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOttRankings()
      .then(setData)
      .catch(() => setError("OTT 순위를 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card rounded-xl p-4 h-20 shimmer" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-card rounded-xl px-8 py-12 text-center">
        <span className="material-symbols-outlined text-error text-3xl block mb-2">error</span>
        <p className="text-body-md text-on-surface-variant">{error ?? "데이터를 불러올 수 없습니다."}</p>
      </div>
    );
  }

  if (data.data.length === 0) {
    return (
      <div className="glass-card rounded-xl px-8 py-12 text-center">
        <span className="material-symbols-outlined text-outline text-3xl block mb-2">leaderboard</span>
        <p className="text-body-md text-on-surface-variant">아직 평가 데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {data.data.map((ott) => (
          <OttRow key={ott.ott_platform} ott={ott} />
        ))}
      </div>

      {/* Total */}
      <div className="mt-8 glass-card rounded-xl px-6 py-4 flex items-center justify-between">
        <span className="text-label-lg text-on-surface-variant">전체 총 참여자 수</span>
        <span className="text-headline-md font-bold text-on-surface">
          {data.total_rating_count_all.toLocaleString()}명
        </span>
      </div>
    </>
  );
}

function OttRow({ ott }: { ott: OttRanking }) {
  const dotColor = OTT_DOT_COLORS[ott.ott_platform] ?? "#8e909a";
  const medal = MEDAL[ott.rank];

  return (
    <Link
      href={`/?ott=${ott.ott_platform}`}
      className="glass-card px-4 md:px-6 py-4 rounded-xl flex items-center gap-4 md:gap-6 group hover:bg-white/5 transition-all cursor-pointer block"
    >
      {/* Medal / rank */}
      <div className="w-12 h-12 flex items-center justify-center text-3xl shrink-0">
        {medal ?? <span className="text-headline-md font-black text-on-surface-variant">{ott.rank}</span>}
      </div>

      {/* Platform info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="w-3 h-3 rounded-full shrink-0"
            style={{ backgroundColor: dotColor, boxShadow: `0 0 8px ${dotColor}99` }}
          />
          <span className="text-headline-md font-bold text-on-surface truncate">
            {ott.ott_display_name}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-on-surface-variant text-label-sm">
            {ott.total_rating_count.toLocaleString()}명 참여
          </span>
          <span className="text-on-surface-variant text-label-sm">·</span>
          <span className="text-on-surface-variant text-label-sm">
            드라마 {ott.drama_count}편
          </span>
          <RankChangeInline change={ott.rank_change} />
        </div>
      </div>

      {/* Avg rating */}
      <div className="flex items-center gap-1 shrink-0">
        <span
          className="material-symbols-outlined text-[#FFD700]"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          star
        </span>
        <span className="text-headline-md font-bold text-[#FFD700]">
          {ott.avg_rating > 0 ? ott.avg_rating.toFixed(1) : "—"}
        </span>
      </div>

      {/* Arrow */}
      <button className="w-10 h-10 rounded-full border border-primary/20 flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors shrink-0">
        <span className="material-symbols-outlined text-base">chevron_right</span>
      </button>
    </Link>
  );
}
