"use client";

import React, { useState } from "react";
import { useAdminStore, formatINR } from "@/lib/store";
import { saveFileAsAttachment } from "@/lib/firebase";
import type { AttachmentItem, CommentItem, Invoice, Priority, Project, ProjectStatus } from "@/lib/types";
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
  SprintTab,
  RequirementsTab,
  SecretVaultTab,
  ResourcesTab,
  ActivityTab,
} from "./ProjectTabs";
import {
  ArrowLeft,
  Building2,
  FolderKanban,
  Plus,
  Power,
  Mail,
  Pencil,
  Archive,
  CalendarDays,
  Receipt,
  Coins,
  Trash2,
  Paperclip,
  MessageSquare,
  X,
} from "lucide-react";

const defaultInvoiceDueDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 15);
  return date.toISOString().slice(0, 10);
};

type ProjectSubTab =
  | "overview"
  | "sprint"
  | "requirements"
  | "vault"
  | "resources"
  | "invoices"
  | "costs"
  | "activity";

export function ClientProjectWorkspace() {
  const {
    clients,
    projects,
    developers,
    tasks,
    requirements,
    secrets,
    projectResources,
    invoices,
    financeSettings,
    addClient,
    updateClient,
    toggleClientStatus,
    deleteClient,
    addProject,
    updateProject,
    archiveProject,
    deleteProject,
    addInvoice,
    updateInvoice,
    recordInvoicePayment,
    deleteInvoice,
  } = useAdminStore();

  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectTab, setProjectTab] = useState<ProjectSubTab>("overview");

  const [clientModal, setClientModal] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [projectModal, setProjectModal] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [invModal, setInvModal] = useState(false);
  const [editingInvId, setEditingInvId] = useState<string | null>(null);

  const [clientForm, setClientForm] = useState({
    name: "",
    company: "",
    industry: "Technology",
    email: "",
    supportEmails: "",
    phone: "+91 ",
    notes: "",
  });
  const [newSupportEmail, setNewSupportEmail] = useState("");
  const [clientCommentText, setClientCommentText] = useState("");
  const [invCommentMap, setInvCommentMap] = useState<Record<string, string>>({});

  const [projectForm, setProjectForm] = useState({
    name: "",
    description: "",
    developerIds: [] as string[],
    budget: "100000",
    deadline: "2027-01-31",
    status: "Active" as ProjectStatus,
    priority: "Medium" as Priority,
    timeline: "Dec 2026 – Jan 2027",
    progress: "0",
  });

  const [invForm, setInvForm] = useState({
    invoiceNo: `STR-${new Date().getFullYear()}-${String(101 + invoices.length).padStart(4, "0")}`,
    billingType: "Project" as Invoice["billingType"],
    description: "",
    amount: "",
    taxPercent: String(financeSettings.gstRate || 0),
    dueDate: defaultInvoiceDueDate(),
  });

  const selectedClient = clients.find((c) => c.id === selectedClientId) || null;
  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) || null;

  const openNewProject = () => {
    setEditingProjectId(null);
    setProjectForm({
      name: "",
      description: "",
      developerIds: developers[0] ? [developers[0].id] : [],
      budget: "100000",
      deadline: "2027-01-31",
      status: "Active",
      priority: "Medium",
      timeline: "Dec 2026 – Jan 2027",
      progress: "0",
    });
    setProjectModal(true);
  };

  const openEditProject = (p: Project) => {
    setEditingProjectId(p.id);
    setProjectForm({
      name: p.name,
      description: p.description,
      developerIds: p.developerIds,
      budget: String(p.budget),
      deadline: p.deadline,
      status: p.status,
      priority: p.priority,
      timeline: p.timeline,
      progress: String(p.progress),
    });
    setProjectModal(true);
  };

  const openNewClient = () => {
    setEditingClientId(null);
    setClientForm({
      name: "",
      company: "",
      industry: "Technology",
      email: "",
      supportEmails: "",
      phone: "+91 ",
      notes: "",
    });
    setClientModal(true);
  };

  const openEditClient = (c: { id: string; name: string; company: string; industry: string; email: string; supportEmails?: string[]; phone: string; notes: string }) => {
    setEditingClientId(c.id);
    setClientForm({
      name: c.name,
      company: c.company,
      industry: c.industry,
      email: c.email,
      supportEmails: (c.supportEmails || []).join(", "),
      phone: c.phone,
      notes: c.notes,
    });
    setClientModal(true);
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientForm.company.trim() || !clientForm.name.trim()) return;
    const supportEmailsArr = clientForm.supportEmails
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (editingClientId) {
      updateClient(editingClientId, {
        name: clientForm.name.trim(),
        company: clientForm.company.trim(),
        industry: clientForm.industry,
        email: clientForm.email.trim(),
        supportEmails: supportEmailsArr,
        phone: clientForm.phone,
        notes: clientForm.notes,
      });
    } else {
      addClient({
        name: clientForm.name.trim(),
        company: clientForm.company.trim(),
        industry: clientForm.industry,
        email: clientForm.email.trim(),
        supportEmails: supportEmailsArr,
        phone: clientForm.phone,
        notes: clientForm.notes,
        status: "Active",
        invitedAt: new Date().toISOString().slice(0, 10),
        attachments: [],
        comments: [],
      });
    }
    setClientModal(false);
    setEditingClientId(null);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !projectForm.name.trim()) return;
    const budgetNum = Number(projectForm.budget) || 0;
    const progressNum = Math.min(100, Math.max(0, Number(projectForm.progress) || 0));

    if (editingProjectId) {
      updateProject(editingProjectId, {
        name: projectForm.name.trim(),
        description: projectForm.description.trim(),
        developerIds: projectForm.developerIds,
        budget: budgetNum,
        deadline: projectForm.deadline,
        status: projectForm.status,
        priority: projectForm.priority,
        timeline: projectForm.timeline,
        progress: progressNum,
      });
    } else {
      addProject({
        name: projectForm.name.trim(),
        description: projectForm.description.trim(),
        clientId: selectedClient.id,
        developerIds: projectForm.developerIds,
        budget: budgetNum,
        devCost: 0,
        resourceCost: 0,
        hostingCost: 0,
        revenue: budgetNum,
        deadline: projectForm.deadline,
        status: projectForm.status,
        priority: projectForm.priority,
        progress: progressNum,
        timeline: projectForm.timeline,
        maintenanceSchedule: "Monthly check",
      });
    }
    setProjectModal(false);
  };

  // =========================================================================
  // LEVEL 3: PROJECT WORKSPACE
  // =========================================================================
  if (selectedClient && selectedProject) {
    const pTasks = tasks.filter((t) => t.projectId === selectedProject.id);
    const pReqs = requirements.filter((r) => r.projectId === selectedProject.id);
    const pSecrets = secrets.filter((s) => s.projectId === selectedProject.id);
    const pResources = projectResources.filter(
      (r) => r.projectId === selectedProject.id
    );
    const pInvoices = invoices.filter((i) => i.projectId === selectedProject.id);
    const assignedDevs = developers.filter((d) =>
      selectedProject.developerIds.includes(d.id)
    );
    const totalCost =
      selectedProject.devCost +
      selectedProject.resourceCost +
      selectedProject.hostingCost;
    const netProfit = selectedProject.revenue - totalCost;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px]">
            <button
              type="button"
              onClick={() => {
                setSelectedProjectId(null);
                setSelectedClientId(null);
              }}
              className="text-[#0071e3] hover:underline cursor-pointer font-medium"
            >
              Clients
            </button>
            <span className="text-[#86868b]">/</span>
            <button
              type="button"
              onClick={() => setSelectedProjectId(null)}
              className="text-[#0071e3] hover:underline cursor-pointer font-medium"
            >
              {selectedClient.company}
            </button>
            <span className="text-[#86868b]">/</span>
            <span className="text-[#1d1d1f] font-medium">
              {selectedProject.name}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <SecondaryButton onClick={() => openEditProject(selectedProject)}>
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </SecondaryButton>
            {selectedProject.status !== "Archived" && (
              <SecondaryButton onClick={() => archiveProject(selectedProject.id)}>
                <Archive className="w-3.5 h-3.5" />
                Archive
              </SecondaryButton>
            )}
            <SecondaryButton
              onClick={() => {
                deleteProject(selectedProject.id);
                setSelectedProjectId(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5 text-[#c92a2a]" />
              Delete
            </SecondaryButton>
          </div>
        </div>

        <SectionHeader
          title={selectedProject.name}
          subtitle={
            selectedProject.description ||
            `${selectedClient.company} · ${selectedProject.timeline}`
          }
          action={
            <StatusPill
              label={selectedProject.status}
              tone={
                selectedProject.status === "Active"
                  ? "blue"
                  : selectedProject.status === "Completed"
                  ? "green"
                  : "neutral"
              }
            />
          }
        />

        <SegmentedTabs
          active={projectTab}
          onChange={setProjectTab}
          tabs={[
            { id: "overview", label: "Overview" },
            { id: "sprint", label: "Sprint" },
            { id: "requirements", label: "Requirements" },
            { id: "vault", label: "Secret Vault" },
            { id: "resources", label: "Resources" },
            { id: "invoices", label: "Invoices" },
            { id: "costs", label: "Costs" },
            { id: "activity", label: "Activity" },
          ]}
        />

        {projectTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AppleCard
              title="Client & Team"
              icon={<Building2 className="w-5 h-5" />}
              lines={[
                `Client: ${selectedClient.company} (${selectedClient.name})`,
                `Team: ${assignedDevs.map((d) => d.name).join(", ") || "Unassigned"}`,
              ]}
            />
            <AppleCard
              title="Timeline & Progress"
              icon={<CalendarDays className="w-5 h-5" />}
              lines={[
                `${selectedProject.timeline} · Due ${selectedProject.deadline}`,
                `Progress: ${selectedProject.progress}%`,
              ]}
            />
            <AppleCard
              title="Budget & Profit"
              icon={<Coins className="w-5 h-5" />}
              lines={[
                `Budget: ${formatINR(selectedProject.budget)}`,
                `Net Profit: ${formatINR(netProfit)}`,
              ]}
            />
            <AppleCard
              title="Workspace Summary"
              icon={<FolderKanban className="w-5 h-5" />}
              lines={[
                `${pTasks.length} sprint ticket(s) · ${pReqs.length} requirement(s)`,
                `${pSecrets.length} vault secret(s) · ${pResources.length} resource(s)`,
              ]}
            />
          </div>
        )}

        {projectTab === "sprint" && <SprintTab project={selectedProject} />}

        {projectTab === "requirements" && (
          <RequirementsTab project={selectedProject} client={selectedClient} />
        )}

        {projectTab === "vault" && <SecretVaultTab project={selectedProject} />}

        {projectTab === "resources" && <ResourcesTab project={selectedProject} />}

        {projectTab === "invoices" && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <PrimaryButton
                onClick={() => {
                  setEditingInvId(null);
                  setInvForm({
                    invoiceNo: `STR-${new Date().getFullYear()}-${String(101 + invoices.length).padStart(4, "0")}`,
                    billingType: "Project",
                    description: "",
                    amount: "",
                    taxPercent: String(financeSettings.gstRate || 0),
                    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
                  });
                  setInvModal(true);
                }}
              >
                <Plus className="w-4 h-4" />
                Create Invoice
              </PrimaryButton>
            </div>
            {pInvoices.length === 0 ? (
              <EmptyState
                icon={<Receipt className="w-5 h-5" />}
                title="No invoices for this project"
                description="Create a project or maintenance invoice linked to this client."
                action={
                  <PrimaryButton
                    onClick={() => {
                      setEditingInvId(null);
                      setInvModal(true);
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    Create Invoice
                  </PrimaryButton>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pInvoices.map((inv) => (
                  <AppleCard
                    key={inv.id}
                    title={inv.invoiceNo}
                    icon={<Receipt className="w-5 h-5" />}
                    badge={
                      <StatusPill
                        label={inv.status}
                        tone={inv.status === "Paid" ? "green" : "amber"}
                      />
                    }
                    lines={[
                      `Client ID: ${inv.clientId} · ${selectedClient.company}`,
                      `${formatINR(inv.amount)} + ${inv.taxPercent}% GST`,
                      `${inv.billingType} · Due ${inv.dueDate}`,
                    ]}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {inv.status !== "Paid" && inv.status !== "Refunded" && (
                          <PrimaryButton
                            onClick={() => recordInvoicePayment(inv.id, {
                            paidDate: new Date().toISOString().slice(0, 10),
                            receiptNo: inv.receiptNo || `RCPT-${inv.invoiceNo}`,
                            paymentMethodId: inv.paymentMethodId || financeSettings.defaultPaymentMethodId || "",
                            paidAccountId: inv.paidAccountId || financeSettings.defaultBankAccountId || "",
                            paymentReference: inv.paymentReference || "",
                            paymentNotes: "Recorded from project billing panel",
                          })}
                          >
                            Mark Paid
                          </PrimaryButton>
                        )}
                        {inv.status !== "Paid" && inv.status !== "Refunded" && (
                          <>
                            <SecondaryButton
                              onClick={() => {
                                setEditingInvId(inv.id);
                                setInvForm({
                                  invoiceNo: inv.invoiceNo,
                                  billingType: inv.billingType,
                                  description: inv.description || "",
                                  amount: String(inv.amount),
                                  taxPercent: String(inv.taxPercent),
                                  dueDate: inv.dueDate,
                                });
                                setInvModal(true);
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </SecondaryButton>
                            <SecondaryButton onClick={() => deleteInvoice(inv.id)}>
                              <Trash2 className="w-3.5 h-3.5 text-[#c92a2a]" />
                              Delete
                            </SecondaryButton>
                          </>
                        )}
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] font-medium text-[#1d1d1f] cursor-pointer">
                          <Paperclip className="w-3.5 h-3.5 text-[#0071e3]" />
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
                              updateInvoice(inv.id, {
                                attachments: [...(inv.attachments || []), item],
                              });
                            }}
                          />
                        </label>
                      </div>

                      {(inv.attachments || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {(inv.attachments || []).map((att) => (
                            <span
                              key={att.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#f5f5f7] border border-[#e8e8ed] text-[11.5px]"
                            >
                              <Paperclip className="w-3 h-3 text-[#0071e3]" />
                              <a
                                href={att.dataUrl}
                                download={att.name}
                                className="text-[#0071e3] hover:underline max-w-[140px] truncate"
                              >
                                {att.name}
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  updateInvoice(inv.id, {
                                    attachments: (inv.attachments || []).filter(
                                      (a) => a.id !== att.id
                                    ),
                                  })
                                }
                                className="text-[#86868b] hover:text-[#c92a2a] cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-2 border-t border-[#f0f0f5] space-y-2">
                        {(inv.comments || []).map((cm) => (
                          <div
                            key={cm.id}
                            className="flex items-start justify-between gap-2 text-[12px] bg-[#f5f5f7]/70 rounded-[8px] px-2.5 py-1.5"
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
                                updateInvoice(inv.id, {
                                  comments: (inv.comments || []).filter((c) => c.id !== cm.id),
                                })
                              }
                              className="text-[#86868b] hover:text-[#c92a2a] cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <div className="flex items-center gap-1.5">
                          <input
                            value={invCommentMap[inv.id] || ""}
                            onChange={(e) =>
                              setInvCommentMap((m) => ({ ...m, [inv.id]: e.target.value }))
                            }
                            placeholder="Add comment..."
                            className="flex-1 h-8 px-2.5 rounded-[8px] border border-[#d2d2d7] text-[12px] focus:outline-none focus:border-[#0071e3]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = (invCommentMap[inv.id] || "").trim();
                              if (!txt) return;
                              const item: CommentItem = {
                                id: `cm-${Date.now()}`,
                                author: "Admin",
                                text: txt,
                                createdAt: new Date().toLocaleDateString("en-IN"),
                              };
                              updateInvoice(inv.id, {
                                comments: [...(inv.comments || []), item],
                              });
                              setInvCommentMap((m) => ({ ...m, [inv.id]: "" }));
                            }}
                            className="h-8 px-2.5 rounded-[8px] bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[11.5px] font-medium text-[#1d1d1f] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3 text-[#0071e3]" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </AppleCard>
                ))}
              </div>
            )}
          </div>
        )}

        {projectTab === "costs" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AppleCard
              title="Project Costs"
              icon={<Coins className="w-5 h-5" />}
              lines={[
                `Development: ${formatINR(selectedProject.devCost)}`,
                `Resources: ${formatINR(selectedProject.resourceCost)} · Hosting: ${formatINR(selectedProject.hostingCost)}`,
              ]}
            />
            <AppleCard
              title="Project Revenue & Profit"
              icon={<Coins className="w-5 h-5" />}
              lines={[
                `Revenue: ${formatINR(selectedProject.revenue)}`,
                `Net Profit: ${formatINR(netProfit)}`,
              ]}
            />
          </div>
        )}

        {projectTab === "activity" && <ActivityTab project={selectedProject} />}

        <AppleModal
          open={invModal}
          onClose={() => setInvModal(false)}
          title={editingInvId ? "Edit Invoice" : "Create Invoice"}
          subtitle={`${selectedClient.company} · ${selectedProject.name}`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(invForm.amount);
              if (!amt) return;
              if (editingInvId) {
                updateInvoice(editingInvId, {
                  invoiceNo: invForm.invoiceNo,
                  billingType: invForm.billingType,
                  description: invForm.description.trim(),
                  amount: amt,
                  taxPercent: Number(invForm.taxPercent) || 0,
                  dueDate: invForm.dueDate,
                });
              } else {
                addInvoice({
                  invoiceNo: invForm.invoiceNo,
                  clientId: selectedClient.id,
                  projectId: selectedProject.id,
                  billingType: invForm.billingType,
                  description: invForm.description.trim(),
                  amount: amt,
                  taxPercent: Number(invForm.taxPercent) || 0,
                  status: "Pending",
                  issueDate: new Date().toISOString().slice(0, 10),
                  dueDate: invForm.dueDate,
                });
              }
              setInvModal(false);
              setEditingInvId(null);
            }}
            className="space-y-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                className={inputClass}
                value={invForm.invoiceNo}
                onChange={(e) =>
                  setInvForm((f) => ({ ...f, invoiceNo: e.target.value }))
                }
              />
              <input
                type="number"
                required
                className={inputClass}
                placeholder="Amount (₹)"
                value={invForm.amount}
                onChange={(e) =>
                  setInvForm((f) => ({ ...f, amount: e.target.value }))
                }
              />
            </div>
            <input
              className={inputClass}
              placeholder="Service / work description"
              value={invForm.description}
              onChange={(e) => setInvForm((f) => ({ ...f, description: e.target.value }))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                className={inputClass}
                value={invForm.billingType}
                onChange={(e) =>
                  setInvForm((f) => ({
                    ...f,
                    billingType: e.target.value as Invoice["billingType"],
                  }))
                }
              >
                <option value="Project">Project</option>
                <option value="Monthly">Monthly</option>
                <option value="Annual">Annual</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              <input
                type="date"
                className={inputClass}
                value={invForm.dueDate}
                onChange={(e) =>
                  setInvForm((f) => ({ ...f, dueDate: e.target.value }))
                }
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton onClick={() => setInvModal(false)}>Cancel</SecondaryButton>
              <PrimaryButton type="submit">Create</PrimaryButton>
            </div>
          </form>
        </AppleModal>

        <ProjectEditModal
          open={projectModal}
          editing={Boolean(editingProjectId)}
          clientName={selectedClient.company}
          form={projectForm}
          setForm={setProjectForm}
          developers={developers}
          onClose={() => setProjectModal(false)}
          onSubmit={handleSaveProject}
        />
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: CLIENT WORKSPACE
  // =========================================================================
  if (selectedClient) {
    const clientProjects = projects.filter((p) => p.clientId === selectedClient.id);
    const clientBilled = invoices
      .filter((i) => i.clientId === selectedClient.id)
      .reduce((s, i) => s + Math.round(i.amount * (1 + i.taxPercent / 100)), 0);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className="inline-flex items-center gap-1.5 text-[14px] text-[#0071e3] hover:underline cursor-pointer font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            All Clients
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <SecondaryButton onClick={() => openEditClient(selectedClient)}>
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </SecondaryButton>
            <SecondaryButton onClick={() => toggleClientStatus(selectedClient.id)}>
              <Power className="w-3.5 h-3.5" />
              {selectedClient.status === "Active" ? "Deactivate" : "Activate"}
            </SecondaryButton>
            <SecondaryButton
              onClick={() => {
                deleteClient(selectedClient.id);
                setSelectedClientId(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5 text-[#c92a2a]" />
              Delete
            </SecondaryButton>
          </div>
        </div>

        <SectionHeader
          title={selectedClient.company}
          subtitle={`${selectedClient.name} · ${selectedClient.email} · ${selectedClient.industry}`}
          action={
            <PrimaryButton onClick={openNewProject}>
              <Plus className="w-4 h-4" />
              New Project
            </PrimaryButton>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AppleCard
            title="Client Contact & Supportive Mail IDs"
            icon={<Building2 className="w-5 h-5" />}
            lines={[
              `Client ID: ${selectedClient.id} · Primary: ${selectedClient.email || "—"}`,
              selectedClient.phone || "No phone",
              selectedClient.notes || "No notes",
            ]}
          >
            <div className="space-y-2.5 pt-1">
              {(selectedClient.supportEmails || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(selectedClient.supportEmails || []).map((em) => (
                    <span
                      key={em}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f0f7ff] border border-[#0071e3]/20 text-[11.5px] text-[#0071e3]"
                    >
                      <Mail className="w-3 h-3" />
                      {em}
                      <button
                        type="button"
                        onClick={() =>
                          updateClient(selectedClient.id, {
                            supportEmails: (selectedClient.supportEmails || []).filter(
                              (x) => x !== em
                            ),
                          })
                        }
                        className="hover:text-[#c92a2a] cursor-pointer"
                        title="Remove email"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <input
                  type="email"
                  value={newSupportEmail}
                  onChange={(e) => setNewSupportEmail(e.target.value)}
                  placeholder="Add supportive mail ID (e.g. billing@client.com)"
                  className="flex-1 h-8 px-2.5 rounded-[8px] border border-[#d2d2d7] text-[12px] focus:outline-none focus:border-[#0071e3]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const em = newSupportEmail.trim();
                    if (!em) return;
                    const existing = selectedClient.supportEmails || [];
                    if (!existing.includes(em)) {
                      updateClient(selectedClient.id, {
                        supportEmails: [...existing, em],
                      });
                    }
                    setNewSupportEmail("");
                  }}
                  className="h-8 px-2.5 rounded-[8px] bg-[#0071e3] hover:bg-[#0077ed] text-white text-[11.5px] font-medium cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          </AppleCard>

          <AppleCard
            title="Billing, Attachments & Comments"
            icon={<Receipt className="w-5 h-5" />}
            lines={[
              `${clientProjects.length} project(s) · Total billed ${formatINR(clientBilled)}`,
            ]}
          >
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[11.5px] font-medium text-[#1d1d1f] cursor-pointer">
                  <Paperclip className="w-3 h-3 text-[#0071e3]" />
                  Add Attachment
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
                      updateClient(selectedClient.id, {
                        attachments: [...(selectedClient.attachments || []), item],
                      });
                    }}
                  />
                </label>
                {(selectedClient.attachments || []).map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-[#f5f5f7] border border-[#e8e8ed] text-[11px]"
                  >
                    <a
                      href={att.dataUrl}
                      download={att.name}
                      className="text-[#0071e3] hover:underline max-w-[120px] truncate"
                    >
                      {att.name}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        updateClient(selectedClient.id, {
                          attachments: (selectedClient.attachments || []).filter(
                            (a) => a.id !== att.id
                          ),
                        })
                      }
                      className="text-[#86868b] hover:text-[#c92a2a] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {(selectedClient.comments || []).length > 0 && (
                <div className="space-y-1.5">
                  {(selectedClient.comments || []).map((cm) => (
                    <div
                      key={cm.id}
                      className="flex items-start justify-between gap-2 text-[12px] bg-[#f5f5f7]/70 rounded-[8px] px-2.5 py-1.5"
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
                          updateClient(selectedClient.id, {
                            comments: (selectedClient.comments || []).filter(
                              (c) => c.id !== cm.id
                            ),
                          })
                        }
                        className="text-[#86868b] hover:text-[#c92a2a] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <input
                  value={clientCommentText}
                  onChange={(e) => setClientCommentText(e.target.value)}
                  placeholder="Add client comment..."
                  className="flex-1 h-8 px-2.5 rounded-[8px] border border-[#d2d2d7] text-[12px] focus:outline-none focus:border-[#0071e3]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const txt = clientCommentText.trim();
                    if (!txt) return;
                    const item: CommentItem = {
                      id: `cm-${Date.now()}`,
                      author: "Admin",
                      text: txt,
                      createdAt: new Date().toLocaleDateString("en-IN"),
                    };
                    updateClient(selectedClient.id, {
                      comments: [...(selectedClient.comments || []), item],
                    });
                    setClientCommentText("");
                  }}
                  className="h-8 px-2.5 rounded-[8px] bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[11.5px] font-medium text-[#1d1d1f] inline-flex items-center gap-1 cursor-pointer"
                >
                  <MessageSquare className="w-3 h-3 text-[#0071e3]" />
                  Add
                </button>
              </div>
            </div>
          </AppleCard>
        </div>

        <div className="space-y-3">
          <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1d1d1f]">
            Projects
          </h2>

          {clientProjects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="w-5 h-5" />}
              title={`No projects under ${selectedClient.company} yet`}
              description="Create a project to manage Sprints, Requirements, Secret Vault, Resources, and Activity."
              action={
                <PrimaryButton onClick={openNewProject}>
                  <Plus className="w-4 h-4" />
                  New Project
                </PrimaryButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {clientProjects.map((p) => (
                <AppleCard
                  key={p.id}
                  title={p.name}
                  icon={<FolderKanban className="w-5 h-5" />}
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setProjectTab("overview");
                  }}
                  badge={
                    <StatusPill
                      label={p.status}
                      tone={
                        p.status === "Active"
                          ? "blue"
                          : p.status === "Completed"
                          ? "green"
                          : "neutral"
                      }
                    />
                  }
                  lines={[
                    `Budget ${formatINR(p.budget)} · Due ${p.deadline}`,
                    `Progress ${p.progress}% · Open workspace`,
                  ]}
                />
              ))}
            </div>
          )}
        </div>

        <ProjectEditModal
          open={projectModal}
          editing={Boolean(editingProjectId)}
          clientName={selectedClient.company}
          form={projectForm}
          setForm={setProjectForm}
          developers={developers}
          onClose={() => setProjectModal(false)}
          onSubmit={handleSaveProject}
        />

        <AppleModal
          open={clientModal}
          onClose={() => setClientModal(false)}
          title={editingClientId ? "Edit Client" : "Add Client"}
          subtitle="Update client workspace details."
        >
          <form onSubmit={handleSaveClient} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                className={inputClass}
                placeholder="Company name"
                value={clientForm.company}
                onChange={(e) =>
                  setClientForm((f) => ({ ...f, company: e.target.value }))
                }
              />
              <input
                required
                className={inputClass}
                placeholder="Contact person"
                value={clientForm.name}
                onChange={(e) =>
                  setClientForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                className={inputClass}
                placeholder="Email"
                value={clientForm.email}
                onChange={(e) =>
                  setClientForm((f) => ({ ...f, email: e.target.value }))
                }
              />
              <input
                className={inputClass}
                placeholder="Phone"
                value={clientForm.phone}
                onChange={(e) =>
                  setClientForm((f) => ({ ...f, phone: e.target.value }))
                }
              />
            </div>
            <input
              className={inputClass}
              placeholder="Supportive Mail IDs (comma separated, e.g. billing@client.com, ops@client.com)"
              value={clientForm.supportEmails}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, supportEmails: e.target.value }))
              }
            />
            <input
              className={inputClass}
              placeholder="Industry"
              value={clientForm.industry}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, industry: e.target.value }))
              }
            />
            <textarea
              rows={2}
              className={inputClass}
              placeholder="Notes"
              value={clientForm.notes}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, notes: e.target.value }))
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton onClick={() => setClientModal(false)}>Cancel</SecondaryButton>
              <PrimaryButton type="submit">Save Changes</PrimaryButton>
            </div>
          </form>
        </AppleModal>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: CLIENTS LIST
  // =========================================================================
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Clients"
        subtitle="Select a client to manage their projects, sprints, requirements, secret vault, resources, and activity."
        action={
          <PrimaryButton onClick={openNewClient}>
            <Plus className="w-4 h-4" />
            Add Client
          </PrimaryButton>
        }
      />

      {clients.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title="No clients yet"
          description="Add your first client. Every project, sprint, requirement, secret vault, and resource lives cleanly under its client."
          action={
            <PrimaryButton onClick={openNewClient}>
              <Plus className="w-4 h-4" />
              Add Client
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {clients.map((c) => {
            const cProjects = projects.filter((p) => p.clientId === c.id);
            return (
              <AppleCard
                key={c.id}
                title={c.company}
                icon={<Building2 className="w-5 h-5" />}
                onClick={() => setSelectedClientId(c.id)}
                badge={
                  <StatusPill
                    label={c.status}
                    tone={c.status === "Active" ? "green" : "neutral"}
                  />
                }
                lines={[
                  `${c.name} · ${c.email}`,
                  `${cProjects.length} project(s) · Open client`,
                ]}
              />
            );
          })}
        </div>
      )}

      <AppleModal
        open={clientModal}
        onClose={() => setClientModal(false)}
        title={editingClientId ? "Edit Client" : "Add Client"}
        subtitle="Create a client workspace and invite them by email."
      >
        <form onSubmit={handleSaveClient} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              className={inputClass}
              placeholder="Company name"
              value={clientForm.company}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, company: e.target.value }))
              }
            />
            <input
              required
              className={inputClass}
              placeholder="Contact person"
              value={clientForm.name}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, name: e.target.value }))
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="email"
              required
              className={inputClass}
              placeholder="Email"
              value={clientForm.email}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, email: e.target.value }))
              }
            />
            <input
              className={inputClass}
              placeholder="Phone"
              value={clientForm.phone}
              onChange={(e) =>
                setClientForm((f) => ({ ...f, phone: e.target.value }))
              }
            />
          </div>
          <input
            className={inputClass}
            placeholder="Industry"
            value={clientForm.industry}
            onChange={(e) =>
              setClientForm((f) => ({ ...f, industry: e.target.value }))
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setClientModal(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">
              <Mail className="w-3.5 h-3.5" />
              Add Client
            </PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}

function ProjectEditModal({
  open,
  editing,
  clientName,
  form,
  setForm,
  developers,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: boolean;
  clientName: string;
  form: {
    name: string;
    description: string;
    developerIds: string[];
    budget: string;
    deadline: string;
    status: ProjectStatus;
    priority: Priority;
    timeline: string;
    progress: string;
  };
  setForm: React.Dispatch<React.SetStateAction<typeof form>>;
  developers: { id: string; name: string }[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const toggleDev = (id: string) => {
    setForm((prev) => ({
      ...prev,
      developerIds: prev.developerIds.includes(id)
        ? prev.developerIds.filter((d) => d !== id)
        : [...prev.developerIds, id],
    }));
  };

  return (
    <AppleModal
      open={open}
      onClose={onClose}
      title={editing ? "Edit Project" : `New Project · ${clientName}`}
    >
      <form onSubmit={onSubmit} className="space-y-3.5">
        <input
          required
          className={inputClass}
          placeholder="Project name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        />
        <textarea
          rows={2}
          className={inputClass}
          placeholder="Short description"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="number"
            className={inputClass}
            placeholder="Budget (₹)"
            value={form.budget}
            onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
          />
          <input
            type="date"
            className={inputClass}
            value={form.deadline}
            onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            className={inputClass}
            value={form.status}
            onChange={(e) =>
              setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))
            }
          >
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
          <input
            type="number"
            min={0}
            max={100}
            className={inputClass}
            placeholder="Progress %"
            value={form.progress}
            onChange={(e) => setForm((f) => ({ ...f, progress: e.target.value }))}
          />
        </div>
        <div>
          <p className="text-[12px] text-[#6e6e73] mb-1.5">Assign Team</p>
          <div className="flex flex-wrap gap-1.5">
            {developers.map((d) => {
              const active = form.developerIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDev(d.id)}
                  className={`px-3 py-1 rounded-full text-[12px] cursor-pointer ${
                    active
                      ? "bg-[#0071e3] text-white"
                      : "bg-[#f5f5f7] text-[#1d1d1f]"
                  }`}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton onClick={() => onClose()}>Cancel</SecondaryButton>
          <PrimaryButton type="submit">
            {editing ? "Save" : "Create Project"}
          </PrimaryButton>
        </div>
      </form>
    </AppleModal>
  );
}
