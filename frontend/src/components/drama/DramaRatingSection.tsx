"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useRouter } from "next/navigation";
import React from "react";
import { useWallet } from "@/contexts/WalletContext";
import { CONTRACT_ADDRESS, DRAMA_VOTING_ABI } from "@/lib/contract";
import { triggerSync } from "@/lib/api";
import { StarSelector } from "./StarSelector";
import { RatingModal } from "./RatingModal";
import { TxOverlay, TxState } from "./TxOverlay";

interface DramaRatingSectionProps {
  dramaId: number;
  dramaTitle: string;
  ottDisplayName: string;
  userRating?: number; // 0 or undefined = not rated; 0.5-5.0 = already rated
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

function classifyError(err: unknown): string {
  if (!err || typeof err !== "object") return "알 수 없는 오류가 발생했습니다.";
  const e = err as Record<string, unknown>;

  if (
    e.code === "ACTION_REJECTED" ||
    (e.info as Record<string, unknown> | undefined)?.error &&
      ((e.info as Record<string, unknown>).error as Record<string, unknown>)?.code === 4001
  ) {
    return "MetaMask에서 트랜잭션을 거부했습니다.";
  }

  const reason = (e.reason as string) || (e.message as string) || "";
  if (reason.toLowerCase().includes("already rated") || reason.toLowerCase().includes("already voted")) {
    return "이미 이 드라마에 별점을 남기셨습니다.";
  }

  if (reason.includes("insufficient funds") || reason.includes("gas")) {
    return "가스비가 부족합니다. Sepolia ETH 잔액을 확인해주세요.";
  }

  if (reason.includes("UNPREDICTABLE_GAS_LIMIT") || reason.includes("cannot estimate gas")) {
    return "트랜잭션 시뮬레이션 실패 — 이미 평가했거나 드라마가 비활성 상태일 수 있습니다.";
  }

  if (typeof e.message === "string" && e.message.length < 120) return e.message;
  return "트랜잭션 처리 중 오류가 발생했습니다.";
}

export function DramaRatingSection({
  dramaId,
  dramaTitle,
  ottDisplayName,
  userRating,
}: DramaRatingSectionProps) {
  const router = useRouter();
  const { status, address, isCorrectNetwork, provider, connect, switchToSepolia } = useWallet();
  const [selectedStars, setSelectedStars] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [txState, setTxState] = useState<TxState>({ status: "idle" });

  // 컨트랙트에서 직접 조회한 내 평가 (0 = 미평가, 0.5-5.0 = 평가 완료)
  const [contractRating, setContractRating] = useState<number>(0);
  const [ratingChecked, setRatingChecked] = useState<boolean>(false);
  const syncPromiseRef = React.useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (status !== "connected" || !address) {
      setContractRating(0);
      setRatingChecked(false);
      return;
    }

    // localStorage에서 이전 평가 이력 즉시 확인 → 깜빡임 없음
    const cacheKey = `rated_${dramaId}_${address.toLowerCase()}`;
    const cached = parseFloat(localStorage.getItem(cacheKey) || "0");
    if (cached > 0) {
      setContractRating(cached);
      setRatingChecked(true);
      return;
    }

    // 캐시 없으면 API → 없으면 블록체인 직접 확인
    setRatingChecked(false);
    let cancelled = false;
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "";

    const check = async () => {
      try {
        const res = await fetch(`${apiBase}/api/dramas/${dramaId}?voter=${encodeURIComponent(address)}`);
        const data = await res.json() as { user_rating?: number };
        if (cancelled) return;
        const rating = data.user_rating ?? 0;
        if (rating > 0) {
          setContractRating(rating);
          localStorage.setItem(cacheKey, String(rating));
          return;
        }
      } catch { /* ignore, fall through to chain check */ }

      // API에 없으면 블록체인 직접 확인 (DB sync 누락 대비)
      if (cancelled || !provider) return;
      try {
        const readContract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, provider);
        const raw = await (readContract.getUserRating as (id: bigint, addr: string) => Promise<bigint>)(
          BigInt(dramaId), address
        );
        const onChain = Number(raw);
        if (onChain > 0 && !cancelled) {
          const displayRating = onChain / 2; // 1-10 → 0.5-5.0
          setContractRating(displayRating);
          localStorage.setItem(cacheKey, String(displayRating));
          // DB sync 후 페이지 새로고침 → 평균 별점·OTT 랭킹 갱신
          triggerSync().then(() => { if (!cancelled) router.refresh(); }).catch(() => {});
        }
      } catch { /* 블록체인 조회 실패 시 미평가로 처리 */ }
    };

    check().finally(() => { if (!cancelled) setRatingChecked(true); });
    return () => { cancelled = true; };
  }, [status, address, dramaId, provider]);

  const ratedValue = contractRating > 0 ? contractRating : (userRating ?? 0);
  const alreadyRated = ratedValue > 0;

  const handleRate = () => {
    if (selectedStars === 0) return;
    setShowModal(true);
  };

  const handleConfirm = async () => {
    setShowModal(false);
    setTxState({ status: "waiting" });

    try {
      if (!provider) throw new Error("지갑이 연결되지 않았습니다.");

      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, signer);

      // 0.5-5.0 → 1-10 (on-chain integer scale)
      const onChainRating = Math.round(selectedStars * 2);

      const tx = await (contract.rateDrama as (a: bigint, b: number) => Promise<ethers.TransactionResponse>)(
        BigInt(dramaId),
        onChainRating
      );

      setTxState({ status: "submitted", txHash: tx.hash });

      const receipt = await tx.wait();

      if (!receipt || receipt.status === 0) {
        throw new Error("트랜잭션이 실패했습니다 (revert).");
      }

      // Fetch updated stats from contract (on-chain scale → display scale)
      const readContract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, provider);
      let updatedAvgRating: number | undefined;
      let updatedRatingCount: number | undefined;
      try {
        const stats = await (readContract.getDramaStats as (id: bigint) => Promise<[bigint, bigint]>)(BigInt(dramaId));
        const sum = Number(stats[0]);
        const count = Number(stats[1]);
        updatedRatingCount = count;
        // on-chain sum uses 1-10 scale → divide by 2 for display
        updatedAvgRating = count > 0 ? parseFloat((sum / count / 2).toFixed(1)) : 0;
      } catch {
        // Non-critical
      }

      // 평가 완료 → 로컬 상태 + localStorage 즉시 반영
      setContractRating(selectedStars);
      if (address) {
        localStorage.setItem(`rated_${dramaId}_${address.toLowerCase()}`, String(selectedStars));
      }

      // 백엔드 동기화 — close 전에 완료되도록 ref에 보관
      syncPromiseRef.current = triggerSync();

      setTxState({
        status: "success",
        txHash: tx.hash,
        updatedAvgRating,
        updatedRatingCount,
      });
    } catch (err) {
      setTxState({ status: "error", errorMsg: classifyError(err) });
    }
  };

  const handleClose = async () => {
    setTxState({ status: "idle" });
    if (txState.status === "success") {
      setSelectedStars(0);
      // sync 완료 대기 후 refresh → 닫으면 이미 반영된 상태
      await syncPromiseRef.current;
      router.refresh();
    }
  };

  // ── Wallet states ─────────────────────────────────────────────────────────

  if (status === "not_installed") {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 w-full py-3 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-semibold text-label-lg justify-center hover:bg-surface-container-high transition-colors"
      >
        <span className="material-symbols-outlined text-base">account_balance_wallet</span>
        MetaMask 설치하기
      </a>
    );
  }

  if (status === "disconnected" || status === "connecting") {
    return (
      <button
        onClick={connect}
        disabled={status === "connecting"}
        className="flex items-center gap-2 w-full py-3 rounded-full bg-primary text-on-primary font-bold text-label-lg justify-center hover:brightness-110 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status === "connecting" ? (
          <>
            <span className="w-4 h-4 rounded-full border-2 border-on-primary border-t-transparent animate-spin" />
            연결 중...
          </>
        ) : (
          <>
            <span className="material-symbols-outlined text-base">account_balance_wallet</span>
            지갑 연결 후 별점 주기
          </>
        )}
      </button>
    );
  }

  // 연결됐지만 온체인 평가 여부 조회 중 — "별점 주기" 먼저 표시 방지
  if (status === "connected" && isCorrectNetwork && !ratingChecked) {
    return (
      <div className="flex items-center justify-center w-full py-3 gap-2 text-on-surface-variant text-label-lg">
        <span className="w-4 h-4 rounded-full border-2 border-on-surface-variant border-t-transparent animate-spin" />
        확인 중...
      </div>
    );
  }

  if (status === "connected" && !isCorrectNetwork) {
    return (
      <button
        onClick={switchToSepolia}
        className="flex items-center gap-2 w-full py-3 rounded-full bg-error text-on-error font-bold text-label-lg justify-center hover:brightness-110 active:scale-95 transition-all"
      >
        <span className="material-symbols-outlined text-base">swap_horiz</span>
        Sepolia 네트워크로 전환
      </button>
    );
  }

  if (alreadyRated) {
    return (
      <div className="w-full py-3 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-bold text-label-lg text-center">
        평가 완료 ({ratedValue}점★) — 이미 평가하셨습니다
      </div>
    );
  }

  // ── Connected + correct network + not yet rated ────────────────────────────
  return (
    <>
      <div className="space-y-4">
        <div>
          <p className="text-label-sm text-on-surface-variant mb-2 uppercase tracking-wide">별점 선택</p>
          <StarSelector value={selectedStars} onChange={setSelectedStars} size="lg" />
          {selectedStars > 0 && (
            <p className="text-label-sm text-on-surface-variant mt-1">
              {STAR_LABEL[selectedStars]}
            </p>
          )}
        </div>

        <button
          onClick={handleRate}
          disabled={selectedStars === 0}
          className="w-full py-3 rounded-full bg-primary text-on-primary font-bold text-label-lg hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {selectedStars === 0 ? "별점을 선택해주세요" : `${selectedStars}점으로 제출하기`}
        </button>

        <p className="text-label-sm text-on-surface-variant text-center">
          {address?.slice(0, 6)}...{address?.slice(-4)} 으로 서명
        </p>
      </div>

      {showModal && (
        <RatingModal
          title={dramaTitle}
          ottDisplayName={ottDisplayName}
          selectedStars={selectedStars}
          onCancel={() => setShowModal(false)}
          onConfirm={handleConfirm}
        />
      )}

      <TxOverlay
        state={txState}
        dramaTitle={dramaTitle}
        selectedStars={selectedStars}
        onClose={handleClose}
      />
    </>
  );
}
