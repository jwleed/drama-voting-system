"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/contexts/WalletContext";
import { useAdmin } from "@/contexts/AdminContext";
import { shortAddress } from "@/lib/contract";
import { useState } from "react";

export default function Header() {
  const pathname = usePathname();
  const { status, address, isCorrectNetwork, connect, disconnect, switchToSepolia } =
    useWallet();
  const { isOwner } = useAdmin();
  const [showDropdown, setShowDropdown] = useState(false);

  const navItems = [
    { href: "/", label: "드라마 순위" },
    { href: "/ranking/ott", label: "OTT 순위" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full flex justify-between items-center px-4 md:px-20 h-20 bg-background/60 backdrop-blur-md border-b border-white/5">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 cursor-pointer active:scale-95 transition-transform select-none">
        <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center">
          <span className="material-symbols-outlined text-on-primary-container text-xl">
            star
          </span>
        </div>
        <span className="text-on-surface font-bold text-lg tracking-tight hidden sm:block">
          DRAMA<span className="text-primary"> STAR</span>
        </span>
      </Link>

      {/* Navigation */}
      <nav className="hidden md:flex items-center gap-1">
        {navItems.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-4 py-2 rounded-lg text-label-lg transition-colors ${
                active
                  ? "bg-surface-container text-primary"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Wallet area */}
      <div className="flex items-center gap-2">
        {isOwner && (
          <Link
            href="/admin"
            className="flex items-center gap-1 px-3 py-2 rounded-lg bg-primary-container/40 text-on-primary-container text-label-lg font-semibold hover:bg-primary-container/60 transition-colors"
          >
            <span className="material-symbols-outlined text-base">admin_panel_settings</span>
            <span className="hidden sm:inline">관리자</span>
          </Link>
        )}
        <NetworkBadge isCorrectNetwork={isCorrectNetwork} status={status} />
        <WalletButton
          status={status}
          address={address}
          isCorrectNetwork={isCorrectNetwork}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          onConnect={connect}
          onDisconnect={disconnect}
          onSwitchNetwork={switchToSepolia}
        />
      </div>
    </header>
  );
}

// ── Network badge ─────────────────────────────────────────────────────────────

function NetworkBadge({
  status,
  isCorrectNetwork,
}: {
  status: string;
  isCorrectNetwork: boolean;
}) {
  if (status !== "connected") return null;
  return (
    <span
      className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full text-label-sm font-semibold ${
        isCorrectNetwork
          ? "bg-green-900/40 text-green-400 border border-green-800/50"
          : "bg-red-900/40 text-red-400 border border-red-800/50"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isCorrectNetwork ? "bg-green-400" : "bg-red-400"
        }`}
      />
      Sepolia
    </span>
  );
}

// ── Wallet button ─────────────────────────────────────────────────────────────

interface WalletButtonProps {
  status: string;
  address: string | null;
  isCorrectNetwork: boolean;
  showDropdown: boolean;
  setShowDropdown: (v: boolean) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onSwitchNetwork: () => void;
}

function WalletButton({
  status,
  address,
  isCorrectNetwork,
  showDropdown,
  setShowDropdown,
  onConnect,
  onDisconnect,
  onSwitchNetwork,
}: WalletButtonProps) {
  if (status === "not_installed") {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="px-3 py-2 rounded-lg bg-surface-container-high text-on-surface-variant text-label-lg hover:bg-surface-container-highest transition-colors flex items-center gap-1"
      >
        <span className="material-symbols-outlined text-base">wallet</span>
        <span className="hidden sm:inline">MetaMask 설치</span>
      </a>
    );
  }

  if (status === "connecting") {
    return (
      <button
        disabled
        className="px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-container text-label-lg flex items-center gap-2 opacity-70 cursor-not-allowed"
      >
        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        연결 중...
      </button>
    );
  }

  if (status === "disconnected") {
    return (
      <button
        onClick={onConnect}
        className="px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-container text-label-lg font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center gap-1"
      >
        <span className="material-symbols-outlined text-base">account_balance_wallet</span>
        <span className="hidden sm:inline">지갑 연결</span>
      </button>
    );
  }

  // Connected
  if (!isCorrectNetwork) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-label-lg text-on-surface-variant hidden sm:block">
          {address ? shortAddress(address) : ""}
        </span>
        <button
          onClick={onSwitchNetwork}
          className="px-3 py-2 rounded-lg bg-error-container text-error text-label-lg font-semibold hover:opacity-90 transition-opacity flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-base">warning</span>
          <span className="hidden sm:inline">Sepolia로 전환</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest transition-colors text-label-lg"
      >
        <span className="w-2 h-2 rounded-full bg-green-400" />
        <span className="text-on-surface">
          {address ? shortAddress(address) : ""}
        </span>
        <span className="material-symbols-outlined text-base text-on-surface-variant">
          {showDropdown ? "expand_less" : "expand_more"}
        </span>
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowDropdown(false)}
          />
          {/* Dropdown */}
          <div className="absolute right-0 top-full mt-2 w-48 bg-surface-container-high border border-outline-variant rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant">
              <p className="text-label-sm text-on-surface-variant">연결된 지갑</p>
              <p className="text-label-lg text-on-surface font-mono truncate">
                {address}
              </p>
            </div>
            <button
              onClick={() => {
                onDisconnect();
                setShowDropdown(false);
              }}
              className="w-full flex items-center gap-2 px-4 py-3 text-label-lg text-error hover:bg-error-container/20 transition-colors"
            >
              <span className="material-symbols-outlined text-base">logout</span>
              연결 해제
            </button>
          </div>
        </>
      )}
    </div>
  );
}
