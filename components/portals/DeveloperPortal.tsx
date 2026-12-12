"use client";

import React, { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAdminStore } from "@/lib/store";
import type {
  Developer,
  Priority,
  Project,
  ProjectTask,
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
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Code2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GitBranch,
  GitFork,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  MessageSquarePlus,
  Plus,
  Server,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";

type DeveloperNavId = "overview" | "projects" | "tasks" | "profile";
type DevProjectTab = "sprint" | "requirements" | "resources" | "vault" | "activity";

const NAV_ITEMS: { id: DeveloperNavId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "My Projects" },
  { id: "tasks", label: "My Tasks" },
  { id: "profile", label: "Profile & Access" },
];

const TASK_STATUSES: ProjectTask["status"][] = [
  "Todo",
  "In Progress",
  "Review",
  "Done",
];

function statusTone(status: string): "blue" | "green" | "amber" | "red" | "neutral" {
  switch (status) {
    case "Done":
    case "Approved":
    case "Completed":
    case "Active":
      return "green";
    case "In Progress":
    case "Review":
    case "Pending Approval":
      return "blue";
    case "Pending":
    case "Revision Requested":
    case "High":
      return "amber";
    case "Critical":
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

export function DeveloperPortal({
  user,
  developer,
  onSwitchPortal,
}: {
  user: User;
  developer: Developer;
  onSwitchPortal?: () => void;
}) {
  const {
    projects,
    clients,
    tasks,
    developers,
    requirements,
    projectResources,
    secrets,
    logs,
    addTask,
    updateTaskStatus,
    updateDeveloper,
    addLog,
  } = useAdminStore();

  const [activeNav, setActiveNav] = useState<DeveloperNavId>("overview");
  const [signingOut, setSigningOut] = useState(false);

  // Project workspace state
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectTab, setProjectTab] = useState<DevProjectTab>("sprint");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [onlyMyProjectTasks, setOnlyMyProjectTasks] = useState(false);

  // Tasks filter state
  const [taskStatusFilter, setTaskStatusFilter] = useState<"All" | ProjectTask["status"]>("All");
  const [taskProjectFilter, setTaskProjectFilter] = useState<string>("All");

  // Ticket creation modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    projectId: "",
    title: "",
    sprint: "Sprint 1",
    priority: "Medium" as Priority,
    type: "Task" as ProjectTask["type"],
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  // Vault reveal & copy state
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Activity note state
  const [activityNote, setActivityNote] = useState("");

  // Profile edit state
  const [skillsInput, setSkillsInput] = useState(developer.skills.join(", "));
  const [workloadInput, setWorkloadInput] = useState(String(developer.workload));
  const [profileSaved, setProfileSaved] = useState(false);

  const myProjects = useMemo(
    () => projects.filter((p) => p.developerIds.includes(developer.id)),
    [projects, developer.id]
  );

  const myProjectIds = useMemo(
    () => new Set(myProjects.map((p) => p.id)),
    [myProjects]
  );

  const myTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.assigneeId === developer.id || (myProjectIds.has(t.projectId) && t.assigneeId === developer.id)
      ),
    [tasks, developer.id, myProjectIds]
  );

  const openTasks = useMemo(
    () => myTasks.filter((t) => t.status !== "Done"),
    [myTasks]
  );

  const inReviewTasks = useMemo(
    () => myTasks.filter((t) => t.status === "Review"),
    [myTasks]
  );

  const completedTasksCount = useMemo(
    () => myTasks.filter((t) => t.status === "Done").length,
    [myTasks]
  );

  const selectedProject: Project | null = useMemo(
    () => myProjects.find((p) => p.id === selectedProjectId) || null,
    [myProjects, selectedProjectId]
  );

  const initials = useMemo(() => {
    const name = developer.name || user.displayName || user.email || "D";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [developer.name, user.displayName, user.email]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const stamp = new Date().toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
      updateDeveloper(developer.id, { lastLogout: stamp });
      addLog(user.email || developer.email, "Auth", `${developer.name} (Developer) signed out`);
      await signOut(auth);
    } finally {
      setSigningOut(false);
    }
  };

  const openNewTaskModal = (defaultProjectId?: string) => {
    setTaskForm({
      projectId: defaultProjectId || myProjects[0]?.id || "",
      title: "",
      sprint: "Sprint 1",
      priority: "Medium",
      type: "Task",
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    });
    setTaskModalOpen(true);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim() || !taskForm.projectId) return;
    addTask({
      projectId: taskForm.projectId,
      title: taskForm.title.trim(),
      assigneeId: developer.id,
      sprint: taskForm.sprint.trim() || "Sprint 1",
      priority: taskForm.priority,
      status: "Todo",
      dueDate: taskForm.dueDate,
      type: taskForm.type,
    });
    setTaskModalOpen(false);
  };

  const handleCopy = async (id: string, value: string, secretTitle?: string, projectId?: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      if (secretTitle) {
        addLog(
          user.email || developer.email,
          "Vault",
          `Copied secret "${secretTitle}"`,
          projectId
        );
      }
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePostActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !activityNote.trim()) return;
    addLog(
      user.email || developer.email,
      "Project",
      `[${developer.name}] ${activityNote.trim()}`,
      selectedProject.id
    );
    setActivityNote("");
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArr = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const workloadNum = Math.max(0, Math.min(100, Number(workloadInput) || 0));
    updateDeveloper(developer.id, {
      skills: skillsArr,
      workload: workloadNum,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const filteredTasks = useMemo(() => {
    return myTasks.filter((t) => {
      if (taskStatusFilter !== "All" && t.status !== taskStatusFilter) return false;
      if (taskProjectFilter !== "All" && t.projectId !== taskProjectFilter) return false;
      return true;
    });
  }, [myTasks, taskStatusFilter, taskProjectFilter]);

  const recentDevLogs = useMemo(
    () =>
      logs
        .filter((l) => (l.projectId && myProjectIds.has(l.projectId)) || l.actor === developer.email)
        .slice(0, 8),
    [logs, myProjectIds, developer.email]
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
      <TopChrome
        isAuthenticated={true}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />

      <main className="flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-5 pt-5 pb-24 md:py-11">
        <div className="grid grid-cols-1 md:grid-cols-[235px_1fr] gap-6 md:gap-11 items-start">
          {/* Desktop Sidebar (unchanged on md+) */}
          <aside className="hidden md:flex min-w-0 w-full flex-col sticky top-[76px]">
            <div className="flex flex-col items-start">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={developer.name}
                  referrerPolicy="no-referrer"
                  className="w-[74px] h-[74px] rounded-full object-cover border border-[#e8e8ed] shrink-0"
                />
              ) : (
                <div className="w-[74px] h-[74px] rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[20px] font-semibold text-[#1d1d1f] shrink-0">
                  {initials}
                </div>
              )}

              <div className="mt-3.5 min-w-0 w-full">
                <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1d1d1f] truncate">
                  {developer.name}
                </h2>
                <p className="text-[12.5px] text-[#6e6e73] truncate mt-0.5">
                  {user.email}
                </p>
                <p className="text-[12px] text-[#6e6e73] truncate mt-0.5">
                  {developer.role}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#e8e8ed]">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6e6e73] uppercase">
                STRUCUREO OS
              </p>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#1a7f37] uppercase mt-0.5">
                DEVELOPER PORTAL
              </p>
            </div>

            <nav
              aria-label="Developer Portal Navigation"
              className="mt-3 flex flex-col gap-1"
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
                    className={`whitespace-nowrap text-left text-[14.5px] py-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#0071e3] font-semibold"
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
                  className="text-[12.5px] font-medium text-[#0071e3] hover:underline cursor-pointer"
                >
                  Switch to Client Portal →
                </button>
              </div>
            )}
          </aside>

          {/* Main Content */}
          <section className="min-w-0 space-y-6">
            {onSwitchPortal && (
              <div className="md:hidden flex items-center justify-between gap-2 rounded-[12px] bg-[#f5f5f7] px-3.5 py-2 text-[12px]">
                <span className="font-medium text-[#6e6e73]">Developer Portal</span>
                <button
                  type="button"
                  onClick={onSwitchPortal}
                  className="font-semibold text-[#0071e3] cursor-pointer"
                >
                  Switch to Client →
                </button>
              </div>
            )}
            {/* OVERVIEW */}
            {activeNav === "overview" && (
              <>
                <SectionHeader
                  title={`Welcome back, ${developer.name.split(" ")[0]}`}
                  subtitle={`${developer.role} · Track your assigned projects, sprint tickets, technical specs, and environment resources.`}
                  action={
                    myProjects.length > 0 ? (
                      <PrimaryButton onClick={() => openNewTaskModal()}>
                        <Plus className="w-4 h-4" />
                        New Ticket
                      </PrimaryButton>
                    ) : undefined
                  }
                />

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <AppleCard
                    title="Assigned Projects"
                    icon={<FolderKanban className="w-5 h-5" />}
                    onClick={() => setActiveNav("projects")}
                  >
                    <p className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {myProjects.length}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {myProjects.filter((p) => p.status === "Active").length} active
                    </p>
                  </AppleCard>

                  <AppleCard
                    title="Open Tickets"
                    icon={<ListChecks className="w-5 h-5" />}
                    onClick={() => setActiveNav("tasks")}
                  >
                    <p className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {openTasks.length}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      {myTasks.filter((t) => t.status === "In Progress").length} in progress
                    </p>
                  </AppleCard>

                  <AppleCard
                    title="In Review"
                    icon={<ClipboardList className="w-5 h-5" />}
                  >
                    <p className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {inReviewTasks.length}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">Awaiting QA / admin</p>
                  </AppleCard>

                  <AppleCard
                    title="Completed"
                    icon={<CheckCircle2 className="w-5 h-5" />}
                  >
                    <p className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                      {completedTasksCount + developer.completedTasks}
                    </p>
                    <p className="text-[12px] text-[#6e6e73] mt-0.5">
                      Workload {developer.workload}%
                    </p>
                  </AppleCard>
                </div>

                {/* Active Tasks Quick Queue */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#1d1d1f]">
                      Active Tasks Queue
                    </h2>
                    {myTasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveNav("tasks")}
                        className="text-[13px] font-medium text-[#0071e3] hover:underline cursor-pointer"
                      >
                        View all ({myTasks.length})
                      </button>
                    )}
                  </div>

                  {openTasks.length === 0 ? (
                    <EmptyState
                      icon={<CheckCircle2 className="w-5 h-5" />}
                      title="All caught up"
                      description="You have no open tickets assigned right now. Check your projects or create a new ticket when starting work."
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {openTasks.slice(0, 6).map((t) => {
                        const proj = projects.find((p) => p.id === t.projectId);
                        return (
                          <AppleCard
                            key={t.id}
                            title={t.title}
                            badge={
                              <div className="flex flex-wrap gap-1.5">
                                <StatusPill label={t.status} tone={statusTone(t.status)} />
                                <StatusPill label={t.priority} tone={statusTone(t.priority)} />
                                <StatusPill label={t.type} tone="neutral" />
                              </div>
                            }
                            lines={[
                              `${proj?.name || "Project"} · ${t.sprint}`,
                              `Due ${t.dueDate}`,
                            ]}
                          >
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0f0f5]">
                              <span className="text-[12px] text-[#6e6e73]">Status</span>
                              <select
                                value={t.status}
                                onChange={(e) =>
                                  updateTaskStatus(
                                    t.id,
                                    e.target.value as ProjectTask["status"]
                                  )
                                }
                                className="rounded-[8px] border border-[#d2d2d7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1d1d1f] focus:outline-none focus:border-[#0071e3]"
                              >
                                {TASK_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </AppleCard>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Activity */}
                {recentDevLogs.length > 0 && (
                  <AppleCard
                    title="Recent Project Activity"
                    icon={<Activity className="w-5 h-5" />}
                  >
                    <div className="divide-y divide-[#f0f0f5]">
                      {recentDevLogs.map((log) => (
                        <div
                          key={log.id}
                          className="py-2.5 flex items-start justify-between gap-3 text-[13px]"
                        >
                          <div className="min-w-0">
                            <p className="text-[#1d1d1f]">{log.message}</p>
                            <p className="text-[11.5px] text-[#6e6e73] mt-0.5">
                              {log.actor} · {log.category}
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
              </>
            )}

            {/* MY PROJECTS LIST */}
            {activeNav === "projects" && !selectedProject && (
              <>
                <SectionHeader
                  title="My Projects"
                  subtitle="Projects assigned to you. Open any workspace to access sprints, requirements, staging links, and credentials."
                />

                {myProjects.length === 0 ? (
                  <EmptyState
                    icon={<FolderKanban className="w-5 h-5" />}
                    title="No projects assigned yet"
                    description="Once an administrator assigns you to a client project, it will appear here with all tasks and technical specs."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {myProjects.map((project) => {
                      const client = clients.find((c) => c.id === project.clientId);
                      const pTasks = tasks.filter((t) => t.projectId === project.id);
                      const pOpen = pTasks.filter((t) => t.status !== "Done").length;
                      return (
                        <AppleCard
                          key={project.id}
                          title={project.name}
                          icon={<FolderKanban className="w-5 h-5" />}
                          badge={
                            <div className="flex flex-wrap gap-1.5">
                              <StatusPill
                                label={project.status}
                                tone={statusTone(project.status)}
                              />
                              <StatusPill
                                label={project.priority}
                                tone={statusTone(project.priority)}
                              />
                            </div>
                          }
                          lines={[
                            client ? `${client.company} (${client.name})` : "Strucureo Project",
                            project.description || "No description provided.",
                            `${pOpen} open tickets · Deadline ${project.deadline}`,
                          ]}
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setProjectTab("sprint");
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
                    Back to My Projects
                  </button>

                  <SectionHeader
                    title={selectedProject.name}
                    subtitle={`${selectedProject.timeline} · Deadline ${selectedProject.deadline} · ${selectedProject.progress}% complete`}
                    action={
                      <PrimaryButton onClick={() => openNewTaskModal(selectedProject.id)}>
                        <Plus className="w-4 h-4" />
                        Add Ticket
                      </PrimaryButton>
                    }
                  />

                  <SegmentedTabs<DevProjectTab>
                    active={projectTab}
                    onChange={setProjectTab}
                    tabs={[
                      { id: "sprint", label: "Sprint & Tasks" },
                      { id: "requirements", label: "Documents" },
                      { id: "resources", label: "Resources" },
                      { id: "vault", label: "Secret Vault" },
                      { id: "activity", label: "Activity" },
                    ]}
                  />
                </div>

                {/* Sprint & Tasks Tab */}
                {projectTab === "sprint" && (() => {
                  const allProjTasks = tasks.filter(
                    (t) => t.projectId === selectedProject.id
                  );
                  const visibleTasks = onlyMyProjectTasks
                    ? allProjTasks.filter((t) => t.assigneeId === developer.id)
                    : allProjTasks;
                  const sprints = Array.from(new Set(allProjTasks.map((t) => t.sprint)));

                  return (
                    <div className="space-y-5">
                      <AppleCard
                        title="Sprint Timeline"
                        icon={<CalendarDays className="w-5 h-5" />}
                        lines={[`${selectedProject.timeline} · Maintenance: ${selectedProject.maintenanceSchedule || "Standard"}`]}
                      >
                        <div className="space-y-3 mt-1">
                          <div className="flex justify-between text-[12px]">
                            <span className="text-[#6e6e73]">Overall Progress</span>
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
                                const spTasks = allProjTasks.filter((t) => t.sprint === sp);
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
                                      {done}/{spTasks.length} done
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </AppleCard>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-[16px] font-semibold text-[#1d1d1f]">
                          Tickets ({visibleTasks.length})
                        </h3>
                        <label className="inline-flex items-center gap-2 text-[13px] text-[#6e6e73] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={onlyMyProjectTasks}
                            onChange={(e) => setOnlyMyProjectTasks(e.target.checked)}
                            className="rounded border-[#d2d2d7]"
                          />
                          Only assigned to me
                        </label>
                      </div>

                      {visibleTasks.length === 0 ? (
                        <EmptyState
                          icon={<ListChecks className="w-5 h-5" />}
                          title="No tickets found"
                          description="Create a task, bug report, or maintenance ticket for this project."
                          action={
                            <PrimaryButton
                              onClick={() => openNewTaskModal(selectedProject.id)}
                            >
                              <Plus className="w-4 h-4" />
                              Add Ticket
                            </PrimaryButton>
                          }
                        />
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {visibleTasks.map((t) => {
                            const assignee = developers.find((d) => d.id === t.assigneeId);
                            return (
                              <AppleCard
                                key={t.id}
                                title={t.title}
                                badge={
                                  <div className="flex flex-wrap gap-1.5">
                                    <StatusPill label={t.status} tone={statusTone(t.status)} />
                                    <StatusPill
                                      label={t.priority}
                                      tone={statusTone(t.priority)}
                                    />
                                    <StatusPill label={t.type} tone="neutral" />
                                  </div>
                                }
                                lines={[
                                  `Assignee: ${assignee?.name || "Unassigned"} · ${t.sprint}`,
                                  `Due ${t.dueDate}`,
                                ]}
                              >
                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0f0f5]">
                                  <span className="text-[12px] text-[#6e6e73]">
                                    Update Status
                                  </span>
                                  <select
                                    value={t.status}
                                    onChange={(e) =>
                                      updateTaskStatus(
                                        t.id,
                                        e.target.value as ProjectTask["status"]
                                      )
                                    }
                                    className="rounded-[8px] border border-[#d2d2d7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1d1d1f] focus:outline-none focus:border-[#0071e3]"
                                  >
                                    {TASK_STATUSES.map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </AppleCard>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Documents Tab */}
                {projectTab === "requirements" && (() => {
                  const pReqs = requirements.filter(
                    (r) => r.projectId === selectedProject.id
                  );
                  const projClient = clients.find(
                    (c) => c.id === selectedProject.clientId
                  );
                  if (pReqs.length === 0) {
                    return (
                      <EmptyState
                        icon={<FileText className="w-5 h-5" />}
                        title="No documents published yet"
                        description="Approved specs, architecture flows, and project documents will appear here."
                      />
                    );
                  }
                  const activeReq =
                    pReqs.find((r) => r.id === selectedDocId) || pReqs[0];
                  return (
                    <div className="space-y-4">
                      {pReqs.length > 1 && (
                        <div className="sticky top-[56px] sm:top-[62px] z-20 bg-white/95 backdrop-blur-md rounded-[14px] border border-[#e8e8ed] p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
                          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                            {pReqs.map((doc) => {
                              const isActive = doc.id === activeReq.id;
                              return (
                                <button
                                  key={doc.id}
                                  type="button"
                                  onClick={() => setSelectedDocId(doc.id)}
                                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12.5px] transition-all cursor-pointer ${
                                    isActive
                                      ? "bg-[#f0f7ff] text-[#0071e3] font-semibold border border-[#0071e3]/20"
                                      : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                                  }`}
                                >
                                  <FileText className="w-3.5 h-3.5 shrink-0" />
                                  <span className="max-w-[180px] truncate">{doc.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <AppleCard
                        key={activeReq.id}
                        title={activeReq.title}
                        icon={
                          activeReq.blockType === "flow" ? (
                            <GitFork className="w-5 h-5" />
                          ) : activeReq.blockType === "code" ? (
                            <Code2 className="w-5 h-5" />
                          ) : activeReq.blockType === "image" ? (
                            <ImageIcon className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )
                        }
                        badge={
                          <div className="flex flex-wrap gap-1.5">
                            <StatusPill
                              label={activeReq.status}
                              tone={statusTone(activeReq.status)}
                            />
                            <StatusPill label={activeReq.version} tone="neutral" />
                            <StatusPill label={activeReq.source} tone="neutral" />
                          </div>
                        }
                      >
                        {activeReq.blockType === "code" ? (
                          <pre className="rounded-[12px] bg-[#1d1d1f] text-[#f5f5f7] p-4 text-[12.5px] overflow-x-auto font-mono">
                            <code>{activeReq.content}</code>
                          </pre>
                        ) : activeReq.blockType === "image" ? (
                          <img
                            src={activeReq.content}
                            alt={activeReq.title}
                            className="max-h-[480px] rounded-[12px] border border-[#e8e8ed] object-contain"
                          />
                        ) : activeReq.blockType === "flow" ? (
                          <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[#f5f5f7] p-3.5 text-[12.5px]">
                            {activeReq.content
                              .split(/\s*(?:-->|->|=>|→)\s*/)
                              .filter(Boolean)
                              .map((step, idx, arr) => (
                                <React.Fragment key={idx}>
                                  <span className="px-3 py-1 rounded-lg bg-white border border-[#e8e8ed] font-medium text-[#1d1d1f]">
                                    {step}
                                  </span>
                                  {idx < arr.length - 1 && (
                                    <span className="text-[#0071e3] font-semibold">→</span>
                                  )}
                                </React.Fragment>
                              ))}
                          </div>
                        ) : (
                          <div className="mt-1">
                            <CompiledDocument
                              title={activeReq.title}
                              content={activeReq.content}
                              projectName={selectedProject.name}
                              clientCompany={projClient?.company || "Strucureo"}
                              version={activeReq.version}
                              updatedAt={activeReq.updatedAt}
                            />
                          </div>
                        )}
                        <p className="mt-2.5 text-[11.5px] text-[#6e6e73]">
                          Updated {activeReq.updatedAt}
                        </p>
                      </AppleCard>
                    </div>
                  );
                })()}

                {/* Resources Tab */}
                {projectTab === "resources" && (() => {
                  const pRes = projectResources.filter(
                    (r) => r.projectId === selectedProject.id
                  );
                  if (pRes.length === 0) {
                    return (
                      <EmptyState
                        icon={<Globe className="w-5 h-5" />}
                        title="No project resources listed"
                        description="Git repositories, staging URLs, servers, and DNS records added to this project will appear here."
                      />
                    );
                  }
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {pRes.map((res) => {
                        const isUrl = /^https?:\/\//i.test(res.value);
                        return (
                          <AppleCard
                            key={res.id}
                            title={res.label}
                            icon={
                              res.type === "Git URL" ? (
                                <GitBranch className="w-5 h-5" />
                              ) : res.type === "Server" ? (
                                <Server className="w-5 h-5" />
                              ) : (
                                <Globe className="w-5 h-5" />
                              )
                            }
                            badge={<StatusPill label={res.type} tone="blue" />}
                            lines={[res.value, ...(res.notes ? [res.notes] : [])]}
                          >
                            <div className="flex items-center gap-2 pt-2">
                              <SecondaryButton
                                onClick={() => handleCopy(res.id, res.value)}
                              >
                                {copiedId === res.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-[#1a7f37]" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Copy
                                  </>
                                )}
                              </SecondaryButton>
                              {isUrl && (
                                <a
                                  href={res.value}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0071e3] hover:underline px-2"
                                >
                                  Open
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </AppleCard>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Secret Vault Tab */}
                {projectTab === "vault" && (() => {
                  const pSecrets = secrets.filter(
                    (s) => s.projectId === selectedProject.id
                  );
                  if (pSecrets.length === 0) {
                    return (
                      <EmptyState
                        icon={<KeyRound className="w-5 h-5" />}
                        title="No vault credentials stored"
                        description="Environment variables, API keys, and SSH credentials shared for this project will appear here."
                      />
                    );
                  }
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {pSecrets.map((sec) => {
                        const revealed = Boolean(revealedIds[sec.id]);
                        return (
                          <AppleCard
                            key={sec.id}
                            title={sec.title}
                            icon={<KeyRound className="w-5 h-5" />}
                            badge={<StatusPill label={sec.category} tone="neutral" />}
                            lines={[
                              `Key / User: ${sec.usernameOrKey}`,
                              ...(sec.notes ? [sec.notes] : []),
                            ]}
                          >
                            <div className="space-y-2.5">
                              <div className="rounded-[10px] bg-[#f5f5f7] px-3 py-2 font-mono text-[12px] text-[#1d1d1f] break-all">
                                {revealed ? sec.secretValue : "••••••••••••••••••••"}
                              </div>
                              <div className="flex items-center gap-2">
                                <SecondaryButton
                                  onClick={() =>
                                    setRevealedIds((prev) => ({
                                      ...prev,
                                      [sec.id]: !prev[sec.id],
                                    }))
                                  }
                                >
                                  {revealed ? (
                                    <>
                                      <EyeOff className="w-3.5 h-3.5" />
                                      Hide
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3.5 h-3.5" />
                                      Reveal
                                    </>
                                  )}
                                </SecondaryButton>
                                <SecondaryButton
                                  onClick={() =>
                                    handleCopy(
                                      sec.id,
                                      sec.secretValue,
                                      sec.title,
                                      selectedProject.id
                                    )
                                  }
                                >
                                  {copiedId === sec.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-[#1a7f37]" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Copy
                                    </>
                                  )}
                                </SecondaryButton>
                              </div>
                            </div>
                          </AppleCard>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Activity Tab */}
                {projectTab === "activity" && (() => {
                  const pLogs = logs.filter(
                    (l) => l.projectId === selectedProject.id
                  );
                  return (
                    <div className="space-y-4">
                      <form
                        onSubmit={handlePostActivity}
                        className="bg-white rounded-[16px] border border-[#e8e8ed] p-4 flex flex-col sm:flex-row gap-3"
                      >
                        <input
                          type="text"
                          value={activityNote}
                          onChange={(e) => setActivityNote(e.target.value)}
                          placeholder="Post an engineering update, deployment note, or blocker..."
                          className={inputClass}
                        />
                        <PrimaryButton type="submit" disabled={!activityNote.trim()}>
                          <MessageSquarePlus className="w-4 h-4" />
                          Post Update
                        </PrimaryButton>
                      </form>

                      {pLogs.length === 0 ? (
                        <EmptyState
                          icon={<Activity className="w-5 h-5" />}
                          title="No activity recorded yet"
                          description="Post a progress note above to keep the team and admin updated."
                        />
                      ) : (
                        <AppleCard title="Project Timeline" icon={<Activity className="w-5 h-5" />}>
                          <div className="divide-y divide-[#f0f0f5]">
                            {pLogs.map((log) => (
                              <div
                                key={log.id}
                                className="py-2.5 flex items-start justify-between gap-3 text-[13px]"
                              >
                                <div className="min-w-0">
                                  <p className="text-[#1d1d1f]">{log.message}</p>
                                  <p className="text-[11.5px] text-[#6e6e73] mt-0.5">
                                    {log.actor} · {log.category}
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

            {/* MY TASKS VIEW */}
            {activeNav === "tasks" && (
              <>
                <SectionHeader
                  title="My Tasks"
                  subtitle="All sprint tasks, bug fixes, and maintenance tickets assigned to you across projects."
                  action={
                    myProjects.length > 0 ? (
                      <PrimaryButton onClick={() => openNewTaskModal()}>
                        <Plus className="w-4 h-4" />
                        New Ticket
                      </PrimaryButton>
                    ) : undefined
                  }
                />

                <div className="flex flex-wrap items-center gap-3">
                  <SegmentedTabs<"All" | ProjectTask["status"]>
                    active={taskStatusFilter}
                    onChange={setTaskStatusFilter}
                    tabs={[
                      { id: "All", label: `All (${myTasks.length})` },
                      { id: "Todo", label: "Todo" },
                      { id: "In Progress", label: "In Progress" },
                      { id: "Review", label: "Review" },
                      { id: "Done", label: "Done" },
                    ]}
                  />

                  {myProjects.length > 1 && (
                    <select
                      value={taskProjectFilter}
                      onChange={(e) => setTaskProjectFilter(e.target.value)}
                      className="rounded-[10px] border border-[#d2d2d7] bg-white px-3 py-1.5 text-[13px] text-[#1d1d1f] focus:outline-none focus:border-[#0071e3]"
                    >
                      <option value="All">All Projects</option>
                      {myProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {filteredTasks.length === 0 ? (
                  <EmptyState
                    icon={<ListChecks className="w-5 h-5" />}
                    title="No matching tasks"
                    description="Adjust your filters or create a new ticket for one of your assigned projects."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredTasks.map((t) => {
                      const proj = projects.find((p) => p.id === t.projectId);
                      return (
                        <AppleCard
                          key={t.id}
                          title={t.title}
                          badge={
                            <div className="flex flex-wrap gap-1.5">
                              <StatusPill label={t.status} tone={statusTone(t.status)} />
                              <StatusPill
                                label={t.priority}
                                tone={statusTone(t.priority)}
                              />
                              <StatusPill label={t.type} tone="neutral" />
                            </div>
                          }
                          lines={[
                            `${proj?.name || "Project"} · ${t.sprint}`,
                            `Due ${t.dueDate}`,
                          ]}
                        >
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f0f0f5]">
                            <span className="text-[12px] text-[#6e6e73]">Status</span>
                            <select
                              value={t.status}
                              onChange={(e) =>
                                updateTaskStatus(
                                  t.id,
                                  e.target.value as ProjectTask["status"]
                                )
                              }
                              className="rounded-[8px] border border-[#d2d2d7] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1d1d1f] focus:outline-none focus:border-[#0071e3]"
                            >
                              {TASK_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </AppleCard>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* PROFILE & ACCESS */}
            {activeNav === "profile" && (
              <>
                <SectionHeader
                  title="Profile & Access"
                  subtitle="Your Strucureo Developer account, permissions, skills, and current workload capacity."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AppleCard
                    title="Account Details"
                    icon={<UserCircle2 className="w-5 h-5" />}
                    badge={<StatusPill label={developer.status} tone="green" />}
                    lines={[
                      `Name: ${developer.name}`,
                      `Email: ${developer.email}`,
                      `Role: ${developer.role}`,
                      `Signed in via: ${getProviderLabel(user)}`,
                    ]}
                  />

                  <AppleCard
                    title="Session & Permissions"
                    icon={<ShieldCheck className="w-5 h-5" />}
                    lines={[
                      `Last login: ${developer.lastLogin}`,
                      `Last logout: ${developer.lastLogout}`,
                      `Commits this month: ${developer.commitsThisMonth}`,
                    ]}
                  >
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {developer.permissions.map((perm) => (
                        <StatusPill key={perm} label={perm} tone="blue" />
                      ))}
                    </div>
                  </AppleCard>
                </div>

                <AppleCard title="Update Skills & Workload Capacity">
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                        Skills (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={skillsInput}
                        onChange={(e) => setSkillsInput(e.target.value)}
                        className={inputClass}
                        placeholder="Next.js, TypeScript, Firebase, Cloud"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                        Current Workload Capacity ({workloadInput}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={workloadInput}
                        onChange={(e) => setWorkloadInput(e.target.value)}
                        className="w-full accent-[#0071e3]"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <PrimaryButton type="submit">Save Changes</PrimaryButton>
                      {profileSaved && (
                        <span className="text-[13px] text-[#1a7f37] font-medium">
                          Saved
                        </span>
                      )}
                    </div>
                  </form>
                </AppleCard>
              </>
            )}
          </section>
        </div>
      </main>

      {/* Mobile iOS-style Bottom Tab Bar */}
      <nav
        aria-label="Mobile Developer Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/92 backdrop-blur-xl border-t border-[#e8e8ed] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-[62px] px-1">
          {(
            [
              { id: "overview", label: "Overview", icon: LayoutDashboard },
              { id: "projects", label: "Projects", icon: FolderKanban },
              { id: "tasks", label: "Tasks", icon: ListChecks },
              { id: "profile", label: "Profile", icon: UserCircle2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeNav === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveNav(tab.id);
                  if (tab.id !== "projects") setSelectedProjectId(null);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? "text-[#0071e3]" : "text-[#6e6e73]"
                }`}
              >
                <Icon className="w-[20px] h-[20px]" />
                <span className="text-[10.5px] font-medium leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="hidden md:block">
        <FooterChrome />
      </div>

      {/* New Ticket Modal */}
      <AppleModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="New Engineering Ticket"
        subtitle="Create a task, bug fix, or maintenance ticket assigned to you."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Project
            </label>
            <select
              value={taskForm.projectId}
              onChange={(e) =>
                setTaskForm((f) => ({ ...f, projectId: e.target.value }))
              }
              required
              className={inputClass}
            >
              {myProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
              Ticket Title
            </label>
            <input
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Implement OAuth callback handler"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Type
              </label>
              <select
                value={taskForm.type}
                onChange={(e) =>
                  setTaskForm((f) => ({
                    ...f,
                    type: e.target.value as ProjectTask["type"],
                  }))
                }
                className={inputClass}
              >
                <option value="Task">Task</option>
                <option value="Bug">Bug</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Change Request">Change Request</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Priority
              </label>
              <select
                value={taskForm.priority}
                onChange={(e) =>
                  setTaskForm((f) => ({
                    ...f,
                    priority: e.target.value as Priority,
                  }))
                }
                className={inputClass}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Sprint
              </label>
              <input
                type="text"
                value={taskForm.sprint}
                onChange={(e) =>
                  setTaskForm((f) => ({ ...f, sprint: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#6e6e73] mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) =>
                  setTaskForm((f) => ({ ...f, dueDate: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setTaskModalOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit">Create Ticket</PrimaryButton>
          </div>
        </form>
      </AppleModal>
    </div>
  );
}
