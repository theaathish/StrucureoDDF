"use client";

import React, { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import {
  BarChart3,
  Building2,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
  Users,
  Wallet,
  X,
} from "lucide-react";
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

const MOBILE_PRIMARY_TABS: {
  id: AdminNavId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "clients", label: "Clients", icon: Building2 },
  { id: "invoices", label: "Invoices", icon: Receipt },
  { id: "finance", label: "Finance", icon: Wallet },
];

const MOBILE_MORE_ITEMS: {
  id: AdminNavId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "developers",
    label: "Team & Developers",
    subtitle: "Members, roles, workload & access",
    icon: Users,
  },
  {
    id: "reports",
    label: "Reports & Analytics",
    subtitle: "Revenue, delivery & utilization",
    icon: BarChart3,
  },
  {
    id: "settings",
    label: "Settings & System",
    subtitle: "Workspace configuration & logs",
    icon: Settings,
  },
];

export function AdminShell({ user }: { user: User }) {
  const [activeNav, setActiveNav] = useState<AdminNavId>("dashboard");
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const { addLog, syncStatus, syncError, forceSyncToCloud } = useAdminStore();

  const isMoreActive =
    activeNav === "developers" ||
    activeNav === "reports" ||
    activeNav === "settings";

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

      <main className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-5 pt-5 pb-24 md:py-11">
        <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] gap-6 md:gap-11 items-start">
          {/* Desktop Sidebar (unchanged on md+) */}
          <aside className="hidden md:flex min-w-0 w-full flex-col sticky top-[76px]">
            <div className="flex flex-col items-start">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Admin"}
                  referrerPolicy="no-referrer"
                  className="w-[74px] h-[74px] rounded-full object-cover border border-[#e8e8ed] shrink-0"
                />
              ) : (
                <div className="w-[74px] h-[74px] rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[20px] font-semibold text-[#1d1d1f] shrink-0">
                  {initials}
                </div>
              )}

              <div className="mt-3.5 min-w-0 w-full">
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
              className="mt-3 flex flex-col gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeNav;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNav(item.id)}
                    className={`whitespace-nowrap text-left text-[14.5px] py-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#0071e3] font-semibold"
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

      {/* Mobile iOS-style Bottom Tab Bar */}
      <nav
        aria-label="Mobile Admin Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-[#e8e8ed] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-[62px] px-1">
          {MOBILE_PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeNav === tab.id && !mobileMoreOpen;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveNav(tab.id);
                  setMobileMoreOpen(false);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? "text-[#0071e3]" : "text-[#6e6e73]"
                }`}
              >
                <Icon className="w-[20px] h-[20px]" />
                <span className="text-[10.5px] font-medium leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              mobileMoreOpen || isMoreActive ? "text-[#0071e3]" : "text-[#6e6e73]"
            }`}
          >
            <Menu className="w-[20px] h-[20px]" />
            <span className="text-[10.5px] font-medium leading-none">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Apple Bottom Sheet */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-[24px] shadow-[0_-12px_40px_rgba(0,0,0,0.16)] border-t border-[#e8e8ed] px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "Admin"}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-[#e8e8ed] shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[15px] font-semibold text-[#1d1d1f] shrink-0">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[15px] font-semibold text-[#1d1d1f] truncate">
                      {user.displayName || "Aathishkumar S"}
                    </p>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#e8f2ff] text-[#0071e3] text-[10px] font-semibold uppercase tracking-[0.06em]">
                      Admin
                    </span>
                  </div>
                  <p className="text-[12px] text-[#6e6e73] truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] flex items-center justify-center text-[#6e6e73] shrink-0"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {MOBILE_MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className={`w-full rounded-[14px] px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#e8f2ff] text-[#0071e3]"
                        : "bg-[#f5f5f7] text-[#1d1d1f]"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        active ? "bg-white text-[#0071e3]" : "bg-white text-[#1d1d1f]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-tight">
                        {item.label}
                      </p>
                      <p className="text-[11.5px] text-[#6e6e73] mt-0.5 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-[14px] bg-[#f5f5f7] px-3.5 py-3 flex items-center justify-between gap-2 text-[12px]">
              <span className="inline-flex items-center gap-2 text-[#6e6e73]">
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
                className="text-[#0071e3] font-medium cursor-pointer disabled:opacity-50"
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
        </div>
      )}

      <div className="hidden md:block">
        <FooterChrome />
      </div>
    </div>
  );
}
