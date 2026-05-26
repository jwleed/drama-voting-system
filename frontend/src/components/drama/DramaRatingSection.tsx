"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { useWallet } from "@/contexts/WalletContext";
import { CONTRACT_ADDRESS, DRAMA_VOTING_ABI } from "@/lib/contract";
import { StarSelector } from "./StarSelector";
import { RatingModal } from "./RatingModal";
import { TxOverlay, TxState } from "./TxOverlay";

interface DramaRatingSectionProps {
  dramaId: number;
  dramaTitle: string;
  ottDisplayName: string;
  userRating?: number; // 0 or undefined = not rated; 1-5 = already rated
}

function classifyError(err: unknown): string {
  if (!err || typeof err !== "object") return "알 수 없는 오류가 발생했습니다.";
  const e = err as Record<string, unknown>;

  // User rejected
  if (
    e.code === "ACTION_REJECTED" ||
    (e.info as Record<string, unknown> | undefined)?.error &&
      ((e.info as Record<string, unknown>).error as Record<string, unknown>)?.code === 4001
  ) {
    return "MetaMask에서 트랜잭션을 거부했습니다.";
  }

  // Already rated (contract revert)
  const reason = (e.reason as string) || (e.message as string) || "";
  if (reason.toLowerCase().includes("already rated") || reason.toLowerCase().includes("already voted")) {
    return "이미 이 드라마에 별점을 남기셨습니다.";
  }

  // Gas or insufficient funds
  if (reason.includes("insufficient funds") || reason.includes("gas")) {
    return "가스비가 부족합니다. Sepolia ETH 잔액을 확인해주세요.";
  }

  // Unpredictable gas / estimation failed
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
  const { status, address, isCorrectNetwork, provider, connect, switchToSepolia } = useWallet();
  const [selectedStars, setSelectedStars] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [txState, setTxState] = useState<TxState>({ status: "idle" });

  const alreadyRated = (userRating ?? 0) > 0;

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

      const tx = await (contract.rateDrama as (a: bigint, b: number) => Promise<ethers.TransactionResponse>)(
        BigInt(dramaId),
        selectedStars
      );

      setTxState({ status: "submitted", txHash: tx.hash });

      const receipt = await tx.wait();

      if (!receipt || receipt.status === 0) {
        throw new Error("트랜잭션이 실패했습니다 (revert).");
      }

      // Fetch updated stats from contract
      const readContract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, provider);
      let updatedAvgRating: number | undefined;
      let updatedRatingCount: number | undefined;
      try {
        const stats = await (readContract.getDramaStats as (id: bigint) => Promise<[bigint, bigint]>)(BigInt(dramaId));
        const sum = Number(stats[0]);
        const count = Number(stats[1]);
        updatedRatingCount = count;
        updatedAvgRating = count > 0 ? parseFloat((sum / count).toFixed(1)) : 0;
      } catch {
        // Non-critical — overlay still shows success without updated numbers
      }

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

  const handleClose = () => {
    setTxState({ status: "idle" });
    if (txState.status === "success") {
      setSelectedStars(0);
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
        평가 완료 ({userRating}점★) — 이미 평가하셨습니다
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
              {["", "별로예요", "그냥 그래요", "괜찮아요", "좋아요", "최고예요!"][selectedStars]}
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
