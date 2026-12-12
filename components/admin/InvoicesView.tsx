"use client";

import React, { useState } from "react";
import { useAdminStore, formatINR } from "@/lib/store";
import { saveFileAsAttachment } from "@/lib/firebase";
import type { AttachmentItem, BillingCycle, CommentItem, FinanceSettings, Invoice, InvoiceLineItem } from "@/lib/types";
import {
  AppleCard,
  AppleModal,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  StatusPill,
  inputClass,
} from "./ApplePrimitives";
import {
  Receipt,
  Plus,
  CheckCircle2,
  RotateCcw,
  Settings2,
  Pencil,
  Trash2,
  CreditCard,
  Landmark,
  CalendarDays,
  FileText,
  Paperclip,
  MessageSquare,
  RefreshCw,
  X,
} from "lucide-react";

type InvoiceFilter = "All" | Invoice["status"];

type LineItemDraft = {
  id: string;
  description: string;
  qty: string;
  unitPrice: string;
};

type InvoiceForm = {
  invoiceNo: string;
  clientId: string;
  projectId: string;
  billingType: Invoice["billingType"];
  description: string;
  items: LineItemDraft[];
  taxPercent: string;
  issueDate: string;
  dueDate: string;
  autoBillingEnabled: boolean;
  billingCycle: BillingCycle;
  nextBillingDate: string;
};

type PaymentForm = {
  paidDate: string;
  receiptNo: string;
  paymentMethodId: string;
  paidAccountId: string;
  paymentReference: string;
  paymentNotes: string;
};

type RefundForm = {
  refundDate: string;
  paidAccountId: string;
  paymentMethodId: string;
  paymentReference: string;
};

const labelClass = "mb-1 block text-[12px] font-medium text-[#6e6e73]";
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const addDays = (date: string, days: number) => {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return value.toISOString().slice(0, 10);
};
const addMonths = (date: string, months: number) => {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1 + months, day));
  return value.toISOString().slice(0, 10);
};
const cycleToMonths = (cycle: BillingCycle) =>
  cycle === "Annual" ? 12 : cycle === "Half-Yearly" ? 6 : cycle === "Quarterly" ? 3 : 1;
const makeEmptyLineItem = (): LineItemDraft => ({
  id: "li-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
  description: "",
  qty: "1",
  unitPrice: "",
});
const computeItemsSubtotal = (items: LineItemDraft[]) =>
  items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0);

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function grossAmount(invoice: Invoice) {
  return Math.round(invoice.amount * (1 + invoice.taxPercent / 100));
}

function invoiceStatus(invoice: Invoice): Invoice["status"] {
  if (invoice.status === "Pending" && invoice.dueDate < today()) return "Overdue";
  return invoice.status;
}

function nextInvoiceNumber(invoices: Invoice[]) {
  const year = new Date().getFullYear();
  const numbers = invoices
    .filter((invoice) => invoice.invoiceNo.startsWith("STR-" + year + "-"))
    .map((invoice) => Number(invoice.invoiceNo.split("-").at(-1)))
    .filter(Number.isFinite);
  const next = Math.max(0, ...numbers) + 1;
  return "STR-" + year + "-" + String(next).padStart(4, "0");
}

export function InvoicesView() {
  const {
    invoices,
    clients,
    projects,
    financeAccounts,
    financePaymentMethods,
    financeSettings,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    recordInvoicePayment,
    recordInvoiceRefund,
    updateFinanceSettings,
    runAutoBilling,
  } = useAdminStore();

  const [filter, setFilter] = useState<InvoiceFilter>("All");
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [autoBillNotice, setAutoBillNotice] = useState<string | null>(null);
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});

  const activeAccounts = financeAccounts.filter((account) => account.status === "Active");
  const activeMethods = financePaymentMethods.filter((method) => method.active);
  const defaultAccount = activeAccounts.find(
    (account) => account.id === financeSettings.defaultBankAccountId
  );

  const [form, setForm] = useState<InvoiceForm>({
    invoiceNo: "",
    clientId: "",
    projectId: "",
    billingType: "Project",
    description: "",
    items: [makeEmptyLineItem()],
    taxPercent: String(financeSettings.gstRate || 0),
    issueDate: today(),
    dueDate: addDays(today(), 15),
    autoBillingEnabled: false,
    billingCycle: "Monthly",
    nextBillingDate: addMonths(today(), 1),
  });

  const [paymentForm, setPaymentForm] = useState<PaymentForm>({
    paidDate: today(),
    receiptNo: "",
    paymentMethodId: financeSettings.defaultPaymentMethodId,
    paidAccountId: financeSettings.defaultBankAccountId,
    paymentReference: "",
    paymentNotes: "",
  });

  const [refundForm, setRefundForm] = useState<RefundForm>({
    refundDate: today(),
    paidAccountId: financeSettings.defaultBankAccountId,
    paymentMethodId: financeSettings.defaultPaymentMethodId,
    paymentReference: "",
  });

  const [settingsForm, setSettingsForm] = useState<FinanceSettings>(financeSettings);

  const resetInvoiceForm = (invoice?: Invoice) => {
    setEditingInvoiceId(invoice?.id || null);
    if (invoice) {
      const existingItems: LineItemDraft[] =
        invoice.items && invoice.items.length > 0
          ? invoice.items.map((item) => ({
              id: item.id,
              description: item.description,
              qty: String(item.qty),
              unitPrice: String(item.unitPrice),
            }))
          : [
              {
                id: "li-legacy",
                description: invoice.description || "",
                qty: "1",
                unitPrice: String(invoice.amount),
              },
            ];
      const defaultCycle: BillingCycle =
        invoice.billingCycle || (invoice.billingType === "Annual" ? "Annual" : "Monthly");
      setForm({
        invoiceNo: invoice.invoiceNo,
        clientId: invoice.clientId,
        projectId: invoice.projectId || "",
        billingType: invoice.billingType,
        description: invoice.description || "",
        items: existingItems,
        taxPercent: String(invoice.taxPercent),
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        autoBillingEnabled: Boolean(invoice.autoBillingEnabled),
        billingCycle: defaultCycle,
        nextBillingDate:
          invoice.nextBillingDate || addMonths(invoice.issueDate, cycleToMonths(defaultCycle)),
      });
    } else {
      const issue = today();
      setForm({
        invoiceNo: nextInvoiceNumber(invoices),
        clientId: clients[0]?.id || "",
        projectId: projects[0]?.id || "",
        billingType: "Project",
        description: "",
        items: [makeEmptyLineItem()],
        taxPercent: String(financeSettings.gstRate || 0),
        issueDate: issue,
        dueDate: addDays(issue, 15),
        autoBillingEnabled: false,
        billingCycle: "Monthly",
        nextBillingDate: addMonths(issue, 1),
      });
    }
    setInvoiceModalOpen(true);
  };

  const handleBillingTypeChange = (nextType: Invoice["billingType"]) => {
    const isRecurring = nextType === "Maintenance" || nextType === "Monthly" || nextType === "Annual";
    const nextCycle: BillingCycle = nextType === "Annual" ? "Annual" : form.billingCycle || "Monthly";
    setForm((prev) => ({
      ...prev,
      billingType: nextType,
      autoBillingEnabled: isRecurring ? true : false,
      billingCycle: nextCycle,
      nextBillingDate: addMonths(prev.issueDate || today(), cycleToMonths(nextCycle)),
    }));
  };

  const handleCycleChange = (nextCycle: BillingCycle) => {
    setForm((prev) => ({
      ...prev,
      billingCycle: nextCycle,
      nextBillingDate: addMonths(prev.issueDate || today(), cycleToMonths(nextCycle)),
    }));
  };

  const updateLineItem = (id: string, patch: Partial<LineItemDraft>) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addLineItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, makeEmptyLineItem()],
    }));
  };

  const removeLineItem = (id: string) => {
    setForm((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((item) => item.id !== id) };
    });
  };

  const handleRunAutoBilling = () => {
    const generated = runAutoBilling();
    setAutoBillNotice(
      generated > 0
        ? `Generated ${generated} recurring invoice${generated > 1 ? "s" : ""}`
        : "No recurring invoices due today"
    );
    window.setTimeout(() => setAutoBillNotice(null), 3500);
  };

  const saveInvoice = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedItems: InvoiceLineItem[] = form.items
      .map((item) => ({
        id: item.id,
        description: item.description.trim() || "Service item",
        qty: Number(item.qty),
        unitPrice: Number(item.unitPrice),
      }))
      .filter((item) => Number.isFinite(item.qty) && item.qty > 0 && Number.isFinite(item.unitPrice) && item.unitPrice > 0);

    const amount = Math.round(
      parsedItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0) * 100
    ) / 100;
    const taxPercent = Number(form.taxPercent);
    if (!form.invoiceNo.trim() || !form.clientId || parsedItems.length === 0 || amount <= 0) return;
    if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) return;

    const autoEnabled = form.billingType !== "Project" && form.autoBillingEnabled;
    const summaryDescription =
      form.description.trim() ||
      parsedItems.map((item) => item.description).join(" · ");

    const values = {
      invoiceNo: form.invoiceNo.trim(),
      clientId: form.clientId,
      projectId: form.projectId,
      billingType: form.billingType,
      description: summaryDescription,
      items: parsedItems,
      amount,
      taxPercent,
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      autoBillingEnabled: autoEnabled,
      billingCycle: autoEnabled ? form.billingCycle : undefined,
      nextBillingDate: autoEnabled ? form.nextBillingDate : undefined,
    };

    if (editingInvoiceId) {
      updateInvoice(editingInvoiceId, values);
    } else {
      addInvoice({
        ...values,
        status: "Pending",
      });
    }
    setInvoiceModalOpen(false);
    setEditingInvoiceId(null);
  };

  const openPayment = (invoice: Invoice) => {
    setActiveInvoiceId(invoice.id);
    setPaymentForm({
      paidDate: today(),
      receiptNo: invoice.receiptNo || "RCPT-" + invoice.invoiceNo,
      paymentMethodId: invoice.paymentMethodId || financeSettings.defaultPaymentMethodId || activeMethods[0]?.id || "",
      paidAccountId: invoice.paidAccountId || financeSettings.defaultBankAccountId || activeAccounts[0]?.id || "",
      paymentReference: invoice.paymentReference || "",
      paymentNotes: invoice.paymentNotes || "",
    });
    setPaymentModalOpen(true);
  };

  const savePayment = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeInvoiceId || !paymentForm.receiptNo.trim()) return;

    recordInvoicePayment(activeInvoiceId, {
      paidDate: paymentForm.paidDate,
      receiptNo: paymentForm.receiptNo.trim(),
      paymentMethodId: paymentForm.paymentMethodId,
      paidAccountId: paymentForm.paidAccountId,
      paymentReference: paymentForm.paymentReference.trim(),
      paymentNotes: paymentForm.paymentNotes.trim() || undefined,
    });
    setPaymentModalOpen(false);
    setActiveInvoiceId(null);
  };

  const openRefund = (invoice: Invoice) => {
    setActiveInvoiceId(invoice.id);
    setRefundForm({
      refundDate: today(),
      paidAccountId: invoice.paidAccountId || financeSettings.defaultBankAccountId || "",
      paymentMethodId: invoice.paymentMethodId || financeSettings.defaultPaymentMethodId || "",
      paymentReference: "",
    });
    setRefundModalOpen(true);
  };

  const saveRefund = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeInvoiceId) return;
    recordInvoiceRefund(activeInvoiceId, refundForm);
    setRefundModalOpen(false);
    setActiveInvoiceId(null);
  };

  const openBillingSettings = () => {
    setSettingsForm(financeSettings);
    setSettingsModalOpen(true);
  };

  const saveBillingSettings = (event: React.FormEvent) => {
    event.preventDefault();
    updateFinanceSettings(settingsForm);
    setSettingsSaved(true);
    setSettingsModalOpen(false);
    window.setTimeout(() => setSettingsSaved(false), 2500);
  };

  const decorated = invoices.map((invoice) => ({
    invoice,
    status: invoiceStatus(invoice),
    total: grossAmount(invoice),
  }));

  const visible = decorated.filter(
    (item) => filter === "All" || item.status === filter
  );

  const totalBilled = decorated.reduce((sum, item) => sum + item.total, 0);
  const totalPaid = decorated
    .filter((item) => item.status === "Paid")
    .reduce((sum, item) => sum + item.total, 0);
  const totalPending = decorated
    .filter((item) => item.status === "Pending" || item.status === "Overdue")
    .reduce((sum, item) => sum + item.total, 0);
  const overdueCount = decorated.filter((item) => item.status === "Overdue").length;

  const invoiceToPay = invoices.find((invoice) => invoice.id === activeInvoiceId);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Invoices & Billing"
        subtitle="Create invoices, record client payments and keep billing linked to your finance ledger."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {autoBillNotice && <StatusPill label={autoBillNotice} tone="green" />}
            <SecondaryButton onClick={handleRunAutoBilling}>
              <RefreshCw className="h-4 w-4" /> Run Auto-Billing
            </SecondaryButton>
            <SecondaryButton onClick={openBillingSettings}>
              <Settings2 className="h-4 w-4" /> Billing Settings
            </SecondaryButton>
            <PrimaryButton onClick={() => resetInvoiceForm()}>
              <Plus className="h-4 w-4" /> Create Invoice
            </PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AppleCard title="Total Billed" icon={<Receipt className="h-5 w-5" />} lines={[formatINR(totalBilled), invoices.length + " invoice(s)"]} />
        <AppleCard title="Paid" icon={<CheckCircle2 className="h-5 w-5" />} lines={[formatINR(totalPaid), "Payment received"]} />
        <AppleCard title="Outstanding" icon={<CreditCard className="h-5 w-5" />} lines={[formatINR(totalPending), "Pending collection"]} />
        <AppleCard title="Overdue" icon={<CalendarDays className="h-5 w-5" />} lines={[String(overdueCount) + " invoice(s)", "Past due date"]} />
      </div>

      <section className="rounded-[16px] border border-[#e8e8ed] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.035)]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#1d1d1f]">Payment details on invoices</h2>
            <p className="mt-1 text-[12px] text-[#6e6e73]">The account selected in Billing Settings is shown as your receiving account.</p>
          </div>
          {settingsSaved && <StatusPill label="Settings saved" tone="green" />}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-[12px] bg-[#f5f5f7] p-3">
            <Landmark className="h-5 w-5 text-[#0071e3]" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#6e6e73]">Receiving account</p>
              <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{defaultAccount?.name || "Not selected"}</p>
              <p className="truncate text-[11px] text-[#6e6e73]">{defaultAccount ? defaultAccount.bankName + (defaultAccount.accountLast4 ? " · •••• " + defaultAccount.accountLast4 : "") : "Select an account in Billing Settings"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-[12px] bg-[#f5f5f7] p-3">
            <FileText className="h-5 w-5 text-[#0071e3]" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#6e6e73]">Payment instructions</p>
              <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">{financeSettings.invoicePaymentDetails || "Not configured"}</p>
              <p className="text-[11px] text-[#6e6e73]">Default GST {financeSettings.gstRate}%</p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {(["All", "Pending", "Overdue", "Paid", "Refunded"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={"rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors " + (
              filter === status
                ? "bg-[#1d1d1f] text-white"
                : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]"
            )}
          >
            {status}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-5 w-5" />}
          title="No invoices found"
          description="Create an invoice to start tracking client billing."
          action={<PrimaryButton onClick={() => resetInvoiceForm()}><Plus className="h-4 w-4" /> Create Invoice</PrimaryButton>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visible.map(({ invoice, status, total }) => {
            const client = clients.find((item) => item.id === invoice.clientId);
            const project = projects.find((item) => item.id === invoice.projectId);
            const account = financeAccounts.find((item) => item.id === invoice.paidAccountId);
            const method = financePaymentMethods.find((item) => item.id === invoice.paymentMethodId);
            const tone = status === "Paid" ? "green" : status === "Overdue" ? "red" : status === "Pending" ? "amber" : "neutral";

            return (
              <AppleCard
                key={invoice.id}
                title={invoice.invoiceNo + " · " + (client?.company || "Client")}
                icon={<Receipt className="h-5 w-5" />}
                badge={
                  <div className="flex flex-wrap gap-1.5">
                    <StatusPill label={status} tone={tone} />
                    <StatusPill label={invoice.billingType} tone="blue" />
                    {invoice.autoBillingEnabled && (
                      <StatusPill
                        label={"Auto-Bill · " + (invoice.billingCycle || "Monthly")}
                        tone="green"
                      />
                    )}
                    {invoice.autoGeneratedFromId && (
                      <StatusPill label="Auto-Generated" tone="neutral" />
                    )}
                  </div>
                }
                lines={[
                  invoice.description || project?.name || "General service",
                  "Client ID: " + invoice.clientId,
                  "Subtotal " + formatINR(invoice.amount) + " · GST " + invoice.taxPercent + "%",
                  "Total " + formatINR(total),
                  "Issued " + invoice.issueDate + " · Due " + invoice.dueDate,
                  ...(invoice.autoBillingEnabled && invoice.nextBillingDate
                    ? [
                        "Next auto-bill " +
                          invoice.nextBillingDate +
                          " (" +
                          (invoice.billingCycle || "Monthly") +
                          ")",
                      ]
                    : []),
                  ...(invoice.paidDate ? ["Paid " + invoice.paidDate + " · " + (method?.name || "Payment recorded")] : []),
                  ...(invoice.receiptNo ? ["Receipt " + invoice.receiptNo] : []),
                  ...(account ? ["Received into " + account.name] : []),
                  ...(invoice.paymentReference ? ["Reference " + invoice.paymentReference] : []),
                ]}
              >
                <div className="space-y-3">
                  {(invoice.items || []).length > 0 && (
                    <div className="rounded-[10px] border border-[#f0f0f5] bg-[#f9f9fb] p-2.5 text-[12px]">
                      <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#86868b]">
                        Line Items ({(invoice.items || []).length})
                      </div>
                      <div className="space-y-1">
                        {(invoice.items || []).map((li) => (
                          <div key={li.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[#1d1d1f]">
                              {li.description}{" "}
                              <span className="text-[#86868b]">
                                × {li.qty} @ {formatINR(li.unitPrice)}
                              </span>
                            </span>
                            <span className="shrink-0 font-medium text-[#1d1d1f]">
                              {formatINR(li.qty * li.unitPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {status !== "Paid" && status !== "Refunded" && (
                      <PrimaryButton onClick={() => openPayment(invoice)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Record Payment
                      </PrimaryButton>
                    )}
                    {status === "Paid" && (
                      <SecondaryButton onClick={() => openRefund(invoice)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Record Refund
                      </SecondaryButton>
                    )}
                    {status !== "Paid" && status !== "Refunded" && (
                      <>
                        <SecondaryButton onClick={() => resetInvoiceForm(invoice)}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </SecondaryButton>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm("Delete this invoice?")) deleteInvoice(invoice.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[12px] font-medium text-[#c43d3d] hover:bg-[#fff0f0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </>
                    )}
                    <label className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] px-3 py-1.5 text-[12px] font-medium text-[#1d1d1f] cursor-pointer">
                      <Paperclip className="h-3.5 w-3.5 text-[#0071e3]" />
                      Attach
                      <input
                        type="file"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const att = await saveFileAsAttachment(file);
                          const item: AttachmentItem = {
                            id: `att-${Date.now()}`,
                            ...att,
                            uploadedAt: new Date().toISOString().slice(0, 10),
                          };
                          updateInvoice(invoice.id, {
                            attachments: [...(invoice.attachments || []), item],
                          });
                        }}
                      />
                    </label>
                  </div>

                  {(invoice.attachments || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(invoice.attachments || []).map((att) => (
                        <span
                          key={att.id}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#e8e8ed] bg-[#f5f5f7] px-2.5 py-1 text-[11.5px]"
                        >
                          <Paperclip className="h-3 w-3 text-[#0071e3]" />
                          <a
                            href={att.dataUrl}
                            download={att.name}
                            className="max-w-[140px] truncate text-[#0071e3] hover:underline"
                          >
                            {att.name}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              updateInvoice(invoice.id, {
                                attachments: (invoice.attachments || []).filter(
                                  (a) => a.id !== att.id
                                ),
                              })
                            }
                            className="text-[#86868b] hover:text-[#c92a2a] cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2 border-t border-[#f0f0f5] pt-2">
                    {(invoice.comments || []).map((cm) => (
                      <div
                        key={cm.id}
                        className="flex items-start justify-between gap-2 rounded-[8px] bg-[#f5f5f7]/70 px-2.5 py-1.5 text-[12px]"
                      >
                        <div>
                          <span className="text-[#1d1d1f]">{cm.text}</span>
                          <span className="block text-[10.5px] text-[#86868b]">
                            {cm.author} · {cm.createdAt}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateInvoice(invoice.id, {
                              comments: (invoice.comments || []).filter((c) => c.id !== cm.id),
                            })
                          }
                          className="shrink-0 text-[#86868b] hover:text-[#c92a2a] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <div className="flex items-center gap-1.5">
                      <input
                        value={commentMap[invoice.id] || ""}
                        onChange={(e) =>
                          setCommentMap((m) => ({ ...m, [invoice.id]: e.target.value }))
                        }
                        placeholder="Add comment..."
                        className="h-8 flex-1 rounded-[8px] border border-[#d2d2d7] px-2.5 text-[12px] focus:border-[#0071e3] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const txt = (commentMap[invoice.id] || "").trim();
                          if (!txt) return;
                          const item: CommentItem = {
                            id: `cm-${Date.now()}`,
                            author: "Admin",
                            text: txt,
                            createdAt: new Date().toLocaleDateString("en-IN"),
                          };
                          updateInvoice(invoice.id, {
                            comments: [...(invoice.comments || []), item],
                          });
                          setCommentMap((m) => ({ ...m, [invoice.id]: "" }));
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[8px] bg-[#f5f5f7] px-2.5 text-[11.5px] font-medium text-[#1d1d1f] hover:bg-[#e8e8ed]"
                      >
                        <MessageSquare className="h-3 w-3 text-[#0071e3]" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </AppleCard>
            );
          })}
        </div>
      )}

      <AppleModal
        open={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        title={editingInvoiceId ? "Edit Invoice" : "Create Invoice"}
      >
        {(() => {
          const liveSubtotal = computeItemsSubtotal(form.items);
          const liveGst = liveSubtotal * (Number(form.taxPercent) || 0) / 100;
          const liveTotal = Math.round(liveSubtotal + liveGst);
          const isRecurringType = form.billingType !== "Project";
          return (
            <form onSubmit={saveInvoice} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Invoice number">
                  <input required className={inputClass} value={form.invoiceNo} onChange={(event) => setForm({ ...form, invoiceNo: event.target.value })} />
                </Field>
                <Field label="Billing type">
                  <select className={inputClass} value={form.billingType} onChange={(event) => handleBillingTypeChange(event.target.value as Invoice["billingType"])}>
                    <option value="Project">Project</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Annual">Annual</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </Field>
              </div>
              <Field label="Client">
                <select required className={inputClass} value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })}>
                  <option value="">Select client</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.company || client.name}</option>)}
                </select>
              </Field>
              <Field label="Project (optional)">
                <select className={inputClass} value={form.projectId} onChange={(event) => setForm({ ...form, projectId: event.target.value })}>
                  <option value="">No project</option>
                  {projects.filter((project) => !form.clientId || project.clientId === form.clientId).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
              </Field>

              <div className="space-y-2 rounded-[12px] border border-[#e8e8ed] bg-[#fbfbfd] p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#1d1d1f]">Line items</span>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#e8f2ff] px-2.5 py-1 text-[11.5px] font-medium text-[#0071e3] hover:bg-[#d8e9ff]"
                  >
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {form.items.map((item, idx) => {
                    const rowTotal = (Number(item.qty) || 0) * (Number(item.unitPrice) || 0);
                    return (
                      <div key={item.id} className="rounded-[10px] border border-[#e8e8ed] bg-white p-2.5 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            required
                            className={inputClass}
                            value={item.description}
                            onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                            placeholder={`Item ${idx + 1} — service / work delivered`}
                          />
                          {form.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLineItem(item.id)}
                              title="Remove item"
                              className="shrink-0 cursor-pointer rounded-full p-1.5 text-[#86868b] hover:bg-[#fff0f0] hover:text-[#c43d3d]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 items-center gap-2">
                          <div>
                            <label className="mb-0.5 block text-[10.5px] text-[#86868b]">Qty</label>
                            <input
                              required
                              min="1"
                              step="1"
                              type="number"
                              className={inputClass}
                              value={item.qty}
                              onChange={(e) => updateLineItem(item.id, { qty: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[10.5px] text-[#86868b]">Rate (₹)</label>
                            <input
                              required
                              min="0.01"
                              step="0.01"
                              type="number"
                              className={inputClass}
                              value={item.unitPrice}
                              onChange={(e) => updateLineItem(item.id, { unitPrice: e.target.value })}
                              placeholder="0"
                            />
                          </div>
                          <div className="text-right">
                            <span className="block text-[10.5px] text-[#86868b]">Amount</span>
                            <span className="text-[13px] font-semibold text-[#1d1d1f]">
                              {formatINR(rowTotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {isRecurringType && (
                <div className="space-y-2.5 rounded-[12px] border border-[#d6e6ff] bg-[#f4f8ff] p-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 text-[#0071e3]" />
                      <div>
                        <span className="block text-[12.5px] font-semibold text-[#1d1d1f]">
                          Auto-Billing ({form.billingType})
                        </span>
                        <span className="block text-[11px] text-[#6e6e73]">
                          Automatically generate the next recurring invoice when due.
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.autoBillingEnabled}
                      onChange={(e) => setForm({ ...form, autoBillingEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#0071e3]"
                    />
                  </label>
                  {form.autoBillingEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <Field label="Billing cycle">
                        <select
                          className={inputClass}
                          value={form.billingCycle}
                          onChange={(e) => handleCycleChange(e.target.value as BillingCycle)}
                        >
                          <option value="Monthly">Monthly</option>
                          <option value="Quarterly">Quarterly</option>
                          <option value="Half-Yearly">Half-Yearly</option>
                          <option value="Annual">Annual</option>
                        </select>
                      </Field>
                      <Field label="Next auto-bill date">
                        <input
                          required
                          type="date"
                          className={inputClass}
                          value={form.nextBillingDate}
                          onChange={(e) => setForm({ ...form, nextBillingDate: e.target.value })}
                        />
                      </Field>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="GST (%)">
                  <input min="0" max="100" step="0.01" type="number" className={inputClass} value={form.taxPercent} onChange={(event) => setForm({ ...form, taxPercent: event.target.value })} />
                </Field>
                <Field label="Issue date">
                  <input required type="date" className={inputClass} value={form.issueDate} onChange={(event) => setForm({ ...form, issueDate: event.target.value })} />
                </Field>
                <Field label="Due date">
                  <input required type="date" className={inputClass} value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} />
                </Field>
              </div>
              <div className="rounded-[10px] bg-[#f5f5f7] p-3 text-[13px]">
                <div className="flex justify-between text-[#6e6e73]"><span>Subtotal ({form.items.length} item{form.items.length > 1 ? "s" : ""})</span><span>{formatINR(liveSubtotal)}</span></div>
                <div className="mt-1 flex justify-between text-[#6e6e73]"><span>GST</span><span>{formatINR(liveGst)}</span></div>
                <div className="mt-2 flex justify-between border-t border-[#e3e3e8] pt-2 font-semibold text-[#1d1d1f]"><span>Total</span><span>{formatINR(liveTotal)}</span></div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton onClick={() => setInvoiceModalOpen(false)}>Cancel</SecondaryButton>
                <PrimaryButton type="submit">{editingInvoiceId ? "Save Changes" : "Create Invoice"}</PrimaryButton>
              </div>
            </form>
          );
        })()}
      </AppleModal>

      <AppleModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Record Invoice Payment"
        subtitle={invoiceToPay ? invoiceToPay.invoiceNo + " · " + formatINR(grossAmount(invoiceToPay)) : "Enter received payment details."}
      >
        <form onSubmit={savePayment} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Payment date">
              <input required type="date" className={inputClass} value={paymentForm.paidDate} onChange={(event) => setPaymentForm({ ...paymentForm, paidDate: event.target.value })} />
            </Field>
            <Field label="Receipt number">
              <input required className={inputClass} value={paymentForm.receiptNo} onChange={(event) => setPaymentForm({ ...paymentForm, receiptNo: event.target.value })} />
            </Field>
            <Field label="Received account">
              <select className={inputClass} value={paymentForm.paidAccountId} onChange={(event) => setPaymentForm({ ...paymentForm, paidAccountId: event.target.value })}>
                <option value="">Not specified</option>
                {activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </Field>
            <Field label="Payment method">
              <select className={inputClass} value={paymentForm.paymentMethodId} onChange={(event) => setPaymentForm({ ...paymentForm, paymentMethodId: event.target.value })}>
                <option value="">Not specified</option>
                {activeMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Payment reference / UTR">
            <input className={inputClass} value={paymentForm.paymentReference} onChange={(event) => setPaymentForm({ ...paymentForm, paymentReference: event.target.value })} />
          </Field>
          <Field label="Notes">
            <textarea rows={2} className={inputClass} value={paymentForm.paymentNotes} onChange={(event) => setPaymentForm({ ...paymentForm, paymentNotes: event.target.value })} />
          </Field>
          <p className="rounded-[10px] bg-[#f5f5f7] p-3 text-[11px] leading-[1.5] text-[#6e6e73]">
            Saving this payment marks the invoice as paid and adds one matching income entry to Finance. Bank balances remain unchanged until you update them manually.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setPaymentModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Payment</PrimaryButton>
          </div>
        </form>
      </AppleModal>

      <AppleModal
        open={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Record Invoice Refund"
        subtitle={invoiceToPay ? invoiceToPay.invoiceNo + " · " + formatINR(grossAmount(invoiceToPay)) : "Enter refund details."}
      >
        <form onSubmit={saveRefund} className="space-y-3.5">
          <Field label="Refund date">
            <input required type="date" className={inputClass} value={refundForm.refundDate} onChange={(event) => setRefundForm({ ...refundForm, refundDate: event.target.value })} />
          </Field>
          <Field label="Refunded from account">
            <select className={inputClass} value={refundForm.paidAccountId} onChange={(event) => setRefundForm({ ...refundForm, paidAccountId: event.target.value })}>
              <option value="">Not specified</option>
              {activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
            </select>
          </Field>
          <Field label="Payment method">
            <select className={inputClass} value={refundForm.paymentMethodId} onChange={(event) => setRefundForm({ ...refundForm, paymentMethodId: event.target.value })}>
              <option value="">Not specified</option>
              {activeMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
            </select>
          </Field>
          <Field label="Refund reference">
            <input className={inputClass} value={refundForm.paymentReference} onChange={(event) => setRefundForm({ ...refundForm, paymentReference: event.target.value })} />
          </Field>
          <p className="rounded-[10px] bg-[#f5f5f7] p-3 text-[11px] leading-[1.5] text-[#6e6e73]">
            Saving the refund marks the invoice as refunded and adds one matching expense entry to Finance. Your manually maintained bank balance is not changed.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setRefundModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Refund</PrimaryButton>
          </div>
        </form>
      </AppleModal>

      <AppleModal
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        title="Billing Settings"
      >
        <form onSubmit={saveBillingSettings} className="space-y-3.5">
          <Field label="Company name">
            <input className={inputClass} value={settingsForm.companyName} onChange={(event) => setSettingsForm({ ...settingsForm, companyName: event.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="GSTIN">
              <input className={inputClass} value={settingsForm.gstin} onChange={(event) => setSettingsForm({ ...settingsForm, gstin: event.target.value.toUpperCase() })} />
            </Field>
            <Field label="PAN">
              <input className={inputClass} value={settingsForm.pan} onChange={(event) => setSettingsForm({ ...settingsForm, pan: event.target.value.toUpperCase() })} />
            </Field>
          </div>
          <Field label="Registered address">
            <textarea rows={2} className={inputClass} value={settingsForm.registeredAddress} onChange={(event) => setSettingsForm({ ...settingsForm, registeredAddress: event.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Default GST (%)">
              <input type="number" min="0" max="100" step="0.01" className={inputClass} value={settingsForm.gstRate} onChange={(event) => setSettingsForm({ ...settingsForm, gstRate: Number(event.target.value) })} />
            </Field>
            <Field label="Default bank account">
              <select className={inputClass} value={settingsForm.defaultBankAccountId} onChange={(event) => setSettingsForm({ ...settingsForm, defaultBankAccountId: event.target.value })}>
                <option value="">Not selected</option>
                {activeAccounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Default payment method">
            <select className={inputClass} value={settingsForm.defaultPaymentMethodId} onChange={(event) => setSettingsForm({ ...settingsForm, defaultPaymentMethodId: event.target.value })}>
              <option value="">Not selected</option>
              {activeMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
            </select>
          </Field>
          <Field label="Payment instructions">
            <textarea rows={3} className={inputClass} value={settingsForm.invoicePaymentDetails} onChange={(event) => setSettingsForm({ ...settingsForm, invoicePaymentDetails: event.target.value })} placeholder="UPI ID, bank transfer details or payment instructions to show on invoices" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setSettingsModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Billing Settings</PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}
