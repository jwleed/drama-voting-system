"use client";

export const runtime = "edge";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useAdmin } from "@/contexts/AdminContext";
import {
  fetchAdminDramaDetail,
  uploadPoster,
  updateDrama,
  AdminDramaDetail,
} from "@/lib/api";
import { OttPillSelector } from "@/components/admin/OttPillSelector";
import { PosterUpload } from "@/components/admin/PosterUpload";

type EditStatus = "loading" | "form" | "saving" | "success" | "error" | "not_found";

export default function EditDramaPage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { status: adminStatus, authToken } = useAdmin();

  // Original data
  const [original, setOriginal] = useState<AdminDramaDetail | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [ottPlatform, setOttPlatform] = useState("");
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  // Process state
  const [editStatus, setEditStatus] = useState<EditStatus>("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (
      adminStatus === "idle" ||
      adminStatus === "not_owner" ||
      adminStatus === "error"
    ) {
      router.push("/admin");
    }
  }, [adminStatus, router]);

  const loadDrama = useCallback(async () => {
    if (!authToken || !id) return;
    setEditStatus("loading");
    try {
      const drama = await fetchAdminDramaDetail(authToken, id);
      setOriginal(drama);
      setTitle(drama.title);
      setOttPlatform(drama.ott_platform);
      setEditStatus("form");
    } catch {
      setEditStatus("not_found");
    }
  }, [authToken, id]);

  useEffect(() => {
    if (adminStatus === "authenticated" && authToken) {
      loadDrama();
    }
  }, [adminStatus, authToken, loadDrama]);

  const isDirty =
    title !== (original?.title ?? "") ||
    ottPlatform !== (original?.ott_platform ?? "") ||
    posterFile !== null;

  const isValid = title.trim().length >= 1 && ottPlatform !== "";

  const handlePosterChange = (file: File, url: string) => {
    setPosterFile(file);
    setPosterPreview(url);
  };

  const handleCancel = () => {
    if (isDirty && editStatus === "form") {
      if (!confirm("수정 중인 내용이 있습니다. 취소하시겠습니까?")) return;
    }
    router.push("/admin/dramas");
  };

  const handleSave = async () => {
    if (!authToken || !original) return;
    if (!isValid) {
      setErrorMsg("드라마 제목과 OTT 플랫폼을 입력해주세요.");
      return;
    }

    setErrorMsg(null);
    setEditStatus("saving");

    try {
      let newCid: string | null | undefined = undefined;

      if (posterFile) {
        const result = await uploadPoster(authToken, posterFile);
        newCid = result.cid;
      }

      const payload: { title?: string; ott_platform?: string; poster_ipfs_cid?: string | null } = {};
      if (title.trim() !== original.title) payload.title = title.trim();
      if (ottPlatform !== original.ott_platform) payload.ott_platform = ottPlatform;
      if (newCid !== undefined) payload.poster_ipfs_cid = newCid;

      await updateDrama(authToken, original.id, payload);
      setEditStatus("success");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "알 수 없는 오류";
      if (msg === "Unauthorized" || msg.includes("401")) {
        setErrorMsg("관리자 인증이 만료됐습니다. 페이지를 나갔다가 다시 시도해주세요.");
      } else {
        setErrorMsg(`저장 실패: ${msg}`);
      }
      setEditStatus("error");
    }
  };

  if (adminStatus === "checking" || adminStatus === "signing") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <span className="material-symbols-outlined text-primary text-4xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (editStatus === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <span className="material-symbols-outlined text-primary text-4xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (editStatus === "not_found") {
    return (
      <div className="px-4 md:px-10 py-8 max-w-7xl">
        <div className="max-w-[720px] mx-auto text-center py-20">
          <span className="material-symbols-outlined text-outline text-6xl mb-4">
            movie_off
          </span>
          <p className="text-headline-sm text-on-surface-variant mb-6">
            드라마를 찾을 수 없습니다.
          </p>
          <Link
            href="/admin/dramas"
            className="px-6 py-3 rounded-full bg-primary text-on-primary font-bold hover:brightness-110 transition-all"
          >
            목록으로
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-10 py-8 max-w-7xl">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-label-sm text-outline">
        <span>관리자</span>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <Link href="/admin/dramas" className="hover:text-on-surface-variant transition-colors">
          드라마 관리
        </Link>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-secondary truncate max-w-[200px]">{original?.title ?? "수정"}</span>
      </nav>

      <div className="max-w-[720px] mx-auto">
        <div className="glass-card rounded-xl p-8 shadow-2xl">
          <h1 className="text-headline-md font-bold text-on-surface mb-8">
            드라마 수정
          </h1>

          {/* ── Success state ─────────────────────────────────────────── */}
          {editStatus === "success" && (
            <div className="text-center py-8">
              <div className="w-20 h-20 rounded-full bg-[#00c853]/20 flex items-center justify-center mx-auto mb-5">
                <span
                  className="material-symbols-outlined text-[#00c853] text-4xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  check_circle
                </span>
              </div>
              <h2 className="text-headline-md font-bold text-on-surface mb-2">
                수정 완료!
              </h2>
              <p className="text-body-md text-on-surface-variant mb-6">
                드라마 정보가 성공적으로 업데이트됐습니다.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setPosterFile(null);
                    setPosterPreview(null);
                    loadDrama();
                  }}
                  className="px-6 py-3 rounded-full border border-outline text-on-surface-variant hover:bg-surface-container transition-colors"
                >
                  계속 수정
                </button>
                <Link
                  href="/admin/dramas"
                  className="px-6 py-3 rounded-full bg-primary text-on-primary font-bold hover:brightness-110 transition-all"
                >
                  목록으로
                </Link>
              </div>
            </div>
          )}

          {/* ── Saving overlay ────────────────────────────────────────── */}
          {editStatus === "saving" && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-5" />
              <h2 className="text-headline-md font-bold text-on-surface mb-2">
                저장 중...
              </h2>
              <p className="text-body-md text-on-surface-variant">
                {posterFile ? "포스터를 IPFS에 업로드하고 저장 중입니다." : "변경 사항을 저장 중입니다."}
              </p>
            </div>
          )}

          {/* ── Error banner ──────────────────────────────────────────── */}
          {editStatus === "error" && errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 flex items-start gap-3">
              <span className="material-symbols-outlined text-error shrink-0">error</span>
              <div className="flex-1">
                <p className="text-label-lg text-error font-semibold mb-1">저장 실패</p>
                <p className="text-label-sm text-error/80">{errorMsg}</p>
              </div>
              <button
                onClick={() => { setEditStatus("form"); setErrorMsg(null); }}
                className="shrink-0 px-4 py-1.5 rounded-full border border-error/30 text-error text-label-sm hover:bg-error/10 transition-colors"
              >
                닫기
              </button>
            </div>
          )}

          {/* ── Form ─────────────────────────────────────────────────── */}
          {(editStatus === "form" || editStatus === "error") && (
            <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
              {/* Read-only stats */}
              {original && (
                <div className="flex gap-6 p-4 rounded-xl bg-surface-container-high/50 opacity-60">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-outline">lock</span>
                    <span className="text-label-sm text-outline">평균 평점</span>
                    <span className="text-label-lg font-semibold text-on-surface">
                      {original.avg_rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-outline">lock</span>
                    <span className="text-label-sm text-outline">평가 수</span>
                    <span className="text-label-lg font-semibold text-on-surface">
                      {original.rating_count.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* Title */}
              <div className="space-y-2">
                <label className="text-label-lg text-on-surface font-semibold">
                  드라마 제목 *
                </label>
                <input
                  type="text"
                  placeholder="드라마 제목을 입력하세요"
                  value={title}
                  maxLength={200}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-surface-container-high border border-white/5 rounded-xl px-4 py-3 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container/30 transition-all placeholder:text-outline"
                />
                <p className="text-label-sm text-outline text-right">{title.length}/200</p>
              </div>

              {/* OTT */}
              <div className="space-y-2">
                <label className="text-label-lg text-on-surface font-semibold">
                  OTT 플랫폼 *
                </label>
                <OttPillSelector value={ottPlatform} onChange={setOttPlatform} />
              </div>

              {/* Poster */}
              <PosterUpload
                file={posterFile}
                previewUrl={posterPreview}
                currentPosterUrl={original?.poster_url ?? null}
                onChange={handlePosterChange}
              />

              {/* Actions */}
              <div className="flex justify-end items-center gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-8 py-3 rounded-full text-label-lg border border-secondary text-secondary hover:bg-secondary/10 transition-colors active:scale-95"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!isValid || !isDirty}
                  className={`flex items-center gap-2 px-8 py-3 rounded-full font-bold text-label-lg transition-all active:scale-95 ${
                    isValid && isDirty
                      ? "bg-[#3B82F6] text-white hover:brightness-110 shadow-lg shadow-blue-500/20"
                      : "bg-surface-container-highest text-outline cursor-not-allowed"
                  }`}
                >
                  저장하기
                  <span className="material-symbols-outlined text-[18px]">save</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Off-chain notice */}
        {(editStatus === "form" || editStatus === "error") && (
          <div className="mt-4 bg-[#00c853]/5 border border-[#00c853]/20 rounded-xl p-4 flex items-start gap-3">
            <span
              className="material-symbols-outlined text-[#00c853] shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              info
            </span>
            <div className="text-label-lg text-on-surface-variant">
              포스터·제목·OTT 오프체인 수정이므로 가스비가 발생하지 않습니다.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
