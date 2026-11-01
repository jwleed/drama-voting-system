interface RatingDistributionProps {
  distribution: Record<string, number>;
  total: number;
}

export function RatingDistribution({ distribution, total }: RatingDistributionProps) {
  const stars = [5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0, 1.5, 1.0, 0.5];

  return (
    <div className="space-y-1">
      {stars.map((star) => {
        const key = star.toFixed(1);
        const count = distribution[key] ?? 0;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={key} className="flex items-center gap-2">
            <span className="text-label-sm text-on-surface-variant w-6 shrink-0 text-right">{key}</span>
            <span
              className="material-symbols-outlined text-[#FFD700] shrink-0"
              style={{ fontVariationSettings: "'FILL' 1", fontSize: "12px" }}
            >
              star
            </span>
            <div className="flex-1 h-1.5 bg-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-[#FFD700] rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-label-sm text-on-surface-variant w-6 text-right shrink-0">
              {count > 0 ? count : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
