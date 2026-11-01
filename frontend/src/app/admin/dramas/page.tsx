"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ethers } from "ethers";
import { useAdmin } from "@/contexts/AdminContext";
import { useWallet } from "@/contexts/WalletContext";
import { fetchAdminDramas, AdminDrama, updateDramaBlockchainStatus, triggerSync } from "@/lib/api";
import { CONTRACT_ADDRESS, DRAMA_VOTING_ABI } from "@/lib/contract";
import { OttBadge } from "@/components/drama/OttBadge";

export default function AdminDramasPage() {
  const router = useRouter();
  const { status: adminStatus, authToken, checkAndSign } = useAdmin();
  const { provider, isCorrectNetwork } = useWallet();

  const [dramas, setDramas] = useState<AdminDrama[]>([]);
  const [pagination, setPagination] = useState({ page: 1, per_page: 20, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [ottFilter, setOttFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const [page, setPage] = useState(1);

  // Toggle active state
  const [toggling, setToggling] = useState<number | null>(null);

  // Re-register on blockchain
  const [registering, setRegistering] = useState<number | null>(null);

  // Redirect to auth if not authenticated
  useEffect(() => {
    if (adminStatus === "idle" || adminStatus === "not_owner" || adminStatus === "error") {
      router.push("/admin");
    }
  }, [adminStatus, router]);

  const loadDramas = useCallback(async () => {
    if (!authToken) return;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAdminDramas(authToken, {
        search: search || undefined,
        ott: ottFilter || undefined,
        status: statusFilter || undefined,
        page,
        per_page: 20,
      });
      setDramas(result.data);
      setPagination(result.pagination);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "목록 불러오기 실패";
      if (msg.includes("401") || msg.includes("403")) {
        // Token may have expired — re-authenticate
        await checkAndSign();
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [authToken, search, ottFilter, statusFilter, page, checkAndSign]);

  useEffect(() => {
    if (adminStatus === "authenticated" && authToken) {
      loadDramas();
    }
  }, [adminStatus, authToken, loadDramas]);

  const handleReRegister = async (drama: AdminDrama) => {
    if (!provider || !isCorrectNetwork) {
      alert("Sepolia 네트워크에 연결된 지갑이 필요합니다.");
      return;
    }
    if (!confirm(`"${drama.title}" 을 새 컨트랙트에 등록하시겠습니까?\n\nMetaMask에서 트랜잭션을 승인해야 합니다.`)) return;

    setRegistering(drama.id);
    try {
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, signer);
      const tx = await (contract.registerDrama as (id: bigint) => Promise<ethers.TransactionResponse>)(BigInt(drama.id));
      await tx.wait();
      await loadDramas();
    } catch (err) {
      const e = err as Record<string, unknown>;
      if (e.code === "ACTION_REJECTED") {
        alert("MetaMask에서 트랜잭션을 거부했습니다.");
      } else {
        // 이미 컨트랙트에 등록된 경우 → DB 상태만 confirmed로 업데이트
        const reason = String((e.reason ?? e.message ?? ""));
        if (reason.toLowerCase().includes("already registered") && authToken) {
          try {
            await updateDramaBlockchainStatus(authToken, drama.id, "confirmed");
            await loadDramas();
          } catch {
            alert("DB 상태 업데이트에 실패했습니다.");
          }
        } else {
          alert("트랜잭션 처리 중 오류가 발생했습니다.");
        }
      }
    } finally {
      setRegistering(null);
    }
  };

  const handleToggleActive = async (drama: AdminDrama) => {
    if (!provider || !isCorrectNetwork) {
      alert("Sepolia 네트워크에 연결된 지갑이 필요합니다.");
      return;
    }
    const action = drama.is_active ? "비활성화(숨김)" : "활성화";
    if (!confirm(`"${drama.title}"을 ${action}하시겠습니까?\n\nMetaMask에서 트랜잭션을 승인해야 합니다.`)) {
      return;
    }

    setToggling(drama.id);
    try {
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, DRAMA_VOTING_ABI, signer);
      const tx = await (contract.setDramaActive as (id: bigint, active: boolean) => Promise<ethers.TransactionResponse>)(
        BigInt(drama.id),
        !drama.is_active
      );
      await tx.wait();
      await triggerSync();
      await loadDramas();
    } catch (err) {
      const e = err as Record<string, unknown>;
      if (e.code === "ACTION_REJECTED") {
        alert("MetaMask에서 트랜잭션을 거부했습니다.");
      } else {
        alert("트랜잭션 처리 중 오류가 발생했습니다.");
      }
    } finally {
      setToggling(null);
    }
  };

  const totalPages = Math.ceil(pagination.total / pagination.per_page);

  if (adminStatus === "checking" || adminStatus === "signing") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <span className="material-symbols-outlined text-primary text-4xl animate-spin block mb-3">
            progress_activity
          </span>
          <p className="text-on-surface-variant">관리자 인증 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 md:px-10 py-8 max-w-7xl">
      {/* Breadcrumb */}
      <nav className="mb-4">
        <ol className="flex items-center gap-2 text-label-sm text-outline">
          <li>관리자</li>
          <li>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          </li>
          <li className="text-on-surface-variant">드라마 관리</li>
        </ol>
      </nav>

      {/* Header + Register button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h1 className="text-headline-lg font-bold text-on-surface">드라마 관리</h1>
        <Link
          href="/admin/dramas/new"
          className="flex items-center justify-center gap-2 bg-[#3B82F6] text-white font-bold px-6 py-3 rounded-full hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20 active:scale-95"
        >
          <span className="material-symbols-outlined">add</span>
          드라마 등록
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        {/* Search */}
        <div className="relative flex-1 min-w-[280px]">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">
            search
          </span>
          <input
            type="text"
            placeholder="드라마 제목 검색..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-12 pr-4 py-3 rounded-xl text-on-surface placeholder:text-outline/50 bg-white/[0.03] border border-white/10 focus:bg-white/[0.07] focus:border-primary-container outline-none transition-all"
          />
        </div>

        {/* OTT filter */}
        <div className="relative min-w-[160px]">
          <select
            value={ottFilter}
            onChange={(e) => { setOttFilter(e.target.value); setPage(1); }}
            className="w-full appearance-none px-4 py-3 rounded-xl text-on-surface cursor-pointer bg-white/[0.03] border border-white/10 focus:border-primary-container outline-none"
          >
            <option value="">전체 OTT</option>
            <option value="netflix">Netflix</option>
            <option value="wavve">Wavve</option>
            <option value="disney_plus">Disney+</option>
            <option value="tving">Tving</option>
          </select>
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none">
            expand_more
          </span>
        </div>

        {/* Status filter */}
        <div className="relative min-w-[160px]">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as "" | "active" | "inactive"); setPage(1); }}
            className="w-full appearance-none px-4 py-3 rounded-xl text-on-surface cursor-pointer bg-white/[0.03] border border-white/10 focus:border-primary-container outline-none"
          >
            <option value="">전체 상태</option>
            <option value="active">활성</option>
            <option value="inactive">비활성</option>
          </select>
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none">
            expand_more
          </span>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/20 text-error text-label-lg flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}

      {/* Table */}
      <div className="glass-card rounded-2xl overflow-hidden mb-8 border border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-outline text-label-lg border-b border-white/5">
                <th className="px-6 py-4 font-bold">ID</th>
                <th className="px-6 py-4 font-bold">드라마 제목</th>
                <th className="px-6 py-4 font-bold">OTT</th>
                <th className="px-6 py-4 font-bold">평균 별점</th>
                <th className="px-6 py-4 font-bold">참여자 수</th>
                <th className="px-6 py-4 font-bold">상태</th>
                <th className="px-6 py-4 font-bold">체인</th>
                <th className="px-6 py-4 font-bold text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-6 py-4">
                        <div className="h-4 bg-white/5 rounded shimmer w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : dramas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-16 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-3xl block mb-2">movie_off</span>
                    등록된 드라마가 없습니다.
                  </td>
                </tr>
              ) : (
                dramas.map((drama) => (
                  <DramaRow
                    key={drama.id}
                    drama={drama}
                    toggling={toggling === drama.id}
                    registering={registering === drama.id}
                    onToggle={() => handleToggleActive(drama)}
                    onReRegister={() => handleReRegister(drama)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-outline hover:text-primary transition-all disabled:opacity-40"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const p = i + 1;
            return (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold transition-all ${
                  page === p
                    ? "bg-primary text-on-primary shadow-lg shadow-primary/20"
                    : "glass-card text-on-surface-variant hover:text-primary"
                }`}
              >
                {p}
              </button>
            );
          })}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="w-10 h-10 flex items-center justify-center rounded-lg glass-card text-outline hover:text-primary transition-all disabled:opacity-40"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </div>
      )}
    </div>
  );
}

function DramaRow({
  drama,
  toggling,
  registering,
  onToggle,
  onReRegister,
}: {
  drama: AdminDrama;
  toggling: boolean;
  registering: boolean;
  onToggle: () => void;
  onReRegister: () => void;
}) {
  return (
    <tr className="hover:bg-white/[0.03] transition-colors hover:translate-x-1">
      <td className="px-6 py-4 text-on-surface-variant font-medium">{drama.id}</td>
      <td className="px-6 py-4 font-bold text-on-surface max-w-[200px] truncate">
        {drama.title}
      </td>
      <td className="px-6 py-4">
        <OttBadge platform={drama.ott_platform} displayName={drama.ott_display_name} />
      </td>
      <td className="px-6 py-4">
        {drama.avg_rating > 0 ? (
          <div className="flex items-center gap-1.5 text-[#FFD700]">
            <span
              className="material-symbols-outlined text-[18px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              star
            </span>
            <span className="font-bold">{drama.avg_rating.toFixed(1)}</span>
          </div>
        ) : (
          <span className="text-outline">—</span>
        )}
      </td>
      <td className="px-6 py-4 text-on-surface-variant">
        {drama.rating_count.toLocaleString()}
      </td>
      <td className="px-6 py-4">
        {drama.is_active ? (
          <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-xs font-bold border border-green-500/20">
            활성
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-white/5 text-outline text-xs font-bold border border-white/10">
            비활성
          </span>
        )}
      </td>
      <td className="px-6 py-4">
        {drama.blockchain_status === "confirmed" ? (
          <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-bold border border-blue-500/20">
            등록됨
          </span>
        ) : drama.blockchain_status === "pending" ? (
          <span className="px-3 py-1 rounded-full bg-yellow-500/10 text-yellow-400 text-xs font-bold border border-yellow-500/20">
            대기중
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 text-xs font-bold border border-red-500/20">
            실패
          </span>
        )}
      </td>
      <td className="px-6 py-4">
        <div className="flex justify-center gap-3">
          {/* Edit */}
          <Link
            href={`/admin/dramas/${drama.id}/edit`}
            className="p-2 rounded-lg hover:bg-white/10 text-outline hover:text-primary transition-all"
            title="수정"
          >
            <span className="material-symbols-outlined text-[20px]">edit</span>
          </Link>

          {/* Re-register on blockchain (pending only) */}
          {drama.blockchain_status === "pending" && (
            <button
              onClick={onReRegister}
              disabled={registering}
              title="블록체인에 등록"
              className="p-2 rounded-lg hover:bg-white/10 text-yellow-400 hover:text-yellow-300 transition-all disabled:opacity-40"
            >
              {registering ? (
                <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
              ) : (
                <span className="material-symbols-outlined text-[20px]">link</span>
              )}
            </button>
          )}

          {/* Toggle active */}
          <button
            onClick={onToggle}
            disabled={toggling || drama.blockchain_status !== "confirmed"}
            title={drama.is_active ? "비활성화(숨김)" : "활성화"}
            className={`p-2 rounded-lg hover:bg-white/10 text-outline transition-all disabled:opacity-40 ${
              drama.is_active ? "hover:text-error" : "hover:text-green-400"
            }`}
          >
            {toggling ? (
              <span className="material-symbols-outlined text-[20px] animate-spin">
                progress_activity
              </span>
            ) : drama.is_active ? (
              <span className="material-symbols-outlined text-[20px]">visibility_off</span>
            ) : (
              <span className="material-symbols-outlined text-[20px]">visibility</span>
            )}
          </button>
        </div>
      </td>
    </tr>
  );
}
