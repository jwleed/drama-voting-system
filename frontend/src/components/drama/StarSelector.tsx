"use client";

import { useState } from "react";

interface StarSelectorProps {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: "text-2xl",
  md: "text-4xl",
  lg: "text-5xl",
};

export function StarSelector({ value, onChange, disabled, size = "md" }: StarSelectorProps) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const textSize = SIZE_MAP[size];

  return (
    <div
      className="flex gap-1"
      onMouseLeave={() => setHovered(0)}
      aria-label="별점 선택"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          aria-label={`${star}점`}
          onClick={() => !disabled && onChange(star)}
          onMouseEnter={() => !disabled && setHovered(star)}
          className={`${textSize} leading-none transition-transform duration-100 ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:scale-125 active:scale-110"
          }`}
          style={{ color: star <= active ? "#FFD700" : "rgba(255,255,255,0.15)" }}
        >
          <span
            className="material-symbols-outlined"
            style={{
              fontVariationSettings: star <= active ? "'FILL' 1" : "'FILL' 0",
              fontSize: "inherit",
            }}
          >
            star
          </span>
        </button>
      ))}
    </div>
  );
}
