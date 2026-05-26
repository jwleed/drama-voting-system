export default async function DramaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <p className="text-on-surface-variant text-label-lg mb-4">드라마 #{id}</p>
      <div className="glass-card rounded-2xl px-8 py-12 text-center">
        <span className="material-symbols-outlined text-outline text-3xl block mb-2">construction</span>
        <p className="text-label-lg text-on-surface-variant">
          드라마 상세 페이지는 Phase 9에서 구현됩니다.
        </p>
      </div>
    </div>
  );
}
