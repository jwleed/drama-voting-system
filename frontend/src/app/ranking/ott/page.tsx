import { OttRankingList } from "@/components/ott/OttRankingList";

export const metadata = {
  title: "OTT 플랫폼 인기 순위 — DRAMA STAR",
  description: "OTT 플랫폼별 평균 별점 순위. Netflix, Wavve, Disney+, Tving 비교",
};

export default function OttRankingPage() {
  return (
    <div className="px-4 md:px-20 py-12 max-w-5xl mx-auto">
      {/* Hero */}
      <div className="mb-10">
        <h1 className="text-[clamp(28px,5vw,48px)] leading-tight font-extrabold text-on-surface mb-2">
          OTT 플랫폼 인기 순위
        </h1>
        <p className="text-body-lg text-on-surface-variant">
          별점 기준 OTT 플랫폼 선호도 순위입니다
        </p>
      </div>

      {/* Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left: ranking list */}
        <div className="lg:col-span-2">
          <OttRankingList />
        </div>

        {/* Right: info card */}
        <div className="space-y-4">
          <div className="glass-card rounded-xl p-6">
            <h2 className="text-label-lg font-semibold text-on-surface-variant mb-4 uppercase tracking-wide">
              집계 기준
            </h2>
            <ul className="space-y-3 text-body-md text-on-surface-variant">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-primary text-base mt-0.5">check_circle</span>
                OTT 산하 전체 드라마의 별점 합산 / 참여자 수로 평균 계산
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-primary text-base mt-0.5">check_circle</span>
                Sepolia 블록체인에 기록된 검증된 평가만 반영
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-primary text-base mt-0.5">check_circle</span>
                동일 지갑 주소당 드라마별 1회 평가
              </li>
            </ul>
          </div>

          <div className="glass-card rounded-xl p-6">
            <h2 className="text-label-lg font-semibold text-on-surface-variant mb-4 uppercase tracking-wide">
              플랫폼
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: "Netflix",  color: "#E50914" },
                { name: "Wavve",    color: "#0056fb" },
                { name: "Disney+",  color: "#00A4E4" },
                { name: "Tving",    color: "#ff153c" },
              ].map((p) => (
                <div key={p.name} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="text-label-lg text-on-surface">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
