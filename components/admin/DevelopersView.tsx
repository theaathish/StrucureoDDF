"use client";

import React, { useState } from "react";
import { useAdminStore } from "@/lib/store";
import type { Developer } from "@/lib/types";
import {
  AppleCard,
  AppleModal,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  StatusPill,
  inputClass,
} from "./ApplePrimitives";
import { Users, Plus, Power, Pencil, Trash2 } from "lucide-react";

export function DevelopersView() {
  const {
    developers,
    projects,
    tasks,
    addDeveloper,
    updateDeveloper,
    toggleDeveloperStatus,
    deleteDeveloper,
  } = useAdminStore();

  const [selected, setSelected] = useState<Developer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "Full-Stack Engineer",
    skills: "Next.js, TypeScript, Firebase",
    workload: "25",
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: "",
      email: "",
      role: "Full-Stack Engineer",
      skills: "Next.js, TypeScript, Firebase",
      workload: "25",
    });
    setModalOpen(true);
  };

  const openEdit = (d: Developer) => {
    setEditingId(d.id);
    setForm({
      name: d.name,
      email: d.email,
      role: d.role,
      skills: d.skills.join(", "),
      workload: String(d.workload),
    });
    setSelected(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const skillsArr = form.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const workloadNum = Math.max(0, Math.min(100, Number(form.workload) || 0));

    if (editingId) {
      updateDeveloper(editingId, {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role.trim(),
        skills: skillsArr,
        workload: workloadNum,
      });
    } else {
      addDeveloper({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role.trim(),
        skills: skillsArr,
        status: "Active",
        workload: workloadNum,
        completedTasks: 0,
        commitsThisMonth: 0,
        lastLogin: "Invited (Pending)",
        lastLogout: "—",
        permissions: ["Code Write", "Ticket Manage"],
      });
    }
    setModalOpen(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Team & Developers"
        subtitle="Manage developer profiles, project/ticket assignments, workload capacity, skills, Git output, login/logout records, and permissions."
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Invite Developer
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {developers.map((d) => {
          const devProjects = projects.filter((p) =>
            p.developerIds.includes(d.id)
          );
          const devTasks = tasks.filter((t) => t.assigneeId === d.id);
          return (
            <AppleCard
              key={d.id}
              title={d.name}
              icon={<Users className="w-5 h-5" />}
              onClick={() => setSelected(d)}
              badge={
                <div className="flex gap-1.5">
                  <StatusPill
                    label={d.status}
                    tone={d.status === "Active" ? "green" : "neutral"}
                  />
                  <StatusPill label={d.role} tone="blue" />
                </div>
              }
              lines={[
                d.email,
                `${devProjects.length} projects · ${devTasks.length} tickets · ${d.commitsThisMonth} commits/mo`,
              ]}
            >
              <div className="space-y-1">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#6e6e73]">Workload</span>
                  <span className="font-medium text-[#1d1d1f]">{d.workload}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#f5f5f7] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0071e3]"
                    style={{ width: `${d.workload}%` }}
                  />
                </div>
              </div>
            </AppleCard>
          );
        })}
      </div>

      {/* Developer Detail Modal */}
      <AppleModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        wide
        title={selected?.name || ""}
        subtitle={selected ? `${selected.role} · ${selected.email}` : ""}
      >
        {selected && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between rounded-[12px] bg-[#f5f5f7] px-4 py-3">
              <div>
                <p className="font-medium text-[#1d1d1f]">
                  Last Login: {selected.lastLogin}
                </p>
                <p className="text-[#6e6e73]">
                  Last Logout: {selected.lastLogout}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <SecondaryButton onClick={() => openEdit(selected)}>
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </SecondaryButton>
                <SecondaryButton
                  onClick={() => {
                    toggleDeveloperStatus(selected.id);
                    setSelected({
                      ...selected,
                      status: selected.status === "Active" ? "Inactive" : "Active",
                    });
                  }}
                >
                  <Power className="w-3.5 h-3.5" />
                  {selected.status === "Active" ? "Set Inactive" : "Activate"}
                </SecondaryButton>
                <SecondaryButton
                  onClick={() => {
                    deleteDeveloper(selected.id);
                    setSelected(null);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#c92a2a]" />
                  Delete
                </SecondaryButton>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-[12px] border border-[#e8e8ed] p-3.5">
                <p className="font-semibold text-[#1d1d1f]">Skills & Expertise</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selected.skills.map((sk) => (
                    <StatusPill key={sk} label={sk} tone="neutral" />
                  ))}
                </div>
              </div>
              <div className="rounded-[12px] border border-[#e8e8ed] p-3.5">
                <p className="font-semibold text-[#1d1d1f]">Access Permissions</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {selected.permissions.map((perm) => (
                    <StatusPill key={perm} label={perm} tone="blue" />
                  ))}
                </div>
              </div>
              <div className="rounded-[12px] border border-[#e8e8ed] p-3.5">
                <p className="font-semibold text-[#1d1d1f]">Performance Summary</p>
                <p className="text-[#6e6e73] mt-1.5">
                  Completed Tasks: <strong>{selected.completedTasks}</strong>
                </p>
                <p className="text-[#6e6e73]">
                  Commits This Month: <strong>{selected.commitsThisMonth}</strong>
                </p>
                <p className="text-[#6e6e73]">
                  Current Workload: <strong>{selected.workload}%</strong>
                </p>
              </div>
              <div className="rounded-[12px] border border-[#e8e8ed] p-3.5">
                <p className="font-semibold text-[#1d1d1f]">Assigned Projects</p>
                <ul className="mt-1.5 space-y-1 text-[#6e6e73]">
                  {projects
                    .filter((p) => p.developerIds.includes(selected.id))
                    .map((p) => (
                      <li key={p.id}>{p.name}</li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </AppleModal>

      <AppleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Developer" : "Invite Developer"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Full Name
            </label>
            <input
              required
              className={inputClass}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Google Email
            </label>
            <input
              type="email"
              required
              className={inputClass}
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Role
              </label>
              <input
                className={inputClass}
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Workload (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                className={inputClass}
                value={form.workload}
                onChange={(e) => setForm((f) => ({ ...f, workload: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Skills (comma separated)
            </label>
            <input
              className={inputClass}
              value={form.skills}
              onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit">
              {editingId ? "Save Changes" : "Send Invite"}
            </PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}
