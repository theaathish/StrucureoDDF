"use client";

import React, { useMemo, useState } from "react";
import { useAdminStore } from "@/lib/store";
import type {
  Client,
  Priority,
  Project,
  ProjectResource,
  ProjectTask,
  RequirementBlockType,
  VaultSecret,
} from "@/lib/types";
import {
  AppleCard,
  AppleModal,
  EmptyState,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
  inputClass,
} from "./ApplePrimitives";
import { RequirementStudio } from "./RequirementStudio";
import {
  Plus,
  ListChecks,
  CalendarDays,
  ClipboardList,
  FileText,
  GitFork,
  Image as ImageIcon,
  Code2,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Trash2,
  Pencil,
  Server,
  Globe,
  GitBranch,
  ArrowUpRight,
  Activity,
  MessageSquarePlus,
} from "lucide-react";

// ============================================================================
// 1. SPRINT TAB (Timeline + Tasks & Tickets)
// ============================================================================
export function SprintTab({ project }: { project: Project }) {
  const { tasks, developers, addTask, updateTask, updateTaskStatus, deleteTask, updateProject } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    assigneeId: developers[0]?.id || "dev-admin",
    sprint: "Sprint 1",
    priority: "Medium" as Priority,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    type: "Task" as ProjectTask["type"],
  });

  const pTasks = tasks.filter((t) => t.projectId === project.id);
  const sprints = Array.from(new Set(pTasks.map((t) => t.sprint)));

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      assigneeId: developers[0]?.id || "dev-admin",
      sprint: "Sprint 1",
      priority: "Medium",
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      type: "Task",
    });
    setModalOpen(true);
  };

  const openEdit = (t: ProjectTask) => {
    setEditingId(t.id);
    setForm({
      title: t.title,
      assigneeId: t.assigneeId,
      sprint: t.sprint,
      priority: t.priority,
      dueDate: t.dueDate,
      type: t.type,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateTask(editingId, {
        ...form,
        title: form.title.trim(),
      });
    } else {
      addTask({
        ...form,
        title: form.title.trim(),
        projectId: project.id,
        status: "Todo",
      });
    }
    if (form.assigneeId && !project.developerIds.includes(form.assigneeId)) {
      updateProject(project.id, {
        developerIds: [...project.developerIds, form.assigneeId],
      });
    }
    setModalOpen(false);
    setEditingId(null);
    setForm((f) => ({ ...f, title: "" }));
  };

  return (
    <div className="space-y-6">
      {/* Sprint Timeline */}
      <AppleCard
        title="Sprint Timeline"
        icon={<CalendarDays className="w-5 h-5" />}
        lines={[`${project.timeline} · Deadline ${project.deadline}`]}
      >
        <div className="space-y-3 mt-1">
          <div className="flex justify-between text-[12px]">
            <span className="text-[#6e6e73]">Overall Progress</span>
            <span className="font-medium text-[#1d1d1f]">{project.progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#f5f5f7] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0071e3] transition-all"
              style={{ width: `${project.progress}%` }}
            />
          </div>

          {sprints.length > 0 && (
            <div className="pt-2 space-y-2">
              {sprints.map((sp) => {
                const spTasks = pTasks.filter((t) => t.sprint === sp);
                const done = spTasks.filter((t) => t.status === "Done").length;
                const pct = Math.round((done / Math.max(1, spTasks.length)) * 100);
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
                      {done}/{spTasks.length} done
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </AppleCard>

      {/* Tasks & Tickets */}
      <div className="flex items-center justify-between">
        <h3 className="text-[16px] font-semibold text-[#1d1d1f]">
          Tasks & Tickets ({pTasks.length})
        </h3>
        <PrimaryButton onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Ticket
        </PrimaryButton>
      </div>

      {pTasks.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="w-5 h-5" />}
          title="No sprint tasks or tickets yet"
          description="Create tasks, bugs, or maintenance tickets—or approve a Client Request under Requirements to auto-generate one."
          action={
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Add Ticket
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pTasks.map((t) => {
            const dev = developers.find((d) => d.id === t.assigneeId);
            return (
              <AppleCard
                key={t.id}
                title={t.title}
                icon={<ListChecks className="w-5 h-5" />}
                badge={
                  <div className="flex flex-wrap gap-1.5">
                    <StatusPill
                      label={t.type}
                      tone={t.type === "Change Request" ? "blue" : "neutral"}
                    />
                    <StatusPill
                      label={t.priority}
                      tone={
                        t.priority === "Critical"
                          ? "red"
                          : t.priority === "High"
                          ? "amber"
                          : "neutral"
                      }
                    />
                  </div>
                }
                lines={[`${t.sprint} · ${dev?.name || "Admin"} · Due ${t.dueDate}`]}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(["Todo", "In Progress", "Review", "Done"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateTaskStatus(t.id, st)}
                        className={`text-[11px] px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                          t.status === st
                            ? "bg-[#0071e3] text-white"
                            : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-[8px] text-[#6e6e73] hover:text-[#0071e3] hover:bg-[#f5f5f7] cursor-pointer"
                      title="Edit ticket"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      className="p-1.5 rounded-[8px] text-[#c92a2a] hover:bg-[#fff0f0] cursor-pointer"
                      title="Delete ticket"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </AppleCard>
            );
          })}
        </div>
      )}

      <AppleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Sprint Task / Ticket" : "Add Sprint Task / Ticket"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <input
            required
            className={inputClass}
            placeholder="Task or ticket title"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Assign Developer
            </label>
            <select
              className={inputClass}
              value={form.assigneeId}
              onChange={(e) =>
                setForm((f) => ({ ...f, assigneeId: e.target.value }))
              }
            >
              {developers
                .filter((d) => d.status === "Active" || d.id === form.assigneeId)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.role}) — {d.email}
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              className={inputClass}
              placeholder="Sprint (e.g. Sprint 1)"
              value={form.sprint}
              onChange={(e) => setForm((f) => ({ ...f, sprint: e.target.value }))}
            />
            <select
              className={inputClass}
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  type: e.target.value as ProjectTask["type"],
                }))
              }
            >
              <option value="Task">Task</option>
              <option value="Bug">Bug</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Change Request">Change Request</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              className={inputClass}
              value={form.priority}
              onChange={(e) =>
                setForm((f) => ({ ...f, priority: e.target.value as Priority }))
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
            <input
              type="date"
              className={inputClass}
              value={form.dueDate}
              onChange={(e) =>
                setForm((f) => ({ ...f, dueDate: e.target.value }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">
              {editingId ? "Save Changes" : "Add Ticket"}
            </PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}

// ============================================================================
// 2. REQUIREMENTS TAB (Text, Flow Diagram, Image, Code/Firmware + Client Request -> Auto Ticket)
// ============================================================================
function FlowRenderer({ raw }: { raw: string }) {
  const steps = raw
    .split(/\s*->\s*|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (steps.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      {steps.map((step, i) => (
        <React.Fragment key={i}>
          <div className="px-3 py-1.5 rounded-[10px] bg-[#f5f5f7] border border-[#e8e8ed] text-[12.5px] font-medium text-[#1d1d1f]">
            {step}
          </div>
          {i < steps.length - 1 && (
            <span className="text-[#0071e3] font-semibold text-[13px]">→</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function RequirementsTab({
  project,
  client,
}: {
  project: Project;
  client: Client;
}) {
  return <RequirementStudio project={project} client={client} />;
}

export function SecretVaultTab({ project }: { project: Project }) {
  const { secrets, addSecret, updateSecret, deleteSecret } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    category: "Auth Credential" as VaultSecret["category"],
    usernameOrKey: "",
    secretValue: "",
    notes: "",
  });

  const pSecrets = secrets.filter((s) => s.projectId === project.id);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: "",
      category: "Auth Credential",
      usernameOrKey: "",
      secretValue: "",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (sec: VaultSecret) => {
    setEditingId(sec.id);
    setForm({
      title: sec.title,
      category: sec.category,
      usernameOrKey: sec.usernameOrKey,
      secretValue: sec.secretValue,
      notes: sec.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.secretValue.trim()) return;
    if (editingId) {
      updateSecret(editingId, {
        title: form.title.trim(),
        category: form.category,
        usernameOrKey: form.usernameOrKey.trim(),
        secretValue: form.secretValue.trim(),
        notes: form.notes.trim() || undefined,
      });
    } else {
      addSecret({
        projectId: project.id,
        title: form.title.trim(),
        category: form.category,
        usernameOrKey: form.usernameOrKey.trim(),
        secretValue: form.secretValue.trim(),
        notes: form.notes.trim() || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
    setEditingId(null);
  };

  const handleCopy = async (id: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-[#6e6e73]">
          Store auth credentials, server SSH keys, API keys, and env secrets securely with masked reveal.
        </p>
        <PrimaryButton onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Secret
        </PrimaryButton>
      </div>

      {pSecrets.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="w-5 h-5" />}
          title="Secret Vault is empty"
          description="Save auth logins, SSH server keys, Firebase keys, or env credentials for this project."
          action={
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Add Secret
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pSecrets.map((sec) => {
            const revealed = Boolean(revealedIds[sec.id]);
            return (
              <AppleCard
                key={sec.id}
                title={sec.title}
                icon={<KeyRound className="w-5 h-5" />}
                badge={<StatusPill label={sec.category} tone="blue" />}
                lines={[
                  sec.usernameOrKey ? `Key / User: ${sec.usernameOrKey}` : "",
                  sec.notes || "",
                ].filter(Boolean)}
              >
                <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-2 flex items-center justify-between gap-2">
                  <code className="text-[12px] text-[#1d1d1f] truncate font-mono">
                    {revealed ? sec.secretValue : "••••••••••••••••••••"}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedIds((prev) => ({
                          ...prev,
                          [sec.id]: !prev[sec.id],
                        }))
                      }
                      className="p-1 text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
                      title={revealed ? "Hide" : "Reveal"}
                    >
                      {revealed ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(sec.id, sec.secretValue)}
                      className="p-1 text-[#0071e3] hover:opacity-80 cursor-pointer"
                      title="Copy"
                    >
                      {copiedId === sec.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(sec)}
                      className="p-1 text-[#6e6e73] hover:text-[#0071e3] cursor-pointer"
                      title="Edit secret"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSecret(sec.id)}
                      className="p-1 text-[#c92a2a] hover:opacity-80 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </AppleCard>
            );
          })}
        </div>
      )}

      <AppleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Secret" : "Add to Secret Vault"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              className={inputClass}
              placeholder="Title (e.g. Production SSH Key)"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  category: e.target.value as VaultSecret["category"],
                }))
              }
            >
              <option value="Auth Credential">Auth Credential</option>
              <option value="Server Key / SSH">Server Key / SSH</option>
              <option value="API Key">API Key</option>
              <option value="Database URL">Database URL</option>
              <option value="Env Variable">Env Variable</option>
              <option value="Certificate">Certificate</option>
            </select>
          </div>
          <input
            className={inputClass}
            placeholder="Username / Env Key (optional)"
            value={form.usernameOrKey}
            onChange={(e) =>
              setForm((f) => ({ ...f, usernameOrKey: e.target.value }))
            }
          />
          <textarea
            rows={3}
            required
            className={`${inputClass} font-mono text-[13px]`}
            placeholder="Secret value / token / key..."
            value={form.secretValue}
            onChange={(e) =>
              setForm((f) => ({ ...f, secretValue: e.target.value }))
            }
          />
          <input
            className={inputClass}
            placeholder="Notes (optional)"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">Save Secret</PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}

// ============================================================================
// 4. RESOURCES TAB (Dynamic Server, Git URL, Main URL, Staging URL, etc.)
// ============================================================================
export function ResourcesTab({ project }: { project: Project }) {
  const {
    projectResources,
    addProjectResource,
    updateProjectResource,
    deleteProjectResource,
  } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    label: "",
    type: "Main URL" as ProjectResource["type"],
    value: "",
    notes: "",
  });

  const pRes = projectResources.filter((r) => r.projectId === project.id);

  const openCreate = () => {
    setEditingId(null);
    setForm({ label: "", type: "Main URL", value: "", notes: "" });
    setModalOpen(true);
  };

  const openEdit = (r: ProjectResource) => {
    setEditingId(r.id);
    setForm({
      label: r.label,
      type: r.type,
      value: r.value,
      notes: r.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.value.trim()) return;
    if (editingId) {
      updateProjectResource(editingId, {
        label: form.label.trim(),
        type: form.type,
        value: form.value.trim(),
        notes: form.notes.trim() || undefined,
      });
    } else {
      addProjectResource({
        projectId: project.id,
        label: form.label.trim(),
        type: form.type,
        value: form.value.trim(),
        notes: form.notes.trim() || undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
    setEditingId(null);
  };

  const typeIcon = (type: ProjectResource["type"]) => {
    if (type === "Server") return <Server className="w-5 h-5" />;
    if (type === "Git URL") return <GitBranch className="w-5 h-5" />;
    return <Globe className="w-5 h-5" />;
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-[#6e6e73]">
          Dynamically add server endpoints, Git URLs, main/production URLs, and staging links.
        </p>
        <PrimaryButton onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Add Resource
        </PrimaryButton>
      </div>

      {pRes.length === 0 ? (
        <EmptyState
          icon={<Server className="w-5 h-5" />}
          title="No resources added yet"
          description="Add server IPs, Git repositories, Main URLs, Staging URLs, or DNS links dynamically."
          action={
            <PrimaryButton onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Add Resource
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pRes.map((r) => {
            const isUrl = /^https?:\/\//i.test(r.value);
            return (
              <AppleCard
                key={r.id}
                title={r.label}
                icon={typeIcon(r.type)}
                badge={<StatusPill label={r.type} tone="blue" />}
                lines={r.notes ? [r.notes] : undefined}
              >
                <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#f5f5f7] px-3 py-2">
                  {isUrl ? (
                    <a
                      href={r.value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[12.5px] text-[#0071e3] hover:underline truncate inline-flex items-center gap-1"
                    >
                      {r.value}
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <code className="text-[12.5px] text-[#1d1d1f] truncate font-mono">
                      {r.value}
                    </code>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="p-1 text-[#6e6e73] hover:text-[#0071e3] cursor-pointer"
                      title="Edit resource"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProjectResource(r.id)}
                      className="p-1 text-[#c92a2a] hover:opacity-80 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </AppleCard>
            );
          })}
        </div>
      )}

      <AppleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Project Resource" : "Add Project Resource"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              className={inputClass}
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  type: e.target.value as ProjectResource["type"],
                }))
              }
            >
              <option value="Server">Server</option>
              <option value="Git URL">Git URL</option>
              <option value="Main URL">Main URL</option>
              <option value="Staging URL">Staging URL</option>
              <option value="Domain / DNS">Domain / DNS</option>
              <option value="Other">Other</option>
            </select>
            <input
              required
              className={inputClass}
              placeholder="Label (e.g. Production VPS)"
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
            />
          </div>
          <input
            required
            className={inputClass}
            placeholder="URL, IP, or Host (e.g. https://github.com/... or 192.168.29.219)"
            value={form.value}
            onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
          />
          <input
            className={inputClass}
            placeholder="Notes (optional)"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">
              {editingId ? "Save Changes" : "Add Resource"}
            </PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}

// ============================================================================
// 5. ACTIVITY TAB (GitHub-style Green Contribution Box Grid + Vertical Timeline)
// ============================================================================
export function ActivityTab({ project }: { project: Project }) {
  const { logs, addLog, updateLog, deleteLog } = useAdminStore();
  const [commitMsg, setCommitMsg] = useState("");
  const [branch, setBranch] = useState("main");
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const pLogs = logs.filter((l) => l.projectId === project.id);

  const handleLogCommit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMsg.trim()) return;
    const shortHash = Math.random().toString(16).slice(2, 9);
    addLog(
      "aathishpirate@gmail.com",
      "Project",
      `[${branch} · ${shortHash}] ${commitMsg.trim()}`,
      project.id
    );
    setCommitMsg("");
  };

  // Build last 16 weeks (112 days) for GitHub-style green-box heatmap
  const heatmapDays = useMemo(() => {
    const counts: Record<string, number> = {};
    pLogs.forEach((l) => {
      counts[l.dateIso] = (counts[l.dateIso] || 0) + 1;
    });

    const days: { iso: string; count: number }[] = [];
    const today = new Date();
    for (let i = 111; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      days.push({ iso, count: counts[iso] || 0 });
    }
    return days;
  }, [pLogs]);

  const boxColor = (count: number) => {
    if (count === 0) return "bg-[#ebedf0]";
    if (count === 1) return "bg-[#9be9a8]";
    if (count === 2) return "bg-[#40c463]";
    if (count === 3) return "bg-[#30a14e]";
    return "bg-[#216e39]";
  };

  return (
    <div className="space-y-6">
      {/* Green Box Activity Graph */}
      <AppleCard
        title="Activity Graph"
        icon={<Activity className="w-5 h-5" />}
        lines={[`${pLogs.length} logged event(s) in the last 16 weeks`]}
      >
        <div className="mt-2 overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-[4px] w-fit">
            {heatmapDays.map((day) => (
              <div
                key={day.iso}
                title={`${day.iso}: ${day.count} event(s)`}
                className={`w-[13px] h-[13px] rounded-[3px] ${boxColor(
                  day.count
                )} transition-colors`}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-[#6e6e73]">
          <span>Less</span>
          <span className="w-3 h-3 rounded-[3px] bg-[#ebedf0]" />
          <span className="w-3 h-3 rounded-[3px] bg-[#9be9a8]" />
          <span className="w-3 h-3 rounded-[3px] bg-[#40c463]" />
          <span className="w-3 h-3 rounded-[3px] bg-[#30a14e]" />
          <span className="w-3 h-3 rounded-[3px] bg-[#216e39]" />
          <span>More</span>
        </div>
      </AppleCard>

      {/* Vertical Timeline & Git Log */}
      <AppleCard
        title="Timeline & Git Log"
        icon={<GitBranch className="w-5 h-5" />}
      >
        <form
          onSubmit={handleLogCommit}
          className="mb-5 flex flex-wrap sm:flex-nowrap items-center gap-2"
        >
          <input
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="main"
            className="w-24 h-9 px-2.5 rounded-[10px] border border-[#d2d2d7] bg-[#f5f5f7] font-mono text-[12px] text-[#1d1d1f] focus:outline-none focus:border-[#0071e3]"
          />
          <input
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            placeholder="Log a git commit or milestone update (e.g. feat: firmware OTA sync)..."
            className="flex-1 h-9 px-3 rounded-[10px] border border-[#d2d2d7] text-[12.5px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0071e3]"
          />
          <PrimaryButton type="submit">
            <Plus className="w-3.5 h-3.5" />
            Log Commit
          </PrimaryButton>
        </form>

        {pLogs.length === 0 ? (
          <p className="text-[13px] text-[#6e6e73]">
            No activity yet. Adding sprints, requirements, secrets, or resources lights up the timeline and green graph automatically.
          </p>
        ) : (
          <div className="relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[#e8e8ed]">
            {pLogs.map((l) => (
              <div key={l.id} className="relative">
                <span className="absolute -left-[20px] top-1 w-3.5 h-3.5 rounded-full bg-[#30a14e] ring-4 ring-white" />
                {editingLogId === l.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      className="flex-1 h-8 px-2.5 rounded-[8px] border border-[#0071e3] text-[13px] text-[#1d1d1f] focus:outline-none"
                    />
                    <PrimaryButton
                      onClick={() => {
                        if (editingText.trim()) updateLog(l.id, { message: editingText.trim() });
                        setEditingLogId(null);
                      }}
                    >
                      Save
                    </PrimaryButton>
                    <SecondaryButton onClick={() => setEditingLogId(null)}>
                      Cancel
                    </SecondaryButton>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13.5px] font-medium text-[#1d1d1f]">
                      {l.message}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <StatusPill label={l.category} tone="neutral" />
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLogId(l.id);
                          setEditingText(l.message);
                        }}
                        className="p-1 text-[#6e6e73] hover:text-[#0071e3] cursor-pointer"
                        title="Edit log"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLog(l.id)}
                        className="p-1 text-[#c92a2a] hover:opacity-80 cursor-pointer"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                <p className="text-[12px] text-[#6e6e73] mt-0.5">
                  {l.actor} · {l.timestamp}
                </p>
              </div>
            ))}
          </div>
        )}
      </AppleCard>
    </div>
  );
}
