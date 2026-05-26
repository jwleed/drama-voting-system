"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdmin } from "@/contexts/AdminContext";
import { useWallet } from "@/contexts/WalletContext";
import { shortAddress } from "@/lib/contract";

const NAV_ITEMS = [
  { href: "/admin/dramas", icon: "movie", label: "드라마 관리" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { signOut, status } = useAdmin();
  const { address } = useWallet();

  return (
    <>
      {/* Sidebar — fixed, starts below the main Header (h-20) */}
      <aside className="hidden lg:flex fixed left-0 top-20 h-[calc(100vh-80px)] w-64 bg-surface-container/60 backdrop-blur-md border-r border-white/5 flex-col py-6 z-40">
        {/* Admin panel identity */}
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-on-primary-container">
                admin_panel_settings
              </span>
            </div>
            <div>
              <p className="text-label-lg text-primary font-bold">Admin Panel</p>
              {address && (
                <p className="text-[10px] uppercase tracking-widest text-outline">
                  {shortAddress(address)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-2">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  active
                    ? "bg-secondary-container text-on-secondary-container"
                    : "text-on-surface-variant hover:bg-white/5"
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span className="text-label-lg font-semibold">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer links */}
        <div className="px-4 mt-auto border-t border-white/5 pt-4 space-y-1">
          <Link
            href="/"
            className="text-on-surface-variant hover:text-on-surface py-2 flex items-center gap-3"
          >
            <span className="material-symbols-outlined">home</span>
            <span className="text-label-lg">홈으로</span>
          </Link>
          {status === "authenticated" && (
            <button
              onClick={signOut}
              className="w-full text-left text-on-surface-variant hover:text-error py-2 flex items-center gap-3"
            >
              <span className="material-symbols-outlined">logout</span>
              <span className="text-label-lg">로그아웃</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main content area — offset for sidebar on desktop */}
      <div className="lg:pl-64 min-h-screen">{children}</div>
    </>
  );
}
