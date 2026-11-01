"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ethers } from "ethers";
import { useAdmin } from "@/contexts/AdminContext";
import { useWallet } from "@/contexts/WalletContext";
import { uploadPoster, createDrama, updateDramaBlockchainStatus } from "@/lib/api";
import { CONTRACT_ADDRESS, DRAMA_VOTING_ABI } from "@/lib/contract";
import { OttPillSelector } from "@/components/admin/OttPillSelector";
import { PosterUpload } from "@/components/admin/PosterUpload";
import { StepProgress } from "@/components/admin/StepProgress";

type RegisterStatus =
  | "form"
  | "uploading"
  | "inserting"
  | "registering"
  | "success"
  | "error";

export default function NewDramaPage() {
  const router = useRouter();
  const { status: adminStatus, authToken, signOut } = useAdmin();
  const { provider, isCorrectNetwork } = useWallet();

  // Form state
  const [title, setTitle] = useState("");
  const [ottPlatform, setOttPlatform] = useState("");
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);

  // Process state
  const [regStatus, setRegStatus] = useState<RegisterStatus>("form");
  const [currentStep, setCurrentStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);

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

  const isDirty = title.trim() !== "" || ottPlatform !== "" || posterFile !== null;
  const isValid = title.trim().length >= 1 && ottPlatform !== "" && posterFile !== null;
  const isProcessing = ["uploading", "inserting", "registering"].includes(regStatus);

  const handleCancel = () => {
    if (isDirty && regStatus === "form") {
      if (!confirm("작성 내용이 있습니다. 취소하시겠습니까?")) return;
    }
    router.push("/admin/dramas");
  };

  const handlePosterChange = (file: File, url: string) => {
    setPosterFile(file);
    setPosterPreview(url);
  };

  const handleRegister = async () => {
    if (!authToken) {
      setErrorMsg("관리자 인증이 필요합니다.");
      return;
    }
    if (!isValid) {
      setErrorMsg("드라마 제목, OTT 플랫폼, 포스터를 모두 입력해주세요.");
      return;
    }
    if (!provider || !isCorrectNetwork) {
      setErrorMsg("Sepolia 네트워크에 연결된 MetaMask가 필요합니다.");
      return;
    }

    setErrorMsg(null);
    let cid: string | null = null;
    let dramaId: number | null = null;

    // ── Step 2: IPFS upload ─────────────────────────────────────────────
    setRegStatus("uploading");
    setCurrentStep(2);
    try {
      const result = await uploadPoster(authToken, posterFile!);
      cid = result.cid;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "알 수 없는 오류";
      if (msg === "Unauthorized" || msg.includes("401")) {
        setErrorMsg("관리자 인증이 만료됐습니다. 재시도하면 다시 로그인 화면으로 이동합니다.");
      } else {
        setErrorMsg(`IPFS 업로드 실패: ${msg}`);
      }
      setRegStatus("error");
      setCurrentStep(1);
      return;
    }

    // ── Step 2→3: DB insert (pending) ───────────────────────────────────
    setRegStatus("inserting");
    try {
      const result = await createDrama(authToken, {
        title: title.trim(),
        ott_platform: ottPlatform,
        poster_ipfs_cid: cid,
      });
      dramaId = result.id;
      setCreatedId(dramaId);
    } catch (e) {
      setErrorMsg(
        `DB 등록 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`
      );
      setRegStatus("error");
      setCurrentStep(1);
      return;
    }

    // ── Step 3: contract.registerDrama() ────────────────────────────────
    setRegStatus("registering");
    setCurrentStep(3);
    try {
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        DRAMA_VOTING_ABI,
        signer
      );
      const tx = await (
        contract.registerDrama as (id: bigint) => Promise<ethers.TransactionResponse>
      )(BigInt(dramaId!));
      setTxHash(tx.hash);

      const receipt = await tx.wait();
      if (!receipt || receipt.status === 0) throw new Error("트랜잭션 실패");

      // Mark confirmed
      await updateDramaBlockchainStatus(authToken, dramaId!, "confirmed");

      setCurrentStep(4);
      setRegStatus("success");
    } catch (e) {
      // Mark failed in DB
      if (dramaId) {
        await updateDramaBlockchainStatus(authToken, dramaId, "failed").catch(
          () => {}
        );
      }

      const code = (e as Record<string, unknown>).code;
      if (code === "ACTION_REJECTED") {
        setErrorMsg("MetaMask에서 트랜잭션을 거부했습니다. 재시도하거나 취소하세요.");
      } else {
        setErrorMsg(
          `블록체인 등록 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`
        );
      }
      setRegStatus("error");
    }
  };

  const handleRetry = () => {
    if (!authToken) {
      signOut();
      router.push("/admin");
      return;
    }
    setRegStatus("form");
    setCurrentStep(1);
    setErrorMsg(null);
    setTxHash(null);
    setCreatedId(null);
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
        <span className="text-secondary">새 드라마 등록</span>
      </nav>

      <div className="max-w-[720px] mx-auto">
        <div className="glass-card rounded-xl p-8 shadow-2xl">
          {/* Step progress */}
          <StepProgress currentStep={currentStep} />

          {/* ── Success state ─────────────────────────────────────────── */}
          {regStatus === "success" && (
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
                드라마 등록 완료!
              </h2>
              <p className="text-body-md text-on-surface-variant mb-4">
                <span className="font-semibold text-on-surface">{title}</span>이
                블록체인에 성공적으로 등록됐습니다.
              </p>
              {txHash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-label-sm text-primary underline mb-6"
                >
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                  Etherscan에서 확인
                </a>
              )}
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => {
                    setTitle(""); setOttPlatform(""); setPosterFile(null);
                    setPosterPreview(null); handleRetry();
                  }}
                  className="px-6 py-3 rounded-full border border-outline text-on-surface-variant hover:bg-surface-container transition-colors"
                >
                  새 드라마 등록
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

          {/* ── Processing overlay ────────────────────────────────────── */}
          {isProcessing && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-5" />
              <h2 className="text-headline-md font-bold text-on-surface mb-2">
                {regStatus === "uploading"
                  ? "IPFS 업로드 중..."
                  : regStatus === "inserting"
                  ? "DB 등록 중..."
                  : "블록체인 등록 중..."}
              </h2>
              <p className="text-body-md text-on-surface-variant">
                {regStatus === "uploading"
                  ? "포스터 이미지를 IPFS에 업로드하고 있습니다."
                  : regStatus === "inserting"
                  ? "드라마 정보를 데이터베이스에 저장하고 있습니다."
                  : "MetaMask에서 트랜잭션을 승인해주세요."}
              </p>
              {txHash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-label-sm text-primary underline mt-4"
                >
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                  Etherscan 확인
                </a>
              )}
            </div>
          )}

          {/* ── Error state ───────────────────────────────────────────── */}
          {regStatus === "error" && (
            <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 flex items-start gap-3">
              <span className="material-symbols-outlined text-error shrink-0">error</span>
              <div className="flex-1">
                <p className="text-label-lg text-error font-semibold mb-1">등록 실패</p>
                <p className="text-label-sm text-error/80">{errorMsg}</p>
              </div>
              <button
                onClick={handleRetry}
                className="shrink-0 px-4 py-1.5 rounded-full border border-error/30 text-error text-label-sm hover:bg-error/10 transition-colors"
              >
                재시도
              </button>
            </div>
          )}

          {/* ── Form ─────────────────────────────────────────────────── */}
          {(regStatus === "form" || regStatus === "error") && (
            <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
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
                  onClick={handleRegister}
                  disabled={!isValid}
                  className={`flex items-center gap-2 px-8 py-3 rounded-full font-bold text-label-lg transition-all active:scale-95 ${
                    isValid
                      ? "bg-[#3B82F6] text-white hover:brightness-110 shadow-lg shadow-blue-500/20"
                      : "bg-surface-container-highest text-outline cursor-not-allowed"
                  }`}
                >
                  등록하기
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Info notice */}
        {(regStatus === "form" || regStatus === "error") && (
          <div className="mt-4 bg-secondary-container/10 border border-secondary-container/20 rounded-xl p-4 flex items-start gap-3">
            <span
              className="material-symbols-outlined text-secondary-container shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              info
            </span>
            <div className="text-label-lg text-on-surface-variant">
              등록 후 MetaMask 트랜잭션 서명이 필요합니다.
              <br />
              <span className="text-label-sm text-outline opacity-70">
                네트워크 수수료(Gas Fee)가 발생할 수 있습니다.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
