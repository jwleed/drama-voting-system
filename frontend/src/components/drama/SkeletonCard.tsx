export function SkeletonCard() {
  return (
    <div className="glass-card rounded-xl overflow-hidden">
      <div className="relative aspect-[2/3] w-full shimmer" />
      <div className="p-4 space-y-3">
        <div className="h-5 w-3/4 rounded shimmer" />
        <div className="flex items-center gap-2">
          <div className="h-4 w-8 rounded shimmer" />
          <div className="h-4 w-16 rounded shimmer" />
        </div>
        <div className="h-9 w-full rounded-full shimmer" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
