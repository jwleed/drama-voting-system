"use client";

interface OttPillSelectorProps {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

const OTT_OPTIONS = [
  { value: "netflix",     label: "Netflix"  },
  { value: "wavve",       label: "Wavve"    },
  { value: "disney_plus", label: "Disney+"  },
  { value: "tving",       label: "Tving"    },
  { value: "other",       label: "기타"      },
];

export function OttPillSelector({ value, onChange, disabled }: OttPillSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {OTT_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`px-5 py-2 rounded-full text-label-lg font-semibold border transition-all active:scale-95 ${
              active
                ? "bg-[#3B82F6] text-white border-transparent"
                : "bg-surface-container-high text-on-surface-variant border-white/5 hover:bg-surface-container-highest"
            } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
