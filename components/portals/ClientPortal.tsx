"use client";

import React, { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAdminStore, formatINR } from "@/lib/store";
import type {
  Client,
  Invoice,
  Project,
  RequirementBlockType,
} from "@/lib/types";
import { FooterChrome, TopChrome } from "@/components/TopChrome";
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
} from "@/components/admin/ApplePrimitives";
import { CompiledDocument } from "@/components/admin/RequirementStudio";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  FolderKanban,
  GitFork,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  MessageSquarePlus,
  Paperclip,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Users,
} from "lucide-react";

type ClientNavId = "overview" | "projects" | "requests" | "invoices" | "account";
type ClientProjectTab = "overview" | "requirements" | "links" | "activity";

const NAV_ITEMS: { id: ClientNavId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "requests", label: "Requests & Approvals" },
  { id: "invoices", label: "Invoices & Billing" },
  { id: "account", label: "Account & Team" },
];

const CLIENT_SAFE_RESOURCE_TYPES = new Set([
  "Main URL",
  "Staging URL",
  "Domain / DNS",
  "Other",
]);

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function effectiveInvoiceStatus(inv: Invoice): Invoice["status"] {
  if (inv.status === "Pending" && inv.dueDate < todayIso()) return "Overdue";
  return inv.status;
}

function grossAmount(inv: Invoice): number {
  return Math.round(inv.amount * (1 + inv.taxPercent / 100));
}

function statusTone(status: string): "blue" | "green" | "amber" | "red" | "neutral" {
  switch (status) {
    case "Active":
    case "Completed":
    case "Approved":
    case "Paid":
    case "Done":
      return "green";
    case "Pending Approval":
    case "In Progress":
    case "Review":
      return "blue";
    case "Pending":
    case "Revision Requested":
    case "High":
      return "amber";
    case "Overdue":
    case "Critical":
    case "Refunded":
      return "red";
    default:
      return "neutral";
  }
}

function getProviderLabel(user: User): string {
  const pid = user.providerData?.[0]?.providerId || "";
  if (pid.includes("microsoft")) return "Microsoft OAuth";
  if (pid.includes("google")) return "Google OAuth";
  return "SSO";
}

export function ClientPortal({
  user,
  client,
  onSwitchPortal,
}: {
  user: User;
  client: Client;
  onSwitchPortal?: () => void;
}) {
  const {
    projects,
    tasks,
    developers,
    requirements,
    projectResources,
    invoices,
    financeSettings,
    logs,
    addRequirement,
    updateRequirementStatus,
    updateInvoice,
    addLog,
  } = useAdminStore();

  const [activeNav, setActiveNav] = useState<ClientNavId>("overview");
  const [signingOut, setSigningOut] = useState(false);

  // Project workspace state
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectTab, setProjectTab] = useState<ClientProjectTab>("overview");
  const [projectComment, setProjectComment] = useState("");

  // Request modal state
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqForm, setReqForm] = useState({
    projectId: "",
    title: "",
    blockType: "text" as RequirementBlockType,
    content: "",
  });

  // Invoice filter & detail modal
  const [invoiceFilter, setInvoiceFilter] = useState<"All" | Invoice["status"]>("All");
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [invoiceComment, setInvoiceComment] = useState("");

  const clientProjects = useMemo(
    () => projects.filter((p) => p.clientId === client.id),
    [projects, client.id]
  );

  const clientProjectIds = useMemo(
    () => new Set(clientProjects.map((p) => p.id)),
    [clientProjects]
  );

  const clientRequirements = useMemo(
    () =>
      requirements.filter(
        (r) => r.clientId === client.id || clientProjectIds.has(r.projectId)
      ),
    [requirements, client.id, clientProjectIds]
  );

  const pendingApprovals = useMemo(
    () => clientRequirements.filter((r) => r.status === "Pending Approval"),
    [clientRequirements]
  );

  const clientInvoices = useMemo(
    () =>
      invoices.filter(
        (i) => i.clientId === client.id || clientProjectIds.has(i.projectId)
      ),
    [invoices, client.id, clientProjectIds]
  );

  const openInvoices = useMemo(
    () =>
      clientInvoices.filter((i) => {
        const st = effectiveInvoiceStatus(i);
        return st === "Pending" || st === "Overdue";
      }),
    [clientInvoices]
  );

  const totalBilled = useMemo(
    () => clientInvoices.reduce((sum, i) => sum + grossAmount(i), 0),
    [clientInvoices]
  );

  const totalPaid = useMemo(
    () =>
      clientInvoices
        .filter((i) => i.status === "Paid")
        .reduce((sum, i) => sum + grossAmount(i), 0),
    [clientInvoices]
  );

  const totalOutstanding = useMemo(
    () => openInvoices.reduce((sum, i) => sum + grossAmount(i), 0),
    [openInvoices]
  );

  const completedMilestones = useMemo(
    () =>
      tasks.filter((t) => clientProjectIds.has(t.projectId) && t.status === "Done")
        .length,
    [tasks, clientProjectIds]
  );

  const selectedProject: Project | null = useMemo(
    () => clientProjects.find((p) => p.id === selectedProjectId) || null,
    [clientProjects, selectedProjectId]
  );

  const filteredInvoices = useMemo(() => {
    if (invoiceFilter === "All") return clientInvoices;
    return clientInvoices.filter(
      (i) => effectiveInvoiceStatus(i) === invoiceFilter
    );
  }, [clientInvoices, invoiceFilter]);

  const initials = useMemo(() => {
    const name = user.displayName || client.name || client.company || "C";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [user.displayName, client.name, client.company]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      addLog(
        user.email || client.email,
        "Auth",
        `${client.company} (${user.email || client.email}) signed out`
      );
      await signOut(auth);
    } finally {
      setSigningOut(false);
    }
  };

  const openNewRequestModal = (defaultProjectId?: string) => {
    setReqForm({
      projectId: defaultProjectId || clientProjects[0]?.id || "",
      title: "",
      blockType: "text",
      content: "",
    });
    setReqModalOpen(true);
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.title.trim() || !reqForm.content.trim() || !reqForm.projectId) return;
    addRequirement({
      projectId: reqForm.projectId,
      clientId: client.id,
      title: reqForm.title.trim(),
      blockType: reqForm.blockType,
      content: reqForm.content.trim(),
      source: "Client Request",
      status: "Pending Approval",
      version: "v1.0",
      updatedAt: todayIso(),
    });
    addLog(
      user.email || client.email,
      "Client",
      `Submitted client request "${reqForm.title.trim()}"`,
      reqForm.projectId
    );
    setReqModalOpen(false);
  };

  const handlePostProjectComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !projectComment.trim()) return;
    addLog(
      user.email || client.email,
      "Client",
      `[${client.company}] ${projectComment.trim()}`,
      selectedProject.id
    );
    setProjectComment("");
  };

  const handleAddInvoiceComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice || !invoiceComment.trim()) return;
    const nextComments = [
      ...(selectedInvoice.comments || []),
      {
        id: `cmt-${Date.now()}`,
        author: user.displayName || user.email || client.name,
        text: invoiceComment.trim(),
        createdAt: new Date().toLocaleString("en-GB", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ];
    updateInvoice(selectedInvoice.id, { comments: nextComments });
    setSelectedInvoice({ ...selectedInvoice, comments: nextComments });
    setInvoiceComment("");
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
          {/* Sidebar */}
          <aside className="flex flex-col md:sticky md:top-[76px]">
            <div className="flex items-center md:flex-col md:items-start gap-4 md:gap-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || client.name}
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
                  {user.displayName || client.name}
                </h2>
                <p className="text-[12.5px] text-[#6e6e73] truncate mt-0.5">
                  {user.email}
                </p>
                <p className="text-[12px] font-medium text-[#1d1d1f] truncate mt-1">
                  {client.company}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#e8e8ed]">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6e6e73] uppercase">
                STRUCUREO OS
              </p>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#0071e3] uppercase mt-0.5">
                CLIENT PORTAL
              </p>
            </div>

            <nav
              aria-label="Client Portal Navigation"
              className="mt-3 flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto pb-2 md:pb-0"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeNav;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      if (item.id !== "projects") setSelectedProjectId(null);
                    }}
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

            {onSwitchPortal && (
              <div className="mt-5 pt-4 border-t border-[#e8e8ed]">
                <button
                  type="button"
                  onClick={onSwitchPortal}
                  className="text-[12.5px] font-medium text-[#1a7f37] hover:underline cursor-pointer"
                >
                  Switch to Developer Portal →
                </button>
              </div>
            )}
          </aside>

          {/* Main Content */}
          <section className="min-w-0 space-y-6">
            {/* OVERVIEW */}
            {activeNav === "overview" && (
              <>
                <SectionHeader
                  title={client.company}
                  subtitle={`${client.industry} · Track your Strucureo project milestones, review requirements, and manage invoices.`}
                  action={
                    clientProjects.length > 0 ? (
                      <PrimaryButton onClick={() => openNewRequestModal()}>
                        <Plus className="w-4 h-4" />
                        New Request
                      </PrimaryButton>
                    ) : undefined
                  }
                />

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <AppleCard
                    title="Projects"
                    icon={<FolderKanban className="w-5 h-5" />}
                    onClick={() => setActiveNav("projects")}
                  >
                    <p className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {clientProjects.length}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {clientProjects.filter((p) => p.status === "Active").length} active
                    </p>
                  </AppleCard>

                  <AppleCard
                    title="Pending Reviews"
                    icon={<ClipboardCheck className="w-5 h-5" />}
                    onClick={() => setActiveNav("requests")}
                  >
                    <p className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {pendingApprovals.length}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      Requirements &amp; specs
                    </p>
                  </AppleCard>

                  <AppleCard
                    title="Outstanding"
                    icon={<Receipt className="w-5 h-5" />}
                    onClick={() => setActiveNav("invoices")}
                  >
                    <p className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {formatINR(totalOutstanding)}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {openInvoices.length} open invoice{openInvoices.length === 1 ? "" : "s"}
                    </p>
                  </AppleCard>

                  <AppleCard
                    title="Completed Items"
                    icon={<CheckCircle2 className="w-5 h-5" />}
                  >
                    <p className="text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {completedMilestones}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      Delivered sprint tasks
                    </p>
                  </AppleCard>
                </div>

                {/* Active Projects Summary */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#1d1d1f]">
                      Your Projects
                    </h2>
                    {clientProjects.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveNav("projects")}
                        className="text-[13px] font-medium text-[#0071e3] hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    )}
                  </div>

                  {clientProjects.length === 0 ? (
                    <EmptyState
                      icon={<FolderKanban className="w-5 h-5" />}
                      title="No projects active yet"
                      description="Your Strucureo projects and delivery milestones will appear here as soon as kickoff begins."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {clientProjects.slice(0, 4).map((project) => (
                        <AppleCard
                          key={project.id}
                          title={project.name}
                          icon={<FolderKanban className="w-5 h-5" />}
                          badge={
                            <StatusPill
                              label={project.status}
                              tone={statusTone(project.status)}
                            />
                          }
                          lines={[
                            project.timeline,
                            `Target delivery: ${project.deadline}`,
                          ]}
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setProjectTab("overview");
                            setActiveNav("projects");
                          }}
                        >
                          <div className="space-y-1.5 pt-1">
                            <div className="flex justify-between text-[12px]">
                              <span className="text-[#6e6e73]">Delivery Progress</span>
                              <span className="font-medium text-[#1d1d1f]">
                                {project.progress}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#f5f5f7] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0071e3]"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>
                        </AppleCard>
                      ))}
                    </div>
                  )}
                </div>

                {/* Pending Approvals Highlight */}
                {pendingApprovals.length > 0 && (
                  <div className="space-y-3">
                    <h2 className="text-[17px] font-semibold text-[#1d1d1f]">
                      Awaiting Your Review ({pendingApprovals.length})
                    </h2>
                    <div className="space-y-3">
                      {pendingApprovals.slice(0, 3).map((req) => {
                        const proj = clientProjects.find((p) => p.id === req.projectId);
                        return (
                          <AppleCard
                            key={req.id}
                            title={req.title}
                            badge={
                              <div className="flex flex-wrap gap-1.5">
                                <StatusPill label={req.status} tone="blue" />
                                <StatusPill label={req.version} tone="neutral" />
                              </div>
                            }
                            lines={[
                              `${proj?.name || "Project"} · Updated ${req.updatedAt}`,
                            ]}
                          >
                            <div className="flex flex-wrap gap-2 pt-2">
                              <PrimaryButton
                                onClick={() => {
                                  updateRequirementStatus(req.id, "Approved");
                                  addLog(
                                    user.email || client.email,
                                    "Client",
                                    `Approved requirement "${req.title}"`,
                                    req.projectId
                                  );
                                }}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </PrimaryButton>
                              <SecondaryButton
                                onClick={() => {
                                  updateRequirementStatus(req.id, "Revision Requested");
                                  addLog(
                                    user.email || client.email,
                                    "Client",
                                    `Requested revision on "${req.title}"`,
                                    req.projectId
                                  );
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Request Revision
                              </SecondaryButton>
                            </div>
                          </AppleCard>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* PROJECTS LIST */}
            {activeNav === "projects" && !selectedProject && (
              <>
                <SectionHeader
                  title="Projects"
                  subtitle="Select a project to view delivery milestones, review specs, open staging/live links, and follow updates."
                  action={
                    clientProjects.length > 0 ? (
                      <PrimaryButton onClick={() => openNewRequestModal()}>
                        <Plus className="w-4 h-4" />
                        Submit Request
                      </PrimaryButton>
                    ) : undefined
                  }
                />

                {clientProjects.length === 0 ? (
                  <EmptyState
                    icon={<FolderKanban className="w-5 h-5" />}
                    title="No projects yet"
                    description="Projects created for your organization will appear here."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {clientProjects.map((project) => {
                      const pTasks = tasks.filter((t) => t.projectId === project.id);
                      const doneTasks = pTasks.filter((t) => t.status === "Done").length;
                      return (
                        <AppleCard
                          key={project.id}
                          title={project.name}
                          icon={<FolderKanban className="w-5 h-5" />}
                          badge={
                            <StatusPill
                              label={project.status}
                              tone={statusTone(project.status)}
                            />
                          }
                          lines={[
                            project.description || "Strucureo delivery workspace",
                            `${project.timeline} · Deadline ${project.deadline}`,
                            `${doneTasks}/${pTasks.length} tasks delivered`,
                          ]}
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setProjectTab("overview");
                          }}
                        >
                          <div className="space-y-1.5 pt-1">
                            <div className="flex justify-between text-[12px]">
                              <span className="text-[#6e6e73]">Progress</span>
                              <span className="font-medium text-[#1d1d1f]">
                                {project.progress}%
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#f5f5f7] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0071e3]"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>
                        </AppleCard>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* SELECTED PROJECT WORKSPACE */}
            {activeNav === "projects" && selectedProject && (
              <>
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0071e3] hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Projects
                  </button>

                  <SectionHeader
                    title={selectedProject.name}
                    subtitle={`${selectedProject.timeline} · Target Delivery ${selectedProject.deadline}`}
                    action={
                      <PrimaryButton
                        onClick={() => openNewRequestModal(selectedProject.id)}
                      >
                        <Plus className="w-4 h-4" />
                        New Request
                      </PrimaryButton>
                    }
                  />

                  <SegmentedTabs<ClientProjectTab>
                    active={projectTab}
                    onChange={setProjectTab}
                    tabs={[
                      { id: "overview", label: "Overview & Milestones" },
                      { id: "requirements", label: "Requirements" },
                      { id: "links", label: "Live Links" },
                      { id: "activity", label: "Updates" },
                    ]}
                  />
                </div>

                {/* Overview & Milestones Tab */}
                {projectTab === "overview" && (() => {
                  const pTasks = tasks.filter((t) => t.projectId === selectedProject.id);
                  const sprints = Array.from(new Set(pTasks.map((t) => t.sprint)));
                  const assignedTeam = developers.filter((d) =>
                    selectedProject.developerIds.includes(d.id)
                  );
                  return (
                    <div className="space-y-5">
                      <AppleCard
                        title="Delivery Progress"
                        icon={<CalendarDays className="w-5 h-5" />}
                        badge={
                          <StatusPill
                            label={selectedProject.status}
                            tone={statusTone(selectedProject.status)}
                          />
                        }
                        lines={[
                          selectedProject.description || "Project in active delivery.",
                          `Maintenance: ${selectedProject.maintenanceSchedule || "As scheduled"}`,
                        ]}
                      >
                        <div className="space-y-3 mt-1">
                          <div className="flex justify-between text-[12px]">
                            <span className="text-[#6e6e73]">Overall Completion</span>
                            <span className="font-medium text-[#1d1d1f]">
                              {selectedProject.progress}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#f5f5f7] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0071e3]"
                              style={{ width: `${selectedProject.progress}%` }}
                            />
                          </div>

                          {sprints.length > 0 && (
                            <div className="pt-2 space-y-2">
                              {sprints.map((sp) => {
                                const spTasks = pTasks.filter((t) => t.sprint === sp);
                                const done = spTasks.filter((t) => t.status === "Done").length;
                                const pct = Math.round(
                                  (done / Math.max(1, spTasks.length)) * 100
                                );
                                return (
                                  <div
                                    key={sp}
                                    className="flex items-center gap-3 text-[12.5px]"
                                  >
                                    <span className="w-2 h-2 rounded-full bg-[#0071e3] shrink-0" />
                                    <span className="font-medium text-[#1d1d1f] w-24 truncate">
                                      {sp}
                                    </span>
                                    <div className="flex-1 h-1.5 rounded-full bg-[#f5f5f7] overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[#34c759]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <span className="text-[#6e6e73] shrink-0">
                                      {done}/{spTasks.length} delivered
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </AppleCard>

                      {assignedTeam.length > 0 && (
                        <AppleCard
                          title="Assigned Engineering Team"
                          icon={<Users className="w-5 h-5" />}
                        >
                          <div className="flex flex-wrap gap-2">
                            {assignedTeam.map((member) => (
                              <div
                                key={member.id}
                                className="rounded-[12px] bg-[#f5f5f7] px-3.5 py-2 text-[13px]"
                              >
                                <p className="font-medium text-[#1d1d1f]">
                                  {member.name}
                                </p>
                                <p className="text-[11.5px] text-[#6e6e73]">
                                  {member.role}
                                </p>
                              </div>
                            ))}
                          </div>
                        </AppleCard>
                      )}
                    </div>
                  );
                })()}

                {/* Project Requirements Tab */}
                {projectTab === "requirements" && (() => {
                  const pReqs = requirements.filter(
                    (r) => r.projectId === selectedProject.id
                  );
                  if (pReqs.length === 0) {
                    return (
                      <EmptyState
                        icon={<FileText className="w-5 h-5" />}
                        title="No requirements documented yet"
                        description="Submit a feature request or review specifications published by Strucureo."
                        action={
                          <PrimaryButton
                            onClick={() => openNewRequestModal(selectedProject.id)}
                          >
                            <Plus className="w-4 h-4" />
                            Submit Request
                          </PrimaryButton>
                        }
                      />
                    );
                  }
                  return (
                    <div className="space-y-4">
                      {pReqs.map((req) => (
                        <AppleCard
                          key={req.id}
                          title={req.title}
                          icon={
                            req.blockType === "flow" ? (
                              <GitFork className="w-5 h-5" />
                            ) : req.blockType === "code" ? (
                              <Code2 className="w-5 h-5" />
                            ) : req.blockType === "image" ? (
                              <ImageIcon className="w-5 h-5" />
                            ) : (
                              <FileText className="w-5 h-5" />
                            )
                          }
                          badge={
                            <div className="flex flex-wrap gap-1.5">
                              <StatusPill
                                label={req.status}
                                tone={statusTone(req.status)}
                              />
                              <StatusPill label={req.version} tone="neutral" />
                              <StatusPill label={req.source} tone="neutral" />
                            </div>
                          }
                        >
                          {req.blockType === "image" ? (
                            <img
                              src={req.content}
                              alt={req.title}
                              className="max-h-[320px] rounded-[12px] border border-[#e8e8ed] object-contain"
                            />
                          ) : req.blockType === "flow" ? (
                            <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[#f5f5f7] p-3.5 text-[12.5px]">
                              {req.content
                                .split(/\s*(?:-->|->|=>|→)\s*/)
                                .filter(Boolean)
                                .map((step, idx, arr) => (
                                  <React.Fragment key={idx}>
                                    <span className="px-3 py-1 rounded-lg bg-white border border-[#e8e8ed] font-medium text-[#1d1d1f]">
                                      {step}
                                    </span>
                                    {idx < arr.length - 1 && (
                                      <span className="text-[#0071e3] font-semibold">
                                        →
                                      </span>
                                    )}
                                  </React.Fragment>
                                ))}
                            </div>
                          ) : (
                            <div className="mt-1">
                              <CompiledDocument
                                title={req.title}
                                content={req.content}
                                projectName={selectedProject.name}
                                clientCompany={client.company}
                                version={req.version}
                                updatedAt={req.updatedAt}
                              />
                            </div>
                          )}

                          <div className="mt-3 pt-3 border-t border-[#f0f0f5] flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11.5px] text-[#6e6e73]">
                              Updated {req.updatedAt}
                            </span>
                            {req.status === "Pending Approval" && (
                              <div className="flex gap-2">
                                <PrimaryButton
                                  onClick={() => {
                                    updateRequirementStatus(req.id, "Approved");
                                    addLog(
                                      user.email || client.email,
                                      "Client",
                                      `Approved requirement "${req.title}"`,
                                      selectedProject.id
                                    );
                                  }}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </PrimaryButton>
                                <SecondaryButton
                                  onClick={() => {
                                    updateRequirementStatus(
                                      req.id,
                                      "Revision Requested"
                                    );
                                    addLog(
                                      user.email || client.email,
                                      "Client",
                                      `Requested revision on "${req.title}"`,
                                      selectedProject.id
                                    );
                                  }}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  Request Revision
                                </SecondaryButton>
                              </div>
                            )}
                          </div>
                        </AppleCard>
                      ))}
                    </div>
                  );
                })()}

                {/* Live Links Tab */}
                {projectTab === "links" && (() => {
                  const safeLinks = projectResources.filter(
                    (r) =>
                      r.projectId === selectedProject.id &&
                      CLIENT_SAFE_RESOURCE_TYPES.has(r.type)
                  );
                  if (safeLinks.length === 0) {
                    return (
                      <EmptyState
                        icon={<Globe className="w-5 h-5" />}
                        title="No live or staging links shared yet"
                        description="Production URLs, staging previews, and domain links will appear here once deployed."
                      />
                    );
                  }
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {safeLinks.map((res) => {
                        const isUrl = /^https?:\/\//i.test(res.value);
                        return (
                          <AppleCard
                            key={res.id}
                            title={res.label}
                            icon={<Globe className="w-5 h-5" />}
                            badge={<StatusPill label={res.type} tone="blue" />}
                            lines={[res.value, ...(res.notes ? [res.notes] : [])]}
                          >
                            {isUrl && (
                              <a
                                href={res.value}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0071e3] hover:underline"
                              >
                                Open Link
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </AppleCard>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Updates Tab */}
                {projectTab === "activity" && (() => {
                  const safeLogs = logs.filter(
                    (l) =>
                      l.projectId === selectedProject.id &&
                      l.category !== "Vault" &&
                      l.category !== "Finance"
                  );
                  return (
                    <div className="space-y-4">
                      <form
                        onSubmit={handlePostProjectComment}
                        className="bg-white rounded-[16px] border border-[#e8e8ed] p-4 flex flex-col sm:flex-row gap-3"
                      >
                        <input
                          type="text"
                          value={projectComment}
                          onChange={(e) => setProjectComment(e.target.value)}
                          placeholder="Leave a feedback note or question for the Strucureo team..."
                          className={inputClass}
                        />
                        <PrimaryButton type="submit" disabled={!projectComment.trim()}>
                          <MessageSquarePlus className="w-4 h-4" />
                          Post Note
                        </PrimaryButton>
                      </form>

                      {safeLogs.length === 0 ? (
                        <EmptyState
                          icon={<Activity className="w-5 h-5" />}
                          title="No project updates yet"
                          description="Delivery updates and client feedback notes will appear in this timeline."
                        />
                      ) : (
                        <AppleCard title="Project Updates" icon={<Activity className="w-5 h-5" />}>
                          <div className="divide-y divide-[#f0f0f5]">
                            {safeLogs.map((log) => (
                              <div
                                key={log.id}
                                className="py-2.5 flex items-start justify-between gap-3 text-[13px]"
                              >
                                <div className="min-w-0">
                                  <p className="text-[#1d1d1f]">{log.message}</p>
                                  <p className="text-[11.5px] text-[#6e6e73] mt-0.5">
                                    {log.actor}
                                  </p>
                                </div>
                                <span className="text-[11.5px] text-[#6e6e73] shrink-0">
                                  {log.timestamp}
                                </span>
                              </div>
                            ))}
                          </div>
                        </AppleCard>
                      )}
                    </div>
                  );
                })()}
              </>
            )}

            {/* REQUESTS & APPROVALS VIEW */}
            {activeNav === "requests" && (
              <>
                <SectionHeader
                  title="Requests & Approvals"
                  subtitle="Review specifications awaiting sign-off or submit new feature and change requests."
                  action={
                    clientProjects.length > 0 ? (
                      <PrimaryButton onClick={() => openNewRequestModal()}>
                        <Plus className="w-4 h-4" />
                        New Request
                      </PrimaryButton>
                    ) : undefined
                  }
                />

                {clientRequirements.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardCheck className="w-5 h-5" />}
                    title="No requests or specs yet"
                    description="Submit a new requirement or wait for Strucureo to publish project specifications for your review."
                    action={
                      clientProjects.length > 0 ? (
                        <PrimaryButton onClick={() => openNewRequestModal()}>
                          <Plus className="w-4 h-4" />
                          Submit Request
                        </PrimaryButton>
                      ) : undefined
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {clientRequirements.map((req) => {
                      const proj = clientProjects.find((p) => p.id === req.projectId);
                      return (
                        <AppleCard
                          key={req.id}
                          title={req.title}
                          icon={<FileText className="w-5 h-5" />}
                          badge={
                            <div className="flex flex-wrap gap-1.5">
                              <StatusPill
                                label={req.status}
                                tone={statusTone(req.status)}
                              />
                              <StatusPill label={req.version} tone="neutral" />
                              <StatusPill label={req.source} tone="neutral" />
                            </div>
                          }
                          lines={[
                            `${proj?.name || "Project"} · Updated ${req.updatedAt}`,
                          ]}
                        >
                          <p className="text-[13.5px] text-[#1d1d1f] whitespace-pre-wrap leading-relaxed">
                            {req.blockType === "image" ? "Attached visual specification." : req.content}
                          </p>
                          {req.status === "Pending Approval" && (
                            <div className="mt-3 pt-3 border-t border-[#f0f0f5] flex flex-wrap gap-2">
                              <PrimaryButton
                                onClick={() => {
                                  updateRequirementStatus(req.id, "Approved");
                                  addLog(
                                    user.email || client.email,
                                    "Client",
                                    `Approved requirement "${req.title}"`,
                                    req.projectId
                                  );
                                }}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </PrimaryButton>
                              <SecondaryButton
                                onClick={() => {
                                  updateRequirementStatus(req.id, "Revision Requested");
                                  addLog(
                                    user.email || client.email,
                                    "Client",
                                    `Requested revision on "${req.title}"`,
                                    req.projectId
                                  );
                                }}
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Request Revision
                              </SecondaryButton>
                            </div>
                          )}
                        </AppleCard>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* INVOICES & BILLING VIEW */}
            {activeNav === "invoices" && (
              <>
                <SectionHeader
                  title="Invoices & Billing"
                  subtitle="View billing statements, payment status, receipts, and Strucureo bank/UPI transfer instructions."
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <AppleCard title="Total Billed" icon={<Receipt className="w-5 h-5" />}>
                    <p className="text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {formatINR(totalBilled)}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {clientInvoices.length} total invoice{clientInvoices.length === 1 ? "" : "s"}
                    </p>
                  </AppleCard>

                  <AppleCard title="Paid" icon={<CheckCircle2 className="w-5 h-5" />}>
                    <p className="text-[24px] font-semibold tracking-[-0.02em] text-[#1a7f37]">
                      {formatINR(totalPaid)}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      Settled &amp; receipted
                    </p>
                  </AppleCard>

                  <AppleCard title="Outstanding Balance" icon={<Receipt className="w-5 h-5" />}>
                    <p className="text-[24px] font-semibold tracking-[-0.02em] text-[#b25e09]">
                      {formatINR(totalOutstanding)}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {openInvoices.length} due / pending
                    </p>
                  </AppleCard>
                </div>

                <SegmentedTabs<"All" | Invoice["status"]>
                  active={invoiceFilter}
                  onChange={setInvoiceFilter}
                  tabs={[
                    { id: "All", label: `All (${clientInvoices.length})` },
                    { id: "Pending", label: "Pending" },
                    { id: "Overdue", label: "Overdue" },
                    { id: "Paid", label: "Paid" },
                  ]}
                />

                {filteredInvoices.length === 0 ? (
                  <EmptyState
                    icon={<Receipt className="w-5 h-5" />}
                    title="No invoices to display"
                    description="Invoices issued for your projects will appear here with downloadable details."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredInvoices.map((inv) => {
                      const st = effectiveInvoiceStatus(inv);
                      const proj = clientProjects.find((p) => p.id === inv.projectId);
                      return (
                        <AppleCard
                          key={inv.id}
                          title={inv.invoiceNo}
                          icon={<Receipt className="w-5 h-5" />}
                          badge={
                            <div className="flex flex-wrap gap-1.5">
                              <StatusPill label={st} tone={statusTone(st)} />
                              <StatusPill label={inv.billingType} tone="neutral" />
                            </div>
                          }
                          lines={[
                            proj?.name || "General Billing",
                            `Issued ${inv.issueDate} · Due ${inv.dueDate}`,
                            ...(inv.paidDate ? [`Paid ${inv.paidDate}`] : []),
                          ]}
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f5]">
                            <span className="text-[18px] font-semibold text-[#1d1d1f]">
                              {formatINR(grossAmount(inv))}
                            </span>
                            <span className="text-[12.5px] font-medium text-[#0071e3]">
                              View Details →
                            </span>
                          </div>
                        </AppleCard>
                      );
                    })}
                  </div>
                )}

                {financeSettings.invoicePaymentDetails && (
                  <AppleCard title="Strucureo Payment Details">
                    <pre className="text-[13px] text-[#1d1d1f] whitespace-pre-wrap font-sans leading-relaxed">
                      {financeSettings.invoicePaymentDetails}
                    </pre>
                  </AppleCard>
                )}
              </>
            )}

            {/* ACCOUNT & TEAM VIEW */}
            {activeNav === "account" && (
              <>
                <SectionHeader
                  title="Account & Authorized Team"
                  subtitle="Your organization profile, authorized sign-in emails, and shared account files."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AppleCard
                    title={client.company}
                    icon={<Building2 className="w-5 h-5" />}
                    badge={<StatusPill label={client.status} tone="green" />}
                    lines={[
                      `Primary Contact: ${client.name}`,
                      `Industry: ${client.industry}`,
                      `Primary Email: ${client.email}`,
                      `Phone: ${client.phone || "—"}`,
                      `Signed in via: ${getProviderLabel(user)}`,
                    ]}
                  />

                  <AppleCard
                    title="Authorized Portal Emails"
                    icon={<Users className="w-5 h-5" />}
                    lines={[
                      "These email addresses can sign in to this Client Portal via Google or Microsoft:",
                    ]}
                  >
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <StatusPill label={client.email} tone="blue" />
                      {(client.supportEmails || []).map((em) => (
                        <StatusPill key={em} label={em} tone="neutral" />
                      ))}
                    </div>
                  </AppleCard>
                </div>

                {client.attachments && client.attachments.length > 0 && (
                  <AppleCard
                    title="Shared Account Files"
                    icon={<Paperclip className="w-5 h-5" />}
                  >
                    <div className="divide-y divide-[#f0f0f5]">
                      {client.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                        >
                          <span className="font-medium text-[#1d1d1f] truncate">
                            {att.name}
                          </span>
                          <a
                            href={att.dataUrl}
                            download={att.name}
                            className="text-[#0071e3] hover:underline shrink-0"
                          >
                            Download
                          </a>
                        </div>
                      ))}
                    </div>
                  </AppleCard>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <FooterChrome />

      {/* Submit Requirement / Change Request Modal */}
      <AppleModal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        title="Submit Requirement or Change Request"
        subtitle="Send a new feature request, specification, or workflow change to the Strucureo team."
      >
        <form onSubmit={handleCreateRequest} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Project
            </label>
            <select
              value={reqForm.projectId}
              onChange={(e) =>
                setReqForm((f) => ({ ...f, projectId: e.target.value }))
              }
              required
              className={inputClass}
            >
              {clientProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Title
            </label>
            <input
              type="text"
              required
              value={reqForm.title}
              onChange={(e) => setReqForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Add export to PDF on monthly summary"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Format
            </label>
            <select
              value={reqForm.blockType}
              onChange={(e) =>
                setReqForm((f) => ({
                  ...f,
                  blockType: e.target.value as RequirementBlockType,
                }))
              }
              className={inputClass}
            >
              <option value="text">Text Specification</option>
              <option value="flow">Workflow Steps (Step A -&gt; Step B)</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Details
            </label>
            <textarea
              rows={5}
              required
              value={reqForm.content}
              onChange={(e) => setReqForm((f) => ({ ...f, content: e.target.value }))}
              placeholder={
                reqForm.blockType === "flow"
                  ? "User submits form -> Admin reviews -> Email notification sent"
                  : "Describe the expected behavior, goals, or changes needed..."
              }
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setReqModalOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit">Submit Request</PrimaryButton>
          </div>
        </form>
      </AppleModal>

      {/* Invoice Detail Modal */}
      <AppleModal
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice ? `Invoice ${selectedInvoice.invoiceNo}` : "Invoice"}
        subtitle={
          selectedInvoice
            ? `Issued ${selectedInvoice.issueDate} · Due ${selectedInvoice.dueDate}`
            : undefined
        }
        wide
      >
        {selectedInvoice && (() => {
          const st = effectiveInvoiceStatus(selectedInvoice);
          const subtotal = selectedInvoice.amount;
          const taxAmount = Math.round(subtotal * (selectedInvoice.taxPercent / 100));
          const total = grossAmount(selectedInvoice);
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <StatusPill label={st} tone={statusTone(st)} />
                  <StatusPill label={selectedInvoice.billingType} tone="neutral" />
                  {selectedInvoice.receiptNo && (
                    <StatusPill
                      label={`Receipt ${selectedInvoice.receiptNo}`}
                      tone="green"
                    />
                  )}
                </div>
                <SecondaryButton onClick={() => window.print()}>
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </SecondaryButton>
              </div>

              {selectedInvoice.description && (
                <p className="text-[13.5px] text-[#6e6e73]">
                  {selectedInvoice.description}
                </p>
              )}

              {selectedInvoice.items && selectedInvoice.items.length > 0 && (
                <div className="rounded-[12px] border border-[#e8e8ed] overflow-hidden">
                  <table className="w-full text-[13px]">
                    <thead className="bg-[#f5f5f7] text-[#6e6e73]">
                      <tr>
                        <th className="text-left px-3.5 py-2 font-medium">Item</th>
                        <th className="text-right px-3.5 py-2 font-medium">Qty</th>
                        <th className="text-right px-3.5 py-2 font-medium">Rate</th>
                        <th className="text-right px-3.5 py-2 font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f0f5]">
                      {selectedInvoice.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-3.5 py-2 text-[#1d1d1f]">
                            {item.description}
                          </td>
                          <td className="px-3.5 py-2 text-right text-[#6e6e73]">
                            {item.qty}
                          </td>
                          <td className="px-3.5 py-2 text-right text-[#6e6e73]">
                            {formatINR(item.unitPrice)}
                          </td>
                          <td className="px-3.5 py-2 text-right font-medium text-[#1d1d1f]">
                            {formatINR(item.qty * item.unitPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="rounded-[12px] bg-[#f5f5f7] p-4 space-y-1.5 text-[13.5px]">
                <div className="flex justify-between text-[#6e6e73]">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {selectedInvoice.taxPercent > 0 && (
                  <div className="flex justify-between text-[#6e6e73]">
                    <span>Tax ({selectedInvoice.taxPercent}%)</span>
                    <span>{formatINR(taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[15px] font-semibold text-[#1d1d1f] pt-1.5 border-t border-[#e0e0e5]">
                  <span>Total</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>

              {st !== "Paid" && financeSettings.invoicePaymentDetails && (
                <div className="rounded-[12px] border border-[#e8e8ed] p-4">
                  <p className="text-[12px] font-semibold uppercase tracking-wide text-[#6e6e73] mb-1.5">
                    Payment Instructions
                  </p>
                  <pre className="text-[13px] text-[#1d1d1f] whitespace-pre-wrap font-sans leading-relaxed">
                    {financeSettings.invoicePaymentDetails}
                  </pre>
                </div>
              )}

              {/* Invoice Notes / Payment Reference Comments */}
              <div className="space-y-3 pt-2 border-t border-[#e8e8ed]">
                <p className="text-[13px] font-semibold text-[#1d1d1f] flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-[#0071e3]" />
                  Notes &amp; Payment References
                </p>
                {(selectedInvoice.comments || []).length > 0 && (
                  <div className="space-y-2">
                    {(selectedInvoice.comments || []).map((cmt) => (
                      <div
                        key={cmt.id}
                        className="rounded-[10px] bg-[#f5f5f7] px-3.5 py-2 text-[13px]"
                      >
                        <p className="text-[#1d1d1f]">{cmt.text}</p>
                        <p className="text-[11px] text-[#6e6e73] mt-0.5">
                          {cmt.author} · {cmt.createdAt}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <form onSubmit={handleAddInvoiceComment} className="flex gap-2">
                  <input
                    type="text"
                    value={invoiceComment}
                    onChange={(e) => setInvoiceComment(e.target.value)}
                    placeholder="Share UTR / payment reference or billing question..."
                    className={inputClass}
                  />
                  <PrimaryButton type="submit" disabled={!invoiceComment.trim()}>
                    Send
                  </PrimaryButton>
                </form>
              </div>
            </div>
          );
        })()}
      </AppleModal>
    </div>
  );
}
