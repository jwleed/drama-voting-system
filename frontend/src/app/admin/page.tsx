"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAdmin } from "@/contexts/AdminContext";
import { useWallet } from "@/contexts/WalletContext";

export default function AdminPage() {
  const router = useRouter();
  const { status: walletStatus, connect, address, isCorrectNetwork, switchToSepolia } = useWallet();
  const { status: adminStatus, errorMsg, checkAndSign } = useAdmin();

  // Auto-redirect if already authenticated
  useEffect(() => {
    if (adminStatus === "authenticated") {
      router.push("/admin/dramas");
    }
  }, [adminStatus, router]);

  // Auto-check when wallet connects — only on Sepolia
  useEffect(() => {
    if (walletStatus === "connected" && isCorrectNetwork && adminStatus === "idle") {
      checkAndSign();
    }
  }, [walletStatus, isCorrectNetwork, adminStatus, checkAndSign]);

  const isChecking =
    adminStatus === "checking" || adminStatus === "signing";

  return (
    <div className="flex-grow flex items-center justify-center px-4 py-20 relative overflow-hidden">
      {/* Atmospheric background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Auth card */}
      <div className="relative w-full max-w-[480px] glass-card rounded-xl p-16 flex flex-col items-center text-center shadow-2xl">
        {/* Lock icon */}
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
          <span
            className="material-symbols-outlined text-[48px] text-secondary"
            style={{ fontVariationSettings: "'wght' 300, 'FILL' 0" }}
          >
            lock
          </span>
        </div>

        {/* Heading */}
        <h1 className="text-headline-lg font-bold text-on-surface mb-2">
          관리자 페이지
        </h1>
        <p className="text-body-md text-on-surface-variant mb-10 max-w-[320px]">
          스마트 컨트랙트의 Owner 지갑 주소에만 접근이 허용됩니다.
        </p>

        <hr className="w-full border-t border-white/10 mb-10" />

        {/* Error message */}
        {errorMsg && (
          <div className="w-full flex items-start gap-2 mb-6 p-3 rounded-lg bg-error/10 border border-error/20 text-left">
            <span className="material-symbols-outlined text-error text-base mt-0.5 shrink-0">
              warning
            </span>
            <p className="text-label-sm text-error">{errorMsg}</p>
          </div>
        )}

        {/* MetaMask auth button */}
        {walletStatus === "not_installed" ? (
          <a
            href="https://metamask.io/download/"
            target="_blank"
            rel="noopener noreferrer"
            className="group w-full flex items-center justify-center gap-4 py-4 px-10 rounded-full border-2 border-[#E2761B]/30 hover:border-[#E2761B] hover:bg-[#E2761B]/5 transition-all duration-300 cursor-pointer"
          >
            <span className="text-label-lg font-bold text-on-surface">
              MetaMask 설치하기
            </span>
          </a>
        ) : walletStatus === "disconnected" || walletStatus === "connecting" ? (
          <button
            onClick={connect}
            disabled={walletStatus === "connecting"}
            className="group w-full flex items-center justify-center gap-4 py-4 px-10 rounded-full border-2 border-[#E2761B]/30 hover:border-[#E2761B] hover:bg-[#E2761B]/5 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-60"
          >
            <MetaMaskIcon />
            <span className="text-label-lg font-bold text-on-surface">
              {walletStatus === "connecting" ? "MetaMask 요청 중..." : "MetaMask로 관리자 인증"}
            </span>
          </button>
        ) : walletStatus === "connected" && !isCorrectNetwork ? (
          <div className="w-full space-y-3">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <span className="material-symbols-outlined text-amber-400 text-base shrink-0">warning</span>
              <p className="text-label-sm text-amber-300">
                Sepolia 테스트넷으로 전환해야 관리자 인증이 가능합니다.
              </p>
            </div>
            <button
              onClick={switchToSepolia}
              className="group w-full flex items-center justify-center gap-3 py-4 px-10 rounded-full border-2 border-amber-500/40 hover:border-amber-400 hover:bg-amber-500/10 transition-all duration-300 cursor-pointer active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-amber-400">swap_horiz</span>
              <span className="text-label-lg font-bold text-amber-300">
                Sepolia로 전환하기
              </span>
            </button>
          </div>
        ) : adminStatus === "not_owner" ? (
          <div className="w-full py-4 px-6 rounded-full border border-error/30 text-label-lg font-bold text-error text-center">
            Owner 지갑이 아닙니다
          </div>
        ) : (
          <button
            onClick={checkAndSign}
            disabled={isChecking}
            className="group w-full flex items-center justify-center gap-4 py-4 px-10 rounded-full border-2 border-[#E2761B]/30 hover:border-[#E2761B] hover:bg-[#E2761B]/5 transition-all duration-300 cursor-pointer active:scale-[0.98] disabled:opacity-60"
          >
            <MetaMaskIcon />
            <span className="text-label-lg font-bold text-on-surface">
              {adminStatus === "signing" ? "MetaMask에서 서명해주세요..." : "MetaMask로 관리자 인증"}
            </span>
          </button>
        )}

        {/* Divider */}
        <div className="w-full flex items-center gap-4 my-8">
          <div className="flex-grow h-px bg-white/5" />
          <span className="text-label-sm text-outline-variant">또는</span>
          <div className="flex-grow h-px bg-white/5" />
        </div>

        {/* Status info */}
        <p className="text-label-sm text-on-surface-variant mb-4 opacity-80">
          이미 지갑이 연결된 경우 Owner 여부를 자동으로 확인합니다.
        </p>

        {/* Checking spinner */}
        {isChecking && (
          <div className="flex items-center gap-2 bg-surface-container-low px-6 py-3 rounded-full border border-white/5">
            <span className="material-symbols-outlined text-primary text-[20px] animate-spin">
              progress_activity
            </span>
            <span className="text-label-lg text-primary">
              {adminStatus === "checking" ? "Owner 확인 중..." : "서명 대기 중..."}
            </span>
          </div>
        )}

        {address && !isChecking && (
          <p className="text-label-sm text-outline-variant mt-2">
            연결됨: {address.slice(0, 6)}...{address.slice(-4)}
          </p>
        )}

        {/* Footer note */}
        <p className="mt-16 text-label-sm text-outline-variant">
          Owner 주소가 아닌 경우 접근이 차단됩니다.
        </p>
      </div>
    </div>
  );
}

function MetaMaskIcon() {
  return (
    <svg
      className="w-6 h-6 shrink-0"
      viewBox="0 0 318.6 318.6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <polygon fill="#E2761B" stroke="#E2761B" strokeLinecap="round" strokeLinejoin="round" points="274.1,35.5 174.6,109.4 193,65.8 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="44.4,35.5 143.1,110.1 125.6,65.8 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="238.3,206.8 211.8,247.4 268.5,263 284.8,207.7 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="33.9,207.7 50.1,263 106.8,247.4 80.3,206.8 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="103.6,138.2 87.8,162.1 144.1,164.6 142.1,104.1 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="214.9,138.2 175.9,103.4 174.6,164.6 230.8,162.1 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="106.8,247.4 140.6,230.9 111.4,208.1 " />
      <polygon fill="#E4761B" stroke="#E4761B" strokeLinecap="round" strokeLinejoin="round" points="177.9,230.9 211.8,247.4 207.1,208.1 " />
    </svg>
  );
}
