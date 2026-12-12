"use client";

import React, { useState } from "react";
import { Globe, RefreshCw, X, ArrowUpRight } from "lucide-react";
import { AppleSpinner } from "./AppleSpinner";

interface TopChromeProps {
  isAuthenticated: boolean;
  onSignOut?: () => void;
  signingOut?: boolean;
  onOpenFaq?: () => void;
}

export function TopChrome({
  isAuthenticated,
  onSignOut,
  signingOut = false,
  onOpenFaq,
}: TopChromeProps) {
  const [logoPopOpen, setLogoPopOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      window.location.reload();
    }, 350);
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full bg-white/85 backdrop-blur-md border-b border-[#d2d2d7]/60">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-5 h-[56px] sm:h-[62px] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setLogoPopOpen(true)}
            className="inline-flex items-center hover:opacity-75 transition-opacity cursor-pointer focus:outline-none"
            aria-label="Strucureo Quick Menu"
            title="Strucureo Website & Refresh"
          >
            <img
              src="/strucureo-logo.png?v=4"
              alt="Strucureo"
              className="h-6 w-6 object-contain"
            />
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#0068d1] disabled:opacity-60 text-white text-[12px] font-medium px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          ) : (
            <div className="flex items-center gap-6 text-[12px]">
              <span className="text-[#6e6e73] font-normal">Sign In</span>
              <button
                type="button"
                onClick={onOpenFaq}
                className="text-[#1d1d1f] hover:text-[#0071e3] transition-colors cursor-pointer"
              >
                FAQ
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Apple-theme Logo Popup: Main Website + Refresh */}
      {logoPopOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/25 backdrop-blur-[3px] flex items-center justify-center p-4"
          onClick={() => setLogoPopOpen(false)}
        >
          <div
            className="w-full max-w-[360px] bg-white/95 backdrop-blur-xl rounded-[22px] shadow-[0_24px_70px_rgba(0,0,0,0.18)] border border-[#e8e8ed] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <img
                src="/strucureo-logo.png?v=4"
                alt="Strucureo"
                className="h-6 w-6 object-contain"
              />
              <button
                type="button"
                onClick={() => setLogoPopOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#6e6e73] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              <a
                href="https://www.strucureo.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full rounded-[14px] bg-[#f5f5f7] hover:bg-[#ececf0] px-4 py-3.5 flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] flex items-center justify-center text-[#0071e3]">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[14px] font-medium text-[#1d1d1f]">
                      Main Website
                    </p>
                    <p className="text-[12px] text-[#6e6e73]">strucureo.com</p>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#6e6e73]" />
              </a>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-full rounded-[14px] bg-[#f5f5f7] hover:bg-[#ececf0] px-4 py-3.5 flex items-center justify-between transition-colors cursor-pointer disabled:opacity-70"
              >
                <div className="flex items-center gap-3 text-left">
                  <div className="w-9 h-9 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.06)] flex items-center justify-center text-[#0071e3]">
                    {refreshing ? (
                      <AppleSpinner size={16} />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-[14px] font-medium text-[#1d1d1f]">
                      {refreshing ? "Refreshing..." : "Refresh"}
                    </p>
                    <p className="text-[12px] text-[#6e6e73]">
                      Reload Strucureo OS
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function FooterChrome() {
  return (
    <footer className="w-full bg-[#f5f5f7] border-t border-[#e8e8ed] mt-auto">
      <div className="max-w-[1140px] mx-auto px-5 py-5 text-[12px] text-[#6e6e73] space-y-2.5">
        <p className="pb-2.5 border-b border-[#d2d2d7]/70">
          More ways to connect:{" "}
          <a
            href="https://www.strucureo.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0071e3] hover:underline"
          >
            Visit strucureo.com
          </a>{" "}
          or manage your workspace securely with Google or Microsoft Sign-In.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Copyright © 2026 Strucureo. All rights reserved.</span>
            <span className="hidden sm:inline text-[#d2d2d7]">|</span>
            <a
              href="https://www.strucureo.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Privacy Policy
            </a>
            <span className="hidden sm:inline text-[#d2d2d7]">|</span>
            <a
              href="https://www.strucureo.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
            >
              Terms of Use
            </a>
          </div>
          <span>India</span>
        </div>
      </div>
    </footer>
  );
}
