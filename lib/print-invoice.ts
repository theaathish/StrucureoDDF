import type { Client, FinanceSettings, Invoice, Project } from "./types";
import { formatINR } from "./store";

function esc(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printStrucureoInvoice({
  invoice,
  client,
  project,
  financeSettings,
  statusLabel,
}: {
  invoice: Invoice;
  client: Client;
  project?: Project | null;
  financeSettings: FinanceSettings;
  statusLabel: string;
}) {
  const subtotal = invoice.amount;
  const taxAmount = Math.round(subtotal * (invoice.taxPercent / 100));
  const total = subtotal + taxAmount;

  const itemsHtml =
    invoice.items && invoice.items.length > 0
      ? invoice.items
          .map(
            (item) => `
            <tr>
              <td class="cell-desc">${esc(item.description)}</td>
              <td class="cell-num">${item.qty}</td>
              <td class="cell-num">${esc(formatINR(item.unitPrice))}</td>
              <td class="cell-num cell-strong">${esc(formatINR(item.qty * item.unitPrice))}</td>
            </tr>`
          )
          .join("")
      : `
          <tr>
            <td class="cell-desc">${esc(invoice.description || `${invoice.billingType} Billing${project ? ` — ${project.name}` : ""}`)}</td>
            <td class="cell-num">1</td>
            <td class="cell-num">${esc(formatINR(subtotal))}</td>
            <td class="cell-num cell-strong">${esc(formatINR(subtotal))}</td>
          </tr>`;

  const statusColor =
    statusLabel === "Paid"
      ? "background:#eaf8ee;color:#1a7f37;border-color:#c6ebd0;"
      : statusLabel === "Overdue" || statusLabel === "Refunded"
      ? "background:#ffeceb;color:#c92a2a;border-color:#ffd0ce;"
      : "background:#fff4e5;color:#b25e09;border-color:#ffe0b2;";

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${esc(invoice.invoiceNo)} — Strucureo</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #1d1d1f;
      font-family: "IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .page {
      position: relative;
      width: 210mm;
      min-height: 297mm;
      padding: 18mm 18mm 15mm 18mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background-color: #ffffff;
      background-image:
        radial-gradient(ellipse 58% 32% at 62% -4%, rgba(192, 186, 218, 0.52) 0%, rgba(192, 186, 218, 0.14) 55%, transparent 80%),
        radial-gradient(ellipse 46% 30% at 96% 4%, rgba(250, 205, 176, 0.62) 0%, rgba(250, 205, 176, 0.18) 52%, transparent 80%),
        radial-gradient(ellipse 38% 36% at -4% 48%, rgba(243, 232, 220, 0.58) 0%, rgba(243, 232, 220, 0.14) 55%, transparent 80%);
    }
    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    .wordmark {
      height: 30px;
      width: auto;
      object-fit: contain;
    }
    .inv-badge-wrap {
      text-align: right;
    }
    .inv-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #525257;
      margin: 0;
    }
    .inv-no {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #111113;
      margin: 3px 0 6px 0;
    }
    .pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      border: 1px solid transparent;
    }
    .divider {
      height: 1px;
      background: rgba(29, 29, 31, 0.12);
      margin: 22px 0;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      font-size: 12.5px;
      line-height: 1.55;
    }
    .meta-title {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #6e6e73;
      margin: 0 0 6px 0;
    }
    .meta-strong {
      font-size: 14px;
      font-weight: 700;
      color: #111113;
      margin: 0 0 2px 0;
    }
    .meta-muted {
      color: #525257;
      margin: 0;
    }
    .dates-strip {
      margin-top: 20px;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.78);
      border: 1px solid #e5e5ea;
      font-size: 12px;
    }
    .dates-strip span {
      display: block;
      font-size: 10.5px;
      color: #6e6e73;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 2px;
    }
    .dates-strip strong {
      color: #111113;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 22px;
      font-size: 12.5px;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid #e5e5ea;
      border-radius: 12px;
      overflow: hidden;
    }
    thead th {
      background: #f5f5f7;
      color: #525257;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 10px 14px;
      text-align: left;
      border-bottom: 1px solid #e5e5ea;
    }
    thead th.cell-num { text-align: right; }
    tbody td {
      padding: 12px 14px;
      border-bottom: 1px solid #f0f0f5;
      color: #1d1d1f;
    }
    tbody tr:last-child td { border-bottom: none; }
    .cell-num { text-align: right; white-space: nowrap; }
    .cell-strong { font-weight: 600; color: #111113; }
    .totals {
      margin-top: 16px;
      margin-left: auto;
      width: 260px;
      padding: 14px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.85);
      border: 1px solid #e5e5ea;
      font-size: 13px;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      color: #525257;
    }
    .totals-final {
      display: flex;
      justify-content: space-between;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid #d2d2d7;
      font-size: 15px;
      font-weight: 700;
      color: #111113;
    }
    .payment-box {
      margin-top: 22px;
      padding: 14px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.82);
      border: 1px solid #e5e5ea;
      break-inside: avoid;
    }
    .payment-box pre {
      margin: 6px 0 0 0;
      font-family: "IBM Plex Sans", sans-serif;
      font-size: 12.5px;
      line-height: 1.6;
      color: #1d1d1f;
      white-space: pre-wrap;
    }
    footer {
      margin-top: 28px;
      padding-top: 14px;
      border-top: 1px solid rgba(29, 29, 31, 0.8);
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      font-size: 11.5px;
      break-inside: avoid;
    }
    .foot-title {
      font-weight: 700;
      color: #111113;
      margin: 0;
    }
    .foot-val {
      color: #424245;
      margin: 2px 0 0 0;
    }
  </style>
</head>
<body>
  <div class="page">
    <div>
      <div class="header">
        <div>
          <img src="${origin}/strucureo-wordmark.png?v=3" alt="Strucureo" class="wordmark" />
        </div>
        <div class="inv-badge-wrap">
          <p class="inv-label">Official Invoice</p>
          <p class="inv-no">${esc(invoice.invoiceNo)}</p>
          <span class="pill" style="${statusColor}">${esc(statusLabel)}</span>
        </div>
      </div>

      <div class="divider"></div>

      <div class="meta-grid">
        <div>
          <p class="meta-title">From</p>
          <p class="meta-strong">${esc(financeSettings.companyName || "Strucureo")}</p>
          ${financeSettings.registeredAddress ? `<p class="meta-muted">${esc(financeSettings.registeredAddress)}</p>` : ""}
          ${financeSettings.gstin ? `<p class="meta-muted">GSTIN: ${esc(financeSettings.gstin)}</p>` : ""}
          ${financeSettings.pan ? `<p class="meta-muted">PAN: ${esc(financeSettings.pan)}</p>` : ""}
        </div>
        <div>
          <p class="meta-title">Bill To</p>
          <p class="meta-strong">${esc(client.company)}</p>
          <p class="meta-muted">${esc(client.name)}</p>
          <p class="meta-muted">${esc(client.email)}</p>
          ${client.phone ? `<p class="meta-muted">${esc(client.phone)}</p>` : ""}
        </div>
      </div>

      <div class="dates-strip">
        <div><span>Project</span><strong>${esc(project?.name || "General")}</strong></div>
        <div><span>Billing Type</span><strong>${esc(invoice.billingType)}</strong></div>
        <div><span>Issue Date</span><strong>${esc(invoice.issueDate)}</strong></div>
        <div><span>Due Date</span><strong>${esc(invoice.dueDate)}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th class="cell-num">Qty</th>
            <th class="cell-num">Rate</th>
            <th class="cell-num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="totals-row">
          <span>Subtotal</span>
          <span>${esc(formatINR(subtotal))}</span>
        </div>
        ${
          invoice.taxPercent > 0
            ? `<div class="totals-row"><span>Tax (${invoice.taxPercent}%)</span><span>${esc(formatINR(taxAmount))}</span></div>`
            : ""
        }
        <div class="totals-final">
          <span>${statusLabel === "Paid" ? "Total Paid" : "Total Due"}</span>
          <span>${esc(formatINR(total))}</span>
        </div>
      </div>

      ${
        invoice.receiptNo || invoice.paidDate
          ? `<div class="payment-box">
              <p class="meta-title">Payment Confirmation</p>
              <p class="meta-muted">${invoice.receiptNo ? `Receipt No: <strong>${esc(invoice.receiptNo)}</strong>` : ""}${invoice.paidDate ? ` · Paid on <strong>${esc(invoice.paidDate)}</strong>` : ""}${invoice.paymentReference ? ` · Ref: ${esc(invoice.paymentReference)}` : ""}</p>
            </div>`
          : financeSettings.invoicePaymentDetails
          ? `<div class="payment-box">
              <p class="meta-title">Payment Instructions</p>
              <pre>${esc(financeSettings.invoicePaymentDetails)}</pre>
            </div>`
          : ""
      }
    </div>

    <footer>
      <div>
        <p class="foot-title">Website</p>
        <p class="foot-val">www.strucureo.com</p>
      </div>
      <div style="text-align:right;">
        <p class="foot-title">E-mail</p>
        <p class="foot-val">support@strucureo.com</p>
      </div>
    </footer>
  </div>
</body>
</html>`);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1000);
    }
  };

  const imgs = Array.from(doc.querySelectorAll("img"));
  if (imgs.length === 0) {
    setTimeout(triggerPrint, 250);
  } else {
    let pending = imgs.length;
    const done = () => {
      pending -= 1;
      if (pending <= 0) setTimeout(triggerPrint, 250);
    };
    imgs.forEach((img) => {
      if (img.complete) done();
      else {
        img.onload = done;
        img.onerror = done;
      }
    });
  }
}
