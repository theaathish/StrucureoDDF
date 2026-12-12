"use client";

import React, { useMemo, useState } from "react";
import { useAdminStore, formatINR } from "@/lib/store";
import type { FinanceBankAccount, FinanceTransaction } from "@/lib/types";
import {
  AppleCard,
  AppleModal,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SegmentedTabs,
  StatusPill,
  inputClass,
} from "./ApplePrimitives";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Coins,
  Plus,
  Landmark,
  Search,
  Download,
  Pencil,
  Archive,
  Star,
} from "lucide-react";

type FinanceTab = "overview" | "transactions" | "accounts";

type EntryForm = {
  type: "Income" | "Expense";
  category: string;
  description: string;
  account: string;
  amount: string;
  date: string;
  paymentMethod: string;
  reference: string;
  projectId: string;
};

type AccountForm = {
  name: string;
  bankName: string;
  holderName: string;
  accountType: FinanceBankAccount["accountType"];
  accountLast4: string;
  ifsc: string;
  branch: string;
  currentBalance: string;
  isPrimary: boolean;
};

const panelClass =
  "rounded-[16px] border border-[#e8e8ed] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.035)]";
const labelClass = "mb-1 block text-[12px] font-medium text-[#6e6e73]";
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

export function FinanceView() {
  const {
    transactions,
    invoices,
    projects,
    financeAccounts,
    financePaymentMethods,
    financeCategories,
    financeSettings,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addFinanceAccount,
    updateFinanceAccount,
    archiveFinanceAccount,
    setPrimaryFinanceAccount,
  } = useAdminStore();

  const [tab, setTab] = useState<FinanceTab>("overview");
  const [entryOpen, setEntryOpen] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "Income" | "Expense">("All");

  const [entryForm, setEntryForm] = useState<EntryForm>({
    type: "Income",
    category: "Client Payments",
    description: "",
    account: "",
    amount: "",
    date: today(),
    paymentMethod: "",
    reference: "",
    projectId: "",
  });

  const [accountForm, setAccountForm] = useState<AccountForm>({
    name: "",
    bankName: "",
    holderName: "",
    accountType: "Current",
    accountLast4: "",
    ifsc: "",
    branch: "",
    currentBalance: "0",
    isPrimary: true,
  });

  const activeAccounts = financeAccounts.filter((account) => account.status === "Active");
  const activeCategories = financeCategories.filter((category) => category.active);
  const activeMethods = financePaymentMethods.filter((method) => method.active);

  const getAccountName = (id: string) => {
    const account = financeAccounts.find(
      (item) => item.id === id || item.name === id || item.bankName === id
    );
    return account?.name || id || "Unassigned";
  };

  const getMethodName = (id?: string) => {
    if (!id) return "—";
    return financePaymentMethods.find((method) => method.id === id)?.name || id;
  };

  // Balances are intentionally independent from transaction totals.
  const getBalance = (account: FinanceBankAccount) =>
    account.currentBalance ?? account.openingBalance;

  const totalBalance = activeAccounts.reduce((sum, account) => sum + getBalance(account), 0);
  const totalIncome = transactions
    .filter((transaction) => transaction.type === "Income")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const totalExpenses = transactions
    .filter((transaction) => transaction.type === "Expense")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const netProfit = totalIncome - totalExpenses;

  const receivables = invoices
    .filter((invoice) => invoice.status === "Pending" || invoice.status === "Overdue")
    .reduce(
      (sum, invoice) => sum + Math.round(invoice.amount * (1 + invoice.taxPercent / 100)),
      0
    );

  const sortedTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [transactions]
  );

  const visibleTransactions = sortedTransactions.filter((transaction) => {
    const query = search.trim().toLowerCase();
    const matchesQuery =
      !query ||
      transaction.description.toLowerCase().includes(query) ||
      transaction.category.toLowerCase().includes(query) ||
      getAccountName(transaction.account).toLowerCase().includes(query) ||
      (transaction.reference || "").toLowerCase().includes(query);
    const matchesFilter =
      filter === "All" ||
      (filter === "Income"
        ? transaction.type === "Income"
        : transaction.type === "Expense");
    return matchesQuery && matchesFilter;
  });

  const openEntry = (transaction?: FinanceTransaction) => {
    setEditingTransactionId(transaction?.id || null);
    if (transaction) {
      setEntryForm({
        type: transaction.type === "Expense" ? "Expense" : "Income",
        category: transaction.category,
        description: transaction.description,
        account: transaction.account,
        amount: String(transaction.amount),
        date: transaction.date,
        paymentMethod: transaction.paymentMethod || "",
        reference: transaction.reference || "",
        projectId: transaction.projectId || "",
      });
    } else {
      const defaultCategory = activeCategories.find((category) => category.type === "Income");
      setEntryForm({
        type: "Income",
        category: defaultCategory?.name || "Client Payments",
        description: "",
        account: financeSettings.defaultBankAccountId || activeAccounts[0]?.id || "",
        amount: "",
        date: today(),
        paymentMethod: financeSettings.defaultPaymentMethodId || activeMethods[0]?.id || "",
        reference: "",
        projectId: "",
      });
    }
    setEntryOpen(true);
  };

  const saveEntry = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(entryForm.amount);
    if (!entryForm.description.trim() || !Number.isFinite(amount) || amount <= 0) return;

    const values = {
      ...entryForm,
      description: entryForm.description.trim(),
      amount,
      account: entryForm.account || "Unassigned",
      paymentMethod: entryForm.paymentMethod || undefined,
      reference: entryForm.reference.trim() || undefined,
      projectId: entryForm.projectId || undefined,
      status: "Reconciled" as const,
    };

    if (editingTransactionId) {
      updateTransaction(editingTransactionId, values);
    } else {
      addTransaction(values);
    }
    setEntryOpen(false);
    setEditingTransactionId(null);
  };

  const openAccount = (account?: FinanceBankAccount) => {
    setEditingAccountId(account?.id || null);
    setAccountForm(
      account
        ? {
            name: account.name,
            bankName: account.bankName,
            holderName: account.holderName,
            accountType: account.accountType,
            accountLast4: account.accountLast4,
            ifsc: account.ifsc,
            branch: account.branch,
            currentBalance: String(account.currentBalance ?? account.openingBalance),
            isPrimary: account.isPrimary,
          }
        : {
            name: "",
            bankName: "",
            holderName: "",
            accountType: "Current",
            accountLast4: "",
            ifsc: "",
            branch: "",
            currentBalance: "0",
            isPrimary: activeAccounts.length === 0,
          }
    );
    setAccountOpen(true);
  };

  const saveAccount = (event: React.FormEvent) => {
    event.preventDefault();
    if (!accountForm.name.trim() || !accountForm.bankName.trim()) return;
    if (accountForm.accountLast4 && !/^\d{4}$/.test(accountForm.accountLast4)) return;

    const values = {
      ...accountForm,
      name: accountForm.name.trim(),
      bankName: accountForm.bankName.trim(),
      holderName: accountForm.holderName.trim(),
      ifsc: accountForm.ifsc.trim().toUpperCase(),
      branch: accountForm.branch.trim(),
      openingBalance: editingAccountId
        ? financeAccounts.find((item) => item.id === editingAccountId)?.openingBalance || 0
        : Number(accountForm.currentBalance) || 0,
      currentBalance: Number(accountForm.currentBalance) || 0,
      status: "Active" as const,
      createdAt: editingAccountId
        ? financeAccounts.find((item) => item.id === editingAccountId)?.createdAt || today()
        : today(),
    };

    if (editingAccountId) {
      updateFinanceAccount(editingAccountId, values);
      if (accountForm.isPrimary) setPrimaryFinanceAccount(editingAccountId);
    } else {
      addFinanceAccount(values);
    }
    setAccountOpen(false);
  };

  const exportTransactions = () => {
    const rows = [
      ["Date", "Type", "Category", "Description", "Amount", "Account", "Method", "Reference"],
      ...sortedTransactions.map((transaction) => [
        transaction.date,
        transaction.type,
        transaction.category,
        transaction.description,
        String(transaction.amount),
        getAccountName(transaction.account),
        getMethodName(transaction.paymentMethod),
        transaction.reference || "",
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "strucureo-transactions.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Finance & Accounting"
        subtitle="A simple manual record of company balances, income and expenses."
        action={
          <PrimaryButton onClick={() => openEntry()}>
            <Plus className="h-4 w-4" /> Add Entry
          </PrimaryButton>
        }
      />

      <SegmentedTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "transactions", label: "Transactions" },
          { id: "accounts", label: "Bank Accounts" },
        ]}
      />

      <p className="text-[12px] text-[#6e6e73]">
        Bank and cash balances are entered and updated manually. Ledger entries do not change these balances.
      </p>

      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AppleCard
              title="Bank & Cash Balance"
              icon={<Landmark className="h-5 w-5" />}
              lines={[formatINR(totalBalance), activeAccounts.length + " active account(s)"]}
            />
            <AppleCard title="Income" icon={<TrendingUp className="h-5 w-5" />} lines={[formatINR(totalIncome)]} />
            <AppleCard title="Expenses" icon={<TrendingDown className="h-5 w-5" />} lines={[formatINR(totalExpenses)]} />
            <AppleCard title="Outstanding Invoices" icon={<Coins className="h-5 w-5" />} lines={[formatINR(receivables)]} />
          </div>

          <section className={panelClass}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#1d1d1f]">Bank accounts</h2>
                <p className="mt-1 text-[12px] text-[#6e6e73]">Update the current balance from your bank statement.</p>
              </div>
              <SecondaryButton onClick={() => setTab("accounts")}>Manage</SecondaryButton>
            </div>
            {activeAccounts.length === 0 ? (
              <p className="py-5 text-center text-[13px] text-[#6e6e73]">No accounts added yet.</p>
            ) : (
              <div className="divide-y divide-[#f0f0f5]">
                {activeAccounts.map((account) => (
                  <div key={account.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{account.name}</p>
                      <p className="truncate text-[12px] text-[#6e6e73]">{account.bankName}</p>
                    </div>
                    <p className="shrink-0 text-[14px] font-semibold tabular-nums text-[#1d1d1f]">{formatINR(getBalance(account))}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={panelClass}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[#1d1d1f]">Recent transactions</h2>
              <SecondaryButton onClick={() => setTab("transactions")}>View all</SecondaryButton>
            </div>
            {sortedTransactions.length === 0 ? (
              <p className="py-5 text-center text-[13px] text-[#6e6e73]">No transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#f0f0f5]">
                {sortedTransactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[#1d1d1f]">{transaction.description}</p>
                      <p className="mt-0.5 text-[11px] text-[#6e6e73]">{transaction.date} · {transaction.category}</p>
                    </div>
                    <p className={"shrink-0 text-[13px] font-semibold tabular-nums " + (transaction.type === "Income" ? "text-[#16803c]" : "text-[#c43d3d]")}>
                      {transaction.type === "Income" ? "+" : "−"}{formatINR(transaction.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
          <p className="text-right text-[12px] text-[#6e6e73]">Ledger net: <span className="font-semibold text-[#1d1d1f]">{formatINR(netProfit)}</span></p>
        </div>
      )}

      {tab === "transactions" && (
        <section className={panelClass}>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1d1d1f]">Transactions</h2>
              <p className="mt-1 text-[12px] text-[#6e6e73]">{visibleTransactions.length} record(s)</p>
            </div>
            <div className="flex gap-2">
              <SecondaryButton onClick={exportTransactions}><Download className="h-4 w-4" /> Export</SecondaryButton>
              <PrimaryButton onClick={() => openEntry()}><Plus className="h-4 w-4" /> Add Entry</PrimaryButton>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868b]" />
              <input className={inputClass + " pl-9"} placeholder="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <select className={inputClass} value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
              <option value="All">All entries</option>
              <option value="Income">Income</option>
              <option value="Expense">Expenses</option>
            </select>
          </div>

          {visibleTransactions.length === 0 ? (
            <EmptyState icon={<Wallet className="h-5 w-5" />} title="No transactions found" description="Add an income or expense record to start your ledger." action={<PrimaryButton onClick={() => openEntry()}><Plus className="h-4 w-4" /> Add Entry</PrimaryButton>} />
          ) : (
            <>
              {/* Mobile Transaction Cards */}
              <div className="md:hidden space-y-2.5">
                {visibleTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="rounded-[14px] border border-[#e8e8ed] bg-[#fbfbfd] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[#1d1d1f] break-words">
                          {transaction.description}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#6e6e73]">
                          {transaction.date} · {transaction.category}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[14px] font-semibold tabular-nums ${
                          transaction.type === "Income" ? "text-[#16803c]" : "text-[#c43d3d]"
                        }`}
                      >
                        {transaction.type === "Income" ? "+" : "−"}
                        {formatINR(transaction.amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ececf0]">
                      <span className="text-[11.5px] text-[#6e6e73] truncate">
                        {getAccountName(transaction.account)} · {getMethodName(transaction.paymentMethod)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {!transaction.invoiceId ? (
                          <>
                            <button type="button" onClick={() => openEntry(transaction)} className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#f0f0f5] hover:text-[#0071e3]" aria-label="Edit transaction"><Pencil className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => {
                              if (window.confirm("Delete this transaction?")) deleteTransaction(transaction.id);
                            }} className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#fff0f0] hover:text-[#c43d3d]" aria-label="Delete transaction"><Archive className="h-3.5 w-3.5" /></button>
                          </>
                        ) : (
                          <StatusPill label="Invoice-linked" tone="blue" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Transaction Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#e8e8ed] text-[11px] uppercase tracking-[0.06em] text-[#86868b]">
                      <th className="px-2 py-3 font-semibold">Date</th>
                      <th className="px-2 py-3 font-semibold">Description</th>
                      <th className="px-2 py-3 font-semibold">Account</th>
                      <th className="px-2 py-3 text-right font-semibold">Amount</th>
                      <th className="px-2 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTransactions.map((transaction) => (
                      <tr key={transaction.id} className="border-b border-[#f0f0f5] last:border-0">
                        <td className="whitespace-nowrap px-2 py-3 text-[12px] text-[#6e6e73]">{transaction.date}</td>
                        <td className="max-w-[260px] px-2 py-3">
                          <p className="truncate text-[13px] font-medium text-[#1d1d1f]">{transaction.description}</p>
                          <p className="mt-0.5 text-[11px] text-[#6e6e73]">{transaction.category} · {getMethodName(transaction.paymentMethod)}</p>
                        </td>
                        <td className="px-2 py-3 text-[12px] text-[#6e6e73]">{getAccountName(transaction.account)}</td>
                        <td className="whitespace-nowrap px-2 py-3 text-right text-[13px] font-semibold tabular-nums text-[#1d1d1f]">
                          <span className={transaction.type === "Income" ? "text-[#16803c]" : "text-[#c43d3d]"}>
                            {transaction.type === "Income" ? "+" : "−"}{formatINR(transaction.amount)}
                          </span>
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex justify-end gap-1">
                            {!transaction.invoiceId && (
                              <>
                                <button type="button" onClick={() => openEntry(transaction)} className="rounded-full p-2 text-[#6e6e73] hover:bg-[#f0f0f5] hover:text-[#0071e3]" aria-label="Edit transaction"><Pencil className="h-3.5 w-3.5" /></button>
                                <button type="button" onClick={() => {
                                  if (window.confirm("Delete this transaction?")) deleteTransaction(transaction.id);
                                }} className="rounded-full p-2 text-[#6e6e73] hover:bg-[#fff0f0] hover:text-[#c43d3d]" aria-label="Delete transaction"><Archive className="h-3.5 w-3.5" /></button>
                              </>
                            )}
                            {transaction.invoiceId && <StatusPill label="Invoice-linked" tone="blue" />}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {tab === "accounts" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1d1d1f]">Bank Accounts</h2>
              <p className="mt-1 text-[12px] text-[#6e6e73]">Add accounts and update balances manually.</p>
            </div>
            <PrimaryButton onClick={() => openAccount()}><Plus className="h-4 w-4" /> Add Account</PrimaryButton>
          </div>

          {financeAccounts.length === 0 ? (
            <EmptyState icon={<Landmark className="h-5 w-5" />} title="No bank accounts" description="Add a bank or cash account and enter its current balance." action={<PrimaryButton onClick={() => openAccount()}><Plus className="h-4 w-4" /> Add Account</PrimaryButton>} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {financeAccounts.map((account) => (
                <div key={account.id} className={panelClass + (account.status === "Archived" ? " opacity-60" : "")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#f5f5f7] text-[#0071e3]"><Landmark className="h-5 w-5" /></div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#1d1d1f]">{account.name}</p>
                        <p className="truncate text-[12px] text-[#6e6e73]">{account.bankName}{account.accountLast4 ? " · •••• " + account.accountLast4 : ""}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {account.isPrimary && <StatusPill label="Primary" tone="blue" />}
                      <StatusPill label={account.status} tone={account.status === "Active" ? "green" : "neutral"} />
                    </div>
                  </div>
                  <p className="mt-4 text-[11px] text-[#6e6e73]">Current balance · manual</p>
                  <p className="mt-0.5 text-[23px] font-semibold tracking-[-0.03em] tabular-nums text-[#1d1d1f]">{formatINR(getBalance(account))}</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-[12px] text-[#6e6e73]">
                    <p>{account.accountType}</p>
                    <p>{account.holderName || "Account holder not set"}</p>
                    <p>IFSC: {account.ifsc || "—"}</p>
                    <p>Branch: {account.branch || "—"}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#f0f0f5] pt-3">
                    <div>
                      {account.status === "Active" && !account.isPrimary && (
                        <SecondaryButton onClick={() => setPrimaryFinanceAccount(account.id)}><Star className="h-3.5 w-3.5" /> Primary</SecondaryButton>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <SecondaryButton onClick={() => openAccount(account)}><Pencil className="h-3.5 w-3.5" /> Edit / Balance</SecondaryButton>
                      {account.status === "Active" && (
                        <button type="button" onClick={() => {
                          if (window.confirm("Archive this account?")) archiveFinanceAccount(account.id);
                        }} className="rounded-full px-2 text-[12px] font-medium text-[#c43d3d] hover:bg-[#fff0f0]">Archive</button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AppleModal
        open={entryOpen}
        onClose={() => setEntryOpen(false)}
        title={editingTransactionId ? "Edit Transaction" : "Add Transaction"}
      >
        <form onSubmit={saveEntry} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Type">
              <select className={inputClass} value={entryForm.type} onChange={(event) => {
                const type = event.target.value as EntryForm["type"];
                const category = activeCategories.find((item) => item.type === type);
                setEntryForm({ ...entryForm, type, category: category?.name || "" });
              }}>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </select>
            </Field>
            <Field label="Category">
              <select className={inputClass} value={entryForm.category} onChange={(event) => setEntryForm({ ...entryForm, category: event.target.value })}>
                {activeCategories.filter((category) => category.type === entryForm.type).map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <input required className={inputClass} value={entryForm.description} onChange={(event) => setEntryForm({ ...entryForm, description: event.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Amount (₹)">
              <input required type="number" min="0.01" step="0.01" className={inputClass} value={entryForm.amount} onChange={(event) => setEntryForm({ ...entryForm, amount: event.target.value })} />
            </Field>
            <Field label="Date">
              <input required type="date" className={inputClass} value={entryForm.date} onChange={(event) => setEntryForm({ ...entryForm, date: event.target.value })} />
            </Field>
            <Field label="Bank / cash account">
              <select className={inputClass} value={entryForm.account} onChange={(event) => setEntryForm({ ...entryForm, account: event.target.value })}>
                <option value="">Unassigned</option>
                {activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </Field>
            <Field label="Payment method">
              <select className={inputClass} value={entryForm.paymentMethod} onChange={(event) => setEntryForm({ ...entryForm, paymentMethod: event.target.value })}>
                <option value="">Not specified</option>
                {activeMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Reference (optional)">
            <input className={inputClass} value={entryForm.reference} onChange={(event) => setEntryForm({ ...entryForm, reference: event.target.value })} placeholder="UTR / payment reference" />
          </Field>
          <Field label="Project (optional)">
            <select className={inputClass} value={entryForm.projectId} onChange={(event) => setEntryForm({ ...entryForm, projectId: event.target.value })}>
              <option value="">No project</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-2 border-t border-[#f0f0f5] pt-3">
            <SecondaryButton onClick={() => setEntryOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save</PrimaryButton>
          </div>
        </form>
      </AppleModal>

      <AppleModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        title={editingAccountId ? "Update Bank Account" : "Add Bank Account"}
        subtitle="Enter only the last four account digits."
      >
        <form onSubmit={saveAccount} className="space-y-3.5">
          <Field label="Account name">
            <input required className={inputClass} value={accountForm.name} onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })} placeholder="Main business account" />
          </Field>
          <Field label="Bank name">
            <input required className={inputClass} value={accountForm.bankName} onChange={(event) => setAccountForm({ ...accountForm, bankName: event.target.value })} placeholder="Bank / wallet / cash" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Account holder">
              <input className={inputClass} value={accountForm.holderName} onChange={(event) => setAccountForm({ ...accountForm, holderName: event.target.value })} />
            </Field>
            <Field label="Account type">
              <select className={inputClass} value={accountForm.accountType} onChange={(event) => setAccountForm({ ...accountForm, accountType: event.target.value as AccountForm["accountType"] })}>
                <option value="Current">Current</option>
                <option value="Savings">Savings</option>
                <option value="Cash">Cash</option>
                <option value="Wallet">Wallet</option>
              </select>
            </Field>
            <Field label="Last 4 digits">
              <input inputMode="numeric" maxLength={4} className={inputClass} value={accountForm.accountLast4} onChange={(event) => setAccountForm({ ...accountForm, accountLast4: event.target.value.replace(/\D/g, "").slice(0, 4) })} />
            </Field>
            <Field label="IFSC">
              <input className={inputClass} value={accountForm.ifsc} onChange={(event) => setAccountForm({ ...accountForm, ifsc: event.target.value.toUpperCase() })} />
            </Field>
            <Field label="Branch">
              <input className={inputClass} value={accountForm.branch} onChange={(event) => setAccountForm({ ...accountForm, branch: event.target.value })} />
            </Field>
            <Field label="Current balance (₹)">
              <input required type="number" step="0.01" className={inputClass} value={accountForm.currentBalance} onChange={(event) => setAccountForm({ ...accountForm, currentBalance: event.target.value })} />
            </Field>
          </div>
          <label className="flex items-center gap-2 rounded-[10px] bg-[#f5f5f7] px-3 py-2.5 text-[13px] text-[#1d1d1f]">
            <input type="checkbox" checked={accountForm.isPrimary} onChange={(event) => setAccountForm({ ...accountForm, isPrimary: event.target.checked })} />
            Set as primary account
          </label>
          <p className="text-[11px] leading-[1.5] text-[#86868b]">Update this amount whenever you want to refresh the saved account balance. Transactions do not change it.</p>
          <div className="flex justify-end gap-2 border-t border-[#f0f0f5] pt-3">
            <SecondaryButton onClick={() => setAccountOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Account</PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}
