"use client";

import React from "react";
import { useAdminStore, formatINR } from "@/lib/store";
import type { AdminNavId } from "@/lib/types";
import { AppleCard, SectionHeader } from "./ApplePrimitives";
import {
  FolderKanban,
  Building2,
  Users,
  FileCheck2,
  Wallet,
  History,
} from "lucide-react";

export function DashboardView({
  onNavigate,
}: {
  onNavigate: (nav: AdminNavId) => void;
}) {
  const { projects, clients, developers, tasks, approvals, transactions, invoices, logs } =
    useAdminStore();

  const activeProjects = projects.filter((p) => p.status === "Active").length;
  const completedProjects = projects.filter((p) => p.status === "Completed").length;
  const pendingApprovals = approvals.filter((a) => a.status === "Pending").length;
  const overdueTasks = tasks.filter((t) => t.overdue && t.status !== "Done").length;

  const revenue = transactions
    .filter((t) => t.type === "Income")
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "Expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const outstanding = invoices
    .filter((i) => i.status === "Pending" || i.status === "Overdue")
    .reduce((sum, i) => sum + Math.round(i.amount * (1 + i.taxPercent / 100)), 0);

  return (
    <div className="space-y-7">
      <SectionHeader
        title="Dashboard"
        subtitle="A clean overview of your projects, team, approvals, and company finances."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppleCard
          title="Projects"
          icon={<FolderKanban className="w-5 h-5" />}
          onClick={() => onNavigate("clients")}
          lines={[
            `${projects.length} total`,
            `${activeProjects} active · ${completedProjects} completed`,
          ]}
        />
        <AppleCard
          title="Clients"
          icon={<Building2 className="w-5 h-5" />}
          onClick={() => onNavigate("clients")}
          lines={[
            `${clients.length} total`,
            `${clients.filter((c) => c.status === "Active").length} active`,
          ]}
        />
        <AppleCard
          title="Team & Developers"
          icon={<Users className="w-5 h-5" />}
          onClick={() => onNavigate("developers")}
          lines={[
            `${developers.filter((d) => d.status === "Active").length} active member(s)`,
            `${overdueTasks} overdue task(s)`,
          ]}
        />
        <AppleCard
          title="Approvals & Tasks"
          icon={<FileCheck2 className="w-5 h-5" />}
          onClick={() => onNavigate("clients")}
          lines={[
            `${pendingApprovals} pending approval(s)`,
            `${tasks.length} tracked ticket(s)`,
          ]}
        />
        <AppleCard
          title="Finance Summary"
          icon={<Wallet className="w-5 h-5" />}
          onClick={() => onNavigate("finance")}
          lines={[
            `Income ${formatINR(revenue)} · Expenses ${formatINR(expenses)}`,
            `Outstanding ${formatINR(outstanding)}`,
          ]}
        />
        <AppleCard
          title="Recent Activity"
          icon={<History className="w-5 h-5" />}
          onClick={() => onNavigate("settings")}
          lines={
            logs.length === 0
              ? ["No activity logged yet", "Actions will appear here automatically"]
              : logs.slice(0, 2).map((l) => `${l.message} · ${l.timestamp}`)
          }
        />
      </div>
    </div>
  );
}
