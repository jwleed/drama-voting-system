"use client";

import { useRef, useState, DragEvent, ChangeEvent } from "react";
import Image from "next/image";

interface PosterUploadProps {
  file: File | null;
  previewUrl: string | null;
  currentPosterUrl?: string | null;
  onChange: (file: File, previewUrl: string) => void;
  disabled?: boolean;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function PosterUpload({
  file,
  previewUrl,
  currentPosterUrl,
  onChange,
  disabled,
}: PosterUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const validate = (f: File): string | null => {
    if (!ALLOWED_TYPES.includes(f.type)) return "JPG, PNG, WebP만 지원합니다.";
    if (f.size > MAX_BYTES) return "파일 크기는 5MB 이하여야 합니다.";
    return null;
  };

  const processFile = (f: File) => {
    const err = validate(f);
    if (err) { setFileError(err); return; }
    setFileError(null);
    const url = URL.createObjectURL(f);
    onChange(f, url);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
    e.target.value = "";
  };

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {/* Drop zone */}
      <div className="space-y-2">
        <label className="text-label-lg text-on-surface font-semibold">
          포스터 이미지 *
        </label>
        <div
          role="button"
          tabIndex={0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => e.key === "Enter" && !disabled && inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-3 transition-all cursor-pointer group ${
            dragOver
              ? "border-primary bg-primary/5"
              : "border-outline-variant hover:border-primary-container"
          } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <span
            className="material-symbols-outlined text-primary text-5xl group-hover:scale-110 transition-transform"
            style={{ fontVariationSettings: "'FILL' 0" }}
          >
            cloud_upload
          </span>
          <div className="text-center">
            <p className="text-body-md text-on-surface">
              {dragOver ? "여기에 놓으세요" : "이미지를 드래그하거나 클릭하여 업로드"}
            </p>
            <p className="text-label-sm text-outline mt-1">JPG, PNG, WebP / 최대 5MB</p>
          </div>
          {file && (
            <p className="text-label-sm text-primary font-semibold">{file.name}</p>
          )}
        </div>
        {fileError && (
          <p className="text-label-sm text-error">{fileError}</p>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          className="hidden"
          disabled={disabled}
        />
      </div>

      {/* Preview */}
      <div className="space-y-2">
        <label className="text-label-lg text-on-surface font-semibold">미리보기</label>
        <div className="aspect-[2/3] bg-surface-container-high rounded-xl border border-white/5 overflow-hidden flex flex-col items-center justify-center text-outline gap-2 relative">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="포스터 미리보기"
              fill
              className="object-cover"
              sizes="200px"
            />
          ) : currentPosterUrl ? (
            <Image
              src={currentPosterUrl}
              alt="현재 포스터"
              fill
              className="object-cover opacity-70"
              sizes="200px"
            />
          ) : (
            <>
              <span className="material-symbols-outlined text-3xl">image</span>
              <span className="text-label-sm px-4 text-center">
                업로드 시 미리보기가 표시됩니다
              </span>
            </>
          )}
        </div>
        {currentPosterUrl && !previewUrl && (
          <p className="text-label-sm text-outline-variant text-center">현재 포스터</p>
        )}
      </div>
    </div>
  );
}
