"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Bold,
  Check,
  CheckCircle2,
  CheckSquare,
  Code2,
  Copy,
  Eye,
  FilePlus2,
  FileText,
  GitFork,
  Heading1,
  Heading2,
  Image as ImageIcon,
  Italic,
  List,
  Minus,
  PenLine,
  Printer,
  Quote,
  Table2,
  Trash2,
} from "lucide-react";
import { useAdminStore } from "@/lib/store";
import { saveImageBase64ToFirebase } from "@/lib/firebase";
import { Client, Project } from "@/lib/types";
import { AppleModal, PrimaryButton, SecondaryButton, StatusPill } from "./ApplePrimitives";

type StudioMode = "editor" | "preview";

/* ──────────────────────────────────────────────────────────
   Lightweight Overleaf-style Live Document Renderer
   Supports: H1/H2/H3, Bold/Italic/Inline Code, Lists,
   Checklists, Tables, Quotes, Dividers, Images,
   Code/Firmware blocks (```lang), and Flow Diagrams (```flow)
   ────────────────────────────────────────────────────────── */

function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let k = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push(
        <strong key={k++} className="font-semibold text-[#1d1d1f]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*")) {
      parts.push(
        <em key={k++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`")) {
      parts.push(
        <code
          key={k++}
          className="px-1.5 py-0.5 rounded bg-[#f5f5f7] border border-[#e8e8ed] text-[12px] font-mono text-[#1d1d1f]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    last = regex.lastIndex;
  }
  if (last < text.length) {
    parts.push(text.slice(last));
  }
  return parts.length > 0 ? parts : text;
}

function FlowDiagramPreview({ code }: { code: string }) {
  const rows = code
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div className="pdf-avoid-break my-4 rounded-[14px] bg-[#fafafa] border border-[#e8e8ed] p-4 space-y-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6e6e73]">
        <GitFork className="w-3.5 h-3.5 text-[#0071e3]" />
        Flow Diagram
      </div>
      <div className="space-y-3">
        {rows.map((row, rIdx) => {
          const nodes = row
            .split(/\s*(?:-->|->|=>|→)\s*/)
            .map((s) => s.trim())
            .filter(Boolean);
          return (
            <div key={rIdx} className="flex flex-wrap items-center gap-2">
              {nodes.map((node, nIdx) => (
                <React.Fragment key={nIdx}>
                  <div className="px-3.5 py-2 rounded-[10px] bg-white border border-[#d2d2d7] shadow-[0_1px_4px_rgba(0,0,0,0.04)] text-[12.5px] font-medium text-[#1d1d1f]">
                    {node}
                  </div>
                  {nIdx < nodes.length - 1 && (
                    <span className="text-[#0071e3] font-semibold text-[14px] select-none">
                      →
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CodeBlockPreview({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className="pdf-avoid-break my-4 rounded-[14px] overflow-hidden border border-[#2c2c2e] bg-[#1d1d1f] text-[#f5f5f7]">
      <div className="px-3.5 py-2 bg-[#2a2a2d] border-b border-[#3a3a3d] flex items-center justify-between text-[11px]">
        <span className="font-mono uppercase tracking-wide text-[#a1a1a6]">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 text-[#d2d2d7] hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#30d158]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="p-4 text-[12px] font-mono leading-relaxed overflow-x-auto whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const CHECKLIST_RE = /^\s*[-*]\s+\[([ xX]?)\](?:\s+(.*))?$/;

export function CompiledDocument({
  title,
  content,
  projectName,
  clientCompany,
  version,
  updatedAt,
  onToggleChecklist,
}: {
  title: string;
  content: string;
  projectName: string;
  clientCompany: string;
  version: string;
  updatedAt: string;
  onToggleChecklist?: (lineIndex: number) => void;
}) {
  const blocks = useMemo(() => {
    const lines = content.split("\n");
    const out: React.ReactNode[] = [];
    let i = 0;
    let key = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code or flow block
      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3).trim().toLowerCase();
        const buf: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          buf.push(lines[i]);
          i++;
        }
        i++; // skip closing ```
        const body = buf.join("\n");
        if (lang === "flow" || lang === "diagram" || lang === "mermaid") {
          out.push(<FlowDiagramPreview key={key++} code={body} />);
        } else {
          out.push(<CodeBlockPreview key={key++} lang={lang || "code"} code={body} />);
        }
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Divider
      if (/^---+$/.test(line.trim())) {
        out.push(<hr key={key++} className="my-5 border-[#e8e8ed]" />);
        i++;
        continue;
      }

      // Image ![alt](src)
      const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgMatch) {
        const [, alt, src] = imgMatch;
        out.push(
          <figure key={key++} className="my-4">
            <div className="rounded-[12px] overflow-hidden border border-[#e8e8ed] bg-[#fafafa]">
              <img
                src={src}
                alt={alt || "Wireframe"}
                className="w-full max-h-[340px] object-contain mx-auto"
              />
            </div>
            {alt && (
              <figcaption className="mt-1.5 text-center text-[11.5px] text-[#6e6e73]">
                {alt}
              </figcaption>
            )}
          </figure>
        );
        i++;
        continue;
      }

      // Headings
      if (line.startsWith("### ")) {
        out.push(
          <h3 key={key++} className="text-[15px] font-semibold text-[#1d1d1f] mt-5 mb-1.5">
            {renderInline(line.slice(4))}
          </h3>
        );
        i++;
        continue;
      }
      if (line.startsWith("## ")) {
        out.push(
          <h2
            key={key++}
            className="text-[18px] font-semibold text-[#1d1d1f] tracking-tight mt-6 mb-2 pb-1 border-b border-[#f0f0f5]"
          >
            {renderInline(line.slice(3))}
          </h2>
        );
        i++;
        continue;
      }
      if (line.startsWith("# ")) {
        out.push(
          <h1 key={key++} className="text-[23px] font-semibold text-[#1d1d1f] tracking-tight mt-4 mb-2.5">
            {renderInline(line.slice(2))}
          </h1>
        );
        i++;
        continue;
      }

      // Blockquote
      if (line.startsWith("> ")) {
        const qLines: string[] = [];
        while (i < lines.length && lines[i].startsWith("> ")) {
          qLines.push(lines[i].slice(2));
          i++;
        }
        out.push(
          <blockquote
            key={key++}
            className="my-3 pl-3.5 border-l-[3px] border-[#0071e3] text-[13.5px] text-[#424245] italic bg-[#f5f5f7]/60 py-2 pr-3 rounded-r-[8px]"
          >
            {qLines.map((ql, qi) => (
              <p key={qi}>{renderInline(ql)}</p>
            ))}
          </blockquote>
        );
        continue;
      }

      // Markdown Table
      if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
        const parseRow = (r: string) =>
          r
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.trim());
        const headers = parseRow(line);
        i += 2; // skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
          rows.push(parseRow(lines[i]));
          i++;
        }
        out.push(
          <div key={key++} className="my-4 overflow-x-auto rounded-[10px] border border-[#e8e8ed]">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#f5f5f7] text-[#1d1d1f]">
                  {headers.map((h, hi) => (
                    <th key={hi} className="px-3 py-2 font-semibold border-b border-[#e8e8ed]">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, ri) => (
                  <tr key={ri} className="border-b last:border-b-0 border-[#f0f0f5]">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-[#424245]">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Checklist items
      if (CHECKLIST_RE.test(line)) {
        const items: { lineIndex: number; checked: boolean; text: string }[] = [];
        while (i < lines.length && CHECKLIST_RE.test(lines[i])) {
          const m = lines[i].match(CHECKLIST_RE);
          if (m) {
            items.push({
              lineIndex: i,
              checked: (m[1] || "").toLowerCase() === "x",
              text: m[2] || "",
            });
          }
          i++;
        }
        out.push(
          <ul key={key++} className="my-3 space-y-1.5 list-none pl-0">
            {items.map((it) => (
              <li key={it.lineIndex} className="pdf-avoid-break flex items-start gap-2.5 text-[13.5px] text-[#1d1d1f]">
                <button
                  type="button"
                  onClick={() => onToggleChecklist?.(it.lineIndex)}
                  aria-pressed={it.checked}
                  aria-label={it.checked ? "Mark item incomplete" : "Mark item complete"}
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    onToggleChecklist ? "cursor-pointer hover:border-[#0071e3]" : ""
                  } ${
                    it.checked
                      ? "bg-[#0071e3] border-[#0071e3] text-white"
                      : "border-[#c7c7cc] bg-white"
                  }`}
                >
                  {it.checked && <Check className="w-3 h-3" />}
                </button>
                <span
                  onClick={() => onToggleChecklist?.(it.lineIndex)}
                  className={`${onToggleChecklist ? "cursor-pointer select-none" : ""} ${
                    it.checked ? "line-through text-[#6e6e73]" : ""
                  }`}
                >
                  {renderInline(it.text)}
                </span>
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Bullet list (stop before checklist items so they don't get swallowed as bullets)
      if (/^\s*[-*]\s+/.test(line)) {
        const items: string[] = [];
        while (
          i < lines.length &&
          /^\s*[-*]\s+/.test(lines[i]) &&
          !CHECKLIST_RE.test(lines[i])
        ) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        out.push(
          <ul key={key++} className="my-3 pl-5 list-disc space-y-1 text-[13.5px] text-[#1d1d1f]">
            {items.map((it, idx) => (
              <li key={idx} className="pdf-avoid-break">{renderInline(it)}</li>
            ))}
          </ul>
        );
        continue;
      }

      // Paragraph
      const pLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !lines[i].startsWith("#") &&
        !lines[i].startsWith("> ") &&
        !lines[i].trim().startsWith("```") &&
        !/^---+$/.test(lines[i].trim()) &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^!\[/.test(lines[i].trim())
      ) {
        pLines.push(lines[i]);
        i++;
      }
      out.push(
        <p key={key++} className="my-2.5 text-[13.5px] leading-[1.68] text-[#1d1d1f]">
          {renderInline(pLines.join(" "))}
        </p>
      );
    }

    return out;
  }, [content, onToggleChecklist]);

  return (
    <div className="strucureo-doc-paper rounded-[14px] border border-[#e5e5ea] shadow-[0_6px_28px_rgba(0,0,0,0.06)] px-4 py-6 sm:px-11 sm:py-10 min-h-[680px] flex flex-col justify-between">
      <div>
        {/* Strucureo Official Brand Header */}
        <div className="flex items-center justify-between gap-3">
          <img
            src="/strucureo-wordmark.png?v=3"
            alt="Strucureo"
            className="h-7 sm:h-8 w-auto object-contain"
          />
          <div className="text-right text-[11px] text-[#525257]">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/80 border border-[#e2e2e8] text-[#1d1d1f] font-semibold">
              {version}
            </span>
            <p className="mt-1">Updated {updatedAt}</p>
          </div>
        </div>

        {/* Document Title Lockup */}
        <div className="mt-8 pb-5 border-b border-[#1d1d1f]/12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525257]">
            {clientCompany} · {projectName}
          </p>
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#111113] tracking-[-0.02em] leading-[1.2] mt-1.5">
            {title || "Untitled Specification"}
          </h1>
        </div>

        {/* Document Body */}
        <div className="mt-6">
          {content.trim() ? (
            <div>{blocks}</div>
          ) : (
            <div className="py-16 text-center text-[#6e6e73] text-[13px]">
              Start writing on the left or use the toolbar above to add headings, flow diagrams, images, or firmware/code blocks.
            </div>
          )}
        </div>
      </div>

      {/* Strucureo Official Footer */}
      <footer className="mt-12 pt-4 border-t border-[#1d1d1f]/80 flex items-end justify-between gap-4 text-[11.5px] text-[#1d1d1f]">
        <div>
          <p className="font-bold tracking-[0.01em] text-[#111113]">Website</p>
          <p className="text-[#424245] mt-0.5">www.strucureo.com</p>
        </div>
        <div className="text-right">
          <p className="font-bold tracking-[0.01em] text-[#111113]">E-mail</p>
          <p className="text-[#424245] mt-0.5">support@strucureo.com</p>
        </div>
      </footer>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Main Requirement Studio (Word + Overleaf Hybrid)
   ────────────────────────────────────────────────────────── */
export function RequirementStudio({
  project,
  client,
}: {
  project: Project;
  client: Client;
}) {
  const {
    requirements,
    addRequirement,
    updateRequirement,
    deleteRequirement,
    approveRequirementAndCreateTicket,
  } = useAdminStore();

  const adminDocs = requirements.filter(
    (r) => r.projectId === project.id && r.source === "Admin"
  );
  const clientRequests = requirements.filter(
    (r) => r.projectId === project.id && r.source === "Client Request"
  );

  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    adminDocs[0]?.id ?? null
  );
  const [mode, setMode] = useState<StudioMode>("editor");
  const [draftTitle, setDraftTitle] = useState("Main Specification");
  const [draftContent, setDraftContent] = useState("");
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageForm, setImageForm] = useState({ caption: "", url: "" });
  const [imageStatus, setImageStatus] = useState<string>("");

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const printContainerRef = useRef<HTMLDivElement | null>(null);

  const activeDoc =
    adminDocs.find((d) => d.id === selectedDocId) ?? adminDocs[0] ?? null;

  const currentTitle = activeDoc ? activeDoc.title : draftTitle;
  const currentContent = activeDoc ? activeDoc.content : draftContent;

  const ensureDocAndUpdate = (patch: { title?: string; content?: string }) => {
    if (activeDoc) {
      updateRequirement(activeDoc.id, patch);
    } else {
      const nextTitle = patch.title ?? draftTitle;
      const nextContent = patch.content ?? draftContent;
      setDraftTitle(nextTitle);
      setDraftContent(nextContent);
      const newId = addRequirement({
        projectId: project.id,
        clientId: client.id,
        title: nextTitle || "Main Specification",
        blockType: "text",
        content: nextContent,
        source: "Admin",
        status: "Draft",
        version: "v1.0",
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      setSelectedDocId(newId);
    }
  };

  const createNewDoc = () => {
    const num = adminDocs.length + 1;
    const newId = addRequirement({
      projectId: project.id,
      clientId: client.id,
      title: num === 1 ? "Main Specification" : `Document ${num}`,
      blockType: "text",
      content: "",
      source: "Admin",
      status: "Draft",
      version: "v1.0",
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setSelectedDocId(newId);
  };

  const handleToggleChecklist = (lineIndex: number) => {
    const lines = currentContent.split("\n");
    const target = lines[lineIndex];
    if (target === undefined) return;
    const match = target.match(/^(\s*[-*]\s+)\[([ xX]?)\](.*)$/);
    if (!match) return;
    const nextState = (match[2] || "").toLowerCase() === "x" ? " " : "x";
    lines[lineIndex] = `${match[1]}[${nextState}]${match[3]}`;
    ensureDocAndUpdate({ content: lines.join("\n") });
  };

  const insertAtCursor = (snippet: string, wrapSelected?: [string, string]) => {
    const el = textareaRef.current;
    const text = currentContent;
    if (!el) {
      ensureDocAndUpdate({ content: text + (text ? "\n" : "") + snippet });
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end);
    let next = "";
    let nextCursor = start;
    if (wrapSelected) {
      const inner = selected || "text";
      next = text.slice(0, start) + wrapSelected[0] + inner + wrapSelected[1] + text.slice(end);
      nextCursor = start + wrapSelected[0].length + inner.length + wrapSelected[1].length;
    } else {
      const prefix = start > 0 && text[start - 1] !== "\n" ? "\n" : "";
      next = text.slice(0, start) + prefix + snippet + text.slice(end);
      nextCursor = start + prefix.length + snippet.length;
    }
    ensureDocAndUpdate({ content: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageStatus("Encoding Base64 & saving to Firebase...");
    try {
      const cap = imageForm.caption || file.name.replace(/\.[^.]+$/, "");
      const res = await saveImageBase64ToFirebase(file, cap);
      setImageForm({
        caption: cap,
        url: res.dataUrl,
      });
      setImageStatus(
        res.savedToFirebase
          ? "Saved Base64 image to Firebase"
          : "Encoded as Base64 (Firebase offline fallback)"
      );
    } catch {
      setImageStatus("Failed to read image file");
    }
  };

  const insertImage = () => {
    if (!imageForm.url.trim()) return;
    insertAtCursor(`\n![${imageForm.caption.trim() || "Wireframe"}](${imageForm.url.trim()})\n`);
    setImageForm({ caption: "", url: "" });
    setImageStatus("");
    setImageModalOpen(false);
  };

  const handlePrint = () => {
    const sourceEl = printContainerRef.current;
    if (!sourceEl) return;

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

    const headStyles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((el) => el.outerHTML)
      .join("\n");

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="en" class="${document.documentElement.className}">
<head>
  <meta charset="utf-8" />
  <title>${(currentTitle || "Strucureo Specification").replace(/</g, "&lt;")}</title>
  ${headStyles}
  <style>
    @page {
      size: A4 portrait;
      margin: 16mm 16mm 16mm 16mm;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background-color: #ffffff;
      background-image:
        radial-gradient(ellipse 58% 32% at 62% -4%, rgba(192, 186, 218, 0.52) 0%, rgba(192, 186, 218, 0.14) 55%, transparent 80%),
        radial-gradient(ellipse 46% 30% at 96% 4%, rgba(250, 205, 176, 0.62) 0%, rgba(250, 205, 176, 0.18) 52%, transparent 80%),
        radial-gradient(ellipse 38% 36% at -4% 48%, rgba(243, 232, 220, 0.58) 0%, rgba(243, 232, 220, 0.14) 55%, transparent 80%);
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .strucureo-doc-paper {
      display: block !important;
      width: 100% !important;
      min-height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: transparent !important;
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    h1, h2, h3 {
      break-after: avoid !important;
      page-break-after: avoid !important;
    }
    p {
      orphans: 3;
      widows: 3;
    }
    p, li, blockquote, pre, figure, tr, footer, .pdf-avoid-break {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    table {
      width: 100% !important;
      border-collapse: collapse !important;
    }
    thead {
      display: table-header-group !important;
    }
    img {
      max-height: 210mm !important;
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    footer {
      margin-top: 10mm !important;
    }
  </style>
</head>
<body>${sourceEl.innerHTML}</body>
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
      setTimeout(triggerPrint, 200);
    } else {
      let pending = imgs.length;
      const done = () => {
        pending -= 1;
        if (pending <= 0) setTimeout(triggerPrint, 200);
      };
      imgs.forEach((img) => {
        if (img.complete) done();
        else {
          img.onload = done;
          img.onerror = done;
        }
      });
    }
  };

  const lineCount = Math.max(20, currentContent.split("\n").length);

  return (
    <div className="space-y-4">
      {/* Top Document Bar: File Tabs + Mode Switcher + Actions */}
      <div className="bg-white rounded-[16px] border border-[#e8e8ed] shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
        {/* Row 1: Sticky Document Tabs + Mode + Actions */}
        <div className="sticky top-[56px] sm:top-[62px] z-20 bg-white/95 backdrop-blur-md rounded-t-[16px] px-3.5 py-2.5 border-b border-[#f0f0f5] flex flex-wrap items-center justify-between gap-2.5">
          {/* Overleaf-style File Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 flex-1 no-scrollbar">
            {adminDocs.length === 0 ? (
              <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#f5f5f7] text-[12.5px] font-medium text-[#1d1d1f]">
                <FileText className="w-3.5 h-3.5 text-[#0071e3]" />
                {draftTitle}
              </span>
            ) : (
              adminDocs.map((doc) => {
                const isActive = doc.id === activeDoc?.id;
                return (
                  <div
                    key={doc.id}
                    className={`shrink-0 group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[12.5px] transition-colors ${
                      isActive
                        ? "bg-[#f0f7ff] text-[#0071e3] font-medium border border-[#0071e3]/20"
                        : "text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className="inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="max-w-[160px] truncate">{doc.title}</span>
                    </button>
                    {adminDocs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          deleteRequirement(doc.id);
                          if (isActive) {
                            const next = adminDocs.find((d) => d.id !== doc.id);
                            setSelectedDocId(next?.id ?? null);
                          }
                        }}
                        className={`${isActive ? "opacity-70" : "opacity-0 group-hover:opacity-100"} hover:opacity-100 hover:text-[#ff3b30] ml-0.5 cursor-pointer`}
                        title="Delete document"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
            <button
              type="button"
              onClick={createNewDoc}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] text-[12px] text-[#6e6e73] hover:text-[#0071e3] hover:bg-[#f5f5f7] transition-colors cursor-pointer"
              title="New Document"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New Doc
            </button>
          </div>

          {/* Right controls: Write / Paper + PDF */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-0.5 rounded-[10px] bg-[#f5f5f7] border border-[#e8e8ed]">
              {(
                [
                  { id: "editor", label: "Write", icon: PenLine },
                  { id: "preview", label: "Paper", icon: Eye },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[12px] transition-all cursor-pointer ${
                      active
                        ? "bg-white text-[#1d1d1f] font-medium shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                        : "text-[#6e6e73] hover:text-[#1d1d1f]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#f5f5f7] hover:bg-[#e8e8ed] text-[12px] text-[#1d1d1f] cursor-pointer"
              title="Print / Save PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>
        </div>

        {/* Row 2: Word / Overleaf Formatting & Block Insert Toolbar */}
        {mode === "editor" && (
          <div className="px-3.5 py-2 bg-[#fafafa] border-b border-[#f0f0f5] flex flex-wrap items-center gap-1">
            <ToolBtn icon={Heading1} label="H1" onClick={() => insertAtCursor("# Heading 1\n")} />
            <ToolBtn icon={Heading2} label="H2" onClick={() => insertAtCursor("## Section Title\n")} />
            <div className="w-px h-4 bg-[#e5e5ea] mx-1" />
            <ToolBtn icon={Bold} label="Bold" onClick={() => insertAtCursor("", ["**", "**"])} />
            <ToolBtn icon={Italic} label="Italic" onClick={() => insertAtCursor("", ["*", "*"])} />
            <ToolBtn icon={List} label="List" onClick={() => insertAtCursor("- Item 1\n- Item 2\n")} />
            <ToolBtn
              icon={CheckSquare}
              label="Checklist"
              onClick={() => insertAtCursor("- [ ] Requirement item\n- [ ] Verification step\n")}
            />
            <ToolBtn
              icon={Table2}
              label="Table"
              onClick={() =>
                insertAtCursor(
                  "| Module | Owner | Status |\n| --- | --- | --- |\n| Auth | Admin | Planned |\n"
                )
              }
            />
            <ToolBtn icon={Quote} label="Quote" onClick={() => insertAtCursor("> Note or client constraint\n")} />
            <ToolBtn icon={Minus} label="Divider" onClick={() => insertAtCursor("\n---\n")} />
            <div className="w-px h-4 bg-[#e5e5ea] mx-1" />
            <ToolBtn
              icon={GitFork}
              label="Flow Diagram"
              accent
              onClick={() =>
                insertAtCursor(
                  "```flow\nUser -> Google Sign-In -> Admin Panel -> Firebase\n```\n"
                )
              }
            />
            <ToolBtn
              icon={Code2}
              label="Code / Firmware"
              accent
              onClick={() =>
                insertAtCursor(
                  "```cpp\n// Firmware / API Config\nvoid setup() {\n  Serial.begin(115200);\n}\n```\n"
                )
              }
            />
            <ToolBtn
              icon={ImageIcon}
              label="Image"
              accent
              onClick={() => setImageModalOpen(true)}
            />
          </div>
        )}

        {/* Row 3: Live Workspace (Write Editor / Paper Preview) */}
        <div className="grid grid-cols-1">
          {/* Source Editor */}
          {mode === "editor" && (
            <div className="flex flex-col bg-white">
              {/* Inline Document Title */}
              <div className="px-4 pt-3.5 pb-2 border-b border-[#f5f5f7] flex items-center justify-between gap-2">
                <input
                  value={currentTitle}
                  onChange={(e) => ensureDocAndUpdate({ title: e.target.value })}
                  placeholder="Document title..."
                  className="w-full text-[16px] font-semibold text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:outline-none bg-transparent"
                />
                <span className="text-[11px] text-[#86868b] shrink-0">
                  {activeDoc ? `${activeDoc.version} · Saved` : "Auto-saves"}
                </span>
              </div>

              {/* Editor with Overleaf-style Line Gutter */}
              <div className="flex flex-1 min-h-[540px]">
                <div
                  aria-hidden="true"
                  className="hidden sm:block w-10 py-3.5 pr-2.5 text-right text-[11.5px] leading-[1.68] font-mono text-[#c7c7cc] bg-[#fafafa] border-r border-[#f0f0f5] select-none"
                >
                  {Array.from({ length: lineCount }).map((_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
                <textarea
                  ref={textareaRef}
                  value={currentContent}
                  onChange={(e) => ensureDocAndUpdate({ content: e.target.value })}
                  placeholder={`Write your specification like Word or Overleaf...\n\n# Project Requirements\nDescribe scope, hardware, firmware, and deliverables.\n\n\`\`\`flow\nClient -> Spec -> Approval -> Sprint Ticket\n\`\`\``}
                  spellCheck
                  className="flex-1 w-full min-h-[540px] p-4 text-[13.5px] leading-[1.68] font-mono text-[#1d1d1f] placeholder:text-[#a1a1a6] focus:outline-none resize-none bg-white"
                />
              </div>
            </div>
          )}

          {/* Live A4 Paper Preview (Full Natural Scroll) */}
          {mode === "preview" && (
            <div className="bg-[#f5f5f7] rounded-b-[16px] p-2.5 sm:p-6">
              <div className="max-w-[780px] mx-auto">
                <CompiledDocument
                  title={currentTitle}
                  content={currentContent}
                  projectName={project.name}
                  clientCompany={client.company}
                  version={activeDoc?.version ?? "v1.0"}
                  updatedAt={activeDoc?.updatedAt ?? new Date().toISOString().slice(0, 10)}
                  onToggleChecklist={handleToggleChecklist}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Offscreen Print Source (always mounted so PDF works in both Write & Paper modes) */}
      <div ref={printContainerRef} className="hidden" aria-hidden="true">
        <CompiledDocument
          title={currentTitle}
          content={currentContent}
          projectName={project.name}
          clientCompany={client.company}
          version={activeDoc?.version ?? "v1.0"}
          updatedAt={activeDoc?.updatedAt ?? new Date().toISOString().slice(0, 10)}
        />
      </div>

      {/* Client Change Requests Section (auto-merges into Doc & creates Sprint ticket on Approve) */}
      {clientRequests.length > 0 && (
        <div className="bg-white rounded-[16px] border border-[#e8e8ed] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#1d1d1f]">
              Client Change Requests ({clientRequests.length})
            </h3>
            <span className="text-[11.5px] text-[#6e6e73]">
              Approving merges into the active Requirement Doc & creates a Sprint ticket
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {clientRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-[12px] bg-[#f5f5f7]/70 border border-[#e8e8ed] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold text-[#1d1d1f]">
                      {req.title}
                    </p>
                    <StatusPill label={req.status} />
                  </div>
                  <p className="text-[12.5px] text-[#424245] mt-1 whitespace-pre-wrap">
                    {req.content || "No details"}
                  </p>
                </div>
                {req.status !== "Approved" ? (
                  <button
                    type="button"
                    onClick={() => approveRequirementAndCreateTicket(req.id)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0071e3] hover:underline cursor-pointer w-fit"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve → Merge into Doc & Create Sprint Ticket
                  </button>
                ) : (
                  <span className="text-[11.5px] text-[#248a3d] font-medium">
                    ✓ Merged into Doc ({req.version}) & Sprint ticket created
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Insert Image Modal (URL or Local File Upload) */}
      <AppleModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        title="Insert Image / Wireframe"
        subtitle="Upload an image or paste an image URL to embed directly in the document."
      >
        <div className="space-y-3">
          <input
            value={imageForm.caption}
            onChange={(e) => setImageForm({ ...imageForm, caption: e.target.value })}
            placeholder="Caption (e.g. PCB Layout, Login Wireframe)"
            className="w-full h-10 px-3.5 rounded-[10px] border border-[#d2d2d7] text-[13px] focus:outline-none focus:border-[#0071e3]"
          />
          <input
            value={imageForm.url}
            onChange={(e) => setImageForm({ ...imageForm, url: e.target.value })}
            placeholder="Paste image URL (https://...) or upload to save Base64 in Firebase"
            className="w-full h-10 px-3.5 rounded-[10px] border border-[#d2d2d7] text-[13px] focus:outline-none focus:border-[#0071e3]"
          />
          {imageStatus && (
            <p className="text-[12px] text-[#0071e3] font-medium">{imageStatus}</p>
          )}
          <div className="flex items-center justify-between pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFile}
              className="hidden"
            />
            <SecondaryButton onClick={() => fileInputRef.current?.click()}>
              Upload from Device
            </SecondaryButton>
            <div className="flex gap-2">
              <SecondaryButton onClick={() => setImageModalOpen(false)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton onClick={insertImage}>Insert Image</PrimaryButton>
            </div>
          </div>
        </div>
      </AppleModal>
    </div>
  );
}

function ToolBtn({
  icon: Icon,
  label,
  onClick,
  accent = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[11.5px] transition-colors cursor-pointer ${
        accent
          ? "text-[#0071e3] hover:bg-[#0071e3]/10 font-medium"
          : "text-[#424245] hover:bg-[#e8e8ed]/70 hover:text-[#1d1d1f]"
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
