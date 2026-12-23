import type { EnquiryStatus } from "@/lib/types";

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  VISIT_SCHEDULED: "Visit Scheduled",
  CONVERTED: "Admitted",
  NOT_PROCEEDING: "Not Proceeding",
};

export const ENQUIRY_STATUS_BADGE_CLASSES: Record<EnquiryStatus, string> = {
  NEW: "bg-amber-100 text-amber-900 border border-amber-300",
  CONTACTED: "bg-blue-100 text-blue-900 border border-blue-300",
  VISIT_SCHEDULED: "bg-indigo-100 text-indigo-900 border border-indigo-300",
  CONVERTED: "bg-emerald-100 text-emerald-900 border border-emerald-300",
  NOT_PROCEEDING: "bg-slate-200 text-slate-700 border border-slate-300",
};

export function formatEnquiryStatus(status: string): string {
  return (
    ENQUIRY_STATUS_LABELS[status as EnquiryStatus] ??
    humanizeCode(status)
  );
}

export function getEnquiryStatusBadgeClass(status: string): string {
  return (
    ENQUIRY_STATUS_BADGE_CLASSES[status as EnquiryStatus] ??
    "bg-[#E4DDD0] text-[#102B52] border border-[#B3AA96]"
  );
}

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  SCHOOL_ADMIN: "School Admin",
  ADMISSION_OFFICER: "Admission Officer",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

export function formatAdminRole(role: string): string {
  return ADMIN_ROLE_LABELS[role] ?? humanizeCode(role);
}

export const OUTBOX_STATUS_LABELS: Record<string, string> = {
  PENDING: "Queued",
  PROCESSING: "Sending",
  SENT: "Sent",
  FAILED: "Failed",
  DEAD_LETTER: "Needs Retry",
};

export function formatOutboxStatus(status: string): string {
  return OUTBOX_STATUS_LABELS[status] ?? humanizeCode(status);
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  UPDATE_ENQUIRY_STATUS: "Updated Enquiry Status",
  UPDATE_ENQUIRY_NOTES: "Updated Enquiry Notes",
  BULK_UPDATE_ENQUIRIES: "Bulk Updated Enquiries",
  DELETE_ENQUIRY: "Deleted Enquiry",
  BULK_DELETE_ENQUIRIES: "Bulk Deleted Enquiries",
  CREATE_NOTICE: "Created Notice",
  UPDATE_NOTICE: "Updated Notice",
  DELETE_NOTICE: "Deleted Notice",
  APPROVE_GALLERY_CONSENT: "Approved Gallery Photo",
  WITHDRAW_GALLERY_CONSENT: "Withdrew Gallery Consent",
  UPDATE_SCHOOL_SETTINGS: "Updated School Settings",
  UPDATE_DISCLOSURE: "Updated Public Disclosure",
  CREATE_ADMIN_USER: "Added Admin User",
  UPDATE_ADMIN_USER: "Updated Admin User",
  RETRY_OUTBOX: "Retried Email Outbox",
};

export function formatAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? humanizeCode(action);
}

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  admission_enquiries: "Admission Enquiries",
  notices_events: "Notices & Events",
  gallery_items: "Campus Gallery",
  school_settings: "School Settings",
  disclosure_info: "Public Disclosure",
  email_outbox: "Email Outbox",
  admin_profiles: "Admin Team",
};

export function formatResourceType(resourceType: string): string {
  return RESOURCE_TYPE_LABELS[resourceType] ?? humanizeCode(resourceType);
}

function humanizeCode(value: string): string {
  if (!value) return "—";
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}
