export default function HomePage() {
  return (
    <div className="hero-gradient min-h-[calc(100vh-80px)] flex flex-col items-center justify-center px-4 py-20 text-center">
      {/* Hero */}
      <div className="mb-6 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-label-lg text-on-surface-variant">
        <span className="material-symbols-outlined text-tertiary text-base">star</span>
        블록체인 별점 랭킹 시스템
      </div>

      <h1 className="text-display-lg font-extrabold text-on-surface mb-4 tracking-tight">
        OTT 오리지널 드라마<br />
        <span className="text-primary">별점 랭킹</span>
      </h1>
      <p className="text-body-lg text-on-surface-variant max-w-xl mb-10">
        좋아하는 드라마에 별점을 주고 순위를 확인하세요.<br />
        평가 기록은 Sepolia 블록체인에 영구 보존됩니다.
      </p>

      {/* Stat cards placeholder */}
      <div className="grid grid-cols-3 gap-4 max-w-lg w-full mb-12">
        {[
          { icon: "movie", label: "등록 드라마", value: "—" },
          { icon: "star", label: "총 평가 수", value: "—" },
          { icon: "devices", label: "OTT 플랫폼", value: "4" },
        ].map((s) => (
          <div key={s.label} className="glass-card rounded-xl p-4 flex flex-col items-center gap-1">
            <span className="material-symbols-outlined text-primary text-2xl">{s.icon}</span>
            <span className="text-headline-md font-bold text-on-surface">{s.value}</span>
            <span className="text-label-sm text-on-surface-variant">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Coming soon note — replaced in Phase 8 */}
      <div className="glass-card rounded-2xl px-8 py-6 max-w-sm text-center">
        <span className="material-symbols-outlined text-outline text-3xl block mb-2">construction</span>
        <p className="text-label-lg text-on-surface-variant">
          드라마 목록은 Phase 8에서 구현됩니다.
        </p>
      </div>
    </div>
  );
}
