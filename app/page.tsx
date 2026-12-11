"use client";

import React, { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { isAdminEmail } from "@/lib/admin-config";
import { AdminStoreProvider, useAdminStore } from "@/lib/store";
import { AppleSpinner } from "@/components/AppleSpinner";
import { SignInView } from "@/components/SignInView";
import { AdminShell } from "@/components/admin/AdminShell";
import { DeveloperPortal } from "@/components/portals/DeveloperPortal";
import { ClientPortal } from "@/components/portals/ClientPortal";
import { FooterChrome, TopChrome } from "@/components/TopChrome";
import { ShieldAlert } from "lucide-react";

function InviteOnlyGate({ user }: { user: User }) {
  const { hydrated, developers, clients, runAutoBilling, updateDeveloper, addLog } =
    useAdminStore();
  const [preferredPortal, setPreferredPortal] = useState<"developer" | "client">(
    "developer"
  );
  const recordedSessionRef = useRef<string | null>(null);

  const normalized = (user.email || "").trim().toLowerCase();

  const isInvitedAdmin = isAdminEmail(normalized);
  const matchedDev = developers.find(
    (d) => d.status === "Active" && d.email.trim().toLowerCase() === normalized
  );
  const matchedClient = clients.find(
    (c) =>
      c.status === "Active" &&
      (c.email.trim().toLowerCase() === normalized ||
        (c.supportEmails || []).some(
          (se) => se.trim().toLowerCase() === normalized
        ))
  );

  const allowed = isInvitedAdmin || Boolean(matchedDev) || Boolean(matchedClient);

  useEffect(() => {
    if (isInvitedAdmin) {
      runAutoBilling();
    }
    // Run auto-billing check once on admin session entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInvitedAdmin]);

  useEffect(() => {
    if (!hydrated || !allowed || recordedSessionRef.current === user.uid) return;
    recordedSessionRef.current = user.uid;

    const stamp = new Date().toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isInvitedAdmin) {
      addLog(user.email || "admin", "Auth", "Admin signed in");
    } else if (matchedDev) {
      updateDeveloper(matchedDev.id, { lastLogin: stamp });
      addLog(
        user.email || matchedDev.email,
        "Auth",
        `${matchedDev.name} (Developer) signed in`
      );
    } else if (matchedClient) {
      addLog(
        user.email || matchedClient.email,
        "Auth",
        `${matchedClient.company} (${user.email || matchedClient.email}) signed in`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, allowed, user.uid]);

  if (!hydrated) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center">
        <AppleSpinner size={30} />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
        <TopChrome isAuthenticated={true} onSignOut={() => signOut(auth)} />
        <main className="flex-1 flex items-center justify-center px-5 py-16">
          <div className="w-full max-w-[440px] rounded-[20px] border border-[#e8e8ed] shadow-[0_6px_30px_rgba(0,0,0,0.06)] p-8 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#ffeceb] text-[#c92a2a] flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="mt-4 text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              Access Blocked — Invite Only
            </h1>
            <p className="mt-2 text-[14px] text-[#6e6e73] leading-relaxed">
              <strong className="text-[#1d1d1f]">{user.email}</strong> is not on the invited list.
              Public sign-up is disabled on Strucureo OS—only invited administrators, developers,
              and clients can access this workspace.
            </p>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="mt-6 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium px-6 py-2.5 rounded-full transition-colors cursor-pointer"
            >
              Sign Out &amp; Switch Account
            </button>
          </div>
        </main>
        <FooterChrome />
      </div>
    );
  }

  if (isInvitedAdmin) {
    return <AdminShell user={user} />;
  }

  if (matchedDev && matchedClient) {
    return preferredPortal === "developer" ? (
      <DeveloperPortal
        user={user}
        developer={matchedDev}
        onSwitchPortal={() => setPreferredPortal("client")}
      />
    ) : (
      <ClientPortal
        user={user}
        client={matchedClient}
        onSwitchPortal={() => setPreferredPortal("developer")}
      />
    );
  }

  if (matchedDev) {
    return <DeveloperPortal user={user} developer={matchedDev} />;
  }

  return <ClientPortal user={user} client={matchedClient!} />;
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setInitializing(false);
    });
    return () => unsubscribe();
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center">
        <AppleSpinner size={30} />
      </div>
    );
  }

  if (!user) {
    return <SignInView />;
  }

  return (
    <AdminStoreProvider>
      <InviteOnlyGate user={user} />
    </AdminStoreProvider>
  );
}
