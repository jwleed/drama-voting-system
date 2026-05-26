const OTT_STYLES: Record<string, { bg: string; label: string }> = {
  netflix:    { bg: "bg-[#E50914]",  label: "NETFLIX" },
  wavve:      { bg: "bg-[#0056fb]",  label: "WAVVE" },
  disney_plus:{ bg: "bg-[#00A4E4]",  label: "DISNEY+" },
  tving:      { bg: "bg-[#ff153c]",  label: "TVING" },
  other:      { bg: "bg-surface-container-high", label: "OTHER" },
};

export const OTT_DOT_COLORS: Record<string, string> = {
  netflix:    "#E50914",
  wavve:      "#0056fb",
  disney_plus:"#0063be",
  tving:      "#ff153c",
  other:      "#8e909a",
};

interface OttBadgeProps {
  platform: string;
  displayName?: string;
  size?: "sm" | "md";
}

export function OttBadge({ platform, displayName, size = "sm" }: OttBadgeProps) {
  const style = OTT_STYLES[platform] ?? OTT_STYLES.other;
  const label = displayName?.toUpperCase() ?? style.label;
  return (
    <span
      className={`${style.bg} text-white font-bold shadow-lg rounded ${
        size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-3 py-1"
      }`}
    >
      {label}
    </span>
  );
}
