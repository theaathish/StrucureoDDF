"use client";

import React, { useMemo, useState } from "react";
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { TopChrome, FooterChrome } from "./TopChrome";
import {
  Mail,
  KeyRound,
  ShieldCheck,
  LifeBuoy,
  Users,
  LogIn,
  Fingerprint,
  BadgeCheck,
  User as UserIcon,
  Globe,
  Clock,
  FolderKanban,
  Server,
  CreditCard,
  Receipt,
  Laptop,
  Lock,
  Eye,
  Database,
  Copy,
  Check,
  X,
} from "lucide-react";

type SectionId =
  | "personal"
  | "security"
  | "workspace"
  | "billing"
  | "team"
  | "devices"
  | "privacy";

interface CardItem {
  id: string;
  title: string;
  lines: string[];
  icon: React.ReactNode;
  detailTitle?: string;
  detailDescription: string;
  detailRows?: { label: string; value: string; copyable?: boolean }[];
}

interface SectionConfig {
  id: SectionId;
  label: string;
  heading: string;
  description: string;
  cards: CardItem[];
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "Unavailable";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "Unavailable";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AccountPortal({ user }: { user: User }) {
  const [activeSection, setActiveSection] = useState<SectionId>("security");
  const [signingOut, setSigningOut] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CardItem | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const initials = useMemo(() => {
    const name = user.displayName || user.email || "S";
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [user.displayName, user.email]);

  const browserInfo = useMemo(() => {
    if (typeof navigator === "undefined") return "Web Browser";
    const ua = navigator.userAgent;
    if (ua.includes("Chrome") && !ua.includes("Edg")) return "Google Chrome";
    if (ua.includes("Safari") && !ua.includes("Chrome")) return "Safari";
    if (ua.includes("Firefox")) return "Firefox";
    if (ua.includes("Edg")) return "Microsoft Edge";
    return "Web Browser";
  }, []);

  const platformInfo = useMemo(() => {
    if (typeof navigator === "undefined") return "Current Device";
    const ua = navigator.userAgent;
    if (ua.includes("Mac OS X")) return "macOS";
    if (ua.includes("Windows")) return "Windows";
    if (ua.includes("Linux")) return "Linux";
    if (ua.includes("iPhone") || ua.includes("iPad")) return "iOS";
    if (ua.includes("Android")) return "Android";
    return "Desktop";
  }, []);

  const sections: SectionConfig[] = useMemo(
    () => [
      {
        id: "personal",
        label: "Personal Information",
        heading: "Personal Information",
        description:
          "Manage your personal details synced from your Google account across Strucureo services.",
        cards: [
          {
            id: "name",
            title: "Name",
            lines: [user.displayName || "Strucureo Member"],
            icon: <UserIcon className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your display name is synchronized automatically from your Google profile when you sign in.",
            detailRows: [
              { label: "Display Name", value: user.displayName || "Not set" },
              { label: "Source", value: "Google Account" },
            ],
          },
          {
            id: "primary-email",
            title: "Primary Email",
            lines: [
              user.email || "No email",
              user.emailVerified ? "Verified" : "Unverified",
            ],
            icon: <Mail className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "This email address is used as your unique Strucureo Account identity.",
            detailRows: [
              { label: "Email", value: user.email || "Not set", copyable: true },
              {
                label: "Verification",
                value: user.emailVerified ? "Verified by Google" : "Pending",
              },
            ],
          },
          {
            id: "country-region",
            title: "Country / Region",
            lines: ["India", "Asia/Kolkata (IST)"],
            icon: <Globe className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Regional settings apply to dates, billing currency, and workspace timestamps.",
            detailRows: [
              { label: "Region", value: "India" },
              { label: "Time Zone", value: "IST (UTC+05:30)" },
            ],
          },
          {
            id: "member-since",
            title: "Member Since",
            lines: [formatDate(user.metadata.creationTime)],
            icon: <Clock className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Date your Strucureo Account was first provisioned in Firebase Authentication.",
            detailRows: [
              {
                label: "Created",
                value: formatDateTime(user.metadata.creationTime),
              },
              {
                label: "Last Sign-In",
                value: formatDateTime(user.metadata.lastSignInTime),
              },
            ],
          },
        ],
      },
      {
        id: "security",
        label: "Sign-In & Security",
        heading: "Sign-In & Security",
        description:
          "Manage settings related to signing in to your account, account security and how to recover your data when you are having trouble signing in.",
        cards: [
          {
            id: "email-phone",
            title: "Email & Identity",
            lines: [
              user.email || "No email linked",
              user.emailVerified
                ? "Verified via Google OAuth"
                : "Verification pending",
            ],
            icon: <Mail className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your verified Google email serves as your primary Strucureo Account sign-in credential.",
            detailRows: [
              {
                label: "Primary Email",
                value: user.email || "Not available",
                copyable: true,
              },
              {
                label: "Status",
                value: user.emailVerified ? "Verified" : "Unverified",
              },
              { label: "Provider", value: "google.com" },
            ],
          },
          {
            id: "password-policy",
            title: "Sign-In Method",
            lines: [
              "Google Sign-In Only",
              `Last sign-in ${formatDate(user.metadata.lastSignInTime)}`,
            ],
            icon: <KeyRound className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Local passwords are disabled by policy. All sign-ins are authenticated exclusively with Google OAuth 2.0.",
            detailRows: [
              { label: "Allowed Provider", value: "Google (OAuth 2.0)" },
              { label: "Password Login", value: "Disabled" },
              {
                label: "Last Authenticated",
                value: formatDateTime(user.metadata.lastSignInTime),
              },
            ],
          },
          {
            id: "account-security",
            title: "Account Security",
            lines: ["Google 2-Step Protected", "Firebase Auth active"],
            icon: <ShieldCheck className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your Strucureo session inherits your Google Account security policies, passkeys, and 2-Step Verification.",
            detailRows: [
              { label: "Auth Backend", value: "Firebase Authentication" },
              { label: "Project ID", value: "strucureocms" },
              { label: "Session Persistence", value: "Browser Local" },
            ],
          },
          {
            id: "account-recovery",
            title: "Account Recovery",
            lines: ["Managed by Google Account"],
            icon: <LifeBuoy className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Because Strucureo uses Google Sign-In exclusively, account recovery is handled directly through your Google Account settings.",
            detailRows: [
              { label: "Recovery Channel", value: "myaccount.google.com" },
              { label: "Backup Email", value: "Managed in Google" },
            ],
          },
          {
            id: "workspace-access",
            title: "Workspace Access",
            lines: ["StrucureoDDF Portal", "Standard Member"],
            icon: <Users className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Active access grants associated with your Strucureo organization account.",
            detailRows: [
              { label: "Organization", value: "Strucureo" },
              { label: "Environment", value: "StrucureoDDF" },
            ],
          },
          {
            id: "sign-in-with-google",
            title: "Sign In with Google",
            lines: ["Connected", "1 active provider (google.com)"],
            icon: <LogIn className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your Google identity is actively linked to Strucureo CMS.",
            detailRows: [
              { label: "Provider ID", value: "google.com" },
              { label: "Linked Email", value: user.email || "Not set" },
            ],
          },
          {
            id: "account-uid",
            title: "Account Identifier",
            lines: [
              `${user.uid.slice(0, 14)}…`,
              "View details",
            ],
            icon: <Fingerprint className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your unique Firebase Authentication UID used across Strucureo services and APIs.",
            detailRows: [
              { label: "Firebase UID", value: user.uid, copyable: true },
              { label: "Firebase Project", value: "strucureocms" },
            ],
          },
          {
            id: "verification",
            title: "Identity Verification",
            lines: [user.emailVerified ? "On" : "Pending"],
            icon: <BadgeCheck className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Cryptographic ID tokens issued by Firebase verify your identity on every request.",
            detailRows: [
              {
                label: "Email Verified",
                value: user.emailVerified ? "Yes" : "No",
              },
              { label: "Token Issuer", value: "securetoken.google.com/strucureocms" },
            ],
          },
        ],
      },
      {
        id: "workspace",
        label: "Workspace & Projects",
        heading: "Workspace & Projects",
        description:
          "View your connected Strucureo CMS workspace, active deployments, and project environments.",
        cards: [
          {
            id: "ddf-workspace",
            title: "StrucureoDDF",
            lines: ["Connected to strucureocms", "Next.js 16 · Active"],
            icon: <FolderKanban className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Primary StrucureoDDF web workspace connected to Firebase project strucureocms.",
            detailRows: [
              { label: "Repository", value: "theaathish/StrucureoDDF" },
              { label: "Firebase Project", value: "strucureocms" },
            ],
          },
          {
            id: "cms-backend",
            title: "Firebase Backend",
            lines: ["strucureocms.firebaseapp.com", "Auth configured"],
            icon: <Server className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Firebase Authentication and Storage endpoints bound to this environment.",
            detailRows: [
              { label: "Auth Domain", value: "strucureocms.firebaseapp.com" },
              {
                label: "Storage Bucket",
                value: "strucureocms.firebasestorage.app",
              },
            ],
          },
        ],
      },
      {
        id: "billing",
        label: "Billing & Plans",
        heading: "Billing & Plans",
        description:
          "Review your Strucureo workspace plan and billing status.",
        cards: [
          {
            id: "plan-status",
            title: "Workspace Plan",
            lines: ["Strucureo Internal", "Active"],
            icon: <CreditCard className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Your account is part of the Strucureo internal engineering workspace.",
            detailRows: [
              { label: "Tier", value: "Organization Internal" },
              { label: "Status", value: "Active" },
            ],
          },
          {
            id: "invoices",
            title: "Invoices & Receipts",
            lines: ["No pending balances"],
            icon: <Receipt className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Billing history and receipts appear here when paid add-ons are enabled.",
            detailRows: [{ label: "Current Balance", value: "₹0.00" }],
          },
        ],
      },
      {
        id: "team",
        label: "Team & Access",
        heading: "Team & Access",
        description:
          "Manage team membership and role-based access within Strucureo.",
        cards: [
          {
            id: "org-team",
            title: "Strucureo Engineering",
            lines: ["Google SSO Enabled", "Active member"],
            icon: <Users className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Team members sign in using their authorized Google accounts.",
            detailRows: [
              { label: "Organization", value: "Strucureo" },
              { label: "Website", value: "strucureo.com" },
            ],
          },
        ],
      },
      {
        id: "devices",
        label: "Devices",
        heading: "Devices",
        description:
          "Review the browser session currently signed in to your Strucureo Account.",
        cards: [
          {
            id: "current-device",
            title: `${platformInfo} · ${browserInfo}`,
            lines: ["Current session", "Signed in via Google"],
            icon: <Laptop className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "This browser holds an active Firebase Auth session for your Strucureo Account.",
            detailRows: [
              { label: "Platform", value: platformInfo },
              { label: "Browser", value: browserInfo },
              {
                label: "Last Sign-In",
                value: formatDateTime(user.metadata.lastSignInTime),
              },
            ],
          },
        ],
      },
      {
        id: "privacy",
        label: "Privacy",
        heading: "Privacy",
        description:
          "Understand how your account data is stored and protected inside Strucureo.",
        cards: [
          {
            id: "data-protection",
            title: "Data & Authentication",
            lines: ["Minimal profile scope", "No passwords stored"],
            icon: <Lock className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Strucureo only reads your basic Google profile (name, email, avatar) for authentication.",
            detailRows: [
              { label: "Password Storage", value: "None (Google OAuth only)" },
              { label: "Transport", value: "Encrypted OAuth 2.0" },
            ],
          },
          {
            id: "session-visibility",
            title: "Account Telemetry",
            lines: ["Standard security logs only"],
            icon: <Eye className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Only standard sign-in timestamps are tracked by Firebase Authentication.",
            detailRows: [
              { label: "Tracking", value: "Auth timestamps only" },
            ],
          },
          {
            id: "data-storage",
            title: "Cloud Infrastructure",
            lines: ["Firebase · strucureocms"],
            icon: <Database className="w-5 h-5 text-[#0071e3]" />,
            detailDescription:
              "Identity records are hosted securely on Google Firebase infrastructure.",
            detailRows: [{ label: "Project", value: "strucureocms" }],
          },
        ],
      },
    ],
    [user, browserInfo, platformInfo]
  );

  const currentSection =
    sections.find((s) => s.id === activeSection) || sections[1];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut(auth);
    } finally {
      setSigningOut(false);
    }
  };

  const handleCopy = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedValue(val);
      setTimeout(() => setCopiedValue(null), 1800);
    } catch {
      // Clipboard might be unavailable on non-HTTPS LAN origins
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
      <TopChrome
        isAuthenticated={true}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />

      <main className="flex-1 w-full max-w-[980px] mx-auto px-5 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-[230px_1fr] gap-10 md:gap-12 items-start">
          {/* Left sidebar */}
          <aside className="flex flex-col">
            <div className="flex items-center md:flex-col md:items-start gap-4 md:gap-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Profile"}
                  referrerPolicy="no-referrer"
                  className="w-[68px] h-[68px] md:w-[76px] md:h-[76px] rounded-full object-cover border border-[#e8e8ed]"
                />
              ) : (
                <div className="w-[68px] h-[68px] md:w-[76px] md:h-[76px] rounded-full bg-[#f5f5f7] border border-[#e8e8ed] flex items-center justify-center text-[22px] font-semibold text-[#1d1d1f]">
                  {initials}
                </div>
              )}

              <div className="md:mt-3.5 min-w-0">
                <h2 className="text-[19px] font-semibold tracking-[-0.015em] text-[#1d1d1f] truncate">
                  {user.displayName || "Strucureo User"}
                </h2>
                <p className="text-[13px] text-[#6e6e73] truncate mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>

            {/* Sidebar nav */}
            <nav
              aria-label="Account sections"
              className="mt-6 md:mt-8 flex md:flex-col gap-2 md:gap-1.5 overflow-x-auto pb-2 md:pb-0"
            >
              {sections.map((section) => {
                const isActive = section.id === activeSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`whitespace-nowrap text-left text-[15px] py-1.5 px-2.5 md:px-0 rounded-lg md:rounded-none transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#0071e3] font-semibold bg-[#f5f5f7] md:bg-transparent"
                        : "text-[#1d1d1f] hover:text-[#0071e3] font-normal"
                    }`}
                  >
                    {section.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right main content */}
          <section aria-labelledby="section-heading">
            <h1
              id="section-heading"
              className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1d1d1f]"
            >
              {currentSection.heading}
            </h1>
            <p className="mt-2 text-[14px] leading-[1.5] text-[#6e6e73] max-w-[580px]">
              {currentSection.description}
            </p>

            {/* 2-column Apple Account card grid */}
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentSection.cards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCard(card)}
                  className="group bg-white rounded-[16px] p-5 min-h-[128px] border border-[#e8e8ed] shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_22px_rgba(0,0,0,0.08)] hover:border-[#d2d2d7] transition-all text-left flex flex-col justify-between cursor-pointer"
                >
                  <div className="w-full flex items-start justify-between gap-3">
                    <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1d1d1f] group-hover:text-[#0071e3] transition-colors">
                      {card.title}
                    </h3>
                    <span className="shrink-0 mt-0.5">{card.icon}</span>
                  </div>

                  <div className="mt-3 space-y-0.5">
                    {card.lines.map((line, i) => (
                      <p
                        key={i}
                        className="text-[13px] text-[#6e6e73] leading-[1.4] break-all"
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>

      <FooterChrome />

      {/* Card Detail Modal */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#e8e8ed] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#f5f5f7] flex items-center justify-center">
                  {selectedCard.icon}
                </div>
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  {selectedCard.detailTitle || selectedCard.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#6e6e73] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-4 text-[14px] leading-relaxed text-[#6e6e73]">
              {selectedCard.detailDescription}
            </p>

            {selectedCard.detailRows && selectedCard.detailRows.length > 0 && (
              <div className="mt-5 rounded-[12px] bg-[#f5f5f7] divide-y divide-[#e8e8ed] overflow-hidden">
                {selectedCard.detailRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-[13px]"
                  >
                    <span className="text-[#6e6e73] shrink-0">{row.label}</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-[#1d1d1f] truncate">
                        {row.value}
                      </span>
                      {row.copyable && (
                        <button
                          type="button"
                          onClick={() => handleCopy(row.value)}
                          className="text-[#0071e3] hover:opacity-80 cursor-pointer shrink-0"
                          title="Copy"
                        >
                          {copiedValue === row.value ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium px-5 py-2 rounded-full transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
