export const ADMIN_EMAILS = ["aathishpirate@gmail.com"] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(
    email.trim().toLowerCase() as (typeof ADMIN_EMAILS)[number]
  );
}

export const ADMIN_PERMISSIONS = [
  { action: "Create clients", access: "Full" },
  { action: "Invite developers", access: "Full" },
  { action: "Create projects", access: "Full" },
  { action: "Assign tickets", access: "Full" },
  { action: "Manage sprints", access: "Full" },
  { action: "Approve requirements", access: "Full" },
  { action: "Approve deployments", access: "Full" },
  { action: "Manage maintenance", access: "Full" },
  { action: "Access company finance", access: "Full" },
  { action: "Manage invoices", access: "Full" },
  { action: "View all logs", access: "Full" },
  { action: "Manage system settings", access: "Full" },
] as const;
