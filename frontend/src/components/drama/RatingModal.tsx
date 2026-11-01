"use client";

import { useEffect } from "react";

interface RatingModalProps {
  title: string;
  ottDisplayName: string;
  selectedStars: number;
  onCancel: () => void;
  onConfirm: () => void;
}

const STAR_LABEL: Record<number, string> = {
  0.5: "최악이에요",
  1.0: "별로예요",
  1.5: "별로예요",
  2.0: "그냥 그래요",
  2.5: "그냥 그래요",
  3.0: "괜찮아요",
  3.5: "괜찮아요",
  4.0: "좋아요",
  4.5: "좋아요",
  5.0: "최고예요!",
};

function getStarState(star: number, display: number): "full" | "half" | "empty" {
  if (display >= star) return "full";
  if (display >= star - 0.5) return "half";
  return "empty";
}

export function RatingModal({
  title,
  ottDisplayName,
  selectedStars,
  onCancel,
  onConfirm,
}: RatingModalProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Panel */}
      <div className="relative w-full max-w-sm glass-card rounded-2xl p-6 shadow-2xl">
        <h2
          id="modal-title"
          className="text-headline-md font-bold text-on-surface mb-1"
        >
          별점 제출 확인
        </h2>
        <p className="text-label-sm text-on-surface-variant mb-5">
          {ottDisplayName} · {title}
        </p>

        {/* Stars display */}
        <div className="flex flex-col items-center gap-2 mb-5 py-4 bg-surface-container rounded-xl">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((s) => {
              const state = getStarState(s, selectedStars);
              return (
                <span
                  key={s}
                  className="material-symbols-outlined text-4xl"
                  style={{
                    fontVariationSettings: state === "full" ? "'FILL' 1" : "'FILL' 0",
                    color: state !== "empty" ? "#FFD700" : "rgba(255,255,255,0.15)",
                  }}
                >
                  {state === "half" ? "star_half" : "star"}
                </span>
              );
            })}
          </div>
          <p className="text-label-lg font-semibold text-on-surface">
            {selectedStars}점 — {STAR_LABEL[selectedStars]}
          </p>
        </div>

        {/* Warning */}
        <div className="flex items-start gap-2 mb-5 p-3 rounded-lg bg-error/10 border border-error/20">
          <span className="material-symbols-outlined text-error text-base mt-0.5 shrink-0">
            warning
          </span>
          <p className="text-label-sm text-error/90">
            한 번 제출하면 수정할 수 없습니다. 블록체인에 영구 기록됩니다.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-full border border-outline-variant text-on-surface-variant font-semibold text-label-lg hover:bg-surface-container transition-colors"
          >
            취소
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 rounded-full bg-primary text-on-primary font-bold text-label-lg hover:brightness-110 active:scale-95 transition-all"
          >
            제출하기
          </button>
        </div>
      </div>
    </div>
  );
}
