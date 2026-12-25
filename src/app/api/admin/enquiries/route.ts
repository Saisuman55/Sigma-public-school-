import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAudit, requireAdminApi } from "@/lib/auth/admin-guard";
import { buildSafeCsv } from "@/lib/csv";

const updateSchema = z
  .object({
    id: z.string().uuid(),
    status: z
      .enum(["NEW", "CONTACTED", "VISIT_SCHEDULED", "CONVERTED", "NOT_PROCEEDING"])
      .optional(),
    follow_up_notes: z.string().max(2000).optional(),
  })
  .strict();

export async function GET(request: NextRequest) {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "ADMISSION_OFFICER",
    "VIEWER",
  ]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const sp = request.nextUrl.searchParams;
  const page = Math.min(10_000, Math.max(1, Number(sp.get("page") ?? "1") || 1));
  const pageSize = Math.min(50, Math.max(1, Number(sp.get("pageSize") ?? "25") || 25));
  const status = sp.get("status") ?? "ALL";
  const ALLOWED_STATUSES = [
    "ALL",
    "NEW",
    "CONTACTED",
    "VISIT_SCHEDULED",
    "CONVERTED",
    "NOT_PROCEEDING",
  ];
  if (!ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
  }
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const format = sp.get("format") ?? "json";

  let query = auth.supabase
    .from("admission_enquiries")
    .select(
      "id, reference_number, parent_name, mobile, email, student_name, interested_class, preferred_callback_method, preferred_callback_time, message, dpdp_consent, status, follow_up_notes, utm_source, created_at, updated_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (status !== "ALL") {
    query = query.eq("status", status);
  }
  if (q) {
    const escaped = q.replace(/[%_,().\\]/g, "");
    if (escaped) {
      query = query.or(
        `parent_name.ilike.%${escaped}%,student_name.ilike.%${escaped}%,reference_number.ilike.%${escaped}%,mobile.ilike.%${escaped}%`
      );
    }
  }

  if (format === "csv") {
    const { data, error } = await query.range(0, 499);
    if (error) {
      return NextResponse.json(
        { error: "Failed to export enquiries." },
        { status: 500 }
      );
    }

    const csv = buildSafeCsv(
      [
        "Reference",
        "Created At",
        "Parent Name",
        "Mobile",
        "Email",
        "Student Name",
        "Class",
        "Callback Method",
        "Callback Time",
        "Status",
        "Notes",
      ],
      (data ?? []).map((row) => [
        row.reference_number,
        row.created_at,
        row.parent_name,
        row.mobile,
        row.email,
        row.student_name,
        row.interested_class,
        row.preferred_callback_method,
        row.preferred_callback_time,
        row.status,
        row.follow_up_notes,
      ])
    );

    await logAdminAudit({
      actorAuthUserId: auth.userId,
      actorRole: auth.role,
      action: "EXPORT_ENQUIRIES_CSV",
      resourceType: "admission_enquiries",
      metadata: { count: (data ?? []).length },
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="admission-enquiries.csv"',
        "Cache-Control": "no-store",
      },
    });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, count, error } = await query.range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load enquiries." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    enquiries: data ?? [],
    totalCount: count ?? 0,
    page,
    pageSize,
  });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "ADMISSION_OFFICER",
  ]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid enquiry update payload." },
      { status: 400 }
    );
  }

  const { id, ...updates } = parsed.data;
  const { data, error } = await auth.supabase
    .from("admission_enquiries")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update enquiry." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "UPDATE_ENQUIRY",
    resourceType: "admission_enquiries",
    resourceId: id,
    metadata: updates,
  });

  return NextResponse.json({ ok: true, id: data.id });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminApi(["SUPER_ADMIN", "SCHOOL_ADMIN"]);
  if (!guard.ok) return guard.response;

  const { auth } = guard;
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid enquiry ID." }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("admission_enquiries")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: error ? "Delete failed." : "Enquiry not found." },
      { status: error ? 500 : 404 }
    );
  }

  await logAdminAudit({
    actorAuthUserId: auth.userId,
    actorRole: auth.role,
    action: "DELETE_ENQUIRY",
    resourceType: "admission_enquiries",
    resourceId: id,
  });

  return NextResponse.json({ ok: true });
}
