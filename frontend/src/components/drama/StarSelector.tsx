"use client";

import { useState } from "react";

interface StarSelectorProps {
  value: number;       // 0, 0.5, 1.0, ..., 5.0
  onChange: (v: number) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: "text-2xl",
  md: "text-4xl",
  lg: "text-5xl",
};

function getStarState(star: number, display: number): "full" | "half" | "empty" {
  if (display >= star) return "full";
  if (display >= star - 0.5) return "half";
  return "empty";
}

export function StarSelector({ value, onChange, disabled, size = "md" }: StarSelectorProps) {
  const [hovered, setHovered] = useState(0);
  const display = hovered > 0 ? hovered : value;
  const textSize = SIZE_MAP[size];

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>, star: number) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeft = (e.clientX - rect.left) < rect.width / 2;
    setHovered(isLeft ? star - 0.5 : star);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>, star: number) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeft = (e.clientX - rect.left) < rect.width / 2;
    onChange(isLeft ? star - 0.5 : star);
  };

  return (
    <div
      className="flex gap-1"
      onMouseLeave={() => setHovered(0)}
      aria-label="별점 선택"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const state = getStarState(star, display);
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`${star}점`}
            onMouseMove={(e) => handleMouseMove(e, star)}
            onClick={(e) => handleClick(e, star)}
            className={`${textSize} leading-none transition-transform duration-100 ${
              disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:scale-110 active:scale-95"
            }`}
            style={{ color: state !== "empty" ? "#FFD700" : "rgba(255,255,255,0.15)" }}
          >
            <span
              className="material-symbols-outlined"
              style={{
                fontVariationSettings: state === "full" ? "'FILL' 1" : "'FILL' 0",
                fontSize: "inherit",
              }}
            >
              {state === "half" ? "star_half" : "star"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
