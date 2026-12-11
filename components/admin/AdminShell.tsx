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

      <main className="flex-1 w-full max-w-[1140px] mx-auto px-5 py-9 sm:py-11">
        <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] gap-9 md:gap-11 items-start">
          <aside className="flex flex-col md:sticky md:top-[76px]">
            <div className="flex items-center md:flex-col md:items-start gap-4 md:gap-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Admin"}
                  referrerPolicy="no-referrer"
                  className="w-[64px] h-[64px] md:w-[74px] md:h-[74px] rounded-full object-cover border border-[#e8e8ed]"
                />
              ) : (
                <div className="w-[64px] h-[64px] md:w-[74px] md:h-[74px] rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[20px] font-semibold text-[#1d1d1f]">
                  {initials}
                </div>
              )}

              <div className="md:mt-3.5 min-w-0">
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1d1d1f] truncate">
                  {user.displayName || "Aathishkumar S"}
                </h2>
                <p className="text-[12.5px] text-[#6e6e73] truncate mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#e8e8ed]">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6e6e73] uppercase">
                STRUCUREO OS
              </p>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#0071e3] uppercase mt-0.5">
                ADMIN
              </p>
            </div>

            <nav
              aria-label="Strucureo OS Admin Navigation"
              className="mt-3 flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto pb-2 md:pb-0"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeNav;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`whitespace-nowrap text-left text-[14.5px] py-1.5 px-3 md:px-0 rounded-lg md:rounded-none transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#0071e3] font-semibold bg-[#f5f5f7] md:bg-transparent"
                        : "text-[#1d1d1f] hover:text-[#0071e3] font-normal"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 pt-4 border-t border-[#e8e8ed] space-y-2">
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
