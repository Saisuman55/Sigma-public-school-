import Link from "next/link";
import {
  ArrowRight,
  Bell,
  ClipboardList,
  FileCheck2,
  Image as ImageIcon,
  Inbox,
  MailCheck,
  Settings,
  Shield,
} from "lucide-react";
import { requireAdminPage } from "@/lib/auth/admin-guard";
import {
  AdminDashboardEnquirySearch,
  type DashboardApplicationRow,
  type DashboardEnquiryRow,
} from "@/components/AdminDashboardEnquirySearch";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { role, supabase } = await requireAdminPage();
  const canViewAdmissions = ["SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(
    role
  );

  const [
    enquiriesAll,
    enquiriesNew,
    applicationsAll,
    applicationsPendingDocs,
    noticesPublished,
    galleryVerified,
    galleryPending,
    outboxSent,
    outboxAttention,
    recentEnquiriesRes,
    recentAppsRes,
    recentAuditRes,
  ] = await Promise.all([
    supabase.from("admission_enquiries").select("id", { count: "exact", head: true }),
    supabase
      .from("admission_enquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "NEW"),
    canViewAdmissions
      ? supabase.from("admission_applications").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
    canViewAdmissions
      ? supabase
          .from("admission_applications")
          .select("id", { count: "exact", head: true })
          .in("physical_verification_status", ["pending", "not_started", "partially_verified"])
      : Promise.resolve({ count: 0 }),
    supabase
      .from("notices_events")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true),
    supabase
      .from("gallery_items")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true)
      .eq("consent_status", "VERIFIED"),
    supabase
      .from("gallery_items")
      .select("id", { count: "exact", head: true })
      .eq("consent_status", "PENDING"),
    supabase
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "SENT"),
    supabase
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .in("status", ["FAILED", "DEAD_LETTER"]),
    supabase
      .from("admission_enquiries")
      .select(
        "id, reference_number, student_name, interested_class, parent_name, mobile, email, preferred_callback_method, preferred_callback_time, message, follow_up_notes, status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    canViewAdmissions
      ? supabase
          .from("admission_applications")
          .select(
            "id, reference_no, student_name, applying_class, father_name, mother_name, guardian_name, primary_mobile, form_status, physical_verification_status, admission_decision, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(25)
      : Promise.resolve({ data: [] }),
    supabase
      .from("admin_audit_logs")
      .select("id, actor_role, action, resource_type, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const totalEnquiries = enquiriesAll.count ?? 0;
  const newEnquiries = enquiriesNew.count ?? 0;
  const totalApplications = applicationsAll.count ?? 0;
  const pendingDocsApplications = applicationsPendingDocs.count ?? 0;
  const publishedNotices = noticesPublished.count ?? 0;
  const verifiedGallery = galleryVerified.count ?? 0;
  const pendingGallery = galleryPending.count ?? 0;
  const sentEmails = outboxSent.count ?? 0;
  const failedEmails = outboxAttention.count ?? 0;

  const recentEnquiries = (recentEnquiriesRes.data ?? []) as DashboardEnquiryRow[];
  const recentApplications = (recentAppsRes.data ?? []) as DashboardApplicationRow[];
  const recentAudits = recentAuditRes.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#102B52]">
            School Administration Command Center
          </h1>
          <p className="mt-1 text-sm text-[#4A586E]">
            Signed in with role{" "}
            <span className="inline-flex rounded-md bg-[#102B52] px-2 py-0.5 text-xs font-bold text-[#F4D08A]">
              {role}
            </span>
          </p>
        </div>
        <Link
          href="/admin/team"
          className="sps-btn-primary inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#102B52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4F91]"
        >
          <Shield className="h-4 w-4 text-[#D9A441]" />
          <span>Team, Outbox &amp; Audit</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Link
          href="/admin/enquiries"
          className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5 hover:border-[#102B52] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4A586E]">
            <span>Enquiries Only</span>
            <Inbox className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#102B52]">
            {totalEnquiries}
          </p>
          <p className="mt-1 text-xs font-semibold text-amber-800">
            {newEnquiries} awaiting first follow-up
          </p>
        </Link>

        <Link
          href="/admin/admissions"
          className="rounded-xl border-2 border-[#D9A441] bg-[#FAF8F4] p-5 hover:border-[#102B52] transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#102B52]">
            <span>Admission Forms</span>
            <ClipboardList className="h-4 w-4 text-[#102B52]" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#102B52]">
            {totalApplications}
          </p>
          <p className="mt-1 text-xs font-semibold text-[#1D4F91]">
            {pendingDocsApplications} pending verification
          </p>
        </Link>

        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4A586E]">
            <span>Published Notices</span>
            <Bell className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#102B52]">
            {publishedNotices}
          </p>
          <p className="mt-1 text-xs text-[#4A586E]">
            Live on /news and homepage strip
          </p>
        </div>

        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4A586E]">
            <span>Consent Gallery</span>
            <ImageIcon className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#102B52]">
            {verifiedGallery}
          </p>
          <p className="mt-1 text-xs text-[#4A586E]">
            {pendingGallery} pending consent approval
          </p>
        </div>

        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#4A586E]">
            <span>Email Outbox</span>
            <MailCheck className="h-4 w-4 text-[#1D4F91]" />
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#102B52]">
            {sentEmails}
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              failedEmails > 0 ? "text-red-700" : "text-emerald-800"
            }`}
          >
            {failedEmails > 0
              ? `${failedEmails} failed / dead-letter need retry`
              : "All queued emails healthy"}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: "/admin/enquiries",
            title: "Admission Enquiries",
            desc: "Callback requests & parent enquiries",
            icon: Inbox,
          },
          {
            href: "/admin/notices",
            title: "Notices & Gallery",
            desc: "Publish circulars & approve consented photos",
            icon: Bell,
          },
          {
            href: "/admin/disclosure",
            title: "Public Disclosure",
            desc: "CBSE Appendix-IX tables & documents",
            icon: FileCheck2,
          },
          {
            href: "/admin/settings",
            title: "School Settings",
            desc: "Timings, Principal message & ERP links",
            icon: Settings,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="sps-btn group rounded-xl border border-[#B3AA96] bg-[#E4DDD0] p-4 hover:border-[#102B52] hover:bg-[#FAF8F4]"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-[#102B52]" />
                <ArrowRight className="h-4 w-4 text-[#4A586E] transition-transform group-hover:translate-x-0.5" />
              </div>
              <h2 className="mt-3 font-heading text-sm font-bold text-[#102B52]">
                {card.title}
              </h2>
              <p className="mt-1 text-xs text-[#4A586E]">{card.desc}</p>
            </Link>
          );
        })}
      </div>

      {/* Enquiry Search & Details + Recent Audit Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AdminDashboardEnquirySearch
          enquiries={recentEnquiries}
          applications={recentApplications}
        />

        <div className="rounded-xl border border-[#B3AA96] bg-[#FAF8F4] p-5">
          <div className="flex items-center justify-between border-b border-[#D5CDBE] pb-3">
            <h2 className="font-heading text-base font-bold text-[#102B52]">
              Recent Admin Activity
            </h2>
            <Link
              href="/admin/team"
              className="text-xs font-bold text-[#1D4F91] hover:underline"
            >
              Full audit &amp; outbox →
            </Link>
          </div>
          {recentAudits.length === 0 ? (
            <p className="py-6 text-sm text-[#4A586E]">
              No recent audit events visible for your role.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4DDD0]">
              {recentAudits.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#102B52]">{log.action}</p>
                    <p className="text-[#4A586E]">
                      {log.actor_role} • {log.resource_type}
                    </p>
                  </div>
                  <span className="text-[#4A586E]">
                    {new Date(log.created_at).toLocaleString("en-IN", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
