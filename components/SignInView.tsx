"use client";

import React, { useState } from "react";
import { signInWithPopup, signInWithRedirect } from "firebase/auth";
import { auth, googleProvider, microsoftProvider } from "@/lib/firebase";
import { RainbowDotRing } from "./RainbowDotRing";
import { AppleSpinner } from "./AppleSpinner";
import { FooterChrome, TopChrome } from "./TopChrome";
import { ShieldCheck, X } from "lucide-react";

type SignInProviderKey = "google" | "microsoft";

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}

export function SignInView() {
  const [loadingProvider, setLoadingProvider] = useState<SignInProviderKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFaq, setShowFaq] = useState(false);

  const handleProviderSignIn = async (providerKey: SignInProviderKey) => {
    const provider = providerKey === "microsoft" ? microsoftProvider : googleProvider;
    const providerLabel = providerKey === "microsoft" ? "Microsoft" : "Google";

    setError(null);
    setLoadingProvider(providerKey);
    try {
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr?.code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr: unknown) {
          const rErr = redirectErr as { message?: string };
          setError(rErr?.message || `Unable to complete ${providerLabel} Sign-In.`);
        }
      } else if (firebaseErr?.code === "auth/popup-closed-by-user") {
        setError("Sign-in window was closed before completing authentication.");
      } else if (firebaseErr?.code === "auth/account-exists-with-different-credential") {
        setError(
          `An account already exists with this email using a different sign-in provider. Please sign in with your originally linked Google or Microsoft account.`
        );
      } else if (firebaseErr?.code === "auth/operation-not-allowed") {
        setError(
          `${providerLabel} Sign-In is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method in project strucureocms.`
        );
      } else if (firebaseErr?.code === "auth/unauthorized-domain") {
        const host =
          typeof window !== "undefined" ? window.location.hostname : "this host";
        setError(
          `Domain "${host}" is not authorized in Firebase Console yet. Add "${host}" under Authentication → Settings → Authorized domains in project strucureocms.`
        );
      } else {
        setError(firebaseErr?.message || `Failed to sign in with ${providerLabel}.`);
      }
      setLoadingProvider(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
      <TopChrome isAuthenticated={false} onOpenFaq={() => setShowFaq(true)} />

      <main className="flex-1 flex flex-col items-center justify-center px-5 py-12 sm:py-16">
        <div className="w-full max-w-[420px] flex flex-col items-center text-center">
          {/* Rainbow dotted ring emblem with Strucureo logo */}
          <RainbowDotRing>
            <img
              src="/strucureo-logo.png?v=4"
              alt="Strucureo Logo"
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain"
            />
          </RainbowDotRing>

          <h1 className="mt-6 text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            Sign in with Strucureo
          </h1>
          <p className="mt-2.5 text-[15px] leading-[1.45] text-[#6e6e73] max-w-[340px]">
            Invite-only workspace. Sign in with your invited Google or Microsoft account—public sign-up is disabled.
          </p>

          {/* OAuth Sign-In buttons */}
          <div className="mt-8 w-full max-w-[320px] space-y-3">
            <button
              type="button"
              onClick={() => handleProviderSignIn("google")}
              disabled={loadingProvider !== null}
              className="w-full h-[48px] px-5 rounded-[12px] bg-white hover:bg-[#fbfbfd] active:bg-[#f5f5f7] border border-[#d2d2d7] hover:border-[#86868b] shadow-[0_1px_4px_rgba(0,0,0,0.05)] flex items-center justify-center gap-3 text-[15px] font-medium text-[#1d1d1f] transition-all disabled:opacity-60 cursor-pointer"
            >
              {loadingProvider === "google" ? (
                <>
                  <AppleSpinner size={18} />
                  <span>Signing in with Google...</span>
                </>
              ) : (
                <>
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleProviderSignIn("microsoft")}
              disabled={loadingProvider !== null}
              className="w-full h-[48px] px-5 rounded-[12px] bg-white hover:bg-[#fbfbfd] active:bg-[#f5f5f7] border border-[#d2d2d7] hover:border-[#86868b] shadow-[0_1px_4px_rgba(0,0,0,0.05)] flex items-center justify-center gap-3 text-[15px] font-medium text-[#1d1d1f] transition-all disabled:opacity-60 cursor-pointer"
            >
              {loadingProvider === "microsoft" ? (
                <>
                  <AppleSpinner size={18} />
                  <span>Signing in with Microsoft...</span>
                </>
              ) : (
                <>
                  <MicrosoftIcon />
                  <span>Continue with Microsoft</span>
                </>
              )}
            </button>

            <div className="pt-1 flex items-center justify-center gap-1.5 text-[12px] text-[#6e6e73]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0071e3]" />
              <span>Passwordless · Google &amp; Microsoft Sign-In</span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-6 w-full rounded-[12px] bg-[#fff5f5] border border-[#ffd6d6] px-4 py-3 text-[13px] text-[#b42318] text-left leading-relaxed"
            >
              {error}
            </div>
          )}
        </div>
      </main>

      <FooterChrome />

      {/* FAQ Modal */}
      {showFaq && (
        <div
          className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowFaq(false)}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-[20px] shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-[#e8e8ed] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                Sign-In FAQ
              </h2>
              <button
                type="button"
                onClick={() => setShowFaq(false)}
                className="w-8 h-8 rounded-full bg-[#f5f5f7] hover:bg-[#e8e8ed] flex items-center justify-center text-[#6e6e73] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-[14px] text-[#6e6e73] leading-relaxed">
              <div>
                <p className="font-semibold text-[#1d1d1f]">
                  Which sign-in methods are supported?
                </p>
                <p className="mt-1">
                  Strucureo OS enforces passwordless OAuth 2.0 authentication through Google and Microsoft via Firebase Auth for stronger account protection.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#1d1d1f]">
                  Which portal will I see after signing in?
                </p>
                <p className="mt-1">
                  Your invited email automatically routes you to the right workspace—Admin Console, Developer Portal, or Client Portal.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
