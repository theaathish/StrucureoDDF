"use client";

import React, { useState } from "react";
import type { User } from "firebase/auth";
import { ADMIN_EMAILS, ADMIN_PERMISSIONS } from "@/lib/admin-config";
import { useAdminStore } from "@/lib/store";
import {
  AppleCard,
  AppleModal,
  SecondaryButton,
  SectionHeader,
  StatusPill,
} from "./ApplePrimitives";
import { ShieldCheck, KeyRound, Server, History, RotateCcw } from "lucide-react";

export function SettingsView({ user }: { user: User }) {
  const { logs, resetDemoData } = useAdminStore();
  const [showPermissions, setShowPermissions] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings & System"
        subtitle="Admin account, Google-only sign-in, permissions, and audit logs."
        action={
          <SecondaryButton onClick={resetDemoData}>
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Local Data
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppleCard
          title="Admin Profile"
          icon={<ShieldCheck className="w-5 h-5" />}
          lines={[user.displayName || "Aathishkumar S", user.email || ADMIN_EMAILS[0]]}
        />
        <AppleCard
          title="Authentication"
          icon={<KeyRound className="w-5 h-5" />}
          lines={["Google Sign-In Only", `Admin: ${ADMIN_EMAILS[0]}`]}
        />
        <AppleCard
          title="Admin Permissions"
          icon={<ShieldCheck className="w-5 h-5" />}
          onClick={() => setShowPermissions(true)}
          lines={["Full access across all 7 modules", "View permission matrix"]}
        />
        <AppleCard
          title="System & Server"
          icon={<Server className="w-5 h-5" />}
          lines={["Firebase: strucureocms", "Repo: theaathish/StrucureoDDF"]}
        />
        <AppleCard
          title="Audit Logs"
          icon={<History className="w-5 h-5" />}
          onClick={() => setShowLogs(true)}
          lines={[`${logs.length} recorded event(s)`, "View activity history"]}
        />
      </div>

      <AppleModal
        open={showPermissions}
        onClose={() => setShowPermissions(false)}
        title="Admin Permission Summary"
      >
        <div className="divide-y divide-[#f0f0f5] text-[13px]">
          {ADMIN_PERMISSIONS.map((row) => (
            <div key={row.action} className="py-2.5 flex items-center justify-between">
              <span className="text-[#1d1d1f]">{row.action}</span>
              <StatusPill label={row.access} tone="blue" />
            </div>
          ))}
        </div>
      </AppleModal>

      <AppleModal
        open={showLogs}
        onClose={() => setShowLogs(false)}
        title="Audit Logs"
      >
        {logs.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73]">No events logged yet.</p>
        ) : (
          <div className="divide-y divide-[#f0f0f5] text-[13px]">
            {logs.slice(0, 15).map((log) => (
              <div key={log.id} className="py-2.5">
                <p className="font-medium text-[#1d1d1f]">{log.message}</p>
                <p className="text-[12px] text-[#6e6e73]">
                  {log.actor} · {log.timestamp}
                </p>
              </div>
            ))}
          </div>
        )}
      </AppleModal>
    </div>
  );
}
