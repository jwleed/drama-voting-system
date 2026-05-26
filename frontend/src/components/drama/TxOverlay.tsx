"use client";

import { ETHERSCAN_BASE } from "@/lib/contract";

export type TxStatus = "idle" | "waiting" | "submitted" | "success" | "error";

export interface TxState {
  status: TxStatus;
  txHash?: string;
  errorMsg?: string;
  updatedAvgRating?: number;
  updatedRatingCount?: number;
}

interface TxOverlayProps {
  state: TxState;
  dramaTitle: string;
  selectedStars: number;
  onClose: () => void;
}

export function TxOverlay({ state, dramaTitle, selectedStars, onClose }: TxOverlayProps) {
  if (state.status === "idle") return null;

  const txUrl = state.txHash
    ? `${ETHERSCAN_BASE}/tx/${state.txHash}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop — non-clickable during pending states */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={
          state.status === "success" || state.status === "error"
            ? onClose
            : undefined
        }
      />

      <div className="relative w-full max-w-sm glass-card rounded-2xl p-8 shadow-2xl text-center">
        {/* ── waiting ── */}
        {state.status === "waiting" && (
          <>
            <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-5" />
            <h3 className="text-headline-md font-bold text-on-surface mb-2">
              MetaMask 확인 대기 중
            </h3>
            <p className="text-body-md text-on-surface-variant">
              MetaMask 창에서 트랜잭션을 승인해주세요.
            </p>
          </>
        )}

        {/* ── submitted ── */}
        {state.status === "submitted" && (
          <>
            <div className="w-16 h-16 rounded-full border-4 border-tertiary border-t-transparent animate-spin mx-auto mb-5" />
            <h3 className="text-headline-md font-bold text-on-surface mb-2">
              블록체인 기록 중
            </h3>
            <p className="text-body-md text-on-surface-variant mb-4">
              트랜잭션이 제출됐습니다. 완료될 때까지 기다려주세요.
            </p>
            {txUrl && (
              <a
                href={txUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-label-sm text-primary underline"
              >
                <span className="material-symbols-outlined text-sm">open_in_new</span>
                Etherscan에서 확인
              </a>
            )}
          </>
        )}

        {/* ── success ── */}
        {state.status === "success" && (
          <>
            <div className="w-16 h-16 rounded-full bg-[#00c853]/20 flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-[#00c853] text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                check_circle
              </span>
            </div>
            <h3 className="text-headline-md font-bold text-on-surface mb-2">
              별점 기록 완료!
            </h3>
            <p className="text-body-md text-on-surface-variant mb-4">
              <span className="font-semibold text-on-surface">{dramaTitle}</span>에{" "}
              <span className="text-[#FFD700] font-bold">{selectedStars}점★</span> 평가가
              블록체인에 영구 기록됐습니다.
            </p>
            {state.updatedAvgRating !== undefined && (
              <div className="bg-surface-container rounded-xl p-4 mb-5">
                <p className="text-label-sm text-on-surface-variant mb-1">현재 평균 별점</p>
                <div className="flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-[#FFD700] text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="text-2xl font-black text-[#FFD700]">
                    {state.updatedAvgRating.toFixed(1)}
                  </span>
                  <span className="text-label-sm text-on-surface-variant ml-1">
                    ({state.updatedRatingCount?.toLocaleString()}명)
                  </span>
                </div>
              </div>
            )}
            {txUrl && (
              <a
                href={txUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-label-sm text-primary underline mb-5 block"
              >
                <span className="material-symbols-outlined text-sm">open_in_new</span>
                Etherscan에서 확인
              </a>
            )}
            <button
              onClick={onClose}
              className="w-full py-3 rounded-full bg-primary text-on-primary font-bold text-label-lg hover:brightness-110 transition-all"
            >
              확인
            </button>
          </>
        )}

        {/* ── error ── */}
        {state.status === "error" && (
          <>
            <div className="w-16 h-16 rounded-full bg-error/20 flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-error text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                error
              </span>
            </div>
            <h3 className="text-headline-md font-bold text-on-surface mb-2">
              트랜잭션 실패
            </h3>
            <p className="text-body-md text-on-surface-variant mb-5">
              {state.errorMsg ?? "알 수 없는 오류가 발생했습니다."}
            </p>
            <button
              onClick={onClose}
              className="w-full py-3 rounded-full border border-outline-variant text-on-surface-variant font-semibold text-label-lg hover:bg-surface-container transition-colors"
            >
              닫기
            </button>
          </>
        )}
      </div>
    </div>
  );
}
