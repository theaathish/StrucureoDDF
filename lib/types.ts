export type AdminNavId =
  | "dashboard"
  | "clients"
  | "developers"
  | "finance"
  | "invoices"
  | "reports"
  | "settings";

export type ProjectStatus = "Active" | "Pending" | "Completed" | "Archived";
export type Priority = "Low" | "Medium" | "High" | "Critical";

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  assigneeId: string;
  sprint: string;
  priority: Priority;
  status: "Todo" | "In Progress" | "Review" | "Done";
  dueDate: string;
  overdue?: boolean;
  type: "Task" | "Bug" | "Maintenance" | "Change Request";
}

export interface ProjectApproval {
  id: string;
  projectId: string;
  title: string;
  category: "Requirement" | "Design" | "Invoice" | "Change Request";
  requestedBy: string;
  status: "Pending" | "Approved" | "Changes Requested";
  date: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  clientId: string;
  developerIds: string[];
  budget: number;
  devCost: number;
  resourceCost: number;
  hostingCost: number;
  revenue: number;
  deadline: string;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  timeline: string;
  maintenanceSchedule: string;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface CommentItem {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  industry: string;
  email: string;
  supportEmails?: string[];
  phone: string;
  status: "Active" | "Inactive";
  invitedAt: string;
  notes: string;
  attachments?: AttachmentItem[];
  comments?: CommentItem[];
}

export interface Developer {
  id: string;
  name: string;
  email: string;
  role: string;
  skills: string[];
  status: "Active" | "Inactive";
  workload: number;
  completedTasks: number;
  commitsThisMonth: number;
  lastLogin: string;
  lastLogout: string;
  permissions: string[];
}

export type RequirementBlockType = "text" | "flow" | "image" | "code";

export interface RequirementDoc {
  id: string;
  projectId: string;
  clientId: string;
  title: string;
  blockType: RequirementBlockType;
  content: string; // text notes, flow steps ("Step A -> Step B -> Step C"), image URL/dataURL, or code/firmware snippet
  language?: string; // for code/firmware blocks
  source: "Admin" | "Client Request";
  status: "Draft" | "Pending Approval" | "Approved" | "Revision Requested";
  version: string;
  updatedAt: string;
}

export interface VaultSecret {
  id: string;
  projectId: string;
  title: string;
  category:
    | "Auth Credential"
    | "Server Key / SSH"
    | "API Key"
    | "Database URL"
    | "Env Variable"
    | "Certificate";
  usernameOrKey: string;
  secretValue: string;
  notes?: string;
  updatedAt: string;
}

export interface ProjectResource {
  id: string;
  projectId: string;
  label: string;
  type: "Server" | "Git URL" | "Main URL" | "Staging URL" | "Domain / DNS" | "Other";
  value: string;
  notes?: string;
  updatedAt: string;
}

export type FinanceTransactionType = "Income" | "Expense" | "Transfer";

export interface FinanceBankAccount {
  id: string;
  name: string;
  bankName: string;
  holderName: string;
  accountType: "Current" | "Savings" | "Cash" | "Wallet";
  accountLast4: string;
  ifsc: string;
  branch: string;
  openingBalance: number;
  /** Manually entered balance; it is not calculated from ledger transactions. */
  currentBalance: number;
  isPrimary: boolean;
  status: "Active" | "Archived";
  createdAt: string;
}

export interface FinancePaymentMethod {
  id: string;
  name: string;
  kind: "Bank Transfer" | "UPI" | "Cash" | "Credit Card" | "Debit Card" | "Cheque" | "Payment Gateway" | "Other";
  active: boolean;
}

export interface FinanceCategory {
  id: string;
  name: string;
  type: "Income" | "Expense";
  active: boolean;
}

export interface FinanceSettings {
  companyName: string;
  gstin: string;
  pan: string;
  registeredAddress: string;
  currency: "INR";
  financialYearStartMonth: number;
  defaultBankAccountId: string;
  defaultPaymentMethodId: string;
  invoicePaymentDetails: string;
  gstRate: number;
}

export interface FinanceTransaction {
  id: string;
  date: string;
  type: FinanceTransactionType;
  category: string;
  description: string;
  /** New entries store a FinanceBankAccount id. Legacy entries may contain the old account label. */
  account: string;
  amount: number;
  projectId?: string;
  paymentMethod?: string;
  reference?: string;
  notes?: string;
  transferToAccount?: string;
  invoiceId?: string;
  status: "Reconciled" | "Pending";
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export type BillingCycle = "Monthly" | "Quarterly" | "Half-Yearly" | "Annual";

export interface Invoice {
  id: string;
  invoiceNo: string;
  clientId: string;
  projectId: string;
  billingType: "Monthly" | "Annual" | "Project" | "Maintenance";
  amount: number;
  taxPercent: number;
  status: "Paid" | "Pending" | "Overdue" | "Refunded";
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  receiptNo?: string;
  description?: string;
  items?: InvoiceLineItem[];
  autoBillingEnabled?: boolean;
  billingCycle?: BillingCycle;
  nextBillingDate?: string;
  autoGeneratedFromId?: string;
  paymentMethodId?: string;
  paidAccountId?: string;
  paymentReference?: string;
  paymentNotes?: string;
  attachments?: AttachmentItem[];
  comments?: CommentItem[];
}

export interface ActivityLog {
  id: string;
  dateIso: string; // YYYY-MM-DD for green-box heatmap
  timestamp: string;
  actor: string;
  category: "Auth" | "Project" | "Client" | "Finance" | "Vault" | "System";
  message: string;
  projectId?: string;
}
