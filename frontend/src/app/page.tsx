import { Suspense } from "react";
import { DramaGrid } from "@/components/drama/DramaGrid";
import { SkeletonGrid } from "@/components/drama/SkeletonCard";

export default function HomePage() {
  return (
    <>
      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="hero-gradient px-4 md:px-20 py-16 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-[clamp(32px,6vw,48px)] leading-tight font-extrabold text-on-surface mb-4 tracking-tight">
            OTT 오리지널 드라마 별점 랭킹
          </h1>
          <p className="text-body-lg text-on-surface-variant max-w-2xl mx-auto">
            좋아하는 드라마에 별점을 주고 전 세계 유저들과 함께 리얼타임 순위를 확인하세요.
          </p>
        </div>
      </section>

      {/* ── Drama list (filter + grid) — needs Suspense for useSearchParams ── */}
      <Suspense
        fallback={
          <div className="px-4 md:px-20 py-8">
            <SkeletonGrid count={8} />
          </div>
        }
      >
        <DramaGrid />
      </Suspense>
    </>
  );
}
