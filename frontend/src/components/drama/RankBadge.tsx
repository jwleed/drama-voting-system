import { RankChange } from "@/lib/api";

// ── Rank position badge (1위, 2위 …) ─────────────────────────────────────────

const RANK_STYLES: Record<number, string> = {
  1: "bg-[#FFD700] text-black",
  2: "bg-[#C0C0C0] text-black",
  3: "bg-[#CD7F32] text-white",
};

export function RankBadge({ rank }: { rank: number }) {
  const base = RANK_STYLES[rank] ?? "bg-white/10 backdrop-blur-sm text-white";
  return (
    <span className={`${base} font-black text-label-sm px-2 py-0.5 rounded-sm shadow-xl`}>
      {rank}위
    </span>
  );
}

// ── Rank change indicator (UP / DOWN / SAME / NEW) ────────────────────────────

export function RankChangeBadge({ change }: { change: RankChange }) {
  if (change === "NEW") {
    return (
      <span className="bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-primary font-bold">
        NEW
      </span>
    );
  }
  if (change === "UP") {
    return (
      <span className="flex items-center gap-0.5 bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-[#00E676] font-bold">
        <span
          className="material-symbols-outlined text-[12px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          arrow_drop_up
        </span>
      </span>
    );
  }
  if (change === "DOWN") {
    return (
      <span className="flex items-center gap-0.5 bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-[#FF5252] font-bold">
        <span
          className="material-symbols-outlined text-[12px]"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          arrow_drop_down
        </span>
      </span>
    );
  }
  return (
    <span className="bg-black/40 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] text-on-surface-variant font-bold">
      ─
    </span>
  );
}
