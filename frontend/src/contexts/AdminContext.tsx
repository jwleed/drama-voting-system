"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ethers } from "ethers";
import { useWallet } from "./WalletContext";
import { CONTRACT_ADDRESS, DRAMA_VOTING_ABI } from "@/lib/contract";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
const TOKEN_KEY = "ds_admin_token";
const EXPIRY_KEY = "ds_admin_expiry";
const TOKEN_TTL_MS = 23 * 60 * 60 * 1000; // 23 hours

export type AdminStatus =
  | "idle"
  | "checking"   // calling contract.owner()
  | "not_owner"  // connected but not the owner
  | "signing"    // MetaMask signMessage in progress
  | "authenticated"
  | "error";

interface AdminContextValue {
  status: AdminStatus;
  isOwner: boolean;
  authToken: string | null;
  errorMsg: string | null;
  checkAndSign: () => Promise<void>;
  signOut: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function loadStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(EXPIRY_KEY);
  if (!token || !expiry) return null;
  if (Date.now() > Number(expiry)) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRY_KEY);
    return null;
  }
  return token;
}

function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRY_KEY, String(Date.now() + TOKEN_TTL_MS));
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { status: walletStatus, address, provider, isCorrectNetwork } = useWallet();
  const [status, setStatus] = useState<AdminStatus>("idle");
  const [isOwner, setIsOwner] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Restore token from localStorage on mount
  useEffect(() => {
    const stored = loadStoredToken();
    if (stored) {
      setAuthToken(stored);
      setStatus("authenticated");
    }
  }, []);

  // Lightweight owner check — no signing, just contract.owner() read
  useEffect(() => {
    if (walletStatus !== "connected" || !isCorrectNetwork || !address || !provider) {
      setIsOwner(false);
      return;
    }
    const contract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, provider);
    (contract.owner as () => Promise<string>)()
      .then((owner) => setIsOwner(owner.toLowerCase() === address.toLowerCase()))
      .catch(() => setIsOwner(false));
  }, [walletStatus, isCorrectNetwork, address, provider]);

  // When wallet disconnects, clear token
  useEffect(() => {
    if (walletStatus === "disconnected") {
      clearToken();
      setAuthToken(null);
      setStatus("idle");
    }
  }, [walletStatus]);

  // Periodically check if stored token has expired and reset state
  useEffect(() => {
    const id = setInterval(() => {
      if (status === "authenticated" && !loadStoredToken()) {
        clearToken();
        setAuthToken(null);
        setStatus("idle");
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [status]);

  const checkAndSign = useCallback(async () => {
    if (!provider || !address) {
      setErrorMsg("지갑을 먼저 연결해주세요.");
      return;
    }

    // 1. Check stored token
    const stored = loadStoredToken();
    if (stored) {
      setAuthToken(stored);
      setStatus("authenticated");
      return;
    }

    // 2. Verify ownership via contract.owner()
    setStatus("checking");
    setErrorMsg(null);
    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, provider);
      const owner = await (contract.owner as () => Promise<string>)();
      if (owner.toLowerCase() !== address.toLowerCase()) {
        setStatus("not_owner");
        setErrorMsg("접근 권한이 없습니다. 관리자 지갑으로 연결하세요.");
        return;
      }
    } catch {
      setStatus("error");
      setErrorMsg("컨트랙트 Owner 확인 중 오류가 발생했습니다.");
      return;
    }

    // 3. Get nonce from backend
    setStatus("signing");
    let nonce: string;
    let timestamp: number;
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/auth-nonce?address=${address}`
      );
      if (!res.ok) throw new Error("Nonce fetch failed");
      const data = (await res.json()) as { nonce: string; timestamp: number };
      nonce = data.nonce;
      timestamp = data.timestamp;
    } catch {
      setStatus("error");
      setErrorMsg("인증 서버 연결에 실패했습니다.");
      return;
    }

    // 4. Sign message with MetaMask
    try {
      const signer = await provider.getSigner();
      const message = `Admin Auth\nTimestamp: ${timestamp}\nNonce: ${nonce}`;
      const signature = await signer.signMessage(message);
      const token = `${timestamp}:${nonce}:${signature}`;
      saveToken(token);
      setAuthToken(token);
      setStatus("authenticated");
    } catch {
      setStatus("idle");
      setErrorMsg("MetaMask 서명이 거부됐습니다.");
    }
  }, [provider, address]);

  const signOut = useCallback(() => {
    clearToken();
    setAuthToken(null);
    setStatus("idle");
    setErrorMsg(null);
  }, []);

  return (
    <AdminContext.Provider
      value={{ status, isOwner, authToken, errorMsg, checkAndSign, signOut }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
