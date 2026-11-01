export const runtime = "edge";

import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { fetchDramaDetail } from "@/lib/api";
import { OttBadge } from "@/components/drama/OttBadge";
import { RankBadge, RankChangeBadge } from "@/components/drama/RankBadge";
import { RatingDistribution } from "@/components/drama/RatingDistribution";
import { DramaRatingSection } from "@/components/drama/DramaRatingSection";
import { shortAddress } from "@/lib/contract";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const drama = await fetchDramaDetail(id);
    return {
      title: `${drama.title} — DRAMA STAR`,
      description: `${drama.ott_display_name} 드라마 ${drama.title}의 별점과 평가를 확인하세요.`,
    };
  } catch {
    return { title: "드라마 상세 — DRAMA STAR" };
  }
}

const STAR_LABEL: Record<number, string> = {
  0.5: "최악이에요",
  1.0: "별로예요",
  1.5: "별로예요",
  2.0: "그냥 그래요",
  2.5: "그냥 그래요",
  3.0: "괜찮아요",
  3.5: "괜찮아요",
  4.0: "좋아요",
  4.5: "좋아요",
  5.0: "최고예요!",
};

export default async function DramaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let drama;
  try {
    drama = await fetchDramaDetail(id);
  } catch {
    notFound();
  }

  const totalVotes = Object.values(drama.rating_distribution).reduce((a, b) => a + b, 0);

  return (
    <div className="px-4 md:px-20 py-10 max-w-6xl mx-auto">
      {/* Back button */}
      <Link
        href="/"
        className="inline-flex items-center gap-1 text-on-surface-variant hover:text-on-surface transition-colors text-label-lg mb-8 group"
      >
        <span className="material-symbols-outlined text-base group-hover:-translate-x-1 transition-transform">
          arrow_back
        </span>
        목록으로
      </Link>

      {/* Main layout: poster + info */}
      <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-10 mb-12">
        {/* ── Left: Poster ────────────────────────────────────────────────────── */}
        <div className="mx-auto w-full max-w-[300px]">
          <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden glass-card">
            {drama.poster_url ? (
              <Image
                src={drama.poster_url}
                alt={drama.title}
                fill
                sizes="300px"
                className="object-cover"
                priority
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-surface-container">
                <span className="material-symbols-outlined text-6xl text-on-surface-variant">
                  movie
                </span>
              </div>
            )}

            {/* Rank overlay */}
            {drama.rank && (
              <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                <RankBadge rank={drama.rank} />
                <RankChangeBadge change={drama.rank_change} />
              </div>
            )}
          </div>
        </div>

        {/* ── Right: Info ─────────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-5">
          {/* OTT badge */}
          <OttBadge platform={drama.ott_platform} displayName={drama.ott_display_name} />

          {/* Title */}
          <h1 className="text-[clamp(24px,4vw,40px)] leading-tight font-extrabold text-on-surface">
            {drama.title}
          </h1>

          {/* Avg rating + count */}
          <div className="flex items-baseline gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className="material-symbols-outlined text-[#FFD700] text-3xl"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                star
              </span>
              <span className="text-4xl font-black text-[#FFD700]">
                {drama.avg_rating > 0 ? drama.avg_rating.toFixed(1) : "—"}
              </span>
            </div>
            <span className="text-on-surface-variant text-label-lg">
              {drama.rating_count.toLocaleString()}명 참여
            </span>
          </div>

          {/* Rating distribution */}
          {totalVotes > 0 && (
            <div className="glass-card rounded-xl p-4">
              <p className="text-label-sm text-on-surface-variant uppercase tracking-wide mb-3">
                별점 분포
              </p>
              <RatingDistribution
                distribution={drama.rating_distribution}
                total={totalVotes}
              />
            </div>
          )}

          {/* Rating section (client component) */}
          <div className="glass-card rounded-xl p-5">
            <p className="text-label-sm text-on-surface-variant uppercase tracking-wide mb-4">
              별점 평가
            </p>
            <DramaRatingSection
              dramaId={drama.id}
              dramaTitle={drama.title}
              ottDisplayName={drama.ott_display_name}
            />
          </div>

          {/* Etherscan link */}
          <a
            href={drama.etherscan_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-label-sm text-on-surface-variant hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-sm">open_in_new</span>
            스마트 컨트랙트 — Sepolia Etherscan
          </a>
        </div>
      </div>

      {/* ── Recent voters ─────────────────────────────────────────────────────── */}
      {drama.recent_voters.length > 0 && (
        <section>
          <h2 className="text-headline-md font-bold text-on-surface mb-5">
            최근 평가자
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {drama.recent_voters.map((voter, i) => (
              <div
                key={`${voter.address}-${i}`}
                className="glass-card rounded-xl px-4 py-3 flex items-center justify-between"
              >
                <a
                  href={`https://sepolia.etherscan.io/address/${voter.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-label-lg text-on-surface-variant hover:text-primary transition-colors"
                >
                  {shortAddress(voter.address)}
                </a>
                <div className="flex items-center gap-1">
                  <span
                    className="material-symbols-outlined text-[#FFD700] text-sm"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    star
                  </span>
                  <span className="text-label-sm font-semibold text-[#FFD700]">
                    {voter.rating}
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    {STAR_LABEL[voter.rating]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
