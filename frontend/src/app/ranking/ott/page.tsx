export default function OttRankingPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-headline-lg font-bold text-on-surface mb-2">
        OTT 플랫폼 인기 순위
      </h1>
      <p className="text-body-md text-on-surface-variant mb-8">
        OTT 플랫폼별 평균 별점 순위입니다.
      </p>
      {/* Implemented in Phase 8 */}
      <div className="glass-card rounded-2xl px-8 py-12 text-center">
        <span className="material-symbols-outlined text-outline text-3xl block mb-2">construction</span>
        <p className="text-label-lg text-on-surface-variant">
          OTT 순위는 Phase 8에서 구현됩니다.
        </p>
      </div>
    </div>
  );
}
