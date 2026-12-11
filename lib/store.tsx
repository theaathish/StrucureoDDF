"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { onValue, ref, set } from "firebase/database";
import { auth, rtdb } from "./firebase";
import { isAdminEmail } from "./admin-config";
import type {
  ActivityLog,
  Client,
  Developer,
  FinanceTransaction,
  FinanceBankAccount,
  FinancePaymentMethod,
  FinanceCategory,
  FinanceSettings,
  Invoice,
  Project,
  ProjectApproval,
  ProjectResource,
  ProjectTask,
  RequirementDoc,
  VaultSecret,
} from "./types";

interface AdminState {
  projects: Project[];
  tasks: ProjectTask[];
  approvals: ProjectApproval[];
  clients: Client[];
  developers: Developer[];
  requirements: RequirementDoc[];
  secrets: VaultSecret[];
  projectResources: ProjectResource[];
  transactions: FinanceTransaction[];
  financeAccounts: FinanceBankAccount[];
  financePaymentMethods: FinancePaymentMethod[];
  financeCategories: FinanceCategory[];
  financeSettings: FinanceSettings;
  invoices: Invoice[];
  logs: ActivityLog[];
}

const STORAGE_KEY = "strucureo_os_admin_v3";

const INITIAL_STATE: AdminState = {
  clients: [],
  developers: [
    {
      id: "dev-admin",
      name: "Aathishkumar S",
      email: "aathishpirate@gmail.com",
      role: "Admin",
      skills: ["Next.js", "Firebase", "Cloud"],
      status: "Active",
      workload: 0,
      completedTasks: 0,
      commitsThisMonth: 0,
      lastLogin: "Active now",
      lastLogout: "—",
      permissions: ["Full Admin"],
    },
  ],
  projects: [],
  tasks: [],
  approvals: [],
  requirements: [],
  secrets: [],
  projectResources: [],
  transactions: [],
  financeAccounts: [
    {
      id: "acc-kotak-8693",
      name: "Kotak Mahindra Bank (0048938693)",
      bankName: "Kotak Mahindra Bank",
      holderName: "Strucureo",
      accountType: "Current",
      accountLast4: "8693",
      ifsc: "KKBK0008515",
      branch: "CHENNAI-K.K.NAGAR",
      openingBalance: 0,
      currentBalance: 0,
      isPrimary: true,
      status: "Active",
      createdAt: "2026-12-11",
    },
  ],
  financePaymentMethods: [
    { id: "pm-bank-transfer", name: "Bank Transfer", kind: "Bank Transfer", active: true },
    { id: "pm-upi", name: "UPI", kind: "UPI", active: true },
    { id: "pm-cash", name: "Cash", kind: "Cash", active: true },
    { id: "pm-credit-card", name: "Credit Card", kind: "Credit Card", active: true },
    { id: "pm-debit-card", name: "Debit Card", kind: "Debit Card", active: true },
    { id: "pm-cheque", name: "Cheque", kind: "Cheque", active: true },
    { id: "pm-gateway", name: "Payment Gateway", kind: "Payment Gateway", active: true },
  ],
  financeCategories: [
    { id: "inc-client", name: "Client Payments", type: "Income", active: true },
    { id: "inc-project", name: "Project Revenue", type: "Income", active: true },
    { id: "inc-maintenance", name: "Maintenance Revenue", type: "Income", active: true },
    { id: "inc-hosting", name: "Hosting Revenue", type: "Income", active: true },
    { id: "inc-other", name: "Other Income", type: "Income", active: true },
    { id: "exp-server", name: "Server & Hosting", type: "Expense", active: true },
    { id: "exp-domain", name: "Domain & DNS", type: "Expense", active: true },
    { id: "exp-software", name: "Software Subscriptions", type: "Expense", active: true },
    { id: "exp-employee", name: "Employee Payments", type: "Expense", active: true },
    { id: "exp-freelancer", name: "Freelancer Payments", type: "Expense", active: true },
    { id: "exp-marketing", name: "Marketing", type: "Expense", active: true },
    { id: "exp-hardware", name: "Hardware Purchases", type: "Expense", active: true },
    { id: "exp-office", name: "Office Expenses", type: "Expense", active: true },
    { id: "exp-operations", name: "Operational Expenses", type: "Expense", active: true },
    { id: "exp-other", name: "Other Expenses", type: "Expense", active: true },
  ],
  financeSettings: {
    companyName: "Strucureo",
    gstin: "",
    pan: "",
    registeredAddress: "CHENNAI-K.K.NAGAR",
    currency: "INR",
    financialYearStartMonth: 4,
    defaultBankAccountId: "acc-kotak-8693",
    defaultPaymentMethodId: "pm-bank-transfer",
    invoicePaymentDetails:
      "Bank: Kotak Mahindra Bank\nA/c No.: 0048938693\nIFSC Code: KKBK0008515\nHome Branch: CHENNAI-K.K.NAGAR\nUPI ID: 7448998628@kotakbank",
    gstRate: 0,
  },
  invoices: [],
  logs: [],
};

interface AdminContextValue extends AdminState {
  hydrated: boolean;
  syncStatus: "connecting" | "synced" | "error";
  syncError: string | null;
  forceSyncToCloud: () => Promise<boolean>;
  addProject: (project: Omit<Project, "id">) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  archiveProject: (id: string) => void;
  deleteProject: (id: string) => void;
  addTask: (task: Omit<ProjectTask, "id">) => void;
  updateTask: (id: string, patch: Partial<ProjectTask>) => void;
  updateTaskStatus: (id: string, status: ProjectTask["status"]) => void;
  deleteTask: (id: string) => void;
  addClient: (client: Omit<Client, "id">) => void;
  updateClient: (id: string, patch: Partial<Client>) => void;
  toggleClientStatus: (id: string) => void;
  deleteClient: (id: string) => void;
  addDeveloper: (dev: Omit<Developer, "id">) => void;
  updateDeveloper: (id: string, patch: Partial<Developer>) => void;
  toggleDeveloperStatus: (id: string) => void;
  deleteDeveloper: (id: string) => void;
  addRequirement: (req: Omit<RequirementDoc, "id">) => string;
  updateRequirement: (id: string, patch: Partial<RequirementDoc>) => void;
  deleteRequirement: (id: string) => void;
  approveRequirementAndCreateTicket: (id: string) => void;
  updateRequirementStatus: (id: string, status: RequirementDoc["status"]) => void;
  addSecret: (secret: Omit<VaultSecret, "id">) => void;
  updateSecret: (id: string, patch: Partial<VaultSecret>) => void;
  deleteSecret: (id: string) => void;
  addProjectResource: (res: Omit<ProjectResource, "id">) => void;
  updateProjectResource: (id: string, patch: Partial<ProjectResource>) => void;
  deleteProjectResource: (id: string) => void;
  addTransaction: (txn: Omit<FinanceTransaction, "id">) => void;
  updateTransaction: (id: string, patch: Partial<FinanceTransaction>) => void;
  deleteTransaction: (id: string) => void;
  addFinanceAccount: (account: Omit<FinanceBankAccount, "id">) => void;
  updateFinanceAccount: (id: string, patch: Partial<FinanceBankAccount>) => void;
  archiveFinanceAccount: (id: string) => void;
  setPrimaryFinanceAccount: (id: string) => void;
  addFinancePaymentMethod: (method: Omit<FinancePaymentMethod, "id">) => void;
  toggleFinancePaymentMethod: (id: string) => void;
  addFinanceCategory: (category: Omit<FinanceCategory, "id">) => void;
  toggleFinanceCategory: (id: string) => void;
  updateFinanceSettings: (patch: Partial<FinanceSettings>) => void;
  addInvoice: (inv: Omit<Invoice, "id">) => void;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  recordInvoicePayment: (id: string, payment: {
    paidDate: string;
    receiptNo: string;
    paymentMethodId: string;
    paidAccountId: string;
    paymentReference: string;
    paymentNotes?: string;
  }) => void;
  recordInvoiceRefund: (id: string, refund: {
    refundDate: string;
    paidAccountId: string;
    paymentMethodId: string;
    paymentReference: string;
  }) => void;
  deleteInvoice: (id: string) => void;
  runAutoBilling: () => number;
  addLog: (
    actor: string,
    category: ActivityLog["category"],
    message: string,
    projectId?: string
  ) => void;
  updateLog: (id: string, patch: Partial<ActivityLog>) => void;
  deleteLog: (id: string) => void;
  resetDemoData: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

const STATE_KEYS: (keyof AdminState)[] = [
  "projects",
  "tasks",
  "approvals",
  "clients",
  "developers",
  "requirements",
  "secrets",
  "projectResources",
  "transactions",
  "financeAccounts",
  "financePaymentMethods",
  "financeCategories",
  "financeSettings",
  "invoices",
  "logs",
];

const RTDB_ROOT = "strucureo_os_state";

function normalizeSlice<K extends keyof AdminState>(key: K, raw: unknown): AdminState[K] {
  const defaultVal = INITIAL_STATE[key];
  if (Array.isArray(defaultVal)) {
    if (Array.isArray(raw)) return raw as AdminState[K];
    if (raw && typeof raw === "object") {
      return Object.values(raw as Record<string, unknown>) as AdminState[K];
    }
    return defaultVal;
  }
  if (raw && typeof raw === "object") {
    return raw as AdminState[K];
  }
  return defaultVal;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",")}}`;
}

function mergeAdminState(prev: AdminState, parsed: Partial<AdminState>): AdminState {
  const loadedAccounts =
    parsed.financeAccounts && parsed.financeAccounts.length > 0
      ? parsed.financeAccounts
      : prev.financeAccounts;
  const mergedSettings = {
    ...prev.financeSettings,
    ...(parsed.financeSettings ?? {}),
  };
  if (!mergedSettings.invoicePaymentDetails) {
    mergedSettings.invoicePaymentDetails = prev.financeSettings.invoicePaymentDetails;
  }
  if (!mergedSettings.defaultBankAccountId && loadedAccounts[0]) {
    mergedSettings.defaultBankAccountId = loadedAccounts[0].id;
  }
  return {
    ...prev,
    ...parsed,
    financeAccounts: loadedAccounts.map((account) => ({
      ...account,
      currentBalance:
        typeof account.currentBalance === "number"
          ? account.currentBalance
          : account.openingBalance || 0,
    })),
    financePaymentMethods: parsed.financePaymentMethods ?? prev.financePaymentMethods,
    financeCategories: parsed.financeCategories ?? prev.financeCategories,
    financeSettings: mergedSettings,
  };
}

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AdminState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"connecting" | "synced" | "error">("connecting");
  const [syncError, setSyncError] = useState<string | null>(null);
  const lastSyncedJsonRef = useRef<Partial<Record<keyof AdminState, string>>>({});
  const firestoreReadyRef = useRef(false);
  const skipNextSyncRef = useRef(true);
  const writeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let localParsed: Partial<AdminState> | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        localParsed = JSON.parse(raw) as Partial<AdminState>;
        skipNextSyncRef.current = true;
        // Hydrate cached local state immediately for snappy startup.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState((prev) => mergeAdminState(prev, localParsed!));
      }
    } catch {
      // ignore
    }

    let handledInitialSnapshot = false;
    const rootRef = ref(rtdb, RTDB_ROOT);
    const unsubscribe = onValue(
      rootRef,
      (snapshot) => {
        const isFirstSnap = !handledInitialSnapshot;
        handledInitialSnapshot = true;
        const isAdmin = isAdminEmail(auth.currentUser?.email);
        const val = snapshot.val() as Partial<Record<keyof AdminState, unknown>> | null;

        if (!val) {
          // Only an authenticated Admin should seed RTDB on first-time migration.
          if (isAdmin) {
            const seedState = localParsed
              ? mergeAdminState(INITIAL_STATE, localParsed)
              : INITIAL_STATE;
            firestoreReadyRef.current = true;
            const cleanPayload: Record<string, unknown> = {};
            for (const key of STATE_KEYS) {
              const cleanValue = JSON.parse(JSON.stringify(seedState[key]));
              lastSyncedJsonRef.current[key] = stableStringify(cleanValue);
              cleanPayload[key] = cleanValue;
            }
            set(rootRef, cleanPayload)
              .then(() => {
                setSyncStatus("synced");
                setSyncError(null);
              })
              .catch((err: unknown) => {
                setSyncStatus("error");
                setSyncError((err as { message?: string })?.message || "RTDB write denied");
              });
          } else {
            setSyncStatus("synced");
          }
          setHydrated(true);
          return;
        }

        const remotePartial: Partial<AdminState> = {};
        const keysToPushFromLocal: (keyof AdminState)[] = [];

        for (const key of STATE_KEYS) {
          const remoteVal = normalizeSlice(key, val[key]);
          const localVal = localParsed?.[key];
          const remoteIsEmptyArr = Array.isArray(remoteVal) && remoteVal.length === 0;
          const localHasItems = Array.isArray(localVal) && localVal.length > 0;
          const remoteIsDefaultDevs =
            key === "developers" && Array.isArray(remoteVal) && remoteVal.length <= 1;
          const localHasMoreDevs =
            key === "developers" && Array.isArray(localVal) && localVal.length > 1;

          if (
            isFirstSnap &&
            isAdmin &&
            ((remoteIsEmptyArr && localHasItems) || (remoteIsDefaultDevs && localHasMoreDevs))
          ) {
            (remotePartial as Record<string, unknown>)[key] = localVal;
            keysToPushFromLocal.push(key);
          } else {
            (remotePartial as Record<string, unknown>)[key] = remoteVal;
          }
        }

        firestoreReadyRef.current = true;
        skipNextSyncRef.current = true;

        setState((prev) => {
          const merged = mergeAdminState(prev, remotePartial);
          for (const key of STATE_KEYS) {
            lastSyncedJsonRef.current[key] = stableStringify(merged[key]);
          }
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
          return merged;
        });

        if (isAdmin && keysToPushFromLocal.length > 0) {
          for (const key of keysToPushFromLocal) {
            const cleanValue = JSON.parse(
              JSON.stringify((remotePartial as Record<string, unknown>)[key])
            );
            lastSyncedJsonRef.current[key] = stableStringify(cleanValue);
            set(ref(rtdb, `${RTDB_ROOT}/${key}`), cleanValue).catch((err: unknown) => {
              setSyncStatus("error");
              setSyncError((err as { message?: string })?.message || "RTDB write denied");
            });
          }
        }

        setSyncStatus("synced");
        setSyncError(null);
        setHydrated(true);
      },
      (err: unknown) => {
        // Fallback to localStorage if RTDB is unreachable
        firestoreReadyRef.current = false;
        setSyncStatus("error");
        setSyncError((err as { message?: string })?.message || "RTDB read denied");
        setHydrated(true);
      }
    );

    return () => {
      unsubscribe();
      if (writeTimerRef.current) clearTimeout(writeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    if (!firestoreReadyRef.current) return;

    if (writeTimerRef.current) clearTimeout(writeTimerRef.current);
    writeTimerRef.current = setTimeout(() => {
      for (const key of STATE_KEYS) {
        const cleanValue = JSON.parse(JSON.stringify(state[key]));
        const json = stableStringify(cleanValue);
        if (lastSyncedJsonRef.current[key] === json) continue;
        lastSyncedJsonRef.current[key] = json;
        set(ref(rtdb, `${RTDB_ROOT}/${key}`), cleanValue)
          .then(() => {
            setSyncStatus("synced");
            setSyncError(null);
          })
          .catch((err: unknown) => {
            setSyncStatus("error");
            setSyncError((err as { message?: string })?.message || "RTDB write denied");
          });
      }
    }, 600);
  }, [state, hydrated]);

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const nowStamp = () =>
    new Date().toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

  const makeLog = (
    actor: string,
    category: ActivityLog["category"],
    message: string,
    projectId?: string
  ): ActivityLog => ({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateIso: todayIso(),
    timestamp: nowStamp(),
    actor,
    category,
    message,
    projectId,
  });

  const forceSyncToCloud = async (): Promise<boolean> => {
    try {
      const cleanPayload: Record<string, unknown> = {};
      for (const key of STATE_KEYS) {
        const cleanValue = JSON.parse(JSON.stringify(state[key]));
        lastSyncedJsonRef.current[key] = stableStringify(cleanValue);
        cleanPayload[key] = cleanValue;
      }
      await set(ref(rtdb, RTDB_ROOT), cleanPayload);
      firestoreReadyRef.current = true;
      setSyncStatus("synced");
      setSyncError(null);
      return true;
    } catch (err: unknown) {
      setSyncStatus("error");
      setSyncError((err as { message?: string })?.message || "RTDB write denied");
      return false;
    }
  };

  const value: AdminContextValue = {
    ...state,
    hydrated,
    syncStatus,
    syncError,
    forceSyncToCloud,
    addProject: (project) =>
      setState((s) => {
        const id = `prj-${Date.now()}`;
        return {
          ...s,
          projects: [{ ...project, id }, ...s.projects],
          logs: [
            makeLog("aathishpirate@gmail.com", "Project", `Created project "${project.name}"`, id),
            ...s.logs,
          ],
        };
      }),
    updateProject: (id, patch) =>
      setState((s) => ({
        ...s,
        projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        logs: [
          makeLog("aathishpirate@gmail.com", "Project", "Updated project details", id),
          ...s.logs,
        ],
      })),
    archiveProject: (id) =>
      setState((s) => {
        const target = s.projects.find((p) => p.id === id);
        return {
          ...s,
          projects: s.projects.map((p) =>
            p.id === id ? { ...p, status: "Archived" } : p
          ),
          logs: [
            makeLog("aathishpirate@gmail.com", "Project", `Archived "${target?.name || id}"`, id),
            ...s.logs,
          ],
        };
      }),
    deleteProject: (id) =>
      setState((s) => {
        const target = s.projects.find((p) => p.id === id);
        return {
          ...s,
          projects: s.projects.filter((p) => p.id !== id),
          tasks: s.tasks.filter((t) => t.projectId !== id),
          requirements: s.requirements.filter((r) => r.projectId !== id),
          secrets: s.secrets.filter((sec) => sec.projectId !== id),
          projectResources: s.projectResources.filter((r) => r.projectId !== id),
          invoices: s.invoices.filter((inv) => inv.projectId !== id),
          logs: [
            makeLog("aathishpirate@gmail.com", "Project", `Deleted project "${target?.name || id}"`),
            ...s.logs.filter((l) => l.projectId !== id),
          ],
        };
      }),
    addTask: (task) =>
      setState((s) => ({
        ...s,
        tasks: [{ ...task, id: `tsk-${Date.now()}` }, ...s.tasks],
        logs: [
          makeLog("aathishpirate@gmail.com", "Project", `Added ${task.type.toLowerCase()} "${task.title}"`, task.projectId),
          ...s.logs,
        ],
      })),
    updateTask: (id, patch) =>
      setState((s) => {
        const target = s.tasks.find((t) => t.id === id);
        return {
          ...s,
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
          logs: target
            ? [
                makeLog("aathishpirate@gmail.com", "Project", `Updated ticket "${patch.title || target.title}"`, target.projectId),
                ...s.logs,
              ]
            : s.logs,
        };
      }),
    updateTaskStatus: (id, status) =>
      setState((s) => {
        const target = s.tasks.find((t) => t.id === id);
        return {
          ...s,
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, status, overdue: status === "Done" ? false : t.overdue } : t
          ),
          logs: target
            ? [
                makeLog(
                  "aathishpirate@gmail.com",
                  "Project",
                  `Moved "${target.title}" to ${status}`,
                  target.projectId
                ),
                ...s.logs,
              ]
            : s.logs,
        };
      }),
    deleteTask: (id) =>
      setState((s) => {
        const target = s.tasks.find((t) => t.id === id);
        return {
          ...s,
          tasks: s.tasks.filter((t) => t.id !== id),
          logs: target
            ? [
                makeLog("aathishpirate@gmail.com", "Project", `Deleted ticket "${target.title}"`, target.projectId),
                ...s.logs,
              ]
            : s.logs,
        };
      }),
    addClient: (client) =>
      setState((s) => ({
        ...s,
        clients: [{ ...client, id: `cli-${Date.now()}` }, ...s.clients],
        logs: [
          makeLog("aathishpirate@gmail.com", "Client", `Added client ${client.company}`),
          ...s.logs,
        ],
      })),
    updateClient: (id, patch) =>
      setState((s) => ({
        ...s,
        clients: s.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        logs: [
          makeLog("aathishpirate@gmail.com", "Client", `Updated client ${patch.company || id}`),
          ...s.logs,
        ],
      })),
    toggleClientStatus: (id) =>
      setState((s) => ({
        ...s,
        clients: s.clients.map((c) =>
          c.id === id
            ? { ...c, status: c.status === "Active" ? "Inactive" : "Active" }
            : c
        ),
      })),
    deleteClient: (id) =>
      setState((s) => {
        const target = s.clients.find((c) => c.id === id);
        const projIds = new Set(s.projects.filter((p) => p.clientId === id).map((p) => p.id));
        return {
          ...s,
          clients: s.clients.filter((c) => c.id !== id),
          projects: s.projects.filter((p) => p.clientId !== id),
          tasks: s.tasks.filter((t) => !projIds.has(t.projectId)),
          requirements: s.requirements.filter((r) => r.clientId !== id && !projIds.has(r.projectId)),
          secrets: s.secrets.filter((sec) => !projIds.has(sec.projectId)),
          projectResources: s.projectResources.filter((r) => !projIds.has(r.projectId)),
          invoices: s.invoices.filter((inv) => inv.clientId !== id),
          logs: [
            makeLog("aathishpirate@gmail.com", "Client", `Deleted client ${target?.company || id}`),
            ...s.logs,
          ],
        };
      }),
    addDeveloper: (dev) =>
      setState((s) => ({
        ...s,
        developers: [{ ...dev, id: `dev-${Date.now()}` }, ...s.developers],
        logs: [
          makeLog("aathishpirate@gmail.com", "System", `Invited ${dev.name}`),
          ...s.logs,
        ],
      })),
    updateDeveloper: (id, patch) =>
      setState((s) => ({
        ...s,
        developers: s.developers.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        logs: [
          makeLog("aathishpirate@gmail.com", "System", `Updated developer ${patch.name || id}`),
          ...s.logs,
        ],
      })),
    toggleDeveloperStatus: (id) =>
      setState((s) => ({
        ...s,
        developers: s.developers.map((d) =>
          d.id === id
            ? { ...d, status: d.status === "Active" ? "Inactive" : "Active" }
            : d
        ),
      })),
    deleteDeveloper: (id) =>
      setState((s) => {
        const target = s.developers.find((d) => d.id === id);
        return {
          ...s,
          developers: s.developers.filter((d) => d.id !== id),
          projects: s.projects.map((p) => ({
            ...p,
            developerIds: p.developerIds.filter((did) => did !== id),
          })),
          logs: [
            makeLog("aathishpirate@gmail.com", "System", `Removed developer ${target?.name || id}`),
            ...s.logs,
          ],
        };
      }),
    addRequirement: (req) => {
      const id = `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setState((s) => ({
        ...s,
        requirements: [{ ...req, id }, ...s.requirements],
        logs: [
          makeLog(
            req.source === "Client Request" ? "Client Request" : "aathishpirate@gmail.com",
            "Project",
            `Added ${req.source === "Client Request" ? "client change request" : "requirement doc"} "${req.title}"`,
            req.projectId
          ),
          ...s.logs,
        ],
      }));
      return id;
    },
    updateRequirement: (id, patch) =>
      setState((s) => ({
        ...s,
        requirements: s.requirements.map((r) =>
          r.id === id
            ? { ...r, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
            : r
        ),
      })),
    deleteRequirement: (id) =>
      setState((s) => ({
        ...s,
        requirements: s.requirements.filter((r) => r.id !== id),
      })),
    approveRequirementAndCreateTicket: (id) =>
      setState((s) => {
        const target = s.requirements.find((r) => r.id === id);
        if (!target) return s;
        const nextVersionNum =
          s.requirements.filter((r) => r.projectId === target.projectId && r.status === "Approved")
            .length + 1;
        const newTicket: ProjectTask = {
          id: `tsk-${Date.now()}`,
          projectId: target.projectId,
          title: `[Approved] ${target.title}`,
          assigneeId: s.developers[0]?.id || "dev-admin",
          sprint: "Sprint 1",
          priority: target.source === "Client Request" ? "High" : "Medium",
          status: "Todo",
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          type: target.source === "Client Request" ? "Change Request" : "Task",
        };
        const primaryDoc = s.requirements.find(
          (r) => r.projectId === target.projectId && r.source === "Admin" && r.id !== id
        );
        const appendSnippet = `

---

## Approved Change (v1.${nextVersionNum}): ${target.title}

${target.content}`;
        return {
          ...s,
          requirements: s.requirements.map((r) => {
            if (r.id === id) {
              return { ...r, status: "Approved", version: `v1.${nextVersionNum}` };
            }
            if (primaryDoc && r.id === primaryDoc.id && target.source === "Client Request") {
              return {
                ...r,
                content: (r.content || "") + appendSnippet,
                version: `v1.${nextVersionNum}`,
                updatedAt: new Date().toISOString().slice(0, 10),
              };
            }
            return r;
          }),
          tasks: [newTicket, ...s.tasks],
          logs: [
            makeLog(
              "aathishpirate@gmail.com",
              "Project",
              `Approved "${target.title}" → merged into Requirements & created Sprint ticket`,
              target.projectId
            ),
            ...s.logs,
          ],
        };
      }),
    updateRequirementStatus: (id, status) =>
      setState((s) => ({
        ...s,
        requirements: s.requirements.map((r) =>
          r.id === id ? { ...r, status } : r
        ),
      })),
    addSecret: (secret) =>
      setState((s) => ({
        ...s,
        secrets: [{ ...secret, id: `sec-${Date.now()}` }, ...s.secrets],
        logs: [
          makeLog("aathishpirate@gmail.com", "Vault", `Stored secret "${secret.title}" (${secret.category})`, secret.projectId),
          ...s.logs,
        ],
      })),
    updateSecret: (id, patch) =>
      setState((s) => ({
        ...s,
        secrets: s.secrets.map((sec) =>
          sec.id === id
            ? { ...sec, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
            : sec
        ),
      })),
    deleteSecret: (id) =>
      setState((s) => ({
        ...s,
        secrets: s.secrets.filter((sec) => sec.id !== id),
      })),
    addProjectResource: (res) =>
      setState((s) => ({
        ...s,
        projectResources: [{ ...res, id: `pres-${Date.now()}` }, ...s.projectResources],
        logs: [
          makeLog("aathishpirate@gmail.com", "Project", `Added resource "${res.label}" (${res.type})`, res.projectId),
          ...s.logs,
        ],
      })),
    updateProjectResource: (id, patch) =>
      setState((s) => ({
        ...s,
        projectResources: s.projectResources.map((r) =>
          r.id === id
            ? { ...r, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
            : r
        ),
      })),
    deleteProjectResource: (id) =>
      setState((s) => ({
        ...s,
        projectResources: s.projectResources.filter((r) => r.id !== id),
      })),
    addTransaction: (txn) =>
      setState((s) => ({
        ...s,
        transactions: [
          { ...txn, id: `txn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
          ...s.transactions,
        ],
        logs: [
          makeLog(
            "aathishpirate@gmail.com",
            "Finance",
            `${txn.type} ₹${txn.amount.toLocaleString("en-IN")} (${txn.category})`,
            txn.projectId
          ),
          ...s.logs,
        ],
      })),
    updateTransaction: (id, patch) =>
      setState((s) => ({
        ...s,
        transactions: s.transactions.map((txn) => txn.id === id ? { ...txn, ...patch } : txn),
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Updated a financial transaction"), ...s.logs],
      })),
    deleteTransaction: (id) =>
      setState((s) => {
        const target = s.transactions.find((txn) => txn.id === id);
        if (!target) return s;
        return {
          ...s,
          transactions: s.transactions.filter((txn) => txn.id !== id),
          logs: [makeLog("aathishpirate@gmail.com", "Finance", "Deleted transaction: " + target.description), ...s.logs],
        };
      }),
    addFinanceAccount: (account) =>
      setState((s) => {
        const id = "bank-" + Date.now();
        return {
          ...s,
          financeAccounts: [
            { ...account, id, isPrimary: account.isPrimary || s.financeAccounts.length === 0 },
            ...s.financeAccounts.map((item) => ({ ...item, isPrimary: account.isPrimary ? false : item.isPrimary })),
          ],
          financeSettings: account.isPrimary || s.financeAccounts.length === 0
            ? { ...s.financeSettings, defaultBankAccountId: id }
            : s.financeSettings,
          logs: [makeLog("aathishpirate@gmail.com", "Finance", "Added finance account: " + account.name), ...s.logs],
        };
      }),
    updateFinanceAccount: (id, patch) =>
      setState((s) => ({
        ...s,
        financeAccounts: s.financeAccounts.map((account) => ({
          ...account,
          ...(account.id === id ? patch : {}),
          isPrimary:
            patch.isPrimary === true
              ? account.id === id
              : patch.isPrimary === false && account.id === id
                ? false
                : account.isPrimary,
        })),
        financeSettings:
          patch.isPrimary === true
            ? { ...s.financeSettings, defaultBankAccountId: id }
            : patch.isPrimary === false && s.financeSettings.defaultBankAccountId === id
              ? { ...s.financeSettings, defaultBankAccountId: "" }
              : s.financeSettings,
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Updated bank account"), ...s.logs],
      })),
    archiveFinanceAccount: (id) =>
      setState((s) => {
        const nextPrimary = s.financeAccounts.find((account) => account.id !== id && account.status === "Active");
        return {
          ...s,
          financeAccounts: s.financeAccounts.map((account) =>
            account.id === id
              ? { ...account, status: "Archived", isPrimary: false }
              : account.id === nextPrimary?.id && !s.financeAccounts.some((item) => item.id !== id && item.isPrimary && item.status === "Active")
                ? { ...account, isPrimary: true }
                : account
          ),
          financeSettings: s.financeSettings.defaultBankAccountId === id
            ? { ...s.financeSettings, defaultBankAccountId: nextPrimary?.id || "" }
            : s.financeSettings,
          logs: [makeLog("aathishpirate@gmail.com", "Finance", "Archived a bank account"), ...s.logs],
        };
      }),
    setPrimaryFinanceAccount: (id) =>
      setState((s) => ({
        ...s,
        financeAccounts: s.financeAccounts.map((account) => ({ ...account, isPrimary: account.id === id })),
        financeSettings: { ...s.financeSettings, defaultBankAccountId: id },
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Changed primary bank account"), ...s.logs],
      })),
    addFinancePaymentMethod: (method) =>
      setState((s) => ({
        ...s,
        financePaymentMethods: [{ ...method, id: "pm-" + Date.now() }, ...s.financePaymentMethods],
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Added payment method: " + method.name), ...s.logs],
      })),
    toggleFinancePaymentMethod: (id) =>
      setState((s) => ({
        ...s,
        financePaymentMethods: s.financePaymentMethods.map((method) =>
          method.id === id ? { ...method, active: !method.active } : method
        ),
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Changed payment method status"), ...s.logs],
      })),
    addFinanceCategory: (category) =>
      setState((s) => ({
        ...s,
        financeCategories: [{ ...category, id: "cat-" + Date.now() }, ...s.financeCategories],
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Added " + category.type.toLowerCase() + " category: " + category.name), ...s.logs],
      })),
    toggleFinanceCategory: (id) =>
      setState((s) => ({
        ...s,
        financeCategories: s.financeCategories.map((category) =>
          category.id === id ? { ...category, active: !category.active } : category
        ),
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Changed finance category status"), ...s.logs],
      })),
    updateFinanceSettings: (patch) =>
      setState((s) => ({
        ...s,
        financeSettings: { ...s.financeSettings, ...patch },
        logs: [makeLog("aathishpirate@gmail.com", "Finance", "Updated finance settings"), ...s.logs],
      })),
    addInvoice: (inv) =>
      setState((s) => ({
        ...s,
        invoices: [{ ...inv, id: `inv-${Date.now()}` }, ...s.invoices],
        logs: [
          makeLog("aathishpirate@gmail.com", "Finance", `Created invoice ${inv.invoiceNo}`, inv.projectId),
          ...s.logs,
        ],
      })),
    updateInvoice: (id, patch) =>
      setState((s) => ({
        ...s,
        invoices: s.invoices.map((inv) => (inv.id === id ? { ...inv, ...patch } : inv)),
      })),

    recordInvoicePayment: (id, payment) =>
      setState((s) => {
        const invoice = s.invoices.find((item) => item.id === id);
        if (!invoice || invoice.status === "Paid" || invoice.status === "Refunded") return s;
        if (s.transactions.some((transaction) => transaction.invoiceId === id && transaction.type === "Income")) return s;

        const total = Math.round(invoice.amount * (1 + invoice.taxPercent / 100));
        const client = s.clients.find((item) => item.id === invoice.clientId);
        const transaction: FinanceTransaction = {
          id: `txn-invoice-${id}`,
          date: payment.paidDate,
          type: "Income",
          category: "Client Payments",
          description: `Invoice ${invoice.invoiceNo} · ${client?.company || "Client"}${invoice.description ? " · " + invoice.description : ""}`,
          account: payment.paidAccountId || "Unassigned",
          amount: total,
          projectId: invoice.projectId || undefined,
          paymentMethod: payment.paymentMethodId || undefined,
          reference: payment.paymentReference || undefined,
          notes: payment.paymentNotes || undefined,
          invoiceId: id,
          status: "Reconciled",
        };

        return {
          ...s,
          invoices: s.invoices.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "Paid",
                  paidDate: payment.paidDate,
                  receiptNo: payment.receiptNo,
                  paymentMethodId: payment.paymentMethodId,
                  paidAccountId: payment.paidAccountId,
                  paymentReference: payment.paymentReference,
                  paymentNotes: payment.paymentNotes,
                }
              : item
          ),
          transactions: [transaction, ...s.transactions],
          logs: [
            makeLog("aathishpirate@gmail.com", "Finance", `Recorded payment for invoice ${invoice.invoiceNo}`, invoice.projectId),
            ...s.logs,
          ],
        };
      }),
    recordInvoiceRefund: (id, refund) =>
      setState((s) => {
        const invoice = s.invoices.find((item) => item.id === id);
        if (!invoice || invoice.status !== "Paid") return s;
        if (s.transactions.some((transaction) => transaction.invoiceId === id && transaction.type === "Expense")) return s;

        const total = Math.round(invoice.amount * (1 + invoice.taxPercent / 100));
        const refundTransaction: FinanceTransaction = {
          id: `txn-refund-${id}`,
          date: refund.refundDate,
          type: "Expense",
          category: "Other Expenses",
          description: `Refund · Invoice ${invoice.invoiceNo}`,
          account: refund.paidAccountId || invoice.paidAccountId || "Unassigned",
          amount: total,
          projectId: invoice.projectId || undefined,
          paymentMethod: refund.paymentMethodId || invoice.paymentMethodId || undefined,
          reference: refund.paymentReference || undefined,
          invoiceId: id,
          status: "Reconciled",
        };

        return {
          ...s,
          invoices: s.invoices.map((item) =>
            item.id === id
              ? { ...item, status: "Refunded" }
              : item
          ),
          transactions: [refundTransaction, ...s.transactions],
          logs: [
            makeLog("aathishpirate@gmail.com", "Finance", `Recorded refund for invoice ${invoice.invoiceNo}`, invoice.projectId),
            ...s.logs,
          ],
        };
      }),
    deleteInvoice: (id) =>
      setState((s) => ({
        ...s,
        invoices: s.invoices.filter((inv) => inv.id !== id),
      })),
    runAutoBilling: () => {
      const todayIso = new Date().toISOString().slice(0, 10);
      let generatedCount = 0;
      const addCycleMonths = (dateStr: string, cycle: Invoice["billingCycle"]) => {
        const d = new Date(dateStr + "T00:00:00");
        const months =
          cycle === "Annual" ? 12 : cycle === "Half-Yearly" ? 6 : cycle === "Quarterly" ? 3 : 1;
        d.setMonth(d.getMonth() + months);
        return d.toISOString().slice(0, 10);
      };
      const addDaysIso = (dateStr: string, days: number) => {
        const d = new Date(dateStr + "T00:00:00");
        d.setDate(d.getDate() + days);
        return d.toISOString().slice(0, 10);
      };

      setState((s) => {
        const year = new Date().getFullYear();
        let maxSeq = s.invoices.reduce((max, inv) => {
          const m = inv.invoiceNo.match(/(\d+)$/);
          return m ? Math.max(max, Number(m[1])) : max;
        }, 0);

        const newInvoices: Invoice[] = [];
        const newLogs: ActivityLog[] = [];
        const updatedInvoices = s.invoices.map((inv) => {
          if (
            !inv.autoBillingEnabled ||
            !inv.nextBillingDate ||
            inv.nextBillingDate > todayIso
          ) {
            return inv;
          }
          maxSeq += 1;
          generatedCount += 1;
          const nextNo = `STR-${year}-${String(maxSeq).padStart(4, "0")}`;
          const issueDate = inv.nextBillingDate;
          const dueDate = addDaysIso(issueDate, 15);
          const nextNextDate = addCycleMonths(issueDate, inv.billingCycle || "Monthly");

          newInvoices.push({
            id: `inv-auto-${Date.now()}-${generatedCount}`,
            invoiceNo: nextNo,
            clientId: inv.clientId,
            projectId: inv.projectId,
            billingType: inv.billingType,
            amount: inv.amount,
            taxPercent: inv.taxPercent,
            status: "Pending",
            issueDate,
            dueDate,
            description: inv.description,
            items: inv.items ? inv.items.map((it) => ({ ...it })) : undefined,
            autoGeneratedFromId: inv.id,
          });
          newLogs.push(
            makeLog(
              "Auto-Billing",
              "Finance",
              `Auto-generated ${inv.billingType} invoice ${nextNo} (next cycle: ${nextNextDate})`,
              inv.projectId
            )
          );
          return { ...inv, nextBillingDate: nextNextDate };
        });

        if (newInvoices.length === 0) return s;
        return {
          ...s,
          invoices: [...newInvoices, ...updatedInvoices],
          logs: [...newLogs, ...s.logs],
        };
      });
      return generatedCount;
    },
    addLog: (actor, category, message, projectId) =>
      setState((s) => ({
        ...s,
        logs: [makeLog(actor, category, message, projectId), ...s.logs],
      })),
    updateLog: (id, patch) =>
      setState((s) => ({
        ...s,
        logs: s.logs.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      })),
    deleteLog: (id) =>
      setState((s) => ({
        ...s,
        logs: s.logs.filter((l) => l.id !== id),
      })),
    resetDemoData: () => {
      localStorage.removeItem(STORAGE_KEY);
      setState(INITIAL_STATE);
    },
  };

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdminStore() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdminStore must be used inside AdminStoreProvider");
  return ctx;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}
