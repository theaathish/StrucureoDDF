"use client";

import React, { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAdminStore } from "@/lib/store";
import type { AdminNavId } from "@/lib/types";
import { FooterChrome, TopChrome } from "@/components/TopChrome";
import { DashboardView } from "./DashboardView";
import { ClientProjectWorkspace } from "./ClientProjectWorkspace";
import { DevelopersView } from "./DevelopersView";
import { FinanceView } from "./FinanceView";
import { InvoicesView } from "./InvoicesView";
import { ReportsView } from "./ReportsView";
import { SettingsView } from "./SettingsView";

const NAV_ITEMS: { id: AdminNavId; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "clients", label: "Clients" },
  { id: "developers", label: "Team & Developers" },
  { id: "finance", label: "Finance & Accounting" },
  { id: "invoices", label: "Invoices & Billing" },
  { id: "reports", label: "Reports & Analytics" },
  { id: "settings", label: "Settings & System" },
];

export function AdminShell({ user }: { user: User }) {
  const [activeNav, setActiveNav] = useState<AdminNavId>("dashboard");
  const [signingOut, setSigningOut] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const { addLog, syncStatus, syncError, forceSyncToCloud } = useAdminStore();

  const initials = useMemo(() => {
    const name = user.displayName || user.email || "A";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [user.displayName, user.email]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      addLog(user.email || "admin", "Auth", "Admin signed out");
      await signOut(auth);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
      <TopChrome
        isAuthenticated={true}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />

      <main className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-5 py-5 sm:py-9 md:py-11">
        <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] gap-6 md:gap-11 items-start">
          <aside className="min-w-0 w-full flex flex-col md:sticky md:top-[76px]">
            <div className="flex items-center md:flex-col md:items-start gap-3.5 md:gap-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Admin"}
                  referrerPolicy="no-referrer"
                  className="w-[48px] h-[48px] md:w-[74px] md:h-[74px] rounded-full object-cover border border-[#e8e8ed] shrink-0"
                />
              ) : (
                <div className="w-[48px] h-[48px] md:w-[74px] md:h-[74px] rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[17px] md:text-[20px] font-semibold text-[#1d1d1f] shrink-0">
                  {initials}
                </div>
              )}

              <div className="md:mt-3.5 min-w-0 flex-1">
                <h2 className="text-[16px] md:text-[18px] font-semibold tracking-[-0.015em] text-[#1d1d1f] truncate">
                  {user.displayName || "Aathishkumar S"}
                </h2>
                <p className="text-[12px] md:text-[12.5px] text-[#6e6e73] truncate mt-0.5">
                  {user.email}
                </p>
              </div>
              <span className="md:hidden shrink-0 px-2.5 py-0.5 rounded-full bg-[#e8f2ff] text-[#0071e3] text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Admin
              </span>
            </div>

            <div className="hidden md:block mt-6 pt-5 border-t border-[#e8e8ed]">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6e6e73] uppercase">
                STRUCUREO OS
              </p>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#0071e3] uppercase mt-0.5">
                ADMIN
              </p>
            </div>

            <nav
              aria-label="Strucureo OS Admin Navigation"
              className="mt-4 md:mt-3 flex md:flex-col gap-1 overflow-x-auto no-scrollbar p-1 md:p-0 rounded-[12px] md:rounded-none bg-[#f5f5f7] md:bg-transparent"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeNav;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`whitespace-nowrap shrink-0 text-left text-[13.5px] md:text-[14.5px] py-1.5 px-3 md:px-0 rounded-[9px] md:rounded-none transition-all cursor-pointer ${
                      isActive
                        ? "bg-white md:bg-transparent text-[#0071e3] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.08)] md:shadow-none"
                        : "text-[#6e6e73] md:text-[#1d1d1f] hover:text-[#0071e3] font-medium md:font-normal"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="mt-3 md:mt-6 pt-3 md:pt-4 border-t border-[#e8e8ed] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="inline-flex items-center gap-1.5 text-[#6e6e73]">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      syncStatus === "synced"
                        ? "bg-[#34c759]"
                        : syncStatus === "error"
                        ? "bg-[#ff3b30]"
                        : "bg-[#ff9500]"
                    }`}
                  />
                  {syncStatus === "synced"
                    ? "Cloud synced"
                    : syncStatus === "error"
                    ? "Cloud sync error"
                    : "Connecting..."}
                </span>
                <button
                  type="button"
                  disabled={syncingNow}
                  onClick={async () => {
                    setSyncingNow(true);
                    await forceSyncToCloud();
                    setSyncingNow(false);
                  }}
                  className="text-[#0071e3] hover:underline font-medium cursor-pointer disabled:opacity-50"
                >
                  {syncingNow ? "Syncing..." : "Sync now"}
                </button>
              </div>
              {syncError && (
                <p className="text-[11px] text-[#c92a2a] leading-snug break-words">
                  {syncError}
                </p>
              )}
            </div>
          </aside>

          <section className="min-w-0">
            {activeNav === "dashboard" && (
              <DashboardView onNavigate={setActiveNav} />
            )}
            {activeNav === "clients" && <ClientProjectWorkspace />}
            {activeNav === "developers" && <DevelopersView />}
            {activeNav === "finance" && <FinanceView />}
            {activeNav === "invoices" && <InvoicesView />}
            {activeNav === "reports" && <ReportsView />}
            {activeNav === "settings" && <SettingsView user={user} />}
          </section>
        </div>
      </main>

      <FooterChrome />
    </div>
  );
}
