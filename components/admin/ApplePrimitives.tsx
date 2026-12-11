"use client";

import React from "react";
import { X } from "lucide-react";

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-[24px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1d1d1f] leading-tight break-words">
          {title}
        </h1>
        <p className="mt-1.5 text-[13.5px] sm:text-[14px] leading-[1.5] text-[#6e6e73] max-w-[640px]">
          {subtitle}
        </p>
      </div>
      {action && <div className="shrink-0 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function AppleCard({
  title,
  lines,
  icon,
  badge,
  onClick,
  children,
}: {
  title: string;
  lines?: string[];
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const baseClass =
    "min-w-0 bg-white rounded-[16px] p-4 sm:p-5 border border-[#e8e8ed] shadow-[0_2px_12px_rgba(0,0,0,0.04)] transition-all text-left flex flex-col justify-between";
  const interactiveClass = onClick
    ? "hover:shadow-[0_6px_22px_rgba(0,0,0,0.08)] hover:border-[#d2d2d7] cursor-pointer group"
    : "";

  const content = (
    <>
      <div className="w-full flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            className={`text-[15px] font-semibold tracking-[-0.01em] text-[#1d1d1f] ${
              onClick ? "group-hover:text-[#0071e3] transition-colors" : ""
            }`}
          >
            {title}
          </h3>
          {badge && <div className="mt-1.5">{badge}</div>}
        </div>
        {icon && <span className="shrink-0 text-[#0071e3]">{icon}</span>}
      </div>

      {lines && lines.length > 0 && (
        <div className="mt-3 space-y-0.5">
          {lines.map((line, idx) => (
            <p
              key={idx}
              className="text-[13px] text-[#6e6e73] leading-[1.45] break-words"
            >
              {line}
            </p>
          ))}
        </div>
      )}

      {children && <div className="mt-3">{children}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseClass} ${interactiveClass} w-full`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
}

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "blue" | "green" | "amber" | "red" | "neutral";
}) {
  const tones = {
    blue: "bg-[#e8f2ff] text-[#0071e3]",
    green: "bg-[#eaf8ee] text-[#1a7f37]",
    amber: "bg-[#fff4e5] text-[#b25e09]",
    red: "bg-[#ffeceb] text-[#c92a2a]",
    neutral: "bg-[#f5f5f7] text-[#6e6e73]",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${tones[tone]}`}
    >
      {label}
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#0068d1] disabled:opacity-50 text-white text-[13px] font-medium px-4 py-2 rounded-full transition-colors cursor-pointer inline-flex items-center gap-1.5"
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[#1d1d1f] text-[13px] font-medium px-4 py-2 rounded-full transition-colors cursor-pointer inline-flex items-center gap-1.5"
    >
      {children}
    </button>
  );
}

export function AppleModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          wide ? "max-w-[680px]" : "max-w-[500px]"
        } bg-white rounded-[20px] shadow-[0_24px_70px_rgba(0,0,0,0.18)] border border-[#e8e8ed] p-5 sm:p-6 my-2 sm:my-8 max-h-[90dvh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[#6e6e73]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#6e6e73] cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-nowrap sm:flex-wrap gap-1.5 p-1 rounded-[12px] bg-[#f5f5f7] w-full sm:w-fit max-w-full overflow-x-auto no-scrollbar">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer ${
            active === tab.id
              ? "bg-white text-[#1d1d1f] shadow-[0_1px_4px_rgba(0,0,0,0.08)]"
              : "text-[#6e6e73] hover:text-[#1d1d1f]"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export const inputClass =
  "w-full rounded-[10px] border border-[#d2d2d7] bg-white px-3.5 py-2 text-[16px] sm:text-[14px] text-[#1d1d1f] placeholder:text-[#86868b] focus:outline-none focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/15 transition-all";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-[16px] border border-[#e8e8ed] px-6 py-12 text-center flex flex-col items-center">
      <div className="w-11 h-11 rounded-full bg-[#f5f5f7] text-[#0071e3] flex items-center justify-center">
        {icon}
      </div>
      <h3 className="mt-4 text-[16px] font-semibold text-[#1d1d1f]">{title}</h3>
      <p className="mt-1 text-[13px] text-[#6e6e73] max-w-[340px]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
