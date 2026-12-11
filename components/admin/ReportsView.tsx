"use client";

import React from "react";
import { useAdminStore, formatINR } from "@/lib/store";
import { AppleCard, SectionHeader } from "./ApplePrimitives";
import { BarChart3, Users, TrendingUp, Wallet } from "lucide-react";

export function ReportsView() {
  const { projects, developers, tasks, transactions, invoices } = useAdminStore();

  const totalIncome = transactions
    .filter((t) => t.type === "Income")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === "Expense")
    .reduce((s, t) => s + t.amount, 0);
  const doneTasks = tasks.filter((t) => t.status === "Done").length;
  const outstandingTotal = invoices
    .filter((i) => i.status === "Pending" || i.status === "Overdue")
    .reduce((s, i) => s + Math.round(i.amount * (1 + i.taxPercent / 100)), 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Reports & Analytics"
        subtitle="Key numbers across delivery, team output, and financial health."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AppleCard
          title="Projects & Delivery"
          icon={<BarChart3 className="w-5 h-5" />}
          lines={[
            `${projects.length} project(s) tracked`,
            `${doneTasks} of ${tasks.length} task(s) completed`,
          ]}
        />
        <AppleCard
          title="Team Output"
          icon={<Users className="w-5 h-5" />}
          lines={[
            `${developers.filter((d) => d.status === "Active").length} active developer(s)`,
            "Productivity updates automatically as tasks complete",
          ]}
        />
        <AppleCard
          title="Profitability"
          icon={<TrendingUp className="w-5 h-5" />}
          lines={[
            `Income ${formatINR(totalIncome)} · Expenses ${formatINR(totalExpenses)}`,
            `Net Profit ${formatINR(totalIncome - totalExpenses)}`,
          ]}
        />
        <AppleCard
          title="Outstanding Payments"
          icon={<Wallet className="w-5 h-5" />}
          lines={[
            formatINR(outstandingTotal),
            `${invoices.filter((i) => i.status === "Overdue").length} overdue invoice(s)`,
          ]}
        />
      </div>
    </div>
  );
}
