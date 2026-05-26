"use client";

import Image from "next/image";
import Link from "next/link";
import { Drama } from "@/lib/api";
import { RankBadge, RankChangeBadge } from "./RankBadge";
import { OttBadge } from "./OttBadge";

interface DramaCardProps {
  drama: Drama;
  onRate?: (drama: Drama) => void; // Phase 9 — rating modal
  walletConnected?: boolean;
}

export function DramaCard({ drama, onRate, walletConnected }: DramaCardProps) {
  const hasRated = (drama.user_rating ?? 0) > 0;
  const rated = drama.user_rating ?? 0;

  return (
    <div className="glass-card rounded-xl overflow-hidden group cursor-pointer">
      {/* Poster */}
      <Link href={`/drama/${drama.id}`}>
        <div className="relative aspect-[2/3] w-full overflow-hidden">
          {/* Shimmer behind image */}
          <div className="absolute inset-0 shimmer" />

          {drama.poster_url ? (
            <Image
              src={drama.poster_url}
              alt={drama.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-surface-container">
              <span className="material-symbols-outlined text-4xl text-on-surface-variant">
                movie
              </span>
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

          {/* OTT badge — top left */}
          <div className="absolute top-3 left-3">
            <OttBadge platform={drama.ott_platform} displayName={drama.ott_display_name} />
          </div>

          {/* Rank badge + change — top right */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
            <RankBadge rank={drama.rank} />
            <RankChangeBadge change={drama.rank_change} />
          </div>
        </div>
      </Link>

      {/* Card body */}
      <div className="p-4">
        <Link href={`/drama/${drama.id}`}>
          <h3 className="text-headline-md font-bold text-white mb-1 truncate hover:text-primary transition-colors">
            {drama.title}
          </h3>
        </Link>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-3">
          <span
            className="material-symbols-outlined text-[#FFD700] text-sm"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            star
          </span>
          <span className="text-label-lg font-semibold text-[#FFD700]">
            {drama.avg_rating > 0 ? drama.avg_rating.toFixed(1) : "—"}
          </span>
          <span className="text-xs text-on-surface-variant">
            ({drama.rating_count.toLocaleString()})
          </span>
        </div>

        {/* Rating button */}
        <RateButton
          walletConnected={walletConnected ?? false}
          hasRated={hasRated}
          rated={rated}
          onRate={() => onRate?.(drama)}
        />
      </div>
    </div>
  );
}

// ── Rate Button states ─────────────────────────────────────────────────────────

function RateButton({
  walletConnected,
  hasRated,
  rated,
  onRate,
}: {
  walletConnected: boolean;
  hasRated: boolean;
  rated: number;
  onRate: () => void;
}) {
  if (hasRated) {
    return (
      <button
        disabled
        className="w-full py-2 bg-surface-container border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg cursor-not-allowed"
      >
        평가 완료 ({rated}점★)
      </button>
    );
  }

  if (!walletConnected) {
    return (
      <button
        disabled
        title="지갑을 연결하세요"
        className="w-full py-2 bg-surface-container border border-outline-variant text-on-surface-variant rounded-full font-bold text-label-lg cursor-not-allowed opacity-60"
      >
        지갑을 연결하세요
      </button>
    );
  }

  return (
    <button
      onClick={onRate}
      className="w-full py-2 bg-[#3B82F6] text-white rounded-full font-bold text-label-lg hover:brightness-110 active:scale-95 transition-all"
    >
      별점 주기
    </button>
  );
}
