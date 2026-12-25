"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MailCheck,
  RefreshCw,
  Shield,
  UserPlus,
} from "lucide-react";
import type { AdminRole } from "@/lib/auth/admin-guard";
import {
  formatAdminRole,
  formatAuditAction,
  formatOutboxStatus,
  formatResourceType,
} from "@/lib/admin-labels";

export interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  auth_user_id: string | null;
  created_at: string;
}

export interface OutboxMonitorRow {
  id: string;
  email_kind: string;
  recipient_email: string;
  subject: string;
  status: string;
  attempts: number;
  max_attempts: number;
  last_error: string;
  created_at: string;
  sent_at: string | null;
}

export interface AuditLogRow {
  id: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id: string;
  created_at: string;
}

const ROLE_OPTIONS: AdminRole[] = [
  "SUPER_ADMIN",
  "SCHOOL_ADMIN",
  "ADMISSION_OFFICER",
  "CONTENT_EDITOR",
  "CMS_EDITOR",
  "VIEWER",
];

export function AdminTeamClient({
  currentRole,
  currentUserId,
  initialUsers,
  initialOutbox,
  initialAudits,
}: {
  currentRole: AdminRole;
  currentUserId: string;
  initialUsers: AdminUserRow[];
  initialOutbox: OutboxMonitorRow[];
  initialAudits: AuditLogRow[];
}) {
  const isSuperAdmin = currentRole === "SUPER_ADMIN";

  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [outbox, setOutbox] = useState<OutboxMonitorRow[]>(initialOutbox);
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);

  // Add Admin User form
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AdminRole>("SCHOOL_ADMIN");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [createSuccess, setCreateSuccess] = useState(false);
  const [createShake, setCreateShake] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [processingOutbox, setProcessingOutbox] = useState(false);
  const [outboxAction, setOutboxAction] = useState<
    "PROCESS_NOW" | "RETRY_FAILED_AND_DEAD_LETTER" | null
  >(null);
  const [outboxSuccess, setOutboxSuccess] = useState<
    "PROCESS_NOW" | "RETRY_FAILED_AND_DEAD_LETTER" | null
  >(null);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        fullName: fullName.trim(),
        role,
        password,
      }),
    });

    const data = (await res.json()) as { user?: AdminUserRow; error?: string };
    setCreating(false);

    if (!res.ok || !data.user) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to create admin user.");
      setCreateShake(true);
      return;
    }

    setUsers((prev) => {
      const idx = prev.findIndex((u) => u.id === data.user!.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = data.user!;
        return next;
      }
      return [data.user!, ...prev];
    });
    setEmail("");
    setFullName("");
    setPassword("");
    setFeedbackError(false);
    setFeedback(`Admin account "${data.user.email}" saved as ${data.user.role}.`);
    setCreateSuccess(true);
    setTimeout(() => setCreateSuccess(false), 1600);
  };

  const handlePatchUser = async (
    target: AdminUserRow,
    patch: { role?: AdminRole; isActive?: boolean }
  ) => {
    setUpdatingId(target.id);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: target.id, ...patch }),
    });

    const data = (await res.json()) as { user?: AdminUserRow; error?: string };
    setUpdatingId(null);

    if (!res.ok || !data.user) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to update admin user.");
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === target.id ? data.user! : u))
    );
    setFeedbackError(false);
    setFeedback(`Updated "${data.user.email}".`);
  };

  const handleOutboxAction = async (
    action: "PROCESS_NOW" | "RETRY_FAILED_AND_DEAD_LETTER"
  ) => {
    setProcessingOutbox(true);
    setOutboxAction(action);
    setFeedback("");
    setFeedbackError(false);

    const res = await fetch("/api/admin/outbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });

    const data = (await res.json()) as {
      requeuedCount?: number;
      claimed?: number;
      sentCount?: number;
      failedCount?: number;
      deadLetterCount?: number;
      error?: string;
    };
    setProcessingOutbox(false);
    setOutboxAction(null);

    if (!res.ok) {
      setFeedbackError(true);
      setFeedback(data.error ?? "Failed to process email outbox.");
      return;
    }

    setFeedbackError(false);
    setOutboxSuccess(action);
    setTimeout(() => setOutboxSuccess(null), 1600);
    setFeedback(
      `Outbox processed: requeued ${data.requeuedCount ?? 0}, claimed ${
        data.claimed ?? 0
      }, sent ${data.sentCount ?? 0}, failed ${data.failedCount ?? 0}. Refresh page to see updated rows.`
    );
    if ((data.sentCount ?? 0) > 0) {
      setOutbox((prev) =>
        prev.map((row) =>
          row.status === "PENDING" ? { ...row, status: "SENT" } : row
        )
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#102B52]">
          Admin Team, Email Outbox &amp; Audit Logs
        </h1>
        <p className="mt-1 text-sm text-[#4A586E]">
          Manage CMS administrator roles, monitor/retry queued admission emails,
          and inspect security audit logs.
        </p>
      </div>

      {feedback && (
        <div
          role={feedbackError ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedbackError
              ? "border-red-300 bg-red-50 text-red-900"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          {feedback}
        </div>
      )}

      {/* Team & Role Management */}
      <section className="grid gap-6 lg:grid-cols-12">
        {isSuperAdmin && (
          <form
            onSubmit={handleCreateUser}
            className="lg:col-span-4 rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-5 space-y-3 h-fit"
          >
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#102B52]">
              <UserPlus className="h-4 w-4 text-[#1D4F91]" />
              <span>Add / Update Admin User</span>
            </h2>
            <div>
              <label
                htmlFor="adm-name"
                className="block text-xs font-bold text-[#4A586E]"
              >
                Full Name *
              </label>
              <input
                id="adm-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Principal Office"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm-email"
                className="block text-xs font-bold text-[#4A586E]"
              >
                Email Address *
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@sigmapublicschool.org"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="adm-role"
                className="block text-xs font-bold text-[#4A586E]"
              >
                Role *
              </label>
              <select
                id="adm-role"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="adm-pass"
                className="block text-xs font-bold text-[#4A586E]"
              >
                Password (min 6 chars) *
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base text-[#1E2A3A] sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              aria-busy={creating}
              onAnimationEnd={() => setCreateShake(false)}
              className={`sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 cursor-pointer ${
                createShake ? "animate-button-shake" : ""
              }`}
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : createSuccess ? (
                <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
              ) : (
                <Shield className="h-4 w-4 text-[#D9A441]" aria-hidden="true" />
              )}
              <span>
                {creating
                  ? "Saving…"
                  : createSuccess
                  ? "Saved"
                  : "Save Admin Account"}
              </span>
            </button>
          </form>
        )}

        <div
          className={`${
            isSuperAdmin ? "lg:col-span-8" : "lg:col-span-12"
          } rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5`}
        >
          <h2 className="font-heading text-base font-bold text-[#102B52]">
            Authorized Admin Users ({users.length})
          </h2>
          {!isSuperAdmin && (
            <p className="mt-1 text-xs text-[#4A586E]">
              Only SUPER_ADMIN may add or modify administrator accounts.
            </p>
          )}
          <div className="mt-4 space-y-2.5">
            {users.map((u) => {
              const isSelf = u.auth_user_id === currentUserId;
              return (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5CDBE] bg-[#EFECE4] p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#102B52]">
                      {u.full_name || "Admin"}{" "}
                      {isSelf && (
                        <span className="ml-1 rounded bg-[#D9A441] px-1.5 py-0.5 text-[10px] font-bold text-[#102B52]">
                          YOU
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#4A586E] break-all">{u.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Role for ${u.email}`}
                      disabled={!isSuperAdmin || isSelf || updatingId === u.id}
                      value={u.role}
                      onChange={(e) =>
                        handlePatchUser(u, { role: e.target.value as AdminRole })
                      }
                      className="min-h-11 rounded-lg border border-[#9E947E] bg-[#FAF8F4] px-3 py-2 text-base font-semibold text-[#102B52] disabled:opacity-60 sm:text-xs"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!isSuperAdmin || isSelf || updatingId === u.id}
                      aria-busy={updatingId === u.id}
                      onClick={() =>
                        handlePatchUser(u, { isActive: !u.is_active })
                      }
                      className={`sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer ${
                        u.is_active
                          ? "bg-emerald-800 text-white hover:bg-emerald-900"
                          : "bg-slate-600 text-white hover:bg-slate-700"
                      }`}
                    >
                      {updatingId === u.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>{u.is_active ? "Active" : "Inactive"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Email Outbox Monitor */}
      <section className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#102B52]">
              <MailCheck className="h-4 w-4 text-[#1D4F91]" />
              <span>Email Outbox Queue (Latest 25)</span>
            </h2>
            <p className="text-xs text-[#4A586E]">
              Monitor parent confirmations and school office notifications.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
            <button
              type="button"
              disabled={processingOutbox}
              aria-busy={processingOutbox && outboxAction === "PROCESS_NOW"}
              onClick={() => handleOutboxAction("PROCESS_NOW")}
              className="sps-btn-primary inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#102B52] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {processingOutbox && outboxAction === "PROCESS_NOW" ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : outboxSuccess === "PROCESS_NOW" ? (
                <CheckCircle2 className="h-3.5 w-3.5 animate-success-pop text-emerald-300" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Process Pending Now</span>
            </button>
            <button
              type="button"
              disabled={processingOutbox}
              aria-busy={processingOutbox && outboxAction === "RETRY_FAILED_AND_DEAD_LETTER"}
              onClick={() => handleOutboxAction("RETRY_FAILED_AND_DEAD_LETTER")}
              className="sps-btn inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#B8862D] bg-[#D9A441] px-3.5 py-2 text-xs font-bold text-[#102B52] hover:bg-[#e5b354] disabled:opacity-60 sm:w-auto cursor-pointer"
            >
              {processingOutbox && outboxAction === "RETRY_FAILED_AND_DEAD_LETTER" ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : outboxSuccess === "RETRY_FAILED_AND_DEAD_LETTER" ? (
                <CheckCircle2 className="h-3.5 w-3.5 animate-success-pop text-emerald-800" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Retry Failed &amp; Dead-Letter</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D5CDBE] text-[#4A586E]">
                <th className="py-2 pr-3 font-bold">Kind</th>
                <th className="py-2 pr-3 font-bold">Recipient</th>
                <th className="py-2 pr-3 font-bold">Status</th>
                <th className="py-2 pr-3 font-bold">Attempts</th>
                <th className="py-2 font-bold">Last Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD0]">
              {outbox.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-[#4A586E]">
                    No email outbox jobs recorded.
                  </td>
                </tr>
              ) : (
                outbox.map((job) => (
                  <tr key={job.id}>
                    <td className="py-2 pr-3 font-semibold text-[#102B52]">
                      {job.email_kind}
                    </td>
                    <td className="py-2 pr-3 text-[#1E2A3A]">
                      {job.recipient_email}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[11px] font-bold ${
                          job.status === "SENT"
                            ? "bg-emerald-100 text-emerald-900"
                            : job.status === "PENDING" || job.status === "PROCESSING"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-red-100 text-red-900"
                        }`}
                      >
                        {formatOutboxStatus(job.status)}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-[#4A586E]">
                      {job.attempts}/{job.max_attempts}
                    </td>
                    <td className="py-2 text-red-700">
                      {job.last_error || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit Logs */}
      <section className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 space-y-3">
        <h2 className="font-heading text-base font-bold text-[#102B52]">
          Security Audit Logs (Latest 30)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D5CDBE] text-[#4A586E]">
                <th className="py-2 pr-3 font-bold">Time</th>
                <th className="py-2 pr-3 font-bold">Role</th>
                <th className="py-2 pr-3 font-bold">Action</th>
                <th className="py-2 font-bold">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD0]">
              {initialAudits.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-[#4A586E]">
                    No audit log entries found.
                  </td>
                </tr>
              ) : (
                initialAudits.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 text-[#4A586E]">
                      {new Date(log.created_at).toLocaleString("en-IN", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="py-2 pr-3 font-semibold text-[#102B52]">
                      {formatAdminRole(log.actor_role)}
                    </td>
                    <td className="py-2 pr-3 font-bold text-[#1D4F91]">
                      {formatAuditAction(log.action)}
                    </td>
                    <td className="py-2 text-[#1E2A3A]">
                      {formatResourceType(log.resource_type)}
                      {log.resource_id ? ` (${log.resource_id.slice(0, 12)})` : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
