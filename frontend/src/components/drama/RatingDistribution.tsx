interface RatingDistributionProps {
  distribution: Record<string, number>;
  total: number;
}

export function RatingDistribution({ distribution, total }: RatingDistributionProps) {
  return (
    <div className="space-y-1.5">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = distribution[String(star)] ?? 0;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={star} className="flex items-center gap-2">
            <span className="text-label-sm text-on-surface-variant w-3 shrink-0">{star}</span>
            <span
              className="material-symbols-outlined text-[#FFD700] shrink-0"
              style={{ fontVariationSettings: "'FILL' 1", fontSize: "14px" }}
            >
              star
            </span>
            <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FFD700] rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-label-sm text-on-surface-variant w-8 text-right shrink-0">
              {count > 0 ? count : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
