"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { ethers } from "ethers";

const SEPOLIA_CHAIN_ID = parseInt(
  process.env.NEXT_PUBLIC_CHAIN_ID || "11155111",
  10
);

export type WalletStatus =
  | "not_installed"   // MetaMask not detected
  | "disconnected"    // MetaMask installed, no connected account
  | "connecting"      // eth_requestAccounts in progress
  | "connected";      // Account connected

interface WalletState {
  status: WalletStatus;
  address: string | null;
  chainId: number | null;
  isCorrectNetwork: boolean;
  provider: ethers.BrowserProvider | null;
}

interface WalletContextValue extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToSepolia: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function getInitialState(): WalletState {
  return {
    status: "disconnected",
    address: null,
    chainId: null,
    isCorrectNetwork: false,
    provider: null,
  };
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>(getInitialState);
  const ethereum = typeof window !== "undefined" ? (window as Window & { ethereum?: EthereumProvider }).ethereum : undefined;

  // Stable provider ref so event handlers don't close over stale provider
  const providerRef = useRef<ethers.BrowserProvider | null>(null);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const makeProvider = useCallback(() => {
    if (!ethereum) return null;
    const p = new ethers.BrowserProvider(ethereum, "any");
    providerRef.current = p;
    return p;
  }, [ethereum]);

  const buildState = useCallback(
    async (
      provider: ethers.BrowserProvider,
      address: string
    ): Promise<WalletState> => {
      const network = await provider.getNetwork();
      const chainId = Number(network.chainId);
      return {
        status: "connected",
        address,
        chainId,
        isCorrectNetwork: chainId === SEPOLIA_CHAIN_ID,
        provider,
      };
    },
    []
  );

  // ── Auto-restore on mount ────────────────────────────────────────────────

  useEffect(() => {
    if (!ethereum) {
      setState((s) => ({ ...s, status: "not_installed" }));
      return;
    }

    // Only restore if the user explicitly connected before (and didn't disconnect)
    if (typeof window !== "undefined" && localStorage.getItem("wallet_connected") !== "1") {
      return;
    }

    const provider = makeProvider()!;

    // eth_accounts (read-only, no popup) to restore previous session
    (ethereum.request({ method: "eth_accounts" }) as Promise<string[]>)
      .then(async (accounts) => {
        if (accounts.length > 0) {
          const st = await buildState(provider, accounts[0]);
          setState(st);
        } else {
          localStorage.removeItem("wallet_connected");
        }
      })
      .catch(() => {
        localStorage.removeItem("wallet_connected");
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── MetaMask event listeners ─────────────────────────────────────────────

  useEffect(() => {
    if (!ethereum) return;

    const handleAccountsChanged = async (accounts: string[]) => {
      if (accounts.length === 0) {
        // User disconnected from MetaMask side
        setState(getInitialState());
        return;
      }
      const provider = makeProvider()!;
      const st = await buildState(provider, accounts[0]);
      setState(st);
    };

    const handleChainChanged = async () => {
      if (!providerRef.current) return;
      try {
        const network = await providerRef.current.getNetwork();
        const chainId = Number(network.chainId);
        setState((s) =>
          s.status === "connected"
            ? { ...s, chainId, isCorrectNetwork: chainId === SEPOLIA_CHAIN_ID }
            : s
        );
      } catch {
        // Provider reset — rebuild
        const provider = makeProvider()!;
        setState((s) => {
          if (s.status === "connected" && s.address) return s;
          return { ...s, provider };
        });
      }
    };

    ethereum.on("accountsChanged", handleAccountsChanged as (args: unknown) => void);
    ethereum.on("chainChanged", handleChainChanged as () => void);

    return () => {
      ethereum.removeListener("accountsChanged", handleAccountsChanged as (args: unknown) => void);
      ethereum.removeListener("chainChanged", handleChainChanged as () => void);
    };
  }, [ethereum, makeProvider, buildState]);

  // ── Actions ──────────────────────────────────────────────────────────────

  const connect = useCallback(async () => {
    if (!ethereum) {
      window.open("https://metamask.io/download/", "_blank");
      return;
    }
    setState((s) => ({ ...s, status: "connecting" }));
    try {
      const provider = makeProvider()!;
      const accounts = (await ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      if (accounts.length === 0) throw new Error("No accounts returned");
      const st = await buildState(provider, accounts[0]);
      localStorage.setItem("wallet_connected", "1");
      setState(st);
    } catch (err) {
      console.error("Wallet connect error:", err);
      localStorage.removeItem("wallet_connected");
      setState(getInitialState());
    }
  }, [ethereum, makeProvider, buildState]);

  const disconnect = useCallback(() => {
    localStorage.removeItem("wallet_connected");
    setState(getInitialState());
  }, []);

  const switchToSepolia = useCallback(async () => {
    if (!ethereum) return;
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0x" + SEPOLIA_CHAIN_ID.toString(16) }],
      });
    } catch (err: unknown) {
      // 4902 = chain not added — add it
      if (isErrorWithCode(err) && err.code === 4902) {
        await ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: "0x" + SEPOLIA_CHAIN_ID.toString(16),
              chainName: "Sepolia Testnet",
              nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://rpc.sepolia.org"],
              blockExplorerUrls: ["https://sepolia.etherscan.io"],
            },
          ],
        });
      }
    }
  }, [ethereum]);

  return (
    <WalletContext.Provider
      value={{ ...state, connect, disconnect, switchToSepolia }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}

// ── Type helpers ─────────────────────────────────────────────────────────────

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on: (event: string, handler: (args: unknown) => void) => void;
  removeListener: (event: string, handler: (args: unknown) => void) => void;
}

function isErrorWithCode(err: unknown): err is { code: number } {
  return typeof err === "object" && err !== null && "code" in err;
}
